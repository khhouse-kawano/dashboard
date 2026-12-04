import React, { useCallback, useContext, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import '../SearchBox.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import AuthContext from '../../context/AuthContext';
import Logo from '../../assets/images/logo.png';
import Estate from '../Estate';
import { useIsSp } from '../../utils/isSp';
import { useUserState } from '../../shared/userState/UserStateProvider';
import GuideSearch from './GuideSearch';
import MenuNav from './MenuNav';
import { useMenuBadges } from './useMenuBadges';
import { useMenuItems } from './useMenuItems';
import { useMenuLayout } from './menuLayout';
import { findMenuItem, isMenuItemActive, menuPathOf } from './menuMatch';
import { useBookmarks } from './BookmarkProvider';
import { useFrequentScreens } from './useFrequentScreens';
import { MN_CSS } from './menuStyle';
import { COMPETITOR_HEADING, SYSTEM_HEADING } from './menuDefaults';
import { CATEGORY_MARK } from './categoryMark';
import type { MenuDef } from './menuDefaults';
import { HEADER_SCREENS, canOpenScreen } from '../header/headerScreens';

/**
 * 左のメニュー（v2.2.339 で components/Menu.tsx を分けて作り直した）。
 *
 * ─────────────────────────────────────────────
 *   menuDefaults.ts  … 項目（⚠️ ここが正。表 menu_item はここから SQL を出す）
 *   useMenuItems.ts  … ② の GET menu_items で項目を読む（届かないときは menuDefaults）
 *   useMenuBadges.ts … 件数の札（未同期・来場未入力・失注未入力）
 *   MenuNav.tsx      … 見出し（開閉）と項目
 *   GuideSearch.tsx  … 業務ガイドを探す
 *   menuLayout.ts    … 幅・アイコンだけの表示（ユーザーごと）。MenuShell.tsx が幅のつまみと --menu-w を受け持つ
 *   menuStyle.ts     … 見た目（紺の背景・白い文字）
 *   menuMatch.ts     … いまの URL がどの項目か（選ばれた表示・画面の上のラベル。v2.2.342）
 *   BookmarkProvider.tsx … ブックマーク（いちばん上の見出し「ブックマーク」・画面の上のラベルの☆。v2.2.342）
 *   useFrequentScreens.ts … ブックマークの中の「よく使う画面」（直近90日によく開いた画面。v2.2.351）
 *   MenuPageLabel.tsx    … 画面の上のラベル「見出し　メニュー名」（App.tsx。v2.2.342）
 * ⚠️ App.tsx で PC 用（MenuShell の中）とスマホ用（.modal_menu_sp）の2か所に置く。スマホ用は sp（アイコンだけにしない）。
 * ⚠️ 見出しの開閉はユーザーごと（user_state の menu.headings。{ 事業: { 見出し: 開いているか } }）。
 *   ⚠️ はじめは DEFAULT_CLOSED（他社動向・システム管理）以外が開いている。はじめの形と違う見出しだけを残す。
 * ⚠️ 権限（authority）とスマホで出すか（sp）は、ここで項目ごとに見る。
 * ⚠️ v2.2.340 ヘッダーのメニューから移した画面は、headerScreens.tsx の allow でも絞る（ヘッダーと同じ人だけに出す）。
 * ⚠️ v2.2.275 反響一覧の期間（startMonth / endMonth）を除いた URL で「選ばれた表示」を決める（menuPath）。
 * ─────────────────────────────────────────────
 */
type Props = {
    /** 再読み込みのたびに変わる数（件数の札を読み直す） */
    reloadKey?: number;
    /** スマホ用（アイコンだけの表示にしない） */
    sp?: boolean;
};

/** はじめは閉じている見出し（v2.2.340。ヘッダーのメニューから移した見出し。2026-12-03 の指示） */
const DEFAULT_CLOSED = [COMPETITOR_HEADING, SYSTEM_HEADING];

/** よく使う画面の数（ブックマーク済みを外す前。v2.2.351） */
const FREQUENT_TOP = 5;

/** ヘッダーのメニューから移した画面（URL で引く）。⚠️ 見られる人を headerScreens.tsx の allow で確かめるため */
const HEADER_SCREEN_BY_PATH = new Map(HEADER_SCREENS.filter((s) => s.path).map((s) => [s.path as string, s]));

const Menu: React.FC<Props> = ({ reloadKey = 0, sp = false }) => {
    const { authority, category, version, staffId, token } = useContext(AuthContext);
    const location = useLocation();
    const navigate = useNavigate();
    const isSp = useIsSp();
    const [estateId, setEstateId] = useState('');
    const menuPath = useMemo(() => menuPathOf(location.pathname, location.search), [location.pathname, location.search]);

    const allItems = useMenuItems(category);
    const items = useMemo(() => allItems.filter((i) => {
        if (i.authority && i.authority.length > 0 && !i.authority.includes(authority)) return false;
        if (isSp && i.sp === false) return false;
        // ⚠️ v2.2.340 ヘッダーから移した画面は、ヘッダーと同じ条件（headerScreens.tsx の allow。staff id・事業の条件もある）
        const screen = HEADER_SCREEN_BY_PATH.get(i.path);
        return screen === undefined || canOpenScreen(screen, { authority, category, staffId });
    }), [allItems, authority, category, staffId, isSp]);
    const badgeCounts = useMenuBadges(reloadKey);
    const { collapsed: savedCollapsed } = useMenuLayout();
    const collapsed = !sp && savedCollapsed;
    const [saved, setSaved] = useUserState('menu.headings', {});

    // ⚠️ 開閉を変えた見出しだけ残す（はじめの形と同じに戻したら消す）。はじめは DEFAULT_CLOSED 以外が開いている
    const isOpen = useCallback((heading: string) => saved[category]?.[heading] ?? !DEFAULT_CLOSED.includes(heading), [saved, category]);
    const onToggle = useCallback((heading: string) => {
        const mine = { ...(saved[category] ?? {}) };
        const next = !isOpen(heading);
        if (next === !DEFAULT_CLOSED.includes(heading)) delete mine[heading]; else mine[heading] = next;
        setSaved({ ...saved, [category]: mine });
    }, [saved, category, isOpen, setSaved]);

    const isActive = useCallback((item: MenuDef) => isMenuItemActive(item, menuPath), [menuPath]);

    // ⚠️ v2.2.342 ブックマーク（BookmarkProvider.tsx）。⚠️ 見られる項目（items）の中のものだけ、登録した順に出す
    const { paths: bookmarkPaths, isBookmarked, toggle: toggleBookmark } = useBookmarks();
    const bookmarks = useMemo(
        () => bookmarkPaths.map((p) => items.find((i) => i.path === p)).filter((i): i is MenuDef => i !== undefined),
        [bookmarkPaths, items]
    );

    /**
     * ⚠️ v2.2.351 よく使う画面（2026-12-04 の指示）。
     *   1. 直近90日によく開いた画面（useFrequentScreens。多い順）を、見られる項目（items）に当てはめる（トップ・メニューに無い画面は数えない。同じ項目は1回）
     *   2. 上位5つを取る（⚠️ FREQUENT_TOP）
     *   3. その中のブックマーク済みは出さない（⚠️ 下の順位から補わない。1つ登録済みなら4つ）
     *   ⚠️ どの項目かは menuMatch.ts の findMenuItem（画面の上のラベルと同じ決まり）。⚠️ 記録の path には ? から後ろが無い。
     */
    const frequentPaths = useFrequentScreens(token);
    const frequent = useMemo(() => {
        const top: MenuDef[] = [];
        for (const path of frequentPaths) {
            const item = findMenuItem(items, path);
            if (item !== undefined && !top.includes(item)) top.push(item);
            if (top.length === FREQUENT_TOP) break;
        }
        return top.filter((i) => !bookmarkPaths.includes(i.path));
    }, [frequentPaths, items, bookmarkPaths]);

    const badgesOf = useCallback((item: MenuDef): string[] => {
        if (category !== 'order') return [];
        if (item.key === 'list' && badgeCounts.sync > 0) return [`未同期 ${badgeCounts.sync}件`];
        if (item.key === 'database') {
            return [
                badgeCounts.cancel > 0 ? `来場未入力 ${badgeCounts.cancel}件` : '',
                badgeCounts.lost > 0 ? `失注未入力 ${badgeCounts.lost}件` : '',
            ].filter(Boolean);
        }
        return [];
    }, [category, badgeCounts]);

    const onNavigate = useCallback((path: string) => navigate(path, { state: { authority } }), [navigate, authority]);

    if (location.pathname === '/login' || location.pathname === '/home') return null;
    const mark = CATEGORY_MARK[category];

    return (
        <>
            <style>{MN_CSS}</style>
            <nav className={`mn_root${collapsed ? ' is_collapsed' : ''}`} aria-label="メニュー">
                {/* ⚠️ v2.2.340 PC はロゴをヘッダー（≡ の右。header/Header.tsx）へ移した。ここに出すのはスマホのメニューだけ */}
                {sp && (
                    <div className="mn_logo menuLogo" role="link" tabIndex={0} onClick={() => onNavigate('/home')}
                        onKeyDown={(e) => { if (e.key === 'Enter') onNavigate('/home'); }}>
                        <img src={Logo} alt="PG-CLOUDダッシュボード" />
                        <div className="mn_ver">ver{version}{mark && <span className={mark.className}>{mark.label}</span>}</div>
                    </div>
                )}
                {!collapsed && <GuideSearch isSp={isSp} closeKey={`${menuPath}|${category}`} />}
                <MenuNav items={items} bookmarks={bookmarks} frequent={frequent} collapsed={collapsed} isOpen={isOpen} onToggle={onToggle} isActive={isActive}
                    badgesOf={badgesOf} onNavigate={onNavigate} isBookmarked={isBookmarked} onToggleBookmark={toggleBookmark} />
            </nav>
            <Estate estateId={estateId} setEstateId={setEstateId} />
        </>
    );
};

export default Menu;
