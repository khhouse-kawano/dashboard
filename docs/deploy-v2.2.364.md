デプロイ手順 v2.2.364　土地情報DB 段階2（SUUMO・HOME'S・一覧の目印・読み取りエラー・取り込み状況の画面）と配布の zip の直し

⚠️ v2.2.363 のあと（v2.2.364 のブランチは v2.2.363 から切ってある）。この版は2つをまとめて出す（利用者の指示「この作業まで364で進めること」）。
- **配布の zip の直し**：v2.2.363 の手順6（`npm run zip`）で作った zip が、WSL では **zip ではなく tar** になっていた（`unzip -l` で `End-of-central-directory signature not found`）。
- **段階2**：拡張機能 0.2.0。SUUMO・HOME'S の土地の一覧も取り込む。一覧の物件に「新着」「値下げ」「更新」「取得済み」の目印を出す。読めないページを ② へ報告する。システム管理に「土地情報の取り込み状況」（Master だけ）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・表2つ（estate_suumo・estate_homes）・左のメニュー（土地情報の取り込み状況）・業務ガイドの記事3本・テーブル定義書3つ | ① DB `backend/scripts/sql/2026-12-09_update_log_2.2.364.sql` |
| 2 | request `estate_import` が SUUMO・HOME'S も受ける。新しい request `estate_report_error`（POST・ログインした人）・`estate_import_status`（GET・Master） | ② `backend-express/src/features/estateDb/`（sites.ts・import.ts・status.ts 新規）・`gateway/registry.ts` |
| 3 | 新しい request 2つを許可リストに | ① PHP `backend/src/core/express_proxy.php`（2つのリスト）・`backend/src/core/db.php`（`GET_ALLOWED_REQUESTS`） |
| 4 | システム管理「土地情報の取り込み状況」（`/estateImportStatus`）・版の表示 2.2.364 | ① 画面 `frontend` |
| 5 | 拡張機能 0.2.0（SUUMO・HOME'S・目印・読み取りエラーの報告）。zip を Node だけで作る（`estate-collector/zip.mjs`） | 拡張機能 `estate-collector/`（配り直し） |

- zip の原因：v2.2.363 は `tar -a -c -f x.zip` で zip を作っていた。`-a`（拡張子で形式を選ぶ）で zip になるのは Windows の tar（bsdtar）だけ。WSL・Git Bash の GNU tar は zip を作れず、名前だけ .zip の tar になる。

## 順序
```
1. GitHub で v2.2.364 を production へマージ（PR。v2.2.363 のあと）
2. ① SQL：2026-12-09_update_log_2.2.364.sql   ← 1回だけ（表を先に作る）
3. ② VPS：estateDb の更新（新しい request）
4. ① PHP：express_proxy.php・db.php
5. ① 画面：ビルドして上げる
6. 拡張機能：0.2.0 の zip を作る → 各 PC で入れ替える（下の「拡張機能の配り方と入れ方」の C）
```
- v2.2.363 の手順（表・②・PHP）がまだなら、先に v2.2.363 の手順2〜5を済ませる。
- ② を先に上げてから ① の PHP を上げる（① だけ先に上げると、新しい request が ② で 404 になる）。拡張機能は最後（0.1.0 のままでもアットホームの取り込みは今までどおり動く）。

### 手順2　【① SQL】
```bash
mysql < 2026-12-09_update_log_2.2.364.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW TABLES LIKE 'estate\_%';                                   -- estate_athome・estate_homes・estate_import_log・estate_listing・estate_listing_history・estate_suumo（と既存の estate_info）
SELECT category, label FROM menu_item WHERE menu_key = 'estateImportStatus';   -- 4行（order・spec・used・realty）
SELECT title FROM guide_article WHERE title IN ('土地情報DBの拡張機能', '土地情報の取り込み状況');  -- 2行
```
- ⚠️ `information_schema` は使わない（① では権限エラー）。

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
dcp build express-api
dcp up -d express-api
dcp logs express-api | grep -E "estate_(import|report_error|import_status)"
```
- ログに `estate_import`・`estate_report_error`・`estate_import_status` の3つが出ればよい（`--tail` は付けない。登録の一覧は長い）。
- ライブラリ・環境変数は増えていない。

### 手順4　【① PHP】
次の2つを ① に上げる（今までの PHP と同じ置き場所へ。上書き）。
- `backend/src/core/express_proxy.php`（`estate_report_error`・`estate_import_status` を2つのリストに）
- `backend/src/core/db.php`（`GET_ALLOWED_REQUESTS` に `estate_import_status`）

確認（トークン無しで 401 なら ② まで届いている。404 なら許可リストの漏れ）：
```bash
curl -s -X POST https://khg-marketing.info/dashboard/api/gateway/ -H 'Content-Type: application/json' -d '{"request":"estate_report_error"}'
curl -s 'https://khg-marketing.info/dashboard/api/gateway/?request=estate_import_status'
```

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 拡張機能の配り方と入れ方（v2.2.363 の手順6の書き直し）

### A. zip を作る（配る人が1回。WSL の例）
```bash
cd /mnt/c/Users/shinji-kawano/react/dashboard/estate-collector
git pull                     # または v2.2.364 以降を checkout
npm install                  # 初回と package.json が変わったときだけ
npm run zip
unzip -l estate-collector-0.2.0.zip
```
`unzip -l` で次の **6 ファイル** が出ればよい（`End-of-central-directory signature not found` が出たら、古い build.mjs のまま）。
```
background.js / dashboardToken.js / listing.js / manifest.json / popup.html / popup.js
```
- PowerShell で作るときも同じ（`cd estate-collector` → `npm install` → `npm run zip`）。
- ⚠️ `node_modules` は作った環境（WSL か Windows）用になる。WSL で `npm install` したあと Windows の PowerShell で `npm run zip` すると、`You installed esbuild for another platform` で止まる。**zip を作る環境で `npm install` する**（両方で使うなら、使う側でもう一度 `npm install`）。
- zip の中は `dist/` の中身そのもの（フォルダの入れ子なし）。

### B. 各 PC で入れる（社員ごとに1回。初めて入れるとき）
1. **zip を置き場所に展開する**
   - zip を右クリック →「すべて展開」。展開先は消さないフォルダにする（例 `C:\Users\<名前>\estate-collector`）。
   - ⚠️ **展開したフォルダを消す・動かすと拡張機能が動かなくなる**（Chrome はそのフォルダを読み続ける）。ダウンロードフォルダや一時フォルダには置かない。
   - 展開したフォルダを開いて、`manifest.json` がすぐ見える（さらにフォルダの中に入っていない）ことを確かめる。
2. **Chrome に読み込む**
   - Chrome のアドレス欄に `chrome://extensions` と入れて開く。
   - 右上の「**デベロッパー モード**」をオンにする。
   - 左上の「**パッケージ化されていない拡張機能を読み込む**」を押し、1 のフォルダ（`manifest.json` のあるフォルダ）を選ぶ。
   - 一覧に「土地情報DB 取り込み 0.2.0」が出ればよい。エラーが出たら、選んだフォルダが1つ上や下になっていないかを見る。
3. **アイコンを出しておく**
   - Chrome の右上のパズルの形（拡張機能）を押し、「土地情報DB 取り込み」の横のピンを押す。ツールバーにアイコンが出る（件数のバッジが見える）。
4. **Dashboard にログインする**
   - `https://khg-marketing.info/dashboard/` を開いてログインする（ログイン済みなら開くだけ）。拡張機能が Dashboard のログインを受け取る。
   - アイコンを押し、「● Dashboard にログイン済み」・送り先「本番」になっていればよい。「Dashboard を開いてログインしてください」のままなら、Dashboard のタブを再読み込みして5秒ほど待つ。
5. **使う**
   - 土地の一覧を開く。数秒でアイコンのバッジに件数が出て、各物件の名前の横に目印が付く。
     - アットホーム：例 `https://www.athome.co.jp/tochi/kagoshima/kagoshima-city/list/`
     - SUUMO：例 `https://suumo.jp/tochi/kagoshima/sc_kagoshima/`（条件で絞った `https://suumo.jp/jj/bukken/ichiran/JJ010FJ001/?...` も可）
     - HOME'S：例 `https://www.homes.co.jp/tochi/kagoshima/kagoshima-city/list/`
   - 目印：**新着**（赤）初めて取り込んだ／**値下げ**（橙）前より価格が下がった／**更新**（青）項目が変わった／**取得済み**（灰）変化なし。
   - 新着順で見て「取得済み」ばかりになったら、そこから先は取り込み済み。**自動では動かない**（開いたページの物件だけを送る。ページを送るのも人）。
   - 「認証にご協力ください。」の画面が出たら、画面のパズル認証を済ませる（アイコンが「!」になり、ポップアップに案内が出る。この画面は読み取りエラーとして報告しない）。

### C. 新しい版を配るとき（v2.2.363 の 0.1.0 を入れてある PC は、今回これ）
1. A と同じく zip を作る（manifest の版が上がると zip の名前も変わる。今回は `estate-collector-0.2.0.zip`）。
2. 各 PC で、B-1 の**同じフォルダの中身を入れ替える**（フォルダごと消して作り直さない）。
3. `chrome://extensions` の「土地情報DB 取り込み」の **更新（↻）** を押す。版が 0.2.0 になればよい。ログインと今日の件数はそのまま残る。
   - 0.2.0 は SUUMO・HOME'S のサイトへのアクセスが増える（manifest の host_permissions）。Chrome によっては、更新のときに拡張機能が一時的にオフになり、許可を求める表示が出る。オンに戻す。

### D. うまく動かないとき
| 見えること | 見るところ |
|---|---|
| バッジが出ない | 開いているのが土地の「一覧」ページか（物件の詳細ページでは動かない）。`chrome://extensions` で拡張機能がオンか・版が 0.2.0 か（0.1.0 ならアットホームだけ） |
| バッジが橙で数字 | 送れずに貯まっている数。ポップアップの「最後のエラー」を見て、ログインし直してから「送り直す」 |
| バッジが赤い「!」 | 読み取れなかった。認証の画面ならパズル認証を済ませる。一覧なのに出るならサイトの画面が変わった（② に報告が届き、「土地情報の取り込み状況」の読み取りエラーに出る。拡張機能の直しが要る） |
| 目印が出ない | 送れていない（橙のバッジ）か、ログインが切れている。送れた物件にだけ付く |
| 「Dashboard にログインし直してください」 | Dashboard を開いてログインし直す |

## 終わったら（動作確認）
1. A の `unzip -l` で6ファイル（`estate-collector-0.2.0.zip`）。
2. C の手順で入れ替えた Chrome で、SUUMO と HOME'S の一覧を1ページずつ開いて、バッジに件数・物件に「新着」が出る。もう一度開くと「取得済み」になる。
3. 【① SQL】
   ```sql
   SELECT site, COUNT(*) FROM estate_listing GROUP BY site;
   SELECT staff_id, site, item_count, new_count, ext_version, error, created_at FROM estate_import_log ORDER BY id DESC LIMIT 5;
   ```
   SUUMO・HOME'S の行が増え、ext_version が 0.2.0。
4. 【① 画面】Master でシステム管理 →「土地情報の取り込み状況」を開き、サイト別・社員別に2の分が出る。Master 以外ではメニューに出ない。
5. 版の表示が 2.2.364。
- ⚠️ 確かめるときも、同じポータルを短い時間に何度も開かない（アットホームはテストの繰り返しでボット判定された）。

## 確かめたこと（ローカル）
すべて ① の PHP（`localhost:8080`）を通して確かめた。ポータルへは通信していない（各サイトの一覧を最初に1回だけ開いて保存した実物の HTML を、Playwright の route で返した）。
- **読み取り**（保存した HTML。`bk/estate/parse_saved_all.cjs`）：アットホーム 30／30・SUUMO 20／20・HOME'S 32／32（分譲3・仲介27・PR 枠2）。どれも価格・所在地・面積・物件名・URL の空は0（会社名は SUUMO で6件・HOME'S の PR 枠2件が空。サイトに出ていない）。総件数（2,493・787・1,285）も読める。
- **API**（`bk/estate/api364.cjs`。12項目すべて OK）：SUUMO 20件が新着→2回目 same 20・層A と層B に20行ずつ／HOME'S 32件が新着（区分 land 29・subdivision 3）／PR 枠で既にある物件を送っても項目は上書きせず same・履歴も増えない／HOME'S の値下げ／読み取りエラーの報告（reason が空は 400）／取り込みの状況は一般の権限で 403・Master で読めて件数がそろう。一般の権限でも取り込みは送れる。
- **拡張機能を入れたブラウザ**（`bk/estate/e2e364.cjs`。12項目すべて OK）：3サイトの一覧で新着 30・20・32 個の目印／DB で1件の価格を上げてから開き直すと、その1件が「値下げ」・残り19件が「取得済み」／カードの class を変えた（画面が変わった）SUUMO の一覧で読み取りエラーを1回報告・バッジは赤い「!」・開き直しても2回目は送らない／SUUMO の詳細ページでは送らない・目印も付けない／ポータルへの通信は開いたページだけ／今日の件数がサイト別にそろう。
- **画面**（Playwright・`localhost:3100`。`bk/estate/screen364.cjs`）：Master で KPI 5枚・サイト別3行・社員別（見出しで並べ替え）・読み取りエラーの行が出る。一般の権限では出ない。
- 禁止のコード（ページの移動・ポータルへの fetch・iframe・自動の再読み込み・タイマーでの送信）が無いことを grep で確かめた。拡張機能の fetch は background の `callApi`（自社の API）だけ。タイマーは Dashboard のページでログインを写す5秒ごとの処理だけ（v2.2.363 から）。
- テーブル定義書の原稿と実物の列が合うこと（`--check`）。型チェック（画面・②・拡張機能）。
- zip：WSL（Node 26.13）と Windows（Node 26.14）で `node build.mjs --zip` → 6ファイル・`unzip -t` でエラーなし。展開したフォルダを読み込んで v2.2.363 の通しのテストが通った。
- ローカルの DB には投入済み（update_log no 472・表2つ・メニュー・記事・定義書）。

