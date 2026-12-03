import { REALTY_MENU } from '../realty/RealtyMenu';
import { LAND_MENU } from '../landAcquisition/LandMenu';

/**
 * 左のメニューの項目（v2.2.339。⚠️ ここが正）。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ メニューの表（menu_item）はここから作る。項目を足す・変えたら、SQL を出して版の update_log の SQL の末尾に入れる：
 *     node backend-express/node_modules/tsx/dist/cli.mjs backend/scripts/menu/build-menu-sql.ts
 *   ⚠️ 画面は ② の GET `menu_items` で表を読む。② に届かないときは、ここをそのまま使う（メニューが空にならない）。
 * ⚠️ 1行 ＝ 事業（category）× 項目（key）。⚠️ 同じ画面でも事業ごとに見出し・並びを持てる。
 * ⚠️ 見出し（heading）はアコーディオン（はじめは開いている。閉じた見出しはユーザーごとに user_state の menu.headings に残る）。
 * ⚠️ 画面（ページ）を足した・名前を変えたら guide/guideScreens.ts の GUIDE_SCREENS もそろえる（CLAUDE.md）。
 * ⚠️ 不動産企画係は realty/RealtyMenu.tsx の REALTY_MENU、建売の土地仕入は landAcquisition/LandMenu.tsx の LAND_MENU から作る
 *   （アクセス記録の画面名・「移行中」の画面名もそこを見ているため）。
 * ─────────────────────────────────────────────
 */

export type MenuCategory = 'order' | 'spec' | 'used' | 'realty';
export const MENU_CATEGORIES: MenuCategory[] = ['order', 'spec', 'used', 'realty'];

export type MenuDef = {
    /** 項目の名前（事業の中で重ならない）。⚠️ 件数の札（未同期・来場未入力など）はこの名前で付ける */
    key: string;
    heading: string;
    label: string;
    path: string;
    icon: string;
    /** 見られる権限（⚠️ 空なら全員） */
    authority?: string[];
    /** スマホにも出す（⚠️ 既定は出す。PC 幅の画面は false） */
    sp?: boolean;
    /** 選ばれた表示にするパス（含んでいれば選ばれた表示）。⚠️ 無ければ path */
    match?: string[];
    /** path と URL が同じときだけ選ばれた表示にする（⚠️ 既定 true。false は「含んでいれば」） */
    exact?: boolean;
    /** 鍵の印（見られる人を限っている） */
    admin?: boolean;
    /** 「移行中」の札（不動産企画係） */
    pending?: boolean;
};

const ADMIN = ['BrandAdmin', 'Master'];

const NUMBERS = '数値管理';
const CUSTOMERS = '顧客管理';
const BUDGET = '予算管理';
const KPI = 'KPI推移';

// 事業に共通の項目（⚠️ 並び・見出しは事業ごとに下で決める）
const company: Omit<MenuDef, 'heading'> = { key: 'company', label: '全社報告用フォーマット', path: '/company', icon: 'fa-rainbow', match: ['/company', '/quarterSummary'], exact: false };
const teamSummary: Omit<MenuDef, 'heading'> = { key: 'team_summary', label: 'チームサマリー', path: '/teamSummary', icon: 'fa-people-group', match: ['/teamSummary'], exact: false };
const rank: Omit<MenuDef, 'heading'> = { key: 'rank', label: '店舗・担当別反響', path: '/rank', icon: 'fa-person' };
const map: Omit<MenuDef, 'heading'> = { key: 'map', label: '反響MAP', path: '/map', icon: 'fa-map' };
const list: Omit<MenuDef, 'heading'> = { key: 'list', label: '反響一覧', path: '/list', icon: 'fa-phone' };
const database: Omit<MenuDef, 'heading'> = { key: 'database', label: '顧客DB', path: '/database', icon: 'fa-magnifying-glass' };
const shop: Omit<MenuDef, 'heading'> = { key: 'shop', label: '店舗別広告費', path: '/shop', icon: 'fa-chart-pie', sp: false };
const customer: Omit<MenuDef, 'heading'> = { key: 'customer', label: '販促媒体別広告費', path: '/customer', icon: 'fa-mobile-screen', sp: false };
const budget: Omit<MenuDef, 'heading'> = { key: 'budget', label: '予算詳細', path: '/budget', icon: 'fa-money-check', sp: false, exact: false, authority: ADMIN, admin: true };
const shopTrend: Omit<MenuDef, 'heading'> = { key: 'shopTrend', label: '店舗別反響推移', path: '/shopTrend', icon: 'fa-shop', sp: false };
const customerTrend: Omit<MenuDef, 'heading'> = { key: 'customerTrend', label: '販促媒体別反響推移', path: '/customerTrend', icon: 'fa-chart-bar', sp: false };

