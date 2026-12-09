import React, { useMemo, useRef, useState } from 'react';
import { usePagedList } from '../../shared/hooks/usePagedList';
import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
import DataLoading from '../../shared/ui/DataLoading';
import SortableTh from '../../shared/ui/SortableTh';
import { useListUrlSync } from '../database/listUrl';
import EstateHistoryModal from './EstateHistoryModal';
import EstateMap from './EstateMap';
import {
    EMPTY_FILTER, FILTER_KEYS, RECENT_LABEL, SITE_LABEL, STATUS_LABEL, TYPE_LABEL, dayOf, siteLabel,
    type EstateFilter, type EstateListMeta, type EstateListRow, type EstatePoints,
} from './estateDbTypes';

/**
 * 土地情報DB（v2.2.365 新規）。左のメニュー「土地情報DB」（ページ。header/headerScreens.tsx の '/estateDb'）。
 *
 * ─────────────────────────────────────────────
 *   社員が Chrome の拡張機能（estate-collector/）でポータルの土地の一覧を見て集めた物件を、絞り込んで一覧と地図で探す。
 *   ② estate_list（GET。30件ずつ・表の下までスクロールで続き。usePagedList）／estate_map_points（地図の点）／estate_price_history（履歴の小窓）。
 *
 * ⚠️ 絞り込み・並べ替えは画面の URL にも出す（キーは ② に送るキーと同じ。既定の並び（最後に見た日の新しい順）と空の条件は出さない）。
 * ⚠️ ② だけの表なので予備（POST）は無い。届かないときは「読み込めませんでした」と出す。
 * ⚠️ 地図は「地図」を選んだときだけ読む。⚠️ 一覧の住所はたいてい町名止まりなので、地図の点は町の中心のことが多い（白抜きのピン）。
 * ⚠️ v2.2.366 既定で同じ土地（名寄せ）を1行にまとめ、いちばん安い掲載を出す（「同じ土地をまとめる」を外すと group=off で掲載ごと）。
 *   行には同じ土地のほかの掲載（サイト・価格）を出す。KPI・市区町村の件数もまとめ方に合わせて ② が数える。
 * ⚠️ 見た目は GoogleReview.tsx・EstateImportStatus.tsx に合わせる（接頭辞 edb_）。⚠️ 閉じるボタンは無い（ページ）。
 * ─────────────────────────────────────────────
 */
type View = 'list' | 'map';
type SortKey = 'lastSeen' | 'firstSeen' | 'price' | 'tsubo' | 'tsuboPrice';
const DEFAULT_SORT: { sort: SortKey; dir: 'asc' | 'desc' } = { sort: 'lastSeen', dir: 'desc' };
const SORT_KEYS: SortKey[] = ['lastSeen', 'firstSeen', 'price', 'tsubo', 'tsuboPrice'];
/** 並べ替えの最初の向き（価格・坪単価は安い順から） */
const FIRST_DIR: Record<SortKey, 'asc' | 'desc'> = { lastSeen: 'desc', firstSeen: 'desc', price: 'asc', tsubo: 'desc', tsuboPrice: 'asc' };

const noFallback = async (): Promise<never> => { throw new Error('estate_list は ② だけ（予備なし）'); };

