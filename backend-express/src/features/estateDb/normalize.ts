/**
 * v2.2.363 土地情報DB：サイトの表記を共通の値に直す（価格・面積・率・住所・種別）。
 *
 * 拡張機能はサイトの表記をそのまま送り、数値にするのは ② だけにする。
 * こうしておくと、直し方を変えるときに拡張機能を配り直さなくて済む。
 */

const TSUBO_M2 = 3.305785;

/** 全角の数字・記号を半角に、桁区切りを除く（v2.2.366 名寄せの番地でも使う） */
export const toHalf = (s: string): string =>
  s.replace(/[０-９．，％～－]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/,/g, '');

const RANGE_SEP = /[~〜～]/;
const round = (n: number, digits: number): number => Math.round(n * 10 ** digits) / 10 ** digits;

export interface Range {
  min: number | null;
  max: number | null;
}
const EMPTY: Range = { min: null, max: null };
const rangeOf = (values: number[]): Range =>
  values.length === 0 ? EMPTY : { min: Math.min(...values), max: Math.max(...values) };

/**
 * 価格（万円）。`1,820万円`・`1億2,000万円`・`1億円`・`750万円～1,200万円`・`750～1,200万円`。
 * `価格未定` など数字の無いものは null。
 */
export const parsePrice = (text: string): Range => {
  const values: number[] = [];
  for (const piece of toHalf(text).split(RANGE_SEP)) {
    const start = piece.search(/\d/);
    if (start < 0) continue;
    const part = piece.slice(start);
    const m = part.match(/(?:(\d+(?:\.\d+)?)\s*億)?\s*(?:(\d+(?:\.\d+)?)\s*万?)?/);
    if (!m || (m[1] === undefined && m[2] === undefined)) continue;
    values.push(round(Number(m[1] ?? 0) * 10000 + Number(m[2] ?? 0), 1));
  }
  return rangeOf(values.filter((v) => v > 0));
};

/**
 * 土地面積（m²）。`214.8m² (64.97坪)`・`246.95m2（74.70坪）（登記）`・`100.5㎡～200.3㎡`。
 * m² が無く坪だけのときは坪を m² に直す。
 */
export const parseLandArea = (text: string): Range => {
  const s = toHalf(text);
  const m2 = [...s.matchAll(/(\d+(?:\.\d+)?)\s*(?:m²|m2|㎡|平米|m\b)/g)].map((m) => Number(m[1]));
  if (m2.length > 0) return rangeOf(m2.map((v) => round(v, 2)));
  const tsubo = [...s.matchAll(/(\d+(?:\.\d+)?)\s*坪/g)].map((m) => round(Number(m[1]) * TSUBO_M2, 2));
  return rangeOf(tsubo);
};

/** 坪単価（万円）。`4.40万円`・`坪単価 12.5万円／坪` */
export const parseTsuboPrice = (text: string): number | null => {
  const m = toHalf(text).match(/(\d+(?:\.\d+)?)\s*万/);
  return m ? round(Number(m[1]), 2) : null;
};

/** 文字列の中の数字をすべて（`60％・200％` → [60, 200]） */
const numbersIn = (text: string): number[] =>
  (toHalf(text).match(/\d+(?:\.\d+)?/g) ?? []).map(Number);

/**
 * 建ぺい率・容積率（%）。`60％・200％`・`50%/80%`・`-/-` を1つの欄で受けても、2つの欄に分けて受けてもよい。
 */
export const parseRatios = (coverageText: string, floorAreaText: string): { coverage: number | null; floor: number | null } => {
  if (floorAreaText.trim() === '') {
    const [coverage, floor] = numbersIn(coverageText);
    return { coverage: coverage ?? null, floor: floor ?? null };
  }
  return { coverage: numbersIn(coverageText)[0] ?? null, floor: numbersIn(floorAreaText)[0] ?? null };
};

