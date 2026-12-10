# デプロイ手順 v2.2.374　土地情報に学校区（小学校区・中学校区）＋ Nexus の API を ② へ

⚠️ v2.2.373 のあと（v2.2.374 のブランチは v2.2.373 から切ってある）。
- 土地情報（/estate）の物件に**小学校区・中学校区**を付けた。区域は国土数値情報（A27 小学校区・A32 中学校区。令和5年度）を ② の CLI で表 `school_district` に入れ、② が5分ごとに物件の経緯度から付ける（`schoolDistrict/assign.ts`）。
- 画面：市区町村を選ぶと小学校区・中学校区の選択肢（件数つき）が出て絞れる（URL に `elementary`・`junior`）。一覧に「学校区」の列（「要確認」「町の中心」の印）。地図では選んだ学校区の範囲を描き、ピンの小窓に学校区を出す。言葉の検索は学校名にも当たる。
- 位置の精度を上げた：町の中心を付け終わったあと、所在地に丁目・番地がある物件を「丁目・番地まで」で国土地理院に問い合わせ直す（`geo_source = 'detail'`。`estateDb/geocode.ts` の `refineDetailBatch`）。
- 新しい GET（② 専用・ログインしていれば誰でも）：`school_district_lookup`（所在地か経緯度から学校区を引く）・`school_district_shape`（1つの学校区の範囲）。
- **Nexus の API**：① の `index.php`（Authorization の鍵で nexus／staff_list／master_data を返す）を ② の `GET /api/nexus` に移した。鍵は環境変数（コードに書かない）。どの列でも `?列名=値` で絞れる。CORS は Nexus のオリジンだけ。
- 商用利用ができない市町村（宮崎市・菊陽町・朝倉市。壱岐市の小学校区）は入れていない（2026-12-10 利用者の判断）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・表 `school_district`（新規）・`estate_listing` に学校区の列6つと索引3つ・業務ガイドの記事「土地情報」・テーブル定義書3つ | ① DB `backend/scripts/sql/2026-12-10_update_log_2.2.374.sql` |
| 2 | 学校区の付与（5分ごと）・GET 2本・一覧／地図の絞り込み・丁目・番地の位置・区域の取り込みの CLI・Nexus の API | ② VPS `backend-express/src/features/schoolDistrict/`・`cli/importSchoolDistrict.ts`・`features/nexusApi.ts`・`estateDb/`（list・geocode・import）・`app.ts`・`server.ts`・`gateway/registry.ts` |
| 3 | ② の環境変数 `NEXUS_API_KEY_NEXUS`・`NEXUS_API_KEY_STAFF`・`NEXUS_API_KEY_MASTER`・`NEXUS_API_ORIGINS` | ② VPS `.env.prod`・`docker-compose.prod.yml` |
| 4 | 許可リストに `school_district_lookup`・`school_district_shape` | ① PHP `backend/src/core/express_proxy.php`（2か所）・`backend/src/core/db.php`（GET_ALLOWED_REQUESTS） |
| 5 | 学校区の絞り込み・列・地図の範囲・注意書き・版の表示 2.2.374 | ① 画面 `frontend` |
| 6 | 分析DB に `school_district` と `estate_listing` の学校区の列を写す（maskPolicy） | ② VPS（今夜の作り直しで反映） |

## 順序
```
1. GitHub で v2.2.374 を production へマージ（PR）
2. ① SQL：2026-12-10_update_log_2.2.374.sql            ← 1回だけ（表・列・記事・定義書）。② より先（② が新しい列を読むため）
3. ② VPS：.env.prod に NEXUS_API_KEY_* を足す           ← 値は ① の index.php と同じもの
4. ② VPS：コードを取る → express-api を作り直す
5. ② VPS：学校区の区域を取り込む（CLI。ダウンロード＋1県・1種類あたり数秒）
6. ① PHP：express_proxy.php・db.php を上げる            ← ② のあと
7. ① 画面：ビルドして上げる                               ← ① PHP のあと
8. Nexus 側：送り先を ① の index.php から ② の /api/nexus に変える（Nexus の担当者）
9. （8 で動いたのを確かめてから）① の index.php を消す
```

### 手順2　【① SQL】
```bash
mysql < 2026-12-10_update_log_2.2.374.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW COLUMNS FROM estate_listing LIKE '%school%';
SELECT COUNT(*) FROM school_district;   -- 0（中身は手順5 で入れる）
SELECT title, updated_at FROM guide_article WHERE title = '土地情報';
```
⚠️ `information_schema` は使わない（① では #1044）。

### 手順3　【② VPS】環境変数
`~/dashboard/.env.prod` に足す（値は ① の `index.php` の3つの鍵。⚠️ リポジトリ・手順書には書かない）：
```
NEXUS_API_KEY_NEXUS=<index.php の nexus 用の鍵>
NEXUS_API_KEY_STAFF=<index.php の staff 用の鍵>
NEXUS_API_KEY_MASTER=<index.php の master 用の鍵>
```
`NEXUS_API_ORIGINS` は省略してよい（既定 `https://nexus.kh-group.jp`）。`docker-compose.prod.yml` の `environment:` には足してある。
⚠️ 未設定の鍵の表は読めない（401）。起動は止まらない（ログに「鍵が未設定のため読めない表」と出る）。

### 手順4　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
dcp build express-api
dcp up -d express-api
```
登録の確認（一覧は約190行・五十音順なので `--tail` を付けない）：
```bash
dcp logs express-api | grep school_district
dcp logs express-api | grep -E "schoolDistrict|nexus api"
```
「schoolDistrict: 土地情報の物件への学校区の付与を始めます」が出ること。nexus api の「鍵が未設定」が出ていないこと。

### 手順5　【② VPS】学校区の区域の取り込み
```bash
dcp exec express-api node dist/cli/importSchoolDistrict.js --pref 40,41,43,44,45,46
```
- 国土数値情報（nlftp.mlit.go.jp）から県ごとの zip（1県 30MB 前後×2）を読む。ローカルでは取り込み自体が1県・1種類あたり1〜8秒（鹿児島県がいちばん大きい。ダウンロードの時間は回線しだい）。
- 県ごとに「○○県 小学校区: N 区域・点 … → …」と、入れなかった市町村（朝倉市・菊陽町・宮崎市）が出る。
- 長崎県（42）は物件が無い（商圏外）ので入れない。入れるときは `--pref 42`（壱岐市の小学校区は自動で除く）。
- 途中で落ちたら同じコマンドをもう一度（県・種類ごとに消して入れ直す）。
- 入れ終わると、② が5分ごとに物件へ学校区を付ける（1回 2万件まで。ローカルの約4万件で2回分）。
```sql
-- ① SQL で確認
SELECT pref_code, kind, COUNT(*) FROM school_district GROUP BY pref_code, kind;   -- 12 行
SELECT COUNT(*), SUM(school_checked_at IS NOT NULL), SUM(elementary_school_key <> '') FROM estate_listing;
```

### 手順6　【① PHP】
`backend/src/core/express_proxy.php` と `backend/src/core/db.php` を ① の `/dashboard/api/gateway/core/` に上げる（今までの PHP と同じ置き場所）。

### 手順7　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

### 手順8　Nexus 側の送り先（Nexus の担当者に渡す）
- 送り先：`https://api.khg-marketing.info/api/nexus`（今は ① の `index.php`）
- ヘッダー：今と同じ `Authorization: <鍵>`（`Bearer <鍵>` でもよい）。鍵の値は変わらない。⚠️ URL の `?key=` では受けない。
- 絞り込み：今と同じ `?列名=値`。v2.2.374 から**どの列でも**絞れる（複数は AND。無い列名・空の値は無視）。
- 返す形は今と同じ（行の配列・列はすべて・値は文字列）。DB のエラーの文面は返さない（500「データベースエラー」）。
- 1分に60回まで（同じ接続元）。CORS は `https://nexus.kh-group.jp` だけ。

## 終わったら（動作確認）
1. 【① → ②】`https://khg-marketing.info/dashboard/api/gateway/?request=school_district_lookup&address=x` にトークン無しで送り、**401** なら ② まで届いている（404 なら手順6 の PHP がまだ）。`school_district_shape` も同じ。
2. 【②】`curl -s -o /dev/null -w "%{http_code}" https://api.khg-marketing.info/api/nexus` が **401**（鍵なし）。鍵を付けると行の配列。
3. 【① 画面】「土地情報」で市区町村に鹿児島市を選ぶ → 小学校区・中学校区の選択肢（件数つき）が出る → 1つ選ぶと一覧がその学校区だけになり、URL に `elementary=` が付く → 再読み込みしても同じ。
4. 【① 画面】「地図」に切り替えると、選んだ学校区の範囲が青（小）・紫（中）で囲まれる。ピンの小窓に「小 ○○・中 ○○」。
5. 【① 画面】版の表示が 2.2.374。

## 確かめたこと（ローカル）
- `bk/api374.cjs`（**① を通す。39 項目すべて OK**）
  - トークン無し 401（2本とも）・所在地（番地まで）から引ける・precision（detail／town）・同じ経緯度で同じ学校区・データの無い市（福岡市）／取り込まない市（宮崎市）は学校区なし・入力の誤り（何も無い・都道府県なし・緯度が範囲外／文字・経度だけ）は 400。
  - 番地のある所在地で町までしか当たらない答えは precision=town で控えに書かない（⚠️ 1回目は NG。テストの例「吉野町9999番」が国土地理院に実在する番地だった。町までしか当たらない「吉野町3000番」に直して OK）。
  - 範囲の取得・kind 違いは 400・無い鍵は 404。
  - 小学校区4つ・中学校区4つで、一覧の件数＝選択肢の件数＝SQL の件数（まとめる／掲載ごと）・行の学校区が全部同じ・地図の点の件数も一致。小・中の両方・URL から開いたとき・言葉で学校名。
- `bk/nexus374.cjs`（**② の /api/nexus。14 項目すべて OK**）：鍵なし／違う鍵 401・staff 全行（769）・値は文字列・Bearer でも可・どの列でも絞れる・無い列／空の値は無視・master の件数が SQL と一致・列 196 すべて・nexus 144 行・記号を入れても条件のまま・CORS（Nexus だけ・OPTIONS 204）。
- `bk/ui374.cjs`（**Playwright。12 項目すべて OK**。Active users の小窓は隠した）：選択肢・列・行の学校区・URL・絞り込み・再読み込み・地図の範囲・凡例・市区町村を変えると外れる・注意書きの出典・画面のエラーなし。
- 型チェック（画面・②）OK。
- ローカルの物件 39,145 件のうち、経緯度のある 34,786 件に学校区を判定済み（小学校区が付いたのは 21,000 件。残りはデータの無い市町村）。丁目・番地まで分かった物件 5,392 件。

## 決めたこと・判断したこと（2026-12-10）
- 区域は商圏の6県（福岡・佐賀・熊本・大分・宮崎・鹿児島）。① の物件が商圏全体にあるため（利用者の回答）。
- 学校区の範囲の地図表示もこの版に入れた（工数で判断。利用者が一任）。
- 商用利用不可の市町村（宮崎市・菊陽町・朝倉市）と公開不可（壱岐市の小学校区）は入れない（利用者の判断）。断り書きのある市町村（宗像市・宇美町・大分市・佐伯市）は caution に入れ、地図の凡例に「（目安）」。
- お客様の希望の学校区とのマッチは次の版（利用者の回答）。
- 「要確認」：境目から一定の距離以内（位置の精度で変える。サイトの経緯度 50m・丁目番地 150m・町の中心 300m）か、同じ町で丁目・番地の物件の学校区が分かれている町の「町の中心」の物件。
- 学校区の選択肢は市区町村を選んだときだけ（九州全体だと数千校になるため）。市区町村を選ばずに探すときは言葉（学校名）で。
- Nexus の API：返す形は index.php のまま（呼ぶ側を直さなくて済むように）。鍵は環境変数に移し、値は同じものを使う。条件なしの全件はそのまま返す（利用者「基本そのまま」）。どの列でも絞れるようにした（利用者の依頼）。① のゲートウェイは通さない（Nexus から直接 ② の api サブドメインへ）。

## 次の版でやること
- お客様の希望の学校区と、新着の土地のマッチ。
- 宮崎県の物件で、都道府県が「北諸県」「東諸県」「西諸県」になっている行がある（郡の名前を県と読んでいる。`estateDb/normalize.ts` の splitAddress。この版の前から）。学校区は経緯度で判定するので影響は無いが、市区町村の絞り込みで外れる。
- Nexus 側が ② に移ったら ① の `index.php` を消す（手順9）。
- 区域のデータの更新（国土数値情報の新しい年度が出たら、`DATA_YEAR`・`DATASETS` を直して CLI を流し直す）。

## 学ぶべき知識（この版の作業から）
### Docker
1. ② の CLI は `dcp exec express-api node dist/cli/….js` で、動いているコンテナの中の DB の設定のまま流せる（別のコンテナを立てない）。
2. 新しい環境変数は `.env.prod` だけでは届かない。`docker-compose.prod.yml` の `environment:` にも書く（v2.2.322 で 401 になった）。
3. 再起動のたびに区域（数十MB）を読むのは `loadDistricts` の初回だけ。メモリに持ち、DB の「行の数＋取り込んだ日時」が変わったら読み直す（別のプロセスの CLI から知らせる手段がないため）。

### Linux
1. zip は中央ディレクトリ（ファイルの最後）から読むと、ライブラリ無しで中の1ファイルだけを取り出せる（`extractFromZip`。deflate は zlib の `inflateRawSync`）。
2. 外部の API（国土地理院）は 1秒に1件程度に抑える（`GAP_MS`）。5分ごとの回に収まる件数（200件）だけ問い合わせる。
3. テストの「存在しないはず」の値は、本当に存在しないかを先に確かめる（9999番地は実在した）。

### Express
1. ゲートウェイの外の入口（`/api/nexus`）は、全体の CORS より前に `app.use` し、そのパスのときだけ自分で CORS を付ける。
2. 鍵の比べ方は `timingSafeEqual`（長さが違えば先に false）。未設定の鍵は「どれにも合わない」にして、空の鍵で全部が開くのを防ぐ。
3. URL の列名を SQL に入れるときは、実物の列（`SHOW COLUMNS`）にある名前だけをバッククォートで囲んで使う。値は必ず `?`。

### SQL
1. 64KB を超える値（区域の形）は mysql2 のプリペアドで壊れることがあるので `executeLarge` で書く（`db/pool.ts`）。
2. `UPDATE … JOIN (SELECT … GROUP BY … HAVING COUNT(DISTINCT …) > 1)` で「町の中で学校区が分かれている町」をまとめて印を付ける。① の SQL_SAFE_UPDATES のため `WHERE l.id > 0` を入れる。
3. 選択肢の件数（`GROUP BY` の数え方）と一覧の件数（同じ WHERE）を同じ `buildWhere` から作ると、ずれない。

