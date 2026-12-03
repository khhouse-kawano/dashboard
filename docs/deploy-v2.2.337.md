# デプロイ手順 v2.2.337　4半期サマリー：ページに・数えた数字だけを GET で読む・反響実績報告に前年比

⚠️ v2.2.336 のあと（v2.2.337 のブランチは v2.2.336 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・業務ガイド3本（「4半期サマリー」を新しく作る・「全社報告用フォーマット」「全社報告用フォーマット（建売営業）」を直す）。テーブルは変えない | ① DB `backend/scripts/sql/2026-12-03_update_log_2.2.337.sql` |
| 2 | 新しい request `quarter_summary`（GET）を ② へ通す | ① PHP `backend/src/core/express_proxy.php`（2つのリスト）・`backend/src/core/db.php`（GET_ALLOWED_REQUESTS） |
| 3 | 4半期サマリーの数え方（契約実績・反響実績（前期つき）・営業人数）を数字だけ返す `quarter_summary` | ② VPS `backend-express`（features/quarterSummary/index.ts・calc.ts（どちらも新規）・gateway/registry.ts） |
| 4 | 画面：4半期サマリーをページ（/quarterSummary）に。全社報告用フォーマットのボタンで移り、「全社報告用フォーマットに戻る」で戻る。表示中の表だけ GET（② に届かないときは今までの POST）。期・事業・表示を URL に。反響実績報告に前年と前年比。操作部分を顧客DB と同じカードに | ① 画面 `frontend`（company/QuarterSummary.tsx・company/quarterSummaryCalc.ts（新規）・company/Company.tsx・company/CompanyToolbar.tsx・App.tsx・Menu.tsx・guide/guideScreens.ts・shared/README.md・shared/ui/ControlCard.tsx・utils/version.ts） |

- ② の環境変数は足さない。

## 順序
```
1. GitHub で v2.2.337 を production へマージ（PR。v2.2.336 のあと）
2. ① SQL：2026-12-03_update_log_2.2.337.sql   ← ⚠️ 1回だけ
3. ① PHP：express_proxy.php・db.php
4. ② VPS：取り込んで express-api を作り直す
5. ① 画面：ビルドして上げる
```
- 画面（5）を先に上げても止まらない（② に届かないときは今までの POST で読んで、同じ数え方で数える）。速くなるのは 3・4 のあと。

### 手順2　【① SQL】
```bash
mysql < 2026-12-03_update_log_2.2.337.sql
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
- `git log` が v2.2.337 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. トークン無しで 401 が返ること（① を通って ② に届いている）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=quarter_summary&division=order&year=2027&part=contract"
   ```
   「認証が必要です」なら届いている。「該当する処理がありません」（404）なら ① の PHP が古い。
2. 注文営業で全社報告用フォーマット → 「4半期サマリー」：
   - モーダルではなくページで開き、左のメニューは「全社報告用フォーマット」が選ばれた表示
   - 契約実績報告の数字が、前の版の4半期サマリーと同じ（全店舗の実績・予算・契約予定）
   - 「反響実績報告」に切り替えると、数の下に「前年 ○○」が出て、過ぎた四半期には前年比の％が付く
   - 開発ツールの通信で、`request=quarter_summary&...&part=contract`（約20KB）と、切り替えたときの `part=lead`（約110KB）。今までの customerTrend の POST（約15MB）は出ない
   - 「全社報告用フォーマットに戻る」で戻る
3. 建売営業でも同じように開ける（実績に「うち仲介」の行がある）。

## 確かめた数字（ローカル）
- 期3つ（2025〜2027年5月期）× 事業2つ × 表2つの 12通りすべてで、② の数字と今までの読み方（POST の company・customerTrend を同じ数え方で数える）が一致
- 転送量：反響実績報告（注文） 今まで customerTrend 14,914KB → 107KB。契約実績報告は 18KB（今までは会社実績が読んだ全事業の契約者 1,793KB を使っていた）
- ② の時間：契約実績 約0.1秒・反響実績 約1.0〜1.7秒（今までは customerTrend 約1秒 ＋ 15MB の転送 ＋ ブラウザで数える時間）

## 切り戻し
- ① の画面を前の版（v2.2.336）に戻す（4半期サマリーはモーダルに戻る）。② と ① の PHP はそのままでよい（使われなくなるだけ）。
