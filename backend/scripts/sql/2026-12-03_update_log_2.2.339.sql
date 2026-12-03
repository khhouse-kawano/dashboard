-- =====================================================================
-- v2.2.339 左のメニュー：見出しごとに開閉・幅を変えられる・アイコンだけの細い表示・紺の背景。メニューの表（menu_item）・ユーザーごとの状態（user_state） ＋ update_log ＋ 業務ガイド ＋ テーブル定義書
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。
-- ⚠️ 先に 2026-12-03_menu_item_user_state.sql（表を作る）を流すこと。メニューの行はこのファイルの末尾で入れる。⚠️ update_log の INSERT は1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.339', '2026-12-03', '左のメニューを「数値管理」「顧客管理」などの見出しごとにまとめ、見出しを押すと開いたり閉じたりできるようにしました。メニューの右の端をドラッグすると幅を変えられ、ヘッダーの左上の「≡」でアイコンだけの細い表示にできます。開閉と幅は、ログインしている人ごとに覚えます。');

-- (append339: bk/menu339.sql)
-- ---------------------------------------------------------------
-- 左のメニュー（menu_item）。backend/scripts/menu/build-menu-sql.ts で作成。元は frontend/src/components/menu/menuDefaults.ts
-- ⚠️ 先に menu_item の表があること（2026-12-03_menu_item_user_state.sql）。⚠️ 原稿に無い項目は消す（原稿が正）
-- ---------------------------------------------------------------
-- order（16項目・見出し 数値管理・顧客管理・予算管理・KPI推移・イベント管理）
DELETE FROM menu_item WHERE category = 'order' AND menu_key NOT IN ('company', 'team_summary', 'rank', 'map', 'list', 'database', 'insideSales', 'shop', 'customer', 'budget', 'shopTrend', 'customerTrend', 'calendar', 'campaign', 'photo', 'ownersHouseAdmin');
INSERT INTO menu_item (category, menu_key, heading, heading_sort, sort, label, path, icon, authority, sp_show, match_paths, exact_match, admin_mark, pending, show_flag) VALUES
  ('order', 'company', '数値管理', 10, 10, '全社報告用フォーマット', '/company', 'fa-rainbow', '', 1, '/company,/quarterSummary', 0, 0, 0, 1),
  ('order', 'team_summary', '数値管理', 10, 20, 'チームサマリー', '/teamSummary', 'fa-people-group', '', 1, '/teamSummary', 0, 0, 0, 1),
  ('order', 'rank', '数値管理', 10, 30, '店舗・担当別反響', '/rank', 'fa-person', '', 1, '', 1, 0, 0, 1),
  ('order', 'map', '数値管理', 10, 40, '反響MAP', '/map', 'fa-map', '', 1, '', 1, 0, 0, 1),
  ('order', 'list', '顧客管理', 20, 50, '反響一覧', '/list', 'fa-phone', '', 1, '', 1, 0, 0, 1),
  ('order', 'database', '顧客管理', 20, 60, '顧客DB', '/database', 'fa-magnifying-glass', '', 1, '', 1, 0, 0, 1),
  ('order', 'insideSales', '顧客管理', 20, 70, 'ISカレンダー', '/insideSales', 'fa-headset', 'insideSales,Master', 1, '', 0, 1, 0, 1),
  ('order', 'shop', '予算管理', 30, 80, '店舗別広告費', '/shop', 'fa-chart-pie', '', 0, '', 1, 0, 0, 1),
  ('order', 'customer', '予算管理', 30, 90, '販促媒体別広告費', '/customer', 'fa-mobile-screen', '', 0, '', 1, 0, 0, 1),
  ('order', 'budget', '予算管理', 30, 100, '予算詳細', '/budget', 'fa-money-check', 'BrandAdmin,Master', 0, '', 0, 1, 0, 1),
  ('order', 'shopTrend', 'KPI推移', 40, 110, '店舗別反響推移', '/shopTrend', 'fa-shop', '', 0, '', 1, 0, 0, 1),
  ('order', 'customerTrend', 'KPI推移', 40, 120, '販促媒体別反響推移', '/customerTrend', 'fa-chart-bar', '', 0, '', 1, 0, 0, 1),
  ('order', 'calendar', 'イベント管理', 50, 130, 'カレンダー', '/calendar', 'fa-calendar', '', 0, '', 1, 0, 0, 1),
  ('order', 'campaign', 'イベント管理', 50, 140, 'キャンペーン管理', '/campaign', 'fa-calendar-days', 'BrandAdmin,Master', 0, '/campaign,/editcampaign', 0, 1, 0, 1),
  ('order', 'photo', 'イベント管理', 50, 150, 'K-snap登録', '/photo', 'fa-camera', '', 0, '', 0, 0, 0, 1),
  ('order', 'ownersHouseAdmin', 'イベント管理', 50, 160, 'オーナーズハウス', '/ownersHouseAdmin', 'fa-house-chimney', '', 0, '', 1, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);
