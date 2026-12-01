import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import apiClient from '../../utils/apiClient';
import { getYearMonthArray } from '../../utils/getYearMonthArray';
import { descending } from '../../utils/descending';
import { setStyleClass } from '../../utils/setStyleClass';
import { RankingStyle, SortIcon } from '../rankingUi';
import { usePagedList } from '../../shared/hooks/usePagedList';
import CustomerListModal from '../../shared/components/CustomerListModal';
import type { ModalCustomer } from '../../shared/components/CustomerListModal';
import InformationEdit from '../information/InformationEdit';
import InterviewLog from '../InterviewLog';
import AuthContext from '../../context/AuthContext';
import {
    buildRows, filterCustomers, sortRows, summarize,
    type CampaignRecord, type Metric, type ShopRecord, type SortKey, type SummaryNumbers, type SummaryRow, type View,
} from './campaignSummaryRules';

/**
 * キャンペーン別反響（キャンペーンのタブの「キャンペーン別反響」）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ v2.2.320 ② の campaign_summary（GET）で、選んだ期間の分だけを ② が数えた行を30行ずつ読む（usePagedList）。
 *   ⚠️ 以前は POST の campaignSummary で、キャンペーンのある顧客を全期間ぶん読み、画面で数えていた。
 *   ⚠️ ② に届かないときは、今までの POST に切り替えて画面で数える（campaignSummaryRules.ts。② と同じ式）。
 * ⚠️ はじめは前月〜今月・キャンペーンごと・反響数の多い順。条件は URL に出す（tab=summary と一緒に）。
 * ⚠️ 表示の切り替え（view）：キャンペーンごと／ブランド・店舗ごと（「KH全体」と店舗をまぜて並べる）。合計はどちらでも一番上。
 * ⚠️ 数字（反響・来場・次アポ・契約・キャンセル）を押すと、その数に入る顧客の一覧（RankOrder と同じ「案件詳細」。見るだけ）。
 *   ⚠️ 一覧は ② の campaign_summary_customers だけ（予備は無い。今までの POST は顧客の名前を返さないため）。
 * ⚠️ 見た目は rankingUi.tsx（rk_）。この画面だけの部分は接頭辞 cs_。
 * ─────────────────────────────────────────────
 */

interface CampaignSummaryProps {
    activeTab: string | null;
}

/** 開始月の選択肢の始まり（以前と同じ） */
const FIRST_YEAR = 2025;
const FIRST_MONTH = 6;
const DEFAULT_SORT: { key: SortKey; dir: 'asc' | 'desc' } = { key: 'register', dir: 'desc' };
const URL_KEYS = ['tab', 'start', 'end', 'brand', 'shop', 'q', 'view', 'sort', 'dir'];

/** 列（見出し・並べ替えの鍵・押せるか）。⚠️ 並べ替えられる列はこの順（SORT_KEYS） */
const COLUMNS: { key: SortKey; label: string; metric?: Metric }[] = [
    { key: 'register', label: '反響数', metric: 'register' },
    { key: 'interview', label: '来場数', metric: 'interview' },
    { key: 'appointment', label: '次アポ数', metric: 'appointment' },
    { key: 'contract', label: '契約数', metric: 'contract' },
    { key: 'period', label: '商談期間' },
    { key: 'rate', label: '契約率' },
    { key: 'cancel', label: 'キャンセル数・未来場数', metric: 'cancel' },
];
const SORT_KEYS: SortKey[] = COLUMNS.map((c) => c.key);

const ym = (d: Date) => `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}`;
const thisMonth = () => ym(new Date());
const lastMonth = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return ym(d); };

