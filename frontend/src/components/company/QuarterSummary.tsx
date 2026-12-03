import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AuthContext from '../../context/AuthContext';
import apiClient from '../../utils/apiClient';
import { getYears } from '../../utils/getYears';
import { thisYear } from '../../utils/thisYear';
import { descending } from '../../utils/descending';
import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
import ControlCard from '../../shared/ui/ControlCard';
import DataLoading from '../../shared/ui/DataLoading';
import { formattedThisMonth } from './companyUtils';
import type { QsColumn, QsContractStat, QsDivision, QsKpi, QsLeadStat, QsRow, QsScope } from './quarterSummaryCalc';
import { QS_DIVISIONS, buildColumns, buildScopes, contractStats, lastYearOf, leadStats, publicScopes, staffCounts, ym } from './quarterSummaryCalc';

/**
 * 4半期サマリー（全社報告用フォーマット → 「4半期サマリー」ボタン。注文・建売）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 2026-10-05（v2.2.163）新規。v2.2.210 から建売も。
 * ⚠️ v2.2.337 ページにした（/quarterSummary。それまでは会社実績の全画面モーダル）。左のメニューが見え、「全社報告用フォーマットに戻る」で戻る。
 *   ・数えるのは ② の GET `quarter_summary`（features/quarterSummary/）。画面は月ごとの数を受け取って表にするだけ。
 *     開いたときは表示中の表（契約実績報告／反響実績報告）だけを読み、切り替えたときにもう片方を読む。
 *   ・② に届かないときは、今までと同じく POST の company と customerTrend を読み、同じ数え方（quarterSummaryCalc.ts）で数える。
 *   ・期・事業・表示は URL にも出す（year・division・part。⚠️ 今年度・ログイン中の事業・契約実績報告は出さない）。
 *   ・反響実績報告に前期の数と前年比を出す（今期と同じ列の前の期。前年比は列の月がすべて過ぎてから）。
 *
 * ⚠️ 表は2つ。⚠️ どちらも 全店舗 → 課 → 店舗 の順に並べる。
 *   契約実績報告 … 予算・実績・差異・前期実績・昨対比・契約予定
 *   反響実績報告 … 総反響・実来場・次アポ・契約（⚠️ 歩留まり・前年つき）・反響PH・来場PH
 * ⚠️ 期は「〇〇年5月期」（2027年5月期 = 2026/06 〜 2027/05。3Q の 1月・2月は翌年）。
 * ⚠️ 見た目は header/GoogleReview.tsx に合わせた（⚠️ 共通CSSを汚さないスコープCSS）。上の操作部分は shared/ui/ControlCard。
 * ─────────────────────────────────────────────
 */

type Part = 'contract' | 'lead';
type QsData = {
    status: 'ok'; division: QsDivision; year: number; part: Part; months: string[]; scopes: QsScope[];
    contract?: Record<string, QsContractStat>; lead?: Record<string, QsLeadStat>; staff?: Record<string, number>;
};

/** 今月（`YYYY-MM`）。⚠️ これより後の月は「まだ来ていない月」 */
const THIS_MONTH = ym(formattedThisMonth);

// ---------------------------------------------------------------------------
// 予備（② に届かないとき）：今までの POST を読んで、② と同じ数え方で数える
// ---------------------------------------------------------------------------
type CompanyAll = { staff: QsRow[]; shop: QsRow[]; section: QsRow[]; contract: QsRow[]; contract_kaeru: QsRow[]; achievement: QsRow[] };
let companyCache: Promise<CompanyAll> | null = null;
const trendCache: Partial<Record<QsDivision, Promise<QsRow[]>>> = {};
const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));

