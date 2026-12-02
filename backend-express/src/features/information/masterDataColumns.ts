/**
 * master_data / master_data_kaeru / master_data_resale に書き込める列の一覧。
 *
 * ⚠️⚠️ **このファイルは backend/src/core/allowed_columns.php から生成している。**
 *   手で編集しないこと。列を増やすときは PHP 側を直してから生成し直す。
 *   （① の customer_info.php も同じ配列を読んでいるため、
 *     PHP 側が唯一の正である）
 *
 * ⚠️ リクエストのキーをそのまま列名に使うと SQL インジェクションになる。
 *   必ずこの一覧で絞ってから SQL に埋め込むこと。
 *
 * ⚠️ 元の PHP には contract_building_application_date が2回書かれている
 *   （PDO では最後が勝つだけで無害）。ここでは一意にしてある。
 *
 * 生成元: backend/src/core/allowed_columns.php（188件 → 一意 187件。⚠️ v2.2.175 で next_action_date を両方に手で足した）
 *
 * ⚠️⚠️ **2026-09-17 に勝因・敗因の5列を追加した。**
 *   `competitor_campaign` / `competitor_countermeasure` / `competitor_price_gap`
 *   `competitor_sales_person` / `competitor_win_reason`
 *   ⚠️ 列そのものは **master_data にしか無い**（2026-09-17 の SQL）。
 *     ⚠️ この一覧は**3テーブル共通**なので、建売・中古の画面から
 *       これらのキーを送ると `Unknown column` で**保存がまるごと失敗する。**
 *     ⚠️ そのため入力欄は `TableStatus.tsx` で `category === 'order'` に限っている。
 */
