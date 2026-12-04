/**
 * チームサマリー（v2.2.332）だけで使う関数（期間の選択肢・数字の書き方・表の並べ替え）。
 * ⚠️ 数え方は ② の features/teamSummary/kpi.ts（画面では数えない）。
 */

/** KPI の件数と率（② の応答の形） */
export type KpiRow = {
    register: number; interview: number; appointment: number; contract: number;
    interviewRate: number | null; appointmentRate: number | null; contractRate: number | null;
};

/** 今の期（6月〜翌5月）。⚠️ ② の currentTerm と同じ */
export const currentTerm = (now = new Date()): { from: string; to: string } => {
    const y = now.getMonth() + 1 >= 6 ? now.getFullYear() : now.getFullYear() - 1;
    return { from: `${y}-06`, to: `${y + 1}-05` };
};

/** 期間の選択肢（'YYYY-MM'）。2025年1月〜今の期の終わり。⚠️ 新しい順（期間の選択肢の標準） */
export const monthOptions = (now = new Date()): string[] => {
    const end = currentTerm(now).to;
    const out: string[] = [];
    let [y, m] = [2025, 1];
    while (`${y}-${String(m).padStart(2, '0')}` <= end) {
        out.push(`${y}-${String(m).padStart(2, '0')}`);
        m += 1;
        if (m > 12) { m = 1; y += 1; }
    }
    return out.reverse();
};

/** 'YYYY-MM' → 'YYYY/MM'（画面の表示） */
export const monthLabel = (m: string): string => m.replace('-', '/');

export const fmtNum = (n: number | null | undefined): string => (n === null || n === undefined ? '―' : n.toLocaleString());
export const fmtPct = (n: number | null | undefined): string => (n === null || n === undefined ? '―' : `${n.toFixed(1)}%`);
export const fmtYen = (n: number | null | undefined): string => (n === null || n === undefined ? '―' : `¥${n.toLocaleString()}`);

/** 見出しを押して並べ替える。⚠️ v2.2.344 shared/hooks/useSortable.ts へ移した（ここは渡し直しているだけ） */
export { useSortable } from '../../shared/hooks/useSortable';
