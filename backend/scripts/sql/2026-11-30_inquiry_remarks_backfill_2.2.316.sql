-- =====================================================================
-- v2.2.316 反響内容（inquiry_customer.remarks）の過去分を埋める
--   backend-express/src/cli/printInquiryRemarksSql.ts で作成（手で直さない）
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ update_log の SQL のあとに流す
-- ⚠️ remarks が空の行だけ埋める（2. のフォームは「お名前：」の無い行を作り直す）。2回流しても結果は同じ
-- =====================================================================

-- 1. ポータルの元データから

-- SUUMO（inquiry_id が suumo で始まる反響）
DROP TEMPORARY TABLE IF EXISTS tmp_inquiry_remarks;
CREATE TEMPORARY TABLE tmp_inquiry_remarks (
  inquiry_id VARCHAR(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL PRIMARY KEY,
  remarks TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL
);
INSERT INTO tmp_inquiry_remarks (inquiry_id, remarks)
  SELECT x.inquiry_id, x.remarks FROM (SELECT s.id AS source_id, CONCAT('suumo', TRIM(s.id_suumo)) AS inquiry_id, CONCAT_WS(CHAR(10), IF(TRIM(COALESCE(s.date_suumo, '')) IN ('', '~'), NULL, CONCAT('資料請求日：', TRIM(COALESCE(s.date_suumo, '')))), IF(TRIM(COALESCE(s.id_suumo, '')) IN ('', '~'), NULL, CONCAT('依頼番号：', TRIM(COALESCE(s.id_suumo, '')))), IF(TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(s.sei_suumo), ''), NULLIF(TRIM(s.mei_suumo), '')), '')) IN ('', '~'), NULL, CONCAT('お名前：', TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(s.sei_suumo), ''), NULLIF(TRIM(s.mei_suumo), '')), '')))), IF(TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(s.sei_kana_suumo), ''), NULLIF(TRIM(s.mei_kana_suumo), '')), '')) IN ('', '~'), NULL, CONCAT('フリガナ：', TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(s.sei_kana_suumo), ''), NULLIF(TRIM(s.mei_kana_suumo), '')), '')))), IF(TRIM(COALESCE(s.age_suumo, '')) IN ('', '~'), NULL, CONCAT('年齢：', TRIM(COALESCE(s.age_suumo, '')))), IF(TRIM(COALESCE(s.zip_suumo, '')) IN ('', '~'), NULL, CONCAT('郵便番号：', TRIM(COALESCE(s.zip_suumo, '')))), IF(TRIM(COALESCE(CONCAT(COALESCE(s.address1_suumo, ''), COALESCE(s.address2_suumo, ''), COALESCE(s.address3_suumo, '')), '')) IN ('', '~'), NULL, CONCAT('住所：', TRIM(COALESCE(CONCAT(COALESCE(s.address1_suumo, ''), COALESCE(s.address2_suumo, ''), COALESCE(s.address3_suumo, '')), '')))), IF(TRIM(COALESCE(s.phone_suumo, '')) IN ('', '~'), NULL, CONCAT('電話番号：', TRIM(COALESCE(s.phone_suumo, '')))), IF(TRIM(COALESCE(s.mail_suumo, '')) IN ('', '~'), NULL, CONCAT('メールアドレス：', TRIM(COALESCE(s.mail_suumo, '')))), IF(TRIM(COALESCE(s.period_suumo, '')) IN ('', '~'), NULL, CONCAT('建築予定時期：', TRIM(COALESCE(s.period_suumo, '')))), IF(TRIM(COALESCE(s.budget_suumo, '')) IN ('', '~'), NULL, CONCAT('予算（土地予算を除く）：', TRIM(COALESCE(s.budget_suumo, '')))), IF(TRIM(COALESCE(s.place_suumo, '')) IN ('', '~'), NULL, CONCAT('建設予定地：', TRIM(COALESCE(s.place_suumo, ''))))) AS remarks
     FROM suumo_db s
    WHERE 1 = 1) x WHERE x.remarks <> '' ORDER BY x.source_id
  ON DUPLICATE KEY UPDATE remarks = VALUES(remarks);
SET SQL_SAFE_UPDATES = 0;
UPDATE inquiry_customer i JOIN tmp_inquiry_remarks t ON t.inquiry_id = i.inquiry_id
   SET i.remarks = t.remarks
 WHERE i.inquiry_id LIKE BINARY 'suumo%' AND i.medium = i.response_medium AND i.medium = 'SUUMO' AND (i.remarks IS NULL OR i.remarks = '');
SET SQL_SAFE_UPDATES = 1;
DROP TEMPORARY TABLE IF EXISTS tmp_inquiry_remarks;


