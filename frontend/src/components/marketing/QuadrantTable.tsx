import React from 'react';
import { Link } from 'react-router-dom';
import { useSortable } from '../../shared/hooks/useSortable';
import { SortIcon } from '../rankingUi';
import { useToggleGet } from '../../shared/hooks/useToggleGet';
import type { GatewayParams } from '../../shared/hooks/useGatewayGet';
import ToggleSwitch from '../../shared/ui/ToggleSwitch';
import { yen } from '../../shared/format/unitPrice';
import type { AdBudgetResponse, AdBudgetView } from './adBudget';
import { adBudgetId, adBudgetView, sumAdBudget } from './adBudget';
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
 * ⚠️ v2.2.373 表の上の「消化予算」のトグル（表ごと）。入れるたびに ② の GET `marketing_ad_budget` を読み、各行の下に2段目
 *   （消化広告費・反響日起算の各単価・必要予算・過不足。adBudget.ts）を出す。⚠️ 読み込み中は2段目のセルだけが点滅し、表は操作できる。
 *   ⚠️ v2.2.376 必要予算は 契約目標 × 基準契約単価（昨年の同じ月の契約単価）。契約単価のセルの下に小さく基準を出す。
 *   ⚠️ 2段目は上の行と同じ列にそろえる（総反響の下＝反響単価、来場の下＝来場単価、次アポの下＝次アポ単価、契約の下＝契約単価、契約率の下＝必要予算、目標達成率の下＝過不足）。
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
    /** 消化予算の GET の条件（v2.2.373。division・startMonth・endMonth）と、応答が今の条件のものかを見るための事業部・最初と最後の月（'YYYY-MM'） */
    adParams: GatewayParams;
    adExpect: { division: string; first: string; last: string };
    /** トグルの ON／OFF（⚠️ 親で覚える。期間を変えると表が出し直されるため） */
    adOn: boolean;
    onAdOnChange: (on: boolean) => void;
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

/** 消化予算の2段目の状態 */
type AdState = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ok'; view: AdBudgetView | null };

/** 2段目の1セル（小さい見出し＋金額）。⚠️ 読み込み中は点滅する棒 */
const AdCell = ({ state, label, value, note, className = '', title }: { state: AdState; label: string; value: (v: AdBudgetView) => React.ReactNode; note?: (v: AdBudgetView) => string; className?: string; title?: (v: AdBudgetView) => string }) => {
    if (state.kind === 'loading') return <td className={`mq_td mq_num mq_ad ${className}`}><span className="mq_ad_label">{label}</span><span className="mq_skel" aria-hidden="true" /></td>;
    const v = state.kind === 'ok' ? state.view : null;
    return (
        <td className={`mq_td mq_num mq_ad ${className}`} title={v && title ? title(v) : undefined}>
            <span className="mq_ad_label">{label}</span>
            {v ? value(v) : '―'}
            {v && note && <span className="mq_sub">{note(v)}</span>}
        </td>
    );
};

/** 過不足（マイナス＝不足は赤、プラス＝余剰は緑） */
const Gap = ({ gap }: { gap: number | null }) => (gap === null
    ? <>―</>
    : <span className={gap < 0 ? 'mq_gap_short' : 'mq_gap_over'}>{gap < 0 ? '不足 ' : '余剰 '}{yen(Math.abs(gap))}</span>);

/** 基準契約単価の内訳（昨年の同じ月） */
const baseText = (v: AdBudgetView): string => `昨年の同じ時期の消化広告費 ${yen(v.base.adSpend)} ÷ 契約 ${v.base.contract.toLocaleString()} 件（反響日起算）`;

/** 2段目の行（店舗の行・合計の行の下） */
const AdRow = ({ state, isDanger, total = false }: { state: AdState; isDanger: boolean; total?: boolean }) => {
    const count = (n: number, kind: string) => `消化広告費 ÷ ${kind} ${n.toLocaleString()} 件（反響日起算）`;
    return (
        <tr className={`mq_adrow${total ? ' mq_adrow_total' : ''}`}>
            <td className="mq_td mq_ad mq_ad_shop">
                <span className="mq_ad_label"><i className="fa-solid fa-yen-sign" aria-hidden="true" /> 消化広告費</span>
                {state.kind === 'loading' ? <span className="mq_skel" aria-hidden="true" />
                    : state.kind === 'error' ? <span className="mq_ad_error">{state.message}</span>
                        : state.view ? yen(state.view.adSpend) : '―'}
            </td>
            {isDanger && <td className="mq_td mq_ad" />}
            <AdCell state={state} label="反響単価" value={v => yen(v.registerUnit)} title={v => count(v.register, '総反響')} />
            <AdCell state={state} label="来場単価" value={v => yen(v.interviewUnit)} title={v => count(v.interview, '来場')} />
            <td className="mq_td mq_ad" />
            <AdCell state={state} label="次アポ単価" value={v => yen(v.appointmentUnit)} title={v => count(v.appointment, '次アポ')} />
            <AdCell state={state} label="契約単価" value={v => yen(v.contractUnit)} note={v => `基準（昨年）${yen(v.baseContractUnit)}`}
                title={v => `${count(v.contract, '契約')}／基準：${baseText(v)}`} className="mq_ad_key" />
            <AdCell state={state} label="必要予算" value={v => yen(v.required)} note={v => `目標 ${v.target.toLocaleString()} 件 × 基準契約単価`}
                title={v => (v.baseContractUnit === null ? '昨年の同じ時期の契約が 0 件のため、基準契約単価・必要予算を出せません' : `基準：${baseText(v)}`)} className="mq_ad_key" />
            <AdCell state={state} label="過不足" value={v => <Gap gap={v.gap} />} title={() => '消化広告費 − 必要予算'} />
        </tr>
    );
};

