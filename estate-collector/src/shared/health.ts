import type { ParseResult } from './types';

/** 総件数の表示（「2,493」「787件」）を数にする。要素が無ければ null */
export const readTotal = (doc: Document, selector: string): number | null => {
  const s = doc.querySelector(selector)?.textContent?.replace(/[,\s]/g, '').match(/\d+/)?.[0];
  return s === undefined ? null : Number(s);
};

/** 必須の項目（物件番号・価格・所在地）がそろわない物件がこの割合以上なら「読み取りが壊れた」とみなす */
const BROKEN_RATIO = 0.5;

/** 一覧ページなのに0件、または必須の項目が半分以上取れないときに理由を返す。問題なければ空 */
export const checkHealth = ({ cardCount, items, blockedReason, totalHits }: ParseResult): string => {
  if (blockedReason) return blockedReason;
  if (cardCount === 0 && totalHits === 0) return '';
  if (cardCount === 0 || items.length === 0) return '物件を1件も読めませんでした';
  const missing = items.filter((i) => !i.siteListingId || !i.priceText || !i.addressRaw).length + (cardCount - items.length);
  if (missing / cardCount >= BROKEN_RATIO) return `必須の項目（物件番号・価格・所在地）が ${cardCount} 件中 ${missing} 件で取れませんでした`;
  return '';
};
