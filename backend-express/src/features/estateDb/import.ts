/**
 * v2.2.363 土地情報DB：拡張機能が送る一覧ページ1枚分の物件を取り込む（request: estate_import）。
 *
 * 1回の送信を1つのトランザクションで：層A（ポータル別の表）→ 層B（estate_listing）→ 変化があれば履歴 → 取り込みの記録。
 * site＋物件番号で INSERT／UPDATE するので、同じページを何度送っても行は増えない（履歴も変化が無ければ増えない）。
 */
import type { RowDataPacket } from 'mysql2/promise';
import { withTransaction, type Tx } from '../../db/pool';
import type { AuthenticatedStaff } from '../../types/staff';
import {
  parseLandArea, parsePrice, parseRatios, parseTsuboPrice, prefFromPageUrl, splitAddress, stripQuery,
} from './normalize';
import { importSchema, itemSchema, MAX_ITEMS, type EstateItem } from './schema';
import { regroupTowns, type TownKey } from './group';
import { SITE_ADAPTERS, type Site } from './sites';
import { logger } from '../../utils/logger';
import { finishCrawlIfComplete, listPageOf, type CrawlOutcome } from './crawl';

export interface EstateResult {
  httpStatus: number;
  body: unknown;
}
const fail = (httpStatus: number, message: string): EstateResult => ({ httpStatus, body: { status: 'error', message } });

const nowJst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');

/** 層B の1行のうち、取り込みで書く列（正規化した値） */
interface CommonRow {
  url: string;
  title: string;
  property_type_raw: string;
  property_type: string;
  price_text: string;
  price_min: number | null;
  price_max: number | null;
  land_area_text: string;
  land_m2_min: number | null;
  land_m2_max: number | null;
  tsubo_price: number | null;
  coverage_ratio: number | null;
  floor_area_ratio: number | null;
  address_raw: string;
  pref: string;
  city: string;
  town: string;
  access: string;
  use_district: string;
  building_condition: string;
  transaction_type: string;
  rights: string;
  current_status: string;
  company: string;
}
const COMMON_COLUMNS = [
  'url', 'title', 'property_type_raw', 'property_type', 'price_text', 'price_min', 'price_max', 'land_area_text', 'land_m2_min',
  'land_m2_max', 'tsubo_price', 'coverage_ratio', 'floor_area_ratio', 'address_raw', 'pref', 'city', 'town', 'access',
  'use_district', 'building_condition', 'transaction_type', 'rights', 'current_status', 'company',
] as const satisfies ReadonlyArray<keyof CommonRow>;

/**
 * 変化として履歴に残す列（URL・正規化で作った列は見ない。元の表記が変われば一緒に変わる）。
 * ⚠️ 価格（price_min）は値下げ・値上げとして別の行にする。
 */
const TRACKED = [
  'title', 'property_type_raw', 'price_text', 'land_area_text', 'tsubo_price', 'coverage_ratio', 'floor_area_ratio', 'address_raw',
  'access', 'use_district', 'building_condition', 'transaction_type', 'rights', 'current_status', 'company',
] as const satisfies ReadonlyArray<keyof CommonRow>;

const toCommon = (site: Site, item: EstateItem, prefHint: string): CommonRow => {
  const price = parsePrice(item.priceText);
  const land = parseLandArea(item.landAreaText);
  const ratios = parseRatios(item.coverageText, item.floorAreaText);
  const address = splitAddress(item.addressRaw, prefHint);
  return {
    url: item.url,
    title: item.title,
    property_type_raw: item.propertyType,
    property_type: SITE_ADAPTERS[site].propertyType(item),
    price_text: item.priceText,
    price_min: price.min,
    price_max: price.max,
    land_area_text: item.landAreaText,
    land_m2_min: land.min,
    land_m2_max: land.max,
    tsubo_price: parseTsuboPrice(item.tsuboPriceText),
    coverage_ratio: ratios.coverage,
    floor_area_ratio: ratios.floor,
    address_raw: item.addressRaw,
    pref: address.pref,
    city: address.city,
    town: address.town,
    access: item.access,
    use_district: item.useDistrict,
    building_condition: item.buildingCondition,
    transaction_type: item.transactionType,
    rights: item.rights,
    current_status: item.currentStatus,
    company: item.company,
  };
};

interface ExistingRow extends RowDataPacket {
  id: number;
  status: string;
  [column: string]: unknown;
}

/** DECIMAL は文字列で返るので、数値の列は数値にしてから比べる（1820.0 と 1820 を同じにする） */
const same = (a: unknown, b: unknown): boolean => {
  if (a === null || a === undefined || b === null || b === undefined) return (a ?? null) === (b ?? null);
  if (typeof b === 'number' || typeof a === 'number') return Number(a) === Number(b);
  return String(a) === String(b);
};
const numOrNull = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

