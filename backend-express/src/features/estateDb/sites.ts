/**
 * v2.2.363 土地情報DB：サイトごとの層A（ポータル別の表）への書き込み。v2.2.364 SUUMO・HOME'S を足した。
 *
 * サイトを増やすときは、表を1つ作り、ここに SiteAdapter を1つ足す（import.ts は直さない）。
 */
import type { Tx } from '../../db/pool';
import type { EstateItem } from './schema';
import { classifyPropertyType, type PropertyType } from './normalize';

export interface SiteAdapter {
  /** 層A（ポータル別の表）へ INSERT／UPDATE する。物件番号で1行 */
  upsertSiteRow(tx: Tx, item: EstateItem, staffId: number, now: string): Promise<void>;
  /** 共通の区分（サイトの表記だけでは決まらないときにサイトの項目で補う） */
  propertyType(item: EstateItem): PropertyType;
  /**
   * 項目の少ない表示（HOME'S の PR 枠）か。true なら、既にある物件は見た日時だけを更新し、項目は上書きしない
   * （少ない項目で上書きすると、空になった項目が「変化」として履歴に残るため）。
   */
  isPartial?(item: EstateItem): boolean;
}

const field = (item: EstateItem, key: string, max: number): string => {
  const v = item.siteFields[key];
  return v === undefined || v === null ? '' : String(v).trim().slice(0, max);
};
const flag = (item: EstateItem, key: string): number => (item.siteFields[key] === true ? 1 : 0);

/**
 * 層A の表へ1行書く。columns と values は同じ順。listing_no・raw・日時・社員は共通で足す。
 * ⚠️ partial のときは、既にある行の項目を変えず、見た日時と社員だけを更新する。
 */
const upsert = async (
  tx: Tx, table: string, item: EstateItem, staffId: number, now: string,
  columns: readonly string[], values: ReadonlyArray<string | number>, partial = false,
): Promise<void> => {
  const all = ['listing_no', ...columns, 'raw', 'first_seen_at', 'last_seen_at', 'last_seen_staff_id'];
  const updates = [...(partial ? [] : [...columns, 'raw']), 'last_seen_at', 'last_seen_staff_id'];
  await tx.execute(
    `INSERT INTO ${table} (${all.join(', ')}) VALUES (${all.map(() => '?').join(', ')})
     ON DUPLICATE KEY UPDATE ${updates.map((c) => `${c} = VALUES(${c})`).join(', ')}`,
    [item.siteListingId, ...values, JSON.stringify(item.raw), now, now, staffId],
  );
};

/** アットホーム（表 estate_athome）。siteFields：cardKind・privateRoadArea・optimalUse・ratioText・newMark・houseCount・moveDate */
const athome: SiteAdapter = {
  upsertSiteRow: (tx, item, staffId, now) =>
    upsert(tx, 'estate_athome', item, staffId, now,
      ['url', 'card_kind', 'title', 'type_tag', 'price_text', 'land_area_text', 'private_road_area', 'optimal_use', 'ratio_text',
        'address', 'access', 'tsubo_price_text', 'rights', 'company', 'new_mark', 'house_count', 'move_date'],
      [item.url, field(item, 'cardKind', 10), item.title, item.propertyType, item.priceText, item.landAreaText,
        field(item, 'privateRoadArea', 100), field(item, 'optimalUse', 100), field(item, 'ratioText', 50),
        item.addressRaw, item.access, item.tsuboPriceText, item.rights, item.company,
        flag(item, 'newMark'), field(item, 'houseCount', 20), field(item, 'moveDate', 50)]),
  // 分譲業者のカード（nyuko）で建築条件の無いものは「分譲」
  propertyType(item) {
    const type = classifyPropertyType(item.propertyType);
    return type !== 'conditional' && field(item, 'cardKind', 10) === 'nyuko' ? 'subdivision' : type;
  },
};

/** SUUMO（表 estate_suumo）。siteFields：landAreaKind・osusume。種別は物件名から決める（一覧は土地だけ） */
const suumo: SiteAdapter = {
  upsertSiteRow: (tx, item, staffId, now) =>
    upsert(tx, 'estate_suumo', item, staffId, now,
      ['url', 'title', 'price_text', 'address', 'access', 'land_area_text', 'land_area_kind', 'tsubo_price_text', 'ratio_text', 'company', 'osusume'],
      [item.url, item.title, item.priceText, item.addressRaw, item.access, item.landAreaText, field(item, 'landAreaKind', 10),
        item.tsuboPriceText, item.coverageText, item.company, flag(item, 'osusume')]),
  propertyType: (item) => classifyPropertyType(`${item.propertyType} ${item.title}`),
};

/** HOME'S（表 estate_homes）。siteFields：idKind・isBunjo・tsuboText・lotsText・features・isPr */
const homes: SiteAdapter = {
  upsertSiteRow: (tx, item, staffId, now) =>
    upsert(tx, 'estate_homes', item, staffId, now,
      ['id_kind', 'url', 'title', 'type_text', 'is_bunjo', 'price_text', 'access', 'address', 'land_area_text', 'tsubo_text', 'ratio_text',
        'use_district', 'building_condition', 'current_status', 'transaction_type', 'lots_text', 'features', 'company', 'is_pr'],
      [field(item, 'idKind', 10), item.url, item.title, item.propertyType, flag(item, 'isBunjo'), item.priceText, item.access, item.addressRaw,
        item.landAreaText, field(item, 'tsuboText', 100), item.coverageText, item.useDistrict, item.buildingCondition, item.currentStatus,
        item.transactionType, field(item, 'lotsText', 100), field(item, 'features', 500), item.company, flag(item, 'isPr')],
      homes.isPartial?.(item)),
  // 建築条件が「有」なら建築条件付き、分譲の物件は分譲
  propertyType(item) {
    if (/^有/.test(item.buildingCondition)) return 'conditional';
    if (item.siteFields.isBunjo === true) return 'subdivision';
    return classifyPropertyType(`${item.propertyType} ${item.title}`);
  },
  isPartial: (item) => item.siteFields.isPr === true,
};

export const SITE_ADAPTERS = { athome, suumo, homes } as const;
export type Site = keyof typeof SITE_ADAPTERS;
export const SITES = Object.keys(SITE_ADAPTERS) as [Site, ...Site[]];
