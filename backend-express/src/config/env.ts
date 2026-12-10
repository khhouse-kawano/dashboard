/**
 * 環境変数の読み込みと検証。
 *
 * 値は docker-compose.yml の `environment:` から渡される。
 * ここで一度だけ検証しておくことで、アプリ本体の各所で
 * `process.env.DB_HOST!` のような危険な非nullアサーションを書かずに済む。
 */

export type NodeEnv = 'development' | 'production' | 'test';

/** 必須の環境変数を取得する。未設定なら起動時点で落とす（後から謎の500になるのを防ぐ） */
const requireEnv = (key: string): string => {
  const value = process.env[key];
  if (value === undefined || value.trim() === '') {
    throw new Error(
      `環境変数 ${key} が設定されていません。docker-compose.yml の express-api > environment を確認してください。`
    );
  }
  return value;
};

/** 数値の環境変数を取得する。未設定・数値でない場合はフォールバック値を使う */
const numberEnv = (key: string, fallback: number): number => {
  const raw = process.env[key];
  if (raw === undefined || raw.trim() === '') return fallback;

  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    throw new Error(`環境変数 ${key} は数値である必要があります（現在の値: ${raw}）。`);
  }
  return parsed;
};

const nodeEnv = (process.env.NODE_ENV ?? 'development') as NodeEnv;

