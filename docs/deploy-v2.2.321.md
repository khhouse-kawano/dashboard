# デプロイ手順 v2.2.321　かえるホームの物件（estaterobo の物件 CSV）を Dashboard に取り込む

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・新しい表 `kaeru_estate_property`（CSV の104列＋つなぎ・取り込みの5列。コメント付き）・定義書 | ① DB `backend/scripts/sql/2026-12-01_update_log_2.2.321.sql` |
| 2 | 新しい request `kaeru_estate:import`（sync から直接受ける。合い言葉 SYNC_LOG_SECRET。流量制限は sync 用と同じ） | ② VPS `features/kaeruEstate.ts`（新規）・`gateway/registry.ts`・`middlewares/publicFormRateLimit.ts` |
| 3 | ポータル連携ログの画面に、タスク `kaeru_estate` の説明「かえるホームの物件（建売）」 | Dashboard（frontend の build。`SyncLog.tsx`・`version.ts`） |
| 4 | 新しいタスク `kaeru_estate`：estaterobo にログイン → 物件 CSV を落とす → ② へ送る | sync（Heroku）`src/services/runKaeruEstate.ts`（新規）・`src/services/portalService.ts` ⚠️ オーナーが反映 |

- ① PHP の変更はありません（② へは sync が直接送るので、① の許可リストにも入れていません）。
- 業務ガイドの記事の変更はありません（新しい画面は無く、ポータル連携ログの画面はタスクの説明が1つ増えるだけ）。

## Heroku（sync）の Config Vars
| 変数名 | 中身 | 新規か |
|---|---|---|
| `ESTATEROBO_ID` | estaterobo のログインのメールアドレス | ⚠️ 新規 |
| `ESTATEROBO_PASS` | estaterobo のログインのパスワード | ⚠️ 新規 |
| `SYNC_LOG_SECRET` | ② の合い言葉（② の .env.prod と同じ値） | 既存（そのまま） |
| `SYNC_LOG_URL` | ② の送り先（無ければ本番の `https://api.khg-marketing.info/api/gateway`） | 既存（そのまま） |

## 順序
```
1. GitHub で v2.2.321 を production へマージ（PR）
2. ① SQL：2026-12-01_update_log_2.2.321.sql   ← ⚠️ 1回だけ。⚠️ ② より先に（表が無いと ② が 500）
3. ② VPS
4. Dashboard の画面を build してアップロード
5. sync（Heroku）：Config Vars に ESTATEROBO_ID・ESTATEROBO_PASS を入れ、sync をデプロイ  ← オーナー
6. sync で kaeru_estate を動かして確かめる（下の「終わったら」）
```

### 手順2　【① SQL】更新履歴・表・定義書
```bash
mysql < 2026-12-01_update_log_2.2.321.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW CREATE TABLE kaeru_estate_property\G
```
- 表は `CREATE TABLE IF NOT EXISTS` なので、もう一度流しても作り直しません（更新履歴の行は増えます）。

### 手順3　【② VPS】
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
- `git log` が v2.2.321 のマージのコミットならよいです。`STATUS` が `Up` のまま続けばよいです（`Restarting` なら `dcp logs --tail 60 express-api`）。
- 届いたかの確認（合い言葉を付けずに ② へ直接）：
  ```bash
  curl -s -X POST https://api.khg-marketing.info/api/gateway -H 'Content-Type: application/json' -d '{"request":"kaeru_estate","roll":"import"}'
  ```
  `合い言葉が違います` が返ればよいです。

### 手順4　【Dashboard の画面】
いつもどおり build して、アップロードします。
- 変えたファイル：`src/components/header/system/SyncLog.tsx`・`src/utils/version.ts`

### 手順5　【sync（Heroku）】⚠️ オーナー
- 置いたファイル：`src/services/runKaeruEstate.ts`（新規）・`src/services/portalService.ts`（`kaeru_estate` を actionMap と一覧に足した）
- 関数は3つ：`loginEstateRobo`（ログイン）・`downloadPropertyCsv`（物件検索の画面 `/estaterobo/search/?p=1` を開き、開けなければメニューの「物件」→「物件検索・編集」。「CSV出力」で落として Shift_JIS から直す）・`postToDashboard`（② へ200件ずつ）
- ⚠️ Dashboard の作業ではコミット・push していません（ファイルを置いただけ）。sync のリポジトリで反映してください。
- ⚠️ ログイン・ダウンロードの動きは、Dashboard の作業では確かめていません（estaterobo の認証情報が無いため）。sync の型チェックは通っています。
- 動かし方（例）：
  ```bash
  sync kaeru_estate
  ```

## 終わったら（動作確認）
1. sync のログに `[kaeru_estate] CSV を読みました（○件…）` と `[kaeru_estate] Dashboard に送りました {"saved":○,"linked":○,"unlisted":0,…}` が出る。
2. Dashboard のシステム管理 → ポータル連携ログに「かえるホームの物件（建売）」が成功で出る。
3. phpMyAdmin で：
   ```sql
   SELECT COUNT(*) n, SUM(listed) listed, COUNT(property_db_id) linked, MAX(imported_at) last FROM kaeru_estate_property;
   ```
   ローカルで 2026-12-01 の CSV を入れたときは n = 475・listed = 475・linked = 263 でした。
4. ログインに失敗したときは、sync のログに「estaterobo にログインできませんでした」と出て、画面の HTML とスクリーンショットが残ります（`logPageState`）。

## 切り戻し
- sync：portalService.ts の `kaeru_estate` の2行を消す（または targetTasks に入れない）と動きません。
- ② ：前の版に戻すと `kaeru_estate:import` が無くなり、sync は「送信に失敗」になります。
- 表 `kaeru_estate_property` は残してかまいません（ほかの処理は読んでいません）。
