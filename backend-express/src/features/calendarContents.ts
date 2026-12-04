import type { RowDataPacket } from 'mysql2/promise';
import { execute, query } from '../db/pool';

/**
 * カレンダーのイベント内容（プレゼント）と社内キャンペーン（v2.2.347。frontend/src/components/calendar/Calendar.tsx）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 内容は JSON の配列の文字列で持つ（event_calendar.contents・internal_campaign.contents。例 ["Amazonギフトカード20,000円分","Refa"]）。
 *   ⚠️ 形をそろえるのは normalizeContents だけ（① の core/calendar.php の calendarContentsJson も同じ決まり）。
 * calendar_contents_suggest（GET）… 入力の候補。今までに入れた内容を、使われた回数の多い順に返す（イベントと社内キャンペーンの両方から）。
 * internal_campaign_save（POST）… 社内キャンペーンの追加・変更・削除（action = add / update / delete）。
 *   ⚠️ 読み込みは calendar_month の campaign（calendarMonth.ts）。
 *   ⚠️ 社内キャンペーンは event_calendar に入れない（顧客DB のイベントの選択肢・イベント集計などに混ざるため。2026-12-04 の決定）。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket { [key: string]: unknown }
type Result = { httpStatus: number; body: Record<string, unknown> };

/** 1つの内容の長さ・1件の数の上限 */
export const CONTENT_MAX_LENGTH = 100;
export const CONTENTS_MAX_ITEMS = 30;

/**
 * 1つの内容の小さな差を丸める（2026-12-04 の指示）。全角の英数字・記号は半角に、空白の続きは1つに、前後の空白は落とす。
 * ⚠️ ① の core/calendar.php の calendarContentItem（mb_convert_kana の 'as'）と同じ（片方だけ直さない）。
 */
export const tidyContent = (value: string): string => value
  .replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
  .replace(/[\s　]+/g, ' ')
  .trim();

/**
 * 内容をそろえる（配列でも JSON の文字列でも受ける）。小さな差を丸め（tidyContent）、空と重複を除く。
 * @returns JSON の配列の文字列。1つも無ければ null（列は NULL ＝ 未入力）
 */
export const normalizeContents = (value: unknown): string | null => {
  let list: unknown = value;
  if (typeof value === 'string') {
    if (value.trim() === '') return null;
    try { list = JSON.parse(value); } catch { list = [value]; }
  }
  if (!Array.isArray(list)) return null;
  const seen = new Set<string>();
  const items: string[] = [];
  for (const v of list) {
    if (typeof v !== 'string' && typeof v !== 'number') continue;
    const item = tidyContent(String(v)).slice(0, CONTENT_MAX_LENGTH);
    if (item === '' || seen.has(item)) continue;
    seen.add(item);
    items.push(item);
    if (items.length >= CONTENTS_MAX_ITEMS) break;
  }
  return items.length === 0 ? null : JSON.stringify(items);
};

/** JSON の配列の文字列 → 配列（読めなければ空） */
export const parseContents = (value: unknown): string[] => {
  if (typeof value !== 'string' || value.trim() === '') return [];
  try {
    const list = JSON.parse(value);
    return Array.isArray(list) ? list.filter((v): v is string => typeof v === 'string' && v.trim() !== '') : [];
  } catch {
    return [];
  }
};

/** 入力の候補（使われた回数の多い順。同じ回数は名前順） */
export const runCalendarContentsSuggest = async (): Promise<Record<string, unknown>> => {
  const rows = await query<DynamicRow>(
    `SELECT contents FROM event_calendar WHERE flag = 1 AND contents IS NOT NULL
     UNION ALL SELECT contents FROM internal_campaign WHERE contents IS NOT NULL`,
  );
  const count = new Map<string, number>();
  for (const r of rows) for (const item of parseContents(r.contents)) count.set(item, (count.get(item) ?? 0) + 1);
  const items = [...count.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ja'))
    .map(([label, n]) => ({ label, count: n }));
  return { status: 'ok', items };
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const bad = (message: string): Result => ({ httpStatus: 400, body: { status: 'error', message } });

/** 社内キャンペーンの追加・変更・削除。⚠️ 返すのは結果だけ（画面はそのあと calendar_month を読み直す） */
export const runInternalCampaignSave = async (body: Record<string, unknown>, staffName: string): Promise<Result> => {
  const action = String(body.action ?? '');
  const id = Number(body.id ?? 0);
  if (action === 'delete') {
    if (!Number.isInteger(id) || id <= 0) return bad('id がありません');
    await execute('DELETE FROM internal_campaign WHERE id = ?', [id]);
    return { httpStatus: 200, body: { status: 'ok' } };
  }
  if (action !== 'add' && action !== 'update') return bad('action が正しくありません（add・update・delete）');

  const title = String(body.title ?? '').trim().slice(0, 200);
  const start = String(body.startDate ?? '');
  const end = String(body.endDate ?? '');
  if (title === '' || !DATE.test(start) || !DATE.test(end)) return bad('キャンペーン名・開始日・終了日は必須です');
  if (start > end) return bad('開始日が終了日より後になっています');
  const contents = normalizeContents(body.contents);

  if (action === 'add') {
    const r = await execute(
      'INSERT INTO internal_campaign (start_date, end_date, title, contents, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?)',
      [start, end, title, contents, staffName, staffName],
    );
    return { httpStatus: 200, body: { status: 'ok', id: r.insertId } };
  }
  if (!Number.isInteger(id) || id <= 0) return bad('id がありません');
  await execute(
    'UPDATE internal_campaign SET start_date = ?, end_date = ?, title = ?, contents = ?, updated_by = ? WHERE id = ?',
    [start, end, title, contents, staffName, id],
  );
  return { httpStatus: 200, body: { status: 'ok', id } };
};
