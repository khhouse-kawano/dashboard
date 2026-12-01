import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import apiClient from '../../utils/apiClient';
import { usePagedList } from '../../shared/hooks/usePagedList';
import OwnersHouseEditModal from './OwnersHouseEditModal';
import type { AdminListResponse, LgCode, OwnersHouse, ShopOption } from './types';
import { emptyHouse } from './types';
import type { HouseKpi } from './ownersHouseRules';
import { filterHouses, houseKpi, housePrefs } from './ownersHouseRules';

/**
 * オーナーズハウスの管理画面（左のメニュー「オーナーズハウス」。注文・PC のみ）。（v2.2.284）
 *
 * ─────────────────────────────────────────────
 * ⚠️ 物件は ownershouse。サイト（kh-house.jp/owners_house/）は公開（flag = '1'）の物件だけを ② から読む。
 * ⚠️ v2.2.324 一覧は ② の owners_house_admin_page（GET）で、絞り込んだ物件を30件ずつ読む（usePagedList）。表の下に近づいたら続きを読む。
 *   ⚠️ 選択肢（店舗・地方公共団体コード・種別・ブランド・都道府県）と KPI は最初のページだけ届く。
 *   ⚠️ ② に届かないときは、今までの POST（owners_house_admin_list）の全件を ownersHouseRules.ts で絞る（② と同じ式）。
 * ⚠️ 絞り込みは URL にも出す（kind・visibility・pref・q）。⚠️ ほかの URL のパラメータは残す。
 *   ⚠️ 種別のキーを category にしない（ゲートウェイの振り分けの鍵になり 502）。
 * ⚠️ 行を押すと OwnersHouseEditModal で1件を直す（表の中では直さない）。保存したら読み込み済みの範囲を読み直す。
 * ─────────────────────────────────────────────
 */

const URL_KEYS = ['kind', 'visibility', 'pref', 'q'] as const;

/** ② に届かないときの予備：今までの POST の全件を、② と同じ式で絞る */
const loadAll = async (p: Record<string, string>) => {
    const res = await apiClient.post<AdminListResponse>('', { request: 'owners_house_admin_list' });
    if (res.data?.status !== 'success') throw new Error(res.data?.message ?? 'owners_house_admin_list failed');
    const houses = res.data.houses ?? [];
    return {
        rows: filterHouses(houses, { kind: p.kind ?? '', visibility: p.visibility ?? '', pref: p.pref ?? '', q: p.q ?? '' }),
        meta: {
            shops: res.data.shops, codes: res.data.codes, categories: res.data.categories, brands: res.data.brands,
            prefs: housePrefs(houses), kpi: houseKpi(houses),
        },
    };
};

