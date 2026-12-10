/**
 * background（service worker）。content script が読んだ物件を自社の API へ送る。
 *
 * ⚠️ fetch の送り先は ENDPOINTS（① の入口）だけ。ポータルのページや API は読みに行かない。
 * ⚠️ 送れなかった送信は chrome.storage に貯め、次に送れたとき（またはポップアップの「送り直す」）にまとめて送る。
 *   タイマーでの自動の送り直しはしない。
 * ⚠️ ① を通ると本文の {} が [] になるため、物件の配列は JSON の文字列で送る（② で parse）。
 * v2.2.364 読み取りエラー（0件・必須の項目が取れない）を ② へ報告する（同じページは1日1回。認証の画面は送らない）。
 * v2.2.366 ポップアップの巡回リストを ② から GET で読む（getApi。送り先は同じ ① の入口）。
 * v2.2.376 一覧の最後のページ番号（lastPage）も送る。② が「1ページ目から最後まで見た」と確かめたら応答の crawl に入るので、ポップアップに出す。
 */
import { ENDPOINTS, MAX_QUEUE } from './shared/config';
import { loadStore, nowJst, saveStore, todayJst, type Payload, type Store } from './shared/store';
import type { CrawlResult, Env, ItemResult, Message, PatrolEntry, PatrolResult } from './shared/types';

const EXT_VERSION = chrome.runtime.getManifest().version;

type PostResult =
  | { ok: true; items: ItemResult[]; crawl: CrawlResult | null }
  /** retry：あとで送り直すか（入力の誤りなど、送り直しても通らないものは false） */
  | { ok: false; retry: boolean; message: string };

/** 自社の API（① の入口）へ POST する。⚠️ 拡張機能の fetch はここだけ */
const callApi = async (env: Env, store: Store, body: Record<string, unknown>): Promise<PostResult> => {
  const token = store.tokens[env];
  if (!token) return { ok: false, retry: true, message: 'Dashboard を開いてログインしてください' };
  let res: Response;
  try {
    res = await fetch(ENDPOINTS[env], {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Token: token },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, retry: true, message: '送信先に接続できませんでした' };
  }
  const json = (await res.json().catch(() => null)) as { status?: string; message?: string; items?: ItemResult[]; crawl?: CrawlResult | null } | null;
  if (res.ok && json?.status === 'success') return { ok: true, items: json.items ?? [], crawl: json.crawl ?? null };
  if (res.status === 401) return { ok: false, retry: true, message: 'Dashboard にログインし直してください' };
  const message = `送信に失敗しました（${res.status}${json?.message ? `：${json.message}` : ''}）`;
  return { ok: false, retry: res.status !== 400, message };
};

/** 自社の API（① の入口）から GET で読む（v2.2.366）。⚠️ callApi と同じく送り先は ENDPOINTS だけ */
const getApi = async (env: Env, store: Store, params: Record<string, string>): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; message: string }> => {
  const token = store.tokens[env];
  if (!token) return { ok: false, message: 'Dashboard を開いてログインしてください' };
  let res: Response;
  try {
    res = await fetch(`${ENDPOINTS[env]}?${new URLSearchParams(params).toString()}`, { headers: { Token: token } });
  } catch {
    return { ok: false, message: '送信先に接続できませんでした' };
  }
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (res.ok && json?.status === 'ok') return { ok: true, body: json };
  if (res.status === 401) return { ok: false, message: 'Dashboard にログインし直してください' };
  return { ok: false, message: `読み込めませんでした（${res.status}）` };
};

/** 巡回リスト（拡張機能に出すものだけ） */
const loadPatrol = async (): Promise<PatrolResult> => {
  const store = await loadStore();
  const result = await getApi(store.env, store, { request: 'estate_patrol_list' });
  if (!result.ok) return result;
  const rows = Array.isArray(result.body.rows) ? (result.body.rows as PatrolEntry[]) : [];
  return { ok: true, rows: rows.filter((r) => r.enabled) };
};

const post = (payload: Payload, store: Store): Promise<PostResult> =>
  callApi(payload.env, store, {
    request: 'estate_import',
    site: payload.site,
    pageUrl: payload.pageUrl,
    extVersion: payload.extVersion,
    parserVersion: payload.parserVersion,
    items: JSON.stringify(payload.items),
    lastPage: payload.lastPage ?? null,
  });

const updateBadge = (store: Store) => {
  let text = '';
  let color = '#2e7d32';
  if (store.health && !store.health.ok) {
    text = '!';
    color = '#c62828';
  } else if (store.queue.length > 0) {
    text = String(store.queue.length);
    color = '#ef6c00';
  } else if (store.stats.date === todayJst()) {
    const total = Object.values(store.stats.perSite).reduce((a, b) => a + (b ?? 0), 0);
    text = total > 999 ? '999+' : total > 0 ? String(total) : '';
  }
  void chrome.action.setBadgeText({ text });
  void chrome.action.setBadgeBackgroundColor({ color });
};

