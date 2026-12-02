# デプロイ手順 v2.2.331　顧客の年齢（現在の年齢・反響時の年齢）

⚠️ v2.2.330 を先に上げること（v2.2.331 のブランチは v2.2.330 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 列を足す：`current_age`（現在の年齢）・`current_age_date`（その年齢だった日）を master_data・master_data_kaeru・master_data_resale・inquiry_customer に | ① DB `backend/scripts/sql/2026-12-02_customer_current_age.sql` |
| 2 | 更新履歴1行・業務ガイド1本（顧客DB に「年齢」）・テーブル定義書4つ | ① DB `backend/scripts/sql/2026-12-02_update_log_2.2.331.sql` |
| 3 | 保存の許可リストに2列・フォームの予備で年齢を反響に・HOME'S の取り込みで age_homes を反響に・反響一覧の読み込みに2列 | ① PHP `core/allowed_columns.php`・`handlers/campaign_form.php`・`handlers/portal/homes_order.php`・`handlers/listAction/list_order.php` |
| 4 | フォームの受付で年齢を反響に・保存の許可リストに2列・反響一覧の読み込みに2列・一時的な受け口 `age_backfill_import`（GAS から） | ② VPS `backend-express`（features/customerAge.ts・customerAgeImport.ts（新規）・campaignForm/entry.ts・information/masterDataColumns.ts・list/queries.ts・gateway/registry.ts） |
| 5 | 顧客情報の生年月日の横に「34歳(反響時32歳)」・保存で現在の年齢を残す・反響の取込で年齢を顧客DBへ | ① 画面 `frontend`（utils/informationUtils.ts・information/InformationEdit.tsx・list/ListOrder.tsx・utils/version.ts） |
| 6 | これまでの顧客・反響に年齢を入れる（生年月日・pgcloud・homes_db から） | ① DB `backend/scripts/sql/2026-12-02_customer_current_age_backfill.sql`（1回だけ） |
| 7 | 過去500日の通知メールの「年齢：」を入れる | GAS `backend/scripts/gas/AgeBackfill.gs`（1回だけ） |

## 順序
```
1. GitHub で v2.2.331 を production へマージ（PR。v2.2.330 のあと）
2. ① SQL：2026-12-02_customer_current_age.sql        ← ⚠️ 必ず最初（列が無いと 3・4 で反響の受付・保存・取込が失敗する）
3. ① SQL：2026-12-02_update_log_2.2.331.sql           ← ⚠️ 1回だけ
4. ① PHP：4ファイル
5. ② VPS：取り込んで express-api を作り直す
6. ① 画面：ビルドして上げる
7. ① SQL：2026-12-02_customer_current_age_backfill.sql   ← 5・6 のあと（何度流しても同じ）
8. GAS：AgeBackfill.gs を1回動かす                    ← 5 のあと（② の受け口が要る）
```
- ⚠️ **2 を最初に。** 列が無いまま 4・5 を上げると、フォームの受付・HOME'S の取り込み・顧客情報の保存が「Unknown column」で失敗する。
- ② の環境変数は足さない（GAS の合い言葉は今ある MEMBER_ENTRY_KEY）。
- sync（/projects/sync）は変えない。HOME'S の年齢（age_homes）は今も sync から ① の homes_db_order に届いている。反響への入れ方は ① の portal/homes_order.php で直した（HOME'S の取り込みは ① だけで、② には無い）。

### 手順2・3　【① SQL】
```bash
mysql < 2026-12-02_customer_current_age.sql
mysql < 2026-12-02_update_log_2.2.331.sql
```
- 1つ目の最後に `SHOW COLUMNS` が4回出て、どれも `current_age`・`current_age_date` の2行ならよい。

### 手順4　【① PHP】
`backend/src/core/allowed_columns.php`・`backend/src/handlers/campaign_form.php`・`backend/src/handlers/portal/homes_order.php`・`backend/src/handlers/listAction/list_order.php` を上げる。

### 手順5　【② VPS】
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
- `git log` が v2.2.331 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順6　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

### 手順7　【① SQL】これまでの顧客・反響に年齢を入れる
```bash
mysql < 2026-12-02_customer_current_age_backfill.sql
```
- 最後に表ごとの「年齢が入った行の数」が出る（ローカルでは master_data 11,223・master_data_kaeru 26・master_data_resale 4・inquiry_customer 9,872）。
- ⚠️ phpMyAdmin で流すときは、1回の実行でまとめて流す（途中で一時テーブルを使う）。

### 手順8　【GAS】過去500日の通知メール
1. 「年齢：」の通知メールが届く Gmail の GAS プロジェクトに `backend/scripts/gas/AgeBackfill.gs` を足す。
2. スクリプト プロパティに `MEMBER_ENTRY_KEY` があるか確かめる（会員登録の GAS と同じ値。無ければ足す）。
3. `runAgeBackfill` を1回手で実行する。以後は自動で続き、終わると実行ログに「すべて終わりました」と出る。
- 止めたいときは `stopAgeBackfill`、最初からやり直すときは `resetAgeBackfill` → `runAgeBackfill`。何度送っても結果は同じ。
- 終わったら、プロジェクトから AgeBackfill.gs を消してよい。

## 終わったら（動作確認）
1. 顧客DB で生年月日が入っているお客様を開く → 生年月日の横に「○歳(反響時○歳)」。
2. 生年月日が無く、フォームで年齢を入れたお客様を開く → 同じように出る。
3. ホームページのフォームで年齢を入れて送る → 反響一覧から取り込んだお客様に年齢が出る。
4. GAS の受け口が届くこと（合い言葉なしなら 401）：
   ```bash
   curl -s -X POST https://api.khg-marketing.info/api/gateway -H "Content-Type: application/json" -d '{"request":"age_backfill_import"}'
   ```
   「合い言葉が違います」が返ればよい。

## あとで消すもの（手順8が終わったら・次の版でよい）
- ② の一時的な受け口：`backend-express/src/features/customerAgeImport.ts` と、`gateway/registry.ts` の `age_backfill_import` の登録。

## 切り戻し
- 画面・② を前の版に戻しても、足した列は使われなくなるだけ（消さなくてよい）。
