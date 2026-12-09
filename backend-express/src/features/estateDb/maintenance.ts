/**
 * v2.2.366 土地情報DB 段階4：1時間ごとの手入れ（要確認への切り替え・名寄せの全体の付け直し）。
 *
 * ─────────────────────────────────────────────
 * 要確認：掲載中の物件のうち、最後に見た日から STALE_DAYS 日たち、しかもその後 STALE_DAYS 日以上たってから
 *   同じサイト・同じ市区町村のほかの物件が取り込まれているもの（＝その一覧は見られているのに出てこない）。
 *   ⚠️ 人が見た範囲しか集まらないので「終了」にはしない。次に取り込まれたら import.ts が掲載中に戻す（履歴は「再掲載」）。
 *   切り替えたら履歴に「項目の変化（状態：掲載中→要確認）」を1行（staff_id は NULL）。
 * ⚠️ 例外を外に出さない作り（ログに書いて次の回へ）。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { query, withTransaction } from '../../db/pool';
import { logger } from '../../utils/logger';
import { regroupAll } from './group';
import { insertHistory } from './import';

/** 見えなくなってから要確認にするまでの日数 */
export const STALE_DAYS = 14;
/** 1回に切り替える上限 */
const STALE_BATCH = 1000;
const INTERVAL_MS = 60 * 60_000;

const jst = (offsetDays = 0): string =>
  new Date(Date.now() + 9 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 19).replace('T', ' ');

interface IdRow extends RowDataPacket { id: number }

/** 要確認に切り替える。切り替えた件数を返す */
export const markStaleListings = async (): Promise<number> => {
  const rows = await query<IdRow>(
    `SELECT l.id FROM estate_listing l
      WHERE l.status = 'active' AND l.city <> '' AND l.last_seen_at < ?
        AND EXISTS (SELECT 1 FROM estate_listing m
                     WHERE m.site = l.site AND m.city = l.city AND m.last_seen_at >= DATE_ADD(l.last_seen_at, INTERVAL ${STALE_DAYS} DAY))
      ORDER BY l.id LIMIT ${STALE_BATCH}`,
    [jst(-STALE_DAYS)],
  );
  if (rows.length === 0) return 0;
  const now = jst();
  return withTransaction(async (tx) => {
    let changed = 0;
    for (const { id } of rows) {
      const result = await tx.execute("UPDATE estate_listing SET status = 'check', updated_at = ? WHERE id = ? AND status = 'active'", [now, id]);
      if (result.affectedRows === 0) continue;
      await insertHistory(tx, id, 'changed', null, null, { status: 'active' }, { status: 'check' }, null, now);
      changed += 1;
    }
    return changed;
  });
};

/** 1回分（要確認 → 名寄せ） */
export const runEstateMaintenance = async (): Promise<{ stale: number; regrouped: number }> => {
  const stale = await markStaleListings();
  const regrouped = await regroupAll();
  return { stale, regrouped };
};

let running = false;

export const startEstateMaintenanceScheduler = (): void => {
  const tick = (): void => {
    if (running) return;
    running = true;
    runEstateMaintenance()
      .then((r) => { if (r.stale > 0 || r.regrouped > 0) logger.info(`estateMaintenance: 要確認 ${r.stale} 件・名寄せの付け直し ${r.regrouped} 件`); })
      .catch((error: unknown) => logger.error('estateMaintenance: 土地情報DB の手入れに失敗しました', error))
      .finally(() => { running = false; });
  };
  setTimeout(tick, 60_000).unref();
  setInterval(tick, INTERVAL_MS).unref();
  logger.info('estateMaintenance: 土地情報DB の手入れ（要確認・名寄せ）を始めます（1時間ごと）');
};
