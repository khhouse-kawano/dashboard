/**
 * v2.2.374 学校区の GET 2本（gateway/registry.ts で登録。ログインしていれば誰でも）。
 *
 * ─────────────────────────────────────────────
 *   school_district_lookup  所在地（address）か経緯度（lat・lng）から小学校区・中学校区を引く
 *   school_district_shape   1つの学校区の範囲（地図に描く用。kind・key）
 *   school_district_search  v2.2.376 学校名の一部（q）から学校区を探す（土地情報の「学校区を探す」。市区町村を選ばずに九州全体から）
 *
 * ⚠️ 所在地は国土地理院の住所検索で経緯度にする（estateDb/geocode.ts の lookupAddress。控え estate_geocode を先に見る）。
 *   ⚠️ 控えに書くのは、町名の後ろに数字の無い所在地（町まで）だけ。数字のある所在地は geocode.ts の丁目・番地の控え（町より細かく当たらなければ緯度が空）
 *   と同じ鍵になるので、町までしか当たらなかった答えを書くと「細かい位置」と取り違えられる。数字のある所在地は、控えに緯度があるときだけ使い、無ければその場で問い合わせる。
 *   ⚠️ 答えが「都道府県＋市区町村」で始まらないものは使わない（別の町の学校区を返さないため）。都道府県から書いた所在地だけ受ける。
 * ⚠️ 精度（precision）：town＝町の中心／detail＝丁目・番地／point＝経緯度を渡された。境目の近く（nearBoundary）の距離は精度で変える。
 * ⚠️ 学校区のデータは国土数値情報（国土交通省）を加工したもの。おおよその範囲で、正式な通学区域は各市区町村の教育委員会に確かめる（画面に出す）。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { execute, query } from '../../db/pool';
import { lookupAddress } from '../estateDb/geocode';
import { splitAddress } from '../estateDb/normalize';
import { radiusOf } from './assign';
import { findDistrict, loadDistricts, lookupPoint, SCHOOL_KINDS, type SchoolKind } from './store';

const str = (v: unknown, max = 200): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const jst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
const bad = (message: string) => ({ httpStatus: 400, body: { status: 'error', message } });

interface CacheRow extends RowDataPacket { lat: string | null; lng: string | null; matched_title: string }

type Located = { lat: number; lng: number; matched: string; precision: 'town' | 'detail' } | null;

/** 所在地 → 経緯度（控えを先に見て、無ければ国土地理院に問い合わせる）。⚠️ 通信の失敗は例外 */
const locate = async (address: string, prefCity: string, town: string): Promise<Located> => {
  const hasDetail = /[0-9０-９]/.test(address.slice(prefCity.length + town.length));
  const [cached] = await query<CacheRow>('SELECT lat, lng, matched_title FROM estate_geocode WHERE address = ?', [address]);
  let answer: { lat: number; lng: number; title: string } | null;
  if (cached && cached.lat !== null && cached.lng !== null) {
    answer = { lat: Number(cached.lat), lng: Number(cached.lng), title: cached.matched_title };
  } else if (cached && !hasDetail) {
    answer = null;
  } else {
    answer = await lookupAddress(address, prefCity);
    if (!hasDetail) await execute(
      `INSERT INTO estate_geocode (address, lat, lng, matched_title, created_at) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE lat = VALUES(lat), lng = VALUES(lng), matched_title = VALUES(matched_title), created_at = VALUES(created_at)`,
      [address, answer?.lat ?? null, answer?.lng ?? null, answer?.title ?? '', jst()],
    );
  }
  if (!answer) return null;
  const tail = answer.title.slice(prefCity.length);
  return { lat: answer.lat, lng: answer.lng, matched: answer.title, precision: town !== '' && tail.startsWith(town) && tail.length > town.length ? 'detail' : 'town' };
};

/**
 * 所在地か経緯度から学校区を引く。
 * @example GET ?request=school_district_lookup&address=鹿児島県鹿児島市鴨池1丁目50番26
 * @example GET ?request=school_district_lookup&lat=31.5648&lng=130.5486
 */
