# デプロイ手順 v2.2.377 kh-house.jp のエリア別LP（鹿児島・宮崎・熊本・大分）

kh-house.jp に県ごとの広告用ページ（LP）を作った。県で変わるのは **ファーストビューの実績（契約数）** と **来場予約で選べる店舗** だけで、ほかは4県で共通。契約数は Dashboard（②）の新しい request `area_lp_stats`（認証なし）から読む。

- 鹿児島・宮崎：「鹿児島県内契約数 ●●棟 ※2025年12月～2026年12月」（1年前の月〜当月）
- 熊本：「熊本県に出店して1年11ヶ月で ●●棟契約」（2025年1月〜当月）
- 大分：「大分県に出店して2年11ヶ月で ●●棟契約」（起点はマーケット情報の自社の着工で、大分県のいちばん古い着工月。ローカルでは 2024年1月）
- 全県共通：「鹿児島・宮崎 着工棟数No.1 ※住宅産業研究所調べ」・No.1 のバッジ画像（kh-house.jp の `imgHeroLogo.png`）
- 中身：上のアンカー（豊富なラインナップ／国分ハウジングの性能／資料請求／来場予約する）・ラインナップ（平屋 → 2階建て → Fit）・性能（cost・damper）・オーナー様の声（kh-house.jp の施工実例・お客様インタビュー全90件を REST API から読む）・資料請求（/contact/ へ）・来場予約（いただいたフォーム。店舗をエリアで絞る）

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | update_log・業務ガイド「エリア別LP（kh-house.jp）」・テーブル定義書 contract_customer（読む先に LP を追記） | ① DB（SQL） |
| 2 | 新しい request `area_lp_stats`（`features/areaLp/stats.ts`・`registry.ts`） | ② VPS |
| 3 | 許可リストに `area_lp_stats` | ① PHP `express_proxy.php`（2つ）・`db.php` |
| 4 | 版の表示（`version.ts`）だけ | ① 画面 |
| 5 | LP 本体（`lp/area/` をビルドした `lp/area/dist/area/`） | kh-house.jp `/area/` |
| 6 | キャンペーン「20260000【KH共通】エリアターゲティングLP」の通知先・サンクスメール | Dashboard のキャンペーン設定（利用者） |

## 順序
```
1. GitHub で v2.2.377 を production へマージ（PR）
2. ① SQL：2026-12-11_update_log_2.2.377.sql   ← 1回だけ
3. ② VPS：コードを取る → express-api を作り直す
4. ① PHP：express_proxy.php・db.php を上げる
5. ① 画面：ビルドして上げる
6. Dashboard：キャンペーン設定に 20260000_khkyotsu_area_targeting（ブランド kh）を登録する（通知先・サンクスメール）
7. kh-house.jp：LP をビルドして /area/ にアップロードする
```
- LP は ② へ直接送る（`https://api.khg-marketing.info/api/gateway`）。② を上げる前に LP を置くと、実績の行が出ないだけ（ページは表示される）。

### 手順2　【① SQL】
```bash
mysql < 2026-12-11_update_log_2.2.377.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SELECT title FROM guide_article WHERE title = 'エリア別LP（kh-house.jp）';   -- 1行
```
- 表の変更は無い（定義書の説明だけ）。

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
dcp build express-api
dcp up -d express-api
```
- 新しい環境変数は無い。
- 確かめる（VPS の中で）：
```bash
curl -s -X POST https://api.khg-marketing.info/api/gateway -H "Content-Type: application/json" -d '{"request":"area_lp_stats","area":"kagoshima"}'
```
  `{"status":"ok","area":"kagoshima","pref":"鹿児島県","mode":"year","count":…}` が返る。
- ⚠️ kh-house.jp から読めるか（CORS）：
```bash
curl -s -i -X OPTIONS https://api.khg-marketing.info/api/gateway -H "Origin: https://kh-house.jp" -H "Access-Control-Request-Method: POST" | grep -i access-control-allow-origin
```
  `access-control-allow-origin: https://kh-house.jp` が出る（kh-house.jp の今のフォームと同じ。出なければ `.env.prod` の `CORS_ORIGINS` に `https://kh-house.jp` を足して `dcp up -d express-api`）。

### 手順4　【① PHP】
`backend/src/core/express_proxy.php` と `backend/src/core/db.php` を ① の `/dashboard/api/core/` に上げる。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
build の中身を ① の `/dashboard/` に上げる（いつもどおり）。

### 手順6　【Dashboard】キャンペーンの登録
- キャンペーン設定で、ブランド **kh**・キャンペーンID `20260000_khkyotsu_area_targeting`・キャンペーン名「20260000【KH共通】エリアターゲティングLP」を登録し、通知先とサンクスメールを決める。
- ⚠️ LP の HTML には宛先を書かない（誰でもソースを読める）。

### 手順7　【kh-house.jp】LP のアップロード
```bash
node lp/area/build.mjs
```
`lp/area/dist/area/` の中身を kh-house.jp の `/area/` に置く（いまは `/area/` は 404 で、使われていない）。

| ローカル | 配置先 |
|---|---|
| `lp/area/dist/area/assets/`（area.css・area.js） | `/area/assets/` |
| `lp/area/dist/area/kagoshima/index.html` | `/area/kagoshima/index.html` |
| `lp/area/dist/area/miyazaki/index.html` | `/area/miyazaki/index.html` |
| `lp/area/dist/area/kumamoto/index.html` | `/area/kumamoto/index.html` |
| `lp/area/dist/area/oita/index.html` | `/area/oita/index.html` |

- 画像は kh-house.jp に今ある画像をそのまま使う（アップロードする画像は無い）。
- `dist/` はコミットしない（`lp/area/.gitignore`）。直したら毎回ビルドしてから上げる（CSS・JS の `?v=` が新しくなり、古い CSS・JS が残らない）。

## 終わったら（動作確認）
1. 【②】手順3の `curl` で `status: ok`。
2. 【①】`https://khg-marketing.info/dashboard/api/gateway/?request=area_lp_stats&area=oita` を開いて `status: ok`（認証なしの request なので 401 ではなく値が返る。404 なら許可リストの漏れ）。
3. 【kh-house.jp】`https://kh-house.jp/area/kagoshima/` を PC とスマホで開く：
   - ファーストビューに「鹿児島県内契約数 ●●棟」（数が増えていく動き）と期間
   - 来場希望場所が鹿児島の7店舗だけ（宮崎は3・熊本は2・大分は大分店だけで選ばれた状態）
   - 「オーナー様の声」に4件 →「もっと見る」で枠の中をスクロールして続きが出る → 写真を押すと記事のモーダル →「お近くの店舗に相談する」でフォームへ
4. 自分のメールアドレスで来場予約を1件送る → https://kh-house.jp/event_ok/ に移る → 通知・サンクスメールが届き、反響に URL `/area/kagoshima/` が残る。確かめたら、その反響は消す（テスト）。

## 確かめたこと（ローカル）
- ① を通した API（`bk/api377.cjs`）15項目 OK：4エリアの件数と期間が SQL と一致（鹿児島 128・宮崎 57・熊本 77・大分 58。ローカルの契約者一覧は 2026年8月まで）／返すのは件数と期間だけ（9つの鍵）／熊本の長さ 1年11ヶ月／知らないエリア・空・おかしな値は 400／② へ直接（トークンなし・LP と同じ経路）／1時間は同じ結果／大文字・空白は直して受ける。
- LP（Playwright。`bk/ui377.cjs`。ビルドした `dist` を 3110 で配る）37項目 OK：
  - 4エリア：実績の文と数が SQL と一致・期間の注記・来場希望場所の店舗数（7・3・2・1、大分は選ばれた状態）・タイトルに県名・アンカー4つ
  - オーナー様の声：声の欄に近づくまで読まない／はじめ4件（1回）・サムネは 768px 幅の小さい写真／「もっと見る」で高さ 702px の枠の中をスクロール（ボタンは消える・ページの高さは枠の分しか伸びない）／枠の中のスクロールで8件ずつ全90件（12回）／飛ばしたサムネは読まない（84/90）
  - モーダル：記事の写真をすべて出す（20/20）・決まったタグだけ（script・a・on 属性・style なし）・「お近くの店舗に相談する」で閉じてフォームへ（店舗の欄にフォーカス）
  - フォーム：きっかけ未選択で止まる／送信の中身（キャンペーンID・ブランド kh・roll entry・店舗・きっかけの配列・URL）／サンクスページへ
  - スマホ（390px）：横にはみ出さない・下の「来場予約する」はファーストビューを過ぎると出てフォームで隠れる／ページのエラーなし
  - ⚠️ テストは本番に送っていない：api.khg-marketing.info はローカルの ② へ回し、来場予約の送信は受け取って中身だけ確かめた。kh-house.jp の記事（REST）は1回だけ取った写し（`bk/lp377/gall_full.json`）で返した。GTM は止めた。写真は kh-house.jp から読んだ。
- 型チェック（②・画面）・PHP の文法（express_proxy.php・db.php）・定義書の原稿と実物の照合（contract_customer に問題なし）・業務ガイドと定義書の SQL をローカルに流した。

## 決めたこと
- **契約数は契約者一覧（contract_customer。受注完工のスプレッドシートの取り込み）で数える。** 計画では顧客DB（master_data）の担当店舗の県と書いたが、マーケット情報（大分の起点）と同じ表にそろえ、県は**建築地の県**にした。数えるのは注文・解約でない・事業所が国分ハウジング（`KH〜`。KH本社を含む）。
  - 起点（大分）だけはマーケット情報に合わせてグループ全体で見る。
  - ⚠️ スプレッドシートの取り込みが止まると LP の数も止まる。
- 期間は DRAFT のとおり「1年前の月〜当月」（13か月ぶん。例 2025年12月〜2026年12月）。
- 「Y年Mヶ月」は起点の月から当月までの月数（2025年1月 → 2026年12月 は 1年11ヶ月。0ヶ月は書かない）。
- エリアで分けるのは実績と店舗だけ（利用者の指示）。ファーストビューの写真も4県で同じ。タイトル・説明文だけ県名を入れた（検索・広告の表示用）。
- オーナー様の声は kh-house.jp の WordPress の REST API（`/wp-json/wp/v2/gallery`。施工実例・お客様インタビュー・works を含む全90件。一覧ページの「90件の施工実例があります」と同じ数）から読む。LP を kh-house.jp に置くので同じドメインで読める。記事を足すと自動で出る。サムネは記事の最初の写真の 768px 幅（無ければ元の写真）。
- 記事の HTML はそのまま差し込まず、決まったタグ（div・p・dl・dt・dd・ul・li・strong・img など）と kh-house.jp の画像だけを写す。
- LP の原稿はリポジトリ（`lp/area/`）で管理する（festa の LP はリポジトリの外にあり、レビューできなかった）。
- 実績は 1 時間ごとに数え直す（② のメモリ。LP は誰でも何度でも開くため）。流量制限は付けない（読むだけで、数えるのは1時間に1回のため。event_form_public と同じ扱い）。

## 次の版でやること
- 本番で開いたあと、大分の起点（いちばん古い着工月）が意図どおりかを確かめる（ローカルは 2024年1月）。
- 実績の数が少なく見える県があれば、数える範囲（KH だけ／グループ全体）を相談する。