/** ② に届かないときの予備：今までの POST の campaignSummary（全期間）を読み、② と同じ式で数える */
const loadAll = async (p: Record<string, string>) => {
    const response = await apiClient.post('', { request: 'campaignSummary' });
    const shops = ((response.data?.shop ?? []) as ShopRecord[]).map((s) => ({ brand: s.brand, shop: s.shop }));
    const rows = filterCustomers((response.data?.campaign ?? []) as CampaignRecord[], shops, {
        start: p.start ?? lastMonth(), end: p.end ?? thisMonth(), brand: p.brand ?? '', shop: p.shop ?? '', q: p.q ?? '',
    });
    const sort = SORT_KEYS.includes(p.sort as SortKey) ? (p.sort as SortKey) : DEFAULT_SORT.key;
    return {
        rows: sortRows(buildRows(rows, shops, p.view === 'brandShop' ? 'brandShop' : 'campaign'), sort, p.dir === 'asc' ? 'asc' : 'desc'),
        meta: { totalRow: summarize(rows), shops },
    };
};

/** 行の左端のブランドの色（店舗の色と同じ。setStyleClass） */
const brandColor = (brand: string): string => {
    const c = setStyleClass(brand).backgroundColor;
    return typeof c === 'string' && c !== '' ? c : '#cbd5e1';
};

const CampaignSummary: React.FC<CampaignSummaryProps> = ({ activeTab }) => {
    // ⚠️ タブを開くまでは読まない（以前は開いていないタブでも全件を読んでいた）
    const [opened, setOpened] = useState(activeTab === 'summary');
    useEffect(() => { if (activeTab === 'summary') setOpened(true); }, [activeTab]);
    return opened ? <SummaryBody active={activeTab === 'summary'} /> : null;
};

