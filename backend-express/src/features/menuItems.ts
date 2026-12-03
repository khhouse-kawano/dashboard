import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../db/pool';

/**
 * 左のメニューの項目（v2.2.339。GET `menu_items`。frontend/src/components/menu/）。
 *
 * ─────────────────────────────────────────────
 * 引数：division（order / spec / used / realty）。⚠️ 本文の category はゲートウェイの鍵に入るので使わない
 * 返す：その事業の項目（menu_item の show_flag = 1）を 見出しの並び → 項目の並び の順に。
 * ⚠️ 権限・スマホで出すかは画面が決める（authority・sp）。⚠️ 見られない項目を返しても、ページ側の権限が守る（メニューは入口だけ）。
 * ⚠️ 表の元は frontend/src/components/menu/menuDefaults.ts（backend/scripts/menu/build-menu-sql.ts で SQL にする）。
 * ─────────────────────────────────────────────
 */

interface MenuRow extends RowDataPacket {
  menu_key: string; heading: string; label: string; path: string; icon: string; authority: string;
  sp_show: number; match_paths: string; exact_match: number; admin_mark: number; pending: number;
}

const DIVISIONS = ['order', 'spec', 'used', 'realty'];
const split = (v: string): string[] => v.split(',').map((s) => s.trim()).filter((s) => s !== '');

export const runMenuItems = async (body: Record<string, unknown>) => {
  const division = typeof body.division === 'string' ? body.division : '';
  if (!DIVISIONS.includes(division)) return { httpStatus: 400, body: { status: 'error', message: '事業の指定が正しくありません' } };
  const rows = await query<MenuRow>(
    `SELECT menu_key, heading, label, path, icon, authority, sp_show, match_paths, exact_match, admin_mark, pending
       FROM menu_item WHERE category = ? AND show_flag = 1 ORDER BY heading_sort, sort, id`,
    [division]
  );
  return {
    httpStatus: 200,
    body: {
      status: 'ok',
      division,
      items: rows.map((r) => ({
        key: r.menu_key, heading: r.heading, label: r.label, path: r.path, icon: r.icon,
        authority: split(r.authority), sp: Number(r.sp_show) === 1, match: split(r.match_paths),
        exact: Number(r.exact_match) === 1, admin: Number(r.admin_mark) === 1, pending: Number(r.pending) === 1,
      })),
    },
  };
};
