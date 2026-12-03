import apiClient from '../../utils/apiClient';

/**
 * ISカレンダーの週の計算と、予備の読み込み（v2.2.336）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ ふだんは ② の GET `inside_week`（backend-express/src/features/inside.ts の runInsideWeek）でその週の架電だけを読む。
 * ⚠️ ② に届かないときは、今までの POST `inside:list`（対象店舗の架電シート全部）を1回だけ読み、ここで週に絞る（loadWeekByPost）。
 *   ⚠️⚠️ 週の取り出し方（flattenWeek）は ② の weekLogsOf と同じにすること。⚠️ どちらの経路でも同じ件数・並びになる（テストで確かめる）。
 * ─────────────────────────────────────────────
 */

/** 画面に出す架電1件 */
export type InsideLog = { logId: string; name: string; shop: string; day: string; time: string; action: string; note: string; staff: string };
export type InsideWeekData = { status: 'ok'; week: string; days: string[]; logs: InsideLog[]; staff: string[] };

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** YYYY-MM-DD（その端末の日付で） */
export const formatDate = (date: Date): string => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

/** 'YYYY-MM-DD' → Date（読めなければ null） */
export const parseDate = (value: string | null): Date | null => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
    if (!m) return null;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return formatDate(d) === value ? d : null;
};

/** その日を含む週の月曜〜日曜（月曜始まり） */
export const getWeekDays = (date: Date): Date[] => {
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const dow = start.getDay();
    start.setDate(start.getDate() - (dow === 0 ? 6 : dow - 1));
    return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
};

/** 架電シートの行 → その週の架電（⚠️ ② の weekLogsOf と同じ。時刻の昇順） */
export const flattenWeek = (rows: Record<string, unknown>[], days: string[]): InsideLog[] => {
    const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
    const inWeek = new Set(days);
    const logs: InsideLog[] = [];
    for (const row of rows) {
        let parsed: unknown;
        try { parsed = JSON.parse(str(row.call_log)); } catch { continue; }
        if (!Array.isArray(parsed)) continue;
        parsed.forEach((log: Record<string, unknown>, i) => {
            const day = str(log?.day);
            if (!inWeek.has(day)) return;
            logs.push({
                logId: `${str(row.no)}-${i}`, name: str(row.name), shop: str(row.shop),
                day, time: str(log.time), action: str(log.action), note: str(log.note), staff: str(log.staff),
            });
        });
    }
    return logs.sort((a, b) => a.time.localeCompare(b.time));
};

/** 予備の POST の結果（⚠️ 開いているあいだは1回だけ読む。週を変えても読み直さない） */
let postCache: Promise<{ call: Record<string, unknown>[]; staff: string[] }> | null = null;

/** 予備：今までの POST `inside:list` を読んで、その週に絞る */
export const loadWeekByPost = async (week: string): Promise<InsideWeekData> => {
    if (postCache === null) {
        postCache = apiClient.post('', { request: 'inside', roll: 'list' }).then((res) => ({
            call: (res.data?.call ?? []) as Record<string, unknown>[],
            staff: ((res.data?.staff ?? []) as { name?: string }[]).map((s) => String(s.name ?? '')),
        }));
        postCache.catch(() => { postCache = null; });
    }
    const { call, staff } = await postCache;
    const days = getWeekDays(parseDate(week) ?? new Date()).map(formatDate);
    return { status: 'ok', week: days[0], days, logs: flattenWeek(call, days), staff };
};
