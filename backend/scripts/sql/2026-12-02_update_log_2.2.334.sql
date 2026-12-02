-- =====================================================================
-- v2.2.334 予算・年収の取り込み（タウンライフ・SUUMO・HOME'S・事前アンケート）・予算と年収の欄に文字を入れられるように・チームサマリーの担当者の並び ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。
-- ⚠️ update_log の INSERT は1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.334', '2026-12-02', 'タウンライフ・SUUMO・HOME''S・事前アンケートの予算と年収を、反響と顧客DBに取り込むようにしました。顧客の予算・年収の欄に「2500～3000万円」のような幅のある値も入れられます。チームサマリーの担当者は役職順に並びます。');

-- (append334: bk/tabledef334.sql)
-- ---------------------------------------------------------------
-- テーブル定義書（7 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.334）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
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
建売は inquiry_customer_kaeru、中古は inquiry_customer_resale（形はほぼ同じ）。', '改修', '2.2.334', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'inquiry_customer' AND column_name NOT IN ('id', 'inquiry_id', 'pg_id', 'mhl_id', 'mhl_url', 'mhl_mail', 'inquiry_date', 'medium', 'response_medium', 'awareness_media', 'first_name', 'last_name', 'first_name_kana', 'last_name_kana', 'mobile', 'landline', 'mail', 'current_age', 'current_age_date', 'budget', 'annual_income', 'line_id', 'zip', 'pref', 'city', 'town', 'street', 'building', 'brand', 'shop', 'sync', 'staff', 'area', 'reserved_date', 'reserved_time', 'black_list', 'hp_campaign', 'delete_flag', 'duplicate', 'note', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'referrer', 'first_visit', 'hotlead_url', 'url_params', 'landing_params', 'remarks', 'category', 'property', 'duplicate_flag', 'gift_flag', 'support_flag', 'black_flag');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('inquiry_customer', 'id', '連番（自動採番）。inquiry_dup_key.src_id が指す', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'inquiry_id', '反響の ID（媒体の接頭辞＋元の ID）。取り込み・更新の鍵', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'pg_id', '取り込んだ顧客の id（master_data.id）。顧客DB に取り込むと入る', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'mhl_id', 'マイホームロボの ID（sync の inquiry_update が入れる）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'mhl_url', 'マイホームロボの URL（sync の inquiry_update が入れる）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'mhl_mail', 'マイホームロボへ送ったメールの記録（推定。反響一覧が読むだけで、書く処理は見当たらない）', '推論', '2.2.334', NOW()),
  ('inquiry_customer', 'inquiry_date', '反響日（YYYY/MM/DD）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'medium', '媒体（例 ホームページ反響・タウンライフ・HOME''S・ALLGRIT・SUUMO・カゴスマ・持ち家計画）。販促媒体別の集計に使う', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'response_medium', '反響元の詳細。ポータルは媒体と同じ。HP 反響は、v2.2.325 からの新しいフォーム・見学クラウドの「ご予約のきっかけ(複数選択可)」ではラストクリック媒体（Google広告・Yahoo!広告・Meta広告・自然検索・直接 など。② inquiryMedia/lastClick.ts）。それより前・古いフォームは「ご予約のきっかけ」で選んだもの', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'awareness_media', '認知媒体（当社を知ったきっかけ。カンマ区切りの複数選択。v2.2.325）。新しいフォーム・見学クラウドが入れる。反響一覧の取込で顧客台帳の awareness_media へ', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'first_name', '姓。⚠️ 名前の列名と逆（first_name に姓、last_name に名）。過去の行がすべてこの形なので入れ替えない', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'last_name', '名（ポータルの一部は空で、first_name に氏名まとめて入る）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'first_name_kana', '姓（カナ）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'last_name_kana', '名（カナ）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'mobile', '携帯番号（電話の種別が分からない取り込みもここに入れる）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'landline', '固定電話', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'mail', 'メールアドレス', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'current_age', '年齢（歳）。反響したときの年齢（v2.2.331）。フォーム（campaign_form:entry）の年齢、HOME''S の age_homes（portal/homes_order.php）、通知メールの「年齢：」（一時的な age_backfill_import）が入る。数として読めない入力（「30代」など）は NULL。顧客DB に取り込むと master_data.current_age に移る', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'current_age_date', 'current_age がその年齢だった日（反響日。v2.2.331）。画面がこの日からの経過年数を足して今の年齢を出す', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'budget', '予算（万円。v2.2.334）。回答のまま（例「2500～3000万円」「4000万円以上」）。タウンライフ・SUUMO・HOME''S の取込（portal/*_order.php）と事前アンケート（② beforeSurvey/budgetLink.ts。同じメールの空いている反響）が入れる。1〜9 の数字と「万」「円」「億」を含む値だけ。顧客DB に取り込むと master_data.budget に移る。数として読むときは幅のある値を中央値にする（② teamSummary/manYen.ts）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'annual_income', '年収（万円。v2.2.334）。回答のまま（例「500万円～700万円未満」）。HOME''S の取込と事前アンケートが入れる。顧客DB に取り込むと master_data.customer_contacts_annual_income に移る', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'line_id', 'LINE ID', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'zip', '郵便番号', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'pref', '都道府県', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'city', '市区', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'town', '町村', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'street', '番地', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'building', '建物名（ポータルの多くは住所をまとめてここに入れる）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'brand', 'ブランド（例 KH・DJH・JH・Nagomi・PG HOUSE・PGH・2L・KHG）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'shop', '担当店舗（ブランドの接頭辞＋店舗名。決まらないときは「<ブランド>店舗未設定」）。反響一覧で変えられる', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'sync', '顧客DB に取り込んだか（0=未同期 1=取り込み済み）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'staff', '担当営業。反響一覧で変えられる', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'area', '建築予定地・希望エリア（ポータルの建設予定地など）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'reserved_date', '来場希望日', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'reserved_time', '来場希望時間', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'black_list', '旧タグ（空白区切りの文字列）。⚠️ 2026-09-02 からは書かない（*_flag の列へ移した。元データとして残している）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'hp_campaign', 'ホームページのキャンペーン名（PG HOUSE 九州の資料請求は「資料請求」）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'delete_flag', '削除の印（1=削除済み。集計から外す）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'duplicate', '重複の印（以前の「<店舗> <媒体> 重複」の文。⚠️ 2026-09-02 の duplicate_flag とは別物）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'note', '社内の申し送り（ポータルの全項目の文が入る取り込みもある）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'utm_source', 'UTM パラメータ（source）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'utm_medium', 'UTM パラメータ（medium）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'utm_campaign', 'UTM パラメータ（campaign）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'utm_term', 'UTM パラメータ（term）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'utm_content', 'UTM パラメータ（content）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'referrer', '参照元（推定。今の受付は空で入れる）', '推論', '2.2.334', NOW()),
  ('inquiry_customer', 'first_visit', '初回訪問（推定。今の受付は空で入れる）', '推論', '2.2.334', NOW()),
  ('inquiry_customer', 'hotlead_url', 'HOTLEAD の管理画面の URL（推定。反響一覧が読む。今のコードに書く処理は見当たらない）', '推論', '2.2.334', NOW()),
  ('inquiry_customer', 'url_params', 'フォームを送信したページの URL パラメータ（?以降）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'landing_params', '最後に見たパラメータ付きページの URL パラメータ（?以降）。トラッキング（khg_vid・gclid など）で広告の着地と結ぶ', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'remarks', '反響内容。「見出し：値」を1行ずつ並べた文（空の値は書かない）。反響一覧（注文）の「詳細」に出す。v2.2.316 から、ホームページのフォームは入力をまとめた文（ご質問は最後の「その他ご質問・ご要望」）、SUUMO・HOME''S・タウンライフ・持ち家計画・ALLGRIT は反響一覧を開いたときに ② が元データ（suumo_db など）から作る。⚠️ 空の行だけ埋める。以前の行はメール本文やご質問だけのものがある。v2.2.318 から、ALLGRIT の反響は事前アンケートのメールが届くと、末尾に「事前アンケート（ALLGRIT）：受信日時」の行と回答（「見出し：値」）を足す（② の allgrit_order_survey。画面はこの行から下を事前アンケートとして分けて出す）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'category', '区分。※注文事業では使用しない（全行 NULL）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'property', '物件。※建売分譲事業では使用しない（注文では全行 NULL）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'duplicate_flag', '重複クリック（反響一覧のタグ）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'gift_flag', 'ギフト券進呈済み（反響一覧のタグ）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'support_flag', '業者（反響一覧のタグ）', '改修', '2.2.334', NOW()),
  ('inquiry_customer', 'black_flag', 'ブラックリスト（反響一覧のタグ）', '改修', '2.2.334', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- inquiry_customer_kaeru：建売の反響
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('inquiry_customer_kaeru', '建売の反響', 'spec', '建売（かえるホーム）の反響一覧。1行＝反響1件（同じお客様でも反響ごとに行がある）。注文の inquiry_customer・中古の inquiry_customer_resale と同じ形。
書くもの：ポータル・ホームページの取り込み（① handlers/portal/*.php が元の表から INSERT IGNORE。資料請求 catalog_kaeru・来場予約 reserve_kaeru・会員登録 member_kaeru・先取物件 pre_kaeru・ALLGRIT allGrit_kaeru・HOME''S・at home）、SUUMO は ② features/suumoKaeru.ts（v2.2.263〜反響ごとに1行）、紹介・アンバサダー・キャンペーンのフォーム（② campaignForm など）。
読む・直すもの：反響一覧（ListKaeru.tsx・② features/list）。店舗・担当の割り振り、顧客タグ、顧客DBへの取り込み（sync＝1・pg_id）、個人情報削除（privacy.ts）。
⚠️ 取り込み先は PG CLOUD ではなく Dashboard の顧客台帳（master_data_kaeru）。pg_id は列名が残っているだけ。
⚠️ inquiry_id が一意（INSERT IGNORE の重複防止）。⚠️ inquiry_date は text で「YYYY/MM/DD」と「YYYY-MM-DD」が混在する。
⚠️ 事業をまたいだ重複の件数は inquiry_dup_key（brand = spec・src_id = id）にある。', '改修', '2.2.334', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'inquiry_customer_kaeru' AND column_name NOT IN ('id', 'inquiry_id', 'pg_id', 'mhl_id', 'mhl_url', 'mhl_mail', 'inquiry_date', 'medium', 'response_medium', 'awareness_media', 'first_name', 'last_name', 'first_name_kana', 'last_name_kana', 'mobile', 'landline', 'mail', 'budget', 'annual_income', 'line_id', 'zip', 'pref', 'city', 'town', 'street', 'building', 'brand', 'shop', 'sync', 'staff', 'property', 'area', 'area_2', 'area_3', 'school_area', 'other_condition', 'reserved_date', 'reserved_time', 'black_list', 'hp_campaign', 'delete_flag', 'duplicate', 'note', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'referrer', 'first_visit', 'hotlead_url', 'remarks', 'url', 'category', 'duplicate_flag', 'gift_flag', 'support_flag', 'black_flag', 'landing_params');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('inquiry_customer_kaeru', 'id', '連番（自動採番）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'inquiry_id', '反響ID。接頭辞で出どころが分かる（hp_member_・hp_reserve_・hp_catalog_kaeru_・hp_pre_＝ホームページ、suumo_act_＝SUUMO の反響ごと、suumo_＝SUUMO の顧客ごと（v2.2.263 より前）、allgrit_・athome_・homes_）。⚠️ 一意', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'pg_id', '取り込んだ顧客の ID（master_data_kaeru.id）。取り込み前は空', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'mhl_id', '（推定）注文の反響サービスの ID。建売では空', '推論', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'mhl_url', '（推定）注文の反響サービスの URL。建売では空', '推論', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'mhl_mail', '（推定）注文の反響サービスのメール。建売では空', '推論', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'inquiry_date', '反響日（text。「/」と「-」の書式が混在）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'medium', '反響元（例 ホームページ反響・SUUMO・ALLGRIT・athome・HOME''S）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'response_medium', '反響媒体（何を見て知ったか。例 Instagram・Web検索・SUUMO）。⚠️ medium と同じでポータルの接頭辞なら顧客台帳の portal_flag を立てる（② list/portal.ts）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'awareness_media', '認知媒体（当社を知ったきっかけ。カンマ区切りの複数選択。v2.2.325）。⚠️ 今は入れる処理が無い（建売のホームページ反響の「知ったきっかけ」は response_medium に「、」区切りで入っていて、取込のときに顧客台帳の awareness_media へ写す）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'first_name', '氏名（ホームページ・ポータルの取り込みは姓名をまとめてここに入れる）。⚠️ 空の行は反響一覧に出ない', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'last_name', '姓（取り込みによっては空）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'first_name_kana', 'ふりがな', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'last_name_kana', 'ふりがな（姓。取り込みによっては空）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'mobile', '電話番号（携帯。電話の項目が1つのフォームはここに入れる）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'landline', '電話番号（固定）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'mail', 'メールアドレス', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'budget', '予算（万円。v2.2.334）。注文の inquiry_customer.budget と同じ形。⚠️ 今は書き込む処理が無い（列だけ）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'annual_income', '年収（万円。v2.2.334）。注文の inquiry_customer.annual_income と同じ形。⚠️ 今は書き込む処理が無い（列だけ）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'line_id', 'LINE ID', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'zip', '郵便番号', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'pref', '都道府県', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'city', '市区町村', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'town', '町名', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'street', '番地', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'building', '建物名。⚠️ ホームページ・ポータルの取り込みは住所全体をここに入れる', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'brand', 'ブランド。「かえる」', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'shop', '担当店舗（係名）。反響一覧で割り振る', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'sync', '顧客DBに取り込んだか。1＝取り込み済み（個人情報削除でも 1 になる）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'staff', '担当営業。反響一覧で割り振る', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'property', '問い合わせ物件', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'area', '希望エリア①（来場予約・会員登録・ポータル）。先取物件では先取物件の名前', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'area_2', '希望エリア②（会員登録）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'area_3', '希望エリア③（会員登録）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'school_area', 'エリアの補足（会員登録の area_notes）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'other_condition', 'その他の希望条件（会員登録）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'reserved_date', '来場予約・希望日', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'reserved_time', '来場予約・希望時間', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'black_list', '旧・顧客タグ（空白区切りの文字列。出現回数の偶奇で ON/OFF）。⚠️ 2026-09-02 から書かない。下の *_flag が正', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'hp_campaign', 'ホームページのキャンペーン名（例 資料請求・会員登録・先取物件、来場予約はイベント名）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'delete_flag', '削除の印（1＝削除）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'duplicate', '反響一覧で #タグ として出す文字列（重複など）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'note', '反響の内容（フォームの全項目をつないだ文。SUUMO は先頭に「同じお客様の反響あり」「予約キャンセル」の印が付く）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'utm_source', '流入の utm_source。建売では空（注文のフォーム用）', '推論', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'utm_medium', '流入の utm_medium。建売では空', '推論', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'utm_campaign', '流入の utm_campaign。建売では空', '推論', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'utm_term', '流入の utm_term。建売では空', '推論', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'utm_content', '流入の utm_content。建売では空', '推論', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'referrer', '参照元。建売では空', '推論', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'first_visit', '初回訪問の日時。建売では空', '推論', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'hotlead_url', '注文のホットリードの URL。建売では空', '推論', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'remarks', 'ポータルの取り込みの備考（HOME''S・at home などの全項目）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'url', '問い合わせ物件の URL（HOME''S の取り込み）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'category', '取引区分。⚠️ 建売分譲事業では使わない（空）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'duplicate_flag', '顧客タグ「重複」（1＝ON）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'gift_flag', '顧客タグ「ギフト券進呈済み」', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'support_flag', '顧客タグ「業者」', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'black_flag', '顧客タグ「ブラックリスト」（登録の理由は black_list テーブルの備考に残る）', '改修', '2.2.334', NOW()),
  ('inquiry_customer_kaeru', 'landing_params', 'サイトでの閲覧と結びついた流入の情報（khg_vid など。v2.2.205）。取り込みで顧客台帳へ引き継ぐ', '改修', '2.2.334', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- master_data：注文住宅の顧客
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('master_data', '注文住宅の顧客', 'order', '注文住宅事業の顧客台帳。1行＝1顧客（id は ULID 形式の文字列で、建売 master_data_kaeru・中古 master_data_resale と重複しない）。
もとは PGクラウド（顧客管理）から取り込んだ表で、列名はその書き出しの名前のまま。customized_input_01J…・step_migration_item_01J… の意味は DB のコメントか、コードの別名（analysis/columns.ts・interviewKpi.ts）で見る。
書くのは顧客の編集（InformationEdit.tsx → ② information の customer_info、① information_order_update.php）、商談ステップの保存（interviewLog・interviewKpi.ts が工程の日付を入れる）、反響の取り込み（sync → inquiry_update:new_customer）、面談前アンケート（survey/public.ts）、資金計画書など。読むのは顧客DB（DatabaseOrder.tsx）・店舗別／顧客推移・ランク・会社実績・分析 API など多数。
⚠️ 全列が text で、日付は「YYYY/MM/DD」と「YYYY-MM-DD」が混在する（集計は analysis/columns.ts の asDate で正規化する）。
⚠️ step_migration_item_* は DB のコメントと運用が食い違う。第二面談は 01JSENACS…（コメントは「※次回アポ」）。注文では 01JV6AVXQ…・01JP74NG…・01JV6AVXR4… を使わない（記憶メモ master-data-step-columns-to-avoid.md）。
⚠️ 同じ列名でも建売・中古の表では意味が違う（例 01J82Z5F1RR18… は注文＝契約日、建売＝申込日）。
⚠️ 変更の履歴は master_data_log に積む。', '改修', '2.2.334', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'master_data' AND column_name NOT IN ('no', 'id', 'date', 'customer_contacts_name', 'in_charge_store', 'in_charge_user', 'reaction_date', 'first_interviewed_date', 'full_address', 'sales_promotion_name', 'awareness_media', 'status', 'category', 'has_owned_land', 'customer_contacts_name_kana', 'customer_tags', 'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM', 'customized_input_01J95TC6KEES87F0YXH29AJP7K', 'customized_input_01JRCT12N9X24PCQ5QZPAYKB93', 'customized_input_01JRF9CZSW65A151WR30NA4PB3', 'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN', 'customized_input_01JSE7H4MQES619NBWX6PQDFRH', 'customized_input_01JSE7RNV3VK78YC2GYAG0554D', 'customer_contacts_phone_number', 'customer_contacts_mobile_phone_number', 'customer_contacts_email', 'line_id', 'url_params', 'landing_params', 'customer_contacts_gender', 'customer_contacts_birth_date', 'current_age', 'current_age_date', 'customer_contacts_employment_type', 'customer_contacts_employer_name', 'customer_contacts_employer_address', 'customer_contacts_years_of_service', 'customer_contacts_annual_income', 'customer_contacts_count', 'elementary_school_id', 'junior_high_school_id', 'postal_code', 'extra_address_info', 'current_contract_type', 'current_utility_costs', 'current_rent', 'budget', 'land_budget', 'desired_purchase_date', 'repayment_years', 'bonus_repayment_amount', 'current_loan_status', 'remarks', 'brand', 'first_interviewed_user', 'last_action_step_migration_item_name', 'last_action_step_migration_item_date', 'upcoming_date', 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99', 'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z', 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7', 'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN', 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0', 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR', 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG', 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW', 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA', 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG', 'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22', 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV', 'introduction_person_name', 'introduction_person_category', 'introduction_date', 'created_by_name', 'updated_by_name', 'created_at', 'updated_at', 'customer_contacts_preferred_method_of_contact', 'customer_contacts_preferred_contact_time', 'customer_contacts_holiday_list', 'customer_contacts_commute', 'customer_contacts_homecoming_time', 'customer_contacts_parents_place_info', 'email_subscription_status', 'monthly_repayment_amount', 'self_budget', 'budget_reason', 'desired_purchase_date_reason', 'current_loan_balance', 'current_monthly_repayment_amount', 'house_hunting_motivation', 'discovered_reason_name', 'inquiry_reason', 'desired_property_category2', 'desired_elementary_school1', 'desired_elementary_school2', 'desired_elementary_school3', 'desired_junior_high_school1', 'desired_junior_high_school2', 'desired_junior_high_school3', 'desired_land_area', 'desired_occupancy_area', 'desired_area1_postal_code', 'desired_area1_address', 'desired_area2_postal_code', 'desired_area2_address', 'desired_area3_postal_code', 'desired_area3_address', 'desired_nearby_station1_line_name', 'desired_nearby_station1_name', 'desired_nearby_station1_distance', 'desired_nearby_station2_line_name', 'desired_nearby_station2_name', 'desired_nearby_station2_distance', 'desired_nearby_station3_line_name', 'desired_nearby_station3_name', 'desired_nearby_station3_distance', 'desired_area_reason', 'desired_floor', 'desired_layout_rooms_number', 'desired_layout_rooms_arrangement', 'desired_parking_number', 'desired_age_of_construction_max', 'desired_has_solar_power', 'planned_construction_site', 'contracted_property_id', 'contract_land_application_date', 'contract_building_application_date', 'contract_planned_date', 'contract_land_agreement_date', 'contract_building_agreement_date', 'contract_application_fee_planned_date', 'contract_payment_planned_date', 'contraction_contract_price', 'contraction_estimate_number', 'contraction_funding_plan_number', 'contraction_purchase_order_issued_date', 'additional_contraction_contract_price', 'additional_contraction_estimate_number', 'additional_contraction_funding_plan_number', 'additional_contraction_purchase_order_issued_date', 'handover_contract_price', 'handover_estimate_number', 'handover_funding_plan_number', 'handover_purchase_order_issued_date', 'customer_mortgage_examinations_status', 'customer_mortgage_examinations_application_date', 'customer_mortgage_examinations_proposal_date', 'customer_mortgage_examinations_bank_name', 'customer_mortgage_examinations_desired_loan_amount', 'memo_developer_application_company', 'memo_lawyer', 'memo_fire_insurance', 'memo_site_survey', 'memo_ground_survey', 'memo_other_related_person', 'competitor_lost_contract_date', 'competitors_text', 'competitor_name', 'competitor', 'competitor_lost_contract_reason', 'customer_desired_floor', 'customer_desired_period', 'customer_desired_estate', 'customer_desired_order', 'call_status', 'khg_id', 'desired_pref', 'show_dashboard', 'rank_period', 'step_migration_item_catalog', 'hp_campaign', 'reserved_interview', 'cancel_status', 'k_snap', 'rank_steps', 'lat_lng', 'ice_world', 'call_log', 'customer_contacts_name_2', 'customer_contacts_name_kana_2', 'planned_construction_site_2', 'planned_construction_site_3', 'sales_promotion_name_2', 'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y', 'hotlead_id', 'competitor_win_reason', 'competitor_price_gap', 'competitor_sales_person', 'competitor_countermeasure', 'competitor_campaign', 'memo_marketing', 'next_action_date', 'delete_dashboard', 'portal_flag', 'portal_site');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('master_data', 'no', '連番（自動採番）', '改修', '2.2.334', NOW()),
  ('master_data', 'id', '顧客ID（ULID）。interview_sheet・call_sheet・family_info・funding_plan などの id と同じ値', '改修', '2.2.334', NOW()),
  ('master_data', 'date', '（推定）PGクラウドでの登録日時。取り込み以前の行だけ入っている', '推論', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_name', '氏名①（顧客DB では customer）', '改修', '2.2.334', NOW()),
  ('master_data', 'in_charge_store', '担当店舗（shop_list.shop と同じ表記。例 KH鹿児島店）', '改修', '2.2.334', NOW()),
  ('master_data', 'in_charge_user', '担当営業（staff_list.name）', '改修', '2.2.334', NOW()),
  ('master_data', 'reaction_date', '（推定）PGクラウドの反響日。⚠️ 集計の反響日は step_migration_item_01J82Z5F13B6… を使う', '推論', '2.2.334', NOW()),
  ('master_data', 'first_interviewed_date', '初回面談日として PGクラウドから来た列。⚠️ ① の information_order_update.php は保存のたびに今日の日付を入れている。集計には使わない', '改修', '2.2.334', NOW()),
  ('master_data', 'full_address', '住所①', '改修', '2.2.334', NOW()),
  ('master_data', 'sales_promotion_name', '反響媒体（medium_list の medium。例 SUUMO・HOME''S）', '改修', '2.2.334', NOW()),
  ('master_data', 'awareness_media', '認知媒体（当社を知ったきっかけ。カンマ区切りの複数選択。v2.2.325）。反響一覧の取込で入る（ポータルはポータル名、HP 反響は反響の awareness_media）。顧客情報の「認知媒体」で直す', '改修', '2.2.334', NOW()),
  ('master_data', 'status', '顧客の状態（見込み / 会社管理 / 失注 / 重複 / 契約済み / 解約 など）', '改修', '2.2.334', NOW()),
  ('master_data', 'category', '事業区分。「注文」と「order」の2通りが入っている（どちらも注文）', '改修', '2.2.334', NOW()),
  ('master_data', 'has_owned_land', '土地の有無（有 / 無）', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_name_kana', 'ふりがな①。⚠️ 2026-09-25 からカタカナにそろえた（Nexus 移行のため。退避は master_data_kana_backup_20260925）', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_tags', '（推定）PGクラウドのタグ（ブランド・有効などの文字列）。取り込み以後は使っていない', '推論', '2.2.334', NOW()),
  ('master_data', 'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM', 'ランク（Sランク〜Eランク）。顧客DB・ランク・会社実績の rank', '改修', '2.2.334', NOW()),
  ('master_data', 'customized_input_01J95TC6KEES87F0YXH29AJP7K', '面談前アンケート（面談時アンケートのメモ）', '改修', '2.2.334', NOW()),
  ('master_data', 'customized_input_01JRCT12N9X24PCQ5QZPAYKB93', '集客イベント（分析・架電一覧の event）', '改修', '2.2.334', NOW()),
  ('master_data', 'customized_input_01JRF9CZSW65A151WR30NA4PB3', '他決理由（競合負け・失注の理由）', '改修', '2.2.334', NOW()),
  ('master_data', 'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN', '重視項目', '改修', '2.2.334', NOW()),
  ('master_data', 'customized_input_01JSE7H4MQES619NBWX6PQDFRH', '他決理由メモ欄（reason_detail）', '改修', '2.2.334', NOW()),
  ('master_data', 'customized_input_01JSE7RNV3VK78YC2GYAG0554D', '契約スケジュール（月内 / 1か月後 / 3か月後 / 1年以上後 など。databaseList.ts）', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_phone_number', '電話番号②（固定電話など）', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_mobile_phone_number', '電話番号①（携帯。顧客DB の phone_number）', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_email', 'メールアドレス①', '改修', '2.2.334', NOW()),
  ('master_data', 'line_id', 'LINE ID', '改修', '2.2.334', NOW()),
  ('master_data', 'url_params', 'フォームを送信したページのURLパラメータ（?以降）', '改修', '2.2.334', NOW()),
  ('master_data', 'landing_params', '最後に見たパラメータ付きページのURLパラメータ（?以降）。広告運用 API の customers に出す', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_gender', '性別（PGクラウド由来）', '推論', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_birth_date', '生年月日', '改修', '2.2.334', NOW()),
  ('master_data', 'current_age', '現在の年齢（歳）。current_age_date の時点の値（v2.2.331）。顧客情報で保存すると生年月日から計算して入れる。生年月日が無い顧客は、反響の年齢（フォーム・HOME''S・pgcloud・通知メール。反響したときの年齢）が入る。画面は「{現在}歳(反響時{反響時}歳)」と出す（informationUtils.ts の ageLabel）', '改修', '2.2.334', NOW()),
  ('master_data', 'current_age_date', 'current_age がその年齢だった日（v2.2.331）。生年月日から入れたときは保存した日、反響の年齢のときは反響した日。画面はこの日からの経過年数を足して今の年齢を出す', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_employment_type', '雇用形態', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_employer_name', '勤務先名', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_employer_address', '勤務先住所', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_years_of_service', '勤続年数', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_annual_income', '年収（万円）。⚠️ v2.2.334 から幅のある回答（例「500万円～700万円未満」）も文字のまま入る（顧客の編集画面・反響の取込・事前アンケート）。数字だけの入力は万円の数字で保存する（moneyUtils.ts）。数として読むときは幅のある値を中央値にする（② teamSummary/manYen.ts）', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_count', '（推定）PGクラウドの家族人数（「0人」「1人」…）。家族は family_info を使う', '推論', '2.2.334', NOW()),
  ('master_data', 'elementary_school_id', '（推定）PGクラウドの小学校区ID', '推論', '2.2.334', NOW()),
  ('master_data', 'junior_high_school_id', '（推定）PGクラウドの中学校区ID', '推論', '2.2.334', NOW()),
  ('master_data', 'postal_code', '郵便番号', '改修', '2.2.334', NOW()),
  ('master_data', 'extra_address_info', 'メールアドレス②（列名は住所の補足だが、メール②として使っている）', '改修', '2.2.334', NOW()),
  ('master_data', 'current_contract_type', '現居契約形態（賃貸(アパート) / 持家(戸建) など）', '改修', '2.2.334', NOW()),
  ('master_data', 'current_utility_costs', '現居光熱費（資金計画書の電気代の初期値）', '改修', '2.2.334', NOW()),
  ('master_data', 'current_rent', '現居家賃', '改修', '2.2.334', NOW()),
  ('master_data', 'budget', '予算総額（万円）。⚠️ v2.2.334 から幅のある回答（例「2500～3000万円」）も文字のまま入る（顧客の編集画面・反響の取込・事前アンケート）。数字だけの入力は万円の数字で保存する（moneyUtils.ts）。「0万円」は初期値（未入力）。数として読むときは幅のある値を中央値にする（② teamSummary/manYen.ts）', '改修', '2.2.334', NOW()),
  ('master_data', 'land_budget', '土地予算', '改修', '2.2.334', NOW()),
  ('master_data', 'desired_purchase_date', '購入希望時期（PGクラウド由来）', '推論', '2.2.334', NOW()),
  ('master_data', 'repayment_years', '返済年数', '改修', '2.2.334', NOW()),
  ('master_data', 'bonus_repayment_amount', 'ボーナス返済額（PGクラウド由来）', '推論', '2.2.334', NOW()),
  ('master_data', 'current_loan_status', '現在の借入状況（PGクラウド由来）', '推論', '2.2.334', NOW()),
  ('master_data', 'remarks', '備考', '改修', '2.2.334', NOW()),
  ('master_data', 'brand', 'ブランド（国分ハウジング / デイジャストハウス / PG HOUSE / なごみ工務店 など）', '改修', '2.2.334', NOW()),
  ('master_data', 'first_interviewed_user', '旧担当（担当を変えたときの前の担当営業）', '改修', '2.2.334', NOW()),
  ('master_data', 'last_action_step_migration_item_name', '担当変更理由（DB コメント）。⚠️ PGクラウドから来た行は最終アクション名（反響(名簿取得)・初回面談 など）が入っている', '改修', '2.2.334', NOW()),
  ('master_data', 'last_action_step_migration_item_date', 'PGクラウドの最終アクション日', '推論', '2.2.334', NOW()),
  ('master_data', 'upcoming_date', '（推定）PGクラウドの次回予定日', '推論', '2.2.334', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99', '反響取得日（集計の反響日・顧客DB の register）', '改修', '2.2.334', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z', '通電日', '改修', '2.2.334', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7', '初回面談日（来場日。顧客DB の interview）', '改修', '2.2.334', NOW()),
  ('master_data', 'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN', 'LINEグループ作成日', '改修', '2.2.334', NOW()),
  ('master_data', 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0', 'DB コメントは「第二面談」。⚠️ 注文では使わない（第二面談は 01JSENACS…）。① core/kpi.php の KPI_MD_NEXT_IV だけがこれを見ている', '改修', '2.2.334', NOW()),
  ('master_data', 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR', '事前審査日', '改修', '2.2.334', NOW()),
  ('master_data', 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG', '物件案内日。⚠️ 注文では使わない（入力ほぼ無し）', '改修', '2.2.334', NOW()),
  ('master_data', 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW', '2回目以降面談（PGクラウドの項目）。⚠️ 注文では使わない', '改修', '2.2.334', NOW()),
  ('master_data', 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA', '第二面談日（商談ステップの「2回目以降面談」）。⚠️ DB コメントは「※次回アポ」だが運用は第二面談', '改修', '2.2.334', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG', '契約日', '改修', '2.2.334', NOW()),
  ('master_data', 'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22', '0次接客日', '改修', '2.2.334', NOW()),
  ('master_data', 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV', '（推定）PGクラウドの工程の日付。注文ではほぼ空で使っていない（建売では現金確認、中古では2回目以降物件案内／査定アポ）', '推論', '2.2.334', NOW()),
  ('master_data', 'introduction_person_name', '紹介者の名前', '推論', '2.2.334', NOW()),
  ('master_data', 'introduction_person_category', '紹介者の区分（オーナー様 / SUUMOカウンター / 社員 / 協力業者 など）', '改修', '2.2.334', NOW()),
  ('master_data', 'introduction_date', '紹介日', '推論', '2.2.334', NOW()),
  ('master_data', 'created_by_name', 'PGクラウドでの作成者', '推論', '2.2.334', NOW()),
  ('master_data', 'updated_by_name', 'PGクラウドでの最終更新者', '推論', '2.2.334', NOW()),
  ('master_data', 'created_at', 'PGクラウドでの作成日時', '推論', '2.2.334', NOW()),
  ('master_data', 'updated_at', 'PGクラウドでの最終更新日時。⚠️ Dashboard で直しても変わらない', '推論', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_preferred_method_of_contact', '希望の連絡方法', '推論', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_preferred_contact_time', '希望の連絡時間帯', '推論', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_holiday_list', '休日', '推論', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_commute', '通勤手段・時間', '推論', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_homecoming_time', '帰宅時間', '推論', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_parents_place_info', '実家の場所', '推論', '2.2.334', NOW()),
  ('master_data', 'email_subscription_status', 'メール配信の状態（購読中 / 購読停止 / 契約後購読）。PGクラウド由来', '推論', '2.2.334', NOW()),
  ('master_data', 'monthly_repayment_amount', '月々支払予算', '改修', '2.2.334', NOW()),
  ('master_data', 'self_budget', '自己資金', '改修', '2.2.334', NOW()),
  ('master_data', 'budget_reason', '予算の根拠', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_purchase_date_reason', '購入希望時期の理由', '推論', '2.2.334', NOW()),
  ('master_data', 'current_loan_balance', '負債総額（現在の借入残高）', '改修', '2.2.334', NOW()),
  ('master_data', 'current_monthly_repayment_amount', '現在の月々返済額', '推論', '2.2.334', NOW()),
  ('master_data', 'house_hunting_motivation', '建築動機（チェックボックスの値をカンマ区切り）', '改修', '2.2.334', NOW()),
  ('master_data', 'discovered_reason_name', '当社を知ったきっかけ（PGクラウド由来）', '推論', '2.2.334', NOW()),
  ('master_data', 'inquiry_reason', '問い合せのきっかけ（チェックボックスの値をカンマ区切り）', '改修', '2.2.334', NOW()),
  ('master_data', 'desired_property_category2', '希望物件種別②', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_elementary_school1', '希望小学校区①', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_elementary_school2', '希望小学校区②', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_elementary_school3', '希望小学校区③', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_junior_high_school1', '希望中学校区①', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_junior_high_school2', '希望中学校区②', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_junior_high_school3', '希望中学校区③', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_land_area', '希望土地面積', '改修', '2.2.334', NOW()),
  ('master_data', 'desired_occupancy_area', '希望延床面積', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_area1_postal_code', '希望エリア①の郵便番号', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_area1_address', '希望エリア①', '改修', '2.2.334', NOW()),
  ('master_data', 'desired_area2_postal_code', '希望エリア②の郵便番号', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_area2_address', '希望エリア②', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_area3_postal_code', '希望エリア③の郵便番号', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_area3_address', '希望エリア③', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_nearby_station1_line_name', '希望最寄り駅①の路線', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_nearby_station1_name', '希望最寄り駅①', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_nearby_station1_distance', '希望最寄り駅①からの距離', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_nearby_station2_line_name', '希望最寄り駅②の路線', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_nearby_station2_name', '希望最寄り駅②', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_nearby_station2_distance', '希望最寄り駅②からの距離', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_nearby_station3_line_name', '希望最寄り駅③の路線', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_nearby_station3_name', '希望最寄り駅③', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_nearby_station3_distance', '希望最寄り駅③からの距離', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_area_reason', '希望エリアの理由', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_floor', '希望の階数', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_layout_rooms_number', '希望の部屋数', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_layout_rooms_arrangement', '希望の間取り', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_parking_number', '希望の駐車台数', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_age_of_construction_max', '希望の築年数の上限', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_has_solar_power', '太陽光の希望（有 / 無）', '改修', '2.2.334', NOW()),
  ('master_data', 'planned_construction_site', '建設予定地（入居希望地①）', '改修', '2.2.334', NOW()),
  ('master_data', 'contracted_property_id', '（推定）契約した物件のID。ほぼ空', '推論', '2.2.334', NOW()),
  ('master_data', 'contract_land_application_date', 'DB コメントは「※リフォーム粗利見込」（中古の表と共通のコメント）。（推定）注文では土地申込日。ほぼ空', '改修', '2.2.334', NOW()),
  ('master_data', 'contract_building_application_date', 'DB コメントは「※仲介粗利見込」（中古の表と共通のコメント）。（推定）注文では建物申込日。ほぼ空', '改修', '2.2.334', NOW()),
  ('master_data', 'contract_planned_date', '（推定）契約予定日。⚠️ 文字列 "undefined" が多数入っている（画面の不具合の名残）', '推論', '2.2.334', NOW()),
  ('master_data', 'contract_land_agreement_date', '土地の契約日', '推論', '2.2.334', NOW()),
  ('master_data', 'contract_building_agreement_date', '建物の契約日', '推論', '2.2.334', NOW()),
  ('master_data', 'contract_application_fee_planned_date', '申込金の入金予定日', '推論', '2.2.334', NOW()),
  ('master_data', 'contract_payment_planned_date', '入金予定日', '推論', '2.2.334', NOW()),
  ('master_data', 'contraction_contract_price', '契約金額（会社実績の中古では粗利額として読む）', '改修', '2.2.334', NOW()),
  ('master_data', 'contraction_estimate_number', '契約時の見積番号', '推論', '2.2.334', NOW()),
  ('master_data', 'contraction_funding_plan_number', '契約時の資金計画番号', '推論', '2.2.334', NOW()),
  ('master_data', 'contraction_purchase_order_issued_date', '契約時の発注日', '推論', '2.2.334', NOW()),
  ('master_data', 'additional_contraction_contract_price', '追加契約の金額', '推論', '2.2.334', NOW()),
  ('master_data', 'additional_contraction_estimate_number', '追加契約の見積番号', '推論', '2.2.334', NOW()),
  ('master_data', 'additional_contraction_funding_plan_number', '追加契約の資金計画番号', '推論', '2.2.334', NOW()),
  ('master_data', 'additional_contraction_purchase_order_issued_date', '追加契約の発注日', '推論', '2.2.334', NOW()),
  ('master_data', 'handover_contract_price', '引渡時の金額', '推論', '2.2.334', NOW()),
  ('master_data', 'handover_estimate_number', '引渡時の見積番号', '推論', '2.2.334', NOW()),
  ('master_data', 'handover_funding_plan_number', '引渡時の資金計画番号', '推論', '2.2.334', NOW()),
  ('master_data', 'handover_purchase_order_issued_date', '引渡時の発注日', '推論', '2.2.334', NOW()),
  ('master_data', 'customer_mortgage_examinations_status', '住宅ローン審査の状態', '推論', '2.2.334', NOW()),
  ('master_data', 'customer_mortgage_examinations_application_date', '住宅ローン審査の申込日', '推論', '2.2.334', NOW()),
  ('master_data', 'customer_mortgage_examinations_proposal_date', '住宅ローン審査の提案日', '推論', '2.2.334', NOW()),
  ('master_data', 'customer_mortgage_examinations_bank_name', '審査の金融機関', '推論', '2.2.334', NOW()),
  ('master_data', 'customer_mortgage_examinations_desired_loan_amount', '希望借入額', '推論', '2.2.334', NOW()),
  ('master_data', 'memo_developer_application_company', 'メモ（開発申請の会社）', '推論', '2.2.334', NOW()),
  ('master_data', 'memo_lawyer', 'メモ（司法書士）', '推論', '2.2.334', NOW()),
  ('master_data', 'memo_fire_insurance', 'メモ（火災保険）', '推論', '2.2.334', NOW()),
  ('master_data', 'memo_site_survey', 'メモ（現地調査）', '推論', '2.2.334', NOW()),
  ('master_data', 'memo_ground_survey', 'メモ（地盤調査）', '推論', '2.2.334', NOW()),
  ('master_data', 'memo_other_related_person', '架電用メモ（列名は「その他関係者メモ」だが架電のメモとして使う）', '改修', '2.2.334', NOW()),
  ('master_data', 'competitor_lost_contract_date', '解約発生日', '改修', '2.2.334', NOW()),
  ('master_data', 'competitors_text', '競合リスト（検討中の他社）', '改修', '2.2.334', NOW()),
  ('master_data', 'competitor_name', '競合負けの相手（契約した他社）', '改修', '2.2.334', NOW()),
  ('master_data', 'competitor', '（推定）PGクラウドの競合。ほぼ空', '推論', '2.2.334', NOW()),
  ('master_data', 'competitor_lost_contract_reason', '失注（競合負け）の理由', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_desired_floor', '新築計画（新築平屋 / 新築2階建て / 建て替え… など）', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_desired_period', '入居時期', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_desired_estate', '土地の状況', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_desired_order', '（推定）注文住宅を選ぶ理由など。ほぼ空（建築動機と同じ選択肢の値が少し入っている）', '推論', '2.2.334', NOW()),
  ('master_data', 'call_status', '架電状況（call_status 表の status。未通電 / 継続 / 架電停止 / 来場アポ など）', '改修', '2.2.334', NOW()),
  ('master_data', 'khg_id', '（推定）KHG の会員・反響の番号。4〜6桁の数字が入る', '推論', '2.2.334', NOW()),
  ('master_data', 'desired_pref', '希望の県。全件空', '推論', '2.2.334', NOW()),
  ('master_data', 'show_dashboard', '1 = 表示 / 0 = ゴミ箱（顧客DB の trash）。集計は 1 だけを数える', '改修', '2.2.334', NOW()),
  ('master_data', 'rank_period', 'ランクの見込み時期（契約見込み月。例 2026/12）', '改修', '2.2.334', NOW()),
  ('master_data', 'step_migration_item_catalog', '資料送付日（商談ステップ「資料送付」）', '改修', '2.2.334', NOW()),
  ('master_data', 'hp_campaign', 'HP のキャンペーン名（キャンペーンフォームからの反響。入っていれば HP 反響として数える）', '改修', '2.2.334', NOW()),
  ('master_data', 'reserved_interview', '来場予約日（未来場・来場キャンセルの判定に使う）', '改修', '2.2.334', NOW()),
  ('master_data', 'cancel_status', '来場キャンセルの理由（不明 / 0次面談でお断り / 急用 など）', '改修', '2.2.334', NOW()),
  ('master_data', 'k_snap', 'K-SNAP の登録コード（information_k-snap.php が k-snap_customer と一緒に入れる）。⚠️ 値を外に出さない', '改修', '2.2.334', NOW()),
  ('master_data', 'rank_steps', 'ランクの判定項目（事前審査提出・LINE等で連絡可 などのチェック。JSON 配列の文字列）', '改修', '2.2.334', NOW()),
  ('master_data', 'lat_lng', '住所から取った緯度経度（customer_address.php が入れる。取れないときは「取得不可」）。地図画面で使う', '改修', '2.2.334', NOW()),
  ('master_data', 'ice_world', 'ぶるぶるアイスワールドの利用予約日時（calendar/IceWorld.tsx、① ice_world.php）', '改修', '2.2.334', NOW()),
  ('master_data', 'call_log', '架電回数（数値の文字列）。⚠️ 架電の記録そのものは call_sheet.call_log', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_name_2', '氏名②', '改修', '2.2.334', NOW()),
  ('master_data', 'customer_contacts_name_kana_2', 'ふりがな②', '改修', '2.2.334', NOW()),
  ('master_data', 'planned_construction_site_2', '入居希望地②。注文では全件 NULL（建売・中古の表と同じ形にするための列）', '推論', '2.2.334', NOW()),
  ('master_data', 'planned_construction_site_3', '入居希望地③。注文では全件 NULL', '推論', '2.2.334', NOW()),
  ('master_data', 'sales_promotion_name_2', '販促媒体②。注文では全件 NULL', '推論', '2.2.334', NOW()),
  ('master_data', 'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y', 'DB コメントは中古の「2回目以降物件案内」。注文では全件 NULL', '推論', '2.2.334', NOW()),
  ('master_data', 'hotlead_id', 'ホットロード用ID', '改修', '2.2.334', NOW()),
  ('master_data', 'competitor_win_reason', '勝因。契約済みのとき必須', '改修', '2.2.334', NOW()),
  ('master_data', 'competitor_price_gap', '競合との価格差（万円）。入力値そのまま。契約済み=任意／失注=必須', '改修', '2.2.334', NOW()),
  ('master_data', 'competitor_sales_person', '競合の営業担当。任意', '改修', '2.2.334', NOW()),
  ('master_data', 'competitor_countermeasure', '今後の対策。競合負けのとき必須', '改修', '2.2.334', NOW()),
  ('master_data', 'competitor_campaign', '他社のキャンペーン。任意', '改修', '2.2.334', NOW()),
  ('master_data', 'memo_marketing', 'マーケ用メモ欄。面談シートの上部から入力する（架電用メモとは別）', '改修', '2.2.334', NOW()),
  ('master_data', 'next_action_date', '次回アクション日（商談ステップの最新の予定日。v2.2.175〜。毎日の行動で使う）', '改修', '2.2.334', NOW()),
  ('master_data', 'delete_dashboard', '1 = 個人情報削除で削除済み（v2.2.229）。顧客DB に出さない。⚠️ show_dashboard（ゴミ箱）とは別', '改修', '2.2.334', NOW()),
  ('master_data', 'portal_flag', 'ポータルサイトからの反響なら1（v2.2.281）', '改修', '2.2.334', NOW()),
  ('master_data', 'portal_site', 'ポータルサイト名（SUUMO など。v2.2.281）', '改修', '2.2.334', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- before_survey：事前アンケートの回答
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('before_survey', '事前アンケートの回答', 'order', '来場予約のあとにお客様が答える事前アンケート（khg-marketing.info/survey_<ブランド>/）。1行＝1回答。
書くのは ② before_survey_entry（v2.2.207〜。認証なし。ブラウザから ② へ直接送り、あわせて通知メールを出す）。同期サービス（projects/sync）が反響と突き合わせて顧客へ取り込み、inquiry_update:before_survey で sync = 1 にする。
⚠️ 列のコメントはアンケートの設問の文そのもの。', '改修', '2.2.334', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'before_survey' AND column_name NOT IN ('id', 'sync', 'brand', 'dateStr', 'name', 'considerationStart', 'desiredMoveIn', 'visitedCompanies', 'reasonForConsidering', 'reasonOther', 'futurePlan', 'futureOther', 'desiredSize', 'desiredLayout', 'priorityItem', 'expectedResidents', 'totalBudget', 'monthlyRepayment', 'annualIncome', 'yearsOfService', 'otherIncomePerson', 'otherAnnualIncome', 'ownFunds', 'otherLoans', 'thingsToDo', 'thingsToDoOther', 'housingType', 'housingTypeOther', 'landArea', 'referrerName', 'emailAddress');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('before_survey', 'id', '連番（自動採番）。sync からは sbid という名前で届く', '改修', '2.2.334', NOW()),
  ('before_survey', 'sync', '0 = 未同期・1 = 同期済み（sync の inquiry_update:before_survey が 1 にする）', '改修', '2.2.334', NOW()),
  ('before_survey', 'brand', 'ブランド（KH / DJH / なごみ / FH / PGH / JH / 2L）。反響の brand と突き合わせる', '改修', '2.2.334', NOW()),
  ('before_survey', 'dateStr', '回答日（yyyy/MM/dd・日本時間）', '改修', '2.2.334', NOW()),
  ('before_survey', 'name', 'お名前(漢字)', '改修', '2.2.334', NOW()),
  ('before_survey', 'considerationStart', '新しいお住まいについて、いつ頃からご検討を始められたか教えてください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'desiredMoveIn', 'ご入居希望時期を教えてください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'visitedCompanies', '今まで何社の住宅会社様へご訪問されたか教えてください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'reasonForConsidering', '新しいお住まいをご検討される理由を教えてください。(複数選択可)', '改修', '2.2.334', NOW()),
  ('before_survey', 'reasonOther', '（ご検討の理由で「その他」を選択された方）内容をご記入ください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'futurePlan', '今後の行動予定について教えてください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'futureOther', '（今後の行動予定で「その他」を選択された方）内容をご記入ください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'desiredSize', 'お家の広さはどのくらいをご希望か教えてください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'desiredLayout', 'ご希望の間取りを教えてください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'priorityItem', '重視している項目を教えてください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'expectedResidents', 'ご入居予定の人数を教えてください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'totalBudget', 'おうちづくりの総予算を教えてください。⚠️ v2.2.334 受付のときに、同じメールの反響（inquiry_customer.budget）と顧客DB（master_data.budget）の空いている欄に入れる（② beforeSurvey/budgetLink.ts）', '改修', '2.2.334', NOW()),
  ('before_survey', 'monthlyRepayment', 'ご希望の月々の返済額を教えてください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'annualIncome', '前年度の年収を教えてください。⚠️ v2.2.334 受付のときに、同じメールの反響（inquiry_customer.annual_income）と顧客DB（master_data.customer_contacts_annual_income）の空いている欄に入れる', '改修', '2.2.334', NOW()),
  ('before_survey', 'yearsOfService', '勤続年数を教えてください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'otherIncomePerson', 'その他、ご年収がある方がいらっしゃるか教えてください。(複数選択可)', '改修', '2.2.334', NOW()),
  ('before_survey', 'otherAnnualIncome', 'ご年収がある方のご年収を教えてください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'ownFunds', '自己資金でのお支払いのご予定があるか教えてください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'otherLoans', 'その他ローンがございましたら教えてください。(複数選択可)', '改修', '2.2.334', NOW()),
  ('before_survey', 'thingsToDo', 'ご来場日は何をご希望ですか？(複数選択可)', '改修', '2.2.334', NOW()),
  ('before_survey', 'thingsToDoOther', '（ご来場日のご希望で「その他」を選択された方）内容をご記入ください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'housingType', 'どのような新しいお住いをご希望ですか？(複数選択可)', '改修', '2.2.334', NOW()),
  ('before_survey', 'housingTypeOther', '（お住まいのご希望で「その他」を選択された方）内容をご記入ください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'landArea', 'ご希望の土地のエリアを教えてください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'referrerName', 'ご紹介者さま(公式アンバサダー含む)がいる場合はご紹介者さまの氏名をご記入ください。', '改修', '2.2.334', NOW()),
  ('before_survey', 'emailAddress', 'メールアドレス', '改修', '2.2.334', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- homes_db：HOME'S 反響の取り込み元（注文住宅）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('homes_db', 'HOME''S 反響の取り込み元（注文住宅）', 'order', 'LIFULL HOME''S（注文住宅。KH・DJH・JH・PG HOUSE）の反響の生データ。1行が1件の問合せ、または1件の来場予約。
sync の runHomesOrder.ts が「問合せメール一覧」と「来場予約一覧」の CSV を落とし、① の request homes_db_order（handlers/homes_db_order.php）へ500件ずつ送る。
同じ処理で反響一覧（inquiry_customer）に行を足す（portal/homes_order.php。媒体 HOME''S）。inquiry_id は問合せが `homes<番号>`、来場予約が `homes_reserve<番号>`。
⚠️ 鍵は id_homes だが UNIQUE キーは無い。PHP が既にある番号を SELECT してから入れる（core/bulk_upsert.php）。
⚠️ 来場予約の行は、問合せと同じ列に違う意味の値が入る（income_homes＝来場先、age_homes＝問合せ種別）。', '改修', '2.2.334', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'homes_db' AND column_name NOT IN ('id', 'id_homes', 'name_homes', 'kana_homes', 'zip_homes', 'address_homes', 'mail_homes', 'phone_homes', 'period_homes', 'estate_homes', 'status_homes', 'budget_detail_homes', 'income_homes', 'age_homes', 'place_homes', 'shop_homes', 'date_homes');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('homes_db', 'id', '連番（自動採番）', '改修', '2.2.334', NOW()),
  ('homes_db', 'id_homes', '問合せ番号。来場予約は `reserve_` ＋来場予約問合せ番号（問合せと番号が重なるため）', '改修', '2.2.334', NOW()),
  ('homes_db', 'name_homes', '氏名（半角スペースで姓と名に分けて反響一覧に入れる）', '改修', '2.2.334', NOW()),
  ('homes_db', 'kana_homes', 'シメイ（カナ）。来場予約には無い', '改修', '2.2.334', NOW()),
  ('homes_db', 'zip_homes', '郵便番号', '改修', '2.2.334', NOW()),
  ('homes_db', 'address_homes', '住所', '改修', '2.2.334', NOW()),
  ('homes_db', 'mail_homes', 'メールアドレス', '改修', '2.2.334', NOW()),
  ('homes_db', 'phone_homes', '電話番号', '改修', '2.2.334', NOW()),
  ('homes_db', 'period_homes', '建設予定時期。来場予約には無い', '改修', '2.2.334', NOW()),
  ('homes_db', 'estate_homes', '土地所有の有無', '改修', '2.2.334', NOW()),
  ('homes_db', 'status_homes', '現在の検討状況', '改修', '2.2.334', NOW()),
  ('homes_db', 'budget_detail_homes', '建築予算。⚠️ v2.2.334 取込のときに反響（inquiry_customer.budget）へ回答のまま入れる', '改修', '2.2.334', NOW()),
  ('homes_db', 'income_homes', '世帯年収。⚠️ 来場予約の行では「来場先」。⚠️ v2.2.334 取込のときに反響（inquiry_customer.annual_income）へ回答のまま入れる（「来場先」は数字が無いので入れない）', '改修', '2.2.334', NOW()),
  ('homes_db', 'age_homes', '年齢。⚠️ 来場予約の行では「問合せ種別」', '改修', '2.2.334', NOW()),
  ('homes_db', 'place_homes', '建築予定地（市区町村）。店舗判定の第1優先。反響一覧の area に入る', '改修', '2.2.334', NOW()),
  ('homes_db', 'shop_homes', '取り込んだアカウントのブランド（KH / DJH / JH / PG HOUSE）。店舗名ではない', '改修', '2.2.334', NOW()),
  ('homes_db', 'date_homes', '問合せ日時（反響一覧の inquiry_date は空白の前の日付だけ）', '改修', '2.2.334', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- suumo_db：SUUMO 反響の取り込み元（注文住宅）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('suumo_db', 'SUUMO 反響の取り込み元（注文住宅）', 'order', 'SUUMO（注文住宅。KH・DJH・Nagomi）の資料請求の生データ。1行が1件の資料請求（依頼番号）。
sync の runSuumoOrder.ts が SUUMO の管理画面から CSV を落とし、① の request suumo_db_order（handlers/suumo_db_order.php）へ500件ずつ送る。
同じ処理で反響一覧（inquiry_customer）に `suumo<依頼番号>` の行を足す（portal/suumo_order.php。媒体 SUUMO）。
⚠️ 鍵は id_suumo だが UNIQUE キーは無い。PHP が既にある依頼番号を SELECT してから入れる（core/bulk_upsert.php）。
⚠️ 毎回「前月1日から」の全件が送られてくるので、平常時は skipped が多いのが正常。
画面から直接は読まない（反響一覧は inquiry_customer を読む）。', '改修', '2.2.334', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'suumo_db' AND column_name NOT IN ('id', 'date_suumo', 'id_suumo', 'sei_suumo', 'mei_suumo', 'sei_kana_suumo', 'mei_kana_suumo', 'age_suumo', 'zip_suumo', 'address1_suumo', 'address2_suumo', 'address3_suumo', 'mail_suumo', 'phone_suumo', 'period_suumo', 'budget_suumo', 'shop_suumo', 'place_suumo', 'duplicate_suumo', 'result');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('suumo_db', 'id', '連番（自動採番）', '改修', '2.2.334', NOW()),
  ('suumo_db', 'date_suumo', '資料請求日（YYYY/MM/DD。CSV の「.」を「/」に直して入れる）', '改修', '2.2.334', NOW()),
  ('suumo_db', 'id_suumo', '依頼番号（SUUMO 側の番号）。反響一覧の inquiry_id は `suumo` ＋この値', '改修', '2.2.334', NOW()),
  ('suumo_db', 'sei_suumo', '氏名の姓（漢字）', '改修', '2.2.334', NOW()),
  ('suumo_db', 'mei_suumo', '氏名の名（漢字）', '改修', '2.2.334', NOW()),
  ('suumo_db', 'sei_kana_suumo', '氏名の姓（フリガナ）', '改修', '2.2.334', NOW()),
  ('suumo_db', 'mei_kana_suumo', '氏名の名（フリガナ）', '改修', '2.2.334', NOW()),
  ('suumo_db', 'age_suumo', '年齢', '改修', '2.2.334', NOW()),
  ('suumo_db', 'zip_suumo', '郵便番号（反響一覧には入れない）', '改修', '2.2.334', NOW()),
  ('suumo_db', 'address1_suumo', '住所1', '改修', '2.2.334', NOW()),
  ('suumo_db', 'address2_suumo', '住所2（反響一覧には使わない）', '改修', '2.2.334', NOW()),
  ('suumo_db', 'address3_suumo', '住所3。建設予定地で店舗が決まらないとき、店舗判定に使う', '改修', '2.2.334', NOW()),
  ('suumo_db', 'mail_suumo', 'メールアドレス', '改修', '2.2.334', NOW()),
  ('suumo_db', 'phone_suumo', '電話番号', '改修', '2.2.334', NOW()),
  ('suumo_db', 'period_suumo', '建築予定時期', '改修', '2.2.334', NOW()),
  ('suumo_db', 'budget_suumo', '予算（土地予算を除く）。⚠️ v2.2.334 取込のときに反響（inquiry_customer.budget）へ回答のまま入れる（住所などが入った行は入れない）', '改修', '2.2.334', NOW()),
  ('suumo_db', 'shop_suumo', '取り込んだアカウントのブランド（KH / DJH / Nagomi）。店舗名ではない', '改修', '2.2.334', NOW()),
  ('suumo_db', 'place_suumo', '建設予定地（名称）。店舗判定の第1優先。反響一覧の area に入る', '改修', '2.2.334', NOW()),
  ('suumo_db', 'duplicate_suumo', '重複の印（運用側で更新。取り込みでは触らない）', '改修', '2.2.334', NOW()),
  ('suumo_db', 'result', '結果（例「来場済み」。運用側で更新。取り込みでは触らない）', '改修', '2.2.334', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- townlife_db：タウンライフ 反響の取り込み元（注文住宅）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('townlife_db', 'タウンライフ 反響の取り込み元（注文住宅）', 'order', 'タウンライフ家づくり（注文住宅。KH・DJH・Nagomi・PG HOUSE・JH）の反響の生データ。1行が1件の問い合わせ（問い合わせID）。
sync の runTownlifeOrder.ts が管理画面の CSV を落とし（「取消処理されました」の行は除く）、① の request townlife_db_order（handlers/townlife_db_order.php）へ500件ずつ送る。
同じ処理で反響一覧（inquiry_customer）に `townlife<問い合わせID>` の行を足す（portal/townlife_order.php。媒体 タウンライフ）。
⚠️ 鍵は id_townlife だが UNIQUE キーは無い。PHP が既にある ID を SELECT してから入れる（core/bulk_upsert.php）。
⚠️ 列はすべて text。⚠️ 住所・電話・郵便番号は CSV の Excel の数式記号（="…"）を外してから入れる。', '改修', '2.2.334', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'townlife_db' AND column_name NOT IN ('id', 'id_townlife', 'name_townlife', 'kana_townlife', 'age_townlife', 'zip_townlife', 'pref_townlife', 'city_townlife', 'address_townlife', 'mail_townlife', 'phone_townlife', 'place_townlife', 'place_detail_townlife', 'floor_townlife', 'adult_townlife', 'child_townlife', 'ldk_townlife', 'budget_townlife', 'large_townlife', 'budget_estate_townlife', 'demand_estate_townlife', 'image_townlife', 'demand_house_townlife', 'note_townlife', 'response_date_townlife', 'shop_townlife', 'status_townlife', 'duplicate');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('townlife_db', 'id', '連番（自動採番）', '改修', '2.2.334', NOW()),
  ('townlife_db', 'id_townlife', '問い合わせID。反響一覧の inquiry_id は `townlife` ＋この値', '改修', '2.2.334', NOW()),
  ('townlife_db', 'name_townlife', '顧客氏名（全角スペースで姓と名に分けて反響一覧に入れる）', '改修', '2.2.334', NOW()),
  ('townlife_db', 'kana_townlife', 'ふりがな', '改修', '2.2.334', NOW()),
  ('townlife_db', 'age_townlife', '年齢', '改修', '2.2.334', NOW()),
  ('townlife_db', 'zip_townlife', '郵便番号', '改修', '2.2.334', NOW()),
  ('townlife_db', 'pref_townlife', '住所都道府県', '改修', '2.2.334', NOW()),
  ('townlife_db', 'city_townlife', '住所市区町村。建設予定地詳細で店舗が決まらないとき、店舗判定に使う', '改修', '2.2.334', NOW()),
  ('townlife_db', 'address_townlife', '住所詳細', '改修', '2.2.334', NOW()),
  ('townlife_db', 'mail_townlife', 'メールアドレス', '改修', '2.2.334', NOW()),
  ('townlife_db', 'phone_townlife', '電話番号', '改修', '2.2.334', NOW()),
  ('townlife_db', 'place_townlife', '建設予定地', '改修', '2.2.334', NOW()),
  ('townlife_db', 'place_detail_townlife', '建設予定地詳細。店舗判定の第1優先。反響一覧の area に入る', '改修', '2.2.334', NOW()),
  ('townlife_db', 'floor_townlife', '希望階数', '改修', '2.2.334', NOW()),
  ('townlife_db', 'adult_townlife', '予定人数（大人）', '改修', '2.2.334', NOW()),
  ('townlife_db', 'child_townlife', '予定人数（子ども）', '改修', '2.2.334', NOW()),
  ('townlife_db', 'ldk_townlife', '間取り（LDK）', '改修', '2.2.334', NOW()),
  ('townlife_db', 'budget_townlife', '建物予算。⚠️ v2.2.334 取込のときに反響（inquiry_customer.budget）へ回答のまま入れる（「未定」は入れない）', '改修', '2.2.334', NOW()),
  ('townlife_db', 'large_townlife', '土地の大きさ', '改修', '2.2.334', NOW()),
  ('townlife_db', 'budget_estate_townlife', '土地予算', '改修', '2.2.334', NOW()),
  ('townlife_db', 'demand_estate_townlife', '土地に関するご希望', '改修', '2.2.334', NOW()),
  ('townlife_db', 'image_townlife', '敷地図・土地図面等の添付', '改修', '2.2.334', NOW()),
  ('townlife_db', 'demand_house_townlife', '家のこだわり', '改修', '2.2.334', NOW()),
  ('townlife_db', 'note_townlife', 'その他', '改修', '2.2.334', NOW()),
  ('townlife_db', 'response_date_townlife', 'お問合せ日時（反響一覧の反響日になる）', '改修', '2.2.334', NOW()),
  ('townlife_db', 'shop_townlife', '取り込んだアカウントのブランド（KH / DJH / Nagomi / PG HOUSE / JH など）。店舗名ではない', '改修', '2.2.334', NOW()),
  ('townlife_db', 'status_townlife', '状況（タウンライフ上の確認状況。例「未読」「<日時>確認済み」）', '改修', '2.2.334', NOW()),
  ('townlife_db', 'duplicate', '他の媒体からの重複の印。同じメール・同じブランドでタウンライフ以外の反響が反響一覧にあると、取り込みのときに記録する（portalTownlifeMarkDuplicates）', '改修', '2.2.334', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);

-- (append334: bk/guide334.sql)
-- ---------------------------------------------------------------
-- 業務ガイドの記事（2本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- common/screen-115.md：チームサマリー（注文・建売）
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'チームサマリー（注文・建売）';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('チームサマリー（注文・建売）', 'common', '画面の使い方', '課・店舗・期間を選んで、販促媒体ごと・キャンペーンごと・月ごと・担当者ごとの歩留まりと、お客様のペルソナ（年代・総予算・年収・重視項目）ごとの歩留まりを1画面で見る。', '左のメニュー「チームサマリー」（注文営業・建売営業）。課・店舗のチームの成績を、1つの画面でまとめて見るための画面です。

[[画面:チームサマリー（注文・建売）]]

## 上の選択
- **課**：「全体」か課を選びます
- **店舗**：課を選ぶと、その課の店舗だけが出ます
- **期間**：開始月と終了月。はじめは今の期（6月〜翌5月）です。「今の期に戻す」で戻ります
- 選んだ条件はブラウザのアドレスに残ります。再読み込みしても、アドレスを送った相手も、同じ条件で開きます

> 注意：表やグラフは、読み込みが終わったものから順に出ます。読み込み中の場所には「データ取得中…」と出ます。

## 画面の動かし方
- 上のタイトル・選択・部品のボタンは動きません。その下の表やグラフだけがスクロールします
- 部品のボタン（販促媒体ごと・月ごとの実績と達成率・キャンペーンごと・担当者ごと・顧客ペルソナ）を押すと、その部品へ移ります
- 今見ている部品のボタンは青くなります

## 表の並べ替え
- 並べ替えられる見出しには「⇅」が付いています
- 見出しを押すと「▼」で多い順・高い順に、もう一度押すと「▲」で少ない順・低い順になります。名前の列（販促媒体・キャンペーン・担当者）は、はじめに押すと「▲」（あいうえお順）です
- 来場率・次アポ率・契約率でも並べ替えられます。歩留まりの良い媒体・悪い媒体を探すときに使います
- はじめは総反響の多い順です（担当者ごとは契約の多い順）
- 合計の行はいつもいちばん上にあり、下へスクロールしても見出しのすぐ下に残ります

## 数え方
- **実績日起算**：その期間に、その工程（来場・次アポ・契約）に進んだ人を数えます。「販促媒体別反響推移」と同じ数え方です
- **反響日起算**：その期間に反響したお客様が、その後どこまで進んだかを数えます。単価（反響単価・来場単価など）だけがこの数え方で、「顧客分析」と同じです
- 率（来場率・次アポ率・契約率）の分母は、どれも総反響です
- 実績日起算なので、期間より前に反響した人が期間中に来場すると、来場率が100%を超えることがあります

## 販促媒体ごと
総反響・来場・次アポ・契約と、その率、広告費と単価（反響単価・来場単価・次アポ単価・契約単価）が出ます。いちばん上の行が合計です。
- 見出しを押すと並べ替えます（上の「表の並べ替え」）
- 販促媒体の名前は「顧客分析」と同じまとめ方です

> 注意：建売の次アポ単価は「―」です（建売の「顧客分析」に次アポが無いため）。

## 月ごとの実績と達成率
月ごとの総反響・来場・次アポ・契約の縦棒と、達成率の折れ線（右の目盛り）が出ます。
- 契約と契約目標は「全社報告用フォーマット」と同じ数え方です。建売は仲介契約も契約に入ります
- **達成率**＝契約÷契約目標。目標の無い月は折れ線が出ません
- グラフの上に、期間の契約・目標・達成率の合計が出ます

## キャンペーンごと
キャンペーン（ホームページの反響のキャンペーン名）ごとの総反響・来場・次アポ・契約と率です。キャンペーンの入っていないお客様は「（キャンペーンなし）」にまとまります。

## 担当者ごと（月別）
担当者ごとに、月ごとの来場・次アポ・契約の数が出ます。商談記録（顧客情報の「商談ステップ」）の日付で数えます。
- 来場＝初回面談、次アポ＝2回目以降面談、契約＝契約（建売は自社契約・仲介契約）
- 記録に担当者が入っていないときは、そのお客様の担当営業として数えます
- 課か店舗を選ぶと出ます。「全体」のときは「全体で表示する」を押すと出ます（人数が多いため）
- 出るのは、全社報告用フォーマットに出す営業のうち、その年度（終了月の年度。6月から翌年度）に選んだ課・店舗に所属している人です。その期間に記録が無い人も「0」で出ます
- 「◯◯店 管理」など、営業の一覧にいない名前の記録は出ません
- はじめは役職の順（常務・部長・課長・課長代理・店長・店長代理・一般…）、同じ役職の中は社員番号の順です。見出しを押すと、その数の順に並べ替えます（上の「表の並べ替え」）

> 要確認：出てほしい営業が出ないときは、ヘッダーの「システム管理 → スタッフ」で、その年度の行の所属店舗と「全社報告に出す」を確かめてください。

## 顧客ペルソナ
お客様の **年代（反響時の年齢）・総予算・年収・重視項目** ごとに、総反響・来場・次アポ・契約と率が出ます。表の見出しは「顧客の年代」「顧客の総予算」「顧客の年収」「顧客の重視項目」です（担当者の数字ではなく、お客様の答えで分けています）。
- 横の棒は、薄い棒が総反響、その上に来場・次アポ・契約を濃い色で重ねています。右の数字は契約率です
- 契約率がいちばん高い区切りには「契約率トップ」の札が付きます（総反響が10件未満の区切りと「未入力」は除きます）
- 年代は5歳ずつ（20〜24歳…）、総予算は500万円ずつ（1,500〜1,999万円…）、年収は100万円ずつ（300〜399万円…）です
- 入っていないお客様は「未入力」にまとまります。総予算の「0万円」も未入力です

### 幅のある答え（2026年12月から）
タウンライフ・SUUMO・HOME''S・事前アンケートでは、予算や年収を「2500～3000万円」のように幅で答えてもらいます。こうした答えは、まん中の値で区切りに入れます。
- 「2500～3000万円」→ 2,750万円（2,500〜2,999万円の区切り）
- 「300万円～400万円未満」→ 350万円
- 「～2500万円」「2000万円未満」のように上だけの答えは、その上の値（2,500万円・2,000万円）
- 「4000万円以上」「5000万円～」のように下だけの答えは、その値（4,000万円・5,000万円）

> 注意：「2000万円未満」の答えは 2,000〜2,499万円の区切りに入ります。2,000万円より少し下のお客様も含まれる点に気をつけてください。

### 掛け合わせ
ペルソナの上の帯で、顧客の年代・顧客の総予算・顧客の年収・顧客の重視項目・販促媒体を選ぶと、4つの表がその条件で出し直されます。
- 例：年代で「30〜34歳」を選ぶと、総予算・年収・重視項目の表は30〜34歳のお客様だけの数になります
- その表の軸の条件は、その表では使いません（年代の表は、年代を選んでも全年代を出します）
- 表の見出しの横に、使っている条件が札で出ます。「条件を外す」で全部外れます

> 注意：建売は年齢・予算・年収・重視項目の入力が少ないため、多くが「未入力」になります。

> 注意：年齢は、生年月日から数えた反響日の時点の年齢です。生年月日が無いお客様は、フォームなどで入力された年齢から出しています（[[顧客DB]]の「年齢」）。

> 注意：予算・年収は、2026年12月から、タウンライフ・SUUMO・HOME''S・事前アンケートの答えも入るようになりました（[[顧客DB]]の「予算と年収」）。それより前の月と比べるときは、未入力の数の違いに気をつけてください。

> 要確認：数件しかない区切りの率は、たまたまの差であることがあります。会議の資料に使うときは件数も一緒に見てください。

## 関係する記事
- [[全社報告用フォーマット]]
- [[顧客DB]]
', 115, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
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
