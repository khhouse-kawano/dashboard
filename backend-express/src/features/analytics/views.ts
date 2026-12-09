import type { Connection } from 'mysql2/promise';
import { STAFF_SQL } from '../analysis/dimensions';
import { resolveTrendMedium } from '../analysis/trendMedium';

/**
 * 分析ビュー（v2.2.372。DRAFT_MCP.md 段階3）。
 *
 * ─────────────────────────────────────────────
 * よく使う数え方を分析DB のビューに固定し、Claude が毎回むずかしい JOIN・日付の扱いを書かなくても、同じ問いに同じ数字が返るようにする。
 * ⚠️ 本物の VIEW ではなく、作り直しのたびに analytics_build の中に計算済みの表（索引つき）として作り、ほかの表と一緒に入れ替える。
 *   VIEW だと読むたびに計算し直し、ビューどうしの JOIN が 15 秒の上限に掛かった（v2.2.372 の確かめ）。
 * ⚠️ 対象は注文（master_data）と建売（master_data_kaeru）の show_dashboard = 1 の顧客（画面と同じ）。中古リノベは次の版。
 * ⚠️⚠️ 実績日起算は teamSummary/kpi.ts（＝販促媒体別反響推移の getValue）をそのまま SQL にしたもの。片方だけ直さないこと。
 *   月は日付の「-」を「/」にした先頭7文字（'YYYY/MM'）。
 * ⚠️ 販促媒体は analysis/trendMedium.ts の式（画面と同じ項目名）。媒体マスタを本番から読んで式を作る。
 * ─────────────────────────────────────────────
 */

/** 日付の列 → 'YYYY/MM/DD'（空は NULL）。⚠️ kpi.ts の dayOf と同じく TRIM しない */
const day = (column: string | null): string =>
  column === null ? 'CAST(NULL AS CHAR)' : `NULLIF(REPLACE(COALESCE(m.${column}, ''), '-', '/'), '')`;

/** いちばん古い日（どれも空なら NULL）。⚠️ LEAST は NULL があると NULL になるので、空は '9999' にしてから比べる */
const oldest = (...columns: string[]): string =>
  columns.length === 1 ? columns[0] : `NULLIF(LEAST(${columns.map((c) => `COALESCE(${c}, '9999')`).join(', ')}), '9999')`;

/** 事業ごとの日付の列（⚠️ 同じ列が事業で別の意味。teamSummary/index.ts の CUSTOMER_COLUMNS と同じ） */
const DATE_COLUMNS = {
  order: {
    register: 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99',
    interview: 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7',
    tour: null,
    appointment: 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA',
    screening: 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR',
    obtain: null,
    application: null,
    contract: 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG',
    contract_broker: null,
  },
  spec: {
    register: 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99',
    interview: 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7',
    tour: 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG',
    appointment: 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA',
    screening: 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR',
    obtain: 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV',
    application: 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG',
    contract: 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW',
    contract_broker: 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0',
  },
} as const;
type Division = keyof typeof DATE_COLUMNS;
const DATE_KEYS = Object.keys(DATE_COLUMNS.order) as (keyof typeof DATE_COLUMNS.order)[];
const TABLE: Record<Division, string> = { order: 'master_data', spec: 'master_data_kaeru' };
const SHOP_DIVISION: Record<Division, string> = { order: '注文事業', spec: '建売分譲事業' };

const customerSelect = async (db: string, division: Division): Promise<string> => {
  const [actual, cohort] = await Promise.all([
    resolveTrendMedium(division === 'spec' ? 'kaeru' : 'order', true),
    resolveTrendMedium(division === 'spec' ? 'kaeru' : 'order', false),
  ]);
  const dates = DATE_KEYS.map((k) => `${day(DATE_COLUMNS[division][k])} AS d_${k}`).join(',\n    ');
  return `SELECT
    '${division}' AS division,
    m.id AS customer_id,
    COALESCE(m.in_charge_store, '') AS store,
    COALESCE(s.section, '') AS section,
    COALESCE(s.brand, '') AS brand,
    COALESCE(s.area, '') AS store_area,
    COALESCE(s.report_flag, 0) AS report_store,
    ${STAFF_SQL} AS staff,
    COALESCE(m.in_charge_user, '') AS staff_current,
    COALESCE(m.status, '') AS status,
    ${actual.sql} AS medium_actual,
    ${cohort.sql} AS medium_cohort,
    TRIM(REPLACE(REPLACE(COALESCE(m.sales_promotion_name, ''), '\\r', ''), '\\n', '')) AS medium_raw,
    COALESCE(m.hp_campaign, '') AS hp_campaign,
    m.customer_contacts_email AS mail_key,
    m.customer_contacts_mobile_phone_number AS mobile_key,
    ${dates}
  FROM ${db}.\`${TABLE[division]}\` m
  LEFT JOIN ${db}.\`shop_list\` s ON s.shop = m.in_charge_store AND s.division = '${SHOP_DIVISION[division]}'
  WHERE m.show_dashboard = 1`;
};

