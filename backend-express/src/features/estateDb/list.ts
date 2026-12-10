/**
 * 土地情報の画面（v2.2.365 新規。v2.2.367 から components/estate/Estate.tsx。以前は「土地情報DB」）が読む GET 3本。
 *
 * ─────────────────────────────────────────────
 *   estate_list           一覧を offset／limit で（usePagedList）。KPI・市区町村の選択肢は offset 0 のときだけ
 *   estate_map_points     地図の点（絞り込みは一覧と同じ。経緯度のある物件だけ・軽い形）。v2.2.367〜 地図の中心（lat・lng）と zoom を渡すと、その周りだけ
 *   estate_price_history  1物件の履歴（新着・値下げ・値上げ・再掲載・項目の変化）
 *
 * ⚠️ 絞り込みのキーは画面の URL にも出る（GET 化の決まり）。site・city・type・priceMin・priceMax・tsuboMin・tsuboMax・recent・q・group・elementary・junior・sort・dir。
 * ⚠️ v2.2.374 学校区：elementary・junior は学校区の鍵（school_district.district_key。学校コード）。物件の学校区は schoolDistrict/assign.ts が付ける。
 *   学校区の選択肢（schools）は市区町村を選んだときだけ返す（九州全体だと数千校になるため）。言葉（q）は学校名にも当てる。
 * ⚠️ v2.2.366 既定で同じ土地（名寄せ。group.ts）を1行にまとめる（group=off で掲載ごと）。行には同じ土地のほかの掲載（others）を付ける。
 * ⚠️ 価格は price_min（万円）、坪数は land_m2_min × 0.3025 で比べる（幅のある物件は下限で）。価格・面積が未定の物件は、その条件を付けると出ない。
 * ⚠️ 状態の既定は active（掲載中）。'all' で全部。
 * ⚠️ ② だけの表なので、① の予備（POST）は無い。
 * ⚠️ v2.2.376 顧客の編集の「土地検索」：wishElementary・wishJunior・wishPlace（wish.ts。希望の学校区・建設予定地のどれかに合う土地）。
 *   これがあるときは「両方に合う」を先に並べる。meta=off で KPI・選択肢を返さない（顧客の編集では使わないため）。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { query, type SqlParam } from '../../db/pool';
import { SITES } from './sites';
import { wishMatch } from './wish';

const TSUBO_PER_M2 = 0.3025;
const TYPES = ['land', 'conditional', 'subdivision', 'other'] as const;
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

/**
 * v2.2.367 地図の中心から読む範囲（緯度の片側の幅。度）。zoom がこの値以上なら、この幅。
 * ⚠️ 地図の見える範囲より少し広く取る（経度は横長の地図に合わせて LNG_RATIO 倍）。画面は中心を幅の 1/4 刻みに丸めて送るので、少し動かしただけでは読み直さない。
 */
const SPAN_BY_ZOOM: ReadonlyArray<readonly [number, number]> = [[15, 0.02], [13, 0.08], [11, 0.3], [9, 1.2]];
const WIDEST_SPAN = 4;
const LNG_RATIO = 2;
const latSpanOf = (zoom: number): number => SPAN_BY_ZOOM.find(([z]) => zoom >= z)?.[1] ?? WIDEST_SPAN;
/** 中心から読むときの点の上限（⚠️ 送る量を抑える。超えたら truncated） */
const MAX_POINTS_IN_VIEW = 2000;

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

