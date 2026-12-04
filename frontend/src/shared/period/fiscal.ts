/**
 * 月と期（Y年5月期 ＝ 前年6月〜その年の5月）の計算（v2.2.343 新規。全社報告用フォーマットの期間指定で作った）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 月は 'YYYY-MM'（utils/getPeriod.ts の monthArray と同じ形）。画面の選択肢・URL の形は呼ぶ側で直す（toSlash・toParam）。
 * ⚠️ 期の月は utils/getPeriod(Y - 1, 6) と同じ（② の features/company/index.ts の fiscalMonths とも同じ）。
 *
 * @example
 *   fiscalYearOf('2025-06') // 2026（2026年5月期）
 *   fiscalRange(2026)       // { start: '2025-06', end: '2026-05' }
 *   monthsBetween('2025-10', '2026-01') // ['2025-10', '2025-11', '2025-12', '2026-01']
 * ─────────────────────────────────────────────
 */

const pad2 = (n: number): string => String(n).padStart(2, '0');
const keyOf = (y: number, m: number): string => `${y}-${pad2(m)}`;

/** 'YYYY-MM' か */
export const isMonthKey = (value: string): boolean => /^\d{4}-(0[1-9]|1[0-2])$/.test(value);

/** その月が入っている期（Y年5月期の Y）。⚠️ 6月から次の期 */
export const fiscalYearOf = (month: string): number => {
    const [y, m] = month.split('-').map(Number);
    return m >= 6 ? y + 1 : y;
};

/** 期の最初と最後の月 */
export const fiscalRange = (year: number): { start: string; end: string } => ({ start: keyOf(year - 1, 6), end: keyOf(year, 5) });

/** start〜end の月（両端を含む・古い順）。⚠️ start が end より後なら空 */
export const monthsBetween = (start: string, end: string): string[] => {
    const out: string[] = [];
    let [y, m] = start.split('-').map(Number);
    const [ey, em] = end.split('-').map(Number);
    while (y < ey || (y === ey && m <= em)) {
        out.push(keyOf(y, m));
        m += 1;
        if (m > 12) { m = 1; y += 1; }
    }
    return out;
};

/** 先月（'YYYY-MM'。v2.2.345）。⚠️ 1月なら前の年の12月 */
export const lastMonthOf = (now: Date = new Date()): string => {
    const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return keyOf(d.getFullYear(), d.getMonth() + 1);
};

/**
 * その月が入っている期の6月〜その月（v2.2.345。期のはじめから数字が出そろった月まで）。
 * ⚠️ 5月を渡すと期の6月〜5月（まるごと1期）。
 * @example fiscalToDate(lastMonthOf()) // 2026-12-04 に開けば { start: '2026-06', end: '2026-11' }
 */
export const fiscalToDate = (month: string): { start: string; end: string } => ({ start: fiscalRange(fiscalYearOf(month)).start, end: month });

/** 期の一覧（Y の配列。順は問わない）の、いちばん古い期の6月〜いちばん新しい期の5月（v2.2.344。期間の選択肢に使う） */
export const monthsOfFiscalYears = (years: number[]): string[] =>
    years.length === 0 ? [] : monthsBetween(fiscalRange(Math.min(...years)).start, fiscalRange(Math.max(...years)).end);

/** 1年前の同じ月 */
export const lastYearOf = (month: string): string => {
    const [y, m] = month.split('-').map(Number);
    return keyOf(y - 1, m);
};

/** 'YYYY-MM' → 'YYYY/MM'（画面の表示・② へ送る形） */
export const toSlash = (month: string): string => month.replace('-', '/');
/** 'YYYY-MM' → 'YYYYMM'（URL の形。反響一覧などの startMonth・endMonth と同じ） */
export const toParam = (month: string): string => month.replace('-', '');
/** 'YYYYMM' → 'YYYY-MM'。⚠️ 形が違えば null */
export const fromParam = (value: string | null): string | null => {
    if (value === null || !/^\d{6}$/.test(value)) return null;
    const month = `${value.slice(0, 4)}-${value.slice(4, 6)}`;
    return isMonthKey(month) ? month : null;
};
