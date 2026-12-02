import { query } from '../db/pool';
import type { RowDataPacket } from 'mysql2/promise';

/**
 * 更新履歴と、ログイン中スタッフの所属店舗。
 *
 * 移植元: backend/src/handlers/update_log.php
 *
 * ⚠️ 名前に update が入っているが **SELECT のみ**。書き込みは一切しない。
 *   比較ツール（cli/compareBackends.ts）は名前から更新系を推測して拒否するため、
 *   このリクエストを比較するときは --read-only-verified を付ける必要がある。
 */

interface DynamicRow extends RowDataPacket {
  [key: string]: unknown;
}

/**
 * ⚠️ SELECT * のまま移植する。列を書き出すと、① でテーブルに列が追加されたときに
 *   Express だけが古い形を返し、レスポンスの差分になる。
 */
const LOG_SQL = 'SELECT * FROM update_log';

const SHOP_SQL = 'SELECT shop FROM staff WHERE name = ?';

export interface UpdateLogResponse {
  log: Record<string, unknown>[];
  /**
   * ⚠️ 該当行が無いときは false になる。null ではない。
   *   PHP が fetch() を使っており、行が無いと false を返すため。
   */
  shop: Record<string, unknown> | false;
}

/**
 * 更新履歴を新しい順に少しずつ（GET。v2.2.326。request: update_log_page。トップ Category.tsx の表）。
 * 応答：{ status: 'ok', rows, total, offset, shop }（shop はログイン中の人の所属。⚠️ offset 0 のときだけ）
 * ⚠️ 所属はトークンの人（staff.shop）。今までの update_log は名前で引いていた（同じ staff の行）。
 * ⚠️ 予備は POST の update_log（全件）。② に届かないとき画面が切り替える（shared/hooks/usePagedList.ts）。
 */
const PAGE_MAX = 100;
export const runUpdateLogPage = async (
  body: Record<string, unknown>,
  staffShop: string,
): Promise<Record<string, unknown>> => {
  const offsetRaw = Math.floor(Number(body.offset));
  const limitRaw = Math.floor(Number(body.limit));
  const offset = Number.isFinite(offsetRaw) && offsetRaw > 0 ? offsetRaw : 0;
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, PAGE_MAX) : 10;
  const [rows, count] = await Promise.all([
    // ⚠️ 並びは画面と同じ no の大きい順
    query<DynamicRow>(`SELECT no, version, date, note FROM update_log ORDER BY no DESC LIMIT ${limit} OFFSET ${offset}`),
    query<DynamicRow>('SELECT COUNT(*) AS n FROM update_log'),
  ]);
  return {
    status: 'ok',
    rows,
    total: Number(count[0]?.n ?? 0),
    offset,
    ...(offset === 0 ? { shop: staffShop } : {}),
  };
};

export const runUpdateLog = async (userName: string): Promise<UpdateLogResponse> => {
  const [log, shopRows] = await Promise.all([
    query<DynamicRow>(LOG_SQL),
    query<DynamicRow>(SHOP_SQL, [userName]),
  ]);

  // ⚠️ ここを `?? null` にしてはいけない。PHP の fetch() は行が無いと false を返し、
  //   JSON では "shop": false になる。null にすると差分になる。
  //
  //   なお呼び出し側の Category.tsx は response.data.shop.shop と参照しているため、
  //   staff テーブルに氏名が無いユーザーでは現状でも画面が壊れる。
  //   既存の挙動なので移植では変えない（修正は別タスク）。
  return {
    log,
    shop: shopRows[0] ?? false,
  };
};