### React
1. 市区町村を変えたら、学校区の選択を同じ `apply` で外す（前の市の学校区のまま0件にならないように）。
2. `google.maps.Polygon` は `useEffect` で作り、片付けの関数で `setMap(null)` する（選び直したときに前の範囲が残らない）。
3. 既定の配列 props は外に定数（`NO_SHAPES`）で置く。`= []` と書くと描くたびに新しい配列になり、`useEffect` が毎回動く。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 何か |
|---|---|---|
| backend-express/src/features/schoolDistrict/ | **store.ts**（新規） | `loadDistricts`・`readVersion`・`lookupPoint`・`findDistrict`・型 `District`・`SchoolHit`・`SchoolAnswer`・`SCHOOL_KINDS` |
| 〃 | **geometry.ts**（新規） | `inPolygon`・`distanceToEdge`・`distanceToPolygon`・`metersToDegrees`・`simplifyRing`・`parseShape` |
| 〃 | **assign.ts**（新規） | `assignBatch`・`flagSplitTowns`・`startSchoolDistrictScheduler`・`radiusOf`・`RADIUS_BY_SOURCE` |
| 〃 | **api.ts**（新規） | `runSchoolDistrictLookup`・`runSchoolDistrictShape`・`locate` |
| backend-express/src/cli/ | **importSchoolDistrict.ts**（新規） | 区域の取り込み（`extractFromZip`・`importKind`・EXCLUDED・CAUTION） |
| backend-express/src/features/ | **nexusApi.ts**（新規） | `createNexusApiRouter`（GET /api/nexus） |
| backend-express/src/features/estateDb/ | list.ts | 絞り込み `elementary`・`junior`・言葉に学校名・`schoolOptions`・行と点に学校区 |
| 〃 | geocode.ts | `detailQuery`・`refineDetailBatch`・`applyDetail`・`finerThanTown`・経緯度を付けたら学校区を付け直す |
| 〃 | import.ts | 住所が変わったら学校区も消して付け直す（detail は所在地の表記が変わったら） |
| backend-express/src/ | app.ts・server.ts | Nexus の入口・学校区の定時の処理 |
| backend-express/src/config/ | env.ts | `nexusApiKeys`・`nexusApiOrigins` |
| backend-express/src/db/ | pool.ts | `executeLarge` のコメント（使う場所に学校区を追記） |
| backend-express/src/gateway/ | registry.ts | `school_district_lookup`・`school_district_shape` の登録 |
| backend-express/src/features/analytics/ | maskPolicy.ts・maskRules.ts | `school_district`・学校区の列を写す（作り直したときに件数の注記も更新） |
| backend-express/docs/ | analytics-mask-policy.md | 生成物の更新 |
| backend/src/core/ | express_proxy.php・db.php | 許可リスト |
| frontend/src/components/estate/ | Estate.tsx | 学校区の選択・`schoolSelect`・範囲の読み込み・注意書き |
| 〃 | EstateMap.tsx | 範囲の多角形・凡例・小窓の学校区（`schoolShapes`） |
| 〃 | EstateTable.tsx | 「学校区」の列 |
| 〃 | estateTypes.ts | `SchoolOption`・`SchoolKind`・`SCHOOL_KIND_LABEL`・`SchoolShape`・`GEO_SOURCE_NOTE`・フィルターのキー |
| frontend/src/utils/ | version.ts | 2.2.374 |
| / | docker-compose.yml・docker-compose.prod.yml | `NEXUS_API_KEY_*`（ローカルはダミー値） |
| backend/scripts/guide/articles/common/ | screen-277.md | 記事「土地情報」 |
| backend/scripts/tabledef/tables/ | **school_district.md**（新規）・estate_listing.md・estate_geocode.md | 定義書 |
| backend/scripts/sql/ | 2026-12-10_update_log_2.2.374.sql（新規） | update_log・表・列・記事・定義書 |

## 業務ガイド・テーブル定義書
- 記事「**土地情報**」（common/screen-277.md）：要約と最初の段落に学校区。絞り込みに「小学校区・中学校区」、言葉に学校名。「## 学校区」の節を追加（列・地図の範囲・町の中心と要確認の印・データの無い市町村・「要確認：」の枠で教育委員会に確かめる注意）。地図の節に丁目・番地のピン。
- テーブル定義書：`school_district`（新規）、`estate_listing`（学校区の列6つ・geo_source に detail）、`estate_geocode`（丁目・番地の控え）。

## 変更したコード（レビュー用）
### backend-express/src/features/schoolDistrict/store.ts（新規）
```ts
/**
 * v2.2.374 学校区：区域（school_district）をメモリに読み、点（緯度・経度）から小学校区・中学校区を引く。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 区域は全部をメモリに持つ（九州6県で数十MB）。読むたびに「行の数＋最後に取り込んだ日時」を確かめ、変わっていたら読み直す
 *   （CLI の importSchoolDistrict.ts は別のプロセスなので、取り込んだことを知らせる手段がこれしかない）。
 * ⚠️ 判定：点が中にある区域をその学校区にする。ほかの区域が radius メートル以内にあれば「境目の近く」（nearBoundary）。
 *   ⚠️ 海岸・市の外周は境目にしない（同じ種類のほかの区域が近くにあるときだけ）。
 *   ⚠️ 2つの区域の中にある（元のデータの重なり）ときも境目の近くにする（学校区は先に見つかったほう）。
 * ⚠️ どの区域にも入らない点（データの無い市町村・商用利用不可で取り込んでいない市町村）は null。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { distanceToPolygon, inPolygon, metersToDegrees, parseShape, type Rings } from './geometry';

export const SCHOOL_KINDS = ['elementary', 'junior'] as const;
export type SchoolKind = (typeof SCHOOL_KINDS)[number];

export interface District {
  id: number;
  kind: SchoolKind;
  key: string;
  name: string;
  cityName: string;
  caution: string;
  latMin: number;
  latMax: number;
  lngMin: number;
  lngMax: number;
  polygons: Rings[];
}

/** 引いた学校区（画面・API に返す形） */
export interface SchoolHit {
  key: string;
  name: string;
  cityName: string;
  caution: string;
}
export interface SchoolAnswer {
  elementary: SchoolHit | null;
  junior: SchoolHit | null;
  /** 学校区の境目の近く（要確認） */
  nearBoundary: boolean;
}

interface Index {
  version: string;
  count: number;
  byKind: Record<SchoolKind, District[]>;
}

interface VersionRow extends RowDataPacket { n: number; t: string | null }
interface DistrictRow extends RowDataPacket {
  id: number;
  kind: string;
  district_key: string;
  school_name: string;
  city_name: string;
  caution: string;
  lat_min: string;
  lat_max: string;
  lng_min: string;
  lng_max: string;
  shape: string;
}

let cache: Index | null = null;
let loading: Promise<Index> | null = null;

/** 区域の版（行の数＋最後に取り込んだ日時）。⚠️ 取り込みの途中で読んだ区域で付けた学校区を、付け直すために使う（assign.ts） */
export const readVersion = async (): Promise<string> => {
  const [row] = await query<VersionRow>('SELECT COUNT(*) AS n, MAX(imported_at) AS t FROM school_district');
  return `${Number(row?.n ?? 0)}|${row?.t ?? ''}`;
};

const readAll = async (version: string): Promise<Index> => {
  const byKind: Record<SchoolKind, District[]> = { elementary: [], junior: [] };
  let count = 0;
  // ⚠️ 種類ごとに読む（1回で数十MB を受けないように）
  for (const kind of SCHOOL_KINDS) {
    const rows = await query<DistrictRow>(
      `SELECT id, kind, district_key, school_name, city_name, caution, lat_min, lat_max, lng_min, lng_max, shape
         FROM school_district WHERE kind = ?`,
      [kind],
    );
    for (const r of rows) {
      const polygons = parseShape(r.shape);
      if (polygons.length === 0) continue;
      byKind[kind].push({
        id: r.id, kind, key: r.district_key, name: r.school_name, cityName: r.city_name, caution: r.caution,
        latMin: Number(r.lat_min), latMax: Number(r.lat_max), lngMin: Number(r.lng_min), lngMax: Number(r.lng_max), polygons,
      });
      count += 1;
    }
  }
  return { version, count, byKind };
};

/** 区域を読む（変わっていなければメモリのまま） */
export const loadDistricts = async (): Promise<Index> => {
  const version = await readVersion();
  if (cache && cache.version === version) return cache;
  if (!loading) {
    loading = readAll(version)
      .then((index) => { cache = index; return index; })
      .finally(() => { loading = null; });
  }
  return loading;
};

const toHit = (d: District): SchoolHit => ({ key: d.key, name: d.name, cityName: d.cityName, caution: d.caution });

/** 1つの種類で引く。hit：中にある区域／near：境目の近くか */
const lookupKind = (list: District[], lat: number, lng: number, radius: number): { hit: District | null; near: boolean } => {
  const { dLat, dLng } = metersToDegrees(radius, lat);
  const around = list.filter((d) =>
    lat >= d.latMin - dLat && lat <= d.latMax + dLat && lng >= d.lngMin - dLng && lng <= d.lngMax + dLng);
  const inside = around.filter((d) => d.polygons.some((rings) => inPolygon(rings, lat, lng)));
  const hit = inside[0] ?? null;
  if (hit === null) return { hit: null, near: false };
  if (inside.length > 1) return { hit, near: true };
  const near = around.some((d) => d !== hit && Math.min(...d.polygons.map((rings) => distanceToPolygon(rings, lat, lng))) < radius);
  return { hit, near };
};

/**
 * 点から小学校区・中学校区を引く。
 * @param radius 境目の近くとみなす距離（メートル）。点の精度に合わせて呼ぶ側が決める
 */
export const lookupPoint = (index: Index, lat: number, lng: number, radius: number): SchoolAnswer => {
  const e = lookupKind(index.byKind.elementary, lat, lng, radius);
  const j = lookupKind(index.byKind.junior, lat, lng, radius);
  return {
    elementary: e.hit && toHit(e.hit),
    junior: j.hit && toHit(j.hit),
    nearBoundary: e.near || j.near,
  };
};

/** 鍵から区域を1つ（地図に範囲を描く用） */
export const findDistrict = (index: Index, kind: SchoolKind, key: string): District | null =>
  index.byKind[kind].find((d) => d.key === key) ?? null;
```

### backend-express/src/features/schoolDistrict/geometry.ts（新規）
```ts
/**
 * v2.2.374 学校区：形（多角形）の計算。DB の school_district.shape の形と、点が中にあるか・境目までの距離・形の簡略化。
 *
 * ─────────────────────────────────────────────
 * ⚠️ shape の形（JSON）：多角形の配列 → 輪の配列 → [経度, 緯度, 経度, 緯度, …]（平らな配列。小数5桁＝約1m）。
 *   1つ目の輪が外周、2つ目からが穴（国土数値情報の GeoJSON と同じ順）。⚠️ 中にあるかは偶奇で数える（輪の向きは見ない）。
 * ⚠️ 距離は「その点の緯度での平面の近似」（メートル）。数百メートルの判定にだけ使う（遠い距離には使わない）。
 * ⚠️ 簡略化（Douglas-Peucker）は取り込みのとき（cli/importSchoolDistrict.ts）だけ。元のデータの位置の誤差（標準偏差 25m）より小さい幅で間引く。
 * ─────────────────────────────────────────────
 */

/** 1つの多角形（輪の配列。輪は [経度, 緯度, …] の平らな配列） */
export type Rings = Float64Array[];

const M_PER_DEG_LAT = 110_940;
const mPerDegLng = (lat: number): number => 111_320 * Math.cos((lat * Math.PI) / 180);

/** 点が輪の中か（偶奇。x＝経度・y＝緯度） */
const inRing = (ring: Float64Array, x: number, y: number): boolean => {
  let inside = false;
  const n = ring.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = ring[i * 2];
    const yi = ring[i * 2 + 1];
    const xj = ring[j * 2];
    const yj = ring[j * 2 + 1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

/** 点（緯度・経度）が多角形の中か。穴の中は外 */
export const inPolygon = (rings: Rings, lat: number, lng: number): boolean => {
  let inside = false;
  for (const ring of rings) if (inRing(ring, lng, lat)) inside = !inside;
  return inside;
};

/** 点から多角形の線（外周と穴）までのいちばん近い距離（メートル。中かどうかは見ない） */
export const distanceToEdge = (rings: Rings, lat: number, lng: number): number => {
  const kx = mPerDegLng(lat);
  const ky = M_PER_DEG_LAT;
  let best = Infinity;
  for (const ring of rings) {
    const n = ring.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const ax = (ring[i * 2] - lng) * kx;
      const ay = (ring[i * 2 + 1] - lat) * ky;
      const bx = (ring[j * 2] - lng) * kx;
      const by = (ring[j * 2 + 1] - lat) * ky;
      const dx = bx - ax;
      const dy = by - ay;
      const len = dx * dx + dy * dy;
      const t = len === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len));
      const d = Math.hypot(ax + t * dx, ay + t * dy);
      if (d < best) best = d;
    }
  }
  return best;
};

/** 点から多角形までの距離（メートル。中なら 0） */
export const distanceToPolygon = (rings: Rings, lat: number, lng: number): number =>
  inPolygon(rings, lat, lng) ? 0 : distanceToEdge(rings, lat, lng);

/** 半径（メートル）を緯度・経度の幅（度）に（範囲の絞り込み用） */
export const metersToDegrees = (meters: number, lat: number): { dLat: number; dLng: number } => ({
  dLat: meters / M_PER_DEG_LAT,
  dLng: meters / mPerDegLng(lat),
});

/**
 * 輪を間引く（Douglas-Peucker）。tolerance は度。⚠️ 輪の始点と終点は残す。4点未満になるなら元のまま。
 * @param ring [[経度, 緯度], …]
 */
export const simplifyRing = (ring: number[][], tolerance: number): number[][] => {
  if (ring.length <= 4) return ring;
  const keep = new Uint8Array(ring.length);
  keep[0] = 1;
  keep[ring.length - 1] = 1;
  const stack: Array<[number, number]> = [[0, ring.length - 1]];
  while (stack.length > 0) {
    const [a, b] = stack.pop()!;
    const [x1, y1] = ring[a];
    const [x2, y2] = ring[b];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = dx * dx + dy * dy;
    let maxD = 0;
    let maxI = -1;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = ring[i];
      const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len));
      const d = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
      if (d > maxD) { maxD = d; maxI = i; }
    }
    if (maxD > tolerance && maxI > 0) {
      keep[maxI] = 1;
      stack.push([a, maxI], [maxI, b]);
    }
  }
  const out = ring.filter((_, i) => keep[i] === 1);
  return out.length >= 4 ? out : ring;
};

/** DB の shape（JSON の文字列）を読む。読めない形は空 */
export const parseShape = (json: string): Rings[] => {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((poly): poly is unknown[] => Array.isArray(poly))
    .map((poly) => poly
      .filter((ring): ring is number[] => Array.isArray(ring) && ring.length >= 8 && ring.every((v) => typeof v === 'number'))
      .map((ring) => Float64Array.from(ring)))
    .filter((rings) => rings.length > 0);
};
```

