import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { anyMonthCondition } from '../../utils/period';
import { customerTrendSql } from '../customerTrend/queries';
import { counts } from '../teamSummary/kpi';
import type { Kpi } from '../teamSummary/kpi';
import { contextOf, CUSTOMER_COLUMNS, TABLE } from '../teamSummary/index';
import { mapSql } from './queries';
import type { MapCategory } from './queries';

/**
 * 反響MAP の GET（v2.2.352。shared/map/LeadMap.tsx・map/Map{Order,Kaeru,Resale}.tsx・teamSummary/TeamSummary.tsx）。
 *
 * ─────────────────────────────────────────────
 *   map_points  … 条件に合うお客様の「座標」と「エリア別の件数」と「件数」だけを返す（名前・住所の全文は返さない）
 *   map_options … 絞り込みの選択肢（販促媒体・店舗）
 *
 * 引数（map_points）：
 *   division      order / spec / used
 *   phase         lead / interview / contract
 *   basis         register（既定。反響MAP の画面）… 反響日の月で期間を絞り、フェーズは下の phaseOf（画面の getPhase の写し）
 *                 actual（チームサマリー。order・spec だけ）… 実績日起算（teamSummary/kpi.ts の counts）。lead＝総反響・interview＝来場・contract＝契約
 *   from・to      'YYYY-MM'（どちらも省略可。basis=actual は省略で今の期）
 *   medium・brand・shop・contractType・incomeFrom・incomeTo（basis=register）／section・shop（basis=actual）
 * 応答：{ status, total, points: [lat, lng][], areas: { name, count }[], center?: [lat, lng] }
 *   ⚠️ center は shop を指定し、shop_list にその店舗の座標（lat・lng）があるときだけ（v2.2.353〜。地図をその位置から開く）
 *
 * ⚠️⚠️ basis=register の絞り込みは、v2.2.351 まで画面（Map*.tsx）が行っていたものをそのまま写している。
 *   ⚠️ 画面の予備（② に届かないとき。frontend/src/shared/map/leadMapApi.ts の filterMapRows）も同じ判定。片方だけ直さないこと。
 *   ⚠️ 「lead」は「来場にも契約にも進んでいない反響だけ」（ボタンの名前は全反響。2026-12-07 に今のままと決定）。
 * ⚠️ 期間は反響日の「-」を「/」にした先頭7文字で比べる（v2.2.351 までは日付で比べていた）。
 *   ⚠️ 期間を選んだら、反響日が 'YYYY/MM' の形でない行（空・NULL・取り込みの見出しの「反響日時」など）は入れない。
 *     ⚠️ v2.2.351 までの画面は NULL を 1970年 と読み、「終了月だけ」のときに含めていた（2026-12-07 に含めないと決めた）。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket { [key: string]: unknown }
type Body = Record<string, unknown>;
type Result = { httpStatus: number; body: Record<string, unknown> };
type Row = Record<string, string>;
export type MapPhase = 'lead' | 'interview' | 'contract';

const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v).trim());
const bad = (message: string): Result => ({ httpStatus: 400, body: { status: 'error', message } });
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const PHASES: MapPhase[] = ['lead', 'interview', 'contract'];
const KPI_OF: Record<MapPhase, Kpi> = { lead: 'register', interview: 'interview', contract: 'contract' };

const categoryOf = (v: unknown): MapCategory | null => {
  const s = text(v);
  return s === 'order' || s === 'spec' || s === 'used' ? s : null;
};

// ---------------------------------------------------------------------------
// 判定（⚠️ 画面の予備 leadMapApi.ts の filterMapRows と同じ）
// ---------------------------------------------------------------------------

const isTruthy = (val: string | undefined) => {
  if (!val) return false;
  const t = val.trim();
  return t !== '' && t !== '0' && t.toLowerCase() !== 'false' && t !== 'null';
};

/** フェーズ（Map{Order,Kaeru,Resale}.tsx の getPhase の写し） */
export const phaseOf = (category: MapCategory, item: Row): MapPhase => {
  if (category === 'order') {
    if (item.status === '契約済み') return 'contract';
    if (isTruthy(item.screening) || isTruthy(item.interview) || isTruthy(item.contract)) return 'interview';
    return 'lead';
  }
  if (category === 'spec') {
    if (item.status === '契約済み' || item.status === '解約') return 'contract';
    if (isTruthy(item.tour) || isTruthy(item.interview) || isTruthy(item.contract)) return 'interview';
    return 'lead';
  }
  if (isTruthy(item.contract) || isTruthy(item.brokerage)) return 'contract';
  if (isTruthy(item.tour) || isTruthy(item.interview) || isTruthy(item.assess)) return 'interview';
  return 'lead';
};

