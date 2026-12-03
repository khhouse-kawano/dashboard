# デプロイ手順 v2.2.339　左のメニューを見出しごとにまとめる（開閉・幅・アイコンだけの表示を人ごとに覚える）

⚠️ v2.2.338 のあと（v2.2.339 のブランチは v2.2.338 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 表を2つ作る：`menu_item`（左のメニューの項目）・`user_state`（ユーザーごとの画面の状態） | ① DB `backend/scripts/sql/2026-12-03_menu_item_user_state.sql` |
| 2 | 更新履歴1行・メニューの項目（注文16・建売20・中古8・不動産企画係21）・業務ガイド「左のメニュー」・テーブル定義書（menu_item・user_state） | ① DB `backend/scripts/sql/2026-12-03_update_log_2.2.339.sql` |
| 3 | 新しい request：`menu_items`（GET）・`user_state`（GET）・`user_state_save`（POST） | ② VPS `backend-express`（features/menuItems.ts・features/userState.ts（新規）・gateway/registry.ts） |
| 4 | 3つの request を ② へ渡す許可（express_proxy.php の2つのリスト）・GET の2つ（db.php の GET_ALLOWED_REQUESTS） | ① PHP `backend/src/core/express_proxy.php`・`backend/src/core/db.php` |
| 5 | 左のメニューの作り直し（components/menu/ 新規）・ヘッダー左上の ≡・shared/userState/（新規）・メニューの幅に合わせた右側の幅 | ① 画面 `frontend` |

- ② の環境変数は足さない。
- ⚠️ 表や ② が無くても画面は動く（画面の中のメニュー・ブラウザの写しで出す）。ただし開閉・幅が人ごとに残るのは全部そろってから。

## 順序
```
1. GitHub で v2.2.339 を production へマージ（PR。v2.2.338 のあと）
2. ① SQL：2026-12-03_menu_item_user_state.sql   ← ⚠️ 先に（表を作る。何度流してもよい）
3. ① SQL：2026-12-03_update_log_2.2.339.sql     ← ⚠️ 1回だけ（メニューの項目もここで入る）
4. ② VPS：取り込んで express-api を作り直す
5. ① PHP：express_proxy.php・db.php を上げる     ← ⚠️ ② のあと（先に上げると ② にまだ無い request で 404）
6. ① 画面：ビルドして上げる
```

### 手順2・3　【① SQL】
```bash
mysql < 2026-12-03_menu_item_user_state.sql
mysql < 2026-12-03_update_log_2.2.339.sql
```
- 1本目の最後の `SHOW TABLES` に2行（menu_item・user_state）出ればよい。
- 2本目のあとに確かめる：
  ```sql
  SELECT category, COUNT(*) FROM menu_item GROUP BY category;
  ```
  order 16・realty 21・spec 20・used 8 なら よい。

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
- `git log` が v2.2.339 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。
- 登録を確かめる（⚠️ 一覧は長いので tail ではなく全体から探す）：
  ```bash
  dcp logs --since 10m express-api > /tmp/x.log; grep -E "menu_items|user_state" /tmp/x.log
  ```
  menu_items・user_state・user_state_save の3つが出ればよい。

### 手順5　【① PHP】
`backend/src/core/express_proxy.php`・`backend/src/core/db.php` を ① の同じ場所へ上げる。

### 手順6　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. 注文営業でログインし、左のメニューが紺で「数値管理・顧客管理・予算管理・KPI推移・イベント管理」の見出しで並ぶこと。
2. 見出しを1つ閉じ、ヘッダー左上の ≡ でアイコンだけにする → 数秒待って再読み込みしても同じ形で出ること。
3. ① で保存されたことを見る：
   ```sql
   SELECT staff_id, state_key, value FROM user_state ORDER BY updated_at DESC LIMIT 5;
   ```
4. ブラウザの開発者ツールの Network で `request=menu_items` と `request=user_state` が 200 で返ること（404 なら手順5の PHP、502 なら手順4の ②）。

## 確かめたこと（ローカル）
- ① を通した API テスト 20/20（menu_items が menuDefaults.ts と一致（4事業・権限・スマホ・選ばれた表示の条件）、状態の保存と読み出し（{} が [] にならない）、人ごとに分かれる、本文の staff_id は無視、名前・JSON・16KB の検査、トークン無しは 401）
- 画面（Playwright）30/30（見出しの並び・紺と白・選ばれた表示（.category_menu.selected）・見出しの開閉が ② に残り別のブラウザでも戻る・≡ で 56px・右側の画面が広がる・幅のドラッグ（160〜360px、ダブルクリックで 200px、矢印キー）・縦のスクロール・スマホ（名前つき・280px）・② に届かないときの画面の中のメニュー・トップでは ≡ を出さない）
- テーブル定義書の原稿と実物の列の一致（--check）

## 切り戻し
- 画面を前の版に戻す（表と ② は残ってよい。使われなくなるだけ）。
