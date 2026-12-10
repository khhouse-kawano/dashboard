import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePagedList } from '../../shared/hooks/usePagedList';
import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
import { useColumnVisibility } from '../../shared/hooks/useColumnVisibility';
import ColumnToggle from '../../shared/ui/ColumnToggle';
import { openTabs } from '../../shared/browser/openTabs';
import { useListUrlSync } from '../database/listUrl';
import EstateHistoryModal from './EstateHistoryModal';
import EstateMap from './EstateMap';
import EstateTable, { ESTATE_COLUMNS, toPick, type EstateSortKey } from './EstateTable';
import PortalBadge from './PortalBadge';
import {
    EMPTY_FILTER, FILTER_KEYS, RECENT_LABEL, SCHOOL_KIND_LABEL, SITE_LABEL, TYPE_LABEL,
    type EstateFilter, type EstateListMeta, type EstateListRow, type EstatePick, type EstatePoints, type EstateSite, type EstateViewport,
    type SchoolKind, type SchoolShape,
} from './estateTypes';

/**
 * 土地情報（v2.2.365 新規「土地情報DB」。v2.2.367 で components/estate/ に移して作り替え）。左のメニュー「土地情報」→「土地情報」（ページ '/estate'。header/headerScreens.tsx）。
 *
 * ─────────────────────────────────────────────
 *   社員が Chrome の拡張機能（estate-collector/）でポータルの土地の一覧を見て集めた物件を、絞り込んで表と地図で探す。
 *   ② estate_list（GET。30件ずつ・表の下までスクロールで続き。usePagedList → shared/hooks/useNearBottom）／
 *   estate_map_points（地図の点。地図の中心と zoom を送り、その周りだけ）／estate_price_history（履歴の小窓）。
 *
 * ⚠️ 一覧（表）と地図は view（'table' | 'map'。はじめは table）で切り替える。読むのは見ているほうだけ。⚠️ v2.2.368 ボタンの名前は「一覧」（以前は「表」）。
 * ⚠️ 絞り込み・並べ替えは画面の URL にも出す（キーは ② に送るキーと同じ。既定の並び（最後に見た日の新しい順）と空の条件は出さない）。
 *   ⚠️ 地図の中心は URL に出さない（動かすたびに URL が変わるため）。
 * ⚠️ ② だけの表なので予備（POST）は無い。届かないときは「読み込めませんでした」と出す。
 * ⚠️ 表に出す列はチェックボックスで選ぶ（人ごとに残す。user_state 'columns.estate'）。
 * ⚠️ 物件を選んで「まとめて開く」で、各ポータルのページを新しいタブで開く（表のチェック・地図の小窓の「選ぶ」・「見えている物件を選ぶ」）。
 *   ⚠️ 選んだ物件は、条件を変えても表と地図を切り替えても残る（外すのは「選択を外す」）。一度に開くのは OPEN_MAX 件まで。
 * ⚠️ 条件を変えたら、地図は条件に合う物件の範囲に合わせて動く（fitFrom）。
 * ⚠️ 既定で同じ土地（名寄せ）を1行にまとめ、いちばん安い掲載を出す（「同じ土地をまとめる」を外すと group=off で掲載ごと）。
 * ⚠️ v2.2.374 学校区（小学校区・中学校区）で絞る。選択肢は市区町村を選んだときだけ（② が件数つきで返す）。市区町村を変えたら学校区の選択は外す。
 *   ⚠️ 地図では、選んだ学校区の範囲を描く（② school_district_shape）。⚠️ 出典（国土数値情報）と「目安」の注意を下の枠に出す。
 * ⚠️ 見た目は GoogleReview.tsx・EstateImportStatus.tsx に合わせる（接頭辞 edb_）。⚠️ 閉じるボタンは無い（ページ）。
 * ─────────────────────────────────────────────
 */
