/* global google */
import React, { useContext, useEffect, useRef, useState } from 'react';
import { GoogleMap } from '@react-google-maps/api';
import { MarkerClusterer } from '@googlemaps/markerclusterer';
import type { Cluster, Renderer } from '@googlemaps/markerclusterer';
import { GoogleMapContext } from '../../context/GoogleMapContext';
import DataLoading from '../../shared/ui/DataLoading';
import { portalBadgeEl } from '../../shared/estate/PortalBadge';
import { monthDay } from '../../shared/format/jstDate';
import {
    GEO_SOURCE_NOTE, NO_PRICE_COLOR, PRICE_BANDS, SCHOOL_KIND_LABEL, priceColor, siteLabel, spanBandOf,
    type EstateBounds, type EstatePick, type EstatePoint, type EstatePoints, type EstateViewport, type SchoolKind, type SchoolShape,
} from '../../shared/estate/estateTypes';

/**
 * 土地情報の地図（v2.2.365 新規。v2.2.367 で作り替え）。⚠️ 描くだけ。点の読み込み（estate_map_points）は呼ぶ側。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 作り方は shared/map/LeadMap.tsx と同じ（地図は1回だけ作り、点が変わったらクラスターの中身だけ差し替える）。
 * ⚠️ v2.2.367 地図を動かし終わったら（idle）中心と zoom を onViewport で知らせる。呼ぶ側はそれを ② に送り、中心の周りの点だけを読む。
 *   ⚠️ 中心は読む幅の 1/4 刻み、zoom は幅の境目に丸める（estateTypes.ts の spanBandOf）。少し動かしただけでは読み直さない。
 * ⚠️ ピンは価格を書いた吹き出し。色は価格帯（PRICE_BANDS）、左の丸はポータル（PortalBadge）。
 *   位置が住所からの推定（町の中心）のピンは点線の枠で薄く出す。選んだ物件は黒い枠。
 * ⚠️ fitBounds を渡すと、その範囲に地図を合わせて onFitted を呼ぶ（条件を変えたとき。呼ぶ側が決める）。
 * ⚠️ ピンを押すと小窓（物件名・価格・坪数・所在地・サイトで開く・選ぶ・履歴）。⚠️ 文字は textContent で入れる（物件名に記号が入っても崩れない）。
 * ⚠️ v2.2.374 schoolShapes（選んだ学校区の範囲）を多角形で描く（小学校区は青・中学校区は紫）。小窓に学校区を出す。
 * ⚠️ 見た目の接頭辞は emp_。
 * ─────────────────────────────────────────────
 */
const CSS = `
.emp_card { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; }
.emp_head { display: flex; align-items: center; gap: 8px 14px; flex-wrap: wrap; font-size: 12px; color: #4b5563; margin-bottom: 8px; }
.emp_legend { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.emp_swatch { width: 12px; height: 12px; border-radius: 3px; display: inline-block; }
.emp_swatch.is_address { background: #fff !important; border: 1.5px dashed #6b7280; }
.emp_btn { border: 1px solid #d1d5db; background: #fff; color: #374151; border-radius: 6px; padding: 2px 10px; font-size: 12px; cursor: pointer; }
.emp_btn:hover { border-color: #93c5fd; }
.emp_warn { color: #b45309; }
.emp_canvas { position: relative; }
.emp_canvas.is_loading { opacity: .7; }
.emp_busy { position: absolute; top: 8px; left: 50%; transform: translateX(-50%); background: #fff; border-radius: 6px; padding: 2px 10px; box-shadow: 0 1px 4px rgba(0,0,0,.15); }
.emp_pin { position: relative; display: inline-flex; align-items: center; gap: 3px; padding: 2px 6px 2px 2px; border-radius: 999px; color: #fff;
    font: 700 11px/1.2 Arial, sans-serif; white-space: nowrap; box-shadow: 0 1px 3px rgba(0,0,0,.35); border: 2px solid #fff; cursor: pointer; }
.emp_pin::after { content: ''; position: absolute; left: 50%; bottom: -9px; transform: translateX(-50%); border: 5px solid transparent; border-top-color: var(--emp-color); }
.emp_pin.is_address { opacity: .8; border-style: dashed; }
.emp_pin.is_picked { border-color: #111827; box-shadow: 0 0 0 2px #fff, 0 1px 4px rgba(0,0,0,.5); }
.emp_info { font-size: 12px; line-height: 1.6; max-width: 280px; }
.emp_info_title { font-weight: 700; font-size: 13px; display: flex; gap: 6px; align-items: flex-start; }
.emp_info_sub { color: #6b7280; }
.emp_info_actions { margin-top: 4px; }
.emp_swatch.is_school { background: transparent !important; border: 2px solid var(--emp-color); }
.emp_info_actions a, .emp_info_actions button { color: #1d4ed8; background: none; border: none; padding: 0; margin-right: 12px; font: inherit; cursor: pointer; text-decoration: underline; }
`;

