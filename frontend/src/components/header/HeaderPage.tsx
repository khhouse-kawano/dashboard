import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthContext from '../../context/AuthContext';
import { canOpenScreen } from './headerScreens';
import { useMenuItems } from '../menu/useMenuItems';
import type { HeaderScreen } from './headerScreens';

/**
 * ヘッダーのメニューの画面を、ページとして描く枠（v2.2.241 新規）。⚠️ App.tsx のルートが headerScreens.tsx の1件ごとに使う。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 本文は高さを決めて中でスクロールする（⚠️ 高さは画面の上のラベルの高さ --pl-h も引く）。
 *   ⚠️ v2.2.342 画面の名前は画面の上のラベル（App.tsx の MenuPageLabel）に出す。ここの見出し（.hp_head）はメニューに無い画面の名前と link のボタンだけ。
 *   ⚠️ v2.2.240 までの全画面モーダルの Modal.Body と同じ作り（⚠️ 各画面の表の見出しの固定・height: 100% がそのまま効く）。
 *   ⚠️ 各画面の注記に残っている「Header.tsx の全画面モーダル」「isFullscreenMenu」「Modal.Body は p-0」は、
 *     ⚠️ v2.2.241 からはこの本文（.hp_body。padded の無い画面は余白なし）のこと。⚠️ 余白は今も各画面が自分で持つ。
 * ⚠️ 見られない人（allow が false）には案内だけ出し、⚠️ 画面の部品を描かない（⚠️ データも取りに行かない）。
 *   ⚠️ URL を直接打って開いた場合のため。⚠️ メニューには最初から出していない。
 * ⚠️ 閉じるボタンは無い（ページなので、ほかのメニュー・ブラウザの「戻る」で移る）。
 * ⚠️ .hp_page の data-title は業務ガイドが「いま開いている画面」として読む（guideScreens.ts の openScreenLabel）。⚠️ 名前を変えない。
 * ─────────────────────────────────────────────
 */
const HeaderPage = ({ screen }: { screen: HeaderScreen }) => {
    const { authority, category, staffId } = useContext(AuthContext);
    const navigate = useNavigate();
    const allowed = canOpenScreen(screen, { authority, category, staffId });

    // ⚠️ v2.2.342 画面の名前は、画面の上のラベル（App.tsx の MenuPageLabel。「見出し　メニュー名」）に出す。
    //   ⚠️ ここで出すのはメニューに無い画面（広告費シミュレーター）の名前と、ほかの画面へのボタン（link）だけ
    const menuItems = useMenuItems(category);
    const inMenu = menuItems.some((i) => i.path === screen.path);
    const title = screen.label ?? screen.item;
    const showHead = !inMenu || (allowed && screen.link !== undefined);

    const body = !allowed
        ? <div className="hp_notice">この画面を見る権限がありません。</div>
        : screen.render
            ? screen.render()
            : <div className="hp_notice">現在、{screen.item} のコンポーネントを準備中です。</div>;

    return (
        <div className="content hp_page" data-title={title}>
            <style>{`
                .content.hp_page { height: calc(100vh - var(--header-h, 30px) - 6px - var(--pl-h, 0px)); overflow: hidden; }
                .hp_head { flex: none; display: flex; align-items: center; flex-wrap: wrap; gap: 6px 12px; padding: 8px 16px 6px;
                           font-size: 15px; color: #6c757d; }
                .hp_title { font-size: 15px; font-weight: 700; color: #6c757d; margin: 0; display: inline-flex; align-items: center; }
                .hp_link { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; }
                .hp_body { flex: 1 1 auto; min-height: 0; overflow: auto; }
                .hp_body.is_padded { padding: 8px 16px 16px; }
                .hp_notice { font-size: 13px; color: #6c757d; text-align: center; padding: 32px 16px; }
            `}</style>
            {showHead && <div className="hp_head">
                {!inMenu && <h1 className="hp_title">{title}</h1>}
                {allowed && screen.link && (
                    <button type="button" className="btn btn-sm btn-outline-secondary hp_link" onClick={() => navigate(screen.link!.path)}>
                        <i className={screen.link.icon} aria-hidden="true" />
                        {screen.link.label}
                    </button>
                )}
            </div>}
            <div className={`hp_body${screen.padded ? ' is_padded' : ''}`}>{body}</div>
        </div>
    );
};

export default HeaderPage;
