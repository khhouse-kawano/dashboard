import React, { useContext, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import AuthContext from '../../context/AuthContext';
import PageLabel from '../../shared/ui/PageLabel';
import ClaudeSpark from '../header/claude/ClaudeSpark';
import { useBookmarks } from './BookmarkProvider';
import { isClaudeSpark } from './menuDefaults';
import { findMenuItem, menuPathOf } from './menuMatch';
import { useMenuItems } from './useMenuItems';

/**
 * 画面の上のラベル（v2.2.342 新規）。いまの URL の左のメニューの項目（menu_item）から「見出し　メニュー名」と☆を出す。
 *
 * ─────────────────────────────────────────────
 * ⚠️ App.tsx で1回だけ、ページ（Routes）のすぐ上に置く。⚠️ 各画面に置かない。
 * ⚠️ 項目は ② の menu_items（届かないときは menuDefaults.ts）。どの項目かは menuMatch.ts の findMenuItem（左のメニューの選ばれた表示と同じ決まり）。
 * ⚠️ メニューに無い画面（トップ・ログイン・広告費シミュレーターなど）では何も出さない。
 * ⚠️ 出している高さを --pl-h に入れる（HeaderPage.tsx などの高さの計算に使う。出さないとき・スマホは 0px）。
 * ⚠️ スマホは画面の上の帯（≡ の右）に重ねて出す（.pl_fixed_sp。PageLabel.tsx の CSS）。
 * ─────────────────────────────────────────────
 */
const MenuPageLabel: React.FC = () => {
    const { category } = useContext(AuthContext);
    const location = useLocation();
    const items = useMenuItems(category);
    const { isBookmarked, toggle } = useBookmarks();
    const item = useMemo(() => findMenuItem(items, menuPathOf(location.pathname, location.search)), [items, location.pathname, location.search]);
    const ref = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const root = document.documentElement;
        const el = ref.current;
        if (!item || !el) { root.style.setProperty('--pl-h', '0px'); return undefined; }
        // ⚠️ スマホは上の帯に重ねている（position: fixed。PageLabel.tsx の .pl_fixed_sp）ので場所を取らない＝ 0
        const apply = () => root.style.setProperty('--pl-h', `${getComputedStyle(el).position === 'fixed' ? 0 : el.offsetHeight}px`);
        apply();
        const observer = new ResizeObserver(apply);
        observer.observe(el);
        return () => { observer.disconnect(); root.style.setProperty('--pl-h', '0px'); };
    }, [item]);

    if (!item) return null;
    const icon = isClaudeSpark(item.icon) ? <ClaudeSpark size={14} /> : <i className={`fa-solid ${item.icon}`} />;
    return (
        <div ref={ref} className="pl_fixed_sp">
            <PageLabel
                heading={item.heading}
                label={item.label}
                icon={icon}
                bookmarked={isBookmarked(item.path)}
                onToggleBookmark={() => toggle(item)}
            />
        </div>
    );
};

export default MenuPageLabel;