-- HOME'S（inquiry_id が homes_reserve で始まる反響）
DROP TEMPORARY TABLE IF EXISTS tmp_inquiry_remarks;
CREATE TEMPORARY TABLE tmp_inquiry_remarks (
  inquiry_id VARCHAR(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL PRIMARY KEY,
  remarks TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL
);
INSERT INTO tmp_inquiry_remarks (inquiry_id, remarks)
  SELECT x.inquiry_id, x.remarks FROM (SELECT s.id AS source_id, CONCAT('homes_reserve', SUBSTRING(TRIM(s.id_homes), 9)) AS inquiry_id, CONCAT_WS(CHAR(10), IF(TRIM(COALESCE(s.date_homes, '')) IN ('', '~'), NULL, CONCAT('予約日時：', TRIM(COALESCE(s.date_homes, '')))), IF(TRIM(COALESCE(s.age_homes, '')) IN ('', '~'), NULL, CONCAT('問合せ種別：', TRIM(COALESCE(s.age_homes, '')))), IF(TRIM(COALESCE(s.income_homes, '')) IN ('', '~'), NULL, CONCAT('来場先：', TRIM(COALESCE(s.income_homes, '')))), IF(TRIM(COALESCE(s.name_homes, '')) IN ('', '~'), NULL, CONCAT('お名前：', TRIM(COALESCE(s.name_homes, '')))), IF(TRIM(COALESCE(s.zip_homes, '')) IN ('', '~'), NULL, CONCAT('郵便番号：', TRIM(COALESCE(s.zip_homes, '')))), IF(TRIM(COALESCE(s.address_homes, '')) IN ('', '~'), NULL, CONCAT('住所：', TRIM(COALESCE(s.address_homes, '')))), IF(TRIM(COALESCE(s.phone_homes, '')) IN ('', '~'), NULL, CONCAT('電話番号：', TRIM(COALESCE(s.phone_homes, '')))), IF(TRIM(COALESCE(s.mail_homes, '')) IN ('', '~'), NULL, CONCAT('メールアドレス：', TRIM(COALESCE(s.mail_homes, '')))), IF(TRIM(COALESCE(s.estate_homes, '')) IN ('', '~'), NULL, CONCAT('土地の有無：', TRIM(COALESCE(s.estate_homes, '')))), IF(TRIM(COALESCE(s.status_homes, '')) IN ('', '~'), NULL, CONCAT('検討状況：', TRIM(COALESCE(s.status_homes, '')))), IF(TRIM(COALESCE(s.budget_detail_homes, '')) IN ('', '~'), NULL, CONCAT('建築予算：', TRIM(COALESCE(s.budget_detail_homes, '')))), IF(TRIM(COALESCE(s.place_homes, '')) IN ('', '~'), NULL, CONCAT('建築予定地：', TRIM(COALESCE(s.place_homes, ''))))) AS remarks
     FROM homes_db s
    WHERE TRIM(s.id_homes) LIKE 'reserve\_%') x WHERE x.remarks <> '' ORDER BY x.source_id
  ON DUPLICATE KEY UPDATE remarks = VALUES(remarks);
SET SQL_SAFE_UPDATES = 0;
UPDATE inquiry_customer i JOIN tmp_inquiry_remarks t ON t.inquiry_id = i.inquiry_id
   SET i.remarks = t.remarks
 WHERE i.inquiry_id LIKE BINARY 'homes_reserve%' AND i.medium = i.response_medium AND i.medium = 'HOME''S' AND (i.remarks IS NULL OR i.remarks = '');
SET SQL_SAFE_UPDATES = 1;
DROP TEMPORARY TABLE IF EXISTS tmp_inquiry_remarks;


-- HOME'S（inquiry_id が homes で始まる反響）
DROP TEMPORARY TABLE IF EXISTS tmp_inquiry_remarks;
CREATE TEMPORARY TABLE tmp_inquiry_remarks (
  inquiry_id VARCHAR(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL PRIMARY KEY,
  remarks TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL
);
INSERT INTO tmp_inquiry_remarks (inquiry_id, remarks)
  SELECT x.inquiry_id, x.remarks FROM (SELECT s.id AS source_id, CONCAT('homes', TRIM(s.id_homes)) AS inquiry_id, CONCAT_WS(CHAR(10), IF(TRIM(COALESCE(s.date_homes, '')) IN ('', '~'), NULL, CONCAT('問合せ日時：', TRIM(COALESCE(s.date_homes, '')))), IF(TRIM(COALESCE(s.id_homes, '')) IN ('', '~'), NULL, CONCAT('問合せ番号：', TRIM(COALESCE(s.id_homes, '')))), IF(TRIM(COALESCE(s.name_homes, '')) IN ('', '~'), NULL, CONCAT('お名前：', TRIM(COALESCE(s.name_homes, '')))), IF(TRIM(COALESCE(s.kana_homes, '')) IN ('', '~'), NULL, CONCAT('フリガナ：', TRIM(COALESCE(s.kana_homes, '')))), IF(TRIM(COALESCE(s.age_homes, '')) IN ('', '~'), NULL, CONCAT('年齢：', TRIM(COALESCE(s.age_homes, '')))), IF(TRIM(COALESCE(s.zip_homes, '')) IN ('', '~'), NULL, CONCAT('郵便番号：', TRIM(COALESCE(s.zip_homes, '')))), IF(TRIM(COALESCE(s.address_homes, '')) IN ('', '~'), NULL, CONCAT('住所：', TRIM(COALESCE(s.address_homes, '')))), IF(TRIM(COALESCE(s.phone_homes, '')) IN ('', '~'), NULL, CONCAT('電話番号：', TRIM(COALESCE(s.phone_homes, '')))), IF(TRIM(COALESCE(s.mail_homes, '')) IN ('', '~'), NULL, CONCAT('メールアドレス：', TRIM(COALESCE(s.mail_homes, '')))), IF(TRIM(COALESCE(s.period_homes, '')) IN ('', '~'), NULL, CONCAT('建設予定時期：', TRIM(COALESCE(s.period_homes, '')))), IF(TRIM(COALESCE(s.estate_homes, '')) IN ('', '~'), NULL, CONCAT('土地の有無：', TRIM(COALESCE(s.estate_homes, '')))), IF(TRIM(COALESCE(s.status_homes, '')) IN ('', '~'), NULL, CONCAT('検討状況：', TRIM(COALESCE(s.status_homes, '')))), IF(TRIM(COALESCE(s.budget_detail_homes, '')) IN ('', '~'), NULL, CONCAT('建築予算：', TRIM(COALESCE(s.budget_detail_homes, '')))), IF(TRIM(COALESCE(s.income_homes, '')) IN ('', '~'), NULL, CONCAT('世帯年収：', TRIM(COALESCE(s.income_homes, '')))), IF(TRIM(COALESCE(s.place_homes, '')) IN ('', '~'), NULL, CONCAT('建築予定地：', TRIM(COALESCE(s.place_homes, ''))))) AS remarks
     FROM homes_db s
    WHERE TRIM(s.id_homes) NOT LIKE 'reserve\_%') x WHERE x.remarks <> '' ORDER BY x.source_id
  ON DUPLICATE KEY UPDATE remarks = VALUES(remarks);
SET SQL_SAFE_UPDATES = 0;
UPDATE inquiry_customer i JOIN tmp_inquiry_remarks t ON t.inquiry_id = i.inquiry_id
   SET i.remarks = t.remarks
 WHERE i.inquiry_id LIKE BINARY 'homes%' AND i.inquiry_id NOT LIKE BINARY 'homes_reserve%' AND i.medium = i.response_medium AND i.medium = 'HOME''S' AND (i.remarks IS NULL OR i.remarks = '');
SET SQL_SAFE_UPDATES = 1;
DROP TEMPORARY TABLE IF EXISTS tmp_inquiry_remarks;


-- タウンライフ（inquiry_id が townlife で始まる反響）
DROP TEMPORARY TABLE IF EXISTS tmp_inquiry_remarks;
CREATE TEMPORARY TABLE tmp_inquiry_remarks (
  inquiry_id VARCHAR(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL PRIMARY KEY,
  remarks TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL
);
INSERT INTO tmp_inquiry_remarks (inquiry_id, remarks)
  SELECT x.inquiry_id, x.remarks FROM (SELECT s.id AS source_id, CONCAT('townlife', TRIM(s.id_townlife)) AS inquiry_id, CONCAT_WS(CHAR(10), IF(TRIM(COALESCE(s.response_date_townlife, '')) IN ('', '~'), NULL, CONCAT('お問合せ日時：', TRIM(COALESCE(s.response_date_townlife, '')))), IF(TRIM(COALESCE(s.id_townlife, '')) IN ('', '~'), NULL, CONCAT('問い合わせID：', TRIM(COALESCE(s.id_townlife, '')))), IF(TRIM(COALESCE(s.name_townlife, '')) IN ('', '~'), NULL, CONCAT('お名前：', TRIM(COALESCE(s.name_townlife, '')))), IF(TRIM(COALESCE(s.kana_townlife, '')) IN ('', '~'), NULL, CONCAT('ふりがな：', TRIM(COALESCE(s.kana_townlife, '')))), IF(TRIM(COALESCE(s.age_townlife, '')) IN ('', '~'), NULL, CONCAT('年齢：', TRIM(COALESCE(s.age_townlife, '')))), IF(TRIM(COALESCE(s.zip_townlife, '')) IN ('', '~'), NULL, CONCAT('郵便番号：', TRIM(COALESCE(s.zip_townlife, '')))), IF(TRIM(COALESCE(CONCAT(COALESCE(s.pref_townlife, ''), COALESCE(s.city_townlife, ''), COALESCE(s.address_townlife, '')), '')) IN ('', '~'), NULL, CONCAT('住所：', TRIM(COALESCE(CONCAT(COALESCE(s.pref_townlife, ''), COALESCE(s.city_townlife, ''), COALESCE(s.address_townlife, '')), '')))), IF(TRIM(COALESCE(s.phone_townlife, '')) IN ('', '~'), NULL, CONCAT('電話番号：', TRIM(COALESCE(s.phone_townlife, '')))), IF(TRIM(COALESCE(s.mail_townlife, '')) IN ('', '~'), NULL, CONCAT('メールアドレス：', TRIM(COALESCE(s.mail_townlife, '')))), IF(TRIM(COALESCE(s.place_townlife, '')) IN ('', '~'), NULL, CONCAT('建設予定地：', TRIM(COALESCE(s.place_townlife, '')))), IF(TRIM(COALESCE(s.place_detail_townlife, '')) IN ('', '~'), NULL, CONCAT('建設予定地詳細：', TRIM(COALESCE(s.place_detail_townlife, '')))), IF(TRIM(COALESCE(s.floor_townlife, '')) IN ('', '~'), NULL, CONCAT('希望階数：', TRIM(COALESCE(s.floor_townlife, '')))), IF(TRIM(COALESCE(s.adult_townlife, '')) IN ('', '~'), NULL, CONCAT('予定人数（大人）：', TRIM(COALESCE(s.adult_townlife, '')))), IF(TRIM(COALESCE(s.child_townlife, '')) IN ('', '~'), NULL, CONCAT('予定人数（子ども）：', TRIM(COALESCE(s.child_townlife, '')))), IF(TRIM(COALESCE(s.ldk_townlife, '')) IN ('', '~'), NULL, CONCAT('間取り：', TRIM(COALESCE(s.ldk_townlife, '')))), IF(TRIM(COALESCE(s.budget_townlife, '')) IN ('', '~'), NULL, CONCAT('建物予算：', TRIM(COALESCE(s.budget_townlife, '')))), IF(TRIM(COALESCE(s.large_townlife, '')) IN ('', '~'), NULL, CONCAT('土地の大きさ：', TRIM(COALESCE(s.large_townlife, '')))), IF(TRIM(COALESCE(s.budget_estate_townlife, '')) IN ('', '~'), NULL, CONCAT('土地予算：', TRIM(COALESCE(s.budget_estate_townlife, '')))), IF(TRIM(COALESCE(s.demand_estate_townlife, '')) IN ('', '~'), NULL, CONCAT('土地に関するご希望：', TRIM(COALESCE(s.demand_estate_townlife, '')))), IF(TRIM(COALESCE(s.image_townlife, '')) IN ('', '~'), NULL, CONCAT('敷地図・土地図面等の添付：', TRIM(COALESCE(s.image_townlife, '')))), IF(TRIM(COALESCE(s.demand_house_townlife, '')) IN ('', '~'), NULL, CONCAT('家のこだわり：', TRIM(COALESCE(s.demand_house_townlife, '')))), IF(TRIM(COALESCE(s.note_townlife, '')) IN ('', '~'), NULL, CONCAT('その他：', TRIM(COALESCE(s.note_townlife, ''))))) AS remarks
     FROM townlife_db s
    WHERE 1 = 1) x WHERE x.remarks <> '' ORDER BY x.source_id
  ON DUPLICATE KEY UPDATE remarks = VALUES(remarks);
SET SQL_SAFE_UPDATES = 0;
UPDATE inquiry_customer i JOIN tmp_inquiry_remarks t ON t.inquiry_id = i.inquiry_id
   SET i.remarks = t.remarks
 WHERE i.inquiry_id LIKE BINARY 'townlife%' AND i.medium = i.response_medium AND i.medium = 'タウンライフ' AND (i.remarks IS NULL OR i.remarks = '');
SET SQL_SAFE_UPDATES = 1;
DROP TEMPORARY TABLE IF EXISTS tmp_inquiry_remarks;


-- ALLGRIT（inquiry_id が allgrit で始まる反響）
DROP TEMPORARY TABLE IF EXISTS tmp_inquiry_remarks;
CREATE TEMPORARY TABLE tmp_inquiry_remarks (
  inquiry_id VARCHAR(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL PRIMARY KEY,
  remarks TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL
);
INSERT INTO tmp_inquiry_remarks (inquiry_id, remarks)
  SELECT x.inquiry_id, x.remarks FROM (SELECT s.id AS source_id, CONCAT('allgrit', TRIM(s.id_allGrit)) AS inquiry_id, CONCAT_WS(CHAR(10), IF(TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(s.sei_allGrit), ''), NULLIF(TRIM(s.mei_allGrit), '')), '')) IN ('', '~'), NULL, CONCAT('お名前：', TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(s.sei_allGrit), ''), NULLIF(TRIM(s.mei_allGrit), '')), '')))), IF(TRIM(COALESCE(s.kana_allGrit, '')) IN ('', '~'), NULL, CONCAT('フリガナ：', TRIM(COALESCE(s.kana_allGrit, '')))), IF(TRIM(COALESCE(s.date_allGrit, '')) IN ('', '~'), NULL, CONCAT('LINE登録日：', TRIM(COALESCE(s.date_allGrit, '')))), IF(TRIM(COALESCE(s.line_name_allGrit, '')) IN ('', '~'), NULL, CONCAT('LINE表示名：', TRIM(COALESCE(s.line_name_allGrit, '')))), IF(TRIM(COALESCE(s.status_allGrit, '')) IN ('', '~'), NULL, CONCAT('リードステータス：', TRIM(COALESCE(s.status_allGrit, '')))), IF(TRIM(COALESCE(s.customer_no_allGrit, '')) IN ('', '~'), NULL, CONCAT('お客様ID：', TRIM(COALESCE(s.customer_no_allGrit, '')))), IF(TRIM(COALESCE(s.phone_allGrit, '')) IN ('', '~'), NULL, CONCAT('電話番号：', TRIM(COALESCE(s.phone_allGrit, '')))), IF(TRIM(COALESCE(s.mail_allGrit, '')) IN ('', '~'), NULL, CONCAT('メールアドレス：', TRIM(COALESCE(s.mail_allGrit, '')))), IF(TRIM(COALESCE(s.zip_allGrit, '')) IN ('', '~'), NULL, CONCAT('郵便番号：', TRIM(COALESCE(s.zip_allGrit, '')))), IF(TRIM(COALESCE(s.address1_allGrit, '')) IN ('', '~'), NULL, CONCAT('住所：', TRIM(COALESCE(s.address1_allGrit, '')))), IF(TRIM(COALESCE(s.birth_allGrit, '')) IN ('', '~'), NULL, CONCAT('生年月日：', TRIM(COALESCE(s.birth_allGrit, '')))), IF(TRIM(COALESCE(s.age_allGrit, '')) IN ('', '~'), NULL, CONCAT('年齢：', TRIM(COALESCE(s.age_allGrit, '')))), IF(TRIM(COALESCE(s.gender_allGrit, '')) IN ('', '~'), NULL, CONCAT('性別：', TRIM(COALESCE(s.gender_allGrit, '')))), IF(TRIM(COALESCE(s.call_time_allGrit, '')) IN ('', '~'), NULL, CONCAT('電話可能な時間帯：', TRIM(COALESCE(s.call_time_allGrit, '')))), IF(TRIM(COALESCE(s.budget_allGrit, '')) IN ('', '~'), NULL, CONCAT('予算：', TRIM(COALESCE(s.budget_allGrit, '')))), IF(TRIM(COALESCE(s.place_allGrit, '')) IN ('', '~'), NULL, CONCAT('建築予定地：', TRIM(COALESCE(s.place_allGrit, '')))), IF(TRIM(COALESCE(s.build_area1_allGrit, '')) IN ('', '~'), NULL, CONCAT('建築希望エリア（第1）：', TRIM(COALESCE(s.build_area1_allGrit, '')))), IF(TRIM(COALESCE(s.build_area2_allGrit, '')) IN ('', '~'), NULL, CONCAT('建築希望エリア（第2）：', TRIM(COALESCE(s.build_area2_allGrit, '')))), IF(TRIM(COALESCE(CONCAT(COALESCE(s.pref_allGrit, ''), CONCAT_WS('・', NULLIF(TRIM(s.city_allGrit), ''), NULLIF(TRIM(s.city_allGrit2), ''), NULLIF(TRIM(s.city_allGrit3), ''))), '')) IN ('', '~'), NULL, CONCAT('希望エリア：', TRIM(COALESCE(CONCAT(COALESCE(s.pref_allGrit, ''), CONCAT_WS('・', NULLIF(TRIM(s.city_allGrit), ''), NULLIF(TRIM(s.city_allGrit2), ''), NULLIF(TRIM(s.city_allGrit3), ''))), '')))), IF(TRIM(COALESCE(s.land_status_allGrit, '')) IN ('', '~'), NULL, CONCAT('土地探しの状況：', TRIM(COALESCE(s.land_status_allGrit, '')))), IF(TRIM(COALESCE(s.motivation_allGrit, '')) IN ('', '~'), NULL, CONCAT('動機：', TRIM(COALESCE(s.motivation_allGrit, '')))), IF(TRIM(COALESCE(s.visit_place_allGrit, '')) IN ('', '~'), NULL, CONCAT('来場希望場所：', TRIM(COALESCE(s.visit_place_allGrit, '')))), IF(TRIM(COALESCE(s.document_allGrit, '')) IN ('', '~'), NULL, CONCAT('資料請求状況：', TRIM(COALESCE(s.document_allGrit, '')))), IF(TRIM(COALESCE(s.other_allGrit, '')) IN ('', '~'), NULL, CONCAT('その他の条件：', TRIM(COALESCE(s.other_allGrit, '')))), IF(TRIM(COALESCE(s.friend_route_allGrit, '')) IN ('', '~'), NULL, CONCAT('お友達登録経路：', TRIM(COALESCE(s.friend_route_allGrit, '')))), IF(TRIM(COALESCE(s.campaign_allGrit, '')) IN ('', '~'), NULL, CONCAT('流入元キャンペーン：', TRIM(COALESCE(s.campaign_allGrit, '')))), IF(TRIM(COALESCE(s.source_site_allGrit, '')) IN ('', '~'), NULL, CONCAT('流入元サイト：', TRIM(COALESCE(s.source_site_allGrit, '')))), IF(TRIM(COALESCE(s.source_medium_allGrit, '')) IN ('', '~'), NULL, CONCAT('流入元媒体：', TRIM(COALESCE(s.source_medium_allGrit, '')))), IF(TRIM(COALESCE(s.tag_allGrit, '')) IN ('', '~'), NULL, CONCAT('タグ：', TRIM(COALESCE(s.tag_allGrit, '')))), IF(TRIM(COALESCE(s.staff_allGrit, '')) IN ('', '~'), NULL, CONCAT('担当者：', TRIM(COALESCE(s.staff_allGrit, ''))))) AS remarks
     FROM allGrit_db s
    WHERE 1 = 1) x WHERE x.remarks <> '' ORDER BY x.source_id
  ON DUPLICATE KEY UPDATE remarks = VALUES(remarks);
