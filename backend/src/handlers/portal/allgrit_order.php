<?php

declare(strict_types=1);

/**
 * ALLGRIT（注文事業）の id_allGrit を組み立てる。
 *
 * 移植元 api/allGrit.php では、同一の LINE UID が KH / DJH の両アカウントに現れて
 * 衝突するのを避けるため、DJH のときだけ末尾に "DJH" を連結している。
 */
function portalAllgritId(array $row): string
{
    $id = trim((string)($row['id_allGrit'] ?? ''));
    if ($id === '') {
        return '';
    }
    $shop = (string)($row['shop_allGrit'] ?? '');
    $suffix = (strpos($shop, 'DJH') === false) ? '' : 'DJH';
    if ($suffix === '') {
        return $id;
    }
    // ハンドラ側で付与済みの ID を再度渡されても二重に連結しない
    return str_ends_with($id, $suffix) ? $id : $id . $suffix;
}

/**
 * ALLGRIT の 1 レコードを inquiry_customer 用の連想配列へ変換する。
 */
function portalAllgritToInquiry(array $row): ?array
{
    $id = portalAllgritId($row);
    if ($id === '') {
        return null;
    }

    [$kanaSei, $kanaMei] = portalAllgritKana($row);

    // ⚠️ キーは全行で同じにすること（portalInsertNewOnly は先頭行のキーで INSERT の列を決める）
    return [
        'inquiry_id'       => 'allgrit' . $id,
        'inquiry_date'     => (string)($row['date_allGrit'] ?? ''),
        'medium'           => 'ALLGRIT',
        'response_medium'  => 'ALLGRIT',
        'first_name'       => (string)($row['sei_allGrit'] ?? ''),
        'last_name'        => (string)($row['mei_allGrit'] ?? ''),
        'first_name_kana'  => $kanaSei,
        'last_name_kana'   => $kanaMei,
        // v2.2.314: CSV の空でない全項目を「見出し：値」で1行ずつ（sync の runAllGrit.ts が作る）
        'remarks'          => (string)($row['remarks'] ?? ''),
        'mobile'           => (string)($row['phone_allGrit'] ?? ''),
        'mail'             => (string)($row['mail_allGrit'] ?? ''),
        'zip'              => (string)($row['zip_allGrit'] ?? ''),
        'building'         => (string)($row['address1_allGrit'] ?? ''),
        'brand'            => (string)($row['shop_allGrit'] ?? ''),
        'shop'             => (string)($row['shop'] ?? ''),
        'area'             => portalAllgritArea($row),
    ];
}

/**
 * inquiry_customer.area に入れる値を決める。
 *
 * ⚠️⚠️ **他のポータルと意味を揃える。** area には「建築予定地」が入る。
 *
 *     Homes        place_homes            （建築予定地）
 *     SUUMO        place_suumo            （建設予定地）
 *     タウンライフ  place_detail_townlife （建設予定地詳細）
 *     ALLGRIT      place_allGrit          （建築予定地）← 2026-09-08 から
 *
 *   それまで ALLGRIT だけ「都道府県 + 希望エリア第1希望」を入れていた。
 *   建築予定地が保存されていなかったためで、意味が違っていた。
 *
 * ⚠️ 建築予定地が空のときは従来どおり「都道府県 + 希望エリア第1希望」を返す。
 *   ALLGRIT の CSV では建築予定地が未入力のことがあり、
 *   空を返すと area が空欄の反響が増えてしまう。
 */
function portalAllgritArea(array $row): string
{
    // ⚠️ v2.2.314: 2026-11 の CSV から「建築予定地（市区町村）」が無くなり、
    //   「建築希望エリア（第1）」（build_area1_allGrit）が代わりに入っている。両方を順に見る。
    foreach (['place_allGrit', 'build_area1_allGrit'] as $key) {
        $place = trim((string)($row[$key] ?? ''));
        if ($place !== '') {
            return $place;
        }
    }

    return (string)($row['pref_allGrit'] ?? '') . (string)($row['city_allGrit'] ?? '');
}

/**
 * 注文事業の表示中の店舗名（v2.2.317。portalAllgritVisitShop の照合に使う）。
 * ⚠️ 読めなかったときは空を返す（来場希望場所を使わず sync が決めた店舗のまま取り込む。取り込みは止めない）。
 *
 * @return array<string, true> 店舗名 → true
 */
function portalAllgritShopNames(PDO $pdo): array
{
    try {
        $names = $pdo->query("SELECT shop FROM shop_list WHERE division = '注文事業' AND show_flag = 1")
            ->fetchAll(PDO::FETCH_COLUMN);
    } catch (Throwable $e) {
        error_log('allgrit_db_order: 店舗の一覧を読めません（来場希望場所を使わずに取り込みます）: ' . $e->getMessage());
        return [];
    }
    return array_fill_keys(array_map('strval', $names), true);
}

/**
 * 来場希望場所（visit_place_allGrit）から反響の店舗を決める（v2.2.317）。
 *
 * ⚠️ ALLGRIT の来場希望場所は「熊本店」のようにブランドが付かない。ブランド（shop_allGrit。KH / DJH）を前に付けた名前
 *   （例 KH熊本店）か、そのままの名前が店舗の一覧にあるときだけ返す。⚠️ 無ければ null（sync が決めた店舗を使う）。
 * ⚠️ 新しく入る反響にだけ使う。前から入っている反響は 2026-11-30_update_log_2.2.317.sql が未取込の行だけ直した
 *   （担当者が一覧で変えた店舗を取り込みのたびに戻さないため）。
 *
 * @param array<string, true> $shopNames portalAllgritShopNames の戻り値
 */
