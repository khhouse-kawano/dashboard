/**
 * マーケティング用（店舗の4象限）の率と象限の判定（v2.2.344 新規）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 数は ② の GET `marketing_quadrant`（backend-express/src/features/marketing/quadrant.ts）。画面は率と象限を決めるだけ。
 *   総反響・来場・次アポ・契約 … 4半期サマリーの反響実績報告と同じ数え方
 *   契約実績・予算             … 全社報告用フォーマット（4半期サマリーの契約実績報告）と同じ数え方
 *   来場目標                   … 月ごとに「その月の期の営業数（在籍・全社報告用フォーマットに出す・課長以外。v2.2.345）× 4」を足したもの
 * ⚠️ 率は 4半期サマリーと同じく**切り捨て**で表示する（分母0は null ＝「―」）。象限の判定は切り捨てる前の値で行う。
 *   来場率     ＝ 来場 ÷ 来場目標（横軸）
 *   目標達成率 ＝ 契約実績 ÷ 予算（縦軸）
 *   契約率     ＝ 契約 ÷ 来場（4半期サマリーと同じ）
 * ⚠️ 境目：相対評価は「全店舗の平均」（率が出る店舗の単純平均）、絶対評価は 100%。⚠️ 境目と同じ値は「上」。
 * ⚠️ v2.2.345 危険の店舗の危険度（高・中・低）。充足率 ＝（来場率 ÷ 基準 ＋ 目標達成率 ÷ 基準）÷ 2 で分ける（RISK_LIMITS）。
 *   ⚠️ 境目は評価ごとに違う（絶対評価は危険に入る店舗が多いので、一段下げて「高」を本当に遠い店舗だけにする）。2026-12-04 の指示でエージェントが決めた。
 * ─────────────────────────────────────────────
 */

export type MarketingDivision = 'order' | 'spec' | 'all';
export type EvalMode = 'relative' | 'absolute';
export type QuadrantId = 'good' | 'visit' | 'closing' | 'danger';

/** ② が返す1店舗 */
export type QuadrantShopData = {
    shop: string; section: string; division: 'order' | 'spec';
    register: number; interview: number; appointment: number; contract: number;
    actual: number; budget: number; visitGoal: number;
};
export type QuadrantResponse = { status: 'ok'; division: MarketingDivision; months: string[]; visitsPerStaffMonth: number; shops: QuadrantShopData[] };

/** 表・グラフの1行 */
export type ShopRow = QuadrantShopData & {
    id: string;
    /** 率（%。切り捨てる前） */
    visitRate: number | null;
    achievementRate: number | null;
    contractRate: number | null;
    quadrant: QuadrantId | null;
    /** 充足率（%。来場率と目標達成率が基準の何割かの平均）。⚠️ 危険の店舗だけ。ほかは null */
    fulfillment: number | null;
    /** 危険度。⚠️ 危険の店舗だけ。ほかは null */
    risk: RiskLevel | null;
};

export type RiskLevel = 'high' | 'mid' | 'low';
/** 危険度の名前と色（⚠️ 危険の赤 #dc2626 の濃い・薄い）。rank は並べ替え用（高が 1） */
export const RISK_LEVELS: Record<RiskLevel, { rank: number; label: string; color: string }> = {
    high: { rank: 1, label: '高', color: '#991b1b' },
    mid: { rank: 2, label: '中', color: '#dc2626' },
    low: { rank: 3, label: '低', color: '#f87171' },
};
export const RISK_ORDER: RiskLevel[] = ['high', 'mid', 'low'];
/** 危険度の境目（充足率 %）。high 未満が「高」、mid 未満が「中」、それ以上が「低」 */
export const RISK_LIMITS: Record<EvalMode, { high: number; mid: number }> = {
    relative: { high: 60, mid: 80 },
    absolute: { high: 50, mid: 70 },
};

/** 充足率（%）。⚠️ 基準が 0 のとき（平均が 0）は null */
export const fulfillmentOf = (visitRate: number, achievementRate: number, t: Thresholds): number | null =>
    (t.x > 0 && t.y > 0 ? ((visitRate / t.x + achievementRate / t.y) / 2) * 100 : null);

export const riskOf = (fulfillment: number | null, mode: EvalMode): RiskLevel | null => {
    if (fulfillment === null) return null;
    const limit = RISK_LIMITS[mode];
    return fulfillment < limit.high ? 'high' : fulfillment < limit.mid ? 'mid' : 'low';
};

export const DIVISION_LABEL: Record<MarketingDivision, string> = { order: '注文事業', spec: '建売分譲事業', all: '全体（注文・建売）' };

