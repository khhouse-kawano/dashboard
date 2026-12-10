/**
 * 分析DB（analytics。② VPS の別コンテナ analytics-db）に写す列の決め方（v2.2.370。DRAFT_MCP.md 段階1）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ ここは「ルール」。実際に使うのは、このルールで作った **maskPolicy.ts（生成物・コミットする）**。
 *   ルールを直したら `npx tsx src/cli/analyticsPolicy.ts` で maskPolicy.ts を作り直し、差分を目で確かめてからコミットする。
 * ⚠️ 作り直しのとき（rebuild.ts）は maskPolicy.ts に**書いていない列は写さない**（新しい列は「未分類」として除外して知らせる。2026-12-09 決定）。
 *   ⚠️ ルールで自動に写すことはしない（新しい列に個人情報が入っていても素通りしないように）。
 *
 * 扱い（Method）
 *   keep    … そのまま写す
 *   drop    … 写さない（氏名・電話・メール・番地まで・自由記述のメモ・URL のパラメータ・秘密の値）
 *   pseudo  … 代理キー（SHA-256(ソルト＋正規化した値)）。同じ人を数えるためだけに使う。元には戻せない
 *   area    … 住所を「都道府県＋市区町村」まで（番地・建物名は捨てる。読めなければ NULL）
 *   urlpath … URL の ? と # より後ろを捨てる（パラメータに個人の値が入ることがある）
 *   scrub   … 写すが、値の中のメールアドレス・電話番号を「[メール]」「[電話]」に置き換える
 *
 * ⚠️ 名前のルールのあとで、ローカルの値を実際に調べる（src/cli/analyticsPolicy.ts）。メール・電話の形の値が
 *   多い列（20件以上か1%以上）は drop、まれな列は scrub にする（日本語の列名・自由記述の記録のもれを値で拾う）。
 * ⚠️ さらに作り直しのとき、お客様の情報が入るテーブルの keep の文字の列は、すべて scrub と同じ置き換えをする（後から書き込まれた値の分）。
 *
 * ⚠️ 2026-12-09 の決定：勝因メモ（competitor_win_reason）・年収・生年月日・年齢・性別は分析に要るので keep。
 * ─────────────────────────────────────────────
 */

export type Method = 'keep' | 'drop' | 'pseudo' | 'area' | 'urlpath' | 'scrub';

export interface Decision {
  method: Method;
  /** なぜその扱いか（maskPolicy.ts と定義書に出す） */
  reason: string;
}

/** 名前で写さないテーブル（退避・旧版・取り込み途中のコピー） */
export const BACKUP_TABLE_RE = /(_bk|backup|_old|_import$|_349$|^zz\d+_)/;

/**
 * 中身で写さないテーブル。
 * ⚠️ 秘密の値・ログイン/操作の記録（社員の行動）・個人情報の差分を丸ごと持つ記録・AI の出力・ユーザーの画面の状態。
 */
export const EXCLUDED_TABLES: Readonly<Record<string, string>> = {
  api_credential: '外部APIの資格情報（暗号文）',
  analysis_api_key: '分析APIのキー',
  nexus_api_key: 'Nexus の API の鍵（ハッシュ）',
  analysis_query_log: '分析APIの監査ログ（誰が何を引いたか）',
  analysis_report: 'Claude の分析レポート（本文に集計値・名前が入る）',
  analysis_report_view_log: 'レポートの閲覧記録（社員の行動）',
  ai_analysis_job: 'Claude の分析の本文',
  ai_usage_log: 'AI の利用ログ',
  kpi_analysis_history: 'Claude の KPI 分析の保存結果',
  app_state: 'アプリの設定',
  black_list: 'ブラックリスト（個人の名簿）',
  maillist: 'メールの名簿',
  inquiry_dup_exclude: '重複判定から外す値（社員のメール・電話そのもの）',
  'k-snap_customer': '公開ギャラリーのお客様（パスワード）',
  security_log: 'セキュリティログ（IP・端末）',
  login_log: 'ログインの記録（社員の行動）',
  staff_access_log: '画面のアクセス記録（社員の行動）',
  user_state: 'ユーザーごとの画面の状態',
  master_data_log: '顧客の変更履歴（変更前後の値＝個人情報をそのまま持つ）',
  guide_history: '業務ガイドの変更履歴',
  shared_report: '共有したレポート（共有キー）',
  sync_run_log: 'sync の実行結果',
  estate_import_log: '土地情報の取り込みの記録',
  land_audit: '土地仕入の更新履歴（変更前後の値）',
  realty_practice_logs: 'ロープレ練習の記録',
};

