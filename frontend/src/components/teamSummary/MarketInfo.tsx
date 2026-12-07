import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { useSortable } from '../../shared/hooks/useSortable';
import DataLoading from '../../shared/ui/DataLoading';
import SegmentToggle from '../../shared/ui/SegmentToggle';
import SortableTh from '../../shared/ui/SortableTh';
import { useOnceStyle } from '../../shared/ui/useOnceStyle';
import ChartBlock from '../../shared/market/ChartBlock';
import PopulationPyramid from '../../shared/market/PopulationPyramid';
import HouseholdBreakdown from '../../shared/market/HouseholdBreakdown';
import { CATEGORY_COLOR, INK, axisTick, formatCount, tooltipStyle } from '../../shared/market/chartTheme';
import { HOUSEHOLD_TYPES, toHouseholds, toPyramid } from '../../shared/market/marketData';
import type { HouseholdType } from '../../shared/market/marketData';

/**
 * チームサマリーの市況情報（v2.2.356 新規）。② の team_summary_market（features/teamSummary/market.ts）を表示する。
 *
 * ─────────────────────────────────────────────
 * 選んだ課・店舗の商圏（表 trade_area）の市町村ごとに、エリア全体（統計）と自社（選んだ店舗のお客様）の数を並べる。
 *   ・上：見る範囲（商圏合計 / 市町村）。KH鹿児島店なら「商圏合計｜鹿児島市｜日置市」。表の行を押しても切り替わる。
 *   ・カード：エリア全体（人口・世帯数・着工）と自社（総反響・来場・契約・着工・シェア）を分けて出す。
 *   ・タブ：市町村の表／着工とシェア／人口・世帯（マーケット情報の詳細と同じ部品。モーダルではなく最初から開いておく）。
 * ⚠️ 表は「商圏合計」（先頭に固定・色つき）、市町村、「商圏の外・住所不明」（自社だけ。合計には入らない）の順。
 *   見出しを2段にし、エリア全体（灰）・自社（青）・シェア（緑）の色で、どの数かが分かるようにする（2026-12-07 の指示）。
 * ⚠️ 期間は親（チームサマリーの上の期間）のまま。⚠️ エリアの着工は統計のある月だけ（シェアも同じ月で比べる）。
 * ⚠️ 人口・世帯は統計の1時点（期間で変わらない）。
 * ⚠️ 見た目は GoogleReview.tsx に合わせる（接頭辞 mi_。useOnceStyle）。
 * ─────────────────────────────────────────────
 */

type Counts = { register: number; interview: number; contract: number; construction: number; constructionStats: number };
export type MarketInfoRow = Counts & {
    key: string;
    pref: string;
    population: number | null;
    households: number | null;
    areaStarts: number | null;
    male: number[] | null;
    female: number[] | null;
    householdTypes: Record<string, number[]> | null;
    monthly: { month: string; area: number | null; ours: number }[];
};
export type MarketInfoData = {
    division: 'order' | 'spec';
    period: { from: string; to: string };
    stats: { from: string | null; to: string | null; covered: number; months: number };
    targets: { shop: string; areas: string[]; source: string | null }[];
    unmatched: string[];
    rows: MarketInfoRow[];
    outside: Counts;
};

type Tab = 'table' | 'starts' | 'people';
const TOTAL = '';