## 学ぶべき知識（この版の作業から）
### Docker
- `docker compose up -d` はコンテナが止まっていても作り直さずに起動だけする（今回、セッションの始めにコンテナが止まっていた）。
- `docker restart dashboard-express-api-1` のあと数秒は ② が応答しない（socket hang up）。テストは起動を待ってから流す。
- ② のコードの変更は tsx の再起動で入る。本番は `dcp build` → `dcp up -d` で新しいイメージに入れ替える。

### Linux
- `curl -s -i -X OPTIONS … -H "Origin: …" -H "Access-Control-Request-Method: POST"` で、ブラウザが送る CORS の事前確認を手で再現できる。
- `curl -w "%{http_code}"` で中身を出さずにステータスだけ見られる（`/area/` が空いているかの確認に使った）。
- 静的なページはフォルダの `index.html` を置けば `/area/kagoshima/` で開く（サーバーの書き換え設定が要らない）。

### Express
- ② のゲートウェイは POST だけを受ける。① の GET（`db.php` の許可リスト）は ① が POST に直して ② へ送る。社外のページは ② へ直接 POST する。
- 認証なしの request は返すものを最小にする（今回は件数と期間だけ）。値は決まった一覧（`LP_AREAS`）で受け、それ以外は 400。
- 何度も呼ばれる公開の集計は、プロセスの中の Map に時刻と一緒に置いて使い回す（1時間）。② を作り直すと消えるが、次の1回で数え直すだけ。

### SQL
- 日付の期間は `contractDate >= '開始月-01' AND contractDate < '翌月-01'` で書く（月末の日を考えなくてよく、日付の列の索引も使える）。
- `DATE_FORMAT(MIN(constructionDate), '%Y-%m')` で「いちばん古い月」を1行で出せる。
- 同じ数え方を画面（マーケット情報）と LP で使うときは、同じ表・同じ条件（注文・解約でない）にそろえる。

### React
- （今回は React の画面ではないが）LP は素の JS で書いた。React の `useEffect` で書くような「見えたら読む」は、素の JS では `IntersectionObserver` で書く。
- `IntersectionObserver` は「見えた／隠れた」が**変わったときだけ**知らせる。読み足しても下の端が見えたままだと次が来ないので、無限スクロールはスクロールのたびに距離を測る形にした。
- `[hidden]` は `display` を指定したクラスに負ける。`[hidden] { display: none !important; }` を入れておく（「もっと見る」が消えなかった）。

## 変更したファイル
- 新規：`backend-express/src/features/areaLp/stats.ts`（`runAreaLpStats`）・`lp/area/src/index.html`・`lp/area/src/assets/area.js`・`lp/area/src/assets/area.css`・`lp/area/build.mjs`・`lp/area/.gitignore`・`backend/scripts/guide/articles/order/screen-185.md`・`backend/scripts/sql/2026-12-11_update_log_2.2.377.sql`
- 変更：`backend-express/src/gateway/registry.ts`（`area_lp_stats`）・`backend/src/core/express_proxy.php`（2つのリスト）・`backend/src/core/db.php`（GET の許可リスト）・`backend/scripts/tabledef/tables/contract_customer.md`・`frontend/src/utils/version.ts`

## 業務ガイド・定義書
- 業務ガイド：「エリア別LP（kh-house.jp）」（新規。注文営業。4つの URL・県で変わるところ・実績の数の出どころ・ページの中身・来場予約が届いたら）
- テーブル定義書：contract_customer（読む先に LP の契約数を追記）

## 変更したコード（レビュー用）

### backend-express/src/features/areaLp/stats.ts（新規）
```ts
import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';

/**
 * v2.2.377 kh-house.jp のエリア別LP（lp/area/）に出す契約数。⚠️ 認証なし（社外の誰でも読める）。
 *
 * ─────────────────────────────────────────────
 * 出すもの（エリアごと）
 *   kagoshima・miyazaki … 県内の契約数（1年前の月〜当月）
 *   kumamoto            … 出店（2025年1月）から当月までの契約数と、その長さ（Y年Mヶ月）
 *   oita                … 同上。起点は市況分析（マーケット情報）の自社の着工（注文）で、大分県のいちばん古い着工月
 *
 * 数え方：契約者一覧（contract_customer。スプレッドシート「受注完工【KHG】」の取り込み。マーケット情報と同じ表）の
 *   注文・解約でない・事業所が国分ハウジング（KH〜）・建築地の県がそのエリア・契約計上年月日がその期間。
 *   ⚠️ 起点の着工月だけはマーケット情報に合わせてグループ全体（ブランドを問わない）で見る。
 * ⚠️ 返すのは件数と期間だけ（お客様の情報は返さない）。
 * ⚠️ 1時間は同じ結果を返す（LP は誰でも何度でも開くため、毎回数えない）。
 * ⚠️ 契約者一覧はスプレッドシートからの取り込みなので、取り込みが止まると数字も止まる。
 * ─────────────────────────────────────────────
 */

interface AreaDef {
  pref: string;
  /** year：1年前の月〜当月／since：起点の月〜当月 */
  mode: 'year' | 'since';
  /** since のときの起点（'YYYY-MM'）。null は着工のいちばん古い月 */
  since?: string | null;
}

const LP_AREAS: Record<string, AreaDef> = {
  kagoshima: { pref: '鹿児島県', mode: 'year' },
  miyazaki: { pref: '宮崎県', mode: 'year' },
  kumamoto: { pref: '熊本県', mode: 'since', since: '2025-01' },
  oita: { pref: '大分県', mode: 'since', since: null },
};

/** 数える事業所（国分ハウジング）。contract_customer.shop は「KH鹿児島」「KH本社」のような名前 */
const BRAND_SHOP_PREFIX = 'KH';
const CACHE_MS = 60 * 60 * 1000;

interface CountRow extends RowDataPacket { n: number }
interface MonthRow extends RowDataPacket { m: string | null }

export interface AreaLpStats {
  status: 'ok';
  area: string;
  pref: string;
  mode: 'year' | 'since';
  /** 契約数 */
  count: number;
  /** 数えた期間（'YYYY-MM'） */
  from: string;
  to: string;
  /** since のときの長さ（起点の月から当月まで） */
  elapsed: { years: number; months: number } | null;
  /** 数えた日時（日本時間） */
  countedAt: string;
}

export interface AreaLpResult {
  httpStatus: number;
  body: AreaLpStats | { status: 'error'; message: string };
}

const cache = new Map<string, { at: number; body: AreaLpStats }>();

/** 日本時間の今（'YYYY-MM-DD HH:MM:SS'） */
const nowJst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');

/** 'YYYY-MM' に月を足す */
const addMonths = (ym: string, n: number): string => {
  const [y, m] = ym.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
};

/** 起点の月から当月までの長さ（2025-01 → 2026-12 は 1年11ヶ月） */
const elapsedOf = (from: string, to: string): { years: number; months: number } => {
  const [fy, fm] = from.split('-').map(Number);
  const [ty, tm] = to.split('-').map(Number);
  const total = Math.max(0, ty * 12 + tm - (fy * 12 + fm));
  return { years: Math.floor(total / 12), months: total % 12 };
};

/** マーケット情報の自社の着工（注文・解約でない）で、その県のいちばん古い着工月 */
const firstConstructionMonth = async (pref: string): Promise<string | null> => {
  const [row] = await query<MonthRow>(
    `SELECT DATE_FORMAT(MIN(constructionDate), '%Y-%m') AS m FROM contract_customer
      WHERE category = '注文' AND status <> '解約' AND constructionDate IS NOT NULL AND pref = ?`,
    [pref],
  );
  return row?.m ?? null;
};

const countContracts = async (pref: string, from: string, to: string): Promise<number> => {
  const [row] = await query<CountRow>(
    `SELECT COUNT(*) AS n FROM contract_customer
      WHERE category = '注文' AND status <> '解約' AND shop LIKE ? AND pref = ?
        AND contractDate >= ? AND contractDate < ?`,
    [`${BRAND_SHOP_PREFIX}%`, pref, `${from}-01`, `${addMonths(to, 1)}-01`],
  );
  return Number(row?.n ?? 0);
};

export const runAreaLpStats = async (body: Record<string, unknown>): Promise<AreaLpResult> => {
  const area = typeof body.area === 'string' ? body.area.trim().toLowerCase() : '';
  const def = LP_AREAS[area];
  if (def === undefined) return { httpStatus: 400, body: { status: 'error', message: 'エリアが正しくありません。' } };

  const hit = cache.get(area);
  if (hit !== undefined && Date.now() - hit.at < CACHE_MS) return { httpStatus: 200, body: hit.body };

  const countedAt = nowJst();
  const to = countedAt.slice(0, 7);
  let from: string;
  if (def.mode === 'year') {
    from = addMonths(to, -12);
  } else {
    const since = def.since ?? (await firstConstructionMonth(def.pref));
    if (since === null) return { httpStatus: 404, body: { status: 'error', message: 'このエリアの実績はまだありません。' } };
    from = since;
  }
  const count = await countContracts(def.pref, from, to);
  const stats: AreaLpStats = {
    status: 'ok',
    area,
    pref: def.pref,
    mode: def.mode,
    count,
    from,
    to,
    elapsed: def.mode === 'since' ? elapsedOf(from, to) : null,
    countedAt,
  };
  cache.set(area, { at: Date.now(), body: stats });
  return { httpStatus: 200, body: stats };
};
```

### lp/area/build.mjs（新規）
```js
// v2.2.377 エリア別LP のビルド。src/ の原稿から dist/area/<エリア>/index.html と dist/area/assets/ を作る。
//   使い方：node lp/area/build.mjs  → lp/area/dist/area/ の中身を kh-house.jp/area/ にアップロードする。
// ⚠️ エリアで変わるのは body の data-area とタイトル・説明文だけ（実績と店舗は assets/area.js がエリアから決める）。
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, 'src');
const out = join(here, 'dist', 'area');

const AREAS = {
  kagoshima: '鹿児島県',
  miyazaki: '宮崎県',
  kumamoto: '熊本県',
  oita: '大分県',
};

const build = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
rmSync(join(here, 'dist'), { recursive: true, force: true });
const template = readFileSync(join(src, 'index.html'), 'utf8');
for (const [area, pref] of Object.entries(AREAS)) {
  const html = template
    .replaceAll('{{AREA}}', area)
    .replaceAll('{{TITLE}}', `${pref}で注文住宅を建てるなら｜鹿児島・宮崎 着工棟数No.1｜【公式】国分ハウジング`)
    .replaceAll('{{DESCRIPTION}}', `${pref}で家づくりをお考えの方へ。鹿児島・宮崎 着工棟数No.1の国分ハウジング。平屋・2階建て・Fit のラインナップ、高性能な標準仕様、オーナー様の声、モデルハウスの来場予約。`)
    .replaceAll('{{BUILD}}', build);
  if (/{{[A-Z]+}}/.test(html)) throw new Error('置き換え忘れ: ' + html.match(/{{[A-Z]+}}/)[0]);
  mkdirSync(join(out, area), { recursive: true });
  writeFileSync(join(out, area, 'index.html'), html);
}
mkdirSync(join(out, 'assets'), { recursive: true });
for (const f of readdirSync(join(src, 'assets'))) copyFileSync(join(src, 'assets', f), join(out, 'assets', f));
console.log(`built ${Object.keys(AREAS).length} areas → ${out}（版 ${build}）`);
```

