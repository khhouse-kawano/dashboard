import type { RowDataPacket } from 'mysql2/promise';
import { AppError } from '../../errors/AppError';
import { logger } from '../../utils/logger';
import { EXCLUDED_TABLE_LIST, MASK_POLICY } from './maskPolicy';
import { BACKUP_TABLE_RE, BUSINESS_TABLES, decide } from './maskRules';
import { queryReadOnly } from './readonly';
import { connectAnalyticsAdmin, META_DB } from './rebuild';
import { DEFAULT_ROWS, MAX_ROWS } from './sqlGuard';
import { ANALYTICS_VIEWS, VIEW_NAMES } from './views';

/**
 * 分析DB のテーブル・列の説明（v2.2.371。GET /api/v1/analysis/schema・MCP の describe_schema）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ Claude が SQL を書く前に読む。写していない列は「使えない」と理由つきで返す（無い列で SQL を書かないように）。
 * ⚠️ 説明は分析DB に写したテーブル定義書（table_definition・column_definition）と列のコメント。読むのは analytics_ro。
 * ⚠️ 全テーブルの列を一度に返すと大きすぎるので、一覧 → 必要なテーブルの詳細、の2段にする。
 * ─────────────────────────────────────────────
 */

export const MAX_DETAIL_TABLES = 10;
const MAX_LIST_DESCRIPTION = 120;

const METHOD_NOTE: Record<string, string> = {
  pseudo: '代理キー（元のメール・電話を伏せた64桁の記号。同じ人なら表をまたいで同じ値。JOIN と人数の数え上げに使える）',
  area: '都道府県＋市区町村まで（番地は無い）',
  urlpath: 'URL の ? と # より後ろを捨てた',
  scrub: '値の中のメール・電話を［メール］［電話］に置き換えた',
};

export const SQL_NOTES: readonly string[] = [
  'KPI（総反響・来場・次アポ・契約）の件数は、まずビュー v_kpi_actual（実績日起算）を使う。顧客の属性・媒体・担当は v_customer。数え方が画面・固定の道具と同じになる（v2.2.372）。',
  '分析DB は本番の写しで、毎晩 3 時台（日本時間）に作り直す。今日の分は入っていない（作り直した日時は meta を見る）。',
  '名前・電話・メール・番地・自由記述のメモは写していない。社員の名前（staff.name・各表の担当者）は使える。',
  '日付は文字列の列が多く、YYYY-MM-DD と YYYY/MM/DD が混ざる。月で比べるときは LEFT(REPLACE(列, \'-\', \'/\'), 7) のように「- を / にした先頭7文字」で比べる。',
  '事業：master_data＝注文営業、master_data_kaeru＝建売営業、master_data_resale＝中古リノベ。',
  'ビュー（v_ で始まる表）は画面・固定の道具と同じ数え方。生のテーブルから自分で数え方を組み立てた数字は、画面と違うことがある（違うときはその理由を説明する）。',
  `1文 15 秒まで。行は既定 ${DEFAULT_ROWS}・上限 ${MAX_ROWS}。行を並べるより GROUP BY で集計して返す。`,
  'お客様の情報が入るテーブルの文字の列は、値の中のメール・電話が［メール］［電話］に置き換わっている。',
];

interface Rebuilt { finishedAt: string; status: string; unclassified: string[] }
let rebuiltCache: { at: number; value: Rebuilt | null } | null = null;

/** 最後に作り終えた日時（60 秒覚えておく）。⚠️ analytics_meta は analytics_ro に見せないので管理者で読む */
export const latestRebuild = async (): Promise<Rebuilt | null> => {
  if (rebuiltCache && Date.now() - rebuiltCache.at < 60_000) return rebuiltCache.value;
  let value: Rebuilt | null = null;
  try {
    const admin = await connectAnalyticsAdmin();
    try {
      const [rows] = await admin.query<RowDataPacket[]>(
        `SELECT finished_at, status, unclassified_columns, unclassified_tables FROM \`${META_DB}\`.rebuild_log WHERE status IN ('ok', 'ok_with_errors') ORDER BY id DESC LIMIT 1`
      );
      const row = rows[0];
      if (row) {
        const list = (v: unknown): string[] => {
          try {
            const parsed: unknown = JSON.parse(String(v ?? '[]'));
            return Array.isArray(parsed) ? parsed.map(String) : [];
          } catch {
            return [];
          }
        };
        value = { finishedAt: String(row.finished_at), status: String(row.status), unclassified: [...list(row.unclassified_tables), ...list(row.unclassified_columns)] };
      }
    } finally {
      await admin.end().catch(() => undefined);
    }
  } catch (error) {
    logger.warn('analytics: 作り直しの記録を読めませんでした', error);
  }
  rebuiltCache = { at: Date.now(), value };
  return value;
};

interface StatusRow extends RowDataPacket { Name: string; Rows: number | null; Comment: string }
interface DefRow extends RowDataPacket { table_name: string; title: string; description: string | null }
interface ColRow extends RowDataPacket { Field: string; Type: string; Comment: string }
interface ColDefRow extends RowDataPacket { column_name: string; description: string | null }

const short = (text: string, max: number): string => (text.length > max ? `${text.slice(0, max)}…` : text);

