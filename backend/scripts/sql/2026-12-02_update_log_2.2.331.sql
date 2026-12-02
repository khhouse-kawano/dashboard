-- =====================================================================
-- v2.2.331 顧客の年齢（現在の年齢・反響時の年齢）＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。
-- ⚠️ update_log の INSERT は1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.331', '2026-12-02', '顧客情報の生年月日の横に、現在の年齢と反響時の年齢を出すようにしました。フォームで入力された年齢も顧客の情報に入るようになりました。');

-- (append331: bk/tabledef331.sql)
-- ---------------------------------------------------------------
-- テーブル定義書（4 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.331）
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
⚠️ 変更の履歴は master_data_log に積む。', '改修', '2.2.331', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'master_data' AND column_name NOT IN ('no', 'id', 'date', 'customer_contacts_name', 'in_charge_store', 'in_charge_user', 'reaction_date', 'first_interviewed_date', 'full_address', 'sales_promotion_name', 'awareness_media', 'status', 'category', 'has_owned_land', 'customer_contacts_name_kana', 'customer_tags', 'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM', 'customized_input_01J95TC6KEES87F0YXH29AJP7K', 'customized_input_01JRCT12N9X24PCQ5QZPAYKB93', 'customized_input_01JRF9CZSW65A151WR30NA4PB3', 'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN', 'customized_input_01JSE7H4MQES619NBWX6PQDFRH', 'customized_input_01JSE7RNV3VK78YC2GYAG0554D', 'customer_contacts_phone_number', 'customer_contacts_mobile_phone_number', 'customer_contacts_email', 'line_id', 'url_params', 'landing_params', 'customer_contacts_gender', 'customer_contacts_birth_date', 'current_age', 'current_age_date', 'customer_contacts_employment_type', 'customer_contacts_employer_name', 'customer_contacts_employer_address', 'customer_contacts_years_of_service', 'customer_contacts_annual_income', 'customer_contacts_count', 'elementary_school_id', 'junior_high_school_id', 'postal_code', 'extra_address_info', 'current_contract_type', 'current_utility_costs', 'current_rent', 'budget', 'land_budget', 'desired_purchase_date', 'repayment_years', 'bonus_repayment_amount', 'current_loan_status', 'remarks', 'brand', 'first_interviewed_user', 'last_action_step_migration_item_name', 'last_action_step_migration_item_date', 'upcoming_date', 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99', 'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z', 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7', 'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN', 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0', 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR', 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG', 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW', 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA', 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG', 'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22', 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV', 'introduction_person_name', 'introduction_person_category', 'introduction_date', 'created_by_name', 'updated_by_name', 'created_at', 'updated_at', 'customer_contacts_preferred_method_of_contact', 'customer_contacts_preferred_contact_time', 'customer_contacts_holiday_list', 'customer_contacts_commute', 'customer_contacts_homecoming_time', 'customer_contacts_parents_place_info', 'email_subscription_status', 'monthly_repayment_amount', 'self_budget', 'budget_reason', 'desired_purchase_date_reason', 'current_loan_balance', 'current_monthly_repayment_amount', 'house_hunting_motivation', 'discovered_reason_name', 'inquiry_reason', 'desired_property_category2', 'desired_elementary_school1', 'desired_elementary_school2', 'desired_elementary_school3', 'desired_junior_high_school1', 'desired_junior_high_school2', 'desired_junior_high_school3', 'desired_land_area', 'desired_occupancy_area', 'desired_area1_postal_code', 'desired_area1_address', 'desired_area2_postal_code', 'desired_area2_address', 'desired_area3_postal_code', 'desired_area3_address', 'desired_nearby_station1_line_name', 'desired_nearby_station1_name', 'desired_nearby_station1_distance', 'desired_nearby_station2_line_name', 'desired_nearby_station2_name', 'desired_nearby_station2_distance', 'desired_nearby_station3_line_name', 'desired_nearby_station3_name', 'desired_nearby_station3_distance', 'desired_area_reason', 'desired_floor', 'desired_layout_rooms_number', 'desired_layout_rooms_arrangement', 'desired_parking_number', 'desired_age_of_construction_max', 'desired_has_solar_power', 'planned_construction_site', 'contracted_property_id', 'contract_land_application_date', 'contract_building_application_date', 'contract_planned_date', 'contract_land_agreement_date', 'contract_building_agreement_date', 'contract_application_fee_planned_date', 'contract_payment_planned_date', 'contraction_contract_price', 'contraction_estimate_number', 'contraction_funding_plan_number', 'contraction_purchase_order_issued_date', 'additional_contraction_contract_price', 'additional_contraction_estimate_number', 'additional_contraction_funding_plan_number', 'additional_contraction_purchase_order_issued_date', 'handover_contract_price', 'handover_estimate_number', 'handover_funding_plan_number', 'handover_purchase_order_issued_date', 'customer_mortgage_examinations_status', 'customer_mortgage_examinations_application_date', 'customer_mortgage_examinations_proposal_date', 'customer_mortgage_examinations_bank_name', 'customer_mortgage_examinations_desired_loan_amount', 'memo_developer_application_company', 'memo_lawyer', 'memo_fire_insurance', 'memo_site_survey', 'memo_ground_survey', 'memo_other_related_person', 'competitor_lost_contract_date', 'competitors_text', 'competitor_name', 'competitor', 'competitor_lost_contract_reason', 'customer_desired_floor', 'customer_desired_period', 'customer_desired_estate', 'customer_desired_order', 'call_status', 'khg_id', 'desired_pref', 'show_dashboard', 'rank_period', 'step_migration_item_catalog', 'hp_campaign', 'reserved_interview', 'cancel_status', 'k_snap', 'rank_steps', 'lat_lng', 'ice_world', 'call_log', 'customer_contacts_name_2', 'customer_contacts_name_kana_2', 'planned_construction_site_2', 'planned_construction_site_3', 'sales_promotion_name_2', 'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y', 'hotlead_id', 'competitor_win_reason', 'competitor_price_gap', 'competitor_sales_person', 'competitor_countermeasure', 'competitor_campaign', 'memo_marketing', 'next_action_date', 'delete_dashboard', 'portal_flag', 'portal_site');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('master_data', 'no', '連番（自動採番）', '改修', '2.2.331', NOW()),
  ('master_data', 'id', '顧客ID（ULID）。interview_sheet・call_sheet・family_info・funding_plan などの id と同じ値', '改修', '2.2.331', NOW()),
  ('master_data', 'date', '（推定）PGクラウドでの登録日時。取り込み以前の行だけ入っている', '推論', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_name', '氏名①（顧客DB では customer）', '改修', '2.2.331', NOW()),
  ('master_data', 'in_charge_store', '担当店舗（shop_list.shop と同じ表記。例 KH鹿児島店）', '改修', '2.2.331', NOW()),
  ('master_data', 'in_charge_user', '担当営業（staff_list.name）', '改修', '2.2.331', NOW()),
  ('master_data', 'reaction_date', '（推定）PGクラウドの反響日。⚠️ 集計の反響日は step_migration_item_01J82Z5F13B6… を使う', '推論', '2.2.331', NOW()),
  ('master_data', 'first_interviewed_date', '初回面談日として PGクラウドから来た列。⚠️ ① の information_order_update.php は保存のたびに今日の日付を入れている。集計には使わない', '改修', '2.2.331', NOW()),
  ('master_data', 'full_address', '住所①', '改修', '2.2.331', NOW()),
  ('master_data', 'sales_promotion_name', '反響媒体（medium_list の medium。例 SUUMO・HOME''S）', '改修', '2.2.331', NOW()),
  ('master_data', 'awareness_media', '認知媒体（当社を知ったきっかけ。カンマ区切りの複数選択。v2.2.325）。反響一覧の取込で入る（ポータルはポータル名、HP 反響は反響の awareness_media）。顧客情報の「認知媒体」で直す', '改修', '2.2.331', NOW()),
  ('master_data', 'status', '顧客の状態（見込み / 会社管理 / 失注 / 重複 / 契約済み / 解約 など）', '改修', '2.2.331', NOW()),
  ('master_data', 'category', '事業区分。「注文」と「order」の2通りが入っている（どちらも注文）', '改修', '2.2.331', NOW()),
  ('master_data', 'has_owned_land', '土地の有無（有 / 無）', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_name_kana', 'ふりがな①。⚠️ 2026-09-25 からカタカナにそろえた（Nexus 移行のため。退避は master_data_kana_backup_20260925）', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_tags', '（推定）PGクラウドのタグ（ブランド・有効などの文字列）。取り込み以後は使っていない', '推論', '2.2.331', NOW()),
  ('master_data', 'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM', 'ランク（Sランク〜Eランク）。顧客DB・ランク・会社実績の rank', '改修', '2.2.331', NOW()),
  ('master_data', 'customized_input_01J95TC6KEES87F0YXH29AJP7K', '面談前アンケート（面談時アンケートのメモ）', '改修', '2.2.331', NOW()),
  ('master_data', 'customized_input_01JRCT12N9X24PCQ5QZPAYKB93', '集客イベント（分析・架電一覧の event）', '改修', '2.2.331', NOW()),
  ('master_data', 'customized_input_01JRF9CZSW65A151WR30NA4PB3', '他決理由（競合負け・失注の理由）', '改修', '2.2.331', NOW()),
  ('master_data', 'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN', '重視項目', '改修', '2.2.331', NOW()),
  ('master_data', 'customized_input_01JSE7H4MQES619NBWX6PQDFRH', '他決理由メモ欄（reason_detail）', '改修', '2.2.331', NOW()),
  ('master_data', 'customized_input_01JSE7RNV3VK78YC2GYAG0554D', '契約スケジュール（月内 / 1か月後 / 3か月後 / 1年以上後 など。databaseList.ts）', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_phone_number', '電話番号②（固定電話など）', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_mobile_phone_number', '電話番号①（携帯。顧客DB の phone_number）', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_email', 'メールアドレス①', '改修', '2.2.331', NOW()),
  ('master_data', 'line_id', 'LINE ID', '改修', '2.2.331', NOW()),
  ('master_data', 'url_params', 'フォームを送信したページのURLパラメータ（?以降）', '改修', '2.2.331', NOW()),
  ('master_data', 'landing_params', '最後に見たパラメータ付きページのURLパラメータ（?以降）。広告運用 API の customers に出す', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_gender', '性別（PGクラウド由来）', '推論', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_birth_date', '生年月日', '改修', '2.2.331', NOW()),
  ('master_data', 'current_age', '現在の年齢（歳）。current_age_date の時点の値（v2.2.331）。顧客情報で保存すると生年月日から計算して入れる。生年月日が無い顧客は、反響の年齢（フォーム・HOME''S・pgcloud・通知メール。反響したときの年齢）が入る。画面は「{現在}歳(反響時{反響時}歳)」と出す（informationUtils.ts の ageLabel）', '改修', '2.2.331', NOW()),
  ('master_data', 'current_age_date', 'current_age がその年齢だった日（v2.2.331）。生年月日から入れたときは保存した日、反響の年齢のときは反響した日。画面はこの日からの経過年数を足して今の年齢を出す', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_employment_type', '雇用形態', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_employer_name', '勤務先名', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_employer_address', '勤務先住所', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_years_of_service', '勤続年数', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_annual_income', '年収', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_count', '（推定）PGクラウドの家族人数（「0人」「1人」…）。家族は family_info を使う', '推論', '2.2.331', NOW()),
  ('master_data', 'elementary_school_id', '（推定）PGクラウドの小学校区ID', '推論', '2.2.331', NOW()),
  ('master_data', 'junior_high_school_id', '（推定）PGクラウドの中学校区ID', '推論', '2.2.331', NOW()),
  ('master_data', 'postal_code', '郵便番号', '改修', '2.2.331', NOW()),
  ('master_data', 'extra_address_info', 'メールアドレス②（列名は住所の補足だが、メール②として使っている）', '改修', '2.2.331', NOW()),
  ('master_data', 'current_contract_type', '現居契約形態（賃貸(アパート) / 持家(戸建) など）', '改修', '2.2.331', NOW()),
  ('master_data', 'current_utility_costs', '現居光熱費（資金計画書の電気代の初期値）', '改修', '2.2.331', NOW()),
  ('master_data', 'current_rent', '現居家賃', '改修', '2.2.331', NOW()),
  ('master_data', 'budget', '予算総額', '改修', '2.2.331', NOW()),
  ('master_data', 'land_budget', '土地予算', '改修', '2.2.331', NOW()),
  ('master_data', 'desired_purchase_date', '購入希望時期（PGクラウド由来）', '推論', '2.2.331', NOW()),
  ('master_data', 'repayment_years', '返済年数', '改修', '2.2.331', NOW()),
  ('master_data', 'bonus_repayment_amount', 'ボーナス返済額（PGクラウド由来）', '推論', '2.2.331', NOW()),
  ('master_data', 'current_loan_status', '現在の借入状況（PGクラウド由来）', '推論', '2.2.331', NOW()),
  ('master_data', 'remarks', '備考', '改修', '2.2.331', NOW()),
  ('master_data', 'brand', 'ブランド（国分ハウジング / デイジャストハウス / PG HOUSE / なごみ工務店 など）', '改修', '2.2.331', NOW()),
  ('master_data', 'first_interviewed_user', '旧担当（担当を変えたときの前の担当営業）', '改修', '2.2.331', NOW()),
  ('master_data', 'last_action_step_migration_item_name', '担当変更理由（DB コメント）。⚠️ PGクラウドから来た行は最終アクション名（反響(名簿取得)・初回面談 など）が入っている', '改修', '2.2.331', NOW()),
  ('master_data', 'last_action_step_migration_item_date', 'PGクラウドの最終アクション日', '推論', '2.2.331', NOW()),
  ('master_data', 'upcoming_date', '（推定）PGクラウドの次回予定日', '推論', '2.2.331', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99', '反響取得日（集計の反響日・顧客DB の register）', '改修', '2.2.331', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z', '通電日', '改修', '2.2.331', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7', '初回面談日（来場日。顧客DB の interview）', '改修', '2.2.331', NOW()),
  ('master_data', 'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN', 'LINEグループ作成日', '改修', '2.2.331', NOW()),
  ('master_data', 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0', 'DB コメントは「第二面談」。⚠️ 注文では使わない（第二面談は 01JSENACS…）。① core/kpi.php の KPI_MD_NEXT_IV だけがこれを見ている', '改修', '2.2.331', NOW()),
  ('master_data', 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR', '事前審査日', '改修', '2.2.331', NOW()),
  ('master_data', 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG', '物件案内日。⚠️ 注文では使わない（入力ほぼ無し）', '改修', '2.2.331', NOW()),
  ('master_data', 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW', '2回目以降面談（PGクラウドの項目）。⚠️ 注文では使わない', '改修', '2.2.331', NOW()),
  ('master_data', 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA', '第二面談日（商談ステップの「2回目以降面談」）。⚠️ DB コメントは「※次回アポ」だが運用は第二面談', '改修', '2.2.331', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG', '契約日', '改修', '2.2.331', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22', '0次接客日', '改修', '2.2.331', NOW()),
  ('master_data', 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV', '（推定）PGクラウドの工程の日付。注文ではほぼ空で使っていない（建売では現金確認、中古では2回目以降物件案内／査定アポ）', '推論', '2.2.331', NOW()),
  ('master_data', 'introduction_person_name', '紹介者の名前', '推論', '2.2.331', NOW()),
  ('master_data', 'introduction_person_category', '紹介者の区分（オーナー様 / SUUMOカウンター / 社員 / 協力業者 など）', '改修', '2.2.331', NOW()),
  ('master_data', 'introduction_date', '紹介日', '推論', '2.2.331', NOW()),
  ('master_data', 'created_by_name', 'PGクラウドでの作成者', '推論', '2.2.331', NOW()),
  ('master_data', 'updated_by_name', 'PGクラウドでの最終更新者', '推論', '2.2.331', NOW()),
  ('master_data', 'created_at', 'PGクラウドでの作成日時', '推論', '2.2.331', NOW()),
  ('master_data', 'updated_at', 'PGクラウドでの最終更新日時。⚠️ Dashboard で直しても変わらない', '推論', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_preferred_method_of_contact', '希望の連絡方法', '推論', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_preferred_contact_time', '希望の連絡時間帯', '推論', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_holiday_list', '休日', '推論', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_commute', '通勤手段・時間', '推論', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_homecoming_time', '帰宅時間', '推論', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_parents_place_info', '実家の場所', '推論', '2.2.331', NOW()),
  ('master_data', 'email_subscription_status', 'メール配信の状態（購読中 / 購読停止 / 契約後購読）。PGクラウド由来', '推論', '2.2.331', NOW()),
  ('master_data', 'monthly_repayment_amount', '月々支払予算', '改修', '2.2.331', NOW()),
  ('master_data', 'self_budget', '自己資金', '改修', '2.2.331', NOW()),
  ('master_data', 'budget_reason', '予算の根拠', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_purchase_date_reason', '購入希望時期の理由', '推論', '2.2.331', NOW()),
  ('master_data', 'current_loan_balance', '負債総額（現在の借入残高）', '改修', '2.2.331', NOW()),
  ('master_data', 'current_monthly_repayment_amount', '現在の月々返済額', '推論', '2.2.331', NOW()),
  ('master_data', 'house_hunting_motivation', '建築動機（チェックボックスの値をカンマ区切り）', '改修', '2.2.331', NOW()),
  ('master_data', 'discovered_reason_name', '当社を知ったきっかけ（PGクラウド由来）', '推論', '2.2.331', NOW()),
  ('master_data', 'inquiry_reason', '問い合せのきっかけ（チェックボックスの値をカンマ区切り）', '改修', '2.2.331', NOW()),
  ('master_data', 'desired_property_category2', '希望物件種別②', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_elementary_school1', '希望小学校区①', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_elementary_school2', '希望小学校区②', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_elementary_school3', '希望小学校区③', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_junior_high_school1', '希望中学校区①', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_junior_high_school2', '希望中学校区②', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_junior_high_school3', '希望中学校区③', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_land_area', '希望土地面積', '改修', '2.2.331', NOW()),
  ('master_data', 'desired_occupancy_area', '希望延床面積', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_area1_postal_code', '希望エリア①の郵便番号', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_area1_address', '希望エリア①', '改修', '2.2.331', NOW()),
  ('master_data', 'desired_area2_postal_code', '希望エリア②の郵便番号', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_area2_address', '希望エリア②', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_area3_postal_code', '希望エリア③の郵便番号', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_area3_address', '希望エリア③', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_nearby_station1_line_name', '希望最寄り駅①の路線', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_nearby_station1_name', '希望最寄り駅①', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_nearby_station1_distance', '希望最寄り駅①からの距離', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_nearby_station2_line_name', '希望最寄り駅②の路線', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_nearby_station2_name', '希望最寄り駅②', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_nearby_station2_distance', '希望最寄り駅②からの距離', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_nearby_station3_line_name', '希望最寄り駅③の路線', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_nearby_station3_name', '希望最寄り駅③', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_nearby_station3_distance', '希望最寄り駅③からの距離', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_area_reason', '希望エリアの理由', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_floor', '希望の階数', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_layout_rooms_number', '希望の部屋数', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_layout_rooms_arrangement', '希望の間取り', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_parking_number', '希望の駐車台数', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_age_of_construction_max', '希望の築年数の上限', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_has_solar_power', '太陽光の希望（有 / 無）', '改修', '2.2.331', NOW()),
  ('master_data', 'planned_construction_site', '建設予定地（入居希望地①）', '改修', '2.2.331', NOW()),
  ('master_data', 'contracted_property_id', '（推定）契約した物件のID。ほぼ空', '推論', '2.2.331', NOW()),
  ('master_data', 'contract_land_application_date', 'DB コメントは「※リフォーム粗利見込」（中古の表と共通のコメント）。（推定）注文では土地申込日。ほぼ空', '改修', '2.2.331', NOW()),
  ('master_data', 'contract_building_application_date', 'DB コメントは「※仲介粗利見込」（中古の表と共通のコメント）。（推定）注文では建物申込日。ほぼ空', '改修', '2.2.331', NOW()),
  ('master_data', 'contract_planned_date', '（推定）契約予定日。⚠️ 文字列 "undefined" が多数入っている（画面の不具合の名残）', '推論', '2.2.331', NOW()),
  ('master_data', 'contract_land_agreement_date', '土地の契約日', '推論', '2.2.331', NOW()),
  ('master_data', 'contract_building_agreement_date', '建物の契約日', '推論', '2.2.331', NOW()),
  ('master_data', 'contract_application_fee_planned_date', '申込金の入金予定日', '推論', '2.2.331', NOW()),
  ('master_data', 'contract_payment_planned_date', '入金予定日', '推論', '2.2.331', NOW()),
  ('master_data', 'contraction_contract_price', '契約金額（会社実績の中古では粗利額として読む）', '改修', '2.2.331', NOW()),
  ('master_data', 'contraction_estimate_number', '契約時の見積番号', '推論', '2.2.331', NOW()),
  ('master_data', 'contraction_funding_plan_number', '契約時の資金計画番号', '推論', '2.2.331', NOW()),
  ('master_data', 'contraction_purchase_order_issued_date', '契約時の発注日', '推論', '2.2.331', NOW()),
  ('master_data', 'additional_contraction_contract_price', '追加契約の金額', '推論', '2.2.331', NOW()),
  ('master_data', 'additional_contraction_estimate_number', '追加契約の見積番号', '推論', '2.2.331', NOW()),
  ('master_data', 'additional_contraction_funding_plan_number', '追加契約の資金計画番号', '推論', '2.2.331', NOW()),
  ('master_data', 'additional_contraction_purchase_order_issued_date', '追加契約の発注日', '推論', '2.2.331', NOW()),
  ('master_data', 'handover_contract_price', '引渡時の金額', '推論', '2.2.331', NOW()),
  ('master_data', 'handover_estimate_number', '引渡時の見積番号', '推論', '2.2.331', NOW()),
  ('master_data', 'handover_funding_plan_number', '引渡時の資金計画番号', '推論', '2.2.331', NOW()),
  ('master_data', 'handover_purchase_order_issued_date', '引渡時の発注日', '推論', '2.2.331', NOW()),
  ('master_data', 'customer_mortgage_examinations_status', '住宅ローン審査の状態', '推論', '2.2.331', NOW()),
  ('master_data', 'customer_mortgage_examinations_application_date', '住宅ローン審査の申込日', '推論', '2.2.331', NOW()),
  ('master_data', 'customer_mortgage_examinations_proposal_date', '住宅ローン審査の提案日', '推論', '2.2.331', NOW()),
  ('master_data', 'customer_mortgage_examinations_bank_name', '審査の金融機関', '推論', '2.2.331', NOW()),
  ('master_data', 'customer_mortgage_examinations_desired_loan_amount', '希望借入額', '推論', '2.2.331', NOW()),
  ('master_data', 'memo_developer_application_company', 'メモ（開発申請の会社）', '推論', '2.2.331', NOW()),
  ('master_data', 'memo_lawyer', 'メモ（司法書士）', '推論', '2.2.331', NOW()),
  ('master_data', 'memo_fire_insurance', 'メモ（火災保険）', '推論', '2.2.331', NOW()),
  ('master_data', 'memo_site_survey', 'メモ（現地調査）', '推論', '2.2.331', NOW()),
  ('master_data', 'memo_ground_survey', 'メモ（地盤調査）', '推論', '2.2.331', NOW()),
  ('master_data', 'memo_other_related_person', '架電用メモ（列名は「その他関係者メモ」だが架電のメモとして使う）', '改修', '2.2.331', NOW()),
  ('master_data', 'competitor_lost_contract_date', '解約発生日', '改修', '2.2.331', NOW()),
  ('master_data', 'competitors_text', '競合リスト（検討中の他社）', '改修', '2.2.331', NOW()),
  ('master_data', 'competitor_name', '競合負けの相手（契約した他社）', '改修', '2.2.331', NOW()),
  ('master_data', 'competitor', '（推定）PGクラウドの競合。ほぼ空', '推論', '2.2.331', NOW()),
  ('master_data', 'competitor_lost_contract_reason', '失注（競合負け）の理由', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_desired_floor', '新築計画（新築平屋 / 新築2階建て / 建て替え… など）', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_desired_period', '入居時期', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_desired_estate', '土地の状況', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_desired_order', '（推定）注文住宅を選ぶ理由など。ほぼ空（建築動機と同じ選択肢の値が少し入っている）', '推論', '2.2.331', NOW()),
  ('master_data', 'call_status', '架電状況（call_status 表の status。未通電 / 継続 / 架電停止 / 来場アポ など）', '改修', '2.2.331', NOW()),
  ('master_data', 'khg_id', '（推定）KHG の会員・反響の番号。4〜6桁の数字が入る', '推論', '2.2.331', NOW()),
  ('master_data', 'desired_pref', '希望の県。全件空', '推論', '2.2.331', NOW()),
  ('master_data', 'show_dashboard', '1 = 表示 / 0 = ゴミ箱（顧客DB の trash）。集計は 1 だけを数える', '改修', '2.2.331', NOW()),
  ('master_data', 'rank_period', 'ランクの見込み時期（契約見込み月。例 2026/12）', '改修', '2.2.331', NOW()),
  ('master_data', 'step_migration_item_catalog', '資料送付日（商談ステップ「資料送付」）', '改修', '2.2.331', NOW()),
  ('master_data', 'hp_campaign', 'HP のキャンペーン名（キャンペーンフォームからの反響。入っていれば HP 反響として数える）', '改修', '2.2.331', NOW()),
  ('master_data', 'reserved_interview', '来場予約日（未来場・来場キャンセルの判定に使う）', '改修', '2.2.331', NOW()),
  ('master_data', 'cancel_status', '来場キャンセルの理由（不明 / 0次面談でお断り / 急用 など）', '改修', '2.2.331', NOW()),
  ('master_data', 'k_snap', 'K-SNAP の登録コード（information_k-snap.php が k-snap_customer と一緒に入れる）。⚠️ 値を外に出さない', '改修', '2.2.331', NOW()),
  ('master_data', 'rank_steps', 'ランクの判定項目（事前審査提出・LINE等で連絡可 などのチェック。JSON 配列の文字列）', '改修', '2.2.331', NOW()),
  ('master_data', 'lat_lng', '住所から取った緯度経度（customer_address.php が入れる。取れないときは「取得不可」）。地図画面で使う', '改修', '2.2.331', NOW()),
  ('master_data', 'ice_world', 'ぶるぶるアイスワールドの利用予約日時（calendar/IceWorld.tsx、① ice_world.php）', '改修', '2.2.331', NOW()),
  ('master_data', 'call_log', '架電回数（数値の文字列）。⚠️ 架電の記録そのものは call_sheet.call_log', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_name_2', '氏名②', '改修', '2.2.331', NOW()),
  ('master_data', 'customer_contacts_name_kana_2', 'ふりがな②', '改修', '2.2.331', NOW()),
  ('master_data', 'planned_construction_site_2', '入居希望地②。注文では全件 NULL（建売・中古の表と同じ形にするための列）', '推論', '2.2.331', NOW()),
  ('master_data', 'planned_construction_site_3', '入居希望地③。注文では全件 NULL', '推論', '2.2.331', NOW()),
  ('master_data', 'sales_promotion_name_2', '販促媒体②。注文では全件 NULL', '推論', '2.2.331', NOW()),
  ('master_data', 'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y', 'DB コメントは中古の「2回目以降物件案内」。注文では全件 NULL', '推論', '2.2.331', NOW()),
  ('master_data', 'hotlead_id', 'ホットロード用ID', '改修', '2.2.331', NOW()),
  ('master_data', 'competitor_win_reason', '勝因。契約済みのとき必須', '改修', '2.2.331', NOW()),
  ('master_data', 'competitor_price_gap', '競合との価格差（万円）。入力値そのまま。契約済み=任意／失注=必須', '改修', '2.2.331', NOW()),
  ('master_data', 'competitor_sales_person', '競合の営業担当。任意', '改修', '2.2.331', NOW()),
  ('master_data', 'competitor_countermeasure', '今後の対策。競合負けのとき必須', '改修', '2.2.331', NOW()),
  ('master_data', 'competitor_campaign', '他社のキャンペーン。任意', '改修', '2.2.331', NOW()),
  ('master_data', 'memo_marketing', 'マーケ用メモ欄。面談シートの上部から入力する（架電用メモとは別）', '改修', '2.2.331', NOW()),
  ('master_data', 'next_action_date', '次回アクション日（商談ステップの最新の予定日。v2.2.175〜。毎日の行動で使う）', '改修', '2.2.331', NOW()),
  ('master_data', 'delete_dashboard', '1 = 個人情報削除で削除済み（v2.2.229）。顧客DB に出さない。⚠️ show_dashboard（ゴミ箱）とは別', '改修', '2.2.331', NOW()),
  ('master_data', 'portal_flag', 'ポータルサイトからの反響なら1（v2.2.281）', '改修', '2.2.331', NOW()),
  ('master_data', 'portal_site', 'ポータルサイト名（SUUMO など。v2.2.281）', '改修', '2.2.331', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- master_data_kaeru：建売の顧客
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('master_data_kaeru', '建売の顧客', 'spec', '建売（かえるホーム）の顧客台帳。1行＝顧客1人（id が顧客ID）。注文の master_data と同じ系統の列（元は PG CLOUD の書き出しの列名）。
書くもの：反響一覧（ListKaeru.tsx）の取り込み（① list_kaeru_sync.php・② features/list/save.ts）、顧客の編集（InformationEditKaeru.tsx → information_spec_add／update・② information/save.ts）、商談ステップ（② interviewKpi.ts の SPEC_MAP）、ランク・名寄せ・個人情報削除（privacy.ts）、紹介・アンバサダーの取り込み（inquirySync.ts）、住所の経緯度（customer_address.php）。
読むもの：顧客DB（DatabaseKaeru.tsx・database/list.ts）、販促媒体別・店舗別の集計（CustomerKaeru・ShopKaeru・customerTrend・shopTrend）、地図、物件DB、要確認（dailyAction.ts）、日報など。
⚠️ 同じ step_migration_item_* でも注文と意味が違う列がある（01J82Z5F1RR18… は注文＝契約日／建売＝申込日。建売の契約は 01JP74NGRTT95…）。⚠️ DB のコメントより interviewKpi.ts の対応表が正。
⚠️ 書ける列は information/masterDataColumns.ts（元は ① core/allowed_columns.php）で絞る。注文にしか無い列（勝因・敗因の5列・url_params など）を送ると保存が失敗する。
⚠️ in_charge_store は「鹿児島1係」のような係名。category は「建売」と「spec」の表記が混在する（一覧はテーブル単位なので絞りに使わない）。', '改修', '2.2.331', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'master_data_kaeru' AND column_name NOT IN ('no', 'id', 'date', 'customer_contacts_name', 'in_charge_store', 'in_charge_user', 'reaction_date', 'first_interviewed_date', 'full_address', 'sales_promotion_name', 'awareness_media', 'status', 'category', 'has_owned_land', 'customer_contacts_name_kana', 'customer_tags', 'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM', 'customized_input_01J95TC6KEES87F0YXH29AJP7K', 'customized_input_01JRCT12N9X24PCQ5QZPAYKB93', 'customized_input_01JRF9CZSW65A151WR30NA4PB3', 'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN', 'customized_input_01JSE7H4MQES619NBWX6PQDFRH', 'customized_input_01JSE7RNV3VK78YC2GYAG0554D', 'customer_contacts_phone_number', 'customer_contacts_mobile_phone_number', 'customer_contacts_email', 'line_id', 'customer_contacts_gender', 'customer_contacts_birth_date', 'current_age', 'current_age_date', 'customer_contacts_employment_type', 'customer_contacts_employer_name', 'customer_contacts_employer_address', 'customer_contacts_years_of_service', 'customer_contacts_annual_income', 'customer_contacts_count', 'elementary_school_id', 'junior_high_school_id', 'postal_code', 'extra_address_info', 'current_contract_type', 'current_utility_costs', 'current_rent', 'budget', 'land_budget', 'desired_purchase_date', 'repayment_years', 'bonus_repayment_amount', 'current_loan_status', 'remarks', 'brand', 'first_interviewed_user', 'last_action_step_migration_item_name', 'last_action_step_migration_item_date', 'upcoming_date', 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99', 'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z', 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7', 'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN', 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0', 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR', 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG', 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW', 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA', 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG', 'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22', 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV', 'introduction_person_name', 'introduction_person_category', 'introduction_date', 'created_by_name', 'updated_by_name', 'created_at', 'updated_at', 'customer_contacts_preferred_method_of_contact', 'customer_contacts_preferred_contact_time', 'customer_contacts_holiday_list', 'customer_contacts_commute', 'customer_contacts_homecoming_time', 'customer_contacts_parents_place_info', 'email_subscription_status', 'monthly_repayment_amount', 'self_budget', 'budget_reason', 'desired_purchase_date_reason', 'current_loan_balance', 'current_monthly_repayment_amount', 'house_hunting_motivation', 'discovered_reason_name', 'inquiry_reason', 'desired_property_category2', 'desired_elementary_school1', 'desired_elementary_school2', 'desired_elementary_school3', 'desired_junior_high_school1', 'desired_junior_high_school2', 'desired_junior_high_school3', 'desired_land_area', 'desired_occupancy_area', 'desired_area1_postal_code', 'desired_area1_address', 'desired_area2_postal_code', 'desired_area2_address', 'desired_area3_postal_code', 'desired_area3_address', 'desired_nearby_station1_line_name', 'desired_nearby_station1_name', 'desired_nearby_station1_distance', 'desired_nearby_station2_line_name', 'desired_nearby_station2_name', 'desired_nearby_station2_distance', 'desired_nearby_station3_line_name', 'desired_nearby_station3_name', 'desired_nearby_station3_distance', 'desired_area_reason', 'desired_floor', 'desired_layout_rooms_number', 'desired_layout_rooms_arrangement', 'desired_parking_number', 'desired_age_of_construction_max', 'desired_has_solar_power', 'planned_construction_site', 'contracted_property_id', 'contract_land_application_date', 'contract_building_application_date', 'contract_planned_date', 'contract_land_agreement_date', 'contract_building_agreement_date', 'contract_application_fee_planned_date', 'contract_payment_planned_date', 'contraction_contract_price', 'contraction_estimate_number', 'contraction_funding_plan_number', 'contraction_purchase_order_issued_date', 'additional_contraction_contract_price', 'additional_contraction_estimate_number', 'additional_contraction_funding_plan_number', 'additional_contraction_purchase_order_issued_date', 'handover_contract_price', 'handover_estimate_number', 'handover_funding_plan_number', 'handover_purchase_order_issued_date', 'customer_mortgage_examinations_status', 'customer_mortgage_examinations_application_date', 'customer_mortgage_examinations_proposal_date', 'customer_mortgage_examinations_bank_name', 'customer_mortgage_examinations_desired_loan_amount', 'memo_developer_application_company', 'memo_lawyer', 'memo_fire_insurance', 'memo_site_survey', 'memo_ground_survey', 'memo_other_related_person', 'competitor_lost_contract_date', 'competitors_text', 'competitor_name', 'competitor', 'competitor_lost_contract_reason', 'customer_desired_floor', 'customer_desired_period', 'customer_desired_estate', 'customer_desired_order', 'call_status', 'khg_id', 'desired_pref', 'show_dashboard', 'rank_period', 'step_migration_item_catalog', 'hp_campaign', 'reserved_interview', 'cancel_status', 'property_name', 'property_tour_name', 'property_contract_name', 'lat_lng', 'integration', 'call_log', 'customer_contacts_name_2', 'customer_contacts_name_kana_2', 'planned_construction_site_2', 'planned_construction_site_3', 'sales_promotion_name_2', 'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y', 'memo_marketing', 'next_action_date', 'landing_params', 'delete_dashboard', 'portal_flag', 'portal_site');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('master_data_kaeru', 'no', '連番（自動採番）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'id', '顧客ID。反響の取り込みで作る。⚠️ 反響（inquiry_customer_kaeru.pg_id）・call_sheet・interview_sheet・master_data_log がこの値で結ぶ', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'date', '（推定）PG CLOUD 時代の登録日', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_name', '氏名①（お客様名）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'in_charge_store', '担当店舗（係名。例 鹿児島1係・宮崎係）。shop_list の division = 建売分譲事業 の shop', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'in_charge_user', '担当営業。未設定のときは「<店舗> 管理」', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'reaction_date', '（推定）PG CLOUD 時代の反響日。⚠️ いまの集計は反響取得日（step_migration_item_01J82Z5F13B6…）を使う', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'first_interviewed_date', '（推定）PG CLOUD 時代の初回面談日', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'full_address', '住所①', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'sales_promotion_name', '販促媒体①（反響媒体）。⚠️ medium_kaeru の媒体名が正（別名は customerKaeruUtils.ts の normalizeMedium が寄せる）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'awareness_media', '認知媒体（当社を知ったきっかけ。カンマ区切りの複数選択。v2.2.325）。反響一覧の取込で入る（ポータルはポータル名、HP 反響は「知ったきっかけ」）。顧客情報の「認知媒体」で直す', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'status', '追客の状況（例 追客中・追客終了・接触（通話・返信）・来店あり・契約済み・未設定）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'category', '事業区分。「建売」と「spec」が混在', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'has_owned_land', '土地の有無', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_name_kana', 'ふりがな①', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_tags', '顧客タグ', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM', '顧客ランク（Sランク〜Hランク）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customized_input_01J95TC6KEES87F0YXH29AJP7K', 'DB のコメントは「購入可能時期」。⚠️ 建売の画面は購入可能時期に 01JSE7RNV3… を使う。注文では面談時アンケート（fundingPlan の k_worry）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customized_input_01JRCT12N9X24PCQ5QZPAYKB93', '集客イベント（analysis/columns.ts）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customized_input_01JRF9CZSW65A151WR30NA4PB3', '他決理由（詳細な失注理由。lostList.ts・competitor.ts）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN', '重視項目', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customized_input_01JSE7H4MQES619NBWX6PQDFRH', '敗因（負けた理由の自由記述。informationUtils.ts の LOSE_REASON_KEY）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customized_input_01JSE7RNV3VK78YC2GYAG0554D', '購入可能時期（建売の顧客の編集の欄。注文では契約スケジュール）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_phone_number', '電話番号①', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_mobile_phone_number', '電話番号②（携帯）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_email', 'メールアドレス①', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'line_id', 'LINE ID', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_gender', '性別', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_birth_date', '生年月日', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'current_age', '現在の年齢（歳）。current_age_date の時点の値（v2.2.331）。master_data と同じ意味。⚠️ 建売では今は生年月日から入れたものだけ（一度だけ流した SQL）。建売の顧客情報（InformationEditKaeru.tsx）はまだ使っていない', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'current_age_date', 'current_age がその年齢だった日（v2.2.331）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_employment_type', '雇用形態', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_employer_name', '勤務先名', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_employer_address', '勤務先住所', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_years_of_service', '勤続年数', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_annual_income', '年収', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_count', '（推定）家族の人数', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'elementary_school_id', '（推定）小学校区', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'junior_high_school_id', '（推定）中学校区', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'postal_code', '郵便番号', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'extra_address_info', 'メールアドレス②（⚠️ 列名は住所の補足だが、メールの2つ目に使っている）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'current_contract_type', '現居契約形態', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'current_utility_costs', '現居光熱費', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'current_rent', '現居家賃', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'budget', '予算総額', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'land_budget', '土地予算', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_purchase_date', '希望購入時期', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'repayment_years', '返済希望年数', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'bonus_repayment_amount', 'ボーナス返済額', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'current_loan_status', '今の借入の状況', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'remarks', '備考。反響の取り込みで反響の内容が入る', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'brand', 'ブランド（例 国分ハウジング。ほとんど空）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'first_interviewed_user', '担当営業を変えたときの変更前の担当（顧客の編集が入れる）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'last_action_step_migration_item_name', '店舗管理への変更理由（担当を「<店舗> 管理」に変えたときに選ぶ。失注・計画中止・連絡不能など）。⚠️ 列名と中身が違う', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'last_action_step_migration_item_date', '（推定）PG CLOUD 時代の最後の商談ステップの日付', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'upcoming_date', '（推定）PG CLOUD 時代の次の予定日', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99', '反響取得日（登録日）。反響一覧・集計の「反響」の月はこの日付', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z', '接触（通話・返信）の日', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7', '初回面談（来場）の日', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN', 'DB のコメントは「LINEグループ作成」。⚠️ 建売の商談ステップからは入らない（ほぼ空）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0', '仲介契約の日', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR', '事前審査（顧客の編集では「ローン事前承認済み」）の日', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG', '物件案内の日（反響一覧の上の集計の tour）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW', '自社契約の日。⚠️ 建売の「契約」はこれ（注文では使わない列）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA', '2回目以降面談の日', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG', '申し込みの日。⚠️ 注文では契約日。建売で契約として数えない', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22', 'DB のコメントは「次回アクション予定」。⚠️ 建売の商談ステップからは入らない', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV', '事前取得（現金確認含む）の日（顧客の編集の欄）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'introduction_person_name', '紹介者の名前（お友達紹介）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'introduction_person_category', '紹介者の区分', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'introduction_date', '紹介日', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'created_by_name', '作成者', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'updated_by_name', '最終更新者', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'created_at', '作成日時（text）', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'updated_at', '更新日時（text）', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_preferred_method_of_contact', '希望の連絡方法', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_preferred_contact_time', '希望の連絡時間帯', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_holiday_list', '休日', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_commute', '通勤', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_homecoming_time', '帰宅時間', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_parents_place_info', '実家の情報', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'email_subscription_status', 'メール配信の可否', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'monthly_repayment_amount', '月々支払予算', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'self_budget', '自己資金', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'budget_reason', '予算の理由', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_purchase_date_reason', '購入時期の理由', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'current_loan_balance', '負債総額', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'current_monthly_repayment_amount', '今の借入の月々返済額', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'house_hunting_motivation', '住まい探しの動機', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'discovered_reason_name', '知ったきっかけ', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'inquiry_reason', '問い合わせのきっかけ', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_property_category2', '希望の物件種別', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_elementary_school1', '希望の小学校①', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_elementary_school2', '希望の小学校②', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_elementary_school3', '希望の小学校③', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_junior_high_school1', '希望の中学校①', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_junior_high_school2', '希望の中学校②', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_junior_high_school3', '希望の中学校③', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_land_area', '希望土地面積', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_occupancy_area', '希望の居住面積', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_area1_postal_code', '希望エリア①の郵便番号', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_area1_address', '希望エリア①', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_area2_postal_code', '希望エリア②の郵便番号', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_area2_address', '希望エリア②', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_area3_postal_code', '希望エリア③の郵便番号', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_area3_address', '希望エリア③', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_nearby_station1_line_name', '希望の最寄り駅①の路線', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_nearby_station1_name', '希望の最寄り駅①', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_nearby_station1_distance', '希望の最寄り駅①までの距離', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_nearby_station2_line_name', '希望の最寄り駅②の路線', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_nearby_station2_name', '希望の最寄り駅②', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_nearby_station2_distance', '希望の最寄り駅②までの距離', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_nearby_station3_line_name', '希望の最寄り駅③の路線', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_nearby_station3_name', '希望の最寄り駅③', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_nearby_station3_distance', '希望の最寄り駅③までの距離', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_area_reason', '希望エリアの理由', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_floor', '希望の階数', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_layout_rooms_number', '希望の部屋数', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_layout_rooms_arrangement', '希望の間取り', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_parking_number', '希望の駐車台数', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_age_of_construction_max', '許容する築年数の上限', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_has_solar_power', '太陽光の希望', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'planned_construction_site', '入居希望地①（物件マッチングメールの条件）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'contracted_property_id', '（推定）契約した物件の ID', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'contract_land_application_date', 'DB のコメントは「リフォーム粗利見込」。⚠️ 建売では空（中古と同じコメントが付いている）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'contract_building_application_date', 'DB のコメントは「仲介粗利見込」。⚠️ 建売ではほぼ使っていない（推定）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'contract_planned_date', '契約予定日', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'contract_land_agreement_date', '土地の契約日', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'contract_building_agreement_date', '建物の契約日', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'contract_application_fee_planned_date', '申込金の予定日', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'contract_payment_planned_date', '支払いの予定日', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'contraction_contract_price', '契約金額', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'contraction_estimate_number', '契約時の見積番号', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'contraction_funding_plan_number', '契約時の資金計画番号', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'contraction_purchase_order_issued_date', '契約時の発注日', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'additional_contraction_contract_price', '追加契約の金額', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'additional_contraction_estimate_number', '追加契約の見積番号', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'additional_contraction_funding_plan_number', '追加契約の資金計画番号', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'additional_contraction_purchase_order_issued_date', '追加契約の発注日', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'handover_contract_price', '引渡時の金額', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'handover_estimate_number', '引渡時の見積番号', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'handover_funding_plan_number', '引渡時の資金計画番号', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'handover_purchase_order_issued_date', '引渡時の発注日', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_mortgage_examinations_status', '住宅ローン審査の状況', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_mortgage_examinations_application_date', '住宅ローン審査の申込日', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_mortgage_examinations_proposal_date', '住宅ローンの提案日', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_mortgage_examinations_bank_name', '住宅ローンの銀行', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_mortgage_examinations_desired_loan_amount', '希望借入額', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'memo_developer_application_company', 'メモ（開発申請の会社）', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'memo_lawyer', 'メモ（司法書士）', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'memo_fire_insurance', 'メモ（火災保険）', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'memo_site_survey', 'メモ（現地調査）', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'memo_ground_survey', 'メモ（地盤調査）', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'memo_other_related_person', 'メモ（その他の関係者）', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'competitor_lost_contract_date', '解約発生日（ステータスが「解約」のときに入れる。TableStatus.tsx）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'competitors_text', '競合の会社（顧客の編集の「競合情報」。カンマ区切り）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'competitor_name', '他決した会社', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'competitor', '競合の有無・内容', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'competitor_lost_contract_reason', 'DB のコメントは「解約発生日」。⚠️ 画面の解約発生日は competitor_lost_contract_date に入る。この列の今の使い道は（推定）他決・解約の理由', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_desired_floor', '新築計画', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_desired_period', '入居希望時期', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_desired_estate', '土地の状況', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_desired_order', '（推定）注文住宅の希望', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'call_status', '架電状況（例 架電停止・未通電・継続・来場済み）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'khg_id', '（推定）グループ共通の顧客ID。ほぼ空', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'desired_pref', '希望の県', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'show_dashboard', '集計に数えるか。1＝表示・0＝非表示（ゴミ箱）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'rank_period', '契約見込み月（顧客ランクの横の年月）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'step_migration_item_catalog', '資料送付の日（建売では空）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'hp_campaign', 'ホームページのキャンペーン名（反響から引き継ぐ。例 資料請求・会員登録・先取物件）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'reserved_interview', '来場予約の日（反響から引き継ぐ）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'cancel_status', 'キャンセルの扱い（要確認の「キャンセル」に出すか。空でないと出さない）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'property_name', '問い合わせ物件（カンマ区切り。物件DB の物件名）。物件DB の反響状況がこれで結ぶ', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'property_tour_name', '案内した物件', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'property_contract_name', '契約した物件', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'lat_lng', '住所の経緯度（「緯度,経度」か「取得不可」）。customer_address.php が入れる。地図が読む', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'integration', '名寄せ済みの印（1＝名寄せした）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'call_log', '架電回数（顧客の編集の保存で数を入れる）。⚠️ 架電の記録の本体は call_sheet.call_log（JSON 配列）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_name_2', '氏名②', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'customer_contacts_name_kana_2', 'ふりがな②', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'planned_construction_site_2', '入居希望地②', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'planned_construction_site_3', '入居希望地③', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'sales_promotion_name_2', '販促媒体②', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y', '（推定）建売では使っていない（中古では2回目以降物件案内）', '推論', '2.2.331', NOW()),
  ('master_data_kaeru', 'memo_marketing', 'マーケ用メモ。面談シートの上部から入力する（架電用メモとは別）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'next_action_date', '次回アクション日（商談ステップの最新の予定日。⚠️ この列だけ一番新しい日付が入る）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'landing_params', '反響から引き継いだ流入の情報（khg_vid など。v2.2.205）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'delete_dashboard', '個人情報削除の印。1＝削除済み（伏せ字にした顧客。集計には数える。v2.2.229）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'portal_flag', 'ポータルサイトからの反響なら1（v2.2.281。② list/portal.ts が取り込みのときに立てる）', '改修', '2.2.331', NOW()),
  ('master_data_kaeru', 'portal_site', 'ポータルサイト名（SUUMO・HOME''S・athome・ALLGRIT。v2.2.281）', '改修', '2.2.331', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- master_data_resale：中古リノベの顧客
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('master_data_resale', '中古リノベの顧客', 'used', '中古リノベ（国分ハウジンググループ中古住宅専門店）の顧客台帳。1行＝顧客1人（id が顧客ID）。注文の master_data・建売の master_data_kaeru と同じ系統の列。
書くもの：反響一覧（ListResale.tsx）の取り込み（① list_resale_sync.php・② features/list/save.ts）、顧客の編集（InformationEditResale.tsx → information_used_add／update・② information/save.ts）、商談ステップ（② interviewKpi.ts の RESALE_MAP）、架電キュー（② callq/usedQueue.ts）、名寄せ・個人情報削除、紹介・アンバサダーの取り込み（inquirySync.ts）、住所の経緯度（customer_address.php）。
読むもの：顧客DB（DatabaseResale.tsx）、店舗別の集計（shopTrend）、地図、物件DB（中古住宅専門店の物件）、要確認（dailyAction.ts）、日報など。
⚠️⚠️ in_charge_store に店舗名ではなく取引区分（買い:中古リノベ／売り:ポータル／買い:ポータル）が入る。商談ステップの列の意味も取引区分で変わる（下の列の説明）。
⚠️ 同じ列名でも注文・建売と中身が違う列がある（contract_land_application_date＝リフォーム粗利見込 など）。⚠️ DB のコメントより interviewKpi.ts の対応表が正。
⚠️ landing_params・portal_flag・portal_site は中古には無い（建売と注文だけ）。', '改修', '2.2.331', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'master_data_resale' AND column_name NOT IN ('no', 'id', 'date', 'customer_contacts_name', 'in_charge_store', 'in_charge_user', 'reaction_date', 'first_interviewed_date', 'full_address', 'sales_promotion_name', 'awareness_media', 'status', 'category', 'has_owned_land', 'customer_contacts_name_kana', 'customer_tags', 'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM', 'customized_input_01J95TC6KEES87F0YXH29AJP7K', 'customized_input_01JRCT12N9X24PCQ5QZPAYKB93', 'customized_input_01JRF9CZSW65A151WR30NA4PB3', 'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN', 'customized_input_01JSE7H4MQES619NBWX6PQDFRH', 'customized_input_01JSE7RNV3VK78YC2GYAG0554D', 'customer_contacts_phone_number', 'customer_contacts_mobile_phone_number', 'customer_contacts_email', 'line_id', 'customer_contacts_gender', 'customer_contacts_birth_date', 'current_age', 'current_age_date', 'customer_contacts_employment_type', 'customer_contacts_employer_name', 'customer_contacts_employer_address', 'customer_contacts_years_of_service', 'customer_contacts_annual_income', 'customer_contacts_count', 'elementary_school_id', 'junior_high_school_id', 'postal_code', 'extra_address_info', 'current_contract_type', 'current_utility_costs', 'current_rent', 'budget', 'land_budget', 'desired_purchase_date', 'repayment_years', 'bonus_repayment_amount', 'current_loan_status', 'remarks', 'brand', 'first_interviewed_user', 'last_action_step_migration_item_name', 'last_action_step_migration_item_date', 'upcoming_date', 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99', 'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z', 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7', 'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN', 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0', 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR', 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG', 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW', 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA', 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG', 'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22', 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV', 'introduction_person_name', 'introduction_person_category', 'introduction_date', 'created_by_name', 'updated_by_name', 'created_at', 'updated_at', 'customer_contacts_preferred_method_of_contact', 'customer_contacts_preferred_contact_time', 'customer_contacts_holiday_list', 'customer_contacts_commute', 'customer_contacts_homecoming_time', 'customer_contacts_parents_place_info', 'email_subscription_status', 'monthly_repayment_amount', 'self_budget', 'budget_reason', 'desired_purchase_date_reason', 'current_loan_balance', 'current_monthly_repayment_amount', 'house_hunting_motivation', 'discovered_reason_name', 'inquiry_reason', 'desired_property_category2', 'desired_elementary_school1', 'desired_elementary_school2', 'desired_elementary_school3', 'desired_junior_high_school1', 'desired_junior_high_school2', 'desired_junior_high_school3', 'desired_land_area', 'desired_occupancy_area', 'desired_area1_postal_code', 'desired_area1_address', 'desired_area2_postal_code', 'desired_area2_address', 'desired_area3_postal_code', 'desired_area3_address', 'desired_nearby_station1_line_name', 'desired_nearby_station1_name', 'desired_nearby_station1_distance', 'desired_nearby_station2_line_name', 'desired_nearby_station2_name', 'desired_nearby_station2_distance', 'desired_nearby_station3_line_name', 'desired_nearby_station3_name', 'desired_nearby_station3_distance', 'desired_area_reason', 'desired_floor', 'desired_layout_rooms_number', 'desired_layout_rooms_arrangement', 'desired_parking_number', 'desired_age_of_construction_max', 'desired_has_solar_power', 'planned_construction_site', 'contracted_property_id', 'contract_land_application_date', 'contract_building_application_date', 'contract_planned_date', 'contract_land_agreement_date', 'contract_building_agreement_date', 'contract_application_fee_planned_date', 'contract_payment_planned_date', 'contraction_contract_price', 'contraction_estimate_number', 'contraction_funding_plan_number', 'contraction_purchase_order_issued_date', 'additional_contraction_contract_price', 'additional_contraction_estimate_number', 'additional_contraction_funding_plan_number', 'additional_contraction_purchase_order_issued_date', 'handover_contract_price', 'handover_estimate_number', 'handover_funding_plan_number', 'handover_purchase_order_issued_date', 'customer_mortgage_examinations_status', 'customer_mortgage_examinations_application_date', 'customer_mortgage_examinations_proposal_date', 'customer_mortgage_examinations_bank_name', 'customer_mortgage_examinations_desired_loan_amount', 'memo_developer_application_company', 'memo_lawyer', 'memo_fire_insurance', 'memo_site_survey', 'memo_ground_survey', 'memo_other_related_person', 'competitor_lost_contract_date', 'competitors_text', 'competitor_name', 'competitor', 'competitor_lost_contract_reason', 'customer_desired_floor', 'customer_desired_period', 'customer_desired_estate', 'customer_desired_order', 'call_status', 'khg_id', 'desired_pref', 'show_dashboard', 'rank_period', 'step_migration_item_catalog', 'hp_campaign', 'reserved_interview', 'cancel_status', 'property_name', 'property_tour_name', 'lat_lng', 'integration', 'call_log', 'property_contract_name', 'customer_contacts_name_2', 'customer_contacts_name_kana_2', 'planned_construction_site_2', 'planned_construction_site_3', 'sales_promotion_name_2', 'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y', 'memo_marketing', 'next_action_date', 'delete_dashboard');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('master_data_resale', 'no', '連番（自動採番）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'id', '顧客ID。反響の取り込みで作る。⚠️ 反響（inquiry_customer_kaeru.pg_id）・call_sheet・interview_sheet・master_data_log がこの値で結ぶ', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'date', '（推定）PG CLOUD 時代の登録日', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_name', '氏名①（お客様名）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'in_charge_store', '⚠️ 店舗名ではなく取引区分（買い:中古リノベ／売り:ポータル／買い:ポータル）。商談ステップの対応表（interviewKpi.ts の RESALE_MAP）がこれで切り替わる。空の行は商談ステップの日付が入らない', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'in_charge_user', '担当営業。未設定のときは「<取引区分> 管理」', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'reaction_date', '（推定）PG CLOUD 時代の反響日。⚠️ いまの集計は反響取得日（step_migration_item_01J82Z5F13B6…）を使う', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'first_interviewed_date', '（推定）PG CLOUD 時代の初回面談日', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'full_address', '住所①', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'sales_promotion_name', '販促媒体①（反響媒体）。medium_resale の媒体名', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'awareness_media', '認知媒体（カンマ区切り。v2.2.325）。⚠️ 中古は今は使わない（書き込みを許す列の一覧が3テーブル共通のため列だけある）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'status', '顧客の状況（例 見込み・契約済み・失注・会社管理・重複）。新規の既定は「見込み」', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'category', '取引区分（買い:中古リノベ／売り:ポータル／買い:ポータル）。古い行は「used」や「売：-」「買：-」のような旧システムの区分のまま', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'has_owned_land', '土地の有無', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_name_kana', 'ふりがな①', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_tags', '顧客タグ', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM', '顧客ランク（Sランク〜Hランク）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customized_input_01J95TC6KEES87F0YXH29AJP7K', '自由記載（中古の顧客の編集の欄）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customized_input_01JRCT12N9X24PCQ5QZPAYKB93', '集客イベント（analysis/columns.ts）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customized_input_01JRF9CZSW65A151WR30NA4PB3', '他決理由（詳細な失注理由。lostList.ts・competitor.ts）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN', '重視項目', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customized_input_01JSE7H4MQES619NBWX6PQDFRH', '敗因（負けた理由の自由記述。informationUtils.ts の LOSE_REASON_KEY）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customized_input_01JSE7RNV3VK78YC2GYAG0554D', '購入可能時期（中古の顧客の編集の欄）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_phone_number', '電話番号①', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_mobile_phone_number', '電話番号②（携帯）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_email', 'メールアドレス①', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'line_id', 'LINE ID', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_gender', '性別', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_birth_date', '生年月日', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'current_age', '現在の年齢（歳）。current_age_date の時点の値（v2.2.331）。master_data と同じ意味。⚠️ 中古では今は生年月日から入れたものだけ（一度だけ流した SQL）。中古の顧客情報（InformationEditResale.tsx）はまだ使っていない', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'current_age_date', 'current_age がその年齢だった日（v2.2.331）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_employment_type', '雇用形態', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_employer_name', '勤務先名', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_employer_address', '勤務先住所', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_years_of_service', '勤続年数', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_annual_income', '年収', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_count', '（推定）家族の人数', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'elementary_school_id', '（推定）小学校区', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'junior_high_school_id', '（推定）中学校区', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'postal_code', '郵便番号', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'extra_address_info', 'メールアドレス②（⚠️ 列名は住所の補足だが、メールの2つ目に使っている）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'current_contract_type', '現居契約形態', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'current_utility_costs', '現居光熱費', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'current_rent', '現居家賃', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'budget', '予算総額', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'land_budget', '土地予算', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'desired_purchase_date', '希望購入時期', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'repayment_years', '返済希望年数', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'bonus_repayment_amount', 'ボーナス返済額', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'current_loan_status', '今の借入の状況', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'remarks', '備考。反響の取り込みで反響の内容が入る', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'brand', 'ブランド（ほとんど空）', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'first_interviewed_user', '担当営業を変えたときの変更前の担当（顧客の編集が入れる）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'last_action_step_migration_item_name', '店舗管理への変更理由（担当を「<店舗> 管理」に変えたときに選ぶ。失注・計画中止・連絡不能など）。⚠️ 列名と中身が違う', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'last_action_step_migration_item_date', '（推定）PG CLOUD 時代の最後の商談ステップの日付', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'upcoming_date', '（推定）PG CLOUD 時代の次の予定日', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99', '反響取得日（登録日）。反響一覧・集計の「反響」の月はこの日付', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z', 'DB のコメントは「通電」。⚠️ 中古の商談ステップからは入らない', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7', '初回来場（初回面談）の日。買い側', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN', '訪問査定の日。売り:ポータル（要確認・日報の appointment・地図の assess）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0', '媒介取得の日。売り:ポータル', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR', '事前審査の日。買い側', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG', '物件案内の日。買い側', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW', '売買契約の日。買い側', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA', '2回目以降面談の日。買い側（DB のコメントは「次回アポ」）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG', 'リフォーム契約の日。買い:中古リノベだけ', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22', '査定書提出の日。売り:ポータル', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV', '⚠️ 取引区分で意味が違う。買い側＝2回目以降物件案内／売り:ポータル＝査定アポの日', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'introduction_person_name', '紹介者の名前（お友達紹介）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'introduction_person_category', '紹介者の区分', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'introduction_date', '紹介日', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'created_by_name', '作成者', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'updated_by_name', '最終更新者', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'created_at', '作成日時（text）', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'updated_at', '更新日時（text）', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_preferred_method_of_contact', '希望の連絡方法', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_preferred_contact_time', '希望の連絡時間帯', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_holiday_list', '休日', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_commute', '通勤', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_homecoming_time', '帰宅時間', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_parents_place_info', '実家の情報', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'email_subscription_status', 'メール配信の可否', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'monthly_repayment_amount', '月々支払予算', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'self_budget', '自己資金', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'budget_reason', '予算の理由', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_purchase_date_reason', '購入時期の理由', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'current_loan_balance', '負債総額', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'current_monthly_repayment_amount', '今の借入の月々返済額', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'house_hunting_motivation', '住まい探しの動機', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'discovered_reason_name', '知ったきっかけ', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'inquiry_reason', '問い合わせのきっかけ', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'desired_property_category2', '希望の物件種別', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_elementary_school1', '希望の小学校①', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_elementary_school2', '希望の小学校②', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_elementary_school3', '希望の小学校③', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_junior_high_school1', '希望の中学校①', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_junior_high_school2', '希望の中学校②', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_junior_high_school3', '希望の中学校③', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_land_area', '希望土地面積', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'desired_occupancy_area', '希望の居住面積', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_area1_postal_code', '希望エリア①の郵便番号', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_area1_address', '希望エリア①', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'desired_area2_postal_code', '希望エリア②の郵便番号', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_area2_address', '希望エリア②', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_area3_postal_code', '希望エリア③の郵便番号', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_area3_address', '希望エリア③', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_nearby_station1_line_name', '希望の最寄り駅①の路線', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_nearby_station1_name', '希望の最寄り駅①', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_nearby_station1_distance', '希望の最寄り駅①までの距離', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_nearby_station2_line_name', '希望の最寄り駅②の路線', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_nearby_station2_name', '希望の最寄り駅②', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_nearby_station2_distance', '希望の最寄り駅②までの距離', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_nearby_station3_line_name', '希望の最寄り駅③の路線', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_nearby_station3_name', '希望の最寄り駅③', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_nearby_station3_distance', '希望の最寄り駅③までの距離', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_area_reason', '希望エリアの理由', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_floor', '希望の階数', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_layout_rooms_number', '希望の部屋数', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_layout_rooms_arrangement', '希望の間取り', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_parking_number', '希望の駐車台数', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_age_of_construction_max', '許容する築年数の上限', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_has_solar_power', '太陽光の希望', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'planned_construction_site', '入居希望地①', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'contracted_property_id', '（推定）契約した物件の ID', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'contract_land_application_date', 'リフォーム粗利見込（⚠️ 列名は土地の申込日だが中身は違う）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'contract_building_application_date', '仲介粗利見込（⚠️ 列名は建物の申込日だが中身は違う）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'contract_planned_date', '契約予定日', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'contract_land_agreement_date', '土地の契約日', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'contract_building_agreement_date', '建物の契約日', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'contract_application_fee_planned_date', '申込金の予定日', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'contract_payment_planned_date', '支払いの予定日', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'contraction_contract_price', '予算（⚠️ 列名は契約金額だが中身は違う）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'contraction_estimate_number', '契約時の見積番号', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'contraction_funding_plan_number', '契約時の資金計画番号', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'contraction_purchase_order_issued_date', '契約時の発注日', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'additional_contraction_contract_price', '予算詳細', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'additional_contraction_estimate_number', '追加契約の見積番号', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'additional_contraction_funding_plan_number', '追加契約の資金計画番号', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'additional_contraction_purchase_order_issued_date', '追加契約の発注日', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'handover_contract_price', '引渡時の金額', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'handover_estimate_number', '引渡時の見積番号', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'handover_funding_plan_number', '引渡時の資金計画番号', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'handover_purchase_order_issued_date', '引渡時の発注日', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'customer_mortgage_examinations_status', '住宅ローン審査の状況', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'customer_mortgage_examinations_application_date', '住宅ローン審査の申込日', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'customer_mortgage_examinations_proposal_date', '住宅ローンの提案日', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'customer_mortgage_examinations_bank_name', '住宅ローンの銀行', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'customer_mortgage_examinations_desired_loan_amount', '希望借入額', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'memo_developer_application_company', 'メモ（開発申請の会社）', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'memo_lawyer', 'メモ（司法書士）', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'memo_fire_insurance', 'メモ（火災保険）', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'memo_site_survey', 'メモ（現地調査）', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'memo_ground_survey', 'メモ（地盤調査）', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'memo_other_related_person', 'メモ（その他の関係者）', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'competitor_lost_contract_date', '解約発生日（ステータスが「解約」のときに入れる。TableStatus.tsx）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'competitors_text', '競合の会社（顧客の編集の「競合情報」。カンマ区切り）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'competitor_name', '他決した会社', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'competitor', '競合の有無・内容', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'competitor_lost_contract_reason', 'DB のコメントは「解約発生日」。⚠️ 画面の解約発生日は competitor_lost_contract_date に入る。この列の今の使い道は（推定）他決・解約の理由', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_desired_floor', '新築計画', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_desired_period', '入居希望時期', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_desired_estate', '土地の状況', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_desired_order', '（推定）注文住宅の希望', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'call_status', '架電状況（例 架電停止・未通電・継続・来場済み）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'khg_id', '（推定）グループ共通の顧客ID。ほぼ空', '推論', '2.2.331', NOW()),
  ('master_data_resale', 'desired_pref', '希望の県', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'show_dashboard', '集計に数えるか。1＝表示・0＝非表示（ゴミ箱）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'rank_period', '契約見込み月（顧客ランクの横の年月）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'step_migration_item_catalog', '資料送付の日（中古では空）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'hp_campaign', 'ホームページのキャンペーン名（反響から引き継ぐ。例 資料請求・会員登録・カエール）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'reserved_interview', '来場予約の日（反響から引き継ぐ）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'cancel_status', 'キャンセルの扱い（要確認の「キャンセル」に出すか。空でないと出さない）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'property_name', '問い合わせ物件（カンマ区切り。物件DB の中古住宅専門店の物件名）。物件DB の反響状況がこれで結ぶ', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'property_tour_name', '案内した物件', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'lat_lng', '住所の経緯度（「緯度,経度」か「取得不可」）。customer_address.php が入れる。地図が読む', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'integration', '名寄せ済みの印（1＝名寄せした）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'call_log', '架電回数（顧客の編集の保存と、② callq/usedQueue.ts が数を入れる）。⚠️ 架電の記録の本体は call_sheet.call_log（JSON 配列）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'property_contract_name', '契約した物件', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_name_2', '氏名②', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'customer_contacts_name_kana_2', 'ふりがな②', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'planned_construction_site_2', '入居希望地②', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'planned_construction_site_3', '入居希望地③', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'sales_promotion_name_2', '販促媒体②', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y', 'DB のコメントは「2回目以降物件案内」。⚠️ 画面は 01J95TGVT725CV… に入れるので、この列は空（使っていない）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'memo_marketing', 'マーケ用メモ。面談シートの上部から入力する（架電用メモとは別）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'next_action_date', '次回アクション日（商談ステップの最新の予定日。⚠️ この列だけ一番新しい日付が入る）', '改修', '2.2.331', NOW()),
  ('master_data_resale', 'delete_dashboard', '個人情報削除の印。1＝削除済み（伏せ字にした顧客。集計には数える。v2.2.229）', '改修', '2.2.331', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- inquiry_customer：反響一覧（注文住宅）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('inquiry_customer', '反響一覧（注文住宅）', 'order', '注文住宅の反響（問い合わせ・資料請求・来場予約）。1行が1件の反響。顧客DB（master_data）に取り込む前の受け皿。
書くところ（約40経路）
- ホームページのフォーム：② の campaign_form:entry・estimate・owners_house_reservation・kagosuma・kengakuCloud・housingBazar・memberEntry・myhomes・tochishinchaku（① に同名の予備）
- ポータル：① の portal/suumo_order.php・homes_order.php・townlife_order.php・allgrit_order.php（sync から）、pgh_order.php（GAS の資料請求メール）
- 更新：sync が inquiry_update（マイホームロボの ID・同期済み）、反響一覧の画面が list（担当店舗・担当営業・タグ・ブラックリスト・顧客DB への取り込み。features/list/save.ts）
読むところ：反響一覧（ListOrder.tsx。② の list）、分析（features/analysis）、日々の行動（dailyAction）、重複判定（inquiryDup。inquiry_dup_key を作る）、トラッキング（landing_params）など。
inquiry_id は媒体ごとの接頭辞＋元の ID（例 `suumo…`・`homes…`・`homes_reserve…`・`townlife…`・`allgrit…`・`form<日時>_<キャンペーンID>`・`pgh_hp_…`）。
⚠️ inquiry_id に UNIQUE キーが無い。書く側が既にあるかを SELECT してから入れる（INSERT IGNORE では防げない）。
⚠️ 既定値の無い NOT NULL の列が42列ある。INSERT では全部埋める（campaignForm/entry.ts の NOT_NULL_COLUMNS）。sync・delete_flag は数（空文字は不可）。
⚠️ 反響日（inquiry_date）は `YYYY/MM/DD`。ハイフンで入れるとメニューの未同期の数に出ない。
建売は inquiry_customer_kaeru、中古は inquiry_customer_resale（形はほぼ同じ）。', '改修', '2.2.331', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'inquiry_customer' AND column_name NOT IN ('id', 'inquiry_id', 'pg_id', 'mhl_id', 'mhl_url', 'mhl_mail', 'inquiry_date', 'medium', 'response_medium', 'awareness_media', 'first_name', 'last_name', 'first_name_kana', 'last_name_kana', 'mobile', 'landline', 'mail', 'current_age', 'current_age_date', 'line_id', 'zip', 'pref', 'city', 'town', 'street', 'building', 'brand', 'shop', 'sync', 'staff', 'area', 'reserved_date', 'reserved_time', 'black_list', 'hp_campaign', 'delete_flag', 'duplicate', 'note', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'referrer', 'first_visit', 'hotlead_url', 'url_params', 'landing_params', 'remarks', 'category', 'property', 'duplicate_flag', 'gift_flag', 'support_flag', 'black_flag');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('inquiry_customer', 'id', '連番（自動採番）。inquiry_dup_key.src_id が指す', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'inquiry_id', '反響の ID（媒体の接頭辞＋元の ID）。取り込み・更新の鍵', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'pg_id', '取り込んだ顧客の id（master_data.id）。顧客DB に取り込むと入る', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'mhl_id', 'マイホームロボの ID（sync の inquiry_update が入れる）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'mhl_url', 'マイホームロボの URL（sync の inquiry_update が入れる）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'mhl_mail', 'マイホームロボへ送ったメールの記録（推定。反響一覧が読むだけで、書く処理は見当たらない）', '推論', '2.2.331', NOW()),
  ('inquiry_customer', 'inquiry_date', '反響日（YYYY/MM/DD）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'medium', '媒体（例 ホームページ反響・タウンライフ・HOME''S・ALLGRIT・SUUMO・カゴスマ・持ち家計画）。販促媒体別の集計に使う', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'response_medium', '反響元の詳細。ポータルは媒体と同じ。HP 反響は、v2.2.325 からの新しいフォーム・見学クラウドの「ご予約のきっかけ(複数選択可)」ではラストクリック媒体（Google広告・Yahoo!広告・Meta広告・自然検索・直接 など。② inquiryMedia/lastClick.ts）。それより前・古いフォームは「ご予約のきっかけ」で選んだもの', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'awareness_media', '認知媒体（当社を知ったきっかけ。カンマ区切りの複数選択。v2.2.325）。新しいフォーム・見学クラウドが入れる。反響一覧の取込で顧客台帳の awareness_media へ', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'first_name', '姓。⚠️ 名前の列名と逆（first_name に姓、last_name に名）。過去の行がすべてこの形なので入れ替えない', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'last_name', '名（ポータルの一部は空で、first_name に氏名まとめて入る）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'first_name_kana', '姓（カナ）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'last_name_kana', '名（カナ）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'mobile', '携帯番号（電話の種別が分からない取り込みもここに入れる）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'landline', '固定電話', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'mail', 'メールアドレス', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'current_age', '年齢（歳）。反響したときの年齢（v2.2.331）。フォーム（campaign_form:entry）の年齢、HOME''S の age_homes（portal/homes_order.php）、通知メールの「年齢：」（一時的な age_backfill_import）が入る。数として読めない入力（「30代」など）は NULL。顧客DB に取り込むと master_data.current_age に移る', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'current_age_date', 'current_age がその年齢だった日（反響日。v2.2.331）。画面がこの日からの経過年数を足して今の年齢を出す', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'line_id', 'LINE ID', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'zip', '郵便番号', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'pref', '都道府県', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'city', '市区', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'town', '町村', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'street', '番地', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'building', '建物名（ポータルの多くは住所をまとめてここに入れる）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'brand', 'ブランド（例 KH・DJH・JH・Nagomi・PG HOUSE・PGH・2L・KHG）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'shop', '担当店舗（ブランドの接頭辞＋店舗名。決まらないときは「<ブランド>店舗未設定」）。反響一覧で変えられる', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'sync', '顧客DB に取り込んだか（0=未同期 1=取り込み済み）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'staff', '担当営業。反響一覧で変えられる', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'area', '建築予定地・希望エリア（ポータルの建設予定地など）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'reserved_date', '来場希望日', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'reserved_time', '来場希望時間', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'black_list', '旧タグ（空白区切りの文字列）。⚠️ 2026-09-02 からは書かない（*_flag の列へ移した。元データとして残している）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'hp_campaign', 'ホームページのキャンペーン名（PG HOUSE 九州の資料請求は「資料請求」）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'delete_flag', '削除の印（1=削除済み。集計から外す）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'duplicate', '重複の印（以前の「<店舗> <媒体> 重複」の文。⚠️ 2026-09-02 の duplicate_flag とは別物）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'note', '社内の申し送り（ポータルの全項目の文が入る取り込みもある）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'utm_source', 'UTM パラメータ（source）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'utm_medium', 'UTM パラメータ（medium）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'utm_campaign', 'UTM パラメータ（campaign）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'utm_term', 'UTM パラメータ（term）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'utm_content', 'UTM パラメータ（content）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'referrer', '参照元（推定。今の受付は空で入れる）', '推論', '2.2.331', NOW()),
  ('inquiry_customer', 'first_visit', '初回訪問（推定。今の受付は空で入れる）', '推論', '2.2.331', NOW()),
  ('inquiry_customer', 'hotlead_url', 'HOTLEAD の管理画面の URL（推定。反響一覧が読む。今のコードに書く処理は見当たらない）', '推論', '2.2.331', NOW()),
  ('inquiry_customer', 'url_params', 'フォームを送信したページの URL パラメータ（?以降）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'landing_params', '最後に見たパラメータ付きページの URL パラメータ（?以降）。トラッキング（khg_vid・gclid など）で広告の着地と結ぶ', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'remarks', '反響内容。「見出し：値」を1行ずつ並べた文（空の値は書かない）。反響一覧（注文）の「詳細」に出す。v2.2.316 から、ホームページのフォームは入力をまとめた文（ご質問は最後の「その他ご質問・ご要望」）、SUUMO・HOME''S・タウンライフ・持ち家計画・ALLGRIT は反響一覧を開いたときに ② が元データ（suumo_db など）から作る。⚠️ 空の行だけ埋める。以前の行はメール本文やご質問だけのものがある。v2.2.318 から、ALLGRIT の反響は事前アンケートのメールが届くと、末尾に「事前アンケート（ALLGRIT）：受信日時」の行と回答（「見出し：値」）を足す（② の allgrit_order_survey。画面はこの行から下を事前アンケートとして分けて出す）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'category', '区分。※注文事業では使用しない（全行 NULL）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'property', '物件。※建売分譲事業では使用しない（注文では全行 NULL）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'duplicate_flag', '重複クリック（反響一覧のタグ）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'gift_flag', 'ギフト券進呈済み（反響一覧のタグ）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'support_flag', '業者（反響一覧のタグ）', '改修', '2.2.331', NOW()),
  ('inquiry_customer', 'black_flag', 'ブラックリスト（反響一覧のタグ）', '改修', '2.2.331', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);

-- (append331: bk/guide331.sql)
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
- ランク・媒体・ステータス・架電状況
- 氏名・電話・メール・住所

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
