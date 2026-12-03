-- =====================================================================
-- v2.2.338 広告流入の着地（tracking_touches）に、流入の地域（国・都道府県）を記録する ＋ update_log ＋ テーブル定義書
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。
-- ⚠️ 先に 2026-12-03_tracking_touches_geo.sql（列を足す）を流すこと。⚠️ update_log の INSERT は1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.338', '2026-12-03', '広告などから自社サイトに来た記録に、どの都道府県からの流入か（IP から推定）を残すようにしました。画面はまだありません（データがたまってから、アクセス解析に出します）。');

-- (append338: bk/tabledef338.sql)
-- ---------------------------------------------------------------
-- テーブル定義書（1 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.338）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- tracking_touches：アクセス解析の着地（広告流入）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('tracking_touches', 'アクセス解析の着地（広告流入）', 'common', '広告などのパラメータ付きでサイトに着地した1回＝1行（v2.2.199）。数十万行ある。
書くのは ② の公開の受け口（tracker.js → POST /api/track/touch。features/tracking/touch.ts）。
読むのは「反響管理 → アクセス解析」（summary・detail・vendors など）と、反響ごとの流入の一覧（request tracking_touches。list/TrackingTouches.tsx）。
反響とは inquiry_customer.landing_params の khg_vid（無ければ gclid などのクリックID）で結ぶ。外部キーは無い。
⚠️ 整理の処理（maintenance.ts）は、この表は消さない。
⚠️ IP は保存しない（ip_hash だけ）。⚠️ v2.2.338 から IP で推定した国・都道府県（geo_country・geo_pref）を残す。', '改修', '2.2.338', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'tracking_touches' AND column_name NOT IN ('id', 'site_id', 'visitor_id', 'source', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'yclid', 'gad_source', 'gad_campaignid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'flyer', 'landing_url', 'referrer', 'user_agent', 'ip_hash', 'created_at', 'geo_country', 'geo_pref');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('tracking_touches', 'id', '連番', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'site_id', 'tracking_sites.id', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'visitor_id', 'ブラウザの localStorage の khg_vid（UUID）', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'source', '流入元（フォームと同じ決め方：utm_source → Facebook/Instagram → Google → Yahoo → Flyer）', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'gclid', 'Google 広告のクリックID', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'gbraid', 'Google 広告のクリックID（iOS アプリ向け）', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'wbraid', 'Google 広告のクリックID（iOS ウェブ向け）', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'fbclid', 'Meta（Facebook・Instagram）のクリックID', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'yclid', 'Yahoo! 広告のクリックID', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'gad_source', 'Google 広告が付けるパラメータ gad_source', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'gad_campaignid', 'Google 広告のキャンペーンID（gad_campaignid）', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'utm_source', 'utm_source', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'utm_medium', 'utm_medium', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'utm_campaign', 'utm_campaign', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'utm_term', 'utm_term', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'utm_content', 'utm_content。⚠️ Meta 広告では広告ID（meta_ad_items.ad_id）が入る', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'flyer', 'チラシの識別（URL パラメータ flyer）', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'landing_url', '着地したページ（? 以降を除く）', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'referrer', '参照元', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'user_agent', 'ブラウザの User-Agent', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'ip_hash', 'IP は保存しない。SHA-256（ソルト付き）', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'created_at', '着地した日時', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'geo_country', '国（v2.2.338）。IP から推定し、日本なら JP。海外・分からないときと、v2.2.338 より前の行は NULL。⚠️ IP は保存しない（② の features/tracking/geoip.ts が引くだけ）', '改修', '2.2.338', NOW()),
  ('tracking_touches', 'geo_pref', '都道府県（v2.2.338。例 鹿児島県）。日本で都道府県まで分かったときだけ。出どころは DB-IP の IP to City Lite（② が月に1回取り直す）。⚠️ スマホの回線は携帯会社の拠点の県になることがある。⚠️ 画面に出すときは「IP Geolocation by DB-IP」の表記が要る', '改修', '2.2.338', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