## 決めたこと・判断したこと（2026-12-09）
- 直し（zip）と段階2を v2.2.364 にまとめる（利用者の指示）。
- **HOME'S の PR 枠**は項目が少ない（会社名・建ぺい率などが無い）。既にある物件を PR 枠で見たときは、見た日時だけ更新し、項目は上書きしない（空で上書きして「更新」と数えないため）。PR 枠でしか見ていない物件は `is_pr = 1` で入る。
- **区分**：SUUMO は物件名とタグ（「建築条件付土地」など）から、HOME'S は建築条件が「有」なら建築条件付、分譲の物件なら分譲地。
- **読み取りエラー**は、同じページは1日1回だけ報告する（拡張機能の中で日付を覚える）。認証の画面・検索の結果が0件のページ（サイトの総件数が0）は報告しない。送れなかった報告は貯めない。
- **目印**はサイトの見た目を変えるだけ（物件名の横に小さな札を足す）。クラス名は `ec-mark`（拡張機能の接頭辞）でサイトの CSS と重ならないようにした。
- 取り込みの状況の画面は Master だけ（画面・メニュー・② の3か所で同じ）。② だけの画面なので予備（POST）は無い。

## 次の版でやること
- 段階3：土地情報DB を探す画面（地図・エリア・価格・面積・区分で絞る）。
- 段階4：同じ土地をサイトをまたいでまとめる（名寄せ）・掲載終了の判定（しばらく見ていない物件を「要確認」に）。

## 学ぶべき知識（この版の作業から）
### Docker
1. Docker Desktop の WSL の統合では、`docker-desktop` という専用のディストリビューションが動いている（`wsl -l -v` に出る）。作業用の Ubuntu とは別物なので、そこに Node を入れたりしない。
2. コンテナの中のファイルはコンテナの OS 用。`node_modules` を Windows と WSL・コンテナで共有すると、esbuild のような OS ごとのバイナリが合わなくなる（ローカルの ② で `up -d --build -V` が要るのも同じ理由）。
3. テストで DB に SQL を流すときは `docker exec -i ... mariadb` に標準入力で渡す。パスワードはコンテナの環境変数（`$MARIADB_ROOT_PASSWORD`）のまま使い、`sh -c '...'` の一重引用符でホスト側に展開させない。

### Linux
1. GNU tar の `-a` は「拡張子を見て圧縮の方法（gzip・xz など）を選ぶ」だけで、zip は作れない。zip を作れるのは bsdtar（Windows・macOS の tar）。同じ `tar` という名前でも別物。
2. `unzip -l` は中身の一覧、`unzip -t` は壊れていないかの確認。配布物は作ったら必ず開いてみる。
3. `grep` の終了コードは「1件も一致しない」で 1 になる。「無いことを確かめる」grep（禁止のコードの確認など）では、1 が成功の意味になる。

### Express
1. 1つの機能の中で request を分ける（取り込み `estate_import`・報告 `estate_report_error`・状況 `estate_import_status`）。書き込みは POST でログインした人、読むだけの集計は GET で Master、と権限も request ごとに `register` の `auth` で決める。
2. 集計の SQL を `Promise.all` で並べて同時に投げると、6本でも1本ぶんに近い時間で返る（mysql2 のプールが別々の接続で流す）。
3. zod の `.pipe(z.string().min(1, '...'))` で「前処理（前後の空白を取る）のあとに空でないこと」を確かめ、エラーの文言をそのまま 400 で返せる。

### SQL
1. `INSERT ... ON DUPLICATE KEY UPDATE` は、一意キー（物件番号）がぶつかったら UPDATE になる。PR 枠のように項目が足りない行では、UPDATE する列を「見た日時」だけに絞って上書きを防いだ。
2. `SUM(status = 'active')` は、条件が真なら 1・偽なら 0 として足すので、1本の `GROUP BY` で状態ごとの件数を同時に数えられる。
3. `GROUP_CONCAT(DISTINCT site ORDER BY site)` で、社員ごとに見たサイトを「homes,suumo」のように1列にまとめられる。

### React（拡張機能の側）
1. content script はページの DOM を読めるが、ページの JavaScript とは別の世界で動く。目印の CSS はページに `<style>` を1回だけ足し、クラスに接頭辞（`ec-mark`）を付けてサイトの CSS と混ざらないようにした（Dashboard の `<style>` と接頭辞の決まりと同じ考え方）。
2. `MutationObserver` でページの描き直しを見て、落ち着いてから（1.5 秒）読み直す。サイトが描き直して目印が消えても、覚えておいた結果で付け直す。同じ目印が付いていれば触らない（自分の変更でまた描き直しが起きる繰り返しを防ぐ）。
3. `chrome.runtime.sendMessage` は Promise を返し、background の応答（物件ごとの new／updated／same）を content script で受け取れる。応答が返る前に URL が変わったら、古いページの結果は使わない。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 何か |
|---|---|---|
| backend-express/src/features/estateDb/ | **status.ts**（新規） | 関数 runEstateReportError（読み取りエラーの報告）・runEstateImportStatus（取り込みの状況）。STAFF_DAYS |
| 〃 | **sites.ts** | SUUMO・HOME'S の層A（SiteAdapter の suumo・homes）。共通の upsert に partial（PR 枠は見た日時だけ）。SiteAdapter.isPartial |
| 〃 | **import.ts** | 項目の少ない表示（PR 枠）で既にある物件は same（upsertListing の partial） |
| backend-express/src/gateway/ | **registry.ts** | request `estate_report_error`（POST・staff）・`estate_import_status`（GET・master）の登録 |
| backend/src/core/ | **express_proxy.php** | 2つの request を expressProxyRequests()・expressProxyExclusive() に |
| 〃 | **db.php** | `estate_import_status` を GET_ALLOWED_REQUESTS に |
| frontend/src/components/header/system/ | **EstateImportStatus.tsx**（新規） | 画面「土地情報の取り込み状況」（接頭辞 eis_） |
| frontend/src/components/header/ | **headerScreens.tsx** | /estateImportStatus（Master だけ） |
| frontend/src/components/menu/ | **menuDefaults.ts** | システム管理に estateImportStatus（admin） |
| frontend/src/components/guide/ | **guideScreens.ts** | GUIDE_SCREENS に「土地情報の取り込み状況」 |
| estate-collector/static/ | **manifest.json** | 0.2.0。SUUMO・HOME'S の一覧で動く（SUUMO の詳細 nc_ は除く）・host_permissions |
| estate-collector/src/parsers/ | **suumo.ts**・**homes.ts**（新規）・athome.ts・index.ts | SUUMO・HOME'S の読み取り（suumo-1・homes-1）。3サイトとも目印を付ける要素と総件数（totalHits）を返す |
| estate-collector/src/content/ | **marks.ts**（新規）・listing.ts | 関数 applyMarks。② の応答で目印を付け、描き直されても付け直す |
| estate-collector/src/ | **background.ts** | callApi（fetch をまとめた）・reportError（読み取りエラーを同じページは1日1回） |
| estate-collector/src/shared/ | types.ts・health.ts・store.ts | ParseResult.marks・totalHits／readTotal（総件数0は故障にしない）／Store.reported |
| estate-collector/src/popup/ | popup.ts | SITE_LABEL を types から |
| estate-collector/ | **zip.mjs**（新規）・build.mjs | 配布の zip を Node だけで作る |
| backend/scripts/sql/ | **2026-12-09_update_log_2.2.364.sql**（新規） | update_log・表2つ・左のメニュー・業務ガイド・定義書 |
| backend/scripts/tabledef/tables/ | **estate_suumo.md・estate_homes.md**（新規）・estate_import_log.md | 定義書の原稿（estate_import_log は error 列と書く処理・読む画面の説明） |
| backend/scripts/guide/articles/common/ | **screen-275.md**「土地情報DBの拡張機能」・**screen-276.md**「土地情報の取り込み状況」（新規）・screen-105.md「ヘッダーのメニュー」 | 業務ガイド（新しい2本。「ヘッダーのメニュー」は見られる人の一覧と関係する記事に足した） |
| frontend/src/utils/ | **version.ts** | newVersion 2.2.364 |

## 業務ガイドの記事
- 「**土地情報DBの拡張機能**」（新規・全事業共通）：取り込めるページ、入れ方（パソコンごとに1回）、毎日の使い方（新着順で見る・目印の意味）、アイコンの色と困ったとき、認証の画面、社内のルールの確認。
- 「**土地情報の取り込み状況**」（新規・全事業共通）：画面の見方（カード・サイト別・社員別・読み取りエラー）と注意。
- 「**ヘッダーのメニュー**」：「見られる人」の管理者だけの項目に「土地情報の取り込み状況」、関係する記事に足した。

## テーブル定義書
- **estate_suumo**・**estate_homes**（新規）。
- **estate_import_log**：error 列（読み取りエラーの内容）、item_count（エラーの行では読めた件数）、書く処理と読む画面の説明。

## 変更したコード（レビュー用）

### backend-express/src/features/estateDb/status.ts（新規）
```ts
/**
 * v2.2.364 土地情報DB：読み取りエラーの報告（estate_report_error）と、取り込みの状況（estate_import_status）。
 *
 * 読み取りエラーは、拡張機能が「一覧ページなのに0件」「必須の項目が半分以上取れない」ときに送る（サイトの画面が変わった合図）。
 * 取り込みの記録（estate_import_log）に error 付きで1行入れる。⚠️ 同じページは拡張機能が1日1回に絞っている。
 */
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { execute, query } from '../../db/pool';
import type { AuthenticatedStaff } from '../../types/staff';
import type { EstateResult } from './import';
import { SITES, type Site } from './sites';

const jst = (offsetDays = 0): string =>
  new Date(Date.now() + 9 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 19).replace('T', ' ');

const text = (max: number) =>
  z.preprocess((v) => (v === null || v === undefined ? '' : String(v).trim().slice(0, max)), z.string());

const reportSchema = z.object({
  site: z.enum(SITES, { message: 'site が正しくありません' }),
  pageUrl: text(1000),
  extVersion: text(20),
  parserVersion: text(20),
  count: z.coerce.number().int().min(0).catch(0),
  reason: text(500).pipe(z.string().min(1, 'reason がありません')),
});

export const runEstateReportError = async (staff: AuthenticatedStaff, body: unknown): Promise<EstateResult> => {
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) return { httpStatus: 400, body: { status: 'error', message: parsed.error.issues[0]?.message ?? '入力が正しくありません。' } };
  const r = parsed.data;
  await execute(
    `INSERT INTO estate_import_log (staff_id, site, page_url, item_count, new_count, updated_count, ext_version, parser_version, error, created_at)
     VALUES (?, ?, ?, ?, 0, 0, ?, ?, ?, ?)`,
    [staff.id, r.site, r.pageUrl, r.count, r.extVersion, r.parserVersion, r.reason, jst()],
  );
  return { httpStatus: 200, body: { status: 'success' } };
};

/** 社員別の件数を数える日数 */
export const STAFF_DAYS = 30;
/** 読み取りエラーの一覧の上限 */
const ERROR_LIMIT = 50;

interface SiteRow extends RowDataPacket {
  site: Site;
  total: number;
  active: number;
  check_count: number;
  new_today: number;
  last_seen: string | null;
}
interface CountRow extends RowDataPacket {
  site: Site;
  n: number;
}
interface StaffRow extends RowDataPacket {
  staff_id: number | null;
  staff_name: string | null;
  pages: number;
  items: number;
  new_items: number;
  sites: string | null;
  last_at: string;
}
interface ErrorRow extends RowDataPacket {
  id: number;
  created_at: string;
  staff_name: string | null;
  site: Site;
  page_url: string;
  item_count: number;
  ext_version: string;
  parser_version: string;
  error: string;
}

/** 取り込みの状況（GET・Master）。サイト別の件数・社員別（直近30日）・読み取りエラー（新しい順に50件） */
export const runEstateImportStatus = async () => {
  const today = `${jst().slice(0, 10)} 00:00:00`;
  const weekAgo = jst(-7);
  const staffFrom = jst(-STAFF_DAYS);

  const [siteRows, downRows, todayPages, staffRows, errorRows, errorWeek] = await Promise.all([
    query<SiteRow>(
      `SELECT site, COUNT(*) AS total, SUM(status = 'active') AS active, SUM(status = 'check') AS check_count,
              SUM(first_seen_at >= ?) AS new_today, MAX(last_seen_at) AS last_seen
         FROM estate_listing GROUP BY site`,
      [today],
    ),
    query<CountRow>(
      `SELECT l.site, COUNT(*) AS n FROM estate_listing_history h JOIN estate_listing l ON l.id = h.listing_id
        WHERE h.change_type = 'price_down' AND h.created_at >= ? GROUP BY l.site`,
      [weekAgo],
    ),
    query<CountRow>('SELECT site, COUNT(*) AS n FROM estate_import_log WHERE error IS NULL AND created_at >= ? GROUP BY site', [today]),
    query<StaffRow>(
      `SELECT g.staff_id, MAX(s.name) AS staff_name, COUNT(*) AS pages, SUM(g.item_count) AS items, SUM(g.new_count) AS new_items,
              GROUP_CONCAT(DISTINCT g.site ORDER BY g.site) AS sites, MAX(g.created_at) AS last_at
         FROM estate_import_log g LEFT JOIN staff s ON s.id = g.staff_id
        WHERE g.error IS NULL AND g.created_at >= ?
        GROUP BY g.staff_id ORDER BY items DESC`,
      [staffFrom],
    ),
    query<ErrorRow>(
      `SELECT g.id, g.created_at, s.name AS staff_name, g.site, g.page_url, g.item_count, g.ext_version, g.parser_version, g.error
         FROM estate_import_log g LEFT JOIN staff s ON s.id = g.staff_id
        WHERE g.error IS NOT NULL ORDER BY g.id DESC LIMIT ${ERROR_LIMIT}`,
    ),
    query<RowDataPacket & { n: number }>('SELECT COUNT(*) AS n FROM estate_import_log WHERE error IS NOT NULL AND created_at >= ?', [weekAgo]),
  ]);

  const countOf = (rows: CountRow[], site: Site) => Number(rows.find((r) => r.site === site)?.n ?? 0);
  const sites = SITES.map((site) => {
    const r = siteRows.find((x) => x.site === site);
    return {
      site,
      total: Number(r?.total ?? 0),
      active: Number(r?.active ?? 0),
      check: Number(r?.check_count ?? 0),
      newToday: Number(r?.new_today ?? 0),
      priceDownWeek: countOf(downRows, site),
      pagesToday: countOf(todayPages, site),
      lastSeen: r?.last_seen ?? null,
    };
  });
  const sum = (key: 'active' | 'newToday' | 'priceDownWeek' | 'check') => sites.reduce((n, s) => n + s[key], 0);

  return {
    status: 'ok',
    staffDays: STAFF_DAYS,
    kpi: { active: sum('active'), newToday: sum('newToday'), priceDownWeek: sum('priceDownWeek'), check: sum('check'), errorsWeek: Number(errorWeek[0]?.n ?? 0) },
    sites,
    staff: staffRows.map((r) => ({
      staffId: r.staff_id,
      name: r.staff_name ?? '（不明）',
      pages: Number(r.pages),
      items: Number(r.items),
      newItems: Number(r.new_items),
      sites: r.sites ? r.sites.split(',') : [],
      lastAt: r.last_at,
    })),
    errors: errorRows.map((r) => ({
      id: r.id, createdAt: r.created_at, staffName: r.staff_name ?? '（不明）', site: r.site, pageUrl: r.page_url,
      count: Number(r.item_count), extVersion: r.ext_version, parserVersion: r.parser_version, error: r.error,
    })),
  };
};
```

