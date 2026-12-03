import React, { useEffect, useRef, useState } from 'react';
import { clampMenuWidth, MENU_WIDTH, useMenuLayout } from './menuLayout';

/**
 * PC 用の左のメニューの外枠（v2.2.339）。App.tsx の .modal_menu を置き換える。
 *
 * ⚠️ 右の端のつまみをドラッグして幅を変える（160〜360px）。離したときに保存する（ユーザーごと。user_state の menu.width）。
 * ⚠️ アイコンだけの表示（ヘッダーの ≡）では 56px にし、つまみは出さない。
 * ⚠️ 幅は CSS 変数 --menu-w に入れる。右側の画面（SearchBox.css の .content）がこれで幅を合わせる。
 *   ⚠️ ドラッグ中も変数を動かす（右側も一緒に動く）。⚠️ スマホではこの枠は出さない（index.css の .modal_menu）。
 */
const MenuShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { collapsed, width, setWidth, shown } = useMenuLayout();
    const [drag, setDrag] = useState<number | null>(null);
    const startRef = useRef({ x: 0, w: 0 });
    const current = drag ?? shown;

    useEffect(() => {
        document.documentElement.style.setProperty('--menu-w', `${current}px`);
    }, [current]);

    // ⚠️ この枠が無くなったら（ログイン画面・トップ）既定に戻す
    useEffect(() => () => { document.documentElement.style.removeProperty('--menu-w'); }, []);

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        e.preventDefault();
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        startRef.current = { x: e.clientX, w: width };
        setDrag(width);
    };
    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (drag === null) return;
        setDrag(clampMenuWidth(startRef.current.w + e.clientX - startRef.current.x));
    };
    const onPointerUp = () => {
        if (drag === null) return;
        setWidth(drag);
        setDrag(null);
    };
    const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'ArrowLeft') setWidth(clampMenuWidth(width - 10));
        if (e.key === 'ArrowRight') setWidth(clampMenuWidth(width + 10));
    };

    return (
        <div className="modal_menu" style={{ width: current }}>
            {children}
            {!collapsed && (
                <div
                    className={`mn_resizer${drag !== null ? ' is_drag' : ''}`}
                    role="separator"
                    aria-orientation="vertical"
                    aria-label="メニューの幅（ドラッグ・左右の矢印キーで変える）"
                    aria-valuemin={MENU_WIDTH.min}
                    aria-valuemax={MENU_WIDTH.max}
                    aria-valuenow={current}
                    tabIndex={0}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                    onKeyDown={onKeyDown}
                    onDoubleClick={() => setWidth(MENU_WIDTH.default)}
                    title="ドラッグで幅を変える（ダブルクリックで元の幅）"
                />
            )}
        </div>
    );
};

export default MenuShell;
