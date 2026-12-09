デプロイ手順 v2.2.361　Google 広告のクリック情報（gclid）を取り込み、流入履歴にキャンペーン・広告グループ・キーワードを出す

⚠️ v2.2.360 のあと（v2.2.361 のブランチは origin/main＝v2.2.360 のマージから切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行。新しい表 `google_ad_clicks`。業務ガイド1本（反響一覧）。テーブル定義書2つ（google_ad_clicks 新規・tracking_touches） | ① DB `backend/scripts/sql/2026-12-08_update_log_2.2.361.sql` |
| 2 | Google 広告の click_view を6時間ごとに取り込む（features/googleAds/）。流入履歴（request `tracking_touches`）に Google 広告のクリック情報を付ける | ② VPS `backend-express`・`docker-compose.prod.yml`・`.env.prod`・鍵のファイル |
| 3 | 流入履歴の画面に「Google 広告」の欄と、着地の表のキャンペーン名・広告グループ・キーワード。版の表示 2.2.361 | ① 画面 `frontend` |

- ① の PHP は変えない（新しい request は無い。`tracking_touches` は前からある）。
- **開発者トークンは要らない**（2026-09-09 に Google が廃止）。認証はサービスアカウントの鍵（JSON）だけ。アクセスのレベルは GCP のプロジェクトで Explorer（本番の広告アカウントを読める。1日 2,880 回まで）。
- サービスアカウントは MCC「国分ハウジンググループ」（425-718-7654）のユーザーに読み取り専用で追加済み（2026-12-08）。
- 画面に付けるのは **PURE GROWTH の広告の着地だけ**（utm_campaign・utm_medium に `_pt2` が無いもの。アクセス解析の業者別と同じ判定）。Bander は API の利用を申請中。

## 順序
```
1. GitHub で v2.2.361 を production へマージ（PR。v2.2.360 のあと）
2. ① SQL：2026-12-08_update_log_2.2.361.sql   ← 1回だけ（表を先に作る）
3. ② VPS：鍵を置く → .env.prod に2行 → 取り込んで express-api を作り直す
4. ① 画面：ビルドして上げる
```
- 必ず 2 → 3 の順。表が無いまま ② が動くと、取り込みと流入履歴が SQL のエラー（Table doesn't exist）になる。

### 手順2　【① SQL】
```bash
mysql < 2026-12-08_update_log_2.2.361.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW TABLES LIKE 'google_ad_clicks';
SELECT title, updated_by FROM guide_article WHERE title = '反響一覧';
SELECT table_name, COUNT(*) FROM table_definition WHERE table_name IN ('google_ad_clicks', 'tracking_touches') GROUP BY table_name;
```

### 手順3　【② VPS】
**3-1 鍵を置く**（⚠️ 鍵の中身を画面・チャット・リポジトリに出さない）
```bash
cd ~/dashboard
mkdir -p secrets/google-ads
```
手元の PC から鍵の JSON を送る（ファイル名は key.json にする）：
```bash
scp -P <VPS の SSH ポート> <手元の鍵の JSON> <VPS のユーザー>@<VPS>:~/dashboard/secrets/google-ads/key.json
```
```bash
# ⚠️ コンテナの中は node（uid 1000）で動くので、1000 が読めるようにする
id -u                                   # 1000 なら chown は要らない
sudo chown -R 1000:1000 secrets/google-ads
chmod 700 secrets/google-ads
chmod 600 secrets/google-ads/key.json
ls -la secrets/google-ads
```

**3-2 .env.prod に2行足す**（秘密ではないが、ほかの設定と同じく .env.prod に書く）
```
GOOGLE_ADS_LOGIN_CUSTOMER_ID=4257187654
GOOGLE_ADS_ACCOUNTS=kh:5328991468,khf:9435314784,nagomi:9685918803,jh:1074877394,djh:5586527462,2l:3625423582,pg:4951845723
```
- 左がブランドキー（tracking_sites.brand）、右が広告アカウントID。kh 国分ハウジング／khf かえるホーム／nagomi なごみ工務店／jh ジャスフィーホーム／djh デイジャストハウス／2l ニーエルホーム（2L home）／pg PGハウス九州。

**3-3 取り込んで作り直す**
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
git log -1 --oneline
```
```bash
dcp build express-api
dcp up -d express-api
dcp ps express-api
dcp exec express-api ls -l /run/secrets/google-ads/
```
- `git log` が v2.2.361 のマージのコミットで、`STATUS` が `Up` のまま、`key.json` が見えればよい（`Permission denied` なら 3-1 の chown）。
- ⚠️ `docker-compose.prod.yml` に volumes と environment を足したので、`up -d` で作り直しになる。

**3-4 取り込みのログ**（起動の2分後に1回目。初回は約90日 × 7 アカウントで10分ほどかかる）
```bash
dcp logs --since 20m express-api | grep googleAds
```
- `googleAds: 自動取り込みを始めます（7 アカウント…）` → `googleAds: 取り込み 完了（クリック N 件・問い合わせ M 回）` ならよい。
- `…か鍵のファイルが無いため、自動取り込みはしません`：3-1 の置き場所か 3-2 の .env.prod を見直して `dcp up -d express-api`。
- `Google の認証に失敗しました`：鍵が違う（別のサービスアカウント・無効にした鍵）。
- `Google Ads API 403 PERMISSION_DENIED`：サービスアカウントが MCC のユーザーに入っていない、または GCP のプロジェクトで Google Ads API が有効でない・アクセスのレベルが Test のまま。
- `一部失敗` でブランドが1つだけなら、その広告アカウントID が MCC の下に無い。

### 手順4　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. 【① SQL】取り込めたか：
   ```sql
   SELECT brand, COUNT(*) AS clicks, MIN(click_date), MAX(click_date), MAX(imported_at) FROM google_ad_clicks GROUP BY brand;
   SELECT COUNT(*) AS touches, SUM(g.gclid IS NOT NULL) AS matched
     FROM tracking_touches t LEFT JOIN google_ad_clicks g ON g.gclid = t.gclid
    WHERE t.gclid <> '' AND t.created_at >= CURDATE() - INTERVAL 30 DAY;
   ```
   7ブランド（クリックの無いブランドは出ない）に、約90日前から今日までの行があればよい。2つ目で matched が 0 なら、gclid が結びついていない。
2. 反響一覧（注文）で、Google 広告から来た反響の「流入：google」を押す → 「Google 広告（反響と一緒に届いたクリック）」の欄にキャンペーン・広告グループ・キーワード・クリックした日が出る。下の着地の表のキャンペーンの欄にも広告グループ・キーワードが出る。
3. Bander の広告（utm_campaign に _pt2）から来た反響では、Google 広告の欄が出ない（今までどおり）。
4. 版の表示が 2.2.361。

## 確かめたこと（ローカル）
- **単体 `bk/unit361.ts` 16/16**：JWT の署名（偽のトークン窓口で公開鍵で検証）・scope・aud・grant_type・トークンの使い回し・伏せ字／環境変数（ハイフンを外す・10桁以外を捨てる）／click_view の行 → 表の行（列の順・P-MAX のように広告グループの無い行も残す・gclid の無い行を捨てる）／業者の判定（_pt1・どちらも無い・utm 無しは付ける、utm_campaign・utm_medium に _pt2 は付けない）
- **API（① を通して）`bk/api361.cjs` 8/8**：トークン無し 401／取り込み前は付かない／偽のクリックを入れると反響の gclid と着地3件に付く・gclid の無い着地には付かない・件数と並びは変わらない／後片付け
- **画面（Playwright・ポート 3100）`bk/ui361.cjs` 6/6**：流入履歴に Google 広告の欄（キャンペーン・広告グループ・キーワード（フレーズ一致）・2026-11-22（検索・スマホ））／着地の表のキャンペーンの欄／画面のエラー無し／取り込みが無ければ今までどおり。画面の写し `bk/ui361_touches.png`
- 型チェック（画面・②）。テーブル定義書の `--check`（google_ad_clicks・tracking_touches は問題なし）。update_log・業務ガイド・定義書はローカルに投入済み（update_log no 468）。
- ⚠️ **本物の Google Ads API にはローカルからまだ通していない**（鍵をリポジトリ直下の `secrets/google-ads/key.json` に置けば、ローカルの ② が起動の2分後に取り込む。`docker-compose.yml` に MCC と7アカウントを書いてある）。

## 決めたこと・判断したこと（2026-12-08）
- 開発者トークンは送らない（廃止）。MCC 経由なので `login-customer-id` を付ける。API は v26 の searchStream。
- ライブラリ（google-auth-library）は足さず、node:crypto で JWT を作る（② の依存を増やさない。② のライブラリを足すと `up -d --build -V` が要る）。
- 鍵は環境変数ではなくファイル（フォルダごと読み取り専用でつなぐ）。ファイルを直接つなぐと、無いときに Docker が同じ名前のフォルダを作ってしまうため。
- 表は gclid を主キーにして上書き。tracking_touches は変えない（列を足さない）。
- 広告グループの名前は click_view では選ばず、ad_group_ad のリソース名から ID を取り、広告グループの一覧で引く（P-MAX などのクリックが落ちないように）。
- 取り込む範囲：初回は89日前から、次からは最後の日の2日前から今日まで（その日のクリックはあとから増える）。
- 取り込みは MCC の下の7アカウントすべて。画面に付けるのは PURE GROWTH（pt1）だけ（`googleAds/clicks.ts` の `GOOGLE_ADS_VENDORS`）。
- ニーエルホーム（362-542-3582）は 2L home（`2l`）。利用者に確認済み。
- 画面はまず流入履歴だけ。アクセス解析の集計（キャンペーン・キーワード別の着地・CV）は次の版の候補。

## 次の版でやること
- Bander の申請が通ったら：`GOOGLE_ADS_VENDORS` に `'pt2'` を足し、Bander の広告アカウントが別なら `GOOGLE_ADS_ACCOUNTS` に足す。
- アクセス解析（業者別・流入元の詳細）に、キャンペーン・キーワード別の着地と CV を出す。
- 取り込みの状態（最後に取り込んだ日時・失敗）を画面で見られるようにする（Meta 広告の「最終取り込み」と同じ）。

## 学ぶべき知識（この版の作業から）
### Docker
1. **バインドマウントは「無い」と作られる**：`./secrets/google-ads/key.json:/run/...` のようにファイルを直接つなぐと、ホストに無いとき Docker が同じ名前の**フォルダ**を作り、あとからファイルを置けなくなる。今回はフォルダごとつないだ。
2. **`:ro`（読み取り専用）**：コンテナから鍵を書き換えられないようにする。コンテナが乗っ取られても鍵を差し替えられない。
3. **コンテナのユーザーとファイルの持ち主**：本番の ② は `USER node`（uid 1000）。ホストの chmod 600 のファイルは、持ち主が 1000 でないとコンテナから読めない（Permission denied）。

### Linux
1. **`chmod 700` と `600`**：フォルダは x が無いと中に入れない。鍵は持ち主だけ読み書き（600）、フォルダは持ち主だけ入れる（700）。
2. **`id -u`**：今のユーザーの番号。コンテナの uid と同じなら chown は要らない。
3. **`scp -P`**：ポートは大文字の P（ssh は小文字の -p）。間違えやすい。

### Express
1. **起動のあとに動く定期処理**：`setTimeout(...).unref()` と `setInterval(...).unref()` で、cron 無しで取り込みを続ける。`unref` は「これだけが残っていてもプロセスを止めない」。
2. **同時に2つ動かさない**：`running` に Promise を持ち、動いている間に呼ばれたら同じ Promise を返す（Meta 広告の取り込みと同じ形）。
3. **秘密をログに出さない**：トークンはヘッダーで送り、エラーの文面からは `maskToken` で消す。鍵の中身は読み取りに失敗しても文面に入れない。

### SQL
1. **`INSERT … ON DUPLICATE KEY UPDATE`**：gclid が既にあれば上書き。直近の日を何度読み直しても行が増えない。
2. **`LEFT JOIN` で「無ければ NULL」**：着地に取り込みが無くても着地は消えない（`g.gclid IS NOT NULL` で結びついた数を数えられる）。
3. **前方一致の索引（`gclid(100)`）**：tracking_touches の gclid は VARCHAR(500) なので先頭100文字だけの索引。google_ad_clicks は主キー（255）なので、結合はどちらの向きでも索引が効く。

### React
1. **`??` と `||` の違い**：`??` は null・undefined だけ、`||` は空文字も飛ばす。Google のキャンペーン名が空のときに utm_campaign へ落とすため `||` にした。
2. **表示用の対応表**：`MATCH_TYPE_LABEL` のように、API の英語の値（PHRASE）を画面の言葉（フレーズ一致）に変える表を部品の外に置く（描画のたびに作らない）。
3. **ある時だけ出す欄**：`{result.googleClick && (...)}` で、取り込みが無い反響では欄そのものを出さない（今までの画面と変わらない）。

## 変更したコード（レビュー用）
### backend-express/src/features/googleAds/auth.ts（新規）
```ts
import { createSign } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { env } from '../../config/env';

