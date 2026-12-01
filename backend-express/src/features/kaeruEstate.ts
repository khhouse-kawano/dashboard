import { timingSafeEqual } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env';
import { execute, query } from '../db/pool';
import { logger } from '../utils/logger';

/**
 * v2.2.321 かえるホームの物件管理（estaterobo）の物件 CSV → kaeru_estate_property。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 送ってくるのは sync（projects/sync の src/services/runKaeruEstate.ts。タスク名 kaeru_estate）。
 *   ⚠️ ② へ直接送る（① を通さない。① の express_proxy.php にも入れない）。ログイン無し・合い言葉（SYNC_LOG_SECRET）。
 * ⚠️ 本文: { request: 'kaeru_estate', roll: 'import', key, run_id, last, rows: [{ CSV の見出し: 値 }] }。⚠️ 1回に MAX_ROWS 件まで。
 * ⚠️ 物件番号（estaterobo の通し番号）で上書きする。CSV に無くなった物件は消さず listed = 0 にする（last の回で、その run_id で来なかった行）。
 *   ⚠️ ただし、その回に来た件数が載っている物件の半分に満たないときは listed を変えない（CSV が途中までしか取れなかったとき、全部を外さないため）。
 * ⚠️ いえらぶの物件DB（property_db）とのつなぎ（property_db_id）：物件名称のゆれを除いて property_db にちょうど1件あり、土地面積も同じときだけ。
 *   ⚠️ 2026-12-01 の CSV（475件）で調べたところ、名称で1件だけ一致は 267件・そのうち土地面積も一致は 263件。物件番号どうしのつながりは無い。
 * ⚠️ 公開・非公開は display_flag（物件表示設定フラグ。1＝公開・2＝非公開）。公開物件を返す API を作るときは display_flag = '1' で絞る。
 * ⚠️ 番地の頭の「'」（Excel で文字として扱わせる印）は外す。ほかの値は文字のまま入れる（価格は「2280.0000」＝万円）。
 * ⚠️ 見出しと列の対応は COLUMNS だけ。⚠️ 列を足したら 2026-12-01_update_log_2.2.321.sql と定義書（tabledef/tables/kaeru_estate_property.md）も。
 * ─────────────────────────────────────────────
 */

