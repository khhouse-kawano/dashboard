# デプロイ手順 v2.2.336　ISカレンダー：表示している週だけを GET で読む・操作部分をカードに

⚠️ v2.2.335 のあと（v2.2.336 のブランチは v2.2.335 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・業務ガイド1本（「ISカレンダー」を新しく作る）。テーブルは変えない | ① DB `backend/scripts/sql/2026-12-03_update_log_2.2.336.sql` |
| 2 | 新しい request `inside_week`（GET）を ② へ通す | ① PHP `backend/src/core/express_proxy.php`（2つのリスト）・`backend/src/core/db.php`（GET_ALLOWED_REQUESTS） |
| 3 | その週（月〜日）の架電と担当者を返す `inside_week` | ② VPS `backend-express`（features/inside.ts・gateway/registry.ts） |
| 4 | 画面：ISカレンダーがその週だけを GET で読む（② に届かないときは今までの POST）・週・日表示・担当者を URL に・操作部分を顧客DB と同じカードに。業務ガイドの「ISカレンダー」の画面を開くボタン | ① 画面 `frontend`（insideSales/InsideSales.tsx・insideSales/insideWeek.ts（新規）・shared/hooks/useGatewayGet.ts（新規）・shared/ui/ControlCard.tsx（新規）・shared/README.md・guide/guideScreens.ts・utils/version.ts） |

- ② の環境変数は足さない。

## 順序
```
1. GitHub で v2.2.336 を production へマージ（PR。v2.2.335 のあと）
2. ① SQL：2026-12-03_update_log_2.2.336.sql   ← ⚠️ 1回だけ
3. ① PHP：express_proxy.php・db.php
4. ② VPS：取り込んで express-api を作り直す
5. ① 画面：ビルドして上げる
```
- 画面（5）を先に上げても止まらない（② に届かないときは今までの POST で読む）。ただし速くなるのは 3・4 のあと。

### 手順2　【① SQL】
```bash
mysql < 2026-12-03_update_log_2.2.336.sql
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
- `git log` が v2.2.336 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. トークン無しで 401 が返ること（① を通って ② に届いている）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=inside_week&week=2026-11-30"
   ```
   「認証が必要です」なら届いている。「該当する処理がありません」（404）なら ① の PHP が古い。
2. ISカレンダーを開く（Master か insideSales）：
   - 上が顧客DB と同じカードで、タイトルの右に「YYYY-MM-DD 〜 YYYY-MM-DD・○件」が出る
   - ブラウザの開発ツールの通信で、`request=inside_week&week=…` の GET が1本（数十〜百KB）。今までの `inside` の POST（約4MB）は出ない
   - 「次」「前」で週を変えると GET が1本増え、アドレスに `?week=…` が付く（今週は付かない）
   - 担当者を選ぶとアドレスに `staff=…`。そのアドレスを開き直すと同じ担当者で開く

## 確かめた数字（ローカル）
- 転送量：今まで 4,184KB（毎回・全期間）→ 1週あたり平均 48KB・最大 115KB
- ② の時間：今まで 256〜564ms → 約165ms
- 架電のある 62週すべてで、② の結果と今までの読み方（POST を画面で週に絞る）の件数・並び・中身が一致

## 切り戻し
- ① の画面を前の版（v2.2.335）に戻す。② と ① の PHP はそのままでよい（使われなくなるだけ）。