### backend-express/src/features/schoolDistrict/assign.ts（新規）
```ts
/**
 * v2.2.374 土地情報の物件に学校区（小学校区・中学校区）を付ける定時の処理。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 経緯度のある物件のうち、まだ付けていないもの（school_checked_at が空）を順に付ける。5分ごと・1回に MAX_PER_TICK 件まで。
 *   経緯度が変わったとき（geocode.ts）・住所が変わったとき（import.ts）・区域を入れ直したとき（cli/importSchoolDistrict.ts）に空に戻る。
 * ⚠️ 境目の近くとみなす距離は、点の精度で変える（RADIUS_BY_SOURCE）。町の中心（address）は広く、丁目・番地（detail）は狭く。
 * ⚠️ 区域がまだ1つも入っていないときは何もしない（全部「学校区なし」で付け終わったことにしないため）。
 * ⚠️ 区域の取り込み（CLI）と同じ時に動くと、途中までの区域で付けてしまう。BATCH 件ごとに区域の版を確かめ、変わっていたらその BATCH 件は付けなかったことにする（次の回に付け直す）。
 * ⚠️ 町の中心（address）で判定した物件は、広い町だと外れる（例 鹿児島市吉野町）。同じ町で丁目・番地（detail）まで分かった物件の学校区が
 *   2つ以上に分かれている町は、町の中心で判定した物件も school_near_boundary = 1（要確認）にする（flagSplitTowns。毎回）。
 * ⚠️ 1行ずつ主キーで書く（① は SQL_SAFE_UPDATES）。⚠️ 例外を外に出さない作り。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { execute, query } from '../../db/pool';
import { logger } from '../../utils/logger';
import { loadDistricts, lookupPoint, readVersion } from './store';

/** 境目の近くとみなす距離（メートル）。点の出どころ（estate_listing.geo_source）ごと */
export const RADIUS_BY_SOURCE: Record<string, number> = { site: 50, detail: 150, address: 300 };
const DEFAULT_RADIUS = 300;
export const radiusOf = (geoSource: string): number => RADIUS_BY_SOURCE[geoSource] ?? DEFAULT_RADIUS;

const BATCH = 1000;
const MAX_PER_TICK = 20_000;
const INTERVAL_MS = 5 * 60_000;

const jst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');

interface PendingRow extends RowDataPacket {
  id: number;
  lat: string;
  lng: string;
  geo_source: string;
}

/** 1回分。付けた件数を返す */
export const assignBatch = async (): Promise<number> => {
  let done = 0;
  while (done < MAX_PER_TICK) {
    const index = await loadDistricts();
    if (index.count === 0) return done;
    const rows = await query<PendingRow>(
      `SELECT id, lat, lng, geo_source FROM estate_listing
        WHERE school_checked_at IS NULL AND lat IS NOT NULL AND lng IS NOT NULL ORDER BY id LIMIT ${BATCH}`,
    );
    const now = jst();
    for (const r of rows) {
      const a = lookupPoint(index, Number(r.lat), Number(r.lng), radiusOf(r.geo_source));
      await execute(
        `UPDATE estate_listing SET elementary_school = ?, elementary_school_key = ?, junior_high_school = ?, junior_high_school_key = ?,
           school_near_boundary = ?, school_checked_at = ? WHERE id = ?`,
        [a.elementary?.name ?? '', a.elementary?.key ?? '', a.junior?.name ?? '', a.junior?.key ?? '', a.nearBoundary ? 1 : 0, now, r.id],
      );
    }
    if ((await readVersion()) !== index.version) {
      // 付けている間に区域が変わった（取り込みの途中）。この BATCH 件は次の回に付け直す
      for (const r of rows) await execute('UPDATE estate_listing SET school_checked_at = NULL WHERE id = ?', [r.id]);
      return done;
    }
    done += rows.length;
    if (rows.length < BATCH) break;
  }
  return done;
};

/**
 * 町の中で学校区が分かれている町（丁目・番地まで分かった物件から）の、町の中心で判定した物件を要確認にする。要確認にした件数を返す。
 * ⚠️ 主キーの条件（l.id > 0）を入れる（① は SQL_SAFE_UPDATES）。
 */
export const flagSplitTowns = async (): Promise<number> => {
  const r = await execute(
    `UPDATE estate_listing l
       JOIN (SELECT pref, city, town FROM estate_listing
              WHERE geo_source = 'detail' AND school_checked_at IS NOT NULL AND town <> ''
              GROUP BY pref, city, town
             HAVING COUNT(DISTINCT elementary_school_key) > 1 OR COUNT(DISTINCT junior_high_school_key) > 1) s
         ON s.pref = l.pref AND s.city = l.city AND s.town = l.town
        SET l.school_near_boundary = 1
      WHERE l.id > 0 AND l.geo_source = 'address' AND l.school_checked_at IS NOT NULL AND l.school_near_boundary = 0`,
  );
  return r.affectedRows;
};

let running = false;

export const startSchoolDistrictScheduler = (): void => {
  const tick = (): void => {
    if (running) return;
    running = true;
    assignBatch()
      .then(async (n) => {
        const flagged = await flagSplitTowns();
        if (n > 0 || flagged > 0) logger.info(`schoolDistrict: 物件 ${n} 件に学校区を付けました（町の中で学校区が分かれている町の ${flagged} 件を要確認に）`);
      })
      .catch((error: unknown) => logger.error('schoolDistrict: 学校区の付与に失敗しました', error))
      .finally(() => { running = false; });
  };
  setTimeout(tick, 60_000).unref();
  setInterval(tick, INTERVAL_MS).unref();
  logger.info('schoolDistrict: 土地情報の物件への学校区の付与を始めます（5分ごと）');
};
```

### backend-express/src/features/schoolDistrict/api.ts（新規）
```ts
/**
 * v2.2.374 学校区の GET 2本（gateway/registry.ts で登録。ログインしていれば誰でも）。
 *
 * ─────────────────────────────────────────────
 *   school_district_lookup  所在地（address）か経緯度（lat・lng）から小学校区・中学校区を引く
 *   school_district_shape   1つの学校区の範囲（地図に描く用。kind・key）
 *
 * ⚠️ 所在地は国土地理院の住所検索で経緯度にする（estateDb/geocode.ts の lookupAddress。控え estate_geocode を先に見る）。
 *   ⚠️ 控えに書くのは、町名の後ろに数字の無い所在地（町まで）だけ。数字のある所在地は geocode.ts の丁目・番地の控え（町より細かく当たらなければ緯度が空）
 *   と同じ鍵になるので、町までしか当たらなかった答えを書くと「細かい位置」と取り違えられる。数字のある所在地は、控えに緯度があるときだけ使い、無ければその場で問い合わせる。
 *   ⚠️ 答えが「都道府県＋市区町村」で始まらないものは使わない（別の町の学校区を返さないため）。都道府県から書いた所在地だけ受ける。
 * ⚠️ 精度（precision）：town＝町の中心／detail＝丁目・番地／point＝経緯度を渡された。境目の近く（nearBoundary）の距離は精度で変える。
 * ⚠️ 学校区のデータは国土数値情報（国土交通省）を加工したもの。おおよその範囲で、正式な通学区域は各市区町村の教育委員会に確かめる（画面に出す）。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { execute, query } from '../../db/pool';
import { lookupAddress } from '../estateDb/geocode';
import { splitAddress } from '../estateDb/normalize';
import { radiusOf } from './assign';
import { findDistrict, loadDistricts, lookupPoint, SCHOOL_KINDS, type SchoolKind } from './store';

const str = (v: unknown, max = 200): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const jst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
const bad = (message: string) => ({ httpStatus: 400, body: { status: 'error', message } });

interface CacheRow extends RowDataPacket { lat: string | null; lng: string | null; matched_title: string }

type Located = { lat: number; lng: number; matched: string; precision: 'town' | 'detail' } | null;

/** 所在地 → 経緯度（控えを先に見て、無ければ国土地理院に問い合わせる）。⚠️ 通信の失敗は例外 */
const locate = async (address: string, prefCity: string, town: string): Promise<Located> => {
  const hasDetail = /[0-9０-９]/.test(address.slice(prefCity.length + town.length));
  const [cached] = await query<CacheRow>('SELECT lat, lng, matched_title FROM estate_geocode WHERE address = ?', [address]);
  let answer: { lat: number; lng: number; title: string } | null;
  if (cached && cached.lat !== null && cached.lng !== null) {
    answer = { lat: Number(cached.lat), lng: Number(cached.lng), title: cached.matched_title };
  } else if (cached && !hasDetail) {
    answer = null;
  } else {
    answer = await lookupAddress(address, prefCity);
    if (!hasDetail) await execute(
      `INSERT INTO estate_geocode (address, lat, lng, matched_title, created_at) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE lat = VALUES(lat), lng = VALUES(lng), matched_title = VALUES(matched_title), created_at = VALUES(created_at)`,
      [address, answer?.lat ?? null, answer?.lng ?? null, answer?.title ?? '', jst()],
    );
  }
  if (!answer) return null;
  const tail = answer.title.slice(prefCity.length);
  return { lat: answer.lat, lng: answer.lng, matched: answer.title, precision: town !== '' && tail.startsWith(town) && tail.length > town.length ? 'detail' : 'town' };
};

/**
 * 所在地か経緯度から学校区を引く。
 * @example GET ?request=school_district_lookup&address=鹿児島県鹿児島市鴨池1丁目50番26
 * @example GET ?request=school_district_lookup&lat=31.5648&lng=130.5486
 */
export const runSchoolDistrictLookup = async (body: unknown) => {
  const p = (body ?? {}) as Record<string, unknown>;
  const address = str(p.address).replace(/\s+/g, '');
  const latText = str(p.lat, 20);
  const lngText = str(p.lng, 20);

  let point: { lat: number; lng: number; matched: string; precision: 'town' | 'detail' | 'point' };
  if (latText !== '' || lngText !== '') {
    const lat = Number(latText);
    const lng = Number(lngText);
    if (latText === '' || lngText === '' || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return bad('lat・lng が正しくありません');
    }
    point = { lat, lng, matched: '', precision: 'point' };
  } else {
    if (address === '') return bad('address（所在地）か lat・lng を指定してください');
    const { pref, city, town } = splitAddress(address, '');
    if (!/(都|道|府|県)$/.test(pref) || city === '') return bad('所在地は都道府県・市区町村から書いてください（例 鹿児島県鹿児島市鴨池1丁目）');
    let located: Located;
    try {
      located = await locate(address, pref + city, town);
    } catch {
      return { httpStatus: 502, body: { status: 'error', message: '住所の検索（国土地理院）に届きませんでした。少し待ってからもう一度試してください' } };
    }
    if (!located) return { httpStatus: 200, body: { status: 'ok', found: false, message: '所在地の位置が見つかりませんでした' } };
    point = located;
  }

  const index = await loadDistricts();
  const radius = point.precision === 'point' ? radiusOf('site') : radiusOf(point.precision === 'detail' ? 'detail' : 'address');
  const answer = lookupPoint(index, point.lat, point.lng, radius);
  return {
    httpStatus: 200,
    body: {
      status: 'ok',
      found: true,
      lat: point.lat,
      lng: point.lng,
      /** 国土地理院が当てた住所（経緯度を渡したときは空） */
      matched: point.matched,
      precision: point.precision,
      ...answer,
    },
  };
};

/** 1つの学校区の範囲。polygons は [多角形][輪][経度, 緯度, …] */
export const runSchoolDistrictShape = async (body: unknown) => {
  const p = (body ?? {}) as Record<string, unknown>;
  const kind = str(p.kind) as SchoolKind;
  const key = str(p.key, 60);
  if (!SCHOOL_KINDS.includes(kind) || key === '') return bad('kind（elementary・junior）と key を指定してください');
  const d = findDistrict(await loadDistricts(), kind, key);
  if (!d) return { httpStatus: 404, body: { status: 'error', message: '学校区が見つかりません' } };
  return {
    httpStatus: 200,
    body: {
      status: 'ok',
      district: {
        kind, key: d.key, name: d.name, cityName: d.cityName, caution: d.caution,
        bounds: { latMin: d.latMin, latMax: d.latMax, lngMin: d.lngMin, lngMax: d.lngMax },
        polygons: d.polygons.map((rings) => rings.map((ring) => Array.from(ring))),
      },
    },
  };
};
```

### backend-express/src/cli/importSchoolDistrict.ts（新規）
```ts
/**
 * v2.2.374 学校区の区域（国土数値情報 A27 小学校区・A32 中学校区。令和5年度）を school_district に入れる。
 *
 * 使い方
 *   本番（② VPS。dist にビルド済み）:
 *     dcp exec express-api node dist/cli/importSchoolDistrict.js --pref 40,41,43,44,45,46
 *   ローカル開発（tsx で直接）:
 *     docker exec dashboard-express-api-1 npx tsx src/cli/importSchoolDistrict.ts --pref 46
 *   手元の zip から（ダウンロードしない。--dir に A27-23_46_GML.zip・A32-23_46_GML.zip を置く）:
 *     ... importSchoolDistrict.ts --pref 46 --dir /tmp/school
 *
 * ─────────────────────────────────────────────
 * ⚠️ 国土数値情報のサイト（nlftp.mlit.go.jp）から都道府県ごとの zip を読み、中の GeoJSON だけを使う（1県 30MB 前後×2）。
 * ⚠️ 形は間引いて（TOLERANCE 度＝約5m。元のデータの位置の誤差は標準偏差 25m）小数5桁に丸めて入れる。
 * ⚠️ 同じ県・同じ種類の行は消して入れ直す。入れ終わったら、その県の物件の学校区を付け直す（school_checked_at を空に。assign.ts が拾う）。
 * ⚠️ 利用条件（国土数値情報の「市区町村ごとの利用条件」R5）で商用利用ができない市区町村は入れない（EXCLUDED。2026-12-10 利用者の判断）。
 *   ⚠️ 「目安」などの断り書きのある市区町村は、断り書きを caution に入れる（CAUTION）。
 *   ⚠️ どちらも九州（40〜46）の分だけ調べてある。ほかの県を入れるときは、利用条件の表を確かめてから EXCLUDED・CAUTION を足し、PREF_NAMES に入れる。
 * ⚠️ 形は 64KB を超えるので executeLarge で書く（mysql2 の不具合。db/pool.ts）。そのため1県ずつ、トランザクションにはしない
 *   （途中で落ちたら、もう一度同じコマンドを流せば入れ直せる）。
 * ─────────────────────────────────────────────
 */
import { inflateRawSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { RowDataPacket } from 'mysql2/promise';
import { closePool, execute, executeLarge, query } from '../db/pool';
import { splitAddress } from '../features/estateDb/normalize';
import { simplifyRing } from '../features/schoolDistrict/geometry';
import type { SchoolKind } from '../features/schoolDistrict/store';

const DATA_YEAR = '2023';
const BASE_URL = 'https://nlftp.mlit.go.jp/ksj/gml/data';
/** 種類 → 国土数値情報の番号（A27 小学校区・A32 中学校区）と年度の付いた名前 */
const DATASETS: Record<SchoolKind, { id: string; prefix: string }> = {
  elementary: { id: 'A27', prefix: 'A27-23' },
  junior: { id: 'A32', prefix: 'A32-23' },
};
/** 間引きの幅（度）。約5m */
const TOLERANCE = 0.00005;
const DIGITS = 5;

/** 利用条件を確かめた県（九州） */
const PREF_NAMES: Record<string, string> = {
  '40': '福岡県', '41': '佐賀県', '42': '長崎県', '43': '熊本県', '44': '大分県', '45': '宮崎県', '46': '鹿児島県',
};

/**
 * 入れない市区町村（国土数値情報「市区町村ごとの利用条件」R5 で、商用利用不可・公開不可のもの）。
 * ⚠️ 社内の営業に使うのも商用にあたるとみて入れない（2026-12-10 利用者の判断）。
 */
const EXCLUDED: Record<string, { kinds: SchoolKind[]; reason: string }> = {
  '40228': { kinds: ['elementary', 'junior'], reason: '朝倉市：商用利用・再配布不可' },
  '43404': { kinds: ['elementary', 'junior'], reason: '菊陽町：商用利用不可' },
  '45201': { kinds: ['elementary', 'junior'], reason: '宮崎市：商用利用・再配布不可' },
  '42210': { kinds: ['elementary'], reason: '壱岐市：小学校区は公開不可' },
};

/** 市区町村の断り書き（同じ表の「特記条件詳細」）。⚠️ 宇美町の電話番号は載せない（画面に出すため） */
const CAUTION: Record<string, string> = {
  '40220': '宗像市：概要です。詳しくは宗像市教育委員会に確かめてください。',
  '40341': '宇美町：目安です。必ず宇美町教育委員会に確かめてください。',
  '44201': '大分市：校区境・開発中の地域などは正確でない場合があります。',
  '44205': '佐伯市：校区境は正確でない場合があります。',
};

const jst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');

const arg = (name: string): string | undefined => {
  const index = process.argv.indexOf(`--${name}`);
  if (index !== -1 && process.argv[index + 1] !== undefined) return process.argv[index + 1];
  const inline = process.argv.find((a) => a.startsWith(`--${name}=`));
  return inline?.split('=').slice(1).join('=');
};

function fail(message: string): never {
  console.error(`エラー: ${message}`);
  process.exit(1);
}

/** zip の中から名前が suffix で終わるファイルを1つ取り出す（中央ディレクトリを読む。⚠️ 無圧縮と deflate だけ） */
const extractFromZip = (zip: Buffer, suffix: string): Buffer => {
  let eocd = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 65_557); i--) {
    if (zip.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('zip の終わりの記録が見つかりません');
  const entries = zip.readUInt16LE(eocd + 10);
  let p = zip.readUInt32LE(eocd + 16);
  for (let n = 0; n < entries; n++) {
    if (zip.readUInt32LE(p) !== 0x02014b50) throw new Error('zip の中央ディレクトリが読めません');
    const method = zip.readUInt16LE(p + 10);
    const compressedSize = zip.readUInt32LE(p + 20);
    const nameLength = zip.readUInt16LE(p + 28);
    const extraLength = zip.readUInt16LE(p + 30);
    const commentLength = zip.readUInt16LE(p + 32);
    const localOffset = zip.readUInt32LE(p + 42);
    const name = zip.subarray(p + 46, p + 46 + nameLength).toString('utf8');
    if (name.endsWith(suffix)) {
      const dataStart = localOffset + 30 + zip.readUInt16LE(localOffset + 26) + zip.readUInt16LE(localOffset + 28);
      const data = zip.subarray(dataStart, dataStart + compressedSize);
      if (method === 0) return Buffer.from(data);
      if (method === 8) return inflateRawSync(data);
      throw new Error(`zip の圧縮の形（${method}）に対応していません`);
    }
    p += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error(`zip の中に ${suffix} がありません`);
};

const readZip = async (kind: SchoolKind, pref: string, dir: string | undefined): Promise<Buffer> => {
  const file = `${DATASETS[kind].prefix}_${pref}_GML.zip`;
  if (dir) return readFile(path.join(dir, file));
  const url = `${BASE_URL}/${DATASETS[kind].id}/${DATASETS[kind].prefix}/${file}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(300_000) });
  if (!res.ok) throw new Error(`${url} を読めません（HTTP ${res.status}）`);
  return Buffer.from(await res.arrayBuffer());
};

