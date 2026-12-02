/**
 * v2.2.331 顧客の年齢（current_age・current_age_date）の共通の部品。
 *
 * ─────────────────────────────────────────────
 * current_age      … 現在の年齢（歳）。⚠️ current_age_date の時点の値
 * current_age_date … current_age がその年齢だった日（DATE。'YYYY-MM-DD'）
 *   フォーム・pgcloud・通知メールの年齢は「反響したときの年齢」なので、current_age_date は反響した日にする。
 *   画面（frontend/src/utils/informationUtils.ts の ageLabel）は、生年月日が無ければ current_age に経過年数を足して出す。
 * 列は master_data・master_data_kaeru・master_data_resale・inquiry_customer（backend/scripts/sql/2026-12-02_customer_current_age.sql）
 * ─────────────────────────────────────────────
 */

/** 年齢の入力（'34'・'34歳'・'３４'）→ 数。⚠️ 0〜129 の整数でなければ null（「30代」のような幅のある値も null） */
export const parseAge = (value: unknown): number | null => {
  const text = String(value ?? '')
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/\s/g, '');
  const m = text.match(/^(\d{1,3})歳?$/);
  if (!m) return null;
  const age = Number(m[1]);
  return age >= 0 && age < 130 ? age : null;
};

/** 日付（'YYYY/MM/DD'・'YYYY-MM-DD'。後ろに時刻があってもよい）→ 'YYYY-MM-DD'。読めなければ null */
export const toDateKey = (value: unknown): string | null => {
  const m = String(value ?? '').trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};

/** メールアドレスを突き合わせる形（空白（半角・全角）を除く・小文字）。空なら '' */
export const mailKey = (value: unknown): string => String(value ?? '').replace(/[\s　]/g, '').toLowerCase();
