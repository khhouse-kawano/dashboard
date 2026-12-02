-- =====================================================================
-- v2.2.325 今いる顧客の認知媒体（awareness_media）を埋める ＋ ホームページ反響の反響媒体をラストクリック媒体に直す
--   対象：master_data（注文）・master_data_kaeru（建売）
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ 2026-12-01_update_log_2.2.325.sql（awareness_media の列）のあとに流す。
-- ⚠️ 決まり（2026-12-01 の指示）:
--   1. ポータル反響（portal_flag = 1）              … 認知媒体 ＝ 反響媒体（sales_promotion_name）。反響媒体はそのまま
--   2. ホームページ反響で landing_params から媒体が分かる … 認知媒体 ＝ 今の反響媒体、反響媒体 ＝ landing_params から分かるラストクリック媒体
--      （⚠️ 判定は ② backend-express/src/features/inquiryMedia/lastClick.ts の classifyParams を SQL に写したもの。訪問の記録は見ない）
--   3. それ以外（landing_params が無い・広告の情報が無い） … 認知媒体 ＝ 反響媒体と同じ値。反響媒体はそのまま
--   認知媒体に入れるときは表記をそろえる（下の「表記のそろえ方」）。媒体ではない値（同意・特典の【A】…・ホームページ反響・未設定）は入れない（空のまま）
-- ⚠️ 認知媒体がもう入っている顧客は触らない（取込や顧客情報で入れた値を上書きしない）。
-- ⚠️ 何度流しても同じ結果：対象は「認知媒体が空で、反響媒体が 0 の表に残した流す前の値のまま」の顧客だけ。
-- ⚠️ 流す前の値を master_data_media_bk_20261201 / master_data_kaeru_media_bk_20261201 に残す（戻すときは末尾の「戻し方」）。
-- ⚠️ ① は SQL_SAFE_UPDATES のため、キー以外の WHERE の UPDATE を挟む。
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. 流す前の値を残す（⚠️ 何度流しても最初の値のまま。2回目以降は INSERT IGNORE で増えない）
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS master_data_media_bk_20261201 (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    sales_promotion_name TEXT NULL,
    awareness_media TEXT NULL,
    saved_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='v2.2.325 認知媒体の埋め込み前の master_data の反響媒体・認知媒体（戻す用）';
CREATE TABLE IF NOT EXISTS master_data_kaeru_media_bk_20261201 (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    sales_promotion_name TEXT NULL,
    awareness_media TEXT NULL,
    saved_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='v2.2.325 認知媒体の埋め込み前の master_data_kaeru の反響媒体・認知媒体（戻す用）';

INSERT IGNORE INTO master_data_media_bk_20261201 (id, sales_promotion_name, awareness_media)
SELECT id, sales_promotion_name, awareness_media FROM master_data WHERE awareness_media IS NULL;
INSERT IGNORE INTO master_data_kaeru_media_bk_20261201 (id, sales_promotion_name, awareness_media)
SELECT id, sales_promotion_name, awareness_media FROM master_data_kaeru WHERE awareness_media IS NULL;

-- ---------------------------------------------------------------------
-- 1. 顧客ごとに「認知媒体に入れる値」「ラストクリック媒体」を求める（一時表。⚠️ 接続を切ると消える）
--   表記のそろえ方（aw）:
--     改行を除く → 「、」を「,」に → 名前ごとに 公式LINE→ALLGRIT・athome→アットホーム・Youtube→YouTube・ハガキDM→ハガキ/DM
--     → 同意・【…】・ホームページ反響・未設定・空 は NULL
--   ラストクリック媒体（lc）: landing_params の utm_source（小文字・+ と空白を除く・%2f を /）・utm_medium・クリック ID から
--   ⚠️ 「&utm_source=」「&utm_medium=」（どちらも12文字）は SUBSTRING(…, 13) で切る。⚠️ REGEXP_REPLACE は使わない
--     （MariaDB は表に書き込む文の中で空の文字に REGEXP_REPLACE を掛けると「Regex error 'NULL argument passed'」で止まる。SELECT だけなら通る）
-- ---------------------------------------------------------------------
DROP TEMPORARY TABLE IF EXISTS tmp_awareness_order;
CREATE TEMPORARY TABLE tmp_awareness_order AS
SELECT b.id, b.portal_flag,
       CASE WHEN b.t = '' OR b.t REGEXP '^(同意|ホームページ反響|未設定)$' OR b.t LIKE '【%' THEN NULL ELSE TRIM(BOTH ',' FROM b.t2) END AS aw,
       -- [lastclick-case-start]
       CASE
         WHEN b.lp = '' THEN NULL
         WHEN b.lp REGEXP '&(gclid|gbraid|wbraid)=[^&]' OR b.s = 'google' THEN 'Google広告'
         WHEN b.lp REGEXP '&yclid=[^&]' OR b.s = 'yahoo' THEN 'Yahoo!広告'
         WHEN b.s = 'tiktok' THEN 'TikTok広告'
         WHEN b.s = 'line' THEN IF(b.m REGEXP '^(cpc|ppc|paid|display|banner|lap|cpm|ad|ads|sem)', 'LINE広告', 'LINE')
         WHEN b.s IN ('meta', 'meta-sitelink', 'fb/ig', 'fg/ib', 'fb', 'ig', 'an', 'th', 'facebook', 'instagram', 'facebook/instagram', 'threads') THEN
           CASE WHEN b.m REGEXP '^(cpc|ppc|paid|display|banner|lap|cpm|ad|ads|sem)' OR b.s NOT IN ('ig', 'instagram', 'facebook', 'threads') THEN 'Meta広告'
                WHEN b.s = 'threads' THEN 'Threads' WHEN b.s = 'facebook' THEN 'Facebook' ELSE 'Instagram' END
         WHEN b.s = 'youtube' THEN 'YouTube'
         WHEN b.lp REGEXP '&flyer=[^&]' OR b.s IN ('flyer', 'flier', 'posting', 'living', 'introductory', 'qr', 'dm') THEN 'チラシ・QR'
         WHEN b.s REGEXP 'chatgpt|openai|perplexity|gemini\\.google|copilot|claude\\.ai' THEN 'AI検索'
         WHEN b.s <> '' THEN 'その他'
         WHEN b.lp REGEXP '&fbclid=[^&]' THEN 'Instagram/Facebook'
         ELSE NULL
       END AS lc
       -- [lastclick-case-end]
  FROM (
    SELECT a.id, a.portal_flag, a.t, a.lp,
           REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(CONCAT(',', a.t, ','), ',公式LINE,', ',ALLGRIT,'), ',athome,', ',アットホーム,'), ',Youtube,', ',YouTube,'), ',ハガキDM,', ',ハガキ/DM,'), ',,', ',') AS t2,
           REPLACE(REPLACE(REPLACE(REPLACE(SUBSTRING(IFNULL(REGEXP_SUBSTR(a.lp, '&utm_source=[^&]*'), ''), 13), '+', ''), '%20', ''), ' ', ''), '%2f', '/') AS s,
           REPLACE(REPLACE(REPLACE(SUBSTRING(IFNULL(REGEXP_SUBSTR(a.lp, '&utm_medium=[^&]*'), ''), 13), '+', ''), '%20', ''), ' ', '') AS m
      FROM (
        SELECT d.id, IFNULL(d.portal_flag, 0) AS portal_flag,
               TRIM(REPLACE(REPLACE(REPLACE(IFNULL(d.sales_promotion_name, ''), '\r', ''), '\n', ''), '、', ',')) AS t,
               IF(IFNULL(d.landing_params, '') = '', '', CONCAT('&', LOWER(TRIM(LEADING '?' FROM d.landing_params)), '&')) AS lp
          -- [source-start] ⚠️ まだ流していない顧客だけ（認知媒体が空で、反響媒体が流す前の値のまま）。2回目に流したとき、ラストクリックに直した反響媒体を認知媒体に写さないため
          FROM master_data d
          JOIN master_data_media_bk_20261201 k ON k.id = d.id
         WHERE d.awareness_media IS NULL AND d.sales_promotion_name <=> k.sales_promotion_name
          -- [source-end]
      ) a
  ) b;

