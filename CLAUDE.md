# プロジェクトの全体像（新しいセッションで最初に読む）
⚠️ 2026-12-07 から、改修（版）ごとにセッションを変える。前のセッションの記憶は無い前提で、ここと `DRAFT.md`・直近の `docs/deploy-v*.md` を読んでから始める。

## 構成
| 場所 | 何か | 技術 |
|---|---|---|
| `frontend/` | 画面（社内ダッシュボード） | React 18・TypeScript・react-scripts（CRA）・react-bootstrap・react-router-dom 7・recharts／chart.js・@react-google-maps/api |
| `backend/` | **①** レンタルサーバー（Xserver）の PHP。入口 `/dashboard/api/gateway/`。古い処理（POST）と ② への中継（`src/core/express_proxy.php`） | PHP・MariaDB（本番は MySQL 互換） |
| `backend-express/` | **②** VPS の Express。入口 `/api/gateway`。`src/gateway/registry.ts` に `register({ request, category?, auth, handler })` で処理を登録し、中身は `src/features/<機能>/` | Node・Express 5・TypeScript・mysql2・zod・tsx |
| `backend/scripts/` | update_log などの SQL（`sql/`）・業務ガイドの原稿（`guide/`）・テーブル定義書（`tabledef/`）・メニュー（`menu/`） | Node スクリプト |
| `docs/` | 版ごとのデプロイ手順書 `deploy-v2.2.XXX.md`（2日たったら `docs/oldDocument/`） | Markdown |
| `bk/` | エージェントの使い捨てのテスト・作業スクリプト（**コミットしない**） | |

- 画面の部品：`frontend/src/components/<画面>/`。2つ以上の画面で使うものは `frontend/src/shared/`（一覧は `shared/README.md`）。左のメニューは `components/menu/menuDefaults.ts`。
- 通信は `frontend/src/utils/apiClient.ts`（接続先とトークンを自動で付ける）。GET は `shared/hooks/useGatewayGet.ts`、一覧のページ送りは `shared/hooks/usePagedList.ts`。

## 起動・ビルド・テスト（ローカル）
- コンテナ：`docker compose up -d`（`php-web` ＝ ① `localhost:8080`、`express-api` ＝ ② `localhost:3001`、`mariadb-db` ＝ DB `localhost:3307`・DB名 `local_db`）
  - ② にライブラリを足したあとは `docker compose up -d --build -V express-api`（node_modules が古いままになる）
- 画面：`cd frontend` で `npm start`。⚠️ エージェントは **ポート 3100** で立てる（3000 は利用者が使う）。本番用は `npm run build`
- 型チェック：画面 `cd frontend` → `npx tsc --noEmit -p tsconfig.json`／② `cd backend-express` → `npm run typecheck`
- PHP の文法：`MSYS_NO_PATHCONV=1 docker exec dashboard-php-web-1 php -l /var/www/html/core/express_proxy.php`（コンテナの中では `backend/src/` が `/var/www/html/` になる）
- テスト：決まったテストの仕組みは無い。`bk/` に Node のスクリプトを書き、**① を通して**（`localhost:8080`）API を確かめ、Playwright で画面を確かめる（Active users の小窓は隠す）。
- DB に SQL を流す：下の「版を上げるとき」のコマンド（`--default-character-set=utf8mb4` を必ず付ける）

## 命名・やらないこと
- 版のブランチ名＝`frontend/src/utils/version.ts` の `newVersion`（例 `v2.2.352`）。update_log の SQL は `backend/scripts/sql/<日付>_update_log_<版>.sql`。
- コンポーネント専用の CSS はクラス名に接頭辞（例 `ev_`・`ts_`・`mn_`）を付けて `<style>` で持つ。
- ② の新しい request 名は snake_case（例 `event_list_page`・`frequent_screens`）。事業は本文の `category` ではなく `division` などで受ける（`category` はゲートウェイの鍵に入り、「ループ検知」の 502 になる）。
- コミットメッセージは英語。末尾に共著の行。commit と push は別のコマンド。push はブランチまで（マージは利用者が GitHub の PR で行う）。
- やらないこと：
  - `.env`・認証情報のファイルを読む／書く
  - 報告済みの版のブランチに直しを足す（直しは次の版）。版は1つずつ（並行で積まない）
  - 画面の URL を2段にする（`/a/b` は再読み込みで真っ白になる）
  - ① の確認の SQL で `information_schema` を使う（① では権限エラー #1044）
  - `bk/`・`DRAFT*.md`・`-H`・`backend-express/imp_tmp.ts` などの作業ファイルをコミットする

