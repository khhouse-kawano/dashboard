# デプロイ手順 v2.2.317　ALLGRIT の反響：来場希望場所の店舗を反響一覧の店舗に

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・未取込の ALLGRIT 反響の店舗を来場希望場所に合わせて直す・業務ガイド「反響一覧」・テーブル定義書（allGrit_db の visit_place_allGrit の説明） | ① DB `backend/scripts/sql/2026-11-30_update_log_2.2.317.sql` |
| 2 | ALLGRIT の取り込み：来場希望場所（例「熊本店」）にブランドを付けた名前（KH熊本店）か、そのままの名前が店舗の一覧（注文事業・表示中）にあれば、それを反響の店舗にする。無ければ今までどおり sync が決めた店舗 | ① PHP `handlers/allgrit_db_order.php`・`handlers/portal/allgrit_order.php` |
| 3 | 版の番号だけ | Dashboard（frontend の build。`src/utils/version.ts`） |

- ② VPS は変わりません（顧客DBへの取込は今までどおり反響の店舗を担当店舗に入れます）。
- request は増えていません。① の許可リストの変更はありません。
- 表の列は増えていません。

## 順序
```
1. GitHub で v2.2.317 を production へマージ（PR）
2. ① SQL：2026-11-30_update_log_2.2.317.sql   ← ⚠️ 1回だけ
3. ① PHP
4. Dashboard の画面を build してアップロード
```
- 手順2と3はどちらが先でも壊れません。手順2が直すのは未取込（`sync = 0`）の行だけで、取込済みの行は変えません。

### 手順2　【① SQL】更新履歴・未取込の店舗の直し・業務ガイド・定義書
```bash
mysql < 2026-11-30_update_log_2.2.317.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```
- ⚠️ `SQL_SAFE_UPDATES` は中で外して戻しています。`SQL_BIG_SELECTS = 1` も中で付けています。
- ローカルでは、来場希望場所が入っている ALLGRIT 反響 81 件のうち店舗が違うのは 7 件で、すべて取込済みだったので 0 件の更新でした。本番では未取込の行があれば直ります。

流す前に、直る行の数を見たいとき：
```sql
SELECT COUNT(*)
  FROM inquiry_customer i
  JOIN allGrit_db a ON i.inquiry_id = CONCAT('allgrit', a.id_allGrit)
 WHERE i.inquiry_id LIKE BINARY 'allgrit%' AND i.sync = 0
   AND TRIM(COALESCE(a.visit_place_allGrit, '')) <> '';
```
（来場希望場所が入っている未取込の行の数。このうち店舗が違う行だけが変わります）

### 手順3　【① PHP】
`backend/src/handlers/allgrit_db_order.php`・`backend/src/handlers/portal/allgrit_order.php` をアップロードします（2つ一緒に。片方だけだと関数が無くて取り込みが落ちます）。

### 手順4　【Dashboard の画面】
いつもどおり build して、アップロードします。
- 変えたファイル：`src/utils/version.ts`

## 終わったら（動作確認）
1. 次の ALLGRIT の自動の取り込み（sync）が動いたあと、注文営業の「反響一覧」で媒体 ALLGRIT に絞る。
2. 来場希望場所が入っている反響の店舗が、その店舗（例 KH熊本店）になっている（店舗名の色がブランドの色）。
3. phpMyAdmin で、新しく入った ALLGRIT 反響の店舗と来場希望場所を見比べる：
   ```sql
   SELECT i.inquiry_date, i.shop, a.shop_allGrit, a.visit_place_allGrit, i.sync
     FROM inquiry_customer i
     JOIN allGrit_db a ON i.inquiry_id = CONCAT('allgrit', a.id_allGrit)
    WHERE i.inquiry_id LIKE BINARY 'allgrit%' AND TRIM(COALESCE(a.visit_place_allGrit, '')) <> ''
    ORDER BY i.id DESC LIMIT 20;
   ```
   未取込（`sync = 0`）の行は `shop` が `shop_allGrit`＋`visit_place_allGrit`（店舗の一覧にある名前のとき）。
4. その反響を「取込」すると、顧客DBの担当店舗がその店舗になる。
5. ① のエラーログに `allgrit_db_order: 店舗の一覧を読めません` が出ていない。

## 切り戻し
- ① PHP：前のファイルに戻すと、来場希望場所を見ずに sync が決めた店舗で入るだけです（2つ一緒に戻す）。
- 手順2で直した店舗は残ります（戻す必要はありません。担当者が一覧で店舗を変えられます）。
- 画面：前の build に戻すと版の表示が戻るだけです。
