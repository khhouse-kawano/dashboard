# デプロイ手順 v2.2.316　反響一覧（注文）の「詳細」：反響内容と事前アンケート

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・業務ガイド「反響一覧」・テーブル定義書（inquiry_customer の remarks の説明） | ① DB `backend/scripts/sql/2026-11-30_update_log_2.2.316.sql` |
| 2 | 過去の反響の remarks（反響内容）を埋める。SUUMO・HOME'S・タウンライフ・持ち家計画・ALLGRIT は元データ（suumo_db など）から、ホームページのフォームは反響の値から作り直す（前のご質問は「その他ご質問・ご要望」として残す）、残りの空の行は反響の値から（ALLGRIT は除く） | ① DB `backend/scripts/sql/2026-11-30_inquiry_remarks_backfill_2.2.316.sql` |
| 3 | 予備の処理：フォームの反響の remarks をまとめた文に（② と同じ）。一覧の予備で remarks も返す | ① PHP `handlers/campaign_form.php`・`handlers/listAction/list_order.php` |
| 4 | 反響一覧（注文）の読み込み：remarks が空のポータル反響（SUUMO・HOME'S・タウンライフ・持ち家計画・ALLGRIT）を元データから埋めてから返す。一覧に remarks を足す。フォームの受付で remarks をまとめた文に | ② VPS `features/list/inquiryRemarks.ts`（新規）・`features/list/index.ts`・`features/list/queries.ts`・`features/campaignForm/entry.ts`・`cli/printInquiryRemarksSql.ts`（新規。手順2の SQL を作る道具。本番では使わない） |
| 5 | 反響一覧（注文）：「事前アンケート」の列を「詳細」に。ポータル反響は反響内容、ポータル以外は事前アンケート（あれば）＋反響内容。モーダルを SaaS 風に | Dashboard（frontend の build） |

- request は増えていません（`list` の中身と `campaign_form` の `entry` の中身だけ）。① の許可リストの変更はありません。
- 表の列は増えていません（inquiry_customer.remarks の使い方が変わるだけ）。

## 順序
```
1. GitHub で v2.2.316 を production へマージ（PR）
2. ① SQL：2026-11-30_update_log_2.2.316.sql              ← ⚠️ 1回だけ
3. ① SQL：2026-11-30_inquiry_remarks_backfill_2.2.316.sql （何度流してもよい）
4. ① PHP
5. ② VPS
6. Dashboard の画面を build してアップロード
```
- ⚠️ 手順3は手順5（②）より先に。② を先に上げると、反響一覧を開いたときに ② がその期間のポータル反響を1件ずつ埋めるので、初回だけ一覧が少し遅くなります（壊れはしません）。
- 画面は ② のあとに。画面だけ先に上げると、古い ② が remarks を返さないので、「詳細」は事前アンケートがある行にしか出ません（壊れはしません）。

### 手順2　【① SQL】更新履歴・業務ガイド・定義書
```bash
mysql < 2026-11-30_update_log_2.2.316.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```

### 手順3　【① SQL】過去の反響の反響内容
```bash
mysql < 2026-11-30_inquiry_remarks_backfill_2.2.316.sql
```
- ローカル（約2万件）では3秒でした。最後に媒体ごとの件数（`n`）と埋まった数（`filled`）が出ます。
- ⚠️ 一時表（`CREATE TEMPORARY TABLE`）を使います（2026-09-08 の SQL などと同じ）。⚠️ `SQL_SAFE_UPDATES` は中で外して戻しています。
- 流したあと、ローカルではこうなりました（本番も近い形になるはずです）：ALLGRIT 以外の媒体は `filled` が `n` と同じ。ALLGRIT は `allGrit_db` に無い一部だけ空。

### 手順4　【① PHP】
`backend/src/handlers/campaign_form.php`・`backend/src/handlers/listAction/list_order.php` をアップロードします。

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
- `git log` が v2.2.316 のマージのコミットならよいです。`STATUS` が `Up` のまま続けばよいです（`Restarting` なら `dcp logs --tail 60 express-api`）。

### 手順6　【Dashboard の画面】
いつもどおり build して、アップロードします。
- 新しいファイル：`src/components/list/inquiryDetail.ts`
- 変えたファイル：`src/components/list/ListOrder.tsx`・`src/components/list/OrderModal.tsx`・`src/utils/version.ts`

## 終わったら（動作確認）
1. 注文営業で「反響一覧」を開く。左から2番目の列の見出しが「詳細」。
2. SUUMO・HOME'S・タウンライフ・ALLGRIT の行の虫眼鏡を押すと「詳細」が開き、「反響内容」だけが出る（ポータルから届いた項目が1行ずつ）。
3. ホームページ反響で事前アンケートの回答がある行（書類の形のボタン）を押すと、上に「事前アンケート」、下に「反響内容」（キャンペーン名・来場希望場所・お名前…）。
4. ホームページのフォームから新しく届いた反響の「反響内容」に、フォームの入力（ご質問を含む）が出る。
5. phpMyAdmin で：
   ```sql
   SELECT medium, COUNT(*) n, SUM(remarks <> '') filled FROM inquiry_customer GROUP BY medium ORDER BY n DESC LIMIT 15;
   ```

## 切り戻し
- 画面：前の build に戻す（列が「事前アンケート」に戻り、反響内容は出なくなる）。
- ② ：前の版に戻すと、一覧が remarks を返さず、ポータル反響を埋めなくなるだけです。フォームの remarks はご質問だけに戻ります。
- ① PHP：前のファイルに戻すと、予備の処理が前の形に戻るだけです。
- 手順3で埋めた remarks は残ります（戻す必要はありません。画面を戻すと使われません）。