const CSS = `
.edb_wrap { font-size: 13px; color: #1f2937; height: 100%; display: flex; flex-direction: column; padding: 12px 40px 20px; box-sizing: border-box; overflow: auto; }
.edb_inner { width: 100%; max-width: 1600px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
.edb_note { font-size: 11px; color: #6b7280; }
.edb_bar { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; }
.edb_label { font-size: 11px; color: #6b7280; margin-bottom: 2px; }
.edb_range { display: flex; align-items: center; gap: 4px; }
.edb_range input { width: 80px; }
.edb_kpi { display: flex; gap: 10px; flex-wrap: wrap; }
.edb_kpi_card { flex: 1 1 140px; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; cursor: pointer; text-align: left; }
.edb_kpi_card:hover { border-color: #93c5fd; }
.edb_kpi_label { font-size: 11px; color: #6b7280; }
.edb_kpi_value { font-size: 20px; font-weight: 700; line-height: 1.2; font-variant-numeric: tabular-nums; }
.edb_kpi_value.is_new { color: #b91c1c; }
.edb_kpi_value.is_down { color: #c2410c; }
.edb_kpi_value.is_check { color: #b45309; }
.edb_tabs { display: flex; gap: 6px; align-items: center; }
.edb_tab { border: 1px solid #d1d5db; background: #fff; color: #374151; border-radius: 999px; padding: 4px 14px; font-size: 12px; font-weight: 700; cursor: pointer; }
.edb_tab.is_active { background: #1d4ed8; border-color: #1d4ed8; color: #fff; }
.edb_count { font-size: 12px; color: #4b5563; margin-left: 8px; }
.edb_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; }
.edb_caution { font-size: 11px; color: #92400e; line-height: 1.8; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 8px 12px; }
.edb_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; max-height: calc(100vh - 330px); min-height: 260px; }
.edb_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.edb_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 9px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
.edb_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
.edb_row:hover > .edb_td { background: #f8fafc; }
.edb_num { white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; }
.edb_time { white-space: nowrap; font-variant-numeric: tabular-nums; }
.edb_title { font-weight: 700; color: #1d4ed8; overflow-wrap: anywhere; }
.edb_sub { font-size: 11px; color: #9ca3af; overflow-wrap: anywhere; }
.edb_pill { display: inline-block; border-radius: 999px; font-size: 10.5px; font-weight: 700; padding: 0 7px; margin-right: 4px; white-space: nowrap; }
.edb_pill.is_new { background: #fee2e2; color: #991b1b; }
.edb_pill.is_down { background: #ffedd5; color: #9a3412; }
.edb_pill.is_up { background: #e0e7ff; color: #3730a3; }
.edb_pill.is_check { background: #fef3c7; color: #92400e; }
.edb_pill.is_type { background: #f1f5f9; color: #334155; }
.edb_link { border: none; background: none; padding: 0; color: #1d4ed8; cursor: pointer; font: inherit; white-space: nowrap; }
.edb_link:hover { text-decoration: underline; }
.edb_empty { text-align: center; color: #9ca3af; padding: 32px 0; }
.edb_others { font-size: 11px; color: #6b7280; margin-top: 2px; }
.edb_others a { color: #1d4ed8; margin-right: 8px; white-space: nowrap; }
.edb_check { display: flex; align-items: center; gap: 5px; font-size: 12px; color: #374151; height: 31px; cursor: pointer; }
@media (max-width: 900px) { .edb_wrap { padding: 12px 16px 16px; } }
`;

/** 直近7日の印（新着・値下げ・値上げ） */
const isRecent = (s: string | null, days = 7): boolean => {
    if (!s) return false;
    const t = Date.parse(s.replace(' ', 'T') + '+09:00');
    return Number.isFinite(t) && Date.now() - t < days * 86400e3;
};

