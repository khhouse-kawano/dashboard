-- =====================================================================
-- v2.2.334 予算・年収を、今あるポータル・事前アンケートの回答から入れる（1回だけ。⚠️ 何度流しても同じ結果）
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回の実行でまとめて流す（一時テーブルを使う）
-- ⚠️ 先に 2026-12-02_inquiry_budget_income.sql（列を足す）を流すこと。
-- ⚠️ ① は SQL_SAFE_UPDATES が有効（キー以外の WHERE の UPDATE が 1175 で止まる）ので、0 と 1 で挟む。
-- ⚠️ 突き合わせは行数の上限（MAX_JOIN_SIZE）に当たることがある（1104）。SQL_BIG_SELECTS で外す
--
-- 出どころ（⚠️ 回答のまま入れる。数として読むときに ② の teamSummary/manYen.ts が中央値にする）
--   タウンライフ   townlife_db.budget_townlife                              → 予算
--   SUUMO          suumo_db.budget_suumo                                    → 予算
--   HOME'S         homes_db.budget_detail_homes ・ income_homes             → 予算・年収
--   事前アンケート before_survey.totalBudget ・ annualIncome（メールだけで突合） → 予算・年収
--   ⚠️ 入れるのは 1〜9 の数字があり「万」「円」「億」のどれかを含む値だけ（「未定」・空・列ずれで入った住所や展示場名は入れない。
--      ① の portal/portal_money.php・② の manYenTextOf と同じ条件）
--
-- 入れる先（⚠️ すでに値があるところには入れない。1〜9 の数字（全角も。「４５００」がある）が無い値（空・NULL・「0万円」・「万円」・「未定」）は空とみなす）
--   1. 反響（inquiry_customer）… そのポータルの反響の行（inquiry_id）に、その行の回答
--   2. 顧客DB（master_data・注文）と反響（inquiry_customer）… メールアドレスか電話番号が一致すれば、どの媒体の顧客でも入れる
--      メール … 空白（半角・全角・タブ）を除き、大文字小文字を区別しない
--      電話   … 数字だけにする（ハイフン・空白・記号を除く）。10桁未満は使わない。顧客DB は携帯・固定の両方と比べる
--      ⚠️ 同じメール（電話）に回答が何件もあれば、いちばん新しい日のもの。メールで入らなかったところだけ電話で入れる
--   ⚠️ 年収は顧客DB では customer_contacts_annual_income
-- =====================================================================

SET SQL_SAFE_UPDATES = 0;
SET SQL_BIG_SELECTS = 1;

-- ---- 回答を1つの一時テーブルに集める ----
DROP TEMPORARY TABLE IF EXISTS tmp_money_all;
CREATE TEMPORARY TABLE tmp_money_all (
  iid VARCHAR(191) NULL,          -- その回答の反響（inquiry_customer.inquiry_id）。事前アンケートは NULL
  mk VARCHAR(191) NOT NULL,       -- メール（正規化）。無ければ ''
  pk VARCHAR(30) NOT NULL,        -- 電話（数字だけ）。無ければ ''
  d CHAR(10) NOT NULL,            -- 回答の日（YYYY-MM-DD。読めない日は 0000-00-00 ＝ いちばん古い）
  budget VARCHAR(100) NULL,
  income VARCHAR(100) NULL
);

INSERT INTO tmp_money_all (iid, mk, pk, d, budget, income)
SELECT CONCAT('townlife', TRIM(id_townlife)),
       LEFT(LOWER(REPLACE(REPLACE(REPLACE(COALESCE(mail_townlife, ''), ' ', ''), '　', ''), CHAR(9), '')), 191),
       LEFT(REGEXP_REPLACE(COALESCE(phone_townlife, ''), '[^0-9]', ''), 30),
       IF(response_date_townlife REGEXP '^[0-9]{4}[-/][0-9]{2}[-/][0-9]{2}', REPLACE(LEFT(response_date_townlife, 10), '/', '-'), '0000-00-00'),
       LEFT(TRIM(budget_townlife), 100), NULL
  FROM townlife_db
 WHERE budget_townlife REGEXP '[1-9]' AND budget_townlife REGEXP '[万円億]';

