# デプロイ手順 v2.2.319　システム管理の6画面を GET・30件ずつに

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・業務ガイド7本（スタッフ編集・追加／権限編集／店舗編集は新規。セキュリティログ／ポータル連携ログ／アクセス記録／ヘッダーのメニューを直す） | ① DB `backend/scripts/sql/2026-11-30_update_log_2.2.319.sql` |
| 2 | 新しい GET の request 6つを許可リストに（GET の許可リスト・転送の2つのリスト）。`header_staff_page` はトークン必須に | ① PHP `core/db.php`・`core/express_proxy.php`・`core/request_auth.php` |
| 3 | 新しい request（GET）：`header_staff_page`・`header_auth_page`・`header_shop_page`・`security_log_page`・`sync_log_page`・`access_log_page`。絞り込み・並べ替えをして30件ずつ返す。ログイン権限はその30名の総アクセス時間も | ② VPS `features/headerPages.ts`（新規）・`features/staffAdmin.ts`（`runAuthAccessTimesFor` を足した）・`gateway/registry.ts` |
| 4 | 6画面が GET で30件ずつ読み、表の下までスクロールすると続きを読む。条件は URL に出る。② に届かないときは今までの POST の全件読み込みに切り替える | Dashboard（frontend の build） |

- 表は変えていません（定義書の変更もありません）。
- 今までの POST の request（`header_staff_edit`・`header_edit_auth`・`header_auth_access_time`・`header_shop_edit`・`security_log_list`・`sync_log_list`・`access_log_list`）は残しています（画面の予備）。

## 順序
```
1. GitHub で v2.2.319 を production へマージ（PR）
2. ① SQL：2026-11-30_update_log_2.2.319.sql   ← ⚠️ 1回だけ
3. ① PHP
4. ② VPS
5. Dashboard の画面を build してアップロード     ← ⚠️ ① と ② のあと
```
- ⚠️ 画面は ① と ② のあとに。先に上げると GET が 400／404 になり、画面は今までの POST の全件読み込みに切り替えて動きます（壊れはしませんが速くなりません）。

### 手順2　【① SQL】更新履歴・業務ガイド
```bash
mysql < 2026-11-30_update_log_2.2.319.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```

### 手順3　【① PHP】
`backend/src/core/db.php`・`backend/src/core/express_proxy.php`・`backend/src/core/request_auth.php` をアップロードします。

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
- `git log` が v2.2.319 のマージのコミットならよいです。`STATUS` が `Up` のまま続けばよいです（`Restarting` なら `dcp logs --tail 60 express-api`）。
- 届いたかの確認（トークンを付けずに ① へ GET）：
  ```bash
  curl -s 'https://khg-marketing.info/dashboard/api/gateway/?request=security_log_page' -H 'Authorization: 4081Kokubu'
  ```
  `認証が必要です`（401）が返れば ② まで届いています。`該当する処理がありません`・400 なら手順3か手順4が済んでいません。

### 手順5　【Dashboard の画面】
いつもどおり build して、アップロードします。
- 新しいファイル：`src/shared/hooks/usePagedList.ts`・`src/components/header/system/headerPageRules.ts`
- 変えたファイル：`src/components/header/system/EditStaff.tsx`・`EditAuth.tsx`・`EditShop.tsx`・`SecurityLog.tsx`・`SyncLog.tsx`・`AccessLog.tsx`・`src/utils/version.ts`

## 終わったら（動作確認）
1. システム管理 → スタッフ編集・追加：今年度の人が30名出る。表の下までスクロールすると続きが出る。ステータスを選ぶとアドレスに `status=` が付き、その人だけになる。
2. 権限編集：30名と総アクセス時間が出る。スクロールで続き。
3. 店舗編集：30店舗が出て、スクロールで続き（全部で約70店舗）。
4. セキュリティログ・ポータル連携ログ・アクセス記録（明細のタブ）：直近7日の30行が出る。見出しを押すと並べ替えて読み直す。スクロールで続き。KPI・要注意の IP・タスクごとの最新・画面ごと／担当者ごとの集計は今までどおり。
5. ブラウザの開発者ツールの「ネットワーク」で、`request=…_page` の GET が出ていて、今までの `security_log_list` などの POST が出ていないこと。

## ローカルで測った大きさ（① 経由・1回目の読み込み）
- スタッフ編集・追加：240KB（768名）→ 30KB（30名）
- 権限編集：33KB（224名）＋ 総アクセス時間 2.6KB（全員分の計算に約13秒）→ 4.9KB（30名分の時間つき）
- 店舗編集：18KB（68店舗）→ 7.7KB（30店舗）
- セキュリティログ：813KB（2,000行）→ 15KB（30行）
- ポータル連携ログ：605KB（2,000行）→ 21KB（30行）
- アクセス記録：681KB（2,000行）→ 36KB（30行。集計を含む）

## 切り戻し
- 画面：前の build に戻すと、今までの POST の全件読み込みに戻ります。
- ② ：前の版に戻すと新しい request が無くなり、画面は自分で POST の全件読み込みに切り替えます（遅いが動く）。
- ① PHP：前のファイルに戻すと GET が 400 になり、画面は POST の全件読み込みに切り替えます。
- 手順2の更新履歴・業務ガイドは残してかまいません。
