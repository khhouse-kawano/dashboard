-- =====================================================================
-- v2.2.317 ALLGRIT の反響の店舗を「来場希望場所」に合わせる ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ 1回だけ流す（流すたびに更新履歴が1行増える）
-- =====================================================================
INSERT INTO update_log (version, date, note) VALUES
('2.2.317', '2026-11-30', 'ALLGRIT からの反響で「来場希望場所」が入っているときは、その店舗を反響一覧の店舗にするようにしました。顧客DBに取り込むと、その店舗が担当店舗になります。');

-- ---------------------------------------------------------------
-- 前から入っている ALLGRIT の反響の店舗を、来場希望場所に合わせる（⚠️ 未取込の行だけ）
--   ⚠️ 取込済みの行は変えない（担当者が一覧で変えた店舗かもしれず、顧客DBの担当店舗とも食い違うため）
--   ⚠️ 来場希望場所は「熊本店」のようにブランドが付かない。ブランド＋来場希望場所か、そのままの名前が
--     店舗の一覧（注文事業・表示中）にあるときだけ。① の portal/allgrit_order.php の portalAllgritVisitShop と同じ
--   何度流しても結果は同じ
--   ⚠️ 反響と allGrit_db の突き合わせは見積もりの行数が大きいので、MAX_JOIN_SIZE で止まらないようにする（この接続だけ）
-- ---------------------------------------------------------------
SET SQL_BIG_SELECTS = 1;
SET SQL_SAFE_UPDATES = 0;
UPDATE inquiry_customer i
  JOIN allGrit_db a ON i.inquiry_id = CONCAT('allgrit', a.id_allGrit)
  JOIN shop_list s ON s.division = '注文事業' AND s.show_flag = 1
                  AND s.shop = IF(EXISTS (SELECT 1 FROM shop_list s2 WHERE s2.division = '注文事業' AND s2.show_flag = 1
                                                                    AND s2.shop = CONCAT(TRIM(a.shop_allGrit), TRIM(a.visit_place_allGrit))),
                                  CONCAT(TRIM(a.shop_allGrit), TRIM(a.visit_place_allGrit)),
                                  TRIM(a.visit_place_allGrit))
   SET i.shop = s.shop
 WHERE i.inquiry_id LIKE BINARY 'allgrit%'
   AND i.sync = 0
   AND TRIM(COALESCE(a.visit_place_allGrit, '')) <> ''
   AND i.shop <> s.shop;
SET SQL_SAFE_UPDATES = 1;

