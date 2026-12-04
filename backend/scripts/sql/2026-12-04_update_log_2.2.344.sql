-- =====================================================================
-- v2.2.344 マーケティング用（店舗の4象限：来場率 × 目標達成率） ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.344', '2026-12-04', '数値管理に「マーケティング用」を追加しました（Master のみ）。店舗ごとの来場率と目標達成率を4象限のグラフで見られ、象限ごとに店舗の歩留まり（総反響・来場・次アポ・契約・契約率・目標達成率）を表で確かめられます。');

-- (左のメニュー：数値管理 → マーケティング用を追加)
-- ---------------------------------------------------------------
-- 左のメニュー（menu_item）。backend/scripts/menu/build-menu-sql.ts で作成。元は frontend/src/components/menu/menuDefaults.ts
-- ⚠️ 先に menu_item の表があること（2026-12-03_menu_item_user_state.sql）。⚠️ 原稿に無い項目は消す（原稿が正）
-- ---------------------------------------------------------------
-- order（56項目・見出し 数値管理・顧客管理・予算管理・KPI推移・イベント管理・他社動向・システム管理）
DELETE FROM menu_item WHERE category = 'order' AND menu_key NOT IN ('claudeAnalysis', 'company', 'team_summary', 'marketing', 'rank', 'map', 'market', 'loanRates', 'dailyReports', 'staffContractRate', 'ranking', 'duplicateInquiry', 'accessAnalysis', 'callStatus', 'introductorySummary', 'eventSummary', 'googleReview', 'list', 'database', 'insideSales', 'blackList', 'afterInterview', 'ambassadorInquiry', 'introductoryInquiry', 'eventInquiry', 'festa', 'shop', 'customer', 'budget', 'shopTrend', 'customerTrend', 'calendar', 'campaign', 'photo', 'ownersHouseAdmin', 'ownersHouse', 'eventForm', 'competitorAds', 'competitorMaterials', 'competitorSummary', 'competitorReports', 'editShop', 'editStaff', 'editAuth', 'uploadLoan', 'securityLog', 'syncLog', 'accessLog', 'sharedReports', 'budgetTable', 'callStatusSettings', 'tableDefinition', 'satbase', 'mediaSettings', 'ambassador', 'eventBudget');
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
  ('order', 'mediaSettings', 'システム管理', 70, 540, '販促媒体設定', '/mediaSettings', 'fa-bullhorn', '', 0, '', 0, 0, 0, 1),
  ('order', 'ambassador', 'システム管理', 70, 550, 'アンバサダー管理', '/ambassador', 'fa-id-badge', '', 0, '', 1, 0, 0, 1),
  ('order', 'eventBudget', 'システム管理', 70, 560, '集客イベント広告費', '/eventBudget', 'fa-yen-sign', '', 0, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);
-- spec（60項目・見出し 数値管理・顧客管理・予算管理・KPI推移・イベント管理・土地仕入・他社動向・システム管理）
DELETE FROM menu_item WHERE category = 'spec' AND menu_key NOT IN ('claudeAnalysis', 'company', 'team_summary', 'marketing', 'rank', 'map', 'market', 'loanRates', 'dailyReports', 'staffContractRate', 'ranking', 'duplicateInquiry', 'accessAnalysis', 'callStatus', 'introductorySummary', 'eventSummary', 'googleReview', 'list', 'database', 'property', 'blackList', 'afterInterview', 'ambassadorInquiry', 'introductoryInquiry', 'eventInquiry', 'festa', 'shop', 'customer', 'budget', 'shopTrend', 'customerTrend', 'ownersHouse', 'eventForm', 'landDashboard', 'landDaily', 'landDeals', 'landVendors', 'landAnalysis', 'landMember', 'landTargets', 'landSettings', 'competitorAds', 'competitorMaterials', 'competitorSummary', 'competitorReports', 'editShop', 'editStaff', 'editAuth', 'uploadLoan', 'securityLog', 'syncLog', 'accessLog', 'sharedReports', 'budgetTable', 'callStatusSettings', 'tableDefinition', 'satbase', 'mediaSettings', 'ambassador', 'eventBudget');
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
  ('spec', 'mediaSettings', 'システム管理', 80, 580, '販促媒体設定', '/mediaSettings', 'fa-bullhorn', '', 0, '', 0, 0, 0, 1),
  ('spec', 'ambassador', 'システム管理', 80, 590, 'アンバサダー管理', '/ambassador', 'fa-id-badge', '', 0, '', 1, 0, 0, 1),
  ('spec', 'eventBudget', 'システム管理', 80, 600, '集客イベント広告費', '/eventBudget', 'fa-yen-sign', '', 0, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);
