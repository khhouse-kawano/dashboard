/**
 * 4半期サマリーの数え方（v2.2.337。⚠️ 中身は画面の frontend/src/components/company/quarterSummaryCalc.ts と同じ）。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ このファイルは ② と画面の2か所に同じ中身で置いてある（② は GET の quarter_summary、画面は ② に届かないときの予備）。
 *   ⚠️ 片方だけ直さないこと（② と予備で数字が食い違う）。⚠️ テスト（期・事業ごとに ② と予備を比べる）で確かめる。
 * ⚠️ 数え方は v2.2.336 までの QuarterSummary.tsx をそのまま写した（会社実績・販促媒体別反響推移と同じ）。
 *   契約 … 契約済み・解約で契約日（建売は仲介契約日も別に数える）。契約予定は 注文 Sランク／建売 Aランク × ランクの予定月
 *   予算 … company_achievement の category = 'shop' を店舗（課・全店舗は配下の店舗）で合計
 *   反響 … CustomerTrendOrder.tsx / CustomerTrendKaeru.tsx の getValue と同じ（countKpi / countKpiSpec）
 *   営業人数 … その期（period）の report = 1・在籍。課・全店舗は氏名で重複を除く
 * ⚠️ 月は 'YYYY-MM'（日付の '/' を '-' にした先頭7文字）。
 * ⚠️ v2.2.344 マーケティング用（features/marketing/quadrant.ts）も contractStats・staffCounts・countKpi・countKpiSpec を使う（同じ数え方にするため）。
 * ⚠️ 返すのは月ごとの数だけ。合計の列・差異・昨対比・契約予定の当月より前／後の切り替えは画面が作る（今月で変わるため）。
 * ─────────────────────────────────────────────
 */

export type QsDivision = 'order' | 'spec';
export type QsShop = { shop: string; section: string; division: string };
export type QsSection = { name: string; division: string };
export type QsAchievement = { category: string; name: string; period: string; value: string };
export type QsStaff = { name: string; shop: string; report: number | string; status: string; period: string };
export type QsRow = Record<string, unknown>;
export type QsScope = { id: string; kind: 'division' | 'section' | 'shop'; label: string; sub: string };
export type QsColumn = { key: string; label: string; kind: 'month' | 'quarter' | 'half' | 'year'; months: string[] };
export type QsKpi = { register: number; interview: number; appointment: number; contract: number };
export type QsMonthly = Record<string, number>;
export type QsContractStat = { actual: QsMonthly; lastYear: QsMonthly; broker: QsMonthly; plan: QsMonthly; budget: QsMonthly };
export type QsLeadStat = Record<string, { now: QsKpi; last: QsKpi }>;

type ScopeSet = QsScope & { shops: Set<string> | null; budgetShops: Set<string> };

export const QS_DIVISIONS: Record<QsDivision, { division: string; customerCategory: string; planRank: string; withBroker: boolean }> = {
    order: { division: '注文事業', customerCategory: '注文', planRank: 'Sランク', withBroker: false },
    // ⚠️ 建売の Sランクは「契約済み」の意味（Company.tsx の matchesRank）。⚠️ 予定は Aランクで見る
    spec: { division: '建売分譲事業', customerCategory: '建売', planRank: 'Aランク', withBroker: true },
};

const s = (v: unknown): string => (v === null || v === undefined ? '' : String(v));

