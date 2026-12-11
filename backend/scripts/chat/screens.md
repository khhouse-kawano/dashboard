<!--
AI チャットの知識：開ける画面（表 chat_screen）。形は build-chat-sql.cjs の先頭のコメント。
元にしたもの：左のメニュー（menu/menuDefaults.ts）・ヘッダーの画面（header/headerScreens.tsx）・業務ガイドの記事・各画面の URL の読み方（v2.2.382 に調べた）。
⚠️ 原稿が正。⚠️ 画面を足す・URL の条件を変えたら直す（DRAFT_chat「ルールに足すもの」）。
⚠️ param は「URL で渡せる条件」。お客様の名前・電話・住所・メールで探すキーは書かない（チャットから渡さない）。
⚠️ divisions が空なら事業を問わない。authority が空なら全員（画面と ② が毎回確かめる）。
-->

## Claudeによる分析
- path: /claudeAnalysis
- menu: 数値管理
- divisions: order,spec,used
- pc_only: 1
- guide: Claudeによる分析
- note: URL から条件を読まない（開くだけ）
知りたいことを文章で頼むと、Claude がダッシュボードの数字を集めて深掘りし、次の打ち手まで書いたレポートを出す。

## 全社報告用フォーマット
- path: /company
- menu: 数値管理
- pc_only: 0
- guide: 全社報告用フォーマット
- param: startMonth | 開始月 | 202504
- param: endMonth | 終了月 | 202603
- param: year | 年度 | 2025
- note: 
年度（または選んだ期間）の予算と契約実績を、グループから担当まで。

## チームサマリー（注文・建売）
- path: /teamSummary
- menu: 数値管理
- divisions: order,spec
- pc_only: 0
- guide: チームサマリー（注文・建売）
- param: division | 事業（order / spec。無ければ選んでいる事業） | spec
- param: section | 課 | 鹿児島営業1課
- param: shop | 店舗 | KH鹿児島店
- param: from | 開始月 | 
- param: to | 終了月 | 
- param: mapPhase | 反響MAP の段階 | interview
- param: medium | 媒体で絞る | 
- note: age・budget・income・priority もペルソナの絞り込みとして読む
課・店舗・期間を選んで、販促媒体ごと・キャンペーンごと・月ごと・担当者ごとの歩留まり、反響MAP、商圏の市況情報、競合サマリー（注文）、Meta 広告の成果、お客様のペルソナ（年代・総予算・年収・重視項目）ごとの歩留まりを1画面で見る。

## マーケティング用
- path: /storeQuadrant
- menu: 数値管理
- divisions: order,spec
- authority: Master
- pc_only: 1
- guide: マーケティング用（店舗の4象限）
- param: division | 事業 | order
- param: startMonth | 開始月 | 
- param: endMonth | 終了月 | 
- param: mode | 評価方法 | absolute
- note: 
店舗ごとの来場率（横）と目標達成率（縦）を4つのまとまりに分けて見る。まとまりごとに、総反響・来場・次アポ・契約・契約率・目標達成率の表が出る。表ごとの「消化予算」で、使った広告費・各単価・昨年の同じ時期の契約単価をもとにした必要な広告予算と過不足も見られる（Master のみ）。

## 店舗・担当別反響
- path: /rank
- menu: 数値管理
- divisions: order,spec,used
- pc_only: 0
- guide: 店舗・担当別反響
- param: period | 対象の月または年（YYYY/MM か YYYY） | 2026/11
- note: 形が違えば今月
課・店舗・担当ごとの月の成績と、ランク別の見込み。

## 反響MAP
- path: /map
- menu: 数値管理
- divisions: order,spec,used
- pc_only: 0
- guide: 反響MAP
- param: from | 開始月 | 
- param: to | 終了月 | 
- param: phase | 段階 | interview
- param: medium | 媒体 | 
- param: brand | ブランド | KH
- param: shop | 店舗 | KH鹿児島店
- param: incomeFrom | 年収の下限 | 
- param: incomeTo | 年収の上限 | 
- param: contractType | 契約種別 | 
- note: 
お客様の住所を地図で見る。開いたときは直近6か月の来場済みのお客様（2026年12月から）。

## マーケット情報
- path: /market
- menu: 数値管理
- divisions: order,spec,used
- pc_only: 1
- guide: マーケット情報
- note: URL から条件を読まない（開くだけ）
県・市町村ごとに、政府の統計（人口・世帯数・建った家の数）と自社の反響・来場・契約・着工を並べ、自社のシェアを見る。

