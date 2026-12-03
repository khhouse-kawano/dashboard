import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs';
import path from 'path';
import readline from 'readline';
import { Readable } from 'stream';
import type { ReadableStream as WebReadableStream } from 'stream/web';
import { createGunzip } from 'zlib';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';

/**
 * 広告流入の地域（v2.2.338）。IP → 国（日本なら JP）・都道府県。
 *
 * ─────────────────────────────────────────────
 * 出どころ：DB-IP の「IP to City Lite」（CSV。無料・キー不要・CC BY 4.0。毎月更新）
 *   https://download.db-ip.com/free/dbip-city-lite-YYYY-MM.csv.gz
 *   ⚠️ 地域の数字を画面に出すときは「IP Geolocation by DB-IP」（https://db-ip.com）の表記が要る（利用条件）。
 * ⚠️ 元の表は全世界で大きい（約130MB）ので、メモリに載せない。② が月に1回取ってきて、**日本の行だけ**を小さなファイル
 *   （jp-pref.json。数MB）にして置き、それだけを読む（buildFromCsv）。⚠️ 海外の IP は国も NULL（日本かどうかだけ分かる）。
 * ⚠️ 置き場所：本番は /data/geoip（docker-compose.prod.yml の geoip-data ボリューム）。無ければ backend-express/geoip-data（ローカル）。
 * ⚠️ 取りに行くのは本番（NODE_ENV=production）だけ。ローカルは置いてあるファイルを読むだけ（テストは同じ形の小さな CSV で行う）。
 * ⚠️ 1日に1回、ファイルが30日より古ければ取り直す（月の初めは前の月の表を使う）。取れなくても着地の記録は止めない（地域が NULL になるだけ）。
 * ⚠️ IP は保存しない（引くのに使うだけ）。
 * ─────────────────────────────────────────────
 */

export type Geo = { country: string; pref: string | null };

/** 英語の都道府県名（DB-IP の stateprov）→ 日本語。⚠️ 照合は normalizeRegion を通した形 */
const PREFS: Record<string, string> = {
  hokkaido: '北海道', aomori: '青森県', iwate: '岩手県', miyagi: '宮城県', akita: '秋田県', yamagata: '山形県', fukushima: '福島県',
  ibaraki: '茨城県', tochigi: '栃木県', gunma: '群馬県', saitama: '埼玉県', chiba: '千葉県', tokyo: '東京都', kanagawa: '神奈川県',
  niigata: '新潟県', toyama: '富山県', ishikawa: '石川県', fukui: '福井県', yamanashi: '山梨県', nagano: '長野県', gifu: '岐阜県',
  shizuoka: '静岡県', aichi: '愛知県', mie: '三重県', shiga: '滋賀県', kyoto: '京都府', osaka: '大阪府', hyogo: '兵庫県',
  nara: '奈良県', wakayama: '和歌山県', tottori: '鳥取県', shimane: '島根県', okayama: '岡山県', hiroshima: '広島県',
  yamaguchi: '山口県', tokushima: '徳島県', kagawa: '香川県', ehime: '愛媛県', kochi: '高知県', fukuoka: '福岡県', saga: '佐賀県',
  nagasaki: '長崎県', kumamoto: '熊本県', oita: '大分県', miyazaki: '宮崎県', kagoshima: '鹿児島県', okinawa: '沖縄県',
};
const PREF_LIST = Object.values(PREFS);

/** 'Ōsaka-fu'・'Kagoshima Prefecture'・'Hyōgo' → 'osaka'・'kagoshima'・'hyogo'（⚠️ 長音記号・県の付け方の揺れを落とす） */
export const normalizeRegion = (value: string): string =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/\s*prefecture$/, '').replace(/-(ken|fu|to|do)$/, '').replace(/\s+(ken|fu)$/, '')
    .replace(/[^a-z]/g, '').replace(/^ohsaka$/, 'osaka').replace(/^hyougo$/, 'hyogo');

/** 日本語の都道府県名（そのまま入っているときもある）か、英語名から */
export const prefOf = (stateprov: string): string | null => {
  const t = stateprov.trim();
  const ja = PREF_LIST.find((p) => t === p || t === p.replace(/[都道府県]$/, ''));
  return ja ?? PREFS[normalizeRegion(t)] ?? null;
};

