import { useNavigate } from 'react-router-dom';
import React, { useContext, useEffect, useRef } from 'react';
import AuthContext from "../context/AuthContext";
import Logo from "../assets/images/logo.png";
import apiClient from '../utils/apiClient';
import { useIsSp } from '../utils/isSp';
import { markCategoryChosen } from './DailyAction';
import { openGuide } from './guide/openGuide';
import { canEnterCategory } from '../utils/shopAccess';
import { usePagedList } from '../shared/hooks/usePagedList';
import { RankingStyle } from './rankingUi';

type Log = { no: number, version: string, date: string, note: string };

/**
 * 更新履歴の表の見た目（v2.2.326。顧客DB の表と同じ色・枠・角丸。接頭辞 cat_）。
 * ⚠️ 見出しは表の枠の上に固定する（rankingUi.tsx の rk_th と同じ）。⚠️ この文字列の中にバッククォートを書かないこと
 */
const CATEGORY_CSS = `
.cat_log { width: 90%; max-width: 640px; margin: 30px auto 0; }
.cat_log_head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.cat_log_title { font-size: 13px; font-weight: 700; color: #1f2937; }
.cat_log_count { font-size: 11px; color: #6b7280; font-variant-numeric: tabular-nums; }
.cat_log_wrap { border: 1px solid #e5e7eb; border-radius: 10px; background: #fff; overflow: auto; height: 240px; }
.cat_log_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 11px; color: #1f2937; }
.cat_log_table th { position: sticky; top: 0; z-index: 1; background: #f8fafc; color: #4b5563; font-weight: 700; font-size: 11px;
                    text-align: left; padding: 7px 10px; border-bottom: 1px solid #e5e7eb; white-space: nowrap; }
.cat_log_table td { padding: 7px 10px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
.cat_log_table tr:hover > td { background: #f8fafc; }
.cat_log_ver { font-weight: 700; color: #2563eb; white-space: nowrap; font-variant-numeric: tabular-nums; }
.cat_log_date { color: #6b7280; white-space: nowrap; font-variant-numeric: tabular-nums; }
.cat_log_more { text-align: center; color: #6b7280; padding: 8px; font-size: 11px; }
`;

/** 予備（② に届かないとき）：今までの POST の update_log（全件）を新しい順に */
const loadLogFallback = (userName: string) => async () => {
    const response = await apiClient.post("", { request: 'update_log', userName },);
    const rows = [...(response.data.log as Log[])].sort((a, b) => b.no - a.no);
    return { rows, meta: { shop: response.data.shop ? response.data.shop.shop : '' } };
};

