-- =====================================================================
-- v2.2.331 顧客の現在の年齢を、今あるデータから入れる（1回だけ。⚠️ 何度流しても同じ結果）
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回の実行でまとめて流す（一時テーブルを使う）
-- ⚠️ 先に 2026-12-02_customer_current_age.sql（列を足す）を流すこと。
-- ⚠️ ① は SQL_SAFE_UPDATES が有効（キー以外の WHERE の UPDATE が 1175 で止まる）ので、0 と 1 で挟む。
-- ⚠️ 突き合わせは行数の上限（MAX_JOIN_SIZE）に当たることがある（1104）。SQL_BIG_SELECTS で外す
--
-- 1. 生年月日がある顧客（顧客台帳の3テーブル）… 生年月日から今日の年齢を入れる（current_age_date は今日）
--    ⚠️ 日付として読まず、年・月・日の数字で数える（strict モードでは読めない日付で UPDATE ごと止まるため）。
--       画面（informationUtils.ts の currentAgeForSave）と同じ数え方。0〜129歳でなければ入れない（1081年・2081年などの入力ミスがある）
-- 2. 年齢の出どころを1つの一時テーブルに集める（どれも「反響したときの年齢」。日は反響した日）
--      pgcloud（フォームの控え）の 年齢・タイムスタンプ ／ homes_db（HOME'S）の age_homes・date_homes
--    ⚠️ 数でない値は使わない（homes_db の来場予約の行は age_homes に「問合せ種別」が入っている）
--    ⚠️ メールアドレスは空白（半角・全角・タブ）を除き、大文字小文字を区別しない。同じメールが何件もあれば、いちばん新しい日のもの
-- 3. 注文の顧客台帳（生年月日が無い顧客だけ）と反響一覧（inquiry_customer）に、メールアドレスで突き合わせて入れる
--    ⚠️ すでに入っている年齢のほうが新しい日のものなら上書きしない
-- =====================================================================

SET SQL_SAFE_UPDATES = 0;
SET SQL_BIG_SELECTS = 1;

-- ---- 1. 生年月日から（3テーブル） ----
UPDATE master_data
   SET current_age = YEAR(CURDATE()) - CAST(LEFT(customer_contacts_birth_date, 4) AS UNSIGNED)
                     - (DATE_FORMAT(CURDATE(), '%m%d') < CONCAT(SUBSTRING(customer_contacts_birth_date, 6, 2), SUBSTRING(customer_contacts_birth_date, 9, 2))),
       current_age_date = CURDATE()
 WHERE customer_contacts_birth_date REGEXP '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
   AND YEAR(CURDATE()) - CAST(LEFT(customer_contacts_birth_date, 4) AS SIGNED) BETWEEN 1 AND 129;

UPDATE master_data_kaeru
   SET current_age = YEAR(CURDATE()) - CAST(LEFT(customer_contacts_birth_date, 4) AS UNSIGNED)
                     - (DATE_FORMAT(CURDATE(), '%m%d') < CONCAT(SUBSTRING(customer_contacts_birth_date, 6, 2), SUBSTRING(customer_contacts_birth_date, 9, 2))),
       current_age_date = CURDATE()
 WHERE customer_contacts_birth_date REGEXP '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
   AND YEAR(CURDATE()) - CAST(LEFT(customer_contacts_birth_date, 4) AS SIGNED) BETWEEN 1 AND 129;

UPDATE master_data_resale
   SET current_age = YEAR(CURDATE()) - CAST(LEFT(customer_contacts_birth_date, 4) AS UNSIGNED)
                     - (DATE_FORMAT(CURDATE(), '%m%d') < CONCAT(SUBSTRING(customer_contacts_birth_date, 6, 2), SUBSTRING(customer_contacts_birth_date, 9, 2))),
       current_age_date = CURDATE()
 WHERE customer_contacts_birth_date REGEXP '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
   AND YEAR(CURDATE()) - CAST(LEFT(customer_contacts_birth_date, 4) AS SIGNED) BETWEEN 1 AND 129;

-- ---- 2. 年齢の出どころを集める ----
DROP TEMPORARY TABLE IF EXISTS tmp_age_all;
CREATE TEMPORARY TABLE tmp_age_all (mk VARCHAR(191) NOT NULL, age INT NOT NULL, d DATE NOT NULL, KEY (mk));

