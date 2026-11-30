<?php

declare(strict_types=1);
ini_set('display_errors', '0');
error_reporting(E_ALL);

require_once __DIR__ . '/../core/bulk_upsert.php';
require_once __DIR__ . '/portal/allgrit_order.php';

// allGrit_db の書き込み対象カラム
// ⚠️ v2.2.314 から CSV の全項目を保存する（列の追加は backend/scripts/sql/2026-11-30_allgrit_db_all_columns.sql）。
//   見出しと列の対応は sync の runAllGrit.ts の ORDER_COLUMNS。
//   remarks（全項目を連結した文）は allGrit_db には入れず、inquiry_customer.remarks にだけ入れる。
$allowedColumns = [
    'id_allGrit',
    'date_allGrit',
    'status_allGrit',
    'sei_allGrit',
    'mei_allGrit',
    'mail_allGrit',
    'phone_allGrit',
    'zip_allGrit',
    'address1_allGrit',
    'budget_allGrit',
    'pref_allGrit',
    'city_allGrit',
    'city_allGrit2',
    'city_allGrit3',
    // ⚠️ 建築予定地（市区町村）。2026-09-08 追加。
    //   これが無かったため、sync が送っていた建築予定地は
    //   ここで黙って捨てられ、店舗判定にも使われていなかった。
    //   列の追加は backend/scripts/sql/2026-09-08_allgrit_place.sql
    'place_allGrit',
    'shop_allGrit',
];

// v2.2.314 追加（CSV のほかの項目）。前から入っている行はこの列だけを埋める（portalAllgritFillEmpty）
$addedColumns = [
    'kana_allGrit',
    'customer_no_allGrit',
    'type_allGrit',
    'company_allGrit',
    'delivery_allGrit',
    'line_name_allGrit',
    'birth_allGrit',
    'gender_allGrit',
    'call_time_allGrit',
    'land_status_allGrit',
    'motivation_allGrit',
    'document_allGrit',
    'other_allGrit',
    'friend_status_allGrit',
    'friend_route_allGrit',
    'staff_allGrit',
    'reservation_allGrit',
    'message_allGrit',
    'owner_id_allGrit',
    'campaign_allGrit',
    'source_medium_allGrit',
    'source_site_allGrit',
    'gclid_allGrit',
    'mclid_allGrit',
    'referrer_allGrit',
    'landing_url_allGrit',
    'auto_source_allGrit',
    'auto_type_allGrit',
    'tag_allGrit',
    'age_allGrit',
    'build_area1_allGrit',
    'visit_place_allGrit',
    'build_area2_allGrit',
];
$allowedColumns = array_merge($allowedColumns, $addedColumns);

$rows = portalReadBulkPayload('allgrit_db_order');

// v2.2.317: 来場希望場所が店舗の一覧にある名前なら、それを反響の店舗にする（無ければ sync が決めた店舗のまま）
$shopNames = portalAllgritShopNames($pdo);

// allGrit_db 側の id_allGrit にもブランド接尾辞を付けた ID を保存する
foreach ($rows as $i => $row) {
    if (is_array($row)) {
        $rows[$i]['id_allGrit'] = portalAllgritId($row);
        $visitShop = portalAllgritVisitShop($row, $shopNames);
        if ($visitShop !== null) {
            $rows[$i]['shop'] = $visitShop;
        }
    }
}

$summary = portalRunBulkImport(
    $pdo,
    $rows,
    'allGrit_db',
    $allowedColumns,
    'id_allGrit',
    'portalAllgritToInquiry'
);

// v2.2.314: 前から入っている行の、空の remarks・フリガナ・追加した列を埋める（既存の値は変えない）
$fill = portalAllgritFillEmpty($pdo, $rows, $addedColumns);

header('Content-Type: application/json; charset=utf-8');
// skipped は「既に取り込み済みだったため何もしなかった件数」。
// ⚠️ エラーではない。毎回ポータルの全件が送られてくるため、
//   平常時は skipped のほうが大きくなるのが正常な状態である。
echo json_encode([
    'ok'               => empty($summary['errors']) && empty($fill['errors']),
    'inserted'         => $summary['processed'],
    'skipped'          => $summary['skipped'],
    'inquiry_inserted' => $summary['inquiry_inserted'],
    'inquiry_skipped'  => $summary['inquiry_skipped'],
    'inquiry_filled'   => $fill['inquiry_filled'],
    'raw_filled'       => $fill['raw_filled'],
    'errors'           => array_merge($summary['errors'], $fill['errors']),
], JSON_UNESCAPED_UNICODE);
