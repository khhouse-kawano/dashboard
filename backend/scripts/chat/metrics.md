<!--
AI チャットの知識：指標の定義（表 chat_metric）。形は build-chat-sql.cjs の先頭のコメント。
v2.2.382 にコード（teamSummary/kpi.ts・kpi/inquiryBasis.ts・marketing/adBudget.ts・quadrant.ts・analysis/adspend.ts・company/・quarterSummary/・staffContract.ts・analytics/views.ts）と業務ガイドから拾った。
⚠️ 原稿が正。⚠️ 数字は書かない（数字は logic の処理で出す）。⚠️ KPI・予算の定義を変える改修のときはここも直す。
⚠️ 中古リノベ（used）は、チームサマリー・マーケティング用・分析DBのビューの対象外（注文・建売だけ）。
-->

## 総反響
- aliases: 反響, 反響数, 問い合わせ数, リード数, register
- basis: both
- divisions: order,spec
- source: 顧客DB（master_data / master_data_kaeru）の反響日の列（register）。show_dashboard = 1 の行だけ
- logic: backend-express/src/features/teamSummary/kpi.ts（orderIn / kaeruIn）・backend-express/src/features/kpi/inquiryBasis.ts（countInquiryBasis）
- screens: /teamSummary,/customerTrend,/shopTrend,/customer,/shop,/quarterSummary,/storeQuadrant
- caution: 要確認：反響一覧でまだ顧客DBに取り込んでいない（未同期の）反響を含むか。数えているのは顧客DBの行。建売のマーケティング用は show_dashboard = 1 で絞り直す（marketing/quadrant.ts）
お客様から問い合わせ（反響）があった人数。実績日起算でも反響日起算でも反響日の月で数えるので同じ値になる。

## 来場
- aliases: 来場数, 来店, 面談, interview, visits
- basis: both
- divisions: order,spec
- source: 注文：面談日（interview）。空なら次アポ・審査・契約の日付で代える。建売：来場（interview）と物件案内（tour）の古いほう。空なら次アポ・審査・取得・申込・契約の古い日付
- logic: backend-express/src/features/teamSummary/kpi.ts（orderIn / kaeruIn）・backend-express/src/features/kpi/inquiryBasis.ts（ORDER.interview / SPEC.interview）
- screens: /teamSummary,/customerTrend,/customer,/shop,/quarterSummary,/storeQuadrant
- caution: 注文の実績日起算では、面談日が空で後の工程の月がばらばらな人が2つ以上の月に数えられることがある。建売の販促媒体別（analysis/adspend.ts）は「接触→来場→申込→契約」の4段で数え方が違う
お客様が来場して面談した人数。その先の工程まで進んだ人も来場したものとして数える。実績日起算は来場（面談）の日付の月、反響日起算は期間内に反響した人のうち来場以降の日付がどれかある人。

## 次アポ
- aliases: 次アポ数, 次回アポ, 第二面談, appointment
- basis: both
- divisions: order,spec
- source: 第二面談の日付（appointment）。審査（screening）・契約でも代える。建売は取得・申込も
- logic: backend-express/src/features/teamSummary/kpi.ts・backend-express/src/features/kpi/inquiryBasis.ts（ORDER.appointment / SPEC.appointment）
- screens: /teamSummary,/customerTrend,/customer,/quarterSummary,/storeQuadrant
- caution: 注文の実績日起算は、次アポの日付ではなく面談日の月で数える。建売の店舗別広告費には次アポの列が無い。「営業別契約率」の次アポは商談ログから数える別の指標
来場のあと、次の面談（第二面談）の約束まで進んだ人数。

## 契約
- aliases: 契約数, 成約, 受注, contract
- basis: both
- divisions: order,spec
- source: 注文：契約日（contract）があり状況が「契約済み」か「解約」。建売：自社の契約日か仲介の契約日（contract_broker）があり、状況が「契約済み」だけ
- logic: backend-express/src/features/teamSummary/kpi.ts・backend-express/src/features/kpi/inquiryBasis.ts（ORDER.contract / specContract）
- screens: /teamSummary,/customerTrend,/customer,/shop,/quarterSummary,/company,/storeQuadrant
- caution: 注文は解約も契約に含めるが、建売は含めない。全社報告・4半期サマリーの「契約実績」は数え方が別（[[契約実績]]）
契約した人数。実績日起算は契約日の月、反響日起算は期間内に反響した人のうち契約日がある人。

