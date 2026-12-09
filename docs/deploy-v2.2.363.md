デプロイ手順 v2.2.363　土地情報DB（段階1：表・取り込み・アットホームの拡張機能）

⚠️ v2.2.362 のあと（v2.2.363 のブランチは v2.2.362 から切ってある。v2.2.362 は 2026-12-09 時点で main に未マージ）。
指示書は `DRAFT_ESTATE.md`（3大ポータルの土地情報を、閲覧中に拡張機能で取り込む）。全4段階のうちの段階1。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行。**新しい表4つ**（estate_athome・estate_listing・estate_listing_history・estate_import_log）。テーブル定義書4表 | ① DB `backend/scripts/sql/2026-12-09_update_log_2.2.363.sql` |
| 2 | 新しい request `estate_import`（POST・ログインしていれば誰でも）。`features/estateDb/` | ② VPS（Express） |
| 3 | `estate_import` を ① の転送の許可リスト2つに足す | ① PHP `backend/src/core/express_proxy.php` |
| 4 | **新しい Chrome 拡張機能** `estate-collector/`（アットホームの一覧を読む・token の受け取り・送信・送り直し・バッジ・ポップアップ） | 各 PC の Chrome（パッケージ化されていない拡張機能） |
| 5 | 版の表示 2.2.363（画面の中身は変わらない） | ① 画面 `frontend` |

- 画面（土地情報DB の一覧・地図）は段階3で作る。業務ガイドの記事（拡張機能の入れ方など）も段階3で書く。
- 既存の `extensions/meta_scraper/suumo_scraper.ts`・表 `suumo_property` には触れていない。

## 順序
```
1. GitHub で v2.2.363 を production へマージ（PR。v2.2.362 のあと）
2. ① SQL：2026-12-09_update_log_2.2.363.sql   ← 1回だけ（表を作る → 定義書）
3. ② VPS：取り込み直して作り直す
4. ① PHP：core/express_proxy.php を上げる           ← ② のあと（② が estate_import を知ってから転送を始める）
5. ① 画面：ビルドして上げる
6. 拡張機能：dist を zip にして配る（試す人の PC から）
```

### 手順2　【① SQL】
```bash
mysql < 2026-12-09_update_log_2.2.363.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW TABLES LIKE 'estate\_%';
```
`estate_athome`・`estate_import_log`・`estate_info`（以前からある売地の在庫の表）・`estate_listing`・`estate_listing_history` の5つが出ればよい。

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
git log -1 --oneline
dcp build express-api
dcp up -d express-api
dcp ps express-api
```
- 新しいライブラリ・環境変数は無い。

### 手順4　【① PHP】
`backend/src/core/express_proxy.php` を上げる（db.php は変わらない。取り込みは POST だけなので GET_ALLOWED_REQUESTS には入れていない）。

確かめ（トークン無しで送って 401 なら ② まで届いている。404 なら許可リストの漏れ）：
```bash
curl -s -X POST https://khg-marketing.info/dashboard/api/gateway/ -H 'Content-Type: application/json' -d '{"request":"estate_import"}'
```
`{"status":"error","message":"認証が必要です。"}` ならよい。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

### 手順6　【拡張機能】
```bash
cd estate-collector
npm install
npm run zip
```
`estate-collector-0.1.0.zip`（中身は `dist/`）ができる。入れ方（各 PC）：
1. zip をフォルダに展開する（場所は消さないところに。消すと拡張機能が動かなくなる）
2. Chrome で `chrome://extensions` を開き、右上の「デベロッパー モード」を入れる
3. 「パッケージ化されていない拡張機能を読み込む」で展開したフォルダを選ぶ
4. Dashboard（`https://khg-marketing.info/dashboard/`）を開いてログインする（拡張機能が token を受け取る）
5. 拡張機能のアイコンを押し、「● Dashboard にログイン済み」・送り先「本番」になっているのを確かめる
- 新しい版を配るときは、展開したフォルダの中身を入れ替えて `chrome://extensions` の「更新（↻）」を押す。

## 終わったら（動作確認）
1. 拡張機能を入れた Chrome で、アットホームの鹿児島市の土地の一覧（`https://www.athome.co.jp/tochi/kagoshima/kagoshima-city/list/`）を開く。数秒後にアイコンのバッジが 30 になる。
2. 【① SQL】
   ```sql
   SELECT site, COUNT(*), MIN(first_seen_at), MAX(last_seen_at) FROM estate_listing GROUP BY site;
   SELECT staff_id, site, item_count, new_count, updated_count, ext_version, parser_version, created_at FROM estate_import_log ORDER BY id DESC LIMIT 5;
   SELECT property_type, price_min, land_m2_min, coverage_ratio, floor_area_ratio, pref, city, town FROM estate_listing ORDER BY id DESC LIMIT 5;
   ```
   1ページ目で30件、取り込みの記録の new_count が 30 ならよい。同じページを再読み込みしても estate_listing の件数は増えない（記録は new_count 0 で1行増える）。
3. ⚠️ アットホームで「認証にご協力ください。」の画面が出たら、画面のパズル認証を済ませる（拡張機能のアイコンが「!」になり、ポップアップに案内が出る）。拡張機能はこれを回避しない。

## 確かめたこと（ローカル）
- **アットホームの実物**：鹿児島市の一覧の1ページ目（2,493件・30件）を1回開いて HTML を保存（`bk/estate/athome_p1.html`。コミットしない）。カードは指示書のとおり `div.card-box`（分譲業者 nyuko 8件・仲介 ryutsu 22件）。埋め込み JSON `serverApp-state` の `first-view-ITEMS.bukkenData.bukkenList` も30件あり、会社名（分譲業者 `inquiry`・仲介 `syogo`）・新着の印・区画数・引渡しを補った。
  - 仲介のカードは閉じた表示の見出しに価格が混ざるので、開いた表示（`.card-box-open`）の見出しを読む。DOM の会社名のリンクは「会社名（最寄り駅…）」なので（）の前だけ。
- **読み取り**：保存した HTML で 30件すべて、物件番号・価格・所在地・面積・会社名がそろった。
- **正規化**（`bk/estate/unit_normalize.ts`）：価格（`1億2,000万円`・幅・`価格未定`）、面積（m²・坪だけ・幅）、建ぺい率／容積率（`50%/80%`・`60％・200％`・`-/-`）、住所（都道府県が無いアットホーム・鹿児島市郡元町・政令市の区・郡・日置市東市来町）の24件すべて期待どおり。
- **① を通した取り込み**（`bk/estate/api363.cjs`。一時スタッフで）：1回目 new 30 → 2回目 same 30（行は増えない）→ 1件の価格を `1,700万円` に書き換えると updated 1・priceDown true・履歴に price_down 1行（1820.0→1700.0）→ もう一度送っても変化なし → 元に戻すと price_up 1行。items が JSON でない・site が違う・201件は 400。形の合わない物件1件は飛ばして数を返す。日時は日本時間。
- **拡張機能を入れた Chromium**（`bk/estate/e2e363.cjs`）：ローカルの Dashboard（3100）にログイン → token が拡張機能に写る → 一覧を開くと ① を通って 30件が新着で入る・バッジ 30 → 再読み込みで行は増えない → token が無いときは貯めてバッジ 1・ポップアップに「未送信 1 ページ分」→ ログインし直して「送り直す」で送られる。
  - ⚠️ テストで一覧を5回ほど自動のブラウザで開いたところ、アットホームの「認証にご協力ください。」（ボット判定）が出た。回避はせず、以降の通しのテストは**最初に保存した実物の HTML を同じ URL で返し、アットホームへの通信は止めて**行った。認証の画面は「読み取りの故障」と分けて案内するようにした（`blockedReason`）。
- **禁止のコードが無いこと**（再読と grep）：`fetch` は background の `ENDPOINTS`（① の入口）だけ。ページの移動・`location` の書き換え・iframe・XHR・自動の再読み込み・アラームは無い。タイマーは「Dashboard の token の確認（自社のページの localStorage）」と「DOM が落ち着くまでの待ち」だけ。タブを開くのはポップアップの「Dashboard を開く」を人が押したときだけ。
- 型チェック（② `npm run typecheck`・拡張機能 `npm run typecheck`）、PHP の文法（`php -l`）。update_log・表・定義書はローカルに投入済み（no 471）。定義書の原稿と実物の列は `--check` で一致。

## 決めたこと・判断したこと（2026-12-09）
- 拡張機能は**リポジトリ直下の `estate-collector/`**（利用者の提案）。独立した npm のプロジェクト（esbuild・TypeScript）。`dist/` をそのまま読み込める。
- **権限で絞らない**（拡張機能を入れてログインしていれば誰でも。利用者の決定）。見た社員は staff.id で記録する。
- Dashboard の本番の URL は `https://khg-marketing.info/dashboard/*`（token を写す content script の matches）。配り方は当面「パッケージ化されていない拡張機能」を zip で配る（利用者の決定）。
- **数値への直し（価格・面積・率・住所）は ② だけで行う**。拡張機能はサイトの表記をそのまま送る（指示書の共通の項目の priceMin などは ② が作る）。直し方を変えても拡張機能を配り直さなくて済むため。
- 送り直しは「次に送れたとき」と「ポップアップの送り直す」だけ（タイマーでの自動の送り直しはしない）。貯めるのは100ページ分まで。
- 表の接頭辞は指示書のとおり `estate_`。⚠️ 以前からある `estate_info`（売地の在庫。表題「土地情報」）と名前が近い。段階3の画面名は「土地情報DB」と区別がつくように決める。
- 段階1で作った表は層A のアットホームと層B・履歴・取り込みの記録。SUUMO・HOME'S の表は段階2、巡回リスト・住所→経緯度の控えは段階3・4。

## 次の版でやること（段階2）
- SUUMO・HOME'S の読み取りと層A の表（着手時に実物の一覧を**1ページずつ**開いて確かめる。⚠️ 同じページを短い間に何度も開かない＝今回のボット判定の教訓。保存した HTML で試す）
- ページへの目印（新着・値下げ・取得済み。`estate_import` の応答の items を使う。background は応答を content script に返すところまで作ってある）
- 読み取りエラーの報告（② へ）と取り込みの状況の画面（Master）
- 本番で拡張機能を試した結果（アットホームの2ページ目以降で埋め込み JSON が入っているか）を見る

## 学ぶべき知識（この版の作業から）
### Docker
1. `docker exec -i コンテナ sh -c 'mariadb ... local_db'` に SQL を標準入力で流すと、パスワードはコンテナの中の環境変数のまま使え、画面に出ない（テストの一時スタッフの作成と後片付け）。
2. ② のコンテナは tsx の watch で動いているので、`features/` を直すと作り直さずに新しい request が効く（今回の `estate_import`）。ライブラリを足したときだけ `--build -V` が要る。
3. コンテナの時計は UTC（`docker exec dashboard-express-api-1 date` で 01:25 UTC）。② は `Date.now() + 9時間` で日本時間の文字列を作って DATETIME に入れている。

