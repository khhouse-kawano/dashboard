import { createHash } from 'node:crypto';
import type { Method } from './maskRules';

/**
 * 分析DB に写すときの値の変え方（v2.2.370）。maskRules.ts の Method ごと。
 * ⚠️ 読めない値は元の値を返さず NULL にする（個人情報を素通りさせないため）。
 */

/** 電話番号に見える値（数字・ハイフン・空白・括弧・+ だけ） */
const PHONE_LIKE = /^[\d\s\-+()（）－ー]+$/;

/** 代理キー：NFKC・前後の空白を除いて小文字に（電話は数字だけ）してから、ソルト付きの SHA-256 */
export const pseudonymize = (value: unknown, salt: string): string | null => {
  if (value === null || value === undefined) return null;
  let s = String(value).normalize('NFKC').trim().toLowerCase();
  if (s === '') return null;
  if (PHONE_LIKE.test(s)) s = s.replace(/\D/g, '');
  if (s === '') return null;
  return createHash('sha256').update(`${salt}\u0000${s}`).digest('hex');
};

/** ⚠️ 数字・記号は入れない（番地を市区町村と読み違えない） */
const PREF_RE = /^(北海道|東京都|京都府|大阪府|[^\d\-－ー・,、]{2,3}?県)/;
/** 郡＋町村 ／ 市（政令市は区まで）／ 東京の区・町村 */
const CITY_RE = /^([^\d\-－ー・,、]{1,5}?郡[^\d\-－ー・,、]{1,5}?[町村]|[^\d\-－ー・,、]{1,6}?市(?:[^\d\-－ー・,、]{1,4}?区)?|[^\d\-－ー・,、]{1,5}?[区町村])/;

/** 住所 → 「都道府県＋市区町村」。どちらも読めなければ NULL */
export const toArea = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  let s = String(value).normalize('NFKC').replace(/\s+/g, '');
  if (s === '') return null;
  const pref = PREF_RE.exec(s)?.[1] ?? '';
  s = s.slice(pref.length);
  const city = CITY_RE.exec(s)?.[1] ?? '';
  const area = pref + city;
  return area === '' ? null : area.slice(0, 100);
};

/** URL の ? と # より後ろを捨てる */
export const toUrlPath = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const s = String(value).split(/[?#]/)[0];
  return s === '' ? null : s.slice(0, 2048);
};

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const MOBILE_RE = /(?<!\d)0[789]0-?\d{4}-?\d{4}(?!\d)/g;
const LANDLINE_RE = /(?<!\d)0\d{1,4}-\d{1,4}-\d{4}(?!\d)/g;

/** 文字の中のメールアドレス・電話番号を伏せる（全角は半角にしてから探す。見つからなければ元の値のまま） */
export const scrubText = (value: unknown): unknown => {
  if (typeof value !== 'string' || value === '') return value;
  const normalized = value.normalize('NFKC');
  const replaced = normalized.replace(EMAIL_RE, '[メール]').replace(MOBILE_RE, '[電話]').replace(LANDLINE_RE, '[電話]');
  return replaced === normalized ? value : replaced;
};

/** 1つの値を扱いどおりに変える（drop は呼ばない） */
export const transformValue = (method: Exclude<Method, 'drop'>, value: unknown, salt: string): unknown => {
  switch (method) {
    case 'keep': return value;
    case 'pseudo': return pseudonymize(value, salt);
    case 'area': return toArea(value);
    case 'urlpath': return toUrlPath(value);
    case 'scrub': return scrubText(value);
  }
};