## 用語
- **①**：レンタルサーバー（PHP・本番の DB）。**②**：VPS（Express）。手順書では毎回どちらか書く。
- **事業**：`order` 注文営業（表 `master_data`）・`spec` 建売営業（`master_data_kaeru`。「Kaeru」）・`used` 中古リノベ（`master_data_resale`。「Resale」）。`staff.shop` は店舗ではなく事業の区分。
- **総反響・来場・次アポ・契約**：KPI。**実績日起算**＝それぞれの日付の月で数える（`backend-express/src/features/teamSummary/kpi.ts`）。**反響日起算**＝反響日の月で数える。
- **GET 化**：全件をブラウザへ送るのをやめ、② で絞り込み・ページ分けする（下の「画面を GET 化するとき」）。
- **予備（fallback）**：② に届かないときに今までの POST（①）で読むこと。
- **業務ガイド**：現場向けの説明記事（表 `guide_article`）。**テーブル定義書**：表 `table_definition`。

## 今までの重要な設計判断
- 新しい処理は ② に作り、① は中継だけにする（PHP→② へ順に移行中）。② に作った request は ① の許可リスト（`express_proxy.php` の2つ・GET は `db.php` の `GET_ALLOWED_REQUESTS`）に入れる。
- 読み込みは GET、書き込みは POST。手本は `landAcquisition/landApi.ts`・`database/DatabaseKaeru.tsx`。
- ① を通ると本文の `{}` が `[]` になる。形を保ちたい JSON は文字列で送り ② で parse する。
- ① は `SQL_SAFE_UPDATES` が有効。キー以外の WHERE の UPDATE は `SET SQL_SAFE_UPDATES=0/1` で挟む。
- ② に新しい環境変数を足したら、`docker-compose.prod.yml` の `environment:` にも足す。
- DB の日付は文字列が多い（`YYYY-MM-DD` と `YYYY/MM/DD` が混在）。月は「`-` を `/` にした先頭7文字」で比べる。ローカルの DB の時計は UTC、画面の日付は日本時間。
- 期間の選択肢は新しい順（降順）。
- ユーザーごとの画面の状態は `user_state`（`shared/userState/`）。

# ワークフローと改修ルール
- 指示書は `DRAFT.md`（リポジトリ直下）。「**要件読んで**」と言われたら `DRAFT.md` を読み、そこに書かれた内容を今回の依頼として扱うこと。
  - ⚠️ 2026-12-03 から。以前の指示書 `ReadMeClaude.md` は使わない（「指示書読んで」と言われたときも `DRAFT.md` を読む）。
  - このファイルは毎回上書きされる。**過去の依頼は残っていない前提で読む**こと。書かれていないものは対象外。
  - 依頼が完了しても、このファイルを書き換えたり消したりしないこと（次の依頼を書くのは利用者側）。
- 複雑なタスクや既存コードの改修を行う際は、必ず事前に変更計画を提示し、ユーザーの承認（許可）を得てから実装に着手すること。（`/away`（離席モード）で起動されたときも同じ。）
- 既存の動作するコードを、明示的な指示なく勝手にリファクタリングしないこと。
- テストコードやドキュメントを、確認なしに削除・変更・コメントアウトしないこと。
- 各指示ごとに編集内容をまとめて*ディレクトリ名* **ファイル名** **追加した関数名** **追加した府ファイル名**など。それをdocsディレクトリ内に書き出す。書き出してからセッション終了とする。**セッションごとではなく一度の指示ごと**なので、内容が細かくなってもよい。
- 長くなっていいので**追加、修正した関数もそのまま書く**こと。レビューが必要なため。
- 新たに追加したコンポネントなども長くなっていいので**そのまま書く**こと。レビューが必要なため。
- 作成して2日たったファイルはoldDocumentというディレクトリを用意して移動する

