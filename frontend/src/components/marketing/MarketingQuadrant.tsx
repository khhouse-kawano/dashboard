import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AuthContext from '../../context/AuthContext';
import { getYears } from '../../utils/getYears';
import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
import ControlCard from '../../shared/ui/ControlCard';
import DataLoading from '../../shared/ui/DataLoading';
import MonthRangeSelect from '../../shared/ui/MonthRangeSelect';
import SegmentToggle from '../../shared/ui/SegmentToggle';
import QuadrantChart from '../../shared/chart/QuadrantChart';
import type { QuadrantPoint } from '../../shared/chart/QuadrantChart';
import { fiscalToDate, fromParam, lastMonthOf, monthsOfFiscalYears, toParam, toSlash } from '../../shared/period/fiscal';
import QuadrantTable from './QuadrantTable';
import type { EvalMode, MarketingDivision, QuadrantId, QuadrantResponse, RiskLevel, ShopRow } from './quadrantCalc';
import { DIVISION_LABEL, QUADRANTS, QUADRANT_ORDER, RISK_LEVELS, RISK_LIMITS, RISK_ORDER, buildRows, fmtRate, totalOf } from './quadrantCalc';

/**
 * マーケティング用（店舗の4象限。v2.2.344 新規）。左のメニュー「数値管理 → マーケティング用」。Master のみ。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 横軸＝来場率（来場 ÷ 来場目標）、縦軸＝目標達成率（契約実績 ÷ 予算）。数え方は quadrantCalc.ts の先頭。
 * ⚠️ 数は ② の GET `marketing_quadrant`（事業部・期間が変わるたびに読む）。評価（相対・絶対）の切り替えは読み直さない（画面で判定し直す）。
 *   ⚠️ 予備（② に届かないときの全件読み込み）は無い（新しい画面のため。2026-12-04 の指示）。
 * ⚠️ 状態：事業部（注文・建売・全体。既定は注文）・期間（既定は今の期の6月〜先月）・評価（既定は相対）。
 *   ⚠️ v2.2.345 期間の既定を「6月〜5月」から「6月〜先月」にした（まだ来ていない月の予算まで分母に入り、ほぼ全店舗の目標達成率が低く出るため。2026-12-04 の指示）。
 *     ⚠️ 6月に開くと先月は5月なので、前の期の6月〜5月（まるごと1期）になる。
 *   ⚠️ URL にも出す（division・startMonth・endMonth・mode。既定の値は出さない。ほかのパラメータは残す）。
 * ⚠️ v2.2.345 グラフの題を「店舗評価マトリクス」に。危険の店舗は危険度（高・中・低）で点の赤の濃さを変え、カードに内訳を出す（分け方は quadrantCalc.ts の RISK_LIMITS）。
 * ⚠️ v2.2.373 表ごとの「消化予算」のトグル（QuadrantTable.tsx・adBudget.ts。② の GET `marketing_ad_budget`）。
 * ⚠️ 部品は共通（shared/）：操作カード・期間・切り替えボタン・4象限のグラフ・並べ替え・ON／OFF のスイッチ（ToggleSwitch・useToggleGet）。⚠️ BI の画面を足すときも同じ部品で組む。
 * ⚠️ 見た目は GoogleReview（KPI カード・注意書きの枠・表）。CSS はこのファイルの MQ_CSS（mq_ の接頭辞）。
 * ─────────────────────────────────────────────
 */

const DIVISIONS: MarketingDivision[] = ['order', 'spec', 'all'];
const DEFAULT_DIVISION: MarketingDivision = 'order';
const DEFAULT_MODE: EvalMode = 'relative';
const MODE_OPTIONS: { value: EvalMode; label: string; title: string }[] = [
    { value: 'relative', label: '相対評価', title: '全店舗の平均を基準に分ける' },
    { value: 'absolute', label: '絶対評価', title: '目標（100%）を基準に分ける' },
];

type Period = { start: string; end: string };

