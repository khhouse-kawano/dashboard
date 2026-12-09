-- =====================================================================
-- v2.2.362 Google 広告の取り込みの直し（MCC の ID・配信先の名前） ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.362', '2026-12-08', '流入履歴の Google 広告の配信先に、Discover・Gmail・Googleマップを表示するようにしました。');

-- ---------------------------------------------------------------
-- テーブル定義書（google_ad_clicks の network の説明）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成
-- ---------------------------------------------------------------
-- ---------------------------------------------------------------
-- テーブル定義書（1 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.362）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- google_ad_clicks：Google 広告のクリック情報
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('google_ad_clicks', 'Google 広告のクリック情報', 'common', 'Google 広告の1クリック＝1行（v2.2.361）。主キーは gclid。
書くのは ② features/googleAds/importer.ts（Google Ads API の click_view。起動の2分後と6時間ごと。scheduler.ts）。初回は約90日前から、次からは最後の日の2日前から今日までを読み直して上書きする。
読むのは反響ごとの流入の一覧（request tracking_touches。features/tracking/touches.ts → list/TrackingTouches.tsx）。tracking_touches.gclid と結ぶ。
⚠️ 対象は .env の GOOGLE_ADS_ACCOUNTS の広告アカウント（MCC 国分ハウジンググループ経由）。⚠️ 画面に付けるのは PURE GROWTH の広告の着地だけ（googleAds/clicks.ts の GOOGLE_ADS_VENDORS）。
⚠️ Google が返すのは約90日前まで。それより古いクリックは取り込めない（取り込んだ行は消さない）。', '改修', '2.2.362', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'google_ad_clicks' AND column_name NOT IN ('gclid', 'brand', 'customer_id', 'click_date', 'campaign_id', 'campaign_name', 'ad_group_id', 'ad_group_name', 'keyword', 'match_type', 'device', 'network', 'click_type', 'slot', 'page_number', 'imported_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('google_ad_clicks', 'gclid', 'Google 広告のクリックID（tracking_touches.gclid と同じ値）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'brand', 'ブランドキー（GOOGLE_ADS_ACCOUNTS の左側。tracking_sites.brand と同じ）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'customer_id', '広告アカウントID（ハイフン無しの10桁）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'click_date', 'クリックした日（広告アカウントの時間帯）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'campaign_id', 'キャンペーンID', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'campaign_name', 'キャンペーン名', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'ad_group_id', '広告グループID（P-MAX などでは空）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'ad_group_name', '広告グループ名（広告グループの一覧から引く。P-MAX などでは空）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'keyword', '入札したキーワード（検索広告のときだけ。お客様が打ち込んだ語そのものではない）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'match_type', 'キーワードのマッチタイプ（EXACT 完全一致・PHRASE フレーズ一致・BROAD 部分一致）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'device', '端末（MOBILE・DESKTOP・TABLET など）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'network', '配信先（SEARCH 検索・SEARCH_PARTNERS・CONTENT ディスプレイ・YOUTUBE・DISCOVER・GMAIL・MAPS・MIXED（P-MAX など））', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'click_type', 'クリックの種類（URL_CLICKS など）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'slot', '広告の位置（SEARCH_TOP・SEARCH_OTHER など）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'page_number', '検索結果のページ番号（検索のときだけ）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'imported_at', '最後に取り込んだ日時', '改修', '2.2.362', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
