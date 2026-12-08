import { fiscalRange, fiscalYearOf, monthsBetween } from '../period/fiscal';

/**
 * 営業別契約率の数え方・並べ替え・条件（v2.2.360 新規。header/activity/StaffContractRate.tsx から移した）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 集計は ② の features/staffContract.ts（GET staff_contract_rate）。ここは画面に出すための割り算と並べ替えだけ。
 * ⚠️ 歩留まりの割り算は画面で行う（分母が0のときに — と出すのは見せ方の判断。② は件数だけ返す）。
 * ⚠️ 見られる人（canViewStaffContract）は ② の同じ名前の関数と同じ条件にすること。
 *
 * @example
 *   const sorted = sortStaffRows(rows, 'contractRate', 'desc');
 *   percent(rate(row.contract, row.talk)) // '12.5%' / '—'
 * ─────────────────────────────────────────────
 */

export type StaffContractRow = {
    name: string;
    /** ⚠️ 複数ブランドに登録されている人は ` / ` でつながっている */
    shop: string;
    section: string;
    /** 商談顧客数（契約率の分母） */
    talk: number;
    next: number;
    /** 契約数。⚠️ 顧客DBの `status = 契約済み` を現担当で数えたもの */
    contract: number;
    /** 担当変更理由ごとの件数。⚠️ キーは ② が返す reasonLabels。⚠️ 左の契約率とは別の集計（担当変更前の営業・反響取得日） */
    reasons: Record<string, number>;
};

export type StaffContractCoverage = { sheets: number; withStaff: number };

/** 店舗の選択肢。⚠️ section は課を選んだときの絞り込みに使う */
export type StaffContractShop = { name: string; section: string };

/** ② の staff_contract_rate の応答 */
export type StaffContractData = {
    status: 'ok';
    /** 報告対象の年度（staff_list.period） */
    period: string;
    department: Department;
    rows: StaffContractRow[];
    /** 課の選択肢（⚠️ ② の順のまま。並べ直さない） */
    sections: string[];
    shops: StaffContractShop[];
    coverage: StaffContractCoverage;
    /** 担当変更理由の列の順（⚠️ 画面に8つを書き写さない） */
    reasonLabels: string[];
};

/** 部門。⚠️ ② の department にそのまま送る値（order … master_data / spec … master_data_kaeru） */
export type Department = 'order' | 'spec';
export const DEPARTMENTS: { value: Department; label: string; division: string }[] = [
    { value: 'order', label: '注文営業', division: '注文事業' },
    { value: 'spec', label: '建売営業', division: '建売分譲事業' },
];

/** 開いている事業から部門を決める（⚠️ 建売だけ spec。中古などは注文にする。中古の集計は無いため） */
export const departmentOf = (category: string): Department => (category === 'spec' ? 'spec' : 'order');

/** 見られる人（v2.2.360〜 一般（ordinary）以外。⚠️ 権限が空の人は見られない）。⚠️ ② の canViewStaffContract と同じ */
export const canViewStaffContract = (authority: string): boolean => authority !== '' && authority !== 'ordinary';

/** ② に送る条件（⚠️ URL のキーも同じ） */
export type StaffContractQuery = { department: Department; from: string; to: string; section: string; shop: string };

/** ② に送る形（⚠️ 空の条件は送らない） */
export const staffContractParams = (q: StaffContractQuery): Record<string, string> => {
    const p: Record<string, string> = { department: q.department, from: q.from, to: q.to };
    if (q.section !== '') p.section = q.section;
    if (q.shop !== '') p.shop = q.shop;
    return p;
};

/** 今の期（6月〜5月）と、期間の選択肢（3期前の6月〜今の期の5月）。⚠️ 競合サマリーと同じ範囲 */
export const staffContractTerm = (now: Date = new Date()) => {
    const year = fiscalYearOf(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
    const term = fiscalRange(year);
    return { term, months: monthsBetween(fiscalRange(year - 3).start, term.end) };
};

/**
 * 歩留まり（%。小数1桁）。
 * ⚠️⚠️ 分母が0のときは null（`0%` と出さない。「商談の記録が無い」と「商談したが契約が無い」は意味が違う）。
 */
export const rate = (count: number, denominator: number): number | null =>
    denominator === 0 ? null : Math.round((count / denominator) * 1000) / 10;

export const percent = (value: number | null): string => (value === null ? '—' : `${value.toFixed(1)}%`);

/** 担当変更理由の列の並べ替えキーの頭（⚠️ 理由名を直接キーにすると name などと衝突する恐れがある） */
export const REASON_PREFIX = 'reason:';

export type StaffSortKey =
    | 'name' | 'shop' | 'section' | 'talk' | 'next' | 'nextRate' | 'contract' | 'contractRate'
    | `${typeof REASON_PREFIX}${string}`;
export type SortOrder = 'asc' | 'desc';

/** 並べ替え用の値。⚠️ 率の null は一番下へ回す（-1）。⚠️ 理由の列は0件の人も0として並べる */
const sortValueOf = (row: StaffContractRow, key: StaffSortKey): number | string => {
    if (key.startsWith(REASON_PREFIX)) return row.reasons?.[key.slice(REASON_PREFIX.length)] ?? 0;
    switch (key) {
        case 'name': return row.name;
        case 'shop': return row.shop;
        case 'section': return row.section;
        case 'talk': return row.talk;
        case 'next': return row.next;
        case 'nextRate': return rate(row.next, row.talk) ?? -1;
        case 'contract': return row.contract;
        case 'contractRate': return rate(row.contract, row.talk) ?? -1;
        default: return 0;
    }
};

/** 並べ替え（⚠️ 同じ値は名前の順で安定させる。並べ替えのたびに順が変わらないように） */
export const sortStaffRows = (rows: StaffContractRow[], key: StaffSortKey, order: SortOrder): StaffContractRow[] =>
    [...rows].sort((a, b) => {
        const x = sortValueOf(a, key);
        const y = sortValueOf(b, key);
        if (typeof x === 'string' || typeof y === 'string') {
            return order === 'asc' ? String(x).localeCompare(String(y), 'ja') : String(y).localeCompare(String(x), 'ja');
        }
        if (x === y) return a.name.localeCompare(b.name, 'ja');
        return order === 'asc' ? x - y : y - x;
    });

/** KPI カードの合計（⚠️ 表と同じ行で数える） */
export const staffTotalsOf = (rows: StaffContractRow[]) => ({
    staff: rows.length,
    talk: rows.reduce((a, r) => a + r.talk, 0),
    next: rows.reduce((a, r) => a + r.next, 0),
    contract: rows.reduce((a, r) => a + r.contract, 0),
});