### lp/area/src/assets/area.js（新規）
```js
/*
 * v2.2.377 エリア別LP（kh-house.jp/area/<エリア>/）。素の JS（ES2017）・外部ライブラリなし。
 *
 * エリアで変わるのは2つだけ：
 *   1. ファーストビューの実績（契約数）… Dashboard（② api.khg-marketing.info）の area_lp_stats から読む
 *   2. 来場予約で選べる店舗 … 下の AREAS の shops
 * ほかは全エリア共通。
 *
 * オーナー様の声：kh-house.jp の WordPress の REST API（/wp-json/wp/v2/gallery。施工実例・お客様インタビューの全記事）から
 *   はじめは4件だけ読み、「もっと見る」で高さの決まった枠の中をスクロールして続きを8件ずつ読む。サムネは見えそうになってから読む。
 *   記事はモーダルに出す（決まったタグだけを写して出す。WordPress の HTML をそのまま差し込まない）。
 *
 * ⚠️ 宛先（通知先・サンクスメール）は Dashboard のキャンペーン設定で管理する。このファイルに書かない。
 */
(function () {
  'use strict';

  var AREAS = {
    kagoshima: { pref: '鹿児島県', shops: ['鹿児島店', '姶良店', '霧島店', '薩摩川内店', '鹿屋店', '出水阿久根店', '加世田店'] },
    miyazaki: { pref: '宮崎県', shops: ['都城店', '宮崎店', '延岡店'] },
    kumamoto: { pref: '熊本県', shops: ['八代店', '熊本店'] },
    oita: { pref: '大分県', shops: ['大分店'] }
  };

  var isLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var query = new URLSearchParams(location.search);
  // ⚠️ 送り先を差し替えられるのはローカルの確認のときだけ（本番の URL に ?api= を付けても効かない）
  var API = isLocal && query.get('api') ? query.get('api') : 'https://api.khg-marketing.info/api/gateway';
  // kh-house.jp に置いたときは同じドメインの REST API を読む
  var WP = /(^|\.)kh-house\.jp$/.test(location.hostname) ? '' : 'https://kh-house.jp';

  /** エリア：ビルドで body に入れた値 → URL の /area/<エリア>/ → ?area=（確認用） */
  var areaKey = (function () {
    var fromBody = (document.body.getAttribute('data-area') || '').toLowerCase();
    if (AREAS[fromBody]) return fromBody;
    var m = location.pathname.match(/\/area\/([a-z]+)\/?/);
    if (m && AREAS[m[1]]) return m[1];
    var q = (query.get('area') || '').toLowerCase();
    return AREAS[q] ? q : '';
  })();
  var area = AREAS[areaKey] || null;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };

  // ---------------------------------------------------------------
  // 1. ファーストビューの実績
  // ---------------------------------------------------------------
  var ym = function (s) { var p = s.split('-'); return p[0] + '年' + Number(p[1]) + '月'; };
  var lengthText = function (e) {
    if (!e) return '';
    if (e.years === 0) return e.months + 'ヶ月';
    return e.years + '年' + (e.months > 0 ? e.months + 'ヶ月' : '');
  };
  var countUp = function (el, to) {
    var start = null;
    var dur = 1200;
    var step = function (t) {
      if (start === null) start = t;
      var r = Math.min(1, (t - start) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - r, 3))).toLocaleString('ja-JP');
      if (r < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  };

  var loadStats = function () {
    var box = $('[data-stat]');
    if (!box || !area) return;
    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request: 'area_lp_stats', area: areaKey })
    })
      .then(function (res) { return res.json(); })
      .then(function (s) {
        // ⚠️ 数字が取れなかったら実績の行だけ出さない（ページは止めない）
        if (!s || s.status !== 'ok' || typeof s.count !== 'number' || s.count <= 0) return;
        var text = $('[data-stat-text]');
        var note = $('[data-stat-note]');
        var num = document.createElement('b');
        num.textContent = '0';
        text.textContent = '';
        if (s.mode === 'since') {
          text.appendChild(document.createTextNode(s.pref + 'に出店して' + lengthText(s.elapsed) + 'で'));
          text.appendChild(num);
          text.appendChild(document.createTextNode('棟契約'));
        } else {
          text.appendChild(document.createTextNode(s.pref + '内契約数'));
          text.appendChild(num);
          text.appendChild(document.createTextNode('棟'));
        }
        note.textContent = '※' + ym(s.from) + '～' + ym(s.to);
        box.hidden = false;
        countUp(num, s.count);
      })
      .catch(function (e) { console.error(e); });
  };

  // ---------------------------------------------------------------
  // 2. 来場予約の店舗をエリアで絞る
  // ---------------------------------------------------------------
  var limitShops = function () {
    var select = $('#khg-form select[name="shop"]');
    if (!select || !area) return;
    Array.prototype.slice.call(select.options).forEach(function (o) {
      if (o.value !== '' && area.shops.indexOf(o.value) < 0) o.remove();
    });
    if (area.shops.length === 1) select.value = area.shops[0];
  };

  // ---------------------------------------------------------------
  // 3. オーナー様の声
  // ---------------------------------------------------------------
  var FIRST = 4;
  var PAGE = 8;
  var voice = { list: null, status: null, sentinel: null, more: null, box: null, items: [], total: null, loading: false, open: false };

  var parseHtml = function (html) { return new DOMParser().parseFromString(html || '', 'text/html'); };
  var textOf = function (html) { return (parseHtml(html).body.textContent || '').trim(); };
  var isOwnImage = function (src) { return /^https:\/\/kh-house\.jp\/wp-content\//.test(src) || /^\/wp-content\//.test(src); };
  var absolute = function (src) { return src.charAt(0) === '/' ? 'https://kh-house.jp' + src : src; };

  /** 記事のいちばん初めの写真を、一覧に出す大きさ（WordPress が作る 768px 幅など）にする */
  var thumbOf = function (doc) {
    var img = doc.querySelector('img');
    if (!img) return null;
    var src = absolute(img.getAttribute('src') || '');
    if (!isOwnImage(src)) return null;
    var small = '';
    var set = img.getAttribute('srcset') || '';
    if (set) {
      var best = null;
      set.split(',').forEach(function (part) {
        var bits = part.trim().split(/\s+/);
        var w = parseInt(bits[1], 10);
        if (bits[0] && w >= 400 && (!best || w < best.w)) best = { url: bits[0], w: w };
      });
      if (best) small = absolute(best.url);
    }
    var w = parseInt(img.getAttribute('width'), 10);
    var h = parseInt(img.getAttribute('height'), 10);
    if (!small && w > 768 && h > 0) {
      small = src.replace(/-scaled(\.[a-z]+)$/i, '$1').replace(/(\.[a-z]+)$/i, '-768x' + Math.round((768 * h) / w) + '$1');
    }
    return { small: small || src, full: src };
  };

  var placeOf = function (doc) {
    var d = doc.querySelector('.article_ttl .data');
    return d ? (d.textContent || '').trim() : '';
  };

  var imgObserver = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var img = en.target;
      imgObserver.unobserve(img);
      img.src = img.getAttribute('data-src');
    });
  }, { rootMargin: '200px' }) : null;

  var renderItems = function (items) {
    items.forEach(function (it) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'al-voice__item';
      var fig = document.createElement('span');
      fig.className = 'al-voice__img';
      if (it.thumb) {
        var img = document.createElement('img');
        img.alt = '';
        img.setAttribute('data-src', it.thumb.small);
        img.addEventListener('error', function () {
          // ⚠️ 小さい写真が無い記事は元の写真に戻す（1回だけ）
          if (img.src !== it.thumb.full) img.src = it.thumb.full;
        });
        img.addEventListener('load', function () { img.classList.add('is-loaded'); });
        fig.appendChild(img);
        if (imgObserver) imgObserver.observe(img); else img.src = it.thumb.small;
      }
      var cap = document.createElement('span');
      cap.className = 'al-voice__cap';
      if (it.place) {
        var pl = document.createElement('span');
        pl.className = 'al-voice__place';
        pl.textContent = it.place;
        cap.appendChild(pl);
      }
      var tt = document.createElement('span');
      tt.className = 'al-voice__title';
      tt.textContent = it.title;
      cap.appendChild(tt);
      btn.appendChild(fig);
      btn.appendChild(cap);
      btn.addEventListener('click', function () { openModal(it); });
      li.appendChild(btn);
      voice.list.appendChild(li);
    });
  };

  var done = function () { return voice.total !== null && voice.items.length >= voice.total; };

  var loadVoice = function (count) {
    if (voice.loading || done()) return Promise.resolve();
    voice.loading = true;
    voice.status.hidden = false;
    voice.status.textContent = '読み込んでいます…';
    var url = WP + '/wp-json/wp/v2/gallery?per_page=' + count + '&offset=' + voice.items.length + '&_fields=id,link,title,content';
    return fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        var total = parseInt(res.headers.get('X-WP-Total') || '', 10);
        return res.json().then(function (rows) { return { rows: rows, total: total }; });
      })
      .then(function (r) {
        var items = (r.rows || []).map(function (row) {
          var doc = parseHtml(row.content && row.content.rendered);
          return {
            id: row.id,
            link: row.link,
            title: textOf(row.title && row.title.rendered),
            place: placeOf(doc),
            thumb: thumbOf(doc),
            doc: doc
          };
        });
        voice.items = voice.items.concat(items);
        voice.total = isNaN(r.total) ? voice.items.length + (items.length < count ? 0 : 1) : r.total;
        if (items.length === 0) voice.total = voice.items.length;
        renderItems(items);
        voice.status.hidden = true;
        voice.more.hidden = voice.open || done();
      })
      .catch(function (e) {
        console.error(e);
        voice.status.hidden = false;
        voice.status.textContent = '記事を読み込めませんでした。時間をおいて開き直してください。';
      })
      .then(function () { voice.loading = false; });
  };

  var setupVoice = function () {
    voice.box = $('[data-voice]');
    if (!voice.box) return;
    voice.list = $('[data-voice-list]');
    voice.status = $('[data-voice-status]');
    voice.sentinel = $('[data-voice-sentinel]');
    voice.more = $('[data-voice-more]');

    // ⚠️ 声の欄に近づいてから読む（ファーストビューの表示を遅くしない）
    var started = false;
    var start = function () { if (!started) { started = true; loadVoice(FIRST); } };
    if ('IntersectionObserver' in window) {
      var near = new IntersectionObserver(function (entries) {
        if (entries.some(function (en) { return en.isIntersecting; })) { near.disconnect(); start(); }
      }, { rootMargin: '600px' });
      near.observe(voice.box);
    } else {
      start();
    }

    // 枠の中で下の端が近づいたら続きを読む。
    // ⚠️ IntersectionObserver は「見えた／隠れた」が変わったときしか知らせない（読み足しても下の端が見えたままだと次が来ない）ため、
    //   スクロールのたびと読み終えたたびに、下の端までの距離を測る
    var nearEnd = function () {
      return voice.sentinel.offsetTop - voice.box.scrollTop - voice.box.clientHeight < 240;
    };
    var fill = function () {
      if (!voice.open || voice.loading || done() || !nearEnd()) return;
      loadVoice(PAGE).then(fill);
    };
    var ticking = false;
    voice.box.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { ticking = false; fill(); });
    }, { passive: true });

    voice.more.addEventListener('click', function () {
      voice.open = true;
      voice.more.hidden = true;
      voice.box.classList.add('is-open');
      loadVoice(PAGE).then(fill);
    });
  };

  // ---------------------------------------------------------------
  // 記事のモーダル（決まったタグ・属性だけを写す）
  // ---------------------------------------------------------------
  var ALLOWED = ['DIV', 'P', 'DL', 'DT', 'DD', 'UL', 'OL', 'LI', 'STRONG', 'B', 'EM', 'BR', 'SPAN', 'IMG', 'H2', 'H3', 'H4', 'FIGURE', 'FIGCAPTION'];
  var CLASSES = ['main_img', 'qa_box', 'detail_list', 'img', 'main_caption'];

  var copySafe = function (from, to) {
    Array.prototype.slice.call(from.childNodes).forEach(function (n) {
      if (n.nodeType === 3) { to.appendChild(document.createTextNode(n.nodeValue)); return; }
      if (n.nodeType !== 1) return;
      if (n.classList && n.classList.contains('article_ttl')) return;
      if (ALLOWED.indexOf(n.tagName) < 0) { copySafe(n, to); return; }
      if (n.tagName === 'IMG') {
        var src = absolute(n.getAttribute('src') || '');
        if (!isOwnImage(src)) return;
        var img = document.createElement('img');
        img.src = src;
        img.alt = n.getAttribute('alt') || '';
        img.loading = 'lazy';
        to.appendChild(img);
        return;
      }
      var el = document.createElement(n.tagName.toLowerCase());
      CLASSES.forEach(function (c) { if (n.classList.contains(c)) el.classList.add(c); });
      copySafe(n, el);
      to.appendChild(el);
    });
  };

  var modal = null;
  var openModal = function (it) {
    modal = modal || $('[data-modal]');
    $('[data-modal-title]', modal).textContent = it.title;
    $('[data-modal-place]', modal).textContent = it.place;
    var body = $('[data-modal-body]', modal);
    body.textContent = '';
    var root = it.doc.querySelector('.article_contents') || it.doc.body;
    copySafe(root, body);
    var link = $('[data-modal-link]', modal);
    link.href = /^https:\/\/kh-house\.jp\//.test(it.link || '') ? it.link : 'https://kh-house.jp/gallery/';
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
    modal.querySelector('.al-modal__inner').scrollTop = 0;
    document.documentElement.classList.add('is-modal');
  };
  var closeModal = function () {
    if (!modal) return;
    if (typeof modal.close === 'function') modal.close(); else modal.removeAttribute('open');
  };

  var setupModal = function () {
    var m = $('[data-modal]');
    if (!m) return;
    m.addEventListener('close', function () { document.documentElement.classList.remove('is-modal'); });
    // 枠の外（背景）を押したら閉じる
    m.addEventListener('click', function (e) { if (e.target === m) closeModal(); });
    $('[data-modal-close]', m).addEventListener('click', closeModal);
    $('[data-modal-consult]', m).addEventListener('click', function () {
      closeModal();
      var target = $('#reserve');
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      var shop = $('#khg-form select[name="shop"]');
      if (shop) window.setTimeout(function () { shop.focus({ preventScroll: true }); }, 600);
    });
  };

  // ---------------------------------------------------------------
  // 画面の下の「来場予約する」（ファーストビューを過ぎたら出し、フォームが見えたら隠す）
  // ---------------------------------------------------------------
  var setupFloat = function () {
    var btn = $('[data-float]');
    var fv = $('.al-fv');
    var form = $('#reserve');
    if (!btn || !fv || !form || !('IntersectionObserver' in window)) return;
    var pastFv = false;
    var atForm = false;
    var apply = function () { btn.classList.toggle('is-show', pastFv && !atForm); };
    new IntersectionObserver(function (en) { pastFv = !en[0].isIntersecting; apply(); }).observe(fv);
    new IntersectionObserver(function (en) { atForm = en[0].isIntersecting; apply(); }).observe(form);
  };

  // ---------------------------------------------------------------
  // 来場予約の送信（キャンペーンフォームの受付へ。いただいたフォームの処理のまま）
  // ---------------------------------------------------------------
  var setupForm = function () {
    var form = document.getElementById('khg-form');
    var button = document.getElementById('khg-submit');
    var error = document.getElementById('khg-error');
    if (!form) return;
    // ⚠️ 当社を知ったきっかけ（複数選択）を聞いているか
    var hasAwareness = true;

    var date = form.querySelector('input[name="date"]');
    if (date) {
      var d = new Date();
      date.min = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    // ⚠️ localStorage が使えないブラウザ（プライベートモードなど）でも送信は止めない
    var storedLandingParams = function () {
      try { return localStorage.getItem('landing_params') || ''; } catch (e) { return ''; }
    };

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      // ⚠️ 二重送信を防ぐ。押した直後に無効にする
      if (button.disabled) return;
      button.disabled = true;
      error.hidden = true;

      // ⚠️ 当社を知ったきっかけ：選んだものを配列で送る。必須なら1つ以上（チェックボックスに required は付けられないため、ここで確かめる）
      var awareness = [];
      if (hasAwareness) {
        var boxes = form.querySelectorAll('input[name="awareness_media"]:checked');
        for (var i = 0; i < boxes.length; i++) awareness.push(boxes[i].value);
        var areaBox = document.getElementById('khg-awareness');
        if (areaBox && areaBox.getAttribute('data-required') === '1' && awareness.length === 0) {
          error.textContent = '当社を知ったきっかけを1つ以上お選びください。';
          error.hidden = false;
          button.disabled = false;
          return;
        }
      }

      var body = {
        request: 'campaign_form',
        roll: 'entry',
        brand: 'kh',
        campaign_id: '20260000_khkyotsu_area_targeting',
        campaign: '20260000【KH共通】エリアターゲティングLP',
        // ⚠️ どのページから送られたかを残す。反響の出どころが追える（エリアも URL で分かる）
        url: location.href,
        source: query.get('utm_source') || '',
        // ⚠️ 送信したページの ? 以降と、tracker.js が覚えている流入の情報（顧客ID khg_vid を含む）
        url_params: location.search.replace(/^\?/, ''),
        landing_params: storedLandingParams()
      };

      new FormData(form).forEach(function (value, key) { if (key !== 'awareness_media') body[key] = value; });
      // ⚠️ この名前が届くと、受付は認知媒体を保存し、反響媒体を最後に来た元（ラストクリック）にする
      if (hasAwareness) body.awareness_media = awareness;

      fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data && data.status === 'success') {
            location.href = 'https://kh-house.jp/event_ok/';
            return;
          }
          throw new Error(data && data.message ? data.message : '登録に失敗しました');
        })
        .catch(function (e) {
          // ⚠️ 黙って失敗しない。反響1件は営業の機会そのもの
          console.error(e);
          error.textContent = '送信できませんでした。時間をおいて再度お試しください。';
          error.hidden = false;
          button.disabled = false;
        });
    });
  };

  limitShops();
  loadStats();
  setupVoice();
  setupModal();
  setupFloat();
  setupForm();
})();
```

