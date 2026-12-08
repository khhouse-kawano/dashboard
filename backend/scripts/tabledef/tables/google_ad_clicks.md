---
table: google_ad_clicks
title: Google 広告のクリック情報
business: common
source: 改修
---
Google 広告の1クリック＝1行（v2.2.361）。主キーは gclid。
書くのは ② features/googleAds/importer.ts（Google Ads API の click_view。起動の2分後と6時間ごと。scheduler.ts）。初回は約90日前から、次からは最後の日の2日前から今日までを読み直して上書きする。
読むのは反響ごとの流入の一覧（request tracking_touches。features/tracking/touches.ts → list/TrackingTouches.tsx）。tracking_touches.gclid と結ぶ。
⚠️ 対象は .env の GOOGLE_ADS_ACCOUNTS の広告アカウント（MCC 国分ハウジンググループ経由）。⚠️ 画面に付けるのは PURE GROWTH の広告の着地だけ（googleAds/clicks.ts の GOOGLE_ADS_VENDORS）。
⚠️ Google が返すのは約90日前まで。それより古いクリックは取り込めない（取り込んだ行は消さない）。

## 列
- gclid: Google 広告のクリックID（tracking_touches.gclid と同じ値）
- brand: ブランドキー（GOOGLE_ADS_ACCOUNTS の左側。tracking_sites.brand と同じ）
- customer_id: 広告アカウントID（ハイフン無しの10桁）
- click_date: クリックした日（広告アカウントの時間帯）
- campaign_id: キャンペーンID
- campaign_name: キャンペーン名
- ad_group_id: 広告グループID（P-MAX などでは空）
- ad_group_name: 広告グループ名（広告グループの一覧から引く。P-MAX などでは空）
- keyword: 入札したキーワード（検索広告のときだけ。お客様が打ち込んだ語そのものではない）
- match_type: キーワードのマッチタイプ（EXACT 完全一致・PHRASE フレーズ一致・BROAD 部分一致）
- device: 端末（MOBILE・DESKTOP・TABLET など）
- network: 配信先（SEARCH 検索・SEARCH_PARTNERS・CONTENT ディスプレイ・YOUTUBE・DISCOVER・GMAIL・MAPS・MIXED（P-MAX など））
- click_type: クリックの種類（URL_CLICKS など）
- slot: 広告の位置（SEARCH_TOP・SEARCH_OTHER など）
- page_number: 検索結果のページ番号（検索のときだけ）
- imported_at: 最後に取り込んだ日時
