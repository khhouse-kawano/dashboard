import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Table } from 'react-bootstrap';
// ⚠️ listUtils は list/ に残している（ListOrder / ListKaeru / ListResale も使っており、移すと影響が広い）
import { positions, formatToYYYYMMDD } from '../list/listUtils';
import apiClient from '../../utils/apiClient';
import { generateULID } from '../../utils/createULID';
import { thisYear } from '../../utils/thisYear';
import AuthContext from '../../context/AuthContext';
import { filterReportShops, sortShops, MasterShop } from '../header/ambassador/useAmbassadorMaster';
import { syncCategoryOfShop } from '../header/divisions';
import { RankingStyle } from '../rankingUi';
import { DBK_CSS } from '../database/databaseListStyle';
import { SAAS_CONTROL_CSS } from '../saasControlStyle';
import { useListUrlSync } from '../database/listUrl';
import { usePagedList } from '../../shared/hooks/usePagedList';
import DataLoading from '../../shared/ui/DataLoading';
import EventEditModal from './EventEditModal';
import type { EditField, EditTarget } from './EventEditModal';

/**
 * イベント予約1件。
 *
 * ⚠️ 2つの経路で作られる。
 *     1. LPのフォーム（おうちづくりフェスタ2026）・フォーム作成のフォーム → ② Express
 *     2. 受付での手入力（既存の運用）
 *   `title` でイベントを区別している。
 *
 * ⚠️ **編集できるのは7項目だけ**（name / phone / mail / check_in_time / check_out_time / staff / remarks。EventEditModal.tsx）。
 *   それ以外は来場者本人が入力した原本であり、社内で書き換えると「本当は何と入力されたのか」が分からなくなる（2026-09-07）。
 *   サーバー側（listAction/list_event.php・② features/list/event.ts）でも同じ制限を掛けている。
 */
type CustomerData = {
    no: number | string;
    id: string;
    time: string;
    date: string;
    name: string;
    /** ふりがな。⚠️ LPのフォームから届いた予約にのみ入る */
    kana: string;
    zip: string;
    address: string;
    street: string;
    phone: string;
    mail: string;
    /** 世帯情報（age・adult・child・house）。⚠️ 手入力で作られた行にしか入らない。house（賃貸／持ち家）は行の色にも使う */
    age: string;
    adult: string;
    child: string;
    house: string;
    /** きっかけ */
    medium: string;
    /** 事前質問。⚠️ 本人の入力 */
    question: string;
    interview: string;
    /** マイホームのご検討。⚠️ カンマ区切り。LPのフォームから届いた予約にのみ入る */
    request: string;
    area: string;
    /** 建築予定地（v2.2.298）。⚠️ フォーム作成で作ったフォームから届いた予約にだけ入る。列追加前の行は NULL */
    site: string | null;
    /** 予約を受け付けた日時。⚠️ 手入力で作られた行には入らない */
    reserved_at: string | null;
    check_in_time: string | null;
    check_out_time: string | null;
    remarks: string;
    /** 担当スタッフ（v2.2.171）。⚠️ 自由入力。⚠️ 列追加前の行・未入力は NULL */
    staff: string | null;
    title: string;
    shop: string;
    sync: number | null;
};

type Staff = {
    name: string;
    shop: string;
    period: string;
    position: string;
    rank: string | number;
};

/** 集計表と日付・時間の選択肢の元（② の basis。⚠️ イベントを選んでいないときは date・time だけ） */
type Basis = Pick<CustomerData, 'date' | 'time'> & Partial<Pick<CustomerData, 'interview' | 'request'>>;

const brands: Record<string, string> = {
    'KH': '国分ハウジング',
    'DJ': 'デイジャストハウス',
    'なご': 'なごみ工務店',
    '2L': 'ニーエルホーム',
    'JH': 'ジャスフィーホーム',
    'FH': 'フルコミホーム',
    'PG': 'PG HOUSE'
};

/**
 * 相談意向のある来場者と判定する `interview` の値。
 *
 * ⚠️ 部分一致（includes）で判定してよい。似た値と衝突しないことを実データで確認済み。
 *   `interview` には「注文住宅の相談」「中古住宅の相談」もあるが、これらは
 *   **「住宅の相談」であって「住宅相談」を含まない**（「の」が入る）。
 *
 * ⚠️ 完全一致にはしないこと。`interview` はカンマ区切りの複数選択で、
 *   実データは「住宅相談,資金・ローン相談,キッチンカー,マルシェ,…」のように連なる。
 *
 * ⚠️ 選択肢はイベントごとに違う（LPのフォームと旧イベントで別物）。
 *   将来この文言が変わったら、ここを直すこと。
 */
const CONSULTATION_KEYWORDS = ['住宅相談', '資金・ローン相談'];

/**
 * 相談意向のある行か。**どちらか一方でも満たせば真（OR）。**
 *
 * ⚠️ AND ではない。ロジックを変えるときは注意。
 *   ローカルの実データでは `request` が入っている行が2件しか無く、
 *   その2件はどちらも `interview` 側にも該当するため、
 *   **AND と OR で件数の差が出ず、テストでは違いに気づけない。**
 *   本番では `request` 未入力でも相談内容だけで着色される行が出る。
 */
const hasConsultationIntent = (item: CustomerData): boolean => {
    const interview = item.interview || '';
    if (CONSULTATION_KEYWORDS.some(keyword => interview.includes(keyword))) return true;

    /**
     * マイホームのご検討（`request`）が入力済みか。
     * ⚠️ 空文字・NULL は「未入力」。LPのフォーム由来の予約にしか入らない。
     * ⚠️ trim している。空白だけの値は未入力として扱う（表示側も空を落としており、そちらと揃える）。
     */
    return (item.request || '').trim() !== '';
};