DROP TEMPORARY TABLE IF EXISTS tmp_awareness_kaeru;
CREATE TEMPORARY TABLE tmp_awareness_kaeru AS
SELECT b.id, b.portal_flag,
       CASE WHEN b.t = '' OR b.t REGEXP '^(同意|ホームページ反響|未設定)$' OR b.t LIKE '【%' THEN NULL ELSE TRIM(BOTH ',' FROM b.t2) END AS aw,
       CASE
         WHEN b.lp = '' THEN NULL
         WHEN b.lp REGEXP '&(gclid|gbraid|wbraid)=[^&]' OR b.s = 'google' THEN 'Google広告'
         WHEN b.lp REGEXP '&yclid=[^&]' OR b.s = 'yahoo' THEN 'Yahoo!広告'
         WHEN b.s = 'tiktok' THEN 'TikTok広告'
         WHEN b.s = 'line' THEN IF(b.m REGEXP '^(cpc|ppc|paid|display|banner|lap|cpm|ad|ads|sem)', 'LINE広告', 'LINE')
         WHEN b.s IN ('meta', 'meta-sitelink', 'fb/ig', 'fg/ib', 'fb', 'ig', 'an', 'th', 'facebook', 'instagram', 'facebook/instagram', 'threads') THEN
           CASE WHEN b.m REGEXP '^(cpc|ppc|paid|display|banner|lap|cpm|ad|ads|sem)' OR b.s NOT IN ('ig', 'instagram', 'facebook', 'threads') THEN 'Meta広告'
                WHEN b.s = 'threads' THEN 'Threads' WHEN b.s = 'facebook' THEN 'Facebook' ELSE 'Instagram' END
         WHEN b.s = 'youtube' THEN 'YouTube'
         WHEN b.lp REGEXP '&flyer=[^&]' OR b.s IN ('flyer', 'flier', 'posting', 'living', 'introductory', 'qr', 'dm') THEN 'チラシ・QR'
         WHEN b.s REGEXP 'chatgpt|openai|perplexity|gemini\\.google|copilot|claude\\.ai' THEN 'AI検索'
         WHEN b.s <> '' THEN 'その他'
         WHEN b.lp REGEXP '&fbclid=[^&]' THEN 'Instagram/Facebook'
         ELSE NULL
       END AS lc
  FROM (
    SELECT a.id, a.portal_flag, a.t, a.lp,
           REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(CONCAT(',', a.t, ','), ',公式LINE,', ',ALLGRIT,'), ',athome,', ',アットホーム,'), ',Youtube,', ',YouTube,'), ',ハガキDM,', ',ハガキ/DM,'), ',,', ',') AS t2,
           REPLACE(REPLACE(REPLACE(REPLACE(SUBSTRING(IFNULL(REGEXP_SUBSTR(a.lp, '&utm_source=[^&]*'), ''), 13), '+', ''), '%20', ''), ' ', ''), '%2f', '/') AS s,
           REPLACE(REPLACE(REPLACE(SUBSTRING(IFNULL(REGEXP_SUBSTR(a.lp, '&utm_medium=[^&]*'), ''), 13), '+', ''), '%20', ''), ' ', '') AS m
      FROM (
        SELECT d.id, IFNULL(d.portal_flag, 0) AS portal_flag,
               TRIM(REPLACE(REPLACE(REPLACE(IFNULL(d.sales_promotion_name, ''), '\r', ''), '\n', ''), '、', ',')) AS t,
               IF(IFNULL(d.landing_params, '') = '', '', CONCAT('&', LOWER(TRIM(LEADING '?' FROM d.landing_params)), '&')) AS lp
          FROM master_data_kaeru d
          JOIN master_data_kaeru_media_bk_20261201 k ON k.id = d.id
         WHERE d.awareness_media IS NULL AND d.sales_promotion_name <=> k.sales_promotion_name
      ) a
  ) b;