const OwnersHouseAdmin: React.FC = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    /** 開いたときの URL の条件（⚠️ state の初期値にだけ使う） */
    const [initUrl] = useState(() => new URLSearchParams(window.location.search));
    const urlValue = (key: string) => initUrl.get(key) ?? '';
    const [kind, setKind] = useState(urlValue('kind'));
    const [visibility, setVisibility] = useState(['0', '1'].includes(urlValue('visibility')) ? urlValue('visibility') : '');
    const [pref, setPref] = useState(urlValue('pref'));
    /** キーワードの入力（⚠️ 打つたびに読み直さないよう、300ms 待ってから q に移す） */
    const [keyword, setKeyword] = useState(urlValue('q'));
    const [q, setQ] = useState(urlValue('q').trim());
    const [editing, setEditing] = useState<OwnersHouse | null>(null);
    const scrollRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const timer = window.setTimeout(() => setQ(keyword.trim()), 300);
        return () => window.clearTimeout(timer);
    }, [keyword]);

    /** ② に送る条件（⚠️ 空の条件は送らない。URL にも同じものを出す） */
    const listParams = useMemo(() => {
        const p: Record<string, string> = {};
        if (kind) p.kind = kind;
        if (visibility) p.visibility = visibility;
        if (pref) p.pref = pref;
        if (q) p.q = q;
        return p;
    }, [kind, visibility, pref, q]);

    useEffect(() => {
        const next = new URLSearchParams(searchParams);
        URL_KEYS.forEach(k => next.delete(k));
        Object.entries(listParams).forEach(([k, v]) => next.set(k, v));
        if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true });
    }, [listParams, searchParams, setSearchParams]);

    const { rows: shown, total, meta, loading, error, hasMore, onScroll, reload } = usePagedList<OwnersHouse>({
        request: 'owners_house_admin_page', params: listParams, scrollRef, fallback: loadAll,
    });
    const kpi = meta.kpi as HouseKpi | undefined;
    const prefs = (meta.prefs ?? []) as string[];
    const categories = (meta.categories ?? []) as string[];
    const ready = Array.isArray(meta.shops);

    return (
        <div className="ohs_wrap">
            <style>{`
                .ohs_wrap { font-size: 13px; color: #1f2937; height: 100%; display: flex; flex-direction: column; padding: 16px 40px 20px; box-sizing: border-box; }
                .ohs_inner { width: 100%; max-width: 1500px; margin: 0 auto; display: flex; flex-direction: column; min-height: 0; flex: 1; gap: 10px; }
                .ohs_head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
                .ohs_title { font-weight: 700; font-size: 15px; letter-spacing: .02em; }
                .ohs_note { font-size: 11px; color: #6b7280; }
                .ohs_bar { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; }
                .ohs_label { font-size: 11px; font-weight: 700; color: #6b7280; margin-bottom: 2px; }
                .ohs_kpi { display: flex; gap: 10px; flex-wrap: wrap; }
                .ohs_kpi_card { flex: 1 1 140px; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; }
                .ohs_kpi_label { font-size: 11px; color: #6b7280; }
                .ohs_kpi_value { font-size: 20px; font-weight: 700; line-height: 1.2; font-variant-numeric: tabular-nums; }
                /* ⚠️ 表の枠の高さを画面に収める。⚠️ 収めないと表が伸びきって枠がスクロールせず、続きを読む合図（onScroll）が来ない */
                .ohs_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; flex: 1 1 auto; min-height: 240px; max-height: calc(100vh - 290px); }
                .ohs_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
                .ohs_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 9px 12px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
                .ohs_td { border-bottom: 1px solid #f1f5f9; padding: 8px 12px; vertical-align: middle; }
                .ohs_row { cursor: pointer; }
                .ohs_row:hover > .ohs_td { background: #f0f7ff; }
                .ohs_thumb { width: 64px; height: 44px; object-fit: cover; border-radius: 6px; background: #f3f4f6; display: block; }
                .ohs_pill { font-size: 10px; border-radius: 999px; padding: 2px 8px; white-space: nowrap; font-weight: 700; }
                .ohs_pill_on { background: #dcfce7; color: #166534; }
                .ohs_pill_off { background: #f3f4f6; color: #6b7280; }
                .ohs_cat { font-size: 10px; border-radius: 999px; padding: 2px 8px; white-space: nowrap; background: #eff6ff; color: #1d4ed8; }
                .ohs_cat_model { background: #fef3c7; color: #92400e; }
                .ohs_warn { font-size: 10px; color: #b91c1c; }
                .ohs_sub { font-size: 11px; color: #6b7280; }
                .ohs_more { text-align: center; color: #9ca3af; font-size: 11px; padding: 10px; }
            `}</style>
            <div className="ohs_inner">
                <div className="ohs_head">
                    <span className="ohs_title"><i className="fa-solid fa-house-chimney me-2 text-primary" aria-hidden="true" />オーナーズハウス</span>
                    <span className="ohs_note">※ 公開の物件だけが kh-house.jp/owners_house/ に出ます。行を押すと内容と地図のピンを直せます</span>
                    <button type="button" className="btn btn-sm btn-primary ms-auto" onClick={() => setEditing(emptyHouse(''))} disabled={!ready}>
                        <i className="fa-solid fa-plus me-1" aria-hidden="true" />物件を追加
                    </button>
                </div>

                <div className="ohs_kpi">
                    <div className="ohs_kpi_card"><div className="ohs_kpi_label">物件</div><div className="ohs_kpi_value">{kpi?.total ?? '—'}</div></div>
                    <div className="ohs_kpi_card"><div className="ohs_kpi_label">公開中</div><div className="ohs_kpi_value">{kpi?.published ?? '—'}</div></div>
                    <div className="ohs_kpi_card"><div className="ohs_kpi_label">オーナーズハウス</div><div className="ohs_kpi_value">{kpi?.owners ?? '—'}</div></div>
                    <div className="ohs_kpi_card"><div className="ohs_kpi_label">モデルハウス</div><div className="ohs_kpi_value">{kpi?.model ?? '—'}</div></div>
                    <div className="ohs_kpi_card"><div className="ohs_kpi_label">ピン未設定</div><div className="ohs_kpi_value">{kpi?.noPin ?? '—'}</div></div>
                </div>

                <div className="ohs_bar">
                    <div>
                        <div className="ohs_label">種別</div>
                        <select className="form-select form-select-sm" value={kind} onChange={e => setKind(e.target.value)}>
                            <option value="">すべて</option>
                            {categories.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                    <div>
                        <div className="ohs_label">公開</div>
                        <select className="form-select form-select-sm" value={visibility} onChange={e => setVisibility(e.target.value)}>
                            <option value="">すべて</option>
                            <option value="1">公開中</option>
                            <option value="0">非公開</option>
                        </select>
                    </div>
                    <div>
                        <div className="ohs_label">都道府県</div>
                        <select className="form-select form-select-sm" value={pref} onChange={e => setPref(e.target.value)}>
                            <option value="">すべて</option>
                            {prefs.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                    </div>
                    <div style={{ flex: '1 1 240px' }}>
                        <div className="ohs_label">キーワード</div>
                        <input className="form-control form-control-sm" placeholder="ID・見出し・所在地・店舗・タグ" value={keyword} onChange={e => setKeyword(e.target.value)} />
                    </div>
                    <span className="ohs_note ms-auto">{total} 件</span>
                </div>

                {error && <div className="alert alert-danger py-2 mb-0" style={{ fontSize: '12px' }}>{error}</div>}

                <div className="ohs_table_wrap" ref={scrollRef} onScroll={onScroll}>
                    {loading && shown.length === 0 ? <div className="p-3 text-muted">読み込み中…</div> : (
                        <table className="ohs_table">
                            <thead>
                                <tr>
                                    {['', 'ID', '公開', '種別', '見出し・所在地', 'エリア', '管理店舗', '間取り・構造', '更新'].map(h => <th className="ohs_th" key={h}>{h}</th>)}
                                </tr>
                            </thead>
                            <tbody>
                                {shown.map(h => (
                                    <tr className="ohs_row" key={h.no} onClick={() => setEditing(h)}>
                                        <td className="ohs_td">{h.img_1 ? <img className="ohs_thumb" src={h.img_1} alt="" loading="lazy" /> : <span className="ohs_thumb" />}</td>
                                        <td className="ohs_td" style={{ fontVariantNumeric: 'tabular-nums' }}>{h.id}</td>
                                        <td className="ohs_td"><span className={`ohs_pill ${h.flag === '1' ? 'ohs_pill_on' : 'ohs_pill_off'}`}>{h.flag === '1' ? '公開' : '非公開'}</span></td>
                                        <td className="ohs_td"><span className={`ohs_cat${h.category === 'モデルハウス' ? ' ohs_cat_model' : ''}`}>{h.category}</span></td>
                                        <td className="ohs_td">
                                            <div style={{ fontWeight: 700 }}>{h.title || '（見出しなし）'}</div>
                                            <div className="ohs_sub">{h.name}</div>
                                            {!h.lat_and_long && <div className="ohs_warn"><i className="fa-solid fa-location-dot me-1" />ピン未設定</div>}
                                        </td>
                                        <td className="ohs_td">{h.pref} {h.area}{!h.lg_code && h.area && <div className="ohs_sub">コードなし</div>}</td>
                                        <td className="ohs_td">{h.shop}<div className="ohs_sub">{h.brand}</div></td>
                                        <td className="ohs_td">{[h.plan, h.structure, h.large].filter(v => v && v !== '-').join('・')}</td>
                                        <td className="ohs_td ohs_sub">{h.updated_at ? <>{h.updated_at.slice(0, 10)}<br />{h.updated_by}</> : '—'}</td>
                                    </tr>
                                ))}
                                {hasMore && <tr><td className="ohs_more" colSpan={9}>続きを読み込み中…</td></tr>}
                                {total === 0 && !loading && <tr><td className="ohs_more" colSpan={9}>該当する物件がありません</td></tr>}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {editing && ready && (
                <OwnersHouseEditModal house={editing} shops={meta.shops as ShopOption[]} codes={(meta.codes ?? []) as LgCode[]} categories={categories}
                    brands={(meta.brands ?? []) as string[]} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
            )}
        </div>
    );
};

export default OwnersHouseAdmin;