/** 絞り込みの条件（一覧・地図・KPI で同じ）。a は表の別名（名寄せの代表を選ぶ副問い合わせでは m） */
const buildConds = (p: Record<string, unknown>, a: string): { conds: string[]; params: SqlParam[] } => {
  const conds: string[] = [];
  const params: SqlParam[] = [];
  const site = oneOf(p.site, SITES);
  if (site) { conds.push(`${a}.site = ?`); params.push(site); }
  const city = str(p.city, 50);
  if (city) { conds.push(`${a}.city = ?`); params.push(city); }
  const type = oneOf(p.type, TYPES);
  if (type) { conds.push(`${a}.property_type = ?`); params.push(type); }
  // v2.2.376 販売中（active）だけ。⚠️ 売却済み（ended）は表にも地図にも出さない（2026-12-10 の指示）。status は受けても使わない
  conds.push(`${a}.status = 'active'`);
  const priceMin = num(p.priceMin);
  if (priceMin !== null) { conds.push(`${a}.price_min >= ?`); params.push(priceMin); }
  const priceMax = num(p.priceMax);
  if (priceMax !== null) { conds.push(`${a}.price_min <= ?`); params.push(priceMax); }
  const tsuboMin = num(p.tsuboMin);
  if (tsuboMin !== null) { conds.push(`${a}.land_m2_min >= ?`); params.push(tsuboMin / TSUBO_PER_M2); }
  const tsuboMax = num(p.tsuboMax);
  if (tsuboMax !== null) { conds.push(`${a}.land_m2_min <= ?`); params.push(tsuboMax / TSUBO_PER_M2); }
  const recent = RECENT[str(p.recent)];
  if (recent?.kind === 'new') { conds.push(`${a}.first_seen_at >= ?`); params.push(since(recent.days)); }
  if (recent?.kind === 'down') {
    conds.push(`EXISTS (SELECT 1 FROM estate_listing_history h WHERE h.listing_id = ${a}.id AND h.change_type = 'price_down' AND h.created_at >= ?)`);
    params.push(since(recent.days));
  }
  const elementary = str(p.elementary, 60);
  if (elementary) { conds.push(`${a}.elementary_school_key = ?`); params.push(elementary); }
  const junior = str(p.junior, 60);
  if (junior) { conds.push(`${a}.junior_high_school_key = ?`); params.push(junior); }
  const q = str(p.q, 50);
  if (q) {
    conds.push(`(${a}.title LIKE ? OR ${a}.address_raw LIKE ? OR ${a}.company LIKE ? OR ${a}.access LIKE ? OR ${a}.elementary_school LIKE ? OR ${a}.junior_high_school LIKE ?)`);
    const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    params.push(like, like, like, like, like, like);
  }
  const wish = wishMatch(p, a);
  if (wish) { conds.push(wish.cond); params.push(...wish.params); }
  return { conds, params };
};

/** v2.2.366 同じ土地（property_group_id。group.ts）をまとめるか。既定はまとめる（group=off で全部） */
const isGrouped = (p: Record<string, unknown>): boolean => str(p.group) !== 'off';

/**
 * 絞り込みの WHERE（一覧・地図・KPI で同じ）。
 * ⚠️ まとめるときは、同じ土地のうち「同じ絞り込みに合う掲載」でいちばん安いもの（同じなら最後に見た日が新しいもの）を1行だけ出す。
 */
const buildWhere = (p: Record<string, unknown>): { where: string; params: SqlParam[] } => {
  const { conds, params } = buildConds(p, 'l');
  if (isGrouped(p)) {
    const sub = buildConds(p, 'm');
    conds.push(`(l.property_group_id IS NULL OR l.id = (SELECT m.id FROM estate_listing m
       WHERE ${[...sub.conds, 'm.property_group_id = l.property_group_id'].join(' AND ')}
       ORDER BY m.price_min IS NULL, m.price_min, m.last_seen_at DESC, m.id LIMIT 1))`);
    params.push(...sub.params);
  }
  return { where: conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '', params };
};
/** WHERE に条件を1つ足す */
const andWhere = (where: string, cond: string): string => (where ? `${where} AND ${cond}` : `WHERE ${cond}`);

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
  elementary_school: string;
  junior_high_school: string;
  school_near_boundary: number;
  property_group_id: number | null;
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
  /** v2.2.374 小学校区・中学校区（分からなければ ''）と、境目の近くか */
  elementarySchool: r.elementary_school,
  juniorHighSchool: r.junior_high_school,
  schoolNearBoundary: Number(r.school_near_boundary) === 1,
  groupId: r.property_group_id,
  firstSeenAt: r.first_seen_at,
  lastSeenAt: r.last_seen_at,
  /** 直近の値下げ・値上げの日時（無ければ null） */
  downAt: r.down_at,
  upAt: r.up_at,
});

interface CountRow extends RowDataPacket { n: number }
interface CityRow extends RowDataPacket { city: string; n: number }
interface SchoolRow extends RowDataPacket { k: string; name: string; n: number }
interface DistrictNameRow extends RowDataPacket { kind: string; district_key: string; school_name: string }

