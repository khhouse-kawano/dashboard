-- =====================================================================
-- v2.2.338 tracking_touches に流入の地域（国・都道府県）の列を足す
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 何度流してもよい（IF NOT EXISTS）
-- ⚠️ ② を上げる前に流すこと（列が無いと、② の着地の受け付け（/api/track/touch）の保存が失敗する）
-- ⚠️ 表の最後に足す（50万行あるが、最後に NULL の列を足すだけなので表の作り直しは起きない）
--
-- geo_country … 国。日本なら 'JP'。海外・分からないときは NULL
-- geo_pref    … 都道府県（例 '鹿児島県'）。日本で都道府県まで分かったときだけ
-- ⚠️ IP から推定した値（DB-IP の IP to City Lite。② の features/tracking/geoip.ts）。スマホの回線は携帯会社の拠点の県になることがある
-- ⚠️ 今までの行は NULL のまま（IP を残していないので、あとから入れられない）
-- =====================================================================

ALTER TABLE tracking_touches
  ADD COLUMN IF NOT EXISTS geo_country CHAR(2) NULL DEFAULT NULL COMMENT '国（IP から推定。日本は JP）',
  ADD COLUMN IF NOT EXISTS geo_pref VARCHAR(10) NULL DEFAULT NULL COMMENT '都道府県（IP から推定）';

-- 確認（⚠️ ① では information_schema を読めない（#1044）ので SHOW COLUMNS で見る）。2行出ればよい
SHOW COLUMNS FROM tracking_touches WHERE Field IN ('geo_country', 'geo_pref');
