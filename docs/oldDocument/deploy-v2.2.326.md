# デプロイ手順 v2.2.326　画面の読み込みの GET 化（販促媒体別・店舗別・カレンダー・トップの更新履歴）と見た目の統一

⚠️ v2.2.325 と続けて上げるときは `docs/deploy-v2.2.325-326.md`（2つの版をまとめた順番）を使う。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・業務ガイド9本（テーブルは変えない） | ① DB `backend/scripts/sql/2026-12-02_update_log_2.2.326.sql` |
| 2 | 新しい request（GET）：`customer_period`・`shop_period`（期間のぶんだけ）、`calendar_month`（1か月分）、`update_log_page`（更新履歴を10件ずつ）。`shop_list` の応答に `report_flag` | ② VPS `backend-express`（features/periodFilter.ts（新規）・calendarMonth.ts（新規）・customer/index.ts・shop/index.ts・updateLog.ts・shopList.ts・gateway/registry.ts） |
| 3 | GET の許可リストに4つ、`shop_list` に `report_flag` | ① PHP `backend/src/core/express_proxy.php`・`db.php`・`request_auth.php`・`backend/src/handlers/shop_list.php` |
| 4 | 販促媒体別・店舗別（開いたときは今月の5か月前〜今月）・カレンダー（全体表示で開く・作り直し）・トップの更新履歴を GET で読む。反響一覧・全社報告用フォーマット・反響推移（注文）の上部を顧客DB と同じ見た目に | Dashboard（frontend の build） |

## 順序
```
1. GitHub で v2.2.326 を production へマージ（PR）
2. ① SQL：2026-12-02_update_log_2.2.326.sql   ← ⚠️ 1回だけ
3. ② VPS：取り込んで express-api を作り直す
4. ① PHP：4ファイルをアップロード
5. Dashboard の画面を build してアップロード
```
- ⚠️ 3（②）を 5（画面）より先に。② に新しい request が無いあいだに画面だけ上がっても、画面は今までの POST（全件）に切り替えるので止まらない（遅いだけ）。
- ⚠️ 4（①）が無いと、新しい request は ① で 404 になり、画面は POST に切り替える（同じく止まらない）。

### 手順2　【① SQL】
```bash
mysql < 2026-12-02_update_log_2.2.326.sql
```
- 確認：`SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;` の先頭が 2.2.326。

### 手順3　【② VPS】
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

### 手順4　【① PHP】
次の4ファイルをアップロードする。
- `backend/src/core/express_proxy.php`（2つのリストに `customer_period`・`shop_period`・`calendar_month`・`update_log_page`）
- `backend/src/core/db.php`（GET_ALLOWED_REQUESTS に同じ4つ）
- `backend/src/core/request_auth.php`（REQUEST_AUTH_REQUIRED に同じ4つ）
- `backend/src/handlers/shop_list.php`（応答に `report_flag`）

### 手順5　【Dashboard の画面】
いつもどおり build して、アップロードする。

## 終わったら（動作確認）
1. トークン無しで ① に投げて 401 になること（404 なら手順4の漏れ）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=calendar_month" -H "Authorization: 4081Kokubu"
   ```
   `{"status":"error","message":"認証が必要です。"}` が返ればよい（`customer_period`・`shop_period`・`update_log_page` も同じ）。
2. トップ：更新履歴がカードの表で出て、下へ動かすと続きが出る。
3. 販促媒体別広告費・店舗別広告費（注文・建売）：開始月が今月の5か月前、終了月が今月で開く。月を変えると「読み込み中…」のあと数字が変わる。
4. カレンダー：全体表示で開き、日付・曜日の2行と店舗名が固定される。前の月・次の月で切り替わる。店舗表示で店舗を選ぶと月のカレンダーになる。日付を押してイベントを登録・変更できる。
5. 反響一覧・全社報告用フォーマット・反響推移（注文）：上の枠が顧客DB と同じ灰色のカードになっている。

## 切り戻し
- 画面だけ前の版に戻せば、今までの POST で読む（② の新しい request は使われなくなるだけ）。
- `shop_list` の `report_flag` は列が1つ増えるだけで、ほかの画面には影響しない。