/**
 * 業務の台帳（お客様の個人情報が入らないテーブル）。
 * ⚠️ ここに無いテーブルは「お客様の情報が入るテーブル」として厳しく扱う（既定は厳しいほう）。
 *   ⚠️ 名前（name）・住所・自由記述を写してよいのは、ここに入れたテーブルだけ。
 */
export const BUSINESS_TABLES: ReadonlySet<string> = new Set([
  'achievement', 'athome_summary_db', 'budget', 'building', 'building_yearly', 'call_achievement', 'call_status',
  'column_definition', 'company_achievement', 'competitor_pdf', 'contract_expected', 'contract_goal',
  'estate_athome', 'estate_crawl', 'estate_geocode', 'estate_homes', 'estate_info', 'estate_listing', 'estate_listing_history', 'estate_patrol', 'estate_suumo',
  'event_calendar', 'event_form', 'form_list', 'form_table', 'google_ad_clicks', 'google_review', 'guide_article',
  'homes_summary_db', 'house_maker', 'households', 'households_c', 'information', 'internal_campaign', 'introductory',
  'kaeru_building', 'kaeru_estate_property',
  'land_approach', 'land_area', 'land_daily_count', 'land_deal', 'land_kpi_def', 'land_manual_actual', 'land_member', 'land_option',
  'land_report', 'land_review', 'land_setting', 'land_source', 'land_stock', 'land_target', 'land_vendor',
  'last_click_medium', 'lg_code', 'loan_plan_rate', 'loan_product', 'loan_rate', 'medium_kaeru', 'medium_list', 'medium_resale',
  'menu_item', 'meta_ad_daily', 'meta_ad_items', 'meta_ads', 'ownershouse', 'pg_estate_info', 'population', 'property_db', 'property_list_kaeru',
  'registered_estate', 'satbase_property', 'satbase_property_flag', 'school_district', 'section_list', 'shop_list', 'shop_list_accounting',
  'spreadSheet', 'staff', 'staff_count', 'staff_list', 'staffcontract', 'suumo_property', 'suumo_resale_summary',
  'table_definition', 'tracking_sites', 'trade_area', 'update_log',
]);

/** どのテーブルでも写さない：秘密の値 */
const SECRET_RE = /^(password|pass|api_token|token|.*_token|key_hash|key_ciphertext|key_iv|key_tag|key_fingerprint|key_hint|share_key|heartbeat|log)$/i;

/** どのテーブルでも写さない：人の連絡先（業務の台帳の社員のメールも） */
const CONTACT_RE = /(^|_)(e?mail|mail_?(to|cc)|tel\d?|telephone|phone(_?\d|_number|_call)?|mobile(_phone_number)?|landline|fax|line_?(id|uid)|line_display_name|zip(_?code)?(_\d)?|postal_?code|postalcode)(_[a-z]+)?$|^(emailAddress|mhl_mail|friendTel|friendLineId|x_tel|k_tel|k_mail|origin_agent_tel|company_tel|listing_company_tel|shop_zip)$/i;

/** 連絡先に見えるが、数・印・区分なので写す */
const CONTACT_OK = new Set([
  'mail_sent', 'mailPermission', 'email_send_flag', 'email_subscription_status', 'notify_sent', 'cnt_mail', 'inquiry_mobile', 'pv_mobile',
  'inquiry_line', 'mail_message_id', 'customer_contacts_preferred_method_of_contact', 'preferred_contact_method', 'other_contact_method',
]);

