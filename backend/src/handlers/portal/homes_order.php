<?php

declare(strict_types=1);

require_once __DIR__ . '/portal_money.php';

/** 来場予約の id_homes に付く接頭辞（sync 側 runHomesOrder.ts と対応） */
const PORTAL_HOMES_RESERVATION_PREFIX = 'reserve_';

/**
 * v2.2.331 HOME'S の年齢（age_homes）→ 数。0〜129 の整数でなければ null。
 * ⚠️ 来場予約の行は sync が age_homes に「問合せ種別」を入れている（runHomesOrder.ts の reservationColumnMapping）。数でないので null になる
 * ⚠️ ② の features/customerAge.ts の parseAge と同じ読み方
 */
function portalHomesAge($value): ?int
{
    $text = preg_replace('/\s/u', '', mb_convert_kana((string)($value ?? ''), 'n', 'UTF-8')) ?? '';
    if (!preg_match('/^(\d{1,3})歳?$/u', $text, $m)) {
        return null;
    }
    $age = (int)$m[1];
    return $age >= 0 && $age < 130 ? $age : null;
}

/**
 * HOME'S（注文事業）の 1 レコードを inquiry_customer 用の連想配列へ変換する。
 * 移植元 api/homes.php の INSERT 句と同じマッピング。
 *
 * inquiry_id は問合せメールが 'homes<番号>'（移植元と同じ）、
 * 来場予約が 'homes_reserve<番号>' となる。別採番のため衝突させない。
 */
function portalHomesToInquiry(array $row): ?array
{
    $id = trim((string)($row['id_homes'] ?? ''));
    if ($id === '') {
        return null;
    }

    if (str_starts_with($id, PORTAL_HOMES_RESERVATION_PREFIX)) {
        $inquiryId = 'homes_reserve' . substr($id, strlen(PORTAL_HOMES_RESERVATION_PREFIX));
    } else {
        $inquiryId = 'homes' . $id;
    }

    // 氏名・カナは半角スペース区切り
    [$firstName, $lastName] = portalSplitName($row['name_homes'] ?? '', ' ');
    [$firstKana, $lastKana] = portalSplitName($row['kana_homes'] ?? '', ' ');

    // 問合せ日時は「日付 時刻」形式のため日付部分のみを使う
    $date = explode(' ', trim((string)($row['date_homes'] ?? '')))[0] ?? '';

    // ⚠️ v2.2.331 年齢（反響したときの年齢）と、その日（問合せ日）。⚠️ 列は全行で同じにする（INSERT の列は1行目から決まる）ので、無いときも null で入れる
    $age = portalHomesAge($row['age_homes'] ?? '');
    $ageDate = null;
    if ($age !== null && preg_match('/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/', $date, $m)) {
        $ageDate = sprintf('%04d-%02d-%02d', (int)$m[1], (int)$m[2], (int)$m[3]);
    }

    return [
        'inquiry_id'       => $inquiryId,
        'inquiry_date'     => $date,
        'medium'           => "HOME'S",
        'response_medium'  => "HOME'S",
        'first_name'       => $firstName,
        'last_name'        => $lastName,
        'first_name_kana'  => $firstKana,
        'last_name_kana'   => $lastKana,
        'mobile'           => (string)($row['phone_homes'] ?? ''),
        'mail'             => (string)($row['mail_homes'] ?? ''),
        'zip'              => (string)($row['zip_homes'] ?? ''),
        'building'         => (string)($row['address_homes'] ?? ''),
        'brand'            => (string)($row['shop_homes'] ?? ''),
        'shop'             => (string)($row['shop'] ?? ''),
        'area'             => (string)($row['place_homes'] ?? ''),
        'current_age'      => $ageDate === null ? null : $age,
        'current_age_date' => $ageDate,
        // ⚠️ v2.2.334 予算・年収（回答のまま）。⚠️ 来場予約の行は sync が別の値を入れていることがあるので portalManYenText で弾く
        'budget'           => portalManYenText($row['budget_detail_homes'] ?? ''),
        'annual_income'    => portalManYenText($row['income_homes'] ?? ''),
    ];
}
