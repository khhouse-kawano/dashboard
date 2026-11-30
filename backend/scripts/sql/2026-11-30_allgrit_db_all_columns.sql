-- =====================================================================
-- v2.2.314 allGrit_db に ALLGRIT の CSV（顧客一覧）の全項目を保存できる列を足し、全列にコメントを付ける
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。
-- ⚠️ ① PHP（allgrit_db_order.php）を上げる前に流す。PHP が先だと新しい列への INSERT が Unknown column で落ち、
--   ALLGRIT の取り込みがまるごと巻き戻る（反響一覧にも入らない）。
-- ⚠️ 何度流してもよい（ADD COLUMN IF NOT EXISTS・MODIFY は同じ定義の上書き）。
--
-- CSV の見出し → 列（2026-11-30 の CSV。47 列）
--   既存 16 列 … お客様LINEUID・LINE登録日・リードステータス・姓・名・連絡先メールアドレス・電話番号・郵便番号・住所・予算
--               希望エリアの都道府県・希望エリアの市区町村第1〜3希望・（建築予定地（市区町村）＝今の CSV には無い）
--   追加 33 列 … 下の ADD COLUMN
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) 既存の列にコメントを付ける（型・NULL は今のまま）
-- ---------------------------------------------------------------------
ALTER TABLE allGrit_db
  MODIFY COLUMN id int(11) NOT NULL AUTO_INCREMENT COMMENT '連番（自動採番）',
  MODIFY COLUMN id_allGrit text DEFAULT NULL COMMENT 'お客様LINEUID。DJH のアカウントの行は末尾に DJH を付ける',
  MODIFY COLUMN date_allGrit text DEFAULT NULL COMMENT 'LINE登録日（YYYY/MM/DD）。⚠️ sync が取り込んだ日で上書きする',
  MODIFY COLUMN status_allGrit text DEFAULT NULL COMMENT 'リードステータス',
  MODIFY COLUMN sei_allGrit text DEFAULT NULL COMMENT '姓',
  MODIFY COLUMN mei_allGrit text DEFAULT NULL COMMENT '名',
  MODIFY COLUMN mail_allGrit text DEFAULT NULL COMMENT '連絡先メールアドレス',
  MODIFY COLUMN phone_allGrit text DEFAULT NULL COMMENT '電話番号',
  MODIFY COLUMN zip_allGrit text DEFAULT NULL COMMENT '郵便番号',
  MODIFY COLUMN address1_allGrit text DEFAULT NULL COMMENT '住所。店舗判定の最後',
  MODIFY COLUMN budget_allGrit text DEFAULT NULL COMMENT '予算',
  MODIFY COLUMN pref_allGrit text DEFAULT NULL COMMENT '希望エリアの都道府県',
  MODIFY COLUMN city_allGrit text DEFAULT NULL COMMENT '希望エリアの市区町村第1希望',
  MODIFY COLUMN city_allGrit2 text NOT NULL COMMENT '希望エリアの市区町村第2希望',
  MODIFY COLUMN city_allGrit3 text NOT NULL COMMENT '希望エリアの市区町村第3希望',
  MODIFY COLUMN place_allGrit text DEFAULT NULL COMMENT '建築予定地（市区町村）。店舗判定の第1優先。⚠️ 2026-11 の CSV からこの見出しは無い',
  MODIFY COLUMN shop_allGrit text NOT NULL COMMENT '取り込んだアカウントのブランド（KH / DJH）。店舗名ではない';

