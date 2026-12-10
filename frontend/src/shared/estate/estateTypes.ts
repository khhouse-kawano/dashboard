/**
 * 土地情報の画面（v2.2.365 新規「土地情報DB」。v2.2.367 から components/estate/）の型と表示の名前。② は backend-express/src/features/estateDb/list.ts。
 */
export type EstateSite = 'athome' | 'suumo' | 'homes';
export const SITE_LABEL: Record<EstateSite, string> = { athome: 'アットホーム', suumo: 'SUUMO', homes: "HOME'S" };
export const siteLabel = (s: string): string => SITE_LABEL[s as EstateSite] ?? s;

/**
 * v2.2.367 ポータルの印の色と略字（PortalBadge.tsx・地図のピン）。⚠️ 社内の管理用の画面なので、各社のコーポレートカラーに近い色にしている（ロゴの画像は使わない）。
 */
export const PORTAL_STYLE: Record<EstateSite, { color: string; short: string }> = {
    athome: { color: '#e60012', short: 'at' },
    suumo: { color: '#16a34a', short: 'S' },
    homes: { color: '#f97316', short: 'H' },
};
export const portalStyle = (s: string) => PORTAL_STYLE[s as EstateSite] ?? { color: '#6b7280', short: '?' };

/**
 * v2.2.367 地図のピンの色（価格帯。価格の下限＝万円）。⚠️ 上から順に max 未満なら、その色。価格の分からない物件は灰色。
 */
export const PRICE_BANDS: { max: number; color: string; label: string }[] = [
    { max: 500, color: '#2563eb', label: '500万円未満' },
    { max: 1000, color: '#0891b2', label: '500〜1,000万円' },
    { max: 1500, color: '#16a34a', label: '1,000〜1,500万円' },
    { max: 2000, color: '#d97706', label: '1,500〜2,000万円' },
    { max: Infinity, color: '#dc2626', label: '2,000万円以上' },
];
export const NO_PRICE_COLOR = '#9ca3af';
export const priceColor = (priceMin: number | null): string =>
    priceMin === null ? NO_PRICE_COLOR : (PRICE_BANDS.find((b) => priceMin < b.max)?.color ?? NO_PRICE_COLOR);

/**
 * v2.2.367 地図の中心から読む範囲（緯度の片側の幅。度）の境目の zoom。⚠️ ② list.ts の SPAN_BY_ZOOM と同じ境目にすること。
 * ⚠️ ② に送る zoom はこの境目に丸める（同じ幅のあいだは zoom を変えても読み直さない）。
 */
const SPAN_BY_ZOOM: [number, number][] = [[15, 0.02], [13, 0.08], [11, 0.3], [9, 1.2]];
const WIDEST: [number, number] = [0, 4];
export const spanBandOf = (zoom: number): [number, number] => SPAN_BY_ZOOM.find(([z]) => zoom >= z) ?? WIDEST;

export const TYPE_LABEL: Record<string, string> = { land: '土地', conditional: '建築条件付', subdivision: '分譲地', other: 'その他' };
/** v2.2.376 販売中／売却済みの2つ（check 要確認は使わなくなった。古い履歴の表示のために残す） */
export const STATUS_LABEL: Record<string, string> = { active: '販売中', ended: '売却済み', check: '要確認' };
/** v2.2.376 最後に一覧で確かめてからこの時間がたった物件は、確認日を薄く出す（毎日巡回する前提） */
export const SEEN_OLD_HOURS = 48;
/** 期間の絞り込み（② の RECENT と同じキー） */
export const RECENT_LABEL: Record<string, string> = {
    new1: '今日の新着', new7: '7日以内の新着', new30: '30日以内の新着', down7: '7日以内の値下げ', down30: '30日以内の値下げ',
};
export const CHANGE_LABEL: Record<string, string> = {
    new: '新着', price_down: '値下げ', price_up: '値上げ', relisted: '再掲載', changed: '項目の変化', sold: '売却済み',
};
/** 項目の変化で出す列の名前（② の TRACKED） */
export const FIELD_LABEL: Record<string, string> = {
    title: '物件名', property_type_raw: '種別', price_text: '価格', land_area_text: '土地面積', tsubo_price: '坪単価',
    coverage_ratio: '建ぺい率', floor_area_ratio: '容積率', address_raw: '所在地', access: '交通', use_district: '用途地域',
    building_condition: '建築条件', transaction_type: '取引態様', rights: '権利', current_status: '現況', company: '掲載会社',
    status: '状態',
};

export interface EstateRow {
    id: number;
    site: EstateSite;
    siteListingId: string;
    url: string;
    title: string;
    propertyType: string;
    priceText: string;
    priceMin: number | null;
    landAreaText: string;
    landM2: number | null;
    tsubo: number | null;
    tsuboPrice: number | null;
    coverage: number | null;
    floorArea: number | null;
    address: string;
    city: string;
    town: string;
    access: string;
    company: string;
    buildingCondition: string;
    status: string;
    geoSource: string;
    /** v2.2.374 小学校区・中学校区（分からなければ ''）と、学校区の境目の近くか */
    elementarySchool: string;
    juniorHighSchool: string;
    schoolNearBoundary: boolean;
    /** v2.2.366 名寄せ（同じ土地の掲載に同じ値。1件だけなら null） */
    groupId: number | null;
    firstSeenAt: string;
    /** 最後に一覧で確かめた日時（v2.2.376〜 画面に「確認」として出す） */
    lastSeenAt: string;
    downAt: string | null;
    upAt: string | null;
}

