-- =====================================================================
-- v2.2.371 分析用の安全なDB（段階2：SQL の窓口と MCP の道具）＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ（列を足すので2回目はエラーになる）。
-- ⚠️ ② を上げる前に流す（② が新しい列に書くため。流す前に ② を上げると監査ログが書けない＝ログに出るだけで分析は止まらない）。
-- =====================================================================

ALTER TABLE analysis_query_log
  ADD COLUMN sql_text MEDIUMTEXT NULL COMMENT '/sql で受け取った SQL（v2.2.371）' AFTER request_id,
  ADD COLUMN executed_sql MEDIUMTEXT NULL COMMENT '/sql で実際に流した SQL（LIMIT を足したもの）' AFTER sql_text;

INSERT INTO update_log (version, date, note) VALUES
('2.2.371', '2026-12-09', 'Claude デスクトップから、個人情報を除いた分析用のデータベースに自由な質問（頭に「自由)」）ができるようになりました。');

-- ---------------------------------------------------------------
-- テーブル定義書（1 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.371）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- analysis_query_log：分析APIの監査ログ
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('analysis_query_log', '分析APIの監査ログ', 'common', '分析API（Claude デスクトップから MCP 経由）への1回の問い合わせが1行。いつ・だれのキーで・どの範囲を集計したかを追うための監査ログ。
② の features/analysis/audit.ts（recordAnalysisQuery）が書く。画面からは読まない。
⚠️ 返した結果の本体は残さない（条件と件数だけ。sql は受け取った SQL も残す）。⚠️ 書けなくても集計は止めない。', '改修', '2.2.371', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'analysis_query_log' AND column_name NOT IN ('id', 'api_key_id', 'staff_id', 'endpoint', 'group_by', 'metrics', 'basis', 'period_from', 'period_to', 'filters', 'row_count', 'duration_ms', 'status', 'error_message', 'client_ip', 'request_id', 'sql_text', 'executed_sql', 'created_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('analysis_query_log', 'id', '連番（自動採番）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'api_key_id', '使われたキー（analysis_api_key.id）。認証前に落ちた場合は NULL', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'staff_id', 'キーの所有者（staff.id）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'endpoint', '呼ばれた口（pivot / funnel / unsynced / meta / adspend / competitor / report/list / report/spec / schema / sql など。schema・sql は v2.2.371〜の分析DB）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'group_by', '集計軸。カンマ区切り', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'metrics', '指標。カンマ区切り', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'basis', '集計の基準（reaction＝反響 / contract＝契約 / actual など）。無い口は NULL', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'period_from', '対象期間の始め（YYYY-MM）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'period_to', '対象期間の終わり（YYYY-MM）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'filters', '絞り込み条件の JSON（512字で切る）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'row_count', '返した行数', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'duration_ms', '所要時間（ミリ秒）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'status', 'ok / bad_request＝条件の誤り / unauthorized＝認証失敗 / rate_limited＝回数制限 / error＝失敗', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'error_message', '失敗の理由', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'client_ip', '接続元の IP（IPv6 も入るので45文字）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'request_id', 'X-Request-Id。② のアクセスログとの突き合わせ用', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'sql_text', 'endpoint = sql のとき、受け取った SQL（v2.2.371〜）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'executed_sql', 'endpoint = sql のとき、実際に分析DB に流した SQL（LIMIT を足したもの。検査で断ったときは NULL）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'created_at', '問い合わせの日時', '改修', '2.2.371', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);