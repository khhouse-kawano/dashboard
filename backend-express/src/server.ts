import { createApp } from './app';
import { env } from './config/env';
import { closePool, pingDatabase } from './db/pool';
import { failInterruptedJobs } from './features/aiAnalysis/job';
import { startMetaAdsScheduler } from './features/metaAds/scheduler';
import { startGoogleAdsScheduler } from './features/googleAds/scheduler';
import { startCvMatch } from './features/tracking/cvMatch';
import { startGeoipScheduler } from './features/tracking/geoip';
import { startTrackingMaintenance } from './features/tracking/maintenance';
import { startIeloveMatch } from './features/realty/ieloveMatch';
import { startSyncLogMaintenance } from './features/syncLog';
import { startHotleadScheduler } from './features/hotlead/importer';
import { startInquiryDupScheduler } from './features/inquiryDup/refresh';
import { startEstateGeocodeScheduler } from './features/estateDb/geocode';
import { startEstateMaintenanceScheduler } from './features/estateDb/maintenance';
import { startSchoolDistrictScheduler } from './features/schoolDistrict/assign';
import { startAccessLogMaintenance } from './features/accessLog';
import { startAnalyticsScheduler } from './features/analytics/scheduler';
import { gatewaySummary, logGatewayRoutes } from './gateway';
import { logger } from './utils/logger';

/**
 * 起動処理。
 * 先に DB 疎通を確認してから listen することで、
 * 「サーバーは立っているのに全リクエストが 500」という状態を避ける。
 */
const bootstrap = async (): Promise<void> => {
  await pingDatabase();
  logger.info(`DB 接続 OK: ${env.db.host}:${env.db.port}/${env.db.database}`);

  const { app, routes } = createApp();

  const server = app.listen(env.port, () => {
    logger.info(`Express API 起動: http://localhost:${env.port} (NODE_ENV=${env.nodeEnv})`);
    logger.info(`CORS 許可オリジン: ${env.corsOrigins.join(', ')}`);
    logger.info(`登録ルート ${routes.length} 件:`);
    for (const r of routes) {
      logger.info(`  ${r.auth ? '🔒' : '  '} ${r.method.padEnd(6)} ${r.path}  — ${r.summary}`);
    }

    // PHP互換ゲートウェイの状態。転送先が未設定だと未移植のリクエストが
    // すべて失敗するため、起動時に必ず目に入る場所へ出す
    logger.info(gatewaySummary());
    logGatewayRoutes();

    // Meta 広告（自社）の成果の自動取り込み（v2.2.203。.env に無ければ何もしない）
    startMetaAdsScheduler();
    // Google 広告のクリック情報（gclid）の自動取り込み（v2.2.361。鍵のファイルか GOOGLE_ADS_ACCOUNTS が無ければ何もしない）
    startGoogleAdsScheduler();
    // アクセス解析の表の整理（v2.2.203。消さない顧客ID の追加・閲覧の古い行の削除）
    startTrackingMaintenance();
    // 流入の地域の表（v2.2.338。起動時に読む。本番は1日に1回、30日より古ければ DB-IP から取り直す。⚠️ 例外を外に出さない作り）
    startGeoipScheduler();
    // 自社のフォームでないサイトの CV と反響の突き合わせ（v2.2.205。5分ごと）
    startCvMatch();
    // 媒介獲得台帳といえらぶの物件・買い反響の突き合わせ（v2.2.258。30分ごと）
    startIeloveMatch();
    // sync の実行結果の、180日より古い行の削除（v2.2.259。1日ごと）
    startSyncLogMaintenance();
    // HOTLEAD の追客情報の取り込み（v2.2.267。30分ごと。⚠️ 例外を外に出さない作り）
    startHotleadScheduler();
    // 画面のアクセス記録の、13か月より古い行の削除（v2.2.266。1日ごと）
    startAccessLogMaintenance();
    // 反響の重複判定の表（v2.2.276。起動時と10分ごと。⚠️ 一覧・詳細を読むたびにも指紋で確かめる）
    startInquiryDupScheduler();
    // 土地情報DB の住所からの経緯度（v2.2.365。国土地理院。5分ごと・1秒に1件まで。ESTATE_GEOCODE=off で止める）
    startEstateGeocodeScheduler();
    // 土地情報DB の手入れ（v2.2.366。1時間ごと：しばらく見かけない物件を要確認に・名寄せの付け直し）
    startEstateMaintenanceScheduler();
    // 土地情報の物件の学校区（v2.2.374。5分ごと：経緯度から小学校区・中学校区を付ける。区域は cli/importSchoolDistrict.ts で入れる）
    startSchoolDistrictScheduler();
    // 分析DB（v2.2.370。個人情報を除いた写し。毎晩 ANALYTICS_REBUILD_HOUR 時台に作り直す。環境変数が無ければ何もしない）
    startAnalyticsScheduler();
    // Claudeによる分析（v2.2.217）。再起動で消えた実行中の分析を失敗にする（画面が待ち続けないように）
    failInterruptedJobs()
      .then((count) => { if (count > 0) logger.warn(`ai_analysis: 再起動で中断された分析 ${count} 件を失敗にしました`); })
      .catch((error: unknown) => logger.error('ai_analysis: 中断された分析の整理に失敗しました', error));
  });

  // 重い集計SQLの途中で切断されないよう、既定より長めに設定する
  server.requestTimeout = env.requestTimeoutMs;
  server.headersTimeout = env.requestTimeoutMs + 5_000;

  // docker compose down / Ctrl+C 時に、処理中のリクエストを捨てずに終了する
  let shuttingDown = false;
  const shutdown = (signal: string): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`${signal} を受信。シャットダウンします`);

    server.close(() => {
      void closePool()
        .then(() => process.exit(0))
        .catch((error: unknown) => {
          logger.error('コネクションプールの終了に失敗しました', error);
          process.exit(1);
        });
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  // 拾い損ねた例外も必ずログに残す（沈黙して死ぬのを防ぐ）
  process.on('unhandledRejection', (reason) => {
    logger.error('未処理の Promise 拒否', reason);
  });
  process.on('uncaughtException', (error) => {
    logger.error('捕捉されなかった例外', error);
    shutdown('uncaughtException');
  });
};

bootstrap().catch((error: unknown) => {
  logger.error('起動に失敗しました', error);
  process.exit(1);
});