SET SQL_SAFE_UPDATES = 0;
UPDATE inquiry_customer i JOIN tmp_inquiry_remarks t ON t.inquiry_id = i.inquiry_id
   SET i.remarks = t.remarks
 WHERE i.inquiry_id LIKE BINARY 'allgrit%' AND i.medium = i.response_medium AND i.medium = 'ALLGRIT' AND (i.remarks IS NULL OR i.remarks = '');
SET SQL_SAFE_UPDATES = 1;
DROP TEMPORARY TABLE IF EXISTS tmp_inquiry_remarks;


-- 持ち家計画（inquiry_id が mochiie で始まる反響）
DROP TEMPORARY TABLE IF EXISTS tmp_inquiry_remarks;
CREATE TEMPORARY TABLE tmp_inquiry_remarks (
  inquiry_id VARCHAR(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL PRIMARY KEY,
  remarks TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL
);
INSERT INTO tmp_inquiry_remarks (inquiry_id, remarks)
  SELECT x.inquiry_id, x.remarks FROM (SELECT s.id AS source_id, CONCAT('mochiie', TRIM(s.id_mochiie)) AS inquiry_id, CONCAT_WS(CHAR(10), IF(TRIM(COALESCE(s.date_mochiie, '')) IN ('', '~'), NULL, CONCAT('反響日：', TRIM(COALESCE(s.date_mochiie, '')))), IF(TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(s.sei_mochiie), ''), NULLIF(TRIM(s.mei_mochiie), '')), '')) IN ('', '~'), NULL, CONCAT('お名前：', TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(s.sei_mochiie), ''), NULLIF(TRIM(s.mei_mochiie), '')), '')))), IF(TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(s.sei_kana_mochiie), ''), NULLIF(TRIM(s.mei_kana_mochiie), '')), '')) IN ('', '~'), NULL, CONCAT('フリガナ：', TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(s.sei_kana_mochiie), ''), NULLIF(TRIM(s.mei_kana_mochiie), '')), '')))), IF(TRIM(COALESCE(s.gender_mochiie, '')) IN ('', '~'), NULL, CONCAT('性別：', TRIM(COALESCE(s.gender_mochiie, '')))), IF(TRIM(COALESCE(s.birth_mochiie, '')) IN ('', '~'), NULL, CONCAT('生年月日：', TRIM(COALESCE(s.birth_mochiie, '')))), IF(TRIM(COALESCE(s.age_mochiie, '')) IN ('', '~'), NULL, CONCAT('年齢：', TRIM(COALESCE(s.age_mochiie, '')))), IF(TRIM(COALESCE(s.address_mochiie, '')) IN ('', '~'), NULL, CONCAT('住所：', TRIM(COALESCE(s.address_mochiie, '')))), IF(TRIM(COALESCE(s.phone_mochiie, '')) IN ('', '~'), NULL, CONCAT('電話番号：', TRIM(COALESCE(s.phone_mochiie, '')))), IF(TRIM(COALESCE(s.mail_mochiie, '')) IN ('', '~'), NULL, CONCAT('メールアドレス：', TRIM(COALESCE(s.mail_mochiie, '')))), IF(TRIM(COALESCE(s.job_mochiie, '')) IN ('', '~'), NULL, CONCAT('職業：', TRIM(COALESCE(s.job_mochiie, '')))), IF(TRIM(COALESCE(s.estate_mochiie, '')) IN ('', '~'), NULL, CONCAT('土地：', TRIM(COALESCE(s.estate_mochiie, '')))), IF(TRIM(COALESCE(CONCAT(COALESCE(s.area_pref_mochiie, ''), COALESCE(s.area_city_mochiie, '')), '')) IN ('', '~'), NULL, CONCAT('建築予定地：', TRIM(COALESCE(CONCAT(COALESCE(s.area_pref_mochiie, ''), COALESCE(s.area_city_mochiie, '')), '')))), IF(TRIM(COALESCE(s.family_mochiie, '')) IN ('', '~'), NULL, CONCAT('家族構成：', TRIM(COALESCE(s.family_mochiie, '')))), IF(TRIM(COALESCE(s.structure_mochiie, '')) IN ('', '~'), NULL, CONCAT('構造・工法：', TRIM(COALESCE(s.structure_mochiie, '')))), IF(TRIM(COALESCE(s.member_mochiie, '')) IN ('', '~'), NULL, CONCAT('入居予定人数：', TRIM(COALESCE(s.member_mochiie, '')))), IF(TRIM(COALESCE(s.plan_mochiie, '')) IN ('', '~'), NULL, CONCAT('間取り：', TRIM(COALESCE(s.plan_mochiie, '')))), IF(TRIM(COALESCE(s.large_mochiie, '')) IN ('', '~'), NULL, CONCAT('広さ：', TRIM(COALESCE(s.large_mochiie, '')))), IF(TRIM(COALESCE(s.budget_mochiie, '')) IN ('', '~'), NULL, CONCAT('予算：', TRIM(COALESCE(s.budget_mochiie, '')))), IF(TRIM(COALESCE(s.demand_mochiie, '')) IN ('', '~'), NULL, CONCAT('ご要望：', TRIM(COALESCE(s.demand_mochiie, '')))), IF(TRIM(COALESCE(s.search_mochiie, '')) IN ('', '~'), NULL, CONCAT('検索条件：', TRIM(COALESCE(s.search_mochiie, '')))), IF(TRIM(COALESCE(s.reserve_mochiie, '')) IN ('', '~'), NULL, CONCAT('来場予約：', TRIM(COALESCE(s.reserve_mochiie, '')))), IF(TRIM(COALESCE(s.note_mochiie, '')) IN ('', '~'), NULL, CONCAT('備考：', TRIM(COALESCE(s.note_mochiie, ''))))) AS remarks
     FROM mochiie_db s
    WHERE 1 = 1) x WHERE x.remarks <> '' ORDER BY x.source_id
  ON DUPLICATE KEY UPDATE remarks = VALUES(remarks);