/** 期間の既定：今の期の6月〜先月（v2.2.345） */
const defaultPeriod = (): Period => fiscalToDate(lastMonthOf());

/** 開いたときの URL から条件を読む（⚠️ 最初の1回だけ。おかしな値は既定に戻す） */
const readUrl = (sp: URLSearchParams, months: string[]) => {
    const d = sp.get('division') as MarketingDivision | null;
    const start = fromParam(sp.get('startMonth'));
    const end = fromParam(sp.get('endMonth'));
    const period: Period = start && end && months.includes(start) && months.includes(end) && start <= end ? { start, end } : defaultPeriod();
    return {
        division: d && DIVISIONS.includes(d) ? d : DEFAULT_DIVISION,
        period,
        mode: (sp.get('mode') === 'absolute' ? 'absolute' : DEFAULT_MODE) as EvalMode,
    };
};

const MarketingQuadrant = () => {
    const { authority } = useContext(AuthContext);
    const [searchParams, setSearchParams] = useSearchParams();
    const months = useMemo(() => monthsOfFiscalYears(getYears().map(Number)), []);
    const [init] = useState(() => readUrl(searchParams, months));
    const [division, setDivision] = useState<MarketingDivision>(init.division);
    const [period, setPeriod] = useState<Period>(init.period);
    const [mode, setMode] = useState<EvalMode>(init.mode);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const isMaster = authority === 'Master';

    // URL（⚠️ 既定の値は出さない。ほかのパラメータは残す）
    useEffect(() => {
        const next = new URLSearchParams(searchParams);
        ['division', 'startMonth', 'endMonth', 'mode'].forEach(k => next.delete(k));
        if (division !== DEFAULT_DIVISION) next.set('division', division);
        const def = defaultPeriod();
        if (period.start !== def.start || period.end !== def.end) {
            next.set('startMonth', toParam(period.start));
            next.set('endMonth', toParam(period.end));
        }
        if (mode !== DEFAULT_MODE) next.set('mode', mode);
        if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true });
    }, [division, period, mode, searchParams, setSearchParams]);

    const params = useMemo(() => ({ division, startMonth: toParam(period.start), endMonth: toParam(period.end) }), [division, period]);
    // v2.2.373 表の「消化予算」（応答が今の条件のものかを見る）
    const adExpect = useMemo(() => ({ division, first: period.start, last: period.end }), [division, period]);
    // ⚠️ トグルは表ごと。⚠️ 読み込み中は表を消して出し直すので、ON／OFF はここで覚える（期間・事業部を変えても ON のまま読み直す）
    const [adOn, setAdOn] = useState<Record<QuadrantId | 'none', boolean>>({ good: false, visit: false, closing: false, danger: false, none: false });
    const adToggle = (q: QuadrantId | 'none') => ({ adOn: adOn[q], onAdOnChange: (on: boolean) => setAdOn(s => ({ ...s, [q]: on })) });
    const { data: raw, loading, error } = useGatewayGet<QuadrantResponse>('marketing_quadrant', params, { enabled: isMaster });
    // ⚠️ 条件と違う応答（読み込み中の前の条件）は使わない
    const data = raw && raw.division === division && raw.months[0] === period.start && raw.months[raw.months.length - 1] === period.end ? raw : null;

    const { rows, thresholds } = useMemo(() => buildRows(data?.shops ?? [], mode), [data, mode]);
    const byQuadrant = useMemo(() => {
        const map: Record<QuadrantId | 'none', ShopRow[]> = { good: [], visit: [], closing: [], danger: [], none: [] };
        rows.forEach(r => map[r.quadrant ?? 'none'].push(r));
        return map;
    }, [rows]);
    const total = useMemo(() => totalOf(rows), [rows]);
    const points: QuadrantPoint[] = useMemo(() => rows
        .filter(r => r.quadrant !== null)
        .map(r => ({
            id: r.id, label: r.shop, x: r.visitRate as number, y: r.achievementRate as number,
            // ⚠️ 危険の店舗は危険度の赤（濃い＝高）
            color: r.risk ? RISK_LEVELS[r.risk].color : QUADRANTS[r.quadrant as QuadrantId].color,
        })), [rows]);
    const riskCount = (level: RiskLevel) => byQuadrant.danger.filter(r => r.risk === level).length;
    const riskLimit = RISK_LIMITS[mode];
    const rowById = useMemo(() => new Map(rows.map(r => [r.id, r])), [rows]);

    /** 点・行を選ぶ（⚠️ 表の行まで動かす） */
    const select = useCallback((id: string) => {
        setSelectedId(id);
        window.setTimeout(() => document.getElementById(`mq-row-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0);
    }, []);
    /** v2.2.348 店舗名から開くチームサマリー（同じ期間・その店舗の事業） */
    const teamSummaryLink = (r: ShopRow) => `/teamSummary?${new URLSearchParams({ division: r.division, shop: r.shop, from: period.start, to: period.end })}`;
    const jumpTo = (q: QuadrantId) => document.querySelector(`[data-quadrant="${q}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    if (!isMaster) {
        return <div className="content bg-white p-4"><div className="alert alert-warning" style={{ fontSize: 13 }}>この画面は Master の権限で見られます。</div></div>;
    }

    const basis = mode === 'relative' ? '全店舗の平均' : '目標（100%）';
    return (
        <div className="content bg-white rk_wrap dbk_wrap mq_page">
            {/* ⚠️ このコンポーネント専用のスタイル。⚠️ 共通CSSを汚さない（GoogleReview と同じ作法） */}
            <style>{MQ_CSS}</style>
            <ControlCard extra={(
                <>
                    <span className="text-secondary" style={{ fontSize: '12px' }}>{DIVISION_LABEL[division]} / {toSlash(period.start)}〜{toSlash(period.end)}</span>
                    {loading && <DataLoading variant="inline" />}
                </>
            )}>
                <div className="m-1">
                    <select className="target" value={division} aria-label="事業部" onChange={(e) => { setDivision(e.target.value as MarketingDivision); setSelectedId(null); }}>
                        {DIVISIONS.map(d => <option key={d} value={d}>{DIVISION_LABEL[d]}</option>)}
                    </select>
                </div>
                <MonthRangeSelect months={months} start={period.start} end={period.end} onChange={(start, end) => { if (start <= end) setPeriod({ start, end }); }} />
                <SegmentToggle label="評価" value={mode} options={MODE_OPTIONS} onChange={setMode} />
            </ControlCard>

            {error ? (
                <div className="alert alert-danger mt-3" style={{ fontSize: 13 }}>{error}</div>
            ) : !data ? (
                <div className="mt-3"><DataLoading variant="block" label="店舗の数字：データ取得中…" /></div>
            ) : (
                <>
                    <div className="mq_kpi">
                        {QUADRANT_ORDER.map(q => (
                            <button key={q} type="button" className="mq_kpi_card mq_kpi_btn" style={{ borderTopColor: QUADRANTS[q].color }} onClick={() => jumpTo(q)}>
                                <div className="mq_kpi_label">{QUADRANTS[q].rank}. {QUADRANTS[q].label}</div>
                                <div className="mq_kpi_value" style={{ color: QUADRANTS[q].color }}>{byQuadrant[q].length}<span className="mq_kpi_unit">店舗</span></div>
                                {q === 'danger' && (
                                    <div className="mq_kpi_risk" aria-label="危険度の内訳">
                                        {RISK_ORDER.map(level => (
                                            <span key={level}><span className="mq_risk" style={{ background: RISK_LEVELS[level].color }}>{RISK_LEVELS[level].label}</span>{riskCount(level)}</span>
                                        ))}
                                    </div>
                                )}
                            </button>
                        ))}
                        <div className="mq_kpi_card">
                            <div className="mq_kpi_label">基準（{basis}）</div>
                            <div className="mq_kpi_pair">来場率 <b>{fmtRate(thresholds.x)}</b>　目標達成率 <b>{fmtRate(thresholds.y)}</b></div>
                        </div>
                        <div className="mq_kpi_card">
                            <div className="mq_kpi_label">{DIVISION_LABEL[division]}の合計</div>
                            <div className="mq_kpi_pair">来場率 <b>{fmtRate(total.visitRate)}</b>　目標達成率 <b>{fmtRate(total.achievementRate)}</b>　契約率 <b>{fmtRate(total.contractRate)}</b></div>
                        </div>
                    </div>

                    <div className="mq_caution">
                        横軸は<b>来場率</b>（来場 ÷ 来場目標。来場目標は、各月の営業数（在籍・全社報告用フォーマットに出す人・課長を除く）× {data.visitsPerStaffMonth} 件を期間の月だけ足したもの）、
                        縦軸は<b>目標達成率</b>（契約実績 ÷ 予算。全社報告用フォーマットと同じ数え方）です。
                        {mode === 'relative' ? '点線は全店舗の平均です（率が出る店舗の単純平均）。' : '点線は 100%（目標どおり）です。'}
                        点線と同じ値は「上」に入れます。点を押すと下の表のその店舗へ移ります。<br />
                        危険の店舗は<b>危険度</b>で分けます。充足率（来場率と目標達成率が、それぞれ基準の何割かの平均）が
                        {riskLimit.high}% 未満は「高」、{riskLimit.mid}% 未満は「中」、それ以上は「低」です。
                    </div>

                    <div className="mq_card">
                        <div className="mq_card_title">
                            店舗評価マトリクス
                            <span className="mq_card_note">横 来場率 × 縦 目標達成率・{toSlash(period.start)}〜{toSlash(period.end)}・{points.length} 店舗</span>
                            <span className="mq_legend">
                                {QUADRANT_ORDER.filter(q => q !== 'danger').map(q => <span key={q}><span className="mq_dot" style={{ background: QUADRANTS[q].color }} />{QUADRANTS[q].label}</span>)}
                                {RISK_ORDER.map(level => <span key={level}><span className="mq_dot" style={{ background: RISK_LEVELS[level].color }} />危険・{RISK_LEVELS[level].label}</span>)}
                            </span>
                        </div>
                        <div className="mq_chart">
                            <QuadrantChart points={points} xLine={thresholds.x} yLine={thresholds.y} xLabel="来場率" yLabel="目標達成率"
                                format={(v) => `${Math.floor(v)}%`} selectedId={selectedId} onSelect={select}
                                quadrants={{
                                    topRight: { label: QUADRANTS.good.label, color: QUADRANTS.good.color },
                                    topLeft: { label: QUADRANTS.visit.label, color: QUADRANTS.visit.color },
                                    bottomRight: { label: QUADRANTS.closing.label, color: QUADRANTS.closing.color },
                                    bottomLeft: { label: QUADRANTS.danger.label, color: QUADRANTS.danger.color },
                                }}
                                renderTooltip={(p) => {
                                    const r = rowById.get(p.id);
                                    if (!r) return p.label;
                                    return <>
                                        <div style={{ fontWeight: 700 }}>{r.shop}<span style={{ color: QUADRANTS[r.quadrant as QuadrantId].color, marginLeft: 6 }}>{QUADRANTS[r.quadrant as QuadrantId].label}{r.risk && `（危険度 ${RISK_LEVELS[r.risk].label}・充足率 ${fmtRate(r.fulfillment)}）`}</span></div>
                                        <div>来場率 {fmtRate(r.visitRate)}（来場 {r.interview.toLocaleString()} / 目標 {r.visitGoal.toLocaleString()}）</div>
                                        <div>目標達成率 {fmtRate(r.achievementRate)}（契約実績 {r.actual.toLocaleString()} / 予算 {r.budget.toLocaleString()}）</div>
                                    </>;
                                }} />
                        </div>
                    </div>

                    <div className="mq_grid">
                        {QUADRANT_ORDER.map(q => (
                            <QuadrantTable key={q} quadrant={q} rows={byQuadrant[q]} showDivision={division === 'all'} selectedId={selectedId} onSelect={select} linkOf={teamSummaryLink} adParams={params} adExpect={adExpect} {...adToggle(q)} />
                        ))}
                    </div>
                    {byQuadrant.none.length > 0 && (
                        <div className="mt-3">
                            <QuadrantTable quadrant={null} rows={byQuadrant.none} showDivision={division === 'all'} selectedId={selectedId} onSelect={select} linkOf={teamSummaryLink} adParams={params} adExpect={adExpect} {...adToggle('none')} />
                        </div>
                    )}

                    <div className="mq_note">
                        ※ 総反響・来場・次アポ・契約は、4半期サマリーの反響実績報告と同じ数え方です（期間でまとめて数えるので、同じお客様を二重に数えません）。件数の下の％は前の段からの歩留まり（切り捨て）です。<br />
                        ※ 契約率は「契約 ÷ 来場」、目標達成率は「契約実績 ÷ 予算」です。契約実績は全社報告用フォーマットと同じく契約済み・解約を契約日で数え、建売は仲介の契約も足します（そのため「契約」の数と違うことがあります）。<br />
                        ※ 店舗は 4半期サマリーの店舗と同じです（FH は出していません）。中古リノベは契約を粗利で数えるため対象外です。
                    </div>
                </>
            )}
        </div>
    );
};

/** ⚠️ この画面専用。⚠️ ここにバッククォートを書かないこと */
const MQ_CSS = `
/* ⚠️ 枠（rk_wrap・dbk_wrap）は高さの決まった縦の flex。子を縮ませると、overflow: hidden のグラフの枠が潰れて見えなくなる（v2.2.344 で起きた） */
.mq_page { overflow-y: auto; padding-bottom: 16px; }
.mq_page > * { flex-shrink: 0; }
.mq_kpi { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
.mq_kpi_card { flex: 1 1 150px; background: #fff; border: 1px solid #e5e7eb; border-top: 3px solid #cbd5e1; border-radius: 10px; padding: 10px 14px; text-align: left; }
.mq_kpi_btn { cursor: pointer; }
.mq_kpi_btn:hover { background: #f8fafc; }
.mq_kpi_btn:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
.mq_kpi_label { font-size: 11px; color: #6b7280; font-weight: 700; }
.mq_kpi_value { font-size: 20px; font-weight: 700; line-height: 1.2; font-variant-numeric: tabular-nums; }
.mq_kpi_unit { font-size: 11px; font-weight: 600; color: #6b7280; margin-left: 3px; }
.mq_kpi_pair { font-size: 12px; color: #374151; margin-top: 4px; line-height: 1.6; }
.mq_kpi_risk { display: flex; gap: 8px; margin-top: 4px; font-size: 12px; font-weight: 700; color: #374151; font-variant-numeric: tabular-nums; }
.mq_risk { display: inline-block; color: #fff; font-size: 10px; font-weight: 700; border-radius: 4px; padding: 0 5px; margin-right: 3px; line-height: 16px; }
.mq_kpi_pair b { font-size: 15px; font-variant-numeric: tabular-nums; }

.mq_caution { font-size: 11px; color: #92400e; line-height: 1.8; background: #fffbeb; border: 1px solid #fde68a;
              border-radius: 8px; padding: 8px 12px; margin-top: 12px; }

.mq_card { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; margin-top: 12px; overflow: hidden; }
.mq_card_title { padding: 12px 16px; font-weight: 700; font-size: 14px; border-bottom: 1px solid #eef0f3; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.mq_card_note { font-size: 11px; font-weight: 500; color: #6b7280; }
.mq_legend { margin-left: auto; font-size: 11px; font-weight: 500; color: #6b7280; display: flex; gap: 12px; flex-wrap: wrap; }
.mq_dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 4px; vertical-align: -1px; }
.mq_chart { padding: 8px 12px 4px; }

/* ⚠️ 象限の表は広い画面で2列（良好・集客課題 ／ 商談課題・危険）。狭いと1列 */
.mq_grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(620px, 1fr)); gap: 12px; margin-top: 12px; }
.mq_qcard { background: #fff; border: 1px solid #e5e7eb; border-top: 3px solid #9ca3af; border-radius: 10px; overflow: hidden; min-width: 0; scroll-margin-top: 12px; }
.mq_qhead { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 10px 12px; border-bottom: 1px solid #eef0f3; }
.mq_badge { color: #fff; font-size: 12px; font-weight: 700; border-radius: 999px; padding: 2px 10px; white-space: nowrap; }
.mq_qcount { font-size: 12px; font-weight: 700; color: #374151; }
.mq_qnote { font-size: 11px; color: #6b7280; }
.mq_empty { font-size: 12px; color: #9ca3af; padding: 14px 12px; }

.mq_table_wrap { overflow: auto; max-height: 520px; }
.mq_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.mq_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 7px 10px;
         font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: right; vertical-align: bottom; }
.mq_th_shop { text-align: left; }
.mq_th_sort { cursor: pointer; user-select: none; }
.mq_th_sort:hover { background: #eef2f7; }
.mq_th_note { display: block; font-size: 9px; font-weight: 500; color: #9ca3af; }
.mq_td { border-bottom: 1px solid #f1f5f9; padding: 5px 10px; vertical-align: middle; white-space: nowrap; background: #fff; }
.mq_num { text-align: right; font-variant-numeric: tabular-nums; }
.mq_shop { font-weight: 700; font-size: 12px; }
.mq_shop_link { color: #1d4ed8; text-decoration: none; }
.mq_shop_link:hover { text-decoration: underline; }
.mq_risk_after { margin-left: 6px; }
.mq_risk_after > .mq_risk { margin-right: 0; }
.mq_sub { display: block; font-size: 10px; font-weight: 500; color: #9ca3af; line-height: 1.2; }
.mq_axis { font-weight: 700; color: #1e3a8a; }
.mq_total > .mq_td { background: #f8fafc; font-weight: 700; }
.mq_row { cursor: pointer; }
.mq_row:hover > .mq_td { background: #f8fafc; }
.mq_row.is_selected > .mq_td { background: #eff6ff; }
.mq_row.is_selected > .mq_shop { box-shadow: inset 3px 0 0 #2563eb; }

.mq_note { font-size: 11px; color: #6b7280; line-height: 1.8; margin-top: 10px; }

/* v2.2.373 消化予算の2段目（上の行と同じ列。薄い青の地で上の行とひとまとまりに見せる） */
.mq_adrow > .mq_td { background: #f8fbff; border-bottom: 1px solid #e5e7eb; padding-top: 3px; padding-bottom: 6px; font-size: 11px; color: #334155; }
.mq_adrow_total > .mq_td { background: #eef4fc; font-weight: 700; }
.mq_ad_label { display: block; font-size: 9px; font-weight: 600; color: #64748b; line-height: 1.3; }
.mq_ad_shop { text-align: left; }
.mq_ad_key { font-weight: 700; color: #1e3a8a; }
.mq_ad_error { color: #b91c1c; font-size: 10px; white-space: normal; }
.mq_gap_short { color: #dc2626; font-weight: 700; }
.mq_gap_over { color: #16a34a; font-weight: 700; }
.mq_skel { display: inline-block; width: 64px; height: 10px; border-radius: 4px; vertical-align: middle;
           background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%); background-size: 200% 100%; animation: mq_shimmer 1.2s linear infinite; }
@keyframes mq_shimmer { to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .mq_skel { animation: none; } }
.mq_ad_note { font-size: 10px; color: #6b7280; line-height: 1.7; padding: 6px 12px 8px; border-top: 1px solid #eef0f3; }
@media (prefers-reduced-motion: reduce) { * { scroll-behavior: auto !important; } }
`;

export default MarketingQuadrant;
