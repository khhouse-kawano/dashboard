/**
 * HOME'S の土地の一覧（https://www.homes.co.jp/tochi/<県>/<市>/list/。ページ送りは ?page=2）を読む（v2.2.364）。
 * ⚠️ サイトの画面が変わったら、直すのはこのファイルだけ。読み方を変えたら PARSER_VERSION を上げる。
 *
 * 形が3種類ある。
 * 1. 分譲の物件（.mod-mergeBuilding--sale で .bStatus＝分譲）：上の表 table.verticalTable に価格・土地面積も入っている。会社名は dl.realtor dt.name
 * 2. 仲介の物件（.bStatus が無い）：上の表は交通／所在地・現況・建築条件。価格・面積は下の表の tr.raSpecRow（1行＝1物件）。
 *    会社名は .memberName の（）の中。キーワードは次の行の .relatedKeywordsData
 * 3. PR 枠（.prg-kksBukken）：価格・所在地・交通・土地面積だけ。ほかの物件と重なることが多い（同じ物件番号ならそちらを使う）
 * 物件番号：BSale_<番号>／BKodate_<番号> の数字（PR 枠のリンク b-<番号> と同じ数字）。種類は idKind に残す。
 * ⚠️ 見出しにゼロ幅の空白が入っている（「販売区画​/​総区画」）。取り除いてから比べる。
 */
import { readTotal } from '../shared/health';
import { lastPageOf, maxPageIn, pageFromUrl } from '../shared/paging';
import { emptyItem, type ListingItem, type ParseResult, type SiteParser } from '../shared/types';

const PARSER_VERSION = 'homes-2';

const clean = (s: string | null | undefined): string => (s ?? '').replace(/[​‌‍﻿]/g, '').replace(/\s+/g, ' ').trim();
const text = (el: Element | null | undefined): string => clean(el?.textContent);

/** <br> とブロック要素で区切った行（「交通／所在地」のセルは最後の行が所在地） */
const linesOf = (el: Element | null | undefined): string[] => {
  if (!el) return [];
  const lines: string[] = [];
  let current = '';
  const flush = () => { lines.push(current); current = ''; };
  const walk = (node: Node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) current += child.textContent ?? '';
      else if (child.nodeName === 'BR') flush();
      else {
        const block = /^(P|DIV|LI|UL|DD|DT)$/.test(child.nodeName);
        if (block) flush();
        walk(child);
        if (block) flush();
      }
    }
  };
  walk(el);
  flush();
  return lines.map(clean).filter(Boolean);
};

/** table.verticalTable の見出しと値（1行に2組ある行もある） */
const verticalTable = (root: Element): { pairs: Record<string, string>; cells: Record<string, Element> } => {
  const pairs: Record<string, string> = {};
  const cells: Record<string, Element> = {};
  for (const th of root.querySelectorAll('table.verticalTable th')) {
    const td = th.nextElementSibling;
    const label = text(th).replace(/\s/g, '');
    if (!label || td?.tagName !== 'TD') continue;
    pairs[label] = text(td);
    cells[label] = td;
  }
  return { pairs, cells };
};

const splitId = (value: string): { kind: string; no: string } => {
  const m = value.match(/(BSale|BKodate)_(\d+)/);
  return m ? { kind: m[1], no: m[2] } : { kind: '', no: '' };
};

const detailUrl = (no: string) => `https://www.homes.co.jp/tochi/b-${no}/`;

/** 坪数（坪単価）の表記から坪単価だけ（「63.58坪（31.2万円）」→「31.2万円」） */
const tsuboPriceOf = (s: string): string => s.match(/[（(]([^（()）]*万円[^（()）]*)[）)]/)?.[1]?.trim() ?? '';