## 開発終了の条件
改修のあと、次の3つをすべて終えるまで「完了」と報告しないこと。終えていないものがあれば、完了ではなく「未確認」として何が残っているかを書く。
1. **コードの再読**：変更・追加したファイルを最初から読み直す。型・null・境界値・命名・コメントと実装の食い違い・消し忘れを確認する。
2. **実行テスト**：実際に動かして結果を確かめる。型チェックやビルドが通っただけでは完了にしない。
   - **本番と同じ経路で通す**。画面からの通信は ① の PHP（`backend/src/core/express_proxy.php`）を経由して ② へ届く。② を直接呼んで動いても、① を通した確認をしていなければ未確認とする。
   - ② だけにある新しい `request` を作ったら、`express_proxy.php` の `expressProxyRequests()` と `expressProxyExclusive()` の両方に入れる。入れないと ① が 404（該当する処理がありません）を返す。
   - ローカルでは ① が `localhost:8080/`、② が `localhost:3001/api/gateway`。トークン無しで ① に投げて 401（認証が必要です）が返れば ② まで届いている。404 なら許可リストの漏れ。
   - 画面は可能な限りブラウザ（Playwright）で表示して確かめる。
3. **リファクタリング**：今回変更・追加したコードに限って、重複・不要な処理・不要なコメント・使っていない変数や import を整理する。整理したあとは 2 の実行テストをもう一度通す。
   - 対象は今回の改修範囲だけ。既存の動作するコードを指示なくリファクタリングしない、という上のルールはそのまま守る。

## デザインポリシー
- UI のベンチマークは `frontend/src/components/header/GoogleReview.tsx` とする。
- 特に指示がない場合は、毎回 `GoogleReview.tsx` と、それを参照して作られたコンポーネントを基本にして作る。
  - 例：`header/StaffContractRate.tsx`、`header/IntroductorySummary.tsx`、`header/CompetitorSummary.tsx`、`header/EditBlackList.tsx`、`company/QuarterSummary.tsx`、`DailyAction.tsx`
- 合わせる点：コンポーネント専用の `<style>`（クラス名に接頭辞を付けて共通CSSを汚さない）、絞り込みバー、KPI カード、表（見出しクリックでの並べ替え・見出しの固定）、注意書きの枠、色・文字サイズ・余白・角丸。
- 全画面モーダルで開く画面は、閉じるボタンを `Header.tsx` が出すので、コンポーネント側に作らない。

## 版を上げるとき（ブランチを切るとき）
版を上げる指示を受けたら、以下の3つを**着手時点で**そろえること。デプロイ直前ではない。
1. `frontend/src/utils/version.ts` の `newVersion` を新しい版に（**ブランチ名と一致させる**）
2. `backend/scripts/sql/` に `update_log` へ1行入れるSQLファイルを作る（本番①用。`no` は AUTO_INCREMENT なので書かない）
3. **そのSQLをローカルDBにも流す**（忘れやすい。流さないとローカルの画面だけ更新履歴が欠ける）

```bash
MSYS_NO_PATHCONV=1 docker cp backend/scripts/sql/<作ったSQL> dashboard-mariadb-db-1:/tmp/ul.sql
MSYS_NO_PATHCONV=1 docker exec dashboard-mariadb-db-1 sh -c 'mariadb --default-character-set=utf8mb4 -uroot -p"$MARIADB_ROOT_PASSWORD" local_db < /tmp/ul.sql'
```

- `--default-character-set=utf8mb4` を必ず付ける。付けないと日本語が `Invalid utf8mb3 character string` で落ちる。
- パスワードは**コンテナ内の環境変数のまま**使い、値を画面に出さない。
- 入れ終えたら `SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;` で確認する。

## 業務ガイドの記事（v2.2.194〜）
画面（コンポーネント）を追加・修正したら、**そのたびに業務ガイドの記事も直す（無ければ作る）**こと。記事を直さないまま「完了」と報告しない。
1. 原稿は `backend/scripts/guide/articles/<事業>/<分類>-<並び順>.md`（事業は `order` 注文営業／`spec` 建売営業／`used` 中古リノベ／`common` 全事業共通）。ここを直す。
2. `node backend/scripts/guide/build-guide-sql.cjs <直した記事>`（例 `order/screen-050.md`）を流し、出てきた SQL を**その版の update_log の SQL ファイルの末尾に入れる**（記事のためだけの SQL ファイルは作らない）。
3. その SQL をローカルDBにも流す（「版を上げるとき」の 3 と同じ手順）。
4. 作業記録（docs）に、直した記事のタイトルと変えた点を書く。

