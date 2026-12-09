/**
 * v2.2.366 土地情報DB 段階4：名寄せ（同じ土地が複数のサイトに出ているのを1つにまとめる）。
 *
 * ─────────────────────────────────────────────
 * まとめる条件（2物件ずつ比べ、つながったものを1つの土地にする）
 *   - サイトが違う（⚠️ 同じサイトの物件どうしは直接まとめない。町名止まりの別の区画を誤ってまとめないため）
 *   - 都道府県・市区町村・町名が同じ（町名が空の物件はまとめない）
 *   - 土地面積の下限の差が ±1%（最低 0.5m²）以内
 *   - 両方に番地があれば番地が同じ（lotKey）。片方でも番地が無ければ、価格の下限の差が ±3% 以内
 * 書くのは estate_listing.property_group_id（まとめた中でいちばん小さい id）。1件だけの物件・終了した物件は NULL。
 * ⚠️ 取り込みのあと（その町だけ。import.ts）と、1時間ごとの全体（maintenance.ts）で付け直す。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { execute, query, type SqlParam } from '../../db/pool';
import { toHalf } from './normalize';

/** 土地面積の近さ（割合・最低の差 m²） */
const AREA_RATIO = 0.01;
const AREA_MIN_DIFF = 0.5;
/** 番地で比べられないときの価格の近さ（割合） */
const PRICE_RATIO = 0.03;
/** 付け直しの UPDATE を1回にまとめる件数 */
const UPDATE_CHUNK = 500;

const KANJI_DIGIT: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
/** 漢数字（一〜九十九）を数に（七 → 7・十二 → 12・二十 → 20） */
const kanjiToNumber = (s: string): number => {
  const [tens, ones = ''] = s.includes('十') ? s.split('十') : ['', s];
  const t = s.includes('十') ? (tens === '' ? 1 : KANJI_DIGIT[tens] ?? 0) : 0;
  return t * 10 + (ones === '' ? 0 : KANJI_DIGIT[ones] ?? 0);
};

/**
 * 番地の鍵：所在地の町名より後ろの数字を「-」でつないだもの（`紫原７丁目4番7、他` → `7-4-7`、`紫原７-4番7` → `7-4-7`）。
 * ⚠️ かっこ書き（区画整理の名前など）と「、他」より後ろは見ない。番地が無い（町名止まり）・町名が見つからないときは空。
 */
export const lotKey = (addressRaw: string, town: string): string => {
  if (town === '') return '';
  let s = toHalf(addressRaw.replace(/\s+/g, '')).replace(/[(（][^)）]*[)）]?/g, '');
  const at = s.indexOf(town);
  if (at < 0) return '';
  s = s.slice(at + town.length).split(/[、他]/)[0];
  s = s.replace(/([一二三四五六七八九十]+)丁目/g, (_, k: string) => `${kanjiToNumber(k)}-`);
  const nums = s.match(/\d+/g);
  return nums ? nums.map((n) => String(Number(n))).join('-') : '';
};

export interface GroupCandidate {
  id: number;
  site: string;
  price: number | null;
  m2: number | null;
  lot: string;
}

const near = (a: number, b: number, ratio: number, minDiff: number): boolean =>
  Math.abs(a - b) <= Math.max(minDiff, Math.max(a, b) * ratio);

/** 同じ町の2物件が同じ土地か（上の「まとめる条件」） */
export const sameLand = (a: GroupCandidate, b: GroupCandidate): boolean => {
  if (a.site === b.site || a.m2 === null || b.m2 === null) return false;
  if (!near(a.m2, b.m2, AREA_RATIO, AREA_MIN_DIFF)) return false;
  if (a.lot !== '' && b.lot !== '') return a.lot === b.lot;
  return a.price !== null && b.price !== null && near(a.price, b.price, PRICE_RATIO, 0);
};

