# デプロイ手順 v2.2.365　土地情報DB 段階3（一覧・地図の画面と、住所からの経緯度）

⚠️ v2.2.364 のあと（v2.2.365 のブランチは v2.2.364 から切ってある）。
- 拡張機能で集めた土地を、市区町村・価格・坪数・区分・期間・言葉で絞って **一覧と地図** で探す画面「土地情報DB」（全事業・ログインしていれば誰でも）。
- ② が「都道府県＋市区町村＋町名」から国土地理院の住所検索で経緯度を付ける（5分ごと・1秒に1件まで）。ポータルのサイトには一切アクセスしない。
- アットホームの詳細ページの読み取りは見送り（利用者の決定）。拡張機能は変わらない（配り直し不要）。
- あわせて、2L 簡単見積もりのクローラー対策の写し（`backend/scripts/estimate_2l/result_api.php`）をこの版でコミットする（2lhome.net には 2026-12-09 に置き済み。Dashboard の動きには関係しない）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・表 estate_geocode・estate_listing の索引・左のメニュー（土地情報DB）・業務ガイドの記事3本・テーブル定義書2つ | ① DB `backend/scripts/sql/2026-12-09_update_log_2.2.365.sql` |
| 2 | 新しい request `estate_list`・`estate_map_points`・`estate_price_history`（GET・ログインした人）。経緯度を付ける定時の処理。取り込みで住所が変わったら経緯度を付け直す | ② `backend-express/src/features/estateDb/`（list.ts・geocode.ts 新規・import.ts）・`gateway/registry.ts`・`server.ts` |
| 3 | 新しい request 3つを許可リストに | ① PHP `backend/src/core/express_proxy.php`（2つのリスト）・`backend/src/core/db.php`（`GET_ALLOWED_REQUESTS`） |
| 4 | 画面「土地情報DB」（`/estateDb`）・左のメニュー・版の表示 2.2.365 | ① 画面 `frontend` |

## 順序
```
1. GitHub で v2.2.365 を production へマージ（PR。v2.2.364 のあと）
2. ① SQL：2026-12-09_update_log_2.2.365.sql   ← 1回だけ（表を先に作る）
3. ② VPS：estateDb の更新（新しい request・経緯度の定時の処理）
4. ① PHP：express_proxy.php・db.php
5. ① 画面：ビルドして上げる
```
- ② を先に上げてから ① の PHP を上げる。② は estate_geocode の表を使うので、② より先に SQL を流す。

### 手順2　【① SQL】
```bash
mysql < 2026-12-09_update_log_2.2.365.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW TABLES LIKE 'estate\_geocode';                                       -- 1行
SHOW INDEX FROM estate_listing WHERE Key_name = 'idx_estate_listing_geo';  -- 2行（status・lat）
SELECT category, heading, label FROM menu_item WHERE menu_key = 'estateDb';  -- 4行（order・spec・used は顧客管理、realty は土地情報）
SELECT title FROM guide_article WHERE title IN ('土地情報DB', '土地情報DBの拡張機能', '左のメニュー');  -- 3行
```
- ⚠️ `information_schema` は使わない（① では権限エラー）。
- ⚠️ `ALTER TABLE ... ADD INDEX IF NOT EXISTS` は MariaDB の書き方。① で文法エラーになったら、`SHOW INDEX` で無いことを確かめてから `IF NOT EXISTS` を外して流す。

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
dcp build express-api
dcp up -d express-api
dcp logs express-api | grep -E "estate_(list|map_points|price_history)|estateGeocode"
```
- ログに `estate_list`・`estate_map_points`・`estate_price_history` と `estateGeocode: 土地情報DB の住所からの経緯度の付与を始めます` が出ればよい（`--tail` は付けない。登録の一覧は長い）。
- 起動の30秒後に1回目、そのあと5分ごとに `estateGeocode: 住所 N 件を検索…` が出る（付ける物件が無い回は出ない）。
- ライブラリは増えていない。環境変数 `ESTATE_GEOCODE` は**本番では設定しない**（`off` で止まる。ローカルの試験用）。
- ② から `msearch.gsi.go.jp`（国土地理院）へ HTTPS で外に出られること。出られないと `住所の検索に失敗しました` の警告が出て、経緯度が付かない（一覧はそのまま使える。地図に点が出ないだけ）。

### 手順4　【① PHP】
次の2つを ① に上げる（上書き）。
- `backend/src/core/express_proxy.php`（3つの request を2つのリストに）
- `backend/src/core/db.php`（`GET_ALLOWED_REQUESTS` に3つ）

確認（トークン無しで 401 なら ② まで届いている。404 なら許可リストの漏れ）：
```bash
curl -s 'https://khg-marketing.info/dashboard/api/gateway/?request=estate_list'
curl -s 'https://khg-marketing.info/dashboard/api/gateway/?request=estate_map_points'
curl -s 'https://khg-marketing.info/dashboard/api/gateway/?request=estate_price_history&id=1'
```

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. 【① 画面】左のメニュー「顧客管理」→「土地情報DB」（不動産企画係は「土地情報」）。カード4枚と、取り込み済みの物件が30件ずつ出る。表の下までスクロールで続きが出る。
2. サイト・価格などで絞ると、画面の URL に条件が出る。その URL を再読み込みしても同じ一覧になる。
3. 「履歴」で小窓が出る。「地図」で点が出る（経緯度は ② を上げてから5分ごとに30件ずつ付く。数百件あると全部付くまで1時間ほど）。
4. 【① SQL】
   ```sql
   SELECT geo_source, COUNT(*) FROM estate_listing GROUP BY geo_source;   -- address が増えていく
   SELECT COUNT(*), SUM(lat IS NULL) FROM estate_geocode;                   -- 見つからなかった住所の数
   ```
5. 版の表示が 2.2.365。

## 確かめたこと（ローカル）
すべて ① の PHP（`localhost:8080`）を通して確かめた。ポータルへは通信していない（v2.2.364 で保存した3サイトの一覧の物件を estate_import で入れて試した）。
- **API**（`bk/estate/api365.cjs`。32項目すべて OK）：トークン無しで 401／既定（掲載中・最後に見た日の新しい順・30件）と KPI・市区町村／2ページ目は KPI なし・重ならない／全ページを足すと件数どおり／絞り込み11通り（サイト・区分・価格・坪数・状態・期間・言葉・`%` をワイルドカードにしない・市区町村）で件数が SQL と一致／並べ替え5通りの並びが SQL と一致（空は最後）／**KPI の件数＝カードを押したときの件数**（今日の新着・この7日の値下げ・要確認）／経緯度：国土地理院の答えが問い合わせの市区町村で始まる・鹿児島市の範囲に入る／地図の点は経緯度のある掲載中だけ・絞り込みが効く／履歴（値下げ 9,999→750 と新着）・id が無いと 400・無い物件は 404／取り込みで住所が変わると経緯度を消して付け直す。
- **画面**（Playwright・`localhost:3100`。`bk/estate/screen365.cjs`。12項目すべて OK）：カード4枚／30件→スクロールで60件／サイトを選ぶと URL に `site=suumo`・20件／価格の範囲・並べ替えが URL に出る／条件を消す／値下げのカードで1件・値下げの印／履歴の小窓／地図に件数・凡例・ピンとクラスター／URL に条件を付けて開くと、選ぶ欄・並べ替えの印がその条件になる／画面のエラーなし。
- テーブル定義書の原稿と実物の列が合うこと（`--check`）。型チェック（画面・②）。PHP の文法（express_proxy.php・db.php）。
- ローカルの DB には投入済み（update_log no 473・表・索引・メニュー・記事・定義書）。

## 決めたこと・判断したこと（2026-12-09）
- アットホームの詳細ページの読み取りは見送る（利用者の決定）。経緯度は住所（町名まで）からの推定だけ。地図のピンは白抜き（町の中心）で、サイトの経緯度（将来）とは見た目を変える。
- 町名が空の物件には経緯度を付けない（市の中心に点を立てると誤解されるため）。国土地理院の答えが「都道府県＋市区町村」で始まらないものは使わない。
- ② だけの表なので予備（① の POST）は無い。届かないときは「読み込めませんでした」を出す。
- 価格・坪数は下限（price_min・land_m2_min）で比べる。価格・面積が未定の物件は、その条件を付けると出ない（画面の注意書きと記事に書いた）。
- **再読で直したこと**：KPI「今日の新着」が要確認・終了の物件も数えていて、カードを押した一覧（掲載中だけ）と件数がずれていた。また期間「今日の新着」が「24時間以内」になっていた。新着・値下げの KPI を掲載中だけにし、「今日」を日本時間の0時からにそろえた（`since()`）。履歴の列が狭い画面で縦に折れるのを直した（`white-space: nowrap`）。

## 次の版でやること
- 段階4：同じ土地をサイトをまたいでまとめる（名寄せ）・しばらく見ていない物件を「要確認」に。

## 学ぶべき知識（この版の作業から）
### Docker
1. ② のコンテナの中で関数を1回だけ動かすには `docker exec dashboard-express-api-1 npx tsx -e "import('./src/...').then(...)"`。定時の処理を待たずに試せる（今回は経緯度の付与 geocodeBatch を1回）。
2. `docker exec -i ... mariadb` に SQL を標準入力で渡せば、ファイルをコンテナに写さなくても流せる（テストの準備・後片付け）。
3. 開発中の ② は、ファイルを保存すると自動で読み直す（tsx の watch）。ライブラリを足したときだけ `up -d --build -V` が要る。

### Linux
1. `curl -s 'URL?request=...&id=1'` の URL は一重引用符で囲む（`&` をシェルが「裏で動かす」の意味に取るため）。
2. 外部の API（国土地理院）への通信は、VPS から外へ出られるか（ファイアウォール・DNS）で決まる。ログの警告で気づけるようにしておく。
3. 1秒に1件などの「間隔をあけて順に送る」処理は、ループの中で `sleep` を入れて1件ずつ `await` する（並べて同時に送らない）。

### Express
1. 一覧の request は `offset`・`limit` を受け、`total` と行を返す。KPI・選択肢など重いものは `offset 0` のときだけ付ける（usePagedList の決まり）。
2. 並べ替えの列はリクエストの値をそのまま SQL に入れず、決まった対応表（`SORTS`）から選ぶ（SQL インジェクションを防ぐ）。値はすべて `?` で渡す。
3. 定時の処理は `setInterval(...).unref()` にし、前の回が終わっていなければ飛ばす（`running` の旗）。例外は外に出さずログに書く。

### SQL
1. `LIKE` の言葉に `%`・`_` が入るとワイルドカードになる。`\\` を前に付けて文字として探す（テストで「%」が0件になることを確かめた）。
2. `ORDER BY col IS NULL, col ASC` で、向きにかかわらず空の行を最後に回せる。最後に `id DESC` を足すと、同じ値の並びが毎回同じになる（ページ送りで重ならない）。
3. `EXISTS (SELECT 1 FROM 履歴 WHERE ...)` で「この7日に値下げの履歴がある物件」を、行を増やさずに絞れる。

### React
1. 絞り込みは「入力中の値（filter）」と「送っている条件（cond）」を分ける。選ぶ欄はすぐ cond に移し、数・言葉の欄は「表示」か Enter で移す（1文字ごとに読み直さない）。
2. 地図は1回だけ作り、点が変わったらクラスターの中身だけ差し替える（`clearMarkers`→`addMarkers`）。作り直すと地図が毎回ちらつく。
3. 地図の小窓の文字は `textContent` で入れる（物件名に記号やタグが入っていても HTML として読まれない）。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 何か |
|---|---|---|
| backend-express/src/features/estateDb/ | **list.ts**（新規） | 関数 runEstateList・runEstateMapPoints・runEstatePriceHistory、buildWhere（絞り込み）・listMeta（KPI・市区町村）・since・toRow |
| 〃 | **geocode.ts**（新規） | 関数 lookupAddress・geocodeBatch・startEstateGeocodeScheduler、applyCached |
| 〃 | **import.ts** | 住所（都道府県・市区町村・町名）が変わったら、住所から付けた経緯度を消す（moved） |
| backend-express/src/gateway/ | **registry.ts** | request `estate_list`・`estate_map_points`・`estate_price_history`（GET・staff） |
| backend-express/src/ | **server.ts** | startEstateGeocodeScheduler() を起動時に |
| backend/src/core/ | **express_proxy.php**・**db.php** | 3つの request を許可リストに |
| frontend/src/components/estateDb/ | **EstateDb.tsx**・**EstateMap.tsx**・**EstateHistoryModal.tsx**・**estateDbTypes.ts**（新規） | 画面「土地情報DB」（接頭辞 edb_）・地図（emp_）・履歴の小窓（ehm_）・型と表示の名前 |
| frontend/src/components/header/ | **headerScreens.tsx** | '反響管理/土地情報DB'（/estateDb） |
| frontend/src/components/menu/ | **menuDefaults.ts** | estateDb（注文・建売・中古は顧客管理、不動産企画は見出し「土地情報」） |
| frontend/src/components/guide/ | **guideScreens.ts** | GUIDE_SCREENS に「土地情報DB」 |
| frontend/src/utils/ | **version.ts** | newVersion 2.2.365 |
| backend/scripts/sql/ | **2026-12-09_update_log_2.2.365.sql**（新規） | update_log・estate_geocode・索引・左のメニュー・業務ガイド・定義書 |
| backend/scripts/tabledef/tables/ | **estate_geocode.md**（新規）・**estate_listing.md** | 定義書の原稿 |
| backend/scripts/guide/articles/common/ | **screen-277.md**（新規）・screen-275.md・screen-104.md | 業務ガイド |
| backend/scripts/estimate_2l/ | **result_api.php** | 2L 見積もりのクローラー対策の写し（docs/mitsumori-spam-guard-20261209.md） |

## 業務ガイドの記事
- 「**土地情報DB**」（新規・全事業共通）：開き方、上のカード、絞り込み（価格・坪数は下限で比べる注意）、一覧（並べ替え・印・続きの読み込み・履歴）、地図（白抜きのピンは町の中心・地図に出ない物件）、URL に条件が入ること、社内ルールの確認。
- 「**土地情報DBの拡張機能**」：「探す画面は準備中」を、[[土地情報DB]] の画面で探せる、に直した。関係する記事に足した。
- 「**左のメニュー**」：注文営業の顧客管理に「土地情報DB」、不動産企画係の見出しに「土地情報」を足した。

## テーブル定義書
- **estate_geocode**（新規）：住所→経緯度の控え。
- **estate_listing**：lat・lng・geo_source の説明（付け方・住所が変わったときの付け直し）と、読む画面の説明。

## 変更したコード（レビュー用）
### backend-express/src/features/estateDb/list.ts（新規）
```ts
/**
 * v2.2.365 土地情報DB の画面（components/estateDb/EstateDb.tsx）が読む GET 3本。
 *
 * ─────────────────────────────────────────────
 *   estate_list           一覧を offset／limit で（usePagedList）。KPI・市区町村の選択肢は offset 0 のときだけ
 *   estate_map_points     地図の点（絞り込みは一覧と同じ。経緯度のある物件だけ・軽い形）
 *   estate_price_history  1物件の履歴（新着・値下げ・値上げ・再掲載・項目の変化）
 *
 * ⚠️ 絞り込みのキーは画面の URL にも出る（GET 化の決まり）。site・city・type・status・priceMin・priceMax・tsuboMin・tsuboMax・recent・q・sort・dir。
 * ⚠️ 価格は price_min（万円）、坪数は land_m2_min × 0.3025 で比べる（幅のある物件は下限で）。価格・面積が未定の物件は、その条件を付けると出ない。
 * ⚠️ 状態の既定は active（掲載中）。'all' で全部。
 * ⚠️ ② だけの表なので、① の予備（POST）は無い。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { query, type SqlParam } from '../../db/pool';
import { SITES } from './sites';

const TSUBO_PER_M2 = 0.3025;
const TYPES = ['land', 'conditional', 'subdivision', 'other'] as const;
const STATUSES = ['active', 'check', 'ended'] as const;
/** 期間の絞り込み：新着（初めて見た日）・値下げ（値下げの履歴の日）。⚠️ days 0 は今日（日本時間の0時から。KPI の「今日の新着」と同じ） */
const RECENT: Record<string, { kind: 'new' | 'down'; days: number }> = {
  new1: { kind: 'new', days: 0 }, new7: { kind: 'new', days: 7 }, new30: { kind: 'new', days: 30 },
  down7: { kind: 'down', days: 7 }, down30: { kind: 'down', days: 30 },
};
/** 並べ替えのキー → 列（⚠️ NULL は向きにかかわらず最後） */
const SORTS: Record<string, string> = {
  lastSeen: 'l.last_seen_at',
  firstSeen: 'l.first_seen_at',
  price: 'l.price_min',
  tsubo: 'l.land_m2_min',
  tsuboPrice: 'l.tsubo_price',
};
const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;
/** 地図に出す点の上限 */
const MAX_POINTS = 5000;

