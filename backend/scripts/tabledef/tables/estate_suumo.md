---
table: estate_suumo
title: 土地情報DB SUUMOの物件
business: common
source: 改修
---
土地情報DB の層A（ポータル別の表）。SUUMO の土地の一覧で読める項目を、サイトの表記のまま1物件＝1行で持つ（v2.2.364）。物件番号で重複をまとめる。
書くのは ② features/estateDb/（request estate_import）。社員が Chrome の拡張機能（estate-collector/）を入れて SUUMO の土地の一覧（/tochi/<県>/sc_<市>/ または /jj/bukken/ichiran/JJ010FJ001/）を開いたときに、そのページに表示されている物件だけが届く。
同じ物件を、正規化した値で estate_listing（site = suumo）にも1行書く。種別の区分は物件名とタグ（建築条件付土地 など）から決める。
⚠️ 写真・おすすめコメント・会社の電話番号は取らない。⚠️ 既存の suumo_property（Playwright の自動巡回の表）とは別物。

## 列
- id: 連番
- listing_no: SUUMO の物件番号（詳細ページの URL の nc_ の後ろの数字）
- url: 詳細ページの URL（? 以降は除く）
- title: 物件名（「物件名」の欄。無いカードは見出しの文言）
- price_text: 販売価格の表記（例「750万円」「760万円～1200万円」）
- address: 所在地（表示のまま。都道府県から書かれている）
- access: 沿線・駅
- land_area_text: 土地面積の表記（例「246.95m2（74.70坪）（登記）」）
- land_area_kind: 土地面積の登記／実測の別（表記にあるときだけ）
- tsubo_price_text: 坪単価の表記（例「10.1万円／坪」。無いときは「-」）
- ratio_text: 建ぺい率・容積率の表記（例「60％・200％」「建ペい率：60％、容積率：200％」）
- company: 掲載会社（無いカードがある）
- osusume: おすすめ枠のカード（1）
- raw: その物件で読めた見出しと値の組すべて（JSON。タグも入る）
- first_seen_at: 初めて取り込んだ日時（日本時間）
- last_seen_at: 最後に取り込んだ日時（日本時間）
- last_seen_staff_id: 最後にこの物件を表示した社員（staff.id）
