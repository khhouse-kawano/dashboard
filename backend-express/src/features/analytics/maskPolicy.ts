/* eslint-disable */
/**
 * ⚠️⚠️ 生成物。手で直さない。src/cli/analyticsPolicy.ts が maskRules.ts のルールで作る（v2.2.370）。
 * 分析DB に写すテーブルと列の扱い。⚠️ ここに無い列・テーブルは写さない（作り直しのたびに「未分類」として知らせる）。
 */
import type { Method } from './maskRules';

/** 丸ごと写さないテーブルと理由 */
export const EXCLUDED_TABLE_LIST: Readonly<Record<string, string>> = {
  'ai_analysis_job': 'Claude の分析の本文',
  'ai_usage_log': 'AI の利用ログ',
  'analysis_api_key': '分析APIのキー',
  'analysis_query_log': '分析APIの監査ログ（誰が何を引いたか）',
  'analysis_report': 'Claude の分析レポート（本文に集計値・名前が入る）',
  'analysis_report_view_log': 'レポートの閲覧記録（社員の行動）',
  'api_credential': '外部APIの資格情報（暗号文）',
  'app_state': 'アプリの設定',
  'app_state_bk_import': '退避・旧版のテーブル',
  'black_list': 'ブラックリスト（個人の名簿）',
  'brokerage_listings_bk_20261105_contact': '退避・旧版のテーブル',
  'brokerage_listings_bk_20261105_contact_fill': '退避・旧版のテーブル',
  'brokerage_listings_bk_20261105_staff': '退避・旧版のテーブル',
  'brokerage_listings_bk_import': '退避・旧版のテーブル',
  'building_backup_20260827': '退避・旧版のテーブル',
  'competitor_pdf_old_20260921': '退避・旧版のテーブル',
  'contract_customer_backup_20260827': '退避・旧版のテーブル',
  'estate_import_log': '土地情報の取り込みの記録',
  'form_table_bk_20261105_attention': '退避・旧版のテーブル',
  'guide_history': '業務ガイドの変更履歴',
  'households_backup_20260827': '退避・旧版のテーブル',
  'households_c_backup_20260827': '退避・旧版のテーブル',
  'inquiry_customer_bk_349': '退避・旧版のテーブル',
  'inquiry_dup_exclude': '重複判定から外す値（社員のメール・電話そのもの）',
  'k-snap_customer': '公開ギャラリーのお客様（パスワード）',
  'kaeru_building_backup_20260827': '退避・旧版のテーブル',
  'kpi_analysis_history': 'Claude の KPI 分析の保存結果',
  'land_audit': '土地仕入の更新履歴（変更前後の値）',
  'login_log': 'ログインの記録（社員の行動）',
  'maillist': 'メールの名簿',
  'master_data_bk_349': '退避・旧版のテーブル',
  'master_data_kaeru_media_bk_20261201': '退避・旧版のテーブル',
  'master_data_kana_backup_20260925': '退避・旧版のテーブル',
  'master_data_log': '顧客の変更履歴（変更前後の値＝個人情報をそのまま持つ）',
  'master_data_media_bk_20261201': '退避・旧版のテーブル',
  'nexus_api_key': 'Nexus の API の鍵（ハッシュ）',
  'population_backup_20260827': '退避・旧版のテーブル',
  'realty_practice_logs': 'ロープレ練習の記録',
  'satbase_property_old': '退避・旧版のテーブル',
  'security_log': 'セキュリティログ（IP・端末）',
  'shared_report': '共有したレポート（共有キー）',
  'staff_access_log': '画面のアクセス記録（社員の行動）',
  'staff_shop_bk_227': '退避・旧版のテーブル',
  'sync_run_log': 'sync の実行結果',
  'user_state': 'ユーザーごとの画面の状態',
  'zz334_ic': '退避・旧版のテーブル',
  'zz334_md': '退避・旧版のテーブル',
};

