デプロイ手順 v2.2.359　競合サマリーで、競合していない会社（総数0）の行を出さない

⚠️ v2.2.358 のあと（v2.2.359 のブランチは v2.2.358 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行。業務ガイド1本（競合サマリー） | ① DB `backend/scripts/sql/2026-12-08_update_log_2.2.359.sql` |
| 2 | `competitor_summary`（GET）が、KHG の総数が0の会社の行を返さない（`total` も減る）。総数行（いちばん上の行）は変わらない | ② VPS `backend-express`（features/competitorSummary.ts） |
| 3 | ② に届かないときの予備（画面で数える式）も同じく総数0の会社を出さない。版の表示 2.2.359 | ① 画面 `frontend`（shared/competitor/competitorRules.ts・utils/version.ts） |

- 新しい request は無い（① の許可リスト `express_proxy.php`・`db.php` は直さない）。① の PHP は変えない。② の環境変数も足さない。テーブルも変えない。
- 競合サマリーの画面と、チームサマリーの「競合サマリー」の両方に効く（同じ部品・同じ request）。
- 「出さない」の判定は KHG（全ブランド）の総数。選んだ期間・営業課・店舗で一度でも競合に挙がった、またはその会社に失注した会社だけが出る。ブランドの列ごとには消さない（KH が0でも DJH で競合していれば行は出る）。切り替えのボタンは付けない（2026-12-08 決定）。

## 順序
```
1. GitHub で v2.2.359 を production へマージ（PR。v2.2.358 のあと）
2. ① SQL：2026-12-08_update_log_2.2.359.sql   ← 1回だけ
3. ② VPS：取り込んで express-api を作り直す
4. ① 画面：ビルドして上げる
```
- 3 と 4 はどちらが先でも止まらない（3 だけなら行が減るだけ、4 だけなら予備のときだけ行が減る）。そろえるために 3 → 4 の順で。

### 手順2　【① SQL】
```bash
mysql < 2026-12-08_update_log_2.2.359.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SELECT title, updated_by FROM guide_article WHERE title = '競合サマリー';
```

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
- `git log` が v2.2.359 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順4　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. トークン無しで 401（① を通って ② に届いている）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=competitor_summary"
   ```
   401（認証が必要です）ならよい。
2. 「他社動向」→「競合サマリー」：KHG の「総数」の列に 0 の行が無い。下までスクロールしても 0 の行が出てこない。
3. 店舗で「KH鹿児島店」を選ぶと、出る会社が減る（その店舗で競合した会社だけ）。いちばん上の行の数は今までと同じ。
4. 「チームサマリー」（注文）→「競合サマリー」：同じく総数0の行が無い。
5. 画面の右下などの版の表示が 2.2.359。

## 確かめたこと（ローカル）
- **API（① を通して）`bk/cmp358_api.ts` 22/22**（v2.2.358 のテストに「総数0の会社は無い」を5通り足した）：全期間 94社（会社の一覧 379社のうち）・今の期（2025-06〜2026-05）63社・KH鹿児島店＋今の期 19社など、どの条件でも総数0の会社が無い。② の行（数・並び）と総数行は予備の式と一致したまま。総数行は v2.2.358 と同じ数。
- **画面（Playwright・ポート 3100）`bk/ui358.cjs` 24/24**：v2.2.358 の確認に「総数0の会社の行が無い」（今の期 2026-06〜2027-05：該当 83社、はじめに出る30行に 0 が無い）を足した。チームサマリーの競合サマリー・移した画面も今までどおり。
- 型チェック（画面・②）。

## 決めたこと（2026-12-08）
- 競合していない会社は、切り替え無しで常に出さない。判定は KHG の総数（選んだ期間・課・店舗の中で）。② と予備の両方で同じ式。

## 次の版でやること
- テーブル定義書の analysis_report の説明に、読む画面の場所が古いまま（v2.2.358 から持ち越し）。
- ① のトークン確認の遅さ（staff.log を毎回読む。既知）。

## 学ぶべき知識（この版の作業から）
### Docker
- ② は nodemon で動いているので、`competitorSummary.ts` を保存すると作り直され、すぐ ① 経由のテストで確かめられる（本番は `dcp build` が要る）。
- `docker cp` でファイルをコンテナに写し、`docker exec … sh -c 'mariadb … < /tmp/x.sql'` で流す。パスワードはコンテナの環境変数のまま使い、画面に出さない。
- 同じ SQL ファイルを2回流すと update_log が2行になる。ローカルで update_log は先に流してあったので、今回は記事の SQL（`bk/guide359.sql`）だけを流した。

### Linux
- `node script.cjs > bk/guide359.sql` のようにリダイレクトで出力をファイルに残すと、日本語が化けずに次の手順（追記・docker cp）へ渡せる。
- `git diff -- ファイル…` でファイルを指定すると、今回の版の変更だけを見られる（他の作業中のファイルが混ざらない）。
- `curl -s -o /dev/null -w "%{http_code}"` で開発サーバー（3100）が立っているかを確かめた。

### Express
- 一覧の「表示しない」条件は、ページ分けの前（`summaryRowsOf` の中）で絞る。ページ分けの後で絞ると、1ページの件数が減ったり `total` と合わなくなる。
- 予備の式（画面）と ② の式は同じ関数名・同じ書き方にしておくと、片方を直したときにもう片方も直しやすい（今回は1行ずつ）。
- 総数行は会社の行とは別に数えているので、会社の行を減らしても総数行は変わらない（テストで確かめた）。

### SQL
- 「0件の会社を出さない」は SQL では `HAVING COUNT(*) > 0` や `INNER JOIN` にあたる。今回は ② が数えたあとに配列で絞った（数え方の式を1か所にしておくため）。
- `LOCATE('文字', body)` で記事の本文に新しい文が入ったかを確かめた（0 なら無い）。
- `ORDER BY no DESC LIMIT 3` で update_log の最後の行を確かめる（no は AUTO_INCREMENT）。

### React
- 部品（CompetitorTable）を2つの画面で共有しているので、数え方を1か所直すと両方の画面に効く。
- 行が減ると無限スクロールの「続きを読む」も早く終わる（`total` が減るため）。usePagedList は `total` を見て止まる。
- 表の中身をテストするときは `evaluateAll` で列の文字をまとめて取り、`includes('0')` で0の有無を見た。

---

## 変更したコード（レビュー用）

### backend-express/src/features/competitorSummary.ts（②）
```diff
-/** 表の行（絞り込み・検索・並べ替えまで） */
+/** 一度でも競合した会社か（⚠️ v2.2.359 KHG＝全ブランドの総数が0の会社は出さない。2026-12-08 の指示） */
+const competed = (r: SummaryRow): boolean => r.cells.khg.total > 0;
+
+/** 表の行（絞り込み・競合した会社だけ・検索・並べ替えまで） */
 export const summaryRowsOf = (rows: Summary[], makers: string[], q: string, sort: string, dir: 'asc' | 'desc'): SummaryRow[] =>