const loadByPost = async (p: Record<string, string>): Promise<QsData> => {
    const division = p.division as QsDivision;
    const year = Number(p.year);
    const part = p.part as Part;
    if (companyCache === null) {
        companyCache = apiClient.post('', { request: 'company' }).then((r) => r.data as CompanyAll);
        companyCache.catch(() => { companyCache = null; });
    }
    const company = await companyCache;
    const shops = company.shop.map((r) => ({ shop: str(r.shop), section: str(r.section), division: str(r.division) }));
    const sections = company.section.map((r) => ({ name: str(r.name), division: str(r.division) }));
    const scopes = buildScopes(division, shops, sections);
    const head = { status: 'ok' as const, division, year, part, months: buildColumns(year).columns.filter((c) => c.kind === 'month').map((c) => c.key), scopes: publicScopes(scopes) };
    if (part === 'contract') {
        const achievement = company.achievement.map((r) => ({ category: str(r.category), name: str(r.name), period: str(r.period), value: str(r.value) }));
        return { ...head, contract: contractStats(division, year, scopes, division === 'spec' ? company.contract_kaeru : company.contract, achievement) };
    }
    let trend = trendCache[division];
    if (trend === undefined) {
        trend = apiClient.post('', { request: 'customerTrend', category: division }).then((r) => (r.data?.customer ?? []) as QsRow[]);
        trendCache[division] = trend;
        trend.catch(() => { delete trendCache[division]; });
    }
    const staff = company.staff.map((r) => ({ name: str(r.name), shop: str(r.shop), report: Number(r.report), status: str(r.status), period: str(r.period) }));
    return { ...head, lead: leadStats(division, year, scopes, await trend), staff: staffCounts(division, year, scopes, staff, shops) };
};

// ---------------------------------------------------------------------------

/** 歩留まり（%）。⚠️ CustomerTrendOrder と同じく**切り捨て**。⚠️ 分母0は null */
const yieldRate = (count: number, base: number): number | null => (base === 0 ? null : Math.floor((count / base) * 100));

/**
 * 1人あたり（PH = per head）。⚠️ 小数第1位まで（⚠️ 四捨五入）。⚠️ 営業0名は「-」
 * ⚠️ 合計列も「その期間の件数 ÷ 人数」（⚠️ 月ごとの PH を足したものではない）。
 */
const perHead = (count: number, staff: number): string => (staff === 0 ? '-' : (count / staff).toFixed(1));

const sum = (record: Record<string, number> | undefined, months: string[]) => months.reduce((acc, m) => acc + (record?.[m] ?? 0), 0);
/** まだ来ていない月を除く */
const elapsedOf = (months: string[]) => months.filter(m => m <= THIS_MONTH);
const num = (value: number | null | string) => (value === null ? '-' : typeof value === 'number' ? value.toLocaleString() : value);
const EMPTY_KPI: QsKpi = { register: 0, interview: 0, appointment: 0, contract: 0 };

/** 開いたときの URL から条件を読む（⚠️ 最初の1回だけ） */
const readUrl = (sp: URLSearchParams, category: string) => {
    const y = sp.get('year') ?? '';
    const d = sp.get('division');
    return {
        year: getYears().includes(y) ? Number(y) : thisYear,
        division: (d === 'order' || d === 'spec' ? d : category === 'spec' ? 'spec' : 'order') as QsDivision,
        part: (sp.get('part') === 'lead' ? 'lead' : 'contract') as Part,
    };
};

