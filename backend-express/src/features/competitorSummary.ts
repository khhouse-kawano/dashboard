import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../db/pool';

/**
 * 競合サマリー（components/competitor/CompetitorSummary.tsx）とチームサマリーの競合情報を少しずつ読む（v2.2.330。GET・② だけ）。
 *
 * ─────────────────────────────────────────────
 *   competitor_summary … 競合ごとの行を30件ずつ（総数・契約・失注・勝率・追客中 × KHG と6ブランド）。
 *                        最初のページ（offset 0）だけ、総数行・営業課・店舗の選択肢も付ける
 *   competitor_cards   … 契約・失注の数字を押したときのカードを20件ずつ（勝因・敗因など。⚠️ お客様名・担当は送らない）
 * 引数：section・shop・from・to（'YYYY-MM'。反響日の月。v2.2.358〜）・q（競合名の検索）・sort（'name' か '<ブランド>.<指標>'）・dir・offset・limit
 *       カードは maker（空なら総数行）・brand・type（contract / lose）・section・shop・from・to・offset・limit
 * ⚠️⚠️ 数え方は画面の予備（frontend/src/shared/competitor/competitorRules.ts）と**同じ式**。片方だけ直さないこと。
 * ⚠️ v2.2.358 期間は反響日の月で絞る（1件の案件を1つの日付で数え、総数・契約・失注・追客中・勝率の関係を崩さないため。2026-12-08 の指示）。
 * ⚠️ 顧客は競合か失注先が入っている人だけを読む（どちらも空の人はどの数にも入らない）。⚠️ 並びは今までの competitor と同じ（並べ替えない）
 * ⚠️ 予備は今までの POST の competitor（features/competitor.ts。① にも competitor.php がある）。
 * ⚠️ 絞り込みのキーに category を使わない（本文の category はゲートウェイの鍵に入る）。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket { [key: string]: unknown }

export type Summary = Record<string, string>;

/** ブランド列。⚠️ `prefix` は担当店舗の先頭に付く文字。khg は全ブランド */
export const BRANDS = [
  { key: 'khg', label: 'KHG', prefix: '' },
  { key: 'kh', label: 'KH', prefix: 'KH' },
  { key: 'djh', label: 'DJH', prefix: 'DJH' },
  { key: 'nagomi', label: 'なごみ', prefix: 'なごみ' },
  { key: 'nieru', label: '2L', prefix: '2L' },
  { key: 'jh', label: 'JH', prefix: 'JH' },
  { key: 'pgh', label: 'PGH', prefix: 'PG' },
] as const;
export type BrandKey = typeof BRANDS[number]['key'];

export const METRICS = [
  { key: 'total', label: '総数' },
  { key: 'contract', label: '契約' },
  { key: 'lose', label: '失注' },
  { key: 'rate', label: '勝率' },
  { key: 'follow', label: '追客中' },
] as const;
export type MetricKey = typeof METRICS[number]['key'];

export type Cell = { total: number; contract: number; contractWithReason: number; lose: number; follow: number; rate: number | null };
export type SummaryRow = { name: string; cells: Record<BrandKey, Cell> };

export const DEFAULT_SORT = 'khg.total';
export const SORT_KEYS: string[] = ['name', ...BRANDS.flatMap(b => METRICS.map(m => `${b.key}.${m.key}`))];

/** ⚠️ 空とみなす値。⚠️ 文字列の 'null' が実データに入っている */
export const isBlank = (value: unknown): boolean => {
  const text = String(value ?? '').trim();
  return text === '' || text === 'null';
};

type Lists = { total: Summary[]; contract: Summary[]; lose: Summary[]; follow: Summary[] };

/** 競合他社1社ぶん */
const listsOf = (rows: Summary[], maker: string): Lists => {
  const base = rows.filter(d => d.competitor?.includes(maker));
  return {
    total: rows.filter(d => d.competitor?.includes(maker) || d.lost_competitor?.includes(maker)),
    contract: base.filter(d => d.contract),
    lose: rows.filter(d => d.lost_competitor?.includes(maker)),
    follow: base.filter(b => b.status === '見込み' && !b.lost_competitor?.includes(maker)),
  };
};

