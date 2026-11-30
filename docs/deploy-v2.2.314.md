# デプロイ手順 v2.2.314　ALLGRIT の全項目の取り込み・同期で顧客DBへ・HOME'S のログイン・中古の顧客編集・公式LINE を ALLGRIT と表示

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | `allGrit_db` に CSV の全項目を入れる列を 33 個足し、全 50 列にコメントを付ける | ① DB `backend/scripts/sql/2026-11-30_allgrit_db_all_columns.sql` |
| 2 | 更新履歴1行・テーブル定義書（allGrit_db）・業務ガイド4本（反響一覧・顧客DB の注文と建売） | ① DB `backend/scripts/sql/2026-11-30_update_log_2.2.314.sql` |
| 3 | ALLGRIT の受け口：追加した列を保存する。反響（inquiry_customer）に remarks（全項目を「見出し：値」で1行ずつ）とフリガナを入れる。前から入っている行の空の remarks・フリガナ・追加した列を埋める（入っている値・LINE登録日は変えない） | ① PHP `handlers/allgrit_db_order.php`・`handlers/portal/allgrit_order.php` |
| 4 | 反響一覧の「取込」（list:insert）：ALLGRIT の反響なら、反響の remarks を顧客DBの備考の後ろに付け、性別・生年月日・予算・電話可能な時間帯・動機・希望エリアを顧客DBの空の列に入れる | ② VPS `features/list/allgritSync.ts`（新規）・`features/list/save.ts` |
| 5 | ALLGRIT：CSV の全項目を送る・remarks を作る・店舗判定に「建築希望エリア（第1）」を足す。HOME'S：ログインの入力欄を位置ではなく name で探す・ログインできたか確かめる | sync（Heroku）ブランチ `v2.2.314-allgrit` |
| 6 | 顧客DB の媒体の絞り込み：「公式LINE」と「ALLGRIT」を同じ媒体として比べる（どちらの名前で入っている顧客も出る） | ② VPS `features/database/list.ts` |
| 7 | 中古（と建売）の顧客の編集が開くと落ちる不具合：物件名が空の物件を、物件の候補に入れない（v2.2.301 から sync が物件DB に物件名の無い物件を足すことがあり、`null.includes` で落ちていた） | Dashboard（frontend の build） |
| 8 | 媒体の「公式LINE」を、すべての画面で「ALLGRIT」と表示する（DB の値は変えない）。共通の関数 `src/shared/format/mediumLabel.ts`（新規）。顧客の編集の反響媒体は、DB が ALLGRIT の顧客も「ALLGRIT」が選ばれた状態で開く（以前は空欄に見えていた）。顧客DB の媒体の選択肢は値も ALLGRIT（アドレスに `medium=ALLGRIT`） | Dashboard（frontend の build） |
| 9 | 版の番号 | Dashboard（frontend の build） |

- ⚠️ 手順2（列の追加）は手順4（① PHP）より先に。PHP が先だと新しい列への INSERT が `Unknown column` で落ち、ALLGRIT の取り込みがまるごと巻き戻ります（反響一覧にも入りません）。
- ⚠️ sync（手順6）は最後に。先に上げても ① の古い PHP が新しい項目を捨てるだけで壊れませんが、その回の remarks は入りません（① を上げた次の回に埋まります）。
- このブランチは v2.2.313 から切っています。v2.2.313 がまだマージされていなければ、この PR に v2.2.313 の分（全社報告用フォーマットの読み込み）も入ります。

## 順序
```
1. GitHub で v2.2.314 を production へマージ（PR）
2. ① SQL：2026-11-30_allgrit_db_all_columns.sql   （何度流してもよい）
3. ① SQL：2026-11-30_update_log_2.2.314.sql      ← ⚠️ 1回だけ
4. ① PHP
5. ② VPS
6. sync（Heroku）
7. Dashboard の画面を build してアップロード
```

### 手順2　【① SQL】列の追加
```bash
mysql < 2026-11-30_allgrit_db_all_columns.sql
```
確認：
```sql
SHOW FULL COLUMNS FROM allGrit_db;
```
- 50 行あり、すべての行の `Comment` に説明が入っていればよいです。

### 手順3　【① SQL】更新履歴・定義書・業務ガイド
```bash
mysql < 2026-11-30_update_log_2.2.314.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```

### 手順4　【① PHP】
`backend/src/handlers/allgrit_db_order.php`・`backend/src/handlers/portal/allgrit_order.php` をアップロードします。

