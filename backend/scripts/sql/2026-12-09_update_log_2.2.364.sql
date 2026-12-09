-- =====================================================================
-- v2.2.364 土地情報DB 段階2（SUUMO・HOME'S の取り込み・目印・読み取りエラー・取り込み状況の画面）と配布の zip の直し ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.364', '2026-12-09', '土地情報DBの拡張機能で SUUMO・HOME''S の土地の一覧も取り込めるようにし、一覧の物件に「新着」「値下げ」「取得済み」の印を出すようにしました。システム管理に「土地情報の取り込み状況」を追加しました。');

-- ---------------------------------------------------------------
-- 土地情報DB 段階2（v2.2.364）：SUUMO・HOME'S の層A（ポータル別の表）
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS estate_suumo (
    id                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    listing_no          VARCHAR(32)   NOT NULL COMMENT 'SUUMO の物件番号（URL の nc_ の後ろ）',
    url                 VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '詳細ページの URL（? 以降は除く）',
    title               VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '物件名',
    price_text          VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '販売価格の表記',
    address             VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '所在地（表示のまま）',
    access              VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '沿線・駅',
    land_area_text      VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '土地面積の表記',
    land_area_kind      VARCHAR(10)   NOT NULL DEFAULT '' COMMENT '土地面積の登記／実測の別',
    tsubo_price_text    VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '坪単価の表記',
    ratio_text          VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '建ぺい率・容積率の表記',
    company             VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '掲載会社（無い物件がある）',
    osusume             TINYINT(1)    NOT NULL DEFAULT 0 COMMENT 'おすすめ枠のカード（1）',
    raw                 MEDIUMTEXT    NULL COMMENT '読めた見出しと値の組すべて（JSON）',
    first_seen_at       DATETIME      NOT NULL COMMENT '初めて取り込んだ日時（日本時間）',
    last_seen_at        DATETIME      NOT NULL COMMENT '最後に取り込んだ日時（日本時間）',
    last_seen_staff_id  INT           NULL COMMENT '最後に見た社員（staff.id）',
    PRIMARY KEY (id),
    UNIQUE KEY uq_estate_suumo_listing_no (listing_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='土地情報DB 層A：SUUMO の一覧で読める項目（v2.2.364）';

CREATE TABLE IF NOT EXISTS estate_homes (
    id                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    listing_no          VARCHAR(32)   NOT NULL COMMENT 'HOME''S の物件番号（URL の b- の後ろの数字）',
    id_kind             VARCHAR(10)   NOT NULL DEFAULT '' COMMENT '物件番号の種類（BSale／BKodate。PR 枠だけで見た物件は空）',
    url                 VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '詳細ページの URL（? 以降は除く）',
    title               VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '物件名',
    type_text           VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '種別（土地）',
    is_bunjo            TINYINT(1)    NOT NULL DEFAULT 0 COMMENT '分譲の物件（1）',
    price_text          VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '価格の表記',
    access              VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '交通',
    address             VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '所在地（表示のまま）',
    land_area_text      VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '土地面積の表記',
    tsubo_text          VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '坪数と坪単価の表記（仲介の物件）',
    ratio_text          VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '建ぺい率/容積率の表記（仲介の物件）',
    use_district        VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '用途地域',
    building_condition  VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '建築条件',
    current_status      VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '現況',
    transaction_type    VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '取引態様',
    lots_text           VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '販売区画/総区画',
    features            VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '主な特徴（キーワードを「、」でつないだもの）',
    company             VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '掲載会社',
    is_pr               TINYINT(1)    NOT NULL DEFAULT 0 COMMENT 'PR 枠だけで見た物件（1）',
    raw                 MEDIUMTEXT    NULL COMMENT '読めた見出しと値の組すべて（JSON）',
    first_seen_at       DATETIME      NOT NULL COMMENT '初めて取り込んだ日時（日本時間）',
    last_seen_at        DATETIME      NOT NULL COMMENT '最後に取り込んだ日時（日本時間）',
    last_seen_staff_id  INT           NULL COMMENT '最後に見た社員（staff.id）',
    PRIMARY KEY (id),
    UNIQUE KEY uq_estate_homes_listing_no (listing_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='土地情報DB 層A：HOME''S の一覧で読める項目（v2.2.364）';


-- ---------------------------------------------------------------
-- 左のメニュー（menu_item）。backend/scripts/menu/build-menu-sql.ts で作成。元は frontend/src/components/menu/menuDefaults.ts
-- ⚠️ 先に menu_item の表があること（2026-12-03_menu_item_user_state.sql）。⚠️ 原稿に無い項目は消す（原稿が正）
-- ---------------------------------------------------------------
-- order（57項目・見出し 数値管理・顧客管理・予算管理・KPI推移・イベント管理・他社動向・システム管理）
DELETE FROM menu_item WHERE category = 'order' AND menu_key NOT IN ('claudeAnalysis', 'company', 'team_summary', 'marketing', 'rank', 'map', 'market', 'loanRates', 'dailyReports', 'staffContractRate', 'ranking', 'duplicateInquiry', 'accessAnalysis', 'callStatus', 'introductorySummary', 'eventSummary', 'googleReview', 'list', 'database', 'insideSales', 'blackList', 'afterInterview', 'ambassadorInquiry', 'introductoryInquiry', 'eventInquiry', 'festa', 'shop', 'customer', 'budget', 'shopTrend', 'customerTrend', 'calendar', 'campaign', 'photo', 'ownersHouseAdmin', 'ownersHouse', 'eventForm', 'competitorAds', 'competitorMaterials', 'competitorSummary', 'competitorReports', 'editShop', 'editStaff', 'editAuth', 'uploadLoan', 'securityLog', 'syncLog', 'accessLog', 'sharedReports', 'budgetTable', 'callStatusSettings', 'tableDefinition', 'satbase', 'estateImportStatus', 'mediaSettings', 'ambassador', 'eventBudget');
INSERT INTO menu_item (category, menu_key, heading, heading_sort, sort, label, path, icon, authority, sp_show, match_paths, exact_match, admin_mark, pending, show_flag) VALUES
  ('order', 'claudeAnalysis', '数値管理', 10, 10, 'Claudeによる分析', '/claudeAnalysis', 'claude-spark', '', 0, '', 0, 1, 0, 1),
  ('order', 'company', '数値管理', 10, 20, '全社報告用フォーマット', '/company', 'fa-rainbow', '', 1, '/company,/quarterSummary', 0, 0, 0, 1),
  ('order', 'team_summary', '数値管理', 10, 30, 'チームサマリー', '/teamSummary', 'fa-people-group', '', 1, '/teamSummary', 0, 0, 0, 1),
  ('order', 'marketing', '数値管理', 10, 40, 'マーケティング用', '/storeQuadrant', 'fa-table-cells-large', 'Master', 0, '', 0, 1, 0, 1),
  ('order', 'rank', '数値管理', 10, 50, '店舗・担当別反響', '/rank', 'fa-person', '', 1, '', 1, 0, 0, 1),
  ('order', 'map', '数値管理', 10, 60, '反響MAP', '/map', 'fa-map', '', 1, '', 1, 0, 0, 1),
  ('order', 'market', '数値管理', 10, 70, 'マーケット情報', '/market', 'fa-arrow-trend-up', '', 0, '', 0, 0, 0, 1),
  ('order', 'loanRates', '数値管理', 10, 80, '金利データ', '/loanRates', 'fa-percent', '', 0, '', 0, 0, 0, 1),
  ('order', 'dailyReports', '数値管理', 10, 90, '月次日報', '/dailyReports', 'fa-file-lines', '', 0, '', 0, 0, 0, 1),
  ('order', 'staffContractRate', '数値管理', 10, 100, '営業別契約率', '/staffContractRate', 'fa-user-check', '', 0, '', 0, 1, 0, 1),
  ('order', 'ranking', '数値管理', 10, 110, '契約数ランキング', '/ranking', 'fa-trophy', '', 0, '', 0, 0, 0, 1),
  ('order', 'duplicateInquiry', '数値管理', 10, 120, '重複反響サマリー', '/duplicateInquiry', 'fa-clone', '', 0, '', 0, 0, 0, 1),
  ('order', 'accessAnalysis', '数値管理', 10, 130, 'アクセス解析', '/accessAnalysis', 'fa-arrow-pointer', '', 0, '', 0, 1, 0, 1),
  ('order', 'callStatus', '数値管理', 10, 140, '架電状況', '/callStatusOrder', 'fa-phone-flip', '', 0, '', 0, 0, 0, 1),
  ('order', 'introductorySummary', '数値管理', 10, 150, '紹介キャンペーン', '/introductorySummary', 'fa-handshake', '', 0, '', 0, 0, 0, 1),
  ('order', 'eventSummary', '数値管理', 10, 160, '集客イベント', '/eventSummary', 'fa-flag', '', 0, '', 0, 0, 0, 1),
  ('order', 'googleReview', '数値管理', 10, 170, 'Google口コミ', '/googleReview', 'fa-star', '', 0, '', 0, 0, 0, 1),
  ('order', 'list', '顧客管理', 20, 180, '反響一覧', '/list', 'fa-phone', '', 1, '', 1, 0, 0, 1),
  ('order', 'database', '顧客管理', 20, 190, '顧客DB', '/database', 'fa-magnifying-glass', '', 1, '', 1, 0, 0, 1),
  ('order', 'insideSales', '顧客管理', 20, 200, 'ISカレンダー', '/insideSales', 'fa-headset', 'insideSales,Master', 1, '', 0, 1, 0, 1),
  ('order', 'blackList', '顧客管理', 20, 210, 'ブラックリスト設定', '/blackList', 'fa-ban', '', 0, '', 0, 0, 0, 1),
  ('order', 'afterInterview', '顧客管理', 20, 220, '事後アンケート', '/afterInterview', 'fa-clipboard-check', '', 0, '', 0, 0, 0, 1),
  ('order', 'ambassadorInquiry', '顧客管理', 20, 230, 'アンバサダー反響', '/ambassadorInquiry', 'fa-medal', '', 0, '', 0, 0, 0, 1),
  ('order', 'introductoryInquiry', '顧客管理', 20, 240, '紹介キャンペーン', '/introductoryInquiry', 'fa-handshake-angle', '', 0, '', 0, 0, 0, 1),
  ('order', 'eventInquiry', '顧客管理', 20, 250, '集客イベント', '/eventInquiry', 'fa-flag-checkered', '', 0, '', 0, 0, 0, 1),
  ('order', 'festa', '顧客管理', 20, 260, 'おうちづくりフェスタ2026', '/festa', 'fa-house-flag', '', 0, '', 0, 0, 0, 1),
  ('order', 'shop', '予算管理', 30, 270, '店舗別広告費', '/shop', 'fa-chart-pie', '', 0, '', 1, 0, 0, 1),
  ('order', 'customer', '予算管理', 30, 280, '販促媒体別広告費', '/customer', 'fa-mobile-screen', '', 0, '', 1, 0, 0, 1),
  ('order', 'budget', '予算管理', 30, 290, '予算詳細', '/budget', 'fa-money-check', 'BrandAdmin,Master', 0, '', 0, 1, 0, 1),
  ('order', 'shopTrend', 'KPI推移', 40, 300, '店舗別反響推移', '/shopTrend', 'fa-shop', '', 0, '', 1, 0, 0, 1),
  ('order', 'customerTrend', 'KPI推移', 40, 310, '販促媒体別反響推移', '/customerTrend', 'fa-chart-bar', '', 0, '', 1, 0, 0, 1),
  ('order', 'calendar', 'イベント管理', 50, 320, 'カレンダー', '/calendar', 'fa-calendar', '', 0, '', 1, 0, 0, 1),
  ('order', 'campaign', 'イベント管理', 50, 330, 'キャンペーン管理', '/campaign', 'fa-calendar-days', 'BrandAdmin,Master', 0, '/campaign,/editcampaign', 0, 1, 0, 1),
  ('order', 'photo', 'イベント管理', 50, 340, 'K-snap登録', '/photo', 'fa-camera', '', 0, '', 0, 0, 0, 1),
  ('order', 'ownersHouseAdmin', 'イベント管理', 50, 350, 'オーナーズハウス', '/ownersHouseAdmin', 'fa-house-chimney', '', 0, '', 1, 0, 0, 1),
  ('order', 'ownersHouse', 'イベント管理', 50, 360, 'オーナーズハウス募集', '/ownersHouse', 'fa-house-user', '', 0, '', 1, 0, 0, 1),
  ('order', 'eventForm', 'イベント管理', 50, 370, '集客イベント', '/eventForm', 'fa-pen-to-square', '', 0, '', 0, 0, 0, 1),
  ('order', 'competitorAds', '他社動向', 60, 380, '他社広告ライブラリ', '/competitorAds', 'fa-rectangle-ad', '', 0, '', 0, 0, 0, 1),
  ('order', 'competitorMaterials', '他社動向', 60, 390, '他社資料', '/competitorMaterials', 'fa-folder-open', '', 0, '', 0, 0, 0, 1),
  ('order', 'competitorSummary', '他社動向', 60, 400, '競合サマリー', '/competitorSummary', 'fa-binoculars', '', 0, '', 0, 0, 0, 1),
  ('order', 'competitorReports', '他社動向', 60, 410, 'Claudeによる競合分析', '/competitorReports', 'claude-spark', '', 0, '', 0, 0, 0, 1),
  ('order', 'editShop', 'システム管理', 70, 420, '店舗編集', '/editShop', 'fa-building-user', '', 0, '', 0, 0, 0, 1),
  ('order', 'editStaff', 'システム管理', 70, 430, 'スタッフ編集・追加', '/editStaff', 'fa-user-pen', '', 0, '', 0, 0, 0, 1),
  ('order', 'editAuth', 'システム管理', 70, 440, '権限編集', '/editAuth', 'fa-user-shield', '', 0, '', 0, 0, 0, 1),
  ('order', 'uploadLoan', 'システム管理', 70, 450, 'ローン情報更新', '/uploadLoan', 'fa-building-columns', '', 0, '', 0, 1, 0, 1),
  ('order', 'securityLog', 'システム管理', 70, 460, 'セキュリティログ', '/securityLog', 'fa-shield-halved', '', 0, '', 0, 1, 0, 1),
  ('order', 'syncLog', 'システム管理', 70, 470, 'ポータル連携ログ', '/syncLog', 'fa-rotate', '', 0, '', 0, 1, 0, 1),
  ('order', 'accessLog', 'システム管理', 70, 480, 'アクセス記録', '/accessLog', 'fa-clock-rotate-left', '', 0, '', 0, 1, 0, 1),
  ('order', 'sharedReports', 'システム管理', 70, 490, '共有レポート', '/sharedReports', 'fa-share-nodes', '', 0, '', 0, 1, 0, 1),
  ('order', 'budgetTable', 'システム管理', 70, 500, '予算テーブル', '/budgetTable', 'fa-table', '', 0, '', 0, 1, 0, 1),
  ('order', 'callStatusSettings', 'システム管理', 70, 510, '架電ステータス', '/callStatusSettings', 'fa-list-check', '', 0, '', 0, 1, 0, 1),
  ('order', 'tableDefinition', 'システム管理', 70, 520, 'テーブル定義書', '/tableDefinition', 'fa-database', '', 0, '', 0, 1, 0, 1),
  ('order', 'satbase', 'システム管理', 70, 530, 'SatBaseサマリー', '/satbase', 'fa-city', '', 0, '', 0, 1, 0, 1),
  ('order', 'estateImportStatus', 'システム管理', 70, 540, '土地情報の取り込み状況', '/estateImportStatus', 'fa-map-location-dot', '', 0, '', 0, 1, 0, 1),
  ('order', 'mediaSettings', 'システム管理', 70, 550, '販促媒体設定', '/mediaSettings', 'fa-bullhorn', '', 0, '', 0, 0, 0, 1),
  ('order', 'ambassador', 'システム管理', 70, 560, 'アンバサダー管理', '/ambassador', 'fa-id-badge', '', 0, '', 1, 0, 0, 1),
  ('order', 'eventBudget', 'システム管理', 70, 570, '集客イベント広告費', '/eventBudget', 'fa-yen-sign', '', 0, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);
-- spec（61項目・見出し 数値管理・顧客管理・予算管理・KPI推移・イベント管理・土地仕入・他社動向・システム管理）
DELETE FROM menu_item WHERE category = 'spec' AND menu_key NOT IN ('claudeAnalysis', 'company', 'team_summary', 'marketing', 'rank', 'map', 'market', 'loanRates', 'dailyReports', 'staffContractRate', 'ranking', 'duplicateInquiry', 'accessAnalysis', 'callStatus', 'introductorySummary', 'eventSummary', 'googleReview', 'list', 'database', 'property', 'blackList', 'afterInterview', 'ambassadorInquiry', 'introductoryInquiry', 'eventInquiry', 'festa', 'shop', 'customer', 'budget', 'shopTrend', 'customerTrend', 'ownersHouse', 'eventForm', 'landDashboard', 'landDaily', 'landDeals', 'landVendors', 'landAnalysis', 'landMember', 'landTargets', 'landSettings', 'competitorAds', 'competitorMaterials', 'competitorSummary', 'competitorReports', 'editShop', 'editStaff', 'editAuth', 'uploadLoan', 'securityLog', 'syncLog', 'accessLog', 'sharedReports', 'budgetTable', 'callStatusSettings', 'tableDefinition', 'satbase', 'estateImportStatus', 'mediaSettings', 'ambassador', 'eventBudget');
INSERT INTO menu_item (category, menu_key, heading, heading_sort, sort, label, path, icon, authority, sp_show, match_paths, exact_match, admin_mark, pending, show_flag) VALUES
  ('spec', 'claudeAnalysis', '数値管理', 10, 10, 'Claudeによる分析', '/claudeAnalysis', 'claude-spark', '', 0, '', 0, 1, 0, 1),
  ('spec', 'company', '数値管理', 10, 20, '全社報告用フォーマット', '/company', 'fa-rainbow', '', 1, '/company,/quarterSummary', 0, 0, 0, 1),
  ('spec', 'team_summary', '数値管理', 10, 30, 'チームサマリー', '/teamSummary', 'fa-people-group', '', 1, '/teamSummary', 0, 0, 0, 1),
  ('spec', 'marketing', '数値管理', 10, 40, 'マーケティング用', '/storeQuadrant', 'fa-table-cells-large', 'Master', 0, '', 0, 1, 0, 1),
  ('spec', 'rank', '数値管理', 10, 50, '店舗・担当別反響', '/rank', 'fa-person', '', 1, '', 1, 0, 0, 1),
  ('spec', 'map', '数値管理', 10, 60, '反響MAP', '/map', 'fa-map', '', 1, '', 1, 0, 0, 1),
  ('spec', 'market', '数値管理', 10, 70, 'マーケット情報', '/market', 'fa-arrow-trend-up', '', 0, '', 0, 0, 0, 1),
  ('spec', 'loanRates', '数値管理', 10, 80, '金利データ', '/loanRates', 'fa-percent', '', 0, '', 0, 0, 0, 1),
  ('spec', 'dailyReports', '数値管理', 10, 90, '月次日報', '/dailyReports', 'fa-file-lines', '', 0, '', 0, 0, 0, 1),
  ('spec', 'staffContractRate', '数値管理', 10, 100, '営業別契約率', '/staffContractRate', 'fa-user-check', '', 0, '', 0, 1, 0, 1),
  ('spec', 'ranking', '数値管理', 10, 110, '契約数ランキング', '/ranking', 'fa-trophy', '', 0, '', 0, 0, 0, 1),
  ('spec', 'duplicateInquiry', '数値管理', 10, 120, '重複反響サマリー', '/duplicateInquiry', 'fa-clone', '', 0, '', 0, 0, 0, 1),
  ('spec', 'accessAnalysis', '数値管理', 10, 130, 'アクセス解析', '/accessAnalysis', 'fa-arrow-pointer', '', 0, '', 0, 1, 0, 1),
  ('spec', 'callStatus', '数値管理', 10, 140, '架電状況', '/callStatusSpec', 'fa-phone-flip', '', 0, '', 0, 0, 0, 1),
  ('spec', 'introductorySummary', '数値管理', 10, 150, '紹介キャンペーン', '/introductorySummary', 'fa-handshake', '', 0, '', 0, 0, 0, 1),
  ('spec', 'eventSummary', '数値管理', 10, 160, '集客イベント', '/eventSummary', 'fa-flag', '', 0, '', 0, 0, 0, 1),
  ('spec', 'googleReview', '数値管理', 10, 170, 'Google口コミ', '/googleReview', 'fa-star', '', 0, '', 0, 0, 0, 1),
  ('spec', 'list', '顧客管理', 20, 180, '反響一覧', '/list', 'fa-phone', '', 1, '', 1, 0, 0, 1),
  ('spec', 'database', '顧客管理', 20, 190, '顧客DB', '/database', 'fa-magnifying-glass', '', 1, '', 1, 0, 0, 1),
  ('spec', 'property', '顧客管理', 20, 200, '物件DB', '/property', 'fa-house', '', 0, '', 0, 0, 0, 1),
  ('spec', 'blackList', '顧客管理', 20, 210, 'ブラックリスト設定', '/blackList', 'fa-ban', '', 0, '', 0, 0, 0, 1),
  ('spec', 'afterInterview', '顧客管理', 20, 220, '事後アンケート', '/afterInterview', 'fa-clipboard-check', '', 0, '', 0, 0, 0, 1),
  ('spec', 'ambassadorInquiry', '顧客管理', 20, 230, 'アンバサダー反響', '/ambassadorInquiry', 'fa-medal', '', 0, '', 0, 0, 0, 1),
  ('spec', 'introductoryInquiry', '顧客管理', 20, 240, '紹介キャンペーン', '/introductoryInquiry', 'fa-handshake-angle', '', 0, '', 0, 0, 0, 1),
  ('spec', 'eventInquiry', '顧客管理', 20, 250, '集客イベント', '/eventInquiry', 'fa-flag-checkered', '', 0, '', 0, 0, 0, 1),
  ('spec', 'festa', '顧客管理', 20, 260, 'おうちづくりフェスタ2026', '/festa', 'fa-house-flag', '', 0, '', 0, 0, 0, 1),
  ('spec', 'shop', '予算管理', 30, 270, '店舗別広告費', '/shop', 'fa-chart-pie', '', 0, '', 1, 0, 0, 1),
  ('spec', 'customer', '予算管理', 30, 280, '販促媒体別広告費', '/customer', 'fa-mobile-screen', '', 0, '', 1, 0, 0, 1),
  ('spec', 'budget', '予算管理', 30, 290, '予算詳細', '/budget', 'fa-money-check', 'BrandAdmin,Master', 0, '', 0, 1, 0, 1),
  ('spec', 'shopTrend', 'KPI推移', 40, 300, '店舗別反響推移', '/shopTrend', 'fa-shop', '', 0, '', 1, 0, 0, 1),
  ('spec', 'customerTrend', 'KPI推移', 40, 310, '販促媒体別反響推移', '/customerTrend', 'fa-chart-bar', '', 0, '', 1, 0, 0, 1),
  ('spec', 'ownersHouse', 'イベント管理', 50, 320, 'オーナーズハウス募集', '/ownersHouse', 'fa-house-user', '', 0, '', 1, 0, 0, 1),
  ('spec', 'eventForm', 'イベント管理', 50, 330, '集客イベント', '/eventForm', 'fa-pen-to-square', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landDashboard', '土地仕入', 60, 340, '仕入ダッシュボード', '/landDashboard', 'fa-chart-line', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landDaily', '土地仕入', 60, 350, '日次・アプローチ', '/landDaily', 'fa-shoe-prints', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landDeals', '土地仕入', 60, 360, '仕入案件一覧', '/landDeals', 'fa-map-location-dot', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landVendors', '土地仕入', 60, 370, '業者マスタ', '/landVendors', 'fa-building', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landAnalysis', '土地仕入', 60, 380, '仕入分析', '/landAnalysis', 'fa-magnifying-glass-chart', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landMember', '土地仕入', 60, 390, '個人別実績', '/landMember', 'fa-user', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landTargets', '土地仕入', 60, 400, '目標・月次入力', '/landTargets', 'fa-bullseye', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landSettings', '土地仕入', 60, 410, '仕入設定', '/landSettings', 'fa-gear', '', 0, '', 0, 0, 0, 1),
  ('spec', 'competitorAds', '他社動向', 70, 420, '他社広告ライブラリ', '/competitorAds', 'fa-rectangle-ad', '', 0, '', 0, 0, 0, 1),
  ('spec', 'competitorMaterials', '他社動向', 70, 430, '他社資料', '/competitorMaterials', 'fa-folder-open', '', 0, '', 0, 0, 0, 1),
  ('spec', 'competitorSummary', '他社動向', 70, 440, '競合サマリー', '/competitorSummary', 'fa-binoculars', '', 0, '', 0, 0, 0, 1),
  ('spec', 'competitorReports', '他社動向', 70, 450, 'Claudeによる競合分析', '/competitorReports', 'claude-spark', '', 0, '', 0, 0, 0, 1),
  ('spec', 'editShop', 'システム管理', 80, 460, '店舗編集', '/editShop', 'fa-building-user', '', 0, '', 0, 0, 0, 1),
  ('spec', 'editStaff', 'システム管理', 80, 470, 'スタッフ編集・追加', '/editStaff', 'fa-user-pen', '', 0, '', 0, 0, 0, 1),
  ('spec', 'editAuth', 'システム管理', 80, 480, '権限編集', '/editAuth', 'fa-user-shield', '', 0, '', 0, 0, 0, 1),
  ('spec', 'uploadLoan', 'システム管理', 80, 490, 'ローン情報更新', '/uploadLoan', 'fa-building-columns', '', 0, '', 0, 1, 0, 1),
  ('spec', 'securityLog', 'システム管理', 80, 500, 'セキュリティログ', '/securityLog', 'fa-shield-halved', '', 0, '', 0, 1, 0, 1),
  ('spec', 'syncLog', 'システム管理', 80, 510, 'ポータル連携ログ', '/syncLog', 'fa-rotate', '', 0, '', 0, 1, 0, 1),
  ('spec', 'accessLog', 'システム管理', 80, 520, 'アクセス記録', '/accessLog', 'fa-clock-rotate-left', '', 0, '', 0, 1, 0, 1),
  ('spec', 'sharedReports', 'システム管理', 80, 530, '共有レポート', '/sharedReports', 'fa-share-nodes', '', 0, '', 0, 1, 0, 1),
  ('spec', 'budgetTable', 'システム管理', 80, 540, '予算テーブル', '/budgetTable', 'fa-table', '', 0, '', 0, 1, 0, 1),
  ('spec', 'callStatusSettings', 'システム管理', 80, 550, '架電ステータス', '/callStatusSettings', 'fa-list-check', '', 0, '', 0, 1, 0, 1),
  ('spec', 'tableDefinition', 'システム管理', 80, 560, 'テーブル定義書', '/tableDefinition', 'fa-database', '', 0, '', 0, 1, 0, 1),
  ('spec', 'satbase', 'システム管理', 80, 570, 'SatBaseサマリー', '/satbase', 'fa-city', '', 0, '', 0, 1, 0, 1),
  ('spec', 'estateImportStatus', 'システム管理', 80, 580, '土地情報の取り込み状況', '/estateImportStatus', 'fa-map-location-dot', '', 0, '', 0, 1, 0, 1),
  ('spec', 'mediaSettings', 'システム管理', 80, 590, '販促媒体設定', '/mediaSettings', 'fa-bullhorn', '', 0, '', 0, 0, 0, 1),
  ('spec', 'ambassador', 'システム管理', 80, 600, 'アンバサダー管理', '/ambassador', 'fa-id-badge', '', 0, '', 1, 0, 0, 1),
  ('spec', 'eventBudget', 'システム管理', 80, 610, '集客イベント広告費', '/eventBudget', 'fa-yen-sign', '', 0, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);
-- used（48項目・見出し 数値管理・顧客管理・予算管理・KPI推移・イベント管理・他社動向・システム管理）
DELETE FROM menu_item WHERE category = 'used' AND menu_key NOT IN ('claudeAnalysis', 'company', 'rank', 'map', 'market', 'loanRates', 'dailyReports', 'staffContractRate', 'ranking', 'duplicateInquiry', 'accessAnalysis', 'callStatus', 'introductorySummary', 'eventSummary', 'googleReview', 'callq_used', 'list_renove', 'database', 'blackList', 'afterInterview', 'ambassadorInquiry', 'introductoryInquiry', 'eventInquiry', 'festa', 'budget', 'shopTrend', 'ownersHouse', 'eventForm', 'competitorAds', 'competitorMaterials', 'competitorSummary', 'competitorReports', 'editShop', 'editStaff', 'editAuth', 'uploadLoan', 'securityLog', 'syncLog', 'accessLog', 'sharedReports', 'budgetTable', 'callStatusSettings', 'tableDefinition', 'satbase', 'estateImportStatus', 'mediaSettings', 'ambassador', 'eventBudget');
INSERT INTO menu_item (category, menu_key, heading, heading_sort, sort, label, path, icon, authority, sp_show, match_paths, exact_match, admin_mark, pending, show_flag) VALUES
  ('used', 'claudeAnalysis', '数値管理', 10, 10, 'Claudeによる分析', '/claudeAnalysis', 'claude-spark', '', 0, '', 0, 1, 0, 1),
  ('used', 'company', '数値管理', 10, 20, '全社報告用フォーマット', '/company', 'fa-rainbow', '', 1, '/company,/quarterSummary', 0, 0, 0, 1),
  ('used', 'rank', '数値管理', 10, 30, '店舗・担当別反響', '/rank', 'fa-person', '', 1, '', 1, 0, 0, 1),
  ('used', 'map', '数値管理', 10, 40, '反響MAP', '/map', 'fa-map', '', 1, '', 1, 0, 0, 1),
  ('used', 'market', '数値管理', 10, 50, 'マーケット情報', '/market', 'fa-arrow-trend-up', '', 0, '', 0, 0, 0, 1),
  ('used', 'loanRates', '数値管理', 10, 60, '金利データ', '/loanRates', 'fa-percent', '', 0, '', 0, 0, 0, 1),
  ('used', 'dailyReports', '数値管理', 10, 70, '月次日報', '/dailyReports', 'fa-file-lines', '', 0, '', 0, 0, 0, 1),
  ('used', 'staffContractRate', '数値管理', 10, 80, '営業別契約率', '/staffContractRate', 'fa-user-check', '', 0, '', 0, 1, 0, 1),
  ('used', 'ranking', '数値管理', 10, 90, '契約数ランキング', '/ranking', 'fa-trophy', '', 0, '', 0, 0, 0, 1),
  ('used', 'duplicateInquiry', '数値管理', 10, 100, '重複反響サマリー', '/duplicateInquiry', 'fa-clone', '', 0, '', 0, 0, 0, 1),
  ('used', 'accessAnalysis', '数値管理', 10, 110, 'アクセス解析', '/accessAnalysis', 'fa-arrow-pointer', '', 0, '', 0, 1, 0, 1),
  ('used', 'callStatus', '数値管理', 10, 120, '架電状況', '/callStatusUsed', 'fa-phone-flip', '', 0, '', 0, 0, 0, 1),
  ('used', 'introductorySummary', '数値管理', 10, 130, '紹介キャンペーン', '/introductorySummary', 'fa-handshake', '', 0, '', 0, 0, 0, 1),
  ('used', 'eventSummary', '数値管理', 10, 140, '集客イベント', '/eventSummary', 'fa-flag', '', 0, '', 0, 0, 0, 1),
  ('used', 'googleReview', '数値管理', 10, 150, 'Google口コミ', '/googleReview', 'fa-star', '', 0, '', 0, 0, 0, 1),
  ('used', 'callq_used', '顧客管理', 20, 160, '今日の架電キュー', '/usedCallQueue', 'fa-phone-volume', '', 1, '', 1, 0, 0, 1),
  ('used', 'list_renove', '顧客管理', 20, 170, '反響一覧', '/list?shop=renove', 'fa-phone', '', 1, '', 1, 0, 0, 1),
  ('used', 'database', '顧客管理', 20, 180, '顧客DB', '/database', 'fa-magnifying-glass', '', 1, '', 1, 0, 0, 1),
  ('used', 'blackList', '顧客管理', 20, 190, 'ブラックリスト設定', '/blackList', 'fa-ban', '', 0, '', 0, 0, 0, 1),
  ('used', 'afterInterview', '顧客管理', 20, 200, '事後アンケート', '/afterInterview', 'fa-clipboard-check', '', 0, '', 0, 0, 0, 1),
  ('used', 'ambassadorInquiry', '顧客管理', 20, 210, 'アンバサダー反響', '/ambassadorInquiry', 'fa-medal', '', 0, '', 0, 0, 0, 1),
  ('used', 'introductoryInquiry', '顧客管理', 20, 220, '紹介キャンペーン', '/introductoryInquiry', 'fa-handshake-angle', '', 0, '', 0, 0, 0, 1),
  ('used', 'eventInquiry', '顧客管理', 20, 230, '集客イベント', '/eventInquiry', 'fa-flag-checkered', '', 0, '', 0, 0, 0, 1),
  ('used', 'festa', '顧客管理', 20, 240, 'おうちづくりフェスタ2026', '/festa', 'fa-house-flag', '', 0, '', 0, 0, 0, 1),
  ('used', 'budget', '予算管理', 30, 250, '予算詳細', '/budget', 'fa-money-check', 'BrandAdmin,Master', 0, '', 0, 1, 0, 1),
  ('used', 'shopTrend', 'KPI推移', 40, 260, '店舗別反響推移', '/shopTrend', 'fa-shop', '', 0, '', 1, 0, 0, 1),
  ('used', 'ownersHouse', 'イベント管理', 50, 270, 'オーナーズハウス募集', '/ownersHouse', 'fa-house-user', '', 0, '', 1, 0, 0, 1),
  ('used', 'eventForm', 'イベント管理', 50, 280, '集客イベント', '/eventForm', 'fa-pen-to-square', '', 0, '', 0, 0, 0, 1),
  ('used', 'competitorAds', '他社動向', 60, 290, '他社広告ライブラリ', '/competitorAds', 'fa-rectangle-ad', '', 0, '', 0, 0, 0, 1),
  ('used', 'competitorMaterials', '他社動向', 60, 300, '他社資料', '/competitorMaterials', 'fa-folder-open', '', 0, '', 0, 0, 0, 1),
  ('used', 'competitorSummary', '他社動向', 60, 310, '競合サマリー', '/competitorSummary', 'fa-binoculars', '', 0, '', 0, 0, 0, 1),
  ('used', 'competitorReports', '他社動向', 60, 320, 'Claudeによる競合分析', '/competitorReports', 'claude-spark', '', 0, '', 0, 0, 0, 1),
  ('used', 'editShop', 'システム管理', 70, 330, '店舗編集', '/editShop', 'fa-building-user', '', 0, '', 0, 0, 0, 1),
  ('used', 'editStaff', 'システム管理', 70, 340, 'スタッフ編集・追加', '/editStaff', 'fa-user-pen', '', 0, '', 0, 0, 0, 1),
  ('used', 'editAuth', 'システム管理', 70, 350, '権限編集', '/editAuth', 'fa-user-shield', '', 0, '', 0, 0, 0, 1),
  ('used', 'uploadLoan', 'システム管理', 70, 360, 'ローン情報更新', '/uploadLoan', 'fa-building-columns', '', 0, '', 0, 1, 0, 1),
  ('used', 'securityLog', 'システム管理', 70, 370, 'セキュリティログ', '/securityLog', 'fa-shield-halved', '', 0, '', 0, 1, 0, 1),
  ('used', 'syncLog', 'システム管理', 70, 380, 'ポータル連携ログ', '/syncLog', 'fa-rotate', '', 0, '', 0, 1, 0, 1),
  ('used', 'accessLog', 'システム管理', 70, 390, 'アクセス記録', '/accessLog', 'fa-clock-rotate-left', '', 0, '', 0, 1, 0, 1),
  ('used', 'sharedReports', 'システム管理', 70, 400, '共有レポート', '/sharedReports', 'fa-share-nodes', '', 0, '', 0, 1, 0, 1),
  ('used', 'budgetTable', 'システム管理', 70, 410, '予算テーブル', '/budgetTable', 'fa-table', '', 0, '', 0, 1, 0, 1),
  ('used', 'callStatusSettings', 'システム管理', 70, 420, '架電ステータス', '/callStatusSettings', 'fa-list-check', '', 0, '', 0, 1, 0, 1),
  ('used', 'tableDefinition', 'システム管理', 70, 430, 'テーブル定義書', '/tableDefinition', 'fa-database', '', 0, '', 0, 1, 0, 1),
  ('used', 'satbase', 'システム管理', 70, 440, 'SatBaseサマリー', '/satbase', 'fa-city', '', 0, '', 0, 1, 0, 1),
  ('used', 'estateImportStatus', 'システム管理', 70, 450, '土地情報の取り込み状況', '/estateImportStatus', 'fa-map-location-dot', '', 0, '', 0, 1, 0, 1),
  ('used', 'mediaSettings', 'システム管理', 70, 460, '販促媒体設定', '/mediaSettings', 'fa-bullhorn', '', 0, '', 0, 0, 0, 1),
  ('used', 'ambassador', 'システム管理', 70, 470, 'アンバサダー管理', '/ambassador', 'fa-id-badge', '', 0, '', 1, 0, 0, 1),
  ('used', 'eventBudget', 'システム管理', 70, 480, '集客イベント広告費', '/eventBudget', 'fa-yen-sign', '', 0, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);
-- realty（41項目・見出し 日々の行動・集計・分析・入力・台帳・点検・管理・Dashboard・他社動向・システム管理）
DELETE FROM menu_item WHERE category = 'realty' AND menu_key NOT IN ('callq', 'navi', 'dash', 'sales', 'bmonthly', 'lost', 'leads', 'buyleads', 'deals', 'resale', 'ledger', 'srep', 'renew', 'weekly', 'quality', 'comp', 'manual', 'settings', 'company', 'report', 'property', 'competitorAds', 'competitorMaterials', 'competitorSummary', 'competitorReports', 'editShop', 'editStaff', 'editAuth', 'uploadLoan', 'securityLog', 'syncLog', 'accessLog', 'sharedReports', 'budgetTable', 'callStatusSettings', 'tableDefinition', 'satbase', 'estateImportStatus', 'mediaSettings', 'ambassador', 'eventBudget');
INSERT INTO menu_item (category, menu_key, heading, heading_sort, sort, label, path, icon, authority, sp_show, match_paths, exact_match, admin_mark, pending, show_flag) VALUES
  ('realty', 'callq', '日々の行動', 10, 10, '今日の架電キュー', '/realtyCallQueue', 'fa-phone', '', 0, '', 0, 0, 0, 1),
  ('realty', 'navi', '日々の行動', 10, 20, '架電ナビ（一括査定）', '/realtyCallNavi', 'fa-compass', '', 0, '', 0, 0, 0, 1),
  ('realty', 'dash', '集計・分析', 20, 30, 'チームサマリー', '/summary', 'fa-chart-line', '', 0, '', 0, 0, 0, 1),
  ('realty', 'sales', '集計・分析', 20, 40, '月次売上管理', '/realtySales', 'fa-chart-column', '', 0, '', 0, 0, 0, 1),
  ('realty', 'bmonthly', '集計・分析', 20, 50, '月次媒介管理', '/realtyBaikaiMonthly', 'fa-chart-area', '', 0, '', 0, 0, 0, 1),
  ('realty', 'lost', '集計・分析', 20, 60, '失注・他決の分析', '/realtyLost', 'fa-puzzle-piece', '', 0, '', 0, 0, 0, 1),
  ('realty', 'leads', '入力・台帳', 30, 70, '売り反響（一括査定）', '/leadSell', 'fa-envelope-open-text', '', 0, '', 0, 0, 0, 1),
  ('realty', 'buyleads', '入力・台帳', 30, 80, '買い反響（ポータル）', '/leadBuy', 'fa-house', '', 0, '', 0, 0, 0, 1),
  ('realty', 'deals', '入力・台帳', 30, 90, '商談案件管理', '/leadOpportunity', 'fa-tags', '', 0, '', 0, 0, 0, 1),
  ('realty', 'resale', '入力・台帳', 30, 100, '買取再販案件', '/leadResale', 'fa-hammer', '', 0, '', 0, 0, 0, 1),
  ('realty', 'ledger', '入力・台帳', 30, 110, '媒介獲得台帳', '/broker', 'fa-file-signature', '', 1, '', 0, 0, 0, 1),
  ('realty', 'srep', '入力・台帳', 30, 120, '売主への販売報告', '/realtyPending?view=srep', 'fa-bullhorn', '', 0, '', 1, 0, 1, 1),
  ('realty', 'renew', '入力・台帳', 30, 130, '媒介更新履歴', '/realtyPending?view=renew', 'fa-clipboard-list', '', 0, '', 1, 0, 1, 1),
  ('realty', 'weekly', '入力・台帳', 30, 140, '週次行動計画', '/realtyWeekly', 'fa-calendar-week', '', 0, '', 0, 0, 0, 1),
  ('realty', 'quality', '点検・管理', 40, 150, 'データ品質チェック', '/realtyPending?view=quality', 'fa-magnifying-glass', '', 0, '', 1, 0, 1, 1),
  ('realty', 'comp', '点検・管理', 40, 160, 'コンプライアンス', '/realtyCompliance', 'fa-triangle-exclamation', '', 0, '', 0, 0, 0, 1),
  ('realty', 'manual', '点検・管理', 40, 170, '媒介・いえらぶ手順書', '/realtyManual', 'fa-book-open', '', 0, '', 0, 0, 0, 1),
  ('realty', 'settings', '点検・管理', 40, 180, '設定・データ管理', '/realtySettings', 'fa-gear', '', 0, '', 0, 0, 0, 1),
  ('realty', 'company', 'Dashboard', 50, 190, '全社報告用フォーマット', '/company', 'fa-rainbow', '', 0, '', 0, 0, 0, 1),
  ('realty', 'report', 'Dashboard', 50, 200, '月次報告書', '/report', 'fa-calendar', '', 0, '', 0, 0, 0, 1),
  ('realty', 'property', 'Dashboard', 50, 210, '掲載物件一覧', '/property', 'fa-building', '', 1, '', 0, 0, 0, 1),
  ('realty', 'competitorAds', '他社動向', 60, 220, '他社広告ライブラリ', '/competitorAds', 'fa-rectangle-ad', '', 0, '', 0, 0, 0, 1),
  ('realty', 'competitorMaterials', '他社動向', 60, 230, '他社資料', '/competitorMaterials', 'fa-folder-open', '', 0, '', 0, 0, 0, 1),
  ('realty', 'competitorSummary', '他社動向', 60, 240, '競合サマリー', '/competitorSummary', 'fa-binoculars', '', 0, '', 0, 0, 0, 1),
  ('realty', 'competitorReports', '他社動向', 60, 250, 'Claudeによる競合分析', '/competitorReports', 'claude-spark', '', 0, '', 0, 0, 0, 1),
  ('realty', 'editShop', 'システム管理', 70, 260, '店舗編集', '/editShop', 'fa-building-user', '', 0, '', 0, 0, 0, 1),
  ('realty', 'editStaff', 'システム管理', 70, 270, 'スタッフ編集・追加', '/editStaff', 'fa-user-pen', '', 0, '', 0, 0, 0, 1),
  ('realty', 'editAuth', 'システム管理', 70, 280, '権限編集', '/editAuth', 'fa-user-shield', '', 0, '', 0, 0, 0, 1),
  ('realty', 'uploadLoan', 'システム管理', 70, 290, 'ローン情報更新', '/uploadLoan', 'fa-building-columns', '', 0, '', 0, 1, 0, 1),
  ('realty', 'securityLog', 'システム管理', 70, 300, 'セキュリティログ', '/securityLog', 'fa-shield-halved', '', 0, '', 0, 1, 0, 1),
  ('realty', 'syncLog', 'システム管理', 70, 310, 'ポータル連携ログ', '/syncLog', 'fa-rotate', '', 0, '', 0, 1, 0, 1),
  ('realty', 'accessLog', 'システム管理', 70, 320, 'アクセス記録', '/accessLog', 'fa-clock-rotate-left', '', 0, '', 0, 1, 0, 1),
  ('realty', 'sharedReports', 'システム管理', 70, 330, '共有レポート', '/sharedReports', 'fa-share-nodes', '', 0, '', 0, 1, 0, 1),
  ('realty', 'budgetTable', 'システム管理', 70, 340, '予算テーブル', '/budgetTable', 'fa-table', '', 0, '', 0, 1, 0, 1),
  ('realty', 'callStatusSettings', 'システム管理', 70, 350, '架電ステータス', '/callStatusSettings', 'fa-list-check', '', 0, '', 0, 1, 0, 1),
  ('realty', 'tableDefinition', 'システム管理', 70, 360, 'テーブル定義書', '/tableDefinition', 'fa-database', '', 0, '', 0, 1, 0, 1),
  ('realty', 'satbase', 'システム管理', 70, 370, 'SatBaseサマリー', '/satbase', 'fa-city', '', 0, '', 0, 1, 0, 1),
  ('realty', 'estateImportStatus', 'システム管理', 70, 380, '土地情報の取り込み状況', '/estateImportStatus', 'fa-map-location-dot', '', 0, '', 0, 1, 0, 1),
  ('realty', 'mediaSettings', 'システム管理', 70, 390, '販促媒体設定', '/mediaSettings', 'fa-bullhorn', '', 0, '', 0, 0, 0, 1),
  ('realty', 'ambassador', 'システム管理', 70, 400, 'アンバサダー管理', '/ambassador', 'fa-id-badge', '', 0, '', 1, 0, 0, 1),
  ('realty', 'eventBudget', 'システム管理', 70, 410, '集客イベント広告費', '/eventBudget', 'fa-yen-sign', '', 0, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);

-- ---------------------------------------------------------------
-- 業務ガイドの記事（3本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- common/screen-275.md：土地情報DBの拡張機能
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '土地情報DBの拡張機能';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('土地情報DBの拡張機能', 'common', '画面の使い方', 'アットホーム・SUUMO・HOME''S の土地の一覧を見るだけで、その物件を社内の土地情報DBに取り込む Chrome の拡張機能の入れ方と使い方（2026年12月から）。', '社員がふだんどおりポータルサイトの土地の一覧を見るだけで、表示されている物件を社内の土地情報DBに取り込む、Chrome の拡張機能「土地情報DB 取り込み」の説明です。集めた土地は、架電やご来社のお客様にすぐ提案できるように、のちに Dashboard の画面で探せるようにします（地図・エリア・価格で探す画面は準備中です）。

> 自動では動きません。社員が一覧ページを開いたときに、そのページに表示されている物件だけを取り込みます。ページを送るのも、詳しいページを開くのも人です。

## 取り込めるページ
- **アットホーム**：土地の一覧（例 鹿児島市の土地の一覧）
- **SUUMO**：土地の一覧（市区町村から選んだ一覧・条件で絞った一覧）
- **HOME''S**：土地の一覧
- 物件の詳しいページでは動きません。取り込むのは、物件名・価格・所在地・土地面積・坪単価・建ぺい率と容積率・交通・掲載会社など、物件を特定して提案に使う項目だけです（写真や紹介文は取り込みません）

## 入れ方（パソコンごとに1回）
配られた zip ファイル（estate-collector で始まる名前）を使います。
1. zip を右クリックして「すべて展開」を押し、消さない場所（例 自分のフォルダの中）に展開します。⚠️ 展開したフォルダを消したり動かしたりすると、拡張機能が動かなくなります
2. Chrome のアドレス欄に「chrome://extensions」と入れて開き、右上の「デベロッパー モード」をオンにします
3. 左上の「パッケージ化されていない拡張機能を読み込む」を押し、1 で展開したフォルダ（中に manifest.json があるフォルダ）を選びます
4. Chrome の右上のパズルの形を押し、「土地情報DB 取り込み」の横のピンを押します。ツールバーにアイコンが出ます
5. Dashboard を開いてログインします。拡張機能のアイコンを押して「● Dashboard にログイン済み」と出ればできあがりです

> 注意：「Dashboard を開いてログインしてください」のままのときは、Dashboard の画面を開き直して5秒ほど待ってから、もう一度アイコンを押してください。

## 毎日の使い方
- ポータルの土地の一覧を、**新着順**に並べて見てください
- 数秒で、各物件の名前の横に小さな印が付きます
  - **新着**（赤）：初めて取り込んだ物件
  - **値下げ**（橙）：前に取り込んだときより価格が下がった物件
  - **更新**（青）：前から項目が変わった物件
  - **取得済み**（灰）：取り込み済みで変化の無い物件
- 新着順で見ていて「取得済み」ばかりになったら、そこから先は取り込み済みです。毎日数ページ見るだけで足ります
- アイコンの数字は、今日取り込んだ件数です。アイコンを押すと、サイト別の件数・最後のエラーが見られます

## アイコンの色と、困ったとき
- **緑の数字**：今日取り込んだ件数です
- **橙の数字**：送れずに貯まっているページの数です。アイコンを押して「最後のエラー」を見て、Dashboard にログインし直してから「送り直す」を押してください
- **赤い「!」**：読み取れなかったページがあります。アイコンを押して内容を見てください

> 注意：ポータルで「認証にご協力ください。」という画面が出たら、画面の案内に従ってパズル認証を済ませてください。拡張機能はこの画面を回避しません。短い時間に同じページを何度も開くと出やすくなります。

> 要確認：一覧なのに赤い「!」が続くときは、ポータルの画面が変わって読み取れなくなった可能性があります。システムの担当者に知らせてください（管理者は[[土地情報の取り込み状況]]でも見られます）。

> 要確認：ポータルの規約に合わせた使い方（見てよいページ・使い方の範囲）は、社内のルールに従ってください。集めた情報は社内の提案用で、外に出したり、ほかのサイトに載せたりはしません。

## 関係する記事
- [[土地情報の取り込み状況]]
', 275, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-276.md：土地情報の取り込み状況
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '土地情報の取り込み状況';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('土地情報の取り込み状況', 'common', '画面の使い方', '土地情報DBの拡張機能で取り込んだ物件の数（サイト別・社員別）と、読み取りエラーを見る画面（管理者だけ。2026年12月から）。', '左のメニュー「システム管理」の「土地情報の取り込み状況」（管理者だけ）。社員が[[土地情報DBの拡張機能]]でポータルの土地の一覧を見て取り込んだ物件の数と、拡張機能が読み取れなかったページ（読み取りエラー）を見る画面です。

[[画面:土地情報の取り込み状況]]

## 見方
- 上のカードに、掲載中の物件の数・今日の新着・この7日の値下げ・要確認・この7日の読み取りエラーが出ます
- **サイト別**：アットホーム・SUUMO・HOME''S ごとの物件の数、今日の新着、この7日の値下げ、今日開かれたページの数、最後に取り込んだ日時
- **社員別**：直近30日に、だれがどれだけ一覧を開いて取り込んだか。見出しを押すと並べ替えられます。「取り込んだ物件（のべ）」は、同じ物件を2回見れば2と数えます
- **読み取りエラー**：一覧ページなのに物件を1件も読めない、または物件番号・価格・所在地が半分以上取れなかったページ。新しい順に50件出ます

> 注意：取り込むのは、社員が開いた一覧のページだけです。見ていないエリアやページの物件は入りません。物件が一覧に出なくなっても、すぐに「掲載終了」とは決めません。

> 注意：同じページの読み取りエラーは1日1回だけ届きます。ポータルの「認証にご協力ください。」の画面はエラーに入りません。

> 要確認：同じサイトで読み取りエラーが続くときは、ポータルの画面が変わった可能性があります。システムの担当者に、エラーのページと拡張機能の版（表の「版」の列）を伝えてください。

## 関係する記事
- [[土地情報DBの拡張機能]]
- [[ポータル連携ログ]]
', 276, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-105.md：ヘッダーのメニュー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'ヘッダーのメニュー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('ヘッダーのメニュー', 'common', '画面の使い方', '画面のいちばん上にあったメニューは、2026年12月に左のメニューへ移しました。どこへ移ったかの一覧。', '画面のいちばん上に並んでいたメニュー（システム管理・反響管理・他社動向・活動サマリー・架電状況・公式アンバサダー・紹介キャンペーン・集客イベント・Google口コミ）と、「Claudeによる分析」「マーケット情報」「金利データ」「業務ガイド」のボタンは、2026年12月に[[左のメニュー]]へ移しました。画面のいちばん上には、左のメニューを細くする「≡」と、Dashboard のロゴ（押すとトップの事業を選ぶ画面）だけが残っています。トップでは、この帯も出ません。

画面そのものと、ブラウザの上のアドレス（URL）は変わっていません。ブックマークもそのまま使えます。

## どこへ移ったか
- **数値管理**：Claudeによる分析（いちばん上）・マーケット情報・金利データ・月次日報・営業別契約率・契約数ランキング・重複反響サマリー・アクセス解析・架電状況・紹介キャンペーン（紹介キャンペーンサマリー）・集客イベント（集客サマリー）・Google口コミ（口コミ集計）
- **顧客管理**：ブラックリスト設定・事後アンケート・アンバサダー反響（公式アンバサダーの反響一覧）・紹介キャンペーン（紹介キャンペーンの反響一覧）・集客イベント（集客イベントの反響一覧）・おうちづくりフェスタ2026
- **イベント管理**：オーナーズハウス募集・集客イベント（フォーム作成）
- **他社動向**：他社広告ライブラリ・他社資料・競合サマリー・Claudeによる競合分析
- **システム管理**：今までのシステム管理の項目・販促媒体設定・アンバサダー管理・集客イベント広告費（イベントの広告費入力）

「他社動向」と「システム管理」は、はじめは閉じています。見出しを押すと開きます。

## 移さなかったもの
- **業務ガイド**のボタン：左のメニューの「業務ガイドを探す」から読めるので、なくしました。別のウインドウで開きたいときは、右上のパネルのボタンを使います
- **アクションボード**：右上の「要確認」から開きます
- **広告費シミュレーター**：メニューから外しました（管理者はアドレスを直接入れると開けます）
- **架電状況**は、ログインしている事業の表だけをメニューに出します

## 開いた画面
- 画面のいちばん上に「数値管理　重複反響サマリー」のように、左のメニューのどこにあるかが出ます。名前の右の☆でブックマークにも登録できます（[[ブックマーク]]）
- 前の画面に戻るときは、ブラウザの「戻る」を押すか、ほかのメニューを押します。閉じるボタンはありません

> 注意：「集客イベント広告費」などで入力の途中にほかの画面へ移ると、まだ登録していない内容は消えます。移る前に「登録」や「修正」を押してください。

## 見られる人
次の項目は見られる人が決まっています。見られない項目はメニューに出ません。見られる人が決まっている項目には、メニューで名前の横に鍵の印が付きます。
- **ローン情報更新**・**セキュリティログ**・**ポータル連携ログ**・**アクセス記録**・**SatBaseサマリー**・**土地情報の取り込み状況**：管理者だけ
- **テーブル定義書**：管理者のうち決まった人だけ
- **アクセス解析**・**予算テーブル**：管理者・ブランド管理者だけ
- **Claudeによる分析**・**共有レポート**：管理者・ブランド管理者・マネージャーだけ
- **架電ステータス**：管理者・インサイドセールスだけ
- **営業別契約率**：一般以外の方（管理者・ブランド管理者・マネージャー・コンサルなど）

> 見られない画面を、アドレスを直接入れて開いたときは「この画面を見る権限がありません」と出ます。

## 項目ごとの記事
- [[重複反響サマリー]]
- [[紹介キャンペーンサマリー]]
- [[営業別契約率]]
- [[契約数ランキング]]
- [[Claudeによる分析]]
- [[アクセス解析]]
- [[アンバサダーの反響一覧]]
- [[オーナーズハウス募集]]
- [[スタッフ編集・追加]]
- [[権限編集]]
- [[店舗編集]]
- [[セキュリティログ]]
- [[ポータル連携ログ]]
- [[土地情報の取り込み状況]]
- [[アクセス記録]]
- [[共有レポート]]
- [[架電ステータスの設定]]
- [[予算テーブル]]
- [[イベントの広告費入力]]
', 105, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);

-- ---------------------------------------------------------------
-- テーブル定義書（3 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.364）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- estate_suumo：土地情報DB SUUMOの物件
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_suumo', '土地情報DB SUUMOの物件', 'common', '土地情報DB の層A（ポータル別の表）。SUUMO の土地の一覧で読める項目を、サイトの表記のまま1物件＝1行で持つ（v2.2.364）。物件番号で重複をまとめる。
書くのは ② features/estateDb/（request estate_import）。社員が Chrome の拡張機能（estate-collector/）を入れて SUUMO の土地の一覧（/tochi/<県>/sc_<市>/ または /jj/bukken/ichiran/JJ010FJ001/）を開いたときに、そのページに表示されている物件だけが届く。
同じ物件を、正規化した値で estate_listing（site = suumo）にも1行書く。種別の区分は物件名とタグ（建築条件付土地 など）から決める。
⚠️ 写真・おすすめコメント・会社の電話番号は取らない。⚠️ 既存の suumo_property（Playwright の自動巡回の表）とは別物。', '改修', '2.2.364', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_suumo' AND column_name NOT IN ('id', 'listing_no', 'url', 'title', 'price_text', 'address', 'access', 'land_area_text', 'land_area_kind', 'tsubo_price_text', 'ratio_text', 'company', 'osusume', 'raw', 'first_seen_at', 'last_seen_at', 'last_seen_staff_id');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_suumo', 'id', '連番', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'listing_no', 'SUUMO の物件番号（詳細ページの URL の nc_ の後ろの数字）', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'url', '詳細ページの URL（? 以降は除く）', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'title', '物件名（「物件名」の欄。無いカードは見出しの文言）', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'price_text', '販売価格の表記（例「750万円」「760万円～1200万円」）', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'address', '所在地（表示のまま。都道府県から書かれている）', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'access', '沿線・駅', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'land_area_text', '土地面積の表記（例「246.95m2（74.70坪）（登記）」）', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'land_area_kind', '土地面積の登記／実測の別（表記にあるときだけ）', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'tsubo_price_text', '坪単価の表記（例「10.1万円／坪」。無いときは「-」）', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'ratio_text', '建ぺい率・容積率の表記（例「60％・200％」「建ペい率：60％、容積率：200％」）', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'company', '掲載会社（無いカードがある）', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'osusume', 'おすすめ枠のカード（1）', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'raw', 'その物件で読めた見出しと値の組すべて（JSON。タグも入る）', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'first_seen_at', '初めて取り込んだ日時（日本時間）', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'last_seen_at', '最後に取り込んだ日時（日本時間）', '改修', '2.2.364', NOW()),
  ('estate_suumo', 'last_seen_staff_id', '最後にこの物件を表示した社員（staff.id）', '改修', '2.2.364', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_homes：土地情報DB HOME'Sの物件
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_homes', '土地情報DB HOME''Sの物件', 'common', '土地情報DB の層A（ポータル別の表）。HOME''S の土地の一覧で読める項目を、サイトの表記のまま1物件＝1行で持つ（v2.2.364）。物件番号で重複をまとめる。
書くのは ② features/estateDb/（request estate_import）。社員が Chrome の拡張機能（estate-collector/）を入れて HOME''S の土地の一覧を開いたときに、そのページに表示されている物件だけが届く。
一覧の形は3つ：分譲の物件（価格・面積・会社名が上の表）、仲介の物件（価格・面積・坪単価・建ぺい率が下の表の1行。会社名は下の欄の（）の中）、PR 枠（価格・所在地・交通・面積だけ）。
⚠️ PR 枠で見た物件が既にあるときは、見た日時だけを更新して項目は上書きしない（項目が空になって「変化」と数えないため）。PR 枠だけで見た物件は is_pr = 1 で入り、通常の一覧で見ると 0 になる。
同じ物件を、正規化した値で estate_listing（site = homes）にも1行書く。', '改修', '2.2.364', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_homes' AND column_name NOT IN ('id', 'listing_no', 'id_kind', 'url', 'title', 'type_text', 'is_bunjo', 'price_text', 'access', 'address', 'land_area_text', 'tsubo_text', 'ratio_text', 'use_district', 'building_condition', 'current_status', 'transaction_type', 'lots_text', 'features', 'company', 'is_pr', 'raw', 'first_seen_at', 'last_seen_at', 'last_seen_staff_id');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_homes', 'id', '連番', '改修', '2.2.364', NOW()),
  ('estate_homes', 'listing_no', 'HOME''S の物件番号（詳細ページの URL の b- の後ろの数字）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'id_kind', '物件番号の種類（BSale 仲介の物件／BKodate 分譲の物件。PR 枠だけで見た物件は空）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'url', '詳細ページの URL', '改修', '2.2.364', NOW()),
  ('estate_homes', 'title', '物件名', '改修', '2.2.364', NOW()),
  ('estate_homes', 'type_text', '種別（土地）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'is_bunjo', '分譲の物件（1）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'price_text', '価格の表記', '改修', '2.2.364', NOW()),
  ('estate_homes', 'access', '交通（複数のときは「 / 」でつなぐ）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'address', '所在地（表示のまま。都道府県から書かれている）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'land_area_text', '土地面積の表記', '改修', '2.2.364', NOW()),
  ('estate_homes', 'tsubo_text', '坪数と坪単価の表記（例「63.58坪（31.2万円）」。仲介の物件）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'ratio_text', '建ぺい率/容積率の表記（例「50% / 80%」。仲介の物件）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'use_district', '用途地域（分譲の物件）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'building_condition', '建築条件（有／無）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'current_status', '現況（更地 など。仲介の物件）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'transaction_type', '取引態様（分譲の物件）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'lots_text', '販売区画/総区画（分譲の物件）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'features', '主な特徴（キーワードを「、」でつないだもの）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'company', '掲載会社', '改修', '2.2.364', NOW()),
  ('estate_homes', 'is_pr', 'PR 枠だけで見た物件（1）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'raw', 'その物件で読めた見出しと値の組すべて（JSON）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'first_seen_at', '初めて取り込んだ日時（日本時間）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'last_seen_at', '最後に取り込んだ日時（日本時間）', '改修', '2.2.364', NOW()),
  ('estate_homes', 'last_seen_staff_id', '最後にこの物件を表示した社員（staff.id）', '改修', '2.2.364', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_import_log：土地情報DB 取り込みの記録
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_import_log', '土地情報DB 取り込みの記録', 'common', '土地情報DB の拡張機能（estate-collector/）から届いた送信の記録。一覧ページ1枚分の送信＝1行（v2.2.363）。
書くのは ② features/estateDb/import.ts（request estate_import）と status.ts（request estate_report_error。読み取りエラーの行）。読むのはシステム管理の「土地情報の取り込み状況」（request estate_import_status。v2.2.364）。
⚠️ 拡張機能は送れなかった送信を貯めて後で送り直すので、created_at はページを開いた時刻より遅いことがある。', '改修', '2.2.364', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_import_log' AND column_name NOT IN ('id', 'staff_id', 'site', 'page_url', 'item_count', 'new_count', 'updated_count', 'ext_version', 'parser_version', 'error', 'created_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_import_log', 'id', '連番', '改修', '2.2.364', NOW()),
  ('estate_import_log', 'staff_id', '送った社員（staff.id。ページを表示した人）', '改修', '2.2.364', NOW()),
  ('estate_import_log', 'site', 'サイト（athome アットホーム／suumo SUUMO／homes HOME''S）', '改修', '2.2.364', NOW()),
  ('estate_import_log', 'page_url', '一覧ページの URL', '改修', '2.2.364', NOW()),
  ('estate_import_log', 'item_count', '取り込んだ件数（形の合わない物件は数えない）。読み取りエラーの行では読めた件数', '改修', '2.2.364', NOW()),
  ('estate_import_log', 'new_count', 'そのうち新着の件数', '改修', '2.2.364', NOW()),
  ('estate_import_log', 'updated_count', 'そのうち更新（値下げ・項目の変化・再掲載）の件数', '改修', '2.2.364', NOW()),
  ('estate_import_log', 'ext_version', '拡張機能の版（manifest.json の version）', '改修', '2.2.364', NOW()),
  ('estate_import_log', 'parser_version', '読み取りの版（例 athome-1。サイトの読み方を変えたら上がる）', '改修', '2.2.364', NOW()),
  ('estate_import_log', 'error', '読み取りエラーの内容（request estate_report_error。拡張機能が「一覧なのに0件」「必須の項目が半分以上取れない」ときに送る。同じページは1日1回。取り込みの行では空）', '改修', '2.2.364', NOW()),
  ('estate_import_log', 'created_at', '受けた日時（日本時間）', '改修', '2.2.364', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
