---
table: inquiry_customer_bk_349
title: 反響の写し（v2.2.349 の移行前）
business: common
source: 改修
---
佐賀駅前交流広場の「住まいるクリスマス スウィーツマルシェ」の反響を event_db へ移すとき（v2.2.349。2026-12-04 の指示）に、消す前の行を丸ごと写した表。画面からは読まない。
⚠️ 列は元の表（inquiry_customer）と同じ（CREATE TABLE … LIKE で作った）。列の意味は元の表の定義書を見る。
⚠️ 消した行を戻すときは、この表から元の表へ INSERT する（id・no も同じ値のまま）。

## 列
- id: 連番（自動採番）。inquiry_dup_key.src_id が指す
- inquiry_id: 反響の ID（媒体の接頭辞＋元の ID）。取り込み・更新の鍵
- pg_id: 取り込んだ顧客の id（master_data.id）。顧客DB に取り込むと入る
- mhl_id: マイホームロボの ID（sync の inquiry_update が入れる）
- mhl_url: マイホームロボの URL（sync の inquiry_update が入れる）
- mhl_mail [推論]: マイホームロボへ送ったメールの記録（推定。反響一覧が読むだけで、書く処理は見当たらない）
- inquiry_date: 反響日（YYYY/MM/DD）
- medium: 媒体（例 ホームページ反響・タウンライフ・HOME'S・ALLGRIT・SUUMO・カゴスマ・持ち家計画）。販促媒体別の集計に使う
- response_medium: 反響元の詳細。ポータルは媒体と同じ。HP 反響は、v2.2.325 からの新しいフォーム・見学クラウドの「ご予約のきっかけ(複数選択可)」ではラストクリック媒体（Google広告・Yahoo!広告・Meta広告・自然検索・直接 など。② inquiryMedia/lastClick.ts）。それより前・古いフォームは「ご予約のきっかけ」で選んだもの
- awareness_media: 認知媒体（当社を知ったきっかけ。カンマ区切りの複数選択。v2.2.325）。新しいフォーム・見学クラウドが入れる。反響一覧の取込で顧客台帳の awareness_media へ
- first_name: 姓。⚠️ 名前の列名と逆（first_name に姓、last_name に名）。過去の行がすべてこの形なので入れ替えない
- last_name: 名（ポータルの一部は空で、first_name に氏名まとめて入る）
- first_name_kana: 姓（カナ）
- last_name_kana: 名（カナ）
- mobile: 携帯番号（電話の種別が分からない取り込みもここに入れる）
- landline: 固定電話
- mail: メールアドレス
- current_age: 年齢（歳）。反響したときの年齢（v2.2.331）。フォーム（campaign_form:entry）の年齢、HOME'S の age_homes（portal/homes_order.php）、通知メールの「年齢：」（一時的な age_backfill_import）が入る。数として読めない入力（「30代」など）は NULL。顧客DB に取り込むと master_data.current_age に移る
- current_age_date: current_age がその年齢だった日（反響日。v2.2.331）。画面がこの日からの経過年数を足して今の年齢を出す
- budget: 予算（万円。v2.2.334）。回答のまま（例「2500～3000万円」「4000万円以上」）。タウンライフ・SUUMO・HOME'S の取込（portal/*_order.php）と事前アンケート（② beforeSurvey/budgetLink.ts。同じメールの空いている反響）が入れる。1〜9 の数字と「万」「円」「億」を含む値だけ。顧客DB に取り込むと master_data.budget に移る。数として読むときは幅のある値を中央値にする（② teamSummary/manYen.ts）
- annual_income: 年収（万円。v2.2.334）。回答のまま（例「500万円～700万円未満」）。HOME'S の取込と事前アンケートが入れる。顧客DB に取り込むと master_data.customer_contacts_annual_income に移る
- line_id: LINE ID
- zip: 郵便番号
- pref: 都道府県
- city: 市区
- town: 町村
- street: 番地
- building: 建物名（ポータルの多くは住所をまとめてここに入れる）
- brand: ブランド（例 KH・DJH・JH・Nagomi・PG HOUSE・PGH・2L・KHG）
- shop: 担当店舗（ブランドの接頭辞＋店舗名。決まらないときは「<ブランド>店舗未設定」）。反響一覧で変えられる
- sync: 顧客DB に取り込んだか（0=未同期 1=取り込み済み）
- staff: 担当営業。反響一覧で変えられる
- area: 建築予定地・希望エリア（ポータルの建設予定地など）
- reserved_date: 来場希望日
- reserved_time: 来場希望時間
- black_list: 旧タグ（空白区切りの文字列）。⚠️ 2026-09-02 からは書かない（*_flag の列へ移した。元データとして残している）
- hp_campaign: ホームページのキャンペーン名（PG HOUSE 九州の資料請求は「資料請求」）
- delete_flag: 削除の印（1=削除済み。集計から外す）
- duplicate: 重複の印（以前の「<店舗> <媒体> 重複」の文。⚠️ 2026-09-02 の duplicate_flag とは別物）
- note: 社内の申し送り（ポータルの全項目の文が入る取り込みもある）
- utm_source: UTM パラメータ（source）
- utm_medium: UTM パラメータ（medium）
- utm_campaign: UTM パラメータ（campaign）
- utm_term: UTM パラメータ（term）
- utm_content: UTM パラメータ（content）
- referrer [推論]: 参照元（推定。今の受付は空で入れる）
- first_visit [推論]: 初回訪問（推定。今の受付は空で入れる）
- hotlead_url [推論]: HOTLEAD の管理画面の URL（推定。反響一覧が読む。今のコードに書く処理は見当たらない）
- url_params: フォームを送信したページの URL パラメータ（?以降）
- landing_params: 最後に見たパラメータ付きページの URL パラメータ（?以降）。トラッキング（khg_vid・gclid など）で広告の着地と結ぶ
- remarks: 反響内容。「見出し：値」を1行ずつ並べた文（空の値は書かない）。反響一覧（注文）の「詳細」に出す。v2.2.316 から、ホームページのフォームは入力をまとめた文（ご質問は最後の「その他ご質問・ご要望」）、SUUMO・HOME'S・タウンライフ・持ち家計画・ALLGRIT は反響一覧を開いたときに ② が元データ（suumo_db など）から作る。⚠️ 空の行だけ埋める。以前の行はメール本文やご質問だけのものがある。v2.2.318 から、ALLGRIT の反響は事前アンケートのメールが届くと、末尾に「事前アンケート（ALLGRIT）：受信日時」の行と回答（「見出し：値」）を足す（② の allgrit_order_survey。画面はこの行から下を事前アンケートとして分けて出す）
- category: 区分。※注文事業では使用しない（全行 NULL）
- property: 物件。※建売分譲事業では使用しない（注文では全行 NULL）
- duplicate_flag: 重複クリック（反響一覧のタグ）
- gift_flag: ギフト券進呈済み（反響一覧のタグ）
- support_flag: 業者（反響一覧のタグ）
- black_flag: ブラックリスト（反響一覧のタグ）
