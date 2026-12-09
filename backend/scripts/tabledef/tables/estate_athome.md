---
table: estate_athome
title: 土地情報DB アットホームの物件
business: common
source: 改修
---
土地情報DB の層A（ポータル別の表）。アットホームの土地の一覧で読める項目を、サイトの表記のまま1物件＝1行で持つ（v2.2.363）。物件番号で重複をまとめる。
書くのは ② features/estateDb/（request estate_import）。社員が Chrome の拡張機能（estate-collector/）を入れてアットホームの一覧ページを開いたときに、そのページに表示されている物件だけが届く（自動の巡回はしない）。
同じ物件を、正規化した値で estate_listing（site = athome）にも1行書く。画面の一覧・地図は estate_listing を読み、行を開いたときにこの表の全項目を見せる（段階3）。
⚠️ 写真・説明文（ポイント・おすすめコメント）・会社の電話番号と営業時間は取らない。⚠️ 売地の在庫の表 estate_info（土地情報）とは別物。

## 列
- id: 連番
- listing_no: アットホームの物件番号（詳細ページの URL /tochi/<番号>/ の番号）
- url: 詳細ページの URL（? 以降の計測用のパラメータは除く）
- card_kind: 一覧のカードの種類（nyuko 分譲業者の物件／ryutsu 仲介の物件）
- title: 物件名
- type_tag: 種別のタグ（土地・建築条件付き土地 など）
- price_text: 価格の表記（例「1,820万円」）
- land_area_text: 土地面積の表記（m² と坪）
- private_road_area: 私道負担面積
- optimal_use: 最適用途（仲介の物件）
- ratio_text: 建ぺい率/容積率の表記（例「50%/80%」。分譲業者の物件は「-/-」が多い）
- address: 所在地（表示のまま。番地まである物件と町名までの物件がある。都道府県は書かれていない）
- access: 交通
- tsubo_price_text: 坪単価の表記（仲介の物件だけ）
- rights: 権利（仲介の物件だけ）
- company: 掲載会社
- new_mark: サイトの新着の印（ページに埋め込まれた情報。1＝新着）
- house_count: 区画数（分譲業者の物件）
- move_date: 引渡しの時期（分譲業者の物件）
- raw: その物件で読めた見出しと値の組すべて（JSON。列に無い項目が出てきたとき用）
- first_seen_at: 初めて取り込んだ日時（日本時間）
- last_seen_at: 最後に取り込んだ日時（日本時間）
- last_seen_staff_id: 最後にこの物件を表示した社員（staff.id）
