import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

/**
 * 要素が画面に見えたら true にする（v2.2.352 新規。チームサマリーの反響MAP で、見えるまで読み込まないために作った）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 一度見えたら true のまま（スクロールで外れても読み直さない）。
 * ⚠️ スクロールの枠の中にあるとき（チームサマリーの ts_scroll など）は root にその枠を渡す。
 *   ⚠️ margin（見える少し前に true にする幅。既定 200px）は root の枠に対して効く（渡さないと画面全体に対して効き、枠の中では先読みにならない）。
 * ⚠️ active が false のあいだは見張らない（上の部品が読み込み中で高さが小さく、一時的に見えてしまうのを数えないため）。
 * ⚠️ IntersectionObserver が無いブラウザでは、はじめから true。
 *
 * @example
 *   const ref = useRef<HTMLDivElement>(null);
 *   const seen = useInView(ref, { root: scrollRef });
 *   const map = useLeadMapPoints(params, { enabled: seen });
 * ─────────────────────────────────────────────
 */
type Options = { root?: RefObject<Element | null>; margin?: number; active?: boolean };

export const useInView = (ref: RefObject<Element | null>, { root, margin = 200, active = true }: Options = {}): boolean => {
    const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined');
    useEffect(() => {
        const el = ref.current;
        if (seen || !active || !el) return undefined;
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((e) => e.isIntersecting)) setSeen(true);
        }, { root: root?.current ?? null, rootMargin: `${margin}px 0px` });
        observer.observe(el);
        return () => observer.disconnect();
    }, [ref, root, margin, active, seen]);
    return seen;
};
