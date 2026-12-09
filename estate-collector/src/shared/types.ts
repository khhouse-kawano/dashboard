/**
 * 読み取りの共通の形（② の features/estateDb/schema.ts の itemSchema と同じ項目）。
 * 数値にするのは ② だけ。拡張機能はサイトの表記をそのまま送る。
 */
export type Site = 'athome' | 'suumo' | 'homes';

export const SITE_LABEL: Record<Site, string> = { athome: 'アットホーム', suumo: 'SUUMO', homes: "HOME'S" };

export interface ListingItem {
  /** サイトの物件番号（必須。重複判定のキー） */
  siteListingId: string;
  /** 詳細ページの URL（? 以降は除く） */
  url: string;
  title: string;
  /** 種別（サイトの表記のまま） */
  propertyType: string;
  priceText: string;
  landAreaText: string;
  tsuboPriceText: string;
  /** 建ぺい率。`50%/80%` のように容積率と1つの欄なら floorAreaText は空にする */
  coverageText: string;
  floorAreaText: string;
  addressRaw: string;
  access: string;
  useDistrict: string;
  buildingCondition: string;
  transactionType: string;
  rights: string;
  currentStatus: string;
  company: string;
  /** そのサイトだけの項目（層A のポータル別の表の列） */
  siteFields: Record<string, string | number | boolean | null>;
  /** その物件で読めた見出しと値の組すべて */
  raw: Record<string, string>;
}

export interface ParseResult {
  /** 一覧のカードの数（読めなかったものを含む） */
  cardCount: number;
  items: ListingItem[];
  /** 一覧ではなくサイトの認証（ロボットでないことの確認）などの画面のとき、その案内。読み取りが壊れたのとは分けて出す */
  blockedReason?: string;
  /** 物件番号 → 目印（新着・値下げ・取得済み）を付ける要素（物件名の見出しなど） */
  marks: Map<string, Element>;
  /** サイトが出している総件数（読めなければ null）。0 なら「検索の結果が0件」で、読み取りの故障ではない */
  totalHits?: number | null;
}

export interface SiteParser {
  site: Site;
  /** 読み取りの版。読み方を変えたら上げる（取り込みの記録に残る） */
  parserVersion: string;
  parse(doc: Document): ParseResult;
}

/** 物件ごとの取り込みの結果（② の応答） */
export interface ItemResult {
  id: string;
  result: 'new' | 'updated' | 'same';
  priceDown: boolean;
}

/** content script → background のメッセージ */
export type Message =
  | { type: 'import'; site: Site; pageUrl: string; parserVersion: string; items: ListingItem[] }
  /** blocked：サイトの認証の画面（読み取りの故障ではないので ② へは報告しない） */
  | { type: 'health'; ok: boolean; blocked: boolean; site: Site; pageUrl: string; parserVersion: string; count: number; reason: string }
  | { type: 'token'; env: Env; token: string | null }
  /** v2.2.366 ポップアップ → background：巡回リストを読む */
  | { type: 'patrol' };

/** v2.2.366 巡回リストの1行（② estate_patrol_list） */
export interface PatrolEntry {
  id: number;
  site: Site;
  label: string;
  url: string;
  enabled: boolean;
  lastAt: string | null;
  lastStaff: string;
}
/** 巡回リストを読んだ結果（background → ポップアップ） */
export type PatrolResult = { ok: true; rows: PatrolEntry[] } | { ok: false; message: string };

export type Env = 'production' | 'local';

export const emptyItem = (siteListingId: string): ListingItem => ({
  siteListingId, url: '', title: '', propertyType: '', priceText: '', landAreaText: '', tsuboPriceText: '', coverageText: '',
  floorAreaText: '', addressRaw: '', access: '', useDistrict: '', buildingCondition: '', transactionType: '', rights: '',
  currentStatus: '', company: '', siteFields: {}, raw: {},
});
