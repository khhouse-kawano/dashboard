import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { anyMonthCondition } from '../../utils/period';
import { ACHIEVEMENT_SQL, CONTRACT_KAERU_SQL, CONTRACT_SQL, SECTION_SQL, SHOP_SQL, STAFF_SQL } from '../company/queries';
import { customerTrendSql } from '../customerTrend/queries';
import type { QsAchievement, QsDivision, QsRow, QsSection, QsShop, QsStaff } from './calc';
import { buildColumns, buildScopes, contractStats, lastYearOf, leadStats, publicScopes, staffCounts } from './calc';

/**
 * 4半期サマリー（v2.2.337。frontend/src/components/company/QuarterSummary.tsx。注文・建売）。GET `quarter_summary`。
 *
 * ─────────────────────────────────────────────
 * 引数：division（order / spec）・year（〇〇年5月期の〇〇）・part（contract＝契約実績報告 / lead＝反響実績報告）
 * ⚠️ 以前は会社実績が読んだ全事業の契約者と、customerTrend の全件（POST）を画面で数えていた。ここで数え、月ごとの数だけ返す。
 *   contract … 範囲ごとの 実績・前期実績・うち仲介・契約予定・予算（月 → 数）
 *   lead     … 範囲 × 列ごとの 総反響・来場・次アポ・契約（今期と前期）と、範囲ごとの営業人数
 * ⚠️ 数え方は calc.ts（画面の予備 quarterSummaryCalc.ts と同じ中身）。
 * ⚠️ 契約者・店舗・課・予算・営業は会社実績（features/company/queries.ts）と同じ SQL。反響は販促媒体別反響推移（customerTrend）と同じ SQL を、
 *   今期と前期の24か月の日付のどれかが入る行に絞って読む（数字は全件のときと同じ）。
 * ⚠️ お客様の名前・連絡先は返さない（数字だけ）。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket { [key: string]: unknown }
type Result = { httpStatus: number; body: Record<string, unknown> };

const bad = (message: string): Result => ({ httpStatus: 400, body: { status: 'error', message } });
const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));

export const runQuarterSummary = async (body: Record<string, unknown>): Promise<Result> => {
  const division: QsDivision | null = str(body.division) === 'spec' ? 'spec' : str(body.division) === 'order' ? 'order' : null;
  if (division === null) return bad('事業の指定が正しくありません（order・spec）');
  const year = Number(body.year);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return bad('期（year）が正しくありません');
  const part = str(body.part);
  if (part !== 'contract' && part !== 'lead') return bad('表示（part）が正しくありません（contract・lead）');

  const [shopRows, sectionRows] = await Promise.all([query<DynamicRow>(SHOP_SQL), query<DynamicRow>(SECTION_SQL)]);
  const shops: QsShop[] = shopRows.map((r) => ({ shop: str(r.shop), section: str(r.section), division: str(r.division) }));
  const sections: QsSection[] = sectionRows.map((r) => ({ name: str(r.name), division: str(r.division) }));
  const scopes = buildScopes(division, shops, sections);
  const months = buildColumns(year).columns.filter((c) => c.kind === 'month').map((c) => c.key);
  const head = { status: 'ok', division, year, part, months, scopes: publicScopes(scopes) };

  if (part === 'contract') {
    const [customers, achievement] = await Promise.all([
      query<DynamicRow>(division === 'spec' ? CONTRACT_KAERU_SQL : CONTRACT_SQL),
      query<DynamicRow>(ACHIEVEMENT_SQL),
    ]);
    const ach: QsAchievement[] = achievement.map((r) => ({ category: str(r.category), name: str(r.name), period: str(r.period), value: str(r.value) }));
    return { httpStatus: 200, body: { ...head, contract: contractStats(division, year, scopes, customers as QsRow[], ach) } };
  }

  // 反響：今期と前期の24か月（'YYYY/MM'。anyMonthCondition の形）
  const both = [...months.map(lastYearOf), ...months].map((m) => m.replace('-', '/'));
  const sql = customerTrendSql(division);
  const cond = anyMonthCondition(sql.dateColumns, both);
  const [leads, staffRows] = await Promise.all([
    query<DynamicRow>(`${sql.customer} AND ${cond.sql}`, cond.params),
    query<DynamicRow>(STAFF_SQL),
  ]);
  const staff: QsStaff[] = staffRows.map((r) => ({ name: str(r.name), shop: str(r.shop), report: Number(r.report), status: str(r.status), period: str(r.period) }));
  return {
    httpStatus: 200,
    body: {
      ...head,
      lead: leadStats(division, year, scopes, leads as QsRow[]),
      staff: staffCounts(division, year, scopes, staff, shops),
    },
  };
};
