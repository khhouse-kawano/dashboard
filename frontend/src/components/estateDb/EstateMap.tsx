/* global google */
import React, { useContext, useEffect, useRef, useState } from 'react';
import { GoogleMap } from '@react-google-maps/api';
import { MarkerClusterer } from '@googlemaps/markerclusterer';
import type { Cluster, Renderer } from '@googlemaps/markerclusterer';
import { GoogleMapContext } from '../../context/GoogleMapContext';
import DataLoading from '../../shared/ui/DataLoading';
import { siteLabel, type EstatePoints } from './estateDbTypes';

/**
 * 土地情報DB の地図（v2.2.365）。⚠️ 描くだけ。点の読み込み（estate_map_points）は呼ぶ側。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 作り方は shared/map/LeadMap.tsx と同じ（地図は1回だけ作り、点が変わったらクラスターの中身だけ差し替える。軽い丸のピン）。
 * ⚠️ ピンの見た目：サイトの経緯度（geo_source = site）は塗りつぶし、住所から推定（address。町の中心）は白抜き。
 * ⚠️ ピンを押すと小窓（物件名・価格・坪数・所在地・サイトで開く・履歴）。⚠️ 文字は textContent で入れる（物件名に記号が入っても崩れない）。
 * ⚠️ 見た目の接頭辞は emp_。
 * ─────────────────────────────────────────────
 */
const CSS = `
.emp_card { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; }
.emp_head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 12px; color: #4b5563; margin-bottom: 8px; }
.emp_legend { display: inline-flex; align-items: center; gap: 4px; }
.emp_dot { width: 12px; height: 12px; border-radius: 50%; border: 2px solid #c2410c; background: #c2410c; box-sizing: border-box; }
.emp_dot.is_address { background: #fff; }
.emp_canvas { position: relative; }
.emp_canvas.is_loading { opacity: .6; }
.emp_busy { position: absolute; top: 8px; left: 50%; transform: translateX(-50%); background: #fff; border-radius: 6px; padding: 2px 10px; box-shadow: 0 1px 4px rgba(0,0,0,.15); }
.emp_info { font-size: 12px; line-height: 1.6; max-width: 260px; }
.emp_info_title { font-weight: 700; font-size: 13px; }
.emp_info_sub { color: #6b7280; }
.emp_info a, .emp_info button { color: #1d4ed8; background: none; border: none; padding: 0; margin-right: 10px; font: inherit; cursor: pointer; text-decoration: underline; }
`;

const INITIAL_CENTER: google.maps.LatLngLiteral = { lat: 31.5966, lng: 130.5571 };
const MAP_ID = '4b6e2e3028fa3ddba1806a73';
const COLOR = '#c2410c';

type Props = {
    data: EstatePoints | null;
    loading: boolean;
    error: string;
    onHistory: (id: number) => void;
    height?: number;
};