/** 総数行（⚠️ 会社名を使わない。空文字を includes すると全件になるため） */
const totalListsOf = (rows: Summary[]): Lists => {
  const hasCompetitor = (d: Summary) => !isBlank(d.competitor);
  const hasLost = (d: Summary) => !isBlank(d.lost_competitor);
  const base = rows.filter(hasCompetitor);
  return {
    total: rows.filter(d => hasCompetitor(d) || hasLost(d)),
    contract: base.filter(d => d.contract),
    lose: rows.filter(hasLost),
    follow: base.filter(d => d.status === '見込み' && !hasLost(d)),
  };
};

const cellOf = (l: Lists): Cell => {
  const contract = l.contract.length;
  const lose = l.lose.length;
  return {
    total: l.total.length,
    contract,
    contractWithReason: l.contract.filter(r => !isBlank(r.win_reason)).length,
    lose,
    follow: l.follow.length,
    rate: contract + lose === 0 ? null : Math.round((contract / (contract + lose)) * 100),
  };
};

/** 絞り込み。⚠️ v2.2.358 from・to（'YYYY-MM'）は反響日の月で絞る（空なら絞らない） */
export type Filter = { section?: string; shop?: string; from?: string; to?: string };

/** 店舗の選択肢（⚠️ 未設定・全店舗の行は除く）。⚠️ 営業課での絞り込みもこの店舗で行う */
export const shopOptions = (shops: Summary[]): Summary[] =>
  shops.filter(s => !String(s.shop ?? '').includes('未設定') && !String(s.shop ?? '').includes('全店舗'));

/** 日付の月（'YYYY/MM'）。⚠️ DB の日付は 'YYYY-MM-DD' と 'YYYY/MM/DD' が混ざる */
const monthOf = (date: string | undefined): string => String(date ?? '').replace(/-/g, '/').slice(0, 7);

/** 営業課・店舗・期間（反響日の月）で絞る */
export const filterRows = (rows: Summary[], shops: Summary[], f: Filter): Summary[] => {
  const sectionShops = f.section ? shopOptions(shops).filter(s => s.section === f.section).map(s => s.shop) : [];
  const from = f.from ? monthOf(f.from) : '';
  const to = f.to ? monthOf(f.to) : '';
  const inPeriod = (d: Summary) => {
    if (!from && !to) return true;
    const m = monthOf(d.register);
    return m.length === 7 && (!from || m >= from) && (!to || m <= to);
  };
  return rows.filter(d => (!f.shop || d.shop === f.shop) && (!f.section || sectionShops.includes(d.shop)) && inPeriod(d));
};

const byBrand = (rows: Summary[]): Record<BrandKey, Summary[]> =>
  Object.fromEntries(BRANDS.map(b => [b.key, b.prefix ? rows.filter(d => d.shop?.startsWith(b.prefix)) : rows])) as Record<BrandKey, Summary[]>;

/** 総数行 */
export const totalsOf = (rows: Summary[]): Record<BrandKey, Cell> => {
  const brands = byBrand(rows);
  return Object.fromEntries(BRANDS.map(b => [b.key, cellOf(totalListsOf(brands[b.key]))])) as Record<BrandKey, Cell>;
};

/**
 * 競合ごとの行（会社の並びは makers の順のまま）。
 * ⚠️ 数え方は listsOf・cellOf と同じ。⚠️ 速さのため、会社ごとに顧客を1回だけ見て7ブランドへ同時に数える
 *   （listsOf を 会社 × ブランド ぶん呼ぶと、同じ顧客を何十回も見ることになる）
 */
export const makerRowsOf = (rows: Summary[], makers: string[]): SummaryRow[] => {
  const prepared = rows.map(d => ({
    d,
    brands: BRANDS.filter(b => !b.prefix || d.shop?.startsWith(b.prefix)).map(b => b.key),
    withReason: !isBlank(d.win_reason),
  }));
  return makers.map(name => {
    const acc = Object.fromEntries(BRANDS.map(b => [b.key, { total: 0, contract: 0, contractWithReason: 0, lose: 0, follow: 0 }])) as Record<BrandKey, Omit<Cell, 'rate'>>;
    for (const { d, brands, withReason } of prepared) {
      const comp = !!d.competitor?.includes(name);
      const lost = !!d.lost_competitor?.includes(name);
      if (!comp && !lost) continue;
      for (const k of brands) {
        const c = acc[k];
        c.total++;
        if (comp && d.contract) { c.contract++; if (withReason) c.contractWithReason++; }
        if (lost) c.lose++;
        if (comp && d.status === '見込み' && !lost) c.follow++;
      }
    }
    const cells = Object.fromEntries(BRANDS.map(b => {
      const c = acc[b.key];
      return [b.key, { ...c, rate: c.contract + c.lose === 0 ? null : Math.round((c.contract / (c.contract + c.lose)) * 100) }];
    })) as Record<BrandKey, Cell>;
    return { name, cells };
  });
};