// ---------------------------------------------------------------------------
// IP を比べられる形に（IPv4 は数、IPv6 は 32桁の16進の文字列）
// ---------------------------------------------------------------------------

export const ipv4ToNum = (ip: string): number | null => {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (!m) return null;
  const parts = m.slice(1).map(Number);
  if (parts.some((p) => p > 255)) return null;
  return ((parts[0] * 256 + parts[1]) * 256 + parts[2]) * 256 + parts[3];
};

export const ipv6ToHex = (ip: string): string | null => {
  let text = ip.toLowerCase().split('%')[0];
  if (!text.includes(':')) return null;
  // 末尾が IPv4 の形（::ffff:1.2.3.4 など）
  const v4 = /(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/.exec(text);
  if (v4) {
    const n = ipv4ToNum(v4[1]);
    if (n === null) return null;
    text = `${text.slice(0, -v4[1].length)}${(n >>> 16).toString(16)}:${(n & 0xffff).toString(16)}`;
  }
  const halves = text.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const fill = 8 - head.length - tail.length;
  if (halves.length === 1 ? head.length !== 8 : fill < 0) return null;
  const groups = [...head, ...Array(halves.length === 2 ? fill : 0).fill('0'), ...tail];
  if (groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  return groups.map((g) => g.padStart(4, '0')).join('');
};

// ---------------------------------------------------------------------------
// 日本の行だけの表（jp-pref.json）
// ---------------------------------------------------------------------------

/** [始まり, 終わり, 都道府県の番号（PREF_LIST の位置。-1 は都道府県が分からない）] */
type Range4 = [number, number, number];
type Range6 = [string, string, number];
export type GeoTable = { builtAt: string; source: string; v4: Range4[]; v6: Range6[]; unknownRegions: Record<string, number> };

const GEO_DIR = existsSync('/data/geoip') ? '/data/geoip' : path.resolve(process.cwd(), 'geoip-data');
const GEO_FILE = path.join(GEO_DIR, 'jp-pref.json');

let table: GeoTable | null = null;

/** 隣り合う同じ都道府県の範囲をまとめる（ファイルを小さくする） */
const merge = <T extends number | string>(rows: [T, T, number][], next: (end: T) => T): [T, T, number][] => {
  const out: [T, T, number][] = [];
  for (const r of rows) {
    const last = out[out.length - 1];
    if (last && last[2] === r[2] && next(last[1]) === r[0]) last[1] = r[1];
    else out.push([r[0], r[1], r[2]]);
  }
  return out;
};
const nextHex = (hex: string): string => (BigInt(`0x${hex}`) + 1n).toString(16).padStart(32, '0');

/** CSV の1行（"…" で囲んだ欄の中のカンマも読む） */
const splitCsv = (line: string): string[] => {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; } else if (ch === '"') quoted = false; else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out;
};

/**
 * DB-IP の City Lite の CSV（ip_start, ip_end, continent, country, stateprov, city, latitude, longitude。見出しなし）から、日本の行だけの表を作る。
 * ⚠️ 都道府県名が読めなかった行は「日本・都道府県なし」にし、その名前を unknownRegions に数える（ログで気づけるように）。
 */
export const buildFromCsv = async (lines: AsyncIterable<string>, source: string): Promise<GeoTable> => {
  const v4: Range4[] = [];
  const v6: Range6[] = [];
  const unknownRegions: Record<string, number> = {};
  for await (const line of lines) {
    if (line === '') continue;
    const [start, end, , country, stateprov] = splitCsv(line);
    if (country !== 'JP') continue;
    const pref = prefOf(stateprov ?? '');
    if (pref === null) unknownRegions[stateprov ?? ''] = (unknownRegions[stateprov ?? ''] ?? 0) + 1;
    const p = pref === null ? -1 : PREF_LIST.indexOf(pref);
    const s4 = ipv4ToNum(start);
    const e4 = ipv4ToNum(end);
    if (s4 !== null && e4 !== null) { v4.push([s4, e4, p]); continue; }
    const s6 = ipv6ToHex(start);
    const e6 = ipv6ToHex(end);
    if (s6 !== null && e6 !== null) v6.push([s6, e6, p]);
  }
  v4.sort((a, b) => a[0] - b[0]);
  v6.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return { builtAt: new Date().toISOString(), source, v4: merge(v4, (n) => n + 1), v6: merge(v6, nextHex), unknownRegions };
};

/** 範囲の中を二分探索する */
const find = <T extends number | string>(rows: [T, T, number][], key: T): [T, T, number] | null => {
  let lo = 0;
  let hi = rows.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const r = rows[mid];
    if (key < r[0]) hi = mid - 1;
    else if (key > r[1]) lo = mid + 1;
    else return r;
  }
  return null;
};