const jst = (offsetDays = 0): string =>
  new Date(Date.now() + 9 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 19).replace('T', ' ');
/** 期間の始まり（days 0 は今日の0時） */
const since = (days: number): string => (days === 0 ? `${jst().slice(0, 10)} 00:00:00` : jst(-days));
const str = (v: unknown, max = 100): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (v: unknown): number | null => {
  const s = str(v, 20);
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const oneOf = <T extends string>(v: unknown, list: readonly T[]): T | '' => (list.includes(str(v) as T) ? (str(v) as T) : '');

/** 絞り込みの WHERE（一覧・地図で同じ） */
const buildWhere = (p: Record<string, unknown>): { where: string; params: SqlParam[] } => {
  const conds: string[] = [];
  const params: SqlParam[] = [];
  const site = oneOf(p.site, SITES);
  if (site) { conds.push('l.site = ?'); params.push(site); }
  const city = str(p.city, 50);
  if (city) { conds.push('l.city = ?'); params.push(city); }
  const type = oneOf(p.type, TYPES);
  if (type) { conds.push('l.property_type = ?'); params.push(type); }
  const status = str(p.status) === 'all' ? 'all' : oneOf(p.status, STATUSES) || 'active';
  if (status !== 'all') { conds.push('l.status = ?'); params.push(status); }
  const priceMin = num(p.priceMin);
  if (priceMin !== null) { conds.push('l.price_min >= ?'); params.push(priceMin); }
  const priceMax = num(p.priceMax);
  if (priceMax !== null) { conds.push('l.price_min <= ?'); params.push(priceMax); }
  const tsuboMin = num(p.tsuboMin);
  if (tsuboMin !== null) { conds.push('l.land_m2_min >= ?'); params.push(tsuboMin / TSUBO_PER_M2); }
  const tsuboMax = num(p.tsuboMax);
  if (tsuboMax !== null) { conds.push('l.land_m2_min <= ?'); params.push(tsuboMax / TSUBO_PER_M2); }
  const recent = RECENT[str(p.recent)];
  if (recent?.kind === 'new') { conds.push('l.first_seen_at >= ?'); params.push(since(recent.days)); }
  if (recent?.kind === 'down') {
    conds.push("EXISTS (SELECT 1 FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_down' AND h.created_at >= ?)");
    params.push(since(recent.days));
  }
  const q = str(p.q, 50);
  if (q) {
    conds.push('(l.title LIKE ? OR l.address_raw LIKE ? OR l.company LIKE ? OR l.access LIKE ?)');
    const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    params.push(like, like, like, like);
  }
  return { where: conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '', params };
};

interface ListRow extends RowDataPacket {
  id: number;
  site: string;
  site_listing_id: string;
  url: string;
  title: string;
  property_type: string;
  price_text: string;
  price_min: string | null;
  land_area_text: string;
  land_m2_min: string | null;
  tsubo_price: string | null;
  coverage_ratio: string | null;
  floor_area_ratio: string | null;
  address_raw: string;
  city: string;
  town: string;
  access: string;
  company: string;
  building_condition: string;
  status: string;
  geo_source: string;
  first_seen_at: string;
  last_seen_at: string;
  down_at: string | null;
  up_at: string | null;
}

const toNum = (v: string | null): number | null => (v === null ? null : Number(v));

const toRow = (r: ListRow) => ({
  id: r.id,
  site: r.site,
  siteListingId: r.site_listing_id,
  url: r.url,
  title: r.title,
  propertyType: r.property_type,
  priceText: r.price_text,
  priceMin: toNum(r.price_min),
  landAreaText: r.land_area_text,
  landM2: toNum(r.land_m2_min),
  tsubo: r.land_m2_min === null ? null : Math.round(Number(r.land_m2_min) * TSUBO_PER_M2 * 100) / 100,
  tsuboPrice: toNum(r.tsubo_price),
  coverage: toNum(r.coverage_ratio),
  floorArea: toNum(r.floor_area_ratio),
  address: r.address_raw,
  city: r.city,
  town: r.town,
  access: r.access,
  company: r.company,
  buildingCondition: r.building_condition,
  status: r.status,
  geoSource: r.geo_source,
  firstSeenAt: r.first_seen_at,
  lastSeenAt: r.last_seen_at,
  /** 直近の値下げ・値上げの日時（無ければ null） */
  downAt: r.down_at,
  upAt: r.up_at,
});

interface CountRow extends RowDataPacket { n: number }
interface CityRow extends RowDataPacket { city: string; n: number }

/**
 * KPI（絞り込みに関係なく全体）と市区町村の選択肢（掲載中の件数つき）。offset 0 のときだけ。
 * ⚠️ 新着・値下げは掲載中だけ数える（カードを押したときの絞り込み recent=new1・down7 と同じ件数になるように）
 */
const listMeta = async () => {
  const [[kpi], [down], cities] = await Promise.all([
    query<RowDataPacket & { active: number; check_count: number; new_today: number }>(
      `SELECT SUM(status = 'active') AS active, SUM(status = 'check') AS check_count, SUM(status = 'active' AND first_seen_at >= ?) AS new_today FROM estate_listing`,
      [since(RECENT.new1.days)],
    ),
    query<CountRow>(
      `SELECT COUNT(DISTINCT h.listing_id) AS n FROM estate_listing_history h JOIN estate_listing l ON l.id = h.listing_id
        WHERE l.status = 'active' AND h.change_type = 'price_down' AND h.created_at >= ?`,
      [since(RECENT.down7.days)],
    ),
    query<CityRow>("SELECT city, COUNT(*) AS n FROM estate_listing WHERE status = 'active' AND city <> '' GROUP BY city ORDER BY n DESC, city"),
  ]);
  return {
    kpi: {
      active: Number(kpi?.active ?? 0),
      newToday: Number(kpi?.new_today ?? 0),
      priceDownWeek: Number(down?.n ?? 0),
      check: Number(kpi?.check_count ?? 0),
    },
    cities: cities.map((c) => ({ city: c.city, count: Number(c.n) })),
  };
};

export const runEstateList = async (body: unknown) => {
  const p = (body ?? {}) as Record<string, unknown>;
  const { where, params } = buildWhere(p);
  const offset = Math.max(0, Math.floor(num(p.offset) ?? 0));
  const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(num(p.limit) ?? DEFAULT_LIMIT)));
  const column = SORTS[str(p.sort)] ?? SORTS.lastSeen;
  const dir = str(p.dir) === 'asc' ? 'ASC' : 'DESC';

  const [rows, [count], meta] = await Promise.all([
    query<ListRow>(
      `SELECT l.id, l.site, l.site_listing_id, l.url, l.title, l.property_type, l.price_text, l.price_min, l.land_area_text, l.land_m2_min,
              l.tsubo_price, l.coverage_ratio, l.floor_area_ratio, l.address_raw, l.city, l.town, l.access, l.company,
              l.building_condition, l.status, l.geo_source, l.first_seen_at, l.last_seen_at,
              (SELECT MAX(h.created_at) FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_down') AS down_at,
              (SELECT MAX(h.created_at) FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_up') AS up_at
         FROM estate_listing l ${where}
        ORDER BY ${column} IS NULL, ${column} ${dir}, l.id DESC
        LIMIT ${limit} OFFSET ${offset}`,
      params,
    ),
    query<CountRow>(`SELECT COUNT(*) AS n FROM estate_listing l ${where}`, params),
    offset === 0 ? listMeta() : Promise.resolve(null),
  ]);
  return { status: 'ok', rows: rows.map(toRow), total: Number(count?.n ?? 0), offset, ...(meta ?? {}) };
};

