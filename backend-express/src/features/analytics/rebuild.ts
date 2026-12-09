import mysql from 'mysql2/promise';
import type { Connection, PoolConnection, RowDataPacket } from 'mysql2/promise';
import type { Connection as CallbackConnection } from 'mysql2';
import { env } from '../../config/env';
import { pool } from '../../db/pool';
import { logger } from '../../utils/logger';
import { EXCLUDED_TABLE_LIST, MASK_POLICY } from './maskPolicy';
import { BUSINESS_TABLES, SCAN_SKIP_RE, excludedTableReason, type Method } from './maskRules';
import { transformValue } from './transform';
import { createViews } from './views';

/**
 * 分析DB の作り直し（v2.2.370。DRAFT_MCP.md 段階1）。
 *
 * ─────────────────────────────────────────────
 * 本番の DB（② の pool。本番では SSH トンネルの先の ①）から、maskPolicy.ts で写すと決めた列だけを SELECT し、
 * 値を変えて（代理キー・市区町村まで・URL の ? 以降を捨てる）分析DB（analytics-db コンテナ）に入れる。
 *
 * ⚠️ 生の個人情報は分析DB にも VPS のディスクにも書かない（写さない列は SELECT もしない）。
 * ⚠️ maskPolicy.ts に無い列・テーブルは写さない。「未分類」として rebuild_log と ② のログに出す（2026-12-09 決定：止めずに除外して知らせる）。
 * ⚠️ 入れ替えはブルーグリーン：analytics_build に作り終えてから、RENAME TABLE 1文で analytics と入れ替える（途中で読む人は前の版を読む）。
 * ⚠️ 読み取り専用のユーザー analytics_ro（SELECT だけ・analytics.* だけ・1文 15 秒まで・同時 5 接続まで）を毎回そろえ直す。
 * ⚠️ 1つのテーブルで失敗しても、ほかのテーブルは続ける（status = ok_with_errors。失敗したテーブルは前の版も残らない）。
 * ⚠️ v2.2.371：同時に2回流されたら2回目は断る（分析DB の GET_LOCK。別のプロセスの CLI どうしでも効く）。
 *   途中で止まった running の行は、次に始めたときに aborted にする。進み具合はテーブルごとに rebuild_log とログに出す。
 * ─────────────────────────────────────────────
 */

export const LIVE_DB = 'analytics';
const BUILD_DB = 'analytics_build';
const OLD_DB = 'analytics_old';
export const META_DB = 'analytics_meta';
export const RO_USER = 'analytics_ro';
/** analytics_ro の 1文の上限（秒）と同時接続の上限 */
export const RO_MAX_STATEMENT_SECONDS = 15;
const RO_MAX_CONNECTIONS = 5;

/** 1回の INSERT の行数と、おおよその大きさ（バイト）の上限 */
const BATCH_ROWS = 500;
const BATCH_BYTES = 2 * 1024 * 1024;

type CopyMethod = Exclude<Method, 'drop'>;

interface SourceColumn extends RowDataPacket {
  Field: string;
  Type: string;
  Collation: string | null;
  Comment: string;
}
interface SourceIndex extends RowDataPacket {
  Key_name: string;
  Seq_in_index: number;
  Column_name: string;
  Sub_part: number | null;
  Index_type: string;
}
interface TableStatus extends RowDataPacket { Name: string; Comment: string }
type FullTable = RowDataPacket;

export interface RebuildResult {
  status: 'ok' | 'ok_with_errors' | 'error' | 'skipped';
  tables: number;
  rows: number;
  durationMs: number;
  /** 本番にあって maskPolicy.ts に無い列（写していない）。「テーブル.列」 */
  unclassifiedColumns: string[];
  /** 本番にあって maskPolicy.ts にも写さない一覧にも無いテーブル（写していない） */
  unclassifiedTables: string[];
  /** maskPolicy.ts にあって本番に無い列（本番で消えた・名前が変わった） */
  missingColumns: string[];
  tableErrors: { table: string; message: string }[];
  error?: string;
}

export const isAnalyticsConfigured = (): boolean => {
  const a = env.analytics;
  return a.host !== '' && a.adminPassword !== '' && a.roPassword !== '' && a.pseudoSalt.length >= 16;
};

