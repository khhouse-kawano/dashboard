# デプロイ手順 v2.2.344　マーケティング用（店舗の4象限：来場率 × 目標達成率）

⚠️ v2.2.343 のあと（v2.2.344 のブランチは v2.2.343 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・左のメニュー（注文・建売の「数値管理」に「マーケティング用」。Master のみ）・業務ガイド2本（「マーケティング用（店舗の4象限）」を新しく作る・「左のメニュー」を直す）。テーブルは変えない | ① DB `backend/scripts/sql/2026-12-04_update_log_2.2.344.sql` |
| 2 | 新しい request `marketing_quadrant`（GET）を ② へ通す | ① PHP `backend/src/core/express_proxy.php`（2つのリスト）・`backend/src/core/db.php`（GET_ALLOWED_REQUESTS） |
| 3 | 店舗ごとの 総反響・来場・次アポ・契約・契約実績・予算・来場目標を数字だけ返す `marketing_quadrant`（Master のみ。数え方は 4半期サマリーの calc.ts をそのまま使う） | ② VPS `backend-express`（features/marketing/quadrant.ts（新規）・features/quarterSummary/calc.ts（countKpi・countKpiSpec に export を付けただけ）・gateway/registry.ts） |
| 4 | 画面：マーケティング用（/storeQuadrant）。事業部（注文・建売・全体）・期間・評価（相対・絶対）を選び、4象限のグラフと象限ごとの店舗の表。共通部品を足した（4象限のグラフ・切り替えボタン・並べ替え） | ① 画面 `frontend`（marketing/MarketingQuadrant.tsx・QuadrantTable.tsx・quadrantCalc.ts（新規）、shared/chart/QuadrantChart.tsx・shared/ui/SegmentToggle.tsx・shared/hooks/useSortable.ts（新規）、shared/period/fiscal.ts・shared/README.md・teamSummary/teamSummaryRules.ts（useSortable を shared へ移して渡し直し）・company/quarterSummaryCalc.ts（export だけ）・App.tsx・menu/menuDefaults.ts・guide/guideScreens.ts・utils/version.ts） |

- ② の環境変数は足さない。テーブルは変えない（定義書もそのまま）。

## 順序
```
1. GitHub で v2.2.344 を production へマージ（PR。v2.2.343 のあと）
2. ① SQL：2026-12-04_update_log_2.2.344.sql   ← ⚠️ 1回だけ
3. ① PHP：express_proxy.php・db.php
4. ② VPS：取り込んで express-api を作り直す
5. ① 画面：ビルドして上げる
```
- ⚠️ 2 から 5 までは続けて行う。2 のあとは Master の左のメニューに「マーケティング用」が出るが、5 までは押しても何も出ない。
- ⚠️ 画面（5）を 3・4 より先に上げると、マーケティング用は「読み込めませんでした」になる（予備の読み込みは無い。新しい画面のため）。ほかの画面は止まらない。

### 手順2　【① SQL】
```bash
mysql < 2026-12-04_update_log_2.2.344.sql
```
確かめる：
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SELECT category, path, authority FROM menu_item WHERE menu_key = 'marketing';
```
いちばん上が 2.2.344、menu_item が order・spec の2行（/storeQuadrant・Master）なら よい。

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
- `git log` が v2.2.344 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. トークン無しで 401 が返ること（① を通って ② に届いている）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=marketing_quadrant&division=order&startMonth=202606&endMonth=202705"
   ```
   「認証が必要です」なら届いている。「該当する処理がありません」（404）なら ① の PHP が古い。
2. Master で注文営業の左のメニュー「数値管理」→「マーケティング用」：
   - 注文事業・今の期（6月〜5月）・相対評価で開き、上のカード（良好・集客課題・商談課題・危険の店舗数、基準、合計）・グラフ・象限ごとの表が出る
   - 左のメニューで「マーケティング用」だけが選ばれた表示（「マーケット情報」は選ばれない）
   - 「絶対評価」に切り替えると、読み直さずに点線が 100% に動き、象限が変わる
   - 事業部・期間を変えると「データ取得中…」が出て読み直す。アドレスに `?division=…&startMonth=…&endMonth=…&mode=…` が出て、再読み込みしても同じ条件で開く
   - グラフの点を押すと、下の表のその店舗の行が青くなる
   - 開発ツールの通信で `request=marketing_quadrant` が 200 で返る（約5KB）
3. 表の「総反響・来場・次アポ・契約」が、4半期サマリーの反響実績報告の同じ期・同じ店舗の「年度合計」と同じ。目標達成率の下の「契約実績 / 予算」が、契約実績報告の同じ店舗の実績・予算と同じ。
4. Master 以外（BrandAdmin など）では左のメニューに出ない。アドレスで開いても「この画面は Master の権限で見られます。」と出る。

## 確かめたこと（ローカル）
- ① を通した API 16/16：トークン無し 401・Master 以外 403・不正な事業部／期間 400。注文（30店舗）・建売（7店舗）とも、期の6月〜5月で全項目が 4半期サマリー（quarter_summary）と一致。期をまたぐ期間（2025/10〜2026/09）でも、総反響・契約実績・予算・来場目標が2つの期の月の和と一致。全体＝注文＋建売
- 画面（Playwright）33/33：既定の条件・URL に出さない／象限の分け方（相対・絶対）が ② の数から計算したものと一致（注文・建売・全体）／グラフの点の数／KPI カード／合計の行の率／絶対評価は読み直さない／事業部・期間で読み直す／URL・再読み込み／並べ替え／点を押すと行が選ばれる／メニューの選ばれた表示とラベル／Master 以外は見られない・メニューに出ない
- 表示の速さ：② だけなら 0.1〜0.5秒・約5KB（比較：4半期サマリーの反響実績報告 約1.0秒・107KB）。応答が来てから表とグラフが出るまで 0.5〜0.8秒。⚠️ ローカルの ① はトークン確認が1回約7秒かかる（既知）ので、開くまでの時間はローカルでは長い
- 並べ替えを shared へ移したチームサマリーの画面テスト（v2.2.334）13/13
- 型チェック（画面・②）

## 切り戻し
- ① の画面を前の版（v2.2.343）に戻し、左のメニューの項目を消す：
  ```sql
  DELETE FROM menu_item WHERE menu_key = 'marketing';
  ```
  ② と ① の PHP はそのままでよい（使われなくなるだけ）。