const Category = () => {
    const { version, userName, setShopName } = useContext(AuthContext);
    const navigate = useNavigate();
    const { setCategory } = useContext(AuthContext);
    const isSp = useIsSp();
    const scrollRef = useRef<HTMLDivElement>(null);

    /**
     * ⚠️ v2.2.326 更新履歴は GET の update_log_page で10件ずつ（新しい順）。表の下に近づいたら続きを読む（shared/hooks/usePagedList.ts）。
     *   所属（担当事業）は最初のページに付いてくる（ログイン中の人。以前の update_log は名前で引いていた）。
     */
    const { rows: log, total, meta, loading, onScroll } = usePagedList<Log>({
        request: 'update_log_page',
        params: {},
        scrollRef,
        fallback: loadLogFallback(userName),
        pageSize: 10,
        margin: 60,
    });
    const shopValue = typeof meta.shop === 'string' ? meta.shop : '';

    useEffect(() => {
        if (shopValue) setShopName(shopValue);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [shopValue]);

    const goToDashboard = async (categoryValue: string) => {
        // ⚠️ v2.2.228: 中古（used）と不動産企画係（realty）の人は、どちらも中古リノベと不動産企画係に入れる（utils/shopAccess.ts）
        if (!canEnterCategory(shopValue, categoryValue)) {
            alert('閲覧権限がありません');
            return;
        }
        const navigateMap = {
            order: '/company',
            spec: '/company',
            used: '/company',
            // ⚠️ v2.2.221: planner → realty（不動産企画係）。⚠️ v2.2.223: URL は1段（App.tsx の注記）
            realty: '/summary'
        };
        await setCategory(categoryValue);
        /**
         * ⚠️ v2.2.175 修正: 要確認は ⚠️ **ここで事業を選んでから**出す（DailyAction.tsx の markCategoryChosen）。
         *   ⚠️ navigate の前に呼ぶこと（⚠️ 遷移で DailyAction が判定するため）。
         */
        markCategoryChosen(categoryValue);
        /**
         * ⚠️ ここから遷移すると「要確認」モーダルも出る（2026-09-28）。
         *   ⚠️ ⚠️ **目印は渡していない。** `App.tsx` の `DailyAction` が
         *     ⚠️ **URL の変化そのものを見て開く**ため、この遷移でも必ず動く。
         *   ⚠️ ⚠️ **ここでモーダルを出すことはできない。**
         *     ⚠️ 直後に `navigate()` するので**出した瞬間に消える。**
         */
        await navigate(navigateMap[categoryValue] ?? '/home');
    };

    return (
        <>
            <RankingStyle />
            <style>{CATEGORY_CSS}</style>
            <div className="d-block w-100">
                <div className="home_logo position-relative">
                    <img src={Logo} className='w-100' />
                    <div className="position-absolute" style={{ bottom: '-10px', right: '3px' }}>ver{version}</div>
                </div>
                <div className="d-md-flex align-items-center justify-content-center home_menu">
                    <div className="bg-primary text-center text-white py-2 py-md-3 px-4 px-md-5 rounded-pill pointer my-2 me-md-2" style={{ fontWeight: isSp ? '500' : '700', letterSpacing: '1px', fontSize: isSp ? '10px' : '14px' }}
                        onClick={() => goToDashboard('order')}>注文営業</div>
                    <div className="bg-success text-center text-white py-2 py-md-3  px-4 px-md-5 rounded-pill me-md-2 my-4 pointer" style={{ fontWeight: isSp ? '500' : '700', letterSpacing: '1px', fontSize: isSp ? '10px' : '14px' }}
                        onClick={() => goToDashboard('spec')}>建売営業</div>
                    <div className="bg-info text-center text-white py-2 py-md-3  px-4 px-md-5 rounded-pill pointer me-md-2 my-4" style={{ fontWeight: isSp ? '500' : '700', letterSpacing: '1px', fontSize: isSp ? '10px' : '14px' }}
                        onClick={() => goToDashboard('realty')}>不動産企画係</div>
                    <div className="bg-warning text-center text-white py-2 py-md-3  px-4 px-md-5 rounded-pill pointer my-2" style={{ fontWeight: isSp ? '500' : '700', letterSpacing: '1px', fontSize: isSp ? '10px' : '14px' }}
                        onClick={() => goToDashboard('used')}>中古リノベ</div>
                </div>
                {/*
                  ⚠️ v2.2.194: 業務ガイド（⚠️ 4つのボタンの下・指示）。⚠️ 別ウインドウで開く（guide/openGuide.ts）。
                    ⚠️ この画面ではまだ事業を選んでいないので、⚠️ **担当事業（shopValue）が注文営業・建売営業・中古リノベ・不動産企画係（v2.2.228 から。中古にも入れるため）・全事業の人にだけ**出す。
                */}
                {['order', 'spec', 'used', 'realty', 'all'].includes(shopValue) && (
                    <div className="text-center mt-2">
                        <button type="button" onClick={() => openGuide()}
                            style={{ background: '#f0fdfa', border: '1px solid #99f6e4', color: '#0f766e', borderRadius: 999,
                                padding: isSp ? '4px 16px' : '6px 24px', fontSize: isSp ? 11 : 13, fontWeight: 700, letterSpacing: '1px', cursor: 'pointer' }}>
                            業務ガイド
                        </button>
                    </div>
                )}
                {/* ⚠️ v2.2.326 更新履歴：顧客DB と同じカードの表。見出しは固定。10件ずつ読む */}
                <div className="cat_log">
                    <div className="cat_log_head">
                        <span className="cat_log_title">更新履歴</span>
                        <span className="cat_log_count">{total > 0 ? `${log.length} / ${total} 件` : ''}</span>
                    </div>
                    <div className="cat_log_wrap" ref={scrollRef} onScroll={onScroll} data-perf="update-log">
                        <table className="cat_log_table">
                            <thead>
                                <tr>
                                    <th style={{ width: '44px' }}>No</th>
                                    <th style={{ width: '70px' }}>版</th>
                                    <th style={{ width: '84px' }}>日付</th>
                                    <th>詳細</th>
                                </tr>
                            </thead>
                            <tbody>
                                {log.map((item, index) =>
                                    <tr key={item.no}>
                                        <td className="cat_log_date">{index + 1}</td>
                                        <td className="cat_log_ver">{item.version}</td>
                                        <td className="cat_log_date">{item.date}</td>
                                        <td>{String(item.note ?? '').split('\n').map((line, lineIndex) =>
                                            <div key={lineIndex}>{line}</div>)}</td>
                                    </tr>)}
                            </tbody>
                        </table>
                        {loading && <div className="cat_log_more">読み込み中…</div>}
                    </div>
                </div>
            </div>
        </>
    )
}

export default Category
