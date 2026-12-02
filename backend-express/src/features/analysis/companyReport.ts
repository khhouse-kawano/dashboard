import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { ACHIEVEMENT_SQL, CONTRACT_RESALE_SQL, REALTY_DEALS_SQL, SHOP_SQL, STAFF_SQL } from '../company/queries';
import { dealSales, sumByStaffMonth } from './realty';

/**
 * 分析API：全社報告用フォーマットの中古リノベ・不動産企画係の数字（万円）（v2.2.329。GET /api/v1/analysis/company）。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ Dashboard の「全社報告用フォーマット」（frontend/src/components/company/companyAggregate.ts の buildRows）と同じ数え方にする。
 *   ⚠️ 式をそのまま写している。**片方だけ直さないこと。**
 * 期：Y 年5月期 ＝ 前年6月〜Y年5月（画面の getPeriod(Y - 1, 6)）。昨年は1年前の同じ月。
 * 中古リノベ（division = 中古リノベ）
 *   実績 … 粗利の合計（万円）。顧客（master_data_resale）のうち、ステータスが「契約済み」で、リフォーム契約・売買契約・媒介のどれかの日付がその月にある人の
 *          contraction_contract_price（万円）の合計（画面の usedContractList・usedInMonth・contractCell）
 *   予算 … company_achievement の店舗の予算（中古リノベの店舗。⚠️ 不動産企画係の店舗は除く）
 *   店舗の行 … その店舗の担当（staff_list の shop・期）の顧客の粗利。担当の行は1人ずつ
 * 不動産企画係
 *   売上 … 商談案件（brokerage_listings の deals）の売上計上額（仲介手数料＋リフォーム粗利。契約日の月・失注は除く・共同担当は割合で按分）を万円（小数1桁）に
 *          （画面の realtyRows・月次売上管理と同じ sumByStaffMonth・dealSales）
 *   予算 … company_achievement の「不動産企画係」の予算
 *   担当の行 … staff_list の不動産企画係の担当。⚠️ 一覧に居ない人の売上は「その他」
 * ─────────────────────────────────────────────
 */

type Row = Record<string, unknown>;
interface DynamicRow extends RowDataPacket { [key: string]: unknown }

