/**
 * イベント内容（プレゼントなど）の言葉 → Font Awesome のアイコン（v2.2.348 新規。カレンダーのイベント内容・社内キャンペーン）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 上から順に見て、最初に当たったアイコンを使う（例「Amazonギフトカード」はギフト）。当たらなければ星。
 * ⚠️ Font Awesome は v6.2.0 の無料版（public/index.html）。⚠️ 足すときは無料版にあるアイコンだけ。
 * ⚠️ 言葉を足すときはここだけ直す（画面ごとに持たない）。
 * ─────────────────────────────────────────────
 */
const RULES: [RegExp, string][] = [
    [/ギフト|商品券|quo|クオカード/i, 'fa-gift'],
    [/refa|リファ/i, 'fa-spa'],
    [/ガラポン|抽選/, 'fa-dice'],
    [/お菓子|詰め放題|つめ放題/, 'fa-candy-cane'],
    [/つかみ取り/, 'fa-hand'],
    [/ミニカー|のりもの|乗り物/, 'fa-car'],
    [/アニア|恐竜|フィギュア/, 'fa-dragon'],
    [/アンパンマン|映画|シネマ/, 'fa-film'],
    [/スクイーズ|ぬいぐるみ/, 'fa-face-smile'],
    [/シール/, 'fa-note-sticky'],
    [/ゲーム/, 'fa-gamepad'],
    [/チケット|招待券/, 'fa-ticket'],
    [/キッチンカー/, 'fa-truck'],
    [/マルシェ|物産展/, 'fa-store'],
    [/タオル|檜/, 'fa-leaf'],
    [/補助金|値引き|キャンペーン|万円/, 'fa-yen-sign'],
    [/グルメ|食|ホテル/, 'fa-utensils'],
];
export const DEFAULT_CONTENT_ICON = 'fa-star';

/** 内容の言葉のアイコン（'fa-gift' など。fa-solid と組み合わせて使う） */
export const contentIconOf = (label: string): string => RULES.find(([re]) => re.test(label))?.[1] ?? DEFAULT_CONTENT_ICON;
