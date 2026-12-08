-- =====================================================================
-- v2.2.361 Google 広告のクリック情報（gclid）の取り込み ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.361', '2026-12-08', 'Google 広告から来たお客様の、キャンペーン・広告グループ・検索キーワードが分かるようになりました（反響ごとの流入の一覧に表示します）。');

-- ---------------------------------------------------------------
-- Google 広告のクリック情報（v2.2.361）。② features/googleAds/importer.ts が click_view を取り込む（6時間ごと）
-- ⚠️ 何度流しても安全（IF NOT EXISTS）。⚠️ tracking_touches.gclid と gclid で結ぶ
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS google_ad_clicks (
    gclid          VARCHAR(255)  NOT NULL COMMENT 'Google 広告のクリックID',
    brand          VARCHAR(20)   NOT NULL DEFAULT '' COMMENT 'ブランドキー（GOOGLE_ADS_ACCOUNTS の左側。tracking_sites.brand と同じ）',
    customer_id    VARCHAR(10)   NOT NULL DEFAULT '' COMMENT '広告アカウントID（ハイフン無し）',
    click_date     DATE          NOT NULL COMMENT 'クリックした日（広告アカウントの時間帯）',
    campaign_id    VARCHAR(20)   NOT NULL DEFAULT '',
    campaign_name  VARCHAR(255)  NOT NULL DEFAULT '',
    ad_group_id    VARCHAR(20)   NOT NULL DEFAULT '',
    ad_group_name  VARCHAR(255)  NOT NULL DEFAULT '',
    keyword        VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '入札したキーワード（検索広告のときだけ）',
    match_type     VARCHAR(20)   NOT NULL DEFAULT '' COMMENT 'EXACT・PHRASE・BROAD',
    device         VARCHAR(20)   NOT NULL DEFAULT '' COMMENT 'MOBILE・DESKTOP・TABLET など',
    network        VARCHAR(30)   NOT NULL DEFAULT '' COMMENT 'SEARCH・CONTENT・YOUTUBE・MIXED など',
    click_type     VARCHAR(40)   NOT NULL DEFAULT '',
    slot           VARCHAR(30)   NOT NULL DEFAULT '' COMMENT 'SEARCH_TOP・SEARCH_OTHER など',
    page_number    INT           DEFAULT NULL COMMENT '検索結果のページ番号',
    imported_at    DATETIME      NOT NULL,
    PRIMARY KEY (gclid),
    KEY idx_google_ad_clicks_customer_date (customer_id, click_date),
    KEY idx_google_ad_clicks_brand_date (brand, click_date),
    KEY idx_google_ad_clicks_campaign (campaign_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Google 広告のクリック情報（v2.2.361。click_view を gclid ごとに）';

-- ---------------------------------------------------------------
-- 業務ガイドの記事（1本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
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

画面の上の絞り込みとボタン（新規登録・再読み込み・一括同期）は、灰色の枠の中にまとまっています（2026年12月から。顧客DB と同じ見た目）。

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

## 反響媒体と認知媒体（2026年12月から）
ホームページの反響は、「どこから来て問い合わせたか」と「どこで当社を知ったか」を分けて記録します。
- **反響媒体**：最後にどこから来て問い合わせたか（ラストクリック）。Google広告・Yahoo!広告・Meta広告・TikTok広告・LINE広告・Instagram・自然検索・AI検索・チラシ・QR・直接 などが入ります。リスティング広告も、これまでの「インターネット検索」ではなく「Google広告」「Yahoo!広告」に分かれます
- **認知媒体**：お客様がフォームの「当社を知ったきっかけ」で選んだもの（いくつでも）
- ポータルサイトの反響（SUUMO・HOME''S など）は、これまでどおり反響媒体にポータルの名前が入ります
- 顧客DBに取り込むと、お客様の「認知媒体」に入ります。ポータルの反響はポータルの名前（例 SUUMO の反響なら SUUMO）、ホームページの反響はお客様が選んだものです
- 2026年11月までの反響や、「当社を知ったきっかけ」を出していないフォームの反響は、これまでどおり反響媒体に「ご予約のきっかけ」で選んだものが入っています

> 注意：反響媒体は、お客様が当社のサイトを見た記録から決めます。サイトを見た記録が無いとき（広告の情報も無いとき）は「ホームページ反響」と入ります。

## 詳細の見方
いちばん左から2番目の「詳細」の列（2026年11月30日までは「事前アンケート」）のボタンを押すと、その反響の中身が開きます。
- **ポータルサイトからの反響**（SUUMO・HOME''S・タウンライフ・ALLGRIT・カゴスマ・持ち家計画・マイホームズ・土地新着ネット・ハウジングバザールなど）：ポータルサイトから届いた項目が「反響内容」として出ます
- **ホームページからの反響**で、事前アンケートの回答がある人：上に「事前アンケート」、その下に「反響内容」（フォームに入力された内容）が出ます
- 事前アンケートの回答が無い人：「反響内容」だけが出ます
- **ALLGRIT からの反響**で、ALLGRIT の「ご来店前の事前アンケート」に答えた人：上に「事前アンケート」（いちばん上は受信日）、その下に「反響内容」が出ます
- ボタンの絵は、事前アンケートがあるときは書類の形、反響内容だけのときは虫眼鏡です
- 見せる中身が何も無い反響は「-」です
- 中身が空の項目は出ません

> 注意：ポータルサイトの反響内容は、反響一覧を開いたときに、ポータルサイトから取り込んだ元の情報から作ります。届いたばかりの反響に出ていないときは「再読み込み」を押してください。

> 注意：ALLGRIT の事前アンケートは、ALLGRIT から届く通知メールを5分おきに読み取って足します。アンケートが反響より先に届いたときは、反響が反響一覧に入ったあと（30分ほど）に出ます。1日たっても反響が入らないときは、そのアンケートは出ません。この仕組みを始めた日（2026年11月30日の版）の前日より前に届いたアンケートは出ません。アンケートに2回答えた人は、受信日ごとに両方出ます。

> 注意：ホームページのフォームの反響内容は、キャンペーン名・来場希望場所・お名前・連絡先・住所・ご予約のきっかけ・ご質問などを、社内に届く通知メールと同じ並びでまとめたものです。2026年11月30日より前に届いた反響は、反響一覧に残っている項目からまとめ直してあります（年齢は残っていないので出ません）。

## 事前アンケートの迷惑送信（2026年12月から）
ロボットとみられる事前アンケートの送信で、通知メールが大量に届くことがありました。2026年12月から、次の送信は受け付けません（反響一覧にも出ず、通知メールも届きません）。
- アンケートのページを開かずに送られたもの
- ページを開いてから20秒もたたずに送られたもの（お客様には「送信が早すぎます」と出ます）
- 正しくないメールアドレス・使い捨てのメールアドレス（お客様には理由が出ます）
- 記入欄に URL や HTML が入っているもの
- 同じメールアドレスから10分以内にもう一度送られたもの（1件だけ受け付けます）・同じ日に4件目以降

> 注意：お客様がページを開いてから24時間以上たって送ろうとしたときは、「ページを開き直してください」と出ます。

## 重複の札
「重複」の列に赤い札（例「重複 3」）が出ている反響は、**メールアドレスか携帯番号が同じ反響**が、ほかにもあるものです。注文・建売・中古の反響をまとめて見比べます。
- 数字は、同じお客様と思われる、ほかの反響の数です
- 札を押すと小さな画面が開き、相手の反響の事業（注文・建売・中古）・店舗・反響日・媒体・お名前・一致したもの（メール／携帯）・取込済みかどうかが見られます
- 相手が同じ事業の反響で、顧客DBに取り込み済みなら、「取込」の列に青いボタンが出ます。押すと、そのお客様の顧客情報が開きます（2026年12月から）。ほかの事業の反響は「取込済み」と出るだけで、開けません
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
- **Google 広告**（2026年12月から）：Google 広告から来たお客様は、Google 広告の管理画面から取り込んだ**キャンペーン・広告グループ・検索したキーワード**・クリックした日（検索かディスプレイか、スマホかパソコンか）が出ます。広告からの着地の表の「キャンペーン」の欄にも、同じ情報が出ます

> 注意：Google 広告の情報が出るのは、いまは PURE GROWTH が運用している広告だけです（Bander の広告は準備中）。また、Google 広告から取り込めるのはクリックから約90日までなので、それより前の反響には出ません。取り込みは6時間ごとなので、届いたばかりの反響は少しあとから出ます。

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
- 理由は、左のメニュー「顧客管理」の「ブラックリスト設定」の**備考**に日付つきで残ります。同じ人をもう一度登録したときは、前の理由の下に書き足されます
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
-- テーブル定義書（google_ad_clicks 新規・tracking_touches）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成
-- ---------------------------------------------------------------
-- ---------------------------------------------------------------
-- テーブル定義書（2 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.361）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- google_ad_clicks：Google 広告のクリック情報
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('google_ad_clicks', 'Google 広告のクリック情報', 'common', 'Google 広告の1クリック＝1行（v2.2.361）。主キーは gclid。
書くのは ② features/googleAds/importer.ts（Google Ads API の click_view。起動の2分後と6時間ごと。scheduler.ts）。初回は約90日前から、次からは最後の日の2日前から今日までを読み直して上書きする。
読むのは反響ごとの流入の一覧（request tracking_touches。features/tracking/touches.ts → list/TrackingTouches.tsx）。tracking_touches.gclid と結ぶ。
⚠️ 対象は .env の GOOGLE_ADS_ACCOUNTS の広告アカウント（MCC 国分ハウジンググループ経由）。⚠️ 画面に付けるのは PURE GROWTH の広告の着地だけ（googleAds/clicks.ts の GOOGLE_ADS_VENDORS）。
⚠️ Google が返すのは約90日前まで。それより古いクリックは取り込めない（取り込んだ行は消さない）。', '改修', '2.2.361', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'google_ad_clicks' AND column_name NOT IN ('gclid', 'brand', 'customer_id', 'click_date', 'campaign_id', 'campaign_name', 'ad_group_id', 'ad_group_name', 'keyword', 'match_type', 'device', 'network', 'click_type', 'slot', 'page_number', 'imported_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('google_ad_clicks', 'gclid', 'Google 広告のクリックID（tracking_touches.gclid と同じ値）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'brand', 'ブランドキー（GOOGLE_ADS_ACCOUNTS の左側。tracking_sites.brand と同じ）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'customer_id', '広告アカウントID（ハイフン無しの10桁）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'click_date', 'クリックした日（広告アカウントの時間帯）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'campaign_id', 'キャンペーンID', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'campaign_name', 'キャンペーン名', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'ad_group_id', '広告グループID（P-MAX などでは空）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'ad_group_name', '広告グループ名（広告グループの一覧から引く。P-MAX などでは空）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'keyword', '入札したキーワード（検索広告のときだけ。お客様が打ち込んだ語そのものではない）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'match_type', 'キーワードのマッチタイプ（EXACT 完全一致・PHRASE フレーズ一致・BROAD 部分一致）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'device', '端末（MOBILE・DESKTOP・TABLET など）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'network', '配信先（SEARCH 検索・CONTENT ディスプレイ・YOUTUBE・MIXED（P-MAX など）など）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'click_type', 'クリックの種類（URL_CLICKS など）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'slot', '広告の位置（SEARCH_TOP・SEARCH_OTHER など）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'page_number', '検索結果のページ番号（検索のときだけ）', '改修', '2.2.361', NOW()),
  ('google_ad_clicks', 'imported_at', '最後に取り込んだ日時', '改修', '2.2.361', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- tracking_touches：アクセス解析の着地（広告流入）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('tracking_touches', 'アクセス解析の着地（広告流入）', 'common', '広告などのパラメータ付きでサイトに着地した1回＝1行（v2.2.199）。数十万行ある。
書くのは ② の公開の受け口（tracker.js → POST /api/track/touch。features/tracking/touch.ts）。
読むのは「反響管理 → アクセス解析」（summary・detail・vendors など）と、反響ごとの流入の一覧（request tracking_touches。list/TrackingTouches.tsx）。
反響とは inquiry_customer.landing_params の khg_vid（無ければ gclid などのクリックID）で結ぶ。外部キーは無い。
⚠️ v2.2.361 gclid で google_ad_clicks（Google 広告から取り込んだキャンペーン・広告グループ・キーワード）と結ぶ。
⚠️ 整理の処理（maintenance.ts）は、この表は消さない。
⚠️ IP は保存しない（ip_hash だけ）。⚠️ v2.2.338 から IP で推定した国・都道府県（geo_country・geo_pref）を残す。
⚠️ v2.2.355 チームサマリーの Meta 広告（features/teamSummary/meta.ts）が、サイト・期間ごとに広告ID（utm_content）別の着地を数える。そのための索引 idx_tracking_touches_site_content（site_id, created_at, utm_content）を足した（表の行を読まずに数えられる）。', '改修', '2.2.361', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'tracking_touches' AND column_name NOT IN ('id', 'site_id', 'visitor_id', 'source', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'yclid', 'gad_source', 'gad_campaignid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'flyer', 'landing_url', 'referrer', 'user_agent', 'ip_hash', 'created_at', 'geo_country', 'geo_pref');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('tracking_touches', 'id', '連番', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'site_id', 'tracking_sites.id', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'visitor_id', 'ブラウザの localStorage の khg_vid（UUID）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'source', '流入元（フォームと同じ決め方：utm_source → Facebook/Instagram → Google → Yahoo → Flyer）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'gclid', 'Google 広告のクリックID（v2.2.361 google_ad_clicks.gclid と結ぶ）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'gbraid', 'Google 広告のクリックID（iOS アプリ向け）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'wbraid', 'Google 広告のクリックID（iOS ウェブ向け）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'fbclid', 'Meta（Facebook・Instagram）のクリックID', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'yclid', 'Yahoo! 広告のクリックID', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'gad_source', 'Google 広告が付けるパラメータ gad_source', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'gad_campaignid', 'Google 広告のキャンペーンID（gad_campaignid）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'utm_source', 'utm_source', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'utm_medium', 'utm_medium', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'utm_campaign', 'utm_campaign', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'utm_term', 'utm_term', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'utm_content', 'utm_content。⚠️ Meta 広告では広告ID（meta_ad_items.ad_id）が入る', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'flyer', 'チラシの識別（URL パラメータ flyer）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'landing_url', '着地したページ（? 以降を除く）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'referrer', '参照元', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'user_agent', 'ブラウザの User-Agent', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'ip_hash', 'IP は保存しない。SHA-256（ソルト付き）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'created_at', '着地した日時', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'geo_country', '国（v2.2.338）。IP から推定し、日本なら JP。海外・分からないときと、v2.2.338 より前の行は NULL。⚠️ IP は保存しない（② の features/tracking/geoip.ts が引くだけ）', '改修', '2.2.361', NOW()),
  ('tracking_touches', 'geo_pref', '都道府県（v2.2.338。例 鹿児島県）。日本で都道府県まで分かったときだけ。出どころは DB-IP の IP to City Lite（② が月に1回取り直す）。⚠️ スマホの回線は携帯会社の拠点の県になることがある。⚠️ 画面に出すときは「IP Geolocation by DB-IP」の表記が要る', '改修', '2.2.361', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
