import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../db/pool';

/**
 * イベントカレンダーの1か月分（GET。v2.2.326。request: calendar_month。frontend/src/components/calendar/Calendar.tsx）。
 *
 * ─────────────────────────────────────────────
 * 引数：month（'YYYY/MM'。無い・形が違うときは今月）
 * 応答：{ status: 'ok', month, event, reserved, customer, shop }
 *   event    … その月にかかるイベント（flag = 1）。⚠️ 画面の式 !(終了日 < 月初 || 開始日 > 月末) と同じ
 *   reserved … その月の実績（reserved_calendar.date が月の中）。⚠️ 画面の r.date.includes('YYYY-MM') と同じ
 *   customer … 反響集計（モーダル）の「PGクラウドの数」に使う顧客。⚠️ 初回面談日か契約日がその月の人だけ
 *              （画面は c.reserve.includes(月)・c.contract.includes(月) で数える。列と形は ① の customer_list.php と同じ）
 *   shop     … 店舗（shop_list の division = 注文事業・report_flag = 1。2026-12-02 の指示。並びは id 順）
 *   campaign … 社内キャンペーン（v2.2.347。internal_campaign のその月にかかるもの。書き込みは calendarContents.ts の internal_campaign_save）
 *   ⚠️ v2.2.347 event の各行に contents（イベント内容。JSON の配列の文字列）が入る（SELECT * のため）。
 * ⚠️ 書き込み（calendar_add / calendar_change）は今までどおり ① の POST。書いたあと画面がこの月を読み直す。
 * ⚠️ 予備は POST の calendar・shop_list・customer_list（全件）。② に届かないとき画面が切り替えて、画面で月を絞る。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket {
  [key: string]: unknown;
}

const pad = (n: number): string => String(n).padStart(2, '0');

/** 'YYYY/MM' → 月初・月末（'YYYY-MM-DD'）。⚠️ 形が違えば今月（日本時間） */
export const monthRange = (value: unknown, now: Date = new Date()): { month: string; first: string; last: string } => {
  let year: number;
  let month: number;
  if (typeof value === 'string' && /^\d{4}\/(0[1-9]|1[0-2])$/.test(value)) {
    [year, month] = value.split('/').map(Number);
  } else {
    const jst = new Date(now.getTime() + 9 * 3600 * 1000);
    year = jst.getUTCFullYear();
    month = jst.getUTCMonth() + 1;
  }
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { month: `${year}/${pad(month)}`, first: `${year}-${pad(month)}-01`, last: `${year}-${pad(month)}-${pad(lastDay)}` };
};

const EVENT_SQL = 'SELECT * FROM event_calendar WHERE flag = 1 AND startDate <= ? AND endDate >= ?';
const RESERVED_SQL = 'SELECT * FROM reserved_calendar WHERE date BETWEEN ? AND ?';
/** ⚠️ 列と別名は ① の handlers/customer_list.php と同じ（初回面談日＝01J82Z5F1GQB…、第二面談＝01JSENACS…） */
const CUSTOMER_SQL = `
  SELECT register, reserve, second_reserve, contract, shop, section FROM (
    SELECT
      REPLACE(COALESCE(m.step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99, ''), '-', '/') AS register,
      REPLACE(COALESCE(m.step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7, ''), '-', '/') AS reserve,
      REPLACE(COALESCE(m.step_migration_item_01JSENACS2FC422ZHEZWNSXNYA, ''), '-', '/') AS second_reserve,
      REPLACE(COALESCE(m.step_migration_item_01J82Z5F1RR18Z792C7KZS88QG, ''), '-', '/') AS contract,
      COALESCE(m.in_charge_store, '') AS shop,
      COALESCE(s.section, '') AS section
    FROM master_data m
    LEFT JOIN (SELECT shop, MIN(section) AS section FROM shop_list WHERE shop <> '' GROUP BY shop) s ON s.shop = m.in_charge_store
    WHERE m.show_dashboard = 1
  ) c
  WHERE c.reserve LIKE ? OR c.contract LIKE ?`;
const SHOP_SQL = `SELECT brand, shop, section, area, division FROM shop_list WHERE division = '注文事業' AND report_flag = 1 ORDER BY id`;
/** ⚠️ v2.2.347 社内キャンペーン（その月にかかるもの。イベントと同じ条件）。⚠️ 日付は画面のイベントと同じ 'YYYY-MM-DD' の文字列で返す */
const CAMPAIGN_SQL = `SELECT id, DATE_FORMAT(start_date, '%Y-%m-%d') AS startDate, DATE_FORMAT(end_date, '%Y-%m-%d') AS endDate, title, contents
  FROM internal_campaign WHERE start_date <= ? AND end_date >= ? ORDER BY start_date, id`;

export const runCalendarMonth = async (body: Record<string, unknown>): Promise<Record<string, unknown>> => {
  const { month, first, last } = monthRange(body.month);
  const like = `%${month}%`;
  const [event, reserved, customer, shop, campaign] = await Promise.all([
    query<DynamicRow>(EVENT_SQL, [last, first]),
    query<DynamicRow>(RESERVED_SQL, [first, last]),
    query<DynamicRow>(CUSTOMER_SQL, [like, like]),
    query<DynamicRow>(SHOP_SQL),
    query<DynamicRow>(CAMPAIGN_SQL, [last, first]),
  ]);
  return { status: 'ok', month, event, reserved, customer, shop, campaign };
};