/** 競合名で絞る（部分一致・大文字小文字を区別しない） */
export const searchRows = (list: SummaryRow[], q: string): SummaryRow[] =>
  q ? list.filter(r => r.name.toLowerCase().includes(q.toLowerCase())) : list;

/**
 * 並べ替え。sort は 'name' か '<ブランド>.<指標>'（例 'khg.total'）。
 * ⚠️ 同じ値は元の並び（会社の一覧の順）のまま。⚠️ 勝率が無い（―）行は、昇順でも降順でも最後
 */
export const sortRows = (list: SummaryRow[], sort: string, dir: 'asc' | 'desc'): SummaryRow[] => {
  const key = SORT_KEYS.includes(sort) ? sort : DEFAULT_SORT;
  const sign = dir === 'asc' ? 1 : -1;
  const indexed = list.map((r, i) => ({ r, i }));
  if (key === 'name') {
    return indexed.sort((a, b) => a.r.name.localeCompare(b.r.name, 'ja') * sign || a.i - b.i).map(x => x.r);
  }
  const [brand, metric] = key.split('.') as [BrandKey, MetricKey];
  const val = (r: SummaryRow): number | null => r.cells[brand][metric];
  return indexed.sort((a, b) => {
    const av = val(a.r);
    const bv = val(b.r);
    if (av === null || bv === null) return av === bv ? a.i - b.i : av === null ? 1 : -1;
    return (av - bv) * sign || a.i - b.i;
  }).map(x => x.r);
};

/** 一度でも競合した会社か（⚠️ v2.2.359 KHG＝全ブランドの総数が0の会社は出さない。2026-12-08 の指示） */
const competed = (r: SummaryRow): boolean => r.cells.khg.total > 0;

/** 表の行（絞り込み・競合した会社だけ・検索・並べ替えまで） */
export const summaryRowsOf = (rows: Summary[], makers: string[], q: string, sort: string, dir: 'asc' | 'desc'): SummaryRow[] =>
  sortRows(searchRows(makerRowsOf(rows, makers).filter(competed), q), sort, dir);

/** 総数行の見出し（絞り込みに合わせる） */
export const totalLabelOf = (f: Filter): string => (f.shop ? `${f.shop}全体` : f.section ? `${f.section}全体` : '注文営業全体');

/** カードに出す項目（⚠️ お客様名・担当は出さない・送らない） */
export const CARD_KEYS = ['id', 'shop', 'medium', 'win_reason', 'price_gap', 'sales_person', 'lost_reason_detail', 'reason_detail', 'countermeasure', 'rival_campaign'] as const;

/**
 * カードの案件。maker が空なら総数行（会社に関係なく）。
 *   contract … 勝因が入っている契約だけ（⚠️ 入っていない契約はカードに出さない）／ lose … 失注すべて
 */
export const cardRecordsOf = (rows: Summary[], maker: string, brand: BrandKey, type: 'contract' | 'lose'): Summary[] => {
  const b = BRANDS.find(x => x.key === brand) ?? BRANDS[0];
  const inBrand = b.prefix ? rows.filter(d => d.shop?.startsWith(b.prefix)) : rows;
  const lists = maker ? listsOf(inBrand, maker) : totalListsOf(inBrand);
  const picked = type === 'contract' ? lists.contract.filter(r => !isBlank(r.win_reason)) : lists.lose;
  return picked.map(r => Object.fromEntries(CARD_KEYS.map(k => [k, r[k] ?? ''])) as Summary);
};

// ---------------------------------------------------------------------------
// 読み込み
// ---------------------------------------------------------------------------

/** 店舗（⚠️ 今までの competitor と同じ。report_flag = 1） */
const SHOP_SQL = 'SELECT shop, section FROM shop_list WHERE report_flag = 1';
const SECTION_SQL = "SELECT name FROM section_list WHERE division = '注文事業' ORDER BY no";
const MAKER_SQL = 'SELECT label FROM house_maker';
/**
 * 顧客（注文）。⚠️ 列の別名は今までの competitor と同じ。⚠️ 数えるのに要る列とカードの項目だけ（お客様名・担当は読まない）。
 * ⚠️ 競合も失注先も空の人は、どの数にも入らないので読まない（28,000件 → 約2,000件）
 */