export const MASTER_DATA_COLUMNS: readonly string[] = [
  'additional_contraction_contract_price', 'additional_contraction_estimate_number',
  'additional_contraction_funding_plan_number',
  'additional_contraction_purchase_order_issued_date', 'bonus_repayment_amount', 'brand',
  'budget', 'budget_reason', 'call_log', 'call_status', 'cancel_status', 'category',
  'competitor', 'competitor_campaign', 'competitor_countermeasure',
  'competitor_lost_contract_date', 'competitor_lost_contract_reason',
  'competitor_name', 'competitor_price_gap', 'competitor_sales_person',
  'competitor_win_reason', 'competitors_text', 'contract_application_fee_planned_date',
  'contract_building_agreement_date', 'contract_building_application_date',
  'contract_land_agreement_date', 'contract_land_application_date',
  'contract_payment_planned_date', 'contract_planned_date', 'contracted_property_id',
  'contraction_contract_price', 'contraction_estimate_number',
  'contraction_funding_plan_number', 'contraction_purchase_order_issued_date', 'created_at',
  'created_by_name', 'current_contract_type', 'current_loan_balance', 'current_loan_status',
  'current_monthly_repayment_amount', 'current_rent', 'current_utility_costs',
  'customer_contacts_annual_income', 'customer_contacts_birth_date',
  'customer_contacts_commute', 'customer_contacts_count', 'customer_contacts_email',
  'customer_contacts_employer_address', 'customer_contacts_employer_name',
  'customer_contacts_employment_type', 'customer_contacts_gender',
  'customer_contacts_holiday_list', 'customer_contacts_homecoming_time',
  'customer_contacts_mobile_phone_number', 'customer_contacts_name', 'customer_contacts_name_2',
  'customer_contacts_name_kana', 'customer_contacts_name_kana_2',
  'customer_contacts_parents_place_info', 'customer_contacts_phone_number',
  'customer_contacts_preferred_contact_time', 'customer_contacts_preferred_method_of_contact',
  'customer_contacts_years_of_service', 'customer_desired_estate', 'customer_desired_floor',
  'customer_desired_order', 'customer_desired_period',
  'customer_mortgage_examinations_application_date', 'customer_mortgage_examinations_bank_name',
  'customer_mortgage_examinations_desired_loan_amount',
  'customer_mortgage_examinations_proposal_date', 'customer_mortgage_examinations_status',
  'customer_tags', 'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM',
  'customized_input_01J95TC6KEES87F0YXH29AJP7K', 'customized_input_01JRCT12N9X24PCQ5QZPAYKB93',
  'customized_input_01JRF9CZSW65A151WR30NA4PB3', 'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN',
  'customized_input_01JSE7H4MQES619NBWX6PQDFRH', 'customized_input_01JSE7RNV3VK78YC2GYAG0554D',
  'date', 'desired_age_of_construction_max', 'desired_area_reason', 'desired_area1_address',
  'desired_area1_postal_code', 'desired_area2_address', 'desired_area2_postal_code',
  'desired_area3_address', 'desired_area3_postal_code', 'desired_elementary_school1',
  'desired_elementary_school2', 'desired_elementary_school3', 'desired_floor',
  'desired_has_solar_power', 'desired_junior_high_school1', 'desired_junior_high_school2',
  'desired_junior_high_school3', 'desired_land_area', 'desired_layout_rooms_arrangement',
  'desired_layout_rooms_number', 'desired_nearby_station1_distance',
  'desired_nearby_station1_line_name', 'desired_nearby_station1_name',
  'desired_nearby_station2_distance', 'desired_nearby_station2_line_name',
  'desired_nearby_station2_name', 'desired_nearby_station3_distance',
  'desired_nearby_station3_line_name', 'desired_nearby_station3_name', 'desired_occupancy_area',
  'desired_parking_number', 'desired_pref', 'desired_property_category2',
  'desired_purchase_date', 'desired_purchase_date_reason', 'discovered_reason_name',
  'elementary_school_id', 'email_subscription_status', 'extra_address_info',
  'first_interviewed_date', 'first_interviewed_user', 'full_address', 'handover_contract_price',
  'handover_estimate_number', 'handover_funding_plan_number',
  'handover_purchase_order_issued_date', 'has_owned_land', 'house_hunting_motivation',
  'hp_campaign', 'ice_world', 'id', 'in_charge_store', 'in_charge_user', 'inquiry_reason',
  'integration', 'introduction_date', 'introduction_person_category',
  'introduction_person_name', 'junior_high_school_id', 'k_snap', 'khg_id', 'land_budget',
  'last_action_step_migration_item_date', 'last_action_step_migration_item_name', 'lat_lng',
  // LINE ID（3テーブルとも列あり）
  'line_id',
  // ⚠️ フォームを埋め込んだページの URL パラメータ。⚠️ url_params は master_data だけ、landing_params は master_data と v2.2.205〜 master_data_kaeru にある
  //   （送られた列だけ使うので、中古には影響しない）
  'url_params', 'landing_params',
  // ⚠️ v2.2.325 認知媒体（カンマ区切り）。allowed_columns.php にも同じ位置で足した。3テーブルとも列あり
  'awareness_media',
  // ⚠️ v2.2.331 現在の年齢とその日（2026-12-02_customer_current_age.sql。3テーブルとも列あり）。allowed_columns.php にも同じ位置で足した
  'current_age', 'current_age_date',
  'memo_developer_application_company', 'memo_fire_insurance', 'memo_ground_survey',
  'memo_lawyer', 'memo_marketing', 'memo_other_related_person', 'memo_site_survey', 'monthly_repayment_amount',
  // ⚠️ v2.2.175 追加（次回アクション日。⚠️ 3テーブルとも 2026-10-08_master_next_action_date.sql で追加）
  'next_action_date',
  'no', 'planned_construction_site', 'planned_construction_site_2',
  'planned_construction_site_3', 'postal_code', 'property_contract_name', 'property_name',
  'property_tour_name', 'rank_period', 'rank_steps', 'reaction_date', 'remarks',
  'repayment_years', 'reserved_interview', 'sales_promotion_name', 'self_budget',
  'show_dashboard', 'status', 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99',
  'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z',
  'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7',
  'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG',
  'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22',
  'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV',
  'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW',
  'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR',
  'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN',
  'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA',
  'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0',
  'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG', 'step_migration_item_catalog',
  'upcoming_date', 'updated_at', 'updated_by_name',
];
