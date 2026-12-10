/**
 * chrome.storage.local に置く拡張機能の状態。background とポップアップで読む。
 * ⚠️ token はここに置くだけで、ログ・画面には出さない（ポップアップは「ある／ない」だけ見る）。
 */
import type { CrawlResult, Env, ListingItem, Site } from './types';

/** 1回の送信（一覧ページ1枚分）。送れなかったら queue に貯める */
export interface Payload {
  env: Env;
  site: Site;
  pageUrl: string;
  extVersion: string;
  parserVersion: string;
  items: ListingItem[];
  /** v2.2.376 最後のページ番号（読めなければ null。v0.3 までに貯めた送信には無い） */
  lastPage?: number | null;
}

export interface Store {
  env: Env;
  tokens: Partial<Record<Env, string>>;
  queue: Payload[];
  /** 今日（日本時間）送れた件数。日付が変わったら0から */
  stats: { date: string; perSite: Partial<Record<Site, number>> };
  lastError: { at: string; message: string } | null;
  /** 最後に読んだ一覧ページの読み取りの状態 */
  health: { at: string; ok: boolean; site: Site; pageUrl: string; count: number; reason: string } | null;
  lastSentAt: string | null;
  /** 読み取りエラーを報告したページ（URL → 日付）。同じページは1日1回 */
  reported: Record<string, string>;
  /** v2.2.376 最後に一覧を最後のページまで見終わった回（② の応答） */
  lastCrawl: ({ at: string; site: Site; pageUrl: string } & CrawlResult) | null;
}

const DEFAULTS: Store = {
  env: 'production',
  tokens: {},
  queue: [],
  stats: { date: '', perSite: {} },
  lastError: null,
  health: null,
  lastSentAt: null,
  reported: {},
  lastCrawl: null,
};

export const loadStore = async (): Promise<Store> => {
  // 既定値を渡すと、保存されていない項目は既定値で返る
  return (await chrome.storage.local.get(DEFAULTS)) as Store;
};

export const saveStore = (patch: Partial<Store>): Promise<void> => chrome.storage.local.set(patch);

/** 日本時間の日付と日時（YYYY-MM-DD・YYYY-MM-DD HH:MM:SS） */
const jst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
export const todayJst = (): string => jst().slice(0, 10);
export const nowJst = jst;