## 契約実績
- aliases: 契約実績（全社報告）, 契約件数, 月の契約数
- basis: actual
- divisions: order,spec,used
- source: 契約日（建売は仲介の契約日の分も足す）・状況（契約済み・解約）。店舗は shop_list の課で県・課にまとめる
- logic: backend-express/src/features/quarterSummary/calc.ts（contractStats）・frontend/src/components/company/companyAggregate.ts（aggregateContracts）
- screens: /company,/quarterSummary,/storeQuadrant
- caution: 全社報告の建売は状況を見ない。建売の Sランクは当月の契約だけ。中古リノベは件数ではなく粗利（万円）の合計を出し、解約と昨年実績は出さない。エリア別LP（kh-house.jp）の契約数もこの数え方（注文・県＝課）
全社報告用フォーマットの数え方で数えた月ごとの契約件数。Dashboard の公式の契約数（歩留まりの画面と合わせる）。

## 解約
- aliases: キャンセル, cancel
- basis: actual
- divisions: order,spec
- source: 状況 = 解約（契約日の月で数える）
- logic: frontend/src/components/company/companyAggregate.ts（numCell の cancel）
- screens: /company
契約したあと解約になった件数。注文の「契約」には解約も入っている。

## 来場率
- aliases: 来場率, interviewRate, visitRate
- basis: both
- divisions: order,spec
- formula: チームサマリー・販促媒体別（注文）：来場 ÷ 総反響。マーケティング用：来場 ÷ 来場目標。販促媒体別（建売）：来場 ÷ 接触
- logic: backend-express/src/features/teamSummary/kpi.ts（ratesOf）・backend-express/src/features/analysis/adspend.ts・frontend/src/components/marketing/quadrantCalc.ts
- screens: /teamSummary,/customer,/storeQuadrant
- caution: 同じ「来場率」でも画面で分母が違う。率は小数1桁の％、分母が0なら出さない
反響のうち来場した人の割合。チームサマリーは実績日起算、販促媒体別は反響日起算。

## 次アポ率
- aliases: 次アポ率, appointmentRate
- basis: both
- divisions: order,spec
- formula: チームサマリー：次アポ ÷ 総反響。販促媒体別（注文）：次アポ ÷ 来場
- logic: backend-express/src/features/teamSummary/kpi.ts（ratesOf）・backend-express/src/features/analysis/adspend.ts
- screens: /teamSummary,/customer
- caution: 画面で分母が違う
次アポまで進んだ人の割合。

## 契約率
- aliases: 契約率, 成約率, contractRate
- basis: both
- divisions: order,spec
- formula: チームサマリー：契約 ÷ 総反響。マーケティング用・販促媒体別（注文）：契約 ÷ 来場。販促媒体別（建売）：契約 ÷ 申込
- logic: backend-express/src/features/teamSummary/kpi.ts・frontend/src/components/marketing/quadrantCalc.ts・backend-express/src/features/analysis/adspend.ts
- screens: /teamSummary,/customer,/storeQuadrant
- caution: 画面で分母が3通りある。答えるときはどの画面の契約率かを書く
契約まで進んだ人の割合。チームサマリーは実績日起算、マーケティング用と販促媒体別は反響日起算。

## 接触率・申込率（建売）
- aliases: 接触, 申込, 接触率, 申込率
- basis: inquiry
- divisions: spec
- formula: 接触率＝接触 ÷ 総反響、来場率＝来場 ÷ 接触、申込率＝申込 ÷ 来場、契約率＝契約 ÷ 申込
- source: 接触（contact）・申込（application）の日付
- logic: backend-express/src/features/analysis/adspend.ts
- screens: /customer
- caution: 建売は2025年1月より前を数えない
建売の販促媒体別の画面だけにある段階（接触→来場→申込→契約）。上の段階に進んだ人は下の段階も済んだものとして数える。

