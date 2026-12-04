import React, { useMemo, useRef, useState } from 'react';
import { Table, Badge, Button } from 'react-bootstrap';
import apiClient from '../../utils/apiClient';
import { useAmbassadorMaster } from '../header/ambassador/useAmbassadorMaster';
import { asDivision } from '../header/divisions';
import { RankingStyle } from '../rankingUi';
import { DBK_CSS } from '../database/databaseListStyle';
import { SAAS_CONTROL_CSS } from '../saasControlStyle';
import { useListUrlSync } from '../database/listUrl';
import { usePagedList } from '../../shared/hooks/usePagedList';
import { useDebounce } from '../../shared/hooks/useDebounce';
import MonthRangeSelect from '../../shared/ui/MonthRangeSelect';
import DataLoading from '../../shared/ui/DataLoading';
import IntroductorySyncModal from './IntroductorySyncModal';
import type { SyncTarget } from './IntroductorySyncModal';

/**
 * お友達紹介キャンペーンの反響一覧。閲覧と同期処理を行う。
 *
 * ─────────────────────────────────────────────
 * 反響の入り口は **① の PHP**、この画面は **② の Express**。
 *
 *   受付: 登録通知メール → GAS（Gmail監視）→ ① handlers/introductory.php
 *   一覧: GET 'inquiry_introductory_page'（v2.2.349。30件ずつ。下までスクロールすると続き。shared/hooks/usePagedList）
 *         ⚠️ ② に届かないときは予備（POST 'inquiry_introductory' の全件）を画面で同じ条件に絞る（fallback）
 *   同期・判定: POST 'inquiry_introductory'（roll: sync / tag。② のみ）
 * ⚠️ v2.2.349（2026-12-04 の指示）
 *   - header/introductory から components/introductory へ移した
 *   - 期間（開始月・終了月。はじめは今月の5か月前〜今月）を選べる。条件（from・to・filter・shop・keyword）は URL にも出す
 *   - 同期は行の「同期」から小さなモーダル（IntroductorySyncModal）で事業・店舗・担当を選ぶ。行の中の担当の選択はなくした
 *   - 操作部分の見た目は顧客DB（DatabaseOrder.tsx）に合わせた（rk_bar・dbk_bar・target）
 * ─────────────────────────────────────────────
 *
 * ⚠️⚠️ **顧客として登録されるのは「お友達」（紹介された人）である。**
 *   紹介者（registrantName）は既存のオーナー様・社員・業者様であり、
 *   顧客として作ってはいけない。紹介者は備考に残す。
 *
 * ⚠️ お友達の情報は氏名・かな・電話番号しか届かない。
 *   メールアドレス・住所は**紹介者のもの**なので顧客には入れない。
 *   入れるとお友達宛の連絡が紹介者に届く。
 *
 * ⚠️ 同期は顧客テーブルへ INSERT する**取り消せない操作**である。
 *   ・モーダルで店舗を選び、取り込む人と事業を確かめてから押す
 *   ・成功したら即座にボタンを消す（連打で二重に作らせない）
 *   ・サーバー側もトランザクションと sync = 1 の判定で二重実行を防いでいる
 */

type Inquiry = {
    no: number;
    campaignName: string | null;
    /** owner / employee / partner。⚠️ 生の値。表示は referrerLabel を通す */
    referrerType: string | null;
    brand: string | null;
    /** 紹介者。⚠️ この人を顧客として作るのではない */
    registrantName: string | null;
    registrantKana: string | null;
    /** ⚠️ 紹介者のメールアドレス。お友達のものではない */
    mail: string | null;
    companyName: string | null;
    postalCode: string | null;
    /** ⚠️ 紹介者の住所 */
    area: string | null;
    tel: string | null;
    mobile: string | null;
    salesStaff: string | null;
    /** 紹介されたお友達。⚠️ 顧客になるのはこの人 */
    friendName: string | null;
    friendKana: string | null;
    friendTel: string | null;
    friendLineId: string | null;
    note: string | null;
    guideStaff: string | null;
    /** メールの受信日時。'YYYY-MM-DD HH:MM:SS' */
    registered: string | null;
    /** 事業区分。⚠️ 同期先のテーブルがこれで変わる */
    division: string | null;
    shop: string | null;
    staff: string | null;
    sync: number;
    master_data_id: string | null;
    /** 重複客。⚠️ 1 なら sync も 1 だが顧客は作られていない */
    duplicate_tag?: number | null;
    /** ブラックリスト客。⚠️ 1 なら sync も 1 だが顧客は作られていない */
    blacklist_tag?: number | null;
};