## 金利データ
- path: /loanRates
- menu: 数値管理
- divisions: order,spec,used
- pc_only: 1
- guide: 金利データ
- note: URL から条件を読まない（開くだけ）
商圏内の金融機関の住宅ローン金利（プラン別）と、毎月の金利分析レポート。

## 月次日報
- path: /dailyReports
- menu: 数値管理
- divisions: order,spec,used
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「月次日報」の画面（数値管理）。

## 営業別契約率
- path: /staffContractRate
- menu: 数値管理
- divisions: order,spec,used
- authority: 画面ごとの条件（headerScreens.tsx の allow）
- pc_only: 1
- guide: 営業別契約率
- param: department | 部 | 
- param: section | 課 | 
- param: shop | 店舗 | 
- note: 
営業ごとの商談顧客数・次アポ・契約と、担当変更理由。

## 契約数ランキング
- path: /ranking
- menu: 数値管理
- divisions: order,spec,used
- pc_only: 1
- guide: 契約数ランキング
- note: URL から条件を読まない（開くだけ）
個人・店舗ごとの契約数の順位。

## 重複反響サマリー
- path: /duplicateInquiry
- menu: 数値管理
- divisions: order,spec,used
- pc_only: 1
- guide: 重複反響サマリー
- param: startMonth | 開始月 | 
- param: endMonth | 終了月 | 
- param: area | エリア | 
- note: 既定は6か月前〜最新月
他ブランドにも問い合わせているお客様の数と、その先。どの反響媒体で重なっているか。

## アクセス解析
- path: /accessAnalysis
- menu: 数値管理
- divisions: order,spec,used
- authority: Master,BrandAdmin
- pc_only: 1
- guide: アクセス解析
- note: URL から条件を読まない（開くだけ）
各ブランドサイトのタグの発行と、着地ページ・流入元・Meta 広告・広告の業者ごとのアクセスと CV の解析。

## 架電状況（注文）
- path: /callStatusOrder
- menu: 数値管理
- divisions: order
- pc_only: 1
- guide: 架電状況
- param: from | 開始月（YYYY-MM） | 2026-10
- param: to | 終了月（YYYY-MM） | 2026-11
- note: 
店舗・担当ごとの架電の数・アポ・来場と、インサイドセールスの対応の数を月ごとに見る。期間を選んで読む。

## 紹介キャンペーン（/introductorySummary）
- path: /introductorySummary
- menu: 数値管理
- divisions: order,spec,used
- pc_only: 1
- param: shop | 店舗 | 
- param: area | エリア | 
- param: source | 流入元 | 
- note: 
「紹介キャンペーン」の画面（数値管理）。

## 集客イベント（/eventSummary）
- path: /eventSummary
- menu: 数値管理
- divisions: order,spec,used
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「集客イベント」の画面（数値管理）。

## Google口コミ
- path: /googleReview
- menu: 数値管理
- divisions: order,spec,used
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「Google口コミ」の画面（数値管理）。

## 反響一覧
- path: /list
- menu: 顧客管理
- divisions: order,spec,used
- pc_only: 0
- guide: 反響一覧
- param: startMonth | 開始月（YYYYMM） | 202611
- param: endMonth | 終了月（YYYYMM） | 202612
- param: shop | 区分（中古リノベだけ。portal_sell / portal_buy / renove など） | renove
- note: ⚠️ 店舗・担当・媒体の絞り込みは URL から読まない（DRAFT_chat の1版目で URL 対応が要る）。既定は1か月前〜当月
届いた反響の確認・割り振り・取込をする画面。

## 顧客DB
- path: /database
- menu: 顧客管理
- divisions: order,spec,used
- pc_only: 0
- guide: 顧客DB
- param: shop | 店舗 | 
- param: staff | 担当営業 | 
- param: register | 反響日など | 
- param: reserve | 来場予約 | 
- param: rank | ランク | 
- param: medium | 媒体 | 
- param: status | 状況 | 
- param: callStatus | 架電ステータス | 
- param: page | ページ | 2
- param: perPage | 表示件数（20 / 50 / 100 / 500） | 50
- param: id | 顧客の編集を開く | 
- note: ⚠️ name・phone・address・mail（お客様の情報で探すキー）はチャットから渡さない。事業ごとに使えるキーが違う（注文だけ：introductory・event・school など、建売だけ：follow・area など）。キーの意味の一部は推測
お客様の検索と、商談の日付・ステータス・ランクの入力。

