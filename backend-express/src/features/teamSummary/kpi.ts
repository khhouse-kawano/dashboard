/**
 * チームサマリー（v2.2.332）の数え方。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ 実績日起算は「販促媒体別反響推移」（customerTrend/CustomerTrendOrder.tsx・CustomerTrendKaeru.tsx）の getValue をそのまま写している。
 *   片方だけ直さないこと（チームサマリーと反響推移の数字が食い違う）。
 *   注文 … 来場は面談日の月。面談日が空なら次アポ・審査・契約のどれかの月。次アポは面談日の月（面談日があり、次アポ・審査・契約のどれかがある人）か、
 *          面談日が空なら次アポ・審査・契約のどれかの月。契約はステータスが「契約済み」「解約」で契約日の月
 *   建売 … その工程のいちばん古い日付。空なら上の工程のいちばん古い日付（1人は1つの月にしか立たない）。契約はステータスが「契約済み」で、自社・仲介のいちばん古い日
 * ⚠️ 月の判定は日付の「-」を「/」にした先頭7文字（'YYYY/MM'）。
 * ─────────────────────────────────────────────
 */

export type Division = 'order' | 'spec';
export type Row = Record<string, string>;
export type Kpi = 'register' | 'interview' | 'appointment' | 'contract';
export const KPIS: Kpi[] = ['register', 'interview', 'appointment', 'contract'];

/** 'YYYY-MM-DD'・'YYYY/MM/DD' → 'YYYY/MM'（無ければ ''） */
export const monthOf = (value: string | undefined): string => (value ? value.replace(/-/g, '/').slice(0, 7) : '');
const dayOf = (value: string | undefined): string => (value ? value.replace(/-/g, '/') : '');

/** 注文：getValue（CustomerTrendOrder.tsx） */
const orderIn = (b: Row, kpi: Kpi, inP: (m: string) => boolean): boolean => {
  const later = inP(monthOf(b.appointment)) || inP(monthOf(b.screening)) || inP(monthOf(b.contract));
  if (kpi === 'register') return inP(monthOf(b.register));
  if (kpi === 'interview') return inP(monthOf(b.interview)) || (!b.interview && later);
  if (kpi === 'appointment') {
    if (b.interview) return inP(monthOf(b.interview)) && !!(b.appointment || b.screening || b.contract);
    return later;
  }
  return inP(monthOf(b.contract)) && (b.status === '契約済み' || b.status === '解約');
};

/** 建売：getValue の evaluateKPI（CustomerTrendKaeru.tsx） */
const KAERU_KEYS = {
  interview: ['interview', 'tour'],
  appointment: ['appointment'],
  screening: ['screening', 'obtain'],
  application: ['application'],
  contract: ['contract', 'contract_broker'],
} as const;
const oldest = (b: Row, keys: readonly string[]): string => {
  const dates = keys.map((k) => dayOf(b[k])).filter((v) => v !== '');
  return dates.length === 0 ? '' : dates.sort()[0];
};
const evaluate = (b: Row, own: readonly string[], higher: readonly string[], inP: (m: string) => boolean): boolean => {
  const d = oldest(b, own);
  if (d) return inP(d.slice(0, 7));
  if (higher.length > 0) {
    const h = oldest(b, higher);
    return !!h && inP(h.slice(0, 7));
  }
  return false;
};
const kaeruIn = (b: Row, kpi: Kpi, inP: (m: string) => boolean): boolean => {
  const k = KAERU_KEYS;
  if (kpi === 'register') return evaluate(b, ['register'], [], inP);
  if (kpi === 'interview') return evaluate(b, k.interview, [...k.appointment, ...k.screening, ...k.application, ...k.contract], inP);
  if (kpi === 'appointment') return evaluate(b, k.appointment, [...k.screening, ...k.application, ...k.contract], inP);
  return b.status === '契約済み' && evaluate(b, k.contract, [], inP);
};

/** その顧客が、その KPI でその期間（月の集合）に数えられるか */
export const counts = (division: Division, b: Row, kpi: Kpi, inP: (m: string) => boolean): boolean =>
  (division === 'order' ? orderIn : kaeruIn)(b, kpi, inP);

export type KpiCounts = Record<Kpi, number>;
export const emptyCounts = (): KpiCounts => ({ register: 0, interview: 0, appointment: 0, contract: 0 });

/** 顧客の集まりの KPI の件数（実績日起算） */
export const countAll = (division: Division, rows: Row[], inP: (m: string) => boolean): KpiCounts => {
  const c = emptyCounts();
  for (const b of rows) for (const k of KPIS) if (counts(division, b, k, inP)) c[k]++;
  return c;
};

/** 率（%・小数1桁）。⚠️ 分母は総反響。分母0は null */
export const rateOf = (num: number, den: number): number | null => (den === 0 ? null : Math.round((num / den) * 1000) / 10);
export const ratesOf = (c: KpiCounts) => ({
  interviewRate: rateOf(c.interview, c.register),
  appointmentRate: rateOf(c.appointment, c.register),
  contractRate: rateOf(c.contract, c.register),
});
