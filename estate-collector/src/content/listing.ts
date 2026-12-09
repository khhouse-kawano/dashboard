/**
 * ポータルの一覧ページでだけ動く（manifest の matches で絞る）。表示中のページの DOM を読み、background へ渡す。
 *
 * ⚠️ 絶対に守ること：ページを移動しない・裏で読みに行かない（fetch／XHR／iframe）・自動で再読み込みしない。
 *   ここでするのは「人が開いたページを読む」ことだけ。送るのは background（自社の API だけ）。
 */
import { parserFor } from '../parsers';
import { checkHealth } from '../shared/health';
import type { Message } from '../shared/types';

/** DOM が描き直されてから読むまで待つ時間。写真のスライドなどで描き直しが止まらなくても MAX_WAIT_MS で読む */
const SETTLE_MS = 1500;
const MAX_WAIT_MS = 5000;

const parser = parserFor(location.hostname);

if (parser) {
  let pageUrl = location.href;
  let sent = new Set<string>();
  let timer: number | undefined;
  let firstChangeAt = 0;
  let lastHealth = '';

  const send = (message: Message) => {
    chrome.runtime.sendMessage(message).catch(() => {
      // 拡張機能を入れ直した直後など。次に読んだときにまた送る
    });
  };

  const scan = () => {
    // 同じタブの中で一覧の URL が変わったら（サイト内の画面の切り替え）、別のページとして数え直す
    if (location.href !== pageUrl) {
      pageUrl = location.href;
      sent = new Set();
    }
    firstChangeAt = 0;
    const result = parser.parse(document);
    const reason = checkHealth(result);
    // 状態が変わったときだけ知らせる
    const health = `${pageUrl} ${reason}`;
    if (health !== lastHealth) {
      lastHealth = health;
      send({ type: 'health', ok: reason === '', site: parser.site, pageUrl, count: result.items.length, reason });
    }

    const fresh = result.items.filter((i) => !sent.has(i.siteListingId));
    if (fresh.length === 0) return;
    fresh.forEach((i) => sent.add(i.siteListingId));
    send({ type: 'import', site: parser.site, pageUrl, parserVersion: parser.parserVersion, items: fresh });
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
