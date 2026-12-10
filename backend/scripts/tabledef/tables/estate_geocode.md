---
table: estate_geocode
title: 土地情報DB 住所→経緯度の控え
business: common
source: 改修
---
土地情報DB の物件に経緯度を付けるための、住所ごとの控え（v2.2.365）。同じ住所を国土地理院に2度問い合わせないために持つ。見つからなかった住所も lat・lng を空で残す（もう問い合わせない）。
書くのは ② features/estateDb/geocode.ts（5分ごと・1回に30件まで・1秒に1件まで。ESTATE_GEOCODE=off で止まる）。控えの経緯度は estate_listing.lat・lng に写す（geo_source = address）。
⚠️ 問い合わせ先は国土地理院の住所検索だけ（ポータルのサイトには問い合わせない）。⚠️ 答えの住所が「都道府県＋市区町村」で始まらないものは使わない。⚠️ 通信の失敗は控えに入れない（次の回にまた問い合わせる）。

## 列
- address: 問い合わせた住所（estate_listing の都道府県＋市区町村＋町名をつないだもの。v2.2.374〜 丁目・番地まで付けた住所と、学校区を引く API（school_district_lookup）に渡された所在地も入る）
- lat: 緯度（見つからなければ空。丁目・番地の問い合わせで町より細かく当たらなかったときも空）
- lng: 経度（見つからなければ空）
- matched_title: 国土地理院が返した住所（どの住所に当たったかの確認用）
- created_at: 問い合わせた日時（日本時間）