INSERT INTO tmp_money_all (iid, mk, pk, d, budget, income)
SELECT CONCAT('suumo', TRIM(id_suumo)),
       LEFT(LOWER(REPLACE(REPLACE(REPLACE(COALESCE(mail_suumo, ''), ' ', ''), '　', ''), CHAR(9), '')), 191),
       LEFT(REGEXP_REPLACE(COALESCE(phone_suumo, ''), '[^0-9]', ''), 30),
       IF(date_suumo REGEXP '^[0-9]{4}[-/][0-9]{2}[-/][0-9]{2}', REPLACE(LEFT(date_suumo, 10), '/', '-'), '0000-00-00'),
       LEFT(TRIM(budget_suumo), 100), NULL
  FROM suumo_db
 WHERE budget_suumo REGEXP '[1-9]' AND budget_suumo REGEXP '[万円億]';

-- ⚠️ HOME'S の来場予約の行は id_homes が 'reserve_' で始まり、反響は 'homes_reserve<番号>'（portal/homes_order.php と同じ）
INSERT INTO tmp_money_all (iid, mk, pk, d, budget, income)
SELECT IF(TRIM(id_homes) LIKE 'reserve\_%', CONCAT('homes_reserve', SUBSTRING(TRIM(id_homes), 9)), CONCAT('homes', TRIM(id_homes))),
       LEFT(LOWER(REPLACE(REPLACE(REPLACE(COALESCE(mail_homes, ''), ' ', ''), '　', ''), CHAR(9), '')), 191),
       LEFT(REGEXP_REPLACE(COALESCE(phone_homes, ''), '[^0-9]', ''), 30),
       IF(date_homes REGEXP '^[0-9]{4}[-/][0-9]{2}[-/][0-9]{2}', REPLACE(LEFT(date_homes, 10), '/', '-'), '0000-00-00'),
       IF(budget_detail_homes REGEXP '[1-9]' AND budget_detail_homes REGEXP '[万円億]', LEFT(TRIM(budget_detail_homes), 100), NULL),
       IF(income_homes REGEXP '[1-9]' AND income_homes REGEXP '[万円億]', LEFT(TRIM(income_homes), 100), NULL)
  FROM homes_db
 WHERE (budget_detail_homes REGEXP '[1-9]' AND budget_detail_homes REGEXP '[万円億]')
    OR (income_homes REGEXP '[1-9]' AND income_homes REGEXP '[万円億]');

-- ⚠️ 事前アンケートはメールだけで突合する（電話を聞いていない）
INSERT INTO tmp_money_all (iid, mk, pk, d, budget, income)
SELECT NULL,
       LEFT(LOWER(REPLACE(REPLACE(REPLACE(COALESCE(emailAddress, ''), ' ', ''), '　', ''), CHAR(9), '')), 191),
       '',
       IF(dateStr REGEXP '^[0-9]{4}[-/][0-9]{2}[-/][0-9]{2}', REPLACE(LEFT(dateStr, 10), '/', '-'), '0000-00-00'),
       IF(totalBudget REGEXP '[1-9]' AND totalBudget REGEXP '[万円億]', LEFT(TRIM(totalBudget), 100), NULL),
       IF(annualIncome REGEXP '[1-9]' AND annualIncome REGEXP '[万円億]', LEFT(TRIM(annualIncome), 100), NULL)
  FROM before_survey
 WHERE (totalBudget REGEXP '[1-9]' AND totalBudget REGEXP '[万円億]')
    OR (annualIncome REGEXP '[1-9]' AND annualIncome REGEXP '[万円億]');

-- 10桁未満の電話は使わない
UPDATE tmp_money_all SET pk = '' WHERE CHAR_LENGTH(pk) < 10;

-- ---- 突き合わせの鍵ごとに、いちばん新しい回答 ----
-- ⚠️ 同じ日の回答が並んだら値の大きい順（どの回でも同じものを選ぶため）
DROP TEMPORARY TABLE IF EXISTS tmp_money_iid;
CREATE TEMPORARY TABLE tmp_money_iid (k VARCHAR(191) NOT NULL PRIMARY KEY, budget VARCHAR(100) NULL, income VARCHAR(100) NULL)
SELECT k, budget, income FROM (
  SELECT iid AS k, budget, income, ROW_NUMBER() OVER (PARTITION BY iid ORDER BY d DESC, budget DESC, income DESC) AS rn FROM tmp_money_all WHERE iid IS NOT NULL
) x WHERE rn = 1;