-  sortRows(searchRows(makerRowsOf(rows, makers), q), sort, dir);
+  sortRows(searchRows(makerRowsOf(rows, makers).filter(competed), q), sort, dir);
```

### frontend/src/shared/competitor/competitorRules.ts（予備。② と同じ式）
```diff
-/** 表の行（絞り込み・検索・並べ替えまで） */
+/** 一度でも競合した会社か（⚠️ v2.2.359 KHG＝全ブランドの総数が0の会社は出さない。2026-12-08 の指示） */
+const competed = (r: SummaryRow): boolean => r.cells.khg.total > 0;
+
+/** 表の行（絞り込み・競合した会社だけ・検索・並べ替えまで） */
 export const summaryRowsOf = (rows: Summary[], makers: string[], q: string, sort: string, dir: 'asc' | 'desc'): SummaryRow[] =>
-    sortRows(searchRows(makerRowsOf(rows, makers), q), sort, dir);
+    sortRows(searchRows(makerRowsOf(rows, makers).filter(competed), q), sort, dir);
```

### frontend/src/utils/version.ts
```diff
-export const newVersion = '2.2.358';
+export const newVersion = '2.2.359';
```

### 業務ガイド「競合サマリー」（backend/scripts/guide/articles/order/screen-120.md）
「いちばん上の行…」の段落の下に1文を足した。
```diff
 いちばん上の行（「注文営業全体」など）は、競合が記録されたお客様の全体の数です。
 
+選んだ期間・営業課・店舗で一度も競合していない会社（総数が0の会社）は出ません（2026年12月から。期間や店舗を変えると、出る会社も変わります）。
+
```

### backend/scripts/sql/2026-12-08_update_log_2.2.359.sql
update_log の1行（「競合サマリー（チームサマリーの競合サマリーも）で、選んだ期間・課・店舗で一度も競合していない会社（総数0）の行を出さないようにしました。」）と、`build-guide-sql.cjs order/screen-120.md` の出力（記事「競合サマリー」の上書き。直前の内容は guide_history に残る）。
