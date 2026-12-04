-- =====================================================================
-- v2.2.349 紹介キャンペーンの画面の GET 化・同期の導線 ＋ 佐賀駅前のイベントの反響を event_db へ ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.349', '2026-12-04', '紹介キャンペーンの反響一覧とサマリーを、必要な分だけ読み込むようにしました（反響一覧は30件ずつ、期間を選べます）。同期は店舗と担当を選ぶ小さな画面から行います。佐賀駅前交流広場の住まいるクリスマス スウィーツマルシェの反響を、イベントの反響に移しました。');

-- =====================================================================
-- (仕様② 佐賀駅前交流広場のイベントの反響を event_db へ移す。2026-12-04 の指示)
--   1. inquiry_customer の反響を event_db に写す（id は inquiry_id。title は「2026-12-13_イベント名」。すでにあれば写さない）
--   2. 消す前に inquiry_customer・master_data の対象の行を写しの表（*_bk_349）に丸ごと残す
--   3. ⚠️ 消すのは「写しの表にある行」だけ（写しと突き合わせて消す。写しが失敗していれば何も消えない）
--      inquiry_customer は event_db に写せた行だけを消す
--   4. カレンダーに探客イベント（khg）として1行（すでにあれば足さない）
--   ⚠️ 何度流しても同じ結果になる。⚠️ ① は SQL_SAFE_UPDATES なので DELETE を SET SQL_SAFE_UPDATES = 0 / 1 で挟む
-- =====================================================================
INSERT INTO event_db (id, title, reserved_at, `date`, `time`, name, kana, phone, mail, address, medium, question, shop, staff, sync)
SELECT ic.inquiry_id, '2026-12-13_【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ',
       COALESCE(STR_TO_DATE(SUBSTRING(ic.inquiry_id, 14, 15), '%Y%m%d_%H%i%s'), STR_TO_DATE(ic.inquiry_date, '%Y/%m/%d')),
       NULLIF(ic.reserved_date, ''), NULLIF(ic.reserved_time, ''), ic.first_name, ic.first_name_kana, ic.mobile, ic.mail,
       NULLIF(ic.building, ''), NULLIF(ic.response_medium, ''), NULLIF(ic.remarks, ''), NULLIF(ic.shop, ''), NULLIF(ic.staff, ''), 0
  FROM inquiry_customer ic
 WHERE ic.hp_campaign = '【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ'
   AND NOT EXISTS (SELECT 1 FROM event_db e WHERE e.id = ic.inquiry_id);

CREATE TABLE IF NOT EXISTS inquiry_customer_bk_349 LIKE inquiry_customer;
INSERT IGNORE INTO inquiry_customer_bk_349 SELECT * FROM inquiry_customer WHERE hp_campaign = '【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ';
CREATE TABLE IF NOT EXISTS master_data_bk_349 LIKE master_data;
INSERT IGNORE INTO master_data_bk_349 SELECT * FROM master_data WHERE hp_campaign = '【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ';

SET SQL_SAFE_UPDATES = 0;
DELETE ic FROM inquiry_customer ic
  JOIN inquiry_customer_bk_349 b ON b.id = ic.id
  JOIN event_db e ON e.id = ic.inquiry_id
 WHERE ic.hp_campaign = '【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ';
DELETE m FROM master_data m
  JOIN master_data_bk_349 b ON b.no = m.no
 WHERE m.hp_campaign = '【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ';
SET SQL_SAFE_UPDATES = 1;

INSERT INTO event_calendar (startDate, endDate, category, title, shop, flag, `new`, reserved, registered, `next`, note, url)
SELECT '2026-12-13', '2026-12-13', '', '【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ', 'khg', 1, 0, 0, 0, 0, '', ''
  FROM DUAL
 WHERE NOT EXISTS (SELECT 1 FROM event_calendar WHERE title = '【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ' AND shop = 'khg' AND flag = 1);

-- (業務ガイド：紹介キャンペーンサマリー・紹介キャンペーンの反響一覧（新規）)
-- ---------------------------------------------------------------
-- 業務ガイドの記事（2本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- common/screen-120.md：紹介キャンペーンサマリー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '紹介キャンペーンサマリー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('紹介キャンペーンサマリー', 'common', '画面の使い方', '紹介で来たお客様の歩留まり。', '左のメニュー「数値管理」の「紹介キャンペーン」。媒体が「紹介」のお客様が、来場・次アポ・契約までどれだけ進んだかを見ます。

[[画面:紹介キャンペーンサマリー]]

- 紹介者の種類・事業・ブランド・エリア・店舗・担当ごとに見られます
- 紹介元・期間・店舗・エリアで絞れます
- 開いたときの期間は、**今月の5か月前〜今月**（6か月）です（2026年12月から。以前は全期間）。全期間で見たいときは、開始月・終了月を「指定なし」にしてください。「絞り込みを外す」で、はじめの6か月に戻ります
- 選んだ条件は、ブラウザのアドレスにも入ります。読み込み直しても、アドレスを送った相手も、同じ条件で開きます
- **紹介元**を選ぶと、その紹介元のお客様だけで、店舗別・担当別などすべての表が出ます（例：紹介元を「オーナー様」にすると、オーナー様からの紹介だけの店舗ごと・担当ごとの歩留まり）。選択肢の（ ）の数は、ほかの絞り込みを当てたあとの反響の数です

