デプロイ手順 v2.2.356　チームサマリーに市況情報 ＋ 店舗の商圏の表 trade_area ＋ 市況の部品を shared/market へ ＋ マーケット情報の表の見た目

⚠️ v2.2.355 のあと（v2.2.356 のブランチは v2.2.355 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行。**新しい表 `trade_area`（店舗の商圏）を作り、456行を入れる**（注文 30店舗 442行＝sync の shopList.ts の写し・建売 3係 14行＝係の市の割り振り）。テーブル定義書（trade_area）。業務ガイド2本（チームサマリー（注文・建売）を直す・マーケット情報を新しく） | ① DB `backend/scripts/sql/2026-12-07_update_log_2.2.356.sql` |
| 2 | 新しい request `team_summary_market`（GET。チームサマリーの市況情報）。Meta 広告（team_summary_meta）の建売の係の市を、コードの定数から表 `trade_area` に移す | ② VPS `backend-express`（features/teamSummary/market.ts・tradeArea.ts・meta.ts・index.ts・gateway/registry.ts） |
| 3 | `team_summary_market` を ① の許可リストに入れる（`express_proxy.php` の2つのリスト・`db.php` の `GET_ALLOWED_REQUESTS`） | ① PHP `backend/src/core/`（express_proxy.php・db.php） |
| 4 | チームサマリーの反響MAP の下に「市況情報」（商圏合計と市町村ごとのエリア全体（統計）・自社・シェア。タブで市町村の表／着工とシェア／人口・世帯）。マーケット情報の部品（グラフの色・人口ピラミッド・世帯構成・グラフの枠・5歳階級などの定数）を `shared/market/` へ移して両方で使う。マーケット情報の表を2段の見出し（自社・エリア全体（統計）・シェアを色分け）にし、注意書きを枠に入れる | ① 画面 `frontend` |

- ② の環境変数は足さない。
- ⚠️ 1 の SQL は 2 より先に流す（② の Meta 広告の建売が `trade_area` を読むようになる。表が無いと Meta 広告の建売の係が 500 になる）。

## 順序
```
1. GitHub で v2.2.356 を production へマージ（PR。v2.2.355 のあと）
2. ① SQL：2026-12-07_update_log_2.2.356.sql   ← 1回だけ（2回流しても壊れない）
3. ① PHP：core/express_proxy.php・core/db.php を上げる
4. ② VPS：取り込んで express-api を作り直す
5. ① 画面：ビルドして上げる
```
- ⚠️ 2 は 4 より先（上の注意）。
- ⚠️ 5 を 3・4 より先にしても止まらない（市況情報の枠に「読み込めませんでした」と出るだけ。ほかの部品は今までどおり）。

### 手順2　【① SQL】
```bash
mysql < 2026-12-07_update_log_2.2.356.sql
```
- `CREATE TABLE IF NOT EXISTS trade_area` と `INSERT … ON DUPLICATE KEY UPDATE` なので、2回流しても行は増えない。
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SELECT division, COUNT(DISTINCT shop) AS shops, COUNT(*) AS areas FROM trade_area GROUP BY division;   -- order 30・442／spec 3・14
SELECT shop, GROUP_CONCAT(area ORDER BY sort_no) FROM trade_area WHERE shop IN ('KH鹿児島店', '鹿児島3係') GROUP BY shop;
SELECT title, updated_by FROM guide_article WHERE title IN ('チームサマリー（注文・建売）', 'マーケット情報');
SELECT updated_version FROM table_definition WHERE table_name = 'trade_area';      -- 2.2.356
```
- KH鹿児島店 ＝ 鹿児島市,日置市／鹿児島3係 ＝ 曽於市,霧島市,鹿屋市,都城市,北諸県郡 ならよい。

### 手順3　【① PHP】
`backend/src/core/` の2つを ① の `/dashboard/api/gateway/core/` に上げる。
- express_proxy.php（`team_summary_market` を2つのリストに）
- db.php（`GET_ALLOWED_REQUESTS` に `team_summary_market`）

### 手順4　【② VPS】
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
```
- `git log` が v2.2.356 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. トークン無しで 401（① を通って ② に届いている）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=team_summary_market&division=order"
   ```
   401（認証が必要です）ならよい。404 なら許可リストの漏れ。
2. 「チームサマリー」→ 上のリンクの「市況情報」：店舗で「KH鹿児島店」を選ぶと、「商圏：KH鹿児島店（鹿児島市・日置市）」、見る範囲が「商圏合計｜鹿児島市｜日置市」。表の先頭に黄色の札「商圏合計」、最後に「商圏の外・住所不明」。
3. 表の「日置市」の行を押すと、上のカードが日置市の数になる。もう一度押すと商圏合計に戻る。
4. タブ「着工とシェア」でグラフ3枚、「人口・世帯」で人口ピラミッドと世帯構成。
5. 「チームサマリー」（建売）→「鹿児島3係」：見る範囲が「商圏合計｜曽於市｜霧島市｜鹿屋市｜都城市｜三股町」、着工の見出しが「着工（分譲）」。
6. 「チームサマリー」→「Meta 広告」（建売・鹿児島3係）：今までどおり曽於市・霧島市・鹿屋市・都城市・北諸県郡の広告だけ（表 trade_area から読むようになった）。
7. 「マーケット情報」：表の見出しが2段（自社・KHG注文営業／エリア全体（統計）／注文のシェア …）、先頭の行に「県全域」の札。「＋」で詳しいグラフ（人口ピラミッド・世帯構成・内訳の表）が今までどおり開く。

## 確かめたこと（ローカル）
- **API（① を通して）`bk/mk356_api.cjs` 22/22**：トークン無しで 401・KH鹿児島店の商圏が表の鹿児島市・日置市・人口とエリアの着工（持家）が統計と一致（637,397・1,269）・総反響／来場／契約（商圏＋商圏の外）がチームサマリーの販促媒体ごとの合計と一致（1,043・298・47）・自社の着工が契約者の一覧と一致（46）・人口ピラミッドの21階級と世帯の内訳・月ごとの値・郡は中の町村に（三養基郡 → 基山町・上峰町・みやき町）・読み替えられない名前なし・熊本市は区に分けず1つ・表に無い店舗（DJH加世田店）は KH加世田店の商圏・建売の鹿児島3係（北諸県郡 → 三股町）・鹿児島2係（いちき串木野 → いちき串木野市・姶良市を含む）・建売のエリアの着工は分譲・外販は商圏なし・注文の全体（193市町村）・存在しない店舗は 400。
- **画面（Playwright・ポート 3100）`bk/ui356.cjs` 27/27**：チームサマリー（リンクに市況情報・期間の札は親の期間・商圏の表示・見る範囲・表の4行・商圏合計の人口／総反響／着工が API と一致・はじめは総反響の多い順・商圏の外が API の outside・見出しの1段目と3色・行を押すとカードと見る範囲が切り替わる・並べ替えても商圏合計は先頭・着工とシェアのグラフ3枚・人口・世帯・内訳表が2市の合計・建売の鹿児島3係・着工（分譲）・例外なし）、マーケット情報（2段の見出し・県全域の札・詳細の人口ピラミッド／世帯構成／内訳表11行・着工とシェアのグラフ2枚・例外なし）。
- **速さ**：① を通して約9〜12秒（① のトークン確認の遅さ。既知）。見えるまで読まないので、画面を開く速さには響かない。
- 型チェック（画面・②）・PHP の文法（express_proxy.php・db.php）。
- 定義書の原稿と実物（trade_area）の列の照合：食い違いなし。

## 決めたこと（2026-12-07）
- 自社の反響・来場・契約は「選んだ店舗」のお客様を、住所の市町村で分けて数える（住所が商圏に当たらないお客様は「商圏の外・住所不明」。合計には入れない）。
- 建売の商圏は係の市の割り振り（鹿児島1係＝鹿児島市・指宿市・南さつま市・姶良市／鹿児島2係＝薩摩川内市・出水市・日置市・いちき串木野・姶良市／鹿児島3係＝曽於市・霧島市・鹿屋市・都城市・北諸県郡）。
- 商圏は今後も使うので、コードではなく表 `trade_area` に持つ（shop_list を広げず新しい表にした：1店舗に市町村が複数あるため「店舗 × 市町村」の1行1組）。事業部が増えたときのため、事業部（division_name）と課（section）の列も持つ。
- 表に無い店舗：注文は「全店舗」ならブランドの店舗すべて → 同じ名前の店舗（KH を先に）→ 店舗名＋「市」。どれを使ったかを画面に出す。

## 次の版でやること
- `trade_area` を画面で直せるようにする（今は SQL だけ）。
- 表に無い店舗（PGH霧島店・2L出水店など、ほかのブランドの同じ名前で代わりにしているもの）の商圏を登録する。
- ① のトークン確認の遅さ（staff.log を毎回読む。既知）。

## 学ぶべき知識（この版の作業から）
### Docker
- `docker cp` でホストの SQL をコンテナに入れてから `docker exec … sh -c 'mariadb … < /tmp/x.sql'` で流す（`<` はコンテナの中の sh が読む）。
- ② は nodemon（`--legacy-watch`）で src の保存のたびに作り直される。`docker logs --since 15m` の「restarting due to changes」で、テストが新しいコードで動いたかを確かめた。
- `docker exec dashboard-php-web-1 php -l …`：PHP をホストに入れなくても、コンテナの中の php で文法だけ確かめられる。

### Linux
- `git mv` は移す先のフォルダが無いと失敗する。先に同じフォルダに別のファイルを作ってから移した（chartTheme.ts → shared/market/）。
- `wc -c` でファイルの大きさを確かめてから中身を読む（記事の SQL は 22KB）。
- 標準出力のリダイレクト（`> bk/guide356.sql`）で、スクリプトの出力をファイルにしてから版の SQL に足した。

### Express
- 1つの request の中で、独立した SELECT は `Promise.all` で同時に投げる（商圏・店舗・人口を並べて読む）。
- 共通の前処理（`contextOf`：期間・事業・店舗の検証）を使い回すと、新しい request でも 400 の条件が今までの部品とそろう。
- 定数をコードから表へ移すとき（Meta 広告の建売の係の市）は、読み込み関数（`loadTradeAreas`）を1つ作り、使う側はそれを呼ぶだけにした。

### SQL
- `UNIQUE (division, shop, area)` と `INSERT … ON DUPLICATE KEY UPDATE` で、2回流しても行が増えない SQL にした。
- 統計の市町村は「郡＋町村」の名前もあるので、正規表現（`^.+?[郡市][\s　]*.+[町村区]$`）で郡の名前を外して突き合わせる。郡そのものの行は町村と重なるので数えない。
- `IN (?, ?, …)` は値の数だけ `?` を作り、配列で渡す（空の配列のときは `IN ()` が文法エラーになるので、先に分ける）。

### React
- 先頭の合計の行は並べ替えの対象から外して固定し、行の並べ替えは `useSortable` に任せた。
- ESLint の `import/first`：`export … from` を import より前に書くと、開発サーバーが画面全体にエラーを出して止まる。import は必ず先頭に。
- 部品を `shared/` に移すときは、元の場所の `types.ts` から渡し直す（re-export）と、ほかの読み込み元を直さずに済む。

---

## 変更したコード（レビュー用）

⚠️ 版の SQL（`2026-12-07_update_log_2.2.356.sql`）は trade_area の456行・定義書・記事2本で長いので、ここには載せない（ファイルを見る）。

### 新しいファイル
#### backend-express/src/features/teamSummary/market.ts
```ts
import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { contextOf, loadCustomers } from './index';
import type { Ctx } from './index';
import { counts } from './kpi';
import type { Row } from './kpi';
import { loadTradeAreas } from './tradeArea';
import type { TradeArea } from './tradeArea';

/**
 * チームサマリーの市況情報（v2.2.356。request team_summary_market。GET）。画面は teamSummary/MarketInfo.tsx。
 *
 * ─────────────────────────────────────────────
 * 選んだ課・店舗の商圏（表 trade_area。tradeArea.ts）の市町村ごとに、
 *   ・人口（総数と5歳階級の男女）・世帯数・世帯の内訳 … 統計（population・households・households_c）。⚠️ 1時点だけ（期間で変わらない）
 *   ・エリア全体の着工棟数 … 統計（building。月次）。注文は持家、建売は分譲。⚠️ 統計のある月だけ
 *   ・自社の総反響・来場・契約 … 選んだ店舗のお客様（担当店舗）を、住所の市町村で分ける。数え方はチームサマリーの表と同じ（kpi.ts。実績日起算）
 *   ・自社の着工 … 注文は契約者の一覧（contract_customer。事業所の名前＝店舗名から「店」を外したもの）、
 *                 建売は建売の物件（kaeru_building。係の担当者＝staff_list の今年度の名簿）
 *   ・シェア ＝ 自社の着工 ÷ エリア全体の着工（どちらも統計のある月だけ）
 * を返す。市場（マーケット情報の画面）と同じ数え方（market の PHP・useMarketSummary.ts）を ② で行う。
 *
 * ⚠️ 商圏の決め方：
 *   ・注文 … 表の店舗。無い店舗は「全店舗」ならそのブランドの店舗すべて、そうでなければ同じ名前の店舗（KH を先に）、
 *            それも無ければ店舗名（「店」を外す）＋「市」。⚠️ どれを使ったかを targets の source に返す（画面に出す）。
 *   ・建売 … 表の係。無い係は「係」を外した名前＋「市」（熊本係 → 熊本市）。⚠️ 外販は商圏なし。
 *   ・全体 … その事業の店舗すべての商圏を合わせたもの。
 * ⚠️ 郡（「北諸県郡」「神埼郡」）は郡の中の町村に読み替える（郡の行は町村と数が重なる）。
 * ⚠️ 市町村の名前は統計の名前から郡・政令市の名前を外したもの（areaKey。market.php の marketAreaKeyExpr と同じ）。
 *   ⚠️ 熊本市は区に分けず市で1つ（区の行は使わない）。
 * ⚠️ 住所が商圏のどの市町村にも当たらないお客様（商圏の外・住所が無い）は outside に数える（合計には入れない）。
 * 返すのは数字だけ（お客様の名前・住所は返さない）。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket { [key: string]: unknown }
type Result = { httpStatus: number; body: Record<string, unknown> };

/** 5歳階級の列（population。画面の shared/market/marketData.ts の AGE_BANDS と同じ順） */
const AGE_COLUMNS = [
  'age_0_4', 'age_5_9', 'age_10_14', 'age_15_19', 'age_20_24', 'age_25_29', 'age_30_34', 'age_35_39', 'age_40_44', 'age_45_49',
  'age_50_54', 'age_55_59', 'age_60_64', 'age_65_69', 'age_70_74', 'age_75_79', 'age_80_84', 'age_85_89', 'age_90_94', 'age_95_99', 'age_100_',
] as const;
/** 世帯の家族類型の列（households_c。画面の HOUSEHOLD_TYPES と同じ） */
const HOUSEHOLD_COLUMNS = [
  'one_person_under30', 'one_person_30_64', 'one_person_over65', 'wife_husband', 'wife_husband_over65',
  'wife_husband_child_under3', 'wife_husband_child_3_5', 'wife_husband_child_6_9', 'wife_husband_child_10_17', 'wife_husband_child_18_24', 'wife_husband_child_over25',
] as const;
/** 世帯の内訳の住宅の種類（⚠️「その他」は使わない。マーケット情報と同じ） */
const HOUSE_TYPES = ['総数', '一戸建', '長屋建', '共同住宅'];

const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v).trim());
const num = (v: unknown): number => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** 郡・政令市の名前を外した市町村の名前（market.php の marketAreaKeyExpr と同じ。三養基郡基山町 → 基山町・熊本市　中央区 → 中央区） */
const areaKeyOf =(area: string): string =>
  /^.+?[郡市][\s　]*.+[町村区]$/.test(area) ? area.replace(/^.+?[郡市][\s　]*/, '') : area;

/** 1つの店舗の商圏 */
interface Target { shop: string; areas: string[]; source: string | null }

/**
 * 店舗 → 商圏の市町村（⚠️ 名前はまだ統計に当てていない。郡もそのまま）。
 * ⚠️ 表 trade_area に無い店舗：建売は「係」を外した名前＋「市」、注文は「全店舗」ならブランドの店舗すべて → 同じ名前の店舗（KH を先に） → 店舗名＋「市」
 */
