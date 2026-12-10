---
table: school_district
title: 学校区の区域（小学校区・中学校区）
business: common
source: 改修
---
小学校区・中学校区の範囲（v2.2.374）。1行が1つの学校区（同じ学校の飛び地は1行にまとめる）。元は国土数値情報の「小学校区（A27）」「中学校区（A32）」令和5年度（国土交通省）。
入れるのは ② の CLI（src/cli/importSchoolDistrict.ts）だけで、画面は無い。都道府県ごとに消して入れ直す。いまは九州の6県（福岡・佐賀・熊本・大分・宮崎・鹿児島）。
② features/schoolDistrict/ がメモリに読み、土地情報の物件の学校区（estate_listing の elementary_school など）を付ける・所在地から学校区を引く（school_district_lookup）・地図に範囲を描く（school_district_shape）。
⚠️ 市区町村ごとに利用条件があり、商用利用ができない市（宮崎市・福岡県朝倉市・熊本県菊陽町）は入れていない。福岡市・北九州市・熊本市・霧島市などは元のデータに無い。
⚠️ 学校区はおおよその範囲（元のデータの位置の誤差は標準偏差 25m。さらに約5m の幅で間引いている）。正式な通学区域は各市区町村の教育委員会に確かめる。

## 列
- id: 連番（自動採番）
- kind: 種類（elementary 小学校区／junior 中学校区）
- district_key: 学校区の鍵。学校コード（無ければ「行政区域コード:学校名」）。estate_listing.elementary_school_key・junior_high_school_key と同じ値。土地情報の画面の URL（elementary・junior）にも出る
- pref_code: 都道府県コード（2桁。例 46）
- lg_code: 学校のある市区町村の行政区域コード（5桁。lg_code.code の先頭5桁と同じ）
- city_name: 学校のある市区町村の名前（学校の所在地から。読めなければ lg_code の名前）
- school_code: 学校コード（文部科学省）
- school_name: 学校名（例 中郡小学校）
- founder: 設置主体（例 鹿児島市立）
- school_address: 学校の所在地
- caution: 市区町村が付けた注意（「目安です」など。大分市・佐伯市・宗像市・宇美町）。無ければ空
- lat_min: 範囲の南の端（緯度）。点がこの範囲に入るかを先に見る（速くするため）
- lat_max: 範囲の北の端（緯度）
- lng_min: 範囲の西の端（経度）
- lng_max: 範囲の東の端（経度）
- shape: 区域の形（JSON。多角形の配列 → 輪の配列 → 経度・緯度を交互に並べた数。1つ目の輪が外周、2つ目からが穴）
- point_count: 形の点の数（間引いたあと）
- data_year: 元のデータの年度（例 2023）
- imported_at: 取り込んだ日時（日本時間）。② はこれと行の数が変わったら区域を読み直す
