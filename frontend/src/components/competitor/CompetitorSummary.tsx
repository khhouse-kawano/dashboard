import React, { useEffect, useMemo, useState } from 'react';
import { useListUrlSync } from '../database/listUrl';
import ControlCard from '../../shared/ui/ControlCard';
import MonthRangeSelect from '../../shared/ui/MonthRangeSelect';
import { fiscalRange, fiscalYearOf, isMonthKey, monthsBetween } from '../../shared/period/fiscal';
import { DEFAULT_SORT, SORT_KEYS } from '../../shared/competitor/competitorRules';
import { competitorParams } from '../../shared/competitor/competitorApi';
import type { CompetitorQuery } from '../../shared/competitor/competitorApi';
import CompetitorTable, { toggleCompetitorSort } from '../../shared/competitor/CompetitorTable';
import type { CompetitorMeta } from '../../shared/competitor/CompetitorTable';

/**
 * 競合サマリー（ヘッダー → 他社動向 → 競合サマリー）。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ **全画面と「左上の閉じるボタン」は Header.tsx の `isFullscreenMenu` が面倒を見る。** ⚠️ ここに閉じるボタンを実装しないこと。
 * ⚠️⚠️ **Modal.Body は p-0 かつ overflow: hidden**（Header.tsx）。余白はこちらで持ち、**表だけがスクロールする**形にする
 *   （`height: 100%` と `min-height: 0` を外すと、表が画面外へ出て見えなくなる）。
 *
 * v2.2.330 速く・軽くした（② の competitor_summary・competitor_cards を GET で少しずつ。② に届かなければ POST の全件で画面で数える）。
 * v2.2.358 components/header/competitor/ から components/competitor/ へ移した。表・読み込み・数え方は shared/competitor/ へ
 *   （チームサマリーの「競合サマリー」と同じ部品）。
 *   ・期間（反響日の月）を足した。既定は今の期（6月〜5月）。⚠️ チームサマリーの中では親の期間を使う（あちらは TeamSummary.tsx）
 *   ・絞り込みバーは顧客DB と同じ操作カード（shared/ui/ControlCard・MonthRangeSelect）
 *   ・条件（営業課・店舗・期間・競合名・並べ替え）は URL（/competitorSummary?…）にも出し、URL の条件で開く（キーは ② に送るキーと同じ。既定は出さない）
 *
 * ⚠️⚠️ **数字は「案件数」であって「延べ数」ではない。** 1件の案件に競合が複数いると、それぞれの行に数えられる。
 * ─────────────────────────────────────────────
 */

/** 今の期と、期間の選択肢（3期前の6月〜今の期の5月） */
const termOf = () => {
    const now = new Date();
    const year = fiscalYearOf(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
    const term = fiscalRange(year);
    return { term, months: monthsBetween(fiscalRange(year - 3).start, term.end) };
};

const PAGE_CSS = `
.csp_wrap { font-size: 13px; color: #1f2937; height: 100%; display: flex; flex-direction: column; padding: 16px 32px 20px; box-sizing: border-box; }
.csp_wrap .rk_bar { margin-bottom: 10px; }
`;

const CompetitorSummary: React.FC = () => {
    const [{ term, months }] = useState(termOf);
    /** 開いたときの URL の条件（⚠️ state の初期値にだけ使う） */
    const [query, setQuery] = useState<CompetitorQuery>(() => {
        const sp = new URLSearchParams(window.location.search);
        const url = (key: string) => sp.get(key) ?? '';
        const month = (key: string, def: string) => (isMonthKey(url(key)) && months.includes(url(key)) ? url(key) : def);
        const from = month('from', term.start);
        const to = month('to', term.end);
        return {
            section: url('section'),
            shop: url('shop'),
            from: from <= to ? from : to,
            to: from <= to ? to : from,
            q: url('q'),
            sort: SORT_KEYS.includes(url('sort')) ? url('sort') : DEFAULT_SORT,
            dir: url('dir') === 'asc' ? 'asc' : 'desc',
        };
    });
    /** 競合名の入力欄（⚠️ 打ち終わって 300ms たってから query に移す。1文字ごとに読みにいかない） */
    const [searchInput, setSearchInput] = useState(query.q);
    useEffect(() => {
        const timer = window.setTimeout(() => setQuery(c => (c.q === searchInput ? c : { ...c, q: searchInput })), 300);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    /** URL（⚠️ 既定の期間は出さない） */
    const urlParams = useMemo(() => {
        const p = competitorParams(query);
        if (query.from === term.start && query.to === term.end) { delete p.from; delete p.to; }
        return p;
    }, [query, term]);
    useListUrlSync(urlParams, 1, 20, []);

    const [meta, setMeta] = useState<CompetitorMeta | null>(null);
    // ⚠️ URL から開いた課・店舗が選択肢に無いとき（古いアドレス・打ち間違い）は外す
    useEffect(() => {
        if (!meta) return;
        setQuery(c => {
            const section = c.section && !meta.sections.includes(c.section) ? '' : c.section;
            const shop = c.shop && !meta.shops.includes(c.shop) ? '' : c.shop;
            return section === c.section && shop === c.shop ? c : { ...c, section, shop };
        });
    }, [meta]);

    const isTerm = query.from === term.start && query.to === term.end;

    return (
        <div className="csp_wrap">
            <style>{PAGE_CSS}</style>
            <ControlCard>
                <MonthRangeSelect months={months} start={query.from} end={query.to} onChange={(from, to) => setQuery(c => ({ ...c, from, to }))} />
                {!isTerm && (
                    <button type="button" className="rk_btn rk_btn_ghost m-1" onClick={() => setQuery(c => ({ ...c, from: term.start, to: term.end }))}>今の期に戻す</button>
                )}
                <div className="m-1">
                    <select className="target" aria-label="営業課" value={query.section} onChange={(e) => setQuery(c => ({ ...c, section: e.target.value }))}>
                        <option value="">全課を表示</option>
                        {(meta?.sections ?? []).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                <div className="m-1">
                    <select className="target" aria-label="店舗" value={query.shop} onChange={(e) => setQuery(c => ({ ...c, shop: e.target.value }))}>
                        <option value="">全店舗を表示</option>
                        {(meta?.shops ?? []).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                <div className="m-1">
                    <input className="target" aria-label="競合名検索" placeholder="競合名で検索" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
                </div>
                <span className="sc_note">該当 {meta?.total ?? 0} 件</span>
            </ControlCard>
            <CompetitorTable query={query} onSort={(key) => setQuery(c => toggleCompetitorSort(c, key))} onMeta={setMeta} fill />
        </div>
    );
};

export default CompetitorSummary;
