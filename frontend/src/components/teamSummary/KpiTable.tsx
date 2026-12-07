import React from 'react';
import DataLoading from '../../shared/ui/DataLoading';
import { fmtNum, fmtPct, fmtYen, useSortable } from './teamSummaryRules';

/**
 * チームサマリー（v2.2.332）の表（販促媒体・キャンペーン・ペルソナで共通）。
 * ⚠️ 見出しを押すと並べ替える（もう一度押すと逆）。先頭の行が合計のときは pinFirst で固定する。
 * ⚠️ 読み込み中は表の場所に DataLoading を出す（真っ白で待たせない）。
 * ⚠️ v2.2.348 lastKey を渡すと、数の列の下に前の年の数と増減を出す（販促媒体ごとの昨対。行の r[lastKey] に同じキーの数がある）。
 * ⚠️ v2.2.353 率の列（歩留まり）も、前の年より良ければ右に緑の上向き矢印、悪ければ赤の下向き矢印。下に前の年の率と差（pt）。
 * ⚠️ v2.2.355 数の列（総反響・来場・次アポ・契約）は、率ではなく実数の差で比べる（矢印の向きも下の「昨年 ○・±○」も）。
 * ⚠️ v2.2.354 数の列のうち trend の列（v2.2.355 から総反響〜契約の4列）にも、前の年より多ければ緑の上向き、少なければ赤の下向き。v2.2.355 から矢印は塗りつぶし（SVG。TrendArrow）。
 */
export type Column = { key: string; label: string; kind: 'num' | 'pct' | 'yen'; group?: boolean; title?: string; trend?: boolean };

export const KPI_COLUMNS: Column[] = [
    { key: 'register', label: '総反響', kind: 'num', trend: true },
    { key: 'interview', label: '来場', kind: 'num', trend: true },
    { key: 'appointment', label: '次アポ', kind: 'num', trend: true },
    { key: 'contract', label: '契約', kind: 'num', trend: true },
    { key: 'interviewRate', label: '来場率', kind: 'pct', group: true, title: '来場 ÷ 総反響' },
    { key: 'appointmentRate', label: '次アポ率', kind: 'pct', title: '次アポ ÷ 総反響' },
    { key: 'contractRate', label: '契約率', kind: 'pct', title: '契約 ÷ 総反響' },
];

type Props = {
    nameKey: string;
    nameLabel: string;
    columns: Column[];
    rows: Record<string, unknown>[] | null;
    loading: boolean;
    error: string;
    /** 先頭の行を合計として固定する */
    pinFirst?: boolean;
    /** 印を付ける行（例：契約率がいちばん高い区切り） */
    best?: string;
    /** 昨対（v2.2.348）。行のこのキーに、前の年の数（{ register, interview, … }）が入っている */
    lastKey?: string;
};

const cell = (c: Column, v: unknown): string => {
    const n = typeof v === 'number' ? v : null;
    return c.kind === 'pct' ? fmtPct(n) : c.kind === 'yen' ? fmtYen(n) : fmtNum(n);
};
/**
 * 昨対の一言（例「昨年 120・+8」）。
 * ⚠️ v2.2.355 実数（総反響〜契約）は率ではなく実数の差で出す（2026-12-07 の指示。以前は「+8%」）。差が 0 のときは「±0」。
 */
export const lastYearText = (now: unknown, last: unknown): string | null => {
    if (typeof last !== 'number') return null;
    if (typeof now !== 'number') return `昨年 ${last.toLocaleString()}`;
    const diff = now - last;
    return `昨年 ${last.toLocaleString()}・${diff > 0 ? '+' : diff < 0 ? '' : '±'}${diff.toLocaleString()}`;
};

/**
 * 歩留まり（率）の昨対（v2.2.353）。前の年より良ければ up、悪ければ down、同じ・どちらかが出ないときは矢印なし。
 * ⚠️ 率は ② が小数1桁に丸めた値（ratesOf）。差は pt（ポイント）で出す。
 */
export const lastYearRate = (now: unknown, last: unknown): { text: string; dir: 'up' | 'down' | null; title: string } | null => {
    if (typeof last !== 'number') return null;
    if (typeof now !== 'number') return { text: `昨年 ${fmtPct(last)}`, dir: null, title: '' };
    const diff = Math.round((now - last) * 10) / 10;
    const pt = `${diff > 0 ? '+' : ''}${diff.toFixed(1)}pt`;
    return {
        text: `昨年 ${fmtPct(last)}・${pt}`,
        dir: diff > 0 ? 'up' : diff < 0 ? 'down' : null,
        title: `昨年 ${fmtPct(last)} → 今年 ${fmtPct(now)}（${pt}）`,
    };
};

type Trend = { dir: 'up' | 'down' | null; title: string };

/** 数の昨対の向き（v2.2.354。v2.2.355 から総反響〜契約の4列）。実数の差で、多ければ up、少なければ down。⚠️ 前の年が 0 でも今年が多ければ up */
export const lastYearCount = (now: unknown, last: unknown): Trend | null => {
    if (typeof now !== 'number' || typeof last !== 'number') return null;
    const diff = now - last;
    return {
        dir: diff > 0 ? 'up' : diff < 0 ? 'down' : null,
        title: `昨年 ${last.toLocaleString()} → 今年 ${now.toLocaleString()}（${diff > 0 ? '+' : ''}${diff.toLocaleString()}）`,
    };
};