type View = 'table' | 'map';
const DEFAULT_SORT: { sort: EstateSortKey; dir: 'asc' | 'desc' } = { sort: 'lastSeen', dir: 'desc' };
const SORT_KEYS: EstateSortKey[] = ['lastSeen', 'firstSeen', 'price', 'tsubo', 'tsuboPrice'];
/** 並べ替えの最初の向き（価格・坪単価は安い順から） */
const FIRST_DIR: Record<EstateSortKey, 'asc' | 'desc'> = { lastSeen: 'desc', firstSeen: 'desc', price: 'asc', tsubo: 'desc', tsuboPrice: 'asc' };
/** まとめて開くときに一度に開く数・確かめる数 */
const OPEN_MAX = 20;
const OPEN_CONFIRM = 10;

const noFallback = async (): Promise<never> => { throw new Error('estate_list は ② だけ（予備なし）'); };

const CSS = `
.edb_wrap { font-size: 13px; color: #1f2937; height: 100%; display: flex; flex-direction: column; padding: 12px 40px 20px; box-sizing: border-box; overflow: auto; }
.edb_inner { width: 100%; max-width: 1600px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; flex: 1 0 auto; }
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
.edb_tabs { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.edb_tab { border: 1px solid #d1d5db; background: #fff; color: #374151; border-radius: 999px; padding: 4px 14px; font-size: 12px; font-weight: 700; cursor: pointer; }
.edb_tab.is_active { background: #1d4ed8; border-color: #1d4ed8; color: #fff; }
.edb_count { font-size: 12px; color: #4b5563; margin-left: 8px; }
.edb_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; }
.edb_caution { font-size: 11px; color: #92400e; line-height: 1.8; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 8px 12px; }
/* ⚠️ v2.2.369 表は残りの高さいっぱい（以前は max-height: calc(100vh - 330px) の決め打ちで、外枠のスクロールと重なっていた）。低い画面では 260px を下限にし、外枠（.edb_wrap）がスクロールする。
   ⚠️ position: relative は、行の中の読み上げ用の文字（visually-hidden。position: absolute）を表の枠の中に閉じ込めるため（無いと画面全体が 1000px 以上伸びていた） */
.edb_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; flex: 1 1 0; min-height: 260px; position: relative; }
.edb_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.edb_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 9px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
.edb_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
.edb_row:hover > .edb_td { background: #f8fafc; }
.edb_num { white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; }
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
.edb_others a { color: #1d4ed8; margin-right: 8px; white-space: nowrap; display: inline-flex; align-items: center; gap: 3px; }
.edb_picks { display: flex; align-items: center; gap: 8px 12px; flex-wrap: wrap; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 8px 14px; font-size: 12px; }
.edb_picks_count { display: inline-flex; align-items: center; gap: 4px; }
.edb_pick_td { width: 34px; text-align: center; }
.edb_row.is_picked > .edb_td { background: #eff6ff; }
.edb_check { display: flex; align-items: center; gap: 5px; font-size: 12px; color: #374151; height: 31px; cursor: pointer; }
.edb_school { font-size: 11.5px; white-space: nowrap; }
@media (max-width: 900px) { .edb_wrap { padding: 12px 16px 16px; } }
`;