## ISカレンダー
- path: /insideSales
- menu: 顧客管理
- divisions: order
- authority: insideSales,Master
- pc_only: 0
- guide: ISカレンダー
- param: view | 表示（day / week） | day
- param: date | 日 | 
- param: week | 週 | 
- param: staff | 担当 | 
- note: 
インサイドセールスの架電の記録を、週・日のカレンダーで見る（管理者・インサイドセールスだけ）。

## ブラックリスト設定
- path: /blackList
- menu: 顧客管理
- divisions: order,spec,used
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「ブラックリスト設定」の画面（顧客管理）。

## 事後アンケート
- path: /afterInterview
- menu: 顧客管理
- divisions: order,spec,used
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「事後アンケート」の画面（顧客管理）。

## アンバサダー反響
- path: /ambassadorInquiry
- menu: 顧客管理
- divisions: order,spec,used
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「アンバサダー反響」の画面（顧客管理）。

## 紹介キャンペーン（/introductoryInquiry）
- path: /introductoryInquiry
- menu: 顧客管理
- divisions: order,spec,used
- pc_only: 1
- param: from | 開始 | 
- param: to | 終了 | 
- param: filter | 絞り込み | 
- param: shop | 店舗 | 
- param: keyword | キーワード | 
- note: 
「紹介キャンペーン」の画面（顧客管理）。

## 集客イベント（/eventInquiry）
- path: /eventInquiry
- menu: 顧客管理
- divisions: order,spec,used
- pc_only: 1
- param: title | イベント名 | 
- param: shop | 店舗 | 
- param: date | 日 | 
- param: time | 時間 | 
- param: visited | 来場 | 
- note: 
「集客イベント」の画面（顧客管理）。

## おうちづくりフェスタ2026
- path: /festa
- menu: 顧客管理
- divisions: order,spec,used
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「おうちづくりフェスタ2026」の画面（顧客管理）。

## 土地情報
- path: /estate
- menu: 土地情報
- divisions: order
- authority: 画面ごとの条件（headerScreens.tsx の allow）
- pc_only: 1
- guide: 土地情報
- param: sort | 並び | 
- param: dir | asc / desc | asc
- note: ほかのキーは未確認
拡張機能で集めたポータルの土地を、市区町村・学校区・価格・坪数などで絞って一覧と地図で探し、選んだ物件をまとめてポータルで開く画面（注文営業。2026年12月から）。

## 店舗別広告費
- path: /shop
- menu: 予算管理
- divisions: order,spec
- pc_only: 1
- guide: 店舗別広告費
- note: URL から条件を読まない（開くだけ）
店舗ごとの歩留まりと、1件あたりの広告費。

## 販促媒体別広告費
- path: /customer
- menu: 予算管理
- divisions: order,spec
- pc_only: 1
- guide: 販促媒体別広告費
- note: URL から条件を読まない（開くだけ）
媒体ごとの歩留まりと、1件あたりの広告費。

## 予算詳細
- path: /budget
- menu: 予算管理
- divisions: order,spec,used
- authority: BrandAdmin,Master
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「予算詳細」の画面（予算管理）。

## 店舗別反響推移
- path: /shopTrend
- menu: KPI推移
- divisions: order,spec,used
- pc_only: 1
- param: startMonth | 開始月（YYYYMM） | 202601
- param: endMonth | 終了月（YYYYMM） | 202611
- note: 
「店舗別反響推移」の画面。

## 販促媒体別反響推移
- path: /customerTrend
- menu: KPI推移
- divisions: order,spec
- pc_only: 1
- guide: 反響推移（販促媒体別・店舗別）
- param: startMonth | 開始月（YYYYMM） | 202601
- param: endMonth | 終了月（YYYYMM） | 202611
- note: 注文・建売だけ URL を読む
月ごとの反響・来場・次アポ・契約の推移。

## カレンダー
- path: /calendar
- menu: イベント管理
- divisions: order
- pc_only: 1
- guide: カレンダー
- param: id | 予定の編集を開く | 
- note: 
店舗のイベント予定と、イベントごとの来場の記録（総新規・有効新規・次アポ・管理客）。