/** 代理キーにする列（テーブル.列）。⚠️ 同じ人を事業・表をまたいで数えるため。元の値は写さない */
export const PSEUDO_COLUMNS: ReadonlySet<string> = new Set([
  'inquiry_dup_key.mail_key', 'inquiry_dup_key.mobile_key',
  'tracking_conversions.email_hash', 'tracking_conversions.tel_hash',
  'master_data.customer_contacts_email', 'master_data.customer_contacts_mobile_phone_number',
  'master_data_kaeru.customer_contacts_email', 'master_data_kaeru.customer_contacts_mobile_phone_number',
  'master_data_resale.customer_contacts_email', 'master_data_resale.customer_contacts_mobile_phone_number',
  'master_data_planner.customer_contacts_email', 'master_data_planner.customer_contacts_mobile_phone_number',
  'inquiry_customer.mail', 'inquiry_customer.mobile',
  'inquiry_customer_kaeru.mail', 'inquiry_customer_kaeru.mobile',
  'inquiry_customer_resale.mail', 'inquiry_customer_resale.mobile',
  'inquiry_introductory.dedupKey',
]);

/** お客様の情報が入るテーブルで写さない：人の名前（社員の名前の列は STAFF_RE で残す） */
const PERSON_NAME_RE = /^(building|name|name_?kana|namekana|kana|furigana|full_?name|(first|last)_name(_kana|_kanji)?|(sei|mei)_kana.*|kana_.*|name_[a-z]+|.*_name_kana(_\d)?|customer_contacts_name(_\d)?|customer_?name|client_user_name|registrant(name|kana)|registername|friend(name|kana)|introduction(_person)?_?name|referrername|survey_referrer_allgrit|line_name_allgrit|username|user_name|updatename|seller_name|car_name|unit_name|k_(h_|w_)?name|k_kana|selling_address_kana|family_member_\d|kids|family|family_info|relationship|estate_name_\d|contract_property_name|customerName)$/i;

/** 社員・店舗・媒体など、お客様のテーブルにあっても写す名前 */
const STAFF_RE = /(^|_)(staff|staffname|staff_name|user|by_name|created_by|updated_by|confirmed_by|edited_by|interviewed_user|store|store_name|shop|shop_name|branch_name|division_name|media_name\d?|medium|campaign_?name|sales_promotion_name(_\d)?|discovered_reason_name|ad_name|adset_name|ad_group_name|advertiser_name|property_tour_name|property_name(_\d|\d)?|property_db_name|propname|building_name|buildingname|mansionname|line_name|station(\d_)?name|desired_nearby_station\d_(line_)?name|bank_name|city_name|pref_name|area_name|ms_name|agent_name|vendor_name|origin_agent|origin_company|original_company|company_staff|handling_company|real_estate_company|listing_company|construction_company)$/i;

/** お客様の情報が入るテーブルでは「都道府県＋市区町村」まで（業務の台帳では物件の所在地なのでそのまま） */
const ADDRESS_RE = /(address|addr\d?$|^addr|street|full_address|^area$|place_detail|preferred_area_\d|desired_area\d_address|desired_area_detail|company_location|propertyaddress|t_addr|k_addr)/i;
/** extra_address_info は名前に反して「メールアドレス②」 */
const ADDRESS_NOT = new Set(['extra_address_info', 'map_address', 'shop_address']);

/** お客様の情報が入るテーブルで写さない：自由記述（名前・電話が書き込まれていることがある）・勤め先・URL */
const FREE_TEXT_RE = /(memo|note|notes|remark|remarks|comment|message|body|bikou|hearing|detail|_text$|^text$|content|contents|other|free|requests|wish|lots|lands|^s\d$|reason|employer|work|company|url|referr|params|landing|user_agent|ip_hash|^ip$|via_ip|request_material_file_name\d|social_style_note|interest_other|callDates|keyinfo|(^|_)log$|history|^action$|survey$|opinion|raw_data)/i;

