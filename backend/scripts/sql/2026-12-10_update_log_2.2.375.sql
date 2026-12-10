-- =====================================================================
-- v2.2.375 Nexus の API（GET /api/nexus）を、② で発行した鍵（Bearer）で認証する ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- ⚠️ 鍵は ② の CLI（src/cli/issueNexusKey.ts）で発行する。この SQL では入れない。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.375', '2026-12-10', 'Nexus に顧客・担当営業を渡す仕組みの認証を、発行した鍵で行うように変えました（画面の変更はありません）。');

-- ---------------------------------------------------------------
-- Nexus の API の鍵（② features/nexusApi.ts。発行・一覧・無効化は ② の CLI issueNexusKey.ts）
-- ⚠️ 鍵そのものは入れない（SHA-256 のハッシュだけ）。⚠️ 分析DB には写さない（analytics/maskRules.ts の EXCLUDED_TABLES）
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nexus_api_key (
    id            INT          NOT NULL AUTO_INCREMENT,
    label         VARCHAR(100) NOT NULL COMMENT '用途（例 Nexus 本番）',
    scope         VARCHAR(20)  NOT NULL COMMENT '読める表（nexus／staff／master）',
    key_hash      CHAR(64)     NOT NULL COMMENT '鍵の SHA-256（16進）。鍵そのものは残さない',
    key_prefix    VARCHAR(20)  NOT NULL COMMENT '鍵の先頭（見分ける用。例 nxk_AbCdEf）',
    created_at    DATETIME     NOT NULL COMMENT '発行した日時（日本時間）',
    expires_at    DATETIME     NULL     COMMENT '有効期限（日本時間）。NULL は無期限',
    revoked_at    DATETIME     NULL     COMMENT '無効にした日時（日本時間）。NULL は有効',
    last_used_at  DATETIME     NULL     COMMENT '最後に使われた日時（日本時間）',
    PRIMARY KEY (id),
    UNIQUE KEY uq_nexus_api_key_hash (key_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Nexus の API の鍵（v2.2.375）';

-- ---------------------------------------------------------------
-- テーブル定義書（1 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.375）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- nexus_api_key：Nexus の API の鍵
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('nexus_api_key', 'Nexus の API の鍵', 'common', 'Nexus（社内の別システム）に顧客・担当営業を渡す API（② の GET /api/nexus）の鍵（v2.2.375）。1行が1つの鍵。
発行・一覧・無効化は ② の CLI（src/cli/issueNexusKey.ts）だけで、画面は無い。Nexus は「Authorization: Bearer 鍵」を付けて送る。
⚠️ 鍵そのものは残さない（ハッシュだけ）。控え忘れたら発行し直す。⚠️ 分析DB には写さない。', '改修', '2.2.375', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'nexus_api_key' AND column_name NOT IN ('id', 'label', 'scope', 'key_hash', 'key_prefix', 'created_at', 'expires_at', 'revoked_at', 'last_used_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('nexus_api_key', 'id', '連番（自動採番）。無効にするときに CLI で指定する番号', '改修', '2.2.375', NOW()),
  ('nexus_api_key', 'label', '用途（例 Nexus 本番）', '改修', '2.2.375', NOW()),
  ('nexus_api_key', 'scope', '読める表（nexus＝表 nexus／staff＝担当営業 staff_list／master＝注文の顧客DB master_data）。1つの鍵で1つの表', '改修', '2.2.375', NOW()),
  ('nexus_api_key', 'key_hash', '鍵の SHA-256（16進64文字）。届いた鍵のハッシュとこれを照らす', '改修', '2.2.375', NOW()),
  ('nexus_api_key', 'key_prefix', '鍵の先頭（nxk_ と6文字）。一覧・ログで鍵を見分ける用', '改修', '2.2.375', NOW()),
  ('nexus_api_key', 'created_at', '発行した日時（日本時間）', '改修', '2.2.375', NOW()),
  ('nexus_api_key', 'expires_at', '有効期限（日本時間）。空は無期限（既定）', '改修', '2.2.375', NOW()),
  ('nexus_api_key', 'revoked_at', '無効にした日時（日本時間）。空は有効', '改修', '2.2.375', NOW()),
  ('nexus_api_key', 'last_used_at', '最後に使われた日時（日本時間）', '改修', '2.2.375', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);