### lp/area/src/assets/area.css（新規）
```css
/* v2.2.377 エリア別LP。接頭辞 al-（area LP）。トーンは白地・ゆったりした余白・落ち着いた文字組み（taiyodesign.co.jp を参考）。スマホを先に書く。 */
:root {
  --al-ink: #222;
  --al-sub: #666;
  --al-line: #e6e1d8;
  --al-tint: #f7f4ee;
  --al-gold: #a8874f;
  --al-cta: #d9652b;
  --al-cta-hover: #c2561f;
  --al-dark: #2b2a28;
  --al-radius: 14px;
  --al-head: 64px;
}
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: calc(var(--al-head) + 12px); -webkit-text-size-adjust: 100%; }
html.is-modal { overflow: hidden; }
body { margin: 0; color: var(--al-ink); background: #fff; font-family: "Noto Sans JP", "Yu Gothic", YuGothic, Meiryo, sans-serif; font-size: 15px; line-height: 1.9; letter-spacing: .03em; }
img { max-width: 100%; height: auto; vertical-align: bottom; }
[hidden] { display: none !important; }
a { color: inherit; }
h1, h2, h3 { font-family: "Zen Kaku Gothic New", "Noto Sans JP", sans-serif; font-weight: 700; line-height: 1.5; margin: 0; }
p { margin: 0; }

/* ヘッダー */
.al-header { position: sticky; top: 0; z-index: 50; display: flex; align-items: center; gap: 12px; height: var(--al-head); padding: 0 14px; background: rgba(255,255,255,.96); border-bottom: 1px solid var(--al-line); backdrop-filter: blur(6px); }
.al-header__logo img { width: 104px; display: block; }
.al-nav { display: flex; gap: 4px; margin-left: auto; overflow-x: auto; scrollbar-width: none; white-space: nowrap; font-size: 12px; }
.al-nav::-webkit-scrollbar { display: none; }
.al-nav a { text-decoration: none; padding: 8px 10px; border-radius: 999px; color: var(--al-ink); }
.al-nav a:hover { background: var(--al-tint); }
.al-nav__cta { background: var(--al-cta); color: #fff !important; font-weight: 700; }
.al-nav__cta:hover { background: var(--al-cta-hover) !important; }
@media (max-width: 767px) { .al-nav a:not(.al-nav__cta) { display: none; } }

/* ボタン・リンク */
.al-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 52px; padding: 0 28px; border-radius: 999px; border: 0; font: inherit; font-weight: 700; text-decoration: none; cursor: pointer; transition: background .2s, transform .2s, box-shadow .2s; }
.al-btn--cta { background: var(--al-cta); color: #fff; box-shadow: 0 6px 18px rgba(217,101,43,.28); }
.al-btn--cta:hover { background: var(--al-cta-hover); transform: translateY(-1px); }
.al-btn--dark { background: var(--al-dark); color: #fff; }
.al-btn--dark:hover { background: #000; }
.al-btn--ghost { background: #fff; color: var(--al-ink); border: 1px solid var(--al-ink); }
.al-btn--ghost:hover { background: var(--al-ink); color: #fff; }
.al-btn--wide { width: 100%; max-width: 360px; }
.al-btn:disabled { opacity: .55; cursor: wait; transform: none; }
.al-link { display: inline-block; font-size: 13px; font-weight: 700; text-decoration: none; border-bottom: 1px solid currentColor; padding-bottom: 2px; color: var(--al-gold); }
.al-link::after { content: " →"; }
.al-links { display: flex; flex-wrap: wrap; gap: 18px; margin-top: 18px; }
.al-center { text-align: center; margin-top: 36px; }
.al-small { font-size: 12px; color: var(--al-sub); }

/* ファーストビュー */
.al-fv { position: relative; display: grid; background: var(--al-tint); overflow: hidden; }
.al-fv__photo img { width: 100%; height: 56vw; max-height: 560px; object-fit: cover; object-position: 50% 40%; display: block; }
.al-fv__body { padding: 28px 22px 40px; }
.al-fv__lead { font-size: 13px; color: var(--al-sub); letter-spacing: .12em; }
.al-fv__title { margin-top: 8px; font-size: 30px; line-height: 1.35; letter-spacing: .06em; }
.al-fv__title span { display: block; }
.al-fv__title em { font-style: normal; color: var(--al-gold); font-size: 1.5em; margin-left: .15em; font-family: "Zen Kaku Gothic New", serif; }
.al-fv__note { font-size: 11px; color: var(--al-sub); margin-top: 2px; }
.al-fv__stat { margin: 20px 0 24px; padding: 14px 18px; background: #fff; border-left: 4px solid var(--al-gold); border-radius: 0 var(--al-radius) var(--al-radius) 0; }
.al-fv__statText { font-family: "Zen Kaku Gothic New", sans-serif; font-weight: 700; font-size: 16px; }
.al-fv__statText b { font-size: 34px; color: var(--al-gold); margin: 0 .12em; letter-spacing: .02em; font-variant-numeric: tabular-nums; }
.al-fv__statNote { font-size: 11px; color: var(--al-sub); }
.al-fv__stat[hidden] + .al-btn { margin-top: 22px; }
.al-fv__badge { position: absolute; right: 10px; top: calc(56vw - 120px); width: 92px; filter: drop-shadow(0 4px 10px rgba(0,0,0,.18)); background: rgba(255,255,255,.92); border-radius: 12px; padding: 6px; }
@media (min-width: 900px) {
  .al-fv { grid-template-columns: 1.25fr 1fr; min-height: calc(100vh - var(--al-head)); max-height: 820px; }
  .al-fv__photo img { height: 100%; max-height: none; }
  .al-fv__body { align-self: center; padding: 48px 56px; }
  .al-fv__title { font-size: 46px; }
  .al-fv__statText { font-size: 20px; }
  .al-fv__statText b { font-size: 48px; }
  .al-fv__badge { top: auto; bottom: 28px; right: auto; left: calc(55.5% - 160px); width: 140px; padding: 10px; }
}

/* セクション */
.al-sec { padding: 72px 0; }
.al-sec--tint { background: var(--al-tint); }
.al-wrap { width: min(1120px, 100% - 40px); margin: 0 auto; }
.al-wrap--narrow { width: min(720px, 100% - 40px); }
.al-sec__en { font-family: "Zen Kaku Gothic New", sans-serif; font-size: 12px; letter-spacing: .3em; color: var(--al-gold); font-weight: 700; }
.al-sec__title { font-size: 26px; margin-top: 4px; letter-spacing: .08em; }
.al-sec__lead { margin-top: 14px; color: var(--al-sub); font-size: 14px; }
@media (min-width: 900px) { .al-sec { padding: 110px 0; } .al-sec__title { font-size: 34px; } .al-sec__lead { font-size: 15px; } }

/* ラインナップ */
.al-lineup { display: grid; gap: 22px; margin-top: 36px; }
@media (min-width: 900px) { .al-lineup { grid-template-columns: repeat(3, 1fr); } }
.al-card { background: #fff; border: 1px solid var(--al-line); border-radius: var(--al-radius); overflow: hidden; display: flex; flex-direction: column; }
.al-card__img { background: linear-gradient(180deg, #fff 0%, var(--al-tint) 100%); aspect-ratio: 16 / 9; display: flex; align-items: flex-end; justify-content: center; padding: 12px 10px 0; }
.al-card__img img { max-height: 100%; object-fit: contain; }
.al-card__body { padding: 20px 22px 24px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
.al-card__tag { font-size: 11px; letter-spacing: .25em; color: var(--al-gold); font-weight: 700; }
.al-card__title { font-size: 22px; }
.al-card__catch { font-weight: 700; font-size: 14px; }
.al-card__points { margin: 6px 0 10px; padding: 0; list-style: none; font-size: 13px; color: var(--al-sub); }
.al-card__points li { padding-left: 1.2em; position: relative; }
.al-card__points li::before { content: ""; position: absolute; left: 0; top: .8em; width: 6px; height: 6px; border-radius: 50%; background: var(--al-gold); }
.al-card__price { font-size: 14px; font-weight: 700; }
.al-card__price b { font-size: 28px; color: var(--al-cta); margin: 0 .1em; }
.al-card__price span { display: block; font-size: 12px; color: var(--al-sub); font-weight: 500; }
.al-card__small { font-size: 11px; color: var(--al-sub); margin-bottom: 10px; }
.al-card .al-link { margin-top: auto; align-self: flex-start; }
.al-strip { list-style: none; padding: 0; margin: 28px 0 0; display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.al-strip img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 10px; }
@media (min-width: 900px) { .al-strip { grid-template-columns: repeat(4, 1fr); gap: 14px; } }

/* 性能 */
.al-perf { display: grid; gap: 18px; margin-top: 36px; }
@media (min-width: 700px) { .al-perf { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1000px) { .al-perf { grid-template-columns: repeat(4, 1fr); } }
.al-perf__item { background: #fff; border-radius: var(--al-radius); overflow: hidden; padding-bottom: 20px; }
.al-perf__item img { width: 100%; aspect-ratio: 3 / 2; object-fit: cover; }
.al-perf__no { margin: 14px 18px 0; font-family: "Zen Kaku Gothic New", sans-serif; font-size: 22px; font-weight: 900; color: var(--al-gold); line-height: 1; }
.al-perf__item h3 { margin: 6px 18px 6px; font-size: 16px; }
.al-perf__item p:not(.al-perf__no) { margin: 0 18px; font-size: 13px; color: var(--al-sub); line-height: 1.8; }
.al-damper { margin-top: 28px; display: grid; gap: 0; background: #fff; border-radius: var(--al-radius); overflow: hidden; }
.al-damper__img img { width: 100%; height: 100%; object-fit: cover; aspect-ratio: 16 / 10; }
.al-damper__body { padding: 24px 22px 28px; }
.al-damper__body h3 { font-size: 20px; margin: 4px 0 10px; }
.al-damper__body > p:not(.al-sec__en):not(.al-links) { font-size: 14px; color: var(--al-sub); }
@media (min-width: 900px) { .al-damper { grid-template-columns: 1fr 1.2fr; } .al-damper__img img { aspect-ratio: auto; } .al-damper__body { padding: 40px 44px; } }
.al-guarantee { list-style: none; padding: 0; margin: 18px 0 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; text-align: center; }
.al-guarantee li { border: 1px solid var(--al-line); border-radius: 12px; padding: 10px 4px; font-weight: 700; font-size: 13px; }
.al-guarantee b { font-size: 28px; color: var(--al-gold); font-family: "Zen Kaku Gothic New", sans-serif; }
.al-guarantee span { display: block; font-size: 11px; color: var(--al-sub); font-weight: 500; }

/* オーナー様の声 */
.al-voice { margin-top: 32px; position: relative; }
.al-voice.is-open { max-height: min(78vh, 760px); overflow-y: auto; overscroll-behavior: contain; padding-right: 6px; border-top: 1px solid var(--al-line); border-bottom: 1px solid var(--al-line); padding-top: 16px; }
.al-voice__list { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
@media (min-width: 900px) { .al-voice__list { grid-template-columns: repeat(4, 1fr); gap: 22px; } }
.al-voice__item { all: unset; display: flex; flex-direction: column; cursor: pointer; width: 100%; }
.al-voice__item:focus-visible { outline: 2px solid var(--al-gold); outline-offset: 4px; border-radius: 12px; }
.al-voice__img { display: block; aspect-ratio: 4 / 3; border-radius: 12px; overflow: hidden; background: var(--al-tint); }
.al-voice__img img { width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity .4s, transform .5s; }
.al-voice__img img.is-loaded { opacity: 1; }
.al-voice__item:hover .al-voice__img img { transform: scale(1.04); }
.al-voice__cap { display: block; padding: 8px 2px 0; }
.al-voice__place { display: block; font-size: 11px; color: var(--al-gold); font-weight: 700; }
.al-voice__title { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 13px; line-height: 1.6; font-weight: 500; }
.al-voice__status { text-align: center; font-size: 13px; color: var(--al-sub); padding: 16px 0; }
.al-voice__sentinel { height: 1px; }
.al-voice__more { text-align: center; margin-top: 28px; }

/* 資料請求 */
.al-catalog { list-style: none; padding: 0; margin: 32px 0 0; display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
@media (min-width: 900px) { .al-catalog { grid-template-columns: repeat(4, 1fr); gap: 22px; } }
.al-catalog li { background: #fff; border-radius: var(--al-radius); padding: 14px; text-align: center; }
.al-catalog img { width: 100%; aspect-ratio: 1 / 1; object-fit: contain; }
.al-catalog p { font-size: 12px; font-weight: 700; margin-top: 8px; line-height: 1.6; }

/* 来場予約 */
.al-form { margin-top: 28px; display: grid; gap: 16px; }
.al-row { display: grid; gap: 16px; }
@media (min-width: 600px) { .al-row { grid-template-columns: 1fr 1fr; } }
.al-field { display: grid; gap: 6px; }
.al-field label, .al-label { font-size: 13px; font-weight: 700; display: flex; align-items: center; gap: 8px; }
.al-field em, .al-label em { font-style: normal; font-size: 10px; color: #fff; background: var(--al-cta); border-radius: 4px; padding: 1px 6px; font-weight: 700; }
.al-field i { font-style: normal; font-size: 10px; color: var(--al-sub); background: #eee; border-radius: 4px; padding: 1px 6px; }
.al-field input, .al-field select, .al-field textarea { width: 100%; font: inherit; font-size: 16px; padding: 12px 14px; border: 1px solid #d6d0c4; border-radius: 10px; background: #fff; color: var(--al-ink); }
.al-field input:focus, .al-field select:focus, .al-field textarea:focus { outline: 2px solid rgba(168,135,79,.45); border-color: var(--al-gold); }
.al-checks { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px 12px; padding: 12px 14px; border: 1px solid #d6d0c4; border-radius: 10px; font-size: 13px; }
@media (min-width: 600px) { .al-checks { grid-template-columns: repeat(3, 1fr); } }
.al-checks label { display: flex; align-items: center; gap: 6px; font-weight: 500; cursor: pointer; }
.al-checks input { width: 18px; height: 18px; accent-color: var(--al-cta); }
.al-privacy { font-size: 11px; color: var(--al-sub); line-height: 1.8; background: var(--al-tint); padding: 12px 14px; border-radius: 10px; }
.al-error { color: #c62828; font-weight: 700; text-align: center; }

/* フッター */
.al-footer { background: var(--al-dark); color: #ddd; text-align: center; padding: 40px 20px 100px; font-size: 13px; }
.al-footer img { width: 150px; }
.al-footer a { color: #fff; }
.al-footer__copy { font-size: 11px; color: #999; margin-top: 8px; }

/* 画面の下の来場予約 */
.al-float { position: fixed; left: 50%; bottom: 14px; transform: translate(-50%, 140%); z-index: 40; background: var(--al-cta); color: #fff; text-decoration: none; font-weight: 700; padding: 14px 34px; border-radius: 999px; box-shadow: 0 8px 22px rgba(0,0,0,.22); transition: transform .3s; }
.al-float.is-show { transform: translate(-50%, 0); }

/* モーダル */
.al-modal { border: 0; padding: 0; width: min(880px, 100% - 24px); max-height: calc(100% - 24px); border-radius: var(--al-radius); box-shadow: 0 20px 60px rgba(0,0,0,.35); }
.al-modal::backdrop { background: rgba(20,18,15,.62); }
.al-modal__inner { position: relative; max-height: calc(100vh - 24px); overflow-y: auto; padding: 28px 20px 0; }
@media (min-width: 700px) { .al-modal__inner { padding: 40px 44px 0; } }
.al-modal__close { position: sticky; top: 0; float: right; margin: -12px -6px 0 0; width: 40px; height: 40px; border-radius: 50%; border: 0; background: var(--al-dark); color: #fff; font-size: 20px; cursor: pointer; z-index: 2; }
.al-modal__place { font-size: 12px; color: var(--al-gold); font-weight: 700; }
.al-modal__title { font-size: 20px; margin: 4px 48px 18px 0; }
.al-modal__body { font-size: 14px; color: #333; }
.al-modal__body img { width: 100%; border-radius: 10px; margin: 8px 0; }
.al-modal__body .main_img { margin: 6px 0 14px; }
.al-modal__body dl { margin: 18px 0; }
.al-modal__body dt { font-weight: 700; font-family: "Zen Kaku Gothic New", sans-serif; padding-left: 12px; border-left: 3px solid var(--al-gold); margin-bottom: 6px; }
.al-modal__body dd { margin: 0; color: #444; }
.al-modal__body strong { background: linear-gradient(transparent 62%, #f3e3c3 62%); font-weight: 700; }
.al-modal__body ul { list-style: none; padding: 0; margin: 18px 0; display: grid; gap: 18px; }
@media (min-width: 700px) { .al-modal__body ul { grid-template-columns: 1fr 1fr; } }
.al-modal__body li { font-size: 13px; }
.al-modal__body li .img { font-weight: 700; }
.al-modal__foot { position: sticky; bottom: 0; background: linear-gradient(transparent, #fff 28%); padding: 30px 0 20px; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 14px 22px; }
```

