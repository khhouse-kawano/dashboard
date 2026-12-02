# デプロイ手順 v2.2.330　競合サマリーを速く・軽くする（30件ずつ・勝率・並べ替え・落ち着いた色）

⚠️ v2.2.329 を先に上げること（v2.2.330 のブランチは v2.2.329 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・業務ガイド1本（「競合サマリー」を新しく作る）。テーブルは変えない | ① DB `backend/scripts/sql/2026-12-02_update_log_2.2.330.sql` |
| 2 | 新しい request `competitor_summary`・`competitor_cards`（GET）を ② へ通す | ① PHP `backend/src/core/express_proxy.php`（2つのリスト）・`backend/src/core/db.php`（GET_ALLOWED_REQUESTS） |
| 3 | 競合サマリーの行を30件ずつ・カードを20件ずつ返す（数え方は今までと同じ。お客様名・担当は返さない） | ② VPS `backend-express`（features/competitorSummary.ts（新規）・gateway/registry.ts） |
| 4 | 画面：30件ずつ・スクロールで続き・勝率の列・見出しで並べ替え・追客→追客中・色を落ち着かせる・カードも20件ずつ・条件を URL に | ① 画面 `frontend`（header/competitor/CompetitorSummary.tsx・competitorRules.ts（新規）・utils/version.ts） |

## 順序
```
1. GitHub で v2.2.330 を production へマージ（PR。v2.2.329 のあと）
2. ① SQL：2026-12-02_update_log_2.2.330.sql   ← ⚠️ 1回だけ
3. ① PHP：express_proxy.php・db.php
4. ② VPS：取り込んで express-api を作り直す
5. ① 画面：ビルドして上げる
```
- ⚠️ 画面（5）は ①の PHP（3）と ②（4）のあと。先に画面を上げても動く（② に届かないと、今までの POST の competitor で全件を読む予備に切り替わる）が、遅いまま。
- ② の環境変数は足さない。

### 手順2　【① SQL】
```bash
mysql < 2026-12-02_update_log_2.2.330.sql
```

### 手順3　【① PHP】
`backend/src/core/express_proxy.php` と `backend/src/core/db.php` を上げる。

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
- `git log` が v2.2.330 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. トークン無しで 401 が返ること（① を通って ② に届いている）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=competitor_summary"
   ```
   「認証が必要です」なら届いている。「該当する処理がありません」（404）なら ① の PHP が古い。
2. ヘッダー「他社動向 → 競合サマリー」を開く：
   - 30社が出て、表の下までスクロールすると続きの30社が出る（前へ・次へのボタンは無い）
   - 列が「総数・契約・失注・勝率・追客中」になっている。数字が濃いグレーで、勝率の下に細い棒がある
   - 見出しを押すと並べ替わる（▼▲）
   - 失注の数字を押すとカードが20件出て、下までスクロールすると20件ずつ増える
   - ブラウザの開発ツールの Network で、`competitor_summary` が GET で数十KB（今までの `competitor` は約12MB）

## 切り戻し
- ① の画面を前の版に戻す（画面が今までの POST の competitor に戻る）。② と ① の PHP はそのままでよい（新しい request が使われなくなるだけ）。