type SyncFilter = 'all' | 'unsynced' | 'synced';

/** 同期不要の判定。⚠️ 値は Express の TAG_COLUMNS と対応する */
type TagKey = 'duplicate' | 'blacklist';

const TAG_LABELS: Record<TagKey, string> = {
    duplicate: '重複',
    blacklist: 'ブラックリスト',
};

/**
 * その反響が「本当に顧客として取り込まれた」か。
 *
 * ⚠️⚠️ **`sync` では判定できない。**
 *   重複・ブラックリストの判定を付けた行も `sync = 1` になる
 *   （未同期の一覧から外すため）。顧客は作られていない。
 *   見分けるのは `master_data_id` の有無だけである。
 */
const isImported = (item: Inquiry): boolean => (item.master_data_id ?? '') !== '';

/** 付いている判定。無ければ null */
const tagOf = (item: Inquiry): TagKey | null => {
    if (Number(item.duplicate_tag) === 1) return 'duplicate';
    if (Number(item.blacklist_tag) === 1) return 'blacklist';
    return null;
};

/** ⚠️ 秒まで出すと横に長くなるだけなので日時までにする */
const dateLabel = (value: string | null): string => (value ?? '—').slice(0, 16);

/** 紹介者区分の表示名。GAS の introductoryReferrerTypeMap と対応する */
const REFERRER_LABELS: Record<string, string> = {
    owner: 'オーナー様',
    employee: '社員',
    partner: '業者様',
};

const referrerLabel = (value: string | null): string => {
    const key = (value ?? '').trim();
    return REFERRER_LABELS[key] ?? key;
};

/** 紹介者区分ごとの色。⚠️ 業者様は対応が違うため見分けられるようにする */
const referrerVariant = (value: string | null): string => {
    switch ((value ?? '').trim()) {
        case 'owner': return 'success';
        case 'employee': return 'primary';
        case 'partner': return 'warning';
        default: return 'secondary';
    }
};

/** 'YYYY-MM' を n か月ずらす */
const shiftMonth = (ym: string, n: number): string => {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(y, m - 1 + n, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const THIS_MONTH = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })();
/** 期間のはじめ：今月の5か月前〜今月（2026-12-04 の指示） */
const DEFAULT_FROM = shiftMonth(THIS_MONTH, -5);
/** 期間の選択肢（2025年1月〜今月） */
const MONTHS = (() => { const out: string[] = []; for (let m = '2025-01'; m <= THIS_MONTH; m = shiftMonth(m, 1)) out.push(m); return out; })();
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const FILTERS: SyncFilter[] = ['unsynced', 'synced', 'all'];
const FILTER_LABELS: Record<SyncFilter, string> = { unsynced: '未同期', synced: '同期済み', all: 'すべて' };

/** 全角・半角と空白の差を無視して比較する（⚠️ ② の KEYWORD_SQL と同じ） */
const normalize = (value: string): string => value.replace(/[\s　]/g, '').toLowerCase();

type Counts = { all: number; unsynced: number; synced: number };
type Params = Record<string, string>;

/** 予備（② に届かないとき）：今までの POST の全件を、② と同じ条件で絞る */
const loadFallback = async (p: Params): Promise<{ rows: Inquiry[]; meta: Record<string, unknown> }> => {
    const res = await apiClient.post('', { request: 'inquiry_introductory' });
    if (res.data?.status !== 'ok') throw new Error(res.data?.message ?? 'inquiry_introductory failed');
    const list = (res.data.inquiry ?? []) as Inquiry[];
    const from = `${p.from}-01 00:00:00`;
    const to = `${shiftMonth(p.to, 1)}-01 00:00:00`;
    const key = normalize(p.keyword ?? '');
    const inPeriod = list.filter(i => (i.registered ?? '') >= from && (i.registered ?? '') < to);
    const base = inPeriod.filter(i => (!p.shop || i.shop === p.shop) && (key === '' || normalize([
        i.friendName, i.friendKana, i.friendTel, i.friendLineId, i.registrantName, i.registrantKana, i.mail, i.campaignName, i.salesStaff, i.guideStaff,
    ].filter(Boolean).join(' ')).includes(key)));
    const unsynced = base.filter(i => Number(i.sync) !== 1).length;
    const rows = base.filter(i => (p.filter === 'all' ? true : p.filter === 'synced' ? Number(i.sync) === 1 : Number(i.sync) !== 1));
    return {
        rows,
        meta: { counts: { all: base.length, unsynced, synced: base.length - unsynced }, shops: [...new Set(inPeriod.map(i => i.shop).filter(Boolean))] },
    };
};