/** 一覧の URL に出る都道府県のローマ字（アットホーム・SUUMO・HOME'S で共通） */
const PREF_ROMAN: Record<string, string> = {
  hokkaido: '北海道', aomori: '青森県', iwate: '岩手県', miyagi: '宮城県', akita: '秋田県', yamagata: '山形県', fukushima: '福島県',
  ibaraki: '茨城県', tochigi: '栃木県', gunma: '群馬県', saitama: '埼玉県', chiba: '千葉県', tokyo: '東京都', kanagawa: '神奈川県',
  niigata: '新潟県', toyama: '富山県', ishikawa: '石川県', fukui: '福井県', yamanashi: '山梨県', nagano: '長野県', gifu: '岐阜県',
  shizuoka: '静岡県', aichi: '愛知県', mie: '三重県', shiga: '滋賀県', kyoto: '京都府', osaka: '大阪府', hyogo: '兵庫県',
  nara: '奈良県', wakayama: '和歌山県', tottori: '鳥取県', shimane: '島根県', okayama: '岡山県', hiroshima: '広島県',
  yamaguchi: '山口県', tokushima: '徳島県', kagawa: '香川県', ehime: '愛媛県', kochi: '高知県', fukuoka: '福岡県', saga: '佐賀県',
  nagasaki: '長崎県', kumamoto: '熊本県', oita: '大分県', miyazaki: '宮崎県', kagoshima: '鹿児島県', okinawa: '沖縄県',
};

/** 一覧ページの URL のパスから都道府県を推す（`/tochi/kagoshima/...`）。分からなければ空 */
export const prefFromPageUrl = (pageUrl: string): string => {
  let path = '';
  try {
    path = new URL(pageUrl).pathname;
  } catch {
    return '';
  }
  for (const seg of path.split('/')) {
    const pref = PREF_ROMAN[seg.toLowerCase()];
    if (pref !== undefined) return pref;
  }
  return '';
};

export interface Address {
  pref: string;
  city: string;
  town: string;
}

/**
 * 住所を都道府県・市区町村・町名に分ける。都道府県が書かれていないとき（アットホームの一覧）は prefHint を使う。
 * 市区町村：`〇〇市`（政令市は `〇〇市〇〇区`）・`〇〇郡〇〇町`・`〇〇区`・`〇〇町`・`〇〇村`。
 * 町名：丁目・番地・かっこ書きの前まで（`城山一丁目` → `城山`）。
 */
export const splitAddress = (raw: string, prefHint: string): Address => {
  let s = raw.replace(/\s+/g, '');
  const pm = s.match(/^(東京都|北海道|京都府|大阪府|.{2,3}?県)/);
  const pref = pm ? pm[1] : prefHint;
  if (pm) s = s.slice(pref.length);
  // ⚠️ 郡は「市」より前にあるときだけ（鹿児島市郡元町の「郡」で切らない）。政令市の区は短い名前だけ（町名の中の「地区」で切らない）。
  //   四日市市・廿日市市は名前に「市」が入るので先に見る
  const cm =
    s.match(/^(四日市市|廿日市市)/) ??
    s.match(/^([^市]+?郡.+?[町村])/) ??
    s.match(/^(.+?市(?:[^\d０-９(（町村]{1,4}?区)?)/) ??
    s.match(/^(.+?[区町村])/);
  const city = cm ? cm[1] : '';
  const rest = s.slice(city.length);
  const town = rest
    .split(/[\d０-９(（\-－]/)[0]
    .replace(/[一二三四五六七八九十]+丁目.*$/, '')
    .replace(/丁目.*$/, '');
  return { pref, city, town };
};

export type PropertyType = 'land' | 'conditional' | 'subdivision' | 'other';

/** 共通の区分。サイトの表記（`建築条件付き土地`・`土地`・`分譲` など）から決める */
export const classifyPropertyType = (text: string): PropertyType => {
  if (/建築条件付/.test(text)) return 'conditional';
  if (/分譲/.test(text)) return 'subdivision';
  if (/土地|売地|宅地/.test(text)) return 'land';
  return 'other';
};

/** 計測用のパラメータ（? 以降）と # 以降を除く */
export const stripQuery = (url: string): string => url.split(/[?#]/)[0];
