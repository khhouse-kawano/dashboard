import { useUserState } from '../../shared/userState/UserStateProvider';

/**
 * 左のメニューの幅とアイコンだけの表示（v2.2.339）。⚠️ どちらもユーザーごとに残す（user_state の menu.width・menu.collapsed）。
 *
 * ⚠️ 幅はメニューの右の端をドラッグして変える（MenuShell.tsx）。⚠️ ヘッダーの左上の ≡ でアイコンだけにする（Header.tsx）。
 * ⚠️ 右側の画面は CSS 変数 --menu-w で幅を合わせる（index.css の .modal_menu・SearchBox.css の .content）。PC だけ（スマホは今までどおり）。
 */
export const MENU_WIDTH = { min: 160, max: 360, default: 200, collapsed: 56 };

export const clampMenuWidth = (w: number): number =>
    Number.isFinite(w) ? Math.min(MENU_WIDTH.max, Math.max(MENU_WIDTH.min, Math.round(w))) : MENU_WIDTH.default;

export const useMenuLayout = () => {
    const [collapsed, setCollapsed] = useUserState('menu.collapsed', false);
    const [savedWidth, setWidth] = useUserState('menu.width', MENU_WIDTH.default);
    const width = clampMenuWidth(savedWidth);
    return { collapsed: collapsed === true, setCollapsed, width, setWidth, shown: collapsed === true ? MENU_WIDTH.collapsed : width };
};
