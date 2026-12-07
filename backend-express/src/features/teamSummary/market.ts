import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { contextOf, loadCustomers } from './index';
import type { Ctx } from './index';
import { counts } from './kpi';
import type { Row } from './kpi';
import { loadTradeAreas } from './tradeArea';
import type { TradeArea } from './tradeArea';

/**
 * チームサマリーの市況情報（v2.2.356。request team_summary_market。GET）。画面は teamSummary/MarketInfo.tsx。
 *
 * ─────────────────────────────────────────────
 * 選んだ課・店舗の商圏（表 trade_area。tradeArea.ts）の市町村ごとに、
 *   ・人口（総数と5歳階級の男女）・世帯数・世帯の内訳 … 統計（population・households・households_c）。⚠️ 1時点だけ（期間で変わらない）
 *   ・エリア全体の着工棟数 … 統計（building。月次）。注文は持家、建売は分譲。⚠️ 統計のある月だけ
 *   ・自社の総反響・来場・契約 … 選んだ店舗のお客様（担当店舗）を、住所の市町村で分ける。数え方はチームサマリーの表と同じ（kpi.ts。実績日起算）
 *   ・自社の着工 … 注文は契約者の一覧（contract_customer。事業所の名前＝店舗名から「店」を外したもの）、
 *                 建売は建売の物件（kaeru_building。係の担当者＝staff_list の今年度の名簿）
 *   ・シェア ＝ 自社の着工 ÷ エリア全体の着工（どちらも統計のある月だけ）
 * を返す。市場（マーケット情報の画面）と同じ数え方（market の PHP・useMarketSummary.ts）を ② で行う。
 *
 * ⚠️ 商圏の決め方：
 *   ・注文 … 表の店舗。無い店舗は「全店舗」ならそのブランドの店舗すべて、そうでなければ同じ名前の店舗（KH を先に）、
 *            それも無ければ店舗名（「店」を外す）＋「市」。⚠️ どれを使ったかを targets の source に返す（画面に出す）。
 *   ・建売 … 表の係。無い係は「係」を外した名前＋「市」（熊本係 → 熊本市）。⚠️ 外販は商圏なし。
 *   ・全体 … その事業の店舗すべての商圏を合わせたもの。
 * ⚠️ 郡（「北諸県郡」「神埼郡」）は郡の中の町村に読み替える（郡の行は町村と数が重なる）。
 * ⚠️ 市町村の名前は統計の名前から郡・政令市の名前を外したもの（areaKey。market.php の marketAreaKeyExpr と同じ）。
 *   ⚠️ 熊本市は区に分けず市で1つ（区の行は使わない）。
 * ⚠️ 住所が商圏のどの市町村にも当たらないお客様（商圏の外・住所が無い）は outside に数える（合計には入れない）。
 * 返すのは数字だけ（お客様の名前・住所は返さない）。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket { [key: string]: unknown }
type Result = { httpStatus: number; body: Record<string, unknown> };

/** 5歳階級の列（population。画面の shared/market/marketData.ts の AGE_BANDS と同じ順） */
const AGE_COLUMNS = [
  'age_0_4', 'age_5_9', 'age_10_14', 'age_15_19', 'age_20_24', 'age_25_29', 'age_30_34', 'age_35_39', 'age_40_44', 'age_45_49',
  'age_50_54', 'age_55_59', 'age_60_64', 'age_65_69', 'age_70_74', 'age_75_79', 'age_80_84', 'age_85_89', 'age_90_94', 'age_95_99', 'age_100_',
] as const;
/** 世帯の家族類型の列（households_c。画面の HOUSEHOLD_TYPES と同じ） */
const HOUSEHOLD_COLUMNS = [
  'one_person_under30', 'one_person_30_64', 'one_person_over65', 'wife_husband', 'wife_husband_over65',
  'wife_husband_child_under3', 'wife_husband_child_3_5', 'wife_husband_child_6_9', 'wife_husband_child_10_17', 'wife_husband_child_18_24', 'wife_husband_child_over25',
] as const;
/** 世帯の内訳の住宅の種類（⚠️「その他」は使わない。マーケット情報と同じ） */
const HOUSE_TYPES = ['総数', '一戸建', '長屋建', '共同住宅'];