/** v2.2.374 学校区の選択肢の1つ（count は選んだ市区町村での件数。選んだ学校区が市区町村に無いときは null） */
interface SchoolOption { key: string; name: string; count: number | null }
const SCHOOL_COLUMNS = {
  elementary: { key: 'elementary_school_key', name: 'elementary_school' },
  junior: { key: 'junior_high_school_key', name: 'junior_high_school' },
} as const;

/**
 * v2.2.374 学校区の選択肢。市区町村を選んだときだけ、その市区町村の物件（同じ土地のまとめは一覧と同じ）を学校区ごとに数える。
 * ⚠️ 選んでいる学校区（URL から開いたときなど）が選択肢に無ければ、名前を school_district から引いて足す（選んだ欄が空に見えないように）。
 */
const schoolOptions = async (p: Record<string, unknown>, base: Record<string, unknown>) => {
  const city = str(p.city, 50);
  const result: Record<keyof typeof SCHOOL_COLUMNS, SchoolOption[]> = { elementary: [], junior: [] };
  if (city) {
    const w = buildWhere({ ...base, city });
    await Promise.all((Object.keys(SCHOOL_COLUMNS) as Array<keyof typeof SCHOOL_COLUMNS>).map(async (kind) => {
      const c = SCHOOL_COLUMNS[kind];
      const rows = await query<SchoolRow>(
        `SELECT l.${c.key} AS k, MAX(l.${c.name}) AS name, COUNT(*) AS n FROM estate_listing l
           ${andWhere(w.where, `l.${c.key} <> ''`)} GROUP BY l.${c.key} ORDER BY name`,
        w.params,
      );
      result[kind] = rows.map((r) => ({ key: r.k, name: r.name, count: Number(r.n) }));
    }));
  }
  const missing = (Object.keys(SCHOOL_COLUMNS) as Array<keyof typeof SCHOOL_COLUMNS>)
    .map((kind) => ({ kind, key: str(p[kind], 60) }))
    .filter((s) => s.key !== '' && !result[s.kind].some((o) => o.key === s.key));
  if (missing.length > 0) {
    const names = await query<DistrictNameRow>(
      `SELECT kind, district_key, school_name FROM school_district WHERE ${missing.map(() => '(kind = ? AND district_key = ?)').join(' OR ')}`,
      missing.flatMap((s) => [s.kind, s.key]),
    );
    for (const s of missing) {
      const hit = names.find((n) => n.kind === s.kind && n.district_key === s.key);
      result[s.kind].unshift({ key: s.key, name: hit?.school_name ?? s.key, count: null });
    }
  }
  return result;
};

/** 絞り込みに合う件数 */
const countWhere = async (p: Record<string, unknown>): Promise<number> => {
  const { where, params } = buildWhere(p);
  const [row] = await query<CountRow>(`SELECT COUNT(*) AS n FROM estate_listing l ${where}`, params);
  return Number(row?.n ?? 0);
};

/**
 * KPI（ほかの絞り込みに関係なく全体）と市区町村の選択肢（掲載中の件数つき）。offset 0 のときだけ。
 * ⚠️ カードを押したときの絞り込み（recent=new1・down7）と同じ条件で数える（同じ件数になるように）。
 * ⚠️ v2.2.366 同じ土地をまとめているときは、KPI・市区町村の件数も土地の数。
 */
const listMeta = async (p: Record<string, unknown>) => {
  const base = isGrouped(p) ? {} : { group: 'off' };
  const cityWhere = buildWhere(base);
  const [active, newToday, priceDownWeek, cities, schools] = await Promise.all([
    countWhere(base),
    countWhere({ ...base, recent: 'new1' }),
    countWhere({ ...base, recent: 'down7' }),
    query<CityRow>(
      `SELECT l.city, COUNT(*) AS n FROM estate_listing l ${andWhere(cityWhere.where, "l.city <> ''")} GROUP BY l.city ORDER BY n DESC, l.city`,
      cityWhere.params,
    ),
    schoolOptions(p, base),
  ]);
  return {
    kpi: { active, newToday, priceDownWeek },
    cities: cities.map((c) => ({ city: c.city, count: Number(c.n) })),
    schools,
  };
};

interface SiblingRow extends RowDataPacket {
  id: number;
  site: string;
  url: string;
  price_text: string;
  price_min: string | null;
  status: string;
  property_group_id: number;
}
interface Sibling {
  id: number;
  site: string;
  url: string;
  priceText: string;
  priceMin: number | null;
  status: string;
}

