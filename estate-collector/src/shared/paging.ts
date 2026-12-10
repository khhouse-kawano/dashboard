/**
 * 一覧のページ番号と最後のページ（v2.2.376）。② が「一覧を1ページ目から最後まで見たか」を確かめるのに使う。
 * ⚠️ 読むのは表示中のページのページ送り（リンクと番号の文字）だけ。ページを動かしたり、ほかのページを読みに行ったりはしない。
 * ⚠️ ページ番号の読み方は ② の features/estateDb/crawl.ts の listPageOf と同じ（アットホーム /pageN/、SUUMO・HOME'S ?page=N）。
 */

/** URL のページ番号（無ければ 1） */
export const pageFromUrl = (href: string): number => {
  try {
    const url = new URL(href);
    const q = url.searchParams.get('page');
    if (q !== null && /^\d+$/.test(q)) return Number(q);
    const p = url.pathname.match(/\/page(\d+)\/?$/);
    return p ? Number(p[1]) : 1;
  } catch {
    return 1;
  }
};

/** ページ送りの中の、リンクの URL と番号の文字からいちばん大きいページ番号（無ければ 0） */
export const maxPageIn = (root: ParentNode | null, hrefPattern: RegExp): number => {
  if (!root) return 0;
  let max = 0;
  for (const a of root.querySelectorAll('a[href]')) {
    const m = (a.getAttribute('href') ?? '').match(hrefPattern);
    if (m) max = Math.max(max, Number(m[1]));
  }
  for (const el of root.querySelectorAll('a, li, span')) {
    const t = (el.textContent ?? '').trim();
    if (/^\d{1,4}$/.test(t)) max = Math.max(max, Number(t));
  }
  return max;
};

/**
 * 最後のページ番号。ページ送りから読めなければ、1ページに収まっている（総件数 ≦ そのページの件数）ときだけ 1、それ以外は null。
 * ⚠️ 今のページの番号より小さくはしない（最後のページにはその先のリンクが無い）。
 */
export const lastPageOf = (current: number, maxInPaging: number, totalHits: number | null | undefined, cardCount: number): number | null => {
  if (maxInPaging > 0) return Math.max(current, maxInPaging);
  if (current === 1 && cardCount > 0 && totalHits !== null && totalHits !== undefined && totalHits <= cardCount) return 1;
  return null;
};
