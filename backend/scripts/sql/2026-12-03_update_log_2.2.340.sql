-- =====================================================================
-- v2.2.340 ヘッダーのメニューを左のメニューへ移す ＋ update_log ＋ メニューの項目 ＋ 業務ガイド
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。
-- ⚠️ v2.2.339 の SQL（menu_item の表）を流したあとに流すこと。⚠️ update_log の INSERT は1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.340', '2026-12-03', '画面の上（ヘッダー）にあったメニューを、左のメニューへ移しました。月次日報・契約数ランキング・架電状況などは「数値管理」、ブラックリスト設定・紹介キャンペーンなどの反響一覧は「顧客管理」、店舗編集などは「システム管理」、他社広告ライブラリなどは「他社動向」の見出しにあります。');

-- (append340: bk/menu340.sql)
-- ---------------------------------------------------------------
-- 左のメニュー（menu_item）。backend/scripts/menu/build-menu-sql.ts で作成。元は frontend/src/components/menu/menuDefaults.ts
-- ⚠️ 先に menu_item の表があること（2026-12-03_menu_item_user_state.sql）。⚠️ 原稿に無い項目は消す（原稿が正）
-- ---------------------------------------------------------------
-- order（55項目・見出し 数値管理・顧客管理・予算管理・KPI推移・イベント管理・他社動向・システム管理）
DELETE FROM menu_item WHERE category = 'order' AND menu_key NOT IN ('claudeAnalysis', 'company', 'team_summary', 'rank', 'map', 'market', 'loanRates', 'dailyReports', 'staffContractRate', 'ranking', 'duplicateInquiry', 'accessAnalysis', 'callStatus', 'introductorySummary', 'eventSummary', 'googleReview', 'list', 'database', 'insideSales', 'blackList', 'afterInterview', 'ambassadorInquiry', 'introductoryInquiry', 'eventInquiry', 'festa', 'shop', 'customer', 'budget', 'shopTrend', 'customerTrend', 'calendar', 'campaign', 'photo', 'ownersHouseAdmin', 'ownersHouse', 'eventForm', 'competitorAds', 'competitorMaterials', 'competitorSummary', 'competitorReports', 'editShop', 'editStaff', 'editAuth', 'uploadLoan', 'securityLog', 'syncLog', 'accessLog', 'sharedReports', 'budgetTable', 'callStatusSettings', 'tableDefinition', 'satbase', 'mediaSettings', 'ambassador', 'eventBudget');
INSERT INTO menu_item (category, menu_key, heading, heading_sort, sort, label, path, icon, authority, sp_show, match_paths, exact_match, admin_mark, pending, show_flag) VALUES
  ('order', 'claudeAnalysis', '数値管理', 10, 10, 'Claudeによる分析', '/claudeAnalysis', 'claude-spark', '', 0, '', 0, 1, 0, 1),
  ('order', 'company', '数値管理', 10, 20, '全社報告用フォーマット', '/company', 'fa-rainbow', '', 1, '/company,/quarterSummary', 0, 0, 0, 1),
  ('order', 'team_summary', '数値管理', 10, 30, 'チームサマリー', '/teamSummary', 'fa-people-group', '', 1, '/teamSummary', 0, 0, 0, 1),
  ('order', 'rank', '数値管理', 10, 40, '店舗・担当別反響', '/rank', 'fa-person', '', 1, '', 1, 0, 0, 1),
  ('order', 'map', '数値管理', 10, 50, '反響MAP', '/map', 'fa-map', '', 1, '', 1, 0, 0, 1),
  ('order', 'market', '数値管理', 10, 60, 'マーケット情報', '/market', 'fa-arrow-trend-up', '', 0, '', 0, 0, 0, 1),
  ('order', 'loanRates', '数値管理', 10, 70, '金利データ', '/loanRates', 'fa-percent', '', 0, '', 0, 0, 0, 1),
  ('order', 'dailyReports', '数値管理', 10, 80, '月次日報', '/dailyReports', 'fa-file-lines', '', 0, '', 0, 0, 0, 1),
  ('order', 'staffContractRate', '数値管理', 10, 90, '営業別契約率', '/staffContractRate', 'fa-user-check', '', 0, '', 0, 1, 0, 1),
  ('order', 'ranking', '数値管理', 10, 100, '契約数ランキング', '/ranking', 'fa-trophy', '', 0, '', 0, 0, 0, 1),
  ('order', 'duplicateInquiry', '数値管理', 10, 110, '重複反響サマリー', '/duplicateInquiry', 'fa-clone', '', 0, '', 0, 0, 0, 1),
  ('order', 'accessAnalysis', '数値管理', 10, 120, 'アクセス解析', '/accessAnalysis', 'fa-arrow-pointer', '', 0, '', 0, 1, 0, 1),
  ('order', 'callStatus', '数値管理', 10, 130, '架電状況', '/callStatusOrder', 'fa-phone-flip', '', 0, '', 0, 0, 0, 1),
  ('order', 'introductorySummary', '数値管理', 10, 140, '紹介キャンペーン', '/introductorySummary', 'fa-handshake', '', 0, '', 0, 0, 0, 1),
  ('order', 'eventSummary', '数値管理', 10, 150, '集客イベント', '/eventSummary', 'fa-flag', '', 0, '', 0, 0, 0, 1),
  ('order', 'googleReview', '数値管理', 10, 160, 'Google口コミ', '/googleReview', 'fa-star', '', 0, '', 0, 0, 0, 1),
  ('order', 'list', '顧客管理', 20, 170, '反響一覧', '/list', 'fa-phone', '', 1, '', 1, 0, 0, 1),
  ('order', 'database', '顧客管理', 20, 180, '顧客DB', '/database', 'fa-magnifying-glass', '', 1, '', 1, 0, 0, 1),
  ('order', 'insideSales', '顧客管理', 20, 190, 'ISカレンダー', '/insideSales', 'fa-headset', 'insideSales,Master', 1, '', 0, 1, 0, 1),
  ('order', 'blackList', '顧客管理', 20, 200, 'ブラックリスト設定', '/blackList', 'fa-ban', '', 0, '', 0, 0, 0, 1),
  ('order', 'afterInterview', '顧客管理', 20, 210, '事後アンケート', '/afterInterview', 'fa-clipboard-check', '', 0, '', 0, 0, 0, 1),
  ('order', 'ambassadorInquiry', '顧客管理', 20, 220, 'アンバサダー反響', '/ambassadorInquiry', 'fa-medal', '', 0, '', 0, 0, 0, 1),
  ('order', 'introductoryInquiry', '顧客管理', 20, 230, '紹介キャンペーン', '/introductoryInquiry', 'fa-handshake-angle', '', 0, '', 0, 0, 0, 1),
  ('order', 'eventInquiry', '顧客管理', 20, 240, '集客イベント', '/eventInquiry', 'fa-flag-checkered', '', 0, '', 0, 0, 0, 1),
  ('order', 'festa', '顧客管理', 20, 250, 'おうちづくりフェスタ2026', '/festa', 'fa-house-flag', '', 0, '', 0, 0, 0, 1),
  ('order', 'shop', '予算管理', 30, 260, '店舗別広告費', '/shop', 'fa-chart-pie', '', 0, '', 1, 0, 0, 1),
  ('order', 'customer', '予算管理', 30, 270, '販促媒体別広告費', '/customer', 'fa-mobile-screen', '', 0, '', 1, 0, 0, 1),
  ('order', 'budget', '予算管理', 30, 280, '予算詳細', '/budget', 'fa-money-check', 'BrandAdmin,Master', 0, '', 0, 1, 0, 1),
  ('order', 'shopTrend', 'KPI推移', 40, 290, '店舗別反響推移', '/shopTrend', 'fa-shop', '', 0, '', 1, 0, 0, 1),
  ('order', 'customerTrend', 'KPI推移', 40, 300, '販促媒体別反響推移', '/customerTrend', 'fa-chart-bar', '', 0, '', 1, 0, 0, 1),
  ('order', 'calendar', 'イベント管理', 50, 310, 'カレンダー', '/calendar', 'fa-calendar', '', 0, '', 1, 0, 0, 1),
  ('order', 'campaign', 'イベント管理', 50, 320, 'キャンペーン管理', '/campaign', 'fa-calendar-days', 'BrandAdmin,Master', 0, '/campaign,/editcampaign', 0, 1, 0, 1),
  ('order', 'photo', 'イベント管理', 50, 330, 'K-snap登録', '/photo', 'fa-camera', '', 0, '', 0, 0, 0, 1),
  ('order', 'ownersHouseAdmin', 'イベント管理', 50, 340, 'オーナーズハウス', '/ownersHouseAdmin', 'fa-house-chimney', '', 0, '', 1, 0, 0, 1),
  ('order', 'ownersHouse', 'イベント管理', 50, 350, 'オーナーズハウス募集', '/ownersHouse', 'fa-house-user', '', 0, '', 1, 0, 0, 1),
  ('order', 'eventForm', 'イベント管理', 50, 360, '集客イベント', '/eventForm', 'fa-pen-to-square', '', 0, '', 0, 0, 0, 1),
  ('order', 'competitorAds', '他社動向', 60, 370, '他社広告ライブラリ', '/competitorAds', 'fa-rectangle-ad', '', 0, '', 0, 0, 0, 1),
  ('order', 'competitorMaterials', '他社動向', 60, 380, '他社資料', '/competitorMaterials', 'fa-folder-open', '', 0, '', 0, 0, 0, 1),
  ('order', 'competitorSummary', '他社動向', 60, 390, '競合サマリー', '/competitorSummary', 'fa-binoculars', '', 0, '', 0, 0, 0, 1),
  ('order', 'competitorReports', '他社動向', 60, 400, 'Claudeによる競合分析', '/competitorReports', 'claude-spark', '', 0, '', 0, 0, 0, 1),
  ('order', 'editShop', 'システム管理', 70, 410, '店舗編集', '/editShop', 'fa-building-user', '', 0, '', 0, 0, 0, 1),
  ('order', 'editStaff', 'システム管理', 70, 420, 'スタッフ編集・追加', '/editStaff', 'fa-user-pen', '', 0, '', 0, 0, 0, 1),
  ('order', 'editAuth', 'システム管理', 70, 430, '権限編集', '/editAuth', 'fa-user-shield', '', 0, '', 0, 0, 0, 1),
  ('order', 'uploadLoan', 'システム管理', 70, 440, 'ローン情報更新', '/uploadLoan', 'fa-building-columns', '', 0, '', 0, 1, 0, 1),
  ('order', 'securityLog', 'システム管理', 70, 450, 'セキュリティログ', '/securityLog', 'fa-shield-halved', '', 0, '', 0, 1, 0, 1),
  ('order', 'syncLog', 'システム管理', 70, 460, 'ポータル連携ログ', '/syncLog', 'fa-rotate', '', 0, '', 0, 1, 0, 1),
  ('order', 'accessLog', 'システム管理', 70, 470, 'アクセス記録', '/accessLog', 'fa-clock-rotate-left', '', 0, '', 0, 1, 0, 1),
  ('order', 'sharedReports', 'システム管理', 70, 480, '共有レポート', '/sharedReports', 'fa-share-nodes', '', 0, '', 0, 1, 0, 1),
  ('order', 'budgetTable', 'システム管理', 70, 490, '予算テーブル', '/budgetTable', 'fa-table', '', 0, '', 0, 1, 0, 1),
  ('order', 'callStatusSettings', 'システム管理', 70, 500, '架電ステータス', '/callStatusSettings', 'fa-list-check', '', 0, '', 0, 1, 0, 1),
  ('order', 'tableDefinition', 'システム管理', 70, 510, 'テーブル定義書', '/tableDefinition', 'fa-database', '', 0, '', 0, 1, 0, 1),
  ('order', 'satbase', 'システム管理', 70, 520, 'SatBaseサマリー', '/satbase', 'fa-city', '', 0, '', 0, 1, 0, 1),
  ('order', 'mediaSettings', 'システム管理', 70, 530, '販促媒体設定', '/mediaSettings', 'fa-bullhorn', '', 0, '', 0, 0, 0, 1),
  ('order', 'ambassador', 'システム管理', 70, 540, 'アンバサダー管理', '/ambassador', 'fa-id-badge', '', 0, '', 1, 0, 0, 1),
  ('order', 'eventBudget', 'システム管理', 70, 550, '集客イベント広告費', '/eventBudget', 'fa-yen-sign', '', 0, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);
