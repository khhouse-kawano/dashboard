import { env } from '../config/env';
import { executeLarge } from '../db/pool';
import { logger } from '../utils/logger';
import { clean } from './campaignForm/text';
import { mailKey, parseAge, toDateKey } from './customerAge';
import { keyMatches } from './memberEntry/entry';

/**
 * ⚠️ 一時的な受け口（v2.2.331）。通知メールの「年齢：」を、メールアドレスが一致する顧客台帳（注文）と反響一覧に入れる。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 送ってくるのは GAS（backend/scripts/gas/AgeBackfill.gs。過去500日のメールを1回だけ読む）。合い言葉は MEMBER_ENTRY_KEY。
 * ⚠️ 取り込みが終わったら、この request（age_backfill_import）は消してよい（docs/deploy-v2.2.331.md の「終わったら」）。
 * 引数：key・items（[{ mail, age, date }] を200件まで。date はメールの日（'YYYY/MM/DD' か 'YYYY-MM-DD'））
 * 入れ方（一度だけ流す SQL（2026-12-02_customer_current_age_backfill.sql）と同じ）
 *   ・メールアドレスは空白（半角・全角）を除き、大文字小文字を区別しない
 *   ・年齢は「反響したときの年齢」。current_age_date にメールの日を入れる（画面が経過年数を足す）
 *   ・顧客台帳は生年月日がある顧客には入れない（生年月日から数えた年齢のほうが正しい）
 *   ・すでに入っている年齢のほうが新しい日のものなら上書きしない（同じメールアドレスが何件も来ても、新しい日のものが残る）
 * ⚠️ 1回の UPDATE でまとめて突き合わせる（1件ずつだと顧客台帳を件数ぶん読むことになる）
 * ─────────────────────────────────────────────
 */

const MAX_ITEMS = 200;
const VALID_BIRTH = "(COALESCE(m.customer_contacts_birth_date, '') REGEXP '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'"
  + ' AND YEAR(CURDATE()) - CAST(LEFT(m.customer_contacts_birth_date, 4) AS SIGNED) BETWEEN 1 AND 129)';
const NORMALIZED = (column: string): string => `LOWER(REPLACE(REPLACE(REPLACE(${column}, ' ', ''), '　', ''), CHAR(9), ''))`;

export interface AgeImportResult {
  httpStatus: number;
  body: Record<string, unknown>;
}

export const runAgeBackfillImport = async (raw: Record<string, unknown>): Promise<AgeImportResult> => {
  const body = raw ?? {};
  if (!keyMatches(clean(body.key, 200))) {
    if (env.memberEntryKey === '') logger.warn('MEMBER_ENTRY_KEY が未設定のため、年齢の取り込みを断りました。');
    return { httpStatus: 401, body: { status: 'error', message: '合い言葉が違います。' } };
  }
  const items = Array.isArray(body.items) ? (body.items as unknown[]).slice(0, MAX_ITEMS) : [];

  // メールアドレスごとに、いちばん新しい日のもの（同じ日なら年齢の大きいほう）
  const latest = new Map<string, { age: number; date: string }>();
  let invalid = 0;
  for (const item of items) {
    const o = (item ?? {}) as Record<string, unknown>;
    const mk = mailKey(clean(o.mail, 190));
    const age = parseAge(o.age);
    const date = toDateKey(o.date);
    if (mk === '' || !mk.includes('@') || age === null || age < 1 || date === null) { invalid++; continue; }
    const prev = latest.get(mk);
    if (!prev || prev.date < date || (prev.date === date && prev.age < age)) latest.set(mk, { age, date });
  }
  if (latest.size === 0) {
    return { httpStatus: 200, body: { status: 'ok', received: items.length, invalid, master: 0, inquiry: 0 } };
  }

  const entries = [...latest.entries()];
  const src = entries.map(() => 'SELECT ? AS mk, ? AS age, ? AS d').join(' UNION ALL ');
  const params = entries.flatMap(([mk, v]) => [mk, v.age, v.date]);
  try {
    const master = await executeLarge(
      `UPDATE master_data m JOIN (${src}) s ON s.mk = ${NORMALIZED('m.customer_contacts_email')}
          SET m.current_age = s.age, m.current_age_date = s.d
        WHERE COALESCE(m.customer_contacts_email, '') <> '' AND NOT ${VALID_BIRTH}
          AND (m.current_age_date IS NULL OR m.current_age_date < s.d)`,
      params
    );
    const inquiry = await executeLarge(
      `UPDATE inquiry_customer i JOIN (${src}) s ON s.mk = ${NORMALIZED('i.mail')}
          SET i.current_age = s.age, i.current_age_date = s.d
        WHERE COALESCE(i.mail, '') <> '' AND (i.current_age_date IS NULL OR i.current_age_date < s.d)`,
      params
    );
    return {
      httpStatus: 200,
      body: { status: 'ok', received: items.length, invalid, master: master.affectedRows, inquiry: inquiry.affectedRows },
    };
  } catch (error) {
    logger.error(`age_backfill_import: 年齢の取り込みに失敗: ${(error as Error).message}`);
    return { httpStatus: 500, body: { status: 'error', message: '取り込みに失敗しました。' } };
  }
};
