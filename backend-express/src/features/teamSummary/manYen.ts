/**
 * 金額（万円）の読み方（v2.2.334）。⚠️ 幅のある回答は中央値で読む。
 *
 * ─────────────────────────────────────────────
 * ポータル（タウンライフ・SUUMO・HOME'S）と事前アンケートは、予算・年収を「～」で幅を持たせて答えさせる。
 * 顧客DB（budget・customer_contacts_annual_income）と反響（inquiry_customer.budget・annual_income）には回答のまま入る。
 *   「2500～3000万円」「2000万円～2500万円未満」 … 中央値（2750・2250）
 *   「～2500万円」「2000万円未満」「1500万円以下」 … 上限の値（2500・2000・1500。v2.2.334 の指示）
 *   「4000万円以上」「5000万円～」「2500万円くらい」 … その値（4000・5000・2500）
 *   「1億円以上」 … 10000
 *   「3,000万円」「4000」「30000000」 … 3000・4000・3000（10万以上の数は円とみなして万円に直す。⚠️ v2.2.332 の manOf と同じ）
 *   「未定」・数字の無い値・0 … null（未入力）
 * ⚠️ 使っているところ：チームサマリーのペルソナ（persona.ts）・資金計画書への転記（fundingPlan/mapping.ts）・競合分析の予算の区切り（analysis/competitor.ts）
 * ⚠️ ① の PHP（portal/portal_money.php）と、一度だけ流す SQL（2026-12-02_inquiry_budget_income_backfill.sql）は「数字を含む値だけを入れる」だけで、中央値にはしない
 * ─────────────────────────────────────────────
 */

/** 全角の数字・小数点を半角に */
const toHalf = (s: string): string => s.replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));

/** 値に含まれる数（万円。「億」が付いた数は ×10000） */
export const amountsOf = (value: unknown): number[] => {
  const text = toHalf(String(value ?? '')).replace(/[,，\s]/g, '');
  return [...text.matchAll(/(\d+(?:\.\d+)?)(億)?/g)]
    .map((m) => {
      const n = Number(m[1]);
      if (m[2]) return n * 10000;
      return n >= 100000 ? n / 10000 : n; // 円で入っている
    })
    .filter((n) => Number.isFinite(n));
};

/** 金額（万円）。幅のある値は中央値。読めない・0 は null */
export const manYenOf = (value: unknown): number | null => {
  const nums = amountsOf(value);
  if (nums.length === 0) return null;
  const n = nums.length >= 2 ? (nums[0] + nums[1]) / 2 : nums[0];
  return n > 0 ? n : null;
};

/**
 * 反響・顧客DB に入れる予算・年収の値（回答のまま）。入れない値は null。
 * ⚠️ ① の portal/portal_money.php の portalManYenText と同じ条件：1〜9 の数字があり、「万」「円」「億」のどれかを含む
 *   （「未定」・「0万円」・列ずれで入った住所や展示場名は入れない）
 */
export const manYenTextOf = (value: unknown): string | null => {
  const text = toHalf(String(value ?? '')).trim();
  if (!/[1-9]/.test(text) || !/[万円億]/.test(text)) return null;
  return text.slice(0, 100);
};

/** 幅のある値か（数が2つ以上。例「2500～3000万円」） */
export const isManYenRange = (value: unknown): boolean => amountsOf(value).length >= 2;
