import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';

/**
 * v2.2.377 kh-house.jp のエリア別LP（lp/area/）に出す契約数。⚠️ 認証なし（社外の誰でも読める）。
 *
 * ─────────────────────────────────────────────
 * 出すもの（エリアごと）
 *   kagoshima・miyazaki … 県内の契約数（1年前の月〜当月）
 *   kumamoto            … 出店（2025年1月）から当月までの契約数と、その長さ（Y年Mヶ月）
 *   oita                … 同上。起点は市況分析（マーケット情報）の自社の着工（注文）で、大分県のいちばん古い着工月
 *
 * 数え方：契約者一覧（contract_customer。スプレッドシート「受注完工【KHG】」の取り込み。マーケット情報と同じ表）の
 *   注文・解約でない・事業所が国分ハウジング（KH〜）・建築地の県がそのエリア・契約計上年月日がその期間。
 *   ⚠️ 起点の着工月だけはマーケット情報に合わせてグループ全体（ブランドを問わない）で見る。
 * ⚠️ 返すのは件数と期間だけ（お客様の情報は返さない）。
 * ⚠️ 1時間は同じ結果を返す（LP は誰でも何度でも開くため、毎回数えない）。
 * ⚠️ 契約者一覧はスプレッドシートからの取り込みなので、取り込みが止まると数字も止まる。
 * ─────────────────────────────────────────────
 */

interface AreaDef {
  pref: string;
  /** year：1年前の月〜当月／since：起点の月〜当月 */
  mode: 'year' | 'since';
  /** since のときの起点（'YYYY-MM'）。null は着工のいちばん古い月 */
  since?: string | null;
}

const LP_AREAS: Record<string, AreaDef> = {
  kagoshima: { pref: '鹿児島県', mode: 'year' },
  miyazaki: { pref: '宮崎県', mode: 'year' },
  kumamoto: { pref: '熊本県', mode: 'since', since: '2025-01' },
  oita: { pref: '大分県', mode: 'since', since: null },
};

/** 数える事業所（国分ハウジング）。contract_customer.shop は「KH鹿児島」「KH本社」のような名前 */
const BRAND_SHOP_PREFIX = 'KH';
const CACHE_MS = 60 * 60 * 1000;

interface CountRow extends RowDataPacket { n: number }
interface MonthRow extends RowDataPacket { m: string | null }

export interface AreaLpStats {
  status: 'ok';
  area: string;
  pref: string;
  mode: 'year' | 'since';
  /** 契約数 */
  count: number;
  /** 数えた期間（'YYYY-MM'） */
  from: string;
  to: string;
  /** since のときの長さ（起点の月から当月まで） */
  elapsed: { years: number; months: number } | null;
  /** 数えた日時（日本時間） */
  countedAt: string;
}

export interface AreaLpResult {
  httpStatus: number;
  body: AreaLpStats | { status: 'error'; message: string };
}

const cache = new Map<string, { at: number; body: AreaLpStats }>();

/** 日本時間の今（'YYYY-MM-DD HH:MM:SS'） */
const nowJst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');

/** 'YYYY-MM' に月を足す */
const addMonths = (ym: string, n: number): string => {
  const [y, m] = ym.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
};

/** 起点の月から当月までの長さ（2025-01 → 2026-12 は 1年11ヶ月） */
const elapsedOf = (from: string, to: string): { years: number; months: number } => {
  const [fy, fm] = from.split('-').map(Number);
  const [ty, tm] = to.split('-').map(Number);
  const total = Math.max(0, ty * 12 + tm - (fy * 12 + fm));
  return { years: Math.floor(total / 12), months: total % 12 };
};

/** マーケット情報の自社の着工（注文・解約でない）で、その県のいちばん古い着工月 */
const firstConstructionMonth = async (pref: string): Promise<string | null> => {
  const [row] = await query<MonthRow>(
    `SELECT DATE_FORMAT(MIN(constructionDate), '%Y-%m') AS m FROM contract_customer
      WHERE category = '注文' AND status <> '解約' AND constructionDate IS NOT NULL AND pref = ?`,
    [pref],
  );
  return row?.m ?? null;
};

const countContracts = async (pref: string, from: string, to: string): Promise<number> => {
  const [row] = await query<CountRow>(
    `SELECT COUNT(*) AS n FROM contract_customer
      WHERE category = '注文' AND status <> '解約' AND shop LIKE ? AND pref = ?
        AND contractDate >= ? AND contractDate < ?`,
    [`${BRAND_SHOP_PREFIX}%`, pref, `${from}-01`, `${addMonths(to, 1)}-01`],
  );
  return Number(row?.n ?? 0);
};

export const runAreaLpStats = async (body: Record<string, unknown>): Promise<AreaLpResult> => {
  const area = typeof body.area === 'string' ? body.area.trim().toLowerCase() : '';
  const def = LP_AREAS[area];
  if (def === undefined) return { httpStatus: 400, body: { status: 'error', message: 'エリアが正しくありません。' } };

  const hit = cache.get(area);
  if (hit !== undefined && Date.now() - hit.at < CACHE_MS) return { httpStatus: 200, body: hit.body };

  const countedAt = nowJst();
  const to = countedAt.slice(0, 7);
  let from: string;
  if (def.mode === 'year') {
    from = addMonths(to, -12);
  } else {
    const since = def.since ?? (await firstConstructionMonth(def.pref));
    if (since === null) return { httpStatus: 404, body: { status: 'error', message: 'このエリアの実績はまだありません。' } };
    from = since;
  }
  const count = await countContracts(def.pref, from, to);
  const stats: AreaLpStats = {
    status: 'ok',
    area,
    pref: def.pref,
    mode: def.mode,
    count,
    from,
    to,
    elapsed: def.mode === 'since' ? elapsedOf(from, to) : null,
    countedAt,
  };
  cache.set(area, { at: Date.now(), body: stats });
  return { httpStatus: 200, body: stats };
};