const QuarterSummary = () => {
    const { category } = useContext(AuthContext);
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [init] = useState(() => readUrl(searchParams, category));
    const [year, setYear] = useState<number>(init.year);
    const [division, setDivision] = useState<QsDivision>(init.division);
    const [tab, setTab] = useState<Part>(init.part);
    const [jump, setJump] = useState('');
    /**
     * 店舗の行を出すか（2026-10-05 の指示）。⚠️ 既定は隠す（全店舗と課だけ）。
     * ⚠️⚠️ **1つの state で全課まとめて開閉する**（⚠️ 指示どおり）。
     */
    const [showShops, setShowShops] = useState(false);
    const config = QS_DIVISIONS[division];
    const defaultDivision: QsDivision = category === 'spec' ? 'spec' : 'order';

    // ⚠️ URL（⚠️ 今年度・ログイン中の事業・契約実績報告は出さない。ほかのパラメータは残す）
    useEffect(() => {
        const next = new URLSearchParams(searchParams);
        ['year', 'division', 'part'].forEach((k) => next.delete(k));
        if (year !== thisYear) next.set('year', String(year));
        if (division !== defaultDivision) next.set('division', division);
        if (tab !== 'contract') next.set('part', tab);
        if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true });
    }, [year, division, tab, defaultDivision, searchParams, setSearchParams]);

    // ⚠️ 表示中の表だけを読む（切り替えたら、もう片方を読む）
    const params = useMemo(() => ({ division, year: String(year), part: tab }), [division, year, tab]);
    const { data: raw, loading, error } = useGatewayGet<QsData>('quarter_summary', params, { fallback: loadByPost });
    // ⚠️ 条件と違う応答（読み込み中の前の表）は使わない
    const data = raw && raw.division === division && raw.year === year && raw.part === tab ? raw : null;

    const { columns, quarters } = useMemo(() => buildColumns(year), [year]);
    const scopes = data?.scopes ?? [];

    const backToCompany = useCallback(() => navigate(`/company${year !== thisYear ? `?year=${year}` : ''}`), [navigate, year]);

    // ---------------------------------------------------------------------
    // 見出し（2段）
    // ---------------------------------------------------------------------
    const head = (
        <thead>
            <tr>
                <th className="qs_th qs_th_label" rowSpan={2} colSpan={2}>項目</th>
                {quarters.map((q, index) => (
                    <React.Fragment key={q.label}>
                        <th className="qs_th qs_th_q" colSpan={3}>{q.label}</th>
                        <th className="qs_th qs_th_total" rowSpan={2}>{q.label}合計</th>
                        {index === 1 && <th className="qs_th qs_th_half" rowSpan={2}>上半期合計</th>}
                        {index === 3 && <>
                            <th className="qs_th qs_th_half" rowSpan={2}>下半期合計</th>
                            <th className="qs_th qs_th_year" rowSpan={2}>{year}年5月期合計</th>
                        </>}
                    </React.Fragment>
                ))}
            </tr>
            <tr>
                {columns.filter(c => c.kind === 'month').map(c => (
                    <th key={c.key} className={`qs_th qs_th_month${c.key === THIS_MONTH ? ' is_now' : ''}`}>
                        {c.key.replace('-', '/')}
                    </th>
                ))}
            </tr>
        </thead>
    );

    const cellClass = (col: QsColumn) => `qs_td qs_num qs_col_${col.kind}`;

    /**
     * 左端の範囲（全店舗・課・店舗）のセル。⚠️ 2つの表で共通。
     * ⚠️⚠️ **課の名前の下に「店舗を表示／店舗をたたむ」ボタンを出す**（2026-10-05 の指示）。⚠️ どの課のボタンでも全課まとめて開閉する。
     */
    const scopeCell = (scope: QsScope, rowSpan: number) => (
        <td className={`qs_td qs_scope qs_scope_${scope.kind}`} rowSpan={rowSpan} id={`${scope.id}-${tab}`}>
            <div className="qs_scope_name">{scope.label}</div>
            <div className="qs_scope_sub">{scope.sub}</div>
            {scope.kind === 'section' && (
                <button type="button" className={`qs_shop_toggle${showShops ? ' is_open' : ''}`} aria-expanded={showShops}
                    onClick={() => setShowShops(prev => !prev)}>
                    <i className={`fa-solid ${showShops ? 'fa-chevron-up' : 'fa-chevron-down'} me-1`} aria-hidden="true" />
                    {showShops ? '店舗をたたむ' : '店舗を表示'}
                </button>
            )}
        </td>
    );

    /** ⚠️ 表に出す範囲。⚠️ 店舗の行は showShops のときだけ */
    const visibleScopes = showShops ? scopes : scopes.filter(s => s.kind !== 'shop');

    // ---------------------------------------------------------------------
    // 契約実績報告
    // ---------------------------------------------------------------------
    const contractRows = (scope: QsScope) => {
        const s = data?.contract?.[scope.id];
        if (!s) return null;

        /** ⚠️ 契約予定: ⚠️ **当月より前は契約数をそのまま**、当月以降は Sランク（建売は Aランク）の数（v2.2.164） */
        const planOf = (months: string[]) =>
            months.reduce((acc, m) => acc + (m < THIS_MONTH ? (s.actual[m] ?? 0) : (s.plan[m] ?? 0)), 0);

        const rows: { key: string; label: string; group?: boolean; tone: string; value: (col: QsColumn) => React.ReactNode }[] = [
            { key: 'budget', label: '今期予算', tone: 'budget', value: col => num(sum(s.budget, col.months)) },
            { key: 'actual', label: '実績', group: true, tone: 'actual', value: col => num(sum(s.actual, col.months)) },
            // ⚠️ 建売だけ（v2.2.210）。⚠️ 実績には含めてある。⚠️ 会社実績の「(1)」と同じ数
            ...(config.withBroker
                ? [{ key: 'broker', label: 'うち仲介', group: true, tone: 'broker', value: (col: QsColumn) => num(sum(s.broker, col.months)) }]
                : []),
            {
                key: 'diff', label: '差異(達成率)', group: true, tone: 'plain',
                value: col => {
                    // ⚠️ 期間がすべて未来の月なら「-」（⚠️ 2026-10-05 の指示）
                    if (elapsedOf(col.months).length === 0) return '-';
                    const actual = sum(s.actual, col.months);
                    const budget = sum(s.budget, col.months);
                    const diff = actual - budget;
                    // ⚠️ 達成率 = 実績 ÷ 予算（v2.2.164）。⚠️ 切り捨て。⚠️ 予算0は「—」
                    const rate = yieldRate(actual, budget);
                    return <>
                        <span className={diff > 0 ? 'qs_pos' : diff < 0 ? 'qs_neg' : ''}>{diff > 0 ? `+${diff}` : diff}</span>
                        <div className={`qs_rate${rate === null ? '' : rate >= 100 ? ' qs_pos' : ' qs_neg'}`}>
                            {rate === null ? '—' : `${rate}%`}
                        </div>
                    </>;
                },
            },
            { key: 'last', label: '前期実績', group: true, tone: 'plain', value: col => num(sum(s.lastYear, col.months.map(lastYearOf))) },
            {
                key: 'yoy', label: '昨対比', group: true, tone: 'plain',
                value: col => {
                    // ⚠️⚠️ **過ぎた月だけで比べる。** ⚠️ 途中の四半期を前期の3か月分と比べると、⚠️ **実際より低く見える。**
                    const elapsed = elapsedOf(col.months);
                    if (elapsed.length === 0) return '-';
                    const now = sum(s.actual, elapsed);
                    const before = sum(s.lastYear, elapsed.map(lastYearOf));
                    if (before === 0) return '-';
                    const pct = Math.round((now / before) * 100);
                    return <span className={pct >= 100 ? 'qs_pos' : 'qs_neg'}>{pct}%</span>;
                },
            },
            { key: 'plan', label: '契約予定', tone: 'plan', value: col => num(planOf(col.months)) },
        ];

        return rows.map((row, index) => (
            <tr key={`${scope.id}-${row.key}`} className={`qs_row qs_tone_${row.tone}${index === 0 ? ' qs_block_top' : ''}`}>
                {index === 0 && scopeCell(scope, rows.length)}
                <td className={`qs_td qs_item${row.group ? ' qs_item_group' : ''}`}>
                    {/* ⚠️ 実績〜昨対比の4行が「今期実績」のまとまり（⚠️ 指示書の rowSpan=4） */}
                    {row.key === 'actual' && <span className="qs_group_tag">今期実績</span>}
                    {row.label}
                </td>
                {columns.map(col => <td key={col.key} className={cellClass(col)}>{row.value(col)}</td>)}
            </tr>
        ));
    };

    // ---------------------------------------------------------------------
    // 反響実績報告
    // ---------------------------------------------------------------------
    const leadRows = (scope: QsScope) => {
        const byCol = data?.lead?.[scope.id];
        if (!byCol) return null;
        const staff = data?.staff?.[scope.id] ?? 0;
        const now = (col: QsColumn): QsKpi => byCol[col.key]?.now ?? EMPTY_KPI;
        const last = (col: QsColumn): QsKpi => byCol[col.key]?.last ?? EMPTY_KPI;

        const rate = (value: number | null) => <div className="qs_rate">{value === null ? '—' : `${value}%`}</div>;
        /**
         * ⚠️ v2.2.337 前期の同じ列の数と前年比。⚠️ 前年比は列の月がすべて過ぎてから出す
         *   （途中の四半期を前期の3か月分と比べると低く見えるため。契約実績報告の昨対比と同じ考え方）。
         */
        const lastYear = (col: QsColumn, key: keyof QsKpi) => {
            const before = last(col)[key];
            const done = elapsedOf(col.months).length === col.months.length && !col.months.includes(THIS_MONTH);
            const pct = done && before > 0 ? Math.round((now(col)[key] / before) * 100) : null;
            return (
                <div className="qs_ly">
                    前年 {num(before)}
                    {pct !== null && <span className={pct >= 100 ? 'qs_pos' : 'qs_neg'}> {pct}%</span>}
                </div>
            );
        };

        const rows: { key: string; label: string; note?: string; group?: string; value: (col: QsColumn) => React.ReactNode }[] = [
            { key: 'register', label: '総反響', value: col => <>{num(now(col).register)}{lastYear(col, 'register')}</> },
            {
                key: 'interview', label: '来場', note: '実来場 ÷ 総反響',
                value: col => <>{num(now(col).interview)}{rate(yieldRate(now(col).interview, now(col).register))}{lastYear(col, 'interview')}</>,
            },
            {
                key: 'appointment', label: '次アポ', note: '次アポ ÷ 実来場',
                value: col => <>{num(now(col).appointment)}{rate(yieldRate(now(col).appointment, now(col).interview))}{lastYear(col, 'appointment')}</>,
            },
            {
                key: 'contract', label: '契約', note: '契約 ÷ 実来場',
                value: col => <>{num(now(col).contract)}{rate(yieldRate(now(col).contract, now(col).interview))}{lastYear(col, 'contract')}</>,
            },
            /**
             * ⚠️ 1人あたり（v2.2.164）。⚠️ 指示書の「営業 {staffLength}名 row={2}」は、
             *   ⚠️ 契約実績の「今期実績」と同じく ⚠️ **項目の列の小さな見出し**にした（⚠️ 列を足すと、左に固定している2列の位置がずれるため）。
             */
            { key: 'register_ph', label: '反響PH', note: '総反響 ÷ 営業人数', group: `営業 ${staff}名`, value: col => perHead(now(col).register, staff) },
            { key: 'interview_ph', label: '来場PH', note: '来場 ÷ 営業人数', group: '', value: col => perHead(now(col).interview, staff) },
        ];

        return rows.map((row, index) => (
            <tr key={`${scope.id}-${row.key}`}
                className={`qs_row${index === 0 ? ' qs_block_top' : ''}${row.group !== undefined ? ' qs_tone_ph' : ''}${row.group ? ' qs_ph_top' : ''}`}>
                {index === 0 && scopeCell(scope, rows.length)}
                <td className={`qs_td qs_item${row.group !== undefined ? ' qs_item_group' : ''}`} title={row.note}>
                    {row.group && <span className="qs_group_tag">{row.group}</span>}
                    {row.label}
                    {row.note && <div className="qs_item_note">{row.note}</div>}
                </td>
                {columns.map(col => <td key={col.key} className={cellClass(col)}>{row.value(col)}</td>)}
            </tr>
        ));
    };

    const jumpTo = (id: string) => {
        setJump(id);
        if (!id) return;
        const scroll = () => document.getElementById(`${id}-${tab}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        /**
         * ⚠️⚠️ **店舗へ移動するときは、店舗を開いてから動く。**
         *   ⚠️ たたんだままだと移動先の行が存在せず、⚠️ **何も起きない**ように見える。⚠️ 開いた行が描かれるのを待ってから動かす。
         */
        const target = scopes.find(s => s.id === id);
        if (target?.kind === 'shop' && !showShops) {
            setShowShops(true);
            window.setTimeout(scroll, 60);
            return;
        }
        scroll();
    };

    return (
        <div className="content bg-white rk_wrap dbk_wrap qs_page">
            {/* ⚠️ このコンポーネント専用のスタイル。⚠️ 共通CSSを汚さない（GoogleReview と同じ作法） */}
            <style>{QS_CSS}</style>
            <ControlCard title="4半期サマリー" icon="fa-chart-column" extra={(
                <>
                    <span className="text-secondary" style={{ fontSize: '12px' }}>{config.division} / {year}年5月期（{year - 1}/06〜{year}/05）</span>
                    {loading && <DataLoading variant="inline" />}
                </>
            )}>
                <button type="button" className="rk_btn rk_btn_ghost m-1" onClick={backToCompany}>
                    <i className="fa-solid fa-arrow-left"></i>全社報告用フォーマットに戻る
                </button>
                <div className="m-1">
                    <select className="target" value={year} aria-label="期" onChange={(e) => setYear(Number(e.target.value))}>
                        {descending(getYears()).map(y => <option key={y} value={y}>{y}年5月期</option>)}
                    </select>
                </div>
                <div className="m-1">
                    <select className="target" value={division} aria-label="事業" onChange={(e) => { setDivision(e.target.value as QsDivision); setJump(''); }}>
                        <option value="order">注文事業</option>
                        <option value="spec">建売分譲事業</option>
                    </select>
                </div>
                <button type="button" className={`rk_btn m-1 ${tab === 'contract' ? '' : 'rk_btn_ghost'}`} aria-pressed={tab === 'contract'} onClick={() => setTab('contract')}>契約実績報告</button>
                <button type="button" className={`rk_btn m-1 ${tab === 'lead' ? '' : 'rk_btn_ghost'}`} aria-pressed={tab === 'lead'} onClick={() => setTab('lead')}>反響実績報告</button>
                <div className="m-1">
                    <select className="target" value={jump} aria-label="課・店舗へ移動" onChange={(e) => jumpTo(e.target.value)}>
                        <option value="">課・店舗へ移動</option>
                        {scopes.map(s => <option key={s.id} value={s.id}>{s.kind === 'shop' ? `　${s.label}` : s.label}</option>)}
                    </select>
                </div>
            </ControlCard>

            <div className="qs_card">
                <div className="qs_card_title">
                    {tab === 'contract' ? '契約実績報告' : '反響実績報告'}
                    <span className="qs_card_note">
                        {tab === 'contract' ? '会社実績と同じ判定（契約済み・解約）で数えています' : '販促媒体別反響推移と同じ定義で数えています'}
                    </span>
                    <span className="qs_legend">
                        {tab === 'contract' ? <>
                            <span><span className="qs_dot" style={{ background: '#b91c1c' }} />予算</span>
                            <span><span className="qs_dot" style={{ background: '#1d4ed8' }} />実績</span>
                            <span><span className="qs_dot" style={{ background: '#047857' }} />契約予定</span>
                        </> : <span>下段の％は歩留まり・「前年」は前の期の同じ月</span>}
                    </span>
                </div>
                <div className="qs_table_wrap">
                    {error ? (
                        <div className="alert alert-danger m-3" style={{ fontSize: '13px' }}>{error}</div>
                    ) : !data ? (
                        <div className="p-3"><DataLoading variant="block" label={tab === 'contract' ? '契約実績：データ取得中…' : '反響実績：データ取得中…'} /></div>
                    ) : (
                        <table className="qs_table">
                            {head}
                            <tbody>
                                {visibleScopes.map(scope => (
                                    <React.Fragment key={scope.id}>
                                        {tab === 'contract' ? contractRows(scope) : leadRows(scope)}
                                    </React.Fragment>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            <div className="qs_note">
                {tab === 'contract' ? <>
                    ※ 差異は「実績 − 予算」、下段の％は達成率（実績 ÷ 予算、切り捨て）です。まだ来ていない月は「-」です。合計列は期間の実績合計と予算合計から計算しています。<br />
                    ※ 昨対比は、合計列では<b>すでに過ぎた月だけ</b>で今期と前期を比べています（途中の四半期が低く見えないように）。<br />
                    ※ 契約予定は、当月より前の月は契約数をそのまま、当月以降は「{config.planRank} × ランク予定月」の人数です。<br />
                    {config.withBroker && <>※ 実績には仲介の契約（仲介契約日）を含みます。「うち仲介」はその数です（会社実績のかっこ内と同じ）。<br /></>}
                    ※ 店舗の行に FH は出していませんが、課・全店舗の数には含まれます（会社実績と同じ）。
                </> : <>
                    {division === 'spec'
                        ? <>※ 来場は初回面談・物件案内、次アポは2回目以降面談、契約は契約・仲介契約（契約済み）で数えています。日付が空のときは先の段の日付で数えます（販促媒体別反響推移（建売）と同じ）。<br /></>
                        : <>※ 来場は実来場（初回面談、初回面談が空なら2回目以降の面談・事前審査・契約）で数えています。<br /></>}
                    ※ 合計列は期間でまとめて数えています（同じお客様を二重に数えません）。歩留まりは合計した件数から計算しています。<br />
                    ※ 「前年」は前の期の同じ月（合計列は同じ期間）の数です。右の％は前年比で、列の月がすべて過ぎてから出します（途中の月や四半期が低く見えないように）。<br />
                    ※ 反響PH・来場PH は、総反響・来場を営業人数で割った1人あたりの数です。営業人数は {year}年5月期のスタッフ一覧で全社報告に出している在籍者です（課・全店舗は併売スタッフを1人として数えます）。
                </>}
            </div>
        </div>
    );
};

/** ⚠️ この画面専用。⚠️ ここにバッククォートを書かないこと */
const QS_CSS = `
.qs_page { display: flex; flex-direction: column; min-width: 0; }
.qs_page > .rk_head, .qs_page > .rk_bar, .qs_page > .qs_note { flex-shrink: 0; }
.qs_legend { margin-left: auto; font-size: 11px; font-weight: 500; color: #6b7280; display: flex; gap: 12px; flex-wrap: wrap; }
.qs_dot { display: inline-block; width: 9px; height: 9px; border-radius: 3px; margin-right: 4px; vertical-align: -1px; }

.qs_card { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; margin-top: 12px;
           flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.qs_card_title { padding: 12px 16px; font-weight: 700; font-size: 14px; border-bottom: 1px solid #eef0f3;
                 display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.qs_card_note { font-size: 11px; font-weight: 500; color: #6b7280; }
.qs_table_wrap { overflow: auto; flex: 1 1 auto; min-height: 0; }
.qs_table { border-collapse: separate; border-spacing: 0; width: 100%; min-width: 1500px; font-size: 12px; }

/* ⚠️ 見出しは2段。⚠️ 1段目の高さを 30px に固定し、2段目を top: 30px で貼る。⚠️ 片方だけ変えると重なる */
.qs_th { position: sticky; top: 30px; z-index: 2; background: #f8fafc; color: #4b5563;
         font-size: 11px; font-weight: 700; text-align: center; white-space: nowrap;
         padding: 6px 8px; border-bottom: 1px solid #e5e7eb; border-right: 1px solid #f1f5f9; }
thead tr:first-child .qs_th { top: 0; height: 30px; box-sizing: border-box; }
.qs_th[rowspan] { top: 0; }
.qs_th_label { left: 0; z-index: 5; min-width: 190px; }
.qs_th_q { background: #eef2ff; color: #3730a3; letter-spacing: .06em; }
.qs_th_total { background: #e0e7ff; color: #312e81; }
.qs_th_half { background: #dbeafe; color: #1e3a8a; }
.qs_th_year { background: #1e3a8a; color: #fff; }
.qs_th_month.is_now { color: #1d4ed8; box-shadow: inset 0 -2px 0 #2563eb; }

/* ⚠️ v2.2.164: 縦に伸びすぎるため ⚠️ 上下の余白は最小限（行間 1.25） */
.qs_td { padding: 2px 8px; line-height: 1.25; border-bottom: 1px solid #f1f5f9; border-right: 1px solid #f1f5f9;
         white-space: nowrap; vertical-align: middle; background: #fff; }
.qs_num { text-align: right; font-variant-numeric: tabular-nums; min-width: 58px; }
.qs_col_quarter { background: #f5f7ff; font-weight: 700; }
.qs_col_half { background: #eef4ff; font-weight: 700; }
.qs_col_year { background: #e8eefc; font-weight: 700; color: #1e3a8a; }

/* ⚠️ 左の2列は横スクロールしても残す */
.qs_scope { position: sticky; left: 0; z-index: 1; width: 120px; min-width: 120px; border-right: 1px solid #e5e7eb; }
.qs_item { position: sticky; left: 120px; z-index: 1; min-width: 92px; font-weight: 600; color: #374151; border-right: 1px solid #e5e7eb; }
.qs_item_group { padding-left: 18px; color: #4b5563; font-weight: 500; }
.qs_group_tag { display: block; font-size: 9px; font-weight: 700; color: #1d4ed8; letter-spacing: .04em; margin-left: -10px; line-height: 1.1; }
.qs_item_note { font-size: 9px; font-weight: 500; color: #9ca3af; line-height: 1.1; }
.qs_scope_name { font-weight: 700; font-size: 12px; white-space: normal; line-height: 1.3; }
.qs_scope_sub { font-size: 10px; color: #6b7280; margin-top: 2px; white-space: normal; }
.qs_scope_division { background: #1f2937; color: #f9fafb; }
.qs_scope_division .qs_scope_sub { color: #cbd5e1; }
.qs_scope_section { background: #eef2ff; }
.qs_scope_shop { background: #fafafa; }

/* ⚠️ 課の名前の下の開閉ボタン（2026-10-05）。⚠️ 課のセルの地色（#eef2ff）の上に置く */
.qs_shop_toggle { margin-top: 6px; border: 1px solid #c7d2fe; background: #fff; color: #3730a3;
                  font-size: 10px; font-weight: 700; border-radius: 999px; padding: 2px 9px; cursor: pointer; white-space: nowrap; }
.qs_shop_toggle:hover { background: #e0e7ff; }
.qs_shop_toggle.is_open { background: #3730a3; border-color: #3730a3; color: #fff; }
.qs_shop_toggle:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }

.qs_block_top > .qs_td { border-top: 2px solid #e5e7eb; }
.qs_tone_budget .qs_num { color: #b91c1c; }
.qs_tone_actual .qs_num { color: #1d4ed8; font-weight: 700; }
.qs_tone_plan .qs_num { color: #047857; }
/* ⚠️ 建売の「うち仲介」（v2.2.210）。⚠️ 実績の内訳なので小さく薄く */
.qs_tone_broker .qs_num { color: #6b7280; font-size: 11px; }
.qs_pos { color: #047857; font-weight: 700; }
.qs_neg { color: #b91c1c; font-weight: 700; }
.qs_rate { font-size: 10px; color: #6b7280; line-height: 1.1; }
.qs_rate.qs_pos, .qs_rate.qs_neg { font-weight: 600; }
/* ⚠️ v2.2.337 反響実績報告の前年（前の期の同じ月）と前年比 */
.qs_ly { font-size: 9px; color: #9ca3af; line-height: 1.1; }
.qs_ly .qs_pos, .qs_ly .qs_neg { font-weight: 600; }
/* ⚠️ 反響PH・来場PH（v2.2.164）。⚠️ 件数の行と見分けるため地色を変え、上に区切り線 */
.qs_tone_ph > .qs_td:not(.qs_scope) { background: #fbfaf5; }
.qs_tone_ph .qs_num { color: #92400e; }
.qs_ph_top > .qs_td:not(.qs_scope) { border-top: 1px dashed #e5e7eb; }
.qs_row:hover > .qs_td:not(.qs_scope) { background: #f8fafc; }

.qs_note { font-size: 11px; color: #6b7280; line-height: 1.8; margin-top: 10px; padding-bottom: 8px; }
@media (prefers-reduced-motion: reduce) { * { scroll-behavior: auto !important; } }
`;

export default QuarterSummary;
