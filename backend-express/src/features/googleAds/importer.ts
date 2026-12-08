import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../../config/env';
import { execute, query, type SqlParam } from '../../db/pool';
import { logger } from '../../utils/logger';
import { googleAdsAccessToken, hasGoogleAdsKey, maskToken } from './auth';

/**
 * Google 広告のクリック情報（gclid ごと）の取り込み（v2.2.361）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ click_view（1クリック＝1行）を searchStream で読み、google_ad_clicks に gclid を主キーで上書きする。
 *   アクセス解析の着地（tracking_touches.gclid）と gclid で結ぶ（features/tracking/touches.ts）。
 * ⚠️ click_view の決まり：1回の問い合わせは1日分だけ（segments.date = 'YYYY-MM-DD'）。読めるのは約90日前まで。
 *   ⚠️ 初回（その広告アカウントの行が無いとき）は FIRST_DAYS 日前から、次からは最後に取り込んだ日の REFRESH_DAYS 日前から今日まで読む
 *     （その日のクリックはあとから増えるので、直近は毎回読み直す）。
 * ⚠️ 広告グループの名前は click_view で選ぶと P-MAX などのクリックが落ちるおそれがあるので、ad_group_ad の
 *   リソース名から広告グループID を取り、広告グループの一覧（1アカウント1回）で名前を引く。
 * ⚠️ 上限：Explorer のアクセスは1日 2,880 回。初回 89 日 × 7 アカウント＋一覧 7 回 ≒ 630 回、以後は1回 約 30 回 × 1日4回。
 * ⚠️ 開発者トークンは 2026-09 に廃止されたので送らない。⚠️ MCC 経由なので login-customer-id を付ける。
 * ⚠️ 2つ同時には動かさない（running）。⚠️ トークンは文面に出さない（maskToken）。
 * ─────────────────────────────────────────────
 */

const API = 'https://googleads.googleapis.com/v26';
const FIRST_DAYS = 89;
const REFRESH_DAYS = 2;
const REQUEST_TIMEOUT_MS = 60_000;
/** 1回の INSERT にまとめる行数（⚠️ 本番の DB は SSH トンネルの先。1行ずつだと遅い） */
const BATCH = 500;

const COLUMNS = [
  'gclid', 'brand', 'customer_id', 'click_date', 'campaign_id', 'campaign_name', 'ad_group_id', 'ad_group_name',
  'keyword', 'match_type', 'device', 'network', 'click_type', 'slot', 'page_number', 'imported_at',
];

export const isGoogleAdsConfigured = (): boolean => env.googleAdsAccounts.length > 0 && hasGoogleAdsKey();

/** 日本時間の YYYY-MM-DD（⚠️ コンテナの TZ に頼らない） */
const jstDay = (offsetDays: number): string =>
  new Date(Date.now() + 9 * 3600_000 - offsetDays * 86_400_000).toISOString().slice(0, 10);

const nowSql = (): string => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 19).replace('T', ' ');

/** from〜to（YYYY-MM-DD）の日付を古い順に */
const daysBetween = (from: string, to: string): string[] => {
  const days: string[] = [];
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += 86_400_000) {
    days.push(new Date(t).toISOString().slice(0, 10));
  }
  return days;
};

interface ApiError { error?: { code?: number; message?: string; status?: string } }

