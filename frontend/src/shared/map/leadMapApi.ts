import apiClient from '../../utils/apiClient';
import { useGatewayGet } from '../hooks/useGatewayGet';
import type { GatewayParams } from '../hooks/useGatewayGet';

/**
 * 反響MAP の読み込みと型（v2.2.352 新規。反響MAP の画面・チームサマリーで使う）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ ② の GET `map_points`（backend-express/src/features/map/points.ts）が、条件に合うお客様の座標・エリア別の件数・件数だけを返す。
 *   ⚠️ 絞り込みは ② で行う。画面では絞らない（転送量を減らすため）。
 * ⚠️ 引数：division（order・spec・used）・phase（lead・interview・contract）・basis（register 既定／actual）・from・to（'YYYY-MM'）
 *   と、basis=register なら medium・brand・shop・contractType・incomeFrom・incomeTo、basis=actual なら section・shop。空の値は送らない。
 * ⚠️ 予備（fallback）は反響MAP の画面だけ：② に届かないときは今までの POST `map` を1回だけ読み（事業ごとに覚える）、
 *   filterMapRows で ② と同じ判定をして同じ形にする。⚠️ ② の判定を直したら filterMapRows も直す。
 *
 * @example
 *   const map = useLeadMapPoints({ division: 'order', phase, from, to }, { fallback: true });
 *   <LeadMap data={map.data} loading={map.loading} error={map.error} phase={phase} />
 * ─────────────────────────────────────────────
 */

export type MapPhase = 'lead' | 'interview' | 'contract';
export type MapDivision = 'order' | 'spec' | 'used';
export type MapArea = { name: string; count: number };
/** ⚠️ center：shop を指定し、その店舗に座標があるときだけ（v2.2.353〜。地図をそこから開く）。予備（filterMapRows）には無い */
export type MapPoints = { status: 'ok'; total: number; points: [number, number][]; areas: MapArea[]; center?: [number, number] };

/** フェーズの色（ピン・クラスター・ボタンの丸）。⚠️ v2.2.351 までの地図と同じ（緑・青・赤） */
export const PHASE_COLORS: Record<MapPhase, { fill: string; border: string }> = {
    lead: { fill: '#34a853', border: '#1e8e3e' },
    interview: { fill: '#4285f4', border: '#1a73e8' },
    contract: { fill: '#ea4335', border: '#c5221f' },
};

/** フェーズのアイコン（Font Awesome） */
export const PHASE_ICONS: Record<MapPhase, string> = {
    lead: 'fa-envelope-open-text',
    interview: 'fa-store',
    contract: 'fa-file-signature',
};

export const PHASES: MapPhase[] = ['lead', 'interview', 'contract'];

/** 空の値を除く（⚠️ ② に送る条件・URL の条件に使う） */
export const compactParams = (params: Record<string, string>): GatewayParams =>
    Object.fromEntries(Object.entries(params).filter(([, v]) => v !== ''));

// ---------------------------------------------------------------------------
// 予備（POST map ＋ 画面での判定）。⚠️ features/map/points.ts と同じ判定
// ---------------------------------------------------------------------------

type Row = Record<string, string | null | undefined>;

const isTruthy = (val: string | null | undefined) => {
    if (!val) return false;
    const t = val.trim();
    return t !== '' && t !== '0' && t.toLowerCase() !== 'false' && t !== 'null';
};

const phaseOf = (division: MapDivision, i: Row): MapPhase => {
    if (division === 'order') {
        if (i.status === '契約済み') return 'contract';
        if (isTruthy(i.screening) || isTruthy(i.interview) || isTruthy(i.contract)) return 'interview';
        return 'lead';
    }
    if (division === 'spec') {
        if (i.status === '契約済み' || i.status === '解約') return 'contract';
        if (isTruthy(i.tour) || isTruthy(i.interview) || isTruthy(i.contract)) return 'interview';
        return 'lead';
    }
    if (isTruthy(i.contract) || isTruthy(i.brokerage)) return 'contract';
    if (isTruthy(i.tour) || isTruthy(i.interview) || isTruthy(i.assess)) return 'interview';
    return 'lead';
};

const areaOf = (address: string | null | undefined): string => {
    const s = (address ?? '').replace(/〒\s*[0-9０-９\-ー]*/g, '').trim();
    const joined = s.split(' ').slice(0, 3).join('');
    const idx = joined.search(/[0-9０-９]/);
    return idx === -1 ? joined : joined.substring(0, idx);
};