### Linux
1. `curl -s -X POST URL -H 'Content-Type: application/json' -d '{...}'` で、トークン無しの 401 を見て「② まで届いたか」を確かめられる（404 なら許可リストの漏れ）。
2. `tar -a -c -f x.zip -C dist .` は拡張子で形式を選ぶ（`-a`）。Windows の tar（bsdtar）でも zip が作れるので、拡張機能の配布の zip に使った。
3. `grep -rnE "fetch\(|XMLHttpRequest|iframe|..." src` のように、やってはいけないことを正規表現で並べて grep すると、再読の確認を機械的に繰り返せる。

### Express
1. `register({ request, auth: 'staff', handler })` の `auth: 'staff'` で、② が Token ヘッダーから staff を引いて `ctx.staff` に入れる。誰が送ったか（staff.id）を記録するのに使った。
2. 本文の `items` を JSON の文字列で受けて ② で `JSON.parse` するのは、① の PHP が本文を一度デコードしてエンコードし直すとき、空の `{}` が `[]` になるため（`siteFields` が空の物件で形が変わる）。
3. zod の `z.preprocess` で「文字列にして切り詰める」を1か所にまとめ、長すぎる表記で1ページ分を捨てないようにした。`.catch({})` は形が違うときに既定値へ落とす。

### SQL
1. `INSERT ... ON DUPLICATE KEY UPDATE col = VALUES(col)` は UNIQUE キー（物件番号）でぶつかったら更新になる。`first_seen_at` を UPDATE の側に書かないことで、最初の日時を残す。
2. `SELECT ... FOR UPDATE` をトランザクションの中で使うと、同じ物件を2人が同時に送っても、前と後の比べ（値下げの判定）が混ざらない。
3. DECIMAL は mysql2 から文字列（`'1820.0'`）で返る。JS の数値と `===` で比べると常に「違う」になるので、数値に直してから比べた（`same()`）。

### React（拡張機能・画面の側）
1. Chrome 拡張機能の content script はページの JS とは別の世界で動くが、DOM と localStorage は同じものを読める。Dashboard の `localStorage.token` を写すのに使った。
2. MV3 の service worker は止まったり起きたりするので、状態はメモリではなく `chrome.storage.local` に置く（貯めた送信・今日の件数）。メッセージの応答を非同期で返すときは、リスナーで `return true` する。
3. MutationObserver で「描き直しが落ち着いてから読む」には、変化のたびにタイマーを延ばす（debounce）が、写真のスライドのように止まらない描き直しに備えて「最初の変化から最大5秒」の上限を付けた。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 何か |
|---|---|---|
| backend-express/src/features/estateDb/ | **normalize.ts**（新規） | 価格・面積・率・住所・種別の正規化。関数 parsePrice・parseLandArea・parseTsuboPrice・parseRatios・prefFromPageUrl・splitAddress・classifyPropertyType・stripQuery |
| 〃 | **schema.ts**（新規） | 本文の形（zod）。itemSchema・importSchema・MAX_ITEMS |
| 〃 | **sites.ts**（新規） | 層A への書き込み（SiteAdapter。athome）。SITE_ADAPTERS・SITES |
| 〃 | **import.ts**（新規） | 取り込み。runEstateImport（upsertListing・insertHistory・toCommon・countOf） |
| backend-express/src/gateway/ | **registry.ts** | request `estate_import` の登録と import |
| backend/src/core/ | **express_proxy.php** | `estate_import` を expressProxyRequests()・expressProxyExclusive() に |
| backend/scripts/sql/ | **2026-12-09_update_log_2.2.363.sql**（新規） | update_log・表4つ・定義書 |
| backend/scripts/tabledef/tables/ | **estate_athome.md・estate_listing.md・estate_listing_history.md・estate_import_log.md**（新規） | 定義書の原稿 |
| estate-collector/（新規のディレクトリ） | package.json・tsconfig.json・build.mjs・.gitignore・static/manifest.json・static/popup.html・src/ 以下 | Chrome 拡張機能 |
| frontend/src/utils/ | **version.ts** | newVersion 2.2.363 |

## 変更したコード（レビュー用）

### backend-express/src/features/estateDb/normalize.ts（新規）
```ts
/**
 * v2.2.363 土地情報DB：サイトの表記を共通の値に直す（価格・面積・率・住所・種別）。
 *
 * 拡張機能はサイトの表記をそのまま送り、数値にするのは ② だけにする。
 * こうしておくと、直し方を変えるときに拡張機能を配り直さなくて済む。
 */

const TSUBO_M2 = 3.305785;

/** 全角の数字・記号を半角に、桁区切りを除く */
const toHalf = (s: string): string =>
  s.replace(/[０-９．，％～－]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/,/g, '');

const RANGE_SEP = /[~〜～]/;
const round = (n: number, digits: number): number => Math.round(n * 10 ** digits) / 10 ** digits;

export interface Range {
  min: number | null;
  max: number | null;
}
const EMPTY: Range = { min: null, max: null };
const rangeOf = (values: number[]): Range =>
  values.length === 0 ? EMPTY : { min: Math.min(...values), max: Math.max(...values) };

/**
 * 価格（万円）。`1,820万円`・`1億2,000万円`・`1億円`・`750万円～1,200万円`・`750～1,200万円`。
 * `価格未定` など数字の無いものは null。
 */
export const parsePrice = (text: string): Range => {
  const values: number[] = [];
  for (const piece of toHalf(text).split(RANGE_SEP)) {
    const start = piece.search(/\d/);
    if (start < 0) continue;
    const part = piece.slice(start);
    const m = part.match(/(?:(\d+(?:\.\d+)?)\s*億)?\s*(?:(\d+(?:\.\d+)?)\s*万?)?/);
    if (!m || (m[1] === undefined && m[2] === undefined)) continue;
    values.push(round(Number(m[1] ?? 0) * 10000 + Number(m[2] ?? 0), 1));
  }
  return rangeOf(values.filter((v) => v > 0));
};

/**
 * 土地面積（m²）。`214.8m² (64.97坪)`・`246.95m2（74.70坪）（登記）`・`100.5㎡～200.3㎡`。
 * m² が無く坪だけのときは坪を m² に直す。
 */
export const parseLandArea = (text: string): Range => {
  const s = toHalf(text);
  const m2 = [...s.matchAll(/(\d+(?:\.\d+)?)\s*(?:m²|m2|㎡|平米|m\b)/g)].map((m) => Number(m[1]));
  if (m2.length > 0) return rangeOf(m2.map((v) => round(v, 2)));
  const tsubo = [...s.matchAll(/(\d+(?:\.\d+)?)\s*坪/g)].map((m) => round(Number(m[1]) * TSUBO_M2, 2));
  return rangeOf(tsubo);
};

/** 坪単価（万円）。`4.40万円`・`坪単価 12.5万円／坪` */
export const parseTsuboPrice = (text: string): number | null => {
  const m = toHalf(text).match(/(\d+(?:\.\d+)?)\s*万/);
  return m ? round(Number(m[1]), 2) : null;
};

/** 文字列の中の数字をすべて（`60％・200％` → [60, 200]） */
const numbersIn = (text: string): number[] =>
  (toHalf(text).match(/\d+(?:\.\d+)?/g) ?? []).map(Number);

/**
 * 建ぺい率・容積率（%）。`60％・200％`・`50%/80%`・`-/-` を1つの欄で受けても、2つの欄に分けて受けてもよい。
 */
export const parseRatios = (coverageText: string, floorAreaText: string): { coverage: number | null; floor: number | null } => {
  if (floorAreaText.trim() === '') {
    const [coverage, floor] = numbersIn(coverageText);
    return { coverage: coverage ?? null, floor: floor ?? null };
  }
  return { coverage: numbersIn(coverageText)[0] ?? null, floor: numbersIn(floorAreaText)[0] ?? null };
};

/** 一覧の URL に出る都道府県のローマ字（アットホーム・SUUMO・HOME'S で共通） */
const PREF_ROMAN: Record<string, string> = {
  hokkaido: '北海道', aomori: '青森県', iwate: '岩手県', miyagi: '宮城県', akita: '秋田県', yamagata: '山形県', fukushima: '福島県',
  ibaraki: '茨城県', tochigi: '栃木県', gunma: '群馬県', saitama: '埼玉県', chiba: '千葉県', tokyo: '東京都', kanagawa: '神奈川県',
  niigata: '新潟県', toyama: '富山県', ishikawa: '石川県', fukui: '福井県', yamanashi: '山梨県', nagano: '長野県', gifu: '岐阜県',
  shizuoka: '静岡県', aichi: '愛知県', mie: '三重県', shiga: '滋賀県', kyoto: '京都府', osaka: '大阪府', hyogo: '兵庫県',
  nara: '奈良県', wakayama: '和歌山県', tottori: '鳥取県', shimane: '島根県', okayama: '岡山県', hiroshima: '広島県',
  yamaguchi: '山口県', tokushima: '徳島県', kagawa: '香川県', ehime: '愛媛県', kochi: '高知県', fukuoka: '福岡県', saga: '佐賀県',
  nagasaki: '長崎県', kumamoto: '熊本県', oita: '大分県', miyazaki: '宮崎県', kagoshima: '鹿児島県', okinawa: '沖縄県',
};

/** 一覧ページの URL のパスから都道府県を推す（`/tochi/kagoshima/...`）。分からなければ空 */
export const prefFromPageUrl = (pageUrl: string): string => {
  let path = '';
  try {
    path = new URL(pageUrl).pathname;
  } catch {
    return '';
  }
  for (const seg of path.split('/')) {
    const pref = PREF_ROMAN[seg.toLowerCase()];
    if (pref !== undefined) return pref;
  }
  return '';
};

export interface Address {
  pref: string;
  city: string;
  town: string;
}

/**
 * 住所を都道府県・市区町村・町名に分ける。都道府県が書かれていないとき（アットホームの一覧）は prefHint を使う。
 * 市区町村：`〇〇市`（政令市は `〇〇市〇〇区`）・`〇〇郡〇〇町`・`〇〇区`・`〇〇町`・`〇〇村`。
 * 町名：丁目・番地・かっこ書きの前まで（`城山一丁目` → `城山`）。
 */
export const splitAddress = (raw: string, prefHint: string): Address => {
  let s = raw.replace(/\s+/g, '');
  const pm = s.match(/^(東京都|北海道|京都府|大阪府|.{2,3}?県)/);
  const pref = pm ? pm[1] : prefHint;
  if (pm) s = s.slice(pref.length);
  // ⚠️ 郡は「市」より前にあるときだけ（鹿児島市郡元町の「郡」で切らない）。政令市の区は短い名前だけ（町名の中の「地区」で切らない）。
  //   四日市市・廿日市市は名前に「市」が入るので先に見る
  const cm =
    s.match(/^(四日市市|廿日市市)/) ??
    s.match(/^([^市]+?郡.+?[町村])/) ??
    s.match(/^(.+?市(?:[^\d０-９(（町村]{1,4}?区)?)/) ??
    s.match(/^(.+?[区町村])/);
  const city = cm ? cm[1] : '';
  const rest = s.slice(city.length);
  const town = rest
    .split(/[\d０-９(（\-－]/)[0]
    .replace(/[一二三四五六七八九十]+丁目.*$/, '')
    .replace(/丁目.*$/, '');
  return { pref, city, town };
};

export type PropertyType = 'land' | 'conditional' | 'subdivision' | 'other';

/** 共通の区分。サイトの表記（`建築条件付き土地`・`土地`・`分譲` など）から決める */
export const classifyPropertyType = (text: string): PropertyType => {
  if (/建築条件付/.test(text)) return 'conditional';
  if (/分譲/.test(text)) return 'subdivision';
  if (/土地|売地|宅地/.test(text)) return 'land';
  return 'other';
};

/** 計測用のパラメータ（? 以降）と # 以降を除く */
export const stripQuery = (url: string): string => url.split(/[?#]/)[0];
```

