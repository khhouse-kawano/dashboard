# デプロイ手順 v2.2.334　予算・年収の取り込み・予算と年収の欄に文字・チームサマリーの担当者の並び

⚠️ v2.2.333 を先に上げること（v2.2.334 のブランチは v2.2.333 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 反響（inquiry_customer・inquiry_customer_kaeru）に予算 `budget`・年収 `annual_income` の列を足す | ① DB `backend/scripts/sql/2026-12-02_inquiry_budget_income.sql` |
| 2 | ポータルの取込で予算・年収を反響に入れる（タウンライフ・SUUMO は予算、HOME'S は予算と年収）。反響一覧の予備の読み込みに2列 | ① PHP `backend/src/handlers/portal/portal_money.php`（新規）・`portal/townlife_order.php`・`portal/suumo_order.php`・`portal/homes_order.php`・`listAction/list_order.php` |
| 3 | 事前アンケートの総予算・年収を、同じメールの反響と顧客DB の空いている欄に入れる。反響一覧の読み込みに2列。チームサマリー：幅のある値は中央値（manYen.ts 新規）・担当者は名簿（役職と社員番号つき）・ペルソナの見出し「顧客の◯◯」。資金計画書・競合分析も幅のある値は中央値 | ② VPS `backend-express`（features/teamSummary/manYen.ts（新規）・teamSummary/index.ts・persona.ts・beforeSurvey/budgetLink.ts（新規）・beforeSurvey/entry.ts・list/queries.ts・fundingPlan/mapping.ts・analysis/competitor.ts） |
| 4 | 今ある顧客の予算・年収を、タウンライフ・SUUMO・HOME'S・事前アンケートの答えから入れる（1回だけ） | ① DB `backend/scripts/sql/2026-12-02_inquiry_budget_income_backfill.sql` |
| 5 | 更新履歴1行・業務ガイド2本（「チームサマリー（注文・建売）」「顧客DB」を直す）・テーブル定義書7表（inquiry_customer・inquiry_customer_kaeru・master_data・before_survey・homes_db・suumo_db・townlife_db） | ① DB `backend/scripts/sql/2026-12-02_update_log_2.2.334.sql` |
| 6 | 画面：顧客の予算・年収の欄に文字（「2500～3000万円」）が入る・取込で予算・年収を顧客DB へ・チームサマリーの担当者は役職順・ペルソナの見出し | ① 画面 `frontend`（utils/moneyUtils.ts・information/TableInput.tsx・list/ListOrder.tsx・teamSummary/StaffTable.tsx・PersonaSection.tsx・TeamSummary.tsx・shared/sort/staffSorter.ts（新規）・utils/staffSorter.ts・shared/README.md・utils/version.ts） |

- ② の環境変数は足さない。新しい request も無い（express_proxy.php は変えない）。

## 順序
```
1. GitHub で v2.2.334 を production へマージ（PR。v2.2.333 のあと）
2. ① SQL：2026-12-02_inquiry_budget_income.sql            ← ⚠️ いちばん先（列が無いと 3・4 の反響一覧の読み込みと取込が失敗する）
3. ① PHP：portal/ の4本・listAction/list_order.php
4. ② VPS：取り込んで express-api を作り直す
5. ① SQL：2026-12-02_inquiry_budget_income_backfill.sql   ← 1回だけ（何度流しても同じ結果）
6. ① SQL：2026-12-02_update_log_2.2.334.sql               ← ⚠️ 1回だけ
7. ① 画面：ビルドして上げる
```

### 手順2　【① SQL】列を足す
```bash
mysql < 2026-12-02_inquiry_budget_income.sql
```
- 最後の `SHOW COLUMNS` が2つとも2行（budget・annual_income）出ればよい。何度流してもよい。

### 手順3　【① PHP】
`backend/src/handlers/portal/portal_money.php`（新規）・`portal/townlife_order.php`・`portal/suumo_order.php`・`portal/homes_order.php`・`backend/src/handlers/listAction/list_order.php` を上げる。
- ⚠️ `portal_money.php` を忘れると、ポータルの取込が全部止まる（3本が読み込む）。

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
- `git log` が v2.2.334 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順5　【① SQL】今ある顧客に入れる（1回だけ）
```bash
mysql < 2026-12-02_inquiry_budget_income_backfill.sql
```
- 一時テーブルを使うので、**1回の実行でまとめて流す**（phpMyAdmin なら、ファイルを1つのまま「インポート」で）。
- ローカル（顧客DB 約2.8万件・反響 約2.1万件）で5秒。
- 最後の確認の SELECT に、予算・年収が入った行の数が出る（ローカルでは master_data 予算 15,318・年収 9,091、inquiry_customer 予算 12,895・年収 7,840）。
- すでに予算・年収が入っている顧客は書き換えない（「0万円」「万円」・空は未入力とみなして入れる）。2回流しても結果は同じ。

### 手順6　【① SQL】
```bash
mysql < 2026-12-02_update_log_2.2.334.sql
```

### 手順7　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. 顧客DB で HOME'S のお客様を開く：「予算総額」「年収」に「2000万円～2500万円未満」のような値が出る（欄の後ろの「万円」と重なる「万円」は外して出る）。
2. 顧客の「予算総額」に「2500～3000」と入れて保存 → 開き直すと「2500～3000」のまま。「2,750」と入れると「2750」になる。
3. 反響一覧でタウンライフ・HOME'S の反響を顧客DB に取り込む → 顧客DB の予算（HOME'S は年収も）に入っている。
4. チームサマリー（注文）で課を選ぶ：
   - 担当者ごとの表が役職の順（課長・店長…一般）に並ぶ。「◯◯店 管理」は出ない
   - 顧客ペルソナの見出しが「顧客の年代（反響時の年齢）」「顧客の総予算」「顧客の年収」「顧客の重視項目」
   - 「顧客の総予算」の「未入力」が前より減っている
5. ポータルの取込（sync）の次の回の結果に `"errors":[]` が出ている（② の画面ではなく sync のログ）。

## 切り戻し
- ① の画面・① の PHP・② を前の版に戻す。列（手順2）と入れた予算・年収（手順5）はそのままでよい（前の版は列を読まないだけ。顧客DB の予算・年収は文字のまま残り、前の版の顧客の編集画面では数字だけが抜き出されて出るので、その間は編集しない）。
