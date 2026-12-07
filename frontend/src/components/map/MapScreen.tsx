import React, { useMemo, useState } from 'react';
import ControlCard from '../../shared/ui/ControlCard';
import MonthRangeSelect from '../../shared/ui/MonthRangeSelect';
import DataLoading from '../../shared/ui/DataLoading';
import LeadMap from '../../shared/map/LeadMap';
import MapPhaseToggle from '../../shared/map/MapPhaseToggle';
import { compactParams, loadMapPost, PHASES, useLeadMapPoints } from '../../shared/map/leadMapApi';
import type { MapDivision, MapPhase } from '../../shared/map/leadMapApi';
import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
import { mediumLabel } from '../../shared/format/mediumLabel';
import { monthsBetween } from '../../shared/period/fiscal';
import { useListUrlSync } from '../database/listUrl';
import { useIsSp } from '../../utils/isSp';

/**
 * 反響MAP の画面（v2.2.352。MapOrder・MapKaeru・MapResale の中身を1つにまとめた。事業ごとの違いは props）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ v2.2.351 までは開くたびに事業の全顧客（POST map。数千〜数万件）を受け取り、画面で絞っていた。
 *   ⚠️ v2.2.352 から条件を変えるたびに ② の GET map_points を送り、座標とエリア別の件数だけを受け取る（shared/map/leadMapApi.ts）。
 *   ⚠️ ② に届かないときだけ、今までの POST map を1回読んで画面で絞る（予備。同じ判定）。
 * ⚠️ 開いたときの条件：期間＝今月の5か月前〜今月、フェーズ＝来場（interview）。⚠️ 条件は URL にも出す（キーは ② に送るキーと同じ。既定値と空は出さない）。
 * ⚠️ 地図とエリア別集計は shared/map/LeadMap.tsx（チームサマリーと同じ部品）。
 * ⚠️ 「全反響」は来場にも契約にも進んでいない反響だけ（v2.2.351 までと同じ。2026-12-07 に今のままと決定）。
 * ─────────────────────────────────────────────
 */
type Props = {
    division: MapDivision;
    /** フェーズのボタンの名前 */
    phaseLabels: Record<MapPhase, string>;
    /** 店舗の選択肢（② の店舗の一覧から選ぶ）。⚠️ fixedShops があればそちら */
    shopFilter?: (shop: string) => boolean;
    /** 店舗の選択肢を固定する（中古リノベ） */
    fixedShops?: string[];
    /** ブランドの選択肢（注文だけ。値は店舗名の先頭2文字） */
    brands?: { value: string; label: string }[];
};

/** 選べる期間の最初の月（⚠️ v2.2.351 までと同じ 2025年1月） */
const FIRST_MONTH = '2025-01';

const monthKey = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/** 今月と、今月の5か月前（⚠️ 開いたときの期間。約半年） */
const defaultPeriod = (): { from: string; to: string } => {
    const now = new Date();
    return { from: monthKey(new Date(now.getFullYear(), now.getMonth() - 5, 1)), to: monthKey(now) };
};

type Options = { status: 'ok'; medium: string[]; shop: string[] };

/** URL に出す条件のキー（⚠️ ② に送るキーと同じ） */
const FILTER_KEYS = ['medium', 'brand', 'shop', 'incomeFrom', 'incomeTo', 'contractType'] as const;
type FilterKey = typeof FILTER_KEYS[number];