-- ---------------------------------------------------------------
-- 業務ガイドの記事（1本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- order/screen-010.md：反響一覧
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '反響一覧';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('反響一覧', 'order', '画面の使い方', '届いた反響の確認・割り振り・取込をする画面。', '左のメニュー「反響一覧」。届いた反響を確認して、顧客DBに取り込む画面です。

[[画面:反響一覧]]

## 絞り込み
- 期間（はじめは前月〜今月）
- 店舗・課・媒体
- 取込状況（取込済み／未取込）
- 氏名・住所

## 上の集計
- **反響合計**（括弧内は未同期）
- **反響目標**：営業の人数 × 8（1か月）
- **来場合計**：初回面談の月で数える
- **来場目標**：営業の人数 × 4

## 列の見方
- **詳細**：反響の中身（反響内容）と事前アンケートの回答を見られます（下の「詳細の見方」）
- **重複**：メールアドレスか携帯番号が同じ反響が、ほかにあると札が出ます（下の「重複の札」）
- **顧客タグ**：重複／ギフト券進呈済み／業者／ブラックリスト（ブラックリストは理由を入れて登録。下の「ブラックリストに登録する」）
- **流入**（反響媒体の下の青い札）：ホームページの反響で、広告などから来た情報があるときに出ます。札には流入元（Google など）が出ます。押すと、顧客IDと、その人がいつ・どの広告からサイトに来たかが見られます
  - 灰色の「流入：ID」は、広告の情報が無く顧客IDだけがあるもの（自然検索・直接の訪問など）です

## 詳細の見方
いちばん左から2番目の「詳細」の列（2026年11月30日までは「事前アンケート」）のボタンを押すと、その反響の中身が開きます。
- **ポータルサイトからの反響**（SUUMO・HOME''S・タウンライフ・ALLGRIT・カゴスマ・持ち家計画・マイホームズ・土地新着ネット・ハウジングバザールなど）：ポータルサイトから届いた項目が「反響内容」として出ます
- **ホームページからの反響**で、事前アンケートの回答がある人：上に「事前アンケート」、その下に「反響内容」（フォームに入力された内容）が出ます
- 事前アンケートの回答が無い人：「反響内容」だけが出ます
- ボタンの絵は、事前アンケートがあるときは書類の形、反響内容だけのときは虫眼鏡です
- 見せる中身が何も無い反響は「-」です
- 中身が空の項目は出ません

> 注意：ポータルサイトの反響内容は、反響一覧を開いたときに、ポータルサイトから取り込んだ元の情報から作ります。届いたばかりの反響に出ていないときは「再読み込み」を押してください。

> 注意：ホームページのフォームの反響内容は、キャンペーン名・来場希望場所・お名前・連絡先・住所・ご予約のきっかけ・ご質問などを、社内に届く通知メールと同じ並びでまとめたものです。2026年11月30日より前に届いた反響は、反響一覧に残っている項目からまとめ直してあります（年齢は残っていないので出ません）。

## 重複の札
「重複」の列に赤い札（例「重複 3」）が出ている反響は、**メールアドレスか携帯番号が同じ反響**が、ほかにもあるものです。注文・建売・中古の反響をまとめて見比べます。
- 数字は、同じお客様と思われる、ほかの反響の数です
- 札を押すと小さな画面が開き、相手の反響の事業（注文・建売・中古）・店舗・反響日・媒体・お名前・一致したもの（メール／携帯）・取込済みかどうかが見られます
- 選んだ期間に関係なく、これまでに届いたすべての反響と見比べます
- メールアドレスは、大文字・小文字や空白の違いを無視して見比べます
- 携帯番号は、070・080・090・050 で始まる11桁だけを見比べます（固定電話や、桁の足りない番号は見ません）
- お名前は見ていません。ご家族で同じメールアドレスを使っている場合なども「重複」になります
- 社員がテストに使った会社のメールアドレス（と、同じ反響の携帯番号）は、重複として数えません
- 個人情報削除をした反響は、重複から外れます

> 注意：新しく届いた反響や、直した連絡先は、一覧を開き直すか「再読み込み」を押すと札に反映されます。

> 要確認：札が出ていても、同じお客様とは限りません。取り込む前に、お名前や住所も確かめてください。

## 流入履歴の見方
- **顧客ID**：サイトがお客様ごとに振るIDです。「コピー」で写せます
- **流入元・キャンペーン**：反響と一緒に届いた広告の情報です
- **広告からの着地**：同じお客様が広告からサイトに来た記録（新しい順）。問い合わせの前に何回来ていたかが分かります

> 注意：タグを貼る前の反響には札が出ません。タグについては [[アクセス解析]] を見てください。

> 注意：ひらがなのフリガナは、取込のときにカタカナへ自動で直ります。

## 期間を変えたとき
開始月・終了月を変えると、その期間の反響だけを読み込み直します。全部の期間を一度に読まないので、画面の表示が速くなります。
- 店舗・課・媒体・取込状況・氏名・住所などの絞り込みは、そのまま残ります
- 上の集計も、選んだ期間の分で数えます（数え方は今までと同じです）
- 読み込みが終わるまで、少しのあいだ前の期間の表示が残ることがあります
- 「重複」の札は、選んだ期間に関係なく、これまでに届いたすべての反響（注文・建売・中古）と見比べます

## 期間は画面のアドレスに残ります
開始月・終了月を選ぶと、ブラウザの上に出ているアドレス（URL）の末尾に、選んだ期間が付きます。
- 再読み込み（F5）をしても、同じ期間のまま開きます
- ブラウザの「戻る」を押すと、ひとつ前に選んでいた期間に戻ります
- アドレスをコピーして送ると、相手も同じ期間で反響一覧を開けます（開くのは、相手がいま選んでいる事業の反響一覧です）
- 左のメニューから「反響一覧」を押し直すと、はじめの期間（前月〜今月）に戻ります

> 注意：店舗・媒体・氏名などの絞り込みはアドレスに残りません。再読み込みすると、期間のほかははじめの状態に戻ります。

## ALLGRIT の反響を取り込むと
ALLGRIT（LINE）から届いた反響は、ALLGRIT に登録されている項目がすべて一緒に届きます。取り込むと、顧客DBに次のように入ります。
- **備考**：ALLGRIT の項目が「お名前：○○ ○○」「性別：男性」「年齢：30」のように、1行に1項目ずつ入ります（中身が空の項目は入りません）。事前アンケートの回答がある人は、その下に続きます
- **性別・生年月日・予算・電話可能な時間帯・動機・希望エリア（都道府県・第1〜第3希望）**：顧客DBの同じ項目に入ります
- 顧客DBにすでに入っている項目は、書き換えません（空の項目だけに入ります）
- 性別が「無回答」「その他」のときは、性別の欄には入れず、備考だけに残ります
- 土地探しの状況・タグ・流入元・来場希望場所などは、備考だけに入ります

> 注意：媒体の「公式LINE」は、画面ではすべて「ALLGRIT」と出ます（媒体の絞り込みの選択肢も同じです）。

> 注意：ALLGRIT の「来場希望場所」が入っている反響は、その店舗が反響一覧の店舗になります（例：来場希望場所が「熊本店」なら「KH熊本店」）。取り込むと、その店舗が顧客DBの担当店舗になります。来場希望場所が空のときや、店舗の一覧に無い名前のときは、今までどおり建築予定地などから店舗を決めます。2026年11月30日より前に届いて未取込の反響も、来場希望場所に合わせて直してあります（取込済みの反響は変えていません）。

> 注意：フリガナは ALLGRIT に入っているものを使います。姓と名のあいだに空白が無いときは、姓のフリガナにまとめて入ります。

> 注意：2026年11月30日より前に届いた ALLGRIT の反響も、次に ALLGRIT からの自動の取り込みが動いたときに、備考などが入ります。

## 再読み込み
上の「🔄 再読み込み」を押すと、絞り込み（期間・店舗・氏名など）はそのままで、新しく届いた反響を読み直します。

## ブラックリストに登録する
顧客タグの「ブラックリスト」を押すと、小さな画面が開きます。**理由**を入れて「登録」を押すと登録されます。
- 理由が空のままでは登録できません
- 理由は、ヘッダーの「反響管理 → ブラックリスト設定」の**備考**に日付つきで残ります。同じ人をもう一度登録したときは、前の理由の下に書き足されます
- 外すとき（もう一度押す）は、理由の画面は出ません

## 個人情報削除
いちばん右の「個人情報削除」を押すと、その反響の**氏名・ふりがな・電話番号・メールアドレス・住所（郵便番号を含む）**を「********」に置き換え、**取込済み**にします。

> 注意：元に戻せません。押すと確認が出るので、お客様の名前を確かめてから「OK」を押してください。

> 要確認：個人情報を消してよいか（お客様からの削除の依頼など）は、社内のルールに従ってください。

## 関係する記事
- [[反響が来たら]]
', 10, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);

-- ---------------------------------------------------------------
-- テーブル定義書（1 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.317）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- allGrit_db：ALLGRIT 反響の取り込み元（注文住宅）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('allGrit_db', 'ALLGRIT 反響の取り込み元（注文住宅）', 'order', 'ALLGRIT（LINE の顧客管理。注文住宅の KH・DJH の LINE アカウント）の顧客一覧の生データ。1行が1件の LINE の友だち（リード）。
sync の runAllGrit.ts（注文と建売をまとめた処理。旧 runAllgritOrder.ts）が CSV を落とし、来店予約・資料郵送後で姓のある行だけを ① の request allgrit_db_order（handlers/allgrit_db_order.php）へ500件ずつ送る。
v2.2.314 から CSV の全項目（47 列）を保存する。見出しと列の対応は sync の ORDER_COLUMNS。
同じ処理で反響一覧（inquiry_customer）に `allgrit<id_allGrit>` の行を足す（portal/allgrit_order.php。媒体 ALLGRIT）。反響の remarks には CSV の空でない全項目を「見出し：値」で1行ずつ入れる（先頭は「お名前：姓 名」）。
反響を顧客DBに取り込むとき（② の list:insert）、この表から性別・生年月日・予算・電話可能な時間帯・動機・希望エリアを顧客DBの空の列に入れる。
⚠️ 鍵は id_allGrit だが UNIQUE キーは無い。PHP が既にある ID を SELECT してから入れる（core/bulk_upsert.php）。
⚠️ city_allGrit2・city_allGrit3・shop_allGrit は NOT NULL で既定値が無い（列を省いた INSERT は厳密モードで落ちる）。
⚠️ 建売（かえる）の ALLGRIT はこの表ではなく request allGrit_kaeru で別に送る。', '改修', '2.2.317', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'allGrit_db' AND column_name NOT IN ('id', 'id_allGrit', 'date_allGrit', 'status_allGrit', 'sei_allGrit', 'mei_allGrit', 'mail_allGrit', 'phone_allGrit', 'zip_allGrit', 'address1_allGrit', 'budget_allGrit', 'pref_allGrit', 'city_allGrit', 'city_allGrit2', 'city_allGrit3', 'place_allGrit', 'shop_allGrit', 'kana_allGrit', 'customer_no_allGrit', 'type_allGrit', 'company_allGrit', 'delivery_allGrit', 'line_name_allGrit', 'birth_allGrit', 'gender_allGrit', 'call_time_allGrit', 'land_status_allGrit', 'motivation_allGrit', 'document_allGrit', 'other_allGrit', 'friend_status_allGrit', 'friend_route_allGrit', 'staff_allGrit', 'reservation_allGrit', 'message_allGrit', 'owner_id_allGrit', 'campaign_allGrit', 'source_medium_allGrit', 'source_site_allGrit', 'gclid_allGrit', 'mclid_allGrit', 'referrer_allGrit', 'landing_url_allGrit', 'auto_source_allGrit', 'auto_type_allGrit', 'tag_allGrit', 'age_allGrit', 'build_area1_allGrit', 'visit_place_allGrit', 'build_area2_allGrit');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('allGrit_db', 'id', '連番（自動採番）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'id_allGrit', 'お客様の LINE UID。DJH のアカウントの行は末尾に `DJH` を付ける（同じ人が KH・DJH の両方にいると重なるため）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'date_allGrit', 'LINE 登録日（YYYY/MM/DD）。⚠️ sync が取り込んだ日の日付で上書きする', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'status_allGrit', 'リードステータス（例 来店前・来店後・資料郵送後・商談中・成約済み）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'sei_allGrit', '姓', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'mei_allGrit', '名', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'mail_allGrit', '連絡先メールアドレス', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'phone_allGrit', '電話番号', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'zip_allGrit', '郵便番号', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'address1_allGrit', '住所（反響一覧の building に入る）。店舗判定の最後（第4優先）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'budget_allGrit', '予算', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'pref_allGrit', '希望エリアの都道府県', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'city_allGrit', '希望エリアの市区町村 第1希望。店舗判定の第3優先。顧客DBの希望エリア1に入る', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'city_allGrit2', '希望エリアの市区町村 第2希望', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'city_allGrit3', '希望エリアの市区町村 第3希望', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'place_allGrit', '建築予定地（市区町村）。店舗判定の第1優先。⚠️ 希望エリア第1希望（city_allGrit）とは別物（2026-09-08 に追加）。⚠️ 2026-11 の CSV からこの見出しは無くなった（建築希望エリア（第1）が代わり）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'shop_allGrit', '取り込んだアカウントのブランド（KH / DJH。以前の行には KHF・KHG もある）。店舗名ではない', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'kana_allGrit', 'フリガナ。反響一覧の姓・名のフリガナに分けて入る（v2.2.314）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'customer_no_allGrit', 'お客様ID（ALLGRIT の中の番号）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'type_allGrit', '種別（顧客など）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'company_allGrit', '会社名', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'delivery_allGrit', '引き渡し日', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'line_name_allGrit', 'LINE表示名', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'birth_allGrit', '生年月日。顧客DBの生年月日に入る', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'gender_allGrit', '性別（男性・女性・その他・無回答）。顧客DBの性別に入る（無回答は入れない）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'call_time_allGrit', '電話可能な時間帯。未入力は「 ~ 」で来る。顧客DBの連絡の希望時間帯に入る', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'land_status_allGrit', '土地探しの状況（土地探しはこれから・すでに候補地がある など）。顧客DBの土地の有無（有／無）とは形が違うので備考だけに入る', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'motivation_allGrit', '動機。顧客DBの住まい探しの動機に入る', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'document_allGrit', '資料請求状況（未対応・郵送待ち）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'other_allGrit', 'その他の条件（自由記入）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'friend_status_allGrit', 'お友達登録状況（1＝友だち）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'friend_route_allGrit', 'お友達登録経路（キャンペーン・イベント名など）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'staff_allGrit', '担当者（ALLGRIT 上の担当）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'reservation_allGrit', '来店予約（1＝あり / 0＝なし）。取り込みの条件に使う', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'message_allGrit', 'メッセージ受信（1＝あり / 0＝なし）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'owner_id_allGrit', 'オーナーID', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'campaign_allGrit', '流入元キャンペーン', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'source_medium_allGrit', '流入元媒体（paid・cpc・QR など）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'source_site_allGrit', '流入元サイト（meta・google など）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'gclid_allGrit', 'GoogleClickId', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'mclid_allGrit', 'MetaClickId', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'referrer_allGrit', '参照元URL', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'landing_url_allGrit', '登録ページURL', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'auto_source_allGrit', '流入元（自動判定）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'auto_type_allGrit', '流入区分（自動判定）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'tag_allGrit', 'タグ（| 区切り）', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'age_allGrit', '年齢', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'build_area1_allGrit', '建築希望エリア（第1）。店舗判定の第2優先。建築予定地が空のとき反響一覧のエリアに入る', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'visit_place_allGrit', '来場希望場所（店舗名。例「熊本店」でブランドは付かない）。v2.2.317 から、ブランド（shop_allGrit）＋この値が店舗の一覧（注文事業・表示中）にあれば、反響一覧の店舗（inquiry_customer.shop）にする（① portal/allgrit_order.php の portalAllgritVisitShop）。店舗判定の最優先', '改修', '2.2.317', NOW()),
  ('allGrit_db', 'build_area2_allGrit', '建築希望エリア（第2）', '改修', '2.2.317', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
