-- =====================================================================
-- v2.2.334 反響の予算（budget）と年収（annual_income）
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 何度流してもよい（IF NOT EXISTS）
-- ⚠️ ② と ① の PHP を上げる前に流すこと（列が無いと、ポータルの取り込み・反響一覧の読み込みが失敗する）
--
-- budget        … 予算（万円）。ポータル・事前アンケートの回答をそのまま入れる（例「2500～3000万円」「3000万円」）
-- annual_income … 年収（万円）。同上
-- ⚠️ 数として読むときは「幅のある値は中央値」（② shared/manYenRange.ts）。顧客DB の budget・customer_contacts_annual_income と同じ扱い
-- ⚠️ 建売（inquiry_customer_kaeru）は列だけ。今は書き込む処理が無い
-- =====================================================================

ALTER TABLE inquiry_customer
  ADD COLUMN IF NOT EXISTS budget TEXT NULL DEFAULT NULL COMMENT '予算（万円）。回答のまま（幅のある値は読むときに中央値）' AFTER current_age_date,
  ADD COLUMN IF NOT EXISTS annual_income TEXT NULL DEFAULT NULL COMMENT '年収（万円）。回答のまま（幅のある値は読むときに中央値）' AFTER budget;

ALTER TABLE inquiry_customer_kaeru
  ADD COLUMN IF NOT EXISTS budget TEXT NULL DEFAULT NULL COMMENT '予算（万円）。回答のまま（幅のある値は読むときに中央値）' AFTER mail,
  ADD COLUMN IF NOT EXISTS annual_income TEXT NULL DEFAULT NULL COMMENT '年収（万円）。回答のまま（幅のある値は読むときに中央値）' AFTER budget;

-- 確認（⚠️ ① では information_schema を読めない（#1044）ので SHOW COLUMNS で見る）。2つとも2行ずつ出ればよい
SHOW COLUMNS FROM inquiry_customer WHERE Field IN ('budget', 'annual_income');
SHOW COLUMNS FROM inquiry_customer_kaeru WHERE Field IN ('budget', 'annual_income');