const CSS = `
.mi_wrap { display: flex; flex-direction: column; gap: 10px; font-size: 12px; color: #1f2937; }
.mi_targets { font-size: 11px; color: #4b5563; }
.mi_targets b { color: #1f2937; }
.mi_warn { font-size: 11px; color: #92400e; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 6px 10px; }
.mi_bar { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; }
.mi_bar_label { font-size: 11px; color: #6b7280; font-weight: 700; }
.mi_select { font-size: 12px; border: 1px solid #d1d5db; border-radius: 8px; padding: 4px 8px; background: #fff; }
.mi_kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; }
.mi_group { border-radius: 10px; padding: 8px 10px; border: 1px solid #e5e7eb; }
.mi_group.is_area { background: #f8fafc; }
.mi_group.is_ours { background: #eff6ff; border-color: #bfdbfe; }
.mi_group_head { font-size: 11px; font-weight: 700; margin-bottom: 6px; display: flex; align-items: center; gap: 6px; }
.mi_group.is_area .mi_group_head { color: #475569; }
.mi_group.is_ours .mi_group_head { color: #1d4ed8; }
.mi_group_cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 6px; }
.mi_kpi { background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 6px 8px; }
.mi_kpi_label { font-size: 10px; color: #6b7280; }
.mi_kpi_value { font-size: 17px; font-weight: 700; font-variant-numeric: tabular-nums; }
.mi_kpi.is_share .mi_kpi_value { color: #15803d; }
.mi_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; max-height: 520px; background: #fff; }
.mi_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.mi_table th { position: sticky; z-index: 1; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 6px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
.mi_table thead tr:first-child th { top: 0; }
.mi_table thead tr:nth-child(2) th { top: 29px; }
.mi_table th.mi_grp { text-align: center; font-size: 11px; border-bottom: 2px solid; }
.mi_table th.is_area, .mi_table td.is_area { background: #f8fafc; }
.mi_table th.mi_grp.is_area { color: #475569; border-bottom-color: #94a3b8; }
.mi_table th.is_ours, .mi_table td.is_ours { background: #f5f9ff; }
.mi_table th.mi_grp.is_ours { color: #1d4ed8; background: #eff6ff; border-bottom-color: #60a5fa; }
.mi_table th.is_share, .mi_table td.is_share { background: #f3fbf6; }
.mi_table th.mi_grp.is_share { color: #15803d; background: #ecfdf3; border-bottom-color: #4ade80; }
.mi_table td { border-bottom: 1px solid #f1f5f9; padding: 6px 10px; white-space: nowrap; }
.mi_table td.mi_num, .mi_table th.mi_num { text-align: right; font-variant-numeric: tabular-nums; }
.mi_table tbody tr.is_row { cursor: pointer; }
.mi_table tbody tr.is_row:hover td { filter: brightness(0.97); }
.mi_table tbody tr.is_on td { box-shadow: inset 0 0 0 9999px rgba(37, 99, 235, 0.08); }
.mi_table tbody tr.is_on td:first-child { box-shadow: inset 3px 0 0 #2563eb, inset 0 0 0 9999px rgba(37, 99, 235, 0.08); }
.mi_table tbody tr.is_total td { font-weight: 700; border-bottom: 2px solid #cbd5e1; }
.mi_table tbody tr.is_outside td { color: #6b7280; font-style: italic; }
.mi_tag { display: inline-block; font-size: 10px; font-weight: 700; border-radius: 999px; padding: 1px 7px; margin-right: 6px; font-style: normal; }
.mi_tag.is_total { color: #92400e; background: #fef3c7; }
.mi_tag.is_outside { color: #4b5563; background: #f3f4f6; }
.mi_pref { font-size: 10px; color: #9ca3af; margin-left: 6px; }
.mi_note { font-size: 11px; color: #6b7280; }
.mi_empty { color: #9ca3af; text-align: center; padding: 16px; }
`;

const n = (v: number | null): string => (v === null ? '—' : formatCount(v));
const shareOf = (ours: number, area: number | null): number | null => (area === null || area === 0 ? null : ours / area);
const pctText = (v: number | null): string => (v === null ? '—' : `${(v * 100).toFixed(1)}%`);
const monthText = (ym: string): string => ym.replace('-', '/');
const sumNullable = (values: (number | null)[]): number | null =>
    values.every((v) => v === null) ? null : values.reduce<number>((a, v) => a + (v ?? 0), 0);