/** 年収（万円）。「万円」「,」を除いて数にする。読めなければ null */
const incomeOf = (v: string | undefined): number | null => {
  if (!v) return null;
  const n = Number(v.replace(/万円/g, '').replace(/,/g, '').trim());
  return Number.isNaN(n) ? null : n;
};

/** 年収の条件（incomeFrom・incomeTo は 100万円 単位の 1〜30。0・空は指定なし） */
const incomeMatch = (v: string | undefined, from: number, to: number): boolean => {
  if (from <= 0 && to <= 0) return true;
  const n = incomeOf(v);
  if (n === null) return false;
  if (from > 0 && n < from * 100) return false;
  if (to > 0 && n > to * 100) return false;
  return true;
};

/** エリア（住所の先頭3つの区切りをつなぎ、最初の数字の前まで）。⚠️ 画面の buildAreaList の写し */
export const areaOf = (address: string | undefined): string => {
  const s = (address ?? '').replace(/〒\s*[0-9０-９\-ー]*/g, '').trim();
  const joined = s.split(' ').slice(0, 3).join('');
  const idx = joined.search(/[0-9０-９]/);
  return idx === -1 ? joined : joined.substring(0, idx);
};

/** 座標（'lat,lng'）。読めなければ null。⚠️ 小数6桁（約10cm）に丸めて転送量を減らす */
const pointOf = (v: string | undefined): [number, number] | null => {
  if (!v || v === '取得不可') return null;
  const [a, b] = v.split(',');
  const lat = Number(a);
  const lng = Number(b);
  if (a === undefined || b === undefined || Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return [Math.round(lat * 1e6) / 1e6, Math.round(lng * 1e6) / 1e6];
};

/** 応答の形にまとめる（座標・エリア別の件数の多い順・件数） */
const summarize = (rows: Row[]): Record<string, unknown> => {
  const points: [number, number][] = [];
  const areas = new Map<string, number>();
  for (const r of rows) {
    const p = pointOf(r.lat_lng);
    if (p) points.push(p);
    const a = areaOf(r.full_address);
    if (a !== '') areas.set(a, (areas.get(a) ?? 0) + 1);
  }
  return {
    status: 'ok',
    total: rows.length,
    points,
    areas: [...areas].map(([name, count]) => ({ name, count })).sort((x, y) => y.count - x.count),
  };
};

const rowsOf = (rows: DynamicRow[]): Row[] =>
  rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, text(v)])) as Row);

// ---------------------------------------------------------------------------
// map_points
// ---------------------------------------------------------------------------

/** 反響MAP の画面：反響日起算＋getPhase */
const pointsByRegister = async (category: MapCategory, body: Body): Promise<Result> => {
  const from = text(body.from);
  const to = text(body.to);
  if ((from && !MONTH.test(from)) || (to && !MONTH.test(to))) return bad('期間の指定が正しくありません');
  const incomeFrom = Number(text(body.incomeFrom) || 0);
  const incomeTo = Number(text(body.incomeTo) || 0);
  if (Number.isNaN(incomeFrom) || Number.isNaN(incomeTo)) return bad('年収の指定が正しくありません');
  const phase = text(body.phase) as MapPhase;

  // ⚠️ 列名は固定（mapSql の別名）。利用者の値は ? で渡す
  const conds: string[] = [];
  const params: string[] = [];
  const registerMonth = `LEFT(REPLACE(COALESCE(step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99, ''), '-', '/'), 7)`;
  // ⚠️ 期間を選んだら、反響日が 'YYYY/MM' の形の行だけ（空・「反響日時」などの文字の行は入れない。文字の比較だと日本語は数字より大きい）
  if (from || to) conds.push(`${registerMonth} REGEXP '^[0-9]{4}/[0-9]{2}$'`);
  if (from) { conds.push(`${registerMonth} >= ?`); params.push(from.replace('-', '/')); }
  if (to) { conds.push(`${registerMonth} <= ?`); params.push(to.replace('-', '/')); }
  if (text(body.medium)) { conds.push('sales_promotion_name = ?'); params.push(text(body.medium)); }
  if (text(body.brand)) { conds.push('LEFT(in_charge_store, 2) = ?'); params.push(text(body.brand)); }
  if (text(body.shop)) { conds.push('in_charge_store = ?'); params.push(text(body.shop)); }
  if (text(body.contractType)) { conds.push(`COALESCE(current_contract_type, '') LIKE CONCAT('%', ?, '%')`); params.push(text(body.contractType)); }

  const sql = mapSql(category).customer + conds.map((c) => ` AND ${c}`).join('');
  const rows = rowsOf(await query<DynamicRow>(sql, params)).filter((r) =>
    r.lat_lng !== '' && incomeMatch(r.income, incomeFrom, incomeTo) && phaseOf(category, r) === phase);
  return { httpStatus: 200, body: summarize(rows) };
};

