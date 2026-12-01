import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../db/pool';

/**
 * v2.2.320 キャンペーンサマリー（campaign/CampaignSummary.tsx）を、選んだ期間の分だけ ② で数えて返す（GET）。
 *
 * ─────────────────────────────────────────────
 *   campaign_summary            … 集計の行（30行ずつ）。合計・ブランドと店舗の選択肢は最初のページだけ
 *   campaign_summary_customers  … 数字を押したときの、その数に入る顧客の一覧（RankOrder の「案件詳細」と同じ列）
 *
 * ⚠️ 引数：start・end（YYYY/MM。反響日の月）・brand・shop・q（キャンペーン名の一部）・view（campaign / brandShop）・sort・dir・offset・limit
 *   customers はさらに kind（total / campaign / brand / shop）・key（キャンペーン名・ブランド・店舗）・metric（register など）
 * ⚠️⚠️ 数え方は v2.2.319 までの画面（CampaignSummary.tsx の sortedCampaignList と表の各列）と同じ。
 *   ⚠️ 画面の予備（② に届かないとき。frontend/src/components/campaign/campaignSummaryRules.ts）と同じ式にしてある。片方だけ直さない。
 * ⚠️ 対象は今までと同じ（campaignSummary.ts の CAMPAIGN_SQL）：キャンペーン名のある顧客すべて（show_dashboard で絞らない）。
 *   ⚠️ 店舗の一覧も今までと同じく表示中（show_flag = 1）の店舗だけ。
 * ⚠️ 絞り込みのキーに category を使わない（本文の category はゲートウェイの鍵に入り、502「ループ検知」になる）。
 * ─────────────────────────────────────────────
 */

type Body = Record<string, unknown>;

interface CustomerRow extends RowDataPacket {
  id: string;
  customer: string;
  staff: string;
  prev_staff: string;
  rank: string;
  rank_period: string;
  status: string;
  delete_dashboard: number;
  register: string;
  interview: string;
  screening: string;
  appointment: string;
  contract: string;
  hp_campaign: string;
  in_charge_store: string;
}

interface ShopRow extends RowDataPacket {
  brand: string;
  shop: string;
}

/** ⚠️ 段階の列は campaignSummary.ts の対応表と同じ */
const CUSTOMER_SQL = `
  SELECT id,
         COALESCE(customer_contacts_name, '') AS customer,
         COALESCE(in_charge_user, '') AS staff,
         COALESCE(first_interviewed_user, '') AS prev_staff,
         COALESCE(customized_input_01J82Z5F366ZQ897PXWF6H5ZAM, '') AS \`rank\`,
         COALESCE(rank_period, '') AS rank_period,
         COALESCE(status, '') AS status,
         COALESCE(delete_dashboard, 0) AS delete_dashboard,
         COALESCE(step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99, '') AS register,
         COALESCE(step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7, '') AS interview,
         COALESCE(step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR, '') AS screening,
         COALESCE(step_migration_item_01JSENACS2FC422ZHEZWNSXNYA, '') AS appointment,
         COALESCE(step_migration_item_01J82Z5F1RR18Z792C7KZS88QG, '') AS contract,
         COALESCE(hp_campaign, '') AS hp_campaign,
         COALESCE(in_charge_store, '') AS in_charge_store
    FROM master_data
   WHERE hp_campaign <> ''
     AND LEFT(REPLACE(COALESCE(step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99, ''), '-', '/'), 7) BETWEEN ? AND ?`;
// ⚠️ ORDER BY を付けない（今までの POST（campaignSummary）と同じ並びで読む。キャンペーンのブランドは「最初の顧客」の店舗で決まるため）

const SHOP_SQL = 'SELECT brand, shop FROM shop_list WHERE show_flag = 1';

// ===========================================================================
// 数え方（⚠️ 画面の campaignSummaryRules.ts と同じ）
// ===========================================================================

type Stage = Pick<CustomerRow, 'register' | 'interview' | 'screening' | 'appointment' | 'contract'>;

/** 数字を押せる列（歩留まり） */
export const METRICS = ['register', 'interview', 'appointment', 'contract', 'cancel'] as const;
export type Metric = (typeof METRICS)[number];

/** その列に数える顧客か（⚠️ 来場は「初回面談がある」か「初回面談が無くても次アポ・資金審査・契約がある」） */
export const inMetric = (s: Stage, metric: Metric): boolean => {
  switch (metric) {
    case 'register': return true;
    case 'interview': return !!s.interview || !!(s.appointment || s.screening || s.contract);
    case 'appointment': return !!(s.appointment || s.screening || s.contract);
    case 'contract': return !!s.contract;
    case 'cancel': return !s.interview && !s.appointment && !s.contract && !s.screening;
    default: return false;
  }
};

