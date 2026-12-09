import type { ParseResult } from './types';

/** 必須の項目（物件番号・価格・所在地）がそろわない物件がこの割合以上なら「読み取りが壊れた」とみなす */
const BROKEN_RATIO = 0.5;

/** 一覧ページなのに0件、または必須の項目が半分以上取れないときに理由を返す。問題なければ空 */
export const checkHealth = ({ cardCount, items, blockedReason }: ParseResult): string => {
  if (blockedReason) return blockedReason;
  if (cardCount === 0 || items.length === 0) return '物件を1件も読めませんでした';
  const missing = items.filter((i) => !i.siteListingId || !i.priceText || !i.addressRaw).length + (cardCount - items.length);
  if (missing / cardCount >= BROKEN_RATIO) return `必須の項目（物件番号・価格・所在地）が ${cardCount} 件中 ${missing} 件で取れませんでした`;
  return '';
};