/**
 * Google 広告 API のアクセストークン（v2.2.361）。サービスアカウントの鍵で JWT を作り、トークンに換える。
 *
 * ─────────────────────────────────────────────
 * ⚠️ ライブラリ（google-auth-library）は足さず、node:crypto で RS256 の署名をする（② に依存を増やさない）。
 * ⚠️ 鍵は env.googleAdsKeyFile。⚠️ 鍵・トークンの中身はログ・エラーの文面に出さない（mask）。
 * ⚠️ トークンは約1時間有効。切れる1分前まで使い回す。
 * ─────────────────────────────────────────────
 */

const SCOPE = 'https://www.googleapis.com/auth/adwords';
const DEFAULT_TOKEN_URI = 'https://oauth2.googleapis.com/token';
const REQUEST_TIMEOUT_MS = 30_000;

interface ServiceAccountKey {
  type?: string;
  client_email?: string;
  private_key?: string;
  token_uri?: string;
}

let cached: { token: string; expiresAt: number } | null = null;

export const hasGoogleAdsKey = (): boolean => existsSync(env.googleAdsKeyFile);

const readKey = (): Required<Pick<ServiceAccountKey, 'client_email' | 'private_key'>> & { token_uri: string } => {
  let key: ServiceAccountKey;
  try {
    key = JSON.parse(readFileSync(env.googleAdsKeyFile, 'utf8')) as ServiceAccountKey;
  } catch {
    throw new Error('Google 広告の鍵（JSON）を読めませんでした');
  }
  if (key.type !== 'service_account' || !key.client_email || !key.private_key) {
    throw new Error('Google 広告の鍵がサービスアカウントの形ではありません');
  }
  return { client_email: key.client_email, private_key: key.private_key, token_uri: key.token_uri || DEFAULT_TOKEN_URI };
};

const base64url = (value: string | Buffer): string => Buffer.from(value).toString('base64url');

/** 文面からトークンを伏せる */
export const maskToken = (text: string): string => (cached?.token ? text.split(cached.token).join('***') : text);

export const googleAdsAccessToken = async (): Promise<string> => {
  if (cached && cached.expiresAt - 60_000 > Date.now()) return cached.token;
  const key = readKey();
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64url(JSON.stringify({ iss: key.client_email, scope: SCOPE, aud: key.token_uri, iat: now, exp: now + 3600 }));
  const signer = createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const assertion = `${header}.${claim}.${base64url(signer.sign(key.private_key))}`;

  const response = await fetch(key.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body = (await response.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string; error_description?: string };
  if (!response.ok || !body.access_token) {
    // ⚠️ error・error_description には鍵の中身は入らない
    throw new Error(`Google の認証に失敗しました（${response.status} ${body.error ?? ''} ${body.error_description ?? ''}）`.trim());
  }
  cached = { token: body.access_token, expiresAt: Date.now() + (body.expires_in ?? 3600) * 1000 };
  return cached.token;
};
```

### backend-express/src/features/googleAds/importer.ts（新規）
```ts
import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../../config/env';
import { execute, query, type SqlParam } from '../../db/pool';
import { logger } from '../../utils/logger';
import { googleAdsAccessToken, hasGoogleAdsKey, maskToken } from './auth';

/**
 * Google 広告のクリック情報（gclid ごと）の取り込み（v2.2.361）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ click_view（1クリック＝1行）を searchStream で読み、google_ad_clicks に gclid を主キーで上書きする。
 *   アクセス解析の着地（tracking_touches.gclid）と gclid で結ぶ（features/tracking/touches.ts）。
 * ⚠️ click_view の決まり：1回の問い合わせは1日分だけ（segments.date = 'YYYY-MM-DD'）。読めるのは約90日前まで。
 *   ⚠️ 初回（その広告アカウントの行が無いとき）は FIRST_DAYS 日前から、次からは最後に取り込んだ日の REFRESH_DAYS 日前から今日まで読む
 *     （その日のクリックはあとから増えるので、直近は毎回読み直す）。
 * ⚠️ 広告グループの名前は click_view で選ぶと P-MAX などのクリックが落ちるおそれがあるので、ad_group_ad の
 *   リソース名から広告グループID を取り、広告グループの一覧（1アカウント1回）で名前を引く。
 * ⚠️ 上限：Explorer のアクセスは1日 2,880 回。初回 89 日 × 7 アカウント＋一覧 7 回 ≒ 630 回、以後は1回 約 30 回 × 1日4回。
 * ⚠️ 開発者トークンは 2026-09 に廃止されたので送らない。⚠️ MCC 経由なので login-customer-id を付ける。
 * ⚠️ 2つ同時には動かさない（running）。⚠️ トークンは文面に出さない（maskToken）。
 * ─────────────────────────────────────────────
 */

const API = 'https://googleads.googleapis.com/v26';
const FIRST_DAYS = 89;
const REFRESH_DAYS = 2;
const REQUEST_TIMEOUT_MS = 60_000;
/** 1回の INSERT にまとめる行数（⚠️ 本番の DB は SSH トンネルの先。1行ずつだと遅い） */
const BATCH = 500;

const COLUMNS = [
  'gclid', 'brand', 'customer_id', 'click_date', 'campaign_id', 'campaign_name', 'ad_group_id', 'ad_group_name',
  'keyword', 'match_type', 'device', 'network', 'click_type', 'slot', 'page_number', 'imported_at',
];

export const isGoogleAdsConfigured = (): boolean => env.googleAdsAccounts.length > 0 && hasGoogleAdsKey();

/** 日本時間の YYYY-MM-DD（⚠️ コンテナの TZ に頼らない） */
const jstDay = (offsetDays: number): string =>
  new Date(Date.now() + 9 * 3600_000 - offsetDays * 86_400_000).toISOString().slice(0, 10);

const nowSql = (): string => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 19).replace('T', ' ');

/** from〜to（YYYY-MM-DD）の日付を古い順に */
const daysBetween = (from: string, to: string): string[] => {
  const days: string[] = [];
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += 86_400_000) {
    days.push(new Date(t).toISOString().slice(0, 10));
  }
  return days;
};

interface ApiError { error?: { code?: number; message?: string; status?: string } }