const id = (name: string): string => `\`${name.replace(/\`/g, '\`\`')}\``;
const qualified = (db: string, table: string): string => `${id(db)}.${id(table)}`;

/** 日本時間の「YYYY-MM-DD HH:MM:SS」 */
export const jstNow = (): string => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 19).replace('T', ' ');

export const connectAnalyticsAdmin = (): Promise<Connection> =>
  mysql.createConnection({
    host: env.analytics.host,
    port: env.analytics.port,
    user: env.analytics.adminUser,
    password: env.analytics.adminPassword,
    charset: 'utf8mb4',
    dateStrings: true,
    supportBigNumbers: true,
    bigNumberStrings: true,
  });

/** 作り直しの記録の表（analytics_meta.rebuild_log）。⚠️ analytics_ro には見せない */
const ensureMeta = async (admin: Connection): Promise<void> => {
  await admin.query(`CREATE DATABASE IF NOT EXISTS ${id(META_DB)} CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`);
  await admin.query(`CREATE TABLE IF NOT EXISTS ${qualified(META_DB, 'rebuild_log')} (
    id INT AUTO_INCREMENT PRIMARY KEY,
    started_at DATETIME NOT NULL COMMENT '始めた日時（日本時間）',
    finished_at DATETIME NULL COMMENT '終えた日時（日本時間）',
    status VARCHAR(16) NOT NULL COMMENT 'running / ok / ok_with_errors / error / aborted（途中で止まった）',
    table_count INT NULL,
    row_count BIGINT NULL,
    duration_ms INT NULL,
    unclassified_columns MEDIUMTEXT NULL COMMENT '本番にあって定義に無い列（写していない）。JSON',
    unclassified_tables TEXT NULL COMMENT '本番にあって定義に無いテーブル（写していない）。JSON',
    missing_columns TEXT NULL COMMENT '定義にあって本番に無い列。JSON',
    table_errors MEDIUMTEXT NULL COMMENT '失敗したテーブルと理由。JSON',
    error_message TEXT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='分析DB の作り直しの記録（v2.2.370）'`);
};

/** 本番の列の型を、分析DB の列の定義にする（⚠️ すべて NULL 可・既定値なし。読むだけの写しなので） */
const columnDdl = (admin: Connection, col: SourceColumn, method: CopyMethod): string => {
  if (method === 'pseudo') return `${id(col.Field)} CHAR(64) CHARACTER SET ascii NULL COMMENT ${admin.escape(`${col.Comment}（分析DB：代理キー）`.slice(0, 1024))}`;
  if (method === 'area') return `${id(col.Field)} VARCHAR(100) NULL COMMENT ${admin.escape(`${col.Comment}（分析DB：都道府県＋市区町村まで）`.slice(0, 1024))}`;
  const charset = col.Collation ? ` CHARACTER SET ${col.Collation.split('_')[0]} COLLATE ${col.Collation}` : '';
  const note = method === 'urlpath' ? `${col.Comment}（分析DB：? 以降を捨てた）` : method === 'scrub' ? `${col.Comment}（分析DB：メール・電話を伏せた）` : col.Comment;
  return `${id(col.Field)} ${col.Type}${charset} NULL COMMENT ${admin.escape(note.slice(0, 1024))}`;
};

/** 写す列だけでできている索引を写す（PRIMARY は主キー、ほかは重複を許す索引。全文検索の索引は写さない） */
const indexDdl = (indexes: SourceIndex[], kept: Set<string>): string[] => {
  const byName = new Map<string, SourceIndex[]>();
  for (const ix of indexes) {
    // ⚠️ BTREE だけ写す（全文検索・空間・長いテキストの一意（HASH。MariaDB が裏で作る）は写さない）
    if (ix.Index_type !== 'BTREE') continue;
    byName.set(ix.Key_name, [...(byName.get(ix.Key_name) ?? []), ix]);
  }
  const out: string[] = [];
  for (const [name, parts] of byName) {
    const sorted = parts.sort((a, b) => a.Seq_in_index - b.Seq_in_index);
    if (!sorted.every((p) => kept.has(p.Column_name))) continue;
    const cols = sorted.map((p) => `${id(p.Column_name)}${p.Sub_part ? `(${p.Sub_part})` : ''}`).join(', ');
    out.push(name === 'PRIMARY' ? `PRIMARY KEY (${cols})` : `KEY ${id(name)} (${cols})`);
  }
  return out;
};

