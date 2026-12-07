import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { isMetaConfigured } from '../metaAds/importer';
import { attributeConversions, touchedKeys } from '../tracking/conversions';
import { contextOf } from './index';
import type { Ctx } from './index';
// ⚠️ v2.2.356 係の市は表 trade_area から読む（市況情報と同じ表。tradeArea.ts）
import { loadTradeAreas } from './tradeArea';

/**
 * チームサマリーの Meta 広告（v2.2.355。request team_summary_meta）。画面は shared/meta/MetaAdsTable.tsx（アクセス解析の詳細と同じ表）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 対象の広告：選んだ課・店舗の広告セット（meta_ad_items.adset_name）を、店舗名で**ゆるく**突き合わせる（LIKE。2026-12-07 の指示）。
 *   ・注文：店舗名からブランドの略称を外した名前（KH鹿児島店 → 鹿児島店）を含む広告セット。
 *     ⚠️ 「鹿児島店_加世田店」のような広告セットは、両方の店舗に入る。
 *     ⚠️ DJH の広告セットは「【鹿児島】DJH」の形なので「【鹿児島】」も探す。⚠️ 「なごみ全店舗」はなごみの広告すべて。
 *   ・建売：係ごとの市の表（SPEC_AREAS）の市名を含む広告セット。⚠️ 姶良市は鹿児島1係・2係の両方。
 *     表に無い係は「係」を外した名前（熊本係 → 熊本）。⚠️ 外販は対象なし。
 *   ・全体：その事業の店舗のブランドの広告すべて。
 * ⚠️ ブランドは shop_list.brand → meta_ad_items.brand（BRAND_TO_META）。表に無いブランドは対象なし。
 * ⚠️ 期間は上の開始月の1日〜終了月の末日（今日より先は今日まで）。費用・表示・クリックは meta_ad_daily、
 *   着地は tracking_touches の utm_content（広告ID）、CV はアクセス解析と同じ数え方（tracking/conversions.ts。その広告に来た CV に1件ずつ）。
 * ⚠️ 返す行の形はアクセス解析の詳細（tracking/detail.ts の ads）と同じ。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket { [key: string]: unknown }
type Result = { httpStatus: number; body: Record<string, unknown> };

/** shop_list.brand → meta_ad_items.brand */
const BRAND_TO_META: Record<string, string> = { KH: 'kh', DJH: 'djh', なごみ: 'nagomi', PGH: 'pg', PG: 'pg', JH: 'jh', '2L': '2l', KHF: 'khf' };

/** 1つの店舗の突き合わせ（words が null ならブランドの広告すべて） */
interface MetaTarget { shop: string; brand: string; words: string[] | null }

const escapeLike = (s: string): string => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** 店舗 → 広告セット名に含まれていればよい言葉 */
const targetOf = (division: Ctx['division'], shop: string, shopBrand: string, specAreas: Record<string, { areas: string[] }>): MetaTarget | null => {
  const brand = BRAND_TO_META[shopBrand];
  if (!brand) return null;
  const name = shop.startsWith(shopBrand) ? shop.slice(shopBrand.length) : shop;
  if (division === 'spec') {
    if (specAreas[name]) return { shop, brand, words: specAreas[name].areas };
    const base = name.replace(/係$/, '');
    return base === name || base === '' ? { shop, brand, words: [] } : { shop, brand, words: [base] };
  }
  if (name.includes('全店舗')) return { shop, brand, words: null };
  const base = name.replace(/店$/, '');
  return { shop, brand, words: base === '' ? [] : [name, `【${base}】`] };
};

/** 'YYYY-MM' の月の末日 */
const lastDayOf = (ym: string): string => {
  const [y, m] = ym.split('-').map(Number);
  return `${ym}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`;
};
const todayJst = (): string => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

interface AdRow extends RowDataPacket {
  ad_id: string;
  ad_name: string;
  campaign_name: string;
  adset_name: string;
  status: string;
  thumbnail_url: string | null;
  impressions: number | null;
  clicks: number | null;
  spend: number | null;
  first_day: string | null;
}

