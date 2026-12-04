import React from 'react';
import { Link } from 'react-router-dom';
import { useSortable } from '../../shared/hooks/useSortable';
import { SortIcon } from '../rankingUi';
import type { QuadrantId, RiskLevel, ShopRow, Totals } from './quadrantCalc';
import { QUADRANTS, RISK_LEVELS, fmtRate, rateOf, totalOf } from './quadrantCalc';

/**
 * マーケティング用：象限ごとの店舗の表（v2.2.344 新規）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 列は 店舗・総反響・来場・来場率・次アポ・契約・契約率・目標達成率。件数の下の小さい％は前の段からの歩留まり（4半期サマリーと同じ。切り捨て）。
 *   来場 … 来場 ÷ 総反響 ／ 次アポ … 次アポ ÷ 来場 ／ 契約率 … 契約 ÷ 来場 ／ 来場率 … 来場 ÷ 来場目標 ／ 目標達成率 … 契約実績 ÷ 予算
 * ⚠️ 見出しを押すと並べ替え（shared/hooks/useSortable）。⚠️ 先頭の「合計」の行は動かさない（率は合計した数から出す）。
 * ⚠️ 見た目は GoogleReview（gr_table）に合わせた。CSS は MarketingQuadrant.tsx の MQ_CSS（mq_ の接頭辞）。
 * ⚠️ quadrant が null の表は「判定できない店舗」（来場目標か予算が0）。
 * ⚠️ v2.2.348 店舗名はチームサマリーのその店舗へのリンク（linkOf。期間・事業を引き継ぐ）。⚠️ 行を押したとき（選ぶ）とは別に動く。
 * ⚠️ v2.2.345 危険の表だけ、店舗名の横に危険度の札、店舗の次に「危険度」の列（充足率）を出し、はじめは危険度の高い順（充足率の低い順）に並べる。
 * ─────────────────────────────────────────────
 */
type Props = {
    quadrant: QuadrantId | null;
    rows: ShopRow[];
    /** 全体のときは店舗の横に事業を出す */
    showDivision: boolean;
    selectedId: string | null;
    onSelect: (id: string) => void;
    /** 店舗名のリンク先（v2.2.348。チームサマリー） */
    linkOf?: (r: ShopRow) => string;
};

type SortKey = 'shop' | 'fulfillment' | 'register' | 'interview' | 'visitRate' | 'appointment' | 'contract' | 'contractRate' | 'achievementRate';
type Column = { key: SortKey; label: string; note: string };
const SHOP_COLUMN: Column = { key: 'shop', label: '店舗', note: '' };
/** 危険の表だけ（⚠️ 充足率の低い＝危険度の高い順が先） */
const RISK_COLUMN: Column = { key: 'fulfillment', label: '危険度', note: '充足率' };
const NUM_COLUMNS: Column[] = [
    { key: 'register', label: '総反響', note: '' },
    { key: 'interview', label: '来場', note: '÷総反響' },
    { key: 'visitRate', label: '来場率', note: '÷来場目標' },
    { key: 'appointment', label: '次アポ', note: '÷来場' },
    { key: 'contract', label: '契約', note: '' },
    { key: 'contractRate', label: '契約率', note: '契約÷来場' },
    { key: 'achievementRate', label: '目標達成率', note: '契約実績÷予算' },
];

const n = (v: number): string => v.toLocaleString();

/** 店舗名以外のセル（合計の行と店舗の行で同じ） */
const NumCells = ({ r }: { r: Totals }) => (
    <>
        <td className="mq_td mq_num">{n(r.register)}</td>
        <td className="mq_td mq_num">{n(r.interview)}<span className="mq_sub">{fmtRate(rateOf(r.interview, r.register))}</span></td>
        <td className="mq_td mq_num mq_axis">{fmtRate(r.visitRate)}<span className="mq_sub">目標 {n(r.visitGoal)}</span></td>
        <td className="mq_td mq_num">{n(r.appointment)}<span className="mq_sub">{fmtRate(rateOf(r.appointment, r.interview))}</span></td>
        <td className="mq_td mq_num">{n(r.contract)}</td>
        <td className="mq_td mq_num">{fmtRate(r.contractRate)}</td>
        <td className="mq_td mq_num mq_axis">{fmtRate(r.achievementRate)}<span className="mq_sub">{n(r.actual)} / 予算 {n(r.budget)}</span></td>
    </>
);