/** 1テーブルを写す。写した行数を返す */
const copyTable = async (
  admin: Connection,
  source: PoolConnection,
  table: string,
  plan: { col: SourceColumn; method: CopyMethod }[],
  indexes: SourceIndex[],
  tableComment: string
): Promise<number> => {
  const kept = new Set(plan.filter((p) => p.method === 'keep').map((p) => p.col.Field));
  const columnsDdl = plan.map((p) => columnDdl(admin, p.col, p.method));
  const create = (defs: string[]): Promise<unknown> =>
    admin.query(`CREATE TABLE ${qualified(BUILD_DB, table)} (${defs.join(', ')}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT=${admin.escape(tableComment.slice(0, 2048))}`);
  // ⚠️ v2.2.371：代理キーの列には索引を足す（表をまたいで JOIN するため。無いと 15 秒の上限に掛かる）
  const pseudoKeys = plan.filter((p) => p.method === 'pseudo').map((p) => `KEY ${id(`ak_${p.col.Field}`)} (${id(p.col.Field)})`);
  // ⚠️ 索引が作れない（長すぎるなど）ときは、索引なしで作る（読むのが遅くなるだけ）
  await create([...columnsDdl, ...indexDdl(indexes, kept), ...pseudoKeys]).catch(async (error: unknown) => {
    logger.warn(`analytics: ${table} の索引を写せないので索引なしで作ります（${error instanceof Error ? error.message : String(error)}）`);
    await create(columnsDdl);
  });

  const colList = plan.map((p) => id(p.col.Field)).join(', ');
  const insertSql = `INSERT INTO ${qualified(BUILD_DB, table)} (${colList}) VALUES ?`;
  const salt = env.analytics.pseudoSalt;
  let batch: unknown[][] = [];
  let bytes = 0;
  let rows = 0;
  const flush = async (): Promise<void> => {
    if (batch.length === 0) return;
    await admin.query(insertSql, [batch]);
    rows += batch.length;
    batch = [];
    bytes = 0;
  };

  // ⚠️ 1行ずつ流して読む（全件をメモリに載せない）。for await の中で INSERT を待つので、読む速さが書く速さに合う
  // ⚠️ promise 版の接続には stream が無いので、中の callback 版の接続で流す
  const raw = source.connection as unknown as CallbackConnection;
  const stream = raw.query({ sql: `SELECT ${colList} FROM ${id(table)}`, rowsAsArray: true }).stream({ highWaterMark: 1000 });
  for await (const values of stream as AsyncIterable<unknown[]>) {
    const row = plan.map((p, i) => transformValue(p.method, values[i], salt));
    for (const v of row) bytes += typeof v === 'string' ? v.length * 3 : Buffer.isBuffer(v) ? v.length : 8;
    batch.push(row);
    if (batch.length >= BATCH_ROWS || bytes >= BATCH_BYTES) await flush();
  }
  await flush();
  return rows;
};

/** analytics_build と analytics を RENAME TABLE 1文で入れ替える（⚠️ 1文なので、読む人には前の版か新しい版のどちらかが見える） */
const swap = async (admin: Connection): Promise<void> => {
  await admin.query(`CREATE DATABASE IF NOT EXISTS ${id(LIVE_DB)} CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`);
  await admin.query(`DROP DATABASE IF EXISTS ${id(OLD_DB)}`);
  await admin.query(`CREATE DATABASE ${id(OLD_DB)}`);
  // ⚠️ テーブルだけ（VIEW は RENAME TABLE で別のデータベースへ動かせない。分析ビューは計算済みの表として作るので analytics に VIEW は置かない）
  const names = async (db: string): Promise<string[]> => {
    const [rows] = await admin.query<FullTable[]>(`SHOW FULL TABLES FROM ${id(db)} WHERE Table_type = 'BASE TABLE'`);
    return rows.map((r) => String(Object.values(r)[0]));
  };
  const renames = [
    ...(await names(LIVE_DB)).map((t) => `${qualified(LIVE_DB, t)} TO ${qualified(OLD_DB, t)}`),
    ...(await names(BUILD_DB)).map((t) => `${qualified(BUILD_DB, t)} TO ${qualified(LIVE_DB, t)}`),
  ];
  if (renames.length > 0) await admin.query(`RENAME TABLE ${renames.join(', ')}`);
  await admin.query(`DROP DATABASE IF EXISTS ${id(OLD_DB)}`);
  await admin.query(`DROP DATABASE IF EXISTS ${id(BUILD_DB)}`);
};

