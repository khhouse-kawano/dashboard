import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { customerSql } from './queries';
import type { CustomerCategory } from './queries';
import { filterByBudgetPeriod, filterByRegister, monthParam, periodOf } from '../periodFilter';

/**
 * 販促媒体別ランキングの初期データ（customer/CustomerOrder.tsx / CustomerKaeru.tsx）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 参照のみ。① に customer.php / customerAction/customer_{category}.php が
 *   実在するのでフォールバックしてよい。
 *
 * ⚠️ 集計はしない。行を返すだけで、KPI の判定はフロントが行う。
 *   ⚠️ 店舗ランキング（ShopOrder / ShopKaeru）と**同じ判定**を使うため。
 *     食い違うと、同じ期間なのに店舗別と媒体別で合計が合わなくなる。
 *
 * ⚠️ 応答は数万件になる。列は集計に要るものだけに絞ってある。
 *   ⚠️ 列を足すときは転送量を意識すること。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket {
  [key: string]: unknown;
}

export interface CustomerResult {
  httpStatus: number;
  body: unknown;
}

export const runCustomer = async (category: CustomerCategory): Promise<CustomerResult> => {
  const sql = customerSql(category);

  // ⚠️ 互いに独立しているので並列で投げる
  const [shop, section, customer, medium, budget] = await Promise.all([
    query<DynamicRow>(sql.shop, [sql.division]),
    query<DynamicRow>(sql.section, [sql.division]),
    query<DynamicRow>(sql.customer),
    query<DynamicRow>(sql.medium),
    query<DynamicRow>(sql.budget, [sql.budgetSection]),
  ]);

  /**
   * ⚠️ キーの順序も ① の PHP と揃えている。
   * ⚠️⚠️ **`staff` は返さない。** 移植元の customer_spec.php は返していたが、
   *   CustomerKaeru.tsx は一度も使っていない（人員数を出すのは shop の画面）。
   *   ⚠️ ① の PHP からも消してある。片方だけにしないこと。
   */
  return {
    httpStatus: 200,
    body: { shop, section, customer, medium, budget },
  };
};

/**
 * 期間のぶんだけ返す（GET。v2.2.326。request: customer_period）。
 * ⚠️ 顧客は反響日、販促費は budget_period が期間に入る行だけ（features/periodFilter.ts。画面と同じ式）。
 *   店舗・営業課・販促媒体は全件（少ない）。⚠️ 画面は届いた行を今までどおり絞り直す（店舗・課・エリアも画面で絞る）。
 * ⚠️ 予備は POST の customer（全件）。② に届かないとき画面が切り替える。
 */
export const runCustomerPeriod = async (category: CustomerCategory, body: Record<string, unknown>): Promise<CustomerResult> => {
  const result = await runCustomer(category);
  const data = result.body as { shop: DynamicRow[]; section: DynamicRow[]; customer: DynamicRow[]; medium: DynamicRow[]; budget: DynamicRow[] };
  const startMonth = monthParam(body.startMonth);
  const endMonth = monthParam(body.endMonth);
  const period = periodOf(startMonth, endMonth);
  return {
    httpStatus: 200,
    body: {
      status: 'ok',
      startMonth,
      endMonth,
      shop: data.shop,
      section: data.section,
      customer: filterByRegister(data.customer, period),
      medium: data.medium,
      budget: filterByBudgetPeriod(data.budget, period),
    },
  };
};
