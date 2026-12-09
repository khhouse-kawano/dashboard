# 分析DB に写す列（マスクの定義）

⚠️ 生成物（`backend-express/src/cli/analyticsPolicy.ts`）。ルールは `backend-express/src/features/analytics/maskRules.ts`。v2.2.370〜。

- 写すテーブル 161・写さないテーブル 46
- 列：そのまま 3418・写さない 730・代理キー 19・市区町村まで 107・URLの?以降を捨てる 4・メール電話を伏せる 6
- ⚠️ お客様の情報が入るテーブルの「そのまま」の文字の列も、作り直しのときにメール・電話を伏せる（ID・キー・URL は除く）

## 写さないテーブル
| テーブル | 理由 |
|---|---|
| ai_analysis_job | Claude の分析の本文 |
| ai_usage_log | AI の利用ログ |
| analysis_api_key | 分析APIのキー |
| analysis_query_log | 分析APIの監査ログ（誰が何を引いたか） |
| analysis_report | Claude の分析レポート（本文に集計値・名前が入る） |
| analysis_report_view_log | レポートの閲覧記録（社員の行動） |
| api_credential | 外部APIの資格情報（暗号文） |
| app_state | アプリの設定 |
| app_state_bk_import | 退避・旧版のテーブル |
| black_list | ブラックリスト（個人の名簿） |
| brokerage_listings_bk_20261105_contact | 退避・旧版のテーブル |
| brokerage_listings_bk_20261105_contact_fill | 退避・旧版のテーブル |
| brokerage_listings_bk_20261105_staff | 退避・旧版のテーブル |
| brokerage_listings_bk_import | 退避・旧版のテーブル |
| building_backup_20260827 | 退避・旧版のテーブル |
| competitor_pdf_old_20260921 | 退避・旧版のテーブル |
| contract_customer_backup_20260827 | 退避・旧版のテーブル |
| estate_import_log | 土地情報の取り込みの記録 |
| form_table_bk_20261105_attention | 退避・旧版のテーブル |
| guide_history | 業務ガイドの変更履歴 |
| households_backup_20260827 | 退避・旧版のテーブル |
| households_c_backup_20260827 | 退避・旧版のテーブル |
| inquiry_customer_bk_349 | 退避・旧版のテーブル |
| inquiry_dup_exclude | 重複判定から外す値（社員のメール・電話そのもの） |
| k-snap_customer | 公開ギャラリーのお客様（パスワード） |
| kaeru_building_backup_20260827 | 退避・旧版のテーブル |
| kpi_analysis_history | Claude の KPI 分析の保存結果 |
| land_audit | 土地仕入の更新履歴（変更前後の値） |
| login_log | ログインの記録（社員の行動） |
| maillist | メールの名簿 |
| master_data_bk_349 | 退避・旧版のテーブル |
| master_data_kaeru_media_bk_20261201 | 退避・旧版のテーブル |
| master_data_kana_backup_20260925 | 退避・旧版のテーブル |
| master_data_log | 顧客の変更履歴（変更前後の値＝個人情報をそのまま持つ） |
| master_data_media_bk_20261201 | 退避・旧版のテーブル |
| population_backup_20260827 | 退避・旧版のテーブル |
| realty_practice_logs | ロープレ練習の記録 |
| satbase_property_old | 退避・旧版のテーブル |
| security_log | セキュリティログ（IP・端末） |
| shared_report | 共有したレポート（共有キー） |
| staff_access_log | 画面のアクセス記録（社員の行動） |
| staff_shop_bk_227 | 退避・旧版のテーブル |
| sync_run_log | sync の実行結果 |
| user_state | ユーザーごとの画面の状態 |
| zz334_ic | 退避・旧版のテーブル |
| zz334_md | 退避・旧版のテーブル |

