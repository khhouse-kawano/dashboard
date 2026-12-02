import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { shopTrendSql } from '../shopTrend/queries';

/**
 * 分析API：中古リノベ（中古住宅専門店・中専・リノベ）の反響・歩留まり・粗利・広告費（v2.2.329。GET /api/v1/analysis/used）。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ Dashboard の「店舗別反響推移（中古リノベ）」（frontend/src/components/shopTrend/ShopTrendResale.tsx）と同じ数え方にする。
 *   ⚠️ 画面の getValue・shopSummary・staffSummary・calculateProfit・広告費の単価をそのまま写している。**片方だけ直さないこと。**
 * データ：master_data_resale（show_dashboard = 1。⚠️ 画面と同じく delete_dashboard では除かない）・budget（section = 'use'）・staff_list（中古住宅専門店）
 *   ⚠️ SQL は店舗別反響推移と同じもの（features/shopTrend/queries.ts の shopTrendSql('used')）。
 * 区分（店舗の列 in_charge_store の値）ごとに、出す工程の名前が違う（画面の KPIMapping）。
 *   中古リノベ全体 … 総反響 → 接触 → 対面接触 → 契約 ＋ 粗利総額
 *   買い:中古リノベ … 総反響 → 接触(通話・返信) → 来場面談 → 売買契約・リフォーム契約 ＋ それぞれの粗利総額
 *   買い:ポータル   … 総反響 → 接触(通話・返信) → 物件案内 → 売買契約 ＋ 粗利総額
 *   売り:ポータル   … 総反響 → 査定アポ・査定書提出 → 訪問査定 → 媒介取得 ＋ 粗利総額
 * 数え方（実績日起算。その工程の日付が期間・月に入った人を数える）：
 *   接触   … 接触・査定アポ（appraisal）・商談アポ（negotiation_apo）のどれかの日付。⚠️ どれも空なら、来場・審査・契約のどれかの日付で数える（上の工程に進んだ人は接触したとみなす）
 *   対面   … 来場面談（interview）・訪問査定（valuation）・物件案内（tour）のどれか。⚠️ どれも空なら、審査・契約のどれかの日付で数える
 *   契約   … ステータスが「契約済み」で、リフォーム契約・売買契約（買い）・媒介（売り）のどれかの日付
 *   率     … 接触 ÷ 総反響、対面 ÷ 接触、契約 ÷ 対面（%。画面と同じく小数を切り捨て）
 *   粗利総額 … 契約に数えた人の contraction_contract_price の合計（万円）
 *   広告費 … budget の budget_value の合計（円）。単価は 総額 ÷ 件数（切り上げ）。⚠️ 件数が0なら null（画面は 0 と出す）
 * ⚠️ 「全期間」は期間の月の合計（文字どおりの全期間ではない。画面と同じ）。
 * ─────────────────────────────────────────────
 */

type Row = Record<string, unknown>;
interface DynamicRow extends RowDataPacket { [key: string]: unknown }

/** 区分（in_charge_store の値）。⚠️ 画面の originalShopArray と同じ */
export const USED_SHOPS = ['買い:中古リノベ', '買い:ポータル', '売り:ポータル'] as const;
export const USED_TOTAL = '中古リノベ全体';

/** 区分ごとの工程の名前（画面の KPIMapping） */
export const USED_LABELS: Record<string, string[]> = {
  [USED_TOTAL]: ['総反響', '接触', '対面接触', '契約', '粗利総額'],
  '買い:中古リノベ': ['総反響', '接触(通話・返信)', '来場面談', '売買契約', 'リフォーム契約', '粗利総額'],
  '買い:ポータル': ['総反響', '接触(通話・返信)', '物件案内', '売買契約', '粗利総額'],
  '売り:ポータル': ['総反響', '査定アポ・査定書提出', '訪問査定', '媒介取得', '粗利総額'],
};

const CONTACT_KEYS = ['contact', 'appraisal', 'negotiation_apo'];
const INTERVIEW_KEYS = ['interview', 'valuation', 'tour'];
const SCREENING_KEYS = ['screening'];
const CONTRACT_KEYS = ['contract_reform', 'contract_buy', 'contract_sell'];

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
/** 画面の formate（ハイフンをスラッシュに） */
const formate = (v: unknown): string => str(v).replace(/-/g, '/');