## 担当別（いちばん下の表）
店舗別の下に、担当ごとの歩留まりが出ます。
- 対象は注文・建売の紹介のお客様です（中古は入りません）
- お客様の**担当営業**と、**商談シートに記録した人**の両方で数えます。担当が変わったお客様や、ほかの人が面談したお客様も、その人の行に入ります
- そのため1人のお客様が複数の担当に入ることがあり、**足しても全体の数とは合いません**
- 紹介のお客様がいない担当は出ていません

> 注意：担当の名前は、人事マスタ（スタッフ編集）の最新の年度に載っている人です。名前の表記が違うと数えられないことがあります。

> 紹介の反響は、紹介された人がお客様として登録されます（紹介した人ではありません）。
', 120, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-121.md：紹介キャンペーンの反響一覧
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '紹介キャンペーンの反響一覧';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('紹介キャンペーンの反響一覧', 'common', '画面の使い方', 'お友達紹介キャンペーンの反響を見て、お友達を顧客として取り込む（同期）。', '左のメニュー「顧客管理」の「紹介キャンペーン」。お友達紹介キャンペーンの登録通知メールから届いた反響を見て、紹介されたお友達を顧客DBに取り込みます。

[[画面:紹介キャンペーンの反響一覧]]

## 画面の見方（2026年12月から）
- 開いたときは、**今月の5か月前〜今月**に届いた、**未同期**の反響が出ます
- 一覧は30件ずつ出ます。下までスクロールすると、続きを読み込みます
- 上の枠で絞り込めます
  - 「未同期」「同期済み」「すべて」：ボタンの数は、それぞれの件数です
  - 期間（開始月・終了月）
  - 担当店舗
  - 検索：お友達・紹介者の名前、ふりがな、電話番号、LINE ID、メール、希望営業などで探せます（空白は無視します）
- 選んだ条件は、ブラウザのアドレスにも入ります。読み込み直しても、アドレスを送った相手も、同じ条件で開きます
- 未同期の反響が残っていると、黄色の「未同期 ○ 件」が出ます

## 同期（お友達を顧客として取り込む）
- 行の「**同期**」を押すと、小さな画面が開きます
- **事業**・**担当店舗**・**担当営業**を選んで、「同期する」を押します。担当店舗を選ぶまでは押せません
- 担当営業を空のままにすると、「**店舗名 管理**」（例：KH霧島店 管理）が担当になります
- 同期すると、その行は「同期済み」になり、選んだ店舗・担当が一覧に出ます。販促媒体は「紹介」で登録されます

> 注意：顧客として登録されるのは**お友達（紹介された人）**です。紹介者は備考に残ります。メールアドレスと住所は紹介者のものなので、顧客には入れません。

> 注意：同期は取り消せません。小さな画面に出る「○○様を【○○事業】の顧客として登録します」を確かめてから押してください。

## 重複・ブラックリスト
- 「重複」「ブラックリスト」は、顧客を作らずに処理済みにする印です。未同期の一覧から外れます
- 押し間違えたら、もう一度押すか「解除」で戻せます

## 関係する記事
- [[紹介キャンペーンサマリー]]
', 121, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);

-- (テーブル定義書：inquiry_customer_bk_349・master_data_bk_349（移行前の写し）)
-- ---------------------------------------------------------------
-- テーブル定義書（2 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.349）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- inquiry_customer_bk_349：反響の写し（v2.2.349 の移行前）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('inquiry_customer_bk_349', '反響の写し（v2.2.349 の移行前）', 'common', '佐賀駅前交流広場の「住まいるクリスマス スウィーツマルシェ」の反響を event_db へ移すとき（v2.2.349。2026-12-04 の指示）に、消す前の行を丸ごと写した表。画面からは読まない。
⚠️ 列は元の表（inquiry_customer）と同じ（CREATE TABLE … LIKE で作った）。列の意味は元の表の定義書を見る。
⚠️ 消した行を戻すときは、この表から元の表へ INSERT する（id・no も同じ値のまま）。', '改修', '2.2.349', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'inquiry_customer_bk_349' AND column_name NOT IN ('id', 'inquiry_id', 'pg_id', 'mhl_id', 'mhl_url', 'mhl_mail', 'inquiry_date', 'medium', 'response_medium', 'awareness_media', 'first_name', 'last_name', 'first_name_kana', 'last_name_kana', 'mobile', 'landline', 'mail', 'current_age', 'current_age_date', 'budget', 'annual_income', 'line_id', 'zip', 'pref', 'city', 'town', 'street', 'building', 'brand', 'shop', 'sync', 'staff', 'area', 'reserved_date', 'reserved_time', 'black_list', 'hp_campaign', 'delete_flag', 'duplicate', 'note', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'referrer', 'first_visit', 'hotlead_url', 'url_params', 'landing_params', 'remarks', 'category', 'property', 'duplicate_flag', 'gift_flag', 'support_flag', 'black_flag');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('inquiry_customer_bk_349', 'id', '連番（自動採番）。inquiry_dup_key.src_id が指す', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'inquiry_id', '反響の ID（媒体の接頭辞＋元の ID）。取り込み・更新の鍵', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'pg_id', '取り込んだ顧客の id（master_data.id）。顧客DB に取り込むと入る', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'mhl_id', 'マイホームロボの ID（sync の inquiry_update が入れる）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'mhl_url', 'マイホームロボの URL（sync の inquiry_update が入れる）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'mhl_mail', 'マイホームロボへ送ったメールの記録（推定。反響一覧が読むだけで、書く処理は見当たらない）', '推論', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'inquiry_date', '反響日（YYYY/MM/DD）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'medium', '媒体（例 ホームページ反響・タウンライフ・HOME''S・ALLGRIT・SUUMO・カゴスマ・持ち家計画）。販促媒体別の集計に使う', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'response_medium', '反響元の詳細。ポータルは媒体と同じ。HP 反響は、v2.2.325 からの新しいフォーム・見学クラウドの「ご予約のきっかけ(複数選択可)」ではラストクリック媒体（Google広告・Yahoo!広告・Meta広告・自然検索・直接 など。② inquiryMedia/lastClick.ts）。それより前・古いフォームは「ご予約のきっかけ」で選んだもの', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'awareness_media', '認知媒体（当社を知ったきっかけ。カンマ区切りの複数選択。v2.2.325）。新しいフォーム・見学クラウドが入れる。反響一覧の取込で顧客台帳の awareness_media へ', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'first_name', '姓。⚠️ 名前の列名と逆（first_name に姓、last_name に名）。過去の行がすべてこの形なので入れ替えない', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'last_name', '名（ポータルの一部は空で、first_name に氏名まとめて入る）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'first_name_kana', '姓（カナ）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'last_name_kana', '名（カナ）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'mobile', '携帯番号（電話の種別が分からない取り込みもここに入れる）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'landline', '固定電話', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'mail', 'メールアドレス', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'current_age', '年齢（歳）。反響したときの年齢（v2.2.331）。フォーム（campaign_form:entry）の年齢、HOME''S の age_homes（portal/homes_order.php）、通知メールの「年齢：」（一時的な age_backfill_import）が入る。数として読めない入力（「30代」など）は NULL。顧客DB に取り込むと master_data.current_age に移る', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'current_age_date', 'current_age がその年齢だった日（反響日。v2.2.331）。画面がこの日からの経過年数を足して今の年齢を出す', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'budget', '予算（万円。v2.2.334）。回答のまま（例「2500～3000万円」「4000万円以上」）。タウンライフ・SUUMO・HOME''S の取込（portal/*_order.php）と事前アンケート（② beforeSurvey/budgetLink.ts。同じメールの空いている反響）が入れる。1〜9 の数字と「万」「円」「億」を含む値だけ。顧客DB に取り込むと master_data.budget に移る。数として読むときは幅のある値を中央値にする（② teamSummary/manYen.ts）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'annual_income', '年収（万円。v2.2.334）。回答のまま（例「500万円～700万円未満」）。HOME''S の取込と事前アンケートが入れる。顧客DB に取り込むと master_data.customer_contacts_annual_income に移る', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'line_id', 'LINE ID', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'zip', '郵便番号', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'pref', '都道府県', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'city', '市区', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'town', '町村', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'street', '番地', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'building', '建物名（ポータルの多くは住所をまとめてここに入れる）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'brand', 'ブランド（例 KH・DJH・JH・Nagomi・PG HOUSE・PGH・2L・KHG）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'shop', '担当店舗（ブランドの接頭辞＋店舗名。決まらないときは「<ブランド>店舗未設定」）。反響一覧で変えられる', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'sync', '顧客DB に取り込んだか（0=未同期 1=取り込み済み）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'staff', '担当営業。反響一覧で変えられる', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'area', '建築予定地・希望エリア（ポータルの建設予定地など）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'reserved_date', '来場希望日', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'reserved_time', '来場希望時間', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'black_list', '旧タグ（空白区切りの文字列）。⚠️ 2026-09-02 からは書かない（*_flag の列へ移した。元データとして残している）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'hp_campaign', 'ホームページのキャンペーン名（PG HOUSE 九州の資料請求は「資料請求」）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'delete_flag', '削除の印（1=削除済み。集計から外す）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'duplicate', '重複の印（以前の「<店舗> <媒体> 重複」の文。⚠️ 2026-09-02 の duplicate_flag とは別物）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'note', '社内の申し送り（ポータルの全項目の文が入る取り込みもある）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'utm_source', 'UTM パラメータ（source）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'utm_medium', 'UTM パラメータ（medium）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'utm_campaign', 'UTM パラメータ（campaign）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'utm_term', 'UTM パラメータ（term）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'utm_content', 'UTM パラメータ（content）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'referrer', '参照元（推定。今の受付は空で入れる）', '推論', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'first_visit', '初回訪問（推定。今の受付は空で入れる）', '推論', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'hotlead_url', 'HOTLEAD の管理画面の URL（推定。反響一覧が読む。今のコードに書く処理は見当たらない）', '推論', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'url_params', 'フォームを送信したページの URL パラメータ（?以降）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'landing_params', '最後に見たパラメータ付きページの URL パラメータ（?以降）。トラッキング（khg_vid・gclid など）で広告の着地と結ぶ', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'remarks', '反響内容。「見出し：値」を1行ずつ並べた文（空の値は書かない）。反響一覧（注文）の「詳細」に出す。v2.2.316 から、ホームページのフォームは入力をまとめた文（ご質問は最後の「その他ご質問・ご要望」）、SUUMO・HOME''S・タウンライフ・持ち家計画・ALLGRIT は反響一覧を開いたときに ② が元データ（suumo_db など）から作る。⚠️ 空の行だけ埋める。以前の行はメール本文やご質問だけのものがある。v2.2.318 から、ALLGRIT の反響は事前アンケートのメールが届くと、末尾に「事前アンケート（ALLGRIT）：受信日時」の行と回答（「見出し：値」）を足す（② の allgrit_order_survey。画面はこの行から下を事前アンケートとして分けて出す）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'category', '区分。※注文事業では使用しない（全行 NULL）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'property', '物件。※建売分譲事業では使用しない（注文では全行 NULL）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'duplicate_flag', '重複クリック（反響一覧のタグ）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'gift_flag', 'ギフト券進呈済み（反響一覧のタグ）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'support_flag', '業者（反響一覧のタグ）', '改修', '2.2.349', NOW()),
  ('inquiry_customer_bk_349', 'black_flag', 'ブラックリスト（反響一覧のタグ）', '改修', '2.2.349', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- master_data_bk_349：注文の顧客の写し（v2.2.349 の移行前）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('master_data_bk_349', '注文の顧客の写し（v2.2.349 の移行前）', 'common', '佐賀駅前交流広場の「住まいるクリスマス スウィーツマルシェ」の反響を event_db へ移すとき（v2.2.349。2026-12-04 の指示）に、消す前の行を丸ごと写した表。画面からは読まない。
⚠️ 列は元の表（master_data）と同じ（CREATE TABLE … LIKE で作った）。列の意味は元の表の定義書を見る。
⚠️ 消した行を戻すときは、この表から元の表へ INSERT する（id・no も同じ値のまま）。', '改修', '2.2.349', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'master_data_bk_349' AND column_name NOT IN ('no', 'id', 'date', 'customer_contacts_name', 'in_charge_store', 'in_charge_user', 'reaction_date', 'first_interviewed_date', 'full_address', 'sales_promotion_name', 'awareness_media', 'status', 'category', 'has_owned_land', 'customer_contacts_name_kana', 'customer_tags', 'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM', 'customized_input_01J95TC6KEES87F0YXH29AJP7K', 'customized_input_01JRCT12N9X24PCQ5QZPAYKB93', 'customized_input_01JRF9CZSW65A151WR30NA4PB3', 'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN', 'customized_input_01JSE7H4MQES619NBWX6PQDFRH', 'customized_input_01JSE7RNV3VK78YC2GYAG0554D', 'customer_contacts_phone_number', 'customer_contacts_mobile_phone_number', 'customer_contacts_email', 'line_id', 'url_params', 'landing_params', 'customer_contacts_gender', 'customer_contacts_birth_date', 'current_age', 'current_age_date', 'customer_contacts_employment_type', 'customer_contacts_employer_name', 'customer_contacts_employer_address', 'customer_contacts_years_of_service', 'customer_contacts_annual_income', 'customer_contacts_count', 'elementary_school_id', 'junior_high_school_id', 'postal_code', 'extra_address_info', 'current_contract_type', 'current_utility_costs', 'current_rent', 'budget', 'land_budget', 'desired_purchase_date', 'repayment_years', 'bonus_repayment_amount', 'current_loan_status', 'remarks', 'brand', 'first_interviewed_user', 'last_action_step_migration_item_name', 'last_action_step_migration_item_date', 'upcoming_date', 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99', 'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z', 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7', 'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN', 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0', 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR', 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG', 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW', 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA', 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG', 'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22', 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV', 'introduction_person_name', 'introduction_person_category', 'introduction_date', 'created_by_name', 'updated_by_name', 'created_at', 'updated_at', 'customer_contacts_preferred_method_of_contact', 'customer_contacts_preferred_contact_time', 'customer_contacts_holiday_list', 'customer_contacts_commute', 'customer_contacts_homecoming_time', 'customer_contacts_parents_place_info', 'email_subscription_status', 'monthly_repayment_amount', 'self_budget', 'budget_reason', 'desired_purchase_date_reason', 'current_loan_balance', 'current_monthly_repayment_amount', 'house_hunting_motivation', 'discovered_reason_name', 'inquiry_reason', 'desired_property_category2', 'desired_elementary_school1', 'desired_elementary_school2', 'desired_elementary_school3', 'desired_junior_high_school1', 'desired_junior_high_school2', 'desired_junior_high_school3', 'desired_land_area', 'desired_occupancy_area', 'desired_area1_postal_code', 'desired_area1_address', 'desired_area2_postal_code', 'desired_area2_address', 'desired_area3_postal_code', 'desired_area3_address', 'desired_nearby_station1_line_name', 'desired_nearby_station1_name', 'desired_nearby_station1_distance', 'desired_nearby_station2_line_name', 'desired_nearby_station2_name', 'desired_nearby_station2_distance', 'desired_nearby_station3_line_name', 'desired_nearby_station3_name', 'desired_nearby_station3_distance', 'desired_area_reason', 'desired_floor', 'desired_layout_rooms_number', 'desired_layout_rooms_arrangement', 'desired_parking_number', 'desired_age_of_construction_max', 'desired_has_solar_power', 'planned_construction_site', 'contracted_property_id', 'contract_land_application_date', 'contract_building_application_date', 'contract_planned_date', 'contract_land_agreement_date', 'contract_building_agreement_date', 'contract_application_fee_planned_date', 'contract_payment_planned_date', 'contraction_contract_price', 'contraction_estimate_number', 'contraction_funding_plan_number', 'contraction_purchase_order_issued_date', 'additional_contraction_contract_price', 'additional_contraction_estimate_number', 'additional_contraction_funding_plan_number', 'additional_contraction_purchase_order_issued_date', 'handover_contract_price', 'handover_estimate_number', 'handover_funding_plan_number', 'handover_purchase_order_issued_date', 'customer_mortgage_examinations_status', 'customer_mortgage_examinations_application_date', 'customer_mortgage_examinations_proposal_date', 'customer_mortgage_examinations_bank_name', 'customer_mortgage_examinations_desired_loan_amount', 'memo_developer_application_company', 'memo_lawyer', 'memo_fire_insurance', 'memo_site_survey', 'memo_ground_survey', 'memo_other_related_person', 'competitor_lost_contract_date', 'competitors_text', 'competitor_name', 'competitor', 'competitor_lost_contract_reason', 'customer_desired_floor', 'customer_desired_period', 'customer_desired_estate', 'customer_desired_order', 'call_status', 'khg_id', 'desired_pref', 'show_dashboard', 'rank_period', 'step_migration_item_catalog', 'hp_campaign', 'reserved_interview', 'cancel_status', 'k_snap', 'rank_steps', 'lat_lng', 'ice_world', 'call_log', 'customer_contacts_name_2', 'customer_contacts_name_kana_2', 'planned_construction_site_2', 'planned_construction_site_3', 'sales_promotion_name_2', 'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y', 'hotlead_id', 'competitor_win_reason', 'competitor_price_gap', 'competitor_sales_person', 'competitor_countermeasure', 'competitor_campaign', 'memo_marketing', 'next_action_date', 'delete_dashboard', 'portal_flag', 'portal_site');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('master_data_bk_349', 'no', '連番（自動採番）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'id', '顧客ID（ULID）。interview_sheet・call_sheet・family_info・funding_plan などの id と同じ値', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'date', '（推定）PGクラウドでの登録日時。取り込み以前の行だけ入っている', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_name', '氏名①（顧客DB では customer）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'in_charge_store', '担当店舗（shop_list.shop と同じ表記。例 KH鹿児島店）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'in_charge_user', '担当営業（staff_list.name）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'reaction_date', '（推定）PGクラウドの反響日。⚠️ 集計の反響日は step_migration_item_01J82Z5F13B6… を使う', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'first_interviewed_date', '初回面談日として PGクラウドから来た列。⚠️ ① の information_order_update.php は保存のたびに今日の日付を入れている。集計には使わない', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'full_address', '住所①', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'sales_promotion_name', '反響媒体（medium_list の medium。例 SUUMO・HOME''S）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'awareness_media', '認知媒体（当社を知ったきっかけ。カンマ区切りの複数選択。v2.2.325）。反響一覧の取込で入る（ポータルはポータル名、HP 反響は反響の awareness_media）。顧客情報の「認知媒体」で直す', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'status', '顧客の状態（見込み / 会社管理 / 失注 / 重複 / 契約済み / 解約 など）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'category', '事業区分。「注文」と「order」の2通りが入っている（どちらも注文）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'has_owned_land', '土地の有無（有 / 無）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_name_kana', 'ふりがな①。⚠️ 2026-09-25 からカタカナにそろえた（Nexus 移行のため。退避は master_data_kana_backup_20260925）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_tags', '（推定）PGクラウドのタグ（ブランド・有効などの文字列）。取り込み以後は使っていない', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'customized_input_01J82Z5F366ZQ897PXWF6H5ZAM', 'ランク（Sランク〜Eランク）。顧客DB・ランク・会社実績の rank', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customized_input_01J95TC6KEES87F0YXH29AJP7K', '面談前アンケート（面談時アンケートのメモ）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customized_input_01JRCT12N9X24PCQ5QZPAYKB93', '集客イベント（分析・架電一覧の event）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customized_input_01JRF9CZSW65A151WR30NA4PB3', '他決理由（競合負け・失注の理由）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN', '重視項目', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customized_input_01JSE7H4MQES619NBWX6PQDFRH', '他決理由メモ欄（reason_detail）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customized_input_01JSE7RNV3VK78YC2GYAG0554D', '契約スケジュール（月内 / 1か月後 / 3か月後 / 1年以上後 など。databaseList.ts）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_phone_number', '電話番号②（固定電話など）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_mobile_phone_number', '電話番号①（携帯。顧客DB の phone_number）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_email', 'メールアドレス①', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'line_id', 'LINE ID', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'url_params', 'フォームを送信したページのURLパラメータ（?以降）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'landing_params', '最後に見たパラメータ付きページのURLパラメータ（?以降）。広告運用 API の customers に出す', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_gender', '性別（PGクラウド由来）', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_birth_date', '生年月日', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'current_age', '現在の年齢（歳）。current_age_date の時点の値（v2.2.331）。顧客情報で保存すると生年月日から計算して入れる。生年月日が無い顧客は、反響の年齢（フォーム・HOME''S・pgcloud・通知メール。反響したときの年齢）が入る。画面は「{現在}歳(反響時{反響時}歳)」と出す（informationUtils.ts の ageLabel）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'current_age_date', 'current_age がその年齢だった日（v2.2.331）。生年月日から入れたときは保存した日、反響の年齢のときは反響した日。画面はこの日からの経過年数を足して今の年齢を出す', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_employment_type', '雇用形態', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_employer_name', '勤務先名', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_employer_address', '勤務先住所', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_years_of_service', '勤続年数', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_annual_income', '年収（万円）。⚠️ v2.2.334 から幅のある回答（例「500万円～700万円未満」）も文字のまま入る（顧客の編集画面・反響の取込・事前アンケート）。数字だけの入力は万円の数字で保存する（moneyUtils.ts）。数として読むときは幅のある値を中央値にする（② teamSummary/manYen.ts）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_count', '（推定）PGクラウドの家族人数（「0人」「1人」…）。家族は family_info を使う', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'elementary_school_id', '（推定）PGクラウドの小学校区ID', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'junior_high_school_id', '（推定）PGクラウドの中学校区ID', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'postal_code', '郵便番号', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'extra_address_info', 'メールアドレス②（列名は住所の補足だが、メール②として使っている）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'current_contract_type', '現居契約形態（賃貸(アパート) / 持家(戸建) など）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'current_utility_costs', '現居光熱費（資金計画書の電気代の初期値）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'current_rent', '現居家賃', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'budget', '予算総額（万円）。⚠️ v2.2.334 から幅のある回答（例「2500～3000万円」）も文字のまま入る（顧客の編集画面・反響の取込・事前アンケート）。数字だけの入力は万円の数字で保存する（moneyUtils.ts）。「0万円」は初期値（未入力）。数として読むときは幅のある値を中央値にする（② teamSummary/manYen.ts）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'land_budget', '土地予算', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_purchase_date', '購入希望時期（PGクラウド由来）', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'repayment_years', '返済年数', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'bonus_repayment_amount', 'ボーナス返済額（PGクラウド由来）', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'current_loan_status', '現在の借入状況（PGクラウド由来）', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'remarks', '備考', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'brand', 'ブランド（国分ハウジング / デイジャストハウス / PG HOUSE / なごみ工務店 など）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'first_interviewed_user', '旧担当（担当を変えたときの前の担当営業）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'last_action_step_migration_item_name', '担当変更理由（DB コメント）。⚠️ PGクラウドから来た行は最終アクション名（反響(名簿取得)・初回面談 など）が入っている', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'last_action_step_migration_item_date', 'PGクラウドの最終アクション日', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'upcoming_date', '（推定）PGクラウドの次回予定日', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99', '反響取得日（集計の反響日・顧客DB の register）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z', '通電日', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7', '初回面談日（来場日。顧客DB の interview）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN', 'LINEグループ作成日', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0', 'DB コメントは「第二面談」。⚠️ 注文では使わない（第二面談は 01JSENACS…）。① core/kpi.php の KPI_MD_NEXT_IV だけがこれを見ている', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR', '事前審査日', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG', '物件案内日。⚠️ 注文では使わない（入力ほぼ無し）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW', '2回目以降面談（PGクラウドの項目）。⚠️ 注文では使わない', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA', '第二面談日（商談ステップの「2回目以降面談」）。⚠️ DB コメントは「※次回アポ」だが運用は第二面談', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG', '契約日', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22', '0次接客日', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV', '（推定）PGクラウドの工程の日付。注文ではほぼ空で使っていない（建売では現金確認、中古では2回目以降物件案内／査定アポ）', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'introduction_person_name', '紹介者の名前', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'introduction_person_category', '紹介者の区分（オーナー様 / SUUMOカウンター / 社員 / 協力業者 など）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'introduction_date', '紹介日', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'created_by_name', 'PGクラウドでの作成者', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'updated_by_name', 'PGクラウドでの最終更新者', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'created_at', 'PGクラウドでの作成日時', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'updated_at', 'PGクラウドでの最終更新日時。⚠️ Dashboard で直しても変わらない', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_preferred_method_of_contact', '希望の連絡方法', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_preferred_contact_time', '希望の連絡時間帯', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_holiday_list', '休日', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_commute', '通勤手段・時間', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_homecoming_time', '帰宅時間', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_parents_place_info', '実家の場所', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'email_subscription_status', 'メール配信の状態（購読中 / 購読停止 / 契約後購読）。PGクラウド由来', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'monthly_repayment_amount', '月々支払予算', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'self_budget', '自己資金', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'budget_reason', '予算の根拠', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_purchase_date_reason', '購入希望時期の理由', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'current_loan_balance', '負債総額（現在の借入残高）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'current_monthly_repayment_amount', '現在の月々返済額', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'house_hunting_motivation', '建築動機（チェックボックスの値をカンマ区切り）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'discovered_reason_name', '当社を知ったきっかけ（PGクラウド由来）', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'inquiry_reason', '問い合せのきっかけ（チェックボックスの値をカンマ区切り）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_property_category2', '希望物件種別②', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_elementary_school1', '希望の小学校区（第1希望）。顧客の編集の「学校区を入力」で入れる（v2.2.346〜）。顧客DB の「学校区」の検索に使う', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_elementary_school2', '希望の小学校区（第2希望）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_elementary_school3', '希望の小学校区（第3希望）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_junior_high_school1', '希望の中学校区（第1希望）。顧客の編集の「学校区を入力」で入れる（v2.2.346〜）。顧客DB の「学校区」の検索に使う', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_junior_high_school2', '希望の中学校区（第2希望）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_junior_high_school3', '希望の中学校区（第3希望）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_land_area', '希望土地面積', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_occupancy_area', '希望延床面積', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_area1_postal_code', '希望エリア①の郵便番号', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_area1_address', '希望エリア①', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_area2_postal_code', '希望エリア②の郵便番号', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_area2_address', '希望エリア②', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_area3_postal_code', '希望エリア③の郵便番号', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_area3_address', '希望エリア③', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_nearby_station1_line_name', '希望最寄り駅①の路線', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_nearby_station1_name', '希望最寄り駅①', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_nearby_station1_distance', '希望最寄り駅①からの距離', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_nearby_station2_line_name', '希望最寄り駅②の路線', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_nearby_station2_name', '希望最寄り駅②', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_nearby_station2_distance', '希望最寄り駅②からの距離', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_nearby_station3_line_name', '希望最寄り駅③の路線', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_nearby_station3_name', '希望最寄り駅③', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_nearby_station3_distance', '希望最寄り駅③からの距離', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_area_reason', '希望エリアの理由', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_floor', '希望の階数', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_layout_rooms_number', '希望の部屋数', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_layout_rooms_arrangement', '希望の間取り', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_parking_number', '希望の駐車台数', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_age_of_construction_max', '希望の築年数の上限', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_has_solar_power', '太陽光の希望（有 / 無）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'planned_construction_site', '建設予定地（入居希望地①）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'contracted_property_id', '（推定）契約した物件のID。ほぼ空', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'contract_land_application_date', 'DB コメントは「※リフォーム粗利見込」（中古の表と共通のコメント）。（推定）注文では土地申込日。ほぼ空', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'contract_building_application_date', 'DB コメントは「※仲介粗利見込」（中古の表と共通のコメント）。（推定）注文では建物申込日。ほぼ空', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'contract_planned_date', '（推定）契約予定日。⚠️ 文字列 "undefined" が多数入っている（画面の不具合の名残）', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'contract_land_agreement_date', '土地の契約日', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'contract_building_agreement_date', '建物の契約日', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'contract_application_fee_planned_date', '申込金の入金予定日', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'contract_payment_planned_date', '入金予定日', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'contraction_contract_price', '契約金額（会社実績の中古では粗利額として読む）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'contraction_estimate_number', '契約時の見積番号', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'contraction_funding_plan_number', '契約時の資金計画番号', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'contraction_purchase_order_issued_date', '契約時の発注日', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'additional_contraction_contract_price', '追加契約の金額', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'additional_contraction_estimate_number', '追加契約の見積番号', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'additional_contraction_funding_plan_number', '追加契約の資金計画番号', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'additional_contraction_purchase_order_issued_date', '追加契約の発注日', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'handover_contract_price', '引渡時の金額', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'handover_estimate_number', '引渡時の見積番号', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'handover_funding_plan_number', '引渡時の資金計画番号', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'handover_purchase_order_issued_date', '引渡時の発注日', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_mortgage_examinations_status', '住宅ローン審査の状態', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_mortgage_examinations_application_date', '住宅ローン審査の申込日', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_mortgage_examinations_proposal_date', '住宅ローン審査の提案日', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_mortgage_examinations_bank_name', '審査の金融機関', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_mortgage_examinations_desired_loan_amount', '希望借入額', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'memo_developer_application_company', 'メモ（開発申請の会社）', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'memo_lawyer', 'メモ（司法書士）', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'memo_fire_insurance', 'メモ（火災保険）', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'memo_site_survey', 'メモ（現地調査）', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'memo_ground_survey', 'メモ（地盤調査）', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'memo_other_related_person', '架電用メモ（列名は「その他関係者メモ」だが架電のメモとして使う）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'competitor_lost_contract_date', '解約発生日', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'competitors_text', '競合リスト（検討中の他社）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'competitor_name', '競合負けの相手（契約した他社）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'competitor', '（推定）PGクラウドの競合。ほぼ空', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'competitor_lost_contract_reason', '失注（競合負け）の理由', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_desired_floor', '新築計画（新築平屋 / 新築2階建て / 建て替え… など）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_desired_period', '入居時期', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_desired_estate', '土地の状況', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_desired_order', '（推定）注文住宅を選ぶ理由など。ほぼ空（建築動機と同じ選択肢の値が少し入っている）', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'call_status', '架電状況（call_status 表の status。未通電 / 継続 / 架電停止 / 来場アポ など）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'khg_id', '（推定）KHG の会員・反響の番号。4〜6桁の数字が入る', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'desired_pref', '希望の県。全件空', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'show_dashboard', '1 = 表示 / 0 = ゴミ箱（顧客DB の trash）。集計は 1 だけを数える', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'rank_period', 'ランクの見込み時期（契約見込み月。例 2026/12）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'step_migration_item_catalog', '資料送付日（商談ステップ「資料送付」）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'hp_campaign', 'HP のキャンペーン名（キャンペーンフォームからの反響。入っていれば HP 反響として数える）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'reserved_interview', '来場予約日（未来場・来場キャンセルの判定に使う）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'cancel_status', '来場キャンセルの理由（不明 / 0次面談でお断り / 急用 など）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'k_snap', 'K-SNAP の登録コード（information_k-snap.php が k-snap_customer と一緒に入れる）。⚠️ 値を外に出さない', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'rank_steps', 'ランクの判定項目（事前審査提出・LINE等で連絡可 などのチェック。JSON 配列の文字列）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'lat_lng', '住所から取った緯度経度（customer_address.php が入れる。取れないときは「取得不可」）。地図画面で使う', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'ice_world', 'ぶるぶるアイスワールドの利用予約日時（calendar/IceWorld.tsx、① ice_world.php）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'call_log', '架電回数（数値の文字列）。⚠️ 架電の記録そのものは call_sheet.call_log', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_name_2', '氏名②', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'customer_contacts_name_kana_2', 'ふりがな②', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'planned_construction_site_2', '入居希望地②。注文では全件 NULL（建売・中古の表と同じ形にするための列）', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'planned_construction_site_3', '入居希望地③。注文では全件 NULL', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'sales_promotion_name_2', '販促媒体②。注文では全件 NULL', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'step_migration_item_01J95TGVT725FT1OLHTWBLP96Y', 'DB コメントは中古の「2回目以降物件案内」。注文では全件 NULL', '推論', '2.2.349', NOW()),
  ('master_data_bk_349', 'hotlead_id', 'ホットロード用ID', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'competitor_win_reason', '勝因。契約済みのとき必須', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'competitor_price_gap', '競合との価格差（万円）。入力値そのまま。契約済み=任意／失注=必須', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'competitor_sales_person', '競合の営業担当。任意', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'competitor_countermeasure', '今後の対策。競合負けのとき必須', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'competitor_campaign', '他社のキャンペーン。任意', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'memo_marketing', 'マーケ用メモ欄。面談シートの上部から入力する（架電用メモとは別）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'next_action_date', '次回アクション日（商談ステップの最新の予定日。v2.2.175〜。毎日の行動で使う）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'delete_dashboard', '1 = 個人情報削除で削除済み（v2.2.229）。顧客DB に出さない。⚠️ show_dashboard（ゴミ箱）とは別', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'portal_flag', 'ポータルサイトからの反響なら1（v2.2.281）', '改修', '2.2.349', NOW()),
  ('master_data_bk_349', 'portal_site', 'ポータルサイト名（SUUMO など。v2.2.281）', '改修', '2.2.349', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