/**
 * 行の配色。
 * inline style では .table のセル背景に負けるため Bootstrap の配色クラスを使用。
 *
 * ⚠️⚠️ **判定の順序に意味がある。先に返した色が勝つ。**
 *
 *   1. sync === 1（同期済み）が最優先。顧客取込の済み／未済は作業判断に直結するため、
 *      相談意向の色で塗り潰さないこと。
 *   2. house（賃貸／持ち家）は既存の挙動をそのまま残す。
 *   3. 相談意向は最後。⚠️ **意図的に一番弱くしている。**
 *      ここより上に置くと、既に色が付いている行の色が変わってしまう。
 *
 * ⚠️ 2 と 3 は実質ぶつからない。`house` は手入力の行にしか入らず、
 *   `interview` / `request` が埋まる LP フォーム由来の行は `house` が全件空である
 *   （2026-09-10 時点の実データで確認）。順序は将来の値の追加に対する保険。
 */
const getRowClass = (item: CustomerData) => {
    if (Number(item.sync) === 1) return 'table-primary';
    const house = item.house || '';
    if (house.includes('賃貸')) return 'table-info';
    if (house.includes('持ち家')) return 'table-warning';
    // ⚠️ 上の3色（青・水色・黄）と区別が付く薄い色にする
    if (hasConsultationIntent(item)) return 'table-success';
    return '';
};

// 顧客取込(insert)用のペイロードを生成
const createSyncPayload = (item: CustomerData): Record<string, string> => ({
    id: generateULID(),
    customer_contacts_name: item.name || '',
    full_address: `${item.address || ''}${item.street || ''}`,
    /**
     * 反響取得日。
     *
     * ⚠️⚠️ **`reserved_at`（予約を受け付けた日時）を入れる**（2026-09-28 の指示）。
     *   ⚠️ それまでは `check_in_time`（来場した日時）を入れていた。
     *   ⚠️ ⚠️ **反響取得日は「問い合わせが来た日」**なので、予約日のほうが正しい。
     *
     * ⚠️ `reserved_at` は ⚠️ **手入力で作られた行には入らない**（実測で203件中89件が空）。
     *   ⚠️ ⚠️ **空のときは従来どおり `check_in_time` を使う。**
     *     ⚠️ ここを空で入れると、⚠️ **反響一覧にも推移にも出てこない顧客**ができる。
     *
     * ⚠️ `formatToYYYYMMDD` は `YYYY/MM/DD`（0埋めあり）を返す。
     *   ⚠️⚠️ **スラッシュ区切りであること。** ハイフンだと画面の集計から漏れる。
     */
    step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99:
        formatToYYYYMMDD(item.reserved_at) || formatToYYYYMMDD(item.check_in_time),
    customer_contacts_mobile_phone_number: item.phone || '',
    customer_contacts_email: item.mail || '',
    postal_code: item.zip || '',
    sales_promotion_name: 'イベント',
    customized_input_01JRCT12N9X24PCQ5QZPAYKB93: item.title || '',
    status: '見込み',
    // ⚠️ v2.2.298 建築予定地（site）があればそれを入れる。⚠️ 無い予約は今までどおり希望エリア（area）
    planned_construction_site: item.site || item.area || '',
    brand: brands[(item.shop || '').slice(0, 2)] || ''
});

/**
 * 来場予定時間の表記をそろえる（v2.2.166）。
 *
 * ⚠️⚠️ **`event_db.time` は「10:00」と「10:00~」が混在している**（イベントによって書き方が違う）。
 *   ⚠️ 2026-10-06 の確認で ⚠️ **末尾の「~」を外して同じ時刻として扱う**ことにした。
 *   ⚠️ 選択肢・絞り込みの ⚠️ **両方でこの関数を通すこと**（片方だけだと選んでも出てこない）。
 *   ⚠️ v2.2.350: 絞り込みは ② の TIME_SQL（features/list/event.ts）。⚠️ ここと同じ規則にすること。
 * ⚠️ 全角の「〜」「～」も外す。⚠️ 表の表示は元の値のまま（⚠️ 原本は書き換えない）。
 */
const normalizeTime = (value: string | null | undefined): string =>
    String(value ?? '').trim().replace(/[~〜～]+$/, '').trim();

/**
 * 時刻の並び順（分）。
 * ⚠️ 文字のまま並べると ⚠️ **「9:00」が「14:00」より後ろ**になる。⚠️ 時刻として並べる。
 * ⚠️ 読めない値は最後に回す。
 */
const timeOrder = (value: string): number => {
    const m = value.match(/^(\d{1,2}):(\d{2})/);
    return m ? Number(m[1]) * 60 + Number(m[2]) : Number.MAX_SAFE_INTEGER;
};

/** カンマ区切りの値を分ける（相談内容 interview・検討内容 request）。⚠️ 空は落とす */
const splitValues = (value: string | null | undefined): string[] =>
    String(value ?? '').split(',').map(v => v.trim()).filter(v => v !== '');

/** ⚠️ 集計表で、空の日付・時間をまとめる見出し */
const UNSET_LABEL = '未設定';

/**
 * 値 → 件数 を、件数の多い順に並べた見出しにする。
 * ⚠️ 同数のときは名前の順（⚠️ 並びが毎回変わらないように）。
 */
const rankByCount = (counts: Map<string, number>): string[] =>
    [...counts.entries()].sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0], 'ja')).map(([key]) => key);

const isVisitedRow = (item: CustomerData): boolean => (item.check_in_time ?? '') !== '';

type Params = Record<string, string>;

/**
 * 表の中で編集できる7項目（⚠️ フォーカスが外れたら保存。モーダル EventEditModal.tsx の項目と同じ）。
 * ⚠️ それ以外は来場者本人が入力した原本なので表示のみ（2026-09-07）。サーバー側（list_event.php・② features/list/event.ts）も同じ制限。
 */
const INLINE_FIELDS: EditField[] = ['name', 'phone', 'mail', 'check_in_time', 'check_out_time', 'staff', 'remarks'];

/** 極限まで高さを削るための入力欄（⚠️ 今までの表と同じ） */
const compactInputStyle: React.CSSProperties = {
    width: '100%',
    padding: '2px 4px',
    fontSize: '10px',
    border: '1px solid #ced4da',
    borderRadius: '4px',
    outline: 'none',
    boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.05)',
    height: '24px',
};