## 消化広告費
- aliases: 広告費, 使った広告費, adSpend, 販促費
- basis: inquiry
- divisions: order,spec
- source: 販促費・広告費の表（budget）の金額。条件は反響媒体でない行（response_medium = 0）とその事業。建売は反響がある店舗に限る。費用の月（budget_period）で期間に入る行
- logic: backend-express/src/features/marketing/adBudget.ts（runMarketingAdBudget）・backend-express/src/features/analysis/adspend.ts（fetchAdSpend）
- screens: /teamSummary,/customer,/shop,/customerTrend,/shopTrend,/storeQuadrant
- caution: 広告費（MKT）と販促費（PR）の両方が入る（分類では絞らない）。同じ CSV を2回入れると二重になる。当月分は登録が遅れる。中古リノベはマーケティング用の対象外
その期間に実際に使った広告費・販促費の合計。単価を出すときに割る件数は反響日起算。

## 販管・広告費
- aliases: 販管費, MKT, PR, 広告費と販促費
- basis: none
- divisions: order,spec,used
- formula: 販管・広告費 ＝ MKT（広告費）＋ PR（販促費）
- source: budget の分類（category が MKT か PR）と金額
- logic: backend-express/src/features/budgetTable.ts（runBudgetTableList の totals）
- screens: /budgetTable
- caution: 画面の「販促媒体別広告費」は MKT だけ。前年と比べるときは登録が揃った月で比べる。要確認：どの費用を MKT・PR にするかは社内ルール（業務ガイド「予算テーブル」）
広告費（MKT：ポータル・チラシ・SNS広告など）と販促費（PR：CM・看板・販促物など）の合計。契約単価の分子に使う。

## 反響単価
- aliases: CPA, 反響1件あたりの広告費
- basis: inquiry
- divisions: order,spec
- formula: 消化広告費 ÷ 総反響
- logic: backend-express/src/features/analysis/adspend.ts（unitPrice）・frontend/src/components/marketing/QuadrantTable.tsx
- screens: /teamSummary,/customer,/shop,/customerTrend,/shopTrend,/storeQuadrant
- caution: 件数が0なら「-」。Meta 広告の表の CPA（費用 ÷ Meta の CV）は別の指標
反響1件にかかった広告費。

## 来場単価・次アポ単価
- aliases: 来場単価, 次アポ単価
- basis: inquiry
- divisions: order,spec
- formula: 消化広告費 ÷ 来場、消化広告費 ÷ 次アポ
- logic: backend-express/src/features/analysis/adspend.ts・frontend/src/components/marketing/QuadrantTable.tsx
- screens: /teamSummary,/customer,/storeQuadrant
- caution: チームサマリーは建売の次アポ単価を出さない
来場1件・次アポ1件にかかった広告費。

## 契約単価
- aliases: 契約1件あたりの広告費, contractUnit
- basis: inquiry
- divisions: order,spec
- formula: 消化広告費 ÷ 契約
- logic: backend-express/src/features/analysis/adspend.ts・backend-express/src/features/marketing/adBudget.ts
- screens: /teamSummary,/customer,/shop,/storeQuadrant
- caution: 最近の期間はまだ契約に至っていない人が多いので高めに出る。媒体どうしを比べるときは半年以上前までの期間で見る
契約1件にかかった広告費（反響日起算）。

## 基準契約単価
- aliases: 昨年の契約単価
- basis: inquiry
- divisions: order,spec
- formula: 昨年の同じ期間の消化広告費 ÷ 昨年の同じ期間の契約
- logic: backend-express/src/features/marketing/adBudget.ts（runMarketingAdBudget の base）
- screens: /storeQuadrant
- caution: 昨年の契約が0件だと出せない（―）
必要予算を出すときの基準にする、去年の同じ期間の契約単価。