/** 実績日起算の1つの枝（顧客×KPI×月） */
const branch = (db: string, kpi: string, month: string, where: string, division: Division): string =>
  `SELECT division, customer_id, '${kpi}' AS kpi, LEFT(${month}, 7) AS month, store, section, staff, medium_actual, status
     FROM ${db}.v_customer WHERE division = '${division}' AND ${where}`;

const kpiActualSql = (db: string): string => {
  // 注文：kpi.ts の orderIn
  const later = ['d_appointment', 'd_screening', 'd_contract'];
  const order = [
    branch(db, 'register', 'd_register', 'd_register IS NOT NULL', 'order'),
    branch(db, 'interview', 'd_interview', 'd_interview IS NOT NULL', 'order'),
    ...later.map((c) => branch(db, 'interview', c, `d_interview IS NULL AND ${c} IS NOT NULL`, 'order')),
    branch(db, 'appointment', 'd_interview', `d_interview IS NOT NULL AND (${later.map((c) => `${c} IS NOT NULL`).join(' OR ')})`, 'order'),
    ...later.map((c) => branch(db, 'appointment', c, `d_interview IS NULL AND ${c} IS NOT NULL`, 'order')),
    branch(db, 'contract', 'd_contract', "d_contract IS NOT NULL AND status IN ('契約済み', '解約')", 'order'),
  ];
  // 建売：kpi.ts の kaeruIn（その工程のいちばん古い日。空なら上の工程のいちばん古い日）
  const contractDays = ['d_contract', 'd_contract_broker'];
  const aboveAppointment = ['d_screening', 'd_obtain', 'd_application', ...contractDays];
  const interviewDay = `COALESCE(${oldest('d_interview', 'd_tour')}, ${oldest('d_appointment', ...aboveAppointment)})`;
  const appointmentDay = `COALESCE(d_appointment, ${oldest(...aboveAppointment)})`;
  const contractDay = oldest(...contractDays);
  const spec = [
    branch(db, 'register', 'd_register', 'd_register IS NOT NULL', 'spec'),
    branch(db, 'interview', interviewDay, `${interviewDay} IS NOT NULL`, 'spec'),
    branch(db, 'appointment', appointmentDay, `${appointmentDay} IS NOT NULL`, 'spec'),
    branch(db, 'contract', contractDay, `status = '契約済み' AND ${contractDay} IS NOT NULL`, 'spec'),
  ];
  // ⚠️ 注文は1人が同じ KPI で複数の月に立つことがある（面談日が空で、次アポ・審査・契約の月が違う）。同じ月の重なりは DISTINCT で1行に
  return `SELECT DISTINCT * FROM (\n${[...order, ...spec].join('\nUNION ALL\n')}\n) k`;
};

const storeSql = (db: string): string => `SELECT
    CASE division WHEN '注文事業' THEN 'order' WHEN '建売分譲事業' THEN 'spec' WHEN '中古リノベ' THEN 'used' WHEN '不動産企画室' THEN 'realty' ELSE '' END AS division,
    division AS division_name, shop AS store, section, brand, area, report_flag, show_flag,
    resister_goal AS register_goal, reserve_goal
  FROM ${db}.\`shop_list\` WHERE COALESCE(shop, '') <> ''`;

const mediumSql = (db: string): string => `SELECT division, medium_actual, medium_cohort, medium_raw,
    CASE WHEN TRIM(hp_campaign) <> '' THEN 'あり' ELSE 'なし' END AS campaign, COUNT(*) AS customers
  FROM ${db}.v_customer GROUP BY division, medium_actual, medium_cohort, medium_raw, campaign`;

