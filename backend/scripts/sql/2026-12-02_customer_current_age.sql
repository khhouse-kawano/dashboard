-- =====================================================================
-- v2.2.331 顧客の現在の年齢（current_age）と、その年齢が正しかった日（current_age_date）
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 何度流してもよい（IF NOT EXISTS）
-- ⚠️ ② と ① の PHP を上げる前に流すこと（列が無いと、顧客情報の保存・取込・フォームの受付が失敗する）
--
-- current_age      … 現在の年齢（歳）。生年月日がある顧客は保存のたびに生年月日から計算して入れる。
--                    生年月日が無い顧客は、フォーム・pgcloud・通知メールの年齢（反響したときの年齢）が入る
-- current_age_date … current_age がその年齢だった日。⚠️ 画面は「この日から何年たったか」を足して今の年齢を出す
-- ⚠️ 顧客台帳は3テーブルとも足す（保存の許可リスト（masterDataColumns.ts・allowed_columns.php）が3テーブル共通のため）。
--   画面で使うのは今は注文（InformationEdit.tsx）だけ。反響は注文（inquiry_customer）だけ
-- =====================================================================

ALTER TABLE master_data
  ADD COLUMN IF NOT EXISTS current_age INT NULL DEFAULT NULL COMMENT '現在の年齢（歳）。current_age_date の時点' AFTER customer_contacts_birth_date,
  ADD COLUMN IF NOT EXISTS current_age_date DATE NULL DEFAULT NULL COMMENT 'current_age がその年齢だった日' AFTER current_age;

ALTER TABLE master_data_kaeru
  ADD COLUMN IF NOT EXISTS current_age INT NULL DEFAULT NULL COMMENT '現在の年齢（歳）。current_age_date の時点' AFTER customer_contacts_birth_date,
  ADD COLUMN IF NOT EXISTS current_age_date DATE NULL DEFAULT NULL COMMENT 'current_age がその年齢だった日' AFTER current_age;

ALTER TABLE master_data_resale
  ADD COLUMN IF NOT EXISTS current_age INT NULL DEFAULT NULL COMMENT '現在の年齢（歳）。current_age_date の時点' AFTER customer_contacts_birth_date,
  ADD COLUMN IF NOT EXISTS current_age_date DATE NULL DEFAULT NULL COMMENT 'current_age がその年齢だった日' AFTER current_age;

ALTER TABLE inquiry_customer
  ADD COLUMN IF NOT EXISTS current_age INT NULL DEFAULT NULL COMMENT '年齢（歳）。フォームで入力された反響したときの年齢' AFTER mail,
  ADD COLUMN IF NOT EXISTS current_age_date DATE NULL DEFAULT NULL COMMENT 'current_age がその年齢だった日（反響日）' AFTER current_age;

-- 確認（⚠️ ① では information_schema を読めない（#1044）ので SHOW COLUMNS で見る）。4つとも2行ずつ出ればよい
SHOW COLUMNS FROM master_data LIKE 'current_age%';
SHOW COLUMNS FROM master_data_kaeru LIKE 'current_age%';
SHOW COLUMNS FROM master_data_resale LIKE 'current_age%';
SHOW COLUMNS FROM inquiry_customer LIKE 'current_age%';