interface PointRow extends RowDataPacket {
  id: number;
  site: string;
  url: string;
  title: string;
  price_text: string;
  land_m2_min: string | null;
  address_raw: string;
  lat: string;
  lng: string;
  geo_source: string;
}

export const runEstateMapPoints = async (body: unknown) => {
  const { where, params } = buildWhere((body ?? {}) as Record<string, unknown>);
  const geoWhere = `${where ? `${where} AND` : 'WHERE'} l.lat IS NOT NULL AND l.lng IS NOT NULL`;
  const [points, [count]] = await Promise.all([
    query<PointRow>(
      `SELECT l.id, l.site, l.url, l.title, l.price_text, l.land_m2_min, l.address_raw, l.lat, l.lng, l.geo_source
         FROM estate_listing l ${geoWhere} ORDER BY l.last_seen_at DESC LIMIT ${MAX_POINTS + 1}`,
      params,
    ),
    query<CountRow>(`SELECT COUNT(*) AS n FROM estate_listing l ${where}`, params),
  ]);
  return {
    status: 'ok',
    total: Number(count?.n ?? 0),
    truncated: points.length > MAX_POINTS,
    points: points.slice(0, MAX_POINTS).map((r) => ({
      id: r.id,
      site: r.site,
      url: r.url,
      title: r.title,
      priceText: r.price_text,
      tsubo: r.land_m2_min === null ? null : Math.round(Number(r.land_m2_min) * TSUBO_PER_M2 * 100) / 100,
      address: r.address_raw,
      lat: Number(r.lat),
      lng: Number(r.lng),
      geoSource: r.geo_source,
    })),
  };
};

interface HistoryRow extends RowDataPacket {
  id: number;
  change_type: string;
  price_before: string | null;
  price_after: string | null;
  before_json: string | null;
  after_json: string | null;
  created_at: string;
  staff_name: string | null;
}