### backend-express/src/features/estateDb/schema.ts（新規）
```ts
/**
 * v2.2.363 土地情報DB：拡張機能から届く本文の形（zod）。
 *
 * ⚠️ ① を通ると本文の {} が [] になるため、物件の配列 items は JSON の文字列で受けて ② で parse する。
 * ⚠️ 長すぎる文字列は弾かずに切り詰める（サイトの表記が長くなっただけで1ページ分を捨てない）。
 */
import { z } from 'zod';
import { SITES } from './sites';

export const MAX_ITEMS = 200;

/** 文字列に揃えて前後の空白を除き、max 文字で切る。null・undefined は空 */
const text = (max: number) =>
  z.preprocess((v) => (v === null || v === undefined ? '' : String(v).trim().slice(0, max)), z.string());

export const itemSchema = z.object({
  siteListingId: z.string().trim().regex(/^[A-Za-z0-9_-]{1,32}$/, '物件番号の形が正しくありません'),
  url: text(500),
  title: text(255),
  propertyType: text(100),
  priceText: text(100),
  landAreaText: text(100),
  tsuboPriceText: text(50),
  coverageText: text(50),
  floorAreaText: text(50),
  addressRaw: text(255),
  access: text(500),
  useDistrict: text(100),
  buildingCondition: text(100),
  transactionType: text(100),
  rights: text(100),
  currentStatus: text(100),
  company: text(255),
  siteFields: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).catch({}),
  raw: z.record(z.string(), z.string()).catch({}),
});
export type EstateItem = z.infer<typeof itemSchema>;

export const importSchema = z.object({
  site: z.enum(SITES, { message: 'site が正しくありません' }),
  pageUrl: text(1000),
  extVersion: text(20),
  parserVersion: text(20),
  items: z.string({ message: 'items（JSON の文字列）がありません' }),
});
```

### backend-express/src/features/estateDb/sites.ts（新規）
```ts
/**
 * v2.2.363 土地情報DB：サイトごとの層A（ポータル別の表）への書き込み。
 *
 * サイトを増やすときは、表を1つ作り、ここに SiteAdapter を1つ足す（import.ts は直さない）。
 */
import type { Tx } from '../../db/pool';
import type { EstateItem } from './schema';
import { classifyPropertyType, type PropertyType } from './normalize';

export interface SiteAdapter {
  /** 層A（ポータル別の表）へ INSERT／UPDATE する。物件番号で1行 */
  upsertSiteRow(tx: Tx, item: EstateItem, staffId: number, now: string): Promise<void>;
  /** 共通の区分（サイトの表記だけでは決まらないときにサイトの項目で補う） */
  propertyType(item: EstateItem): PropertyType;
}

const field = (item: EstateItem, key: string, max: number): string => {
  const v = item.siteFields[key];
  return v === undefined || v === null ? '' : String(v).trim().slice(0, max);
};

/** アットホーム（表 estate_athome）。siteFields：cardKind・privateRoadArea・optimalUse・ratioText・newMark・houseCount・moveDate */
const athome: SiteAdapter = {
  async upsertSiteRow(tx, item, staffId, now) {
    await tx.execute(
      `INSERT INTO estate_athome
         (listing_no, url, card_kind, title, type_tag, price_text, land_area_text, private_road_area, optimal_use, ratio_text,
          address, access, tsubo_price_text, rights, company, new_mark, house_count, move_date, raw,
          first_seen_at, last_seen_at, last_seen_staff_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         url = VALUES(url), card_kind = VALUES(card_kind), title = VALUES(title), type_tag = VALUES(type_tag),
         price_text = VALUES(price_text), land_area_text = VALUES(land_area_text), private_road_area = VALUES(private_road_area),
         optimal_use = VALUES(optimal_use), ratio_text = VALUES(ratio_text), address = VALUES(address), access = VALUES(access),
         tsubo_price_text = VALUES(tsubo_price_text), rights = VALUES(rights), company = VALUES(company), new_mark = VALUES(new_mark),
         house_count = VALUES(house_count), move_date = VALUES(move_date), raw = VALUES(raw),
         last_seen_at = VALUES(last_seen_at), last_seen_staff_id = VALUES(last_seen_staff_id)`,
      [
        item.siteListingId, item.url, field(item, 'cardKind', 10), item.title, item.propertyType, item.priceText, item.landAreaText,
        field(item, 'privateRoadArea', 100), field(item, 'optimalUse', 100), field(item, 'ratioText', 50),
        item.addressRaw, item.access, item.tsuboPriceText, item.rights, item.company,
        item.siteFields.newMark === true ? 1 : 0, field(item, 'houseCount', 20), field(item, 'moveDate', 50),
        JSON.stringify(item.raw), now, now, staffId,
      ],
    );
  },
  // 分譲業者のカード（nyuko）で建築条件の無いものは「分譲」
  propertyType(item) {
    const type = classifyPropertyType(item.propertyType);
    return type !== 'conditional' && field(item, 'cardKind', 10) === 'nyuko' ? 'subdivision' : type;
  },
};

export const SITE_ADAPTERS = { athome } as const;
export type Site = keyof typeof SITE_ADAPTERS;
export const SITES = Object.keys(SITE_ADAPTERS) as [Site, ...Site[]];
```

### backend-express/src/features/estateDb/import.ts（新規）
```ts
/**
 * v2.2.363 土地情報DB：拡張機能が送る一覧ページ1枚分の物件を取り込む（request: estate_import）。
 *
 * 1回の送信を1つのトランザクションで：層A（ポータル別の表）→ 層B（estate_listing）→ 変化があれば履歴 → 取り込みの記録。
 * site＋物件番号で INSERT／UPDATE するので、同じページを何度送っても行は増えない（履歴も変化が無ければ増えない）。
 */
import type { RowDataPacket } from 'mysql2/promise';
import { withTransaction, type Tx } from '../../db/pool';
import type { AuthenticatedStaff } from '../../types/staff';
import {
  parseLandArea, parsePrice, parseRatios, parseTsuboPrice, prefFromPageUrl, splitAddress, stripQuery,
} from './normalize';
import { importSchema, itemSchema, MAX_ITEMS, type EstateItem } from './schema';
import { SITE_ADAPTERS, type Site } from './sites';

export interface EstateResult {
  httpStatus: number;
  body: unknown;
}
const fail = (httpStatus: number, message: string): EstateResult => ({ httpStatus, body: { status: 'error', message } });

const nowJst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');

/** 層B の1行のうち、取り込みで書く列（正規化した値） */
interface CommonRow {
  url: string;
  title: string;
  property_type_raw: string;
  property_type: string;
  price_text: string;
  price_min: number | null;
  price_max: number | null;
  land_area_text: string;
  land_m2_min: number | null;
  land_m2_max: number | null;
  tsubo_price: number | null;
  coverage_ratio: number | null;
  floor_area_ratio: number | null;
  address_raw: string;
  pref: string;
  city: string;
  town: string;
  access: string;
  use_district: string;
  building_condition: string;
  transaction_type: string;
  rights: string;
  current_status: string;
  company: string;
}
const COMMON_COLUMNS = [
  'url', 'title', 'property_type_raw', 'property_type', 'price_text', 'price_min', 'price_max', 'land_area_text', 'land_m2_min',
  'land_m2_max', 'tsubo_price', 'coverage_ratio', 'floor_area_ratio', 'address_raw', 'pref', 'city', 'town', 'access',
  'use_district', 'building_condition', 'transaction_type', 'rights', 'current_status', 'company',
] as const satisfies ReadonlyArray<keyof CommonRow>;

/**
 * 変化として履歴に残す列（URL・正規化で作った列は見ない。元の表記が変われば一緒に変わる）。
 * ⚠️ 価格（price_min）は値下げ・値上げとして別の行にする。
 */
const TRACKED = [
  'title', 'property_type_raw', 'price_text', 'land_area_text', 'tsubo_price', 'coverage_ratio', 'floor_area_ratio', 'address_raw',
  'access', 'use_district', 'building_condition', 'transaction_type', 'rights', 'current_status', 'company',
] as const satisfies ReadonlyArray<keyof CommonRow>;

const toCommon = (site: Site, item: EstateItem, prefHint: string): CommonRow => {
  const price = parsePrice(item.priceText);
  const land = parseLandArea(item.landAreaText);
  const ratios = parseRatios(item.coverageText, item.floorAreaText);
  const address = splitAddress(item.addressRaw, prefHint);
  return {
    url: item.url,
    title: item.title,
    property_type_raw: item.propertyType,
    property_type: SITE_ADAPTERS[site].propertyType(item),
    price_text: item.priceText,
    price_min: price.min,
    price_max: price.max,
    land_area_text: item.landAreaText,
    land_m2_min: land.min,
    land_m2_max: land.max,
    tsubo_price: parseTsuboPrice(item.tsuboPriceText),
    coverage_ratio: ratios.coverage,
    floor_area_ratio: ratios.floor,
    address_raw: item.addressRaw,
    pref: address.pref,
    city: address.city,
    town: address.town,
    access: item.access,
    use_district: item.useDistrict,
    building_condition: item.buildingCondition,
    transaction_type: item.transactionType,
    rights: item.rights,
    current_status: item.currentStatus,
    company: item.company,
  };
};

interface ExistingRow extends RowDataPacket {
  id: number;
  status: string;
  [column: string]: unknown;
}

/** DECIMAL は文字列で返るので、数値の列は数値にしてから比べる（1820.0 と 1820 を同じにする） */
const same = (a: unknown, b: unknown): boolean => {
  if (a === null || a === undefined || b === null || b === undefined) return (a ?? null) === (b ?? null);
  if (typeof b === 'number' || typeof a === 'number') return Number(a) === Number(b);
  return String(a) === String(b);
};
const numOrNull = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

export type ItemOutcome = 'new' | 'updated' | 'same';
export interface ItemResult {
  id: string;
  result: ItemOutcome;
  priceDown: boolean;
}

const countOf = (results: ItemResult[], outcome: ItemOutcome): number => results.filter((r) => r.result === outcome).length;

const insertHistory = async (
  tx: Tx, listingId: number, changeType: string, priceBefore: number | null, priceAfter: number | null,
  before: Record<string, unknown> | null, after: Record<string, unknown> | null, staffId: number, now: string,
): Promise<void> => {
  await tx.execute(
    `INSERT INTO estate_listing_history
       (listing_id, change_type, price_before, price_after, before_json, after_json, staff_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [listingId, changeType, priceBefore, priceAfter, before && JSON.stringify(before), after && JSON.stringify(after), staffId, now],
  );
};

