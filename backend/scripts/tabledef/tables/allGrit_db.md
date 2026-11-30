---
table: allGrit_db
title: ALLGRIT 反響の取り込み元（注文住宅）
business: order
source: 改修
---
ALLGRIT（LINE の顧客管理。注文住宅の KH・DJH の LINE アカウント）の顧客一覧の生データ。1行が1件の LINE の友だち（リード）。
sync の runAllGrit.ts（注文と建売をまとめた処理。旧 runAllgritOrder.ts）が CSV を落とし、来店予約・資料郵送後で姓のある行だけを ① の request allgrit_db_order（handlers/allgrit_db_order.php）へ500件ずつ送る。
v2.2.314 から CSV の全項目（47 列）を保存する。見出しと列の対応は sync の ORDER_COLUMNS。
同じ処理で反響一覧（inquiry_customer）に `allgrit<id_allGrit>` の行を足す（portal/allgrit_order.php。媒体 ALLGRIT）。反響の remarks には CSV の空でない全項目を「見出し：値」で1行ずつ入れる（先頭は「お名前：姓 名」）。
v2.2.318 から、ALLGRIT の事前アンケートのメールの回答を survey_ で始まる列に入れる（反響の remarks の末尾にも足す）。
反響を顧客DBに取り込むとき（② の list:insert）、この表から性別・生年月日・予算・電話可能な時間帯・動機・希望エリアを顧客DBの空の列に入れる。
⚠️ 鍵は id_allGrit だが UNIQUE キーは無い。PHP が既にある ID を SELECT してから入れる（core/bulk_upsert.php）。
⚠️ city_allGrit2・city_allGrit3・shop_allGrit は NOT NULL で既定値が無い（列を省いた INSERT は厳密モードで落ちる）。
⚠️ 建売（かえる）の ALLGRIT はこの表ではなく request allGrit_kaeru で別に送る。

