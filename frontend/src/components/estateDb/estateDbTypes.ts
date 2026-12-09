/**
 * 土地情報DB の画面（v2.2.365）の型と表示の名前。② は backend-express/src/features/estateDb/list.ts。
 */
export type EstateSite = 'athome' | 'suumo' | 'homes';
export const SITE_LABEL: Record<EstateSite, string> = { athome: 'アットホーム', suumo: 'SUUMO', homes: "HOME'S" };
export const siteLabel = (s: string): string => SITE_LABEL[s as EstateSite] ?? s;

export const TYPE_LABEL: Record<string, string> = { land: '土地', conditional: '建築条件付', subdivision: '分譲地', other: 'その他' };
export const STATUS_LABEL: Record<string, string> = { active: '掲載中', check: '要確認', ended: '終了' };
/** 期間の絞り込み（② の RECENT と同じキー） */
export const RECENT_LABEL: Record<string, string> = {
    new1: '今日の新着', new7: '7日以内の新着', new30: '30日以内の新着', down7: '7日以内の値下げ', down30: '30日以内の値下げ',
};
export const CHANGE_LABEL: Record<string, string> = {
    new: '新着', price_down: '値下げ', price_up: '値上げ', relisted: '再掲載', changed: '項目の変化',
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
    /** v2.2.366 名寄せ（同じ土地の掲載に同じ値。1件だけなら null） */
    groupId: number | null;
    firstSeenAt: string;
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

export interface EstateListMeta {
    kpi: { active: number; newToday: number; priceDownWeek: number; check: number };
    cities: { city: string; count: number }[];
}

export interface EstatePoint {
    id: number;
    site: EstateSite;
    url: string;
    title: string;
    priceText: string;
    tsubo: number | null;
    address: string;
    lat: number;
    lng: number;
    geoSource: string;
}
export interface EstatePoints {
    status: 'ok';
    total: number;
    truncated: boolean;
    points: EstatePoint[];
}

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
    status: string;
    priceMin: string;
    priceMax: string;
    tsuboMin: string;
    tsuboMax: string;
    recent: string;
    q: string;
    /** v2.2.366 同じ土地をまとめるか（'' まとめる＝既定／'off' 掲載ごと） */
    group: string;
}
export const FILTER_KEYS: (keyof EstateFilter)[] = ['site', 'city', 'type', 'status', 'priceMin', 'priceMax', 'tsuboMin', 'tsuboMax', 'recent', 'q', 'group'];
export const EMPTY_FILTER: EstateFilter = { site: '', city: '', type: '', status: '', priceMin: '', priceMax: '', tsuboMin: '', tsuboMax: '', recent: '', q: '', group: '' };

/** 万円の表示（1820 → 1,820万円） */
export const manYen = (v: number | null): string => (v === null ? '-' : `${v.toLocaleString()}万円`);
/** 日時の表示（日付だけ） */
export const dayOf = (s: string | null): string => (s ? s.slice(0, 10) : '');
