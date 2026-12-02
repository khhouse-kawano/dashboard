import React from 'react';
import DataLoading from '../../shared/ui/DataLoading';
import { fmtNum, fmtPct, fmtYen, useSortable } from './teamSummaryRules';

/**
 * チームサマリー（v2.2.332）の表（販促媒体・キャンペーン・ペルソナで共通）。
 * ⚠️ 見出しを押すと並べ替える（もう一度押すと逆）。先頭の行が合計のときは pinFirst で固定する。
 * ⚠️ 読み込み中は表の場所に DataLoading を出す（真っ白で待たせない）。
 */
export type Column = { key: string; label: string; kind: 'num' | 'pct' | 'yen'; group?: boolean; title?: string };

export const KPI_COLUMNS: Column[] = [
    { key: 'register', label: '総反響', kind: 'num' },
    { key: 'interview', label: '来場', kind: 'num' },
    { key: 'appointment', label: '次アポ', kind: 'num' },
    { key: 'contract', label: '契約', kind: 'num' },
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
};

const cell = (c: Column, v: unknown): string => {
    const n = typeof v === 'number' ? v : null;
    return c.kind === 'pct' ? fmtPct(n) : c.kind === 'yen' ? fmtYen(n) : fmtNum(n);
};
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

const KpiTable: React.FC<Props> = ({ nameKey, nameLabel, columns, rows, loading, error, pinFirst = false, best }) => {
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
                            {columns.map((c) => <td key={c.key} className={cellClass(c, r[c.key])}>{cell(c, r[c.key])}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default KpiTable;