function portalAllgritVisitShop(array $row, array $shopNames): ?string
{
    $place = trim((string)($row['visit_place_allGrit'] ?? ''));
    if ($place === '') {
        return null;
    }
    foreach ([trim((string)($row['shop_allGrit'] ?? '')) . $place, $place] as $name) {
        if (isset($shopNames[$name])) {
            return $name;
        }
    }
    return null;
}

/**
 * 取り込み済みの行の、空の項目だけを埋める（v2.2.314）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ portalRunBulkImport は新しい行しか入れない（既存行は更新しない。日付が今日に変わるため）。
 *   v2.2.314 より前に入った行は、remarks・フリガナ・追加した列が空のままになるので、ここで埋める。
 *
 *   inquiry_customer … remarks が空の行に remarks を入れる。フリガナも空なら入れる
 *   allGrit_db       … 追加した列がまだ埋まっていない行（customer_no_allGrit が空）に入れる
 *
 * ⚠️ 空の項目だけを埋める。入っている値・date_allGrit は変えない（何度流しても結果は同じ）。
 * ⚠️ 先に SELECT で埋める必要のある行だけを選ぶ。埋め終わったあとの取り込みでは UPDATE は走らない。
 * ⚠️ 失敗しても取り込みそのものは巻き戻さない（エラーを返すだけ）。
 * ─────────────────────────────────────────────
 *
 * @param array<int, array<string, mixed>> $rows        id_allGrit に接尾辞を付けたあとの行
 * @param string[]                         $fillColumns allGrit_db で埋める列
 * @return array{inquiry_filled: int, raw_filled: int, errors: string[]}
 */
function portalAllgritFillEmpty(PDO $pdo, array $rows, array $fillColumns): array
{
    $result = ['inquiry_filled' => 0, 'raw_filled' => 0, 'errors' => []];

    $byId = [];
    foreach ($rows as $row) {
        if (!is_array($row)) continue;
        $id = (string)($row['id_allGrit'] ?? '');
        if ($id !== '' && !isset($byId[$id])) $byId[$id] = $row;
    }

    foreach (array_chunk(array_keys($byId), 500) as $ids) {
        try {
            $in = implode(',', array_fill(0, count($ids), '?'));

            // 1) 反響：remarks が空の行
            $stmt = $pdo->prepare(
                "SELECT inquiry_id FROM inquiry_customer
                  WHERE inquiry_id IN ($in) AND (remarks IS NULL OR remarks = '')"
            );
            $stmt->execute(array_map(fn($id) => 'allgrit' . $id, $ids));
            $update = $pdo->prepare(
                "UPDATE inquiry_customer
                    SET remarks = ?,
                        first_name_kana = IF(first_name_kana IS NULL OR first_name_kana = '', ?, first_name_kana),
                        last_name_kana  = IF(last_name_kana  IS NULL OR last_name_kana  = '', ?, last_name_kana)
                  WHERE inquiry_id = ?"
            );
            foreach ($stmt->fetchAll(PDO::FETCH_COLUMN) as $inquiryId) {
                $row = $byId[substr((string)$inquiryId, strlen('allgrit'))] ?? null;
                $remarks = (string)($row['remarks'] ?? '');
                if ($row === null || $remarks === '') continue;
                [$kanaSei, $kanaMei] = portalAllgritKana($row);
                $update->execute([$remarks, $kanaSei, $kanaMei, $inquiryId]);
                $result['inquiry_filled']++;
            }

            // 2) 生データ：追加した列がまだ埋まっていない行
            // ⚠️ 「お客様ID が空」を目印にする。新しい sync の行は必ずお客様ID を持つ。
            //   古い sync（列を送らない）の行が先に入っても空のままなので、あとで埋められる。
            $stmt = $pdo->prepare(
                "SELECT id_allGrit FROM allGrit_db
                  WHERE id_allGrit IN ($in) AND (customer_no_allGrit IS NULL OR customer_no_allGrit = '')"
            );
            $stmt->execute($ids);
            $sets = implode(', ', array_map(fn($c) => "`$c` = ?", $fillColumns));
            $update = $pdo->prepare("UPDATE allGrit_db SET $sets WHERE id_allGrit = ?");
            foreach ($stmt->fetchAll(PDO::FETCH_COLUMN) as $id) {
                $row = $byId[(string)$id];
                // ⚠️ 送られてきた行にお客様ID が無い（古い sync）なら埋めない。空で上書きして目印だけ付くのを防ぐ
                if (trim((string)($row['customer_no_allGrit'] ?? '')) === '') continue;
                $values = array_map(fn($c) => (string)($row[$c] ?? ''), $fillColumns);
                $update->execute([...$values, $id]);
                $result['raw_filled']++;
            }
        } catch (Throwable $e) {
            $result['errors'][] = '空の項目の埋め込みに失敗: ' . $e->getMessage();
        }
    }

    return $result;
}

/**
 * フリガナ（kana_allGrit）を姓・名に分ける（v2.2.314）。
 *
 * ⚠️ 全角・半角の空白で分ける。空白が無いときは全部を姓のフリガナにする。
 *   ひらがなのままでも入れる（顧客DBへの取り込みで画面がカタカナに直す。ListOrder.tsx の hiraToKata）。
 *
 * @return array{0: string, 1: string}
 */
function portalAllgritKana(array $row): array
{
    $kana = trim((string)($row['kana_allGrit'] ?? ''));
    if ($kana === '') {
        return ['', ''];
    }
    $parts = preg_split('/[\s　]+/u', $kana, 2);
    return [(string)($parts[0] ?? ''), (string)($parts[1] ?? '')];
}
