/**
 * v2.2.366 土地情報DB 段階4：1時間ごとの手入れ（名寄せの全体の付け直し）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ v2.2.376 「最後に見てから14日で要確認（check）にする」処理はやめた。状態は販売中（active）／売却済み（ended）の2つで、
 *   売却済みは巡回（一覧を最後のページまで見た回）で決める（crawl.ts）。
 * ⚠️ 例外を外に出さない作り（ログに書いて次の回へ）。
 * ─────────────────────────────────────────────
 */
import { logger } from '../../utils/logger';
import { regroupAll } from './group';

const INTERVAL_MS = 60 * 60_000;

/** 1回分（名寄せ） */
export const runEstateMaintenance = async (): Promise<{ regrouped: number }> => ({ regrouped: await regroupAll() });

let running = false;

export const startEstateMaintenanceScheduler = (): void => {
  const tick = (): void => {
    if (running) return;
    running = true;
    runEstateMaintenance()
      .then((r) => { if (r.regrouped > 0) logger.info(`estateMaintenance: 名寄せの付け直し ${r.regrouped} 件`); })
      .catch((error: unknown) => logger.error('estateMaintenance: 土地情報DB の手入れに失敗しました', error))
      .finally(() => { running = false; });
  };
  setTimeout(tick, 60_000).unref();
  setInterval(tick, INTERVAL_MS).unref();
  logger.info('estateMaintenance: 土地情報DB の手入れ（名寄せ）を始めます（1時間ごと）');
};
