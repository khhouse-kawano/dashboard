import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import Modal from 'react-bootstrap/Modal';
import apiClient from '../../../utils/apiClient';
import { usePagedList } from '../../../shared/hooks/usePagedList';
import { useListUrlSync } from '../../database/listUrl';
import {
    BRANDS, METRICS, DEFAULT_SORT, SORT_KEYS, isBlank, filterRows, shopOptions, totalsOf, summaryRowsOf, totalLabelOf, cardRecordsOf,
} from './competitorRules';
import type { BrandKey, Cell, MetricKey, Summary, SummaryRow } from './competitorRules';

/**
 * 競合サマリー（ヘッダー → 他社動向 → 競合サマリー）。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ **全画面と「左上の閉じるボタン」は Header.tsx の `isFullscreenMenu` が面倒を見る。** ⚠️ ここに閉じるボタンを実装しないこと。
 * ⚠️⚠️ **Modal.Body は p-0 かつ overflow: hidden**（Header.tsx）。余白はこちらで持ち、**表だけがスクロールする**形にする
 *   （`height: 100%` と `min-height: 0` を外すと、表が画面外へ出て見えなくなる）。
 *
 * v2.2.330 速く・軽くした。
 *   ・② の competitor_summary（GET）で、集計した行を30件ずつ読む。表の下までスクロールすると続きを読む（usePagedList）。
 *     ⚠️ 今までは注文の顧客全件（約28,000件）を POST で読み、画面で数えていた
 *   ・契約・失注の数字を押したときのカードも、② の competitor_cards（GET）で20件ずつ読む
 *   ・⚠️ ② に届かないときは、今までの POST の competitor を1回だけ読み、competitorRules.ts の同じ式で画面で数える（予備）
 *   ・列は 総数・契約・失注・勝率・追客中。見出しを押すと並べ替え（もう一度押すと逆）。並べ替えも ② で行う
 *   ・条件（営業課・店舗・競合名・並べ替え）は URL（/competitorSummary?…）にも出し、URL の条件で開く（キーは ② に送るキーと同じ）
 *
 * ⚠️⚠️ **数字は「案件数」であって「延べ数」ではない。** 1件の案件に競合が複数いると、それぞれの行に数えられる。
 *   そのため各行を縦に足しても総数行にはならない（画面に注記を出す）。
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

type Conditions = { section: string; shop: string; q: string; sort: string; dir: 'asc' | 'desc' };
type Totals = { name: string; cells: Record<BrandKey, Cell> };
type CardTarget = { maker: string; title: string; brand: BrandKey; type: 'contract' | 'lose' };

/** 予備：今までの POST の competitor（全件）。⚠️ 画面を開いているあいだ1回だけ読む */
type FullData = { contract: Summary[]; makers: string[]; shops: Summary[]; sections: string[] };
const loadFull = async (): Promise<FullData> => {
    const res = await apiClient.post('', { request: 'competitor' });
    const d = res.data ?? {};
    return {
        contract: (d.contract ?? []) as Summary[],
        makers: ((d.maker ?? []) as { label: string }[]).map(m => String(m.label)),
        shops: (d.shop ?? []) as Summary[],
        sections: ((d.section ?? []) as { division: string; no: unknown; name: string }[])
            .filter(s => s.division === '注文事業')
            .sort((a, b) => Number(a.no) - Number(b.no))
            .map(s => String(s.name)),
    };
};

