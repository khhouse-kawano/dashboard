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
import { MN_CSS } from './menuStyle';
import type { MenuDef } from './menuDefaults';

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
 * ⚠️ App.tsx で PC 用（MenuShell の中）とスマホ用（.modal_menu_sp）の2か所に置く。スマホ用は sp（アイコンだけにしない）。
 * ⚠️ 見出しの開閉はユーザーごと（user_state の menu.headings。{ 事業: { 見出し: false } }。はじめは全部開いている）。
 * ⚠️ 権限（authority）とスマホで出すか（sp）は、ここで項目ごとに見る。
 * ⚠️ v2.2.275 反響一覧の期間（startMonth / endMonth）を除いた URL で「選ばれた表示」を決める（menuPath）。
 * ─────────────────────────────────────────────
 */
type Props = {
    /** 再読み込みのたびに変わる数（件数の札を読み直す） */
    reloadKey?: number;
    /** スマホ用（アイコンだけの表示にしない） */
    sp?: boolean;
};

const CATEGORY_MARK: Record<string, { label: string; className: string }> = {
    order: { label: '注文営業', className: 'text-white bg-primary rounded px-2 py-0 ms-1' },
    spec: { label: '建売営業', className: 'text-white bg-success rounded px-2 py-0 ms-1' },
    used: { label: '中古リノベ', className: 'text-white bg-warning rounded px-2 py-0 ms-1' },
    realty: { label: '不動産企画係', className: 'text-white bg-info rounded px-2 py-0 ms-1' },
};

const Menu: React.FC<Props> = ({ reloadKey = 0, sp = false }) => {
    const { authority, category, version } = useContext(AuthContext);
    const location = useLocation();
    const navigate = useNavigate();
    const isSp = useIsSp();
    const [estateId, setEstateId] = useState('');
    const menuPath = useMemo(() => {
        const params = new URLSearchParams(location.search);
        params.delete('startMonth');
        params.delete('endMonth');
        const rest = params.toString();
        return `${location.pathname}${rest === '' ? '' : `?${rest}`}`;
    }, [location.pathname, location.search]);

    const allItems = useMenuItems(category);
    const items = useMemo(() => allItems.filter((i) =>
        (!i.authority || i.authority.length === 0 || i.authority.includes(authority)) && (!isSp || i.sp !== false)), [allItems, authority, isSp]);
    const badgeCounts = useMenuBadges(reloadKey);
    const { collapsed: savedCollapsed } = useMenuLayout();
    const collapsed = !sp && savedCollapsed;
    const [closed, setClosed] = useUserState('menu.headings', {});

    const isOpen = useCallback((heading: string) => closed[category]?.[heading] !== false, [closed, category]);
    const onToggle = useCallback((heading: string) => {
        const mine = { ...(closed[category] ?? {}) };
        if (mine[heading] === false) delete mine[heading]; else mine[heading] = false;
        setClosed({ ...closed, [category]: mine });
    }, [closed, category, setClosed]);

    const isActive = useCallback((item: MenuDef) => {
        if (item.match && item.match.length > 0) return item.match.some((p) => menuPath.includes(p));
        return item.exact === false ? menuPath.includes(item.path) : menuPath === item.path;
    }, [menuPath]);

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
                {collapsed ? (
                    <div className="mn_logo_mini" role="link" tabIndex={0} title="事業を選ぶ（トップ）" onClick={() => onNavigate('/home')}
                        onKeyDown={(e) => { if (e.key === 'Enter') onNavigate('/home'); }}>D</div>
                ) : (
                    <div className="mn_logo menuLogo" role="link" tabIndex={0} onClick={() => onNavigate('/home')}
                        onKeyDown={(e) => { if (e.key === 'Enter') onNavigate('/home'); }}>
                        <img src={Logo} alt="PG-CLOUDダッシュボード" />
                        <div className="mn_ver">ver{version}{mark && <span className={mark.className}>{mark.label}</span>}</div>
                    </div>
                )}
                {!collapsed && <GuideSearch isSp={isSp} closeKey={`${menuPath}|${category}`} />}
                <MenuNav items={items} collapsed={collapsed} isOpen={isOpen} onToggle={onToggle} isActive={isActive} badgesOf={badgesOf} onNavigate={onNavigate} />
            </nav>
            <Estate estateId={estateId} setEstateId={setEstateId} />
        </>
    );
};

export default Menu;
