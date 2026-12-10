import { timingSafeEqual } from 'node:crypto';
import { type Request, type Response, Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env';
import { query } from '../db/pool';
import { logger } from '../utils/logger';

/**
 * Nexus（https://nexus.kh-group.jp/）に顧客・担当営業を渡す API（v2.2.374。① の index.php を ② に移したもの）。⚠️ 読むだけ。
 *
 *   GET /api/nexus?列名=値&列名=値…   … 鍵で決まる表の行（SELECT *）を、指定した列の値が一致するものに絞って返す
 *
 * ─────────────────────────────────────────────
 * ⚠️ どの表を読むかは Authorization ヘッダーの鍵で決まる（index.php と同じ）。値は ② VPS の .env.prod：
 *   NEXUS_API_KEY_NEXUS  … 表 nexus（2025/7 の顧客の写し）
 *   NEXUS_API_KEY_STAFF  … 表 staff_list（担当営業）
 *   NEXUS_API_KEY_MASTER … 表 master_data（注文の顧客DB）
 *   ⚠️ 鍵は `Authorization: <鍵>`（index.php と同じ）と `Authorization: Bearer <鍵>` のどちらでも受ける。⚠️ URL（?key=）では受けない。
 *   ⚠️ 未設定の鍵の表は読めない（全部 401。開きっぱなしにしない）。⚠️ 鍵はリポジトリに書かない。
 * ⚠️ 絞り込み：表の**どの列でも** `?列名=値` で一致する行に絞れる（v2.2.374〜。index.php は決まった列だけだった）。複数は AND。
 *   ⚠️ 列名は実物の列（SHOW COLUMNS。COLUMNS_TTL_MS ごとに読み直す）と照らし、無い列名・空の値は無視する（index.php と同じ）。
 *   ⚠️ そのため列名を書き間違えると、その条件が無いのと同じになる。条件が1つも無ければ index.php と同じく表の全行を返す。
 * ⚠️ 返す形は index.php と同じ：行の配列（列はすべて）。値は文字列（PDO と同じ。NULL は null）。
 * ⚠️ CORS は NEXUS_API_ORIGINS（既定 https://nexus.kh-group.jp）だけに付ける。⚠️ app.ts で全体の CORS より前に置く。
 * ⚠️ ① のゲートウェイは通さない（express_proxy.php の許可リストには入れない）。
 * ⚠️ DB のエラーの文面は返さない（index.php は返していた）。ログにだけ残す。
 * ─────────────────────────────────────────────
 */

const PATH = '/api/nexus';
const COLUMNS_TTL_MS = 10 * 60_000;

/** 鍵 → 表（⚠️ SQL に直接書くので、この定数以外の表名を入れない） */
const TABLES = [
  { table: 'nexus', key: () => env.nexusApiKeys.nexus },
  { table: 'staff_list', key: () => env.nexusApiKeys.staff },
  { table: 'master_data', key: () => env.nexusApiKeys.master },
] as const;
type Table = (typeof TABLES)[number]['table'];

/** ヘッダーの鍵（Bearer は外す） */
const keyOf = (header: string | undefined): string => (header ?? '').trim().replace(/^Bearer\s+/i, '');

const same = (a: string, b: string): boolean => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** 鍵に合う表（無ければ null）。⚠️ 未設定（空）の鍵には合わせない */
const tableOf = (header: string | undefined): Table | null => {
  const key = keyOf(header);
  if (key === '') return null;
  return TABLES.find((t) => t.key() !== '' && same(key, t.key()))?.table ?? null;
};

interface ColumnRow extends RowDataPacket { Field: string }
const columnCache = new Map<Table, { at: number; columns: Set<string> }>();

/** 表の列名（⚠️ information_schema は ① では使えないので SHOW COLUMNS） */
const columnsOf = async (table: Table): Promise<Set<string>> => {
  const hit = columnCache.get(table);
  if (hit && Date.now() - hit.at < COLUMNS_TTL_MS) return hit.columns;
  const rows = await query<ColumnRow>(`SHOW COLUMNS FROM \`${table}\``);
  const columns = new Set(rows.map((r) => r.Field));
  columnCache.set(table, { at: Date.now(), columns });
  return columns;
};

/** 値を PDO と同じ文字列に（NULL は null） */
const toText = (v: unknown): string | null => {
  if (v === null || v === undefined) return null;
  if (Buffer.isBuffer(v)) return v.toString('utf8');
  return String(v);
};

/** 同じ IP から1分に60回まで（鍵の総当たりを遅らせる。⚠️ 違う鍵も数える） */
const limiter = rateLimit({
  windowMs: 60_000,
  limit: 60,
  keyGenerator: (req: Request): string => ipKeyGenerator(req.ip ?? 'unknown'),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    logger.warn(`nexus api: 回数の上限 ip=${req.ip ?? ''}`);
    res.status(429).json({ status: 'error', message: '1分に60回までです。少し待ってから送ってください。' });
  },
});

/** Nexus の画面から読むときの CORS（許したオリジンだけ） */
const cors = (req: Request, res: Response): void => {
  const origin = req.get('origin') ?? '';
  if (origin !== '' && env.nexusApiOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  }
};

export const createNexusApiRouter = (): Router => {
  const router = Router();
  const missing = TABLES.filter((t) => t.key() === '').map((t) => t.table);
  if (missing.length > 0) logger.warn(`nexus api: 鍵が未設定のため読めない表 ${missing.join(', ')}（NEXUS_API_KEY_*）`);

  router.options(PATH, (req: Request, res: Response) => {
    cors(req, res);
    res.status(204).end();
  });

  router.get(PATH, limiter, async (req: Request, res: Response) => {
    cors(req, res);
    res.setHeader('Cache-Control', 'no-store');
    const table = tableOf(req.get('authorization'));
    if (table === null) {
      logger.warn(`nexus api: 鍵が違う・無い ip=${req.ip ?? ''}`);
      res.status(401).json({ status: 'error', message: '認証エラー' });
      return;
    }
    try {
      const columns = await columnsOf(table);
      const conds: string[] = [];
      const params: string[] = [];
      for (const [name, raw] of Object.entries(req.query)) {
        // ⚠️ 同じ列を2回書いたときは最初の値。⚠️ 文字列でない（?a[b]=…）・空の値・無い列は無視する
        const value = Array.isArray(raw) ? raw[0] : raw;
        if (typeof value !== 'string' || value === '' || !columns.has(name)) continue;
        conds.push(`\`${name}\` = ?`);
        params.push(value);
      }
      const rows = await query<RowDataPacket>(
        `SELECT * FROM \`${table}\`${conds.length > 0 ? ` WHERE ${conds.join(' AND ')}` : ''}`,
        params,
      );
      logger.info(`nexus api: ${table} ip=${req.ip ?? ''} conds=${conds.length} count=${rows.length}`);
      res.json(rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, toText(v)]))));
    } catch (error) {
      logger.error(`nexus api: ${table} の読み込みに失敗しました`, error);
      res.status(500).json({ status: 'error', message: 'データベースエラー' });
    }
  });

  return router;
};
