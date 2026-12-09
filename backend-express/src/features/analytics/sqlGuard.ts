import { Parser } from 'node-sql-parser';
import { AppError } from '../../errors/AppError';
import { MASK_POLICY } from './maskPolicy';
import { LIVE_DB } from './rebuild';

/**
 * 分析DB に流す SQL の検査（v2.2.371。DRAFT_MCP.md 段階2）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 本当の守りは DB の権限（analytics_ro は analytics.* の SELECT だけ・1文 15 秒）。ここは2枚目の守りと、
 *   Claude が直しやすい日本語の理由を返すためのもの。
 * ⚠️ 構文として読む（node-sql-parser の MariaDB）。読めない SQL は流さない（書き直してもらう）。
 * ⚠️ 流すのは受け取った SQL そのもの（末尾の ; を取り、LIMIT が無ければ足す）。組み立て直した SQL は意味が変わることがあるので流さない。
 * ─────────────────────────────────────────────
 */

export const DEFAULT_ROWS = 200;
export const MAX_ROWS = 5000;

const parser = new Parser();
const PARSE_OPT = { database: 'MariaDB' };

/** 時間・ロック・ファイルに触る関数（DB の時間の上限より前に断る） */
const BANNED_FUNCTIONS = /\b(SLEEP|BENCHMARK|GET_LOCK|RELEASE_LOCK|RELEASE_ALL_LOCKS|IS_FREE_LOCK|IS_USED_LOCK|LOAD_FILE|MASTER_POS_WAIT|MASTER_GTID_WAIT|SOURCE_POS_WAIT|SYS_EXEC|SYS_EVAL)\s*\(/i;

/** 文字列・`名前`・コメントを空白にした SQL（キーワードの検査用。⚠️ 実行には使わない） */
const blankStringsAndComments = (sql: string): string =>
  sql.replace(/'(?:[^'\\]|\\.|'')*'|"(?:[^"\\]|\\.|"")*"|`(?:[^`]|``)*`|\/\*[\s\S]*?\*\/|--[^\n]*|#[^\n]*/g, (m) => ' '.repeat(m.length));

/** 写していない列（drop）。テーブル → 列 */
const droppedOf = (table: string): Set<string> =>
  new Set(Object.entries(MASK_POLICY[table] ?? {}).filter(([, m]) => m === 'drop').map(([c]) => c));
const copiedOf = (table: string): Set<string> =>
  new Set(Object.entries(MASK_POLICY[table] ?? {}).filter(([, m]) => m !== 'drop').map(([c]) => c));

interface Ast {
  type?: string;
  into?: { position?: string | null } | null;
  locking_read?: unknown;
  limit?: { value?: { value?: unknown }[] } | null;
  _next?: Ast | null;
}

export interface CheckedSql {
  /** 実際に流す SQL */
  sql: string;
  /** 返す行の上限（これを超えたら truncated） */
  maxRows: number;
}

const reject = (message: string): never => {
  throw AppError.badRequest(message);
};

export const checkSql = (input: string, requestedRows?: number): CheckedSql => {
  const maxRows = Math.min(Math.max(requestedRows ?? DEFAULT_ROWS, 1), MAX_ROWS);
  const trimmed = input.trim().replace(/;\s*$/, '').trim();
  if (trimmed === '') reject('SQL が空です。');
  if (trimmed.length > 20000) reject('SQL が長すぎます（20,000 文字まで）。');
  // ⚠️ MariaDB は /*! … */・/*M! … */ の中を実行する（コメントに見えて文になる）
  if (/\/\*[!M]/.test(trimmed)) reject('/*! … */ の形のコメントは使えません。');

  const bare = blankStringsAndComments(trimmed);
  if (bare.includes(';')) reject('SQL は1文だけにしてください（; で複数の文をつなげない）。');
  if (!/^\s*(SELECT|WITH|\()/i.test(bare)) reject('SELECT か WITH で始まる読み込みの SQL だけを流せます。');
  if (BANNED_FUNCTIONS.test(bare)) reject('SLEEP・GET_LOCK・LOAD_FILE などの関数は使えません。');
  if (/@/.test(bare)) reject('変数（@…）は使えません。');
  if (/\b(INTO\s+(OUTFILE|DUMPFILE)|FOR\s+UPDATE|LOCK\s+IN\s+SHARE\s+MODE|PROCEDURE\s+ANALYSE)\b/i.test(bare)) {
    reject('INTO OUTFILE・FOR UPDATE などは使えません。');
  }

  let parsed: Ast | Ast[];
  try {
    parsed = parser.astify(trimmed, PARSE_OPT) as unknown as Ast | Ast[];
  } catch (error) {
    const reason = error instanceof Error ? error.message.slice(0, 300) : String(error);
    return reject(`SQL を読めませんでした（MariaDB の書き方で書き直してください）：${reason}`);
  }
  const statements = Array.isArray(parsed) ? parsed : [parsed];
  if (statements.length !== 1) reject('SQL は1文だけにしてください。');
  const ast = statements[0] as Ast;
  if (ast.type !== 'select') reject('SELECT（WITH を含む）だけを流せます。');
  for (let s: Ast | null | undefined = ast; s; s = s._next) {
    if (s.into?.position) reject('INTO は使えません。');
    if (s.locking_read) reject('FOR UPDATE などのロックは使えません。');
  }

  // テーブル：analytics の中だけ
  const tableRefs = parser.tableList(trimmed, PARSE_OPT).map((t) => t.split('::'));
  const tables = new Set<string>();
  for (const [, db, table] of tableRefs) {
    if (db !== 'null' && db !== LIVE_DB) reject(`${db}.${table} は読めません。分析DB（${LIVE_DB}）のテーブルだけを使ってください（スキーマ名は付けなくてよい）。`);
    if (table && table in MASK_POLICY) tables.add(table);
  }

  // 列：写していない列（個人情報など）の名前が出たら断る（⚠️ 分析DB に無い列なので、もれがあっても二重に止める）
  const tableList = [...tables];
  for (const ref of parser.columnList(trimmed, PARSE_OPT)) {
    const [, table, column] = ref.split('::');
    if (!column || column === '(.*)') continue;
    const owners = table !== 'null' && table in MASK_POLICY ? [table] : tableList;
    const dropped = owners.filter((t) => droppedOf(t).has(column));
    const copied = owners.some((t) => copiedOf(t).has(column));
    if (dropped.length > 0 && !copied) {
      reject(`${dropped[0]}.${column} は個人情報・自由記述などのため分析DB に写していません（使えません）。describe_schema で使える列を確かめてください。`);
    }
  }

  // 行数：LIMIT が無ければ足す。あれば上限以下か確かめる
  let last: Ast = ast;
  while (last._next) last = last._next;
  const limitValues = last.limit?.value ?? [];
  if (limitValues.length === 0) {
    return { sql: `${trimmed}\nLIMIT ${maxRows + 1}`, maxRows };
  }
  const count = Number(limitValues[limitValues.length - 1]?.value);
  if (!Number.isFinite(count)) reject('LIMIT には数字を書いてください。');
  if (count > MAX_ROWS) reject(`LIMIT は ${MAX_ROWS} 以下にしてください（集計して行を減らしてください）。`);
  return { sql: trimmed, maxRows: Math.max(maxRows, count) };
};
