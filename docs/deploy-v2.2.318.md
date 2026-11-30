# デプロイ手順 v2.2.318　ALLGRIT の事前アンケートのメール → 反響一覧の「詳細」と allGrit_db

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・allGrit_db に事前アンケートの列を 26 本（survey_ で始まる。コメント付き）・業務ガイド「反響一覧」・テーブル定義書（allGrit_db・inquiry_customer） | ① DB `backend/scripts/sql/2026-11-30_update_log_2.2.318.sql` |
| 2 | 許可リストに `allgrit_order_survey` を足す（① に PHP の処理は無い。② へ渡すだけ） | ① PHP `core/express_proxy.php`・`core/request_auth.php` |
| 3 | 新しい request `allgrit_order_survey`：アンケートの回答を反響の remarks の末尾に足し、allGrit_db の survey_ の列に入れる | ② VPS `features/list/allgritSurvey.ts`（新規）・`gateway/registry.ts` |
| 4 | 反響一覧（注文）の「詳細」：ALLGRIT の事前アンケートを「事前アンケート」の枠に分けて出す | Dashboard（frontend の build） |
| 5 | ALLGRIT の事前アンケートのメールを5分おきに読んで ② に送る | GAS `backend/scripts/gas/AllgritOrderSurveyMail.gs`（新規） |

- 新しい request が1つ増えます（`allgrit_order_survey`。合い言葉は MEMBER_ENTRY_KEY）。

## 順序
```
1. GitHub で v2.2.318 を production へマージ（PR）
2. ① SQL：2026-11-30_update_log_2.2.318.sql   ← ⚠️ 1回だけ
3. ① PHP
4. ② VPS
5. Dashboard の画面を build してアップロード
6. GAS を作ってトリガーを入れる               ← ⚠️ いちばん最後
```
- ⚠️ 手順2（列を足す）は手順4（②）より先に。② を先に上げると、アンケートを入れるときに列が無くて 500 になります。
- ⚠️ GAS は ② のあとに。② が古いうちに動かすと、② が「該当する処理がありません」を返します（壊れはしません。② を上げたあとの実行で、直近1日分を送り直します）。

### 手順2　【① SQL】更新履歴・allGrit_db の列・業務ガイド・定義書
```bash
mysql < 2026-11-30_update_log_2.2.318.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW COLUMNS FROM allGrit_db LIKE 'survey%';
```
- `SHOW COLUMNS` で 26 行出ればよいです。
- 列は `ADD COLUMN IF NOT EXISTS` なので、もう一度流しても列は増えません（更新履歴の行は増えます）。

### 手順3　【① PHP】
`backend/src/core/express_proxy.php`・`backend/src/core/request_auth.php` をアップロードします。

### 手順4　【② VPS】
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
- `git log` が v2.2.318 のマージのコミットならよいです。`STATUS` が `Up` のまま続けばよいです（`Restarting` なら `dcp logs --tail 60 express-api`）。
- 届いたかの確認（トークンも合い言葉も付けずに ① へ）：
  ```bash
  curl -s -X POST https://khg-marketing.info/dashboard/api/gateway/ -H 'Content-Type: application/json' -d '{"request":"allgrit_order_survey"}'
  ```
  `合い言葉が違います` が返れば ② まで届いています（`該当する処理がありません` なら手順3か手順4が済んでいません）。

### 手順5　【Dashboard の画面】
いつもどおり build して、アップロードします。
- 変えたファイル：`src/components/list/ListOrder.tsx`・`src/components/list/OrderModal.tsx`・`src/components/list/inquiryDetail.ts`・`src/utils/version.ts`

### 手順6　【GAS】
ALLGRIT の通知メール（件名「【ALL GRIT】ご来店前の事前アンケートに新規のお問合せをいただきました。」、差出人 contact@auka.jp）が届く Gmail のアカウントで作ります。
1. 新しいプロジェクトを作り、`backend/scripts/gas/AllgritOrderSurveyMail.gs` の中身を貼る。
2. スクリプト プロパティに `MEMBER_ENTRY_KEY` を入れる（ほかの GAS（会員登録など）と同じ値）。
3. `AllgritOrderSurveyMail` を手で1回実行し、Gmail と外部への送信を許可する。実行ログの最後が `おわり: 追加 … 件 / …` ならよいです。
4. トリガー：`AllgritOrderSurveyMail`・時間主導型・**5分おき**。
- 毎回、直近1日のメールを読みます。同じメールは ② が二度足さないので、何度動いても二重になりません。
- 反響がまだ反響一覧に無いアンケートは「反響がまだ無い」と数えて、次の実行で読み直します（ALLGRIT の反響の取り込みは30分おき）。
- ⚠️ 実行ログにはお客様の名前・連絡先は出しません（ALLGRIT のお客様IDだけ）。

## 終わったら（動作確認）
1. GAS の実行ログで `追加` または `追加済み` が数えられている（アンケートのメールがあれば）。
2. 注文営業で「反響一覧」を開き、媒体 ALLGRIT に絞る。事前アンケートが届いた人の「詳細」のボタンが書類の形になり、押すと上に「事前アンケート」（受信日・年齢・検討を始めた時期…）、下に「反響内容」。
3. phpMyAdmin で：
   ```sql
   SELECT id_allGrit, survey_date_allGrit, survey_start_allGrit, survey_budget_allGrit
     FROM allGrit_db WHERE survey_date_allGrit IS NOT NULL ORDER BY survey_date_allGrit DESC LIMIT 10;
   ```

## 切り戻し
- GAS：トリガーを消す（アンケートが足されなくなるだけ）。
- 画面：前の build に戻すと、事前アンケートは「反響内容」の下にそのまま続けて出ます。
- ② ：前の版に戻すと `allgrit_order_survey` が無くなるだけです（GAS は「該当する処理がありません」になる）。
- ① PHP：前のファイルに戻すと、① を通る確認の経路が 404 になるだけです（GAS は ② に直接送る）。
- 手順2で足した列と、足した remarks は残ります（戻す必要はありません）。