/** 送れた件数を今日の分に足す */
const countSent = (store: Store, payload: Payload) => {
  const today = todayJst();
  if (store.stats.date !== today) store.stats = { date: today, perSite: {} };
  store.stats.perSite[payload.site] = (store.stats.perSite[payload.site] ?? 0) + payload.items.length;
  store.lastSentAt = nowJst();
};

/** v2.2.376 一覧を最後まで見終わった回を覚える（ポップアップに出す） */
const noteCrawl = (store: Store, payload: Payload, crawl: CrawlResult | null) => {
  if (crawl?.complete) store.lastCrawl = { at: nowJst(), site: payload.site, pageUrl: payload.pageUrl, ...crawl };
};

/** 貯めた送信を古い順に送る。1つでも送り直しが要る失敗があればそこで止める */
const flushQueue = async (store: Store) => {
  while (store.queue.length > 0) {
    const result = await post(store.queue[0], store);
    if (!result.ok && result.retry) {
      store.lastError = { at: nowJst(), message: result.message };
      return;
    }
    if (result.ok) {
      countSent(store, store.queue[0]);
      noteCrawl(store, store.queue[0], result.crawl);
    }
    else store.lastError = { at: nowJst(), message: result.message };
    store.queue.shift();
  }
};

/** 送る処理を1つずつ順に行う（同時に動くと貯めた送信を二重に送る・消す） */
let chain: Promise<unknown> = Promise.resolve();
const serial = <T>(fn: () => Promise<T>): Promise<T> => {
  const next = chain.then(fn, fn);
  chain = next.catch(() => undefined);
  return next;
};

const sendPayload = (payload: Omit<Payload, 'env'>): Promise<ItemResult[] | null> =>
  serial(async () => {
    const store = await loadStore();
    const full: Payload = { ...payload, env: store.env };
    const result = await post(full, store);
    let items: ItemResult[] | null = null;
    if (result.ok) {
      items = result.items;
      countSent(store, full);
      noteCrawl(store, full, result.crawl);
      store.lastError = null;
      await flushQueue(store);
    } else {
      store.lastError = { at: nowJst(), message: result.message };
      if (result.retry) store.queue = [...store.queue, full].slice(-MAX_QUEUE);
    }
    await saveStore({ queue: store.queue, stats: store.stats, lastError: store.lastError, lastSentAt: store.lastSentAt, lastCrawl: store.lastCrawl });
    updateBadge(store);
    return items;
  });

/**
 * 読み取りエラーを ② へ報告する。同じページは1日1回（reported に今日の日付を残す。前の日の分は消す）。
 * ⚠️ 送れなくても貯めない（次にそのページを開いたときにまた送る）。
 */
const reportError = (message: Extract<Message, { type: 'health' }>): Promise<void> =>
  serial(async () => {
    const store = await loadStore();
    const today = todayJst();
    if (store.reported[message.pageUrl] === today) return;
    const result = await callApi(store.env, store, {
      request: 'estate_report_error',
      site: message.site,
      pageUrl: message.pageUrl,
      extVersion: EXT_VERSION,
      parserVersion: message.parserVersion,
      count: message.count,
      reason: message.reason,
    });
    if (!result.ok) return;
    const reported = Object.fromEntries(Object.entries(store.reported).filter(([, day]) => day === today));
    reported[message.pageUrl] = today;
    await saveStore({ reported });
  });

const retryQueue = (): Promise<void> =>
  serial(async () => {
    const store = await loadStore();
    if (store.queue.length === 0) return;
    store.lastError = null;
    await flushQueue(store);
    await saveStore({ queue: store.queue, stats: store.stats, lastError: store.lastError, lastSentAt: store.lastSentAt, lastCrawl: store.lastCrawl });
    updateBadge(store);
  });

chrome.runtime.onMessage.addListener((message: Message | { type: 'flush' }, _sender, sendResponse) => {
  switch (message.type) {
    case 'import':
      void sendPayload({
        site: message.site,
        pageUrl: message.pageUrl,
        extVersion: EXT_VERSION,
        parserVersion: message.parserVersion,
        items: message.items,
        lastPage: message.lastPage,
      }).then((items) => sendResponse({ items }));
      return true; // 応答を非同期で返す（段階2でページへの目印に使う）
    case 'health':
      void (async () => {
        const health = { at: nowJst(), ok: message.ok, site: message.site, pageUrl: message.pageUrl, count: message.count, reason: message.reason };
        await saveStore({ health });
        updateBadge(await loadStore());
        if (!message.ok && !message.blocked) await reportError(message);
      })();
      return false;
    case 'token':
      void (async () => {
        const { tokens } = await loadStore();
        const next = { ...tokens };
        if (message.token) next[message.env] = message.token;
        else delete next[message.env];
        await saveStore({ tokens: next });
      })();
      return false;
    case 'flush':
      void retryQueue().then(() => sendResponse({ done: true }));
      return true;
    case 'patrol':
      void loadPatrol().then(sendResponse);
      return true;
  }
});

void loadStore().then(updateBadge);