export interface SummaryNumbers {
  register: number;
  interview: number;
  appointment: number;
  contract: number;
  cancel: number;
  /** 商談期間（反響日から契約日までの日数の平均）。⚠️ 以前の表示と同じく 0 以下は出さない（null） */
  period: number | null;
  /** 契約率（%）。⚠️ 来場が 0 のときは出さない（null） */
  rate: number | null;
}

const DAY_MS = 1000 * 60 * 60 * 24;

export const summarize = (base: Stage[]): SummaryNumbers => {
  const count = (m: Metric) => base.filter((s) => inMetric(s, m)).length;
  const register = base.length;
  const interview = count('interview');
  const contract = count('contract');
  const days = base
    .filter((s) => s.contract && s.register)
    .map((s) => (new Date(s.register.replace(/\//g, '-')).getTime() - new Date(s.contract.replace(/\//g, '-')).getTime()) / DAY_MS);
  const average = days.length > 0 ? -1 * Math.ceil((days.reduce((a, b) => a + b, 0) / days.length) * 10) / 10 : 0;
  const rate = Math.ceil((contract / interview) * 1000) / 10;
  return {
    register, interview, appointment: count('appointment'), contract, cancel: count('cancel'),
    period: average > 0 ? average : null,
    rate: rate > 0 ? rate : null,
  };
};

/** ブランドの名前のゆれ（⚠️ 以前の画面の brandFormate と同じ） */
export const brandKey = (brand: string): string =>
  brand ? brand.replace('なごみ', 'nagomi').replace('PG HOUSE', 'PGH').replace('2L', 'nieru').toLowerCase() : '';

export interface Conditions { start: string; end: string; brand: string; shop: string; q: string }

/** 絞り込み（⚠️ 期間は ② の SQL で絞ってある。ここはブランド・店舗・キャンペーン名） */
export const filterCustomers = <T extends Pick<CustomerRow, 'in_charge_store' | 'hp_campaign'>>(
  rows: T[], shops: Pick<ShopRow, 'brand' | 'shop'>[], c: Conditions
): T[] => {
  const brandShops = shops.filter((s) => brandKey(s.brand) === brandKey(c.brand)).map((s) => s.shop);
  return rows.filter((r) => (c.brand ? brandShops.includes(r.in_charge_store) : true)
    && (c.shop ? c.shop === r.in_charge_store : true)
    && (c.q ? r.hp_campaign.includes(c.q) : true));
};

export type RowKind = 'campaign' | 'brand' | 'shop';
export interface SummaryRow extends SummaryNumbers { kind: RowKind; key: string; label: string; brand: string }

/**
 * 行を作る（並べ替えの前）。
 *   campaign  … キャンペーンごと。ブランドは最初の顧客の担当店舗のブランド（土地新着ネットは KHG。以前の画面と同じ）
 *   brandShop … ブランドごと（「KH全体」）と店舗ごと。⚠️ 担当店舗が店舗の一覧（表示中）に無い顧客は、合計にだけ入る
 */
export const buildRows = <T extends Stage & Pick<CustomerRow, 'in_charge_store' | 'hp_campaign'>>(
  rows: T[], shops: Pick<ShopRow, 'brand' | 'shop'>[], view: 'campaign' | 'brandShop'
): SummaryRow[] => {
  const brandOf = new Map(shops.map((s) => [s.shop, s.brand]));
  const groups = new Map<string, { kind: RowKind; key: string; label: string; brand: string; list: T[] }>();
  const add = (kind: RowKind, key: string, label: string, brand: string, r: T) => {
    const id = `${kind}\u0000${key}`;
    if (!groups.has(id)) groups.set(id, { kind, key, label, brand, list: [] });
    groups.get(id)?.list.push(r);
  };
  rows.forEach((r) => {
    if (view === 'campaign') {
      add('campaign', r.hp_campaign, r.hp_campaign, r.hp_campaign === '土地新着ネット' ? 'KHG' : brandOf.get(r.in_charge_store) ?? '', r);
      return;
    }
    const brand = brandOf.get(r.in_charge_store);
    if (brand === undefined) return;
    add('brand', brand, `${brand}全体`, brand, r);
    add('shop', r.in_charge_store, r.in_charge_store, brand, r);
  });
  return [...groups.values()].map(({ list, ...g }) => ({ ...g, ...summarize(list) }));
};

export const SORT_KEYS = ['register', 'interview', 'appointment', 'contract', 'period', 'rate', 'cancel'] as const;
export type SortKey = (typeof SORT_KEYS)[number];

/** 並べ替え（数の大きさ。⚠️ 出さない値（null）は向きに関係なく最後。同じなら名前の順） */
export const sortRows = (rows: SummaryRow[], key: SortKey, dir: 'asc' | 'desc'): SummaryRow[] =>
  [...rows].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    if (av === null && bv !== null) return 1;
    if (bv === null && av !== null) return -1;
    const diff = av === null || bv === null ? 0 : (av - bv) * (dir === 'asc' ? 1 : -1);
    return diff !== 0 ? diff : a.label.localeCompare(b.label, 'ja');
  });

/** 数字を押した行の顧客（kind・key）。⚠️ total は合計の行 */
export const rowCustomers = <T extends Pick<CustomerRow, 'in_charge_store' | 'hp_campaign'>>(
  rows: T[], shops: Pick<ShopRow, 'brand' | 'shop'>[], kind: string, key: string
): T[] => {
  if (kind === 'campaign') return rows.filter((r) => r.hp_campaign === key);
  const brandOf = new Map(shops.map((s) => [s.shop, s.brand]));
  if (kind === 'brand') return rows.filter((r) => brandOf.get(r.in_charge_store) === key);
  if (kind === 'shop') return rows.filter((r) => brandOf.has(r.in_charge_store) && r.in_charge_store === key);
  return rows;
};

// ===========================================================================
// 応答
// ===========================================================================

const MONTH = /^\d{4}\/\d{2}$/;
const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v).trim());