### lp/area/src/index.html（新規）
```html
<!doctype html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-5HFRLKR');</script>
<!-- End Google Tag Manager -->
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<!--
  v2.2.377 エリア別LP（lp/area/。Dashboard のリポジトリで管理）。
  ⚠️ このファイルは原稿。node lp/area/build.mjs で dist/area/<エリア>/index.html を作り、kh-house.jp/area/ にアップロードする。
  ⚠️ エリアで変わるのは「ファーストビューの実績（契約数）」と「来場予約で選べる店舗」だけ。ほかは全エリア共通。
  ⚠️ 20260000【KH共通】エリアターゲティングLP / 20260000_khkyotsu_area_targeting
  ⚠️ 通知先とサンクスメールはダッシュボードのキャンペーン設定で管理しています。このHTMLには宛先を書かないでください（誰でもソースを読めます）。
-->
<title>{{TITLE}}</title>
<meta name="description" content="{{DESCRIPTION}}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&family=Zen+Kaku+Gothic+New:wght@500;700;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../assets/area.css?v={{BUILD}}">
</head>
<body data-area="{{AREA}}">
<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-5HFRLKR"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->

<header class="al-header" id="top">
  <a class="al-header__logo" href="https://kh-house.jp/" target="_blank" rel="noopener">
    <img src="https://kh-house.jp/lp/2611_fit/img/logo.webp" alt="国分ハウジング" width="460" height="196">
  </a>
  <nav class="al-nav" aria-label="ページ内リンク">
    <a href="#lineup">豊富なラインナップ</a>
    <a href="#performance">国分ハウジングの性能</a>
    <a href="#catalog">資料請求</a>
    <a href="#reserve" class="al-nav__cta">来場予約する</a>
  </nav>
</header>

<main>
  <!-- ファーストビュー（エリアで変わるのは実績の行だけ） -->
  <section class="al-fv">
    <div class="al-fv__photo">
      <img src="https://kh-house.jp/wp-content/uploads/2026/11/S1A0867-scaled.jpg" alt="国分ハウジングで家を建てたご家族" width="2352" height="1568" fetchpriority="high">
    </div>
    <div class="al-fv__body">
      <p class="al-fv__lead">家族の毎日を、いちばん近くで。</p>
      <h1 class="al-fv__title"><span>鹿児島・宮崎</span><span>着工棟数<em>No.1</em></span></h1>
      <p class="al-fv__note">※住宅産業研究所調べ</p>
      <div class="al-fv__stat" data-stat hidden>
        <p class="al-fv__statText" data-stat-text></p>
        <p class="al-fv__statNote" data-stat-note></p>
      </div>
      <a class="al-btn al-btn--cta" href="#reserve">モデルハウスの来場予約</a>
    </div>
    <img class="al-fv__badge" src="https://kh-house.jp/wp-content/themes/kokubu/img/index/imgHeroLogo.png" alt="鹿児島・宮崎シェアNo.1 国分ハウジンググループ 年間着工棟数 ※2025年度（株）住宅産業研究所調べ" width="230" height="316">
  </section>

  <!-- 豊富なラインナップ -->
  <section class="al-sec" id="lineup">
    <div class="al-wrap">
      <p class="al-sec__en">LINEUP</p>
      <h2 class="al-sec__title">豊富なラインナップ</h2>
      <p class="al-sec__lead">暮らし方に合わせて選べる、3つのスタイル。<br>どれも国分ハウジングの高性能な標準仕様でお届けします。</p>
      <div class="al-lineup">
        <article class="al-card">
          <div class="al-card__img"><img src="https://kh-house.jp/lp/modelhouse_kamimashiki/img/hiraya_ext.webp" alt="平屋の外観" loading="lazy" width="1248" height="466"></div>
          <div class="al-card__body">
            <p class="al-card__tag">HIRAYA</p>
            <h3 class="al-card__title">平屋</h3>
            <p class="al-card__catch">ワンフロアで完結。将来を見据えた暮らし。</p>
            <ul class="al-card__points">
              <li>生活動線・家事動線が効率的</li>
              <li>家族の気配を近くに感じられる</li>
              <li>階段のないバリアフリーな住まい</li>
            </ul>
            <a class="al-link" href="https://kh-house.jp/hiraya/" target="_blank" rel="noopener">平屋スタイルを見る</a>
          </div>
        </article>
        <article class="al-card">
          <div class="al-card__img"><img src="https://kh-house.jp/lp/modelhouse_kamimashiki/img/2f_ext.webp" alt="2階建ての外観" loading="lazy" width="1080" height="690"></div>
          <div class="al-card__body">
            <p class="al-card__tag">2ND FLOOR</p>
            <h3 class="al-card__title">2階建て</h3>
            <p class="al-card__catch">家事ラク×充実した収納のある暮らし。</p>
            <ul class="al-card__points">
              <li>家事が効率的になる間取りで時短</li>
              <li>備え付けの収納でお部屋すっきり</li>
              <li>家族の時間と自分の時間を両立</li>
            </ul>
            <a class="al-link" href="https://kh-house.jp/2ndfloor/" target="_blank" rel="noopener">2階建てスタイルを見る</a>
          </div>
        </article>
        <article class="al-card">
          <div class="al-card__img"><img src="https://kh-house.jp/lp/2611_fit/img/fv_house.webp" alt="新商品「Fit」の外観" loading="lazy" width="1500" height="682"></div>
          <div class="al-card__body">
            <p class="al-card__tag">NEW / Fit</p>
            <h3 class="al-card__title">Fit</h3>
            <p class="al-card__catch">価格も性能もちょうどイイ。</p>
            <p class="al-card__price">新価格 <b>1,380</b>万円（税抜）〜<span>税込1,518万円〜</span></p>
            <p class="al-card__small">※表記は本体工事費。付帯工事は別となります。</p>
            <a class="al-link" href="https://kh-house.jp/lp/2611_fit/" target="_blank" rel="noopener">Fit を見る</a>
          </div>
        </article>
      </div>
      <ul class="al-strip" aria-label="モデルハウスの写真">
        <li><img src="https://kh-house.jp/lp/modelhouse_kamimashiki/img/hiraya_ldk.webp" alt="平屋のLDK" loading="lazy"></li>
        <li><img src="https://kh-house.jp/lp/modelhouse_kamimashiki/img/kitchen.webp" alt="キッチン" loading="lazy"></li>
        <li><img src="https://kh-house.jp/lp/modelhouse_kamimashiki/img/2f_living.webp" alt="吹き抜けのリビング" loading="lazy"></li>
        <li><img src="https://kh-house.jp/lp/modelhouse_kamimashiki/img/senmen.webp" alt="洗面スペース" loading="lazy"></li>
      </ul>
    </div>
  </section>

  <!-- 国分ハウジングの性能 -->
  <section class="al-sec al-sec--tint" id="performance">
    <div class="al-wrap">
      <p class="al-sec__en">PERFORMANCE</p>
      <h2 class="al-sec__title">国分ハウジングの性能</h2>
      <p class="al-sec__lead">「夏涼しくて冬暖かい」そんな当たり前の住まいを。<br>他社ではオプションになる設備の多くが、標準仕様です。</p>
      <div class="al-perf">
        <article class="al-perf__item">
          <img src="https://kh-house.jp/wp-content/themes/kokubu/img/cost/imgSpec01.jpg" alt="基礎・構造" loading="lazy">
          <p class="al-perf__no">01</p>
          <h3>頑丈で安心な基礎・構造</h3>
          <p>建物範囲全体に鉄筋コンクリートの耐圧盤を構築するベタ基礎。地震や台風の衝撃を効果的に地中へ逃します。基礎断熱も標準です。</p>
        </article>
        <article class="al-perf__item">
          <img src="https://kh-house.jp/wp-content/themes/kokubu/img/cost/imgSpec02.jpg" alt="断熱・遮熱" loading="lazy">
          <p class="al-perf__no">02</p>
          <h3>夏冬快適な断熱・遮熱</h3>
          <p>隙間なく断熱できるウレタン吹付け工法と、赤外線を80％以上反射する遮熱シートで家全体を包み込みます。ZEHレベルの家づくりにも対応します。</p>
        </article>
        <article class="al-perf__item">
          <img src="https://kh-house.jp/wp-content/themes/kokubu/img/cost/imgSpec03.jpg" alt="換気" loading="lazy">
          <p class="al-perf__no">03</p>
          <h3>いつでも新鮮な空気</h3>
          <p>熱交換型第1種24時間換気システム。花粉除去率99.8％、PM2.5除去率98％。室温を保ったまま空気を入れ替えます。</p>
        </article>
        <article class="al-perf__item">
          <img src="https://kh-house.jp/wp-content/themes/kokubu/img/cost/imgSpec04.jpg" alt="設備" loading="lazy">
          <p class="al-perf__no">04</p>
          <h3>充実の標準設備</h3>
          <p>食洗機・浄水器・食器棚、浴室暖房乾燥機、カード・タグキーの玄関、半樹脂窓、エコキュートなど、毎日を快適にする設備が標準です。</p>
        </article>
      </div>
      <div class="al-damper">
        <div class="al-damper__img"><img src="https://kh-house.jp/wp-content/themes/kokubu/img/damper/damper_img.jpg" alt="Kダンパー" loading="lazy"></div>
        <div class="al-damper__body">
          <p class="al-sec__en">K-DAMPER</p>
          <h3>全棟 耐震等級3相当 × 制震「Kダンパー」</h3>
          <p>地震に構造の強さで抵抗する「耐震」と、地震のエネルギーを吸収する「制震」を組み合わせ、小さな地震から震度7まで幅広くカバーします。独自開発のフェノール樹脂摩擦材は、169年相当の耐久試験でも劣化しないことが実証され、メンテナンスフリーです。</p>
          <ul class="al-guarantee">
            <li><b>60</b>年<span>超長期保証</span></li>
            <li><b>20</b>年<span>防蟻保証</span></li>
            <li><b>10</b>年<span>住宅設備延長保証</span></li>
          </ul>
          <p class="al-links">
            <a class="al-link" href="https://kh-house.jp/cost/" target="_blank" rel="noopener">性能・標準設備を詳しく</a>
            <a class="al-link" href="https://kh-house.jp/damper/" target="_blank" rel="noopener">Kダンパーを詳しく</a>
          </p>
        </div>
      </div>
    </div>
  </section>

  <!-- オーナー様の声（施工実例・お客様インタビュー。kh-house.jp の記事を読み込む） -->
  <section class="al-sec" id="voice">
    <div class="al-wrap">
      <p class="al-sec__en">VOICE</p>
      <h2 class="al-sec__title">オーナー様の声</h2>
      <p class="al-sec__lead">国分ハウジングで家を建てたご家族の住まいと、家づくりのお話。<br>写真を押すと記事をご覧いただけます。</p>
      <div class="al-voice" data-voice>
        <ul class="al-voice__list" data-voice-list></ul>
        <p class="al-voice__status" data-voice-status>読み込んでいます…</p>
        <div class="al-voice__sentinel" data-voice-sentinel></div>
      </div>
      <p class="al-voice__more"><button type="button" class="al-btn al-btn--ghost" data-voice-more hidden>もっと見る</button></p>
    </div>
  </section>

  <!-- 資料請求 -->
  <section class="al-sec al-sec--tint" id="catalog">
    <div class="al-wrap">
      <p class="al-sec__en">CATALOG</p>
      <h2 class="al-sec__title">資料請求</h2>
      <p class="al-sec__lead">お家づくりのヒントやお役立ち情報満載の資料をお届けします。</p>
      <ul class="al-catalog">
        <li><img src="https://kh-house.jp/wp-content/uploads/2022/02/catalog_01.jpg" alt="ハウスデザインカタログ" loading="lazy"><p>ハウスデザインカタログ</p></li>
        <li><img src="https://kh-house.jp/wp-content/uploads/2022/03/土地探しガイドブック.png" alt="失敗しない土地探しガイドブック" loading="lazy"><p>失敗しない土地探しガイドブック</p></li>
        <li><img src="https://kh-house.jp/wp-content/uploads/2022/03/資金計画ガイドブック.png" alt="計画的な資金計画ガイドブック" loading="lazy"><p>計画的な資金計画ガイドブック</p></li>
        <li><img src="https://kh-house.jp/wp-content/uploads/2026/09/施工事例集_1-scaled.jpg" alt="施工事例集 VOICE" loading="lazy"><p>施工事例集 -VOICE-</p></li>
      </ul>
      <p class="al-center"><a class="al-btn al-btn--dark" href="https://kh-house.jp/contact/" target="_blank" rel="noopener">資料請求はこちら（無料）</a></p>
    </div>
  </section>

  <!-- 来場予約（エリアで変わるのは来場希望場所の選択肢だけ） -->
  <section class="al-sec" id="reserve">
    <div class="al-wrap al-wrap--narrow">
      <p class="al-sec__en">RESERVATION</p>
      <h2 class="al-sec__title">来場予約する</h2>
      <p class="al-sec__lead">モデルハウスで、国分ハウジングの家づくりを体感してください。</p>
      <form id="khg-form" class="al-form">
        <p class="al-field">
          <label for="f-shop">来場希望場所<em>必須</em></label>
          <select id="f-shop" name="shop" required>
            <option value="">選択してください</option>
            <option value="鹿児島店">鹿児島店</option>
            <option value="姶良店">姶良店</option>
            <option value="霧島店">霧島店</option>
            <option value="薩摩川内店">薩摩川内店</option>
            <option value="鹿屋店">鹿屋店</option>
            <option value="出水阿久根店">出水阿久根店</option>
            <option value="加世田店">加世田店</option>
            <option value="都城店">都城店</option>
            <option value="宮崎店">宮崎店</option>
            <option value="延岡店">延岡店</option>
            <option value="大分店">大分店</option>
            <option value="八代店">八代店</option>
            <option value="熊本店">熊本店</option>
            <option value="佐賀店">佐賀店</option>
            <option value="久留米店">久留米店</option>
          </select>
        </p>
        <div class="al-row">
          <p class="al-field"><label for="f-sei">姓<em>必須</em></label><input id="f-sei" type="text" name="sei" required autocomplete="family-name"></p>
          <p class="al-field"><label for="f-mei">名<em>必須</em></label><input id="f-mei" type="text" name="mei" required autocomplete="given-name"></p>
        </div>
        <div class="al-row">
          <p class="al-field"><label for="f-seiKana">せい<em>必須</em></label><input id="f-seiKana" type="text" name="seiKana" required></p>
          <p class="al-field"><label for="f-meiKana">めい<em>必須</em></label><input id="f-meiKana" type="text" name="meiKana" required></p>
        </div>
        <p class="al-field"><label for="f-phone">電話番号<em>必須</em></label><input id="f-phone" type="tel" name="phone" required autocomplete="tel"></p>
        <p class="al-field"><label for="f-mail">メールアドレス<em>必須</em></label><input id="f-mail" type="email" name="mail" required autocomplete="email"></p>
        <p class="al-field"><label for="f-line">LINE ID<i>任意</i></label><input id="f-line" type="text" name="line_id"></p>
        <p class="al-field">
          <label for="f-age">年齢<em>必須</em></label>
          <select id="f-age" name="age" required>
            <option value="">選択してください</option>
            <option value="20代">20代</option>
            <option value="30代">30代</option>
            <option value="40代">40代</option>
            <option value="50代">50代</option>
            <option value="60代以上">60代以上</option>
          </select>
        </p>
        <div class="al-row">
          <p class="al-field"><label for="f-zip">郵便番号<em>必須</em></label><input id="f-zip" type="text" name="zip" required autocomplete="postal-code" inputmode="numeric"></p>
          <p class="al-field"><label for="f-pref">都道府県<em>必須</em></label><input id="f-pref" type="text" name="pref" required autocomplete="address-level1"></p>
        </div>
        <p class="al-field"><label for="f-city">市区町村<em>必須</em></label><input id="f-city" type="text" name="city" required autocomplete="address-level2"></p>
        <p class="al-field"><label for="f-town">町名<em>必須</em></label><input id="f-town" type="text" name="town" required></p>
        <p class="al-field"><label for="f-street">番地<em>必須</em></label><input id="f-street" type="text" name="street" required></p>
        <div class="al-row">
          <p class="al-field"><label for="f-date">来場希望日<em>必須</em></label><input id="f-date" type="date" name="date" required></p>
          <p class="al-field">
            <label for="f-time">来場希望時間<em>必須</em></label>
            <select id="f-time" name="time" required>
              <option value="">選択してください</option>
              <option value="9:30">9:30</option>
              <option value="10:00">10:00</option>
              <option value="11:00">11:00</option>
              <option value="12:00">12:00</option>
              <option value="13:00">13:00</option>
              <option value="14:00">14:00</option>
              <option value="15:00">15:00</option>
              <option value="16:00">16:00</option>
              <option value="17:00">17:00</option>
            </select>
          </p>
        </div>
        <p class="al-small">※毎週火・水曜日は定休日です。</p>
        <div class="al-field">
          <p class="al-label">当社を知ったきっかけ（複数選択可）<em>必須</em></p>
          <span id="khg-awareness" class="al-checks" data-required="1">
            <label><input type="checkbox" name="awareness_media" value="SUUMO"> SUUMO</label>
            <label><input type="checkbox" name="awareness_media" value="HOME&#39;S"> HOME&#39;S</label>
            <label><input type="checkbox" name="awareness_media" value="タウンライフ"> タウンライフ</label>
            <label><input type="checkbox" name="awareness_media" value="ALLGRIT"> ALLGRIT</label>
            <label><input type="checkbox" name="awareness_media" value="カゴスマ"> カゴスマ</label>
            <label><input type="checkbox" name="awareness_media" value="アットホーム"> アットホーム</label>
            <label><input type="checkbox" name="awareness_media" value="Instagram"> Instagram</label>
            <label><input type="checkbox" name="awareness_media" value="Facebook"> Facebook</label>
            <label><input type="checkbox" name="awareness_media" value="TikTok"> TikTok</label>
            <label><input type="checkbox" name="awareness_media" value="YouTube"> YouTube</label>
            <label><input type="checkbox" name="awareness_media" value="LINE"> LINE</label>
            <label><input type="checkbox" name="awareness_media" value="X"> X</label>
            <label><input type="checkbox" name="awareness_media" value="インターネット検索"> インターネット検索</label>
            <label><input type="checkbox" name="awareness_media" value="チラシ"> チラシ</label>
            <label><input type="checkbox" name="awareness_media" value="フリーペーパー"> フリーペーパー</label>
            <label><input type="checkbox" name="awareness_media" value="看板"> 看板</label>
            <label><input type="checkbox" name="awareness_media" value="建築現場を見て"> 建築現場を見て</label>
            <label><input type="checkbox" name="awareness_media" value="CM/ラジオ"> CM/ラジオ</label>
            <label><input type="checkbox" name="awareness_media" value="バス広告"> バス広告</label>
            <label><input type="checkbox" name="awareness_media" value="ハガキ/DM"> ハガキ/DM</label>
            <label><input type="checkbox" name="awareness_media" value="イベント"> イベント</label>
            <label><input type="checkbox" name="awareness_media" value="紹介"> 紹介</label>
            <label><input type="checkbox" name="awareness_media" value="公式アンバサダー"> 公式アンバサダー</label>
            <label><input type="checkbox" name="awareness_media" value="その他"> その他</label>
          </span>
        </div>
        <p class="al-field"><label for="f-question">ご要望・ご質問<i>任意</i></label><textarea id="f-question" name="question" rows="4"></textarea></p>
        <p class="al-privacy">お客様に入力して頂いた氏名・住所・電話番号・E-mailアドレス等の個人情報は今後、弊社もしくは関係会社において、弊社が出展または主催する展示会・セミナーのご案内、弊社が提供する商品・サービスに関するご案内など各種情報のご提供、及び弊社営業部門からのご連絡などを目的として利用させて頂きます。弊社は、ご提供いただいた個人情報を、法令に基づく命令などを除いて、あらかじめお客様の同意を得ないで第三者に提供することはありません。</p>
        <p class="al-center"><button type="submit" id="khg-submit" class="al-btn al-btn--cta al-btn--wide">送信する</button></p>
        <p id="khg-error" class="al-error" role="alert" hidden></p>
      </form>
    </div>
  </section>
</main>

<footer class="al-footer">
  <img src="https://kh-house.jp/wp-content/themes/kokubu/img/common/imgFooterLogo.png" alt="国分ハウジング" loading="lazy">
  <p><a href="https://kh-house.jp/" target="_blank" rel="noopener">国分ハウジング 公式サイト</a></p>
  <p class="al-footer__copy">© KOKUBU HOUSING</p>
</footer>

<a class="al-float" href="#reserve" data-float>来場予約する</a>

<!-- オーナー様の声のモーダル -->
<dialog class="al-modal" data-modal aria-labelledby="al-modal-title">
  <div class="al-modal__inner">
    <button type="button" class="al-modal__close" data-modal-close aria-label="閉じる">×</button>
    <p class="al-modal__place" data-modal-place></p>
    <h3 class="al-modal__title" id="al-modal-title" data-modal-title></h3>
    <div class="al-modal__body" data-modal-body></div>
    <div class="al-modal__foot">
      <button type="button" class="al-btn al-btn--cta" data-modal-consult>お近くの店舗に相談する</button>
      <a class="al-link" data-modal-link href="https://kh-house.jp/gallery/" target="_blank" rel="noopener">記事のページで見る</a>
    </div>
  </div>
</dialog>

<script src="../assets/area.js?v={{BUILD}}"></script>
</body>
</html>
```

