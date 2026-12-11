-- =====================================================================
-- v2.2.377 kh-house.jp のエリア別LP（鹿児島・宮崎・熊本・大分）と、LP に出す契約数の GET ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.377', '2026-12-11', 'kh-house.jp にエリア別のLP（鹿児島・宮崎・熊本・大分）を作りました。県ごとの契約数をダッシュボードから読んで表示し、来場予約はその県の店舗だけを選べます。');

-- ---------------------------------------------------------------
-- 業務ガイドの記事（1本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- order/screen-185.md：エリア別LP（kh-house.jp）
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'エリア別LP（kh-house.jp）';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('エリア別LP（kh-house.jp）', 'order', '画面の使い方', 'kh-house.jp の県ごとのページ（鹿児島・宮崎・熊本・大分）。ダッシュボードの契約数を出し、来場予約はその県の店舗だけを選べる。', '国分ハウジングのホームページ（kh-house.jp）に、県ごとの広告用のページ（LP）があります（2026年12月から）。広告の飛び先に使います。

- 鹿児島県：https://kh-house.jp/area/kagoshima/
- 宮崎県：https://kh-house.jp/area/miyazaki/
- 熊本県：https://kh-house.jp/area/kumamoto/
- 大分県：https://kh-house.jp/area/oita/

## 県で変わるところ
県で変わるのは、いちばん上の「実績の数」と、来場予約で選べる店舗の2つだけです。ほかの内容は4つのページで同じです。

- **鹿児島県・宮崎県**：「鹿児島県内契約数 ●●棟」。1年前の月から今月までの契約の数です（例 2025年12月〜2026年12月）
- **熊本県**：「熊本県に出店して1年11ヶ月で ●●棟契約」。2025年1月から今月までの契約の数です
- **大分県**：「大分県に出店して2年11ヶ月で ●●棟契約」。起点は「マーケット情報」で見られる、大分県で自社がいちばん初めに着工した月です
- 来場予約で選べる店舗
  - 鹿児島県：鹿児島店・姶良店・霧島店・薩摩川内店・鹿屋店・出水阿久根店・加世田店
  - 宮崎県：都城店・宮崎店・延岡店
  - 熊本県：八代店・熊本店
  - 大分県：大分店（はじめから選ばれています）

## 実績の数の出どころ
- 受注完工のスプレッドシート（「受注完工【KHG】」）から取り込んだ契約のうち、国分ハウジングの注文住宅で、解約でないものを数えます
- 県は**建築地の県**です（担当の店舗の県ではありません）
- 数は1時間ごとに数え直します。スプレッドシートの取り込みが止まると、ページの数も増えません
- 数が取れないときは、実績の行を出さずにページを表示します

> 要確認：「着工棟数No.1」の表記（※住宅産業研究所調べ）は、調査の年度が変わったら確かめてください。

## ページの中身（全エリア共通）
- 上のリンク：豊富なラインナップ・国分ハウジングの性能・資料請求・来場予約する
- 豊富なラインナップ：平屋・2階建て・Fit
- 国分ハウジングの性能：基礎・構造、断熱・遮熱、換気、設備、Kダンパー、保証
- オーナー様の声：ホームページの「施工実例・お客様インタビュー」の記事をすべて読み込みます。はじめは4件、「もっと見る」で枠の中をスクロールして続きが出ます。写真を押すと記事が開き、「お近くの店舗に相談する」で来場予約へ移ります
  - ホームページに記事を足すと、このページにも自動で出ます
- 資料請求：ホームページの資料請求のページへ移ります

## 来場予約が届いたら
- キャンペーン「20260000【KH共通】エリアターゲティングLP」の反響として届きます
- どの県のページから来たかは、反響の URL（/area/kagoshima/ など）で分かります

> 注意：通知先とお客様へのサンクスメールは、ダッシュボードのキャンペーン設定で決めます。キャンペーンを登録していないと通知が届きません。
', 185, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- ---------------------------------------------------------------
-- テーブル定義書（1 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.377）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- contract_customer：契約者一覧（受注完工）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('contract_customer', '契約者一覧（受注完工）', 'common', '注文住宅（と一部の建売）の契約者一覧。スプレッドシート「受注完工【KHG】」の CSV から取り込む。1行＝1契約者（CSV の1行）。
取り込みは backend-express/scripts/import-construction-csv.mjs。読むのは市況分析（Market）の「KHGの着工棟数」（① market_construction.php）と、kh-house.jp のエリア別LPの契約数（② areaLp/stats.ts の area_lp_stats。v2.2.377。注文・解約でない・事業所が KH〜・建築地の県 pref・契約計上年月日 contractDate で数え、大分の起点は pref の最初の着工月）。
2026-08-26 に作り直した（backend-express/scripts/sql/2026-08-26_market_construction.sql）。日付列は date 型にし、日付でない値（解約・未定・未入力・工程表無し）は status に逃がしている。
⚠️ 建売の着工は物件単位の kaeru_building で数える（契約者一覧には未販売の着工物件が載らないため）。⚠️ 氏名にサロゲートペアがあるので utf8mb4 のまま扱う。', '改修', '2.2.377', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'contract_customer' AND column_name NOT IN ('id', 'name', 'contractDate', 'constructionDate', 'completionDate', 'handoverDate', 'status', 'staff', 'section', 'shop', 'category', 'address', 'pref', 'sourceRow');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('contract_customer', 'id', '連番（自動採番）', '改修', '2.2.377', NOW()),
  ('contract_customer', 'name', '邸名（契約者名）', '改修', '2.2.377', NOW()),
  ('contract_customer', 'contractDate', '契約計上年月日', '改修', '2.2.377', NOW()),
  ('contract_customer', 'constructionDate', '着工予定日（済は実績）', '改修', '2.2.377', NOW()),
  ('contract_customer', 'completionDate', '完工予定日（済は実績）', '改修', '2.2.377', NOW()),
  ('contract_customer', 'handoverDate', '引渡年月日（済は実績）', '改修', '2.2.377', NOW()),
  ('contract_customer', 'status', '日付列に入っていた非日付値（解約/未定/未入力/工程表無し）', '改修', '2.2.377', NOW()),
  ('contract_customer', 'staff', '営業担当', '改修', '2.2.377', NOW()),
  ('contract_customer', 'section', '営業所属課', '改修', '2.2.377', NOW()),
  ('contract_customer', 'shop', '事業所', '改修', '2.2.377', NOW()),
  ('contract_customer', 'category', '注文 / 建売。事業所に「かえる」を含むかで判定', '改修', '2.2.377', NOW()),
  ('contract_customer', 'address', '建築地', '改修', '2.2.377', NOW()),
  ('contract_customer', 'pref', '県', '改修', '2.2.377', NOW()),
  ('contract_customer', 'sourceRow', '元CSVの行番号（差し戻し調査用）', '改修', '2.2.377', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);