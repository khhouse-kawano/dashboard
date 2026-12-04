import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { anyMonthCondition, periodMonths } from '../../utils/period';
import { ACHIEVEMENT_SQL, CONTRACT_KAERU_SQL, CONTRACT_SQL, SECTION_SQL, SHOP_SQL, STAFF_SQL } from '../company/queries';
import { customerTrendSql } from '../customerTrend/queries';
import type { QsAchievement, QsDivision, QsRow, QsShop, QsStaff } from '../quarterSummary/calc';
import { buildScopes, contractStats, countKpi, countKpiSpec, ym } from '../quarterSummary/calc';

/**
 * マーケティング用（v2.2.344。frontend/src/components/marketing/MarketingQuadrant.tsx）。GET `marketing_quadrant`。Master のみ。
 *
 * ─────────────────────────────────────────────
 * 引数：division（order・spec・all）・startMonth・endMonth（'YYYYMM'。画面の URL と同じ形）
 * 返す：店舗ごとの 総反響・来場・次アポ・契約（反響の数え方）・契約実績・予算・来場目標
 * ⚠️ 数え方は 4半期サマリー（quarterSummary/calc.ts）と同じ関数を使う（数字を食い違わせない）。
 *   総反響・来場・次アポ・契約 … 反響実績報告と同じ（countKpi / countKpiSpec。期間でまとめて数える＝同じ人を二重に数えない）
 *   契約実績・予算             … 契約実績報告と同じ（contractStats。全社報告用フォーマットと同じ契約の数え方。建売は仲介も足す）
 *   来場目標                   … 月ごとに「その月の期の営業数 × 4」を足す（営業数は visitStaffCounts）
 *     ⚠️ v2.2.345 営業数は「在籍・全社報告用フォーマットに出す（report = 1）・課長以外（position <> '課長'）」の人数（2026-12-04 の指示）。
 *       v2.2.344 は 4半期サマリーの staffCounts（課長も数える）だった。⚠️ 4半期サマリーの人数は変えていない。
 * ⚠️ 店舗は 4半期サマリーの店舗の行と同じ（FH は除く）。⚠️ 中古リノベは対象外（契約を粗利で数えるため）。
 * ⚠️ お客様の名前・連絡先は返さない（数字だけ）。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket { [key: string]: unknown }
type Result = { httpStatus: number; body: Record<string, unknown> };

/** 1店舗の数 */
export type QuadrantShop = {
  shop: string;
  section: string;
  division: QsDivision;
  register: number;
  interview: number;
  appointment: number;
  /** 契約（反響の数え方。契約率の分子） */
  contract: number;
  /** 契約実績（全社報告用フォーマットの数え方。目標達成率の分子） */
  actual: number;
  budget: number;
  /** 来場目標（月ごとの営業数 × 4 の合計） */
  visitGoal: number;
};

/** 1か月あたり1人の来場目標 */
export const VISITS_PER_STAFF_MONTH = 4;

const DIVISIONS: Record<string, QsDivision[]> = { order: ['order'], spec: ['spec'], all: ['order', 'spec'] };

const bad = (message: string): Result => ({ httpStatus: 400, body: { status: 'error', message } });
const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));

/** 月（'YYYY-MM'）の期（Y年5月期の Y。6月からは次の期） */
const fiscalYearOf = (month: string): number => Number(month.slice(0, 4)) + (Number(month.slice(5, 7)) >= 6 ? 1 : 0);

type VisitStaff = QsStaff & { position: string };
type ScopeSet = ReturnType<typeof buildScopes>[number];
type Common = { shops: QsShop[]; sections: { name: string; division: string }[]; achievement: QsAchievement[]; staff: VisitStaff[] };

/** 来場目標の営業数（その期・在籍・report = 1・課長以外。氏名で重複を除く）。⚠️ 店舗の範囲（kind = 'shop'）だけ渡す */
export const visitStaffCounts = (year: number, scopes: ScopeSet[], staffList: VisitStaff[]): Record<string, number> => {
  const active = staffList.filter((st) => st.period === String(year) && Number(st.report) === 1 && st.status !== '退職' && st.position !== '課長');
  return Object.fromEntries(scopes.map((scope) => [scope.id, new Set(active.filter((st) => scope.shops?.has(st.shop)).map((st) => st.name)).size]));
};

