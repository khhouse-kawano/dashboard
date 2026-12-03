import type { MenuDef } from './menuDefaults';

/**
 * いまの URL が左のメニューのどの項目かを決める（v2.2.342。Menu.tsx の「選ばれた表示」から分けた）。
 *
 * ⚠️ 左のメニュー（Menu.tsx）と、画面の上のラベル（MenuPageLabel.tsx）が同じ決まりで使う。⚠️ 片方だけ直さない。
 * ⚠️ v2.2.275 反響一覧の期間（startMonth / endMonth）を除いた URL で決める。
 */

/** 期間を除いた URL（path ＋ 残りの ?…） */
export const menuPathOf = (pathname: string, search: string): string => {
    const params = new URLSearchParams(search);
    params.delete('startMonth');
    params.delete('endMonth');
    const rest = params.toString();
    return `${pathname}${rest === '' ? '' : `?${rest}`}`;
};

/** 項目が「選ばれた表示」か。⚠️ match があればそれを含むか、無ければ exact（既定 true）で path と比べる */
export const isMenuItemActive = (item: MenuDef, menuPath: string): boolean => {
    if (item.match && item.match.length > 0) return item.match.some((p) => menuPath.includes(p));
    return item.exact === false ? menuPath.includes(item.path) : menuPath === item.path;
};

/**
 * いまの画面の項目を1つ選ぶ。⚠️ 無ければ undefined（トップ・メニューに無い画面）。
 * ⚠️ path が URL と同じ項目 → path が URL の先頭と同じ項目（長い順）→ 選ばれた表示の項目、の順に探す。
 *   ⚠️ match が広い項目（全社報告用フォーマットは /quarterSummary も含む）より、その画面そのものの項目を先にする。
 */
export const findMenuItem = (items: MenuDef[], menuPath: string): MenuDef | undefined => {
    const exact = items.find((i) => i.path === menuPath);
    if (exact) return exact;
    const pathname = menuPath.split('?')[0];
    const byPrefix = items
        .filter((i) => i.path === pathname || (i.path.includes('?') && menuPath.startsWith(i.path)))
        .sort((a, b) => b.path.length - a.path.length)[0];
    if (byPrefix) return byPrefix;
    return items.find((i) => isMenuItemActive(i, menuPath));
};