-- ---------------------------------------------------------------------
-- 2) CSV のほかの項目を保存する列（すべて text。空は NULL）
-- ---------------------------------------------------------------------
ALTER TABLE allGrit_db
  ADD COLUMN IF NOT EXISTS kana_allGrit text DEFAULT NULL COMMENT 'フリガナ',
  ADD COLUMN IF NOT EXISTS customer_no_allGrit text DEFAULT NULL COMMENT 'お客様ID（ALLGRIT の中の番号）',
  ADD COLUMN IF NOT EXISTS type_allGrit text DEFAULT NULL COMMENT '種別（顧客など）',
  ADD COLUMN IF NOT EXISTS company_allGrit text DEFAULT NULL COMMENT '会社名',
  ADD COLUMN IF NOT EXISTS delivery_allGrit text DEFAULT NULL COMMENT '引き渡し日',
  ADD COLUMN IF NOT EXISTS line_name_allGrit text DEFAULT NULL COMMENT 'LINE表示名',
  ADD COLUMN IF NOT EXISTS birth_allGrit text DEFAULT NULL COMMENT '生年月日',
  ADD COLUMN IF NOT EXISTS gender_allGrit text DEFAULT NULL COMMENT '性別（男性・女性・その他・無回答）',
  ADD COLUMN IF NOT EXISTS call_time_allGrit text DEFAULT NULL COMMENT '電話可能な時間帯（未入力は「 ~ 」で来る）',
  ADD COLUMN IF NOT EXISTS land_status_allGrit text DEFAULT NULL COMMENT '土地探しの状況',
  ADD COLUMN IF NOT EXISTS motivation_allGrit text DEFAULT NULL COMMENT '動機',
  ADD COLUMN IF NOT EXISTS document_allGrit text DEFAULT NULL COMMENT '資料請求状況',
  ADD COLUMN IF NOT EXISTS other_allGrit text DEFAULT NULL COMMENT 'その他の条件（自由記入）',
  ADD COLUMN IF NOT EXISTS friend_status_allGrit text DEFAULT NULL COMMENT 'お友達登録状況（1＝友だち）',
  ADD COLUMN IF NOT EXISTS friend_route_allGrit text DEFAULT NULL COMMENT 'お友達登録経路',
  ADD COLUMN IF NOT EXISTS staff_allGrit text DEFAULT NULL COMMENT '担当者（ALLGRIT 上の担当）',
  ADD COLUMN IF NOT EXISTS reservation_allGrit text DEFAULT NULL COMMENT '来店予約（1＝あり / 0＝なし）',
  ADD COLUMN IF NOT EXISTS message_allGrit text DEFAULT NULL COMMENT 'メッセージ受信（1＝あり / 0＝なし）',
  ADD COLUMN IF NOT EXISTS owner_id_allGrit text DEFAULT NULL COMMENT 'オーナーID',
  ADD COLUMN IF NOT EXISTS campaign_allGrit text DEFAULT NULL COMMENT '流入元キャンペーン',
  ADD COLUMN IF NOT EXISTS source_medium_allGrit text DEFAULT NULL COMMENT '流入元媒体',
  ADD COLUMN IF NOT EXISTS source_site_allGrit text DEFAULT NULL COMMENT '流入元サイト',
  ADD COLUMN IF NOT EXISTS gclid_allGrit text DEFAULT NULL COMMENT 'GoogleClickId',
  ADD COLUMN IF NOT EXISTS mclid_allGrit text DEFAULT NULL COMMENT 'MetaClickId',
  ADD COLUMN IF NOT EXISTS referrer_allGrit text DEFAULT NULL COMMENT '参照元URL',
  ADD COLUMN IF NOT EXISTS landing_url_allGrit text DEFAULT NULL COMMENT '登録ページURL',
  ADD COLUMN IF NOT EXISTS auto_source_allGrit text DEFAULT NULL COMMENT '流入元（自動判定）',
  ADD COLUMN IF NOT EXISTS auto_type_allGrit text DEFAULT NULL COMMENT '流入区分（自動判定）',
  ADD COLUMN IF NOT EXISTS tag_allGrit text DEFAULT NULL COMMENT 'タグ（| 区切り）',
  ADD COLUMN IF NOT EXISTS age_allGrit text DEFAULT NULL COMMENT '年齢',
  ADD COLUMN IF NOT EXISTS build_area1_allGrit text DEFAULT NULL COMMENT '建築希望エリア（第1）。店舗判定の第2優先',
  ADD COLUMN IF NOT EXISTS visit_place_allGrit text DEFAULT NULL COMMENT '来場希望場所（店舗名）',
  ADD COLUMN IF NOT EXISTS build_area2_allGrit text DEFAULT NULL COMMENT '建築希望エリア（第2）';
