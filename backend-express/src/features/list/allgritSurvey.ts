import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../../config/env';
import { execute, query } from '../../db/pool';
import { logger } from '../../utils/logger';
import { clean } from '../campaignForm/text';
import { keyMatches } from '../memberEntry/entry';

/**
 * ALLGRIT の「ご来店前の事前アンケート」のメール → 反響（inquiry_customer）の remarks の末尾に足す（v2.2.318）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 送ってくるのは GAS（backend/scripts/gas/AllgritOrderSurveyMail.gs。5分おき・newer_than:1d）。合い言葉は MEMBER_ENTRY_KEY。
 *   ⚠️ 同じメールが何度も届く。見出しの行（SURVEY_HEADER＋受信日時）が remarks にあれば足さない（status: exists）。
 * ⚠️ 反響の探し方:
 *   1. メールの URL のお客様ID（customers/<番号>）＝ allGrit_db.customer_no_allGrit → 反響 `allgrit<id_allGrit>`
 *   2. 無ければ ALLGRIT の反響のうち、携帯番号（数字だけ）と姓・名がそろって同じもの
 *   ⚠️ どちらも無ければ何もしない（status: not_found）。ALLGRIT の取り込みは30分おき・メールは5分おきなので、
 *     アンケートが先に届くことがある。GAS が直近1日のメールを読み直すので、反響が入ったあとの実行で足される。
 * ⚠️ 足す形: 見出しの行「事前アンケート（ALLGRIT）：受信日時」＋「質問：回答」を1行ずつ（回答が空の項目は入れない）。
 *   ⚠️ 画面（frontend/src/components/list/inquiryDetail.ts の splitAllgritSurvey）が見出しの行から下を事前アンケートとして分けて出す。
 *   ⚠️ 長い質問文は短い見出しに直す（画面は 30 文字を超える見出しを見出しとして読まない）。
 * ⚠️ 同じ回答を allGrit_db の survey_*_allGrit の列にも入れる（saveSurveyColumns）。
 * ─────────────────────────────────────────────
 */

/** ⚠️ 画面の inquiryDetail.ts の ALLGRIT_SURVEY_HEADER と同じ文字にすること */
const SURVEY_HEADER ='事前アンケート（ALLGRIT）';

const RECEIVED_PATTERN = /^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}$/;
/** 送られてくる「質問: 回答」の上限（いまのメールは 27 項目） */
const MAX_ANSWERS = 80;
/** 画面が見出しとして読む長さ（inquiryDetail.ts の LABEL_LINE） */
const MAX_LABEL = 30;

/**
 * 質問文 → [見出し, allGrit_db の列, 「その他」の記入欄の列]。⚠️ 2026-11 のメールの見本から。
 * ⚠️ ALLGRIT が質問を変えたら、ここも変えること（無い質問は shortLabel で縮めて remarks にだけ入れる）。
 * ⚠️ 列を足したら 2026-11-30_update_log_2.2.318.sql の ALTER TABLE と定義書（tabledef/tables/allGrit_db.md）も。
 */
const QUESTIONS: Record<string, readonly [label: string, column: string, otherColumn?: string]> = {
  '年齢': ['年齢', 'survey_age_allGrit'],
  '新しいお住まいについて、いつ頃からご検討を始められたか教えてください。': ['検討を始めた時期', 'survey_start_allGrit'],
  'ご入居希望時期を教えてください。': ['入居希望時期', 'survey_move_in_allGrit'],
  '今まで何社の住宅会社様へご訪問されたか教えてください。': ['訪問した住宅会社の数', 'survey_visited_allGrit'],
  '新しいお住まいをご検討される理由を教えてください。(複数選択可)': ['検討の理由', 'survey_reason_allGrit', 'survey_reason_other_allGrit'],
  '今後の行動予定について教えてください。': ['今後の行動予定', 'survey_plan_allGrit', 'survey_plan_other_allGrit'],
  'お家の広さはどのくらいをご希望か教えてください。': ['希望の広さ', 'survey_size_allGrit'],
  'ご希望の間取りを教えてください。': ['希望の間取り', 'survey_layout_allGrit'],
  '重視している項目を教えてください。': ['重視している項目', 'survey_priority_allGrit'],
  'ご入居予定の人数を教えてください。': ['入居予定の人数', 'survey_residents_allGrit'],
  'お家づくりの総予算を教えてください。': ['総予算', 'survey_budget_allGrit'],
  'ご希望の月々の返済額を教えてください。': ['希望の月々の返済額', 'survey_repayment_allGrit'],
  '前年度のご年収を教えてください。': ['前年度の年収', 'survey_income_allGrit'],
  '勤続年数を教えてください。': ['勤続年数', 'survey_service_years_allGrit'],
  'その他、ご年収がある方がいらっしゃるか教えてください。(複数選択可)': ['ほかに年収がある方', 'survey_other_earner_allGrit'],
  'ご年収がある方のご年収を教えてください。': ['その方の年収', 'survey_other_income_allGrit'],
  '自己資金でのお支払いのご予定があるか教えてください。': ['自己資金の予定', 'survey_own_funds_allGrit'],
  'その他ローンがございましたら教えてください。(複数選択可)': ['ほかのローン', 'survey_other_loans_allGrit'],
  '当日したいことを教えてください。(複数選択可)': ['当日したいこと', 'survey_todo_allGrit'],
  '新しいお住まいのご希望を教えてください。(複数選択可)': ['希望の住まい', 'survey_housing_allGrit', 'survey_housing_other_allGrit'],
  'ご希望の土地のエリアを教えてください。': ['希望の土地のエリア', 'survey_land_area_allGrit'],
  'ご紹介者さまがいる場合はご紹介者さまの氏名をご記入ください。': ['紹介者', 'survey_referrer_allGrit'],
};