export const runSchoolDistrictLookup = async (body: unknown) => {
  const p = (body ?? {}) as Record<string, unknown>;
  const address = str(p.address).replace(/\s+/g, '');
  const latText = str(p.lat, 20);
  const lngText = str(p.lng, 20);

  let point: { lat: number; lng: number; matched: string; precision: 'town' | 'detail' | 'point' };
  if (latText !== '' || lngText !== '') {
    const lat = Number(latText);
    const lng = Number(lngText);
    if (latText === '' || lngText === '' || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return bad('lat・lng が正しくありません');
    }
    point = { lat, lng, matched: '', precision: 'point' };
  } else {
    if (address === '') return bad('address（所在地）か lat・lng を指定してください');
    const { pref, city, town } = splitAddress(address, '');
    if (!/(都|道|府|県)$/.test(pref) || city === '') return bad('所在地は都道府県・市区町村から書いてください（例 鹿児島県鹿児島市鴨池1丁目）');
    let located: Located;
    try {
      located = await locate(address, pref + city, town);
    } catch {
      return { httpStatus: 502, body: { status: 'error', message: '住所の検索（国土地理院）に届きませんでした。少し待ってからもう一度試してください' } };
    }
    if (!located) return { httpStatus: 200, body: { status: 'ok', found: false, message: '所在地の位置が見つかりませんでした' } };
    point = located;
  }

  const index = await loadDistricts();
  const radius = point.precision === 'point' ? radiusOf('site') : radiusOf(point.precision === 'detail' ? 'detail' : 'address');
  const answer = lookupPoint(index, point.lat, point.lng, radius);
  return {
    httpStatus: 200,
    body: {
      status: 'ok',
      found: true,
      lat: point.lat,
      lng: point.lng,
      /** 国土地理院が当てた住所（経緯度を渡したときは空） */
      matched: point.matched,
      precision: point.precision,
      ...answer,
    },
  };
};

/** 1つの学校区の範囲。polygons は [多角形][輪][経度, 緯度, …] */
export const runSchoolDistrictShape = async (body: unknown) => {
  const p = (body ?? {}) as Record<string, unknown>;
  const kind = str(p.kind) as SchoolKind;
  const key = str(p.key, 60);
  if (!SCHOOL_KINDS.includes(kind) || key === '') return bad('kind（elementary・junior）と key を指定してください');
  const d = findDistrict(await loadDistricts(), kind, key);
  if (!d) return { httpStatus: 404, body: { status: 'error', message: '学校区が見つかりません' } };
  return {
    httpStatus: 200,
    body: {
      status: 'ok',
      district: {
        kind, key: d.key, name: d.name, cityName: d.cityName, caution: d.caution,
        bounds: { latMin: d.latMin, latMax: d.latMax, lngMin: d.lngMin, lngMax: d.lngMax },
        polygons: d.polygons.map((rings) => rings.map((ring) => Array.from(ring))),
      },
    },
  };
};

interface SearchRow extends RowDataPacket { kind: string; district_key: string; school_name: string; city_name: string; n: number | string }

/** v2.2.376 学校区を探すときに返す数 */
const SEARCH_LIMIT = 20;

/**
 * v2.2.376 学校名の一部から学校区を探す。販売中の物件が多い順・名前順に最大 SEARCH_LIMIT 件。
 * ⚠️ count は、その学校区の販売中の物件の数（同じ土地をまとめない掲載の数）。
 * @example GET ?request=school_district_search&q=西谷山
 */
export const runSchoolDistrictSearch = async (body: unknown) => {
  const p = (body ?? {}) as Record<string, unknown>;
  const q = str(p.q, 30).normalize('NFKC').replace(/\s+/g, '');
  if (q === '') return { httpStatus: 200, body: { status: 'ok', schools: [] } };
  const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const rows = await query<SearchRow>(
    `SELECT s.kind, s.district_key, s.school_name, s.city_name,
            (SELECT COUNT(*) FROM estate_listing l
              WHERE l.status = 'active' AND (CASE WHEN s.kind = 'elementary' THEN l.elementary_school_key ELSE l.junior_high_school_key END) = s.district_key) AS n
       FROM school_district s
      WHERE s.school_name LIKE ?
      ORDER BY n DESC, s.school_name, s.city_name
      LIMIT ${SEARCH_LIMIT}`,
    [like],
  );
  return {
    httpStatus: 200,
    body: {
      status: 'ok',
      schools: rows.map((r) => ({ kind: r.kind, key: r.district_key, name: r.school_name, cityName: r.city_name, count: Number(r.n) })),
    },
  };
};
