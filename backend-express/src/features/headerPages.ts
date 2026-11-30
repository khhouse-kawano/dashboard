import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../db/pool';
import { listAccessLog } from './accessLog';
import { listSecurityLog } from './securityLog';
import { AUTH_BRANDS, runAuthAccessTimesFor, runAuthList, runStaffEdit } from './staffAdmin';
import { listSyncLog } from './syncLog';

/**
 * v2.2.319 ヘッダー「システム管理」の6画面を少しずつ読む（GET・30件ずつ）。
 *
 * ─────────────────────────────────────────────
 *   header_staff_page  … 人事マスタ（EditStaff.tsx）
 *   header_auth_page   … ログイン権限（EditAuth.tsx）。その30人の総アクセス時間も
 *   header_shop_page   … 店舗マスタ（EditShop.tsx）。⚠️ ① の header_shop_edit.php と同じ表を読む
 *   security_log_page  … セキュリティログ（SecurityLog.tsx）
 *   sync_log_page      … ポータル連携ログ（SyncLog.tsx）
 *   access_log_page    … アクセス記録（AccessLog.tsx）の明細
 *
 * ⚠️ 引数：画面ごとの絞り込み・sort・dir・offset・limit（既定 0・30）。
 * ⚠️ 応答：{ status: 'ok', rows, total, offset, ...meta }。⚠️ meta（選択肢・KPI・集計）は offset 0 のときだけ付ける。
 * ⚠️ 今までの一覧の処理（runStaffEdit・listSecurityLog など）の結果を、絞って並べてから切る（⚠️ 一覧の処理は変えていない）。
 *   ⚠️ ログは今までどおり新しい順に上限（2,000行など）まで読み、その中で並べ替える（画面で並べていたときと同じ範囲）。
 * ⚠️⚠️ 画面の予備（② に届かないとき。frontend/src/components/header/system/headerPageRules.ts）と同じ式にしてある。片方だけ直さない。
 * ⚠️ 絞り込みのキーに category を使わない（本文の category はゲートウェイの鍵に入り、502「ループ検知」になる）。
 * ─────────────────────────────────────────────
 */

type Row = Record<string, unknown>;
type Body = Record<string, unknown>;

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 500;

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));

/** offset・limit（⚠️ 数でない・範囲外は既定に） */
const pageArgs = (body: Body): { offset: number; limit: number } => {
  const offset = Math.floor(Number(body.offset));
  const limit = Math.floor(Number(body.limit));
  return {
    offset: Number.isFinite(offset) && offset > 0 ? offset : 0,
    limit: Number.isFinite(limit) && limit > 0 ? Math.min(limit, MAX_LIMIT) : DEFAULT_LIMIT,
  };
};

/** 1ページ分を切って返す。⚠️ meta は offset 0 のときだけ。⚠️ meta の status（一覧の 'success' など）は 'ok' で上書きする */
const pageOf = <T>(rows: T[], body: Body, meta: Row = {}): Row => {
  const { offset, limit } = pageArgs(body);
  return { ...(offset === 0 ? meta : {}), status: 'ok', rows: rows.slice(offset, offset + limit), total: rows.length, offset };
};

/** 並べ替え（⚠️ 今までの画面の並べ替えと同じ。数どうしは数で、それ以外は日本語の文字の順） */
export const compareBy = (key: string, order: 'asc' | 'desc') => (a: Row, b: Row): number => {
  const dir = order === 'asc' ? 1 : -1;
  const av = a[key] ?? '';
  const bv = b[key] ?? '';
  if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
  return String(av).localeCompare(String(bv), 'ja') * dir;
};

/** sort・dir（⚠️ 許した列だけ。無ければ既定） */
const sortArgs = (body: Body, keys: readonly string[], fallback: { key: string; order: 'asc' | 'desc' }) => {
  const key = str(body.sort);
  if (!keys.includes(key)) return fallback;
  return { key, order: str(body.dir) === 'asc' ? 'asc' as const : 'desc' as const };
};

// ===========================================================================
// 人事マスタ
// ===========================================================================

/** 絞り込み（⚠️ EditStaff.tsx の以前の絞り込みと同じ。空は「すべて」） */
export const STAFF_FILTER_KEYS = ['period', 'shop', 'status', 'section', 'position'] as const;

export const filterStaff = (rows: Row[], c: Record<string, string>): Row[] =>
  rows.filter((r) => STAFF_FILTER_KEYS.every((k) => (c[k] ?? '') === '' || str(r[k]) === c[k]));