SET SQL_SAFE_UPDATES = 0;
UPDATE inquiry_customer i JOIN tmp_inquiry_remarks t ON t.inquiry_id = i.inquiry_id
   SET i.remarks = t.remarks
 WHERE i.inquiry_id LIKE BINARY 'mochiie%' AND i.medium = i.response_medium AND i.medium = '持ち家計画' AND (i.remarks IS NULL OR i.remarks = '');
SET SQL_SAFE_UPDATES = 1;
DROP TEMPORARY TABLE IF EXISTS tmp_inquiry_remarks;

-- 2. ホームページのフォーム（form・homepage で始まる反響）
SET SQL_SAFE_UPDATES = 0;
UPDATE inquiry_customer i
   SET i.remarks = CONCAT_WS(CHAR(10), IF(TRIM(COALESCE(i.hp_campaign, '')) IN ('', '~'), NULL, CONCAT('キャンペーン名：', TRIM(COALESCE(i.hp_campaign, '')))), IF(TRIM(COALESCE(i.shop, '')) IN ('', '~'), NULL, CONCAT('来場希望場所：', TRIM(COALESCE(i.shop, '')))), IF(TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(i.first_name), ''), NULLIF(TRIM(i.last_name), '')), '')) IN ('', '~'), NULL, CONCAT('お名前：', TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(i.first_name), ''), NULLIF(TRIM(i.last_name), '')), '')))), IF(TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(i.first_name_kana), ''), NULLIF(TRIM(i.last_name_kana), '')), '')) IN ('', '~'), NULL, CONCAT('お名前（カナ）：', TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(i.first_name_kana), ''), NULLIF(TRIM(i.last_name_kana), '')), '')))), IF(TRIM(COALESCE(i.reserved_date, '')) IN ('', '~'), NULL, CONCAT('来場希望日：', TRIM(COALESCE(i.reserved_date, '')))), IF(TRIM(COALESCE(i.reserved_time, '')) IN ('', '~'), NULL, CONCAT('来場希望時間：', TRIM(COALESCE(i.reserved_time, '')))), IF(TRIM(COALESCE(i.mobile, '')) IN ('', '~'), NULL, CONCAT('携帯番号：', TRIM(COALESCE(i.mobile, '')))), IF(TRIM(COALESCE(i.mail, '')) IN ('', '~'), NULL, CONCAT('メールアドレス：', TRIM(COALESCE(i.mail, '')))), IF(TRIM(COALESCE(i.line_id, '')) IN ('', '~'), NULL, CONCAT('LINE ID：', TRIM(COALESCE(i.line_id, '')))), IF(TRIM(COALESCE(i.zip, '')) IN ('', '~'), NULL, CONCAT('郵便番号：', TRIM(COALESCE(i.zip, '')))), IF(TRIM(COALESCE(CONCAT(COALESCE(i.pref, ''), COALESCE(i.city, ''), COALESCE(i.town, ''), COALESCE(i.street, '')), '')) IN ('', '~'), NULL, CONCAT('住所：', TRIM(COALESCE(CONCAT(COALESCE(i.pref, ''), COALESCE(i.city, ''), COALESCE(i.town, ''), COALESCE(i.street, '')), '')))), IF(TRIM(COALESCE(i.response_medium, '')) IN ('', '~'), NULL, CONCAT('お問い合わせのきっかけ：', TRIM(COALESCE(i.response_medium, '')))), IF(TRIM(COALESCE(i.remarks, '')) IN ('', '~'), NULL, CONCAT('その他ご質問・ご要望：', TRIM(COALESCE(i.remarks, '')))))
 WHERE (i.inquiry_id LIKE BINARY 'form%' OR i.inquiry_id LIKE BINARY 'homepage%')
   AND i.medium = 'ホームページ反響'
   AND (i.remarks IS NULL OR i.remarks NOT LIKE '%お名前：%');
