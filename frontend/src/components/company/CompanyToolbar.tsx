import React, { memo } from 'react';
import { getYears } from '../../utils/getYears';
import { REALTY_NAME } from './companyAggregate';
import type { Section, Shop } from './companyTypes';
import { descending } from '../../utils/descending';
import DataLoading from '../../shared/ui/DataLoading';
import MonthRangeSelect from '../../shared/ui/MonthRangeSelect';

/**
 * 全社報告用フォーマットの上のバー（v2.2.264 で Company.tsx から分けた）。⚠️ v2.2.326 見た目は顧客DB の操作カード（rk_head・rk_bar・dbk_bar）。
 *
 * ⚠️ 以前は `position: fixed` で、高さを測って表をずらしていた。いまは表だけが動く並びなので、測らない。
 * ⚠️ 「事業部・課・店舗を選択」は、その行まで表を動かすだけ（絞り込みではない）。
 * ⚠️ v2.2.343 期の右に期間（開始月〜終了月。shared/ui/MonthRangeSelect.tsx）。期を選ぶと期間はその期の6月〜5月になる。
 *   ⚠️ 期の欄は終了月の期を出す（期をまたぐ期間でも、終了月の期）。
 */

type Props = {
    category: string;
    /** 終了月の期 */
    targetYear: number;
    /** 選べる月（'YYYY-MM'・古い順） */
    months: string[];
    period: { start: string; end: string };
    onPeriod: (start: string, end: string) => void;
    divisionArray: string[];
    sectionList: Section[];
    /** 選べる店舗（まとめ表示で隠れている子店舗は入れない） */
    shops: Shop[];
    showLastYear: boolean;
    showCancel: boolean;
    showMulti: boolean;
    /** 併売店の親子が1つでも設定されているか（無ければ「併売店をまとめる」を出さない） */
    canMerge: boolean;
    onYear: (year: number) => void;
    onJump: (id: string) => void;
    onRanking: () => void;
    onQuarter: () => void;
    onLastYear: () => void;
    onCancel: () => void;
    onMulti: () => void;
    /** 年度の契約を読んでいる途中（⚠️ 期の右に「データ取得中…」を出し、ランキング・4半期サマリーを押せなくする。v2.2.312 から全部の事業を読み終えるまで） */
    loading: boolean;
};

const CompanyToolbar = ({ category, targetYear, months, period, onPeriod, divisionArray, sectionList, shops, showLastYear, showCancel, showMulti, canMerge, onYear, onJump, onRanking, onQuarter, onLastYear, onCancel, onMulti, loading }: Props) => {
    const hasSummary = category === 'order' || category === 'spec';
    // ⚠️ v2.2.326 ボタンは顧客DB と同じ rk_btn（白い枠のボタン）
    const btnClass = 'rk_btn rk_btn_ghost m-1';
    return (
        <div className="co_toolbar_wrap">
            {/* ⚠️ v2.2.326 操作カード（顧客DB と同じ rk_bar・dbk_bar） */}
            <div className="rk_bar dbk_bar">
                <div className="m-1">
                    <select className="target" aria-label="期" onChange={(e) => onYear(Number(e.target.value))} value={String(targetYear)}>
                        {descending(getYears()).map(year => <option key={year} value={year}>{year}年5月期</option>)}
                    </select>
                </div>
                <MonthRangeSelect months={months} start={period.start} end={period.end} onChange={onPeriod} />
                {loading && <DataLoading label="データ取得中…" />}
                <div className="m-1">
                    <select className="target" aria-label="事業部へ移る" onChange={(e) => onJump(e.target.value)}>
                        <option value="">事業部を選択</option>
                        {divisionArray.map(division => <option key={division} value={division}>{division}</option>)}
                        <option value={`${REALTY_NAME}（事業部）`}>{REALTY_NAME}</option>
                    </select>
                </div>
                <div className="m-1">
                    <select className="target" aria-label="課へ移る" onChange={(e) => onJump(e.target.value)}>
                        <option value="">課を選択</option>
                        {sectionList.map(section => <option key={section.name} value={section.name}>{section.name}</option>)}
                    </select>
                </div>
                <div className="m-1">
                    <select className="target" aria-label="店舗へ移る" onChange={(e) => onJump(e.target.value)}>
                        <option value="">店舗を選択</option>
                        {shops.map((shop, index) =>
                            <option key={index} value={shop.shop}>{shop.brand === 'KHF' && `${shop.division}_`}{shop.shop}</option>)}
                    </select>
                </div>
                {/* ⚠️ v2.2.312 ランキングは全部の事業の数字を使うので、読み終えるまで押せない */}
                {hasSummary && <button type="button" className={btnClass} onClick={onRanking} disabled={loading} title={loading ? '全部の事業を読み終えると押せます' : undefined}>契約棟数ランキング</button>}
                {/* ⚠️ v2.2.337 4半期サマリーはページ（自分で ② から読む）。読み込み中でも押せる */}
                {hasSummary && <button type="button" className={btnClass} onClick={onQuarter}>4半期サマリー</button>}
                <label className="sc_check"><input type="checkbox" checked={showLastYear} onChange={onLastYear} />昨年実績を表示</label>
                <label className="sc_check"><input type="checkbox" checked={showCancel} onChange={onCancel} />キャンセル数を表示</label>
                {canMerge && <label className="sc_check"><input type="checkbox" checked={showMulti} onChange={onMulti} />併売店をまとめる</label>}
                <span className="sc_note">注文・建売は棟数（緑の括弧は仲介）／中古リノベ・不動産企画係は万円</span>
            </div>
        </div>
    );
};

export default memo(CompanyToolbar);