## キャンペーン管理
- path: /campaign
- menu: イベント管理
- divisions: order
- authority: BrandAdmin,Master
- pc_only: 1
- guide: キャンペーン管理
- param: tab | タブ（summary / list） | summary
- param: start | 開始月（YYYY/MM） | 2026/10
- param: end | 終了月（YYYY/MM） | 2026/11
- param: brand | ブランド | 
- param: shop | 店舗 | 
- param: q | キャンペーン名 | 
- param: view | 表示（campaign / brandShop） | brandShop
- note: tab 以外は summary タブのとき
キャンペーンのフォームを作る・キャンペーンごとの反響から契約までの数を見る画面（管理者）。

## K-snap登録
- path: /photo
- menu: イベント管理
- divisions: order
- pc_only: 1
- guide: K-snap登録
- note: URL から条件を読まない（開くだけ）
施工写真をお客様向けギャラリーに載せる。

## オーナーズハウス
- path: /ownersHouseAdmin
- menu: イベント管理
- divisions: order
- pc_only: 1
- guide: オーナーズハウス
- param: kind | 種別 | 
- param: visibility | 公開（0 / 1） | 1
- param: pref | 県 | 
- param: q | キーワード | 
- note: 
オーナーズハウス・モデルハウスの物件の管理（サイトに出す内容と地図の位置）。

## オーナーズハウス募集
- path: /ownersHouse
- menu: イベント管理
- divisions: order,spec,used
- pc_only: 1
- guide: オーナーズハウス募集
- note: URL から条件を読まない（開くだけ）
オーナー様が「ご自宅を見学先として登録してよい」と応募した一覧。写真・見どころの確認。

## 集客イベント（/eventForm）
- path: /eventForm
- menu: イベント管理
- divisions: order,spec,used
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「集客イベント」の画面（イベント管理）。

## 他社広告ライブラリ
- path: /competitorAds
- menu: 他社動向
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「他社広告ライブラリ」の画面（他社動向）。

## 他社資料
- path: /competitorMaterials
- menu: 他社動向
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「他社資料」の画面（他社動向）。

## 競合サマリー
- path: /competitorSummary
- menu: 他社動向
- pc_only: 1
- guide: 競合サマリー
- param: section | 課 | 
- param: shop | 店舗 | 
- param: q | キーワード | 
- note: 
競合した会社ごとに、どれだけ競合し、何件勝って何件負けたか（勝率）を、ブランド別に見る画面。勝因・敗因も読める。

## Claudeによる競合分析
- path: /competitorReports
- menu: 他社動向
- pc_only: 1
- guide: Claudeによる分析
- note: URL から条件を読まない（開くだけ）
知りたいことを文章で頼むと、Claude がダッシュボードの数字を集めて深掘りし、次の打ち手まで書いたレポートを出す。

## 店舗編集
- path: /editShop
- menu: システム管理
- pc_only: 1
- guide: 店舗編集
- note: URL から条件を読まない（開くだけ）
店舗の名簿（ブランド・店舗名・事業部・課・エリアと、各画面に出すかどうかのスイッチ）を直す・足す画面。

## スタッフ編集・追加
- path: /editStaff
- menu: システム管理
- pc_only: 1
- guide: スタッフ編集・追加
- param: period | 年度 | 
- param: section | 課 | 
- param: shop | 店舗 | 
- param: status | 在籍 | 
- param: position | 役職 | 
- note: 
人事の名簿（年度・所属・店舗・役職・在籍の状態と、各画面に出すかどうかのスイッチ）を直す・足す画面。

## 権限編集
- path: /editAuth
- menu: システム管理
- pc_only: 1
- guide: 権限編集
- note: URL から条件を読まない（開くだけ）
Dashboard にログインできる人（氏名・権限・担当事業・メールアドレス）を直す・作る画面。

## ローン情報更新
- path: /uploadLoan
- menu: システム管理
- authority: Master
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「ローン情報更新」の画面（システム管理）。

## セキュリティログ
- path: /securityLog
- menu: システム管理
- authority: Master
- pc_only: 1
- guide: セキュリティログ
- param: from | 開始日 | 
- param: to | 終了日 | 
- param: event | イベント | 
- param: flagged | 要注意だけ | 1
- note: 期間が空なら直近7日
ログイン・ログアウトと、失敗・エラーの記録を見て、不審なアクセスを見つける画面（管理者だけ）。