/** 'YYYY-MM'（区切りが '/' でも '-' でも、日付が付いていても揃える） */
export const ym = (value: unknown): string => {
    const t = s(value);
    return t ? t.replace(/\//g, '-').slice(0, 7) : '';
};

/** 前年同月（'YYYY-MM'） */
export const lastYearOf = (month: string): string => {
    const [y, m] = month.split('-');
    return `${Number(y) - 1}-${m}`;
};

/**
 * 列（1Q(6,7,8月) 1Q合計 | 2Q 2Q合計 上半期合計 | 3Q 3Q合計 | 4Q 4Q合計 下半期合計 〇〇年5月期合計）。
 * ⚠️ year は「〇〇年5月期」（例 2027 = 2026/06〜2027/05）。
 */
export const buildColumns = (year: number): { columns: QsColumn[]; quarters: { label: string; months: string[] }[] } => {
    const months: string[] = [];
    for (let i = 0; i < 12; i += 1) {
        const d = new Date(year - 1, 5 + i, 1);
        months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    const quarters = [0, 1, 2, 3].map(q => ({ label: `${q + 1}Q`, months: months.slice(q * 3, q * 3 + 3) }));
    const columns: QsColumn[] = [];
    quarters.forEach((q, index) => {
        q.months.forEach(m => columns.push({ key: m, label: `${Number(m.slice(5))}月`, kind: 'month', months: [m] }));
        columns.push({ key: `${q.label}-total`, label: `${q.label}合計`, kind: 'quarter', months: q.months });
        if (index === 1) columns.push({ key: 'first-half', label: '上半期合計', kind: 'half', months: months.slice(0, 6) });
        if (index === 3) {
            columns.push({ key: 'second-half', label: '下半期合計', kind: 'half', months: months.slice(6) });
            columns.push({ key: 'year', label: `${year}年5月期合計`, kind: 'year', months });
        }
    });
    return { columns, quarters };
};

/**
 * 範囲（全店舗 → 課 → その課の店舗）。
 * ⚠️ 店舗の行に FH は出さない（会社実績と同じ）。⚠️ 課・全店舗の数には FH も含める。
 */
export const buildScopes = (division: QsDivision, shopList: QsShop[], sectionList: QsSection[]): ScopeSet[] => {
    const name = QS_DIVISIONS[division].division;
    const divisionShops = shopList.filter(x => x.division === name);
    const list: ScopeSet[] = [{
        id: 'qs-all', kind: 'division', label: '全店舗', sub: name, shops: null, budgetShops: new Set(divisionShops.map(x => x.shop)),
    }];
    sectionList.filter(sec => sec.division === name).forEach((sec, index) => {
        const shops = divisionShops.filter(x => x.section === sec.name);
        const names = new Set(shops.map(x => x.shop));
        list.push({ id: `qs-sec-${index}`, kind: 'section', label: sec.name, sub: '課', shops: names, budgetShops: names });
        shops.filter(x => !x.shop.includes('FH')).forEach(x => {
            const one = new Set([x.shop]);
            list.push({ id: `qs-shop-${x.shop}`, kind: 'shop', label: x.shop, sub: sec.name, shops: one, budgetShops: one });
        });
    });
    return list;
};

export const publicScopes = (scopes: ScopeSet[]): QsScope[] => scopes.map(({ id, kind, label, sub }) => ({ id, kind, label, sub }));

/** 営業人数（その期・report = 1・在籍。課・全店舗は氏名で重複を除く） */
export const staffCounts = (division: QsDivision, year: number, scopes: ScopeSet[], staffList: QsStaff[], shopList: QsShop[]): Record<string, number> => {
    const active = staffList.filter(st => s(st.period) === String(year) && Number(st.report) === 1 && st.status !== '退職');
    const divisionShops = new Set(shopList.filter(x => x.division === QS_DIVISIONS[division].division).map(x => x.shop));
    return Object.fromEntries(scopes.map(scope => {
        const shops = scope.shops ?? divisionShops;
        return [scope.id, new Set(active.filter(st => shops.has(st.shop)).map(st => st.name)).size];
    }));
};

const isContracted = (c: QsRow): boolean => !!s(c.contract) && (c.status === '契約済み' || c.status === '解約');
const isBrokerContracted = (c: QsRow): boolean => !!s(c.contract_broker) && (c.status === '契約済み' || c.status === '解約');

/** 契約実績の月ごとの数（範囲ごと）。customers はその事業の契約者（会社実績の contract / contract_kaeru） */
export const contractStats = (division: QsDivision, year: number, scopes: ScopeSet[], customers: QsRow[], achievement: QsAchievement[]): Record<string, QsContractStat> => {
    const config = QS_DIVISIONS[division];
    const allMonths = buildColumns(year).columns.filter(c => c.kind === 'month').map(c => c.key);
    const monthSet = new Set(allMonths);
    const lastYearSet = new Set(allMonths.map(lastYearOf));
    const own = customers.filter(c => c.category === config.customerCategory);
    return Object.fromEntries(scopes.map(scope => {
        const inScope = (shop: string) => scope.shops === null || scope.shops.has(shop);
        const stat: QsContractStat = { actual: {}, lastYear: {}, broker: {}, plan: {}, budget: {} };
        const add = (record: QsMonthly, m: string, n = 1) => { record[m] = (record[m] ?? 0) + n; };
        for (const c of own) {
            if (!inScope(s(c.shop))) continue;
            if (isContracted(c)) {
                const m = ym(c.contract);
                if (monthSet.has(m)) add(stat.actual, m);
                if (lastYearSet.has(m)) add(stat.lastYear, m);
            }
            // ⚠️ 仲介の契約（建売）。⚠️ 自社の契約とは別に数える（会社実績と同じ）。⚠️ actual・lastYear にも足す
            if (config.withBroker && isBrokerContracted(c)) {
                const m = ym(c.contract_broker);
                if (monthSet.has(m)) { add(stat.actual, m); add(stat.broker, m); }
                if (lastYearSet.has(m)) add(stat.lastYear, m);
            }
            if (c.rank === config.planRank) {
                const m = ym(c.rank_period);
                if (monthSet.has(m)) add(stat.plan, m);
            }
        }
        for (const a of achievement) {
            if (a.category !== 'shop' || !scope.budgetShops.has(a.name)) continue;
            const m = ym(a.period);
            if (monthSet.has(m)) add(stat.budget, m, Number(a.value || 0));
        }
        return [scope.id, stat];
    }));
};

/** 反響の KPI（注文）。⚠️ CustomerTrendOrder.tsx の getValue と同じ。⚠️ 期間でまとめて数える（同じ人を二重に数えない） */
export const countKpi = (leads: QsRow[], months: Set<string>): QsKpi => {
    const inP = (v: unknown) => months.has(ym(v));
    const k: QsKpi = { register: 0, interview: 0, appointment: 0, contract: 0 };
    for (const b of leads) {
        if (inP(b.register)) k.register += 1;
        const later = inP(b.appointment) || inP(b.screening) || inP(b.contract);
        if (s(b.interview)) {
            if (inP(b.interview)) {
                k.interview += 1;
                if (s(b.appointment) || s(b.screening) || s(b.contract)) k.appointment += 1;
            }
        } else if (later) {
            k.interview += 1;
            k.appointment += 1;
        }
        if (inP(b.contract) && (b.status === '契約済み' || b.status === '解約')) k.contract += 1;
    }
    return k;
};

/** 反響の KPI（建売）。⚠️ CustomerTrendKaeru.tsx の getValue と同じ（段の日付のいちばん古い月。空なら先の段のいちばん古い月） */
export const countKpiSpec = (leads: QsRow[], months: Set<string>): QsKpi => {
    const oldest = (b: QsRow, keys: string[]): string => keys.map(key => ym(b[key])).filter(v => v !== '').sort()[0] ?? '';
    const reached = (b: QsRow, keys: string[], higher: string[] = []): boolean => {
        const own = oldest(b, keys);
        if (own) return months.has(own);
        const next = higher.length ? oldest(b, higher) : '';
        return next !== '' && months.has(next);
    };
    const contractKeys = ['contract', 'contract_broker'];
    const afterAppointment = ['screening', 'obtain', 'application', ...contractKeys];
    const k: QsKpi = { register: 0, interview: 0, appointment: 0, contract: 0 };
    for (const b of leads) {
        if (reached(b, ['register'])) k.register += 1;
        if (reached(b, ['interview', 'tour'], ['appointment', ...afterAppointment])) k.interview += 1;
        if (reached(b, ['appointment'], afterAppointment)) k.appointment += 1;
        if (b.status === '契約済み' && reached(b, contractKeys)) k.contract += 1;
    }
    return k;
};

const LEAD_DATE_KEYS = ['register', 'interview', 'tour', 'appointment', 'screening', 'obtain', 'application', 'contract', 'contract_broker'];

/**
 * 反響実績（範囲 × 列）。now はその期、last は前の期の同じ列（v2.2.337 前年比）。
 * ⚠️ leads は販促媒体別反響推移と同じ顧客（注文は show_dashboard = 1。建売はここで show_dashboard = 1 に絞る）。
 */
export const leadStats = (division: QsDivision, year: number, scopes: ScopeSet[], leads: QsRow[]): Record<string, QsLeadStat> => {
    const { columns } = buildColumns(year);
    const allMonths = columns.filter(c => c.kind === 'month').map(c => c.key);
    const both = new Set([...allMonths, ...allMonths.map(lastYearOf)]);
    const count = division === 'spec' ? countKpiSpec : countKpi;
    // ⚠️ 日付は先に1回だけ 'YYYY-MM' にしておく（列の数 × 範囲の数だけ直さないため。ym は2回かけても同じ値。空かどうかも変わらない）
    const rows = (division === 'spec' ? leads.filter(o => Number(o.show_dashboard) === 1) : leads)
        .map(b => ({ ...b, ...Object.fromEntries(LEAD_DATE_KEYS.map(key => [key, ym(b[key])])) }))
        .filter(b => LEAD_DATE_KEYS.some(key => both.has(s(b[key]))));
    return Object.fromEntries(scopes.map(scope => {
        const own = rows.filter(b => scope.shops === null || scope.shops.has(s(b.shop)));
        return [scope.id, Object.fromEntries(columns.map(col => [col.key, {
            now: count(own, new Set(col.months)),
            last: count(own, new Set(col.months.map(lastYearOf))),
        }]))];
    }));
};