/** v2.2.366 同じ土地の掲載（終了は除く。安い順）。property_group_id → 掲載 */
const groupSiblings = async (groupIds: Array<number | null>): Promise<Map<number, Sibling[]>> => {
  const ids = [...new Set(groupIds.filter((g): g is number => g !== null))];
  const map = new Map<number, Sibling[]>();
  if (ids.length === 0) return map;
  const rows = await query<SiblingRow>(
    `SELECT id, site, url, price_text, price_min, status, property_group_id FROM estate_listing
      WHERE property_group_id IN (${ids.map(() => '?').join(', ')}) AND status = 'active'
      ORDER BY price_min IS NULL, price_min, id`,
    ids,
  );
  for (const r of rows) {
    const list = map.get(r.property_group_id) ?? [];
    list.push({ id: r.id, site: r.site, url: r.url, priceText: r.price_text, priceMin: toNum(r.price_min), status: r.status });
    map.set(r.property_group_id, list);
  }
  return map;
};
/** 自分を除いた同じ土地の掲載 */
const othersOf = (siblings: Map<number, Sibling[]>, r: ListRow): Sibling[] =>
  r.property_group_id === null ? [] : (siblings.get(r.property_group_id) ?? []).filter((s) => s.id !== r.id);

export const runEstateList = async (body: unknown) => {
  const p = (body ?? {}) as Record<string, unknown>;
  const { where, params } = buildWhere(p);
  const offset = Math.max(0, Math.floor(num(p.offset) ?? 0));
  const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(num(p.limit) ?? DEFAULT_LIMIT)));
  const column = SORTS[str(p.sort)] ?? SORTS.lastSeen;
  const dir = str(p.dir) === 'asc' ? 'ASC' : 'DESC';
  const wish = wishMatch(p, 'l');
  const wishOrder = wish ? `${wish.scoreSql} DESC, ` : '';

  const [rows, [count], meta] = await Promise.all([
    query<ListRow>(
      `SELECT l.id, l.site, l.site_listing_id, l.url, l.title, l.property_type, l.price_text, l.price_min, l.land_area_text, l.land_m2_min,
              l.tsubo_price, l.coverage_ratio, l.floor_area_ratio, l.address_raw, l.city, l.town, l.access, l.company,
              l.building_condition, l.status, l.geo_source, l.elementary_school, l.junior_high_school, l.school_near_boundary,
              l.property_group_id, l.first_seen_at, l.last_seen_at,
              (SELECT MAX(h.created_at) FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_down') AS down_at,
              (SELECT MAX(h.created_at) FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_up') AS up_at
         FROM estate_listing l ${where}
        ORDER BY ${wishOrder}${column} IS NULL, ${column} ${dir}, l.id DESC
        LIMIT ${limit} OFFSET ${offset}`,
      [...params, ...(wish?.scoreParams ?? [])],
    ),
    query<CountRow>(`SELECT COUNT(*) AS n FROM estate_listing l ${where}`, params),
    offset === 0 && str(p.meta) !== 'off' ? listMeta(p) : Promise.resolve(null),
  ]);
  const siblings = await groupSiblings(rows.map((r) => r.property_group_id));
  return {
    status: 'ok',
    rows: rows.map((r) => ({ ...toRow(r), others: othersOf(siblings, r) })),
    total: Number(count?.n ?? 0),
    offset,
    grouped: isGrouped(p),
    ...(meta ?? {}),
  };
};

interface PointRow extends RowDataPacket {
  id: number;
  site: string;
  url: string;
  title: string;
  price_text: string;
  price_min: string | null;
  land_m2_min: string | null;
  address_raw: string;
  lat: string;
  lng: string;
  geo_source: string;
  elementary_school: string;
  junior_high_school: string;
  school_near_boundary: number;
  last_seen_at: string;
}
interface BoundsRow extends RowDataPacket { n: number; lat_min: string | null; lat_max: string | null; lng_min: string | null; lng_max: string | null }