DROP TEMPORARY TABLE IF EXISTS tmp_budget_mail;
CREATE TEMPORARY TABLE tmp_budget_mail (k VARCHAR(191) NOT NULL PRIMARY KEY, v VARCHAR(100) NOT NULL)
SELECT k, v FROM (
  SELECT mk AS k, budget AS v, ROW_NUMBER() OVER (PARTITION BY mk ORDER BY d DESC, budget DESC) AS rn FROM tmp_money_all WHERE mk <> '' AND budget IS NOT NULL
) x WHERE rn = 1;

DROP TEMPORARY TABLE IF EXISTS tmp_income_mail;
CREATE TEMPORARY TABLE tmp_income_mail (k VARCHAR(191) NOT NULL PRIMARY KEY, v VARCHAR(100) NOT NULL)
SELECT k, v FROM (
  SELECT mk AS k, income AS v, ROW_NUMBER() OVER (PARTITION BY mk ORDER BY d DESC, income DESC) AS rn FROM tmp_money_all WHERE mk <> '' AND income IS NOT NULL
) x WHERE rn = 1;

DROP TEMPORARY TABLE IF EXISTS tmp_budget_tel;
CREATE TEMPORARY TABLE tmp_budget_tel (k VARCHAR(30) NOT NULL PRIMARY KEY, v VARCHAR(100) NOT NULL)
SELECT k, v FROM (
  SELECT pk AS k, budget AS v, ROW_NUMBER() OVER (PARTITION BY pk ORDER BY d DESC, budget DESC) AS rn FROM tmp_money_all WHERE pk <> '' AND budget IS NOT NULL
) x WHERE rn = 1;

DROP TEMPORARY TABLE IF EXISTS tmp_income_tel;
CREATE TEMPORARY TABLE tmp_income_tel (k VARCHAR(30) NOT NULL PRIMARY KEY, v VARCHAR(100) NOT NULL)
SELECT k, v FROM (
  SELECT pk AS k, income AS v, ROW_NUMBER() OVER (PARTITION BY pk ORDER BY d DESC, income DESC) AS rn FROM tmp_money_all WHERE pk <> '' AND income IS NOT NULL
) x WHERE rn = 1;

-- ---- 1. 反響（そのポータルの反響の行） ----
UPDATE inquiry_customer i JOIN tmp_money_iid t ON t.k = LEFT(TRIM(i.inquiry_id), 191)
   SET i.budget = t.budget
 WHERE t.budget IS NOT NULL AND COALESCE(i.budget, '') NOT REGEXP '[1-9１-９]';
UPDATE inquiry_customer i JOIN tmp_money_iid t ON t.k = LEFT(TRIM(i.inquiry_id), 191)
   SET i.annual_income = t.income
 WHERE t.income IS NOT NULL AND COALESCE(i.annual_income, '') NOT REGEXP '[1-9１-９]';

-- ---- 2. 顧客DB（注文）：メール → 携帯 → 固定電話の順に、空いているところだけ ----
UPDATE master_data m JOIN tmp_budget_mail t ON t.k = LEFT(LOWER(REPLACE(REPLACE(REPLACE(COALESCE(m.customer_contacts_email, ''), ' ', ''), '　', ''), CHAR(9), '')), 191)
   SET m.budget = t.v WHERE COALESCE(m.budget, '') NOT REGEXP '[1-9１-９]';
UPDATE master_data m JOIN tmp_budget_tel t ON t.k = LEFT(REGEXP_REPLACE(COALESCE(m.customer_contacts_mobile_phone_number, ''), '[^0-9]', ''), 30)
   SET m.budget = t.v WHERE COALESCE(m.budget, '') NOT REGEXP '[1-9１-９]';
UPDATE master_data m JOIN tmp_budget_tel t ON t.k = LEFT(REGEXP_REPLACE(COALESCE(m.customer_contacts_phone_number, ''), '[^0-9]', ''), 30)
   SET m.budget = t.v WHERE COALESCE(m.budget, '') NOT REGEXP '[1-9１-９]';