/**
 * 表の列（⚠️ 並びは今までの表のまま）。
 * ⚠️ v2.2.350（2026-12-04 の指示）: 列ごとに表示を切り替えられる（上のチェックボックス。columnVisible）。
 *   ⚠️ hidden: true の列は、はじめはチェックを外して描かない（世帯情報・相談内容・ご検討・きっかけ・希望エリア・建築予定地・チェックイン・チェックアウト・事前質問）。
 *   ⚠️ 「同期」は切り替えない（編集と同期のモーダルを開くボタンがあるため）。
 */
type ColumnKey = 'sync' | 'schedule' | 'name' | 'phone' | 'mail' | 'zip' | 'address' | 'household' | 'interview' | 'request'
    | 'medium' | 'area' | 'site' | 'check_in_time' | 'check_out_time' | 'question' | 'staff' | 'remarks';
const COLUMNS: { key: ColumnKey; label: string; width: number; hidden?: boolean; fixed?: boolean }[] = [
    { key: 'sync', label: '同期', width: 110, fixed: true },
    { key: 'schedule', label: '来場予定', width: 110 },
    { key: 'name', label: 'お名前', width: 110 },
    { key: 'phone', label: '電話番号', width: 100 },
    { key: 'mail', label: 'メールアドレス', width: 180 },
    { key: 'zip', label: '郵便番号', width: 80 },
    { key: 'address', label: '住所', width: 220 },
    { key: 'household', label: '世帯情報', width: 200, hidden: true },
    { key: 'interview', label: '相談内容', width: 220, hidden: true },
    { key: 'request', label: 'ご検討', width: 160, hidden: true },
    { key: 'medium', label: 'きっかけ', width: 100, hidden: true },
    { key: 'area', label: '希望エリア', width: 120, hidden: true },
    { key: 'site', label: '建築予定地', width: 120, hidden: true },
    { key: 'check_in_time', label: 'チェックイン', width: 130, hidden: true },
    { key: 'check_out_time', label: 'チェックアウト', width: 130, hidden: true },
    { key: 'question', label: '事前質問', width: 180, hidden: true },
    { key: 'staff', label: '担当スタッフ', width: 120 },
    { key: 'remarks', label: '備考欄', width: 180 },
];
const DEFAULT_VISIBLE = Object.fromEntries(COLUMNS.map(c => [c.key, !c.hidden])) as Record<ColumnKey, boolean>;

/**
 * 予備（② に届かないとき）：今までの POST（list / event の load）の全件を、② と同じ条件で絞る。
 * ⚠️ 並び・選択肢・basis も ② の event_list_page と同じ形にする（画面は serverMode を気にしない）。
 */
const makeFallback = (category: string) => async (p: Params): Promise<{ rows: CustomerData[]; meta: Record<string, unknown> }> => {
    const res = await apiClient.post('', { request: 'list', roll: 'event', function: 'load', category, _t: Date.now() });
    const data = (res.data?.summary ?? []) as CustomerData[];
    const sorted = [...data].sort((a, b) => Number(b.no) - Number(a.no));
    const rows = sorted.filter(item =>
        (!p.title || (item.title || '') === p.title) &&
        (!p.shop || (item.shop || '') === p.shop) &&
        (!p.date || (item.date || '').trim() === p.date) &&
        (!p.time || normalizeTime(item.time) === p.time) &&
        (!p.visited || (p.visited === '1' ? isVisitedRow(item) : !isVisitedRow(item))));
    const events = [...new Set(sorted.map(item => item.title).filter(Boolean))];
    const shops = [...new Set(data.map(item => item.shop).filter(Boolean))].sort();
    const basis = p.title ? data.filter(item => (item.title || '') === p.title) : data;
    return {
        rows,
        meta: { all: data.length, events, shops, basis, staff: res.data?.staff ?? [], shopMaster: res.data?.shop ?? [] },
    };
};

/** URL・② に送るキー（⚠️ 同じ名前にする） */
const KEYS = ['title', 'shop', 'date', 'time', 'visited'] as const;
type Key = typeof KEYS[number];

/**
 * 集客イベントの反響一覧（左のメニュー・ヘッダーの「集客イベント → 反響一覧」）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ v2.2.350（2026-12-04 の指示）
 *   - header/event から components/event へ移した
 *   - 読み込みは GET 'event_list_page'（30件ずつ。下までスクロールすると続き。shared/hooks/usePagedList）。
 *     ⚠️ ② に届かないときは予備（POST list / event の load の全件）を画面で同じ条件に絞る（makeFallback）
 *   - 条件（title・shop・date・time・visited）は URL にも出す（再読み込み・共有で同じ一覧）
 *   - 見た目は反響一覧（list/ListOrder.tsx）に合わせた（操作カード rk_bar・dbk_bar、集計表・一覧は lo_ と同じ枠・縞・罫線）
 *   - 表の列と表の中の編集（7項目。フォーカスが外れたら保存）は今までどおり（2026-12-04 の指示で、いったん外したものを戻した）
 *   - 行の同期のボタンで、編集と同期のモーダル（EventEditModal.tsx）が開く（今までの「担当営業の選択」のモーダルの代わり）
 * ⚠️ QRコードの読み取り（受付）は 2026-09-07 にこの画面から外した（スタッフのスマホで kh-house.jp/festa/reservation/?id=... を開く。
 *   サーバー側の実装は backend-express/src/features/event/checkin.ts）。
 * ─────────────────────────────────────────────
 */