/** 危険度の札 */
const RiskBadge = ({ risk }: { risk: RiskLevel }) => (
    <span className="mq_risk" style={{ background: RISK_LEVELS[risk].color }} title={`危険度 ${RISK_LEVELS[risk].label}`}>{RISK_LEVELS[risk].label}</span>
);

const QuadrantTable: React.FC<Props> = ({ quadrant, rows, showDivision, selectedId, onSelect, linkOf }) => {
    const isDanger = quadrant === 'danger';
    const { sorted, toggle, sort } = useSortable(rows as unknown as Record<string, unknown>[], isDanger ? { key: 'fulfillment', dir: 'asc' } : { key: 'achievementRate', dir: 'desc' });
    const list = sorted as unknown as ShopRow[];
    const q = quadrant ? QUADRANTS[quadrant] : null;
    const total = totalOf(rows);
    const columns = isDanger ? [SHOP_COLUMN, RISK_COLUMN, ...NUM_COLUMNS] : [SHOP_COLUMN, ...NUM_COLUMNS];
    return (
        <section className="mq_qcard" style={{ borderTopColor: q?.color ?? '#9ca3af' }} aria-label={q ? q.label : '判定できない店舗'} data-quadrant={quadrant ?? 'none'}>
            <div className="mq_qhead">
                <span className="mq_badge" style={{ background: q?.color ?? '#9ca3af' }}>{q ? `${q.rank}. ${q.label}` : '判定できない'}</span>
                <span className="mq_qcount">{rows.length} 店舗</span>
                <span className="mq_qnote">{q ? `${q.summary} ／ ${q.action}` : '来場目標か予算が 0 のため、率が出ず象限に入れられない店舗'}</span>
            </div>
            {rows.length === 0 ? (
                <div className="mq_empty">この象限の店舗はありません</div>
            ) : (
                <div className="mq_table_wrap">
                    <table className="mq_table">
                        <thead>
                            <tr>
                                {columns.map(c => (
                                    <th key={c.key} className={`mq_th mq_th_sort${c.key === 'shop' ? ' mq_th_shop' : ''}`} onClick={() => toggle(c.key, c.key === 'shop' || c.key === 'fulfillment' ? 'asc' : 'desc')}
                                        aria-sort={sort?.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                                        {c.label}<SortIcon active={sort?.key === c.key} order={sort?.dir ?? 'desc'} />
                                        {c.note && <span className="mq_th_note">{c.note}</span>}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="mq_total">
                                <td className="mq_td mq_shop">合計</td>
                                {isDanger && <td className="mq_td mq_num">―</td>}
                                <NumCells r={total} />
                            </tr>
                            {list.map(r => (
                                <tr key={r.id} id={`mq-row-${r.id}`} className={`mq_row${r.id === selectedId ? ' is_selected' : ''}`} onClick={() => onSelect(r.id)} data-risk={r.risk ?? undefined}>
                                    <td className="mq_td mq_shop">
                                        {linkOf
                                            ? <Link className="mq_shop_link" to={linkOf(r)} onClick={(e) => e.stopPropagation()} title={`${r.shop} のチームサマリーを開く`}>{r.shop}</Link>
                                            : r.shop}{r.risk && <span className="mq_risk_after"><RiskBadge risk={r.risk} /></span>}
                                        <span className="mq_sub mq_sub_left">{showDivision ? `${r.division === 'spec' ? '建売' : '注文'}・` : ''}{r.section}</span>
                                    </td>
                                    {isDanger && (
                                        <td className="mq_td mq_num">
                                            {r.risk ? <span style={{ color: RISK_LEVELS[r.risk].color, fontWeight: 700 }}>{RISK_LEVELS[r.risk].label}</span> : '―'}
                                            <span className="mq_sub">{fmtRate(r.fulfillment)}</span>
                                        </td>
                                    )}
                                    <NumCells r={r} />
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
};

export default QuadrantTable;