export interface ViewDef {
  name: string;
  title: string;
  description: string;
  columns: Record<string, string>;
}

/** describe_schema に出す説明（⚠️ 列の名前は下の SQL と合わせる） */
export const ANALYTICS_VIEWS: readonly ViewDef[] = [
  {
    name: 'v_kpi_actual',
    title: '【ビュー】実績日起算の KPI（顧客×KPI×月）',
    description:
      '総反響・来場・次アポ・契約を実績日起算（それぞれの日付の月）で数えるための表。チームサマリー・販促媒体別反響推移と同じ数え方。' +
      '注文と建売の show_dashboard = 1 の顧客。⚠️ 件数は必ず COUNT(DISTINCT customer_id)（注文は1人が同じ KPI で複数の月に立つことがある）。' +
      '例：月×店舗の契約数 … SELECT month, store, COUNT(DISTINCT customer_id) FROM v_kpi_actual WHERE division = \'order\' AND kpi = \'contract\' AND month BETWEEN \'2026/04\' AND \'2026/09\' GROUP BY month, store',
    columns: {
      division: "事業（order＝注文営業 / spec＝建売営業）",
      customer_id: '顧客の id（master_data.id / master_data_kaeru.id）',
      kpi: "register＝総反響 / interview＝来場（建売は内覧を含む） / appointment＝次アポ / contract＝契約",
      month: "数える月（'YYYY/MM'）",
      store: '担当店舗（in_charge_store）',
      section: '営業課（shop_list）',
      staff: '担当営業（「◯◯店 管理」は旧担当に読み替え。固定の道具の staff と同じ）',
      medium_actual: '販促媒体（実績日起算の画面と同じ項目名）',
      status: 'ステータス',
    },
  },
  {
    name: 'v_customer',
    title: '【ビュー】顧客（注文・建売をまとめたもの）',
    description:
      '注文と建売の show_dashboard = 1 の顧客を1つにまとめ、事業・店舗・営業課・担当（読み替え済み）・販促媒体（画面と同じ項目名）・各工程の日付（YYYY/MM/DD にそろえた）を持たせた表。' +
      '⚠️ 日付の意味は事業で違うものがある（建売の d_application は注文には無い）。月は LEFT(d_xxx, 7)。',
    columns: {
      division: 'order＝注文営業 / spec＝建売営業',
      customer_id: '顧客の id',
      store: '担当店舗', section: '営業課', brand: 'ブランド（shop_list）', store_area: '店舗の所在地の県（顧客の住所ではない）',
      report_store: '集計の対象の店舗（shop_list.report_flag = 1）',
      staff: '担当営業（「◯◯店 管理」は旧担当に読み替え）', staff_current: '今の担当（読み替え前）',
      status: 'ステータス（見込み・契約済み・失注・解約など）',
      medium_actual: '販促媒体（実績日起算の画面＝販促媒体別動向と同じ項目名）',
      medium_cohort: '販促媒体（反響日起算の画面＝顧客分析と同じ項目名）',
      medium_raw: '販促媒体の元の値（空白・改行を除いた）', hp_campaign: 'ホームページのキャンペーン名',
      mail_key: 'メールの代理キー（反響 inquiry_customer.mail などと JOIN できる）', mobile_key: '携帯の代理キー',
      d_register: '反響日', d_interview: '初回面談（来場）日', d_tour: '内覧日（建売）', d_appointment: '次アポ（第二面談）日',
      d_screening: '事前審査日', d_obtain: '取得日（建売）', d_application: '申込日（建売）', d_contract: '契約日', d_contract_broker: '仲介の契約日（建売）',
    },
  },
  {
    name: 'v_store',
    title: '【ビュー】店舗',
    description: '店舗の一覧（事業・営業課・ブランド・県・集計の対象か・目標）。',
    columns: {
      division: 'order / spec / used / realty', division_name: '事業の名前', store: '店舗', section: '営業課', brand: 'ブランド', area: '所在地の県',
      report_flag: '1＝集計の対象', show_flag: '1＝画面に出す', register_goal: '反響の目標', reserve_goal: '来場予約の目標',
    },
  },
  {
    name: 'v_medium',
    title: '【ビュー】販促媒体の名寄せ',
    description: '元の販促媒体の値が、画面の項目名（実績日起算・反響日起算）のどれにまとめられているかと顧客数。媒体の数字が画面と合わないときに見る。',
    columns: {
      division: 'order / spec', medium_actual: '実績日起算の項目名', medium_cohort: '反響日起算の項目名', medium_raw: '元の値',
      campaign: 'キャンペーン名の有無', customers: '顧客数',
    },
  },
];