/** allGrit_db に入れる列（受信日時の列 ＋ QUESTIONS の列）。⚠️ 列名はここから組み立てるので、SQL に外の値は入らない */
const SURVEY_DATE_COLUMN = 'survey_date_allGrit';
const SURVEY_COLUMNS:readonly string[] = [
  SURVEY_DATE_COLUMN,
  ...Object.values(QUESTIONS).flatMap(([, column, other]) => (other ? [column, other] : [column])),
];

/** 反響にすでにある項目（足さない） */
const SKIP_LABELS = new Set(['姓', '名', '電話番号']);

/** 「その他」を選んだ人の記入欄。⚠️ 直前の質問の続きなので「直前の見出し（その他）」にする */
const OTHER_NOTE = /「その他」を選択された方/;

export interface AllgritSurveyResult {
  httpStatus: number;
  body: { status: 'success' | 'exists' | 'not_found' | 'error'; message: string };
}

interface InquiryRow extends RowDataPacket {
  id: number;
  inquiry_id: string;
}

/** 全角数字も数字として、数字だけを残す */
const digits = (value: string): string =>
  value.replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0)).replace(/\D/g, '');

/** 表に無い質問文を縮める（「(複数選択可)」「教えてください。」などを除き、30 文字まで） */
const shortLabel = (question: string): string => {
  const label = question
    .replace(/[(（]複数選択可[)）]/g, '')
    .replace(/(を|について)?(教えてください|ご記入ください|お願いいたします)。?$/, '')
    .replace(/。$/, '')
    .replace(/：/g, ' ')
    .trim();
  return label.length > MAX_LABEL ? `${label.slice(0, MAX_LABEL - 1)}…` : label;
};

/**
 * 「質問: 回答」の並び → remarks に足す行（見出しの行は含まない）と、allGrit_db の列に入れる値。
 * ⚠️ 「その他」の記入欄は、直前の質問の「見出し（その他）」・直前の質問の otherColumn にする。
 */
const readSurvey = (
  answers: ReadonlyArray<{ label: string; value: string }>
): { lines: string[]; columns: Record<string, string> } => {
  const lines: string[] = [];
  const columns: Record<string, string> = {};
  let previous: readonly [label: string, column: string, otherColumn?: string] | null = null;
  answers.forEach(({ label: question, value }) => {
    if (SKIP_LABELS.has(question)) return;
    let label: string;
    let column: string | undefined;
    if (OTHER_NOTE.test(question) && previous !== null) {
      label = `${previous[0]}（その他）`;
      column = previous[2];
    } else {
      const known = QUESTIONS[question];
      label = known?.[0] ?? shortLabel(question);
      column = known?.[1];
      previous = known ?? [label, ''];
    }
    if (column && value !== '') columns[column] = value;
    if (label !== '' && value !== '') lines.push(`${label}：${value}`);
  });
  return { lines, columns };
};

/** 送られてきた answers を { label, value } の並びにする（形の違うものは捨てる） */
const readAnswers = (raw: unknown): { label: string; value: string }[] => {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_ANSWERS).flatMap((item) => {
    if (item === null || typeof item !== 'object') return [];
    const { label, value } = item as Record<string, unknown>;
    return [{ label: clean(label, 200), value: clean(value, 500) }];
  });
};