/** 'YYYY-MM' か 'YYYY/MM' → 'YYYY/MM' */
const toSlashMonth = (m: string): string => m.replace('-', '/');

/** 期間の月（'YYYY/MM'）。⚠️ 画面の月の一覧は 2025/01 から今月まで */
export const usedMonths = (from: string | undefined, to: string | undefined, now = new Date()): string[] => {
  const jst = new Date(now.getTime() + 9 * 3600_000);
  const end = to ? toSlashMonth(to) : `${jst.getUTCFullYear()}/${String(jst.getUTCMonth() + 1).padStart(2, '0')}`;
  const start = from ? toSlashMonth(from) : '2025/01';
  const out: string[] = [];
  let [y, m] = start.split('/').map(Number);
  const [ey, em] = end.split('/').map(Number);
  while (y < ey || (y === ey && m <= em)) {
    out.push(`${y}/${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) { m = 1; y += 1; }
    if (out.length > 120) break;
  }
  return out;
};

/**
 * 画面の getValue と同じ。month が '' なら期間（months）全体、それ以外はその月。
 * target: 'register' / 'contact' / 'interview' / 'contract'
 */
export const usedValue = (base: Row[], month: string, target: string, months: string[]): Row[] => {
  const isPeriod = month === '';
  const fm = formate(month);
  const hasMatch = (b: Row, keys: string[]): boolean => keys.some((key) => {
    const val = formate(b[key]);
    if (!val) return false;
    return isPeriod ? months.includes(val.slice(0, 7)) : val.includes(fm);
  });
  const allEmpty = (b: Row, keys: string[]): boolean => keys.every((key) => !b[key]);
  if (target === 'contact') {
    const higher = [...INTERVIEW_KEYS, ...SCREENING_KEYS, ...CONTRACT_KEYS];
    return base.filter((b) => hasMatch(b, CONTACT_KEYS) || (allEmpty(b, CONTACT_KEYS) && hasMatch(b, higher)));
  }
  if (target === 'interview') {
    const higher = [...SCREENING_KEYS, ...CONTRACT_KEYS];
    return base.filter((b) => hasMatch(b, INTERVIEW_KEYS) || (allEmpty(b, INTERVIEW_KEYS) && hasMatch(b, higher)));
  }
  if (target === 'contract') return base.filter((b) => b.status === '契約済み' && hasMatch(b, CONTRACT_KEYS));
  return base.filter((b) => hasMatch(b, [target]));
};

/** 画面の formateSummary の率（切り捨て・分母0は0） */
const pct = (num: number, den: number): number => (den === 0 ? 0 : Math.floor((num / den) * 100));
/** 画面の calculateProfit（万円） */
const profitOf = (list: Row[]): number => list.reduce((acc, cur) => acc + Number(cur.profit || 0) * 100, 0) / 100;
/** 単価（切り上げ）。⚠️ 分母0は null（画面は 0 と出す） */
const unit = (budget: number, count: number): number | null => (count === 0 ? null : Math.ceil(budget / count));

export interface UsedCell {
  /** その区分の工程の名前と件数・率（画面の並び） */
  steps: { label: string; count: number; ratePct?: number; rateOf?: string; profitMan?: number }[];
  adSpend: { totalYen: number; perLeadYen: number | null; perVisitYen: number | null; perContractYen: number | null } | null;
}

export interface UsedOptions {
  from?: string;
  to?: string;
  /** 販促媒体で絞る（sales_promotion_name） */
  medium?: string;
  /** 区分（買い:中古リノベ など）。指定すると担当者別も返す */
  shop?: string;
  /** 'month' なら月ごとも返す */
  byMonth?: boolean;
  /** 広告費と単価を返すか */
  withAdSpend?: boolean;
}

/** 1つの行（区分・担当）の数字（画面の shopSummary の1セル） */
const cellOf = (rowName: string, base: Row[], month: string, months: string[], budget: number | null): UsedCell => {
  const labels = USED_LABELS[rowName] ?? USED_LABELS[USED_TOTAL];
  const total = usedValue(base, month, 'register', months);
  const contact = usedValue(base, month, 'contact', months);
  const interview = usedValue(base, month, 'interview', months);
  const contractBase = usedValue(base, month, 'contract', months);
  const steps: UsedCell['steps'] = [
    { label: labels[0], count: total.length },
    { label: labels[1], count: contact.length, ratePct: pct(contact.length, total.length), rateOf: `${labels[1]} ÷ ${labels[0]}` },
    { label: labels[2], count: interview.length, ratePct: pct(interview.length, contact.length), rateOf: `${labels[2]} ÷ ${labels[1]}` },
  ];
  if (rowName === '買い:中古リノベ') {
    // ⚠️ 画面の shopSummary：売買契約（contract_buy）とリフォーム契約（contract_reform）を分けて、それぞれの粗利を出す
    const buy = contractBase.filter((c) => c.contract_buy);
    const reform = contractBase.filter((c) => c.contract_reform);
    steps.push({ label: labels[3], count: buy.length, ratePct: pct(buy.length, interview.length), rateOf: `${labels[3]} ÷ ${labels[2]}`, profitMan: profitOf(buy) });
    steps.push({ label: labels[4], count: reform.length, ratePct: pct(reform.length, interview.length), rateOf: `${labels[4]} ÷ ${labels[2]}`, profitMan: profitOf(reform) });
  } else {
    steps.push({ label: labels[3], count: contractBase.length, ratePct: pct(contractBase.length, interview.length), rateOf: `${labels[3]} ÷ ${labels[2]}`, profitMan: profitOf(contractBase) });
  }
  return {
    steps,
    adSpend: budget === null ? null : {
      totalYen: budget,
      perLeadYen: unit(budget, total.length),
      perVisitYen: unit(budget, interview.length),
      perContractYen: unit(budget, contractBase.length),
    },
  };
};

export const runUsed = async (options: UsedOptions) => {
  const sql = shopTrendSql('used');
  const [customers, budgets, staff] = await Promise.all([
    query<DynamicRow>(sql.customer),
    options.withAdSpend ? query<DynamicRow>(sql.budgetPeriod, [sql.budgetSection]) : Promise.resolve([] as DynamicRow[]),
    query<DynamicRow>(sql.staff),
  ]);
  const months = usedMonths(options.from, options.to);
  // ⚠️ 画面の customerList（販促媒体で絞る）
  const list = options.medium ? customers.filter((c) => c.medium === options.medium) : customers;

  /** 画面の広告費（区分の行は budget.shop が区分の名前、全体は全部。販促媒体でも絞る） */
  const budgetOf = (rowIndex: number, rowName: string, month: string): number | null => {
    if (!options.withAdSpend) return null;
    return budgets
      .filter((b) => (month !== '' ? formate(b.budget_period).includes(formate(month)) : months.includes(formate(b.budget_period).slice(0, 7)))
        && (options.medium ? b.medium === options.medium : true)
        && (rowIndex >= 1 ? b.shop === rowName : true))
      .reduce((acc, b) => acc + Number(b.budget_value || 0), 0);
  };

  const targets = [USED_TOTAL, ...USED_SHOPS];
  const rows = targets.map((name, index) => {
    const base = index === 0 ? list : list.filter((c) => c.shop === name);
    return {
      区分: name,
      期間合計: cellOf(name, base, '', months, budgetOf(index, name, '')),
      ...(options.byMonth ? { 月別: months.map((m) => ({ month: m, ...cellOf(name, base, m, months, budgetOf(index, name, m)) })) } : {}),
    };
  }).filter((r) => !options.shop || r.区分 === options.shop || r.区分 === USED_TOTAL);

  /**
   * 担当者別（区分を指定したとき）。⚠️ 画面の staffSummary：担当者（中古住宅専門店・rank = 1）×その区分の顧客。
   *   ⚠️ 画面の担当者の表は、買い:中古リノベで「売買契約」「リフォーム契約」の名前が入れ替わって出ている（画面の不具合）。ここは正しい名前で返す。
   *   ⚠️ 件数が全部0の担当者は返さない（行数を抑える）
   */
  const staffRows = options.shop
    ? staff
      .map((s) => {
        const base = list.filter((c) => c.staff === s.name && c.shop === options.shop);
        return { 担当者: str(s.name), 期間合計: cellOf(options.shop as string, base, '', months, null) };
      })
      .filter((r) => r.期間合計.steps.some((st) => st.count > 0))
    : undefined;

  return { months, rows, staffRows };
};