interface Feature {
  properties?: Record<string, string | null>;
  geometry?: { type: string; coordinates: unknown } | null;
}

/** 1つの学校区（同じ学校の飛び地はまとめる） */
interface Row {
  key: string;
  lgCode: string;
  schoolCode: string;
  name: string;
  founder: string;
  address: string;
  polygons: number[][][];
  points: number;
  latMin: number;
  latMax: number;
  lngMin: number;
  lngMax: number;
}

const round = (v: number): number => Number(v.toFixed(DIGITS));

/** GeoJSON の Polygon・MultiPolygon を [多角形][輪][[経度, 緯度]] に */
const polygonsOf = (geometry: Feature['geometry']): number[][][][] => {
  if (!geometry) return [];
  if (geometry.type === 'Polygon') return [geometry.coordinates as number[][][]];
  if (geometry.type === 'MultiPolygon') return geometry.coordinates as number[][][][];
  return [];
};

interface LgRow extends RowDataPacket { code5: string; city_name: string }

const importKind = async (kind: SchoolKind, pref: string, dir: string | undefined, cityByCode: Map<string, string>) => {
  const p = DATASETS[kind].id;
  const zip = await readZip(kind, pref, dir);
  const geojson = JSON.parse(extractFromZip(zip, '.geojson').toString('utf8')) as { features?: Feature[] };
  const rows = new Map<string, Row>();
  const excluded = new Map<string, number>();
  let sourcePoints = 0;

  for (const f of geojson.features ?? []) {
    const props = f.properties ?? {};
    const lgCode = String(props[`${p}_001`] ?? '').trim();
    const schoolCode = String(props[`${p}_003`] ?? '').trim();
    const name = String(props[`${p}_004`] ?? '').trim();
    if (!lgCode.startsWith(pref) || name === '') continue;
    const ex = EXCLUDED[lgCode];
    if (ex && ex.kinds.includes(kind)) {
      excluded.set(ex.reason, (excluded.get(ex.reason) ?? 0) + 1);
      continue;
    }
    const key = schoolCode || `${lgCode}:${name}`;
    const row = rows.get(key) ?? {
      key, lgCode, schoolCode, name,
      founder: String(props[`${p}_002`] ?? '').trim(),
      address: String(props[`${p}_005`] ?? '').trim(),
      polygons: [], points: 0, latMin: 90, latMax: -90, lngMin: 180, lngMax: -180,
    };
    for (const poly of polygonsOf(f.geometry)) {
      const rings = poly.map((ring) => {
        sourcePoints += ring.length;
        const flat: number[] = [];
        for (const [lng, lat] of simplifyRing(ring, TOLERANCE)) {
          flat.push(round(lng), round(lat));
          row.latMin = Math.min(row.latMin, lat);
          row.latMax = Math.max(row.latMax, lat);
          row.lngMin = Math.min(row.lngMin, lng);
          row.lngMax = Math.max(row.lngMax, lng);
        }
        row.points += flat.length / 2;
        return flat;
      });
      if (rings.length > 0 && rings[0].length >= 8) row.polygons.push(rings);
    }
    if (row.polygons.length > 0) rows.set(key, row);
  }

  // 入れ直す（⚠️ 主キーを条件に入れる：① は SQL_SAFE_UPDATES）
  await execute('DELETE FROM school_district WHERE id > 0 AND pref_code = ? AND kind = ?', [pref, kind]);
  const now = jst();
  let bytes = 0;
  let points = 0;
  for (const r of rows.values()) {
    const shape = JSON.stringify(r.polygons);
    bytes += shape.length;
    points += r.points;
    const cityName = splitAddress(r.address, '').city || cityByCode.get(r.lgCode) || '';
    await executeLarge(
      `INSERT INTO school_district (kind, district_key, pref_code, lg_code, city_name, school_code, school_name, founder, school_address, caution,
         lat_min, lat_max, lng_min, lng_max, shape, point_count, data_year, imported_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE pref_code = VALUES(pref_code), lg_code = VALUES(lg_code), city_name = VALUES(city_name), school_code = VALUES(school_code),
         school_name = VALUES(school_name), founder = VALUES(founder), school_address = VALUES(school_address), caution = VALUES(caution),
         lat_min = VALUES(lat_min), lat_max = VALUES(lat_max), lng_min = VALUES(lng_min), lng_max = VALUES(lng_max), shape = VALUES(shape),
         point_count = VALUES(point_count), data_year = VALUES(data_year), imported_at = VALUES(imported_at)`,
      [kind, r.key, pref, r.lgCode, cityName, r.schoolCode, r.name.slice(0, 100), r.founder.slice(0, 50), r.address.slice(0, 255),
        CAUTION[r.lgCode] ?? '', r.latMin, r.latMax, r.lngMin, r.lngMax, shape, r.points, DATA_YEAR, now],
    );
  }
  return { districts: rows.size, sourcePoints, points, bytes, excluded };
};

const main = async (): Promise<void> => {
  const prefs = (arg('pref') ?? '').split(',').map((s) => s.trim()).filter((s) => s !== '');
  const dir = arg('dir');
  if (prefs.length === 0) fail('--pref に都道府県コード（2桁。例 46 か 40,41,43）を指定してください');
  const unknown = prefs.filter((p) => PREF_NAMES[p] === undefined);
  if (unknown.length > 0) {
    fail(`${unknown.join(',')} は利用条件を確かめていない県です（確かめてあるのは 40〜46）。importSchoolDistrict.ts の EXCLUDED・CAUTION を足してから PREF_NAMES に入れてください`);
  }

  const lg = await query<LgRow>("SELECT LEFT(code, 5) AS code5, city_name FROM lg_code WHERE city_name <> ''");
  const cityByCode = new Map(lg.map((r) => [r.code5, r.city_name]));

  for (const pref of prefs) {
    for (const kind of ['elementary', 'junior'] as const) {
      const started = Date.now();
      const r = await importKind(kind, pref, dir, cityByCode);
      console.log(
        `${PREF_NAMES[pref]} ${kind === 'elementary' ? '小学校区' : '中学校区'}: ${r.districts} 区域・点 ${r.sourcePoints.toLocaleString()} → ${r.points.toLocaleString()}` +
          `・${(r.bytes / 1024 / 1024).toFixed(1)}MB（${((Date.now() - started) / 1000).toFixed(0)}秒）`,
      );
      for (const [reason, n] of r.excluded) console.log(`  入れなかった: ${reason}（${n} 区域）`);
    }
    // その県の物件の学校区を付け直す（② の assign.ts が5分ごとに拾う）
    const reset = await execute('UPDATE estate_listing SET school_checked_at = NULL WHERE id > 0 AND pref = ?', [PREF_NAMES[pref]]);
    console.log(`  ${PREF_NAMES[pref]} の物件 ${reset.affectedRows.toLocaleString()} 件の学校区を付け直します（5分ごとに順に）`);
  }
};

main()
  .catch((error: unknown) => {
    console.error('学校区の取り込みに失敗しました', error);
    process.exitCode = 1;
  })
  .finally(() => {
    void closePool();
  });
```

### backend-express/src/features/nexusApi.ts（新規）
```ts
import { timingSafeEqual } from 'node:crypto';
import { type Request, type Response, Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env';
import { query } from '../db/pool';
import { logger } from '../utils/logger';

/**
 * Nexus（https://nexus.kh-group.jp/）に顧客・担当営業を渡す API（v2.2.374。① の index.php を ② に移したもの）。⚠️ 読むだけ。
 *
 *   GET /api/nexus?列名=値&列名=値…   … 鍵で決まる表の行（SELECT *）を、指定した列の値が一致するものに絞って返す
 *
 * ─────────────────────────────────────────────
 * ⚠️ どの表を読むかは Authorization ヘッダーの鍵で決まる（index.php と同じ）。値は ② VPS の .env.prod：
 *   NEXUS_API_KEY_NEXUS  … 表 nexus（2025/7 の顧客の写し）
 *   NEXUS_API_KEY_STAFF  … 表 staff_list（担当営業）
 *   NEXUS_API_KEY_MASTER … 表 master_data（注文の顧客DB）
 *   ⚠️ 鍵は `Authorization: <鍵>`（index.php と同じ）と `Authorization: Bearer <鍵>` のどちらでも受ける。⚠️ URL（?key=）では受けない。
 *   ⚠️ 未設定の鍵の表は読めない（全部 401。開きっぱなしにしない）。⚠️ 鍵はリポジトリに書かない。
 * ⚠️ 絞り込み：表の**どの列でも** `?列名=値` で一致する行に絞れる（v2.2.374〜。index.php は決まった列だけだった）。複数は AND。
 *   ⚠️ 列名は実物の列（SHOW COLUMNS。COLUMNS_TTL_MS ごとに読み直す）と照らし、無い列名・空の値は無視する（index.php と同じ）。
 *   ⚠️ そのため列名を書き間違えると、その条件が無いのと同じになる。条件が1つも無ければ index.php と同じく表の全行を返す。
 * ⚠️ 返す形は index.php と同じ：行の配列（列はすべて）。値は文字列（PDO と同じ。NULL は null）。
 * ⚠️ CORS は NEXUS_API_ORIGINS（既定 https://nexus.kh-group.jp）だけに付ける。⚠️ app.ts で全体の CORS より前に置く。
 * ⚠️ ① のゲートウェイは通さない（express_proxy.php の許可リストには入れない）。
 * ⚠️ DB のエラーの文面は返さない（index.php は返していた）。ログにだけ残す。
 * ─────────────────────────────────────────────
 */

const PATH = '/api/nexus';
const COLUMNS_TTL_MS = 10 * 60_000;

/** 鍵 → 表（⚠️ SQL に直接書くので、この定数以外の表名を入れない） */
const TABLES = [
  { table: 'nexus', key: () => env.nexusApiKeys.nexus },
  { table: 'staff_list', key: () => env.nexusApiKeys.staff },
  { table: 'master_data', key: () => env.nexusApiKeys.master },
] as const;
type Table = (typeof TABLES)[number]['table'];

/** ヘッダーの鍵（Bearer は外す） */
const keyOf = (header: string | undefined): string => (header ?? '').trim().replace(/^Bearer\s+/i, '');

const same = (a: string, b: string): boolean => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** 鍵に合う表（無ければ null）。⚠️ 未設定（空）の鍵には合わせない */
const tableOf = (header: string | undefined): Table | null => {
  const key = keyOf(header);
  if (key === '') return null;
  return TABLES.find((t) => t.key() !== '' && same(key, t.key()))?.table ?? null;
};

interface ColumnRow extends RowDataPacket { Field: string }
const columnCache = new Map<Table, { at: number; columns: Set<string> }>();

/** 表の列名（⚠️ information_schema は ① では使えないので SHOW COLUMNS） */
const columnsOf = async (table: Table): Promise<Set<string>> => {
  const hit = columnCache.get(table);
  if (hit && Date.now() - hit.at < COLUMNS_TTL_MS) return hit.columns;
  const rows = await query<ColumnRow>(`SHOW COLUMNS FROM \`${table}\``);
  const columns = new Set(rows.map((r) => r.Field));
  columnCache.set(table, { at: Date.now(), columns });
  return columns;
};

/** 値を PDO と同じ文字列に（NULL は null） */
const toText = (v: unknown): string | null => {
  if (v === null || v === undefined) return null;
  if (Buffer.isBuffer(v)) return v.toString('utf8');
  return String(v);
};

/** 同じ IP から1分に60回まで（鍵の総当たりを遅らせる。⚠️ 違う鍵も数える） */
const limiter = rateLimit({
  windowMs: 60_000,
  limit: 60,
  keyGenerator: (req: Request): string => ipKeyGenerator(req.ip ?? 'unknown'),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    logger.warn(`nexus api: 回数の上限 ip=${req.ip ?? ''}`);
    res.status(429).json({ status: 'error', message: '1分に60回までです。少し待ってから送ってください。' });
  },
});

/** Nexus の画面から読むときの CORS（許したオリジンだけ） */
const cors = (req: Request, res: Response): void => {
  const origin = req.get('origin') ?? '';
  if (origin !== '' && env.nexusApiOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  }
};

export const createNexusApiRouter = (): Router => {
  const router = Router();
  const missing = TABLES.filter((t) => t.key() === '').map((t) => t.table);
  if (missing.length > 0) logger.warn(`nexus api: 鍵が未設定のため読めない表 ${missing.join(', ')}（NEXUS_API_KEY_*）`);

  router.options(PATH, (req: Request, res: Response) => {
    cors(req, res);
    res.status(204).end();
  });

  router.get(PATH, limiter, async (req: Request, res: Response) => {
    cors(req, res);
    res.setHeader('Cache-Control', 'no-store');
    const table = tableOf(req.get('authorization'));
    if (table === null) {
      logger.warn(`nexus api: 鍵が違う・無い ip=${req.ip ?? ''}`);
      res.status(401).json({ status: 'error', message: '認証エラー' });
      return;
    }
    try {
      const columns = await columnsOf(table);
      const conds: string[] = [];
      const params: string[] = [];
      for (const [name, raw] of Object.entries(req.query)) {
        // ⚠️ 同じ列を2回書いたときは最初の値。⚠️ 文字列でない（?a[b]=…）・空の値・無い列は無視する
        const value = Array.isArray(raw) ? raw[0] : raw;
        if (typeof value !== 'string' || value === '' || !columns.has(name)) continue;
        conds.push(`\`${name}\` = ?`);
        params.push(value);
      }
      const rows = await query<RowDataPacket>(
        `SELECT * FROM \`${table}\`${conds.length > 0 ? ` WHERE ${conds.join(' AND ')}` : ''}`,
        params,
      );
      logger.info(`nexus api: ${table} ip=${req.ip ?? ''} conds=${conds.length} count=${rows.length}`);
      res.json(rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, toText(v)]))));
    } catch (error) {
      logger.error(`nexus api: ${table} の読み込みに失敗しました`, error);
      res.status(500).json({ status: 'error', message: 'データベースエラー' });
    }
  });

  return router;
};
```

### 差分（list.ts・geocode.ts・import.ts・app.ts・server.ts・env.ts・pool.ts・registry.ts・express_proxy.php・db.php・maskRules.ts・Estate.tsx・EstateMap.tsx・EstateTable.tsx・estateTypes.ts・docker-compose.yml・docker-compose.prod.yml）
```diff
diff --git a/backend-express/src/app.ts b/backend-express/src/app.ts
index ad2dc1645..e68a6c281 100644
--- a/backend-express/src/app.ts
+++ b/backend-express/src/app.ts
@@ -11,6 +11,7 @@ import { features } from './features';
 import { createTrackingPublicRouter } from './features/tracking/publicRouter';
 import { createTrackingExportRouter } from './features/trackingExport/router';
 import { createKaeruEstateApiRouter } from './features/kaeruEstateApi';
+import { createNexusApiRouter } from './features/nexusApi';
 import { createGatewayRouter } from './gateway';
 import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
 import { requestContext } from './middlewares/requestContext';
