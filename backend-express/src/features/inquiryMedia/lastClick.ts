import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { logger } from '../../utils/logger';
import { parseLandingParams } from '../tracking/params';

/**
 * ラストクリック媒体（v2.2.325）。HP 反響の inquiry_customer.response_medium に入れる。
 *
 * ─────────────────────────────────────────────
 * ⚠️ medium は今までどおり「ホームページ反響」（HP 反響の見分けに使っている処理が多いため。2026-12-01 の決定）。
 *   response_medium に、どこから来て問い合わせたか（ラストクリック）を入れる。認知媒体は awareness_media（awareness.ts）。
 * ⚠️ 決め方：
 *   1. landing_params の khg_vid で tracking_touches を引き、問い合わせより前の訪問を新しい順に見る。
 *      ⚠️ 「直接」は飛ばす（ブックマークなどで戻ってきただけのため。いわゆる「直接以外のラストクリック」）。
 *   2. 訪問の記録が無ければ landing_params（最後に見た広告パラメータ付きページ）で決める。
 *   3. どちらでも決まらなければ、直接の訪問があれば「直接」、無ければ「ホームページ反響」。
 * ⚠️ tracking_touches は 2026-10-20 から。それより前の訪問は landing_params だけで決まる。
 * ⚠️⚠️ ① の予備（backend/src/core/last_click.php）は landing_params だけで決める（訪問の記録は引かない）。判定の順は同じにする。
 * ─────────────────────────────────────────────
 */

/** 選択肢（⚠️ 帳票で並べる順。⚠️ 値を変えるときは last_click.php も） */
export const LAST_CLICK_MEDIA = [
  'Google広告', 'Yahoo!広告', 'Meta広告', 'TikTok広告', 'LINE広告',
  'Instagram/Facebook', 'Instagram', 'Facebook', 'Threads', 'TikTok', 'YouTube', 'LINE', 'X', 'その他SNS',
  'チラシ・QR', '自然検索', 'AI検索', 'ポータル経由', '参照サイト', 'その他', '直接', 'ホームページ反響',
] as const;
export type LastClickMedium = (typeof LAST_CLICK_MEDIA)[number];

/** 判定に使う値（landing_params の値・tracking_touches の1行のどちらからでも作る） */
export interface ClickSignal {
  source?: string | null;
  gclid?: string | null;
  gbraid?: string | null;
  wbraid?: string | null;
  fbclid?: string | null;
  yclid?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  flyer?: string | null;
}

/** utm の値をそろえる（小文字・+ と空白を除く。例 'Tik+Tok' → 'tiktok'、'FB%2FIG' → 'fb/ig'） */
const norm = (value: string | null | undefined): string => {
  let text = String(value ?? '');
  try { text = decodeURIComponent(text.replace(/\+/g, ' ')); } catch { /* 壊れた % はそのまま */ }
  return text.toLowerCase().replace(/[\s+]/g, '');
};

const has = (value: string | null | undefined): boolean => String(value ?? '').trim() !== '';

const PAID = /^(cpc|ppc|paid|display|banner|lap|cpm|ad|ads|sem)/;
const META_SOURCES = ['meta', 'meta-sitelink', 'fb/ig', 'fg/ib', 'fb', 'ig', 'an', 'th', 'facebook', 'instagram', 'facebook/instagram', 'threads'];
const FLYER_SOURCES = ['flyer', 'flier', 'posting', 'living', 'introductory', 'qr', 'dm'];
const AI_HOSTS = /(chatgpt|openai|perplexity|gemini\.google|copilot|claude\.ai)/;
const SEARCH_HOSTS = /(google\.|yahoo\.|bing\.|duckduckgo|websearch\.rakuten|search\.|auone)/;
const PORTAL_HOSTS = /(suumo\.jp|homes\.co\.jp|kagosma\.jp|tateruya\.jp|athome\.co\.jp|townlife|allgrit)/;

