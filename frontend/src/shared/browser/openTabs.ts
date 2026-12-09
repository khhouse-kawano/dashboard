/**
 * いくつものページを新しいタブでまとめて開く（v2.2.367 新規。土地情報の「選んだ物件をまとめて開く」から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 人がボタンを押したときだけ呼ぶこと（ブラウザは押した操作のあとの window.open しか許さない）。
 * ⚠️ 2つ目からはブラウザのポップアップの止め（ブロック）にかかることがある。止められた数を blocked で返すので、画面で「許可してください」と出す。
 *   ⚠️ noopener を window.open の3つ目に渡すと、開けても null が返って区別できない。開いたあとで opener を外す。
 * ⚠️ max を超える分は開かない（skipped）。一度に大量のタブを開いてブラウザを重くしないため。
 *
 * @example
 *   const r = openTabs(urls, 20);
 *   if (r.blocked > 0) alert('ポップアップを許可してください');
 * ─────────────────────────────────────────────
 */
export interface OpenTabsResult {
    opened: number;
    blocked: number;
    skipped: number;
}

export const openTabs = (urls: string[], max = 20): OpenTabsResult => {
    const list = Array.from(new Set(urls.filter((u) => /^https?:\/\//.test(u))));
    let opened = 0;
    let blocked = 0;
    list.slice(0, max).forEach((url) => {
        const w = window.open(url, '_blank');
        if (w) {
            w.opener = null;
            opened += 1;
        } else {
            blocked += 1;
        }
    });
    return { opened, blocked, skipped: Math.max(0, list.length - max) };
};
