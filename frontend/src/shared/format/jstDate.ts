/**
 * 日本時間の日時の文字列（② が返す 'YYYY-MM-DD HH:MM:SS'。'YYYY/MM/DD' も可）の表示と経過時間（v2.2.376〜）。
 * ⚠️ ブラウザの時計の時刻帯に関係なく、日本時間として読む。
 */

/** 日本時間の文字列 → 時刻（ミリ秒）。読めなければ null */
export const parseJst = (s: string | null | undefined): number | null => {
    if (!s) return null;
    const m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (!m) return null;
    const t = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0) - 9, +(m[5] ?? 0), +(m[6] ?? 0));
    return Number.isFinite(t) ? t : null;
};

/** いまからさかのぼって何時間前か（読めなければ null） */
export const hoursSince = (s: string | null | undefined): number | null => {
    const t = parseJst(s);
    return t === null ? null : (Date.now() - t) / 3600e3;
};

/** '12/10'（月/日）。読めなければ '-' */
export const monthDay = (s: string | null | undefined): string => {
    const m = s?.match(/^\d{4}[-/](\d{1,2})[-/](\d{1,2})/);
    return m ? `${Number(m[1])}/${Number(m[2])}` : '-';
};

/** '12/10 08:05'（月/日 時:分）。読めなければ '-' */
export const monthDayTime = (s: string | null | undefined): string => {
    const m = s?.match(/^\d{4}[-/](\d{1,2})[-/](\d{1,2})[ T](\d{1,2}):(\d{2})/);
    return m ? `${Number(m[1])}/${Number(m[2])} ${m[3].padStart(2, '0')}:${m[4]}` : monthDay(s);
};