### backend/scripts/guide/articles/order/screen-185.md（新規）
```md
---
title: エリア別LP（kh-house.jp）
section: 画面の使い方
sort: 185
summary: kh-house.jp の県ごとのページ（鹿児島・宮崎・熊本・大分）。ダッシュボードの契約数を出し、来場予約はその県の店舗だけを選べる。
---
国分ハウジングのホームページ（kh-house.jp）に、県ごとの広告用のページ（LP）があります（2026年12月から）。広告の飛び先に使います。

- 鹿児島県：https://kh-house.jp/area/kagoshima/
- 宮崎県：https://kh-house.jp/area/miyazaki/
- 熊本県：https://kh-house.jp/area/kumamoto/
- 大分県：https://kh-house.jp/area/oita/

## 県で変わるところ
県で変わるのは、いちばん上の「実績の数」と、来場予約で選べる店舗の2つだけです。ほかの内容は4つのページで同じです。

- **鹿児島県・宮崎県**：「鹿児島県内契約数 ●●棟」。1年前の月から今月までの契約の数です（例 2025年12月〜2026年12月）
- **熊本県**：「熊本県に出店して1年11ヶ月で ●●棟契約」。2025年1月から今月までの契約の数です
- **大分県**：「大分県に出店して2年11ヶ月で ●●棟契約」。起点は「マーケット情報」で見られる、大分県で自社がいちばん初めに着工した月です
- 来場予約で選べる店舗
  - 鹿児島県：鹿児島店・姶良店・霧島店・薩摩川内店・鹿屋店・出水阿久根店・加世田店
  - 宮崎県：都城店・宮崎店・延岡店
  - 熊本県：八代店・熊本店
  - 大分県：大分店（はじめから選ばれています）

## 実績の数の出どころ
- 受注完工のスプレッドシート（「受注完工【KHG】」）から取り込んだ契約のうち、国分ハウジングの注文住宅で、解約でないものを数えます
- 県は**建築地の県**です（担当の店舗の県ではありません）
- 数は1時間ごとに数え直します。スプレッドシートの取り込みが止まると、ページの数も増えません
- 数が取れないときは、実績の行を出さずにページを表示します

> 要確認：「着工棟数No.1」の表記（※住宅産業研究所調べ）は、調査の年度が変わったら確かめてください。

## ページの中身（全エリア共通）
- 上のリンク：豊富なラインナップ・国分ハウジングの性能・資料請求・来場予約する
- 豊富なラインナップ：平屋・2階建て・Fit
- 国分ハウジングの性能：基礎・構造、断熱・遮熱、換気、設備、Kダンパー、保証
- オーナー様の声：ホームページの「施工実例・お客様インタビュー」の記事をすべて読み込みます。はじめは4件、「もっと見る」で枠の中をスクロールして続きが出ます。写真を押すと記事が開き、「お近くの店舗に相談する」で来場予約へ移ります
  - ホームページに記事を足すと、このページにも自動で出ます
- 資料請求：ホームページの資料請求のページへ移ります

## 来場予約が届いたら
- キャンペーン「20260000【KH共通】エリアターゲティングLP」の反響として届きます
- どの県のページから来たかは、反響の URL（/area/kagoshima/ など）で分かります

> 注意：通知先とお客様へのサンクスメールは、ダッシュボードのキャンペーン設定で決めます。キャンペーンを登録していないと通知が届きません。
```