### 手順5　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
git log -1 --oneline
```
```bash
dcp build express-api
```
```bash
dcp up -d express-api
dcp ps express-api
```
- `git log` が v2.2.314 のマージのコミットならよいです。`STATUS` が `Up` のまま続けばよいです（`Restarting` なら `dcp logs --tail 60 express-api`）。
- request は増えていません（`list` の `insert` と `database_list` の中身だけ）。① の許可リストの変更はありません。
- ⚠️ ② を画面より先に上げてください。画面だけ先に上げると、顧客DB で媒体「ALLGRIT」を選んだとき、古い ② が「ALLGRIT」の名前の顧客しか返さず、「公式LINE」の名前の顧客が出ません。

### 手順6　【sync（Heroku）】
sync のリポジトリで、`v2.2.314-allgrit` を確かめてから main に入れて Heroku へ送ります（dist もコミット済みです）。
```bash
git switch main
git merge v2.2.314-allgrit
git push origin main
git push heroku main
```
- 変えたファイル：`src/services/runAllGrit.ts`・`src/services/runHomesOrder.ts`（と `dist/` の同じ2本）
- 次の ALLGRIT の実行のあと、Heroku のログにエラーが無く、エラーメールが来なければよいです。① の返事に `inquiry_filled`（埋めた反響の数）・`raw_filled` が付きます。初回は前から入っている行の数だけ埋まり、2回目からは 0 になります。
- 次の HOME'S の実行で、4ブランド（KH・DJH・JH・PG HOUSE）とも「ログイン成功」が出ればよいです。ログインできなかったときは「ログイン画面のままです」のエラーメールが届きます。

### 手順7　【Dashboard の画面】
いつもどおり build して、アップロードします。
- 新しいファイル：`src/shared/format/mediumLabel.ts`
- 変えたファイル：
  - 中古の顧客編集：`src/components/information/InformationEditResale.tsx`・`InformationEditKaeru.tsx`・`src/utils/informationUtils.ts`
  - 公式LINE → ALLGRIT：`src/components/` の `list/`（ListOrder・ListKaeru・ListResale・DuplicateBadge）・`database/`（DatabaseOrder・DatabaseKaeru・DatabaseResale・PropertyRegister・PropertySummary）・`information/`（TableMedium・TableInterview）・`map/`（MapOrder・MapKaeru・MapResale）・`shop/`（ShopOrder・ShopKaeru）・`shopTrend/`（ShopTrendOrder・ShopTrendKaeru・ShopTrendResale）・`customer/`（CustomerOrder・CustomerKaeru）・`customerTrend/CustomerTrendKaeru.tsx`・`header/system/BudgetTable.tsx`・`header/inquiry/DuplicateInquirySummary.tsx`・`header/claude/ClaudeAnalysisResult.tsx`・`BudgetAccounting.tsx`・`CancelList.tsx`・`CustomerListModal.tsx`・`InterviewLog.tsx`・`src/shared/README.md`
  - `src/utils/version.ts`

## 終わったら（動作確認）
1. phpMyAdmin で、ALLGRIT の反響に remarks が入ったかを確かめる（sync の次の実行のあと）：
   ```sql
   SELECT COUNT(*), SUM(remarks <> '') FROM inquiry_customer WHERE medium = 'ALLGRIT';
   ```
   - 2つ目の数が増えていればよいです（CSV の取り込み条件に合う反響の数まで。KH・DJH の両方）。
2. 注文営業で「反響一覧」を開き、未取込の ALLGRIT の反響を1件取り込む。顧客DBで開いて、
   - 備考に「お名前：…」から始まる行が並んでいる（事前アンケートがある人はその下）
   - 性別・予算・希望エリアなどが ALLGRIT に入っている値になっている（ALLGRIT 側が空の項目は空のまま）
3. ALLGRIT 以外の反響を取り込んだときは、今までと同じ（備考は事前アンケートだけ）。
4. 中古リノベの「顧客DB」で「編集」を押すと、顧客の編集が開く（画面が白くならない）。建売も同じ。
5. 注文・建売の「顧客DB」：媒体の選択肢に「公式LINE」が無く「ALLGRIT」がある。ALLGRIT を選ぶと、表の媒体がすべて「ALLGRIT」の顧客が出る（件数は以前の「公式LINE」と「ALLGRIT」の合計に近い）。
6. 媒体が ALLGRIT の顧客の編集を開くと、反響媒体に「ALLGRIT」が選ばれている。
7. 反響一覧・反響MAP・広告費・反響推移などで「公式LINE」の文字が出ない。

## 切り戻し
- ② ：前の版に戻すと、取込で ALLGRIT の値を足さなくなるだけです（備考は事前アンケートだけに戻る）。⚠️ 画面が v2.2.314 のままだと、顧客DB の ALLGRIT の絞り込みで「公式LINE」の名前の顧客が出なくなります（画面も戻すなら一緒に）。
- ① PHP：前のファイルに戻すと、追加した列・remarks を保存しなくなるだけです。足した列は残しておいてかまいません（古い PHP は使いません）。
- sync：main を前のコミットに戻して `git push heroku main`。⚠️ HOME'S のログインも前の（失敗する）形に戻ります。