/** CSV の見出し → 列（⚠️ 並びは CSV と同じ） */
export const COLUMNS: ReadonlyArray<readonly [header: string, column: string]> = [
  ['物件番号', 'estate_id'], ['物件種別', 'property_kind'], ['物件種目', 'property_item'], ['レインズ物件番号', 'reins_no'],
  ['物件販売状況', 'sales_status'], ['取引状況', 'deal_status'], ['物件価格', 'price'],
  ['物件所在地１', 'address1'], ['物件所在地２', 'address2'], ['物件所在地３', 'address3'],
  ['物件名称', 'property_name'], ['物件部屋番号', 'room_no'], ['物件緯度', 'lat'], ['物件経度', 'lng'],
  ['路線', 'line_name'], ['最寄駅', 'station'], ['徒歩所要時間１', 'walk_min1'], ['徒歩距離１', 'walk_m1'],
  ['バス所要時間', 'bus_min'], ['バス路線', 'bus_line'], ['バス停', 'bus_stop'], ['徒歩所要時間２', 'walk_min2'], ['徒歩距離２', 'walk_m2'],
  ['物件平米単価', 'price_per_m2'], ['物件坪単価', 'price_per_tsubo'], ['利回り', 'yield_rate'], ['土地権利', 'land_right'],
  ['用途地域１', 'zoning1'], ['用途地域２', 'zoning2'], ['現況', 'current_status'], ['条件等', 'conditions'],
  ['特記フラグ', 'special_flag'], ['引渡し', 'delivery'], ['引渡し条件', 'delivery_terms'], ['備考１', 'note1'], ['備考２', 'note2'],
  ['セールスポイント', 'sales_point'], ['取引態様', 'transaction_type'], ['設備フリースペース', 'equipment_text'],
  ['特徴フリースペース', 'feature_text'], ['諸条件フリースペース', 'terms_text'], ['フリーメモ', 'free_memo'],
  ['物件登録日', 'registered_on'], ['物件更新日', 'updated_on'], ['物件成約日', 'contracted_on'], ['物件成約年月', 'contracted_month'],
  ['情報元', 'info_source'], ['物件登録方法区分', 'register_method'], ['物件表示設定フラグ', 'display_flag'],
  ['物件画像存在フラグ', 'image_flag'], ['物件経度緯度設定フラグ', 'latlng_flag'], ['元付業者名', 'origin_agent'],
  ['元付業者TEL', 'origin_agent_tel'], ['施工会社名', 'builder'], ['物件許諾区分', 'permission_kind'],
  ['物件写真許諾区分', 'photo_permission_kind'], ['物件許諾日', 'permitted_on'], ['物件許諾FAXID', 'permission_fax_id'],
  ['物件許諾FAX送信フラグ', 'permission_fax_flag'], ['間取り', 'layout'], ['間取りコード', 'layout_code'], ['間取り内訳', 'layout_detail'],
  ['築年月', 'built_month'], ['専有面積', 'exclusive_area'], ['バルコニー面積', 'balcony_area'], ['向き', 'direction'],
  ['地上階層', 'floors_above'], ['地下階層', 'floors_below'], ['所在階数', 'floor_no'], ['総戸数', 'total_units'],
  ['駐車場有無', 'parking'], ['駐車場料金', 'parking_fee'], ['駐車場台数', 'parking_count'], ['駐車場敷金', 'parking_deposit'],
  ['駐車場備考', 'parking_note'], ['管理費', 'management_fee'], ['修繕積立金', 'repair_reserve'], ['管理形態', 'management_type'],
  ['管理方法', 'management_method'], ['土地面積', 'land_area'], ['私道面積', 'private_road_area'], ['建物面積', 'building_area'],
  ['建物構造', 'structure'], ['国土法', 'land_act'], ['都市計画', 'city_planning'], ['地目', 'land_category'], ['地勢', 'terrain'],
  ['建ぺい率１', 'coverage1'], ['容積率１', 'floor_ratio1'], ['建ぺい率２', 'coverage2'], ['容積率２', 'floor_ratio2'],
  ['角地', 'corner_lot'], ['接道状況１', 'road1'], ['接道状況２', 'road2'], ['接道状況３', 'road3'], ['間口', 'frontage'],
  ['奥行', 'depth_m'], ['最適用途', 'best_use'], ['法令上の制限等', 'legal_restrictions'], ['動画URL1', 'video_url1'],
  ['動画URL2', 'video_url2'], ['管理者用メモ', 'admin_memo'], ['レインズ画像無', 'reins_no_image'], ['レインズ画像取込実施', 'reins_image_imported'],
];

/** 1回に受ける行の上限（sync は 200件ずつ送る） */
const MAX_ROWS = 500;
/** 1つの値の上限（TEXT に入る長さ。長いものは切る） */
const MAX_VALUE = 20000;
const RUN_ID = /^[A-Za-z0-9_-]{8,64}$/;

export interface KaeruEstateResult {
  httpStatus: number;
  body: Record<string, unknown>;
}

const fail = (httpStatus: number, message: string): KaeruEstateResult => ({ httpStatus, body: { status: 'error', message } });

const keyMatches = (input: string): boolean => {
  const expected = env.syncLogSecret;
  if (expected === '') return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
};

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));