const shopsOfDivision = async (division: QsDivision, months: string[], common: Common): Promise<QuadrantShop[]> => {
  const scopes = buildScopes(division, common.shops, common.sections).filter((sc) => sc.kind === 'shop');
  const monthSet = new Set(months);
  const years = [...new Set(months.map(fiscalYearOf))];

  // 反響（期間の月に日付のどれかが入る行だけ読む。⚠️ 建売は反響実績報告と同じく show_dashboard = 1 に絞る）
  const sql = customerTrendSql(division);
  const cond = anyMonthCondition(sql.dateColumns, months.map((m) => m.replace('-', '/')));
  const [leadRows, customers] = await Promise.all([
    query<DynamicRow>(`${sql.customer} AND ${cond.sql}`, cond.params),
    query<DynamicRow>(division === 'spec' ? CONTRACT_KAERU_SQL : CONTRACT_SQL),
  ]);
  const leads = (division === 'spec' ? leadRows.filter((o) => Number(o.show_dashboard) === 1) : leadRows) as QsRow[];
  const count = division === 'spec' ? countKpiSpec : countKpi;

  // 契約実績・予算・営業数は期ごとに数えて、期間の月だけを足す
  const contractByYear = new Map(years.map((y) => [y, contractStats(division, y, scopes, customers as QsRow[], common.achievement)]));
  const staffByYear = new Map(years.map((y) => [y, visitStaffCounts(y, scopes, common.staff)]));

  return scopes.map((scope) => {
    const own = leads.filter((b) => scope.shops === null || scope.shops.has(str(b.shop)));
    const kpi = count(own, monthSet);
    let actual = 0;
    let budget = 0;
    let visitGoal = 0;
    for (const m of months) {
      const y = fiscalYearOf(m);
      const stat = contractByYear.get(y)?.[scope.id];
      actual += stat?.actual[m] ?? 0;
      budget += stat?.budget[m] ?? 0;
      visitGoal += (staffByYear.get(y)?.[scope.id] ?? 0) * VISITS_PER_STAFF_MONTH;
    }
    return {
      shop: scope.label, section: scope.sub, division,
      register: kpi.register, interview: kpi.interview, appointment: kpi.appointment, contract: kpi.contract,
      actual, budget: Math.round(budget * 10) / 10, visitGoal,
    };
  });
};

export const runMarketingQuadrant = async (body: Record<string, unknown>): Promise<Result> => {
  const divisions = DIVISIONS[str(body.division)];
  if (divisions === undefined) return bad('事業部の指定が正しくありません（order・spec・all）');
  const slashMonths = periodMonths(body.startMonth, body.endMonth);
  if (slashMonths === null || slashMonths === 'invalid') return bad('期間（startMonth・endMonth）が正しくありません');
  const months = slashMonths.map((m) => ym(m));

  const [shopRows, sectionRows, achievementRows, staffRows] = await Promise.all([
    query<DynamicRow>(SHOP_SQL), query<DynamicRow>(SECTION_SQL), query<DynamicRow>(ACHIEVEMENT_SQL), query<DynamicRow>(STAFF_SQL),
  ]);
  const common: Common = {
    shops: shopRows.map((r) => ({ shop: str(r.shop), section: str(r.section), division: str(r.division) })),
    sections: sectionRows.map((r) => ({ name: str(r.name), division: str(r.division) })),
    achievement: achievementRows.map((r) => ({ category: str(r.category), name: str(r.name), period: str(r.period), value: str(r.value) })),
    staff: staffRows.map((r) => ({ name: str(r.name), shop: str(r.shop), report: Number(r.report), status: str(r.status), period: str(r.period), position: str(r.position) })),
  };
  const lists = await Promise.all(divisions.map((d) => shopsOfDivision(d, months, common)));
  return {
    httpStatus: 200,
    body: {
      status: 'ok', division: str(body.division), months, visitsPerStaffMonth: VISITS_PER_STAFF_MONTH, shops: lists.flat(),
    },
  };
};
