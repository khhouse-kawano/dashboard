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
/**
 * v2.2.344 マーケティング用（店舗の4象限。注文・建売。Master のみ）。⚠️ path に '/market' を含めない（マーケット情報が exact: false で一緒に選ばれる）。
 * ⚠️ exact: false（URL に ?division=…&mode=… が付いても選ばれた表示にする）
 */
const marketing: Omit<MenuDef, 'heading'> = { key: 'marketing', label: 'マーケティング用', path: '/storeQuadrant', icon: 'fa-table-cells-large', sp: false, exact: false, authority: ['Master'], admin: true };
const customerTrend: Omit<MenuDef, 'heading'> ={ key: 'customerTrend', label: '販促媒体別反響推移', path: '/customerTrend', icon: 'fa-chart-bar', sp: false };

const under = (heading: string, items: Omit<MenuDef, 'heading'>[]): MenuDef[] => items.map((i) => ({ ...i, heading }));

/**
 * ⚠️ v2.2.340 ヘッダーのメニューから移した画面（ページは header/headerScreens.tsx。URL はそのまま）。
 *   ⚠️ 見られる人は Menu.tsx が headerScreens.tsx の allow（canOpenScreen）で絞る（staff id や事業の条件もあるため authority には書かない）。
 *   ⚠️ allow のある画面は鍵の印（admin: true）。⚠️ ヘッダーのメニューと同じく PC だけ（sp: false）。
 *   ⚠️ ここで headerScreens.tsx を読み込まないこと（SQL を作るスクリプト・テストが画面の部品まで読み込んでしまう）。
 */
type Moved = Omit<MenuDef, 'heading' | 'sp'>;
const moved = (i: Moved): Omit<MenuDef, 'heading'> => ({ exact: false, ...i, sp: false });
const CLAUDE_SPARK = 'claude-spark';

// 数値管理へ
const claudeAnalysis = moved({ key: 'claudeAnalysis', label: 'Claudeによる分析', path: '/claudeAnalysis', icon: CLAUDE_SPARK, admin: true });
const market = moved({ key: 'market', label: 'マーケット情報', path: '/market', icon: 'fa-arrow-trend-up' });
const loanRates = moved({ key: 'loanRates', label: '金利データ', path: '/loanRates', icon: 'fa-percent' });
const dailyReports = moved({ key: 'dailyReports', label: '月次日報', path: '/dailyReports', icon: 'fa-file-lines' });
const staffContractRate = moved({ key: 'staffContractRate', label: '営業別契約率', path: '/staffContractRate', icon: 'fa-user-check', admin: true });
const ranking = moved({ key: 'ranking', label: '契約数ランキング', path: '/ranking', icon: 'fa-trophy' });
const duplicateInquiry = moved({ key: 'duplicateInquiry', label: '重複反響サマリー', path: '/duplicateInquiry', icon: 'fa-clone' });
const accessAnalysis = moved({ key: 'accessAnalysis', label: 'アクセス解析', path: '/accessAnalysis', icon: 'fa-arrow-pointer', admin: true });
/** 架電状況は自分の事業の1つだけ */
const callStatusOf = (path: string) => moved({ key: 'callStatus', label: '架電状況', path, icon: 'fa-phone-flip' });
const introductorySummary = moved({ key: 'introductorySummary', label: '紹介キャンペーン', path: '/introductorySummary', icon: 'fa-handshake' });
const eventSummary = moved({ key: 'eventSummary', label: '集客イベント', path: '/eventSummary', icon: 'fa-flag' });
const googleReview = moved({ key: 'googleReview', label: 'Google口コミ', path: '/googleReview', icon: 'fa-star' });
// 顧客管理へ
const blackList = moved({ key: 'blackList', label: 'ブラックリスト設定', path: '/blackList', icon: 'fa-ban' });
const afterInterview = moved({ key: 'afterInterview', label: '事後アンケート', path: '/afterInterview', icon: 'fa-clipboard-check' });
const ambassadorInquiry = moved({ key: 'ambassadorInquiry', label: 'アンバサダー反響', path: '/ambassadorInquiry', icon: 'fa-medal' });
const introductoryInquiry = moved({ key: 'introductoryInquiry', label: '紹介キャンペーン', path: '/introductoryInquiry', icon: 'fa-handshake-angle' });
const eventInquiry = moved({ key: 'eventInquiry', label: '集客イベント', path: '/eventInquiry', icon: 'fa-flag-checkered' });
const festa = moved({ key: 'festa', label: 'おうちづくりフェスタ2026', path: '/festa', icon: 'fa-house-flag' });
// イベント管理へ
// ⚠️ '/ownersHouse' は '/ownersHouseAdmin' を含むので、URL が同じときだけ選ばれた表示
const ownersHouse = moved({ key: 'ownersHouse', label: 'オーナーズハウス募集', path: '/ownersHouse', icon: 'fa-house-user', exact: true });
const eventForm = moved({ key: 'eventForm', label: '集客イベント', path: '/eventForm', icon: 'fa-pen-to-square' });

