/**
 * v2.2.319 システム管理の6画面の、絞り込み・並べ替えの式（⚠️ ② に届かないときの予備で使う）。
 *
 * ⚠️⚠️ ② の backend-express/src/features/headerPages.ts と同じ式にしてある。片方だけ直さない。
 *   ふだんは ② が絞って並べた30件ずつを読む（usePagedList）。② に届かないときだけ、今までの POST で全件を読み、ここで絞って並べる。
 */
type Row = Record<string, unknown>;

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
const field = (r: object, key: string): unknown => (r as Row)[key];

/** 並べ替え（数どうしは数で、それ以外は日本語の文字の順） */
export const compareBy = (key: string, order: 'asc' | 'desc') => (a: object, b: object): number => {
    const dir = order === 'asc' ? 1 : -1;
    const av = field(a, key) ?? '';
    const bv = field(b, key) ?? '';
    if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
    return String(av).localeCompare(String(bv), 'ja') * dir;
};

/** 人事マスタの絞り込み（空は「すべて」） */
export const STAFF_FILTER_KEYS = ['period', 'shop', 'status', 'section', 'position'] as const;

export const filterStaff = <T extends object>(rows: T[], c: Record<string, string>): T[] =>
    rows.filter((r) => STAFF_FILTER_KEYS.every((k) => (c[k] ?? '') === '' || str(field(r, k)) === c[k]));

/** 人事マスタの並び（ID（khg_id）のある人を ID の数の順、無い人はそのあとに元の順） */
export const orderStaff = <T extends object>(rows: T[]): T[] => [
    ...rows.filter((s) => field(s, 'khg_id')).sort((a, b) => Number(field(a, 'khg_id')) - Number(field(b, 'khg_id'))),
    ...rows.filter((s) => !field(s, 'khg_id')),
];

/** ログイン権限の並び（権限の選択肢の順。選択肢に無い権限は最後） */
export const orderAuth = <T extends object>(rows: T[], brands: readonly string[]): T[] => {
    const order = (b: unknown) => (brands.indexOf(str(b)) === -1 ? brands.length : brands.indexOf(str(b)));
    return rows.filter((s) => field(s, 'mail')).sort((a, b) => order(field(a, 'brand')) - order(field(b, 'brand')));
};

/** セキュリティログの「要注意の IP だけ」 */
export const filterFlagged = <T extends object>(rows: T[], flags: Record<string, unknown>, flagged: boolean): T[] =>
    (flagged ? rows.filter((r) => flags[str(field(r, 'ip'))] !== undefined) : rows);

/** ポータル連携ログの状態ごとの数（期間・絞り込みの行すべて） */
export const syncCounts = (rows: object[]): Record<string, number> => {
    const c: Record<string, number> = { success: 0, partial: 0, failure: 0 };
    rows.forEach((r) => { const s = str(field(r, 'status')); c[s] = (c[s] ?? 0) + 1; });
    return c;
};