/** 読み取り専用のユーザーをそろえる（⚠️ 毎回、権限を全部外してから SELECT だけを付け直す） */
const ensureReadOnlyUser = async (admin: Connection): Promise<void> => {
  const user = `${admin.escape(RO_USER)}@'%'`;
  await admin.query(`CREATE USER IF NOT EXISTS ${user} IDENTIFIED BY ${admin.escape(env.analytics.roPassword)}`);
  await admin.query(
    `ALTER USER ${user} IDENTIFIED BY ${admin.escape(env.analytics.roPassword)} WITH MAX_USER_CONNECTIONS ${RO_MAX_CONNECTIONS} MAX_STATEMENT_TIME ${RO_MAX_STATEMENT_SECONDS}`
  );
  await admin.query(`REVOKE ALL PRIVILEGES, GRANT OPTION FROM ${user}`);
  await admin.query(`GRANT SELECT ON ${id(LIVE_DB)}.* TO ${user}`);
};

let running = false;
export const isRebuildRunning = (): boolean => running;

/**
 * 分析DB を作り直す。
 * @param only 写すテーブルを絞る（試すとき用。⚠️ 絞ると、絞らなかったテーブルは analytics から消える）
 */
export const rebuildAnalytics = async (only?: readonly string[]): Promise<RebuildResult> => {
  const empty: RebuildResult = { status: 'skipped', tables: 0, rows: 0, durationMs: 0, unclassifiedColumns: [], unclassifiedTables: [], missingColumns: [], tableErrors: [] };
  if (!isAnalyticsConfigured()) return { ...empty, error: '分析DB の環境変数が無い' };
  if (running) return { ...empty, error: '作り直しの最中' };
  running = true;
  const started = Date.now();
  const result: RebuildResult = { ...empty, status: 'ok' };
  let admin: Connection | null = null;
  let source: PoolConnection | null = null;
  let logId = 0;
  try {
    admin = await connectAnalyticsAdmin();
    await ensureMeta(admin);
    // ⚠️ 接続が切れるとロックも外れる（プロセスが止まっても残らない）
    const [[lock]] = await admin.query<RowDataPacket[]>("SELECT GET_LOCK('analytics_rebuild', 0) AS got");
    if (Number(lock?.got) !== 1) {
      result.status = 'skipped';
      result.error = 'ほかの作り直しが動いている最中';
      return result;
    }
    await admin.query(`UPDATE ${qualified(META_DB, 'rebuild_log')} SET status = 'aborted', finished_at = ? WHERE status = 'running'`, [jstNow()]);
    const [ins] = await admin.query<mysql.ResultSetHeader>(`INSERT INTO ${qualified(META_DB, 'rebuild_log')} (started_at, status) VALUES (?, 'running')`, [jstNow()]);
    logId = ins.insertId;

    await admin.query(`DROP DATABASE IF EXISTS ${id(BUILD_DB)}`);
    await admin.query(`CREATE DATABASE ${id(BUILD_DB)} CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`);

    source = await pool.getConnection();
    const [fullTables] = await source.query<FullTable[]>('SHOW FULL TABLES');
    const sourceTables = fullTables.filter((r) => Object.values(r)[1] === 'BASE TABLE').map((r) => String(Object.values(r)[0]));
    result.unclassifiedTables = sourceTables.filter((t) => !(t in MASK_POLICY) && !(t in EXCLUDED_TABLE_LIST) && excludedTableReason(t) === null);

    const targets = sourceTables.filter((t) => t in MASK_POLICY && (!only || only.includes(t)));
    const [statuses] = await source.query<TableStatus[]>('SHOW TABLE STATUS');
    const commentOf = new Map(statuses.map((s) => [s.Name, s.Comment ?? '']));

    for (const [index, table] of targets.entries()) {
      try {
        const policy = MASK_POLICY[table];
        const [cols] = await source.query<SourceColumn[]>(`SHOW FULL COLUMNS FROM ${id(table)}`);
        const [indexes] = await source.query<SourceIndex[]>(`SHOW INDEX FROM ${id(table)}`);
        const present = new Set(cols.map((c) => c.Field));
        for (const c of cols) if (!(c.Field in policy)) result.unclassifiedColumns.push(`${table}.${c.Field}`);
        for (const c of Object.keys(policy)) if (!present.has(c)) result.missingColumns.push(`${table}.${c}`);
        // ⚠️ お客様の情報が入るテーブルの keep の文字の列は、後から書き込まれたメール・電話を伏せる（scrub。ID・キーなどは除く）
        const business = BUSINESS_TABLES.has(table);
        const plan = cols
          .filter((c) => c.Field in policy && policy[c.Field] !== 'drop')
          .map((c) => {
            const method = policy[c.Field] as CopyMethod;
            const text = /char|text/i.test(c.Type);
            return { col: c, method: method === 'keep' && !business && text && !SCAN_SKIP_RE.test(c.Field) ? 'scrub' as const : method };
          });
        if (plan.length === 0) continue;
        const copied = await copyTable(admin, source, table, plan, indexes, commentOf.get(table) ?? '');
        result.rows += copied;
        result.tables += 1;
        logger.info(`analytics: [${index + 1}/${targets.length}] ${table} ${copied} 行`);
        await admin.query(`UPDATE ${qualified(META_DB, 'rebuild_log')} SET table_count = ?, row_count = ? WHERE id = ?`, [result.tables, result.rows, logId]);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        result.tableErrors.push({ table, message: message.slice(0, 500) });
        logger.error(`analytics: ${table} を写せませんでした`, error);
      }
    }
    source.release();
    source = null;

    if (result.tables === 0) throw new Error('写せたテーブルが1つも無い（前の版のまま残す）');
    // v2.2.372：分析ビュー（計算済みの表。失敗しても写しは使えるので ok_with_errors にして続ける）
    result.tableErrors.push(...(await createViews(admin, BUILD_DB)));
    await swap(admin);
    await ensureReadOnlyUser(admin);
    if (result.tableErrors.length > 0) result.status = 'ok_with_errors';
  } catch (error) {
    result.status = 'error';
    result.error = (error instanceof Error ? error.message : String(error)).slice(0, 1000);
    logger.error('analytics: 作り直しに失敗しました（前の版のまま）', error);
    if (admin) await admin.query(`DROP DATABASE IF EXISTS ${id(BUILD_DB)}`).catch(() => undefined);
  } finally {
    source?.release();
    result.durationMs = Date.now() - started;
    if (admin && logId > 0) {
      await admin
        .query(
          `UPDATE ${qualified(META_DB, 'rebuild_log')} SET finished_at = ?, status = ?, table_count = ?, row_count = ?, duration_ms = ?,
             unclassified_columns = ?, unclassified_tables = ?, missing_columns = ?, table_errors = ?, error_message = ? WHERE id = ?`,
          [
            jstNow(), result.status, result.tables, result.rows, result.durationMs,
            JSON.stringify(result.unclassifiedColumns), JSON.stringify(result.unclassifiedTables), JSON.stringify(result.missingColumns),
            JSON.stringify(result.tableErrors), result.error ?? null, logId,
          ]
        )
        .catch((error: unknown) => logger.error('analytics: 作り直しの記録に失敗しました', error));
    }
    await admin?.end().catch(() => undefined);
    running = false;
  }

  const unclassified = result.unclassifiedColumns.length + result.unclassifiedTables.length;
  logger.info(`analytics: 作り直し ${result.status}（テーブル ${result.tables}・行 ${result.rows}・${Math.round(result.durationMs / 1000)} 秒）`);
  if (unclassified > 0) {
    logger.warn(
      `analytics: 未分類のため写していない列 ${result.unclassifiedColumns.length}・テーブル ${result.unclassifiedTables.length}。` +
        `maskRules.ts を見直し、src/cli/analyticsPolicy.ts で maskPolicy.ts を作り直してください：${[...result.unclassifiedTables, ...result.unclassifiedColumns].slice(0, 30).join(', ')}`
    );
  }
  return result;
};