-- 確認（流す前の見込み）：決まりごとの件数
SELECT '注文' AS t,
       SUM(portal_flag = 1) AS portal,
       SUM(portal_flag <> 1 AND lc IS NOT NULL) AS hp_lastclick,
       SUM(portal_flag <> 1 AND lc IS NULL) AS other,
       SUM(aw IS NULL) AS aw_null
  FROM tmp_awareness_order
UNION ALL
SELECT '建売', SUM(portal_flag = 1), SUM(portal_flag <> 1 AND lc IS NOT NULL), SUM(portal_flag <> 1 AND lc IS NULL), SUM(aw IS NULL)
  FROM tmp_awareness_kaeru;

-- ---------------------------------------------------------------------
-- 2. 書き込み
--   ⚠️⚠️ SET は左から順に評価される。awareness_media（今の反響媒体から作った aw）を先に、sales_promotion_name を後に書くこと
-- ---------------------------------------------------------------------
SET SQL_SAFE_UPDATES = 0;

-- 決まり 2（ホームページ反響で landing_params から媒体が分かる）
UPDATE master_data d JOIN tmp_awareness_order x ON x.id = d.id
   SET d.awareness_media = x.aw, d.sales_promotion_name = x.lc
 WHERE d.awareness_media IS NULL AND x.portal_flag <> 1 AND x.lc IS NOT NULL;