-- spec（20項目・見出し 数値管理・顧客管理・予算管理・KPI推移・土地仕入）
DELETE FROM menu_item WHERE category = 'spec' AND menu_key NOT IN ('company', 'team_summary', 'rank', 'map', 'list', 'database', 'property', 'shop', 'customer', 'budget', 'shopTrend', 'customerTrend', 'landDashboard', 'landDaily', 'landDeals', 'landVendors', 'landAnalysis', 'landMember', 'landTargets', 'landSettings');
INSERT INTO menu_item (category, menu_key, heading, heading_sort, sort, label, path, icon, authority, sp_show, match_paths, exact_match, admin_mark, pending, show_flag) VALUES
  ('spec', 'company', '数値管理', 10, 10, '全社報告用フォーマット', '/company', 'fa-rainbow', '', 1, '/company,/quarterSummary', 0, 0, 0, 1),
  ('spec', 'team_summary', '数値管理', 10, 20, 'チームサマリー', '/teamSummary', 'fa-people-group', '', 1, '/teamSummary', 0, 0, 0, 1),
  ('spec', 'rank', '数値管理', 10, 30, '店舗・担当別反響', '/rank', 'fa-person', '', 1, '', 1, 0, 0, 1),
  ('spec', 'map', '数値管理', 10, 40, '反響MAP', '/map', 'fa-map', '', 1, '', 1, 0, 0, 1),
  ('spec', 'list', '顧客管理', 20, 50, '反響一覧', '/list', 'fa-phone', '', 1, '', 1, 0, 0, 1),
  ('spec', 'database', '顧客管理', 20, 60, '顧客DB', '/database', 'fa-magnifying-glass', '', 1, '', 1, 0, 0, 1),
  ('spec', 'property', '顧客管理', 20, 70, '物件DB', '/property', 'fa-house', '', 0, '', 0, 0, 0, 1),
  ('spec', 'shop', '予算管理', 30, 80, '店舗別広告費', '/shop', 'fa-chart-pie', '', 0, '', 1, 0, 0, 1),
  ('spec', 'customer', '予算管理', 30, 90, '販促媒体別広告費', '/customer', 'fa-mobile-screen', '', 0, '', 1, 0, 0, 1),
  ('spec', 'budget', '予算管理', 30, 100, '予算詳細', '/budget', 'fa-money-check', 'BrandAdmin,Master', 0, '', 0, 1, 0, 1),
  ('spec', 'shopTrend', 'KPI推移', 40, 110, '店舗別反響推移', '/shopTrend', 'fa-shop', '', 0, '', 1, 0, 0, 1),
  ('spec', 'customerTrend', 'KPI推移', 40, 120, '販促媒体別反響推移', '/customerTrend', 'fa-chart-bar', '', 0, '', 1, 0, 0, 1),
  ('spec', 'landDashboard', '土地仕入', 50, 130, '仕入ダッシュボード', '/landDashboard', 'fa-chart-line', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landDaily', '土地仕入', 50, 140, '日次・アプローチ', '/landDaily', 'fa-shoe-prints', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landDeals', '土地仕入', 50, 150, '仕入案件一覧', '/landDeals', 'fa-map-location-dot', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landVendors', '土地仕入', 50, 160, '業者マスタ', '/landVendors', 'fa-building', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landAnalysis', '土地仕入', 50, 170, '仕入分析', '/landAnalysis', 'fa-magnifying-glass-chart', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landMember', '土地仕入', 50, 180, '個人別実績', '/landMember', 'fa-user', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landTargets', '土地仕入', 50, 190, '目標・月次入力', '/landTargets', 'fa-bullseye', '', 0, '', 0, 0, 0, 1),
  ('spec', 'landSettings', '土地仕入', 50, 200, '仕入設定', '/landSettings', 'fa-gear', '', 0, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);
