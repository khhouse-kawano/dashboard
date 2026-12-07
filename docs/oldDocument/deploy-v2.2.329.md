# デプロイ手順 v2.2.329　Claude の分析（MCP）で中古リノベ・不動産企画係も分析できるようにする

⚠️ v2.2.328 を先に上げること（v2.2.329 のブランチは v2.2.328 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行。テーブルは変えない。業務ガイドの記事は変えない（画面は変えていない） | ① DB `backend/scripts/sql/2026-12-02_update_log_2.2.329.sql` |
| 2 | 分析API（`/api/v1/analysis/`）に4つの入口を足す：`used`（中古リノベ）・`realty`（不動産企画係）・`company`（全社報告用フォーマットの中古・企画係 万円）・`glossary`（事業部ごとの指標の説明）。数え方は画面と同じ（店舗別反響推移（中古リノベ）・チームサマリー・媒体別KPI・全社報告用フォーマット） | ② VPS `backend-express`（features/analysis/used.ts・realty.ts・companyReport.ts・glossary.ts（新規）・index.ts） |
| 3 | MCP サーバーにツールを4つ足す：`get_used_kpi`・`get_realty_kpi`・`get_company_division`・`explain_division_metrics` | マネージャーの PC の MCP サーバー（`mcp-server/dist/index.js`） |

## 順序
```
1. GitHub で v2.2.329 を production へマージ（PR。v2.2.328 のあと）
2. ① SQL：2026-12-02_update_log_2.2.329.sql   ← ⚠️ 1回だけ
3. ② VPS：取り込んで express-api を作り直す
4. MCP サーバーの配り直し（各マネージャーの PC）   ← ⚠️ 3 のあと
```
- ⚠️ **4（MCP）は 3（②）のあと。** 先に配ると、② を上げるまで新しい4つのツールが 404 になる（今までのツールは動く）。
- ① の PHP は変えない（分析API は MCP から ② へ直接届く。今までの分析API と同じ道）。
- ② の環境変数は足さない。

### 手順2　【① SQL】
```bash
mysql < 2026-12-02_update_log_2.2.329.sql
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
- `git log` が v2.2.329 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順4　【MCP サーバー】配り直し
ファイル：`mcp-server/dist/index.js`（ビルド済み。リポジトリには入っていないので、手元で `cd mcp-server && npm run build` して作る）

| # | やること |
|---|---|
| 1 | 各 PC の MCP サーバーの `dist/index.js` を、このファイルで差し替える（`apiClient.js` は変わっていない） |
| 2 | Claude Desktop を再起動する |
| 3 | ツール一覧に `get_used_kpi`・`get_realty_kpi`・`get_company_division`・`explain_division_metrics` が出ることを確かめる |

- APIキーの設定は変わらない（`claude_desktop_config.json` はそのまま）。
- 配り直さなくても今までのツールは動く。中古・企画係の分析だけが使えない。

## 終わったら（動作確認）
1. キー無しで 401 が返ること（② に新しい入口が届いている）：
   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" https://api.khg-marketing.info/api/v1/analysis/glossary
   ```
   `401` ならよい。`404` なら ② が古いまま。
2. Claude Desktop で聞く：

| # | 聞くこと | 期待 |
|---|---|---|
| 1 | 「中専の今年の反響から契約までの歩留まりを教えて」 | `get_used_kpi` が使われ、総反響・接触・対面・契約・粗利が返る |
| 2 | Dashboard の「店舗別反響推移（中古リノベ）」を同じ期間で開いて突き合わせる | 総反響・接触・対面・契約・粗利総額が一致 |
| 3 | 「企画係の今月の売上と担当者別の媒介獲得数は？」 | `get_realty_kpi` が使われ、「チームサマリー」と同じ数字 |
| 4 | 「中古と企画係の今期の実績は予算に対してどう？（万円）」 | `get_company_division` が使われ、「全社報告用フォーマット」と同じ数字 |
| 5 | 「通電査定率ってどういう意味？」 | `explain_division_metrics` が使われ、訪問査定 ÷ 通電 と説明される |

## 切り戻し
- ② だけ前の版に戻せば、新しい4つの入口が無くなるだけ（今までの分析API は変わらない）。
- MCP は1つ前の `dist/index.js` に戻す。

## 確認済み（ローカル）
- 画面の計算（frontend の関数・画面の式の写し）と ② の結果を同じ DB のデータで突き合わせ：629 項目すべて一致
  - 中古：区分（全体・買い:中古リノベ・買い:ポータル・売り:ポータル）× 工程 × 全月、販促媒体あり／なし、広告費・単価
  - 企画係：売上・手数料・リフォーム・契約件数・媒介獲得数（通期・今期の各月）、売りの歩留まり、売りKPI・買いKPI（媒体別・担当者別 × 5つの期間）
  - 全社報告：2026年5月期・2027年5月期の中古（事業部・店舗・担当者の粗利と予算）と企画係（予算・売上・担当別）
- 分析API をキー付きで呼ぶ：14/14（キー無し 401・誤った値 400 を含む）
- MCP サーバー経由（stdio）で新しい4ツールを呼ぶ：6/6