@@ -84,6 +85,14 @@ export const createApp = (): BuiltApp => {
   // ---------------------------------------------------------------
   app.use(createKaeruEstateApiRouter());
 
+  // ---------------------------------------------------------------
+  // 1-5. Nexus に顧客・担当営業を渡す API（v2.2.374。GET /api/nexus。① の index.php を移したもの）
+  //
+  //   ⚠️ 鍵（Authorization。NEXUS_API_KEY_*）で読む表が決まる。⚠️ 全体の CORS より前に置く（CORS は Nexus のオリジンだけ）。
+  //   ⚠️ このパス以外は素通しする（features/nexusApi.ts）。
+  // ---------------------------------------------------------------
+  app.use(createNexusApiRouter());
+
   // ---------------------------------------------------------------
   // 2. CORS
   //    React開発サーバー（別オリジン）から叩けるようにする。
diff --git a/backend-express/src/config/env.ts b/backend-express/src/config/env.ts
index d428364c4..e0472cf8f 100644
--- a/backend-express/src/config/env.ts
+++ b/backend-express/src/config/env.ts
@@ -290,6 +290,24 @@ export const env = {
    */
   kaeruPropertyApiKey: (process.env.KAERU_PROPERTY_API_KEY ?? '').trim(),
 
+  /**
+   * Nexus に顧客・担当営業を渡す API（GET /api/nexus。v2.2.374。features/nexusApi.ts。① の index.php を移したもの）の鍵。
+   *
+   * ⚠️ 鍵ごとに読む表が決まる（nexus・staff_list・master_data）。値は index.php と同じものを入れる（Nexus 側は URL を変えるだけ）。
+   * ⚠️ **未設定の鍵の表は読めない**（素通しにしない）。⚠️ requireEnv にはしない（他の機能まで止めないため）。
+   * ⚠️ 設定先は ② VPS の .env.prod のみ。⚠️ **リポジトリに書かないこと。** ⚠️ docker-compose.prod.yml の environment: にも書く。
+   */
+  nexusApiKeys: {
+    nexus: (process.env.NEXUS_API_KEY_NEXUS ?? '').trim(),
+    staff: (process.env.NEXUS_API_KEY_STAFF ?? '').trim(),
+    master: (process.env.NEXUS_API_KEY_MASTER ?? '').trim(),
+  },
+  /** Nexus の画面から読むときに CORS を許すオリジン（カンマ区切り。既定 https://nexus.kh-group.jp） */
+  nexusApiOrigins: (process.env.NEXUS_API_ORIGINS ?? 'https://nexus.kh-group.jp')
+    .split(',')
+    .map((s) => s.trim())
+    .filter((s) => s !== ''),
+
   /**
    * 「Claudeによる分析」（v2.2.217）が使う Anthropic の API キー。
    *
diff --git a/backend-express/src/db/pool.ts b/backend-express/src/db/pool.ts
index 03d9435d1..2c10f62a0 100644
--- a/backend-express/src/db/pool.ts
+++ b/backend-express/src/db/pool.ts
@@ -101,7 +101,7 @@ export const execute = async (
  * ⚠️⚠️ **使う場所を増やさないこと。**
  *   ⚠️ プリペアドのほうが速く、型も厳密である。
  *   ⚠️ ⚠️ **「64KBを超えうる値を書く」ところだけ**に留める。
- *     ⚠️ 現状は分析レポートのHTML（features/analysis/report.ts）のみ。
+ *     ⚠️ 現状は分析レポートのHTML（features/analysis/report.ts）と、学校区の区域の形（cli/importSchoolDistrict.ts。v2.2.374）のみ。
  *
  * ⚠️ mysql2 を上げたときは ⚠️ **この関数が要らなくなったか確かめること。**
  * ─────────────────────────────────────────────
diff --git a/backend-express/src/features/analytics/maskRules.ts b/backend-express/src/features/analytics/maskRules.ts
index 335622248..708f7a22d 100644
--- a/backend-express/src/features/analytics/maskRules.ts
+++ b/backend-express/src/features/analytics/maskRules.ts
@@ -81,7 +81,7 @@ export const BUSINESS_TABLES: ReadonlySet<string> = new Set([
   'land_report', 'land_review', 'land_setting', 'land_source', 'land_stock', 'land_target', 'land_vendor',
   'last_click_medium', 'lg_code', 'loan_plan_rate', 'loan_product', 'loan_rate', 'medium_kaeru', 'medium_list', 'medium_resale',
   'menu_item', 'meta_ad_daily', 'meta_ad_items', 'meta_ads', 'ownershouse', 'pg_estate_info', 'population', 'property_db', 'property_list_kaeru',
-  'registered_estate', 'satbase_property', 'satbase_property_flag', 'section_list', 'shop_list', 'shop_list_accounting',
+  'registered_estate', 'satbase_property', 'satbase_property_flag', 'school_district', 'section_list', 'shop_list', 'shop_list_accounting',
   'spreadSheet', 'staff', 'staff_count', 'staff_list', 'staffcontract', 'suumo_property', 'suumo_resale_summary',
   'table_definition', 'tracking_sites', 'trade_area', 'update_log',
 ]);
diff --git a/backend-express/src/features/estateDb/geocode.ts b/backend-express/src/features/estateDb/geocode.ts
index ea9d9a76a..65d29a1df 100644
--- a/backend-express/src/features/estateDb/geocode.ts
+++ b/backend-express/src/features/estateDb/geocode.ts
@@ -9,6 +9,10 @@
  * ⚠️ 答えの住所（title）が「都道府県＋市区町村」で始まらないものは使わない（別の町に点を立てないため）。
  * ⚠️ 通信の失敗は控えに入れない（次の回にまた問い合わせる）。⚠️ 例外を外に出さない作り。
  * ⚠️ ESTATE_GEOCODE=off で止められる（ローカルの試験用。本番では設定しない）。
+ * ⚠️ v2.2.374 町の中心を付け終わったら（問い合わせる町が無い回だけ）、所在地に丁目・番地の数字がある物件を「丁目・番地まで」で問い合わせ直す
+ *   （学校区の判定のため。refineDetailBatch）。答えが町より細かいとき（町名の後ろまで当たったとき）だけ使い、geo_source = 'detail' にする。
+ *   ⚠️ 町より細かく当たらなかった住所も控えに入れる（lat・lng は空。もう問い合わせない）。
+ * ⚠️ v2.2.374 経緯度を付けたら学校区を付け直す（school_checked_at を空に。schoolDistrict/assign.ts が拾う）。
  * ─────────────────────────────────────────────
  */
 import type { RowDataPacket } from 'mysql2/promise';
@@ -22,6 +26,8 @@ const GAP_MS = 1100;
 const BATCH = 30;
 /** 定時の間隔 */
 const INTERVAL_MS = 5 * 60_000;
+/** v2.2.374 1回に丁目・番地で問い合わせ直す住所の数（1秒に1件で約4分。5分ごとの回に収まる） */
+const DETAIL_BATCH = 200;
 const TIMEOUT_MS = 10_000;
 
 const jst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
@@ -49,7 +55,7 @@ export const lookupAddress = async (address: string, prefCity: string): Promise<
 const applyCached = async (): Promise<number> => {
   const result = await execute(
     `UPDATE estate_listing l JOIN estate_geocode g ON g.address = CONCAT(l.pref, l.city, l.town)
-        SET l.lat = g.lat, l.lng = g.lng, l.geo_source = 'address'
+        SET l.lat = g.lat, l.lng = g.lng, l.geo_source = 'address', l.school_checked_at = NULL
       WHERE l.geo_source = 'none' AND l.town <> '' AND g.lat IS NOT NULL`,
   );
   return result.affectedRows;
@@ -87,6 +93,116 @@ export const geocodeBatch = async (): Promise<{ looked: number; found: number; a
   return { looked, found, applied };
 };
 
+/**
+ * v2.2.374 丁目・番地まで付けた問い合わせの住所。使えないときは ''。
+ * ⚠️ 所在地（表示のまま）から都道府県・市区町村を外し、町名で始まり、町名の後ろに数字がある（丁目・番地）ときだけ。
+ * ⚠️ かっこ書き・「、他」などの後ろは捨てる（例 `草牟田２丁目3873番56(…区画整理…)` → `鹿児島県鹿児島市草牟田２丁目3873番56`）。
+ */
+export const detailQuery = (raw: string, pref: string, city: string, town: string): string => {
+  if (!pref || !city || !town) return '';
+  let s = raw.replace(/\s+/g, '');
+  if (s.startsWith(pref)) s = s.slice(pref.length);
+  if (!s.startsWith(city)) return '';
+  const rest = s.slice(city.length).split(/[（(、,，・]|他|外|ほか|付近|周辺/)[0];
+  if (!rest.startsWith(town) || !/[0-9０-９]/.test(rest.slice(town.length))) return '';
+  const q = pref + city + rest;
+  return q.length <= 200 ? q : '';
+};
+
+/** v2.2.374 答えが町より細かいか（「都道府県＋市区町村＋町名」の後ろまで当たったか） */
+const finerThanTown = (title: string, prefCity: string, town: string): boolean => {
+  const tail = title.slice(prefCity.length);
+  return tail.startsWith(town) && tail.length > town.length;
+};
+
+interface DetailRow extends RowDataPacket {
+  id: number;
+  address_raw: string;
+  pref: string;
+  city: string;
+  town: string;
+}
+interface CacheRow extends RowDataPacket {
+  address: string;
+  lat: string | null;
+  lng: string | null;
+}
+
+/** v2.2.374 控えにある丁目・番地の経緯度を物件に写す。写した件数 */
+const applyDetail = async (targets: Array<{ id: number; key: string }>): Promise<number> => {
+  const keys = [...new Set(targets.map((t) => t.key))];
+  const found = new Map<string, { lat: string; lng: string }>();
+  for (let i = 0; i < keys.length; i += 500) {
+    const chunk = keys.slice(i, i + 500);
+    const rows = await query<CacheRow>(
+      `SELECT address, lat, lng FROM estate_geocode WHERE address IN (${chunk.map(() => '?').join(', ')}) AND lat IS NOT NULL`,
+      chunk,
+    );
+    for (const r of rows) if (r.lat !== null && r.lng !== null) found.set(r.address, { lat: r.lat, lng: r.lng });
+  }
+  let applied = 0;
+  for (const t of targets) {
+    const hit = found.get(t.key);
+    if (!hit) continue;
+    // ⚠️ geo_source が address のままのときだけ（その間に住所が変わって none に戻った物件には付けない）
+    const r = await execute(
+      `UPDATE estate_listing SET lat = ?, lng = ?, geo_source = 'detail', school_checked_at = NULL WHERE id = ? AND geo_source = 'address'`,
+      [hit.lat, hit.lng, t.id],
+    );
+    applied += r.affectedRows;
+  }
+  return applied;
+};
+
+/** v2.2.374 1回分：町の中心の物件のうち丁目・番地の分かるものを、DETAIL_BATCH 件の住所まで問い合わせ直す */
+export const refineDetailBatch = async (): Promise<{ looked: number; found: number; applied: number }> => {
+  const rows = await query<DetailRow>(
+    `SELECT id, address_raw, pref, city, town FROM estate_listing
+      WHERE geo_source = 'address' AND address_raw REGEXP '[0-9０-９]'`,
+  );
+  const targets = rows
+    .map((r) => ({ id: r.id, key: detailQuery(r.address_raw, r.pref, r.city, r.town), prefCity: r.pref + r.city, town: r.town }))
+    .filter((t) => t.key !== '');
+  if (targets.length === 0) return { looked: 0, found: 0, applied: 0 };
+
+  // 控えに無い住所だけ問い合わせる
+  const keys = [...new Set(targets.map((t) => t.key))];
+  const known = new Set<string>();
+  for (let i = 0; i < keys.length; i += 500) {
+    const chunk = keys.slice(i, i + 500);
+    const cached = await query<CacheRow>(`SELECT address FROM estate_geocode WHERE address IN (${chunk.map(() => '?').join(', ')})`, chunk);
+    cached.forEach((c) => known.add(c.address));
+  }
+  const seen = new Set<string>();
+  const pending = targets.filter((t) => {
+    if (known.has(t.key) || seen.has(t.key)) return false;
+    seen.add(t.key);
+    return true;
+  }).slice(0, DETAIL_BATCH);
+  let looked = 0;
+  let found = 0;
+  for (const [i, t] of pending.entries()) {
+    if (i > 0) await sleep(GAP_MS);
+    let answer: GeoAnswer;
+    try {
+      answer = await lookupAddress(t.key, t.prefCity);
+    } catch (error) {
+      logger.warn(`estateGeocode: 丁目・番地の検索に失敗しました（次の回にまた試します）: ${(error as Error).message}`);
+      break;
+    }
+    looked += 1;
+    const fine = answer !== null && finerThanTown(answer.title, t.prefCity, t.town);
+    if (fine) found += 1;
+    await execute(
+      `INSERT INTO estate_geocode (address, lat, lng, matched_title, created_at) VALUES (?, ?, ?, ?, ?)
+       ON DUPLICATE KEY UPDATE lat = VALUES(lat), lng = VALUES(lng), matched_title = VALUES(matched_title), created_at = VALUES(created_at)`,
+      [t.key, fine ? answer!.lat : null, fine ? answer!.lng : null, answer?.title ?? '', jst()],
+    );
+  }
+  const applied = await applyDetail(targets);
+  return { looked, found, applied };
+};
+
 let running = false;
 
 export const startEstateGeocodeScheduler = (): void => {
@@ -98,7 +214,13 @@ export const startEstateGeocodeScheduler = (): void => {
     if (running) return;
     running = true;
     geocodeBatch()
-      .then((r) => { if (r.looked > 0 || r.applied > 0) logger.info(`estateGeocode: 住所 ${r.looked} 件を検索（見つかった ${r.found} 件）・物件 ${r.applied} 件に経緯度を付けました`); })
+      .then(async (r) => {
+        if (r.looked > 0 || r.applied > 0) logger.info(`estateGeocode: 住所 ${r.looked} 件を検索（見つかった ${r.found} 件）・物件 ${r.applied} 件に経緯度を付けました`);
+        // v2.2.374 町の中心で問い合わせる住所が無かった回だけ、丁目・番地で問い合わせ直す（町の中心を先に付けきる）
+        if (r.looked > 0) return;
+        const d = await refineDetailBatch();
+        if (d.looked > 0 || d.applied > 0) logger.info(`estateGeocode: 丁目・番地 ${d.looked} 件を検索（町より細かく当たった ${d.found} 件）・物件 ${d.applied} 件の位置を細かくしました`);
+      })
       .catch((error: unknown) => logger.error('estateGeocode: 経緯度の付与に失敗しました', error))
       .finally(() => { running = false; });
   };
diff --git a/backend-express/src/features/estateDb/import.ts b/backend-express/src/features/estateDb/import.ts
index 3e727e9fb..a5093aaa1 100644
--- a/backend-express/src/features/estateDb/import.ts
+++ b/backend-express/src/features/estateDb/import.ts
@@ -182,11 +182,14 @@ const upsertListing = async (
 
   const isUpdated = relisted || priceMoved || changed.length > 0;
   // v2.2.365 住所（町名まで）が変わったら、住所から付けた経緯度は付け直す（geocode.ts が拾う）
-  const moved = existing.geo_source === 'address' && (['pref', 'city', 'town'] as const).some((c) => existing[c] !== row[c]);
+  // v2.2.374 丁目・番地から付けた経緯度（detail）は、所在地の表記が変わったら付け直す。学校区も消して付け直す（schoolDistrict/assign.ts）
+  const moved =
+    (existing.geo_source === 'address' && (['pref', 'city', 'town'] as const).some((c) => existing[c] !== row[c])) ||
+    (existing.geo_source === 'detail' && existing.address_raw !== row.address_raw);
   await tx.execute(
     `UPDATE estate_listing SET ${COMMON_COLUMNS.map((c) => `${c} = ?`).join(', ')},
        status = 'active', last_seen_at = ?, last_seen_staff_id = ?${isUpdated ? ', updated_at = ?' : ''}
-       ${moved ? ", lat = NULL, lng = NULL, geo_source = 'none'" : ''}
+       ${moved ? ", lat = NULL, lng = NULL, geo_source = 'none', elementary_school = '', elementary_school_key = '', junior_high_school = '', junior_high_school_key = '', school_near_boundary = 0, school_checked_at = NULL" : ''}
      WHERE id = ?`,
     [...values, now, staffId, ...(isUpdated ? [now] : []), existing.id],
   );
diff --git a/backend-express/src/features/estateDb/list.ts b/backend-express/src/features/estateDb/list.ts
index 3ba4d1342..a5df39fad 100644
--- a/backend-express/src/features/estateDb/list.ts
+++ b/backend-express/src/features/estateDb/list.ts
@@ -6,7 +6,9 @@
  *   estate_map_points     地図の点（絞り込みは一覧と同じ。経緯度のある物件だけ・軽い形）。v2.2.367〜 地図の中心（lat・lng）と zoom を渡すと、その周りだけ
  *   estate_price_history  1物件の履歴（新着・値下げ・値上げ・再掲載・項目の変化）
  *
- * ⚠️ 絞り込みのキーは画面の URL にも出る（GET 化の決まり）。site・city・type・status・priceMin・priceMax・tsuboMin・tsuboMax・recent・q・group・sort・dir。
+ * ⚠️ 絞り込みのキーは画面の URL にも出る（GET 化の決まり）。site・city・type・status・priceMin・priceMax・tsuboMin・tsuboMax・recent・q・group・elementary・junior・sort・dir。
+ * ⚠️ v2.2.374 学校区：elementary・junior は学校区の鍵（school_district.district_key。学校コード）。物件の学校区は schoolDistrict/assign.ts が付ける。
+ *   学校区の選択肢（schools）は市区町村を選んだときだけ返す（九州全体だと数千校になるため）。言葉（q）は学校名にも当てる。
  * ⚠️ v2.2.366 既定で同じ土地（名寄せ。group.ts）を1行にまとめる（group=off で掲載ごと）。行には同じ土地のほかの掲載（others）を付ける。
  * ⚠️ 価格は price_min（万円）、坪数は land_m2_min × 0.3025 で比べる（幅のある物件は下限で）。価格・面積が未定の物件は、その条件を付けると出ない。
  * ⚠️ 状態の既定は active（掲載中）。'all' で全部。
@@ -88,11 +90,15 @@ const buildConds = (p: Record<string, unknown>, a: string): { conds: string[]; p
     conds.push(`EXISTS (SELECT 1 FROM estate_listing_history h WHERE h.listing_id = ${a}.id AND h.change_type = 'price_down' AND h.created_at >= ?)`);
     params.push(since(recent.days));
   }
+  const elementary = str(p.elementary, 60);
+  if (elementary) { conds.push(`${a}.elementary_school_key = ?`); params.push(elementary); }
+  const junior = str(p.junior, 60);
+  if (junior) { conds.push(`${a}.junior_high_school_key = ?`); params.push(junior); }
   const q = str(p.q, 50);
   if (q) {
-    conds.push(`(${a}.title LIKE ? OR ${a}.address_raw LIKE ? OR ${a}.company LIKE ? OR ${a}.access LIKE ?)`);
+    conds.push(`(${a}.title LIKE ? OR ${a}.address_raw LIKE ? OR ${a}.company LIKE ? OR ${a}.access LIKE ? OR ${a}.elementary_school LIKE ? OR ${a}.junior_high_school LIKE ?)`);
     const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
-    params.push(like, like, like, like);
+    params.push(like, like, like, like, like, like);
   }
   return { conds, params };
 };
@@ -140,6 +146,9 @@ interface ListRow extends RowDataPacket {
   building_condition: string;
   status: string;
   geo_source: string;
+  elementary_school: string;
+  junior_high_school: string;
+  school_near_boundary: number;
   property_group_id: number | null;
   first_seen_at: string;
   last_seen_at: string;
@@ -172,6 +181,10 @@ const toRow = (r: ListRow) => ({
   buildingCondition: r.building_condition,
   status: r.status,
   geoSource: r.geo_source,
+  /** v2.2.374 小学校区・中学校区（分からなければ ''）と、境目の近くか */
+  elementarySchool: r.elementary_school,
+  juniorHighSchool: r.junior_high_school,
+  schoolNearBoundary: Number(r.school_near_boundary) === 1,
   groupId: r.property_group_id,
   firstSeenAt: r.first_seen_at,
   lastSeenAt: r.last_seen_at,
@@ -182,6 +195,50 @@ const toRow = (r: ListRow) => ({
 
 interface CountRow extends RowDataPacket { n: number }
 interface CityRow extends RowDataPacket { city: string; n: number }
+interface SchoolRow extends RowDataPacket { k: string; name: string; n: number }
+interface DistrictNameRow extends RowDataPacket { kind: string; district_key: string; school_name: string }
+
+/** v2.2.374 学校区の選択肢の1つ（count は選んだ市区町村での件数。選んだ学校区が市区町村に無いときは null） */
+interface SchoolOption { key: string; name: string; count: number | null }
+const SCHOOL_COLUMNS = {
+  elementary: { key: 'elementary_school_key', name: 'elementary_school' },
+  junior: { key: 'junior_high_school_key', name: 'junior_high_school' },
+} as const;
+
+/**
+ * v2.2.374 学校区の選択肢。市区町村を選んだときだけ、その市区町村の物件（同じ土地のまとめは一覧と同じ）を学校区ごとに数える。
+ * ⚠️ 選んでいる学校区（URL から開いたときなど）が選択肢に無ければ、名前を school_district から引いて足す（選んだ欄が空に見えないように）。
+ */
+const schoolOptions = async (p: Record<string, unknown>, base: Record<string, unknown>) => {
+  const city = str(p.city, 50);
+  const result: Record<keyof typeof SCHOOL_COLUMNS, SchoolOption[]> = { elementary: [], junior: [] };
+  if (city) {
+    const w = buildWhere({ ...base, city });
+    await Promise.all((Object.keys(SCHOOL_COLUMNS) as Array<keyof typeof SCHOOL_COLUMNS>).map(async (kind) => {
+      const c = SCHOOL_COLUMNS[kind];
+      const rows = await query<SchoolRow>(
+        `SELECT l.${c.key} AS k, MAX(l.${c.name}) AS name, COUNT(*) AS n FROM estate_listing l
+           ${andWhere(w.where, `l.${c.key} <> ''`)} GROUP BY l.${c.key} ORDER BY name`,
+        w.params,
+      );
+      result[kind] = rows.map((r) => ({ key: r.k, name: r.name, count: Number(r.n) }));
+    }));
+  }
+  const missing = (Object.keys(SCHOOL_COLUMNS) as Array<keyof typeof SCHOOL_COLUMNS>)
+    .map((kind) => ({ kind, key: str(p[kind], 60) }))
+    .filter((s) => s.key !== '' && !result[s.kind].some((o) => o.key === s.key));
+  if (missing.length > 0) {
+    const names = await query<DistrictNameRow>(
+      `SELECT kind, district_key, school_name FROM school_district WHERE ${missing.map(() => '(kind = ? AND district_key = ?)').join(' OR ')}`,
+      missing.flatMap((s) => [s.kind, s.key]),
+    );
+    for (const s of missing) {
+      const hit = names.find((n) => n.kind === s.kind && n.district_key === s.key);
+      result[s.kind].unshift({ key: s.key, name: hit?.school_name ?? s.key, count: null });
+    }
+  }
+  return result;
+};
 
 /** 絞り込みに合う件数 */
 const countWhere = async (p: Record<string, unknown>): Promise<number> => {
@@ -198,7 +255,7 @@ const countWhere = async (p: Record<string, unknown>): Promise<number> => {
 const listMeta = async (p: Record<string, unknown>) => {
   const base = isGrouped(p) ? {} : { group: 'off' };
   const cityWhere = buildWhere(base);
-  const [active, newToday, priceDownWeek, check, cities] = await Promise.all([
+  const [active, newToday, priceDownWeek, check, cities, schools] = await Promise.all([
     countWhere(base),
     countWhere({ ...base, recent: 'new1' }),
     countWhere({ ...base, recent: 'down7' }),
@@ -207,10 +264,12 @@ const listMeta = async (p: Record<string, unknown>) => {
       `SELECT l.city, COUNT(*) AS n FROM estate_listing l ${andWhere(cityWhere.where, "l.city <> ''")} GROUP BY l.city ORDER BY n DESC, l.city`,
       cityWhere.params,
     ),
+    schoolOptions(p, base),
   ]);
   return {
     kpi: { active, newToday, priceDownWeek, check },
     cities: cities.map((c) => ({ city: c.city, count: Number(c.n) })),
+    schools,
   };
 };
 
@@ -266,7 +325,8 @@ export const runEstateList = async (body: unknown) => {
     query<ListRow>(
       `SELECT l.id, l.site, l.site_listing_id, l.url, l.title, l.property_type, l.price_text, l.price_min, l.land_area_text, l.land_m2_min,
               l.tsubo_price, l.coverage_ratio, l.floor_area_ratio, l.address_raw, l.city, l.town, l.access, l.company,
-              l.building_condition, l.status, l.geo_source, l.property_group_id, l.first_seen_at, l.last_seen_at,
+              l.building_condition, l.status, l.geo_source, l.elementary_school, l.junior_high_school, l.school_near_boundary,
+              l.property_group_id, l.first_seen_at, l.last_seen_at,
               (SELECT MAX(h.created_at) FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_down') AS down_at,
               (SELECT MAX(h.created_at) FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_up') AS up_at
          FROM estate_listing l ${where}
@@ -300,6 +360,9 @@ interface PointRow extends RowDataPacket {
   lat: string;
   lng: string;
   geo_source: string;
+  elementary_school: string;
+  junior_high_school: string;
+  school_near_boundary: number;
 }
 interface BoundsRow extends RowDataPacket { n: number; lat_min: string | null; lat_max: string | null; lng_min: string | null; lng_max: string | null }
 
@@ -330,7 +393,8 @@ export const runEstateMapPoints = async (body: unknown) => {
   const max = view ? MAX_POINTS_IN_VIEW : MAX_POINTS;
   const [points, [count], [bounds]] = await Promise.all([
     query<PointRow>(
-      `SELECT l.id, l.site, l.url, l.title, l.price_text, l.price_min, l.land_m2_min, l.address_raw, l.lat, l.lng, l.geo_source
+      `SELECT l.id, l.site, l.url, l.title, l.price_text, l.price_min, l.land_m2_min, l.address_raw, l.lat, l.lng, l.geo_source,
+              l.elementary_school, l.junior_high_school, l.school_near_boundary
          FROM estate_listing l ${pointWhere} ORDER BY l.last_seen_at DESC LIMIT ${max + 1}`,
       pointParams,
     ),
@@ -364,6 +428,9 @@ export const runEstateMapPoints = async (body: unknown) => {
       lat: Number(r.lat),
       lng: Number(r.lng),
       geoSource: r.geo_source,
+      elementarySchool: r.elementary_school,
+      juniorHighSchool: r.junior_high_school,
+      schoolNearBoundary: Number(r.school_near_boundary) === 1,
     })),
   };
 };
diff --git a/backend-express/src/gateway/registry.ts b/backend-express/src/gateway/registry.ts
index 116b1fea8..f156ead75 100644
--- a/backend-express/src/gateway/registry.ts
+++ b/backend-express/src/gateway/registry.ts
@@ -80,6 +80,7 @@ import { runLandSummary } from '../features/landAcquisition/analysis';
 import { runEstateImport } from '../features/estateDb/import';
 import { runEstateImportStatus, runEstateReportError } from '../features/estateDb/status';
 import { runEstateList, runEstateMapPoints, runEstatePriceHistory } from '../features/estateDb/list';
+import { runSchoolDistrictLookup, runSchoolDistrictShape } from '../features/schoolDistrict/api';
 import { runEstatePatrolList, runEstatePatrolSave } from '../features/estateDb/patrol';
 import { runLandImport } from '../features/landAcquisition/importLegacy';
 import {
@@ -4621,6 +4622,33 @@ register({
   },
 });
 
+/**
+ * v2.2.374 学校区（features/schoolDistrict/api.ts）。所在地・経緯度から小学校区・中学校区を引く／1つの学校区の範囲（土地情報の地図に描く）。
+ * ⚠️ ログインしていれば誰でも（全事業）。⚠️ ① に PHP ハンドラは無い（express_proxy.php の2つのリストと db.php の GET_ALLOWED_REQUESTS に入れてある）。
+ */
+register({
+  request: 'school_district_lookup',
+  summary: '学校区: 所在地（address。都道府県から）か経緯度（lat・lng）から小学校区・中学校区を引く（国土数値情報）',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'staff',
+  handler: async (ctx) => {
+    const result = await runSchoolDistrictLookup(ctx.body);
+    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
+    return result.body;
+  },
+});
+register({
+  request: 'school_district_shape',
+  summary: '学校区: 1つの学校区の範囲（kind・key。地図に描く用）',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'staff',
+  handler: async (ctx) => {
+    const result = await runSchoolDistrictShape(ctx.body);
+    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
+    return result.body;
+  },
+});
+
 /**
  * v2.2.366 土地情報DB の巡回リスト（features/estateDb/patrol.ts）。
  * 読むのは拡張機能のポップアップと「土地情報の取り込み状況」（ログインしていれば誰でも）。直すのは Master だけ（画面も Master だけ）。
diff --git a/backend-express/src/server.ts b/backend-express/src/server.ts
index b1cbf3ba8..e7617f6fb 100644
--- a/backend-express/src/server.ts
+++ b/backend-express/src/server.ts
@@ -13,6 +13,7 @@ import { startHotleadScheduler } from './features/hotlead/importer';
 import { startInquiryDupScheduler } from './features/inquiryDup/refresh';
 import { startEstateGeocodeScheduler } from './features/estateDb/geocode';
 import { startEstateMaintenanceScheduler } from './features/estateDb/maintenance';
+import { startSchoolDistrictScheduler } from './features/schoolDistrict/assign';
 import { startAccessLogMaintenance } from './features/accessLog';
 import { startAnalyticsScheduler } from './features/analytics/scheduler';
 import { gatewaySummary, logGatewayRoutes } from './gateway';
@@ -66,6 +67,8 @@ const bootstrap = async (): Promise<void> => {
     startEstateGeocodeScheduler();
     // 土地情報DB の手入れ（v2.2.366。1時間ごと：しばらく見かけない物件を要確認に・名寄せの付け直し）
     startEstateMaintenanceScheduler();
+    // 土地情報の物件の学校区（v2.2.374。5分ごと：経緯度から小学校区・中学校区を付ける。区域は cli/importSchoolDistrict.ts で入れる）
+    startSchoolDistrictScheduler();
     // 分析DB（v2.2.370。個人情報を除いた写し。毎晩 ANALYTICS_REBUILD_HOUR 時台に作り直す。環境変数が無ければ何もしない）
     startAnalyticsScheduler();
     // Claudeによる分析（v2.2.217）。再起動で消えた実行中の分析を失敗にする（画面が待ち続けないように）
diff --git a/backend/src/core/db.php b/backend/src/core/db.php
index aa8692087..a78a85f53 100644
--- a/backend/src/core/db.php
+++ b/backend/src/core/db.php
@@ -85,6 +85,8 @@ const GET_ALLOWED_REQUESTS = [
     'estate_list', 'estate_map_points', 'estate_price_history',
     // ⚠️ v2.2.366 土地情報DB の巡回リスト（② 専用。直す estate_patrol_save は POST なのでここには入れない）
     'estate_patrol_list',
+    // ⚠️ v2.2.374 学校区（② 専用・ログインしていれば誰でも。所在地・経緯度から学校区／1つの学校区の範囲）
+    'school_district_lookup', 'school_district_shape',
 ];
 
 if ($_SERVER['REQUEST_METHOD'] === 'GET') {
diff --git a/backend/src/core/express_proxy.php b/backend/src/core/express_proxy.php
index b3d07b370..0d5c8d73b 100644
--- a/backend/src/core/express_proxy.php
+++ b/backend/src/core/express_proxy.php
@@ -930,6 +930,8 @@ function expressProxyRequests(): array
         'estate_list', 'estate_map_points', 'estate_price_history',
         // ⚠️ 2026-12-09（v2.2.366）。土地情報DB の巡回リスト（GET・ログインした人／POST・Master）。⚠️ ② だけ
         'estate_patrol_list', 'estate_patrol_save',
+        // ⚠️ 2026-12-10（v2.2.374）。学校区（GET・ログインした人。所在地・経緯度から学校区／1つの学校区の範囲）。⚠️ ② だけ
+        'school_district_lookup', 'school_district_shape',
     ];
 }
 
@@ -1390,6 +1392,8 @@ function expressProxyExclusive(): array
         'estate_list', 'estate_map_points', 'estate_price_history',
         // ⚠️ 2026-12-09（v2.2.366）。土地情報DB の巡回リスト（GET・ログインした人／POST・Master）。⚠️ ② だけ
         'estate_patrol_list', 'estate_patrol_save',
+        // ⚠️ 2026-12-10（v2.2.374）。学校区（GET・ログインした人。所在地・経緯度から学校区／1つの学校区の範囲）。⚠️ ② だけ
+        'school_district_lookup', 'school_district_shape',
     ];
 }
 
diff --git a/docker-compose.prod.yml b/docker-compose.prod.yml
index f27a42831..a688acbfe 100644
--- a/docker-compose.prod.yml
+++ b/docker-compose.prod.yml
@@ -160,6 +160,15 @@ services:
       # ⚠️ ここに書かないと .env.prod に入れても ② に届かない（v2.2.322 で書き忘れ、正しい合い言葉でも 401 になった）
       - KAERU_PROPERTY_API_KEY=${KAERU_PROPERTY_API_KEY:-}
 
+      # Nexus（https://nexus.kh-group.jp/）に顧客・担当営業を渡す API（GET /api/nexus。v2.2.374。features/nexusApi.ts）の鍵。
+      # ⚠️ 鍵ごとに読む表が決まる（NEXUS：表 nexus／STAFF：staff_list／MASTER：master_data）。値は ① の index.php と同じもの。
+      # ⚠️ 未設定の鍵の表は読めない（401）。⚠️ 値は .env.prod にのみ書くこと。**リポジトリには書かない。**
+      - NEXUS_API_KEY_NEXUS=${NEXUS_API_KEY_NEXUS:-}
+      - NEXUS_API_KEY_STAFF=${NEXUS_API_KEY_STAFF:-}
+      - NEXUS_API_KEY_MASTER=${NEXUS_API_KEY_MASTER:-}
+      # CORS を許すオリジン（カンマ区切り。省略時 https://nexus.kh-group.jp）
+      - NEXUS_API_ORIGINS=${NEXUS_API_ORIGINS:-https://nexus.kh-group.jp}
+
       # HOTLEAD の API の認証情報（v2.2.267。② が30分ごとに追客情報を取り込む）。KH と DJH（_2）。
       #
       # ⚠️ sync（Heroku）の Config Vars と同じ値。⚠️ 未設定のアカウントは取り込まない（起動は止めない）。
diff --git a/docker-compose.yml b/docker-compose.yml
index 491b0cb73..ee38bc39e 100644
--- a/docker-compose.yml
+++ b/docker-compose.yml
@@ -90,6 +90,10 @@ services:
       - TRACKING_EXPORT_KEYS=localtest-tracking-export-key-000001,localtest-tracking-export-key-000002
       # かえるホームの物件を渡す API の合い言葉。⚠️ 開発用のダミー値（32文字以上）。本番の値は ② VPS の .env.prod にのみ書く（v2.2.322）
       - KAERU_PROPERTY_API_KEY=localtest-kaeru-property-api-key-0001
+      # Nexus に顧客・担当営業を渡す API の鍵（v2.2.374）。⚠️ 開発用のダミー値。本番の値は ② VPS の .env.prod にのみ書く
+      - NEXUS_API_KEY_NEXUS=localtest-nexus
+      - NEXUS_API_KEY_STAFF=localtest-nexus-staff
+      - NEXUS_API_KEY_MASTER=localtest-nexus-master
       # Google 広告の MCC と広告アカウント（v2.2.361。秘密の値ではない。本番は ② VPS の .env.prod）。⚠️ 鍵が無ければ取り込みをしない
       - GOOGLE_ADS_LOGIN_CUSTOMER_ID=4257187654
       - GOOGLE_ADS_ACCOUNTS=kh:5328991468,khf:9435314784,nagomi:9685918803,jh:1074877394,djh:5586527462,2l:3625423582,pg:4951845723
diff --git a/frontend/src/components/estate/Estate.tsx b/frontend/src/components/estate/Estate.tsx
index 18cb845aa..1143a9078 100644
--- a/frontend/src/components/estate/Estate.tsx
+++ b/frontend/src/components/estate/Estate.tsx
@@ -10,8 +10,9 @@ import EstateMap from './EstateMap';
 import EstateTable, { ESTATE_COLUMNS, toPick, type EstateSortKey } from './EstateTable';
 import PortalBadge from './PortalBadge';
 import {
-    EMPTY_FILTER, FILTER_KEYS, RECENT_LABEL, SITE_LABEL, TYPE_LABEL,
+    EMPTY_FILTER, FILTER_KEYS, RECENT_LABEL, SCHOOL_KIND_LABEL, SITE_LABEL, TYPE_LABEL,
     type EstateFilter, type EstateListMeta, type EstateListRow, type EstatePick, type EstatePoints, type EstateSite, type EstateViewport,
+    type SchoolKind, type SchoolShape,
 } from './estateTypes';
 
 /**
@@ -31,6 +32,8 @@ import {
  *   ⚠️ 選んだ物件は、条件を変えても表と地図を切り替えても残る（外すのは「選択を外す」）。一度に開くのは OPEN_MAX 件まで。
  * ⚠️ 条件を変えたら、地図は条件に合う物件の範囲に合わせて動く（fitFrom）。
  * ⚠️ 既定で同じ土地（名寄せ）を1行にまとめ、いちばん安い掲載を出す（「同じ土地をまとめる」を外すと group=off で掲載ごと）。
+ * ⚠️ v2.2.374 学校区（小学校区・中学校区）で絞る。選択肢は市区町村を選んだときだけ（② が件数つきで返す）。市区町村を変えたら学校区の選択は外す。
+ *   ⚠️ 地図では、選んだ学校区の範囲を描く（② school_district_shape）。⚠️ 出典（国土数値情報）と「目安」の注意を下の枠に出す。
  * ⚠️ 見た目は GoogleReview.tsx・EstateImportStatus.tsx に合わせる（接頭辞 edb_）。⚠️ 閉じるボタンは無い（ページ）。
  * ─────────────────────────────────────────────
  */
@@ -93,6 +96,7 @@ const CSS = `
 .edb_pick_td { width: 34px; text-align: center; }
 .edb_row.is_picked > .edb_td { background: #eff6ff; }
 .edb_check { display: flex; align-items: center; gap: 5px; font-size: 12px; color: #374151; height: 31px; cursor: pointer; }
+.edb_school { font-size: 11.5px; white-space: nowrap; }
 @media (max-width: 900px) { .edb_wrap { padding: 12px 16px 16px; } }
 `;
 
@@ -138,6 +142,15 @@ const Estate = () => {
     const info = meta.kpi ? (meta as unknown as EstateListMeta) : null;
     const mapParams = useMemo(() => ({ ...filterParams, ...(viewport ?? {}) }), [filterParams, viewport]);
     const map = useGatewayGet<EstatePoints>('estate_map_points', mapParams, { enabled: view === 'map' && viewport !== null });
+    /** v2.2.374 選んだ学校区の範囲（地図を見ているときだけ読む） */
+    const elementaryShape = useGatewayGet<{ district: SchoolShape }>(
+        'school_district_shape', { kind: 'elementary', key: cond.elementary }, { enabled: view === 'map' && cond.elementary !== '' });
+    const juniorShape = useGatewayGet<{ district: SchoolShape }>(
+        'school_district_shape', { kind: 'junior', key: cond.junior }, { enabled: view === 'map' && cond.junior !== '' });
+    const schoolShapes = useMemo(() => [
+        cond.elementary !== '' ? elementaryShape.data?.district : undefined,
+        cond.junior !== '' ? juniorShape.data?.district : undefined,
+    ].filter((s): s is SchoolShape => s !== undefined), [cond.elementary, cond.junior, elementaryShape.data, juniorShape.data]);
 
     /**
      * 条件を変えたら、そのあとに届いた地図の点の範囲へ地図を合わせる。
@@ -225,6 +238,15 @@ const Estate = () => {
             </select>
         </div>
     );
+    /** v2.2.374 学校区の選択（市区町村を選ぶまでは選べない。URL から開いて選んである学校区は出す） */
+    const schoolSelect = (kind: SchoolKind) => {
+        const options = info?.schools?.[kind] ?? [];
+        return select(
+            kind, SCHOOL_KIND_LABEL[kind],
+            options.map((o) => [o.key, o.count === null ? o.name : `${o.name}（${o.count}）`]),
+            170, filter.city === '' && options.length === 0 ? '市区町村を選ぶと選べます' : 'すべて',
+        );
+    };
     const range = (label: string, minKey: keyof EstateFilter, maxKey: keyof EstateFilter, unit: string) => (
         <div>
             <div className="edb_label">{label}（{unit}）</div>
@@ -258,7 +280,17 @@ const Estate = () => {
 
                 <div className="edb_bar">
                     {select('site', 'サイト', Object.entries(SITE_LABEL), 130)}
-                    {select('city', '市区町村', (info?.cities ?? []).map((c) => [c.city, `${c.city}（${c.count}）`]), 170)}
+                    <div>
+                        <div className="edb_label">市区町村</div>
+                        {/* ⚠️ v2.2.374 市区町村を変えたら学校区の選択は外す（ほかの市の学校区のまま0件にならないように） */}
+                        <select className="form-select form-select-sm" style={{ width: 170 }} value={filter.city} aria-label="市区町村"
+                            onChange={(e) => apply({ city: e.target.value, elementary: '', junior: '' })}>
+                            <option value="">すべて</option>
+                            {(info?.cities ?? []).map((c) => <option key={c.city} value={c.city}>{`${c.city}（${c.count}）`}</option>)}
+                        </select>
+                    </div>
+                    {schoolSelect('elementary')}
+                    {schoolSelect('junior')}
                     {select('type', '区分', Object.entries(TYPE_LABEL), 120)}
                     {range('価格', 'priceMin', 'priceMax', '万円')}
                     {range('坪数', 'tsuboMin', 'tsuboMax', '坪')}
@@ -274,7 +306,7 @@ const Estate = () => {
                         </select>
                     </div>
                     <div>
-                        <div className="edb_label">言葉（物件名・所在地・会社・交通）</div>
+                        <div className="edb_label">言葉（物件名・所在地・会社・交通・学校区）</div>
                         <input type="search" className="form-control form-control-sm" style={{ width: 200 }} value={filter.q} aria-label="言葉"
                             onChange={(e) => setFilter((f) => ({ ...f, q: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} />
                     </div>
@@ -317,7 +349,7 @@ const Estate = () => {
                         data={map.data} loading={map.loading} error={map.error} onHistory={setHistoryId}
                         onViewport={onViewport} initialView={viewport}
                         fitBounds={fitReady ? map.data?.bounds ?? null : null} onFitted={onFitted}
-                        picked={picked} onTogglePick={togglePick} onPickMany={pickMany}
+                        picked={picked} onTogglePick={togglePick} onPickMany={pickMany} schoolShapes={schoolShapes}
                     />
                 )}
 
@@ -338,6 +370,12 @@ const Estate = () => {
                     「同じ土地をまとめる」では、所在地・面積・価格が同じとみられる複数のサイトの掲載を1件にし、いちばん安い掲載を出します（ほかの掲載は「ほかに掲載」の列）。
                     物件を選んで「まとめて開く」を押すと、各ポータルのページを新しいタブで開きます（一度に {OPEN_MAX} 件まで）。
                 </div>
+                <div className="edb_caution">
+                    学校区は、物件の位置（多くは町の中心、分かるものは丁目・番地）から推定した<b>目安</b>です。「町の中心」の印は所在地が町名までの物件で、広い町では違う学校区のことがあります。
+                    「要確認」の印は、学校区の境目の近くか、町の中で学校区が分かれている物件です。
+                    正式な通学区域は、各市区町村の教育委員会で確かめてください。福岡市・北九州市・熊本市・宮崎市・霧島市・糸島市・飯塚市などは学校区のデータが無く、学校区は空になります（姶良市は中学校区だけ）。
+                    出典：国土数値情報（小学校区・中学校区データ 令和5年度）（国土交通省）を加工して作成。
+                </div>
             </div>
 
             <EstateHistoryModal id={historyId} onClose={() => setHistoryId(null)} />
diff --git a/frontend/src/components/estate/EstateMap.tsx b/frontend/src/components/estate/EstateMap.tsx
index 859acf6ab..c1fbd397a 100644
--- a/frontend/src/components/estate/EstateMap.tsx
+++ b/frontend/src/components/estate/EstateMap.tsx
@@ -7,8 +7,8 @@ import { GoogleMapContext } from '../../context/GoogleMapContext';
 import DataLoading from '../../shared/ui/DataLoading';
 import { portalBadgeEl } from './PortalBadge';
 import {
-    NO_PRICE_COLOR, PRICE_BANDS, priceColor, siteLabel, spanBandOf,
-    type EstateBounds, type EstatePick, type EstatePoint, type EstatePoints, type EstateViewport,
+    GEO_SOURCE_NOTE, NO_PRICE_COLOR, PRICE_BANDS, SCHOOL_KIND_LABEL, priceColor, siteLabel, spanBandOf,
+    type EstateBounds, type EstatePick, type EstatePoint, type EstatePoints, type EstateViewport, type SchoolKind, type SchoolShape,
 } from './estateTypes';
 
 /**
@@ -22,6 +22,7 @@ import {
  *   位置が住所からの推定（町の中心）のピンは点線の枠で薄く出す。選んだ物件は黒い枠。
  * ⚠️ fitBounds を渡すと、その範囲に地図を合わせて onFitted を呼ぶ（条件を変えたとき。呼ぶ側が決める）。
  * ⚠️ ピンを押すと小窓（物件名・価格・坪数・所在地・サイトで開く・選ぶ・履歴）。⚠️ 文字は textContent で入れる（物件名に記号が入っても崩れない）。
+ * ⚠️ v2.2.374 schoolShapes（選んだ学校区の範囲）を多角形で描く（小学校区は青・中学校区は紫）。小窓に学校区を出す。
  * ⚠️ 見た目の接頭辞は emp_。
  * ─────────────────────────────────────────────
  */
@@ -46,6 +47,7 @@ const CSS = `
 .emp_info_title { font-weight: 700; font-size: 13px; display: flex; gap: 6px; align-items: flex-start; }
 .emp_info_sub { color: #6b7280; }
 .emp_info_actions { margin-top: 4px; }
+.emp_swatch.is_school { background: transparent !important; border: 2px solid var(--emp-color); }
 .emp_info_actions a, .emp_info_actions button { color: #1d4ed8; background: none; border: none; padding: 0; margin-right: 12px; font: inherit; cursor: pointer; text-decoration: underline; }
 `;
 
@@ -55,6 +57,8 @@ const INITIAL_ZOOM = 11;
 const FIT_MAX_ZOOM = 16;
 const MAP_ID = '4b6e2e3028fa3ddba1806a73';
 const CLUSTER_COLOR = '#334155';
+/** v2.2.374 学校区の範囲の色 */
+const SCHOOL_COLOR: Record<SchoolKind, string> = { elementary: '#2563eb', junior: '#9333ea' };
 /** 「見えている物件を選ぶ」で一度に選ぶ数 */
 export const PICK_VISIBLE_MAX = 30;
 
@@ -73,6 +77,8 @@ const toViewport = (map: google.maps.Map): EstateViewport | null => {
     return { lat: round(c.lat()), lng: round(c.lng()), zoom: String(band) };
 };
 
+const NO_SHAPES: SchoolShape[] = [];
+
 const toPick = (p: EstatePoint): EstatePick => ({ id: p.id, site: p.site, url: p.url, title: p.title });
 
 type Props = {
@@ -87,13 +93,15 @@ type Props = {
     picked: ReadonlySet<number>;
     onTogglePick: (p: EstatePick) => void;
     onPickMany: (ps: EstatePick[]) => void;
+    /** v2.2.374 選んだ学校区の範囲（描くだけ。地図は動かさない） */
+    schoolShapes?: SchoolShape[];
     /** はじめの中心（⚠️ 一覧から戻ったときに、前に見ていた場所から始める） */
     initialView?: EstateViewport | null;
     height?: number;
 };
 
 const EstateMap: React.FC<Props> = ({
-    data, loading, error, onHistory, onViewport, fitBounds, onFitted, picked, onTogglePick, onPickMany, initialView = null, height = 620,
+    data, loading, error, onHistory, onViewport, fitBounds, onFitted, picked, onTogglePick, onPickMany, schoolShapes = NO_SHAPES, initialView = null, height = 620,
 }) => {
     const { isLoaded } = useContext(GoogleMapContext);
     const mapRef = useRef<google.maps.Map | null>(null);
@@ -143,7 +151,10 @@ const EstateMap: React.FC<Props> = ({
                     };
                     line('', `${p.priceText}${p.tsubo !== null ? `・${p.tsubo}坪` : ''}`);
                     line('emp_info_sub', `${p.address}（${siteLabel(p.site)}）`);
-                    if (p.geoSource === 'address') line('emp_info_sub', '位置は町の中心（住所から推定）');
+                    if (p.elementarySchool !== '' || p.juniorHighSchool !== '') {
+                        line('', `小 ${p.elementarySchool || '-'}・中 ${p.juniorHighSchool || '-'}${p.schoolNearBoundary ? '（要確認）' : ''}`);
+                    }
+                    if (GEO_SOURCE_NOTE[p.geoSource]) line('emp_info_sub', GEO_SOURCE_NOTE[p.geoSource]);
                     const actions = document.createElement('div');
                     actions.className = 'emp_info_actions';
                     const link = document.createElement('a');
@@ -192,6 +203,27 @@ const EstateMap: React.FC<Props> = ({
         return () => { cancelled = true; };
     }, [ready, data]);
 
+    // v2.2.374 学校区の範囲を描く（⚠️ 変わったら前の多角形を消して描き直す）
+    useEffect(() => {
+        const map = mapRef.current;
+        if (!ready || !map) return undefined;
+        const polygons = schoolShapes.map((s) => new google.maps.Polygon({
+            map,
+            // ⚠️ 飛び地（多角形が複数）も外周と穴も、輪を全部 paths に並べる
+            paths: s.polygons.flat().map((ring) => {
+                const path: google.maps.LatLngLiteral[] = [];
+                for (let i = 0; i + 1 < ring.length; i += 2) path.push({ lat: ring[i + 1], lng: ring[i] });
+                return path;
+            }),
+            strokeColor: SCHOOL_COLOR[s.kind],
+            strokeWeight: 2,
+            fillColor: SCHOOL_COLOR[s.kind],
+            fillOpacity: 0.06,
+            clickable: false,
+        }));
+        return () => polygons.forEach((p) => p.setMap(null));
+    }, [ready, schoolShapes]);
+
     // 選んだ物件の枠（⚠️ ピンは描き直さず、印だけ付け替える）
     useEffect(() => {
         pinsRef.current.forEach((pin, id) => pin.classList.toggle('is_picked', picked.has(id)));
@@ -243,6 +275,12 @@ const EstateMap: React.FC<Props> = ({
                 ))}
                 <span className="emp_legend"><span className="emp_swatch" style={{ background: NO_PRICE_COLOR }} />価格不明</span>
                 <span className="emp_legend"><span className="emp_swatch is_address" />点線は町の中心（住所から推定）</span>
+                {schoolShapes.map((s) => (
+                    <span key={`${s.kind}${s.key}`} className="emp_legend" title={s.caution || undefined}>
+                        <span className="emp_swatch is_school" style={{ ['--emp-color' as string]: SCHOOL_COLOR[s.kind] }} />
+                        {SCHOOL_KIND_LABEL[s.kind]}：{s.name}{s.caution ? '（目安）' : ''}
+                    </span>
+                ))}
                 <button type="button" className="emp_btn" disabled={!data?.bounds} onClick={() => data?.bounds && fitTo(data.bounds)}>条件に合う物件の範囲へ</button>
                 <button type="button" className="emp_btn" disabled={!data || data.points.length === 0} onClick={pickVisible}
                     title={`いま地図に見えている物件を、まとめて開くために選びます（一度に ${PICK_VISIBLE_MAX} 件まで）`}>見えている物件を選ぶ</button>
diff --git a/frontend/src/components/estate/EstateTable.tsx b/frontend/src/components/estate/EstateTable.tsx
index 48067b699..86e411db5 100644
--- a/frontend/src/components/estate/EstateTable.tsx
+++ b/frontend/src/components/estate/EstateTable.tsx
@@ -12,13 +12,15 @@ import { STATUS_LABEL, TYPE_LABEL, siteLabel, type EstateListRow, type EstatePic
  * ⚠️ 列は COLUMNS（表示する項目のチェックボックスで出し入れ。shared/hooks/useColumnVisibility.ts）。物件と選ぶ欄は外せない。
  * ⚠️ 並べ替えのできる列は sortKey を持つ（② の sort と同じキー）。
  * ⚠️ v2.2.368 初めて見た日・最後に見た日の列は出さない（2026-12-09 の指示）。並びの既定（最後に見た日の新しい順）と URL の sort=lastSeen・firstSeen はそのまま使える。
+ * ⚠️ v2.2.374 学校区の列（小学校区・中学校区）。② schoolDistrict/assign.ts が付けたもの。境目の近く・町の中で分かれている物件は「要確認」、
+ *   町の中心で判定した物件は「町の中心」の印。
  * ⚠️ 見た目の CSS は Estate.tsx の edb_。
  * ─────────────────────────────────────────────
  */
 export type EstateSortKey = 'lastSeen' | 'firstSeen' | 'price' | 'tsubo' | 'tsuboPrice';
 export type EstateColumnKey =
     | 'title' | 'portal' | 'address' | 'access' | 'price' | 'tsubo' | 'landArea' | 'tsuboPrice' | 'ratio'
-    | 'company' | 'condition' | 'status' | 'others' | 'history';
+    | 'school' | 'company' | 'condition' | 'status' | 'others' | 'history';
 
 type EstateColumn = ColumnDef<EstateColumnKey> & { sortKey?: EstateSortKey; num?: boolean; minWidth?: number };
 
@@ -32,6 +34,7 @@ export const ESTATE_COLUMNS: EstateColumn[] = [
     { key: 'landArea', label: '土地面積', hidden: true, num: true },
     { key: 'tsuboPrice', label: '坪単価', sortKey: 'tsuboPrice', num: true },
     { key: 'ratio', label: '建ぺい／容積', num: true },
+    { key: 'school', label: '学校区', minWidth: 130 },
     { key: 'company', label: '掲載会社', minWidth: 140 },
     { key: 'condition', label: '建築条件', hidden: true },
     { key: 'status', label: '状態', hidden: true },
@@ -73,6 +76,20 @@ const cell = (key: EstateColumnKey, r: EstateListRow, onHistory: (id: number) =>
         case 'landArea': return r.landAreaText || '-';
         case 'tsuboPrice': return r.tsuboPrice !== null ? `${r.tsuboPrice.toLocaleString()}万円` : '-';
         case 'ratio': return `${r.coverage ?? '-'}％／${r.floorArea ?? '-'}％`;
+        case 'school':
+            if (r.elementarySchool === '' && r.juniorHighSchool === '') return <span className="edb_sub">-</span>;
+            return (
+                <>
+                    {r.schoolNearBoundary && (
+                        <span className="edb_pill is_check" title="学校区の境目の近くか、町の中で学校区が分かれています。教育委員会の通学区域で確かめてください">要確認</span>
+                    )}
+                    {r.geoSource === 'address' && (
+                        <span className="edb_pill is_type" title="所在地が町名までのため、町の中心の位置で判定しています">町の中心</span>
+                    )}
+                    <div className="edb_school">小 {r.elementarySchool || '-'}</div>
+                    <div className="edb_school">中 {r.juniorHighSchool || '-'}</div>
+                </>
+            );
         case 'company': return r.company;
         case 'condition': return r.buildingCondition || '-';
         case 'status': return STATUS_LABEL[r.status] ?? r.status;
diff --git a/frontend/src/components/estate/estateTypes.ts b/frontend/src/components/estate/estateTypes.ts
index c8d8c0951..b9c1a767b 100644
--- a/frontend/src/components/estate/estateTypes.ts
+++ b/frontend/src/components/estate/estateTypes.ts
@@ -77,6 +77,10 @@ export interface EstateRow {
     buildingCondition: string;
     status: string;
     geoSource: string;
+    /** v2.2.374 小学校区・中学校区（分からなければ ''）と、学校区の境目の近くか */
+    elementarySchool: string;
+    juniorHighSchool: string;
+    schoolNearBoundary: boolean;
     /** v2.2.366 名寄せ（同じ土地の掲載に同じ値。1件だけなら null） */
     groupId: number | null;
     firstSeenAt: string;
@@ -99,11 +103,35 @@ export interface EstateListRow extends EstateRow {
     others: EstateSibling[];
 }
 
+/** v2.2.374 学校区の選択肢（count は選んだ市区町村での件数。選んだ学校区が市区町村に無いときは null） */
+export interface SchoolOption { key: string; name: string; count: number | null }
+export type SchoolKind = 'elementary' | 'junior';
+export const SCHOOL_KIND_LABEL: Record<SchoolKind, string> = { elementary: '小学校区', junior: '中学校区' };
+
 export interface EstateListMeta {
     kpi: { active: number; newToday: number; priceDownWeek: number; check: number };
     cities: { city: string; count: number }[];
+    /** v2.2.374 市区町村を選んだときだけ中身がある */
+    schools: Record<SchoolKind, SchoolOption[]>;
+}
+
+/** v2.2.374 1つの学校区の範囲（② school_district_shape）。polygons は [多角形][輪][経度, 緯度, …] */
+export interface SchoolShape {
+    kind: SchoolKind;
+    key: string;
+    name: string;
+    cityName: string;
+    caution: string;
+    bounds: EstateBounds;
+    polygons: number[][][];
 }
 
+/** v2.2.374 位置の出どころの説明（地図の小窓） */
+export const GEO_SOURCE_NOTE: Record<string, string> = {
+    address: '位置は町の中心（住所から推定）',
+    detail: '位置は丁目・番地から推定',
+};
+
 export interface EstatePoint {
     id: number;
     site: EstateSite;
@@ -117,6 +145,10 @@ export interface EstatePoint {
     lat: number;
     lng: number;
     geoSource: string;
+    /** v2.2.374 小学校区・中学校区 */
+    elementarySchool: string;
+    juniorHighSchool: string;
+    schoolNearBoundary: boolean;
 }
 export interface EstateBounds { latMin: number; latMax: number; lngMin: number; lngMax: number }
 export interface EstatePoints {
@@ -169,9 +201,16 @@ export interface EstateFilter {
     q: string;
     /** v2.2.366 同じ土地をまとめるか（'' まとめる＝既定／'off' 掲載ごと） */
     group: string;
+    /** v2.2.374 小学校区・中学校区（学校区の鍵＝学校コード） */
+    elementary: string;
+    junior: string;
 }
-export const FILTER_KEYS: (keyof EstateFilter)[] = ['site', 'city', 'type', 'status', 'priceMin', 'priceMax', 'tsuboMin', 'tsuboMax', 'recent', 'q', 'group'];
-export const EMPTY_FILTER: EstateFilter = { site: '', city: '', type: '', status: '', priceMin: '', priceMax: '', tsuboMin: '', tsuboMax: '', recent: '', q: '', group: '' };
+export const FILTER_KEYS: (keyof EstateFilter)[] = [
+    'site', 'city', 'type', 'status', 'priceMin', 'priceMax', 'tsuboMin', 'tsuboMax', 'recent', 'q', 'group', 'elementary', 'junior',
+];
+export const EMPTY_FILTER: EstateFilter = {
+    site: '', city: '', type: '', status: '', priceMin: '', priceMax: '', tsuboMin: '', tsuboMax: '', recent: '', q: '', group: '', elementary: '', junior: '',
+};
 
 /** 万円の表示（1820 → 1,820万円） */
 export const manYen = (v: number | null): string => (v === null ? '-' : `${v.toLocaleString()}万円`);
```

### backend/scripts/sql/2026-12-10_update_log_2.2.374.sql（先頭。末尾は業務ガイドの記事と定義書の SQL）
```sql
-- =====================================================================
-- v2.2.374 土地情報：学校区（小学校区・中学校区）の付与と検索 ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.374', '2026-12-10', '土地情報に小学校区・中学校区を付けました。学校区で絞り込めて、地図に学校区の範囲も出せます。');

-- ---------------------------------------------------------------
-- 学校区の区域（国土数値情報 A27 小学校区・A32 中学校区。令和5年度）
-- ⚠️ 中身はこの SQL では入れない。② の CLI（src/cli/importSchoolDistrict.ts）が国土数値情報から読んで入れる（デプロイ手順書）
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS school_district (
    id              INT           NOT NULL AUTO_INCREMENT,
    kind            VARCHAR(10)   NOT NULL COMMENT 'elementary 小学校区／junior 中学校区',
    district_key    VARCHAR(60)   NOT NULL COMMENT '学校区の鍵（学校コード。無ければ 行政区域コード:学校名）',
    pref_code       CHAR(2)       NOT NULL COMMENT '都道府県コード（2桁）',
    lg_code         CHAR(5)       NOT NULL COMMENT '学校のある市区町村の行政区域コード（5桁）',
    city_name       VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '学校のある市区町村の名前',
    school_code     VARCHAR(20)   NOT NULL DEFAULT '' COMMENT '学校コード（文部科学省）',
    school_name     VARCHAR(100)  NOT NULL COMMENT '学校名',
    founder         VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '設置主体（例 鹿児島市立）',
    school_address  VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '学校の所在地',
    caution         VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '市区町村が付けた注意（目安である旨など）',
    lat_min         DECIMAL(10,7) NOT NULL,
    lat_max         DECIMAL(10,7) NOT NULL,
    lng_min         DECIMAL(10,7) NOT NULL,
    lng_max         DECIMAL(10,7) NOT NULL,
    shape           LONGTEXT      NOT NULL COMMENT '区域の形（JSON。多角形の配列→輪の配列→[経度,緯度,…]。簡略化済み）',
    point_count     INT           NOT NULL DEFAULT 0 COMMENT '形の点の数',
    data_year       VARCHAR(10)   NOT NULL COMMENT 'データの年度（例 2023）',
    imported_at     DATETIME      NOT NULL COMMENT '取り込んだ日時（日本時間）',
    PRIMARY KEY (id),
    UNIQUE KEY uq_school_district (kind, district_key),
    KEY idx_school_district_pref (pref_code, kind)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='学校区の区域（国土数値情報 A27・A32。v2.2.374）';

-- 土地情報の物件に学校区（② features/schoolDistrict/assign.ts が経緯度から付ける）
ALTER TABLE estate_listing
    ADD COLUMN IF NOT EXISTS elementary_school       VARCHAR(100) NOT NULL DEFAULT '' COMMENT '小学校区（学校名）' AFTER geo_source,
    ADD COLUMN IF NOT EXISTS elementary_school_key   VARCHAR(60)  NOT NULL DEFAULT '' COMMENT '小学校区の鍵（school_district.district_key）' AFTER elementary_school,
    ADD COLUMN IF NOT EXISTS junior_high_school      VARCHAR(100) NOT NULL DEFAULT '' COMMENT '中学校区（学校名）' AFTER elementary_school_key,
    ADD COLUMN IF NOT EXISTS junior_high_school_key  VARCHAR(60)  NOT NULL DEFAULT '' COMMENT '中学校区の鍵（school_district.district_key）' AFTER junior_high_school,
    ADD COLUMN IF NOT EXISTS school_near_boundary    TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '1 = 学校区の境目の近く（要確認）' AFTER junior_high_school_key,
    ADD COLUMN IF NOT EXISTS school_checked_at       DATETIME     NULL COMMENT '学校区を付けた日時（NULL = まだ）' AFTER school_near_boundary;
ALTER TABLE estate_listing ADD INDEX IF NOT EXISTS idx_estate_listing_elementary (elementary_school_key);
ALTER TABLE estate_listing ADD INDEX IF NOT EXISTS idx_estate_listing_junior (junior_high_school_key);
ALTER TABLE estate_listing ADD INDEX IF NOT EXISTS idx_estate_listing_school_checked (school_checked_at);

```
