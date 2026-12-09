# デプロイ手順 v2.2.366　土地情報DB 段階4（名寄せ・要確認への切り替え・巡回リスト）

⚠️ v2.2.365 のあと（v2.2.366 のブランチは v2.2.365 から切ってある）。
- **名寄せ**：同じ土地が複数のサイトに出ているものを1つにまとめる（サイトが違い・同じ町・土地面積 ±1%・番地が同じ。番地が無ければ価格 ±3%）。「土地情報DB」の画面は**既定でまとめて**いちばん安い掲載を出し、ほかの掲載を物件名の下に出す（「同じ土地をまとめる」を外すと掲載ごと）。
- **要確認への切り替え**：最後に見た日から14日たち、その後14日以上たってから同じサイト・同じ市区町村のほかの物件が取り込まれている物件を、② が1時間ごとに「要確認」にする（「終了」にはしない）。
- **巡回リスト**：Master が「土地情報の取り込み状況」で毎日見てほしい一覧ページを登録し、拡張機能 0.3.0 のポップアップに出す（社員が押したときだけ新しいタブで開く）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・表 estate_patrol（はじめの3行）・estate_listing の索引・業務ガイドの記事3本・テーブル定義書3つ | ① DB `backend/scripts/sql/2026-12-09_update_log_2.2.366.sql` |
| 2 | 名寄せ（取り込みのあと・1時間ごと）・要確認の定時の処理・一覧／地図／履歴のまとめ方。新しい request `estate_patrol_list`（GET・ログインした人）・`estate_patrol_save`（POST・Master） | ② `backend-express/src/features/estateDb/`（group.ts・maintenance.ts・patrol.ts 新規・list.ts・import.ts・normalize.ts）・`gateway/registry.ts`・`server.ts` |
| 3 | 新しい request 2つを許可リストに | ① PHP `backend/src/core/express_proxy.php`（2つのリスト）・`backend/src/core/db.php`（`GET_ALLOWED_REQUESTS` に estate_patrol_list） |
| 4 | 「土地情報DB」の同じ土地をまとめる・「土地情報の取り込み状況」の巡回リスト・版の表示 2.2.366 | ① 画面 `frontend` |
| 5 | 拡張機能 0.3.0（ポップアップに巡回リスト） | 拡張機能 `estate-collector/`（配り直し） |

## 順序
```
1. GitHub で v2.2.366 を production へマージ（PR。v2.2.365 のあと）
2. ① SQL：2026-12-09_update_log_2.2.366.sql   ← 1回だけ（表を先に作る）
3. ② VPS：estateDb の更新
4. ① PHP：express_proxy.php・db.php
5. ① 画面：ビルドして上げる
6. 拡張機能：0.3.0 の zip を作る → 各 PC で入れ替える（v2.2.364 の手順書「拡張機能の配り方と入れ方」の A と C）
```
- ② を先に上げてから ① の PHP を上げる。拡張機能は最後（0.2.0 のままでも取り込みは今までどおり動く。巡回リストが出ないだけ）。

### 手順2　【① SQL】
```bash
mysql < 2026-12-09_update_log_2.2.366.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SELECT id, site, label, sort, enabled FROM estate_patrol;                       -- 3行（鹿児島市のアットホーム・SUUMO・HOME'S）
SHOW INDEX FROM estate_listing WHERE Key_name = 'idx_estate_listing_group';    -- 1行
SELECT title FROM guide_article WHERE title IN ('土地情報DB', '土地情報DBの拡張機能', '土地情報の取り込み状況');  -- 3行
```
- ⚠️ `information_schema` は使わない（① では権限エラー）。
- ⚠️ `ADD INDEX IF NOT EXISTS` が ① で文法エラーになったら、`SHOW INDEX` で無いことを確かめてから `IF NOT EXISTS` を外して流す。

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
dcp build express-api
dcp up -d express-api
dcp logs express-api | grep -E "estate_patrol_(list|save)|estateMaintenance"
```
- ログに `estate_patrol_list`・`estate_patrol_save` と `estateMaintenance: 土地情報DB の手入れ（要確認・名寄せ）を始めます（1時間ごと）` が出ればよい（`--tail` は付けない）。
- 起動の1分後に1回目の手入れが動き、今まで取り込んだ物件の名寄せが付く（`estateMaintenance: 要確認 N 件・名寄せの付け直し N 件`）。
- ライブラリ・環境変数は増えていない。

### 手順4　【① PHP】
- `backend/src/core/express_proxy.php`（2つの request を2つのリストに）
- `backend/src/core/db.php`（`GET_ALLOWED_REQUESTS` に `estate_patrol_list`）

確認（トークン無しで 401 なら ② まで届いている。404 なら許可リストの漏れ）：
```bash
curl -s 'https://khg-marketing.info/dashboard/api/gateway/?request=estate_patrol_list'
curl -s -X POST https://khg-marketing.info/dashboard/api/gateway/ -H 'Content-Type: application/json' -d '{"request":"estate_patrol_save"}'
```

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

### 手順6　【拡張機能】
v2.2.364 の手順書（`docs/deploy-v2.2.364.md`）の「拡張機能の配り方と入れ方」の **A（zip を作る）** と **C（新しい版を配るとき）** と同じ。今回の zip は `estate-collector-0.3.0.zip`（6ファイル）。
- 0.3.0 は権限（manifest の permissions・host_permissions）を増やしていない。更新（↻）だけで入れ替わる。
- ⚠️ `node_modules` は作る環境で `npm install` する（今のリポジトリの `estate-collector/node_modules` は WSL 用。ローカルでは WSL の `node build.mjs` でビルドした）。

## 終わったら（動作確認）
1. 【① 画面】「土地情報DB」を開くと「同じ土地をまとめる」に印が付いていて、件数の横に「（同じ土地はまとめて1件）」。まとめた物件の物件名の下に「ほかに掲載：SUUMO 〇〇万円」。印を外すと件数が増え、URL に `group=off`。
2. 【① 画面】Master で「土地情報の取り込み状況」のいちばん下に巡回リスト（3行）。1行足して、直して、消せる。
3. 【拡張機能】0.3.0 に入れ替えた Chrome でアイコンを押すと、巡回リストが出る。押すとその一覧が新しいタブで開き、取り込まれる。もう一度アイコンを押すと、その行が「✓ 今日」になる。
4. 【① SQL】
   ```sql
   SELECT COUNT(DISTINCT property_group_id) AS lands, COUNT(*) AS listings FROM estate_listing WHERE property_group_id IS NOT NULL;  -- まとめた土地と掲載の数
   SELECT status, COUNT(*) FROM estate_listing GROUP BY status;   -- 要確認（check）は取り込みを始めて14日以上たってから出はじめる
   ```
5. 版の表示が 2.2.366。
- ⚠️ 確かめるときも、同じポータルを短い時間に何度も開かない。

## 確かめたこと（ローカル）
すべて ① の PHP（`localhost:8080`）を通して確かめた。
- **API**（`bk/estate/api366.cjs`。27項目すべて OK）：番地の鍵（全角・漢数字の丁目・かっこ書き・「、他」）と同じ土地の判定（同じサイトはまとめない・面積・番地・価格）／つながった物件は1つ（いちばん小さい id）／3サイトを取り込むと8組がまとまる（アットホームと SUUMO。町・面積・価格が同じ2サイトの組はすべて）／一覧の既定は土地の数（74）・KPI も土地の数・`group=off` で掲載の数（82）／まとめた行はいちばん安い掲載・ほかの掲載つき／サイトで絞るとそのサイトの掲載が代表になる／ページを足すと重複なし／価格を下げると代表が入れ替わる／地図もまとめる／履歴の小窓に同じ土地の掲載／要確認：20日見ていない物件（同じサイト・市のほかは今日見た）は要確認・履歴に1行・同じサイト・市を誰も見ていなければしない・2回流しても増えない・また取り込まれたら掲載中（再掲載）／巡回リスト：トークン無しで 401・一般の権限で読める（最後に取り込んだ日時と社員）・一般の権限では直せない（403）・一覧でない URL と http は 400・Master が足せる（サイトは URL から）・直せる・無い行は 404・消せる。
- **画面**（Playwright・`localhost:3100`。`bk/estate/screen366.cjs`。13項目すべて OK）：既定はまとめる（件数・カードが土地の数）／まとめた行に「ほかに掲載」（8行）／履歴の小窓に同じ土地のほかの掲載／外すと掲載ごと・URL に `group=off`／カードを押しても `group=off` のまま／URL の `group=off` で開くと印が外れている／巡回リスト：一覧でない URL はエラー・追加すると並び順の位置に出る・直す・無効の印・消す／画面のエラーなし。
- **拡張機能**（0.3.0 を入れた Chromium。`bk/estate/e2e366.cjs`。9項目すべて OK）：Dashboard のログインを受け取る／ポップアップに有効な巡回リストだけ／開いただけではポータルへ通信しない／押すと `chrome.tabs.create` でその一覧を1回だけ開こうとする／開いた一覧が取り込まれる／開いたのはその1ページだけ／「最後」が今日・その社員（緑の「✓ 今日」）／無効にした行は出ない。
- ⚠️ e2e の1回目と2回目は、拡張機能が `chrome.tabs.create` で開いたタブの最初の読み込みが Playwright の route を通らず、**実物のアットホームの一覧（鹿児島市の1ページ目）を2回開いた**（ボット判定の画面は出ていない）。3回目からはポップアップの `chrome.tabs.create` を差し替え、route の効くタブで開くようにした。
- テーブル定義書の原稿と実物の列が合うこと（`--check`）。型チェック（画面・②・拡張機能）。PHP の文法（express_proxy.php・db.php）。
- ローカルの DB には投入済み（update_log no 474・表・索引・記事・定義書）。

## 決めたこと・判断したこと（2026-12-09）
- 名寄せの画面の既定は「まとめる」（利用者の決定）。KPI と市区町村の件数もまとめ方に合わせる（カードを押した一覧と件数をそろえるため）。
- 要確認の日数は14日の固定（利用者の決定。定数 `STALE_DAYS`）。
- 巡回リストの拡張機能（0.3.0）もこの版に入れる（利用者の決定）。
- 名寄せは新しいライブラリを入れず、② が正規化済みの町名と、所在地から取った番地の鍵で比べる。同じサイトの物件どうしは直接まとめない（町名止まりの別の区画を誤ってまとめないため）。
- 代表は「同じ絞り込みに合う掲載のうちいちばん安いもの」。サイトで絞ると、そのサイトの掲載が出る。
- 巡回リストの「最後に取り込んだ」は表に持たず、取り込みの記録（estate_import_log）からその URL で始まるページを探す（直近60日）。
- ⚠️ 地図でまとめるとき、代表に経緯度が無いと（ほかの掲載にあっても）その土地は地図に出ない。今は住所（町の中心）から付けるので同じ町なら同じ経緯度になり、実際には起きない。

## 次の版でやること
- （DRAFT_ESTATE.md の対象外の候補）お客様の希望条件と新着のマッチ通知・CRM との連携・土地仕入れへの「案件として登録」ボタン。
- 九州全県に広げるときの巡回リストの作り方（市区町村ごとの URL を誰が登録するか）。

## 学ぶべき知識（この版の作業から）
### Docker
1. ② のコンテナの中で `npx tsx -e "import('./src/...').then(...)"` を使うと、定時の処理（今回は要確認の切り替え）を1時間待たずに1回だけ試せる。
2. 開発中の ② はファイルを保存すると読み直す。新しい定時の処理を足したときは、`docker logs --since 3m` で「始めます」のログが出たかを見る。
3. 同じ `node_modules` を Windows と WSL・コンテナで使い回すと、esbuild のような OS ごとの部品が合わない。今回は WSL の `node` でビルドした（`wsl -e bash -ic "..."`。`-i` が無いと nvm の node が見えない）。

### Linux
1. `bash -lc` はログインシェル、`bash -ic` は対話シェル。nvm は `~/.bashrc`（対話シェル）で読み込むので、`-ic` でないと `node` が見つからないことがある。
2. URL の前方一致を SQL でするときは、`LIKE CONCAT(url, '%')` より `LEFT(page_url, CHAR_LENGTH(url)) = url`。URL の `_`（`sc_kagoshima`）が LIKE の「1文字」の意味にならない。
3. 1時間ごとの処理は、前の回が終わっていなければ飛ばす（`running` の旗）。重い処理が重なってサーバーが詰まるのを防ぐ。

### Express
1. 1つの機能を、取り込み（import.ts）・まとめ（group.ts）・定時の手入れ（maintenance.ts）・設定（patrol.ts）とファイルで分け、registry.ts には `register` だけを書く。
2. POST の応答に「直したあとの一覧」を返すと、画面は読み直しの GET を送らずにすぐ表を更新できる。
3. zod の `discriminatedUnion('action', [...])` で、`action` が save のときと delete のときで必要な項目を変えられる。

### SQL
1. 「グループごとに1行だけ（いちばん安いもの）」は、`l.id = (SELECT m.id FROM ... WHERE m.group = l.group ORDER BY m.price LIMIT 1)` の相関副問い合わせで書ける。外の絞り込みと同じ条件を中にも入れると、「絞り込みに合う中でいちばん安い」になる。
2. 同じ物件を2つにまとめる仕組み（Union-Find）は SQL では書きにくいので、町ごとに読み、② の中でつないで、変わった行だけ `UPDATE ... WHERE id IN (...)` で書く。
3. `EXISTS (SELECT 1 FROM 同じ表 m WHERE m.site = l.site AND m.city = l.city AND m.last_seen_at >= DATE_ADD(l.last_seen_at, INTERVAL 14 DAY))` で「その後もこの一覧は見られている」を表せる。

### React
1. チェックボックスの既定（まとめる）は URL に出さず、外したときだけ `group=off` を出す（既定値を URL に出さない決まり）。
2. 同じ画面の中だけで使う部品（巡回リスト）は、親の CSS のクラス（eis_）を使い、自分で足すものだけ別の接頭辞（epl_）にする。
3. 拡張機能のポップアップは開くたびに作り直されるので、状態を持たずに毎回 background から読む。ページを開くのは `chrome.tabs.create`（人のクリックのときだけ）。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 何か |
|---|---|---|
| backend-express/src/features/estateDb/ | **group.ts**（新規） | 関数 lotKey・sameLand・groupTown・regroupTowns・regroupAll（名寄せ） |
| 〃 | **maintenance.ts**（新規） | 関数 markStaleListings・runEstateMaintenance・startEstateMaintenanceScheduler。STALE_DAYS |
| 〃 | **patrol.ts**（新規） | 関数 patrolSiteOf・runEstatePatrolList・runEstatePatrolSave |
| 〃 | **list.ts** | buildConds（別名つき）・isGrouped・buildWhere（まとめる）・andWhere・countWhere・listMeta（まとめ方に合わせる）・groupSiblings・othersOf。応答に others・grouped・group |
| 〃 | **import.ts** | 取り込みのあとに regroupTowns。insertHistory を export（staffId は null も） |
| 〃 | **normalize.ts** | toHalf を export |
| backend-express/src/gateway/ | **registry.ts** | request `estate_patrol_list`（GET・staff）・`estate_patrol_save`（POST・master） |
| backend-express/src/ | **server.ts** | startEstateMaintenanceScheduler() |
| backend/src/core/ | **express_proxy.php**・**db.php** | 許可リスト |
| frontend/src/components/estateDb/ | **EstateDb.tsx**・**EstateHistoryModal.tsx**・**estateDbTypes.ts** | 同じ土地をまとめる（group）・ほかの掲載（edb_others）・履歴の小窓の同じ土地の掲載（ehm_group）・型 EstateSibling・EstateListRow |
| frontend/src/components/header/system/ | **EstatePatrolList.tsx**（新規）・EstateImportStatus.tsx | 巡回リスト（接頭辞 epl_） |
| estate-collector/ | src/background.ts・src/popup/popup.ts・src/shared/types.ts・static/popup.html・static/manifest.json | 0.3.0。getApi・loadPatrol・renderPatrol。PatrolEntry・PatrolResult |
| frontend/src/utils/ | **version.ts** | newVersion 2.2.366 |
| backend/scripts/sql/ | **2026-12-09_update_log_2.2.366.sql**（新規） | update_log・estate_patrol・索引・業務ガイド・定義書 |
| backend/scripts/tabledef/tables/ | **estate_patrol.md**（新規）・estate_listing.md・estate_listing_history.md | 定義書の原稿 |
| backend/scripts/guide/articles/common/ | screen-277.md・screen-275.md・screen-276.md | 業務ガイド |

## 業務ガイドの記事
- 「**土地情報DB**」：「同じ土地をまとめる」の節（ほかの掲載・同じ土地とみなす条件・印を外すと掲載ごと・番地の無い分譲地の注意）、カードの数も土地の数、履歴の小窓の同じ土地の掲載、「要確認になる物件」の節。
- 「**土地情報DBの拡張機能**」：「巡回リスト」の節（押すと新しいタブで開く・「✓ 今日」・手分けして回る・0.3.0 への入れ替え）。
- 「**土地情報の取り込み状況**」：「巡回リスト」の節（追加・直す・出さない・消す・最後に取り込んだ・登録できない URL）。

## テーブル定義書
- **estate_patrol**（新規）。
- **estate_listing**：property_group_id（名寄せの条件と付け直し）・status（要確認への切り替え）・表の説明。
- **estate_listing_history**：定時の処理が要確認に切り替えたときの行（staff_id が空）。

## 変更したコード（レビュー用）
### backend-express/src/features/estateDb/group.ts（新規）
```ts
/**
 * v2.2.366 土地情報DB 段階4：名寄せ（同じ土地が複数のサイトに出ているのを1つにまとめる）。
 *
 * ─────────────────────────────────────────────
 * まとめる条件（2物件ずつ比べ、つながったものを1つの土地にする）
 *   - サイトが違う（⚠️ 同じサイトの物件どうしは直接まとめない。町名止まりの別の区画を誤ってまとめないため）
 *   - 都道府県・市区町村・町名が同じ（町名が空の物件はまとめない）
 *   - 土地面積の下限の差が ±1%（最低 0.5m²）以内
 *   - 両方に番地があれば番地が同じ（lotKey）。片方でも番地が無ければ、価格の下限の差が ±3% 以内
 * 書くのは estate_listing.property_group_id（まとめた中でいちばん小さい id）。1件だけの物件・終了した物件は NULL。
 * ⚠️ 取り込みのあと（その町だけ。import.ts）と、1時間ごとの全体（maintenance.ts）で付け直す。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { execute, query, type SqlParam } from '../../db/pool';
import { toHalf } from './normalize';

/** 土地面積の近さ（割合・最低の差 m²） */
const AREA_RATIO = 0.01;
const AREA_MIN_DIFF = 0.5;
/** 番地で比べられないときの価格の近さ（割合） */
const PRICE_RATIO = 0.03;
/** 付け直しの UPDATE を1回にまとめる件数 */
const UPDATE_CHUNK = 500;

