-- =====================================================================
-- v2.2.316 反響一覧（注文）の「詳細」：ポータル反響の反響内容・事前アンケート ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ 1回だけ流す（流すたびに更新履歴が1行増える）
-- =====================================================================
INSERT INTO update_log (version, date, note) VALUES
('2.2.316', '2026-11-30', '反響一覧（注文住宅）の「事前アンケート」の列を「詳細」にしました。ポータルサイトからの反響は反響の内容を、ホームページからの反響は事前アンケートと反響の内容を、見やすい画面で確認できます。');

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
-- テーブル定義書（1 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.316）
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
建売は inquiry_customer_kaeru、中古は inquiry_customer_resale（形はほぼ同じ）。', '改修', '2.2.316', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'inquiry_customer' AND column_name NOT IN ('id', 'inquiry_id', 'pg_id', 'mhl_id', 'mhl_url', 'mhl_mail', 'inquiry_date', 'medium', 'response_medium', 'first_name', 'last_name', 'first_name_kana', 'last_name_kana', 'mobile', 'landline', 'mail', 'line_id', 'zip', 'pref', 'city', 'town', 'street', 'building', 'brand', 'shop', 'sync', 'staff', 'area', 'reserved_date', 'reserved_time', 'black_list', 'hp_campaign', 'delete_flag', 'duplicate', 'note', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'referrer', 'first_visit', 'hotlead_url', 'url_params', 'landing_params', 'remarks', 'category', 'property', 'duplicate_flag', 'gift_flag', 'support_flag', 'black_flag');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('inquiry_customer', 'id', '連番（自動採番）。inquiry_dup_key.src_id が指す', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'inquiry_id', '反響の ID（媒体の接頭辞＋元の ID）。取り込み・更新の鍵', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'pg_id', '取り込んだ顧客の id（master_data.id）。顧客DB に取り込むと入る', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'mhl_id', 'マイホームロボの ID（sync の inquiry_update が入れる）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'mhl_url', 'マイホームロボの URL（sync の inquiry_update が入れる）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'mhl_mail', 'マイホームロボへ送ったメールの記録（推定。反響一覧が読むだけで、書く処理は見当たらない）', '推論', '2.2.316', NOW()),
  ('inquiry_customer', 'inquiry_date', '反響日（YYYY/MM/DD）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'medium', '媒体（例 ホームページ反響・タウンライフ・HOME''S・ALLGRIT・SUUMO・カゴスマ・持ち家計画）。販促媒体別の集計に使う', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'response_medium', '反響元の詳細（フォームの「ご予約のきっかけ」など。ポータルは媒体と同じ）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'first_name', '姓。⚠️ 名前の列名と逆（first_name に姓、last_name に名）。過去の行がすべてこの形なので入れ替えない', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'last_name', '名（ポータルの一部は空で、first_name に氏名まとめて入る）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'first_name_kana', '姓（カナ）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'last_name_kana', '名（カナ）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'mobile', '携帯番号（電話の種別が分からない取り込みもここに入れる）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'landline', '固定電話', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'mail', 'メールアドレス', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'line_id', 'LINE ID', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'zip', '郵便番号', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'pref', '都道府県', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'city', '市区', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'town', '町村', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'street', '番地', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'building', '建物名（ポータルの多くは住所をまとめてここに入れる）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'brand', 'ブランド（例 KH・DJH・JH・Nagomi・PG HOUSE・PGH・2L・KHG）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'shop', '担当店舗（ブランドの接頭辞＋店舗名。決まらないときは「<ブランド>店舗未設定」）。反響一覧で変えられる', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'sync', '顧客DB に取り込んだか（0=未同期 1=取り込み済み）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'staff', '担当営業。反響一覧で変えられる', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'area', '建築予定地・希望エリア（ポータルの建設予定地など）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'reserved_date', '来場希望日', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'reserved_time', '来場希望時間', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'black_list', '旧タグ（空白区切りの文字列）。⚠️ 2026-09-02 からは書かない（*_flag の列へ移した。元データとして残している）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'hp_campaign', 'ホームページのキャンペーン名（PG HOUSE 九州の資料請求は「資料請求」）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'delete_flag', '削除の印（1=削除済み。集計から外す）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'duplicate', '重複の印（以前の「<店舗> <媒体> 重複」の文。⚠️ 2026-09-02 の duplicate_flag とは別物）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'note', '社内の申し送り（ポータルの全項目の文が入る取り込みもある）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'utm_source', 'UTM パラメータ（source）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'utm_medium', 'UTM パラメータ（medium）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'utm_campaign', 'UTM パラメータ（campaign）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'utm_term', 'UTM パラメータ（term）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'utm_content', 'UTM パラメータ（content）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'referrer', '参照元（推定。今の受付は空で入れる）', '推論', '2.2.316', NOW()),
  ('inquiry_customer', 'first_visit', '初回訪問（推定。今の受付は空で入れる）', '推論', '2.2.316', NOW()),
  ('inquiry_customer', 'hotlead_url', 'HOTLEAD の管理画面の URL（推定。反響一覧が読む。今のコードに書く処理は見当たらない）', '推論', '2.2.316', NOW()),
  ('inquiry_customer', 'url_params', 'フォームを送信したページの URL パラメータ（?以降）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'landing_params', '最後に見たパラメータ付きページの URL パラメータ（?以降）。トラッキング（khg_vid・gclid など）で広告の着地と結ぶ', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'remarks', '反響内容。「見出し：値」を1行ずつ並べた文（空の値は書かない）。反響一覧（注文）の「詳細」に出す。v2.2.316 から、ホームページのフォームは入力をまとめた文（ご質問は最後の「その他ご質問・ご要望」）、SUUMO・HOME''S・タウンライフ・持ち家計画・ALLGRIT は反響一覧を開いたときに ② が元データ（suumo_db など）から作る。⚠️ 空の行だけ埋める。以前の行はメール本文やご質問だけのものがある', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'category', '区分。※注文事業では使用しない（全行 NULL）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'property', '物件。※建売分譲事業では使用しない（注文では全行 NULL）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'duplicate_flag', '重複クリック（反響一覧のタグ）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'gift_flag', 'ギフト券進呈済み（反響一覧のタグ）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'support_flag', '業者（反響一覧のタグ）', '改修', '2.2.316', NOW()),
  ('inquiry_customer', 'black_flag', 'ブラックリスト（反響一覧のタグ）', '改修', '2.2.316', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