const meta = async () => {
  const rebuilt = await latestRebuild();
  return {
    分析DB: 'analytics（本番の写し・個人情報を除いたもの・読み取り専用）',
    作り直した日時: rebuilt ? `${rebuilt.finishedAt}（日本時間）` : 'まだ作っていない（SQL は失敗する）',
    'SQL を書くときの注意': SQL_NOTES,
    // v2.2.372：本番に増えたがまだ写していない列・テーブル（定義に足すまで使えない）
    ...(rebuilt && rebuilt.unclassified.length > 0
      ? { まだ写していない新しい列: `${rebuilt.unclassified.slice(0, 30).join('、')}（個人情報かどうかを決めるまで使えない）` }
      : {}),
  };
};

/** 一覧：テーブルの名前・日本語の名前・行数（概算）・説明（短く） */
const listTables = async () => {
  const [statuses, defs] = await Promise.all([
    queryReadOnly<StatusRow>('SHOW TABLE STATUS'),
    queryReadOnly<DefRow>('SELECT table_name, title, description FROM table_definition'),
  ]);
  const defOf = new Map(defs.map((d) => [d.table_name, d]));
  return {
    meta: { ...(await meta()), 次にすること: 'SQL に使うテーブルを tables に入れて、もう一度呼ぶ（列の一覧と使えない列が出る）。' },
    tables: [
      ...ANALYTICS_VIEWS.map((v) => ({ table: v.name, 名前: v.title, 行数の目安: 0, 説明: short(v.description, 200) })),
      ...statuses
      .filter((s) => s.Name in MASK_POLICY)
      .map((s) => {
        const d = defOf.get(s.Name);
        return {
          table: s.Name,
          名前: d?.title ?? '',
          行数の目安: Number(s.Rows ?? 0),
          説明: short(d?.description || s.Comment || '', MAX_LIST_DESCRIPTION),
          ...(BUSINESS_TABLES.has(s.Name) ? { 区分: '業務の台帳（社員・店舗・物件・広告など）' } : {}),
        };
      }),
    ],
    写していないテーブル: Object.keys(EXCLUDED_TABLE_LIST).filter((t) => !BACKUP_TABLE_RE.test(t)),
  };
};

/** 詳細：テーブルごとの列（型・扱い・説明）と使えない列 */
const detailTables = async (tables: string[]) => {
  const unknown = tables.filter((t) => !(t in MASK_POLICY) && !VIEW_NAMES.has(t));
  if (unknown.length > 0) {
    throw AppError.badRequest(
      `分析DB に無いテーブルです：${unknown.join(', ')}。tables を付けずに呼ぶと一覧が出ます。`,
      { 写していないテーブル: unknown.filter((t) => t in EXCLUDED_TABLE_LIST).map((t) => `${t}：${EXCLUDED_TABLE_LIST[t]}`) }
    );
  }
  const details = [];
  for (const table of tables) {
    const view = ANALYTICS_VIEWS.find((v) => v.name === table);
    if (view) {
      // ⚠️ 名前は VIEW_NAMES のものだけ（上で確かめた）
      const cols = await queryReadOnly<ColRow>(`SHOW FULL COLUMNS FROM \`${table}\``);
      details.push({
        table,
        名前: view.title,
        説明: view.description,
        列: cols.map((c) => ({ name: c.Field, type: c.Type, 説明: view.columns[c.Field] ?? '' })),
        使えない列: [],
      });
      continue;
    }
    const policy = MASK_POLICY[table] ?? {};
    const [cols, defs, colDefs] = await Promise.all([
      // ⚠️ 名前は MASK_POLICY のキーだけ（上で確かめた）なので埋め込んでよい
      queryReadOnly<ColRow>(`SHOW FULL COLUMNS FROM \`${table}\``),
      queryReadOnly<DefRow>('SELECT table_name, title, description FROM table_definition WHERE table_name = ?', [table]),
      queryReadOnly<ColDefRow>('SELECT column_name, description FROM column_definition WHERE table_name = ?', [table]),
    ]);
    const descOf = new Map(colDefs.map((c) => [c.column_name, c.description ?? '']));
    details.push({
      table,
      名前: defs[0]?.title ?? '',
      説明: defs[0]?.description ?? '',
      列: cols.map((c) => {
        // ⚠️ 作り直しのときに変えた列は、列のコメントの末尾に「（分析DB：…）」が付いている
        const changed = /（分析DB：([^）]*)）$/.exec(c.Comment);
        const method = policy[c.Field];
        const note = (method && METHOD_NOTE[method]) || (changed ? METHOD_NOTE.scrub : undefined);
        return {
          name: c.Field,
          type: c.Type,
          説明: descOf.get(c.Field) || c.Comment.replace(/（分析DB：[^）]*）$/, ''),
          ...(note ? { 扱い: note } : {}),
        };
      }),
      使えない列: Object.entries(policy)
        .filter(([, m]) => m === 'drop')
        .map(([c]) => {
          const d = decide(table, c);
          return { name: c, 理由: d.method === 'drop' ? d.reason : '値にメール・電話が入っていた' };
        }),
    });
  }
  return { meta: await meta(), tables: details };
};

export const describeAnalytics = async (tables: string[]) =>
  tables.length === 0 ? listTables() : detailTables(tables);