-- used（47項目・見出し 数値管理・顧客管理・予算管理・KPI推移・イベント管理・他社動向・システム管理）
DELETE FROM menu_item WHERE category = 'used' AND menu_key NOT IN ('claudeAnalysis', 'company', 'rank', 'map', 'market', 'loanRates', 'dailyReports', 'staffContractRate', 'ranking', 'duplicateInquiry', 'accessAnalysis', 'callStatus', 'introductorySummary', 'eventSummary', 'googleReview', 'callq_used', 'list_renove', 'database', 'blackList', 'afterInterview', 'ambassadorInquiry', 'introductoryInquiry', 'eventInquiry', 'festa', 'budget', 'shopTrend', 'ownersHouse', 'eventForm', 'competitorAds', 'competitorMaterials', 'competitorSummary', 'competitorReports', 'editShop', 'editStaff', 'editAuth', 'uploadLoan', 'securityLog', 'syncLog', 'accessLog', 'sharedReports', 'budgetTable', 'callStatusSettings', 'tableDefinition', 'satbase', 'mediaSettings', 'ambassador', 'eventBudget');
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
  ('used', 'mediaSettings', 'システム管理', 70, 450, '販促媒体設定', '/mediaSettings', 'fa-bullhorn', '', 0, '', 0, 0, 0, 1),
  ('used', 'ambassador', 'システム管理', 70, 460, 'アンバサダー管理', '/ambassador', 'fa-id-badge', '', 0, '', 1, 0, 0, 1),
  ('used', 'eventBudget', 'システム管理', 70, 470, '集客イベント広告費', '/eventBudget', 'fa-yen-sign', '', 0, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);
-- realty（40項目・見出し 日々の行動・集計・分析・入力・台帳・点検・管理・Dashboard・他社動向・システム管理）
DELETE FROM menu_item WHERE category = 'realty' AND menu_key NOT IN ('callq', 'navi', 'dash', 'sales', 'bmonthly', 'lost', 'leads', 'buyleads', 'deals', 'resale', 'ledger', 'srep', 'renew', 'weekly', 'quality', 'comp', 'manual', 'settings', 'company', 'report', 'property', 'competitorAds', 'competitorMaterials', 'competitorSummary', 'competitorReports', 'editShop', 'editStaff', 'editAuth', 'uploadLoan', 'securityLog', 'syncLog', 'accessLog', 'sharedReports', 'budgetTable', 'callStatusSettings', 'tableDefinition', 'satbase', 'mediaSettings', 'ambassador', 'eventBudget');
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
  ('realty', 'mediaSettings', 'システム管理', 70, 380, '販促媒体設定', '/mediaSettings', 'fa-bullhorn', '', 0, '', 0, 0, 0, 1),
  ('realty', 'ambassador', 'システム管理', 70, 390, 'アンバサダー管理', '/ambassador', 'fa-id-badge', '', 0, '', 1, 0, 0, 1),
  ('realty', 'eventBudget', 'システム管理', 70, 400, '集客イベント広告費', '/eventBudget', 'fa-yen-sign', '', 0, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);