const targetOf = (division: Ctx['division'], shop: string, areasOf: Record<string, TradeArea>, brandOf: Map<string, string>, isArea: (name: string) => boolean): Target => {
  if (areasOf[shop]) return { shop, areas: areasOf[shop].areas, source: null };
  if (division === 'spec') {
    const base = shop.replace(/係$/, '');
    return base !== shop && isArea(`${base}市`) ? { shop, areas: [`${base}市`], source: `${base}市` } : { shop, areas: [], source: null };
  }
  const brand = brandOf.get(shop) ?? '';
  if (shop.includes('全店舗')) {
    const areas = [...new Set(Object.values(areasOf).filter((t) => t.brand === brand).flatMap((t) => t.areas))];
    return { shop, areas, source: `${brand}の店舗すべての商圏` };
  }
  const base = shop.startsWith(brand) ? shop.slice(brand.length) : shop;
  const same = Object.keys(areasOf).sort((a, b) => Number(b.startsWith('KH')) - Number(a.startsWith('KH')))
    .find((k) => k !== shop && k.endsWith(base));
  if (same) return { shop, areas: areasOf[same].areas, source: `${same}の商圏` };
  const city = `${base.replace(/店$/, '')}市`;
  return isArea(city) ? { shop, areas: [city], source: city } : { shop, areas: [], source: null };
};

/** 'YYYY/MM' の一覧のうち統計のある月 */
const statsMonths = async (): Promise<string[]> =>
  (await query<DynamicRow>('SELECT DISTINCT year FROM building ORDER BY year')).map((r) => text(r.year).replace(/-/g, '/'));

export const runTeamSummaryMarket = async (body: Record<string, unknown>): Promise<Result> => {
  const c = await contextOf(body);
  if ('httpStatus' in c) return c;

  // ---- 商圏 ----
  const [areasOf, shopRows, population] = await Promise.all([
    loadTradeAreas(c.division),
    query<DynamicRow>('SELECT shop, brand FROM shop_list WHERE shop <> \'\''),
    query<DynamicRow>(`SELECT pref, area, gender, amount, ${AGE_COLUMNS.join(', ')} FROM population WHERE area <> '-' ORDER BY pref, no`),
  ]);
  const brandOf = new Map(shopRows.map((r) => [text(r.shop), text(r.brand)]));
  const popAreas = new Set(population.map((p) => text(p.area)));
  const popKeys = new Set(population.map((p) => areaKeyOf(text(p.area))));
  const isArea = (name: string) => popAreas.has(name) || popKeys.has(name);
  const shops = c.shops ?? c.allShops.map((s) => s.shop);
  const targets = shops.map((s) => targetOf(c.division, s, areasOf, brandOf, isArea));

  /** 商圏の名前 → 統計の市町村（areaKey）。⚠️ 郡は中の町村に。⚠️ 名前に「市」が無い（いちき串木野）ときは「市」を足す */
  const keysOf = (name: string): string[] => {
    if (/郡$/.test(name) && popAreas.has(name)) {
      return [...new Set([...popAreas].filter((a) => a.startsWith(name) && a !== name).map(areaKeyOf))];
    }
    if (isArea(name)) return [areaKeyOf(name)];
    if (isArea(`${name}市`)) return [`${name}市`];
    return [];
  };
  const unmatched: string[] = [];
  const keys: string[] = [];
  for (const t of targets) {
    for (const name of t.areas) {
      const found = keysOf(name);
      if (found.length === 0 && !unmatched.includes(name)) unmatched.push(name);
      for (const k of found) if (!keys.includes(k)) keys.push(k);
    }
  }

  // ---- 統計（⚠️ 郡の行は使わない。⚠️ 市町村の名前は areaKey で当てる） ----
  const prefOf = new Map<string, string>();
  const people = new Map<string, { total: number; male: number[]; female: number[] }>();
  for (const p of population) {
    const area = text(p.area);
    if (/郡$/.test(area)) continue;
    const key = areaKeyOf(area);
    if (!keys.includes(key)) continue;
    prefOf.set(key, text(p.pref));
    const e = people.get(key) ?? { total: 0, male: AGE_COLUMNS.map(() => 0), female: AGE_COLUMNS.map(() => 0) };
    const gender = text(p.gender);
    if (gender === '計') e.total = num(p.amount);
    if (gender === '男') e.male = AGE_COLUMNS.map((col) => num(p[col]));
    if (gender === '女') e.female = AGE_COLUMNS.map((col) => num(p[col]));
    people.set(key, e);
  }
  const prefs = [...new Set(prefOf.values())];
  const prefIn = prefs.length === 0 ? "''" : prefs.map(() => '?').join(', ');
  const allMonths = await statsMonths();
  const covered = c.months.filter((m) => allMonths.includes(m));
  const [households, breakdown, building] = await Promise.all([
    query<DynamicRow>(`SELECT pref, area, amount FROM households WHERE pref IN (${prefIn})`, prefs),
    query<DynamicRow>(`SELECT pref, area, type, ${HOUSEHOLD_COLUMNS.join(', ')} FROM households_c WHERE pref IN (${prefIn})`, prefs),
    covered.length === 0 ? Promise.resolve([] as DynamicRow[]) : query<DynamicRow>(
      `SELECT pref, area, REPLACE(year, '-', '/') AS month, owner, condominiums FROM building
        WHERE pref IN (${prefIn}) AND REPLACE(year, '-', '/') IN (${covered.map(() => '?').join(', ')})`,
      [...prefs, ...covered]
    ),
  ]);
  /** 統計の行がその市町村のものか（⚠️ 郡の行・別の県は除く） */
  const keyOfStat = (r: DynamicRow): string | null => {
    const area = text(r.area);
    if (/郡$/.test(area)) return null;
    const key = areaKeyOf(area);
    return keys.includes(key) && prefOf.get(key) === text(r.pref) ? key : null;
  };
  const householdOf = new Map<string, number>();
  for (const h of households) {
    const key = keyOfStat(h);
    if (key) householdOf.set(key, num(h.amount));
  }
  const typesOf = new Map<string, Record<string, number[]>>();
  for (const h of breakdown) {
    const key = keyOfStat(h);
    const type = text(h.type);
    if (!key || !HOUSE_TYPES.includes(type)) continue;
    const e = typesOf.get(key) ?? {};
    e[type] = HOUSEHOLD_COLUMNS.map((col) => num(h[col]));
    typesOf.set(key, e);
  }
  const startCol = c.division === 'spec' ? 'condominiums' : 'owner';
  /** 市町村 → 月 → エリアの着工 */
  const areaStarts = new Map<string, Map<string, number>>();
  for (const b of building) {
    const key = keyOfStat(b);
    if (!key) continue;
    const m = areaStarts.get(key) ?? new Map<string, number>();
    m.set(text(b.month), (m.get(text(b.month)) ?? 0) + num(b[startCol]));
    areaStarts.set(key, m);
  }

  // ---- 自社（⚠️ 住所の市町村で分ける。長い名前から当てる） ----
  const byLength = [...keys].sort((a, b) => b.length - a.length);
  const keyOfAddress = (address: string): string | null => byLength.find((k) => address.includes(k)) ?? null;
  const empty = () => ({ register: 0, interview: 0, contract: 0, construction: 0, constructionStats: 0 });
  const ours = new Map<string, ReturnType<typeof empty>>(keys.map((k) => [k, empty()]));
  const outside = empty();
  const bucket = (key: string | null) => (key ? ours.get(key) ?? outside : outside);

  const customers: Row[] = await loadCustomers(c, false, false, "COALESCE(m.full_address, '') AS address");
  for (const b of customers) {
    const e = bucket(keyOfAddress(b.address));
    if (counts(c.division, b, 'register', c.inPeriod)) e.register += 1;
    if (counts(c.division, b, 'interview', c.inPeriod)) e.interview += 1;
    if (counts(c.division, b, 'contract', c.inPeriod)) e.contract += 1;
  }

  const monthsIn = c.months.map((m) => m.replace('/', '-'));
  const ourMonthly = new Map<string, Map<string, number>>();
  const addStart = (key: string | null, month: string) => {
    const e = bucket(key);
    e.construction += 1;
    if (covered.includes(month)) e.constructionStats += 1;
    if (key) {
      const m = ourMonthly.get(key) ?? new Map<string, number>();
      m.set(month, (m.get(month) ?? 0) + 1);
      ourMonthly.set(key, m);
    }
  };
  if (c.division === 'order') {
    // ⚠️ 契約者の一覧の事業所は「KH鹿児島」の形（店舗名から「店」を外したもの）
    const offices = c.shops?.map((s) => s.replace(/店$/, ''));
    const starts = offices?.length === 0 ? [] : await query<DynamicRow>(
      `SELECT DATE_FORMAT(constructionDate, '%Y/%m') AS month, CONCAT(COALESCE(pref, ''), COALESCE(address, '')) AS address
         FROM contract_customer
        WHERE category = '注文' AND status <> '解約' AND DATE_FORMAT(constructionDate, '%Y-%m') IN (${monthsIn.map(() => '?').join(', ')})
          ${offices ? `AND shop IN (${offices.map(() => '?').join(', ')})` : ''}`,
      [...monthsIn, ...(offices ?? [])]
    );
    for (const s of starts) addStart(keyOfAddress(text(s.address)), text(s.month));
  } else {
    // ⚠️ 建売の物件は店舗を持たないので、係の今年度の担当者で絞る（マーケット情報と同じ）
    const staffNames = c.shops === null ? null : c.shops.length === 0 ? [] : (await query<DynamicRow>(
      `SELECT DISTINCT name FROM staff_list WHERE period = (SELECT MAX(period) FROM staff_list) AND shop IN (${c.shops.map(() => '?').join(', ')})`, c.shops
    )).map((r) => text(r.name));
    const starts = staffNames?.length === 0 ? [] : await query<DynamicRow>(
      `SELECT DATE_FORMAT(constructionDate, '%Y/%m') AS month, area FROM kaeru_building
        WHERE category = '建売' AND sales_status <> 'キャンセル' AND DATE_FORMAT(constructionDate, '%Y-%m') IN (${monthsIn.map(() => '?').join(', ')})
          ${staffNames ? `AND staff IN (${staffNames.map(() => '?').join(', ')})` : ''}`,
      [...monthsIn, ...(staffNames ?? [])]
    );
    for (const s of starts) {
      const area = text(s.area);
      const key = areaKeyOf(area);
      addStart(!/郡$/.test(area) && keys.includes(key) ? key : null, text(s.month));
    }
  }

  const rows = keys.map((key) => {
    const o = ours.get(key) ?? empty();
    const starts = areaStarts.get(key);
    const areaTotal = starts ? [...starts.values()].reduce((a, b) => a + b, 0) : null;
    const p = people.get(key);
    return {
      key,
      pref: prefOf.get(key) ?? '',
      population: p?.total ?? null,
      households: householdOf.get(key) ?? null,
      register: o.register,
      interview: o.interview,
      contract: o.contract,
      construction: o.construction,
      constructionStats: o.constructionStats,
      areaStarts: areaTotal,
      male: p?.male ?? null,
      female: p?.female ?? null,
      householdTypes: typesOf.get(key) ?? null,
      monthly: c.months.map((m) => ({ month: m, area: covered.includes(m) ? starts?.get(m) ?? 0 : null, ours: ourMonthly.get(key)?.get(m) ?? 0 })),
    };
  });

  return {
    httpStatus: 200,
    body: {
      status: 'ok',
      division: c.division,
      period: { from: c.from, to: c.to },
      stats: { from: allMonths[0] ?? null, to: allMonths[allMonths.length - 1] ?? null, covered: covered.length, months: c.months.length },
      targets,
      unmatched,
      rows,
      outside,
    },
  };
};
```

#### backend-express/src/features/teamSummary/tradeArea.ts
```ts
import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import type { Division } from './kpi';

/**
 * 店舗の商圏（v2.2.356。表 trade_area。チームサマリーの市況情報 market.ts・Meta 広告 meta.ts が読む）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 1行が「店舗（係）× 市町村」。商圏を直すときは表を直す（コードには持たない。2026-12-07 の指示）。
 * ⚠️ はじめの中身（v2.2.356 の SQL）：
 *   ・注文 … sync（PG CLOUD の取り込み）の src/utils/shopList.ts の写し（2026-12-07）。
 *     ⚠️ 名前をそろえた：「PG HOUSE宮崎店」→「PGH宮崎店」（shop_list の名前）、ブランド「Nagomi」→「なごみ」。同じ店舗・同じ市町村の重複は1つにした。
 *     ⚠️ 郡（「神埼郡」など）も入っている。市況情報では郡の中の町村に読み替える（郡の行は町村と数が重なるため）。
 *   ・建売 … 係の市の割り振り（2026-12-07 の指示）。⚠️ 姶良市は 1係・2係の共通エリア。
 *     ⚠️ Meta 広告は広告セットの名前と LIKE で比べるので、「いちき串木野」（市を付けない）・「北諸県郡」のまま入れている。
 * ─────────────────────────────────────────────
 */

export interface TradeArea { brand: string; areas: string[] }

interface TradeAreaRow extends RowDataPacket { brand: string; shop: string; area: string }

/** 事業の店舗 → 商圏の市町村（並び順のまま） */
export const loadTradeAreas = async (division: Division): Promise<Record<string, TradeArea>> => {
  const rows = await query<TradeAreaRow>(
    'SELECT brand, shop, area FROM trade_area WHERE division = ? ORDER BY shop, sort_no, id', [division]
  );
  const out: Record<string, TradeArea> = {};
  for (const r of rows) {
    const e = out[r.shop] ?? { brand: r.brand, areas: [] };
    e.areas.push(r.area);
    out[r.shop] = e;
  }
  return out;
};
```

#### frontend/src/components/teamSummary/MarketInfo.tsx
```tsx
import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { useSortable } from '../../shared/hooks/useSortable';
import DataLoading from '../../shared/ui/DataLoading';
import SegmentToggle from '../../shared/ui/SegmentToggle';
import SortableTh from '../../shared/ui/SortableTh';
import { useOnceStyle } from '../../shared/ui/useOnceStyle';
import ChartBlock from '../../shared/market/ChartBlock';
import PopulationPyramid from '../../shared/market/PopulationPyramid';
import HouseholdBreakdown from '../../shared/market/HouseholdBreakdown';
import { CATEGORY_COLOR, INK, axisTick, formatCount, tooltipStyle } from '../../shared/market/chartTheme';
import { HOUSEHOLD_TYPES, toHouseholds, toPyramid } from '../../shared/market/marketData';
import type { HouseholdType } from '../../shared/market/marketData';

/**
 * チームサマリーの市況情報（v2.2.356 新規）。② の team_summary_market（features/teamSummary/market.ts）を表示する。
 *
 * ─────────────────────────────────────────────
 * 選んだ課・店舗の商圏（表 trade_area）の市町村ごとに、エリア全体（統計）と自社（選んだ店舗のお客様）の数を並べる。
 *   ・上：見る範囲（商圏合計 / 市町村）。KH鹿児島店なら「商圏合計｜鹿児島市｜日置市」。表の行を押しても切り替わる。
 *   ・カード：エリア全体（人口・世帯数・着工）と自社（総反響・来場・契約・着工・シェア）を分けて出す。
 *   ・タブ：市町村の表／着工とシェア／人口・世帯（マーケット情報の詳細と同じ部品。モーダルではなく最初から開いておく）。
 * ⚠️ 表は「商圏合計」（先頭に固定・色つき）、市町村、「商圏の外・住所不明」（自社だけ。合計には入らない）の順。
 *   見出しを2段にし、エリア全体（灰）・自社（青）・シェア（緑）の色で、どの数かが分かるようにする（2026-12-07 の指示）。
 * ⚠️ 期間は親（チームサマリーの上の期間）のまま。⚠️ エリアの着工は統計のある月だけ（シェアも同じ月で比べる）。
 * ⚠️ 人口・世帯は統計の1時点（期間で変わらない）。
 * ⚠️ 見た目は GoogleReview.tsx に合わせる（接頭辞 mi_。useOnceStyle）。
 * ─────────────────────────────────────────────
 */

type Counts = { register: number; interview: number; contract: number; construction: number; constructionStats: number };
export type MarketInfoRow = Counts & {
    key: string;
    pref: string;
    population: number | null;
    households: number | null;
    areaStarts: number | null;
    male: number[] | null;
    female: number[] | null;
    householdTypes: Record<string, number[]> | null;
    monthly: { month: string; area: number | null; ours: number }[];
};
export type MarketInfoData = {
    division: 'order' | 'spec';
    period: { from: string; to: string };
    stats: { from: string | null; to: string | null; covered: number; months: number };
    targets: { shop: string; areas: string[]; source: string | null }[];
    unmatched: string[];
    rows: MarketInfoRow[];
    outside: Counts;
};

type Tab = 'table' | 'starts' | 'people';
const TOTAL = '';

