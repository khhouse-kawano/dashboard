import type { Row } from './kpi';

/**
 * チームサマリーの顧客ペルソナ（v2.2.332）。年代・総予算・年収・重視項目の区切り方。
 *
 * ─────────────────────────────────────────────
 * 年代   … 反響時の年齢。生年月日があれば反響日の時点の年齢、無ければ current_age に current_age_date から反響日までの年数を足す
 *          （顧客情報の「反響時」と同じ。frontend/src/utils/informationUtils.ts の ageLabel）。〜19・20〜24・25〜29…（5歳ずつ）・65〜
 * 総予算 … budget（万円）。〜1,499万・1,500〜1,999万…（500万ずつ）・6,000万〜。⚠️「0万円」は未入力（16,000件ほどある）
 * 年収   … customer_contacts_annual_income（万円）。〜299万・300〜399万…（100万ずつ）・1,000万〜
 * 重視項目 … customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN の値そのまま（価格・性能・デザイン・アフターサービスなど）
 * ⚠️ 金額は「3,000万円」「4000」「4000万円」が混ざっている。数字だけを読み、10万を超える値は円とみなして万円に直す。
 * ⚠️ 区切りの名前（key）は画面の絞り込みにもそのまま使う（URL・② の引数）。
 * ─────────────────────────────────────────────
 */

export type PersonaKey = 'age' | 'budget' | 'income' | 'priority';
export const PERSONA_KEYS: PersonaKey[] = ['age', 'budget', 'income', 'priority'];
export const UNKNOWN = '未入力';

const ymd = (value: string | undefined): [number, number, number] | null => {
  const m = String(value ?? '').trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (!m) return null;
  const v: [number, number, number] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return v[0] >= 1900 && v[1] >= 1 && v[1] <= 12 && v[2] >= 1 && v[2] <= 31 ? v : null;
};
const fullYears = (from: [number, number, number], to: [number, number, number]): number => {
  const ahead = (to[0] - from[0]) * 10000 + (to[1] - from[1]) * 100 + (to[2] - from[2]) >= 0;
  const [a, b] = ahead ? [from, to] : [to, from];
  let y = b[0] - a[0];
  if (b[1] < a[1] || (b[1] === a[1] && b[2] < a[2])) y--;
  return ahead ? y : -y;
};

/** 反響時の年齢（分からなければ null） */
export const ageAtInquiry = (b: Row): number | null => {
  const at = ymd(b.register);
  const birth = ymd(b.birth);
  if (birth && at) {
    const age = fullYears(birth, at);
    if (age >= 0 && age < 130) return age;
  }
  const raw = String(b.current_age ?? '').trim();
  if (raw === '' || !Number.isFinite(Number(raw))) return null;
  const base = Number(raw);
  const since = ymd(b.current_age_date);
  const age = since && at ? base + fullYears(since, at) : base;
  return age >= 0 && age < 130 ? age : null;
};

/** 金額（万円）。読めない・0 は null */
export const manOf = (value: string | undefined): number | null => {
  const text = String(value ?? '').replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[,，\s]/g, '');
  const m = text.match(/(\d+(?:\.\d+)?)/);
  if (!m) return null;
  let n = Number(m[1]);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (text.includes('億')) n *= 10000;
  else if (n >= 100000) n /= 10000; // 円で入っている
  return n;
};

const band = (n: number | null, start: number, step: number, last: number, unit: string): string => {
  if (n === null) return UNKNOWN;
  if (n < start) return `〜${(start - 1).toLocaleString()}${unit}`;
  if (n >= last) return `${last.toLocaleString()}${unit}〜`;
  const lo = start + Math.floor((n - start) / step) * step;
  return `${lo.toLocaleString()}〜${(lo + step - 1).toLocaleString()}${unit}`;
};

/** 区切りの並び（表・グラフの行の順。⚠️ 未入力は最後） */
const bandsOf = (start: number, step: number, last: number, unit: string): string[] => {
  const out = [`〜${(start - 1).toLocaleString()}${unit}`];
  for (let lo = start; lo < last; lo += step) out.push(`${lo.toLocaleString()}〜${(lo + step - 1).toLocaleString()}${unit}`);
  out.push(`${last.toLocaleString()}${unit}〜`, UNKNOWN);
  return out;
};

const AGE = { start: 20, step: 5, last: 65, unit: '歳' };
const BUDGET = { start: 1500, step: 500, last: 6000, unit: '万円' };
const INCOME = { start: 300, step: 100, last: 1000, unit: '万円' };

export const PERSONA_LABEL: Record<PersonaKey, string> = { age: '年代（反響時）', budget: '総予算', income: '年収', priority: '重視項目' };

/** その顧客の区切り */
export const personaOf = (key: PersonaKey, b: Row): string => {
  if (key === 'age') return band(ageAtInquiry(b), AGE.start, AGE.step, AGE.last, AGE.unit);
  if (key === 'budget') return band(manOf(b.budget), BUDGET.start, BUDGET.step, BUDGET.last, BUDGET.unit);
  if (key === 'income') return band(manOf(b.income), INCOME.start, INCOME.step, INCOME.last, INCOME.unit);
  const v = String(b.priority ?? '').trim();
  return v === '' ? UNKNOWN : v;
};

/** 区切りの並び（重視項目は件数の多い順で、② が決める） */
export const fixedBands = (key: PersonaKey): string[] | null => {
  if (key === 'age') return bandsOf(AGE.start, AGE.step, AGE.last, AGE.unit);
  if (key === 'budget') return bandsOf(BUDGET.start, BUDGET.step, BUDGET.last, BUDGET.unit);
  if (key === 'income') return bandsOf(INCOME.start, INCOME.step, INCOME.last, INCOME.unit);
  return null;
};