UPDATE master_data m JOIN tmp_income_mail t ON t.k = LEFT(LOWER(REPLACE(REPLACE(REPLACE(COALESCE(m.customer_contacts_email, ''), ' ', ''), '　', ''), CHAR(9), '')), 191)
   SET m.customer_contacts_annual_income = t.v WHERE COALESCE(m.customer_contacts_annual_income, '') NOT REGEXP '[1-9１-９]';
UPDATE master_data m JOIN tmp_income_tel t ON t.k = LEFT(REGEXP_REPLACE(COALESCE(m.customer_contacts_mobile_phone_number, ''), '[^0-9]', ''), 30)
   SET m.customer_contacts_annual_income = t.v WHERE COALESCE(m.customer_contacts_annual_income, '') NOT REGEXP '[1-9１-９]';
UPDATE master_data m JOIN tmp_income_tel t ON t.k = LEFT(REGEXP_REPLACE(COALESCE(m.customer_contacts_phone_number, ''), '[^0-9]', ''), 30)
   SET m.customer_contacts_annual_income = t.v WHERE COALESCE(m.customer_contacts_annual_income, '') NOT REGEXP '[1-9１-９]';

-- ---- 2. 反響（どの媒体の反響でも）：メール → 携帯 → 固定電話の順に、空いているところだけ ----
UPDATE inquiry_customer i JOIN tmp_budget_mail t ON t.k = LEFT(LOWER(REPLACE(REPLACE(REPLACE(COALESCE(i.mail, ''), ' ', ''), '　', ''), CHAR(9), '')), 191)
   SET i.budget = t.v WHERE COALESCE(i.budget, '') NOT REGEXP '[1-9１-９]';
UPDATE inquiry_customer i JOIN tmp_budget_tel t ON t.k = LEFT(REGEXP_REPLACE(COALESCE(i.mobile, ''), '[^0-9]', ''), 30)
   SET i.budget = t.v WHERE COALESCE(i.budget, '') NOT REGEXP '[1-9１-９]';
UPDATE inquiry_customer i JOIN tmp_budget_tel t ON t.k = LEFT(REGEXP_REPLACE(COALESCE(i.landline, ''), '[^0-9]', ''), 30)
   SET i.budget = t.v WHERE COALESCE(i.budget, '') NOT REGEXP '[1-9１-９]';

UPDATE inquiry_customer i JOIN tmp_income_mail t ON t.k = LEFT(LOWER(REPLACE(REPLACE(REPLACE(COALESCE(i.mail, ''), ' ', ''), '　', ''), CHAR(9), '')), 191)
   SET i.annual_income = t.v WHERE COALESCE(i.annual_income, '') NOT REGEXP '[1-9１-９]';
UPDATE inquiry_customer i JOIN tmp_income_tel t ON t.k = LEFT(REGEXP_REPLACE(COALESCE(i.mobile, ''), '[^0-9]', ''), 30)
   SET i.annual_income = t.v WHERE COALESCE(i.annual_income, '') NOT REGEXP '[1-9１-９]';
UPDATE inquiry_customer i JOIN tmp_income_tel t ON t.k = LEFT(REGEXP_REPLACE(COALESCE(i.landline, ''), '[^0-9]', ''), 30)
   SET i.annual_income = t.v WHERE COALESCE(i.annual_income, '') NOT REGEXP '[1-9１-９]';

DROP TEMPORARY TABLE IF EXISTS tmp_money_all;
DROP TEMPORARY TABLE IF EXISTS tmp_money_iid;
DROP TEMPORARY TABLE IF EXISTS tmp_budget_mail;
DROP TEMPORARY TABLE IF EXISTS tmp_income_mail;
DROP TEMPORARY TABLE IF EXISTS tmp_budget_tel;
DROP TEMPORARY TABLE IF EXISTS tmp_income_tel;

SET SQL_SAFE_UPDATES = 1;

-- 確認：予算・年収が入った行の数（1〜9 の数字がある値）
SELECT 'master_data' AS t,
       SUM(COALESCE(budget, '') REGEXP '[1-9]') AS with_budget,
       SUM(COALESCE(customer_contacts_annual_income, '') REGEXP '[1-9]') AS with_income
  FROM master_data
UNION ALL
SELECT 'inquiry_customer', SUM(COALESCE(budget, '') REGEXP '[1-9]'), SUM(COALESCE(annual_income, '') REGEXP '[1-9]') FROM inquiry_customer;