## 必要予算・過不足
- aliases: 必要予算, 予算の過不足, 広告費の過不足
- basis: inquiry
- divisions: order,spec
- formula: 必要予算 ＝ 契約目標 × 基準契約単価。過不足 ＝ 消化広告費 − 必要予算
- logic: frontend/src/components/marketing/QuadrantTable.tsx
- screens: /storeQuadrant
- caution: マイナスは不足、プラスは余り
契約目標を達成するのに必要な広告費と、実際に使った広告費との差。

## 契約目標
- aliases: 予算, 契約予算, 目標, 契約の目標
- basis: none
- divisions: order,spec,used
- source: company_achievement（店舗ごと・月ごとの契約件数の目標）
- logic: backend-express/src/features/quarterSummary/calc.ts（contractStats）・frontend/src/components/company/companyAggregate.ts（shopsBudget）
- screens: /company,/quarterSummary,/storeQuadrant
- caution: 社内で「予算」と言うと契約件数の目標のことが多い。広告費の表（budget）とは別。課・全体は配下の店舗の合計。中古リノベの事業部の予算からは不動産企画係の分を除く
店舗ごとの月の契約件数の目標。

## 目標達成率
- aliases: 達成率, 予算達成率
- basis: actual
- divisions: order,spec
- formula: 契約実績 ÷ 契約目標
- logic: frontend/src/components/marketing/quadrantCalc.ts
- screens: /storeQuadrant,/company
契約の目標をどれだけ達成したかの割合。契約実績は全社報告の数え方。

## 来場目標
- aliases: 来場の目標
- basis: none
- divisions: order,spec
- formula: 営業人数 × 4 を期間の月の数だけ足す
- source: 人事の名簿（staff_list。その期・在籍・集計対象・課長以外）
- logic: backend-express/src/features/marketing/quadrant.ts（visitStaffCounts / VISITS_PER_STAFF_MONTH）
- screens: /storeQuadrant
- caution: 4半期サマリーの営業人数は課長も数えるので数字が違う
営業1人あたり月4件として出した来場の目標（マーケティング用）。

## 反響目標・来場予約目標
- aliases: 反響目標, 来場予約目標
- basis: none
- divisions: order,spec,used
- source: 店舗の表（shop_list）の反響目標（resister_goal）・来場予約目標（reserve_goal）
- logic: backend-express/src/features/analytics/views.ts（storeSql）
- caution: 要確認：月の目標か期の目標か。反響一覧の上の「反響目標（単月）」「来場目標（単月）」は別の計算の可能性がある
店舗ごとの反響と来場予約の目標。

## 充足率（危険度）
- aliases: 充足率, 危険度
- basis: both
- divisions: order,spec
- formula: （来場率 ÷ 基準X ＋ 目標達成率 ÷ 基準Y）÷ 2 × 100
- logic: frontend/src/components/marketing/quadrantCalc.ts（fulfillmentOf / riskOf）
- screens: /storeQuadrant
- caution: 基準は平均か固定値かの選び方で変わる
マーケティング用（4象限）で「危険」に入った店舗が基準にどれだけ届いているかの割合。

## 営業別契約率
- aliases: 営業ごとの契約率, 担当別契約率, 商談数
- basis: none
- divisions: order,spec
- formula: 契約 ÷ 商談した顧客の数
- source: 面談シートの商談ログ（担当・行動）と顧客の状況（契約済み）
- logic: backend-express/src/features/staffContract.ts・frontend/src/shared/staffContract/staffContractRules.ts
- screens: /staffContractRate
- caution: 商談ログに担当営業が書かれているのは約1割で、記録の有無の差が大きく出る。契約は今の担当で数える
担当営業ごとの商談数・次アポ・契約。

## 着工・引渡し
- aliases: 着工, 引渡し, 引き渡し, 完工
- basis: none
- divisions: order
- caution: 要確認：Dashboard のコードに着工・引渡しを数える処理が見当たらない。チャットで聞かれたら「Dashboard では出していない」と答える
Dashboard では数えていない指標（v2.2.382 時点）。