const incomeMatch = (v: string | null | undefined, from: number, to: number): boolean => {
    if (from <= 0 && to <= 0) return true;
    if (!v) return false;
    const n = Number(v.replace(/万円/g, '').replace(/,/g, '').trim());
    if (Number.isNaN(n)) return false;
    return !(from > 0 && n < from * 100) && !(to > 0 && n > to * 100);
};

const monthOf = (v: string | null | undefined): string => (v ? v.replace(/-/g, '/').slice(0, 7) : '');

/** POST map の行を、map_points（basis=register）と同じ条件で絞って同じ形にする */
export const filterMapRows = (division: MapDivision, rows: Row[], p: GatewayParams): MapPoints => {
    const from = (p.from ?? '').replace('-', '/');
    const to = (p.to ?? '').replace('-', '/');
    const incomeFrom = Number(p.incomeFrom || 0);
    const incomeTo = Number(p.incomeTo || 0);
    const hit = rows.filter((r) => {
        if (!r.lat_lng) return false;
        // ⚠️ 期間を選んだら、反響日が 'YYYY/MM' の形の行だけ（② と同じ）
        const m = monthOf(r.register);
        if ((from || to) && !/^\d{4}\/\d{2}$/.test(m)) return false;
        if (from && m < from) return false;
        if (to && m > to) return false;
        if (p.medium && r.medium !== p.medium) return false;
        if (p.brand && (r.shop ?? '').slice(0, 2) !== p.brand) return false;
        if (p.shop && r.shop !== p.shop) return false;
        if (p.contractType && !(r.current_contract_type ?? '').includes(p.contractType)) return false;
        return incomeMatch(r.income, incomeFrom, incomeTo) && phaseOf(division, r) === p.phase;
    });
    const points: [number, number][] = [];
    const areas = new Map<string, number>();
    for (const r of hit) {
        const [a, b] = (r.lat_lng ?? '').split(',');
        const lat = Number(a);
        const lng = Number(b);
        if (r.lat_lng !== '取得不可' && a !== undefined && b !== undefined && !Number.isNaN(lat) && !Number.isNaN(lng)) points.push([lat, lng]);
        const area = areaOf(r.full_address);
        if (area !== '') areas.set(area, (areas.get(area) ?? 0) + 1);
    }
    return {
        status: 'ok',
        total: hit.length,
        points,
        areas: [...areas].map(([name, count]) => ({ name, count })).sort((x, y) => y.count - x.count),
    };
};

/** POST map の応答（v2.2.351 までの読み込み。shop は中古リノベには無い） */
type MapPost = { customer: Row[]; medium: { medium: string }[]; shop?: { shop: string }[] };

/** 事業ごとの POST map の応答（⚠️ 予備のときだけ。1回だけ読んで覚える。失敗したら忘れる） */
const postCache = new Map<MapDivision, Promise<MapPost>>();
export const loadMapPost = (division: MapDivision): Promise<MapPost> => {
    const cached = postCache.get(division);
    if (cached) return cached;
    const promise = apiClient.post('', { request: 'map', category: division }).then((res) => {
        const d = res?.data as Partial<MapPost> | undefined;
        if (!d || !Array.isArray(d.customer)) throw new Error('invalid map response');
        return { customer: d.customer, medium: d.medium ?? [], shop: d.shop };
    });
    promise.catch(() => postCache.delete(division));
    postCache.set(division, promise);
    return promise;
};

// ---------------------------------------------------------------------------
// 読み込み
// ---------------------------------------------------------------------------

type Options = {
    /** false のあいだは読まない（チームサマリーで、地図が見えるまで） */
    enabled?: boolean;
    /** true なら ② に届かないとき POST map で読む（反響MAP の画面だけ。basis=register のとき） */
    fallback?: boolean;
};

/** map_points を読む。⚠️ params が変わるたびに読み直す（古い応答で上書きしない） */
export const useLeadMapPoints = (params: Record<string, string>, { enabled = true, fallback = false }: Options = {}) => {
    const division = params.division as MapDivision;
    return useGatewayGet<MapPoints>('map_points', compactParams(params), {
        enabled,
        fallback: fallback ? async (p) => filterMapRows(division, (await loadMapPost(division)).customer, p) : undefined,
    });
};