const EstateMap: React.FC<Props> = ({ data, loading, error, onHistory, height = 620 }) => {
    const { isLoaded } = useContext(GoogleMapContext);
    const mapRef = useRef<google.maps.Map | null>(null);
    const clustererRef = useRef<MarkerClusterer | null>(null);
    const infoRef = useRef<google.maps.InfoWindow | null>(null);
    const historyRef = useRef(onHistory);
    historyRef.current = onHistory;
    const [ready, setReady] = useState(false);

    useEffect(() => {
        const map = mapRef.current;
        if (!ready || !data || !map) return undefined;
        let cancelled = false;
        (async () => {
            const { AdvancedMarkerElement } = await google.maps.importLibrary('marker') as google.maps.MarkerLibrary;
            if (cancelled) return;
            if (!infoRef.current) infoRef.current = new google.maps.InfoWindow();
            const info = infoRef.current;
            const markers = data.points.map((p) => {
                const dot = document.createElement('div');
                dot.className = `emp_dot${p.geoSource === 'address' ? ' is_address' : ''}`;
                const marker = new AdvancedMarkerElement({ position: { lat: p.lat, lng: p.lng }, content: dot, title: p.title });
                marker.addListener('click', () => {
                    const box = document.createElement('div');
                    box.className = 'emp_info';
                    const line = (cls: string, text: string) => {
                        const d = document.createElement('div');
                        d.className = cls;
                        d.textContent = text;
                        box.appendChild(d);
                    };
                    line('emp_info_title', p.title || '（物件名なし）');
                    line('', `${p.priceText}${p.tsubo !== null ? `・${p.tsubo}坪` : ''}`);
                    line('emp_info_sub', `${p.address}（${siteLabel(p.site)}）`);
                    if (p.geoSource === 'address') line('emp_info_sub', '位置は町の中心（住所から推定）');
                    const actions = document.createElement('div');
                    const link = document.createElement('a');
                    link.href = p.url;
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    link.textContent = `${siteLabel(p.site)}で開く`;
                    const history = document.createElement('button');
                    history.type = 'button';
                    history.textContent = '履歴';
                    history.addEventListener('click', () => historyRef.current(p.id));
                    actions.append(link, history);
                    box.appendChild(actions);
                    info.setContent(box);
                    info.open({ map, anchor: marker });
                });
                return marker;
            });
            if (clustererRef.current) {
                clustererRef.current.clearMarkers(true);
                clustererRef.current.addMarkers(markers);
                return;
            }
            const renderer: Renderer = {
                render: ({ count, position }: Cluster) => {
                    const div = document.createElement('div');
                    div.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">
                        <circle cx="20" cy="20" r="18" fill="${COLOR}" stroke="white" stroke-width="2"/>
                        <text x="50%" y="50%" text-anchor="middle" fill="white" font-size="12" font-family="Arial" dy=".3em">${count}</text>
                    </svg>`;
                    return new AdvancedMarkerElement({ position, content: div.firstElementChild as HTMLElement, zIndex: Number(google.maps.Marker.MAX_ZINDEX) + count });
                },
            };
            clustererRef.current = new MarkerClusterer({ map, markers, renderer });
        })().catch((e) => console.error('土地情報DB の地図のピンを描けませんでした:', e));
        return () => { cancelled = true; };
    }, [ready, data]);

    useEffect(() => () => { clustererRef.current?.setMap(null); clustererRef.current = null; infoRef.current?.close(); }, []);

    const hidden = data ? data.total - data.points.length : 0;
    return (
        <div className="emp_card">
            <style>{CSS}</style>
            <div className="emp_head">
                {data && <span><b>{data.total.toLocaleString()}</b> 件{hidden > 0 && `（位置の分からない ${hidden.toLocaleString()} 件は地図に出ません）`}</span>}
                <span className="emp_legend"><span className="emp_dot" />サイトの位置</span>
                <span className="emp_legend"><span className="emp_dot is_address" />住所から推定（町の中心）</span>
                {data?.truncated && <span>⚠️ 新しい順に {data.points.length.toLocaleString()} 件まで出しています。絞り込んでください</span>}
            </div>
            {error !== '' && <div className="text-danger small" role="alert">地図の点を読み込めません。（{error}）</div>}
            {!isLoaded
                ? <DataLoading variant="block" label="地図を準備中…" />
                : (
                    <div className={`emp_canvas${loading ? ' is_loading' : ''}`}>
                        <GoogleMap
                            mapContainerStyle={{ width: '100%', height: `${height}px` }}
                            onLoad={(map) => { mapRef.current = map; map.setCenter(INITIAL_CENTER); map.setZoom(12); setReady(true); }}
                            options={{ gestureHandling: 'greedy', scrollwheel: true, mapId: MAP_ID, disableDefaultUI: false }}
                        />
                        {loading && <div className="emp_busy"><DataLoading variant="inline" /></div>}
                    </div>
                )}
        </div>
    );
};

export default EstateMap;