const under = (heading: string, items: Omit<MenuDef, 'heading'>[]): MenuDef[] => items.map((i) => ({ ...i, heading }));

export const MENU_DEFAULTS: Record<MenuCategory, MenuDef[]> = {
    order: [
        ...under(NUMBERS, [company, teamSummary, rank, map]),
        ...under(CUSTOMERS, [list, database,
            { key: 'insideSales', label: 'ISカレンダー', path: '/insideSales', icon: 'fa-headset', exact: false, authority: ['insideSales', 'Master'], admin: true }]),
        ...under(BUDGET, [shop, customer, budget]),
        ...under(KPI, [shopTrend, customerTrend]),
        ...under('イベント管理', [
            { key: 'calendar', label: 'カレンダー', path: '/calendar', icon: 'fa-calendar', sp: false },
            { key: 'campaign', label: 'キャンペーン管理', path: '/campaign', icon: 'fa-calendar-days', sp: false, match: ['/campaign', '/editcampaign'], exact: false, authority: ADMIN, admin: true },
            { key: 'photo', label: 'K-snap登録', path: '/photo', icon: 'fa-camera', sp: false, exact: false },
            { key: 'ownersHouseAdmin', label: 'オーナーズハウス', path: '/ownersHouseAdmin', icon: 'fa-house-chimney', sp: false },
        ]),
    ],
    spec: [
        ...under(NUMBERS, [company, teamSummary, rank, map]),
        ...under(CUSTOMERS, [list, database, { key: 'property', label: '物件DB', path: '/property', icon: 'fa-house', sp: false, exact: false }]),
        ...under(BUDGET, [shop, customer, budget]),
        ...under(KPI, [shopTrend, customerTrend]),
        // ⚠️ 建売の土地仕入（landAcquisition/LandMenu.tsx。PC だけ）
        ...under('土地仕入', LAND_MENU.map((i) => ({ key: i.id, label: i.label, path: i.path, icon: i.icon, sp: false, exact: false, pending: i.pending }))),
    ],
    used: [
        ...under(NUMBERS, [company, rank, map]),
        ...under(CUSTOMERS, [
            { key: 'callq_used', label: '今日の架電キュー', path: '/usedCallQueue', icon: 'fa-phone-volume' },
            { ...list, key: 'list_renove', path: '/list?shop=renove' },
            database,
        ]),
        ...under(BUDGET, [budget]),
        ...under(KPI, [shopTrend]),
    ],
    // ⚠️ 不動産企画係（realty/RealtyMenu.tsx の REALTY_MENU。見出しもそのまま）。⚠️ スマホは spOk の項目だけ
    realty: REALTY_MENU.flatMap((g) => g.items.map((i) => ({
        key: i.id, heading: g.label, label: i.label, path: i.path, icon: i.icon, sp: !!i.spOk, pending: i.pending,
        // ⚠️ ?view= の付いた「移行中」の画面は URL が同じときだけ。ほかは条件が付いても選ばれた表示（媒介獲得台帳など）
        exact: i.path.includes('?'),
    }))),
};

/** その事業の見出し（並び順のまま・重なりなし） */
export const headingsOf = (items: { heading: string }[]): string[] => Array.from(new Set(items.map((i) => i.heading)));