## ポータル連携ログ
- path: /syncLog
- menu: システム管理
- authority: Master
- pc_only: 1
- guide: ポータル連携ログ
- param: from | 開始日 | 
- param: to | 終了日 | 
- param: task | タスク | 
- param: status | 結果 | 
- note: 期間が空なら直近7日
ポータルの反響・集計・いえらぶの物件などの自動取り込みが、成功したか・失敗したか（理由つき）を見る画面（管理者だけ）。

## アクセス記録
- path: /accessLog
- menu: システム管理
- authority: Master
- pc_only: 1
- guide: アクセス記録
- param: from | 開始日 | 
- param: to | 終了日 | 
- param: staff | スタッフ | 
- param: path | 画面のパス | /list
- note: 
だれが・いつ・どの画面を開いたか、画面ごと・担当者ごとの回数を見る画面（管理者だけ）。

## 共有レポート
- path: /sharedReports
- menu: システム管理
- authority: 画面ごとの条件（headerScreens.tsx の allow）
- pc_only: 1
- guide: 共有レポート
- note: URL から条件を読まない（開くだけ）
分析のレポートをURLで共有する。URLはダッシュボードにログインしている人だけが開ける。共有の一覧・止め方。

## 予算テーブル
- path: /budgetTable
- menu: システム管理
- authority: Master,BrandAdmin
- pc_only: 1
- guide: 予算テーブル
- note: URL から条件を読まない（開くだけ）
登録されている広告費を一覧で確かめ、CSV で広告費をまとめて追加する画面（管理者・ブランド管理者だけ）。

## 架電ステータス
- path: /callStatusSettings
- menu: システム管理
- authority: Master,insideSales
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「架電ステータス」の画面（システム管理）。

## テーブル定義書
- path: /tableDefinition
- menu: システム管理
- authority: Master（テーブル定義書の担当だけ）
- pc_only: 1
- guide: テーブル定義書
- param: table | テーブル | 
- param: q | キーワード | 
- param: business | 事業 | 
- note: 
Dashboard のデータの入れ物（テーブル）と、その項目の意味を調べる画面（管理者だけ・見るだけ）。

## SatBaseサマリー
- path: /satbase
- menu: システム管理
- authority: Master
- pc_only: 1
- param: keyword | キーワード | 
- param: progress | 進捗 | 
- param: sales | 販売状況 | 
- param: pref | 県 | 
- param: team | チーム | 
- note: 
「SatBaseサマリー」の画面。

## 土地情報の取り込み状況
- path: /estateImportStatus
- menu: システム管理
- authority: Master
- pc_only: 1
- guide: 土地情報の取り込み状況
- note: URL から条件を読まない（開くだけ）
土地情報DBの拡張機能で取り込んだ物件の数（サイト別・社員別）と、読み取りエラーを見る画面（管理者だけ。2026年12月から）。

## 販促媒体設定
- path: /mediaSettings
- menu: システム管理
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「販促媒体設定」の画面（システム管理）。

## アンバサダー管理
- path: /ambassador
- menu: システム管理
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「アンバサダー管理」の画面（システム管理）。

## 集客イベント広告費
- path: /eventBudget
- menu: システム管理
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「集客イベント広告費」の画面（システム管理）。

## 架電状況（建売）
- path: /callStatusSpec
- menu: 数値管理
- divisions: spec
- pc_only: 1
- guide: 架電状況
- param: from | 開始月（YYYY-MM） | 2026-10
- param: to | 終了月（YYYY-MM） | 2026-11
- note: 
店舗・担当ごとの架電の数・アポ・来場と、インサイドセールスの対応の数を月ごとに見る。期間を選んで読む。

## 物件DB
- aliases: 掲載物件一覧
- path: /property
- menu: 顧客管理
- divisions: spec,realty
- pc_only: 1
- guide: 物件DB
- param: shop | 店舗 | 
- param: rank | ランク | 
- param: staff | 担当 | 
- param: contract | 契約 | 
- param: page | ページ | 
- param: perPage | 表示件数 | 
- note: 
建売の物件の一覧と、ポータルへの掲載状況。

