/**
 * v2.2.365 土地情報DB の画面（components/estateDb/EstateDb.tsx）が読む GET 3本。
 *
 * ─────────────────────────────────────────────
 *   estate_list           一覧を offset／limit で（usePagedList）。KPI・市区町村の選択肢は offset 0 のときだけ
 *   estate_map_points     地図の点（絞り込みは一覧と同じ。経緯度のある物件だけ・軽い形）
 *   estate_price_history  1物件の履歴（新着・値下げ・値上げ・再掲載・項目の変化）
 *
 * ⚠️ 絞り込みのキーは画面の URL にも出る（GET 化の決まり）。site・city・type・status・priceMin・priceMax・tsuboMin・tsuboMax・recent・q・sort・dir。
 * ⚠️ 価格は price_min（万円）、坪数は land_m2_min × 0.3025 で比べる（幅のある物件は下限で）。価格・面積が未定の物件は、その条件を付けると出ない。
 * ⚠️ 状態の既定は active（掲載中）。'all' で全部。
 * ⚠️ ② だけの表なので、① の予備（POST）は無い。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { query, type SqlParam } from '../../db/pool';
import { SITES } from './sites';

const TSUBO_PER_M2 = 0.3025;
const TYPES = ['land', 'conditional', 'subdivision', 'other'] as const;
const STATUSES = ['active', 'check', 'ended'] as const;
/** 期間の絞り込み：新着（初めて見た日）・値下げ（値下げの履歴の日）。⚠️ days 0 は今日（日本時間の0時から。KPI の「今日の新着」と同じ） */
const RECENT: Record<string, { kind: 'new' | 'down'; days: number }> = {
  new1: { kind: 'new', days: 0 }, new7: { kind: 'new', days: 7 }, new30: { kind: 'new', days: 30 },
  down7: { kind: 'down', days: 7 }, down30: { kind: 'down', days: 30 },
};
/** 並べ替えのキー → 列（⚠️ NULL は向きにかかわらず最後） */
const SORTS: Record<string, string> = {
  lastSeen: 'l.last_seen_at',
  firstSeen: 'l.first_seen_at',
  price: 'l.price_min',
  tsubo: 'l.land_m2_min',
  tsuboPrice: 'l.tsubo_price',
};
const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;
/** 地図に出す点の上限 */
const MAX_POINTS = 5000;

const jst = (offsetDays = 0): string =>
  new Date(Date.now() + 9 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 19).replace('T', ' ');
