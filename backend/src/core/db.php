<?php
// CORSヘッダー（共通）
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, Token");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// ==========================================
// ▼ ここからデータの受け取り方を分岐させる ▼
// ==========================================
$contentType = isset($_SERVER["CONTENT_TYPE"]) ? trim($_SERVER["CONTENT_TYPE"]) : '';

/**
 * GET で受けてよい request（v2.2.274）。⚠️ 参照だけの処理を足すこと。
 * ⚠️ 書き込みを伴う request を入れない（GET はリンク1つで送れてしまう）。
 * ⚠️ roll 付きは受けない（list の roll はすべて書き込み）。
 * v2.2.277: 'shopTrend'（店舗別反響推移）を足した。
 * v2.2.287: アクセス解析の読み取り4つ（期間 startDate / endDate を送る。⚠️ ② 専用。tracking_site_save は書き込みなので入れない）。
 * v2.2.289: database_list（顧客DB を1ページずつ。条件・ページを送る。⚠️ ② 専用）。
 * v2.2.294: call_status_summary（架電状況を期間で読む。from / to を送る。⚠️ ② 専用）。
 */
const GET_ALLOWED_REQUESTS = [
    'list', 'shopTrend', 'customerTrend', // ⚠️ customerTrend は v2.2.278
    'tracking_site_list', 'tracking_site_summary', 'tracking_detail', 'tracking_vendor_funnel', // ⚠️ v2.2.287
    'database_list', // ⚠️ v2.2.289 顧客DB（建売）を1ページずつ（② 専用）
    'call_status_summary', // ⚠️ v2.2.294 架電状況を期間で読む（② 専用）
    'company_year', // ⚠️ v2.2.300 全社報告用フォーマットを年度で読む（② 専用）
    'property_list', 'property_detail', 'property_suumo_latest', // ⚠️ v2.2.301 物件DB・詳細・SUUMO物件サマリー（② 専用）
    'table_definition', // ⚠️ v2.2.301 テーブル定義書（② 専用・Master）
    'duplicate_summary', 'rank_list', // ⚠️ v2.2.305 重複反響サマリー（② 専用）・ランクの月ごとの読み込み（② 専用。予備は POST の rank）
    'broker_ledger_list', // ⚠️ v2.2.308 媒介獲得台帳を30件ずつ（② 専用。予備は POST の broker:list）
    'satbase_page', // ⚠️ v2.2.309 SatBaseサマリーを30件ずつ（② 専用・Master。予備は POST の satbase_list）
    // ⚠️ v2.2.311 土地仕入の読み込み（② 専用・担当事業 spec / all。予備は同じ request の POST）
    'land_master', 'land_summary', 'land_deal_list', 'land_deal_get', 'land_vendor_list', 'land_vendor_get',
    'land_approach_list', 'land_daily', 'land_staff_candidates',
    'land_analysis', 'land_targets', 'land_review', 'land_settings_data',
    // ⚠️ v2.2.319 システム管理の6画面を30件ずつ（② 専用。予備は今までの POST の一覧）
    'header_staff_page', 'header_auth_page', 'header_shop_page', 'security_log_page', 'sync_log_page', 'access_log_page',
    // ⚠️ v2.2.320 キャンペーンサマリー（② 専用。予備は POST の campaignSummary）
    'campaign_summary', 'campaign_summary_customers',
    // ⚠️ v2.2.324 オーナーズハウスの管理画面の一覧（② 専用。予備は POST の owners_house_admin_list）
    'owners_house_admin_page',
    // ⚠️ v2.2.326 販促媒体別・店舗別（期間）・カレンダー（月）・トップの更新履歴（② 専用。予備は今までの POST）
    'customer_period', 'shop_period', 'calendar_month', 'update_log_page',
    // ⚠️ v2.2.330 競合サマリーを30件ずつ・カードを20件ずつ（② 専用。予備は POST の competitor）
    'competitor_summary', 'competitor_cards',
    // ⚠️ v2.2.360 営業別契約率（② 専用・一般以外。予備は無い）
    'staff_contract_rate',
    // ⚠️ v2.2.332 チームサマリー（② 専用。予備は無い）
    'team_summary_options', 'team_summary_medium', 'team_summary_campaign', 'team_summary_monthly', 'team_summary_staff', 'team_summary_persona',
    // ⚠️ v2.2.355 チームサマリーの Meta 広告（② 専用）
    'team_summary_meta',
    // ⚠️ v2.2.356 チームサマリーの市況情報（② 専用）
    'team_summary_market',
    // ⚠️ v2.2.336 ISカレンダーの1週間分（② 専用。予備は POST の inside:list）
    'inside_week',
    // ⚠️ v2.2.337 4半期サマリー（② 専用。予備は POST の company・customerTrend）
    'quarter_summary',
    // ⚠️ v2.2.344 マーケティング用（② 専用。Master のみ。予備は無い）
    'marketing_quadrant',
    // ⚠️ v2.2.373 マーケティング用の消化予算（② 専用。Master のみ。予備は無い）
    'marketing_ad_budget',
    // ⚠️ v2.2.347 カレンダーのイベント内容の候補（② 専用。社内キャンペーンの保存 internal_campaign_save は POST なのでここには入れない）
    'calendar_contents_suggest',
    // ⚠️ v2.2.349 紹介キャンペーンの反響一覧（1ページ分）・サマリー（② 専用。反響一覧の予備は POST の inquiry_introductory）
    'inquiry_introductory_page', 'introductory_summary',
    // ⚠️ v2.2.350 集客イベントの反響一覧（1ページ分。② 専用。予備は POST の list / event の load）
    'event_list_page',
    // ⚠️ v2.2.351 左のメニューの「よく使う画面」（② 専用。予備は無い。届かなければ出さないだけ）
    'frequent_screens',
    // ⚠️ v2.2.352 反響MAP（座標・エリア別の件数／選択肢。② 専用。予備は POST の map）
    'map_points', 'map_options',
    // ⚠️ v2.2.339 左のメニュー・ユーザーごとの画面の状態（② 専用。保存の user_state_save は POST なのでここには入れない）
    'menu_items', 'user_state',
    // ⚠️ v2.2.342 ブックマーク（② 専用。登録の bookmark_save は POST なのでここには入れない）
    'bookmarks',
    // ⚠️ v2.2.364 土地情報DB の取り込みの状況（② 専用・Master。取り込み estate_import・報告 estate_report_error は POST なのでここには入れない）
    'estate_import_status',
    // ⚠️ v2.2.365 土地情報DB の画面（② 専用・ログインしていれば誰でも）
    'estate_list', 'estate_map_points', 'estate_price_history',
    // ⚠️ v2.2.366 土地情報DB の巡回リスト（② 専用。直す estate_patrol_save は POST なのでここには入れない）
    'estate_patrol_list',
    // ⚠️ v2.2.374 学校区（② 専用・ログインしていれば誰でも。所在地・経緯度から学校区／1つの学校区の範囲）
    'school_district_lookup', 'school_district_shape', 'school_district_search',
    // v2.2.377 エリア別LPの契約数（認証なし）
    'area_lp_stats',
    // ⚠️ v2.2.376 土地情報DB の巡回の状況（② 専用・ログインしていれば誰でも）
    'estate_crawl_status',
];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $getRequest = is_string($_GET['request'] ?? null) ? $_GET['request'] : '';
    $getRoll = $_GET['roll'] ?? '';
    // ⚠️ 許可していない GET は request を空にして index.php の 400（bad_request）に落とす
    $data = (in_array($getRequest, GET_ALLOWED_REQUESTS, true) && $getRoll === '') ? $_GET : [];
    // ⚠️ 顧客の個人情報を返すため、ブラウザや途中の機器に残させない
    header('Cache-Control: no-store');
} elseif (strpos($contentType, "multipart/form-data") !== false) {
    // FormData (PDFファイルアップロードなど) で送られてきた場合
    $data = $_POST;
} else {
    // 従来通り JSON で送られてきた場合
    $data = json_decode(file_get_contents("php://input"), true);
}
// ==========================================
// ▲ ここまで ▲
// ==========================================

$request = isset($data['request']) ? $data['request'] : "";
$headers = getallheaders();
$authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? null;

$host = getenv('DB_HOST');
$db   = getenv('DB_NAME');
$user = getenv('DB_USER');
$pass = getenv('DB_PASS');

$dsn = "mysql:host={$host};dbname={$db};charset=utf8mb4";

try {
    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error', 
        'message' => 'データベース接続に失敗しました: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
    exit;
}