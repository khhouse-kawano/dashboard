<?php

/**
 * ラストクリック媒体・認知媒体（v2.2.325）。② が落ちたときの予備（handlers/campaign_form.php）で使う。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ ② の backend-express/src/features/inquiryMedia/lastClick.ts・awareness.ts と同じ決まりにする（片方だけ直さない）。
 * ⚠️ ① は landing_params（最後に見た広告パラメータ付きページ）だけで決める。② は訪問の記録（tracking_touches）も見る。
 *   そのため ① で受けた反響は、広告パラメータが無ければ「ホームページ反響」になる（② なら「自然検索」「直接」などになることがある）。
 * ─────────────────────────────────────────────
 */

/** utm の値をそろえる（小文字・+ と空白を除く） */
function lcNorm(?string $value): string
{
    $text = rawurldecode(str_replace('+', ' ', (string)$value));
    return mb_strtolower(preg_replace('/[\s+]/u', '', $text) ?? '', 'UTF-8');
}

function lcHas(array $p, string $key): bool
{
    return trim((string)($p[$key] ?? '')) !== '';
}

/** landing_params（クエリ文字列）→ ラストクリック媒体。⚠️ ② の classifyParams と同じ順 */
function lcLastClickFromParams(string $landingParams): string
{
    $p = [];
    parse_str(ltrim($landingParams, '?'), $p);
    $s = lcNorm(is_string($p['utm_source'] ?? null) ? $p['utm_source'] : '');
    $m = lcNorm(is_string($p['utm_medium'] ?? null) ? $p['utm_medium'] : '');
    $paid = (bool)preg_match('/^(cpc|ppc|paid|display|banner|lap|cpm|ad|ads|sem)/', $m);
    $meta = ['meta', 'meta-sitelink', 'fb/ig', 'fg/ib', 'fb', 'ig', 'an', 'th', 'facebook', 'instagram', 'facebook/instagram', 'threads'];
    $flyer = ['flyer', 'flier', 'posting', 'living', 'introductory', 'qr', 'dm'];

    if (lcHas($p, 'gclid') || lcHas($p, 'gbraid') || lcHas($p, 'wbraid') || $s === 'google') return 'Google広告';
    if (lcHas($p, 'yclid') || $s === 'yahoo') return 'Yahoo!広告';
    if ($s === 'tiktok') return 'TikTok広告';
    if ($s === 'line') return $paid ? 'LINE広告' : 'LINE';
    if (in_array($s, $meta, true)) {
        if ($paid || !in_array($s, ['ig', 'instagram', 'facebook', 'threads'], true)) return 'Meta広告';
        return $s === 'threads' ? 'Threads' : ($s === 'facebook' ? 'Facebook' : 'Instagram');
    }
    if ($s === 'youtube') return 'YouTube';
    if (lcHas($p, 'flyer') || in_array($s, $flyer, true)) return 'チラシ・QR';
    if (preg_match('/(chatgpt|openai|perplexity|gemini\.google|copilot|claude\.ai)/', $s)) return 'AI検索';
    if ($s !== '') return 'その他';
    if (lcHas($p, 'fbclid')) return 'Instagram/Facebook';
    return 'ホームページ反響';
}

/**
 * 顧客情報の反響媒体の選択肢（last_click_medium）。⚠️ ② の features/information/index.ts の lastClickMediumOf と同じ。
 * ⚠️ 表が無い（SQL を流す前）・読めないときは空の配列（画面は媒体マスタで選択肢を作る）。
 */
function informationLastClickMedium(PDO $pdo, string $flag): array
{
    if (!in_array($flag, ['order_flag', 'spec_flag'], true)) return [];
    try {
        $stmt = $pdo->query("SELECT medium FROM last_click_medium WHERE {$flag} = 1 ORDER BY sort_key, no");
        return $stmt ? array_map('strval', $stmt->fetchAll(PDO::FETCH_COLUMN)) : [];
    } catch (PDOException $e) {
        error_log('information: last_click_medium を読めません: ' . $e->getMessage());
        return [];
    }
}

/** 認知媒体を 'A,B' の形に（配列でもカンマ区切りでも）。1つ 40 文字・30 個まで。⚠️ ② の cleanAwareness と同じ */
function lcCleanAwareness($value): string
{
    $raw = is_array($value) ? $value : (is_string($value) ? preg_split('/[,、，]/u', $value) : []);
    $items = [];
    foreach ($raw as $v) {
        if (!is_string($v) && !is_int($v) && !is_float($v)) continue;
        $text = preg_replace('/[,、，\r\n\t]/u', ' ', (string)$v) ?? '';
        $text = mb_substr(trim(preg_replace('/\s+/u', ' ', $text) ?? ''), 0, 40, 'UTF-8');
        if ($text !== '' && !in_array($text, $items, true)) $items[] = $text;
        if (count($items) >= 30) break;
    }
    return implode(',', $items);
}
