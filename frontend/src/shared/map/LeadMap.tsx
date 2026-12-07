/* global google */
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { GoogleMap } from '@react-google-maps/api';
import { MarkerClusterer } from '@googlemaps/markerclusterer';
import type { Cluster, Renderer } from '@googlemaps/markerclusterer';
import { GoogleMapContext } from '../../context/GoogleMapContext';
import DataLoading from '../ui/DataLoading';
import { useOnceStyle } from '../ui/useOnceStyle';
import { PHASE_COLORS } from './leadMapApi';
import type { MapPhase, MapPoints } from './leadMapApi';
import { LEAD_MAP_CSS } from './leadMapStyle';

/**
 * 反響MAP の地図とエリア別集計（v2.2.352 新規。map/Map{Order,Kaeru,Resale}.tsx・teamSummary/TeamSummary.tsx）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 描くだけ。絞り込み・読み込みは呼ぶ側（useLeadMapPoints。shared/map/leadMapApi.ts）。操作（期間・フェーズなど）も呼ぶ側の state。
 * ⚠️ 地図は1回だけ作り、点が変わったらクラスターの中身だけを差し替える（地図・クラスターを作り直さない）。
 *   ⚠️ ピンは Google の PinElement ではなく軽い丸（lm_dot）を写して使う（数千個でも速い）。色はフェーズの色（PHASE_COLORS）。
 * ⚠️ 読み込み中は前の点を薄く残し、上に「データ取得中」を出す（地図が真っ白にならない）。
 * ⚠️ toolbar：地図の枠の見出しの右に置くもの（MapPhaseToggle など）。
 * ⚠️ 座標の無いお客様は地図に出ない（件数とエリア別集計には入る。v2.2.351 までと同じ）。
 * ⚠️ 応答に center（選んでいる店舗の位置。shop_list.lat・lng）があれば、地図をそこへ移して寄せる（v2.2.353〜）。無ければ九州の位置。
 *
 * @example
 *   <LeadMap data={map.data} loading={map.loading} error={map.error} phase={phase}
 *     toolbar={<MapPhaseToggle value={phase} onChange={setPhase} labels={LABELS} />} />
 * ─────────────────────────────────────────────
 */
type Props = {
    data: MapPoints | null;
    loading: boolean;
    error?: string;
    phase: MapPhase;
    toolbar?: React.ReactNode;
    /** 地図の高さ（px） */
    height?: number;
};

const INITIAL_CENTER: google.maps.LatLngLiteral = { lat: 31.584172816548488, lng: 130.7938207962173 };
/** 店舗の位置へ移したときの拡大（⚠️ 初めは九州が見える 10） */
const SHOP_ZOOM = 12;
const MAP_ID = '4b6e2e3028fa3ddba1806a73';
const AREA_PAGE = 20;