- ⚠️ **現場の人が画面で手直しした記事でも、エージェントの内容を最優先する**（上書きする）。上書きの直前の内容は、スクリプトが出す SQL が `guide_history` に残すので消えない。
- ⚠️ タイトルを変えるときは、スクリプトの出力の前に `UPDATE guide_article SET title = '新' WHERE title = '旧';` を手で書く（書かないと別の記事として増える）。
- ⚠️ タイトルは事業が違っても重複できない。建売・中古の記事は末尾に「（建売営業）」「（中古リノベ）」を付ける。
- 書き方：
  - 読むのは現場の営業・マーケティング担当（非エンジニア）。
  - テーブル名・カラム名・システムの用語は出さない。
  - 表（`|` 区切り）は使えない。
  - 記事どうしのリンクは `[[タイトル]]`。
  - 画面を開くボタンは `[[画面:名前]]`（v2.2.196〜）。名前は `frontend/src/components/guide/guideScreens.ts` の `GUIDE_SCREENS` のキー。画面を説明する記事には最初の段落の下に置く。
    - 本文に画面の名前（`「顧客DB」`・`[[顧客DB]]`・かぎかっこ無しの初出）が出ると、表示のときに小さい「開く」ボタンが自動で付く（GuideMarkdown.tsx の expandMentions）。
- ⚠️ **画面（ページ・ヘッダーのメニューの項目）を追加・改名したら、`GUIDE_SCREENS` にも登録・修正する**（ページは menu/menuDefaults.ts の `MENU_DEFAULTS`（v2.2.339〜。以前は Menu.tsx の `MENU_CONFIG`）、メニューは Header.tsx の `menuMapping` と同じ条件にそろえる）。⚠️ キーの行は `    '名前': {` の形を崩さない（記事のスクリプトがこの形で名前を読む）。
  - `> 注意：` は黄色、`> 要確認：` は赤（社内ルールなど現場で確かめること）、それ以外の `>` は緑の枠になる。
- ⚠️ **左のメニューに項目を足す・直すとき（v2.2.339〜）**は、`frontend/src/components/menu/menuDefaults.ts` を直し、`node backend-express/node_modules/tsx/dist/cli.mjs backend/scripts/menu/build-menu-sql.ts` の出力を**その版の update_log の SQL の末尾に入れて**ローカルにも流す（表 `menu_item`。原稿に無い項目は消える）。`GUIDE_SCREENS` と業務ガイドの記事「左のメニュー」もそろえる。

## 画面を GET 化するとき（v2.2.291〜）
顧客の件数が膨大になってきたため、一覧の画面は順に GET 化する（全件をブラウザに送って画面で絞るのをやめ、② で絞り込み・ページ分けして1ページ分だけ返す）。手本は `frontend/src/components/database/DatabaseKaeru.tsx`・`DatabaseOrder.tsx` と ② の `backend-express/src/features/database/list.ts`。
- **GET で送る条件（key と value）は、画面の URL にも出す。URL に条件を付けて開いたら、その条件・ページで開くようにする**（再読み込み・共有で同じ一覧が出る）。共通の処理は `frontend/src/components/database/listUrl.ts`（`readListUrl`・`useListUrlSync`・`useOnListChange`）。
  - URL のキーは ② に送るキーと同じにする。ページは `page`、表示件数は `perPage`。
  - ⚠️ トークンなどの認証情報は URL に出さない。`request`・`category` など画面が決めるものも出さない。既定値と空の条件も出さない。
  - ⚠️ 既にある URL のパラメータ（顧客の編集を開く `?id=` など）は消さずに残す。
  - 絞り込みの欄は URL から戻した値が見えるように `value` を付ける。
- 新しい request は `express_proxy.php` の2つのリストと `db.php` の `GET_ALLOWED_REQUESTS` に入れる（上の「開発終了の条件」）。
- ② に届かないときは、今までの全件読み込み（POST・① の予備）に切り替えて画面で絞る。画面に残す絞り込みと ② の絞り込みは同じ条件にし、テストで条件ごとに件数と並びが一致することを確かめる。

## テーブル定義書（v2.2.301〜）
テーブルを作る・列を足す／消す・列やテーブルの意味を変えたら、**そのたびに定義書の原稿を直して SQL を出す**こと。直さないまま「完了」と報告しない。
1. 原稿は `backend/scripts/tabledef/tables/<テーブル名>.md`（1テーブル1ファイル。形は `build-tabledef-sql.cjs` の先頭のコメント）。無ければ作る。
   - 実物の列をすべて、実物の順に書く。出典は、改修で扱ったものは `改修`、値から推したものは `推論`（列ごとに `[推論]` で変えられる）。
   - ⚠️ 説明にお客様の名前・電話・住所などの実際の値を書かない。
