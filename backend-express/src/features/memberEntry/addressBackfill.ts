import type { RowDataPacket } from 'mysql2/promise';
import { execute, query } from '../../db/pool';
import { logger } from '../../utils/logger';
import { clean } from '../campaignForm/text';
import { keyMatches } from './entry';

/**
 * 会員登録のお客様の住所に建物名を足す（v2.2.355。request member_address_backfill。POST）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 送ってくるのは GAS の MEMBERaddressBackfill（backend/scripts/gas/MemberAddressBackfill.gs）。
 *   過去の会員登録の通知メールを読み直し、「ビル名・建物名・番号」まで含めた住所を、メールアドレスと組にして送ってくる。
 *   ⚠️ v2.2.355 より前の MEMBERtoDashboard は KH・なごみ・JH の建物名を読んでいなかった（2L だけ読んでいた）。
 * ⚠️ 合い言葉は member_entry と同じ MEMBER_ENTRY_KEY（本文の key）。
 * ⚠️ 本文の items は JSON の文字列（[{ mail, address }]）。① を通ると {} が [] になるため文字列で受ける。
 * ⚠️ dry_run が '1' のときは書き換えず、書き換える件数と例だけを返す（先に試すため）。
 *
 * 書き換えるもの：
 *   ・顧客台帳（master_data）… メールが一致し、hp_campaign に「会員登録」を含むお客様の full_address（住所①）。
 *     ⚠️ 今の住所（空白を除く）が、新しい住所の先頭と同じとき（建物名などを足すだけのとき）か、今の住所が空のときだけ。
 *       違うとき（営業が手で直した・引っ越した）は書き換えず skipped に数える。⚠️ 書き換えたら master_data_log に前後を残す。
 *   ・反響（inquiry_customer）… メールが一致し、hp_campaign に「会員登録」を含み、住所を building にまとめて入れている行（pref・city・street が空）。
 *     ⚠️ 台帳と同じく、今の住所が新しい住所の先頭と同じときだけ。
 * ⚠️ 1回に 200 件まで（GAS は分けて送る）。
 * ⚠️ ① は SQL_SAFE_UPDATES が有効。主キー（no・id）で1行ずつ書き換える。
 * ─────────────────────────────────────────────
 */

export interface AddressBackfillResult {
  httpStatus: number;
  body: Record<string, unknown>;
}

const MAX_ITEMS = 200;
const MEMBER_CAMPAIGN = '%会員登録%';

/** 比べるときは空白（半角・全角）を除く */
const squash = (s: string): string => s.replace(/[\s　]+/g, '');

/** 今の住所を新しい住所に替えてよいか（空、または新しい住所が今の住所の続き） */
const canReplace = (current: string, next: string): boolean => {
  const a = squash(current);
  const b = squash(next);
  return b !== '' && a !== b && (a === '' || b.startsWith(a));
};

const nowForLog = (): string => {
  const parts = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const get = (t: string): string => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}/${get('month')}/${get('day')} ${get('hour')}:${get('minute')}`;
};

interface MasterRow extends RowDataPacket { no: number; id: string | null; name: string | null; full_address: string | null }
interface InquiryRow extends RowDataPacket { id: number; building: string | null }

const parseItems = (raw: unknown): { mail: string; address: string }[] | null => {
  let list: unknown = raw;
  if (typeof raw === 'string') {
    try { list = JSON.parse(raw); } catch { return null; }
  }
  if (!Array.isArray(list)) return null;
  return list.map((v) => {
    const o = (v ?? {}) as Record<string, unknown>;
    return { mail: clean(o.mail, 190), address: clean(o.address, 300) };
  }).filter((v) => v.mail !== '' && v.address !== '');
};

export const runMemberAddressBackfill = async (raw: Record<string, unknown>): Promise<AddressBackfillResult> => {
  const body = raw ?? {};
  if (!keyMatches(clean(body.key, 200))) {
    return { httpStatus: 401, body: { status: 'error', message: '合い言葉が違います。' } };
  }
  const items = parseItems(body.items);
  if (items === null) return { httpStatus: 400, body: { status: 'error', message: 'items が読めません。' } };
  if (items.length > MAX_ITEMS) return { httpStatus: 400, body: { status: 'error', message: `1回に ${MAX_ITEMS} 件までです。` } };
  const dryRun = String(body.dry_run ?? '') === '1';

  const count = { received: items.length, master: 0, masterSkipped: 0, inquiry: 0, inquirySkipped: 0, notFound: 0 };
  /** 例（⚠️ 名前は出さない。台帳の id と前後の住所だけ。最初の5件） */
  const samples: { id: string; before: string; after: string }[] = [];
  const skippedSamples: { id: string; current: string; next: string }[] = [];

  try {
    for (const { mail, address } of items) {
      const masters = await query<MasterRow>(
        `SELECT no, id, customer_contacts_name AS name, COALESCE(full_address, '') AS full_address FROM master_data
          WHERE customer_contacts_email = ? AND hp_campaign LIKE ?`, [mail, MEMBER_CAMPAIGN]
      );
      const inquiries = await query<InquiryRow>(
        `SELECT id, COALESCE(building, '') AS building FROM inquiry_customer
          WHERE mail = ? AND hp_campaign LIKE ? AND COALESCE(pref, '') = '' AND COALESCE(city, '') = '' AND COALESCE(street, '') = ''`,
        [mail, MEMBER_CAMPAIGN]
      );
      if (masters.length === 0 && inquiries.length === 0) count.notFound += 1;

      for (const m of masters) {
        const before = m.full_address ?? '';
        if (squash(before) === squash(address)) continue;
        if (!canReplace(before, address)) {
          count.masterSkipped += 1;
          if (skippedSamples.length < 5) skippedSamples.push({ id: String(m.id ?? ''), current: before, next: address });
          continue;
        }
        count.master += 1;
        if (samples.length < 5) samples.push({ id: String(m.id ?? ''), before, after: address });
        if (dryRun) continue;
        await execute('UPDATE master_data SET full_address = ? WHERE no = ?', [address, m.no]);
        await execute(
          'INSERT INTO master_data_log (id, customer, staff, updated_at, log) VALUES (?, ?, ?, ?, ?)',
          [m.id ?? '', m.name ?? '', '会員登録の住所の補完', nowForLog(), JSON.stringify({ source: 'member_address_backfill', full_address: { before, after: address } })]
        );
      }
      for (const r of inquiries) {
        const before = r.building ?? '';
        if (squash(before) === squash(address)) continue;
        if (!canReplace(before, address)) { count.inquirySkipped += 1; continue; }
        count.inquiry += 1;
        if (!dryRun) await execute('UPDATE inquiry_customer SET building = ? WHERE id = ?', [address, r.id]);
      }
    }
  } catch (error) {
    logger.error(`member_address_backfill: 書き換えに失敗: ${(error as Error).message}`);
    return { httpStatus: 500, body: { status: 'error', message: '書き換えに失敗しました。', count } };
  }

  logger.info(`member_address_backfill ${dryRun ? '（試し）' : ''}受信 ${count.received} 台帳 ${count.master}（見送り ${count.masterSkipped}） 反響 ${count.inquiry}（見送り ${count.inquirySkipped}）`);
  return { httpStatus: 200, body: { status: 'ok', dryRun, count, samples, skippedSamples } };
};