export type ItemOutcome = 'new' | 'updated' | 'same';
export interface ItemResult {
  id: string;
  result: ItemOutcome;
  priceDown: boolean;
}

const countOf = (results: ItemResult[], outcome: ItemOutcome): number => results.filter((r) => r.result === outcome).length;

/** 履歴に1行。⚠️ staffId が null は ② の処理（v2.2.376〜 巡回で売却済みにしたとき。crawl.ts） */
export const insertHistory = async (
  tx: Tx, listingId: number, changeType: string, priceBefore: number | null, priceAfter: number | null,
  before: Record<string, unknown> | null, after: Record<string, unknown> | null, staffId: number | null, now: string,
): Promise<void> => {
  await tx.execute(
    `INSERT INTO estate_listing_history
       (listing_id, change_type, price_before, price_after, before_json, after_json, staff_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [listingId, changeType, priceBefore, priceAfter, before && JSON.stringify(before), after && JSON.stringify(after), staffId, now],
  );
};

/**
 * 層B に1件書き、変化を履歴に残す。
 * ⚠️ partial（HOME'S の PR 枠など項目の少ない表示）で既にある物件は、見た日時だけを更新する（項目の比べ・履歴はしない）。
 */
const upsertListing = async (
  tx: Tx, site: Site, siteListingId: string, row: CommonRow, staffId: number, now: string, partial: boolean, listKey: string,
): Promise<ItemResult> => {
  const [existing] = await tx.query<ExistingRow>(
    `SELECT id, status, ${TRACKED.join(', ')}, price_min, pref, city, town, geo_source FROM estate_listing WHERE site = ? AND site_listing_id = ? FOR UPDATE`,
    [site, siteListingId],
  );
  const values = COMMON_COLUMNS.map((c) => row[c]);

  if (existing === undefined) {
    const result = await tx.execute(
      `INSERT INTO estate_listing (site, site_listing_id, ${COMMON_COLUMNS.join(', ')}, status, first_seen_at, last_seen_at, last_seen_staff_id, last_list_key, updated_at)
       VALUES (?, ?, ${COMMON_COLUMNS.map(() => '?').join(', ')}, 'active', ?, ?, ?, ?, ?)`,
      [site, siteListingId, ...values, now, now, staffId, listKey, now],
    );
    await insertHistory(tx, result.insertId, 'new', null, row.price_min, null, null, staffId, now);
    return { id: siteListingId, result: 'new', priceDown: false };
  }
  // ⚠️ v2.2.376 売却済みの物件は partial でも販売中に戻す（一覧に出てきたので）。項目の比べはしない
  if (partial && existing.status === 'active') {
    await tx.execute('UPDATE estate_listing SET last_seen_at = ?, last_seen_staff_id = ?, last_list_key = ? WHERE id = ?', [now, staffId, listKey, existing.id]);
    return { id: siteListingId, result: 'same', priceDown: false };
  }
  if (partial) {
    await insertHistory(tx, existing.id, 'relisted', null, null, { status: existing.status }, { status: 'active' }, staffId, now);
    await tx.execute(
      "UPDATE estate_listing SET status = 'active', ended_at = NULL, last_seen_at = ?, last_seen_staff_id = ?, last_list_key = ?, updated_at = ? WHERE id = ?",
      [now, staffId, listKey, now, existing.id],
    );
    return { id: siteListingId, result: 'updated', priceDown: false };
  }

  const beforePrice = numOrNull(existing.price_min);
  const priceMoved = beforePrice !== null && row.price_min !== null && beforePrice !== row.price_min;
  const changed = TRACKED.filter((c) => !same(existing[c], row[c]) && !(priceMoved && c === 'price_text'));
  const relisted = existing.status !== 'active';

  if (relisted) await insertHistory(tx, existing.id, 'relisted', null, row.price_min, { status: existing.status }, { status: 'active' }, staffId, now);
  if (priceMoved) {
    await insertHistory(
      tx, existing.id, row.price_min! < beforePrice ? 'price_down' : 'price_up', beforePrice, row.price_min,
      { price_text: existing.price_text }, { price_text: row.price_text }, staffId, now,
    );
  }
  if (changed.length > 0) {
    await insertHistory(
      tx, existing.id, 'changed', null, null,
      Object.fromEntries(changed.map((c) => [c, existing[c]])), Object.fromEntries(changed.map((c) => [c, row[c]])), staffId, now,
    );
  }

  const isUpdated = relisted || priceMoved || changed.length > 0;
  // v2.2.365 住所（町名まで）が変わったら、住所から付けた経緯度は付け直す（geocode.ts が拾う）
  // v2.2.374 丁目・番地から付けた経緯度（detail）は、所在地の表記が変わったら付け直す。学校区も消して付け直す（schoolDistrict/assign.ts）
  const moved =
    (existing.geo_source === 'address' && (['pref', 'city', 'town'] as const).some((c) => existing[c] !== row[c])) ||
    (existing.geo_source === 'detail' && existing.address_raw !== row.address_raw);
  await tx.execute(
    `UPDATE estate_listing SET ${COMMON_COLUMNS.map((c) => `${c} = ?`).join(', ')},
       status = 'active', ended_at = NULL, last_seen_at = ?, last_seen_staff_id = ?, last_list_key = ?${isUpdated ? ', updated_at = ?' : ''}
       ${moved ? ", lat = NULL, lng = NULL, geo_source = 'none', elementary_school = '', elementary_school_key = '', junior_high_school = '', junior_high_school_key = '', school_near_boundary = 0, school_checked_at = NULL" : ''}
     WHERE id = ?`,
    [...values, now, staffId, listKey, ...(isUpdated ? [now] : []), existing.id],
  );
  return {
    id: siteListingId,
    result: isUpdated ? 'updated' : 'same',
    priceDown: priceMoved && row.price_min! < beforePrice,
  };
};

export const runEstateImport = async (staff: AuthenticatedStaff, body: unknown): Promise<EstateResult> => {
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? '入力が正しくありません。');
  const { site, pageUrl, extVersion, parserVersion } = parsed.data;
  const lastPage = parsed.data.lastPage ?? null;
  // v2.2.376 一覧（ページ番号・件数の指定を除いた URL）とページ番号。⚠️ ページ番号は拡張機能に頼らず URL から
  const { listKey, page } = listPageOf(pageUrl);

  let rawItems: unknown;
  try {
    rawItems = JSON.parse(parsed.data.items);
  } catch {
    return fail(400, 'items が JSON の文字列ではありません。');
  }
  if (!Array.isArray(rawItems)) return fail(400, 'items は配列にしてください。');
  if (rawItems.length > MAX_ITEMS) return fail(400, `1回に送れるのは ${MAX_ITEMS} 件までです。`);

  // 形の合わない物件は飛ばす（数だけ返す）。同じ物件番号が2回あれば後のものを使う
  const items = new Map<string, EstateItem>();
  let skipped = 0;
  for (const raw of rawItems) {
    const item = itemSchema.safeParse(raw);
    if (item.success) items.set(item.data.siteListingId, item.data);
    else skipped += 1;
  }

  const prefHint = prefFromPageUrl(pageUrl);
  const now = nowJst();
  const adapter = SITE_ADAPTERS[site];
  const towns: TownKey[] = [];
  const results = await withTransaction(async (tx) => {
    const out: ItemResult[] = [];
    for (const raw of items.values()) {
      const item = { ...raw, url: stripQuery(raw.url) };
      await adapter.upsertSiteRow(tx, item, staff.id, now);
      const partial = adapter.isPartial?.(item) ?? false;
      const row = toCommon(site, item, prefHint);
      towns.push({ pref: row.pref, city: row.city, town: row.town });
      out.push(await upsertListing(tx, site, item.siteListingId, row, staff.id, now, partial, listKey));
    }
    await tx.execute(
      `INSERT INTO estate_import_log
         (staff_id, site, page_url, list_key, page_no, last_page, item_count, new_count, updated_count, ext_version, parser_version, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [staff.id, site, pageUrl, listKey, page, lastPage, out.length, countOf(out, 'new'), countOf(out, 'updated'), extVersion, parserVersion, now],
    );
    return out;
  });

  // v2.2.366 名寄せ：取り込んだ町だけ付け直す（⚠️ 失敗しても取り込みは成功のまま。1時間ごとの全体の付け直しで追いつく）
  try {
    await regroupTowns(towns);
  } catch (error) {
    logger.error('estate_import: 名寄せの付け直しに失敗しました', error);
  }

  // v2.2.376 最後のページなら、一覧を最後まで見たかを確かめて売却済みを付ける（⚠️ 失敗しても取り込みは成功のまま）
  let crawl: CrawlOutcome | null = null;
  if (lastPage !== null && page === lastPage) {
    try {
      crawl = await finishCrawlIfComplete(site, listKey, lastPage, staff.id, now);
      if (crawl.complete) logger.info(`estate_import: 巡回が終わりました ${site} ${listKey}（${crawl.pages} ページ・売却済み ${crawl.sold} 件）`);
    } catch (error) {
      logger.error('estate_import: 巡回の終わりの処理に失敗しました', error);
    }
  }

  return {
    httpStatus: 200,
    body: {
      status: 'success',
      site,
      page,
      crawl,
      counts: { received: rawItems.length, skipped, new: countOf(results, 'new'), updated: countOf(results, 'updated'), same: countOf(results, 'same') },
      items: results,
    },
  };
};
