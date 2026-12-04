-- =====================================================================
-- v2.2.346 学校区の入力（顧客の編集）・顧客DB（注文）の学校区の検索 ＋ master_data の学校区6列のコメント ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- ⚠️ 流す前に確かめる（列の型・照合順序が text・utf8mb3_general_ci で、表の既定も utf8mb3 であること）:
--      SHOW FULL COLUMNS FROM master_data WHERE Field LIKE 'desired_%school%';
--    違っていたら流さずに止める（MODIFY COLUMN は型を書き換えるため）。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.346', '2026-12-04', '顧客の編集（注文）に「学校区を入力」を追加し、希望の小学校区・中学校区を3つずつ入れられるようにしました。顧客DB（注文）で学校区を検索できるようにしました。');

-- (master_data の学校区6列のコメント。⚠️ 型・NULL・既定値は今のまま：text・NULL 可・既定 NULL)
ALTER TABLE master_data
  MODIFY COLUMN desired_elementary_school1 text DEFAULT NULL COMMENT '希望の小学校区（第1希望）。顧客の編集の「学校区を入力」で入れる（v2.2.346〜）',
  MODIFY COLUMN desired_elementary_school2 text DEFAULT NULL COMMENT '希望の小学校区（第2希望）',
  MODIFY COLUMN desired_elementary_school3 text DEFAULT NULL COMMENT '希望の小学校区（第3希望）',
  MODIFY COLUMN desired_junior_high_school1 text DEFAULT NULL COMMENT '希望の中学校区（第1希望）。顧客の編集の「学校区を入力」で入れる（v2.2.346〜）',
  MODIFY COLUMN desired_junior_high_school2 text DEFAULT NULL COMMENT '希望の中学校区（第2希望）',
  MODIFY COLUMN desired_junior_high_school3 text DEFAULT NULL COMMENT '希望の中学校区（第3希望）';