/** 広告パラメータ（utm・クリック ID・flyer）から決める。⚠️ 何も無ければ null */
export const classifyParams = (p: ClickSignal): LastClickMedium | null => {
  const s = norm(p.utm_source);
  const m = norm(p.utm_medium);
  if (has(p.gclid) || has(p.gbraid) || has(p.wbraid) || s === 'google') return 'Google広告';
  if (has(p.yclid) || s === 'yahoo') return 'Yahoo!広告';
  if (s === 'tiktok') return 'TikTok広告';
  if (s === 'line') return PAID.test(m) ? 'LINE広告' : 'LINE';
  if (META_SOURCES.includes(s)) {
    if (PAID.test(m) || !['ig', 'instagram', 'facebook', 'threads'].includes(s)) return 'Meta広告';
    return s === 'threads' ? 'Threads' : s === 'facebook' ? 'Facebook' : 'Instagram';
  }
  if (s === 'youtube') return 'YouTube';
  if (has(p.flyer) || FLYER_SOURCES.includes(s)) return 'チラシ・QR';
  if (AI_HOSTS.test(s)) return 'AI検索';
  if (s !== '') return 'その他';
  // ⚠️ utm の無い Meta のリンク（fbclid だけ）は広告とは限らない（アプリのリンクにはいつも付く）
  if (has(p.fbclid)) return 'Instagram/Facebook';
  return null;
};

/** 広告以外の訪問（tracker.js の channel()：direct ／ organic/google ／ social/instagram ／ referral/example.com） */
export const classifyChannel = (source: string | null | undefined): LastClickMedium | null => {
  const s = String(source ?? '').toLowerCase();
  if (s === 'direct') return '直接';
  if (s.startsWith('organic/')) return '自然検索';
  if (s.startsWith('social/')) {
    const name = s.slice(7);
    if (name === 'instagram') return 'Instagram';
    if (name === 'facebook') return 'Facebook';
    if (name === 'youtube') return 'YouTube';
    if (name === 'tiktok') return 'TikTok';
    if (name === 'line') return 'LINE';
    if (name === 'x' || name === 'twitter') return 'X';
    if (name === 'threads') return 'Threads';
    return 'その他SNS';
  }
  if (s.startsWith('referral/')) {
    const host = s.slice(9);
    if (AI_HOSTS.test(host)) return 'AI検索';
    if (PORTAL_HOSTS.test(host)) return 'ポータル経由';
    if (SEARCH_HOSTS.test(host)) return '自然検索';
    if (/threads\./.test(host)) return 'Threads';
    return '参照サイト';
  }
  return null;
};

/** 1つの訪問（tracking_touches の1行）の媒体。⚠️ 広告パラメータがあればそれを優先 */
export const classifyTouch = (t: ClickSignal): LastClickMedium | null => classifyParams(t) ?? classifyChannel(t.source);

/** landing_params だけで決める（⚠️ ① の予備と同じ） */
export const lastClickFromParams = (landingParams: string | null | undefined): LastClickMedium =>
  classifyParams(parseLandingParams(landingParams)) ?? 'ホームページ反響';

interface TouchRow extends RowDataPacket, ClickSignal {}

const VID = /^[0-9a-f-]{36}$/i;

/**
 * ラストクリック媒体。⚠️ 失敗しても反響の保存は止めない（landing_params だけで決める）。
 * @param before 問い合わせの時刻（これより後の訪問は見ない）
 */
export const lastClickMedium = async (landingParams: string | null | undefined, before: Date = new Date()): Promise<LastClickMedium> => {
  const params = parseLandingParams(landingParams);
  const vid = String(params.khg_vid ?? '');
  let sawDirect = false;
  if (VID.test(vid)) {
    try {
      const touches = await query<TouchRow>(
        `SELECT source, gclid, gbraid, wbraid, fbclid, yclid, utm_source, utm_medium, flyer
           FROM tracking_touches WHERE visitor_id = ? AND created_at <= ? ORDER BY created_at DESC, id DESC LIMIT 50`,
        [vid, before],
      );
      for (const t of touches) {
        const medium = classifyTouch(t);
        if (medium === '直接') { sawDirect = true; continue; }
        if (medium) return medium;
      }
    } catch (error) {
      logger.warn(`lastClickMedium: 訪問の記録を引けませんでした（landing_params だけで決めます）: ${(error as Error).message}`);
    }
  }
  const fromParams = classifyParams(params);
  if (fromParams) return fromParams;
  return sawDirect ? '直接' : 'ホームページ反響';
};
