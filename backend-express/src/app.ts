import compression from 'compression';
import cors from 'cors';
import express from 'express';
import type { Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { buildFeatureRouter } from './core/registry';
import type { RouteSummary } from './core/registry';
import { createSystemRouter } from './core/systemRouter';
import { features } from './features';
import { createTrackingPublicRouter } from './features/tracking/publicRouter';
import { createTrackingExportRouter } from './features/trackingExport/router';
import { createKaeruEstateApiRouter } from './features/kaeruEstateApi';
import { createNexusApiRouter } from './features/nexusApi';
import { createGatewayRouter } from './gateway';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { requestContext } from './middlewares/requestContext';
import { requestLogger } from './middlewares/requestLogger';

export interface BuiltApp {
  app: Express;
  /** 登録されたルート一覧。起動ログとルート一覧APIで使う */
  routes: RouteSummary[];
}

/**
 * Express アプリの組み立て。
 *
 * listen（起動）は server.ts に分離してあるので、テストを書くときは
 * この createApp() だけを呼べばポートを占有せずに検証できる。
 *
 * ミドルウェアは「上から順に」実行されるため、登録順そのものが仕様になる。
 * 番号のとおりの順序で並べること。
 */
export const createApp = (): BuiltApp => {
  const app = express();

  // ---------------------------------------------------------------
  // 0. アプリ設定
  // ---------------------------------------------------------------

  // Express が自動で付ける X-Powered-By を消す（使用技術を外に晒さない）
  app.disable('x-powered-by');

  // リバースプロキシ配下で実クライアントIPを正しく取得するため
  app.set('trust proxy', env.trustProxy);

  // '/api/v1/staff' と '/api/v1/staff/' を同一視する
  app.set('strict routing', false);

  // ---------------------------------------------------------------
  // 1. セキュリティヘッダ
  //    XSS・クリックジャッキング等の緩和ヘッダを一括で付ける。
  //    APIサーバーなのでブラウザ向けのCSPは無効（HTMLを返さないため）。
  // ---------------------------------------------------------------
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // ---------------------------------------------------------------
  // 1-2. 広告流入トラッキングの公開の口（v2.2.199。GET /t/v1/tracker.js・POST /api/track/touch）
  //
  //   ⚠️⚠️ **下の CORS より前に置くこと。** 許可するオリジンを DB（tracking_sites）で決めるため。
  //     ⚠️ 後ろに置くと、各ブランドサイトからのプリフライトを全体の CORS が先に返してしまう。
  //   ⚠️ この2つのパス以外は素通しする（features/tracking/publicRouter.ts）。
  // ---------------------------------------------------------------
  app.use(createTrackingPublicRouter());

  // ---------------------------------------------------------------
  // 1-3. 広告運用の担当者向けの読み出し（v2.2.265。GET /api/export/tracking/touches・customers。v2.2.266 で conversions をやめた）
  //
  //   ⚠️ 鍵（Authorization: Bearer）で認証する。⚠️ 全体の CORS より前に置き、ブラウザから読ませない（ACAO を付けない）。
  //   ⚠️ この2つのパス以外は素通しする（features/trackingExport/router.ts）。
  // ---------------------------------------------------------------
  app.use(createTrackingExportRouter());

  // ---------------------------------------------------------------
  // 1-4. かえるホームの物件を渡す API（v2.2.322。GET /api/kaeru/properties・/api/kaeru/properties/{物件番号}）
  //
  //   ⚠️ 合い言葉（Authorization: Bearer。KAERU_PROPERTY_API_KEY）で認証する。⚠️ 全体の CORS より前に置き、ブラウザから読ませない。
  //   ⚠️ この2つのパス以外は素通しする（features/kaeruEstateApi.ts）。
  // ---------------------------------------------------------------
  app.use(createKaeruEstateApiRouter());

  // ---------------------------------------------------------------
  // 1-5. Nexus に顧客・担当営業を渡す API（v2.2.374。GET /api/nexus。① の index.php を移したもの）
  //
  //   ⚠️ 鍵（Authorization: Bearer。表 nexus_api_key・cli/issueNexusKey.ts で発行。v2.2.375〜）で読む表が決まる。⚠️ 全体の CORS より前に置く（CORS は Nexus のオリジンだけ）。
  //   ⚠️ このパス以外は素通しする（features/nexusApi.ts）。
  // ---------------------------------------------------------------
  app.use(createNexusApiRouter());

  // ---------------------------------------------------------------
  // 2. CORS
  //    React開発サーバー（別オリジン）から叩けるようにする。
  //    X-Request-Id はフロント側でも読めるよう公開する。
  // ---------------------------------------------------------------
  app.use(
    cors({
      origin: env.corsOrigins.includes('*') ? true : env.corsOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Token', 'X-Request-Id'],
      exposedHeaders: ['X-Request-Id'],
      maxAge: 86_400, // preflight の結果を1日キャッシュさせ、往復回数を減らす
    })
  );

  // ---------------------------------------------------------------
  // 3. リクエストID付与 → アクセスログ
  //    ボディパーサより前に置くこと。後ろに置くと、JSONが壊れていて
  //    パースに失敗したリクエストだけIDが振られず、追跡できなくなる。
  // ---------------------------------------------------------------
  app.use(requestContext);
  app.use(requestLogger);

  // ---------------------------------------------------------------
  // 4. レスポンス圧縮
  //    顧客一覧など数MBのJSONを返すため、転送量が大幅に減る。
  // ---------------------------------------------------------------
  app.use(compression());

  // ---------------------------------------------------------------
  // 5. ボディパーサ
  //    JSON が壊れていた場合はここで例外が出るが、
  //    errorHandler が 400 に変換するので 500 にはならない。
  // ---------------------------------------------------------------
  app.use(express.json({ limit: env.bodyLimit }));
  app.use(express.urlencoded({ extended: true, limit: env.bodyLimit }));

  // ---------------------------------------------------------------
  // 6. ルーティング
  //    features/index.ts の登録内容から自動生成する。
  //    機能を追加してもこのファイルを触る必要はない。
  // ---------------------------------------------------------------
  /**
   * オーナーズハウスの画像（v2.2.285。features/ownersHouse/images.ts）。認証なしの公開・読み取りだけ。
   * ⚠️ 名前は中身から作る印を含み、入れ替えると名前が変わるので、長くキャッシュさせてよい（immutable）。
   * ⚠️ 一覧（index）は出さない。. で始まるファイルは返さない。無いファイルは 404 で終わらせる（下の API へ流さない）。
   *   ⚠️ fallthrough: false にすると無いファイルが errorHandler で 500 になるので、次の行で 404 を返す。
   */
  app.use('/owners_house/img', express.static(env.ownersHouseImgDir, {
    index: false,
    dotfiles: 'ignore',
    immutable: true,
    maxAge: '365d',
  }));
  app.use('/owners_house/img', (_req, res) => { res.status(404).end(); });

  const { router: featureRouter, routes } = buildFeatureRouter(features);

  app.use('/api', createSystemRouter(routes));
  app.use('/api/v1', featureRouter);

  // ---------------------------------------------------------------
  // 6-2. PHP互換ゲートウェイ
  //
  //   既存フロントは全ての通信を「1つのURLへのPOST」で行っている。
  //   その形式をそのまま受ける入口。移植済みは Express が処理し、
  //   未移植は ① レンタルサーバーの PHP へ転送する。
  //
  //   ⚠️ /api/v1 より後に置くこと。前に置くと '/' のマッチが
  //     features 側のルートを覆ってしまう。
  // ---------------------------------------------------------------
  app.use('/api/gateway', createGatewayRouter());

  // ---------------------------------------------------------------
  // 7. 後始末（この2つは必ず最後に、この順で置く）
  // ---------------------------------------------------------------
  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, routes };
};