/** IP → 地域。⚠️ 表が無い・日本でない・読めない IP は null */
export const lookupGeo = (ip: string, t: GeoTable | null = table): Geo | null => {
  if (t === null || ip === '') return null;
  const n4 = ipv4ToNum(ip.replace(/^::ffff:/i, ''));
  const hit = n4 !== null ? find(t.v4, n4) : (() => { const h = ipv6ToHex(ip); return h === null ? null : find(t.v6, h); })();
  if (!hit) return null;
  return { country: 'JP', pref: hit[2] >= 0 ? PREF_LIST[hit[2]] : null };
};

// ---------------------------------------------------------------------------
// 読み込みと取り直し
// ---------------------------------------------------------------------------

const loadFile = (): void => {
  if (!existsSync(GEO_FILE)) return;
  try {
    table = JSON.parse(readFileSync(GEO_FILE, 'utf8')) as GeoTable;
    logger.info(`geoip: 地域の表を読みました（${table.source}・IPv4 ${table.v4.length}・IPv6 ${table.v6.length}・作成 ${table.builtAt}）`);
  } catch (error) {
    logger.error('geoip: 地域の表を読めませんでした（地域は NULL で記録します）', error);
  }
};

const monthOf = (d: Date): string => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;

/** DB-IP から取ってきて表を作り、ファイルに置いて読み直す（⚠️ 今月が無ければ前の月） */
export const refreshGeoTable = async (): Promise<boolean> => {
  const now = new Date();
  const months = [monthOf(now), monthOf(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)))];
  for (const month of months) {
    const url = `https://download.db-ip.com/free/dbip-city-lite-${month}.csv.gz`;
    try {
      const res = await fetch(url);
      if (!res.ok || res.body === null) { logger.warn(`geoip: ${url} を取れませんでした（${res.status}）`); continue; }
      const lines = readline.createInterface({ input: Readable.fromWeb(res.body as unknown as WebReadableStream).pipe(createGunzip()), crlfDelay: Infinity });
      const built = await buildFromCsv(lines, `dbip-city-lite-${month}`);
      if (built.v4.length === 0) { logger.warn(`geoip: ${url} に日本の行がありませんでした`); continue; }
      mkdirSync(GEO_DIR, { recursive: true });
      writeFileSync(`${GEO_FILE}.tmp`, JSON.stringify(built));
      renameSync(`${GEO_FILE}.tmp`, GEO_FILE);
      table = built;
      const unknown = Object.entries(built.unknownRegions);
      logger.info(`geoip: 地域の表を作りました（${built.source}・IPv4 ${built.v4.length}・IPv6 ${built.v6.length}）`);
      if (unknown.length > 0) logger.warn(`geoip: 都道府県に直せなかった名前 ${unknown.map(([k, v]) => `${k || '(空)'}=${v}`).join(', ')}`);
      return true;
    } catch (error) {
      logger.error(`geoip: ${url} から表を作れませんでした`, error);
    }
  }
  return false;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const STALE_MS = 30 * DAY_MS;

/** 起動時に読み、本番は1日に1回、古ければ取り直す（⚠️ 例外を外に出さない） */
export const startGeoipScheduler = (): void => {
  loadFile();
  const check = (): void => {
    if (env.nodeEnv !== 'production') return;
    const age = table === null ? Infinity : Date.now() - new Date(table.builtAt).getTime();
    if (age < STALE_MS) return;
    refreshGeoTable().catch((error: unknown) => logger.error('geoip: 取り直しに失敗しました', error));
  };
  check();
  setInterval(check, DAY_MS).unref();
};