/** 足す先の反響を探す（見つからなければ null） */
const findInquiry = async (customerNo: string, sei: string, mei: string, phone: string): Promise<InquiryRow | null> => {
  if (customerNo !== '') {
    const rows = await query<InquiryRow>(
      `SELECT i.id, i.inquiry_id FROM inquiry_customer i
         JOIN allGrit_db a ON i.inquiry_id = CONCAT('allgrit', a.id_allGrit)
        WHERE a.customer_no_allGrit = ?
        ORDER BY i.id DESC LIMIT 1`,
      [customerNo]
    );
    if (rows.length > 0) return rows[0];
  }
  if (phone.length >= 10 && sei !== '' && mei !== '') {
    const rows = await query<InquiryRow>(
      `SELECT id, inquiry_id FROM inquiry_customer
        WHERE inquiry_id LIKE BINARY 'allgrit%'
          AND REPLACE(REPLACE(mobile, '-', ''), ' ', '') = ?
          AND TRIM(first_name) = ? AND TRIM(last_name) = ?
        ORDER BY id DESC LIMIT 1`,
      [phone, sei, mei]
    );
    if (rows.length > 0) return rows[0];
  }
  return null;
};

/**
 * allGrit_db の行にアンケートの回答を入れる（v2.2.318）。
 * ⚠️ その行で最も新しいアンケートだけを残す（受信日時が前のメールでは上書きしない。同じメールなら同じ値で上書き）。
 * ⚠️ 回答の無い列は空にする（前のアンケートの回答が残らないように）。
 */
const saveSurveyColumns = async (idAllGrit: string, receivedAt: string, columns: Record<string, string>): Promise<void> => {
  await execute(
    `UPDATE allGrit_db SET ${SURVEY_COLUMNS.map((c) => `\`${c}\` = ?`).join(', ')}
      WHERE id_allGrit = ? AND (${SURVEY_DATE_COLUMN} IS NULL OR ${SURVEY_DATE_COLUMN} <= ?)`,
    [...SURVEY_COLUMNS.map((c) => (c === SURVEY_DATE_COLUMN ? receivedAt : columns[c] ?? null)), idAllGrit, receivedAt]
  );
};

/** アンケートのメール1通を反響の remarks に足す */
export const appendAllgritSurvey = async (raw: Record<string, unknown>): Promise<AllgritSurveyResult> => {
  const body = raw ?? {};
  if (!keyMatches(clean(body.key, 200))) {
    if (env.memberEntryKey === '') logger.warn('MEMBER_ENTRY_KEY が未設定のため、ALLGRIT の事前アンケートの取り込みを断りました。');
    return { httpStatus: 401, body: { status: 'error', message: '合い言葉が違います。' } };
  }

  const customerNo = clean(body.customer_no, 20);
  const receivedAt = clean(body.received_at, 19);
  const sei = clean(body.sei, 50);
  const mei = clean(body.mei, 50);
  const phone = digits(clean(body.phone, 30));
  const { lines, columns } = readSurvey(readAnswers(body.answers));
  if ((customerNo !== '' && !/^\d{1,12}$/.test(customerNo)) || !RECEIVED_PATTERN.test(receivedAt) || lines.length === 0) {
    logger.warn(`allgrit_order_survey: 必要な項目がありません customer_no="${customerNo}" received_at="${receivedAt}" lines=${lines.length}`);
    return { httpStatus: 400, body: { status: 'error', message: '必要な項目がありません。' } };
  }

  try {
    const inquiry = await findInquiry(customerNo, sei, mei, phone);
    if (inquiry === null) {
      return { httpStatus: 200, body: { status: 'not_found', message: '反響がまだありません（次の実行で読み直します）。' } };
    }
    // ⚠️ 生データの列は remarks より先に入れる（remarks が足し済み＝exists でも、列だけ入っていない行を埋められる）
    await saveSurveyColumns(inquiry.inquiry_id.slice('allgrit'.length), receivedAt, columns);
    const header = `${SURVEY_HEADER}：${receivedAt}`;
    // ⚠️ 見出しの行がまだ無いときだけ足す（同じメールを何度読んでも二重にならない）
    const result = await execute(
      `UPDATE inquiry_customer
          SET remarks = CONCAT_WS('\\n', NULLIF(remarks, ''), ?)
        WHERE id = ? AND INSTR(COALESCE(remarks, ''), ?) = 0`,
      [[header, ...lines].join('\n'), inquiry.id, header]
    );
    if (result.affectedRows === 0) {
      return { httpStatus: 200, body: { status: 'exists', message: '取り込み済みです。' } };
    }
    return { httpStatus: 200, body: { status: 'success', message: '反響内容に足しました。' } };
  } catch (error) {
    logger.error(`allgrit_order_survey: 反響内容に足せません: ${error instanceof Error ? error.message : String(error)}`);
    return { httpStatus: 500, body: { status: 'error', message: '反響内容に足せませんでした。' } };
  }
};
