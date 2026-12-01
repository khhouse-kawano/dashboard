---
table: kaeru_estate_property
title: かえるホームの物件（estaterobo の写し）
business: spec
source: 改修
---
かえるホームの物件管理（estaterobo。https://www.kaeruhome.jp/estaterobo/）の物件 CSV の写し。1行＝物件1つ（estate_id＝estaterobo の物件番号。主キー）。v2.2.321 で新規。
書くもの：sync のタスク kaeru_estate（projects/sync の src/services/runKaeruEstate.ts）が毎回 CSV を落とし、② の kaeru_estate:import（features/kaeruEstate.ts）へ200件ずつ送る。物件番号で上書きする。
読むもの：かえるホームの物件を渡す API（v2.2.322。② features/kaeruEstateApi.ts。GET https://api.khg-marketing.info/api/kaeru/properties と /api/kaeru/properties/{物件番号}。合い言葉 KAERU_PROPERTY_API_KEY）。最新の CSV に載っている物件（listed = 1）の、価格・所在地・物件名称・緯度経度・路線・特徴・物件表示設定フラグ・間取り・築年月・土地面積・建物面積と、1枚目の画像の URL だけを返す。画面はまだ無い。
⚠️ CSV は Shift_JIS（CP932）。sync が UTF-8 に直して送る。列は CSV の104列と同じ並び（features/kaeruEstate.ts の COLUMNS）。値はすべて文字のまま（価格は万円。例 2280.0000）。番地の頭の「'」は外す。
⚠️ いえらぶの物件DB（property_db）とは物件番号でつながらない。物件名称のゆれを除いて property_db にちょうど1件あり、土地面積も同じときだけ property_db_id に入れる（2026-12-01 の CSV では475件中263件）。
⚠️ 公開・非公開は display_flag（1＝公開）。公開物件を返す API はこの列で絞る。
⚠️ CSV から消えた物件は消さずに listed = 0。ただし1回に来た件数が載っている物件の半分に満たないときは印を付けない（CSV が途中までしか取れなかったときのため）。

## 列
- estate_id: 物件番号（estaterobo の通し番号）。主キー。⚠️ いえらぶの物件番号（property_db.property_id）とは別
- property_kind: 物件種別
- property_item: 物件種目
- reins_no: レインズ物件番号
- sales_status: 物件販売状況
- deal_status: 取引状況
- price: 物件価格（万円。例 2280.0000）
- address1: 物件所在地１（県・市など）
- address2: 物件所在地２（町名など）
- address3: 物件所在地３（番地。⚠️ CSV の頭の「'」は外して入れる）
- property_name: 物件名称。⚠️ property_db.property_name とのつなぎに使う（ゆれを除いて比べる）
- room_no: 物件部屋番号
- lat: 物件緯度
- lng: 物件経度
- line_name: 路線
- station: 最寄駅
- walk_min1: 徒歩所要時間１
- walk_m1: 徒歩距離１
- bus_min: バス所要時間
- bus_line: バス路線
- bus_stop: バス停
- walk_min2: 徒歩所要時間２
- walk_m2: 徒歩距離２
- price_per_m2: 物件平米単価
- price_per_tsubo: 物件坪単価
- yield_rate: 利回り
- land_right: 土地権利
- zoning1: 用途地域１
- zoning2: 用途地域２
- current_status: 現況
- conditions: 条件等
- special_flag: 特記フラグ
- delivery: 引渡し
- delivery_terms: 引渡し条件
- note1: 備考１
- note2: 備考２
- sales_point: セールスポイント
- transaction_type: 取引態様
- equipment_text: 設備フリースペース
- feature_text: 特徴フリースペース
- terms_text: 諸条件フリースペース
- free_memo: フリーメモ
- registered_on: 物件登録日
- updated_on: 物件更新日
- contracted_on: 物件成約日
- contracted_month: 物件成約年月
- info_source: 情報元
- register_method: 物件登録方法区分
- display_flag [推論]: 物件表示設定フラグ（1＝公開・2＝非公開・0＝未設定と推定）。⚠️ 公開物件を返す API を作るときは display_flag = '1' で絞る（2026-12-01 に estaterobo の公開物件のリストと照合：公開リスト68件＝フラグ1の鹿児島県の物件。宮崎・熊本・大分のフラグ1の97件も公開。公開リストは鹿児島県で絞って出したものと推定）。2026-12-01 の全リストではフラグ1が165件・2が309件・0が1件
- image_flag: 物件画像存在フラグ
- latlng_flag: 物件経度緯度設定フラグ
- origin_agent: 元付業者名
- origin_agent_tel: 元付業者TEL
- builder: 施工会社名
- permission_kind: 物件許諾区分
- photo_permission_kind: 物件写真許諾区分
- permitted_on: 物件許諾日
- permission_fax_id: 物件許諾FAXID
- permission_fax_flag: 物件許諾FAX送信フラグ
- layout: 間取り
- layout_code: 間取りコード
- layout_detail: 間取り内訳
- built_month: 築年月
- exclusive_area: 専有面積
- balcony_area: バルコニー面積
- direction: 向き
- floors_above: 地上階層
- floors_below: 地下階層
- floor_no: 所在階数
- total_units: 総戸数
- parking: 駐車場有無
- parking_fee: 駐車場料金
- parking_count: 駐車場台数
- parking_deposit: 駐車場敷金
- parking_note: 駐車場備考
- management_fee: 管理費
- repair_reserve: 修繕積立金
- management_type: 管理形態
- management_method: 管理方法
- land_area: 土地面積。⚠️ property_db とのつなぎの確かめに使う
- private_road_area: 私道面積
- building_area: 建物面積
- structure: 建物構造
- land_act: 国土法
- city_planning: 都市計画
- land_category: 地目
- terrain: 地勢
- coverage1: 建ぺい率１
- floor_ratio1: 容積率１
- coverage2: 建ぺい率２
- floor_ratio2: 容積率２
- corner_lot: 角地
- road1: 接道状況１
- road2: 接道状況２
- road3: 接道状況３
- frontage: 間口
- depth_m: 奥行
- best_use: 最適用途
- legal_restrictions: 法令上の制限等
- video_url1: 動画URL1
- video_url2: 動画URL2
- admin_memo: 管理者用メモ
- reins_no_image: レインズ画像無
- reins_image_imported: レインズ画像取込実施
- property_db_id: いえらぶの物件番号（property_db.property_id）。物件名称が1件だけ一致し、土地面積も同じときだけ入る。それ以外は NULL

- listed: 最新の CSV に載っているか（1＝載っている。CSV から消えた物件は消さずに 0）

- last_run_id: 最後に送ってきた sync の実行の印（CSV から消えた物件を見分けるため）

- first_seen_at: 初めて取り込んだ日時

- imported_at: 最後に取り込んだ日時