UPDATE master_data_kaeru d JOIN tmp_awareness_kaeru x ON x.id = d.id
   SET d.awareness_media = x.aw, d.sales_promotion_name = x.lc
 WHERE d.awareness_media IS NULL AND x.portal_flag <> 1 AND x.lc IS NOT NULL;

-- 決まり 1・3（ポータル反響・それ以外）：認知媒体だけ入れる
UPDATE master_data d JOIN tmp_awareness_order x ON x.id = d.id
   SET d.awareness_media = x.aw
 WHERE d.awareness_media IS NULL AND (x.portal_flag = 1 OR x.lc IS NULL) AND x.aw IS NOT NULL;
UPDATE master_data_kaeru d JOIN tmp_awareness_kaeru x ON x.id = d.id
   SET d.awareness_media = x.aw
 WHERE d.awareness_media IS NULL AND (x.portal_flag = 1 OR x.lc IS NULL) AND x.aw IS NOT NULL;

SET SQL_SAFE_UPDATES = 1;

DROP TEMPORARY TABLE IF EXISTS tmp_awareness_order;
DROP TEMPORARY TABLE IF EXISTS tmp_awareness_kaeru;

-- 確認（流したあと）
SELECT '注文' AS t, COUNT(*) AS customers, COUNT(awareness_media) AS awareness_filled FROM master_data
UNION ALL SELECT '建売', COUNT(*), COUNT(awareness_media) FROM master_data_kaeru;
SELECT sales_promotion_name, COUNT(*) AS n FROM master_data
 WHERE sales_promotion_name IN ('Google広告', 'Yahoo!広告', 'Meta広告', 'TikTok広告', 'LINE広告', 'Instagram/Facebook', 'チラシ・QR', 'AI検索', 'その他')
 GROUP BY sales_promotion_name ORDER BY n DESC;

-- ---------------------------------------------------------------------
-- 戻し方（⚠️ 必要なときだけ。コメントを外して流す）
-- ---------------------------------------------------------------------
-- SET SQL_SAFE_UPDATES = 0;
-- UPDATE master_data d JOIN master_data_media_bk_20261201 b ON b.id = d.id SET d.sales_promotion_name = b.sales_promotion_name, d.awareness_media = b.awareness_media;
-- UPDATE master_data_kaeru d JOIN master_data_kaeru_media_bk_20261201 b ON b.id = d.id SET d.sales_promotion_name = b.sales_promotion_name, d.awareness_media = b.awareness_media;
-- SET SQL_SAFE_UPDATES = 1;