## 写すテーブルで、そのまま写さない列
| テーブル | 列 | 扱い | 理由 | 列の説明（DB のコメント） |
|---|---|---|---|---|
| after_interview | name | 写さない | 人の名前・家族 |  |
| after_interview | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| after_interview | nextConsultationRequests | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| allGrit_db | mail_allGrit | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 連絡先メールアドレス |
| allGrit_db | phone_allGrit | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 電話番号 |
| allGrit_db | zip_allGrit | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 郵便番号 |
| allGrit_db | address1_allGrit | 市区町村まで | 住所は都道府県＋市区町村まで | 住所。店舗判定の最後 |
| allGrit_db | kana_allGrit | 写さない | 人の名前・家族 | フリガナ |
| allGrit_db | company_allGrit | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 会社名 |
| allGrit_db | line_name_allGrit | 写さない | 人の名前・家族 | LINE表示名 |
| allGrit_db | other_allGrit | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | その他の条件（自由記入） |
| allGrit_db | referrer_allGrit | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 参照元URL |
| allGrit_db | landing_url_allGrit | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 登録ページURL |
| allGrit_db | survey_reason_other_allGrit | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 事前アンケート：検討の理由（その他の記入） |
| allGrit_db | survey_plan_other_allGrit | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 事前アンケート：今後の行動予定（その他の記入） |
| allGrit_db | survey_housing_other_allGrit | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 事前アンケート：新しい住まいの希望（その他の記入） |
| allGrit_db | survey_referrer_allGrit | 写さない | 人の名前・家族 | 事前アンケート：紹介者の氏名 |
| allGrit_kaeru | line_uid | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| allGrit_kaeru | company_name | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| allGrit_kaeru | line_display_name | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| allGrit_kaeru | last_name | 写さない | 人の名前・家族 |  |
| allGrit_kaeru | first_name | 写さない | 人の名前・家族 |  |
| allGrit_kaeru | name_kana | 写さない | 人の名前・家族 |  |
| allGrit_kaeru | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| allGrit_kaeru | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| allGrit_kaeru | zip_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| allGrit_kaeru | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| allGrit_kaeru | other_conditions | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| allGrit_kaeru | desired_area_detail | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| allGrit_kaeru | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| ambassador_list | name | 写さない | 人の名前・家族 | 氏名 |
| ambassador_list | kana | 写さない | 人の名前・家族 | ふりがな |
| ambassador_list | address | 市区町村まで | 住所は都道府県＋市区町村まで | 住所 |
| ambassador_list | mobile | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 電話番号 |
| ambassador_list | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） | メールアドレス |
| ambassador_list | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 備考。[{date, note}] のJSON配列 |
| athome_db_kaeru | property_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| athome_db_kaeru | name | 写さない | 人の名前・家族 |  |
| athome_db_kaeru | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| athome_db_kaeru | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| athome_db_kaeru | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| athome_db_kaeru | tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| athome_db_kaeru | other_contact_method | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| athome_db_kaeru | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| athome_db_resale | property_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| athome_db_resale | name | 写さない | 人の名前・家族 |  |
| athome_db_resale | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| athome_db_resale | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| athome_db_resale | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| athome_db_resale | tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| athome_db_resale | other_contact_method | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| athome_db_resale | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| before_interview | name | 写さない | 人の名前・家族 |  |
| before_interview | area | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| before_interview | kana | 写さない | 人の名前・家族 |  |
| before_interview | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| before_interview | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| before_interview | mobile | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| before_interview | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| before_interview | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| before_interview | family_member_1 | 写さない | 人の名前・家族 |  |
| before_interview | family_member_2 | 写さない | 人の名前・家族 |  |
| before_interview | family_member_3 | 写さない | 人の名前・家族 |  |
| before_interview | family_member_4 | 写さない | 人の名前・家族 |  |
| before_interview | employment | 写さない | お客様の勤め先 |  |
| before_survey | name | 写さない | 人の名前・家族 | お名前(漢字) |
| before_survey | reasonOther | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | （ご検討の理由で「その他」を選択された方）内容をご記入ください。 |
| before_survey | futureOther | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | （今後の行動予定で「その他」を選択された方）内容をご記入ください。 |
| before_survey | desiredSize | メール・電話を伏せる | 値にメール・電話がまれに入っていた（5件）→ その部分を伏せる | お家の広さはどのくらいをご希望か教えてください。 |
| before_survey | desiredLayout | メール・電話を伏せる | 値にメール・電話がまれに入っていた（5件）→ その部分を伏せる | ご希望の間取りを教えてください。 |
| before_survey | thingsToDoOther | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | （ご来場日のご希望で「その他」を選択された方）内容をご記入ください。 |
| before_survey | housingTypeOther | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | （お住まいのご希望で「その他」を選択された方）内容をご記入ください。 |
| before_survey | referrerName | 写さない | 人の名前・家族 | ご紹介者さま(公式アンバサダー含む)がいる場合はご紹介者さまの氏名をご記入ください。 |
| before_survey | emailAddress | 写さない | 連絡先（メール・電話・LINE・郵便番号） | メールアドレス |
| brokerage_listings | note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 備考 |
| brokerage_listings | addr1 | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| brokerage_listings | addr2 | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| brokerage_listings | addr | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| brokerage_listings | name | 写さない | 人の名前・家族 |  |
| brokerage_listings | contact | 写さない | 値にメール・電話が多く入っていた（1426件／1442件） |  |
| brokerage_listings | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 電話番号 |
| brokerage_listings | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） | メールアドレス |
| brokerage_listings | keyInfo | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 鍵情報 |
| brokerage_listings | coBroker | 写さない | 値にメール・電話が多く入っていた（7件／18件） | 協力会社情報 JSON(deals/ledger) |
| brokerage_listings | reformNote | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | リフォームの内容・備考 |
| brokerage_listings | lostNote | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 商談の失注の詳細（v2.2.244） |
| brokerage_listings | nextNote | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 次回アクションのメモ（自由テキスト） |
| brokerage_listings | callDates | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 架電/LINE/メールの履歴 JSON [{date,type,staff}] |
| brokerage_listings | reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 売却理由(leads) |
| brokerage_listings | body | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 通知本文(notices) |
| brokerage_listings | raw_data | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | Supabase records.data の原本 JSON（無損失保持） |
| call_sheet | name | 写さない | 人の名前・家族 |  |
| call_sheet | call_log | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| catalog_kaeru | note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | お問い合わせ内容 |
| catalog_kaeru | name | 写さない | 人の名前・家族 | お名前 |
| catalog_kaeru | nameKana | 写さない | 人の名前・家族 | フリガナ |
| catalog_kaeru | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） | メールアドレス |
| catalog_kaeru | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 郵便番号 |
| catalog_kaeru | address | 市区町村まで | 住所は都道府県＋市区町村まで | ご住所 |
| catalog_kaeru | tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 電話番号 |
| catalog_kaeru | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 詳細メモ（全データ結合） |
| catalog_resale | name | 写さない | 人の名前・家族 | お名前 |
| catalog_resale | nameKana | 写さない | 人の名前・家族 | フリガナ |
| catalog_resale | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） | メールアドレス |
| catalog_resale | tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） | ご連絡先お電話番号 |
| catalog_resale | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 郵便番号 |
| catalog_resale | address | 市区町村まで | 住所は都道府県＋市区町村まで | ご住所 |
| catalog_resale | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 詳細メモ（全データ結合） |
| contract | customerName | 写さない | 人の名前・家族 |  |
| contract_customer | name | 写さない | 邸名（契約者名） | 邸名（契約者名） |
| contract_customer | address | 市区町村まで | 住所は都道府県＋市区町村まで | 建築地 |
| customers | name | 写さない | 人の名前・家族 |  |
| customers | rank_history | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| customers | survey | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| customers | note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| customers | before_survey | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| customers | phone_number | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| customers | full_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| customers | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| customers_estate | area | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| estate_info | note1 | メール・電話を伏せる | 値にメール・電話がまれに入っていた（1件）→ その部分を伏せる |  |
| estate_info | listing_company_tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| estate_info | permission_fax_id | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| event_db | name | 写さない | 人の名前・家族 | お名前 |
| event_db | kana | 写さない | 人の名前・家族 | ふりがな |
| event_db | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 郵便番号 |
| event_db | address | 市区町村まで | 住所は都道府県＋市区町村まで | 住所（都道府県・市区・町村） |
| event_db | street | 市区町村まで | 住所は都道府県＋市区町村まで | 住所（番地・建物名） |
| event_db | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 携帯電話 |
| event_db | area | 市区町村まで | 住所は都道府県＋市区町村まで | 建築希望エリア |
| event_db | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | ※備考欄 |
| event_db | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） | メールアドレス |
| event_form | mail_to | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| event_form | mail_cc | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| family_info | name | 写さない | 人の名前・家族 |  |
| family_info | family_info | 写さない | 人の名前・家族 |  |
| form_cv | url | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| form_database | mail_to | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| form_database | mail_cc | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| form_database | name | 写さない | 人の名前・家族 |  |
| form_database | kana | 写さない | 人の名前・家族 |  |
| form_database | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| form_database | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| form_database | line_id | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| form_database | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| form_list | campaign_to | 写さない | 値にメール・電話が多く入っていた（369件／369件） |  |
| form_list | campaign_cc | 写さない | 値にメール・電話が多く入っていた（368件／368件） |  |
| form_show | url | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| form_table | mail_to | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| form_table | mail_cc | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| form_table | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| form_table | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| form_table | line_id | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| funding_plan | k_name | 写さない | 人の名前・家族 | お客様名（様邸） |
| funding_plan | k_kana | 写さない | 人の名前・家族 | ふりがな |
| funding_plan | k_addr | 市区町村まで | 住所は都道府県＋市区町村まで | ご住所（現住所） |
| funding_plan | k_tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） | お電話番号 |
| funding_plan | k_mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） | メールアドレス |
| funding_plan | k_h_name | 写さない | 人の名前・家族 | ご主人様 お名前 |
| funding_plan | k_h_work | 写さない | お客様の勤め先 | ご主人様 お勤め先 |
| funding_plan | k_w_name | 写さない | 人の名前・家族 | 奥様 お名前 |
| funding_plan | k_w_work | 写さない | お客様の勤め先 | 奥様 お勤め先 |
| funding_plan | k_landwish | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 土地選びでここだけは外せないという部分（例：お子さんの学校区・ご実家が近く・通勤時間…） |
| funding_plan | k_memo | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 次回アポイント・商談メモ |
| funding_plan | s_bikou | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | ⑧ 備考 |
| funding_plan | f_other | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | その他のご支出 |
| funding_plan | x_tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| funding_plan | ln_feedUrl | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 金利データ配信URL（任意） |
| funding_plan | bk_memo | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | ご提案する金融機関と理由 |
| funding_plan | kids | 写さない | 人の名前・家族 | お子様（name/age/plan の配列）。⑧FPの教育費計算に使う |
| funding_plan | s1 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 諸費用の内訳① 土地関連（i:項目 a:金額 t:税 p:支払先 m:根拠 n:備考） |
| funding_plan | s2 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 諸費用の内訳② 建物関連 |
| funding_plan | s3 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 諸費用の内訳③ 外構・地盤 |
| funding_plan | s4 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 諸費用の内訳④ その他 |
| funding_plan | s5 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 諸費用の内訳⑤ 金融機関 |
| funding_plan | t_addr | 市区町村まで | 住所は都道府県＋市区町村まで | 選んだ地点の住所（国土地理院の逆ジオコーディング結果） |
| funding_plan | lands | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 候補地のメモ（n:名称 ad:住所 ts:坪数 tk:坪単価 pr:価格 yt:用途地域 bk:建蔽/容積 hz:災害情 |
| guide_article | body | メール・電話を伏せる | 値にメール・電話がまれに入っていた（1件）→ その部分を伏せる | 本文（Markdown）。⚠️ 60,000 バイトまで（② で検査） |
| homes_db | name_homes | 写さない | 人の名前・家族 |  |
| homes_db | kana_homes | 写さない | 人の名前・家族 |  |
| homes_db | zip_homes | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| homes_db | address_homes | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| homes_db | mail_homes | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| homes_db | phone_homes | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| homes_db | budget_detail_homes | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| homes_db_kaeru | userUrl | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| homes_db_kaeru | propertyUrl | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| homes_db_kaeru | area | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| homes_db_kaeru | name | 写さない | 人の名前・家族 |  |
| homes_db_kaeru | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| homes_db_kaeru | mobile | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| homes_db_kaeru | note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| homes_db_kaeru | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| homes_db_resale | userUrl | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| homes_db_resale | propertyUrl | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| homes_db_resale | area | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| homes_db_resale | name | 写さない | 人の名前・家族 |  |
| homes_db_resale | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| homes_db_resale | mobile | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| homes_db_resale | note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| homes_db_resale | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | ticket_stop_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | hotlead_url | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | unit_name | 写さない | 人の名前・家族 |  |
| hotlead_db | client_user_name | 写さない | 人の名前・家族 |  |
| hotlead_db | appointment_adult_count_note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | appointment_child_count_note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | appointment_cancel_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | name | 写さない | 人の名前・家族 |  |
| hotlead_db | name_kana | 写さない | 人の名前・家族 |  |
| hotlead_db | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| hotlead_db | phone_note | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| hotlead_db | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| hotlead_db | zip_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| hotlead_db | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| hotlead_db | desired_contact_method | メール・電話を伏せる | 値にメール・電話がまれに入っていた（1件）→ その部分を伏せる |  |
| hotlead_db | inquiry_detail | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | appointment_desired_date1_note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | appointment_desired_date2_note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | family_pet_count_note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | employment_status | 写さない | お客様の勤め先 |  |
| hotlead_db | employment_company_name | 写さない | お客様の勤め先 |  |
| hotlead_db | cashing_note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | property_find_duration_note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | done_loan_simulate_note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | social_style_note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | interest_other_property_or_company | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | car_name | 写さない | 人の名前・家族 |  |
| hotlead_db | demand_higher_price_note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | demand_other_condition | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | demand_walking_time_note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | demand_time_to_relocate_note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | purchasing_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | inquiry_reasons | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | has_building_site_note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | demand_selling_price_note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | selling_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| hotlead_db | selling_address_kana | 写さない | 人の名前・家族 |  |
| hotlead_db | selling_remodeling_history | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | property_URL1 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | property_address1 | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| hotlead_db | property_URL2 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | property_address2 | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| hotlead_db | property_URL3 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | property_address3 | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| hotlead_db | request_material_file_name1 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | request_material_file_name2 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | request_material_file_name3 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| hotlead_db | action_history | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| iei_db | property_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| iei_db | reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| iei_db | requests | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| iei_db | name | 写さない | 人の名前・家族 |  |
| iei_db | name_kana | 写さない | 人の名前・家族 |  |
| iei_db | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| iei_db | tel1 | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| iei_db | tel2 | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| iei_db | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| iei_db | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| ieuru_resale | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| ieuru_resale | name | 写さない | 人の名前・家族 |  |
| ieuru_resale | nameKana | 写さない | 人の名前・家族 |  |
| ieuru_resale | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| ieuru_resale | mobile | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| ieuru_resale | reasonForAssessment | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| ieuru_resale | requestsToCompany | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| ieuru_resale | comment | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| ieuru_resale | propertyAddress | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| ieuru_resale | mansionName | 写さない | 査定を頼んだお客様の家の建物名（住所と合わせると個人が分かる） |  |
| ieuru_resale | buildingName | 写さない | 査定を頼んだお客様の家の建物名（住所と合わせると個人が分かる） |  |
| ieuru_resale | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_ambassador | name | 写さない | 人の名前・家族 | 氏名 |
| inquiry_ambassador | kana | 写さない | 人の名前・家族 | ふりがな |
| inquiry_ambassador | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 郵便番号 |
| inquiry_ambassador | address | 市区町村まで | 住所は都道府県＋市区町村まで | 住所 |
| inquiry_ambassador | message | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | ご質問やご要望（任意入力。顧客本人が記入） |
| inquiry_ambassador | mobile | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 電話番号 |
| inquiry_ambassador | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） | メールアドレス |
| inquiry_customer | mhl_url | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer | mhl_mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| inquiry_customer | first_name | 写さない | 人の名前・家族 |  |
| inquiry_customer | last_name | 写さない | 人の名前・家族 |  |
| inquiry_customer | first_name_kana | 写さない | 人の名前・家族 |  |
| inquiry_customer | last_name_kana | 写さない | 人の名前・家族 |  |
| inquiry_customer | mobile | 代理キー | 同じ人を数える代理キー（元の値は写さない） |  |
| inquiry_customer | landline | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| inquiry_customer | mail | 代理キー | 同じ人を数える代理キー（元の値は写さない） |  |
| inquiry_customer | line_id | 写さない | 連絡先（メール・電話・LINE・郵便番号） | LINE ID |
| inquiry_customer | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| inquiry_customer | street | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| inquiry_customer | building | 写さない | 人の名前・家族 |  |
| inquiry_customer | area | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| inquiry_customer | note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer | referrer | 写さない | 参照元の URL（パラメータに個人の値が入ることがある） |  |
| inquiry_customer | hotlead_url | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer | url_params | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | フォームを送信したページのURLパラメータ（?以降） |
| inquiry_customer | landing_params | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 最後に見たパラメータ付きページのURLパラメータ（?以降） |
| inquiry_customer | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer_kaeru | mhl_url | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer_kaeru | mhl_mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| inquiry_customer_kaeru | first_name | 写さない | 人の名前・家族 |  |
| inquiry_customer_kaeru | last_name | 写さない | 人の名前・家族 |  |
| inquiry_customer_kaeru | first_name_kana | 写さない | 人の名前・家族 |  |
| inquiry_customer_kaeru | last_name_kana | 写さない | 人の名前・家族 |  |
| inquiry_customer_kaeru | mobile | 代理キー | 同じ人を数える代理キー（元の値は写さない） |  |
| inquiry_customer_kaeru | landline | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| inquiry_customer_kaeru | mail | 代理キー | 同じ人を数える代理キー（元の値は写さない） |  |
| inquiry_customer_kaeru | line_id | 写さない | 連絡先（メール・電話・LINE・郵便番号） | LINE ID |
| inquiry_customer_kaeru | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| inquiry_customer_kaeru | street | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| inquiry_customer_kaeru | building | 写さない | 人の名前・家族 |  |
| inquiry_customer_kaeru | area | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| inquiry_customer_kaeru | other_condition | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer_kaeru | note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer_kaeru | referrer | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer_kaeru | hotlead_url | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer_kaeru | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer_kaeru | url | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer_kaeru | landing_params | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | v2.2.205 サイトでの閲覧と結びついた流入の情報（khg_vid など） |
| inquiry_customer_resale | mhl_url | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer_resale | mhl_mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| inquiry_customer_resale | first_name | 写さない | 人の名前・家族 |  |
| inquiry_customer_resale | last_name | 写さない | 人の名前・家族 |  |
| inquiry_customer_resale | first_name_kana | 写さない | 人の名前・家族 |  |
| inquiry_customer_resale | last_name_kana | 写さない | 人の名前・家族 |  |
| inquiry_customer_resale | mobile | 代理キー | 同じ人を数える代理キー（元の値は写さない） |  |
| inquiry_customer_resale | landline | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| inquiry_customer_resale | mail | 代理キー | 同じ人を数える代理キー（元の値は写さない） |  |
| inquiry_customer_resale | line_id | 写さない | 連絡先（メール・電話・LINE・郵便番号） | LINE ID |
| inquiry_customer_resale | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| inquiry_customer_resale | street | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| inquiry_customer_resale | building | 写さない | 人の名前・家族 |  |
| inquiry_customer_resale | area | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| inquiry_customer_resale | note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer_resale | referrer | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer_resale | hotlead_url | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer_resale | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_customer_resale | url | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| inquiry_dup_key | mail_key | 代理キー | 同じ人を数える代理キー（元の値は写さない） | NFKC・空白除去・小文字のメール。メールの形でない・除外ならNULL |
| inquiry_dup_key | mobile_key | 代理キー | 同じ人を数える代理キー（元の値は写さない） | 070/080/090/050 で始まる11桁の携帯。それ以外・除外ならNULL |
| inquiry_introductory | dedupKey | 代理キー | 同じ人を数える代理キー（元の値は写さない） | 重複判定キー（SHA-256）。同じメールが複数通届くため |
| inquiry_introductory | referrerType | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 紹介者区分。owner=オーナー様 employee=社員 partner=業者様 |
| inquiry_introductory | registrantName | 写さない | 人の名前・家族 | 名前 |
| inquiry_introductory | registrantKana | 写さない | 人の名前・家族 | ふりがな |
| inquiry_introductory | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） | メールアドレス |
| inquiry_introductory | companyName | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 会社情報 |
| inquiry_introductory | postalCode | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 郵便番号 |
| inquiry_introductory | area | 市区町村まで | 住所は都道府県＋市区町村まで | 住所 |
| inquiry_introductory | tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 電話番号 |
| inquiry_introductory | fax | 写さない | 連絡先（メール・電話・LINE・郵便番号） | FAX番号 |
| inquiry_introductory | mobile | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 携帯番号 |
| inquiry_introductory | friendName | 写さない | 人の名前・家族 | 【お友達】氏名(漢字) |
| inquiry_introductory | friendKana | 写さない | 人の名前・家族 | 【お友達】氏名(かな) |
| inquiry_introductory | friendTel | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 【お友達】電話番号 |
| inquiry_introductory | friendLineId | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 【お友達】LINE ID |
| inquiry_introductory | note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | ご希望内容。複数行になり得る |
| inquiry_introductory | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | GAS が生成した「ラベル：値」形式の全項目テキスト |
| interview_sheet | name | 写さない | 人の名前・家族 |  |
| interview_sheet | interview_log | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| k-snap | detail | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| k-snap | note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| k-snap | url | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| kaeeru_db | area | 市区町村まで | 住所は都道府県＋市区町村まで | 土地面積 |
| kaeeru_db | name | 写さない | 人の名前・家族 | お名前 |
| kaeeru_db | name_kana | 写さない | 人の名前・家族 | フリガナ |
| kaeeru_db | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） | メールアドレス |
| kaeeru_db | address | 市区町村まで | 住所は都道府県＋市区町村まで | 住所 |
| kaeeru_db | tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） | ご連絡先 |
| kaeeru_db | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 反響内容のまとめ/text |
| kaeru_estate_property | origin_agent_tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 元付業者TEL |
| kaeru_estate_property | permission_fax_id | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 物件許諾FAXID |
| kaeru_estate_property | permission_fax_flag | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 物件許諾FAX送信フラグ |
| khf_customers | name | 写さない | 人の名前・家族 |  |
| khf_customers | kana | 写さない | 人の名前・家族 |  |
| khf_customers | estate_name_1 | 写さない | 人の名前・家族 |  |
| khf_customers | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| khf_customers | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| khf_customers | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| khf_customers | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| khf_customers | action | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| land_daily_count | cnt_fax | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| land_deal | seller_name | 写さない | 売主の名前（業務の台帳だがこの列だけ個人） |  |
| land_vendor | tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| land_vendor | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data | customer_contacts_name | 写さない | 人の名前・家族 | ※氏名① |
| master_data | full_address | 市区町村まで | 住所は都道府県＋市区町村まで | ※住所① |
| master_data | customer_contacts_name_kana | 写さない | 人の名前・家族 | ふりがな① |
| master_data | customized_input_01J82Z5F366ZQ897PXWF6H5ZAM | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） | ※ランク |
| master_data | customized_input_01J95TC6KEES87F0YXH29AJP7K | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） | ※面談前アンケート |
| master_data | customized_input_01JRCT12N9X24PCQ5QZPAYKB93 | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） | ※集客イベント |
| master_data | customized_input_01JRF9CZSW65A151WR30NA4PB3 | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） | ※他決理由 |
| master_data | customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） | ※重視項目 |
| master_data | customized_input_01JSE7H4MQES619NBWX6PQDFRH | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） | ※他決理由メモ欄 |
| master_data | customized_input_01JSE7RNV3VK78YC2GYAG0554D | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data | customer_contacts_phone_number | 写さない | 連絡先（メール・電話・LINE・郵便番号） | ※電話番号② |
| master_data | customer_contacts_mobile_phone_number | 代理キー | 同じ人を数える代理キー（元の値は写さない） | ※電話番号① |
| master_data | customer_contacts_email | 代理キー | 同じ人を数える代理キー（元の値は写さない） | ※メールアドレス① |
| master_data | line_id | 写さない | 連絡先（メール・電話・LINE・郵便番号） | LINE ID |
| master_data | url_params | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | フォームを送信したページのURLパラメータ（?以降） |
| master_data | landing_params | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 最後に見たパラメータ付きページのURLパラメータ（?以降） |
| master_data | customer_contacts_employment_type | 写さない | お客様の勤め先 |  |
| master_data | customer_contacts_employer_name | 写さない | お客様の勤め先 |  |
| master_data | customer_contacts_employer_address | 写さない | お客様の勤め先 |  |
| master_data | postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data | extra_address_info | 写さない | 名前に反してメールアドレス② | ※メールアドレス② |
| master_data | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data | introduction_person_name | 写さない | 人の名前・家族 |  |
| master_data | customer_contacts_preferred_contact_time | 写さない | 値にメール・電話が多く入っていた（3件／51件） |  |
| master_data | budget_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data | desired_purchase_date_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data | inquiry_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data | desired_area1_postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data | desired_area1_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| master_data | desired_area2_postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data | desired_area2_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| master_data | desired_area3_postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data | desired_area3_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| master_data | desired_area_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data | memo_developer_application_company | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data | memo_lawyer | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data | memo_fire_insurance | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data | memo_site_survey | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data | memo_ground_survey | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data | memo_other_related_person | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | ※架電用メモ |
| master_data | competitors_text | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | ※競合リスト |
| master_data | competitor_name | 写さない | 競合負けの相手（DRAFT_MCP でマスク） | ※競合負け |
| master_data | competitor_lost_contract_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data | call_log | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data | customer_contacts_name_2 | 写さない | 人の名前・家族 | ※氏名② |
| master_data | customer_contacts_name_kana_2 | 写さない | 人の名前・家族 | ふりがな② |
| master_data | memo_marketing | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | マーケ用メモ欄。面談シートの上部から入力する（架電用メモとは別） |
| master_data_kaeru | customer_contacts_name | 写さない | 人の名前・家族 | ※氏名① |
| master_data_kaeru | full_address | 市区町村まで | 住所は都道府県＋市区町村まで | ※住所① |
| master_data_kaeru | customer_contacts_name_kana | 写さない | 人の名前・家族 | ※ふりがな① |
| master_data_kaeru | customized_input_01J82Z5F366ZQ897PXWF6H5ZAM | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） | ※ランク |
| master_data_kaeru | customized_input_01J95TC6KEES87F0YXH29AJP7K | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） | ※購入可能時期 |
| master_data_kaeru | customized_input_01JRCT12N9X24PCQ5QZPAYKB93 | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_kaeru | customized_input_01JRF9CZSW65A151WR30NA4PB3 | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_kaeru | customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_kaeru | customized_input_01JSE7H4MQES619NBWX6PQDFRH | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_kaeru | customized_input_01JSE7RNV3VK78YC2GYAG0554D | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_kaeru | customer_contacts_phone_number | 写さない | 連絡先（メール・電話・LINE・郵便番号） | ※電話番号① |
| master_data_kaeru | customer_contacts_mobile_phone_number | 代理キー | 同じ人を数える代理キー（元の値は写さない） | ※電話番号② |
| master_data_kaeru | customer_contacts_email | 代理キー | 同じ人を数える代理キー（元の値は写さない） | ※メールアドレス① |
| master_data_kaeru | line_id | 写さない | 連絡先（メール・電話・LINE・郵便番号） | LINE ID |
| master_data_kaeru | customer_contacts_employment_type | 写さない | お客様の勤め先 |  |
| master_data_kaeru | customer_contacts_employer_name | 写さない | お客様の勤め先 |  |
| master_data_kaeru | customer_contacts_employer_address | 写さない | お客様の勤め先 |  |
| master_data_kaeru | postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data_kaeru | extra_address_info | 写さない | 名前に反してメールアドレス② | ※メールアドレス② |
| master_data_kaeru | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_kaeru | introduction_person_name | 写さない | 人の名前・家族 |  |
| master_data_kaeru | budget_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_kaeru | desired_purchase_date_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_kaeru | inquiry_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_kaeru | desired_area1_postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data_kaeru | desired_area1_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| master_data_kaeru | desired_area2_postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data_kaeru | desired_area2_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| master_data_kaeru | desired_area3_postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data_kaeru | desired_area3_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| master_data_kaeru | desired_area_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_kaeru | memo_developer_application_company | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_kaeru | memo_lawyer | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_kaeru | memo_fire_insurance | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_kaeru | memo_site_survey | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_kaeru | memo_ground_survey | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_kaeru | memo_other_related_person | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_kaeru | competitors_text | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_kaeru | competitor_name | 写さない | 競合負けの相手（DRAFT_MCP でマスク） |  |
| master_data_kaeru | competitor_lost_contract_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | ※解約発生日 |
| master_data_kaeru | call_log | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_kaeru | customer_contacts_name_2 | 写さない | 人の名前・家族 | ※氏名② |
| master_data_kaeru | customer_contacts_name_kana_2 | 写さない | 人の名前・家族 | ふりがな② |
| master_data_kaeru | memo_marketing | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | マーケ用メモ欄。面談シートの上部から入力する（架電用メモとは別） |
| master_data_kaeru | landing_params | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | v2.2.205 反響から引き継いだ流入の情報（khg_vid など） |
| master_data_planner | customer_contacts_name | 写さない | 人の名前・家族 | ※氏名① |
| master_data_planner | full_address | 市区町村まで | 住所は都道府県＋市区町村まで | ※住所① |
| master_data_planner | customer_contacts_name_kana | 写さない | 人の名前・家族 | ※ふりがな① |
| master_data_planner | customized_input_01J82Z5F366ZQ897PXWF6H5ZAM | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） | ※ランク |
| master_data_planner | customized_input_01J95TC6KEES87F0YXH29AJP7K | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_planner | customized_input_01JRCT12N9X24PCQ5QZPAYKB93 | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_planner | customized_input_01JRF9CZSW65A151WR30NA4PB3 | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_planner | customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_planner | customized_input_01JSE7H4MQES619NBWX6PQDFRH | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_planner | customized_input_01JSE7RNV3VK78YC2GYAG0554D | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_planner | customer_contacts_phone_number | 写さない | 連絡先（メール・電話・LINE・郵便番号） | ※電話番号① |
| master_data_planner | customer_contacts_mobile_phone_number | 代理キー | 同じ人を数える代理キー（元の値は写さない） | ※電話番号② |
| master_data_planner | customer_contacts_email | 代理キー | 同じ人を数える代理キー（元の値は写さない） | ※メールアドレス① |
| master_data_planner | customer_contacts_employment_type | 写さない | お客様の勤め先 |  |
| master_data_planner | customer_contacts_employer_name | 写さない | お客様の勤め先 |  |
| master_data_planner | customer_contacts_employer_address | 写さない | お客様の勤め先 |  |
| master_data_planner | postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data_planner | extra_address_info | 写さない | 名前に反してメールアドレス② | ※メールアドレス② |
| master_data_planner | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_planner | introduction_person_name | 写さない | 人の名前・家族 |  |
| master_data_planner | budget_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_planner | desired_purchase_date_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_planner | inquiry_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_planner | desired_area1_postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data_planner | desired_area1_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| master_data_planner | desired_area2_postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data_planner | desired_area2_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| master_data_planner | desired_area3_postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data_planner | desired_area3_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| master_data_planner | desired_area_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_planner | memo_developer_application_company | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_planner | memo_lawyer | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_planner | memo_fire_insurance | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_planner | memo_site_survey | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_planner | memo_ground_survey | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_planner | memo_other_related_person | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_planner | competitors_text | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_planner | competitor_name | 写さない | 競合負けの相手（DRAFT_MCP でマスク） |  |
| master_data_planner | competitor_lost_contract_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_planner | call_log | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_planner | customer_contacts_name_2 | 写さない | 人の名前・家族 | ※氏名② |
| master_data_planner | customer_contacts_name_kana_2 | 写さない | 人の名前・家族 | ふりがな② |
| master_data_resale | customer_contacts_name | 写さない | 人の名前・家族 | ※氏名① |
| master_data_resale | full_address | 市区町村まで | 住所は都道府県＋市区町村まで | ※住所① |
| master_data_resale | customer_contacts_name_kana | 写さない | 人の名前・家族 | ※ふりがな① |
| master_data_resale | customized_input_01J82Z5F366ZQ897PXWF6H5ZAM | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） | ※ランク |
| master_data_resale | customized_input_01J95TC6KEES87F0YXH29AJP7K | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_resale | customized_input_01JRCT12N9X24PCQ5QZPAYKB93 | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_resale | customized_input_01JRF9CZSW65A151WR30NA4PB3 | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_resale | customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_resale | customized_input_01JSE7H4MQES619NBWX6PQDFRH | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_resale | customized_input_01JSE7RNV3VK78YC2GYAG0554D | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| master_data_resale | customer_contacts_phone_number | 写さない | 連絡先（メール・電話・LINE・郵便番号） | ※電話番号① |
| master_data_resale | customer_contacts_mobile_phone_number | 代理キー | 同じ人を数える代理キー（元の値は写さない） | ※電話番号② |
| master_data_resale | customer_contacts_email | 代理キー | 同じ人を数える代理キー（元の値は写さない） | ※メールアドレス① |
| master_data_resale | line_id | 写さない | 連絡先（メール・電話・LINE・郵便番号） | LINE ID |
| master_data_resale | customer_contacts_employment_type | 写さない | お客様の勤め先 |  |
| master_data_resale | customer_contacts_employer_name | 写さない | お客様の勤め先 |  |
| master_data_resale | customer_contacts_employer_address | 写さない | お客様の勤め先 |  |
| master_data_resale | postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data_resale | extra_address_info | 写さない | 名前に反してメールアドレス② | ※メールアドレス② |
| master_data_resale | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_resale | introduction_person_name | 写さない | 人の名前・家族 |  |
| master_data_resale | budget_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_resale | desired_purchase_date_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_resale | inquiry_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_resale | desired_area1_postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data_resale | desired_area1_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| master_data_resale | desired_area2_postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data_resale | desired_area2_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| master_data_resale | desired_area3_postal_code | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| master_data_resale | desired_area3_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| master_data_resale | desired_area_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_resale | memo_developer_application_company | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_resale | memo_lawyer | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_resale | memo_fire_insurance | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_resale | memo_site_survey | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_resale | memo_ground_survey | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_resale | memo_other_related_person | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_resale | competitors_text | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_resale | competitor_name | 写さない | 競合負けの相手（DRAFT_MCP でマスク） |  |
| master_data_resale | competitor_lost_contract_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | ※解約発生日 |
| master_data_resale | call_log | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| master_data_resale | customer_contacts_name_2 | 写さない | 人の名前・家族 | ※氏名② |
| master_data_resale | customer_contacts_name_kana_2 | 写さない | 人の名前・家族 | ふりがな② |
| master_data_resale | memo_marketing | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | マーケ用メモ欄。面談シートの上部から入力する（架電用メモとは別） |
| member_kaeru | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| member_kaeru | name | 写さない | 人の名前・家族 |  |
| member_kaeru | name_kana | 写さない | 人の名前・家族 |  |
| member_kaeru | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| member_kaeru | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| member_kaeru | age | 写さない | 値にメール・電話が多く入っていた（430件／833件） |  |
| member_kaeru | tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| member_kaeru | mobile | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| member_kaeru | area_notes | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| member_kaeru | other_conditions | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| member_kaeru | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| member_resale | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| member_resale | name | 写さない | 人の名前・家族 |  |
| member_resale | name_kana | 写さない | 人の名前・家族 |  |
| member_resale | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| member_resale | tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| member_resale | mobile | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| member_resale | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| meta_ads | ad_title | 写さない | 値にメール・電話が多く入っていた（27件／5000件） |  |
| mhr_db | sei_kana_mhr | 写さない | 人の名前・家族 |  |
| mhr_db | mei_kana_mhr | 写さない | 人の名前・家族 |  |
| mhr_db | zip_mhr | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| mhr_db | address_mhr | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| mhr_db | phone_mhr | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| mhr_db | mail_mhr | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| mochiie_db | sei_kana_mochiie | 写さない | 人の名前・家族 |  |
| mochiie_db | mei_kana_mochiie | 写さない | 人の名前・家族 |  |
| mochiie_db | address_mochiie | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| mochiie_db | phone_mochiie | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| mochiie_db | mail_mochiie | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| mochiie_db | demand_mochiie | 写さない | 値にメール・電話が多く入っていた（1件／11件） |  |
| mochiie_db | note_mochiie | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| nexus | customer_contacts_name | 写さない | 人の名前・家族 |  |
| nexus | full_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| nexus | customer_contacts_name_kana | 写さない | 人の名前・家族 |  |
| nexus | customized_input_01J82Z5F366ZQ897PXWF6H5ZAM | 写さない | 自由入力の項目（他決理由のメモなど。DRAFT_MCP） |  |
| nexus | customer_contacts_phone_number | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| nexus | customer_contacts_mobile_phone_number | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| nexus | customer_contacts_email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| ownershouse | shop_zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 管理店舗の郵便番号 |
| owners_house_application | mail_message_id | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 取り込んだ通知メールの Gmail の ID（二重取り込みの防止） |
| owners_house_application | name | 写さない | 人の名前・家族 | お施主様名 |
| owners_house_application | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 郵便番号 |
| pgcloud | 姓 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| pgcloud | 名 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| pgcloud | セイ | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| pgcloud | メイ | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| pgcloud | 郵便番号 | 写さない | 連絡先（日本語の列名） |  |
| pgcloud | 町村・番地 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| pgcloud | ビル名・建物名 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| pgcloud | その他質問 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| pgcloud | 携帯番号 | 写さない | 連絡先（日本語の列名） |  |
| pgcloud | メールアドレス | 写さない | 連絡先（日本語の列名） |  |
| pgcloud | 年齢 | メール・電話を伏せる | 値にメール・電話がまれに入っていた（4件）→ その部分を伏せる |  |
| pgcloud_data | username | 写さない | 人の名前・家族 |  |
| pgcloud_data | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| pgcloud_data | furigana | 写さない | 人の名前・家族 |  |
| pgcloud_data | landline | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| pgcloud_data | mobile | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| pgcloud_data | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| pgcloud_data | employment | 写さない | お客様の勤め先 |  |
| pgcloud_data | company | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| pgcloud_data | companyAddress | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| pgcloud_data | companyTerm | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| pgcloud_data | family | 写さない | 人の名前・家族 |  |
| pgcloud_data | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| pgcloud_data | anotherAddress | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| pgcloud_data | note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| pgcloud_data | telephone | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| pgcloud_data | introductionName | 写さない | 人の名前・家族 |  |
| pgcloud_data | registerName | 写さない | 人の名前・家族 |  |
| pgcloud_data | updateName | 写さない | 人の名前・家族 |  |
| pre_kaeru | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| pre_kaeru | name | 写さない | 人の名前・家族 |  |
| pre_kaeru | name_kana | 写さない | 人の名前・家族 |  |
| pre_kaeru | tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| pre_kaeru | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| pre_kaeru | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| pre_kaeru | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| property_db | tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 電話番号 |
| property_list_kaeru | phone_number | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| raclear_djh | 名前(漢字) | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_djh | 名前(かな) | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_djh | ニックネーム | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_djh | メールアドレス | 写さない | 連絡先（日本語の列名） |  |
| raclear_djh | 電話番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_djh | FAX番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_djh | 携帯電話番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_djh | 郵便番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_djh | 町村・番地 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_djh | ビル名・建物名・番号 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_djh | 備考 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_djh | ネック | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_furukomi | 名前(漢字) | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_furukomi | 名前(かな) | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_furukomi | ニックネーム | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_furukomi | メールアドレス | 写さない | 連絡先（日本語の列名） |  |
| raclear_furukomi | 電話番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_furukomi | FAX番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_furukomi | 携帯電話番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_furukomi | 郵便番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_furukomi | 町村・番地 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_furukomi | ビル名・建物名・番号 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_furukomi | 備考 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_furukomi | ネック | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_kh | 名前(漢字) | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_kh | 名前(かな) | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_kh | ニックネーム | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_kh | メールアドレス | 写さない | 連絡先（日本語の列名） |  |
| raclear_kh | 電話番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_kh | FAX番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_kh | 携帯電話番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_kh | 郵便番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_kh | 町村・番地 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_kh | ビル名・建物名・番号 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_kh | 備考 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_kh | ネック | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_nagomi | 名前(漢字) | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_nagomi | 名前(かな) | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_nagomi | ニックネーム | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_nagomi | メールアドレス | 写さない | 連絡先（日本語の列名） |  |
| raclear_nagomi | 電話番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_nagomi | FAX番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_nagomi | 携帯電話番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_nagomi | 郵便番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_nagomi | 町村・番地 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_nagomi | ビル名・建物名・番号 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_nagomi | 備考 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_nagomi | ネック | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_nieru | 名前(漢字) | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_nieru | 名前(かな) | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_nieru | ニックネーム | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_nieru | メールアドレス | 写さない | 連絡先（日本語の列名） |  |
| raclear_nieru | 電話番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_nieru | FAX番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_nieru | 携帯電話番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_nieru | 郵便番号 | 写さない | 連絡先（日本語の列名） |  |
| raclear_nieru | 町村・番地 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_nieru | ビル名・建物名・番号 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_nieru | 備考 | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| raclear_nieru | ネック | 写さない | 人の名前・番地・建物・自由記述（日本語の列名） |  |
| realty_call_logs | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| realty_call_logs | area | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| realty_call_logs | wish_price | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| realty_call_logs | wish_time | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| realty_call_logs | reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| realty_call_logs | hearing | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | ヒアリング（JSON。{項目: メモ}） |
| realty_call_logs | memo | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 通話メモ |
| realty_properties | addr | 市区町村まで | 住所は都道府県＋市区町村まで | 所在地（住居表示） |
| resale_customers | name | 写さない | 人の名前・家族 |  |
| resale_customers | kana | 写さない | 人の名前・家族 |  |
| resale_customers | estate_name_1 | 写さない | 人の名前・家族 |  |
| resale_customers | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| resale_customers | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| resale_customers | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| resale_customers | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| resale_customers | action | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| resale_customers | other | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| reserve_kaeru | area | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| reserve_kaeru | name | 写さない | 人の名前・家族 |  |
| reserve_kaeru | nameKana | 写さない | 人の名前・家族 |  |
| reserve_kaeru | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| reserve_kaeru | tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| reserve_kaeru | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| reserve_kaeru | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| reserve_kaeru | note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| reserve_kaeru | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| reserve_resale | name | 写さない | 人の名前・家族 | お名前 |
| reserve_resale | nameKana | 写さない | 人の名前・家族 | フリガナ |
| reserve_resale | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） | メールアドレス |
| reserve_resale | tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） | お電話番号 |
| reserve_resale | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） | 郵便番号 |
| reserve_resale | address | 市区町村まで | 住所は都道府県＋市区町村まで | ご住所 |
| reserve_resale | note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | その他お問い合わせ |
| reserve_resale | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 詳細メモ（全データ結合） |
| satbase_property | customer_name | 写さない | お客様名（業務の台帳だがこの列だけ個人情報） | お客様名。⚠️ 個人情報。契約済みの物件のみ入る |
| smile_fes | name | 写さない | 人の名前・家族 |  |
| smile_fes | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| smile_fes | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| smile_fes | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| smile_fes | area | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| staff | mail | 写さない | 社員のメール（分析に要らない） |  |
| staff | password | 写さない | 秘密の値・大きな記録 |  |
| staff | api_token | 写さない | 秘密の値・大きな記録 |  |
| staff | url | 写さない | 社員の画面の URL |  |
| staff | heartbeat | 写さない | 秘密の値・大きな記録 |  |
| staff | log | 写さない | 秘密の値・大きな記録 |  |
| staff_list | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| sumai_step_db | estate_street | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| sumai_step_db | relationship | 写さない | 人の名前・家族 |  |
| sumai_step_db | reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| sumai_step_db | reason_other | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| sumai_step_db | opinion | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| sumai_step_db | sei_kana | 写さない | 人の名前・家族 |  |
| sumai_step_db | mei_kana | 写さない | 人の名前・家族 |  |
| sumai_step_db | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| sumai_step_db | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| sumai_step_db | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| sumai_step_db | address_1 | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| sumai_step_db | address_2 | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| sumai_step_db | address_3 | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| sumai_step_db | phone_call | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| sumai_step_db | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_action_kaeru | name | 写さない | 人の名前・家族 |  |
| suumo_action_kaeru | name_kana | 写さない | 人の名前・家族 |  |
| suumo_action_kaeru | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_action_kaeru | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_action_kaeru | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_action_kaeru | fax | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_action_kaeru | other_wish | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | その他のご希望日時 |
| suumo_action_kaeru | message | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 連絡事項 |
| suumo_action_kaeru | cancel_reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | キャンセル理由 |
| suumo_action_kaeru | property_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_action_kaeru | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | CSV の全項目 |
| suumo_db | sei_kana_suumo | 写さない | 人の名前・家族 |  |
| suumo_db | mei_kana_suumo | 写さない | 人の名前・家族 |  |
| suumo_db | zip_suumo | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_db | address1_suumo | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db | address2_suumo | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db | address3_suumo | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db | mail_suumo | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_db | phone_suumo | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_db_kaeru | name | 写さない | 人の名前・家族 |  |
| suumo_db_kaeru | name_kana | 写さない | 人の名前・家族 |  |
| suumo_db_kaeru | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_db_kaeru | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_db_kaeru | fax | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_db_kaeru | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db_kaeru | memo | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_kaeru | first_reaction_property_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db_kaeru | latest_reaction_property_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db_kaeru | first_visit_property_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db_kaeru | latest_visit_property_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db_kaeru | contract_property_address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db_kaeru | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | last_name_kanji | 写さない | 人の名前・家族 |  |
| suumo_db_resale | first_name_kanji | 写さない | 人の名前・家族 |  |
| suumo_db_resale | last_name_kana | 写さない | 人の名前・家族 |  |
| suumo_db_resale | first_name_kana | 写さない | 人の名前・家族 |  |
| suumo_db_resale | zip_code_1 | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_db_resale | zip_code_2 | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_db_resale | address_1 | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db_resale | address_2 | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db_resale | address_3 | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db_resale | email | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_db_resale | phone_1 | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_db_resale | phone_2 | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_db_resale | phone_3 | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_db_resale | preferred_area_1 | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db_resale | preferred_area_2 | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db_resale | preferred_area_3 | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db_resale | preferred_layout_1 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | preferred_layout_2 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | preferred_layout_3 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | preferred_layout_4 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | preferred_layout_5 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | preferred_layout_6 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | preferred_living_area | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | other | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | preferred_contact_method | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | inquiry_content_1 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | inquiry_content_2 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | inquiry_content_3 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | inquiry_content_4 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | inquiry_content_5 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | inquiry_comment | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | inquiry_other | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | customer_notes | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | company_name | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | company_location | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| suumo_db_resale | company_tel | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| suumo_db_resale | inquiry_unit_detail | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | free_1 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | free_2 | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_db_resale | remarks | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| suumo_resale_summary | catch_and_layout | 写さない | 値にメール・電話が多く入っていた（188件／694件） | ネット用メインキャッチ ネット用サブキャッチ レイアウト キャプション |
| suumo_resale_summary | trade_company_info | 写さない | 値にメール・電話が多く入っていた（351件／700件） | 取引態様 元付情報 会社情報 |
| townlife_db | name_townlife | 写さない | 人の名前・家族 |  |
| townlife_db | kana_townlife | 写さない | 人の名前・家族 |  |
| townlife_db | zip_townlife | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| townlife_db | address_townlife | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| townlife_db | mail_townlife | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| townlife_db | phone_townlife | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| townlife_db | place_detail_townlife | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| townlife_db | note_townlife | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| townlife_db_khf | name | 写さない | 人の名前・家族 |  |
| townlife_db_khf | kana | 写さない | 人の名前・家族 |  |
| townlife_db_khf | zip | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| townlife_db_khf | address | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| townlife_db_khf | mail | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| townlife_db_khf | phone | 写さない | 連絡先（メール・電話・LINE・郵便番号） |  |
| townlife_db_khf | area | 市区町村まで | 住所は都道府県＋市区町村まで |  |
| townlife_db_khf | note | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| tracking_conversions | email_hash | 代理キー | 同じ人を数える代理キー（元の値は写さない） | メールアドレス（小文字・前後の空白なし）の SHA-256。無ければ空 |
| tracking_conversions | tel_hash | 代理キー | 同じ人を数える代理キー（元の値は写さない） | 電話番号（数字だけ）の SHA-256。無ければ空 |
| tracking_conversions | landing_params | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | 送ったときにブラウザが覚えていた流入の情報（対象のキーと khg_vid だけ） |
| tracking_conversions | page_url | URLの?以降を捨てる | サイトの中の場所（? 以降は捨てる） | フォームのページ（? 以降を除く） |
| tracking_keep_visitors | reason | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） | cv（反響あり）／ master（有効名簿） |
| tracking_pageviews | url | URLの?以降を捨てる | サイトの中の場所（? 以降は捨てる） | 見たページ（? 以降を除く） |
| tracking_pageviews | prev_url | URLの?以降を捨てる | サイトの中の場所（? 以降は捨てる） | 同じ訪問のひとつ前のページ（訪問の最初のページは NULL） |
| tracking_touches | landing_url | URLの?以降を捨てる | サイトの中の場所（? 以降は捨てる） | 着地したページ（? 以降を除く） |
| tracking_touches | referrer | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| tracking_touches | user_agent | 写さない | 自由記述・勤め先・URL（個人の値が入ることがある） |  |
| tracking_touches | ip_hash | 写さない | IP のハッシュ（IP は候補が少なく総当たりで戻せる。DRAFT_MCP） | IP は保存しない。SHA-256（ソルト付き） |
