-- =====================================================================
-- v2.2.365 土地情報DB 段階3（一覧・地図の画面と、住所からの経緯度）＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.365', '2026-12-09', '「土地情報DB」の画面を追加しました。拡張機能で集めた土地を、市区町村・価格・坪数などで絞って一覧と地図で探せます。');

-- ---------------------------------------------------------------
-- 土地情報DB 段階3（v2.2.365）：住所→経緯度の控え（② features/estateDb/geocode.ts が書く。同じ住所を2度問い合わせない）
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS estate_geocode (
    address             VARCHAR(200)  NOT NULL COMMENT '問い合わせた住所（都道府県＋市区町村＋町名）',
    lat                 DECIMAL(10,7) NULL COMMENT '緯度（見つからなければ NULL）',
    lng                 DECIMAL(10,7) NULL COMMENT '経度（見つからなければ NULL）',
    matched_title       VARCHAR(200)  NOT NULL DEFAULT '' COMMENT '国土地理院が返した住所',
    created_at          DATETIME      NOT NULL COMMENT '問い合わせた日時（日本時間）',
    PRIMARY KEY (address)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='土地情報DB：住所→経緯度の控え（国土地理院の住所検索。v2.2.365）';

-- 地図の点を絞り込みと一緒に読むため（経緯度のある物件を状態で）
ALTER TABLE estate_listing ADD INDEX IF NOT EXISTS idx_estate_listing_geo (status, lat);

-- ---------------------------------------------------------------
-- 左のメニュー（menu_item）。backend/scripts/menu/build-menu-sql.ts で作成。元は frontend/src/components/menu/menuDefaults.ts
-- ⚠️ 先に menu_item の表があること（2026-12-03_menu_item_user_state.sql）。⚠️ 原稿に無い項目は消す（原稿が正）
-- ---------------------------------------------------------------
-- order（58項目・見出し 数値管理・顧客管理・予算管理・KPI推移・イベント管理・他社動向・システム管理）
DELETE FROM menu_item WHERE category = 'order' AND menu_key NOT IN ('claudeAnalysis', 'company', 'team_summary', 'marketing', 'rank', 'map', 'market', 'loanRates', 'dailyReports', 'staffContractRate', 'ranking', 'duplicateInquiry', 'accessAnalysis', 'callStatus', 'introductorySummary', 'eventSummary', 'googleReview', 'list', 'database', 'insideSales', 'estateDb', 'blackList', 'afterInterview', 'ambassadorInquiry', 'introductoryInquiry', 'eventInquiry', 'festa', 'shop', 'customer', 'budget', 'shopTrend', 'customerTrend', 'calendar', 'campaign', 'photo', 'ownersHouseAdmin', 'ownersHouse', 'eventForm', 'competitorAds', 'competitorMaterials', 'competitorSummary', 'competitorReports', 'editShop', 'editStaff', 'editAuth', 'uploadLoan', 'securityLog', 'syncLog', 'accessLog', 'sharedReports', 'budgetTable', 'callStatusSettings', 'tableDefinition', 'satbase', 'estateImportStatus', 'mediaSettings', 'ambassador', 'eventBudget');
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
  ('order', 'estateDb', '顧客管理', 20, 210, '土地情報DB', '/estateDb', 'fa-location-dot', '', 0, '', 0, 0, 0, 1),
  ('order', 'blackList', '顧客管理', 20, 220, 'ブラックリスト設定', '/blackList', 'fa-ban', '', 0, '', 0, 0, 0, 1),
  ('order', 'afterInterview', '顧客管理', 20, 230, '事後アンケート', '/afterInterview', 'fa-clipboard-check', '', 0, '', 0, 0, 0, 1),
  ('order', 'ambassadorInquiry', '顧客管理', 20, 240, 'アンバサダー反響', '/ambassadorInquiry', 'fa-medal', '', 0, '', 0, 0, 0, 1),
  ('order', 'introductoryInquiry', '顧客管理', 20, 250, '紹介キャンペーン', '/introductoryInquiry', 'fa-handshake-angle', '', 0, '', 0, 0, 0, 1),
  ('order', 'eventInquiry', '顧客管理', 20, 260, '集客イベント', '/eventInquiry', 'fa-flag-checkered', '', 0, '', 0, 0, 0, 1),
  ('order', 'festa', '顧客管理', 20, 270, 'おうちづくりフェスタ2026', '/festa', 'fa-house-flag', '', 0, '', 0, 0, 0, 1),
  ('order', 'shop', '予算管理', 30, 280, '店舗別広告費', '/shop', 'fa-chart-pie', '', 0, '', 1, 0, 0, 1),
  ('order', 'customer', '予算管理', 30, 290, '販促媒体別広告費', '/customer', 'fa-mobile-screen', '', 0, '', 1, 0, 0, 1),
  ('order', 'budget', '予算管理', 30, 300, '予算詳細', '/budget', 'fa-money-check', 'BrandAdmin,Master', 0, '', 0, 1, 0, 1),
  ('order', 'shopTrend', 'KPI推移', 40, 310, '店舗別反響推移', '/shopTrend', 'fa-shop', '', 0, '', 1, 0, 0, 1),
  ('order', 'customerTrend', 'KPI推移', 40, 320, '販促媒体別反響推移', '/customerTrend', 'fa-chart-bar', '', 0, '', 1, 0, 0, 1),
  ('order', 'calendar', 'イベント管理', 50, 330, 'カレンダー', '/calendar', 'fa-calendar', '', 0, '', 1, 0, 0, 1),
  ('order', 'campaign', 'イベント管理', 50, 340, 'キャンペーン管理', '/campaign', 'fa-calendar-days', 'BrandAdmin,Master', 0, '/campaign,/editcampaign', 0, 1, 0, 1),
  ('order', 'photo', 'イベント管理', 50, 350, 'K-snap登録', '/photo', 'fa-camera', '', 0, '', 0, 0, 0, 1),
  ('order', 'ownersHouseAdmin', 'イベント管理', 50, 360, 'オーナーズハウス', '/ownersHouseAdmin', 'fa-house-chimney', '', 0, '', 1, 0, 0, 1),
  ('order', 'ownersHouse', 'イベント管理', 50, 370, 'オーナーズハウス募集', '/ownersHouse', 'fa-house-user', '', 0, '', 1, 0, 0, 1),
  ('order', 'eventForm', 'イベント管理', 50, 380, '集客イベント', '/eventForm', 'fa-pen-to-square', '', 0, '', 0, 0, 0, 1),
  ('order', 'competitorAds', '他社動向', 60, 390, '他社広告ライブラリ', '/competitorAds', 'fa-rectangle-ad', '', 0, '', 0, 0, 0, 1),
  ('order', 'competitorMaterials', '他社動向', 60, 400, '他社資料', '/competitorMaterials', 'fa-folder-open', '', 0, '', 0, 0, 0, 1),
  ('order', 'competitorSummary', '他社動向', 60, 410, '競合サマリー', '/competitorSummary', 'fa-binoculars', '', 0, '', 0, 0, 0, 1),
  ('order', 'competitorReports', '他社動向', 60, 420, 'Claudeによる競合分析', '/competitorReports', 'claude-spark', '', 0, '', 0, 0, 0, 1),
  ('order', 'editShop', 'システム管理', 70, 430, '店舗編集', '/editShop', 'fa-building-user', '', 0, '', 0, 0, 0, 1),
  ('order', 'editStaff', 'システム管理', 70, 440, 'スタッフ編集・追加', '/editStaff', 'fa-user-pen', '', 0, '', 0, 0, 0, 1),
  ('order', 'editAuth', 'システム管理', 70, 450, '権限編集', '/editAuth', 'fa-user-shield', '', 0, '', 0, 0, 0, 1),
  ('order', 'uploadLoan', 'システム管理', 70, 460, 'ローン情報更新', '/uploadLoan', 'fa-building-columns', '', 0, '', 0, 1, 0, 1),
  ('order', 'securityLog', 'システム管理', 70, 470, 'セキュリティログ', '/securityLog', 'fa-shield-halved', '', 0, '', 0, 1, 0, 1),
  ('order', 'syncLog', 'システム管理', 70, 480, 'ポータル連携ログ', '/syncLog', 'fa-rotate', '', 0, '', 0, 1, 0, 1),
  ('order', 'accessLog', 'システム管理', 70, 490, 'アクセス記録', '/accessLog', 'fa-clock-rotate-left', '', 0, '', 0, 1, 0, 1),
  ('order', 'sharedReports', 'システム管理', 70, 500, '共有レポート', '/sharedReports', 'fa-share-nodes', '', 0, '', 0, 1, 0, 1),
  ('order', 'budgetTable', 'システム管理', 70, 510, '予算テーブル', '/budgetTable', 'fa-table', '', 0, '', 0, 1, 0, 1),
  ('order', 'callStatusSettings', 'システム管理', 70, 520, '架電ステータス', '/callStatusSettings', 'fa-list-check', '', 0, '', 0, 1, 0, 1),
  ('order', 'tableDefinition', 'システム管理', 70, 530, 'テーブル定義書', '/tableDefinition', 'fa-database', '', 0, '', 0, 1, 0, 1),
  ('order', 'satbase', 'システム管理', 70, 540, 'SatBaseサマリー', '/satbase', 'fa-city', '', 0, '', 0, 1, 0, 1),
  ('order', 'estateImportStatus', 'システム管理', 70, 550, '土地情報の取り込み状況', '/estateImportStatus', 'fa-map-location-dot', '', 0, '', 0, 1, 0, 1),
  ('order', 'mediaSettings', 'システム管理', 70, 560, '販促媒体設定', '/mediaSettings', 'fa-bullhorn', '', 0, '', 0, 0, 0, 1),
  ('order', 'ambassador', 'システム管理', 70, 570, 'アンバサダー管理', '/ambassador', 'fa-id-badge', '', 0, '', 1, 0, 0, 1),
  ('order', 'eventBudget', 'システム管理', 70, 580, '集客イベント広告費', '/eventBudget', 'fa-yen-sign', '', 0, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);
-- spec（62項目・見出し 数値管理・顧客管理・予算管理・KPI推移・イベント管理・土地仕入・他社動向・システム管理）
DELETE FROM menu_item WHERE category = 'spec' AND menu_key NOT IN ('claudeAnalysis', 'company', 'team_summary', 'marketing', 'rank', 'map', 'market', 'loanRates', 'dailyReports', 'staffContractRate', 'ranking', 'duplicateInquiry', 'accessAnalysis', 'callStatus', 'introductorySummary', 'eventSummary', 'googleReview', 'list', 'database', 'property', 'estateDb', 'blackList', 'afterInterview', 'ambassadorInquiry', 'introductoryInquiry', 'eventInquiry', 'festa', 'shop', 'customer', 'budget', 'shopTrend', 'customerTrend', 'ownersHouse', 'eventForm', 'landDashboard', 'landDaily', 'landDeals', 'landVendors', 'landAnalysis', 'landMember', 'landTargets', 'landSettings', 'competitorAds', 'competitorMaterials', 'competitorSummary', 'competitorReports', 'editShop', 'editStaff', 'editAuth', 'uploadLoan', 'securityLog', 'syncLog', 'accessLog', 'sharedReports', 'budgetTable', 'callStatusSettings', 'tableDefinition', 'satbase', 'estateImportStatus', 'mediaSettings', 'ambassador', 'eventBudget');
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
  ('spec', 'estateDb', '顧客管理', 20, 210, '土地情報DB', '/estateDb', 'fa-location-dot', '', 0, '', 0, 0, 0, 1),
  ('spec', 'blackList', '顧客管理', 20, 220, 'ブラックリスト設定', '/blackList', 'fa-ban', '', 0, '', 0, 0, 0, 1),
  ('spec', 'afterInterview', '顧客管理', 20, 230, '事後アンケート', '/afterInterview', 'fa-clipboard-check', '', 0, '', 0, 0, 0, 1),
  ('spec', 'ambassadorInquiry', '顧客管理', 20, 240, 'アンバサダー反響', '/ambassadorInquiry', 'fa-medal', '', 0, '', 0, 0, 0, 1),
  ('spec', 'introductoryInquiry', '顧客管理', 20, 250, '紹介キャンペーン', '/introductoryInquiry', 'fa-handshake-angle', '', 0, '', 0, 0, 0, 1),
  ('spec', 'eventInquiry', '顧客管理', 20, 260, '集客イベント', '/eventInquiry', 'fa-flag-checkered', '', 0, '', 0, 0, 0, 1),
  ('spec', 'festa', '顧客管理', 20, 270, 'おうちづくりフェスタ2026', '/festa', 'fa-house-flag', '', 0, '', 0, 0, 0, 1),
  ('spec', 'shop', '予算管理', 30, 280, '店舗別広告費', '/shop', 'fa-chart-pie', '', 0, '', 1, 0, 0, 1),
  ('spec', 'customer', '予算管理', 30, 290, '販促媒体別広告費', '/customer', 'fa-mobile-screen', '', 0, '', 1, 0, 0, 1),
  ('spec', 'budget', '予算管理', 30, 300, '予算詳細', '/budget', 'fa-money-check', 'BrandAdmin,Master', 0, '', 0, 1, 0, 1),
  ('spec', 'shopTrend', 'KPI推移', 40, 310, '店舗別反響推移', '/shopTrend', 'fa-shop', '', 0, '', 1, 0, 0, 1),
  ('spec', 'customerTrend', 'KPI推移', 40, 320, '販促媒体別反響推移', '/customerTrend', 'fa-chart-bar', '', 0, '', 1, 0, 0, 1),
  ('spec', 'ownersHouse', 'イベント管理', 50, 330, 'オーナーズハウス募集', '/ownersHouse', 'fa-house-user', '', 0, '', 1, 0, 0, 1),
  ('spec', 'eventForm', 'イベント管理', 50, 340, '集客イベント', '/eventForm', 'fa-pen-to-square', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landDashboard', '土地仕入', 60, 350, '仕入ダッシュボード', '/landDashboard', 'fa-chart-line', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landDaily', '土地仕入', 60, 360, '日次・アプローチ', '/landDaily', 'fa-shoe-prints', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landDeals', '土地仕入', 60, 370, '仕入案件一覧', '/landDeals', 'fa-map-location-dot', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landVendors', '土地仕入', 60, 380, '業者マスタ', '/landVendors', 'fa-building', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landAnalysis', '土地仕入', 60, 390, '仕入分析', '/landAnalysis', 'fa-magnifying-glass-chart', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landMember', '土地仕入', 60, 400, '個人別実績', '/landMember', 'fa-user', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landTargets', '土地仕入', 60, 410, '目標・月次入力', '/landTargets', 'fa-bullseye', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landSettings', '土地仕入', 60, 420, '仕入設定', '/landSettings', 'fa-gear', '', 0, '', 0, 0, 0, 1),
  ('spec', 'competitorAds', '他社動向', 70, 430, '他社広告ライブラリ', '/competitorAds', 'fa-rectangle-ad', '', 0, '', 0, 0, 0, 1),
  ('spec', 'competitorMaterials', '他社動向', 70, 440, '他社資料', '/competitorMaterials', 'fa-folder-open', '', 0, '', 0, 0, 0, 1),
  ('spec', 'competitorSummary', '他社動向', 70, 450, '競合サマリー', '/competitorSummary', 'fa-binoculars', '', 0, '', 0, 0, 0, 1),
  ('spec', 'competitorReports', '他社動向', 70, 460, 'Claudeによる競合分析', '/competitorReports', 'claude-spark', '', 0, '', 0, 0, 0, 1),
  ('spec', 'editShop', 'システム管理', 80, 470, '店舗編集', '/editShop', 'fa-building-user', '', 0, '', 0, 0, 0, 1),
  ('spec', 'editStaff', 'システム管理', 80, 480, 'スタッフ編集・追加', '/editStaff', 'fa-user-pen', '', 0, '', 0, 0, 0, 1),
  ('spec', 'editAuth', 'システム管理', 80, 490, '権限編集', '/editAuth', 'fa-user-shield', '', 0, '', 0, 0, 0, 1),
  ('spec', 'uploadLoan', 'システム管理', 80, 500, 'ローン情報更新', '/uploadLoan', 'fa-building-columns', '', 0, '', 0, 1, 0, 1),
  ('spec', 'securityLog', 'システム管理', 80, 510, 'セキュリティログ', '/securityLog', 'fa-shield-halved', '', 0, '', 0, 1, 0, 1),
  ('spec', 'syncLog', 'システム管理', 80, 520, 'ポータル連携ログ', '/syncLog', 'fa-rotate', '', 0, '', 0, 1, 0, 1),
  ('spec', 'accessLog', 'システム管理', 80, 530, 'アクセス記録', '/accessLog', 'fa-clock-rotate-left', '', 0, '', 0, 1, 0, 1),
  ('spec', 'sharedReports', 'システム管理', 80, 540, '共有レポート', '/sharedReports', 'fa-share-nodes', '', 0, '', 0, 1, 0, 1),
  ('spec', 'budgetTable', 'システム管理', 80, 550, '予算テーブル', '/budgetTable', 'fa-table', '', 0, '', 0, 1, 0, 1),
  ('spec', 'callStatusSettings', 'システム管理', 80, 560, '架電ステータス', '/callStatusSettings', 'fa-list-check', '', 0, '', 0, 1, 0, 1),
  ('spec', 'tableDefinition', 'システム管理', 80, 570, 'テーブル定義書', '/tableDefinition', 'fa-database', '', 0, '', 0, 1, 0, 1),
  ('spec', 'satbase', 'システム管理', 80, 580, 'SatBaseサマリー', '/satbase', 'fa-city', '', 0, '', 0, 1, 0, 1),
  ('spec', 'estateImportStatus', 'システム管理', 80, 590, '土地情報の取り込み状況', '/estateImportStatus', 'fa-map-location-dot', '', 0, '', 0, 1, 0, 1),
  ('spec', 'mediaSettings', 'システム管理', 80, 600, '販促媒体設定', '/mediaSettings', 'fa-bullhorn', '', 0, '', 0, 0, 0, 1),
  ('spec', 'ambassador', 'システム管理', 80, 610, 'アンバサダー管理', '/ambassador', 'fa-id-badge', '', 0, '', 1, 0, 0, 1),
  ('spec', 'eventBudget', 'システム管理', 80, 620, '集客イベント広告費', '/eventBudget', 'fa-yen-sign', '', 0, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);
-- used（49項目・見出し 数値管理・顧客管理・予算管理・KPI推移・イベント管理・他社動向・システム管理）
DELETE FROM menu_item WHERE category = 'used' AND menu_key NOT IN ('claudeAnalysis', 'company', 'rank', 'map', 'market', 'loanRates', 'dailyReports', 'staffContractRate', 'ranking', 'duplicateInquiry', 'accessAnalysis', 'callStatus', 'introductorySummary', 'eventSummary', 'googleReview', 'callq_used', 'list_renove', 'database', 'estateDb', 'blackList', 'afterInterview', 'ambassadorInquiry', 'introductoryInquiry', 'eventInquiry', 'festa', 'budget', 'shopTrend', 'ownersHouse', 'eventForm', 'competitorAds', 'competitorMaterials', 'competitorSummary', 'competitorReports', 'editShop', 'editStaff', 'editAuth', 'uploadLoan', 'securityLog', 'syncLog', 'accessLog', 'sharedReports', 'budgetTable', 'callStatusSettings', 'tableDefinition', 'satbase', 'estateImportStatus', 'mediaSettings', 'ambassador', 'eventBudget');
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
  ('used', 'estateDb', '顧客管理', 20, 190, '土地情報DB', '/estateDb', 'fa-location-dot', '', 0, '', 0, 0, 0, 1),
  ('used', 'blackList', '顧客管理', 20, 200, 'ブラックリスト設定', '/blackList', 'fa-ban', '', 0, '', 0, 0, 0, 1),
  ('used', 'afterInterview', '顧客管理', 20, 210, '事後アンケート', '/afterInterview', 'fa-clipboard-check', '', 0, '', 0, 0, 0, 1),
  ('used', 'ambassadorInquiry', '顧客管理', 20, 220, 'アンバサダー反響', '/ambassadorInquiry', 'fa-medal', '', 0, '', 0, 0, 0, 1),
  ('used', 'introductoryInquiry', '顧客管理', 20, 230, '紹介キャンペーン', '/introductoryInquiry', 'fa-handshake-angle', '', 0, '', 0, 0, 0, 1),
  ('used', 'eventInquiry', '顧客管理', 20, 240, '集客イベント', '/eventInquiry', 'fa-flag-checkered', '', 0, '', 0, 0, 0, 1),
  ('used', 'festa', '顧客管理', 20, 250, 'おうちづくりフェスタ2026', '/festa', 'fa-house-flag', '', 0, '', 0, 0, 0, 1),
  ('used', 'budget', '予算管理', 30, 260, '予算詳細', '/budget', 'fa-money-check', 'BrandAdmin,Master', 0, '', 0, 1, 0, 1),
  ('used', 'shopTrend', 'KPI推移', 40, 270, '店舗別反響推移', '/shopTrend', 'fa-shop', '', 0, '', 1, 0, 0, 1),
  ('used', 'ownersHouse', 'イベント管理', 50, 280, 'オーナーズハウス募集', '/ownersHouse', 'fa-house-user', '', 0, '', 1, 0, 0, 1),
  ('used', 'eventForm', 'イベント管理', 50, 290, '集客イベント', '/eventForm', 'fa-pen-to-square', '', 0, '', 0, 0, 0, 1),
  ('used', 'competitorAds', '他社動向', 60, 300, '他社広告ライブラリ', '/competitorAds', 'fa-rectangle-ad', '', 0, '', 0, 0, 0, 1),
  ('used', 'competitorMaterials', '他社動向', 60, 310, '他社資料', '/competitorMaterials', 'fa-folder-open', '', 0, '', 0, 0, 0, 1),
  ('used', 'competitorSummary', '他社動向', 60, 320, '競合サマリー', '/competitorSummary', 'fa-binoculars', '', 0, '', 0, 0, 0, 1),
  ('used', 'competitorReports', '他社動向', 60, 330, 'Claudeによる競合分析', '/competitorReports', 'claude-spark', '', 0, '', 0, 0, 0, 1),
  ('used', 'editShop', 'システム管理', 70, 340, '店舗編集', '/editShop', 'fa-building-user', '', 0, '', 0, 0, 0, 1),
  ('used', 'editStaff', 'システム管理', 70, 350, 'スタッフ編集・追加', '/editStaff', 'fa-user-pen', '', 0, '', 0, 0, 0, 1),
  ('used', 'editAuth', 'システム管理', 70, 360, '権限編集', '/editAuth', 'fa-user-shield', '', 0, '', 0, 0, 0, 1),
  ('used', 'uploadLoan', 'システム管理', 70, 370, 'ローン情報更新', '/uploadLoan', 'fa-building-columns', '', 0, '', 0, 1, 0, 1),
  ('used', 'securityLog', 'システム管理', 70, 380, 'セキュリティログ', '/securityLog', 'fa-shield-halved', '', 0, '', 0, 1, 0, 1),
  ('used', 'syncLog', 'システム管理', 70, 390, 'ポータル連携ログ', '/syncLog', 'fa-rotate', '', 0, '', 0, 1, 0, 1),
  ('used', 'accessLog', 'システム管理', 70, 400, 'アクセス記録', '/accessLog', 'fa-clock-rotate-left', '', 0, '', 0, 1, 0, 1),
  ('used', 'sharedReports', 'システム管理', 70, 410, '共有レポート', '/sharedReports', 'fa-share-nodes', '', 0, '', 0, 1, 0, 1),
  ('used', 'budgetTable', 'システム管理', 70, 420, '予算テーブル', '/budgetTable', 'fa-table', '', 0, '', 0, 1, 0, 1),
  ('used', 'callStatusSettings', 'システム管理', 70, 430, '架電ステータス', '/callStatusSettings', 'fa-list-check', '', 0, '', 0, 1, 0, 1),
  ('used', 'tableDefinition', 'システム管理', 70, 440, 'テーブル定義書', '/tableDefinition', 'fa-database', '', 0, '', 0, 1, 0, 1),
  ('used', 'satbase', 'システム管理', 70, 450, 'SatBaseサマリー', '/satbase', 'fa-city', '', 0, '', 0, 1, 0, 1),
  ('used', 'estateImportStatus', 'システム管理', 70, 460, '土地情報の取り込み状況', '/estateImportStatus', 'fa-map-location-dot', '', 0, '', 0, 1, 0, 1),
  ('used', 'mediaSettings', 'システム管理', 70, 470, '販促媒体設定', '/mediaSettings', 'fa-bullhorn', '', 0, '', 0, 0, 0, 1),
  ('used', 'ambassador', 'システム管理', 70, 480, 'アンバサダー管理', '/ambassador', 'fa-id-badge', '', 0, '', 1, 0, 0, 1),
  ('used', 'eventBudget', 'システム管理', 70, 490, '集客イベント広告費', '/eventBudget', 'fa-yen-sign', '', 0, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);
-- realty（42項目・見出し 日々の行動・集計・分析・入力・台帳・点検・管理・Dashboard・土地情報・他社動向・システム管理）
DELETE FROM menu_item WHERE category = 'realty' AND menu_key NOT IN ('callq', 'navi', 'dash', 'sales', 'bmonthly', 'lost', 'leads', 'buyleads', 'deals', 'resale', 'ledger', 'srep', 'renew', 'weekly', 'quality', 'comp', 'manual', 'settings', 'company', 'report', 'property', 'estateDb', 'competitorAds', 'competitorMaterials', 'competitorSummary', 'competitorReports', 'editShop', 'editStaff', 'editAuth', 'uploadLoan', 'securityLog', 'syncLog', 'accessLog', 'sharedReports', 'budgetTable', 'callStatusSettings', 'tableDefinition', 'satbase', 'estateImportStatus', 'mediaSettings', 'ambassador', 'eventBudget');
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
  ('realty', 'estateDb', '土地情報', 60, 220, '土地情報DB', '/estateDb', 'fa-location-dot', '', 0, '', 0, 0, 0, 1),
  ('realty', 'competitorAds', '他社動向', 70, 230, '他社広告ライブラリ', '/competitorAds', 'fa-rectangle-ad', '', 0, '', 0, 0, 0, 1),
  ('realty', 'competitorMaterials', '他社動向', 70, 240, '他社資料', '/competitorMaterials', 'fa-folder-open', '', 0, '', 0, 0, 0, 1),
  ('realty', 'competitorSummary', '他社動向', 70, 250, '競合サマリー', '/competitorSummary', 'fa-binoculars', '', 0, '', 0, 0, 0, 1),
  ('realty', 'competitorReports', '他社動向', 70, 260, 'Claudeによる競合分析', '/competitorReports', 'claude-spark', '', 0, '', 0, 0, 0, 1),
  ('realty', 'editShop', 'システム管理', 80, 270, '店舗編集', '/editShop', 'fa-building-user', '', 0, '', 0, 0, 0, 1),
  ('realty', 'editStaff', 'システム管理', 80, 280, 'スタッフ編集・追加', '/editStaff', 'fa-user-pen', '', 0, '', 0, 0, 0, 1),
  ('realty', 'editAuth', 'システム管理', 80, 290, '権限編集', '/editAuth', 'fa-user-shield', '', 0, '', 0, 0, 0, 1),
  ('realty', 'uploadLoan', 'システム管理', 80, 300, 'ローン情報更新', '/uploadLoan', 'fa-building-columns', '', 0, '', 0, 1, 0, 1),
  ('realty', 'securityLog', 'システム管理', 80, 310, 'セキュリティログ', '/securityLog', 'fa-shield-halved', '', 0, '', 0, 1, 0, 1),
  ('realty', 'syncLog', 'システム管理', 80, 320, 'ポータル連携ログ', '/syncLog', 'fa-rotate', '', 0, '', 0, 1, 0, 1),
  ('realty', 'accessLog', 'システム管理', 80, 330, 'アクセス記録', '/accessLog', 'fa-clock-rotate-left', '', 0, '', 0, 1, 0, 1),
  ('realty', 'sharedReports', 'システム管理', 80, 340, '共有レポート', '/sharedReports', 'fa-share-nodes', '', 0, '', 0, 1, 0, 1),
  ('realty', 'budgetTable', 'システム管理', 80, 350, '予算テーブル', '/budgetTable', 'fa-table', '', 0, '', 0, 1, 0, 1),
  ('realty', 'callStatusSettings', 'システム管理', 80, 360, '架電ステータス', '/callStatusSettings', 'fa-list-check', '', 0, '', 0, 1, 0, 1),
  ('realty', 'tableDefinition', 'システム管理', 80, 370, 'テーブル定義書', '/tableDefinition', 'fa-database', '', 0, '', 0, 1, 0, 1),
  ('realty', 'satbase', 'システム管理', 80, 380, 'SatBaseサマリー', '/satbase', 'fa-city', '', 0, '', 0, 1, 0, 1),
  ('realty', 'estateImportStatus', 'システム管理', 80, 390, '土地情報の取り込み状況', '/estateImportStatus', 'fa-map-location-dot', '', 0, '', 0, 1, 0, 1),
  ('realty', 'mediaSettings', 'システム管理', 80, 400, '販促媒体設定', '/mediaSettings', 'fa-bullhorn', '', 0, '', 0, 0, 0, 1),
  ('realty', 'ambassador', 'システム管理', 80, 410, 'アンバサダー管理', '/ambassador', 'fa-id-badge', '', 0, '', 1, 0, 0, 1),
  ('realty', 'eventBudget', 'システム管理', 80, 420, '集客イベント広告費', '/eventBudget', 'fa-yen-sign', '', 0, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);

-- ---------------------------------------------------------------
-- 業務ガイドの記事（3本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- common/screen-277.md：土地情報DB
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '土地情報DB';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('土地情報DB', 'common', '画面の使い方', '拡張機能で集めたポータルの土地を、市区町村・価格・坪数などで絞って一覧と地図で探す画面（全事業。2026年12月から）。', '左のメニュー「顧客管理」の「土地情報DB」（不動産企画係は「土地情報」の見出し）。社員が[[土地情報DBの拡張機能]]でアットホーム・SUUMO・HOME''S の土地の一覧を見たときに集まった物件を、条件で絞って一覧と地図で探す画面です。架電やご来社のお客様に、条件に合う土地をすぐ提案するときに使います。

[[画面:土地情報DB]]

> 社員が見た一覧ページの物件だけが入ります。見ていないエリア・ページの物件は入りません。毎日ポータルの一覧を新着順で見ると、新しい物件がたまっていきます。

## 上のカード
- **掲載中**：いま掲載中として持っている物件の数
- **今日の新着**：今日初めて取り込んだ物件の数
- **この7日の値下げ**：この7日のうちに価格が下がった物件の数
- **要確認**：しばらく一覧に出てこない物件など、確かめが要る物件の数
- カードを押すと、その条件で一覧を絞ります

## 絞り込み
- **サイト**：アットホーム・SUUMO・HOME''S
- **市区町村**：かっこの中は掲載中の件数です
- **区分**：土地・建築条件付・分譲地・その他
- **価格（万円）**・**坪数（坪）**：下限と上限を入れて「表示」を押します（Enter でも絞れます）
- **期間**：今日の新着・7日以内の新着・30日以内の新着・7日以内の値下げ・30日以内の値下げ
- **状態**：はじめは「掲載中」。要確認・終了・すべても選べます
- **言葉**：物件名・所在地・掲載会社・交通に含まれる言葉（例 駅の名前・町の名前）
- 「条件を消す」で、はじめの状態に戻ります

> 注意：分譲地のように価格や面積に幅のある物件は、いちばん小さい値（下限）で比べます。価格や面積が分からない物件は、価格・坪数の条件を付けると出ません。

## 一覧
- 物件名を押すと、そのポータルの詳しいページが別のタブで開きます
- 「価格」「坪数」「坪単価」「初めて見た日」「最後に見た日」の見出しを押すと並べ替えます。もう一度押すと逆の順になります（はじめは最後に見た日の新しい順）
- 物件名の上の印：**新着**（直近7日に初めて取り込んだ）・**値下げ**・**値上げ**（直近7日）・**要確認**／**終了**（掲載中でない物件）と、区分
- 30件ずつ出します。表の下までスクロールすると続きが出ます
- 「履歴」を押すと、その物件の履歴（新着・値下げ・値上げ・再掲載・項目の変化と、そのときに一覧を開いていた社員）が小さな画面で出ます

## 地図
- 「地図」を押すと、絞り込んだ物件を地図に出します。近い物件はまとまって数字の丸になり、近づけると分かれます
- ピンを押すと、物件名・価格・坪数・所在地と、ポータルで開く・履歴のボタンが出ます
- **白抜きのピン**は、所在地（町名まで）から位置を推定したものです。ポータルの一覧には番地まで出ないことが多いので、ピンは**町の中心**に立ちます。実際の場所はポータルの詳しいページで確かめてください
- 町名まで分からない物件や、新しく入ったばかりの物件（位置を調べるのに少し時間がかかります）は地図に出ません。出ない件数は地図の上に出ます

## 画面のアドレス（URL）
絞り込み・並べ替えは画面のアドレスにも入ります。ブラウザで再読み込みしても同じ条件で開き、アドレスを送れば同じ一覧をほかの人にも見せられます。

> 要確認：集めた情報は社内の提案用です。ポータルの掲載内容を外に出したり、ほかのサイトに載せたりしないでください（社内のルールに従ってください）。

## 関係する記事
- [[土地情報DBの拡張機能]]
- [[土地情報の取り込み状況]]
', 277, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-275.md：土地情報DBの拡張機能
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '土地情報DBの拡張機能';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('土地情報DBの拡張機能', 'common', '画面の使い方', 'アットホーム・SUUMO・HOME''S の土地の一覧を見るだけで、その物件を社内の土地情報DBに取り込む Chrome の拡張機能の入れ方と使い方（2026年12月から）。', '社員がふだんどおりポータルサイトの土地の一覧を見るだけで、表示されている物件を社内の土地情報DBに取り込む、Chrome の拡張機能「土地情報DB 取り込み」の説明です。集めた土地は、架電やご来社のお客様にすぐ提案できるように、Dashboard の[[土地情報DB]]の画面で、市区町村・価格・坪数などで絞って一覧と地図で探せます（2026年12月から）。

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
- [[土地情報DB]]
- [[土地情報の取り込み状況]]
', 275, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-104.md：左のメニュー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '左のメニュー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('左のメニュー', 'common', '画面の使い方', '左のメニューは見出しごとにまとまり、開閉・幅・アイコンだけの表示を人ごとに覚えます（2026年12月から）。', '画面の左にある紺色のメニューです。各画面へ移るときに使います。2026年12月から、項目を「数値管理」「顧客管理」などの見出しごとにまとめ、見出しの開閉・メニューの幅・アイコンだけの細い表示を選べるようになりました。選んだ状態はログインしている人ごとに覚えるので、別のパソコンで開いても同じ形で出ます。

## 見出し（注文営業）
- **ブックマーク**：自分で☆を付けた画面と、その下の「よく使う画面」（最近よく開いている画面。いちばん上。くわしくは[[ブックマーク]]）
- **数値管理**：Claudeによる分析・全社報告用フォーマット・チームサマリー・マーケティング用（Master のみ）・店舗・担当別反響・反響MAP・マーケット情報・金利データ・月次日報・営業別契約率・契約数ランキング・重複反響サマリー・アクセス解析・架電状況・紹介キャンペーン・集客イベント・Google口コミ
- **顧客管理**：反響一覧・顧客DB・ISカレンダー・土地情報DB・ブラックリスト設定・事後アンケート・アンバサダー反響・紹介キャンペーン・集客イベント・おうちづくりフェスタ2026
- **予算管理**：店舗別広告費・販促媒体別広告費・予算詳細
- **KPI推移**：店舗別反響推移・販促媒体別反響推移
- **イベント管理**：カレンダー・キャンペーン管理・K-snap登録・オーナーズハウス・オーナーズハウス募集・集客イベント
- **他社動向**：他社広告ライブラリ・他社資料・競合サマリー・Claudeによる競合分析
- **システム管理**：店舗編集・スタッフ編集・追加・権限編集 など

建売営業・中古リノベも同じ見出しでまとめています（建売営業は「土地仕入」の見出しもあります）。不動産企画係は、今までの見出しの下に「土地情報」（[[土地情報DB]]）「他社動向」「システム管理」があります。権限で見られない項目はメニューに出ません。

2026年12月から、画面のいちばん上にあったメニューもここへ移しました。どこへ移ったかは[[ヘッダーのメニュー]]にまとめてあります。

「紹介キャンペーン」「集客イベント」は、数値管理（サマリー）・顧客管理（反響一覧）などに同じ名前で出ます。開いた画面のいちばん上に「顧客管理　紹介キャンペーン」のように、見出しとメニューの名前が出るので、どの画面かはそこで分かります。

## 見出しを開く・閉じる
- 見出しの名前を押すと、その見出しの項目を隠したり出したりできます
- はじめは「他社動向」「システム管理」だけ閉じていて、ほかは開いています。あまり使わない見出しは閉じておくとメニューが短くなります
- 開け閉めした見出しは、次に開いたときもそのままです

## 幅を変える
- メニューの右の端にマウスを乗せると、青い線が出ます。そのまま左右にドラッグすると幅が変わります（いちばん細くて160px、いちばん広くて360px）
- 青い線をダブルクリックすると、元の幅に戻ります
- 名前は折り返さずに1行で出します。入りきらない名前は「…」で切れるので、幅を広げてください

## アイコンだけの細い表示
- 画面のいちばん上、左の端の「≡」を押すと、メニューがアイコンだけの細い表示になり、右側の画面が広く使えます
- アイコンにマウスを乗せると、項目の名前が出ます
- 未同期・来場未入力・失注未入力の件数は、アイコンの右上の赤い点で知らせます。件数は元の表示に戻すと見られます
- もう一度「≡」を押すと元に戻ります

## 縦に入りきらないとき
メニューが画面の高さに入りきらないときは、メニューの中だけを上下にスクロールできます。右側の画面は動きません。

## スマートフォン
スマートフォンでは、今までどおり左上の「≡」でメニューを開きます。見出しの開閉は使えますが、アイコンだけの表示と幅の変更はパソコンだけです。

> 注意：開閉や幅は、少し待ってから保存します。変えてすぐにブラウザを閉じると、前の状態に戻っていることがあります。

関連：[[ブックマーク]]・[[ヘッダーのメニュー]]・[[業務ガイドの使い方]]
', 104, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);

-- ---------------------------------------------------------------
-- テーブル定義書（2 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.365）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- estate_listing：土地情報DB 物件（3サイト共通）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_listing', '土地情報DB 物件（3サイト共通）', 'common', '土地情報DB の層B（共通の表）。アットホーム・SUUMO・HOME''S の土地の物件を、検索・地図・突き合わせに使う項目だけ正規化して1サイトの1物件＝1行で持つ（v2.2.363。段階1はアットホームだけ）。site と site_listing_id で重複をまとめる。
書くのは ② features/estateDb/import.ts（request estate_import）。サイトの表（estate_athome など）と同じトランザクションで書き、変化は estate_listing_history に残す。数値への直し方は features/estateDb/normalize.ts。
⚠️ 社員が開いた一覧ページの物件しか集まらない。見えなくなった物件を「終了」とは決めない（要確認への切り替えは段階4）。
画面は「土地情報DB」（components/estateDb/EstateDb.tsx。v2.2.365）。② features/estateDb/list.ts の estate_list・estate_map_points・estate_price_history で読む。', '改修', '2.2.365', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_listing' AND column_name NOT IN ('id', 'site', 'site_listing_id', 'url', 'title', 'property_type_raw', 'property_type', 'price_text', 'price_min', 'price_max', 'land_area_text', 'land_m2_min', 'land_m2_max', 'tsubo_price', 'coverage_ratio', 'floor_area_ratio', 'address_raw', 'pref', 'city', 'town', 'access', 'use_district', 'building_condition', 'transaction_type', 'rights', 'current_status', 'company', 'lat', 'lng', 'geo_source', 'property_group_id', 'status', 'first_seen_at', 'last_seen_at', 'last_seen_staff_id', 'updated_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_listing', 'id', '連番（estate_listing_history.listing_id が指す）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'site', 'サイト（athome アットホーム／suumo SUUMO／homes HOME''S）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'site_listing_id', 'サイトの物件番号', '改修', '2.2.365', NOW()),
  ('estate_listing', 'url', '詳細ページの URL（? 以降は除く）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'title', '物件名', '改修', '2.2.365', NOW()),
  ('estate_listing', 'property_type_raw', '種別（サイトの表記のまま）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'property_type', '共通の区分（land 土地／conditional 建築条件付き土地／subdivision 分譲／other その他）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'price_text', '価格の表記', '改修', '2.2.365', NOW()),
  ('estate_listing', 'price_min', '価格の下限（万円。価格未定は空）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'price_max', '価格の上限（万円。幅が無ければ下限と同じ）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'land_area_text', '土地面積の表記', '改修', '2.2.365', NOW()),
  ('estate_listing', 'land_m2_min', '土地面積の下限（m²。坪だけの表記は m² に直す）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'land_m2_max', '土地面積の上限（m²）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'tsubo_price', '坪単価（万円。表記のある物件だけ）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'coverage_ratio', '建ぺい率（%）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'floor_area_ratio', '容積率（%）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'address_raw', '所在地（表示のまま）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'pref', '都道府県（所在地に無いときは一覧ページの URL から）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'city', '市区町村（政令市は区まで、郡は町村まで）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'town', '町名（丁目・番地・かっこ書きは除く）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'access', '交通', '改修', '2.2.365', NOW()),
  ('estate_listing', 'use_district', '用途地域（表記のある物件だけ）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'building_condition', '建築条件（表記のある物件だけ）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'transaction_type', '取引態様（表記のある物件だけ）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'rights', '権利（表記のある物件だけ）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'current_status', '現況（表記のある物件だけ）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'company', '掲載会社', '改修', '2.2.365', NOW()),
  ('estate_listing', 'lat', '緯度（v2.2.365〜。② features/estateDb/geocode.ts が「都道府県＋市区町村＋町名」から国土地理院の住所検索で付ける。町名が空の物件には付けない）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'lng', '経度（lat と同じ）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'geo_source', '経緯度の出どころ（none まだ無い／address 住所から推定＝町の中心／site サイトの値）。取り込みで住所（都道府県・市区町村・町名）が変わると、address の経緯度は消して none に戻す（付け直す）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'property_group_id', '名寄せの単位（同じ土地が複数のサイトに出ているのをまとめる。段階4）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'status', '状態（active 掲載中／check 要確認／ended 終了）。取り込まれると active に戻る', '改修', '2.2.365', NOW()),
  ('estate_listing', 'first_seen_at', '初めて取り込んだ日時（日本時間）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'last_seen_at', '最後に取り込んだ日時（日本時間。変化が無くても更新する）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'last_seen_staff_id', '最後にこの物件を表示した社員（staff.id）', '改修', '2.2.365', NOW()),
  ('estate_listing', 'updated_at', '項目が最後に変わった日時（日本時間。新着・価格・項目の変化・再掲載のとき）', '改修', '2.2.365', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_geocode：土地情報DB 住所→経緯度の控え
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_geocode', '土地情報DB 住所→経緯度の控え', 'common', '土地情報DB の物件に経緯度を付けるための、住所ごとの控え（v2.2.365）。同じ住所を国土地理院に2度問い合わせないために持つ。見つからなかった住所も lat・lng を空で残す（もう問い合わせない）。
書くのは ② features/estateDb/geocode.ts（5分ごと・1回に30件まで・1秒に1件まで。ESTATE_GEOCODE=off で止まる）。控えの経緯度は estate_listing.lat・lng に写す（geo_source = address）。
⚠️ 問い合わせ先は国土地理院の住所検索だけ（ポータルのサイトには問い合わせない）。⚠️ 答えの住所が「都道府県＋市区町村」で始まらないものは使わない。⚠️ 通信の失敗は控えに入れない（次の回にまた問い合わせる）。', '改修', '2.2.365', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_geocode' AND column_name NOT IN ('address', 'lat', 'lng', 'matched_title', 'created_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_geocode', 'address', '問い合わせた住所（estate_listing の都道府県＋市区町村＋町名をつないだもの）', '改修', '2.2.365', NOW()),
  ('estate_geocode', 'lat', '緯度（見つからなければ空）', '改修', '2.2.365', NOW()),
  ('estate_geocode', 'lng', '経度（見つからなければ空）', '改修', '2.2.365', NOW()),
  ('estate_geocode', 'matched_title', '国土地理院が返した住所（どの住所に当たったかの確認用）', '改修', '2.2.365', NOW()),
  ('estate_geocode', 'created_at', '問い合わせた日時（日本時間）', '改修', '2.2.365', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