/**
 * 象限（上から4段階）。⚠️ 契約（目標達成率）を来場より重く見る：契約が取れていれば「集客課題」、来場があっても契約が無ければ「商談課題」。
 * ⚠️ 色は shared/chart/QuadrantChart.tsx の点・地色と、表の札に使う。
 */
export const QUADRANTS: Record<QuadrantId, { rank: number; label: string; color: string; place: 'topRight' | 'topLeft' | 'bottomRight' | 'bottomLeft'; summary: string; action: string }> = {
    good: { rank: 1, label: '良好', color: '#16a34a', place: 'topRight', summary: '来場も目標達成率も基準以上', action: '今のやり方を他店舗へ広げる' },
    visit: { rank: 2, label: '集客課題', color: '#0284c7', place: 'topLeft', summary: '目標達成率は基準以上、来場が基準未満', action: '来場を増やせば伸びしろが大きい（反響・来場の打ち手）' },
    closing: { rank: 3, label: '商談課題', color: '#d97706', place: 'bottomRight', summary: '来場は基準以上、目標達成率が基準未満', action: '来場を契約にできていない（次アポ・商談の見直し）' },
    danger: { rank: 4, label: '危険', color: '#dc2626', place: 'bottomLeft', summary: '来場も目標達成率も基準未満', action: '集客と商談の両方を優先して手当てする' },
};
export const QUADRANT_ORDER: QuadrantId[] = ['good', 'visit', 'closing', 'danger'];

/** 率（%）。⚠️ 分母0は null */
export const rateOf = (count: number, base: number): number | null => (base > 0 ? (count / base) * 100 : null);
/** 表示（切り捨て。4半期サマリーと同じ）。⚠️ null は「―」 */
export const fmtRate = (rate: number | null): string => (rate === null ? '―' : `${Math.floor(rate)}%`);

const mean = (values: (number | null)[]): number | null => {
    const v = values.filter((x): x is number => x !== null);
    return v.length === 0 ? null : v.reduce((a, c) => a + c, 0) / v.length;
};

/** 境目（横＝来場率・縦＝目標達成率） */
export type Thresholds = { x: number; y: number };

export const thresholdsOf = (rows: Pick<ShopRow, 'visitRate' | 'achievementRate'>[], mode: EvalMode): Thresholds => {
    if (mode === 'absolute') return { x: 100, y: 100 };
    return { x: mean(rows.map(r => r.visitRate)) ?? 100, y: mean(rows.map(r => r.achievementRate)) ?? 100 };
};

export const quadrantOf = (visitRate: number | null, achievementRate: number | null, t: Thresholds): QuadrantId | null => {
    if (visitRate === null || achievementRate === null) return null;
    const visitOk = visitRate >= t.x;
    if (achievementRate >= t.y) return visitOk ? 'good' : 'visit';
    return visitOk ? 'closing' : 'danger';
};

/** ② の店舗に率と象限を付ける */
export const buildRows = (shops: QuadrantShopData[], mode: EvalMode): { rows: ShopRow[]; thresholds: Thresholds } => {
    const base = shops.map(s => ({
        ...s,
        id: `${s.division}:${s.shop}`,
        visitRate: rateOf(s.interview, s.visitGoal),
        achievementRate: rateOf(s.actual, s.budget),
        contractRate: rateOf(s.contract, s.interview),
    }));
    const thresholds = thresholdsOf(base, mode);
    const rows = base.map(r => {
        const quadrant = quadrantOf(r.visitRate, r.achievementRate, thresholds);
        // ⚠️ 危険なら visitRate・achievementRate は null ではない（quadrantOf が null を除く）
        const fulfillment = quadrant === 'danger' ? fulfillmentOf(r.visitRate as number, r.achievementRate as number, thresholds) : null;
        return { ...r, quadrant, fulfillment, risk: riskOf(fulfillment, mode) };
    });
    return { rows, thresholds };
};

type CountKey = 'register' | 'interview' | 'appointment' | 'contract' | 'actual' | 'budget' | 'visitGoal';
/** 数と率（店舗の行・合計の行で同じ形） */
export type Totals = Pick<ShopRow, CountKey | 'visitRate' | 'achievementRate' | 'contractRate'>;

/** 店舗をまとめた合計（率は合計した数から出す） */
export const totalOf = (rows: Pick<QuadrantShopData, CountKey>[]): Totals => {
    const sum = (k: CountKey) => rows.reduce((a, r) => a + r[k], 0);
    const t = {
        register: sum('register'), interview: sum('interview'), appointment: sum('appointment'), contract: sum('contract'),
        actual: sum('actual'), budget: Math.round(sum('budget') * 10) / 10, visitGoal: sum('visitGoal'),
    };
    return { ...t, visitRate: rateOf(t.interview, t.visitGoal), achievementRate: rateOf(t.actual, t.budget), contractRate: rateOf(t.contract, t.interview) };
};
