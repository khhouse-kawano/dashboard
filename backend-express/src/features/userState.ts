import type { RowDataPacket } from 'mysql2/promise';
import { execute, query } from '../db/pool';

/**
 * ユーザーごとの画面の状態（v2.2.339。user_state）。
 *
 * ─────────────────────────────────────────────
 *   GET  `user_state`      … ログインしている人の状態を全部（{ 名前: 中身 }）
 *   POST `user_state_save` … 状態を1つ保存（key・value。⚠️ value は JSON の文字列で送る）
 * ⚠️ 誰の状態かはトークンから決める（ctx.staff.id）。⚠️ 画面から staff_id を受け取らない（ほかの人の状態を読み書きさせない）。
 * ⚠️ 名前は USER_STATE_KEYS のものだけ。⚠️ 1つの中身は 16KB まで。⚠️ 中身は JSON として読めるものだけ。
 * ⚠️ value を文字列で送るのは、① を通ると本文の {} が [] に変わるため（中身の形を保つ）。
 * ⚠️ 画面は frontend/src/shared/userState/（名前の一覧 keys.ts も同じにする）。
 * ─────────────────────────────────────────────
 */

/** 使える状態の名前（⚠️ 画面の shared/userState/keys.ts の USER_STATE_KEYS と同じにする） */
export const USER_STATE_KEYS = [
  'menu.headings', // 左のメニューの閉じた見出し（{ 事業: { 見出し: false } }）
  'menu.collapsed', // 左のメニューをアイコンだけにしているか（true / false）
  'menu.width', // 左のメニューの幅（px）
  'columns.estate', // v2.2.367 土地情報の表に出す列（{ 列のキー: 出すか }。書いていない列ははじめの形）
  'columns.estateWish', // v2.2.376 顧客の編集の土地検索の表に出す列（同じ形）
];
const MAX_BYTES = 16 * 1024;

type Result = { httpStatus: number; body: Record<string, unknown> };
interface StateRow extends RowDataPacket { state_key: string; value: string }

const unauthorized: Result = { httpStatus: 401, body: { status: 'error', message: 'ログインし直してください。' } };

export const runUserState = async (staffId: number | null | undefined): Promise<Result> => {
  if (!staffId) return unauthorized;
  const rows = await query<StateRow>('SELECT state_key, value FROM user_state WHERE staff_id = ?', [staffId]);
  const state: Record<string, unknown> = {};
  for (const r of rows) {
    if (!USER_STATE_KEYS.includes(r.state_key)) continue;
    try { state[r.state_key] = JSON.parse(r.value); } catch { /* 読めない行は返さない */ }
  }
  return { httpStatus: 200, body: { status: 'ok', state } };
};

export const runUserStateSave = async (staffId: number | null | undefined, body: Record<string, unknown>): Promise<Result> => {
  if (!staffId) return unauthorized;
  const key = typeof body.key === 'string' ? body.key : '';
  if (!USER_STATE_KEYS.includes(key)) return { httpStatus: 400, body: { status: 'error', message: '状態の名前が正しくありません' } };
  const value = typeof body.value === 'string' ? body.value : '';
  if (Buffer.byteLength(value, 'utf8') > MAX_BYTES) return { httpStatus: 400, body: { status: 'error', message: '状態が大きすぎます' } };
  try { JSON.parse(value); } catch { return { httpStatus: 400, body: { status: 'error', message: '状態の中身が JSON ではありません' } }; }
  await execute(
    'INSERT INTO user_state (staff_id, state_key, value) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)',
    [staffId, key, value]
  );
  return { httpStatus: 200, body: { status: 'ok' } };
};
