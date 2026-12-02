# デプロイ手順 v2.2.325 ＋ v2.2.326（2つの版をまとめて上げる）

- v2.2.325：認知媒体（当社を知ったきっかけ・複数選択）／ホームページ反響の反響媒体をラストクリック媒体に（詳しくは `docs/deploy-v2.2.325.md`）
- v2.2.326：販促媒体別・店舗別・カレンダー・トップの更新履歴の GET 化／反響一覧・全社報告用フォーマット・反響推移の上部の見た目（詳しくは `docs/deploy-v2.2.326.md`）

⚠️ v2.2.326 のブランチは v2.2.325 から切ってある（v2.2.326 に v2.2.325 の変更も入っている）。② と画面は、両方をマージしたあとに **1回だけ** 上げればよい。

## 順序
```
 1. GitHub で v2.2.325 を production へマージ（PR）→ 続けて v2.2.326 をマージ（PR）
 2. ① SQL：2026-12-01_update_log_2.2.325.sql   ← ⚠️ 1回だけ。列が無いと ② が反響を保存できないので必ず最初
 3. ① SQL：2026-12-02_update_log_2.2.326.sql   ← ⚠️ 1回だけ
 4. ② VPS：取り込んで express-api を作り直す（1回。両方の版が入る）
 5. ① PHP：11ファイルをアップロード
 6. Dashboard の画面を build してアップロード（1回）
 7. form_get を build して各ブランドサイトへアップロード
 8. ① SQL：2026-12-01_awareness_form_switch_2.2.325.sql   ← ⚠️ 7 のあと
 9. ① SQL：2026-12-01_awareness_backfill_2.2.325.sql      ← ⚠️ 4〜6 のあと
10. GTM の担当者へ依頼（docs/gtm/GTM担当者への依頼_見学クラウド_v2.2.325.txt）
```
- ⚠️ 2 を最初に（v2.2.325 の `awareness_media` の列）。② が列の無い DB に反響を書きに行くと、反響ごと保存できない（Unknown column）。
- ⚠️ 8 は 7 のあと。先に流すと、古いフォームの画面では「ご予約のきっかけ」の欄が消え、新しい欄も出ない。
- ⚠️ 9 は 4〜6 のあと。流したあとに古い画面で取り込むと、その顧客の認知媒体が入らない（入らないだけ。顧客情報で直せる）。

### 手順2・3　【① SQL】
```bash
mysql < 2026-12-01_update_log_2.2.325.sql
mysql < 2026-12-02_update_log_2.2.326.sql
```
- 確認：`SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;` の先頭が 2.2.326、次が 2.2.325。
- v2.2.325 の SQL の末尾の確認：5つの表の `awareness_media` がどれも `filled = 0`（まだ空）。`SELECT COUNT(*), SUM(order_flag), SUM(spec_flag) FROM last_click_medium;` が 22 件より多い。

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
- `git log` が v2.2.326 のマージのコミットで、`STATUS` が `Up` のまま続けばよい（`Restarting` なら `dcp logs --tail 60 express-api`）。

### 手順5　【① PHP】
次の11ファイルをアップロードする。
- v2.2.325（7ファイル）
  - `backend/src/core/allowed_columns.php`
  - `backend/src/core/last_click.php`（⚠️ 新規）
  - `backend/src/handlers/campaign_form.php`
  - `backend/src/handlers/informationAction/information_order.php`
  - `backend/src/handlers/informationAction/information_spec.php`
  - `backend/src/handlers/listAction/list_order.php`
  - `backend/src/handlers/listAction/list_spec.php`
- v2.2.326（4ファイル）
  - `backend/src/core/express_proxy.php`
  - `backend/src/core/db.php`
  - `backend/src/core/request_auth.php`
  - `backend/src/handlers/shop_list.php`

### 手順6　【Dashboard の画面】
いつもどおり build して、アップロードする。

### 手順7　【form_get】
`C:/Users/shinji-kawano/react/form_get` で build して、いつもどおり各ブランドサイトのフォームの場所へアップロードする（変えたのは `src/components/Form.tsx`・`Confirm.tsx`・`publicForm.css`・`MultiSelect.tsx`（新規））。
```bash
npx tsc -b && npx vite build
```

### 手順8　【① SQL】フォームの切り替え
```bash
mysql < 2026-12-01_awareness_form_switch_2.2.325.sql
```
- 末尾の確認の SELECT で、`awareness_on` が切り替えたフォームの数、`medium_on` が残したフォームの数（「ご予約のきっかけ」を特典の選択などに使っているもの）。ローカルでは 312 件・11 件。

### 手順9　【① SQL】今いる顧客の認知媒体
```bash
mysql < 2026-12-01_awareness_backfill_2.2.325.sql
```
- 流す前の値は `master_data_media_bk_20261201`・`master_data_kaeru_media_bk_20261201` に残る（戻し方は SQL の末尾）。

### 手順10　【GTM】
`docs/gtm/GTM担当者への依頼_見学クラウド_v2.2.325.txt` をそのまま送る。

## 終わったら（動作確認）
1. トークン無しで ① に投げて 401 になること（404 なら手順5の漏れ）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=calendar_month" -H "Authorization: 4081Kokubu"
   ```
2. v2.2.325：公開フォームで「当社を知ったきっかけ」を複数選んで送る → サンクスメール・社内通知・反響一覧の反響内容に「当社を知ったきっかけ：A、B」。取り込むと顧客情報の「認知媒体」に札で出る。
3. v2.2.326：
   - トップの更新履歴がカードの表で出て、下へ動かすと続きが出る
   - 販促媒体別・店舗別広告費が今月の5か月前〜今月で開く
   - カレンダーが全体表示で開き、月を切り替えられる
   - 反響一覧・全社報告用フォーマット・反響推移の上が灰色のカードになっている

## 切り戻し
- 画面・② を前の版に戻しても動く（v2.2.325 の列・表は残るだけ。v2.2.326 の新しい request は使われなくなるだけ）。
- form_get・フォームの切り替え・今いる顧客の認知媒体の戻し方は `docs/deploy-v2.2.325.md` の「切り戻し」。
