/**
 * 左のメニューの表（menu_item）に入れる SQL を出す（v2.2.339）。
 *
 * 使い方（リポジトリの直下で）:
 *   node backend-express/node_modules/tsx/dist/cli.mjs backend/scripts/menu/build-menu-sql.ts > 出力.sql
 *   → 出てきた SQL を、その版の update_log の SQL の末尾に入れる（メニューのためだけの SQL ファイルは作らない）。
 *
 * ⚠️ 元は frontend/src/components/menu/menuDefaults.ts（⚠️ ここが正）。
 * ⚠️ 原稿に無い項目は消す（DELETE。事業ごと）。⚠️ 同じ事業・項目は上書き（ON DUPLICATE KEY UPDATE）。
 * ⚠️ 文字はすべて ' を '' にして入れる（SQL のなかの文字列）。
 */
import { MENU_CATEGORIES, MENU_DEFAULTS, headingsOf } from '../../../frontend/src/components/menu/menuDefaults';

const q = (v: string): string => `'${v.replace(/'/g, "''")}'`;
const lines: string[] = [];
lines.push('-- ---------------------------------------------------------------');
lines.push('-- 左のメニュー（menu_item）。backend/scripts/menu/build-menu-sql.ts で作成。元は frontend/src/components/menu/menuDefaults.ts');
lines.push('-- ⚠️ 先に menu_item の表があること（2026-12-03_menu_item_user_state.sql）。⚠️ 原稿に無い項目は消す（原稿が正）');
lines.push('-- ---------------------------------------------------------------');
for (const category of MENU_CATEGORIES) {
  const items = MENU_DEFAULTS[category];
  const headings = headingsOf(items);
  lines.push(`-- ${category}（${items.length}項目・見出し ${headings.join('・')}）`);
  lines.push(`DELETE FROM menu_item WHERE category = ${q(category)} AND menu_key NOT IN (${items.map((i) => q(i.key)).join(', ')});`);
  lines.push('INSERT INTO menu_item (category, menu_key, heading, heading_sort, sort, label, path, icon, authority, sp_show, match_paths, exact_match, admin_mark, pending, show_flag) VALUES');
  lines.push(items.map((i, n) => `  (${[
    q(category), q(i.key), q(i.heading), String((headings.indexOf(i.heading) + 1) * 10), String((n + 1) * 10),
    q(i.label), q(i.path), q(i.icon), q((i.authority ?? []).join(',')), i.sp === false ? '0' : '1',
    q((i.match ?? []).join(',')), i.exact === false ? '0' : '1', i.admin ? '1' : '0', i.pending ? '1' : '0', '1',
  ].join(', ')})`).join(',\n'));
  lines.push('  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),');
  lines.push('    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),');
  lines.push('    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);');
}
console.log(lines.join('\n'));