2. `node backend/scripts/tabledef/build-tabledef-sql.cjs <直した原稿>`（例 `master_data.md`）を流し、出てきた SQL を**その版の update_log の SQL ファイルの末尾に入れる**（定義書のためだけの SQL ファイルは作らない）。
3. その SQL をローカルDBにも流す（「版を上げるとき」の 3 と同じ手順）。
4. 実物と原稿が合っているかを `--check <列の一覧.tsv>` で確かめる（列の一覧はローカルの information_schema.COLUMNS から「テーブル名<TAB>列名」で書き出す）。
5. 作業記録（docs）とデプロイ手順書に、直したテーブルを書く。
- 画面はヘッダーの「システム管理 → テーブル定義書」（`header/system/TableDefinition.tsx`。Master だけ・閲覧のみ）。② の `table_definition`（GET）で読む。型・NULL・既定値は ② が実物から読むので、原稿には書かない。
- ⚠️ 原稿に無い列の説明は、SQL を流すと消える（原稿が正）。

## 夜間モード（離席中に最後まで進めるための設定）
- 「夜間モードにして」と頼まれたら、`~/.claude/settings.json` に次の2つを足す（今ある設定は残す）。
  - `"permissions": { "denyInsteadOfPrompting": true }` … 確認が要る操作を、聞かずにその場で断って先へ進む（夜中に確認の画面で止まらない）
  - `"autoContinueAtUsageLimit": true` … 利用の上限に達したら、リセットを待って続きを進める
- 「夜間モードを解除して」と頼まれたら、この2つを消して元に戻す。
- ⚠️ 夜間モードのあいだは、設定ファイルの書き換え・`git push`・削除など確認が要る操作がすべて断られる。**解除も自分ではできない**（設定ファイルの書き換えが断られる）。解除は利用者が `~/.claude/settings.json` から2つを消す（または確認が出る状態で頼まれたときに戻す）。
- ⚠️ 夜間モードは全部のセッションに効く。朝には必ず解除する。
- 夜間モードと `/away`（離席モード）は一緒に使う。`/away` は進め方の決まり、夜間モードは確認の画面で止まらないための設定。
- ⚠️ 夜間モード中に断られやすいもの（実際に断られた例）と、その回り方：
  - `;`・`&&` でつないだコマンドやシェル変数 → 1回に1つのコマンドで実行する。込み入った処理は `bk/` に Node のスクリプトを書いて `node bk/xxx.cjs` で動かす
  - Docker Desktop の起動（`Start-Process`）→ できない。Docker が止まっていたら利用者に起動を頼む（確かめるのは `docker ps`）
  - 一時フォルダ（`C:\Users\SHINJI~1\...`）の読み取り → `git status` などで結果を確かめ直す
- セッションを始めたら、夜間モードが残っていないかを `~/.claude/settings.json` で確かめ、残っていれば利用者に伝える（自分では消せない）。

## デプロイ手順書（docs/deploy-v2.2.XXX.md）
- 版ごとに毎回書く（頼まれるのを待たない）。形は直前の版の手順書に合わせる。
- 何が変わるか（①②・SQL・PHP・画面のどれか）の表、実行の順序、各手順の【① SQL】【② VPS】などの見出し、終わったあとの動作確認、ローカルで確かめたこと、次の版でやること、最後に「## 学ぶべき知識（この版の作業から）」（Docker・Linux・Express・SQL・React を3つずつ、その版の作業に結びつけて）。
- ② の手順は `git fetch --depth 1 origin production` → `git checkout FETCH_HEAD` → `dcp build express-api` → `dcp up -d express-api`（`git pull`・`docker compose -f` は使わない）。
- ① の動作確認は `https://khg-marketing.info/dashboard/api/gateway/?request=...` にトークン無しで送り、401 なら届いている。

# セキュリティと禁止事項
- `.env` やクレデンシャル（パスワードやAPIキー等）が含まれるファイルは、いかなる理由があっても読み書きしないこと。
- システム全体に影響を与える破壊的なコマンド（`rm -rf`, DBの削除など）は実行しないこと。
- 実行すべきか迷うコマンドや処理については、必ずユーザーに事前確認すること。（ただし `/away`（離席モード）で起動されたときは、確認せずに離席モードのルールに従う。）

# コミュニケーション
- 応答は日本語で行うこと（コードや変数名は英語で可）。
- 返答は簡潔に行い、長々とした自明な説明は省略すること。

# コードスタイル（※プロジェクトに合わせて適宜変更してください）
- （例）TypeScriptの型は厳密に定義し、`any`の乱用は避けること。
- （例）エラーは握りつぶさず、適切なログ出力を実装すること。