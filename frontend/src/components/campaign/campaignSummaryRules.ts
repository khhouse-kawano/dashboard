/**
 * v2.2.320 キャンペーンサマリーの数え方・行の作り方・並べ替え（⚠️ ② に届かないときの予備で使う）。
 *
 * ⚠️⚠️ ② の backend-express/src/features/campaignSummaryPage.ts と同じ式にしてある。片方だけ直さない。
 *   ふだんは ② が数えた行を30行ずつ読む（usePagedList）。② に届かないときだけ、今までの POST（campaignSummary）の全件をここで数える。
 */

export type Stage = { register: string; interview: string; screening: string; appointment: string; contract: string };
export type CampaignRecord = Stage & { hp_campaign: string; in_charge_store: string };
export type ShopRecord = { brand: string; shop: string };

/** 数字を押せる列（歩留まり） */
export type Metric = 'register' | 'interview' | 'appointment' | 'contract' | 'cancel';

/** その列に数える顧客か（来場は「初回面談がある」か「初回面談が無くても次アポ・資金審査・契約がある」） */
export const inMetric = (s: Stage, metric: Metric): boolean => {
    switch (metric) {
        case 'register': return true;
        case 'interview': return !!s.interview || !!(s.appointment || s.screening || s.contract);
        case 'appointment': return !!(s.appointment || s.screening || s.contract);
        case 'contract': return !!s.contract;
        case 'cancel': return !s.interview && !s.appointment && !s.contract && !s.screening;
        default: return false;
    }
};

export type SummaryNumbers = {
    register: number;
    interview: number;
    appointment: number;
    contract: number;
    cancel: number;
    /** 商談期間（日）。0 以下は出さない（null） */
    period: number | null;
    /** 契約率（%）。来場が 0 のときは出さない（null） */
    rate: number | null;
};

const DAY_MS = 1000 * 60 * 60 * 24;

export const summarize = (base: Stage[]): SummaryNumbers => {
    const count = (m: Metric) => base.filter((s) => inMetric(s, m)).length;
    const register = base.length;
    const interview = count('interview');
    const contract = count('contract');
    const days = base
        .filter((s) => s.contract && s.register)
        .map((s) => (new Date(s.register.replace(/\//g, '-')).getTime() - new Date(s.contract.replace(/\//g, '-')).getTime()) / DAY_MS);
    const average = days.length > 0 ? -1 * Math.ceil((days.reduce((a, b) => a + b, 0) / days.length) * 10) / 10 : 0;
    const rate = Math.ceil((contract / interview) * 1000) / 10;
    return {
        register, interview, appointment: count('appointment'), contract, cancel: count('cancel'),
        period: average > 0 ? average : null,
        rate: rate > 0 ? rate : null,
    };
};

/** ブランドの名前のゆれ（以前の画面の brandFormate と同じ） */
export const brandKey = (brand: string): string =>
    brand ? brand.replace('なごみ', 'nagomi').replace('PG HOUSE', 'PGH').replace('2L', 'nieru').toLowerCase() : '';

export type Conditions = { start: string; end: string; brand: string; shop: string; q: string };

/** 反響日の月（YYYY/MM） */
const monthOf = (register: string): string => (register ? register.replace(/-/g, '/').slice(0, 7) : '');

/** 絞り込み（期間・ブランド・店舗・キャンペーン名） */
export const filterCustomers = <T extends CampaignRecord>(rows: T[], shops: ShopRecord[], c: Conditions): T[] => {
    const brandShops = shops.filter((s) => brandKey(s.brand) === brandKey(c.brand)).map((s) => s.shop);
    return rows.filter((r) => {
        const m = monthOf(r.register);
        return m !== '' && m >= c.start && m <= c.end
            && (c.brand ? brandShops.includes(r.in_charge_store) : true)
            && (c.shop ? c.shop === r.in_charge_store : true)
            && (c.q ? r.hp_campaign.includes(c.q) : true);
    });
};

export type RowKind = 'campaign' | 'brand' | 'shop';
export type SummaryRow = SummaryNumbers & { kind: RowKind; key: string; label: string; brand: string };
export type View = 'campaign' | 'brandShop';

/** 行を作る（キャンペーンごと／ブランドごと「KH全体」と店舗ごと） */
export const buildRows = (rows: CampaignRecord[], shops: ShopRecord[], view: View): SummaryRow[] => {
    const brandOf = new Map(shops.map((s) => [s.shop, s.brand]));
    const groups = new Map<string, { kind: RowKind; key: string; label: string; brand: string; list: CampaignRecord[] }>();
    const add = (kind: RowKind, key: string, label: string, brand: string, r: CampaignRecord) => {
        const id = `${kind}\u0000${key}`;
        if (!groups.has(id)) groups.set(id, { kind, key, label, brand, list: [] });
        groups.get(id)?.list.push(r);
    };
    rows.forEach((r) => {
        if (view === 'campaign') {
            add('campaign', r.hp_campaign, r.hp_campaign, r.hp_campaign === '土地新着ネット' ? 'KHG' : brandOf.get(r.in_charge_store) ?? '', r);
            return;
        }
        const brand = brandOf.get(r.in_charge_store);
        if (brand === undefined) return;
        add('brand', brand, `${brand}全体`, brand, r);
        add('shop', r.in_charge_store, r.in_charge_store, brand, r);
    });
    return Array.from(groups.values()).map(({ list, ...g }) => ({ ...g, ...summarize(list) }));
};

export type SortKey = 'register' | 'interview' | 'appointment' | 'contract' | 'period' | 'rate' | 'cancel';

/** 並べ替え（出さない値（null）は向きに関係なく最後。同じなら名前の順） */
export const sortRows = (rows: SummaryRow[], key: SortKey, dir: 'asc' | 'desc'): SummaryRow[] =>
    [...rows].sort((a, b) => {
        const av = a[key];
        const bv = b[key];
        if (av === null && bv !== null) return 1;
        if (bv === null && av !== null) return -1;
        const diff = av === null || bv === null ? 0 : (av - bv) * (dir === 'asc' ? 1 : -1);
        return diff !== 0 ? diff : a.label.localeCompare(b.label, 'ja');
    });
