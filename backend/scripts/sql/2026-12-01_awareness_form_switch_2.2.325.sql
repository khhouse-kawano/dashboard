-- =====================================================================
-- v2.2.325 今あるフォームの「ご予約のきっかけ」（単一選択）を「当社を知ったきっかけ」（認知媒体・複数選択）に切り替える
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。
-- ⚠️⚠️ **新しいフォーム（form_get）を各サイトへ公開したあと** に流す（2026-12-01_update_log_2.2.325.sql の列を足してから）。
--   先に流すと、古いフォームの画面では「ご予約のきっかけ」の欄が消え、認知媒体の欄も出ない。
-- ⚠️ 対象は「ご予約のきっかけ」に媒体の一覧（チラシ を含む）を出しているフォームだけ。
--   特典の選択（【A】にこにこセット など）に medium を使っているフォームは対象外（今のまま）。
-- ⚠️ 認知媒体の「出す・必須」は、今の「ご予約のきっかけ」と同じにする。見出し・選択肢は列の既定値（SQL の 1 で入れたもの）。
-- ⚠️ 何度流しても同じ結果になる（2回目は「ご予約のきっかけ」が出ていないので、認知媒体を出さない側へは戻さない）。
-- ⚠️ ① は SQL_SAFE_UPDATES のため、キー以外の WHERE の UPDATE を挟む。
-- =====================================================================

SET SQL_SAFE_UPDATES = 0;

-- 公開中のフォーム
UPDATE form_table
   SET awareness = JSON_SET(awareness,
           '$.bool', JSON_EXTRACT(IF(JSON_EXTRACT(medium, '$.bool') = true, '{"v":true}', '{"v":false}'), '$.v'),
           '$.required', JSON_EXTRACT(IF(JSON_EXTRACT(medium, '$.required') = true, '{"v":true}', '{"v":false}'), '$.v')),
       medium = JSON_SET(medium, '$.bool', JSON_EXTRACT('{"v":false}', '$.v'))
 WHERE JSON_CONTAINS(JSON_EXTRACT(medium, '$.mediumName'), '"チラシ"')
   AND JSON_EXTRACT(medium, '$.bool') = true;

-- 新しく作るフォームのひな型（ブランドごと）
UPDATE form_database
   SET awareness = JSON_SET(awareness,
           '$.bool', JSON_EXTRACT(IF(JSON_EXTRACT(medium, '$.bool') = true, '{"v":true}', '{"v":false}'), '$.v'),
           '$.required', JSON_EXTRACT(IF(JSON_EXTRACT(medium, '$.required') = true, '{"v":true}', '{"v":false}'), '$.v')),
       medium = JSON_SET(medium, '$.bool', JSON_EXTRACT('{"v":false}', '$.v'))
 WHERE JSON_CONTAINS(JSON_EXTRACT(medium, '$.mediumName'), '"チラシ"')
   AND JSON_EXTRACT(medium, '$.bool') = true;

SET SQL_SAFE_UPDATES = 1;

-- 確認：認知媒体を出すフォーム・ご予約のきっかけを出すフォーム（特典の選択などに使っているもの）の数
SELECT 'form_table' AS t,
       SUM(JSON_EXTRACT(awareness, '$.bool') = true) AS awareness_on,
       SUM(JSON_EXTRACT(medium, '$.bool') = true) AS medium_on,
       COUNT(*) AS forms
  FROM form_table
UNION ALL
SELECT 'form_database', SUM(JSON_EXTRACT(awareness, '$.bool') = true), SUM(JSON_EXTRACT(medium, '$.bool') = true), COUNT(*)
  FROM form_database;

-- ---------------------------------------------------------------------
-- 戻し方（⚠️ form_get を前の版に戻すときだけ。コメントを外して流す）
--   認知媒体を出しているフォームのうち、ご予約のきっかけにチラシを含む一覧を持つものを、ご予約のきっかけに戻す。
--   ⚠️ 流したあとにキャンペーン作成で認知媒体を出したフォームも同じ条件なら戻る
-- ---------------------------------------------------------------------
-- SET SQL_SAFE_UPDATES = 0;
-- UPDATE form_table
--    SET medium = JSON_SET(medium,
--            '$.bool', JSON_EXTRACT('{"v":true}', '$.v'),
--            '$.required', JSON_EXTRACT(IF(JSON_EXTRACT(awareness, '$.required') = true, '{"v":true}', '{"v":false}'), '$.v')),
--        awareness = JSON_SET(awareness, '$.bool', JSON_EXTRACT('{"v":false}', '$.v'))
--  WHERE JSON_CONTAINS(JSON_EXTRACT(medium, '$.mediumName'), '"チラシ"')
--    AND JSON_EXTRACT(awareness, '$.bool') = true;
-- UPDATE form_database
--    SET medium = JSON_SET(medium,
--            '$.bool', JSON_EXTRACT('{"v":true}', '$.v'),
--            '$.required', JSON_EXTRACT(IF(JSON_EXTRACT(awareness, '$.required') = true, '{"v":true}', '{"v":false}'), '$.v')),
--        awareness = JSON_SET(awareness, '$.bool', JSON_EXTRACT('{"v":false}', '$.v'))
--  WHERE JSON_CONTAINS(JSON_EXTRACT(medium, '$.mediumName'), '"チラシ"')
--    AND JSON_EXTRACT(awareness, '$.bool') = true;
-- SET SQL_SAFE_UPDATES = 1;
