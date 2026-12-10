---
table: estate_listing_history
title: 土地情報DB 物件の変化の履歴
business: common
source: 改修
---
土地情報DB の物件（estate_listing）の新着・値下げ・値上げ・再掲載・項目の変化を1行ずつ残す（v2.2.363）。毎回の閲覧は残さない（変化が無ければ estate_listing.last_seen_at を更新するだけ）。
書くのは ② features/estateDb/import.ts（request estate_import）。1回の取り込みで、再掲載・価格・項目の変化が重なれば1物件に複数行。
v2.2.366〜v2.2.375 は ② features/estateDb/maintenance.ts が要確認に切り替えたときも changed で1行（before_json {"status":"active"}・after_json {"status":"check"}・staff_id は空。v2.2.376 でやめた）。v2.2.376〜 巡回で売却済みにしたときは sold で1行（before_json {"status":"active"}・after_json {"status":"ended"}・staff_id は空）。

## 列
- id: 連番
- listing_id: 物件（estate_listing.id）
- change_type: 変化の種類（new 新着／price_down 値下げ／price_up 値上げ／relisted 再掲載（v2.2.376〜 売却済みから販売中に戻ったときも）／changed 価格以外の項目の変化／sold 売却済み（v2.2.376〜。② crawl.ts が巡回で付ける。staff_id は空））
- price_before: 変わる前の価格の下限（万円。値下げ・値上げのとき）
- price_after: 変わった後の価格の下限（万円。新着・値下げ・値上げ・再掲載のとき）
- before_json: 変わる前の値（変わった項目だけ。JSON。列の名前は estate_listing と同じ）
- after_json: 変わった後の値（変わった項目だけ。JSON）
- staff_id: その変化が出たページを表示した社員（staff.id）。② の処理（v2.2.376〜 巡回での売却済み。以前は要確認への切り替え）は空
- created_at: 記録した日時（日本時間）