/** 期間の始まり（days 0 は今日の0時） */
const since = (days: number): string => (days === 0 ? `${jst().slice(0, 10)} 00:00:00` : jst(-days));
const str = (v: unknown, max = 100): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (v: unknown): number | null => {
  const s = str(v, 20);
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const oneOf = <T extends string>(v: unknown, list: readonly T[]): T | '' => (list.includes(str(v) as T) ? (str(v) as T) : '');

/** 絞り込みの WHERE（一覧・地図で同じ） */
const buildWhere = (p: Record<string, unknown>): { where: string; params: SqlParam[] } => {
  const conds: string[] = [];
  const params: SqlParam[] = [];
  const site = oneOf(p.site, SITES);
  if (site) { conds.push('l.site = ?'); params.push(site); }
  const city = str(p.city, 50);
  if (city) { conds.push('l.city = ?'); params.push(city); }
  const type = oneOf(p.type, TYPES);
  if (type) { conds.push('l.property_type = ?'); params.push(type); }
  const status = str(p.status) === 'all' ? 'all' : oneOf(p.status, STATUSES) || 'active';
  if (status !== 'all') { conds.push('l.status = ?'); params.push(status); }
  const priceMin = num(p.priceMin);
  if (priceMin !== null) { conds.push('l.price_min >= ?'); params.push(priceMin); }
  const priceMax = num(p.priceMax);
  if (priceMax !== null) { conds.push('l.price_min <= ?'); params.push(priceMax); }
  const tsuboMin = num(p.tsuboMin);
  if (tsuboMin !== null) { conds.push('l.land_m2_min >= ?'); params.push(tsuboMin / TSUBO_PER_M2); }
  const tsuboMax = num(p.tsuboMax);
  if (tsuboMax !== null) { conds.push('l.land_m2_min <= ?'); params.push(tsuboMax / TSUBO_PER_M2); }
  const recent = RECENT[str(p.recent)];
  if (recent?.kind === 'new') { conds.push('l.first_seen_at >= ?'); params.push(since(recent.days)); }
  if (recent?.kind === 'down') {
    conds.push("EXISTS (SELECT 1 FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_down' AND h.created_at >= ?)");
    params.push(since(recent.days));
  }
  const q = str(p.q, 50);
  if (q) {
    conds.push('(l.title LIKE ? OR l.address_raw LIKE ? OR l.company LIKE ? OR l.access LIKE ?)');
    const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    params.push(like, like, like, like);
  }
  return { where: conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '', params };
};

interface ListRow extends RowDataPacket {
  id: number;
  site: string;
  site_listing_id: string;
  url: string;
  title: string;
  property_type: string;
  price_text: string;
  price_min: string | null;
  land_area_text: string;
  land_m2_min: string | null;
  tsubo_price: string | null;
  coverage_ratio: string | null;
  floor_area_ratio: string | null;
  address_raw: string;
  city: string;
  town: string;
  access: string;
  company: string;
  building_condition: string;
  status: string;
  geo_source: string;
  first_seen_at: string;
  last_seen_at: string;
  down_at: string | null;
  up_at: string | null;
}

const toNum = (v: string | null): number | null => (v === null ? null : Number(v));

const toRow = (r: ListRow) => ({
  id: r.id,
  site: r.site,
  siteListingId: r.site_listing_id,
  url: r.url,
  title: r.title,
  propertyType: r.property_type,
  priceText: r.price_text,
  priceMin: toNum(r.price_min),
  landAreaText: r.land_area_text,
  landM2: toNum(r.land_m2_min),
  tsubo: r.land_m2_min === null ? null : Math.round(Number(r.land_m2_min) * TSUBO_PER_M2 * 100) / 100,
  tsuboPrice: toNum(r.tsubo_price),
  coverage: toNum(r.coverage_ratio),
  floorArea: toNum(r.floor_area_ratio),
  address: r.address_raw,
  city: r.city,
  town: r.town,
  access: r.access,
  company: r.company,
  buildingCondition: r.building_condition,
  status: r.status,
  geoSource: r.geo_source,
  firstSeenAt: r.first_seen_at,
  lastSeenAt: r.last_seen_at,
  /** 直近の値下げ・値上げの日時（無ければ null） */
  downAt: r.down_at,
  upAt: r.up_at,
});

interface CountRow extends RowDataPacket { n: number }
interface CityRow extends RowDataPacket { city: string; n: number }

/**
 * KPI（絞り込みに関係なく全体）と市区町村の選択肢（掲載中の件数つき）。offset 0 のときだけ。
 * ⚠️ 新着・値下げは掲載中だけ数える（カードを押したときの絞り込み recent=new1・down7 と同じ件数になるように）
 */
const listMeta = async () => {
  const [[kpi], [down], cities] = await Promise.all([
    query<RowDataPacket & { active: number; check_count: number; new_today: number }>(
      `SELECT SUM(status = 'active') AS active, SUM(status = 'check') AS check_count, SUM(status = 'active' AND first_seen_at >= ?) AS new_today FROM estate_listing`,
      [since(RECENT.new1.days)],
    ),
    query<CountRow>(
      `SELECT COUNT(DISTINCT h.listing_id) AS n FROM estate_listing_history h JOIN estate_listing l ON l.id = h.listing_id
        WHERE l.status = 'active' AND h.change_type = 'price_down' AND h.created_at >= ?`,
      [since(RECENT.down7.days)],
    ),
    query<CityRow>("SELECT city, COUNT(*) AS n FROM estate_listing WHERE status = 'active' AND city <> '' GROUP BY city ORDER BY n DESC, city"),
  ]);
  return {
    kpi: {
      active: Number(kpi?.active ?? 0),
      newToday: Number(kpi?.new_today ?? 0),
      priceDownWeek: Number(down?.n ?? 0),
      check: Number(kpi?.check_count ?? 0),
    },
    cities: cities.map((c) => ({ city: c.city, count: Number(c.n) })),
  };
};

export const runEstateList = async (body: unknown) => {
  const p = (body ?? {}) as Record<string, unknown>;
  const { where, params } = buildWhere(p);
  const offset = Math.max(0, Math.floor(num(p.offset) ?? 0));
  const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(num(p.limit) ?? DEFAULT_LIMIT)));
  const column = SORTS[str(p.sort)] ?? SORTS.lastSeen;
  const dir = str(p.dir) === 'asc' ? 'ASC' : 'DESC';

  const [rows, [count], meta] = await Promise.all([
    query<ListRow>(
      `SELECT l.id, l.site, l.site_listing_id, l.url, l.title, l.property_type, l.price_text, l.price_min, l.land_area_text, l.land_m2_min,
              l.tsubo_price, l.coverage_ratio, l.floor_area_ratio, l.address_raw, l.city, l.town, l.access, l.company,
              l.building_condition, l.status, l.geo_source, l.first_seen_at, l.last_seen_at,
              (SELECT MAX(h.created_at) FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_down') AS down_at,
              (SELECT MAX(h.created_at) FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_up') AS up_at
         FROM estate_listing l ${where}
        ORDER BY ${column} IS NULL, ${column} ${dir}, l.id DESC
        LIMIT ${limit} OFFSET ${offset}`,
      params,
    ),
    query<CountRow>(`SELECT COUNT(*) AS n FROM estate_listing l ${where}`, params),
    offset === 0 ? listMeta() : Promise.resolve(null),
  ]);
  return { status: 'ok', rows: rows.map(toRow), total: Number(count?.n ?? 0), offset, ...(meta ?? {}) };
};