-- spec（59項目・見出し 数値管理・顧客管理・予算管理・KPI推移・イベント管理・土地仕入・他社動向・システム管理）
DELETE FROM menu_item WHERE category = 'spec' AND menu_key NOT IN ('claudeAnalysis', 'company', 'team_summary', 'rank', 'map', 'market', 'loanRates', 'dailyReports', 'staffContractRate', 'ranking', 'duplicateInquiry', 'accessAnalysis', 'callStatus', 'introductorySummary', 'eventSummary', 'googleReview', 'list', 'database', 'property', 'blackList', 'afterInterview', 'ambassadorInquiry', 'introductoryInquiry', 'eventInquiry', 'festa', 'shop', 'customer', 'budget', 'shopTrend', 'customerTrend', 'ownersHouse', 'eventForm', 'landDashboard', 'landDaily', 'landDeals', 'landVendors', 'landAnalysis', 'landMember', 'landTargets', 'landSettings', 'competitorAds', 'competitorMaterials', 'competitorSummary', 'competitorReports', 'editShop', 'editStaff', 'editAuth', 'uploadLoan', 'securityLog', 'syncLog', 'accessLog', 'sharedReports', 'budgetTable', 'callStatusSettings', 'tableDefinition', 'satbase', 'mediaSettings', 'ambassador', 'eventBudget');
INSERT INTO menu_item (category, menu_key, heading, heading_sort, sort, label, path, icon, authority, sp_show, match_paths, exact_match, admin_mark, pending, show_flag) VALUES
  ('spec', 'claudeAnalysis', '数値管理', 10, 10, 'Claudeによる分析', '/claudeAnalysis', 'claude-spark', '', 0, '', 0, 1, 0, 1),
  ('spec', 'company', '数値管理', 10, 20, '全社報告用フォーマット', '/company', 'fa-rainbow', '', 1, '/company,/quarterSummary', 0, 0, 0, 1),
  ('spec', 'team_summary', '数値管理', 10, 30, 'チームサマリー', '/teamSummary', 'fa-people-group', '', 1, '/teamSummary', 0, 0, 0, 1),
  ('spec', 'rank', '数値管理', 10, 40, '店舗・担当別反響', '/rank', 'fa-person', '', 1, '', 1, 0, 0, 1),
  ('spec', 'map', '数値管理', 10, 50, '反響MAP', '/map', 'fa-map', '', 1, '', 1, 0, 0, 1),
  ('spec', 'market', '数値管理', 10, 60, 'マーケット情報', '/market', 'fa-arrow-trend-up', '', 0, '', 0, 0, 0, 1),
  ('spec', 'loanRates', '数値管理', 10, 70, '金利データ', '/loanRates', 'fa-percent', '', 0, '', 0, 0, 0, 1),
  ('spec', 'dailyReports', '数値管理', 10, 80, '月次日報', '/dailyReports', 'fa-file-lines', '', 0, '', 0, 0, 0, 1),
  ('spec', 'staffContractRate', '数値管理', 10, 90, '営業別契約率', '/staffContractRate', 'fa-user-check', '', 0, '', 0, 1, 0, 1),
  ('spec', 'ranking', '数値管理', 10, 100, '契約数ランキング', '/ranking', 'fa-trophy', '', 0, '', 0, 0, 0, 1),
  ('spec', 'duplicateInquiry', '数値管理', 10, 110, '重複反響サマリー', '/duplicateInquiry', 'fa-clone', '', 0, '', 0, 0, 0, 1),
  ('spec', 'accessAnalysis', '数値管理', 10, 120, 'アクセス解析', '/accessAnalysis', 'fa-arrow-pointer', '', 0, '', 0, 1, 0, 1),
  ('spec', 'callStatus', '数値管理', 10, 130, '架電状況', '/callStatusSpec', 'fa-phone-flip', '', 0, '', 0, 0, 0, 1),
  ('spec', 'introductorySummary', '数値管理', 10, 140, '紹介キャンペーン', '/introductorySummary', 'fa-handshake', '', 0, '', 0, 0, 0, 1),
  ('spec', 'eventSummary', '数値管理', 10, 150, '集客イベント', '/eventSummary', 'fa-flag', '', 0, '', 0, 0, 0, 1),
  ('spec', 'googleReview', '数値管理', 10, 160, 'Google口コミ', '/googleReview', 'fa-star', '', 0, '', 0, 0, 0, 1),
  ('spec', 'list', '顧客管理', 20, 170, '反響一覧', '/list', 'fa-phone', '', 1, '', 1, 0, 0, 1),
  ('spec', 'database', '顧客管理', 20, 180, '顧客DB', '/database', 'fa-magnifying-glass', '', 1, '', 1, 0, 0, 1),
  ('spec', 'property', '顧客管理', 20, 190, '物件DB', '/property', 'fa-house', '', 0, '', 0, 0, 0, 1),
  ('spec', 'blackList', '顧客管理', 20, 200, 'ブラックリスト設定', '/blackList', 'fa-ban', '', 0, '', 0, 0, 0, 1),
  ('spec', 'afterInterview', '顧客管理', 20, 210, '事後アンケート', '/afterInterview', 'fa-clipboard-check', '', 0, '', 0, 0, 0, 1),
  ('spec', 'ambassadorInquiry', '顧客管理', 20, 220, 'アンバサダー反響', '/ambassadorInquiry', 'fa-medal', '', 0, '', 0, 0, 0, 1),
  ('spec', 'introductoryInquiry', '顧客管理', 20, 230, '紹介キャンペーン', '/introductoryInquiry', 'fa-handshake-angle', '', 0, '', 0, 0, 0, 1),
  ('spec', 'eventInquiry', '顧客管理', 20, 240, '集客イベント', '/eventInquiry', 'fa-flag-checkered', '', 0, '', 0, 0, 0, 1),
  ('spec', 'festa', '顧客管理', 20, 250, 'おうちづくりフェスタ2026', '/festa', 'fa-house-flag', '', 0, '', 0, 0, 0, 1),
  ('spec', 'shop', '予算管理', 30, 260, '店舗別広告費', '/shop', 'fa-chart-pie', '', 0, '', 1, 0, 0, 1),
  ('spec', 'customer', '予算管理', 30, 270, '販促媒体別広告費', '/customer', 'fa-mobile-screen', '', 0, '', 1, 0, 0, 1),
  ('spec', 'budget', '予算管理', 30, 280, '予算詳細', '/budget', 'fa-money-check', 'BrandAdmin,Master', 0, '', 0, 1, 0, 1),
  ('spec', 'shopTrend', 'KPI推移', 40, 290, '店舗別反響推移', '/shopTrend', 'fa-shop', '', 0, '', 1, 0, 0, 1),
  ('spec', 'customerTrend', 'KPI推移', 40, 300, '販促媒体別反響推移', '/customerTrend', 'fa-chart-bar', '', 0, '', 1, 0, 0, 1),
  ('spec', 'ownersHouse', 'イベント管理', 50, 310, 'オーナーズハウス募集', '/ownersHouse', 'fa-house-user', '', 0, '', 1, 0, 0, 1),
  ('spec', 'eventForm', 'イベント管理', 50, 320, '集客イベント', '/eventForm', 'fa-pen-to-square', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landDashboard', '土地仕入', 60, 330, '仕入ダッシュボード', '/landDashboard', 'fa-chart-line', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landDaily', '土地仕入', 60, 340, '日次・アプローチ', '/landDaily', 'fa-shoe-prints', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landDeals', '土地仕入', 60, 350, '仕入案件一覧', '/landDeals', 'fa-map-location-dot', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landVendors', '土地仕入', 60, 360, '業者マスタ', '/landVendors', 'fa-building', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landAnalysis', '土地仕入', 60, 370, '仕入分析', '/landAnalysis', 'fa-magnifying-glass-chart', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landMember', '土地仕入', 60, 380, '個人別実績', '/landMember', 'fa-user', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landTargets', '土地仕入', 60, 390, '目標・月次入力', '/landTargets', 'fa-bullseye', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landSettings', '土地仕入', 60, 400, '仕入設定', '/landSettings', 'fa-gear', '', 0, '', 0, 0, 0, 1),
  ('spec', 'competitorAds', '他社動向', 70, 410, '他社広告ライブラリ', '/competitorAds', 'fa-rectangle-ad', '', 0, '', 0, 0, 0, 1),
  ('spec', 'competitorMaterials', '他社動向', 70, 420, '他社資料', '/competitorMaterials', 'fa-folder-open', '', 0, '', 0, 0, 0, 1),
  ('spec', 'competitorSummary', '他社動向', 70, 430, '競合サマリー', '/competitorSummary', 'fa-binoculars', '', 0, '', 0, 0, 0, 1),
  ('spec', 'competitorReports', '他社動向', 70, 440, 'Claudeによる競合分析', '/competitorReports', 'claude-spark', '', 0, '', 0, 0, 0, 1),
  ('spec', 'editShop', 'システム管理', 80, 450, '店舗編集', '/editShop', 'fa-building-user', '', 0, '', 0, 0, 0, 1),
  ('spec', 'editStaff', 'システム管理', 80, 460, 'スタッフ編集・追加', '/editStaff', 'fa-user-pen', '', 0, '', 0, 0, 0, 1),
  ('spec', 'editAuth', 'システム管理', 80, 470, '権限編集', '/editAuth', 'fa-user-shield', '', 0, '', 0, 0, 0, 1),
  ('spec', 'uploadLoan', 'システム管理', 80, 480, 'ローン情報更新', '/uploadLoan', 'fa-building-columns', '', 0, '', 0, 1, 0, 1),
  ('spec', 'securityLog', 'システム管理', 80, 490, 'セキュリティログ', '/securityLog', 'fa-shield-halved', '', 0, '', 0, 1, 0, 1),
  ('spec', 'syncLog', 'システム管理', 80, 500, 'ポータル連携ログ', '/syncLog', 'fa-rotate', '', 0, '', 0, 1, 0, 1),
  ('spec', 'accessLog', 'システム管理', 80, 510, 'アクセス記録', '/accessLog', 'fa-clock-rotate-left', '', 0, '', 0, 1, 0, 1),
  ('spec', 'sharedReports', 'システム管理', 80, 520, '共有レポート', '/sharedReports', 'fa-share-nodes', '', 0, '', 0, 1, 0, 1),
  ('spec', 'budgetTable', 'システム管理', 80, 530, '予算テーブル', '/budgetTable', 'fa-table', '', 0, '', 0, 1, 0, 1),
  ('spec', 'callStatusSettings', 'システム管理', 80, 540, '架電ステータス', '/callStatusSettings', 'fa-list-check', '', 0, '', 0, 1, 0, 1),
  ('spec', 'tableDefinition', 'システム管理', 80, 550, 'テーブル定義書', '/tableDefinition', 'fa-database', '', 0, '', 0, 1, 0, 1),
  ('spec', 'satbase', 'システム管理', 80, 560, 'SatBaseサマリー', '/satbase', 'fa-city', '', 0, '', 0, 1, 0, 1),
  ('spec', 'mediaSettings', 'システム管理', 80, 570, '販促媒体設定', '/mediaSettings', 'fa-bullhorn', '', 0, '', 0, 0, 0, 1),
  ('spec', 'ambassador', 'システム管理', 80, 580, 'アンバサダー管理', '/ambassador', 'fa-id-badge', '', 0, '', 1, 0, 0, 1),
  ('spec', 'eventBudget', 'システム管理', 80, 590, '集客イベント広告費', '/eventBudget', 'fa-yen-sign', '', 0, '', 0, 0, 0, 1)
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

-- (append340: bk/guide340.sql)
-- ---------------------------------------------------------------
-- 業務ガイドの記事（35本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- common/screen-104.md：左のメニュー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '左のメニュー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('左のメニュー', 'common', '画面の使い方', '左のメニューは見出しごとにまとまり、開閉・幅・アイコンだけの表示を人ごとに覚えます（2026年12月から）。', '画面の左にある紺色のメニューです。各画面へ移るときに使います。2026年12月から、項目を「数値管理」「顧客管理」などの見出しごとにまとめ、見出しの開閉・メニューの幅・アイコンだけの細い表示を選べるようになりました。選んだ状態はログインしている人ごとに覚えるので、別のパソコンで開いても同じ形で出ます。

## 見出し（注文営業）
- **数値管理**：Claudeによる分析・全社報告用フォーマット・チームサマリー・店舗・担当別反響・反響MAP・マーケット情報・金利データ・月次日報・営業別契約率・契約数ランキング・重複反響サマリー・アクセス解析・架電状況・紹介キャンペーン・集客イベント・Google口コミ
- **顧客管理**：反響一覧・顧客DB・ISカレンダー・ブラックリスト設定・事後アンケート・アンバサダー反響・紹介キャンペーン・集客イベント・おうちづくりフェスタ2026
- **予算管理**：店舗別広告費・販促媒体別広告費・予算詳細
- **KPI推移**：店舗別反響推移・販促媒体別反響推移
- **イベント管理**：カレンダー・キャンペーン管理・K-snap登録・オーナーズハウス・オーナーズハウス募集・集客イベント
- **他社動向**：他社広告ライブラリ・他社資料・競合サマリー・Claudeによる競合分析
- **システム管理**：店舗編集・スタッフ編集・追加・権限編集 など

建売営業・中古リノベも同じ見出しでまとめています（建売営業は「土地仕入」の見出しもあります）。不動産企画係は、今までの見出しの下に「他社動向」「システム管理」があります。権限で見られない項目はメニューに出ません。

2026年12月から、画面のいちばん上にあったメニューもここへ移しました。どこへ移ったかは[[ヘッダーのメニュー]]にまとめてあります。

「紹介キャンペーン」「集客イベント」は、数値管理（サマリー）・顧客管理（反響一覧）などに同じ名前で出ます。開いた画面のいちばん上に「顧客管理 › 紹介キャンペーン › 反響一覧」のように出るので、どの画面かはそこで分かります。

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

