-- =====================================================================
-- v2.2.382 AI チャットのための知識（指標の定義・開ける画面・用語）の表 ＋ update_log
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 何度流してもよい（表は IF NOT EXISTS・中身は原稿で入れ替え）。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.382', '2026-12-11', 'AI チャット（準備中）が使う知識として、指標の定義・開ける画面・社内の用語をまとめました。画面の変更はありません。');

-- =====================================================================
-- AI チャットの知識（3つの表を作って中身を入れる）。backend/scripts/chat/build-chat-sql.cjs で作成
-- =====================================================================
-- AI チャットの知識（v2.2.382）。backend/scripts/chat/build-chat-sql.cjs で作成。⚠️ 原稿が正（表の中身を入れ替える）

CREATE TABLE IF NOT EXISTS chat_metric (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL COMMENT '名前（チャットが探す言葉）',
  aliases VARCHAR(500) NULL COMMENT '言い換え（, 区切り）',
  basis VARCHAR(20) NULL COMMENT '起算：actual 実績日 / inquiry 反響日 / both / none',
  divisions VARCHAR(100) NULL COMMENT '事業（order,spec,used,realty の , 区切り）',
  formula VARCHAR(500) NULL COMMENT '率・単価の計算（分子 / 分母）',
  source TEXT NULL COMMENT '数える元（表・列・条件）',
  logic VARCHAR(500) NULL COMMENT '数字を出す処理（ファイル・関数）。⚠️ 数字は必ずここで出す',
  screens VARCHAR(500) NULL COMMENT '出ている画面のパス（, 区切り）',
  caution TEXT NULL COMMENT '注意・事業の違い・要確認',
  description TEXT NOT NULL COMMENT '説明（非エンジニア向け）',
  updated_version VARCHAR(20) NOT NULL COMMENT '原稿から入れた版',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI チャットの知識：指標の定義（原稿 backend/scripts/chat/metrics.md）';
DELETE FROM chat_metric WHERE id > 0;
INSERT INTO chat_metric (name, aliases, basis, divisions, formula, source, logic, screens, caution, description, updated_version) VALUES
('総反響', '反響, 反響数, 問い合わせ数, リード数, register', 'both', 'order,spec', NULL, '顧客DB（master_data / master_data_kaeru）の反響日の列（register）。show_dashboard = 1 の行だけ', 'backend-express/src/features/teamSummary/kpi.ts（orderIn / kaeruIn）・backend-express/src/features/kpi/inquiryBasis.ts（countInquiryBasis）', '/teamSummary,/customerTrend,/shopTrend,/customer,/shop,/quarterSummary,/storeQuadrant', '要確認：反響一覧でまだ顧客DBに取り込んでいない（未同期の）反響を含むか。数えているのは顧客DBの行。建売のマーケティング用は show_dashboard = 1 で絞り直す（marketing/quadrant.ts）', 'お客様から問い合わせ（反響）があった人数。実績日起算でも反響日起算でも反響日の月で数えるので同じ値になる。', '2.2.382'),
('来場', '来場数, 来店, 面談, interview, visits', 'both', 'order,spec', NULL, '注文：面談日（interview）。空なら次アポ・審査・契約の日付で代える。建売：来場（interview）と物件案内（tour）の古いほう。空なら次アポ・審査・取得・申込・契約の古い日付', 'backend-express/src/features/teamSummary/kpi.ts（orderIn / kaeruIn）・backend-express/src/features/kpi/inquiryBasis.ts（ORDER.interview / SPEC.interview）', '/teamSummary,/customerTrend,/customer,/shop,/quarterSummary,/storeQuadrant', '注文の実績日起算では、面談日が空で後の工程の月がばらばらな人が2つ以上の月に数えられることがある。建売の販促媒体別（analysis/adspend.ts）は「接触→来場→申込→契約」の4段で数え方が違う', 'お客様が来場して面談した人数。その先の工程まで進んだ人も来場したものとして数える。実績日起算は来場（面談）の日付の月、反響日起算は期間内に反響した人のうち来場以降の日付がどれかある人。', '2.2.382'),
('次アポ', '次アポ数, 次回アポ, 第二面談, appointment', 'both', 'order,spec', NULL, '第二面談の日付（appointment）。審査（screening）・契約でも代える。建売は取得・申込も', 'backend-express/src/features/teamSummary/kpi.ts・backend-express/src/features/kpi/inquiryBasis.ts（ORDER.appointment / SPEC.appointment）', '/teamSummary,/customerTrend,/customer,/quarterSummary,/storeQuadrant', '注文の実績日起算は、次アポの日付ではなく面談日の月で数える。建売の店舗別広告費には次アポの列が無い。「営業別契約率」の次アポは商談ログから数える別の指標', '来場のあと、次の面談（第二面談）の約束まで進んだ人数。', '2.2.382'),
('契約', '契約数, 成約, 受注, contract', 'both', 'order,spec', NULL, '注文：契約日（contract）があり状況が「契約済み」か「解約」。建売：自社の契約日か仲介の契約日（contract_broker）があり、状況が「契約済み」だけ', 'backend-express/src/features/teamSummary/kpi.ts・backend-express/src/features/kpi/inquiryBasis.ts（ORDER.contract / specContract）', '/teamSummary,/customerTrend,/customer,/shop,/quarterSummary,/company,/storeQuadrant', '注文は解約も契約に含めるが、建売は含めない。全社報告・4半期サマリーの「契約実績」は数え方が別（[[契約実績]]）', '契約した人数。実績日起算は契約日の月、反響日起算は期間内に反響した人のうち契約日がある人。', '2.2.382'),
('契約実績', '契約実績（全社報告）, 契約件数, 月の契約数', 'actual', 'order,spec,used', NULL, '契約日（建売は仲介の契約日の分も足す）・状況（契約済み・解約）。店舗は shop_list の課で県・課にまとめる', 'backend-express/src/features/quarterSummary/calc.ts（contractStats）・frontend/src/components/company/companyAggregate.ts（aggregateContracts）', '/company,/quarterSummary,/storeQuadrant', '全社報告の建売は状況を見ない。建売の Sランクは当月の契約だけ。中古リノベは件数ではなく粗利（万円）の合計を出し、解約と昨年実績は出さない。エリア別LP（kh-house.jp）の契約数もこの数え方（注文・県＝課）', '全社報告用フォーマットの数え方で数えた月ごとの契約件数。Dashboard の公式の契約数（歩留まりの画面と合わせる）。', '2.2.382'),
('解約', 'キャンセル, cancel', 'actual', 'order,spec', NULL, '状況 = 解約（契約日の月で数える）', 'frontend/src/components/company/companyAggregate.ts（numCell の cancel）', '/company', NULL, '契約したあと解約になった件数。注文の「契約」には解約も入っている。', '2.2.382'),
('来場率', '来場率, interviewRate, visitRate', 'both', 'order,spec', 'チームサマリー・販促媒体別（注文）：来場 ÷ 総反響。マーケティング用：来場 ÷ 来場目標。販促媒体別（建売）：来場 ÷ 接触', NULL, 'backend-express/src/features/teamSummary/kpi.ts（ratesOf）・backend-express/src/features/analysis/adspend.ts・frontend/src/components/marketing/quadrantCalc.ts', '/teamSummary,/customer,/storeQuadrant', '同じ「来場率」でも画面で分母が違う。率は小数1桁の％、分母が0なら出さない', '反響のうち来場した人の割合。チームサマリーは実績日起算、販促媒体別は反響日起算。', '2.2.382'),
('次アポ率', '次アポ率, appointmentRate', 'both', 'order,spec', 'チームサマリー：次アポ ÷ 総反響。販促媒体別（注文）：次アポ ÷ 来場', NULL, 'backend-express/src/features/teamSummary/kpi.ts（ratesOf）・backend-express/src/features/analysis/adspend.ts', '/teamSummary,/customer', '画面で分母が違う', '次アポまで進んだ人の割合。', '2.2.382'),
('契約率', '契約率, 成約率, contractRate', 'both', 'order,spec', 'チームサマリー：契約 ÷ 総反響。マーケティング用・販促媒体別（注文）：契約 ÷ 来場。販促媒体別（建売）：契約 ÷ 申込', NULL, 'backend-express/src/features/teamSummary/kpi.ts・frontend/src/components/marketing/quadrantCalc.ts・backend-express/src/features/analysis/adspend.ts', '/teamSummary,/customer,/storeQuadrant', '画面で分母が3通りある。答えるときはどの画面の契約率かを書く', '契約まで進んだ人の割合。チームサマリーは実績日起算、マーケティング用と販促媒体別は反響日起算。', '2.2.382'),
('接触率・申込率（建売）', '接触, 申込, 接触率, 申込率', 'inquiry', 'spec', '接触率＝接触 ÷ 総反響、来場率＝来場 ÷ 接触、申込率＝申込 ÷ 来場、契約率＝契約 ÷ 申込', '接触（contact）・申込（application）の日付', 'backend-express/src/features/analysis/adspend.ts', '/customer', '建売は2025年1月より前を数えない', '建売の販促媒体別の画面だけにある段階（接触→来場→申込→契約）。上の段階に進んだ人は下の段階も済んだものとして数える。', '2.2.382'),
('消化広告費', '広告費, 使った広告費, adSpend, 販促費', 'inquiry', 'order,spec', NULL, '販促費・広告費の表（budget）の金額。条件は反響媒体でない行（response_medium = 0）とその事業。建売は反響がある店舗に限る。費用の月（budget_period）で期間に入る行', 'backend-express/src/features/marketing/adBudget.ts（runMarketingAdBudget）・backend-express/src/features/analysis/adspend.ts（fetchAdSpend）', '/teamSummary,/customer,/shop,/customerTrend,/shopTrend,/storeQuadrant', '広告費（MKT）と販促費（PR）の両方が入る（分類では絞らない）。同じ CSV を2回入れると二重になる。当月分は登録が遅れる。中古リノベはマーケティング用の対象外', 'その期間に実際に使った広告費・販促費の合計。単価を出すときに割る件数は反響日起算。', '2.2.382'),
('販管・広告費', '販管費, MKT, PR, 広告費と販促費', 'none', 'order,spec,used', '販管・広告費 ＝ MKT（広告費）＋ PR（販促費）', 'budget の分類（category が MKT か PR）と金額', 'backend-express/src/features/budgetTable.ts（runBudgetTableList の totals）', '/budgetTable', '画面の「販促媒体別広告費」は MKT だけ。前年と比べるときは登録が揃った月で比べる。要確認：どの費用を MKT・PR にするかは社内ルール（業務ガイド「予算テーブル」）', '広告費（MKT：ポータル・チラシ・SNS広告など）と販促費（PR：CM・看板・販促物など）の合計。契約単価の分子に使う。', '2.2.382'),
('反響単価', 'CPA, 反響1件あたりの広告費', 'inquiry', 'order,spec', '消化広告費 ÷ 総反響', NULL, 'backend-express/src/features/analysis/adspend.ts（unitPrice）・frontend/src/components/marketing/QuadrantTable.tsx', '/teamSummary,/customer,/shop,/customerTrend,/shopTrend,/storeQuadrant', '件数が0なら「-」。Meta 広告の表の CPA（費用 ÷ Meta の CV）は別の指標', '反響1件にかかった広告費。', '2.2.382'),
('来場単価・次アポ単価', '来場単価, 次アポ単価', 'inquiry', 'order,spec', '消化広告費 ÷ 来場、消化広告費 ÷ 次アポ', NULL, 'backend-express/src/features/analysis/adspend.ts・frontend/src/components/marketing/QuadrantTable.tsx', '/teamSummary,/customer,/storeQuadrant', 'チームサマリーは建売の次アポ単価を出さない', '来場1件・次アポ1件にかかった広告費。', '2.2.382'),
('契約単価', '契約1件あたりの広告費, contractUnit', 'inquiry', 'order,spec', '消化広告費 ÷ 契約', NULL, 'backend-express/src/features/analysis/adspend.ts・backend-express/src/features/marketing/adBudget.ts', '/teamSummary,/customer,/shop,/storeQuadrant', '最近の期間はまだ契約に至っていない人が多いので高めに出る。媒体どうしを比べるときは半年以上前までの期間で見る', '契約1件にかかった広告費（反響日起算）。', '2.2.382'),
('基準契約単価', '昨年の契約単価', 'inquiry', 'order,spec', '昨年の同じ期間の消化広告費 ÷ 昨年の同じ期間の契約', NULL, 'backend-express/src/features/marketing/adBudget.ts（runMarketingAdBudget の base）', '/storeQuadrant', '昨年の契約が0件だと出せない（―）', '必要予算を出すときの基準にする、去年の同じ期間の契約単価。', '2.2.382'),
('必要予算・過不足', '必要予算, 予算の過不足, 広告費の過不足', 'inquiry', 'order,spec', '必要予算 ＝ 契約目標 × 基準契約単価。過不足 ＝ 消化広告費 − 必要予算', NULL, 'frontend/src/components/marketing/QuadrantTable.tsx', '/storeQuadrant', 'マイナスは不足、プラスは余り', '契約目標を達成するのに必要な広告費と、実際に使った広告費との差。', '2.2.382'),
('契約目標', '予算, 契約予算, 目標, 契約の目標', 'none', 'order,spec,used', NULL, 'company_achievement（店舗ごと・月ごとの契約件数の目標）', 'backend-express/src/features/quarterSummary/calc.ts（contractStats）・frontend/src/components/company/companyAggregate.ts（shopsBudget）', '/company,/quarterSummary,/storeQuadrant', '社内で「予算」と言うと契約件数の目標のことが多い。広告費の表（budget）とは別。課・全体は配下の店舗の合計。中古リノベの事業部の予算からは不動産企画係の分を除く', '店舗ごとの月の契約件数の目標。', '2.2.382'),
('目標達成率', '達成率, 予算達成率', 'actual', 'order,spec', '契約実績 ÷ 契約目標', NULL, 'frontend/src/components/marketing/quadrantCalc.ts', '/storeQuadrant,/company', NULL, '契約の目標をどれだけ達成したかの割合。契約実績は全社報告の数え方。', '2.2.382'),
('来場目標', '来場の目標', 'none', 'order,spec', '営業人数 × 4 を期間の月の数だけ足す', '人事の名簿（staff_list。その期・在籍・集計対象・課長以外）', 'backend-express/src/features/marketing/quadrant.ts（visitStaffCounts / VISITS_PER_STAFF_MONTH）', '/storeQuadrant', '4半期サマリーの営業人数は課長も数えるので数字が違う', '営業1人あたり月4件として出した来場の目標（マーケティング用）。', '2.2.382'),
('反響目標・来場予約目標', '反響目標, 来場予約目標', 'none', 'order,spec,used', NULL, '店舗の表（shop_list）の反響目標（resister_goal）・来場予約目標（reserve_goal）', 'backend-express/src/features/analytics/views.ts（storeSql）', NULL, '要確認：月の目標か期の目標か。反響一覧の上の「反響目標（単月）」「来場目標（単月）」は別の計算の可能性がある', '店舗ごとの反響と来場予約の目標。', '2.2.382'),
('充足率（危険度）', '充足率, 危険度', 'both', 'order,spec', '（来場率 ÷ 基準X ＋ 目標達成率 ÷ 基準Y）÷ 2 × 100', NULL, 'frontend/src/components/marketing/quadrantCalc.ts（fulfillmentOf / riskOf）', '/storeQuadrant', '基準は平均か固定値かの選び方で変わる', 'マーケティング用（4象限）で「危険」に入った店舗が基準にどれだけ届いているかの割合。', '2.2.382'),
('営業別契約率', '営業ごとの契約率, 担当別契約率, 商談数', 'none', 'order,spec', '契約 ÷ 商談した顧客の数', '面談シートの商談ログ（担当・行動）と顧客の状況（契約済み）', 'backend-express/src/features/staffContract.ts・frontend/src/shared/staffContract/staffContractRules.ts', '/staffContractRate', '商談ログに担当営業が書かれているのは約1割で、記録の有無の差が大きく出る。契約は今の担当で数える', '担当営業ごとの商談数・次アポ・契約。', '2.2.382'),
('着工・引渡し', '着工, 引渡し, 引き渡し, 完工', 'none', 'order', NULL, NULL, NULL, NULL, '要確認：Dashboard のコードに着工・引渡しを数える処理が見当たらない。チャットで聞かれたら「Dashboard では出していない」と答える', 'Dashboard では数えていない指標（v2.2.382 時点）。', '2.2.382');

CREATE TABLE IF NOT EXISTS chat_screen (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL COMMENT '名前（チャットが探す言葉）',
  aliases VARCHAR(500) NULL COMMENT '言い換え（, 区切り）',
  path VARCHAR(100) NULL COMMENT '画面の URL のパス（1段）',
  menu VARCHAR(100) NULL COMMENT 'メニューの見出し',
  divisions VARCHAR(100) NULL COMMENT '開ける事業（order,spec,used,realty の , 区切り。空は全事業）',
  authority VARCHAR(200) NULL COMMENT '見られる権限（空は全員）',
  pc_only TINYINT(1) NULL COMMENT '1 = PC だけ',
  guide VARCHAR(200) NULL COMMENT '業務ガイドの記事のタイトル',
  params TEXT NULL COMMENT 'URL で渡せる条件（JSON 配列 [{key, meaning, example}]）',
  note TEXT NULL COMMENT '注意',
  description TEXT NOT NULL COMMENT '説明（非エンジニア向け）',
  updated_version VARCHAR(20) NOT NULL COMMENT '原稿から入れた版',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI チャットの知識：開ける画面と URL で渡せる条件（原稿 backend/scripts/chat/screens.md）';
DELETE FROM chat_screen WHERE id > 0;
INSERT INTO chat_screen (name, aliases, path, menu, divisions, authority, pc_only, guide, params, note, description, updated_version) VALUES
('Claudeによる分析', NULL, '/claudeAnalysis', '数値管理', 'order,spec,used', NULL, 1, 'Claudeによる分析', '[]', 'URL から条件を読まない（開くだけ）', '知りたいことを文章で頼むと、Claude がダッシュボードの数字を集めて深掘りし、次の打ち手まで書いたレポートを出す。', '2.2.382'),
('全社報告用フォーマット', NULL, '/company', '数値管理', NULL, NULL, 0, '全社報告用フォーマット', '[{"key":"startMonth","meaning":"開始月","example":"202504"},{"key":"endMonth","meaning":"終了月","example":"202603"},{"key":"year","meaning":"年度","example":"2025"}]', NULL, '年度（または選んだ期間）の予算と契約実績を、グループから担当まで。', '2.2.382'),
('チームサマリー（注文・建売）', NULL, '/teamSummary', '数値管理', 'order,spec', NULL, 0, 'チームサマリー（注文・建売）', '[{"key":"division","meaning":"事業（order / spec。無ければ選んでいる事業）","example":"spec"},{"key":"section","meaning":"課","example":"鹿児島営業1課"},{"key":"shop","meaning":"店舗","example":"KH鹿児島店"},{"key":"from","meaning":"開始月","example":""},{"key":"to","meaning":"終了月","example":""},{"key":"mapPhase","meaning":"反響MAP の段階","example":"interview"},{"key":"medium","meaning":"媒体で絞る","example":""}]', 'age・budget・income・priority もペルソナの絞り込みとして読む', '課・店舗・期間を選んで、販促媒体ごと・キャンペーンごと・月ごと・担当者ごとの歩留まり、反響MAP、商圏の市況情報、競合サマリー（注文）、Meta 広告の成果、お客様のペルソナ（年代・総予算・年収・重視項目）ごとの歩留まりを1画面で見る。', '2.2.382'),
('マーケティング用', NULL, '/storeQuadrant', '数値管理', 'order,spec', 'Master', 1, 'マーケティング用（店舗の4象限）', '[{"key":"division","meaning":"事業","example":"order"},{"key":"startMonth","meaning":"開始月","example":""},{"key":"endMonth","meaning":"終了月","example":""},{"key":"mode","meaning":"評価方法","example":"absolute"}]', NULL, '店舗ごとの来場率（横）と目標達成率（縦）を4つのまとまりに分けて見る。まとまりごとに、総反響・来場・次アポ・契約・契約率・目標達成率の表が出る。表ごとの「消化予算」で、使った広告費・各単価・昨年の同じ時期の契約単価をもとにした必要な広告予算と過不足も見られる（Master のみ）。', '2.2.382'),
('店舗・担当別反響', NULL, '/rank', '数値管理', 'order,spec,used', NULL, 0, '店舗・担当別反響', '[{"key":"period","meaning":"対象の月または年（YYYY/MM か YYYY）","example":"2026/11"}]', '形が違えば今月', '課・店舗・担当ごとの月の成績と、ランク別の見込み。', '2.2.382'),
('反響MAP', NULL, '/map', '数値管理', 'order,spec,used', NULL, 0, '反響MAP', '[{"key":"from","meaning":"開始月","example":""},{"key":"to","meaning":"終了月","example":""},{"key":"phase","meaning":"段階","example":"interview"},{"key":"medium","meaning":"媒体","example":""},{"key":"brand","meaning":"ブランド","example":"KH"},{"key":"shop","meaning":"店舗","example":"KH鹿児島店"},{"key":"incomeFrom","meaning":"年収の下限","example":""},{"key":"incomeTo","meaning":"年収の上限","example":""},{"key":"contractType","meaning":"契約種別","example":""}]', NULL, 'お客様の住所を地図で見る。開いたときは直近6か月の来場済みのお客様（2026年12月から）。', '2.2.382'),
('マーケット情報', NULL, '/market', '数値管理', 'order,spec,used', NULL, 1, 'マーケット情報', '[]', 'URL から条件を読まない（開くだけ）', '県・市町村ごとに、政府の統計（人口・世帯数・建った家の数）と自社の反響・来場・契約・着工を並べ、自社のシェアを見る。', '2.2.382'),
('金利データ', NULL, '/loanRates', '数値管理', 'order,spec,used', NULL, 1, '金利データ', '[]', 'URL から条件を読まない（開くだけ）', '商圏内の金融機関の住宅ローン金利（プラン別）と、毎月の金利分析レポート。', '2.2.382'),
('月次日報', NULL, '/dailyReports', '数値管理', 'order,spec,used', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「月次日報」の画面（数値管理）。', '2.2.382'),
('営業別契約率', NULL, '/staffContractRate', '数値管理', 'order,spec,used', '画面ごとの条件（headerScreens.tsx の allow）', 1, '営業別契約率', '[{"key":"department","meaning":"部","example":""},{"key":"section","meaning":"課","example":""},{"key":"shop","meaning":"店舗","example":""}]', NULL, '営業ごとの商談顧客数・次アポ・契約と、担当変更理由。', '2.2.382'),
('契約数ランキング', NULL, '/ranking', '数値管理', 'order,spec,used', NULL, 1, '契約数ランキング', '[]', 'URL から条件を読まない（開くだけ）', '個人・店舗ごとの契約数の順位。', '2.2.382'),
('重複反響サマリー', NULL, '/duplicateInquiry', '数値管理', 'order,spec,used', NULL, 1, '重複反響サマリー', '[{"key":"startMonth","meaning":"開始月","example":""},{"key":"endMonth","meaning":"終了月","example":""},{"key":"area","meaning":"エリア","example":""}]', '既定は6か月前〜最新月', '他ブランドにも問い合わせているお客様の数と、その先。どの反響媒体で重なっているか。', '2.2.382'),
('アクセス解析', NULL, '/accessAnalysis', '数値管理', 'order,spec,used', 'Master,BrandAdmin', 1, 'アクセス解析', '[]', 'URL から条件を読まない（開くだけ）', '各ブランドサイトのタグの発行と、着地ページ・流入元・Meta 広告・広告の業者ごとのアクセスと CV の解析。', '2.2.382'),
('架電状況（注文）', NULL, '/callStatusOrder', '数値管理', 'order', NULL, 1, '架電状況', '[{"key":"from","meaning":"開始月（YYYY-MM）","example":"2026-10"},{"key":"to","meaning":"終了月（YYYY-MM）","example":"2026-11"}]', NULL, '店舗・担当ごとの架電の数・アポ・来場と、インサイドセールスの対応の数を月ごとに見る。期間を選んで読む。', '2.2.382'),
('紹介キャンペーン（/introductorySummary）', NULL, '/introductorySummary', '数値管理', 'order,spec,used', NULL, 1, NULL, '[{"key":"shop","meaning":"店舗","example":""},{"key":"area","meaning":"エリア","example":""},{"key":"source","meaning":"流入元","example":""}]', NULL, '「紹介キャンペーン」の画面（数値管理）。', '2.2.382'),
('集客イベント（/eventSummary）', NULL, '/eventSummary', '数値管理', 'order,spec,used', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「集客イベント」の画面（数値管理）。', '2.2.382'),
('Google口コミ', NULL, '/googleReview', '数値管理', 'order,spec,used', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「Google口コミ」の画面（数値管理）。', '2.2.382'),
('反響一覧', NULL, '/list', '顧客管理', 'order,spec,used', NULL, 0, '反響一覧', '[{"key":"startMonth","meaning":"開始月（YYYYMM）","example":"202611"},{"key":"endMonth","meaning":"終了月（YYYYMM）","example":"202612"},{"key":"shop","meaning":"区分（中古リノベだけ。portal_sell / portal_buy / renove など）","example":"renove"}]', '⚠️ 店舗・担当・媒体の絞り込みは URL から読まない（DRAFT_chat の1版目で URL 対応が要る）。既定は1か月前〜当月', '届いた反響の確認・割り振り・取込をする画面。', '2.2.382'),
('顧客DB', NULL, '/database', '顧客管理', 'order,spec,used', NULL, 0, '顧客DB', '[{"key":"shop","meaning":"店舗","example":""},{"key":"staff","meaning":"担当営業","example":""},{"key":"register","meaning":"反響日など","example":""},{"key":"reserve","meaning":"来場予約","example":""},{"key":"rank","meaning":"ランク","example":""},{"key":"medium","meaning":"媒体","example":""},{"key":"status","meaning":"状況","example":""},{"key":"callStatus","meaning":"架電ステータス","example":""},{"key":"page","meaning":"ページ","example":"2"},{"key":"perPage","meaning":"表示件数（20 / 50 / 100 / 500）","example":"50"},{"key":"id","meaning":"顧客の編集を開く","example":""}]', '⚠️ name・phone・address・mail（お客様の情報で探すキー）はチャットから渡さない。事業ごとに使えるキーが違う（注文だけ：introductory・event・school など、建売だけ：follow・area など）。キーの意味の一部は推測', 'お客様の検索と、商談の日付・ステータス・ランクの入力。', '2.2.382'),
('ISカレンダー', NULL, '/insideSales', '顧客管理', 'order', 'insideSales,Master', 0, 'ISカレンダー', '[{"key":"view","meaning":"表示（day / week）","example":"day"},{"key":"date","meaning":"日","example":""},{"key":"week","meaning":"週","example":""},{"key":"staff","meaning":"担当","example":""}]', NULL, 'インサイドセールスの架電の記録を、週・日のカレンダーで見る（管理者・インサイドセールスだけ）。', '2.2.382'),
('ブラックリスト設定', NULL, '/blackList', '顧客管理', 'order,spec,used', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「ブラックリスト設定」の画面（顧客管理）。', '2.2.382'),
('事後アンケート', NULL, '/afterInterview', '顧客管理', 'order,spec,used', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「事後アンケート」の画面（顧客管理）。', '2.2.382'),
('アンバサダー反響', NULL, '/ambassadorInquiry', '顧客管理', 'order,spec,used', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「アンバサダー反響」の画面（顧客管理）。', '2.2.382'),
('紹介キャンペーン（/introductoryInquiry）', NULL, '/introductoryInquiry', '顧客管理', 'order,spec,used', NULL, 1, NULL, '[{"key":"from","meaning":"開始","example":""},{"key":"to","meaning":"終了","example":""},{"key":"filter","meaning":"絞り込み","example":""},{"key":"shop","meaning":"店舗","example":""},{"key":"keyword","meaning":"キーワード","example":""}]', NULL, '「紹介キャンペーン」の画面（顧客管理）。', '2.2.382'),
('集客イベント（/eventInquiry）', NULL, '/eventInquiry', '顧客管理', 'order,spec,used', NULL, 1, NULL, '[{"key":"title","meaning":"イベント名","example":""},{"key":"shop","meaning":"店舗","example":""},{"key":"date","meaning":"日","example":""},{"key":"time","meaning":"時間","example":""},{"key":"visited","meaning":"来場","example":""}]', NULL, '「集客イベント」の画面（顧客管理）。', '2.2.382'),
('おうちづくりフェスタ2026', NULL, '/festa', '顧客管理', 'order,spec,used', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「おうちづくりフェスタ2026」の画面（顧客管理）。', '2.2.382'),
('土地情報', NULL, '/estate', '土地情報', 'order', '画面ごとの条件（headerScreens.tsx の allow）', 1, '土地情報', '[{"key":"sort","meaning":"並び","example":""},{"key":"dir","meaning":"asc / desc","example":"asc"}]', 'ほかのキーは未確認', '拡張機能で集めたポータルの土地を、市区町村・学校区・価格・坪数などで絞って一覧と地図で探し、選んだ物件をまとめてポータルで開く画面（注文営業。2026年12月から）。', '2.2.382'),
('店舗別広告費', NULL, '/shop', '予算管理', 'order,spec', NULL, 1, '店舗別広告費', '[]', 'URL から条件を読まない（開くだけ）', '店舗ごとの歩留まりと、1件あたりの広告費。', '2.2.382'),
('販促媒体別広告費', NULL, '/customer', '予算管理', 'order,spec', NULL, 1, '販促媒体別広告費', '[]', 'URL から条件を読まない（開くだけ）', '媒体ごとの歩留まりと、1件あたりの広告費。', '2.2.382'),
('予算詳細', NULL, '/budget', '予算管理', 'order,spec,used', 'BrandAdmin,Master', 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「予算詳細」の画面（予算管理）。', '2.2.382'),
('店舗別反響推移', NULL, '/shopTrend', 'KPI推移', 'order,spec,used', NULL, 1, NULL, '[{"key":"startMonth","meaning":"開始月（YYYYMM）","example":"202601"},{"key":"endMonth","meaning":"終了月（YYYYMM）","example":"202611"}]', NULL, '「店舗別反響推移」の画面。', '2.2.382'),
('販促媒体別反響推移', NULL, '/customerTrend', 'KPI推移', 'order,spec', NULL, 1, '反響推移（販促媒体別・店舗別）', '[{"key":"startMonth","meaning":"開始月（YYYYMM）","example":"202601"},{"key":"endMonth","meaning":"終了月（YYYYMM）","example":"202611"}]', '注文・建売だけ URL を読む', '月ごとの反響・来場・次アポ・契約の推移。', '2.2.382'),
('カレンダー', NULL, '/calendar', 'イベント管理', 'order', NULL, 1, 'カレンダー', '[{"key":"id","meaning":"予定の編集を開く","example":""}]', NULL, '店舗のイベント予定と、イベントごとの来場の記録（総新規・有効新規・次アポ・管理客）。', '2.2.382'),
('キャンペーン管理', NULL, '/campaign', 'イベント管理', 'order', 'BrandAdmin,Master', 1, 'キャンペーン管理', '[{"key":"tab","meaning":"タブ（summary / list）","example":"summary"},{"key":"start","meaning":"開始月（YYYY/MM）","example":"2026/10"},{"key":"end","meaning":"終了月（YYYY/MM）","example":"2026/11"},{"key":"brand","meaning":"ブランド","example":""},{"key":"shop","meaning":"店舗","example":""},{"key":"q","meaning":"キャンペーン名","example":""},{"key":"view","meaning":"表示（campaign / brandShop）","example":"brandShop"}]', 'tab 以外は summary タブのとき', 'キャンペーンのフォームを作る・キャンペーンごとの反響から契約までの数を見る画面（管理者）。', '2.2.382'),
('K-snap登録', NULL, '/photo', 'イベント管理', 'order', NULL, 1, 'K-snap登録', '[]', 'URL から条件を読まない（開くだけ）', '施工写真をお客様向けギャラリーに載せる。', '2.2.382'),
('オーナーズハウス', NULL, '/ownersHouseAdmin', 'イベント管理', 'order', NULL, 1, 'オーナーズハウス', '[{"key":"kind","meaning":"種別","example":""},{"key":"visibility","meaning":"公開（0 / 1）","example":"1"},{"key":"pref","meaning":"県","example":""},{"key":"q","meaning":"キーワード","example":""}]', NULL, 'オーナーズハウス・モデルハウスの物件の管理（サイトに出す内容と地図の位置）。', '2.2.382'),
('オーナーズハウス募集', NULL, '/ownersHouse', 'イベント管理', 'order,spec,used', NULL, 1, 'オーナーズハウス募集', '[]', 'URL から条件を読まない（開くだけ）', 'オーナー様が「ご自宅を見学先として登録してよい」と応募した一覧。写真・見どころの確認。', '2.2.382'),
('集客イベント（/eventForm）', NULL, '/eventForm', 'イベント管理', 'order,spec,used', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「集客イベント」の画面（イベント管理）。', '2.2.382'),
('他社広告ライブラリ', NULL, '/competitorAds', '他社動向', NULL, NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「他社広告ライブラリ」の画面（他社動向）。', '2.2.382'),
('他社資料', NULL, '/competitorMaterials', '他社動向', NULL, NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「他社資料」の画面（他社動向）。', '2.2.382'),
('競合サマリー', NULL, '/competitorSummary', '他社動向', NULL, NULL, 1, '競合サマリー', '[{"key":"section","meaning":"課","example":""},{"key":"shop","meaning":"店舗","example":""},{"key":"q","meaning":"キーワード","example":""}]', NULL, '競合した会社ごとに、どれだけ競合し、何件勝って何件負けたか（勝率）を、ブランド別に見る画面。勝因・敗因も読める。', '2.2.382'),
('Claudeによる競合分析', NULL, '/competitorReports', '他社動向', NULL, NULL, 1, 'Claudeによる分析', '[]', 'URL から条件を読まない（開くだけ）', '知りたいことを文章で頼むと、Claude がダッシュボードの数字を集めて深掘りし、次の打ち手まで書いたレポートを出す。', '2.2.382'),
('店舗編集', NULL, '/editShop', 'システム管理', NULL, NULL, 1, '店舗編集', '[]', 'URL から条件を読まない（開くだけ）', '店舗の名簿（ブランド・店舗名・事業部・課・エリアと、各画面に出すかどうかのスイッチ）を直す・足す画面。', '2.2.382'),
('スタッフ編集・追加', NULL, '/editStaff', 'システム管理', NULL, NULL, 1, 'スタッフ編集・追加', '[{"key":"period","meaning":"年度","example":""},{"key":"section","meaning":"課","example":""},{"key":"shop","meaning":"店舗","example":""},{"key":"status","meaning":"在籍","example":""},{"key":"position","meaning":"役職","example":""}]', NULL, '人事の名簿（年度・所属・店舗・役職・在籍の状態と、各画面に出すかどうかのスイッチ）を直す・足す画面。', '2.2.382'),
('権限編集', NULL, '/editAuth', 'システム管理', NULL, NULL, 1, '権限編集', '[]', 'URL から条件を読まない（開くだけ）', 'Dashboard にログインできる人（氏名・権限・担当事業・メールアドレス）を直す・作る画面。', '2.2.382'),
('ローン情報更新', NULL, '/uploadLoan', 'システム管理', NULL, 'Master', 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「ローン情報更新」の画面（システム管理）。', '2.2.382'),
('セキュリティログ', NULL, '/securityLog', 'システム管理', NULL, 'Master', 1, 'セキュリティログ', '[{"key":"from","meaning":"開始日","example":""},{"key":"to","meaning":"終了日","example":""},{"key":"event","meaning":"イベント","example":""},{"key":"flagged","meaning":"要注意だけ","example":"1"}]', '期間が空なら直近7日', 'ログイン・ログアウトと、失敗・エラーの記録を見て、不審なアクセスを見つける画面（管理者だけ）。', '2.2.382'),
('ポータル連携ログ', NULL, '/syncLog', 'システム管理', NULL, 'Master', 1, 'ポータル連携ログ', '[{"key":"from","meaning":"開始日","example":""},{"key":"to","meaning":"終了日","example":""},{"key":"task","meaning":"タスク","example":""},{"key":"status","meaning":"結果","example":""}]', '期間が空なら直近7日', 'ポータルの反響・集計・いえらぶの物件などの自動取り込みが、成功したか・失敗したか（理由つき）を見る画面（管理者だけ）。', '2.2.382'),
('アクセス記録', NULL, '/accessLog', 'システム管理', NULL, 'Master', 1, 'アクセス記録', '[{"key":"from","meaning":"開始日","example":""},{"key":"to","meaning":"終了日","example":""},{"key":"staff","meaning":"スタッフ","example":""},{"key":"path","meaning":"画面のパス","example":"/list"}]', NULL, 'だれが・いつ・どの画面を開いたか、画面ごと・担当者ごとの回数を見る画面（管理者だけ）。', '2.2.382'),
('共有レポート', NULL, '/sharedReports', 'システム管理', NULL, '画面ごとの条件（headerScreens.tsx の allow）', 1, '共有レポート', '[]', 'URL から条件を読まない（開くだけ）', '分析のレポートをURLで共有する。URLはダッシュボードにログインしている人だけが開ける。共有の一覧・止め方。', '2.2.382'),
('予算テーブル', NULL, '/budgetTable', 'システム管理', NULL, 'Master,BrandAdmin', 1, '予算テーブル', '[]', 'URL から条件を読まない（開くだけ）', '登録されている広告費を一覧で確かめ、CSV で広告費をまとめて追加する画面（管理者・ブランド管理者だけ）。', '2.2.382'),
('架電ステータス', NULL, '/callStatusSettings', 'システム管理', NULL, 'Master,insideSales', 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「架電ステータス」の画面（システム管理）。', '2.2.382'),
('テーブル定義書', NULL, '/tableDefinition', 'システム管理', NULL, 'Master（テーブル定義書の担当だけ）', 1, 'テーブル定義書', '[{"key":"table","meaning":"テーブル","example":""},{"key":"q","meaning":"キーワード","example":""},{"key":"business","meaning":"事業","example":""}]', NULL, 'Dashboard のデータの入れ物（テーブル）と、その項目の意味を調べる画面（管理者だけ・見るだけ）。', '2.2.382'),
('SatBaseサマリー', NULL, '/satbase', 'システム管理', NULL, 'Master', 1, NULL, '[{"key":"keyword","meaning":"キーワード","example":""},{"key":"progress","meaning":"進捗","example":""},{"key":"sales","meaning":"販売状況","example":""},{"key":"pref","meaning":"県","example":""},{"key":"team","meaning":"チーム","example":""}]', NULL, '「SatBaseサマリー」の画面。', '2.2.382'),
('土地情報の取り込み状況', NULL, '/estateImportStatus', 'システム管理', NULL, 'Master', 1, '土地情報の取り込み状況', '[]', 'URL から条件を読まない（開くだけ）', '土地情報DBの拡張機能で取り込んだ物件の数（サイト別・社員別）と、読み取りエラーを見る画面（管理者だけ。2026年12月から）。', '2.2.382'),
('販促媒体設定', NULL, '/mediaSettings', 'システム管理', NULL, NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「販促媒体設定」の画面（システム管理）。', '2.2.382'),
('アンバサダー管理', NULL, '/ambassador', 'システム管理', NULL, NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「アンバサダー管理」の画面（システム管理）。', '2.2.382'),
('集客イベント広告費', NULL, '/eventBudget', 'システム管理', NULL, NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「集客イベント広告費」の画面（システム管理）。', '2.2.382'),
('架電状況（建売）', NULL, '/callStatusSpec', '数値管理', 'spec', NULL, 1, '架電状況', '[{"key":"from","meaning":"開始月（YYYY-MM）","example":"2026-10"},{"key":"to","meaning":"終了月（YYYY-MM）","example":"2026-11"}]', NULL, '店舗・担当ごとの架電の数・アポ・来場と、インサイドセールスの対応の数を月ごとに見る。期間を選んで読む。', '2.2.382'),
('物件DB', '掲載物件一覧', '/property', '顧客管理', 'spec,realty', NULL, 1, '物件DB', '[{"key":"shop","meaning":"店舗","example":""},{"key":"rank","meaning":"ランク","example":""},{"key":"staff","meaning":"担当","example":""},{"key":"contract","meaning":"契約","example":""},{"key":"page","meaning":"ページ","example":""},{"key":"perPage","meaning":"表示件数","example":""}]', NULL, '建売の物件の一覧と、ポータルへの掲載状況。', '2.2.382'),
('仕入ダッシュボード', NULL, '/landDashboard', '土地仕入', 'spec', NULL, 1, '仕入ダッシュボード（建売営業）', '[{"key":"scope","meaning":"範囲","example":""},{"key":"month","meaning":"月","example":""}]', NULL, '土地仕入れの KPI（業者AP・情報取得・社長提案・買付・契約・仕入区画）の実績と目標、買付の返答期日アラート、案件化待ち、担当者別・エリア別・月次推移。', '2.2.382'),
('日次・アプローチ', NULL, '/landDaily', '土地仕入', 'spec', NULL, 1, '日次・アプローチ（建売営業）', '[{"key":"memberId","meaning":"メンバー","example":""},{"key":"date","meaning":"日","example":""}]', NULL, '業者へのアプローチを1件ずつ記録する。まとめ入力（件数だけ）、簡易日報、日別の記録、案件化待ち。', '2.2.382'),
('仕入案件一覧', NULL, '/landDeals', '土地仕入', 'spec', NULL, 1, '仕入案件一覧（建売営業）', '[{"key":"q","meaning":"キーワード","example":""},{"key":"status","meaning":"状況","example":""},{"key":"kind","meaning":"種別","example":""},{"key":"month","meaning":"月","example":""},{"key":"settled","meaning":"決済済み","example":"1"}]', NULL, '土地の仕入案件の一覧と登録・編集。ステータス、買付の返答、事業収支（買付上限）、失注理由、決済完了の実績。', '2.2.382'),
('業者マスタ', NULL, '/landVendors', '土地仕入', 'spec', NULL, 1, '業者マスタ（建売営業）', '[{"key":"q","meaning":"キーワード","example":""},{"key":"vkind","meaning":"業者の種別","example":""},{"key":"rank","meaning":"ランク","example":""}]', NULL, '土地の情報をくれる業者の一覧と登録・編集。ランク・温度感・最終接触・アプローチ数・買取実績。', '2.2.382'),
('仕入分析', NULL, '/landAnalysis', '土地仕入', 'spec', NULL, 1, '仕入分析（建売営業）', '[{"key":"scope","meaning":"範囲","example":""},{"key":"month","meaning":"月","example":""}]', NULL, '土地仕入れのボトルネック診断（工程ごとの転換率の低下）、担当者別の転換率、達成率ヒートマップ、失注・見送りの要因、適正在庫。', '2.2.382'),
('個人別実績', NULL, '/landMember', '土地仕入', 'spec', NULL, 1, '個人別実績（建売営業）', '[{"key":"memberId","meaning":"メンバー","example":""},{"key":"scope","meaning":"範囲","example":""},{"key":"month","meaning":"月","example":""}]', NULL, '担当者1人の KPI の実績と目標、ボトルネック、年度の累計、エリアの中での比較、月次レビュー（育成フェーズ・ボトルネック・上長コメント）。', '2.2.382'),
('目標・月次入力', NULL, '/landTargets', '土地仕入', 'spec', NULL, 1, '目標・月次入力（建売営業）', '[{"key":"month","meaning":"月","example":""}]', NULL, '担当者ごとの月間目標・年間目標と、記録から数えられない実績の手入力。', '2.2.382'),
('仕入設定', NULL, '/landSettings', '土地仕入', 'spec', NULL, 1, '仕入設定（建売営業）', '[]', 'URL から条件を読まない（開くだけ）', '土地仕入れチームの担当者（Dashboard のログインとの結び付け）、年度・アラート、適正在庫、選択肢、反響ソース、KPI の定義、更新履歴、仕入KPI管理からの取り込み。', '2.2.382'),
('架電状況（中古）', NULL, '/callStatusUsed', '数値管理', 'used', NULL, 1, '架電状況', '[{"key":"from","meaning":"開始月（YYYY-MM）","example":"2026-10"},{"key":"to","meaning":"終了月（YYYY-MM）","example":"2026-11"}]', NULL, '店舗・担当ごとの架電の数・アポ・来場と、インサイドセールスの対応の数を月ごとに見る。期間を選んで読む。', '2.2.382'),
('今日の架電キュー（中古）', NULL, '/usedCallQueue', '顧客管理', 'used', NULL, 0, '今日の架電キュー（中古リノベ）', '[]', 'URL から条件を読まない（開くだけ）', '次回架電日が今日までのお客様を並べ、1件ずつ架電を記録する画面（中古リノベ）。', '2.2.382'),
('今日の架電キュー（不動産企画係）', NULL, '/realtyCallQueue', '日々の行動', 'realty', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「今日の架電キュー」の画面。', '2.2.382'),
('架電ナビ（一括査定）', NULL, '/realtyCallNavi', '日々の行動', 'realty', NULL, 1, '架電ナビ（一括査定）（不動産企画係）', '[]', 'URL から条件を読まない（開くだけ）', '一括査定の売り反響への初回架電を、トークの①〜⑨に沿って伴走する。切り返し・自動聞き取り・通話の記録と履歴・分析。', '2.2.382'),
('チームサマリー（不動産企画係）', NULL, '/summary', '集計・分析', 'realty', NULL, 1, 'チームサマリー（注文・建売）', '[]', 'URL から条件を読まない（開くだけ）', '課・店舗・期間を選んで、販促媒体ごと・キャンペーンごと・月ごと・担当者ごとの歩留まり、反響MAP、商圏の市況情報、競合サマリー（注文）、Meta 広告の成果、お客様のペルソナ（年代・総予算・年収・重視項目）ごとの歩留まりを1画面で見る。', '2.2.382'),
('月次売上管理', NULL, '/realtySales', '集計・分析', 'realty', NULL, 1, '月次売上管理（不動産企画係）', '[]', 'URL から条件を読まない（開くだけ）', '担当者別・月別の売上計上額（仲介手数料＋リフォーム粗利）、グラフ、確定売上・契約件数・リフォームの内訳。', '2.2.382'),
('月次媒介管理', NULL, '/realtyBaikaiMonthly', '集計・分析', 'realty', NULL, 1, '月次媒介管理（不動産企画係）', '[]', 'URL から条件を読まない（開くだけ）', '担当者別・月別の媒介獲得件数、グラフ、買取の獲得・契約、媒介種別別・反響元別の件数。', '2.2.382'),
('失注・他決の分析', NULL, '/realtyLost', '集計・分析', 'realty', NULL, 1, '失注・他決の分析（不動産企画係）', '[]', 'URL から条件を読まない（開くだけ）', '売り反響の追客終了・他決の理由、他決の決め手と他決先、商談の失注理由を、担当者別・反響元別に見る。', '2.2.382'),
('売り反響（一括査定）', NULL, '/leadSell', '入力・台帳', 'realty', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「売り反響（一括査定）」の画面（入力・台帳）。', '2.2.382'),
('買い反響（ポータル）', NULL, '/leadBuy', '入力・台帳', 'realty', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「買い反響（ポータル）」の画面（入力・台帳）。', '2.2.382'),
('商談案件管理', NULL, '/leadOpportunity', '入力・台帳', 'realty', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「商談案件管理」の画面（入力・台帳）。', '2.2.382'),
('買取再販案件', NULL, '/leadResale', '入力・台帳', 'realty', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「買取再販案件」の画面（入力・台帳）。', '2.2.382'),
('媒介獲得台帳', NULL, '/broker', '入力・台帳', 'realty', NULL, 0, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「媒介獲得台帳」の画面（入力・台帳）。', '2.2.382'),
('売主への販売報告', '媒介更新履歴, データ品質チェック', '/realtyPending', '入力・台帳', 'realty', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「売主への販売報告」の画面（入力・台帳）。', '2.2.382'),
('週次行動計画', NULL, '/realtyWeekly', '入力・台帳', 'realty', NULL, 1, '週次行動計画（不動産企画係）', '[]', 'URL から条件を読まない（開くだけ）', '担当者ごとに、週の架電・追客・内見・商談の目標と実績を入れて、達成率を見る。', '2.2.382'),
('コンプライアンス', NULL, '/realtyCompliance', '点検・管理', 'realty', NULL, 1, 'コンプライアンス（不動産企画係）', '[]', 'URL から条件を読まない（開くだけ）', '取引ごとに、法令・社内ルールのチェック項目を確かめて記録する。', '2.2.382'),
('媒介・いえらぶ手順書', NULL, '/realtyManual', '点検・管理', 'realty', NULL, 1, '媒介・いえらぶ手順書（不動産企画係）', '[]', 'URL から条件を読まない（開くだけ）', '媒介を取ってから、いえらぶに登録し、ポータルの買い反響が媒介獲得台帳につながるまでの手順と気をつけることを、画面の写真付きで読む。', '2.2.382'),
('設定・データ管理', NULL, '/realtySettings', '点検・管理', 'realty', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「設定・データ管理」の画面（点検・管理）。', '2.2.382'),
('月次報告書', NULL, '/report', 'Dashboard', 'realty', NULL, 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「月次報告書」の画面（Dashboard）。', '2.2.382'),
('広告費シミュレーター', NULL, '/budgetSimulator', '反響管理', NULL, 'Master', 1, NULL, '[]', 'URL から条件を読まない（開くだけ）', '「広告費シミュレーター」の画面（反響管理）。', '2.2.382');

CREATE TABLE IF NOT EXISTS chat_term (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL COMMENT '名前（チャットが探す言葉）',
  aliases VARCHAR(500) NULL COMMENT '言い換え（, 区切り）',
  divisions VARCHAR(100) NULL COMMENT '関係する事業（空は全事業）',
  description TEXT NOT NULL COMMENT '説明（非エンジニア向け）',
  updated_version VARCHAR(20) NOT NULL COMMENT '原稿から入れた版',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI チャットの知識：社内の用語（原稿 backend/scripts/chat/terms.md）';
DELETE FROM chat_term WHERE id > 0;
INSERT INTO chat_term (name, aliases, divisions, description, updated_version) VALUES
('事業', '事業区分, 部門, division, category', NULL, 'Dashboard は事業ごとに画面とデータが分かれる。注文営業（order。注文住宅）・建売営業（spec。建売分譲。「Kaeru」とも呼ぶ）・中古リノベ（used。中古住宅の買取再販。「Resale」とも呼ぶ）・不動産企画係（realty）の4つ。画面の左上の事業の札で切り替える。質問に事業が無いときは、使っている人がいま選んでいる事業として扱う。', '2.2.382'),
('注文営業', '注文, 注文住宅, order, 注文事業', 'order', '注文住宅の事業。顧客は「顧客DB（注文）」、反響は「反響一覧」。課は鹿児島営業1〜3課・宮崎営業課・熊本営業課・大分営業課・佐賀・久留米営業課など。', '2.2.382'),
('建売営業', '建売, 建売分譲, 分譲, spec, Kaeru, カエル', 'spec', '建売住宅（分譲）の事業。データの中では「Kaeru」と呼ぶことがある。課ではなく「係」（鹿児島1〜3係・宮崎係など）で分けることがある。', '2.2.382'),
('中古リノベ', '中古, リノベ, 中古住宅, used, Resale, リセール', 'used', '中古住宅を仕入れて改修して売る事業。データの中では「Resale」と呼ぶことがある。', '2.2.382'),
('不動産企画係', '不動産企画, realty, 不動産企画室, KHF', 'realty', '不動産の売買仲介・買取の係。画面とメニューがほかの事業と別（左のメニューが係専用）。', '2.2.382'),
('店舗', '店, 支店, ショップ, 展示場', NULL, '店舗名は「ブランドの略称＋地名＋店」（例 KH鹿児島店・DJH霧島店）。店舗の一覧は毎回 Dashboard から読む（増減するため、ここには書かない）。言い換え（「鹿児島店」「KH鹿児島」）は一覧から近いものを選び、候補が複数あれば聞き返す。
> 注意：同じ地名でもブランドが違えば別の店舗（KH鹿児島店と DJH鹿児島店は別）。', '2.2.382'),
('ブランド', '屋号, brand', NULL, '店舗の頭に付く略称。KH（国分ハウジング）・DJH・なごみ・PGH・JH・FH・2L・KHF（不動産）・KHR（中古住宅専門店）など。
要確認：KH 以外の略称の正式名称。
> 注意：社員のアカウントの「権限」の欄も brand と呼ぶが、店舗のブランドとは別物。', '2.2.382'),
('併売店', '併売, 親店舗, 子店舗', NULL, '2つのブランドを同じ店で売る店舗。集計では子の店舗を親の店舗にまとめることがある（例 DJH加世田店 → KH加世田店）。', '2.2.382'),
('課', '営業課, section, 係, エリア', NULL, '店舗をまとめた単位。注文は鹿児島営業1課・鹿児島営業2課・鹿児島営業3課・宮崎営業課・熊本営業課・大分営業課・佐賀・久留米営業課など。県ごとの数は課で決める（鹿児島県＝鹿児島営業1〜3課、宮崎県＝宮崎営業課、熊本県＝熊本営業課、大分県＝大分営業課）。', '2.2.382'),
('反響', '問い合わせ, 問合せ, 引き合い, リード, 資料請求, inquiry', NULL, 'お客様からの最初の問い合わせ（資料請求・来場予約・ポータルの問い合わせなど）。反響一覧に入り、担当が確かめてから顧客DBに取り込む（同期）。指標は [[総反響]]。', '2.2.382'),
('同期', '取り込み, 顧客DBに取り込む, 未同期, sync', NULL, '反響一覧の反響を顧客DB（お客様の台帳）に登録すること。まだ登録していない反響を「未同期」と呼ぶ。左のメニューの札「未同期 N件」はその数。', '2.2.382'),
('顧客DB', '顧客台帳, お客様の一覧, 顧客一覧, database', NULL, 'お客様1人1行の台帳。来場・面談・次アポ・契約などの日付と担当営業を持つ。KPI の多くはここから数える。', '2.2.382'),
('来場', '来店, 来場予約, 展示場来場, モデルハウス来場', NULL, 'お客様が店舗・モデルハウス・イベントに来ること。顧客DBの来場日で数える。', '2.2.382'),
('次アポ', '次回アポ, 再来場予約, アポ', NULL, '来場のあとに次の打合せの約束が取れたこと。', '2.2.382'),
('契約', '成約, 受注, 請負契約', NULL, '工事の請負契約（建売・中古は売買契約）を結んだこと。解約も、全社報告では契約の月の契約数に入れる（契約済み・解約の両方を数える）。', '2.2.382'),
('実績日起算', '実績ベース, 実績日ベース, actual', NULL, 'その指標の日付（来場なら来場日、契約なら契約日）の月で数える数え方。全社報告用フォーマット・チームサマリーの標準。', '2.2.382'),
('反響日起算', '反響日ベース, 反響月起算, inquiry basis, コホート', NULL, 'すべて反響日の月で数える数え方。「その月の反響から何人が来場・契約したか」を見るときに使う（歩留まりの追跡）。同じ「来場」でも実績日起算と数が違う。', '2.2.382'),
('歩留まり', '転換率, CVR, 率, ファネル', NULL, 'ある段階から次の段階に進んだ割合（例 来場 ÷ 反響）。分母と分子の数え方（実績日起算か反響日起算か）で値が変わる。定義は指標の表を見る。', '2.2.382'),
('販管・広告費', '販管費, 広告費, 販促費, 広告宣伝費, MKT, PR', NULL, '広告費（MKT）と販促費（PR）の合計。契約単価・反響単価の分子に使う。画面の「販促媒体別広告費」は広告費（MKT）だけ。
> 注意：当月分は登録が遅れるので、前年と比べるときは登録が揃った月で比べる。', '2.2.382'),
('媒体', '販促媒体, 反響媒体, 流入元, 集客媒体, medium', NULL, '反響のきっかけ（SUUMO・HOME''S・自社ホームページ・Instagram・紹介・看板など）。名前の揺れは画面で表の名前にそろえる。', '2.2.382'),
('期間', '今月, 先月, 今年度, 本日, 今日, 昨日, 今週', NULL, '「本日」「今月」は日本時間の日付で決める（Dashboard から渡す）。年度は6月始まり（6月〜翌5月）。
要確認：年度の始まりの月を指標ごとに確かめる（画面の「今年度」の計算は6月始まり）。', '2.2.382'),
('権限', '権限, authority, Master, BrandAdmin, Manager, ordinary, Consulting, insideSales', NULL, 'アカウントごとの見られる範囲。Master（全部）・BrandAdmin（管理）・Manager・ordinary（一般）・Consulting・insideSales（インサイドセールス）。画面によって見られる権限が違う。チャットは使っている人の権限のままで答え、見られない画面は開かない。', '2.2.382'),
('業務ガイド', 'ガイド, マニュアル, 使い方, ヘルプ', NULL, 'Dashboard の使い方の記事。左のメニューの「業務ガイドを探す」とトップ画面のボタンから読める。画面の使い方の質問には、記事を案内する。', '2.2.382'),
('要確認', 'デイリーアクション, 今日の確認', NULL, '営業が毎日確かめるお客様の一覧（右上のパネルの「要確認」ボタン）。注文・建売・中古。', '2.2.382'),
('重複反響', '重複, ダブり, 二重反響', NULL, '同じお客様（メールか携帯電話が同じ）の反響が、事業や店舗をまたいで複数あること。反響一覧の「重複」の札と、重複反響サマリーで見る。', '2.2.382'),
('紹介キャンペーン', '紹介, 紹介制度, 紹介反響', NULL, 'お客様や取引先からの紹介による反響と、その特典の管理。', '2.2.382'),
('アンバサダー', '公式アンバサダー, アンバサダー反響', NULL, '公式アンバサダー（SNS などで紹介する人）経由の反響。', '2.2.382'),
('架電', '電話, コール, 架電状況, 架電キュー', NULL, 'お客様への電話。架電状況・今日の架電キューの画面で、誰にいつかけたかを見る。', '2.2.382'),
('着工棟数No.1', 'シェアNo.1, No.1', NULL, '2025年度(株)住宅産業研究所調べ。鹿児島・宮崎の国分ハウジンググループの年間着工棟数。広告の表記の決まり（LP などで使う）。', '2.2.382');

-- テーブル定義書（3本）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成
-- ---------------------------------------------------------------
-- テーブル定義書（3 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.382）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- chat_metric：AI チャットの知識：指標の定義
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('chat_metric', 'AI チャットの知識：指標の定義', 'common', 'AI チャット（DRAFT_chat。実装は次の版から）が使う、KPI・歩留まり・予算・広告費の定義（v2.2.382）。1行が1指標。
原稿は backend/scripts/chat/metrics.md、SQL は build-chat-sql.cjs が作る（原稿が正。流すたびに中身を入れ替える）。
⚠️ 数字は持たない。数字は logic の処理で出す。', '改修', '2.2.382', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'chat_metric' AND column_name NOT IN ('id', 'name', 'aliases', 'basis', 'divisions', 'formula', 'source', 'logic', 'screens', 'caution', 'description', 'updated_version', 'updated_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('chat_metric', 'id', '連番（流すたびに振り直す）', '改修', '2.2.382', NOW()),
  ('chat_metric', 'name', '指標の名前（重ならない）', '改修', '2.2.382', NOW()),
  ('chat_metric', 'aliases', '言い換え（, 区切り）', '改修', '2.2.382', NOW()),
  ('chat_metric', 'basis', '起算：actual 実績日 / inquiry 反響日 / both / none', '改修', '2.2.382', NOW()),
  ('chat_metric', 'divisions', '事業（order,spec,used の , 区切り）', '改修', '2.2.382', NOW()),
  ('chat_metric', 'formula', '率・単価の計算（分子 ÷ 分母）', '改修', '2.2.382', NOW()),
  ('chat_metric', 'source', '数える元（表・列・条件）', '改修', '2.2.382', NOW()),
  ('chat_metric', 'logic', '数字を出す処理（ファイル・関数）', '改修', '2.2.382', NOW()),
  ('chat_metric', 'screens', '出ている画面のパス（, 区切り）', '改修', '2.2.382', NOW()),
  ('chat_metric', 'caution', '注意・事業の違い・要確認', '改修', '2.2.382', NOW()),
  ('chat_metric', 'description', '説明（非エンジニア向け）', '改修', '2.2.382', NOW()),
  ('chat_metric', 'updated_version', '原稿から入れた版（frontend/src/utils/version.ts の newVersion）', '改修', '2.2.382', NOW()),
  ('chat_metric', 'updated_at', '入れた日時', '改修', '2.2.382', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- chat_screen：AI チャットの知識：開ける画面
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('chat_screen', 'AI チャットの知識：開ける画面', 'common', 'AI チャットが開ける画面と、URL で渡せる条件（v2.2.382）。1行が1画面。
原稿は backend/scripts/chat/screens.md（左のメニュー・ヘッダーの画面・業務ガイド・各画面の URL の読み方から作った）。原稿が正。', '改修', '2.2.382', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'chat_screen' AND column_name NOT IN ('id', 'name', 'aliases', 'path', 'menu', 'divisions', 'authority', 'pc_only', 'guide', 'params', 'note', 'description', 'updated_version', 'updated_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('chat_screen', 'id', '連番（流すたびに振り直す）', '改修', '2.2.382', NOW()),
  ('chat_screen', 'name', '画面の名前（重ならない。同じ名前の画面は事業かパスを括弧で付ける）', '改修', '2.2.382', NOW()),
  ('chat_screen', 'aliases', '言い換え（, 区切り）', '改修', '2.2.382', NOW()),
  ('chat_screen', 'path', '画面の URL のパス（1段）', '改修', '2.2.382', NOW()),
  ('chat_screen', 'menu', 'メニューの見出し', '改修', '2.2.382', NOW()),
  ('chat_screen', 'divisions', '開ける事業（空は全事業）', '改修', '2.2.382', NOW()),
  ('chat_screen', 'authority', '見られる権限（空は全員）', '改修', '2.2.382', NOW()),
  ('chat_screen', 'pc_only', '1 = PC だけ', '改修', '2.2.382', NOW()),
  ('chat_screen', 'guide', '業務ガイドの記事のタイトル', '改修', '2.2.382', NOW()),
  ('chat_screen', 'params', 'URL で渡せる条件（JSON 配列 [{key, meaning, example}]）。お客様の情報で探すキーは入れない', '改修', '2.2.382', NOW()),
  ('chat_screen', 'note', '注意（URL から読まない画面など）', '改修', '2.2.382', NOW()),
  ('chat_screen', 'description', '説明（非エンジニア向け）', '改修', '2.2.382', NOW()),
  ('chat_screen', 'updated_version', '原稿から入れた版（frontend/src/utils/version.ts の newVersion）', '改修', '2.2.382', NOW()),
  ('chat_screen', 'updated_at', '入れた日時', '改修', '2.2.382', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- chat_term：AI チャットの知識：社内の用語
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('chat_term', 'AI チャットの知識：社内の用語', 'common', 'AI チャットが使う社内の用語と言い換え（事業・店舗・反響・起算など。v2.2.382）。1行が1語。
原稿は backend/scripts/chat/terms.md。原稿が正。', '改修', '2.2.382', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'chat_term' AND column_name NOT IN ('id', 'name', 'aliases', 'divisions', 'description', 'updated_version', 'updated_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('chat_term', 'id', '連番（流すたびに振り直す）', '改修', '2.2.382', NOW()),
  ('chat_term', 'name', '用語（重ならない）', '改修', '2.2.382', NOW()),
  ('chat_term', 'aliases', '言い換え（, 区切り）', '改修', '2.2.382', NOW()),
  ('chat_term', 'divisions', '関係する事業（空は全事業）', '改修', '2.2.382', NOW()),
  ('chat_term', 'description', '説明（非エンジニア向け）', '改修', '2.2.382', NOW()),
  ('chat_term', 'updated_version', '原稿から入れた版（frontend/src/utils/version.ts の newVersion）', '改修', '2.2.382', NOW()),
  ('chat_term', 'updated_at', '入れた日時', '改修', '2.2.382', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
