/**
 * v2.2.374 学校区の区域（国土数値情報 A27 小学校区・A32 中学校区。令和5年度）を school_district に入れる。
 *
 * 使い方
 *   本番（② VPS。dist にビルド済み）:
 *     dcp exec express-api node dist/cli/importSchoolDistrict.js --pref 40,41,43,44,45,46
 *   ローカル開発（tsx で直接）:
 *     docker exec dashboard-express-api-1 npx tsx src/cli/importSchoolDistrict.ts --pref 46
 *   手元の zip から（ダウンロードしない。--dir に A27-23_46_GML.zip・A32-23_46_GML.zip を置く）:
 *     ... importSchoolDistrict.ts --pref 46 --dir /tmp/school
 *
 * ─────────────────────────────────────────────
 * ⚠️ 国土数値情報のサイト（nlftp.mlit.go.jp）から都道府県ごとの zip を読み、中の GeoJSON だけを使う（1県 30MB 前後×2）。
 * ⚠️ 形は間引いて（TOLERANCE 度＝約5m。元のデータの位置の誤差は標準偏差 25m）小数5桁に丸めて入れる。
 * ⚠️ 同じ県・同じ種類の行は消して入れ直す。入れ終わったら、その県の物件の学校区を付け直す（school_checked_at を空に。assign.ts が拾う）。
 * ⚠️ 利用条件（国土数値情報の「市区町村ごとの利用条件」R5）で商用利用ができない市区町村は入れない（EXCLUDED。2026-12-10 利用者の判断）。
 *   ⚠️ 「目安」などの断り書きのある市区町村は、断り書きを caution に入れる（CAUTION）。
 *   ⚠️ どちらも九州（40〜46）の分だけ調べてある。ほかの県を入れるときは、利用条件の表を確かめてから EXCLUDED・CAUTION を足し、PREF_NAMES に入れる。
 * ⚠️ 形は 64KB を超えるので executeLarge で書く（mysql2 の不具合。db/pool.ts）。そのため1県ずつ、トランザクションにはしない
 *   （途中で落ちたら、もう一度同じコマンドを流せば入れ直せる）。
 * ─────────────────────────────────────────────
 */
import { inflateRawSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { RowDataPacket } from 'mysql2/promise';
import { closePool, execute, executeLarge, query } from '../db/pool';
import { splitAddress } from '../features/estateDb/normalize';
import { simplifyRing } from '../features/schoolDistrict/geometry';
import type { SchoolKind } from '../features/schoolDistrict/store';

const DATA_YEAR = '2023';
const BASE_URL = 'https://nlftp.mlit.go.jp/ksj/gml/data';
/** 種類 → 国土数値情報の番号（A27 小学校区・A32 中学校区）と年度の付いた名前 */
const DATASETS: Record<SchoolKind, { id: string; prefix: string }> = {
  elementary: { id: 'A27', prefix: 'A27-23' },
  junior: { id: 'A32', prefix: 'A32-23' },
};
/** 間引きの幅（度）。約5m */
const TOLERANCE = 0.00005;
const DIGITS = 5;

/** 利用条件を確かめた県（九州） */
const PREF_NAMES: Record<string, string> = {
  '40': '福岡県', '41': '佐賀県', '42': '長崎県', '43': '熊本県', '44': '大分県', '45': '宮崎県', '46': '鹿児島県',
};

/**
 * 入れない市区町村（国土数値情報「市区町村ごとの利用条件」R5 で、商用利用不可・公開不可のもの）。
 * ⚠️ 社内の営業に使うのも商用にあたるとみて入れない（2026-12-10 利用者の判断）。
 */
const EXCLUDED: Record<string, { kinds: SchoolKind[]; reason: string }> = {
  '40228': { kinds: ['elementary', 'junior'], reason: '朝倉市：商用利用・再配布不可' },
  '43404': { kinds: ['elementary', 'junior'], reason: '菊陽町：商用利用不可' },
  '45201': { kinds: ['elementary', 'junior'], reason: '宮崎市：商用利用・再配布不可' },
  '42210': { kinds: ['elementary'], reason: '壱岐市：小学校区は公開不可' },
};

/** 市区町村の断り書き（同じ表の「特記条件詳細」）。⚠️ 宇美町の電話番号は載せない（画面に出すため） */
const CAUTION: Record<string, string> = {
  '40220': '宗像市：概要です。詳しくは宗像市教育委員会に確かめてください。',
  '40341': '宇美町：目安です。必ず宇美町教育委員会に確かめてください。',
  '44201': '大分市：校区境・開発中の地域などは正確でない場合があります。',
  '44205': '佐伯市：校区境は正確でない場合があります。',
};

const jst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');

const arg = (name: string): string | undefined => {
  const index = process.argv.indexOf(`--${name}`);
  if (index !== -1 && process.argv[index + 1] !== undefined) return process.argv[index + 1];
  const inline = process.argv.find((a) => a.startsWith(`--${name}=`));
  return inline?.split('=').slice(1).join('=');
};

function fail(message: string): never {
  console.error(`エラー: ${message}`);
  process.exit(1);
}

/** zip の中から名前が suffix で終わるファイルを1つ取り出す（中央ディレクトリを読む。⚠️ 無圧縮と deflate だけ） */
const extractFromZip = (zip: Buffer, suffix: string): Buffer => {
  let eocd = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 65_557); i--) {
    if (zip.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('zip の終わりの記録が見つかりません');
  const entries = zip.readUInt16LE(eocd + 10);
  let p = zip.readUInt32LE(eocd + 16);
  for (let n = 0; n < entries; n++) {
    if (zip.readUInt32LE(p) !== 0x02014b50) throw new Error('zip の中央ディレクトリが読めません');
    const method = zip.readUInt16LE(p + 10);
    const compressedSize = zip.readUInt32LE(p + 20);
    const nameLength = zip.readUInt16LE(p + 28);
    const extraLength = zip.readUInt16LE(p + 30);
    const commentLength = zip.readUInt16LE(p + 32);
    const localOffset = zip.readUInt32LE(p + 42);
    const name = zip.subarray(p + 46, p + 46 + nameLength).toString('utf8');
    if (name.endsWith(suffix)) {
      const dataStart = localOffset + 30 + zip.readUInt16LE(localOffset + 26) + zip.readUInt16LE(localOffset + 28);
      const data = zip.subarray(dataStart, dataStart + compressedSize);
      if (method === 0) return Buffer.from(data);
      if (method === 8) return inflateRawSync(data);
      throw new Error(`zip の圧縮の形（${method}）に対応していません`);
    }
    p += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error(`zip の中に ${suffix} がありません`);
};

const readZip = async (kind: SchoolKind, pref: string, dir: string | undefined): Promise<Buffer> => {
  const file = `${DATASETS[kind].prefix}_${pref}_GML.zip`;
  if (dir) return readFile(path.join(dir, file));
  const url = `${BASE_URL}/${DATASETS[kind].id}/${DATASETS[kind].prefix}/${file}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(300_000) });
  if (!res.ok) throw new Error(`${url} を読めません（HTTP ${res.status}）`);
  return Buffer.from(await res.arrayBuffer());
};

interface Feature {
  properties?: Record<string, string | null>;
  geometry?: { type: string; coordinates: unknown } | null;
}

/** 1つの学校区（同じ学校の飛び地はまとめる） */
interface Row {
  key: string;
  lgCode: string;
  schoolCode: string;
  name: string;
  founder: string;
  address: string;
  polygons: number[][][];
  points: number;
  latMin: number;
  latMax: number;
  lngMin: number;
  lngMax: number;
}

const round = (v: number): number => Number(v.toFixed(DIGITS));

/** GeoJSON の Polygon・MultiPolygon を [多角形][輪][[経度, 緯度]] に */
const polygonsOf = (geometry: Feature['geometry']): number[][][][] => {
  if (!geometry) return [];
  if (geometry.type === 'Polygon') return [geometry.coordinates as number[][][]];
  if (geometry.type === 'MultiPolygon') return geometry.coordinates as number[][][][];
  return [];
};

interface LgRow extends RowDataPacket { code5: string; city_name: string }

const importKind = async (kind: SchoolKind, pref: string, dir: string | undefined, cityByCode: Map<string, string>) => {
  const p = DATASETS[kind].id;
  const zip = await readZip(kind, pref, dir);
  const geojson = JSON.parse(extractFromZip(zip, '.geojson').toString('utf8')) as { features?: Feature[] };
  const rows = new Map<string, Row>();
  const excluded = new Map<string, number>();
  let sourcePoints = 0;

  for (const f of geojson.features ?? []) {
    const props = f.properties ?? {};
    const lgCode = String(props[`${p}_001`] ?? '').trim();
    const schoolCode = String(props[`${p}_003`] ?? '').trim();
    const name = String(props[`${p}_004`] ?? '').trim();
    if (!lgCode.startsWith(pref) || name === '') continue;
    const ex = EXCLUDED[lgCode];
    if (ex && ex.kinds.includes(kind)) {
      excluded.set(ex.reason, (excluded.get(ex.reason) ?? 0) + 1);
      continue;
    }
    const key = schoolCode || `${lgCode}:${name}`;
    const row = rows.get(key) ?? {
      key, lgCode, schoolCode, name,
      founder: String(props[`${p}_002`] ?? '').trim(),
      address: String(props[`${p}_005`] ?? '').trim(),
      polygons: [], points: 0, latMin: 90, latMax: -90, lngMin: 180, lngMax: -180,
    };
    for (const poly of polygonsOf(f.geometry)) {
      const rings = poly.map((ring) => {
        sourcePoints += ring.length;
        const flat: number[] = [];
        for (const [lng, lat] of simplifyRing(ring, TOLERANCE)) {
          flat.push(round(lng), round(lat));
          row.latMin = Math.min(row.latMin, lat);
          row.latMax = Math.max(row.latMax, lat);
          row.lngMin = Math.min(row.lngMin, lng);
          row.lngMax = Math.max(row.lngMax, lng);
        }
        row.points += flat.length / 2;
        return flat;
      });
      if (rings.length > 0 && rings[0].length >= 8) row.polygons.push(rings);
    }
    if (row.polygons.length > 0) rows.set(key, row);
  }

  // 入れ直す（⚠️ 主キーを条件に入れる：① は SQL_SAFE_UPDATES）
  await execute('DELETE FROM school_district WHERE id > 0 AND pref_code = ? AND kind = ?', [pref, kind]);
  const now = jst();
  let bytes = 0;
  let points = 0;
  for (const r of rows.values()) {
    const shape = JSON.stringify(r.polygons);
    bytes += shape.length;
    points += r.points;
    const cityName = splitAddress(r.address, '').city || cityByCode.get(r.lgCode) || '';
    await executeLarge(
      `INSERT INTO school_district (kind, district_key, pref_code, lg_code, city_name, school_code, school_name, founder, school_address, caution,
         lat_min, lat_max, lng_min, lng_max, shape, point_count, data_year, imported_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE pref_code = VALUES(pref_code), lg_code = VALUES(lg_code), city_name = VALUES(city_name), school_code = VALUES(school_code),
         school_name = VALUES(school_name), founder = VALUES(founder), school_address = VALUES(school_address), caution = VALUES(caution),
         lat_min = VALUES(lat_min), lat_max = VALUES(lat_max), lng_min = VALUES(lng_min), lng_max = VALUES(lng_max), shape = VALUES(shape),
         point_count = VALUES(point_count), data_year = VALUES(data_year), imported_at = VALUES(imported_at)`,
      [kind, r.key, pref, r.lgCode, cityName, r.schoolCode, r.name.slice(0, 100), r.founder.slice(0, 50), r.address.slice(0, 255),
        CAUTION[r.lgCode] ?? '', r.latMin, r.latMax, r.lngMin, r.lngMax, shape, r.points, DATA_YEAR, now],
    );
  }
  return { districts: rows.size, sourcePoints, points, bytes, excluded };
};

const main = async (): Promise<void> => {
  const prefs = (arg('pref') ?? '').split(',').map((s) => s.trim()).filter((s) => s !== '');
  const dir = arg('dir');
  if (prefs.length === 0) fail('--pref に都道府県コード（2桁。例 46 か 40,41,43）を指定してください');
  const unknown = prefs.filter((p) => PREF_NAMES[p] === undefined);
  if (unknown.length > 0) {
    fail(`${unknown.join(',')} は利用条件を確かめていない県です（確かめてあるのは 40〜46）。importSchoolDistrict.ts の EXCLUDED・CAUTION を足してから PREF_NAMES に入れてください`);
  }

  const lg = await query<LgRow>("SELECT LEFT(code, 5) AS code5, city_name FROM lg_code WHERE city_name <> ''");
  const cityByCode = new Map(lg.map((r) => [r.code5, r.city_name]));

  for (const pref of prefs) {
    for (const kind of ['elementary', 'junior'] as const) {
      const started = Date.now();
      const r = await importKind(kind, pref, dir, cityByCode);
      console.log(
        `${PREF_NAMES[pref]} ${kind === 'elementary' ? '小学校区' : '中学校区'}: ${r.districts} 区域・点 ${r.sourcePoints.toLocaleString()} → ${r.points.toLocaleString()}` +
          `・${(r.bytes / 1024 / 1024).toFixed(1)}MB（${((Date.now() - started) / 1000).toFixed(0)}秒）`,
      );
      for (const [reason, n] of r.excluded) console.log(`  入れなかった: ${reason}（${n} 区域）`);
    }
    // その県の物件の学校区を付け直す（② の assign.ts が5分ごとに拾う）
    const reset = await execute('UPDATE estate_listing SET school_checked_at = NULL WHERE id > 0 AND pref = ?', [PREF_NAMES[pref]]);
    console.log(`  ${PREF_NAMES[pref]} の物件 ${reset.affectedRows.toLocaleString()} 件の学校区を付け直します（5分ごとに順に）`);
  }
};

main()
  .catch((error: unknown) => {
    console.error('学校区の取り込みに失敗しました', error);
    process.exitCode = 1;
  })
  .finally(() => {
    void closePool();
  });
