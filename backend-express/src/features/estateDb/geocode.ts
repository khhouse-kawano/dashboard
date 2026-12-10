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
 * ⚠️ v2.2.374 町の中心を付け終わったら（問い合わせる町が無い回だけ）、所在地に丁目・番地の数字がある物件を「丁目・番地まで」で問い合わせ直す
 *   （学校区の判定のため。refineDetailBatch）。答えが町より細かいとき（町名の後ろまで当たったとき）だけ使い、geo_source = 'detail' にする。
 *   ⚠️ 町より細かく当たらなかった住所も控えに入れる（lat・lng は空。もう問い合わせない）。
 * ⚠️ v2.2.374 経緯度を付けたら学校区を付け直す（school_checked_at を空に。schoolDistrict/assign.ts が拾う）。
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
/** v2.2.374 1回に丁目・番地で問い合わせ直す住所の数（1秒に1件で約4分。5分ごとの回に収まる） */
const DETAIL_BATCH = 200;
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
        SET l.lat = g.lat, l.lng = g.lng, l.geo_source = 'address', l.school_checked_at = NULL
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

/**
 * v2.2.374 丁目・番地まで付けた問い合わせの住所。使えないときは ''。
 * ⚠️ 所在地（表示のまま）から都道府県・市区町村を外し、町名で始まり、町名の後ろに数字がある（丁目・番地）ときだけ。
 * ⚠️ かっこ書き・「、他」などの後ろは捨てる（例 `草牟田２丁目3873番56(…区画整理…)` → `鹿児島県鹿児島市草牟田２丁目3873番56`）。
 */
export const detailQuery = (raw: string, pref: string, city: string, town: string): string => {
  if (!pref || !city || !town) return '';
  let s = raw.replace(/\s+/g, '');
  if (s.startsWith(pref)) s = s.slice(pref.length);
  if (!s.startsWith(city)) return '';
  const rest = s.slice(city.length).split(/[（(、,，・]|他|外|ほか|付近|周辺/)[0];
  if (!rest.startsWith(town) || !/[0-9０-９]/.test(rest.slice(town.length))) return '';
  const q = pref + city + rest;
  return q.length <= 200 ? q : '';
};

/** v2.2.374 答えが町より細かいか（「都道府県＋市区町村＋町名」の後ろまで当たったか） */
const finerThanTown = (title: string, prefCity: string, town: string): boolean => {
  const tail = title.slice(prefCity.length);
  return tail.startsWith(town) && tail.length > town.length;
};

interface DetailRow extends RowDataPacket {
  id: number;
  address_raw: string;
  pref: string;
  city: string;
  town: string;
}
interface CacheRow extends RowDataPacket {
  address: string;
  lat: string | null;
  lng: string | null;
}

/** v2.2.374 控えにある丁目・番地の経緯度を物件に写す。写した件数 */
const applyDetail = async (targets: Array<{ id: number; key: string }>): Promise<number> => {
  const keys = [...new Set(targets.map((t) => t.key))];
  const found = new Map<string, { lat: string; lng: string }>();
  for (let i = 0; i < keys.length; i += 500) {
    const chunk = keys.slice(i, i + 500);
    const rows = await query<CacheRow>(
      `SELECT address, lat, lng FROM estate_geocode WHERE address IN (${chunk.map(() => '?').join(', ')}) AND lat IS NOT NULL`,
      chunk,
    );
    for (const r of rows) if (r.lat !== null && r.lng !== null) found.set(r.address, { lat: r.lat, lng: r.lng });
  }
  let applied = 0;
  for (const t of targets) {
    const hit = found.get(t.key);
    if (!hit) continue;
    // ⚠️ geo_source が address のままのときだけ（その間に住所が変わって none に戻った物件には付けない）
    const r = await execute(
      `UPDATE estate_listing SET lat = ?, lng = ?, geo_source = 'detail', school_checked_at = NULL WHERE id = ? AND geo_source = 'address'`,
      [hit.lat, hit.lng, t.id],
    );
    applied += r.affectedRows;
  }
  return applied;
};

/** v2.2.374 1回分：町の中心の物件のうち丁目・番地の分かるものを、DETAIL_BATCH 件の住所まで問い合わせ直す */
export const refineDetailBatch = async (): Promise<{ looked: number; found: number; applied: number }> => {
  const rows = await query<DetailRow>(
    `SELECT id, address_raw, pref, city, town FROM estate_listing
      WHERE geo_source = 'address' AND address_raw REGEXP '[0-9０-９]'`,
  );
  const targets = rows
    .map((r) => ({ id: r.id, key: detailQuery(r.address_raw, r.pref, r.city, r.town), prefCity: r.pref + r.city, town: r.town }))
    .filter((t) => t.key !== '');
  if (targets.length === 0) return { looked: 0, found: 0, applied: 0 };

  // 控えに無い住所だけ問い合わせる
  const keys = [...new Set(targets.map((t) => t.key))];
  const known = new Set<string>();
  for (let i = 0; i < keys.length; i += 500) {
    const chunk = keys.slice(i, i + 500);
    const cached = await query<CacheRow>(`SELECT address FROM estate_geocode WHERE address IN (${chunk.map(() => '?').join(', ')})`, chunk);
    cached.forEach((c) => known.add(c.address));
  }
  const seen = new Set<string>();
  const pending = targets.filter((t) => {
    if (known.has(t.key) || seen.has(t.key)) return false;
    seen.add(t.key);
    return true;
  }).slice(0, DETAIL_BATCH);
  let looked = 0;
  let found = 0;
  for (const [i, t] of pending.entries()) {
    if (i > 0) await sleep(GAP_MS);
    let answer: GeoAnswer;
    try {
      answer = await lookupAddress(t.key, t.prefCity);
    } catch (error) {
      logger.warn(`estateGeocode: 丁目・番地の検索に失敗しました（次の回にまた試します）: ${(error as Error).message}`);
      break;
    }
    looked += 1;
    const fine = answer !== null && finerThanTown(answer.title, t.prefCity, t.town);
    if (fine) found += 1;
    await execute(
      `INSERT INTO estate_geocode (address, lat, lng, matched_title, created_at) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE lat = VALUES(lat), lng = VALUES(lng), matched_title = VALUES(matched_title), created_at = VALUES(created_at)`,
      [t.key, fine ? answer!.lat : null, fine ? answer!.lng : null, answer?.title ?? '', jst()],
    );
  }
  const applied = await applyDetail(targets);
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
      .then(async (r) => {
        if (r.looked > 0 || r.applied > 0) logger.info(`estateGeocode: 住所 ${r.looked} 件を検索（見つかった ${r.found} 件）・物件 ${r.applied} 件に経緯度を付けました`);
        // v2.2.374 町の中心で問い合わせる住所が無かった回だけ、丁目・番地で問い合わせ直す（町の中心を先に付けきる）
        if (r.looked > 0) return;
        const d = await refineDetailBatch();
        if (d.looked > 0 || d.applied > 0) logger.info(`estateGeocode: 丁目・番地 ${d.looked} 件を検索（町より細かく当たった ${d.found} 件）・物件 ${d.applied} 件の位置を細かくしました`);
      })
      .catch((error: unknown) => logger.error('estateGeocode: 経緯度の付与に失敗しました', error))
      .finally(() => { running = false; });
  };
  setTimeout(tick, 30_000).unref();
  setInterval(tick, INTERVAL_MS).unref();
  logger.info('estateGeocode: 土地情報DB の住所からの経緯度の付与を始めます（5分ごと・1秒に1件まで）');
};