const LeadMap: React.FC<Props> = ({ data, loading, error, phase, toolbar, height = 640 }) => {
    useOnceStyle('lead-map', LEAD_MAP_CSS);
    const { isLoaded } = useContext(GoogleMapContext);
    const mapRef = useRef<google.maps.Map | null>(null);
    const clustererRef = useRef<MarkerClusterer | null>(null);
    // ⚠️ クラスターの色は描くときに読む（フェーズを変えてもクラスターを作り直さない）
    const colorRef = useRef(PHASE_COLORS[phase]);
    colorRef.current = PHASE_COLORS[phase];
    const [ready, setReady] = useState(false);
    const [page, setPage] = useState(0);

    useEffect(() => { setPage(0); }, [data]);

    // 点を描く（⚠️ data が変わったときだけ）
    useEffect(() => {
        const map = mapRef.current;
        if (!ready || !data || !map) return undefined;
        let cancelled = false;
        (async () => {
            const { AdvancedMarkerElement } = await google.maps.importLibrary('marker') as google.maps.MarkerLibrary;
            if (cancelled) return;
            const dot = document.createElement('div');
            dot.className = 'lm_dot';
            dot.style.background = colorRef.current.fill;
            const markers = data.points.map(([lat, lng]) =>
                new AdvancedMarkerElement({ position: { lat, lng }, content: dot.cloneNode() as HTMLElement }));
            if (clustererRef.current) {
                clustererRef.current.clearMarkers(true);
                clustererRef.current.addMarkers(markers);
                return;
            }
            const renderer: Renderer = {
                render: ({ count, position }: Cluster) => {
                    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">
                        <circle cx="20" cy="20" r="18" fill="${colorRef.current.fill}" stroke="white" stroke-width="2"/>
                        <text x="50%" y="50%" text-anchor="middle" fill="white" font-size="12" font-family="Arial" dy=".3em">${count}</text>
                    </svg>`;
                    const div = document.createElement('div');
                    div.innerHTML = svg;
                    return new AdvancedMarkerElement({
                        position,
                        content: div.firstElementChild as HTMLElement,
                        zIndex: Number(google.maps.Marker.MAX_ZINDEX) + count,
                    });
                },
            };
            clustererRef.current = new MarkerClusterer({ map, markers, renderer });
        })().catch((e) => console.error('反響MAP のピンを描けませんでした:', e));
        return () => { cancelled = true; };
    }, [ready, data]);

    // 店舗の位置へ移す（v2.2.353〜）。⚠️ 店舗が変わったときだけ（フェーズ・期間を変えても、利用者が動かした位置のまま）。
    //   ⚠️ 店舗を外したとき（center 無し）は動かさない。覚えた位置は消す（同じ店舗を選び直したらまた移る）
    const centerKey = data?.center ? data.center.join(',') : '';
    const movedTo = useRef('');
    useEffect(() => {
        const map = mapRef.current;
        if (data && !data.center) movedTo.current = '';
        if (!ready || !map || !data?.center || movedTo.current === centerKey) return;
        movedTo.current = centerKey;
        map.setCenter({ lat: data.center[0], lng: data.center[1] });
        map.setZoom(SHOP_ZOOM);
    }, [ready, centerKey, data]);

    // ⚠️ 画面を離れたらクラスターを外す
    useEffect(() => () => { clustererRef.current?.setMap(null); clustererRef.current = null; }, []);

    const areas = useMemo(() => data?.areas ?? [], [data]);
    const max = areas.length > 0 ? areas[0].count : 0;
    const pages = Math.max(1, Math.ceil(areas.length / AREA_PAGE));
    const shown = areas.slice(page * AREA_PAGE, (page + 1) * AREA_PAGE);
    const hidden = data ? data.total - data.points.length : 0;
    const color = PHASE_COLORS[phase].fill;

    return (
        <div className="lm_wrap">
            <div className="lm_card">
                <div className="lm_head">
                    {toolbar}
                    {data && (
                        <span className="lm_count"><b>{data.total.toLocaleString()}</b> 件
                            {hidden > 0 && <span className="lm_note">（住所の位置が分からない {hidden.toLocaleString()} 件は地図に出ません）</span>}
                        </span>
                    )}
                </div>
                {error && <div className="lm_error" role="alert">{error}</div>}
                {!isLoaded
                    ? <DataLoading variant="block" label="地図を準備中…" />
                    : (
                        <div className={`lm_canvas${loading ? ' is_loading' : ''}`}>
                            <GoogleMap
                                mapContainerStyle={{ width: '100%', height: `${height}px` }}
                                onLoad={(map) => {
                                    mapRef.current = map;
                                    map.setCenter(INITIAL_CENTER);
                                    map.setZoom(10);
                                    setReady(true);
                                }}
                                options={{ gestureHandling: 'greedy', scrollwheel: true, mapId: MAP_ID, disableDefaultUI: false }}
                            />
                            {loading && <div className="lm_busy"><DataLoading variant="inline" /></div>}
                        </div>
                    )}
            </div>

            <div className="lm_card lm_area" style={{ maxHeight: `${height + 60}px` }}>
                <div className="lm_head"><span className="lm_title">エリア別集計</span>{data && <span className="lm_note">{areas.length} エリア</span>}</div>
                <div className="lm_table_wrap">
                    <table className="lm_table">
                        <thead><tr><th>エリア</th><th>件数</th></tr></thead>
                        <tbody>
                            {loading && !data && <DataLoading variant="row" colSpan={2} />}
                            {shown.map((a) => (
                                <tr key={a.name}>
                                    <td title={a.name}>{a.name}</td>
                                    <td>
                                        <span className="lm_bar" style={{ width: `${max > 0 ? Math.max(2, Math.round((a.count / max) * 60)) : 0}px`, background: color }} />
                                        {a.count.toLocaleString()}
                                    </td>
                                </tr>
                            ))}
                            {data && areas.length === 0 && <tr><td colSpan={2} className="lm_empty">該当するお客様がいません</td></tr>}
                        </tbody>
                    </table>
                </div>
                {areas.length > AREA_PAGE && (
                    <div className="lm_pager">
                        <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>前へ</button>
                        <span>{page * AREA_PAGE + 1}–{Math.min((page + 1) * AREA_PAGE, areas.length)} / {areas.length}</span>
                        <button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>次へ</button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LeadMap;