const MapScreen: React.FC<Props> = ({ division, phaseLabels, shopFilter, fixedShops, brands }) => {
    const isSp = useIsSp();
    const period = useMemo(() => defaultPeriod(), []);
    const months = useMemo(() => monthsBetween(FIRST_MONTH, period.to), [period]);

    // ⚠️ 開いたときの URL の条件（state の初期値にだけ使う）
    const [init] = useState(() => new URLSearchParams(window.location.search));
    const url = (k: string) => init.get(k) ?? '';
    const [from, setFrom] = useState(months.includes(url('from')) ? url('from') : period.from);
    const [to, setTo] = useState(months.includes(url('to')) ? url('to') : period.to);
    const [phase, setPhase] = useState<MapPhase>(PHASES.includes(url('phase') as MapPhase) ? url('phase') as MapPhase : 'interview');
    const [filters, setFilters] = useState<Record<FilterKey, string>>(() =>
        Object.fromEntries(FILTER_KEYS.map((k) => [k, url(k)])) as Record<FilterKey, string>);
    const setFilter = (patch: Partial<Record<FilterKey, string>>) => setFilters((prev) => ({ ...prev, ...patch }));

    const options = useGatewayGet<Options>('map_options', useMemo(() => ({ division }), [division]), {
        fallback: async () => {
            const post = await loadMapPost(division);
            return { status: 'ok', medium: post.medium.map((m) => m.medium), shop: (post.shop ?? []).map((s) => s.shop) };
        },
    });
    const shops = fixedShops ?? (options.data?.shop ?? []).filter((s) => !shopFilter || shopFilter(s));

    // ② に送る条件（⚠️ 開始月が終了月より後になることは MonthRangeSelect が防ぐ）
    const params = useMemo(() => ({ division, phase, from, to, ...filters }), [division, phase, from, to, filters]);
    const map = useLeadMapPoints(params, { fallback: true });

    // URL（⚠️ 既定値と空の条件は出さない。division は画面が決めるので出さない）
    const listParams = useMemo(() => compactParams({
        from: from !== period.from ? from : '',
        to: to !== period.to ? to : '',
        phase: phase !== 'interview' ? phase : '',
        ...filters,
    }), [from, to, phase, filters, period]);
    useListUrlSync(listParams, 1, 20, []);

    const changed = from !== period.from || to !== period.to || FILTER_KEYS.some((k) => filters[k] !== '');

    return (
        <div className="content bg-white rk_wrap dbk_wrap mp_page">
            <style>{MP_CSS}</style>
            <ControlCard extra={(options.loading || map.via === 'fallback') ? (
                <>
                    {options.loading && <DataLoading variant="inline" />}
                    {map.via === 'fallback' && <span className="mp_fallback">予備の読み込みで表示しています</span>}
                </>
            ) : undefined}>
                <MonthRangeSelect months={months} start={from} end={to} onChange={(s, e) => { setFrom(s); setTo(e); }} />
                {!isSp && <>
                    <div className="m-1">
                        <select className="target" aria-label="販促媒体" value={filters.medium} onChange={(e) => setFilter({ medium: e.target.value })}>
                            <option value="">販促媒体を選択</option>
                            {(options.data?.medium ?? []).map((m) => <option key={m} value={m}>{mediumLabel(m)}</option>)}
                        </select>
                    </div>
                    {brands && (
                        <div className="m-1">
                            <select className="target" aria-label="ブランド" value={filters.brand} onChange={(e) => setFilter({ brand: e.target.value, shop: '' })}>
                                <option value="">ブランドを選択</option>
                                {brands.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                            </select>
                        </div>
                    )}
                    <div className="m-1">
                        <select className="target" aria-label="店舗" value={filters.shop} onChange={(e) => setFilter({ shop: e.target.value, brand: '' })}>
                            <option value="">店舗を選択</option>
                            {shops.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                    <div className="m-1">
                        <select className="target" aria-label="年収（下限）" value={filters.incomeFrom} onChange={(e) => setFilter({ incomeFrom: e.target.value })}>
                            <option value="">年収（●●万円～）</option>
                            {Array.from({ length: 20 }, (_, i) => <option key={i} value={String(i + 1)}>{i + 1}00万円～</option>)}
                        </select>
                    </div>
                    <span className="sc_tilde">〜</span>
                    <div className="m-1">
                        <select className="target" aria-label="年収（上限）" value={filters.incomeTo} onChange={(e) => setFilter({ incomeTo: e.target.value })}>
                            <option value="">年収（～●●万円）</option>
                            {Array.from({ length: 30 }, (_, i) => <option key={i} value={String(i + 1)}>～{i + 1}00万円</option>)}
                        </select>
                    </div>
                    <div className="m-1">
                        <select className="target" aria-label="居住形態" value={filters.contractType} onChange={(e) => setFilter({ contractType: e.target.value })}>
                            <option value="">居住形態を選択</option>
                            <option value="持家">持家</option>
                            <option value="賃貸">賃貸</option>
                        </select>
                    </div>
                </>}
                {changed && (
                    <button type="button" className="rk_btn rk_btn_ghost m-1" onClick={() => {
                        setFrom(period.from);
                        setTo(period.to);
                        setFilters(Object.fromEntries(FILTER_KEYS.map((k) => [k, ''])) as Record<FilterKey, string>);
                    }}>条件をクリア</button>
                )}
            </ControlCard>

            <LeadMap data={map.data} loading={map.loading} error={map.error} phase={phase} height={isSp ? 480 : 640}
                toolbar={<MapPhaseToggle value={phase} onChange={setPhase} labels={phaseLabels} />} />
        </div>
    );
};

/** ⚠️ 画面の枠（.content）は高さ 100vh・overflow hidden なので、この画面は自分でスクロールする（マーケティング用と同じ） */
const MP_CSS = `
.mp_page { overflow-y: auto; padding-bottom: 16px; }
.mp_page > * { flex-shrink: 0; }
.mp_fallback { font-size: 11px; color: #92400e; background: #fffbeb; border: 1px solid #fde68a; border-radius: 999px; padding: 2px 8px; }
`;

export default MapScreen;
