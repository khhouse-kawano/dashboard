/**
 * 反響内容（inquiry_customer.remarks）の過去分を埋める ① 用の SQL を書き出す（v2.2.316）。
 *
 *   docker exec dashboard-express-api-1 sh -c 'npx tsx src/cli/printInquiryRemarksSql.ts' > backend/scripts/sql/<日付>_inquiry_remarks_backfill_<版>.sql
 *
 * ⚠️ DB には触らない（SQL を標準出力に書くだけ）。⚠️ ただし読み込む features/list が DB の設定を読むので、② のコンテナの中で動かす。
 * ⚠️ ポータルの元データから作る部分は ② の反響一覧と同じ式（features/list/inquiryRemarks.ts）。
 *
 * 流す順：
 *   1. SUUMO・HOME'S・タウンライフ・持ち家計画 … 元データから（remarks が空の行だけ）
 *   2. ホームページのフォーム（form・homepage で始まる）… 反響の行の値から、②のフォームと同じ並びで作り直す。
 *      前から入っている文（ご質問）は「その他ご質問・ご要望」として残す。⚠️ 「お名前：」がある行は作り直し済みとして触らない（2回流しても同じ）
 *   3. 残りの remarks が空の行 … 反響の行の値から（反響日・お名前・連絡先・住所など）。
 *      ⚠️ ALLGRIT は外す（取込のときに allGrit_db の全項目で埋まる。v2.2.314 の portalAllgritFillEmpty）
 */
import { PORTAL_SOURCES, portalRemarksBackfillSql } from '../features/list/inquiryRemarks';

/** 反響の行の列から「見出し：値」を改行でつなぐ式（remarksText と同じ規則：空と ~ は書かない） */
const columnsExpr = (fields: ReadonlyArray<readonly [label: string, expr: string]>): string =>
  `CONCAT_WS(CHAR(10), ${fields.map(([label, expr]) => {
    const v = `TRIM(COALESCE(${expr}, ''))`;
    return `IF(${v} IN ('', '~'), NULL, CONCAT('${label}：', ${v}))`;
  }).join(', ')})`;

const fullName = `CONCAT_WS(' ', NULLIF(TRIM(i.first_name), ''), NULLIF(TRIM(i.last_name), ''))`;
const kanaName = `CONCAT_WS(' ', NULLIF(TRIM(i.first_name_kana), ''), NULLIF(TRIM(i.last_name_kana), ''))`;
const address = `CONCAT(COALESCE(i.pref, ''), COALESCE(i.city, ''), COALESCE(i.town, ''), COALESCE(i.street, ''), COALESCE(i.building, ''))`;
const phone = `CONCAT_WS(' / ', NULLIF(TRIM(i.mobile), ''), NULLIF(TRIM(i.landline), ''))`;

/** 2. ホームページのフォーム。⚠️ 並びと見出しは ② campaignForm/entry.ts の formRemarks と同じ（年齢は反響の行に無いので出せない） */
const FORM_FIELDS: ReadonlyArray<readonly [string, string]> = [
  ['キャンペーン名', 'i.hp_campaign'],
  ['来場希望場所', 'i.shop'],
  ['お名前', fullName],
  ['お名前（カナ）', kanaName],
  ['来場希望日', 'i.reserved_date'],
  ['来場希望時間', 'i.reserved_time'],
  ['携帯番号', 'i.mobile'],
  ['メールアドレス', 'i.mail'],
  ['LINE ID', 'i.line_id'],
  ['郵便番号', 'i.zip'],
  ['住所', `CONCAT(COALESCE(i.pref, ''), COALESCE(i.city, ''), COALESCE(i.town, ''), COALESCE(i.street, ''))`],
  ['お問い合わせのきっかけ', 'i.response_medium'],
  ['その他ご質問・ご要望', 'i.remarks'],
];

/** 3. 残りの行 */
const BASIC_FIELDS: ReadonlyArray<readonly [string, string]> = [
  ['反響日', 'i.inquiry_date'],
  ['反響媒体', 'i.response_medium'],
  ['お名前', fullName],
  ['フリガナ', kanaName],
  ['電話番号', phone],
  ['メールアドレス', 'i.mail'],
  ['LINE ID', 'i.line_id'],
  ['郵便番号', 'i.zip'],
  ['住所', address],
  ['建築予定地', 'i.area'],
  ['来場予約日', 'i.reserved_date'],
  ['来場予約時間', 'i.reserved_time'],
];

const lines: string[] = [];
lines.push(`-- =====================================================================
-- v2.2.316 反響内容（inquiry_customer.remarks）の過去分を埋める
--   backend-express/src/cli/printInquiryRemarksSql.ts で作成（手で直さない）
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ update_log の SQL のあとに流す
-- ⚠️ remarks が空の行だけ埋める（2. のフォームは「お名前：」の無い行を作り直す）。2回流しても結果は同じ
-- =====================================================================`);

lines.push(`\n-- 1. ポータルの元データから`);
PORTAL_SOURCES.forEach(source => lines.push(portalRemarksBackfillSql(source)));

lines.push(`-- 2. ホームページのフォーム（form・homepage で始まる反響）
SET SQL_SAFE_UPDATES = 0;
UPDATE inquiry_customer i
   SET i.remarks = ${columnsExpr(FORM_FIELDS)}
 WHERE (i.inquiry_id LIKE BINARY 'form%' OR i.inquiry_id LIKE BINARY 'homepage%')
   AND i.medium = 'ホームページ反響'
   AND (i.remarks IS NULL OR i.remarks NOT LIKE '%お名前：%');
SET SQL_SAFE_UPDATES = 1;
`);

lines.push(`-- 3. 残りの remarks が空の行（⚠️ ALLGRIT は外す）
SET SQL_SAFE_UPDATES = 0;
UPDATE inquiry_customer i
   SET i.remarks = ${columnsExpr(BASIC_FIELDS)}
 WHERE (i.remarks IS NULL OR i.remarks = '')
   AND i.inquiry_id NOT LIKE BINARY 'allgrit%';
SET SQL_SAFE_UPDATES = 1;
`);

lines.push(`-- 確認：媒体ごとの remarks の入り具合
SELECT medium, COUNT(*) AS n, SUM(remarks IS NOT NULL AND remarks <> '') AS filled
  FROM inquiry_customer GROUP BY medium ORDER BY n DESC LIMIT 20;
`);

process.stdout.write(lines.join('\n'));