const Estate = () => {
    /** 開いたときの URL の条件（⚠️ state の初期値にだけ使う） */
    const [initUrl] = useState(() => new URLSearchParams(window.location.search));
    const initial = useMemo(() => {
        const f = { ...EMPTY_FILTER };
        FILTER_KEYS.forEach((k) => { f[k] = initUrl.get(k) ?? ''; });
        const sort = SORT_KEYS.includes(initUrl.get('sort') as EstateSortKey) ? (initUrl.get('sort') as EstateSortKey) : DEFAULT_SORT.sort;
        const dir: 'asc' | 'desc' = initUrl.get('dir') === 'asc' ? 'asc' : initUrl.get('dir') === 'desc' ? 'desc' : DEFAULT_SORT.dir;
        return { f, sort, dir };
    }, [initUrl]);
    /** 入力欄（⚠️ 数・言葉の欄は「表示」で cond に移す。選ぶ欄はすぐ移す） */
    const [filter, setFilter] = useState<EstateFilter>(initial.f);
    /** ② に送っている条件 */
    const [cond, setCond] = useState<EstateFilter>(initial.f);
    const [sort, setSort] = useState<{ sort: EstateSortKey; dir: 'asc' | 'desc' }>({ sort: initial.sort, dir: initial.dir });
    const [view, setView] = useState<View>('table');
    const [historyId, setHistoryId] = useState<number | null>(null);
    /** 地図の中心（EstateMap が丸めて知らせる。null のあいだは地図の点を読まない） */
    const [viewport, setViewport] = useState<EstateViewport | null>(null);
    /** まとめて開くために選んだ物件（id → 物件） */
    const [picks, setPicks] = useState<Map<number, EstatePick>>(() => new Map());
    const [openNote, setOpenNote] = useState('');
    const columns = useColumnVisibility(ESTATE_COLUMNS, 'columns.estate');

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
        request: 'estate_list', params: listParams, scrollRef: tableWrapRef, fallback: noFallback, scrollEnabled: view === 'table',
    });
    const info = meta.kpi ? (meta as unknown as EstateListMeta) : null;
    const mapParams = useMemo(() => ({ ...filterParams, ...(viewport ?? {}) }), [filterParams, viewport]);
    const map = useGatewayGet<EstatePoints>('estate_map_points', mapParams, { enabled: view === 'map' && viewport !== null });
    /** v2.2.374 選んだ学校区の範囲（地図を見ているときだけ読む） */
    const elementaryShape = useGatewayGet<{ district: SchoolShape }>(
        'school_district_shape', { kind: 'elementary', key: cond.elementary }, { enabled: view === 'map' && cond.elementary !== '' });
    const juniorShape = useGatewayGet<{ district: SchoolShape }>(
        'school_district_shape', { kind: 'junior', key: cond.junior }, { enabled: view === 'map' && cond.junior !== '' });
    const schoolShapes = useMemo(() => [
        cond.elementary !== '' ? elementaryShape.data?.district : undefined,
        cond.junior !== '' ? juniorShape.data?.district : undefined,
    ].filter((s): s is SchoolShape => s !== undefined), [cond.elementary, cond.junior, elementaryShape.data, juniorShape.data]);

    /**
     * 条件を変えたら、そのあとに届いた地図の点の範囲へ地図を合わせる。
     * ⚠️ fitFrom は「条件を変えたときに持っていた点」（undefined は合わせ終わり）。それと違う点が届いたら合わせる（古い点の範囲に合わせない）。
     */
    const mapDataRef = useRef<EstatePoints | null>(null);
    mapDataRef.current = map.data;
    const [fitFrom, setFitFrom] = useState<EstatePoints | null | undefined>(null);
    const filterKey = JSON.stringify(filterParams);
    useEffect(() => { setFitFrom(mapDataRef.current); }, [filterKey]);
    const fitReady = fitFrom !== undefined && !map.loading && map.data !== null && map.data !== fitFrom;
    useEffect(() => { if (fitReady && !map.data?.bounds) setFitFrom(undefined); }, [fitReady, map.data]);
    const onFitted = useCallback(() => setFitFrom(undefined), []);
    const onViewport = useCallback((v: EstateViewport) => {
        setViewport((cur) => (cur && cur.lat === v.lat && cur.lng === v.lng && cur.zoom === v.zoom ? cur : v));
    }, []);

    const picked = useMemo(() => new Set(picks.keys()), [picks]);
    const togglePick = useCallback((p: EstatePick) => setPicks((cur) => {
        const next = new Map(cur);
        if (next.has(p.id)) next.delete(p.id); else next.set(p.id, p);
        return next;
    }), []);
    const pickMany = useCallback((list: EstatePick[]) => setPicks((cur) => {
        const next = new Map(cur);
        list.forEach((p) => next.set(p.id, p));
        return next;
    }), []);
    const pickRows = useCallback((list: EstateListRow[], pick: boolean) => {
        if (pick) { pickMany(list.map(toPick)); return; }
        setPicks((cur) => {
            const next = new Map(cur);
            list.forEach((r) => next.delete(r.id));
            return next;
        });
    }, [pickMany]);
    const pickCounts = useMemo(() => {
        const c: Partial<Record<EstateSite, number>> = {};
        picks.forEach((p) => { c[p.site as EstateSite] = (c[p.site as EstateSite] ?? 0) + 1; });
        return c;
    }, [picks]);

    /** 選んだ物件のページをまとめて開く（⚠️ 押した操作の中で開く。ブラウザが止めたら知らせる） */
    const openPicked = () => {
        const list = Array.from(picks.values());
        const n = Math.min(list.length, OPEN_MAX);
        if (n > OPEN_CONFIRM && !window.confirm(`${n} 件のページを新しいタブで開きます。よろしいですか？`)) return;
        const r = openTabs(list.map((p) => p.url), OPEN_MAX);
        const notes: string[] = [`${r.opened} 件を開きました。`];
        if (r.blocked > 0) notes.push(`ブラウザが ${r.blocked} 件を止めました。アドレス欄の右のアイコンから、このサイトのポップアップを「常に許可」にして、もう一度押してください。`);
        // ⚠️ 開ききれなかったとき（20件を超える）は、開けた物件を選択から外す（もう一度押すと続きが開く）。⚠️ ブラウザに止められたときは外さない（開いていないため）
        if (r.skipped > 0 && r.blocked === 0) {
            const done = new Set(list.slice(0, OPEN_MAX).map((p) => p.id));
            setPicks((cur) => new Map(Array.from(cur).filter(([id]) => !done.has(id))));
            notes.push(`一度に開くのは ${OPEN_MAX} 件までです。開いた物件は選択から外しました（残り ${r.skipped} 件。もう一度押すと続きを開きます）。`);
        } else if (r.skipped > 0) {
            notes.push(`一度に開くのは ${OPEN_MAX} 件までです（${r.skipped} 件は開いていません）。`);
        }
        setOpenNote(notes.join(''));
    };
    const clearPicks = () => { setPicks(new Map()); setOpenNote(''); };

    const apply = (patch: Partial<EstateFilter> = {}) => {
        const next = { ...filter, ...patch };
        setFilter(next);
        setCond(next);
    };
    const toggleSort = (key: EstateSortKey) =>
        setSort((s) => (s.sort === key ? { sort: key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { sort: key, dir: FIRST_DIR[key] }));
    const mark = (key: EstateSortKey) => (sort.sort === key ? (sort.dir === 'asc' ? '▲' : '▼') : '');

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
    /** v2.2.374 学校区の選択（市区町村を選ぶまでは選べない。URL から開いて選んである学校区は出す） */
    const schoolSelect = (kind: SchoolKind) => {
        const options = info?.schools?.[kind] ?? [];
        return select(
            kind, SCHOOL_KIND_LABEL[kind],
            options.map((o) => [o.key, o.count === null ? o.name : `${o.name}（${o.count}）`]),
            170, filter.city === '' && options.length === 0 ? '市区町村を選ぶと選べます' : 'すべて',
        );
    };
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
                    <div>
                        <div className="edb_label">市区町村</div>
                        {/* ⚠️ v2.2.374 市区町村を変えたら学校区の選択は外す（ほかの市の学校区のまま0件にならないように） */}
                        <select className="form-select form-select-sm" style={{ width: 170 }} value={filter.city} aria-label="市区町村"
                            onChange={(e) => apply({ city: e.target.value, elementary: '', junior: '' })}>
                            <option value="">すべて</option>
                            {(info?.cities ?? []).map((c) => <option key={c.city} value={c.city}>{`${c.city}（${c.count}）`}</option>)}
                        </select>
                    </div>
                    {schoolSelect('elementary')}
                    {schoolSelect('junior')}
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
                        <div className="edb_label">言葉（物件名・所在地・会社・交通・学校区）</div>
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
                    {([['table', '一覧'], ['map', '地図']] as [View, string][]).map(([v, label]) => (
                        <button key={v} type="button" role="tab" aria-selected={view === v} className={`edb_tab${view === v ? ' is_active' : ''}`}
                            onClick={() => setView(v)}>
                            <i className={`fa-solid ${v === 'table' ? 'fa-table-list' : 'fa-map-location-dot'} me-1`} aria-hidden="true" />{label}
                        </button>
                    ))}
                    {view === 'table' && <span className="edb_count"><b>{total.toLocaleString()}</b> 件{cond.group !== 'off' && '（同じ土地はまとめて1件）'}</span>}
                </div>

                {picks.size > 0 && (
                    <div className="edb_picks" role="region" aria-label="選んだ物件">
                        <span>選んだ物件 <b>{picks.size.toLocaleString()}</b> 件</span>
                        {(Object.keys(SITE_LABEL) as EstateSite[]).filter((s) => pickCounts[s]).map((s) => (
                            <span key={s} className="edb_picks_count"><PortalBadge site={s} size={16} />{pickCounts[s]}</span>
                        ))}
                        <button type="button" className="btn btn-sm btn-primary" onClick={openPicked}>
                            <i className="fa-solid fa-arrow-up-right-from-square me-1" aria-hidden="true" />まとめて開く
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={clearPicks}>選択を外す</button>
                        {openNote !== '' && <span className="edb_note">{openNote}</span>}
                    </div>
                )}

                {error !== '' && <div className="edb_error" role="alert">{error}</div>}

                {view === 'map' && (
                    <EstateMap
                        data={map.data} loading={map.loading} error={map.error} onHistory={setHistoryId}
                        onViewport={onViewport} initialView={viewport}
                        fitBounds={fitReady ? map.data?.bounds ?? null : null} onFitted={onFitted}
                        picked={picked} onTogglePick={togglePick} onPickMany={pickMany} schoolShapes={schoolShapes}
                    />
                )}

                {view === 'table' && (
                    <>
                        <ColumnToggle columns={ESTATE_COLUMNS} visible={columns.visible} onToggle={columns.toggle} onReset={columns.reset} />
                        <EstateTable
                            rows={rows} loading={loading} error={error} columns={columns.visibleColumns} mark={mark} onSort={toggleSort}
                            picked={picked} onTogglePick={togglePick} onPickRows={pickRows} onHistory={setHistoryId}
                            wrapRef={tableWrapRef} onScroll={onScroll}
                        />
                    </>
                )}

                <div className="edb_caution">
                    価格・坪数で絞るときは、幅のある物件（分譲地など）は下限で比べます。価格や面積の分からない物件は、その条件を付けると出ません。
                    物件名を押すとポータルの詳しいページが開きます。「新着」「値下げ」の印は直近7日のものです。
                    「同じ土地をまとめる」では、所在地・面積・価格が同じとみられる複数のサイトの掲載を1件にし、いちばん安い掲載を出します（ほかの掲載は「ほかに掲載」の列）。
                    物件を選んで「まとめて開く」を押すと、各ポータルのページを新しいタブで開きます（一度に {OPEN_MAX} 件まで）。
                </div>
                <div className="edb_caution">
                    学校区は、物件の位置（多くは町の中心、分かるものは丁目・番地）から推定した<b>目安</b>です。「町の中心」の印は所在地が町名までの物件で、広い町では違う学校区のことがあります。
                    「要確認」の印は、学校区の境目の近くか、町の中で学校区が分かれている物件です。
                    正式な通学区域は、各市区町村の教育委員会で確かめてください。福岡市・北九州市・熊本市・宮崎市・霧島市・糸島市・飯塚市などは学校区のデータが無く、学校区は空になります（姶良市は中学校区だけ）。
                    出典：国土数値情報（小学校区・中学校区データ 令和5年度）（国土交通省）を加工して作成。
                </div>
            </div>

            <EstateHistoryModal id={historyId} onClose={() => setHistoryId(null)} />
        </div>
    );
};

export default Estate;