INSERT INTO tmp_age_all (mk, age, d)
SELECT LEFT(LOWER(REPLACE(REPLACE(REPLACE(`メールアドレス`, ' ', ''), '　', ''), CHAR(9), '')), 191),
       CAST(`年齢` AS UNSIGNED),
       REPLACE(LEFT(`タイムスタンプ`, 10), '/', '-')
  FROM pgcloud
 WHERE `年齢` REGEXP '^[0-9]{1,3}$'
   AND CAST(`年齢` AS UNSIGNED) BETWEEN 1 AND 129
   AND `タイムスタンプ` REGEXP '^[0-9]{4}/[0-9]{2}/[0-9]{2}'
   AND REPLACE(REPLACE(REPLACE(COALESCE(`メールアドレス`, ''), ' ', ''), '　', ''), CHAR(9), '') <> '';

INSERT INTO tmp_age_all (mk, age, d)
SELECT LEFT(LOWER(REPLACE(REPLACE(REPLACE(mail_homes, ' ', ''), '　', ''), CHAR(9), '')), 191),
       CAST(age_homes AS UNSIGNED),
       REPLACE(LEFT(date_homes, 10), '/', '-')
  FROM homes_db
 WHERE age_homes REGEXP '^[0-9]{1,3}$'
   AND CAST(age_homes AS UNSIGNED) BETWEEN 1 AND 129
   AND date_homes REGEXP '^[0-9]{4}[/-][0-9]{2}[/-][0-9]{2}'
   AND REPLACE(REPLACE(REPLACE(COALESCE(mail_homes, ''), ' ', ''), '　', ''), CHAR(9), '') <> '';

-- メールごとに、いちばん新しい日のもの（⚠️ 同じ日が並んだら年齢の大きいほう）
DROP TEMPORARY TABLE IF EXISTS tmp_age_latest;
CREATE TEMPORARY TABLE tmp_age_latest (mk VARCHAR(191) NOT NULL PRIMARY KEY, age INT NOT NULL, d DATE NOT NULL)
SELECT mk, age, d FROM (
  SELECT mk, age, d, ROW_NUMBER() OVER (PARTITION BY mk ORDER BY d DESC, age DESC) AS rn FROM tmp_age_all
) x WHERE rn = 1;

-- ---- 3. 顧客台帳（注文。生年月日が無い顧客だけ）と反響一覧へ ----
UPDATE master_data m
  JOIN tmp_age_latest s ON s.mk = LEFT(LOWER(REPLACE(REPLACE(REPLACE(m.customer_contacts_email, ' ', ''), '　', ''), CHAR(9), '')), 191)
   SET m.current_age = s.age,
       m.current_age_date = s.d
 WHERE COALESCE(m.customer_contacts_email, '') <> ''
   AND NOT (COALESCE(m.customer_contacts_birth_date, '') REGEXP '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
            AND YEAR(CURDATE()) - CAST(LEFT(m.customer_contacts_birth_date, 4) AS SIGNED) BETWEEN 1 AND 129)
   AND (m.current_age_date IS NULL OR m.current_age_date < s.d);

UPDATE inquiry_customer i
  JOIN tmp_age_latest s ON s.mk = LEFT(LOWER(REPLACE(REPLACE(REPLACE(i.mail, ' ', ''), '　', ''), CHAR(9), '')), 191)
   SET i.current_age = s.age,
       i.current_age_date = s.d
 WHERE COALESCE(i.mail, '') <> ''
   AND (i.current_age_date IS NULL OR i.current_age_date < s.d);

DROP TEMPORARY TABLE IF EXISTS tmp_age_all;
DROP TEMPORARY TABLE IF EXISTS tmp_age_latest;

SET SQL_SAFE_UPDATES = 1;

-- 確認：年齢が入った行の数
SELECT 'master_data' AS t, COUNT(*) AS with_age FROM master_data WHERE current_age IS NOT NULL
UNION ALL SELECT 'master_data_kaeru', COUNT(*) FROM master_data_kaeru WHERE current_age IS NOT NULL
UNION ALL SELECT 'master_data_resale', COUNT(*) FROM master_data_resale WHERE current_age IS NOT NULL
UNION ALL SELECT 'inquiry_customer', COUNT(*) FROM inquiry_customer WHERE current_age IS NOT NULL;