export const runTeamSummaryMeta = async (body: Record<string, unknown>): Promise<Result> => {
  const c = await contextOf(body);
  if ('httpStatus' in c) return c;

  const today = todayJst();
  const start = `${c.from}-01`;
  const end = lastDayOf(c.to) > today ? today : lastDayOf(c.to);
  const period = { start, end };
  const meta = { configured: isMetaConfigured(), ready: true, isMetaSource: true };
  const ok = (extra: Record<string, unknown>): Result => ({ httpStatus: 200, body: { status: 'ok', period, meta, ...extra } });

  // 対象の店舗とブランド（⚠️ 全体はその事業の店舗のブランドの広告すべて）
  const shopRows = await query<DynamicRow>(
    'SELECT shop, brand FROM shop_list WHERE division = ? AND report_flag = 1 AND shop <> \'\'',
    [c.division === 'spec' ? '建売分譲事業' : '注文事業']
  );
  const brandOf = new Map(shopRows.map((r) => [String(r.shop), String(r.brand ?? '')]));
  const specAreas = c.division === 'spec' && c.shops !== null ? await loadTradeAreas('spec') : {};
  const targets: MetaTarget[] = c.shops === null
    ? [...new Set(shopRows.map((r) => BRAND_TO_META[String(r.brand ?? '')]).filter(Boolean))].map((brand) => ({ shop: '', brand, words: null }))
    : c.shops.map((s) => targetOf(c.division, s, brandOf.get(s) ?? '', specAreas)).filter((t): t is MetaTarget => t !== null);

  const conds: string[] = [];
  const params: string[] = [];
  for (const t of targets) {
    if (t.words === null) { conds.push('i.brand = ?'); params.push(t.brand); continue; }
    if (t.words.length === 0) continue;
    conds.push(`(i.brand = ? AND (${t.words.map(() => 'i.adset_name LIKE ?').join(' OR ')}))`);
    params.push(t.brand, ...t.words.map((w) => `%${escapeLike(w)}%`));
  }
  const targetBody = targets.filter((t) => t.shop !== '').map((t) => ({ shop: t.shop, words: t.words ?? ['（ブランドの広告すべて）'] }));
  if (conds.length === 0 || start > end) return ok({ ads: [], targets: targetBody });

  let rows: AdRow[];
  try {
    rows = await query<AdRow>(
      `SELECT i.ad_id, i.ad_name, i.campaign_name, i.adset_name, i.status, i.thumbnail_url,
              SUM(d.impressions) AS impressions, SUM(d.clicks) AS clicks, SUM(d.spend) AS spend,
              DATE_FORMAT(MIN(d.day), '%Y-%m-%d') AS first_day
         FROM meta_ad_items i
         JOIN meta_ad_daily d ON d.ad_id = i.ad_id AND d.day BETWEEN ? AND ?
        WHERE ${conds.join(' OR ')}
        GROUP BY i.ad_id, i.ad_name, i.campaign_name, i.adset_name, i.status, i.thumbnail_url
       HAVING SUM(d.spend) > 0 OR SUM(d.impressions) > 0`,
      [start, end, ...params]
    );
  } catch {
    // ⚠️ 表がまだ無い（① に SQL を流す前）
    return ok({ ads: [], targets: targetBody, meta: { ...meta, ready: false } });
  }

  // 着地・CV（⚠️ 広告の費用が出始めた日から。読む量を減らす）
  const ids = rows.map((r) => String(r.ad_id));
  const landings = new Map<string, number>();
  const cvs = new Map<string, number>();
  if (ids.length > 0) {
    const firstDay = rows.reduce((m, r) => (r.first_day && r.first_day < m ? r.first_day : m), end);
    const range = { since: `${firstDay} 00:00:00`, until: `${end} 23:59:59` };
    const brands = [...new Set(targets.map((t) => t.brand))];
    const sites = (await query<DynamicRow>(
      `SELECT id FROM tracking_sites WHERE brand IN (${brands.map(() => '?').join(', ')})`, brands
    )).map((r) => Number(r.id));
    if (sites.length > 0) {
      const idSet = new Set(ids);
      // ⚠️ 索引 idx_tracking_touches_site_content（site_id, created_at, utm_content）だけで数える（v2.2.355。表の行を読まない）。
      //   ⚠️ 広告ID の IN で絞ると行を読みに行って遅くなるので、広告ごとに数えてから画面の広告だけを取る
      const touches = await query<DynamicRow>(
        `SELECT utm_content AS ad_id, COUNT(*) AS n FROM tracking_touches
          WHERE site_id IN (${sites.map(() => '?').join(', ')}) AND created_at BETWEEN ? AND ?
          GROUP BY utm_content`,
        [...sites, range.since, range.until]
      );
      for (const t of touches) if (idSet.has(String(t.ad_id))) landings.set(String(t.ad_id), Number(t.n));
      // ⚠️ CV はサイトをまとめて1回で数える（サイトごとに呼ぶと反響を毎回読み直して遅い）
      const siteSet = new Set(sites);
      for (const [site, list] of await attributeConversions(undefined, range)) {
        if (!siteSet.has(site)) continue;
        for (const conv of list) {
          for (const adId of touchedKeys(conv, (t) => t.adId, false, (t) => idSet.has(t.adId))) cvs.set(adId, (cvs.get(adId) ?? 0) + 1);
        }
      }
    }
  }

  const ads = rows.map((r) => ({
    adId: String(r.ad_id),
    name: r.ad_name ?? '',
    campaign: r.campaign_name ?? '',
    adset: r.adset_name ?? '',
    status: r.status ?? '',
    thumbnail: r.thumbnail_url ?? '',
    meta: true,
    impressions: Number(r.impressions ?? 0),
    clicks: Number(r.clicks ?? 0),
    spend: Number(r.spend ?? 0),
    landings: landings.get(String(r.ad_id)) ?? 0,
    cv: cvs.get(String(r.ad_id)) ?? 0,
  })).sort((x, y) => y.spend - x.spend || y.landings - x.landings);

  return ok({ ads, targets: targetBody });
};
