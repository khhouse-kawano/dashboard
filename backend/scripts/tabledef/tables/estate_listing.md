---
table: estate_listing
title: 土地情報DB 物件（3サイト共通）
business: common
source: 改修
---
土地情報DB の層B（共通の表）。アットホーム・SUUMO・HOME'S の土地の物件を、検索・地図・突き合わせに使う項目だけ正規化して1サイトの1物件＝1行で持つ（v2.2.363。段階1はアットホームだけ）。site と site_listing_id で重複をまとめる。
書くのは ② features/estateDb/import.ts（request estate_import）。サイトの表（estate_athome など）と同じトランザクションで書き、変化は estate_listing_history に残す。数値への直し方は features/estateDb/normalize.ts。
⚠️ 社員が開いた一覧ページの物件しか集まらない。見えなくなった物件を「終了」とは決めない（v2.2.366〜 しばらく見えない物件は ② features/estateDb/maintenance.ts が「要確認」にする）。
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
- geo_source: 経緯度の出どころ（none まだ無い／address 住所から推定＝町の中心／detail 丁目・番地から推定（v2.2.374〜）／site サイトの値）。取り込みで住所（都道府県・市区町村・町名）が変わると、address の経緯度は消して none に戻す（付け直す）。detail は所在地の表記が変わったら none に戻す。町の中心を付け終わったあと、所在地に丁目・番地の数字がある物件は ② geocode.ts が丁目・番地まで問い合わせ直し、町より細かく当たれば detail にする
- elementary_school: 小学校区（学校名。v2.2.374〜）。② features/schoolDistrict/assign.ts が経緯度から付ける（区域は school_district）。分からない・データの無い市町村は空
- elementary_school_key: 小学校区の鍵（school_district.district_key）。土地情報の画面の絞り込み（elementary）に使う
- junior_high_school: 中学校区（学校名。v2.2.374〜）。小学校区と同じ
- junior_high_school_key: 中学校区の鍵（school_district.district_key）。絞り込み（junior）に使う
- school_near_boundary: 1＝学校区が確かでない（要確認）。点が学校区の境目の近く（町の中心は300m・丁目番地は150m以内にほかの学校区）か、同じ町で丁目・番地まで分かった物件の学校区が分かれている町の、町の中心で付けた物件
- school_checked_at: 学校区を付けた日時（日本時間）。空ならまだ（経緯度・住所が変わったとき、区域を入れ直したときに空に戻る）
- property_group_id: 名寄せの単位（v2.2.366〜）。同じ土地が複数のサイトに出ているとき、まとめた中でいちばん小さい id（1件だけ・終了・町名が空なら空）。② features/estateDb/group.ts が、サイトが違い・同じ町・土地面積が±1%以内で、番地が同じ（番地が無ければ価格が±3%以内）の物件をまとめる。取り込みのあとその町を、1時間ごとに全体を付け直す
- status: 状態（active 販売中／ended 売却済み。v2.2.376〜 check 要確認は使わない）。取り込まれると active に戻る（売却済みからは「再掲載」）。② features/estateDb/crawl.ts が、一覧を1ページ目から最後まで見た巡回（estate_crawl）で2回続けて出てこなかった物件（last_list_key がその一覧・last_seen_at が2回前の巡回の始まりより前）を ended にする。巡回していない一覧の物件は active のまま。土地情報の画面（estate_list・地図）は active だけを出す
- first_seen_at: 初めて取り込んだ日時（日本時間）
- last_seen_at: 最後に取り込んだ日時（日本時間。変化が無くても更新する）
- last_seen_staff_id: 最後にこの物件を表示した社員（staff.id）
- last_list_key: 最後にこの物件が出てきた一覧（v2.2.376〜。一覧ページの URL からページ番号と1ページの件数の指定（SUUMO の pc・アットホームの limit）を除き、? の値を名前の順に並べたもの。例 www.athome.co.jp/tochi/kagoshima/list/）。売却済みの判定はこの一覧の巡回で行う。v2.2.376 より前に取り込んだ物件は空（次に取り込まれるまで売却済みにならない）
- ended_at: 売却済みにした日時（日本時間。v2.2.376〜）。販売中に戻ると空
- updated_at: 項目が最後に変わった日時（日本時間。新着・価格・項目の変化・再掲載のとき）