関連：[[ヘッダーのメニュー]]・[[業務ガイドの使い方]]
', 104, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-105.md：ヘッダーのメニュー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'ヘッダーのメニュー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('ヘッダーのメニュー', 'common', '画面の使い方', '画面のいちばん上にあったメニューは、2026年12月に左のメニューへ移しました。どこへ移ったかの一覧。', '画面のいちばん上に並んでいたメニュー（システム管理・反響管理・他社動向・活動サマリー・架電状況・公式アンバサダー・紹介キャンペーン・集客イベント・Google口コミ）と、「Claudeによる分析」「マーケット情報」「金利データ」「業務ガイド」のボタンは、2026年12月に[[左のメニュー]]へ移しました。画面のいちばん上には、左のメニューを細くする「≡」だけが残っています。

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
- 画面のいちばん上に「数値管理 › 重複反響サマリー」のように、左のメニューのどこにあるかが出ます
- 前の画面に戻るときは、ブラウザの「戻る」を押すか、ほかのメニューを押します。閉じるボタンはありません

> 注意：「集客イベント広告費」などで入力の途中にほかの画面へ移ると、まだ登録していない内容は消えます。移る前に「登録」や「修正」を押してください。

## 見られる人
次の項目は見られる人が決まっています。見られない項目はメニューに出ません。見られる人が決まっている項目には、メニューで名前の横に鍵の印が付きます。
- **ローン情報更新**・**セキュリティログ**・**ポータル連携ログ**・**アクセス記録**・**SatBaseサマリー**：管理者だけ
- **テーブル定義書**：管理者のうち決まった人だけ
- **アクセス解析**・**営業別契約率**・**予算テーブル**：管理者・ブランド管理者だけ
- **Claudeによる分析**・**共有レポート**：管理者・ブランド管理者・マネージャーだけ
- **架電ステータス**：管理者・インサイドセールスだけ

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
- [[アクセス記録]]
- [[共有レポート]]
- [[架電ステータスの設定]]
- [[予算テーブル]]
- [[イベントの広告費入力]]
', 105, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-110.md：重複反響サマリー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '重複反響サマリー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('重複反響サマリー', 'common', '画面の使い方', '他ブランドにも問い合わせているお客様の数と、その先。どの反響媒体で重なっているか。', '左のメニュー「数値管理」の「重複反響サマリー」。電話・メール・住所が、グループの**他ブランド**のお客様と同じ反響を数えます。

[[画面:重複反響サマリー]]

## 見方
- ブランドごとのカードに、総反響・来場・次アポ・契約
- 横棒：どのブランドと重なっているか、相手のブランドでどこまで進んだか
- 期間とエリア（住所の都道府県）で絞れます
- 開いたときの期間は、**今月を含む直近6か月**です。開始月・終了月で「指定なし」を選ぶと、その側は区切りません（両方「指定なし」で全期間）
- 期間やエリアを変えると、その条件で数え直します。変えた条件は画面のアドレス（URL）にも出ます。そのアドレスで開くと、同じ条件で開きます

## 反響媒体ごとに見る
カードの下の表（他ブランド）の**ブランド名を押す**と、その下に反響媒体ごとの内訳が開きます。もう一度押すと閉じます。
- **反響**：そのカードのブランドに、その媒体で来た反響の数（重なっていないものも含む）
- **重複**：そのうち、押したブランドにも同じ人がいる数
- **重複率**：重複 ÷ 反響。高い媒体ほど、同じお客様がグループの複数のブランドに問い合わせています
- **来場・次アポ・契約**：重なった人が、**押したブランドで**どこまで進んだか（下の％は重複に対する割合）
- 見出しを押すと並べ替えられます

> 媒体は、**カードのブランドに来たとき**の媒体です。たとえば KH のカードで DJH を押したときは、「KH にどの媒体で来た人が、DJH にもいたか」を表します。

> 注意：ここでいう「重複」は、顧客のステータスの「重複」（同じ人の2回目の問い合わせ）とは別のものです（[[重複（2つの意味）]]）。
', 110, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-115.md：チームサマリー（注文・建売）
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'チームサマリー（注文・建売）';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('チームサマリー（注文・建売）', 'common', '画面の使い方', '課・店舗・期間を選んで、販促媒体ごと・キャンペーンごと・月ごと・担当者ごとの歩留まりと、お客様のペルソナ（年代・総予算・年収・重視項目）ごとの歩留まりを1画面で見る。', '左のメニュー「チームサマリー」（注文営業・建売営業）。課・店舗のチームの成績を、1つの画面でまとめて見るための画面です。

[[画面:チームサマリー（注文・建売）]]

## 上の選択
- **課**：「全体」か課を選びます
- **店舗**：課を選ぶと、その課の店舗だけが出ます
- **期間**：開始月と終了月。はじめは今の期（6月〜翌5月）です。「今の期に戻す」で戻ります
- 選んだ条件はブラウザのアドレスに残ります。再読み込みしても、アドレスを送った相手も、同じ条件で開きます

> 注意：表やグラフは、読み込みが終わったものから順に出ます。読み込み中の場所には「データ取得中…」と出ます。

## 画面の動かし方
- 上のタイトル・選択・部品のボタンは動きません。その下の表やグラフだけがスクロールします
- 部品のボタン（販促媒体ごと・月ごとの実績と達成率・キャンペーンごと・担当者ごと・顧客ペルソナ）を押すと、その部品へ移ります
- 今見ている部品のボタンは青くなります

## 表の並べ替え
- 並べ替えられる見出しには「⇅」が付いています
- 見出しを押すと「▼」で多い順・高い順に、もう一度押すと「▲」で少ない順・低い順になります。名前の列（販促媒体・キャンペーン・担当者）は、はじめに押すと「▲」（あいうえお順）です
- 来場率・次アポ率・契約率でも並べ替えられます。歩留まりの良い媒体・悪い媒体を探すときに使います
- はじめは総反響の多い順です（担当者ごとは契約の多い順）
- 合計の行はいつもいちばん上にあり、下へスクロールしても見出しのすぐ下に残ります

## 数え方
- **実績日起算**：その期間に、その工程（来場・次アポ・契約）に進んだ人を数えます。「販促媒体別反響推移」と同じ数え方です
- **反響日起算**：その期間に反響したお客様が、その後どこまで進んだかを数えます。単価（反響単価・来場単価など）だけがこの数え方で、「顧客分析」と同じです
- 率（来場率・次アポ率・契約率）の分母は、どれも総反響です
- 実績日起算なので、期間より前に反響した人が期間中に来場すると、来場率が100%を超えることがあります

## 販促媒体ごと
総反響・来場・次アポ・契約と、その率、広告費と単価（反響単価・来場単価・次アポ単価・契約単価）が出ます。いちばん上の行が合計です。
- 見出しを押すと並べ替えます（上の「表の並べ替え」）
- 販促媒体の名前は「顧客分析」と同じまとめ方です

> 注意：建売の次アポ単価は「―」です（建売の「顧客分析」に次アポが無いため）。

## 月ごとの実績と達成率
月ごとの総反響・来場・次アポ・契約の縦棒と、達成率の折れ線（右の目盛り）が出ます。
- 契約と契約目標は「全社報告用フォーマット」と同じ数え方です。建売は仲介契約も契約に入ります
- **達成率**＝契約÷契約目標。目標の無い月は折れ線が出ません
- グラフの上に、期間の契約・目標・達成率の合計が出ます

## キャンペーンごと
キャンペーン（ホームページの反響のキャンペーン名）ごとの総反響・来場・次アポ・契約と率です。キャンペーンの入っていないお客様は「（キャンペーンなし）」にまとまります。

## 担当者ごと（月別）
担当者ごとに、月ごとの来場・次アポ・契約の数が出ます。商談記録（顧客情報の「商談ステップ」）の日付で数えます。
- 来場＝初回面談、次アポ＝2回目以降面談、契約＝契約（建売は自社契約・仲介契約）
- 記録に担当者が入っていないときは、そのお客様の担当営業として数えます
- 課か店舗を選ぶと出ます。「全体」のときは「全体で表示する」を押すと出ます（人数が多いため）
- 出るのは、全社報告用フォーマットに出す営業のうち、その年度（終了月の年度。6月から翌年度）に選んだ課・店舗に所属している人です。その期間に記録が無い人も「0」で出ます
- 「◯◯店 管理」など、営業の一覧にいない名前の記録は出ません
- はじめは役職の順（常務・部長・課長・課長代理・店長・店長代理・一般…）、同じ役職の中は社員番号の順です。見出しを押すと、その数の順に並べ替えます（上の「表の並べ替え」）

> 要確認：出てほしい営業が出ないときは、左のメニュー「システム管理」の「スタッフ編集・追加」で、その年度の行の所属店舗と「全社報告に出す」を確かめてください。

## 顧客ペルソナ
お客様の **年代（反響時の年齢）・総予算・年収・重視項目** ごとに、総反響・来場・次アポ・契約と率が出ます。表の見出しは「顧客の年代」「顧客の総予算」「顧客の年収」「顧客の重視項目」です（担当者の数字ではなく、お客様の答えで分けています）。
- 横の棒は、薄い棒が総反響、その上に来場・次アポ・契約を濃い色で重ねています。右の数字は契約率です
- 契約率がいちばん高い区切りには「契約率トップ」の札が付きます（総反響が10件未満の区切りと「未入力」は除きます）
- 年代は5歳ずつ（20〜24歳…）、総予算は500万円ずつ（1,500〜1,999万円…）、年収は100万円ずつ（300〜399万円…）です
- 入っていないお客様は「未入力」にまとまります。総予算の「0万円」も未入力です

### 幅のある答え（2026年12月から）
タウンライフ・SUUMO・HOME''S・事前アンケートでは、予算や年収を「2500～3000万円」のように幅で答えてもらいます。こうした答えは、まん中の値で区切りに入れます。
- 「2500～3000万円」→ 2,750万円（2,500〜2,999万円の区切り）
- 「300万円～400万円未満」→ 350万円
- 「～2500万円」「2000万円未満」のように上だけの答えは、その上の値（2,500万円・2,000万円）
- 「4000万円以上」「5000万円～」のように下だけの答えは、その値（4,000万円・5,000万円）

> 注意：「2000万円未満」の答えは 2,000〜2,499万円の区切りに入ります。2,000万円より少し下のお客様も含まれる点に気をつけてください。

### 掛け合わせ
ペルソナの上の帯で、顧客の年代・顧客の総予算・顧客の年収・顧客の重視項目・販促媒体を選ぶと、4つの表がその条件で出し直されます。
- 例：年代で「30〜34歳」を選ぶと、総予算・年収・重視項目の表は30〜34歳のお客様だけの数になります
- その表の軸の条件は、その表では使いません（年代の表は、年代を選んでも全年代を出します）
- 表の見出しの横に、使っている条件が札で出ます。「条件を外す」で全部外れます

> 注意：建売は年齢・予算・年収・重視項目の入力が少ないため、多くが「未入力」になります。

> 注意：年齢は、生年月日から数えた反響日の時点の年齢です。生年月日が無いお客様は、フォームなどで入力された年齢から出しています（[[顧客DB]]の「年齢」）。

> 注意：予算・年収は、2026年12月から、タウンライフ・SUUMO・HOME''S・事前アンケートの答えも入るようになりました（[[顧客DB]]の「予算と年収」）。それより前の月と比べるときは、未入力の数の違いに気をつけてください。

> 要確認：数件しかない区切りの率は、たまたまの差であることがあります。会議の資料に使うときは件数も一緒に見てください。

## 関係する記事
- [[全社報告用フォーマット]]
- [[顧客DB]]
', 115, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-120.md：紹介キャンペーンサマリー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '紹介キャンペーンサマリー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('紹介キャンペーンサマリー', 'common', '画面の使い方', '紹介で来たお客様の歩留まり。', '左のメニュー「数値管理」の「紹介キャンペーン」。媒体が「紹介」のお客様が、来場・次アポ・契約までどれだけ進んだかを見ます。

[[画面:紹介キャンペーンサマリー]]

- 紹介者の種類・事業・ブランド・エリア・店舗・担当ごとに見られます
- 紹介元・期間・店舗・エリアで絞れます
- **紹介元**を選ぶと、その紹介元のお客様だけで、店舗別・担当別などすべての表が出ます（例：紹介元を「オーナー様」にすると、オーナー様からの紹介だけの店舗ごと・担当ごとの歩留まり）。選択肢の（ ）の数は、ほかの絞り込みを当てたあとの反響の数です

## 担当別（いちばん下の表）
店舗別の下に、担当ごとの歩留まりが出ます。
- 対象は注文・建売の紹介のお客様です（中古は入りません）
- お客様の**担当営業**と、**商談シートに記録した人**の両方で数えます。担当が変わったお客様や、ほかの人が面談したお客様も、その人の行に入ります
- そのため1人のお客様が複数の担当に入ることがあり、**足しても全体の数とは合いません**
- 紹介のお客様がいない担当は出ていません

> 注意：担当の名前は、人事マスタ（スタッフ編集）の最新の年度に載っている人です。名前の表記が違うと数えられないことがあります。

> 紹介の反響は、紹介された人がお客様として登録されます（紹介した人ではありません）。
', 120, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-130.md：営業別契約率
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '営業別契約率';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('営業別契約率', 'common', '画面の使い方', '営業ごとの商談顧客数・次アポ・契約と、担当変更理由。', '左のメニュー「数値管理」の「営業別契約率」（ブランド管理者・管理者のみ）。営業ごとに、商談したお客様のうち何人が次アポ・契約まで進んだかを見ます。

[[画面:営業別契約率]]

## 絞り込み
- **部門**：注文営業／建売営業（変えると、課・店舗の選択は外れます）
- 課・店舗・開始月・終了月（はじめは全期間・全課・全店舗）

## 列の見方
- **商談顧客数**：商談シートに記録があるか、顧客情報に商談の日付が入っているお客様の人数
- **次アポ数**：そのうち第二面談・事前審査・契約まで進んだ人数
- **契約数**：顧客情報の状況が「契約済み」の人数
- **契約率** = 契約数 ÷ 商談顧客数

> 注意：誰の実績かは**今の担当営業**で決めます。担当が変わったお客様は、今の担当の実績になります。

## 担当変更理由（右側の列）
担当が変わる前の営業ごとに、どの理由で担当が変わったかを数えます。

> 注意：右側は**反響取得日**で期間を判定しています。左側（契約率）とは基準が違うので、同じ行でも足したり引いたりできる数字ではありません。

見出しを押すと並べ替えられます。
', 130, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-140.md：契約数ランキング
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '契約数ランキング';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('契約数ランキング', 'common', '画面の使い方', '個人・店舗ごとの契約数の順位。', '左のメニュー「数値管理」の「契約数ランキング」。個人別・店舗別の契約数の順位を見ます。

[[画面:契約数ランキング]]

- 契約として数えるのは [[契約]] の条件を満たすお客様です
- 管理者以外には、上位10位前後だけが表示されます

> 以前は「契約率ランキング」という名前でしたが、中身は契約の数の順位なので名前を直しました。

## 関係する記事
- [[全社報告用フォーマット]]
', 140, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-150.md：Claudeによる分析
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'Claudeによる分析';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('Claudeによる分析', 'common', '画面の使い方', '知りたいことを文章で頼むと、Claude がダッシュボードの数字を集めて深掘りし、次の打ち手まで書いたレポートを出す。', '左のメニュー「数値管理」のいちばん上の「Claudeによる分析」（白い Claude の印）。管理者・ブランド管理者・マネージャーだけが開けます（ほかの人にはメニューに出ません）。

[[画面:Claudeによる分析]]

知りたいことを文章で書くと、Claude がダッシュボードの数字を自分で何度も集計しながら分析し、レポートを書きます。レポートには、必ず「次の打ち手」が入ります。

> 注意：1回の分析に **5〜15分ほど**かかります。待っているあいだにほかの画面を使っても、この画面を閉じても、分析は止まりません。

## 画面の形
左に条件と一覧、右に結果が出ます。ほかの画面に移るときは、ほかのメニューを押すか、ブラウザの「戻る」を押します（[[左のメニュー]]）。

## 分析を頼む（左の「新しい分析」）
1. **事業部**を選ぶ（注文事業／建売分譲事業）
2. 必要なら**課**と**店舗**を選ぶ（選ばなければ事業部全体）
3. **期間**（開始月・終了月）を選ぶ。最初は、締まった直近6ヶ月が入っています
4. **分析したいこと**を書く。下の例を押すと、その文が入ります
5. 「分析を始める」を押す

書き方に慣れていなくても大丈夫です。「もっと詳しく」「なんで下がったの」くらいの書き方でも、最初から深掘りして、次の打ち手まで出します。

書き方の例：
- 直近半年で契約が伸びた店舗と落ちた店舗を比べて、差がどこで生まれているか教えて
- 広告費に対して契約が取れている媒体と取れていない媒体を知りたい。来期の配分の見直し案も
- 次アポ率が低い原因を、担当者別・媒体別に深掘りして

## 数字の数え方
レポートの数字は、ダッシュボードの画面と同じ数え方です。
- **広告費に関わる歩留まり**（媒体ごとの反響・来場・契約、反響単価・契約単価など）は**反響日起算**です。「販促媒体別広告費」と同じ数字になります。
- **部署・店舗・担当者の歩留まり**（反響・来場・次アポ・契約）は**実績日起算**です。「店舗・担当別反響」と同じ数字になります。

> 注意：今月はまだ途中なので、前の月と比べる材料にはしていません。

## 結果を見る（左の「分析の一覧」）
- 実行中の分析には「実行中」、終わったものには「完了」、失敗したものには「失敗」の印が付きます
- 押すと右に出ます。実行中なら進み具合（何をしているか、何分たったか）が出ます
- 完了したレポートは、題の右の「HTMLをダウンロード」で1つのファイルとして保存できます。保存したファイルはブラウザで開け、メールで送ったり会議で配ったりできます
- その右の「共有」を押すと、レポートを開くURLが作られ、コピーされます。URLはダッシュボードにログインしている人だけが開けます。共有できるのは、実行した本人と管理者だけです（[[共有レポート]]）
- 一覧には、この画面を使える人全員の分析が並びます。ほかの人の分析も開けます（開くだけなら費用はかかりません）
- 削除できるのは、実行した本人と管理者だけです
- 失敗したときは理由が出ます。「この依頼文を左の欄に入れる」を押すと、同じ依頼文でやり直せます

「過去の定型分析」を開くと、以前のメニュー（反響推移・店舗別・媒体別）で保存した結果を読めます。

## 回数の上限
- 1人1日 **1回**まで（失敗も数えます。実行のたびに費用がかかるため）
- 自分の分析が実行中のあいだは、次の分析を始められません
- ほかの人の分析が混み合っているときは、少し待ってから実行してください

## 競合分析のレポートはどこへ行ったか
競合分析のレポートは、この画面から外しました。左のメニュー「他社動向」の「Claudeによる競合分析」で読めます（だれでも開けます）。

[[画面:Claudeによる競合分析]]

> 要確認：分析の結果は、会議資料に使う前に、もとの画面の数字と見比べてください。母数が少ない店舗・担当者の率は、たまたまの差であることがあります。
', 150, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-180.md：業務ガイドの使い方
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '業務ガイドの使い方';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('業務ガイドの使い方', 'common', '画面の使い方', 'このガイドの開き方と読み方。', '## 開き方
次の2か所の「業務ガイド」ボタンから開けます（注文営業・建売営業・中古リノベの方向け）。
- 右上のパネル（[[アクティブユーザー（右上のパネル）]]）
- トップ画面の4つのボタンの下

ガイドは**別のウインドウ**で開きます。作業中の画面と並べて読めます。何度押しても窓は1つで、中身が切り替わります。

## 左のメニューから探す
左のメニューのロゴの下に「業務ガイドを探す」の欄があります。記事のタイトルの一部（例：契約、来場）を入れると、合う記事が出ます。
- 出るのは、いま選んでいる事業の記事と「全事業共通」の記事です。事業の印と分類が付きます
- 記事を押すと、**ダッシュボードの右側（表や帳票の場所）**に記事が出ます。「× 閉じる」か Esc キーで閉じ、元の画面に戻ります
- 記事の青いボタン（「↗ 〜を開く」）を押すと、記事を閉じてその画面が開きます
- 緑の下線の言葉を押すと、同じ場所で別の記事に切り替わります
- 「別の窓で開く」を押すと、ガイドの窓でその記事を開きます（作業中の画面と並べて読みたいとき）
- 左のメニューで別の画面に移ると、記事は閉じます

> スマホでは、記事を押すとガイドの画面に移ります。

## 事業の切り替え
上の「注文営業」「建売営業」「中古リノベ」で、その事業の記事に切り替わります。はじめは、いま選んでいる事業の記事が出ます。全事業に関係する記事には「全事業共通」の印が付き、どの事業にも出ます。

## 読み方
- 左：記事の一覧（分類ごと）。上の検索欄で記事を探せます
- 中央：記事
- 右：記事の中の見出し。押すとそこまで移動します
- 緑の下線の言葉は、別の記事へのリンクです
- 青い「↗ 〜を開く」ボタンは、説明している画面を開くボタンです（下の「画面を開く」）

> 窓を狭くすると右の見出しは消え、左の一覧は「☰」ボタンで開きます。

## 画面を開く
記事の中の青いボタン（例：「↗ 顧客DBを開く」）を押すと、**ダッシュボードの窓**でその画面が開きます。ガイドの窓はそのまま残るので、読みながら操作できます。本文に画面の名前が出てくるところにも、名前のすぐ後ろに小さい「↗ 開く」ボタンが付いています（働きは同じです）。
- ダッシュボードの窓で、ほかの画面（お客様の編集など）を開いているときは、開く前に確認が出ます。「開く」を押すと、いまの画面は閉じるか、ほかの画面に切り替わります（保存していない内容は消えることがあります）
- 記事の事業と、ダッシュボードで選んでいる事業が違うときは、事業を切り替えて開きます（確認が出ます）
- ダッシュボードの窓を閉じていたときは、ダッシュボードを開き直してから開きます
- 灰色のボタンは、いまは開けない画面です（管理者だけの画面、PC でしか開けない画面など）

> 注意：確認で「開く」を押すと、**保存していない入力は消えることがあります。** 入力の途中なら、先に保存してください。

> ブラウザによっては、ダッシュボードの窓が前に出てこないことがあります。そのときは「ダッシュボードの窓で開きました」と出るので、ダッシュボードの窓に切り替えてください。
', 180, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-185.md：金利データ
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '金利データ';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('金利データ', 'common', '画面の使い方', '商圏内の金融機関の住宅ローン金利（プラン別）と、毎月の金利分析レポート。', '左のメニュー「数値管理」の「金利データ」。商圏内の金融機関の住宅ローン金利を、プランごとに見る画面です。毎月の分析レポートも読めます。

[[画面:金利データ]]

金利は毎月、各金融機関の公式サイトなどから集めたものです。資金計画書で使う金利（システム管理 → ローン情報更新）とは別のデータです。

## プラン別金利
- 右上の「対象月」で月を選びます。はじめは、いちばん新しい月が出ます
- 区分・金融機関・金利タイプ・固定期間・手数料の型・団信・確かさ・キーワードで絞り込めます。「前月から動いたものだけ」に印を付けると、金利が変わったプランだけになります
- 上の数字：プラン数、変動の最も低い金利、10年固定の最も低い金利、前月から上がった・下がったプランの数（どれも絞り込んだあとの数です）
- 表の見出しを押すと並べ替えができます。はじめは金利の低い順です
- **差**は前月からの変化です。赤は上がった、青は下がったプランです
- **引下げ幅**は、店頭金利から何%下がっているかです
- 金融機関名を押すと、出典のページが別のタブで開きます

> 注意：金利は最も条件の良い優遇後の値です。審査・物件・団信の種類で変わるため、お客様にお伝えする前に必ず公式サイトか窓口で確かめてください。

### 確かさ
- **公式**：金融機関の公式サイトの値です
- **計算**：店頭金利と引下げ幅から計算した値です
- **比較サイト**：比較サイトの値です。特に確認が必要です

## 分析レポート
「分析レポート」を押すと、選んだ月の金利分析レポートが出ます。改定で何が変わったか、変動金利のランキング、区分ごとの平均、10年固定やフラット35の動きなどがまとまっています。
- レポートの上のリンクを押すと、その項目まで移動します
- 同じ月にレポートが2つ以上あるときは「版」で選べます（はじめは最新の版です）

## 月のデータを登録する（管理者）
マスター権限の人には、画面の上に「月のデータを登録」の欄が出ます。
1. 毎月、Claude デスクトップが作った「plan_rates_年-月.csv」（プラン別金利）と「rate_analysis_年-月.html」（分析レポート）を用意する
2. 「プラン別金利（CSV）」「分析レポート（HTML）」でファイルを選ぶ（片方だけでも登録できます）。対象月はファイル名から自動で入ります
3. 「登録」を押す

- 同じ月のプラン別金利を登録し直すと、その月の分は丸ごと入れ替わります
- CSV に誤りのある行があると、何も登録しません（誤りのある行が表示されます）
- 同じ月のレポートを登録し直すと、新しい版として増えます

## 関係する記事
- [[業務ガイドの使い方]]
', 185, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-186.md：スタッフ編集・追加
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'スタッフ編集・追加';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('スタッフ編集・追加', 'common', '画面の使い方', '人事の名簿（年度・所属・店舗・役職・在籍の状態と、各画面に出すかどうかのスイッチ）を直す・足す画面。', '左のメニュー「システム管理」の「スタッフ編集・追加」。年度ごとの人事の名簿を直したり、新しい人を足したりする画面です。ここで決めた所属・店舗・スイッチで、反響一覧や全社報告用フォーマットなどに出る担当者が決まります。

[[画面:スタッフ編集・追加]]

> 注意：ここはログインの名簿とは別です。ここで人を足しても、その人は Dashboard にログインできません。ログインできるようにするときは [[権限編集]] で別に作ってください。

## 見方
- 開いたときは、**今年度**の人だけが出ます。上の年度を変えると、その年度の人が出ます
- 所属・役職・店舗・ステータス（在籍・休職・退職）で絞れます。選ぶとすぐに出し直します
- 並びは ID の順です。ID の無い人はそのあとに出ます
- 表は、はじめに**30名**だけ読みます。表の下までスクロールすると、次の30名を読みます（2026年11月30日の版から。開くのが速くなりました）
- 表の上に、絞り込んだ人数が出ます

> 注意：選んだ年度・所属・役職・店舗・ステータスは、ブラウザの上に出ているアドレス（URL）に残ります。再読み込みしても、アドレスを送っても、同じ条件で開きます。

## 直す
- 年度・役職・ステータス・所属・店舗は、選んだときに保存されます
- 反響一覧・店舗担当別反響・全社報告フォーマット・併売店スタッフ・土地新着ネット・インサイドセールスのスイッチは、押したときに保存されます
- 直した人は、条件に合わなくなっても、出し直すまでその場に残ります

## 足す
1. 右上の「新規追加」を押すと、表のいちばん上に入力の行が出ます
2. ID・年度・氏名・役職・ステータス・所属・店舗を入れ、スイッチを選びます（所属と店舗は必ず選んでください）
3. 「登録する」を押すと保存され、表を読み直します

> 注意：氏名を打つと、ログインの名簿にある名前が候補に出ます。押すと入ります。

## 関係する記事
- [[権限編集]]
- [[店舗編集]]
- [[左のメニュー]]
', 186, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-187.md：権限編集
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '権限編集';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('権限編集', 'common', '画面の使い方', 'Dashboard にログインできる人（氏名・権限・担当事業・メールアドレス）を直す・作る画面。', '左のメニュー「システム管理」の「権限編集」。Dashboard にログインできる人の名簿です。権限（開発者権限・ブランド管理者・マネージャー・一般など）と、担当事業（注文・建売・中古・不動産企画係・全事業）を決めます。

[[画面:権限編集]]

> 注意：見られるのは管理者とブランド管理者だけです。直したり作ったりできるのは管理者だけです。

> 注意：ここは人事の名簿とは別です。ここでログインできるようにしても、人事の名簿には載りません。人事の名簿は [[スタッフ編集・追加]] で直してください。

## 見方
- 権限の順（開発者権限 → ブランド管理者 → マネージャー → 一般 → コンサル → それ以外）に並びます
- 表は、はじめに**30名**だけ読みます。表の下までスクロールすると、次の30名を読みます（2026年11月30日の版から。開くのが速くなりました）
- 「総アクセス時間」は、その30名の分を一緒に読みます。はじめて開いたときは、少し時間がかかることがあります
- 担当事業が空の人は赤で出ます。その人はどの事業の画面にも入れません

## 直す
- 氏名・メールアドレス・パスワードは、入れて欄の外を押すか Enter で保存されます（Esc で取り消し）
- 権限・担当事業は、選んだときに保存されます
- 権限を変えた人は、出し直すまでその場に残ります（並びは読み直したときに変わります）

> 注意：パスワードは画面に出ません。入れたときだけ保存されます。

## 作る
1. 右上の「新規追加」を押すと、表のいちばん上に入力の行が出ます
2. 氏名・権限・担当事業・ログイン用メールアドレスを入れます（担当事業は必ず選んでください）
3. 「登録する」を押すと作られ、表を読み直します

> 注意：同じメールアドレスは登録できません。

## 関係する記事
- [[スタッフ編集・追加]]
- [[セキュリティログ]]
- [[左のメニュー]]
', 187, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-188.md：店舗編集
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '店舗編集';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('店舗編集', 'common', '画面の使い方', '店舗の名簿（ブランド・店舗名・事業部・課・エリアと、各画面に出すかどうかのスイッチ）を直す・足す画面。', '左のメニュー「システム管理」の「店舗編集」。店舗の名簿を直したり、新しい店舗を足したりする画面です。ここで決めた店舗名・事業部・スイッチで、反響一覧の店舗の選択肢や、全社報告用フォーマットに出る店舗が決まります。

[[画面:店舗編集]]

## 見方
- 表は、はじめに**30店舗**だけ読みます。表の下までスクロールすると、次の30店舗を読みます（2026年11月30日の版から）
- 表の上に、店舗の数が出ます

## 直す
- ブランド・店舗名・事業部・セクション（課）・エリアは、入れて欄の外を押すと保存されます
- 反響一覧・全社報告用フォーマット・併売店舗のスイッチは、押したときに保存されます

> 要確認：店舗名を変えると、これまでの反響や顧客の店舗の名前とつながらなくなることがあります。変える前に、システムの担当者に相談してください。

## 足す
1. 右上の「新規店舗追加」を押すと、表のいちばん上に入力の行が出ます
2. ブランド・店舗名などを入れ、スイッチを選びます（店舗名は必ず入れてください）
3. 「店舗を登録」を押すと保存され、表を読み直します

## 関係する記事
- [[スタッフ編集・追加]]
- [[左のメニュー]]
', 188, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-192.md：集客イベントの反響一覧
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '集客イベントの反響一覧';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('集客イベントの反響一覧', 'common', '画面の使い方', '集客イベントの予約・来場者を1つの一覧で見て、受付の記録を付けたり、顧客DBに取り込んだりする画面。', '左のメニュー「顧客管理」の「集客イベント」。イベントのホームページのフォーム、[[イベントのフォーム作成]] で作ったフォーム、受付での手入力から届いた予約が、1つの一覧に並びます。

[[画面:集客イベントの反響一覧]]

## 見方
- いちばん上に、いま出ている件数と全部の件数が出ます
- その下の枠で絞り込みます。並びは「イベント・店舗・来場予定日・来場予定時間・来場状況」です。「リロード」で最新の予約を読み直します
- 下へスクロールしても、見出しと絞り込みの枠は上に残ります
- イベントを選ぶと、日付ごとの予約数・来場予定時間・相談内容・検討内容の集計が、一覧の上に出ます
- 行の色：青は顧客DBに取り込み済み、水色は賃貸、黄色は持ち家、緑は住宅相談・資金相談などの相談の意向がある方です
- 「建築予定地」の列は、フォーム作成で作ったフォームで建築予定地を聞いたときだけ入ります

## 書き換えられる欄
お名前・電話番号・メールアドレス・チェックイン・チェックアウト・担当スタッフ・備考欄だけが書き換えられます。欄の外を押すと保存されます。それ以外の欄は、お客様が入力した内容のまま残します。

## 顧客DBに取り込む
1列目の回る矢印を押し、担当店舗と担当営業を選んで「同期する」を押します。取り込むと「同期済み」になり、行が青くなります。
- 建築予定地が入っている予約は、建築予定地を顧客DBの「建築予定地」に入れます。入っていない予約は、今までどおり希望エリアを入れます

> 注意：以前あった「特設URLはこちら」のボタンはなくなりました。フォームの URL は [[イベントのフォーム作成]] で確かめてください。

## 関係する記事
- [[イベントのフォーム作成]]
- [[集客サマリー]]
', 192, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-193.md：イベントのフォーム作成
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'イベントのフォーム作成';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('イベントのフォーム作成', 'common', '画面の使い方', 'イベントの予約フォームを作り、お客様に配る URL を出す画面。申し込みは集客イベントの反響一覧に入る。', '左のメニュー「イベント管理」の「集客イベント」。イベントの予約フォームを作ると、「https://khg-marketing.info/form/番号/」の URL ができます。この URL をチラシの QR コードや SNS などで配ると、お客様がスマホから申し込めます。

[[画面:イベントのフォーム作成]]

## 作り方
1. 「新しいフォームを作る」を押します
2. イベントを決めます
   - 「イベントカレンダーから選ぶ」：イベントカレンダーの全社イベント（表示中のもの）から選びます。開始日の新しい順に並びます
   - 「新しく追加する」：開始日・終了日・イベント名を入れます。保存すると、イベントカレンダーにも全社イベントとして入ります
   - 反響一覧には「2026-12-05_UMK住まい博in都城」のように、開始日の付いた名前で出ます。[[集客サマリー]] にも、この名前で予約の数が入ります
   - イベントカレンダーのイベントの「URL」が空のときは、フォームの URL が入ります
3. 「反響の通知先（To）」に、申し込みを知らせるメールアドレスを入れます。最初から mkt@kh-house.jp が入っています。複数のときはカンマ（,）で区切ります。Cc も同じように入れられます
4. 「フォームで聞く項目」で、項目ごとに「聞く」「必須」を選びます
   - 氏名（漢字）・携帯電話・メールアドレスは、いつも聞きます（必須）
   - 「聞く」を外した項目は、フォームに出ません。たとえば建築予定地を聞く必要のないイベントでは外します
5. 「保存する」を押すと番号が付き、URL が出ます。「URL をコピー」でコピーできます

## フォームで聞ける項目
氏名（漢字）・氏名（ふりがな）・携帯電話・メールアドレス・郵便番号・住所（番地まで）・建物名・お申し込みのきっかけ（SNS広告・チラシ・紹介・看板・インターネット検索・YouTube）・希望エリア・参加人数（大人・お子様）・ご自宅の状況（持ち家・賃貸）・建築予定地・備考です。
- 郵便番号を入れて「住所を検索」を押すと、住所が自動で入ります

フォームのいちばん上には、イベント名と開催日（開始日〜終了日）が出ます。

## 申し込みがあったら
- 申し込みは [[集客イベントの反響一覧]] に入ります。イベント名で絞り込むと、そのフォームの申し込みだけが出ます
- 通知先（To・Cc）に、申し込みの内容がメールで届きます
- 申し込んだお客様には、入力した内容の控えがメールで届きます

## 直す・止める
一覧の「編集」で、イベント・通知先・聞く項目を直せます。URL（番号）は変わりません。
- 2026年11月25日に作ったフォームは、イベントカレンダーと結び付いていません。編集を開くと「選び直してください」と出るので、イベントカレンダーから選んで保存してください
- 受付をやめるときは、「受付中」のチェックを外して保存します。フォームを開いても「このイベントの受付は終了しました」と出ます
- フォームは消せません（配った URL を開いた人が困らないようにするためです）

> 注意：イベントを選び直すと、それより後の申し込みは新しい名前で反響一覧に入ります。すでに入った申し込みの名前は変わりません。イベントカレンダーでイベント名や開始日を直したときも、フォームを編集して選び直すまで反響一覧の名前は前のままです。

> 要確認：通知先のメールアドレスは、店舗・担当で決まっている宛先を使ってください。

## 関係する記事
- [[集客イベントの反響一覧]]
- [[集客サマリー]]
', 193, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-195.md：セキュリティログ
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'セキュリティログ';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('セキュリティログ', 'common', '画面の使い方', 'ログイン・ログアウトと、失敗・エラーの記録を見て、不審なアクセスを見つける画面（管理者だけ）。', '左のメニュー「システム管理」の「セキュリティログ」（管理者だけ）。Dashboard へのログイン・ログアウトと、失敗やエラーの記録を見る画面です。ロボットや不審なアクセスがないかを確かめるために使います。

[[画面:セキュリティログ]]

> 注意：記録しているのは、ログイン・ログアウトと、失敗・エラーだけです。ふだんの操作（画面を開く・保存する）は記録していません。

## 記録される種類
- **ログイン**：ログインした
- **ログイン失敗**：Google の確認に失敗した、またはスタッフの名簿にないアカウントで入ろうとした
- **ログアウト**：右上のパネルからログアウトした（[[アクティブユーザー（右上のパネル）]]）
- **認証の失敗**：ログインしていない、または期限の切れた状態で操作しようとした
- **権限で拒否**：見られない画面・できない操作をしようとした
- **不正な要求・存在しない処理**：Dashboard に無い処理を呼ぼうとした（ロボットが中を探るときによく出ます）
- **サーバーエラー・② に届かない**：サーバー側で問題が起きた
- **トークン無し（通した）**：ログインの確認なしで Dashboard の処理が呼ばれた。今は止めずに通して、記録だけしています（2026年11月から）

同じ人・同じ接続元からの失敗が1分のうちに続いたときは、1行にまとめて「×件数」で出します。

> 注意：お客様の情報を返す処理（顧客DB・反響一覧・キャンセル集計など）は、2026年11月から、ログインしていないと使えません（「認証の失敗」と記録されます）。それ以外の処理も、あとの版でログインを必須にします。その前に「トークン無し（通した）」の記録を見て、ほかのシステムからの取り込みなど、止めてはいけない呼び出しを洗い出します。

## 見方
1. 上の「期間」を選びます（はじめは直近7日）。必要なら「種類」「IP」「キーワード」（人・処理・画面・内容）で絞り、「表示」を押します
2. 上の数字で、期間の中の件数を見ます。赤い数字（ログイン失敗・サーバーエラー・要注意の IP）が多いときは中身を確かめます
3. 「要注意の IP」の赤い札を押すと、その接続元の記録だけになります。表の IP を押しても同じです
   - 札は、はじめは**10個まで**出します。失敗の連打・存在しない処理の連打・ログイン失敗の接続元が先で、User-Agent だけの理由の接続元はあとに並びます
   - 残りは「**残り N件を表示**」で開き、「閉じる」で戻ります
4. 「要注意の IP だけ」に印を付けると、目印の付いた接続元の行だけになります
5. 表は、はじめに**30行**だけ読みます。表の下までスクロールすると、次の30行を読みます。見出しを押して並べ替えたり、絞り直したりすると、先頭の30行から読み直します（2026年11月30日の版から。開くのが速くなりました）

> 注意：選んだ期間・種類・並べ替えは、ブラウザの上に出ているアドレス（URL）に残ります。再読み込みしても、アドレスを送っても、同じ条件で開きます。

> 注意：表に出るのは、新しい順に2,000行までです。それより多いときは表の上に案内が出るので、期間を短くするか、種類・IP で絞ってください。

## 要注意の目印
次のどれかに当てはまる接続元（IP）には、赤い「要注意」の札が付きます。
- 1分のうちに失敗が30回以上
- 5分のうちにログインの失敗が5回以上
- 1時間のうちに、存在しない処理を10回以上呼んだ
- ブラウザではなくツール（プログラム）からのアクセス、またはブラウザの名前が空

> 会社の回線から使うと、社員がみな同じ IP に見えることがあります。「要注意」が付いても、人の欄と内容を見て、社員の操作ではないかを先に確かめてください。

> 要確認：社外からの不審なアクセスが続いているときの連絡先と対応（IP の遮断など）は、社内のルールを確かめてください。

## 記録の保存期間
記録は180日たつと消えます。
', 195, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-196.md：予算テーブル
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '予算テーブル';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('予算テーブル', 'common', '画面の使い方', '登録されている広告費を一覧で確かめ、CSV で広告費をまとめて追加する画面（管理者・ブランド管理者だけ）。', '左のメニュー「システム管理」の「予算テーブル」（管理者・ブランド管理者だけ）。Dashboard に登録されている広告費を一覧で確かめ、CSV で広告費をまとめて追加する画面です。ここに入っている広告費が、[[販促媒体別広告費]]・[[店舗別広告費]] などの数字の元になります。

[[画面:予算テーブル]]

## 見方
1. 上の「期間」を選んで「表示」を押します（はじめは今月を含む直近3か月）
2. 「事業」「区分」「媒体」「店舗」は、選ぶとすぐに絞り込みます。「キーワード」は内容・請求先・詳細・営業課から探します。入れたら「表示」を押します
3. 上の数字は、絞り込んだ広告費の合計と、そのうちの MKT・PR の合計です
4. 表の見出しを押すと並べ替えができます。表だけがスクロールし、上の絞り込みはそのまま残ります

> 注意：一度に表に出すのは3,000行までです。それより多いときは黄色い枠が出ます。上の合計は、表に出ていない行も含めた数字です。

## 広告費を CSV で追加する
1. 右上の「広告費の登録」を押します
2. 初めてのときは「見本の CSV を保存」を押し、見本と同じ見出しで CSV を作ります
3. 「ファイルを選択」で CSV を選びます。まず中身だけを確かめ、行数・合計・期間などが出ます（この時点ではまだ登録されません）
4. 内容がよければ「登録」を押し、確認の画面で「OK」を押します

- 1行でも誤りがあると、何も登録しません。誤りのある行と理由が赤い枠に出るので、CSV を直して選び直してください
- 請求先に「フルキャスト(派遣スタッフ)」のように括弧書きがあると、括弧の中は「詳細」に分けて登録します

> 注意：**同じ CSV を2回登録すると、広告費が2重になります。** 確かめた結果の「同じ内容がすでにある行」が0でないときは、本当に追加してよいかを確かめてから登録してください。

> 注意：この画面では、登録した行の修正や削除はできません。イベントの広告費は [[イベントの広告費入力]] で直せます。

## CSV の見出し
見本の CSV と同じ見出しにします。
- **budget_period**：月（例 2026/11/01）
- **shop**：店舗
- **medium**：媒体
- **budget_value**：金額（整数。マイナスも可）
- **note**：内容
- **company**：請求先
- **remarks**：詳細（無くても可）
- **response_medium**：反響媒体なら 1、そうでなければ 0
- **category**：MKT か PR
- **section**：注文は order、建売は spec、中古は use
- **order_section**：営業課

> 要確認：どの費用を MKT・PR にするか、どの媒体名を使うかは、社内のルールを確かめてください。媒体名が今までと違うと、別の媒体として集計されます。

## 関係する記事
- [[イベントの広告費入力]]
- [[販促媒体別広告費]]
- [[店舗別広告費]]
- [[左のメニュー]]
', 196, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-197.md：イベントの広告費入力
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'イベントの広告費入力';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('イベントの広告費入力', 'common', '画面の使い方', '集客イベントの広告費を登録・修正する画面（請求先・詳細の入れ方）。', '左のメニュー「システム管理」の「集客イベント広告費」。集客イベントの広告費を登録し、登録済みの広告費を直す画面です。集客サマリーの右上の「広告費入力」からも開けます。

[[画面:イベントの広告費入力]]

## 登録する
1. いちばん上の「新規」の行に、開催月・イベント名・費用・該当店舗・請求先・詳細を入れます
2. 右端の「登録」を押します

- 費用は、選んだ店舗の数で分けて、店舗ごとに登録します（1円未満は切り上げ）
- 登録した行は、すぐ下に追加されます

## 請求先と詳細
- **請求先**：お金を払う相手（例：フルキャスト）
- **詳細**：何の費用かのメモ（例：派遣スタッフ）。空でもかまいません

> 以前は「フルキャスト(派遣スタッフ)」のように、請求先の括弧の中にメモを書いていました。2026年11月から、括弧の中は「詳細」の欄に分けて入っています。これからは請求先に括弧を書かず、「詳細」に入れてください。

## 直す
- 2行目からが登録済みの広告費です（新しい順）。直したい欄を書き換えて、右端の「修正」を押します
- 消す機能はありません。間違えて登録したときは、費用を 0 にして「修正」を押してください

> 注意：同じ内容で「登録」を2回押すと、2組登録されます。

## 関係する記事
- [[予算テーブル]]
- [[左のメニュー]]
', 197, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-198.md：ポータル連携ログ
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'ポータル連携ログ';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('ポータル連携ログ', 'common', '画面の使い方', 'ポータルの反響・集計・いえらぶの物件などの自動取り込みが、成功したか・失敗したか（理由つき）を見る画面（管理者だけ）。', '左のメニュー「システム管理」の「ポータル連携ログ」（管理者だけ）。ポータルの反響・集計、いえらぶの物件、Google クチコミなどを自動で取り込む仕組みの、実行の記録を見る画面です。取り込みが止まっていないかを確かめるために使います。

[[画面:ポータル連携ログ]]

> 2026年11月13日に、名前を「同期の実行結果」から「ポータル連携ログ」に変えました。中身と使い方は変わっていません。

> 2026年11月から、失敗のお知らせメールは送らなくなりました。失敗は、この画面で確かめてください。

## 見方
- 上のカードに、期間の中の実行の回数と、成功・一部失敗・失敗の数が出ます
- 「**24時間以上成功していないタスク**」は、取り込みが止まっている可能性のあるものの数です。0 でないときは、下の表で確かめてください

### タスクごとの最新
取り込みの種類（タスク）ごとに、いちばん新しい結果と、**最後に成功した日時**が出ます。
- 最後の成功が24時間以上前のもの・記録が無いものは**赤**で、上に並びます
- 「7日の失敗」は、直近7日の一部失敗・失敗の回数です
- タスクの名前を押すと、そのタスクの履歴だけが下に出ます

### 履歴
1回の実行が1行です。期間・タスク・状態で絞れます。見出しを押すと並べ替えられます。
- **成功**：最後まで動き、失敗はありませんでした
- **一部失敗**：最後まで動きましたが、途中で失敗がありました（例：いえらぶの3店舗のうち、1店舗の物件が取れなかった）
- **失敗**：途中で止まりました（例：ログインできなかった）
- 失敗があった行は「**理由を見る**」を押すと、理由の全文が開きます
- 履歴は、はじめに**30行**だけ読みます。表の下までスクロールすると、次の30行を読みます。並べ替えたり絞り直したりすると、先頭の30行から読み直します（2026年11月30日の版から。開くのが速くなりました）

> 注意：選んだ期間・タスク・状態・並べ替えは、ブラウザの上に出ているアドレス（URL）に残ります。再読み込みしても、アドレスを送っても、同じ条件で開きます。

> 注意：記録は180日分です。それより古いものは自動で消えます。

> 要確認：失敗が続くときは、理由を開いて、システムの担当者に伝えてください。ポータルのパスワードの変更や、ポータル側の画面の変更で止まることがあります。

## 関係する記事
- [[セキュリティログ]]
- [[アクセス記録]]
', 198, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-199.md：集客サマリー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '集客サマリー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('集客サマリー', 'common', '画面の使い方', '全社の集客イベントごとに、反響から契約までの数と総予算、1件あたりの広告費を並べて比べる画面。', '左のメニュー「数値管理」の「集客イベント」。全社の集客イベントごとに、反響数・有効名簿数・店舗来場者数・次アポ数・契約者数と、総予算を1行に並べます。イベントの費用対効果を比べるときに使います。

[[画面:集客サマリー]]

## 見方
- 1行が1つのイベントです。イベントカレンダーで「全社」かつ公開中のイベントが出ます
- 見出しを押すと並べ替えられます（もう一度押すと逆の順）
- 各数字の下の小さな金額は、**その数字1件あたりの広告費**（総予算 ÷ 件数。切り上げ）です。同じ列の中で安いほど緑、高いほど赤になります
- 総予算が未登録・件数が0件のときは「-」です

## 総予算
「反響数」の右の「**総予算**」は、そのイベントにかかった広告費の合計です。
- 金額を押すと、予算の明細が開きます
  - 上に**請求先ごとの合計**（金額の多い順）が出ます。どこにいくら払ったかが一目で分かります
  - 表は、期間・店舗・請求先・詳細・金額と、最後に合計です。「詳細」は、広告費入力の「詳細」の欄に入れた内容です
- 明細と合計は、広告費入力の「**イベント名**」が、このイベント名と**完全に一致する**行です。1文字でも違う行は入りません
- マイナスの行は、返金・修正の伝票です（赤で出ます）

> 注意：総予算が「-」や少なすぎるときは、広告費入力の「イベント名」が、このイベント名と同じかを確かめてください。[[イベントの広告費入力]] から登録すると、イベント名で入ります。

## 顧客を見る
有効名簿数・店舗来場者数・次アポ数・契約者数は、1以上の数字を押すと、該当の顧客の一覧が開きます。一覧のお客様名を押すと、顧客詳細が開きます。

## 関係する記事
- [[イベントの広告費入力]]
', 199, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-200.md：アクセス解析
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'アクセス解析';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('アクセス解析', 'common', '画面の使い方', '各ブランドサイトのタグの発行と、着地ページ・流入元・Meta 広告・広告の業者ごとのアクセスと CV の解析。', '左のメニュー「数値管理」の「アクセス解析」（管理者だけ。以前の名前は「トラッキング設定」）。各ブランドサイトに入れる**タグ**を発行し、サイトに来た人と反響（CV）のつながりを解析する画面です。

[[画面:アクセス解析]]

## タグがすること
- サイトを見た人**全員**に、**顧客ID**を振ります（同じブラウザなら、日をまたいでも同じID）
- 広告（Google・Meta・Yahoo!）や、utm の付いたURLから来たときは、その情報を覚えます。**フォームの無いLPに着地しても**消えません
- フォームから問い合わせると、顧客IDと広告の情報が、反響と一緒に届きます
- 反響一覧（注文営業）の「流入」から、その人がいつ・どの広告から来たかを見られます（[[反響一覧]]）
- 見たページを1ページずつ記録します。反響になった人と、有効名簿になった人の記録は、ずっと残します（それ以外の人の古い記録は、件数が多くなったら消します）

> 注意：顧客IDは**サイト（ドメイン）ごと**です。kh-house.jp と day-just-house.com では別のIDになります。

## サイトを登録する
1. 「サイトを登録」を押す
2. サイト名・ブランドを入れる
3. 「許可するオリジン」に、タグを貼るサイトの **https://ドメイン** を入れる（例：https://kh-house.jp。/ 以降は不要。www の有り無しが両方あるなら2行）
4. 「保存する」→ そのサイトのタグが開きます

## タグを入れる
「タグ」を押すと、2種類のタグが出ます。サイトに合わせて**どちらか一方だけ**を使います。

- **GTM（Googleタグマネージャー）を使っているサイト**：「GTM 用」をコピーし、GTM で新しいタグ（カスタム HTML）に貼ります。トリガーは「All Pages」にして、公開します
- **GTM を使っていないサイト**：「フッター用」をコピーし、サイトの**すべてのページ**のフッターに**1回だけ**貼ります。WordPress の場合は、WPCode の Footer 欄、またはテーマのフッターに貼ります
- 入れたあと、広告のURL（例：?utm_source=test）でサイトを開くと、「期間の着地」「最後の着地」が増えます

> 注意：GTM に「フッター用」を貼っても動きません（GTM が中身を作り直すときに、サイトを見分ける情報が消えるため）。GTM には必ず「GTM 用」を使ってください。

> 注意：GTM とフッターの両方に入れると、着地が2回記録されます。GTM に切り替えたら、フッターのタグは外してください。

> 注意：LP がサイトと別の仕組み（単体のページなど）で作られていて、GTM もフッターも入っていない場合は、その LP にも入れてください。LP とフォームのドメインが違うと、広告の情報と顧客IDはフォームまで届きません。

> 注意：ここに無いドメインからの記録は保存しません。ドメインを変えたら「直す」で許可するオリジンも直してください。

## 期間
画面の上の「**期間**」で、数える期間を選びます。
- 開いたときは、**今日を含む直近7日**（6日前〜今日）です
- 始めの日・終わりの日を選ぶか、「直近7日」「直近30日」「直近92日」のボタンを押します
- 期間を変えると、一覧と開いているサマリーをその期間で数え直します。サマリーから開く詳細と店舗別の歩留まりも、同じ期間です
- 選べるのは**92日まで**です。長く選ぶと、終わりの日から92日に切ります。期間が長いほど、表示に時間がかかります

## CV の数え方
- **完了ページを登録したサイト**は、お客様が申し込みの**完了ページを開いたこと**を CV と数えます（国分ハウジング・DAY JUST HOUSE・かえるホームは登録済み）。会員登録のように、これまで反響と結びつかなかった CV も入ります
- 同じ人が同じ種類の完了ページを開き直したときは、30分以内か同じ日なら1件です（再読み込みや「戻る」で増えません）
- **完了ページを登録していないサイト**は、今までどおり、届いた反響のうち問い合わせの日までにそのサイトに来ていた人の数です
- 完了ページは、サイトの「**直す**」の「完了ページ」の欄に、1行に1つ「**パスの先頭　CV の種類**」の形で入れます。例：「/event_ok/ 来場予約」「/member_ok/ 会員登録」。上から順に見て、最初に当てはまった種類にします
- 欄を空にすると、そのサイトは今までの数え方に戻ります

> 要確認：完了ページの URL がサイトの改修で変わると、CV が0件になります。サイトを直したときは、完了ページの欄も確かめてください。

## 一覧の見方
- **期間の着地**：期間に広告から来た訪問の数です
- **期間のCV**：期間の CV です（数え方は上のとおり。広告以外から来た人も含みます）。完了ページで数えるサイトには「完了ページで数える」と出ます
- 1人の人が複数のサイトに来ていれば、それぞれのサイトで1件と数えます
- 「再読み込み」を押すと、一覧と開いているサマリーを最新にします

## サイトのサマリー
サイト名を押すと、その行の下にサマリーが開きます。もう一度押すと閉じます。ほかのサイトのサマリーとは別に開け閉めできます。
- 上の数字：期間の**PV**（広告以外も含む）、そのうち**広告から**の分、**CV**、**CV率**（CV ÷ PV）
- 完了ページで数えるサイトは、その下に **CV の種類別**の件数（来場予約・会員登録など）が出ます
- 「**着地ページ**」「**流入元**」のタブで、表の軸を切り替えます
- 表の見出しを押すと並べ替えができます
- 「着地ページ」の表では、ページのアドレスを押すと、そのページが別のタブで開きます
- 流入元は、広告の utm_source（例：meta、google）か、広告以外なら「organic/google」（自然検索）「social/instagram」（SNS）「referral/ドメイン」（他のサイト）「direct」（直接）です
- CV は、CV までに**一度でも来た**着地ページ・流入元の**すべて**に1件ずつ付けます。例：広告から着地ページ A に来て離れ、3日後に検索から着地ページ B に来て問い合わせた人は、A にも B にも、広告にも検索にも1件ずつ付きます
- そのため、表の CV を足すと、上の「CV」より多くなります。同じ人が同じページに何回来ても、そのページには1件です
- 訪問が期間より前なら、PV 0 の行に CV だけが出ます

> 注意：ここでの PV は、1回の訪問（30分以内のページの移動はまとめて1回）を1件と数えています。ページが見られた回数そのものではないので、Google アナリティクスの PV より少なく出ます。

## 割合の帯グラフ
サマリーの表の上に、項目ごとの割合を帯グラフで出します。
- 「**PV**」「**CV**」のボタンで切り替えます。多い順に8つまで色分けし、残りは「その他」にまとめます
- 帯の下に、項目ごとの件数と割合が出ます

## 業者別（流入元のとき）
**国分ハウジング**・**DAY JUST HOUSE**・**かえるホーム** のサイトの「流入元」のタブでは、3つ目のボタン「**業者別**」が出ます。広告の運用を頼んでいる業者ごとの割合です（ほかのブランドのサイトには出ません）。
- 数えるのは **2026年10月22日以降の Google リスティング広告**から来た訪問だけです。Google のディスプレイ広告・Yahoo!・Meta などの広告と、広告以外の訪問は入りません
- 広告のキャンペーン名か媒体に「_pt2」が入っていれば **Bander**、それ以外（「_pt1」が入っている、またはどちらも入っていない）は **PURE GROWTH** の広告として数えます
- PV と CV の帯を2本出します。割合は、Google リスティング広告から来た分だけを合計にして出します。CV は、最後の訪問が Google リスティング広告だったものだけです
- 社名を押すと、その業者の**店舗別の歩留まり**が開きます

### 店舗別の歩留まり
- 1行目は**ブランド総計**、その下に店舗ごとの **CV・来場数・次アポ数・契約数** です。数の横の小さい数字は、CV に対する割合です
- 見出しを押すと店舗の行を並べ替えます（総計は先頭のまま）
- 完了ページで数えるサイトは、期間の **CV** のうち、CV までに、このサイトへその業者の Google リスティング広告から**一度でも**来ていたものを数えます（2026年10月22日以降）。その下に **CV の種類別**の表も出ます
- 来場・次アポ・契約は、CV と結びついた反響の顧客で数えます。会員登録など反響と結びつかない CV は「（反響と結びつかない CV）」の行に入り、来場以降は数えません
- 完了ページを登録していないサイトは、反響取得日が期間の顧客のうち、問い合わせの日までに、このサイトへその業者の広告から一度でも来ていた人を数えます（見出しは「総反響」）
- 来場＝初回面談以降の日付あり、次アポ＝事前審査・第二面談・契約の日付あり、契約＝契約済み。重複は来場以降を数えません

> 注意：業者別の帯グラフの CV は「最後の訪問」で数えますが、歩留まりは「一度でも来ていれば」数えます。数え方が違うので、件数は一致しません。

> 注意：広告費が入力できるようになったら、総計の行に KPI 単価（1件あたりの広告費）を出す予定です。

## 詳細（着地ページ・流入元を押すと開く）
サマリーの表で、着地ページや流入元の文字を押すと、大きい画面で詳細が開きます。着地ページの右の小さいアイコンを押すと、そのページが別のタブで開きます。
- 上の数字：PV、閲覧回数（着地ページのとき。ページが開かれた回数）、広告からの分、訪問者の人数、2回以上来た人、CV と CV率
- **日別の PV と CV**：棒が PV、オレンジの丸が CV の件数です
- **ページの前後**（着地ページのとき）：このページの前に見ていたページと、次に見たページです。どこから入って、どこへ進んだかが分かります
- **流入元別**（着地ページのとき）／**着地ページ別**（流入元のとき）
- **端末**（スマホ・PC・タブレット）と**時間帯**
- **CV**：CV までに、このページ（流入元）に一度でも来た人の CV です。日付（完了ページで数えるサイトは時刻と CV の種類も）・反響媒体・キャンペーン・店舗だけを出します（お名前などは出しません）。反響媒体・店舗は、反響と結びついた CV だけに出ます
- 流入元別・着地ページ別・広告別の CV は、その人がこのページ（流入元）に来たときの流入元・着地ページ・広告のすべてに1件ずつ付けます

> 注意：ページの前後と閲覧回数は、閲覧の記録を始めた日（v2.2.203 を出した日）からの分だけです。

## Meta 広告
流入元が meta・Facebook/Instagram などのときと、Meta 広告から来た人がいる着地ページでは、詳細に「Meta 広告」の表が出ます。
- 広告ごとに、画像・広告名・キャンペーン・**費用**・**表示**・**クリック**・CTR・**着地**・**CV**・**CPA**（費用 ÷ CV）を出します。見出しを押すと並べ替えができます
- 費用・表示・クリックは Meta の数字です。6時間ごとに自動で取り込みます。今すぐ取り込みたいときは、画面の上の「Meta から取り込む」を押し、数分たってから「再読み込み」を押します
- 着地・CV はサイトの記録です。Meta 広告の URL パラメータに広告ID（utm_content）が入っているので、広告ごとに結びつきます

> 注意：Meta のクリックとサイトの着地は一致しません。広告ブロッカーを使っている人や、ページが表示される前に戻った人がいるためです。

> 注意：広告の画像は数日で見られなくなることがあります。取り込み直すと戻ります。

## 見学クラウド（ie-miru）
見学クラウドの予約にも、顧客IDと広告の情報が付きます。
- 見学クラウドも1つのサイトとして登録します（許可するオリジンは https://www.ie-miru.jp）。タグは「GTM 用」を、見学クラウドに入っている GTM に入れます
- 自社のサイトから見学クラウドへのリンクを押すと、そのとき顧客IDと広告の情報がリンクに付きます。見学クラウドでもそのまま同じ顧客IDになります。見学クラウドから自社のサイトへ戻るリンクも同じです
- 予約の完了画面で、顧客IDと広告の情報が予約と一緒に届きます
- 自社のサイトから来た人の着地は、自社のサイト側で記録済みなので、見学クラウドでは数えません。広告から見学クラウドに直接来た人は、見学クラウドの着地として数えます

> 注意：GTM の中で、タグごとに動くサイトを分けてください（自社のサイト用のタグは自社のサイトだけ、見学クラウド用のタグは見学クラウドだけ）。分けないと、別のサイトのタグが動いてしまいます。

## 自社のフォームでないサイト（かえるホーム）
かえるホームのサイトは、問い合わせのフォームを制作会社が作っていて、顧客IDをフォームに載せられません。そこで、別のタグで問い合わせを反響に結びつけます。
- サイトのブランドを「かえるホーム」にして登録すると、「タグ」に3つ目の「**CV 用**」が出ます
- 「GTM 用」と「CV 用」の**両方**を、サイトの GTM に入れます（どちらもトリガーは「All Pages」）
- お客様がフォームで「確認画面へ」を押すと、入力したメールアドレスと電話番号を**読めない形（暗号のような文字列）**に変えて送ります。メールアドレスや電話番号そのものは送りません
- 反響が届くと、5分ごとに同じ方法で変えた反響のメールアドレス・電話番号と比べ、一致したら反響とサイトの閲覧を結びつけます。結びついた反響は、上の CV にも入ります
- 一覧の CV の下に「**フォーム送信 ○件（結びつき ○件）**」が出ます

> 注意：フォーム送信があるのに結びつきが増えないときは、フォームの入力欄の名前が変わった、反響が届いていない、などが考えられます。システムの担当者に知らせてください。

> 注意：確認画面で止めた人の分は、反響が来ないので結びつきません。14日たったら消えます。

## 止める
- 「直す」で「有効」を外すと、記録を止めます。タグを貼ったままでもサイトの表示やフォームには影響しません
- サイトは消せません（記録が残るため）

> 要確認：顧客IDはお客様のブラウザに保存します。公開する前に、プライバシーポリシーへ利用目的を書く必要があります。担当者に確認してください。

## 関係する記事
- [[反響一覧]]
', 200, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-201.md：アクセス記録
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'アクセス記録';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('アクセス記録', 'common', '画面の使い方', 'だれが・いつ・どの画面を開いたか、画面ごと・担当者ごとの回数を見る画面（管理者だけ）。', '左のメニュー「システム管理」の「アクセス記録」（管理者だけ）。ダッシュボードのどの画面が、だれに、どれくらい使われているかを確かめる画面です。使われていない画面を見直したり、新しい画面が現場で使われているかを確かめたりするときに使います。

[[画面:アクセス記録]]

> 2026年11月13日から記録しています。それより前の記録はありません。

## 見方
- 開いたときは、直近7日の記録が出ます。期間を変えたら「表示」を押してください
- 上のカードに、開いた回数・担当者の数・画面の種類・1人あたりの回数が出ます
- 担当者を選ぶか、キーワード（名前・画面のアドレス・IP の一部）を入れると絞れます

### 画面ごと
画面ごとに、開いた回数・開いた人数・平均の滞在時間・最後に開いた日時が出ます。画面の名前を押すと、その画面の明細だけが出ます。

### 担当者ごと
担当者ごとに、開いた回数・開いた画面の種類・最後に開いた日時が出ます。名前を押すと、その人の明細だけが出ます。

### 明細
画面を1回開くごとに1行です。開いた日時・担当者（権限と担当事業）・画面・滞在時間・IP・端末が出ます。
- 絞り込みは上に「担当者：〇〇 ✕」のように出ます。押すと外れます
- 見出しを押すと並べ替えられます
- 明細は、はじめに**30行**だけ読みます。表の下までスクロールすると、次の30行を読みます。並べ替えたり絞り直したりすると、先頭の30行から読み直します（2026年11月30日の版から。開くのが速くなりました）

> 注意：選んだ期間・担当者・画面・明細の並べ替えは、ブラウザの上に出ているアドレス（URL）に残ります。再読み込みしても、アドレスを送っても、同じ条件で開きます。

> 注意：滞在時間は、画面を開いてから、在席の合図（20秒ごと）が最後に届くまでのおおよその時間です。画面を開いたまま席を離れても伸びます。20秒より早くほかの画面へ移ったときは「20秒未満」と出ます。

> 注意：記録は13か月分です。それより古いものは自動で消えます。明細は新しい順に2,000行まで出ます（回数の集計は、すべての記録で数えています）。

## 関係する記事
- [[セキュリティログ]]
- [[ポータル連携ログ]]
- [[左のメニュー]]
', 201, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-202.md：共有レポート
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '共有レポート';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('共有レポート', 'common', '画面の使い方', '分析のレポートをURLで共有する。URLはダッシュボードにログインしている人だけが開ける。共有の一覧・止め方。', '左のメニュー「システム管理」の「共有レポート」（管理者・ブランド管理者・マネージャー）。レポートをURLで社内に共有し、共有したURLの一覧を確かめる画面です。

[[画面:共有レポート]]

## 共有URLの開き方
- 共有URLは、**ダッシュボードにログインしている人なら、だれでも開けます**（権限や事業は問いません）
- ログインしていない人がURLを開くと、ログイン画面が出ます。ログインすると、そのままレポートが開きます
- レポートは、メニューの無い画面いっぱいに出ます。上の帯の「HTMLをダウンロード」で保存でき、「Dashboard へ」でトップ画面に戻れます

> 注意：URLを知っていても、ログインしていなければ見られません。社外の人には見せられません。

## 共有のしかた
### Claudeによる分析のレポート
[[Claudeによる分析]]で、完了したレポートの題の右にある「共有」を押します。URLが作られ、コピーされます。メールやチャットに貼って渡してください。
- 共有できるのは、分析を実行した本人と管理者だけです
- 同じ分析でもう一度「共有」を押しても、URLは増えません（同じURLが出ます）

### 手元のレポート（HTMLファイル）
管理者だけが登録できます。この画面の上で、HTMLファイル（5MBまで）を選び、題を入れて「登録して共有URLを作る」を押します。ファイルを選ぶと、ファイル名が題に入ります。

## 一覧の見方
- 管理者には全員の共有が、ほかの人には自分が共有したものだけが出ます
- 上のカードに、共有中の件数・開かれた回数・止めた件数が出ます
- 「元」は、Claudeによる分析から共有したものか、HTMLを登録したものかです
- 開かれた回数・最後に開かれた日時で、URLが使われているかを確かめられます
- 見出しを押すと並べ替えられます。「止めた共有も出す」を入れると、止めたものも出ます

## 共有を止める
一覧の「止める」を押します。止めると、そのURLではだれも見られなくなります。止めた共有は元に戻せません。もう一度共有するときは、新しいURLを作ってください。
- 止められるのは、共有した本人と管理者だけです

> 注意：共有したレポートは、共有した時点の内容です。元の分析を削除しても、共有URLでは見られます。見せたくなくなったら「止める」を押してください。

> 要確認：レポートには、お客様の名前や担当者ごとの成績が入ることがあります。どこまで共有してよいかは、社内のルールに合わせてください。

## 関係する記事
- [[Claudeによる分析]]
- [[アクセス記録]]
- [[左のメニュー]]
', 202, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-203.md：架電ステータスの設定
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '架電ステータスの設定';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('架電ステータスの設定', 'common', '画面の使い方', '架電ステータス・架電アクションの選択肢の追加・編集・表示の切り替えと、インサイドセールスの担当者の在籍・管理店舗の設定（管理者・インサイドセールスだけ）。', '左のメニュー「システム管理」の「架電ステータス」（管理者・インサイドセールスだけ）。顧客情報の架電記録で選ぶ「架電ステータス」「アクション内容」の選択肢と、インサイドセールスの担当者の管理店舗を設定する画面です。

[[画面:架電ステータスの設定]]

## 選択肢が出るところ
- **架電ステータス**：顧客DBの「架電状況」の絞り込みと、顧客情報の架電記録の「架電ステータス」
- **架電アクション**：顧客情報の架電記録の「アクション内容」
- 「事業」が**全事業**の選択肢は、注文・建売・中古のすべてに出ます。注文・建売・中古を選んだものは、その事業の画面にだけ出ます
- 並び順の小さいものから上に並びます

> 2026年11月に、架電ステータスに「IS対応中」「IS追客終了」（注文だけ）、架電アクションに「SMS返信あり」（全事業）を足しました。

## 追加・編集
- 「＋ 追加」を押すと、表のいちばん上に入力の行が出ます。名前・事業・並び順・表示を入れて「保存」を押します
- 行の「編集」で名前・事業・並び順・表示を直せます。「やめる」で直す前に戻ります
- 「表示」のスイッチを外すと、その選択肢は次に開いた画面から出なくなります（灰色の取り消し線で残ります）
- 保存した選択肢は、次に顧客DB・顧客情報を開いたときから出ます。開いたままの画面には、開き直すまで出ません

> 注意：名前は、お客様の情報にそのまま入る文字です。名前を変えたり表示を外したりしても、すでに入っているお客様・架電記録の値は変わりません。そのお客様を開くと、今の値のまま出ます。

> 注意：使わなくなった選択肢は、消さずに「表示」を外してください（消すボタンはありません）。

> 要確認：選択肢を増やす・名前を変えるときは、どの事業で、どんな意味で使うかを社内で決めてから設定してください。

## インサイドセールスの担当者
画面の下に、今年度のインサイドセールスの担当者がカードで並びます。
- 出るのは、「スタッフ編集・追加」で店舗を「インサイドセールス」にし、インサイドセールスの印を付けた今年度の担当者です
- **在籍・退職**：押して切り替えます
- **管理店舗**：注文事業の店舗から、受け持つ店舗を押して選びます（いくつでも選べます。もう一度押すと外れます）
- 変えたら「保存」を押します。「元に戻す」で保存する前の状態に戻ります

> 注意：保存していない変更は、画面を移ると消えます。
', 203, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-204.md：テーブル定義書
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'テーブル定義書';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('テーブル定義書', 'common', '画面の使い方', 'Dashboard のデータの入れ物（テーブル）と、その項目の意味を調べる画面（管理者だけ・見るだけ）。', '左のメニュー「システム管理」の「テーブル定義書」（管理者のうち決まった人だけ）。Dashboard がデータをしまっている入れ物（テーブル）ごとに、何が入っているか、それぞれの項目が何を表すかを調べる画面です。見るだけの画面で、ここから直すことはできません。

[[画面:テーブル定義書]]

> 注意：データの集計を頼むときや、外部の会社とデータの受け渡しを相談するときに、項目の意味を確かめるために使います。お客様の情報そのものは出ません。

## 見方
1. 上の「検索」に言葉を入れると、名前・説明・項目の名前に当たる入れ物だけになります。項目で当たったときは、名前の下に当たった項目が黄色の文字で出ます
2. 「事業」（注文住宅・建売・中古リノベ・不動産企画・共通）と「出典」で絞り込めます
3. 左の表で入れ物を押すと、右に項目の一覧が出ます。検索で当たった項目は黄色になります
4. 左の表の見出しを押すと並べ替えられます（もう一度押すと逆の順）

選んだ入れ物と絞り込みは、画面のアドレスにも出ます。そのアドレスを開くと、同じ状態で開きます。

## 出典
- **改修**：これまでの開発で扱った入れ物・項目です。説明は開発の記録をもとにしています
- **推論**：開発で扱ったことがなく、入っている値の傾向から推した説明です。「（推定）」と付いた説明は、使う前に確かめてください
- **未記載**：まだ説明がありません

> 注意：説明は、入れ物を作ったり項目を足したりするたびに、開発の担当が更新します。説明が違っていると気づいたら、開発の担当に知らせてください。

上の数字は、入れ物の数・説明のある数・推論で書いた数・まだ説明の無い数です。左の表の「行数」は、だいたいの件数（目安）です。
', 204, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-207.md：架電状況
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '架電状況';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('架電状況', 'common', '画面の使い方', '店舗・担当ごとの架電の数・アポ・来場と、インサイドセールスの対応の数を月ごとに見る。期間を選んで読む。', '左のメニュー「数値管理」の「架電状況」で開きます（ログインしている事業の表が開きます）。顧客DBの「架電状況集計」のボタンからも、同じ表が開きます。

[[画面:架電状況（注文営業）]]
[[画面:架電状況（建売営業）]]
[[画面:架電状況（中古営業）]]

## 期間を選ぶ
- いちばん上の「開始月」「終了月」で、表に出す月を選びます。選択肢は新しい月から並んでいます
- はじめは、今月までの6か月が出ます
- 選べるのは12か月までです。それより長くなる選び方をすると、もう片方の月が自動で寄ります（例：開始月を前にずらすと、終了月が開始月から12か月目になります）
- 期間を変えると、その期間の分だけを読み込み直します。「読み込んでいます」「集計しています」と出ている間は、少し待ってください
- 「合計」の列は、表に出ている月の合計です

> 左のメニューの「架電状況」から開いたときは、選んだ期間がブラウザの上のアドレス（URL）にも入ります。読み込み直しても同じ期間で開き、アドレスを送れば同じ期間の表を見てもらえます。

## 表示を選ぶ（注文営業・建売営業）
- 「表示カテゴリを選択」で、店舗ごとの担当者の表を出します。注文営業では「インサイドセールス」「土地新着ネット」も選べます
- 期間を変えても、選んだ表示はそのまま残ります

## インサイドセールスの表（注文営業）
インサイドセールスが受け持つ店舗ごとに、月ごとの数が並びます。いちばん上の黒い札の「インサイドセールス全体」が、店舗の合計です。
- 店舗ごとに余白で区切ってあり、店舗名の左に色の帯が付いています
- **総反響数**：その月に反響のあったお客様の数
- **対応反響数**：総反響数のうち、インサイドセールスの担当者が架電・SMS・メールなどの記録に名前を残したお客様の数
  - 「担当を選択」で担当者を選ぶと、その人が記録に名前を残したお客様の数になります
  - 「インサイドセールス全体」のときは、今年度のインサイドセールスの担当者のだれかが名前を残したお客様の数です（2026年11月から。それまでは総反響数と同じ数が出ていました）
- **アポ取得数**：かっこの中の割合は、対応反響数に対する割合です
- 総架電数には、通電・未通電・SMS送信を数えます

> 注意：インサイドセールスの担当者は、スタッフ編集でインサイドセールスにした今年度の人です。担当者が入れ替わったときは、スタッフ編集と[[架電ステータスの設定]]の担当者のカードを確かめてください。
', 207, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-210.md：アンバサダーの反響一覧
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'アンバサダーの反響一覧';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('アンバサダーの反響一覧', 'common', '画面の使い方', '公式アンバサダーの紹介フォームから届いた反響の確認と、担当の割り振り・顧客への取り込み。', '左のメニュー「顧客管理」の「アンバサダー反響」。公式アンバサダーの紹介ページのフォームから届いた反響を確認し、担当店舗・担当営業を決めて、顧客として取り込む画面です。

[[画面:アンバサダーの反響一覧]]

## 絞り込み
- **未同期／同期済み／すべて**：はじめは「すべて」です。取り込みが済んだ行は青くなります
- **担当店舗**：届いている反響の店舗だけが選べます
- **検索**：氏名・アカウント・電話番号で探せます

## 表の見方
- 反響日・氏名・ふりがな・電話番号・メールアドレス・住所
- **アカウント**：住所の右の列です。紹介したアンバサダーのインスタのアカウントで、**反響が届いた時点**のものです。入っていなければ空です
- **建築希望地**：これから建てたい場所です。担当店舗はここを見て決めます
- **ご質問やご要望**：お客様が書いた文章です。書き換えないでください
- **事業区分**・**担当店舗**・**担当営業**：この画面で選んで保存します
- **紹介アンバサダー**：紹介したアンバサダーの、**今の**名前とアカウントです（アンバサダー管理の台帳の値）。台帳に無いときは黄色の印が出ます
- **メール**：お客様へのお礼のメールと社内への通知が届いたかです。✕ は送れなかった印です

> 注意：アンバサダーがアカウント名を変えていると、「アカウント」（届いた時点）と「紹介アンバサダー」（今）が食い違います。誰の紹介かは「紹介アンバサダー」で見てください。

## 顧客への取り込み（同期）
1. 事業区分を選ぶ（取り込み先が変わります）
2. 担当店舗・担当営業を選ぶ
3. 「同期」を押す → 確認が出たら進める

> 注意：同期は取り消せません。事業区分を間違えると、担当の画面に出てこない顧客になります。

- 同期が済んだ行の「URL」を押すと、顧客情報のページのアドレスをコピーできます。担当営業への共有に使います
', 210, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-220.md：オーナーズハウス募集
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'オーナーズハウス募集';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('オーナーズハウス募集', 'common', '画面の使い方', 'オーナー様が「ご自宅を見学先として登録してよい」と応募した一覧。写真・見どころの確認。', '左のメニュー「イベント管理」の「オーナーズハウス募集」。グループで建てていただいたオーナー様が、オーナーズハウス募集のフォームから「ご自宅を見学先として登録してよい」と応募した内容を確認する画面です。

[[画面:オーナーズハウス募集]]

## 応募が届いたら
- 応募があると、社内（マーケティング・各ブランド）へメールも届きます
- 契約店舗・担当営業は、オーナー様へお礼のご連絡をしてください
- 「撮影を依頼する」のときは、撮影の日程を調整してください

## 絞り込み
- **ブランド**：ご契約店舗のブランドで絞ります
- **写真**：「撮影を依頼する」か「写真を添付する」か
- **検索**：お名前・店舗・担当営業・タイトル・見どころで探せます

## 表の見方
- 受付日時・お施主様・郵便番号・ご契約店舗・担当営業・写真・ご自宅のタイトル
- 写真を添付した応募は、写真の列に小さく写真が出ます
- 右の「見どころ・写真」を押すと、その下に見どころ①〜⑤と写真が大きく開きます。写真を押すと別の画面で元の大きさで開きます
- 見出しを押すと並べ替えられます（はじめは新しい順）

> 注意：受付日時の下に「過去のメール」と出ている応募は、以前のフォームのメールから取り込んだものです。以前のメールには写真が入っていなかったため、「写真を添付する」でも写真は出ません。

> 要確認：特設サイトへの掲載は、オーナー様に内容を確認していただいてから行ってください。
', 220, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-230.md：不動産企画係の画面（入口と権限）
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '不動産企画係の画面（入口と権限）';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('不動産企画係の画面（入口と権限）', 'common', '画面の使い方', '不動産企画係の画面に入れる人と、入り方。', '不動産企画係の画面は、Dashboard の中の不動産企画係専用のアプリです。以前のアプリと同じメニューを、同じ見出し・同じ順番で左に出しています。

## メニュー
- **日々の行動**：[[今日の架電キュー（不動産企画係）]]・[[架電ナビ（一括査定）（不動産企画係）]]
- **集計・分析**：チームサマリー（以前のアプリの「ダッシュボード」）・月次売上管理・月次媒介管理・失注・他決の分析
- **入力・台帳**：売り反響（一括査定）・買い反響（ポータル）・商談案件管理・買取再販案件・媒介獲得台帳・売主への販売報告・媒介更新履歴・週次行動計画（反響から台帳・案件への自動のつながりは [[反響から商談案件へのつながり（不動産企画係）]]）
- **点検・管理**：データ品質チェック・コンプライアンス・設定・データ管理
- **Dashboard**：月次報告書・掲載物件一覧（Dashboard にだけある画面）

> 注意：「移行中」と付いている画面は、いま Dashboard に移している途中です。開くと以前のアプリへの案内が出るので、移し終えるまでは以前のアプリの同じ画面を使ってください。

## 入れる人
- 担当事業が「**不動産企画係**」の人
- 担当事業が「**中古**」の人
- 担当事業が「**全事業**」の人

担当事業が「中古」の人と「不動産企画係」の人は、どちらも**中古リノベと不動産企画係の両方**に入れます。

ほかの担当事業（注文・建売）の人は入れません。画面のアドレスを直接開いても、事業を選ぶ画面に戻ります。

## 入り方
1. Dashboard にログインする
2. 事業を選ぶ画面で「**不動産企画係**」を押す
3. チームサマリーが開く。左のメニューから各画面へ移る

## 担当事業を「不動産企画係」にする
左のメニュー「システム管理」の「権限編集」で、その人の担当事業を「不動産企画係」か「中古」に変えます（変えられるのは管理者だけです。どちらでも中古リノベと不動産企画係の両方に入れます）。

> 注意：変えたあと、本人が次に画面を移ったときに反映されます。ログインし直す必要はありません。

## 通知
画面の右上のベルに出る通知は、**ログインしている本人宛のものだけ**です。

## ブックマーク
画面のアドレスは、以前と同じ形（/summary・/leadSell など）です。

> 要確認：10月28日ごろの短い期間だけ、アドレスが /realty/summary のような形になっていました。この形をブックマークした人は、開くと画面が真っ白になります。左のメニューから開き直して、ブックマークを付け直してください。
', 230, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- order/flow-060.md：毎日の確認（要確認）
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '毎日の確認（要確認）';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('毎日の確認（要確認）', 'order', '業務の流れ', '画面を開くと出る「要確認」の見方と、それぞれの対応。', '事業を選んで画面を移ると、「要確認」の画面が出ます。放置を見えるようにするため、**担当に関係なく全社分**が出ます。

## 出てくる表と、やること
1. **本日要連絡**：次回アクション日・次回架電日が今日のお客様 → 連絡する
2. **未同期**：まだ取り込まれていない反響 → [[反響が来たら]]
3. **来場日未入力**：来場予約日を過ぎても入力がないお客様 → [[来場予約が入ったら・来場したら]]（個人情報を削除したお客様は出ません）
4. **本日の初回面談・事前審査・2回目以降面談・契約**：今日が予定日のお客様 → 準備の確認

> 放置日数の色：2日まで＝薄い黄、3〜5日＝橙、6日以上＝赤。

## 閉じ方
- 「確認しました」を押すと、その日はもう自動では出ません
- 背景を押して閉じただけだと、画面を移るとまた出ます
- 右上の「要確認」から、いつでも開けます（2026年12月から左のメニューには出していません）

> 注意：一覧は5分ごとに更新されます。入力した直後は、まだ前の件数が出ることがあります。
', 60, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- order/screen-010.md：反響一覧
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '反響一覧';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('反響一覧', 'order', '画面の使い方', '届いた反響の確認・割り振り・取込をする画面。', '左のメニュー「反響一覧」。届いた反響を確認して、顧客DBに取り込む画面です。

[[画面:反響一覧]]

画面の上の絞り込みとボタン（新規登録・再読み込み・一括同期）は、灰色の枠の中にまとまっています（2026年12月から。顧客DB と同じ見た目）。

## 絞り込み
- 期間（はじめは前月〜今月）
- 店舗・課・媒体
- 取込状況（取込済み／未取込）
- 氏名・住所

## 上の集計
- **反響合計**（括弧内は未同期）
- **反響目標**：営業の人数 × 8（1か月）
- **来場合計**：初回面談の月で数える
- **来場目標**：営業の人数 × 4

## 列の見方
- **詳細**：反響の中身（反響内容）と事前アンケートの回答を見られます（下の「詳細の見方」）
- **重複**：メールアドレスか携帯番号が同じ反響が、ほかにあると札が出ます（下の「重複の札」）
- **顧客タグ**：重複／ギフト券進呈済み／業者／ブラックリスト（ブラックリストは理由を入れて登録。下の「ブラックリストに登録する」）
- **流入**（反響媒体の下の青い札）：ホームページの反響で、広告などから来た情報があるときに出ます。札には流入元（Google など）が出ます。押すと、顧客IDと、その人がいつ・どの広告からサイトに来たかが見られます
  - 灰色の「流入：ID」は、広告の情報が無く顧客IDだけがあるもの（自然検索・直接の訪問など）です

## 反響媒体と認知媒体（2026年12月から）
ホームページの反響は、「どこから来て問い合わせたか」と「どこで当社を知ったか」を分けて記録します。
- **反響媒体**：最後にどこから来て問い合わせたか（ラストクリック）。Google広告・Yahoo!広告・Meta広告・TikTok広告・LINE広告・Instagram・自然検索・AI検索・チラシ・QR・直接 などが入ります。リスティング広告も、これまでの「インターネット検索」ではなく「Google広告」「Yahoo!広告」に分かれます
- **認知媒体**：お客様がフォームの「当社を知ったきっかけ」で選んだもの（いくつでも）
- ポータルサイトの反響（SUUMO・HOME''S など）は、これまでどおり反響媒体にポータルの名前が入ります
- 顧客DBに取り込むと、お客様の「認知媒体」に入ります。ポータルの反響はポータルの名前（例 SUUMO の反響なら SUUMO）、ホームページの反響はお客様が選んだものです
- 2026年11月までの反響や、「当社を知ったきっかけ」を出していないフォームの反響は、これまでどおり反響媒体に「ご予約のきっかけ」で選んだものが入っています

> 注意：反響媒体は、お客様が当社のサイトを見た記録から決めます。サイトを見た記録が無いとき（広告の情報も無いとき）は「ホームページ反響」と入ります。

## 詳細の見方
いちばん左から2番目の「詳細」の列（2026年11月30日までは「事前アンケート」）のボタンを押すと、その反響の中身が開きます。
- **ポータルサイトからの反響**（SUUMO・HOME''S・タウンライフ・ALLGRIT・カゴスマ・持ち家計画・マイホームズ・土地新着ネット・ハウジングバザールなど）：ポータルサイトから届いた項目が「反響内容」として出ます
- **ホームページからの反響**で、事前アンケートの回答がある人：上に「事前アンケート」、その下に「反響内容」（フォームに入力された内容）が出ます
- 事前アンケートの回答が無い人：「反響内容」だけが出ます
- **ALLGRIT からの反響**で、ALLGRIT の「ご来店前の事前アンケート」に答えた人：上に「事前アンケート」（いちばん上は受信日）、その下に「反響内容」が出ます
- ボタンの絵は、事前アンケートがあるときは書類の形、反響内容だけのときは虫眼鏡です
- 見せる中身が何も無い反響は「-」です
- 中身が空の項目は出ません

> 注意：ポータルサイトの反響内容は、反響一覧を開いたときに、ポータルサイトから取り込んだ元の情報から作ります。届いたばかりの反響に出ていないときは「再読み込み」を押してください。

> 注意：ALLGRIT の事前アンケートは、ALLGRIT から届く通知メールを5分おきに読み取って足します。アンケートが反響より先に届いたときは、反響が反響一覧に入ったあと（30分ほど）に出ます。1日たっても反響が入らないときは、そのアンケートは出ません。この仕組みを始めた日（2026年11月30日の版）の前日より前に届いたアンケートは出ません。アンケートに2回答えた人は、受信日ごとに両方出ます。

> 注意：ホームページのフォームの反響内容は、キャンペーン名・来場希望場所・お名前・連絡先・住所・ご予約のきっかけ・ご質問などを、社内に届く通知メールと同じ並びでまとめたものです。2026年11月30日より前に届いた反響は、反響一覧に残っている項目からまとめ直してあります（年齢は残っていないので出ません）。

## 事前アンケートの迷惑送信（2026年12月から）
ロボットとみられる事前アンケートの送信で、通知メールが大量に届くことがありました。2026年12月から、次の送信は受け付けません（反響一覧にも出ず、通知メールも届きません）。
- アンケートのページを開かずに送られたもの
- ページを開いてから20秒もたたずに送られたもの（お客様には「送信が早すぎます」と出ます）
- 正しくないメールアドレス・使い捨てのメールアドレス（お客様には理由が出ます）
- 記入欄に URL や HTML が入っているもの
- 同じメールアドレスから10分以内にもう一度送られたもの（1件だけ受け付けます）・同じ日に4件目以降

> 注意：お客様がページを開いてから24時間以上たって送ろうとしたときは、「ページを開き直してください」と出ます。

## 重複の札
「重複」の列に赤い札（例「重複 3」）が出ている反響は、**メールアドレスか携帯番号が同じ反響**が、ほかにもあるものです。注文・建売・中古の反響をまとめて見比べます。
- 数字は、同じお客様と思われる、ほかの反響の数です
- 札を押すと小さな画面が開き、相手の反響の事業（注文・建売・中古）・店舗・反響日・媒体・お名前・一致したもの（メール／携帯）・取込済みかどうかが見られます
- 相手が同じ事業の反響で、顧客DBに取り込み済みなら、「取込」の列に青いボタンが出ます。押すと、そのお客様の顧客情報が開きます（2026年12月から）。ほかの事業の反響は「取込済み」と出るだけで、開けません
- 選んだ期間に関係なく、これまでに届いたすべての反響と見比べます
- メールアドレスは、大文字・小文字や空白の違いを無視して見比べます
- 携帯番号は、070・080・090・050 で始まる11桁だけを見比べます（固定電話や、桁の足りない番号は見ません）
- お名前は見ていません。ご家族で同じメールアドレスを使っている場合なども「重複」になります
- 社員がテストに使った会社のメールアドレス（と、同じ反響の携帯番号）は、重複として数えません
- 個人情報削除をした反響は、重複から外れます

> 注意：新しく届いた反響や、直した連絡先は、一覧を開き直すか「再読み込み」を押すと札に反映されます。

> 要確認：札が出ていても、同じお客様とは限りません。取り込む前に、お名前や住所も確かめてください。

## 流入履歴の見方
- **顧客ID**：サイトがお客様ごとに振るIDです。「コピー」で写せます
- **流入元・キャンペーン**：反響と一緒に届いた広告の情報です
- **広告からの着地**：同じお客様が広告からサイトに来た記録（新しい順）。問い合わせの前に何回来ていたかが分かります

> 注意：タグを貼る前の反響には札が出ません。タグについては [[アクセス解析]] を見てください。

> 注意：ひらがなのフリガナは、取込のときにカタカナへ自動で直ります。

## 期間を変えたとき
開始月・終了月を変えると、その期間の反響だけを読み込み直します。全部の期間を一度に読まないので、画面の表示が速くなります。
- 店舗・課・媒体・取込状況・氏名・住所などの絞り込みは、そのまま残ります
- 上の集計も、選んだ期間の分で数えます（数え方は今までと同じです）
- 読み込みが終わるまで、少しのあいだ前の期間の表示が残ることがあります
- 「重複」の札は、選んだ期間に関係なく、これまでに届いたすべての反響（注文・建売・中古）と見比べます

## 期間は画面のアドレスに残ります
開始月・終了月を選ぶと、ブラウザの上に出ているアドレス（URL）の末尾に、選んだ期間が付きます。
- 再読み込み（F5）をしても、同じ期間のまま開きます
- ブラウザの「戻る」を押すと、ひとつ前に選んでいた期間に戻ります
- アドレスをコピーして送ると、相手も同じ期間で反響一覧を開けます（開くのは、相手がいま選んでいる事業の反響一覧です）
- 左のメニューから「反響一覧」を押し直すと、はじめの期間（前月〜今月）に戻ります

> 注意：店舗・媒体・氏名などの絞り込みはアドレスに残りません。再読み込みすると、期間のほかははじめの状態に戻ります。

## ALLGRIT の反響を取り込むと
ALLGRIT（LINE）から届いた反響は、ALLGRIT に登録されている項目がすべて一緒に届きます。取り込むと、顧客DBに次のように入ります。
- **備考**：ALLGRIT の項目が「お名前：○○ ○○」「性別：男性」「年齢：30」のように、1行に1項目ずつ入ります（中身が空の項目は入りません）。事前アンケートの回答がある人は、その下に続きます
- **性別・生年月日・予算・電話可能な時間帯・動機・希望エリア（都道府県・第1〜第3希望）**：顧客DBの同じ項目に入ります
- 顧客DBにすでに入っている項目は、書き換えません（空の項目だけに入ります）
- 性別が「無回答」「その他」のときは、性別の欄には入れず、備考だけに残ります
- 土地探しの状況・タグ・流入元・来場希望場所などは、備考だけに入ります

> 注意：媒体の「公式LINE」は、画面ではすべて「ALLGRIT」と出ます（媒体の絞り込みの選択肢も同じです）。

> 注意：ALLGRIT の「来場希望場所」が入っている反響は、その店舗が反響一覧の店舗になります（例：来場希望場所が「熊本店」なら「KH熊本店」）。取り込むと、その店舗が顧客DBの担当店舗になります。来場希望場所が空のときや、店舗の一覧に無い名前のときは、今までどおり建築予定地などから店舗を決めます。2026年11月30日より前に届いて未取込の反響も、来場希望場所に合わせて直してあります（取込済みの反響は変えていません）。

> 注意：フリガナは ALLGRIT に入っているものを使います。姓と名のあいだに空白が無いときは、姓のフリガナにまとめて入ります。

> 注意：2026年11月30日より前に届いた ALLGRIT の反響も、次に ALLGRIT からの自動の取り込みが動いたときに、備考などが入ります。

## 再読み込み
上の「🔄 再読み込み」を押すと、絞り込み（期間・店舗・氏名など）はそのままで、新しく届いた反響を読み直します。

## ブラックリストに登録する
顧客タグの「ブラックリスト」を押すと、小さな画面が開きます。**理由**を入れて「登録」を押すと登録されます。
- 理由が空のままでは登録できません
- 理由は、左のメニュー「顧客管理」の「ブラックリスト設定」の**備考**に日付つきで残ります。同じ人をもう一度登録したときは、前の理由の下に書き足されます
- 外すとき（もう一度押す）は、理由の画面は出ません

## 個人情報削除
いちばん右の「個人情報削除」を押すと、その反響の**氏名・ふりがな・電話番号・メールアドレス・住所（郵便番号を含む）**を「********」に置き換え、**取込済み**にします。

> 注意：元に戻せません。押すと確認が出るので、お客様の名前を確かめてから「OK」を押してください。

> 要確認：個人情報を消してよいか（お客様からの削除の依頼など）は、社内のルールに従ってください。

## 関係する記事
- [[反響が来たら]]
', 10, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- spec/screen-010.md：反響一覧（建売営業）
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '反響一覧（建売営業）';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('反響一覧（建売営業）', 'spec', '画面の使い方', '届いた反響の確認・割り振り・取込。', '左のメニュー「反響一覧」。届いた反響を確認して、顧客DBに取り込みます。

[[画面:反響一覧]]

画面の上の絞り込みとボタン（新規登録・再読み込み・一括同期）は、灰色の枠の中にまとまっています（2026年12月から。顧客DB と同じ見た目）。

## 上の集計
- 反響合計（括弧内は未同期）
- 反響目標：営業の人数 × 8（1か月）
- 来場合計：初回面談の月で数える
- 来場目標：営業の人数 × 4

## 建売営業だけの列
- **物件名**：問い合わせのあった物件
- **希望エリア**

## SUUMO の反響は、反響ごとに1行
SUUMO の反響は、**お問い合わせ1回につき1行**で届きます。同じお客様が別の物件に問い合わせたり、資料請求のあとで見学を予約したりすると、その分だけ行が増えます（以前は、お客様1人につき最初の1行だけでした）。
- 同じお客様の2回目以降の行は、備考（虫めがね）の先頭に「**【同じお客様の反響あり】**」と、最初の反響の日付・これまでの件数・顧客DBに取り込み済みかどうかが出ます
- 複数の物件にまとめて資料請求があったときは、同じ日時の行が物件の数だけ並びます
- **キャンセルされた見学予約は出ません**。すでに届いている行があとからキャンセルになったときは、行は消えず、備考の先頭に「**【予約キャンセル 日時】**」が付きます
- 「物件名」「希望エリア」「来場予約」は、その行の反響のものです

> 注意：「同じお客様の反響あり」の行を顧客DBに取り込むと、同じお客様が2人分になります。すでに取り込み済みなら、顧客タグの「重複」を付けて、取り込まないでください。

> 要確認：備考の「取り込み済みかどうか」は、その行が届いた時点のものです。あとから取り込んだ場合は変わらないので、顧客DBでも確かめてください。

## 重複の札
「重複」の列に赤い札（例「重複 3」）が出ている反響は、**メールアドレスか携帯番号が同じ反響**が、ほかにもあるものです。注文・建売・中古の反響をまとめて見比べます。
- 数字は、同じお客様と思われる、ほかの反響の数です
- 札を押すと小さな画面が開き、相手の反響の事業（注文・建売・中古）・店舗・反響日・媒体・お名前・一致したもの（メール／携帯）・取込済みかどうかが見られます
- 相手が同じ事業の反響で、顧客DBに取り込み済みなら、「取込」の列に青いボタンが出ます。押すと、そのお客様の顧客情報が開きます（2026年12月から）。ほかの事業の反響は「取込済み」と出るだけで、開けません
- 選んだ期間に関係なく、これまでに届いたすべての反響と見比べます
- メールアドレスは、大文字・小文字や空白の違いを無視して見比べます
- 携帯番号は、070・080・090・050 で始まる11桁だけを見比べます（固定電話や、桁の足りない番号は見ません）
- お名前は見ていません。ご家族で同じメールアドレスを使っている場合なども「重複」になります
- 社員がテストに使った会社のメールアドレス（と、同じ反響の携帯番号）は、重複として数えません
- 個人情報削除をした反響は、重複から外れます

> 注意：新しく届いた反響や、直した連絡先は、一覧を開き直すか「再読み込み」を押すと札に反映されます。

> 要確認：札が出ていても、同じお客様とは限りません。取り込む前に、お名前や住所も確かめてください。

## 期間を変えたとき
開始月・終了月を変えると、その期間の反響だけを読み込み直します。全部の期間を一度に読まないので、画面の表示が速くなります。
- 店舗・媒体・取込状況・氏名・ふりがな・住所・電話番号などの絞り込みは、そのまま残ります
- 上の集計も、選んだ期間の分で数えます（数え方は今までと同じです）
- 読み込みが終わるまで、少しのあいだ前の期間の表示が残ることがあります

## 期間は画面のアドレスに残ります
開始月・終了月を選ぶと、ブラウザの上に出ているアドレス（URL）の末尾に、選んだ期間が付きます。
- 再読み込み（F5）をしても、同じ期間のまま開きます
- ブラウザの「戻る」を押すと、ひとつ前に選んでいた期間に戻ります
- アドレスをコピーして送ると、相手も同じ期間で反響一覧を開けます（開くのは、相手がいま選んでいる事業の反響一覧です）
- 左のメニューから「反響一覧」を押し直すと、はじめの期間（前月〜今月）に戻ります

> 注意：店舗・媒体・氏名などの絞り込みはアドレスに残りません。再読み込みすると、期間のほかははじめの状態に戻ります。

## 再読み込み
上の「🔄 再読み込み」を押すと、絞り込み（期間・店舗・氏名など）はそのままで、新しく届いた反響を読み直します。

## ブラックリストに登録する
顧客タグの「ブラックリスト」を押すと、小さな画面が開きます。**理由**を入れて「登録」を押すと登録されます。
- 理由が空のままでは登録できません
- 理由は、左のメニュー「顧客管理」の「ブラックリスト設定」の**備考**に日付つきで残ります。同じ人をもう一度登録したときは、前の理由の下に書き足されます
- 外すとき（もう一度押す）は、理由の画面は出ません

## 個人情報削除
いちばん右の「個人情報削除」を押すと、その反響の**氏名・ふりがな・電話番号・メールアドレス・住所（郵便番号を含む）**を「********」に置き換え、**取込済み**にします。

> 注意：元に戻せません。押すと確認が出るので、お客様の名前を確かめてから「OK」を押してください。

> 要確認：個人情報を消してよいか（お客様からの削除の依頼など）は、社内のルールに従ってください。

## 関係する記事
- [[反響が来たら（建売営業）]]

## 取り込むときの販促媒体
顧客DBに取り込むと、反響の媒体がお客様の「販促媒体」に入ります。
- 反響の媒体が空のときは「**Web検索**」が入ります（2026年11月から。それまでは空のまま入っていました）
- 「ネット検索」など検索の言い方が違うときも、建売の媒体の名前「Web検索」にそろえて入ります
- それ以外の媒体は、反響の媒体のまま入ります
- お客様の「**認知媒体**」（当社を知ったきっかけ）にも入ります（2026年12月から）。ポータルの反響はポータルの名前（例 SUUMO の反響なら SUUMO）、ホームページの反響は「知ったきっかけ」で選んだもの（Instagram・Web検索 など。いくつでも）です（[[顧客DB（建売営業）]]）

> 注意：媒体の「公式LINE」は、画面ではすべて「ALLGRIT」と出ます（媒体の絞り込みの選択肢も同じです。2026年11月30日から）。
', 10, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- used/screen-010.md：反響一覧（中古リノベ）
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '反響一覧（中古リノベ）';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('反響一覧（中古リノベ）', 'used', '画面の使い方', '届いた反響の確認・取込（中古リノベ）。', '左のメニュー「反響一覧」。

[[画面:反響一覧]]

画面の上の絞り込みとボタン（新規登録・再読み込み・一括同期）は、灰色の枠の中にまとまっています（2026年12月から。顧客DB と同じ見た目）。

- 「店舗」の代わりに**カテゴリー**（[[取引区分（中古リノベ）]]）の列があります
- 上の集計は「中専全体」と「カテゴリーごと」に、反響合計・反響目標・来場合計・来場目標

## 重複の札
「重複」の列に赤い札（例「重複 3」）が出ている反響は、**メールアドレスか携帯番号が同じ反響**が、ほかにもあるものです。注文・建売・中古の反響をまとめて見比べます。
- 数字は、同じお客様と思われる、ほかの反響の数です
- 札を押すと小さな画面が開き、相手の反響の事業（注文・建売・中古）・店舗・反響日・媒体・お名前・一致したもの（メール／携帯）・取込済みかどうかが見られます
- 相手が同じ事業の反響で、顧客DBに取り込み済みなら、「取込」の列に青いボタンが出ます。押すと、そのお客様の顧客情報が開きます（2026年12月から）。ほかの事業の反響は「取込済み」と出るだけで、開けません
- 選んだ期間に関係なく、これまでに届いたすべての反響と見比べます
- メールアドレスは、大文字・小文字や空白の違いを無視して見比べます
- 携帯番号は、070・080・090・050 で始まる11桁だけを見比べます（固定電話や、桁の足りない番号は見ません）
- お名前は見ていません。ご家族で同じメールアドレスを使っている場合なども「重複」になります
- 社員がテストに使った会社のメールアドレス（と、同じ反響の携帯番号）は、重複として数えません
- 個人情報削除をした反響は、重複から外れます

> 注意：新しく届いた反響や、直した連絡先は、一覧を開き直すか「再読み込み」を押すと札に反映されます。

> 要確認：札が出ていても、同じお客様とは限りません。取り込む前に、お名前や住所も確かめてください。

## 期間を変えたとき
開始月・終了月を変えると、その期間の反響だけを読み込み直します。全部の期間を一度に読まないので、画面の表示が速くなります。
- カテゴリー・媒体・取込状況・氏名・住所などの絞り込みは、そのまま残ります
- 上の集計も、選んだ期間の分で数えます（数え方は今までと同じです）
- 読み込みが終わるまで、少しのあいだ前の期間の表示が残ることがあります

## 期間は画面のアドレスに残ります
開始月・終了月を選ぶと、ブラウザの上に出ているアドレス（URL）の末尾に、選んだ期間が付きます。
- 再読み込み（F5）をしても、同じ期間のまま開きます
- ブラウザの「戻る」を押すと、ひとつ前に選んでいた期間に戻ります
- アドレスをコピーして送ると、相手も同じ期間で反響一覧を開けます（開くのは、相手がいま選んでいる事業の反響一覧です）
- 左のメニューから「反響一覧」を押し直すと、はじめの期間（前月〜今月）に戻ります

> 注意：カテゴリー・媒体・氏名などの絞り込みはアドレスに残りません。再読み込みすると、期間のほかははじめの状態に戻ります。

## 再読み込み
上の「🔄 再読み込み」を押すと、絞り込み（期間・店舗・氏名など）はそのままで、新しく届いた反響を読み直します。

## ブラックリストに登録する
顧客タグの「ブラックリスト」を押すと、小さな画面が開きます。**理由**を入れて「登録」を押すと登録されます。
- 理由が空のままでは登録できません
- 理由は、左のメニュー「顧客管理」の「ブラックリスト設定」の**備考**に日付つきで残ります。同じ人をもう一度登録したときは、前の理由の下に書き足されます
- 外すとき（もう一度押す）は、理由の画面は出ません

## 個人情報削除
いちばん右の「個人情報削除」を押すと、その反響の**氏名・ふりがな・電話番号・メールアドレス・住所（郵便番号を含む）**を「********」に置き換え、**取込済み**にします。

> 注意：元に戻せません。押すと確認が出るので、お客様の名前を確かめてから「OK」を押してください。

> 要確認：個人情報を消してよいか（お客様からの削除の依頼など）は、社内のルールに従ってください。

## 関係する記事
- [[反響が来たら（中古リノベ）]]

## 取り込むときの販促媒体
顧客DBに取り込むと、反響の媒体がお客様の「販促媒体」に入ります。
- 反響の媒体が空のときは「**ネット検索**」が入ります（2026年11月から。それまでは空のまま入っていました）
- 「Web検索」など検索の言い方が違うときも、中古の媒体の名前「ネット検索」にそろえて入ります
- それ以外の媒体は、反響の媒体のまま入ります

## ホームページの会員登録
中古住宅専門店のホームページで会員登録があると、通知メールから反響（カテゴリー「買い:中古リノベ」）が自動で入ります。
- 「当サイトをどこでお知りになりましたか？」の答えが、反響の媒体になります
- 郵便番号と、ご希望条件（第一〜第三希望エリア・市区町村や学区・その他希望条件）は、備考（虫めがね）に入ります（2026年11月から）
- 電話番号が携帯（070・080・090）のときは、携帯の欄に入ります

> 注意：2026年11月より前の会員登録の反響は、媒体が空で、郵便番号・ご希望条件が入っていないことがあります。取り込む前に、必要ならお客様に確かめてください。
', 10, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- order/screen-120.md：競合サマリー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '競合サマリー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('競合サマリー', 'order', '画面の使い方', '競合した会社ごとに、どれだけ競合し、何件勝って何件負けたか（勝率）を、ブランド別に見る画面。勝因・敗因も読める。', '左のメニュー「他社動向」の「競合サマリー」。注文営業のお客様について、競合した会社ごとに、競合した数・契約・失注・勝率・追客中の数を、ブランド別に見る画面です。

[[画面:競合サマリー]]

## 表の見方
左の列が競合した会社、横にブランド（KHG・KH・DJH・なごみ・2L・JH・PGH）が並びます。KHG はグループ全体です。ブランドごとに5つの数があります。
- **総数**：その会社が競合に挙がっている、またはその会社に失注したお客様の数
- **契約**：その会社が競合に挙がっていて、当社で契約したお客様の数
- **失注**：その会社に失注したお客様の数
- **勝率**：契約 ÷（契約＋失注）。下の細い棒が長いほど勝率が高いです。契約も失注も無いときは「―」です
- **追客中**：その会社が競合に挙がっていて、まだ見込み（その会社には負けていない）のお客様の数

いちばん上の行（「注文営業全体」など）は、競合が記録されたお客様の全体の数です。

> 注意：1人のお客様に競合が何社もいるときは、それぞれの会社の行に数えます。そのため、会社の行を縦に足しても、いちばん上の行の数にはなりません。

> 注意：勝率は、契約と失注の数が少ないと大きく動きます。数件のときは、勝率だけで判断しないでください。

## 絞り込みと並べ替え
- 上の「営業課」「店舗」で絞れます。いちばん上の行の名前も「○○全体」に変わります
- 「競合名検索」に会社名の一部を入れると、その会社だけが出ます
- 表の見出し（会社名・総数・契約・失注・勝率・追客中）を押すと、その順に並べ替えます。もう一度押すと逆の順になります。並べている見出しには ▲（少ない順）▼（多い順）が付きます
- はじめは KHG の総数が多い順です

> 注意：勝率が「―」の会社は、どちらの順でも最後に並びます。

## たくさんの会社を見るとき
表ははじめに30社だけ出ます。表を下までスクロールすると、続きの30社が出ます（2026年12月から。以前の「前へ・次へ」のボタンはなくなりました）。

## 勝因・敗因を読む
点線の下線が付いている数字は押せます。
- **契約**の数字：勝因が入っている契約のお客様の、勝因・価格差・他社の営業が出ます（勝因が入っていない契約は出ません）
- **失注**の数字：失注したお客様の、他決理由・敗因・価格差・他社の営業・今後の対策・他社のキャンペーンが出ます

カードには、担当店舗と反響媒体も出ます。お客様の名前と担当者は出ません。はじめは20件出て、下までスクロールすると20件ずつ続きが出ます。

> 注意：勝因・敗因は、契約や失注のときに顧客情報に入れたものです。入れ方は [[契約したら（注文営業）]]・[[失注したら]] を見てください。

## 画面のアドレス
営業課・店舗・競合名・並べ替えを変えると、ブラウザのアドレスの末尾に付きます。再読み込み（F5）をしても同じ条件のまま開きます。アドレスをコピーして送ると、相手も同じ条件で開けます。

## 関係する記事
- [[失注したら]]
- [[契約したら（注文営業）]]
', 120, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- spec/screen-080.md：SatBaseサマリー（建売営業）
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'SatBaseサマリー（建売営業）';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('SatBaseサマリー（建売営業）', 'spec', '画面の使い方', '建売の物件台帳（SatBase）の写しを一覧で見る画面。着工棟数・建築中・販売中のカード、広告出稿・Instagram 投稿の記録（マスターのみ）。', '左のメニュー「システム管理」の「SatBaseサマリー」。建売の物件台帳（SatBase）を写したものを、一覧で見る画面です（2026年11月にメニューに戻しました）。

[[画面:SatBaseサマリー]]

> 注意：見られるのはマスターの権限の人だけです。お客様名などが入っているためです。

## 見られるもの
- 上のカード：該当件数、今期の着工棟数、着工予定、建築中、販売中、販売中で広告が未出稿の物件の数
  - カードの数は、絞り込みに合う物件から数えます。たとえば「県」を宮崎県にすると、宮崎県の物件の数になります
- 一覧：物件ID・物件名称・工程状況・販売状況・県・エリア・チーム・販売価格 など
  - 「表示項目」で、出す項目を選べます（約40項目。選んだ項目は次に開いたときも残ります）

> 着工棟数・着工予定は、用途が建売の物件を「基礎着工日」で数えます。モデルハウス・注文住宅・土地のみ・キャンセルの物件は数えません。今期は6月から今日まで、着工予定は基礎着工日が明日以降の物件です。

## 使い方
- 開いたときは30件だけ出ます。一覧を下までスクロールすると、次の30件が出ます
- 上の欄で、物件名称・物件ID、工程状況、販売状況、県、チーム（係）、広告出稿、Instagram で絞り込めます
- 一覧の見出しを押すと、その項目の順に並べ替えます。もう一度押すと逆の順になります。空の欄の物件は、いちばん下に出ます
- 絞り込み・並べ替えの条件は、画面のアドレスにも付きます。アドレスを開き直すと、同じ一覧が出ます
- 「広告出稿」「Instagram」の列のスイッチを押すと、出稿済み・投稿済みを記録できます。この2つのほかは、この画面から変えられません

## 物件台帳を新しくする（物件更新）
一覧の数字は、最後に取り込んだときのものです。SatBase の「KHF物件管理【KHG】 - 中間加工（物件）」を CSV で書き出し、「物件更新」から取り込みます。
- 物件IDで照らし合わせ、ある物件は上書き、ない物件は追加します。CSV にない物件は消しません
- 広告出稿・Instagram の記録は、取り込んでも消えません

> 要確認：取り込みの頻度（毎週・毎月など）と担当を決めてください。取り込まないと、着工棟数などの数字が古いままになります。
', 80, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