const KANJI_DIGIT: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
/** 漢数字（一〜九十九）を数に（七 → 7・十二 → 12・二十 → 20） */
const kanjiToNumber = (s: string): number => {
  const [tens, ones = ''] = s.includes('十') ? s.split('十') : ['', s];
  const t = s.includes('十') ? (tens === '' ? 1 : KANJI_DIGIT[tens] ?? 0) : 0;
  return t * 10 + (ones === '' ? 0 : KANJI_DIGIT[ones] ?? 0);
};

/**
 * 番地の鍵：所在地の町名より後ろの数字を「-」でつないだもの（`紫原７丁目4番7、他` → `7-4-7`、`紫原７-4番7` → `7-4-7`）。
 * ⚠️ かっこ書き（区画整理の名前など）と「、他」より後ろは見ない。番地が無い（町名止まり）・町名が見つからないときは空。
 */
export const lotKey = (addressRaw: string, town: string): string => {
  if (town === '') return '';
  let s = toHalf(addressRaw.replace(/\s+/g, '')).replace(/[(（][^)）]*[)）]?/g, '');
  const at = s.indexOf(town);
  if (at < 0) return '';
  s = s.slice(at + town.length).split(/[、他]/)[0];
  s = s.replace(/([一二三四五六七八九十]+)丁目/g, (_, k: string) => `${kanjiToNumber(k)}-`);
  const nums = s.match(/\d+/g);
  return nums ? nums.map((n) => String(Number(n))).join('-') : '';
};

export interface GroupCandidate {
  id: number;
  site: string;
  price: number | null;
  m2: number | null;
  lot: string;
}

const near = (a: number, b: number, ratio: number, minDiff: number): boolean =>
  Math.abs(a - b) <= Math.max(minDiff, Math.max(a, b) * ratio);

/** 同じ町の2物件が同じ土地か（上の「まとめる条件」） */
export const sameLand = (a: GroupCandidate, b: GroupCandidate): boolean => {
  if (a.site === b.site || a.m2 === null || b.m2 === null) return false;
  if (!near(a.m2, b.m2, AREA_RATIO, AREA_MIN_DIFF)) return false;
  if (a.lot !== '' && b.lot !== '') return a.lot === b.lot;
  return a.price !== null && b.price !== null && near(a.price, b.price, PRICE_RATIO, 0);
};

/** 同じ町の物件をまとめ、id → まとめた中のいちばん小さい id（1件だけなら null） */
export const groupTown = (list: GroupCandidate[]): Map<number, number | null> => {
  const parent = new Map<number, number>(list.map((c) => [c.id, c.id]));
  const root = (id: number): number => {
    let r = id;
    while (parent.get(r) !== r) r = parent.get(r)!;
    parent.set(id, r);
    return r;
  };
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      if (!sameLand(list[i], list[j])) continue;
      const [a, b] = [root(list[i].id), root(list[j].id)];
      if (a !== b) parent.set(Math.max(a, b), Math.min(a, b));
    }
  }
  const size = new Map<number, number>();
  list.forEach((c) => size.set(root(c.id), (size.get(root(c.id)) ?? 0) + 1));
  return new Map(list.map((c) => [c.id, (size.get(root(c.id)) ?? 0) > 1 ? root(c.id) : null]));
};

export interface TownKey {
  pref: string;
  city: string;
  town: string;
}

interface GroupRow extends RowDataPacket {
  id: number;
  site: string;
  pref: string;
  city: string;
  town: string;
  address_raw: string;
  price_min: string | null;
  land_m2_min: string | null;
  status: string;
  property_group_id: number | null;
}