/** チームサマリー：実績日起算（上の表と同じ数え方） */
const pointsByActual = async (category: MapCategory, body: Body): Promise<Result> => {
  if (category === 'used') return bad('中古リノベは実績日起算の地図がありません');
  const c = await contextOf({ ...body, division: category });
  if ('httpStatus' in c) return c;
  const phase = text(body.phase) as MapPhase;
  const dateCond = anyMonthCondition(customerTrendSql(c.division).dateColumns.map((col) => `m.${col}`), c.months);
  const shopCond = c.shops === null ? '' : c.shops.length === 0 ? ' AND 1 = 0' : ` AND m.in_charge_store IN (${c.shops.map(() => '?').join(', ')})`;
  const rows = rowsOf(await query<DynamicRow>(
    `SELECT ${CUSTOMER_COLUMNS[c.division]}, COALESCE(m.lat_lng, '') AS lat_lng, COALESCE(m.full_address, '') AS full_address
       FROM ${TABLE[c.division]} m
      WHERE m.show_dashboard = 1 AND ${dateCond.sql}${shopCond}`,
    [...dateCond.params, ...(c.shops ?? [])]
  )).filter((r) => counts(c.division, r, KPI_OF[phase], c.inPeriod));
  return { httpStatus: 200, body: summarize(rows) };
};

/**
 * 店舗の位置（shop_list.lat・lng。v2.2.353〜）。座標が無い店舗・読めなかったときは null。
 * ⚠️ 読めなくても地図は出す（① の SQL で列を足す前に ② が上がっても止めない）。
 */
const shopCenter = async (shop: string): Promise<[number, number] | null> => {
  try {
    const rows = await query<DynamicRow>(
      'SELECT lat, lng FROM shop_list WHERE shop = ? AND lat IS NOT NULL AND lng IS NOT NULL LIMIT 1', [shop]);
    if (rows.length === 0) return null;
    const lat = Number(rows[0].lat);
    const lng = Number(rows[0].lng);
    return Number.isNaN(lat) || Number.isNaN(lng) ? null : [lat, lng];
  } catch (e) {
    console.error('[map_points] 店舗の位置を読めませんでした:', e);
    return null;
  }
};

const pointsOf = async (category: MapCategory, body: Body): Promise<Result> => {
  const basis = text(body.basis) || 'register';
  if (basis === 'register') return pointsByRegister(category, body);
  if (basis === 'actual') return pointsByActual(category, body);
  return bad('数え方の指定が正しくありません');
};

export const runMapPoints = async (body: Body): Promise<Result> => {
  const category = categoryOf(body.division);
  if (category === null) return bad('事業の指定が正しくありません');
  if (!PHASES.includes(text(body.phase) as MapPhase)) return bad('フェーズの指定が正しくありません');
  const shop = text(body.shop);
  const [result, center] = await Promise.all([pointsOf(category, body), shop ? shopCenter(shop) : Promise.resolve(null)]);
  // ⚠️ 店舗を選んでいて、その店舗に座標があれば center（画面は地図をそこへ移す）
  return result.httpStatus === 200 && center ? { ...result, body: { ...result.body, center } } : result;
};

// ---------------------------------------------------------------------------
// map_options
// ---------------------------------------------------------------------------

/** 販促媒体・店舗の名前（⚠️ 中古リノベは店舗を返さない。画面が固定の3つを出す） */
export const runMapOptions = async (body: Body): Promise<Result> => {
  const category = categoryOf(body.division);
  if (category === null) return bad('事業の指定が正しくありません');
  const sql = mapSql(category);
  const [medium, shop] = await Promise.all([
    query<DynamicRow>(sql.medium),
    sql.division === null ? Promise.resolve([] as DynamicRow[]) : query<DynamicRow>(sql.shop, [sql.division]),
  ]);
  return {
    httpStatus: 200,
    body: {
      status: 'ok',
      medium: medium.map((m) => text(m.medium)).filter((m) => m !== ''),
      shop: shop.map((s) => text(s.shop)).filter((s) => s !== ''),
    },
  };
};