SET SQL_SAFE_UPDATES = 1;

-- 3. 残りの remarks が空の行（⚠️ ALLGRIT は外す）
SET SQL_SAFE_UPDATES = 0;
UPDATE inquiry_customer i
   SET i.remarks = CONCAT_WS(CHAR(10), IF(TRIM(COALESCE(i.inquiry_date, '')) IN ('', '~'), NULL, CONCAT('反響日：', TRIM(COALESCE(i.inquiry_date, '')))), IF(TRIM(COALESCE(i.response_medium, '')) IN ('', '~'), NULL, CONCAT('反響媒体：', TRIM(COALESCE(i.response_medium, '')))), IF(TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(i.first_name), ''), NULLIF(TRIM(i.last_name), '')), '')) IN ('', '~'), NULL, CONCAT('お名前：', TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(i.first_name), ''), NULLIF(TRIM(i.last_name), '')), '')))), IF(TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(i.first_name_kana), ''), NULLIF(TRIM(i.last_name_kana), '')), '')) IN ('', '~'), NULL, CONCAT('フリガナ：', TRIM(COALESCE(CONCAT_WS(' ', NULLIF(TRIM(i.first_name_kana), ''), NULLIF(TRIM(i.last_name_kana), '')), '')))), IF(TRIM(COALESCE(CONCAT_WS(' / ', NULLIF(TRIM(i.mobile), ''), NULLIF(TRIM(i.landline), '')), '')) IN ('', '~'), NULL, CONCAT('電話番号：', TRIM(COALESCE(CONCAT_WS(' / ', NULLIF(TRIM(i.mobile), ''), NULLIF(TRIM(i.landline), '')), '')))), IF(TRIM(COALESCE(i.mail, '')) IN ('', '~'), NULL, CONCAT('メールアドレス：', TRIM(COALESCE(i.mail, '')))), IF(TRIM(COALESCE(i.line_id, '')) IN ('', '~'), NULL, CONCAT('LINE ID：', TRIM(COALESCE(i.line_id, '')))), IF(TRIM(COALESCE(i.zip, '')) IN ('', '~'), NULL, CONCAT('郵便番号：', TRIM(COALESCE(i.zip, '')))), IF(TRIM(COALESCE(CONCAT(COALESCE(i.pref, ''), COALESCE(i.city, ''), COALESCE(i.town, ''), COALESCE(i.street, ''), COALESCE(i.building, '')), '')) IN ('', '~'), NULL, CONCAT('住所：', TRIM(COALESCE(CONCAT(COALESCE(i.pref, ''), COALESCE(i.city, ''), COALESCE(i.town, ''), COALESCE(i.street, ''), COALESCE(i.building, '')), '')))), IF(TRIM(COALESCE(i.area, '')) IN ('', '~'), NULL, CONCAT('建築予定地：', TRIM(COALESCE(i.area, '')))), IF(TRIM(COALESCE(i.reserved_date, '')) IN ('', '~'), NULL, CONCAT('来場予約日：', TRIM(COALESCE(i.reserved_date, '')))), IF(TRIM(COALESCE(i.reserved_time, '')) IN ('', '~'), NULL, CONCAT('来場予約時間：', TRIM(COALESCE(i.reserved_time, '')))))
 WHERE (i.remarks IS NULL OR i.remarks = '')
   AND i.inquiry_id NOT LIKE BINARY 'allgrit%';
SET SQL_SAFE_UPDATES = 1;

-- 確認：媒体ごとの remarks の入り具合
SELECT medium, COUNT(*) AS n, SUM(remarks IS NOT NULL AND remarks <> '') AS filled
  FROM inquiry_customer GROUP BY medium ORDER BY n DESC LIMIT 20;