/** v2.2.366 同じ土地のほかの掲載（② list.ts の Sibling） */
export interface EstateSibling {
    id: number;
    site: EstateSite;
    url: string;
    priceText: string;
    priceMin: number | null;
    status: string;
}
/** 一覧の1行（同じ土地のほかの掲載つき） */
export interface EstateListRow extends EstateRow {
    others: EstateSibling[];
}

/** v2.2.374 学校区の選択肢（count は選んだ市区町村での件数。選んだ学校区が市区町村に無いときは null） */
export interface SchoolOption { key: string; name: string; count: number | null }
export type SchoolKind = 'elementary' | 'junior';
/** v2.2.376 学校区を探したときの候補（② school_district_search） */
export type SchoolHit = { kind: SchoolKind; key: string; name: string; cityName: string; count: number };
export const SCHOOL_KIND_LABEL: Record<SchoolKind, string> = { elementary: '小学校区', junior: '中学校区' };

export interface EstateListMeta {
    /** v2.2.376 check（要確認）は無くなった。売却済みは画面に出さない */
    kpi: { active: number; newToday: number; priceDownWeek: number };
    cities: { city: string; count: number }[];
    /** v2.2.374 市区町村を選んだときだけ中身がある */
    schools: Record<SchoolKind, SchoolOption[]>;
}

/** v2.2.374 1つの学校区の範囲（② school_district_shape）。polygons は [多角形][輪][経度, 緯度, …] */
export interface SchoolShape {
    kind: SchoolKind;
    key: string;
    name: string;
    cityName: string;
    caution: string;
    bounds: EstateBounds;
    polygons: number[][][];
}

/** v2.2.374 位置の出どころの説明（地図の小窓） */
export const GEO_SOURCE_NOTE: Record<string, string> = {
    address: '位置は町の中心（住所から推定）',
    detail: '位置は丁目・番地から推定',
};

export interface EstatePoint {
    id: number;
    site: EstateSite;
    url: string;
    title: string;
    priceText: string;
    /** v2.2.367 価格の下限（万円。ピンの色） */
    priceMin: number | null;
    tsubo: number | null;
    address: string;
    lat: number;
    lng: number;
    geoSource: string;
    /** v2.2.374 小学校区・中学校区 */
    elementarySchool: string;
    juniorHighSchool: string;
    schoolNearBoundary: boolean;
    /** v2.2.376 最後に一覧で確かめた日時 */
    lastSeenAt: string;
}
export interface EstateBounds { latMin: number; latMax: number; lngMin: number; lngMax: number }
export interface EstatePoints {
    status: 'ok';
    /** 条件に合う件数（位置の分からない物件も含む） */
    total: number;
    /** v2.2.367 条件に合う位置のある物件の数 */
    located: number;
    truncated: boolean;
    /** v2.2.367 読んだ範囲（中心から。中心を送らないときは null） */
    area: EstateBounds | null;
    /** v2.2.367 条件に合う位置のある物件の範囲（「条件に合う物件の範囲へ」） */
    bounds: EstateBounds | null;
    points: EstatePoint[];
}
/** v2.2.367 地図の中心（② に送る形。lat・lng は幅の 1/4 刻みに丸め、zoom は境目に丸める） */
export type EstateViewport = { lat: string; lng: string; zoom: string };
/** v2.2.367 まとめて開くために選んだ物件 */
export type EstatePick = { id: number; site: string; url: string; title: string };

export interface EstateHistoryItem {
    id: number;
    changeType: string;
    priceBefore: number | null;
    priceAfter: number | null;
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
    createdAt: string;
    staffName: string;
}
export interface EstateHistory {
    status: 'ok';
    listing: EstateRow;
    /** v2.2.366 同じ土地のほかの掲載 */
    group: EstateSibling[];
    history: EstateHistoryItem[];
}

/** 絞り込み（⚠️ URL のキー・② に送るキーと同じ） */
export interface EstateFilter {
    site: string;
    city: string;
    type: string;
    priceMin: string;
    priceMax: string;
    tsuboMin: string;
    tsuboMax: string;
    recent: string;
    q: string;
    /** v2.2.366 同じ土地をまとめるか（'' まとめる＝既定／'off' 掲載ごと） */
    group: string;
    /** v2.2.374 小学校区・中学校区（学校区の鍵＝学校コード） */
    elementary: string;
    junior: string;
}
export const FILTER_KEYS: (keyof EstateFilter)[] = [
    'site', 'city', 'type', 'priceMin', 'priceMax', 'tsuboMin', 'tsuboMax', 'recent', 'q', 'group', 'elementary', 'junior',
];
export const EMPTY_FILTER: EstateFilter = {
    site: '', city: '', type: '', priceMin: '', priceMax: '', tsuboMin: '', tsuboMax: '', recent: '', q: '', group: '', elementary: '', junior: '',
};

/** 万円の表示（1820 → 1,820万円） */
export const manYen = (v: number | null): string => (v === null ? '-' : `${v.toLocaleString()}万円`);

/** v2.2.376 巡回の状況（② estate_crawl_status。features/estateDb/crawl.ts） */
export interface EstateCrawlList {
    site: EstateSite;
    listKey: string;
    pref: string;
    /** 最後に1ページ目から最後まで見た回（無ければ null） */
    last: { startedAt: string; finishedAt: string; pages: number; items: number; sold: number } | null;
    /** いま途中の巡回（無ければ null） */
    progress: { startedAt: string; pages: number; lastPage: number | null; lastAt: string; staffName: string } | null;
    /** 最後まで見てから staleHours 時間を過ぎた（または一度も最後まで見ていない） */
    stale: boolean;
}
export interface EstateCrawlStatus {
    status: 'ok';
    staleHours: number;
    missedCrawls: number;
    rows: EstateCrawlList[];
}
