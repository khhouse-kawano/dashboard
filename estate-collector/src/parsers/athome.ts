/**
 * アットホームの土地の一覧（https://www.athome.co.jp/tochi/<県>/<市>/list/）を読む。
 * ⚠️ サイトの画面が変わったら、直すのはこのファイルだけ。読み方を変えたら PARSER_VERSION を上げる。
 *
 * 物件カード：div.card-box（親の要素名が …-bukken-card-nyuko-…＝分譲業者、…-ryutsu-…＝仲介）
 * 予備：script#serverApp-state（JSON）の first-view-ITEMS.bukkenData.bukkenList[]（1ページ目の SSR の分）。
 *   DOM に無い項目（新着の印・区画数・引渡し）と会社名をここから補う。物件番号が DOM のカードと合うものだけ使う。
 */
import { readTotal } from '../shared/health';
import { lastPageOf, maxPageIn, pageFromUrl } from '../shared/paging';
import { emptyItem, type ListingItem, type ParseResult, type SiteParser } from '../shared/types';

const PARSER_VERSION = 'athome-2';
const ORIGIN = 'https://www.athome.co.jp';

const text = (el: Element | null | undefined): string => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

interface EmbeddedBukken {
  bukkenNo?: string;
  inquiry?: string;
  syogo?: string;
  newMarkFlag?: boolean;
  isOption?: { isNewMark?: boolean };
  houseCount?: string;
  moveDate?: string;
}

/** 埋め込み JSON の物件を物件番号で引けるようにする。無い・壊れているときは空 */
const readEmbedded = (doc: Document): Map<string, EmbeddedBukken> => {
  const map = new Map<string, EmbeddedBukken>();
  const script = doc.querySelector('script#serverApp-state');
  if (!script?.textContent) return map;
  try {
    const state = JSON.parse(script.textContent) as Record<string, { bukkenData?: { bukkenList?: EmbeddedBukken[] } }>;
    for (const b of state['first-view-ITEMS']?.bukkenData?.bukkenList ?? []) {
      if (b.bukkenNo) map.set(String(b.bukkenNo), b);
    }
  } catch {
    // 埋め込み JSON は予備。読めなくても DOM の分は送る
  }
  return map;
};

const cardKindOf = (card: Element): string => {
  for (let el = card.parentElement; el; el = el.parentElement) {
    const tag = el.tagName.toLowerCase();
    if (tag.includes('bukken-card-nyuko')) return 'nyuko';
    if (tag.includes('bukken-card-ryutsu')) return 'ryutsu';
  }
  return '';
};

const listingIdOf = (card: Element): string => {
  const value = (card.querySelector('input.item') as HTMLInputElement | null)?.value?.trim();
  if (value) return value;
  const href = card.querySelector('a[href*="/tochi/"]')?.getAttribute('href') ?? '';
  return href.match(/\/tochi\/(\d+)\//)?.[1] ?? '';
};

/** 会社名のリンクの文言。仲介は「会社名（最寄り駅 徒歩…）」なので（）より前だけ */
const companyFromDom = (card: Element): string =>
  text(card.querySelector('.estate-text-area__title-wrap a[href*="/ahks/"]')).replace(/[（(][^（(]*$/, '').trim();

const parseCard = (card: Element, embedded: Map<string, EmbeddedBukken>): ListingItem | null => {
  const id = listingIdOf(card);
  if (!id) return null;
  const item = emptyItem(id);
  const raw: Record<string, string> = {};

  // 開いた表示（.card-box-open）の見出しを優先する。閉じた表示の見出しには価格が混ざる
  const head = card.querySelector('.card-box-open .title-wrap') ?? card.querySelector('.title-wrap');
  item.url = `${ORIGIN}/tochi/${id}/`;
  item.title = text(head?.querySelector('.title-wrap__title-text'));
  item.propertyType = [...(head?.querySelectorAll('.square-icon') ?? [])].map(text).filter(Boolean).join(' ');
  item.priceText = text(card.querySelector('.property-price'));
  raw['物件名'] = item.title;
  raw['種別'] = item.propertyType;
  raw['価格'] = item.priceText;

  for (const block of card.querySelectorAll('.property-detail-table__block')) {
    const label = text(block.querySelector('strong'));
    if (!label) continue;
    const whole = text(block);
    raw[label] = whole.slice(whole.indexOf(label) + label.length).trim();
  }
  item.landAreaText = raw['土地面積'] ?? '';
  item.coverageText = raw['建ぺい率/容積率'] ?? '';
  item.addressRaw = raw['所在地'] ?? '';
  item.access = raw['交通'] ?? '';
  item.tsuboPriceText = raw['坪単価'] ?? '';
  item.rights = raw['権利'] ?? '';

  const emb = embedded.get(id);
  item.company = (emb?.inquiry ?? emb?.syogo ?? '').replace(/\s+/g, ' ').trim() || companyFromDom(card);
  raw['会社名'] = item.company;

  item.siteFields = {
    cardKind: cardKindOf(card),
    privateRoadArea: raw['私道負担面積'] ?? '',
    optimalUse: raw['最適用途'] ?? '',
    ratioText: item.coverageText,
    newMark: emb ? Boolean(emb.newMarkFlag ?? emb.isOption?.isNewMark) : null,
    houseCount: emb?.houseCount ?? '',
    moveDate: emb?.moveDate ?? '',
  };
  item.raw = raw;
  return item;
};

export const athomeParser: SiteParser = {
  site: 'athome',
  parserVersion: PARSER_VERSION,
  parse(doc: Document): ParseResult {
    if (doc.title.includes('認証にご協力ください')) {
      return { cardCount: 0, items: [], marks: new Map(), blockedReason: 'アットホームの認証の画面です。画面の案内に従って認証を済ませてください' };
    }
    const cards = [...doc.querySelectorAll('div.card-box')];
    const embedded = readEmbedded(doc);
    const items: ListingItem[] = [];
    const marks = new Map<string, Element>();
    for (const card of cards) {
      const item = parseCard(card, embedded);
      if (!item) continue;
      items.push(item);
      const head = card.querySelector('.card-box-open .title-wrap') ?? card.querySelector('.title-wrap');
      if (head) marks.set(item.siteListingId, head);
    }
    const totalHits = readTotal(doc, '.area-top__property--number');
    // v2.2.376 最後のページ（ページ送り .pagination のリンク /list/pageN/ と番号）
    const lastPage = lastPageOf(pageFromUrl(doc.URL), maxPageIn(doc.querySelector('.pagination'), /\/list\/page(\d+)\//), totalHits, cards.length);
    return { cardCount: cards.length, items, marks, totalHits, lastPage };
  },
};