-- (テーブル定義書：master_data の学校区6列)
-- ---------------------------------------------------------------
-- テーブル定義書（1 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.346）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- master_data：注文住宅の顧客
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('master_data', '注文住宅の顧客', 'order', '注文住宅事業の顧客台帳。1行＝1顧客（id は ULID 形式の文字列で、建売 master_data_kaeru・中古 master_data_resale と重複しない）。
もとは PGクラウド（顧客管理）から取り込んだ表で、列名はその書き出しの名前のまま。customized_input_01J…・step_migration_item_01J… の意味は DB のコメントか、コードの別名（analysis/columns.ts・interviewKpi.ts）で見る。
書くのは顧客の編集（InformationEdit.tsx → ② information の customer_info、① information_order_update.php）、商談ステップの保存（interviewLog・interviewKpi.ts が工程の日付を入れる）、反響の取り込み（sync → inquiry_update:new_customer）、面談前アンケート（survey/public.ts）、資金計画書など。読むのは顧客DB（DatabaseOrder.tsx）・店舗別／顧客推移・ランク・会社実績・分析 API など多数。
⚠️ 全列が text で、日付は「YYYY/MM/DD」と「YYYY-MM-DD」が混在する（集計は analysis/columns.ts の asDate で正規化する）。
⚠️ step_migration_item_* は DB のコメントと運用が食い違う。第二面談は 01JSENACS…（コメントは「※次回アポ」）。注文では 01JV6AVXQ…・01JP74NG…・01JV6AVXR4… を使わない（記憶メモ master-data-step-columns-to-avoid.md）。
⚠️ 同じ列名でも建売・中古の表では意味が違う（例 01J82Z5F1RR18… は注文＝契約日、建売＝申込日）。
⚠️ 変更の履歴は master_data_log に積む。', '改修', '2.2.346', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'master_data' AND column_name NOT IN ('no', 'id', 'date', 'customer_contacts_name', 'in_charge_store', 'in_charge_user', 'reaction_date', 'first_interviewed_date', 'full_address', 'sales_promotion_name', 'awareness_media', 'status', 'category', 'has_owned_land', 'customer_contacts_name_kana', 'customer_tags', 'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM', 'customized_input_01J95TC6KEES87F0YXH29AJP7K', 'customized_input_01JRCT12N9X24PCQ5QZPAYKB93', 'customized_input_01JRF9CZSW65A151WR30NA4PB3', 'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN', 'customized_input_01JSE7H4MQES619NBWX6PQDFRH', 'customized_input_01JSE7RNV3VK78YC2GYAG0554D', 'customer_contacts_phone_number', 'customer_contacts_mobile_phone_number', 'customer_contacts_email', 'line_id', 'url_params', 'landing_params', 'customer_contacts_gender', 'customer_contacts_birth_date', 'current_age', 'current_age_date', 'customer_contacts_employment_type', 'customer_contacts_employer_name', 'customer_contacts_employer_address', 'customer_contacts_years_of_service', 'customer_contacts_annual_income', 'customer_contacts_count', 'elementary_school_id', 'junior_high_school_id', 'postal_code', 'extra_address_info', 'current_contract_type', 'current_utility_costs', 'current_rent', 'budget', 'land_budget', 'desired_purchase_date', 'repayment_years', 'bonus_repayment_amount', 'current_loan_status', 'remarks', 'brand', 'first_interviewed_user', 'last_action_step_migration_item_name', 'last_action_step_migration_item_date', 'upcoming_date', 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99', 'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z', 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7', 'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN', 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0', 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR', 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG', 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW', 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA', 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG', 'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22', 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV', 'introduction_person_name', 'introduction_person_category', 'introduction_date', 'created_by_name', 'updated_by_name', 'created_at', 'updated_at', 'customer_contacts_preferred_method_of_contact', 'customer_contacts_preferred_contact_time', 'customer_contacts_holiday_list', 'customer_contacts_commute', 'customer_contacts_homecoming_time', 'customer_contacts_parents_place_info', 'email_subscription_status', 'monthly_repayment_amount', 'self_budget', 'budget_reason', 'desired_purchase_date_reason', 'current_loan_balance', 'current_monthly_repayment_amount', 'house_hunting_motivation', 'discovered_reason_name', 'inquiry_reason', 'desired_property_category2', 'desired_elementary_school1', 'desired_elementary_school2', 'desired_elementary_school3', 'desired_junior_high_school1', 'desired_junior_high_school2', 'desired_junior_high_school3', 'desired_land_area', 'desired_occupancy_area', 'desired_area1_postal_code', 'desired_area1_address', 'desired_area2_postal_code', 'desired_area2_address', 'desired_area3_postal_code', 'desired_area3_address', 'desired_nearby_station1_line_name', 'desired_nearby_station1_name', 'desired_nearby_station1_distance', 'desired_nearby_station2_line_name', 'desired_nearby_station2_name', 'desired_nearby_station2_distance', 'desired_nearby_station3_line_name', 'desired_nearby_station3_name', 'desired_nearby_station3_distance', 'desired_area_reason', 'desired_floor', 'desired_layout_rooms_number', 'desired_layout_rooms_arrangement', 'desired_parking_number', 'desired_age_of_construction_max', 'desired_has_solar_power', 'planned_construction_site', 'contracted_property_id', 'contract_land_application_date', 'contract_building_application_date', 'contract_planned_date', 'contract_land_agreement_date', 'contract_building_agreement_date', 'contract_application_fee_planned_date', 'contract_payment_planned_date', 'contraction_contract_price', 'contraction_estimate_number', 'contraction_funding_plan_number', 'contraction_purchase_order_issued_date', 'additional_contraction_contract_price', 'additional_contraction_estimate_number', 'additional_contraction_funding_plan_number', 'additional_contraction_purchase_order_issued_date', 'handover_contract_price', 'handover_estimate_number', 'handover_funding_plan_number', 'handover_purchase_order_issued_date', 'customer_mortgage_examinations_status', 'customer_mortgage_examinations_application_date', 'customer_mortgage_examinations_proposal_date', 'customer_mortgage_examinations_bank_name', 'customer_mortgage_examinations_desired_loan_amount', 'memo_developer_application_company', 'memo_lawyer', 'memo_fire_insurance', 'memo_site_survey', 'memo_ground_survey', 'memo_other_related_person', 'competitor_lost_contract_date', 'competitors_text', 'competitor_name', 'competitor', 'competitor_lost_contract_reason', 'customer_desired_floor', 'customer_desired_period', 'customer_desired_estate', 'customer_desired_order', 'call_status', 'khg_id', 'desired_pref', 'show_dashboard', 'rank_period', 'step_migration_item_catalog', 'hp_campaign', 'reserved_interview', 'cancel_status', 'k_snap', 'rank_steps', 'lat_lng', 'ice_world', 'call_log', 'customer_contacts_name_2', 'customer_contacts_name_kana_2', 'planned_construction_site_2', 'planned_construction_site_3', 'sales_promotion_name_2', 'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y', 'hotlead_id', 'competitor_win_reason', 'competitor_price_gap', 'competitor_sales_person', 'competitor_countermeasure', 'competitor_campaign', 'memo_marketing', 'next_action_date', 'delete_dashboard', 'portal_flag', 'portal_site');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('master_data', 'no', '連番（自動採番）', '改修', '2.2.346', NOW()),
  ('master_data', 'id', '顧客ID（ULID）。interview_sheet・call_sheet・family_info・funding_plan などの id と同じ値', '改修', '2.2.346', NOW()),
  ('master_data', 'date', '（推定）PGクラウドでの登録日時。取り込み以前の行だけ入っている', '推論', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_name', '氏名①（顧客DB では customer）', '改修', '2.2.346', NOW()),
  ('master_data', 'in_charge_store', '担当店舗（shop_list.shop と同じ表記。例 KH鹿児島店）', '改修', '2.2.346', NOW()),
  ('master_data', 'in_charge_user', '担当営業（staff_list.name）', '改修', '2.2.346', NOW()),
  ('master_data', 'reaction_date', '（推定）PGクラウドの反響日。⚠️ 集計の反響日は step_migration_item_01J82Z5F13B6… を使う', '推論', '2.2.346', NOW()),
  ('master_data', 'first_interviewed_date', '初回面談日として PGクラウドから来た列。⚠️ ① の information_order_update.php は保存のたびに今日の日付を入れている。集計には使わない', '改修', '2.2.346', NOW()),
  ('master_data', 'full_address', '住所①', '改修', '2.2.346', NOW()),
  ('master_data', 'sales_promotion_name', '反響媒体（medium_list の medium。例 SUUMO・HOME''S）', '改修', '2.2.346', NOW()),
  ('master_data', 'awareness_media', '認知媒体（当社を知ったきっかけ。カンマ区切りの複数選択。v2.2.325）。反響一覧の取込で入る（ポータルはポータル名、HP 反響は反響の awareness_media）。顧客情報の「認知媒体」で直す', '改修', '2.2.346', NOW()),
  ('master_data', 'status', '顧客の状態（見込み / 会社管理 / 失注 / 重複 / 契約済み / 解約 など）', '改修', '2.2.346', NOW()),
  ('master_data', 'category', '事業区分。「注文」と「order」の2通りが入っている（どちらも注文）', '改修', '2.2.346', NOW()),
  ('master_data', 'has_owned_land', '土地の有無（有 / 無）', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_name_kana', 'ふりがな①。⚠️ 2026-09-25 からカタカナにそろえた（Nexus 移行のため。退避は master_data_kana_backup_20260925）', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_tags', '（推定）PGクラウドのタグ（ブランド・有効などの文字列）。取り込み以後は使っていない', '推論', '2.2.346', NOW()),
  ('master_data', 'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM', 'ランク（Sランク〜Eランク）。顧客DB・ランク・会社実績の rank', '改修', '2.2.346', NOW()),
  ('master_data', 'customized_input_01J95TC6KEES87F0YXH29AJP7K', '面談前アンケート（面談時アンケートのメモ）', '改修', '2.2.346', NOW()),
  ('master_data', 'customized_input_01JRCT12N9X24PCQ5QZPAYKB93', '集客イベント（分析・架電一覧の event）', '改修', '2.2.346', NOW()),
  ('master_data', 'customized_input_01JRF9CZSW65A151WR30NA4PB3', '他決理由（競合負け・失注の理由）', '改修', '2.2.346', NOW()),
  ('master_data', 'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN', '重視項目', '改修', '2.2.346', NOW()),
  ('master_data', 'customized_input_01JSE7H4MQES619NBWX6PQDFRH', '他決理由メモ欄（reason_detail）', '改修', '2.2.346', NOW()),
  ('master_data', 'customized_input_01JSE7RNV3VK78YC2GYAG0554D', '契約スケジュール（月内 / 1か月後 / 3か月後 / 1年以上後 など。databaseList.ts）', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_phone_number', '電話番号②（固定電話など）', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_mobile_phone_number', '電話番号①（携帯。顧客DB の phone_number）', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_email', 'メールアドレス①', '改修', '2.2.346', NOW()),
  ('master_data', 'line_id', 'LINE ID', '改修', '2.2.346', NOW()),
  ('master_data', 'url_params', 'フォームを送信したページのURLパラメータ（?以降）', '改修', '2.2.346', NOW()),
  ('master_data', 'landing_params', '最後に見たパラメータ付きページのURLパラメータ（?以降）。広告運用 API の customers に出す', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_gender', '性別（PGクラウド由来）', '推論', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_birth_date', '生年月日', '改修', '2.2.346', NOW()),
  ('master_data', 'current_age', '現在の年齢（歳）。current_age_date の時点の値（v2.2.331）。顧客情報で保存すると生年月日から計算して入れる。生年月日が無い顧客は、反響の年齢（フォーム・HOME''S・pgcloud・通知メール。反響したときの年齢）が入る。画面は「{現在}歳(反響時{反響時}歳)」と出す（informationUtils.ts の ageLabel）', '改修', '2.2.346', NOW()),
  ('master_data', 'current_age_date', 'current_age がその年齢だった日（v2.2.331）。生年月日から入れたときは保存した日、反響の年齢のときは反響した日。画面はこの日からの経過年数を足して今の年齢を出す', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_employment_type', '雇用形態', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_employer_name', '勤務先名', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_employer_address', '勤務先住所', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_years_of_service', '勤続年数', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_annual_income', '年収（万円）。⚠️ v2.2.334 から幅のある回答（例「500万円～700万円未満」）も文字のまま入る（顧客の編集画面・反響の取込・事前アンケート）。数字だけの入力は万円の数字で保存する（moneyUtils.ts）。数として読むときは幅のある値を中央値にする（② teamSummary/manYen.ts）', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_count', '（推定）PGクラウドの家族人数（「0人」「1人」…）。家族は family_info を使う', '推論', '2.2.346', NOW()),
  ('master_data', 'elementary_school_id', '（推定）PGクラウドの小学校区ID', '推論', '2.2.346', NOW()),
  ('master_data', 'junior_high_school_id', '（推定）PGクラウドの中学校区ID', '推論', '2.2.346', NOW()),
  ('master_data', 'postal_code', '郵便番号', '改修', '2.2.346', NOW()),
  ('master_data', 'extra_address_info', 'メールアドレス②（列名は住所の補足だが、メール②として使っている）', '改修', '2.2.346', NOW()),
  ('master_data', 'current_contract_type', '現居契約形態（賃貸(アパート) / 持家(戸建) など）', '改修', '2.2.346', NOW()),
  ('master_data', 'current_utility_costs', '現居光熱費（資金計画書の電気代の初期値）', '改修', '2.2.346', NOW()),
  ('master_data', 'current_rent', '現居家賃', '改修', '2.2.346', NOW()),
  ('master_data', 'budget', '予算総額（万円）。⚠️ v2.2.334 から幅のある回答（例「2500～3000万円」）も文字のまま入る（顧客の編集画面・反響の取込・事前アンケート）。数字だけの入力は万円の数字で保存する（moneyUtils.ts）。「0万円」は初期値（未入力）。数として読むときは幅のある値を中央値にする（② teamSummary/manYen.ts）', '改修', '2.2.346', NOW()),
  ('master_data', 'land_budget', '土地予算', '改修', '2.2.346', NOW()),
  ('master_data', 'desired_purchase_date', '購入希望時期（PGクラウド由来）', '推論', '2.2.346', NOW()),
  ('master_data', 'repayment_years', '返済年数', '改修', '2.2.346', NOW()),
  ('master_data', 'bonus_repayment_amount', 'ボーナス返済額（PGクラウド由来）', '推論', '2.2.346', NOW()),
  ('master_data', 'current_loan_status', '現在の借入状況（PGクラウド由来）', '推論', '2.2.346', NOW()),
  ('master_data', 'remarks', '備考', '改修', '2.2.346', NOW()),
  ('master_data', 'brand', 'ブランド（国分ハウジング / デイジャストハウス / PG HOUSE / なごみ工務店 など）', '改修', '2.2.346', NOW()),
  ('master_data', 'first_interviewed_user', '旧担当（担当を変えたときの前の担当営業）', '改修', '2.2.346', NOW()),
  ('master_data', 'last_action_step_migration_item_name', '担当変更理由（DB コメント）。⚠️ PGクラウドから来た行は最終アクション名（反響(名簿取得)・初回面談 など）が入っている', '改修', '2.2.346', NOW()),
  ('master_data', 'last_action_step_migration_item_date', 'PGクラウドの最終アクション日', '推論', '2.2.346', NOW()),
  ('master_data', 'upcoming_date', '（推定）PGクラウドの次回予定日', '推論', '2.2.346', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99', '反響取得日（集計の反響日・顧客DB の register）', '改修', '2.2.346', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z', '通電日', '改修', '2.2.346', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7', '初回面談日（来場日。顧客DB の interview）', '改修', '2.2.346', NOW()),
  ('master_data', 'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN', 'LINEグループ作成日', '改修', '2.2.346', NOW()),
  ('master_data', 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0', 'DB コメントは「第二面談」。⚠️ 注文では使わない（第二面談は 01JSENACS…）。① core/kpi.php の KPI_MD_NEXT_IV だけがこれを見ている', '改修', '2.2.346', NOW()),
  ('master_data', 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR', '事前審査日', '改修', '2.2.346', NOW()),
  ('master_data', 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG', '物件案内日。⚠️ 注文では使わない（入力ほぼ無し）', '改修', '2.2.346', NOW()),
  ('master_data', 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW', '2回目以降面談（PGクラウドの項目）。⚠️ 注文では使わない', '改修', '2.2.346', NOW()),
  ('master_data', 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA', '第二面談日（商談ステップの「2回目以降面談」）。⚠️ DB コメントは「※次回アポ」だが運用は第二面談', '改修', '2.2.346', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG', '契約日', '改修', '2.2.346', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22', '0次接客日', '改修', '2.2.346', NOW()),
  ('master_data', 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV', '（推定）PGクラウドの工程の日付。注文ではほぼ空で使っていない（建売では現金確認、中古では2回目以降物件案内／査定アポ）', '推論', '2.2.346', NOW()),
  ('master_data', 'introduction_person_name', '紹介者の名前', '推論', '2.2.346', NOW()),
  ('master_data', 'introduction_person_category', '紹介者の区分（オーナー様 / SUUMOカウンター / 社員 / 協力業者 など）', '改修', '2.2.346', NOW()),
  ('master_data', 'introduction_date', '紹介日', '推論', '2.2.346', NOW()),
  ('master_data', 'created_by_name', 'PGクラウドでの作成者', '推論', '2.2.346', NOW()),
  ('master_data', 'updated_by_name', 'PGクラウドでの最終更新者', '推論', '2.2.346', NOW()),
  ('master_data', 'created_at', 'PGクラウドでの作成日時', '推論', '2.2.346', NOW()),
  ('master_data', 'updated_at', 'PGクラウドでの最終更新日時。⚠️ Dashboard で直しても変わらない', '推論', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_preferred_method_of_contact', '希望の連絡方法', '推論', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_preferred_contact_time', '希望の連絡時間帯', '推論', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_holiday_list', '休日', '推論', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_commute', '通勤手段・時間', '推論', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_homecoming_time', '帰宅時間', '推論', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_parents_place_info', '実家の場所', '推論', '2.2.346', NOW()),
  ('master_data', 'email_subscription_status', 'メール配信の状態（購読中 / 購読停止 / 契約後購読）。PGクラウド由来', '推論', '2.2.346', NOW()),
  ('master_data', 'monthly_repayment_amount', '月々支払予算', '改修', '2.2.346', NOW()),
  ('master_data', 'self_budget', '自己資金', '改修', '2.2.346', NOW()),
  ('master_data', 'budget_reason', '予算の根拠', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_purchase_date_reason', '購入希望時期の理由', '推論', '2.2.346', NOW()),
  ('master_data', 'current_loan_balance', '負債総額（現在の借入残高）', '改修', '2.2.346', NOW()),
  ('master_data', 'current_monthly_repayment_amount', '現在の月々返済額', '推論', '2.2.346', NOW()),
  ('master_data', 'house_hunting_motivation', '建築動機（チェックボックスの値をカンマ区切り）', '改修', '2.2.346', NOW()),
  ('master_data', 'discovered_reason_name', '当社を知ったきっかけ（PGクラウド由来）', '推論', '2.2.346', NOW()),
  ('master_data', 'inquiry_reason', '問い合せのきっかけ（チェックボックスの値をカンマ区切り）', '改修', '2.2.346', NOW()),
  ('master_data', 'desired_property_category2', '希望物件種別②', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_elementary_school1', '希望の小学校区（第1希望）。顧客の編集の「学校区を入力」で入れる（v2.2.346〜）。顧客DB の「学校区」の検索に使う', '改修', '2.2.346', NOW()),
  ('master_data', 'desired_elementary_school2', '希望の小学校区（第2希望）', '改修', '2.2.346', NOW()),
  ('master_data', 'desired_elementary_school3', '希望の小学校区（第3希望）', '改修', '2.2.346', NOW()),
  ('master_data', 'desired_junior_high_school1', '希望の中学校区（第1希望）。顧客の編集の「学校区を入力」で入れる（v2.2.346〜）。顧客DB の「学校区」の検索に使う', '改修', '2.2.346', NOW()),
  ('master_data', 'desired_junior_high_school2', '希望の中学校区（第2希望）', '改修', '2.2.346', NOW()),
  ('master_data', 'desired_junior_high_school3', '希望の中学校区（第3希望）', '改修', '2.2.346', NOW()),
  ('master_data', 'desired_land_area', '希望土地面積', '改修', '2.2.346', NOW()),
  ('master_data', 'desired_occupancy_area', '希望延床面積', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_area1_postal_code', '希望エリア①の郵便番号', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_area1_address', '希望エリア①', '改修', '2.2.346', NOW()),
  ('master_data', 'desired_area2_postal_code', '希望エリア②の郵便番号', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_area2_address', '希望エリア②', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_area3_postal_code', '希望エリア③の郵便番号', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_area3_address', '希望エリア③', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_nearby_station1_line_name', '希望最寄り駅①の路線', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_nearby_station1_name', '希望最寄り駅①', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_nearby_station1_distance', '希望最寄り駅①からの距離', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_nearby_station2_line_name', '希望最寄り駅②の路線', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_nearby_station2_name', '希望最寄り駅②', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_nearby_station2_distance', '希望最寄り駅②からの距離', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_nearby_station3_line_name', '希望最寄り駅③の路線', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_nearby_station3_name', '希望最寄り駅③', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_nearby_station3_distance', '希望最寄り駅③からの距離', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_area_reason', '希望エリアの理由', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_floor', '希望の階数', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_layout_rooms_number', '希望の部屋数', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_layout_rooms_arrangement', '希望の間取り', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_parking_number', '希望の駐車台数', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_age_of_construction_max', '希望の築年数の上限', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_has_solar_power', '太陽光の希望（有 / 無）', '改修', '2.2.346', NOW()),
  ('master_data', 'planned_construction_site', '建設予定地（入居希望地①）', '改修', '2.2.346', NOW()),
  ('master_data', 'contracted_property_id', '（推定）契約した物件のID。ほぼ空', '推論', '2.2.346', NOW()),
  ('master_data', 'contract_land_application_date', 'DB コメントは「※リフォーム粗利見込」（中古の表と共通のコメント）。（推定）注文では土地申込日。ほぼ空', '改修', '2.2.346', NOW()),
  ('master_data', 'contract_building_application_date', 'DB コメントは「※仲介粗利見込」（中古の表と共通のコメント）。（推定）注文では建物申込日。ほぼ空', '改修', '2.2.346', NOW()),
  ('master_data', 'contract_planned_date', '（推定）契約予定日。⚠️ 文字列 "undefined" が多数入っている（画面の不具合の名残）', '推論', '2.2.346', NOW()),
  ('master_data', 'contract_land_agreement_date', '土地の契約日', '推論', '2.2.346', NOW()),
  ('master_data', 'contract_building_agreement_date', '建物の契約日', '推論', '2.2.346', NOW()),
  ('master_data', 'contract_application_fee_planned_date', '申込金の入金予定日', '推論', '2.2.346', NOW()),
  ('master_data', 'contract_payment_planned_date', '入金予定日', '推論', '2.2.346', NOW()),
  ('master_data', 'contraction_contract_price', '契約金額（会社実績の中古では粗利額として読む）', '改修', '2.2.346', NOW()),
  ('master_data', 'contraction_estimate_number', '契約時の見積番号', '推論', '2.2.346', NOW()),
  ('master_data', 'contraction_funding_plan_number', '契約時の資金計画番号', '推論', '2.2.346', NOW()),
  ('master_data', 'contraction_purchase_order_issued_date', '契約時の発注日', '推論', '2.2.346', NOW()),
  ('master_data', 'additional_contraction_contract_price', '追加契約の金額', '推論', '2.2.346', NOW()),
  ('master_data', 'additional_contraction_estimate_number', '追加契約の見積番号', '推論', '2.2.346', NOW()),
  ('master_data', 'additional_contraction_funding_plan_number', '追加契約の資金計画番号', '推論', '2.2.346', NOW()),
  ('master_data', 'additional_contraction_purchase_order_issued_date', '追加契約の発注日', '推論', '2.2.346', NOW()),
  ('master_data', 'handover_contract_price', '引渡時の金額', '推論', '2.2.346', NOW()),
  ('master_data', 'handover_estimate_number', '引渡時の見積番号', '推論', '2.2.346', NOW()),
  ('master_data', 'handover_funding_plan_number', '引渡時の資金計画番号', '推論', '2.2.346', NOW()),
  ('master_data', 'handover_purchase_order_issued_date', '引渡時の発注日', '推論', '2.2.346', NOW()),
  ('master_data', 'customer_mortgage_examinations_status', '住宅ローン審査の状態', '推論', '2.2.346', NOW()),
  ('master_data', 'customer_mortgage_examinations_application_date', '住宅ローン審査の申込日', '推論', '2.2.346', NOW()),
  ('master_data', 'customer_mortgage_examinations_proposal_date', '住宅ローン審査の提案日', '推論', '2.2.346', NOW()),
  ('master_data', 'customer_mortgage_examinations_bank_name', '審査の金融機関', '推論', '2.2.346', NOW()),
  ('master_data', 'customer_mortgage_examinations_desired_loan_amount', '希望借入額', '推論', '2.2.346', NOW()),
  ('master_data', 'memo_developer_application_company', 'メモ（開発申請の会社）', '推論', '2.2.346', NOW()),
  ('master_data', 'memo_lawyer', 'メモ（司法書士）', '推論', '2.2.346', NOW()),
  ('master_data', 'memo_fire_insurance', 'メモ（火災保険）', '推論', '2.2.346', NOW()),
  ('master_data', 'memo_site_survey', 'メモ（現地調査）', '推論', '2.2.346', NOW()),
  ('master_data', 'memo_ground_survey', 'メモ（地盤調査）', '推論', '2.2.346', NOW()),
  ('master_data', 'memo_other_related_person', '架電用メモ（列名は「その他関係者メモ」だが架電のメモとして使う）', '改修', '2.2.346', NOW()),
  ('master_data', 'competitor_lost_contract_date', '解約発生日', '改修', '2.2.346', NOW()),
  ('master_data', 'competitors_text', '競合リスト（検討中の他社）', '改修', '2.2.346', NOW()),
  ('master_data', 'competitor_name', '競合負けの相手（契約した他社）', '改修', '2.2.346', NOW()),
  ('master_data', 'competitor', '（推定）PGクラウドの競合。ほぼ空', '推論', '2.2.346', NOW()),
  ('master_data', 'competitor_lost_contract_reason', '失注（競合負け）の理由', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_desired_floor', '新築計画（新築平屋 / 新築2階建て / 建て替え… など）', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_desired_period', '入居時期', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_desired_estate', '土地の状況', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_desired_order', '（推定）注文住宅を選ぶ理由など。ほぼ空（建築動機と同じ選択肢の値が少し入っている）', '推論', '2.2.346', NOW()),
  ('master_data', 'call_status', '架電状況（call_status 表の status。未通電 / 継続 / 架電停止 / 来場アポ など）', '改修', '2.2.346', NOW()),
  ('master_data', 'khg_id', '（推定）KHG の会員・反響の番号。4〜6桁の数字が入る', '推論', '2.2.346', NOW()),
  ('master_data', 'desired_pref', '希望の県。全件空', '推論', '2.2.346', NOW()),
  ('master_data', 'show_dashboard', '1 = 表示 / 0 = ゴミ箱（顧客DB の trash）。集計は 1 だけを数える', '改修', '2.2.346', NOW()),
  ('master_data', 'rank_period', 'ランクの見込み時期（契約見込み月。例 2026/12）', '改修', '2.2.346', NOW()),
  ('master_data', 'step_migration_item_catalog', '資料送付日（商談ステップ「資料送付」）', '改修', '2.2.346', NOW()),
  ('master_data', 'hp_campaign', 'HP のキャンペーン名（キャンペーンフォームからの反響。入っていれば HP 反響として数える）', '改修', '2.2.346', NOW()),
  ('master_data', 'reserved_interview', '来場予約日（未来場・来場キャンセルの判定に使う）', '改修', '2.2.346', NOW()),
  ('master_data', 'cancel_status', '来場キャンセルの理由（不明 / 0次面談でお断り / 急用 など）', '改修', '2.2.346', NOW()),
  ('master_data', 'k_snap', 'K-SNAP の登録コード（information_k-snap.php が k-snap_customer と一緒に入れる）。⚠️ 値を外に出さない', '改修', '2.2.346', NOW()),
  ('master_data', 'rank_steps', 'ランクの判定項目（事前審査提出・LINE等で連絡可 などのチェック。JSON 配列の文字列）', '改修', '2.2.346', NOW()),
  ('master_data', 'lat_lng', '住所から取った緯度経度（customer_address.php が入れる。取れないときは「取得不可」）。地図画面で使う', '改修', '2.2.346', NOW()),
  ('master_data', 'ice_world', 'ぶるぶるアイスワールドの利用予約日時（calendar/IceWorld.tsx、① ice_world.php）', '改修', '2.2.346', NOW()),
  ('master_data', 'call_log', '架電回数（数値の文字列）。⚠️ 架電の記録そのものは call_sheet.call_log', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_name_2', '氏名②', '改修', '2.2.346', NOW()),
  ('master_data', 'customer_contacts_name_kana_2', 'ふりがな②', '改修', '2.2.346', NOW()),
  ('master_data', 'planned_construction_site_2', '入居希望地②。注文では全件 NULL（建売・中古の表と同じ形にするための列）', '推論', '2.2.346', NOW()),
  ('master_data', 'planned_construction_site_3', '入居希望地③。注文では全件 NULL', '推論', '2.2.346', NOW()),
  ('master_data', 'sales_promotion_name_2', '販促媒体②。注文では全件 NULL', '推論', '2.2.346', NOW()),
  ('master_data', 'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y', 'DB コメントは中古の「2回目以降物件案内」。注文では全件 NULL', '推論', '2.2.346', NOW()),
  ('master_data', 'hotlead_id', 'ホットロード用ID', '改修', '2.2.346', NOW()),
  ('master_data', 'competitor_win_reason', '勝因。契約済みのとき必須', '改修', '2.2.346', NOW()),
  ('master_data', 'competitor_price_gap', '競合との価格差（万円）。入力値そのまま。契約済み=任意／失注=必須', '改修', '2.2.346', NOW()),
  ('master_data', 'competitor_sales_person', '競合の営業担当。任意', '改修', '2.2.346', NOW()),
  ('master_data', 'competitor_countermeasure', '今後の対策。競合負けのとき必須', '改修', '2.2.346', NOW()),
  ('master_data', 'competitor_campaign', '他社のキャンペーン。任意', '改修', '2.2.346', NOW()),
  ('master_data', 'memo_marketing', 'マーケ用メモ欄。面談シートの上部から入力する（架電用メモとは別）', '改修', '2.2.346', NOW()),
  ('master_data', 'next_action_date', '次回アクション日（商談ステップの最新の予定日。v2.2.175〜。毎日の行動で使う）', '改修', '2.2.346', NOW()),
  ('master_data', 'delete_dashboard', '1 = 個人情報削除で削除済み（v2.2.229）。顧客DB に出さない。⚠️ show_dashboard（ゴミ箱）とは別', '改修', '2.2.346', NOW()),
  ('master_data', 'portal_flag', 'ポータルサイトからの反響なら1（v2.2.281）', '改修', '2.2.346', NOW()),
  ('master_data', 'portal_site', 'ポータルサイト名（SUUMO など。v2.2.281）', '改修', '2.2.346', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);

-- (業務ガイド：顧客DB の学校区)
-- ---------------------------------------------------------------
-- 業務ガイドの記事（1本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- order/screen-020.md：顧客DB
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '顧客DB';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('顧客DB', 'order', '画面の使い方', 'お客様の検索と、商談の日付・ステータス・ランクの入力。', '左のメニュー「顧客DB」。取り込んだお客様を探して、情報を直す画面です。お客様の名前を押すと、顧客情報の編集が開きます。

[[画面:顧客DB]]

## 画面の見方
- 上のグレーの枠に、絞り込みの欄が並んでいます。枠のいちばん右の青い「**新規登録**」で、お客様を新しく登録します
- 枠の下に件数・表示件数・ページ送りがあり、その右に「非表示リストへ移動（一覧へ戻る）」「架電状況集計」「キャンセル集計」「失注集計」「アンケート集計」のボタンがあります。キャンセル集計・失注集計のボタンの中の赤い札（「要回答 ○」）は、回答が必要な件数です（0件のときは出ません）
- 一覧の左端の「**編集**」を押すと、そのお客様の顧客情報の編集が開きます。顧客名は太字で出ます

## 絞り込み
- 店舗（選ぶと担当でも絞れます）
- 反響月・初回来場月（「未来場・来場キャンセル」も選べます）
- ランク・媒体・ステータス・架電状況（ステータスには「中長期管理」もあります。2026年12月から。[[失注したら]]）
- 氏名・電話・メール・住所・学校区（下の「学校区」）

## 表示の速さ・ページ
- 開いたときは、条件に合うお客様の**1ページ分**（表示件数の数）だけを読み込みます。条件・ページ・表示件数を変えるたびに、その分だけ読み込み直します。件数の右に「読み込み中…」と出ている間は、少し待ってください
- 条件や表示件数を変えると、1ページ目に戻ります
- 一覧を**横に動かしても**、左の「顧客情報編集・店舗・顧客名・担当営業」の4列は残ります

> 注意：サーバーの片方に届かないときは、自動で今までの読み込み方（全件を読み込む）に切り替わります。そのときは開くまでに時間がかかりますが、使い方は同じです。

## 条件を残す・人に送る
選んだ条件・ページ・表示件数は、ブラウザの上のアドレス（URL）にも入ります。
- 画面を読み込み直しても、同じ条件・同じページで開きます
- そのアドレスをコピーして送ると、受け取った人も同じ条件の一覧を開けます

## 商談・架電記録から検索
ページ送りの右の「**商談・架電記録**」の枠で、商談記録・架電記録に書いた内容からお客様を探せます（2026年11月から）。
- 枠の欄に言葉を入れて、「**商談・架電記録から検索**」を押すか Enter を押します。入力しただけでは探しません
- 上の絞り込み（店舗・ランク・ステータスなど）は**そのまま残り**、その中から、記録にその言葉があるお客様に絞り込みます
- 探している間は、一覧に「商談・架電内容」の列が増えます（担当営業とステータスの間）。当てはまった記録が「日付・架電か商談か（と、そのときの内容）・記録の文」の形で、新しい順に5件まで出ます。6件目からは「ほか ○ 件」とだけ出ます
- 言葉は**空白（全角・半角）で区切ると、5つまで並べられます**。枠の「**すべて含む**」「**いずれかを含む**」で合わせ方を選びます（初めは「すべて含む」）
  - すべて含む：そのお客様の記録のどこかに、すべての言葉があるお客様（1つの記録にそろっていなくても、架電記録と商談記録に分かれていても当たります）
  - いずれかを含む：どれか1つでも言葉があるお客様
- 記録の文は、探した言葉の前後だけが出ます。文の中の探した言葉は、どれも**黄色の太字**です。一覧に出る記録は、どれかの言葉を含む記録です
- 英字の大文字と小文字は区別しません
- 「**解除**」を押すと、記録での絞り込みをやめて、列も消えます。ほかの絞り込みは残ります
- 探した言葉と合わせ方もアドレス（URL）に入るので、読み込み直しても、送った相手も同じ一覧を開けます

> 注意：記録の全部から探すため、1回に数秒かかります。件数の右に「読み込み中…」と出ている間は待ってください。

> 注意：サーバーの片方に届かず、全件を読み込む方法に切り替わっているときは、この検索は使えません（枠に「この検索は今は使えません」と出ます）。

> 注意：検索がうまくいかなかったときは、枠に赤で「記録の検索に失敗しました（理由）」と出て、一覧は検索の前のまま残ります。もう一度「商談・架電記録から検索」を押すと探し直します。何度も出るときは、出ている理由を添えて管理者に知らせてください。

## SUUMO(ポータル反響)
媒体の欄の一番下にある「SUUMO(ポータル反響)」を選ぶと、SUUMO のサイトから届いた反響で取り込んだお客様だけが出ます（一般スタッフには出ません）。
- 反響一覧から取り込むときに、どのポータルサイトから来た反響かを記録しています（2026年11月から）。それより前に取り込んだお客様も、反響一覧の記録から付け直してあります
- ホームページのフォームで「SUUMO を見て」と答えたお客様は入りません
- 来場予約のあるお客様も入ります（以前は来場予約のないお客様だけでした）

> 注意：反響一覧を通さずに登録したお客様は入りません。

## 媒体の「ALLGRIT」
LINE（ALLGRIT）から来たお客様の媒体は、これまで「公式LINE」と「ALLGRIT」の2つの名前で入っていました。2026年11月30日から、画面ではどちらも「**ALLGRIT**」と出ます。
- 媒体の絞り込みで「ALLGRIT」を選ぶと、どちらの名前で入っているお客様も出ます
- 顧客情報の「反響媒体」も「ALLGRIT」が選ばれた状態で開きます。これまで「ALLGRIT」の名前で入っていたお客様は、反響媒体が「反響媒体を選択」（空欄）に見えていましたが、直りました
- 反響媒体を選び直して保存すると「ALLGRIT」で保存されます
- 反響一覧・反響MAP・広告費・反響推移などの画面でも「ALLGRIT」と出ます

## 名前の横の印
- **緑の点**：ギフト進呈の条件がそろっている（担当が決まっている・反響日がある・初回面談の記録がある・家族情報が入っている）
- **赤の点**：まだそろっていない
- **N**：Nexus に連携済み

## 担当営業の選び方
顧客情報の「担当営業」を押すと、一覧が開きます。
- はじめは、**担当店舗の営業**と「〇〇店 管理」だけが出ます
- 一番下の **他店舗の営業を表示** を押すと、注文営業の全店舗の営業が店舗ごとに出ます。上の欄で名前や店舗名で探せます
- 他店舗の営業を選んでも、**担当店舗は変わりません**。欄の右に「他店舗：〇〇店」と出ます
- 今の担当が一覧に無いとき（他店舗の営業・今年度の名簿にいない人）は、一番上に「現在の担当」として出ます

> 注意：「〇〇店 管理」を選ぶと、店舗管理に変える理由を入力する画面が出ます。

## SUUMO から届いた反響のとき
SUUMO のサイトから届いた反響で取り込んだお客様は、顧客情報の「反響媒体」の欄の下に赤い字で「成約時に【請負金額の5%】の課金が発生します。見積り時はご注意ください。」と出ます（2026年11月から）。
- 出るのは、上の「SUUMO(ポータル反響)」で絞り込んだときに出てくるお客様と同じです。反響媒体の欄で SUUMO を選んだだけのお客様や、ホームページのフォームで「SUUMO を見て」と答えたお客様には出ません
- 見積りを作るときは、この課金を忘れずに考えてください
- 注意書きが出ても、保存はそのままできます

## 閉じている欄（「編集」「閲覧」）
商談ステップ・架電状況・アンケートなどの欄は、はじめは閉じています。
- 閉じている欄は、上の数行が見えて、下へ向かって薄く消えています。開く前でも、だいたいの中身がわかります
- 左の **編集**（HP閲覧履歴は **閲覧**）を押すか、薄くなっている部分を押すと開きます
- 閉じるときは **×閉じる** を押します

> 注意：閉じているあいだに中のボタンを押しても、欄が開くだけでボタンは動きません。開いてから押してください。

## HP閲覧履歴
商談ステップのすぐ上の欄です。そのお客様が、反響を送ったブランドのサイトで**どのページを、いつ見たか**が出ます。
- 上に、訪問の回数・見たページの数・最後に見た日時が出ます
- 訪問（30分以上あくと別の訪問）ごとにまとまり、新しい訪問が上です。訪問の中は見た順に並びます
- ページの名前を押すと、そのページが別のタブで開きます
- 欄が出るのは、サイトのフォームから流入の情報つきで反響が来たお客様だけです

> 注意：記録が始まったのは 2026年10月21日 からです。それより前に見たページは出ません。また、出るのは反響を送ったサイト（ドメイン）の閲覧だけです。

> 要確認：お客様に閲覧履歴の話をそのまま伝えるかどうかは、社内のルールに従ってください。

## 上のボタン
- **キャンセル集計（要回答）**：来場予約日を過ぎても、初回面談もキャンセル理由も空のお客様
- **失注集計（要回答）**：失注理由などが抜けているお客様（[[失注したら]]）

> 注意：個人情報を削除したお客様は、キャンセル集計の件数・来場キャンセルリスト・メニューのキャンセルの件数・[[毎日の確認（要確認）]] の「来場日未入力」には入りません（2026年11月から）。

## 関係する記事
- [[来場予約が入ったら・来場したら]]
- [[契約したら（注文営業）]]
- [[ランク]]

## 認知媒体（2026年12月から）
顧客情報の「反響媒体」の下に「**認知媒体**」の欄があります。お客様が当社を知ったきっかけで、いくつでも入ります。
- 反響一覧から取り込むと入ります。ポータルの反響はポータルの名前（例 SUUMO）、ホームページの反響はフォームの「当社を知ったきっかけ」で選んだものです（[[反響一覧]]）
- 欄を押すと一覧が開きます。当てはまるものを押すたびに、選ぶ・外すが切り替わります。「閉じる」か右上の × で閉じ、いつもどおり「保存」を押してください
- 選んだものは、欄の中に札で並びます
- 一覧に無い呼び名（取り込んだときの古い呼び名など）は「いまの値」として一覧の最後に出るので、そこで外せます
- 面談でヒアリングできたら、直してください

> 注意：反響媒体（最初の接点・必須）とは別の欄です。反響媒体はこれまでどおり選んでください。

- 認知媒体の選択肢は、媒体の一覧（チラシ・SUUMO・Instagram など）と同じです

## 反響媒体の選択肢（2026年12月から）
ホームページの反響を取り込むと、反響媒体に「最後にどこから来て問い合わせたか」（Google広告・Yahoo!広告・Meta広告・自然検索・直接 など）が入るようになりました（[[反響一覧]]）。
- そのため、顧客情報の「反響媒体」の選択肢に、これらの名前が加わりました。SUUMO などのポータルや、これまでの名前（チラシ・紹介 など）もそのまま選べます
- 一覧に無い名前で入っているお客様は「（いまの値）」と出ます。選び直さなければ、そのまま保存されます

## これまでのお客様の認知媒体（2026年12月）
2026年12月に、これまでに取り込んだお客様にも認知媒体を入れました。
- ポータルの反響のお客様：反響媒体と同じ（例 SUUMO）
- ホームページの反響で、広告などから来た情報が残っているお客様：これまでの反響媒体（例 SNS広告・インターネット検索）を認知媒体に移し、反響媒体は「最後にどこから来たか」（例 Meta広告・Google広告）に直しました
- それ以外のお客様：反響媒体と同じ
- 「公式LINE」は「ALLGRIT」、「athome」は「アットホーム」のように、名前をそろえて入れています。反響媒体が空のお客様や、媒体ではない値（特典の名前など）のお客様は、認知媒体は空のままです

## 年齢（2026年12月から）
顧客情報の「生年月日」の横に、お客様の年齢が「**34歳(反響時32歳)**」のように出ます。お客様のペルソナを考えるときや、マーケティングの対象の年代を決めるときに使えます。
- **今の年齢**：生年月日が入っていれば、生年月日から数えます
- **反響時の年齢**：反響日の時点の年齢です。反響日が空のお客様は、今の年齢だけが出ます
- 生年月日が入っていないお客様でも、フォームやポータルサイトで年齢を入れていた人は、その年齢から出します。そのときの年齢に、反響してから何年たったかを足して今の年齢にしています
- どちらも分からないお客様には出ません
- 保存すると、生年月日から数えた今の年齢が残ります。生年月日を入れたら保存してください

年齢が入るところ
- ホームページのフォームで入力された年齢（2026年12月から。反響一覧から取り込むと顧客DBに入ります）
- HOME''S の反響の年齢（2026年12月から）
- これまでのお客様：2026年12月に、フォームの控え・HOME''S の反響・社内に届いた通知メールの年齢を、メールアドレスで突き合わせて入れました

> 注意：フォームなどの年齢は、お客様が自分で入れた数字です。「30代」のように幅のある入力は年齢として使っていません。

> 要確認：年齢は個人情報です。社外に出す資料には、お客様が分かる形で載せないでください。

## 予算と年収（2026年12月から）
顧客情報の「予算総額」と「年収」には、「2500～3000万円」のような幅のある答えも、そのまま入れられます。
- 数字だけを入れたとき（例「2750」「2,750万円」）は、今までどおり万円の数字として残ります。全角の数字も半角に直します
- 幅のある答えや「未定」などの文字は、入れたとおりに残ります。欄の後ろに「万円」と出ているので、「2500～3000」と入れれば「2500～3000万円」として残ります
- 月々支払予算・自己資金・家賃などのほかの金額の欄は、今までどおり数字だけです

予算と年収が入るところ
- タウンライフ・SUUMO の反響の予算、HOME''S の反響の予算と年収（2026年12月から。反響一覧から取り込むと顧客DBに入ります）
- 事前アンケートの総予算と年収：答えが届いたときに、同じメールアドレスの反響と顧客DBの、空いている欄に入ります
- これまでのお客様：2026年12月に、タウンライフ・SUUMO・HOME''S・事前アンケートの答えを、メールアドレスか電話番号で突き合わせて入れました（どの媒体から入ったお客様でも入ります）
- すでに予算・年収が入っているお客様は書き換えません。「0万円」は空とみなして入れています

> 注意：幅のある答えは、[[チームサマリー（注文・建売）]]や資金計画書では、まん中の値（「2500～3000万円」なら 2,750万円）として使います。

## 学校区（2026年12月から）
お客様が希望する小学校区・中学校区を、3つずつ入れられます。学校区でお客様を探すこともできます。

入れ方
- 顧客情報の編集の、「土地の予算」の右の「**学校区**」の欄にある「**学校区を入力**」を押します
- 小学校区・中学校区の欄が、第1希望から第3希望まで開きます。入れたら「**決定**」を押し、いつもどおり「保存」を押してください（「決定」だけでは保存されません）
- 「キャンセル」か右上の × で閉じると、開いてから入れた内容は消えます
- 入っている学校区は、ボタンの右に「小 ○○小学校・△△小学校 ／ 中 ○○中学校」のように出ます。何も入っていないときは「未入力」と出ます
- 欄を空にして保存すると、その学校区は消えます

探し方
- 上の絞り込みの「**学校区で検索**」（住所で検索の右）に、学校区の名前の一部を入れます。例：「中山」「川内北」
- 小学校区・中学校区の6つの欄の**どれか1つに**、入れた文字が含まれるお客様が出ます。空白は無視します
- 入れ終わって少し待つと、一覧が絞り込まれます
- ほかの条件と同じく、アドレス（URL）にも入ります

> 注意：これまでのお客様にも、学校区がすでに入っていることがあります（以前の顧客管理から移したもの）。そのお客様も、同じように探せて、直せます。

## 個人情報削除
顧客情報の編集の上（お客様の名前の横）の「個人情報削除」を押すと、そのお客様の**氏名・ふりがな・電話番号・メールアドレス・住所**を「********」に置き換え、顧客DBから外します。
- 誰がいつ消したかは、そのお客様の変更履歴に残ります（消した値は残りません）
- 顧客DBの一覧にも、お客様の詳細にも出なくなります（詳細を開こうとすると「個人情報を削除済みのため開けません」と出ます）
- キャンセル集計・来場キャンセルリスト・「来場日未入力」にも出なくなります
- 集計の画面（店舗・担当別反響・反響推移・全社報告用フォーマットなど）の数には、そのまま入ります。数を押して出る一覧では「削除済み顧客」と出て、開けません

> 注意：元に戻せません。押すと確認が出るので、お客様の名前を確かめてから「OK」を押してください。

> 要確認：個人情報を消してよいか（お客様からの削除の依頼など）は、社内のルールに従ってください。
', 20, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
