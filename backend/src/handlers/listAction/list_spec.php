<?php


// ⚠️ v2.2.274: 期間（$listMonths。list.php が作る）で絞る。null なら全件（今までどおり）
$listMonths = $listMonths ?? null;
// ⚠️ 上部サマリーは反響取得日・初回面談日のどちらかが期間内の顧客（画面はそれぞれの月で数える）
[$registerCond, $registerParams] = monthCondition('step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99', $listMonths);
[$interviewCond, $interviewParams] = monthCondition('step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7', $listMonths);
[$inquiryCond, $inquiryParams] = monthCondition('inquiry_date', $listMonths);
[$surveyCond, $surveyParams] = monthCondition('dateStr', $listMonths);

//反響・来場の状況
//
// show_dashboard は顧客動向（customerTrendAction/customerTrend_spec.php）と
// 同じ母数で数えるために必要。この列が無いと名寄せ・重複で非表示にした
// レコードまで数えてしまい、一覧の「反響合計」と顧客動向の「総反響数」がずれる。
$sql_summary = "SELECT
COALESCE(step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99, '') as register,
COALESCE(step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7, '') as interview,
COALESCE(step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG, '') as tour,
COALESCE(in_charge_store, '') as shop,
COALESCE(sales_promotion_name, '') as medium,
COALESCE(show_dashboard, 0) as show_dashboard
FROM master_data_kaeru
WHERE {$registerCond} OR {$interviewCond}";
$stmt_summary = $pdo->prepare($sql_summary);
$stmt_summary->execute(array_merge($registerParams, $interviewParams));
$response_summary = $stmt_summary->fetchAll(PDO::FETCH_ASSOC);

// 店舗
$sql_shop = "SELECT shop, section, area
        FROM shop_list WHERE brand = 'KHF' AND show_flag = 1";
$stmt_shop = $pdo->prepare($sql_shop);
$stmt_shop->execute();
$response_shop = $stmt_shop->fetchAll(PDO::FETCH_ASSOC);


// スタッフ
$sql_staff = "SELECT name, shop, period, section FROM staff_list WHERE category = 1";
$stmt_staff = $pdo->prepare($sql_staff);
$stmt_staff->execute();
$response_staff = $stmt_staff->fetchAll(PDO::FETCH_ASSOC);


// 販促媒体
$sql_medium = "SELECT *
        FROM medium_kaeru;";
$stmt_medium = $pdo->prepare($sql_medium);
$stmt_medium->execute();
$response_medium = $stmt_medium->fetchAll(PDO::FETCH_ASSOC);


// 反響一覧
// ⚠️ v2.2.276: dup_count は事業をまたいだ重複の件数（inquiry_dup_key。② が作り直す。⚠️ ② が止まっているあいだは止まった時点の件数）
$sql_inquiry = "SELECT id, inquiry_id, pg_id, inquiry_date, medium, response_medium, first_name, last_name,
        first_name_kana, last_name_kana, mobile, landline, mail, line_id, zip, pref, city, town, street, building, brand, shop, sync, staff, area, 
        reserved_date, hp_campaign, duplicate, property, note, landing_params, awareness_media,
        duplicate_flag, gift_flag, support_flag, black_flag,
        COALESCE((SELECT k.dup_count FROM inquiry_dup_key k WHERE k.brand = 'spec' AND k.src_id = inquiry_customer_kaeru.id), 0) AS dup_count
        FROM inquiry_customer_kaeru WHERE first_name <> '' AND {$inquiryCond} ORDER By inquiry_date DESC";
$stmt_inquiry = $pdo->prepare($sql_inquiry);
$stmt_inquiry->execute($inquiryParams);
$response_inquiry = $stmt_inquiry->fetchAll(PDO::FETCH_ASSOC);


// 事前アンケート
$sql_survey = "SELECT * FROM before_survey WHERE {$surveyCond} ORDER BY dateStr DESC";
$stmt_survey = $pdo->prepare($sql_survey);
$stmt_survey->execute($surveyParams);
$response_survey = $stmt_survey->fetchAll(PDO::FETCH_ASSOC);


// ブラックリスト
$sql_black = "SELECT mail, mobile FROM black_list WHERE show_key = 1";
$stmt_black = $pdo->prepare($sql_black);
$stmt_black->execute();
$response_black = $stmt_black->fetchAll(PDO::FETCH_ASSOC);


$result = [
    "summary" => $response_summary,
    "shop" => $response_shop,
    "staff" => $response_staff,
    "medium" => $response_medium,
    "inquiry" => $response_inquiry,
    "survey" => $response_survey,
    "black" => $response_black
];

echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