-- (業務ガイド：マーケティング用（店舗の4象限）を新規・左のメニューを修正)
-- ---------------------------------------------------------------
-- 業務ガイドの記事（2本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- common/screen-116.md：マーケティング用（店舗の4象限）
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'マーケティング用（店舗の4象限）';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('マーケティング用（店舗の4象限）', 'common', '画面の使い方', '店舗ごとの来場率（横）と目標達成率（縦）を4つのまとまりに分けて見る。まとまりごとに、総反響・来場・次アポ・契約・契約率・目標達成率の表が出る（Master のみ）。', '左のメニュー「数値管理」の「マーケティング用」（注文営業・建売営業。Master の権限の人だけ）。店舗ごとに「来場が足りているか」と「契約の目標に届いているか」を1つのグラフで見て、どこに手を打つかを決めるための画面です。

[[画面:マーケティング用]]

## 上の選択
- **事業部**：注文事業・建売分譲事業・全体（注文・建売）から選びます。はじめは注文事業です
- **期間**：開始月と終了月。はじめは今の期（6月〜翌5月）です。期をまたいで選べます
- **評価**：相対評価と絶対評価を切り替えます（下の「評価のしかた」）。はじめは相対評価です
- 事業部・期間を変えると、数字を読み直します（「データ取得中…」が出ます）。評価の切り替えは読み直さずにすぐ変わります
- 選んだ条件はブラウザのアドレスに残ります。再読み込みしても、アドレスを送った相手も、同じ条件で開きます

## グラフの見方
- **横軸は来場率**です。来場 ÷ 来場目標で出します
- **縦軸は目標達成率**です。契約実績 ÷ 予算で出します
- 点が1つの店舗で、点の上に店舗の名前が出ます。点にマウスを乗せると、来場・来場目標・契約実績・予算が出ます
- 点を押すと、下の表のその店舗の行へ移って、行が青くなります
- 点線が「基準」です。点線と同じ値は「上」に入れます

## 4つのまとまり
上から順に、手を打つ優先度が低い → 高い の4段階です。
- **1. 良好**（右上）：来場も目標達成率も基準以上。今のやり方を他の店舗へ広げます
- **2. 集客課題**（左上）：目標達成率は基準以上ですが、来場が基準未満。来場が増えれば伸びしろが大きい店舗です（反響・来場の打ち手）
- **3. 商談課題**（右下）：来場は基準以上ですが、目標達成率が基準未満。来場を契約にできていない店舗です（次アポ・商談の見直し）
- **4. 危険**（左下）：来場も目標達成率も基準未満。集客と商談の両方を優先して手当てします

上のカードに、まとまりごとの店舗の数が出ます。カードを押すと、そのまとまりの表へ移ります。

## 評価のしかた
- **相対評価**：全店舗の平均を基準にします。平均は、率が出る店舗の率をそのまま平均したものです（店舗の大きさで重みを付けません）。全店舗の中で良い・悪いを見るときに使います
- **絶対評価**：100%（目標どおり）を基準にします。目標に届いているかどうかだけで分けます
- いまの基準の値は、上のカード「基準」に出ます

## 来場目標
- 来場目標は「全社報告に出す営業の人数（在籍の人）× 月4件」を、期間の月の数だけ足したものです
- 例：4人の店舗で4か月なら、4人 × 4件 × 4か月 ＝ 64件
- 人数は月ごとに、その月の期（6月から翌年度）の登録で数えます。期をまたぐ期間でも、それぞれの月の期の人数を使います

> 要確認：来場目標がおかしいときは、左のメニュー「システム管理」の「スタッフ編集・追加」で、その年度の行の所属店舗・「全社報告に出す」・在籍かどうかを確かめてください。

## まとまりごとの表
グラフの下に、まとまりごとに店舗の表が出ます。いちばん上の行は、そのまとまりの合計です。
- **総反響・来場・次アポ・契約**：件数の下の小さい％は、前の段からの歩留まりです（来場は総反響から、次アポは来場から）
- **来場率**：来場 ÷ 来場目標。下に来場目標が出ます
- **契約率**：契約 ÷ 来場
- **目標達成率**：契約実績 ÷ 予算。下に契約実績と予算が出ます
- 見出しを押すと並べ替えます。もう一度押すと逆の順です。はじめは目標達成率の高い順です
- 全体（注文・建売）を選んだときは、店舗の下に「注文・」「建売・」が付きます

来場目標か予算が0の店舗は、率が出ないので4つのまとまりに入れられません。その店舗は「判定できない」の表に出ます。

## 数え方
- 総反響・来場・次アポ・契約は、[[4半期サマリー]]の「反響実績報告」と同じ数え方です。期間でまとめて数えるので、同じお客様を二重に数えません
- 契約実績と予算は、[[全社報告用フォーマット]]と同じ数え方です。契約済み・解約を契約日で数え、建売は仲介の契約も足します
- そのため、表の「契約」と「契約実績」の数が違うことがあります
- 率は小数点以下を切り捨てて出します（4半期サマリーと同じ）。まとまりへの分け方は、切り捨てる前の値で決めます
- 店舗は4半期サマリーの店舗と同じです（FH は出しません）
- 中古リノベは、契約を粗利で数えるため対象外です

> 注意：期間の途中の月は、まだ契約が入りきっていないので目標達成率が低く出ます。今月を含む期間で比べるときは気をつけてください。

> 要確認：予算が入っていない月は、目標達成率に入りません。予算の登録が遅れている店舗が「判定できない」に出ることがあります。

## 関係する記事
- [[全社報告用フォーマット]]
- [[4半期サマリー]]
- [[チームサマリー（注文・建売）]]
', 116, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-104.md：左のメニュー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '左のメニュー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('左のメニュー', 'common', '画面の使い方', '左のメニューは見出しごとにまとまり、開閉・幅・アイコンだけの表示を人ごとに覚えます（2026年12月から）。', '画面の左にある紺色のメニューです。各画面へ移るときに使います。2026年12月から、項目を「数値管理」「顧客管理」などの見出しごとにまとめ、見出しの開閉・メニューの幅・アイコンだけの細い表示を選べるようになりました。選んだ状態はログインしている人ごとに覚えるので、別のパソコンで開いても同じ形で出ます。

## 見出し（注文営業）
- **ブックマーク**：自分で☆を付けた画面（いちばん上。くわしくは[[ブックマーク]]）
- **数値管理**：Claudeによる分析・全社報告用フォーマット・チームサマリー・マーケティング用（Master のみ）・店舗・担当別反響・反響MAP・マーケット情報・金利データ・月次日報・営業別契約率・契約数ランキング・重複反響サマリー・アクセス解析・架電状況・紹介キャンペーン・集客イベント・Google口コミ
- **顧客管理**：反響一覧・顧客DB・ISカレンダー・ブラックリスト設定・事後アンケート・アンバサダー反響・紹介キャンペーン・集客イベント・おうちづくりフェスタ2026
- **予算管理**：店舗別広告費・販促媒体別広告費・予算詳細
- **KPI推移**：店舗別反響推移・販促媒体別反響推移
- **イベント管理**：カレンダー・キャンペーン管理・K-snap登録・オーナーズハウス・オーナーズハウス募集・集客イベント
- **他社動向**：他社広告ライブラリ・他社資料・競合サマリー・Claudeによる競合分析
- **システム管理**：店舗編集・スタッフ編集・追加・権限編集 など

建売営業・中古リノベも同じ見出しでまとめています（建売営業は「土地仕入」の見出しもあります）。不動産企画係は、今までの見出しの下に「他社動向」「システム管理」があります。権限で見られない項目はメニューに出ません。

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
