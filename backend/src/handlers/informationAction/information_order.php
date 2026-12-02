<?php

require_once __DIR__ . '/../../core/last_click.php';

// 1. 未定義エラー（Notice）を防ぐため、最初に変数で受け取る
$id = $data['id'] ?? '';

// ==========================================
// マスターデータの取得（全員共通）
// ==========================================
// 店舗
$sql_shop = "SELECT brand, shop, division, section, multi, report_flag FROM shop_list";
$stmt_shop = $pdo->prepare($sql_shop);
$stmt_shop->execute();
$response_shop = $stmt_shop->fetchAll(PDO::FETCH_ASSOC);

// 担当営業
$sql_staff = "SELECT name, shop, category, section, period FROM staff_list WHERE category = 1;";
$stmt_staff = $pdo->prepare($sql_staff);
$stmt_staff->execute();
$response_staff = $stmt_staff->fetchAll(PDO::FETCH_ASSOC);

// 販促媒体
$sql_medium = "SELECT medium, list_medium FROM medium_list WHERE response_medium = 0;";
$stmt_medium = $pdo->prepare($sql_medium);
$stmt_medium->execute();
$response_medium = $stmt_medium->fetchAll(PDO::FETCH_ASSOC);

// ハウスメーカーリスト
$sql_maker = "SELECT * FROM house_maker";
$stmt_maker = $pdo->prepare($sql_maker);
$stmt_maker->execute();
$response_maker = $stmt_maker->fetchAll(PDO::FETCH_ASSOC);

// 紹介
$sql_introductory = "SELECT * FROM introductory";
$stmt_introductory = $pdo->prepare($sql_introductory);
$stmt_introductory->execute();
$response_introductory = $stmt_introductory->fetchAll(PDO::FETCH_ASSOC);

// ==========================================
// 個別データの取得（初期値は空のオブジェクト）
// ==========================================
// 【修正1】返り値の初期値に $response_pdf を追加！
$response_customer = new stdClass();
$response_call = new stdClass();
$response_interview = new stdClass();
$response_pdf = new stdClass(); // これが抜けていました

if ($id !== '' && $id !== 'new') {
    // 顧客情報
    $sql_customer = "SELECT * FROM master_data WHERE id = ?";
    $stmt_customer = $pdo->prepare($sql_customer);
    $stmt_customer->execute([$id]);
    $response_customer = $stmt_customer->fetch(PDO::FETCH_ASSOC) ?: new stdClass();

    // 架電状況
    $sql_call = "SELECT * FROM call_sheet WHERE id = ?";
    $stmt_call = $pdo->prepare($sql_call);
    $stmt_call->execute([$id]);
    $response_call = $stmt_call->fetch(PDO::FETCH_ASSOC) ?: new stdClass();

    // 面談記録
    $sql_interview = "SELECT * FROM interview_sheet WHERE id = ?";
    $stmt_interview = $pdo->prepare($sql_interview);
    $stmt_interview->execute([$id]);
    $response_interview = $stmt_interview->fetch(PDO::FETCH_ASSOC) ?: new stdClass();

    /**
     * 競合資料（PDF）。
     *
     * ⚠️⚠️ **2026-09-21 に competitor_pdf を「1ファイル1行」に作り替えた。**
     *   ⚠️ 以前は顧客1人につき1行で、pdf_path に JSON 配列を持っていた。
     *   ⚠️ **応答も1オブジェクトから配列に変わっている。**
     *     ⚠️ 画面側は safeParse(pdf.pdf_path) をやめ、配列をそのまま使う。
     *   ⚠️ backend-express/src/features/information/index.ts の PDF_SQL と対。
     *     ⚠️ **片方だけ直さないこと。**
     */
    $sql_pdf = "SELECT `no`, `id`, `name`, `path`, `staff`, `company`, `category`
                  FROM competitor_pdf WHERE id = ? ORDER BY `no`";
    $stmt_pdf = $pdo->prepare($sql_pdf);
    $stmt_pdf->execute([$id]);
    // ⚠️ 1件も無ければ空配列。⚠️ new stdClass() に戻さないこと（画面が配列を期待する）
    $response_pdf = $stmt_pdf->fetchAll(PDO::FETCH_ASSOC) ?: [];
}

// ==========================================
// JSON出力
// ==========================================
// v2.2.229: 個人情報削除で削除済み（delete_dashboard = 1）の顧客は中身を返さず deleted だけ付ける（② の information/index.ts と同じ）
$deleted = is_array($response_customer) && (int)($response_customer['delete_dashboard'] ?? 0) === 1;
if ($deleted) {
    $response_customer = new stdClass();
    $response_call = new stdClass();
    $response_interview = new stdClass();
    $response_pdf = [];
}

$result = [
        "staff" => $response_staff,
        "shop" => $response_shop,
        "medium" => $response_medium,
        "customer" => $response_customer,
        "call" => $response_call,
        "interview" => $response_interview,
        "maker" => $response_maker,
        "introductory" => $response_introductory,
        "pdf" => $response_pdf,
        // v2.2.325 反響媒体の選択肢（last_click_medium）。⚠️ 表が無い・読めないときは空（画面は medium で作る）。② と同じ
        "last_click_medium" => informationLastClickMedium($pdo, 'order_flag'),
];

if ($deleted) {
    $result['deleted'] = true;
}

echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);