const InquiryIntroductory = () => {
    // ⚠️ 開いたときの URL の条件（state の初期値にだけ使う）
    const [init] = useState(() => new URLSearchParams(window.location.search));
    const url = (k: string) => init.get(k) ?? '';
    const [from, setFrom] = useState(MONTH.test(url('from')) ? url('from') : DEFAULT_FROM);
    const [to, setTo] = useState(MONTH.test(url('to')) ? url('to') : THIS_MONTH);
    const [filter, setFilter] = useState<SyncFilter>(FILTERS.includes(url('filter') as SyncFilter) ? url('filter') as SyncFilter : 'unsynced');
    const [shopFilter, setShopFilter] = useState(url('shop'));
    const keyword = useDebounce(url('keyword'), 300);

    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [syncTarget, setSyncTarget] = useState<SyncTarget | null>(null);
    const [syncing, setSyncing] = useState(false);
    /** 判定を保存中の行番号 */
    const [tagging, setTagging] = useState<number | null>(null);

    // ⚠️ 店舗は show_flag = 1、担当営業は category = 1 かつ当年度（アンバサダー画面と同じマスタ。useAmbassadorMaster.ts）
    const { shopOptionsForDivision, staffOptionsFor, shopOptions, masterError } = useAmbassadorMaster();

    /** ② に送る条件（⚠️ URL にも同じキーで出す。既定と空は出さない） */
    const params = useMemo(() => ({ from, to, filter, shop: shopFilter, keyword: keyword.debouncedValue }), [from, to, filter, shopFilter, keyword.debouncedValue]);
    const urlParams = useMemo(() => {
        const p: Params = {};
        if (from !== DEFAULT_FROM) p.from = from;
        if (to !== THIS_MONTH) p.to = to;
        if (filter !== 'unsynced') p.filter = filter;
        if (shopFilter) p.shop = shopFilter;
        if (keyword.debouncedValue) p.keyword = keyword.debouncedValue;
        return p;
    }, [from, to, filter, shopFilter, keyword.debouncedValue]);
    useListUrlSync(urlParams, 1, 20, []);

    const scrollRef = useRef<HTMLDivElement>(null);
    const paged = usePagedList<Inquiry>({ request: 'inquiry_introductory_page', params, scrollRef, fallback: loadFallback, pageSize: 30 });
    const counts = (paged.meta.counts as Counts | undefined) ?? { all: 0, unsynced: 0, synced: 0 };

    /**
     * 上部の絞り込みに出す店舗（期間の中で反響が届いている店舗）。
     * ⚠️ 並びはマスタ（useAmbassadorMaster の shopOptions。事業区分 → ブランド → id）に合わせる。マスタに無い店舗は末尾に名前順。
     */
    const filterShopOptions = useMemo(() => {
        const seen = new Set<string>((paged.meta.shops as string[] | undefined) ?? []);
        if (shopFilter) seen.add(shopFilter);
        const order = new Map(shopOptions.map((s, i) => [s, i]));
        return [...seen].sort((a, b) => {
            const ia = order.get(a) ?? Number.MAX_SAFE_INTEGER;
            const ib = order.get(b) ?? Number.MAX_SAFE_INTEGER;
            return ia !== ib ? ia - ib : a.localeCompare(b, 'ja');
        });
    }, [paged.meta.shops, shopOptions, shopFilter]);

    /**
     * お友達を顧客として取り込む（モーダルの「同期する」）。
     * ⚠️ 成功後は一覧を読み直さない。その行の sync・担当だけを手元で直す（読み直すと既定の絞り込み＝未同期から消え、押したのに何も起きていないように見える）。
     */
    const handleSync = async (value: { division: string; shop: string; staff: string }) => {
        if (!syncTarget) return;
        setSyncing(true);
        setError('');
        setNotice('');
        try {
            const res = await apiClient.post('', { request: 'inquiry_introductory', roll: 'sync', no: syncTarget.no, ...value });
            if (res.data?.status !== 'ok') {
                setError(res.data?.message ?? '同期に失敗しました。');
                return;
            }
            const no = syncTarget.no;
            paged.patchRows(prev => prev.map(i => (i.no === no
                ? { ...i, sync: 1, master_data_id: res.data.id ?? i.master_data_id, shop: res.data.shop ?? value.shop, staff: res.data.staff ?? value.staff, division: res.data.division ?? value.division }
                : i)));
            setNotice(res.data.message ?? `${syncTarget.friendName}様を取り込みました。`);
            setSyncTarget(null);
        } catch (e: unknown) {
            const message = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
            setError(message ?? '同期に失敗しました。時間をおいて再度お試しください。');
        } finally {
            setSyncing(false);
        }
    };

    /**
     * 「重複」「ブラックリスト」の判定を付け外しする。
     * ⚠️⚠️ **顧客は作られない。** `sync` が 1 になって未同期の一覧から外れるだけで、`master_data_id` は NULL のまま。
     * ⚠️ 同じタグをもう一度押したら外す（トグル）。⚠️ 反転はサーバーに任せず、画面側で `value` を明示して送る（連打・二重送信で結果が変わらない）。
     */
    const handleTag = async (item: Inquiry, tag: TagKey) => {
        const on = tagOf(item) !== tag;
        setTagging(item.no);
        setError('');
        setNotice('');
        try {
            const res = await apiClient.post('', { request: 'inquiry_introductory', roll: 'tag', no: item.no, tag, value: on ? 1 : 0 });
            if (res.data?.status !== 'ok') {
                setError(res.data?.message ?? '判定の保存に失敗しました。');
                return;
            }
            // ⚠️ 一覧は読み直さない（同期と同じ理由）
            paged.patchRows(prev => prev.map(i => (i.no === item.no
                ? { ...i, duplicate_tag: res.data.duplicate_tag, blacklist_tag: res.data.blacklist_tag, sync: res.data.sync }
                : i)));
            setNotice(on
                ? `${item.friendName ?? ''}様 を「${TAG_LABELS[tag]}」として処理済みにしました（顧客は作成していません）。`
                : `${item.friendName ?? ''}様 の判定を解除しました。`);
        } catch (e: unknown) {
            const message = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
            setError(message ?? '判定の保存に失敗しました。');
        } finally {
            setTagging(null);
        }
    };

    return (
        <>
            <RankingStyle />
            <style>{DBK_CSS}</style>
            <style>{SAAS_CONTROL_CSS}</style>
            {/* ⚠️ 左右の余白はここで付ける（全画面のときも、表が画面の端に貼り付かないように） */}
            <div className="content bg-white rk_wrap dbk_wrap ii_page">
                <style>{`
                    .ii_page { display: flex; flex-direction: column; }
                    .ii_page > * { flex-shrink: 0; }
                    .ii_scroll { flex: 1 1 auto; min-height: 240px; overflow: auto; border: 1px solid #e5e7eb; border-radius: 10px; }
                    .ii_filters { display: inline-flex; gap: 4px; }
                    .ii_count { font-size: 12px; color: #6b7280; }
                `}</style>
                {/* 絞り込み（⚠️ 顧客DB と同じ操作カード） */}
                <div className="rk_bar dbk_bar">
                    <div className="m-1 ii_filters" role="group" aria-label="同期の状態">
                        {FILTERS.map(k => (
                            <button key={k} type="button" className={`rk_btn ${filter === k ? '' : 'rk_btn_ghost'}`} aria-pressed={filter === k} onClick={() => setFilter(k)}>
                                {FILTER_LABELS[k]} <span className="ms-1">{counts[k]}</span>
                            </button>
                        ))}
                    </div>
                    <MonthRangeSelect months={MONTHS} start={from} end={to} onChange={(s, e) => { if (s <= e) { setFrom(s); setTo(e); } }} />
                    <div className="m-1">
                        <select className="target" aria-label="担当店舗" value={shopFilter} onChange={(e) => setShopFilter(e.target.value)}>
                            <option value="">担当店舗（すべて）</option>
                            {filterShopOptions.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                    <div className="m-1">
                        <input className="target" placeholder="お友達・紹介者・電話番号で検索" aria-label="検索" value={keyword.inputValue} onChange={keyword.onChange} />
                    </div>
                    <button type="button" className="rk_btn rk_btn_ghost m-1" onClick={paged.reload}><i className="fa-solid fa-rotate me-1" aria-hidden="true" />再読込</button>
                    <span className="ii_count m-1">該当 <b className="text-primary">{paged.total.toLocaleString()}</b> 件{paged.loading && <DataLoading variant="inline" />}</span>
                    {/* ⚠️ 未同期が残っていることが一目で分かるようにする（取り込み漏れは追客漏れに直結する） */}
                    {counts.unsynced > 0 && <Badge bg="warning" text="dark" className="m-1" style={{ fontSize: '12px' }}>未同期 {counts.unsynced} 件</Badge>}
                </div>

                {(error !== '' || paged.error !== '') && (
                    <div className="alert alert-danger d-flex align-items-start gap-2 mt-2" style={{ fontSize: '13px' }}>
                        <i className="fa-solid fa-triangle-exclamation mt-1" aria-hidden="true" />
                        <span className="flex-grow-1">{error || paged.error}</span>
                        {error !== '' && <button type="button" onClick={() => setError('')} className="btn-close flex-shrink-0" aria-label="閉じる" />}
                    </div>
                )}
                {/* ⚠️ マスタの取得失敗は反響の取得失敗とは別に出す */}
                {masterError !== '' && (
                    <div className="alert alert-warning mt-2" style={{ fontSize: '13px' }}>{masterError}（担当店舗・担当営業を選べません）</div>
                )}
                {notice !== '' && (
                    <div className="alert alert-success d-flex align-items-start gap-2 mt-2" style={{ fontSize: '13px' }}>
                        <i className="fa-solid fa-circle-check mt-1" aria-hidden="true" />
                        <span className="flex-grow-1">{notice}</span>
                        <button type="button" onClick={() => setNotice('')} className="btn-close flex-shrink-0" aria-label="閉じる" />
                    </div>
                )}

                <div className="ii_scroll mt-2" ref={scrollRef} onScroll={paged.onScroll}>
                    <Table hover bordered className="mb-0 align-middle text-nowrap" style={{ fontSize: '12px', minWidth: '1800px' }}>
                        <thead className="bg-light" style={{ position: 'sticky', top: 0, zIndex: 2 }}>
                            <tr>
                                <th className="bg-light text-center" style={{ width: '130px' }}>同期</th>
                                <th className="bg-light" style={{ width: '120px' }}>受付日時</th>
                                {/* ⚠️ 顧客になるのはお友達。紹介者と並べる順序を入れ替えないこと */}
                                <th className="bg-light" style={{ width: '150px' }}>お友達（顧客）</th>
                                <th className="bg-light" style={{ width: '140px' }}>お友達ふりがな</th>
                                <th className="bg-light" style={{ width: '130px' }}>お友達電話</th>
                                <th className="bg-light" style={{ width: '130px' }}>お友達LINE ID</th>
                                <th className="bg-light" style={{ width: '90px' }}>紹介者区分</th>
                                <th className="bg-light" style={{ width: '150px' }}>紹介者</th>
                                <th className="bg-light" style={{ width: '190px' }}>紹介者メール</th>
                                <th className="bg-light" style={{ width: '120px' }}>希望営業</th>
                                <th className="bg-light" style={{ width: '90px' }}>事業区分</th>
                                <th className="bg-light" style={{ width: '150px' }}>担当店舗</th>
                                <th className="bg-light" style={{ width: '150px' }}>担当営業</th>
                                <th className="bg-light" style={{ width: '260px' }}>ご希望内容</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paged.rows.map(item => {
                                // ⚠️⚠️ 「顧客として取り込まれたか」は sync では判定できない（重複・ブラックリストも sync = 1）。master_data_id で見る
                                const imported = isImported(item);
                                const tag = tagOf(item);
                                const isSynced = Number(item.sync) === 1;
                                const busy = tagging === item.no || (syncing && syncTarget?.no === item.no);
                                return (
                                    <tr key={item.no} className={isSynced ? 'text-muted' : ''} data-no={item.no}>
                                        <td className="text-center">
                                            {imported ? (
                                                <Badge bg="primary" className="fw-normal" title={item.master_data_id ?? ''}>同期済み</Badge>
                                            ) : (
                                                <div className="d-flex flex-column align-items-stretch gap-1">
                                                    {/* ⚠️ 判定が付いていても押せるままにする。押すと判定が外れて未同期へ戻る（顧客は作られない） */}
                                                    <Button size="sm" variant={tag !== null ? 'outline-primary' : 'primary'} style={{ fontSize: '11px' }} disabled={busy}
                                                        title={tag !== null ? `「${TAG_LABELS[tag]}」の判定を解除して未同期に戻す` : '店舗と担当を選んで、お友達を顧客として取り込む'}
                                                        onClick={() => (tag !== null
                                                            ? void handleTag(item, tag)
                                                            : setSyncTarget({ no: item.no, friendName: item.friendName ?? '', registrantName: item.registrantName ?? '', division: item.division, shop: item.shop, staff: item.staff }))}>
                                                        {busy ? '処理中…' : tag !== null ? '解除' : '同期'}
                                                    </Button>
                                                    {/* ⚠️ 同期不要の判定。顧客は作らず、未同期の一覧から外すだけ */}
                                                    <div className="d-flex gap-1">
                                                        {(['duplicate', 'blacklist'] as TagKey[]).map(key => (
                                                            <button key={key} type="button" disabled={busy}
                                                                className={`flex-fill border rounded px-1 ${tag === key ? 'bg-secondary text-white border-secondary' : 'bg-white text-secondary border-secondary-subtle'}`}
                                                                style={{ fontSize: '9px', lineHeight: '1.5' }}
                                                                title={tag === key ? 'もう一度押すと解除します' : `「${TAG_LABELS[key]}」として処理済みにする（顧客は作成しません）`}
                                                                onClick={() => void handleTag(item, key)}>
                                                                {TAG_LABELS[key]}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </td>
                                        <td>{dateLabel(item.registered)}</td>
                                        <td className="fw-bold text-dark">{item.friendName ?? ''}</td>
                                        <td>{item.friendKana ?? ''}</td>
                                        <td>{item.friendTel ?? ''}</td>
                                        <td>{item.friendLineId ?? ''}</td>
                                        <td>
                                            {/* ⚠️ 業者様経由は謝礼の扱いが違うため見分けられるようにする */}
                                            <Badge bg={referrerVariant(item.referrerType)} className="fw-normal">{referrerLabel(item.referrerType) || '不明'}</Badge>
                                        </td>
                                        <td>
                                            {/* ⚠️ 紹介者は顧客として作られない。備考に残るだけ */}
                                            <span className="text-dark">{item.registrantName ?? ''}</span>
                                            {item.companyName ? <span className="text-muted ms-1" style={{ fontSize: '11px' }}>({item.companyName})</span> : null}
                                        </td>
                                        <td>{item.mail ?? ''}</td>
                                        {/* ⚠️ 紹介者がメールで希望した営業。担当の初期値には使わない（在籍・店舗を確かめずに割り当てると実在しない担当になる） */}
                                        <td>{item.salesStaff ?? ''}</td>
                                        <td>{asDivision(item.division)}</td>
                                        <td>{item.shop ?? ''}</td>
                                        <td>{item.staff ?? ''}</td>
                                        <td style={{ whiteSpace: 'normal' }}>{item.note ?? ''}</td>
                                    </tr>
                                );
                            })}
                            {!paged.loading && paged.rows.length === 0 && (
                                <tr><td colSpan={14} className="text-center text-muted py-5">該当する反響がありません</td></tr>
                            )}
                        </tbody>
                    </Table>
                    {paged.hasMore && <div className="text-center text-muted py-2" style={{ fontSize: 11 }}>下までスクロールすると続きを読み込みます</div>}
                </div>

                <p className="text-muted mt-2 mb-0" style={{ fontSize: '11px' }}>
                    <i className="fa-solid fa-circle-info me-1" aria-hidden="true" />
                    反響はお友達紹介キャンペーンの登録通知メールから自動で届きます（同じメールが複数通届きますが、重複は自動で除かれます）。
                    <br />
                    ⚠️ 「同期」で顧客として登録されるのは<strong>お友達（紹介された人）</strong>です。紹介者は備考に残ります。
                    お友達の情報は氏名・ふりがな・電話番号のみで、<strong>メールアドレスと住所は紹介者のもの</strong>なので顧客には入れません。
                    <br />
                    「同期」を押すと、事業・担当店舗・担当営業を選ぶ画面が開きます。担当営業を空にすると「店舗名 管理」が担当になります。販促媒体は「紹介」になります。⚠️ この操作は取り消せません。
                    <br />
                    「重複」「ブラックリスト」は<strong>顧客を作らずに処理済みにする</strong>印です（未同期の一覧から外れます）。押し間違えたら「解除」で戻せます。
                </p>
            </div>
            <IntroductorySyncModal target={syncTarget} busy={syncing} onHide={() => setSyncTarget(null)} onSync={(v) => void handleSync(v)}
                shopOptionsForDivision={shopOptionsForDivision} staffOptionsFor={staffOptionsFor} />
        </>
    );
};

export default InquiryIntroductory;