interface PointRow extends RowDataPacket {
  id: number;
  site: string;
  url: string;
  title: string;
  price_text: string;
  land_m2_min: string | null;
  address_raw: string;
  lat: string;
  lng: string;
  geo_source: string;
}

export const runEstateMapPoints = async (body: unknown) => {
  const { where, params } = buildWhere((body ?? {}) as Record<string, unknown>);
  const geoWhere = `${where ? `${where} AND` : 'WHERE'} l.lat IS NOT NULL AND l.lng IS NOT NULL`;
  const [points, [count]] = await Promise.all([
    query<PointRow>(
      `SELECT l.id, l.site, l.url, l.title, l.price_text, l.land_m2_min, l.address_raw, l.lat, l.lng, l.geo_source
         FROM estate_listing l ${geoWhere} ORDER BY l.last_seen_at DESC LIMIT ${MAX_POINTS + 1}`,
      params,
    ),
    query<CountRow>(`SELECT COUNT(*) AS n FROM estate_listing l ${where}`, params),
  ]);
  return {
    status: 'ok',
    total: Number(count?.n ?? 0),
    truncated: points.length > MAX_POINTS,
    points: points.slice(0, MAX_POINTS).map((r) => ({
      id: r.id,
      site: r.site,
      url: r.url,
      title: r.title,
      priceText: r.price_text,
      tsubo: r.land_m2_min === null ? null : Math.round(Number(r.land_m2_min) * TSUBO_PER_M2 * 100) / 100,
      address: r.address_raw,
      lat: Number(r.lat),
      lng: Number(r.lng),
      geoSource: r.geo_source,
    })),
  };
};

interface HistoryRow extends RowDataPacket {
  id: number;
  change_type: string;
  price_before: string | null;
  price_after: string | null;
  before_json: string | null;
  after_json: string | null;
  created_at: string;
  staff_name: string | null;
}

const parseJson = (s: string | null): Record<string, unknown> | null => {
  if (!s) return null;
  try {
    const v = JSON.parse(s) as unknown;
    return v && typeof v === 'object' ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};

export const runEstatePriceHistory = async (body: unknown) => {
  const id = Math.floor(num((body as Record<string, unknown> | null)?.id) ?? 0);
  if (id <= 0) return { httpStatus: 400, body: { status: 'error', message: 'id がありません' } };
  const [[listing], history] = await Promise.all([
    query<ListRow>(
      `SELECT l.*, NULL AS down_at, NULL AS up_at FROM estate_listing l WHERE l.id = ?`,
      [id],
    ),
    query<HistoryRow>(
      `SELECT h.id, h.change_type, h.price_before, h.price_after, h.before_json, h.after_json, h.created_at, s.name AS staff_name
         FROM estate_listing_history h LEFT JOIN staff s ON s.id = h.staff_id
        WHERE h.listing_id = ? ORDER BY h.created_at DESC, h.id DESC LIMIT 200`,
      [id],
    ),
  ]);
  if (!listing) return { httpStatus: 404, body: { status: 'error', message: '物件が見つかりません' } };
  return {
    httpStatus: 200,
    body: {
      status: 'ok',
      listing: toRow(listing),
      history: history.map((h) => ({
        id: h.id,
        changeType: h.change_type,
        priceBefore: toNum(h.price_before),
        priceAfter: toNum(h.price_after),
        before: parseJson(h.before_json),
        after: parseJson(h.after_json),
        createdAt: h.created_at,
        staffName: h.staff_name ?? '',
      })),
    },
  };
};
