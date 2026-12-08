import React, { useEffect, useRef, useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import DataLoading from '../ui/DataLoading';
import SortableTh from '../ui/SortableTh';
import { useOnceStyle } from '../ui/useOnceStyle';
import { BRANDS, METRICS, isBlank } from './competitorRules';
import type { BrandKey, Cell, MetricKey } from './competitorRules';
import { useCompetitorCards, useCompetitorFull, useCompetitorSummary } from './competitorApi';
import type { CardTarget, CompetitorQuery, CompetitorTotals, FullData } from './competitorApi';

/**
 * 競合サマリーの表（v2.2.358 新規。competitor/CompetitorSummary.tsx から切り出した）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 表：先頭列（競合他社名）・見出し2段（ブランド × 総数・契約・失注・勝率・追客中）・総数行を固定。下までスクロールすると続きを読む。
 *   契約（勝因があるとき）・失注の数字を押すと、案件ごとのカード（モーダル）。
 * ⚠️ 読み込みは competitorApi.ts（② の GET。届かなければ POST の全件で画面で数える）。条件（query）は呼ぶ側が持つ。
 *   選択肢（営業課・店舗）と件数は onMeta で呼ぶ側へ渡す（絞り込みバーは呼ぶ側）。
 * ⚠️ 並べ替えは ② で行う（見出しを押すと onSort。同じ列でもう一度押すと逆は呼ぶ側の toggleCompetitorSort）。
 * ⚠️ 数字は「案件数」。1件の案件に競合が複数いると、それぞれの行に数えられる（縦に足しても総数行にならない）。注記も出す。
 * ⚠️ 接頭辞は cmp_（⚠️ cs_ は CampaignSummary・CallStatusSettings が使っている）。useOnceStyle で1回だけ入れる。
 * ⚠️ 高さ：fill なら親の残りを使い切って中だけスクロール（競合サマリーの全画面）。無ければ maxHeight（チームサマリー）。
 * ⚠️ 使っている画面：競合サマリー・チームサマリーの競合サマリー
 *
 * @example
 *   <CompetitorTable query={query} onSort={(key) => setQuery(q => toggleCompetitorSort(q, key))} onMeta={setMeta} fill />
 * ─────────────────────────────────────────────
 */

/** カードに出す項目。⚠️ 値が空のものは行ごと出さない */
type CardField = { key: string; label: string; unit?: string };

/** 勝ちのカード（契約列）の項目 */
const WIN_FIELDS: CardField[] = [
    { key: 'win_reason', label: '勝因' },
    { key: 'price_gap', label: '価格差', unit: '万円' },
    { key: 'sales_person', label: '他社営業' },
];

/** 負けのカード（失注列）の項目。⚠️ `reason_detail` が敗因、`lost_reason_detail` が他決理由 */
const LOSE_FIELDS: CardField[] = [
    { key: 'lost_reason_detail', label: '他決理由' },
    { key: 'reason_detail', label: '敗因' },
    { key: 'price_gap', label: '価格差', unit: '万円' },
    { key: 'sales_person', label: '他社営業' },
    { key: 'countermeasure', label: '今後の対策' },
    { key: 'rival_campaign', label: '他社のキャンペーン' },
];

/** 並べ替えの切り替え（⚠️ 同じ列をもう一度押すと逆。名前は昇順から、数字は多い順から） */
export const toggleCompetitorSort = <Q extends Pick<CompetitorQuery, 'sort' | 'dir'>>(q: Q, key: string): Q => (q.sort === key
    ? { ...q, dir: q.dir === 'asc' ? 'desc' : 'asc' }
    : { ...q, sort: key, dir: key === 'name' ? 'asc' : 'desc' });

export type CompetitorMeta = { total: number; sections: string[]; shops: string[]; totals: CompetitorTotals | undefined };

const CSS = `
.cmp_note { font-size: 11px; color: #6b7280; margin-bottom: 6px; }
.cmp_error { font-size: 13px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; margin-bottom: 8px; }
/* ⚠️ 表。見出しと総数行と先頭列を固定する。fill は flex:1 と min-height:0 で「残りの高さを使い切って中だけスクロール」 */
.cmp_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; }
.cmp_wrap.is_fill { flex: 1 1 auto; min-height: 0; }
.cmp_table { border-collapse: separate; border-spacing: 0; font-size: 12px; min-width: 1500px; width: 100%; text-align: center; }
.cmp_th { position: sticky; top: 0; z-index: 3; background: #f8fafc; height: 30px; border-bottom: 1px solid #e5e7eb; padding: 0 8px;
          font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; }
/* ⚠️ 2段目の見出し。⚠️ top を1段目の高さ（30px）ぶん下げないと重なる */
.cmp_th_sub { top: 30px; height: 26px; font-size: 10px; color: #6b7280; }
.cmp_th_alt { background: #f1f5f9; }
/* ⚠️ 先頭列。横スクロールしても競合他社名が見えるようにする */
.cmp_name_th { left: 0; z-index: 5; border-right: 2px solid #e5e7eb; text-align: left; }
.cmp_name_td { position: sticky; left: 0; z-index: 2; background: #fff; border-right: 2px solid #e5e7eb; text-align: left;
               font-weight: 700; color: #111827; white-space: nowrap; padding: 7px 10px; border-bottom: 1px solid #f1f5f9; }
.cmp_td { border-bottom: 1px solid #f1f5f9; padding: 6px 8px; }
/* ⚠️ ブランドごとに背景を交互にして、35列を見分けやすくする */
.cmp_alt { background: #fafbfc; }
.cmp_row:hover > td { background: #f1f5f9; }
.cmp_sep { border-left: 2px solid #e2e8f0; }
/* ⚠️ 総数行。見出しのすぐ下に固定する。⚠️ top は1段目＋2段目の高さ（30＋26） */
.cmp_total_row > td { position: sticky; top: 56px; z-index: 2; background: #f1f5f9; border-bottom: 2px solid #cbd5e1; font-weight: 700; }
.cmp_total_row > .cmp_name_td { z-index: 4; background: #f1f5f9; }
/* ⚠️ 数字は1色（濃いグレー）にそろえる */
.cmp_num { font-variant-numeric: tabular-nums; font-weight: 700; font-size: 13px; color: #334155; }
.cmp_num small { font-size: 10px; font-weight: 600; margin-left: 1px; color: #64748b; }
.cmp_zero { color: #cbd5e1; font-variant-numeric: tabular-nums; }
/* ⚠️ 押せることは下線で示す。失注は点線の色だけ少し変える */
.cmp_click { background: none; border: none; padding: 0; cursor: pointer; text-decoration: underline dotted #94a3b8; text-underline-offset: 3px; }
.cmp_click:hover { text-decoration: underline solid #334155; }
.cmp_click.is_lose { text-decoration-color: #c08497; }
/* 勝率：数字の下に細い棒 */
.cmp_rate { display: inline-flex; flex-direction: column; align-items: center; gap: 2px; min-width: 38px; }
.cmp_bar_track { display: block; width: 36px; height: 3px; border-radius: 2px; background: #e2e8f0; overflow: hidden; }
.cmp_bar_fill { display: block; height: 100%; background: #64748b; }
.cmp_empty { color: #9ca3af; font-size: 12px; }
.cmp_more { color: #94a3b8; font-size: 11px; padding: 8px; text-align: center; }
/* カードのグリッド */
.cmp_cards { display: grid; gap: 10px; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
.cmp_card { border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; background: #fff; }
/* ⚠️ カードの中の文字は少しくすませる（自由記述のほうが目立たないように）。⚠️ これ以上薄くしないこと */
.cmp_meta { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.cmp_chip { font-size: 10px; color: #6b7280; background: #f5f6f8; border-radius: 999px; padding: 2px 8px; white-space: nowrap; }
.cmp_field { margin-bottom: 6px; }
.cmp_field_label { font-size: 10px; color: #8b95a1; font-weight: 700; }
.cmp_field_value { font-size: 12px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; color: #4b5563; }
`;

type Props = {
    query: CompetitorQuery;
    onSort: (key: string) => void;
    /** 選択肢・件数・総数行を呼ぶ側へ（最初のページが届くたび） */
    onMeta?: (meta: CompetitorMeta) => void;
    /** 親の残りの高さを使い切る（全画面）。⚠️ 親は flex の縦並び */
    fill?: boolean;
    /** fill でないときの高さの上限（px） */
    maxHeight?: number;
};

const CompetitorTable: React.FC<Props> = ({ query, onSort, onMeta, fill = false, maxHeight = 560 }) => {
    useOnceStyle('competitor-table', CSS);
    const full = useCompetitorFull();
    const tableRef = useRef<HTMLDivElement>(null);
    const { rows, total, totals, sections, shops, loading, error, onScroll } = useCompetitorSummary(query, tableRef, full);
    const [card, setCard] = useState<CardTarget | null>(null);

    const latestOnMeta = useRef(onMeta);
    latestOnMeta.current = onMeta;
    useEffect(() => {
        if (totals) latestOnMeta.current?.({ total, sections, shops, totals });
    }, [total, sections, shops, totals]);

    const mark = (key: string) => (query.sort === key ? (query.dir === 'asc' ? '▲' : '▼') : '');

    /** 数字のセル。⚠️ 押せるのは中身があるときだけ（契約は勝因が入っている案件があるとき・失注は1件以上）。押せるセルは点線の下線 */
    const countCell = (c: Cell, metric: Exclude<MetricKey, 'rate'>, maker: string, title: string, brand: BrandKey) => {
        const count = c[metric];
        if (count === 0) return <span className="cmp_zero">0</span>;
        const clickable = (metric === 'contract' && c.contractWithReason > 0) || metric === 'lose';
        if (!clickable) return <span className="cmp_num">{count}</span>;
        const type = metric === 'contract' ? 'contract' : 'lose';
        return (
            <button
                type="button"
                className={`cmp_num cmp_click ${type === 'lose' ? 'is_lose' : ''}`}
                title={type === 'contract' ? `クリックで勝因を表示（${c.contractWithReason}件）` : 'クリックで敗因を表示'}
                onClick={() => setCard({ maker, title: `${title} ${type === 'contract' ? '契約一覧' : '失注一覧'}`, brand, type })}
            >
                {count}
            </button>
        );
    };

    /** 勝率のセル。⚠️ 分母（契約＋失注）が0なら ―。⚠️ 色ではなく下の細い棒で高さを見せる */
    const rateCell = (c: Cell) => (c.rate === null
        ? <span className="cmp_zero">―</span>
        : (
            <span className="cmp_rate" title={`契約 ${c.contract} ÷（契約 ${c.contract}＋失注 ${c.lose}）`}>
                <span className="cmp_num">{c.rate}<small>%</small></span>
                <span className="cmp_bar_track"><span className="cmp_bar_fill" style={{ width: `${c.rate}%` }} /></span>
            </span>
        ));

    /** 1社（または総数行）の、ブランドごとの5列 */
    const brandCells = (cells: Record<BrandKey, Cell>, maker: string, title: string) => BRANDS.map((b, bi) => {
        const c = cells[b.key];
        const group = bi % 2 === 1 ? 'cmp_alt' : '';
        return (
            <React.Fragment key={b.key}>
                <td className={`cmp_td cmp_sep ${group}`}>{countCell(c, 'total', maker, title, b.key)}</td>
                <td className={`cmp_td ${group}`}>{countCell(c, 'contract', maker, title, b.key)}</td>
                <td className={`cmp_td ${group}`}>{countCell(c, 'lose', maker, title, b.key)}</td>
                <td className={`cmp_td ${group}`}>{rateCell(c)}</td>
                <td className={`cmp_td ${group}`}>{countCell(c, 'follow', maker, title, b.key)}</td>
            </React.Fragment>
        );
    });

    /** ⚠️ 列の総数（「該当なし」・読み込み中の colSpan） */
    const columnCount = 1 + BRANDS.length * METRICS.length;

    return (
        <>
            {/* ⚠️ 縦に足しても総数行にならない理由を必ず出す */}
            <div className="cmp_note">
                ※ 1件の案件に競合が複数いる場合、それぞれの行に数えられます（各行の合計は総数と一致しません）。期間は反響日の月で絞ります。
                <b>見出しを押すと並べ替え・契約・失注の数字はクリックできます</b>
            </div>
            {error !== '' && <div className="cmp_error" role="alert">{error}</div>}
            <div className={`cmp_wrap${fill ? ' is_fill' : ''}`} style={fill ? undefined : { maxHeight: `${maxHeight}px` }} ref={tableRef} onScroll={onScroll}>
                <table className="cmp_table">
                    <thead>
                        <tr>
                            <SortableTh label="競合他社名" mark={mark('name')} onClick={() => onSort('name')} className="cmp_th cmp_name_th" rowSpan={2} />
                            {BRANDS.map((b, bi) => (
                                <th key={b.key} colSpan={METRICS.length} className={`cmp_th cmp_sep ${bi % 2 === 1 ? 'cmp_th_alt' : ''}`}>{b.label}</th>
                            ))}
                        </tr>
                        <tr>
                            {BRANDS.map((b, bi) => METRICS.map((m, mi) => {
                                const key = `${b.key}.${m.key}`;
                                return (
                                    <SortableTh key={key} label={m.label} mark={mark(key)} onClick={() => onSort(key)}
                                        className={`cmp_th cmp_th_sub ${mi === 0 ? 'cmp_sep' : ''} ${bi % 2 === 1 ? 'cmp_th_alt' : ''}`}
                                        title={m.key === 'rate' ? '勝率 ＝ 契約 ÷（契約＋失注）。クリックで並べ替え' : undefined} />
                                );
                            }))}
                        </tr>
                    </thead>
                    <tbody>
                        {totals && (
                            <tr className="cmp_total_row">
                                <td className="cmp_name_td">{totals.name}</td>
                                {brandCells(totals.cells, '', totals.name)}
                            </tr>
                        )}
                        {rows.map((row, index) => (
                            <tr className="cmp_row" key={`${row.name}-${index}`}>
                                <td className="cmp_name_td">{row.name}</td>
                                {brandCells(row.cells, row.name, row.name)}
                            </tr>
                        ))}
                        {!loading && rows.length === 0 && error === '' && (
                            <tr><td className="cmp_td cmp_empty py-4" colSpan={columnCount}>該当するデータがありません</td></tr>
                        )}
                        {loading && <DataLoading variant="row" colSpan={columnCount} />}
                    </tbody>
                </table>
            </div>

            {card && (
                <CardsModal target={card} query={query} full={full} onClose={() => setCard(null)} />
            )}
        </>
    );
};

/**
 * 案件ごとのカード（契約・失注の数字を押したとき）。② の competitor_cards（GET）で20件ずつ、下までスクロールすると続きを読む。
 * ⚠️ 担当店舗と反響媒体は勝ち・負けの両方で、自由記述の上に出す。⚠️ お客様名と担当営業は出さない（② も返さない）。
 */
const CardsModal: React.FC<{ target: CardTarget; query: CompetitorQuery; full: () => Promise<FullData>; onClose: () => void }> = ({ target, query, full, onClose }) => {
    const fields = target.type === 'contract' ? WIN_FIELDS : LOSE_FIELDS;
    const bodyRef = useRef<HTMLDivElement>(null);
    const { rows, total, loading, error, hasMore, onScroll } = useCompetitorCards(target, query, bodyRef, full);

    return (
        <Modal show onHide={onClose} size="xl" centered scrollable>
            <Modal.Header closeButton className="border-bottom-0 pb-0">
                <Modal.Title style={{ fontSize: '15px', fontWeight: 700, color: '#565f6b' }}>
                    {target.title}
                    <span className="ms-2" style={{ fontSize: '12px', fontWeight: 400, color: '#8b95a1' }}>{total}件</span>
                </Modal.Title>
            </Modal.Header>
            {/* ⚠️ スクロールを見張るので、この枠に ref を付ける（Modal の scrollable は外側の枠） */}
            <div className="modal-body" ref={bodyRef} onScroll={onScroll} style={{ maxHeight: '75vh', overflowY: 'auto' }}>
                {error !== '' && <div className="cmp_error" role="alert">{error}</div>}
                {!loading && rows.length === 0 && error === '' ? (
                    <div className="cmp_empty py-3">データがありません</div>
                ) : (
                    <div className="cmp_cards">
                        {rows.map((record, index) => {
                            const filled = fields.filter(f => !isBlank(record[f.key]));
                            return (
                                <div className="cmp_card" key={`${record.id}-${index}`}>
                                    <div className="cmp_meta">
                                        <span className="cmp_chip">
                                            <i className="fa-solid fa-shop me-1" aria-hidden="true" />
                                            {record.shop || '店舗未設定'}
                                        </span>
                                        <span className="cmp_chip">
                                            <i className="fa-solid fa-bullhorn me-1" aria-hidden="true" />
                                            {isBlank(record.medium) ? '媒体未設定' : record.medium}
                                        </span>
                                    </div>
                                    {filled.length === 0 ? (
                                        <div className="cmp_empty">まだ入力されていません</div>
                                    ) : filled.map(f => (
                                        <div className="cmp_field" key={f.key}>
                                            <div className="cmp_field_label">{f.label}</div>
                                            <div className="cmp_field_value">{record[f.key]}{f.unit ?? ''}</div>
                                        </div>
                                    ))}
                                </div>
                            );
                        })}
                    </div>
                )}
                {loading && <div className="cmp_more">読み込み中…</div>}
                {!loading && hasMore && <div className="cmp_more">下までスクロールすると続きを表示します</div>}
            </div>
        </Modal>
    );
};

export default CompetitorTable;
