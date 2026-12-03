import type { RowDataPacket } from 'mysql2/promise';
import { execute, query } from '../db/pool';

/**
 * ブックマーク（v2.2.342。staff.bookmarks）。
 *
 * ─────────────────────────────────────────────
 *   GET  `bookmarks`      … ログインしている人のブックマーク（division の事業の画面の path の並び）
 *   POST `bookmark_save`  … 1つ登録・解除（division・path・on='1' で登録／'0' で解除）。登録後の並びを返す
 * ⚠️ 誰のものかはトークンから決める（ctx.staff.id）。⚠️ 画面から staff_id を受け取らない。
 * ⚠️ staff.bookmarks は JSON（{ 事業: [path, …] }）。⚠️ NULL・読めない値は 0 件として扱う。
 * ⚠️ 事業は division で送る（本文の category はゲートウェイの鍵に入るので使わない）。
 * ⚠️ on を文字列で送るのは、① を通ると真偽値の形が保てないため。
 * ⚠️ staff の行は log が大きいので、ここでは bookmarks の列だけを読む（SELECT * にしない）。
 * ─────────────────────────────────────────────
 */

const DIVISIONS = ['order', 'spec', 'used', 'realty'];
/** 1つの事業で登録できる数 */
const MAX_PER_DIVISION = 50;
const MAX_PATH = 200;

type Result = { httpStatus: number; body: Record<string, unknown> };
type Bookmarks = Record<string, string[]>;
interface BookmarkRow extends RowDataPacket { bookmarks: string | null }

const unauthorized: Result = { httpStatus: 401, body: { status: 'error', message: 'ログインし直してください。' } };
const badDivision: Result = { httpStatus: 400, body: { status: 'error', message: '事業が正しくありません' } };

const divisionOf = (body: Record<string, unknown>): string | null => {
  const d = typeof body.division === 'string' ? body.division : '';
  return DIVISIONS.includes(d) ? d : null;
};

/** 画面の path だけを通す（/ で始まる・空白や制御文字なし） */
const isPath = (p: unknown): p is string =>
  typeof p === 'string' && p.startsWith('/') && p.length <= MAX_PATH && !/[\s\u0000-\u001f]/.test(p);

/** 保存されている JSON を読む。⚠️ 形が違うところは捨てる */
export const parseBookmarks = (raw: string | null): Bookmarks => {
  if (!raw) return {};
  try {
    const v: unknown = JSON.parse(raw);
    if (v === null || typeof v !== 'object' || Array.isArray(v)) return {};
    const out: Bookmarks = {};
    for (const [k, list] of Object.entries(v as Record<string, unknown>)) {
      if (!DIVISIONS.includes(k) || !Array.isArray(list)) continue;
      out[k] = [...new Set(list.filter(isPath))].slice(0, MAX_PER_DIVISION);
    }
    return out;
  } catch {
    return {};
  }
};

const read = async (staffId: number): Promise<Bookmarks> => {
  const rows = await query<BookmarkRow>('SELECT bookmarks FROM staff WHERE id = ?', [staffId]);
  return parseBookmarks(rows[0]?.bookmarks ?? null);
};

export const runBookmarks = async (staffId: number | null | undefined, body: Record<string, unknown>): Promise<Result> => {
  if (!staffId) return unauthorized;
  const division = divisionOf(body);
  if (division === null) return badDivision;
  const all = await read(staffId);
  return { httpStatus: 200, body: { status: 'ok', paths: all[division] ?? [] } };
};

export const runBookmarkSave = async (staffId: number | null | undefined, body: Record<string, unknown>): Promise<Result> => {
  if (!staffId) return unauthorized;
  const division = divisionOf(body);
  if (division === null) return badDivision;
  const path = body.path;
  if (!isPath(path)) return { httpStatus: 400, body: { status: 'error', message: '画面の指定が正しくありません' } };
  const on = body.on === '1';

  const all = await read(staffId);
  const mine = (all[division] ?? []).filter((p) => p !== path);
  if (on) {
    if (mine.length >= MAX_PER_DIVISION) {
      return { httpStatus: 400, body: { status: 'error', message: `ブックマークは${MAX_PER_DIVISION}件までです` } };
    }
    mine.push(path);
  }
  const next: Bookmarks = { ...all, [division]: mine };
  if (mine.length === 0) delete next[division];
  await execute('UPDATE staff SET bookmarks = ? WHERE id = ?', [Object.keys(next).length === 0 ? null : JSON.stringify(next), staffId]);
  return { httpStatus: 200, body: { status: 'ok', paths: mine } };
};