const EventList = () => {
    const { category } = useContext(AuthContext);
    // ⚠️ 開いたときの URL の条件（state の初期値にだけ使う）
    const [init] = useState(() => new URLSearchParams(window.location.search));
    const [filters, setFilters] = useState<Record<Key, string>>(
        () => Object.fromEntries(KEYS.map(k => [k, init.get(k) ?? ''])) as Record<Key, string>
    );
    const [target, setTarget] = useState<CustomerData | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const rowRefs = useRef<{ [id: string]: { [field: string]: HTMLInputElement | HTMLTextAreaElement | null } }>({});
    /** 表に出す列（チェックボックス）。⚠️ はじめは COLUMNS の hidden の列を外す */
    const [columnVisible, setColumnVisible] = useState<Record<ColumnKey, boolean>>(DEFAULT_VISIBLE);
    const toggleColumn = (key: ColumnKey) => setColumnVisible(prev => ({ ...prev, [key]: !prev[key] }));
    const visibleColumns = useMemo(() => COLUMNS.filter(c => columnVisible[c.key]), [columnVisible]);

    /** ② に送る条件（⚠️ URL にも同じキーで出す。空は出さない） */
    const params = useMemo(() => {
        const p: Params = {};
        KEYS.forEach(k => { if (filters[k] !== '') p[k] = filters[k]; });
        return p;
    }, [filters]);
    useListUrlSync(params, 1, 20, []);

    const fallback = useMemo(() => makeFallback(category), [category]);
    const scrollRef = useRef<HTMLDivElement>(null);
    const paged = usePagedList<CustomerData>({ request: 'event_list_page', params, scrollRef, fallback, pageSize: 30 });

    const setFilter = (key: Key, value: string) => setFilters(prev => ({ ...prev, [key]: value }));
    /**
     * イベントを選び直したとき。
     * ⚠️⚠️ **来場予定日・時間も戻す。** ⚠️ 選択肢がイベントごとに変わるため、
     *   ⚠️ 残すと ⚠️ **選択肢に無い値で絞り込まれ、select の表示（未選択）と一覧（0件）が食い違う。**
     */
    const changeEvent = (value: string) => setFilters(prev => ({ ...prev, title: value, date: '', time: '' }));

    const events = useMemo(() => (paged.meta.events as string[] | undefined) ?? [], [paged.meta.events]);
    const shops = useMemo(() => (paged.meta.shops as string[] | undefined) ?? [], [paged.meta.shops]);
    const basis = useMemo(() => (paged.meta.basis as Basis[] | undefined) ?? [], [paged.meta.basis]);

    /**
     * 来場予定日・時間の選択肢（v2.2.166）。
     * ⚠️ ⚠️ **選んでいるイベントの予約から作る**（② の basis）。⚠️ 他のイベントにしか無い日付・時間を出さない。イベント未選択なら全予約から。
     * ⚠️ 空の値は出さない（⚠️ 手入力の行は date が空のことがある）。
     * ⚠️ 日付は「YYYY/MM/DD(曜)」なので文字の順で日付順になる。⚠️ 時間は timeOrder で並べる。
     */
    const dateArray = useMemo(
        () => Array.from(new Set(basis.map(item => (item.date || '').trim()).filter(value => value !== ''))).sort(),
        [basis]
    );
    const timeArray = useMemo(
        () => Array.from(new Set(basis.map(item => normalizeTime(item.time)).filter(value => value !== '')))
            .sort((a, b) => timeOrder(a) - timeOrder(b) || a.localeCompare(b)),
        [basis]
    );

    /**
     * イベントの集計表（2026-10-06 追加）。⚠️ イベントを選んでいるときだけ。
     *
     *   行 … 来場予定日（⚠️ 空の日付は「未設定」の行）＋ 合計
     *   列 … 予約数 ｜ 来場予定時間ごと（normalizeTime 済み・早い順）｜ 相談内容の値ごと ｜ 検討内容の値ごと
     *
     * ⚠️⚠️ **数えるのはそのイベントの全予約**（2026-10-06 の確認）。
     *   ⚠️ 店舗・日付・時間・来場状況の絞り込みには ⚠️ **影響されない**（⚠️ ② の basis はイベントだけで絞った全予約）。
     * ⚠️ 相談内容・検討内容は ⚠️ **1人が複数選べる**。⚠️ 列の合計は予約数を超えることがある。
     * ⚠️ 値ごとの列は ⚠️ **人数の多い順**（⚠️ イベントごとに選択肢が違うので、固定の順にしない）。
     */
    const summaryTable = useMemo(() => {
        if (filters.title === '') return null;

        const hasUnsetDate = basis.some(item => (item.date || '').trim() === '');
        const hasUnsetTime = basis.some(item => normalizeTime(item.time) === '');
        const dates = hasUnsetDate ? [...dateArray, UNSET_LABEL] : dateArray;
        const times = hasUnsetTime ? [...timeArray, UNSET_LABEL] : timeArray;

        const interviewTotal = new Map<string, number>();
        const requestTotal = new Map<string, number>();
        basis.forEach(item => {
            splitValues(item.interview).forEach(v => interviewTotal.set(v, (interviewTotal.get(v) ?? 0) + 1));
            splitValues(item.request).forEach(v => requestTotal.set(v, (requestTotal.get(v) ?? 0) + 1));
        });
        const interviews = rankByCount(interviewTotal);
        const requests = rankByCount(requestTotal);

        type Line = { total: number; time: Map<string, number>; interview: Map<string, number>; request: Map<string, number> };
        const emptyLine = (): Line => ({ total: 0, time: new Map(), interview: new Map(), request: new Map() });
        const lines = new Map<string, Line>(dates.map(d => [d, emptyLine()]));
        const sum = emptyLine();
        const add = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1);

        basis.forEach(item => {
            const line = lines.get((item.date || '').trim() || UNSET_LABEL);
            if (!line) return;
            const time = normalizeTime(item.time) || UNSET_LABEL;
            [line, sum].forEach(t => {
                t.total += 1;
                add(t.time, time);
                splitValues(item.interview).forEach(v => add(t.interview, v));
                splitValues(item.request).forEach(v => add(t.request, v));
            });
        });

        return { dates, times, interviews, requests, lines, sum };
    }, [filters.title, basis, dateArray, timeArray]);

    /**
     * 同期の担当店舗の選択肢。
     * ⚠️⚠️ **既存の `filterReportShops` / `sortShops` をそのまま使う**（header/ambassador/useAmbassadorMaster.ts）。
     *   ⚠️ 絞り込み: `report_flag = 1`（⚠️ 管理用の擬似店舗を外す）／並び替え: 事業区分 → ブランド → id。⚠️ 規則を写さないこと。
     * ⚠️ 事業区分では絞っていない（指示）。⚠️ イベントには複数ブランドの来場者が混ざる。
     */
    const shopMaster = useMemo(() => (paged.meta.shopMaster as MasterShop[] | undefined) ?? [], [paged.meta.shopMaster]);
    const shopOptions = useMemo(() => {
        const names: string[] = [];
        sortShops(filterReportShops(shopMaster)).forEach(s => {
            const name = (s.shop ?? '').trim();
            if (name !== '' && !names.includes(name)) names.push(name);
        });
        return names;
    }, [shopMaster]);

    /** 担当営業（当年度・rank 1・役職の順）。⚠️ 今までの画面と同じ条件 */
    const staffArray = useMemo(() => {
        const positionIndex = (position: string) => {
            const index = positions.indexOf(position);
            return index === -1 ? positions.length : index;
        };
        return ((paged.meta.staff as Staff[] | undefined) ?? [])
            .filter(s => String(s.period) === String(thisYear) && Number(s.rank) === 1)
            .sort((a, b) => positionIndex(a.position) - positionIndex(b.position));
    }, [paged.meta.staff]);
    /** 選んだ店舗のスタッフ ＋「〇〇店 管理」 */
    const staffOptionsFor = useMemo(
        () => (shop: string) => [...staffArray.filter(s => s.shop === shop).map(s => s.name), `${shop} 管理`],
        [staffArray]
    );

    /** 画面で直した行を、一覧とモーダルの両方に反映する（⚠️ 読み直さない。読み直すと絞り込みで行が消えることがある） */
    const patchItem = (id: string, patch: Partial<CustomerData>) => {
        paged.patchRows(prev => prev.map(item => (item.id === id ? { ...item, ...patch } : item)));
        setTarget(prev => (prev && prev.id === id ? { ...prev, ...patch } : prev));
    };

    const updateFields = async (id: string, fields: Record<string, string | number>): Promise<boolean> => {
        const res = await apiClient.post('', { id, request: 'list', roll: 'event', function: 'update', category, ...fields });
        return res.data?.status === 'success';
    };

    /**
     * 読み込み・モーダルの保存で行が変わったら、表の入力欄（defaultValue）にも反映する。
     * ⚠️ 入力欄として描いている7項目だけを書くこと（表示のみの項目は ref が無い）。
     */
    useEffect(() => {
        paged.rows.forEach(item => {
            const refs = rowRefs.current[item.id];
            if (!refs) return;
            INLINE_FIELDS.forEach(field => {
                const el = refs[field];
                const value = String(item[field] ?? '');
                if (el && el.value !== value) el.value = value;
            });
        });
    }, [paged.rows]);

    const setRef = (id: string, field: EditField) => (el: HTMLInputElement | HTMLTextAreaElement | null) => {
        if (!rowRefs.current[id]) rowRefs.current[id] = {};
        rowRefs.current[id][field] = el;
    };

    /** 表の中の編集：フォーカスが外れたら、変わっていれば保存する（⚠️ 今までどおり。失敗はコンソールに出す） */
    const handleBlur = (item: CustomerData, field: EditField) => {
        const el = rowRefs.current[item.id]?.[field];
        if (!el || el.value === String(item[field] ?? '')) return;
        const value = el.value;
        patchItem(item.id, { [field]: value });
        updateFields(item.id, { [field]: value }).catch(e => console.error(e));
    };

    /** モーダルの「保存」（⚠️ 変えた項目だけ） */
    const handleSave = async (changed: Partial<Record<EditField, string>>) => {
        if (!target) return;
        setBusy(true);
        setError('');
        setNotice('');
        try {
            if (!(await updateFields(target.id, changed))) {
                setError('保存に失敗しました。');
                return;
            }
            patchItem(target.id, changed);
            setNotice(`${changed.name ?? target.name} 様の内容を保存しました。`);
        } catch (e) {
            console.error(e);
            setError('保存に失敗しました。時間をおいて再度お試しください。');
        } finally {
            setBusy(false);
        }
    };

    /** モーダルの「同期する」（顧客DBへ取り込む）。⚠️ 取り込み先は選んだ店舗の事業区分（divisions.ts の syncCategoryOfShop） */
    const handleSync = async (shop: string, staff: string) => {
        if (!target) return;
        setBusy(true);
        setError('');
        setNotice('');
        try {
            const res = await apiClient.post('', {
                ...createSyncPayload(target),
                in_charge_user: staff,
                // ⚠️⚠️ **選び直した店舗を使う。** ⚠️ `target.shop` は空のことがある
                in_charge_store: shop,
                request: 'list',
                roll: 'insert',
                category: syncCategoryOfShop(shop, shopMaster),
            });
            if (res.data?.status !== 'success') {
                setError('同期に失敗しました。');
                return;
            }
            await updateFields(target.id, { sync: 1 });
            patchItem(target.id, { sync: 1 });
            setNotice(`${target.name} 様を ${shop}（${staff}）の顧客として取り込みました。`);
            setTarget(null);
        } catch (e) {
            console.error(e);
            setError('同期に失敗しました。');
        } finally {
            setBusy(false);
        }
    };

    /** モーダルに渡す行（⚠️ useMemo にする。描くたびに作り直すと、モーダルが入力中の値を行の値に戻してしまう） */
    const editTarget = useMemo<EditTarget | null>(() => target && {
        id: target.id, title: target.title || '', date: target.date || '', time: target.time || '', kana: target.kana || '',
        shop: target.shop || '', sync: target.sync,
        name: target.name, phone: target.phone, mail: target.mail, check_in_time: target.check_in_time,
        check_out_time: target.check_out_time, staff: target.staff, remarks: target.remarks,
    }, [target]);

    const all = Number(paged.meta.all ?? 0);

    /** 表の中の入力欄（⚠️ 7項目だけ。defaultValue なので、値の更新は上の useEffect が ref で入れる） */
    const inlineInput = (item: CustomerData, field: EditField, placeholder?: string) => (
        <input type="text" style={compactInputStyle} placeholder={placeholder} ref={setRef(item.id, field)}
            defaultValue={item[field] ?? ''} onBlur={() => handleBlur(item, field)} />
    );

    /** 1マス。⚠️ 中身は今までの表と同じ（表示のみの列は来場者の入力した原本） */
    const renderCell = (key: ColumnKey, item: CustomerData, index: number) => {
        const small: React.CSSProperties = { fontSize: '11px' };
        const wrap: React.CSSProperties = { fontSize: '11px', whiteSpace: 'normal' };
        switch (key) {
            case 'sync': {
                const hasCheckIn = isVisitedRow(item);
                const hasCheckOut = (item.check_out_time ?? '') !== '';
                return (
                    <td className="p-1 text-center fw-bold" style={{ fontSize: '10px' }}>
                        <div className="d-flex align-items-center gap-1">
                            <span>{index + 1}</span>
                            {hasCheckIn && !hasCheckOut && <i className="fa-solid fa-arrow-right-to-bracket text-success" title="チェックイン" style={{ fontSize: '12px' }} />}
                            {hasCheckIn && hasCheckOut && <i className="fa-solid fa-check-double text-secondary" title="チェックアウト" style={{ fontSize: '12px' }} />}
                            {/* ⚠️ v2.2.350: 同期のボタンで、編集と同期のモーダル（EventEditModal.tsx）を開く */}
                            {Number(item.sync) === 1
                                ? <span style={{ fontSize: '9px', color: 'red' }}>同期済み</span>
                                : <i className="fa-solid fa-arrows-rotate pointer" role="button" aria-label="編集・同期" title="編集・同期" onClick={() => setTarget(item)} />}
                        </div>
                        {/* ⚠️ 2行目: 予約の担当店舗（event_db.shop）。値があるときだけ（v2.2.166） */}
                        {item.shop && (
                            <div className="text-start fw-normal mt-1" style={{ fontSize: '9px', color: '#525f7f', whiteSpace: 'normal', lineHeight: 1.2 }}>{item.shop}</div>
                        )}
                    </td>
                );
            }
            case 'schedule':
                return <td className="p-1" style={small}><div>{item.date || ''}</div><div className="fw-bold">{item.time || ''}</div></td>;
            case 'name':
                return (
                    <td className="p-1">
                        {inlineInput(item, 'name')}
                        {/* ⚠️ ふりがなは編集させない。読み仮名は本人の申告が正 */}
                        {item.kana && <div style={{ fontSize: '10px', color: '#8898aa' }}>{item.kana}</div>}
                    </td>
                );
            case 'phone':
                return <td className="p-1">{inlineInput(item, 'phone')}</td>;
            case 'mail':
                return <td className="p-1">{inlineInput(item, 'mail')}</td>;
            case 'zip':
                return <td className="p-1" style={small}>{item.zip || ''}</td>;
            case 'address':
                return <td className="p-1" style={wrap}>{`${item.address || ''}${item.street || ''}`}</td>;
            case 'household':
                // ⚠️ 手入力で作られた行にしか入らない項目。LPのフォームには無い
                return <td className="p-1" style={wrap}>{[item.age, item.adult, item.child, item.house].filter(v => v).join(' / ')}</td>;
            case 'interview':
            case 'request':
                // ⚠️ 選択肢はイベントごとに違う。値をそのまま札で出す（固定のチェックボックスにすると知らない値が消える）
                return <td className="p-1" style={wrap}>{splitValues(item[key]).map(v => <span key={v} className="ev_chip">{v}</span>)}</td>;
            case 'medium':
                return <td className="p-1" style={small}>{item.medium || ''}</td>;
            case 'area':
                return <td className="p-1" style={wrap}>{item.area || ''}</td>;
            case 'site':
                return <td className="p-1" style={wrap}>{item.site || ''}</td>;
            case 'check_in_time':
                return <td className="p-1">{inlineInput(item, 'check_in_time', '2026/03/21 10:05')}</td>;
            case 'check_out_time':
                return <td className="p-1">{inlineInput(item, 'check_out_time', '2026/03/21 11:30')}</td>;
            case 'question':
                // ⚠️ 事前質問も本人の入力。書き換えると原本が失われる
                return <td className="p-1" style={wrap}>{item.question || ''}</td>;
            case 'staff':
                return <td className="p-1">{inlineInput(item, 'staff', '担当スタッフ')}</td>;
            case 'remarks':
                return (
                    <td className="p-1">
                        <textarea style={{ ...compactInputStyle, height: '40px', resize: 'none' }} placeholder="受付スタッフ用メモ..."
                            ref={setRef(item.id, 'remarks')} defaultValue={item.remarks ?? ''} onBlur={() => handleBlur(item, 'remarks')} />
                    </td>
                );
        }
    };

    return (
        <>
            {/* ⚠️ 操作カードは顧客DB・反響一覧と同じ（rankingUi.tsx の rk_・databaseListStyle.ts の dbk_・saasControlStyle.ts の sc_） */}
            <RankingStyle />
            <style>{DBK_CSS}</style>
            <style>{SAAS_CONTROL_CSS}</style>
            {/*
              ⚠️ 集計表・一覧の枠は反響一覧（ListOrder.tsx の lo_saas .inquiry）と同じ値。⚠️ クラスは ev_ で始める（共通の CSS を汚さない）。
              ⚠️⚠️ 表を包む要素に overflow: hidden を付けないこと（見出しの固定 sticky-header はスクロールする .ev_scroll を基準に効く）。
              ⚠️ この文字列の中にバッククォートを書かないこと。
            */}
            <style>{`
                /* ⚠️ v2.2.351 幅は 100%。.content の幅（SearchBox.css）は「全体 − メニューの幅」だが、この画面はすでにメニューの右の枠の中に描かれるので、
                   そのままだとメニューの幅を2回引いて右に大きな余白ができる。⚠️ .content より強くするため .content.ev_page にしている */
                .content.ev_page { width: 100%; }
                .ev_page { display: flex; flex-direction: column; color: #1f2937; }
                .ev_page > * { flex-shrink: 0; }
                .ev_page .ev_scroll { flex: 1 1 auto; min-height: 240px; height: auto; overflow: auto; background: #fff; border: 1px solid #e5e7eb;
                                      border-radius: 12px; box-shadow: 0 1px 3px rgba(15, 23, 42, .06), 0 1px 2px rgba(15, 23, 42, .04); }
                .ev_page .ev_scroll .table { color: #1f2937; margin-bottom: 0; --bs-table-color: #1f2937; --bs-table-border-color: #eef0f3; }
                .ev_page .ev_scroll .table > thead td { background: #f8fafc; color: #4b5563; font-weight: 600; border-bottom: 1px solid #e5e7eb; }
                .ev_page .ev_scroll .table td { border-color: #eef0f3; }
                .ev_page .ev_summary { width: auto; margin-bottom: 12px; white-space: nowrap; }
                .ev_page .ev_summary td { text-align: right; padding: 2px 8px; }
                .ev_page .ev_summary td.ev_sum_label { text-align: left; font-weight: 700; }
                .ev_page .ev_summary .ev_sum_sep { border-left: 2px solid #ced4da; }
                .ev_page .ev_summary .ev_sum_zero { color: #ced4da; }
                .ev_page .ev_summary tr.ev_sum_total td { font-weight: 700; }
                .ev_page .ev_sum_title { font-size: 12px; font-weight: 700; color: #1f2937; margin: 8px 8px 4px; }
                .ev_page .ev_sum_title small { font-size: 10px; font-weight: 400; color: #6b7280; margin-left: 8px; }
                .ev_page .ev_count { font-size: 12px; color: #6b7280; }
                .ev_page .ev_chip { display: inline-block; border: 1px solid #e5e7eb; background: #f9fafb; border-radius: 6px; padding: 0 6px;
                                    margin: 0 4px 3px 0; font-size: 10px; line-height: 1.6; }
                .ev_page .ev_cols { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; font-size: 12px; color: #374151;
                                    background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 10px; padding: 6px 12px; }
                .ev_page .ev_cols_label { font-size: 11px; font-weight: 700; color: #6b7280; }
                .ev_page .ev_col { display: inline-flex; align-items: center; gap: 4px; margin: 0; cursor: pointer; white-space: nowrap; }
            `}</style>
            <div className="content bg-white rk_wrap dbk_wrap ev_page">
                {/*
                  ⚠️ 絞り込みの並びは今までどおり：イベント → 店舗 → 来場予定日 → 来場予定時間 → 来場状況。
                  ⚠️ イベントを変えると来場予定日・時間も戻す（changeEvent の注記参照）
                */}
                <div className="rk_bar dbk_bar">
                    <div className="m-1">
                        <select className="target" aria-label="イベント" value={filters.title} onChange={(e) => changeEvent(e.target.value)}>
                            <option value="">全イベント表示</option>
                            {/* ⚠️ URL で開いたイベントが選択肢に無いときも、選んだ値は見えるようにする */}
                            {(filters.title !== '' && !events.includes(filters.title) ? [filters.title, ...events] : events)
                                .map(item => <option key={item} value={item}>{item}</option>)}
                        </select>
                    </div>
                    <div className="m-1">
                        <select className="target" aria-label="店舗" value={filters.shop} onChange={(e) => setFilter('shop', e.target.value)}>
                            <option value="">全店舗表示</option>
                            {(filters.shop !== '' && !shops.includes(filters.shop) ? [filters.shop, ...shops] : shops)
                                .map(item => <option key={item} value={item}>{item}</option>)}
                        </select>
                    </div>
                    <div className="m-1">
                        <select className="target" aria-label="来場予定日" value={filters.date} onChange={(e) => setFilter('date', e.target.value)}>
                            <option value="">来場予定日を選択</option>
                            {(filters.date !== '' && !dateArray.includes(filters.date) ? [filters.date, ...dateArray] : dateArray)
                                .map(item => <option key={item} value={item}>{item}</option>)}
                        </select>
                    </div>
                    <div className="m-1">
                        <select className="target" aria-label="来場予定時間" value={filters.time} onChange={(e) => setFilter('time', e.target.value)}>
                            <option value="">来場予定時間を選択</option>
                            {(filters.time !== '' && !timeArray.includes(filters.time) ? [filters.time, ...timeArray] : timeArray)
                                .map(item => <option key={item} value={item}>{item}</option>)}
                        </select>
                    </div>
                    <div className="m-1">
                        <select className="target" aria-label="来場状況" value={filters.visited} onChange={(e) => setFilter('visited', e.target.value)}>
                            <option value="">来場状況</option>
                            <option value="1">来場済み</option>
                            <option value="0">未来場</option>
                        </select>
                    </div>
                    <button type="button" className="rk_btn rk_btn_ghost m-1" onClick={paged.reload} disabled={paged.loading}>
                        <i className={`fa-solid fa-arrows-rotate${paged.loading ? ' fa-spin' : ''}`} aria-hidden="true" />再読み込み
                    </button>
                    <span className="ev_count m-1">
                        該当 <b className="text-primary">{paged.total.toLocaleString()}</b> 件 ／ 全 {all.toLocaleString()} 件
                        {paged.loading && <DataLoading variant="inline" />}
                    </span>
                </div>

                {/* ⚠️ 表に出す列（v2.2.350）。⚠️ はじめは COLUMNS の hidden の列を外している。「同期」は外せない */}
                <div className="ev_cols mt-2" role="group" aria-label="表示する項目">
                    <span className="ev_cols_label">表示する項目</span>
                    {COLUMNS.filter(c => !c.fixed).map(c => (
                        <label key={c.key} className="ev_col">
                            <input type="checkbox" checked={columnVisible[c.key]} onChange={() => toggleColumn(c.key)} />
                            {c.label}
                        </label>
                    ))}
                </div>

                {(error !== '' || paged.error !== '') && (
                    <div className="alert alert-danger d-flex align-items-start gap-2 mt-2 mb-0" style={{ fontSize: '13px' }}>
                        <i className="fa-solid fa-triangle-exclamation mt-1" aria-hidden="true" />
                        <span className="flex-grow-1">{error || paged.error}</span>
                        {error !== '' && <button type="button" onClick={() => setError('')} className="btn-close flex-shrink-0" aria-label="閉じる" />}
                    </div>
                )}
                {notice !== '' && (
                    <div className="alert alert-success d-flex align-items-start gap-2 mt-2 mb-0" style={{ fontSize: '13px' }}>
                        <i className="fa-solid fa-circle-check mt-1" aria-hidden="true" />
                        <span className="flex-grow-1">{notice}</span>
                        <button type="button" onClick={() => setNotice('')} className="btn-close flex-shrink-0" aria-label="閉じる" />
                    </div>
                )}

                <div className="ev_scroll mt-2" ref={scrollRef} onScroll={paged.onScroll}>
                    {/*
                      ⚠️ イベントの集計表（2026-10-06 追加）。⚠️ イベントを選んだときだけ。見た目は反響一覧の上の集計表（ListOrder.tsx の lo_summary）と同じ。
                        ⚠️ 中身は今までどおり（2026-12-04 の確認）。⚠️ 見出しは固定しない（一覧を広く使うため）。
                    */}
                    {summaryTable && (
                        <>
                            <div className="ev_sum_title">
                                {filters.title}
                                <small>予約 {summaryTable.sum.total.toLocaleString()}件 ／ 相談内容・検討内容は複数選択のため予約数と一致しません</small>
                            </div>
                            <Table striped bordered hover className="ev_summary">
                                <thead style={{ fontSize: '10px' }}>
                                    <tr className="text-center">
                                        <td rowSpan={2} className="sticky-column">日付</td>
                                        <td rowSpan={2}>予約数</td>
                                        {summaryTable.times.length > 0 && <td className="ev_sum_sep text-center" colSpan={summaryTable.times.length}>来場予定時間</td>}
                                        {summaryTable.interviews.length > 0 && <td className="ev_sum_sep text-center" colSpan={summaryTable.interviews.length}>相談内容</td>}
                                        {summaryTable.requests.length > 0 && <td className="ev_sum_sep text-center" colSpan={summaryTable.requests.length}>検討内容</td>}
                                    </tr>
                                    <tr className="text-center">
                                        {summaryTable.times.map((t, i) => <td key={`t-${t}`} className={`text-center${i === 0 ? ' ev_sum_sep' : ''}`}>{t}</td>)}
                                        {summaryTable.interviews.map((v, i) => <td key={`i-${v}`} className={`text-center${i === 0 ? ' ev_sum_sep' : ''}`}>{v}</td>)}
                                        {summaryTable.requests.map((v, i) => <td key={`r-${v}`} className={`text-center${i === 0 ? ' ev_sum_sep' : ''}`}>{v}</td>)}
                                    </tr>
                                </thead>
                                <tbody style={{ fontSize: '12px' }}>
                                    {[...summaryTable.dates.map(d => ({ label: d, line: summaryTable.lines.get(d), isSum: false })),
                                      { label: '合計', line: summaryTable.sum, isSum: true }].map(({ label, line, isSum }) => {
                                        if (!line) return null;
                                        // ⚠️ 0 は薄く出す（⚠️ 空欄だと集計漏れと区別が付かない）
                                        const cell = (map: Map<string, number>, key: string, first: boolean) => {
                                            const n = map.get(key) ?? 0;
                                            return <td key={key} className={`${n === 0 ? 'ev_sum_zero' : ''}${first ? ' ev_sum_sep' : ''}`}>{n}</td>;
                                        };
                                        return (
                                            <tr key={label} className={isSum ? 'ev_sum_total' : ''}>
                                                <td className="sticky-column ev_sum_label">{label}</td>
                                                <td>{line.total}</td>
                                                {summaryTable.times.map((t, i) => cell(line.time, t, i === 0))}
                                                {summaryTable.interviews.map((v, i) => cell(line.interview, v, i === 0))}
                                                {summaryTable.requests.map((v, i) => cell(line.request, v, i === 0))}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </Table>
                        </>
                    )}

                    {/* ⚠️ 列は上のチェックボックスで選んだものだけ（visibleColumns）。7項目は表の中で編集できる（フォーカスが外れたら保存） */}
                    <Table striped bordered hover className="ev_list text-nowrap"
                        style={{ fontSize: '12px', minWidth: `${visibleColumns.reduce((n, c) => n + c.width, 0)}px` }}>
                        <thead className="sticky-header">
                            <tr className="sticky-header">
                                {visibleColumns.map(c => <td key={c.key} style={{ width: `${c.width}px` }}>{c.label}</td>)}
                            </tr>
                        </thead>
                        <tbody>
                            {paged.rows.map((item, index) => (
                                <tr key={item.id} className={`align-middle ${getRowClass(item)}`} data-id={item.id}>
                                    {visibleColumns.map(c => <React.Fragment key={c.key}>{renderCell(c.key, item, index)}</React.Fragment>)}
                                </tr>
                            ))}
                            {!paged.loading && paged.rows.length === 0 && (
                                <tr><td colSpan={visibleColumns.length} className="text-center text-muted py-5">データがありません</td></tr>
                            )}
                        </tbody>
                    </Table>
                    {paged.hasMore && <div className="text-center text-muted py-2" style={{ fontSize: 11 }}>下までスクロールすると続きを読み込みます</div>}
                </div>
            </div>

            <EventEditModal
                target={editTarget}
                busy={busy} shopOptions={shopOptions} staffOptionsFor={staffOptionsFor}
                onHide={() => setTarget(null)} onSave={(c) => void handleSave(c)} onSync={(s, st) => void handleSync(s, st)} />
        </>
    );
};

export default EventList;
