import { RefObject, useCallback, useMemo, useRef } from 'react';
import apiClient from '../../utils/apiClient';
import { usePagedList } from '../hooks/usePagedList';
import { DEFAULT_SORT, cardRecordsOf, filterRows, shopOptions, summaryRowsOf, totalLabelOf, totalsOf } from './competitorRules';
import type { BrandKey, Cell, Summary, SummaryRow } from './competitorRules';

/**
 * 競合サマリーの読み込み（v2.2.358 新規。competitor/CompetitorSummary.tsx から切り出した）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ ② の competitor_summary・competitor_cards（GET）を usePagedList で少しずつ読む。
 * ⚠️ ② に届かないときは、今までの POST の competitor（全件）を1回だけ読み、competitorRules.ts の同じ式で画面で数える（予備）。
 *   ⚠️ 予備の全件は useCompetitorFull で1つ作り、表とカードで使い回す。
 * ⚠️ 条件（CompetitorQuery）の from・to は 'YYYY-MM'（反響日の月）。空は絞らない。
 * ⚠️ 使っている画面：競合サマリー・チームサマリーの競合サマリー
 *
 * @example
 *   const full = useCompetitorFull();
 *   const list = useCompetitorSummary(query, tableRef, full);   // rows・total・meta（totals・sections・shops）・loading・error・onScroll
 * ─────────────────────────────────────────────
 */

export type CompetitorQuery = { section: string; shop: string; from: string; to: string; q: string; sort: string; dir: 'asc' | 'desc' };
export type CompetitorTotals = { name: string; cells: Record<BrandKey, Cell> };
export type CardTarget = { maker: string; title: string; brand: BrandKey; type: 'contract' | 'lose' };

/** 予備：今までの POST の competitor（全件） */
export type FullData = { contract: Summary[]; makers: string[]; shops: Summary[]; sections: string[] };
const loadFull = async (): Promise<FullData> => {
    const res = await apiClient.post('', { request: 'competitor' });
    const d = res.data ?? {};
    return {
        contract: (d.contract ?? []) as Summary[],
        makers: ((d.maker ?? []) as { label: string }[]).map(m => String(m.label)),
        shops: (d.shop ?? []) as Summary[],
        sections: ((d.section ?? []) as { division: string; no: unknown; name: string }[])
            .filter(s => s.division === '注文事業')
            .sort((a, b) => Number(a.no) - Number(b.no))
            .map(s => String(s.name)),
    };
};

/** 予備の全件を読む関数（⚠️ 1回だけ読む。失敗したら次に呼んだときに読み直す） */
export const useCompetitorFull = (): (() => Promise<FullData>) => {
    const ref = useRef<Promise<FullData> | null>(null);
    return useCallback(() => {
        if (!ref.current) ref.current = loadFull().catch(e => { ref.current = null; throw e; });
        return ref.current;
    }, []);
};

/** ② に送る条件（⚠️ 空の条件と既定の並びは出さない。画面の URL にも同じキーで出す） */
export const competitorParams = (c: CompetitorQuery): Record<string, string> => {
    const p: Record<string, string> = {};
    (['section', 'shop', 'from', 'to', 'q'] as const).forEach(k => { if (c[k] !== '') p[k] = c[k]; });
    if (c.sort !== DEFAULT_SORT || c.dir !== 'desc') { p.sort = c.sort; p.dir = c.dir; }
    return p;
};

const filterOfParams = (p: Record<string, string>) => ({ section: p.section ?? '', shop: p.shop ?? '', from: p.from ?? '', to: p.to ?? '' });

/** 競合ごとの行（30件ずつ）。meta は totals（総数行）・sections・shops（選択肢） */
export const useCompetitorSummary = (query: CompetitorQuery, scrollRef: RefObject<HTMLElement | null>, full: () => Promise<FullData>) => {
    const params = useMemo(() => competitorParams(query), [query]);
    const fallback = useCallback(async (p: Record<string, string>) => {
        const d = await full();
        const f = filterOfParams(p);
        const rows = filterRows(d.contract, d.shops, f);
        return {
            rows: summaryRowsOf(rows, d.makers, p.q ?? '', p.sort ?? DEFAULT_SORT, p.dir === 'asc' ? 'asc' : 'desc'),
            meta: { totals: { name: totalLabelOf(f), cells: totalsOf(rows) }, sections: d.sections, shops: shopOptions(d.shops).map(s => s.shop) },
        };
    }, [full]);
    const list = usePagedList<SummaryRow>({ request: 'competitor_summary', params, scrollRef, fallback });
    return {
        ...list,
        totals: list.meta.totals as CompetitorTotals | undefined,
        sections: (list.meta.sections ?? []) as string[],
        shops: (list.meta.shops ?? []) as string[],
    };
};

/** 契約・失注のカード（20件ずつ） */
export const useCompetitorCards = (
    target: CardTarget, filter: Pick<CompetitorQuery, 'section' | 'shop' | 'from' | 'to'>, scrollRef: RefObject<HTMLElement | null>, full: () => Promise<FullData>,
) => {
    const { section, shop, from, to } = filter;
    const params = useMemo(() => {
        const p: Record<string, string> = { brand: target.brand, type: target.type };
        if (target.maker) p.maker = target.maker;
        Object.entries({ section, shop, from, to }).forEach(([k, v]) => { if (v) p[k] = v; });
        return p;
    }, [target, section, shop, from, to]);
    const fallback = useCallback(async (p: Record<string, string>) => {
        const d = await full();
        const rows = filterRows(d.contract, d.shops, filterOfParams(p));
        return { rows: cardRecordsOf(rows, p.maker ?? '', p.brand as BrandKey, p.type === 'contract' ? 'contract' : 'lose'), meta: {} };
    }, [full]);
    return usePagedList<Summary>({ request: 'competitor_cards', params, scrollRef, fallback, pageSize: 20 });
};