/** 他社動向（ヘッダーと同じ見出し。⚠️ はじめは閉じている：Menu.tsx の DEFAULT_CLOSED） */
const COMPETITOR_ITEMS = [
    moved({ key: 'competitorAds', label: '他社広告ライブラリ', path: '/competitorAds', icon: 'fa-rectangle-ad' }),
    moved({ key: 'competitorMaterials', label: '他社資料', path: '/competitorMaterials', icon: 'fa-folder-open' }),
    moved({ key: 'competitorSummary', label: '競合サマリー', path: '/competitorSummary', icon: 'fa-binoculars' }),
    moved({ key: 'competitorReports', label: 'Claudeによる競合分析', path: '/competitorReports', icon: CLAUDE_SPARK }),
];
/** システム管理（ヘッダーと同じ見出し。⚠️ はじめは閉じている）。⚠️ 広告費シミュレーターは出さない（URL では開ける。2026-12-03 の指示） */
const SYSTEM_ITEMS = [
    moved({ key: 'editShop', label: '店舗編集', path: '/editShop', icon: 'fa-building-user' }),
    moved({ key: 'editStaff', label: 'スタッフ編集・追加', path: '/editStaff', icon: 'fa-user-pen' }),
    moved({ key: 'editAuth', label: '権限編集', path: '/editAuth', icon: 'fa-user-shield' }),
    moved({ key: 'uploadLoan', label: 'ローン情報更新', path: '/uploadLoan', icon: 'fa-building-columns', admin: true }),
    moved({ key: 'securityLog', label: 'セキュリティログ', path: '/securityLog', icon: 'fa-shield-halved', admin: true }),
    moved({ key: 'syncLog', label: 'ポータル連携ログ', path: '/syncLog', icon: 'fa-rotate', admin: true }),
    moved({ key: 'accessLog', label: 'アクセス記録', path: '/accessLog', icon: 'fa-clock-rotate-left', admin: true }),
    moved({ key: 'sharedReports', label: '共有レポート', path: '/sharedReports', icon: 'fa-share-nodes', admin: true }),
    moved({ key: 'budgetTable', label: '予算テーブル', path: '/budgetTable', icon: 'fa-table', admin: true }),
    moved({ key: 'callStatusSettings', label: '架電ステータス', path: '/callStatusSettings', icon: 'fa-list-check', admin: true }),
    moved({ key: 'tableDefinition', label: 'テーブル定義書', path: '/tableDefinition', icon: 'fa-database', admin: true }),
    moved({ key: 'satbase', label: 'SatBaseサマリー', path: '/satbase', icon: 'fa-city', admin: true }),
    // ⚠️ v2.2.364 土地情報DB の拡張機能の取り込み・読み取りエラー（Master だけ）
    moved({ key: 'estateImportStatus', label: '土地情報の取り込み状況', path: '/estateImportStatus', icon: 'fa-map-location-dot', admin: true }),
    moved({ key: 'mediaSettings', label: '販促媒体設定', path: '/mediaSettings', icon: 'fa-bullhorn' }),
    // ⚠️ '/ambassador' は '/ambassadorInquiry' を含むので、URL が同じときだけ選ばれた表示
    moved({ key: 'ambassador', label: 'アンバサダー管理', path: '/ambassador', icon: 'fa-id-badge', exact: true }),
    moved({ key: 'eventBudget', label: '集客イベント広告費', path: '/eventBudget', icon: 'fa-yen-sign' }),
];
export const COMPETITOR_HEADING = '他社動向';
export const SYSTEM_HEADING = 'システム管理';
const tail = (): MenuDef[] => [...under(COMPETITOR_HEADING, COMPETITOR_ITEMS), ...under(SYSTEM_HEADING, SYSTEM_ITEMS)];

/** 数値管理・顧客管理の後ろに足す（3事業で同じ） */
const NUMBERS_MOVED = [market, loanRates, dailyReports, staffContractRate, ranking, duplicateInquiry, accessAnalysis];
const NUMBERS_MOVED_TAIL = [introductorySummary, eventSummary, googleReview];
/**
 * v2.2.367 土地情報（拡張機能で集めた土地の表・地図。以前の「土地情報DB」）。⚠️ 見出しも「土地情報」。
 * ⚠️ 注文営業（order）だけ（2026-12-09 の指示。画面も headerScreens.tsx の allow で order だけ）。
 */
