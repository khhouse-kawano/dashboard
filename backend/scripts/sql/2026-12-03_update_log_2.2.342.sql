-- =====================================================================
-- v2.2.342 画面の上のラベル（見出し・メニュー名）とブックマーク ＋ 反響通知メールの「お問い合わせのきっかけ」を戻す ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

-- ブックマーク（事業ごとの画面の path の並び。JSON 例 {"order":["/company","/rank"]}）。⚠️ NULL＝0件
ALTER TABLE staff ADD COLUMN bookmarks TEXT NULL DEFAULT NULL COMMENT 'ブックマーク（JSON。事業ごとの画面のpathの並び）';

INSERT INTO update_log (version, date, note) VALUES
('2.2.342', '2026-12-03', '画面の上に「見出し　メニュー名」を出し、☆でブックマークに登録できるようにしました（左のメニューのいちばん上に「ブックマーク」）。反響通知メールの「お問い合わせのきっかけ」を元の書き方に戻しました。');

-- (append342: bk/tabledef342.sql)
-- ---------------------------------------------------------------
-- テーブル定義書（1 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.342）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- staff：ログイン権限（アカウント）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('staff', 'ログイン権限（アカウント）', 'common', 'Dashboard にログインする人のアカウント。1行が1人。ログイン（login.php・Google 認証）、トークンの確認（② gateway/auth.ts・middlewares/auth.ts、① token.php）、権限・担当事業の判定に使う。
画面はヘッダーの「システム管理 → ログイン権限」（header/system/EditAuth.tsx。② staffAdmin.ts の header_edit_auth / header_auth_insert / header_auth_update）。
⚠️ 人事マスタの staff_list とは別の表で、連携していない（片方に登録してももう片方には入らない）。
⚠️ password・api_token の値は SELECT で返さない・画面に出さない（列を明示して読む。`SELECT *` 禁止）。
⚠️ 入場できない相談は、まず shop（担当事業）が空・想定外の値でないかを見る。', '改修', '2.2.342', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'staff' AND column_name NOT IN ('id', 'name', 'brand', 'shop', 'mail', 'password', 'api_token', 'timestamp', 'url', 'heartbeat', 'log', 'flag', 'check_daily_action', 'last_login_at', 'last_logout_at', 'bookmarks');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('staff', 'id', '連番。staff_access_log.staff_id・kpi_analysis_history.staff_id などから参照される', '改修', '2.2.342', NOW()),
  ('staff', 'name', '氏名。⚠️ staff_list.name とは表記（空白の有無）が揃っていないことがある', '改修', '2.2.342', NOW()),
  ('staff', 'brand', '権限（店舗のブランドではない）。Master / BrandAdmin / Manager / ordinary / Consulting。ほかに insideSales（ISカレンダーの判定）・綴り違いの BrandAdimn・空が実データに残る。⚠️ 画面からは AUTH_BRANDS の値だけ保存できる', '改修', '2.2.342', NOW()),
  ('staff', 'shop', '担当事業（店舗名ではない）。order 注文 / spec 建売 / used 中古 / realty 不動産企画係 / all 全事業。⚠️ 空だとどの事業にも入れない（Category.tsx）。実データに construction もある', '改修', '2.2.342', NOW()),
  ('staff', 'mail', 'ログインのメールアドレス。⚠️ 重複させない（login.php がメールだけで本人を決める）', '改修', '2.2.342', NOW()),
  ('staff', 'password', 'パスワード。⚠️ 値は見ない。Google 認証へ移行後は読む処理なし。新しく書くときは bcrypt のハッシュ（古い行は平文のまま残る）', '改修', '2.2.342', NOW()),
  ('staff', 'api_token', 'ログイン中のトークン。⚠️ 値は見ない・返さない。ログインで発行、ログアウトで空にする（logout.php）', '改修', '2.2.342', NOW()),
  ('staff', 'timestamp', '最後にトークンを確かめた日時（get_token。画面を移るたびに書く）', '改修', '2.2.342', NOW()),
  ('staff', 'url', 'get_token のときに開いていた画面の URL', '改修', '2.2.342', NOW()),
  ('staff', 'heartbeat', '最後に在席の合図が届いた日時（20秒ごと。② accessLog.ts の heartbeat、予備は ① heartbeat.php）。オンラインの表示に使う', '改修', '2.2.342', NOW()),
  ('staff', 'log', '以前のアクセス記録（JSON の配列。{time,…}）。⚠️ v2.2.266 から書き足していない（今の記録は staff_access_log）。合計で数百MB あるので一覧で読まない。総アクセス時間の計算（header_auth_access_time）だけが1人ずつ読む', '改修', '2.2.342', NOW()),
  ('staff', 'flag', '1 = 有効。② staff.ts の一覧は flag = 1 だけを返す。画面から作ると 1', '改修', '2.2.342', NOW()),
  ('staff', 'check_daily_action', '注文営業の「要確認」モーダルで「確認しました」を押した日。今日なら出さない。NULL は一度も押していない（daily_action）', '改修', '2.2.342', NOW()),
  ('staff', 'last_login_at', '最後にログインした日時（v2.2.242）', '改修', '2.2.342', NOW()),
  ('staff', 'last_logout_at', '最後にログアウトした日時（v2.2.242）', '改修', '2.2.342', NOW()),
  ('staff', 'bookmarks', 'ブックマーク（v2.2.342）。事業ごとに、画面の上のラベルの☆で登録した画面の path を登録した順に並べた JSON（例 {"order":["/company","/rank"]}）。左のメニューのいちばん上の「ブックマーク」に出す。NULL は0件。② bookmarks.ts だけが読み書きする（1事業50件まで）', '改修', '2.2.342', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- (end append342: bk/tabledef342.sql)

-- (append342: bk/guide342.sql)
-- ---------------------------------------------------------------
-- 業務ガイドの記事（3本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- common/screen-104.md：左のメニュー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '左のメニュー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('左のメニュー', 'common', '画面の使い方', '左のメニューは見出しごとにまとまり、開閉・幅・アイコンだけの表示を人ごとに覚えます（2026年12月から）。', '画面の左にある紺色のメニューです。各画面へ移るときに使います。2026年12月から、項目を「数値管理」「顧客管理」などの見出しごとにまとめ、見出しの開閉・メニューの幅・アイコンだけの細い表示を選べるようになりました。選んだ状態はログインしている人ごとに覚えるので、別のパソコンで開いても同じ形で出ます。

## 見出し（注文営業）
- **ブックマーク**：自分で☆を付けた画面（いちばん上。くわしくは[[ブックマーク]]）
- **数値管理**：Claudeによる分析・全社報告用フォーマット・チームサマリー・店舗・担当別反響・反響MAP・マーケット情報・金利データ・月次日報・営業別契約率・契約数ランキング・重複反響サマリー・アクセス解析・架電状況・紹介キャンペーン・集客イベント・Google口コミ
- **顧客管理**：反響一覧・顧客DB・ISカレンダー・ブラックリスト設定・事後アンケート・アンバサダー反響・紹介キャンペーン・集客イベント・おうちづくりフェスタ2026
- **予算管理**：店舗別広告費・販促媒体別広告費・予算詳細
- **KPI推移**：店舗別反響推移・販促媒体別反響推移
- **イベント管理**：カレンダー・キャンペーン管理・K-snap登録・オーナーズハウス・オーナーズハウス募集・集客イベント
- **他社動向**：他社広告ライブラリ・他社資料・競合サマリー・Claudeによる競合分析
- **システム管理**：店舗編集・スタッフ編集・追加・権限編集 など

建売営業・中古リノベも同じ見出しでまとめています（建売営業は「土地仕入」の見出しもあります）。不動産企画係は、今までの見出しの下に「他社動向」「システム管理」があります。権限で見られない項目はメニューに出ません。

2026年12月から、画面のいちばん上にあったメニューもここへ移しました。どこへ移ったかは[[ヘッダーのメニュー]]にまとめてあります。

「紹介キャンペーン」「集客イベント」は、数値管理（サマリー）・顧客管理（反響一覧）などに同じ名前で出ます。開いた画面のいちばん上に「顧客管理　紹介キャンペーン」のように、見出しとメニューの名前が出るので、どの画面かはそこで分かります。

## 見出しを開く・閉じる
- 見出しの名前を押すと、その見出しの項目を隠したり出したりできます
- はじめは「他社動向」「システム管理」だけ閉じていて、ほかは開いています。あまり使わない見出しは閉じておくとメニューが短くなります
- 開け閉めした見出しは、次に開いたときもそのままです

## 幅を変える
- メニューの右の端にマウスを乗せると、青い線が出ます。そのまま左右にドラッグすると幅が変わります（いちばん細くて160px、いちばん広くて360px）
- 青い線をダブルクリックすると、元の幅に戻ります
- 名前は折り返さずに1行で出します。入りきらない名前は「…」で切れるので、幅を広げてください

## アイコンだけの細い表示
- 画面のいちばん上、左の端の「≡」を押すと、メニューがアイコンだけの細い表示になり、右側の画面が広く使えます
- アイコンにマウスを乗せると、項目の名前が出ます
- 未同期・来場未入力・失注未入力の件数は、アイコンの右上の赤い点で知らせます。件数は元の表示に戻すと見られます
- もう一度「≡」を押すと元に戻ります

## 縦に入りきらないとき
メニューが画面の高さに入りきらないときは、メニューの中だけを上下にスクロールできます。右側の画面は動きません。

## スマートフォン
スマートフォンでは、今までどおり左上の「≡」でメニューを開きます。見出しの開閉は使えますが、アイコンだけの表示と幅の変更はパソコンだけです。

> 注意：開閉や幅は、少し待ってから保存します。変えてすぐにブラウザを閉じると、前の状態に戻っていることがあります。

関連：[[ブックマーク]]・[[ヘッダーのメニュー]]・[[業務ガイドの使い方]]
', 104, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-105.md：ヘッダーのメニュー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'ヘッダーのメニュー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('ヘッダーのメニュー', 'common', '画面の使い方', '画面のいちばん上にあったメニューは、2026年12月に左のメニューへ移しました。どこへ移ったかの一覧。', '画面のいちばん上に並んでいたメニュー（システム管理・反響管理・他社動向・活動サマリー・架電状況・公式アンバサダー・紹介キャンペーン・集客イベント・Google口コミ）と、「Claudeによる分析」「マーケット情報」「金利データ」「業務ガイド」のボタンは、2026年12月に[[左のメニュー]]へ移しました。画面のいちばん上には、左のメニューを細くする「≡」と、Dashboard のロゴ（押すとトップの事業を選ぶ画面）だけが残っています。トップでは、この帯も出ません。

画面そのものと、ブラウザの上のアドレス（URL）は変わっていません。ブックマークもそのまま使えます。

## どこへ移ったか
- **数値管理**：Claudeによる分析（いちばん上）・マーケット情報・金利データ・月次日報・営業別契約率・契約数ランキング・重複反響サマリー・アクセス解析・架電状況・紹介キャンペーン（紹介キャンペーンサマリー）・集客イベント（集客サマリー）・Google口コミ（口コミ集計）
- **顧客管理**：ブラックリスト設定・事後アンケート・アンバサダー反響（公式アンバサダーの反響一覧）・紹介キャンペーン（紹介キャンペーンの反響一覧）・集客イベント（集客イベントの反響一覧）・おうちづくりフェスタ2026
- **イベント管理**：オーナーズハウス募集・集客イベント（フォーム作成）
- **他社動向**：他社広告ライブラリ・他社資料・競合サマリー・Claudeによる競合分析
- **システム管理**：今までのシステム管理の項目・販促媒体設定・アンバサダー管理・集客イベント広告費（イベントの広告費入力）

「他社動向」と「システム管理」は、はじめは閉じています。見出しを押すと開きます。

## 移さなかったもの
- **業務ガイド**のボタン：左のメニューの「業務ガイドを探す」から読めるので、なくしました。別のウインドウで開きたいときは、右上のパネルのボタンを使います
- **アクションボード**：右上の「要確認」から開きます
- **広告費シミュレーター**：メニューから外しました（管理者はアドレスを直接入れると開けます）
- **架電状況**は、ログインしている事業の表だけをメニューに出します

## 開いた画面
- 画面のいちばん上に「数値管理　重複反響サマリー」のように、左のメニューのどこにあるかが出ます。名前の右の☆でブックマークにも登録できます（[[ブックマーク]]）
- 前の画面に戻るときは、ブラウザの「戻る」を押すか、ほかのメニューを押します。閉じるボタンはありません

> 注意：「集客イベント広告費」などで入力の途中にほかの画面へ移ると、まだ登録していない内容は消えます。移る前に「登録」や「修正」を押してください。

## 見られる人
次の項目は見られる人が決まっています。見られない項目はメニューに出ません。見られる人が決まっている項目には、メニューで名前の横に鍵の印が付きます。
- **ローン情報更新**・**セキュリティログ**・**ポータル連携ログ**・**アクセス記録**・**SatBaseサマリー**：管理者だけ
- **テーブル定義書**：管理者のうち決まった人だけ
- **アクセス解析**・**営業別契約率**・**予算テーブル**：管理者・ブランド管理者だけ
- **Claudeによる分析**・**共有レポート**：管理者・ブランド管理者・マネージャーだけ
- **架電ステータス**：管理者・インサイドセールスだけ

> 見られない画面を、アドレスを直接入れて開いたときは「この画面を見る権限がありません」と出ます。

## 項目ごとの記事
- [[重複反響サマリー]]
- [[紹介キャンペーンサマリー]]
- [[営業別契約率]]
- [[契約数ランキング]]
- [[Claudeによる分析]]
- [[アクセス解析]]
- [[アンバサダーの反響一覧]]
- [[オーナーズハウス募集]]
- [[スタッフ編集・追加]]
- [[権限編集]]
- [[店舗編集]]
- [[セキュリティログ]]
- [[ポータル連携ログ]]
- [[アクセス記録]]
- [[共有レポート]]
- [[架電ステータスの設定]]
- [[予算テーブル]]
- [[イベントの広告費入力]]
', 105, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-106.md：ブックマーク
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'ブックマーク';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('ブックマーク', 'common', '画面の使い方', 'よく使う画面に☆を付けると、左のメニューのいちばん上の「ブックマーク」にまとまります（2026年12月から）。', 'よく使う画面に☆を付けておくと、左のメニューのいちばん上にある「ブックマーク」にまとまり、すぐに開けます。☆はログインしている人ごとに覚えるので、別のパソコンで開いても同じものが出ます。

## 画面の上の名前
2026年12月から、どの画面でもいちばん上に「数値管理　全社報告用フォーマット」のように、左のメニューの見出しと画面の名前が出ます。今まで画面ごとに出ていた名前（「顧客DB（注文事業）」など）は、ここにまとめたので出なくなりました。どの事業の画面かは、画面のいちばん上の帯の右の札（注文営業など）で分かります。

## ブックマークに登録する
- 画面のいちばん上の名前の右にある☆を押します。黄色の★になれば登録できています
- 左のメニューの項目にマウスを乗せると、名前の右に☆が出ます。そこを押しても登録できます（画面は移りません）
- 登録すると、画面の真ん中に「数値管理 全社報告用フォーマットをブックマーク登録しました」と2秒だけ出て、左のメニューの「ブックマーク」にすぐ加わります
- 「ブックマーク」の中は、登録した順に並びます

## ブックマークを外す
- 黄色の★をもう一度押すと外れます。画面の上の★でも、左のメニューの★でも外せます
- 外すと「ブックマーク」からすぐ消えます

## 気をつけること
- ブックマークは事業ごとです。注文営業で登録した画面は、注文営業のメニューにだけ出ます
- 1つの事業で50件まで登録できます
- まだ1件も登録していないときは、「ブックマーク」の中に☆の押し方の案内が出ます
- 見る権限が無くなった画面は、登録していても「ブックマーク」に出ません

> 注意：通信がうまくいかなかったときは「ブックマークを保存できませんでした」と出て、押す前の状態に戻ります。少し待ってからもう一度押してください。

関連：[[左のメニュー]]
', 106, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- (end append342: bk/guide342.sql)
