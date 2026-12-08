import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import { importGoogleAds, isGoogleAdsConfigured } from './importer';

/**
 * Google 広告のクリック情報の自動取り込み（v2.2.361）。② の起動の2分後に1回、その後 INTERVAL ごとに取り込み続ける。
 * ⚠️ cron の設定は要らない。⚠️ ② を再起動すると、起動のたびに1回取り込む（直近の数日だけ読み直すので軽い）。
 * ⚠️ GOOGLE_ADS_ACCOUNTS と鍵のファイル（GOOGLE_ADS_KEY_FILE）のどちらかが無ければ何もしない。
 * ⚠️ Meta 広告の取り込み（起動の1分後）と重ならないように、1分ずらす。
 */
const FIRST_DELAY_MS = 120_000;
const INTERVAL_MS = 6 * 60 * 60 * 1000;

export const startGoogleAdsScheduler = (): void => {
  if (!isGoogleAdsConfigured()) {
    logger.info(`googleAds: GOOGLE_ADS_ACCOUNTS（${env.googleAdsAccounts.length} 件）か鍵のファイルが無いため、自動取り込みはしません`);
    return;
  }
  const run = (): void => {
    importGoogleAds().catch((error: unknown) => logger.error('googleAds: 自動取り込みに失敗しました', error));
  };
  setTimeout(run, FIRST_DELAY_MS).unref();
  setInterval(run, INTERVAL_MS).unref();
  logger.info(`googleAds: 自動取り込みを始めます（${env.googleAdsAccounts.length} アカウント。起動の2分後と、その後6時間ごと）`);
};