const INITIAL_CENTER: google.maps.LatLngLiteral = { lat: 31.5966, lng: 130.5571 };
const INITIAL_ZOOM = 11;
/** 条件に合わせて動かすとき、これより寄らない（1件だけのときに寄りすぎない） */
const FIT_MAX_ZOOM = 16;
const MAP_ID = '4b6e2e3028fa3ddba1806a73';
const CLUSTER_COLOR = '#334155';
/** v2.2.374 学校区の範囲の色 */
const SCHOOL_COLOR: Record<SchoolKind, string> = { elementary: '#2563eb', junior: '#9333ea' };
/** 「見えている物件を選ぶ」で一度に選ぶ数 */
export const PICK_VISIBLE_MAX = 30;

/** ピンの価格（1820 → 1,820万／12000 → 1.2億） */
const shortPrice = (v: number | null): string =>
    v === null ? '価格?' : v >= 10000 ? `${(Math.round(v / 1000) / 10).toLocaleString()}億` : `${v.toLocaleString()}万`;

/** 中心と zoom を ② に送る形に丸める */
const toViewport = (map: google.maps.Map): EstateViewport | null => {
    const c = map.getCenter();
    const z = map.getZoom();
    if (!c || z === undefined) return null;
    const [band, span] = spanBandOf(z);
    const step = span / 4;
    const round = (v: number) => (Math.round(v / step) * step).toFixed(5);
    return { lat: round(c.lat()), lng: round(c.lng()), zoom: String(band) };
};

const NO_SHAPES: SchoolShape[] = [];

const toPick = (p: EstatePoint): EstatePick => ({ id: p.id, site: p.site, url: p.url, title: p.title });

type Props = {
    data: EstatePoints | null;
    loading: boolean;
    error: string;
    onHistory: (id: number) => void;
    onViewport: (v: EstateViewport) => void;
    /** 地図を合わせる範囲（合わせ終わったら onFitted） */
    fitBounds: EstateBounds | null;
    onFitted: () => void;
    picked: ReadonlySet<number>;
    onTogglePick: (p: EstatePick) => void;
    onPickMany: (ps: EstatePick[]) => void;
    /** v2.2.374 選んだ学校区の範囲（描くだけ。地図は動かさない） */
    schoolShapes?: SchoolShape[];
    /** はじめの中心（⚠️ 一覧から戻ったときに、前に見ていた場所から始める） */
    initialView?: EstateViewport | null;
    height?: number;
};