/** 値を整える（前後の空白・番地の頭の「'」を外す。長すぎるものは切る） */
export const cleanValue = (column: string, v: unknown): string => {
  const s = str(v).trim();
  const t = column.startsWith('address') ? s.replace(/^'/, '') : s;
  return t.slice(0, MAX_VALUE);
};

/** 物件名称のゆれを除く（空白・括弧・「公開」など）。⚠️ property_db.property_name と比べるため */
export const nameKey = (s: string): string =>
  s.normalize('NFKC').replace(/\(公開\)|\(非公開\)/g, '').replace(/[\s　()（）「」\-‐－ー・]/g, '').toLowerCase();

const areaOf = (v: string): number => {
  const m = v.normalize('NFKC').match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : NaN;
};

interface PdbRow extends RowDataPacket { property_id: string; property_name: string; land_area: string }
interface CountRow extends RowDataPacket { n: number }

/** いえらぶの物件DB とのつなぎ（名称が1件だけ一致し、土地面積も同じとき） */
const buildMatcher = async () => {
  const rows = await query<PdbRow>("SELECT property_id, property_name, COALESCE(land_area, '') AS land_area FROM property_db WHERE property_name <> ''");
  const byName = new Map<string, PdbRow[]>();
  rows.forEach((r) => {
    const k = nameKey(r.property_name);
    if (k === '') return;
    const list = byName.get(k) ?? [];
    list.push(r);
    byName.set(k, list);
  });
  return (name: string, landArea: string): string | null => {
    const hits = byName.get(nameKey(name)) ?? [];
    if (hits.length !== 1) return null;
    const a = areaOf(hits[0].land_area);
    const b = areaOf(landArea);
    return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 0.5 ? hits[0].property_id : null;
  };
};

/** kaeru_estate:import */
export const importKaeruEstate = async (raw: Record<string, unknown>): Promise<KaeruEstateResult> => {
  const body = raw ?? {};
  if (!keyMatches(str(body.key))) {
    if (env.syncLogSecret === '') logger.warn('kaeru_estate: SYNC_LOG_SECRET が未設定のため断りました');
    return fail(401, '合い言葉が違います。');
  }
  const runId = str(body.run_id);
  if (!RUN_ID.test(runId)) return fail(400, 'run_id がありません。');
  const list = Array.isArray(body.rows) ? body.rows : [];
  if (list.length > MAX_ROWS) return fail(400, `1回に送れるのは ${MAX_ROWS} 件までです。`);

  const columns = COLUMNS.map(([, c]) => c);
  const records = list.flatMap((item) => {
    if (item === null || typeof item !== 'object') return [];
    const r = item as Record<string, unknown>;
    const values = COLUMNS.map(([header, column]) => cleanValue(column, r[header]));
    // ⚠️ 物件番号が空・20文字を超える行は入れない（estate_id は varchar(20)。切ると別の物件とぶつかるため）
    return values[0] === '' || values[0].length > 20 ? [] : [values];
  });

  try {
    const match = records.length > 0 ? await buildMatcher() : null;
    let linked = 0;
    if (records.length > 0 && match) {
      const nameAt = columns.indexOf('property_name');
      const areaAt = columns.indexOf('land_area');
      const all = records.map((v) => {
        const pid = match(v[nameAt], v[areaAt]);
        if (pid) linked += 1;
        return [...v, pid, runId];
      });
      const cols = [...columns, 'property_db_id', 'last_run_id'];
      const placeholders = all.map(() => `(${cols.map(() => '?').join(',')}, 1, NOW(), NOW())`).join(',');
      const updates = [...columns.slice(1), 'property_db_id', 'last_run_id'].map((c) => `\`${c}\` = VALUES(\`${c}\`)`).join(', ');
      await execute(
        `INSERT INTO kaeru_estate_property (${cols.map((c) => `\`${c}\``).join(',')}, listed, first_seen_at, imported_at)
         VALUES ${placeholders}
         ON DUPLICATE KEY UPDATE ${updates}, listed = 1, imported_at = NOW()`,
        all.flat()
      );
    }

    // 最後の回：その run_id で来なかった行を listed = 0 に（⚠️ 来た件数が載っている物件の半分に満たなければ変えない）
    let unlisted = 0;
    let unlistSkipped = false;
    if (body.last === true || str(body.last) === '1' || str(body.last) === 'true') {
      const [seen] = await query<CountRow>('SELECT COUNT(*) AS n FROM kaeru_estate_property WHERE last_run_id = ?', [runId]);
      const [listed] = await query<CountRow>('SELECT COUNT(*) AS n FROM kaeru_estate_property WHERE listed = 1');
      if (Number(seen.n) * 2 < Number(listed.n)) {
        unlistSkipped = true;
        logger.warn(`kaeru_estate: 今回の件数（${seen.n}）が載っている物件（${listed.n}）の半分に満たないため、載っていない印を付けませんでした`);
      } else {
        const result = await execute(
          'UPDATE kaeru_estate_property SET listed = 0 WHERE listed = 1 AND (last_run_id IS NULL OR last_run_id <> ?)',
          [runId]
        );
        unlisted = result.affectedRows;
      }
    }
    return { httpStatus: 200, body: { status: 'success', saved: records.length, skipped: list.length - records.length, linked, unlisted, unlistSkipped } };
  } catch (error) {
    logger.error(`kaeru_estate: 保存に失敗しました: ${error instanceof Error ? error.message : String(error)}`);
    return fail(500, '保存できませんでした。');
  }
};
