import React from 'react';
import DataLoading from '../ui/DataLoading';
import SortableTh from '../ui/SortableTh';
import type { ColumnDef } from '../hooks/useColumnVisibility';
import PortalBadge from './PortalBadge';
import { hoursSince, monthDay } from '../format/jstDate';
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
 * ⚠️ v2.2.376 shared/estate/ に移した（土地情報 components/estate/Estate.tsx と顧客の編集の土地検索 shared/estate/EstateWishSearch.tsx で使う）。
 *   見た目の CSS（接頭辞 edb_）もここで持つ（ESTATE_TABLE_CSS）。⚠️ picked などを渡さなければ選ぶ欄は出ない。履歴の列は onHistory を渡したときだけ意味がある（呼ぶ側で列を外す）。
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

export const ESTATE_TABLE_CSS = `
/* ⚠️ v2.2.369 表は残りの高さいっぱい（以前は max-height: calc(100vh - 330px) の決め打ちで、外枠のスクロールと重なっていた）。低い画面では 260px を下限にし、外枠（土地情報の .edb_wrap）がスクロールする。⚠️ v2.2.376 height を渡すと決まった高さ（顧客の編集の土地検索）。
   ⚠️ position: relative は、行の中の読み上げ用の文字（visually-hidden。position: absolute）を表の枠の中に閉じ込めるため（無いと画面全体が 1000px 以上伸びていた） */
.edb_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; flex: 1 1 0; min-height: 260px; position: relative; }
.edb_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.edb_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 9px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
.edb_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
.edb_row:hover > .edb_td { background: #f8fafc; }
.edb_num { white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; }
.edb_title { font-weight: 700; color: #1d4ed8; overflow-wrap: anywhere; }
.edb_sub { font-size: 11px; color: #9ca3af; overflow-wrap: anywhere; }
.edb_pill { display: inline-block; border-radius: 999px; font-size: 10.5px; font-weight: 700; padding: 0 7px; margin-right: 4px; white-space: nowrap; }
.edb_pill.is_new { background: #fee2e2; color: #991b1b; }
.edb_pill.is_down { background: #ffedd5; color: #9a3412; }
.edb_pill.is_up { background: #e0e7ff; color: #3730a3; }
.edb_pill.is_check { background: #fef3c7; color: #92400e; }
.edb_seen { font-size: 11px; color: #6b7280; }
.edb_seen.is_old { color: #c0c4cc; }
.edb_pill.is_type { background: #f1f5f9; color: #334155; }
.edb_link { border: none; background: none; padding: 0; color: #1d4ed8; cursor: pointer; font: inherit; white-space: nowrap; }
.edb_link:hover { text-decoration: underline; }
.edb_empty { text-align: center; color: #9ca3af; padding: 32px 0; }
.edb_others { font-size: 11px; color: #6b7280; margin-top: 2px; }
.edb_others a { color: #1d4ed8; margin-right: 8px; white-space: nowrap; display: inline-flex; align-items: center; gap: 3px; }
.edb_pick_td { width: 34px; text-align: center; }
.edb_row.is_picked > .edb_td { background: #eff6ff; }
.edb_school { font-size: 11.5px; white-space: nowrap; }
`;

/** 直近7日の印（新着・値下げ・値上げ） */
const isRecent = (s: string | null, days = 7): boolean => {
    if (!s) return false;
    const t = Date.parse(s.replace(' ', 'T') + '+09:00');
    return Number.isFinite(t) && Date.now() - t < days * 86400e3;
};

/** 並べ替えの最初の向き（見出しを初めて押したとき。価格・坪単価は安い順から） */
export const ESTATE_FIRST_DIR: Record<EstateSortKey, 'asc' | 'desc'> = { lastSeen: 'desc', firstSeen: 'desc', price: 'asc', tsubo: 'desc', tsuboPrice: 'asc' };
/** estate_list は ② だけ（① の予備は無い）。usePagedList の fallback に渡す */
export const estateNoFallback = async (): Promise<never> => { throw new Error('estate_list は ② だけ（予備なし）'); };

export const toPick = (r: EstateListRow): EstatePick => ({ id: r.id, site: r.site, url: r.url, title: r.title });

const cell = (key: EstateColumnKey, r: EstateListRow, onHistory?: (id: number) => void): React.ReactNode => {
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
        case 'history': return onHistory ? <button type="button" className="edb_link" onClick={() => onHistory(r.id)}>履歴</button> : null;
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
    /** 選ぶ欄（3つそろって渡したときだけ出す） */
    picked?: ReadonlySet<number>;
    onTogglePick?: (p: EstatePick) => void;
    /** 読み込んだ行をまとめて選ぶ（true）／外す（false） */
    onPickRows?: (rows: EstateListRow[], pick: boolean) => void;
    onHistory?: (id: number) => void;
    wrapRef: React.RefObject<HTMLDivElement | null>;
    onScroll: () => void;
    /** v2.2.376 表の枠の高さ（px）。無ければ残りの高さいっぱい */
    height?: number;
};

const EstateTable: React.FC<Props> = ({ rows, loading, error, columns, mark, onSort, picked, onTogglePick, onPickRows, onHistory, wrapRef, onScroll, height }) => {
    const pick = picked && onTogglePick && onPickRows ? { picked, onTogglePick, onPickRows } : null;
    const allPicked = pick !== null && rows.length > 0 && rows.every((r) => pick.picked.has(r.id));
    const span = columns.length + (pick ? 1 : 0);
    return (
        <div className="edb_table_wrap" ref={wrapRef} onScroll={onScroll} style={height ? { flex: 'none', height, minHeight: 0 } : undefined}>
            <style>{ESTATE_TABLE_CSS}</style>
            <table className="edb_table">
                <thead>
                    <tr>
                        {pick && (
                            <th className="edb_th edb_pick_td">
                                <input type="checkbox" checked={allPicked} disabled={rows.length === 0} aria-label="読み込んだ物件をすべて選ぶ"
                                    title="読み込んだ物件をすべて選ぶ／外す" onChange={() => pick.onPickRows(rows, !allPicked)} />
                            </th>
                        )}
                        {columns.map((c) => (c.sortKey
                            ? <SortableTh key={c.key} className="edb_th" numClass={c.num ? 'edb_num' : undefined} label={c.label} mark={mark(c.sortKey)}
                                onClick={() => c.sortKey && onSort(c.sortKey)} />
                            : <th key={c.key} className={`edb_th${c.num ? ' edb_num' : ''}`}>{c.label}</th>))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r) => (
                        <tr key={r.id} className={`edb_row${pick?.picked.has(r.id) ? ' is_picked' : ''}`}>
                            {pick && (
                                <td className="edb_td edb_pick_td">
                                    <input type="checkbox" checked={pick.picked.has(r.id)} aria-label={`${r.title || '物件'}を選ぶ`} onChange={() => pick.onTogglePick(toPick(r))} />
                                </td>
                            )}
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