/** 層B に1件書き、変化を履歴に残す */
const upsertListing = async (
  tx: Tx, site: Site, siteListingId: string, row: CommonRow, staffId: number, now: string,
): Promise<ItemResult> => {
  const [existing] = await tx.query<ExistingRow>(
    `SELECT id, status, ${TRACKED.join(', ')}, price_min FROM estate_listing WHERE site = ? AND site_listing_id = ? FOR UPDATE`,
    [site, siteListingId],
  );
  const values = COMMON_COLUMNS.map((c) => row[c]);

  if (existing === undefined) {
    const result = await tx.execute(
      `INSERT INTO estate_listing (site, site_listing_id, ${COMMON_COLUMNS.join(', ')}, status, first_seen_at, last_seen_at, last_seen_staff_id, updated_at)
       VALUES (?, ?, ${COMMON_COLUMNS.map(() => '?').join(', ')}, 'active', ?, ?, ?, ?)`,
      [site, siteListingId, ...values, now, now, staffId, now],
    );
    await insertHistory(tx, result.insertId, 'new', null, row.price_min, null, null, staffId, now);
    return { id: siteListingId, result: 'new', priceDown: false };
  }

  const beforePrice = numOrNull(existing.price_min);
  const priceMoved = beforePrice !== null && row.price_min !== null && beforePrice !== row.price_min;
  const changed = TRACKED.filter((c) => !same(existing[c], row[c]) && !(priceMoved && c === 'price_text'));
  const relisted = existing.status !== 'active';

  if (relisted) await insertHistory(tx, existing.id, 'relisted', null, row.price_min, { status: existing.status }, { status: 'active' }, staffId, now);
  if (priceMoved) {
    await insertHistory(
      tx, existing.id, row.price_min! < beforePrice ? 'price_down' : 'price_up', beforePrice, row.price_min,
      { price_text: existing.price_text }, { price_text: row.price_text }, staffId, now,
    );
  }
  if (changed.length > 0) {
    await insertHistory(
      tx, existing.id, 'changed', null, null,
      Object.fromEntries(changed.map((c) => [c, existing[c]])), Object.fromEntries(changed.map((c) => [c, row[c]])), staffId, now,
    );
  }

  const isUpdated = relisted || priceMoved || changed.length > 0;
  await tx.execute(
    `UPDATE estate_listing SET ${COMMON_COLUMNS.map((c) => `${c} = ?`).join(', ')},
       status = 'active', last_seen_at = ?, last_seen_staff_id = ?${isUpdated ? ', updated_at = ?' : ''}
     WHERE id = ?`,
    [...values, now, staffId, ...(isUpdated ? [now] : []), existing.id],
  );
  return {
    id: siteListingId,
    result: isUpdated ? 'updated' : 'same',
    priceDown: priceMoved && row.price_min! < beforePrice,
  };
};

