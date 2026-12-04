import { useMemo, useState } from 'react';

/**
 * 見出しを押して表を並べ替える（v2.2.344 で teamSummary/teamSummaryRules.ts から移した。中身は同じ）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 同じ列をもう一度押すと逆。⚠️ 空（null・undefined）はいつも最後。⚠️ 同じ値は元の並びのまま。
 * ⚠️ pinFirst で先頭の1行（合計など）を動かさない。
 * ⚠️ teamSummaryRules.ts はここを渡し直しているだけ。
 *
 * @example
 *   const { sorted, toggle, mark } = useSortable(rows, { key: 'register', dir: 'desc' });
 *   <th onClick={() => toggle('register')}>総反響{mark('register')}</th>
 * ─────────────────────────────────────────────
 */
export const useSortable = <T extends Record<string, unknown>>(rows: T[], initial: { key: string; dir: 'asc' | 'desc' } | null = null, pinFirst = false) => {
    const [sort, setSort] = useState(initial);
    const sorted = useMemo(() => {
        if (!sort) return rows;
        const [head, body] = pinFirst ? [rows.slice(0, 1), rows.slice(1)] : [[], rows];
        const sign = sort.dir === 'asc' ? 1 : -1;
        const out = body.map((r, i) => ({ r, i })).sort((a, b) => {
            const av = a.r[sort.key];
            const bv = b.r[sort.key];
            if (av === null || av === undefined || bv === null || bv === undefined) return av === bv ? a.i - b.i : av == null ? 1 : -1;
            if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sign || a.i - b.i;
            return String(av).localeCompare(String(bv), 'ja') * sign || a.i - b.i;
        }).map((x) => x.r);
        return [...head, ...out];
    }, [rows, sort, pinFirst]);
    const toggle = (key: string, firstDir: 'asc' | 'desc' = 'desc') =>
        setSort((s) => (s && s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: firstDir }));
    const mark = (key: string): string => (sort?.key === key ? (sort.dir === 'asc' ? '▲' : '▼') : '');
    /** 今の並べ替え（見出しの印を自分で出すとき用） */
    return { sorted, toggle, mark, sort };
};