const EstateMap: React.FC<Props> = ({
    data, loading, error, onHistory, onViewport, fitBounds, onFitted, picked, onTogglePick, onPickMany, schoolShapes = NO_SHAPES, initialView = null, height = 620,
}) => {
    const { isLoaded } = useContext(GoogleMapContext);
    const mapRef = useRef<google.maps.Map | null>(null);
    const clustererRef = useRef<MarkerClusterer | null>(null);
    const infoRef = useRef<google.maps.InfoWindow | null>(null);
    const pinsRef = useRef<Map<number, HTMLElement>>(new Map());
    // ⚠️ 小窓・待ち受けから呼ぶものは最新を ref で持つ（点を描き直さずに今の値で動く）
    const latest = useRef({ onHistory, onViewport, onTogglePick, picked });
    latest.current = { onHistory, onViewport, onTogglePick, picked };
    const [ready, setReady] = useState(false);

    // 点を描く
    useEffect(() => {
        const map = mapRef.current;
        if (!ready || !data || !map) return undefined;
        let cancelled = false;
        (async () => {
            const { AdvancedMarkerElement } = await google.maps.importLibrary('marker') as google.maps.MarkerLibrary;
            if (cancelled) return;
            if (!infoRef.current) infoRef.current = new google.maps.InfoWindow();
            const info = infoRef.current;
            const pins = new Map<number, HTMLElement>();
            const markers = data.points.map((p) => {
                const pin = document.createElement('div');
                pin.className = `emp_pin${p.geoSource === 'address' ? ' is_address' : ''}${latest.current.picked.has(p.id) ? ' is_picked' : ''}`;
                pin.style.background = priceColor(p.priceMin);
                pin.style.setProperty('--emp-color', priceColor(p.priceMin));
                const price = document.createElement('span');
                price.textContent = shortPrice(p.priceMin);
                pin.append(portalBadgeEl(p.site, 15), price);
                pins.set(p.id, pin);
                const marker = new AdvancedMarkerElement({ position: { lat: p.lat, lng: p.lng }, content: pin, title: p.title });
                marker.addListener('click', () => {
                    const box = document.createElement('div');
                    box.className = 'emp_info';
                    const title = document.createElement('div');
                    title.className = 'emp_info_title';
                    const name = document.createElement('span');
                    name.textContent = p.title || '（物件名なし）';
                    title.append(portalBadgeEl(p.site, 18), name);
                    box.appendChild(title);
                    const line = (cls: string, text: string) => {
                        const d = document.createElement('div');
                        d.className = cls;
                        d.textContent = text;
                        box.appendChild(d);
                    };
                    line('', `${p.priceText}${p.tsubo !== null ? `・${p.tsubo}坪` : ''}`);
                    line('emp_info_sub', `${p.address}（${siteLabel(p.site)}）`);
                    if (p.elementarySchool !== '' || p.juniorHighSchool !== '') {
                        line('', `小 ${p.elementarySchool || '-'}・中 ${p.juniorHighSchool || '-'}${p.schoolNearBoundary ? '（要確認）' : ''}`);
                    }
                    if (GEO_SOURCE_NOTE[p.geoSource]) line('emp_info_sub', GEO_SOURCE_NOTE[p.geoSource]);
                    // v2.2.376 最後に一覧で確かめた日
                    line('emp_info_sub', `確認 ${monthDay(p.lastSeenAt)}`);
                    const actions = document.createElement('div');
                    actions.className = 'emp_info_actions';
                    const link = document.createElement('a');
                    link.href = p.url;
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    link.textContent = `${siteLabel(p.site)}で開く`;
                    const pick = document.createElement('button');
                    pick.type = 'button';
                    const pickLabel = () => { pick.textContent = latest.current.picked.has(p.id) ? '選択を外す' : '選ぶ'; };
                    pickLabel();
                    pick.addEventListener('click', () => {
                        latest.current.onTogglePick(toPick(p));
                        // ⚠️ 選んだ結果はまだ props に来ていないので、押した向きで文字を変える
                        pick.textContent = pick.textContent === '選ぶ' ? '選択を外す' : '選ぶ';
                    });
                    const history = document.createElement('button');
                    history.type = 'button';
                    history.textContent = '履歴';
                    history.addEventListener('click', () => latest.current.onHistory(p.id));
                    actions.append(link, pick, history);
                    box.appendChild(actions);
                    info.setContent(box);
                    info.open({ map, anchor: marker });
                });
                return marker;
            });
            pinsRef.current = pins;
            if (clustererRef.current) {
                clustererRef.current.clearMarkers(true);
                clustererRef.current.addMarkers(markers);
                return;
            }
            const renderer: Renderer = {
                render: ({ count, position }: Cluster) => {
                    const div = document.createElement('div');
                    div.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">
                        <circle cx="20" cy="20" r="18" fill="${CLUSTER_COLOR}" fill-opacity="0.9" stroke="white" stroke-width="2"/>
                        <text x="50%" y="50%" text-anchor="middle" fill="white" font-size="12" font-family="Arial" dy=".3em">${count}</text>
                    </svg>`;
                    return new AdvancedMarkerElement({ position, content: div.firstElementChild as HTMLElement, zIndex: Number(google.maps.Marker.MAX_ZINDEX) + count });
                },
            };
            clustererRef.current = new MarkerClusterer({ map, markers, renderer });
        })().catch((e) => console.error('土地情報の地図のピンを描けませんでした:', e));
        return () => { cancelled = true; };
    }, [ready, data]);

    // v2.2.374 学校区の範囲を描く（⚠️ 変わったら前の多角形を消して描き直す）
    useEffect(() => {
        const map = mapRef.current;
        if (!ready || !map) return undefined;
        const polygons = schoolShapes.map((s) => new google.maps.Polygon({
            map,
            // ⚠️ 飛び地（多角形が複数）も外周と穴も、輪を全部 paths に並べる
            paths: s.polygons.flat().map((ring) => {
                const path: google.maps.LatLngLiteral[] = [];
                for (let i = 0; i + 1 < ring.length; i += 2) path.push({ lat: ring[i + 1], lng: ring[i] });
                return path;
            }),
            strokeColor: SCHOOL_COLOR[s.kind],
            strokeWeight: 2,
            fillColor: SCHOOL_COLOR[s.kind],
            fillOpacity: 0.06,
            clickable: false,
        }));
        return () => polygons.forEach((p) => p.setMap(null));
    }, [ready, schoolShapes]);

    // 選んだ物件の枠（⚠️ ピンは描き直さず、印だけ付け替える）
    useEffect(() => {
        pinsRef.current.forEach((pin, id) => pin.classList.toggle('is_picked', picked.has(id)));
    }, [picked, data]);

    const fitTo = (b: EstateBounds) => {
        const map = mapRef.current;
        if (!map) return;
        if (b.latMin === b.latMax && b.lngMin === b.lngMax) {
            map.setCenter({ lat: b.latMin, lng: b.lngMin });
            map.setZoom(FIT_MAX_ZOOM);
            return;
        }
        map.fitBounds(new google.maps.LatLngBounds({ lat: b.latMin, lng: b.lngMin }, { lat: b.latMax, lng: b.lngMax }), 40);
        google.maps.event.addListenerOnce(map, 'idle', () => {
            if ((map.getZoom() ?? 0) > FIT_MAX_ZOOM) map.setZoom(FIT_MAX_ZOOM);
        });
    };

    // 呼ぶ側が決めた範囲に合わせる（条件を変えたとき）
    useEffect(() => {
        if (!ready || !fitBounds) return;
        fitTo(fitBounds);
        onFitted();
    }, [ready, fitBounds, onFitted]);

    useEffect(() => () => { clustererRef.current?.setMap(null); clustererRef.current = null; infoRef.current?.close(); }, []);

    /** 今の地図に見えている物件（まだ選んでいないもの）を選ぶ */
    const pickVisible = () => {
        const b = mapRef.current?.getBounds();
        if (!b || !data) return;
        onPickMany(data.points.filter((p) => !picked.has(p.id) && b.contains({ lat: p.lat, lng: p.lng })).slice(0, PICK_VISIBLE_MAX).map(toPick));
    };

    const noPosition = data ? data.total - data.located : 0;
    return (
        <div className="emp_card">
            <style>{CSS}</style>
            <div className="emp_head">
                {data && (
                    <span>
                        <b>{data.located.toLocaleString()}</b> 件が地図にあります（この辺りに {data.points.length.toLocaleString()} 件）
                        {noPosition > 0 && `。位置の分からない ${noPosition.toLocaleString()} 件は地図に出ません`}
                    </span>
                )}
                {PRICE_BANDS.map((b) => (
                    <span key={b.label} className="emp_legend"><span className="emp_swatch" style={{ background: b.color }} />{b.label}</span>
                ))}
                <span className="emp_legend"><span className="emp_swatch" style={{ background: NO_PRICE_COLOR }} />価格不明</span>
                <span className="emp_legend"><span className="emp_swatch is_address" />点線は町の中心（住所から推定）</span>
                {schoolShapes.map((s) => (
                    <span key={`${s.kind}${s.key}`} className="emp_legend" title={s.caution || undefined}>
                        <span className="emp_swatch is_school" style={{ ['--emp-color' as string]: SCHOOL_COLOR[s.kind] }} />
                        {SCHOOL_KIND_LABEL[s.kind]}：{s.name}{s.caution ? '（目安）' : ''}
                    </span>
                ))}
                <button type="button" className="emp_btn" disabled={!data?.bounds} onClick={() => data?.bounds && fitTo(data.bounds)}>条件に合う物件の範囲へ</button>
                <button type="button" className="emp_btn" disabled={!data || data.points.length === 0} onClick={pickVisible}
                    title={`いま地図に見えている物件を、まとめて開くために選びます（一度に ${PICK_VISIBLE_MAX} 件まで）`}>見えている物件を選ぶ</button>
                {data?.truncated && <span className="emp_warn">⚠️ この辺りは新しい順に {data.points.length.toLocaleString()} 件まで出しています。拡大するか絞り込んでください</span>}
            </div>
            {error !== '' && <div className="text-danger small" role="alert">地図の点を読み込めません。（{error}）</div>}
            {!isLoaded
                ? <DataLoading variant="block" label="地図を準備中…" />
                : (
                    <div className={`emp_canvas${loading ? ' is_loading' : ''}`}>
                        <GoogleMap
                            mapContainerStyle={{ width: '100%', height: `${height}px` }}
                            onLoad={(map) => {
                                mapRef.current = map;
                                map.setCenter(initialView ? { lat: Number(initialView.lat), lng: Number(initialView.lng) } : INITIAL_CENTER);
                                map.setZoom(initialView ? Number(initialView.zoom) : INITIAL_ZOOM);
                                map.addListener('idle', () => {
                                    const v = toViewport(map);
                                    if (v) latest.current.onViewport(v);
                                });
                                setReady(true);
                            }}
                            options={{ gestureHandling: 'greedy', scrollwheel: true, mapId: MAP_ID, disableDefaultUI: false }}
                        />
                        {loading && <div className="emp_busy"><DataLoading variant="inline" /></div>}
                    </div>
                )}
        </div>
    );
};

export default EstateMap;