const CSS = `
.mi_wrap { display: flex; flex-direction: column; gap: 10px; font-size: 12px; color: #1f2937; }
.mi_targets { font-size: 11px; color: #4b5563; }
.mi_targets b { color: #1f2937; }
.mi_warn { font-size: 11px; color: #92400e; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 6px 10px; }
.mi_bar { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; }
.mi_bar_label { font-size: 11px; color: #6b7280; font-weight: 700; }
.mi_select { font-size: 12px; border: 1px solid #d1d5db; border-radius: 8px; padding: 4px 8px; background: #fff; }
.mi_kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; }
.mi_group { border-radius: 10px; padding: 8px 10px; border: 1px solid #e5e7eb; }
.mi_group.is_area { background: #f8fafc; }
.mi_group.is_ours { background: #eff6ff; border-color: #bfdbfe; }
.mi_group_head { font-size: 11px; font-weight: 700; margin-bottom: 6px; display: flex; align-items: center; gap: 6px; }
.mi_group.is_area .mi_group_head { color: #475569; }
.mi_group.is_ours .mi_group_head { color: #1d4ed8; }
.mi_group_cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 6px; }
.mi_kpi { background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 6px 8px; }
.mi_kpi_label { font-size: 10px; color: #6b7280; }
.mi_kpi_value { font-size: 17px; font-weight: 700; font-variant-numeric: tabular-nums; }
.mi_kpi.is_share .mi_kpi_value { color: #15803d; }
.mi_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; max-height: 520px; background: #fff; }
.mi_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.mi_table th { position: sticky; z-index: 1; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 6px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
.mi_table thead tr:first-child th { top: 0; }
.mi_table thead tr:nth-child(2) th { top: 29px; }
.mi_table th.mi_grp { text-align: center; font-size: 11px; border-bottom: 2px solid; }
.mi_table th.is_area, .mi_table td.is_area { background: #f8fafc; }
.mi_table th.mi_grp.is_area { color: #475569; border-bottom-color: #94a3b8; }
.mi_table th.is_ours, .mi_table td.is_ours { background: #f5f9ff; }
.mi_table th.mi_grp.is_ours { color: #1d4ed8; background: #eff6ff; border-bottom-color: #60a5fa; }
.mi_table th.is_share, .mi_table td.is_share { background: #f3fbf6; }
.mi_table th.mi_grp.is_share { color: #15803d; background: #ecfdf3; border-bottom-color: #4ade80; }
.mi_table td { border-bottom: 1px solid #f1f5f9; padding: 6px 10px; white-space: nowrap; }
.mi_table td.mi_num, .mi_table th.mi_num { text-align: right; font-variant-numeric: tabular-nums; }
.mi_table tbody tr.is_row { cursor: pointer; }
.mi_table tbody tr.is_row:hover td { filter: brightness(0.97); }
.mi_table tbody tr.is_on td { box-shadow: inset 0 0 0 9999px rgba(37, 99, 235, 0.08); }
.mi_table tbody tr.is_on td:first-child { box-shadow: inset 3px 0 0 #2563eb, inset 0 0 0 9999px rgba(37, 99, 235, 0.08); }
.mi_table tbody tr.is_total td { font-weight: 700; border-bottom: 2px solid #cbd5e1; }
.mi_table tbody tr.is_outside td { color: #6b7280; font-style: italic; }
.mi_tag { display: inline-block; font-size: 10px; font-weight: 700; border-radius: 999px; padding: 1px 7px; margin-right: 6px; font-style: normal; }
.mi_tag.is_total { color: #92400e; background: #fef3c7; }
.mi_tag.is_outside { color: #4b5563; background: #f3f4f6; }
.mi_pref { font-size: 10px; color: #9ca3af; margin-left: 6px; }
.mi_note { font-size: 11px; color: #6b7280; }
.mi_empty { color: #9ca3af; text-align: center; padding: 16px; }
`;

const n = (v: number | null): string => (v === null ? '—' : formatCount(v));
const shareOf = (ours: number, area: number | null): number | null => (area === null || area === 0 ? null : ours / area);
const pctText = (v: number | null): string => (v === null ? '—' : `${(v * 100).toFixed(1)}%`);
const monthText = (ym: string): string => ym.replace('-', '/');
const sumNullable = (values: (number | null)[]): number | null =>
    values.every((v) => v === null) ? null : values.reduce<number>((a, v) => a + (v ?? 0), 0);

/** 市町村の行をまとめる（商圏合計・選んだ市町村） */
const aggregate = (rows: MarketInfoRow[]) => {
    const add = (k: keyof Counts) => rows.reduce((a, r) => a + r[k], 0);
    const counts: Counts = { register: add('register'), interview: add('interview'), contract: add('contract'), construction: add('construction'), constructionStats: add('constructionStats') };
    const areaStarts = sumNullable(rows.map((r) => r.areaStarts));
    const bands = (k: 'male' | 'female') => rows.reduce<number[]>((acc, r) => (r[k] ?? []).map((v, i) => (acc[i] ?? 0) + v), []);
    const byType: Record<string, Partial<Record<HouseholdType, number>>> = {};
    for (const r of rows) {
        for (const [type, values] of Object.entries(r.householdTypes ?? {})) {
            const e = byType[type] ?? {};
            HOUSEHOLD_TYPES.forEach((key, i) => { e[key] = (e[key] ?? 0) + (values[i] ?? 0); });
            byType[type] = e;
        }
    }
    const months = rows[0]?.monthly.map((m) => m.month) ?? [];
    const monthly = months.map((month, i) => {
        const area = sumNullable(rows.map((r) => r.monthly[i]?.area ?? null));
        const ours = rows.reduce((a, r) => a + (r.monthly[i]?.ours ?? 0), 0);
        const share = shareOf(ours, area);
        return { month: monthText(month), area, ours, share: share === null ? null : share * 100 };
    });
    return {
        ...counts,
        population: sumNullable(rows.map((r) => r.population)),
        households: sumNullable(rows.map((r) => r.households)),
        areaStarts,
        share: shareOf(counts.constructionStats, areaStarts),
        pyramid: toPyramid(bands('male'), bands('female')),
        breakdown: toHouseholds(byType),
        monthly,
    };
};

type Props = { data: MarketInfoData | null; loading: boolean; error: string; shopLabel: string };