const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v).trim());
const num = (v: unknown): number => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** 郡・政令市の名前を外した市町村の名前（market.php の marketAreaKeyExpr と同じ。三養基郡基山町 → 基山町・熊本市　中央区 → 中央区） */
const areaKeyOf =(area: string): string =>
  /^.+?[郡市][\s　]*.+[町村区]$/.test(area) ? area.replace(/^.+?[郡市][\s　]*/, '') : area;

/** 1つの店舗の商圏 */
interface Target { shop: string; areas: string[]; source: string | null }

/**
 * 店舗 → 商圏の市町村（⚠️ 名前はまだ統計に当てていない。郡もそのまま）。
 * ⚠️ 表 trade_area に無い店舗：建売は「係」を外した名前＋「市」、注文は「全店舗」ならブランドの店舗すべて → 同じ名前の店舗（KH を先に） → 店舗名＋「市」
 */
const targetOf = (division: Ctx['division'], shop: string, areasOf: Record<string, TradeArea>, brandOf: Map<string, string>, isArea: (name: string) => boolean): Target => {
  if (areasOf[shop]) return { shop, areas: areasOf[shop].areas, source: null };
  if (division === 'spec') {
    const base = shop.replace(/係$/, '');
    return base !== shop && isArea(`${base}市`) ? { shop, areas: [`${base}市`], source: `${base}市` } : { shop, areas: [], source: null };
  }
  const brand = brandOf.get(shop) ?? '';
  if (shop.includes('全店舗')) {
    const areas = [...new Set(Object.values(areasOf).filter((t) => t.brand === brand).flatMap((t) => t.areas))];
    return { shop, areas, source: `${brand}の店舗すべての商圏` };
  }
  const base = shop.startsWith(brand) ? shop.slice(brand.length) : shop;
  const same = Object.keys(areasOf).sort((a, b) => Number(b.startsWith('KH')) - Number(a.startsWith('KH')))
    .find((k) => k !== shop && k.endsWith(base));
  if (same) return { shop, areas: areasOf[same].areas, source: `${same}の商圏` };
  const city = `${base.replace(/店$/, '')}市`;
  return isArea(city) ? { shop, areas: [city], source: city } : { shop, areas: [], source: null };
};

/** 'YYYY/MM' の一覧のうち統計のある月 */
const statsMonths = async (): Promise<string[]> =>
  (await query<DynamicRow>('SELECT DISTINCT year FROM building ORDER BY year')).map((r) => text(r.year).replace(/-/g, '/'));

