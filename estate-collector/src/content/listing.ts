/**
 * ポータルの一覧ページでだけ動く（manifest の matches で絞る）。表示中のページの DOM を読み、background へ渡す。
 * v2.2.364 ② の応答（物件ごとの new／updated／same）で、各物件に目印を重ねる（marks.ts）。
 * v2.2.376 ページ送りから読んだ最後のページ番号（lastPage）も一緒に送る（② が巡回の終わりを確かめる）。
 * 0.5.0（v2.2.376）送り終えたかの印を <html> に付ける（pageState.ts。巡回スクリプトが見て次のページへ進む）。
 *
 * ⚠️ 絶対に守ること：ページを移動しない・裏で読みに行かない（fetch／XHR／iframe）・自動で再読み込みしない。
 *   ここでするのは「人が開いたページを読む」ことと、目印の見た目を足すことだけ。送るのは background（自社の API だけ）。
 */
import { parserFor } from '../parsers';
import { checkHealth } from '../shared/health';
import type { ItemResult, Message } from '../shared/types';
import { applyMarks } from './marks';
import { setPageState } from './pageState';

/** DOM が描き直されてから読むまで待つ時間。写真のスライドなどで描き直しが止まらなくても MAX_WAIT_MS で読む */
const SETTLE_MS = 1500;
const MAX_WAIT_MS = 5000;

const parser = parserFor(location.hostname);

if (parser) {
  let pageUrl = location.href;
  let sent = new Set<string>();
  /** このページで ② から返ってきた物件ごとの結果（描き直されても目印を付け直す） */
  let results = new Map<string, ItemResult>();
  let timer: number | undefined;
  let firstChangeAt = 0;
  let lastHealth = '';
  /** このページで送っている途中の数・送れなかった物件があるか・② が受け取った物件の数 */
  let pending = 0;
  let failed = false;
  let accepted = 0;
  let itemCount = 0;

  /** 送り終えたかの印を付け直す（⚠️ 送っている途中があれば sending、全部返ってきたら done／error） */
  const markState = () => setPageState(pageUrl, pending > 0 ? 'sending' : failed ? 'error' : 'done', itemCount, accepted);

  const send = <T = unknown>(message: Message): Promise<T | undefined> =>
    chrome.runtime.sendMessage(message).catch(() => undefined); // 拡張機能を入れ直した直後など。次に読んだときにまた送る

  const scan = () => {
    // 同じタブの中で一覧の URL が変わったら（サイト内の画面の切り替え）、別のページとして数え直す
    if (location.href !== pageUrl) {
      pageUrl = location.href;
      sent = new Set();
      results = new Map();
      pending = 0;
      failed = false;
      accepted = 0;
    }
    firstChangeAt = 0;
    const result = parser.parse(document);
    const reason = checkHealth(result);
    // 状態が変わったときだけ知らせる
    const health = `${pageUrl} ${reason}`;
    if (health !== lastHealth) {
      lastHealth = health;
      void send({
        type: 'health', ok: reason === '', blocked: Boolean(result.blockedReason), site: parser.site, pageUrl,
        parserVersion: parser.parserVersion, count: result.items.length, reason,
      });
    }
    applyMarks(result.marks, results);
    itemCount = result.items.length;
    if (result.blockedReason) { setPageState(pageUrl, 'blocked', 0, 0); return; }
    if (itemCount === 0 && sent.size === 0) { setPageState(pageUrl, 'empty', 0, 0); return; }

    const fresh = result.items.filter((i) => !sent.has(i.siteListingId));
    if (fresh.length === 0) { markState(); return; }
    fresh.forEach((i) => sent.add(i.siteListingId));
    const forUrl = pageUrl;
    pending += 1;
    markState();
    void send<{ items: ItemResult[] | null }>({
      type: 'import', site: parser.site, pageUrl, parserVersion: parser.parserVersion, items: fresh, lastPage: result.lastPage ?? null,
    })
      .then((response) => {
        if (forUrl !== pageUrl) return;
        pending -= 1;
        if (!response?.items) { failed = true; markState(); return; }
        accepted += response.items.length;
        markState();
        response.items.forEach((r) => results.set(r.id, r));
        applyMarks(parser.parse(document).marks, results);
      });
  };

  const schedule = () => {
    const now = Date.now();
    if (firstChangeAt === 0) firstChangeAt = now;
    window.clearTimeout(timer);
    timer = window.setTimeout(scan, Math.max(0, Math.min(SETTLE_MS, firstChangeAt + MAX_WAIT_MS - now)));
  };

  schedule();
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
}
