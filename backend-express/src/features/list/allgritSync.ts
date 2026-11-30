import type { RowDataPacket } from 'mysql2/promise';
import type { Tx } from '../../db/pool';

/**
 * ALLGRIT の反響を顧客台帳へ取り込むときに足す値（v2.2.314。roll = 'insert' から呼ぶ）。
 *
 * ─────────────────────────────────────────────
 * ALLGRIT の CSV の全項目は allGrit_db に、全項目を連結した文は inquiry_customer.remarks に入っている
 * （sync の runAllGrit.ts → ① allgrit_db_order.php）。反響一覧の画面はそれを持っていないので、② で読んで足す。
 *
 *   remarks … 画面が送った remarks（事前アンケート）の後ろに反響の remarks を付ける
 *   その他  … allGrit_db の値を、顧客台帳の対応する列に入れる（ALLGRIT_COLUMNS）
 *
 * ⚠️ 顧客台帳の値は消さない。入れるのは、画面が値を送らなかった（または空で送った）列で、
 *   かつ既にある顧客なら台帳のその列が空のときだけ。
 * ⚠️ 対象は注文（order）の、inquiry_id が `allgrit` で始まる反響だけ（portal/allgrit_order.php が付ける）。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket {
  [key: string]: unknown;
}

/** 反響の inquiry_id の接頭辞（① portal/allgrit_order.php の `'allgrit' . $id`） */
const ALLGRIT_PREFIX = 'allgrit';

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/** 生年月日。⚠️ 顧客台帳は YYYY-MM-DD。読めない形は入れない（備考には残る） */
const birthDate = (value: string): string => {
  const m = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(value);
  return m === null ? '' : `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
};

/** 予算。⚠️ 顧客台帳は「3000万円」の形。CSV は「3000」「3000万」などで来る */
const budget = (value: string): string => {
  if (/^\d[\d,]*$/.test(value)) return `${value}万円`;
  if (/^\d[\d,]*万$/.test(value)) return `${value}円`;
  return value;
};

/** 顧客台帳の列 ← allGrit_db の列。⚠️ 値を変換・除外するものは convert で空にする */
const ALLGRIT_COLUMNS: ReadonlyArray<{ master: string; raw: string; convert?: (v: string) => string }> = [
  // ⚠️ 「無回答」「その他」は入れない（顧客台帳は 男性／女性）
  { master: 'customer_contacts_gender', raw: 'gender_allGrit', convert: (v) => (v === '男性' || v === '女性' ? v : '') },
  { master: 'customer_contacts_birth_date', raw: 'birth_allGrit', convert: birthDate },
  { master: 'budget', raw: 'budget_allGrit', convert: budget },
  // ⚠️ 未入力は「 ~ 」で来る
  { master: 'customer_contacts_preferred_contact_time', raw: 'call_time_allGrit', convert: (v) => (v.replace(/\s/g, '') === '~' ? '' : v) },
  { master: 'house_hunting_motivation', raw: 'motivation_allGrit' },
  { master: 'desired_pref', raw: 'pref_allGrit' },
  { master: 'desired_area1_address', raw: 'city_allGrit' },
  { master: 'desired_area2_address', raw: 'city_allGrit2' },
  { master: 'desired_area3_address', raw: 'city_allGrit3' },
];

export interface AllgritSyncInput {
  category: string;
  inquiryId: string;
  /** 顧客台帳のテーブル（save.ts の MASTER_TABLE を通した値） */
  table: string;
  /** 顧客台帳の id */
  id: string;
  /** 顧客台帳に既に行があるか */
  exists: boolean;
  /** 画面が送った本文 */
  data: Record<string, unknown>;
}

/**
 * 顧客台帳に足す列と値を返す。ALLGRIT の反響でなければ空。
 * ⚠️ 返した列は呼び出し元が INSERT / UPDATE に加える（同じ列があれば値を差し替える）。
 */
export const allgritSyncValues = async (tx: Tx, input: AllgritSyncInput): Promise<Record<string, string>> => {
  const { category, inquiryId, table, id, exists, data } = input;
  if (category !== 'order' || !inquiryId.startsWith(ALLGRIT_PREFIX)) return {};

  const rawId = inquiryId.slice(ALLGRIT_PREFIX.length);
  const rawColumns = ALLGRIT_COLUMNS.map((c) => c.raw);
  const masterColumns = ALLGRIT_COLUMNS.map((c) => c.master);

  const [inquiryRows, rawRows, masterRows] = await Promise.all([
    tx.query<DynamicRow>('SELECT remarks FROM inquiry_customer WHERE inquiry_id = ?', [inquiryId]),
    // ⚠️ id_allGrit に UNIQUE キーは無い。重なっていたら新しい行を使う
    tx.query<DynamicRow>(`SELECT ${rawColumns.join(', ')} FROM allGrit_db WHERE id_allGrit = ? ORDER BY id DESC LIMIT 1`, [rawId]),
    exists
      ? tx.query<DynamicRow>(`SELECT ${masterColumns.join(', ')} FROM ${table} WHERE id = ?`, [id])
      : Promise.resolve([] as DynamicRow[]),
  ]);

  const result: Record<string, string> = {};

  const raw = rawRows[0];
  const current = masterRows[0];
  if (raw !== undefined) {
    for (const { master, raw: rawColumn, convert } of ALLGRIT_COLUMNS) {
      if (text(data[master]) !== '') continue;
      if (current !== undefined && text(current[master]) !== '') continue;
      const source = text(raw[rawColumn]);
      const value = convert ? convert(source) : source;
      if (value !== '') result[master] = value;
    }
  }

  const inquiryRemarks = text(inquiryRows[0]?.remarks);
  const sentRemarks = text(data.remarks);
  if (inquiryRemarks !== '' && !sentRemarks.includes(inquiryRemarks)) {
    result.remarks = sentRemarks === '' ? inquiryRemarks : `${sentRemarks}\n${inquiryRemarks}`;
  }

  return result;
};
