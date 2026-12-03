<?php

declare(strict_types=1);

if (!function_exists('portalManYenText')) {
    /**
     * v2.2.334 ポータルの予算・年収の回答 → inquiry_customer.budget / annual_income に入れる値。
     *
     * ⚠️ 回答のまま入れる（例「2500～3000万円」「4000万円以上」）。中央値にはしない
     *   （数として読むときに ② の features/teamSummary/manYen.ts が中央値にする）。
     * ⚠️ 1〜9 の数字が無い値は null（「未定」・空・「0万円」）。
     * ⚠️「万」も「円」も無い値は null。ポータルの列ずれで住所や展示場名が入っている行がある
     *   （例 suumo_db.budget_suumo「大分県大分市（土地有）」・homes_db.income_homes「宮崎展示場｜平屋モデルハウス」）。
     * ⚠️ 一度だけ流す SQL（2026-12-02_inquiry_budget_income_backfill.sql）も同じ条件で選ぶ。
     */
    function portalManYenText($value): ?string
    {
        $text = trim(mb_convert_kana((string)($value ?? ''), 'n', 'UTF-8'));
        if (!preg_match('/[1-9]/', $text)) {
            return null;
        }
        if (!preg_match('/[万円億]/u', $text)) {
            return null;
        }
        return mb_substr($text, 0, 100);
    }
}
