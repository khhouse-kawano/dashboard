import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { monthCondition, periodMonths } from '../../utils/period';
import { SECTION_SQL, SHOP_SQL } from '../company/queries';
import { countInquiryBasis } from '../kpi/inquiryBasis';
import type { InquiryDivision, InquiryRow } from '../kpi/inquiryBasis';
import { filterByBudgetPeriod, filterByRegister, periodOf } from '../periodFilter';
import type { QsDivision } from '../quarterSummary/calc';
import { buildScopes } from '../quarterSummary/calc';
import { shopSql } from '../shop/queries';

/**
 * マーケティング用の「消化予算」（v2.2.373 新規。frontend/src/components/marketing/QuadrantTable.tsx のトグル）。GET `marketing_ad_budget`。Master のみ。
 *
 * ─────────────────────────────────────────────
 * 引数：division（order・spec・all）・startMonth・endMonth（'YYYYMM'。marketing_quadrant と同じ）
 * 返す：店舗ごとの 消化広告費・総反響・来場・次アポ・契約（反響日起算）
 * ⚠️ v2.2.376 昨年の同じ月（例 2026/06〜11 → 2025/06〜11）の消化広告費・契約も base で返す（画面の「基準契約単価」。必要予算はこれで出す）。
 *   ⚠️ baseMonths は昨年の月。昨年に無かった店舗は base が 0・0（契約 0 件は基準を出せない）。
 * ⚠️ 店舗は marketing_quadrant と同じ（4半期サマリーの店舗。FH は除く）。画面は `事業:店舗` で4象限の行とつなぐ。
 * ⚠️ 数え方は店舗別（shop/ShopOrder.tsx・ShopKaeru.tsx）と同じ：
 *   消化広告費 … 販促費（budget。response_medium = 0・その事業の section）のうち budget_period が期間に入る行の budget_value の合計
 *   反響の件数 … 反響日が期間に入るお客様を kpi/inquiryBasis.ts で数える（反響日起算）
 * ⚠️ 単価・必要予算（契約目標 × 契約単価）・過不足は画面で出す（契約目標は marketing_quadrant の予算をそのまま使うため）。
 * ⚠️ お客様の名前・連絡先は返さない（数字だけ）。中古リノベは対象外（4象限と同じ）。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket { [key: string]: unknown }
type Result = { httpStatus: number; body: Record<string, unknown> };

export type AdBudgetShop = {
  shop: string;
  division: InquiryDivision;
  /** 消化広告費（円） */
  adSpend: number;
  register: number;
  interview: number;
  appointment: number;
  contract: number;
  /** v2.2.376 昨年の同じ月の消化広告費・契約（反響日起算） */
  base: { adSpend: number; contract: number };
};

type ShopCounts = Omit<AdBudgetShop, 'base'>;

/** 'YYYY/MM' の1年前 */
const lastYearMonth = (m: string): string => `${Number(m.slice(0, 4)) - 1}${m.slice(4)}`;

const DIVISIONS: Record<string, InquiryDivision[]> = { order: ['order'], spec: ['spec'], all: ['order', 'spec'] };
/** 反響日の列（shop/queries.ts の register と同じ列） */
const REGISTER_COLUMN = 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99';

const bad = (message: string): Result => ({ httpStatus: 400, body: { status: 'error', message } });
const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));

const shopsOfDivision = async (
  division: InquiryDivision, slashMonths: string[], shopList: { shop: string; section: string; division: string }[], sections: { name: string; division: string }[],
): Promise<ShopCounts[]> => {
  const scopes = buildScopes(division as QsDivision, shopList, sections).filter((sc) => sc.kind === 'shop');
  const sql = shopSql(division);
  const period = periodOf(slashMonths[0], slashMonths[slashMonths.length - 1]);
  // ⚠️ SQL で反響日の月に絞ってから、画面と同じ式（filterByRegister）でもう一度絞る
  const cond = monthCondition(`COALESCE(${REGISTER_COLUMN}, '')`, slashMonths);
  const [customerRows, budgetRows] = await Promise.all([
    query<DynamicRow>(`${sql.customer} AND ${cond.sql}`, cond.params),
    query<DynamicRow>(sql.budget, [sql.budgetSection]),
  ]);
  const customers = filterByRegister(customerRows, period) as InquiryRow[];
  const budgets = filterByBudgetPeriod(budgetRows, period);

  return scopes.map((scope) => {
    const inScope = (row: Record<string, unknown>) => scope.shops?.has(str(row.shop)) ?? false;
    const kpi = countInquiryBasis(division, customers.filter(inScope));
    const adSpend = budgets.filter(inScope).reduce((sum, b) => sum + (Number(b.budget_value) || 0), 0);
    return { shop: scope.label, division, adSpend, ...kpi };
  });
};

export const runMarketingAdBudget = async (body: Record<string, unknown>): Promise<Result> => {
  const divisions = DIVISIONS[str(body.division)];
  if (divisions === undefined) return bad('事業部の指定が正しくありません（order・spec・all）');
  const slashMonths = periodMonths(body.startMonth, body.endMonth);
  if (slashMonths === null || slashMonths === 'invalid' || slashMonths.length === 0) return bad('期間（startMonth・endMonth）が正しくありません');

  const [shopRows, sectionRows] = await Promise.all([query<DynamicRow>(SHOP_SQL), query<DynamicRow>(SECTION_SQL)]);
  const shopList = shopRows.map((r) => ({ shop: str(r.shop), section: str(r.section), division: str(r.division) }));
  const sections = sectionRows.map((r) => ({ name: str(r.name), division: str(r.division) }));
  const baseMonths = slashMonths.map(lastYearMonth);
  const [lists, baseLists] = await Promise.all([
    Promise.all(divisions.map((d) => shopsOfDivision(d, slashMonths, shopList, sections))),
    Promise.all(divisions.map((d) => shopsOfDivision(d, baseMonths, shopList, sections))),
  ]);
  const baseById = new Map(baseLists.flat().map((s) => [`${s.division}:${s.shop}`, s]));
  const shops: AdBudgetShop[] = lists.flat().map((s) => {
    const b = baseById.get(`${s.division}:${s.shop}`);
    return { ...s, base: { adSpend: b?.adSpend ?? 0, contract: b?.contract ?? 0 } };
  });
  const dash = (m: string) => m.replace('/', '-');
  return {
    httpStatus: 200,
    body: { status: 'ok', division: str(body.division), months: slashMonths.map(dash), baseMonths: baseMonths.map(dash), shops },
  };
};