export const runTeamSummaryMarket = async (body: Record<string, unknown>): Promise<Result> => {
  const c = await contextOf(body);
  if ('httpStatus' in c) return c;

  // ---- 商圏 ----
  const [areasOf, shopRows, population] = await Promise.all([
    loadTradeAreas(c.division),
    query<DynamicRow>('SELECT shop, brand FROM shop_list WHERE shop <> \'\''),
    query<DynamicRow>(`SELECT pref, area, gender, amount, ${AGE_COLUMNS.join(', ')} FROM population WHERE area <> '-' ORDER BY pref, no`),
  ]);
  const brandOf = new Map(shopRows.map((r) => [text(r.shop), text(r.brand)]));
  const popAreas = new Set(population.map((p) => text(p.area)));
  const popKeys = new Set(population.map((p) => areaKeyOf(text(p.area))));
  const isArea = (name: string) => popAreas.has(name) || popKeys.has(name);
  const shops = c.shops ?? c.allShops.map((s) => s.shop);
  const targets = shops.map((s) => targetOf(c.division, s, areasOf, brandOf, isArea));

  /** 商圏の名前 → 統計の市町村（areaKey）。⚠️ 郡は中の町村に。⚠️ 名前に「市」が無い（いちき串木野）ときは「市」を足す */
  const keysOf = (name: string): string[] => {
    if (/郡$/.test(name) && popAreas.has(name)) {
      return [...new Set([...popAreas].filter((a) => a.startsWith(name) && a !== name).map(areaKeyOf))];
    }
    if (isArea(name)) return [areaKeyOf(name)];
    if (isArea(`${name}市`)) return [`${name}市`];
    return [];
  };
  const unmatched: string[] = [];
  const keys: string[] = [];
  for (const t of targets) {
    for (const name of t.areas) {
      const found = keysOf(name);
      if (found.length === 0 && !unmatched.includes(name)) unmatched.push(name);
      for (const k of found) if (!keys.includes(k)) keys.push(k);
    }
  }

  // ---- 統計（⚠️ 郡の行は使わない。⚠️ 市町村の名前は areaKey で当てる） ----
  const prefOf = new Map<string, string>();
  const people = new Map<string, { total: number; male: number[]; female: number[] }>();
  for (const p of population) {
    const area = text(p.area);
    if (/郡$/.test(area)) continue;
    const key = areaKeyOf(area);
    if (!keys.includes(key)) continue;
    prefOf.set(key, text(p.pref));
    const e = people.get(key) ?? { total: 0, male: AGE_COLUMNS.map(() => 0), female: AGE_COLUMNS.map(() => 0) };
    const gender = text(p.gender);
    if (gender === '計') e.total = num(p.amount);
    if (gender === '男') e.male = AGE_COLUMNS.map((col) => num(p[col]));
    if (gender === '女') e.female = AGE_COLUMNS.map((col) => num(p[col]));
    people.set(key, e);
  }
  const prefs = [...new Set(prefOf.values())];
  const prefIn = prefs.length === 0 ? "''" : prefs.map(() => '?').join(', ');
  const allMonths = await statsMonths();
  const covered = c.months.filter((m) => allMonths.includes(m));
  const [households, breakdown, building] = await Promise.all([
    query<DynamicRow>(`SELECT pref, area, amount FROM households WHERE pref IN (${prefIn})`, prefs),
    query<DynamicRow>(`SELECT pref, area, type, ${HOUSEHOLD_COLUMNS.join(', ')} FROM households_c WHERE pref IN (${prefIn})`, prefs),
    covered.length === 0 ? Promise.resolve([] as DynamicRow[]) : query<DynamicRow>(
      `SELECT pref, area, REPLACE(year, '-', '/') AS month, owner, condominiums FROM building
        WHERE pref IN (${prefIn}) AND REPLACE(year, '-', '/') IN (${covered.map(() => '?').join(', ')})`,
      [...prefs, ...covered]
    ),
  ]);
  /** 統計の行がその市町村のものか（⚠️ 郡の行・別の県は除く） */
  const keyOfStat = (r: DynamicRow): string | null => {
    const area = text(r.area);
    if (/郡$/.test(area)) return null;
    const key = areaKeyOf(area);
    return keys.includes(key) && prefOf.get(key) === text(r.pref) ? key : null;
  };
  const householdOf = new Map<string, number>();
  for (const h of households) {
    const key = keyOfStat(h);
    if (key) householdOf.set(key, num(h.amount));
  }
  const typesOf = new Map<string, Record<string, number[]>>();
  for (const h of breakdown) {
    const key = keyOfStat(h);
    const type = text(h.type);
    if (!key || !HOUSE_TYPES.includes(type)) continue;
    const e = typesOf.get(key) ?? {};
    e[type] = HOUSEHOLD_COLUMNS.map((col) => num(h[col]));
    typesOf.set(key, e);
  }
  const startCol = c.division === 'spec' ? 'condominiums' : 'owner';
  /** 市町村 → 月 → エリアの着工 */
  const areaStarts = new Map<string, Map<string, number>>();
  for (const b of building) {
    const key = keyOfStat(b);
    if (!key) continue;
    const m = areaStarts.get(key) ?? new Map<string, number>();
    m.set(text(b.month), (m.get(text(b.month)) ?? 0) + num(b[startCol]));
    areaStarts.set(key, m);
  }

  // ---- 自社（⚠️ 住所の市町村で分ける。長い名前から当てる） ----
  const byLength = [...keys].sort((a, b) => b.length - a.length);
  const keyOfAddress = (address: string): string | null => byLength.find((k) => address.includes(k)) ?? null;
  const empty = () => ({ register: 0, interview: 0, contract: 0, construction: 0, constructionStats: 0 });
  const ours = new Map<string, ReturnType<typeof empty>>(keys.map((k) => [k, empty()]));
  const outside = empty();
  const bucket = (key: string | null) => (key ? ours.get(key) ?? outside : outside);

  const customers: Row[] = await loadCustomers(c, false, false, "COALESCE(m.full_address, '') AS address");
  for (const b of customers) {
    const e = bucket(keyOfAddress(b.address));
    if (counts(c.division, b, 'register', c.inPeriod)) e.register += 1;
    if (counts(c.division, b, 'interview', c.inPeriod)) e.interview += 1;
    if (counts(c.division, b, 'contract', c.inPeriod)) e.contract += 1;
  }

  const monthsIn = c.months.map((m) => m.replace('/', '-'));
  const ourMonthly = new Map<string, Map<string, number>>();
  const addStart = (key: string | null, month: string) => {
    const e = bucket(key);
    e.construction += 1;
    if (covered.includes(month)) e.constructionStats += 1;
    if (key) {
      const m = ourMonthly.get(key) ?? new Map<string, number>();
      m.set(month, (m.get(month) ?? 0) + 1);
      ourMonthly.set(key, m);
    }
  };
  if (c.division === 'order') {
    // ⚠️ 契約者の一覧の事業所は「KH鹿児島」の形（店舗名から「店」を外したもの）
    const offices = c.shops?.map((s) => s.replace(/店$/, ''));
    const starts = offices?.length === 0 ? [] : await query<DynamicRow>(
      `SELECT DATE_FORMAT(constructionDate, '%Y/%m') AS month, CONCAT(COALESCE(pref, ''), COALESCE(address, '')) AS address
         FROM contract_customer
        WHERE category = '注文' AND status <> '解約' AND DATE_FORMAT(constructionDate, '%Y-%m') IN (${monthsIn.map(() => '?').join(', ')})
          ${offices ? `AND shop IN (${offices.map(() => '?').join(', ')})` : ''}`,
      [...monthsIn, ...(offices ?? [])]
    );
    for (const s of starts) addStart(keyOfAddress(text(s.address)), text(s.month));
  } else {
    // ⚠️ 建売の物件は店舗を持たないので、係の今年度の担当者で絞る（マーケット情報と同じ）
    const staffNames = c.shops === null ? null : c.shops.length === 0 ? [] : (await query<DynamicRow>(
      `SELECT DISTINCT name FROM staff_list WHERE period = (SELECT MAX(period) FROM staff_list) AND shop IN (${c.shops.map(() => '?').join(', ')})`, c.shops
    )).map((r) => text(r.name));
    const starts = staffNames?.length === 0 ? [] : await query<DynamicRow>(
      `SELECT DATE_FORMAT(constructionDate, '%Y/%m') AS month, area FROM kaeru_building
        WHERE category = '建売' AND sales_status <> 'キャンセル' AND DATE_FORMAT(constructionDate, '%Y-%m') IN (${monthsIn.map(() => '?').join(', ')})
          ${staffNames ? `AND staff IN (${staffNames.map(() => '?').join(', ')})` : ''}`,
      [...monthsIn, ...(staffNames ?? [])]
    );
    for (const s of starts) {
      const area = text(s.area);
      const key = areaKeyOf(area);
      addStart(!/郡$/.test(area) && keys.includes(key) ? key : null, text(s.month));
    }
  }

  const rows = keys.map((key) => {
    const o = ours.get(key) ?? empty();
    const starts = areaStarts.get(key);
    const areaTotal = starts ? [...starts.values()].reduce((a, b) => a + b, 0) : null;
    const p = people.get(key);
    return {
      key,
      pref: prefOf.get(key) ?? '',
      population: p?.total ?? null,
      households: householdOf.get(key) ?? null,
      register: o.register,
      interview: o.interview,
      contract: o.contract,
      construction: o.construction,
      constructionStats: o.constructionStats,
      areaStarts: areaTotal,
      male: p?.male ?? null,
      female: p?.female ?? null,
      householdTypes: typesOf.get(key) ?? null,
      monthly: c.months.map((m) => ({ month: m, area: covered.includes(m) ? starts?.get(m) ?? 0 : null, ours: ourMonthly.get(key)?.get(m) ?? 0 })),
    };
  });

  return {
    httpStatus: 200,
    body: {
      status: 'ok',
      division: c.division,
      period: { from: c.from, to: c.to },
      stats: { from: allMonths[0] ?? null, to: allMonths[allMonths.length - 1] ?? null, covered: covered.length, months: c.months.length },
      targets,
      unmatched,
      rows,
      outside,
    },
  };
};
