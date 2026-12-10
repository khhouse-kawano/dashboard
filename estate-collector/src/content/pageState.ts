/**
 * 0.5.0（v2.2.376）このページを送り終えたかの印。巡回スクリプト（portal-crawl の worker.ps1）が見て、送り終えたら次のページへ進む。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 印は <html> の data 属性：
 *   data-ec-url    印を付けたページの URL（巡回スクリプトは今の URL と同じときだけ信じる）
 *   data-ec-state  reading（読んでいる）／sending（送っている）／done（全部送れた）／error（送れなかった物件がある）／empty（物件が無い）／blocked（認証などの画面）
 *   data-ec-items  ページから読めた物件の数　data-ec-sent  ② が受け取った物件の数
 * ⚠️ 印を付けるだけ。ページを動かしたり、読みに行ったりはしない（listing.ts の決まり）。
 * ─────────────────────────────────────────────
 */
export type PageState = 'reading' | 'sending' | 'done' | 'error' | 'empty' | 'blocked';

export const setPageState = (url: string, state: PageState, items: number, sent: number): void => {
  const el = document.documentElement;
  el.dataset.ecUrl = url;
  el.dataset.ecState = state;
  el.dataset.ecItems = String(items);
  el.dataset.ecSent = String(sent);
};