/** 並び（⚠️ 以前の画面と同じ。ID（khg_id）のある人を ID の数の順、無い人はそのあとに元の順） */
export const orderStaff = (rows: Row[]): Row[] => [
  ...rows.filter((s) => s.khg_id).sort((a, b) => Number(a.khg_id) - Number(b.khg_id)),
  ...rows.filter((s) => !s.khg_id),
];

export const runStaffPage = async (body: Body): Promise<Row> => {
  const all = await runStaffEdit();
  const conditions = Object.fromEntries(STAFF_FILTER_KEYS.map((k) => [k, str(body[k]).trim()]));
  const rows = orderStaff(filterStaff(all.staff as Row[], conditions));
  return pageOf(rows, body, { section: all.section, shop: all.shop, auth_names: all.auth_names });
};

// ===========================================================================
// ログイン権限
// ===========================================================================

/** 権限の並び（⚠️ 選択肢の順。選択肢に無い権限は最後。EditAuth.tsx の brandOrder と同じ） */
const brandOrder = (brand: unknown): number => {
  const index = (AUTH_BRANDS as readonly string[]).indexOf(str(brand));
  return index === -1 ? AUTH_BRANDS.length : index;
};

export const orderAuth = (rows: Row[]): Row[] =>
  rows.filter((s) => s.mail).sort((a, b) => brandOrder(a.brand) - brandOrder(b.brand));

export const runAuthPage = async (body: Body): Promise<Row> => {
  const { staff } = await runAuthList();
  const page = pageOf(orderAuth(staff as unknown as Row[]), body);
  // ⚠️ 総アクセス時間はこのページの人だけ（全員分は log を数百MB読むため）
  const times = await runAuthAccessTimesFor((page.rows as Row[]).map((r) => Number(r.id)));
  return { ...page, times };
};

// ===========================================================================
// 店舗マスタ
// ===========================================================================

/** ⚠️ ① の header_shop_edit.php と同じ（SELECT * FROM shop_list。並べ替えない） */
export const runShopPage = async (body: Body): Promise<Row> => {
  const shops = await query<RowDataPacket>('SELECT * FROM shop_list');
  return pageOf(shops as Row[], body);
};

// ===========================================================================
// ログ（セキュリティ・ポータル連携・アクセス記録）
// ===========================================================================

/** 「要注意の IP だけ」（⚠️ SecurityLog.tsx の以前の絞り込みと同じ） */
export const filterFlagged = (rows: Row[], flags: Record<string, unknown>, flagged: boolean): Row[] =>
  (flagged ? rows.filter((r) => flags[str(r.ip)] !== undefined) : rows);

const SECURITY_SORT_KEYS = ['occurredAt', 'event', 'count', 'staffName', 'ip', 'request'] as const;

export const runSecurityLogPage = async (body: Body): Promise<Row> => {
  const { rows, ...meta } = await listSecurityLog(body);
  const flags = (meta.flags ?? {}) as Record<string, unknown>;
  const sort = sortArgs(body, SECURITY_SORT_KEYS, { key: 'occurredAt', order: 'desc' });
  const list = [...filterFlagged(rows as Row[], flags, str(body.flagged) === '1')].sort(compareBy(sort.key, sort.order));
  return pageOf(list, body, meta);
};

const SYNC_SORT_KEYS = ['started_at', 'task', 'status', 'duration_ms', 'route'] as const;

/** 状態ごとの数（⚠️ SyncLog.tsx の以前の KPI と同じ。期間・絞り込みの行すべてで数える） */
export const syncCounts = (rows: Row[]): Record<string, number> => {
  const c: Record<string, number> = { success: 0, partial: 0, failure: 0 };
  rows.forEach((r) => { c[str(r.status)] = (c[str(r.status)] ?? 0) + 1; });
  return c;
};

export const runSyncLogPage = async (body: Body): Promise<Row> => {
  const { rows, ...meta } = (await listSyncLog(body)).body;
  const all = (rows ?? []) as Row[];
  const sort = sortArgs(body, SYNC_SORT_KEYS, { key: 'started_at', order: 'desc' });
  return pageOf([...all].sort(compareBy(sort.key, sort.order)), body, { ...meta, counts: syncCounts(all) });
};

const ACCESS_SORT_KEYS = ['openedAt', 'staffName', 'path', 'seconds', 'ip'] as const;

export const runAccessLogPage = async (body: Body): Promise<Row> => {
  const { rows, ...meta } = await listAccessLog(body);
  const sort = sortArgs(body, ACCESS_SORT_KEYS, { key: 'openedAt', order: 'desc' });
  return pageOf([...(rows as Row[])].sort(compareBy(sort.key, sort.order)), body, meta);
};