/** 同じ町の物件をまとめ、id → まとめた中のいちばん小さい id（1件だけなら null） */
export const groupTown = (list: GroupCandidate[]): Map<number, number | null> => {
  const parent = new Map<number, number>(list.map((c) => [c.id, c.id]));
  const root = (id: number): number => {
    let r = id;
    while (parent.get(r) !== r) r = parent.get(r)!;
    parent.set(id, r);
    return r;
  };
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      if (!sameLand(list[i], list[j])) continue;
      const [a, b] = [root(list[i].id), root(list[j].id)];
      if (a !== b) parent.set(Math.max(a, b), Math.min(a, b));
    }
  }
  const size = new Map<number, number>();
  list.forEach((c) => size.set(root(c.id), (size.get(root(c.id)) ?? 0) + 1));
  return new Map(list.map((c) => [c.id, (size.get(root(c.id)) ?? 0) > 1 ? root(c.id) : null]));
};

export interface TownKey {
  pref: string;
  city: string;
  town: string;
}

interface GroupRow extends RowDataPacket {
  id: number;
  site: string;
  pref: string;
  city: string;
  town: string;
  address_raw: string;
  price_min: string | null;
  land_m2_min: string | null;
  status: string;
  property_group_id: number | null;
}

/** 読んだ物件をまとめ直し、変わった行だけ書く。書いた件数を返す */
const regroupRows = async (rows: GroupRow[]): Promise<number> => {
  const towns = new Map<string, GroupCandidate[]>();
  const want = new Map<number, number | null>();
  for (const r of rows) {
    if (r.town === '' || r.status === 'ended') {
      want.set(r.id, null);
      continue;
    }
    const key = `${r.pref}\t${r.city}\t${r.town}`;
    const list = towns.get(key) ?? [];
    list.push({
      id: r.id, site: r.site, lot: lotKey(r.address_raw, r.town),
      price: r.price_min === null ? null : Number(r.price_min), m2: r.land_m2_min === null ? null : Number(r.land_m2_min),
    });
    towns.set(key, list);
  }
  towns.forEach((list) => groupTown(list).forEach((g, id) => want.set(id, g)));

  // 書く値ごとに id をまとめて UPDATE（主キーで絞る）
  const byValue = new Map<number | null, number[]>();
  for (const r of rows) {
    const g = want.get(r.id) ?? null;
    if ((r.property_group_id ?? null) === g) continue;
    byValue.set(g, [...(byValue.get(g) ?? []), r.id]);
  }
  let written = 0;
  for (const [g, ids] of byValue) {
    for (let i = 0; i < ids.length; i += UPDATE_CHUNK) {
      const chunk = ids.slice(i, i + UPDATE_CHUNK);
      const result = await execute(
        `UPDATE estate_listing SET property_group_id = ? WHERE id IN (${chunk.map(() => '?').join(', ')})`,
        [g, ...chunk],
      );
      written += result.affectedRows;
    }
  }
  return written;
};

const SELECT_GROUP_ROWS =
  'SELECT id, site, pref, city, town, address_raw, price_min, land_m2_min, status, property_group_id FROM estate_listing';

/** 指定した町だけまとめ直す（取り込みのあと）。⚠️ 同じ町が何度あっても1回 */
export const regroupTowns = async (towns: TownKey[]): Promise<number> => {
  const unique = [...new Map(towns.filter((t) => t.town !== '').map((t) => [`${t.pref}\t${t.city}\t${t.town}`, t])).values()];
  if (unique.length === 0) return 0;
  const params: SqlParam[] = unique.flatMap((t) => [t.pref, t.city, t.town]);
  const rows = await query<GroupRow>(
    `${SELECT_GROUP_ROWS} WHERE ${unique.map(() => '(pref = ? AND city = ? AND town = ?)').join(' OR ')}`,
    params,
  );
  return regroupRows(rows);
};

/** 全体をまとめ直す（1時間ごと。maintenance.ts） */
export const regroupAll = async (): Promise<number> => regroupRows(await query<GroupRow>(SELECT_GROUP_ROWS));