/** searchStream で読み、すべての results をつなげて返す */
const searchStream = async <T>(customerId: string, gaql: string): Promise<T[]> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${await googleAdsAccessToken()}`,
  };
  if (env.googleAdsLoginCustomerId !== '') headers['login-customer-id'] = env.googleAdsLoginCustomerId;
  const response = await fetch(`${API}/customers/${customerId}/googleAds:searchStream`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query: gaql }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body = (await response.json().catch(() => null)) as Array<{ results?: T[] } & ApiError> | ApiError | null;
  const error = Array.isArray(body) ? body.find((part) => part.error)?.error : body?.error;
  if (!response.ok || error || !Array.isArray(body)) {
    throw new Error(maskToken(`Google Ads API ${response.status} ${error?.status ?? ''} ${error?.message ?? 'エラー'}`));
  }
  return body.flatMap((part) => part.results ?? []);
};

interface AdGroupRow { adGroup?: { id?: string; name?: string } }

interface ClickRow {
  clickView?: { gclid?: string; adGroupAd?: string; keywordInfo?: { text?: string; matchType?: string }; pageNumber?: string };
  campaign?: { id?: string; name?: string };
  segments?: { date?: string; device?: string; adNetworkType?: string; clickType?: string; slot?: string };
}

const CLICK_GAQL = (day: string): string => `
  SELECT click_view.gclid, click_view.ad_group_ad, click_view.keyword_info.text, click_view.keyword_info.match_type,
         click_view.page_number, campaign.id, campaign.name,
         segments.date, segments.device, segments.ad_network_type, segments.click_type, segments.slot
    FROM click_view
   WHERE segments.date = '${day}'`;

/** customers/1/adGroupAds/{広告グループID}~{広告ID} → 広告グループID */
export const adGroupIdOf = (adGroupAd: string | undefined): string => /\/adGroupAds\/(\d+)~/.exec(adGroupAd ?? '')?.[1] ?? '';

/** click_view の1行 → google_ad_clicks の1行（⚠️ COLUMNS の順） */
export const toClickRow = (row: ClickRow, brand: string, customerId: string, adGroupNames: Map<string, string>, importedAt: string): SqlParam[] | null => {
  const gclid = (row.clickView?.gclid ?? '').trim();
  const day = row.segments?.date ?? '';
  if (gclid === '' || gclid.length > 255 || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const adGroupId = adGroupIdOf(row.clickView?.adGroupAd);
  const page = Number(row.clickView?.pageNumber ?? '');
  return [
    gclid, brand, customerId, day,
    row.campaign?.id ?? '', (row.campaign?.name ?? '').slice(0, 255),
    adGroupId, (adGroupNames.get(adGroupId) ?? '').slice(0, 255),
    (row.clickView?.keywordInfo?.text ?? '').slice(0, 255), (row.clickView?.keywordInfo?.matchType ?? '').slice(0, 20),
    (row.segments?.device ?? '').slice(0, 20), (row.segments?.adNetworkType ?? '').slice(0, 30),
    (row.segments?.clickType ?? '').slice(0, 40), (row.segments?.slot ?? '').slice(0, 30),
    Number.isFinite(page) && page > 0 ? page : null, importedAt,
  ];
};

const upsertClicks = async (rows: SqlParam[][]): Promise<void> => {
  const one = `(${COLUMNS.map(() => '?').join(', ')})`;
  const updates = COLUMNS.slice(1).map((c) => `${c} = VALUES(${c})`).join(', ');
  for (let i = 0; i < rows.length; i += BATCH) {
    const part = rows.slice(i, i + BATCH);
    await execute(
      `INSERT INTO google_ad_clicks (${COLUMNS.join(', ')}) VALUES ${part.map(() => one).join(', ')} ON DUPLICATE KEY UPDATE ${updates}`,
      part.flat()
    );
  }
};

interface LastDayRow extends RowDataPacket { last_day: string | null }

/** 読み始める日（初回は FIRST_DAYS 日前、次からは最後の日の REFRESH_DAYS 日前。⚠️ FIRST_DAYS 日前より古くはしない） */
const startDayOf = async (customerId: string): Promise<string> => {
  const rows = await query<LastDayRow>(
    "SELECT DATE_FORMAT(MAX(click_date), '%Y-%m-%d') AS last_day FROM google_ad_clicks WHERE customer_id = ?",
    [customerId]
  );
  const oldest = jstDay(FIRST_DAYS);
  const last = rows[0]?.last_day;
  if (!last) return oldest;
  const refresh = new Date(Date.parse(`${last}T00:00:00Z`) - REFRESH_DAYS * 86_400_000).toISOString().slice(0, 10);
  return refresh > oldest ? refresh : oldest;
};

export interface GoogleAdsImportResult {
  ok: boolean;
  clicks: number;
  requests: number;
  errors: string[];
  startedAt: string;
  finishedAt: string;
}

let running: Promise<GoogleAdsImportResult> | null = null;

const runImport = async (): Promise<GoogleAdsImportResult> => {
  const startedAt = nowSql();
  const result: GoogleAdsImportResult = { ok: true, clicks: 0, requests: 0, errors: [], startedAt, finishedAt: startedAt };
  const today = jstDay(0);

  for (const { brand, id } of env.googleAdsAccounts) {
    try {
      const adGroups = await searchStream<AdGroupRow>(id, 'SELECT ad_group.id, ad_group.name FROM ad_group');
      result.requests += 1;
      const adGroupNames = new Map(adGroups.filter((r) => r.adGroup?.id).map((r) => [String(r.adGroup?.id), r.adGroup?.name ?? '']));
      for (const day of daysBetween(await startDayOf(id), today)) {
        const clicks = await searchStream<ClickRow>(id, CLICK_GAQL(day));
        result.requests += 1;
        const importedAt = nowSql();
        const rows = clicks.map((row) => toClickRow(row, brand, id, adGroupNames, importedAt)).filter((row): row is SqlParam[] => row !== null);
        await upsertClicks(rows);
        result.clicks += rows.length;
      }
    } catch (error) {
      result.ok = false;
      result.errors.push(`${brand}: ${maskToken((error as Error).message)}`);
    }
  }

  result.finishedAt = nowSql();
  const summary = `googleAds: 取り込み ${result.ok ? '完了' : '一部失敗'}（クリック ${result.clicks} 件・問い合わせ ${result.requests} 回）`;
  if (result.ok) logger.info(summary);
  else logger.error(`${summary} ${result.errors.join(' / ')}`);
  return result;
};

/** 取り込む。⚠️ 動いている最中に呼ばれたら、その結果を待って返す（2つ同時には動かさない） */
export const importGoogleAds = (): Promise<GoogleAdsImportResult> => {
  if (running === null) {
    running = runImport().finally(() => { running = null; });
  }
  return running;
};
```

### backend-express/src/features/googleAds/scheduler.ts（新規）
```ts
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
```

### backend-express/src/features/googleAds/clicks.ts（新規）
```ts
import { vendorOf } from '../tracking/vendors';

/**
 * 着地（tracking_touches）に付ける Google 広告のクリック情報（v2.2.361）。
 *
 * ⚠️ 対象の業者だけに付ける（2026-12-08 の指示）。業者の決め方は features/tracking/vendors.ts の vendorOf と同じ
 *   （utm_campaign か utm_medium に _pt2 があれば Bander、それ以外は PURE GROWTH）。
 * ⚠️ いまは PURE GROWTH（pt1）だけ。Bander（pt2）は API の利用の申請中。通ったら 'pt2' を足し、GOOGLE_ADS_ACCOUNTS に広告アカウントを足す。
 */
export const GOOGLE_ADS_VENDORS: readonly string[] = ['pt1'];

export interface GoogleClick {
  clickDate: string;
  campaign: string;
  adGroup: string;
  keyword: string;
  matchType: string;
  device: string;
  network: string;
}

/** google_ad_clicks を別名 g で LEFT JOIN したときに選ぶ列（⚠️ g_ を付けて着地の列と分ける） */
export const GOOGLE_CLICK_SELECT = `g.gclid AS g_gclid, DATE_FORMAT(g.click_date, '%Y-%m-%d') AS g_click_date, g.campaign_name AS g_campaign,
  g.ad_group_name AS g_ad_group, g.keyword AS g_keyword, g.match_type AS g_match_type, g.device AS g_device, g.network AS g_network`;

/** GOOGLE_CLICK_SELECT で読んだ行 → クリック情報。⚠️ 無い・対象の業者でなければ null */
export const googleClickOf = (row: Record<string, unknown>, utmCampaign: unknown, utmMedium: unknown): GoogleClick | null => {
  if (typeof row.g_gclid !== 'string' || row.g_gclid === '') return null;
  if (!GOOGLE_ADS_VENDORS.includes(vendorOf(String(utmCampaign ?? ''), String(utmMedium ?? '')))) return null;
  const text = (key: string): string => (typeof row[key] === 'string' ? (row[key] as string) : '');
  return {
    clickDate: text('g_click_date'), campaign: text('g_campaign'), adGroup: text('g_ad_group'), keyword: text('g_keyword'),
    matchType: text('g_match_type'), device: text('g_device'), network: text('g_network'),
  };
};
```

### backend-express/src/features/tracking/touches.ts（全文）
```ts
import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { GOOGLE_CLICK_SELECT, googleClickOf, type GoogleClick } from '../googleAds/clicks';
import { AD_TOUCH_SQL, CLICK_ID_KEYS, TRACKING_KEYS, UUID_PATTERN, parseLandingParams, sourceOf } from './params';

/**
 * 反響に結びつく着地の履歴（v2.2.199）。画面は list/TrackingTouches.tsx（反響一覧（注文）の「流入」）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 反響の inquiry_customer.landing_params（フォームが送った値）を読んで、次の順で tracking_touches を探す。
 *   1. khg_vid があれば、visitor_id が一致する行（⚠️ 同じブラウザの着地をすべて）
 *   2. 無ければ gclid / gbraid / wbraid / fbclid / yclid のどれかが一致する行
 *     ⚠️ タグを貼る前の反響など、khg_vid が無いとき用（⚠️ tracker.js が landing_params に khg_vid を付け直し続けるので、タグのあるページからの反響には付く）
 * ⚠️ url_params（送信したページの ? 以降）は見ない。⚠️ tracker.js は URL を書き換えないので khg_vid は入らない。
 * ⚠️ 広告の着地だけを返す（v2.2.201〜 広告以外の訪問も記録しているが、画面の見出しが「広告からの着地」のため）。
 * ⚠️ landing_params が空・見つからなければ、空の配列（⚠️ エラーにしない）。
 * ⚠️ 流入元（source）・キャンペーンは反響に保存されていないので、landing_params から読み取って返す（2026-10-20 の指示）。
 * ⚠️ v2.2.361 gclid が google_ad_clicks にあれば、キャンペーン名・広告グループ・キーワードなどを付ける（google。対象の業者だけ：googleAds/clicks.ts）。
 *   反響と一緒に届いた gclid の分は googleClick。⚠️ 取り込みは約90日前までなので、古い反響には付かない。
 * ─────────────────────────────────────────────
 */

interface InquiryRow extends RowDataPacket {
  landing_params: string | null;
}

interface ClickRow extends RowDataPacket {
  [key: string]: unknown;
}

interface TouchRow extends RowDataPacket {
  id: number;
  created_at: string;
  site_name: string | null;
  source: string | null;
  landing_url: string | null;
  referrer: string | null;
  [key: string]: unknown;
}

const LIMIT = 100;

export const listInquiryTouches = async (inquiryIdValue: unknown): Promise<{ httpStatus: number; body: Record<string, unknown> }> => {
  const inquiryId = typeof inquiryIdValue === 'string' ? inquiryIdValue.trim().slice(0, 100) : '';
  if (inquiryId === '') return { httpStatus: 400, body: { status: 'error', message: '反響が指定されていません。' } };

  const inquiries = await query<InquiryRow>('SELECT landing_params FROM inquiry_customer WHERE inquiry_id = ? LIMIT 1', [inquiryId]);
  const landingText = inquiries[0]?.landing_params ?? '';
  const landing = parseLandingParams(landingText);
  // ⚠️ 画面に出すのは対象のキー（と khg_vid）だけ
  const shown: Record<string, string> = {};
  for (const key of Object.keys(TRACKING_KEYS)) if (landing[key]) shown[key] = landing[key];

  let matchedBy: 'khg_vid' | 'click_id' | null = null;
  let where = '';
  let params: string[] = [];
  const visitorId = (landing.khg_vid ?? '').toLowerCase();
  const clickIds = CLICK_ID_KEYS.filter((k) => landing[k]);
  if (UUID_PATTERN.test(visitorId)) {
    matchedBy = 'khg_vid';
    where = 't.visitor_id = ?';
    params = [visitorId];
  } else if (clickIds.length > 0) {
    matchedBy = 'click_id';
    where = clickIds.map((k) => `t.${k} = ?`).join(' OR ');
    params = clickIds.map((k) => landing[k]);
  }

  let touches: Record<string, unknown>[] = [];
  if (matchedBy !== null) {
    const rows = await query<TouchRow>(
      `SELECT t.id, DATE_FORMAT(t.created_at, '%Y-%m-%d %H:%i:%s') AS created_at, s.name AS site_name, t.source,
              ${Object.keys(TRACKING_KEYS).map((k) => `t.${k}`).join(', ')}, t.landing_url, t.referrer, ${GOOGLE_CLICK_SELECT}
         FROM tracking_touches t LEFT JOIN tracking_sites s ON s.id = t.site_id
         LEFT JOIN google_ad_clicks g ON g.gclid = t.gclid
        WHERE (${where}) AND ${AD_TOUCH_SQL}
        ORDER BY t.created_at DESC, t.id DESC
        LIMIT ${LIMIT}`,
      params
    );
    touches = rows.map((r) => {
      const p: Record<string, string> = {};
      for (const key of Object.keys(TRACKING_KEYS)) if (typeof r[key] === 'string' && r[key] !== '') p[key] = r[key] as string;
      return {
        id: Number(r.id), createdAt: r.created_at, site: r.site_name ?? '', source: r.source ?? '', params: p, landingUrl: r.landing_url ?? '', referrer: r.referrer ?? '',
        google: googleClickOf(r, r.utm_campaign, r.utm_medium),
      };
    });
  }

  let googleClick: GoogleClick | null = null;
  if (shown.gclid) {
    const clicks = await query<ClickRow>(`SELECT ${GOOGLE_CLICK_SELECT} FROM google_ad_clicks g WHERE g.gclid = ? LIMIT 1`, [shown.gclid]);
    if (clicks[0]) googleClick = googleClickOf(clicks[0], shown.utm_campaign, shown.utm_medium);
  }

  return {
    httpStatus: 200,
    body: {
      status: 'ok',
      found: inquiries.length > 0,
      landingParams: landingText,
      landing: shown,
      visitorId: matchedBy === 'khg_vid' ? visitorId : '',
      source: sourceOf(shown) ?? '',
      campaign: shown.utm_campaign ?? '',
      matchedBy,
      googleClick,
      touches,
      limit: LIMIT,
    },
  };
};
```