const EstateDb = () => {
    /** 開いたときの URL の条件（⚠️ state の初期値にだけ使う） */
    const [initUrl] = useState(() => new URLSearchParams(window.location.search));
    const initial = useMemo(() => {
        const f = { ...EMPTY_FILTER };
        FILTER_KEYS.forEach((k) => { f[k] = initUrl.get(k) ?? ''; });
        const sort = SORT_KEYS.includes(initUrl.get('sort') as SortKey) ? (initUrl.get('sort') as SortKey) : DEFAULT_SORT.sort;
        const dir: 'asc' | 'desc' = initUrl.get('dir') === 'asc' ? 'asc' : initUrl.get('dir') === 'desc' ? 'desc' : DEFAULT_SORT.dir;
        return { f, sort, dir };
    }, [initUrl]);
    /** 入力欄（⚠️ 数・言葉の欄は「表示」で cond に移す。選ぶ欄はすぐ移す） */
    const [filter, setFilter] = useState<EstateFilter>(initial.f);
    /** ② に送っている条件 */
    const [cond, setCond] = useState<EstateFilter>(initial.f);
    const [sort, setSort] = useState<{ sort: SortKey; dir: 'asc' | 'desc' }>({ sort: initial.sort, dir: initial.dir });
    const [view, setView] = useState<View>('list');
    const [historyId, setHistoryId] = useState<number | null>(null);

    /** ② に送る絞り込み（⚠️ 空の条件は送らない。地図も同じ） */
    const filterParams = useMemo(() => {
        const p: Record<string, string> = {};
        FILTER_KEYS.forEach((k) => { if (cond[k] !== '') p[k] = cond[k]; });
        return p;
    }, [cond]);
    const listParams = useMemo(() => (
        sort.sort === DEFAULT_SORT.sort && sort.dir === DEFAULT_SORT.dir ? filterParams : { ...filterParams, sort: sort.sort, dir: sort.dir }
    ), [filterParams, sort]);
    useListUrlSync(listParams, 1, 20, []);

    const tableWrapRef = useRef<HTMLDivElement>(null);
    const { rows, total, meta, loading, error, onScroll } = usePagedList<EstateListRow>({
        request: 'estate_list', params: listParams, scrollRef: tableWrapRef, fallback: noFallback, scrollEnabled: view === 'list',
    });
    const info = meta.kpi ? (meta as unknown as EstateListMeta) : null;
    const map = useGatewayGet<EstatePoints>('estate_map_points', filterParams, { enabled: view === 'map' });

    const apply = (patch: Partial<EstateFilter> = {}) => {
        const next = { ...filter, ...patch };
        setFilter(next);
        setCond(next);
    };
    const toggleSort = (key: SortKey) =>
        setSort((s) => (s.sort === key ? { sort: key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { sort: key, dir: FIRST_DIR[key] }));
    const mark = (key: SortKey) => (sort.sort === key ? (sort.dir === 'asc' ? '▲' : '▼') : '');

    const kpi = (label: string, value: number, tone: string, patch: Partial<EstateFilter>) => (
        <button type="button" className="edb_kpi_card" title="押すとこの条件で絞ります" onClick={() => apply({ ...EMPTY_FILTER, group: filter.group, ...patch })}>
            <div className="edb_kpi_label">{label}</div>
            <div className={`edb_kpi_value${tone ? ` is_${tone}` : ''}`}>{value.toLocaleString()}</div>
        </button>
    );
    const select = (key: keyof EstateFilter, label: string, options: [string, string][], width: number, empty = 'すべて') => (
        <div>
            <div className="edb_label">{label}</div>
            <select className="form-select form-select-sm" style={{ width }} value={filter[key]} aria-label={label}
                onChange={(e) => apply({ [key]: e.target.value })}>
                <option value="">{empty}</option>
                {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
        </div>
    );
    const range = (label: string, minKey: keyof EstateFilter, maxKey: keyof EstateFilter, unit: string) => (
        <div>
            <div className="edb_label">{label}（{unit}）</div>
            <div className="edb_range">
                <input type="number" min={0} className="form-control form-control-sm" value={filter[minKey]} aria-label={`${label}の下限`}
                    onChange={(e) => setFilter((f) => ({ ...f, [minKey]: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} />
                <span className="edb_note">〜</span>
                <input type="number" min={0} className="form-control form-control-sm" value={filter[maxKey]} aria-label={`${label}の上限`}
                    onChange={(e) => setFilter((f) => ({ ...f, [maxKey]: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} />
            </div>
        </div>
    );

    return (
        <div className="edb_wrap">
            <style>{CSS}</style>
            <div className="edb_inner">
                <div className="edb_note">
                    社員が Chrome の拡張機能「土地情報DB 取り込み」でアットホーム・SUUMO・HOME'S の土地の一覧を見たときに集まった物件です。
                    見ていないエリア・ページの物件は入りません。
                </div>

                {info && (
                    <div className="edb_kpi">
                        {kpi('掲載中', info.kpi.active, '', {})}
                        {kpi('今日の新着', info.kpi.newToday, 'new', { recent: 'new1' })}
                        {kpi('この7日の値下げ', info.kpi.priceDownWeek, 'down', { recent: 'down7' })}
                        {kpi('要確認', info.kpi.check, 'check', { status: 'check' })}
                    </div>
                )}

                <div className="edb_bar">
                    {select('site', 'サイト', Object.entries(SITE_LABEL), 130)}
                    {select('city', '市区町村', (info?.cities ?? []).map((c) => [c.city, `${c.city}（${c.count}）`]), 170)}
                    {select('type', '区分', Object.entries(TYPE_LABEL), 120)}
                    {range('価格', 'priceMin', 'priceMax', '万円')}
                    {range('坪数', 'tsuboMin', 'tsuboMax', '坪')}
                    {select('recent', '期間', Object.entries(RECENT_LABEL), 150, '指定なし')}
                    <div>
                        <div className="edb_label">状態</div>
                        <select className="form-select form-select-sm" style={{ width: 110 }} value={filter.status} aria-label="状態"
                            onChange={(e) => apply({ status: e.target.value })}>
                            <option value="">掲載中</option>
                            <option value="check">要確認</option>
                            <option value="ended">終了</option>
                            <option value="all">すべて</option>
                        </select>
                    </div>
                    <div>
                        <div className="edb_label">言葉（物件名・所在地・会社・交通）</div>
                        <input type="search" className="form-control form-control-sm" style={{ width: 200 }} value={filter.q} aria-label="言葉"
                            onChange={(e) => setFilter((f) => ({ ...f, q: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} />
                    </div>
                    <label className="edb_check" title="同じ土地が複数のサイトに出ているときは、いちばん安い掲載を1行だけ出します">
                        <input type="checkbox" checked={filter.group !== 'off'} onChange={(e) => apply({ group: e.target.checked ? '' : 'off' })} />
                        同じ土地をまとめる
                    </label>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => apply()}>表示</button>
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => apply({ ...EMPTY_FILTER })}>条件を消す</button>
                </div>

                <div className="edb_tabs" role="tablist">
                    {([['list', '一覧'], ['map', '地図']] as [View, string][]).map(([v, label]) => (
                        <button key={v} type="button" role="tab" aria-selected={view === v} className={`edb_tab${view === v ? ' is_active' : ''}`}
                            onClick={() => setView(v)}>{label}</button>
                    ))}
                    {view === 'list' && <span className="edb_count"><b>{total.toLocaleString()}</b> 件{cond.group !== 'off' && '（同じ土地はまとめて1件）'}</span>}
                </div>

                {error !== '' && <div className="edb_error" role="alert">{error}</div>}

                {view === 'map' && <EstateMap data={map.data} loading={map.loading} error={map.error} onHistory={setHistoryId} />}

                {view === 'list' && (
                    <div className="edb_table_wrap" ref={tableWrapRef} onScroll={onScroll}>
                        <table className="edb_table">
                            <thead>
                                <tr>
                                    <th className="edb_th">物件</th>
                                    <th className="edb_th">所在地・交通</th>
                                    <SortableTh className="edb_th" numClass="edb_num" label="価格" mark={mark('price')} onClick={() => toggleSort('price')} />
                                    <SortableTh className="edb_th" numClass="edb_num" label="坪数" mark={mark('tsubo')} onClick={() => toggleSort('tsubo')} />
                                    <SortableTh className="edb_th" numClass="edb_num" label="坪単価" mark={mark('tsuboPrice')} onClick={() => toggleSort('tsuboPrice')} />
                                    <th className="edb_th edb_num">建ぺい／容積</th>
                                    <th className="edb_th">掲載会社</th>
                                    <SortableTh className="edb_th" label="初めて見た日" mark={mark('firstSeen')} onClick={() => toggleSort('firstSeen')} />
                                    <SortableTh className="edb_th" label="最後に見た日" mark={mark('lastSeen')} onClick={() => toggleSort('lastSeen')} />
                                    <th className="edb_th">履歴</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((r) => (
                                    <tr key={r.id} className="edb_row">
                                        <td className="edb_td" style={{ minWidth: 240 }}>
                                            <div>
                                                {isRecent(r.firstSeenAt) && <span className="edb_pill is_new">新着</span>}
                                                {isRecent(r.downAt) && <span className="edb_pill is_down">値下げ</span>}
                                                {isRecent(r.upAt) && <span className="edb_pill is_up">値上げ</span>}
                                                {r.status !== 'active' && <span className="edb_pill is_check">{STATUS_LABEL[r.status] ?? r.status}</span>}
                                                <span className="edb_pill is_type">{TYPE_LABEL[r.propertyType] ?? r.propertyType}</span>
                                            </div>
                                            <a className="edb_title" href={r.url} target="_blank" rel="noopener noreferrer" title={`${siteLabel(r.site)}で開く`}>
                                                {r.title || '（物件名なし）'}
                                            </a>
                                            <div className="edb_sub">{siteLabel(r.site)}{r.buildingCondition ? `・建築条件 ${r.buildingCondition}` : ''}</div>
                                            {r.others.length > 0 && (
                                                <div className="edb_others">
                                                    ほかに掲載：
                                                    {r.others.map((o) => (
                                                        <a key={o.id} href={o.url} target="_blank" rel="noopener noreferrer" title={`${siteLabel(o.site)}で開く`}>
                                                            {siteLabel(o.site)} {o.priceText}{o.status !== 'active' ? `（${STATUS_LABEL[o.status] ?? o.status}）` : ''}
                                                        </a>
                                                    ))}
                                                </div>
                                            )}
                                        </td>
                                        <td className="edb_td" style={{ minWidth: 200 }}>
                                            {r.address}
                                            <div className="edb_sub">{r.access}</div>
                                        </td>
                                        <td className="edb_td edb_num">{r.priceText}</td>
                                        <td className="edb_td edb_num">{r.tsubo !== null ? `${r.tsubo.toLocaleString()}坪` : '-'}<div className="edb_sub">{r.landAreaText}</div></td>
                                        <td className="edb_td edb_num">{r.tsuboPrice !== null ? `${r.tsuboPrice.toLocaleString()}万円` : '-'}</td>
                                        <td className="edb_td edb_num">{r.coverage ?? '-'}％／{r.floorArea ?? '-'}％</td>
                                        <td className="edb_td" style={{ minWidth: 140 }}>{r.company}</td>
                                        <td className="edb_td edb_time">{dayOf(r.firstSeenAt)}</td>
                                        <td className="edb_td edb_time">{dayOf(r.lastSeenAt)}</td>
                                        <td className="edb_td"><button type="button" className="edb_link" onClick={() => setHistoryId(r.id)}>履歴</button></td>
                                    </tr>
                                ))}
                                {loading && <DataLoading variant="row" colSpan={10} />}
                                {!loading && rows.length === 0 && error === '' && (
                                    <tr><td className="edb_td edb_empty" colSpan={10}>条件に合う物件はありません</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="edb_caution">
                    価格・坪数で絞るときは、幅のある物件（分譲地など）は下限で比べます。価格や面積の分からない物件は、その条件を付けると出ません。
                    物件名を押すとポータルの詳しいページが開きます。「新着」「値下げ」の印は直近7日のものです。
                    「同じ土地をまとめる」では、所在地・面積・価格が同じとみられる複数のサイトの掲載を1件にし、いちばん安い掲載を出します（ほかの掲載は物件名の下）。
                </div>
            </div>

            <EstateHistoryModal id={historyId} onClose={() => setHistoryId(null)} />
        </div>
    );
};

export default EstateDb;