/** 今月・前月（⚠️ 日本時間） */
const defaultMonths = (): { start: string; end: string } => {
  const now = new Date(Date.now() + 9 * 3600_000);
  const ym = (d: Date) => `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  return { start: ym(prev), end: ym(now) };
};

const conditionsOf = (body: Body): Conditions => {
  const d = defaultMonths();
  let start = MONTH.test(str(body.start)) ? str(body.start) : d.start;
  let end = MONTH.test(str(body.end)) ? str(body.end) : d.end;
  if (start > end) [start, end] = [end, start];
  return { start, end, brand: str(body.brand), shop: str(body.shop), q: str(body.q) };
};

const pageArgs = (body: Body): { offset: number; limit: number } => {
  const offset = Math.floor(Number(body.offset));
  const limit = Math.floor(Number(body.limit));
  return {
    offset: Number.isFinite(offset) && offset > 0 ? offset : 0,
    limit: Number.isFinite(limit) && limit > 0 ? Math.min(limit, 500) : 30,
  };
};

const load = async (c: Conditions) => {
  const [rows, shops] = await Promise.all([query<CustomerRow>(CUSTOMER_SQL, [c.start, c.end]), query<ShopRow>(SHOP_SQL)]);
  return { rows: filterCustomers(rows, shops, c), shops };
};

/** campaign_summary（GET） */
export const runCampaignSummaryPage = async (body: Body): Promise<Record<string, unknown>> => {
  const c = conditionsOf(body);
  const view = str(body.view) === 'brandShop' ? 'brandShop' : 'campaign';
  const sortKey = (SORT_KEYS as readonly string[]).includes(str(body.sort)) ? (str(body.sort) as SortKey) : 'register';
  const dir = str(body.dir) === 'asc' ? 'asc' : 'desc';
  const { rows, shops } = await load(c);
  const list = sortRows(buildRows(rows, shops, view), sortKey, dir);
  const { offset, limit } = pageArgs(body);
  return {
    ...(offset === 0 ? {
      start: c.start, end: c.end,
      totalRow: summarize(rows),
      shops: shops.map((s) => ({ brand: s.brand, shop: s.shop })),
    } : {}),
    status: 'ok', rows: list.slice(offset, offset + limit), total: list.length, offset,
  };
};

/** campaign_summary_customers（GET）。⚠️ 名前・担当など RankOrder の「案件詳細」と同じ列だけ返す */
export const runCampaignSummaryCustomers = async (body: Body): Promise<Record<string, unknown>> => {
  const c = conditionsOf(body);
  const metric = (METRICS as readonly string[]).includes(str(body.metric)) ? (str(body.metric) as Metric) : 'register';
  const { rows, shops } = await load(c);
  const customers = rowCustomers(rows, shops, str(body.kind), str(body.key))
    .filter((r) => inMetric(r, metric))
    .map((r) => ({
      id: r.id, customer: r.customer, shop: r.in_charge_store, staff: r.staff, prev_staff: r.prev_staff,
      rank: r.rank, rank_period: r.rank_period, status: r.status, delete_dashboard: Number(r.delete_dashboard),
      register: r.register, interview: r.interview, contract: r.contract,
    }));
  return { status: 'ok', customers };
};
