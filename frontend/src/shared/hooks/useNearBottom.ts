import { RefObject, useCallback, useEffect, useRef } from 'react';
import { pageDistanceToBottom } from '../browser/pageScroller';

/**
 * スクロールが下の端に近づいたら onReach を呼ぶ（v2.2.312 新規。一覧を「下までスクロールしたら続きを読む」画面で共通に使う）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 2つの形がある。
 *   ・ref を渡す … その要素（overflow: auto の表の枠）のスクロールを見る。⚠️ 返す onScroll をその要素に付けること
 *   ・ref を渡さない … ページ全体のスクロールを見る（自分で scroll の待ち受けを付け外しする）。
 *     ⚠️ v2.2.369 PC はページの枠（.pl_main）、スマホは window（shared/browser/pageScroller.ts が決める）。
 * ⚠️ enabled が false のあいだは呼ばない（読み込み中・続きが無いとき）。
 * ⚠️ recheck を渡すと、その値が変わったとき（読み終わった・件数が変わった）にも確かめる。
 *   ⚠️ 表が1画面に収まって下の端が見えたままだと、スクロールが起きず続きを読めないため。
 *   ⚠️ 渡さなければ、スクロールしたときだけ確かめる（以前の画面の動きのまま）。
 * ⚠️ margin（px）は「下の端からこの高さまで近づいたら」。画面ごとに今までの値を渡す（既定 200）。
 *
 * @example 表の枠
 *   const scrollRef = useRef<HTMLDivElement>(null);
 *   const { onScroll } = useNearBottom({ ref: scrollRef, enabled: !loading && hasMore, onReach: loadMore, recheck: [loading, rows.length] });
 *   <div ref={scrollRef} style={{ overflow: 'auto' }} onScroll={onScroll}>…</div>
 * @example 画面全体
 *   useNearBottom({ margin: 100, enabled: true, onReach: () => setLimit((n) => n + 15) });
 * ─────────────────────────────────────────────
 */
export interface NearBottomOptions {
    ref?: RefObject<HTMLElement | null>;
    margin?: number;
    enabled: boolean;
    onReach: () => void;
    recheck?: unknown[];
}

export const useNearBottom = ({ ref, margin = 200, enabled, onReach, recheck }: NearBottomOptions) => {
    // ⚠️ 最新の値を ref で持つ（待ち受けを付け直さずに、いつも今の enabled・onReach で判定する）
    const latest = useRef({ enabled, onReach, margin });
    latest.current = { enabled, onReach, margin };

    const check = useCallback(() => {
        const { enabled: on, onReach: reach, margin: m } = latest.current;
        if (!on) return;
        if (ref) {
            const el = ref.current;
            if (el && el.scrollHeight - el.scrollTop - el.clientHeight < m) reach();
            return;
        }
        if (pageDistanceToBottom() <= m) reach();
    }, [ref]);

    // ページ全体のときだけ、自分で待ち受ける。⚠️ v2.2.369 枠（.pl_main）の scroll は window に届かないので、document で捕まえる（capture。window のスクロールも届く）
    useEffect(() => {
        if (ref) return undefined;
        document.addEventListener('scroll', check, true);
        return () => document.removeEventListener('scroll', check, true);
    }, [ref, check]);

    // recheck が変わったときにも確かめる（⚠️ 渡されたときだけ）
    const recheckKey = recheck === undefined ? null : JSON.stringify(recheck);
    useEffect(() => {
        if (recheckKey !== null) check();
    }, [recheckKey, check]);

    return { onScroll: check, check };
};