const parseJson = (s: string | null): Record<string, unknown> | null => {
  if (!s) return null;
  try {
    const v = JSON.parse(s) as unknown;
    return v && typeof v === 'object' ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};

export const runEstatePriceHistory = async (body: unknown) => {
  const id = Math.floor(num((body as Record<string, unknown> | null)?.id) ?? 0);
  if (id <= 0) return { httpStatus: 400, body: { status: 'error', message: 'id がありません' } };
  const [[listing], history] = await Promise.all([
    query<ListRow>(
      `SELECT l.*, NULL AS down_at, NULL AS up_at FROM estate_listing l WHERE l.id = ?`,
      [id],
    ),
    query<HistoryRow>(
      `SELECT h.id, h.change_type, h.price_before, h.price_after, h.before_json, h.after_json, h.created_at, s.name AS staff_name
         FROM estate_listing_history h LEFT JOIN staff s ON s.id = h.staff_id
        WHERE h.listing_id = ? ORDER BY h.created_at DESC, h.id DESC LIMIT 200`,
      [id],
    ),
  ]);
  if (!listing) return { httpStatus: 404, body: { status: 'error', message: '物件が見つかりません' } };
  return {
    httpStatus: 200,
    body: {
      status: 'ok',
      listing: toRow(listing),
      history: history.map((h) => ({
        id: h.id,
        changeType: h.change_type,
        priceBefore: toNum(h.price_before),
        priceAfter: toNum(h.price_after),
        before: parseJson(h.before_json),
        after: parseJson(h.after_json),
        createdAt: h.created_at,
        staffName: h.staff_name ?? '',
      })),
    },
  };
};
```

### backend-express/src/features/estateDb/geocode.ts（新規）
```ts
/**
 * v2.2.365 土地情報DB：住所（都道府県＋市区町村＋町名）から経緯度を付ける定時の処理。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 問い合わせ先は国土地理院の住所検索 API（無料・キー不要）。⚠️ ポータルのサイトには一切アクセスしない。
 * ⚠️ 1秒に1件まで（GAP_MS）。1回に BATCH 件の住所。⚠️ 同じ住所は2度問い合わせない（estate_geocode に控える。見つからなかった住所も）。
 * ⚠️ 一覧の住所はたいてい町名止まりなので、点は町の中心になる（geo_source = 'address'。画面ではピンの見た目を変える）。
 * ⚠️ 町名が空の物件（市区町村までしか分からない）は付けない（市の中心に点を立てると誤解されるため）。
 * ⚠️ 答えの住所（title）が「都道府県＋市区町村」で始まらないものは使わない（別の町に点を立てないため）。
 * ⚠️ 通信の失敗は控えに入れない（次の回にまた問い合わせる）。⚠️ 例外を外に出さない作り。
 * ⚠️ ESTATE_GEOCODE=off で止められる（ローカルの試験用。本番では設定しない）。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { execute, query } from '../../db/pool';
import { logger } from '../../utils/logger';

const GSI_URL = 'https://msearch.gsi.go.jp/address-search/AddressSearch?q=';
/** 問い合わせの間隔（1秒に1件まで） */
const GAP_MS = 1100;
/** 1回に問い合わせる住所の数 */
const BATCH = 30;
/** 定時の間隔 */
const INTERVAL_MS = 5 * 60_000;
const TIMEOUT_MS = 10_000;

const jst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface PendingRow extends RowDataPacket {
  address: string;
  prefCity: string;
}

type GeoAnswer = { lat: number; lng: number; title: string } | null;

/** 国土地理院に1件問い合わせる。見つからなければ null。⚠️ 通信の失敗は例外 */
export const lookupAddress = async (address: string, prefCity: string): Promise<GeoAnswer> => {
  const res = await fetch(GSI_URL + encodeURIComponent(address), { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const list = (await res.json()) as Array<{ geometry?: { coordinates?: [number, number] }; properties?: { title?: string } }>;
  const hit = (Array.isArray(list) ? list : []).find((f) => (f.properties?.title ?? '').startsWith(prefCity) && f.geometry?.coordinates?.length === 2);
  if (!hit) return null;
  const [lng, lat] = hit.geometry!.coordinates!;
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng, title: hit.properties!.title! } : null;
};

/** 控えにある経緯度を、まだ付いていない物件に写す。写した件数を返す */
const applyCached = async (): Promise<number> => {
  const result = await execute(
    `UPDATE estate_listing l JOIN estate_geocode g ON g.address = CONCAT(l.pref, l.city, l.town)
        SET l.lat = g.lat, l.lng = g.lng, l.geo_source = 'address'
      WHERE l.geo_source = 'none' AND l.town <> '' AND g.lat IS NOT NULL`,
  );
  return result.affectedRows;
};

/** 1回分：控えに無い住所を BATCH 件まで問い合わせて控え、物件に写す */
export const geocodeBatch = async (): Promise<{ looked: number; found: number; applied: number }> => {
  let applied = await applyCached();
  const pending = await query<PendingRow>(
    `SELECT DISTINCT CONCAT(l.pref, l.city, l.town) AS address, CONCAT(l.pref, l.city) AS prefCity
       FROM estate_listing l LEFT JOIN estate_geocode g ON g.address = CONCAT(l.pref, l.city, l.town)
      WHERE l.geo_source = 'none' AND l.pref <> '' AND l.city <> '' AND l.town <> '' AND g.address IS NULL
      LIMIT ${BATCH}`,
  );
  let found = 0;
  let looked = 0;
  for (const [i, row] of pending.entries()) {
    if (i > 0) await sleep(GAP_MS);
    let answer: GeoAnswer;
    try {
      answer = await lookupAddress(row.address, row.prefCity);
    } catch (error) {
      logger.warn(`estateGeocode: 住所の検索に失敗しました（次の回にまた試します）: ${(error as Error).message}`);
      break;
    }
    looked += 1;
    if (answer) found += 1;
    await execute(
      `INSERT INTO estate_geocode (address, lat, lng, matched_title, created_at) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE lat = VALUES(lat), lng = VALUES(lng), matched_title = VALUES(matched_title), created_at = VALUES(created_at)`,
      [row.address, answer?.lat ?? null, answer?.lng ?? null, answer?.title ?? '', jst()],
    );
  }
  if (looked > 0) applied += await applyCached();
  return { looked, found, applied };
};

let running = false;

export const startEstateGeocodeScheduler = (): void => {
  if (process.env.ESTATE_GEOCODE === 'off') {
    logger.info('estateGeocode: ESTATE_GEOCODE=off のため、住所からの経緯度の付与は動かしません');
    return;
  }
  const tick = (): void => {
    if (running) return;
    running = true;
    geocodeBatch()
      .then((r) => { if (r.looked > 0 || r.applied > 0) logger.info(`estateGeocode: 住所 ${r.looked} 件を検索（見つかった ${r.found} 件）・物件 ${r.applied} 件に経緯度を付けました`); })
      .catch((error: unknown) => logger.error('estateGeocode: 経緯度の付与に失敗しました', error))
      .finally(() => { running = false; });
  };
  setTimeout(tick, 30_000).unref();
  setInterval(tick, INTERVAL_MS).unref();
  logger.info('estateGeocode: 土地情報DB の住所からの経緯度の付与を始めます（5分ごと・1秒に1件まで）');
};
```

### frontend/src/components/estateDb/EstateDb.tsx（新規）
```tsx
import React, { useMemo, useRef, useState } from 'react';
import { usePagedList } from '../../shared/hooks/usePagedList';
import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
import DataLoading from '../../shared/ui/DataLoading';
import SortableTh from '../../shared/ui/SortableTh';
import { useListUrlSync } from '../database/listUrl';
import EstateHistoryModal from './EstateHistoryModal';
import EstateMap from './EstateMap';
import {
    EMPTY_FILTER, FILTER_KEYS, RECENT_LABEL, SITE_LABEL, STATUS_LABEL, TYPE_LABEL, dayOf, siteLabel,
    type EstateFilter, type EstateListMeta, type EstatePoints, type EstateRow,
} from './estateDbTypes';

/**
 * 土地情報DB（v2.2.365 新規）。左のメニュー「土地情報DB」（ページ。header/headerScreens.tsx の '/estateDb'）。
 *
 * ─────────────────────────────────────────────
 *   社員が Chrome の拡張機能（estate-collector/）でポータルの土地の一覧を見て集めた物件を、絞り込んで一覧と地図で探す。
 *   ② estate_list（GET。30件ずつ・表の下までスクロールで続き。usePagedList）／estate_map_points（地図の点）／estate_price_history（履歴の小窓）。
 *
 * ⚠️ 絞り込み・並べ替えは画面の URL にも出す（キーは ② に送るキーと同じ。既定の並び（最後に見た日の新しい順）と空の条件は出さない）。
 * ⚠️ ② だけの表なので予備（POST）は無い。届かないときは「読み込めませんでした」と出す。
 * ⚠️ 地図は「地図」を選んだときだけ読む。⚠️ 一覧の住所はたいてい町名止まりなので、地図の点は町の中心のことが多い（白抜きのピン）。
 * ⚠️ 見た目は GoogleReview.tsx・EstateImportStatus.tsx に合わせる（接頭辞 edb_）。⚠️ 閉じるボタンは無い（ページ）。
 * ─────────────────────────────────────────────
 */
type View = 'list' | 'map';
type SortKey = 'lastSeen' | 'firstSeen' | 'price' | 'tsubo' | 'tsuboPrice';
const DEFAULT_SORT: { sort: SortKey; dir: 'asc' | 'desc' } = { sort: 'lastSeen', dir: 'desc' };
const SORT_KEYS: SortKey[] = ['lastSeen', 'firstSeen', 'price', 'tsubo', 'tsuboPrice'];
/** 並べ替えの最初の向き（価格・坪単価は安い順から） */
const FIRST_DIR: Record<SortKey, 'asc' | 'desc'> = { lastSeen: 'desc', firstSeen: 'desc', price: 'asc', tsubo: 'desc', tsuboPrice: 'asc' };

const noFallback = async (): Promise<never> => { throw new Error('estate_list は ② だけ（予備なし）'); };

const CSS = `
.edb_wrap { font-size: 13px; color: #1f2937; height: 100%; display: flex; flex-direction: column; padding: 12px 40px 20px; box-sizing: border-box; overflow: auto; }
.edb_inner { width: 100%; max-width: 1600px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
.edb_note { font-size: 11px; color: #6b7280; }
.edb_bar { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; }
.edb_label { font-size: 11px; color: #6b7280; margin-bottom: 2px; }
.edb_range { display: flex; align-items: center; gap: 4px; }
.edb_range input { width: 80px; }
.edb_kpi { display: flex; gap: 10px; flex-wrap: wrap; }
.edb_kpi_card { flex: 1 1 140px; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; cursor: pointer; text-align: left; }
.edb_kpi_card:hover { border-color: #93c5fd; }
.edb_kpi_label { font-size: 11px; color: #6b7280; }
.edb_kpi_value { font-size: 20px; font-weight: 700; line-height: 1.2; font-variant-numeric: tabular-nums; }
.edb_kpi_value.is_new { color: #b91c1c; }
.edb_kpi_value.is_down { color: #c2410c; }
.edb_kpi_value.is_check { color: #b45309; }
.edb_tabs { display: flex; gap: 6px; align-items: center; }
.edb_tab { border: 1px solid #d1d5db; background: #fff; color: #374151; border-radius: 999px; padding: 4px 14px; font-size: 12px; font-weight: 700; cursor: pointer; }
.edb_tab.is_active { background: #1d4ed8; border-color: #1d4ed8; color: #fff; }
.edb_count { font-size: 12px; color: #4b5563; margin-left: 8px; }
.edb_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; }
.edb_caution { font-size: 11px; color: #92400e; line-height: 1.8; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 8px 12px; }
.edb_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; max-height: calc(100vh - 330px); min-height: 260px; }
.edb_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.edb_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 9px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
.edb_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
.edb_row:hover > .edb_td { background: #f8fafc; }
.edb_num { white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; }
.edb_time { white-space: nowrap; font-variant-numeric: tabular-nums; }
.edb_title { font-weight: 700; color: #1d4ed8; overflow-wrap: anywhere; }
.edb_sub { font-size: 11px; color: #9ca3af; overflow-wrap: anywhere; }
.edb_pill { display: inline-block; border-radius: 999px; font-size: 10.5px; font-weight: 700; padding: 0 7px; margin-right: 4px; white-space: nowrap; }
.edb_pill.is_new { background: #fee2e2; color: #991b1b; }
.edb_pill.is_down { background: #ffedd5; color: #9a3412; }
.edb_pill.is_up { background: #e0e7ff; color: #3730a3; }
.edb_pill.is_check { background: #fef3c7; color: #92400e; }
.edb_pill.is_type { background: #f1f5f9; color: #334155; }
.edb_link { border: none; background: none; padding: 0; color: #1d4ed8; cursor: pointer; font: inherit; white-space: nowrap; }
.edb_link:hover { text-decoration: underline; }
.edb_empty { text-align: center; color: #9ca3af; padding: 32px 0; }
@media (max-width: 900px) { .edb_wrap { padding: 12px 16px 16px; } }
`;

/** 直近7日の印（新着・値下げ・値上げ） */
const isRecent = (s: string | null, days = 7): boolean => {
    if (!s) return false;
    const t = Date.parse(s.replace(' ', 'T') + '+09:00');
    return Number.isFinite(t) && Date.now() - t < days * 86400e3;
};

const EstateDb = () => {
    /** 開いたときの URL の条件（⚠️ state の初期値にだけ使う） */
    const [initUrl] = useState(() => new URLSearchParams(window.location.search));
    const initial = useMemo(() => {
        const f = { ...EMPTY_FILTER };
        FILTER_KEYS.forEach((k) => { f[k] = initUrl.get(k) ?? ''; });
        const sort = SORT_KEYS.includes(initUrl.get('sort') as SortKey) ? (initUrl.get('sort') as SortKey) : DEFAULT_SORT.sort;
        const dir: 'asc' | 'desc' = initUrl.get('dir') === 'asc' ? 'asc' : initUrl.get('dir') === 'desc' ? 'desc' : DEFAULT_SORT.dir;
        return { f, sort, dir };
    }, [initUrl]);
    /** 入力欄（⚠️ 数・言葉の欄は「表示」で cond に移す。選ぶ欄はすぐ移す） */
    const [filter, setFilter] = useState<EstateFilter>(initial.f);
    /** ② に送っている条件 */
    const [cond, setCond] = useState<EstateFilter>(initial.f);
    const [sort, setSort] = useState<{ sort: SortKey; dir: 'asc' | 'desc' }>({ sort: initial.sort, dir: initial.dir });
    const [view, setView] = useState<View>('list');
    const [historyId, setHistoryId] = useState<number | null>(null);

    /** ② に送る絞り込み（⚠️ 空の条件は送らない。地図も同じ） */
    const filterParams = useMemo(() => {
        const p: Record<string, string> = {};
        FILTER_KEYS.forEach((k) => { if (cond[k] !== '') p[k] = cond[k]; });
        return p;
    }, [cond]);
    const listParams = useMemo(() => (
        sort.sort === DEFAULT_SORT.sort && sort.dir === DEFAULT_SORT.dir ? filterParams : { ...filterParams, sort: sort.sort, dir: sort.dir }
    ), [filterParams, sort]);
    useListUrlSync(listParams, 1, 20, []);

    const tableWrapRef = useRef<HTMLDivElement>(null);
    const { rows, total, meta, loading, error, onScroll } = usePagedList<EstateRow>({
        request: 'estate_list', params: listParams, scrollRef: tableWrapRef, fallback: noFallback, scrollEnabled: view === 'list',
    });
    const info = meta.kpi ? (meta as unknown as EstateListMeta) : null;
    const map = useGatewayGet<EstatePoints>('estate_map_points', filterParams, { enabled: view === 'map' });

    const apply = (patch: Partial<EstateFilter> = {}) => {
        const next = { ...filter, ...patch };
        setFilter(next);
        setCond(next);
    };
    const toggleSort = (key: SortKey) =>
        setSort((s) => (s.sort === key ? { sort: key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { sort: key, dir: FIRST_DIR[key] }));
    const mark = (key: SortKey) => (sort.sort === key ? (sort.dir === 'asc' ? '▲' : '▼') : '');

    const kpi = (label: string, value: number, tone: string, patch: Partial<EstateFilter>) => (
        <button type="button" className="edb_kpi_card" title="押すとこの条件で絞ります" onClick={() => apply({ ...EMPTY_FILTER, ...patch })}>
            <div className="edb_kpi_label">{label}</div>
            <div className={`edb_kpi_value${tone ? ` is_${tone}` : ''}`}>{value.toLocaleString()}</div>
        </button>
    );
    const select = (key: keyof EstateFilter, label: string, options: [string, string][], width: number, empty = 'すべて') => (
        <div>
            <div className="edb_label">{label}</div>
            <select className="form-select form-select-sm" style={{ width }} value={filter[key]} aria-label={label}
                onChange={(e) => apply({ [key]: e.target.value })}>
                <option value="">{empty}</option>
                {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
        </div>
    );
    const range = (label: string, minKey: keyof EstateFilter, maxKey: keyof EstateFilter, unit: string) => (
        <div>
            <div className="edb_label">{label}（{unit}）</div>
            <div className="edb_range">
                <input type="number" min={0} className="form-control form-control-sm" value={filter[minKey]} aria-label={`${label}の下限`}
                    onChange={(e) => setFilter((f) => ({ ...f, [minKey]: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} />
                <span className="edb_note">〜</span>
                <input type="number" min={0} className="form-control form-control-sm" value={filter[maxKey]} aria-label={`${label}の上限`}
                    onChange={(e) => setFilter((f) => ({ ...f, [maxKey]: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} />
            </div>
        </div>
    );

    return (
        <div className="edb_wrap">
            <style>{CSS}</style>
            <div className="edb_inner">
                <div className="edb_note">
                    社員が Chrome の拡張機能「土地情報DB 取り込み」でアットホーム・SUUMO・HOME'S の土地の一覧を見たときに集まった物件です。
                    見ていないエリア・ページの物件は入りません。
                </div>

                {info && (
                    <div className="edb_kpi">
                        {kpi('掲載中', info.kpi.active, '', {})}
                        {kpi('今日の新着', info.kpi.newToday, 'new', { recent: 'new1' })}
                        {kpi('この7日の値下げ', info.kpi.priceDownWeek, 'down', { recent: 'down7' })}
                        {kpi('要確認', info.kpi.check, 'check', { status: 'check' })}
                    </div>
                )}

                <div className="edb_bar">
                    {select('site', 'サイト', Object.entries(SITE_LABEL), 130)}
                    {select('city', '市区町村', (info?.cities ?? []).map((c) => [c.city, `${c.city}（${c.count}）`]), 170)}
                    {select('type', '区分', Object.entries(TYPE_LABEL), 120)}
                    {range('価格', 'priceMin', 'priceMax', '万円')}
                    {range('坪数', 'tsuboMin', 'tsuboMax', '坪')}
                    {select('recent', '期間', Object.entries(RECENT_LABEL), 150, '指定なし')}
                    <div>
                        <div className="edb_label">状態</div>
                        <select className="form-select form-select-sm" style={{ width: 110 }} value={filter.status} aria-label="状態"
                            onChange={(e) => apply({ status: e.target.value })}>
                            <option value="">掲載中</option>
                            <option value="check">要確認</option>
                            <option value="ended">終了</option>
                            <option value="all">すべて</option>
                        </select>
                    </div>
                    <div>
                        <div className="edb_label">言葉（物件名・所在地・会社・交通）</div>
                        <input type="search" className="form-control form-control-sm" style={{ width: 200 }} value={filter.q} aria-label="言葉"
                            onChange={(e) => setFilter((f) => ({ ...f, q: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} />
                    </div>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => apply()}>表示</button>
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => apply({ ...EMPTY_FILTER })}>条件を消す</button>
                </div>

                <div className="edb_tabs" role="tablist">
                    {([['list', '一覧'], ['map', '地図']] as [View, string][]).map(([v, label]) => (
                        <button key={v} type="button" role="tab" aria-selected={view === v} className={`edb_tab${view === v ? ' is_active' : ''}`}
                            onClick={() => setView(v)}>{label}</button>
                    ))}
                    {view === 'list' && <span className="edb_count"><b>{total.toLocaleString()}</b> 件</span>}
                </div>

                {error !== '' && <div className="edb_error" role="alert">{error}</div>}

                {view === 'map' && <EstateMap data={map.data} loading={map.loading} error={map.error} onHistory={setHistoryId} />}

                {view === 'list' && (
                    <div className="edb_table_wrap" ref={tableWrapRef} onScroll={onScroll}>
                        <table className="edb_table">
                            <thead>
                                <tr>
                                    <th className="edb_th">物件</th>
                                    <th className="edb_th">所在地・交通</th>
                                    <SortableTh className="edb_th" numClass="edb_num" label="価格" mark={mark('price')} onClick={() => toggleSort('price')} />
                                    <SortableTh className="edb_th" numClass="edb_num" label="坪数" mark={mark('tsubo')} onClick={() => toggleSort('tsubo')} />
                                    <SortableTh className="edb_th" numClass="edb_num" label="坪単価" mark={mark('tsuboPrice')} onClick={() => toggleSort('tsuboPrice')} />
                                    <th className="edb_th edb_num">建ぺい／容積</th>
                                    <th className="edb_th">掲載会社</th>
                                    <SortableTh className="edb_th" label="初めて見た日" mark={mark('firstSeen')} onClick={() => toggleSort('firstSeen')} />
                                    <SortableTh className="edb_th" label="最後に見た日" mark={mark('lastSeen')} onClick={() => toggleSort('lastSeen')} />
                                    <th className="edb_th">履歴</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((r) => (
                                    <tr key={r.id} className="edb_row">
                                        <td className="edb_td" style={{ minWidth: 240 }}>
                                            <div>
                                                {isRecent(r.firstSeenAt) && <span className="edb_pill is_new">新着</span>}
                                                {isRecent(r.downAt) && <span className="edb_pill is_down">値下げ</span>}
                                                {isRecent(r.upAt) && <span className="edb_pill is_up">値上げ</span>}
                                                {r.status !== 'active' && <span className="edb_pill is_check">{STATUS_LABEL[r.status] ?? r.status}</span>}
                                                <span className="edb_pill is_type">{TYPE_LABEL[r.propertyType] ?? r.propertyType}</span>
                                            </div>
                                            <a className="edb_title" href={r.url} target="_blank" rel="noopener noreferrer" title={`${siteLabel(r.site)}で開く`}>
                                                {r.title || '（物件名なし）'}
                                            </a>
                                            <div className="edb_sub">{siteLabel(r.site)}{r.buildingCondition ? `・建築条件 ${r.buildingCondition}` : ''}</div>
                                        </td>
                                        <td className="edb_td" style={{ minWidth: 200 }}>
                                            {r.address}
                                            <div className="edb_sub">{r.access}</div>
                                        </td>
                                        <td className="edb_td edb_num">{r.priceText}</td>
                                        <td className="edb_td edb_num">{r.tsubo !== null ? `${r.tsubo.toLocaleString()}坪` : '-'}<div className="edb_sub">{r.landAreaText}</div></td>
                                        <td className="edb_td edb_num">{r.tsuboPrice !== null ? `${r.tsuboPrice.toLocaleString()}万円` : '-'}</td>
                                        <td className="edb_td edb_num">{r.coverage ?? '-'}％／{r.floorArea ?? '-'}％</td>
                                        <td className="edb_td" style={{ minWidth: 140 }}>{r.company}</td>
                                        <td className="edb_td edb_time">{dayOf(r.firstSeenAt)}</td>
                                        <td className="edb_td edb_time">{dayOf(r.lastSeenAt)}</td>
                                        <td className="edb_td"><button type="button" className="edb_link" onClick={() => setHistoryId(r.id)}>履歴</button></td>
                                    </tr>
                                ))}
                                {loading && <DataLoading variant="row" colSpan={10} />}
                                {!loading && rows.length === 0 && error === '' && (
                                    <tr><td className="edb_td edb_empty" colSpan={10}>条件に合う物件はありません</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="edb_caution">
                    価格・坪数で絞るときは、幅のある物件（分譲地など）は下限で比べます。価格や面積の分からない物件は、その条件を付けると出ません。
                    物件名を押すとポータルの詳しいページが開きます。「新着」「値下げ」の印は直近7日のものです。
                </div>
            </div>

            <EstateHistoryModal id={historyId} onClose={() => setHistoryId(null)} />
        </div>
    );
};

export default EstateDb;
```

### frontend/src/components/estateDb/EstateMap.tsx（新規）
```tsx
/* global google */
import React, { useContext, useEffect, useRef, useState } from 'react';
import { GoogleMap } from '@react-google-maps/api';
import { MarkerClusterer } from '@googlemaps/markerclusterer';
import type { Cluster, Renderer } from '@googlemaps/markerclusterer';
import { GoogleMapContext } from '../../context/GoogleMapContext';
import DataLoading from '../../shared/ui/DataLoading';
import { siteLabel, type EstatePoints } from './estateDbTypes';

/**
 * 土地情報DB の地図（v2.2.365）。⚠️ 描くだけ。点の読み込み（estate_map_points）は呼ぶ側。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 作り方は shared/map/LeadMap.tsx と同じ（地図は1回だけ作り、点が変わったらクラスターの中身だけ差し替える。軽い丸のピン）。
 * ⚠️ ピンの見た目：サイトの経緯度（geo_source = site）は塗りつぶし、住所から推定（address。町の中心）は白抜き。
 * ⚠️ ピンを押すと小窓（物件名・価格・坪数・所在地・サイトで開く・履歴）。⚠️ 文字は textContent で入れる（物件名に記号が入っても崩れない）。
 * ⚠️ 見た目の接頭辞は emp_。
 * ─────────────────────────────────────────────
 */
const CSS = `
.emp_card { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; }
.emp_head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 12px; color: #4b5563; margin-bottom: 8px; }
.emp_legend { display: inline-flex; align-items: center; gap: 4px; }
.emp_dot { width: 12px; height: 12px; border-radius: 50%; border: 2px solid #c2410c; background: #c2410c; box-sizing: border-box; }
.emp_dot.is_address { background: #fff; }
.emp_canvas { position: relative; }
.emp_canvas.is_loading { opacity: .6; }
.emp_busy { position: absolute; top: 8px; left: 50%; transform: translateX(-50%); background: #fff; border-radius: 6px; padding: 2px 10px; box-shadow: 0 1px 4px rgba(0,0,0,.15); }
.emp_info { font-size: 12px; line-height: 1.6; max-width: 260px; }
.emp_info_title { font-weight: 700; font-size: 13px; }
.emp_info_sub { color: #6b7280; }
.emp_info a, .emp_info button { color: #1d4ed8; background: none; border: none; padding: 0; margin-right: 10px; font: inherit; cursor: pointer; text-decoration: underline; }
`;

const INITIAL_CENTER: google.maps.LatLngLiteral = { lat: 31.5966, lng: 130.5571 };
const MAP_ID = '4b6e2e3028fa3ddba1806a73';
const COLOR = '#c2410c';

type Props = {
    data: EstatePoints | null;
    loading: boolean;
    error: string;
    onHistory: (id: number) => void;
    height?: number;
};

const EstateMap: React.FC<Props> = ({ data, loading, error, onHistory, height = 620 }) => {
    const { isLoaded } = useContext(GoogleMapContext);
    const mapRef = useRef<google.maps.Map | null>(null);
    const clustererRef = useRef<MarkerClusterer | null>(null);
    const infoRef = useRef<google.maps.InfoWindow | null>(null);
    const historyRef = useRef(onHistory);
    historyRef.current = onHistory;
    const [ready, setReady] = useState(false);

    useEffect(() => {
        const map = mapRef.current;
        if (!ready || !data || !map) return undefined;
        let cancelled = false;
        (async () => {
            const { AdvancedMarkerElement } = await google.maps.importLibrary('marker') as google.maps.MarkerLibrary;
            if (cancelled) return;
            if (!infoRef.current) infoRef.current = new google.maps.InfoWindow();
            const info = infoRef.current;
            const markers = data.points.map((p) => {
                const dot = document.createElement('div');
                dot.className = `emp_dot${p.geoSource === 'address' ? ' is_address' : ''}`;
                const marker = new AdvancedMarkerElement({ position: { lat: p.lat, lng: p.lng }, content: dot, title: p.title });
                marker.addListener('click', () => {
                    const box = document.createElement('div');
                    box.className = 'emp_info';
                    const line = (cls: string, text: string) => {
                        const d = document.createElement('div');
                        d.className = cls;
                        d.textContent = text;
                        box.appendChild(d);
                    };
                    line('emp_info_title', p.title || '（物件名なし）');
                    line('', `${p.priceText}${p.tsubo !== null ? `・${p.tsubo}坪` : ''}`);
                    line('emp_info_sub', `${p.address}（${siteLabel(p.site)}）`);
                    if (p.geoSource === 'address') line('emp_info_sub', '位置は町の中心（住所から推定）');
                    const actions = document.createElement('div');
                    const link = document.createElement('a');
                    link.href = p.url;
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    link.textContent = `${siteLabel(p.site)}で開く`;
                    const history = document.createElement('button');
                    history.type = 'button';
                    history.textContent = '履歴';
                    history.addEventListener('click', () => historyRef.current(p.id));
                    actions.append(link, history);
                    box.appendChild(actions);
                    info.setContent(box);
                    info.open({ map, anchor: marker });
                });
                return marker;
            });
            if (clustererRef.current) {
                clustererRef.current.clearMarkers(true);
                clustererRef.current.addMarkers(markers);
                return;
            }
            const renderer: Renderer = {
                render: ({ count, position }: Cluster) => {
                    const div = document.createElement('div');
                    div.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">
                        <circle cx="20" cy="20" r="18" fill="${COLOR}" stroke="white" stroke-width="2"/>
                        <text x="50%" y="50%" text-anchor="middle" fill="white" font-size="12" font-family="Arial" dy=".3em">${count}</text>
                    </svg>`;
                    return new AdvancedMarkerElement({ position, content: div.firstElementChild as HTMLElement, zIndex: Number(google.maps.Marker.MAX_ZINDEX) + count });
                },
            };
            clustererRef.current = new MarkerClusterer({ map, markers, renderer });
        })().catch((e) => console.error('土地情報DB の地図のピンを描けませんでした:', e));
        return () => { cancelled = true; };
    }, [ready, data]);

    useEffect(() => () => { clustererRef.current?.setMap(null); clustererRef.current = null; infoRef.current?.close(); }, []);

    const hidden = data ? data.total - data.points.length : 0;
    return (
        <div className="emp_card">
            <style>{CSS}</style>
            <div className="emp_head">
                {data && <span><b>{data.total.toLocaleString()}</b> 件{hidden > 0 && `（位置の分からない ${hidden.toLocaleString()} 件は地図に出ません）`}</span>}
                <span className="emp_legend"><span className="emp_dot" />サイトの位置</span>
                <span className="emp_legend"><span className="emp_dot is_address" />住所から推定（町の中心）</span>
                {data?.truncated && <span>⚠️ 新しい順に {data.points.length.toLocaleString()} 件まで出しています。絞り込んでください</span>}
            </div>
            {error !== '' && <div className="text-danger small" role="alert">地図の点を読み込めません。（{error}）</div>}
            {!isLoaded
                ? <DataLoading variant="block" label="地図を準備中…" />
                : (
                    <div className={`emp_canvas${loading ? ' is_loading' : ''}`}>
                        <GoogleMap
                            mapContainerStyle={{ width: '100%', height: `${height}px` }}
                            onLoad={(map) => { mapRef.current = map; map.setCenter(INITIAL_CENTER); map.setZoom(12); setReady(true); }}
                            options={{ gestureHandling: 'greedy', scrollwheel: true, mapId: MAP_ID, disableDefaultUI: false }}
                        />
                        {loading && <div className="emp_busy"><DataLoading variant="inline" /></div>}
                    </div>
                )}
        </div>
    );
};

export default EstateMap;
```

### frontend/src/components/estateDb/EstateHistoryModal.tsx（新規）
```tsx
import React, { useMemo } from 'react';
import { Modal } from 'react-bootstrap';
import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
import DataLoading from '../../shared/ui/DataLoading';
import { CHANGE_LABEL, FIELD_LABEL, STATUS_LABEL, manYen, siteLabel, type EstateHistory } from './estateDbTypes';

/**
 * 土地情報DB：1物件の履歴の小窓（v2.2.365）。② estate_price_history（GET）。
 * ⚠️ 新しい順。値下げ・値上げは前後の価格、項目の変化は変わった項目ごとに前→後。⚠️ 見た目の接頭辞は ehm_。
 */
const CSS = `
.ehm_head { font-size: 12px; color: #4b5563; line-height: 1.7; }
.ehm_title { font-size: 14px; font-weight: 700; color: #111827; }
.ehm_list { list-style: none; margin: 10px 0 0; padding: 0; font-size: 12px; }
.ehm_item { border-top: 1px solid #f1f5f9; padding: 8px 0; display: flex; gap: 10px; }
.ehm_time { width: 130px; flex: none; color: #6b7280; font-variant-numeric: tabular-nums; }
.ehm_pill { display: inline-block; border-radius: 999px; font-size: 11px; font-weight: 700; padding: 1px 8px; margin-right: 6px; }
.ehm_pill.is_new { background: #fee2e2; color: #991b1b; }
.ehm_pill.is_price_down { background: #ffedd5; color: #9a3412; }
.ehm_pill.is_price_up { background: #e0e7ff; color: #3730a3; }
.ehm_pill.is_relisted, .ehm_pill.is_changed { background: #f1f5f9; color: #334155; }
.ehm_change { color: #374151; margin-top: 2px; overflow-wrap: anywhere; }
.ehm_arrow { color: #9ca3af; margin: 0 4px; }
.ehm_sub { color: #9ca3af; font-size: 11px; }
`;

const show = (key: string, v: unknown): string => {
    if (v === null || v === undefined || v === '') return '（空）';
    if (key === 'status') return STATUS_LABEL[String(v)] ?? String(v);
    return String(v);
};

type Props = { id: number | null; onClose: () => void };

const EstateHistoryModal: React.FC<Props> = ({ id, onClose }) => {
    const params = useMemo(() => ({ id: String(id ?? '') }), [id]);
    const { data, loading, error } = useGatewayGet<EstateHistory>('estate_price_history', params, { enabled: id !== null });
    const l = data?.listing.id === id ? data.listing : null;

    return (
        <Modal show={id !== null} onHide={onClose} size="lg" centered scrollable>
            <style>{CSS}</style>
            <Modal.Header closeButton><Modal.Title as="div" className="ehm_title">物件の履歴</Modal.Title></Modal.Header>
            <Modal.Body>
                {error !== '' && <div className="text-danger small" role="alert">履歴を読み込めません。（{error}）</div>}
                {loading && !l && <DataLoading variant="block" />}
                {l && data && (
                    <>
                        <div className="ehm_head">
                            <div className="ehm_title">{l.title || '（物件名なし）'}</div>
                            {siteLabel(l.site)}・{l.address}・{l.priceText}・{l.landAreaText}
                            <div className="ehm_sub">初めて見た日 {l.firstSeenAt}／最後に見た日 {l.lastSeenAt}</div>
                        </div>
                        <ul className="ehm_list">
                            {data.history.map((h) => (
                                <li key={h.id} className="ehm_item">
                                    <div className="ehm_time">{h.createdAt}<div className="ehm_sub">{h.staffName}</div></div>
                                    <div>
                                        <span className={`ehm_pill is_${h.changeType}`}>{CHANGE_LABEL[h.changeType] ?? h.changeType}</span>
                                        {(h.changeType === 'price_down' || h.changeType === 'price_up') && (
                                            <span>{manYen(h.priceBefore)}<span className="ehm_arrow">→</span><b>{manYen(h.priceAfter)}</b></span>
                                        )}
                                        {h.changeType === 'new' && <span>{manYen(h.priceAfter)}で掲載</span>}
                                        {(h.changeType === 'changed' || h.changeType === 'relisted') && h.after && Object.keys(h.after).map((k) => (
                                            <div key={k} className="ehm_change">
                                                {FIELD_LABEL[k] ?? k}：{show(k, h.before?.[k])}<span className="ehm_arrow">→</span>{show(k, h.after?.[k])}
                                            </div>
                                        ))}
                                    </div>
                                </li>
                            ))}
                            {data.history.length === 0 && <li className="ehm_item ehm_sub">履歴はありません</li>}
                        </ul>
                    </>
                )}
            </Modal.Body>
        </Modal>
    );
};

export default EstateHistoryModal;
```

### frontend/src/components/estateDb/estateDbTypes.ts（新規）
```ts
/**
 * 土地情報DB の画面（v2.2.365）の型と表示の名前。② は backend-express/src/features/estateDb/list.ts。
 */
export type EstateSite = 'athome' | 'suumo' | 'homes';
export const SITE_LABEL: Record<EstateSite, string> = { athome: 'アットホーム', suumo: 'SUUMO', homes: "HOME'S" };
export const siteLabel = (s: string): string => SITE_LABEL[s as EstateSite] ?? s;

export const TYPE_LABEL: Record<string, string> = { land: '土地', conditional: '建築条件付', subdivision: '分譲地', other: 'その他' };
export const STATUS_LABEL: Record<string, string> = { active: '掲載中', check: '要確認', ended: '終了' };
/** 期間の絞り込み（② の RECENT と同じキー） */
export const RECENT_LABEL: Record<string, string> = {
    new1: '今日の新着', new7: '7日以内の新着', new30: '30日以内の新着', down7: '7日以内の値下げ', down30: '30日以内の値下げ',
};
export const CHANGE_LABEL: Record<string, string> = {
    new: '新着', price_down: '値下げ', price_up: '値上げ', relisted: '再掲載', changed: '項目の変化',
};
/** 項目の変化で出す列の名前（② の TRACKED） */
export const FIELD_LABEL: Record<string, string> = {
    title: '物件名', property_type_raw: '種別', price_text: '価格', land_area_text: '土地面積', tsubo_price: '坪単価',
    coverage_ratio: '建ぺい率', floor_area_ratio: '容積率', address_raw: '所在地', access: '交通', use_district: '用途地域',
    building_condition: '建築条件', transaction_type: '取引態様', rights: '権利', current_status: '現況', company: '掲載会社',
    status: '状態',
};

export interface EstateRow {
    id: number;
    site: EstateSite;
    siteListingId: string;
    url: string;
    title: string;
    propertyType: string;
    priceText: string;
    priceMin: number | null;
    landAreaText: string;
    landM2: number | null;
    tsubo: number | null;
    tsuboPrice: number | null;
    coverage: number | null;
    floorArea: number | null;
    address: string;
    city: string;
    town: string;
    access: string;
    company: string;
    buildingCondition: string;
    status: string;
    geoSource: string;
    firstSeenAt: string;
    lastSeenAt: string;
    downAt: string | null;
    upAt: string | null;
}

export interface EstateListMeta {
    kpi: { active: number; newToday: number; priceDownWeek: number; check: number };
    cities: { city: string; count: number }[];
}

export interface EstatePoint {
    id: number;
    site: EstateSite;
    url: string;
    title: string;
    priceText: string;
    tsubo: number | null;
    address: string;
    lat: number;
    lng: number;
    geoSource: string;
}
export interface EstatePoints {
    status: 'ok';
    total: number;
    truncated: boolean;
    points: EstatePoint[];
}

export interface EstateHistoryItem {
    id: number;
    changeType: string;
    priceBefore: number | null;
    priceAfter: number | null;
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
    createdAt: string;
    staffName: string;
}
export interface EstateHistory {
    status: 'ok';
    listing: EstateRow;
    history: EstateHistoryItem[];
}

/** 絞り込み（⚠️ URL のキー・② に送るキーと同じ） */
export interface EstateFilter {
    site: string;
    city: string;
    type: string;
    status: string;
    priceMin: string;
    priceMax: string;
    tsuboMin: string;
    tsuboMax: string;
    recent: string;
    q: string;
}
export const FILTER_KEYS: (keyof EstateFilter)[] = ['site', 'city', 'type', 'status', 'priceMin', 'priceMax', 'tsuboMin', 'tsuboMax', 'recent', 'q'];
export const EMPTY_FILTER: EstateFilter = { site: '', city: '', type: '', status: '', priceMin: '', priceMax: '', tsuboMin: '', tsuboMax: '', recent: '', q: '' };

/** 万円の表示（1820 → 1,820万円） */
export const manYen = (v: number | null): string => (v === null ? '-' : `${v.toLocaleString()}万円`);
/** 日時の表示（日付だけ） */
export const dayOf = (s: string | null): string => (s ? s.slice(0, 10) : '');
```

### backend-express/src/features/estateDb/import.ts（差分）
```diff
diff --git a/backend-express/src/features/estateDb/import.ts b/backend-express/src/features/estateDb/import.ts
index 84ebb3398..3c2ca91b5 100644
--- a/backend-express/src/features/estateDb/import.ts
+++ b/backend-express/src/features/estateDb/import.ts
@@ -139,7 +139,7 @@ const upsertListing = async (
   tx: Tx, site: Site, siteListingId: string, row: CommonRow, staffId: number, now: string, partial: boolean,
 ): Promise<ItemResult> => {
   const [existing] = await tx.query<ExistingRow>(
-    `SELECT id, status, ${TRACKED.join(', ')}, price_min FROM estate_listing WHERE site = ? AND site_listing_id = ? FOR UPDATE`,
+    `SELECT id, status, ${TRACKED.join(', ')}, price_min, pref, city, town, geo_source FROM estate_listing WHERE site = ? AND site_listing_id = ? FOR UPDATE`,
     [site, siteListingId],
   );
   const values = COMMON_COLUMNS.map((c) => row[c]);
@@ -178,9 +178,12 @@ const upsertListing = async (
   }
 
   const isUpdated = relisted || priceMoved || changed.length > 0;
+  // v2.2.365 住所（町名まで）が変わったら、住所から付けた経緯度は付け直す（geocode.ts が拾う）
+  const moved = existing.geo_source === 'address' && (['pref', 'city', 'town'] as const).some((c) => existing[c] !== row[c]);
   await tx.execute(
     `UPDATE estate_listing SET ${COMMON_COLUMNS.map((c) => `${c} = ?`).join(', ')},
        status = 'active', last_seen_at = ?, last_seen_staff_id = ?${isUpdated ? ', updated_at = ?' : ''}
+       ${moved ? ", lat = NULL, lng = NULL, geo_source = 'none'" : ''}
      WHERE id = ?`,
     [...values, now, staffId, ...(isUpdated ? [now] : []), existing.id],
   );
```

### backend-express/src/gateway/registry.ts（差分）
```diff
diff --git a/backend-express/src/gateway/registry.ts b/backend-express/src/gateway/registry.ts
index 3487a078f..cd3753ef4 100644
--- a/backend-express/src/gateway/registry.ts
+++ b/backend-express/src/gateway/registry.ts
@@ -78,6 +78,7 @@ import {
 import { runLandSummary } from '../features/landAcquisition/analysis';
 import { runEstateImport } from '../features/estateDb/import';
 import { runEstateImportStatus, runEstateReportError } from '../features/estateDb/status';
+import { runEstateList, runEstateMapPoints, runEstatePriceHistory } from '../features/estateDb/list';
 import { runLandImport } from '../features/landAcquisition/importLegacy';
 import {
   runLandAnalysis, runLandKpiSave, runLandManualSave, runLandOptionSave, runLandReview, runLandReviewSave, runLandSettingSave,
@@ -4574,3 +4575,33 @@ register({
   auth: 'master',
   handler: async () => runEstateImportStatus(),
 });
+
+/**
+ * v2.2.365 土地情報DB の画面（components/estateDb/EstateDb.tsx。左のメニュー「土地情報DB」）。features/estateDb/list.ts。
+ * ⚠️ ログインしていれば誰でも（全事業）。⚠️ ① に PHP ハンドラは無い（express_proxy.php の2つのリストと db.php の GET_ALLOWED_REQUESTS に入れてある）。
+ */
+register({
+  request: 'estate_list',
+  summary: '土地情報DB: 物件の一覧（site・city・type・status・価格・坪数・recent・q で絞る。offset・limit。KPI・市区町村は offset 0 のときだけ）',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'staff',
+  handler: async (ctx) => runEstateList(ctx.body),
+});
+register({
+  request: 'estate_map_points',
+  summary: '土地情報DB: 地図の点（一覧と同じ絞り込み・経緯度のある物件だけ）',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'staff',
+  handler: async (ctx) => runEstateMapPoints(ctx.body),
+});
+register({
+  request: 'estate_price_history',
+  summary: '土地情報DB: 1物件の履歴（新着・値下げ・値上げ・再掲載・項目の変化。id）',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'staff',
+  handler: async (ctx) => {
+    const result = await runEstatePriceHistory(ctx.body);
+    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
+    return result.body;
+  },
+});
```

### backend-express/src/server.ts（差分）
```diff
diff --git a/backend-express/src/server.ts b/backend-express/src/server.ts
index 3d56e816f..fce5e8cd8 100644
--- a/backend-express/src/server.ts
+++ b/backend-express/src/server.ts
@@ -11,6 +11,7 @@ import { startIeloveMatch } from './features/realty/ieloveMatch';
 import { startSyncLogMaintenance } from './features/syncLog';
 import { startHotleadScheduler } from './features/hotlead/importer';
 import { startInquiryDupScheduler } from './features/inquiryDup/refresh';
+import { startEstateGeocodeScheduler } from './features/estateDb/geocode';
 import { startAccessLogMaintenance } from './features/accessLog';
 import { gatewaySummary, logGatewayRoutes } from './gateway';
 import { logger } from './utils/logger';
@@ -59,6 +60,8 @@ const bootstrap = async (): Promise<void> => {
     startAccessLogMaintenance();
     // 反響の重複判定の表（v2.2.276。起動時と10分ごと。⚠️ 一覧・詳細を読むたびにも指紋で確かめる）
     startInquiryDupScheduler();
+    // 土地情報DB の住所からの経緯度（v2.2.365。国土地理院。5分ごと・1秒に1件まで。ESTATE_GEOCODE=off で止める）
+    startEstateGeocodeScheduler();
     // Claudeによる分析（v2.2.217）。再起動で消えた実行中の分析を失敗にする（画面が待ち続けないように）
     failInterruptedJobs()
       .then((count) => { if (count > 0) logger.warn(`ai_analysis: 再起動で中断された分析 ${count} 件を失敗にしました`); })
```

### backend/src/core/express_proxy.php（差分）
```diff
diff --git a/backend/src/core/express_proxy.php b/backend/src/core/express_proxy.php
index 3f11ec15e..cc0a17984 100644
--- a/backend/src/core/express_proxy.php
+++ b/backend/src/core/express_proxy.php
@@ -924,6 +924,8 @@ function expressProxyRequests(): array
         'estate_import',
         // ⚠️ 2026-12-09（v2.2.364）。土地情報DB の読み取りエラーの報告（POST）と取り込みの状況（GET・Master。header/system/EstateImportStatus.tsx）。⚠️ ② だけ。両方のリストに入れてある。
         'estate_report_error', 'estate_import_status',
+        // ⚠️ 2026-12-09（v2.2.365）。土地情報DB の画面（GET。components/estateDb/EstateDb.tsx）。⚠️ ② だけ
+        'estate_list', 'estate_map_points', 'estate_price_history',
     ];
 }
 
@@ -1378,6 +1380,8 @@ function expressProxyExclusive(): array
         'estate_import',
         // ⚠️ 2026-12-09（v2.2.364）。⚠️ 落ちたら 502（報告は拡張機能が次のエラーで送り直す。画面は「読み込めません」と出す）。
         'estate_report_error', 'estate_import_status',
+        // ⚠️ 2026-12-09（v2.2.365）。土地情報DB の画面（GET。components/estateDb/EstateDb.tsx）。⚠️ ② だけ
+        'estate_list', 'estate_map_points', 'estate_price_history',
     ];
 }
```

### backend/src/core/db.php（差分）
```diff
diff --git a/backend/src/core/db.php b/backend/src/core/db.php
index 0c877b3bf..79cffb76a 100644
--- a/backend/src/core/db.php
+++ b/backend/src/core/db.php
@@ -79,6 +79,8 @@ const GET_ALLOWED_REQUESTS = [
     'bookmarks',
     // ⚠️ v2.2.364 土地情報DB の取り込みの状況（② 専用・Master。取り込み estate_import・報告 estate_report_error は POST なのでここには入れない）
     'estate_import_status',
+    // ⚠️ v2.2.365 土地情報DB の画面（② 専用・ログインしていれば誰でも）
+    'estate_list', 'estate_map_points', 'estate_price_history',
 ];
 
 if ($_SERVER['REQUEST_METHOD'] === 'GET') {
```

### frontend/src/components/header/headerScreens.tsx（差分）
```diff
diff --git a/frontend/src/components/header/headerScreens.tsx b/frontend/src/components/header/headerScreens.tsx
index dd16600bc..1d4cca006 100644
--- a/frontend/src/components/header/headerScreens.tsx
+++ b/frontend/src/components/header/headerScreens.tsx
@@ -13,6 +13,7 @@ import CallStatusSettings from './system/CallStatusSettings';
 import TableDefinition from './system/TableDefinition';
 import SatBaseDatabase from './system/SatBaseDatabase';
 import EstateImportStatus from './system/EstateImportStatus';
+import EstateDb from '../estateDb/EstateDb';
 import EditBlackList from './inquiry/EditBlackList';
 import BudgetSimulator from './inquiry/BudgetSimulator';
 import AfterInterview from './inquiry/AfterInterview';
@@ -172,6 +173,8 @@ export const HEADER_SCREENS: HeaderScreen[] = [
     { menu: '反響管理', item: '広告費シミュレーター', path: '/budgetSimulator', allow: isMaster, render: () => <BudgetSimulator /> },
     { menu: '反響管理', item: '事後アンケート', path: '/afterInterview', padded: true, render: () => <AfterInterview name="" staff="" id="" shop="" /> },
     { menu: '反響管理', item: '重複反響サマリー', path: '/duplicateInquiry', render: () => <DuplicateInquirySummary /> },
+    // ⚠️ v2.2.365 土地情報DB（拡張機能 estate-collector/ で集めた土地の一覧・地図）。ログインしていれば誰でも（② estate_list も auth: 'staff'）
+    { menu: '反響管理', item: '土地情報DB', path: '/estateDb', render: () => <EstateDb /> },
     { menu: '反響管理', item: 'オーナーズハウス募集', path: '/ownersHouse', render: () => <OwnersHouseApplication /> },
     // ⚠️ アクセス解析は Master / BrandAdmin（② の tracking_site_* も確かめる）
     { menu: '反響管理', item: 'アクセス解析', path: '/accessAnalysis', allow: isAdmin, render: () => <TrackingSettings /> },
```

### frontend/src/components/menu/menuDefaults.ts（差分）
```diff
diff --git a/frontend/src/components/menu/menuDefaults.ts b/frontend/src/components/menu/menuDefaults.ts
index c363eda43..45beac965 100644
--- a/frontend/src/components/menu/menuDefaults.ts
+++ b/frontend/src/components/menu/menuDefaults.ts
@@ -138,6 +138,8 @@ const tail = (): MenuDef[] => [...under(COMPETITOR_HEADING, COMPETITOR_ITEMS), .
 /** 数値管理・顧客管理の後ろに足す（3事業で同じ） */
 const NUMBERS_MOVED = [market, loanRates, dailyReports, staffContractRate, ranking, duplicateInquiry, accessAnalysis];
 const NUMBERS_MOVED_TAIL = [introductorySummary, eventSummary, googleReview];
+/** v2.2.365 土地情報DB（拡張機能で集めた土地の一覧・地図。全事業・ログインしていれば誰でも） */
+const estateDb = moved({ key: 'estateDb', label: '土地情報DB', path: '/estateDb', icon: 'fa-location-dot' });
 const CUSTOMERS_MOVED = [blackList, afterInterview, ambassadorInquiry, introductoryInquiry, eventInquiry, festa];
 const EVENTS = 'イベント管理';
 
@@ -146,7 +148,7 @@ export const MENU_DEFAULTS: Record<MenuCategory, MenuDef[]> = {
         ...under(NUMBERS, [claudeAnalysis, company, teamSummary, marketing, rank, map, ...NUMBERS_MOVED, callStatusOf('/callStatusOrder'), ...NUMBERS_MOVED_TAIL]),
         ...under(CUSTOMERS, [list, database,
             { key: 'insideSales', label: 'ISカレンダー', path: '/insideSales', icon: 'fa-headset', exact: false, authority: ['insideSales', 'Master'], admin: true },
-            ...CUSTOMERS_MOVED]),
+            estateDb, ...CUSTOMERS_MOVED]),
         ...under(BUDGET, [shop, customer, budget]),
         ...under(KPI, [shopTrend, customerTrend]),
         ...under(EVENTS, [
@@ -160,7 +162,7 @@ export const MENU_DEFAULTS: Record<MenuCategory, MenuDef[]> = {
     ],
     spec: [
         ...under(NUMBERS, [claudeAnalysis, company, teamSummary, marketing, rank, map, ...NUMBERS_MOVED, callStatusOf('/callStatusSpec'), ...NUMBERS_MOVED_TAIL]),
-        ...under(CUSTOMERS, [list, database, { key: 'property', label: '物件DB', path: '/property', icon: 'fa-house', sp: false, exact: false }, ...CUSTOMERS_MOVED]),
+        ...under(CUSTOMERS, [list, database, { key: 'property', label: '物件DB', path: '/property', icon: 'fa-house', sp: false, exact: false }, estateDb, ...CUSTOMERS_MOVED]),
         ...under(BUDGET, [shop, customer, budget]),
         ...under(KPI, [shopTrend, customerTrend]),
         ...under(EVENTS, [ownersHouse, eventForm]),
@@ -174,6 +176,7 @@ export const MENU_DEFAULTS: Record<MenuCategory, MenuDef[]> = {
             { key: 'callq_used', label: '今日の架電キュー', path: '/usedCallQueue', icon: 'fa-phone-volume' },
             { ...list, key: 'list_renove', path: '/list?shop=renove' },
             database,
+            estateDb,
             ...CUSTOMERS_MOVED,
         ]),
         ...under(BUDGET, [budget]),
@@ -189,6 +192,7 @@ export const MENU_DEFAULTS: Record<MenuCategory, MenuDef[]> = {
             // ⚠️ ?view= の付いた「移行中」の画面は URL が同じときだけ。ほかは条件が付いても選ばれた表示（媒介獲得台帳など）
             exact: i.path.includes('?'),
         }))),
+        ...under('土地情報', [estateDb]),
         ...tail(),
     ],
 };
```

### frontend/src/components/guide/guideScreens.ts（差分）
```diff
diff --git a/frontend/src/components/guide/guideScreens.ts b/frontend/src/components/guide/guideScreens.ts
index 9477bdf5f..5f00b39fc 100644
--- a/frontend/src/components/guide/guideScreens.ts
+++ b/frontend/src/components/guide/guideScreens.ts
@@ -142,6 +142,8 @@ export const GUIDE_SCREENS: Record<string, GuideScreen> = {
     'SatBaseサマリー': { header: 'システム管理/SatBaseサマリー', authority: ['Master'] },
     // ⚠️ v2.2.364。headerScreens.tsx と同じく Master だけ
     '土地情報の取り込み状況': { header: 'システム管理/土地情報の取り込み状況', authority: ['Master'] },
+    // ⚠️ v2.2.365。headerScreens.tsx の '反響管理/土地情報DB'（ログインしていれば誰でも）
+    '土地情報DB': { header: '反響管理/土地情報DB' },
 };
 // GUIDE_SCREENS_END
```

### frontend/src/utils/version.ts（差分）
```diff
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index df5fe0047..52f5befac 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.364';
+export const newVersion = '2.2.365';
```

### backend/scripts/estimate_2l/result_api.php（差分。2L 見積もりのクローラー対策の写し。docs/mitsumori-spam-guard-20261209.md）
```diff
diff --git a/backend/scripts/estimate_2l/result_api.php b/backend/scripts/estimate_2l/result_api.php
index 0bb0db413..52c3572c7 100644
--- a/backend/scripts/estimate_2l/result_api.php
+++ b/backend/scripts/estimate_2l/result_api.php
@@ -13,6 +13,10 @@
  * ⚠️ 通知先・お礼メールを送るかどうかは受け側が form_table（2l / 20250000_2l_mitsumori）から引く。⚠️ ここで決めない。
  * ⚠️ url_params / landing_params は index.html に足す params.js がフォームに入れて送ってくる。
  * ⚠️ 入力の受け取り方・見積もりの中身の組み立ては以前のまま（⚠️ 画面は今後相談して作り直す）。
+ * ⚠️ 2026-12-09 クローラー（脆弱性スキャナー）の送信が大量に届いたため、② に送る前に入力の形を確かめる（estimateInvalidField）。
+ *   ⚠️ 形が合わないものは送らず、入力画面へ戻す（本物のお客様の打ち間違いはここで直してもらう）。
+ *   ⚠️ index.html のおとり欄（f_item_website。人には見えない）に値があれば機械とみなし、送らずに結果ページへ進める。
+ *   ⚠️ 弾いた理由は error_log に残す（入力の値は書かない）。
  * ─────────────────────────────────────────────
  */
 
@@ -53,6 +57,90 @@ $input = [
     'media'       => 'SNS広告',
 ];
 
+// 1-2. 入力の形を確かめる（2026-12-09）。⚠️ ② に送る前・セッションに入れる前に止める
+
+/** おとり欄。⚠️ index.html の f_item_website と同じ名前。人には見えないので、値があれば機械 */
+const ESTIMATE_HONEYPOT = 'f_item_website';
+
+const ESTIMATE_PREFS = [
+    '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県', '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県',
+    '東京都', '神奈川県', '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県', '三重県',
+    '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県',
+    '香川県', '愛媛県', '高知県', '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県',
+];
+
+/**
+ * 攻撃に使われる文字の並び（SQL・スクリプトの差し込み・ディレクトリをさかのぼる・URL）。
+ * ⚠️ 住所の「1-2-3」の単独のハイフン・名前のアポストロフィは通す
+ */
+const ESTIMATE_ATTACK = '/[<>"`\\\\;{}]|--|\/\*|\.\.\/|https?:|\b(or|and)\b[^=]{0,20}=|\b(select|union|insert|update|delete|drop|sleep|benchmark|waitfor|script|alert|onerror)\b/i';
+
+/** 全角の数字・ハイフンを半角にし、数字以外（ハイフン・空白・括弧）を除く */
+function estimateDigits(string $value): string
+{
+    $value = mb_convert_kana($value, 'n', 'UTF-8');
+    $value = str_replace(['－', 'ー', '―', '‐', '−'], '-', $value);
+    return preg_match('/^[0-9\s\-()]+$/u', $value) ? preg_replace('/[^0-9]/', '', $value) : '';
+}
+
+/** 文字列で、長さが上限以内で、制御文字と攻撃の並びを含まないか */
+function estimateSafeText(string $value, int $max): bool
+{
+    return mb_strlen($value, 'UTF-8') <= $max
+        && !preg_match('/[\x00-\x1F\x7F]/u', $value)
+        && !preg_match(ESTIMATE_ATTACK, $value);
+}
+
+/**
+ * 形が合わない項目の名前を返す（合っていれば ''）。⚠️ 名前はお客様に見せる文言
+ * @param array<string, mixed> $input
+ */
+function estimateInvalidField(array $input): string
+{
+    foreach (['name', 'name_kana', 'mail', 'tel', 'zip', 'pref', 'city', 'street', 'building'] as $key) {
+        if (!is_string($input[$key])) return '入力内容';   // 配列などで送られたもの
+    }
+    $kana = trim($input['name_kana']);
+    $tel = estimateDigits(trim($input['tel']));
+    $zip = estimateDigits(trim($input['zip']));
+    $mail = trim($input['mail']);
+
+    if (!estimateSafeText($input['name'], 50) || trim($input['name']) === '') return 'お名前';
+    // ⚠️ ふりがなは、ひらがな・カタカナ（全角・半角）・長音・空白だけ
+    if ($kana === '' || mb_strlen($kana, 'UTF-8') > 50 || !preg_match('/^[\x{3041}-\x{3096}\x{30A1}-\x{30FA}\x{30FC}\x{FF66}-\x{FF9F}\x{3000}\x{30FB}\x{309B}\x{309C}\s]+$/u', $kana)) return 'お名前（ひらがな）';
+    if (strlen($mail) > 254 || filter_var($mail, FILTER_VALIDATE_EMAIL) === false) return 'メールアドレス';
+    // ⚠️ 電話は 0 から始まる10桁・11桁（固定・携帯・050）
+    if (!preg_match('/^0[0-9]{9,10}$/', $tel)) return '電話番号';
+    if (!preg_match('/^[0-9]{7}$/', $zip)) return '郵便番号';
+    if (!in_array($input['pref'], ESTIMATE_PREFS, true)) return '都道府県';
+    if (!estimateSafeText($input['city'], 100) || trim($input['city']) === '') return '市・区';
+    if (!estimateSafeText($input['street'], 100) || trim($input['street']) === '') return '町村・番地';
+    if (!estimateSafeText($input['building'], 100)) return 'ビル名・建物名・番号';
+    return '';
+}
+
+/** 送信元の IP（ログ用）。⚠️ 入力の値はログに書かない */
+function estimateClientIp(): string
+{
+    return (string)($_SERVER['REMOTE_ADDR'] ?? '');
+}
+
+$honeypot = $_POST[ESTIMATE_HONEYPOT] ?? '';
+if (!is_string($honeypot) || $honeypot !== '') {
+    error_log('mitsumori/result_api.php: おとり欄に値があるため送りませんでした ip=' . estimateClientIp());
+    // ⚠️ 機械に「弾かれた」と気づかせないため、成功と同じく結果ページへ進める
+    header('Location: ' . ESTIMATE_RESULT_URL);
+    exit;
+}
+
+$invalidField = estimateInvalidField($input);
+if ($invalidField !== '') {
+    error_log("mitsumori/result_api.php: 入力の形が合わないため送りませんでした field={$invalidField} ip=" . estimateClientIp());
+    $message = "{$invalidField}をご確認ください。";
+    echo '<script>alert(' . json_encode($message, JSON_UNESCAPED_UNICODE) . '); history.back();</script>';
+    exit;
+}
+
 // 2. セッションにも保存（以前のまま。結果ページが使う）
 $_SESSION = array_merge($_SESSION, $input);
```