const USED_DIVISION = '中古リノベ';
const USED_SECTION = '中古住宅専門店';
const REALTY_NAME = '不動産企画係';

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
/** 画面の dateFormate（companyUtils：ハイフン → スラッシュ） */
const dateFormate = (v: unknown): string => str(v).replace(/-/g, '/');
/** 画面の monthFormate（スラッシュ → ハイフン・7文字） */
const monthFormate = (v: unknown): string => str(v).replace(/\//g, '-').slice(0, 7);

/** 画面の getPeriod(year, month) */
const getPeriod = (year: number, month: number): string[] => {
  const out: string[] = [];
  for (let i = 1; i <= 12; i++) {
    const d = new Date(Date.UTC(year, month - 2 + i, 1));
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  }
  return out;
};
const lastYearOf = (m: string): string => `${Number(m.slice(0, 4)) - 1}-${m.slice(5, 7)}`;

export interface CompanyOptions {
  division: 'used' | 'realty';
  /** Y 年5月期の Y。省略すると今の期 */
  year?: number;
}

/** 今の期（日本時間。6月からは来年の5月期） */
export const currentFiscalYear = (now = new Date()): number => {
  const j = new Date(now.getTime() + 9 * 3600_000);
  return j.getUTCMonth() + 1 >= 6 ? j.getUTCFullYear() + 1 : j.getUTCFullYear();
};

export const runCompanyReport = async (options: CompanyOptions) => {
  const year = options.year ?? currentFiscalYear();
  const months = getPeriod(year - 1, 6);
  const lastMonths = getPeriod(year - 2, 6);
  const [staffAll, shops, achievement] = await Promise.all([
    query<DynamicRow>(STAFF_SQL),
    query<DynamicRow>(SHOP_SQL),
    query<DynamicRow>(ACHIEVEMENT_SQL),
  ]);
  const staffList = staffAll.filter((s) => str(s.period) === String(year));
  const ach = achievement.map((a) => ({ a, mk: monthFormate(a.period) }));
  const sumAch = (pick: (x: typeof ach[number]) => boolean): number => ach.reduce((cur, x) => (pick(x) ? cur + Number(x.a.value) : cur), 0);
  const period = { 期: `${year}年5月期`, 月: `${months[0]}〜${months[11]}` };

  if (options.division === 'used') {
    const customers = await query<DynamicRow>(CONTRACT_RESALE_SQL);
    const usedContract = customers.filter((c) => c.status === '契約済み' && (c.contract_reform || c.contract_buy || c.contract_sell));
    const inMonths = (u: Row, ms: string[]): boolean =>
      ms.includes(monthFormate(u.contract_reform)) || ms.includes(monthFormate(u.contract_sell)) || ms.includes(monthFormate(u.contract_buy));
    const inMonth = (u: Row, month: string): boolean => {
      const m = dateFormate(month);
      return dateFormate(u.contract_reform).includes(m) || dateFormate(u.contract_sell).includes(m) || dateFormate(u.contract_buy).includes(m);
    };
    /** 画面の contractCell（中古）：price の合計（万円）。⚠️ 事業部の行 */
    const priceSum = (list: Row[]): number => list.reduce((acc, cur) => acc + Number(cur.contraction_contract_price ?? 0) * 100, 0) / 100;
    /** 画面の budgetTotal（店舗・担当の行。小数1桁で丸めて足す） */
    const budgetTotal = (list: Row[]): number => list.reduce((acc, cur) => acc + Math.round(Number(cur.contraction_contract_price ?? 0) * 10), 0) / 10;

    const divisionShops = new Set(shops.filter((s) => s.division === USED_DIVISION && s.shop !== REALTY_NAME).map((s) => str(s.shop)));
    const shopsBudget = (set: Set<string>, ms: string[]): number => sumAch((x) => ms.includes(x.mk) && set.has(str(x.a.name)));

    const division = {
      予算_万円: { 月別: Object.fromEntries(months.map((m) => [m, shopsBudget(divisionShops, [m])])), 期合計: shopsBudget(divisionShops, months), 昨年の期合計: shopsBudget(divisionShops, lastMonths) },
      粗利実績_万円: {
        月別: Object.fromEntries(months.map((m) => [m, priceSum(usedContract.filter((u) => inMonth(u, m)))])),
        期合計: priceSum(usedContract.filter((u) => inMonths(u, months))),
      },
    };
    // 店舗（中古住宅専門店の店舗。⚠️ 不動産企画係は除く）・担当
    const shopRows = shops.filter((s) => s.section === USED_SECTION && s.shop !== REALTY_NAME).map((s) => {
      const members = staffList.filter((st) => st.shop === s.shop);
      const names = new Set(members.map((m) => str(m.name)));
      const mine = usedContract.filter((u) => names.has(str(u.staff)));
      return {
        店舗: str(s.shop),
        予算_万円: { 月別: Object.fromEntries(months.map((m) => [m, sumAch((x) => x.a.category === 'shop' && x.a.name === s.shop && dateFormate(x.a.period) === dateFormate(m))])), 期合計: sumAch((x) => x.a.category === 'shop' && x.a.name === s.shop && months.includes(x.mk)) },
        粗利実績_万円: {
          月別: Object.fromEntries(months.map((m) => [m, budgetTotal(mine.filter((u) => inMonth(u, m)))])),
          期合計: budgetTotal(mine.filter((u) => inMonths(u, months))),
          昨年の期合計: budgetTotal(mine.filter((u) => inMonths(u, lastMonths))),
        },
        担当別: members.map((m) => {
          const own = usedContract.filter((u) => u.staff === m.name);
          return { 担当者: str(m.name), 期合計_万円: budgetTotal(own.filter((u) => inMonths(u, months))), 月別_万円: Object.fromEntries(months.map((mm) => [mm, budgetTotal(own.filter((u) => inMonth(u, mm)))])) };
        }),
      };
    });
    return { division: '中古リノベ', ...period, 事業部: division, 店舗別: shopRows };
  }

  // 不動産企画係
  const deals = await query<DynamicRow>(REALTY_DEALS_SQL);
  const sales = sumByStaffMonth(deals, dealSales);
  const man = (yen: number): number => Math.round(yen / 1000) / 10;
  const sumOf = (names: string[], ms: string[]): number => names.reduce((acc, n) => acc + ms.reduce((a, m) => a + (sales[n]?.[m] ?? 0), 0), 0);
  const nameKey = (v: string): string => v.replace(/[\s　]/g, '');
  const allNames = Object.keys(sales);
  const members = staffList.filter((st) => st.shop === REALTY_NAME);
  const memberKeys = new Set(members.map((m) => nameKey(str(m.name))));
  const others = allNames.filter((n) => !memberKeys.has(nameKey(n)));
  const lines = [
    ...members.map((m) => ({ label: str(m.name), names: allNames.filter((n) => nameKey(n) === nameKey(str(m.name))) })),
    ...(sumOf(others, months) !== 0 ? [{ label: 'その他', names: others }] : []),
  ];
  const budget = (ms: string[]): number => sumAch((x) => x.a.category === 'shop' && x.a.name === REALTY_NAME && ms.includes(x.mk));
  const salesOf = (names: string[]) => ({
    月別: Object.fromEntries(months.map((m) => [m, man(sumOf(names, [m]))])),
    期合計: man(sumOf(names, months)),
    昨年の期合計: man(sumOf(names, lastMonths)),
    昨年の同じ月: Object.fromEntries(months.map((m) => [m, man(sumOf(names, [lastYearOf(m)]))])),
  });
  return {
    division: REALTY_NAME,
    ...period,
    事業部: {
      予算_万円: { 月別: Object.fromEntries(months.map((m) => [m, budget([m])])), 期合計: budget(months) },
      売上実績_万円: salesOf(allNames),
    },
    担当別: lines.map((l) => ({ 担当者: l.label, 売上_万円: salesOf(l.names) })),
  };
};