### 差分（registry.ts・express_proxy.php・db.php・contract_customer.md・version.ts）
```diff
diff --git a/backend-express/src/gateway/registry.ts b/backend-express/src/gateway/registry.ts
index 7e5582e9f..72d24b4aa 100644
--- a/backend-express/src/gateway/registry.ts
+++ b/backend-express/src/gateway/registry.ts
@@ -250,6 +250,7 @@ import { INQUIRY_CATEGORIES, MASTER_CATEGORIES, runPrivacyEraseInquiry, runPriva
 import type { AuthenticatedStaff } from '../types/staff';
 import { frequentScreens, heartbeat, listAccessLog, openAccess } from '../features/accessLog';
 import { createSharedReport, getSharedReport, listSharedReports, revokeSharedReport } from '../features/sharedReport';
+import { runAreaLpStats } from '../features/areaLp/stats';
 import type { GatewayContext, GatewayEntry, GatewayKey } from './types';
 import { gatewayKey } from './types';
 
@@ -4635,6 +4636,23 @@ register({
   handler: async () => runEstateCrawlStatus(),
 });
 
+/**
+ * v2.2.377 kh-house.jp のエリア別LP（lp/area/）に出す契約数（features/areaLp/stats.ts）。
+ * ⚠️ auth: 'none' は**意図的**。LP は社外のお客様が開き、api.khg-marketing.info の ② へ直接 POST する（① は通らない）。
+ * ⚠️ 返すのは件数と期間だけ。1時間は同じ結果を返す。
+ */
+register({
+  request: 'area_lp_stats',
+  summary: '【認証なし】エリア別LPの契約数（エリアごとの件数と期間だけ）',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'none',
+  handler: async (ctx) => {
+    const result = await runAreaLpStats(ctx.body as Record<string, unknown>);
+    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
+    return result.body;
+  },
+});
+
 /**
  * v2.2.374 学校区（features/schoolDistrict/api.ts）。所在地・経緯度から小学校区・中学校区を引く／1つの学校区の範囲（土地情報の地図に描く）。
  * ⚠️ ログインしていれば誰でも（全事業）。⚠️ ① に PHP ハンドラは無い（express_proxy.php の2つのリストと db.php の GET_ALLOWED_REQUESTS に入れてある）。
diff --git a/backend/scripts/tabledef/tables/contract_customer.md b/backend/scripts/tabledef/tables/contract_customer.md
index beee2a735..c94ed668c 100644
--- a/backend/scripts/tabledef/tables/contract_customer.md
+++ b/backend/scripts/tabledef/tables/contract_customer.md
@@ -5,7 +5,7 @@ business: common
 source: 改修
 ---
 注文住宅（と一部の建売）の契約者一覧。スプレッドシート「受注完工【KHG】」の CSV から取り込む。1行＝1契約者（CSV の1行）。
-取り込みは backend-express/scripts/import-construction-csv.mjs。読むのは市況分析（Market）の「KHGの着工棟数」（① market_construction.php）。
+取り込みは backend-express/scripts/import-construction-csv.mjs。読むのは市況分析（Market）の「KHGの着工棟数」（① market_construction.php）と、kh-house.jp のエリア別LPの契約数（② areaLp/stats.ts の area_lp_stats。v2.2.377。注文・解約でない・事業所が KH〜・建築地の県 pref・契約計上年月日 contractDate で数え、大分の起点は pref の最初の着工月）。
 2026-08-26 に作り直した（backend-express/scripts/sql/2026-08-26_market_construction.sql）。日付列は date 型にし、日付でない値（解約・未定・未入力・工程表無し）は status に逃がしている。
 ⚠️ 建売の着工は物件単位の kaeru_building で数える（契約者一覧には未販売の着工物件が載らないため）。⚠️ 氏名にサロゲートペアがあるので utf8mb4 のまま扱う。
 
diff --git a/backend/src/core/db.php b/backend/src/core/db.php
index 76a7a6fc2..74a512667 100644
--- a/backend/src/core/db.php
+++ b/backend/src/core/db.php
@@ -87,6 +87,8 @@ const GET_ALLOWED_REQUESTS = [
     'estate_patrol_list',
     // ⚠️ v2.2.374 学校区（② 専用・ログインしていれば誰でも。所在地・経緯度から学校区／1つの学校区の範囲）
     'school_district_lookup', 'school_district_shape', 'school_district_search',
+    // v2.2.377 エリア別LPの契約数（認証なし）
+    'area_lp_stats',
     // ⚠️ v2.2.376 土地情報DB の巡回の状況（② 専用・ログインしていれば誰でも）
     'estate_crawl_status',
 ];
diff --git a/backend/src/core/express_proxy.php b/backend/src/core/express_proxy.php
index 14d828179..8ff13062b 100644
--- a/backend/src/core/express_proxy.php
+++ b/backend/src/core/express_proxy.php
@@ -932,6 +932,8 @@ function expressProxyRequests(): array
         'estate_patrol_list', 'estate_patrol_save',
         // ⚠️ 2026-12-10（v2.2.374）。学校区（GET・ログインした人。所在地・経緯度から学校区／1つの学校区の範囲）。⚠️ ② だけ
         'school_district_lookup', 'school_district_shape', 'school_district_search',
+        // v2.2.377 エリア別LPの契約数（認証なし。LP は ② へ直接送る）
+        'area_lp_stats',
         // ⚠️ 2026-12-10（v2.2.376）。土地情報DB の巡回の状況（GET・ログインした人）。⚠️ ② だけ
         'estate_crawl_status',
     ];
@@ -1396,6 +1398,8 @@ function expressProxyExclusive(): array
         'estate_patrol_list', 'estate_patrol_save',
         // ⚠️ 2026-12-10（v2.2.374）。学校区（GET・ログインした人。所在地・経緯度から学校区／1つの学校区の範囲）。⚠️ ② だけ
         'school_district_lookup', 'school_district_shape', 'school_district_search',
+        // v2.2.377 エリア別LPの契約数（認証なし。LP は ② へ直接送る）
+        'area_lp_stats',
         // ⚠️ 2026-12-10（v2.2.376）。土地情報DB の巡回の状況（GET・ログインした人）。⚠️ ② だけ
         'estate_crawl_status',
     ];
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index 154d015b4..5c2c136bb 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.376';
+export const newVersion = '2.2.377';
```