/** 仲介の会社名（「オンライン相談可（株式会社〇〇）」→「株式会社〇〇」） */
const memberCompany = (el: Element | null): string => {
  const s = text(el);
  return s.match(/[（(]([^（(]+)[）)]\s*$/)?.[1]?.trim() ?? s.replace(/^オンライン相談可/, '').trim();
};

/** 分譲・仲介に共通の、上の表と見出しの項目 */
const fillBuilding = (item: ListingItem, building: Element, raw: Record<string, string>) => {
  const { pairs, cells } = verticalTable(building);
  Object.assign(raw, pairs);
  const lines = linesOf(cells['交通所在地']);
  item.addressRaw = lines.at(-1) ?? '';
  item.access = lines.slice(0, -1).join(' / ');
  raw['交通所在地'] = lines.join(' / ');
  item.title = text(building.querySelector('.bukkenName'));
  item.propertyType = text(building.querySelector('.bType'));
  item.useDistrict = pairs['用途地域'] ?? '';
  item.buildingCondition = pairs['建築条件'] ?? '';
  item.transactionType = pairs['取引態様'] ?? '';
  item.currentStatus = pairs['現況'] ?? '';
  raw['物件名'] = item.title;
  raw['種別'] = item.propertyType;
  return pairs;
};

const siteFieldsOf = (kind: string, isBunjo: boolean, tsuboText: string, pairs: Record<string, string>, features: string, isPr: boolean) => ({
  idKind: kind, isBunjo, tsuboText, lotsText: pairs['販売区画/総区画'] ?? '', features, isPr,
});

/** 分譲の物件（1枠＝1物件） */
const parseBunjo = (building: Element): ListingItem | null => {
  const { kind, no } = splitId((building.querySelector('input.prg-bCheck') as HTMLInputElement | null)?.value ?? '');
  if (!no) return null;
  const item = emptyItem(no);
  const raw: Record<string, string> = {};
  const pairs = fillBuilding(item, building, raw);
  item.url = detailUrl(no);
  item.priceText = pairs['価格'] ?? '';
  item.landAreaText = pairs['土地面積'] ?? '';
  item.company = text(building.querySelector('dl.realtor dt.name'));
  raw['会社名'] = item.company;
  item.siteFields = siteFieldsOf(kind, true, '', pairs, (pairs['主な特徴'] ?? '').replace(/ /g, '、'), false);
  item.raw = raw;
  return item;
};

/** 仲介の物件（下の表の1行＝1物件） */
const parseRow = (building: Element, row: Element): ListingItem | null => {
  const { kind, no } = splitId(row.className);
  if (!no) return null;
  const item = emptyItem(no);
  const raw: Record<string, string> = {};
  const pairs = fillBuilding(item, building, raw);
  const [area, tsubo, ratio] = [...row.querySelectorAll('td.space')].map(text);
  item.url = detailUrl(no);
  item.priceText = text(row.querySelector('td.price'));
  item.landAreaText = area ?? '';
  item.tsuboPriceText = tsuboPriceOf(tsubo ?? '');
  item.coverageText = ratio ?? '';
  Object.assign(raw, { 価格: item.priceText, 土地面積: item.landAreaText, '坪（坪単価）': tsubo ?? '', '建ぺい率/容積率': item.coverageText });

  // この行のあとに続く、キーワードの行と会社名の行（次の物件の行の手前まで）
  let keywords = '';
  let company = '';
  for (let next = row.nextElementSibling; next && !next.classList.contains('raSpecRow'); next = next.nextElementSibling) {
    if (next.classList.contains('relatedKeywordsRow')) keywords = [...next.querySelectorAll('li')].map(text).filter(Boolean).join('、');
    if (next.classList.contains('memberDataRow')) company = memberCompany(next.querySelector('.memberName'));
  }
  item.company = company;
  raw['会社名'] = company;
  raw['主な特徴'] = keywords;
  item.siteFields = siteFieldsOf(kind, false, tsubo ?? '', pairs, keywords, false);
  item.raw = raw;
  return item;
};

/** PR 枠（見出し行と値の行に分かれた表） */
const parsePr = (box: Element): ListingItem | null => {
  const href = box.querySelector('a.prg-detailLink')?.getAttribute('href') ?? '';
  const no = href.match(/\/b-(\d+)\//)?.[1] ?? '';
  if (!no) return null;
  const item = emptyItem(no);
  item.url = detailUrl(no);
  item.title = text(box.querySelector('.bukkenName'));
  item.propertyType = text(box.querySelector('.bukkenType'));
  item.priceText = text(box.querySelector('td.price'));
  item.addressRaw = text(box.querySelector('td.address'));
  item.access = text(box.querySelector('td.traffic'));
  item.landAreaText = text(box.querySelector('td.space'));
  item.raw = { 物件名: item.title, 種別: item.propertyType, 価格: item.priceText, 所在地: item.addressRaw, 交通: item.access, 土地面積: item.landAreaText };
  item.siteFields = siteFieldsOf('', false, '', {}, '', true);
  return item;
};

export const homesParser: SiteParser = {
  site: 'homes',
  parserVersion: PARSER_VERSION,
  parse(doc: Document): ParseResult {
    const items: ListingItem[] = [];
    const marks = new Map<string, Element>();
    let cardCount = 0;
    const add = (item: ListingItem | null, mark: Element | null) => {
      if (!item || marks.has(item.siteListingId)) return;
      items.push(item);
      if (mark) marks.set(item.siteListingId, mark);
    };

    for (const building of doc.querySelectorAll('.mod-mergeBuilding--sale')) {
      const heading = building.querySelector('.moduleHead .heading');
      if (building.querySelector('.bStatus')) {
        cardCount += 1;
        add(parseBunjo(building), heading);
        continue;
      }
      const rows = [...building.querySelectorAll('tr.raSpecRow')];
      cardCount += Math.max(rows.length, 1);
      // 1枠に複数行あるときは、行ごとの価格のセルに目印を付ける
      for (const row of rows) add(parseRow(building, row), rows.length === 1 ? heading : row.querySelector('td.price'));
    }
    // PR 枠は通常の物件のあとに見る（同じ物件番号なら通常の物件を使う）。⚠️ PR だけの物件は数に入れるが、壊れた判定の分母には入れない
    for (const box of doc.querySelectorAll('.prg-kksBukken')) add(parsePr(box), box.querySelector('.moduleHead h3'));
    const totalHits = readTotal(doc, '.totalNum');
    // v2.2.376 最後のページ（ページ送り（クラス名に listPaging を含む）の中の ul。⚠️ 件数の「1,285」は数えない）
    const paging = doc.querySelector('[class*="listPaging"] ul');
    const lastPage = lastPageOf(pageFromUrl(doc.URL), maxPageIn(paging, /[?&]page=(\d+)/), totalHits, Math.max(cardCount, items.length));
    return { cardCount: Math.max(cardCount, items.length), items, marks, totalHits, lastPage };
  },
};
