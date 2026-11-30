import type { RowDataPacket } from 'mysql2/promise';
import { execute, query } from '../../db/pool';
import { monthCondition } from '../../utils/period';
import { logger } from '../../utils/logger';

/**
 * 反響内容（inquiry_customer.remarks）を作る（v2.2.316）。
 *
 * 反響一覧（注文）の「詳細」に出す文。形は「見出し：値」を1行ずつ並べたもの（空の値は書かない）。
 *   ALLGRIT（sync の buildOrderRemarks・v2.2.314）と同じ形。画面は list/inquiryDetail.ts の parseRemarks で読む。
 *
 * - remarksText            … ② の入口（ホームページのフォームなど）が値から作る
 * - fillPortalRemarks      … 反響一覧の読み込み（GET）のとき、remarks が空のポータル反響を元データから埋める
 * - portalRemarksBackfillSql … 同じ式で過去分を埋める ① の SQL（src/cli/printInquiryRemarksSql.ts が書き出す）
 *
 * ⚠️ 前から入っている remarks は変えない（空の行だけ埋める）。
 * ⚠️ SUUMO・HOME'S・タウンライフ・持ち家計画は ① の PHP が取り込んでいる（sync → *_db_order.php）。取り込みは変えず、ここで後から埋める。
 */

/** 値として扱わないもの（ALLGRIT の BLANK_VALUES と同じ） */
const BLANK_VALUES = new Set(['', '~']);

/** [見出し, 値] の並びを「見出し：値」の文にする。空の値は書かない */
export const remarksText = (pairs: ReadonlyArray<readonly [label: string, value: string | null | undefined]>): string =>
  pairs
    .map(([label, value]) => [label, (value ?? '').trim()] as const)
    .filter(([, value]) => !BLANK_VALUES.has(value))
    .map(([label, value]) => `${label}：${value}`)
    .join('\n');

/**
 * ポータルの元データ。
 * ⚠️ fields の式は固定の列名だけ（利用者の入力を入れない）。値は SQL の中で「見出し：値」にする。
 * ⚠️ key は元データの行から反響の inquiry_id を作る式。① の portal/*_order.php と同じ（接頭辞＋番号）。
 * ⚠️⚠️ 元データの番号にも inquiry_id にも索引が無い。⚠️ 表どうしを JOIN すると総当たりになり、タウンライフだけで数分かかる
 *   （v2.2.316 の確認で実測）。② は対象の行を先に拾ってから元データを読み、① の SQL は一時表（主キー付き）を挟む。
 * ⚠️ 元データには同じ番号の行が重なっている（取り込み直し）。⚠️ 新しい行（id が大きいほう）を使う。
 */
interface PortalSource {
  site: string;
  /** inquiry_id の頭（大文字小文字を区別） */
  prefix: string;
  table: string;
  key: string;
  /** 元データの行を絞る条件（HOME'S の問合せと来場予約を分ける） */
  where?: string;
  fields: ReadonlyArray<readonly [label: string, expr: string]>;
}

const name2 = (a: string, b: string) => `CONCAT_WS(' ', NULLIF(TRIM(${a}), ''), NULLIF(TRIM(${b}), ''))`;