const MarketInfo: React.FC<Props> = ({ data, loading, error, shopLabel }) => {
    useOnceStyle('team-summary-market', CSS);
    const [scope, setScope] = useState<string>(TOTAL);
    const [tab, setTab] = useState<Tab>('table');
    const rows = useMemo(() => data?.rows ?? [], [data]);
    // ⚠️ 条件が変わって選んでいた市町村が無くなったら商圏合計に戻す
    const current = rows.some((r) => r.key === scope) ? scope : TOTAL;
    const picked = useMemo(() => aggregate(current === TOTAL ? rows : rows.filter((r) => r.key === current)), [rows, current]);
    const total = useMemo(() => aggregate(rows), [rows]);

    const tableRows = useMemo(() => rows.map((r) => ({ ...r, share: shareOf(r.constructionStats, r.areaStarts) })), [rows]);
    const { sorted, toggle, mark } = useSortable(tableRows, { key: 'register', dir: 'desc' });

    const isSpec = data?.division === 'spec';
    const startLabel = isSpec ? '着工（分譲）' : '着工（持家）';
    const color = isSpec ? CATEGORY_COLOR.建売 : CATEGORY_COLOR.注文;

    if (error) return <div className="ts_error" role="alert">{error}</div>;
    if (loading || data === null) return <DataLoading variant="block" />;
    if (rows.length === 0) {
        return <div className="mi_wrap"><div className="mi_empty">この課・店舗には商圏が登録されていません（{data.targets.map((t) => t.shop).join('・') || '対象なし'}）。</div></div>;
    }

    const statsNote = data.stats.covered < data.stats.months
        ? `エリアの着工の統計は ${data.stats.from ?? '—'}〜${data.stats.to ?? '—'} です。期間 ${data.stats.months} か月のうち統計のある ${data.stats.covered} か月で比べています（シェアも同じ月）。`
        : '';
    const scopeOptions = [{ value: TOTAL, label: '商圏合計' }, ...rows.map((r) => ({ value: r.key, label: r.key }))];
    const th = (label: string, key: string, cls: string) => (
        <SortableTh label={label} mark={mark(key)} onClick={() => toggle(key)} className={cls} numClass="mi_num" />
    );
    const select = (key: string) => setScope(key === current ? TOTAL : key);
    const scopeName = current === TOTAL ? '商圏合計' : current;

    return (
        <div className="mi_wrap">
            <div className="mi_targets">
                商圏：{data.targets.map((t) => (
                    <span key={t.shop}><b>{t.shop}</b>（{t.areas.length > 0 ? t.areas.join('・') : '登録なし'}{t.source ? `。表に無いため ${t.source} を使用` : ''}） </span>
                ))}
            </div>
            {data.unmatched.length > 0 && <div className="mi_warn">統計に見つからない市町村があります：{data.unmatched.join('・')}</div>}
            {statsNote && <div className="mi_warn">{statsNote}</div>}

            <div className="mi_bar">
                <span className="mi_bar_label">見る範囲</span>
                {scopeOptions.length <= 10
                    ? <SegmentToggle label="見る範囲" value={current} options={scopeOptions} onChange={setScope} />
                    : (
                        <select className="mi_select" aria-label="見る範囲" value={current} onChange={(e) => setScope(e.target.value)}>
                            {scopeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                    )}
            </div>

            <div className="mi_kpis">
                <div className="mi_group is_area" aria-label="エリア全体（統計）">
                    <div className="mi_group_head">エリア全体（統計）・{scopeName}</div>
                    <div className="mi_group_cards">
                        <div className="mi_kpi"><div className="mi_kpi_label">人口</div><div className="mi_kpi_value">{n(picked.population)}</div></div>
                        <div className="mi_kpi"><div className="mi_kpi_label">世帯数</div><div className="mi_kpi_value">{n(picked.households)}</div></div>
                        <div className="mi_kpi"><div className="mi_kpi_label">{startLabel}</div><div className="mi_kpi_value">{n(picked.areaStarts)}</div></div>
                    </div>
                </div>
                <div className="mi_group is_ours" aria-label={`自社（${shopLabel}）`}>
                    <div className="mi_group_head">自社（{shopLabel}）・{scopeName}</div>
                    <div className="mi_group_cards">
                        <div className="mi_kpi"><div className="mi_kpi_label">総反響</div><div className="mi_kpi_value">{formatCount(picked.register)}</div></div>
                        <div className="mi_kpi"><div className="mi_kpi_label">来場</div><div className="mi_kpi_value">{formatCount(picked.interview)}</div></div>
                        <div className="mi_kpi"><div className="mi_kpi_label">契約</div><div className="mi_kpi_value">{formatCount(picked.contract)}</div></div>
                        <div className="mi_kpi"><div className="mi_kpi_label">着工</div><div className="mi_kpi_value">{formatCount(picked.construction)}</div></div>
                        <div className="mi_kpi is_share" title="自社の着工 ÷ エリア全体の着工（統計のある月）"><div className="mi_kpi_label">シェア</div><div className="mi_kpi_value">{pctText(picked.share)}</div></div>
                    </div>
                </div>
            </div>

            <SegmentToggle label="市況情報の表示" value={tab} onChange={setTab}
                options={[{ value: 'table', label: '市町村の表' }, { value: 'starts', label: '着工とシェア' }, { value: 'people', label: '人口・世帯' }]} />

            {tab === 'table' && (
                <div className="mi_table_wrap">
                    <table className="mi_table">
                        <thead>
                            <tr>
                                <th rowSpan={2}>市町村</th>
                                <th colSpan={3} className="mi_grp is_area">エリア全体（統計）</th>
                                <th colSpan={4} className="mi_grp is_ours">自社（{shopLabel}）</th>
                                <th className="mi_grp is_share">シェア</th>
                            </tr>
                            <tr>
                                {th('人口', 'population', 'is_area')}
                                {th('世帯数', 'households', 'is_area')}
                                {th(startLabel, 'areaStarts', 'is_area')}
                                {th('総反響', 'register', 'is_ours')}
                                {th('来場', 'interview', 'is_ours')}
                                {th('契約', 'contract', 'is_ours')}
                                {th('着工', 'construction', 'is_ours')}
                                {th('自社÷エリア', 'share', 'is_share')}
                            </tr>
                        </thead>
                        <tbody>
                            <tr className={`is_row is_total ${current === TOTAL ? 'is_on' : ''}`} onClick={() => setScope(TOTAL)}>
                                <td><span className="mi_tag is_total">商圏合計</span>{rows.length}市町村</td>
                                <td className="mi_num is_area">{n(total.population)}</td>
                                <td className="mi_num is_area">{n(total.households)}</td>
                                <td className="mi_num is_area">{n(total.areaStarts)}</td>
                                <td className="mi_num is_ours">{formatCount(total.register)}</td>
                                <td className="mi_num is_ours">{formatCount(total.interview)}</td>
                                <td className="mi_num is_ours">{formatCount(total.contract)}</td>
                                <td className="mi_num is_ours">{formatCount(total.construction)}</td>
                                <td className="mi_num is_share">{pctText(total.share)}</td>
                            </tr>
                            {sorted.map((r) => (
                                <tr key={r.key} className={`is_row ${current === r.key ? 'is_on' : ''}`} onClick={() => select(r.key)} aria-selected={current === r.key}>
                                    <td>{r.key}<span className="mi_pref">{r.pref}</span></td>
                                    <td className="mi_num is_area">{n(r.population)}</td>
                                    <td className="mi_num is_area">{n(r.households)}</td>
                                    <td className="mi_num is_area">{n(r.areaStarts)}</td>
                                    <td className="mi_num is_ours">{formatCount(r.register)}</td>
                                    <td className="mi_num is_ours">{formatCount(r.interview)}</td>
                                    <td className="mi_num is_ours">{formatCount(r.contract)}</td>
                                    <td className="mi_num is_ours">{formatCount(r.construction)}</td>
                                    <td className="mi_num is_share">{pctText(r.share)}</td>
                                </tr>
                            ))}
                            <tr className="is_outside" title="住所が商圏のどの市町村にも当たらないお客様（商圏の外・住所が無い）。商圏合計には入りません">
                                <td><span className="mi_tag is_outside">商圏の外・住所不明</span></td>
                                <td className="mi_num is_area">—</td>
                                <td className="mi_num is_area">—</td>
                                <td className="mi_num is_area">—</td>
                                <td className="mi_num is_ours">{formatCount(data.outside.register)}</td>
                                <td className="mi_num is_ours">{formatCount(data.outside.interview)}</td>
                                <td className="mi_num is_ours">{formatCount(data.outside.contract)}</td>
                                <td className="mi_num is_ours">{formatCount(data.outside.construction)}</td>
                                <td className="mi_num is_share">—</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            )}

            {tab === 'starts' && (
                <div>
                    <div className="mi_note">{scopeName}の月ごと。統計の無い月は線が途切れます。</div>
                    <ChartBlock title={`エリア全体の${startLabel}（統計）`} height={220}>
                        <LineChart data={picked.monthly} margin={{ top: 4, right: 12, bottom: 0, left: -18 }}>
                            <CartesianGrid stroke={INK.grid} vertical={false} />
                            <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={{ stroke: INK.grid }} />
                            <YAxis tick={axisTick} allowDecimals={false} tickLine={false} axisLine={false} width={52} />
                            <Tooltip {...tooltipStyle} formatter={(v: number) => formatCount(v)} />
                            <Line type="monotone" dataKey="area" name="エリアの着工" stroke={INK.secondary} strokeWidth={2} dot={{ r: 2 }} connectNulls={false} />
                        </LineChart>
                    </ChartBlock>
                    <ChartBlock title={`自社の着工（${shopLabel}）`} height={200}>
                        <BarChart data={picked.monthly} margin={{ top: 4, right: 12, bottom: 0, left: -18 }}>
                            <CartesianGrid stroke={INK.grid} vertical={false} />
                            <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={{ stroke: INK.grid }} />
                            <YAxis tick={axisTick} allowDecimals={false} tickLine={false} axisLine={false} width={52} />
                            <Tooltip {...tooltipStyle} formatter={(v: number) => formatCount(v)} />
                            <Bar dataKey="ours" name="自社の着工" fill={color} radius={[3, 3, 0, 0]} />
                        </BarChart>
                    </ChartBlock>
                    <ChartBlock title="シェアの推移" note="自社の着工 ÷ エリア全体の着工。分母が0・統計の無い月は線が途切れます" height={200}>
                        <LineChart data={picked.monthly} margin={{ top: 4, right: 12, bottom: 0, left: -18 }}>
                            <CartesianGrid stroke={INK.grid} vertical={false} />
                            <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={{ stroke: INK.grid }} />
                            <YAxis tick={axisTick} tickLine={false} axisLine={false} width={52} unit="%" />
                            <Tooltip {...tooltipStyle} formatter={(v) => (typeof v === 'number' ? `${v.toFixed(1)}%` : '—')} />
                            <Line type="monotone" dataKey="share" name="シェア" stroke={color} strokeWidth={2} dot={{ r: 2 }} connectNulls={false} />
                        </LineChart>
                    </ChartBlock>
                </div>
            )}

            {tab === 'people' && (
                <div>
                    <div className="mi_note">{scopeName}。人口・世帯は統計の1時点です（期間を変えても同じ値）。</div>
                    <PopulationPyramid data={picked.pyramid} height={420} />
                    <HouseholdBreakdown groups={picked.breakdown.groups} detail={picked.breakdown.detail} />
                </div>
            )}
        </div>
    );
};

export default MarketInfo;
```

#### frontend/src/shared/market/marketData.ts
```ts
/**
 * 市況（人口・世帯）の区分と、グラフに渡す形への変換（v2.2.356 新規。components/market/types.ts・useMarketDetail.ts から切り出した）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 使うところ：マーケット情報の詳細（market/MarketDetailModal.tsx）・チームサマリーの市況情報（teamSummary/MarketInfo.tsx）。
 * ⚠️ 5歳階級の並び（AGE_BANDS）と世帯の家族類型（HOUSEHOLD_TYPES）は ② の features/teamSummary/market.ts の列の並びと同じ。片方だけ直さないこと。
 * ⚠️ 人口・世帯は統計の1時点（期間で変わらない）。
 *
 * @example
 *   const pyramid = toPyramid(male, female);           // 男女の21階級 → 人口ピラミッドの行
 *   const { groups, detail } = toHouseholds(byType);    // 住宅の種類ごとの家族類型 → 3つにまとめた棒と11区分の表
 * ─────────────────────────────────────────────
 */

/** 5歳階級の人口列。表示順に並べる。 */
export const AGE_BANDS = [
  'age_0_4', 'age_5_9', 'age_10_14', 'age_15_19', 'age_20_24',
  'age_25_29', 'age_30_34', 'age_35_39', 'age_40_44', 'age_45_49',
  'age_50_54', 'age_55_59', 'age_60_64', 'age_65_69', 'age_70_74',
  'age_75_79', 'age_80_84', 'age_85_89', 'age_90_94', 'age_95_99',
  'age_100_',
] as const;

export type AgeBand = (typeof AGE_BANDS)[number];

/** 「0~4」のような表示用ラベル */
export const ageBandLabel = (band: AgeBand): string =>
  band === 'age_100_' ? '100~' : band.replace('age_', '').replace('_', '~');

/** 世帯数内訳の家族類型。 */
export const HOUSEHOLD_TYPES = [
  'one_person_under30', 'one_person_30_64', 'one_person_over65',
  'wife_husband', 'wife_husband_over65',
  'wife_husband_child_under3', 'wife_husband_child_3_5', 'wife_husband_child_6_9',
  'wife_husband_child_10_17', 'wife_husband_child_18_24', 'wife_husband_child_over25',
] as const;

export type HouseholdType = (typeof HOUSEHOLD_TYPES)[number];

/** 住宅の建て方。「賃貸」は長屋建と共同住宅の合算。 */
export const HOUSE_KINDS = [
  { label: '総数', types: ['総数'] },
  { label: '一戸建', types: ['一戸建'] },
  { label: '賃貸', types: ['長屋建', '共同住宅'] },
] as const;

export const HOUSE_KIND_LABELS = HOUSE_KINDS.map((k) => k.label);

/**
 * 家族類型を3つにまとめる。
 *
 * 元データは11区分あるが、11系列のグラフは色で見分けられない。
 * 「単身 / 夫婦のみ / 夫婦＋子」の3つに畳んでグラフにし、11区分の内訳は表で見せる。
 */
export const HOUSEHOLD_GROUPS = [
  { key: 'single' as const, label: '単身', members: ['one_person_under30', 'one_person_30_64', 'one_person_over65'] as const },
  { key: 'couple' as const, label: '夫婦のみ', members: ['wife_husband', 'wife_husband_over65'] as const },
  {
    key: 'withChild' as const,
    label: '夫婦＋子',
    members: [
      'wife_husband_child_under3', 'wife_husband_child_3_5', 'wife_husband_child_6_9',
      'wife_husband_child_10_17', 'wife_husband_child_18_24', 'wife_husband_child_over25',
    ] as const,
  },
] as const;

/** 表で見せる11区分のラベル */
export const HOUSEHOLD_DETAIL_LABELS: Record<HouseholdType, string> = {
  one_person_under30: '30歳未満 単身',
  one_person_30_64: '30〜64歳 単身',
  one_person_over65: '65歳以上 単身',
  wife_husband: '夫婦のみ',
  wife_husband_over65: '夫婦のみ（65歳以上）',
  wife_husband_child_under3: '夫婦＋子（0〜2歳）',
  wife_husband_child_3_5: '夫婦＋子（3〜5歳）',
  wife_husband_child_6_9: '夫婦＋子（6〜9歳）',
  wife_husband_child_10_17: '夫婦＋子（10〜17歳）',
  wife_husband_child_18_24: '夫婦＋子（18〜24歳）',
  wife_husband_child_over25: '夫婦＋子（25歳以上）',
};

/** 人口ピラミッドの1行（男は負の値にして左へ伸ばす。表示で絶対値に戻す） */
export type PyramidRow = { age: string; male: number; female: number; total: number };
/** 世帯構成（3グループ × 建て方） */
export type HouseholdGroupRow = { kind: string; single: number; couple: number; withChild: number };
/** 世帯構成の内訳表（11区分 × 建て方） */
export type HouseholdDetailRow = { key: HouseholdType; label: string; values: Record<string, number> };

/** 男女の5歳階級（AGE_BANDS の順）→ 人口ピラミッド（上が高齢） */
export const toPyramid = (male: readonly number[], female: readonly number[]): PyramidRow[] =>
  AGE_BANDS.map((band, i) => ({ age: ageBandLabel(band), male: -(male[i] ?? 0), female: female[i] ?? 0, total: (male[i] ?? 0) + (female[i] ?? 0) })).reverse();

/** 住宅の種類（総数・一戸建・長屋建・共同住宅）ごとの家族類型の世帯数 → 3つにまとめた棒と11区分の表 */
export const toHouseholds = (byType: Record<string, Partial<Record<HouseholdType, number>>>): { groups: HouseholdGroupRow[]; detail: HouseholdDetailRow[] } => {
  const sumOf = (types: readonly string[], keys: readonly HouseholdType[]) =>
    types.reduce((acc, type) => acc + keys.reduce((inner, key) => inner + (byType[type]?.[key] ?? 0), 0), 0);
  const groups = HOUSE_KINDS.map((kind) => ({
    kind: kind.label,
    single: sumOf(kind.types, HOUSEHOLD_GROUPS[0].members),
    couple: sumOf(kind.types, HOUSEHOLD_GROUPS[1].members),
    withChild: sumOf(kind.types, HOUSEHOLD_GROUPS[2].members),
  }));
  const detail = HOUSEHOLD_TYPES.map((key) => ({
    key,
    label: HOUSEHOLD_DETAIL_LABELS[key],
    values: Object.fromEntries(HOUSE_KINDS.map((kind) => [kind.label, sumOf(kind.types, [key])])),
  }));
  return { groups, detail };
};
```

#### frontend/src/shared/market/ChartBlock.tsx
```tsx
import React from 'react';
import { ResponsiveContainer } from 'recharts';
import { INK } from './chartTheme';

/**
 * グラフ1枚ぶんの枠（見出し・注記・高さ）。v2.2.356 で market/MarketDetailModal.tsx から切り出した。
 *
 * ⚠️ 子は recharts のグラフ1つ（ResponsiveContainer で包む）。
 * 使っている画面：マーケット情報の詳細・チームサマリーの市況情報
 *
 * @example
 *   <ChartBlock title="人口ピラミッド" note="左が男性、右が女性" height={480}><BarChart …/></ChartBlock>
 */
const ChartBlock: React.FC<{
  title: string;
  note?: string;
  height?: number;
  children: React.ReactElement;
}> = ({ title, note, height = 260, children }) => (
  <div className="mb-4">
    <div style={{ fontSize: '12px', fontWeight: 600, color: INK.primary }}>{title}</div>
    {note !== undefined && <div style={{ fontSize: '10px', color: INK.muted }}>{note}</div>}
    <div style={{ width: '100%', height: `${height}px`, marginTop: '6px' }}>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  </div>
);

export default ChartBlock;
```

#### frontend/src/shared/market/PopulationPyramid.tsx
```tsx
import React from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import ChartBlock from './ChartBlock';
import { GENDER_COLOR, INK, axisTick, formatCount, legendStyle, tooltipStyle } from './chartTheme';
import type { PyramidRow } from './marketData';

/**
 * 人口ピラミッド（v2.2.356 で market/MarketDetailModal.tsx から切り出した。見た目は同じ）。
 *
 * ⚠️ 行は marketData.ts の toPyramid で作る（男は負の値。軸・ツールチップは絶対値で出す）。
 * 使っている画面：マーケット情報の詳細・チームサマリーの市況情報
 */
const PopulationPyramid: React.FC<{ data: PyramidRow[]; title?: string; height?: number }> = ({ data, title = '人口ピラミッド', height = 480 }) => (
  <ChartBlock title={title} note="左が男性、右が女性" height={height}>
    <BarChart data={data} layout="vertical" stackOffset="sign" margin={{ top: 4, right: 16, bottom: 0, left: 8 }} barCategoryGap={2}>
      <CartesianGrid stroke={INK.grid} horizontal={false} />
      <XAxis type="number" tick={axisTick} tickLine={false} axisLine={{ stroke: INK.grid }} tickFormatter={(v: number) => formatCount(Math.abs(v))} />
      <YAxis type="category" dataKey="age" tick={axisTick} tickLine={false} axisLine={false} width={44} interval={0} />
      <Tooltip {...tooltipStyle} formatter={(v: number, name: string) => [formatCount(Math.abs(v)), name]} labelFormatter={(label: string) => `${label}歳`} />
      <Legend wrapperStyle={legendStyle} iconType="square" iconSize={10} />
      <Bar dataKey="male" name="男性" fill={GENDER_COLOR.male} stackId="pyramid" />
      <Bar dataKey="female" name="女性" fill={GENDER_COLOR.female} stackId="pyramid" />
    </BarChart>
  </ChartBlock>
);

export default PopulationPyramid;
```

#### frontend/src/shared/market/HouseholdBreakdown.tsx
```tsx
import React from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import ChartBlock from './ChartBlock';
import { HOUSEHOLD_GROUP_COLOR, INK, axisTick, formatCount, legendStyle, tooltipStyle } from './chartTheme';
import { HOUSE_KIND_LABELS } from './marketData';
import type { HouseholdDetailRow, HouseholdGroupRow } from './marketData';
import { useOnceStyle } from '../ui/useOnceStyle';

/**
 * 世帯構成（3つにまとめた横棒）と11区分の内訳表（v2.2.356 で market/MarketDetailModal.tsx から切り出した）。
 *
 * ⚠️ 行は marketData.ts の toHouseholds で作る。
 * ⚠️ 表の見た目は GoogleReview.tsx に合わせる（接頭辞 hb_。useOnceStyle で1回だけ入れる）。以前は react-bootstrap の Table（bordered striped）。
 * 使っている画面：マーケット情報の詳細・チームサマリーの市況情報
 */
const CSS = `
.hb_title { font-size: 12px; font-weight: 600; color: ${INK.primary}; margin-bottom: 6px; }
.hb_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; }
.hb_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 11px; }
.hb_table th { position: sticky; top: 0; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 6px 10px; font-weight: 700; color: #4b5563; white-space: nowrap; text-align: left; }
.hb_table td { border-bottom: 1px solid #f1f5f9; padding: 5px 10px; }
.hb_table tr:last-child td { border-bottom: none; }
.hb_table .hb_num { text-align: right; font-variant-numeric: tabular-nums; }
`;

const HouseholdBreakdown: React.FC<{ groups: HouseholdGroupRow[]; detail: HouseholdDetailRow[] }> = ({ groups, detail }) => {
  useOnceStyle('household-breakdown', CSS);
  return (
    <>
      <ChartBlock title="世帯構成" note="賃貸は長屋建と共同住宅の合算。内訳は下表を参照" height={220}>
        <BarChart data={groups} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 8 }} barGap={2}>
          <CartesianGrid stroke={INK.grid} horizontal={false} />
          <XAxis type="number" tick={axisTick} tickLine={false} axisLine={{ stroke: INK.grid }} tickFormatter={(v: number) => formatCount(v)} />
          <YAxis type="category" dataKey="kind" tick={axisTick} tickLine={false} axisLine={false} width={52} />
          <Tooltip {...tooltipStyle} formatter={(v: number) => formatCount(v)} />
          <Legend wrapperStyle={legendStyle} iconType="square" iconSize={10} />
          <Bar dataKey="single" name="単身" fill={HOUSEHOLD_GROUP_COLOR.single} radius={[0, 3, 3, 0]} />
          <Bar dataKey="couple" name="夫婦のみ" fill={HOUSEHOLD_GROUP_COLOR.couple} radius={[0, 3, 3, 0]} />
          <Bar dataKey="withChild" name="夫婦＋子" fill={HOUSEHOLD_GROUP_COLOR.withChild} radius={[0, 3, 3, 0]} />
        </BarChart>
      </ChartBlock>
      {/* グラフでは3つに畳んでいるので、11区分の実数はここで見せる */}
      <div className="hb_title">世帯構成の内訳</div>
      <div className="hb_wrap">
        <table className="hb_table">
          <thead>
            <tr>
              <th>家族類型</th>
              {HOUSE_KIND_LABELS.map((kind) => <th key={kind} className="hb_num">{kind}</th>)}
            </tr>
          </thead>
          <tbody>
            {detail.map((entry) => (
              <tr key={entry.key}>
                <td>{entry.label}</td>
                {HOUSE_KIND_LABELS.map((kind) => <td key={kind} className="hb_num">{formatCount(entry.values[kind] ?? 0)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default HouseholdBreakdown;
```

#### backend/scripts/tabledef/tables/trade_area.md
```md
---
table: trade_area
title: 店舗の商圏
business: common
source: 改修
---
店舗（建売は係）ごとの商圏の市町村。1行が「店舗 × 市町村」（v2.2.356 新規）。
チームサマリーの市況情報（② features/teamSummary/market.ts）と Meta 広告（meta.ts。建売の係の市）が読む。商圏を直すときはこの表を直す（コードには持たない）。
はじめの中身は、注文が sync（PG CLOUD の取り込み）の shopList.ts の写し（2026-12-07）、建売が係の市の割り振り（2026-12-07 の指示。姶良市は鹿児島1係・2係の共通エリア）。
郡（神埼郡など）も入れられる。市況情報では郡の中の町村に読み替える。

## 列
- id: 番号（自動）
- division: 事業（order 注文・spec 建売）。チームサマリーの事業と同じ書き方
- division_name: 事業部（店舗一覧 shop_list.division と同じ書き方。例 注文事業・建売分譲事業）。事業部が増えたときに見分けるため
- section: 課（店舗一覧 shop_list.section と同じ書き方。例 鹿児島営業1課）。店舗一覧に無い店舗は空
- brand: ブランド（店舗一覧 shop_list.brand と同じ書き方。例 KH・DJH・なごみ）。「全店舗」を選んだときにブランドの店舗の商圏を合わせるのに使う
- shop: 店舗・係の名前（店舗一覧 shop_list.shop と同じ名前）
- area: 商圏の市町村の名前（例 鹿児島市・湧水町）。郡（例 三養基郡）も可。建売の「いちき串木野」は Meta 広告の広告セットの名前に合わせて「市」を付けていない（市況情報は「市」を足して読む）
- sort_no: 店舗の中の並び順（小さい順）
- updated_at: 更新日時（自動）
```

#### backend/scripts/guide/articles/common/screen-117.md
```md
---
title: マーケット情報
section: 画面の使い方
sort: 117
summary: 県・市町村ごとに、政府の統計（人口・世帯数・建った家の数）と自社の反響・来場・契約・着工を並べ、自社のシェアを見る。
---
左のメニュー「数値管理」の「マーケット情報」。市町村ごとに、その地域全体の数（政府の統計）と、自社の数を並べて、自社がどれくらいの割合を取れているか（シェア）を見る画面です。

[[画面:マーケット情報]]

## 上の選択
- **県**：はじめは鹿児島県です
- **市町村名で検索**：名前の一部で市町村を絞ります
- **月次・年次**：月次は月ごとの統計（2025年1月から）、年次は年ごとの統計（2011〜2024年）です
- **期間**：はじめは統計のある月（年）のいちばん初めから終わりまでです
- **課・店舗**：選ぶと、その課・店舗の今年度の担当者のお客様と着工だけを数えます
- **販促媒体**：選ぶと、その媒体の反響だけを数えます

## 表の見方（2026年12月から見た目を新しくしました）
- 見出しは2段です。1段目で、どの数かを色で分けています
  - **自社・KHG注文営業**（青）：注文のお客様の反響・来場・契約と、自社の着工棟数
  - **自社・KHG建売営業**（緑）：建売のお客様の反響・来場・契約と、自社の着工棟数
  - **エリア全体（統計）**（灰色）：その地域で建った家の数（注文は持家、建売は分譲）・人口・世帯数
  - **注文のシェア・建売のシェア**：自社の着工÷エリア全体の着工
- いちばん上の黄色の札「県全域」の行が、県の合計です
- 市町村の名前の右の「＋」を押すと、その市町村の詳しいグラフ（反響の推移・着工とシェア・人口・世帯）が開きます
- 表の見出しは、下へスクロールしても残ります

## 数え方
- 自社の反響・来場・契約は、顧客台帳（注文・建売）から数えます。市町村はお客様の住所で分けます
- 自社の着工は、注文は「受注完工【KHG】」、建売は「かえるホーム工程表」から数えます
- エリア全体の着工・人口・世帯数は e-Stat（政府の統計）の数です
- 人口・世帯数は統計の1時点の数です。期間を変えても変わりません
- 年次は、自社の反響が2025年以降に多いため、反響・来場・契約がほぼ0になります。シェアの長い推移を見る用です

> 注意：統計の無い期間を選ぶと、エリア全体の着工が0になり、シェアが「-」になります。

## 関係する記事
- [[チームサマリー（注文・建売）]]：店舗の商圏（受け持つ市町村）に絞った市況は、チームサマリーの「市況情報」で見られます
```

### 直したところ（差分）
`frontend/src/shared/market/chartTheme.ts` は `frontend/src/components/market/chartTheme.ts` から移した（git mv）。差分は先頭の説明だけ。

```diff
diff --git a/backend-express/src/features/teamSummary/index.ts b/backend-express/src/features/teamSummary/index.ts
index 5c457487d..130af2fe7 100644
--- a/backend-express/src/features/teamSummary/index.ts
+++ b/backend-express/src/features/teamSummary/index.ts
@@ -139,13 +139,14 @@ export const TABLE: Record<Division, string> = { order: 'master_data', spec: 'ma
 /**
  * 期間に日付のどれかが入る顧客（⚠️ 反響推移と同じ。注文・建売とも show_dashboard = 1。建売の「重複を含める」は使わない）。
  * withMedium … 販促媒体の行の名前（顧客分析と同じ）も付ける
+ * extra … ほかに読む列（v2.2.356 市況情報 market.ts が住所を読む。例 "COALESCE(m.full_address, '') AS address"）
  */
-const loadCustomers = async (c: Ctx, withPersona: boolean, withMedium: boolean): Promise<Row[]> => {
+export const loadCustomers = async (c: Ctx, withPersona: boolean, withMedium: boolean, extra = ''): Promise<Row[]> => {
   const dateCond = anyMonthCondition(customerTrendSql(c.division).dateColumns.map((col) => `m.${col}`), c.months);
   const shopCond = c.shops === null ? '' : c.shops.length === 0 ? ' AND 1 = 0' : ` AND m.in_charge_store IN (${c.shops.map(() => '?').join(', ')})`;
   const medium = withMedium ? `, ${(await resolveTrendMedium(c.division === 'spec' ? 'kaeru' : 'order', false)).sql} AS medium_row` : '';
   const rows = await query<DynamicRow>(
-    `SELECT ${CUSTOMER_COLUMNS[c.division]}${withPersona ? `, ${PERSONA_COLUMNS}` : ''}${medium}
+    `SELECT ${CUSTOMER_COLUMNS[c.division]}${withPersona ? `, ${PERSONA_COLUMNS}` : ''}${medium}${extra ? `, ${extra}` : ''}
        FROM ${TABLE[c.division]} m
       WHERE m.show_dashboard = 1 AND ${dateCond.sql}${shopCond}`,
     [...dateCond.params, ...(c.shops ?? [])]
diff --git a/backend-express/src/features/teamSummary/meta.ts b/backend-express/src/features/teamSummary/meta.ts
index 9ed795698..d5002a301 100644
--- a/backend-express/src/features/teamSummary/meta.ts
+++ b/backend-express/src/features/teamSummary/meta.ts
@@ -4,6 +4,8 @@ import { isMetaConfigured } from '../metaAds/importer';
 import { attributeConversions, touchedKeys } from '../tracking/conversions';
 import { contextOf } from './index';
 import type { Ctx } from './index';
+// ⚠️ v2.2.356 係の市は表 trade_area から読む（市況情報と同じ表。tradeArea.ts）
+import { loadTradeAreas } from './tradeArea';
 
 /**
  * チームサマリーの Meta 広告（v2.2.355。request team_summary_meta）。画面は shared/meta/MetaAdsTable.tsx（アクセス解析の詳細と同じ表）。
@@ -29,25 +31,18 @@ type Result = { httpStatus: number; body: Record<string, unknown> };
 /** shop_list.brand → meta_ad_items.brand */
 const BRAND_TO_META: Record<string, string> = { KH: 'kh', DJH: 'djh', なごみ: 'nagomi', PGH: 'pg', PG: 'pg', JH: 'jh', '2L': '2l', KHF: 'khf' };
 
-/** 建売の係ごとの市（2026-12-07 の指示。⚠️ 姶良市は 1係・2係の共通エリア） */
-const SPEC_AREAS: Record<string, string[]> = {
-  鹿児島1係: ['鹿児島市', '指宿市', '南さつま市', '姶良市'],
-  鹿児島2係: ['薩摩川内市', '出水市', '日置市', 'いちき串木野', '姶良市'],
-  鹿児島3係: ['曽於市', '霧島市', '鹿屋市', '都城市', '北諸県郡'],
-};
-
 /** 1つの店舗の突き合わせ（words が null ならブランドの広告すべて） */
 interface MetaTarget { shop: string; brand: string; words: string[] | null }
 
 const escapeLike = (s: string): string => s.replace(/[\\%_]/g, (c) => `\\${c}`);
 
 /** 店舗 → 広告セット名に含まれていればよい言葉 */
-const targetOf = (division: Ctx['division'], shop: string, shopBrand: string): MetaTarget | null => {
+const targetOf = (division: Ctx['division'], shop: string, shopBrand: string, specAreas: Record<string, { areas: string[] }>): MetaTarget | null => {
   const brand = BRAND_TO_META[shopBrand];
   if (!brand) return null;
   const name = shop.startsWith(shopBrand) ? shop.slice(shopBrand.length) : shop;
   if (division === 'spec') {
-    if (SPEC_AREAS[name]) return { shop, brand, words: SPEC_AREAS[name] };
+    if (specAreas[name]) return { shop, brand, words: specAreas[name].areas };
     const base = name.replace(/係$/, '');
     return base === name || base === '' ? { shop, brand, words: [] } : { shop, brand, words: [base] };
   }
@@ -93,9 +88,10 @@ export const runTeamSummaryMeta = async (body: Record<string, unknown>): Promise
     [c.division === 'spec' ? '建売分譲事業' : '注文事業']
   );
   const brandOf = new Map(shopRows.map((r) => [String(r.shop), String(r.brand ?? '')]));
+  const specAreas = c.division === 'spec' && c.shops !== null ? await loadTradeAreas('spec') : {};
   const targets: MetaTarget[] = c.shops === null
     ? [...new Set(shopRows.map((r) => BRAND_TO_META[String(r.brand ?? '')]).filter(Boolean))].map((brand) => ({ shop: '', brand, words: null }))
-    : c.shops.map((s) => targetOf(c.division, s, brandOf.get(s) ?? '')).filter((t): t is MetaTarget => t !== null);
+    : c.shops.map((s) => targetOf(c.division, s, brandOf.get(s) ?? '', specAreas)).filter((t): t is MetaTarget => t !== null);
 
   const conds: string[] = [];
   const params: string[] = [];
diff --git a/backend-express/src/gateway/registry.ts b/backend-express/src/gateway/registry.ts
index 64fb6954a..7be81d3f5 100644
--- a/backend-express/src/gateway/registry.ts
+++ b/backend-express/src/gateway/registry.ts
@@ -147,6 +147,7 @@ import {
   runTeamSummaryCampaign, runTeamSummaryMedium, runTeamSummaryMonthly, runTeamSummaryOptions, runTeamSummaryPersona, runTeamSummaryStaff,
 } from '../features/teamSummary';
 import { runTeamSummaryMeta } from '../features/teamSummary/meta';
+import { runTeamSummaryMarket } from '../features/teamSummary/market';
 import {
   runInquiryUpdateBeforeSurvey,
   runInquiryUpdateDuplicate,
@@ -3644,6 +3645,7 @@ const TEAM_SUMMARY: [string, string, (body: Record<string, unknown>) => Promise<
   ['team_summary_persona', 'チームサマリー：ペルソナ（年代・総予算・年収・重視項目）ごとの歩留まり', runTeamSummaryPersona],
   // ⚠️ v2.2.355 Meta 広告（課・店舗の広告セットを店舗名で LIKE。features/teamSummary/meta.ts）
   ['team_summary_meta', 'チームサマリー：Meta 広告の費用・表示・クリック・着地・CV（広告ごと）', runTeamSummaryMeta],
+  ['team_summary_market', 'チームサマリー：市況情報（商圏の市町村ごとの人口・世帯・着工と自社の反響・来場・契約・着工）', runTeamSummaryMarket],
 ];
 for (const [request, summary, run] of TEAM_SUMMARY) {
   register({
diff --git a/backend/scripts/guide/articles/common/screen-115.md b/backend/scripts/guide/articles/common/screen-115.md
index 42b427677..8ab06b06e 100644
--- a/backend/scripts/guide/articles/common/screen-115.md
+++ b/backend/scripts/guide/articles/common/screen-115.md
@@ -2,7 +2,7 @@
 title: チームサマリー（注文・建売）
 section: 画面の使い方
 sort: 115
-summary: 課・店舗・期間を選んで、販促媒体ごと・キャンペーンごと・月ごと・担当者ごとの歩留まり、反響MAP、Meta 広告の成果、お客様のペルソナ（年代・総予算・年収・重視項目）ごとの歩留まりを1画面で見る。
+summary: 課・店舗・期間を選んで、販促媒体ごと・キャンペーンごと・月ごと・担当者ごとの歩留まり、反響MAP、商圏の市況情報、Meta 広告の成果、お客様のペルソナ（年代・総予算・年収・重視項目）ごとの歩留まりを1画面で見る。
 ---
 左のメニュー「チームサマリー」（注文営業・建売営業）。課・店舗のチームの成績を、1つの画面でまとめて見るための画面です。
 
@@ -19,7 +19,7 @@ summary: 課・店舗・期間を選んで、販促媒体ごと・キャンペ
 
 ## 画面の動かし方
 - 上のタイトル・選択・部品のボタンは動きません。その下の表やグラフだけがスクロールします
-- 部品のボタン（販促媒体ごと・月ごとの実績と達成率・キャンペーンごと・担当者ごと・反響MAP・Meta 広告・顧客ペルソナ）を押すと、その部品へ移ります
+- 部品のボタン（販促媒体ごと・月ごとの実績と達成率・キャンペーンごと・担当者ごと・反響MAP・市況情報・Meta 広告・顧客ペルソナ）を押すと、その部品へ移ります
 - 今見ている部品のボタンは青くなります
 
 ## 表の並べ替え
@@ -80,8 +80,33 @@ summary: 課・店舗・期間を選んで、販促媒体ごと・キャンペ
 
 > 注意：反響MAPの画面の「全反響」は来場・契約に進んでいない人だけですが、ここの「総反響」はその期間に反響した人全員です（表の総反響と同じ）。
 
+## 市況情報（2026年12月から）
+反響MAPの下に、選んだ課・店舗の**商圏**（その店舗が受け持つ市町村）の市況が出ます。[[マーケット情報]]と同じ統計と数え方を、店舗の商圏に絞って見るものです。
+- 表の上に、どの市町村を商圏にしたかが出ます（例「KH鹿児島店（鹿児島市・日置市）」）
+- **見る範囲**：「商圏合計」と市町村のボタンで切り替えます。KH鹿児島店なら「商圏合計｜鹿児島市｜日置市」です。市町村が多いときは選ぶ欄になります。表の行を押しても切り替わります（もう一度押すと商圏合計に戻ります）
+- **カード**：左の灰色が「エリア全体（統計）」で、人口・世帯数・その地域で建った家の数（注文は持家、建売は分譲）。右の青が「自社」で、選んだ店舗のお客様の総反響・来場・契約・着工と、シェアです
+- **シェア**＝自社の着工÷エリア全体の着工です
+
+下のボタンで3つの表示を切り替えます。
+- **市町村の表**：いちばん上の黄色の札「商圏合計」の行が合計です。並べ替えても先頭に残ります。その下が市町村ごと、いちばん下の灰色の札「商圏の外・住所不明」は、選んだ店舗のお客様のうち、住所が商圏の市町村に当たらない人です（商圏合計には入りません）。見出しは2段で、「エリア全体（統計）」は灰色、「自社（店舗名）」は青、「シェア」は緑の線で分けています
+- **着工とシェア**：月ごとのエリア全体の着工・自社の着工・シェアのグラフです
+- **人口・世帯**：人口ピラミッド（左が男性、右が女性）と世帯構成（単身・夫婦のみ・夫婦＋子）、その内訳の表です
+
+数え方
+- 自社の総反響・来場・契約は、この画面の上の表と同じ数え方（実績日起算）です。市町村は、お客様の住所で分けます。商圏合計と「商圏の外・住所不明」を足すと、販促媒体ごとの合計の行と同じ数になります
+- 自社の着工は、注文は「受注完工【KHG】」の事業所（店舗）、建売は「かえるホーム工程表」のうち、その係の今年度の担当者の物件です
+- 期間は上で選んだ期間です。エリア全体の着工は、統計のある月だけで数えます（シェアも同じ月で比べます）。統計の無い月が期間に入っているときは、黄色の枠でお知らせします
+- 人口・世帯数は統計の1時点の数です。期間を変えても変わりません
+- 建売営業の係の商圏は、Meta 広告と同じ係ごとの市です（鹿児島3係なら曽於市・霧島市・鹿屋市・都城市と、北諸県郡の三股町）。ほかの係は係の名前の市（熊本係なら熊本市）、外販は商圏がありません
+- 商圏が登録されていない店舗は、同じ名前のほかのブランドの店舗の商圏を使います（例：DJH加世田店はKH加世田店の商圏）。そのときは表の上にそう出ます
+- スクロールして見えたときに初めて読み込みます
+
+> 注意：「全体」を選ぶと、事業のすべての店舗の商圏（約190の市町村）が出ます。市町村は選ぶ欄で切り替えてください。
+
+> 要確認：商圏（どの店舗がどの市町村を受け持つか）は、反響を店舗に振り分ける決まりと同じものを登録しています。違うと思うときは、システムの担当者に伝えてください。
+
 ## Meta 広告（2026年12月から）
-反響MAPの下に、選んだ課・店舗・期間の Meta 広告（Facebook・Instagram）の成果が広告ごとに出ます。表は[[アクセス解析]]で流入元の「meta」を押したときと同じものです。
+市況情報の下に、選んだ課・店舗・期間の Meta 広告（Facebook・Instagram）の成果が広告ごとに出ます。表は[[アクセス解析]]で流入元の「meta」を押したときと同じものです。
 - 上に合計（費用・表示・クリック・CTR・CV・CPA）、下に広告ごとの表が出ます。見出しを押すと並べ替えます（CPA は、はじめに押すと安い順）
 - 期間は上で選んだ開始月の1日から終了月の末日までです（今日より先は今日まで）
 - 店舗との結び付けは、広告セットの名前に店舗名が入っているかで見ます。たとえば「KH加世田店」なら、名前に「加世田店」か「【加世田】」が入った広告セットです。「鹿児島店_加世田店」のように2つの店舗名が入った広告セットは、両方の店舗に入ります
@@ -132,6 +157,7 @@ summary: 課・店舗・期間を選んで、販促媒体ごと・キャンペ
 
 ## 関係する記事
 - [[反響MAP]]
+- [[マーケット情報]]
 - [[アクセス解析]]
 - [[全社報告用フォーマット]]
 - [[顧客DB]]
diff --git a/backend/src/core/db.php b/backend/src/core/db.php
index b2d8cf3c3..715ffa069 100644
--- a/backend/src/core/db.php
+++ b/backend/src/core/db.php
@@ -53,6 +53,8 @@ const GET_ALLOWED_REQUESTS = [
     'team_summary_options', 'team_summary_medium', 'team_summary_campaign', 'team_summary_monthly', 'team_summary_staff', 'team_summary_persona',
     // ⚠️ v2.2.355 チームサマリーの Meta 広告（② 専用）
     'team_summary_meta',
+    // ⚠️ v2.2.356 チームサマリーの市況情報（② 専用）
+    'team_summary_market',
     // ⚠️ v2.2.336 ISカレンダーの1週間分（② 専用。予備は POST の inside:list）
     'inside_week',
     // ⚠️ v2.2.337 4半期サマリー（② 専用。予備は POST の company・customerTrend）
diff --git a/backend/src/core/express_proxy.php b/backend/src/core/express_proxy.php
index 20db0f4e5..20f6941a4 100644
--- a/backend/src/core/express_proxy.php
+++ b/backend/src/core/express_proxy.php
@@ -465,6 +465,8 @@ function expressProxyRequests(): array
         'team_summary_persona',
         // ⚠️ v2.2.355: チームサマリーの Meta 広告（GET。② だけ。features/teamSummary/meta.ts）
         'team_summary_meta',
+        // ⚠️ v2.2.356: チームサマリーの市況情報（GET。② だけ。features/teamSummary/market.ts）
+        'team_summary_market',
         // ⚠️ v2.2.336: ISカレンダーの1週間分（GET。② だけ。features/inside.ts）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
         'inside_week',
         // ⚠️ v2.2.337: 4半期サマリー（GET。② だけ。features/quarterSummary/）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
@@ -1102,6 +1104,8 @@ function expressProxyExclusive(): array
         'team_summary_persona',
         // ⚠️ v2.2.355: チームサマリーの Meta 広告（GET。② だけ。features/teamSummary/meta.ts）
         'team_summary_meta',
+        // ⚠️ v2.2.356: チームサマリーの市況情報（GET。② だけ）
+        'team_summary_market',
         // ⚠️ v2.2.336: ISカレンダーの1週間分（GET。② だけ）
         'inside_week',
         // ⚠️ v2.2.337: 4半期サマリー（GET。② だけ）
diff --git a/frontend/src/components/Market.tsx b/frontend/src/components/Market.tsx
index f362d97f5..1e8a496f6 100644
--- a/frontend/src/components/Market.tsx
+++ b/frontend/src/components/Market.tsx
@@ -5,6 +5,15 @@ import MarketTable from './market/MarketTable';
 import { useMarketData } from './market/useMarketData';
 import { useMarketSummary } from './market/useMarketSummary';
 import type { MarketFilter, MarketRow } from './market/types';
+import DataLoading from '../shared/ui/DataLoading';
+
+/** 注意書き・警告・エラーの枠（v2.2.356。GoogleReview.tsx の注意書きと同じ見た目。接頭辞 mk_ は market/MarketTable.tsx と共通） */
+const MARKET_CSS = `
+.mk_note { font-size: 11px; color: #4b5563; background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 10px; padding: 8px 12px; margin-bottom: 12px; line-height: 1.7; }
+.mk_note b { color: #1f2937; }
+.mk_warn { font-size: 11px; color: #92400e; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 6px 10px; margin-bottom: 12px; }
+.mk_error { font-size: 13px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; margin: 16px 0; }
+`;
 
 /**
  * 市況分析。
@@ -59,6 +68,8 @@ const Market: React.FC = () => {
   }, [data, filter.pref, filter.periodType]);
 
   const { rows } = useMarketSummary(data, filter);
+  const periods = data?.master.periods ?? [];
+  const monthRange = periods.length === 0 ? '—' : `${periods[0].replace('-', '/')}〜${periods[periods.length - 1].replace('-', '/')}`;
 
   // 絞り込みが変わって選択中の行が消えたら、モーダルを閉じる
   const selectedKey = selected?.key ?? null;
@@ -80,31 +91,27 @@ const Market: React.FC = () => {
           <MarketFilterBar master={data.master} filter={filter} onChange={setFilter} />
         )}
 
-        <div className="mb-4" style={{ fontSize: '11px' }}>
-          ※反響数、来場数、契約数は自社CRM（master_data / master_data_kaeru）より取得<br />
-          ※KHGの着工棟数は注文住宅⇒「受注完工【KHG】」、建売住宅⇒「かえるホーム工程表」より取得<br />
-          ※エリアごとの着工棟数、人口、世帯数はe-Statのデータベースより取得<br />
-          ※<strong>月次</strong>は2025/01〜2026/06。反響〜契約とエリア着工が両方そろうのはこの期間です<br />
-          ※<strong>年次</strong>は2011〜2024年。エリア着工とKHG着工のシェア推移を長期で見る用途です。
-          自社CRMの反響は2025年以降が大半のため、年次では反響・来場・契約の列がほぼ0になります<br />
-          ※<strong>人口・世帯数は経年比較の対象外</strong>です。期間を変えても同じ値を表示します
+        {/* ⚠️ v2.2.356 注意書きを枠に入れた（GoogleReview.tsx の注意書きの見た目。接頭辞 mk_）。月次の範囲は統計から出す */}
+        <style>{MARKET_CSS}</style>
+        <div className="mk_note">
+          <div>・<b>自社</b>の反響数・来場数・契約数は顧客台帳（注文・建売）から、着工棟数は注文住宅＝「受注完工【KHG】」、建売住宅＝「かえるホーム工程表」から数えています。</div>
+          <div>・<b>エリア全体（統計）</b>の着工棟数・人口・世帯数は e-Stat（政府の統計）の数です。</div>
+          <div>・<b>月次</b>は {monthRange}。反響〜契約とエリア全体の着工が両方そろうのはこの期間です。</div>
+          <div>・<b>年次</b>は2011〜2024年。エリア全体と自社の着工のシェアの推移を長く見る用です。自社の反響は2025年以降が大半のため、年次では反響・来場・契約の列がほぼ0になります。</div>
+          <div>・<b>人口・世帯数は経年比較の対象外</b>です。期間を変えても同じ値を表示します。</div>
         </div>
 
         {filter.periodType === 'year' && (
-          <div className="alert alert-warning py-2 mb-3" role="status" style={{ fontSize: '11px' }}>
+          <div className="mk_warn" role="status">
             年次表示です。反響・来場・契約はCRMに2025年以降のデータしか無いため、ほぼ0になります。
             着工棟数とKHGシェアの推移をご覧ください。
           </div>
         )}
 
-        {loading && (
-          <p className="text-center my-5" style={{ fontSize: '13px' }}>
-            <i className="fa-solid fa-rotate spinning me-2" />市況データを読み込んでいます...
-          </p>
-        )}
+        {loading && <DataLoading variant="block" label="市況データを読み込んでいます…" />}
 
         {error !== null && (
-          <div className="alert alert-danger my-4" role="alert" style={{ fontSize: '13px' }}>
+          <div className="mk_error" role="alert">
             {error}
           </div>
         )}
diff --git a/frontend/src/components/market/MarketDetailModal.tsx b/frontend/src/components/market/MarketDetailModal.tsx
index 7fb3ae0f9..cb7a404b1 100644
--- a/frontend/src/components/market/MarketDetailModal.tsx
+++ b/frontend/src/components/market/MarketDetailModal.tsx
@@ -1,33 +1,31 @@
 import React, { useState } from 'react';
 import Modal from 'react-bootstrap/Modal';
-import Table from 'react-bootstrap/Table';
 import Tab from 'react-bootstrap/Tab';
 import Tabs from 'react-bootstrap/Tabs';
 import {
-  Bar,
-  BarChart,
   CartesianGrid,
   Legend,
   Line,
   LineChart,
-  ResponsiveContainer,
   Tooltip,
   XAxis,
   YAxis,
 } from 'recharts';
+// ⚠️ v2.2.356 グラフの色・枠・人口ピラミッド・世帯構成は shared/market/（チームサマリーの市況情報と同じ部品）
 import {
   CATEGORY_COLOR,
   FUNNEL_COLOR,
-  GENDER_COLOR,
-  HOUSEHOLD_GROUP_COLOR,
   INK,
   axisTick,
   formatCount,
   formatShare,
   legendStyle,
   tooltipStyle,
-} from './chartTheme';
-import { HOUSE_KIND_LABELS, useMarketDetail } from './useMarketDetail';
+} from '../../shared/market/chartTheme';
+import ChartBlock from '../../shared/market/ChartBlock';
+import PopulationPyramid from '../../shared/market/PopulationPyramid';
+import HouseholdBreakdown from '../../shared/market/HouseholdBreakdown';
+import { useMarketDetail } from './useMarketDetail';
 import type { CategorySummary, MarketData, MarketFilter, MarketRow } from './types';
 
 /**
@@ -98,26 +96,6 @@ const SummaryTiles: React.FC<{ title: string; summary: CategorySummary; color: s
   </div>
 );
 
-/** グラフ1枚ぶんの枠。見出しと高さの指定を1か所にまとめる。 */
-const ChartBlock: React.FC<{
-  title: string;
-  note?: string;
-  height?: number;
-  children: React.ReactElement;
-}> = ({ title, note, height = 260, children }) => (
-  <div className="mb-4">
-    <div style={{ fontSize: '12px', fontWeight: 600, color: INK.primary }}>{title}</div>
-    {note !== undefined && (
-      <div style={{ fontSize: '10px', color: INK.muted }}>{note}</div>
-    )}
-    <div style={{ width: '100%', height: `${height}px`, marginTop: '6px' }}>
-      <ResponsiveContainer width="100%" height="100%">
-        {children}
-      </ResponsiveContainer>
-    </div>
-  </div>
-);
-
 /** 反響〜契約の推移。注文と建売を同じ形で並べて比べられるようにする。 */
 const FunnelChart: React.FC<{
   title: string;
@@ -261,90 +239,8 @@ const MarketDetailModal: React.FC<Props> = ({ data, filter, row, onClose }) => {
                   人口・世帯数は経年比較の対象外です。期間を変えても同じ値を表示します。
                 </div>
 
-                <ChartBlock title="人口ピラミッド" note="左が男性、右が女性" height={480}>
-                  <BarChart
-                    data={detail.pyramid}
-                    layout="vertical"
-                    stackOffset="sign"
-                    margin={{ top: 4, right: 16, bottom: 0, left: 8 }}
-                    barCategoryGap={2}
-                  >
-                    <CartesianGrid stroke={INK.grid} horizontal={false} />
-                    <XAxis
-                      type="number"
-                      tick={axisTick}
-                      tickLine={false}
-                      axisLine={{ stroke: INK.grid }}
-                      tickFormatter={(v: number) => formatCount(Math.abs(v))}
-                    />
-                    <YAxis
-                      type="category"
-                      dataKey="age"
-                      tick={axisTick}
-                      tickLine={false}
-                      axisLine={false}
-                      width={44}
-                      interval={0}
-                    />
-                    <Tooltip
-                      {...tooltipStyle}
-                      formatter={(v: number, name: string) => [formatCount(Math.abs(v)), name]}
-                      labelFormatter={(label: string) => `${label}歳`}
-                    />
-                    <Legend wrapperStyle={legendStyle} iconType="square" iconSize={10} />
-                    <Bar dataKey="male" name="男性" fill={GENDER_COLOR.male} stackId="pyramid" />
-                    <Bar dataKey="female" name="女性" fill={GENDER_COLOR.female} stackId="pyramid" />
-                  </BarChart>
-                </ChartBlock>
-
-                <ChartBlock
-                  title="世帯構成"
-                  note="賃貸は長屋建と共同住宅の合算。内訳は下表を参照"
-                  height={220}
-                >
-                  <BarChart
-                    data={detail.householdGroups}
-                    layout="vertical"
-                    margin={{ top: 4, right: 16, bottom: 0, left: 8 }}
-                    barGap={2}
-                  >
-                    <CartesianGrid stroke={INK.grid} horizontal={false} />
-                    <XAxis type="number" tick={axisTick} tickLine={false} axisLine={{ stroke: INK.grid }} tickFormatter={(v: number) => formatCount(v)} />
-                    <YAxis type="category" dataKey="kind" tick={axisTick} tickLine={false} axisLine={false} width={52} />
-                    <Tooltip {...tooltipStyle} formatter={(v: number) => formatCount(v)} />
-                    <Legend wrapperStyle={legendStyle} iconType="square" iconSize={10} />
-                    <Bar dataKey="single" name="単身" fill={HOUSEHOLD_GROUP_COLOR.single} radius={[0, 3, 3, 0]} />
-                    <Bar dataKey="couple" name="夫婦のみ" fill={HOUSEHOLD_GROUP_COLOR.couple} radius={[0, 3, 3, 0]} />
-                    <Bar dataKey="withChild" name="夫婦＋子" fill={HOUSEHOLD_GROUP_COLOR.withChild} radius={[0, 3, 3, 0]} />
-                  </BarChart>
-                </ChartBlock>
-
-                {/* グラフでは3つに畳んでいるので、11区分の実数はここで見せる */}
-                <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
-                  世帯構成の内訳
-                </div>
-                <Table bordered striped size="sm" style={{ fontSize: '11px' }}>
-                  <thead>
-                    <tr>
-                      <th>家族類型</th>
-                      {HOUSE_KIND_LABELS.map((kind) => (
-                        <th key={kind} className="text-end">{kind}</th>
-                      ))}
-                    </tr>
-                  </thead>
-                  <tbody>
-                    {detail.householdDetail.map((entry) => (
-                      <tr key={entry.key}>
-                        <td>{entry.label}</td>
-                        {HOUSE_KIND_LABELS.map((kind) => (
-                          <td key={kind} className="text-end">
-                            {formatCount(entry.values[kind] ?? 0)}
-                          </td>
-                        ))}
-                      </tr>
-                    ))}
-                  </tbody>
-                </Table>
+                <PopulationPyramid data={detail.pyramid} />
+                <HouseholdBreakdown groups={detail.householdGroups} detail={detail.householdDetail} />
               </Tab>
             </Tabs>
           </>
diff --git a/frontend/src/components/market/MarketTable.tsx b/frontend/src/components/market/MarketTable.tsx
index d4f00bbe1..4ae60a4ec 100644
--- a/frontend/src/components/market/MarketTable.tsx
+++ b/frontend/src/components/market/MarketTable.tsx
@@ -1,5 +1,5 @@
 import React from 'react';
-import Table from 'react-bootstrap/Table';
+import { useOnceStyle } from '../../shared/ui/useOnceStyle';
 import type { CategorySummary, MarketRow } from './types';
 
 /**
@@ -10,6 +10,10 @@ import type { CategorySummary, MarketRow } from './types';
  *     非表示行があると 1, 3, 7 と番号が飛んでいた。
  *   - シェアの分母が0のときは 0% ではなく「-」を出す。旧実装は 0 除算の結果が
  *     そのまま NaN% / Infinity% として画面に出ることがあった。
+ *   - v2.2.356 見た目を GoogleReview.tsx に合わせた（react-bootstrap の Table をやめ、接頭辞 mk_ の <style>。useOnceStyle）。
+ *     ⚠️ 見出しを「自社（KHG注文営業／建売営業）」と「エリア全体（統計・持家／分譲）」に分け、色と2段の見出しで、
+ *       自社の数なのかエリア全体の数なのかが分かるようにした（2026-12-07 の指示）。県全域の行は札を付けて強調する。
+ *     ⚠️ 見出しは固定（表の枠の中でスクロール）。動き（行の ＋ で詳細を開く）は変えていない。
  */
 
 type Props = {
@@ -18,103 +22,110 @@ type Props = {
   selectedKey: string | null;
 };
 
+const CSS = `
+.mk_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; max-height: calc(100vh - 260px); background: #fff; }
+.mk_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; color: #1f2937; }
+.mk_table th { position: sticky; z-index: 1; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 6px 8px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: center; }
+.mk_table thead tr:first-child th { top: 0; }
+.mk_table thead tr:nth-child(2) th { top: 29px; }
+.mk_table th.mk_grp { border-bottom: 2px solid; }
+.mk_table th.is_order { color: #1d4ed8; background: #eff6ff; border-bottom-color: #60a5fa; }
+.mk_table th.is_spec { color: #047857; background: #ecfdf5; border-bottom-color: #34d399; }
+.mk_table th.is_area { color: #475569; background: #f1f5f9; border-bottom-color: #94a3b8; }
+.mk_table td { border-bottom: 1px solid #f1f5f9; padding: 6px 8px; white-space: nowrap; }
+.mk_table td.is_order { background: #f5f9ff; }
+.mk_table td.is_spec { background: #f3fbf8; }
+.mk_table td.is_area { background: #f8fafc; color: #334155; }
+.mk_table td.is_share { font-weight: 700; }
+.mk_num { text-align: right; font-variant-numeric: tabular-nums; }
+.mk_table tbody tr.is_total td { font-weight: 700; border-bottom: 2px solid #cbd5e1; }
+.mk_table tbody tr.is_on td { box-shadow: inset 0 0 0 9999px rgba(245, 158, 11, 0.12); }
+.mk_tag { display: inline-block; font-size: 10px; font-weight: 700; border-radius: 999px; padding: 1px 7px; margin-right: 6px; color: #92400e; background: #fef3c7; }
+.mk_open { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; margin-left: 8px; border: none; border-radius: 6px; color: #fff; background: #2563eb; font-size: 10px; cursor: pointer; vertical-align: middle; }
+.mk_open.is_on { background: #6b7280; }
+.mk_empty { text-align: center; margin: 40px 0; font-size: 13px; color: #6b7280; }
+`;
+
 const numberFormat = new Intl.NumberFormat('ja-JP');
 
 const formatShare = (share: number | null): string =>
   share === null ? '-' : `${(Math.ceil(share * 1000) / 10).toFixed(1)}%`;
 
-const CategoryCells: React.FC<{ summary: CategorySummary; tone: 'primary' | 'success' }> = ({
-  summary,
-  tone,
-}) => (
+/** 自社の4列（反響・来場・契約・着工）とエリア全体の着工・シェア */
+const CategoryCells: React.FC<{ summary: CategorySummary; tone: 'order' | 'spec' }> = ({ summary, tone }) => (
   <>
-    <td className={`table-${tone} text-end`}>{numberFormat.format(summary.register)}</td>
-    <td className={`table-${tone} text-end`}>{numberFormat.format(summary.visit)}</td>
-    <td className={`table-${tone} text-end`}>{numberFormat.format(summary.contract)}</td>
-    <td className={`table-${tone} text-end`}>{numberFormat.format(summary.construction)}</td>
-    <td className={`table-light text-${tone} text-end`}>
-      {numberFormat.format(summary.areaConstruction)}
-    </td>
-    <td className={`table-${tone} text-end`}>{formatShare(summary.share)}</td>
+    <td className={`mk_num is_${tone}`}>{numberFormat.format(summary.register)}</td>
+    <td className={`mk_num is_${tone}`}>{numberFormat.format(summary.visit)}</td>
+    <td className={`mk_num is_${tone}`}>{numberFormat.format(summary.contract)}</td>
+    <td className={`mk_num is_${tone}`}>{numberFormat.format(summary.construction)}</td>
+    <td className="mk_num is_area">{numberFormat.format(summary.areaConstruction)}</td>
+    <td className={`mk_num is_${tone} is_share`}>{formatShare(summary.share)}</td>
   </>
 );
 
 const MarketTable: React.FC<Props> = ({ rows, onSelect, selectedKey }) => {
+  useOnceStyle('market-table', CSS);
   if (rows.length === 0) {
-    return (
-      <p className="text-center my-5" style={{ fontSize: '13px' }}>
-        条件に一致する商圏がありません。
-      </p>
-    );
+    return <p className="mk_empty">条件に一致する商圏がありません。</p>;
   }
 
   return (
-    <div style={{ overflowX: 'auto' }}>
-      <Table
-        style={{ fontSize: '12px', textAlign: 'center' }}
-        bordered
-        striped
-        className="list_table resale"
-      >
+    <div className="mk_wrap">
+      <table className="mk_table">
         <thead>
-          <tr className="align-middle">
-            <td rowSpan={2}>No</td>
-            <td rowSpan={2}>都道府県</td>
-            <td rowSpan={2}>市町村</td>
-            <td colSpan={4} className="table-primary">KHG注文営業</td>
-            <td colSpan={2} className="text-primary table-light">エリア</td>
-            <td colSpan={4} className="table-success">KHG建売営業</td>
-            <td colSpan={2} className="text-success table-light">エリア</td>
-            <td rowSpan={2}>人口計</td>
-            <td rowSpan={2}>世帯数</td>
+          <tr>
+            <th rowSpan={2}>No</th>
+            <th rowSpan={2}>都道府県</th>
+            <th rowSpan={2}>市町村</th>
+            <th colSpan={4} className="mk_grp is_order">自社・KHG注文営業</th>
+            <th className="mk_grp is_area">エリア全体（統計）</th>
+            <th className="mk_grp is_order">注文のシェア</th>
+            <th colSpan={4} className="mk_grp is_spec">自社・KHG建売営業</th>
+            <th className="mk_grp is_area">エリア全体（統計）</th>
+            <th className="mk_grp is_spec">建売のシェア</th>
+            <th colSpan={2} className="mk_grp is_area">エリア全体（統計）</th>
           </tr>
           <tr>
-            <td className="table-primary">反響</td>
-            <td className="table-primary">来場</td>
-            <td className="table-primary">契約</td>
-            <td className="table-primary">着工棟数</td>
-            <td className="table-light text-primary">着工棟数</td>
-            <td className="table-primary">KHGシェア</td>
-            <td className="table-success">反響</td>
-            <td className="table-success">来場</td>
-            <td className="table-success">契約</td>
-            <td className="table-success">着工棟数</td>
-            <td className="table-light text-success">着工棟数</td>
-            <td className="table-success">KHGシェア</td>
+            <th className="is_order">反響</th>
+            <th className="is_order">来場</th>
+            <th className="is_order">契約</th>
+            <th className="is_order">着工棟数</th>
+            <th className="is_area">着工棟数（持家）</th>
+            <th className="is_order" title="自社の着工 ÷ エリア全体の着工（持家）">KHGシェア</th>
+            <th className="is_spec">反響</th>
+            <th className="is_spec">来場</th>
+            <th className="is_spec">契約</th>
+            <th className="is_spec">着工棟数</th>
+            <th className="is_area">着工棟数（分譲）</th>
+            <th className="is_spec" title="自社の着工 ÷ エリア全体の着工（分譲）">KHGシェア</th>
+            <th className="is_area">人口計</th>
+            <th className="is_area">世帯数</th>
           </tr>
         </thead>
         <tbody>
-          {rows.map((row, index) => (
-            <tr key={row.key} className={row.key === selectedKey ? 'table-warning' : undefined}>
-              <td>{index + 1}</td>
-              <td>{row.pref}</td>
-              <td style={{ textAlign: 'left' }}>
-                {row.label}
-                <i
-                  className={`fa-solid ${
-                    row.key === selectedKey
-                      ? 'fa-minus ms-2 medium_expand bg-secondary'
-                      : 'fa-plus ms-2 medium_expand bg-primary'
-                  } text-white p-1 rounded`}
-                  role="button"
-                  tabIndex={0}
-                  aria-label={`${row.label}の詳細を開く`}
-                  onClick={() => onSelect(row)}
-                  onKeyDown={(e) => {
-                    if (e.key === 'Enter' || e.key === ' ') onSelect(row);
-                  }}
-                />
-              </td>
-              <CategoryCells summary={row.order} tone="primary" />
-              <CategoryCells summary={row.spec} tone="success" />
-              <td className="text-end">{numberFormat.format(row.population)}</td>
-              <td className="text-end">
-                {row.households === null ? '-' : numberFormat.format(row.households)}
-              </td>
-            </tr>
-          ))}
+          {rows.map((row, index) => {
+            const on = row.key === selectedKey;
+            return (
+              <tr key={row.key} className={`${row.isTotal ? 'is_total' : ''} ${on ? 'is_on' : ''}`}>
+                <td className="mk_num">{index + 1}</td>
+                <td>{row.pref}</td>
+                <td>
+                  {row.isTotal && <span className="mk_tag">県全域</span>}
+                  {row.label}
+                  <button type="button" className={`mk_open ${on ? 'is_on' : ''}`} aria-label={`${row.label}の詳細を開く`}
+                    onClick={() => onSelect(row)}>
+                    <i className={`fa-solid ${on ? 'fa-minus' : 'fa-plus'}`} aria-hidden="true" />
+                  </button>
+                </td>
+                <CategoryCells summary={row.order} tone="order" />
+                <CategoryCells summary={row.spec} tone="spec" />
+                <td className="mk_num is_area">{numberFormat.format(row.population)}</td>
+                <td className="mk_num is_area">{row.households === null ? '-' : numberFormat.format(row.households)}</td>
+              </tr>
+            );
+          })}
         </tbody>
-      </Table>
+      </table>
     </div>
   );
 };
diff --git a/frontend/src/components/market/types.ts b/frontend/src/components/market/types.ts
index 31359f4ee..fdecf9d38 100644
--- a/frontend/src/components/market/types.ts
+++ b/frontend/src/components/market/types.ts
@@ -5,23 +5,15 @@
  * 受け取った直後に api.ts で数値へ寄せるため、ここでの型は変換後の形とする。
  */
 
-/** 一覧の1行を成す集計単位 */
-export type AreaScope = 'pref' | 'area';
+// ⚠️ v2.2.356 5歳階級・世帯の家族類型は shared/market/marketData.ts へ移した（チームサマリーの市況情報と同じものを使う）
+import { AGE_BANDS, ageBandLabel, HOUSEHOLD_TYPES } from '../../shared/market/marketData';
+import type { AgeBand, HouseholdType } from '../../shared/market/marketData';
 
-/** 5歳階級の人口列。表示順に並べる。 */
-export const AGE_BANDS = [
-  'age_0_4', 'age_5_9', 'age_10_14', 'age_15_19', 'age_20_24',
-  'age_25_29', 'age_30_34', 'age_35_39', 'age_40_44', 'age_45_49',
-  'age_50_54', 'age_55_59', 'age_60_64', 'age_65_69', 'age_70_74',
-  'age_75_79', 'age_80_84', 'age_85_89', 'age_90_94', 'age_95_99',
-  'age_100_',
-] as const;
+export { AGE_BANDS, ageBandLabel, HOUSEHOLD_TYPES };
+export type { AgeBand, HouseholdType };
 
-export type AgeBand = (typeof AGE_BANDS)[number];
-
-/** 「0~4」のような表示用ラベル */
-export const ageBandLabel = (band: AgeBand): string =>
-  band === 'age_100_' ? '100~' : band.replace('age_', '').replace('_', '~');
+/** 一覧の1行を成す集計単位 */
+export type AreaScope = 'pref' | 'area';
 
 export type Gender = '計' | '男' | '女';
 
@@ -58,16 +50,6 @@ export type Households = {
   live_together: number;
 };
 
-/** 世帯数内訳の家族類型。円グラフの系列と対応する。 */
-export const HOUSEHOLD_TYPES = [
-  'one_person_under30', 'one_person_30_64', 'one_person_over65',
-  'wife_husband', 'wife_husband_over65',
-  'wife_husband_child_under3', 'wife_husband_child_3_5', 'wife_husband_child_6_9',
-  'wife_husband_child_10_17', 'wife_husband_child_18_24', 'wife_husband_child_over25',
-] as const;
-
-export type HouseholdType = (typeof HOUSEHOLD_TYPES)[number];
-
 /** 世帯数の内訳。Households と同じく経年比較の対象外。 */
 export type HouseholdsBreakdown = {
   pref: string;
diff --git a/frontend/src/components/market/useMarketDetail.ts b/frontend/src/components/market/useMarketDetail.ts
index cce023397..7cb2e0a5f 100644
--- a/frontend/src/components/market/useMarketDetail.ts
+++ b/frontend/src/components/market/useMarketDetail.ts
@@ -8,64 +8,15 @@
 import { useMemo } from 'react';
 import {
   AGE_BANDS,
-  ageBandLabel,
+  HOUSEHOLD_TYPES,
   type Gender,
   type MarketData,
   type MarketFilter,
   type MarketRow,
 } from './types';
-
-/** 住宅の建て方。「賃貸」は長屋建と共同住宅の合算。 */
-const HOUSE_KINDS = [
-  { label: '総数', types: ['総数'] },
-  { label: '一戸建', types: ['一戸建'] },
-  { label: '賃貸', types: ['長屋建', '共同住宅'] },
-] as const;
-
-/**
- * 家族類型を3つにまとめる。
- *
- * 元データは11区分あるが、11系列のグラフは色で見分けられない。
- * 「単身 / 夫婦のみ / 夫婦＋子」の3つに畳んでグラフにし、
- * 11区分の内訳は表で見せる。
- */
-const HOUSEHOLD_GROUPS = [
-  {
-    key: 'single' as const,
-    label: '単身',
-    members: ['one_person_under30', 'one_person_30_64', 'one_person_over65'] as const,
-  },
-  {
-    key: 'couple' as const,
-    label: '夫婦のみ',
-    members: ['wife_husband', 'wife_husband_over65'] as const,
-  },
-  {
-    key: 'withChild' as const,
-    label: '夫婦＋子',
-    members: [
-      'wife_husband_child_under3', 'wife_husband_child_3_5', 'wife_husband_child_6_9',
-      'wife_husband_child_10_17', 'wife_husband_child_18_24', 'wife_husband_child_over25',
-    ] as const,
-  },
-] as const;
-
-/** 表で見せる11区分のラベル */
-export const HOUSEHOLD_DETAIL_LABELS = {
-  one_person_under30: '30歳未満 単身',
-  one_person_30_64: '30〜64歳 単身',
-  one_person_over65: '65歳以上 単身',
-  wife_husband: '夫婦のみ',
-  wife_husband_over65: '夫婦のみ（65歳以上）',
-  wife_husband_child_under3: '夫婦＋子（0〜2歳）',
-  wife_husband_child_3_5: '夫婦＋子（3〜5歳）',
-  wife_husband_child_6_9: '夫婦＋子（6〜9歳）',
-  wife_husband_child_10_17: '夫婦＋子（10〜17歳）',
-  wife_husband_child_18_24: '夫婦＋子（18〜24歳）',
-  wife_husband_child_over25: '夫婦＋子（25歳以上）',
-} as const;
-
-export type HouseholdDetailKey = keyof typeof HOUSEHOLD_DETAIL_LABELS;
+// ⚠️ v2.2.356 建て方・家族類型のまとめ方・ピラミッドの形は shared/market/marketData.ts（チームサマリーの市況情報と同じ）
+import { HOUSE_KINDS, toHouseholds, toPyramid } from '../../shared/market/marketData';
+import type { HouseholdDetailRow, HouseholdGroupRow, HouseholdType, PyramidRow } from '../../shared/market/marketData';
 
 export type MarketDetail = {
   /** 反響〜契約の推移。注文と建売で別系列 */
@@ -79,11 +30,11 @@ export type MarketDetail = {
   /** KHGシェアの推移。分母が0の期間は null にして線を切る */
   shareTrend: { period: string; order: number | null; spec: number | null }[];
   /** 人口ピラミッド。男は負値にして左へ伸ばす */
-  pyramid: { age: string; male: number; female: number; total: number }[];
+  pyramid: PyramidRow[];
   /** 世帯構成（3グループ × 建て方） */
-  householdGroups: { kind: string; single: number; couple: number; withChild: number }[];
+  householdGroups: HouseholdGroupRow[];
   /** 世帯構成の内訳表（11区分 × 建て方） */
-  householdDetail: { key: HouseholdDetailKey; label: string; values: Record<string, number> }[];
+  householdDetail: HouseholdDetailRow[];
 };
 
 export const useMarketDetail = (
@@ -222,16 +173,12 @@ export const useMarketDetail = (
 
     const male = findPopulation('男');
     const female = findPopulation('女');
-    const total = findPopulation('計');
 
-    // 上が高齢になるよう逆順にする（人口ピラミッドの慣習）
-    const pyramid = [...AGE_BANDS].reverse().map((band) => ({
-      age: ageBandLabel(band),
-      // 男を負値にして中央から左へ伸ばす。表示時に絶対値へ戻す。
-      male: -(male?.[band] ?? 0),
-      female: female?.[band] ?? 0,
-      total: total?.[band] ?? 0,
-    }));
+    // 上が高齢・男は負値（toPyramid。チームサマリーの市況情報と同じ形）
+    const pyramid = toPyramid(
+      AGE_BANDS.map((band) => male?.[band] ?? 0),
+      AGE_BANDS.map((band) => female?.[band] ?? 0)
+    );
 
     // ---- 世帯構成 ----
     // 県全域行（area='-'）があるのでそれをそのまま使う。
@@ -251,32 +198,15 @@ export const useMarketDetail = (
         return types.includes(record.type);
       });
 
-    const householdGroups = HOUSE_KINDS.map((kind) => {
-      const records = breakdownFor(kind.types);
-      const sum = (members: readonly string[]) =>
-        records.reduce(
-          (acc, record) =>
-            acc + members.reduce((inner, key) => inner + ((record as unknown as Record<string, number>)[key] ?? 0), 0),
-          0
-        );
-      return {
-        kind: kind.label,
-        single: sum(HOUSEHOLD_GROUPS[0].members),
-        couple: sum(HOUSEHOLD_GROUPS[1].members),
-        withChild: sum(HOUSEHOLD_GROUPS[2].members),
-      };
-    });
-
-    const householdDetail = (Object.keys(HOUSEHOLD_DETAIL_LABELS) as HouseholdDetailKey[]).map((key) => {
-      const values: Record<string, number> = {};
-      for (const kind of HOUSE_KINDS) {
-        values[kind.label] = breakdownFor(kind.types).reduce(
-          (acc, record) => acc + ((record as unknown as Record<string, number>)[key] ?? 0),
-          0
-        );
-      }
-      return { key, label: HOUSEHOLD_DETAIL_LABELS[key], values };
-    });
+    // 住宅の種類ごとに家族類型を足し上げてから、3グループと11区分にする（toHouseholds）
+    const byType: Record<string, Partial<Record<HouseholdType, number>>> = {};
+    for (const type of HOUSE_KINDS.flatMap((kind) => kind.types)) {
+      const records = breakdownFor([type]);
+      byType[type] = Object.fromEntries(
+        HOUSEHOLD_TYPES.map((key) => [key, records.reduce((acc, record) => acc + (record[key] ?? 0), 0)])
+      );
+    }
+    const { groups: householdGroups, detail: householdDetail } = toHouseholds(byType);
 
     return {
       funnelTrend: [...funnelByPeriod.values()],
@@ -287,6 +217,3 @@ export const useMarketDetail = (
       householdDetail,
     };
   }, [data, filter.periodType, filter.section, filter.shop, row]);
-
-export const HOUSE_KIND_LABELS = HOUSE_KINDS.map((k) => k.label);
-export { HOUSEHOLD_GROUPS };
diff --git a/frontend/src/components/teamSummary/TeamSummary.tsx b/frontend/src/components/teamSummary/TeamSummary.tsx
index 241af4e11..cad921300 100644
--- a/frontend/src/components/teamSummary/TeamSummary.tsx
+++ b/frontend/src/components/teamSummary/TeamSummary.tsx
@@ -26,6 +26,8 @@ import { useInView } from '../../shared/hooks/useInView';
 import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
 import MetaAdsTable from '../../shared/meta/MetaAdsTable';
 import type { MetaAdRow, MetaStatus } from '../../shared/meta/MetaAdsTable';
+import MarketInfo from './MarketInfo';
+import type { MarketInfoData } from './MarketInfo';
 
 /**
  * チームサマリー（v2.2.332。注文・建売。メニュー「チームサマリー」・/teamSummary）。
@@ -45,6 +47,8 @@ import type { MetaAdRow, MetaStatus } from '../../shared/meta/MetaAdsTable';
  *   ⚠️ 見えるまで読まない（useInView）。総反響・来場・契約のボタン（MapPhaseToggle）を押すと GET を送り直す。フェーズは URL の mapPhase（既定の来場は出さない）。
  * ⚠️ v2.2.355 反響MAP の下に Meta 広告（shared/meta/MetaAdsTable.tsx。アクセス解析の詳細と同じ表）。② の team_summary_meta を useGatewayGet で読む。
  *   課・店舗・期間は上の条件のまま（期間の初期値も上と同じ）。見えるまで読まない（useInView）。
+ * ⚠️ v2.2.356 反響MAP の下に市況情報（MarketInfo.tsx。② の team_summary_market）。商圏（表 trade_area）の市町村ごとのエリア全体と自社の数。
+ *   課・店舗・期間は上の条件のまま。見えるまで読まない（useInView）。
  * ─────────────────────────────────────────────
  */
 
@@ -61,6 +65,7 @@ const SECTIONS = [
     { id: 'ts_campaign', label: 'キャンペーンごと' },
     { id: 'ts_staff', label: '担当者ごと' },
     { id: 'ts_map', label: '反響MAP' },
+    { id: 'ts_market', label: '市況情報' },
     { id: 'ts_meta', label: 'Meta 広告' },
     { id: 'ts_persona', label: '顧客ペルソナ' },
 ] as const;
@@ -149,6 +154,11 @@ const TeamSummary: React.FC = () => {
     const metaSeen = useInView(metaBoxRef, { root: scrollRef, active: aboveLoaded });
     const meta = useGatewayGet<MetaData>('team_summary_meta', base, { enabled: metaSeen });
 
+    // ⚠️ v2.2.356 市況情報も見えるまで読まない。期間・課・店舗は上の条件のまま
+    const marketBoxRef = useRef<HTMLDivElement>(null);
+    const marketSeen = useInView(marketBoxRef, { root: scrollRef, active: aboveLoaded });
+    const market = useGatewayGet<MarketInfoData>('team_summary_market', base, { enabled: marketSeen });
+
     const [active, setActive] = useState<string>(SECTIONS[0].id);
     const onScroll = useCallback(() => {
         const box = scrollRef.current;
@@ -273,6 +283,15 @@ const TeamSummary: React.FC = () => {
                                 toolbar={<MapPhaseToggle value={mapPhase} onChange={setMapPhase} labels={MAP_LABELS} />} />
                         </div>
 
+                        <div className="ts_card" id="ts_market" ref={marketBoxRef}>
+                            <div className="ts_card_head">
+                                <span className="ts_card_title">市況情報</span>
+                                <span className="ts_badge">{periodText}</span>
+                                <span className="ts_note">選んだ課・店舗の商圏の市町村ごとに、エリア全体（統計の人口・世帯数・着工）と自社（選んだ店舗のお客様の総反響・来場・契約〈上の表と同じ数え方〉と着工）を並べます。市町村はお客様の住所で分けます。見る範囲や表の行を押すと、その市町村だけを見られます</span>
+                            </div>
+                            <MarketInfo data={market.data} loading={market.loading || !marketSeen} error={market.error} shopLabel={scope} />
+                        </div>
+
                         <div className="ts_card" id="ts_meta" ref={metaBoxRef}>
                             <div className="ts_card_head">
                                 <span className="ts_card_title">Meta 広告</span>
diff --git a/frontend/src/shared/README.md b/frontend/src/shared/README.md
index cfd952ffe..33b81d5cd 100644
--- a/frontend/src/shared/README.md
+++ b/frontend/src/shared/README.md
@@ -11,10 +11,10 @@
 | ファイル | 何をするか | 使っている画面 |
 |---|---|---|
 | `hooks/useNearBottom.ts` | スクロールが下の端に近づいたら続きを読む（表の枠／画面全体） | 媒介獲得台帳・SatBaseサマリー・仕入案件一覧・業者マスタ・イベント広告費・ISカレンダー・売り反響・買い反響 |
-| `hooks/useGatewayGet.ts` | ② の GET を1本送って結果を持つ（条件が変わったら読み直す・古い応答で上書きしない）。`fallback` を渡すと、② に届かないときに今までの POST などで読む（`via` でどちらか分かる）（v2.2.336〜） | ISカレンダー・4半期サマリー・マーケティング用・反響MAP・チームサマリーの反響MAP・チームサマリーの Meta 広告 |
+| `hooks/useGatewayGet.ts` | ② の GET を1本送って結果を持つ（条件が変わったら読み直す・古い応答で上書きしない）。`fallback` を渡すと、② に届かないときに今までの POST などで読む（`via` でどちらか分かる）（v2.2.336〜） | ISカレンダー・4半期サマリー・マーケティング用・反響MAP・チームサマリーの反響MAP・チームサマリーの Meta 広告・チームサマリーの市況情報 |
 | `hooks/useDebounce.ts` | 入力欄の値を、打ち終わって少し待ってから確定させる（`inputValue` は欄に、`debouncedValue` は絞り込み・通信に使う）。1文字ごとに読みに行かない。v2.2.346 で database/useDebounce.ts から移した（あちらは渡し直しているだけ） | 顧客DB（注文・建売・中古・仲介業者・物件）・SatBaseデータベース・仕入案件一覧・業者マスタ |
-| `hooks/useInView.ts` | 要素が画面に見えたら true（一度見えたら true のまま）。スクロールの枠の中なら `root` にその枠を渡す。`active` が false のあいだは見張らない（上の部品の読み込み中など）。見えるまで読み込まないときに使う（v2.2.352〜） | チームサマリーの反響MAP・Meta 広告 |
-| `hooks/useSortable.ts` | 見出しを押して表を並べ替える（同じ列でもう一度押すと逆・空は最後・先頭の合計の行を固定できる）。v2.2.344 で teamSummary/teamSummaryRules.ts から移した（あちらは渡し直しているだけ） | チームサマリー・マーケティング用・Meta 広告の表（meta/MetaAdsTable.tsx）・アクセス記録（画面ごと・担当者ごと） |
+| `hooks/useInView.ts` | 要素が画面に見えたら true（一度見えたら true のまま）。スクロールの枠の中なら `root` にその枠を渡す。`active` が false のあいだは見張らない（上の部品の読み込み中など）。見えるまで読み込まないときに使う（v2.2.352〜） | チームサマリーの反響MAP・Meta 広告・市況情報 |
+| `hooks/useSortable.ts` | 見出しを押して表を並べ替える（同じ列でもう一度押すと逆・空は最後・先頭の合計の行を固定できる）。v2.2.344 で teamSummary/teamSummaryRules.ts から移した（あちらは渡し直しているだけ） | チームサマリー・マーケティング用・Meta 広告の表（meta/MetaAdsTable.tsx）・アクセス記録（画面ごと・担当者ごと）・チームサマリーの市況情報 |
 
 ## chart
 
@@ -43,6 +43,18 @@
 | `map/leadMapApi.ts` | `useLeadMapPoints`（map_points を読む。`basis=actual` で実績日起算）・型・フェーズの色とアイコン・予備（POST map を1回読んで ② と同じ判定をする `filterMapRows`） | 反響MAP・チームサマリー |
 | `map/leadMapStyle.ts` | 上の部品の CSS（接頭辞 `lm_`。`useOnceStyle` で1回だけ入れる） | ― |
 
+## market
+
+市況（e-Stat の人口・世帯・着工）のグラフと定数（v2.2.356〜。components/market から移した）。
+
+| ファイル | 何をするか | 使っている画面 |
+|---|---|---|
+| `market/chartTheme.ts` | chart.js の共通の色・軸・凡例の設定（v2.2.356 で components/market から移した） | マーケット情報・チームサマリーの市況情報 |
+| `market/marketData.ts` | 5歳階級（`AGE_BANDS`・`ageBandLabel`）・世帯の家族類型（`HOUSEHOLD_TYPES`・グループと内訳の名前）・住宅の種類（`HOUSE_KINDS`）と、人口ピラミッド・世帯の内訳の行を作る `toPyramid`・`toHouseholds` | マーケット情報・チームサマリーの市況情報 |
+| `market/ChartBlock.tsx` | 見出しつきのグラフの枠 | マーケット情報・チームサマリーの市況情報 |
+| `market/PopulationPyramid.tsx` | 人口ピラミッド（男女・5歳階級）。`height` を変えられる | マーケット情報・チームサマリーの市況情報 |
+| `market/HouseholdBreakdown.tsx` | 世帯の家族類型のグラフと11行の表（接頭辞 `hb_`） | マーケット情報・チームサマリーの市況情報 |
+
 ## meta
 
 Meta 広告（自社）の成果（v2.2.355〜）。
@@ -80,8 +92,8 @@ Meta 広告（自社）の成果（v2.2.355〜）。
 
 | ファイル | 何をするか | 使っている画面 |
 |---|---|---|
-| `ui/DataLoading.tsx` | 「データ取得中」の表示（文字・表の行・枠） | 全社報告用フォーマット・ISカレンダー・4半期サマリー・マーケティング用・Meta 広告の表・アクセス記録 |
-| `ui/SortableTh.tsx` | 押すと並べ替える表の見出し（th）。並べ替えていない列は薄い ⇅、並べ替えている列は青の ▲▼。Enter・スペースでも押せる。見た目は呼ぶ側の th のクラスのまま（v2.2.355〜） | Meta 広告の表・アクセス記録 |
+| `ui/DataLoading.tsx` | 「データ取得中」の表示（文字・表の行・枠） | 全社報告用フォーマット・ISカレンダー・4半期サマリー・マーケティング用・Meta 広告の表・アクセス記録・マーケット情報・チームサマリーの市況情報 |
+| `ui/SortableTh.tsx` | 押すと並べ替える表の見出し（th）。並べ替えていない列は薄い ⇅、並べ替えている列は青の ▲▼。Enter・スペースでも押せる。見た目は呼ぶ側の th のクラスのまま（v2.2.355〜） | Meta 広告の表・アクセス記録・チームサマリーの市況情報 |
 | `ui/ControlCard.tsx` | 画面の上のタイトルと操作カード（顧客DB と同じ見た目。中は `<div className="m-1"><select className="target">`・`rk_btn`）。⚠️ 右端は Active users の小窓に隠れるので、件数などはタイトルの右（`extra`）に出す（v2.2.336〜）。v2.2.342〜 `title` は省略できる（メニューにある画面は共通のラベルが名前を出すので付けない） | ISカレンダー・4半期サマリー・インサイドセールス・マーケティング用・反響MAP |
 | `ui/PageLabel.tsx` | 画面の上の「見出し　メニュー名」と★（v2.2.342〜）。中身は menu/MenuPageLabel.tsx が menu_item から決める | 全画面（App.tsx） |
 | `ui/BookmarkStar.tsx` | ブックマークの★ボタン（登録済みは塗り・未登録は線。`tone` は light／dark） | 画面のラベル・左のメニュー |
@@ -90,5 +102,5 @@ Meta 広告（自社）の成果（v2.2.355〜）。
 | `ui/MonthRangeSelect.tsx` | 期間（開始月〜終了月）の2つの選択。新しい順・開始より前の終了は選べない。操作カード（rk_bar・dbk_bar）の中に置く（v2.2.343〜） | 全社報告用フォーマット・マーケティング用・反響MAP |
 | `ui/TagListInput.tsx` | 言葉を1つずつ「追加」してリストにする入力（候補つき・↑↓と Enter・札の「削除」）。`TagChips` は札を見せるだけ（v2.2.347〜）。`iconOf` で札の頭にアイコン（v2.2.348〜） | カレンダー（イベント内容・社内キャンペーン） |
 | `ui/contentIcons.ts` | イベント内容の言葉 → Font Awesome のアイコン（ギフト・抽選・お菓子・車…。当たらなければ星）。`contentIconOf` を `iconOf` に渡す（v2.2.348〜） | カレンダー（イベント内容・社内キャンペーン） |
-| `ui/SegmentToggle.tsx` | 2〜3択の切り替えボタン（選んでいるのは rk_btn、ほかは rk_btn_ghost。aria-pressed）。操作カードの中に置く（v2.2.344〜） | マーケティング用（相対評価／絶対評価） |
+| `ui/SegmentToggle.tsx` | 2〜3択の切り替えボタン（選んでいるのは rk_btn、ほかは rk_btn_ghost。aria-pressed）。操作カードの中に置く（v2.2.344〜） | マーケティング用（相対評価／絶対評価）・チームサマリーの市況情報 |
 | `ui/useOnceStyle.ts` | コンポーネントの CSS を `<head>` に1回だけ入れる（同じ部品を何個も出すとき用） | 上の4つ |
diff --git a/frontend/src/components/market/chartTheme.ts b/frontend/src/shared/market/chartTheme.ts
similarity index 94%
rename from frontend/src/components/market/chartTheme.ts
rename to frontend/src/shared/market/chartTheme.ts
index d491981db..dbb769ed8 100644
--- a/frontend/src/components/market/chartTheme.ts
+++ b/frontend/src/shared/market/chartTheme.ts
@@ -1,5 +1,6 @@
 /**
  * 市況分析のグラフ共通設定。
+ * ⚠️ v2.2.356 components/market/ から shared/market/ へ移した（チームサマリーの市況情報でも使う）。
  *
  * 色は「系列の識別」に使う categorical パレットから、固定の順番で割り当てる。
  * 実データの多寡で色を入れ替えないこと。絞り込みで系列が減ったときに
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index 4bc113ea6..5343e911f 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.355';
+export const newVersion = '2.2.356';
```
