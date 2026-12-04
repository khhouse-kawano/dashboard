<?php

/**
 * イベントカレンダーの読み出し。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ **一覧の取り方をここ1箇所にまとめてある。**
 *
 * ⚠️ ⚠️ **`calendar.php` / `calendar_add.php` / `calendar_change.php` の3つが
 *   ⚠️ 同じ一覧を返す。** ⚠️ それぞれにSQLを書くと、
 *   ⚠️⚠️ **片方だけ条件を直したときに「登録直後だけ表示が違う」という
 *   ⚠️ 気づきにくい食い違いが生まれる。**
 *
 * ⚠️ 2026-09-30（v2.2.155）に旧APIから移植した際、⚠️ **3箇所に同じSQLを書いていたのを
 *   ⚠️ ここへ寄せた。**
 * ─────────────────────────────────────────────
 */

/**
 * イベントの一覧。
 *
 * ⚠️⚠️ **`flag = 1` だけを返す。**
 *   ⚠️ ⚠️ **削除は行を消さず `flag = 0` にする運用**である
 *     （⚠️ 実データに129行ある。⚠️ **旧APIからの引き継ぎ**）。
 *   ⚠️ ⚠️ **この条件を外すと、削除したイベントが画面に戻る。**
 */
function calendarEvents(PDO $pdo): array
{
    return $pdo
        ->query('SELECT * FROM event_calendar WHERE flag = 1')
        ->fetchAll(PDO::FETCH_ASSOC);
}

/**
 * 1つの内容の小さな差を丸める（2026-12-04 の指示）。全角の英数字・記号は半角に、空白の続きは1つに、前後の空白は落とす。
 * ⚠️ ② の features/calendarContents.ts の tidyContent と同じ（片方だけ直さない）。
 */
function calendarContentItem(string $value): string
{
    $v = mb_convert_kana($value, 'as', 'UTF-8');
    return trim((string)preg_replace('/\s+/u', ' ', $v));
}

/**
 * イベント内容（v2.2.347。event_calendar.contents）をそろえる。
 *
 * ⚠️ 配列でも JSON の文字列でも受ける。小さな差を丸め（calendarContentItem）、空と重複を除く（1つ100文字・30件まで）。
 * ⚠️ ② の features/calendarContents.ts の normalizeContents と同じ決まり（片方だけ直さない）。
 * @return string|null JSON の配列の文字列。1つも無ければ null（列は NULL ＝ 未入力）
 */
function calendarContentsJson($value): ?string
{
    $list = $value;
    if (is_string($value)) {
        if (trim($value) === '') return null;
        $decoded = json_decode($value, true);
        $list = is_array($decoded) ? $decoded : [$value];
    }
    if (!is_array($list)) return null;
    $items = [];
    foreach ($list as $v) {
        if (!is_string($v) && !is_int($v) && !is_float($v)) continue;
        $item = mb_substr(calendarContentItem((string)$v), 0, 100);
        if ($item === '' || in_array($item, $items, true)) continue;
        $items[] = $item;
        if (count($items) >= 30) break;
    }
    return $items === [] ? null : json_encode($items, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

/**
 * 実績の一覧。
 *
 * ⚠️ イベント×日×店舗×区分ごとの人数
 *   （⚠️ 区分は `reserved` / `new` / `next` / `registered`）。
 * ⚠️⚠️ **`event_id` はほとんど 0** なので、⚠️ **突き合わせは店舗・イベント名・日付で行う。**
 */
function calendarReserved(PDO $pdo): array
{
    return $pdo
        ->query('SELECT * FROM reserved_calendar')
        ->fetchAll(PDO::FETCH_ASSOC);
}

/**
 * 実績を1件書き込む（無ければ追加、あれば更新）。
 *
 * ⚠️⚠️ **先に「その行があるか」を見ること。**
 *   ⚠️ ⚠️ **`UPDATE` の影響行数で判断してはならない。**
 *     ⚠️⚠️ **MySQL は値が変わらなかった UPDATE を「0行」と数える。**
 *     ⚠️ そのため「同じ人数をもう一度送る」と ⚠️ **行が二重に増える。**
 *   ⚠️ ⚠️ **実際にこれを踏んだ**（2026-09-30 の検証で `new=3` が2行になった）。
 *
 * ⚠️ `reserved_calendar` に一意キーが無いため、⚠️ **`ON DUPLICATE KEY` は使えない。**
 */
function calendarSaveReserved(
    PDO $pdo,
    int $eventId,
    string $shop,
    string $event,
    string $date,
    string $category,
    int $count
): void {
    $find = $pdo->prepare(
        'SELECT id FROM reserved_calendar
          WHERE shop = ? AND event = ? AND date = ? AND category = ?
          LIMIT 1'
    );
    $find->execute([$shop, $event, $date, $category]);
    $existing = $find->fetchColumn();

    if ($existing !== false) {
        $pdo->prepare('UPDATE reserved_calendar SET count = ? WHERE id = ?')
            ->execute([$count, (int)$existing]);
        return;
    }

    $pdo->prepare(
        'INSERT INTO reserved_calendar (event_id, shop, event, date, count, category)
         VALUES (?, ?, ?, ?, ?, ?)'
    )->execute([$eventId, $shop, $event, $date, $count, $category]);
}
