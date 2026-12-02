# デプロイ手順 v2.2.332　チームサマリー（注文・建売）

⚠️ v2.2.331 を先に上げること（v2.2.332 のブランチは v2.2.331 から切ってある。ペルソナの年代は v2.2.331 の current_age を使う）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・業務ガイド1本（「チームサマリー（注文・建売）」を新しく作る）。テーブルは変えない | ① DB `backend/scripts/sql/2026-12-02_update_log_2.2.332.sql` |
| 2 | 新しい request 6つ（team_summary_options・medium・campaign・monthly・staff・persona。GET）を ② へ通す | ① PHP `backend/src/core/express_proxy.php`（2つのリスト）・`backend/src/core/db.php`（GET_ALLOWED_REQUESTS） |
| 3 | チームサマリーの集計（部品ごとに数字だけを返す） | ② VPS `backend-express`（features/teamSummary/index.ts・kpi.ts・persona.ts（新規）・gateway/registry.ts） |
| 4 | 画面：メニュー「チームサマリー」（注文・建売）・/teamSummary | ① 画面 `frontend`（components/teamSummary/（新規）・App.tsx・Menu.tsx・guide/guideScreens.ts・utils/version.ts） |

## 順序
```
1. GitHub で v2.2.332 を production へマージ（PR。v2.2.331 のあと）
2. ① SQL：2026-12-02_update_log_2.2.332.sql   ← ⚠️ 1回だけ
3. ① PHP：express_proxy.php・db.php
4. ② VPS：取り込んで express-api を作り直す
5. ① 画面：ビルドして上げる                    ← ⚠️ 3・4 のあと
```
- ⚠️ 画面（5）は ① の PHP（3）と ②（4）のあと。先に上げると、チームサマリーの部品がすべて「読み込めませんでした」になる（新しい画面なので予備の読み込みは無い）。
- ② の環境変数は足さない。

### 手順2　【① SQL】
```bash
mysql < 2026-12-02_update_log_2.2.332.sql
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
- `git log` が v2.2.332 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. トークン無しで 401 が返ること（① を通って ② に届いている）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=team_summary_options"
   ```
   「認証が必要です」なら届いている。「該当する処理がありません」（404）なら ① の PHP が古い。
2. 注文営業でメニュー「チームサマリー」を開く：
   - 読み込み中の場所に「データ取得中…」が出て、終わったものから表・グラフが出る
   - 販促媒体ごとの「合計」の行の総反響・来場・次アポ・契約が、「販促媒体別反響推移」の同じ期間の全期間の数字と同じ
   - 月ごとの契約・目標が「全社報告用フォーマット」の注文事業の行と同じ
   - 課を選ぶと「担当者ごと」が出る
   - ペルソナの帯で年代を選ぶと、ほかの3枚に「年代：…」の札が付いて数字が変わる
3. 建売営業でも開く（ペルソナはほとんど「未入力」・次アポ単価は「―」で正しい）。

## 切り戻し
- ① の画面を前の版に戻す（メニューから消える）。② と ① の PHP はそのままでよい（使われなくなるだけ）。
