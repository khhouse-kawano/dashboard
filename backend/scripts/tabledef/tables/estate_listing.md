---
table: estate_listing
title: 土地情報DB 物件（3サイト共通）
business: common
source: 改修
---
土地情報DB の層B（共通の表）。アットホーム・SUUMO・HOME'S の土地の物件を、検索・地図・突き合わせに使う項目だけ正規化して1サイトの1物件＝1行で持つ（v2.2.363。段階1はアットホームだけ）。site と site_listing_id で重複をまとめる。
書くのは ② features/estateDb/import.ts（request estate_import）。サイトの表（estate_athome など）と同じトランザクションで書き、変化は estate_listing_history に残す。数値への直し方は features/estateDb/normalize.ts。
⚠️ 社員が開いた一覧ページの物件しか集まらない。見えなくなった物件を「終了」とは決めない（要確認への切り替えは段階4）。
画面は「土地情報DB」（components/estateDb/EstateDb.tsx。v2.2.365）。② features/estateDb/list.ts の estate_list・estate_map_points・estate_price_history で読む。

## 列
- id: 連番（estate_listing_history.listing_id が指す）
- site: サイト（athome アットホーム／suumo SUUMO／homes HOME'S）
- site_listing_id: サイトの物件番号
- url: 詳細ページの URL（? 以降は除く）
- title: 物件名
- property_type_raw: 種別（サイトの表記のまま）
- property_type: 共通の区分（land 土地／conditional 建築条件付き土地／subdivision 分譲／other その他）
- price_text: 価格の表記
- price_min: 価格の下限（万円。価格未定は空）
- price_max: 価格の上限（万円。幅が無ければ下限と同じ）
- land_area_text: 土地面積の表記
- land_m2_min: 土地面積の下限（m²。坪だけの表記は m² に直す）
- land_m2_max: 土地面積の上限（m²）
- tsubo_price: 坪単価（万円。表記のある物件だけ）
- coverage_ratio: 建ぺい率（%）
- floor_area_ratio: 容積率（%）
- address_raw: 所在地（表示のまま）
- pref: 都道府県（所在地に無いときは一覧ページの URL から）
- city: 市区町村（政令市は区まで、郡は町村まで）
- town: 町名（丁目・番地・かっこ書きは除く）
- access: 交通
- use_district: 用途地域（表記のある物件だけ）
- building_condition: 建築条件（表記のある物件だけ）
- transaction_type: 取引態様（表記のある物件だけ）
- rights: 権利（表記のある物件だけ）
- current_status: 現況（表記のある物件だけ）
- company: 掲載会社
- lat: 緯度（v2.2.365〜。② features/estateDb/geocode.ts が「都道府県＋市区町村＋町名」から国土地理院の住所検索で付ける。町名が空の物件には付けない）
- lng: 経度（lat と同じ）
- geo_source: 経緯度の出どころ（none まだ無い／address 住所から推定＝町の中心／site サイトの値）。取り込みで住所（都道府県・市区町村・町名）が変わると、address の経緯度は消して none に戻す（付け直す）
- property_group_id: 名寄せの単位（同じ土地が複数のサイトに出ているのをまとめる。段階4）
- status: 状態（active 掲載中／check 要確認／ended 終了）。取り込まれると active に戻る
- first_seen_at: 初めて取り込んだ日時（日本時間）
- last_seen_at: 最後に取り込んだ日時（日本時間。変化が無くても更新する）
- last_seen_staff_id: 最後にこの物件を表示した社員（staff.id）
- updated_at: 項目が最後に変わった日時（日本時間。新着・価格・項目の変化・再掲載のとき）