const CUSTOMER_SQL = `
  SELECT
    COALESCE(id, '') as id,
    COALESCE(in_charge_store, '') as shop,
    COALESCE(step_migration_item_01J82Z5F1RR18Z792C7KZS88QG, '') as contract,
    COALESCE(customized_input_01JSE7H4MQES619NBWX6PQDFRH, '') as reason_detail,
    COALESCE(competitors_text, '') as competitor,
    COALESCE(competitor_name, '') as lost_competitor,
    COALESCE(customized_input_01JRF9CZSW65A151WR30NA4PB3, '') as lost_reason_detail,
    COALESCE(sales_promotion_name, '') as medium,
    COALESCE(status, '') as status,
    COALESCE(step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99, '') as register,
    COALESCE(competitor_win_reason, '') as win_reason,
    COALESCE(competitor_price_gap, '') as price_gap,
    COALESCE(competitor_sales_person, '') as sales_person,
    COALESCE(competitor_countermeasure, '') as countermeasure,
    COALESCE(competitor_campaign, '') as rival_campaign
  FROM master_data
  WHERE COALESCE(competitors_text, '') <> '' OR COALESCE(competitor_name, '') <> ''
`;

type Body = Record<string, unknown>;
const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
const toSummary = (rows: DynamicRow[]): Summary[] =>
  rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, text(v)])) as Summary);

const pageArgs = (body: Body, def: number): { offset: number; limit: number } => {
  const offset = Math.floor(Number(body.offset));
  const limit = Math.floor(Number(body.limit));
  return {
    offset: Number.isFinite(offset) && offset > 0 ? offset : 0,
    limit: Number.isFinite(limit) && limit > 0 ? Math.min(limit, 200) : def,
  };
};
/** 'YYYY-MM' だけ受ける（それ以外は絞らない） */
const monthArg = (v: unknown): string => (/^\d{4}-\d{2}$/.test(text(v)) ? text(v) : '');
const filterOf = (body: Body): Filter => ({ section: text(body.section), shop: text(body.shop), from: monthArg(body.from), to: monthArg(body.to) });

const load = async () => {
  const [shops, customers] = await Promise.all([query<DynamicRow>(SHOP_SQL), query<DynamicRow>(CUSTOMER_SQL)]);
  return { shops: toSummary(shops), customers: toSummary(customers) };
};

/** competitor_summary（GET）：競合ごとの行を30件ずつ */
export const runCompetitorSummaryPage = async (body: Body): Promise<Record<string, unknown>> => {
  const [{ shops, customers }, makers, sections] = await Promise.all([load(), query<DynamicRow>(MAKER_SQL), query<DynamicRow>(SECTION_SQL)]);
  const f = filterOf(body);
  const rows = filterRows(customers, shops, f);
  const dir = text(body.dir) === 'asc' ? 'asc' : 'desc';
  const list = summaryRowsOf(rows, makers.map((m) => text(m.label)), text(body.q), text(body.sort) || DEFAULT_SORT, dir);
  const { offset, limit } = pageArgs(body, 30);
  const meta = offset === 0
    ? {
      totals: { name: totalLabelOf(f), cells: totalsOf(rows) },
      sections: sections.map((s) => text(s.name)),
      shops: shopOptions(shops).map((s) => s.shop),
    }
    : {};
  return { ...meta, status: 'ok', rows: list.slice(offset, offset + limit), total: list.length, offset };
};

/** competitor_cards（GET）：契約・失注のカードを20件ずつ */
export const runCompetitorCardsPage = async (body: Body): Promise<Record<string, unknown>> => {
  const { shops, customers } = await load();
  const brand = (BRANDS.some((b) => b.key === text(body.brand)) ? text(body.brand) : 'khg') as BrandKey;
  const type = text(body.type) === 'contract' ? 'contract' : 'lose';
  const list = cardRecordsOf(filterRows(customers, shops, filterOf(body)), text(body.maker), brand, type);
  const { offset, limit } = pageArgs(body, 20);
  return { status: 'ok', rows: list.slice(offset, offset + limit), total: list.length, offset };
};