export const VIEW_NAMES: ReadonlySet<string> = new Set(ANALYTICS_VIEWS.map((v) => v.name));

const T = 'VARCHAR(255)';
/** 計算済みの表の列（⚠️ 名前と順は各 SELECT と同じ。⚠️ 型を決めておく：CREATE TABLE … AS SELECT だと TEXT になり索引を張れない） */
const COLUMNS: Record<string, [string, string][]> = {
  v_customer: [
    ['division', 'VARCHAR(8)'], ['customer_id', 'VARCHAR(64)'], ['store', T], ['section', T], ['brand', T], ['store_area', T],
    ['report_store', 'INT'], ['staff', T], ['staff_current', T], ['status', T], ['medium_actual', T], ['medium_cohort', T],
    ['medium_raw', 'TEXT'], ['hp_campaign', 'TEXT'], ['mail_key', 'CHAR(64) CHARACTER SET ascii'], ['mobile_key', 'CHAR(64) CHARACTER SET ascii'],
    ...DATE_KEYS.map((k): [string, string] => [`d_${k}`, T]),
  ],
  v_kpi_actual: [
    ['division', 'VARCHAR(8)'], ['customer_id', 'VARCHAR(64)'], ['kpi', 'VARCHAR(16)'], ['month', 'VARCHAR(16)'],
    ['store', T], ['section', T], ['staff', T], ['medium_actual', T], ['status', T],
  ],
  v_store: [
    ['division', 'VARCHAR(8)'], ['division_name', T], ['store', T], ['section', T], ['brand', T], ['area', T],
    ['report_flag', 'INT'], ['show_flag', 'INT'], ['register_goal', 'INT'], ['reserve_goal', 'INT'],
  ],
  v_medium: [
    ['division', 'VARCHAR(8)'], ['medium_actual', T], ['medium_cohort', T], ['medium_raw', 'TEXT'], ['campaign', 'VARCHAR(8)'], ['customers', 'INT'],
  ],
};

/**
 * ビュー（計算済みの表）を作る。db は作り直しの途中のデータベース（analytics_build）。失敗した表の名前と理由を返す。
 * ⚠️ v_kpi_actual・v_medium は v_customer から作るので、v_customer が先。
 */
export const createViews = async (admin: Connection, dbName: string): Promise<{ table: string; message: string }[]> => {
  const db = `\`${dbName}\``;
  const errors: { table: string; message: string }[] = [];
  const defs: [string, () => Promise<string> | string, string[]][] = [
    ['v_customer', async () => `${await customerSelect(db, 'order')}\nUNION ALL\n${await customerSelect(db, 'spec')}`,
      ['KEY ak_customer (division, customer_id)', 'KEY ak_mail (mail_key)', 'KEY ak_mobile (mobile_key)', 'KEY ak_store (store)']],
    ['v_kpi_actual', () => kpiActualSql(db), ['KEY ak_kpi (division, kpi, month)', 'KEY ak_customer (division, customer_id)', 'KEY ak_store (store)']],
    ['v_store', () => storeSql(db), []],
    ['v_medium', () => mediumSql(db), []],
  ];
  for (const [name, sql, keys] of defs) {
    const cols = COLUMNS[name] ?? [];
    const table = `${db}.\`${name}\``;
    try {
      await admin.query(`DROP TABLE IF EXISTS ${table}`);
      await admin.query(`CREATE TABLE ${table} (${[...cols.map(([c, t]) => `\`${c}\` ${t} NULL`), ...keys].join(', ')}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await admin.query(`INSERT INTO ${table} (${cols.map(([c]) => `\`${c}\``).join(', ')}) ${await sql()}`);
    } catch (error) {
      errors.push({ table: name, message: (error instanceof Error ? error.message : String(error)).slice(0, 500) });
    }
  }
  return errors;
};
