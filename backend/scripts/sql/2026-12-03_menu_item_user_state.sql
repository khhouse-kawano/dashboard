-- =====================================================================
-- v2.2.339 左のメニューの表（menu_item）と、ユーザーごとの画面の状態（user_state）を作る
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 何度流してもよい（IF NOT EXISTS・上書き）
-- ⚠️ ② と画面を上げる前に流すこと（② の menu_items・user_state が表を読む。表が無くても画面は画面の中のメニューで動く）
-- ⚠️ メニューの行は、この版の update_log の SQL の末尾（build-menu-sql.ts の出力）で入れる
-- =====================================================================

-- 左のメニュー（1行 ＝ 事業 × 項目）。⚠️ 元は frontend/src/components/menu/menuDefaults.ts
CREATE TABLE IF NOT EXISTS menu_item (
  id INT NOT NULL AUTO_INCREMENT,
  category VARCHAR(10) NOT NULL COMMENT '事業（order / spec / used / realty）',
  menu_key VARCHAR(40) NOT NULL COMMENT '項目の名前（事業の中で重ならない。件数の札もこれで付ける）',
  heading VARCHAR(40) NOT NULL COMMENT '見出し（アコーディオン）',
  heading_sort INT NOT NULL DEFAULT 0 COMMENT '見出しの並び',
  sort INT NOT NULL DEFAULT 0 COMMENT '項目の並び',
  label VARCHAR(60) NOT NULL COMMENT 'メニューに出す名前',
  path VARCHAR(200) NOT NULL COMMENT '開くページ（URL。1段）',
  icon VARCHAR(60) NOT NULL DEFAULT '' COMMENT 'Font Awesome のアイコン名',
  authority VARCHAR(200) NOT NULL DEFAULT '' COMMENT '見られる権限（カンマ区切り。空は全員）',
  sp_show TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1 = スマホにも出す',
  match_paths VARCHAR(255) NOT NULL DEFAULT '' COMMENT '選ばれた表示にするパス（カンマ区切り。空は path）',
  exact_match TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1 = URL が同じときだけ選ばれた表示 / 0 = 含んでいれば',
  admin_mark TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 = 鍵の印（見られる人を限っている）',
  pending TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 = 「移行中」の札',
  show_flag TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1 = 出す',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_menu_item (category, menu_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='左のメニュー（v2.2.339）';

-- ユーザーごとの画面の状態（1行 ＝ ログインしている人 × 状態1つ）。⚠️ 名前（state_key）は ② の features/userState.ts で決めたものだけ
CREATE TABLE IF NOT EXISTS user_state (
  staff_id INT NOT NULL COMMENT 'ログインしている人（staff.id）',
  state_key VARCHAR(100) NOT NULL COMMENT '状態の名前（例 menu.headings）',
  value TEXT NOT NULL COMMENT '状態の中身（JSON）',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (staff_id, state_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='ユーザーごとの画面の状態（v2.2.339）';

-- 確認（⚠️ ① では information_schema を読めない（#1044）ので SHOW TABLES で見る）。2行出ればよい
SHOW TABLES LIKE 'menu_item';
SHOW TABLES LIKE 'user_state';
