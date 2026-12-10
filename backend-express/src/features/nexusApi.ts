import { type Request, type Response, Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env';
import { execute, query } from '../db/pool';
import { hashApiKey } from '../middlewares/apiKeyAuth';
import { logger } from '../utils/logger';

/**
 * Nexus（https://nexus.kh-group.jp/）に顧客・担当営業を渡す API（v2.2.374。① の index.php を ② に移したもの）。⚠️ 読むだけ。
 *
 *   GET /api/nexus?列名=値&列名=値…   … 鍵で決まる表の行（SELECT *）を、指定した列の値が一致するものに絞って返す
 *
 * ─────────────────────────────────────────────
 * ⚠️ 認証は `Authorization: Bearer <鍵>` だけ（v2.2.375〜）。鍵は ② の CLI（cli/issueNexusKey.ts）で発行し、表 nexus_api_key にはハッシュだけを残す。
 *   鍵の scope で読む表が決まる（NEXUS_SCOPES：nexus → 表 nexus／staff → staff_list／master → master_data）。
 *   ⚠️ 無い・無効にした・期限切れの鍵、Bearer の無いヘッダーはすべて 401（理由は返さない。ログにだけ残す）。
 *   ⚠️ v2.2.374 の環境変数の鍵（NEXUS_API_KEY_*・index.php と同じ固定の値）と、Bearer の無い生の値は v2.2.375 で廃止。
 *   ⚠️ 鍵はリポジトリ・ログ・応答に出さない。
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

/** 鍵の頭の印（ログ・一覧で Nexus の鍵だと分かるように） */
export const NEXUS_KEY_PREFIX = 'nxk_';

/** 鍵の scope → 表（⚠️ SQL に直接書くので、この定数以外の表名を入れない） */
export const NEXUS_SCOPES = { nexus: 'nexus', staff: 'staff_list', master: 'master_data' } as const;
export type NexusScope = keyof typeof NEXUS_SCOPES;
type Table = (typeof NEXUS_SCOPES)[NexusScope];
export const isNexusScope = (v: string): v is NexusScope => Object.prototype.hasOwnProperty.call(NEXUS_SCOPES, v);

export const jstNow = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');

interface KeyRow extends RowDataPacket { id: number; scope: string; key_prefix: string }

/**
 * ヘッダーの鍵に合う、有効な鍵（無ければ null）。
 * ⚠️ ハッシュで一意索引から1件引くので、文字列の比べ方の時間差で鍵が漏れることは無い（apiKeyAuth.ts と同じ）。
 */
const keyOf = async (header: string | undefined): Promise<{ id: number; table: Table; prefix: string } | null> => {
  const matched = /^Bearer\s+(\S+)$/i.exec((header ?? '').trim());
  if (matched === null || !matched[1].startsWith(NEXUS_KEY_PREFIX)) return null;
  const [row] = await query<KeyRow>(
    `SELECT id, scope, key_prefix FROM nexus_api_key
      WHERE key_hash = ? AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > ?) LIMIT 1`,
    [hashApiKey(matched[1]), jstNow()],
  );
  if (!row || !isNexusScope(row.scope)) return null;
  return { id: row.id, table: NEXUS_SCOPES[row.scope], prefix: row.key_prefix };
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
  router.options(PATH, (req: Request, res: Response) => {
    cors(req, res);
    res.status(204).end();
  });

  router.get(PATH, limiter, async (req: Request, res: Response) => {
    cors(req, res);
    res.setHeader('Cache-Control', 'no-store');
    let table: Table | null = null;
    try {
      const key = await keyOf(req.get('authorization'));
      if (key === null) {
        logger.warn(`nexus api: 鍵が違う・無い・無効・期限切れ ip=${req.ip ?? ''}`);
        res.status(401).json({ status: 'error', message: '認証エラー' });
        return;
      }
      table = key.table;
      // 棚卸し用。⚠️ 失敗しても読み込みは止めない
      execute('UPDATE nexus_api_key SET last_used_at = ? WHERE id = ?', [jstNow(), key.id])
        .catch((error: unknown) => logger.warn(`nexus api: last_used_at を書けませんでした: ${(error as Error).message}`));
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
      logger.info(`nexus api: ${table} key=${key.prefix} ip=${req.ip ?? ''} conds=${conds.length} count=${rows.length}`);
      res.json(rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, toText(v)]))));
    } catch (error) {
      logger.error(`nexus api: ${table ?? '（鍵の確認）'} の読み込みに失敗しました`, error);
      res.status(500).json({ status: 'error', message: 'データベースエラー' });
    }
  });

  return router;
};
