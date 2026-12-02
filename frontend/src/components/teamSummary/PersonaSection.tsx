import React, { useCallback, useEffect, useMemo, useState } from 'react';
import DataLoading from '../../shared/ui/DataLoading';
import KpiTable, { KPI_COLUMNS } from './KpiTable';
import { useTeamSummaryPart } from './teamSummaryApi';
import type { Params } from './teamSummaryApi';
import type { KpiRow } from './teamSummaryRules';
import { fmtPct } from './teamSummaryRules';
import { KPI_COLORS } from './teamSummaryStyle';

/**
 * チームサマリー ⑥〜⑩ 顧客ペルソナ（年代・総予算・年収・重視項目ごとの歩留まり。実績日起算）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 掛け合わせ（⑩）は上の絞り込みの帯1本で行う（年代・総予算・年収・重視項目・販促媒体）。
 *   選ぶと4つのカードがその条件で出し直される。⚠️ カードの軸の条件はそのカードでは使わない（年代のカードは全年代を出す）。
 *   そのカードに送る条件から自分の軸を外すので、自分の軸を変えてもそのカードは読み直さない。
 * ⚠️ 見せ方：区切りごとに、総反響の薄い棒の上に 来場・次アポ・契約 を濃くなる順に重ねる（人数と歩留まりを1行で見比べる）。右は契約率。
 * ⚠️ 実績日起算なので、来場・次アポが総反響を超える（率が100%を超える）区切りがある（期間より前に反響した人が期間中に来場した など）。
 * ─────────────────────────────────────────────
 */
export type PersonaKey = 'age' | 'budget' | 'income' | 'priority';
export const PERSONA_FILTER_KEYS = ['age', 'budget', 'income', 'priority', 'medium'] as const;
export type PersonaFilters = Record<(typeof PERSONA_FILTER_KEYS)[number], string>;
// ⚠️ v2.2.334 「顧客の◯◯」と書く（担当者の値と取り違えないように）。② の PERSONA_LABEL（表の見出し）も同じ
const FILTER_LABEL: Record<(typeof PERSONA_FILTER_KEYS)[number], string> = { age: '顧客の年代', budget: '顧客の総予算', income: '顧客の年収', priority: '顧客の重視項目', medium: '販促媒体' };
const CARDS: { key: PersonaKey; title: string }[] = [
    { key: 'age', title: '顧客の年代（反響時の年齢）' },
    { key: 'budget', title: '顧客の総予算' },
    { key: 'income', title: '顧客の年収' },
    { key: 'priority', title: '顧客の重視項目' },
];

type PersonaData = { key: PersonaKey; label: string; rows: (KpiRow & { band: string })[]; total: KpiRow; choices: Record<string, string[]> };

/** 契約率がいちばん高い区切り（⚠️ 総反響10件未満と未入力は除く。数件の率に引っ張られないように） */
const bestBand = (rows: (KpiRow & { band: string })[]): string | undefined => {
    const cands = rows.filter((r) => r.band !== '未入力' && r.register >= 10 && r.contractRate !== null);
    if (cands.length === 0) return undefined;
    return cands.reduce((a, b) => ((b.contractRate ?? 0) > (a.contractRate ?? 0) ? b : a)).band;
};

const Bars: React.FC<{ rows: (KpiRow & { band: string })[] }> = ({ rows }) => {
    const max = Math.max(1, ...rows.flatMap((r) => [r.register, r.interview, r.appointment, r.contract]));
    const w = (n: number) => `${(n / max) * 100}%`;
    return (
        <div className="ts_bars">
            {rows.map((r) => (
                <React.Fragment key={r.band}>
                    <span className="ts_band">{r.band}</span>
                    <span className="ts_track" title={`総反響 ${r.register} ／ 来場 ${r.interview} ／ 次アポ ${r.appointment} ／ 契約 ${r.contract}`}>
                        <span className="ts_seg" style={{ width: w(r.register), background: KPI_COLORS.register }} />
                        <span className="ts_seg" style={{ width: w(r.interview), background: KPI_COLORS.interview }} />
                        <span className="ts_seg" style={{ width: w(r.appointment), background: KPI_COLORS.appointment }} />
                        <span className="ts_seg" style={{ width: w(r.contract), background: KPI_COLORS.contract }} />
                    </span>
                    <span className="ts_rate">{fmtPct(r.contractRate)}</span>
                </React.Fragment>
            ))}
        </div>
    );
};

