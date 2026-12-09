/**
 * v2.2.366 土地情報DB 段階4：巡回リスト（社員が毎日開く一覧ページの一覧）。
 *
 * ─────────────────────────────────────────────
 *   estate_patrol_list（GET・ログインした人）：拡張機能のポップアップと「土地情報の取り込み状況」の画面が読む。
 *     その URL で始まる一覧ページを最後に取り込んだ日時と社員（直近 RECENT_DAYS 日）も付ける。
 *   estate_patrol_save（POST・Master）：追加・編集（action save）と削除（action delete）。応答は直したあとの一覧。
 * ⚠️ URL は3サイトの土地の一覧の形だけ受ける（拡張機能が動くページ。サイトは URL から決める）。
 * ⚠️ 拡張機能はこの一覧を出すだけ。開くのは社員のクリックだけ（自動で開く・巡回するはしない）。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { execute, query } from '../../db/pool';
import type { AuthenticatedStaff } from '../../types/staff';
import type { EstateResult } from './import';
import type { Site } from './sites';

/** 最後に取り込んだ日時を探す日数 */
const RECENT_DAYS = 60;

const jst = (offsetDays = 0): string =>
  new Date(Date.now() + 9 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 19).replace('T', ' ');

/** 一覧ページの URL の形（manifest.json の matches と同じ範囲） */
const LIST_PATTERNS: { site: Site; host: string; path: RegExp }[] = [
  { site: 'athome', host: 'www.athome.co.jp', path: /^\/tochi\/[^/]+\/[^/]+\/list\// },
  { site: 'suumo', host: 'suumo.jp', path: /^\/tochi\/[^/]+\/sc_[^/]+/ },
  { site: 'suumo', host: 'suumo.jp', path: /^\/jj\/bukken\/ichiran\/JJ010FJ001\// },
  { site: 'homes', host: 'www.homes.co.jp', path: /^\/tochi\/[^/]+\/[^/]+\/list\// },
];

/** 巡回リストに入れられる URL ならサイトを返す（ほかは null） */
export const patrolSiteOf = (url: string): Site | null => {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:') return null;
  return LIST_PATTERNS.find((p) => p.host === u.hostname && p.path.test(u.pathname))?.site ?? null;
};

interface PatrolRow extends RowDataPacket {
  id: number;
  site: Site;
  label: string;
  url: string;
  sort: number;
  enabled: number;
  last_at: string | null;
  last_staff: string | null;
}

/** 一覧（並び順・id の順） */
export const runEstatePatrolList = async () => {
  const from = jst(-RECENT_DAYS);
  const rows = await query<PatrolRow>(
    `SELECT p.id, p.site, p.label, p.url, p.sort, p.enabled,
            (SELECT MAX(g.created_at) FROM estate_import_log g
              WHERE g.created_at >= ? AND g.error IS NULL AND LEFT(g.page_url, CHAR_LENGTH(p.url)) = p.url) AS last_at,
            (SELECT s.name FROM estate_import_log g LEFT JOIN staff s ON s.id = g.staff_id
              WHERE g.created_at >= ? AND g.error IS NULL AND LEFT(g.page_url, CHAR_LENGTH(p.url)) = p.url
              ORDER BY g.id DESC LIMIT 1) AS last_staff
       FROM estate_patrol p ORDER BY p.sort, p.id`,
    [from, from],
  );
  return {
    status: 'ok',
    recentDays: RECENT_DAYS,
    rows: rows.map((r) => ({
      id: r.id, site: r.site, label: r.label, url: r.url, sort: Number(r.sort), enabled: Number(r.enabled) === 1,
      lastAt: r.last_at, lastStaff: r.last_staff ?? '',
    })),
  };
};

const text = (max: number) =>
  z.preprocess((v) => (v === null || v === undefined ? '' : String(v).trim().slice(0, max)), z.string());
const bool = z.preprocess((v) => v === true || v === 1 || v === '1' || v === 'true', z.boolean());

const saveSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('save'),
    id: z.coerce.number().int().positive().optional(),
    label: text(100).pipe(z.string().min(1, '表示名を入れてください')),
    url: text(500).pipe(z.string().min(1, 'URL を入れてください')),
    sort: z.coerce.number().int().min(0).max(99999).catch(0),
    enabled: bool,
  }),
  z.object({ action: z.literal('delete'), id: z.coerce.number().int().positive() }),
]);

/** 追加・編集・削除（POST・Master）。応答は直したあとの一覧 */
export const runEstatePatrolSave = async (staff: AuthenticatedStaff, body: unknown): Promise<EstateResult> => {
  const parsed = saveSchema.safeParse(body);
  if (!parsed.success) return { httpStatus: 400, body: { status: 'error', message: parsed.error.issues[0]?.message ?? '入力が正しくありません。' } };
  const p = parsed.data;
  const now = jst();
  if (p.action === 'delete') {
    await execute('DELETE FROM estate_patrol WHERE id = ?', [p.id]);
  } else {
    const site = patrolSiteOf(p.url);
    if (site === null) {
      return { httpStatus: 400, body: { status: 'error', message: "アットホーム・SUUMO・HOME'S の土地の一覧ページの URL（https）を入れてください" } };
    }
    if (p.id !== undefined) {
      const result = await execute(
        'UPDATE estate_patrol SET site = ?, label = ?, url = ?, sort = ?, enabled = ?, updated_at = ?, updated_staff_id = ? WHERE id = ?',
        [site, p.label, p.url, p.sort, p.enabled ? 1 : 0, now, staff.id, p.id],
      );
      if (result.affectedRows === 0) return { httpStatus: 404, body: { status: 'error', message: '巡回リストの行が見つかりません' } };
    } else {
      await execute(
        `INSERT INTO estate_patrol (site, label, url, sort, enabled, created_at, updated_at, updated_staff_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [site, p.label, p.url, p.sort, p.enabled ? 1 : 0, now, now, staff.id],
      );
    }
  }
  return { httpStatus: 200, body: { ...(await runEstatePatrolList()), status: 'success' } };
};
