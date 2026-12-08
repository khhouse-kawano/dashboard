import { vendorOf } from '../tracking/vendors';

/**
 * 着地（tracking_touches）に付ける Google 広告のクリック情報（v2.2.361）。
 *
 * ⚠️ 対象の業者だけに付ける（2026-12-08 の指示）。業者の決め方は features/tracking/vendors.ts の vendorOf と同じ
 *   （utm_campaign か utm_medium に _pt2 があれば Bander、それ以外は PURE GROWTH）。
 * ⚠️ いまは PURE GROWTH（pt1）だけ。Bander（pt2）は API の利用の申請中。通ったら 'pt2' を足し、GOOGLE_ADS_ACCOUNTS に広告アカウントを足す。
 */
export const GOOGLE_ADS_VENDORS: readonly string[] = ['pt1'];

export interface GoogleClick {
  clickDate: string;
  campaign: string;
  adGroup: string;
  keyword: string;
  matchType: string;
  device: string;
  network: string;
}

/** google_ad_clicks を別名 g で LEFT JOIN したときに選ぶ列（⚠️ g_ を付けて着地の列と分ける） */
export const GOOGLE_CLICK_SELECT = `g.gclid AS g_gclid, DATE_FORMAT(g.click_date, '%Y-%m-%d') AS g_click_date, g.campaign_name AS g_campaign,
  g.ad_group_name AS g_ad_group, g.keyword AS g_keyword, g.match_type AS g_match_type, g.device AS g_device, g.network AS g_network`;

/** GOOGLE_CLICK_SELECT で読んだ行 → クリック情報。⚠️ 無い・対象の業者でなければ null */
export const googleClickOf = (row: Record<string, unknown>, utmCampaign: unknown, utmMedium: unknown): GoogleClick | null => {
  if (typeof row.g_gclid !== 'string' || row.g_gclid === '') return null;
  if (!GOOGLE_ADS_VENDORS.includes(vendorOf(String(utmCampaign ?? ''), String(utmMedium ?? '')))) return null;
  const text = (key: string): string => (typeof row[key] === 'string' ? (row[key] as string) : '');
  return {
    clickDate: text('g_click_date'), campaign: text('g_campaign'), adGroup: text('g_ad_group'), keyword: text('g_keyword'),
    matchType: text('g_match_type'), device: text('g_device'), network: text('g_network'),
  };
};
