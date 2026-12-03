import { execute } from '../../db/pool';
import { logger } from '../../utils/logger';
import { manYenTextOf } from '../teamSummary/manYen';

/**
 * 事前アンケートの総予算・年収を、同じメールアドレスの反響と顧客DB（注文）に入れる（v2.2.334）。
 *
 * ─────────────────────────────────────────────
 * totalBudget  → inquiry_customer.budget        ・master_data.budget
 * annualIncome → inquiry_customer.annual_income ・master_data.customer_contacts_annual_income
 * ⚠️ 回答のまま入れる（例「3000万円～3500万円」）。数として読むときに teamSummary/manYen.ts が中央値にする。
 * ⚠️ すでに値があるところには入れない。1〜9 の数字（全角も）が無い値（空・NULL・「0万円」・「万円」・「未定」）は空とみなす。
 * ⚠️ メールアドレスは空白（半角・全角・タブ）を除き、大文字小文字を区別しないで比べる（アンケートの値はもう小文字・空白なし）。
 * ⚠️ 事前アンケートは注文のブランドだけなので、建売の反響・顧客DB には入れない。
 * ⚠️ 失敗してもアンケートの受付は止めない（ログだけ残す）。
 * ─────────────────────────────────────────────
 */

const MAIL_KEY = (column: string): string => `LOWER(REPLACE(REPLACE(REPLACE(COALESCE(${column}, ''), ' ', ''), '　', ''), CHAR(9), ''))`;
// ⚠️ 全角の数字（「４５００」）も入っているとみなす（ローカルの顧客DB に実際にある）
const EMPTY = (column: string): string => `COALESCE(${column}, '') NOT REGEXP '[1-9１-９]'`;

/** 1つの列だけを入れる（予算と年収で空いている列が違うことがあるので、列ごとに UPDATE する） */
const fill = async (table: string, column: string, mailColumn: string, value: string, mail: string): Promise<number> => {
  const result = await execute(
    `UPDATE ${table} SET ${column} = ? WHERE ${MAIL_KEY(mailColumn)} = ? AND ${EMPTY(column)}`,
    [value, mail]
  );
  return result.affectedRows;
};

export const linkSurveyBudget = async (answers: Record<string, string>): Promise<void> => {
  const mail = String(answers.emailAddress ?? '').replace(/\s+/g, '').toLowerCase();
  if (mail === '') return;
  const budget = manYenTextOf(answers.totalBudget);
  const income = manYenTextOf(answers.annualIncome);
  const targets: [string, string, string, string | null][] = [
    ['inquiry_customer', 'budget', 'mail', budget],
    ['inquiry_customer', 'annual_income', 'mail', income],
    ['master_data', 'budget', 'customer_contacts_email', budget],
    ['master_data', 'customer_contacts_annual_income', 'customer_contacts_email', income],
  ];
  const done: string[] = [];
  for (const [table, column, mailColumn, value] of targets) {
    if (value === null) continue;
    try {
      const n = await fill(table, column, mailColumn, value, mail);
      if (n > 0) done.push(`${table}.${column}=${n}`);
    } catch (error) {
      logger.error(`before_survey_entry: 予算・年収を ${table}.${column} に入れられませんでした: ${(error as Error).message}`);
    }
  }
  if (done.length > 0) logger.info(`before_survey_entry: 予算・年収を入れました ${done.join(' ')}`);
};