const CompetitorSummary: React.FC = () => {
    /** 開いたときの URL の条件（⚠️ state の初期値にだけ使う） */
    const [initUrl] = useState(() => new URLSearchParams(window.location.search));
    const urlValue = (key: string) => initUrl.get(key) ?? '';
    const [cond, setCond] = useState<Conditions>(() => ({
        section: urlValue('section'),
        shop: urlValue('shop'),
        q: urlValue('q'),
        sort: SORT_KEYS.includes(urlValue('sort')) ? urlValue('sort') : DEFAULT_SORT,
        dir: urlValue('dir') === 'asc' ? 'asc' : 'desc',
    }));
    /** 競合名の入力欄（⚠️ 打ち終わって 300ms たってから cond に移す。1文字ごとに読みにいかない） */
    const [searchInput, setSearchInput] = useState(cond.q);
    useEffect(() => {
        const timer = window.setTimeout(() => setCond(c => (c.q === searchInput ? c : { ...c, q: searchInput })), 300);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    /** ② に送る条件・URL（⚠️ 空の条件と既定の並びは出さない） */
    const listParams = useMemo(() => {
        const p: Record<string, string> = {};
        (['section', 'shop', 'q'] as const).forEach(k => { if (cond[k] !== '') p[k] = cond[k]; });
        if (cond.sort !== DEFAULT_SORT || cond.dir !== 'desc') { p.sort = cond.sort; p.dir = cond.dir; }
        return p;
    }, [cond]);
    useListUrlSync(listParams, 1, 20, []);

    /** 予備の全件（⚠️ 1回だけ読む。表とカードで使い回す） */
    const fullRef = useRef<Promise<FullData> | null>(null);
    const full = useCallback(() => {
        if (!fullRef.current) fullRef.current = loadFull().catch(e => { fullRef.current = null; throw e; });
        return fullRef.current;
    }, []);

    const summaryFallback = useCallback(async (p: Record<string, string>) => {
        const d = await full();
        const f = { section: p.section ?? '', shop: p.shop ?? '' };
        const rows = filterRows(d.contract, d.shops, f);
        return {
            rows: summaryRowsOf(rows, d.makers, p.q ?? '', p.sort ?? DEFAULT_SORT, p.dir === 'asc' ? 'asc' : 'desc'),
            meta: {
                totals: { name: totalLabelOf(f), cells: totalsOf(rows) },
                sections: d.sections,
                shops: shopOptions(d.shops).map(s => s.shop),
            },
        };
    }, [full]);

    const tableRef = useRef<HTMLDivElement>(null);
    const { rows, total, meta, loading, error, onScroll } = usePagedList<SummaryRow>({
        request: 'competitor_summary', params: listParams, scrollRef: tableRef, fallback: summaryFallback,
    });
    const totals = meta.totals as Totals | undefined;
    const sections = (meta.sections ?? []) as string[];
    const shops = (meta.shops ?? []) as string[];

    // ⚠️ URL から開いた課・店舗が選択肢に無いとき（古いアドレス・打ち間違い）は外す
    useEffect(() => {
        if (!totals) return;
        setCond(c => {
            const section = c.section && !sections.includes(c.section) ? '' : c.section;
            const shop = c.shop && !shops.includes(c.shop) ? '' : c.shop;
            return section === c.section && shop === c.shop ? c : { ...c, section, shop };
        });
    }, [totals, sections, shops]);

    const [card, setCard] = useState<CardTarget | null>(null);

    /** 並べ替え（⚠️ 同じ列をもう一度押すと逆。名前は昇順から、数字は多い順から） */
    const toggleSort = (key: string) => setCond(c => (c.sort === key
        ? { ...c, dir: c.dir === 'asc' ? 'desc' : 'asc' }
        : { ...c, sort: key, dir: key === 'name' ? 'asc' : 'desc' }));
    const sortMark = (key: string) => (cond.sort === key ? (cond.dir === 'asc' ? '▲' : '▼') : '');

    /**
     * 数字のセル。⚠️ 押せるのは中身があるときだけ（契約は勝因が入っている案件があるとき・失注は1件以上）。押せるセルは点線の下線
     */
    const countCell = (c: Cell, metric: Exclude<MetricKey, 'rate'>, maker: string, title: string, brand: BrandKey) => {
        const count = c[metric];
        if (count === 0) return <span className="cs_zero">0</span>;
        const clickable = (metric === 'contract' && c.contractWithReason > 0) || metric === 'lose';
        if (!clickable) return <span className="cs_num">{count}</span>;
        const type = metric === 'contract' ? 'contract' : 'lose';
        return (
            <button
                type="button"
                className={`cs_num cs_click ${type === 'lose' ? 'cs_lose' : ''}`}
                title={type === 'contract' ? `クリックで勝因を表示（${c.contractWithReason}件）` : 'クリックで敗因を表示'}
                onClick={() => setCard({ maker, title: `${title} ${type === 'contract' ? '契約一覧' : '失注一覧'}`, brand, type })}
            >
                {count}
            </button>
        );
    };

    /** 勝率のセル。⚠️ 分母（契約＋失注）が0なら ―。⚠️ 色ではなく下の細い棒で高さを見せる */
    const rateCell = (c: Cell) => (c.rate === null
        ? <span className="cs_zero">―</span>
        : (
            <span className="cs_rate" title={`契約 ${c.contract} ÷（契約 ${c.contract}＋失注 ${c.lose}）`}>
                <span className="cs_num">{c.rate}<small>%</small></span>
                <span className="cs_bar_track"><span className="cs_bar_fill" style={{ width: `${c.rate}%` }} /></span>
            </span>
        ));

    /** 1社（または総数行）の、ブランドごとの5列 */
    const brandCells = (cells: Record<BrandKey, Cell>, maker: string, title: string) => BRANDS.map((b, bi) => {
        const c = cells[b.key];
        const group = bi % 2 === 1 ? 'cs_alt' : '';
        return (
            <React.Fragment key={b.key}>
                <td className={`cs_td cs_sep ${group}`}>{countCell(c, 'total', maker, title, b.key)}</td>
                <td className={`cs_td ${group}`}>{countCell(c, 'contract', maker, title, b.key)}</td>
                <td className={`cs_td ${group}`}>{countCell(c, 'lose', maker, title, b.key)}</td>
                <td className={`cs_td ${group}`}>{rateCell(c)}</td>
                <td className={`cs_td ${group}`}>{countCell(c, 'follow', maker, title, b.key)}</td>
            </React.Fragment>
        );
    });

    /** ⚠️ 列の総数（「該当なし」の colSpan） */
    const columnCount = 1 + BRANDS.length * METRICS.length;

    return (
        <div className="cs_wrap">
            {/* ⚠️ このコンポーネント専用のスタイル。共通CSSを汚さない */}
            <style>{`
                .cs_wrap { font-size: 13px; color: #1f2937;
                           height: 100%; display: flex; flex-direction: column;
                           padding: 16px 32px 20px; box-sizing: border-box; }
                .cs_head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
                .cs_title { font-weight: 700; font-size: 15px; letter-spacing: .02em; }
                .cs_note { font-size: 11px; color: #6b7280; }

                .cs_bar { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap;
                          background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 10px;
                          padding: 10px 12px; }
                .cs_label { font-size: 11px; font-weight: 700; color: #6b7280; margin-bottom: 2px; }
                .cs_select, .cs_input {
                    border: 1px solid #d8dee6; border-radius: 8px; height: 32px;
                    color: #1f2937; font-size: 12px; background: #fff; outline: none;
                    padding: 0 8px; }
                .cs_select:focus, .cs_input:focus { border-color: #93c5fd; box-shadow: 0 0 0 3px #dbeafe; }

                /* ⚠️ 表。見出しと総数行と先頭列を固定する。flex:1 と min-height:0 で「残りの高さを使い切って中だけスクロール」 */
                .cs_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto;
                                 background: #fff; flex: 1 1 auto; min-height: 0; }
                .cs_table { border-collapse: separate; border-spacing: 0; font-size: 12px;
                            min-width: 1500px; width: 100%; text-align: center; }
                .cs_th { position: sticky; top: 0; z-index: 3; background: #f8fafc; height: 30px;
                         border-bottom: 1px solid #e5e7eb; padding: 0 8px;
                         font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; }
                /* ⚠️ 2段目の見出し。⚠️ top を1段目の高さ（30px）ぶん下げないと重なる */
                .cs_th_sub { top: 30px; height: 26px; font-size: 10px; color: #6b7280; }
                .cs_th_alt { background: #f1f5f9; }
                /* 見出しのボタン（押すと並べ替え） */
                .cs_sort { background: none; border: none; padding: 0; font: inherit; color: inherit; cursor: pointer; white-space: nowrap; }
                .cs_sort:hover { color: #111827; text-decoration: underline; }
                .cs_sort.is_on { color: #111827; }
                .cs_mark { font-size: 9px; margin-left: 2px; color: #475569; }
                /* ⚠️ 先頭列。横スクロールしても競合他社名が見えるようにする */
                .cs_name_th { left: 0; z-index: 5; border-right: 2px solid #e5e7eb; text-align: left; }
                .cs_name_td { position: sticky; left: 0; z-index: 2; background: #fff;
                              border-right: 2px solid #e5e7eb; text-align: left;
                              font-weight: 700; color: #111827; white-space: nowrap;
                              padding: 7px 10px; border-bottom: 1px solid #f1f5f9; }
                .cs_td { border-bottom: 1px solid #f1f5f9; padding: 6px 8px; }
                /* ⚠️ ブランドごとに背景を交互にして、35列を見分けやすくする（色の数字の代わり） */
                .cs_alt { background: #fafbfc; }
                .cs_row:hover > td { background: #f1f5f9; }
                .cs_sep { border-left: 2px solid #e2e8f0; }

                /* ⚠️ 総数行。見出しのすぐ下に固定する。⚠️ top は1段目＋2段目の高さ（30＋26） */
                .cs_total_row > td { position: sticky; top: 56px; z-index: 2;
                                     background: #f1f5f9; border-bottom: 2px solid #cbd5e1;
                                     font-weight: 700; }
                .cs_total_row > .cs_name_td { z-index: 4; background: #f1f5f9; }

                /* ⚠️ 数字は1色（濃いグレー）にそろえる。⚠️ 以前の青・緑・赤・橙は明るすぎて目に痛かった */
                .cs_num { font-variant-numeric: tabular-nums; font-weight: 700; font-size: 13px; color: #334155; }
                .cs_num small { font-size: 10px; font-weight: 600; margin-left: 1px; color: #64748b; }
                .cs_zero { color: #cbd5e1; font-variant-numeric: tabular-nums; }
                /* ⚠️ 押せることは下線で示す（色だけでは分からない）。失注は点線の色だけ少し変える */
                .cs_click { background: none; border: none; padding: 0;
                            cursor: pointer; text-decoration: underline dotted #94a3b8; text-underline-offset: 3px; }
                .cs_click:hover { text-decoration: underline solid #334155; }
                .cs_click.cs_lose { text-decoration-color: #c08497; }
                /* 勝率：数字の下に細い棒 */
                .cs_rate { display: inline-flex; flex-direction: column; align-items: center; gap: 2px; min-width: 38px; }
                .cs_bar_track { display: block; width: 36px; height: 3px; border-radius: 2px; background: #e2e8f0; overflow: hidden; }
                .cs_bar_fill { display: block; height: 100%; background: #64748b; }
                .cs_empty { color: #9ca3af; font-size: 12px; }
                .cs_more { color: #94a3b8; font-size: 11px; padding: 8px; text-align: center; }

                /* カードのグリッド */
                .cs_cards { display: grid; gap: 10px;
                            grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
                .cs_card { border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; background: #fff; }
                /* ⚠️ カードの中の文字は少しくすませる（自由記述のほうが目立たないように）。⚠️ これ以上薄くしないこと */
                .cs_meta { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
                .cs_chip { font-size: 10px; color: #6b7280; background: #f5f6f8;
                           border-radius: 999px; padding: 2px 8px; white-space: nowrap; }
                .cs_field { margin-bottom: 6px; }
                .cs_field_label { font-size: 10px; color: #8b95a1; font-weight: 700; }
                .cs_field_value { font-size: 12px; line-height: 1.6; white-space: pre-wrap;
                                  word-break: break-word; color: #4b5563; }
            `}</style>

            <div className="cs_head mb-2">
                <span className="cs_title">
                    <i className="fa-solid fa-building-columns me-2 text-primary" aria-hidden="true" />
                    競合サマリー
                </span>
                {/* ⚠️ 縦に足しても総数行にならない理由を必ず出す */}
                <span className="cs_note">
                    ※ 1件の案件に競合が複数いる場合、それぞれの行に数えられます（各行の合計は総数と一致しません）
                </span>
            </div>

            {error !== '' && (
                <div className="alert alert-danger" style={{ fontSize: '13px' }}>{error}</div>
            )}

            <div className="cs_bar mb-3">
                <div>
                    <div className="cs_label">営業課</div>
                    <select
                        className="cs_select" style={{ width: '180px' }}
                        value={cond.section}
                        onChange={(e) => setCond(c => ({ ...c, section: e.target.value }))}
                    >
                        <option value="">全課を表示</option>
                        {sections.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                <div>
                    <div className="cs_label">店舗</div>
                    <select
                        className="cs_select" style={{ width: '200px' }}
                        value={cond.shop}
                        onChange={(e) => setCond(c => ({ ...c, shop: e.target.value }))}
                    >
                        <option value="">全店舗を表示</option>
                        {shops.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                <div>
                    <div className="cs_label">競合名検索</div>
                    <input
                        type="text" className="cs_input" style={{ width: '200px' }}
                        placeholder="名称を入力..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                </div>
                <span className="cs_note ms-auto pb-1">
                    該当 {total} 件／
                    <span className="fw-bold">見出しを押すと並べ替え・契約・失注の数字はクリックできます</span>
                </span>
            </div>

            <div className="cs_table_wrap" ref={tableRef} onScroll={onScroll}>
                <table className="cs_table">
                    <thead>
                        <tr>
                            <th rowSpan={2} className="cs_th cs_name_th">
                                <button type="button" className={`cs_sort ${cond.sort === 'name' ? 'is_on' : ''}`} onClick={() => toggleSort('name')}>
                                    競合他社名<span className="cs_mark">{sortMark('name')}</span>
                                </button>
                            </th>
                            {BRANDS.map((b, bi) => (
                                <th key={b.key} colSpan={METRICS.length} className={`cs_th cs_sep ${bi % 2 === 1 ? 'cs_th_alt' : ''}`}>{b.label}</th>
                            ))}
                        </tr>
                        <tr>
                            {BRANDS.map((b, bi) => METRICS.map((m, mi) => {
                                const key = `${b.key}.${m.key}`;
                                return (
                                    <th key={key} className={`cs_th cs_th_sub ${mi === 0 ? 'cs_sep' : ''} ${bi % 2 === 1 ? 'cs_th_alt' : ''}`}>
                                        <button type="button" className={`cs_sort ${cond.sort === key ? 'is_on' : ''}`} onClick={() => toggleSort(key)}
                                            title={m.key === 'rate' ? '勝率 ＝ 契約 ÷（契約＋失注）' : undefined}>
                                            {m.label}<span className="cs_mark">{sortMark(key)}</span>
                                        </button>
                                    </th>
                                );
                            }))}
                        </tr>
                    </thead>
                    <tbody>
                        {totals && (
                            <tr className="cs_total_row">
                                <td className="cs_name_td">{totals.name}</td>
                                {brandCells(totals.cells, '', totals.name)}
                            </tr>
                        )}
                        {rows.map((row, index) => (
                            <tr className="cs_row" key={`${row.name}-${index}`}>
                                <td className="cs_name_td">{row.name}</td>
                                {brandCells(row.cells, row.name, row.name)}
                            </tr>
                        ))}
                        {!loading && rows.length === 0 && (
                            <tr>
                                <td className="cs_td cs_empty py-4" colSpan={columnCount}>該当するデータがありません</td>
                            </tr>
                        )}
                    </tbody>
                </table>
                {loading && (
                    <div className="text-center py-3">
                        <div className="spinner-border spinner-border-sm text-secondary" role="status">
                            <span className="visually-hidden">読み込み中</span>
                        </div>
                    </div>
                )}
            </div>

            {card && (
                <CardsModal
                    target={card}
                    section={cond.section}
                    shop={cond.shop}
                    full={full}
                    onClose={() => setCard(null)}
                />
            )}
        </div>
    );
};

/**
 * 案件ごとのカード（契約・失注の数字を押したとき）。② の competitor_cards（GET）で20件ずつ、下までスクロールすると続きを読む。
 * ⚠️ 担当店舗と反響媒体は勝ち・負けの両方で、自由記述の上に出す。⚠️ お客様名と担当営業は出さない（② も返さない）。
 */
const CardsModal: React.FC<{
    target: CardTarget; section: string; shop: string; full: () => Promise<FullData>; onClose: () => void;
}> = ({ target, section, shop, full, onClose }) => {
    const fields = target.type === 'contract' ? WIN_FIELDS : LOSE_FIELDS;
    const params = useMemo(() => {
        const p: Record<string, string> = { brand: target.brand, type: target.type };
        if (target.maker) p.maker = target.maker;
        if (section) p.section = section;
        if (shop) p.shop = shop;
        return p;
    }, [target, section, shop]);
    const fallback = useCallback(async (p: Record<string, string>) => {
        const d = await full();
        const rows = filterRows(d.contract, d.shops, { section: p.section ?? '', shop: p.shop ?? '' });
        return { rows: cardRecordsOf(rows, p.maker ?? '', p.brand as BrandKey, p.type === 'contract' ? 'contract' : 'lose'), meta: {} };
    }, [full]);
    const bodyRef = useRef<HTMLDivElement>(null);
    const { rows, total, loading, error, hasMore, onScroll } = usePagedList<Summary>({
        request: 'competitor_cards', params, scrollRef: bodyRef, fallback, pageSize: 20,
    });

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
                {error !== '' && <div className="alert alert-danger" style={{ fontSize: '13px' }}>{error}</div>}
                {!loading && rows.length === 0 && error === '' ? (
                    <div className="cs_empty py-3">データがありません</div>
                ) : (
                    <div className="cs_cards">
                        {rows.map((record, index) => {
                            const filled = fields.filter(f => !isBlank(record[f.key]));
                            return (
                                <div className="cs_card" key={`${record.id}-${index}`}>
                                    <div className="cs_meta">
                                        <span className="cs_chip">
                                            <i className="fa-solid fa-shop me-1" aria-hidden="true" />
                                            {record.shop || '店舗未設定'}
                                        </span>
                                        <span className="cs_chip">
                                            <i className="fa-solid fa-bullhorn me-1" aria-hidden="true" />
                                            {isBlank(record.medium) ? '媒体未設定' : record.medium}
                                        </span>
                                    </div>
                                    {filled.length === 0 ? (
                                        <div className="cs_empty">まだ入力されていません</div>
                                    ) : filled.map(f => (
                                        <div className="cs_field" key={f.key}>
                                            <div className="cs_field_label">{f.label}</div>
                                            <div className="cs_field_value">{record[f.key]}{f.unit ?? ''}</div>
                                        </div>
                                    ))}
                                </div>
                            );
                        })}
                    </div>
                )}
                {loading && <div className="cs_more">読み込み中…</div>}
                {!loading && hasMore && <div className="cs_more">下までスクロールすると続きを表示します</div>}
            </div>
        </Modal>
    );
};

export default CompetitorSummary;
