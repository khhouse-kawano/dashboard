/**
 * ページの縦スクロールを受け持つ枠（v2.2.369 新規）。
 *
 * ⚠️ PC（幅 769px 以上）は画面全体（window）をスクロールさせない（index.css）。左のメニューの右の枠（App.tsx の .pl_main）が
 *   「100vh − ヘッダー」の高さに固定され、はみ出す画面はこの枠の中でスクロールする。
 * ⚠️ スマホでは .pl_main は高さを決めておらず、今までどおり window がスクロールする。
 * ⚠️ 「画面全体のスクロール」を見る・動かす処理は、window ではなくここを通す（どちらがスクロールしているかをここで決める）。
 */
const PAGE_SCROLLER_SELECTOR = '.pl_main';

/** いまページをスクロールしている枠。PC では .pl_main、スマホ（枠がスクロールしない）では null（＝ window） */
export const pageScroller = (): HTMLElement | null => {
    const el = document.querySelector<HTMLElement>(PAGE_SCROLLER_SELECTOR);
    if (!el) return null;
    return /(auto|scroll)/.test(getComputedStyle(el).overflowY) ? el : null;
};

/** ページの下の端まで、あと何 px か */
export const pageDistanceToBottom = (): number => {
    const el = pageScroller();
    if (el) return el.scrollHeight - el.scrollTop - el.clientHeight;
    return document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
};

/** ページの一番上へ戻す */
export const scrollPageTop = (behavior: ScrollBehavior = 'smooth'): void => {
    const el = pageScroller();
    if (el) el.scrollTo({ top: 0, behavior });
    else window.scrollTo({ top: 0, behavior });
};