## 列
- id: 連番（自動採番）
- id_allGrit: お客様の LINE UID。DJH のアカウントの行は末尾に `DJH` を付ける（同じ人が KH・DJH の両方にいると重なるため）
- date_allGrit: LINE 登録日（YYYY/MM/DD）。⚠️ sync が取り込んだ日の日付で上書きする
- status_allGrit: リードステータス（例 来店前・来店後・資料郵送後・商談中・成約済み）
- sei_allGrit: 姓
- mei_allGrit: 名
- mail_allGrit: 連絡先メールアドレス
- phone_allGrit: 電話番号
- zip_allGrit: 郵便番号
- address1_allGrit: 住所（反響一覧の building に入る）。店舗判定の最後（第4優先）
- budget_allGrit: 予算
- pref_allGrit: 希望エリアの都道府県
- city_allGrit: 希望エリアの市区町村 第1希望。店舗判定の第3優先。顧客DBの希望エリア1に入る
- city_allGrit2: 希望エリアの市区町村 第2希望
- city_allGrit3: 希望エリアの市区町村 第3希望
- place_allGrit: 建築予定地（市区町村）。店舗判定の第1優先。⚠️ 希望エリア第1希望（city_allGrit）とは別物（2026-09-08 に追加）。⚠️ 2026-11 の CSV からこの見出しは無くなった（建築希望エリア（第1）が代わり）
- shop_allGrit: 取り込んだアカウントのブランド（KH / DJH。以前の行には KHF・KHG もある）。店舗名ではない
- kana_allGrit: フリガナ。反響一覧の姓・名のフリガナに分けて入る（v2.2.314）
- customer_no_allGrit: お客様ID（ALLGRIT の中の番号）
- type_allGrit: 種別（顧客など）
- company_allGrit: 会社名
- delivery_allGrit: 引き渡し日
- line_name_allGrit: LINE表示名
- birth_allGrit: 生年月日。顧客DBの生年月日に入る
- gender_allGrit: 性別（男性・女性・その他・無回答）。顧客DBの性別に入る（無回答は入れない）
- call_time_allGrit: 電話可能な時間帯。未入力は「 ~ 」で来る。顧客DBの連絡の希望時間帯に入る
- land_status_allGrit: 土地探しの状況（土地探しはこれから・すでに候補地がある など）。顧客DBの土地の有無（有／無）とは形が違うので備考だけに入る
- motivation_allGrit: 動機。顧客DBの住まい探しの動機に入る
- document_allGrit: 資料請求状況（未対応・郵送待ち）
- other_allGrit: その他の条件（自由記入）
- friend_status_allGrit: お友達登録状況（1＝友だち）
- friend_route_allGrit: お友達登録経路（キャンペーン・イベント名など）
- staff_allGrit: 担当者（ALLGRIT 上の担当）
- reservation_allGrit: 来店予約（1＝あり / 0＝なし）。取り込みの条件に使う
- message_allGrit: メッセージ受信（1＝あり / 0＝なし）
- owner_id_allGrit: オーナーID
- campaign_allGrit: 流入元キャンペーン
- source_medium_allGrit: 流入元媒体（paid・cpc・QR など）
- source_site_allGrit: 流入元サイト（meta・google など）
- gclid_allGrit: GoogleClickId
- mclid_allGrit: MetaClickId
- referrer_allGrit: 参照元URL
- landing_url_allGrit: 登録ページURL
- auto_source_allGrit: 流入元（自動判定）
- auto_type_allGrit: 流入区分（自動判定）
- tag_allGrit: タグ（| 区切り）
- age_allGrit: 年齢
- build_area1_allGrit: 建築希望エリア（第1）。店舗判定の第2優先。建築予定地が空のとき反響一覧のエリアに入る
- visit_place_allGrit: 来場希望場所（店舗名。例「熊本店」でブランドは付かない）。v2.2.317 から、ブランド（shop_allGrit）＋この値が店舗の一覧（注文事業・表示中）にあれば、反響一覧の店舗（inquiry_customer.shop）にする（① portal/allgrit_order.php の portalAllgritVisitShop）。店舗判定の最優先
- build_area2_allGrit: 建築希望エリア（第2）
- survey_date_allGrit: 事前アンケートの受信日時（YYYY/MM/DD HH:MM:SS）。v2.2.318 から、ALLGRIT の「ご来店前の事前アンケート」のメールを GAS（AllgritOrderSurveyMail）が読み、② の allgrit_order_survey が survey_ で始まる列に入れる。⚠️ 最も新しいアンケートの回答だけを残す（受信日時が前のメールでは上書きしない）。回答の無い項目は空（NULL）
- survey_age_allGrit: 事前アンケート：年齢
- survey_start_allGrit: 事前アンケート：検討を始めた時期
- survey_move_in_allGrit: 事前アンケート：入居希望時期
- survey_visited_allGrit: 事前アンケート：訪問した住宅会社の数
- survey_reason_allGrit: 事前アンケート：検討の理由（複数選択）
- survey_reason_other_allGrit: 事前アンケート：検討の理由（「その他」の記入）
- survey_plan_allGrit: 事前アンケート：今後の行動予定
- survey_plan_other_allGrit: 事前アンケート：今後の行動予定（「その他」の記入）
- survey_size_allGrit: 事前アンケート：希望の広さ
- survey_layout_allGrit: 事前アンケート：希望の間取り
- survey_priority_allGrit: 事前アンケート：重視している項目
- survey_residents_allGrit: 事前アンケート：入居予定の人数
- survey_budget_allGrit: 事前アンケート：家づくりの総予算
- survey_repayment_allGrit: 事前アンケート：希望の月々の返済額
- survey_income_allGrit: 事前アンケート：前年度の年収
- survey_service_years_allGrit: 事前アンケート：勤続年数
- survey_other_earner_allGrit: 事前アンケート：ほかに年収がある方（複数選択）
- survey_other_income_allGrit: 事前アンケート：ほかに年収がある方の年収
- survey_own_funds_allGrit: 事前アンケート：自己資金での支払いの予定
- survey_other_loans_allGrit: 事前アンケート：ほかのローン（複数選択）
- survey_todo_allGrit: 事前アンケート：当日したいこと（複数選択）
- survey_housing_allGrit: 事前アンケート：新しい住まいの希望（複数選択）
- survey_housing_other_allGrit: 事前アンケート：新しい住まいの希望（「その他」の記入）
- survey_land_area_allGrit: 事前アンケート：希望の土地のエリア
- survey_referrer_allGrit: 事前アンケート：紹介者の氏名
