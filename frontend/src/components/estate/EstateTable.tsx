import React from 'react';
import DataLoading from '../../shared/ui/DataLoading';
import SortableTh from '../../shared/ui/SortableTh';
import type { ColumnDef } from '../../shared/hooks/useColumnVisibility';
import PortalBadge from './PortalBadge';
import { hoursSince, monthDay } from '../../shared/format/jstDate';
import { SEEN_OLD_HOURS, STATUS_LABEL, TYPE_LABEL, siteLabel, type EstateListRow, type EstatePick } from './estateTypes';

/**
 * 土地情報の表（v2.2.367 新規。Estate.tsx から分けた）。⚠️ 描くだけ。読み込み・並べ替え・選ぶのは呼ぶ側。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 列は COLUMNS（表示する項目のチェックボックスで出し入れ。shared/hooks/useColumnVisibility.ts）。物件と選ぶ欄は外せない。
 * ⚠️ 並べ替えのできる列は sortKey を持つ（② の sort と同じキー）。
 * ⚠️ v2.2.376 物件名の下に小さく「確認 12/10」（最後に一覧で確かめた日。SEEN_OLD_HOURS を過ぎたら薄く）。⚠️ 売却済みは表にも地図にも出さない（② が販売中だけ返す。2026-12-10 の指示）。
 * ⚠️ v2.2.368 初めて見た日・最後に見た日の列は出さない（2026-12-09 の指示）。並びの既定（最後に見た日の新しい順）と URL の sort=lastSeen・firstSeen はそのまま使える。
 * ⚠️ v2.2.374 学校区の列（小学校区・中学校区）。② schoolDistrict/assign.ts が付けたもの。境目の近く・町の中で分かれている物件は「要確認」、
 *   町の中心で判定した物件は「町の中心」の印。
 * ⚠️ 見た目の CSS は Estate.tsx の edb_。
 * ─────────────────────────────────────────────
 */
export type EstateSortKey = 'lastSeen' | 'firstSeen' | 'price' | 'tsubo' | 'tsuboPrice';
export type EstateColumnKey =
    | 'title' | 'portal' | 'address' | 'access' | 'price' | 'tsubo' | 'landArea' | 'tsuboPrice' | 'ratio'
    | 'school' | 'company' | 'condition' | 'status' | 'others' | 'history';

type EstateColumn = ColumnDef<EstateColumnKey> & { sortKey?: EstateSortKey; num?: boolean; minWidth?: number };

export const ESTATE_COLUMNS: EstateColumn[] = [
    { key: 'title', label: '物件', fixed: true, minWidth: 240 },
    { key: 'portal', label: 'サイト' },
    { key: 'address', label: '所在地', minWidth: 160 },
    { key: 'access', label: '交通', minWidth: 160 },
    { key: 'price', label: '価格', sortKey: 'price', num: true },
    { key: 'tsubo', label: '坪数', sortKey: 'tsubo', num: true },
    { key: 'landArea', label: '土地面積', hidden: true, num: true },
    { key: 'tsuboPrice', label: '坪単価', sortKey: 'tsuboPrice', num: true },
    { key: 'ratio', label: '建ぺい／容積', num: true },
    { key: 'school', label: '学校区', minWidth: 130 },
    { key: 'company', label: '掲載会社', minWidth: 140 },
    { key: 'condition', label: '建築条件', hidden: true },
    { key: 'status', label: '状態', hidden: true },
    { key: 'others', label: 'ほかに掲載', minWidth: 130 },
    { key: 'history', label: '履歴' },
];

/** 直近7日の印（新着・値下げ・値上げ） */
const isRecent = (s: string | null, days = 7): boolean => {
    if (!s) return false;
    const t = Date.parse(s.replace(' ', 'T') + '+09:00');
    return Number.isFinite(t) && Date.now() - t < days * 86400e3;
};

export const toPick = (r: EstateListRow): EstatePick => ({ id: r.id, site: r.site, url: r.url, title: r.title });

