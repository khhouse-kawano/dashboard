/**
 * v2.2.363 土地情報DB：サイトごとの層A（ポータル別の表）への書き込み。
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
}

const field = (item: EstateItem, key: string, max: number): string => {
  const v = item.siteFields[key];
  return v === undefined || v === null ? '' : String(v).trim().slice(0, max);
};

/** アットホーム（表 estate_athome）。siteFields：cardKind・privateRoadArea・optimalUse・ratioText・newMark・houseCount・moveDate */
const athome: SiteAdapter = {
  async upsertSiteRow(tx, item, staffId, now) {
    await tx.execute(
      `INSERT INTO estate_athome
         (listing_no, url, card_kind, title, type_tag, price_text, land_area_text, private_road_area, optimal_use, ratio_text,
          address, access, tsubo_price_text, rights, company, new_mark, house_count, move_date, raw,
          first_seen_at, last_seen_at, last_seen_staff_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         url = VALUES(url), card_kind = VALUES(card_kind), title = VALUES(title), type_tag = VALUES(type_tag),
         price_text = VALUES(price_text), land_area_text = VALUES(land_area_text), private_road_area = VALUES(private_road_area),
         optimal_use = VALUES(optimal_use), ratio_text = VALUES(ratio_text), address = VALUES(address), access = VALUES(access),
         tsubo_price_text = VALUES(tsubo_price_text), rights = VALUES(rights), company = VALUES(company), new_mark = VALUES(new_mark),
         house_count = VALUES(house_count), move_date = VALUES(move_date), raw = VALUES(raw),
         last_seen_at = VALUES(last_seen_at), last_seen_staff_id = VALUES(last_seen_staff_id)`,
      [
        item.siteListingId, item.url, field(item, 'cardKind', 10), item.title, item.propertyType, item.priceText, item.landAreaText,
        field(item, 'privateRoadArea', 100), field(item, 'optimalUse', 100), field(item, 'ratioText', 50),
        item.addressRaw, item.access, item.tsuboPriceText, item.rights, item.company,
        item.siteFields.newMark === true ? 1 : 0, field(item, 'houseCount', 20), field(item, 'moveDate', 50),
        JSON.stringify(item.raw), now, now, staffId,
      ],
    );
  },
  // 分譲業者のカード（nyuko）で建築条件の無いものは「分譲」
  propertyType(item) {
    const type = classifyPropertyType(item.propertyType);
    return type !== 'conditional' && field(item, 'cardKind', 10) === 'nyuko' ? 'subdivision' : type;
  },
};

export const SITE_ADAPTERS = { athome } as const;
export type Site = keyof typeof SITE_ADAPTERS;
export const SITES = Object.keys(SITE_ADAPTERS) as [Site, ...Site[]];
