# デプロイ手順 v2.2.324　オーナーズハウス（なごみのブランド・一覧の GET 化）／重複のモーダルから取込済みの顧客を開く

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・ownershouse のブランド「なごみ」→「Nagomi」（6件）・業務ガイド4本 | ① DB `backend/scripts/sql/2026-12-01_update_log_2.2.324.sql` |
| 2 | GET の許可リストに `owners_house_admin_page` を追加 | ① PHP `backend/src/core/express_proxy.php`・`db.php`・`request_auth.php` |
| 3 | 新しい request `owners_house_admin_page`（GET）、保存で「なごみ」を Nagomi に読み替え、`inquiryDup` が `pg_id` を返す | ② VPS `backend-express`（features/ownersHouse/adminPage.ts・admin.ts・inquiryDup/index.ts・gateway/registry.ts） |
| 4 | オーナーズハウスの一覧を30件ずつ GET で読む、重複のモーダルに顧客を開くボタン | Dashboard（frontend の build） |

## 何が起きていたか
- オーナーズハウスで、なごみ工務店の古い物件は、ブランドが「なごみ」のまま登録されていた。② は「Nagomi」しか受け付けないため、保存すると「ブランドが不正です。」になっていた。

## 順序
```
1. GitHub で v2.2.324 を production へマージ（PR）
2. ① SQL：2026-12-01_update_log_2.2.324.sql   ← ⚠️ 1回だけ
3. ② VPS：取り込んで express-api を作り直す
4. ① PHP：backend/src/core の3ファイルをアップロード
5. Dashboard の画面を build してアップロード
```
- ⚠️ 3（②）を 4（①）・5（画面）より先にする。① だけ先に上げても、② に `owners_house_admin_page` が無いあいだは画面が今までの POST に切り替えるので、止まりはしない。

### 手順2　【① SQL】
```bash
mysql < 2026-12-01_update_log_2.2.324.sql
```
- ブランドの UPDATE は `SET SQL_SAFE_UPDATES = 0/1` で挟んである。
- 確認：
  ```sql
  SELECT brand, COUNT(*) FROM ownershouse GROUP BY brand;
  ```
  「なごみ」が無く、「Nagomi」が7件ほどになっていればよい。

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
- `git log` が v2.2.324 のマージのコミットで、`STATUS` が `Up` のまま続けばよい（`Restarting` なら `dcp logs --tail 60 express-api`）。

### 手順4　【① PHP】
次の3ファイルをアップロードする。
- `backend/src/core/express_proxy.php`（2つのリストに `owners_house_admin_page`）
- `backend/src/core/db.php`（GET_ALLOWED_REQUESTS に `owners_house_admin_page`）
- `backend/src/core/request_auth.php`（REQUEST_AUTH_REQUIRED に `owners_house_admin_page`）

### 手順5　【Dashboard の画面】
いつもどおり build して、アップロードする。

## 終わったら（動作確認）
1. トークン無しで ① に投げて 401 になること（404 なら手順4の漏れ）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=owners_house_admin_page" -H "Authorization: 4081Kokubu"
   ```
   `{"status":"error","message":"認証が必要です。"}` が返ればよい。
2. 画面「オーナーズハウス」：一覧が30件出て、下までスクロールすると続きが出る。種別などを変えると URL に条件が付く。
3. なごみ工務店の物件（例 薩摩川内市大王町平屋モデルハウス）を開き、ブランドが「Nagomi」と出て、「保存する」で保存できる。
4. 反響一覧の「重複」の札：取込済みで同じ事業の相手には、「取込」の列に青いボタンが出て、押すとその顧客の画面が開く。

## 切り戻し
- 画面だけ前の版に戻せば、一覧は今までの POST で読む（② の新しい request は使われなくなるだけ）。
- ブランドは「Nagomi」のままでよい（見学予約はもともと「なごみ」を Nagomi に読み替えていた）。
