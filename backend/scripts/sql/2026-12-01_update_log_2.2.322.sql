-- =====================================================================
-- v2.2.322 かえるホームの物件を渡す API ＋ update_log ＋ 定義書（kaeru_estate_property の説明）
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ 1回だけ流す（流すたびに更新履歴が1行増える）
-- ⚠️ 表の変更はありません（説明だけ）
-- =====================================================================
INSERT INTO update_log (version, date, note) VALUES
('2.2.322', '2026-12-01', 'かえるホームの物件情報を、ほかのシステムから読み出せる口（API）を作りました（画面の変更はありません）。');

-- ---------------------------------------------------------------
-- テーブル定義書（1 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.322）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- kaeru_estate_property：かえるホームの物件（estaterobo の写し）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('kaeru_estate_property', 'かえるホームの物件（estaterobo の写し）', 'spec', 'かえるホームの物件管理（estaterobo。https://www.kaeruhome.jp/estaterobo/）の物件 CSV の写し。1行＝物件1つ（estate_id＝estaterobo の物件番号。主キー）。v2.2.321 で新規。
書くもの：sync のタスク kaeru_estate（projects/sync の src/services/runKaeruEstate.ts）が毎回 CSV を落とし、② の kaeru_estate:import（features/kaeruEstate.ts）へ200件ずつ送る。物件番号で上書きする。
読むもの：かえるホームの物件を渡す API（v2.2.322。② features/kaeruEstateApi.ts。GET https://api.khg-marketing.info/api/kaeru/properties と /api/kaeru/properties/{物件番号}。合い言葉 KAERU_PROPERTY_API_KEY）。最新の CSV に載っている物件（listed = 1）の、価格・所在地・物件名称・緯度経度・路線・特徴・物件表示設定フラグ・間取り・築年月・土地面積・建物面積と、1枚目の画像の URL だけを返す。画面はまだ無い。
⚠️ CSV は Shift_JIS（CP932）。sync が UTF-8 に直して送る。列は CSV の104列と同じ並び（features/kaeruEstate.ts の COLUMNS）。値はすべて文字のまま（価格は万円。例 2280.0000）。番地の頭の「''」は外す。
⚠️ いえらぶの物件DB（property_db）とは物件番号でつながらない。物件名称のゆれを除いて property_db にちょうど1件あり、土地面積も同じときだけ property_db_id に入れる（2026-12-01 の CSV では475件中263件）。
⚠️ 公開・非公開は display_flag（1＝公開）。公開物件を返す API はこの列で絞る。
⚠️ CSV から消えた物件は消さずに listed = 0。ただし1回に来た件数が載っている物件の半分に満たないときは印を付けない（CSV が途中までしか取れなかったときのため）。', '改修', '2.2.322', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'kaeru_estate_property' AND column_name NOT IN ('estate_id', 'property_kind', 'property_item', 'reins_no', 'sales_status', 'deal_status', 'price', 'address1', 'address2', 'address3', 'property_name', 'room_no', 'lat', 'lng', 'line_name', 'station', 'walk_min1', 'walk_m1', 'bus_min', 'bus_line', 'bus_stop', 'walk_min2', 'walk_m2', 'price_per_m2', 'price_per_tsubo', 'yield_rate', 'land_right', 'zoning1', 'zoning2', 'current_status', 'conditions', 'special_flag', 'delivery', 'delivery_terms', 'note1', 'note2', 'sales_point', 'transaction_type', 'equipment_text', 'feature_text', 'terms_text', 'free_memo', 'registered_on', 'updated_on', 'contracted_on', 'contracted_month', 'info_source', 'register_method', 'display_flag', 'image_flag', 'latlng_flag', 'origin_agent', 'origin_agent_tel', 'builder', 'permission_kind', 'photo_permission_kind', 'permitted_on', 'permission_fax_id', 'permission_fax_flag', 'layout', 'layout_code', 'layout_detail', 'built_month', 'exclusive_area', 'balcony_area', 'direction', 'floors_above', 'floors_below', 'floor_no', 'total_units', 'parking', 'parking_fee', 'parking_count', 'parking_deposit', 'parking_note', 'management_fee', 'repair_reserve', 'management_type', 'management_method', 'land_area', 'private_road_area', 'building_area', 'structure', 'land_act', 'city_planning', 'land_category', 'terrain', 'coverage1', 'floor_ratio1', 'coverage2', 'floor_ratio2', 'corner_lot', 'road1', 'road2', 'road3', 'frontage', 'depth_m', 'best_use', 'legal_restrictions', 'video_url1', 'video_url2', 'admin_memo', 'reins_no_image', 'reins_image_imported', 'property_db_id', 'listed', 'last_run_id', 'first_seen_at', 'imported_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('kaeru_estate_property', 'estate_id', '物件番号（estaterobo の通し番号）。主キー。⚠️ いえらぶの物件番号（property_db.property_id）とは別', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'property_kind', '物件種別', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'property_item', '物件種目', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'reins_no', 'レインズ物件番号', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'sales_status', '物件販売状況', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'deal_status', '取引状況', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'price', '物件価格（万円。例 2280.0000）', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'address1', '物件所在地１（県・市など）', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'address2', '物件所在地２（町名など）', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'address3', '物件所在地３（番地。⚠️ CSV の頭の「''」は外して入れる）', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'property_name', '物件名称。⚠️ property_db.property_name とのつなぎに使う（ゆれを除いて比べる）', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'room_no', '物件部屋番号', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'lat', '物件緯度', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'lng', '物件経度', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'line_name', '路線', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'station', '最寄駅', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'walk_min1', '徒歩所要時間１', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'walk_m1', '徒歩距離１', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'bus_min', 'バス所要時間', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'bus_line', 'バス路線', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'bus_stop', 'バス停', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'walk_min2', '徒歩所要時間２', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'walk_m2', '徒歩距離２', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'price_per_m2', '物件平米単価', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'price_per_tsubo', '物件坪単価', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'yield_rate', '利回り', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'land_right', '土地権利', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'zoning1', '用途地域１', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'zoning2', '用途地域２', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'current_status', '現況', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'conditions', '条件等', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'special_flag', '特記フラグ', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'delivery', '引渡し', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'delivery_terms', '引渡し条件', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'note1', '備考１', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'note2', '備考２', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'sales_point', 'セールスポイント', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'transaction_type', '取引態様', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'equipment_text', '設備フリースペース', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'feature_text', '特徴フリースペース', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'terms_text', '諸条件フリースペース', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'free_memo', 'フリーメモ', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'registered_on', '物件登録日', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'updated_on', '物件更新日', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'contracted_on', '物件成約日', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'contracted_month', '物件成約年月', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'info_source', '情報元', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'register_method', '物件登録方法区分', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'display_flag', '物件表示設定フラグ（1＝公開・2＝非公開・0＝未設定と推定）。⚠️ 公開物件を返す API を作るときは display_flag = ''1'' で絞る（2026-12-01 に estaterobo の公開物件のリストと照合：公開リスト68件＝フラグ1の鹿児島県の物件。宮崎・熊本・大分のフラグ1の97件も公開。公開リストは鹿児島県で絞って出したものと推定）。2026-12-01 の全リストではフラグ1が165件・2が309件・0が1件', '推論', '2.2.322', NOW()),
  ('kaeru_estate_property', 'image_flag', '物件画像存在フラグ', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'latlng_flag', '物件経度緯度設定フラグ', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'origin_agent', '元付業者名', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'origin_agent_tel', '元付業者TEL', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'builder', '施工会社名', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'permission_kind', '物件許諾区分', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'photo_permission_kind', '物件写真許諾区分', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'permitted_on', '物件許諾日', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'permission_fax_id', '物件許諾FAXID', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'permission_fax_flag', '物件許諾FAX送信フラグ', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'layout', '間取り', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'layout_code', '間取りコード', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'layout_detail', '間取り内訳', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'built_month', '築年月', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'exclusive_area', '専有面積', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'balcony_area', 'バルコニー面積', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'direction', '向き', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'floors_above', '地上階層', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'floors_below', '地下階層', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'floor_no', '所在階数', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'total_units', '総戸数', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'parking', '駐車場有無', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'parking_fee', '駐車場料金', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'parking_count', '駐車場台数', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'parking_deposit', '駐車場敷金', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'parking_note', '駐車場備考', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'management_fee', '管理費', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'repair_reserve', '修繕積立金', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'management_type', '管理形態', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'management_method', '管理方法', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'land_area', '土地面積。⚠️ property_db とのつなぎの確かめに使う', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'private_road_area', '私道面積', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'building_area', '建物面積', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'structure', '建物構造', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'land_act', '国土法', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'city_planning', '都市計画', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'land_category', '地目', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'terrain', '地勢', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'coverage1', '建ぺい率１', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'floor_ratio1', '容積率１', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'coverage2', '建ぺい率２', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'floor_ratio2', '容積率２', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'corner_lot', '角地', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'road1', '接道状況１', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'road2', '接道状況２', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'road3', '接道状況３', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'frontage', '間口', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'depth_m', '奥行', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'best_use', '最適用途', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'legal_restrictions', '法令上の制限等', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'video_url1', '動画URL1', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'video_url2', '動画URL2', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'admin_memo', '管理者用メモ', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'reins_no_image', 'レインズ画像無', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'reins_image_imported', 'レインズ画像取込実施', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'property_db_id', 'いえらぶの物件番号（property_db.property_id）。物件名称が1件だけ一致し、土地面積も同じときだけ入る。それ以外は NULL', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'listed', '最新の CSV に載っているか（1＝載っている。CSV から消えた物件は消さずに 0）', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'last_run_id', '最後に送ってきた sync の実行の印（CSV から消えた物件を見分けるため）', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'first_seen_at', '初めて取り込んだ日時', '改修', '2.2.322', NOW()),
  ('kaeru_estate_property', 'imported_at', '最後に取り込んだ日時', '改修', '2.2.322', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