/** 市町村の行をまとめる（商圏合計・選んだ市町村） */
const aggregate = (rows: MarketInfoRow[]) => {
    const add = (k: keyof Counts) => rows.reduce((a, r) => a + r[k], 0);
    const counts: Counts = { register: add('register'), interview: add('interview'), contract: add('contract'), construction: add('construction'), constructionStats: add('constructionStats') };
    const areaStarts = sumNullable(rows.map((r) => r.areaStarts));
    const bands = (k: 'male' | 'female') => rows.reduce<number[]>((acc, r) => (r[k] ?? []).map((v, i) => (acc[i] ?? 0) + v), []);
    const byType: Record<string, Partial<Record<HouseholdType, number>>> = {};
    for (const r of rows) {
        for (const [type, values] of Object.entries(r.householdTypes ?? {})) {
            const e = byType[type] ?? {};
            HOUSEHOLD_TYPES.forEach((key, i) => { e[key] = (e[key] ?? 0) + (values[i] ?? 0); });
            byType[type] = e;
        }
    }
    const months = rows[0]?.monthly.map((m) => m.month) ?? [];
    const monthly = months.map((month, i) => {
        const area = sumNullable(rows.map((r) => r.monthly[i]?.area ?? null));
        const ours = rows.reduce((a, r) => a + (r.monthly[i]?.ours ?? 0), 0);
        const share = shareOf(ours, area);
        return { month: monthText(month), area, ours, share: share === null ? null : share * 100 };
    });
    return {
        ...counts,
        population: sumNullable(rows.map((r) => r.population)),
        households: sumNullable(rows.map((r) => r.households)),
        areaStarts,
        share: shareOf(counts.constructionStats, areaStarts),
        pyramid: toPyramid(bands('male'), bands('female')),
        breakdown: toHouseholds(byType),
        monthly,
    };
};

type Props = { data: MarketInfoData | null; loading: boolean; error: string; shopLabel: string };

