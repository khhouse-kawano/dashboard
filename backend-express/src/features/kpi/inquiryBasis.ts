/**
 * 反響日起算の数え方（v2.2.373 新規。マーケティング用の消化予算から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 反響日起算＝「期間内に反響があった人」のうち、その工程まで進んだ人を数える（工程の日付の月は見ない）。
 *   店舗別の反響・単価（frontend/src/components/shop/ShopOrder.tsx・ShopKaeru.tsx の filteredValue）をそのまま写している。
 *   ⚠️ 片方だけ直さないこと（店舗別とマーケティング用の単価が食い違う）。
 * ⚠️ 実績日起算（それぞれの日付の月で数える）は features/teamSummary/kpi.ts。
 * ⚠️ 渡す行は、すでに反響日で期間に絞ったもの（features/periodFilter.ts の filterByRegister）。
 *
 *   注文 … 来場＝面談・次アポ・審査・契約のどれかがある人
 *          次アポ＝次アポ・審査・契約のどれかがある人
 *          契約＝契約日があり、ステータスが「契約済み」「解約」
 *   建売 … 上の工程に進んだ人は下の工程も達成として数える（ShopKaeru）
 *          来場＝来場・物件案内・申込・契約のどれかがある人
 *          次アポ＝次アポ・審査・取得・申込・契約のどれかがある人（⚠️ ShopKaeru に次アポの列は無い。4半期サマリーの建売の段に合わせた）
 *          契約＝自社か仲介の契約日があり、ステータスが「契約済み」（⚠️ 解約は数えない。注文と違う）
 * ─────────────────────────────────────────────
 */

export type InquiryDivision = 'order' | 'spec';
export type InquiryRow = Record<string, unknown>;
export type InquiryKpi = { register: number; interview: number; appointment: number; contract: number };

const has = (b: InquiryRow, ...keys: string[]): boolean => keys.some((k) => b[k] !== null && b[k] !== undefined && String(b[k]) !== '');

const ORDER = {
  interview: (b: InquiryRow) => has(b, 'interview', 'appointment', 'screening', 'contract'),
  appointment: (b: InquiryRow) => has(b, 'appointment', 'screening', 'contract'),
  contract: (b: InquiryRow) => has(b, 'contract') && (b.status === '契約済み' || b.status === '解約'),
};

const specContract = (b: InquiryRow) => has(b, 'contract', 'contract_broker') && b.status === '契約済み';
const specApplication = (b: InquiryRow) => has(b, 'application') || specContract(b);
const SPEC = {
  interview: (b: InquiryRow) => has(b, 'interview', 'tour') || specApplication(b),
  appointment: (b: InquiryRow) => has(b, 'appointment', 'screening', 'obtain') || specApplication(b),
  contract: specContract,
};

/** 反響日起算の 総反響・来場・次アポ・契約 */
export const countInquiryBasis = (division: InquiryDivision, rows: InquiryRow[]): InquiryKpi => {
  const p = division === 'spec' ? SPEC : ORDER;
  return {
    register: rows.length,
    interview: rows.filter(p.interview).length,
    appointment: rows.filter(p.appointment).length,
    contract: rows.filter(p.contract).length,
  };
};
