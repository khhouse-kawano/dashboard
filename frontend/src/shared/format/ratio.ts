/**
 * 歩留まり（○○率）の割り算と表示（v2.2.367 新規。shared/staffContract/staffContractRules.ts の rate・percent を共通にしたもの）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ rate は小数1桁の %（12.5）。分母が0のときは null（「0%」ではなく「—」と出すため）。
 * ⚠️ percent は rate の値の表示（'12.5%'／'—'）。pctOf はその2つをまとめたもの。
 * ⚠️ 丸めは Math.round(× 1000) / 10。画面ごとに丸め方の違う古い関数（toFixed だけ・切り上げ・整数）は、数字が 0.1 ずれることがあるので、
 *   置き換えるときは同じ丸め方のものだけにする。
 *
 * @example
 *   percent(rate(3, 24))  // '12.5%'
 *   pctOf(0, 0)           // '—'
 * ─────────────────────────────────────────────
 */
export const rate = (count: number, denominator: number): number | null =>
    denominator === 0 ? null : Math.round((count / denominator) * 1000) / 10;

export const percent = (value: number | null): string => (value === null ? '—' : `${value.toFixed(1)}%`);

export const pctOf = (count: number, denominator: number): string => percent(rate(count, denominator));
