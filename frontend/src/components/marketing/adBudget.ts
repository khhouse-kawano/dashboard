import { unitPrice } from '../../shared/format/unitPrice';
import type { MarketingDivision } from './quadrantCalc';

/**
 * マーケティング用の「消化予算」（v2.2.373 新規）。表のトグルを入れたときの2段目の数字。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 数は ② の GET `marketing_ad_budget`（backend-express/src/features/marketing/adBudget.ts）。
 *   消化広告費 … 店舗別広告費と同じ販促費の合計（期間の月）
 *   総反響・来場・次アポ・契約 … **反響日起算**（店舗別 ShopOrder・ShopKaeru と同じ。② の kpi/inquiryBasis.ts）
 * ⚠️ 画面で出すもの：
 *   各単価   ＝ 消化広告費 ÷ 件数（shared/format/unitPrice.ts。件数 0 は null）
 *   必要予算 ＝ 契約目標 × 契約単価（契約目標は4象限の表の「予算」＝ marketing_quadrant の budget。契約単価が出ないと null）
 *   過不足   ＝ 消化広告費 − 必要予算（マイナス＝不足、プラス＝余剰）
 * ⚠️ 合計の行は、足した消化広告費・件数・契約目標から同じ式で出す（店舗の必要予算の足し算ではない）。
 * ─────────────────────────────────────────────
 */

export type AdBudgetShop = {
    shop: string; division: 'order' | 'spec';
    adSpend: number; register: number; interview: number; appointment: number; contract: number;
};
export type AdBudgetResponse = { status: 'ok'; division: MarketingDivision; months: string[]; shops: AdBudgetShop[] };

export type AdBudgetCounts = Pick<AdBudgetShop, 'adSpend' | 'register' | 'interview' | 'appointment' | 'contract'>;

/** 2段目に出す数 */
export type AdBudgetView = AdBudgetCounts & {
    registerUnit: number | null;
    interviewUnit: number | null;
    appointmentUnit: number | null;
    contractUnit: number | null;
    /** 契約目標（件） */
    target: number;
    required: number | null;
    gap: number | null;
};

export const adBudgetId = (s: Pick<AdBudgetShop, 'division' | 'shop'>): string => `${s.division}:${s.shop}`;

export const adBudgetView = (c: AdBudgetCounts, target: number): AdBudgetView => {
    const contractUnit = unitPrice(c.adSpend, c.contract);
    const required = contractUnit === null ? null : Math.round(target * contractUnit);
    return {
        ...c,
        registerUnit: unitPrice(c.adSpend, c.register),
        interviewUnit: unitPrice(c.adSpend, c.interview),
        appointmentUnit: unitPrice(c.adSpend, c.appointment),
        contractUnit,
        target,
        required,
        gap: required === null ? null : c.adSpend - required,
    };
};

/** 店舗をまとめた数（合計の行） */
export const sumAdBudget = (list: AdBudgetCounts[]): AdBudgetCounts => list.reduce(
    (a, c) => ({ adSpend: a.adSpend + c.adSpend, register: a.register + c.register, interview: a.interview + c.interview, appointment: a.appointment + c.appointment, contract: a.contract + c.contract }),
    { adSpend: 0, register: 0, interview: 0, appointment: 0, contract: 0 },
);