/** 読んだ物件をまとめ直し、変わった行だけ書く。書いた件数を返す */
const regroupRows = async (rows: GroupRow[]): Promise<number> => {
  const towns = new Map<string, GroupCandidate[]>();
  const want = new Map<number, number | null>();
  for (const r of rows) {
    if (r.town === '' || r.status === 'ended') {
      want.set(r.id, null);
      continue;
    }
    const key = `${r.pref}\t${r.city}\t${r.town}`;
    const list = towns.get(key) ?? [];
    list.push({
      id: r.id, site: r.site, lot: lotKey(r.address_raw, r.town),
      price: r.price_min === null ? null : Number(r.price_min), m2: r.land_m2_min === null ? null : Number(r.land_m2_min),
    });
    towns.set(key, list);
  }
  towns.forEach((list) => groupTown(list).forEach((g, id) => want.set(id, g)));

  // 書く値ごとに id をまとめて UPDATE（主キーで絞る）
  const byValue = new Map<number | null, number[]>();
  for (const r of rows) {
    const g = want.get(r.id) ?? null;
    if ((r.property_group_id ?? null) === g) continue;
    byValue.set(g, [...(byValue.get(g) ?? []), r.id]);
  }
  let written = 0;
  for (const [g, ids] of byValue) {
    for (let i = 0; i < ids.length; i += UPDATE_CHUNK) {
      const chunk = ids.slice(i, i + UPDATE_CHUNK);
      const result = await execute(
        `UPDATE estate_listing SET property_group_id = ? WHERE id IN (${chunk.map(() => '?').join(', ')})`,
        [g, ...chunk],
      );
      written += result.affectedRows;
    }
  }
  return written;
};

const SELECT_GROUP_ROWS =
  'SELECT id, site, pref, city, town, address_raw, price_min, land_m2_min, status, property_group_id FROM estate_listing';

/** 指定した町だけまとめ直す（取り込みのあと）。⚠️ 同じ町が何度あっても1回 */
export const regroupTowns = async (towns: TownKey[]): Promise<number> => {
  const unique = [...new Map(towns.filter((t) => t.town !== '').map((t) => [`${t.pref}\t${t.city}\t${t.town}`, t])).values()];
  if (unique.length === 0) return 0;
  const params: SqlParam[] = unique.flatMap((t) => [t.pref, t.city, t.town]);
  const rows = await query<GroupRow>(
    `${SELECT_GROUP_ROWS} WHERE ${unique.map(() => '(pref = ? AND city = ? AND town = ?)').join(' OR ')}`,
    params,
  );
  return regroupRows(rows);
};

/** 全体をまとめ直す（1時間ごと。maintenance.ts） */
export const regroupAll = async (): Promise<number> => regroupRows(await query<GroupRow>(SELECT_GROUP_ROWS));
```

### backend-express/src/features/estateDb/maintenance.ts（新規）
```ts
/**
 * v2.2.366 土地情報DB 段階4：1時間ごとの手入れ（要確認への切り替え・名寄せの全体の付け直し）。
 *
 * ─────────────────────────────────────────────
 * 要確認：掲載中の物件のうち、最後に見た日から STALE_DAYS 日たち、しかもその後 STALE_DAYS 日以上たってから
 *   同じサイト・同じ市区町村のほかの物件が取り込まれているもの（＝その一覧は見られているのに出てこない）。
 *   ⚠️ 人が見た範囲しか集まらないので「終了」にはしない。次に取り込まれたら import.ts が掲載中に戻す（履歴は「再掲載」）。
 *   切り替えたら履歴に「項目の変化（状態：掲載中→要確認）」を1行（staff_id は NULL）。
 * ⚠️ 例外を外に出さない作り（ログに書いて次の回へ）。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { query, withTransaction } from '../../db/pool';
import { logger } from '../../utils/logger';
import { regroupAll } from './group';
import { insertHistory } from './import';

/** 見えなくなってから要確認にするまでの日数 */
export const STALE_DAYS = 14;
/** 1回に切り替える上限 */
const STALE_BATCH = 1000;
const INTERVAL_MS = 60 * 60_000;

const jst = (offsetDays = 0): string =>
  new Date(Date.now() + 9 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 19).replace('T', ' ');

interface IdRow extends RowDataPacket { id: number }

/** 要確認に切り替える。切り替えた件数を返す */
export const markStaleListings = async (): Promise<number> => {
  const rows = await query<IdRow>(
    `SELECT l.id FROM estate_listing l
      WHERE l.status = 'active' AND l.city <> '' AND l.last_seen_at < ?
        AND EXISTS (SELECT 1 FROM estate_listing m
                     WHERE m.site = l.site AND m.city = l.city AND m.last_seen_at >= DATE_ADD(l.last_seen_at, INTERVAL ${STALE_DAYS} DAY))
      ORDER BY l.id LIMIT ${STALE_BATCH}`,
    [jst(-STALE_DAYS)],
  );
  if (rows.length === 0) return 0;
  const now = jst();
  return withTransaction(async (tx) => {
    let changed = 0;
    for (const { id } of rows) {
      const result = await tx.execute("UPDATE estate_listing SET status = 'check', updated_at = ? WHERE id = ? AND status = 'active'", [now, id]);
      if (result.affectedRows === 0) continue;
      await insertHistory(tx, id, 'changed', null, null, { status: 'active' }, { status: 'check' }, null, now);
      changed += 1;
    }
    return changed;
  });
};

/** 1回分（要確認 → 名寄せ） */
export const runEstateMaintenance = async (): Promise<{ stale: number; regrouped: number }> => {
  const stale = await markStaleListings();
  const regrouped = await regroupAll();
  return { stale, regrouped };
};

let running = false;

export const startEstateMaintenanceScheduler = (): void => {
  const tick = (): void => {
    if (running) return;
    running = true;
    runEstateMaintenance()
      .then((r) => { if (r.stale > 0 || r.regrouped > 0) logger.info(`estateMaintenance: 要確認 ${r.stale} 件・名寄せの付け直し ${r.regrouped} 件`); })
      .catch((error: unknown) => logger.error('estateMaintenance: 土地情報DB の手入れに失敗しました', error))
      .finally(() => { running = false; });
  };
  setTimeout(tick, 60_000).unref();
  setInterval(tick, INTERVAL_MS).unref();
  logger.info('estateMaintenance: 土地情報DB の手入れ（要確認・名寄せ）を始めます（1時間ごと）');
};
```

### backend-express/src/features/estateDb/patrol.ts（新規）
```ts
/**
 * v2.2.366 土地情報DB 段階4：巡回リスト（社員が毎日開く一覧ページの一覧）。
 *
 * ─────────────────────────────────────────────
 *   estate_patrol_list（GET・ログインした人）：拡張機能のポップアップと「土地情報の取り込み状況」の画面が読む。
 *     その URL で始まる一覧ページを最後に取り込んだ日時と社員（直近 RECENT_DAYS 日）も付ける。
 *   estate_patrol_save（POST・Master）：追加・編集（action save）と削除（action delete）。応答は直したあとの一覧。
 * ⚠️ URL は3サイトの土地の一覧の形だけ受ける（拡張機能が動くページ。サイトは URL から決める）。
 * ⚠️ 拡張機能はこの一覧を出すだけ。開くのは社員のクリックだけ（自動で開く・巡回するはしない）。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { execute, query } from '../../db/pool';
import type { AuthenticatedStaff } from '../../types/staff';
import type { EstateResult } from './import';
import type { Site } from './sites';

/** 最後に取り込んだ日時を探す日数 */
const RECENT_DAYS = 60;

const jst = (offsetDays = 0): string =>
  new Date(Date.now() + 9 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 19).replace('T', ' ');

/** 一覧ページの URL の形（manifest.json の matches と同じ範囲） */
const LIST_PATTERNS: { site: Site; host: string; path: RegExp }[] = [
  { site: 'athome', host: 'www.athome.co.jp', path: /^\/tochi\/[^/]+\/[^/]+\/list\// },
  { site: 'suumo', host: 'suumo.jp', path: /^\/tochi\/[^/]+\/sc_[^/]+/ },
  { site: 'suumo', host: 'suumo.jp', path: /^\/jj\/bukken\/ichiran\/JJ010FJ001\// },
  { site: 'homes', host: 'www.homes.co.jp', path: /^\/tochi\/[^/]+\/[^/]+\/list\// },
];

/** 巡回リストに入れられる URL ならサイトを返す（ほかは null） */
export const patrolSiteOf = (url: string): Site | null => {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:') return null;
  return LIST_PATTERNS.find((p) => p.host === u.hostname && p.path.test(u.pathname))?.site ?? null;
};

interface PatrolRow extends RowDataPacket {
  id: number;
  site: Site;
  label: string;
  url: string;
  sort: number;
  enabled: number;
  last_at: string | null;
  last_staff: string | null;
}

/** 一覧（並び順・id の順） */
export const runEstatePatrolList = async () => {
  const from = jst(-RECENT_DAYS);
  const rows = await query<PatrolRow>(
    `SELECT p.id, p.site, p.label, p.url, p.sort, p.enabled,
            (SELECT MAX(g.created_at) FROM estate_import_log g
              WHERE g.created_at >= ? AND g.error IS NULL AND LEFT(g.page_url, CHAR_LENGTH(p.url)) = p.url) AS last_at,
            (SELECT s.name FROM estate_import_log g LEFT JOIN staff s ON s.id = g.staff_id
              WHERE g.created_at >= ? AND g.error IS NULL AND LEFT(g.page_url, CHAR_LENGTH(p.url)) = p.url
              ORDER BY g.id DESC LIMIT 1) AS last_staff
       FROM estate_patrol p ORDER BY p.sort, p.id`,
    [from, from],
  );
  return {
    status: 'ok',
    recentDays: RECENT_DAYS,
    rows: rows.map((r) => ({
      id: r.id, site: r.site, label: r.label, url: r.url, sort: Number(r.sort), enabled: Number(r.enabled) === 1,
      lastAt: r.last_at, lastStaff: r.last_staff ?? '',
    })),
  };
};

const text = (max: number) =>
  z.preprocess((v) => (v === null || v === undefined ? '' : String(v).trim().slice(0, max)), z.string());
const bool = z.preprocess((v) => v === true || v === 1 || v === '1' || v === 'true', z.boolean());

const saveSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('save'),
    id: z.coerce.number().int().positive().optional(),
    label: text(100).pipe(z.string().min(1, '表示名を入れてください')),
    url: text(500).pipe(z.string().min(1, 'URL を入れてください')),
    sort: z.coerce.number().int().min(0).max(99999).catch(0),
    enabled: bool,
  }),
  z.object({ action: z.literal('delete'), id: z.coerce.number().int().positive() }),
]);