export const env = {
  nodeEnv,
  port: numberEnv('PORT', 3001),

  /** CORS を許可するオリジン。カンマ区切り。`*` を含めると全許可 */
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== ''),

  /**
   * リバースプロキシ（Nginx 等）を何段挟むか。
   * VPS で Nginx の背後に置く場合は 1。0 だと X-Forwarded-For を信用せず、
   * クライアントIPが常にプロキシのIPになってしまう。
   */
  trustProxy: numberEnv('TRUST_PROXY', 0),

  /**
   * 広告流入トラッキング（v2.2.199）で IP をハッシュにするときのソルト。
   * ⚠️ IP そのものは保存しない（features/tracking/touch.ts）。⚠️ 未設定なら ip_hash を NULL にする（着地は保存する）。
   * ⚠️ 一度決めたら変えない（変えると同じ IP でも別のハッシュになる）。
   */
  trackingIpSalt: (process.env.TRACKING_IP_SALT ?? '').trim(),

  /**
   * Meta 広告（自社）の成果の取り込み（v2.2.203。features/metaAds/）。
   * ⚠️ トークンは .env にのみ書く（開発は backend-express/.env.local、本番は .env.prod）。⚠️ 画面・ログに出さない。
   * ⚠️ META_AD_ACCOUNTS は「ブランドキー:ID」をカンマでつなぐ（例 kh:120202114039520198,djh:120242527269730489）。
   *   ID はキャンペーンID でも広告アカウント（act_…）でもよい。⚠️ ブランドキーは tracking_sites.brand と同じ。
   * ⚠️ どちらかが空なら取り込みをしない（起動は止めない）。
   */
  metaAccessToken: (process.env.META_ACCESS_TOKEN ?? '').trim(),
  metaAdAccounts: (process.env.META_AD_ACCOUNTS ?? '')
    .split(',')
    .map((pair) => pair.trim())
    .filter((pair) => pair.includes(':'))
    .map((pair) => ({ brand: pair.slice(0, pair.indexOf(':')).trim(), id: pair.slice(pair.indexOf(':') + 1).trim() }))
    .filter((a) => a.brand !== '' && /^(act_)?\d+$/.test(a.id)),

  /**
   * Google 広告のクリック情報（gclid）の取り込み（v2.2.361。features/googleAds/）。
   * ⚠️ 開発者トークンは 2026-09 に廃止されたので要らない。⚠️ 認証はサービスアカウントの鍵（JSON）。
   * ⚠️ GOOGLE_ADS_KEY_FILE：鍵の JSON の場所。本番は VPS の ./secrets/google-ads/key.json をこの場所に読み取り専用でつなぐ（docker-compose.prod.yml）。
   *   ⚠️ 中身は画面・ログに出さない。⚠️ ファイルが無ければ取り込みをしない（起動は止めない）。
   * ⚠️ GOOGLE_ADS_LOGIN_CUSTOMER_ID：MCC（国分ハウジンググループ）の ID。サービスアカウントは MCC のユーザーに読み取り専用で入れてある。
   * ⚠️ GOOGLE_ADS_ACCOUNTS：「ブランドキー:広告アカウントID」をカンマでつなぐ（例 kh:532-899-1468,khf:943-531-4784）。
   *   ⚠️ ブランドキーは tracking_sites.brand と同じ。⚠️ ID のハイフンは有っても無くてもよい（10桁の数字にする）。
   */
  googleAdsKeyFile: (process.env.GOOGLE_ADS_KEY_FILE ?? '').trim() || '/run/secrets/google-ads/key.json',
  googleAdsLoginCustomerId: (process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID ?? '').replace(/-/g, '').trim(),
  googleAdsAccounts: (process.env.GOOGLE_ADS_ACCOUNTS ?? '')
    .split(',')
    .map((pair) => pair.trim())
    .filter((pair) => pair.includes(':'))
    .map((pair) => ({ brand: pair.slice(0, pair.indexOf(':')).trim(), id: pair.slice(pair.indexOf(':') + 1).replace(/-/g, '').trim() }))
    .filter((a) => a.brand !== '' && /^\d{10}$/.test(a.id)),

  /**
   * オーナーズハウスの画像の置き場と公開URL（v2.2.285。features/ownersHouse/images.ts）。
   * ⚠️ 置き場は docker-compose の owners-house-img ボリューム（/data/owners_house）。消すと画像が全部消える。
   * ⚠️ 公開URL は末尾を / にする。本番は https://api.khg-marketing.info/owners_house/img/、ローカルは http://localhost:3001/owners_house/img/
   */
  ownersHouseImgDir: process.env.OWNERS_HOUSE_IMG_DIR ?? '/data/owners_house',
  ownersHouseImgBase: process.env.OWNERS_HOUSE_IMG_BASE ?? 'https://api.khg-marketing.info/owners_house/img/',

  /**
   * 分析DB（v2.2.370。features/analytics/）。② VPS の別コンテナ analytics-db に、個人情報を除いた写しを毎晩作る。
   * ⚠️ ANALYTICS_DB_HOST・ANALYTICS_DB_ADMIN_PASSWORD・ANALYTICS_RO_PASSWORD・ANALYTICS_PSEUDO_SALT のどれかが空なら何もしない（起動は止めない）。
   * ⚠️ 値は .env にのみ書く（本番は .env.prod、ローカルは docker-compose.yml のダミー値）。⚠️ 画面・ログに出さない。
   * ⚠️ ANALYTICS_PSEUDO_SALT は一度決めたら変えない（変えると代理キーが前の日と合わなくなる）。16文字以上。
   * ⚠️ ANALYTICS_REBUILD=off で毎晩の作り直しを止める。ANALYTICS_REBUILD_HOUR は日本時間の時（既定 3 時）。
   */
  analytics: {
    host: (process.env.ANALYTICS_DB_HOST ?? '').trim(),
    port: numberEnv('ANALYTICS_DB_PORT', 3306),
    adminUser: (process.env.ANALYTICS_DB_ADMIN_USER ?? '').trim() || 'root',
    adminPassword: process.env.ANALYTICS_DB_ADMIN_PASSWORD ?? '',
    roPassword: process.env.ANALYTICS_RO_PASSWORD ?? '',
    pseudoSalt: process.env.ANALYTICS_PSEUDO_SALT ?? '',
    rebuild: (process.env.ANALYTICS_REBUILD ?? 'on').trim() !== 'off',
    rebuildHour: numberEnv('ANALYTICS_REBUILD_HOUR', 3),
  },

  /** リクエストボディの上限。PDF等のアップロードを見込んで少し大きめ */
  bodyLimit: process.env.BODY_LIMIT ?? '10mb',

  /** 1リクエストの最大処理時間（ミリ秒）。重い集計SQLを考慮して長めに取る */
  requestTimeoutMs: numberEnv('REQUEST_TIMEOUT_MS', 120_000),

  /**
   * PHP互換ゲートウェイで、未移植のリクエストを転送する先。
   *
   * ⚠️ ① レンタルサーバーのゲートウェイURL を設定する。
   *   例: https://khg-marketing.info/dashboard/api/gateway/
   *   ② VPS 自身のURLを設定すると無限ループになる。
   *
   * 未設定の場合、未移植のリクエストは 400 で失敗する。
   * 移植が完了して転送が不要になったら空にする。
   */
  phpGatewayUrl: (() => {
    const raw = process.env.PHP_GATEWAY_URL;
    return raw === undefined || raw.trim() === '' ? undefined : raw.trim();
  })(),

  /** 転送のタイムアウト。① 側の重い集計を見込んで長めに取る */
  phpGatewayTimeoutMs: numberEnv('PHP_GATEWAY_TIMEOUT_MS', 120_000),

  /**
   * ゲートウェイの認証を一括で強化するスイッチ。
   *
   * ⚠️ これは「認証を有効にするか」ではない。
   *   auth: 'staff' / 'master' と宣言したエントリは、この値に関係なく**常に検証する**。
   *   宣言したのに効かない状態が一番危険なため。
   *
   *   このフラグが true になると、auth: 'none' のエントリにも staff 認証を要求する。
   *
   * ⚠️ true にすると、移植元のPHPが認証していないエンドポイント
   *   （menu / header / callStatusList など）が 401 を返すようになる。
   *   Token を送らずに動いていた画面が止まるため、既定は false。
   *   一括強化は ① の core/db.php を直すのと同時に行うべきもの。
   */
  gatewayRequireAuth: (process.env.GATEWAY_REQUIRE_AUTH ?? 'false') === 'true',

  /**
   * K-SNAP の owner を公開ギャラリー向けに暗号化する鍵。
   *
   * ⚠️ ① の値と**必ず同じ**にすること。異なると暗号文が変わり、
   *   公開ギャラリーの owner による絞り込みが ① 経由と ② 経由で食い違う。
   *
   * ⚠️ 値を変えると既存の暗号文と一致しなくなる。鍵の更新は
   *   フロントの挙動確認とセットで行うこと（features/ksnap/owner.ts を参照）。
   */
  ksnap: {
    ownerKey: (() => {
      const raw = process.env.KSNAP_OWNER_KEY;
      return raw === undefined || raw === '' ? undefined : raw;
    })(),
    ownerIv: (() => {
      const raw = process.env.KSNAP_OWNER_IV;
      return raw === undefined || raw === '' ? undefined : raw;
    })(),
  },

  /**
   * メール送信（SMTP）。アンバサダー反響のサンクスメールと社内通知に使う。
   *
   * ⚠️ **未設定なら送信をスキップする（起動は止めない）。**
   *   開発環境で誤って顧客へメールを送らないため。requireEnv にしてはいけない。
   *   スキップしたことは警告ログに残る。
   *
   * ⚠️ ① レンタルサーバーのメールアカウントで認証する。
   *   ② から自前で送ると送信ドメインの SPF / DKIM と合わず、
   *   ほぼ確実に迷惑メール扱いになる。
   *
   * ⚠️ port 465 は SSL（接続直後から暗号化）、587 は STARTTLS。
   *   secure の値はポートから自動判定する。手で食い違わせると接続できない。
   */
  smtp: {
    host: (() => {
      const raw = process.env.SMTP_HOST;
      return raw === undefined || raw.trim() === '' ? undefined : raw.trim();
    })(),
    port: numberEnv('SMTP_PORT', 465),
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
    /** 差出人。例: 国分ハウジング <noreply@kh-house.jp> */
    from: process.env.SMTP_FROM ?? '',
    /**
     * 顧客が返信したときの宛先。
     * ⚠️ noreply から送るため、これが無いと返信が誰にも届かない。
     */
    replyTo: process.env.MAIL_REPLY_TO ?? '',
  },

  /**
   * イベント受付の合い言葉。
   *
   * ⚠️⚠️ **未設定なら受付機能は全て拒否される**（features/event/checkin.ts）。
   *   「未設定なら素通し」にしてはいけない。設定を忘れた瞬間に、
   *   URLを知っている誰もが来場者の氏名を見られる状態になる。
   *
   * ⚠️ requireEnv にはしない。合い言葉が無くても他の機能は動くべきであり、
   *   起動そのものを止めると障害の範囲が無駄に広がる。
   *
   * ⚠️ 値はイベントごとに変える運用。⚠️ **リポジトリに書かないこと。**
   *   設定先は ② VPS の .env.prod のみ。
   */
  eventCheckinPasscode: (process.env.EVENT_CHECKIN_PASSCODE ?? '').trim(),

  /**
   * 会員登録の取り込み（member_entry。GAS の MEMBERtoDashboard が送る）の合い言葉。（v2.2.209）
   *
   * ⚠️ **未設定なら全件断る**（素通しにしない）。⚠️ requireEnv にはしない（他の機能まで止めないため）。
   * ⚠️ 同じ値を GAS のスクリプト プロパティ MEMBER_ENTRY_KEY と ① の環境変数にも入れる。
   *   ⚠️ **リポジトリに書かないこと。** 設定先は ② VPS の .env.prod のみ。
   */
  memberEntryKey: (process.env.MEMBER_ENTRY_KEY ?? '').trim(),

  /**
   * 面談アンケート（survey）のお客様用リンクの署名の鍵。（v2.2.257。features/survey/link.ts）
   *
   * ⚠️ **未設定でも止めない**（お客様がアンケートを開けない事態を避けるため。利用者の指示）。
   *   未設定なら link.ts が DB の接続情報から鍵を作る（DB のパスワードを変えると、それまでのリンクは
   *   「期限切れ」と同じ扱いになり、回答は保存されるがお客様情報の読み込みと上書きはされない）。
   * ⚠️ 設定するなら ② VPS の .env.prod のみ。⚠️ **リポジトリに書かないこと。**
   *   ⚠️ 値を変えると、発行済みのリンクは同じく「期限切れ」の扱いになる。
   */
  surveyLinkSecret: (process.env.SURVEY_LINK_SECRET ?? '').trim(),

  /**
   * sync（Heroku の自動取り込み）が実行結果を書くときの合い言葉。（v2.2.259。features/syncLog.ts）
   *
   * ⚠️ **未設定なら全件断る**（素通しにしない）。⚠️ 同じ値を Heroku の Config Vars `SYNC_LOG_SECRET` にも入れる。
   * ⚠️ 設定先は ② VPS の .env.prod のみ。⚠️ **リポジトリに書かないこと。**
   */
  syncLogSecret: (process.env.SYNC_LOG_SECRET ?? '').trim(),

  /**
   * 他社広告の取り込み（meta_scrape。拡張機能 extensions/meta が送る）の合い言葉。（v2.2.230）
   *
   * ⚠️ **未設定なら全件断る**（素通しにしない）。⚠️ 画像を ① の meta_scrape_image へ渡すときにも付ける。
   * ⚠️ 同じ値を拡張機能の config.js と ① の環境変数にも入れる。⚠️ **リポジトリに書かないこと。**
   */
  metaScraperKey: (process.env.META_SCRAPER_KEY ?? '').trim(),

  /**
   * HOTLEAD の API の認証情報（v2.2.267。features/hotlead/importer.ts）。KH（HOTLEAD_ID・HOTLEAD_PASS）と DJH（…_2）。
   * ⚠️ sync（Heroku）の Config Vars と同じ値。⚠️ 無いアカウントは取り込まない（起動は止めない）。
   * ⚠️ 設定先は ② VPS の .env.prod のみ。⚠️ **リポジトリに書かないこと。**
   */
  hotlead: {
    id: (process.env.HOTLEAD_ID ?? '').trim(),
    pass: (process.env.HOTLEAD_PASS ?? '').trim(),
    id2: (process.env.HOTLEAD_ID_2 ?? '').trim(),
    pass2: (process.env.HOTLEAD_PASS_2 ?? '').trim(),
  },

  /**
   * 広告運用の担当者向けの読み出し API（GET /api/export/tracking/…）の鍵。（v2.2.265。features/trackingExport/router.ts）
   *
   * ⚠️ カンマ区切りで複数（人・ツールごとに分ける／入れ替えのときは新旧を両方入れる）。⚠️ 32文字より短いものは使わない。
   * ⚠️ **未設定なら全部 401**（素通しにしない）。⚠️ requireEnv にはしない（他の機能まで止めないため）。
   * ⚠️ 設定先は ② VPS の .env.prod のみ。⚠️ **リポジトリに書かないこと。**
   */
  trackingExportKeys: (process.env.TRACKING_EXPORT_KEYS ?? '')
    .split(',')
    .map((key) => key.trim())
    .filter((key) => key !== ''),

  /**
   * かえるホームの物件を渡す API（GET /api/kaeru/properties…）の合い言葉。（v2.2.322。features/kaeruEstateApi.ts）
   *
   * ⚠️ 32文字以上。⚠️ **未設定・短いときは全部 401**（素通しにしない）。⚠️ requireEnv にはしない（他の機能まで止めないため）。
   * ⚠️ 設定先は ② VPS の .env.prod のみ。⚠️ **リポジトリに書かないこと。**
   */
  kaeruPropertyApiKey: (process.env.KAERU_PROPERTY_API_KEY ?? '').trim(),

  /**
   * Nexus に顧客・担当営業を渡す API（GET /api/nexus。v2.2.374。features/nexusApi.ts。① の index.php を移したもの）の鍵。
   *
   * ⚠️ 鍵ごとに読む表が決まる（nexus・staff_list・master_data）。値は index.php と同じものを入れる（Nexus 側は URL を変えるだけ）。
   * ⚠️ **未設定の鍵の表は読めない**（素通しにしない）。⚠️ requireEnv にはしない（他の機能まで止めないため）。
   * ⚠️ 設定先は ② VPS の .env.prod のみ。⚠️ **リポジトリに書かないこと。** ⚠️ docker-compose.prod.yml の environment: にも書く。
   */
  nexusApiKeys: {
    nexus: (process.env.NEXUS_API_KEY_NEXUS ?? '').trim(),
    staff: (process.env.NEXUS_API_KEY_STAFF ?? '').trim(),
    master: (process.env.NEXUS_API_KEY_MASTER ?? '').trim(),
  },
  /** Nexus の画面から読むときに CORS を許すオリジン（カンマ区切り。既定 https://nexus.kh-group.jp） */
  nexusApiOrigins: (process.env.NEXUS_API_ORIGINS ?? 'https://nexus.kh-group.jp')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s !== ''),

  /**
   * 「Claudeによる分析」（v2.2.217）が使う Anthropic の API キー。
   *
   * ⚠️ **未設定なら分析を受け付けない**（他の機能は止めないため requireEnv にはしない）。
   * ⚠️ **リポジトリに書かないこと。** 設定先は ② VPS の .env.prod のみ。
   *   差し替えの手順は docs/deploy-v2.2.217.md。
   */
  anthropicApiKey: (process.env.ANTHROPIC_API_KEY ?? '').trim(),

  /** アンバサダー反響の社内通知先。カンマ区切りで複数可 */
  ambassadorNotifyTo: (process.env.AMBASSADOR_NOTIFY_TO ?? '')
    .split(',')
    .map((address) => address.trim())
    .filter((address) => address !== ''),

  /**
   * イベント予約の社内通知先。カンマ区切りで複数可。
   *
   * ⚠️ 未設定なら AMBASSADOR_NOTIFY_TO を使う（どちらも同じ担当部署のため）。
   *   ただし**別の変数に分けてある**のは、アンバサダー反響の通知先を
   *   変えたときにイベントの通知先まで黙って変わるのを防ぐため。
   */
  eventNotifyTo: (
    (process.env.EVENT_NOTIFY_TO ?? '').trim() === ''
      ? (process.env.AMBASSADOR_NOTIFY_TO ?? '')
      : (process.env.EVENT_NOTIFY_TO ?? '')
  )
    .split(',')
    .map((address) => address.trim())
    .filter((address) => address !== ''),

  db: {
    host: requireEnv('DB_HOST'),
    port: numberEnv('DB_PORT', 3306),
    database: requireEnv('DB_NAME'),
    user: requireEnv('DB_USER'),
    password: requireEnv('DB_PASS'),
  },
} as const;

export const isProduction = nodeEnv === 'production';
