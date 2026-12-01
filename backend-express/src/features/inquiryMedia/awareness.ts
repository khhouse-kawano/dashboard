/**
 * 認知媒体（v2.2.325）。どこで当社を知ったか（複数選択）。inquiry_customer(_kaeru).awareness_media・master_data(_kaeru).awareness_media に
 * カンマ区切りで入れる。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 選択肢はフォームごとに form_table.awareness（JSON の awarenessName）で決まる。キャンペーン管理で直せるので、
 *   ここでは決まった一覧で絞らない（形だけ整える）。⚠️ 既定の一覧は AWARENESS_DEFAULT（SQL の既定値・画面と同じ）。
 * ⚠️ 公開の受付口に届く値なので信用しない：1つ 40 文字・30 個まで、区切り（, 、）と改行は取り除く。
 * ⚠️⚠️ ① の予備（backend/src/core/last_click.php の cleanAwareness）と同じ決まりにする。
 * ─────────────────────────────────────────────
 */

/** 既定の選択肢（2026-12-01 に決定）。⚠️ 画面の frontend/src/shared/awarenessMedia.ts・SQL の既定値と同じ */
export const AWARENESS_DEFAULT = [
  'SUUMO', "HOME'S", 'タウンライフ', 'ALLGRIT', 'カゴスマ', 'アットホーム',
  'Instagram', 'Facebook', 'TikTok', 'YouTube', 'LINE', 'X',
  'インターネット検索', 'チラシ', 'フリーペーパー', '看板', '建築現場を見て', 'CM/ラジオ', 'バス広告', 'ハガキ/DM',
  'イベント', '紹介', '公式アンバサダー', 'その他',
];

const ITEM_MAX = 40;
const ITEMS_MAX = 30;

/** 配列でもカンマ区切りの文字でも受け、'A,B' の形にする。⚠️ 無ければ '' */
export const cleanAwareness = (value: unknown): string => {
  const raw: unknown[] = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[,、，]/) : [];
  const items: string[] = [];
  for (const v of raw) {
    if (typeof v !== 'string' && typeof v !== 'number') continue;
    const text = String(v).replace(/[,、，\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, ITEM_MAX);
    if (text !== '' && !items.includes(text)) items.push(text);
    if (items.length >= ITEMS_MAX) break;
  }
  return items.join(',');
};

/** 本文に認知媒体のキーがあるか（⚠️ 新しいフォーム・新しい GTM のタグから届いた印。空の選択でも true） */
export const hasAwarenessKey = (body: Record<string, unknown>, keys: string[]): boolean =>
  keys.some((k) => Object.prototype.hasOwnProperty.call(body, k));