/** 自由記述に見えるが、選択肢・区分・数（分析の次元）なので写す */
const FREE_TEXT_OK = new Set([
  'competitor_win_reason', // ⚠️ 2026-12-09 決定（勝因。分析に要る）
  'discovered_reason_name', 'ticket_stop_reason_type', 'appointment_cancel_reason_type', 'lostReason', 'endReason',
  'reasonForConsidering', 'survey_reason_allGrit', 'otherLoans', 'otherIncomePerson', 'otherAnnualIncome', 'survey_other_earner_allGrit',
  'survey_other_income_allGrit', 'survey_other_loans_allGrit', 'other_property_type_1', 'other_property_type_2', 'other_property_type_3', 'other_property_type_4',
  'utm_content', 'otherCompaniesInterested', 'ourCompanyFirstChoice', 'interview', 'message_allGrit', 'message_received', 'detail_page_views',
  'companyId', 'company_code', 'company_property_code', 'company_property_id', 'company_management_number', 'job_mochiie',
  'customer_contacts_preferred_contact_time', 'customer_contacts_preferred_method_of_contact', 'preferred_contact_time', 'preferredContactTime',
]);

/** URL のパラメータを捨てて写す列（テーブル.列）。サイトの中のページの場所は分析に使う */
export const URLPATH_COLUMNS: ReadonlySet<string> = new Set([
  'tracking_touches.landing_url', 'tracking_pageviews.url', 'tracking_pageviews.prev_url', 'tracking_conversions.page_url',
]);

/** 個別に決めたもの（ルールより先に見る）。⚠️ 理由を必ず書く */
export const OVERRIDES: Readonly<Record<string, Decision>> = {
  'tracking_touches.ip_hash': { method: 'drop', reason: 'IP のハッシュ（IP は候補が少なく総当たりで戻せる。DRAFT_MCP）' },
  'tracking_touches.geo_country': { method: 'keep', reason: 'IP から推した国（個人を指さない）' },
  'tracking_touches.geo_pref': { method: 'keep', reason: 'IP から推した都道府県（個人を指さない）' },
  'satbase_property.customer_name': { method: 'drop', reason: 'お客様名（業務の台帳だがこの列だけ個人情報）' },
  'staff.mail': { method: 'drop', reason: '社員のメール（分析に要らない）' },
  'staff.url': { method: 'drop', reason: '社員の画面の URL' },
  'contract_customer.name': { method: 'drop', reason: '邸名（契約者名）' },
  'competitor_pdf.name': { method: 'keep', reason: '他社の資料の表示名' },
  'event_db.child': { method: 'keep', reason: '来場人数（子ども）' },
  'inquiry_customer.referrer': { method: 'drop', reason: '参照元の URL（パラメータに個人の値が入ることがある）' },
  'master_data.competitor_name': { method: 'keep', reason: '競合の会社名（個人ではない。2026-12-09 決定で写す）' },
  'master_data_kaeru.competitor_name': { method: 'keep', reason: '競合の会社名（個人ではない。2026-12-09 決定で写す）' },
  'master_data_resale.competitor_name': { method: 'keep', reason: '競合の会社名（個人ではない。2026-12-09 決定で写す）' },
  'master_data_planner.competitor_name': { method: 'keep', reason: '競合の会社名（個人ではない。2026-12-09 決定で写す）' },
  'contract.company': { method: 'keep', reason: 'グループの会社（お客様の勤め先ではない）' },
  'land_deal.seller_name': { method: 'drop', reason: '売主の名前（業務の台帳だがこの列だけ個人）' },
  'ieuru_resale.mansionName': { method: 'drop', reason: '査定を頼んだお客様の家の建物名（住所と合わせると個人が分かる）' },
  'ieuru_resale.buildingName': { method: 'drop', reason: '査定を頼んだお客様の家の建物名（住所と合わせると個人が分かる）' },
};

