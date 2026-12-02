/**
 * 期間（開始月〜終了月）で行を絞る（v2.2.326。販促媒体別 customer_period・店舗別 shop_period）。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ 画面（CustomerOrder / CustomerKaeru / ShopOrder / ShopKaeru の filteredCustomers・filteredBudgets）と同じ式にする。
 *   画面は届いた行をもう一度同じ式で絞るので、② で落とした行は画面でも必ず落ちる行だけになる（数が変わらない）。
 *   - 開始：new Date(`${開始月}/01`)、終了：new Date(年, 月, 0)（その月の末日の 0時）
 *   - 顧客の反響日：ハイフンをスラッシュにしてから new Date（utils/toLocalDate.ts と同じ。端末の 0時として読む）
 *   - 販促費の budget_period：画面は new Date(そのまま)。⚠️ 値はスラッシュの形だけ（2026-12-02 確認）なので端末の 0時
 *   ⚠️ どれも「その場所の時間帯の 0時」どうしで比べるので、② の時間帯（UTC）と画面（日本）で結果は変わらない。
 * ⚠️ 開始月・終了月が空なら、その側は絞らない（「指定なし」）。⚠️ 形が違う値（YYYY/MM 以外）も空として扱う。
 * ─────────────────────────────────────────────
 */

/** 'YYYY/MM' だけを通す（それ以外は ''） */
export const monthParam = (value: unknown): string =>
  typeof value === 'string' && /^\d{4}\/(0[1-9]|1[0-2])$/.test(value) ? value : '';

export interface Period {
  start?: Date;
  end?: Date;
}

export const periodOf = (startMonth: string, endMonth: string): Period => {
  const period: Period = {};
  if (startMonth !== '') period.start = new Date(`${startMonth}/01`);
  if (endMonth !== '') {
    const [year, month] = endMonth.split('/').map(Number);
    period.end = new Date(year, month, 0);
  }
  return period;
};

/** 日付が期間に入るか（⚠️ 読めない日付は、どちらかの端を指定していれば外れる。画面と同じ） */
export const inPeriod = (date: Date, period: Period): boolean =>
  (!period.start || date >= period.start) && (!period.end || date <= period.end);

/** 顧客の反響日（register）で絞る。⚠️ utils/toLocalDate.ts と同じ読み方 */
export const filterByRegister = <T extends Record<string, unknown>>(rows: T[], period: Period): T[] =>
  !period.start && !period.end
    ? rows
    : rows.filter((row) => inPeriod(new Date(String(row.register ?? '').replace(/-/g, '/')), period));

/** 販促費の budget_period で絞る。⚠️ 画面と同じく new Date(そのまま) */
export const filterByBudgetPeriod = <T extends Record<string, unknown>>(rows: T[], period: Period): T[] =>
  !period.start && !period.end
    ? rows
    : rows.filter((row) => inPeriod(new Date(String(row.budget_period ?? '')), period));
