import React, { useContext, useEffect, useRef } from 'react';
import { useIsSp } from '../../utils/isSp';
import AuthContext from '../../context/AuthContext';
import Logo from '../../assets/images/logo.png';
import { useGuideScreenReceiver } from '../guide/useGuideScreenReceiver';
import { useLocation, useNavigate } from "react-router-dom";
import { useMenuLayout } from '../menu/menuLayout';
import { CATEGORY_MARK } from '../menu/categoryMark';

/**
 * 画面上部のヘッダー。
 *
 * ⚠️ v2.2.340 からヘッダーのメニュー（システム管理〜Google口コミ・Claudeによる分析・マーケット情報・金利データ・業務ガイド）は
 *   左のメニューへ移した（components/menu/menuDefaults.ts）。ここに残すのは左のメニューの ≡ と、その右の Dashboard のロゴ（左のメニューの上から移した）。
 *   ⚠️ 画面（ページ）・URL・見られる人は今までどおり headerScreens.tsx。⚠️ ここに項目を書き足さないこと。
 * ⚠️ 業務ガイドの「画面を開く」を受けるのはここ（useGuideScreenReceiver。⚠️ ここで1回だけ）。
 */
const Header = () => {
    const isSp = useIsSp();
    const { version, category } = useContext(AuthContext);
    const navigate = useNavigate();
    const mark = CATEGORY_MARK[category];

    const { pathname } = useLocation();
    const { collapsed: menuCollapsed, setCollapsed: setMenuCollapsed } = useMenuLayout();
    // ⚠️ v2.2.341 トップ（/home。事業を選ぶ画面）ではヘッダーを描かない（2026-12-03 の指示）。⚠️ /login では App.tsx が置かない
    //   ⚠️ 部品は置いたまま（業務ガイドの「画面を開く」を受ける useGuideScreenReceiver をトップでも動かすため）
    //   ⚠️ ヘッダーが出るのは左のメニューが出る画面だけなので、≡ はいつも出す
    const hidden = isSp || pathname === '/home';

    /**
     * ヘッダーの実際の高さを下のレイアウトへ伝える。
     *
     * ⚠️ ヘッダーは `position-fixed` なので場所を取らず、下のコンテンツは App.tsx の余白で避けている。
     *   実測して CSS 変数（--header-h）に入れ、App.tsx・HeaderPage.tsx・index.css がそれを使う。⚠️ 変数名を変えるならそちらも直す。
     * ⚠️ v2.2.340 でメニューが無くなり折り返さなくなったが、高さは今までどおり実測する（中身を足したときに崩れないように）。
     */
    const headerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const el = headerRef.current;
        // ⚠️ スマホ・トップではこのヘッダーを描かない。余白も要らないので 0 に戻す
        if (hidden || !el) {
            document.documentElement.style.setProperty('--header-h', '0px');
            return;
        }

        const apply = () => {
            document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`);
        };
        apply();

        const observer = new ResizeObserver(apply);
        observer.observe(el);
        return () => observer.disconnect();
    }, [hidden]);

    // ⚠️ v2.2.196: 業務ガイドの「画面を開く」を受ける（guide/useGuideScreenReceiver.ts）。⚠️ ここで1回だけ
    useGuideScreenReceiver();

    if (hidden) return null;
    return (
        <div
            ref={headerRef}
            className="d-flex flex-wrap align-items-center bg-white border-bottom px-2 position-fixed top-0 start-0 w-100"
            style={{ zIndex: 1050, minHeight: '30px', paddingTop: '2px', paddingBottom: '2px', userSelect: 'none' }}
        >
            <style>{`
                .hd_brand { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; padding: 1px 6px; border-radius: 6px; }
                .hd_brand:hover { background: #f1f5f9; }
                .hd_brand:focus-visible { outline: 2px solid #93c5fd; outline-offset: 1px; }
                .hd_brand img { height: 39px; width: auto; display: block; }
                .hd_ver { font-size: 10px; color: #64748b; white-space: nowrap; }
                .hd_mark { font-size: 9px; line-height: 1.6; margin-left: 0 !important; white-space: nowrap; }
            `}</style>
            {/* ⚠️ v2.2.339 左のメニューをアイコンだけにする／戻す（menu/menuLayout.ts。ユーザーごとに保存） */}
            <button
                type="button"
                onClick={() => setMenuCollapsed(!menuCollapsed)}
                className="border-0 bg-transparent px-2 py-1 me-1"
                style={{ fontSize: '15px', color: '#1e3a5f', lineHeight: 1 }}
                aria-label={menuCollapsed ? 'メニューを開く' : 'メニューをアイコンだけにする'}
                aria-pressed={menuCollapsed}
                title={menuCollapsed ? 'メニューを開く' : 'メニューをアイコンだけにする'}
            >
                <i className="fa-solid fa-bars" />
            </button>
            {/* ⚠️ v2.2.340 Dashboard のロゴ（左のメニューの上から移した）。押すとトップ（事業を選ぶ） */}
            <div className="hd_brand" role="link" tabIndex={0} title="事業を選ぶ（トップ）" onClick={() => navigate('/home')}
                onKeyDown={(e) => { if (e.key === 'Enter') navigate('/home'); }}>
                <img src={Logo} alt="PG-CLOUDダッシュボード" />
                <span className="hd_ver">ver{version}</span>
                {mark && <span className={`${mark.className} hd_mark`}>{mark.label}</span>}
            </div>
        </div>
    );
};

export default Header;