export const runEstateImport = async (staff: AuthenticatedStaff, body: unknown): Promise<EstateResult> => {
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? '入力が正しくありません。');
  const { site, pageUrl, extVersion, parserVersion } = parsed.data;

  let rawItems: unknown;
  try {
    rawItems = JSON.parse(parsed.data.items);
  } catch {
    return fail(400, 'items が JSON の文字列ではありません。');
  }
  if (!Array.isArray(rawItems)) return fail(400, 'items は配列にしてください。');
  if (rawItems.length > MAX_ITEMS) return fail(400, `1回に送れるのは ${MAX_ITEMS} 件までです。`);

  // 形の合わない物件は飛ばす（数だけ返す）。同じ物件番号が2回あれば後のものを使う
  const items = new Map<string, EstateItem>();
  let skipped = 0;
  for (const raw of rawItems) {
    const item = itemSchema.safeParse(raw);
    if (item.success) items.set(item.data.siteListingId, item.data);
    else skipped += 1;
  }

  const prefHint = prefFromPageUrl(pageUrl);
  const now = nowJst();
  const adapter = SITE_ADAPTERS[site];
  const results = await withTransaction(async (tx) => {
    const out: ItemResult[] = [];
    for (const raw of items.values()) {
      const item = { ...raw, url: stripQuery(raw.url) };
      await adapter.upsertSiteRow(tx, item, staff.id, now);
      out.push(await upsertListing(tx, site, item.siteListingId, toCommon(site, item, prefHint), staff.id, now));
    }
    await tx.execute(
      `INSERT INTO estate_import_log
         (staff_id, site, page_url, item_count, new_count, updated_count, ext_version, parser_version, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [staff.id, site, pageUrl, out.length, countOf(out, 'new'), countOf(out, 'updated'), extVersion, parserVersion, now],
    );
    return out;
  });

  return {
    httpStatus: 200,
    body: {
      status: 'success',
      site,
      counts: { received: rawItems.length, skipped, new: countOf(results, 'new'), updated: countOf(results, 'updated'), same: countOf(results, 'same') },
      items: results,
    },
  };
};
```

### estate-collector/package.json（新規）
```json
{
  "name": "estate-collector",
  "version": "0.1.0",
  "private": true,
  "description": "土地情報DB：社員が開いたポータルの土地の一覧ページを読み、Dashboard へ送る Chrome 拡張機能（Manifest V3）",
  "scripts": {
    "build": "node build.mjs",
    "typecheck": "tsc --noEmit -p tsconfig.json",
    "zip": "node build.mjs --zip"
  },
  "devDependencies": {
    "@types/chrome": "^0.1.0",
    "esbuild": "^0.28.0",
    "typescript": "^5.9.0"
  }
}
```

### estate-collector/tsconfig.json（新規）
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "types": ["chrome"],
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "isolatedModules": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

### estate-collector/build.mjs（新規）
```js
// 拡張機能のビルド。dist/ をそのまま「パッケージ化されていない拡張機能」として読み込める。
//   node build.mjs        … dist/ を作る
//   node build.mjs --zip  … dist/ を作り、配る用の estate-collector-<版>.zip も作る
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');

await build({
  entryPoints: {
    background: 'src/background.ts',
    listing: 'src/content/listing.ts',
    dashboardToken: 'src/content/dashboardToken.ts',
    popup: 'src/popup/popup.ts',
  },
  bundle: true,
  format: 'iife',
  target: 'chrome120',
  outdir: 'dist',
  logLevel: 'info',
});
copyFileSync('static/manifest.json', 'dist/manifest.json');
copyFileSync('static/popup.html', 'dist/popup.html');

if (process.argv.includes('--zip')) {
  const { version } = JSON.parse(readFileSync('static/manifest.json', 'utf8'));
  const zip = `estate-collector-${version}.zip`;
  rmSync(zip, { force: true });
  execFileSync('tar', ['-a', '-c', '-f', zip, '-C', 'dist', '.']);
  console.log(`${zip} を作りました`);
}
```

### estate-collector/static/manifest.json（新規）
```json
{
  "manifest_version": 3,
  "name": "土地情報DB 取り込み",
  "version": "0.1.0",
  "description": "社員が開いたポータルの土地の一覧ページに表示されている物件を、社内の Dashboard（土地情報DB）へ送ります。自動では動きません。",
  "permissions": ["storage"],
  "host_permissions": [
    "https://www.athome.co.jp/*",
    "https://khg-marketing.info/dashboard/*",
    "http://localhost:8080/*",
    "http://localhost:3000/*",
    "http://localhost:3100/*"
  ],
  "background": { "service_worker": "background.js" },
  "action": { "default_title": "土地情報DB 取り込み", "default_popup": "popup.html" },
  "content_scripts": [
    {
      "matches": ["https://www.athome.co.jp/tochi/*/list/*"],
      "js": ["listing.js"],
      "run_at": "document_idle"
    },
    {
      "matches": ["https://khg-marketing.info/dashboard/*", "http://localhost:3000/*", "http://localhost:3100/*"],
      "js": ["dashboardToken.js"],
      "run_at": "document_idle"
    }
  ]
}
```

### estate-collector/static/popup.html（新規）
```html
<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<title>土地情報DB 取り込み</title>
<style>
  body { width: 320px; margin: 0; font: 13px/1.5 "Hiragino Sans", "Meiryo", sans-serif; color: #333; }
  header { padding: 10px 14px; background: #1a5fb4; color: #fff; font-weight: bold; }
  header small { font-weight: normal; opacity: .8; margin-left: 6px; }
  section { padding: 8px 14px; border-bottom: 1px solid #eee; }
  h2 { font-size: 11px; color: #888; margin: 0 0 4px; font-weight: normal; }
  .ok { color: #2e7d32; }
  .ng { color: #c62828; }
  .warn { color: #ef6c00; }
  ul { margin: 0; padding: 0; list-style: none; }
  li { display: flex; justify-content: space-between; }
  button, select { font: inherit; padding: 3px 8px; border: 1px solid #ccc; border-radius: 6px; background: #fff; cursor: pointer; }
  button:disabled { opacity: .5; cursor: default; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .note { font-size: 11px; color: #777; background: #f6f8fa; }
  .url { font-size: 11px; color: #777; word-break: break-all; }
</style>
</head>
<body>
  <header>土地情報DB 取り込み<small id="version"></small></header>
  <section>
    <div class="row"><h2>送り先</h2><select id="env"></select></div>
    <div id="login"></div>
  </section>
  <section>
    <h2>今日送った件数</h2>
    <ul id="stats"></ul>
  </section>
  <section id="queueBox">
    <div class="row"><span id="queue"></span><button id="flush">送り直す</button></div>
  </section>
  <section>
    <h2>最後のエラー</h2>
    <div id="error"></div>
  </section>
  <section>
    <h2>読み取りの状態（最後に開いた一覧ページ）</h2>
    <div id="health"></div>
  </section>
  <section class="note">自動では動きません。社員がポータルの一覧ページを開いたときに、そのページに表示されている物件だけを送ります。</section>
  <script src="popup.js"></script>
</body>
</html>
```

### estate-collector/src/shared/types.ts（新規）
```ts
/**
 * 読み取りの共通の形（② の features/estateDb/schema.ts の itemSchema と同じ項目）。
 * 数値にするのは ② だけ。拡張機能はサイトの表記をそのまま送る。
 */
export type Site = 'athome';

export interface ListingItem {
  /** サイトの物件番号（必須。重複判定のキー） */
  siteListingId: string;
  /** 詳細ページの URL（? 以降は除く） */
  url: string;
  title: string;
  /** 種別（サイトの表記のまま） */
  propertyType: string;
  priceText: string;
  landAreaText: string;
  tsuboPriceText: string;
  /** 建ぺい率。`50%/80%` のように容積率と1つの欄なら floorAreaText は空にする */
  coverageText: string;
  floorAreaText: string;
  addressRaw: string;
  access: string;
  useDistrict: string;
  buildingCondition: string;
  transactionType: string;
  rights: string;
  currentStatus: string;
  company: string;
  /** そのサイトだけの項目（層A のポータル別の表の列） */
  siteFields: Record<string, string | number | boolean | null>;
  /** その物件で読めた見出しと値の組すべて */
  raw: Record<string, string>;
}

export interface ParseResult {
  /** 一覧のカードの数（読めなかったものを含む） */
  cardCount: number;
  items: ListingItem[];
  /** 一覧ではなくサイトの認証（ロボットでないことの確認）などの画面のとき、その案内。読み取りが壊れたのとは分けて出す */
  blockedReason?: string;
}

export interface SiteParser {
  site: Site;
  /** 読み取りの版。読み方を変えたら上げる（取り込みの記録に残る） */
  parserVersion: string;
  parse(doc: Document): ParseResult;
}

/** 物件ごとの取り込みの結果（② の応答） */
export interface ItemResult {
  id: string;
  result: 'new' | 'updated' | 'same';
  priceDown: boolean;
}

/** content script → background のメッセージ */
export type Message =
  | { type: 'import'; site: Site; pageUrl: string; parserVersion: string; items: ListingItem[] }
  | { type: 'health'; ok: boolean; site: Site; pageUrl: string; count: number; reason: string }
  | { type: 'token'; env: Env; token: string | null };

export type Env = 'production' | 'local';

export const emptyItem = (siteListingId: string): ListingItem => ({
  siteListingId, url: '', title: '', propertyType: '', priceText: '', landAreaText: '', tsuboPriceText: '', coverageText: '',
  floorAreaText: '', addressRaw: '', access: '', useDistrict: '', buildingCondition: '', transactionType: '', rights: '',
  currentStatus: '', company: '', siteFields: {}, raw: {},
});
```

### estate-collector/src/shared/config.ts（新規）
```ts
import type { Env } from './types';

/**
 * 送り先は ① の入口だけ（① が ② へ中継する）。⚠️ ここ以外へ fetch しない。
 */
export const ENDPOINTS: Record<Env, string> = {
  production: 'https://khg-marketing.info/dashboard/api/gateway/',
  local: 'http://localhost:8080/',
};

export const ENV_LABEL: Record<Env, string> = { production: '本番', local: 'ローカル' };

/** Dashboard のページの origin から、どちらの環境の token かを決める */
export const envOfDashboard = (origin: string): Env | null => {
  if (origin === 'https://khg-marketing.info') return 'production';
  if (/^http:\/\/localhost:\d+$/.test(origin)) return 'local';
  return null;
};

/** 送れなかった送信を貯めておく上限（古いものから捨てる） */
export const MAX_QUEUE = 100;
```

### estate-collector/src/shared/store.ts（新規）
```ts
/**
 * chrome.storage.local に置く拡張機能の状態。background とポップアップで読む。
 * ⚠️ token はここに置くだけで、ログ・画面には出さない（ポップアップは「ある／ない」だけ見る）。
 */
import type { Env, ListingItem, Site } from './types';

/** 1回の送信（一覧ページ1枚分）。送れなかったら queue に貯める */
export interface Payload {
  env: Env;
  site: Site;
  pageUrl: string;
  extVersion: string;
  parserVersion: string;
  items: ListingItem[];
}

export interface Store {
  env: Env;
  tokens: Partial<Record<Env, string>>;
  queue: Payload[];
  /** 今日（日本時間）送れた件数。日付が変わったら0から */
  stats: { date: string; perSite: Partial<Record<Site, number>> };
  lastError: { at: string; message: string } | null;
  /** 最後に読んだ一覧ページの読み取りの状態 */
  health: { at: string; ok: boolean; site: Site; pageUrl: string; count: number; reason: string } | null;
  lastSentAt: string | null;
}

const DEFAULTS: Store = {
  env: 'production',
  tokens: {},
  queue: [],
  stats: { date: '', perSite: {} },
  lastError: null,
  health: null,
  lastSentAt: null,
};

export const loadStore = async (): Promise<Store> => {
  // 既定値を渡すと、保存されていない項目は既定値で返る
  return (await chrome.storage.local.get(DEFAULTS)) as Store;
};

export const saveStore = (patch: Partial<Store>): Promise<void> => chrome.storage.local.set(patch);

/** 日本時間の日付と日時（YYYY-MM-DD・YYYY-MM-DD HH:MM:SS） */
const jst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
export const todayJst = (): string => jst().slice(0, 10);
export const nowJst = jst;
```

### estate-collector/src/shared/health.ts（新規）
```ts
import type { ParseResult } from './types';

/** 必須の項目（物件番号・価格・所在地）がそろわない物件がこの割合以上なら「読み取りが壊れた」とみなす */
const BROKEN_RATIO = 0.5;

/** 一覧ページなのに0件、または必須の項目が半分以上取れないときに理由を返す。問題なければ空 */
export const checkHealth = ({ cardCount, items, blockedReason }: ParseResult): string => {
  if (blockedReason) return blockedReason;
  if (cardCount === 0 || items.length === 0) return '物件を1件も読めませんでした';
  const missing = items.filter((i) => !i.siteListingId || !i.priceText || !i.addressRaw).length + (cardCount - items.length);
  if (missing / cardCount >= BROKEN_RATIO) return `必須の項目（物件番号・価格・所在地）が ${cardCount} 件中 ${missing} 件で取れませんでした`;
  return '';
};
```

### estate-collector/src/parsers/athome.ts（新規）
```ts
/**
 * アットホームの土地の一覧（https://www.athome.co.jp/tochi/<県>/<市>/list/）を読む。
 * ⚠️ サイトの画面が変わったら、直すのはこのファイルだけ。読み方を変えたら PARSER_VERSION を上げる。
 *
 * 物件カード：div.card-box（親の要素名が …-bukken-card-nyuko-…＝分譲業者、…-ryutsu-…＝仲介）
 * 予備：script#serverApp-state（JSON）の first-view-ITEMS.bukkenData.bukkenList[]（1ページ目の SSR の分）。
 *   DOM に無い項目（新着の印・区画数・引渡し）と会社名をここから補う。物件番号が DOM のカードと合うものだけ使う。
 */
import { emptyItem, type ListingItem, type ParseResult, type SiteParser } from '../shared/types';

const PARSER_VERSION = 'athome-1';
const ORIGIN = 'https://www.athome.co.jp';

const text = (el: Element | null | undefined): string => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

interface EmbeddedBukken {
  bukkenNo?: string;
  inquiry?: string;
  syogo?: string;
  newMarkFlag?: boolean;
  isOption?: { isNewMark?: boolean };
  houseCount?: string;
  moveDate?: string;
}

/** 埋め込み JSON の物件を物件番号で引けるようにする。無い・壊れているときは空 */
const readEmbedded = (doc: Document): Map<string, EmbeddedBukken> => {
  const map = new Map<string, EmbeddedBukken>();
  const script = doc.querySelector('script#serverApp-state');
  if (!script?.textContent) return map;
  try {
    const state = JSON.parse(script.textContent) as Record<string, { bukkenData?: { bukkenList?: EmbeddedBukken[] } }>;
    for (const b of state['first-view-ITEMS']?.bukkenData?.bukkenList ?? []) {
      if (b.bukkenNo) map.set(String(b.bukkenNo), b);
    }
  } catch {
    // 埋め込み JSON は予備。読めなくても DOM の分は送る
  }
  return map;
};

const cardKindOf = (card: Element): string => {
  for (let el = card.parentElement; el; el = el.parentElement) {
    const tag = el.tagName.toLowerCase();
    if (tag.includes('bukken-card-nyuko')) return 'nyuko';
    if (tag.includes('bukken-card-ryutsu')) return 'ryutsu';
  }
  return '';
};

const listingIdOf = (card: Element): string => {
  const value = (card.querySelector('input.item') as HTMLInputElement | null)?.value?.trim();
  if (value) return value;
  const href = card.querySelector('a[href*="/tochi/"]')?.getAttribute('href') ?? '';
  return href.match(/\/tochi\/(\d+)\//)?.[1] ?? '';
};

/** 会社名のリンクの文言。仲介は「会社名（最寄り駅 徒歩…）」なので（）より前だけ */
const companyFromDom = (card: Element): string =>
  text(card.querySelector('.estate-text-area__title-wrap a[href*="/ahks/"]')).replace(/[（(][^（(]*$/, '').trim();

const parseCard = (card: Element, embedded: Map<string, EmbeddedBukken>): ListingItem | null => {
  const id = listingIdOf(card);
  if (!id) return null;
  const item = emptyItem(id);
  const raw: Record<string, string> = {};

  // 開いた表示（.card-box-open）の見出しを優先する。閉じた表示の見出しには価格が混ざる
  const head = card.querySelector('.card-box-open .title-wrap') ?? card.querySelector('.title-wrap');
  item.url = `${ORIGIN}/tochi/${id}/`;
  item.title = text(head?.querySelector('.title-wrap__title-text'));
  item.propertyType = [...(head?.querySelectorAll('.square-icon') ?? [])].map(text).filter(Boolean).join(' ');
  item.priceText = text(card.querySelector('.property-price'));
  raw['物件名'] = item.title;
  raw['種別'] = item.propertyType;
  raw['価格'] = item.priceText;

  for (const block of card.querySelectorAll('.property-detail-table__block')) {
    const label = text(block.querySelector('strong'));
    if (!label) continue;
    const whole = text(block);
    raw[label] = whole.slice(whole.indexOf(label) + label.length).trim();
  }
  item.landAreaText = raw['土地面積'] ?? '';
  item.coverageText = raw['建ぺい率/容積率'] ?? '';
  item.addressRaw = raw['所在地'] ?? '';
  item.access = raw['交通'] ?? '';
  item.tsuboPriceText = raw['坪単価'] ?? '';
  item.rights = raw['権利'] ?? '';

  const emb = embedded.get(id);
  item.company = (emb?.inquiry ?? emb?.syogo ?? '').replace(/\s+/g, ' ').trim() || companyFromDom(card);
  raw['会社名'] = item.company;

  item.siteFields = {
    cardKind: cardKindOf(card),
    privateRoadArea: raw['私道負担面積'] ?? '',
    optimalUse: raw['最適用途'] ?? '',
    ratioText: item.coverageText,
    newMark: emb ? Boolean(emb.newMarkFlag ?? emb.isOption?.isNewMark) : null,
    houseCount: emb?.houseCount ?? '',
    moveDate: emb?.moveDate ?? '',
  };
  item.raw = raw;
  return item;
};

export const athomeParser: SiteParser = {
  site: 'athome',
  parserVersion: PARSER_VERSION,
  parse(doc: Document): ParseResult {
    if (doc.title.includes('認証にご協力ください')) {
      return { cardCount: 0, items: [], blockedReason: 'アットホームの認証の画面です。画面の案内に従って認証を済ませてください' };
    }
    const cards = [...doc.querySelectorAll('div.card-box')];
    const embedded = readEmbedded(doc);
    const items = cards.map((card) => parseCard(card, embedded)).filter((i): i is ListingItem => i !== null);
    return { cardCount: cards.length, items };
  },
};
```

### estate-collector/src/parsers/index.ts（新規）
```ts
import type { SiteParser } from '../shared/types';
import { athomeParser } from './athome';

/** ホスト名から読み取りを選ぶ（サイトを足すときはここに1行） */
const PARSERS: Record<string, SiteParser> = {
  'www.athome.co.jp': athomeParser,
};

export const parserFor = (hostname: string): SiteParser | null => PARSERS[hostname] ?? null;
```

### estate-collector/src/content/listing.ts（新規）
```ts
/**
 * ポータルの一覧ページでだけ動く（manifest の matches で絞る）。表示中のページの DOM を読み、background へ渡す。
 *
 * ⚠️ 絶対に守ること：ページを移動しない・裏で読みに行かない（fetch／XHR／iframe）・自動で再読み込みしない。
 *   ここでするのは「人が開いたページを読む」ことだけ。送るのは background（自社の API だけ）。
 */
import { parserFor } from '../parsers';
import { checkHealth } from '../shared/health';
import type { Message } from '../shared/types';

/** DOM が描き直されてから読むまで待つ時間。写真のスライドなどで描き直しが止まらなくても MAX_WAIT_MS で読む */
const SETTLE_MS = 1500;
const MAX_WAIT_MS = 5000;

const parser = parserFor(location.hostname);

if (parser) {
  let pageUrl = location.href;
  let sent = new Set<string>();
  let timer: number | undefined;
  let firstChangeAt = 0;
  let lastHealth = '';

  const send = (message: Message) => {
    chrome.runtime.sendMessage(message).catch(() => {
      // 拡張機能を入れ直した直後など。次に読んだときにまた送る
    });
  };

  const scan = () => {
    // 同じタブの中で一覧の URL が変わったら（サイト内の画面の切り替え）、別のページとして数え直す
    if (location.href !== pageUrl) {
      pageUrl = location.href;
      sent = new Set();
    }
    firstChangeAt = 0;
    const result = parser.parse(document);
    const reason = checkHealth(result);
    // 状態が変わったときだけ知らせる
    const health = `${pageUrl} ${reason}`;
    if (health !== lastHealth) {
      lastHealth = health;
      send({ type: 'health', ok: reason === '', site: parser.site, pageUrl, count: result.items.length, reason });
    }

    const fresh = result.items.filter((i) => !sent.has(i.siteListingId));
    if (fresh.length === 0) return;
    fresh.forEach((i) => sent.add(i.siteListingId));
    send({ type: 'import', site: parser.site, pageUrl, parserVersion: parser.parserVersion, items: fresh });
  };

  const schedule = () => {
    const now = Date.now();
    if (firstChangeAt === 0) firstChangeAt = now;
    window.clearTimeout(timer);
    timer = window.setTimeout(scan, Math.max(0, Math.min(SETTLE_MS, firstChangeAt + MAX_WAIT_MS - now)));
  };

  schedule();
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
}
```

### estate-collector/src/content/dashboardToken.ts（新規）
```ts
/**
 * Dashboard のページ（本番・ローカル）で動く。ログインの token（localStorage の token）を拡張機能へ写す。
 * これで「Dashboard にログインしていれば拡張機能も使える」になる。
 * ⚠️ token はログ・画面に出さない。読むのはこのページの localStorage だけ。
 */
import { envOfDashboard } from '../shared/config';

const env = envOfDashboard(location.origin);

if (env) {
  let last: string | null | undefined;
  const copy = () => {
    const token = localStorage.getItem('token');
    if (token === last) return;
    last = token;
    chrome.runtime.sendMessage({ type: 'token', env, token }).catch(() => {
      last = undefined; // 拡張機能を入れ直した直後など。次の確認で送り直す
    });
  };
  copy();
  // ログイン・ログアウトは同じタブの中で起きるので、storage イベントだけでは気づけない。値が変わったときだけ送る
  window.setInterval(copy, 5000);
  window.addEventListener('storage', copy);
}
```

### estate-collector/src/background.ts（新規）
```ts
/**
 * background（service worker）。content script が読んだ物件を自社の API へ送る。
 *
 * ⚠️ fetch の送り先は ENDPOINTS（① の入口）だけ。ポータルのページや API は読みに行かない。
 * ⚠️ 送れなかった送信は chrome.storage に貯め、次に送れたとき（またはポップアップの「送り直す」）にまとめて送る。
 *   タイマーでの自動の送り直しはしない。
 * ⚠️ ① を通ると本文の {} が [] になるため、物件の配列は JSON の文字列で送る（② で parse）。
 */
import { ENDPOINTS, MAX_QUEUE } from './shared/config';
import { loadStore, nowJst, saveStore, todayJst, type Payload, type Store } from './shared/store';
import type { ItemResult, Message } from './shared/types';

const EXT_VERSION = chrome.runtime.getManifest().version;

type PostResult =
  | { ok: true; items: ItemResult[] }
  /** retry：あとで送り直すか（入力の誤りなど、送り直しても通らないものは false） */
  | { ok: false; retry: boolean; message: string };

const post = async (payload: Payload, store: Store): Promise<PostResult> => {
  const token = store.tokens[payload.env];
  if (!token) return { ok: false, retry: true, message: 'Dashboard を開いてログインしてください' };
  let res: Response;
  try {
    res = await fetch(ENDPOINTS[payload.env], {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Token: token },
      body: JSON.stringify({
        request: 'estate_import',
        site: payload.site,
        pageUrl: payload.pageUrl,
        extVersion: payload.extVersion,
        parserVersion: payload.parserVersion,
        items: JSON.stringify(payload.items),
      }),
    });
  } catch {
    return { ok: false, retry: true, message: '送信先に接続できませんでした' };
  }
  const body = (await res.json().catch(() => null)) as { status?: string; message?: string; items?: ItemResult[] } | null;
  if (res.ok && body?.status === 'success') return { ok: true, items: body.items ?? [] };
  if (res.status === 401) return { ok: false, retry: true, message: 'Dashboard にログインし直してください' };
  const message = `送信に失敗しました（${res.status}${body?.message ? `：${body.message}` : ''}）`;
  return { ok: false, retry: res.status !== 400, message };
};

const updateBadge = (store: Store) => {
  let text = '';
  let color = '#2e7d32';
  if (store.health && !store.health.ok) {
    text = '!';
    color = '#c62828';
  } else if (store.queue.length > 0) {
    text = String(store.queue.length);
    color = '#ef6c00';
  } else if (store.stats.date === todayJst()) {
    const total = Object.values(store.stats.perSite).reduce((a, b) => a + (b ?? 0), 0);
    text = total > 999 ? '999+' : total > 0 ? String(total) : '';
  }
  void chrome.action.setBadgeText({ text });
  void chrome.action.setBadgeBackgroundColor({ color });
};

/** 送れた件数を今日の分に足す */
const countSent = (store: Store, payload: Payload) => {
  const today = todayJst();
  if (store.stats.date !== today) store.stats = { date: today, perSite: {} };
  store.stats.perSite[payload.site] = (store.stats.perSite[payload.site] ?? 0) + payload.items.length;
  store.lastSentAt = nowJst();
};

/** 貯めた送信を古い順に送る。1つでも送り直しが要る失敗があればそこで止める */
const flushQueue = async (store: Store) => {
  while (store.queue.length > 0) {
    const result = await post(store.queue[0], store);
    if (!result.ok && result.retry) {
      store.lastError = { at: nowJst(), message: result.message };
      return;
    }
    if (result.ok) countSent(store, store.queue[0]);
    else store.lastError = { at: nowJst(), message: result.message };
    store.queue.shift();
  }
};

/** 送る処理を1つずつ順に行う（同時に動くと貯めた送信を二重に送る・消す） */
let chain: Promise<unknown> = Promise.resolve();
const serial = <T>(fn: () => Promise<T>): Promise<T> => {
  const next = chain.then(fn, fn);
  chain = next.catch(() => undefined);
  return next;
};

const sendPayload = (payload: Omit<Payload, 'env'>): Promise<ItemResult[] | null> =>
  serial(async () => {
    const store = await loadStore();
    const full: Payload = { ...payload, env: store.env };
    const result = await post(full, store);
    let items: ItemResult[] | null = null;
    if (result.ok) {
      items = result.items;
      countSent(store, full);
      store.lastError = null;
      await flushQueue(store);
    } else {
      store.lastError = { at: nowJst(), message: result.message };
      if (result.retry) store.queue = [...store.queue, full].slice(-MAX_QUEUE);
    }
    await saveStore({ queue: store.queue, stats: store.stats, lastError: store.lastError, lastSentAt: store.lastSentAt });
    updateBadge(store);
    return items;
  });

const retryQueue = (): Promise<void> =>
  serial(async () => {
    const store = await loadStore();
    if (store.queue.length === 0) return;
    store.lastError = null;
    await flushQueue(store);
    await saveStore({ queue: store.queue, stats: store.stats, lastError: store.lastError, lastSentAt: store.lastSentAt });
    updateBadge(store);
  });

chrome.runtime.onMessage.addListener((message: Message | { type: 'flush' }, _sender, sendResponse) => {
  switch (message.type) {
    case 'import':
      void sendPayload({
        site: message.site,
        pageUrl: message.pageUrl,
        extVersion: EXT_VERSION,
        parserVersion: message.parserVersion,
        items: message.items,
      }).then((items) => sendResponse({ items }));
      return true; // 応答を非同期で返す（段階2でページへの目印に使う）
    case 'health':
      void (async () => {
        const health = { at: nowJst(), ok: message.ok, site: message.site, pageUrl: message.pageUrl, count: message.count, reason: message.reason };
        await saveStore({ health });
        updateBadge(await loadStore());
      })();
      return false;
    case 'token':
      void (async () => {
        const { tokens } = await loadStore();
        const next = { ...tokens };
        if (message.token) next[message.env] = message.token;
        else delete next[message.env];
        await saveStore({ tokens: next });
      })();
      return false;
    case 'flush':
      void retryQueue().then(() => sendResponse({ done: true }));
      return true;
  }
});

void loadStore().then(updateBadge);
```

### estate-collector/src/popup/popup.ts（新規）
```ts
/**
 * ポップアップ：ログインの状態・今日送った件数（サイト別）・未送信・最後のエラー・読み取りの状態。
 * ⚠️ token の値は出さない（ある／ないだけ）。⚠️ ページを開くのは人のクリックだけ（Dashboard のログイン画面）。
 */
import { ENV_LABEL } from '../shared/config';
import { loadStore, saveStore, todayJst } from '../shared/store';
import type { Env, Site } from '../shared/types';

const SITE_LABEL: Record<Site, string> = { athome: 'アットホーム' };
const DASHBOARD_URL: Record<Env, string> = {
  production: 'https://khg-marketing.info/dashboard/',
  local: 'http://localhost:3000/dashboard/',
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const el = (tag: string, text: string, className = ''): HTMLElement => {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
};

const render = async () => {
  const store = await loadStore();
  $('version').textContent = `v${chrome.runtime.getManifest().version}`;

  const envSelect = $<HTMLSelectElement>('env');
  envSelect.replaceChildren(
    ...(Object.keys(ENV_LABEL) as Env[]).map((env) => {
      const option = el('option', ENV_LABEL[env]) as HTMLOptionElement;
      option.value = env;
      option.selected = env === store.env;
      return option;
    }),
  );

  const login = $('login');
  if (store.tokens[store.env]) {
    login.replaceChildren(el('span', '● Dashboard にログイン済み', 'ok'));
  } else {
    const open = el('button', 'Dashboard を開く');
    open.addEventListener('click', () => void chrome.tabs.create({ url: DASHBOARD_URL[store.env] }));
    login.replaceChildren(el('div', 'Dashboard を開いてログインしてください', 'ng'), open);
  }

  const perSite = store.stats.date === todayJst() ? store.stats.perSite : {};
  $('stats').replaceChildren(
    ...(Object.keys(SITE_LABEL) as Site[]).map((site) => {
      const li = el('li', '');
      li.append(el('span', SITE_LABEL[site]), el('span', `${perSite[site] ?? 0} 件`));
      return li;
    }),
  );

  $('queueBox').hidden = store.queue.length === 0;
  $('queue').replaceChildren(el('span', `未送信 ${store.queue.length} ページ分`, 'warn'));

  $('error').replaceChildren(
    store.lastError ? el('span', `${store.lastError.at}　${store.lastError.message}`, 'ng') : el('span', 'なし', 'ok'),
  );

  const health = store.health;
  $('health').replaceChildren(
    ...(health === null
      ? [el('span', 'まだ一覧ページを開いていません')]
      : [
          health.ok
            ? el('div', `${SITE_LABEL[health.site]}：${health.count} 件を読みました`, 'ok')
            : el('div', `${SITE_LABEL[health.site]}：${health.reason}（拡張機能の直しが要ります）`, 'ng'),
          el('div', `${health.at}　${health.pageUrl}`, 'url'),
        ]),
  );
};

$<HTMLSelectElement>('env').addEventListener('change', (e) => {
  void saveStore({ env: (e.target as HTMLSelectElement).value as Env }).then(render);
});

$<HTMLButtonElement>('flush').addEventListener('click', async (e) => {
  const button = e.currentTarget as HTMLButtonElement;
  button.disabled = true;
  await chrome.runtime.sendMessage({ type: 'flush' });
  button.disabled = false;
  await render();
});

void render();
```

### estate-collector/.gitignore（新規）
```text
node_modules/
dist/
*.zip
```

### registry.ts・express_proxy.php・version.ts（差分）
```diff
diff --git a/backend-express/src/gateway/registry.ts b/backend-express/src/gateway/registry.ts
index f2974df5b..7548fb9b6 100644
--- a/backend-express/src/gateway/registry.ts
+++ b/backend-express/src/gateway/registry.ts
@@ -76,6 +76,7 @@ import {
   runLandVendorDelete, runLandVendorGet, runLandVendorList, runLandVendorSave, type LandResult,
 } from '../features/landAcquisition';
 import { runLandSummary } from '../features/landAcquisition/analysis';
+import { runEstateImport } from '../features/estateDb/import';
 import { runLandImport } from '../features/landAcquisition/importLegacy';
 import {
   runLandAnalysis, runLandKpiSave, runLandManualSave, runLandOptionSave, runLandReview, runLandReviewSave, runLandSettingSave,
@@ -4529,3 +4530,21 @@ register({
     return callStatusResult(ctx, await saveInsideStaff(ctx.body));
   },
 });
+
+/**
+ * v2.2.363 土地情報DB：拡張機能（estate-collector/）が、社員の開いたポータルの一覧ページの物件を送る（features/estateDb/）。
+ * ⚠️ 権限では絞らない（拡張機能を入れてログインしていれば誰でも）。見た社員は staff.id で記録する。
+ * ⚠️ ① に PHP ハンドラは無い（express_proxy.php の2つのリストに入れてある）。
+ */
+register({
+  request: 'estate_import',
+  summary: '【書き込み】土地情報DB: 一覧ページ1枚分の物件を取り込む（層A→層B・価格などの変化を履歴に。物件ごとに new／updated／same）',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'staff',
+  handler: async (ctx) => {
+    if (ctx.staff === null) return null;
+    const result = await runEstateImport(ctx.staff, ctx.body);
+    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
+    return result.body;
+  },
+});
diff --git a/backend/src/core/express_proxy.php b/backend/src/core/express_proxy.php
index 4c890de70..4660d4583 100644
--- a/backend/src/core/express_proxy.php
+++ b/backend/src/core/express_proxy.php
@@ -920,6 +920,8 @@ function expressProxyRequests(): array
         'land_analysis', 'land_targets', 'land_review', 'land_settings_data',
         'land:target_save', 'land:manual_save', 'land:review_save', 'land:setting_save', 'land:stock_save',
         'land:option_save', 'land:source_save', 'land:kpi_save',
+        // ⚠️ 2026-12-09（v2.2.363）。土地情報DB の取り込み（拡張機能 estate-collector/ から。POST）。⚠️ ① に PHP ハンドラは無い（② だけ）。両方のリストに入れてある。
+        'estate_import',
     ];
 }
 
@@ -1370,6 +1372,8 @@ function expressProxyExclusive(): array
         'land_analysis', 'land_targets', 'land_review', 'land_settings_data',
         'land:target_save', 'land:manual_save', 'land:review_save', 'land:setting_save', 'land:stock_save',
         'land:option_save', 'land:source_save', 'land:kpi_save',
+        // ⚠️ 2026-12-09（v2.2.363）。土地情報DB の取り込み。⚠️ 落ちたら 502（拡張機能が貯めて、次に送れたときに送り直す）。
+        'estate_import',
     ];
 }
 
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index 9f99d2979..24a2bcbf4 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.362';
+export const newVersion = '2.2.363';
```

### backend/scripts/sql/2026-12-09_update_log_2.2.363.sql（新規。定義書の SQL は原稿から作ったものなので省略）
```sql
-- =====================================================================
-- v2.2.363 土地情報DB（段階1：表・取り込み・アットホームの拡張機能） ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.363', '2026-12-09', '土地情報DBの準備として、Chrome の拡張機能でアットホームの土地の一覧ページの物件を取り込めるようにしました（画面は今後追加します）。');

-- ---------------------------------------------------------------
-- 土地情報DB の表（v2.2.363 新規）。② の features/estate/ が書く
--   層A estate_athome（アットホームの表記のまま）→ 層B estate_listing（正規化した共通の表）
--   変化は estate_listing_history、1回の送信は estate_import_log
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS estate_athome (
    id                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    listing_no          VARCHAR(32)   NOT NULL COMMENT 'アットホームの物件番号',
    url                 VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '詳細ページの URL（? 以降は除く）',
    card_kind           VARCHAR(10)   NOT NULL DEFAULT '' COMMENT 'カードの種類（nyuko 分譲業者／ryutsu 仲介）',
    title               VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '物件名',
    type_tag            VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '種別のタグ（土地・建築条件付き土地 など）',
    price_text          VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '価格の表記',
    land_area_text      VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '土地面積の表記（m² と坪）',
    private_road_area   VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '私道負担面積',
    optimal_use         VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '最適用途',
    ratio_text          VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '建ぺい率/容積率の表記',
    address             VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '所在地（表示のまま）',
    access              VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '交通',
    tsubo_price_text    VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '坪単価の表記（仲介の物件だけ）',
    rights              VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '権利（仲介の物件だけ）',
    company             VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '掲載会社',
    new_mark            TINYINT(1)    NOT NULL DEFAULT 0 COMMENT 'サイトの新着の印（埋め込み JSON）',
    house_count         VARCHAR(20)   NOT NULL DEFAULT '' COMMENT '区画数（埋め込み JSON。分譲業者の物件）',
    move_date           VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '引渡し（埋め込み JSON。分譲業者の物件）',
    raw                 MEDIUMTEXT    NULL COMMENT '読めた見出しと値の組すべて（JSON）',
    first_seen_at       DATETIME      NOT NULL COMMENT '初めて取り込んだ日時（日本時間）',
    last_seen_at        DATETIME      NOT NULL COMMENT '最後に取り込んだ日時（日本時間）',
    last_seen_staff_id  INT           NULL COMMENT '最後に見た社員（staff.id）',
    PRIMARY KEY (id),
    UNIQUE KEY uq_estate_athome_listing_no (listing_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='土地情報DB 層A：アットホームの一覧で読める項目（v2.2.363）';

CREATE TABLE IF NOT EXISTS estate_listing (
    id                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    site                VARCHAR(10)   NOT NULL COMMENT 'athome / suumo / homes',
    site_listing_id     VARCHAR(32)   NOT NULL COMMENT 'サイトの物件番号',
    url                 VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '詳細ページの URL',
    title               VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '物件名',
    property_type_raw   VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '種別（サイトの表記）',
    property_type       VARCHAR(20)   NOT NULL DEFAULT 'other' COMMENT '共通の区分（land 土地／conditional 建築条件付き／subdivision 分譲／other）',
    price_text          VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '価格の表記',
    price_min           DECIMAL(12,1) NULL COMMENT '価格の下限（万円。価格未定は NULL）',
    price_max           DECIMAL(12,1) NULL COMMENT '価格の上限（万円。幅が無ければ下限と同じ）',
    land_area_text      VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '土地面積の表記',
    land_m2_min         DECIMAL(10,2) NULL COMMENT '土地面積の下限（m²）',
    land_m2_max         DECIMAL(10,2) NULL COMMENT '土地面積の上限（m²）',
    tsubo_price         DECIMAL(10,2) NULL COMMENT '坪単価（万円）',
    coverage_ratio      DECIMAL(5,1)  NULL COMMENT '建ぺい率（%）',
    floor_area_ratio    DECIMAL(6,1)  NULL COMMENT '容積率（%）',
    address_raw         VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '所在地（表示のまま）',
    pref                VARCHAR(10)   NOT NULL DEFAULT '' COMMENT '都道府県',
    city                VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '市区町村',
    town                VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '町名（丁目・番地は除く）',
    access              VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '交通',
    use_district        VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '用途地域',
    building_condition  VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '建築条件',
    transaction_type    VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '取引態様',
    rights              VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '権利',
    current_status      VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '現況',
    company             VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '掲載会社',
    lat                 DECIMAL(10,7) NULL COMMENT '緯度（段階3で付ける）',
    lng                 DECIMAL(10,7) NULL COMMENT '経度（段階3で付ける）',
    geo_source          VARCHAR(10)   NOT NULL DEFAULT 'none' COMMENT '経緯度の出どころ（none／address 住所から推定／site サイトの値）',
    property_group_id   INT UNSIGNED  NULL COMMENT '名寄せの単位（段階4）',
    status              VARCHAR(10)   NOT NULL DEFAULT 'active' COMMENT '状態（active 掲載中／check 要確認／ended 終了）',
    first_seen_at       DATETIME      NOT NULL COMMENT '初めて取り込んだ日時（日本時間）',
    last_seen_at        DATETIME      NOT NULL COMMENT '最後に取り込んだ日時（日本時間）',
    last_seen_staff_id  INT           NULL COMMENT '最後に見た社員（staff.id）',
    updated_at          DATETIME      NOT NULL COMMENT '項目が最後に変わった日時（日本時間）',
    PRIMARY KEY (id),
    UNIQUE KEY uq_estate_listing_site (site, site_listing_id),
    KEY idx_estate_listing_city (city),
    KEY idx_estate_listing_price (price_min),
    KEY idx_estate_listing_land (land_m2_min),
    KEY idx_estate_listing_last_seen (last_seen_at),
    KEY idx_estate_listing_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='土地情報DB 層B：3サイト共通の正規化した表（v2.2.363）';

CREATE TABLE IF NOT EXISTS estate_listing_history (
    id                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    listing_id          INT UNSIGNED  NOT NULL COMMENT 'estate_listing.id',
    change_type         VARCHAR(20)   NOT NULL COMMENT 'new 新着／price_down 値下げ／price_up 値上げ／relisted 再掲載／changed 項目の変化',
    price_before        DECIMAL(12,1) NULL COMMENT '変わる前の価格の下限（万円）',
    price_after         DECIMAL(12,1) NULL COMMENT '変わった後の価格の下限（万円）',
    before_json         TEXT          NULL COMMENT '変わる前の値（変わった項目だけ。JSON）',
    after_json          TEXT          NULL COMMENT '変わった後の値（変わった項目だけ。JSON）',
    staff_id            INT           NULL COMMENT '見た社員（staff.id）',
    created_at          DATETIME      NOT NULL COMMENT '記録した日時（日本時間）',
    PRIMARY KEY (id),
    KEY idx_estate_history_listing (listing_id),
    KEY idx_estate_history_type (change_type, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='土地情報DB：新着・値下げ・値上げ・再掲載・項目の変化（v2.2.363）';

CREATE TABLE IF NOT EXISTS estate_import_log (
    id                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    staff_id            INT           NULL COMMENT '送った社員（staff.id）',
    site                VARCHAR(10)   NOT NULL COMMENT 'athome / suumo / homes',
    page_url            VARCHAR(1000) NOT NULL DEFAULT '' COMMENT '一覧ページの URL',
    item_count          INT           NOT NULL DEFAULT 0 COMMENT '読めた件数',
    new_count           INT           NOT NULL DEFAULT 0 COMMENT '新着の件数',
    updated_count       INT           NOT NULL DEFAULT 0 COMMENT '更新の件数',
    ext_version         VARCHAR(20)   NOT NULL DEFAULT '' COMMENT '拡張機能の版',
    parser_version      VARCHAR(20)   NOT NULL DEFAULT '' COMMENT '読み取りの版',
    error               VARCHAR(500)  NULL COMMENT 'エラー（段階2の読み取りエラーの報告で使う）',
    created_at          DATETIME      NOT NULL COMMENT '受けた日時（日本時間）',
    PRIMARY KEY (id),
    KEY idx_estate_import_created (created_at),
    KEY idx_estate_import_site (site, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='土地情報DB：拡張機能からの取り込みの記録（v2.2.363）';
```

### backend/scripts/tabledef/tables/estate_athome.md（新規）
```markdown
---
table: estate_athome
title: 土地情報DB アットホームの物件
business: common
source: 改修
---
土地情報DB の層A（ポータル別の表）。アットホームの土地の一覧で読める項目を、サイトの表記のまま1物件＝1行で持つ（v2.2.363）。物件番号で重複をまとめる。
書くのは ② features/estateDb/（request estate_import）。社員が Chrome の拡張機能（estate-collector/）を入れてアットホームの一覧ページを開いたときに、そのページに表示されている物件だけが届く（自動の巡回はしない）。
同じ物件を、正規化した値で estate_listing（site = athome）にも1行書く。画面の一覧・地図は estate_listing を読み、行を開いたときにこの表の全項目を見せる（段階3）。
⚠️ 写真・説明文（ポイント・おすすめコメント）・会社の電話番号と営業時間は取らない。⚠️ 売地の在庫の表 estate_info（土地情報）とは別物。

## 列
- id: 連番
- listing_no: アットホームの物件番号（詳細ページの URL /tochi/<番号>/ の番号）
- url: 詳細ページの URL（? 以降の計測用のパラメータは除く）
- card_kind: 一覧のカードの種類（nyuko 分譲業者の物件／ryutsu 仲介の物件）
- title: 物件名
- type_tag: 種別のタグ（土地・建築条件付き土地 など）
- price_text: 価格の表記（例「1,820万円」）
- land_area_text: 土地面積の表記（m² と坪）
- private_road_area: 私道負担面積
- optimal_use: 最適用途（仲介の物件）
- ratio_text: 建ぺい率/容積率の表記（例「50%/80%」。分譲業者の物件は「-/-」が多い）
- address: 所在地（表示のまま。番地まである物件と町名までの物件がある。都道府県は書かれていない）
- access: 交通
- tsubo_price_text: 坪単価の表記（仲介の物件だけ）
- rights: 権利（仲介の物件だけ）
- company: 掲載会社
- new_mark: サイトの新着の印（ページに埋め込まれた情報。1＝新着）
- house_count: 区画数（分譲業者の物件）
- move_date: 引渡しの時期（分譲業者の物件）
- raw: その物件で読めた見出しと値の組すべて（JSON。列に無い項目が出てきたとき用）
- first_seen_at: 初めて取り込んだ日時（日本時間）
- last_seen_at: 最後に取り込んだ日時（日本時間）
- last_seen_staff_id: 最後にこの物件を表示した社員（staff.id）
```

### backend/scripts/tabledef/tables/estate_listing.md（新規）
```markdown
---
table: estate_listing
title: 土地情報DB 物件（3サイト共通）
business: common
source: 改修
---
土地情報DB の層B（共通の表）。アットホーム・SUUMO・HOME'S の土地の物件を、検索・地図・突き合わせに使う項目だけ正規化して1サイトの1物件＝1行で持つ（v2.2.363。段階1はアットホームだけ）。site と site_listing_id で重複をまとめる。
書くのは ② features/estateDb/import.ts（request estate_import）。サイトの表（estate_athome など）と同じトランザクションで書き、変化は estate_listing_history に残す。数値への直し方は features/estateDb/normalize.ts。
⚠️ 社員が開いた一覧ページの物件しか集まらない。見えなくなった物件を「終了」とは決めない（要確認への切り替えは段階4）。

## 列
- id: 連番（estate_listing_history.listing_id が指す）
- site: サイト（athome アットホーム／suumo SUUMO／homes HOME'S）
- site_listing_id: サイトの物件番号
- url: 詳細ページの URL（? 以降は除く）
- title: 物件名
- property_type_raw: 種別（サイトの表記のまま）
- property_type: 共通の区分（land 土地／conditional 建築条件付き土地／subdivision 分譲／other その他）
- price_text: 価格の表記
- price_min: 価格の下限（万円。価格未定は空）
- price_max: 価格の上限（万円。幅が無ければ下限と同じ）
- land_area_text: 土地面積の表記
- land_m2_min: 土地面積の下限（m²。坪だけの表記は m² に直す）
- land_m2_max: 土地面積の上限（m²）
- tsubo_price: 坪単価（万円。表記のある物件だけ）
- coverage_ratio: 建ぺい率（%）
- floor_area_ratio: 容積率（%）
- address_raw: 所在地（表示のまま）
- pref: 都道府県（所在地に無いときは一覧ページの URL から）
- city: 市区町村（政令市は区まで、郡は町村まで）
- town: 町名（丁目・番地・かっこ書きは除く）
- access: 交通
- use_district: 用途地域（表記のある物件だけ）
- building_condition: 建築条件（表記のある物件だけ）
- transaction_type: 取引態様（表記のある物件だけ）
- rights: 権利（表記のある物件だけ）
- current_status: 現況（表記のある物件だけ）
- company: 掲載会社
- lat: 緯度（段階3で付ける）
- lng: 経度（段階3で付ける）
- geo_source: 経緯度の出どころ（none まだ無い／address 住所から推定／site サイトの値）
- property_group_id: 名寄せの単位（同じ土地が複数のサイトに出ているのをまとめる。段階4）
- status: 状態（active 掲載中／check 要確認／ended 終了）。取り込まれると active に戻る
- first_seen_at: 初めて取り込んだ日時（日本時間）
- last_seen_at: 最後に取り込んだ日時（日本時間。変化が無くても更新する）
- last_seen_staff_id: 最後にこの物件を表示した社員（staff.id）
- updated_at: 項目が最後に変わった日時（日本時間。新着・価格・項目の変化・再掲載のとき）
```

### backend/scripts/tabledef/tables/estate_listing_history.md（新規）
```markdown
---
table: estate_listing_history
title: 土地情報DB 物件の変化の履歴
business: common
source: 改修
---
土地情報DB の物件（estate_listing）の新着・値下げ・値上げ・再掲載・項目の変化を1行ずつ残す（v2.2.363）。毎回の閲覧は残さない（変化が無ければ estate_listing.last_seen_at を更新するだけ）。
書くのは ② features/estateDb/import.ts（request estate_import）。1回の取り込みで、再掲載・価格・項目の変化が重なれば1物件に複数行。

## 列
- id: 連番
- listing_id: 物件（estate_listing.id）
- change_type: 変化の種類（new 新着／price_down 値下げ／price_up 値上げ／relisted 再掲載／changed 価格以外の項目の変化）
- price_before: 変わる前の価格の下限（万円。値下げ・値上げのとき）
- price_after: 変わった後の価格の下限（万円。新着・値下げ・値上げ・再掲載のとき）
- before_json: 変わる前の値（変わった項目だけ。JSON。列の名前は estate_listing と同じ）
- after_json: 変わった後の値（変わった項目だけ。JSON）
- staff_id: その変化が出たページを表示した社員（staff.id）
- created_at: 記録した日時（日本時間）
```

### backend/scripts/tabledef/tables/estate_import_log.md（新規）
```markdown
---
table: estate_import_log
title: 土地情報DB 取り込みの記録
business: common
source: 改修
---
土地情報DB の拡張機能（estate-collector/）から届いた送信の記録。一覧ページ1枚分の送信＝1行（v2.2.363）。
書くのは ② features/estateDb/import.ts（request estate_import）。社員ごと・サイトごとの取り込みの状況の画面（段階2）で読む。
⚠️ 拡張機能は送れなかった送信を貯めて後で送り直すので、created_at はページを開いた時刻より遅いことがある。

## 列
- id: 連番
- staff_id: 送った社員（staff.id。ページを表示した人）
- site: サイト（athome アットホーム／suumo SUUMO／homes HOME'S）
- page_url: 一覧ページの URL
- item_count: 取り込んだ件数（形の合わない物件は数えない）
- new_count: そのうち新着の件数
- updated_count: そのうち更新（値下げ・項目の変化・再掲載）の件数
- ext_version: 拡張機能の版（manifest.json の version）
- parser_version: 読み取りの版（例 athome-1。サイトの読み方を変えたら上がる）
- error: エラー（段階2の読み取りエラーの報告で使う。取り込みでは空）
- created_at: 受けた日時（日本時間）
```