type CardProps = {
    card: { key: PersonaKey; title: string }; base: Params; filters: PersonaFilters; division: string;
    /** 絞り込みの選択肢を親へ渡す（⚠️ 選択肢は条件に関係なく同じなので、どのカードの応答でもよい） */
    onChoices: (choices: Record<string, string[]>) => void;
};

const PersonaCard: React.FC<CardProps> = ({ card, base, filters, division, onChoices }) => {
    // ⚠️ 自分の軸の条件は送らない（変えても読み直さない）
    const params = useMemo(() => {
        const p: Params = { ...base, key: card.key };
        PERSONA_FILTER_KEYS.forEach((k) => { if (k !== card.key && filters[k]) p[k] = filters[k]; });
        return p;
    }, [base, filters, card.key]);
    const { data, loading, error } = useTeamSummaryPart<PersonaData>('team_summary_persona', params);
    useEffect(() => { if (data?.choices) onChoices(data.choices); }, [data, onChoices]);
    const others = PERSONA_FILTER_KEYS.filter((k) => k !== card.key && filters[k]);
    const rows = data?.rows ?? null;
    return (
        <div className="ts_card">
            <div className="ts_card_head">
                <span className="ts_card_title">{card.title}</span>
                {others.map((k) => <span key={k} className="ts_badge">{FILTER_LABEL[k]}：{filters[k]}</span>)}
                {loading && data && <DataLoading variant="inline" />}
            </div>
            {division === 'spec' && <div className="ts_note mb-2">建売は年齢・予算・年収・重視項目の入力が少ないため、多くが「未入力」になります。</div>}
            {error ? <div className="ts_error">{error}</div> : !rows ? <DataLoading variant="block" /> : (
                <>
                    <div className="ts_legend">
                        <span><i style={{ background: KPI_COLORS.register }} />総反響</span>
                        <span><i style={{ background: KPI_COLORS.interview }} />来場</span>
                        <span><i style={{ background: KPI_COLORS.appointment }} />次アポ</span>
                        <span><i style={{ background: KPI_COLORS.contract }} />契約</span>
                        <span className="ms-auto">右は契約率</span>
                    </div>
                    <Bars rows={rows} />
                </>
            )}
            {!error && rows && <KpiTable nameKey="band" nameLabel={data?.label ?? card.title} columns={KPI_COLUMNS} rows={rows} loading={loading} error="" best={rows ? bestBand(rows) : undefined} />}
        </div>
    );
};

type Props = {
    base: Params;
    filters: PersonaFilters;
    onChange: (next: PersonaFilters) => void;
    division: string;
};

const PersonaSection: React.FC<Props> = ({ base, filters, onChange, division }) => {
    // 絞り込みの選択肢（年代・総予算・年収は決まった区切り、重視項目・販促媒体はこの期間に出てくる値）。⚠️ カードの応答から受け取る
    const [choices, setChoices] = useState<Record<string, string[]>>({});
    const onChoices = useCallback((c: Record<string, string[]>) => setChoices(c), []);
    const active = PERSONA_FILTER_KEYS.some((k) => filters[k]);
    return (
        <div className="ts_card">
            <div className="ts_card_head">
                <span className="ts_card_title">顧客ペルソナ</span>
                <span className="ts_note">実績日起算（その期間にその工程に進んだ人）。率の分母は総反響。期間より前に反響した人が期間中に来場すると、率が100%を超えることがあります。総予算・年収が「2500～3000万円」のように幅のある回答は中央値（2750万円）で数えます</span>
            </div>
            <div className="ts_filter">
                {PERSONA_FILTER_KEYS.map((k) => (
                    <div key={k}>
                        <label htmlFor={`ts_f_${k}`}>{FILTER_LABEL[k]}</label>
                        <select id={`ts_f_${k}`} className={filters[k] ? 'is_on' : ''} value={filters[k]}
                            onChange={(e) => onChange({ ...filters, [k]: e.target.value })}>
                            <option value="">すべて</option>
                            {(choices[k] ?? []).map((v) => <option key={v} value={v}>{v}</option>)}
                        </select>
                    </div>
                ))}
                {active && <button type="button" className="ts_clear" onClick={() => onChange({ age: '', budget: '', income: '', priority: '', medium: '' })}>条件を外す</button>}
                <span className="ts_note pb-1">選んだ条件で4つの表を出し直します（その表の軸の条件は、その表では使いません）</span>
            </div>
            <div className="ts_grid2">
                {CARDS.map((card) => <PersonaCard key={card.key} card={card} base={base} filters={filters} division={division} onChoices={onChoices} />)}
            </div>
        </div>
    );
};

export default PersonaSection;