export const PORTAL_SOURCES: readonly PortalSource[] = [
  {
    site: 'SUUMO', prefix: 'suumo', table: 'suumo_db',
    key: `CONCAT('suumo', TRIM(s.id_suumo))`,
    fields: [
      ['資料請求日', 's.date_suumo'],
      ['依頼番号', 's.id_suumo'],
      ['お名前', name2('s.sei_suumo', 's.mei_suumo')],
      ['フリガナ', name2('s.sei_kana_suumo', 's.mei_kana_suumo')],
      ['年齢', 's.age_suumo'],
      ['郵便番号', 's.zip_suumo'],
      ['住所', `CONCAT(COALESCE(s.address1_suumo, ''), COALESCE(s.address2_suumo, ''), COALESCE(s.address3_suumo, ''))`],
      ['電話番号', 's.phone_suumo'],
      ['メールアドレス', 's.mail_suumo'],
      ['建築予定時期', 's.period_suumo'],
      ['予算（土地予算を除く）', 's.budget_suumo'],
      ['建設予定地', 's.place_suumo'],
    ],
  },
  {
    // 来場予約（inquiry_id は homes_reserve＋番号、元データは reserve_＋番号）。⚠️ 問合せより先に置く（接頭辞が homes で重なる）
    site: "HOME'S", prefix: 'homes_reserve', table: 'homes_db',
    key: `CONCAT('homes_reserve', SUBSTRING(TRIM(s.id_homes), 9))`,
    where: `TRIM(s.id_homes) LIKE 'reserve\\_%'`,
    fields: [
      ['予約日時', 's.date_homes'],
      ['問合せ種別', 's.age_homes'],
      ['来場先', 's.income_homes'],
      ['お名前', 's.name_homes'],
      ['郵便番号', 's.zip_homes'],
      ['住所', 's.address_homes'],
      ['電話番号', 's.phone_homes'],
      ['メールアドレス', 's.mail_homes'],
      ['土地の有無', 's.estate_homes'],
      ['検討状況', 's.status_homes'],
      ['建築予算', 's.budget_detail_homes'],
      ['建築予定地', 's.place_homes'],
    ],
  },
  {
    site: "HOME'S", prefix: 'homes', table: 'homes_db',
    key: `CONCAT('homes', TRIM(s.id_homes))`,
    where: `TRIM(s.id_homes) NOT LIKE 'reserve\\_%'`,
    fields: [
      ['問合せ日時', 's.date_homes'],
      ['問合せ番号', 's.id_homes'],
      ['お名前', 's.name_homes'],
      ['フリガナ', 's.kana_homes'],
      ['年齢', 's.age_homes'],
      ['郵便番号', 's.zip_homes'],
      ['住所', 's.address_homes'],
      ['電話番号', 's.phone_homes'],
      ['メールアドレス', 's.mail_homes'],
      ['建設予定時期', 's.period_homes'],
      ['土地の有無', 's.estate_homes'],
      ['検討状況', 's.status_homes'],
      ['建築予算', 's.budget_detail_homes'],
      ['世帯年収', 's.income_homes'],
      ['建築予定地', 's.place_homes'],
    ],
  },
  {
    site: 'タウンライフ', prefix: 'townlife', table: 'townlife_db',
    key: `CONCAT('townlife', TRIM(s.id_townlife))`,
    fields: [
      ['お問合せ日時', 's.response_date_townlife'],
      ['問い合わせID', 's.id_townlife'],
      ['お名前', 's.name_townlife'],
      ['ふりがな', 's.kana_townlife'],
      ['年齢', 's.age_townlife'],
      ['郵便番号', 's.zip_townlife'],
      ['住所', `CONCAT(COALESCE(s.pref_townlife, ''), COALESCE(s.city_townlife, ''), COALESCE(s.address_townlife, ''))`],
      ['電話番号', 's.phone_townlife'],
      ['メールアドレス', 's.mail_townlife'],
      ['建設予定地', 's.place_townlife'],
      ['建設予定地詳細', 's.place_detail_townlife'],
      ['希望階数', 's.floor_townlife'],
      ['予定人数（大人）', 's.adult_townlife'],
      ['予定人数（子ども）', 's.child_townlife'],
      ['間取り', 's.ldk_townlife'],
      ['建物予算', 's.budget_townlife'],
      ['土地の大きさ', 's.large_townlife'],
      ['土地予算', 's.budget_estate_townlife'],
      ['土地に関するご希望', 's.demand_estate_townlife'],
      ['敷地図・土地図面等の添付', 's.image_townlife'],
      ['家のこだわり', 's.demand_house_townlife'],
      ['その他', 's.note_townlife'],
    ],
  },
  {
    /**
     * ⚠️ ALLGRIT は取込のとき sync が CSV の全項目で反響内容を作って送る（v2.2.314）。ここはそれより前に入った行の分。
     * ⚠️ 見出しは CSV の見出し（tabledef の allGrit_db.md）。sync の文と細部は違ってよい
     */
    site: 'ALLGRIT', prefix: 'allgrit', table: 'allGrit_db',
    key: `CONCAT('allgrit', TRIM(s.id_allGrit))`,
    fields: [
      ['お名前', name2('s.sei_allGrit', 's.mei_allGrit')],
      ['フリガナ', 's.kana_allGrit'],
      ['LINE登録日', 's.date_allGrit'],
      ['LINE表示名', 's.line_name_allGrit'],
      ['リードステータス', 's.status_allGrit'],
      ['お客様ID', 's.customer_no_allGrit'],
      ['電話番号', 's.phone_allGrit'],
      ['メールアドレス', 's.mail_allGrit'],
      ['郵便番号', 's.zip_allGrit'],
      ['住所', 's.address1_allGrit'],
      ['生年月日', 's.birth_allGrit'],
      ['年齢', 's.age_allGrit'],
      ['性別', 's.gender_allGrit'],
      ['電話可能な時間帯', 's.call_time_allGrit'],
      ['予算', 's.budget_allGrit'],
      ['建築予定地', 's.place_allGrit'],
      ['建築希望エリア（第1）', 's.build_area1_allGrit'],
      ['建築希望エリア（第2）', 's.build_area2_allGrit'],
      ['希望エリア', `CONCAT(COALESCE(s.pref_allGrit, ''), CONCAT_WS('・', NULLIF(TRIM(s.city_allGrit), ''), NULLIF(TRIM(s.city_allGrit2), ''), NULLIF(TRIM(s.city_allGrit3), '')))`],
      ['土地探しの状況', 's.land_status_allGrit'],
      ['動機', 's.motivation_allGrit'],
      ['来場希望場所', 's.visit_place_allGrit'],
      ['資料請求状況', 's.document_allGrit'],
      ['その他の条件', 's.other_allGrit'],
      ['お友達登録経路', 's.friend_route_allGrit'],
      ['流入元キャンペーン', 's.campaign_allGrit'],
      ['流入元サイト', 's.source_site_allGrit'],
      ['流入元媒体', 's.source_medium_allGrit'],
      ['タグ', 's.tag_allGrit'],
      ['担当者', 's.staff_allGrit'],
    ],
  },
  {
    site: '持ち家計画', prefix: 'mochiie', table: 'mochiie_db',
    key: `CONCAT('mochiie', TRIM(s.id_mochiie))`,
    fields: [
      ['反響日', 's.date_mochiie'],
      ['お名前', name2('s.sei_mochiie', 's.mei_mochiie')],
      ['フリガナ', name2('s.sei_kana_mochiie', 's.mei_kana_mochiie')],
      ['性別', 's.gender_mochiie'],
      ['生年月日', 's.birth_mochiie'],
      ['年齢', 's.age_mochiie'],
      ['住所', 's.address_mochiie'],
      ['電話番号', 's.phone_mochiie'],
      ['メールアドレス', 's.mail_mochiie'],
      ['職業', 's.job_mochiie'],
      ['土地', 's.estate_mochiie'],
      ['建築予定地', `CONCAT(COALESCE(s.area_pref_mochiie, ''), COALESCE(s.area_city_mochiie, ''))`],
      ['家族構成', 's.family_mochiie'],
      ['構造・工法', 's.structure_mochiie'],
      ['入居予定人数', 's.member_mochiie'],
      ['間取り', 's.plan_mochiie'],
      ['広さ', 's.large_mochiie'],
      ['予算', 's.budget_mochiie'],
      ['ご要望', 's.demand_mochiie'],
      ['検索条件', 's.search_mochiie'],
      ['来場予約', 's.reserve_mochiie'],
      ['備考', 's.note_mochiie'],
    ],
  },
];

