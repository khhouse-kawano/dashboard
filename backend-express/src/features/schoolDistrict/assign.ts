/**
 * v2.2.374 土地情報の物件に学校区（小学校区・中学校区）を付ける定時の処理。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 経緯度のある物件のうち、まだ付けていないもの（school_checked_at が空）を順に付ける。5分ごと・1回に MAX_PER_TICK 件まで。
 *   経緯度が変わったとき（geocode.ts）・住所が変わったとき（import.ts）・区域を入れ直したとき（cli/importSchoolDistrict.ts）に空に戻る。
 * ⚠️ 境目の近くとみなす距離は、点の精度で変える（RADIUS_BY_SOURCE）。町の中心（address）は広く、丁目・番地（detail）は狭く。
 * ⚠️ 区域がまだ1つも入っていないときは何もしない（全部「学校区なし」で付け終わったことにしないため）。
 * ⚠️ 区域の取り込み（CLI）と同じ時に動くと、途中までの区域で付けてしまう。BATCH 件ごとに区域の版を確かめ、変わっていたらその BATCH 件は付けなかったことにする（次の回に付け直す）。
 * ⚠️ 町の中心（address）で判定した物件は、広い町だと外れる（例 鹿児島市吉野町）。同じ町で丁目・番地（detail）まで分かった物件の学校区が
 *   2つ以上に分かれている町は、町の中心で判定した物件も school_near_boundary = 1（要確認）にする（flagSplitTowns。毎回）。
 * ⚠️ 1行ずつ主キーで書く（① は SQL_SAFE_UPDATES）。⚠️ 例外を外に出さない作り。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { execute, query } from '../../db/pool';
import { logger } from '../../utils/logger';
import { loadDistricts, lookupPoint, readVersion } from './store';

/** 境目の近くとみなす距離（メートル）。点の出どころ（estate_listing.geo_source）ごと */
export const RADIUS_BY_SOURCE: Record<string, number> = { site: 50, detail: 150, address: 300 };
const DEFAULT_RADIUS = 300;
export const radiusOf = (geoSource: string): number => RADIUS_BY_SOURCE[geoSource] ?? DEFAULT_RADIUS;

const BATCH = 1000;
const MAX_PER_TICK = 20_000;
const INTERVAL_MS = 5 * 60_000;

const jst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');

interface PendingRow extends RowDataPacket {
  id: number;
  lat: string;
  lng: string;
  geo_source: string;
}

/** 1回分。付けた件数を返す */
export const assignBatch = async (): Promise<number> => {
  let done = 0;
  while (done < MAX_PER_TICK) {
    const index = await loadDistricts();
    if (index.count === 0) return done;
    const rows = await query<PendingRow>(
      `SELECT id, lat, lng, geo_source FROM estate_listing
        WHERE school_checked_at IS NULL AND lat IS NOT NULL AND lng IS NOT NULL ORDER BY id LIMIT ${BATCH}`,
    );
    const now = jst();
    for (const r of rows) {
      const a = lookupPoint(index, Number(r.lat), Number(r.lng), radiusOf(r.geo_source));
      await execute(
        `UPDATE estate_listing SET elementary_school = ?, elementary_school_key = ?, junior_high_school = ?, junior_high_school_key = ?,
           school_near_boundary = ?, school_checked_at = ? WHERE id = ?`,
        [a.elementary?.name ?? '', a.elementary?.key ?? '', a.junior?.name ?? '', a.junior?.key ?? '', a.nearBoundary ? 1 : 0, now, r.id],
      );
    }
    if ((await readVersion()) !== index.version) {
      // 付けている間に区域が変わった（取り込みの途中）。この BATCH 件は次の回に付け直す
      for (const r of rows) await execute('UPDATE estate_listing SET school_checked_at = NULL WHERE id = ?', [r.id]);
      return done;
    }
    done += rows.length;
    if (rows.length < BATCH) break;
  }
  return done;
};

/**
 * 町の中で学校区が分かれている町（丁目・番地まで分かった物件から）の、町の中心で判定した物件を要確認にする。要確認にした件数を返す。
 * ⚠️ 主キーの条件（l.id > 0）を入れる（① は SQL_SAFE_UPDATES）。
 */
export const flagSplitTowns = async (): Promise<number> => {
  const r = await execute(
    `UPDATE estate_listing l
       JOIN (SELECT pref, city, town FROM estate_listing
              WHERE geo_source = 'detail' AND school_checked_at IS NOT NULL AND town <> ''
              GROUP BY pref, city, town
             HAVING COUNT(DISTINCT elementary_school_key) > 1 OR COUNT(DISTINCT junior_high_school_key) > 1) s
         ON s.pref = l.pref AND s.city = l.city AND s.town = l.town
        SET l.school_near_boundary = 1
      WHERE l.id > 0 AND l.geo_source = 'address' AND l.school_checked_at IS NOT NULL AND l.school_near_boundary = 0`,
  );
  return r.affectedRows;
};

let running = false;

export const startSchoolDistrictScheduler = (): void => {
  const tick = (): void => {
    if (running) return;
    running = true;
    assignBatch()
      .then(async (n) => {
        const flagged = await flagSplitTowns();
        if (n > 0 || flagged > 0) logger.info(`schoolDistrict: 物件 ${n} 件に学校区を付けました（町の中で学校区が分かれている町の ${flagged} 件を要確認に）`);
      })
      .catch((error: unknown) => logger.error('schoolDistrict: 学校区の付与に失敗しました', error))
      .finally(() => { running = false; });
  };
  setTimeout(tick, 60_000).unref();
  setInterval(tick, INTERVAL_MS).unref();
  logger.info('schoolDistrict: 土地情報の物件への学校区の付与を始めます（5分ごと）');
};