## 仕入ダッシュボード
- path: /landDashboard
- menu: 土地仕入
- divisions: spec
- pc_only: 1
- guide: 仕入ダッシュボード（建売営業）
- param: scope | 範囲 | 
- param: month | 月 | 
- note: 
土地仕入れの KPI（業者AP・情報取得・社長提案・買付・契約・仕入区画）の実績と目標、買付の返答期日アラート、案件化待ち、担当者別・エリア別・月次推移。

## 日次・アプローチ
- path: /landDaily
- menu: 土地仕入
- divisions: spec
- pc_only: 1
- guide: 日次・アプローチ（建売営業）
- param: memberId | メンバー | 
- param: date | 日 | 
- note: 
業者へのアプローチを1件ずつ記録する。まとめ入力（件数だけ）、簡易日報、日別の記録、案件化待ち。

## 仕入案件一覧
- path: /landDeals
- menu: 土地仕入
- divisions: spec
- pc_only: 1
- guide: 仕入案件一覧（建売営業）
- param: q | キーワード | 
- param: status | 状況 | 
- param: kind | 種別 | 
- param: month | 月 | 
- param: settled | 決済済み | 1
- note: 
土地の仕入案件の一覧と登録・編集。ステータス、買付の返答、事業収支（買付上限）、失注理由、決済完了の実績。

## 業者マスタ
- path: /landVendors
- menu: 土地仕入
- divisions: spec
- pc_only: 1
- guide: 業者マスタ（建売営業）
- param: q | キーワード | 
- param: vkind | 業者の種別 | 
- param: rank | ランク | 
- note: 
土地の情報をくれる業者の一覧と登録・編集。ランク・温度感・最終接触・アプローチ数・買取実績。

## 仕入分析
- path: /landAnalysis
- menu: 土地仕入
- divisions: spec
- pc_only: 1
- guide: 仕入分析（建売営業）
- param: scope | 範囲 | 
- param: month | 月 | 
- note: 
土地仕入れのボトルネック診断（工程ごとの転換率の低下）、担当者別の転換率、達成率ヒートマップ、失注・見送りの要因、適正在庫。

## 個人別実績
- path: /landMember
- menu: 土地仕入
- divisions: spec
- pc_only: 1
- guide: 個人別実績（建売営業）
- param: memberId | メンバー | 
- param: scope | 範囲 | 
- param: month | 月 | 
- note: 
担当者1人の KPI の実績と目標、ボトルネック、年度の累計、エリアの中での比較、月次レビュー（育成フェーズ・ボトルネック・上長コメント）。

## 目標・月次入力
- path: /landTargets
- menu: 土地仕入
- divisions: spec
- pc_only: 1
- guide: 目標・月次入力（建売営業）
- param: month | 月 | 
- note: 
担当者ごとの月間目標・年間目標と、記録から数えられない実績の手入力。

## 仕入設定
- path: /landSettings
- menu: 土地仕入
- divisions: spec
- pc_only: 1
- guide: 仕入設定（建売営業）
- note: URL から条件を読まない（開くだけ）
土地仕入れチームの担当者（Dashboard のログインとの結び付け）、年度・アラート、適正在庫、選択肢、反響ソース、KPI の定義、更新履歴、仕入KPI管理からの取り込み。

## 架電状況（中古）
- path: /callStatusUsed
- menu: 数値管理
- divisions: used
- pc_only: 1
- guide: 架電状況
- param: from | 開始月（YYYY-MM） | 2026-10
- param: to | 終了月（YYYY-MM） | 2026-11
- note: 
店舗・担当ごとの架電の数・アポ・来場と、インサイドセールスの対応の数を月ごとに見る。期間を選んで読む。

## 今日の架電キュー（中古）
- path: /usedCallQueue
- menu: 顧客管理
- divisions: used
- pc_only: 0
- guide: 今日の架電キュー（中古リノベ）
- note: URL から条件を読まない（開くだけ）
次回架電日が今日までのお客様を並べ、1件ずつ架電を記録する画面（中古リノベ）。

## 今日の架電キュー（不動産企画係）
- path: /realtyCallQueue
- menu: 日々の行動
- divisions: realty
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「今日の架電キュー」の画面。

## 架電ナビ（一括査定）
- path: /realtyCallNavi
- menu: 日々の行動
- divisions: realty
- pc_only: 1
- guide: 架電ナビ（一括査定）（不動産企画係）
- note: URL から条件を読まない（開くだけ）
一括査定の売り反響への初回架電を、トークの①〜⑨に沿って伴走する。切り返し・自動聞き取り・通話の記録と履歴・分析。