/** SQL の文字列リテラル（見出しは固定の文字だけ） */
const literal = (text: string) => `'${text.replace(/'/g, "''")}'`;

/** 元データの列から「見出し：値」を改行でつないだ文を作る式（remarksText と同じ規則） */
const remarksExpr = (fields: PortalSource['fields']): string => {
  const lines = fields.map(([label, expr]) => {
    const v = `TRIM(COALESCE(${expr}, ''))`;
    return `IF(${v} IN ('', '~'), NULL, CONCAT(${literal(`${label}：`)}, ${v}))`;
  });
  return `CONCAT_WS(CHAR(10), ${lines.join(', ')})`;
};

/** 他の接頭辞に含まれる接頭辞（homes ⊃ homes_reserve）の行を外す条件 */
const excludeLonger = (source: PortalSource): string =>
  PORTAL_SOURCES
    .filter(other => other !== source && other.prefix.startsWith(source.prefix) && other.prefix !== source.prefix)
    .map(other => ` AND i.inquiry_id NOT LIKE BINARY ${literal(`${other.prefix}%`)}`)
    .join('');

/**
 * 埋める対象の反響（inquiry_customer i）。remarks が空のポータル反響。
 * ⚠️ ポータル反響の判定は v2.2.281 の印（features/list/portal.ts）と同じ：medium と response_medium が同じで、medium がそのサイト名。
 */