/** 地図の中心（緯度・経度・zoom）。⚠️ どれかが読めなければ null（中心で絞らない＝v2.2.366 までと同じ） */
const viewOf = (p: Record<string, unknown>): { lat: number; lng: number; zoom: number } | null => {
  const n = (k: string) => { const v = Number(str(p[k], 20)); return str(p[k], 20) !== '' && Number.isFinite(v) ? v : null; };
  const lat = n('lat');
  const lng = n('lng');
  const zoom = n('zoom');
  if (lat === null || lng === null || zoom === null || Math.abs(lat) > 90 || Math.abs(lng) > 180 || zoom < 0 || zoom > 22) return null;
  return { lat, lng, zoom };
};

/**
 * 地図の点。⚠️ v2.2.367〜 lat・lng・zoom を渡すと、中心から latSpanOf(zoom)（経度はその LNG_RATIO 倍）の中だけを返す。
 * ⚠️ total は条件に合う件数（位置の無い物件も含む）、bounds は条件に合う位置のある物件の範囲（画面の「条件に合う物件の範囲へ」）。
 */
export const runEstateMapPoints = async (body: unknown) => {
  const p = (body ?? {}) as Record<string, unknown>;
  const { where, params } = buildWhere(p);
  const geoWhere = andWhere(where, 'l.lat IS NOT NULL AND l.lng IS NOT NULL');
  const view = viewOf(p);
  const span = view ? latSpanOf(view.zoom) : 0;
  const pointWhere = view ? andWhere(geoWhere, 'l.lat BETWEEN ? AND ? AND l.lng BETWEEN ? AND ?') : geoWhere;
  const pointParams = view
    ? [...params, view.lat - span, view.lat + span, view.lng - span * LNG_RATIO, view.lng + span * LNG_RATIO]
    : params;
  const max = view ? MAX_POINTS_IN_VIEW : MAX_POINTS;
  const [points, [count], [bounds]] = await Promise.all([
    query<PointRow>(
      `SELECT l.id, l.site, l.url, l.title, l.price_text, l.price_min, l.land_m2_min, l.address_raw, l.lat, l.lng, l.geo_source,
              l.elementary_school, l.junior_high_school, l.school_near_boundary, l.last_seen_at
         FROM estate_listing l ${pointWhere} ORDER BY l.last_seen_at DESC LIMIT ${max + 1}`,
      pointParams,
    ),
    query<CountRow>(`SELECT COUNT(*) AS n FROM estate_listing l ${where}`, params),
    query<BoundsRow>(
      `SELECT COUNT(*) AS n, MIN(l.lat) AS lat_min, MAX(l.lat) AS lat_max, MIN(l.lng) AS lng_min, MAX(l.lng) AS lng_max FROM estate_listing l ${geoWhere}`,
      params,
    ),
  ]);
  const located = Number(bounds?.n ?? 0);
  return {
    status: 'ok',
    total: Number(count?.n ?? 0),
    /** 条件に合う位置のある物件の数（地図のどこかに出る数） */
    located,
    truncated: points.length > max,
    /** 読んだ範囲（中心で絞らないときは null） */
    area: view ? { latMin: view.lat - span, latMax: view.lat + span, lngMin: view.lng - span * LNG_RATIO, lngMax: view.lng + span * LNG_RATIO } : null,
    bounds: located > 0
      ? { latMin: Number(bounds.lat_min), latMax: Number(bounds.lat_max), lngMin: Number(bounds.lng_min), lngMax: Number(bounds.lng_max) }
      : null,
    points: points.slice(0, max).map((r) => ({
      id: r.id,
      site: r.site,
      url: r.url,
      title: r.title,
      priceText: r.price_text,
      priceMin: toNum(r.price_min),
      tsubo: r.land_m2_min === null ? null : Math.round(Number(r.land_m2_min) * TSUBO_PER_M2 * 100) / 100,
      address: r.address_raw,
      lat: Number(r.lat),
      lng: Number(r.lng),
      geoSource: r.geo_source,
      elementarySchool: r.elementary_school,
      juniorHighSchool: r.junior_high_school,
      schoolNearBoundary: Number(r.school_near_boundary) === 1,
      /** v2.2.376 最後に一覧で確かめた日時 */
      lastSeenAt: r.last_seen_at,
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
  const siblings = await groupSiblings([listing.property_group_id]);
  return {
    httpStatus: 200,
    body: {
      status: 'ok',
      listing: toRow(listing),
      /** v2.2.366 同じ土地のほかの掲載（終了は除く。安い順） */
      group: othersOf(siblings, listing),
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
