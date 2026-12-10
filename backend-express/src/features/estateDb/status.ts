/**
 * v2.2.364 土地情報DB：読み取りエラーの報告（estate_report_error）と、取り込みの状況（estate_import_status）。
 *
 * 読み取りエラーは、拡張機能が「一覧ページなのに0件」「必須の項目が半分以上取れない」ときに送る（サイトの画面が変わった合図）。
 * 取り込みの記録（estate_import_log）に error 付きで1行入れる。⚠️ 同じページは拡張機能が1日1回に絞っている。
 */
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { execute, query } from '../../db/pool';
import type { AuthenticatedStaff } from '../../types/staff';
import type { EstateResult } from './import';
import { SITES, type Site } from './sites';

const jst = (offsetDays = 0): string =>
  new Date(Date.now() + 9 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 19).replace('T', ' ');

const text = (max: number) =>
  z.preprocess((v) => (v === null || v === undefined ? '' : String(v).trim().slice(0, max)), z.string());

const reportSchema = z.object({
  site: z.enum(SITES, { message: 'site が正しくありません' }),
  pageUrl: text(1000),
  extVersion: text(20),
  parserVersion: text(20),
  count: z.coerce.number().int().min(0).catch(0),
  reason: text(500).pipe(z.string().min(1, 'reason がありません')),
});

export const runEstateReportError = async (staff: AuthenticatedStaff, body: unknown): Promise<EstateResult> => {
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) return { httpStatus: 400, body: { status: 'error', message: parsed.error.issues[0]?.message ?? '入力が正しくありません。' } };
  const r = parsed.data;
  await execute(
    `INSERT INTO estate_import_log (staff_id, site, page_url, item_count, new_count, updated_count, ext_version, parser_version, error, created_at)
     VALUES (?, ?, ?, ?, 0, 0, ?, ?, ?, ?)`,
    [staff.id, r.site, r.pageUrl, r.count, r.extVersion, r.parserVersion, r.reason, jst()],
  );
  return { httpStatus: 200, body: { status: 'success' } };
};

/** 社員別の件数を数える日数 */
export const STAFF_DAYS = 30;
/** 読み取りエラーの一覧の上限 */
const ERROR_LIMIT = 50;

interface SiteRow extends RowDataPacket {
  site: Site;
  total: number;
  active: number;
  ended_count: number;
  new_today: number;
  last_seen: string | null;
}
interface CountRow extends RowDataPacket {
  site: Site;
  n: number;
}
interface StaffRow extends RowDataPacket {
  staff_id: number | null;
  staff_name: string | null;
  pages: number;
  items: number;
  new_items: number;
  sites: string | null;
  last_at: string;
}
interface ErrorRow extends RowDataPacket {
  id: number;
  created_at: string;
  staff_name: string | null;
  site: Site;
  page_url: string;
  item_count: number;
  ext_version: string;
  parser_version: string;
  error: string;
}

/** 取り込みの状況（GET・Master）。サイト別の件数・社員別（直近30日）・読み取りエラー（新しい順に50件） */
export const runEstateImportStatus = async () => {
  const today = `${jst().slice(0, 10)} 00:00:00`;
  const weekAgo = jst(-7);
  const staffFrom = jst(-STAFF_DAYS);

  const [siteRows, downRows, todayPages, staffRows, errorRows, errorWeek] = await Promise.all([
    query<SiteRow>(
      `SELECT site, COUNT(*) AS total, SUM(status = 'active') AS active, SUM(status = 'ended') AS ended_count,
              SUM(first_seen_at >= ?) AS new_today, MAX(last_seen_at) AS last_seen
         FROM estate_listing GROUP BY site`,
      [today],
    ),
    query<CountRow>(
      `SELECT l.site, COUNT(*) AS n FROM estate_listing_history h JOIN estate_listing l ON l.id = h.listing_id
        WHERE h.change_type = 'price_down' AND h.created_at >= ? GROUP BY l.site`,
      [weekAgo],
    ),
    query<CountRow>('SELECT site, COUNT(*) AS n FROM estate_import_log WHERE error IS NULL AND created_at >= ? GROUP BY site', [today]),
    query<StaffRow>(
      `SELECT g.staff_id, MAX(s.name) AS staff_name, COUNT(*) AS pages, SUM(g.item_count) AS items, SUM(g.new_count) AS new_items,
              GROUP_CONCAT(DISTINCT g.site ORDER BY g.site) AS sites, MAX(g.created_at) AS last_at
         FROM estate_import_log g LEFT JOIN staff s ON s.id = g.staff_id
        WHERE g.error IS NULL AND g.created_at >= ?
        GROUP BY g.staff_id ORDER BY items DESC`,
      [staffFrom],
    ),
    query<ErrorRow>(
      `SELECT g.id, g.created_at, s.name AS staff_name, g.site, g.page_url, g.item_count, g.ext_version, g.parser_version, g.error
         FROM estate_import_log g LEFT JOIN staff s ON s.id = g.staff_id
        WHERE g.error IS NOT NULL ORDER BY g.id DESC LIMIT ${ERROR_LIMIT}`,
    ),
    query<RowDataPacket & { n: number }>('SELECT COUNT(*) AS n FROM estate_import_log WHERE error IS NOT NULL AND created_at >= ?', [weekAgo]),
  ]);

  const countOf = (rows: CountRow[], site: Site) => Number(rows.find((r) => r.site === site)?.n ?? 0);
  const sites = SITES.map((site) => {
    const r = siteRows.find((x) => x.site === site);
    return {
      site,
      total: Number(r?.total ?? 0),
      active: Number(r?.active ?? 0),
      /** v2.2.376 売却済み（以前は要確認） */
      ended: Number(r?.ended_count ?? 0),
      newToday: Number(r?.new_today ?? 0),
      priceDownWeek: countOf(downRows, site),
      pagesToday: countOf(todayPages, site),
      lastSeen: r?.last_seen ?? null,
    };
  });
  const sum = (key: 'active' | 'newToday' | 'priceDownWeek' | 'ended') => sites.reduce((n, s) => n + s[key], 0);

  return {
    status: 'ok',
    staffDays: STAFF_DAYS,
    kpi: { active: sum('active'), newToday: sum('newToday'), priceDownWeek: sum('priceDownWeek'), ended: sum('ended'), errorsWeek: Number(errorWeek[0]?.n ?? 0) },
    sites,
    staff: staffRows.map((r) => ({
      staffId: r.staff_id,
      name: r.staff_name ?? '（不明）',
      pages: Number(r.pages),
      items: Number(r.items),
      newItems: Number(r.new_items),
      sites: r.sites ? r.sites.split(',') : [],
      lastAt: r.last_at,
    })),
    errors: errorRows.map((r) => ({
      id: r.id, createdAt: r.created_at, staffName: r.staff_name ?? '（不明）', site: r.site, pageUrl: r.page_url,
      count: Number(r.item_count), extVersion: r.ext_version, parserVersion: r.parser_version, error: r.error,
    })),
  };
};
