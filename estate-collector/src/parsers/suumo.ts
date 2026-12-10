/**
 * SUUMO の土地の一覧を読む（v2.2.364）。
 *   https://suumo.jp/tochi/<県>/sc_<市>/（ページ送りは ?page=2）と https://suumo.jp/jj/bukken/ichiran/JJ010FJ001/?…
 * ⚠️ サイトの画面が変わったら、直すのはこのファイルだけ。読み方を変えたら PARSER_VERSION を上げる。
 *
 * 物件カード：.property_unit（おすすめ枠は property_unit--osusume）
 * 物件番号：見出しのリンク（…/nc_<番号>/）。予備に input.js-clipkey（<番号>_030）
 * 項目：カード内の dl ごとに dt（見出し）と dd（値）。物件名・販売価格・所在地・沿線・駅・土地面積・坪単価・建ぺい率・容積率
 * 種別：見出しの上のタグ（.property_unit-pcts。「建築条件付土地」など）
 * 会社名：.shopmore-title（無いカードがある。無ければ空）
 */
import { readTotal } from '../shared/health';
import { lastPageOf, maxPageIn, pageFromUrl } from '../shared/paging';
import { emptyItem, type ListingItem, type ParseResult, type SiteParser } from '../shared/types';

const PARSER_VERSION = 'suumo-2';
const ORIGIN = 'https://suumo.jp';

const text = (el: Element | null | undefined): string => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

const listingIdOf = (card: Element): string => {
  const href = card.querySelector('.property_unit-title a')?.getAttribute('href') ?? '';
  const fromHref = href.match(/\/nc_(\d+)\//)?.[1];
  if (fromHref) return fromHref;
  const clip = (card.querySelector('input.js-clipkey') as HTMLInputElement | null)?.value ?? '';
  return clip.match(/^(\d+)_/)?.[1] ?? '';
};

const parseCard = (card: Element): ListingItem | null => {
  const id = listingIdOf(card);
  if (!id) return null;
  const item = emptyItem(id);
  const raw: Record<string, string> = {};

  for (const dl of card.querySelectorAll('dl')) {
    const label = text(dl.querySelector('dt'));
    if (label) raw[label] = text(dl.querySelector('dd'));
  }
  const tags = [...card.querySelectorAll('.property_unit-pcts li')].map(text).filter(Boolean);
  raw['タグ'] = tags.join(' ');

  const href = card.querySelector('.property_unit-title a')?.getAttribute('href') ?? '';
  item.url = href ? new URL(href, ORIGIN).href.split(/[?#]/)[0] : '';
  // 「物件名」の dl が無いカードは見出しの文言
  item.title = raw['物件名'] || text(card.querySelector('.property_unit-title'));
  item.propertyType = tags.filter((t) => /土地|売地|宅地|分譲/.test(t)).join(' ') || '土地';
  item.priceText = raw['販売価格'] ?? '';
  item.addressRaw = raw['所在地'] ?? '';
  item.access = raw['沿線・駅'] ?? '';
  item.landAreaText = raw['土地面積'] ?? '';
  item.tsuboPriceText = raw['坪単価'] ?? '';
  item.coverageText = raw['建ぺい率・容積率'] ?? '';
  item.company = text(card.querySelector('.shopmore-title'));
  raw['会社名'] = item.company;

  item.siteFields = {
    landAreaKind: item.landAreaText.match(/登記|実測/)?.[0] ?? '',
    osusume: card.classList.contains('property_unit--osusume'),
  };
  item.raw = raw;
  return item;
};

export const suumoParser: SiteParser = {
  site: 'suumo',
  parserVersion: PARSER_VERSION,
  parse(doc: Document): ParseResult {
    const cards = [...doc.querySelectorAll('.property_unit')];
    const items: ListingItem[] = [];
    const marks = new Map<string, Element>();
    for (const card of cards) {
      const item = parseCard(card);
      if (!item) continue;
      items.push(item);
      const title = card.querySelector('.property_unit-title');
      if (title) marks.set(item.siteListingId, title);
    }
    const totalHits = readTotal(doc, '.pagination_set-hit');
    // v2.2.376 最後のページ（ページ送り .pagination_set-nav のリンク ?page=N と番号）
    const lastPage = lastPageOf(pageFromUrl(doc.URL), maxPageIn(doc.querySelector('.pagination_set-nav'), /[?&]page=(\d+)/), totalHits, cards.length);
    return { cardCount: cards.length, items, marks, totalHits, lastPage };
  },
};