const cell = (key: EstateColumnKey, r: EstateListRow, onHistory: (id: number) => void): React.ReactNode => {
    switch (key) {
        case 'title':
            return (
                <>
                    <div>
                        {isRecent(r.firstSeenAt) && <span className="edb_pill is_new">新着</span>}
                        {isRecent(r.downAt) && <span className="edb_pill is_down">値下げ</span>}
                        {isRecent(r.upAt) && <span className="edb_pill is_up">値上げ</span>}
                        <span className="edb_pill is_type">{TYPE_LABEL[r.propertyType] ?? r.propertyType}</span>
                    </div>
                    <a className="edb_title" href={r.url} target="_blank" rel="noopener noreferrer" title={`${siteLabel(r.site)}で開く`}>
                        {r.title || '（物件名なし）'}
                    </a>
                    <div className={`edb_seen${(hoursSince(r.lastSeenAt) ?? Infinity) >= SEEN_OLD_HOURS ? ' is_old' : ''}`} title="最後にポータルの一覧で確かめた日">
                        確認 {monthDay(r.lastSeenAt)}
                    </div>
                </>
            );
        case 'portal': return <PortalBadge site={r.site} withLabel />;
        case 'address': return r.address;
        case 'access': return <span className="edb_sub">{r.access}</span>;
        case 'price': return r.priceText;
        case 'tsubo': return r.tsubo !== null ? `${r.tsubo.toLocaleString()}坪` : '-';
        case 'landArea': return r.landAreaText || '-';
        case 'tsuboPrice': return r.tsuboPrice !== null ? `${r.tsuboPrice.toLocaleString()}万円` : '-';
        case 'ratio': return `${r.coverage ?? '-'}％／${r.floorArea ?? '-'}％`;
        case 'school':
            if (r.elementarySchool === '' && r.juniorHighSchool === '') return <span className="edb_sub">-</span>;
            return (
                <>
                    {r.schoolNearBoundary && (
                        <span className="edb_pill is_check" title="学校区の境目の近くか、町の中で学校区が分かれています。教育委員会の通学区域で確かめてください">要確認</span>
                    )}
                    {r.geoSource === 'address' && (
                        <span className="edb_pill is_type" title="所在地が町名までのため、町の中心の位置で判定しています">町の中心</span>
                    )}
                    <div className="edb_school">小 {r.elementarySchool || '-'}</div>
                    <div className="edb_school">中 {r.juniorHighSchool || '-'}</div>
                </>
            );
        case 'company': return r.company;
        case 'condition': return r.buildingCondition || '-';
        case 'status': return STATUS_LABEL[r.status] ?? r.status;
        case 'others':
            return r.others.length === 0 ? '' : (
                <div className="edb_others">
                    {r.others.map((o) => (
                        <a key={o.id} href={o.url} target="_blank" rel="noopener noreferrer" title={`${siteLabel(o.site)}で開く`}>
                            <PortalBadge site={o.site} size={14} />{o.priceText}{o.status !== 'active' ? `（${STATUS_LABEL[o.status] ?? o.status}）` : ''}
                        </a>
                    ))}
                </div>
            );
        case 'history': return <button type="button" className="edb_link" onClick={() => onHistory(r.id)}>履歴</button>;
        default: return null;
    }
};

type Props = {
    rows: EstateListRow[];
    loading: boolean;
    error: string;
    columns: EstateColumn[];
    mark: (key: EstateSortKey) => string;
    onSort: (key: EstateSortKey) => void;
    picked: ReadonlySet<number>;
    onTogglePick: (p: EstatePick) => void;
    /** 読み込んだ行をまとめて選ぶ（true）／外す（false） */
    onPickRows: (rows: EstateListRow[], pick: boolean) => void;
    onHistory: (id: number) => void;
    wrapRef: React.RefObject<HTMLDivElement | null>;
    onScroll: () => void;
};

const EstateTable: React.FC<Props> = ({ rows, loading, error, columns, mark, onSort, picked, onTogglePick, onPickRows, onHistory, wrapRef, onScroll }) => {
    const allPicked = rows.length > 0 && rows.every((r) => picked.has(r.id));
    const span = columns.length + 1;
    return (
        <div className="edb_table_wrap" ref={wrapRef} onScroll={onScroll}>
            <table className="edb_table">
                <thead>
                    <tr>
                        <th className="edb_th edb_pick_td">
                            <input type="checkbox" checked={allPicked} disabled={rows.length === 0} aria-label="読み込んだ物件をすべて選ぶ"
                                title="読み込んだ物件をすべて選ぶ／外す" onChange={() => onPickRows(rows, !allPicked)} />
                        </th>
                        {columns.map((c) => (c.sortKey
                            ? <SortableTh key={c.key} className="edb_th" numClass={c.num ? 'edb_num' : undefined} label={c.label} mark={mark(c.sortKey)}
                                onClick={() => c.sortKey && onSort(c.sortKey)} />
                            : <th key={c.key} className={`edb_th${c.num ? ' edb_num' : ''}`}>{c.label}</th>))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r) => (
                        <tr key={r.id} className={`edb_row${picked.has(r.id) ? ' is_picked' : ''}`}>
                            <td className="edb_td edb_pick_td">
                                <input type="checkbox" checked={picked.has(r.id)} aria-label={`${r.title || '物件'}を選ぶ`} onChange={() => onTogglePick(toPick(r))} />
                            </td>
                            {columns.map((c) => (
                                <td key={c.key} className={`edb_td${c.num ? ' edb_num' : ''}`}
                                    style={c.minWidth ? { minWidth: c.minWidth } : undefined}>
                                    {cell(c.key, r, onHistory)}
                                </td>
                            ))}
                        </tr>
                    ))}
                    {loading && <DataLoading variant="row" colSpan={span} />}
                    {!loading && rows.length === 0 && error === '' && (
                        <tr><td className="edb_td edb_empty" colSpan={span}>条件に合う物件はありません</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
};

export default EstateTable;
