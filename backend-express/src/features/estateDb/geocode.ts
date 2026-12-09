/**
 * v2.2.365 土地情報DB：住所（都道府県＋市区町村＋町名）から経緯度を付ける定時の処理。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 問い合わせ先は国土地理院の住所検索 API（無料・キー不要）。⚠️ ポータルのサイトには一切アクセスしない。
 * ⚠️ 1秒に1件まで（GAP_MS）。1回に BATCH 件の住所。⚠️ 同じ住所は2度問い合わせない（estate_geocode に控える。見つからなかった住所も）。
 * ⚠️ 一覧の住所はたいてい町名止まりなので、点は町の中心になる（geo_source = 'address'。画面ではピンの見た目を変える）。
 * ⚠️ 町名が空の物件（市区町村までしか分からない）は付けない（市の中心に点を立てると誤解されるため）。
 * ⚠️ 答えの住所（title）が「都道府県＋市区町村」で始まらないものは使わない（別の町に点を立てないため）。
 * ⚠️ 通信の失敗は控えに入れない（次の回にまた問い合わせる）。⚠️ 例外を外に出さない作り。
 * ⚠️ ESTATE_GEOCODE=off で止められる（ローカルの試験用。本番では設定しない）。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { execute, query } from '../../db/pool';
import { logger } from '../../utils/logger';

const GSI_URL = 'https://msearch.gsi.go.jp/address-search/AddressSearch?q=';
/** 問い合わせの間隔（1秒に1件まで） */
const GAP_MS = 1100;
/** 1回に問い合わせる住所の数 */
const BATCH = 30;
/** 定時の間隔 */
const INTERVAL_MS = 5 * 60_000;
const TIMEOUT_MS = 10_000;

const jst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface PendingRow extends RowDataPacket {
  address: string;
  prefCity: string;
}

type GeoAnswer = { lat: number; lng: number; title: string } | null;

/** 国土地理院に1件問い合わせる。見つからなければ null。⚠️ 通信の失敗は例外 */
export const lookupAddress = async (address: string, prefCity: string): Promise<GeoAnswer> => {
  const res = await fetch(GSI_URL + encodeURIComponent(address), { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const list = (await res.json()) as Array<{ geometry?: { coordinates?: [number, number] }; properties?: { title?: string } }>;
  const hit = (Array.isArray(list) ? list : []).find((f) => (f.properties?.title ?? '').startsWith(prefCity) && f.geometry?.coordinates?.length === 2);
  if (!hit) return null;
  const [lng, lat] = hit.geometry!.coordinates!;
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng, title: hit.properties!.title! } : null;
};

/** 控えにある経緯度を、まだ付いていない物件に写す。写した件数を返す */
const applyCached = async (): Promise<number> => {
  const result = await execute(
    `UPDATE estate_listing l JOIN estate_geocode g ON g.address = CONCAT(l.pref, l.city, l.town)
        SET l.lat = g.lat, l.lng = g.lng, l.geo_source = 'address'
      WHERE l.geo_source = 'none' AND l.town <> '' AND g.lat IS NOT NULL`,
  );
  return result.affectedRows;
};

/** 1回分：控えに無い住所を BATCH 件まで問い合わせて控え、物件に写す */
export const geocodeBatch = async (): Promise<{ looked: number; found: number; applied: number }> => {
  let applied = await applyCached();
  const pending = await query<PendingRow>(
    `SELECT DISTINCT CONCAT(l.pref, l.city, l.town) AS address, CONCAT(l.pref, l.city) AS prefCity
       FROM estate_listing l LEFT JOIN estate_geocode g ON g.address = CONCAT(l.pref, l.city, l.town)
      WHERE l.geo_source = 'none' AND l.pref <> '' AND l.city <> '' AND l.town <> '' AND g.address IS NULL
      LIMIT ${BATCH}`,
  );
  let found = 0;
  let looked = 0;
  for (const [i, row] of pending.entries()) {
    if (i > 0) await sleep(GAP_MS);
    let answer: GeoAnswer;
    try {
      answer = await lookupAddress(row.address, row.prefCity);
    } catch (error) {
      logger.warn(`estateGeocode: 住所の検索に失敗しました（次の回にまた試します）: ${(error as Error).message}`);
      break;
    }
    looked += 1;
    if (answer) found += 1;
    await execute(
      `INSERT INTO estate_geocode (address, lat, lng, matched_title, created_at) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE lat = VALUES(lat), lng = VALUES(lng), matched_title = VALUES(matched_title), created_at = VALUES(created_at)`,
      [row.address, answer?.lat ?? null, answer?.lng ?? null, answer?.title ?? '', jst()],
    );
  }
  if (looked > 0) applied += await applyCached();
  return { looked, found, applied };
};

let running = false;

export const startEstateGeocodeScheduler = (): void => {
  if (process.env.ESTATE_GEOCODE === 'off') {
    logger.info('estateGeocode: ESTATE_GEOCODE=off のため、住所からの経緯度の付与は動かしません');
    return;
  }
  const tick = (): void => {
    if (running) return;
    running = true;
    geocodeBatch()
      .then((r) => { if (r.looked > 0 || r.applied > 0) logger.info(`estateGeocode: 住所 ${r.looked} 件を検索（見つかった ${r.found} 件）・物件 ${r.applied} 件に経緯度を付けました`); })
      .catch((error: unknown) => logger.error('estateGeocode: 経緯度の付与に失敗しました', error))
      .finally(() => { running = false; });
  };
  setTimeout(tick, 30_000).unref();
  setInterval(tick, INTERVAL_MS).unref();
  logger.info('estateGeocode: 土地情報DB の住所からの経緯度の付与を始めます（5分ごと・1秒に1件まで）');
};