/** 追加・編集・削除（POST・Master）。応答は直したあとの一覧 */
export const runEstatePatrolSave = async (staff: AuthenticatedStaff, body: unknown): Promise<EstateResult> => {
  const parsed = saveSchema.safeParse(body);
  if (!parsed.success) return { httpStatus: 400, body: { status: 'error', message: parsed.error.issues[0]?.message ?? '入力が正しくありません。' } };
  const p = parsed.data;
  const now = jst();
  if (p.action === 'delete') {
    await execute('DELETE FROM estate_patrol WHERE id = ?', [p.id]);
  } else {
    const site = patrolSiteOf(p.url);
    if (site === null) {
      return { httpStatus: 400, body: { status: 'error', message: "アットホーム・SUUMO・HOME'S の土地の一覧ページの URL（https）を入れてください" } };
    }
    if (p.id !== undefined) {
      const result = await execute(
        'UPDATE estate_patrol SET site = ?, label = ?, url = ?, sort = ?, enabled = ?, updated_at = ?, updated_staff_id = ? WHERE id = ?',
        [site, p.label, p.url, p.sort, p.enabled ? 1 : 0, now, staff.id, p.id],
      );
      if (result.affectedRows === 0) return { httpStatus: 404, body: { status: 'error', message: '巡回リストの行が見つかりません' } };
    } else {
      await execute(
        `INSERT INTO estate_patrol (site, label, url, sort, enabled, created_at, updated_at, updated_staff_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [site, p.label, p.url, p.sort, p.enabled ? 1 : 0, now, now, staff.id],
      );
    }
  }
  return { httpStatus: 200, body: { ...(await runEstatePatrolList()), status: 'success' } };
};
```

### frontend/src/components/header/system/EstatePatrolList.tsx（新規）
```tsx
import React, { useState } from 'react';
import { useGatewayGet } from '../../../shared/hooks/useGatewayGet';
import apiClient from '../../../utils/apiClient';

/**
 * 土地情報DB の巡回リスト（v2.2.366 新規）。「土地情報の取り込み状況」（EstateImportStatus.tsx。Master だけ）の下に出す。
 *
 * ─────────────────────────────────────────────
 *   読む：② estate_patrol_list（GET）。書く：② estate_patrol_save（POST・Master。応答は直したあとの一覧）。features/estateDb/patrol.ts。
 *   社員の拡張機能のポップアップに、ここで有効にした一覧ページが並ぶ（開くのは社員のクリックだけ）。
 * ⚠️ URL は3サイトの土地の一覧ページだけ（サイトは ② が URL から決める）。
 * ⚠️ 表の見た目は親の eis_ のクラスを使う（同じ画面の中だけで使う部品）。入力欄だけ接頭辞 epl_。
 * ─────────────────────────────────────────────
 */
type Site = 'athome' | 'suumo' | 'homes';
const SITE_LABEL: Record<Site, string> = { athome: 'アットホーム', suumo: 'SUUMO', homes: "HOME'S" };

interface PatrolRow {
    id: number;
    site: Site;
    label: string;
    url: string;
    sort: number;
    enabled: boolean;
    lastAt: string | null;
    lastStaff: string;
}
interface PatrolData {
    status: 'ok';
    recentDays: number;
    rows: PatrolRow[];
}
interface Form {
    id?: number;
    label: string;
    url: string;
    sort: string;
    enabled: boolean;
}

const EMPTY_FORM: Form = { label: '', url: '', sort: '', enabled: true };
const NO_PARAMS = {};

const messageOf = (e: unknown): string =>
    (e as { response?: { data?: { message?: string } } }).response?.data?.message ?? '保存できませんでした。時間をおいてやり直してください。';

const EstatePatrolList = () => {
    const { data, loading, error } = useGatewayGet<PatrolData>('estate_patrol_list', NO_PARAMS);
    /** 保存・削除のあとの一覧（② の応答）。それまでは読み込んだ一覧 */
    const [saved, setSaved] = useState<PatrolRow[] | null>(null);
    const [form, setForm] = useState<Form>(EMPTY_FORM);
    const [busy, setBusy] = useState(false);
    const [saveError, setSaveError] = useState('');
    const rows = saved ?? data?.rows ?? [];

    const send = async (body: Record<string, unknown>): Promise<boolean> => {
        setBusy(true);
        setSaveError('');
        try {
            const res = await apiClient.post('', { request: 'estate_patrol_save', ...body });
            const next = (res?.data as { rows?: PatrolRow[] } | undefined)?.rows;
            if (!Array.isArray(next)) throw new Error('invalid estate_patrol_save response');
            setSaved(next);
            return true;
        } catch (e) {
            console.error('estate_patrol_save に失敗しました:', e);
            setSaveError(messageOf(e));
            return false;
        } finally {
            setBusy(false);
        }
    };

    const save = async () => {
        const ok = await send({ action: 'save', ...(form.id ? { id: form.id } : {}), label: form.label, url: form.url, sort: form.sort || '0', enabled: form.enabled ? 1 : 0 });
        if (ok) setForm(EMPTY_FORM);
    };
    const remove = async (row: PatrolRow) => {
        if (!window.confirm(`巡回リストから「${row.label}」を消しますか？`)) return;
        if (await send({ action: 'delete', id: row.id }) && form.id === row.id) setForm(EMPTY_FORM);
    };

    return (
        <>
            <style>{`
                .epl_form { display: flex; gap: 8px; align-items: flex-end; flex-wrap: wrap; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; }
                .epl_label { font-size: 11px; color: #6b7280; margin-bottom: 2px; }
                .epl_check { display: flex; align-items: center; gap: 5px; font-size: 12px; height: 31px; }
                .epl_off { color: #9ca3af; }
                .epl_btn { border: none; background: none; padding: 0; color: #1d4ed8; cursor: pointer; font: inherit; margin-right: 10px; white-space: nowrap; }
                .epl_btn.is_danger { color: #b91c1c; }
            `}</style>
            <div className="eis_h">巡回リスト（拡張機能のポップアップに出す一覧ページ）</div>
            <div className="eis_note">
                社員は拡張機能のアイコンからこの一覧を開けます（開くのは社員のクリックだけで、自動では回りません）。
                「最後に取り込んだ」は、その URL で始まる一覧ページを社員が開いて取り込んだ日時です（直近{data?.recentDays ?? 60}日）。
            </div>
            {error !== '' && <div className="eis_error" role="alert">巡回リストを読み込めません。（{error}）</div>}
            <div className="epl_form">
                <div>
                    <div className="epl_label">表示名</div>
                    <input className="form-control form-control-sm" style={{ width: 200 }} value={form.label} maxLength={100} aria-label="表示名"
                        onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} />
                </div>
                <div style={{ flex: '1 1 320px' }}>
                    <div className="epl_label">一覧ページの URL（アットホーム・SUUMO・HOME'S の土地の一覧）</div>
                    <input className="form-control form-control-sm" value={form.url} maxLength={500} aria-label="URL" placeholder="https://www.athome.co.jp/tochi/kagoshima/kagoshima-city/list/"
                        onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))} />
                </div>
                <div>
                    <div className="epl_label">並び順</div>
                    <input type="number" min={0} className="form-control form-control-sm" style={{ width: 80 }} value={form.sort} aria-label="並び順"
                        onChange={(e) => setForm((f) => ({ ...f, sort: e.target.value }))} />
                </div>
                <label className="epl_check">
                    <input type="checkbox" checked={form.enabled} onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))} />
                    拡張機能に出す
                </label>
                <button type="button" className="btn btn-sm btn-primary" disabled={busy || form.label.trim() === '' || form.url.trim() === ''} onClick={() => void save()}>
                    {form.id ? '保存' : '追加'}
                </button>
                {form.id && <button type="button" className="btn btn-sm btn-outline-secondary" disabled={busy} onClick={() => setForm(EMPTY_FORM)}>やめる</button>}
            </div>
            {saveError !== '' && <div className="eis_error" role="alert">{saveError}</div>}
            <div className="eis_table_wrap">
                <table className="eis_table">
                    <thead>
                        <tr>
                            <th className="eis_th eis_num">並び順</th>
                            <th className="eis_th">表示名</th>
                            <th className="eis_th">サイト</th>
                            <th className="eis_th">URL</th>
                            <th className="eis_th">最後に取り込んだ</th>
                            <th className="eis_th">操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading && rows.length === 0 && <tr><td className="eis_td eis_empty" colSpan={6}>読み込み中…</td></tr>}
                        {!loading && rows.length === 0 && <tr><td className="eis_td eis_empty" colSpan={6}>巡回リストはまだありません</td></tr>}
                        {rows.map((r) => (
                            <tr key={r.id} className={`eis_row${r.enabled ? '' : ' epl_off'}`}>
                                <td className="eis_td eis_num">{r.sort}</td>
                                <td className="eis_td">{r.label}{!r.enabled && <div className="eis_sub">拡張機能に出さない</div>}</td>
                                <td className="eis_td">{SITE_LABEL[r.site] ?? r.site}</td>
                                <td className="eis_td"><a className="eis_url" href={r.url} target="_blank" rel="noopener noreferrer">{r.url}</a></td>
                                <td className="eis_td eis_time">{r.lastAt ?? <span className="eis_sub">まだありません</span>}{r.lastStaff && <div className="eis_sub">{r.lastStaff}</div>}</td>
                                <td className="eis_td">
                                    <button type="button" className="epl_btn" disabled={busy}
                                        onClick={() => setForm({ id: r.id, label: r.label, url: r.url, sort: String(r.sort), enabled: r.enabled })}>直す</button>
                                    <button type="button" className="epl_btn is_danger" disabled={busy} onClick={() => void remove(r)}>消す</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
};

export default EstatePatrolList;
```

### backend-express/src/features/estateDb/list.ts（差分）
```diff
diff --git a/backend-express/src/features/estateDb/list.ts b/backend-express/src/features/estateDb/list.ts
index 7d612e9e9..762a36c9a 100644
--- a/backend-express/src/features/estateDb/list.ts
+++ b/backend-express/src/features/estateDb/list.ts
@@ -6,7 +6,8 @@
  *   estate_map_points     地図の点（絞り込みは一覧と同じ。経緯度のある物件だけ・軽い形）
  *   estate_price_history  1物件の履歴（新着・値下げ・値上げ・再掲載・項目の変化）
  *
- * ⚠️ 絞り込みのキーは画面の URL にも出る（GET 化の決まり）。site・city・type・status・priceMin・priceMax・tsuboMin・tsuboMax・recent・q・sort・dir。
+ * ⚠️ 絞り込みのキーは画面の URL にも出る（GET 化の決まり）。site・city・type・status・priceMin・priceMax・tsuboMin・tsuboMax・recent・q・group・sort・dir。
+ * ⚠️ v2.2.366 既定で同じ土地（名寄せ。group.ts）を1行にまとめる（group=off で掲載ごと）。行には同じ土地のほかの掲載（others）を付ける。
  * ⚠️ 価格は price_min（万円）、坪数は land_m2_min × 0.3025 で比べる（幅のある物件は下限で）。価格・面積が未定の物件は、その条件を付けると出ない。
  * ⚠️ 状態の既定は active（掲載中）。'all' で全部。
  * ⚠️ ② だけの表なので、① の予備（POST）は無い。
@@ -50,40 +51,61 @@ const num = (v: unknown): number | null => {
 };
 const oneOf = <T extends string>(v: unknown, list: readonly T[]): T | '' => (list.includes(str(v) as T) ? (str(v) as T) : '');
 
-/** 絞り込みの WHERE（一覧・地図で同じ） */
-const buildWhere = (p: Record<string, unknown>): { where: string; params: SqlParam[] } => {
+/** 絞り込みの条件（一覧・地図・KPI で同じ）。a は表の別名（名寄せの代表を選ぶ副問い合わせでは m） */
+const buildConds = (p: Record<string, unknown>, a: string): { conds: string[]; params: SqlParam[] } => {
   const conds: string[] = [];
   const params: SqlParam[] = [];
   const site = oneOf(p.site, SITES);
-  if (site) { conds.push('l.site = ?'); params.push(site); }
+  if (site) { conds.push(`${a}.site = ?`); params.push(site); }
   const city = str(p.city, 50);
-  if (city) { conds.push('l.city = ?'); params.push(city); }
+  if (city) { conds.push(`${a}.city = ?`); params.push(city); }
   const type = oneOf(p.type, TYPES);
-  if (type) { conds.push('l.property_type = ?'); params.push(type); }
+  if (type) { conds.push(`${a}.property_type = ?`); params.push(type); }
   const status = str(p.status) === 'all' ? 'all' : oneOf(p.status, STATUSES) || 'active';
-  if (status !== 'all') { conds.push('l.status = ?'); params.push(status); }
+  if (status !== 'all') { conds.push(`${a}.status = ?`); params.push(status); }
   const priceMin = num(p.priceMin);
-  if (priceMin !== null) { conds.push('l.price_min >= ?'); params.push(priceMin); }
+  if (priceMin !== null) { conds.push(`${a}.price_min >= ?`); params.push(priceMin); }
   const priceMax = num(p.priceMax);
-  if (priceMax !== null) { conds.push('l.price_min <= ?'); params.push(priceMax); }
+  if (priceMax !== null) { conds.push(`${a}.price_min <= ?`); params.push(priceMax); }
   const tsuboMin = num(p.tsuboMin);
-  if (tsuboMin !== null) { conds.push('l.land_m2_min >= ?'); params.push(tsuboMin / TSUBO_PER_M2); }
+  if (tsuboMin !== null) { conds.push(`${a}.land_m2_min >= ?`); params.push(tsuboMin / TSUBO_PER_M2); }
   const tsuboMax = num(p.tsuboMax);
-  if (tsuboMax !== null) { conds.push('l.land_m2_min <= ?'); params.push(tsuboMax / TSUBO_PER_M2); }
+  if (tsuboMax !== null) { conds.push(`${a}.land_m2_min <= ?`); params.push(tsuboMax / TSUBO_PER_M2); }
   const recent = RECENT[str(p.recent)];
-  if (recent?.kind === 'new') { conds.push('l.first_seen_at >= ?'); params.push(since(recent.days)); }
+  if (recent?.kind === 'new') { conds.push(`${a}.first_seen_at >= ?`); params.push(since(recent.days)); }
   if (recent?.kind === 'down') {
-    conds.push("EXISTS (SELECT 1 FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_down' AND h.created_at >= ?)");
+    conds.push(`EXISTS (SELECT 1 FROM estate_listing_history h WHERE h.listing_id = ${a}.id AND h.change_type = 'price_down' AND h.created_at >= ?)`);
     params.push(since(recent.days));
   }
   const q = str(p.q, 50);
   if (q) {
-    conds.push('(l.title LIKE ? OR l.address_raw LIKE ? OR l.company LIKE ? OR l.access LIKE ?)');
+    conds.push(`(${a}.title LIKE ? OR ${a}.address_raw LIKE ? OR ${a}.company LIKE ? OR ${a}.access LIKE ?)`);
     const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
     params.push(like, like, like, like);
   }
+  return { conds, params };
+};
+
+/** v2.2.366 同じ土地（property_group_id。group.ts）をまとめるか。既定はまとめる（group=off で全部） */
+const isGrouped = (p: Record<string, unknown>): boolean => str(p.group) !== 'off';
+
+/**
+ * 絞り込みの WHERE（一覧・地図・KPI で同じ）。
+ * ⚠️ まとめるときは、同じ土地のうち「同じ絞り込みに合う掲載」でいちばん安いもの（同じなら最後に見た日が新しいもの）を1行だけ出す。
+ */
+const buildWhere = (p: Record<string, unknown>): { where: string; params: SqlParam[] } => {
+  const { conds, params } = buildConds(p, 'l');
+  if (isGrouped(p)) {
+    const sub = buildConds(p, 'm');
+    conds.push(`(l.property_group_id IS NULL OR l.id = (SELECT m.id FROM estate_listing m
+       WHERE ${[...sub.conds, 'm.property_group_id = l.property_group_id'].join(' AND ')}
+       ORDER BY m.price_min IS NULL, m.price_min, m.last_seen_at DESC, m.id LIMIT 1))`);
+    params.push(...sub.params);
+  }
   return { where: conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '', params };
 };
+/** WHERE に条件を1つ足す */
+const andWhere = (where: string, cond: string): string => (where ? `${where} AND ${cond}` : `WHERE ${cond}`);
 
 interface ListRow extends RowDataPacket {
   id: number;
@@ -107,6 +129,7 @@ interface ListRow extends RowDataPacket {
   building_condition: string;
   status: string;
   geo_source: string;
+  property_group_id: number | null;
   first_seen_at: string;
   last_seen_at: string;
   down_at: string | null;
@@ -138,6 +161,7 @@ const toRow = (r: ListRow) => ({
   buildingCondition: r.building_condition,
   status: r.status,
   geoSource: r.geo_source,
+  groupId: r.property_group_id,
   firstSeenAt: r.first_seen_at,
   lastSeenAt: r.last_seen_at,
   /** 直近の値下げ・値上げの日時（無ければ null） */
@@ -148,34 +172,77 @@ const toRow = (r: ListRow) => ({
 interface CountRow extends RowDataPacket { n: number }
 interface CityRow extends RowDataPacket { city: string; n: number }
 
+/** 絞り込みに合う件数 */
+const countWhere = async (p: Record<string, unknown>): Promise<number> => {
+  const { where, params } = buildWhere(p);
+  const [row] = await query<CountRow>(`SELECT COUNT(*) AS n FROM estate_listing l ${where}`, params);
+  return Number(row?.n ?? 0);
+};
+
 /**
- * KPI（絞り込みに関係なく全体）と市区町村の選択肢（掲載中の件数つき）。offset 0 のときだけ。
- * ⚠️ 新着・値下げは掲載中だけ数える（カードを押したときの絞り込み recent=new1・down7 と同じ件数になるように）
+ * KPI（ほかの絞り込みに関係なく全体）と市区町村の選択肢（掲載中の件数つき）。offset 0 のときだけ。
+ * ⚠️ カードを押したときの絞り込み（recent=new1・down7・status=check）と同じ条件で数える（同じ件数になるように）。
+ * ⚠️ v2.2.366 同じ土地をまとめているときは、KPI・市区町村の件数も土地の数。
  */
-const listMeta = async () => {
-  const [[kpi], [down], cities] = await Promise.all([
-    query<RowDataPacket & { active: number; check_count: number; new_today: number }>(
-      `SELECT SUM(status = 'active') AS active, SUM(status = 'check') AS check_count, SUM(status = 'active' AND first_seen_at >= ?) AS new_today FROM estate_listing`,
-      [since(RECENT.new1.days)],
+const listMeta = async (p: Record<string, unknown>) => {
+  const base = isGrouped(p) ? {} : { group: 'off' };
+  const cityWhere = buildWhere(base);
+  const [active, newToday, priceDownWeek, check, cities] = await Promise.all([
+    countWhere(base),
+    countWhere({ ...base, recent: 'new1' }),
+    countWhere({ ...base, recent: 'down7' }),
+    countWhere({ ...base, status: 'check' }),
+    query<CityRow>(
+      `SELECT l.city, COUNT(*) AS n FROM estate_listing l ${andWhere(cityWhere.where, "l.city <> ''")} GROUP BY l.city ORDER BY n DESC, l.city`,
+      cityWhere.params,
     ),
-    query<CountRow>(
-      `SELECT COUNT(DISTINCT h.listing_id) AS n FROM estate_listing_history h JOIN estate_listing l ON l.id = h.listing_id
-        WHERE l.status = 'active' AND h.change_type = 'price_down' AND h.created_at >= ?`,
-      [since(RECENT.down7.days)],
-    ),
-    query<CityRow>("SELECT city, COUNT(*) AS n FROM estate_listing WHERE status = 'active' AND city <> '' GROUP BY city ORDER BY n DESC, city"),
   ]);
   return {
-    kpi: {
-      active: Number(kpi?.active ?? 0),
-      newToday: Number(kpi?.new_today ?? 0),
-      priceDownWeek: Number(down?.n ?? 0),
-      check: Number(kpi?.check_count ?? 0),
-    },
+    kpi: { active, newToday, priceDownWeek, check },
     cities: cities.map((c) => ({ city: c.city, count: Number(c.n) })),
   };
 };
 
+interface SiblingRow extends RowDataPacket {
+  id: number;
+  site: string;
+  url: string;
+  price_text: string;
+  price_min: string | null;
+  status: string;
+  property_group_id: number;
+}
+interface Sibling {
+  id: number;
+  site: string;
+  url: string;
+  priceText: string;
+  priceMin: number | null;
+  status: string;
+}
+
+/** v2.2.366 同じ土地の掲載（終了は除く。安い順）。property_group_id → 掲載 */
+const groupSiblings = async (groupIds: Array<number | null>): Promise<Map<number, Sibling[]>> => {
+  const ids = [...new Set(groupIds.filter((g): g is number => g !== null))];
+  const map = new Map<number, Sibling[]>();
+  if (ids.length === 0) return map;
+  const rows = await query<SiblingRow>(
+    `SELECT id, site, url, price_text, price_min, status, property_group_id FROM estate_listing
+      WHERE property_group_id IN (${ids.map(() => '?').join(', ')}) AND status <> 'ended'
+      ORDER BY price_min IS NULL, price_min, id`,
+    ids,
+  );
+  for (const r of rows) {
+    const list = map.get(r.property_group_id) ?? [];
+    list.push({ id: r.id, site: r.site, url: r.url, priceText: r.price_text, priceMin: toNum(r.price_min), status: r.status });
+    map.set(r.property_group_id, list);
+  }
+  return map;
+};
+/** 自分を除いた同じ土地の掲載 */
+const othersOf = (siblings: Map<number, Sibling[]>, r: ListRow): Sibling[] =>
+  r.property_group_id === null ? [] : (siblings.get(r.property_group_id) ?? []).filter((s) => s.id !== r.id);
+
 export const runEstateList = async (body: unknown) => {
   const p = (body ?? {}) as Record<string, unknown>;
   const { where, params } = buildWhere(p);
@@ -188,7 +255,7 @@ export const runEstateList = async (body: unknown) => {
     query<ListRow>(
       `SELECT l.id, l.site, l.site_listing_id, l.url, l.title, l.property_type, l.price_text, l.price_min, l.land_area_text, l.land_m2_min,
               l.tsubo_price, l.coverage_ratio, l.floor_area_ratio, l.address_raw, l.city, l.town, l.access, l.company,
-              l.building_condition, l.status, l.geo_source, l.first_seen_at, l.last_seen_at,
+              l.building_condition, l.status, l.geo_source, l.property_group_id, l.first_seen_at, l.last_seen_at,
               (SELECT MAX(h.created_at) FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_down') AS down_at,
               (SELECT MAX(h.created_at) FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_up') AS up_at
          FROM estate_listing l ${where}
@@ -197,9 +264,17 @@ export const runEstateList = async (body: unknown) => {
       params,
     ),
     query<CountRow>(`SELECT COUNT(*) AS n FROM estate_listing l ${where}`, params),
-    offset === 0 ? listMeta() : Promise.resolve(null),
+    offset === 0 ? listMeta(p) : Promise.resolve(null),
   ]);
-  return { status: 'ok', rows: rows.map(toRow), total: Number(count?.n ?? 0), offset, ...(meta ?? {}) };
+  const siblings = await groupSiblings(rows.map((r) => r.property_group_id));
+  return {
+    status: 'ok',
+    rows: rows.map((r) => ({ ...toRow(r), others: othersOf(siblings, r) })),
+    total: Number(count?.n ?? 0),
+    offset,
+    grouped: isGrouped(p),
+    ...(meta ?? {}),
+  };
 };
 
 interface PointRow extends RowDataPacket {
@@ -217,7 +292,7 @@ interface PointRow extends RowDataPacket {
 
 export const runEstateMapPoints = async (body: unknown) => {
   const { where, params } = buildWhere((body ?? {}) as Record<string, unknown>);
-  const geoWhere = `${where ? `${where} AND` : 'WHERE'} l.lat IS NOT NULL AND l.lng IS NOT NULL`;
+  const geoWhere = andWhere(where, 'l.lat IS NOT NULL AND l.lng IS NOT NULL');
   const [points, [count]] = await Promise.all([
     query<PointRow>(
       `SELECT l.id, l.site, l.url, l.title, l.price_text, l.land_m2_min, l.address_raw, l.lat, l.lng, l.geo_source
@@ -282,11 +357,14 @@ export const runEstatePriceHistory = async (body: unknown) => {
     ),
   ]);
   if (!listing) return { httpStatus: 404, body: { status: 'error', message: '物件が見つかりません' } };
+  const siblings = await groupSiblings([listing.property_group_id]);
   return {
     httpStatus: 200,
     body: {
       status: 'ok',
       listing: toRow(listing),
+      /** v2.2.366 同じ土地のほかの掲載（終了は除く。安い順） */
+      group: othersOf(siblings, listing),
       history: history.map((h) => ({
         id: h.id,
         changeType: h.change_type,
```

### backend-express/src/features/estateDb/import.ts（差分）
```diff
diff --git a/backend-express/src/features/estateDb/import.ts b/backend-express/src/features/estateDb/import.ts
index 3c2ca91b5..3e727e9fb 100644
--- a/backend-express/src/features/estateDb/import.ts
+++ b/backend-express/src/features/estateDb/import.ts
@@ -11,7 +11,9 @@ import {
   parseLandArea, parsePrice, parseRatios, parseTsuboPrice, prefFromPageUrl, splitAddress, stripQuery,
 } from './normalize';
 import { importSchema, itemSchema, MAX_ITEMS, type EstateItem } from './schema';
+import { regroupTowns, type TownKey } from './group';
 import { SITE_ADAPTERS, type Site } from './sites';
+import { logger } from '../../utils/logger';
 
 export interface EstateResult {
   httpStatus: number;
@@ -119,9 +121,10 @@ export interface ItemResult {
 
 const countOf = (results: ItemResult[], outcome: ItemOutcome): number => results.filter((r) => r.result === outcome).length;
 
-const insertHistory = async (
+/** 履歴に1行。⚠️ staffId が null は ② の定時の処理（v2.2.366 要確認への切り替え。maintenance.ts） */
+export const insertHistory = async (
   tx: Tx, listingId: number, changeType: string, priceBefore: number | null, priceAfter: number | null,
-  before: Record<string, unknown> | null, after: Record<string, unknown> | null, staffId: number, now: string,
+  before: Record<string, unknown> | null, after: Record<string, unknown> | null, staffId: number | null, now: string,
 ): Promise<void> => {
   await tx.execute(
     `INSERT INTO estate_listing_history
@@ -220,13 +223,16 @@ export const runEstateImport = async (staff: AuthenticatedStaff, body: unknown):
   const prefHint = prefFromPageUrl(pageUrl);
   const now = nowJst();
   const adapter = SITE_ADAPTERS[site];
+  const towns: TownKey[] = [];
   const results = await withTransaction(async (tx) => {
     const out: ItemResult[] = [];
     for (const raw of items.values()) {
       const item = { ...raw, url: stripQuery(raw.url) };
       await adapter.upsertSiteRow(tx, item, staff.id, now);
       const partial = adapter.isPartial?.(item) ?? false;
-      out.push(await upsertListing(tx, site, item.siteListingId, toCommon(site, item, prefHint), staff.id, now, partial));
+      const row = toCommon(site, item, prefHint);
+      towns.push({ pref: row.pref, city: row.city, town: row.town });
+      out.push(await upsertListing(tx, site, item.siteListingId, row, staff.id, now, partial));
     }
     await tx.execute(
       `INSERT INTO estate_import_log
@@ -237,6 +243,13 @@ export const runEstateImport = async (staff: AuthenticatedStaff, body: unknown):
     return out;
   });
 
+  // v2.2.366 名寄せ：取り込んだ町だけ付け直す（⚠️ 失敗しても取り込みは成功のまま。1時間ごとの全体の付け直しで追いつく）
+  try {
+    await regroupTowns(towns);
+  } catch (error) {
+    logger.error('estate_import: 名寄せの付け直しに失敗しました', error);
+  }
+
   return {
     httpStatus: 200,
     body: {
```

### backend-express/src/features/estateDb/normalize.ts（差分）
```diff
diff --git a/backend-express/src/features/estateDb/normalize.ts b/backend-express/src/features/estateDb/normalize.ts
index d2732c7fa..745d8c147 100644
--- a/backend-express/src/features/estateDb/normalize.ts
+++ b/backend-express/src/features/estateDb/normalize.ts
@@ -7,8 +7,8 @@
 
 const TSUBO_M2 = 3.305785;
 
-/** 全角の数字・記号を半角に、桁区切りを除く */
-const toHalf = (s: string): string =>
+/** 全角の数字・記号を半角に、桁区切りを除く（v2.2.366 名寄せの番地でも使う） */
+export const toHalf = (s: string): string =>
   s.replace(/[０-９．，％～－]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/,/g, '');
 
 const RANGE_SEP = /[~〜～]/;
```

### backend-express/src/gateway/registry.ts（差分）
```diff
diff --git a/backend-express/src/gateway/registry.ts b/backend-express/src/gateway/registry.ts
index cd3753ef4..555c3f81c 100644
--- a/backend-express/src/gateway/registry.ts
+++ b/backend-express/src/gateway/registry.ts
@@ -79,6 +79,7 @@ import { runLandSummary } from '../features/landAcquisition/analysis';
 import { runEstateImport } from '../features/estateDb/import';
 import { runEstateImportStatus, runEstateReportError } from '../features/estateDb/status';
 import { runEstateList, runEstateMapPoints, runEstatePriceHistory } from '../features/estateDb/list';
+import { runEstatePatrolList, runEstatePatrolSave } from '../features/estateDb/patrol';
 import { runLandImport } from '../features/landAcquisition/importLegacy';
 import {
   runLandAnalysis, runLandKpiSave, runLandManualSave, runLandOptionSave, runLandReview, runLandReviewSave, runLandSettingSave,
@@ -4605,3 +4606,28 @@ register({
     return result.body;
   },
 });
+
+/**
+ * v2.2.366 土地情報DB の巡回リスト（features/estateDb/patrol.ts）。
+ * 読むのは拡張機能のポップアップと「土地情報の取り込み状況」（ログインしていれば誰でも）。直すのは Master だけ（画面も Master だけ）。
+ * ⚠️ ① に PHP ハンドラは無い（express_proxy.php の2つのリストと、GET は db.php の GET_ALLOWED_REQUESTS に入れてある）。
+ */
+register({
+  request: 'estate_patrol_list',
+  summary: '土地情報DB: 巡回リスト（各 URL を最後に取り込んだ日時と社員つき）',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'staff',
+  handler: async () => runEstatePatrolList(),
+});
+register({
+  request: 'estate_patrol_save',
+  summary: '【書き込み】土地情報DB: 巡回リストの追加・編集（action save）・削除（action delete）。応答は直したあとの一覧',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'master',
+  handler: async (ctx) => {
+    if (ctx.staff === null) return null;
+    const result = await runEstatePatrolSave(ctx.staff, ctx.body);
+    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
+    return result.body;
+  },
+});
```

### backend-express/src/server.ts（差分）
```diff
diff --git a/backend-express/src/server.ts b/backend-express/src/server.ts
index fce5e8cd8..cc0f8634d 100644
--- a/backend-express/src/server.ts
+++ b/backend-express/src/server.ts
@@ -12,6 +12,7 @@ import { startSyncLogMaintenance } from './features/syncLog';
 import { startHotleadScheduler } from './features/hotlead/importer';
 import { startInquiryDupScheduler } from './features/inquiryDup/refresh';
 import { startEstateGeocodeScheduler } from './features/estateDb/geocode';
+import { startEstateMaintenanceScheduler } from './features/estateDb/maintenance';
 import { startAccessLogMaintenance } from './features/accessLog';
 import { gatewaySummary, logGatewayRoutes } from './gateway';
 import { logger } from './utils/logger';
@@ -62,6 +63,8 @@ const bootstrap = async (): Promise<void> => {
     startInquiryDupScheduler();
     // 土地情報DB の住所からの経緯度（v2.2.365。国土地理院。5分ごと・1秒に1件まで。ESTATE_GEOCODE=off で止める）
     startEstateGeocodeScheduler();
+    // 土地情報DB の手入れ（v2.2.366。1時間ごと：しばらく見かけない物件を要確認に・名寄せの付け直し）
+    startEstateMaintenanceScheduler();
     // Claudeによる分析（v2.2.217）。再起動で消えた実行中の分析を失敗にする（画面が待ち続けないように）
     failInterruptedJobs()
       .then((count) => { if (count > 0) logger.warn(`ai_analysis: 再起動で中断された分析 ${count} 件を失敗にしました`); })
```

### backend/src/core/express_proxy.php（差分）
```diff
diff --git a/backend/src/core/express_proxy.php b/backend/src/core/express_proxy.php
index cc0a17984..8595dfc18 100644
--- a/backend/src/core/express_proxy.php
+++ b/backend/src/core/express_proxy.php
@@ -926,6 +926,8 @@ function expressProxyRequests(): array
         'estate_report_error', 'estate_import_status',
         // ⚠️ 2026-12-09（v2.2.365）。土地情報DB の画面（GET。components/estateDb/EstateDb.tsx）。⚠️ ② だけ
         'estate_list', 'estate_map_points', 'estate_price_history',
+        // ⚠️ 2026-12-09（v2.2.366）。土地情報DB の巡回リスト（GET・ログインした人／POST・Master）。⚠️ ② だけ
+        'estate_patrol_list', 'estate_patrol_save',
     ];
 }
 
@@ -1382,6 +1384,8 @@ function expressProxyExclusive(): array
         'estate_report_error', 'estate_import_status',
         // ⚠️ 2026-12-09（v2.2.365）。土地情報DB の画面（GET。components/estateDb/EstateDb.tsx）。⚠️ ② だけ
         'estate_list', 'estate_map_points', 'estate_price_history',
+        // ⚠️ 2026-12-09（v2.2.366）。土地情報DB の巡回リスト（GET・ログインした人／POST・Master）。⚠️ ② だけ
+        'estate_patrol_list', 'estate_patrol_save',
     ];
 }
```

### backend/src/core/db.php（差分）
```diff
diff --git a/backend/src/core/db.php b/backend/src/core/db.php
index 79cffb76a..a4aaec32d 100644
--- a/backend/src/core/db.php
+++ b/backend/src/core/db.php
@@ -81,6 +81,8 @@ const GET_ALLOWED_REQUESTS = [
     'estate_import_status',
     // ⚠️ v2.2.365 土地情報DB の画面（② 専用・ログインしていれば誰でも）
     'estate_list', 'estate_map_points', 'estate_price_history',
+    // ⚠️ v2.2.366 土地情報DB の巡回リスト（② 専用。直す estate_patrol_save は POST なのでここには入れない）
+    'estate_patrol_list',
 ];
 
 if ($_SERVER['REQUEST_METHOD'] === 'GET') {
```

### frontend/src/components/estateDb/EstateDb.tsx（差分）
```diff
diff --git a/frontend/src/components/estateDb/EstateDb.tsx b/frontend/src/components/estateDb/EstateDb.tsx
index 415f71673..5fbc33513 100644
--- a/frontend/src/components/estateDb/EstateDb.tsx
+++ b/frontend/src/components/estateDb/EstateDb.tsx
@@ -8,7 +8,7 @@ import EstateHistoryModal from './EstateHistoryModal';
 import EstateMap from './EstateMap';
 import {
     EMPTY_FILTER, FILTER_KEYS, RECENT_LABEL, SITE_LABEL, STATUS_LABEL, TYPE_LABEL, dayOf, siteLabel,
-    type EstateFilter, type EstateListMeta, type EstatePoints, type EstateRow,
+    type EstateFilter, type EstateListMeta, type EstateListRow, type EstatePoints,
 } from './estateDbTypes';
 
 /**
@@ -21,6 +21,8 @@ import {
  * ⚠️ 絞り込み・並べ替えは画面の URL にも出す（キーは ② に送るキーと同じ。既定の並び（最後に見た日の新しい順）と空の条件は出さない）。
  * ⚠️ ② だけの表なので予備（POST）は無い。届かないときは「読み込めませんでした」と出す。
  * ⚠️ 地図は「地図」を選んだときだけ読む。⚠️ 一覧の住所はたいてい町名止まりなので、地図の点は町の中心のことが多い（白抜きのピン）。
+ * ⚠️ v2.2.366 既定で同じ土地（名寄せ）を1行にまとめ、いちばん安い掲載を出す（「同じ土地をまとめる」を外すと group=off で掲載ごと）。
+ *   行には同じ土地のほかの掲載（サイト・価格）を出す。KPI・市区町村の件数もまとめ方に合わせて ② が数える。
  * ⚠️ 見た目は GoogleReview.tsx・EstateImportStatus.tsx に合わせる（接頭辞 edb_）。⚠️ 閉じるボタンは無い（ページ）。
  * ─────────────────────────────────────────────
  */
@@ -73,6 +75,9 @@ const CSS = `
 .edb_link { border: none; background: none; padding: 0; color: #1d4ed8; cursor: pointer; font: inherit; white-space: nowrap; }
 .edb_link:hover { text-decoration: underline; }
 .edb_empty { text-align: center; color: #9ca3af; padding: 32px 0; }
+.edb_others { font-size: 11px; color: #6b7280; margin-top: 2px; }
+.edb_others a { color: #1d4ed8; margin-right: 8px; white-space: nowrap; }
+.edb_check { display: flex; align-items: center; gap: 5px; font-size: 12px; color: #374151; height: 31px; cursor: pointer; }
 @media (max-width: 900px) { .edb_wrap { padding: 12px 16px 16px; } }
 `;
 
@@ -113,7 +118,7 @@ const EstateDb = () => {
     useListUrlSync(listParams, 1, 20, []);
 
     const tableWrapRef = useRef<HTMLDivElement>(null);
-    const { rows, total, meta, loading, error, onScroll } = usePagedList<EstateRow>({
+    const { rows, total, meta, loading, error, onScroll } = usePagedList<EstateListRow>({
         request: 'estate_list', params: listParams, scrollRef: tableWrapRef, fallback: noFallback, scrollEnabled: view === 'list',
     });
     const info = meta.kpi ? (meta as unknown as EstateListMeta) : null;
@@ -129,7 +134,7 @@ const EstateDb = () => {
     const mark = (key: SortKey) => (sort.sort === key ? (sort.dir === 'asc' ? '▲' : '▼') : '');
 
     const kpi = (label: string, value: number, tone: string, patch: Partial<EstateFilter>) => (
-        <button type="button" className="edb_kpi_card" title="押すとこの条件で絞ります" onClick={() => apply({ ...EMPTY_FILTER, ...patch })}>
+        <button type="button" className="edb_kpi_card" title="押すとこの条件で絞ります" onClick={() => apply({ ...EMPTY_FILTER, group: filter.group, ...patch })}>
             <div className="edb_kpi_label">{label}</div>
             <div className={`edb_kpi_value${tone ? ` is_${tone}` : ''}`}>{value.toLocaleString()}</div>
         </button>
@@ -197,6 +202,10 @@ const EstateDb = () => {
                         <input type="search" className="form-control form-control-sm" style={{ width: 200 }} value={filter.q} aria-label="言葉"
                             onChange={(e) => setFilter((f) => ({ ...f, q: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} />
                     </div>
+                    <label className="edb_check" title="同じ土地が複数のサイトに出ているときは、いちばん安い掲載を1行だけ出します">
+                        <input type="checkbox" checked={filter.group !== 'off'} onChange={(e) => apply({ group: e.target.checked ? '' : 'off' })} />
+                        同じ土地をまとめる
+                    </label>
                     <button type="button" className="btn btn-sm btn-primary" onClick={() => apply()}>表示</button>
                     <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => apply({ ...EMPTY_FILTER })}>条件を消す</button>
                 </div>
@@ -206,7 +215,7 @@ const EstateDb = () => {
                         <button key={v} type="button" role="tab" aria-selected={view === v} className={`edb_tab${view === v ? ' is_active' : ''}`}
                             onClick={() => setView(v)}>{label}</button>
                     ))}
-                    {view === 'list' && <span className="edb_count"><b>{total.toLocaleString()}</b> 件</span>}
+                    {view === 'list' && <span className="edb_count"><b>{total.toLocaleString()}</b> 件{cond.group !== 'off' && '（同じ土地はまとめて1件）'}</span>}
                 </div>
 
                 {error !== '' && <div className="edb_error" role="alert">{error}</div>}
@@ -245,6 +254,16 @@ const EstateDb = () => {
                                                 {r.title || '（物件名なし）'}
                                             </a>
                                             <div className="edb_sub">{siteLabel(r.site)}{r.buildingCondition ? `・建築条件 ${r.buildingCondition}` : ''}</div>
+                                            {r.others.length > 0 && (
+                                                <div className="edb_others">
+                                                    ほかに掲載：
+                                                    {r.others.map((o) => (
+                                                        <a key={o.id} href={o.url} target="_blank" rel="noopener noreferrer" title={`${siteLabel(o.site)}で開く`}>
+                                                            {siteLabel(o.site)} {o.priceText}{o.status !== 'active' ? `（${STATUS_LABEL[o.status] ?? o.status}）` : ''}
+                                                        </a>
+                                                    ))}
+                                                </div>
+                                            )}
                                         </td>
                                         <td className="edb_td" style={{ minWidth: 200 }}>
                                             {r.address}
@@ -272,6 +291,7 @@ const EstateDb = () => {
                 <div className="edb_caution">
                     価格・坪数で絞るときは、幅のある物件（分譲地など）は下限で比べます。価格や面積の分からない物件は、その条件を付けると出ません。
                     物件名を押すとポータルの詳しいページが開きます。「新着」「値下げ」の印は直近7日のものです。
+                    「同じ土地をまとめる」では、所在地・面積・価格が同じとみられる複数のサイトの掲載を1件にし、いちばん安い掲載を出します（ほかの掲載は物件名の下）。
                 </div>
             </div>
```

### frontend/src/components/estateDb/EstateHistoryModal.tsx（差分）
```diff
diff --git a/frontend/src/components/estateDb/EstateHistoryModal.tsx b/frontend/src/components/estateDb/EstateHistoryModal.tsx
index 86c72480d..df5518237 100644
--- a/frontend/src/components/estateDb/EstateHistoryModal.tsx
+++ b/frontend/src/components/estateDb/EstateHistoryModal.tsx
@@ -7,6 +7,7 @@ import { CHANGE_LABEL, FIELD_LABEL, STATUS_LABEL, manYen, siteLabel, type Estate
 /**
  * 土地情報DB：1物件の履歴の小窓（v2.2.365）。② estate_price_history（GET）。
  * ⚠️ 新しい順。値下げ・値上げは前後の価格、項目の変化は変わった項目ごとに前→後。⚠️ 見た目の接頭辞は ehm_。
+ * ⚠️ v2.2.366 同じ土地のほかの掲載（名寄せ）があれば、履歴の上に出す。
  */
 const CSS = `
 .ehm_head { font-size: 12px; color: #4b5563; line-height: 1.7; }
@@ -22,6 +23,8 @@ const CSS = `
 .ehm_change { color: #374151; margin-top: 2px; overflow-wrap: anywhere; }
 .ehm_arrow { color: #9ca3af; margin: 0 4px; }
 .ehm_sub { color: #9ca3af; font-size: 11px; }
+.ehm_group { margin-top: 10px; background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px 12px; font-size: 12px; }
+.ehm_group a { color: #1d4ed8; margin-right: 6px; }
 `;
 
 const show = (key: string, v: unknown): string => {
@@ -51,6 +54,17 @@ const EstateHistoryModal: React.FC<Props> = ({ id, onClose }) => {
                             {siteLabel(l.site)}・{l.address}・{l.priceText}・{l.landAreaText}
                             <div className="ehm_sub">初めて見た日 {l.firstSeenAt}／最後に見た日 {l.lastSeenAt}</div>
                         </div>
+                        {data.group.length > 0 && (
+                            <div className="ehm_group">
+                                <div className="ehm_sub">同じ土地のほかの掲載</div>
+                                {data.group.map((o) => (
+                                    <div key={o.id}>
+                                        <a href={o.url} target="_blank" rel="noopener noreferrer">{siteLabel(o.site)}</a>
+                                        {o.priceText}{o.status !== 'active' ? `（${STATUS_LABEL[o.status] ?? o.status}）` : ''}
+                                    </div>
+                                ))}
+                            </div>
+                        )}
                         <ul className="ehm_list">
                             {data.history.map((h) => (
                                 <li key={h.id} className="ehm_item">
```

### frontend/src/components/estateDb/estateDbTypes.ts（差分）
```diff
diff --git a/frontend/src/components/estateDb/estateDbTypes.ts b/frontend/src/components/estateDb/estateDbTypes.ts
index b7ddf11be..540bbc938 100644
--- a/frontend/src/components/estateDb/estateDbTypes.ts
+++ b/frontend/src/components/estateDb/estateDbTypes.ts
@@ -45,12 +45,28 @@ export interface EstateRow {
     buildingCondition: string;
     status: string;
     geoSource: string;
+    /** v2.2.366 名寄せ（同じ土地の掲載に同じ値。1件だけなら null） */
+    groupId: number | null;
     firstSeenAt: string;
     lastSeenAt: string;
     downAt: string | null;
     upAt: string | null;
 }
 
+/** v2.2.366 同じ土地のほかの掲載（② list.ts の Sibling） */
+export interface EstateSibling {
+    id: number;
+    site: EstateSite;
+    url: string;
+    priceText: string;
+    priceMin: number | null;
+    status: string;
+}
+/** 一覧の1行（同じ土地のほかの掲載つき） */
+export interface EstateListRow extends EstateRow {
+    others: EstateSibling[];
+}
+
 export interface EstateListMeta {
     kpi: { active: number; newToday: number; priceDownWeek: number; check: number };
     cities: { city: string; count: number }[];
@@ -88,6 +104,8 @@ export interface EstateHistoryItem {
 export interface EstateHistory {
     status: 'ok';
     listing: EstateRow;
+    /** v2.2.366 同じ土地のほかの掲載 */
+    group: EstateSibling[];
     history: EstateHistoryItem[];
 }
 
@@ -103,9 +121,11 @@ export interface EstateFilter {
     tsuboMax: string;
     recent: string;
     q: string;
+    /** v2.2.366 同じ土地をまとめるか（'' まとめる＝既定／'off' 掲載ごと） */
+    group: string;
 }
-export const FILTER_KEYS: (keyof EstateFilter)[] = ['site', 'city', 'type', 'status', 'priceMin', 'priceMax', 'tsuboMin', 'tsuboMax', 'recent', 'q'];
-export const EMPTY_FILTER: EstateFilter = { site: '', city: '', type: '', status: '', priceMin: '', priceMax: '', tsuboMin: '', tsuboMax: '', recent: '', q: '' };
+export const FILTER_KEYS: (keyof EstateFilter)[] = ['site', 'city', 'type', 'status', 'priceMin', 'priceMax', 'tsuboMin', 'tsuboMax', 'recent', 'q', 'group'];
+export const EMPTY_FILTER: EstateFilter = { site: '', city: '', type: '', status: '', priceMin: '', priceMax: '', tsuboMin: '', tsuboMax: '', recent: '', q: '', group: '' };
 
 /** 万円の表示（1820 → 1,820万円） */
 export const manYen = (v: number | null): string => (v === null ? '-' : `${v.toLocaleString()}万円`);
```

### frontend/src/components/header/system/EstateImportStatus.tsx（差分）
```diff
diff --git a/frontend/src/components/header/system/EstateImportStatus.tsx b/frontend/src/components/header/system/EstateImportStatus.tsx
index 17473c29d..920ea876a 100644
--- a/frontend/src/components/header/system/EstateImportStatus.tsx
+++ b/frontend/src/components/header/system/EstateImportStatus.tsx
@@ -1,5 +1,6 @@
 import React, { useMemo, useState } from 'react';
 import { useGatewayGet } from '../../../shared/hooks/useGatewayGet';
+import EstatePatrolList from './EstatePatrolList';
 
 /**
  * 土地情報の取り込み状況（v2.2.364 新規）。ヘッダーの「システム管理 → 土地情報の取り込み状況」（⚠️ Master だけ。headerScreens.tsx）。
@@ -10,6 +11,7 @@ import { useGatewayGet } from '../../../shared/hooks/useGatewayGet';
  *
  * ⚠️ 読み取りエラーは「拡張機能の直しが要る合図」（一覧なのに0件・必須の項目が半分以上取れない）。同じページは1日1回だけ届く。
  * ⚠️ ② だけの画面なので予備（POST）は無い。届かないときは「読み込めません」と出す。
+ * ⚠️ v2.2.366 いちばん下に巡回リスト（EstatePatrolList.tsx。拡張機能のポップアップに出す一覧ページ）。
  * ⚠️ 見た目は GoogleReview.tsx・SyncLog.tsx に合わせている（接頭辞 eis_）。⚠️ 閉じるボタンは無い（ページ。HeaderPage.tsx）。
  * ─────────────────────────────────────────────
  */
@@ -242,6 +244,8 @@ const EstateImportStatus = () => {
                         </div>
                     </>
                 )}
+
+                <EstatePatrolList />
             </div>
         </div>
     );
```

### estate-collector/src/background.ts（差分）
```diff
diff --git a/estate-collector/src/background.ts b/estate-collector/src/background.ts
index 91bae66c6..870176e5e 100644
--- a/estate-collector/src/background.ts
+++ b/estate-collector/src/background.ts
@@ -6,10 +6,11 @@
  *   タイマーでの自動の送り直しはしない。
  * ⚠️ ① を通ると本文の {} が [] になるため、物件の配列は JSON の文字列で送る（② で parse）。
  * v2.2.364 読み取りエラー（0件・必須の項目が取れない）を ② へ報告する（同じページは1日1回。認証の画面は送らない）。
+ * v2.2.366 ポップアップの巡回リストを ② から GET で読む（getApi。送り先は同じ ① の入口）。
  */
 import { ENDPOINTS, MAX_QUEUE } from './shared/config';
 import { loadStore, nowJst, saveStore, todayJst, type Payload, type Store } from './shared/store';
-import type { Env, ItemResult, Message } from './shared/types';
+import type { Env, ItemResult, Message, PatrolEntry, PatrolResult } from './shared/types';
 
 const EXT_VERSION = chrome.runtime.getManifest().version;
 
@@ -39,6 +40,31 @@ const callApi = async (env: Env, store: Store, body: Record<string, unknown>): P
   return { ok: false, retry: res.status !== 400, message };
 };
 
+/** 自社の API（① の入口）から GET で読む（v2.2.366）。⚠️ callApi と同じく送り先は ENDPOINTS だけ */
+const getApi = async (env: Env, store: Store, params: Record<string, string>): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; message: string }> => {
+  const token = store.tokens[env];
+  if (!token) return { ok: false, message: 'Dashboard を開いてログインしてください' };
+  let res: Response;
+  try {
+    res = await fetch(`${ENDPOINTS[env]}?${new URLSearchParams(params).toString()}`, { headers: { Token: token } });
+  } catch {
+    return { ok: false, message: '送信先に接続できませんでした' };
+  }
+  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
+  if (res.ok && json?.status === 'ok') return { ok: true, body: json };
+  if (res.status === 401) return { ok: false, message: 'Dashboard にログインし直してください' };
+  return { ok: false, message: `読み込めませんでした（${res.status}）` };
+};
+
+/** 巡回リスト（拡張機能に出すものだけ） */
+const loadPatrol = async (): Promise<PatrolResult> => {
+  const store = await loadStore();
+  const result = await getApi(store.env, store, { request: 'estate_patrol_list' });
+  if (!result.ok) return result;
+  const rows = Array.isArray(result.body.rows) ? (result.body.rows as PatrolEntry[]) : [];
+  return { ok: true, rows: rows.filter((r) => r.enabled) };
+};
+
 const post = (payload: Payload, store: Store): Promise<PostResult> =>
   callApi(payload.env, store, {
     request: 'estate_import',
@@ -181,6 +207,9 @@ chrome.runtime.onMessage.addListener((message: Message | { type: 'flush' }, _sen
     case 'flush':
       void retryQueue().then(() => sendResponse({ done: true }));
       return true;
+    case 'patrol':
+      void loadPatrol().then(sendResponse);
+      return true;
   }
 });
```

### estate-collector/src/popup/popup.ts（差分）
```diff
diff --git a/estate-collector/src/popup/popup.ts b/estate-collector/src/popup/popup.ts
index ef550a70e..cd8956754 100644
--- a/estate-collector/src/popup/popup.ts
+++ b/estate-collector/src/popup/popup.ts
@@ -1,10 +1,11 @@
 /**
  * ポップアップ：ログインの状態・今日送った件数（サイト別）・未送信・最後のエラー・読み取りの状態。
- * ⚠️ token の値は出さない（ある／ないだけ）。⚠️ ページを開くのは人のクリックだけ（Dashboard のログイン画面）。
+ * ⚠️ token の値は出さない（ある／ないだけ）。⚠️ ページを開くのは人のクリックだけ（Dashboard のログイン画面・巡回リストの一覧ページ）。
+ * v2.2.366 巡回リスト（② estate_patrol_list を background が読む）。押した一覧ページを新しいタブで開く（自動では開かない・回らない）。
  */
 import { ENV_LABEL } from '../shared/config';
 import { loadStore, saveStore, todayJst } from '../shared/store';
-import { SITE_LABEL, type Env, type Site } from '../shared/types';
+import { SITE_LABEL, type Env, type PatrolResult, type Site } from '../shared/types';
 
 const DASHBOARD_URL: Record<Env, string> = {
   production: 'https://khg-marketing.info/dashboard/',
@@ -19,6 +20,34 @@ const el = (tag: string, text: string, className = ''): HTMLElement => {
   return node;
 };
 
+/** 巡回リスト（今日まだ誰も取り込んでいない一覧は「今日まだ」） */
+const renderPatrol = async () => {
+  const box = $('patrol');
+  box.replaceChildren(el('li', '読み込み中…', 'sub'));
+  const result = (await chrome.runtime.sendMessage({ type: 'patrol' })) as PatrolResult | undefined;
+  if (!result || !result.ok) {
+    box.replaceChildren(el('li', result?.message ?? '読み込めませんでした', 'ng'));
+    return;
+  }
+  if (result.rows.length === 0) {
+    box.replaceChildren(el('li', '巡回リストはまだありません（管理者が Dashboard で登録します）', 'sub'));
+    return;
+  }
+  const today = todayJst();
+  box.replaceChildren(
+    ...result.rows.map((r) => {
+      const li = el('li', '');
+      const link = el('a', r.label);
+      link.title = r.url;
+      link.addEventListener('click', () => void chrome.tabs.create({ url: r.url }));
+      const last = r.lastAt === null ? 'まだ取り込まれていません' : `最後：${r.lastAt}${r.lastStaff ? `（${r.lastStaff}）` : ''}`;
+      const todayDone = r.lastAt !== null && r.lastAt.slice(0, 10) === today;
+      li.append(link, el('div', `${todayDone ? '✓ 今日 ' : ''}${SITE_LABEL[r.site] ?? r.site}・${last}`, todayDone ? 'sub ok' : 'sub'));
+      return li;
+    }),
+  );
+};
+
 const render = async () => {
   const store = await loadStore();
   $('version').textContent = `v${chrome.runtime.getManifest().version}`;
@@ -72,7 +101,7 @@ const render = async () => {
 };
 
 $<HTMLSelectElement>('env').addEventListener('change', (e) => {
-  void saveStore({ env: (e.target as HTMLSelectElement).value as Env }).then(render);
+  void saveStore({ env: (e.target as HTMLSelectElement).value as Env }).then(render).then(renderPatrol);
 });
 
 $<HTMLButtonElement>('flush').addEventListener('click', async (e) => {
@@ -84,3 +113,4 @@ $<HTMLButtonElement>('flush').addEventListener('click', async (e) => {
 });
 
 void render();
+void renderPatrol();
```

### estate-collector/src/shared/types.ts（差分）
```diff
diff --git a/estate-collector/src/shared/types.ts b/estate-collector/src/shared/types.ts
index dff01bfbc..68f2e9ae1 100644
--- a/estate-collector/src/shared/types.ts
+++ b/estate-collector/src/shared/types.ts
@@ -65,7 +65,22 @@ export type Message =
   | { type: 'import'; site: Site; pageUrl: string; parserVersion: string; items: ListingItem[] }
   /** blocked：サイトの認証の画面（読み取りの故障ではないので ② へは報告しない） */
   | { type: 'health'; ok: boolean; blocked: boolean; site: Site; pageUrl: string; parserVersion: string; count: number; reason: string }
-  | { type: 'token'; env: Env; token: string | null };
+  | { type: 'token'; env: Env; token: string | null }
+  /** v2.2.366 ポップアップ → background：巡回リストを読む */
+  | { type: 'patrol' };
+
+/** v2.2.366 巡回リストの1行（② estate_patrol_list） */
+export interface PatrolEntry {
+  id: number;
+  site: Site;
+  label: string;
+  url: string;
+  enabled: boolean;
+  lastAt: string | null;
+  lastStaff: string;
+}
+/** 巡回リストを読んだ結果（background → ポップアップ） */
+export type PatrolResult = { ok: true; rows: PatrolEntry[] } | { ok: false; message: string };
 
 export type Env = 'production' | 'local';
```

### estate-collector/static/popup.html（差分）
```diff
diff --git a/estate-collector/static/popup.html b/estate-collector/static/popup.html
index 870f0f10c..54f6022e0 100644
--- a/estate-collector/static/popup.html
+++ b/estate-collector/static/popup.html
@@ -19,6 +19,11 @@
   .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
   .note { font-size: 11px; color: #777; background: #f6f8fa; }
   .url { font-size: 11px; color: #777; word-break: break-all; }
+  .patrol li { display: block; padding: 3px 0; border-top: 1px solid #f3f3f3; }
+  .patrol li:first-child { border-top: none; }
+  .patrol a { color: #1a5fb4; cursor: pointer; text-decoration: underline; }
+  .patrol .sub { font-size: 11px; color: #888; }
+  .patrol .sub.ok { color: #2e7d32; }
 </style>
 </head>
 <body>
@@ -27,6 +32,10 @@
     <div class="row"><h2>送り先</h2><select id="env"></select></div>
     <div id="login"></div>
   </section>
+  <section>
+    <h2>巡回リスト（押すと新しいタブで開きます）</h2>
+    <ul id="patrol" class="patrol"></ul>
+  </section>
   <section>
     <h2>今日送った件数</h2>
     <ul id="stats"></ul>
```

### estate-collector/static/manifest.json（差分）
```diff
diff --git a/estate-collector/static/manifest.json b/estate-collector/static/manifest.json
index 4bddb8fec..cc3ebd94b 100644
--- a/estate-collector/static/manifest.json
+++ b/estate-collector/static/manifest.json
@@ -1,7 +1,7 @@
 {
   "manifest_version": 3,
   "name": "土地情報DB 取り込み",
-  "version": "0.2.0",
+  "version": "0.3.0",
   "description": "社員が開いたポータル（アットホーム・SUUMO・HOME'S）の土地の一覧ページに表示されている物件を、社内の Dashboard（土地情報DB）へ送ります。自動では動きません。",
   "permissions": ["storage"],
   "host_permissions": [
```

### frontend/src/utils/version.ts（差分）
```diff
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index 52f5befac..ad53b4804 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.365';
+export const newVersion = '2.2.366';
```