/** searchStream で読み、すべての results をつなげて返す */
const searchStream = async <T>(customerId: string, gaql: string): Promise<T[]> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${await googleAdsAccessToken()}`,
  };
  if (env.googleAdsLoginCustomerId !== '') headers['login-customer-id'] = env.googleAdsLoginCustomerId;
  const response = await fetch(`${API}/customers/${customerId}/googleAds:searchStream`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query: gaql }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body = (await response.json().catch(() => null)) as Array<{ results?: T[] } & ApiError> | ApiError | null;
  const error = Array.isArray(body) ? body.find((part) => part.error)?.error : body?.error;
  if (!response.ok || error || !Array.isArray(body)) {
    throw new Error(maskToken(`Google Ads API ${response.status} ${error?.status ?? ''} ${error?.message ?? 'エラー'}`));
  }
  return body.flatMap((part) => part.results ?? []);
};

interface AdGroupRow { adGroup?: { id?: string; name?: string } }

interface ClickRow {
  clickView?: { gclid?: string; adGroupAd?: string; keywordInfo?: { text?: string; matchType?: string }; pageNumber?: string };
  campaign?: { id?: string; name?: string };
  segments?: { date?: string; device?: string; adNetworkType?: string; clickType?: string; slot?: string };
}

const CLICK_GAQL = (day: string): string => `
  SELECT click_view.gclid, click_view.ad_group_ad, click_view.keyword_info.text, click_view.keyword_info.match_type,
         click_view.page_number, campaign.id, campaign.name,
         segments.date, segments.device, segments.ad_network_type, segments.click_type, segments.slot
    FROM click_view
   WHERE segments.date = '${day}'`;

/** customers/1/adGroupAds/{広告グループID}~{広告ID} → 広告グループID */
export const adGroupIdOf = (adGroupAd: string | undefined): string => /\/adGroupAds\/(\d+)~/.exec(adGroupAd ?? '')?.[1] ?? '';

/** click_view の1行 → google_ad_clicks の1行（⚠️ COLUMNS の順） */
export const toClickRow = (row: ClickRow, brand: string, customerId: string, adGroupNames: Map<string, string>, importedAt: string): SqlParam[] | null => {
  const gclid = (row.clickView?.gclid ?? '').trim();
  const day = row.segments?.date ?? '';
  if (gclid === '' || gclid.length > 255 || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const adGroupId = adGroupIdOf(row.clickView?.adGroupAd);
  const page = Number(row.clickView?.pageNumber ?? '');
  return [
    gclid, brand, customerId, day,
    row.campaign?.id ?? '', (row.campaign?.name ?? '').slice(0, 255),
    adGroupId, (adGroupNames.get(adGroupId) ?? '').slice(0, 255),
    (row.clickView?.keywordInfo?.text ?? '').slice(0, 255), (row.clickView?.keywordInfo?.matchType ?? '').slice(0, 20),
    (row.segments?.device ?? '').slice(0, 20), (row.segments?.adNetworkType ?? '').slice(0, 30),
    (row.segments?.clickType ?? '').slice(0, 40), (row.segments?.slot ?? '').slice(0, 30),
    Number.isFinite(page) && page > 0 ? page : null, importedAt,
  ];
};

const upsertClicks = async (rows: SqlParam[][]): Promise<void> => {
  const one = `(${COLUMNS.map(() => '?').join(', ')})`;
  const updates = COLUMNS.slice(1).map((c) => `${c} = VALUES(${c})`).join(', ');
  for (let i = 0; i < rows.length; i += BATCH) {
    const part = rows.slice(i, i + BATCH);
    await execute(
      `INSERT INTO google_ad_clicks (${COLUMNS.join(', ')}) VALUES ${part.map(() => one).join(', ')} ON DUPLICATE KEY UPDATE ${updates}`,
      part.flat()
    );
  }
};

interface LastDayRow extends RowDataPacket { last_day: string | null }

/** 読み始める日（初回は FIRST_DAYS 日前、次からは最後の日の REFRESH_DAYS 日前。⚠️ FIRST_DAYS 日前より古くはしない） */
const startDayOf = async (customerId: string): Promise<string> => {
  const rows = await query<LastDayRow>(
    "SELECT DATE_FORMAT(MAX(click_date), '%Y-%m-%d') AS last_day FROM google_ad_clicks WHERE customer_id = ?",
    [customerId]
  );
  const oldest = jstDay(FIRST_DAYS);
  const last = rows[0]?.last_day;
  if (!last) return oldest;
  const refresh = new Date(Date.parse(`${last}T00:00:00Z`) - REFRESH_DAYS * 86_400_000).toISOString().slice(0, 10);
  return refresh > oldest ? refresh : oldest;
};

export interface GoogleAdsImportResult {
  ok: boolean;
  clicks: number;
  requests: number;
  errors: string[];
  startedAt: string;
  finishedAt: string;
}

let running: Promise<GoogleAdsImportResult> | null = null;

const runImport = async (): Promise<GoogleAdsImportResult> => {
  const startedAt = nowSql();
  const result: GoogleAdsImportResult = { ok: true, clicks: 0, requests: 0, errors: [], startedAt, finishedAt: startedAt };
  const today = jstDay(0);

  for (const { brand, id } of env.googleAdsAccounts) {
    try {
      const adGroups = await searchStream<AdGroupRow>(id, 'SELECT ad_group.id, ad_group.name FROM ad_group');
      result.requests += 1;
      const adGroupNames = new Map(adGroups.filter((r) => r.adGroup?.id).map((r) => [String(r.adGroup?.id), r.adGroup?.name ?? '']));
      for (const day of daysBetween(await startDayOf(id), today)) {
        const clicks = await searchStream<ClickRow>(id, CLICK_GAQL(day));
        result.requests += 1;
        const importedAt = nowSql();
        const rows = clicks.map((row) => toClickRow(row, brand, id, adGroupNames, importedAt)).filter((row): row is SqlParam[] => row !== null);
        await upsertClicks(rows);
        result.clicks += rows.length;
      }
    } catch (error) {
      result.ok = false;
      result.errors.push(`${brand}: ${maskToken((error as Error).message)}`);
    }
  }

  result.finishedAt = nowSql();
  const summary = `googleAds: 取り込み ${result.ok ? '完了' : '一部失敗'}（クリック ${result.clicks} 件・問い合わせ ${result.requests} 回）`;
  if (result.ok) logger.info(summary);
  else logger.error(`${summary} ${result.errors.join(' / ')}`);
  return result;
};

/** 取り込む。⚠️ 動いている最中に呼ばれたら、その結果を待って返す（2つ同時には動かさない） */
export const importGoogleAds = (): Promise<GoogleAdsImportResult> => {
  if (running === null) {
    running = runImport().finally(() => { running = null; });
  }
  return running;
};