const targetCondition = (source: PortalSource): string =>
  `i.inquiry_id LIKE BINARY ${literal(`${source.prefix}%`)}${excludeLonger(source)}`
  + ` AND i.medium = i.response_medium AND i.medium = ${literal(source.site)}`
  + ` AND (i.remarks IS NULL OR i.remarks = '')`;

/** 元データの行ごとの inquiry_id と反響内容。⚠️ 使う側が source_id の昇順に読み、後の行（新しい行）で上書きする */
const sourceSelectSql = (source: PortalSource): string =>
  `SELECT s.id AS source_id, ${source.key} AS inquiry_id, ${remarksExpr(source.fields)} AS remarks
     FROM ${source.table} s
    WHERE ${source.where ?? '1 = 1'}`;

/**
 * 過去分の埋め戻し（① で流す SQL）。backend/scripts/sql の SQL は src/cli/printInquiryRemarksSql.ts でこれから作る。
 * ⚠️ 一時表（inquiry_id が主キー）を挟んで突き合わせる（上の注記。JOIN の総当たりを避ける）。
 * ⚠️ ① は SQL_SAFE_UPDATES。キー以外の WHERE の UPDATE は 1175 になるので外して戻す。
 */
export const portalRemarksBackfillSql = (source: PortalSource): string => `
-- ${source.site}（inquiry_id が ${source.prefix} で始まる反響）
DROP TEMPORARY TABLE IF EXISTS tmp_inquiry_remarks;
CREATE TEMPORARY TABLE tmp_inquiry_remarks (
  inquiry_id VARCHAR(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL PRIMARY KEY,
  remarks TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL
);
INSERT INTO tmp_inquiry_remarks (inquiry_id, remarks)
  SELECT x.inquiry_id, x.remarks FROM (${sourceSelectSql(source)}) x WHERE x.remarks <> '' ORDER BY x.source_id
  ON DUPLICATE KEY UPDATE remarks = VALUES(remarks);
SET SQL_SAFE_UPDATES = 0;
UPDATE inquiry_customer i JOIN tmp_inquiry_remarks t ON t.inquiry_id = i.inquiry_id
   SET i.remarks = t.remarks
 WHERE ${targetCondition(source)};
SET SQL_SAFE_UPDATES = 1;
DROP TEMPORARY TABLE IF EXISTS tmp_inquiry_remarks;
`;

/** 一度に元データを引く件数（IN の並びの長さ） */
const CHUNK = 500;

interface TargetRow extends RowDataPacket { id: number; inquiry_id: string }
interface SourceRow extends RowDataPacket { inquiry_id: string; remarks: string }

/**
 * 反響一覧（注文）の読み込みの前に、その期間の remarks が空のポータル反響を埋める。
 * ⚠️ 対象を先に拾い、その分だけ元データを読んで主キーで更新する（上の注記）。⚠️ 対象が無ければ元データは読まない。
 * ⚠️ 失敗しても一覧は返す（埋められなかった行は「詳細」に出ないだけ。次に開いたときにまた試す）。
 * ⚠️ 元データに無い反響は空のまま（毎回拾い直すが、件数は少ない）。
 */
export const fillPortalRemarks = async (months: string[] | null): Promise<void> => {
  const period = monthCondition('i.inquiry_date', months);
  for (const source of PORTAL_SOURCES) {
    try {
      const targets = await query<TargetRow>(
        `SELECT i.id, i.inquiry_id FROM inquiry_customer i WHERE ${targetCondition(source)} AND ${period.sql}`,
        period.params
      );
      for (let start = 0; start < targets.length; start += CHUNK) {
        const chunk = targets.slice(start, start + CHUNK);
        const rows = await query<SourceRow>(
          `SELECT x.inquiry_id, x.remarks FROM (${sourceSelectSql(source)}) x
            WHERE x.inquiry_id IN (${chunk.map(() => '?').join(', ')})
            ORDER BY x.source_id`,
          chunk.map(t => t.inquiry_id)
        );
        const remarksById = new Map<string, string>();
        rows.forEach(r => { if (r.remarks) remarksById.set(r.inquiry_id, r.remarks); });
        for (const target of chunk) {
          const remarks = remarksById.get(target.inquiry_id);
          if (remarks === undefined) continue;
          await execute(
            `UPDATE inquiry_customer SET remarks = ? WHERE id = ? AND (remarks IS NULL OR remarks = '')`,
            [remarks, target.id]
          );
        }
      }
    } catch (error) {
      logger.error(`list:order 反響内容（${source.prefix}）を埋められません: ${(error as Error).message}`);
    }
  }
};