/** 写すテーブル → 列 → 扱い（列の並びは本番と同じ） */
export const MASK_POLICY: Readonly<Record<string, Readonly<Record<string, Method>>>> = {
  'achievement': {
    'id': 'keep',
    'date': 'keep',
    'shop': 'keep',
    'category': 'keep',
    'goal': 'keep',
  },
  'after_interview': {
    'no': 'keep',
    'id': 'keep',
    'dateStr': 'keep',
    'shop': 'keep',
    'name': 'drop', // 人の名前・家族
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'InterviewFeedback': 'keep',
    'confirmedAllItems': 'keep',
    'desireOwnership': 'keep',
    'priorityCondition': 'keep',
    'ourCompanyFirstChoice': 'keep',
    'otherCompaniesInterested': 'keep',
    'staffName': 'keep',
    'staffHospitality': 'keep',
    'proposalFeedback': 'keep',
    'moreInfoOrImprovements': 'keep',
    'nextConsultationRequests': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'changeStaffRequested': 'keep',
  },
  'allGrit_db': {
    'id': 'keep',
    'id_allGrit': 'keep',
    'date_allGrit': 'keep',
    'status_allGrit': 'keep',
    'sei_allGrit': 'keep',
    'mei_allGrit': 'keep',
    'mail_allGrit': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'phone_allGrit': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip_allGrit': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address1_allGrit': 'area', // 住所は都道府県＋市区町村まで
    'budget_allGrit': 'keep',
    'pref_allGrit': 'keep',
    'city_allGrit': 'keep',
    'city_allGrit2': 'keep',
    'city_allGrit3': 'keep',
    'place_allGrit': 'keep',
    'shop_allGrit': 'keep',
    'kana_allGrit': 'drop', // 人の名前・家族
    'customer_no_allGrit': 'keep',
    'type_allGrit': 'keep',
    'company_allGrit': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'delivery_allGrit': 'keep',
    'line_name_allGrit': 'drop', // 人の名前・家族
    'birth_allGrit': 'keep',
    'gender_allGrit': 'keep',
    'call_time_allGrit': 'keep',
    'land_status_allGrit': 'keep',
    'motivation_allGrit': 'keep',
    'document_allGrit': 'keep',
    'other_allGrit': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'friend_status_allGrit': 'keep',
    'friend_route_allGrit': 'keep',
    'staff_allGrit': 'keep',
    'reservation_allGrit': 'keep',
    'message_allGrit': 'keep',
    'owner_id_allGrit': 'keep',
    'campaign_allGrit': 'keep',
    'source_medium_allGrit': 'keep',
    'source_site_allGrit': 'keep',
    'gclid_allGrit': 'keep',
    'mclid_allGrit': 'keep',
    'referrer_allGrit': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'landing_url_allGrit': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'auto_source_allGrit': 'keep',
    'auto_type_allGrit': 'keep',
    'tag_allGrit': 'keep',
    'age_allGrit': 'keep',
    'build_area1_allGrit': 'keep',
    'visit_place_allGrit': 'keep',
    'build_area2_allGrit': 'keep',
    'survey_date_allGrit': 'keep',
    'survey_age_allGrit': 'keep',
    'survey_start_allGrit': 'keep',
    'survey_move_in_allGrit': 'keep',
    'survey_visited_allGrit': 'keep',
    'survey_reason_allGrit': 'keep',
    'survey_reason_other_allGrit': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'survey_plan_allGrit': 'keep',
    'survey_plan_other_allGrit': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'survey_size_allGrit': 'keep',
    'survey_layout_allGrit': 'keep',
    'survey_priority_allGrit': 'keep',
    'survey_residents_allGrit': 'keep',
    'survey_budget_allGrit': 'keep',
    'survey_repayment_allGrit': 'keep',
    'survey_income_allGrit': 'keep',
    'survey_service_years_allGrit': 'keep',
    'survey_other_earner_allGrit': 'keep',
    'survey_other_income_allGrit': 'keep',
    'survey_own_funds_allGrit': 'keep',
    'survey_other_loans_allGrit': 'keep',
    'survey_todo_allGrit': 'keep',
    'survey_housing_allGrit': 'keep',
    'survey_housing_other_allGrit': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'survey_land_area_allGrit': 'keep',
    'survey_referrer_allGrit': 'drop', // 人の名前・家族
  },
  'allGrit_kaeru': {
    'no': 'keep',
    'customer_id': 'keep',
    'line_uid': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'line_registered_at': 'keep',
    'customer_type': 'keep',
    'company_name': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'lead_status': 'keep',
    'delivery_date': 'keep',
    'line_display_name': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'last_name': 'drop', // 人の名前・家族
    'first_name': 'drop', // 人の名前・家族
    'name_kana': 'drop', // 人の名前・家族
    'birth_date': 'keep',
    'gender': 'keep',
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'budget': 'keep',
    'available_time': 'keep',
    'land_search_status': 'keep',
    'motivation': 'keep',
    'desired_pref': 'keep',
    'desired_city_1': 'keep',
    'desired_city_2': 'keep',
    'desired_city_3': 'keep',
    'document_request_status': 'keep',
    'other_conditions': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'friend_add_status': 'keep',
    'friend_add_route': 'keep',
    'staff': 'keep',
    'visit_reservation': 'keep',
    'message_received': 'keep',
    'owner_id': 'keep',
    'source_campaign': 'keep',
    'source_media': 'keep',
    'source_site': 'keep',
    'gclid': 'keep',
    'tags': 'keep',
    'desired_pref_alt': 'keep',
    'desired_area_detail': 'area', // 住所は都道府県＋市区町村まで
    'desired_area_1': 'keep',
    'desired_area_2': 'keep',
    'desired_area_3': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'ambassador_list': {
    'no': 'keep',
    'name': 'drop', // 人の名前・家族
    'kana': 'drop', // 人の名前・家族
    'address': 'area', // 住所は都道府県＋市区町村まで
    'mobile': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'account': 'keep',
    'shop': 'keep',
    'staff': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'registered_at': 'keep',
  },
  'athome_db_kaeru': {
    'no': 'keep',
    'id': 'keep',
    'inquiry_date': 'keep',
    'property_type': 'keep',
    'building_name': 'keep',
    'transportation': 'keep',
    'station': 'keep',
    'walk_minutes': 'keep',
    'bus_stop': 'keep',
    'bus_ride_minutes': 'keep',
    'bus_walk_minutes': 'keep',
    'property_address': 'area', // 住所は都道府県＋市区町村まで
    'price': 'keep',
    'floor_plan': 'keep',
    'building_area': 'keep',
    'land_area': 'keep',
    'athome_property_id': 'keep',
    'company_property_id': 'keep',
    'name': 'drop', // 人の名前・家族
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'contact_time': 'keep',
    'other_contact_method': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'gender': 'keep',
    'move_in_timing': 'keep',
    'tour_date_1': 'keep',
    'registered_at': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'athome_db_resale': {
    'no': 'keep',
    'id': 'keep',
    'inquiry_date': 'keep',
    'property_type': 'keep',
    'building_name': 'keep',
    'transportation': 'keep',
    'station': 'keep',
    'walk_minutes': 'keep',
    'bus_stop': 'keep',
    'bus_ride_minutes': 'keep',
    'bus_walk_minutes': 'keep',
    'property_address': 'area', // 住所は都道府県＋市区町村まで
    'price': 'keep',
    'floor_plan': 'keep',
    'building_area': 'keep',
    'land_area': 'keep',
    'athome_property_id': 'keep',
    'company_property_id': 'keep',
    'name': 'drop', // 人の名前・家族
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'contact_time': 'keep',
    'other_contact_method': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'gender': 'keep',
    'move_in_timing': 'keep',
    'tour_date_1': 'keep',
    'registered_at': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'athome_summary_db': {
    'id': 'keep',
    'management_no': 'keep',
    'property_no': 'keep',
    'property_type': 'keep',
    'building_name': 'keep',
    'address': 'keep',
    'line_station': 'keep',
    'price_man_yen': 'keep',
    'published_date': 'keep',
    'floor_plan_flg': 'keep',
    'photo_count': 'keep',
    'pv_pc': 'keep',
    'pv_sp': 'keep',
    'pv_mobile': 'keep',
    'pv_total': 'keep',
    'inquiry_pc': 'keep',
    'inquiry_sp': 'keep',
    'inquiry_mobile': 'keep',
    'inquiry_call': 'keep',
    'inquiry_line': 'keep',
    'inquiry_total': 'keep',
    'favorite_count': 'keep',
    'movie_play_count': 'keep',
    'secondary_ad_auto': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
    'start_date': 'keep',
    'end_date': 'keep',
  },
  'before_interview': {
    'no': 'keep',
    'id': 'keep',
    'name': 'drop', // 人の名前・家族
    'shop': 'keep',
    'medium': 'keep',
    'interest': 'keep',
    'opportunity': 'keep',
    'plan': 'keep',
    'period': 'keep',
    'estate': 'keep',
    'area': 'area', // 住所は都道府県＋市区町村まで
    'importance': 'keep',
    'budget': 'keep',
    'support': 'keep',
    'demand': 'keep',
    'kana': 'drop', // 人の名前・家族
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mobile': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'rent': 'keep',
    'birth': 'keep',
    'situation': 'keep',
    'family_member_1': 'drop', // 人の名前・家族
    'family_member_2': 'drop', // 人の名前・家族
    'family_member_3': 'drop', // 人の名前・家族
    'family_member_4': 'drop', // 人の名前・家族
    'employment': 'drop', // お客様の勤め先
    'created_at': 'keep',
  },
  'before_survey': {
    'id': 'keep',
    'sync': 'keep',
    'brand': 'keep',
    'dateStr': 'keep',
    'name': 'drop', // 人の名前・家族
    'considerationStart': 'keep',
    'desiredMoveIn': 'keep',
    'visitedCompanies': 'keep',
    'reasonForConsidering': 'keep',
    'reasonOther': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'futurePlan': 'keep',
    'futureOther': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'desiredSize': 'scrub', // 値にメール・電話がまれに入っていた（5件）→ その部分を伏せる
    'desiredLayout': 'scrub', // 値にメール・電話がまれに入っていた（5件）→ その部分を伏せる
    'priorityItem': 'keep',
    'expectedResidents': 'keep',
    'totalBudget': 'keep',
    'monthlyRepayment': 'keep',
    'annualIncome': 'keep',
    'yearsOfService': 'keep',
    'otherIncomePerson': 'keep',
    'otherAnnualIncome': 'keep',
    'ownFunds': 'keep',
    'otherLoans': 'keep',
    'thingsToDo': 'keep',
    'thingsToDoOther': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'housingType': 'keep',
    'housingTypeOther': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'landArea': 'keep',
    'referrerName': 'drop', // 人の名前・家族
    'emailAddress': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
  },
  'breakaway': {
    'no': 'keep',
    'brand': 'keep',
    'campaign': 'keep',
    'time': 'keep',
    'filled': 'keep',
  },
  'brokerage_listings': {
    'internal_id': 'keep',
    'kind': 'keep',
    'id': 'keep',
    'no': 'keep',
    'freq': 'keep',
    'note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'staff': 'keep',
    'category': 'keep',
    'phase': 'keep',
    'priority': 'keep',
    'type': 'keep',
    'addr1': 'area', // 住所は都道府県＋市区町村まで
    'addr2': 'area', // 住所は都道府県＋市区町村まで
    'addr': 'area', // 住所は都道府県＋市区町村まで
    'property': 'keep',
    'targetProperty': 'keep',
    'propName': 'keep',
    'price': 'keep',
    'budget': 'keep',
    'fee': 'keep',
    'feeManual': 'keep',
    'portal': 'keep',
    'seller': 'keep',
    'buyer': 'keep',
    'customer': 'keep',
    'name': 'drop', // 人の名前・家族
    'source': 'keep',
    'contact': 'drop', // 値にメール・電話が多く入っていた（1430件／1446件）
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'keyInfo': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'keyStatus': 'keep',
    'baikaiType': 'keep',
    'propStatus': 'keep',
    'currentStatus': 'keep',
    'expiry': 'keep',
    'expiryFix': 'keep',
    'reinsDate': 'keep',
    'priceRevDate': 'keep',
    'lastReportDate': 'keep',
    'endReason': 'keep',
    'ledgerNo': 'keep',
    'ledgerId': 'keep',
    'extId': 'keep',
    'dealId': 'keep',
    'dealNo': 'keep',
    'subStaff': 'keep',
    'subRatio': 'keep',
    'coBroker': 'drop', // 値にメール・電話が多く入っていた（7件／18件）
    'delivery': 'keep',
    'reformPrice': 'keep',
    'reformGp': 'keep',
    'reformNote': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'lostReason': 'keep',
    'lostDate': 'keep',
    'lostNote': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'createdAt': 'keep',
    'receivedDate': 'keep',
    'connectDate': 'keep',
    'contactDate': 'keep',
    'visitDate': 'keep',
    'viewDate': 'keep',
    'baikaiDate': 'keep',
    'contractDate': 'keep',
    'settleDate': 'keep',
    'followDate': 'keep',
    'inputDate': 'keep',
    'renewDate': 'keep',
    'applicationDate': 'keep',
    'nextDate': 'keep',
    'nextNote': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'callDates': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'timing': 'keep',
    'status': 'keep',
    'buyPrice': 'keep',
    'buyBuilding': 'keep',
    'buySellerReg': 'keep',
    'buyStockAsset': 'keep',
    'taxCheckDate': 'keep',
    'buyContractDate': 'keep',
    'buySettleDate': 'keep',
    'listPrice': 'keep',
    'listDate': 'keep',
    'sellPrice': 'keep',
    'sellBuilding': 'keep',
    'sellStaff': 'keep',
    'sellContractDate': 'keep',
    'sellSettleDate': 'keep',
    'targetGp': 'keep',
    'costs': 'keep',
    'at': 'keep',
    'to': 'keep',
    'from': 'keep',
    'field': 'keep',
    'label': 'keep',
    'entity': 'keep',
    'entityId': 'keep',
    'entityNo': 'keep',
    'title': 'keep',
    'body': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'read': 'keep',
    'by': 'keep',
    'data': 'keep',
    'updatedAt': 'keep',
    'docDraft': 'keep',
    'docDraftAt': 'keep',
    'docDraftBy': 'keep',
    'master_data_id': 'keep',
    'property_db_id': 'keep',
    'property_db_name': 'keep',
    'property_db_match': 'keep',
    'show_dashboard': 'keep',
    'deleted_at': 'keep',
    'deleted_by': 'keep',
    'raw_data': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'created_at': 'keep',
    'updated_at': 'keep',
    'propertyId': 'keep',
  },
  'budget': {
    'id': 'keep',
    'budget_period': 'keep',
    'shop': 'keep',
    'medium': 'keep',
    'budget_value': 'keep',
    'note': 'keep',
    'company': 'keep',
    'remarks': 'keep',
    'response_medium': 'keep',
    'category': 'keep',
    'section': 'keep',
    'order_section': 'keep',
  },
  'building': {
    'no': 'keep',
    'pref': 'keep',
    'area': 'keep',
    'year': 'keep',
    'amount': 'keep',
    'owner': 'keep',
    'rent': 'keep',
    'employer': 'keep',
    'condominiums': 'keep',
  },
  'building_yearly': {
    'id': 'keep',
    'pref': 'keep',
    'area': 'keep',
    'areaCode': 'keep',
    'year': 'keep',
    'amount': 'keep',
    'owner': 'keep',
    'rent': 'keep',
    'employer': 'keep',
    'condominiums': 'keep',
  },
  'call_achievement': {
    'no': 'keep',
    'name': 'keep',
    'shop': 'keep',
    'period': 'keep',
    'total': 'keep',
    'appointment': 'keep',
  },
  'call_sheet': {
    'no': 'keep',
    'id': 'keep',
    'shop': 'keep',
    'staff': 'keep',
    'name': 'drop', // 人の名前・家族
    'status': 'keep',
    'reserved_status': 'keep',
    'call_log': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'call_status': {
    'no': 'keep',
    'kind': 'keep',
    'name': 'keep',
    'division': 'keep',
    'flag': 'keep',
    'sort': 'keep',
    'updated_at': 'keep',
  },
  'catalog_kaeru': {
    'no': 'keep',
    'property': 'keep',
    'note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'date': 'keep',
    'time': 'keep',
    'name': 'drop', // 人の名前・家族
    'nameKana': 'drop', // 人の名前・家族
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'age': 'keep',
    'tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'source': 'keep',
    'registered': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'catalog_resale': {
    'no': 'keep',
    'catalog_request': 'keep',
    'visit_reservation': 'keep',
    'name': 'drop', // 人の名前・家族
    'nameKana': 'drop', // 人の名前・家族
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'property': 'keep',
    'registered': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'column_definition': {
    'table_name': 'keep',
    'column_name': 'keep',
    'description': 'keep',
    'source': 'keep',
    'updated_version': 'keep',
    'updated_at': 'keep',
  },
  'company_achievement': {
    'no': 'keep',
    'category': 'keep',
    'name': 'keep',
    'period': 'keep',
    'value': 'keep',
  },
  'competitor_pdf': {
    'no': 'keep',
    'id': 'keep',
    'name': 'keep',
    'path': 'keep',
    'staff': 'keep',
    'company': 'keep',
    'category': 'keep',
    'created': 'keep',
  },
  'contract': {
    'id': 'keep',
    'idSearch': 'keep',
    'number': 'keep',
    'projectNumber': 'keep',
    'customerName': 'drop', // 人の名前・家族
    'contractDate': 'keep',
    'confirmation': 'keep',
    'startConstraction': 'keep',
    'competionConstruction': 'keep',
    'handover': 'keep',
    'confirmation_2': 'keep',
    'startConstraction_2': 'keep',
    'competionConstruction_2': 'keep',
    'search': 'keep',
    'handover_2': 'keep',
    'handoverStatus': 'keep',
    'commitionIC': 'keep',
    'commitionArchitect': 'keep',
    'commitionControl': 'keep',
    'staff': 'keep',
    'section': 'keep',
    'shop': 'keep',
    'company': 'keep',
  },
  'contract_customer': {
    'id': 'keep',
    'name': 'drop', // 邸名（契約者名）
    'contractDate': 'keep',
    'constructionDate': 'keep',
    'completionDate': 'keep',
    'handoverDate': 'keep',
    'status': 'keep',
    'staff': 'keep',
    'section': 'keep',
    'shop': 'keep',
    'category': 'keep',
    'address': 'area', // 住所は都道府県＋市区町村まで
    'pref': 'keep',
    'sourceRow': 'keep',
  },
  'contract_expected': {
    'id': 'keep',
    'date': 'keep',
    'section': 'keep',
    'shop': 'keep',
    'count': 'keep',
  },
  'contract_goal': {
    'id': 'keep',
    'period': 'keep',
    'shop': 'keep',
    'section': 'keep',
    'goal': 'keep',
  },
  'customers': {
    'no': 'keep',
    'id': 'keep',
    'name': 'drop', // 人の名前・家族
    'date': 'keep',
    'status': 'keep',
    'rank': 'keep',
    'rank_period': 'keep',
    'register': 'keep',
    'reserve': 'keep',
    'shop': 'keep',
    'staff': 'keep',
    'medium': 'keep',
    'estate': 'keep',
    'place': 'keep',
    'budget': 'keep',
    'loan': 'keep',
    'repayment': 'keep',
    'contract': 'keep',
    'meeting': 'keep',
    'rank_history': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'section': 'keep',
    'appointment': 'keep',
    'second_reserve': 'keep',
    'line_group': 'keep',
    'screening': 'keep',
    'rival': 'keep',
    'period': 'keep',
    'survey': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'importance': 'keep',
    'note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'sales_meeting': 'keep',
    'before_survey': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'before_interview': 'keep',
    'after_interview': 'keep',
    'call_status': 'keep',
    'reserved_status': 'keep',
    'phone_number': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'full_address': 'area', // 住所は都道府県＋市区町村まで
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'lat_lng': 'keep',
    'response_status': 'keep',
    'campaign': 'keep',
    'trash': 'keep',
    'cancel_status': 'keep',
    'ice_world': 'keep',
    'gift': 'keep',
  },
  'customers_estate': {
    'no': 'keep',
    'id': 'keep',
    'budget': 'keep',
    'pref': 'keep',
    'town': 'keep',
    'area': 'area', // 住所は都道府県＋市区町村まで
    'land_area': 'keep',
    'walk': 'keep',
    'for_house': 'keep',
  },
  'estate_athome': {
    'id': 'keep',
    'listing_no': 'keep',
    'url': 'keep',
    'card_kind': 'keep',
    'title': 'keep',
    'type_tag': 'keep',
    'price_text': 'keep',
    'land_area_text': 'keep',
    'private_road_area': 'keep',
    'optimal_use': 'keep',
    'ratio_text': 'keep',
    'address': 'keep',
    'access': 'keep',
    'tsubo_price_text': 'keep',
    'rights': 'keep',
    'company': 'keep',
    'new_mark': 'keep',
    'house_count': 'keep',
    'move_date': 'keep',
    'raw': 'keep',
    'first_seen_at': 'keep',
    'last_seen_at': 'keep',
    'last_seen_staff_id': 'keep',
  },
  'estate_crawl': {
    'id': 'keep',
    'site': 'keep',
    'list_key': 'keep',
    'pref': 'keep',
    'pages': 'keep',
    'items': 'keep',
    'sold_count': 'keep',
    'started_at': 'keep',
    'finished_at': 'keep',
    'staff_id': 'keep',
  },
  'estate_geocode': {
    'address': 'keep',
    'lat': 'keep',
    'lng': 'keep',
    'matched_title': 'keep',
    'created_at': 'keep',
  },
  'estate_homes': {
    'id': 'keep',
    'listing_no': 'keep',
    'id_kind': 'keep',
    'url': 'keep',
    'title': 'keep',
    'type_text': 'keep',
    'is_bunjo': 'keep',
    'price_text': 'keep',
    'access': 'keep',
    'address': 'keep',
    'land_area_text': 'keep',
    'tsubo_text': 'keep',
    'ratio_text': 'keep',
    'use_district': 'keep',
    'building_condition': 'keep',
    'current_status': 'keep',
    'transaction_type': 'keep',
    'lots_text': 'keep',
    'features': 'keep',
    'company': 'keep',
    'is_pr': 'keep',
    'raw': 'keep',
    'first_seen_at': 'keep',
    'last_seen_at': 'keep',
    'last_seen_staff_id': 'keep',
  },
  'estate_info': {
    'id': 'keep',
    'property_id': 'keep',
    'property_type': 'keep',
    'property_category': 'keep',
    'reins_property_id': 'keep',
    'sales_status': 'keep',
    'transaction_status': 'keep',
    'price': 'keep',
    'address_pref': 'keep',
    'address_city': 'keep',
    'address_town': 'keep',
    'property_name': 'keep',
    'room_number': 'keep',
    'latitude': 'keep',
    'longitude': 'keep',
    'railway_line': 'keep',
    'nearest_station': 'keep',
    'walk_time1': 'keep',
    'bus_time': 'keep',
    'bus_route': 'keep',
    'bus_stop': 'keep',
    'walk_time2': 'keep',
    'unit_price_sqm': 'keep',
    'unit_price_tsubo': 'keep',
    'yield_percent': 'keep',
    'land_right': 'keep',
    'zoning1': 'keep',
    'zoning2': 'keep',
    'current_status': 'keep',
    'special_note_flag': 'keep',
    'delivery': 'keep',
    'delivery_condition': 'keep',
    'note1': 'scrub', // 値にメール・電話がまれに入っていた（1件）→ その部分を伏せる
    'note2': 'keep',
    'sales_point': 'keep',
    'brokerage_type': 'keep',
    'equipment_free': 'keep',
    'feature_free': 'keep',
    'condition_free': 'keep',
    'free_memo': 'keep',
    'registered_at': 'keep',
    'updated_at': 'keep',
    'contracted_at': 'keep',
    'contracted_year_month': 'keep',
    'info_source': 'keep',
    'register_method': 'keep',
    'display_flag': 'keep',
    'image_exists_flag': 'keep',
    'latlng_set_flag': 'keep',
    'listing_company': 'keep',
    'listing_company_tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'construction_company': 'keep',
    'permission_type': 'keep',
    'photo_permission_type': 'keep',
    'permission_date': 'keep',
    'permission_fax_id': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'permission_fax_sent_flag': 'keep',
    'permission_fax_sent_date': 'keep',
    'floor_plan': 'keep',
    'floor_plan_code': 'keep',
    'floor_plan_detail': 'keep',
    'built_year_month': 'keep',
    'exclusive_area': 'keep',
    'balcony_area': 'keep',
    'direction': 'keep',
    'floors_above': 'keep',
    'floors_below': 'keep',
    'floor_number': 'keep',
    'total_units': 'keep',
    'parking_flag': 'keep',
    'parking_fee': 'keep',
    'parking_count': 'keep',
    'parking_deposit': 'keep',
    'parking_note': 'keep',
    'management_fee': 'keep',
    'reserve_fund': 'keep',
    'management_type': 'keep',
    'management_method': 'keep',
    'land_area': 'keep',
    'private_road_area': 'keep',
    'building_area': 'keep',
    'building_structure': 'keep',
    'national_land_law': 'keep',
    'city_planning': 'keep',
    'land_category': 'keep',
    'topography': 'keep',
    'bcr1': 'keep',
    'far1': 'keep',
    'bcr2': 'keep',
    'far2': 'keep',
    'corner_flag': 'keep',
    'road_condition1': 'keep',
    'road_condition2': 'keep',
    'road_condition3': 'keep',
    'best_use': 'keep',
    'legal_restrictions': 'keep',
    'movie_url1': 'keep',
    'movie_url2': 'keep',
    'no_brokerage_fee_flag': 'keep',
    'admin_memo': 'keep',
    'reins_no_image_flag': 'keep',
    'reins_image_import_flag': 'keep',
  },
  'estate_listing': {
    'id': 'keep',
    'site': 'keep',
    'site_listing_id': 'keep',
    'url': 'keep',
    'title': 'scrub', // 値にメール・電話がまれに入っていた（1件）→ その部分を伏せる
    'property_type_raw': 'keep',
    'property_type': 'keep',
    'price_text': 'keep',
    'price_min': 'keep',
    'price_max': 'keep',
    'land_area_text': 'keep',
    'land_m2_min': 'keep',
    'land_m2_max': 'keep',
    'tsubo_price': 'keep',
    'coverage_ratio': 'keep',
    'floor_area_ratio': 'keep',
    'address_raw': 'keep',
    'pref': 'keep',
    'city': 'keep',
    'town': 'keep',
    'access': 'keep',
    'use_district': 'keep',
    'building_condition': 'keep',
    'transaction_type': 'keep',
    'rights': 'keep',
    'current_status': 'keep',
    'company': 'keep',
    'lat': 'keep',
    'lng': 'keep',
    'geo_source': 'keep',
    'elementary_school': 'keep',
    'elementary_school_key': 'keep',
    'junior_high_school': 'keep',
    'junior_high_school_key': 'keep',
    'school_near_boundary': 'keep',
    'school_checked_at': 'keep',
    'property_group_id': 'keep',
    'status': 'keep',
    'first_seen_at': 'keep',
    'last_seen_at': 'keep',
    'last_seen_staff_id': 'keep',
    'last_list_key': 'keep',
    'ended_at': 'keep',
    'updated_at': 'keep',
  },
  'estate_listing_history': {
    'id': 'keep',
    'listing_id': 'keep',
    'change_type': 'keep',
    'price_before': 'keep',
    'price_after': 'keep',
    'before_json': 'keep',
    'after_json': 'keep',
    'staff_id': 'keep',
    'created_at': 'keep',
  },
  'estate_patrol': {
    'id': 'keep',
    'site': 'keep',
    'label': 'keep',
    'url': 'keep',
    'sort': 'keep',
    'enabled': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
    'updated_staff_id': 'keep',
  },
  'estate_suumo': {
    'id': 'keep',
    'listing_no': 'keep',
    'url': 'keep',
    'title': 'scrub', // 値にメール・電話がまれに入っていた（1件）→ その部分を伏せる
    'price_text': 'keep',
    'address': 'keep',
    'access': 'keep',
    'land_area_text': 'keep',
    'land_area_kind': 'keep',
    'tsubo_price_text': 'keep',
    'ratio_text': 'keep',
    'company': 'keep',
    'osusume': 'keep',
    'raw': 'keep',
    'first_seen_at': 'keep',
    'last_seen_at': 'keep',
    'last_seen_staff_id': 'keep',
  },
  'event_calendar': {
    'id': 'keep',
    'startDate': 'keep',
    'endDate': 'keep',
    'category': 'keep',
    'title': 'keep',
    'shop': 'keep',
    'flag': 'keep',
    'new': 'keep',
    'reserved': 'keep',
    'registered': 'keep',
    'next': 'keep',
    'note': 'keep',
    'url': 'keep',
    'contents': 'keep',
  },
  'event_db': {
    'no': 'keep',
    'id': 'keep',
    'time': 'keep',
    'date': 'keep',
    'name': 'drop', // 人の名前・家族
    'kana': 'drop', // 人の名前・家族
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'street': 'area', // 住所は都道府県＋市区町村まで
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'age': 'keep',
    'adult': 'keep',
    'child': 'keep',
    'house': 'keep',
    'interview': 'keep',
    'request': 'keep',
    'medium': 'keep',
    'area': 'area', // 住所は都道府県＋市区町村まで
    'site': 'keep',
    'question': 'keep',
    'agree': 'keep',
    'reserved_at': 'keep',
    'status': 'keep',
    'check_in_time': 'keep',
    'check_out_time': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'staff': 'keep',
    'festa': 'keep',
    'shop': 'keep',
    'title': 'keep',
    'sync': 'keep',
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
  },
  'event_form': {
    'id': 'keep',
    'title': 'keep',
    'calendar_id': 'keep',
    'mail_to': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail_cc': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'fields': 'keep',
    'active': 'keep',
    'created_by': 'keep',
    'created_at': 'keep',
    'updated_by': 'keep',
    'updated_at': 'keep',
  },
  'family_info': {
    'no': 'keep',
    'id': 'keep',
    'shop': 'keep',
    'name': 'drop', // 人の名前・家族
    'family_info': 'drop', // 人の名前・家族
  },
  'form_cv': {
    'no': 'keep',
    'brand': 'keep',
    'time': 'keep',
    'campaignName': 'keep',
    'campaignId': 'keep',
    'url': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'source': 'keep',
  },
  'form_database': {
    'id': 'keep',
    'brand': 'keep',
    'mail_to': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail_cc': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'thanks': 'keep',
    'redirect': 'keep',
    'notice': 'keep',
    'shop': 'keep',
    'date': 'keep',
    'name': 'drop', // 人の名前・家族
    'kana': 'drop', // 人の名前・家族
    'age': 'keep',
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'line_id': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'medium': 'keep',
    'awareness': 'keep',
    'question': 'keep',
    'attention': 'keep',
    'color_code': 'keep',
    'img_code': 'keep',
  },
  'form_list': {
    'id': 'keep',
    'campaign_name': 'keep',
    'campaign_id': 'keep',
    'day': 'keep',
    'url': 'keep',
    'brand': 'keep',
    'campaign_to': 'drop', // 値にメール・電話が多く入っていた（369件／369件）
    'campaign_cc': 'drop', // 値にメール・電話が多く入っていた（368件／368件）
    'thanks': 'keep',
    'redirect': 'keep',
    'sns': 'keep',
    'flyer': 'keep',
    'landing': 'keep',
  },
  'form_show': {
    'no': 'keep',
    'time': 'keep',
    'brand': 'keep',
    'campaign': 'keep',
    'url': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'source': 'keep',
    'campaign_name': 'keep',
  },
  'form_table': {
    'id': 'keep',
    'registered_date': 'keep',
    'campaign': 'keep',
    'campaign_id': 'keep',
    'url': 'keep',
    'tag': 'keep',
    'brand': 'keep',
    'mail_to': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail_cc': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'redirect': 'keep',
    'thanks': 'keep',
    'notice': 'keep',
    'name': 'keep',
    'kana': 'keep',
    'age': 'keep',
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'line_id': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'keep',
    'question': 'keep',
    'attention': 'keep',
    'shop': 'keep',
    'date': 'keep',
    'medium': 'keep',
    'awareness': 'keep',
    'thanks_subject': 'keep',
    'thanks_body': 'keep',
    'internal_subject': 'keep',
    'internal_body': 'keep',
  },
  'funding_plan': {
    'id': 'keep',
    'k_name': 'drop', // 人の名前・家族
    'k_kana': 'drop', // 人の名前・家族
    'k_date': 'keep',
    'k_shop': 'keep',
    'k_staff': 'keep',
    'k_addr': 'area', // 住所は都道府県＋市区町村まで
    'k_tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'k_mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'k_now': 'keep',
    'k_h_name': 'drop', // 人の名前・家族
    'k_h_birth': 'keep',
    'k_h_age': 'keep',
    'k_h_work': 'drop', // お客様の勤め先
    'k_w_name': 'drop', // 人の名前・家族
    'k_w_birth': 'keep',
    'k_w_age': 'keep',
    'k_w_work': 'drop', // お客様の勤め先
    'k_inc1': 'keep',
    'k_inc2': 'keep',
    'k_jiko': 'keep',
    'k_enjo': 'keep',
    'k_chochiku': 'keep',
    'k_rent': 'keep',
    'k_park': 'keep',
    'k_elec': 'keep',
    'k_gas': 'keep',
    'k_l1': 'keep',
    'k_l2': 'keep',
    'k_l3': 'keep',
    'k_lb': 'keep',
    'k_trigger_etc': 'keep',
    'k_timing': 'keep',
    'k_area': 'keep',
    'k_style': 'keep',
    'k_tsubo': 'keep',
    'k_yuka': 'keep',
    'k_hope': 'keep',
    'k_landhave': 'keep',
    'k_makers': 'keep',
    'k_landwish': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'k_worry': 'keep',
    'k_youbou': 'keep',
    'k_memo': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'd_tatemono': 'keep',
    'd_futai': 'keep',
    'd_solarKw': 'keep',
    'd_shohi': 'keep',
    'd_tochi': 'keep',
    'd_yobi': 'keep',
    'd_bonus': 'keep',
    'd_years': 'keep',
    'd_rate': 'keep',
    'd_danshin': 'keep',
    'd_kounetsuRate': 'keep',
    's_kenchikuchi': 'keep',
    's_landM2': 'keep',
    's_f1': 'keep',
    's_f2': 'keep',
    's_sekou': 'keep',
    's_m_kari': 'keep',
    's_m_bonus': 'keep',
    's_m_years': 'keep',
    's_m_rate': 'keep',
    's_m_bank': 'keep',
    's_p_kari': 'keep',
    's_p_bonus': 'keep',
    's_p_years': 'keep',
    's_p_rate': 'keep',
    's_p_bank': 'keep',
    's_bikou': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'g_type': 'keep',
    'g_setai': 'keep',
    'g_mode': 'keep',
    'g_income': 'keep',
    'g_fuyou': 'keep',
    'g_shotoku': 'keep',
    'g_juumin': 'keep',
    'v_panelW': 'keep',
    'v_houi': 'keep',
    'v_koubai': 'keep',
    'v_keisu': 'keep',
    'v_baiden': 'keep',
    'v_kaiden': 'keep',
    'v_jika': 'keep',
    'v_tax': 'keep',
    'v_cost': 'keep',
    'v_years': 'keep',
    'v_batUse': 'keep',
    'v_batKwh': 'keep',
    'v_batCost': 'keep',
    'v_batHojo': 'keep',
    'v_batEff': 'keep',
    'v_batNight': 'keep',
    't_wait': 'keep',
    't_upRate': 'keep',
    't_futureRate': 'keep',
    't_yRate': 'keep',
    't_y1': 'keep',
    't_y2': 'keep',
    't_kidAge': 'keep',
    't_addPay': 'keep',
    'f_up': 'keep',
    'f_tedori': 'keep',
    'f_teinen': 'keep',
    'f_saikoyo': 'keep',
    'f_taishoku': 'keep',
    'f_nenkin': 'keep',
    'f_seikatsu': 'keep',
    'f_kotei': 'keep',
    'f_shuzen': 'keep',
    'f_hoken': 'keep',
    'f_carCycle': 'keep',
    'f_carCost': 'keep',
    'f_other': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'x_auto': 'keep',
    'x_shokuhi': 'keep',
    'x_suido': 'keep',
    'x_water': 'keep',
    'x_tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'x_net': 'keep',
    'x_iryo': 'keep',
    'x_leisure': 'keep',
    'x_shinbun': 'keep',
    'x_ifuku': 'keep',
    'x_nhk': 'keep',
    'x_e1n': 'keep',
    'x_e1': 'keep',
    'x_e2n': 'keep',
    'x_e2': 'keep',
    'x_e3n': 'keep',
    'x_e3': 'keep',
    'x_choSou': 'keep',
    'x_choTsuki': 'keep',
    'x_choBonus': 'keep',
    'x_incH': 'keep',
    'x_incW': 'keep',
    'x_incE': 'keep',
    'x_h1': 'keep',
    'x_h2': 'keep',
    'x_h3': 'keep',
    'x_h4': 'keep',
    'x_h5': 'keep',
    'x_h6': 'keep',
    'x_h7': 'keep',
    'x_h8': 'keep',
    'x_h9n': 'keep',
    'x_h9': 'keep',
    'x_h10n': 'keep',
    'x_h10': 'keep',
    'x_w1': 'keep',
    'x_w2': 'keep',
    'x_w3': 'keep',
    'x_w4': 'keep',
    'x_w5': 'keep',
    'x_w6': 'keep',
    'x_w7': 'keep',
    'x_w8': 'keep',
    'x_w9n': 'keep',
    'x_w9': 'keep',
    'x_w10n': 'keep',
    'x_w10': 'keep',
    'x_c1': 'keep',
    'x_c2n': 'keep',
    'x_c2': 'keep',
    'w_start': 'keep',
    'ln_asof': 'keep',
    'ln_source': 'keep',
    'ln_feedUrl': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'bk_kari': 'keep',
    'bk_years': 'keep',
    'bk_incFee': 'keep',
    'bk_memo': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'bk_apply1': 'keep',
    'bk_apply2': 'keep',
    'bk_apply3': 'keep',
    'kids': 'drop', // 人の名前・家族
    'k_trigger': 'keep',
    's1': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    's2': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    's3': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    's4': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    's5': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'loans': 'keep',
    'w_days': 'keep',
    'w_done': 'keep',
    'updated_by': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
    't_pref': 'keep',
    't_city': 'keep',
    't_station': 'keep',
    't_budget': 'keep',
    't_needTsubo': 'keep',
    't_radius': 'keep',
    't_lat': 'keep',
    't_lng': 'keep',
    't_addr': 'area', // 住所は都道府県＋市区町村まで
    't_muni': 'keep',
    't_area': 'keep',
    't_dist': 'keep',
    'lands': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'w_dates': 'keep',
  },
  'google_ad_clicks': {
    'gclid': 'keep',
    'brand': 'keep',
    'customer_id': 'keep',
    'click_date': 'keep',
    'campaign_id': 'keep',
    'campaign_name': 'keep',
    'ad_group_id': 'keep',
    'ad_group_name': 'keep',
    'keyword': 'keep',
    'match_type': 'keep',
    'device': 'keep',
    'network': 'keep',
    'click_type': 'keep',
    'slot': 'keep',
    'page_number': 'keep',
    'imported_at': 'keep',
  },
  'google_review': {
    'no': 'keep',
    'shop': 'keep',
    'id': 'keep',
    'address': 'keep',
    'average': 'keep',
    'amount': 'keep',
    'recently_review': 'keep',
    'review_history': 'keep',
    'url': 'keep',
  },
  'guide_article': {
    'id': 'keep',
    'title': 'keep',
    'division': 'keep',
    'section': 'keep',
    'summary': 'keep',
    'body': 'scrub', // 値にメール・電話がまれに入っていた（1件）→ その部分を伏せる
    'sort': 'keep',
    'published': 'keep',
    'updated_by': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'homes_db': {
    'id': 'keep',
    'id_homes': 'keep',
    'name_homes': 'drop', // 人の名前・家族
    'kana_homes': 'drop', // 人の名前・家族
    'zip_homes': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address_homes': 'area', // 住所は都道府県＋市区町村まで
    'mail_homes': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'phone_homes': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'period_homes': 'keep',
    'estate_homes': 'keep',
    'status_homes': 'keep',
    'budget_detail_homes': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'income_homes': 'keep',
    'age_homes': 'keep',
    'place_homes': 'keep',
    'shop_homes': 'keep',
    'date_homes': 'keep',
  },
  'homes_db_kaeru': {
    'no': 'keep',
    'userUrl': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'registered': 'keep',
    'propertyUrl': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'category': 'keep',
    'propertyName': 'keep',
    'price': 'keep',
    'area': 'area', // 住所は都道府県＋市区町村まで
    'railway': 'keep',
    'large': 'keep',
    'plan': 'keep',
    'propertyId': 'keep',
    'companyId': 'keep',
    'userId': 'keep',
    'name': 'drop', // 人の名前・家族
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mobile': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'homes_db_resale': {
    'no': 'keep',
    'registered': 'keep',
    'userUrl': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'propertyUrl': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'category': 'keep',
    'propertyName': 'keep',
    'price': 'keep',
    'area': 'area', // 住所は都道府県＋市区町村まで
    'railway': 'keep',
    'large': 'keep',
    'plan': 'keep',
    'propertyId': 'keep',
    'companyId': 'keep',
    'userId': 'keep',
    'name': 'drop', // 人の名前・家族
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mobile': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'homes_summary_db': {
    'no': 'keep',
    'property_id': 'keep',
    'company_management_number': 'keep',
    'property_name': 'keep',
    'room_section': 'keep',
    'address': 'keep',
    'railway_line': 'keep',
    'station': 'keep',
    'walk_minutes': 'keep',
    'bus_minutes': 'keep',
    'price_rent': 'keep',
    'common_service_fee': 'keep',
    'layout': 'keep',
    'exclusive_area': 'keep',
    'property_type': 'keep',
    'construction_year': 'keep',
    'created_date': 'keep',
    'updated_date': 'keep',
    'status': 'keep',
    'floor_plan_image': 'keep',
    'exterior_image': 'keep',
    'lifull_homes_published': 'keep',
    'special_ad_impressions': 'keep',
    'special_ad_clicks': 'keep',
    'detail_page_views': 'keep',
    'inquiries_count': 'keep',
    'inquiry_rate': 'keep',
  },
  'hotlead_db': {
    'no': 'keep',
    'id': 'keep',
    'status': 'keep',
    'ticket_stop_reason_type': 'keep',
    'ticket_stop_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'ticket_at': 'keep',
    'updated_at': 'keep',
    'hotlead_url': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'store_id': 'keep',
    'store_name': 'keep',
    'unit_id': 'keep',
    'unit_name': 'drop', // 人の名前・家族
    'client_user_name': 'drop', // 人の名前・家族
    'appointment_status': 'keep',
    'appointment_start_at': 'keep',
    'appointment_start_at2': 'keep',
    'appointment_place_type': 'keep',
    'appointment_place': 'keep',
    'appointment_adult_count': 'keep',
    'appointment_adult_count_note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'appointment_child_count': 'keep',
    'appointment_child_count_note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'appointment_transportation': 'keep',
    'appointment_guidance_types': 'keep',
    'appointment_guidance': 'keep',
    'appointment_cancel_reason_type': 'keep',
    'appointment_cancel_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'name': 'drop', // 人の名前・家族
    'name_kana': 'drop', // 人の名前・家族
    'age': 'keep',
    'gender': 'keep',
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'phone_note': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'desired_contact_method': 'scrub', // 値にメール・電話がまれに入っていた（1件）→ その部分を伏せる
    'inquiry_detail': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'appointment_desired_date1_note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'appointment_desired_date2_note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'family_adult_count': 'keep',
    'family_child_count': 'keep',
    'family_pet_count': 'keep',
    'family_pet_count_note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'holidays': 'keep',
    'interests': 'keep',
    'employment_status': 'drop', // お客様の勤め先
    'employment_company_name': 'drop', // お客様の勤め先
    'years_of_service': 'keep',
    'salary': 'keep',
    'fund': 'keep',
    'cashing': 'keep',
    'cashing_note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'has_scheduled_loan': 'keep',
    'property_find_duration': 'keep',
    'property_find_duration_note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'done_loan_simulate': 'keep',
    'done_loan_simulate_note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'social_style': 'keep',
    'social_style_note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'interest_other_property_or_company': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'visited_property_experience': 'keep',
    'inquiry_competitor_status': 'keep',
    'residence_type': 'keep',
    'monthly_house_payment': 'keep',
    'housing_loan_balance': 'keep',
    'car_name': 'drop', // 人の名前・家族
    'car_count': 'keep',
    'monthly_parking_fee': 'keep',
    'current_floor_plan': 'keep',
    'demand_house_floors_count': 'keep',
    'demand_property_types': 'keep',
    'demand_higher_price': 'keep',
    'demand_higher_price_note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'demand_parking_capacity': 'keep',
    'demand_other_condition': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'demand_area': 'keep',
    'demand_train_station': 'keep',
    'demand_walking_time': 'keep',
    'demand_walking_time_note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'demand_time_to_relocate': 'keep',
    'demand_time_to_relocate_note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'purchasing_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'inquiry_reasons': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'demand_building_site': 'keep',
    'has_building_site': 'keep',
    'has_building_site_note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'demand_time_to_build': 'keep',
    'visited_exhibition_experience': 'keep',
    'relation_with_property': 'keep',
    'demand_selling_price': 'keep',
    'demand_selling_price_note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'selling_property_type': 'keep',
    'selling_address': 'area', // 住所は都道府県＋市区町村まで
    'selling_address_kana': 'drop', // 人の名前・家族
    'selling_land_area': 'keep',
    'selling_building_area': 'keep',
    'selling_occupied_area': 'keep',
    'selling_built_at': 'keep',
    'selling_resident': 'keep',
    'selling_property_purchased_price': 'keep',
    'selling_remodeling_history': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'selling_purchased_time': 'keep',
    'selling_floor_plan': 'keep',
    'selling_management_fee': 'keep',
    'selling_repair_reserve_fund': 'keep',
    'selling_property_right': 'keep',
    'property_name1': 'keep',
    'property_URL1': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'property_type1': 'keep',
    'property_address1': 'area', // 住所は都道府県＋市区町村まで
    'property_price1': 'keep',
    'property_building_area1': 'keep',
    'property_land_area1': 'keep',
    'property_floor_plan1': 'keep',
    'property_code1': 'keep',
    'lead_at1': 'keep',
    'property_name2': 'keep',
    'property_URL2': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'property_type2': 'keep',
    'property_address2': 'area', // 住所は都道府県＋市区町村まで
    'property_price2': 'keep',
    'property_building_area2': 'keep',
    'property_land_area2': 'keep',
    'property_floor_plan2': 'keep',
    'property_code2': 'keep',
    'lead_at2': 'keep',
    'property_name3': 'keep',
    'property_URL3': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'property_type3': 'keep',
    'property_address3': 'area', // 住所は都道府県＋市区町村まで
    'property_price3': 'keep',
    'property_building_area3': 'keep',
    'property_land_area3': 'keep',
    'property_floor_plan3': 'keep',
    'property_code3': 'keep',
    'lead_at3': 'keep',
    'request_material_file_name1': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'request_material_file_name2': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'request_material_file_name3': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'media_name1': 'keep',
    'media_name2': 'keep',
    'media_name3': 'keep',
    'action_history': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'households': {
    'no': 'keep',
    'pref': 'keep',
    'area': 'keep',
    'year': 'keep',
    'amount': 'keep',
    'one_person': 'keep',
    'more_two_people': 'keep',
    'live_together': 'keep',
  },
  'households_c': {
    'no': 'keep',
    'pref': 'keep',
    'area': 'keep',
    'type': 'keep',
    'amount': 'keep',
    'one_person_under65': 'keep',
    'one_person_under30': 'keep',
    'one_person_30_64': 'keep',
    'one_person_over65': 'keep',
    'wife_husband': 'keep',
    'wife_husband_over65': 'keep',
    'wife_husband_child_under3': 'keep',
    'wife_husband_child_3_5': 'keep',
    'wife_husband_child_6_9': 'keep',
    'wife_husband_child_10_17': 'keep',
    'wife_husband_child_18_24': 'keep',
    'wife_husband_child_over25': 'keep',
  },
  'house_maker': {
    'no': 'keep',
    'label': 'keep',
    'letter': 'keep',
  },
  'iei_db': {
    'no': 'keep',
    'id': 'keep',
    'assessment_method': 'keep',
    'assessment_type': 'keep',
    'property_type': 'keep',
    'property_address': 'area', // 住所は都道府県＋市区町村まで
    'building_area': 'keep',
    'land_area': 'keep',
    'floor_plan': 'keep',
    'built_year': 'keep',
    'current_status': 'keep',
    'rent': 'keep',
    'ownership': 'keep',
    'reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'sale_timing': 'keep',
    'contact_date': 'keep',
    'contact_time': 'keep',
    'hopes': 'keep',
    'requests': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'name': 'drop', // 人の名前・家族
    'name_kana': 'drop', // 人の名前・家族
    'age': 'keep',
    'address': 'area', // 住所は都道府県＋市区町村まで
    'tel1': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'tel2': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'registered_at': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'ieuru_resale': {
    'no': 'keep',
    'id': 'keep',
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'name': 'drop', // 人の名前・家族
    'nameKana': 'drop', // 人の名前・家族
    'age': 'keep',
    'address': 'area', // 住所は都道府県＋市区町村まで
    'mobile': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'preferredContactTime': 'keep',
    'reasonForAssessment': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'requestsToCompany': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'replacementFlag': 'keep',
    'assessmentMethod': 'keep',
    'comment': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'requestDate': 'keep',
    'concurrentAssessments': 'keep',
    'propertyType': 'keep',
    'propertyAddress': 'area', // 住所は都道府県＋市区町村まで
    'mansionName': 'drop', // 査定を頼んだお客様の家の建物名（住所と合わせると個人が分かる）
    'roomNumber': 'keep',
    'buildingName': 'drop', // 査定を頼んだお客様の家の建物名（住所と合わせると個人が分かる）
    'exclusiveArea': 'keep',
    'buildingArea': 'keep',
    'landArea': 'keep',
    'totalFloorArea': 'keep',
    'floorPlan': 'keep',
    'buildingAge': 'keep',
    'propertyStatus': 'keep',
    'relationshipToProperty': 'keep',
    'ownershipPeriod': 'keep',
    'surroundingEnvironment': 'keep',
    'buildingStructure': 'keep',
    'roadFrontage': 'keep',
    'propertyAppeal': 'keep',
    'purchaseAssessment': 'keep',
    'assessmentAmountHighAndFast': 'keep',
    'priceMovement': 'keep',
    'amountAfterTaxes': 'keep',
    'concerns': 'keep',
    'whatToDoIfSoldHigher': 'keep',
    'registered': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'information': {
    'id': 'keep',
    'date': 'keep',
    'title': 'keep',
    'content': 'keep',
    'poster': 'keep',
    'img_1': 'keep',
    'img_2': 'keep',
    'img_3': 'keep',
    'img_4': 'keep',
    'list': 'keep',
  },
  'inquiry_ambassador': {
    'no': 'keep',
    'ambassador_no': 'keep',
    'ambassador_id': 'keep',
    'name': 'drop', // 人の名前・家族
    'kana': 'drop', // 人の名前・家族
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'build_area': 'keep',
    'message': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'mobile': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'account': 'keep',
    'shop': 'keep',
    'staff': 'keep',
    'inquiry_date': 'keep',
    'sync': 'keep',
    'division': 'keep',
    'agreed': 'keep',
    'mail_sent': 'keep',
    'notify_sent': 'keep',
    'master_data_id': 'keep',
  },
  'inquiry_customer': {
    'id': 'keep',
    'inquiry_id': 'keep',
    'pg_id': 'keep',
    'mhl_id': 'keep',
    'mhl_url': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'mhl_mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'inquiry_date': 'keep',
    'medium': 'keep',
    'response_medium': 'keep',
    'awareness_media': 'keep',
    'first_name': 'drop', // 人の名前・家族
    'last_name': 'drop', // 人の名前・家族
    'first_name_kana': 'drop', // 人の名前・家族
    'last_name_kana': 'drop', // 人の名前・家族
    'mobile': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'landline': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'current_age': 'keep',
    'current_age_date': 'keep',
    'budget': 'keep',
    'annual_income': 'keep',
    'line_id': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'pref': 'keep',
    'city': 'keep',
    'town': 'keep',
    'street': 'area', // 住所は都道府県＋市区町村まで
    'building': 'drop', // 人の名前・家族
    'brand': 'keep',
    'shop': 'keep',
    'sync': 'keep',
    'staff': 'keep',
    'area': 'area', // 住所は都道府県＋市区町村まで
    'reserved_date': 'keep',
    'reserved_time': 'keep',
    'black_list': 'keep',
    'hp_campaign': 'keep',
    'delete_flag': 'keep',
    'duplicate': 'keep',
    'note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'utm_source': 'keep',
    'utm_medium': 'keep',
    'utm_campaign': 'keep',
    'utm_term': 'keep',
    'utm_content': 'keep',
    'referrer': 'drop', // 参照元の URL（パラメータに個人の値が入ることがある）
    'first_visit': 'keep',
    'hotlead_url': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'url_params': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'landing_params': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'category': 'keep',
    'property': 'keep',
    'duplicate_flag': 'keep',
    'gift_flag': 'keep',
    'support_flag': 'keep',
    'black_flag': 'keep',
  },
  'inquiry_customer_kaeru': {
    'id': 'keep',
    'inquiry_id': 'keep',
    'pg_id': 'keep',
    'mhl_id': 'keep',
    'mhl_url': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'mhl_mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'inquiry_date': 'keep',
    'medium': 'keep',
    'response_medium': 'keep',
    'awareness_media': 'keep',
    'first_name': 'drop', // 人の名前・家族
    'last_name': 'drop', // 人の名前・家族
    'first_name_kana': 'drop', // 人の名前・家族
    'last_name_kana': 'drop', // 人の名前・家族
    'mobile': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'landline': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'budget': 'keep',
    'annual_income': 'keep',
    'line_id': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'pref': 'keep',
    'city': 'keep',
    'town': 'keep',
    'street': 'area', // 住所は都道府県＋市区町村まで
    'building': 'drop', // 人の名前・家族
    'brand': 'keep',
    'shop': 'keep',
    'sync': 'keep',
    'staff': 'keep',
    'property': 'keep',
    'area': 'area', // 住所は都道府県＋市区町村まで
    'area_2': 'keep',
    'area_3': 'keep',
    'school_area': 'keep',
    'other_condition': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'reserved_date': 'keep',
    'reserved_time': 'keep',
    'black_list': 'keep',
    'hp_campaign': 'keep',
    'delete_flag': 'keep',
    'duplicate': 'keep',
    'note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'utm_source': 'keep',
    'utm_medium': 'keep',
    'utm_campaign': 'keep',
    'utm_term': 'keep',
    'utm_content': 'keep',
    'referrer': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'first_visit': 'keep',
    'hotlead_url': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'url': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'category': 'keep',
    'duplicate_flag': 'keep',
    'gift_flag': 'keep',
    'support_flag': 'keep',
    'black_flag': 'keep',
    'landing_params': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'inquiry_customer_resale': {
    'id': 'keep',
    'inquiry_id': 'keep',
    'category': 'keep',
    'pg_id': 'keep',
    'mhl_id': 'keep',
    'mhl_url': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'mhl_mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'inquiry_date': 'keep',
    'medium': 'keep',
    'response_medium': 'keep',
    'first_name': 'drop', // 人の名前・家族
    'last_name': 'drop', // 人の名前・家族
    'first_name_kana': 'drop', // 人の名前・家族
    'last_name_kana': 'drop', // 人の名前・家族
    'mobile': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'landline': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'line_id': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'pref': 'keep',
    'city': 'keep',
    'town': 'keep',
    'street': 'area', // 住所は都道府県＋市区町村まで
    'building': 'drop', // 人の名前・家族
    'brand': 'keep',
    'shop': 'keep',
    'sync': 'keep',
    'staff': 'keep',
    'property': 'keep',
    'area': 'area', // 住所は都道府県＋市区町村まで
    'reserved_date': 'keep',
    'reserved_time': 'keep',
    'black_list': 'keep',
    'hp_campaign': 'keep',
    'delete_flag': 'keep',
    'duplicate': 'keep',
    'note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'utm_source': 'keep',
    'utm_medium': 'keep',
    'utm_campaign': 'keep',
    'utm_term': 'keep',
    'utm_content': 'keep',
    'referrer': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'first_visit': 'keep',
    'hotlead_url': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'url': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'duplicate_flag': 'keep',
    'gift_flag': 'keep',
    'support_flag': 'keep',
    'black_flag': 'keep',
  },
  'inquiry_dup_key': {
    'brand': 'keep',
    'src_id': 'keep',
    'mail_key': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'mobile_key': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'dup_count': 'keep',
    'updated_at': 'keep',
  },
  'inquiry_introductory': {
    'no': 'keep',
    'dedupKey': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'campaignName': 'keep',
    'referrerType': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'division': 'keep',
    'brand': 'keep',
    'registrantName': 'drop', // 人の名前・家族
    'registrantKana': 'drop', // 人の名前・家族
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'companyName': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'postalCode': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'area': 'area', // 住所は都道府県＋市区町村まで
    'tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'fax': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mobile': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mailPermission': 'keep',
    'salesStaff': 'keep',
    'friendName': 'drop', // 人の名前・家族
    'friendKana': 'drop', // 人の名前・家族
    'friendTel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'friendLineId': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'guideStaff': 'keep',
    'shop': 'keep',
    'staff': 'keep',
    'sync': 'keep',
    'master_data_id': 'keep',
    'registered': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'createdAt': 'keep',
    'duplicate_tag': 'keep',
    'blacklist_tag': 'keep',
  },
  'internal_campaign': {
    'id': 'keep',
    'start_date': 'keep',
    'end_date': 'keep',
    'title': 'keep',
    'contents': 'keep',
    'created_by': 'keep',
    'updated_by': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'interview_sheet': {
    'no': 'keep',
    'name': 'drop', // 人の名前・家族
    'id': 'keep',
    'shop': 'keep',
    'interview_log': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'introductory': {
    'no': 'keep',
    'name': 'keep',
  },
  'k-snap': {
    'id': 'keep',
    'detail': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'category': 'keep',
    'plan': 'keep',
    'pref': 'keep',
    'town': 'keep',
    'brand': 'keep',
    'shop': 'keep',
    'note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'tag': 'keep',
    'image': 'keep',
    'staff': 'keep',
    'created_at': 'keep',
    'show_snap': 'keep',
    'url': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'staff_show': 'keep',
    'owner': 'keep',
  },
  'kaeeru_db': {
    'id': 'keep',
    'type': 'keep',
    'location': 'keep',
    'area': 'area', // 住所は都道府県＋市区町村まで
    'status': 'keep',
    'schedule': 'keep',
    'relation': 'keep',
    'price': 'keep',
    'name': 'drop', // 人の名前・家族
    'name_kana': 'drop', // 人の名前・家族
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'registered': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'kaeru_building': {
    'property_id': 'keep',
    'name': 'keep',
    'use_code': 'keep',
    'category': 'keep',
    'progress_status': 'keep',
    'sales_status': 'keep',
    'area': 'keep',
    'pref': 'keep',
    'constructionDate': 'keep',
    'completionDate': 'keep',
    'handoverDate': 'keep',
    'contractDate': 'keep',
    'staff': 'keep',
  },
  'kaeru_estate_property': {
    'estate_id': 'keep',
    'property_kind': 'keep',
    'property_item': 'keep',
    'reins_no': 'keep',
    'sales_status': 'keep',
    'deal_status': 'keep',
    'price': 'keep',
    'address1': 'keep',
    'address2': 'keep',
    'address3': 'keep',
    'property_name': 'keep',
    'room_no': 'keep',
    'lat': 'keep',
    'lng': 'keep',
    'line_name': 'keep',
    'station': 'keep',
    'walk_min1': 'keep',
    'walk_m1': 'keep',
    'bus_min': 'keep',
    'bus_line': 'keep',
    'bus_stop': 'keep',
    'walk_min2': 'keep',
    'walk_m2': 'keep',
    'price_per_m2': 'keep',
    'price_per_tsubo': 'keep',
    'yield_rate': 'keep',
    'land_right': 'keep',
    'zoning1': 'keep',
    'zoning2': 'keep',
    'current_status': 'keep',
    'conditions': 'keep',
    'special_flag': 'keep',
    'delivery': 'keep',
    'delivery_terms': 'keep',
    'note1': 'keep',
    'note2': 'keep',
    'sales_point': 'keep',
    'transaction_type': 'keep',
    'equipment_text': 'keep',
    'feature_text': 'keep',
    'terms_text': 'keep',
    'free_memo': 'keep',
    'registered_on': 'keep',
    'updated_on': 'keep',
    'contracted_on': 'keep',
    'contracted_month': 'keep',
    'info_source': 'keep',
    'register_method': 'keep',
    'display_flag': 'keep',
    'image_flag': 'keep',
    'latlng_flag': 'keep',
    'origin_agent': 'keep',
    'origin_agent_tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'builder': 'keep',
    'permission_kind': 'keep',
    'photo_permission_kind': 'keep',
    'permitted_on': 'keep',
    'permission_fax_id': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'permission_fax_flag': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'layout': 'keep',
    'layout_code': 'keep',
    'layout_detail': 'keep',
    'built_month': 'keep',
    'exclusive_area': 'keep',
    'balcony_area': 'keep',
    'direction': 'keep',
    'floors_above': 'keep',
    'floors_below': 'keep',
    'floor_no': 'keep',
    'total_units': 'keep',
    'parking': 'keep',
    'parking_fee': 'keep',
    'parking_count': 'keep',
    'parking_deposit': 'keep',
    'parking_note': 'keep',
    'management_fee': 'keep',
    'repair_reserve': 'keep',
    'management_type': 'keep',
    'management_method': 'keep',
    'land_area': 'keep',
    'private_road_area': 'keep',
    'building_area': 'keep',
    'structure': 'keep',
    'land_act': 'keep',
    'city_planning': 'keep',
    'land_category': 'keep',
    'terrain': 'keep',
    'coverage1': 'keep',
    'floor_ratio1': 'keep',
    'coverage2': 'keep',
    'floor_ratio2': 'keep',
    'corner_lot': 'keep',
    'road1': 'keep',
    'road2': 'keep',
    'road3': 'keep',
    'frontage': 'keep',
    'depth_m': 'keep',
    'best_use': 'keep',
    'legal_restrictions': 'keep',
    'video_url1': 'keep',
    'video_url2': 'keep',
    'admin_memo': 'keep',
    'reins_no_image': 'keep',
    'reins_image_imported': 'keep',
    'property_db_id': 'keep',
    'listed': 'keep',
    'last_run_id': 'keep',
    'first_seen_at': 'keep',
    'imported_at': 'keep',
  },
  'khf_customers': {
    'no': 'keep',
    'id_action': 'keep',
    'staff': 'keep',
    'shop': 'keep',
    'id_related': 'keep',
    'name': 'drop', // 人の名前・家族
    'kana': 'drop', // 人の名前・家族
    'estate_name_1': 'drop', // 人の名前・家族
    'category': 'keep',
    'medium': 'keep',
    'case': 'keep',
    'id_case': 'keep',
    'status': 'keep',
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'registered': 'keep',
    'reserved': 'keep',
    'contract': 'keep',
    'action': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'rank': 'keep',
  },
  'land_approach': {
    'id': 'keep',
    'legacy_id': 'keep',
    'ap_date': 'keep',
    'ap_time': 'keep',
    'member_id': 'keep',
    'vendor_id': 'keep',
    'vendor_name': 'keep',
    'ap_type': 'keep',
    'contact': 'keep',
    'reaction': 'keep',
    'info_count': 'keep',
    'memo': 'keep',
    'address': 'keep',
    'map_url': 'keep',
    'land_m2': 'keep',
    'is_candidate': 'keep',
    'source_id': 'keep',
    'delete_flag': 'keep',
    'created_by': 'keep',
    'updated_by': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'land_area': {
    'id': 'keep',
    'name': 'keep',
    'label': 'keep',
    'sort': 'keep',
    'active': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'land_daily_count': {
    'id': 'keep',
    'legacy_id': 'keep',
    'count_date': 'keep',
    'member_id': 'keep',
    'cnt_visit': 'keep',
    'cnt_call': 'keep',
    'cnt_recv': 'keep',
    'cnt_mail': 'keep',
    'cnt_fax': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'cnt_direct': 'keep',
    'cnt_bring': 'keep',
    'cnt_info': 'keep',
    'note': 'keep',
    'updated_by': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'land_deal': {
    'id': 'keep',
    'legacy_id': 'keep',
    'member_id': 'keep',
    'kind': 'keep',
    'vendor_id': 'keep',
    'vendor_name': 'keep',
    'address': 'keep',
    'map_url': 'keep',
    'lots': 'keep',
    'land_m2': 'keep',
    'price': 'keep',
    'seller_name': 'drop', // 売主の名前（業務の台帳だがこの列だけ個人）
    'agent_name': 'keep',
    'buy_price': 'keep',
    'terms': 'keep',
    'terms_memo': 'keep',
    'status': 'keep',
    'info_date': 'keep',
    'prop_date': 'keep',
    'offer_date': 'keep',
    'contract_date': 'keep',
    'settle_date': 'keep',
    'memo': 'keep',
    'sim_sales': 'keep',
    'sim_build': 'keep',
    'sim_demolition': 'keep',
    'sim_expense_rate': 'keep',
    'sim_profit_rate': 'keep',
    'offer_to': 'keep',
    'reply_due': 'keep',
    'reply_result': 'keep',
    'reply_date': 'keep',
    'reply_memo': 'keep',
    'lost_reason': 'keep',
    'lost_memo': 'keep',
    'ap_id': 'keep',
    'source_id': 'keep',
    'delete_flag': 'keep',
    'created_by': 'keep',
    'updated_by': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'land_kpi_def': {
    'id': 'keep',
    'kpi_key': 'keep',
    'label': 'keep',
    'unit': 'keep',
    'calc': 'keep',
    'description': 'keep',
    'sort': 'keep',
    'active': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'land_manual_actual': {
    'id': 'keep',
    'ym': 'keep',
    'member_id': 'keep',
    'kpi_key': 'keep',
    'value': 'keep',
    'updated_by': 'keep',
    'updated_at': 'keep',
  },
  'land_member': {
    'id': 'keep',
    'name': 'keep',
    'area_id': 'keep',
    'staff_id': 'keep',
    'active': 'keep',
    'sort': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'land_option': {
    'id': 'keep',
    'list_key': 'keep',
    'value': 'keep',
    'sort': 'keep',
    'active': 'keep',
  },
  'land_report': {
    'id': 'keep',
    'legacy_id': 'keep',
    'report_date': 'keep',
    'member_id': 'keep',
    'done': 'keep',
    'info': 'keep',
    'issue': 'keep',
    'next_plan': 'keep',
    'created_by': 'keep',
    'updated_by': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'land_review': {
    'id': 'keep',
    'ym': 'keep',
    'member_id': 'keep',
    'phase': 'keep',
    'bottleneck': 'keep',
    'good': 'keep',
    'theme': 'keep',
    'comment': 'keep',
    'updated_by': 'keep',
    'updated_at': 'keep',
  },
  'land_setting': {
    'setting_key': 'keep',
    'setting_value': 'keep',
    'updated_at': 'keep',
  },
  'land_source': {
    'id': 'keep',
    'name': 'keep',
    'kind': 'keep',
    'memo': 'keep',
    'sort': 'keep',
    'active': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'land_stock': {
    'id': 'keep',
    'fy': 'keep',
    'member_id': 'keep',
    'area_name': 'keep',
    'proper': 'keep',
    'stock': 'keep',
    'sales': 'keep',
    'sort': 'keep',
    'updated_at': 'keep',
  },
  'land_target': {
    'id': 'keep',
    'period_type': 'keep',
    'period': 'keep',
    'member_id': 'keep',
    'kpi_key': 'keep',
    'value': 'keep',
    'updated_by': 'keep',
    'updated_at': 'keep',
  },
  'land_vendor': {
    'id': 'keep',
    'legacy_id': 'keep',
    'name': 'keep',
    'vkind': 'keep',
    'contact': 'keep',
    'tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'area': 'keep',
    'addr': 'keep',
    'url': 'keep',
    'owner_member_id': 'keep',
    'vendor_rank': 'keep',
    'temp': 'keep',
    'last_visit': 'keep',
    'buy_count': 'keep',
    'memo': 'keep',
    'delete_flag': 'keep',
    'created_by': 'keep',
    'updated_by': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'last_click_medium': {
    'no': 'keep',
    'medium': 'keep',
    'kind': 'keep',
    'sort_key': 'keep',
    'order_flag': 'keep',
    'spec_flag': 'keep',
  },
  'lg_code': {
    'code': 'keep',
    'pref_name': 'keep',
    'city_name': 'keep',
    'pref_short': 'keep',
    'city_short': 'keep',
  },
  'loan_plan_rate': {
    'no': 'keep',
    'month': 'keep',
    'line': 'keep',
    'g': 'keep',
    'id': 'keep',
    'fi': 'keep',
    'plan': 'keep',
    'rtype': 'keep',
    'term': 'keep',
    'feeType': 'keep',
    'dan': 'keep',
    'cond': 'keep',
    'rate': 'keep',
    'base': 'keep',
    'prev': 'keep',
    'asof': 'keep',
    'url': 'keep',
    'conf': 'keep',
    'created_by': 'keep',
    'created_at': 'keep',
  },
  'loan_product': {
    'id': 'keep',
    'g': 'keep',
    'fi': 'keep',
    'pn': 'keep',
    'type': 'keep',
    'url': 'keep',
    'sort': 'keep',
    'active': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'loan_rate': {
    'no': 'keep',
    'id': 'keep',
    'base_date': 'keep',
    'rate': 'keep',
    'asof': 'keep',
    'fee': 'keep',
    'feeMode': 'keep',
    'feeVal': 'keep',
    'hosho': 'keep',
    'hoshoVal': 'keep',
    'dan': 'keep',
    'note': 'keep',
    'warn': 'keep',
    'source': 'keep',
    'confirmed_at': 'keep',
    'confirmed_by': 'keep',
    'created_by': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'master_data': {
    'no': 'keep',
    'id': 'keep',
    'date': 'keep',
    'customer_contacts_name': 'drop', // 人の名前・家族
    'in_charge_store': 'keep',
    'in_charge_user': 'keep',
    'reaction_date': 'keep',
    'first_interviewed_date': 'keep',
    'full_address': 'area', // 住所は都道府県＋市区町村まで
    'sales_promotion_name': 'keep',
    'awareness_media': 'keep',
    'status': 'keep',
    'category': 'keep',
    'has_owned_land': 'keep',
    'customer_contacts_name_kana': 'drop', // 人の名前・家族
    'customer_tags': 'keep',
    'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01J95TC6KEES87F0YXH29AJP7K': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JRCT12N9X24PCQ5QZPAYKB93': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JRF9CZSW65A151WR30NA4PB3': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JSE7H4MQES619NBWX6PQDFRH': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JSE7RNV3VK78YC2GYAG0554D': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customer_contacts_phone_number': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'customer_contacts_mobile_phone_number': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'customer_contacts_email': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'line_id': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'url_params': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'landing_params': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'customer_contacts_gender': 'keep',
    'customer_contacts_birth_date': 'keep',
    'current_age': 'keep',
    'current_age_date': 'keep',
    'customer_contacts_employment_type': 'drop', // お客様の勤め先
    'customer_contacts_employer_name': 'drop', // お客様の勤め先
    'customer_contacts_employer_address': 'drop', // お客様の勤め先
    'customer_contacts_years_of_service': 'keep',
    'customer_contacts_annual_income': 'keep',
    'customer_contacts_count': 'keep',
    'elementary_school_id': 'keep',
    'junior_high_school_id': 'keep',
    'postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'extra_address_info': 'drop', // 名前に反してメールアドレス②
    'current_contract_type': 'keep',
    'current_utility_costs': 'keep',
    'current_rent': 'keep',
    'budget': 'keep',
    'land_budget': 'keep',
    'desired_purchase_date': 'keep',
    'repayment_years': 'keep',
    'bonus_repayment_amount': 'keep',
    'current_loan_status': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'brand': 'keep',
    'first_interviewed_user': 'keep',
    'last_action_step_migration_item_name': 'keep',
    'last_action_step_migration_item_date': 'keep',
    'upcoming_date': 'keep',
    'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99': 'keep',
    'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z': 'keep',
    'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7': 'keep',
    'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN': 'keep',
    'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0': 'keep',
    'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR': 'keep',
    'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG': 'keep',
    'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW': 'keep',
    'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA': 'keep',
    'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG': 'keep',
    'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22': 'keep',
    'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV': 'keep',
    'introduction_person_name': 'drop', // 人の名前・家族
    'introduction_person_category': 'keep',
    'introduction_date': 'keep',
    'created_by_name': 'keep',
    'updated_by_name': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
    'customer_contacts_preferred_method_of_contact': 'keep',
    'customer_contacts_preferred_contact_time': 'drop', // 値にメール・電話が多く入っていた（3件／51件）
    'customer_contacts_holiday_list': 'keep',
    'customer_contacts_commute': 'keep',
    'customer_contacts_homecoming_time': 'keep',
    'customer_contacts_parents_place_info': 'keep',
    'email_subscription_status': 'keep',
    'monthly_repayment_amount': 'keep',
    'self_budget': 'keep',
    'budget_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'desired_purchase_date_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'current_loan_balance': 'keep',
    'current_monthly_repayment_amount': 'keep',
    'house_hunting_motivation': 'keep',
    'discovered_reason_name': 'keep',
    'inquiry_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'desired_property_category2': 'keep',
    'desired_elementary_school1': 'keep',
    'desired_elementary_school2': 'keep',
    'desired_elementary_school3': 'keep',
    'desired_junior_high_school1': 'keep',
    'desired_junior_high_school2': 'keep',
    'desired_junior_high_school3': 'keep',
    'desired_land_area': 'keep',
    'desired_occupancy_area': 'keep',
    'desired_area1_postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'desired_area1_address': 'area', // 住所は都道府県＋市区町村まで
    'desired_area2_postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'desired_area2_address': 'area', // 住所は都道府県＋市区町村まで
    'desired_area3_postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'desired_area3_address': 'area', // 住所は都道府県＋市区町村まで
    'desired_nearby_station1_line_name': 'keep',
    'desired_nearby_station1_name': 'keep',
    'desired_nearby_station1_distance': 'keep',
    'desired_nearby_station2_line_name': 'keep',
    'desired_nearby_station2_name': 'keep',
    'desired_nearby_station2_distance': 'keep',
    'desired_nearby_station3_line_name': 'keep',
    'desired_nearby_station3_name': 'keep',
    'desired_nearby_station3_distance': 'keep',
    'desired_area_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'desired_floor': 'keep',
    'desired_layout_rooms_number': 'keep',
    'desired_layout_rooms_arrangement': 'keep',
    'desired_parking_number': 'keep',
    'desired_age_of_construction_max': 'keep',
    'desired_has_solar_power': 'keep',
    'planned_construction_site': 'keep',
    'contracted_property_id': 'keep',
    'contract_land_application_date': 'keep',
    'contract_building_application_date': 'keep',
    'contract_planned_date': 'keep',
    'contract_land_agreement_date': 'keep',
    'contract_building_agreement_date': 'keep',
    'contract_application_fee_planned_date': 'keep',
    'contract_payment_planned_date': 'keep',
    'contraction_contract_price': 'keep',
    'contraction_estimate_number': 'keep',
    'contraction_funding_plan_number': 'keep',
    'contraction_purchase_order_issued_date': 'keep',
    'additional_contraction_contract_price': 'keep',
    'additional_contraction_estimate_number': 'keep',
    'additional_contraction_funding_plan_number': 'keep',
    'additional_contraction_purchase_order_issued_date': 'keep',
    'handover_contract_price': 'keep',
    'handover_estimate_number': 'keep',
    'handover_funding_plan_number': 'keep',
    'handover_purchase_order_issued_date': 'keep',
    'customer_mortgage_examinations_status': 'keep',
    'customer_mortgage_examinations_application_date': 'keep',
    'customer_mortgage_examinations_proposal_date': 'keep',
    'customer_mortgage_examinations_bank_name': 'keep',
    'customer_mortgage_examinations_desired_loan_amount': 'keep',
    'memo_developer_application_company': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_lawyer': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_fire_insurance': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_site_survey': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_ground_survey': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_other_related_person': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'competitor_lost_contract_date': 'keep',
    'competitors_text': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'competitor_name': 'keep',
    'competitor': 'keep',
    'competitor_lost_contract_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'customer_desired_floor': 'keep',
    'customer_desired_period': 'keep',
    'customer_desired_estate': 'keep',
    'customer_desired_order': 'keep',
    'call_status': 'keep',
    'khg_id': 'keep',
    'desired_pref': 'keep',
    'show_dashboard': 'keep',
    'rank_period': 'keep',
    'step_migration_item_catalog': 'keep',
    'hp_campaign': 'keep',
    'reserved_interview': 'keep',
    'cancel_status': 'keep',
    'k_snap': 'keep',
    'rank_steps': 'keep',
    'lat_lng': 'keep',
    'ice_world': 'keep',
    'call_log': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'customer_contacts_name_2': 'drop', // 人の名前・家族
    'customer_contacts_name_kana_2': 'drop', // 人の名前・家族
    'planned_construction_site_2': 'keep',
    'planned_construction_site_3': 'keep',
    'sales_promotion_name_2': 'keep',
    'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y': 'keep',
    'hotlead_id': 'keep',
    'competitor_win_reason': 'keep',
    'competitor_price_gap': 'keep',
    'competitor_sales_person': 'keep',
    'competitor_countermeasure': 'keep',
    'competitor_campaign': 'keep',
    'memo_marketing': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'next_action_date': 'keep',
    'delete_dashboard': 'keep',
    'portal_flag': 'keep',
    'portal_site': 'keep',
  },
  'master_data_kaeru': {
    'no': 'keep',
    'id': 'keep',
    'date': 'keep',
    'customer_contacts_name': 'drop', // 人の名前・家族
    'in_charge_store': 'keep',
    'in_charge_user': 'keep',
    'reaction_date': 'keep',
    'first_interviewed_date': 'keep',
    'full_address': 'area', // 住所は都道府県＋市区町村まで
    'sales_promotion_name': 'keep',
    'awareness_media': 'keep',
    'status': 'keep',
    'category': 'keep',
    'has_owned_land': 'keep',
    'customer_contacts_name_kana': 'drop', // 人の名前・家族
    'customer_tags': 'keep',
    'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01J95TC6KEES87F0YXH29AJP7K': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JRCT12N9X24PCQ5QZPAYKB93': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JRF9CZSW65A151WR30NA4PB3': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JSE7H4MQES619NBWX6PQDFRH': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JSE7RNV3VK78YC2GYAG0554D': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customer_contacts_phone_number': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'customer_contacts_mobile_phone_number': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'customer_contacts_email': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'line_id': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'customer_contacts_gender': 'keep',
    'customer_contacts_birth_date': 'keep',
    'current_age': 'keep',
    'current_age_date': 'keep',
    'customer_contacts_employment_type': 'drop', // お客様の勤め先
    'customer_contacts_employer_name': 'drop', // お客様の勤め先
    'customer_contacts_employer_address': 'drop', // お客様の勤め先
    'customer_contacts_years_of_service': 'keep',
    'customer_contacts_annual_income': 'keep',
    'customer_contacts_count': 'keep',
    'elementary_school_id': 'keep',
    'junior_high_school_id': 'keep',
    'postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'extra_address_info': 'drop', // 名前に反してメールアドレス②
    'current_contract_type': 'keep',
    'current_utility_costs': 'keep',
    'current_rent': 'keep',
    'budget': 'keep',
    'land_budget': 'keep',
    'desired_purchase_date': 'keep',
    'repayment_years': 'keep',
    'bonus_repayment_amount': 'keep',
    'current_loan_status': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'brand': 'keep',
    'first_interviewed_user': 'keep',
    'last_action_step_migration_item_name': 'keep',
    'last_action_step_migration_item_date': 'keep',
    'upcoming_date': 'keep',
    'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99': 'keep',
    'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z': 'keep',
    'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7': 'keep',
    'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN': 'keep',
    'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0': 'keep',
    'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR': 'keep',
    'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG': 'keep',
    'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW': 'keep',
    'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA': 'keep',
    'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG': 'keep',
    'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22': 'keep',
    'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV': 'keep',
    'introduction_person_name': 'drop', // 人の名前・家族
    'introduction_person_category': 'keep',
    'introduction_date': 'keep',
    'created_by_name': 'keep',
    'updated_by_name': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
    'customer_contacts_preferred_method_of_contact': 'keep',
    'customer_contacts_preferred_contact_time': 'keep',
    'customer_contacts_holiday_list': 'keep',
    'customer_contacts_commute': 'keep',
    'customer_contacts_homecoming_time': 'keep',
    'customer_contacts_parents_place_info': 'keep',
    'email_subscription_status': 'keep',
    'monthly_repayment_amount': 'keep',
    'self_budget': 'keep',
    'budget_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'desired_purchase_date_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'current_loan_balance': 'keep',
    'current_monthly_repayment_amount': 'keep',
    'house_hunting_motivation': 'keep',
    'discovered_reason_name': 'keep',
    'inquiry_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'desired_property_category2': 'keep',
    'desired_elementary_school1': 'keep',
    'desired_elementary_school2': 'keep',
    'desired_elementary_school3': 'keep',
    'desired_junior_high_school1': 'keep',
    'desired_junior_high_school2': 'keep',
    'desired_junior_high_school3': 'keep',
    'desired_land_area': 'keep',
    'desired_occupancy_area': 'keep',
    'desired_area1_postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'desired_area1_address': 'area', // 住所は都道府県＋市区町村まで
    'desired_area2_postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'desired_area2_address': 'area', // 住所は都道府県＋市区町村まで
    'desired_area3_postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'desired_area3_address': 'area', // 住所は都道府県＋市区町村まで
    'desired_nearby_station1_line_name': 'keep',
    'desired_nearby_station1_name': 'keep',
    'desired_nearby_station1_distance': 'keep',
    'desired_nearby_station2_line_name': 'keep',
    'desired_nearby_station2_name': 'keep',
    'desired_nearby_station2_distance': 'keep',
    'desired_nearby_station3_line_name': 'keep',
    'desired_nearby_station3_name': 'keep',
    'desired_nearby_station3_distance': 'keep',
    'desired_area_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'desired_floor': 'keep',
    'desired_layout_rooms_number': 'keep',
    'desired_layout_rooms_arrangement': 'keep',
    'desired_parking_number': 'keep',
    'desired_age_of_construction_max': 'keep',
    'desired_has_solar_power': 'keep',
    'planned_construction_site': 'keep',
    'contracted_property_id': 'keep',
    'contract_land_application_date': 'keep',
    'contract_building_application_date': 'keep',
    'contract_planned_date': 'keep',
    'contract_land_agreement_date': 'keep',
    'contract_building_agreement_date': 'keep',
    'contract_application_fee_planned_date': 'keep',
    'contract_payment_planned_date': 'keep',
    'contraction_contract_price': 'keep',
    'contraction_estimate_number': 'keep',
    'contraction_funding_plan_number': 'keep',
    'contraction_purchase_order_issued_date': 'keep',
    'additional_contraction_contract_price': 'keep',
    'additional_contraction_estimate_number': 'keep',
    'additional_contraction_funding_plan_number': 'keep',
    'additional_contraction_purchase_order_issued_date': 'keep',
    'handover_contract_price': 'keep',
    'handover_estimate_number': 'keep',
    'handover_funding_plan_number': 'keep',
    'handover_purchase_order_issued_date': 'keep',
    'customer_mortgage_examinations_status': 'keep',
    'customer_mortgage_examinations_application_date': 'keep',
    'customer_mortgage_examinations_proposal_date': 'keep',
    'customer_mortgage_examinations_bank_name': 'keep',
    'customer_mortgage_examinations_desired_loan_amount': 'keep',
    'memo_developer_application_company': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_lawyer': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_fire_insurance': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_site_survey': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_ground_survey': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_other_related_person': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'competitor_lost_contract_date': 'keep',
    'competitors_text': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'competitor_name': 'keep',
    'competitor': 'keep',
    'competitor_lost_contract_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'customer_desired_floor': 'keep',
    'customer_desired_period': 'keep',
    'customer_desired_estate': 'keep',
    'customer_desired_order': 'keep',
    'call_status': 'keep',
    'khg_id': 'keep',
    'desired_pref': 'keep',
    'show_dashboard': 'keep',
    'rank_period': 'keep',
    'step_migration_item_catalog': 'keep',
    'hp_campaign': 'keep',
    'reserved_interview': 'keep',
    'cancel_status': 'keep',
    'property_name': 'keep',
    'property_tour_name': 'keep',
    'property_contract_name': 'keep',
    'lat_lng': 'keep',
    'integration': 'keep',
    'call_log': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'customer_contacts_name_2': 'drop', // 人の名前・家族
    'customer_contacts_name_kana_2': 'drop', // 人の名前・家族
    'planned_construction_site_2': 'keep',
    'planned_construction_site_3': 'keep',
    'sales_promotion_name_2': 'keep',
    'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y': 'keep',
    'memo_marketing': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'next_action_date': 'keep',
    'landing_params': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'delete_dashboard': 'keep',
    'portal_flag': 'keep',
    'portal_site': 'keep',
  },
  'master_data_planner': {
    'no': 'keep',
    'id': 'keep',
    'date': 'keep',
    'customer_contacts_name': 'drop', // 人の名前・家族
    'in_charge_store': 'keep',
    'in_charge_user': 'keep',
    'reaction_date': 'keep',
    'first_interviewed_date': 'keep',
    'full_address': 'area', // 住所は都道府県＋市区町村まで
    'sales_promotion_name': 'keep',
    'status': 'keep',
    'category': 'keep',
    'has_owned_land': 'keep',
    'customer_contacts_name_kana': 'drop', // 人の名前・家族
    'customer_tags': 'keep',
    'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01J95TC6KEES87F0YXH29AJP7K': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JRCT12N9X24PCQ5QZPAYKB93': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JRF9CZSW65A151WR30NA4PB3': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JSE7H4MQES619NBWX6PQDFRH': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JSE7RNV3VK78YC2GYAG0554D': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customer_contacts_phone_number': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'customer_contacts_mobile_phone_number': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'customer_contacts_email': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'customer_contacts_gender': 'keep',
    'customer_contacts_birth_date': 'keep',
    'customer_contacts_employment_type': 'drop', // お客様の勤め先
    'customer_contacts_employer_name': 'drop', // お客様の勤め先
    'customer_contacts_employer_address': 'drop', // お客様の勤め先
    'customer_contacts_years_of_service': 'keep',
    'customer_contacts_annual_income': 'keep',
    'customer_contacts_count': 'keep',
    'elementary_school_id': 'keep',
    'junior_high_school_id': 'keep',
    'postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'extra_address_info': 'drop', // 名前に反してメールアドレス②
    'current_contract_type': 'keep',
    'current_utility_costs': 'keep',
    'current_rent': 'keep',
    'budget': 'keep',
    'land_budget': 'keep',
    'desired_purchase_date': 'keep',
    'repayment_years': 'keep',
    'bonus_repayment_amount': 'keep',
    'current_loan_status': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'brand': 'keep',
    'first_interviewed_user': 'keep',
    'last_action_step_migration_item_name': 'keep',
    'last_action_step_migration_item_date': 'keep',
    'upcoming_date': 'keep',
    'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99': 'keep',
    'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z': 'keep',
    'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7': 'keep',
    'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN': 'keep',
    'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0': 'keep',
    'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR': 'keep',
    'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG': 'keep',
    'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW': 'keep',
    'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA': 'keep',
    'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG': 'keep',
    'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22': 'keep',
    'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV': 'keep',
    'introduction_person_name': 'drop', // 人の名前・家族
    'introduction_person_category': 'keep',
    'introduction_date': 'keep',
    'created_by_name': 'keep',
    'updated_by_name': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
    'customer_contacts_preferred_method_of_contact': 'keep',
    'customer_contacts_preferred_contact_time': 'keep',
    'customer_contacts_holiday_list': 'keep',
    'customer_contacts_commute': 'keep',
    'customer_contacts_homecoming_time': 'keep',
    'customer_contacts_parents_place_info': 'keep',
    'email_subscription_status': 'keep',
    'monthly_repayment_amount': 'keep',
    'self_budget': 'keep',
    'budget_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'desired_purchase_date_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'current_loan_balance': 'keep',
    'current_monthly_repayment_amount': 'keep',
    'house_hunting_motivation': 'keep',
    'discovered_reason_name': 'keep',
    'inquiry_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'desired_property_category2': 'keep',
    'desired_elementary_school1': 'keep',
    'desired_elementary_school2': 'keep',
    'desired_elementary_school3': 'keep',
    'desired_junior_high_school1': 'keep',
    'desired_junior_high_school2': 'keep',
    'desired_junior_high_school3': 'keep',
    'desired_land_area': 'keep',
    'desired_occupancy_area': 'keep',
    'desired_area1_postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'desired_area1_address': 'area', // 住所は都道府県＋市区町村まで
    'desired_area2_postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'desired_area2_address': 'area', // 住所は都道府県＋市区町村まで
    'desired_area3_postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'desired_area3_address': 'area', // 住所は都道府県＋市区町村まで
    'desired_nearby_station1_line_name': 'keep',
    'desired_nearby_station1_name': 'keep',
    'desired_nearby_station1_distance': 'keep',
    'desired_nearby_station2_line_name': 'keep',
    'desired_nearby_station2_name': 'keep',
    'desired_nearby_station2_distance': 'keep',
    'desired_nearby_station3_line_name': 'keep',
    'desired_nearby_station3_name': 'keep',
    'desired_nearby_station3_distance': 'keep',
    'desired_area_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'desired_floor': 'keep',
    'desired_layout_rooms_number': 'keep',
    'desired_layout_rooms_arrangement': 'keep',
    'desired_parking_number': 'keep',
    'desired_age_of_construction_max': 'keep',
    'desired_has_solar_power': 'keep',
    'planned_construction_site': 'keep',
    'contracted_property_id': 'keep',
    'contract_land_application_date': 'keep',
    'contract_building_application_date': 'keep',
    'contract_planned_date': 'keep',
    'contract_land_agreement_date': 'keep',
    'contract_building_agreement_date': 'keep',
    'contract_application_fee_planned_date': 'keep',
    'contract_payment_planned_date': 'keep',
    'contraction_contract_price': 'keep',
    'contraction_estimate_number': 'keep',
    'contraction_funding_plan_number': 'keep',
    'contraction_purchase_order_issued_date': 'keep',
    'additional_contraction_contract_price': 'keep',
    'additional_contraction_estimate_number': 'keep',
    'additional_contraction_funding_plan_number': 'keep',
    'additional_contraction_purchase_order_issued_date': 'keep',
    'handover_contract_price': 'keep',
    'handover_estimate_number': 'keep',
    'handover_funding_plan_number': 'keep',
    'handover_purchase_order_issued_date': 'keep',
    'customer_mortgage_examinations_status': 'keep',
    'customer_mortgage_examinations_application_date': 'keep',
    'customer_mortgage_examinations_proposal_date': 'keep',
    'customer_mortgage_examinations_bank_name': 'keep',
    'customer_mortgage_examinations_desired_loan_amount': 'keep',
    'memo_developer_application_company': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_lawyer': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_fire_insurance': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_site_survey': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_ground_survey': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_other_related_person': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'competitor_lost_contract_date': 'keep',
    'competitors_text': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'competitor_name': 'keep',
    'competitor': 'keep',
    'competitor_lost_contract_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'customer_desired_floor': 'keep',
    'customer_desired_period': 'keep',
    'customer_desired_estate': 'keep',
    'customer_desired_order': 'keep',
    'call_status': 'keep',
    'khg_id': 'keep',
    'desired_pref': 'keep',
    'show_dashboard': 'keep',
    'rank_period': 'keep',
    'step_migration_item_catalog': 'keep',
    'hp_campaign': 'keep',
    'reserved_interview': 'keep',
    'cancel_status': 'keep',
    'property_name': 'keep',
    'property_tour_name': 'keep',
    'lat_lng': 'keep',
    'integration': 'keep',
    'call_log': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'property_contract_name': 'keep',
    'customer_contacts_name_2': 'drop', // 人の名前・家族
    'customer_contacts_name_kana_2': 'drop', // 人の名前・家族
    'planned_construction_site_2': 'keep',
    'planned_construction_site_3': 'keep',
    'sales_promotion_name_2': 'keep',
    'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y': 'keep',
  },
  'master_data_resale': {
    'no': 'keep',
    'id': 'keep',
    'date': 'keep',
    'customer_contacts_name': 'drop', // 人の名前・家族
    'in_charge_store': 'keep',
    'in_charge_user': 'keep',
    'reaction_date': 'keep',
    'first_interviewed_date': 'keep',
    'full_address': 'area', // 住所は都道府県＋市区町村まで
    'sales_promotion_name': 'keep',
    'awareness_media': 'keep',
    'status': 'keep',
    'category': 'keep',
    'has_owned_land': 'keep',
    'customer_contacts_name_kana': 'drop', // 人の名前・家族
    'customer_tags': 'keep',
    'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01J95TC6KEES87F0YXH29AJP7K': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JRCT12N9X24PCQ5QZPAYKB93': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JRF9CZSW65A151WR30NA4PB3': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JSE7H4MQES619NBWX6PQDFRH': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customized_input_01JSE7RNV3VK78YC2GYAG0554D': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customer_contacts_phone_number': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'customer_contacts_mobile_phone_number': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'customer_contacts_email': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'line_id': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'customer_contacts_gender': 'keep',
    'customer_contacts_birth_date': 'keep',
    'current_age': 'keep',
    'current_age_date': 'keep',
    'customer_contacts_employment_type': 'drop', // お客様の勤め先
    'customer_contacts_employer_name': 'drop', // お客様の勤め先
    'customer_contacts_employer_address': 'drop', // お客様の勤め先
    'customer_contacts_years_of_service': 'keep',
    'customer_contacts_annual_income': 'keep',
    'customer_contacts_count': 'keep',
    'elementary_school_id': 'keep',
    'junior_high_school_id': 'keep',
    'postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'extra_address_info': 'drop', // 名前に反してメールアドレス②
    'current_contract_type': 'keep',
    'current_utility_costs': 'keep',
    'current_rent': 'keep',
    'budget': 'keep',
    'land_budget': 'keep',
    'desired_purchase_date': 'keep',
    'repayment_years': 'keep',
    'bonus_repayment_amount': 'keep',
    'current_loan_status': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'brand': 'keep',
    'first_interviewed_user': 'keep',
    'last_action_step_migration_item_name': 'keep',
    'last_action_step_migration_item_date': 'keep',
    'upcoming_date': 'keep',
    'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99': 'keep',
    'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z': 'keep',
    'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7': 'keep',
    'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN': 'keep',
    'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0': 'keep',
    'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR': 'keep',
    'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG': 'keep',
    'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW': 'keep',
    'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA': 'keep',
    'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG': 'keep',
    'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22': 'keep',
    'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV': 'keep',
    'introduction_person_name': 'drop', // 人の名前・家族
    'introduction_person_category': 'keep',
    'introduction_date': 'keep',
    'created_by_name': 'keep',
    'updated_by_name': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
    'customer_contacts_preferred_method_of_contact': 'keep',
    'customer_contacts_preferred_contact_time': 'keep',
    'customer_contacts_holiday_list': 'keep',
    'customer_contacts_commute': 'keep',
    'customer_contacts_homecoming_time': 'keep',
    'customer_contacts_parents_place_info': 'keep',
    'email_subscription_status': 'keep',
    'monthly_repayment_amount': 'keep',
    'self_budget': 'keep',
    'budget_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'desired_purchase_date_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'current_loan_balance': 'keep',
    'current_monthly_repayment_amount': 'keep',
    'house_hunting_motivation': 'keep',
    'discovered_reason_name': 'keep',
    'inquiry_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'desired_property_category2': 'keep',
    'desired_elementary_school1': 'keep',
    'desired_elementary_school2': 'keep',
    'desired_elementary_school3': 'keep',
    'desired_junior_high_school1': 'keep',
    'desired_junior_high_school2': 'keep',
    'desired_junior_high_school3': 'keep',
    'desired_land_area': 'keep',
    'desired_occupancy_area': 'keep',
    'desired_area1_postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'desired_area1_address': 'area', // 住所は都道府県＋市区町村まで
    'desired_area2_postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'desired_area2_address': 'area', // 住所は都道府県＋市区町村まで
    'desired_area3_postal_code': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'desired_area3_address': 'area', // 住所は都道府県＋市区町村まで
    'desired_nearby_station1_line_name': 'keep',
    'desired_nearby_station1_name': 'keep',
    'desired_nearby_station1_distance': 'keep',
    'desired_nearby_station2_line_name': 'keep',
    'desired_nearby_station2_name': 'keep',
    'desired_nearby_station2_distance': 'keep',
    'desired_nearby_station3_line_name': 'keep',
    'desired_nearby_station3_name': 'keep',
    'desired_nearby_station3_distance': 'keep',
    'desired_area_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'desired_floor': 'keep',
    'desired_layout_rooms_number': 'keep',
    'desired_layout_rooms_arrangement': 'keep',
    'desired_parking_number': 'keep',
    'desired_age_of_construction_max': 'keep',
    'desired_has_solar_power': 'keep',
    'planned_construction_site': 'keep',
    'contracted_property_id': 'keep',
    'contract_land_application_date': 'keep',
    'contract_building_application_date': 'keep',
    'contract_planned_date': 'keep',
    'contract_land_agreement_date': 'keep',
    'contract_building_agreement_date': 'keep',
    'contract_application_fee_planned_date': 'keep',
    'contract_payment_planned_date': 'keep',
    'contraction_contract_price': 'keep',
    'contraction_estimate_number': 'keep',
    'contraction_funding_plan_number': 'keep',
    'contraction_purchase_order_issued_date': 'keep',
    'additional_contraction_contract_price': 'keep',
    'additional_contraction_estimate_number': 'keep',
    'additional_contraction_funding_plan_number': 'keep',
    'additional_contraction_purchase_order_issued_date': 'keep',
    'handover_contract_price': 'keep',
    'handover_estimate_number': 'keep',
    'handover_funding_plan_number': 'keep',
    'handover_purchase_order_issued_date': 'keep',
    'customer_mortgage_examinations_status': 'keep',
    'customer_mortgage_examinations_application_date': 'keep',
    'customer_mortgage_examinations_proposal_date': 'keep',
    'customer_mortgage_examinations_bank_name': 'keep',
    'customer_mortgage_examinations_desired_loan_amount': 'keep',
    'memo_developer_application_company': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_lawyer': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_fire_insurance': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_site_survey': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_ground_survey': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'memo_other_related_person': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'competitor_lost_contract_date': 'keep',
    'competitors_text': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'competitor_name': 'keep',
    'competitor': 'keep',
    'competitor_lost_contract_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'customer_desired_floor': 'keep',
    'customer_desired_period': 'keep',
    'customer_desired_estate': 'keep',
    'customer_desired_order': 'keep',
    'call_status': 'keep',
    'khg_id': 'keep',
    'desired_pref': 'keep',
    'show_dashboard': 'keep',
    'rank_period': 'keep',
    'step_migration_item_catalog': 'keep',
    'hp_campaign': 'keep',
    'reserved_interview': 'keep',
    'cancel_status': 'keep',
    'property_name': 'keep',
    'property_tour_name': 'keep',
    'lat_lng': 'keep',
    'integration': 'keep',
    'call_log': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'property_contract_name': 'keep',
    'customer_contacts_name_2': 'drop', // 人の名前・家族
    'customer_contacts_name_kana_2': 'drop', // 人の名前・家族
    'planned_construction_site_2': 'keep',
    'planned_construction_site_3': 'keep',
    'sales_promotion_name_2': 'keep',
    'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y': 'keep',
    'memo_marketing': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'next_action_date': 'keep',
    'delete_dashboard': 'keep',
  },
  'medium_kaeru': {
    'no': 'keep',
    'medium': 'keep',
    'show_graph': 'keep',
  },
  'medium_list': {
    'id': 'keep',
    'medium': 'keep',
    'category': 'keep',
    'sort_key': 'keep',
    'response_medium': 'keep',
    'list_medium': 'keep',
    'ma_medium': 'keep',
    'resale_portal_medium': 'keep',
    'resale_medium': 'keep',
    'sell_portal_medium': 'keep',
    'ma_category': 'keep',
  },
  'medium_resale': {
    'no': 'keep',
    'medium': 'keep',
  },
  'member_kaeru': {
    'no': 'keep',
    'id': 'keep',
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'name': 'drop', // 人の名前・家族
    'name_kana': 'drop', // 人の名前・家族
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'age': 'drop', // 値にメール・電話が多く入っていた（430件／833件）
    'tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mobile': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'source': 'keep',
    'desired_area_1': 'keep',
    'desired_area_2': 'keep',
    'desired_area_3': 'keep',
    'area_notes': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'other_conditions': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'registered_at': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'member_resale': {
    'no': 'keep',
    'id': 'keep',
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'name': 'drop', // 人の名前・家族
    'name_kana': 'drop', // 人の名前・家族
    'address': 'area', // 住所は都道府県＋市区町村まで
    'tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mobile': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'email_send_flag': 'keep',
    'source': 'keep',
    'registered_at': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'menu_item': {
    'id': 'keep',
    'category': 'keep',
    'menu_key': 'keep',
    'heading': 'keep',
    'heading_sort': 'keep',
    'sort': 'keep',
    'label': 'keep',
    'path': 'keep',
    'icon': 'keep',
    'authority': 'keep',
    'sp_show': 'keep',
    'match_paths': 'keep',
    'exact_match': 'keep',
    'admin_mark': 'keep',
    'pending': 'keep',
    'show_flag': 'keep',
    'updated_at': 'keep',
  },
  'meta_ads': {
    'id': 'keep',
    'advertiser_name': 'keep',
    'ad_title': 'drop', // 値にメール・電話が多く入っていた（27件／5000件）
    'image_filename': 'keep',
    'lp_url': 'keep',
    'ad_hash': 'keep',
    'scraped_date': 'keep',
    'created_at': 'keep',
    'bookmark': 'keep',
    'advertiser_area': 'keep',
    'advertiser_period': 'keep',
  },
  'meta_ad_daily': {
    'ad_id': 'keep',
    'day': 'keep',
    'impressions': 'keep',
    'clicks': 'keep',
    'spend': 'keep',
    'imported_at': 'keep',
  },
  'meta_ad_items': {
    'ad_id': 'keep',
    'brand': 'keep',
    'campaign_id': 'keep',
    'campaign_name': 'keep',
    'adset_id': 'keep',
    'adset_name': 'keep',
    'ad_name': 'keep',
    'status': 'keep',
    'thumbnail_url': 'keep',
    'image_url': 'keep',
    'imported_at': 'keep',
  },
  'mhr_db': {
    'id': 'keep',
    'id_mhr': 'keep',
    'sei_mhr': 'keep',
    'mei_mhr': 'keep',
    'sei_kana_mhr': 'drop', // 人の名前・家族
    'mei_kana_mhr': 'drop', // 人の名前・家族
    'zip_mhr': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'pref_mhr': 'keep',
    'address_mhr': 'area', // 住所は都道府県＋市区町村まで
    'phone_mhr': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail_mhr': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'register_mhr': 'keep',
  },
  'mochiie_db': {
    'id': 'keep',
    'id_mochiie': 'keep',
    'sei_mochiie': 'keep',
    'mei_mochiie': 'keep',
    'sei_kana_mochiie': 'drop', // 人の名前・家族
    'mei_kana_mochiie': 'drop', // 人の名前・家族
    'gender_mochiie': 'keep',
    'birth_mochiie': 'keep',
    'age_mochiie': 'keep',
    'address_mochiie': 'area', // 住所は都道府県＋市区町村まで
    'phone_mochiie': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail_mochiie': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'job_mochiie': 'keep',
    'estate_mochiie': 'keep',
    'area_pref_mochiie': 'keep',
    'area_city_mochiie': 'keep',
    'family_mochiie': 'keep',
    'structure_mochiie': 'keep',
    'member_mochiie': 'keep',
    'plan_mochiie': 'keep',
    'large_mochiie': 'keep',
    'budget_mochiie': 'keep',
    'demand_mochiie': 'drop', // 値にメール・電話が多く入っていた（1件／11件）
    'date_mochiie': 'keep',
    'search_mochiie': 'keep',
    'reserve_mochiie': 'keep',
    'note_mochiie': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'shop_mochiie': 'keep',
  },
  'nexus': {
    'id': 'keep',
    'date': 'keep',
    'customer_contacts_name': 'drop', // 人の名前・家族
    'in_charge_store': 'keep',
    'in_charge_user': 'keep',
    'reaction_date': 'keep',
    'first_interviewed_date': 'keep',
    'full_address': 'area', // 住所は都道府県＋市区町村まで
    'sales_promotion_name': 'keep',
    'status': 'keep',
    'category': 'keep',
    'has_owned_land': 'keep',
    'customer_contacts_name_kana': 'drop', // 人の名前・家族
    'customer_tags': 'keep',
    'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM': 'drop', // 自由入力の項目（他決理由のメモなど。DRAFT_MCP）
    'customer_contacts_phone_number': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'customer_contacts_mobile_phone_number': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'customer_contacts_email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'customer_contacts_gender': 'keep',
    'customer_contacts_count': 'keep',
    'brand': 'keep',
  },
  'ownershouse': {
    'no': 'keep',
    'id': 'keep',
    'category': 'keep',
    'pref': 'keep',
    'area': 'keep',
    'lg_code': 'keep',
    'name': 'keep',
    'title': 'keep',
    'brand': 'keep',
    'shop': 'keep',
    'shop_zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'shop_address': 'keep',
    'staff': 'keep',
    'tag': 'keep',
    'feature_1': 'keep',
    'feature_2': 'keep',
    'feature_3': 'keep',
    'feature_4': 'keep',
    'feature_5': 'keep',
    'img_1': 'keep',
    'img_2': 'keep',
    'img_3': 'keep',
    'img_4': 'keep',
    'img_5': 'keep',
    'img_6': 'keep',
    'img_7': 'keep',
    'img_8': 'keep',
    'img_9': 'keep',
    'img_10': 'keep',
    'img_11': 'keep',
    'img_12': 'keep',
    'img_13': 'keep',
    'img_14': 'keep',
    'map_address': 'keep',
    'lat_and_long': 'keep',
    'structure': 'keep',
    'large': 'keep',
    'plan': 'keep',
    'flag': 'keep',
    'updated_at': 'keep',
    'updated_by': 'keep',
  },
  'owners_house_application': {
    'id': 'keep',
    'received_at': 'keep',
    'source': 'keep',
    'mail_message_id': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'name': 'drop', // 人の名前・家族
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'shop': 'keep',
    'staff': 'keep',
    'photo_mode': 'keep',
    'photos': 'keep',
    'title': 'keep',
    'feature1': 'keep',
    'feature2': 'keep',
    'feature3': 'keep',
    'feature4': 'keep',
    'feature5': 'keep',
    'created_at': 'keep',
  },
  'pgcloud': {
    'id': 'keep',
    'タイムスタンプ': 'keep',
    'ブランド': 'keep',
    '店舗': 'keep',
    '姓': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    '名': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'セイ': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'メイ': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    '郵便番号': 'drop', // 連絡先（日本語の列名）
    '都道府県': 'keep',
    '市・区': 'keep',
    '町村・番地': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ビル名・建物名': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ご予約のきっかけ': 'keep',
    'その他質問': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    '希望日': 'keep',
    '希望時間': 'keep',
    '携帯番号': 'drop', // 連絡先（日本語の列名）
    'メールアドレス': 'drop', // 連絡先（日本語の列名）
    '年齢': 'scrub', // 値にメール・電話がまれに入っていた（4件）→ その部分を伏せる
    'キャンペーン名': 'keep',
    'キャンペーンID': 'keep',
  },
  'pgcloud_data': {
    'username': 'drop', // 人の名前・家族
    'shop': 'keep',
    'staff': 'keep',
    'register': 'keep',
    'interview': 'keep',
    'tag': 'keep',
    'address': 'area', // 住所は都道府県＋市区町村まで
    'situation': 'keep',
    'label': 'keep',
    'estate': 'keep',
    'furigana': 'drop', // 人の名前・家族
    'rank': 'keep',
    'landline': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mobile': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'sex': 'keep',
    'birthday': 'keep',
    'employment': 'drop', // お客様の勤め先
    'company': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'companyAddress': 'area', // 住所は都道府県＋市区町村まで
    'companyTerm': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'income': 'keep',
    'family': 'drop', // 人の名前・家族
    'primarySchool': 'keep',
    'juniorHighSchool': 'keep',
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'anotherAddress': 'area', // 住所は都道府県＋市区町村まで
    'house': 'keep',
    'utilityExpenses': 'keep',
    'rent': 'keep',
    'budget': 'keep',
    'estateBudget': 'keep',
    'contractDate': 'keep',
    'repayment': 'keep',
    'bonus': 'keep',
    'debt': 'keep',
    'note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'brand': 'keep',
    'firstInterviewer': 'keep',
    'lastAction': 'keep',
    'lastActionDate': 'keep',
    'recentPlan': 'keep',
    'registerDate': 'keep',
    'telephone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'firstInterview': 'keep',
    'contract': 'keep',
    'cancel': 'keep',
    'transfer': 'keep',
    'introductionName': 'drop', // 人の名前・家族
    'introduction': 'keep',
    'introductionDate': 'keep',
    'registerName': 'drop', // 人の名前・家族
    'updateName': 'drop', // 人の名前・家族
  },
  'pg_estate_info': {
    'id': 'keep',
    'portal': 'keep',
    'property_type': 'keep',
    'property_name': 'keep',
    'price': 'keep',
    'address': 'keep',
    'property_rank': 'keep',
    'land_tsubo': 'keep',
    'land_tsubo_unit_price': 'keep',
    'land_area': 'keep',
    'real_estate_company': 'keep',
    'nearest_station': 'keep',
    'station_walk_minutes': 'keep',
    'info_registered_at': 'keep',
    'info_updated_at': 'keep',
    'data_acquirer': 'keep',
    'csv_id': 'keep',
    'status': 'keep',
    'school_elementary': 'keep',
    'school_junior': 'keep',
    'brand': 'keep',
    'shop_name': 'keep',
    'staff_name': 'keep',
    'seller': 'keep',
    'parking': 'keep',
    'parking_spaces': 'keep',
    'built_year_month': 'keep',
    'city_planning': 'keep',
    'building_conditions': 'keep',
    'transaction_type': 'keep',
    'property_name_public': 'keep',
    'external_import': 'keep',
    'total_floor_area': 'keep',
    'exclusive_area': 'keep',
    'management_number': 'keep',
    'website_publication': 'keep',
    'info_registrant': 'keep',
    'info_updater': 'keep',
  },
  'population': {
    'no': 'keep',
    'pref': 'keep',
    'area': 'keep',
    'gender': 'keep',
    'year': 'keep',
    'amount': 'keep',
    'age_0_4': 'keep',
    'age_5_9': 'keep',
    'age_10_14': 'keep',
    'age_15_19': 'keep',
    'age_20_24': 'keep',
    'age_25_29': 'keep',
    'age_30_34': 'keep',
    'age_35_39': 'keep',
    'age_40_44': 'keep',
    'age_45_49': 'keep',
    'age_50_54': 'keep',
    'age_55_59': 'keep',
    'age_60_64': 'keep',
    'age_65_69': 'keep',
    'age_70_74': 'keep',
    'age_75_79': 'keep',
    'age_80_84': 'keep',
    'age_85_89': 'keep',
    'age_90_94': 'keep',
    'age_95_99': 'keep',
    'age_100_': 'keep',
  },
  'pre_kaeru': {
    'id': 'keep',
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'name': 'drop', // 人の名前・家族
    'name_kana': 'drop', // 人の名前・家族
    'tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'pre_properties': 'keep',
    'questions': 'keep',
    'registered_at': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'property_db': {
    'no': 'keep',
    'property_id': 'keep',
    'management_code': 'keep',
    'store_name': 'keep',
    'property_staff': 'keep',
    'transaction_type': 'keep',
    'property_type': 'keep',
    'address': 'keep',
    'property_name': 'keep',
    'room_number': 'keep',
    'land_area': 'keep',
    'building_area': 'keep',
    'layout': 'keep',
    'building_age': 'keep',
    'price': 'keep',
    'gross_yield': 'keep',
    'transportation': 'keep',
    'agency': 'keep',
    'staff_in_charge': 'keep',
    'tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'report_date': 'keep',
    'next_report_date': 'keep',
    'expected_yield': 'keep',
    'total_units': 'keep',
    'structure': 'keep',
    'zoning': 'keep',
    'zoning_2': 'keep',
    'seller': 'keep',
    'owner': 'keep',
    'price_raw': 'keep',
    'investment_type': 'keep',
    'expiry_date': 'keep',
    'publishing_instruction': 'keep',
    'internal_note': 'keep',
    'registered': 'keep',
    'lat_lng': 'keep',
  },
  'property_list_kaeru': {
    'no': 'keep',
    'property_number': 'keep',
    'management_code': 'keep',
    'in_charge_store': 'keep',
    'property_staff': 'keep',
    'transaction_type': 'keep',
    'property_type': 'keep',
    'address': 'keep',
    'property_name': 'keep',
    'room_number': 'keep',
    'land_area': 'keep',
    'building_area': 'keep',
    'floor_plan': 'keep',
    'building_age': 'keep',
    'price': 'keep',
    'gross_yield': 'keep',
    'transport_1': 'keep',
    'handling_company': 'keep',
    'staff_in_charge': 'keep',
    'phone_number': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'activity_report_date': 'keep',
    'scheduled_activity_report_date': 'keep',
    'assumed_yield': 'keep',
    'total_units': 'keep',
    'building_structure': 'keep',
    'zoning': 'keep',
    'zoning_2': 'keep',
    'seller': 'keep',
    'owner': 'keep',
    'original_item_1': 'keep',
    'price_unitless': 'keep',
    'latitude': 'keep',
    'longitude': 'keep',
  },
  'proposal_images': {
    'no': 'keep',
    'pdf_id': 'keep',
    'page_number': 'keep',
    'file_path': 'keep',
    'created_at': 'keep',
  },
  'raclear_djh': {
    '名前(漢字)': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    '名前(かな)': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ニックネーム': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'メールアドレス': 'drop', // 連絡先（日本語の列名）
    '電話番号': 'drop', // 連絡先（日本語の列名）
    'FAX番号': 'drop', // 連絡先（日本語の列名）
    '携帯電話番号': 'drop', // 連絡先（日本語の列名）
    '郵便番号': 'drop', // 連絡先（日本語の列名）
    '都道府県': 'keep',
    '市・区': 'keep',
    '町村・番地': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ビル名・建物名・番号': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    '生年月日': 'keep',
    'メール配信可否': 'keep',
    '担当ユーザ': 'keep',
    'ランク': 'keep',
    '種別': 'keep',
    '引渡し年月日': 'keep',
    '状態': 'keep',
    '備考': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'タグ': 'keep',
    'お問い合わせ日': 'keep',
    '初回来場予定日': 'keep',
    '初回来場予定時間': 'keep',
    '初回来場場所': 'keep',
    '初回来場日': 'keep',
    'イベント': 'keep',
    '販促媒体': 'keep',
    '販促媒体店舗': 'keep',
    '認知媒体': 'keep',
    'ネック': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ブランド': 'keep',
  },
  'raclear_furukomi': {
    '名前(漢字)': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    '名前(かな)': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ニックネーム': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'メールアドレス': 'drop', // 連絡先（日本語の列名）
    '電話番号': 'drop', // 連絡先（日本語の列名）
    'FAX番号': 'drop', // 連絡先（日本語の列名）
    '携帯電話番号': 'drop', // 連絡先（日本語の列名）
    '郵便番号': 'drop', // 連絡先（日本語の列名）
    '都道府県': 'keep',
    '市・区': 'keep',
    '町村・番地': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ビル名・建物名・番号': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    '生年月日': 'keep',
    'メール配信可否': 'keep',
    '担当ユーザ': 'keep',
    'ランク': 'keep',
    '種別': 'keep',
    '引渡し年月日': 'keep',
    '状態': 'keep',
    '備考': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'タグ': 'keep',
    'お問い合わせ日': 'keep',
    '初回来場予定日': 'keep',
    '初回来場予定時間': 'keep',
    '初回来場場所': 'keep',
    '初回来場日': 'keep',
    'イベント': 'keep',
    '販促媒体': 'keep',
    '販促媒体店舗': 'keep',
    '認知媒体': 'keep',
    'ネック': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ブランド': 'keep',
  },
  'raclear_kh': {
    '名前(漢字)': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    '名前(かな)': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ニックネーム': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'メールアドレス': 'drop', // 連絡先（日本語の列名）
    '電話番号': 'drop', // 連絡先（日本語の列名）
    'FAX番号': 'drop', // 連絡先（日本語の列名）
    '携帯電話番号': 'drop', // 連絡先（日本語の列名）
    '郵便番号': 'drop', // 連絡先（日本語の列名）
    '都道府県': 'keep',
    '市・区': 'keep',
    '町村・番地': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ビル名・建物名・番号': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    '生年月日': 'keep',
    'メール配信可否': 'keep',
    '担当ユーザ': 'keep',
    'ランク': 'keep',
    '種別': 'keep',
    '引渡し年月日': 'keep',
    '状態': 'keep',
    '備考': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'タグ': 'keep',
    'お問い合わせ日': 'keep',
    '初回来場予定日': 'keep',
    '初回来場予定時間': 'keep',
    '初回来場場所': 'keep',
    '初回来場日': 'keep',
    'イベント': 'keep',
    '販促媒体': 'keep',
    '販促媒体店舗': 'keep',
    '認知媒体': 'keep',
    'ネック': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ブランド': 'keep',
  },
  'raclear_nagomi': {
    '名前(漢字)': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    '名前(かな)': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ニックネーム': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'メールアドレス': 'drop', // 連絡先（日本語の列名）
    '電話番号': 'drop', // 連絡先（日本語の列名）
    'FAX番号': 'drop', // 連絡先（日本語の列名）
    '携帯電話番号': 'drop', // 連絡先（日本語の列名）
    '郵便番号': 'drop', // 連絡先（日本語の列名）
    '都道府県': 'keep',
    '市・区': 'keep',
    '町村・番地': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ビル名・建物名・番号': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    '生年月日': 'keep',
    'メール配信可否': 'keep',
    '担当ユーザ': 'keep',
    'ランク': 'keep',
    '種別': 'keep',
    '引渡し年月日': 'keep',
    '状態': 'keep',
    '備考': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'タグ': 'keep',
    'お問い合わせ日': 'keep',
    '初回来場予定日': 'keep',
    '初回来場予定時間': 'keep',
    '初回来場場所': 'keep',
    '初回来場日': 'keep',
    'イベント': 'keep',
    '販促媒体': 'keep',
    '販促媒体店舗': 'keep',
    '認知媒体': 'keep',
    'ネック': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ブランド': 'keep',
  },
  'raclear_nieru': {
    '名前(漢字)': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    '名前(かな)': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ニックネーム': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'メールアドレス': 'drop', // 連絡先（日本語の列名）
    '電話番号': 'drop', // 連絡先（日本語の列名）
    'FAX番号': 'drop', // 連絡先（日本語の列名）
    '携帯電話番号': 'drop', // 連絡先（日本語の列名）
    '郵便番号': 'drop', // 連絡先（日本語の列名）
    '都道府県': 'keep',
    '市・区': 'keep',
    '町村・番地': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ビル名・建物名・番号': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    '生年月日': 'keep',
    'メール配信可否': 'keep',
    '担当ユーザ': 'keep',
    'ランク': 'keep',
    '種別': 'keep',
    '引渡し年月日': 'keep',
    '状態': 'keep',
    '備考': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'タグ': 'keep',
    'お問い合わせ日': 'keep',
    '初回来場予定日': 'keep',
    '初回来場予定時間': 'keep',
    '初回来場場所': 'keep',
    '初回来場日': 'keep',
    'イベント': 'keep',
    '販促媒体': 'keep',
    '販促媒体店舗': 'keep',
    '認知媒体': 'keep',
    'ネック': 'drop', // 人の名前・番地・建物・自由記述（日本語の列名）
    'ブランド': 'keep',
  },
  'realty_call_logs': {
    'id': 'keep',
    'src_id': 'keep',
    'created_at': 'keep',
    'created_by': 'keep',
    'lead_id': 'keep',
    'lead_kind': 'keep',
    'staff': 'keep',
    'customer': 'keep',
    'media': 'keep',
    'address': 'area', // 住所は都道府県＋市区町村まで
    'ms_name': 'keep',
    'room': 'keep',
    'station': 'keep',
    'prop_type': 'keep',
    'area': 'area', // 住所は都道府県＋市区町村まで
    'built': 'keep',
    'owner': 'keep',
    'occupancy': 'keep',
    'loan': 'keep',
    'loan_amount': 'keep',
    'wish_price': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'wish_time': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'temperature': 'keep',
    'reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'asker': 'keep',
    'status': 'keep',
    'outcome': 'keep',
    'next_action': 'keep',
    'appt_at': 'keep',
    'appt_place': 'keep',
    'started_at': 'keep',
    'duration_sec': 'keep',
    'max_step': 'keep',
    'hearing': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'rebuttals': 'keep',
    'events': 'keep',
    'transcript': 'keep',
    'memo': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'app_ver': 'keep',
  },
  'realty_properties': {
    'id': 'keep',
    'match_key': 'keep',
    'category': 'keep',
    'addr': 'area', // 住所は都道府県＋市区町村まで
    'chiban': 'keep',
    'building_name': 'keep',
    'room_no': 'keep',
    'land_area': 'keep',
    'building_area': 'keep',
    'built_year': 'keep',
    'layout': 'keep',
    'created_at': 'keep',
    'created_by': 'keep',
    'updated_at': 'keep',
  },
  'registered_estate': {
    'no': 'keep',
    'name': 'keep',
    'period': 'keep',
    'value': 'keep',
    'url': 'keep',
  },
  'resale_customers': {
    'no': 'keep',
    'id_action': 'keep',
    'staff': 'keep',
    'shop': 'keep',
    'id_related': 'keep',
    'name': 'drop', // 人の名前・家族
    'kana': 'drop', // 人の名前・家族
    'estate_name_1': 'drop', // 人の名前・家族
    'category': 'keep',
    'response': 'keep',
    'medium': 'keep',
    'case': 'keep',
    'id_case': 'keep',
    'status': 'keep',
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'registered': 'keep',
    'reserved': 'keep',
    'contract': 'keep',
    'action': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'budget': 'keep',
    'total': 'keep',
    'property': 'keep',
    'broker': 'keep',
    'renovation': 'keep',
    'profit': 'keep',
    'other': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'rank': 'keep',
    'flag': 'keep',
  },
  'reserved_calendar': {
    'id': 'keep',
    'event_id': 'keep',
    'shop': 'keep',
    'event': 'keep',
    'date': 'keep',
    'count': 'keep',
    'category': 'keep',
  },
  'reserve_kaeru': {
    'no': 'keep',
    'area': 'area', // 住所は都道府県＋市区町村まで
    'date': 'keep',
    'time': 'keep',
    'name': 'drop', // 人の名前・家族
    'nameKana': 'drop', // 人の名前・家族
    'age': 'keep',
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'event': 'keep',
    'source': 'keep',
    'purpose': 'keep',
    'note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'registered': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'reserve_resale': {
    'no': 'keep',
    'event': 'keep',
    'date': 'keep',
    'time': 'keep',
    'name': 'drop', // 人の名前・家族
    'nameKana': 'drop', // 人の名前・家族
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'source': 'keep',
    'note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'registered': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'satbase_property': {
    'property_id': 'keep',
    'property_name': 'keep',
    'usage_type': 'keep',
    'customer_name': 'drop', // お客様名（業務の台帳だがこの列だけ個人情報）
    'contract_staff': 'keep',
    'progress_status': 'keep',
    'sales_status': 'keep',
    'area': 'keep',
    'site_staff': 'keep',
    'design_staff': 'keep',
    'construction_staff': 'keep',
    'foundation_start_date': 'keep',
    'completion_date': 'keep',
    'exterior_completion_date': 'keep',
    'payment_date': 'keep',
    'delivery_date': 'keep',
    'land_cost': 'keep',
    'sales_price': 'keep',
    'contract_recorded_date': 'keep',
    'land_id': 'keep',
    'permit_date': 'keep',
    'property_id_general': 'keep',
    'plan': 'keep',
    'ground_improvement': 'keep',
    'price_changed_date': 'keep',
    'previous_sales_price': 'keep',
    'desired_start_date': 'keep',
    'purchase_settlement_date': 'keep',
    'purchase_contract_date': 'keep',
    'lat_lng': 'keep',
    'property_id_manager': 'keep',
    'spec': 'keep',
    'prefecture': 'keep',
    'sales_period': 'keep',
    'portal_posted_date': 'keep',
    'kaeru_hp_posted_date': 'keep',
    'schedule_created': 'keep',
    'team': 'keep',
  },
  'satbase_property_flag': {
    'property_id': 'keep',
    'ad_posted': 'keep',
    'instagram_posted': 'keep',
    'updated': 'keep',
    'updated_by': 'keep',
  },
  'school_district': {
    'id': 'keep',
    'kind': 'keep',
    'district_key': 'keep',
    'pref_code': 'keep',
    'lg_code': 'keep',
    'city_name': 'keep',
    'school_code': 'keep',
    'school_name': 'keep',
    'founder': 'keep',
    'school_address': 'keep',
    'caution': 'keep',
    'lat_min': 'keep',
    'lat_max': 'keep',
    'lng_min': 'keep',
    'lng_max': 'keep',
    'shape': 'keep',
    'point_count': 'keep',
    'data_year': 'keep',
    'imported_at': 'keep',
  },
  'section_list': {
    'no': 'keep',
    'division': 'keep',
    'name': 'keep',
    'order_flag': 'keep',
    'report_flag': 'keep',
  },
  'shop_list': {
    'id': 'keep',
    'brand': 'keep',
    'shop': 'keep',
    'division': 'keep',
    'section': 'keep',
    'area': 'keep',
    'resister_goal': 'keep',
    'reserve_goal': 'keep',
    'show_flag': 'keep',
    'brand_sort': 'keep',
    'event_modal': 'keep',
    'ma_flag': 'keep',
    'report_flag': 'keep',
    'multi': 'keep',
    'parent_shop': 'keep',
    'lat': 'keep',
    'lng': 'keep',
  },
  'shop_list_accounting': {
    'id': 'keep',
    'brand': 'keep',
    'shop': 'keep',
    'section': 'keep',
    'resister_goal': 'keep',
    'reserve_goal': 'keep',
  },
  'smile_fes': {
    'id': 'keep',
    'timestamp': 'keep',
    'name': 'drop', // 人の名前・家族
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'age': 'keep',
    'reserve': 'keep',
    'house': 'keep',
    'interview': 'keep',
    'area': 'area', // 住所は都道府県＋市区町村まで
    'question': 'keep',
    'medium': 'keep',
    'check_in': 'keep',
    'check_out': 'keep',
  },
  'spreadSheet': {
    'no': 'keep',
    'name': 'keep',
    'url': 'keep',
    'description': 'keep',
    'category': 'keep',
    'tag': 'keep',
    'display': 'keep',
  },
  'staff': {
    'id': 'keep',
    'name': 'keep',
    'brand': 'keep',
    'shop': 'keep',
    'mail': 'drop', // 社員のメール（分析に要らない）
    'password': 'drop', // 秘密の値・大きな記録
    'api_token': 'drop', // 秘密の値・大きな記録
    'timestamp': 'keep',
    'url': 'drop', // 社員の画面の URL
    'heartbeat': 'drop', // 秘密の値・大きな記録
    'log': 'drop', // 秘密の値・大きな記録
    'flag': 'keep',
    'check_daily_action': 'keep',
    'last_login_at': 'keep',
    'last_logout_at': 'keep',
    'bookmarks': 'keep',
  },
  'staffcontract': {
    'id': 'keep',
    'year': 'keep',
    'section': 'keep',
    'shop': 'keep',
    'staff': 'keep',
  },
  'staff_count': {
    'id': 'keep',
    'date': 'keep',
    'shop': 'keep',
    'count': 'keep',
  },
  'staff_list': {
    'id': 'keep',
    'name': 'keep',
    'pg_id': 'keep',
    'shop': 'keep',
    'section': 'keep',
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'robo_id': 'keep',
    'status': 'keep',
    'category': 'keep',
    'rank': 'keep',
    'multi': 'keep',
    'khg_id': 'keep',
    'sort': 'keep',
    'report': 'keep',
    'estate': 'keep',
    'memo': 'keep',
    'period': 'keep',
    'position': 'keep',
    'inside': 'keep',
    'managed_shops': 'keep',
  },
  'sumai_step_db': {
    'no': 'keep',
    'id': 'keep',
    'date': 'keep',
    'status': 'keep',
    'shop': 'keep',
    'estate': 'keep',
    'category': 'keep',
    'estate_pref': 'keep',
    'estate_city': 'keep',
    'estate_town': 'keep',
    'estate_street': 'area', // 住所は都道府県＋市区町村まで
    'estate_building': 'keep',
    'estate_room': 'keep',
    'estate_situation': 'keep',
    'large_1': 'keep',
    'large_2': 'keep',
    'large_3': 'keep',
    'large_4': 'keep',
    'land_large_1': 'keep',
    'land_large_2': 'keep',
    'land_large_3': 'keep',
    'plan': 'keep',
    'situation': 'keep',
    'relationship': 'drop', // 人の名前・家族
    'rent': 'keep',
    'floor': 'keep',
    'room': 'keep',
    'reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'reason_other': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'method': 'keep',
    'period': 'keep',
    'opinion': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'sei': 'keep',
    'mei': 'keep',
    'sei_kana': 'drop', // 人の名前・家族
    'mei_kana': 'drop', // 人の名前・家族
    'age': 'keep',
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address_1': 'area', // 住所は都道府県＋市区町村まで
    'address_2': 'area', // 住所は都道府県＋市区町村まで
    'address_3': 'area', // 住所は都道府県＋市区町村まで
    'phone_call': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'visit': 'keep',
    'medium': 'keep',
    'report': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'suumo_action_kaeru': {
    'no': 'keep',
    'action_id': 'keep',
    'action_kind': 'keep',
    'received_at': 'keep',
    'reaction_type': 'keep',
    'name': 'drop', // 人の名前・家族
    'name_kana': 'drop', // 人の名前・家族
    'address': 'area', // 住所は都道府県＋市区町村まで
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'fax': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'staff': 'keep',
    'reserve_status': 'keep',
    'guide_at': 'keep',
    'other_wish': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'meeting_place': 'keep',
    'message': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'canceled_at': 'keep',
    'cancel_route': 'keep',
    'cancel_reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'property_type': 'keep',
    'property_code': 'keep',
    'project_code': 'keep',
    'property_name': 'keep',
    'property_price': 'keep',
    'property_address': 'area', // 住所は都道府県＋市区町村まで
    'listing_plan': 'keep',
    'company_property_code': 'keep',
    'transaction_type': 'keep',
    'origin_company': 'keep',
    'company_staff': 'keep',
    'traffic': 'keep',
    'layout': 'keep',
    'exclusive_area': 'keep',
    'building_area': 'keep',
    'land_area': 'keep',
    'customer_id': 'keep',
    'customer_match': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'suumo_db': {
    'id': 'keep',
    'date_suumo': 'keep',
    'id_suumo': 'keep',
    'sei_suumo': 'keep',
    'mei_suumo': 'keep',
    'sei_kana_suumo': 'drop', // 人の名前・家族
    'mei_kana_suumo': 'drop', // 人の名前・家族
    'age_suumo': 'keep',
    'zip_suumo': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address1_suumo': 'area', // 住所は都道府県＋市区町村まで
    'address2_suumo': 'area', // 住所は都道府県＋市区町村まで
    'address3_suumo': 'area', // 住所は都道府県＋市区町村まで
    'mail_suumo': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'phone_suumo': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'period_suumo': 'keep',
    'budget_suumo': 'keep',
    'shop_suumo': 'keep',
    'place_suumo': 'keep',
    'duplicate_suumo': 'keep',
    'result': 'keep',
  },
  'suumo_db_kaeru': {
    'no': 'keep',
    'customer_id': 'keep',
    'registered_at': 'keep',
    'name': 'drop', // 人の名前・家族
    'name_kana': 'drop', // 人の名前・家族
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'fax': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'staff': 'keep',
    'follow_status': 'keep',
    'first_reaction_date': 'keep',
    'first_reaction_method': 'keep',
    'first_reaction_media': 'keep',
    'memo': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'first_reaction_reserve_id': 'keep',
    'first_reaction_id': 'keep',
    'first_reaction_received_at': 'keep',
    'first_reaction_type': 'keep',
    'first_reaction_property_type': 'keep',
    'first_reaction_property_code': 'keep',
    'first_reaction_property_name': 'keep',
    'first_reaction_property_price': 'keep',
    'first_reaction_property_address': 'area', // 住所は都道府県＋市区町村まで
    'latest_reaction_reserve_id': 'keep',
    'latest_reaction_id': 'keep',
    'latest_reaction_received_at': 'keep',
    'latest_reaction_type': 'keep',
    'latest_reaction_property_type': 'keep',
    'latest_reaction_property_code': 'keep',
    'latest_reaction_property_name': 'keep',
    'latest_reaction_property_price': 'keep',
    'latest_reaction_property_address': 'area', // 住所は都道府県＋市区町村まで
    'first_visit_datetime': 'keep',
    'first_visit_input_method': 'keep',
    'first_visit_schedule_type': 'keep',
    'first_visit_property_type': 'keep',
    'first_visit_property_code': 'keep',
    'first_visit_property_name': 'keep',
    'first_visit_property_price': 'keep',
    'first_visit_property_address': 'area', // 住所は都道府県＋市区町村まで
    'latest_visit_datetime': 'keep',
    'latest_visit_input_method': 'keep',
    'latest_visit_schedule_type': 'keep',
    'latest_visit_property_type': 'keep',
    'latest_visit_property_code': 'keep',
    'latest_visit_property_name': 'keep',
    'latest_visit_property_price': 'keep',
    'latest_visit_property_address': 'area', // 住所は都道府県＋市区町村まで
    'contract_date': 'keep',
    'contract_price': 'keep',
    'contract_fee_status': 'keep',
    'contract_fee_amount': 'keep',
    'contract_additional_status': 'keep',
    'contract_additional_amount': 'keep',
    'contract_property_type': 'keep',
    'contract_property_code': 'keep',
    'contract_property_name': 'keep',
    'contract_property_price': 'keep',
    'contract_property_address': 'area', // 住所は都道府県＋市区町村まで
    'contract_status': 'keep',
    'reaction_count': 'keep',
    'visit_count': 'keep',
    'contract_flag': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'suumo_db_resale': {
    'id': 'keep',
    'received_at': 'keep',
    'sequence_no': 'keep',
    'source_campaign': 'keep',
    'recipient_type': 'keep',
    'recipient_code': 'keep',
    'spare_1': 'keep',
    'spare_2': 'keep',
    'spare_3': 'keep',
    'spare_4': 'keep',
    'spare_5': 'keep',
    'last_name_kanji': 'drop', // 人の名前・家族
    'first_name_kanji': 'drop', // 人の名前・家族
    'last_name_kana': 'drop', // 人の名前・家族
    'first_name_kana': 'drop', // 人の名前・家族
    'zip_code_1': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'zip_code_2': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address_1': 'area', // 住所は都道府県＋市区町村まで
    'address_2': 'area', // 住所は都道府県＋市区町村まで
    'address_3': 'area', // 住所は都道府県＋市区町村まで
    'email': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'phone_1': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'phone_2': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'phone_3': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'fax_1': 'keep',
    'fax_2': 'keep',
    'fax_3': 'keep',
    'current_residence': 'keep',
    'planned_occupants': 'keep',
    'eldest_child_lifestage': 'keep',
    'parking_available': 'keep',
    'annual_income': 'keep',
    'birth_date': 'keep',
    'age': 'keep',
    'desired_move_in': 'keep',
    'preferred_area_1': 'area', // 住所は都道府県＋市区町村まで
    'preferred_area_2': 'area', // 住所は都道府県＋市区町村まで
    'preferred_area_3': 'area', // 住所は都道府県＋市区町村まで
    'budget_rent': 'keep',
    'preferred_layout_1': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'preferred_layout_2': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'preferred_layout_3': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'preferred_layout_4': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'preferred_layout_5': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'preferred_layout_6': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'preferred_living_area': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'other_property_type_1': 'keep',
    'other_property_type_2': 'keep',
    'other_property_type_3': 'keep',
    'other_property_type_4': 'keep',
    'inquiry_unit': 'keep',
    'other': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'preferred_contact_method': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'preferred_contact_time': 'keep',
    'inquiry_content_1': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'inquiry_content_2': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'inquiry_content_3': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'inquiry_content_4': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'inquiry_content_5': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'inquiry_comment': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'inquiry_other': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'reserve_1': 'keep',
    'reserve_2': 'keep',
    'reserve_3': 'keep',
    'reserve_4': 'keep',
    'reserve_5': 'keep',
    'customer_notes': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'sale_assessment_info': 'keep',
    'commercial_info': 'keep',
    'company_name': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'branch_name': 'keep',
    'company_location': 'area', // 住所は都道府県＋市区町村まで
    'company_tel': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'media_name': 'keep',
    'media_type': 'keep',
    'issue': 'keep',
    'page': 'keep',
    'property_type': 'keep',
    'status': 'keep',
    'property_code': 'keep',
    'property_name_1': 'keep',
    'property_name_2': 'keep',
    'company_property_code': 'keep',
    'contact_person': 'keep',
    'inquiry_unit_detail': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'line_name': 'keep',
    'nearest_station': 'keep',
    'bus_or_walk': 'keep',
    'property_location': 'keep',
    'price_or_rent': 'keep',
    'layout': 'keep',
    'area_building_area': 'keep',
    'land_area': 'keep',
    'free_1': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'free_2': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'created_at': 'keep',
    'remarks': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
  },
  'suumo_property': {
    'id': 'keep',
    'rank': 'keep',
    'area': 'keep',
    'company': 'keep',
    'name': 'keep',
    'price': 'keep',
    'plan': 'keep',
    'url': 'keep',
    'registered_at': 'keep',
  },
  'suumo_resale_summary': {
    'id': 'keep',
    'basic_info': 'keep',
    'location_and_price': 'keep',
    'registered_images': 'keep',
    'contract_status': 'keep',
    'suumo_net_status': 'keep',
    'suumo_net_options': 'keep',
    'hp_service': 'keep',
    'suumo_magazine_past': 'keep',
    'suumo_magazine_current': 'keep',
    'timestamps_info': 'keep',
    'summary': 'keep',
    'catch_and_layout': 'drop', // 値にメール・電話が多く入っていた（191件／699件）
    'trade_company_info': 'drop', // 値にメール・電話が多く入っていた（351件／705件）
    'internal_info': 'keep',
    'company_code': 'keep',
    'property_type_detail': 'keep',
    'station_detail': 'keep',
    'address': 'keep',
    'min_price': 'keep',
    'max_price': 'keep',
    'original_company': 'keep',
    'original_staff': 'keep',
    'bulk_upload_code': 'keep',
    'management_no': 'keep',
    'staff_in_charge': 'keep',
    'property_category': 'keep',
    'publication_plan': 'keep',
    'pv_total': 'keep',
    'pv_recent_week': 'keep',
    'total_images': 'keep',
    'highlight_detail': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'table_definition': {
    'table_name': 'keep',
    'title': 'keep',
    'business': 'keep',
    'description': 'keep',
    'source': 'keep',
    'updated_version': 'keep',
    'updated_at': 'keep',
  },
  'townlife_db': {
    'id': 'keep',
    'id_townlife': 'keep',
    'name_townlife': 'drop', // 人の名前・家族
    'kana_townlife': 'drop', // 人の名前・家族
    'age_townlife': 'keep',
    'zip_townlife': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'pref_townlife': 'keep',
    'city_townlife': 'keep',
    'address_townlife': 'area', // 住所は都道府県＋市区町村まで
    'mail_townlife': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'phone_townlife': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'place_townlife': 'keep',
    'place_detail_townlife': 'area', // 住所は都道府県＋市区町村まで
    'floor_townlife': 'keep',
    'adult_townlife': 'keep',
    'child_townlife': 'keep',
    'ldk_townlife': 'keep',
    'budget_townlife': 'keep',
    'large_townlife': 'keep',
    'budget_estate_townlife': 'keep',
    'demand_estate_townlife': 'keep',
    'image_townlife': 'keep',
    'demand_house_townlife': 'keep',
    'note_townlife': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'response_date_townlife': 'keep',
    'shop_townlife': 'keep',
    'status_townlife': 'keep',
    'duplicate': 'keep',
  },
  'townlife_db_khf': {
    'no': 'keep',
    'id': 'keep',
    'name': 'drop', // 人の名前・家族
    'kana': 'drop', // 人の名前・家族
    'zip': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'address': 'area', // 住所は都道府県＋市区町村まで
    'mail': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'phone': 'drop', // 連絡先（メール・電話・LINE・郵便番号）
    'category': 'keep',
    'area': 'area', // 住所は都道府県＋市区町村まで
    'plan': 'keep',
    'estate': 'keep',
    'price': 'keep',
    'demand': 'keep',
    'note': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'date': 'keep',
    'shop': 'keep',
    'situation': 'keep',
    'brand': 'keep',
  },
  'tracking_conversions': {
    'id': 'keep',
    'site_id': 'keep',
    'visitor_id': 'keep',
    'form': 'keep',
    'email_hash': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'tel_hash': 'pseudo', // 同じ人を数える代理キー（元の値は写さない）
    'landing_params': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'page_url': 'urlpath', // サイトの中の場所（? 以降は捨てる）
    'created_at': 'keep',
    'matched_inquiry_id': 'keep',
    'matched_at': 'keep',
  },
  'tracking_keep_visitors': {
    'visitor_id': 'keep',
    'reason': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'created_at': 'keep',
  },
  'tracking_pageviews': {
    'id': 'keep',
    'site_id': 'keep',
    'visitor_id': 'keep',
    'visit_id': 'keep',
    'url': 'urlpath', // サイトの中の場所（? 以降は捨てる）
    'title': 'keep',
    'prev_url': 'urlpath', // サイトの中の場所（? 以降は捨てる）
    'created_at': 'keep',
  },
  'tracking_sites': {
    'id': 'keep',
    'site_key': 'keep',
    'name': 'keep',
    'brand': 'keep',
    'allowed_origins': 'keep',
    'is_active': 'keep',
    'memo': 'keep',
    'cv_pages': 'keep',
    'updated_by': 'keep',
    'created_at': 'keep',
    'updated_at': 'keep',
  },
  'tracking_touches': {
    'id': 'keep',
    'site_id': 'keep',
    'visitor_id': 'keep',
    'source': 'keep',
    'gclid': 'keep',
    'gbraid': 'keep',
    'wbraid': 'keep',
    'fbclid': 'keep',
    'yclid': 'keep',
    'gad_source': 'keep',
    'gad_campaignid': 'keep',
    'utm_source': 'keep',
    'utm_medium': 'keep',
    'utm_campaign': 'keep',
    'utm_term': 'keep',
    'utm_content': 'keep',
    'flyer': 'keep',
    'landing_url': 'urlpath', // サイトの中の場所（? 以降は捨てる）
    'referrer': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'user_agent': 'drop', // 自由記述・勤め先・URL（個人の値が入ることがある）
    'ip_hash': 'drop', // IP のハッシュ（IP は候補が少なく総当たりで戻せる。DRAFT_MCP）
    'created_at': 'keep',
    'geo_country': 'keep',
    'geo_pref': 'keep',
  },
  'trade_area': {
    'id': 'keep',
    'division': 'keep',
    'division_name': 'keep',
    'section': 'keep',
    'brand': 'keep',
    'shop': 'keep',
    'area': 'keep',
    'sort_no': 'keep',
    'updated_at': 'keep',
  },
  'update_log': {
    'no': 'keep',
    'version': 'keep',
    'date': 'keep',
    'note': 'keep',
  },
};