const SummaryBody = ({ active }: { active: boolean }) => {
    const { token, authority } = useContext(AuthContext);
    const [searchParams, setSearchParams] = useSearchParams();
    /** 開いたときの URL の条件（⚠️ state の初期値にだけ使う） */
    const [initUrl] = useState(() => new URLSearchParams(window.location.search));
    const urlValue = (key: string) => initUrl.get(key) ?? '';
    const monthArray = useMemo(() => descending(getYearMonthArray(FIRST_YEAR, FIRST_MONTH)), []);
    const validMonth = (v: string, fallback: string) => (/^\d{4}\/\d{2}$/.test(v) ? v : fallback);

    const [startMonth, setStartMonth] = useState(validMonth(urlValue('start'), lastMonth()));
    const [endMonth, setEndMonth] = useState(validMonth(urlValue('end'), thisMonth()));
    const [targetBrand, setTargetBrand] = useState(urlValue('brand'));
    const [targetShop, setTargetShop] = useState(urlValue('shop'));
    /** キャンペーン名の入力（⚠️ 打つたびに読み直さないよう、300ms 待ってから q に移す） */
    const [keyword, setKeyword] = useState(urlValue('q'));
    const [q, setQ] = useState(urlValue('q'));
    useEffect(() => {
        const timer = window.setTimeout(() => setQ(keyword.trim()), 300);
        return () => window.clearTimeout(timer);
    }, [keyword]);
    /** 表示の切り替え：キャンペーンごと（既定）／ブランド・店舗ごと */
    const [view, setView] = useState<View>(urlValue('view') === 'brandShop' ? 'brandShop' : 'campaign');
    const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>(() => ({
        key: SORT_KEYS.includes(urlValue('sort') as SortKey) ? (urlValue('sort') as SortKey) : DEFAULT_SORT.key,
        dir: urlValue('dir') === 'asc' ? 'asc' : urlValue('dir') === 'desc' ? 'desc' : DEFAULT_SORT.dir,
    }));

    /** ② に送る条件（⚠️ 期間はいつも送る。空の条件と既定の表示・並びは送らない） */
    const listParams = useMemo(() => {
        const p: Record<string, string> = { start: startMonth, end: endMonth };
        if (targetBrand) p.brand = targetBrand;
        if (targetShop) p.shop = targetShop;
        if (q) p.q = q;
        if (view !== 'campaign') p.view = view;
        if (sort.key !== DEFAULT_SORT.key || sort.dir !== DEFAULT_SORT.dir) { p.sort = sort.key; p.dir = sort.dir; }
        return p;
    }, [startMonth, endMonth, targetBrand, targetShop, q, view, sort]);

    /**
     * 条件を URL に出す（⚠️ このタブを開いているときだけ。⚠️ 既定の期間（前月〜今月）は出さない）。
     * ⚠️ ほかのタブに移ったら、この画面のキーを消す（キャンペーン作成のタブに条件が残らないように）。
     */
    useEffect(() => {
        const next = new URLSearchParams(searchParams);
        URL_KEYS.forEach((k) => next.delete(k));
        if (active) {
            next.set('tab', 'summary');
            Object.entries(listParams).forEach(([k, v]) => {
                if ((k === 'start' && v === lastMonth()) || (k === 'end' && v === thisMonth())) return;
                next.set(k, v);
            });
        }
        if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true });
    }, [active, listParams, searchParams, setSearchParams]);

    const scrollRef = useRef<HTMLDivElement>(null);
    const { rows, total, meta, loading, error, hasMore, onScroll, serverMode } = usePagedList<SummaryRow>({
        request: 'campaign_summary', params: listParams, scrollRef, fallback: loadAll,
    });
    const totalRow = meta.totalRow as SummaryNumbers | undefined;
    const shops = useMemo(() => (meta.shops ?? []) as ShopRecord[], [meta.shops]);
    const brands = useMemo(() => Array.from(new Set(shops.map((s) => s.brand))), [shops]);

    /* 数字を押したときの顧客の一覧 */
    const [modal, setModal] = useState<{ open: boolean; loading: boolean; error: string; customers: ModalCustomer[] }>(
        { open: false, loading: false, error: '', customers: [] });
    const modalSeq = useRef(0);
    const openCustomers = useCallback(async (kind: string, key: string, metric: Metric) => {
        const seq = ++modalSeq.current;
        setModal({ open: true, loading: true, error: '', customers: [] });
        if (!serverMode) {
            setModal({ open: true, loading: false, error: 'いまはサーバーにつながらないため、お客様の一覧を出せません。時間をおいて開き直してください。', customers: [] });
            return;
        }
        try {
            const params: Record<string, string> = { request: 'campaign_summary_customers', ...listParams, kind, key, metric };
            delete params.view; delete params.sort; delete params.dir;
            const res = await apiClient.get('', { params });
            if (seq !== modalSeq.current) return;
            if (res?.data?.status !== 'ok') throw new Error('invalid campaign_summary_customers response');
            setModal({ open: true, loading: false, error: '', customers: res.data.customers as ModalCustomer[] });
        } catch (e) {
            if (seq !== modalSeq.current) return;
            console.error('お客様の一覧を読めませんでした:', e);
            setModal({ open: true, loading: false, error: 'お客様の一覧を読み込めませんでした。時間をおいてもう一度押してください。', customers: [] });
        }
    }, [listParams, serverMode]);
    const closeModal = () => { modalSeq.current++; setModal({ open: false, loading: false, error: '', customers: [] }); };
    const [editId, setEditId] = useState('');
    const [interviewId, setInterviewId] = useState('');

    const onSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }));

    /** 1行の数字のセル（押せる列は押すと一覧） */
    const cells = (n: SummaryNumbers, kind: string, key: string) => COLUMNS.map((c) => {
        if (c.key === 'period') return <td key={c.key} className="rk_td cs_num cs_period">{n.period !== null && `${n.period}日`}</td>;
        if (c.key === 'rate') return <td key={c.key} className="rk_td cs_num cs_rate">{n.rate !== null && `${n.rate}%`}</td>;
        const value = n[c.key] as number;
        return (
            <td key={c.key} className="rk_td cs_num">
                {value > 0 && c.metric
                    ? <button type="button" className="cs_link" title="押すとお客様の一覧" onClick={() => void openCustomers(kind, key, c.metric as Metric)}>{value}</button>
                    : value}
            </td>
        );
    });

    const nameCell = (r: SummaryRow) => (
        <td className="rk_td rk_td_name">
            <div className="cs_name">
                <span className="cs_index" style={{ background: brandColor(r.brand) }} aria-hidden="true" />
                <span className={`cs_label is_${r.kind}`}>{r.label}</span>
                {r.kind === 'campaign' && r.brand !== '' && <span className="cs_brand">{r.brand}</span>}
                {r.kind === 'shop' && <span className="cs_brand">店舗</span>}
            </div>
        </td>
    );

    return (
        <div className="rk_wrap cs_wrap">
            <RankingStyle />
            <style>{`
                .cs_wrap { padding-top: 12px; }
                .cs_toggle { display: inline-flex; border: 1px solid #d1d5db; border-radius: 8px; overflow: hidden; }
                .cs_toggle button { border: none; background: #fff; color: #4b5563; font-size: 12px; font-weight: 700; padding: 6px 12px; cursor: pointer; }
                .cs_toggle button + button { border-left: 1px solid #d1d5db; }
                .cs_toggle button.is_active { background: #2563eb; color: #fff; }
                .cs_input { border: 1px solid #d1d5db; border-radius: 8px; padding: 6px 10px; font-size: 12px; outline: none; width: 200px; }
                .cs_input:focus, .cs_wrap .rk_select:focus { border-color: #2563eb; }
                .cs_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; margin-bottom: 12px; }
                .cs_wrap .rk_table_wrap { max-height: 65vh; }
                .cs_num { text-align: right; }
                .cs_period { color: #2563eb; }
                .cs_rate { color: #dc2626; font-weight: 700; }
                .cs_name { display: flex; align-items: center; gap: 8px; min-width: 260px; }
                .cs_index { width: 4px; align-self: stretch; min-height: 18px; border-radius: 2px; flex-shrink: 0; }
                .cs_label { white-space: normal; }
                .cs_label.is_campaign { color: #1e3a8a; font-size: 13px; font-weight: 700; }
                .cs_label.is_brand { color: #111827; font-size: 13px; font-weight: 800; }
                .cs_label.is_shop { color: #0f766e; font-size: 12.5px; font-weight: 700; }
                .cs_brand { font-size: 10px; font-weight: 700; color: #6b7280; background: #f3f4f6; border-radius: 999px; padding: 1px 8px; white-space: nowrap; }
                .cs_link { border: none; background: none; padding: 0; color: #1d4ed8; font: inherit; cursor: pointer; text-decoration: underline dotted; }
                .cs_link:hover { color: #1e40af; }
                .cs_more { text-align: center; color: #6b7280; font-size: 11px; padding: 12px 0; }
            `}</style>

            <div className="rk_head">
                <span className="rk_title">キャンペーン別反響</span>
                <span className="rk_note">反響日が選んだ期間のお客様を、キャンペーンごと（またはブランド・店舗ごと）に数えます。数字を押すとお客様の一覧が開きます。</span>
            </div>

            <div className="rk_bar">
                <div className="rk_field">
                    <span className="rk_label">期間（反響日）</span>
                    <div className="d-flex align-items-center">
                        <select className="rk_select" value={startMonth} onChange={(e) => setStartMonth(e.target.value)} aria-label="開始月">
                            {monthArray.map((m) => <option value={m} key={m}>{m}</option>)}
                        </select>
                        <span className="rk_tilde">〜</span>
                        <select className="rk_select" value={endMonth} onChange={(e) => setEndMonth(e.target.value)} aria-label="終了月">
                            {monthArray.map((m) => <option value={m} key={m}>{m}</option>)}
                        </select>
                    </div>
                </div>
                <div className="rk_field">
                    <span className="rk_label">ブランド</span>
                    <select className="rk_select" value={targetBrand} onChange={(e) => { setTargetBrand(e.target.value); setTargetShop(''); }} aria-label="ブランド">
                        <option value=''>全ブランド</option>
                        {brands.map((b) => <option key={b} value={b}>{b}</option>)}
                        {targetBrand !== '' && !brands.includes(targetBrand) && <option value={targetBrand}>{targetBrand}</option>}
                    </select>
                </div>
                <div className="rk_field">
                    <span className="rk_label">店舗</span>
                    <select className="rk_select" value={targetShop} onChange={(e) => { setTargetShop(e.target.value); setTargetBrand(''); }} aria-label="店舗">
                        <option value=''>全店舗</option>
                        {shops.map((s) => <option key={s.shop} value={s.shop}>{s.shop}</option>)}
                        {targetShop !== '' && !shops.some((s) => s.shop === targetShop) && <option value={targetShop}>{targetShop}</option>}
                    </select>
                </div>
                <div className="rk_field">
                    <span className="rk_label">キャンペーン名</span>
                    <input type="text" className="cs_input" placeholder="キャンペーン名で検索" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
                </div>
                <div className="rk_field rk_spacer">
                    <span className="rk_label">表示</span>
                    <div className="cs_toggle" role="group" aria-label="表示の切り替え">
                        <button type="button" className={view === 'campaign' ? 'is_active' : ''} onClick={() => setView('campaign')}>キャンペーンごと</button>
                        <button type="button" className={view === 'brandShop' ? 'is_active' : ''} onClick={() => setView('brandShop')}>ブランド・店舗ごと</button>
                    </div>
                </div>
            </div>

            {error !== '' && <div className="cs_error" role="alert">{error}</div>}

            <div className="rk_kpi">
                {([['反響数', totalRow?.register], ['来場数', totalRow?.interview], ['次アポ数', totalRow?.appointment], ['契約数', totalRow?.contract]] as [string, number | undefined][])
                    .map(([label, value]) => (
                        <div className="rk_kpi_card" key={label}>
                            <div className="rk_kpi_label">{label}</div>
                            <div className="rk_kpi_value">{value === undefined ? '—' : value.toLocaleString()}</div>
                        </div>
                    ))}
                <div className="rk_kpi_card">
                    <div className="rk_kpi_label">契約率</div>
                    <div className="rk_kpi_value">{totalRow?.rate != null ? `${totalRow.rate}%` : '—'}</div>
                    <div className="rk_kpi_sub">契約数 ÷ 来場数</div>
                </div>
                <div className="rk_kpi_card">
                    <div className="rk_kpi_label">{view === 'campaign' ? 'キャンペーンの数' : 'ブランド・店舗の数'}</div>
                    <div className="rk_kpi_value">{total.toLocaleString()}</div>
                </div>
            </div>

            <div className="rk_table_wrap" ref={scrollRef} onScroll={onScroll}>
                <table className="rk_table">
                    <thead>
                        <tr>
                            <th className="rk_th rk_th_name">{view === 'campaign' ? 'キャンペーン名' : 'ブランド・店舗'}</th>
                            {COLUMNS.map((c) => (
                                <th key={c.key} className="rk_th rk_th_sort" title="クリックで並べ替え" onClick={() => onSort(c.key)}>
                                    {c.label}<SortIcon active={sort.key === c.key} order={sort.dir} />
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {totalRow && (
                            <tr className="rk_row rk_row_total">
                                <td className="rk_td rk_td_name">
                                    <div className="cs_name"><span className="cs_index" style={{ background: '#475569' }} aria-hidden="true" /><span className="cs_label is_brand">合計</span></div>
                                </td>
                                {cells(totalRow, 'total', '')}
                            </tr>
                        )}
                        {rows.map((r) => (
                            <tr key={`${r.kind}-${r.key}`} className="rk_row">
                                {nameCell(r)}
                                {cells(r, r.kind, r.key)}
                            </tr>
                        ))}
                        {!loading && rows.length === 0 && (
                            <tr><td className="rk_td cs_more" colSpan={COLUMNS.length + 1}>この期間・条件の反響はありません</td></tr>
                        )}
                        {(loading || hasMore) && (
                            <tr><td className="rk_td cs_more" colSpan={COLUMNS.length + 1}>
                                {loading ? '読み込み中…' : `${rows.length.toLocaleString()} / ${total.toLocaleString()} 行（下へスクロールすると続きを読みます）`}
                            </td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            <CustomerListModal
                show={modal.open}
                customers={modal.customers}
                loading={modal.loading}
                error={modal.error}
                onClose={closeModal}
                onEdit={setEditId}
                onInterview={setInterviewId}
            />
            <InterviewLog idValue={interviewId} setInterviewId={setInterviewId} />
            <InformationEdit id={editId} token={token} onClose={() => setEditId('')} authority={authority} />
        </div>
    );
};

export default CampaignSummary;