const ESTATE = '土地情報';
const estate = moved({ key: 'estate', label: '土地情報', path: '/estate', icon: 'fa-location-dot' });
const CUSTOMERS_MOVED = [blackList, afterInterview, ambassadorInquiry, introductoryInquiry, eventInquiry, festa];
const EVENTS = 'イベント管理';

export const MENU_DEFAULTS: Record<MenuCategory, MenuDef[]> = {
    order: [
        ...under(NUMBERS, [claudeAnalysis, company, teamSummary, marketing, rank, map, ...NUMBERS_MOVED, callStatusOf('/callStatusOrder'), ...NUMBERS_MOVED_TAIL]),
        ...under(CUSTOMERS, [list, database,
            { key: 'insideSales', label: 'ISカレンダー', path: '/insideSales', icon: 'fa-headset', exact: false, authority: ['insideSales', 'Master'], admin: true },
            ...CUSTOMERS_MOVED]),
        ...under(ESTATE, [estate]),
        ...under(BUDGET, [shop, customer, budget]),
        ...under(KPI, [shopTrend, customerTrend]),
        ...under(EVENTS, [
            { key: 'calendar', label: 'カレンダー', path: '/calendar', icon: 'fa-calendar', sp: false },
            { key: 'campaign', label: 'キャンペーン管理', path: '/campaign', icon: 'fa-calendar-days', sp: false, match: ['/campaign', '/editcampaign'], exact: false, authority: ADMIN, admin: true },
            { key: 'photo', label: 'K-snap登録', path: '/photo', icon: 'fa-camera', sp: false, exact: false },
            { key: 'ownersHouseAdmin', label: 'オーナーズハウス', path: '/ownersHouseAdmin', icon: 'fa-house-chimney', sp: false },
            ownersHouse, eventForm,
        ]),
        ...tail(),
    ],
    spec: [
        ...under(NUMBERS, [claudeAnalysis, company, teamSummary, marketing, rank, map, ...NUMBERS_MOVED, callStatusOf('/callStatusSpec'), ...NUMBERS_MOVED_TAIL]),
        ...under(CUSTOMERS, [list, database, { key: 'property', label: '物件DB', path: '/property', icon: 'fa-house', sp: false, exact: false }, ...CUSTOMERS_MOVED]),
        ...under(BUDGET, [shop, customer, budget]),
        ...under(KPI, [shopTrend, customerTrend]),
        ...under(EVENTS, [ownersHouse, eventForm]),
        // ⚠️ 建売の土地仕入（landAcquisition/LandMenu.tsx。PC だけ）
        ...under('土地仕入', LAND_MENU.map((i) => ({ key: i.id, label: i.label, path: i.path, icon: i.icon, sp: false, exact: false, pending: i.pending }))),
        ...tail(),
    ],
    used: [
        ...under(NUMBERS, [claudeAnalysis, company, rank, map, ...NUMBERS_MOVED, callStatusOf('/callStatusUsed'), ...NUMBERS_MOVED_TAIL]),
        ...under(CUSTOMERS, [
            { key: 'callq_used', label: '今日の架電キュー', path: '/usedCallQueue', icon: 'fa-phone-volume' },
            { ...list, key: 'list_renove', path: '/list?shop=renove' },
            database,
            ...CUSTOMERS_MOVED,
        ]),
        ...under(BUDGET, [budget]),
        ...under(KPI, [shopTrend]),
        ...under(EVENTS, [ownersHouse, eventForm]),
        ...tail(),
    ],
    // ⚠️ 不動産企画係（realty/RealtyMenu.tsx の REALTY_MENU。見出しもそのまま）。⚠️ スマホは spOk の項目だけ
    //   ⚠️ v2.2.340 下に「他社動向」「システム管理」だけ足す（ヘッダーのメニューから移した。2026-12-03 の指示）
    realty: [
        ...REALTY_MENU.flatMap((g) => g.items.map((i) => ({
            key: i.id, heading: g.label, label: i.label, path: i.path, icon: i.icon, sp: !!i.spOk, pending: i.pending,
            // ⚠️ ?view= の付いた「移行中」の画面は URL が同じときだけ。ほかは条件が付いても選ばれた表示（媒介獲得台帳など）
            exact: i.path.includes('?'),
        }))),
        ...tail(),
    ],
};

/** アイコンの名前のうち、Font Awesome ではなく Claude の spark を描くもの（MenuNav.tsx） */
export const isClaudeSpark = (icon: string): boolean => icon === CLAUDE_SPARK;

/** その事業の見出し（並び順のまま・重なりなし） */
export const headingsOf = (items: { heading: string }[]): string[] => Array.from(new Set(items.map((i) => i.heading)));
