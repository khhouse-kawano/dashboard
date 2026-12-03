# デプロイ手順 v2.2.342　画面の上のラベル（見出し・メニュー名）とブックマーク／反響通知メールの「お問い合わせのきっかけ」を戻す

⚠️ v2.2.341 のあと（v2.2.342 のブランチは v2.2.341 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | `staff` に列 `bookmarks`（TEXT・JSON）を足す・更新履歴1行・テーブル定義書（staff）・業務ガイド3本（「左のメニュー」「ヘッダーのメニュー」を直し、「ブックマーク」を新しく） | ① DB `backend/scripts/sql/2026-12-03_update_log_2.2.342.sql` |
| 2 | 新しい request：`bookmarks`（GET）・`bookmark_save`（POST）。反響通知メールの「お問い合わせのきっかけ」（② の送信分） | ② VPS `backend-express`（features/bookmarks.ts（新規）・gateway/registry.ts・features/campaignForm/mailTemplate.ts・entry.ts（コメントだけ）） |
| 3 | 2つの request を ② へ渡す許可（express_proxy.php の2つのリスト）・GET の `bookmarks`（db.php の GET_ALLOWED_REQUESTS）。反響通知メール（① の予備の送信分） | ① PHP `backend/src/core/express_proxy.php`・`backend/src/core/db.php`・`backend/src/handlers/campaign_form.php` |
| 4 | 全画面の上に「見出し　メニュー名」と ☆、左のメニューのいちばん上に「ブックマーク」、各画面の中の機能名を消す（ヘッダーのメニューから開く画面のパンくずもラベルに置き換え） | ① 画面 `frontend` |

- ② の環境変数は足さない。
- ⚠️ 反響通知メール：取り込み業者（DJH）の取り込みが崩れたため、見出しを「お問い合わせのきっかけ」に戻した。値は「媒体（medium）」を出し、無いときだけ「当社を知ったきっかけ（awareness）」を出す。備考（remarks）は変えていない。

## 順序
```
1. GitHub で v2.2.342 を production へマージ（PR。v2.2.341 のあと）
2. ① SQL：2026-12-03_update_log_2.2.342.sql   ← ⚠️ 1回だけ（列を足す ALTER が入っている）
3. ② VPS：取り込んで express-api を作り直す
4. ① PHP：express_proxy.php・db.php・campaign_form.php を上げる   ← ⚠️ ② のあと
5. ① 画面：ビルドして上げる
```

### 手順2　【① SQL】
```bash
mysql < 2026-12-03_update_log_2.2.342.sql
```
確かめる：
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW COLUMNS FROM staff LIKE 'bookmarks';
```
いちばん上が 2.2.342、`bookmarks` が1行出れば よい。
- ⚠️ 2回流すと ALTER が「Duplicate column name」で止まる（列はもうあるので、そのあとの文だけ流せばよい）。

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
- `git log` が v2.2.342 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。
- 登録を確かめる（⚠️ 一覧は長いので tail ではなく全体から探す）：
  ```bash
  dcp logs --since 10m express-api > /tmp/x.log; grep -E "bookmark" /tmp/x.log
  ```
  bookmarks・bookmark_save の2つが出ればよい。

### 手順4　【① PHP】
`backend/src/core/express_proxy.php`・`backend/src/core/db.php`・`backend/src/handlers/campaign_form.php` を ① の同じ場所へ上げる。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. どの画面でも、上に「数値管理　全社報告用フォーマット」のような見出しとメニュー名が出て、画面の中に同じ名前が二重に出ていないこと。
2. ☆ にマウスを乗せると「クリックするとブックマークに登録されて簡単にアクセスできます」が出ること。
3. ☆ を押すと ★ に変わり、中央に「（見出し）（名前）をブックマーク登録しました」が2秒出て、左のメニューの「ブックマーク」にすぐ並ぶこと。もう一度押すと外れること。
4. ブックマークが0件のとき、左のメニューの「ブックマーク」の下に「☆ をクリックするとブックマーク登録されて便利」の吹き出しが出ること。
5. ① で保存されたことを見る：
   ```sql
   SELECT id, bookmarks FROM staff WHERE bookmarks IS NOT NULL LIMIT 5;
   ```
6. ブラウザの開発者ツールの Network で `request=bookmarks` が 200 で返ること（404 なら手順4の PHP、502 なら手順3の ②）。
7. 反響通知メールを1通確かめ、「お問い合わせのきっかけ」の行が出ていること（DJH の取り込みが通ること）。

## 確かめたこと（ローカル）
- ① を通した API テスト 19/19（読み出し・登録・解除・事業ごとに分かれる・50件まで・path の検査・本文の staff_id は無視・トークン無しは 401 など）
- メール本文の比較 8/8（② の detailBlock と ① の cfDetailBlock が4つの場合で同じ文になる：媒体だけ／きっかけだけ／両方（媒体だけ出す）／どちらも無し）
- 画面（Playwright）27/27（ラベルと強調・☆ の線と塗り・吹き出し・ブックマークの見出しがいちばん上・0件の吹き出し・2秒の知らせ・DB への保存・メニューの ☆ で登録・ブックマークから開く・再読み込み後も残る・ラベルとメニューの両方から外す・続けて3回押しても全部残る・事業ごとに分かれる・アイコンだけの表示）
- 全事業のメニューの全 URL の巡回 201/201 でラベルが出る（注文・建売・中古・不動産企画係）。画面の中に機能名の見出しが二重に出ていないこと（残っているのは「Claude に分析を頼む」「反響一覧」「期首年月」などの中の見出しだけ）
- ラベルの分だけページ全体が縦に伸びないこと（.content の画面は前と同じ高さ。index.css で 100vh からラベルの高さを引く）
- スマホ（390px）：ラベルは上の帯の ≡ の右に重なり、ページの位置は変わらない
- 前の版の画面テスト：v2.2.341 4/4、v2.2.340 34/34（パンくずの確認はラベルの確認に置き換え、見出しの並びに「ブックマーク」を足して流した）
- テーブル定義書の原稿と実物の列の一致（--check）
- ⚠️ メールの実送信は ① を通しては試していない（本物のメールが飛ぶため）。本文を作る関数どうしの比較まで。

## 切り戻し
- 画面を v2.2.341 に戻す（`bookmarks` 列・② の request は残ってよい。使われなくなるだけ）。
- メールだけ戻すときは、② の mailTemplate.ts と ① の campaign_form.php を v2.2.341 に戻す。