-- used（8項目・見出し 数値管理・顧客管理・予算管理・KPI推移）
DELETE FROM menu_item WHERE category = 'used' AND menu_key NOT IN ('company', 'rank', 'map', 'callq_used', 'list_renove', 'database', 'budget', 'shopTrend');
INSERT INTO menu_item (category, menu_key, heading, heading_sort, sort, label, path, icon, authority, sp_show, match_paths, exact_match, admin_mark, pending, show_flag) VALUES
  ('used', 'company', '数値管理', 10, 10, '全社報告用フォーマット', '/company', 'fa-rainbow', '', 1, '/company,/quarterSummary', 0, 0, 0, 1),
  ('used', 'rank', '数値管理', 10, 20, '店舗・担当別反響', '/rank', 'fa-person', '', 1, '', 1, 0, 0, 1),
  ('used', 'map', '数値管理', 10, 30, '反響MAP', '/map', 'fa-map', '', 1, '', 1, 0, 0, 1),
  ('used', 'callq_used', '顧客管理', 20, 40, '今日の架電キュー', '/usedCallQueue', 'fa-phone-volume', '', 1, '', 1, 0, 0, 1),
  ('used', 'list_renove', '顧客管理', 20, 50, '反響一覧', '/list?shop=renove', 'fa-phone', '', 1, '', 1, 0, 0, 1),
  ('used', 'database', '顧客管理', 20, 60, '顧客DB', '/database', 'fa-magnifying-glass', '', 1, '', 1, 0, 0, 1),
  ('used', 'budget', '予算管理', 30, 70, '予算詳細', '/budget', 'fa-money-check', 'BrandAdmin,Master', 0, '', 0, 1, 0, 1),
  ('used', 'shopTrend', 'KPI推移', 40, 80, '店舗別反響推移', '/shopTrend', 'fa-shop', '', 0, '', 1, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);
-- realty（21項目・見出し 日々の行動・集計・分析・入力・台帳・点検・管理・Dashboard）
DELETE FROM menu_item WHERE category = 'realty' AND menu_key NOT IN ('callq', 'navi', 'dash', 'sales', 'bmonthly', 'lost', 'leads', 'buyleads', 'deals', 'resale', 'ledger', 'srep', 'renew', 'weekly', 'quality', 'comp', 'manual', 'settings', 'company', 'report', 'property');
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
  ('realty', 'property', 'Dashboard', 50, 210, '掲載物件一覧', '/property', 'fa-building', '', 1, '', 0, 0, 0, 1)
  ON DUPLICATE KEY UPDATE heading = VALUES(heading), heading_sort = VALUES(heading_sort), sort = VALUES(sort), label = VALUES(label),
    path = VALUES(path), icon = VALUES(icon), authority = VALUES(authority), sp_show = VALUES(sp_show), match_paths = VALUES(match_paths),
    exact_match = VALUES(exact_match), admin_mark = VALUES(admin_mark), pending = VALUES(pending), show_flag = VALUES(show_flag);

-- (append339: bk/guide339.sql)
-- ---------------------------------------------------------------
-- 業務ガイドの記事（1本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- common/screen-104.md：左のメニュー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '左のメニュー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('左のメニュー', 'common', '画面の使い方', '左のメニューは見出しごとにまとまり、開閉・幅・アイコンだけの表示を人ごとに覚えます（2026年12月から）。', '画面の左にある紺色のメニューです。各画面へ移るときに使います。2026年12月から、項目を「数値管理」「顧客管理」などの見出しごとにまとめ、見出しの開閉・メニューの幅・アイコンだけの細い表示を選べるようになりました。選んだ状態はログインしている人ごとに覚えるので、別のパソコンで開いても同じ形で出ます。

## 見出し（注文営業）
- **数値管理**：全社報告用フォーマット・チームサマリー・店舗・担当別反響・反響MAP
- **顧客管理**：反響一覧・顧客DB・ISカレンダー
- **予算管理**：店舗別広告費・販促媒体別広告費・予算詳細
- **KPI推移**：店舗別反響推移・販促媒体別反響推移
- **イベント管理**：カレンダー・キャンペーン管理・K-snap登録・オーナーズハウス

建売営業・中古リノベも同じ見出しでまとめています（建売営業は「土地仕入」の見出しもあります）。権限で見られない項目はメニューに出ません。

## 見出しを開く・閉じる
- 見出しの名前を押すと、その見出しの項目を隠したり出したりできます
- はじめは全部の見出しが開いています。あまり使わない見出しは閉じておくとメニューが短くなります
- 閉じた見出しは、次に開いたときも閉じたままです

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