### backend-express/src/features/estateDb/sites.ts（全文）
```ts
/**
 * v2.2.363 土地情報DB：サイトごとの層A（ポータル別の表）への書き込み。v2.2.364 SUUMO・HOME'S を足した。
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
  /**
   * 項目の少ない表示（HOME'S の PR 枠）か。true なら、既にある物件は見た日時だけを更新し、項目は上書きしない
   * （少ない項目で上書きすると、空になった項目が「変化」として履歴に残るため）。
   */
  isPartial?(item: EstateItem): boolean;
}

const field = (item: EstateItem, key: string, max: number): string => {
  const v = item.siteFields[key];
  return v === undefined || v === null ? '' : String(v).trim().slice(0, max);
};
const flag = (item: EstateItem, key: string): number => (item.siteFields[key] === true ? 1 : 0);

/**
 * 層A の表へ1行書く。columns と values は同じ順。listing_no・raw・日時・社員は共通で足す。
 * ⚠️ partial のときは、既にある行の項目を変えず、見た日時と社員だけを更新する。
 */
const upsert = async (
  tx: Tx, table: string, item: EstateItem, staffId: number, now: string,
  columns: readonly string[], values: ReadonlyArray<string | number>, partial = false,
): Promise<void> => {
  const all = ['listing_no', ...columns, 'raw', 'first_seen_at', 'last_seen_at', 'last_seen_staff_id'];
  const updates = [...(partial ? [] : [...columns, 'raw']), 'last_seen_at', 'last_seen_staff_id'];
  await tx.execute(
    `INSERT INTO ${table} (${all.join(', ')}) VALUES (${all.map(() => '?').join(', ')})
     ON DUPLICATE KEY UPDATE ${updates.map((c) => `${c} = VALUES(${c})`).join(', ')}`,
    [item.siteListingId, ...values, JSON.stringify(item.raw), now, now, staffId],
  );
};

/** アットホーム（表 estate_athome）。siteFields：cardKind・privateRoadArea・optimalUse・ratioText・newMark・houseCount・moveDate */
const athome: SiteAdapter = {
  upsertSiteRow: (tx, item, staffId, now) =>
    upsert(tx, 'estate_athome', item, staffId, now,
      ['url', 'card_kind', 'title', 'type_tag', 'price_text', 'land_area_text', 'private_road_area', 'optimal_use', 'ratio_text',
        'address', 'access', 'tsubo_price_text', 'rights', 'company', 'new_mark', 'house_count', 'move_date'],
      [item.url, field(item, 'cardKind', 10), item.title, item.propertyType, item.priceText, item.landAreaText,
        field(item, 'privateRoadArea', 100), field(item, 'optimalUse', 100), field(item, 'ratioText', 50),
        item.addressRaw, item.access, item.tsuboPriceText, item.rights, item.company,
        flag(item, 'newMark'), field(item, 'houseCount', 20), field(item, 'moveDate', 50)]),
  // 分譲業者のカード（nyuko）で建築条件の無いものは「分譲」
  propertyType(item) {
    const type = classifyPropertyType(item.propertyType);
    return type !== 'conditional' && field(item, 'cardKind', 10) === 'nyuko' ? 'subdivision' : type;
  },
};

/** SUUMO（表 estate_suumo）。siteFields：landAreaKind・osusume。種別は物件名から決める（一覧は土地だけ） */
const suumo: SiteAdapter = {
  upsertSiteRow: (tx, item, staffId, now) =>
    upsert(tx, 'estate_suumo', item, staffId, now,
      ['url', 'title', 'price_text', 'address', 'access', 'land_area_text', 'land_area_kind', 'tsubo_price_text', 'ratio_text', 'company', 'osusume'],
      [item.url, item.title, item.priceText, item.addressRaw, item.access, item.landAreaText, field(item, 'landAreaKind', 10),
        item.tsuboPriceText, item.coverageText, item.company, flag(item, 'osusume')]),
  propertyType: (item) => classifyPropertyType(`${item.propertyType} ${item.title}`),
};

/** HOME'S（表 estate_homes）。siteFields：idKind・isBunjo・tsuboText・lotsText・features・isPr */
const homes: SiteAdapter = {
  upsertSiteRow: (tx, item, staffId, now) =>
    upsert(tx, 'estate_homes', item, staffId, now,
      ['id_kind', 'url', 'title', 'type_text', 'is_bunjo', 'price_text', 'access', 'address', 'land_area_text', 'tsubo_text', 'ratio_text',
        'use_district', 'building_condition', 'current_status', 'transaction_type', 'lots_text', 'features', 'company', 'is_pr'],
      [field(item, 'idKind', 10), item.url, item.title, item.propertyType, flag(item, 'isBunjo'), item.priceText, item.access, item.addressRaw,
        item.landAreaText, field(item, 'tsuboText', 100), item.coverageText, item.useDistrict, item.buildingCondition, item.currentStatus,
        item.transactionType, field(item, 'lotsText', 100), field(item, 'features', 500), item.company, flag(item, 'isPr')],
      homes.isPartial?.(item)),
  // 建築条件が「有」なら建築条件付き、分譲の物件は分譲
  propertyType(item) {
    if (/^有/.test(item.buildingCondition)) return 'conditional';
    if (item.siteFields.isBunjo === true) return 'subdivision';
    return classifyPropertyType(`${item.propertyType} ${item.title}`);
  },
  isPartial: (item) => item.siteFields.isPr === true,
};

export const SITE_ADAPTERS = { athome, suumo, homes } as const;
export type Site = keyof typeof SITE_ADAPTERS;
export const SITES = Object.keys(SITE_ADAPTERS) as [Site, ...Site[]];
```

### backend-express/src/features/estateDb/import.ts（全文）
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

/**
 * 層B に1件書き、変化を履歴に残す。
 * ⚠️ partial（HOME'S の PR 枠など項目の少ない表示）で既にある物件は、見た日時だけを更新する（項目の比べ・履歴はしない）。
 */