const CUSTOM_INPUT_RE = /^customized_input_/i;

/** 日本語の列名（取り込んだ CSV のまま。pgcloud・raclear_*）：どのテーブルでも写さない連絡先 */
const JP_CONTACT_RE = /メールアドレス|電話|携帯|FAX|ファックス|郵便/;
/** 日本語の列名：お客様の情報が入るテーブルで写さない（名前・番地・建物・自由記述） */
const JP_PERSON_RE = /^(姓|名|セイ|メイ)$|名前|氏名|ニックネーム|ビル名|建物|番地|備考|メモ|質問|ネック|コメント|要望/;

/** 値を調べない・置き換えない列（ID・キー・ハッシュ・経緯度・URL。数字の並びが電話に見えるだけ） */
export const SCAN_SKIP_RE = /(^|_)(id|ids|no|key|hash|uuid|lat|lng|lat_lng|lat_and_long|url|uri|path)$|_id$|Id$|_?url\d?$|_key$|_hash$/i;

/**
 * 1列の扱いを決める。⚠️ 写さないテーブル（BACKUP_TABLE_RE・EXCLUDED_TABLES）には呼ばない。
 */
export const decide = (table: string, column: string): Decision => {
  const key = `${table}.${column}`;
  const override = OVERRIDES[key];
  if (override) return override;
  if (PSEUDO_COLUMNS.has(key)) return { method: 'pseudo', reason: '同じ人を数える代理キー（元の値は写さない）' };
  if (URLPATH_COLUMNS.has(key)) return { method: 'urlpath', reason: 'サイトの中の場所（? 以降は捨てる）' };
  if (SECRET_RE.test(column)) return { method: 'drop', reason: '秘密の値・大きな記録' };
  if (JP_CONTACT_RE.test(column) && !/可否/.test(column)) return { method: 'drop', reason: '連絡先（日本語の列名）' };
  if (CONTACT_RE.test(column) && !CONTACT_OK.has(column)) return { method: 'drop', reason: '連絡先（メール・電話・LINE・郵便番号）' };

  const business = BUSINESS_TABLES.has(table);
  if (business) return { method: 'keep', reason: '業務の台帳' };

  // ここから下は、お客様の情報が入るテーブル
  if (CUSTOM_INPUT_RE.test(column)) return { method: 'drop', reason: '自由入力の項目（他決理由のメモなど。DRAFT_MCP）' };
  if (JP_PERSON_RE.test(column)) return { method: 'drop', reason: '人の名前・番地・建物・自由記述（日本語の列名）' };
  if (/employer|employment|_work$/i.test(column)) return { method: 'drop', reason: 'お客様の勤め先' };
  if (PERSON_NAME_RE.test(column) && !STAFF_RE.test(column)) return { method: 'drop', reason: '人の名前・家族' };
  if (ADDRESS_RE.test(column) && !ADDRESS_NOT.has(column)) return { method: 'area', reason: '住所は都道府県＋市区町村まで' };
  if (ADDRESS_NOT.has(column)) return column === 'extra_address_info' ? { method: 'drop', reason: '名前に反してメールアドレス②' } : { method: 'keep', reason: '店舗・地図の情報' };
  if (FREE_TEXT_RE.test(column) && !FREE_TEXT_OK.has(column) && !STAFF_RE.test(column)) return { method: 'drop', reason: '自由記述・勤め先・URL（個人の値が入ることがある）' };
  return { method: 'keep', reason: '分析の次元・数値・日付' };
};

/** そのテーブルを丸ごと写さないなら理由、写すなら null */
export const excludedTableReason = (table: string): string | null => {
  if (BACKUP_TABLE_RE.test(table)) return '退避・旧版のテーブル';
  return EXCLUDED_TABLES[table] ?? null;
};