-- (append339: bk/tabledef339.sql)
-- ---------------------------------------------------------------
-- テーブル定義書（2 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.339）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- menu_item：左のメニューの項目
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('menu_item', '左のメニューの項目', 'common', '画面の左のメニューに出す項目（v2.2.339）。1行＝事業 × 項目1つ。
読むのは ② の GET menu_items（features/menuItems.ts）。画面は frontend/src/components/menu/（届かないときは画面の中の menuDefaults.ts で出す）。
⚠️ 元の原稿は frontend/src/components/menu/menuDefaults.ts。項目を足す・直すときはそこを直し、backend/scripts/menu/build-menu-sql.ts で SQL を作って版の update_log の SQL の末尾に入れる（原稿に無い項目は消える）。
⚠️ 見られる権限はメニューの入口だけ。ページの権限は各ページが守る。', '改修', '2.2.339', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'menu_item' AND column_name NOT IN ('id', 'category', 'menu_key', 'heading', 'heading_sort', 'sort', 'label', 'path', 'icon', 'authority', 'sp_show', 'match_paths', 'exact_match', 'admin_mark', 'pending', 'show_flag', 'updated_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('menu_item', 'id', '連番', '改修', '2.2.339', NOW()),
  ('menu_item', 'category', '事業（order 注文営業 / spec 建売営業 / used 中古リノベ / realty 不動産企画係）', '改修', '2.2.339', NOW()),
  ('menu_item', 'menu_key', '項目の名前（事業の中で重ならない）。件数の札（未同期・来場未入力など）もこれで付ける', '改修', '2.2.339', NOW()),
  ('menu_item', 'heading', '見出し（例 数値管理・顧客管理）。見出しを押すと開閉する', '改修', '2.2.339', NOW()),
  ('menu_item', 'heading_sort', '見出しの並び（小さい順）', '改修', '2.2.339', NOW()),
  ('menu_item', 'sort', '項目の並び（小さい順）', '改修', '2.2.339', NOW()),
  ('menu_item', 'label', 'メニューに出す名前', '改修', '2.2.339', NOW()),
  ('menu_item', 'path', '開くページの URL（1段。例 /database）', '改修', '2.2.339', NOW()),
  ('menu_item', 'icon', 'Font Awesome のアイコン名（例 fa-magnifying-glass）', '改修', '2.2.339', NOW()),
  ('menu_item', 'authority', '見られる権限（カンマ区切り。空は全員）', '改修', '2.2.339', NOW()),
  ('menu_item', 'sp_show', '1 ＝ スマホのメニューにも出す', '改修', '2.2.339', NOW()),
  ('menu_item', 'match_paths', '選ばれた表示にする URL（カンマ区切り。含んでいれば選ばれた表示。空は path で決める）', '改修', '2.2.339', NOW()),
  ('menu_item', 'exact_match', '1 ＝ URL が path と同じときだけ選ばれた表示 / 0 ＝ path を含んでいれば', '改修', '2.2.339', NOW()),
  ('menu_item', 'admin_mark', '1 ＝ 鍵の印を出す（見られる人を限った項目）', '改修', '2.2.339', NOW()),
  ('menu_item', 'pending', '1 ＝ 「移行中」の札を出す', '改修', '2.2.339', NOW()),
  ('menu_item', 'show_flag', '1 ＝ 出す / 0 ＝ 出さない', '改修', '2.2.339', NOW()),
  ('menu_item', 'updated_at', '最後に変えた日時', '改修', '2.2.339', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- user_state：ユーザーごとの画面の状態
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('user_state', 'ユーザーごとの画面の状態', 'common', 'ログインしている人ごとに、画面の状態を覚えておく表（v2.2.339）。1行＝人 × 状態1つ。
読むのは ② の GET user_state、書くのは POST user_state_save（features/userState.ts）。誰の状態かはトークンで決める（画面から人を指定できない）。
画面は frontend/src/shared/userState/（useUserState）。ブラウザにも写しを残し、② に届かないときは写しで動く。
⚠️ 使える名前（state_key）は ② の USER_STATE_KEYS と画面の keys.ts に書いたものだけ。新しい状態を覚えさせるときは両方に足す。
⚠️ 1つの中身は 16KB まで。', '改修', '2.2.339', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'user_state' AND column_name NOT IN ('staff_id', 'state_key', 'value', 'updated_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('user_state', 'staff_id', 'ログインしている人（staff.id）', '改修', '2.2.339', NOW()),
  ('user_state', 'state_key', '状態の名前。menu.headings（左のメニューの閉じた見出し）・menu.collapsed（アイコンだけの表示）・menu.width（左のメニューの幅）', '改修', '2.2.339', NOW()),
  ('user_state', 'value', '状態の中身（JSON）。例 menu.headings は事業ごとの閉じた見出し、menu.width は幅（px）', '改修', '2.2.339', NOW()),
  ('user_state', 'updated_at', '最後に変えた日時', '改修', '2.2.339', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