const upsertListing = async (
  tx: Tx, site: Site, siteListingId: string, row: CommonRow, staffId: number, now: string, partial: boolean,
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
  if (partial) {
    await tx.execute('UPDATE estate_listing SET last_seen_at = ?, last_seen_staff_id = ? WHERE id = ?', [now, staffId, existing.id]);
    return { id: siteListingId, result: 'same', priceDown: false };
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
      const partial = adapter.isPartial?.(item) ?? false;
      out.push(await upsertListing(tx, site, item.siteListingId, toCommon(site, item, prefHint), staff.id, now, partial));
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

### frontend/src/components/header/system/EstateImportStatus.tsx（新規）
```tsx
import React, { useMemo, useState } from 'react';
import { useGatewayGet } from '../../../shared/hooks/useGatewayGet';

/**
 * 土地情報の取り込み状況（v2.2.364 新規）。ヘッダーの「システム管理 → 土地情報の取り込み状況」（⚠️ Master だけ。headerScreens.tsx）。
 *
 * ─────────────────────────────────────────────
 *   ② estate_import_status（GET。backend-express/src/features/estateDb/status.ts）で読む。⚠️ ② も Master だけに絞っている。
 *   書くのは Chrome の拡張機能 estate-collector/（社員がポータルの土地の一覧を開いたときに、そのページの物件を送る）。
 *
 * ⚠️ 読み取りエラーは「拡張機能の直しが要る合図」（一覧なのに0件・必須の項目が半分以上取れない）。同じページは1日1回だけ届く。
 * ⚠️ ② だけの画面なので予備（POST）は無い。届かないときは「読み込めません」と出す。
 * ⚠️ 見た目は GoogleReview.tsx・SyncLog.tsx に合わせている（接頭辞 eis_）。⚠️ 閉じるボタンは無い（ページ。HeaderPage.tsx）。
 * ─────────────────────────────────────────────
 */

type Site = 'athome' | 'suumo' | 'homes';
const SITE_LABEL: Record<Site, string> = { athome: 'アットホーム', suumo: 'SUUMO', homes: "HOME'S" };
const siteLabel = (s: string) => SITE_LABEL[s as Site] ?? s;

interface SiteStat {
    site: Site;
    total: number;
    active: number;
    check: number;
    newToday: number;
    priceDownWeek: number;
    pagesToday: number;
    lastSeen: string | null;
}
interface StaffStat {
    staffId: number | null;
    name: string;
    pages: number;
    items: number;
    newItems: number;
    sites: string[];
    lastAt: string;
}
interface ErrorRow {
    id: number;
    createdAt: string;
    staffName: string;
    site: Site;
    pageUrl: string;
    count: number;
    extVersion: string;
    parserVersion: string;
    error: string;
}
interface StatusData {
    status: 'ok';
    staffDays: number;
    kpi: { active: number; newToday: number; priceDownWeek: number; check: number; errorsWeek: number };
    sites: SiteStat[];
    staff: StaffStat[];
    errors: ErrorRow[];
}

type StaffKey = 'name' | 'pages' | 'items' | 'newItems' | 'lastAt';
const NO_PARAMS = {};

const EstateImportStatus = () => {
    const { data, loading, error } = useGatewayGet<StatusData>('estate_import_status', NO_PARAMS);
    const [sort, setSort] = useState<{ key: StaffKey; dir: 'asc' | 'desc' }>({ key: 'items', dir: 'desc' });

    const staff = useMemo(() => {
        const dir = sort.dir === 'asc' ? 1 : -1;
        return [...(data?.staff ?? [])].sort((a, b) => {
            const av = a[sort.key];
            const bv = b[sort.key];
            return (typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv), 'ja')) * dir;
        });
    }, [data, sort]);

    const th = (label: string, key: StaffKey, numeric = false) => {
        const active = sort.key === key;
        return (
            <th className={`eis_th eis_th_sort${numeric ? ' eis_num' : ''}`} title="クリックで並べ替え"
                onClick={() => setSort((s) => (active ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'name' ? 'asc' : 'desc' }))}>
                {label}<span className={`eis_sort_icon${active ? ' is_active' : ''}`}>{active ? (sort.dir === 'asc' ? '▲' : '▼') : '⇅'}</span>
            </th>
        );
    };

    const kpi = (label: string, value: number, tone?: 'bad' | 'warn') => (
        <div className="eis_kpi_card">
            <div className="eis_kpi_label">{label}</div>
            <div className={`eis_kpi_value${tone && value > 0 ? ` is_${tone}` : ''}`}>{value.toLocaleString()}</div>
        </div>
    );

    return (
        <div className="eis_wrap">
            <style>{`
                .eis_wrap { font-size: 13px; color: #1f2937; height: 100%; display: flex; flex-direction: column;
                            padding: 12px 40px 20px; box-sizing: border-box; overflow: auto; }
                .eis_inner { width: 100%; max-width: 1500px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
                .eis_note { font-size: 11px; color: #6b7280; }
                .eis_h { font-size: 13px; font-weight: 700; color: #374151; margin: 4px 0 0; }
                .eis_kpi { display: flex; gap: 10px; flex-wrap: wrap; }
                .eis_kpi_card { flex: 1 1 130px; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; }
                .eis_kpi_label { font-size: 11px; color: #6b7280; }
                .eis_kpi_value { font-size: 20px; font-weight: 700; line-height: 1.2; font-variant-numeric: tabular-nums; }
                .eis_kpi_value.is_bad { color: #b91c1c; }
                .eis_kpi_value.is_warn { color: #b45309; }
                .eis_caution { font-size: 11px; color: #92400e; line-height: 1.8; background: #fffbeb; border: 1px solid #fde68a;
                               border-radius: 8px; padding: 8px 12px; }
                .eis_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; }
                .eis_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; max-height: 420px; }
                .eis_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
                .eis_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb;
                          padding: 9px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
                .eis_th_sort { cursor: pointer; user-select: none; }
                .eis_th_sort:hover { background: #eef2f7; }
                .eis_sort_icon { margin-left: 6px; font-size: 10px; color: #cbd5e1; }
                .eis_sort_icon.is_active { color: #2563eb; }
                .eis_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
                .eis_row:hover > .eis_td { background: #f8fafc; }
                .eis_num { white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; }
                .eis_time { white-space: nowrap; font-variant-numeric: tabular-nums; }
                .eis_url { font-size: 11px; color: #1d4ed8; overflow-wrap: anywhere; }
                .eis_sub { font-size: 11px; color: #9ca3af; }
                .eis_bad { color: #b91c1c; font-weight: 700; }
                .eis_empty { text-align: center; color: #9ca3af; padding: 24px 0; }
                @media (max-width: 900px) { .eis_wrap { padding: 12px 16px 16px; } }
            `}</style>

            <div className="eis_inner">
                <div className="eis_note">
                    社員が Chrome の拡張機能「土地情報DB 取り込み」を入れてアットホーム・SUUMO・HOME'S の土地の一覧を開いたときに、
                    そのページの物件が取り込まれます。サイト別の件数・社員別の取り込み・読み取りエラーを見る画面です（管理者だけ）。
                </div>

                {loading && <div className="eis_note">読み込み中…</div>}
                {error !== '' && <div className="eis_error" role="alert">取り込み状況を読み込めません。（{error}）</div>}

                {data && (
                    <>
                        <div className="eis_kpi">
                            {kpi('掲載中の物件', data.kpi.active)}
                            {kpi('今日の新着', data.kpi.newToday)}
                            {kpi('この7日の値下げ', data.kpi.priceDownWeek, 'warn')}
                            {kpi('要確認', data.kpi.check, 'warn')}
                            {kpi('この7日の読み取りエラー', data.kpi.errorsWeek, 'bad')}
                        </div>

                        <div className="eis_h">サイト別</div>
                        <div className="eis_table_wrap">
                            <table className="eis_table">
                                <thead>
                                    <tr>
                                        <th className="eis_th">サイト</th>
                                        <th className="eis_th eis_num">物件（全体）</th>
                                        <th className="eis_th eis_num">掲載中</th>
                                        <th className="eis_th eis_num">要確認</th>
                                        <th className="eis_th eis_num">今日の新着</th>
                                        <th className="eis_th eis_num">この7日の値下げ</th>
                                        <th className="eis_th eis_num">今日開かれたページ</th>
                                        <th className="eis_th">最後に取り込んだ日時</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.sites.map((s) => (
                                        <tr key={s.site} className="eis_row">
                                            <td className="eis_td">{siteLabel(s.site)}</td>
                                            <td className="eis_td eis_num">{s.total.toLocaleString()}</td>
                                            <td className="eis_td eis_num">{s.active.toLocaleString()}</td>
                                            <td className="eis_td eis_num">{s.check.toLocaleString()}</td>
                                            <td className="eis_td eis_num">{s.newToday.toLocaleString()}</td>
                                            <td className="eis_td eis_num">{s.priceDownWeek.toLocaleString()}</td>
                                            <td className="eis_td eis_num">{s.pagesToday.toLocaleString()}</td>
                                            <td className="eis_td eis_time">{s.lastSeen ?? <span className="eis_sub">まだありません</span>}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="eis_h">社員別（直近{data.staffDays}日）</div>
                        <div className="eis_table_wrap">
                            <table className="eis_table">
                                <thead>
                                    <tr>
                                        {th('社員', 'name')}
                                        <th className="eis_th">見たサイト</th>
                                        {th('開いたページ', 'pages', true)}
                                        {th('取り込んだ物件（のべ）', 'items', true)}
                                        {th('新着', 'newItems', true)}
                                        {th('最後に開いた日時', 'lastAt')}
                                    </tr>
                                </thead>
                                <tbody>
                                    {staff.length === 0 && <tr><td className="eis_td eis_empty" colSpan={6}>この期間の取り込みはありません</td></tr>}
                                    {staff.map((s) => (
                                        <tr key={s.staffId ?? s.name} className="eis_row">
                                            <td className="eis_td">{s.name}</td>
                                            <td className="eis_td">{s.sites.map(siteLabel).join('・')}</td>
                                            <td className="eis_td eis_num">{s.pages.toLocaleString()}</td>
                                            <td className="eis_td eis_num">{s.items.toLocaleString()}</td>
                                            <td className="eis_td eis_num">{s.newItems.toLocaleString()}</td>
                                            <td className="eis_td eis_time">{s.lastAt}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="eis_h">読み取りエラー（新しい順に50件）</div>
                        <div className="eis_caution">
                            一覧ページなのに物件を1件も読めない、または必須の項目（物件番号・価格・所在地）が半分以上取れないときに届きます。
                            同じサイトで続くときは、サイトの画面が変わった可能性があります（拡張機能の直しが要ります）。サイトの認証の画面は届きません。
                        </div>
                        <div className="eis_table_wrap">
                            <table className="eis_table">
                                <thead>
                                    <tr>
                                        <th className="eis_th">日時</th>
                                        <th className="eis_th">サイト</th>
                                        <th className="eis_th">社員</th>
                                        <th className="eis_th">内容</th>
                                        <th className="eis_th eis_num">読めた件数</th>
                                        <th className="eis_th">版</th>
                                        <th className="eis_th">ページ</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.errors.length === 0 && <tr><td className="eis_td eis_empty" colSpan={7}>読み取りエラーはありません</td></tr>}
                                    {data.errors.map((e) => (
                                        <tr key={e.id} className="eis_row">
                                            <td className="eis_td eis_time">{e.createdAt}</td>
                                            <td className="eis_td">{siteLabel(e.site)}</td>
                                            <td className="eis_td">{e.staffName}</td>
                                            <td className="eis_td eis_bad">{e.error}</td>
                                            <td className="eis_td eis_num">{e.count.toLocaleString()}</td>
                                            <td className="eis_td eis_time">{e.extVersion}<div className="eis_sub">{e.parserVersion}</div></td>
                                            <td className="eis_td"><a className="eis_url" href={e.pageUrl} target="_blank" rel="noopener noreferrer">{e.pageUrl}</a></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default EstateImportStatus;
```

### estate-collector/static/manifest.json（全文）
```json
{
  "manifest_version": 3,
  "name": "土地情報DB 取り込み",
  "version": "0.2.0",
  "description": "社員が開いたポータル（アットホーム・SUUMO・HOME'S）の土地の一覧ページに表示されている物件を、社内の Dashboard（土地情報DB）へ送ります。自動では動きません。",
  "permissions": ["storage"],
  "host_permissions": [
    "https://www.athome.co.jp/*",
    "https://suumo.jp/*",
    "https://www.homes.co.jp/*",
    "https://khg-marketing.info/dashboard/*",
    "http://localhost:8080/*",
    "http://localhost:3000/*",
    "http://localhost:3100/*"
  ],
  "background": { "service_worker": "background.js" },
  "action": { "default_title": "土地情報DB 取り込み", "default_popup": "popup.html" },
  "content_scripts": [
    {
      "matches": [
        "https://www.athome.co.jp/tochi/*/list/*",
        "https://suumo.jp/tochi/*/sc_*",
        "https://suumo.jp/jj/bukken/ichiran/JJ010FJ001/*",
        "https://www.homes.co.jp/tochi/*/list/*"
      ],
      "exclude_matches": ["https://suumo.jp/tochi/*/nc_*"],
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

### estate-collector/src/parsers/suumo.ts（新規）
```ts
/**
 * SUUMO の土地の一覧を読む（v2.2.364）。
 *   https://suumo.jp/tochi/<県>/sc_<市>/（ページ送りは ?page=2）と https://suumo.jp/jj/bukken/ichiran/JJ010FJ001/?…
 * ⚠️ サイトの画面が変わったら、直すのはこのファイルだけ。読み方を変えたら PARSER_VERSION を上げる。
 *
 * 物件カード：.property_unit（おすすめ枠は property_unit--osusume）
 * 物件番号：見出しのリンク（…/nc_<番号>/）。予備に input.js-clipkey（<番号>_030）
 * 項目：カード内の dl ごとに dt（見出し）と dd（値）。物件名・販売価格・所在地・沿線・駅・土地面積・坪単価・建ぺい率・容積率
 * 種別：見出しの上のタグ（.property_unit-pcts。「建築条件付土地」など）
 * 会社名：.shopmore-title（無いカードがある。無ければ空）
 */
import { readTotal } from '../shared/health';
import { emptyItem, type ListingItem, type ParseResult, type SiteParser } from '../shared/types';

const PARSER_VERSION = 'suumo-1';
const ORIGIN = 'https://suumo.jp';

const text = (el: Element | null | undefined): string => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

const listingIdOf = (card: Element): string => {
  const href = card.querySelector('.property_unit-title a')?.getAttribute('href') ?? '';
  const fromHref = href.match(/\/nc_(\d+)\//)?.[1];
  if (fromHref) return fromHref;
  const clip = (card.querySelector('input.js-clipkey') as HTMLInputElement | null)?.value ?? '';
  return clip.match(/^(\d+)_/)?.[1] ?? '';
};

const parseCard = (card: Element): ListingItem | null => {
  const id = listingIdOf(card);
  if (!id) return null;
  const item = emptyItem(id);
  const raw: Record<string, string> = {};

  for (const dl of card.querySelectorAll('dl')) {
    const label = text(dl.querySelector('dt'));
    if (label) raw[label] = text(dl.querySelector('dd'));
  }
  const tags = [...card.querySelectorAll('.property_unit-pcts li')].map(text).filter(Boolean);
  raw['タグ'] = tags.join(' ');

  const href = card.querySelector('.property_unit-title a')?.getAttribute('href') ?? '';
  item.url = href ? new URL(href, ORIGIN).href.split(/[?#]/)[0] : '';
  // 「物件名」の dl が無いカードは見出しの文言
  item.title = raw['物件名'] || text(card.querySelector('.property_unit-title'));
  item.propertyType = tags.filter((t) => /土地|売地|宅地|分譲/.test(t)).join(' ') || '土地';
  item.priceText = raw['販売価格'] ?? '';
  item.addressRaw = raw['所在地'] ?? '';
  item.access = raw['沿線・駅'] ?? '';
  item.landAreaText = raw['土地面積'] ?? '';
  item.tsuboPriceText = raw['坪単価'] ?? '';
  item.coverageText = raw['建ぺい率・容積率'] ?? '';
  item.company = text(card.querySelector('.shopmore-title'));
  raw['会社名'] = item.company;

  item.siteFields = {
    landAreaKind: item.landAreaText.match(/登記|実測/)?.[0] ?? '',
    osusume: card.classList.contains('property_unit--osusume'),
  };
  item.raw = raw;
  return item;
};

export const suumoParser: SiteParser = {
  site: 'suumo',
  parserVersion: PARSER_VERSION,
  parse(doc: Document): ParseResult {
    const cards = [...doc.querySelectorAll('.property_unit')];
    const items: ListingItem[] = [];
    const marks = new Map<string, Element>();
    for (const card of cards) {
      const item = parseCard(card);
      if (!item) continue;
      items.push(item);
      const title = card.querySelector('.property_unit-title');
      if (title) marks.set(item.siteListingId, title);
    }
    return { cardCount: cards.length, items, marks, totalHits: readTotal(doc, '.pagination_set-hit') };
  },
};
```

### estate-collector/src/parsers/homes.ts（新規）
```ts
/**
 * HOME'S の土地の一覧（https://www.homes.co.jp/tochi/<県>/<市>/list/。ページ送りは ?page=2）を読む（v2.2.364）。
 * ⚠️ サイトの画面が変わったら、直すのはこのファイルだけ。読み方を変えたら PARSER_VERSION を上げる。
 *
 * 形が3種類ある。
 * 1. 分譲の物件（.mod-mergeBuilding--sale で .bStatus＝分譲）：上の表 table.verticalTable に価格・土地面積も入っている。会社名は dl.realtor dt.name
 * 2. 仲介の物件（.bStatus が無い）：上の表は交通／所在地・現況・建築条件。価格・面積は下の表の tr.raSpecRow（1行＝1物件）。
 *    会社名は .memberName の（）の中。キーワードは次の行の .relatedKeywordsData
 * 3. PR 枠（.prg-kksBukken）：価格・所在地・交通・土地面積だけ。ほかの物件と重なることが多い（同じ物件番号ならそちらを使う）
 * 物件番号：BSale_<番号>／BKodate_<番号> の数字（PR 枠のリンク b-<番号> と同じ数字）。種類は idKind に残す。
 * ⚠️ 見出しにゼロ幅の空白が入っている（「販売区画​/​総区画」）。取り除いてから比べる。
 */
import { readTotal } from '../shared/health';
import { emptyItem, type ListingItem, type ParseResult, type SiteParser } from '../shared/types';

const PARSER_VERSION = 'homes-1';

const clean = (s: string | null | undefined): string => (s ?? '').replace(/[​‌‍﻿]/g, '').replace(/\s+/g, ' ').trim();
const text = (el: Element | null | undefined): string => clean(el?.textContent);

/** <br> とブロック要素で区切った行（「交通／所在地」のセルは最後の行が所在地） */
const linesOf = (el: Element | null | undefined): string[] => {
  if (!el) return [];
  const lines: string[] = [];
  let current = '';
  const flush = () => { lines.push(current); current = ''; };
  const walk = (node: Node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) current += child.textContent ?? '';
      else if (child.nodeName === 'BR') flush();
      else {
        const block = /^(P|DIV|LI|UL|DD|DT)$/.test(child.nodeName);
        if (block) flush();
        walk(child);
        if (block) flush();
      }
    }
  };
  walk(el);
  flush();
  return lines.map(clean).filter(Boolean);
};

/** table.verticalTable の見出しと値（1行に2組ある行もある） */
const verticalTable = (root: Element): { pairs: Record<string, string>; cells: Record<string, Element> } => {
  const pairs: Record<string, string> = {};
  const cells: Record<string, Element> = {};
  for (const th of root.querySelectorAll('table.verticalTable th')) {
    const td = th.nextElementSibling;
    const label = text(th).replace(/\s/g, '');
    if (!label || td?.tagName !== 'TD') continue;
    pairs[label] = text(td);
    cells[label] = td;
  }
  return { pairs, cells };
};

const splitId = (value: string): { kind: string; no: string } => {
  const m = value.match(/(BSale|BKodate)_(\d+)/);
  return m ? { kind: m[1], no: m[2] } : { kind: '', no: '' };
};

const detailUrl = (no: string) => `https://www.homes.co.jp/tochi/b-${no}/`;

/** 坪数（坪単価）の表記から坪単価だけ（「63.58坪（31.2万円）」→「31.2万円」） */
const tsuboPriceOf = (s: string): string => s.match(/[（(]([^（()）]*万円[^（()）]*)[）)]/)?.[1]?.trim() ?? '';

/** 仲介の会社名（「オンライン相談可（株式会社〇〇）」→「株式会社〇〇」） */
const memberCompany = (el: Element | null): string => {
  const s = text(el);
  return s.match(/[（(]([^（(]+)[）)]\s*$/)?.[1]?.trim() ?? s.replace(/^オンライン相談可/, '').trim();
};

/** 分譲・仲介に共通の、上の表と見出しの項目 */
const fillBuilding = (item: ListingItem, building: Element, raw: Record<string, string>) => {
  const { pairs, cells } = verticalTable(building);
  Object.assign(raw, pairs);
  const lines = linesOf(cells['交通所在地']);
  item.addressRaw = lines.at(-1) ?? '';
  item.access = lines.slice(0, -1).join(' / ');
  raw['交通所在地'] = lines.join(' / ');
  item.title = text(building.querySelector('.bukkenName'));
  item.propertyType = text(building.querySelector('.bType'));
  item.useDistrict = pairs['用途地域'] ?? '';
  item.buildingCondition = pairs['建築条件'] ?? '';
  item.transactionType = pairs['取引態様'] ?? '';
  item.currentStatus = pairs['現況'] ?? '';
  raw['物件名'] = item.title;
  raw['種別'] = item.propertyType;
  return pairs;
};

const siteFieldsOf = (kind: string, isBunjo: boolean, tsuboText: string, pairs: Record<string, string>, features: string, isPr: boolean) => ({
  idKind: kind, isBunjo, tsuboText, lotsText: pairs['販売区画/総区画'] ?? '', features, isPr,
});

/** 分譲の物件（1枠＝1物件） */
const parseBunjo = (building: Element): ListingItem | null => {
  const { kind, no } = splitId((building.querySelector('input.prg-bCheck') as HTMLInputElement | null)?.value ?? '');
  if (!no) return null;
  const item = emptyItem(no);
  const raw: Record<string, string> = {};
  const pairs = fillBuilding(item, building, raw);
  item.url = detailUrl(no);
  item.priceText = pairs['価格'] ?? '';
  item.landAreaText = pairs['土地面積'] ?? '';
  item.company = text(building.querySelector('dl.realtor dt.name'));
  raw['会社名'] = item.company;
  item.siteFields = siteFieldsOf(kind, true, '', pairs, (pairs['主な特徴'] ?? '').replace(/ /g, '、'), false);
  item.raw = raw;
  return item;
};

/** 仲介の物件（下の表の1行＝1物件） */
const parseRow = (building: Element, row: Element): ListingItem | null => {
  const { kind, no } = splitId(row.className);
  if (!no) return null;
  const item = emptyItem(no);
  const raw: Record<string, string> = {};
  const pairs = fillBuilding(item, building, raw);
  const [area, tsubo, ratio] = [...row.querySelectorAll('td.space')].map(text);
  item.url = detailUrl(no);
  item.priceText = text(row.querySelector('td.price'));
  item.landAreaText = area ?? '';
  item.tsuboPriceText = tsuboPriceOf(tsubo ?? '');
  item.coverageText = ratio ?? '';
  Object.assign(raw, { 価格: item.priceText, 土地面積: item.landAreaText, '坪（坪単価）': tsubo ?? '', '建ぺい率/容積率': item.coverageText });

  // この行のあとに続く、キーワードの行と会社名の行（次の物件の行の手前まで）
  let keywords = '';
  let company = '';
  for (let next = row.nextElementSibling; next && !next.classList.contains('raSpecRow'); next = next.nextElementSibling) {
    if (next.classList.contains('relatedKeywordsRow')) keywords = [...next.querySelectorAll('li')].map(text).filter(Boolean).join('、');
    if (next.classList.contains('memberDataRow')) company = memberCompany(next.querySelector('.memberName'));
  }
  item.company = company;
  raw['会社名'] = company;
  raw['主な特徴'] = keywords;
  item.siteFields = siteFieldsOf(kind, false, tsubo ?? '', pairs, keywords, false);
  item.raw = raw;
  return item;
};

/** PR 枠（見出し行と値の行に分かれた表） */
const parsePr = (box: Element): ListingItem | null => {
  const href = box.querySelector('a.prg-detailLink')?.getAttribute('href') ?? '';
  const no = href.match(/\/b-(\d+)\//)?.[1] ?? '';
  if (!no) return null;
  const item = emptyItem(no);
  item.url = detailUrl(no);
  item.title = text(box.querySelector('.bukkenName'));
  item.propertyType = text(box.querySelector('.bukkenType'));
  item.priceText = text(box.querySelector('td.price'));
  item.addressRaw = text(box.querySelector('td.address'));
  item.access = text(box.querySelector('td.traffic'));
  item.landAreaText = text(box.querySelector('td.space'));
  item.raw = { 物件名: item.title, 種別: item.propertyType, 価格: item.priceText, 所在地: item.addressRaw, 交通: item.access, 土地面積: item.landAreaText };
  item.siteFields = siteFieldsOf('', false, '', {}, '', true);
  return item;
};

export const homesParser: SiteParser = {
  site: 'homes',
  parserVersion: PARSER_VERSION,
  parse(doc: Document): ParseResult {
    const items: ListingItem[] = [];
    const marks = new Map<string, Element>();
    let cardCount = 0;
    const add = (item: ListingItem | null, mark: Element | null) => {
      if (!item || marks.has(item.siteListingId)) return;
      items.push(item);
      if (mark) marks.set(item.siteListingId, mark);
    };

    for (const building of doc.querySelectorAll('.mod-mergeBuilding--sale')) {
      const heading = building.querySelector('.moduleHead .heading');
      if (building.querySelector('.bStatus')) {
        cardCount += 1;
        add(parseBunjo(building), heading);
        continue;
      }
      const rows = [...building.querySelectorAll('tr.raSpecRow')];
      cardCount += Math.max(rows.length, 1);
      // 1枠に複数行あるときは、行ごとの価格のセルに目印を付ける
      for (const row of rows) add(parseRow(building, row), rows.length === 1 ? heading : row.querySelector('td.price'));
    }
    // PR 枠は通常の物件のあとに見る（同じ物件番号なら通常の物件を使う）。⚠️ PR だけの物件は数に入れるが、壊れた判定の分母には入れない
    for (const box of doc.querySelectorAll('.prg-kksBukken')) add(parsePr(box), box.querySelector('.moduleHead h3'));
    return { cardCount: Math.max(cardCount, items.length), items, marks, totalHits: readTotal(doc, '.totalNum') };
  },
};
```

### estate-collector/src/parsers/athome.ts（全文）
```ts
/**
 * アットホームの土地の一覧（https://www.athome.co.jp/tochi/<県>/<市>/list/）を読む。
 * ⚠️ サイトの画面が変わったら、直すのはこのファイルだけ。読み方を変えたら PARSER_VERSION を上げる。
 *
 * 物件カード：div.card-box（親の要素名が …-bukken-card-nyuko-…＝分譲業者、…-ryutsu-…＝仲介）
 * 予備：script#serverApp-state（JSON）の first-view-ITEMS.bukkenData.bukkenList[]（1ページ目の SSR の分）。
 *   DOM に無い項目（新着の印・区画数・引渡し）と会社名をここから補う。物件番号が DOM のカードと合うものだけ使う。
 */
import { readTotal } from '../shared/health';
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
      return { cardCount: 0, items: [], marks: new Map(), blockedReason: 'アットホームの認証の画面です。画面の案内に従って認証を済ませてください' };
    }
    const cards = [...doc.querySelectorAll('div.card-box')];
    const embedded = readEmbedded(doc);
    const items: ListingItem[] = [];
    const marks = new Map<string, Element>();
    for (const card of cards) {
      const item = parseCard(card, embedded);
      if (!item) continue;
      items.push(item);
      const head = card.querySelector('.card-box-open .title-wrap') ?? card.querySelector('.title-wrap');
      if (head) marks.set(item.siteListingId, head);
    }
    return { cardCount: cards.length, items, marks, totalHits: readTotal(doc, '.area-top__property--number') };
  },
};
```

### estate-collector/src/parsers/index.ts（全文）
```ts
import type { SiteParser } from '../shared/types';
import { athomeParser } from './athome';
import { homesParser } from './homes';
import { suumoParser } from './suumo';

/** ホスト名から読み取りを選ぶ（サイトを足すときはここに1行） */
const PARSERS: Record<string, SiteParser> = {
  'www.athome.co.jp': athomeParser,
  'suumo.jp': suumoParser,
  'www.homes.co.jp': homesParser,
};

export const parserFor = (hostname: string): SiteParser | null => PARSERS[hostname] ?? null;
```

### estate-collector/src/content/marks.ts（新規）
```ts
/**
 * 一覧の物件に「新着」「値下げ」「更新」「取得済み」の小さな目印を重ねる（v2.2.364）。
 * ⚠️ 表示中のページの見た目を変えるだけ。サイトへは何も送らない・ページを動かさない。
 * ⚠️ クラス名は ec-mark（拡張機能の接頭辞）。サイトの CSS と重ならないように、見た目はここの <style> で持つ。
 */
import type { ItemResult } from '../shared/types';

type Kind = 'new' | 'down' | 'updated' | 'same';
const LABEL: Record<Kind, { text: string; title: string }> = {
  new: { text: '新着', title: '土地情報DB：初めて取り込んだ物件' },
  down: { text: '値下げ', title: '土地情報DB：前に取り込んだときより価格が下がった物件' },
  updated: { text: '更新', title: '土地情報DB：前に取り込んだときから項目が変わった物件' },
  same: { text: '取得済み', title: '土地情報DB：取り込み済みで変化の無い物件' },
};

const STYLE_ID = 'ec-mark-style';
const CSS = `
.ec-mark { display: inline-block; margin-left: 6px; padding: 1px 6px; border-radius: 4px; font-size: 11px; font-weight: bold;
           line-height: 1.6; vertical-align: middle; color: #fff; white-space: nowrap; font-family: sans-serif; }
.ec-mark--new { background: #c62828; }
.ec-mark--down { background: #ef6c00; }
.ec-mark--updated { background: #1565c0; }
.ec-mark--same { background: #9e9e9e; }
`;

const kindOf = (r: ItemResult): Kind => (r.result === 'new' ? 'new' : r.priceDown ? 'down' : r.result === 'updated' ? 'updated' : 'same');

/** 物件ごとの結果の目印を付ける。同じ目印が付いていれば触らない（DOM の変化を増やさない） */
export const applyMarks = (marks: Map<string, Element>, results: Map<string, ItemResult>) => {
  if (results.size === 0) return;
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }
  for (const [id, el] of marks) {
    const result = results.get(id);
    if (!result) continue;
    const kind = kindOf(result);
    const current = el.querySelector(':scope > .ec-mark') as HTMLElement | null;
    if (current?.dataset.kind === kind) continue;
    current?.remove();
    const mark = document.createElement('span');
    mark.className = `ec-mark ec-mark--${kind}`;
    mark.dataset.kind = kind;
    mark.textContent = LABEL[kind].text;
    mark.title = LABEL[kind].title;
    el.appendChild(mark);
  }
};
```

### estate-collector/src/content/listing.ts（全文）
```ts
/**
 * ポータルの一覧ページでだけ動く（manifest の matches で絞る）。表示中のページの DOM を読み、background へ渡す。
 * v2.2.364 ② の応答（物件ごとの new／updated／same）で、各物件に目印を重ねる（marks.ts）。
 *
 * ⚠️ 絶対に守ること：ページを移動しない・裏で読みに行かない（fetch／XHR／iframe）・自動で再読み込みしない。
 *   ここでするのは「人が開いたページを読む」ことと、目印の見た目を足すことだけ。送るのは background（自社の API だけ）。
 */
import { parserFor } from '../parsers';
import { checkHealth } from '../shared/health';
import type { ItemResult, Message } from '../shared/types';
import { applyMarks } from './marks';

/** DOM が描き直されてから読むまで待つ時間。写真のスライドなどで描き直しが止まらなくても MAX_WAIT_MS で読む */
const SETTLE_MS = 1500;
const MAX_WAIT_MS = 5000;

const parser = parserFor(location.hostname);

if (parser) {
  let pageUrl = location.href;
  let sent = new Set<string>();
  /** このページで ② から返ってきた物件ごとの結果（描き直されても目印を付け直す） */
  let results = new Map<string, ItemResult>();
  let timer: number | undefined;
  let firstChangeAt = 0;
  let lastHealth = '';

  const send = <T = unknown>(message: Message): Promise<T | undefined> =>
    chrome.runtime.sendMessage(message).catch(() => undefined); // 拡張機能を入れ直した直後など。次に読んだときにまた送る

  const scan = () => {
    // 同じタブの中で一覧の URL が変わったら（サイト内の画面の切り替え）、別のページとして数え直す
    if (location.href !== pageUrl) {
      pageUrl = location.href;
      sent = new Set();
      results = new Map();
    }
    firstChangeAt = 0;
    const result = parser.parse(document);
    const reason = checkHealth(result);
    // 状態が変わったときだけ知らせる
    const health = `${pageUrl} ${reason}`;
    if (health !== lastHealth) {
      lastHealth = health;
      void send({
        type: 'health', ok: reason === '', blocked: Boolean(result.blockedReason), site: parser.site, pageUrl,
        parserVersion: parser.parserVersion, count: result.items.length, reason,
      });
    }
    applyMarks(result.marks, results);

    const fresh = result.items.filter((i) => !sent.has(i.siteListingId));
    if (fresh.length === 0) return;
    fresh.forEach((i) => sent.add(i.siteListingId));
    const forUrl = pageUrl;
    void send<{ items: ItemResult[] | null }>({ type: 'import', site: parser.site, pageUrl, parserVersion: parser.parserVersion, items: fresh })
      .then((response) => {
        if (!response?.items || forUrl !== pageUrl) return;
        response.items.forEach((r) => results.set(r.id, r));
        applyMarks(parser.parse(document).marks, results);
      });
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

### estate-collector/src/background.ts（全文）
```ts
/**
 * background（service worker）。content script が読んだ物件を自社の API へ送る。
 *
 * ⚠️ fetch の送り先は ENDPOINTS（① の入口）だけ。ポータルのページや API は読みに行かない。
 * ⚠️ 送れなかった送信は chrome.storage に貯め、次に送れたとき（またはポップアップの「送り直す」）にまとめて送る。
 *   タイマーでの自動の送り直しはしない。
 * ⚠️ ① を通ると本文の {} が [] になるため、物件の配列は JSON の文字列で送る（② で parse）。
 * v2.2.364 読み取りエラー（0件・必須の項目が取れない）を ② へ報告する（同じページは1日1回。認証の画面は送らない）。
 */
import { ENDPOINTS, MAX_QUEUE } from './shared/config';
import { loadStore, nowJst, saveStore, todayJst, type Payload, type Store } from './shared/store';
import type { Env, ItemResult, Message } from './shared/types';

const EXT_VERSION = chrome.runtime.getManifest().version;

type PostResult =
  | { ok: true; items: ItemResult[] }
  /** retry：あとで送り直すか（入力の誤りなど、送り直しても通らないものは false） */
  | { ok: false; retry: boolean; message: string };

/** 自社の API（① の入口）へ POST する。⚠️ 拡張機能の fetch はここだけ */
const callApi = async (env: Env, store: Store, body: Record<string, unknown>): Promise<PostResult> => {
  const token = store.tokens[env];
  if (!token) return { ok: false, retry: true, message: 'Dashboard を開いてログインしてください' };
  let res: Response;
  try {
    res = await fetch(ENDPOINTS[env], {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Token: token },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, retry: true, message: '送信先に接続できませんでした' };
  }
  const json = (await res.json().catch(() => null)) as { status?: string; message?: string; items?: ItemResult[] } | null;
  if (res.ok && json?.status === 'success') return { ok: true, items: json.items ?? [] };
  if (res.status === 401) return { ok: false, retry: true, message: 'Dashboard にログインし直してください' };
  const message = `送信に失敗しました（${res.status}${json?.message ? `：${json.message}` : ''}）`;
  return { ok: false, retry: res.status !== 400, message };
};

const post = (payload: Payload, store: Store): Promise<PostResult> =>
  callApi(payload.env, store, {
    request: 'estate_import',
    site: payload.site,
    pageUrl: payload.pageUrl,
    extVersion: payload.extVersion,
    parserVersion: payload.parserVersion,
    items: JSON.stringify(payload.items),
  });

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

/**
 * 読み取りエラーを ② へ報告する。同じページは1日1回（reported に今日の日付を残す。前の日の分は消す）。
 * ⚠️ 送れなくても貯めない（次にそのページを開いたときにまた送る）。
 */
const reportError = (message: Extract<Message, { type: 'health' }>): Promise<void> =>
  serial(async () => {
    const store = await loadStore();
    const today = todayJst();
    if (store.reported[message.pageUrl] === today) return;
    const result = await callApi(store.env, store, {
      request: 'estate_report_error',
      site: message.site,
      pageUrl: message.pageUrl,
      extVersion: EXT_VERSION,
      parserVersion: message.parserVersion,
      count: message.count,
      reason: message.reason,
    });
    if (!result.ok) return;
    const reported = Object.fromEntries(Object.entries(store.reported).filter(([, day]) => day === today));
    reported[message.pageUrl] = today;
    await saveStore({ reported });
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
        if (!message.ok && !message.blocked) await reportError(message);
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

### estate-collector/src/shared/types.ts（全文）
```ts
/**
 * 読み取りの共通の形（② の features/estateDb/schema.ts の itemSchema と同じ項目）。
 * 数値にするのは ② だけ。拡張機能はサイトの表記をそのまま送る。
 */
export type Site = 'athome' | 'suumo' | 'homes';

export const SITE_LABEL: Record<Site, string> = { athome: 'アットホーム', suumo: 'SUUMO', homes: "HOME'S" };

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
  /** 物件番号 → 目印（新着・値下げ・取得済み）を付ける要素（物件名の見出しなど） */
  marks: Map<string, Element>;
  /** サイトが出している総件数（読めなければ null）。0 なら「検索の結果が0件」で、読み取りの故障ではない */
  totalHits?: number | null;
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
  /** blocked：サイトの認証の画面（読み取りの故障ではないので ② へは報告しない） */
  | { type: 'health'; ok: boolean; blocked: boolean; site: Site; pageUrl: string; parserVersion: string; count: number; reason: string }
  | { type: 'token'; env: Env; token: string | null };

export type Env = 'production' | 'local';

export const emptyItem = (siteListingId: string): ListingItem => ({
  siteListingId, url: '', title: '', propertyType: '', priceText: '', landAreaText: '', tsuboPriceText: '', coverageText: '',
  floorAreaText: '', addressRaw: '', access: '', useDistrict: '', buildingCondition: '', transactionType: '', rights: '',
  currentStatus: '', company: '', siteFields: {}, raw: {},
});
```

### estate-collector/src/shared/health.ts（全文）
```ts
import type { ParseResult } from './types';

/** 総件数の表示（「2,493」「787件」）を数にする。要素が無ければ null */
export const readTotal = (doc: Document, selector: string): number | null => {
  const s = doc.querySelector(selector)?.textContent?.replace(/[,\s]/g, '').match(/\d+/)?.[0];
  return s === undefined ? null : Number(s);
};

/** 必須の項目（物件番号・価格・所在地）がそろわない物件がこの割合以上なら「読み取りが壊れた」とみなす */
const BROKEN_RATIO = 0.5;

/** 一覧ページなのに0件、または必須の項目が半分以上取れないときに理由を返す。問題なければ空 */
export const checkHealth = ({ cardCount, items, blockedReason, totalHits }: ParseResult): string => {
  if (blockedReason) return blockedReason;
  if (cardCount === 0 && totalHits === 0) return '';
  if (cardCount === 0 || items.length === 0) return '物件を1件も読めませんでした';
  const missing = items.filter((i) => !i.siteListingId || !i.priceText || !i.addressRaw).length + (cardCount - items.length);
  if (missing / cardCount >= BROKEN_RATIO) return `必須の項目（物件番号・価格・所在地）が ${cardCount} 件中 ${missing} 件で取れませんでした`;
  return '';
};
```

### estate-collector/src/shared/store.ts（全文）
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
  /** 読み取りエラーを報告したページ（URL → 日付）。同じページは1日1回 */
  reported: Record<string, string>;
}

const DEFAULTS: Store = {
  env: 'production',
  tokens: {},
  queue: [],
  stats: { date: '', perSite: {} },
  lastError: null,
  health: null,
  lastSentAt: null,
  reported: {},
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

### registry.ts・express_proxy.php・db.php・headerScreens.tsx・menuDefaults.ts・guideScreens.ts・popup.ts（差分）
```diff
diff --git a/backend-express/src/gateway/registry.ts b/backend-express/src/gateway/registry.ts
index 7548fb9b6..3487a078f 100644
--- a/backend-express/src/gateway/registry.ts
+++ b/backend-express/src/gateway/registry.ts
@@ -77,6 +77,7 @@ import {
 } from '../features/landAcquisition';
 import { runLandSummary } from '../features/landAcquisition/analysis';
 import { runEstateImport } from '../features/estateDb/import';
+import { runEstateImportStatus, runEstateReportError } from '../features/estateDb/status';
 import { runLandImport } from '../features/landAcquisition/importLegacy';
 import {
   runLandAnalysis, runLandKpiSave, runLandManualSave, runLandOptionSave, runLandReview, runLandReviewSave, runLandSettingSave,
@@ -4548,3 +4549,28 @@ register({
     return result.body;
   },
 });
+
+/**
+ * v2.2.364 土地情報DB：拡張機能の読み取りエラーの報告（POST・ログインしていれば誰でも）と、取り込みの状況（GET・Master。
+ * システム管理 → 土地情報の取り込み状況 header/system/EstateImportStatus.tsx）。features/estateDb/status.ts。
+ * ⚠️ ① に PHP ハンドラは無い（express_proxy.php の2つのリスト、GET は db.php の GET_ALLOWED_REQUESTS にも入れてある）。
+ */
+register({
+  request: 'estate_report_error',
+  summary: '【書き込み】土地情報DB: 拡張機能の読み取りエラー（0件・必須の項目が取れない）を取り込みの記録に残す',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'staff',
+  handler: async (ctx) => {
+    if (ctx.staff === null) return null;
+    const result = await runEstateReportError(ctx.staff, ctx.body);
+    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
+    return result.body;
+  },
+});
+register({
+  request: 'estate_import_status',
+  summary: '土地情報DB: 取り込みの状況（サイト別の件数・社員別の件数（直近30日）・読み取りエラーの一覧）',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'master',
+  handler: async () => runEstateImportStatus(),
+});
diff --git a/backend/src/core/db.php b/backend/src/core/db.php
index 8d5ee26f9..0c877b3bf 100644
--- a/backend/src/core/db.php
+++ b/backend/src/core/db.php
@@ -77,6 +77,8 @@ const GET_ALLOWED_REQUESTS = [
     'menu_items', 'user_state',
     // ⚠️ v2.2.342 ブックマーク（② 専用。登録の bookmark_save は POST なのでここには入れない）
     'bookmarks',
+    // ⚠️ v2.2.364 土地情報DB の取り込みの状況（② 専用・Master。取り込み estate_import・報告 estate_report_error は POST なのでここには入れない）
+    'estate_import_status',
 ];
 
 if ($_SERVER['REQUEST_METHOD'] === 'GET') {
diff --git a/backend/src/core/express_proxy.php b/backend/src/core/express_proxy.php
index 4660d4583..3f11ec15e 100644
--- a/backend/src/core/express_proxy.php
+++ b/backend/src/core/express_proxy.php
@@ -922,6 +922,8 @@ function expressProxyRequests(): array
         'land:option_save', 'land:source_save', 'land:kpi_save',
         // ⚠️ 2026-12-09（v2.2.363）。土地情報DB の取り込み（拡張機能 estate-collector/ から。POST）。⚠️ ① に PHP ハンドラは無い（② だけ）。両方のリストに入れてある。
         'estate_import',
+        // ⚠️ 2026-12-09（v2.2.364）。土地情報DB の読み取りエラーの報告（POST）と取り込みの状況（GET・Master。header/system/EstateImportStatus.tsx）。⚠️ ② だけ。両方のリストに入れてある。
+        'estate_report_error', 'estate_import_status',
     ];
 }
 
@@ -1374,6 +1376,8 @@ function expressProxyExclusive(): array
         'land:option_save', 'land:source_save', 'land:kpi_save',
         // ⚠️ 2026-12-09（v2.2.363）。土地情報DB の取り込み。⚠️ 落ちたら 502（拡張機能が貯めて、次に送れたときに送り直す）。
         'estate_import',
+        // ⚠️ 2026-12-09（v2.2.364）。⚠️ 落ちたら 502（報告は拡張機能が次のエラーで送り直す。画面は「読み込めません」と出す）。
+        'estate_report_error', 'estate_import_status',
     ];
 }
 
diff --git a/estate-collector/src/popup/popup.ts b/estate-collector/src/popup/popup.ts
index 4833446bc..ef550a70e 100644
--- a/estate-collector/src/popup/popup.ts
+++ b/estate-collector/src/popup/popup.ts
@@ -4,9 +4,8 @@
  */
 import { ENV_LABEL } from '../shared/config';
 import { loadStore, saveStore, todayJst } from '../shared/store';
-import type { Env, Site } from '../shared/types';
+import { SITE_LABEL, type Env, type Site } from '../shared/types';
 
-const SITE_LABEL: Record<Site, string> = { athome: 'アットホーム' };
 const DASHBOARD_URL: Record<Env, string> = {
   production: 'https://khg-marketing.info/dashboard/',
   local: 'http://localhost:3000/dashboard/',
diff --git a/frontend/src/components/guide/guideScreens.ts b/frontend/src/components/guide/guideScreens.ts
index 36675c89c..9477bdf5f 100644
--- a/frontend/src/components/guide/guideScreens.ts
+++ b/frontend/src/components/guide/guideScreens.ts
@@ -140,6 +140,8 @@ export const GUIDE_SCREENS: Record<string, GuideScreen> = {
     'テーブル定義書': { header: 'システム管理/テーブル定義書', authority: ['Master'] },
     // ⚠️ v2.2.309。headerScreens.tsx と同じく Master だけ（v2.2.231 で外したものを戻した）
     'SatBaseサマリー': { header: 'システム管理/SatBaseサマリー', authority: ['Master'] },
+    // ⚠️ v2.2.364。headerScreens.tsx と同じく Master だけ
+    '土地情報の取り込み状況': { header: 'システム管理/土地情報の取り込み状況', authority: ['Master'] },
 };
 // GUIDE_SCREENS_END
 
diff --git a/frontend/src/components/header/headerScreens.tsx b/frontend/src/components/header/headerScreens.tsx
index fadd7e8e3..dd16600bc 100644
--- a/frontend/src/components/header/headerScreens.tsx
+++ b/frontend/src/components/header/headerScreens.tsx
@@ -12,6 +12,7 @@ import BudgetTable from './system/BudgetTable';
 import CallStatusSettings from './system/CallStatusSettings';
 import TableDefinition from './system/TableDefinition';
 import SatBaseDatabase from './system/SatBaseDatabase';
+import EstateImportStatus from './system/EstateImportStatus';
 import EditBlackList from './inquiry/EditBlackList';
 import BudgetSimulator from './inquiry/BudgetSimulator';
 import AfterInterview from './inquiry/AfterInterview';
@@ -161,6 +162,8 @@ export const HEADER_SCREENS: HeaderScreen[] = [
     { menu: 'システム管理', item: 'テーブル定義書', path: '/tableDefinition', allow: isTableDefinitionViewer, render: () => <TableDefinition /> },
     // ⚠️ v2.2.309: SatBaseサマリー（建売の物件台帳の写し。v2.2.231 で外したものを戻した）は ⚠️⚠️ **Master だけ**（お客様名の列があるため。② の satbase_* も auth: 'master'）
     { menu: 'システム管理', item: 'SatBaseサマリー', path: '/satbase', allow: isMaster, render: () => <SatBaseDatabase /> },
+    // ⚠️ v2.2.364: 土地情報の取り込み状況（拡張機能 estate-collector/ の取り込み・読み取りエラー）は ⚠️⚠️ **Master だけ**（② の estate_import_status も auth: 'master'）
+    { menu: 'システム管理', item: '土地情報の取り込み状況', path: '/estateImportStatus', allow: isMaster, render: () => <EstateImportStatus /> },
 
     // ── 反響管理
     // ⚠️ 販促媒体設定はまだ中身が無い（v2.2.240 までと同じく「準備中」を出す）
diff --git a/frontend/src/components/menu/menuDefaults.ts b/frontend/src/components/menu/menuDefaults.ts
index 6feba36b1..c363eda43 100644
--- a/frontend/src/components/menu/menuDefaults.ts
+++ b/frontend/src/components/menu/menuDefaults.ts
@@ -124,6 +124,8 @@ const SYSTEM_ITEMS = [
     moved({ key: 'callStatusSettings', label: '架電ステータス', path: '/callStatusSettings', icon: 'fa-list-check', admin: true }),
     moved({ key: 'tableDefinition', label: 'テーブル定義書', path: '/tableDefinition', icon: 'fa-database', admin: true }),
     moved({ key: 'satbase', label: 'SatBaseサマリー', path: '/satbase', icon: 'fa-city', admin: true }),
+    // ⚠️ v2.2.364 土地情報DB の拡張機能の取り込み・読み取りエラー（Master だけ）
+    moved({ key: 'estateImportStatus', label: '土地情報の取り込み状況', path: '/estateImportStatus', icon: 'fa-map-location-dot', admin: true }),
     moved({ key: 'mediaSettings', label: '販促媒体設定', path: '/mediaSettings', icon: 'fa-bullhorn' }),
     // ⚠️ '/ambassador' は '/ambassadorInquiry' を含むので、URL が同じときだけ選ばれた表示
     moved({ key: 'ambassador', label: 'アンバサダー管理', path: '/ambassador', icon: 'fa-id-badge', exact: true }),
```

### backend/scripts/sql/2026-12-09_update_log_2.2.364.sql（新規。左のメニュー・業務ガイド・定義書の SQL は原稿から作ったものなので省略）
```sql
-- =====================================================================
-- v2.2.364 土地情報DB 段階2（SUUMO・HOME'S の取り込み・目印・読み取りエラー・取り込み状況の画面）と配布の zip の直し ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.364', '2026-12-09', '土地情報DBの拡張機能で SUUMO・HOME''S の土地の一覧も取り込めるようにし、一覧の物件に「新着」「値下げ」「取得済み」の印を出すようにしました。システム管理に「土地情報の取り込み状況」を追加しました。');

-- ---------------------------------------------------------------
-- 土地情報DB 段階2（v2.2.364）：SUUMO・HOME'S の層A（ポータル別の表）
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS estate_suumo (
    id                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    listing_no          VARCHAR(32)   NOT NULL COMMENT 'SUUMO の物件番号（URL の nc_ の後ろ）',
    url                 VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '詳細ページの URL（? 以降は除く）',
    title               VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '物件名',
    price_text          VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '販売価格の表記',
    address             VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '所在地（表示のまま）',
    access              VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '沿線・駅',
    land_area_text      VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '土地面積の表記',
    land_area_kind      VARCHAR(10)   NOT NULL DEFAULT '' COMMENT '土地面積の登記／実測の別',
    tsubo_price_text    VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '坪単価の表記',
    ratio_text          VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '建ぺい率・容積率の表記',
    company             VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '掲載会社（無い物件がある）',
    osusume             TINYINT(1)    NOT NULL DEFAULT 0 COMMENT 'おすすめ枠のカード（1）',
    raw                 MEDIUMTEXT    NULL COMMENT '読めた見出しと値の組すべて（JSON）',
    first_seen_at       DATETIME      NOT NULL COMMENT '初めて取り込んだ日時（日本時間）',
    last_seen_at        DATETIME      NOT NULL COMMENT '最後に取り込んだ日時（日本時間）',
    last_seen_staff_id  INT           NULL COMMENT '最後に見た社員（staff.id）',
    PRIMARY KEY (id),
    UNIQUE KEY uq_estate_suumo_listing_no (listing_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='土地情報DB 層A：SUUMO の一覧で読める項目（v2.2.364）';

CREATE TABLE IF NOT EXISTS estate_homes (
    id                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    listing_no          VARCHAR(32)   NOT NULL COMMENT 'HOME''S の物件番号（URL の b- の後ろの数字）',
    id_kind             VARCHAR(10)   NOT NULL DEFAULT '' COMMENT '物件番号の種類（BSale／BKodate。PR 枠だけで見た物件は空）',
    url                 VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '詳細ページの URL（? 以降は除く）',
    title               VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '物件名',
    type_text           VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '種別（土地）',
    is_bunjo            TINYINT(1)    NOT NULL DEFAULT 0 COMMENT '分譲の物件（1）',
    price_text          VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '価格の表記',
    access              VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '交通',
    address             VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '所在地（表示のまま）',
    land_area_text      VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '土地面積の表記',
    tsubo_text          VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '坪数と坪単価の表記（仲介の物件）',
    ratio_text          VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '建ぺい率/容積率の表記（仲介の物件）',
    use_district        VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '用途地域',
    building_condition  VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '建築条件',
    current_status      VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '現況',
    transaction_type    VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '取引態様',
    lots_text           VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '販売区画/総区画',
    features            VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '主な特徴（キーワードを「、」でつないだもの）',
    company             VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '掲載会社',
    is_pr               TINYINT(1)    NOT NULL DEFAULT 0 COMMENT 'PR 枠だけで見た物件（1）',
    raw                 MEDIUMTEXT    NULL COMMENT '読めた見出しと値の組すべて（JSON）',
    first_seen_at       DATETIME      NOT NULL COMMENT '初めて取り込んだ日時（日本時間）',
    last_seen_at        DATETIME      NOT NULL COMMENT '最後に取り込んだ日時（日本時間）',
    last_seen_staff_id  INT           NULL COMMENT '最後に見た社員（staff.id）',
    PRIMARY KEY (id),
    UNIQUE KEY uq_estate_homes_listing_no (listing_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='土地情報DB 層A：HOME''S の一覧で読める項目（v2.2.364）';
```

### backend/scripts/tabledef/tables/estate_suumo.md
```markdown
---
table: estate_suumo
title: 土地情報DB SUUMOの物件
business: common
source: 改修
---
土地情報DB の層A（ポータル別の表）。SUUMO の土地の一覧で読める項目を、サイトの表記のまま1物件＝1行で持つ（v2.2.364）。物件番号で重複をまとめる。
書くのは ② features/estateDb/（request estate_import）。社員が Chrome の拡張機能（estate-collector/）を入れて SUUMO の土地の一覧（/tochi/<県>/sc_<市>/ または /jj/bukken/ichiran/JJ010FJ001/）を開いたときに、そのページに表示されている物件だけが届く。
同じ物件を、正規化した値で estate_listing（site = suumo）にも1行書く。種別の区分は物件名とタグ（建築条件付土地 など）から決める。
⚠️ 写真・おすすめコメント・会社の電話番号は取らない。⚠️ 既存の suumo_property（Playwright の自動巡回の表）とは別物。

## 列
- id: 連番
- listing_no: SUUMO の物件番号（詳細ページの URL の nc_ の後ろの数字）
- url: 詳細ページの URL（? 以降は除く）
- title: 物件名（「物件名」の欄。無いカードは見出しの文言）
- price_text: 販売価格の表記（例「750万円」「760万円～1200万円」）
- address: 所在地（表示のまま。都道府県から書かれている）
- access: 沿線・駅
- land_area_text: 土地面積の表記（例「246.95m2（74.70坪）（登記）」）
- land_area_kind: 土地面積の登記／実測の別（表記にあるときだけ）
- tsubo_price_text: 坪単価の表記（例「10.1万円／坪」。無いときは「-」）
- ratio_text: 建ぺい率・容積率の表記（例「60％・200％」「建ペい率：60％、容積率：200％」）
- company: 掲載会社（無いカードがある）
- osusume: おすすめ枠のカード（1）
- raw: その物件で読めた見出しと値の組すべて（JSON。タグも入る）
- first_seen_at: 初めて取り込んだ日時（日本時間）
- last_seen_at: 最後に取り込んだ日時（日本時間）
- last_seen_staff_id: 最後にこの物件を表示した社員（staff.id）
```

### backend/scripts/tabledef/tables/estate_homes.md
```markdown
---
table: estate_homes
title: 土地情報DB HOME'Sの物件
business: common
source: 改修
---
土地情報DB の層A（ポータル別の表）。HOME'S の土地の一覧で読める項目を、サイトの表記のまま1物件＝1行で持つ（v2.2.364）。物件番号で重複をまとめる。
書くのは ② features/estateDb/（request estate_import）。社員が Chrome の拡張機能（estate-collector/）を入れて HOME'S の土地の一覧を開いたときに、そのページに表示されている物件だけが届く。
一覧の形は3つ：分譲の物件（価格・面積・会社名が上の表）、仲介の物件（価格・面積・坪単価・建ぺい率が下の表の1行。会社名は下の欄の（）の中）、PR 枠（価格・所在地・交通・面積だけ）。
⚠️ PR 枠で見た物件が既にあるときは、見た日時だけを更新して項目は上書きしない（項目が空になって「変化」と数えないため）。PR 枠だけで見た物件は is_pr = 1 で入り、通常の一覧で見ると 0 になる。
同じ物件を、正規化した値で estate_listing（site = homes）にも1行書く。

## 列
- id: 連番
- listing_no: HOME'S の物件番号（詳細ページの URL の b- の後ろの数字）
- id_kind: 物件番号の種類（BSale 仲介の物件／BKodate 分譲の物件。PR 枠だけで見た物件は空）
- url: 詳細ページの URL
- title: 物件名
- type_text: 種別（土地）
- is_bunjo: 分譲の物件（1）
- price_text: 価格の表記
- access: 交通（複数のときは「 / 」でつなぐ）
- address: 所在地（表示のまま。都道府県から書かれている）
- land_area_text: 土地面積の表記
- tsubo_text: 坪数と坪単価の表記（例「63.58坪（31.2万円）」。仲介の物件）
- ratio_text: 建ぺい率/容積率の表記（例「50% / 80%」。仲介の物件）
- use_district: 用途地域（分譲の物件）
- building_condition: 建築条件（有／無）
- current_status: 現況（更地 など。仲介の物件）
- transaction_type: 取引態様（分譲の物件）
- lots_text: 販売区画/総区画（分譲の物件）
- features: 主な特徴（キーワードを「、」でつないだもの）
- company: 掲載会社
- is_pr: PR 枠だけで見た物件（1）
- raw: その物件で読めた見出しと値の組すべて（JSON）
- first_seen_at: 初めて取り込んだ日時（日本時間）
- last_seen_at: 最後に取り込んだ日時（日本時間）
- last_seen_staff_id: 最後にこの物件を表示した社員（staff.id）
```

### backend/scripts/tabledef/tables/estate_import_log.md
```markdown
---
table: estate_import_log
title: 土地情報DB 取り込みの記録
business: common
source: 改修
---
土地情報DB の拡張機能（estate-collector/）から届いた送信の記録。一覧ページ1枚分の送信＝1行（v2.2.363）。
書くのは ② features/estateDb/import.ts（request estate_import）と status.ts（request estate_report_error。読み取りエラーの行）。読むのはシステム管理の「土地情報の取り込み状況」（request estate_import_status。v2.2.364）。
⚠️ 拡張機能は送れなかった送信を貯めて後で送り直すので、created_at はページを開いた時刻より遅いことがある。

## 列
- id: 連番
- staff_id: 送った社員（staff.id。ページを表示した人）
- site: サイト（athome アットホーム／suumo SUUMO／homes HOME'S）
- page_url: 一覧ページの URL
- item_count: 取り込んだ件数（形の合わない物件は数えない）。読み取りエラーの行では読めた件数
- new_count: そのうち新着の件数
- updated_count: そのうち更新（値下げ・項目の変化・再掲載）の件数
- ext_version: 拡張機能の版（manifest.json の version）
- parser_version: 読み取りの版（例 athome-1。サイトの読み方を変えたら上がる）
- error: 読み取りエラーの内容（request estate_report_error。拡張機能が「一覧なのに0件」「必須の項目が半分以上取れない」ときに送る。同じページは1日1回。取り込みの行では空）
- created_at: 受けた日時（日本時間）
```

### backend/scripts/guide/articles/common/screen-275.md（新規）
```markdown
---
title: 土地情報DBの拡張機能
section: 画面の使い方
sort: 275
summary: アットホーム・SUUMO・HOME'S の土地の一覧を見るだけで、その物件を社内の土地情報DBに取り込む Chrome の拡張機能の入れ方と使い方（2026年12月から）。
---
社員がふだんどおりポータルサイトの土地の一覧を見るだけで、表示されている物件を社内の土地情報DBに取り込む、Chrome の拡張機能「土地情報DB 取り込み」の説明です。集めた土地は、架電やご来社のお客様にすぐ提案できるように、のちに Dashboard の画面で探せるようにします（地図・エリア・価格で探す画面は準備中です）。

> 自動では動きません。社員が一覧ページを開いたときに、そのページに表示されている物件だけを取り込みます。ページを送るのも、詳しいページを開くのも人です。

## 取り込めるページ
- **アットホーム**：土地の一覧（例 鹿児島市の土地の一覧）
- **SUUMO**：土地の一覧（市区町村から選んだ一覧・条件で絞った一覧）
- **HOME'S**：土地の一覧
- 物件の詳しいページでは動きません。取り込むのは、物件名・価格・所在地・土地面積・坪単価・建ぺい率と容積率・交通・掲載会社など、物件を特定して提案に使う項目だけです（写真や紹介文は取り込みません）

## 入れ方（パソコンごとに1回）
配られた zip ファイル（estate-collector で始まる名前）を使います。
1. zip を右クリックして「すべて展開」を押し、消さない場所（例 自分のフォルダの中）に展開します。⚠️ 展開したフォルダを消したり動かしたりすると、拡張機能が動かなくなります
2. Chrome のアドレス欄に「chrome://extensions」と入れて開き、右上の「デベロッパー モード」をオンにします
3. 左上の「パッケージ化されていない拡張機能を読み込む」を押し、1 で展開したフォルダ（中に manifest.json があるフォルダ）を選びます
4. Chrome の右上のパズルの形を押し、「土地情報DB 取り込み」の横のピンを押します。ツールバーにアイコンが出ます
5. Dashboard を開いてログインします。拡張機能のアイコンを押して「● Dashboard にログイン済み」と出ればできあがりです

> 注意：「Dashboard を開いてログインしてください」のままのときは、Dashboard の画面を開き直して5秒ほど待ってから、もう一度アイコンを押してください。

## 毎日の使い方
- ポータルの土地の一覧を、**新着順**に並べて見てください
- 数秒で、各物件の名前の横に小さな印が付きます
  - **新着**（赤）：初めて取り込んだ物件
  - **値下げ**（橙）：前に取り込んだときより価格が下がった物件
  - **更新**（青）：前から項目が変わった物件
  - **取得済み**（灰）：取り込み済みで変化の無い物件
- 新着順で見ていて「取得済み」ばかりになったら、そこから先は取り込み済みです。毎日数ページ見るだけで足ります
- アイコンの数字は、今日取り込んだ件数です。アイコンを押すと、サイト別の件数・最後のエラーが見られます

## アイコンの色と、困ったとき
- **緑の数字**：今日取り込んだ件数です
- **橙の数字**：送れずに貯まっているページの数です。アイコンを押して「最後のエラー」を見て、Dashboard にログインし直してから「送り直す」を押してください
- **赤い「!」**：読み取れなかったページがあります。アイコンを押して内容を見てください

> 注意：ポータルで「認証にご協力ください。」という画面が出たら、画面の案内に従ってパズル認証を済ませてください。拡張機能はこの画面を回避しません。短い時間に同じページを何度も開くと出やすくなります。

> 要確認：一覧なのに赤い「!」が続くときは、ポータルの画面が変わって読み取れなくなった可能性があります。システムの担当者に知らせてください（管理者は[[土地情報の取り込み状況]]でも見られます）。

> 要確認：ポータルの規約に合わせた使い方（見てよいページ・使い方の範囲）は、社内のルールに従ってください。集めた情報は社内の提案用で、外に出したり、ほかのサイトに載せたりはしません。

## 関係する記事
- [[土地情報の取り込み状況]]
```

### backend/scripts/guide/articles/common/screen-276.md（新規）
```markdown
---
title: 土地情報の取り込み状況
section: 画面の使い方
sort: 276
summary: 土地情報DBの拡張機能で取り込んだ物件の数（サイト別・社員別）と、読み取りエラーを見る画面（管理者だけ。2026年12月から）。
---
左のメニュー「システム管理」の「土地情報の取り込み状況」（管理者だけ）。社員が[[土地情報DBの拡張機能]]でポータルの土地の一覧を見て取り込んだ物件の数と、拡張機能が読み取れなかったページ（読み取りエラー）を見る画面です。

[[画面:土地情報の取り込み状況]]

## 見方
- 上のカードに、掲載中の物件の数・今日の新着・この7日の値下げ・要確認・この7日の読み取りエラーが出ます
- **サイト別**：アットホーム・SUUMO・HOME'S ごとの物件の数、今日の新着、この7日の値下げ、今日開かれたページの数、最後に取り込んだ日時
- **社員別**：直近30日に、だれがどれだけ一覧を開いて取り込んだか。見出しを押すと並べ替えられます。「取り込んだ物件（のべ）」は、同じ物件を2回見れば2と数えます
- **読み取りエラー**：一覧ページなのに物件を1件も読めない、または物件番号・価格・所在地が半分以上取れなかったページ。新しい順に50件出ます

> 注意：取り込むのは、社員が開いた一覧のページだけです。見ていないエリアやページの物件は入りません。物件が一覧に出なくなっても、すぐに「掲載終了」とは決めません。

> 注意：同じページの読み取りエラーは1日1回だけ届きます。ポータルの「認証にご協力ください。」の画面はエラーに入りません。

> 要確認：同じサイトで読み取りエラーが続くときは、ポータルの画面が変わった可能性があります。システムの担当者に、エラーのページと拡張機能の版（表の「版」の列）を伝えてください。

## 関係する記事
- [[土地情報DBの拡張機能]]
- [[ポータル連携ログ]]
```

## 配布の zip の直し（v2.2.364 の前半）のコード

### estate-collector/zip.mjs（新規）
```js
// 配る用の zip を Node だけで作る（v2.2.364）。
// ⚠️ 以前は `tar -a` に任せていたが、zip になるのは Windows の tar（bsdtar）だけで、WSL・Git Bash の GNU tar では
//   中身がただの tar になった。OS の道具に頼らず、node:zlib の deflate で zip の形を組み立てる。
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { deflateRawSync } from 'node:zlib';

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

/** zip の日時（MS-DOS 形式。2秒単位） */
const dosTime = (d) => ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff;
const dosDate = (d) => (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;

const listFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });

/** dir の中身（dir 自体は含めない）を zip にして out に書く。zip の中の道のりは / 区切り */
export const zipDirectory = (dir, out) => {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const file of listFiles(dir).sort()) {
    const name = Buffer.from(relative(dir, file).split(sep).join('/'), 'utf8');
    const data = readFileSync(file);
    const deflated = deflateRawSync(data);
    const mtime = statSync(file).mtime;
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); // ローカルファイルヘッダー
    local.writeUInt16LE(20, 4); // 展開に要る版（2.0）
    local.writeUInt16LE(0x0800, 6); // 名前は UTF-8
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(dosTime(mtime), 10);
    local.writeUInt16LE(dosDate(mtime), 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(deflated.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, name, deflated);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); // セントラルディレクトリ
    central.writeUInt16LE(20, 4); // 作った版
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(dosTime(mtime), 12);
    central.writeUInt16LE(dosDate(mtime), 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(deflated.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    // 30〜41：拡張・コメントの長さ・ディスク番号・属性は 0
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);

    offset += local.length + name.length + deflated.length;
  }
  const centralSize = centrals.reduce((n, b) => n + b.length, 0);
  const count = centrals.length / 2;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); // セントラルディレクトリの終わり
  end.writeUInt16LE(count, 8);
  end.writeUInt16LE(count, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  writeFileSync(out, Buffer.concat([...locals, ...centrals, end]));
  return count;
};
```

### estate-collector/build.mjs（全文）
```js
// 拡張機能のビルド。dist/ をそのまま「パッケージ化されていない拡張機能」として読み込める。
//   node build.mjs        … dist/ を作る
//   node build.mjs --zip  … dist/ を作り、配る用の estate-collector-<版>.zip も作る
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { zipDirectory } from './zip.mjs';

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
  const count = zipDirectory('dist', zip);
  console.log(`${zip} を作りました（${count} ファイル）`);
}
```

### 差分（build.mjs・version.ts）
```diff
diff --git a/estate-collector/build.mjs b/estate-collector/build.mjs
index 1054e7784..fa5872b8e 100644
--- a/estate-collector/build.mjs
+++ b/estate-collector/build.mjs
@@ -3,7 +3,7 @@
 //   node build.mjs --zip  … dist/ を作り、配る用の estate-collector-<版>.zip も作る
 import { build } from 'esbuild';
 import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
-import { execFileSync } from 'node:child_process';
+import { zipDirectory } from './zip.mjs';
 
 rmSync('dist', { recursive: true, force: true });
 mkdirSync('dist');
@@ -27,7 +27,6 @@ copyFileSync('static/popup.html', 'dist/popup.html');
 if (process.argv.includes('--zip')) {
   const { version } = JSON.parse(readFileSync('static/manifest.json', 'utf8'));
   const zip = `estate-collector-${version}.zip`;
-  rmSync(zip, { force: true });
-  execFileSync('tar', ['-a', '-c', '-f', zip, '-C', 'dist', '.']);
-  console.log(`${zip} を作りました`);
+  const count = zipDirectory('dist', zip);
+  console.log(`${zip} を作りました（${count} ファイル）`);
 }
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index 24a2bcbf4..df5fe0047 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.363';
+export const newVersion = '2.2.364';
```