/**
 * 昨対の矢印（良い＝緑・悪い＝赤）。⚠️ v2.2.355 塗りつぶしの矢印（軸のある形の SVG。2026-12-07 の指示）。
 *   ⚠️ 並べ替えの ▲▼ と見分けられるよう三角だけにしない。⚠️ 色は塗りの面が大きいので文字の色より一段淡く（teamSummaryStyle.ts）。
 */
const TrendArrow: React.FC<{ dir: 'up' | 'down' | null | undefined }> = ({ dir }) => (dir ? (
    <span className={`ts_trend is_${dir}`} role="img" aria-label={dir === 'up' ? '昨年より良い' : '昨年より悪い'}>
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
            <path d={dir === 'up' ? 'M6 0.5 11.5 6.5H8V11.5H4V6.5H0.5Z' : 'M6 11.5 11.5 5.5H8V0.5H4V5.5H0.5Z'} />
        </svg>
    </span>
) : null);

/** 0件は薄く（数字があるところに目が行くように） */
const cellClass = (c: Column, v: unknown): string => [c.group ? 'ts_group' : '', c.kind === 'num' && v === 0 ? 'ts_zero' : ''].join(' ').trim();

/**
 * 並べ替えの見出し（v2.2.333）。⚠️ 並べ替えていない列にも ⇅ を出して、押せることが分かるようにする。
 *   押すと ▼（多い順・高い順）、もう一度押すと ▲（少ない順・低い順）。名前の列は ▲（あいうえお順）から。
 */
export const SortHeader: React.FC<{ label: string; mark: string; title?: string; onClick: () => void }> = ({ label, mark, title, onClick }) => (
    <button type="button" className={`ts_sort ${mark ? 'is_on' : ''}`} onClick={onClick}
        title={`${title ? `${title}。` : ''}押すと並べ替え（もう一度押すと逆の順）`}>
        {label}<span className="ts_mark" aria-hidden="true">{mark || '⇅'}</span>
    </button>
);

/** 見出しのセルの aria-sort（読み上げで並べ替えの向きが伝わる） */
export const ariaSort = (mark: string): 'ascending' | 'descending' | undefined => (mark === '▲' ? 'ascending' : mark === '▼' ? 'descending' : undefined);

const KpiTable: React.FC<Props> = ({ nameKey, nameLabel, columns, rows, loading, error, pinFirst = false, best, lastKey }) => {
    // ⚠️ v2.2.333 既定は総反響の多い順（▼）。合計の行（pinFirst）は先頭のまま
    const { sorted, toggle, mark } = useSortable(rows ?? [], { key: 'register', dir: 'desc' }, pinFirst);
    if (error) return <div className="ts_error">{error}</div>;
    if (loading && !rows) return <DataLoading variant="block" />;
    return (
        <div className="ts_table_wrap" style={{ opacity: loading ? 0.6 : 1 }}>
            <table className="ts_table">
                <thead>
                    <tr>
                        <th aria-sort={ariaSort(mark(nameKey))}><SortHeader label={nameLabel} mark={mark(nameKey)} onClick={() => toggle(nameKey, 'asc')} /></th>
                        {columns.map((c) => (
                            <th key={c.key} aria-sort={ariaSort(mark(c.key))}>
                                <SortHeader label={c.label} mark={mark(c.key)} title={c.title} onClick={() => toggle(c.key)} />
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {sorted.length === 0 && <tr><td colSpan={columns.length + 1} style={{ textAlign: 'center', color: '#9ca3af' }}>該当するデータがありません</td></tr>}
                    {sorted.map((r, i) => (
                        <tr key={`${String(r[nameKey])}-${i}`} className={pinFirst && i === 0 ? 'ts_total' : best !== undefined && r[nameKey] === best ? 'ts_best' : ''}>
                            <td title={String(r[nameKey])}>{String(r[nameKey])}{best !== undefined && r[nameKey] === best && <span className="ts_badge ms-1">契約率トップ</span>}</td>
                            {columns.map((c) => {
                                const lastVal = lastKey ? (r[lastKey] as Record<string, unknown> | undefined)?.[c.key] : undefined;
                                const lastText = lastKey && c.kind === 'num' ? lastYearText(r[c.key], lastVal) : null;
                                const lastRate = lastKey && c.kind === 'pct' ? lastYearRate(r[c.key], lastVal) : null;
                                const lastCount = lastKey && c.kind === 'num' && c.trend ? lastYearCount(r[c.key], lastVal) : null;
                                const trend = lastRate ?? lastCount;
                                return (
                                    <td key={c.key} className={cellClass(c, r[c.key])} title={trend?.title || undefined}>
                                        {cell(c, r[c.key])}
                                        <TrendArrow dir={trend?.dir} />
                                        {lastText && <span className="ts_last">{lastText}</span>}
                                        {lastRate && <span className="ts_last">{lastRate.text}</span>}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default KpiTable;