## チームサマリー（不動産企画係）
- path: /summary
- menu: 集計・分析
- divisions: realty
- pc_only: 1
- guide: チームサマリー（注文・建売）
- note: URL から条件を読まない（開くだけ）
課・店舗・期間を選んで、販促媒体ごと・キャンペーンごと・月ごと・担当者ごとの歩留まり、反響MAP、商圏の市況情報、競合サマリー（注文）、Meta 広告の成果、お客様のペルソナ（年代・総予算・年収・重視項目）ごとの歩留まりを1画面で見る。

## 月次売上管理
- path: /realtySales
- menu: 集計・分析
- divisions: realty
- pc_only: 1
- guide: 月次売上管理（不動産企画係）
- note: URL から条件を読まない（開くだけ）
担当者別・月別の売上計上額（仲介手数料＋リフォーム粗利）、グラフ、確定売上・契約件数・リフォームの内訳。

## 月次媒介管理
- path: /realtyBaikaiMonthly
- menu: 集計・分析
- divisions: realty
- pc_only: 1
- guide: 月次媒介管理（不動産企画係）
- note: URL から条件を読まない（開くだけ）
担当者別・月別の媒介獲得件数、グラフ、買取の獲得・契約、媒介種別別・反響元別の件数。

## 失注・他決の分析
- path: /realtyLost
- menu: 集計・分析
- divisions: realty
- pc_only: 1
- guide: 失注・他決の分析（不動産企画係）
- note: URL から条件を読まない（開くだけ）
売り反響の追客終了・他決の理由、他決の決め手と他決先、商談の失注理由を、担当者別・反響元別に見る。

## 売り反響（一括査定）
- path: /leadSell
- menu: 入力・台帳
- divisions: realty
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「売り反響（一括査定）」の画面（入力・台帳）。

## 買い反響（ポータル）
- path: /leadBuy
- menu: 入力・台帳
- divisions: realty
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「買い反響（ポータル）」の画面（入力・台帳）。

## 商談案件管理
- path: /leadOpportunity
- menu: 入力・台帳
- divisions: realty
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「商談案件管理」の画面（入力・台帳）。

## 買取再販案件
- path: /leadResale
- menu: 入力・台帳
- divisions: realty
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「買取再販案件」の画面（入力・台帳）。

## 媒介獲得台帳
- path: /broker
- menu: 入力・台帳
- divisions: realty
- pc_only: 0
- note: URL から条件を読まない（開くだけ）
「媒介獲得台帳」の画面（入力・台帳）。

## 売主への販売報告
- aliases: 媒介更新履歴, データ品質チェック
- path: /realtyPending
- menu: 入力・台帳
- divisions: realty
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「売主への販売報告」の画面（入力・台帳）。

## 週次行動計画
- path: /realtyWeekly
- menu: 入力・台帳
- divisions: realty
- pc_only: 1
- guide: 週次行動計画（不動産企画係）
- note: URL から条件を読まない（開くだけ）
担当者ごとに、週の架電・追客・内見・商談の目標と実績を入れて、達成率を見る。

## コンプライアンス
- path: /realtyCompliance
- menu: 点検・管理
- divisions: realty
- pc_only: 1
- guide: コンプライアンス（不動産企画係）
- note: URL から条件を読まない（開くだけ）
取引ごとに、法令・社内ルールのチェック項目を確かめて記録する。

## 媒介・いえらぶ手順書
- path: /realtyManual
- menu: 点検・管理
- divisions: realty
- pc_only: 1
- guide: 媒介・いえらぶ手順書（不動産企画係）
- note: URL から条件を読まない（開くだけ）
媒介を取ってから、いえらぶに登録し、ポータルの買い反響が媒介獲得台帳につながるまでの手順と気をつけることを、画面の写真付きで読む。

## 設定・データ管理
- path: /realtySettings
- menu: 点検・管理
- divisions: realty
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「設定・データ管理」の画面（点検・管理）。

## 月次報告書
- path: /report
- menu: Dashboard
- divisions: realty
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「月次報告書」の画面（Dashboard）。

## 広告費シミュレーター
- path: /budgetSimulator
- menu: 反響管理
- authority: Master
- pc_only: 1
- note: URL から条件を読まない（開くだけ）
「広告費シミュレーター」の画面（反響管理）。
