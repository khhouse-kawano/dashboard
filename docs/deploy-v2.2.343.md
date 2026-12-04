# デプロイ手順 v2.2.343　全社報告用フォーマットの期間指定（開始月〜終了月。期をまたいでも選べる）

⚠️ v2.2.342 のあと（v2.2.343 のブランチは v2.2.342 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・業務ガイドの記事3本（全社報告用フォーマット：注文・建売・中古の「期と期間を選ぶ」） | ① DB `backend/scripts/sql/2026-12-04_update_log_2.2.343.sql` |
| 2 | `company_year`（GET）が `startMonth`・`endMonth`（YYYY/MM）を受け取り、その月と前年の同じ月の契約者だけを返す（来なければ今までどおり年度で絞る） | ② VPS `backend-express/src/features/company/index.ts` |
| 3 | 全社報告用フォーマットの上のバーに開始月〜終了月。月の列・合計・予算・昨年実績・契約棟数ランキングが選んだ期間で数える。期間は URL にも出す | ① 画面 `frontend`（company/Company.tsx・CompanyToolbar.tsx・CompanyTable.tsx・companyAggregate.ts、shared/ui/MonthRangeSelect.tsx・shared/period/fiscal.ts（新規）） |

- ① の PHP は変えない（request 名は今までの `company_year` のまま。許可リストも変えない）。
- ② の環境変数は足さない。テーブルは変えない。

## 順序
```
1. GitHub で v2.2.343 を production へマージ（PR。v2.2.342 のあと）
2. ① SQL：2026-12-04_update_log_2.2.343.sql   ← ⚠️ 1回だけ
3. ② VPS：取り込んで express-api を作り直す
4. ① 画面：ビルドして上げる   ← ⚠️ ② のあと
```
⚠️ 画面を先に上げると、② がまだ期間を受け取らないので、前の期より前の月を含む期間（例 2024/10〜2026/03）で、その月の契約が 0 に見える。

### 手順2　【① SQL】
```bash
mysql < 2026-12-04_update_log_2.2.343.sql
```
確かめる：
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```
いちばん上が 2.2.343 なら よい。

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
- `git log` が v2.2.343 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順4　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. 全社報告用フォーマットを開き、期の右に開始月〜終了月が出て、今年度の6月〜5月になっていること（表は前の版と同じ）。
2. 開始月・終了月を変えると「データ取得中…」が出て読み直し、月の列がその月だけになり、表の左上がその期間になること。
3. 期をまたぐ期間（例 2025/10〜2026/09）を選べて、期の欄が終了月の期になること。
4. アドレスに `?startMonth=…&endMonth=…` が出て、再読み込みしても同じ期間で開くこと。
5. ブラウザの開発者ツールの Network で `request=company_year` に `startMonth`・`endMonth` が付き、200 で返ること。

## 確かめたこと（ローカル）
- 月と期の計算 16/16（期の12か月が今までの getPeriod と同じ・期の境目（5月・6月）・年をまたぐ・URL と ② へ送る形）
- 型チェック（画面・②）
- ① を通した API 16/16（トークン無しは 401＝② まで届く・期の6月〜5月を期間で送ると year だけと同じ行（注文・建売・中古）・期間を絞っても／期をまたいでも、その月と前年の同じ月の契約者はすべて残る・不正な期間は year で絞る）
- 画面（Playwright）18/18（既定は今年度の6月〜5月で URL に出さない・期を選ぶとその期・開始月／終了月を変えるたびに company_year が startMonth・endMonth 付きで飛ぶ・月の列と左上・各月の数が12か月の表の同じ月と同じ・合計がその和・再読み込みで同じ期間・期をまたぐ期間の各月がそれぞれの期の表と同じ・前の版の ?year= で開ける・終了月より後の開始月は選べない）
- 前の版（v2.2.342 ページのラベル・ブックマーク）の画面テスト 27/27

## 切り戻し
- 画面を v2.2.342 に戻す（② は期間が来なければ今までどおりなので、残ってよい）。
