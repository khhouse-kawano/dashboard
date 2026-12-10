/**
 * v2.2.374 学校区：区域（school_district）をメモリに読み、点（緯度・経度）から小学校区・中学校区を引く。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 区域は全部をメモリに持つ（九州6県で数十MB）。読むたびに「行の数＋最後に取り込んだ日時」を確かめ、変わっていたら読み直す
 *   （CLI の importSchoolDistrict.ts は別のプロセスなので、取り込んだことを知らせる手段がこれしかない）。
 * ⚠️ 判定：点が中にある区域をその学校区にする。ほかの区域が radius メートル以内にあれば「境目の近く」（nearBoundary）。
 *   ⚠️ 海岸・市の外周は境目にしない（同じ種類のほかの区域が近くにあるときだけ）。
 *   ⚠️ 2つの区域の中にある（元のデータの重なり）ときも境目の近くにする（学校区は先に見つかったほう）。
 * ⚠️ どの区域にも入らない点（データの無い市町村・商用利用不可で取り込んでいない市町村）は null。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { distanceToPolygon, inPolygon, metersToDegrees, parseShape, type Rings } from './geometry';

export const SCHOOL_KINDS = ['elementary', 'junior'] as const;
export type SchoolKind = (typeof SCHOOL_KINDS)[number];

export interface District {
  id: number;
  kind: SchoolKind;
  key: string;
  name: string;
  cityName: string;
  caution: string;
  latMin: number;
  latMax: number;
  lngMin: number;
  lngMax: number;
  polygons: Rings[];
}

/** 引いた学校区（画面・API に返す形） */
export interface SchoolHit {
  key: string;
  name: string;
  cityName: string;
  caution: string;
}
export interface SchoolAnswer {
  elementary: SchoolHit | null;
  junior: SchoolHit | null;
  /** 学校区の境目の近く（要確認） */
  nearBoundary: boolean;
}

interface Index {
  version: string;
  count: number;
  byKind: Record<SchoolKind, District[]>;
}

interface VersionRow extends RowDataPacket { n: number; t: string | null }
interface DistrictRow extends RowDataPacket {
  id: number;
  kind: string;
  district_key: string;
  school_name: string;
  city_name: string;
  caution: string;
  lat_min: string;
  lat_max: string;
  lng_min: string;
  lng_max: string;
  shape: string;
}

let cache: Index | null = null;
let loading: Promise<Index> | null = null;

/** 区域の版（行の数＋最後に取り込んだ日時）。⚠️ 取り込みの途中で読んだ区域で付けた学校区を、付け直すために使う（assign.ts） */
export const readVersion = async (): Promise<string> => {
  const [row] = await query<VersionRow>('SELECT COUNT(*) AS n, MAX(imported_at) AS t FROM school_district');
  return `${Number(row?.n ?? 0)}|${row?.t ?? ''}`;
};

const readAll = async (version: string): Promise<Index> => {
  const byKind: Record<SchoolKind, District[]> = { elementary: [], junior: [] };
  let count = 0;
  // ⚠️ 種類ごとに読む（1回で数十MB を受けないように）
  for (const kind of SCHOOL_KINDS) {
    const rows = await query<DistrictRow>(
      `SELECT id, kind, district_key, school_name, city_name, caution, lat_min, lat_max, lng_min, lng_max, shape
         FROM school_district WHERE kind = ?`,
      [kind],
    );
    for (const r of rows) {
      const polygons = parseShape(r.shape);
      if (polygons.length === 0) continue;
      byKind[kind].push({
        id: r.id, kind, key: r.district_key, name: r.school_name, cityName: r.city_name, caution: r.caution,
        latMin: Number(r.lat_min), latMax: Number(r.lat_max), lngMin: Number(r.lng_min), lngMax: Number(r.lng_max), polygons,
      });
      count += 1;
    }
  }
  return { version, count, byKind };
};

/** 区域を読む（変わっていなければメモリのまま） */
export const loadDistricts = async (): Promise<Index> => {
  const version = await readVersion();
  if (cache && cache.version === version) return cache;
  if (!loading) {
    loading = readAll(version)
      .then((index) => { cache = index; return index; })
      .finally(() => { loading = null; });
  }
  return loading;
};

const toHit = (d: District): SchoolHit => ({ key: d.key, name: d.name, cityName: d.cityName, caution: d.caution });

/** 1つの種類で引く。hit：中にある区域／near：境目の近くか */
const lookupKind = (list: District[], lat: number, lng: number, radius: number): { hit: District | null; near: boolean } => {
  const { dLat, dLng } = metersToDegrees(radius, lat);
  const around = list.filter((d) =>
    lat >= d.latMin - dLat && lat <= d.latMax + dLat && lng >= d.lngMin - dLng && lng <= d.lngMax + dLng);
  const inside = around.filter((d) => d.polygons.some((rings) => inPolygon(rings, lat, lng)));
  const hit = inside[0] ?? null;
  if (hit === null) return { hit: null, near: false };
  if (inside.length > 1) return { hit, near: true };
  const near = around.some((d) => d !== hit && Math.min(...d.polygons.map((rings) => distanceToPolygon(rings, lat, lng))) < radius);
  return { hit, near };
};

/**
 * 点から小学校区・中学校区を引く。
 * @param radius 境目の近くとみなす距離（メートル）。点の精度に合わせて呼ぶ側が決める
 */
export const lookupPoint = (index: Index, lat: number, lng: number, radius: number): SchoolAnswer => {
  const e = lookupKind(index.byKind.elementary, lat, lng, radius);
  const j = lookupKind(index.byKind.junior, lat, lng, radius);
  return {
    elementary: e.hit && toHit(e.hit),
    junior: j.hit && toHit(j.hit),
    nearBoundary: e.near || j.near,
  };
};

/** 鍵から区域を1つ（地図に範囲を描く用） */
export const findDistrict = (index: Index, kind: SchoolKind, key: string): District | null =>
  index.byKind[kind].find((d) => d.key === key) ?? null;