const MarketInfo: React.FC<Props> = ({ data, loading, error, shopLabel }) => {
    useOnceStyle('team-summary-market', CSS);
    const [scope, setScope] = useState<string>(TOTAL);
    const [tab, setTab] = useState<Tab>('table');
    const rows = useMemo(() => data?.rows ?? [], [data]);
    // ⚠️ 条件が変わって選んでいた市町村が無くなったら商圏合計に戻す
    const current = rows.some((r) => r.key === scope) ? scope : TOTAL;
    const picked = useMemo(() => aggregate(current === TOTAL ? rows : rows.filter((r) => r.key === current)), [rows, current]);
    const total = useMemo(() => aggregate(rows), [rows]);

    const tableRows = useMemo(() => rows.map((r) => ({ ...r, share: shareOf(r.constructionStats, r.areaStarts) })), [rows]);
    const { sorted, toggle, mark } = useSortable(tableRows, { key: 'register', dir: 'desc' });

    const isSpec = data?.division === 'spec';
    const startLabel = isSpec ? '着工（分譲）' : '着工（持家）';
    const color = isSpec ? CATEGORY_COLOR.建売 : CATEGORY_COLOR.注文;

    if (error) return <div className="ts_error" role="alert">{error}</div>;
    if (loading || data === null) return <DataLoading variant="block" />;
    if (rows.length === 0) {
        return <div className="mi_wrap"><div className="mi_empty">この課・店舗には商圏が登録されていません（{data.targets.map((t) => t.shop).join('・') || '対象なし'}）。</div></div>;
    }

    const statsNote = data.stats.covered < data.stats.months
        ? `エリアの着工の統計は ${data.stats.from ?? '—'}〜${data.stats.to ?? '—'} です。期間 ${data.stats.months} か月のうち統計のある ${data.stats.covered} か月で比べています（シェアも同じ月）。`
        : '';
    const scopeOptions = [{ value: TOTAL, label: '商圏合計' }, ...rows.map((r) => ({ value: r.key, label: r.key }))];
    const th = (label: string, key: string, cls: string) => (
        <SortableTh label={label} mark={mark(key)} onClick={() => toggle(key)} className={cls} numClass="mi_num" />
    );
    const select = (key: string) => setScope(key === current ? TOTAL : key);
    const scopeName = current === TOTAL ? '商圏合計' : current;

    return (
        <div className="mi_wrap">
            <div className="mi_targets">
                商圏：{data.targets.map((t) => (
                    <span key={t.shop}><b>{t.shop}</b>（{t.areas.length > 0 ? t.areas.join('・') : '登録なし'}{t.source ? `。表に無いため ${t.source} を使用` : ''}） </span>
                ))}
            </div>
            {data.unmatched.length > 0 && <div className="mi_warn">統計に見つからない市町村があります：{data.unmatched.join('・')}</div>}
            {statsNote && <div className="mi_warn">{statsNote}</div>}

            <div className="mi_bar">
                <span className="mi_bar_label">見る範囲</span>
                {scopeOptions.length <= 10
                    ? <SegmentToggle label="見る範囲" value={current} options={scopeOptions} onChange={setScope} />
                    : (
                        <select className="mi_select" aria-label="見る範囲" value={current} onChange={(e) => setScope(e.target.value)}>
                            {scopeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                    )}
            </div>

            <div className="mi_kpis">
                <div className="mi_group is_area" aria-label="エリア全体（統計）">
                    <div className="mi_group_head">エリア全体（統計）・{scopeName}</div>
                    <div className="mi_group_cards">
                        <div className="mi_kpi"><div className="mi_kpi_label">人口</div><div className="mi_kpi_value">{n(picked.population)}</div></div>
                        <div className="mi_kpi"><div className="mi_kpi_label">世帯数</div><div className="mi_kpi_value">{n(picked.households)}</div></div>
                        <div className="mi_kpi"><div className="mi_kpi_label">{startLabel}</div><div className="mi_kpi_value">{n(picked.areaStarts)}</div></div>
                    </div>
                </div>
                <div className="mi_group is_ours" aria-label={`自社（${shopLabel}）`}>
                    <div className="mi_group_head">自社（{shopLabel}）・{scopeName}</div>
                    <div className="mi_group_cards">
                        <div className="mi_kpi"><div className="mi_kpi_label">総反響</div><div className="mi_kpi_value">{formatCount(picked.register)}</div></div>
                        <div className="mi_kpi"><div className="mi_kpi_label">来場</div><div className="mi_kpi_value">{formatCount(picked.interview)}</div></div>
                        <div className="mi_kpi"><div className="mi_kpi_label">契約</div><div className="mi_kpi_value">{formatCount(picked.contract)}</div></div>
                        <div className="mi_kpi"><div className="mi_kpi_label">着工</div><div className="mi_kpi_value">{formatCount(picked.construction)}</div></div>
                        <div className="mi_kpi is_share" title="自社の着工 ÷ エリア全体の着工（統計のある月）"><div className="mi_kpi_label">シェア</div><div className="mi_kpi_value">{pctText(picked.share)}</div></div>
                    </div>
                </div>
            </div>

            <SegmentToggle label="市況情報の表示" value={tab} onChange={setTab}
                options={[{ value: 'table', label: '市町村の表' }, { value: 'starts', label: '着工とシェア' }, { value: 'people', label: '人口・世帯' }]} />

            {tab === 'table' && (
                <div className="mi_table_wrap">
                    <table className="mi_table">
                        <thead>
                            <tr>
                                <th rowSpan={2}>市町村</th>
                                <th colSpan={3} className="mi_grp is_area">エリア全体（統計）</th>
                                <th colSpan={4} className="mi_grp is_ours">自社（{shopLabel}）</th>
                                <th className="mi_grp is_share">シェア</th>
                            </tr>
                            <tr>
                                {th('人口', 'population', 'is_area')}
                                {th('世帯数', 'households', 'is_area')}
                                {th(startLabel, 'areaStarts', 'is_area')}
                                {th('総反響', 'register', 'is_ours')}
                                {th('来場', 'interview', 'is_ours')}
                                {th('契約', 'contract', 'is_ours')}
                                {th('着工', 'construction', 'is_ours')}
                                {th('自社÷エリア', 'share', 'is_share')}
                            </tr>
                        </thead>
                        <tbody>
                            <tr className={`is_row is_total ${current === TOTAL ? 'is_on' : ''}`} onClick={() => setScope(TOTAL)}>
                                <td><span className="mi_tag is_total">商圏合計</span>{rows.length}市町村</td>
                                <td className="mi_num is_area">{n(total.population)}</td>
                                <td className="mi_num is_area">{n(total.households)}</td>
                                <td className="mi_num is_area">{n(total.areaStarts)}</td>
                                <td className="mi_num is_ours">{formatCount(total.register)}</td>
                                <td className="mi_num is_ours">{formatCount(total.interview)}</td>
                                <td className="mi_num is_ours">{formatCount(total.contract)}</td>
                                <td className="mi_num is_ours">{formatCount(total.construction)}</td>
                                <td className="mi_num is_share">{pctText(total.share)}</td>
                            </tr>
                            {sorted.map((r) => (
                                <tr key={r.key} className={`is_row ${current === r.key ? 'is_on' : ''}`} onClick={() => select(r.key)} aria-selected={current === r.key}>
                                    <td>{r.key}<span className="mi_pref">{r.pref}</span></td>
                                    <td className="mi_num is_area">{n(r.population)}</td>
                                    <td className="mi_num is_area">{n(r.households)}</td>
                                    <td className="mi_num is_area">{n(r.areaStarts)}</td>
                                    <td className="mi_num is_ours">{formatCount(r.register)}</td>
                                    <td className="mi_num is_ours">{formatCount(r.interview)}</td>
                                    <td className="mi_num is_ours">{formatCount(r.contract)}</td>
                                    <td className="mi_num is_ours">{formatCount(r.construction)}</td>
                                    <td className="mi_num is_share">{pctText(r.share)}</td>
                                </tr>
                            ))}
                            <tr className="is_outside" title="住所が商圏のどの市町村にも当たらないお客様（商圏の外・住所が無い）。商圏合計には入りません">
                                <td><span className="mi_tag is_outside">商圏の外・住所不明</span></td>
                                <td className="mi_num is_area">—</td>
                                <td className="mi_num is_area">—</td>
                                <td className="mi_num is_area">—</td>
                                <td className="mi_num is_ours">{formatCount(data.outside.register)}</td>
                                <td className="mi_num is_ours">{formatCount(data.outside.interview)}</td>
                                <td className="mi_num is_ours">{formatCount(data.outside.contract)}</td>
                                <td className="mi_num is_ours">{formatCount(data.outside.construction)}</td>
                                <td className="mi_num is_share">—</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            )}

            {tab === 'starts' && (
                <div>
                    <div className="mi_note">{scopeName}の月ごと。統計の無い月は線が途切れます。</div>
                    <ChartBlock title={`エリア全体の${startLabel}（統計）`} height={220}>
                        <LineChart data={picked.monthly} margin={{ top: 4, right: 12, bottom: 0, left: -18 }}>
                            <CartesianGrid stroke={INK.grid} vertical={false} />
                            <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={{ stroke: INK.grid }} />
                            <YAxis tick={axisTick} allowDecimals={false} tickLine={false} axisLine={false} width={52} />
                            <Tooltip {...tooltipStyle} formatter={(v: number) => formatCount(v)} />
                            <Line type="monotone" dataKey="area" name="エリアの着工" stroke={INK.secondary} strokeWidth={2} dot={{ r: 2 }} connectNulls={false} />
                        </LineChart>
                    </ChartBlock>
                    <ChartBlock title={`自社の着工（${shopLabel}）`} height={200}>
                        <BarChart data={picked.monthly} margin={{ top: 4, right: 12, bottom: 0, left: -18 }}>
                            <CartesianGrid stroke={INK.grid} vertical={false} />
                            <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={{ stroke: INK.grid }} />
                            <YAxis tick={axisTick} allowDecimals={false} tickLine={false} axisLine={false} width={52} />
                            <Tooltip {...tooltipStyle} formatter={(v: number) => formatCount(v)} />
                            <Bar dataKey="ours" name="自社の着工" fill={color} radius={[3, 3, 0, 0]} />
                        </BarChart>
                    </ChartBlock>
                    <ChartBlock title="シェアの推移" note="自社の着工 ÷ エリア全体の着工。分母が0・統計の無い月は線が途切れます" height={200}>
                        <LineChart data={picked.monthly} margin={{ top: 4, right: 12, bottom: 0, left: -18 }}>
                            <CartesianGrid stroke={INK.grid} vertical={false} />
                            <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={{ stroke: INK.grid }} />
                            <YAxis tick={axisTick} tickLine={false} axisLine={false} width={52} unit="%" />
                            <Tooltip {...tooltipStyle} formatter={(v) => (typeof v === 'number' ? `${v.toFixed(1)}%` : '—')} />
                            <Line type="monotone" dataKey="share" name="シェア" stroke={color} strokeWidth={2} dot={{ r: 2 }} connectNulls={false} />
                        </LineChart>
                    </ChartBlock>
                </div>
            )}

            {tab === 'people' && (
                <div>
                    <div className="mi_note">{scopeName}。人口・世帯は統計の1時点です（期間を変えても同じ値）。</div>
                    <PopulationPyramid data={picked.pyramid} height={420} />
                    <HouseholdBreakdown groups={picked.breakdown.groups} detail={picked.breakdown.detail} />
                </div>
            )}
        </div>
    );
};

export default MarketInfo;
