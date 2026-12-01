# デプロイ手順 v2.2.320　キャンペーン別反響を GET・期間の分だけに／案件詳細のモーダルを共通に

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・業務ガイド「キャンペーン管理」（新規） | ① DB `backend/scripts/sql/2026-12-01_update_log_2.2.320.sql` |
| 2 | 新しい GET の request 2つを許可リストに（GET の許可リスト・転送の2つのリスト・トークン必須） | ① PHP `core/db.php`・`core/express_proxy.php`・`core/request_auth.php` |
| 3 | 新しい request（GET）：`campaign_summary`（期間・条件で数えた行を30行ずつ。合計と店舗の一覧は最初のページだけ）・`campaign_summary_customers`（数字を押したときの顧客の一覧） | ② VPS `features/campaignSummaryPage.ts`（新規）・`gateway/registry.ts` |
| 4 | キャンペーン管理 →「キャンペーン別反響」：GET で30行ずつ・はじめは前月〜今月・見出しで並べ替え・キャンペーンごと／ブランド・店舗ごとの切り替え・数字から顧客の一覧。条件は URL に（`tab=summary`）。店舗・担当別反響（RankOrder）の案件詳細のモーダルを共通の部品に（見た目・動きは同じ） | Dashboard（frontend の build） |

- 表は変えていません（定義書の変更もありません）。
- 今までの POST の `campaignSummary` は残しています（画面の予備）。

## 順序
```
1. GitHub で v2.2.320 を production へマージ（PR）
2. ① SQL：2026-12-01_update_log_2.2.320.sql   ← ⚠️ 1回だけ
3. ① PHP
4. ② VPS
5. Dashboard の画面を build してアップロード     ← ⚠️ ① と ② のあと
```
- ⚠️ 画面は ① と ② のあとに。先に上げると集計は今までの POST に切り替えて動きますが、数字を押したときの顧客の一覧は出ません（「サーバーにつながらない」と出ます）。

### 手順2　【① SQL】更新履歴・業務ガイド
```bash
mysql < 2026-12-01_update_log_2.2.320.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```

### 手順3　【① PHP】
`backend/src/core/db.php`・`backend/src/core/express_proxy.php`・`backend/src/core/request_auth.php` をアップロードします。

### 手順4　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
git log -1 --oneline
```
```bash
dcp build express-api
```
```bash
dcp up -d express-api
dcp ps express-api
```
- `git log` が v2.2.320 のマージのコミットならよいです。`STATUS` が `Up` のまま続けばよいです（`Restarting` なら `dcp logs --tail 60 express-api`）。
- 届いたかの確認（トークンを付けずに ① へ GET）：
  ```bash
  curl -s 'https://khg-marketing.info/dashboard/api/gateway/?request=campaign_summary' -H 'Authorization: 4081Kokubu'
  ```
  `認証が必要です`（401）が返れば ② まで届いています。400・`該当する処理がありません` なら手順3か手順4が済んでいません。

### 手順5　【Dashboard の画面】
いつもどおり build して、アップロードします。
- 新しいファイル：`src/shared/components/CustomerListModal.tsx`・`src/components/campaign/campaignSummaryRules.ts`
- 変えたファイル：`src/components/campaign/CampaignSummary.tsx`・`src/components/campaign/CampaignRouter.tsx`・`src/components/rank/RankOrder.tsx`・`src/utils/version.ts`

## 終わったら（動作確認）
1. 注文営業 → キャンペーン管理 →「キャンペーン別反響」：前月〜今月の合計とキャンペーンが出る。アドレスに `tab=summary` が付く。
2. 開始月を前にずらすと読み直し、30行出て、表の下までスクロールすると続きが出る。
3. 見出し「契約数」を押すと多い順、もう一度押すと少ない順。
4. 右上の「ブランド・店舗ごと」で「KH全体」と店舗がまざって並ぶ。合計は一番上のまま。
5. 数字を押すと「案件詳細」が開き、その数のお客様が出る（ランク・見込み月は文字だけ）。お客様名で編集画面が開く。
6. 店舗・担当別反響：数字を押すと今までどおり案件詳細が開き、ランク・見込み月を選んで直せる。
7. 開発者ツールの「ネットワーク」で、`request=campaign_summary` の GET が出ていて、POST の `campaignSummary` が出ていないこと。

## ローカルで測った大きさ（① 経由・開いたとき）
- 今まで：POST 1,035KB（キャンペーンのある顧客 5,423行・全期間）
- これから：GET 9.4KB（前月〜今月の集計 30行まで）
- 顧客の一覧は、数字を押したときだけ読みます（例：2025年6月〜の合計の反響 5,295人で 1.4MB。ふだんはもっと小さい）。

## 切り戻し
- 画面：前の build に戻すと、今までの POST の全件読み込みと前の見た目に戻ります（RankOrder のモーダルも前のものに戻る）。
- ② ：前の版に戻すと新しい request が無くなり、集計は画面が POST に切り替えます。顧客の一覧は出なくなります。
- ① PHP：前のファイルに戻すと GET が 400 になり、上と同じです。
- 手順2の更新履歴・業務ガイドは残してかまいません。