### frontend/src/components/list/TrackingTouches.tsx（全文）
```tsx
import React, { useEffect, useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import apiClient from '../../utils/apiClient';

/**
 * 反響1件の流入履歴（v2.2.199 新規）。反響一覧（注文）の「反響媒体」の欄の「流入」から開く（ListOrder.tsx）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ ② の tracking_touches（features/tracking/touches.ts）。反響の landing_params を読んで着地の記録を探す。
 *   1. 顧客ID（khg_vid）が一致する着地  2. 無ければ gclid などのクリックIDが一致する着地
 * ⚠️ 顧客ID（khg_vid）は tracker.js が訪問者全員に振る（2026-10-20 の追加指示。MA で使う）。⚠️ サイト（ドメイン）ごとの ID。
 * ⚠️ 流入元・キャンペーンは反響に保存されていないので、landing_params から読み取って出す。
 * ⚠️ v2.2.361 gclid が Google 広告の API から取り込んだクリックにあれば、キャンペーン名・広告グループ・キーワードを出す
 *   （② googleAds/clicks.ts。いまは PURE GROWTH の広告だけ。約90日前より古いクリックは無い）。
 * ─────────────────────────────────────────────
 */

/** 反響一覧の札に出す流入元。⚠️ 決め方はフォーム・tracker.js と同じ順。広告の情報が無く ID だけなら「ID」 */
export const landingLabel = (landingParams: string | null | undefined): string => {
    if (!landingParams) return '';
    let p: URLSearchParams;
    try { p = new URLSearchParams(landingParams); } catch { return ''; }
    if (p.get('utm_source')) return p.get('utm_source') ?? '';
    if (p.get('fbclid')) return 'Facebook/Instagram';
    if (p.get('gclid') || p.get('wbraid') || p.get('gbraid')) return 'Google';
    if (p.get('yclid')) return 'Yahoo';
    if (p.get('flyer')) return 'Flyer';
    return p.get('khg_vid') ? 'ID' : '';
};

/** パラメータの見出し */
const PARAM_LABEL: Record<string, string> = {
    gclid: 'gclid（Google広告）', gbraid: 'gbraid（Google広告）', wbraid: 'wbraid（Google広告）', fbclid: 'fbclid（Meta広告）', yclid: 'yclid（Yahoo!広告）',
    gad_source: 'gad_source', gad_campaignid: 'gad_campaignid（Google広告のキャンペーン）',
    utm_source: 'utm_source（流入元）', utm_medium: 'utm_medium（媒体）', utm_campaign: 'utm_campaign（キャンペーン）', utm_term: 'utm_term（キーワード）', utm_content: 'utm_content（広告）',
    flyer: 'flyer（チラシ）',
};

/** Google 広告のクリック情報（② googleAds/clicks.ts の GoogleClick） */
interface GoogleClick {
    clickDate: string;
    campaign: string;
    adGroup: string;
    keyword: string;
    matchType: string;
    device: string;
    network: string;
}

const MATCH_TYPE_LABEL: Record<string, string> = { EXACT: '完全一致', PHRASE: 'フレーズ一致', BROAD: '部分一致' };
const DEVICE_LABEL: Record<string, string> = { MOBILE: 'スマホ', DESKTOP: 'パソコン', TABLET: 'タブレット', CONNECTED_TV: 'テレビ' };
const NETWORK_LABEL: Record<string, string> = {
    SEARCH: '検索', SEARCH_PARTNERS: '検索パートナー', CONTENT: 'ディスプレイ', YOUTUBE: 'YouTube', YOUTUBE_SEARCH: 'YouTube', YOUTUBE_WATCH: 'YouTube', MIXED: 'P-MAX など',
};

/** キーワード（マッチタイプ） */
const keywordText = (g: GoogleClick): string =>
    g.keyword ? `${g.keyword}${MATCH_TYPE_LABEL[g.matchType] ? `（${MATCH_TYPE_LABEL[g.matchType]}）` : ''}` : '';

/** 検索・スマホ などの補足 */
const clickNote = (g: GoogleClick): string =>
    [NETWORK_LABEL[g.network] ?? '', DEVICE_LABEL[g.device] ?? ''].filter((v) => v !== '').join('・');

interface Touch {
    id: number;
    createdAt: string;
    site: string;
    source: string;
    params: Record<string, string>;
    landingUrl: string;
    referrer: string;
    google: GoogleClick | null;
}

interface Result {
    found: boolean;
    landing: Record<string, string>;
    visitorId: string;
    source: string;
    campaign: string;
    matchedBy: 'khg_vid' | 'click_id' | null;
    googleClick: GoogleClick | null;
    touches: Touch[];
    limit: number;
}

interface Props {
    inquiryId: string | null;
    customerName: string;
    onClose: () => void;
}

const TrackingTouches: React.FC<Props> = ({ inquiryId, customerName, onClose }) => {
    const [result, setResult] = useState<Result | null>(null);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (inquiryId === null) return;
        let cancelled = false;
        setResult(null);
        setError('');
        setCopied(false);
        (async () => {
            try {
                const response = await apiClient.post('', { request: 'tracking_touches', inquiry_id: inquiryId });
                if (!cancelled) setResult(response.data as Result);
            } catch (e) {
                console.error('tracking_touches failed:', e);
                if (!cancelled) setError('流入履歴を読み込めませんでした。');
            }
        })();
        return () => { cancelled = true; };
    }, [inquiryId]);

    const copyId = async () => {
        if (!result?.visitorId) return;
        try {
            await navigator.clipboard.writeText(result.visitorId);
            setCopied(true);
        } catch {
            setCopied(false);
        }
    };

    const landingKeys = result ? Object.keys(result.landing) : [];

    return (
        <Modal show={inquiryId !== null} onHide={onClose} size="lg" scrollable>
            <style>{CSS}</style>
            <Modal.Header closeButton>
                <Modal.Title style={{ fontSize: '15px' }}>流入履歴{customerName ? `（${customerName}）` : ''}</Modal.Title>
            </Modal.Header>
            <Modal.Body className="tt_body">
                {error !== '' && <div className="alert alert-danger" style={{ fontSize: '13px' }}>{error}</div>}
                {result === null && error === '' && <div className="tt_empty">読み込み中…</div>}
                {result !== null && (
                    <>
                        <div className="tt_cards">
                            <div className="tt_card">
                                <div className="tt_label">顧客ID</div>
                                {result.visitorId ? (
                                    <div className="tt_id_row">
                                        <code className="tt_id">{result.visitorId}</code>
                                        <button type="button" className="tt_btn" onClick={copyId}>{copied ? 'コピーしました' : 'コピー'}</button>
                                    </div>
                                ) : <div className="tt_none">なし（タグを貼る前の反響、またはタグの無いページからの送信）</div>}
                            </div>
                            <div className="tt_card">
                                <div className="tt_label">流入元</div>
                                <div className="tt_value">{result.source || '—'}</div>
                            </div>
                            <div className="tt_card">
                                <div className="tt_label">キャンペーン（utm_campaign）</div>
                                <div className="tt_value">{result.campaign || '—'}</div>
                            </div>
                        </div>

                        {result.googleClick && (
                            <>
                                <div className="tt_section">Google 広告（反響と一緒に届いたクリック）<span className="tt_how">広告の管理画面から取り込んだ情報</span></div>
                                <dl className="tt_params tt_google">
                                    <dt>キャンペーン</dt><dd>{result.googleClick.campaign || '—'}</dd>
                                    <dt>広告グループ</dt><dd>{result.googleClick.adGroup || '—'}</dd>
                                    <dt>キーワード</dt><dd>{keywordText(result.googleClick) || '—'}</dd>
                                    <dt>クリックした日</dt><dd>{result.googleClick.clickDate}{clickNote(result.googleClick) ? `（${clickNote(result.googleClick)}）` : ''}</dd>
                                </dl>
                            </>
                        )}

                        {landingKeys.length > 0 && (
                            <>
                                <div className="tt_section">反響と一緒に届いた広告の情報</div>
                                <dl className="tt_params">
                                    {landingKeys.map((k) => (
                                        <React.Fragment key={k}>
                                            <dt>{PARAM_LABEL[k] ?? k}</dt><dd>{result.landing[k]}</dd>
                                        </React.Fragment>
                                    ))}
                                </dl>
                            </>
                        )}

                        <div className="tt_section">
                            広告からの着地（新しい順）
                            {result.matchedBy === 'khg_vid' && <span className="tt_how">顧客IDで結びつけました（同じブラウザの着地）</span>}
                            {result.matchedBy === 'click_id' && <span className="tt_how is_warn">顧客IDが無いため、クリックID（gclid など）で結びつけました</span>}
                        </div>
                        {result.touches.length === 0 ? (
                            <div className="tt_empty">
                                {result.matchedBy === null ? '結びつける情報がありません。' : '広告からの着地の記録はありません（自然検索・直接の訪問など）。'}
                            </div>
                        ) : (
                            <div className="tt_table_wrap">
                                <table className="tt_table">
                                    <thead>
                                        <tr><th>日時</th><th>サイト</th><th>流入元</th><th>キャンペーン</th><th>着地したページ</th></tr>
                                    </thead>
                                    <tbody>
                                        {result.touches.map((t) => (
                                            <tr key={t.id}>
                                                <td className="tt_date">{t.createdAt}</td>
                                                <td>{t.site}</td>
                                                <td>{t.source}{t.params.utm_medium ? <div className="tt_sub">{t.params.utm_medium}</div> : null}</td>
                                                <td>
                                                    {t.google?.campaign || t.params.utm_campaign || t.params.gad_campaignid || ''}
                                                    {t.google?.adGroup ? <div className="tt_sub">広告グループ：{t.google.adGroup}</div> : null}
                                                    {t.google && keywordText(t.google) ? <div className="tt_sub">キーワード：{keywordText(t.google)}</div> : null}
                                                </td>
                                                <td className="tt_url">{t.landingUrl}{t.referrer && <div className="tt_sub">参照元：{t.referrer}</div>}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {result.touches.length >= result.limit && <div className="tt_sub">新しい {result.limit} 件だけを出しています。</div>}
                            </div>
                        )}
                    </>
                )}
            </Modal.Body>
        </Modal>
    );
};

/** ⚠️ GoogleReview.tsx と同じ配色（接頭辞 tt_） */
const CSS = `
.tt_body { font-size: 13px; color: #1f2937; }
.tt_cards { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 12px; }
.tt_card { flex: 1 1 180px; border: 1px solid #e5e7eb; border-radius: 10px; padding: 8px 12px; background: #fff; min-width: 0; }
.tt_card:first-child { flex-basis: 100%; }
.tt_label { font-size: 11px; font-weight: 700; color: #6b7280; }
.tt_value { font-size: 15px; font-weight: 700; word-break: break-all; }
.tt_id_row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.tt_id { font-family: ui-monospace, Consolas, monospace; font-size: 13px; color: #1f2937; background: #f3f4f6; border-radius: 6px; padding: 2px 8px; }
.tt_none { font-size: 12px; color: #9ca3af; }
.tt_btn { border: 1px solid #e5e7eb; background: #fff; border-radius: 8px; padding: 3px 10px; font-size: 11px; font-weight: 700; cursor: pointer; color: #374151; }
.tt_btn:hover { background: #f8fafc; }
.tt_section { font-size: 12px; font-weight: 700; margin: 14px 0 6px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.tt_how { font-size: 10px; font-weight: 700; color: #047857; background: #ecfdf5; border-radius: 999px; padding: 1px 8px; }
.tt_how.is_warn { color: #92400e; background: #fffbeb; }
.tt_params { display: grid; grid-template-columns: max-content 1fr; gap: 2px 14px; margin: 0; font-size: 12px; }
.tt_params dt { color: #6b7280; font-weight: 400; }
.tt_params dd { margin: 0; word-break: break-all; font-family: ui-monospace, Consolas, monospace; font-size: 11px; }
.tt_google dd { font-family: inherit; font-size: 12px; }
.tt_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; }
.tt_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.tt_table th { position: sticky; top: 0; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 7px 10px; font-size: 11px; color: #4b5563; white-space: nowrap; }
.tt_table td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
.tt_date { white-space: nowrap; font-variant-numeric: tabular-nums; }
.tt_url { word-break: break-all; }
.tt_sub { font-size: 11px; color: #6b7280; }
.tt_empty { color: #9ca3af; font-size: 12px; padding: 8px 0; }
`;

export default TrackingTouches;
```

### 差分（env.ts・server.ts・docker-compose.prod.yml・docker-compose.yml・version.ts・業務ガイド・定義書 tracking_touches.md）
```diff
warning: in the working copy of 'backend/scripts/guide/articles/order/screen-010.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'backend/scripts/tabledef/tables/tracking_touches.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docker-compose.prod.yml', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docker-compose.yml', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'frontend/src/utils/version.ts', LF will be replaced by CRLF the next time Git touches it
diff --git a/backend-express/src/config/env.ts b/backend-express/src/config/env.ts
index 5158b6c6a..27089db28 100644
--- a/backend-express/src/config/env.ts
+++ b/backend-express/src/config/env.ts
@@ -72,6 +72,24 @@ export const env = {
     .map((pair) => ({ brand: pair.slice(0, pair.indexOf(':')).trim(), id: pair.slice(pair.indexOf(':') + 1).trim() }))
     .filter((a) => a.brand !== '' && /^(act_)?\d+$/.test(a.id)),
 
+  /**
+   * Google 広告のクリック情報（gclid）の取り込み（v2.2.361。features/googleAds/）。
+   * ⚠️ 開発者トークンは 2026-09 に廃止されたので要らない。⚠️ 認証はサービスアカウントの鍵（JSON）。
+   * ⚠️ GOOGLE_ADS_KEY_FILE：鍵の JSON の場所。本番は VPS の ./secrets/google-ads/key.json をこの場所に読み取り専用でつなぐ（docker-compose.prod.yml）。
+   *   ⚠️ 中身は画面・ログに出さない。⚠️ ファイルが無ければ取り込みをしない（起動は止めない）。
+   * ⚠️ GOOGLE_ADS_LOGIN_CUSTOMER_ID：MCC（国分ハウジンググループ）の ID。サービスアカウントは MCC のユーザーに読み取り専用で入れてある。
+   * ⚠️ GOOGLE_ADS_ACCOUNTS：「ブランドキー:広告アカウントID」をカンマでつなぐ（例 kh:532-899-1468,khf:943-531-4784）。
+   *   ⚠️ ブランドキーは tracking_sites.brand と同じ。⚠️ ID のハイフンは有っても無くてもよい（10桁の数字にする）。
+   */
+  googleAdsKeyFile: (process.env.GOOGLE_ADS_KEY_FILE ?? '').trim() || '/run/secrets/google-ads/key.json',
+  googleAdsLoginCustomerId: (process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID ?? '').replace(/-/g, '').trim(),
+  googleAdsAccounts: (process.env.GOOGLE_ADS_ACCOUNTS ?? '')
+    .split(',')
+    .map((pair) => pair.trim())
+    .filter((pair) => pair.includes(':'))
+    .map((pair) => ({ brand: pair.slice(0, pair.indexOf(':')).trim(), id: pair.slice(pair.indexOf(':') + 1).replace(/-/g, '').trim() }))
+    .filter((a) => a.brand !== '' && /^\d{10}$/.test(a.id)),
+
   /**
    * オーナーズハウスの画像の置き場と公開URL（v2.2.285。features/ownersHouse/images.ts）。
    * ⚠️ 置き場は docker-compose の owners-house-img ボリューム（/data/owners_house）。消すと画像が全部消える。
diff --git a/backend-express/src/server.ts b/backend-express/src/server.ts
index 721247784..3d56e816f 100644
--- a/backend-express/src/server.ts
+++ b/backend-express/src/server.ts
@@ -3,6 +3,7 @@ import { env } from './config/env';
 import { closePool, pingDatabase } from './db/pool';
 import { failInterruptedJobs } from './features/aiAnalysis/job';
 import { startMetaAdsScheduler } from './features/metaAds/scheduler';
+import { startGoogleAdsScheduler } from './features/googleAds/scheduler';
 import { startCvMatch } from './features/tracking/cvMatch';
 import { startGeoipScheduler } from './features/tracking/geoip';
 import { startTrackingMaintenance } from './features/tracking/maintenance';
@@ -40,6 +41,8 @@ const bootstrap = async (): Promise<void> => {
 
     // Meta 広告（自社）の成果の自動取り込み（v2.2.203。.env に無ければ何もしない）
     startMetaAdsScheduler();
+    // Google 広告のクリック情報（gclid）の自動取り込み（v2.2.361。鍵のファイルか GOOGLE_ADS_ACCOUNTS が無ければ何もしない）
+    startGoogleAdsScheduler();
     // アクセス解析の表の整理（v2.2.203。消さない顧客ID の追加・閲覧の古い行の削除）
     startTrackingMaintenance();
     // 流入の地域の表（v2.2.338。起動時に読む。本番は1日に1回、30日より古ければ DB-IP から取り直す。⚠️ 例外を外に出さない作り）
diff --git a/backend/scripts/guide/articles/order/screen-010.md b/backend/scripts/guide/articles/order/screen-010.md
index ada6510d2..f45875c23 100644
--- a/backend/scripts/guide/articles/order/screen-010.md
+++ b/backend/scripts/guide/articles/order/screen-010.md
@@ -85,6 +85,9 @@ summary: 届いた反響の確認・割り振り・取込をする画面。
 - **顧客ID**：サイトがお客様ごとに振るIDです。「コピー」で写せます
 - **流入元・キャンペーン**：反響と一緒に届いた広告の情報です
 - **広告からの着地**：同じお客様が広告からサイトに来た記録（新しい順）。問い合わせの前に何回来ていたかが分かります
+- **Google 広告**（2026年12月から）：Google 広告から来たお客様は、Google 広告の管理画面から取り込んだ**キャンペーン・広告グループ・検索したキーワード**・クリックした日（検索かディスプレイか、スマホかパソコンか）が出ます。広告からの着地の表の「キャンペーン」の欄にも、同じ情報が出ます
+
+> 注意：Google 広告の情報が出るのは、いまは PURE GROWTH が運用している広告だけです（Bander の広告は準備中）。また、Google 広告から取り込めるのはクリックから約90日までなので、それより前の反響には出ません。取り込みは6時間ごとなので、届いたばかりの反響は少しあとから出ます。
 
 > 注意：タグを貼る前の反響には札が出ません。タグについては [[アクセス解析]] を見てください。
 
diff --git a/backend/scripts/tabledef/tables/tracking_touches.md b/backend/scripts/tabledef/tables/tracking_touches.md
index 0dcaeb819..782ccbfe6 100644
--- a/backend/scripts/tabledef/tables/tracking_touches.md
+++ b/backend/scripts/tabledef/tables/tracking_touches.md
@@ -8,6 +8,7 @@ source: 改修
 書くのは ② の公開の受け口（tracker.js → POST /api/track/touch。features/tracking/touch.ts）。
 読むのは「反響管理 → アクセス解析」（summary・detail・vendors など）と、反響ごとの流入の一覧（request tracking_touches。list/TrackingTouches.tsx）。
 反響とは inquiry_customer.landing_params の khg_vid（無ければ gclid などのクリックID）で結ぶ。外部キーは無い。
+⚠️ v2.2.361 gclid で google_ad_clicks（Google 広告から取り込んだキャンペーン・広告グループ・キーワード）と結ぶ。
 ⚠️ 整理の処理（maintenance.ts）は、この表は消さない。
 ⚠️ IP は保存しない（ip_hash だけ）。⚠️ v2.2.338 から IP で推定した国・都道府県（geo_country・geo_pref）を残す。
 ⚠️ v2.2.355 チームサマリーの Meta 広告（features/teamSummary/meta.ts）が、サイト・期間ごとに広告ID（utm_content）別の着地を数える。そのための索引 idx_tracking_touches_site_content（site_id, created_at, utm_content）を足した（表の行を読まずに数えられる）。
@@ -17,7 +18,7 @@ source: 改修
 - site_id: tracking_sites.id
 - visitor_id: ブラウザの localStorage の khg_vid（UUID）
 - source: 流入元（フォームと同じ決め方：utm_source → Facebook/Instagram → Google → Yahoo → Flyer）
-- gclid: Google 広告のクリックID
+- gclid: Google 広告のクリックID（v2.2.361 google_ad_clicks.gclid と結ぶ）
 - gbraid: Google 広告のクリックID（iOS アプリ向け）
 - wbraid: Google 広告のクリックID（iOS ウェブ向け）
 - fbclid: Meta（Facebook・Instagram）のクリックID
diff --git a/docker-compose.prod.yml b/docker-compose.prod.yml
index 64ee5a6f9..73a9c80e4 100644
--- a/docker-compose.prod.yml
+++ b/docker-compose.prod.yml
@@ -51,6 +51,9 @@ services:
       - owners-house-img:/data/owners_house
       # ⚠️ v2.2.338: 流入の地域の表（DB-IP の日本の行だけ。② が月に1回作る。消えても次の起動で作り直す）
       - geoip-data:/data/geoip
+      # ⚠️ v2.2.361: Google 広告のサービスアカウントの鍵（VPS の ./secrets/google-ads/key.json。chmod 600）。読み取り専用。
+      #   ⚠️ 鍵が無ければ Google 広告の取り込みをしないだけ（起動は止まらない）。⚠️ フォルダごとつなぐ（ファイルを直接つなぐと、無いときに Docker がフォルダを作ってしまう）
+      - ./secrets/google-ads:/run/secrets/google-ads:ro
     environment:
       - NODE_ENV=production
       - PORT=3001
@@ -198,6 +201,15 @@ services:
       # ⚠️ どちらかが空なら取り込みをしない（起動は止まらない。アクセス解析の Meta の数字が出ないだけ）。
       - META_ACCESS_TOKEN=${META_ACCESS_TOKEN:-}
       - META_AD_ACCOUNTS=${META_AD_ACCOUNTS:-}
+
+      # Google 広告のクリック情報（gclid）の取り込み（v2.2.361。features/googleAds/）。
+      #
+      # ⚠️ 開発者トークンは 2026-09 に廃止されたので要らない。認証は上の volumes の鍵（サービスアカウント）。
+      # ⚠️ GOOGLE_ADS_LOGIN_CUSTOMER_ID：MCC（国分ハウジンググループ）の ID。
+      # ⚠️ GOOGLE_ADS_ACCOUNTS：「ブランドキー:広告アカウントID」をカンマでつなぐ（例 kh:532-899-1468,khf:943-531-4784）。
+      # ⚠️ 値は .env.prod に書く。⚠️ GOOGLE_ADS_ACCOUNTS が空か鍵が無ければ取り込みをしない（起動は止まらない）。
+      - GOOGLE_ADS_LOGIN_CUSTOMER_ID=${GOOGLE_ADS_LOGIN_CUSTOMER_ID:-}
+      - GOOGLE_ADS_ACCOUNTS=${GOOGLE_ADS_ACCOUNTS:-}
     depends_on:
       ssh-tunnel:
         condition: service_started
diff --git a/docker-compose.yml b/docker-compose.yml
index ac77e50ee..2cbccbaeb 100644
--- a/docker-compose.yml
+++ b/docker-compose.yml
@@ -58,6 +58,8 @@ services:
       - /app/node_modules
       # ⚠️ v2.2.285: オーナーズハウスの画像の置き場
       - owners-house-img:/data/owners_house
+      # ⚠️ v2.2.361: Google 広告のサービスアカウントの鍵（リポジトリ直下の secrets/google-ads/key.json。secrets/ は Git に入らない）。無ければ取り込みをしない
+      - ./secrets/google-ads:/run/secrets/google-ads:ro
     environment:
       - NODE_ENV=development
       # ⚠️ v2.2.285: オーナーズハウスの画像の公開URL（ローカル）
@@ -88,6 +90,9 @@ services:
       - TRACKING_EXPORT_KEYS=localtest-tracking-export-key-000001,localtest-tracking-export-key-000002
       # かえるホームの物件を渡す API の合い言葉。⚠️ 開発用のダミー値（32文字以上）。本番の値は ② VPS の .env.prod にのみ書く（v2.2.322）
       - KAERU_PROPERTY_API_KEY=localtest-kaeru-property-api-key-0001
+      # Google 広告の MCC と広告アカウント（v2.2.361。秘密の値ではない。本番は ② VPS の .env.prod）。⚠️ 鍵が無ければ取り込みをしない
+      - GOOGLE_ADS_LOGIN_CUSTOMER_ID=4257187654
+      - GOOGLE_ADS_ACCOUNTS=kh:5328991468,khf:9435314784,nagomi:9685918803,jh:1074877394,djh:5586527462,2l:3625423582,pg:4951845723
     env_file:
       # Meta 広告 API のトークンと対象の ID（v2.2.203。META_ACCESS_TOKEN・META_AD_ACCOUNTS）。
       #
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index ca23bcccd..d344aa3bd 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.360';
+export const newVersion = '2.2.361';
```

### backend/scripts/tabledef/tables/google_ad_clicks.md（新規）
```markdown
---
table: google_ad_clicks
title: Google 広告のクリック情報
business: common
source: 改修
---
Google 広告の1クリック＝1行（v2.2.361）。主キーは gclid。
書くのは ② features/googleAds/importer.ts（Google Ads API の click_view。起動の2分後と6時間ごと。scheduler.ts）。初回は約90日前から、次からは最後の日の2日前から今日までを読み直して上書きする。
読むのは反響ごとの流入の一覧（request tracking_touches。features/tracking/touches.ts → list/TrackingTouches.tsx）。tracking_touches.gclid と結ぶ。
⚠️ 対象は .env の GOOGLE_ADS_ACCOUNTS の広告アカウント（MCC 国分ハウジンググループ経由）。⚠️ 画面に付けるのは PURE GROWTH の広告の着地だけ（googleAds/clicks.ts の GOOGLE_ADS_VENDORS）。
⚠️ Google が返すのは約90日前まで。それより古いクリックは取り込めない（取り込んだ行は消さない）。

## 列
- gclid: Google 広告のクリックID（tracking_touches.gclid と同じ値）
- brand: ブランドキー（GOOGLE_ADS_ACCOUNTS の左側。tracking_sites.brand と同じ）
- customer_id: 広告アカウントID（ハイフン無しの10桁）
- click_date: クリックした日（広告アカウントの時間帯）
- campaign_id: キャンペーンID
- campaign_name: キャンペーン名
- ad_group_id: 広告グループID（P-MAX などでは空）
- ad_group_name: 広告グループ名（広告グループの一覧から引く。P-MAX などでは空）
- keyword: 入札したキーワード（検索広告のときだけ。お客様が打ち込んだ語そのものではない）
- match_type: キーワードのマッチタイプ（EXACT 完全一致・PHRASE フレーズ一致・BROAD 部分一致）
- device: 端末（MOBILE・DESKTOP・TABLET など）
- network: 配信先（SEARCH 検索・CONTENT ディスプレイ・YOUTUBE・MIXED（P-MAX など）など）
- click_type: クリックの種類（URL_CLICKS など）
- slot: 広告の位置（SEARCH_TOP・SEARCH_OTHER など）
- page_number: 検索結果のページ番号（検索のときだけ）
- imported_at: 最後に取り込んだ日時
```

### backend/scripts/sql/2026-12-08_update_log_2.2.361.sql
```sql
-- =====================================================================
-- v2.2.361 Google 広告のクリック情報（gclid）の取り込み ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.361', '2026-12-08', 'Google 広告から来たお客様の、キャンペーン・広告グループ・検索キーワードが分かるようになりました（反響ごとの流入の一覧に表示します）。');

-- ---------------------------------------------------------------
-- Google 広告のクリック情報（v2.2.361）。② features/googleAds/importer.ts が click_view を取り込む（6時間ごと）
-- ⚠️ 何度流しても安全（IF NOT EXISTS）。⚠️ tracking_touches.gclid と gclid で結ぶ
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS google_ad_clicks (
    gclid          VARCHAR(255)  NOT NULL COMMENT 'Google 広告のクリックID',
    brand          VARCHAR(20)   NOT NULL DEFAULT '' COMMENT 'ブランドキー（GOOGLE_ADS_ACCOUNTS の左側。tracking_sites.brand と同じ）',
    customer_id    VARCHAR(10)   NOT NULL DEFAULT '' COMMENT '広告アカウントID（ハイフン無し）',
    click_date     DATE          NOT NULL COMMENT 'クリックした日（広告アカウントの時間帯）',
    campaign_id    VARCHAR(20)   NOT NULL DEFAULT '',
    campaign_name  VARCHAR(255)  NOT NULL DEFAULT '',
    ad_group_id    VARCHAR(20)   NOT NULL DEFAULT '',
    ad_group_name  VARCHAR(255)  NOT NULL DEFAULT '',
    keyword        VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '入札したキーワード（検索広告のときだけ）',
    match_type     VARCHAR(20)   NOT NULL DEFAULT '' COMMENT 'EXACT・PHRASE・BROAD',
    device         VARCHAR(20)   NOT NULL DEFAULT '' COMMENT 'MOBILE・DESKTOP・TABLET など',
    network        VARCHAR(30)   NOT NULL DEFAULT '' COMMENT 'SEARCH・CONTENT・YOUTUBE・MIXED など',
    click_type     VARCHAR(40)   NOT NULL DEFAULT '',
    slot           VARCHAR(30)   NOT NULL DEFAULT '' COMMENT 'SEARCH_TOP・SEARCH_OTHER など',
    page_number    INT           DEFAULT NULL COMMENT '検索結果のページ番号',
    imported_at    DATETIME      NOT NULL,
    PRIMARY KEY (gclid),
    KEY idx_google_ad_clicks_customer_date (customer_id, click_date),
    KEY idx_google_ad_clicks_brand_date (brand, click_date),
    KEY idx_google_ad_clicks_campaign (campaign_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Google 広告のクリック情報（v2.2.361。click_view を gclid ごとに）';

-- ---------------------------------------------------------------
-- 業務ガイドの記事（1本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- ---------------------------------------------------------------
-- 業務ガイドの記事（1本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- order/screen-010.md：反響一覧
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '反響一覧';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('反響一覧', 'order', '画面の使い方', '届いた反響の確認・割り振り・取込をする画面。', '左のメニュー「反響一覧」。届いた反響を確認して、顧客DBに取り込む画面です。

[[画面:反響一覧]]

画面の上の絞り込みとボタン（新規登録・再読み込み・一括同期）は、灰色の枠の中にまとまっています（2026年12月から。顧客DB と同じ見た目）。

## 絞り込み
- 期間（はじめは前月〜今月）
- 店舗・課・媒体
- 取込状況（取込済み／未取込）
- 氏名・住所

## 上の集計
- **反響合計**（括弧内は未同期）
- **反響目標**：営業の人数 × 8（1か月）
- **来場合計**：初回面談の月で数える
- **来場目標**：営業の人数 × 4

## 列の見方
- **詳細**：反響の中身（反響内容）と事前アンケートの回答を見られます（下の「詳細の見方」）
- **重複**：メールアドレスか携帯番号が同じ反響が、ほかにあると札が出ます（下の「重複の札」）
- **顧客タグ**：重複／ギフト券進呈済み／業者／ブラックリスト（ブラックリストは理由を入れて登録。下の「ブラックリストに登録する」）
- **流入**（反響媒体の下の青い札）：ホームページの反響で、広告などから来た情報があるときに出ます。札には流入元（Google など）が出ます。押すと、顧客IDと、その人がいつ・どの広告からサイトに来たかが見られます
  - 灰色の「流入：ID」は、広告の情報が無く顧客IDだけがあるもの（自然検索・直接の訪問など）です

## 反響媒体と認知媒体（2026年12月から）
ホームページの反響は、「どこから来て問い合わせたか」と「どこで当社を知ったか」を分けて記録します。
- **反響媒体**：最後にどこから来て問い合わせたか（ラストクリック）。Google広告・Yahoo!広告・Meta広告・TikTok広告・LINE広告・Instagram・自然検索・AI検索・チラシ・QR・直接 などが入ります。リスティング広告も、これまでの「インターネット検索」ではなく「Google広告」「Yahoo!広告」に分かれます
- **認知媒体**：お客様がフォームの「当社を知ったきっかけ」で選んだもの（いくつでも）
- ポータルサイトの反響（SUUMO・HOME''S など）は、これまでどおり反響媒体にポータルの名前が入ります
- 顧客DBに取り込むと、お客様の「認知媒体」に入ります。ポータルの反響はポータルの名前（例 SUUMO の反響なら SUUMO）、ホームページの反響はお客様が選んだものです
- 2026年11月までの反響や、「当社を知ったきっかけ」を出していないフォームの反響は、これまでどおり反響媒体に「ご予約のきっかけ」で選んだものが入っています

> 注意：反響媒体は、お客様が当社のサイトを見た記録から決めます。サイトを見た記録が無いとき（広告の情報も無いとき）は「ホームページ反響」と入ります。

## 詳細の見方
いちばん左から2番目の「詳細」の列（2026年11月30日までは「事前アンケート」）のボタンを押すと、その反響の中身が開きます。
- **ポータルサイトからの反響**（SUUMO・HOME''S・タウンライフ・ALLGRIT・カゴスマ・持ち家計画・マイホームズ・土地新着ネット・ハウジングバザールなど）：ポータルサイトから届いた項目が「反響内容」として出ます
- **ホームページからの反響**で、事前アンケートの回答がある人：上に「事前アンケート」、その下に「反響内容」（フォームに入力された内容）が出ます
- 事前アンケートの回答が無い人：「反響内容」だけが出ます
- **ALLGRIT からの反響**で、ALLGRIT の「ご来店前の事前アンケート」に答えた人：上に「事前アンケート」（いちばん上は受信日）、その下に「反響内容」が出ます
- ボタンの絵は、事前アンケートがあるときは書類の形、反響内容だけのときは虫眼鏡です
- 見せる中身が何も無い反響は「-」です
- 中身が空の項目は出ません

> 注意：ポータルサイトの反響内容は、反響一覧を開いたときに、ポータルサイトから取り込んだ元の情報から作ります。届いたばかりの反響に出ていないときは「再読み込み」を押してください。

> 注意：ALLGRIT の事前アンケートは、ALLGRIT から届く通知メールを5分おきに読み取って足します。アンケートが反響より先に届いたときは、反響が反響一覧に入ったあと（30分ほど）に出ます。1日たっても反響が入らないときは、そのアンケートは出ません。この仕組みを始めた日（2026年11月30日の版）の前日より前に届いたアンケートは出ません。アンケートに2回答えた人は、受信日ごとに両方出ます。

> 注意：ホームページのフォームの反響内容は、キャンペーン名・来場希望場所・お名前・連絡先・住所・ご予約のきっかけ・ご質問などを、社内に届く通知メールと同じ並びでまとめたものです。2026年11月30日より前に届いた反響は、反響一覧に残っている項目からまとめ直してあります（年齢は残っていないので出ません）。

## 事前アンケートの迷惑送信（2026年12月から）
ロボットとみられる事前アンケートの送信で、通知メールが大量に届くことがありました。2026年12月から、次の送信は受け付けません（反響一覧にも出ず、通知メールも届きません）。
- アンケートのページを開かずに送られたもの
- ページを開いてから20秒もたたずに送られたもの（お客様には「送信が早すぎます」と出ます）
- 正しくないメールアドレス・使い捨てのメールアドレス（お客様には理由が出ます）
- 記入欄に URL や HTML が入っているもの
- 同じメールアドレスから10分以内にもう一度送られたもの（1件だけ受け付けます）・同じ日に4件目以降

> 注意：お客様がページを開いてから24時間以上たって送ろうとしたときは、「ページを開き直してください」と出ます。

## 重複の札
「重複」の列に赤い札（例「重複 3」）が出ている反響は、**メールアドレスか携帯番号が同じ反響**が、ほかにもあるものです。注文・建売・中古の反響をまとめて見比べます。
- 数字は、同じお客様と思われる、ほかの反響の数です
- 札を押すと小さな画面が開き、相手の反響の事業（注文・建売・中古）・店舗・反響日・媒体・お名前・一致したもの（メール／携帯）・取込済みかどうかが見られます
- 相手が同じ事業の反響で、顧客DBに取り込み済みなら、「取込」の列に青いボタンが出ます。押すと、そのお客様の顧客情報が開きます（2026年12月から）。ほかの事業の反響は「取込済み」と出るだけで、開けません
- 選んだ期間に関係なく、これまでに届いたすべての反響と見比べます
- メールアドレスは、大文字・小文字や空白の違いを無視して見比べます
- 携帯番号は、070・080・090・050 で始まる11桁だけを見比べます（固定電話や、桁の足りない番号は見ません）
- お名前は見ていません。ご家族で同じメールアドレスを使っている場合なども「重複」になります
- 社員がテストに使った会社のメールアドレス（と、同じ反響の携帯番号）は、重複として数えません
- 個人情報削除をした反響は、重複から外れます

> 注意：新しく届いた反響や、直した連絡先は、一覧を開き直すか「再読み込み」を押すと札に反映されます。

> 要確認：札が出ていても、同じお客様とは限りません。取り込む前に、お名前や住所も確かめてください。

## 流入履歴の見方
- **顧客ID**：サイトがお客様ごとに振るIDです。「コピー」で写せます
- **流入元・キャンペーン**：反響と一緒に届いた広告の情報です
- **広告からの着地**：同じお客様が広告からサイトに来た記録（新しい順）。問い合わせの前に何回来ていたかが分かります
- **Google 広告**（2026年12月から）：Google 広告から来たお客様は、Google 広告の管理画面から取り込んだ**キャンペーン・広告グループ・検索したキーワード**・クリックした日（検索かディスプレイか、スマホかパソコンか）が出ます。広告からの着地の表の「キャンペーン」の欄にも、同じ情報が出ます

> 注意：Google 広告の情報が出るのは、いまは PURE GROWTH が運用している広告だけです（Bander の広告は準備中）。また、Google 広告から取り込めるのはクリックから約90日までなので、それより前の反響には出ません。取り込みは6時間ごとなので、届いたばかりの反響は少しあとから出ます。

> 注意：タグを貼る前の反響には札が出ません。タグについては [[アクセス解析]] を見てください。

> 注意：ひらがなのフリガナは、取込のときにカタカナへ自動で直ります。

## 期間を変えたとき
開始月・終了月を変えると、その期間の反響だけを読み込み直します。全部の期間を一度に読まないので、画面の表示が速くなります。
- 店舗・課・媒体・取込状況・氏名・住所などの絞り込みは、そのまま残ります
- 上の集計も、選んだ期間の分で数えます（数え方は今までと同じです）
- 読み込みが終わるまで、少しのあいだ前の期間の表示が残ることがあります
- 「重複」の札は、選んだ期間に関係なく、これまでに届いたすべての反響（注文・建売・中古）と見比べます

## 期間は画面のアドレスに残ります
開始月・終了月を選ぶと、ブラウザの上に出ているアドレス（URL）の末尾に、選んだ期間が付きます。
- 再読み込み（F5）をしても、同じ期間のまま開きます
- ブラウザの「戻る」を押すと、ひとつ前に選んでいた期間に戻ります
- アドレスをコピーして送ると、相手も同じ期間で反響一覧を開けます（開くのは、相手がいま選んでいる事業の反響一覧です）
- 左のメニューから「反響一覧」を押し直すと、はじめの期間（前月〜今月）に戻ります

> 注意：店舗・媒体・氏名などの絞り込みはアドレスに残りません。再読み込みすると、期間のほかははじめの状態に戻ります。

## ALLGRIT の反響を取り込むと
ALLGRIT（LINE）から届いた反響は、ALLGRIT に登録されている項目がすべて一緒に届きます。取り込むと、顧客DBに次のように入ります。
- **備考**：ALLGRIT の項目が「お名前：○○ ○○」「性別：男性」「年齢：30」のように、1行に1項目ずつ入ります（中身が空の項目は入りません）。事前アンケートの回答がある人は、その下に続きます
- **性別・生年月日・予算・電話可能な時間帯・動機・希望エリア（都道府県・第1〜第3希望）**：顧客DBの同じ項目に入ります
- 顧客DBにすでに入っている項目は、書き換えません（空の項目だけに入ります）
- 性別が「無回答」「その他」のときは、性別の欄には入れず、備考だけに残ります
- 土地探しの状況・タグ・流入元・来場希望場所などは、備考だけに入ります

> 注意：媒体の「公式LINE」は、画面ではすべて「ALLGRIT」と出ます（媒体の絞り込みの選択肢も同じです）。

> 注意：ALLGRIT の「来場希望場所」が入っている反響は、その店舗が反響一覧の店舗になります（例：来場希望場所が「熊本店」なら「KH熊本店」）。取り込むと、その店舗が顧客DBの担当店舗になります。来場希望場所が空のときや、店舗の一覧に無い名前のときは、今までどおり建築予定地などから店舗を決めます。2026年11月30日より前に届いて未取込の反響も、来場希望場所に合わせて直してあります（取込済みの反響は変えていません）。

> 注意：フリガナは ALLGRIT に入っているものを使います。姓と名のあいだに空白が無いときは、姓のフリガナにまとめて入ります。

> 注意：2026年11月30日より前に届いた ALLGRIT の反響も、次に ALLGRIT からの自動の取り込みが動いたときに、備考などが入ります。

## 再読み込み
上の「🔄 再読み込み」を押すと、絞り込み（期間・店舗・氏名など）はそのままで、新しく届いた反響を読み直します。

## ブラックリストに登録する
顧客タグの「ブラックリスト」を押すと、小さな画面が開きます。**理由**を入れて「登録」を押すと登録されます。
- 理由が空のままでは登録できません
- 理由は、左のメニュー「顧客管理」の「ブラックリスト設定」の**備考**に日付つきで残ります。同じ人をもう一度登録したときは、前の理由の下に書き足されます
- 外すとき（もう一度押す）は、理由の画面は出ません

## 個人情報削除
いちばん右の「個人情報削除」を押すと、その反響の**氏名・ふりがな・電話番号・メールアドレス・住所（郵便番号を含む）**を「********」に置き換え、**取込済み**にします。

> 注意：元に戻せません。押すと確認が出るので、お客様の名前を確かめてから「OK」を押してください。

> 要確認：個人情報を消してよいか（お客様からの削除の依頼など）は、社内のルールに従ってください。

## 関係する記事
- [[反響が来たら]]
', 10, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);

-- ---------------------------------------------------------------
-- テーブル定義書（google_ad_clicks 新規・tracking_touches）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成
-- ---------------------------------------------------------------
-- ---------------------------------------------------------------
-- テーブル定義書（2 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.361）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- google_ad_clicks：Google 広告のクリック情報
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('google_ad_clicks', 'Google 広告のクリック情報', 'common', 'Google 広告の1クリック＝1行（v2.2.361）。主キーは gclid。
書くのは ② features/googleAds/importer.ts（Google Ads API の click_view。起動の2分後と6時間ごと。scheduler.ts）。初回は約90日前から、次からは最後の日の2日前から今日までを読み直して上書きする。
読むのは反響ごとの流入の一覧（request tracking_touches。features/tracking/touches.ts → list/TrackingTouches.tsx）。tracking_touches.gclid と結ぶ。
⚠️ 対象は .env の GOOGLE_ADS_ACCOUNTS の広告アカウント（MCC 国分ハウジンググループ経由）。⚠️ 画面に付けるのは PURE GROWTH の広告の着地だけ（googleAds/clicks.ts の GOOGLE_ADS_VENDORS）。
⚠️ Google が返すのは約90日前まで。それより古いクリックは取り込めない（取り込んだ行は消さない）。', '改修', '2.2.361', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'google_ad_clicks' AND column_name NOT IN ('gclid', 'brand', 'customer_id', 'click_date', 'campaign_id', 'campaign_name', 'ad_group_id', 'ad_group_name', 'keyword', 'match_type', 'device', 'network', 'click_type', 'slot', 'page_number', 'imported_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('google_ad_clicks', 'gclid', 'Google 広告のクリックID（tracking_touches.gclid と同じ値）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'brand', 'ブランドキー（GOOGLE_ADS_ACCOUNTS の左側。tracking_sites.brand と同じ）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'customer_id', '広告アカウントID（ハイフン無しの10桁）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'click_date', 'クリックした日（広告アカウントの時間帯）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'campaign_id', 'キャンペーンID', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'campaign_name', 'キャンペーン名', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'ad_group_id', '広告グループID（P-MAX などでは空）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'ad_group_name', '広告グループ名（広告グループの一覧から引く。P-MAX などでは空）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'keyword', '入札したキーワード（検索広告のときだけ。お客様が打ち込んだ語そのものではない）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'match_type', 'キーワードのマッチタイプ（EXACT 完全一致・PHRASE フレーズ一致・BROAD 部分一致）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'device', '端末（MOBILE・DESKTOP・TABLET など）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'network', '配信先（SEARCH 検索・CONTENT ディスプレイ・YOUTUBE・MIXED（P-MAX など）など）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'click_type', 'クリックの種類（URL_CLICKS など）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'slot', '広告の位置（SEARCH_TOP・SEARCH_OTHER など）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'page_number', '検索結果のページ番号（検索のときだけ）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'imported_at', '最後に取り込んだ日時', '改修', '2.2.361', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- tracking_touches：アクセス解析の着地（広告流入）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('tracking_touches', 'アクセス解析の着地（広告流入）', 'common', '広告などのパラメータ付きでサイトに着地した1回＝1行（v2.2.199）。数十万行ある。
書くのは ② の公開の受け口（tracker.js → POST /api/track/touch。features/tracking/touch.ts）。
読むのは「反響管理 → アクセス解析」（summary・detail・vendors など）と、反響ごとの流入の一覧（request tracking_touches。list/TrackingTouches.tsx）。
反響とは inquiry_customer.landing_params の khg_vid（無ければ gclid などのクリックID）で結ぶ。外部キーは無い。
⚠️ v2.2.361 gclid で google_ad_clicks（Google 広告から取り込んだキャンペーン・広告グループ・キーワード）と結ぶ。
⚠️ 整理の処理（maintenance.ts）は、この表は消さない。
⚠️ IP は保存しない（ip_hash だけ）。⚠️ v2.2.338 から IP で推定した国・都道府県（geo_country・geo_pref）を残す。
⚠️ v2.2.355 チームサマリーの Meta 広告（features/teamSummary/meta.ts）が、サイト・期間ごとに広告ID（utm_content）別の着地を数える。そのための索引 idx_tracking_touches_site_content（site_id, created_at, utm_content）を足した（表の行を読まずに数えられる）。', '改修', '2.2.361', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'tracking_touches' AND column_name NOT IN ('id', 'site_id', 'visitor_id', 'source', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'yclid', 'gad_source', 'gad_campaignid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'flyer', 'landing_url', 'referrer', 'user_agent', 'ip_hash', 'created_at', 'geo_country', 'geo_pref');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('tracking_touches', 'id', '連番', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'site_id', 'tracking_sites.id', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'visitor_id', 'ブラウザの localStorage の khg_vid（UUID）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'source', '流入元（フォームと同じ決め方：utm_source → Facebook/Instagram → Google → Yahoo → Flyer）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'gclid', 'Google 広告のクリックID（v2.2.361 google_ad_clicks.gclid と結ぶ）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'gbraid', 'Google 広告のクリックID（iOS アプリ向け）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'wbraid', 'Google 広告のクリックID（iOS ウェブ向け）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'fbclid', 'Meta（Facebook・Instagram）のクリックID', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'yclid', 'Yahoo! 広告のクリックID', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'gad_source', 'Google 広告が付けるパラメータ gad_source', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'gad_campaignid', 'Google 広告のキャンペーンID（gad_campaignid）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'utm_source', 'utm_source', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'utm_medium', 'utm_medium', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'utm_campaign', 'utm_campaign', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'utm_term', 'utm_term', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'utm_content', 'utm_content。⚠️ Meta 広告では広告ID（meta_ad_items.ad_id）が入る', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'flyer', 'チラシの識別（URL パラメータ flyer）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'landing_url', '着地したページ（? 以降を除く）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'referrer', '参照元', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'user_agent', 'ブラウザの User-Agent', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'ip_hash', 'IP は保存しない。SHA-256（ソルト付き）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'created_at', '着地した日時', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'geo_country', '国（v2.2.338）。IP から推定し、日本なら JP。海外・分からないときと、v2.2.338 より前の行は NULL。⚠️ IP は保存しない（② の features/tracking/geoip.ts が引くだけ）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'geo_pref', '都道府県（v2.2.338。例 鹿児島県）。日本で都道府県まで分かったときだけ。出どころは DB-IP の IP to City Lite（② が月に1回取り直す）。⚠️ スマホの回線は携帯会社の拠点の県になることがある。⚠️ 画面に出すときは「IP Geolocation by DB-IP」の表記が要る', '改修', '2.2.361', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
```
