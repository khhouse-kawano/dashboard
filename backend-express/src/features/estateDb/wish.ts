import type { SqlParam } from '../../db/pool';

/**
 * v2.2.376 顧客の希望（希望の学校区・建設予定地）に合う土地の条件（顧客の編集の「土地検索」。estate_list の wishElementary・wishJunior・wishPlace）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 学校区と建設予定地の **どちらか** に合う販売中の土地を出す（OR）。並びは「両方に合う」を先にする（scoreSql）。
 * ⚠️ 学校区は名前の完全一致（物件の elementary_school・junior_high_school）。顧客の入力はそろえてから比べる（schoolName）：
 *   「〇〇市立」などの設置者・かっこ書き・空白を外し、「西小」→「西小学校」、「東中」→「東中学校」、学校の字が無ければ足す。
 *   ⚠️ 同じ名前の学校は市区町村ごとにあるので、建設予定地から市区町村が読めたら、学校区の一致はその市区町村の物件だけにする。
 * ⚠️ 建設予定地は「、」「,」「・」「/」で区切り、1つずつ所在地（空白を除いた address_raw）に含むかを見る（placePart）：
 *   都道府県名と、最初の数字から後ろ（番地など）を外す（例「熊本県八代市岡町小路５７３」→「八代市岡町小路」）。2文字未満は使わない。
 *   ⚠️ 都道府県だけの指定（「鹿児島県」）はその県の物件（pref）にする。
 * ⚠️ 値は 1つ 60 文字・学校区は種類ごとに 3 つ・建設予定地は 6 つまで（それより後ろは使わない）。
 * ─────────────────────────────────────────────
 */

const MAX_SCHOOLS = 3;
const MAX_PLACES = 6;
const PREF_RE = /^(北海道|東京都|京都府|大阪府|.{2,3}県)/;

/** ⚠️ 空白では区切らない（「鹿児島県 鹿児島市」を県まるごとにしないため） */
const list = (v: unknown, max: number): string[] => (typeof v === 'string' ? v : '')
  .split(/[,、，・/／]+/).map((s) => s.trim().slice(0, 60)).filter((s) => s !== '').slice(0, max);

/** 顧客が入れた学校名を、物件の学校区の名前の形にそろえる。'' は使わない */
export const schoolName = (raw: string, kind: 'elementary' | 'junior'): string => {
  const s = raw.normalize('NFKC').replace(/[(（][^)）]*[)）]/g, '').replace(/\s+/g, '').replace(/^.*?[都道府県市区町村]立/, '');
  if (s === '') return '';
  if (s.endsWith('学校')) return s;
  if (kind === 'elementary') return s.endsWith('小') ? `${s}学校` : `${s}小学校`;
  return s.endsWith('中') ? `${s}学校` : `${s}中学校`;
};

/** 建設予定地の1つを、所在地に含むかを見る形にする。都道府県だけなら pref に入れる */
export const placePart = (raw: string): { text: string; pref: string } => {
  const s = raw.normalize('NFKC').replace(/\s+/g, '');
  const pref = s.match(PREF_RE)?.[1] ?? '';
  const text = s.slice(pref.length).replace(/[0-9].*$/, '').replace(/[-ー－の丁目番地号]+$/, '');
  return text.length >= 2 ? { text, pref: '' } : { text: '', pref: text === '' ? pref : '' };
};

/** 建設予定地の中の市区町村（「八代市岡町」→「八代市」、「菊池郡大津町」→「菊池郡大津町」） */
const cityOf = (text: string): string => text.match(/^(.+?郡.+?[町村]|.+?市)/)?.[1] ?? '';

const like = (s: string): string => `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export type WishMatch = { cond: string; params: SqlParam[]; scoreSql: string; scoreParams: SqlParam[] };

/** 希望の条件。どれも無ければ null。a は表の別名 */
export const wishMatch = (p: Record<string, unknown>, a: string): WishMatch | null => {
  const elementary = [...new Set(list(p.wishElementary, MAX_SCHOOLS).map((s) => schoolName(s, 'elementary')).filter((s) => s !== ''))];
  const junior = [...new Set(list(p.wishJunior, MAX_SCHOOLS).map((s) => schoolName(s, 'junior')).filter((s) => s !== ''))];
  const parts = list(p.wishPlace, MAX_PLACES).map(placePart);
  const texts = [...new Set(parts.map((x) => x.text).filter((s) => s !== ''))];
  const prefs = [...new Set(parts.map((x) => x.pref).filter((s) => s !== ''))];
  if (elementary.length + junior.length + texts.length + prefs.length === 0) return null;

  const addr = `REPLACE(${a}.address_raw, ' ', '')`;
  // 学校区（市区町村が読めたらその中だけ）
  const schoolConds: string[] = [];
  const schoolParams: SqlParam[] = [];
  if (elementary.length > 0) { schoolConds.push(`${a}.elementary_school IN (${elementary.map(() => '?').join(', ')})`); schoolParams.push(...elementary); }
  if (junior.length > 0) { schoolConds.push(`${a}.junior_high_school IN (${junior.map(() => '?').join(', ')})`); schoolParams.push(...junior); }
  let school = schoolConds.length > 0 ? `(${schoolConds.join(' OR ')})` : '';
  const cities = [...new Set(texts.map(cityOf).filter((s) => s !== ''))];
  if (school && cities.length > 0) {
    school = `(${school} AND (${cities.map(() => `${addr} LIKE ?`).join(' OR ')}))`;
    schoolParams.push(...cities.map(like));
  }
  // 建設予定地
  const placeConds = [...texts.map(() => `${addr} LIKE ?`), ...prefs.map(() => `${a}.pref = ?`)];
  const placeParams: SqlParam[] = [...texts.map(like), ...prefs];
  const place = placeConds.length > 0 ? `(${placeConds.join(' OR ')})` : '';

  const both = [school, place].filter((s) => s !== '');
  return {
    cond: `(${both.join(' OR ')})`,
    params: [...(school ? schoolParams : []), ...(place ? placeParams : [])],
    scoreSql: both.map((s) => `(CASE WHEN ${s} THEN 1 ELSE 0 END)`).join(' + '),
    scoreParams: [...(school ? schoolParams : []), ...(place ? placeParams : [])],
  };
};