/** 危険度の札 */
const RiskBadge = ({ risk }: { risk: RiskLevel }) => (
    <span className="mq_risk" style={{ background: RISK_LEVELS[risk].color }} title={`危険度 ${RISK_LEVELS[risk].label}`}>{RISK_LEVELS[risk].label}</span>
);

const QuadrantTable: React.FC<Props> = ({ quadrant, rows, showDivision, selectedId, onSelect, linkOf, adParams, adExpect, adOn, onAdOnChange }) => {
    const isDanger = quadrant === 'danger';
    const { sorted, toggle, sort } = useSortable(rows as unknown as Record<string, unknown>[], isDanger ? { key: 'fulfillment', dir: 'asc' } : { key: 'achievementRate', dir: 'desc' });
    const list = sorted as unknown as ShopRow[];
    const q = quadrant ? QUADRANTS[quadrant] : null;
    const total = totalOf(rows);
    const columns = isDanger ? [SHOP_COLUMN, RISK_COLUMN, ...NUM_COLUMNS] : [SHOP_COLUMN, ...NUM_COLUMNS];

    // v2.2.373 消化予算（⚠️ 今の条件と違う応答＝前の条件の読み込みは使わない）
    const ad = useToggleGet<AdBudgetResponse>('marketing_ad_budget', adParams, { initial: adOn, onToggle: onAdOnChange });
    const adData = ad.data && ad.data.division === adExpect.division && ad.data.months[0] === adExpect.first && ad.data.months[ad.data.months.length - 1] === adExpect.last ? ad.data : null;
    const adById = new Map((adData?.shops ?? []).map(s => [adBudgetId(s), s]));
    const adStateOf = (r: ShopRow | null): AdState => {
        if (ad.error) return { kind: 'error', message: ad.error };
        if (!adData) return { kind: 'loading' };
        if (r === null) return { kind: 'ok', view: adBudgetView(sumAdBudget(rows.flatMap(x => adById.get(x.id) ?? [])), total.budget) };
        const s = adById.get(r.id);
        return { kind: 'ok', view: s ? adBudgetView(s, r.budget) : null };
    };
    return (
        <section className="mq_qcard" style={{ borderTopColor: q?.color ?? '#9ca3af' }} aria-label={q ? q.label : '判定できない店舗'} data-quadrant={quadrant ?? 'none'}>
            <div className="mq_qhead">
                <span className="mq_badge" style={{ background: q?.color ?? '#9ca3af' }}>{q ? `${q.rank}. ${q.label}` : '判定できない'}</span>
                <span className="mq_qcount">{rows.length} 店舗</span>
                {rows.length > 0 && (
                    <ToggleSwitch label="消化予算" icon="fa-yen-sign" checked={ad.on} onChange={ad.setOn} loading={ad.on && ad.loading}
                        title="各店舗の下に、消化した広告費・各単価（反響日起算）・契約目標に必要な広告予算・過不足を出します" />
                )}
                <span className="mq_qnote">{q ? `${q.summary} ／ ${q.action}` : '来場目標か予算が 0 のため、率が出ず象限に入れられない店舗'}</span>
            </div>
            {rows.length === 0 ? (
                <div className="mq_empty">この象限の店舗はありません</div>
            ) : (
                <>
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
                                {ad.on && <AdRow state={adStateOf(null)} isDanger={isDanger} total />}
                                {list.map(r => (
                                    <React.Fragment key={r.id}>
                                        <tr id={`mq-row-${r.id}`} className={`mq_row${r.id === selectedId ? ' is_selected' : ''}`} onClick={() => onSelect(r.id)} data-risk={r.risk ?? undefined}>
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
                                        {ad.on && <AdRow state={adStateOf(r)} isDanger={isDanger} />}
                                    </React.Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {ad.on && (
                        <div className="mq_ad_note">
                            下の段（消化予算）：消化広告費は店舗別広告費と同じ販促費の合計です。各単価は 消化広告費 ÷ 件数 で、件数は<b>反響日起算</b>（期間に反響があったお客様のうち、その段まで進んだ人。上の段の件数とは数え方が違います）。
                            基準契約単価は<b>昨年の同じ時期</b>（例 2026年6〜11月なら 2025年6〜11月）の 消化広告費 ÷ 契約 です。
                            必要予算 ＝ 契約目標（予算）× 基準契約単価、過不足 ＝ 消化広告費 − 必要予算 です（昨年の契約が 0 件の店舗は「―」）。
                        </div>
                    )}
                </>
            )}
        </section>
    );
};

export default QuadrantTable;
