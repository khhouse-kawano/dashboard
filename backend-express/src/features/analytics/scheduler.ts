import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import { META_DB, connectAnalyticsAdmin, isAnalyticsConfigured, isRebuildRunning, jstNow, rebuildAnalytics } from './rebuild';

/**
 * 分析DB の毎晩の作り直し（v2.2.370）。10分ごとに確かめ、日本時間の ANALYTICS_REBUILD_HOUR 時台に、その日まだ作っていなければ作る。
 * ⚠️ cron は要らない。② を再起動しても、その日に作り終えていれば作り直さない（analytics_meta.rebuild_log で判断）。
 * ⚠️ 起動しただけでは作らない（昼に ① へ重い読み込みをしないため）。初回は手で作る（src/cli/analyticsRebuild.ts）。
 * ⚠️ 環境変数が無い・ANALYTICS_REBUILD=off なら何もしない。
 */
const CHECK_INTERVAL_MS = 10 * 60 * 1000;

/** その日（日本時間）に、作り直しを終えているか（失敗も含む。失敗しても同じ夜に何度も ① を読みに行かない） */
const doneToday = async (): Promise<boolean> => {
  const admin = await connectAnalyticsAdmin();
  try {
    const [rows] = await admin.query(
      `SELECT COUNT(*) AS n FROM \`${META_DB}\`.rebuild_log WHERE started_at >= ? AND status <> 'running'`,
      [`${jstNow().slice(0, 10)} 00:00:00`]
    );
    return Number((rows as { n: number }[])[0]?.n ?? 0) > 0;
  } catch {
    return false; // まだ一度も作っていない（analytics_meta が無い）
  } finally {
    await admin.end().catch(() => undefined);
  }
};

export const startAnalyticsScheduler = (): void => {
  if (!isAnalyticsConfigured()) {
    logger.info('analytics: 分析DB の環境変数が無いため、毎晩の作り直しはしません');
    return;
  }
  if (!env.analytics.rebuild) {
    logger.info('analytics: ANALYTICS_REBUILD=off のため、毎晩の作り直しはしません');
    return;
  }
  const tick = (): void => {
    const hour = Number(jstNow().slice(11, 13));
    if (hour !== env.analytics.rebuildHour || isRebuildRunning()) return;
    doneToday()
      .then((done) => (done ? undefined : rebuildAnalytics().then(() => undefined)))
      .catch((error: unknown) => logger.error('analytics: 毎晩の作り直しに失敗しました', error));
  };
  setInterval(tick, CHECK_INTERVAL_MS).unref();
  logger.info(`analytics: 毎晩 ${env.analytics.rebuildHour} 時台（日本時間）に分析DB を作り直します`);
};
