import { timingSafeEqual } from 'node:crypto';
import { type Request, type Response, Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env';
import { query } from '../db/pool';
import { logger } from '../utils/logger';

/**
 * かえるホームの物件（kaeru_estate_property）を渡す API（v2.2.322）。⚠️ 読むだけ。
 *
 *   GET /api/kaeru/properties          … 最新の CSV に載っている物件（listed = 1）すべて。?display_flag=1 で公開だけ
 *   GET /api/kaeru/properties/{物件番号} … 1件（⚠️ 載っていない物件（listed = 0）は 404）
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ **合い言葉はヘッダー `Authorization: Bearer <合い言葉>` だけで受ける。URL（?key=）では受けない。**
 *   ⚠️ URL は Caddy・② のアクセスログや履歴に残る。ヘッダーは Caddy がログから消す（docker/caddy/Caddyfile）。
 * ⚠️ 合い言葉は ② VPS の .env.prod の KAERU_PROPERTY_API_KEY（32文字以上）。⚠️ 無い・短いときは全部 401（開きっぱなしにしない）。
 * ⚠️ ほかのサーバーから呼ぶ前提。⚠️ app.ts で全体の CORS より前に置き、ブラウザから読ませない（ACAO を付けない）。
 * ⚠️ ① のゲートウェイは通さない（GET の口のため）。express_proxy.php の許可リストには入れない。
 * ⚠️ 返すのは FIELDS の列だけ（指示書の15項目＋物件番号）。⚠️ 元付業者・許諾・管理者用メモなど社内向けの列は返さない。
 *   ⚠️ 値は DB のまま（文字）。価格は万円（例 2280.0000）。公開・非公開は display_flag（1＝公開・2＝非公開）。
 * ⚠️ image_url は1枚目（img_{物件番号}_01.jpg）だけ。⚠️ 画像は物件ごとに何枚かある（枚数は CSV に無い）。
 * ─────────────────────────────────────────────
 */

const PATH = '/api/kaeru/properties';
const MIN_KEY_LENGTH = 32;
const IMAGE_BASE = 'https://www.kaeruhome.jp/photo/property';
const ESTATE_ID = /^[0-9A-Za-z_-]{1,20}$/;

/** 返す列（⚠️ SQL に直接書くので、この定数以外を入れない） */
const FIELDS = [
  'estate_id', 'price', 'address1', 'address2', 'address3', 'property_name', 'lat', 'lng', 'line_name',
  'feature_text', 'display_flag', 'layout', 'built_month', 'land_area', 'building_area',
] as const;

type PropertyRow = RowDataPacket & Record<(typeof FIELDS)[number], string | null>;

/** 1件の返事（列のまま＋1枚目の画像の URL） */
const toProperty = (r: PropertyRow) => ({
  ...Object.fromEntries(FIELDS.map((f) => [f, r[f] ?? ''])),
  image_url: `${IMAGE_BASE}/${encodeURIComponent(String(r.estate_id))}/img_${encodeURIComponent(String(r.estate_id))}_01.jpg`,
});

/** 合い言葉が合っているか。⚠️ 長さが違うと timingSafeEqual が例外を投げるので先に比べる */
const keyMatches = (header: string | undefined): boolean => {
  const expected = env.kaeruPropertyApiKey;
  if (expected.length < MIN_KEY_LENGTH) return false;
  const m = /^Bearer\s+(\S+)\s*$/i.exec(header ?? '');
  if (!m) return false;
  const a = Buffer.from(m[1]);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
};

/** 同じ IP から1分に60回まで（合い言葉の総当たりを遅らせる。⚠️ 違う合い言葉も数える） */
const limiter = rateLimit({
  windowMs: 60_000,
  limit: 60,
  keyGenerator: (req: Request): string => ipKeyGenerator(req.ip ?? 'unknown'),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    logger.warn(`kaeru property api: 回数の上限 ip=${req.ip ?? ''}`);
    res.status(429).json({ status: 'error', message: '1分に60回までです。少し待ってから送ってください。' });
  },
});

const SELECT = `SELECT ${FIELDS.map((f) => `\`${f}\``).join(', ')} FROM kaeru_estate_property`;

export const createKaeruEstateApiRouter = (): Router => {
  const router = Router();
  if (env.kaeruPropertyApiKey.length < MIN_KEY_LENGTH) {
    logger.warn(`kaeru property api: KAERU_PROPERTY_API_KEY が無いか ${MIN_KEY_LENGTH}文字より短いので、すべて 401 にします`);
  }

  /** 合い言葉を確かめる（⚠️ 違えば 401 を返して false） */
  const authorized = (req: Request, res: Response): boolean => {
    res.setHeader('Cache-Control', 'no-store');
    if (keyMatches(req.get('authorization'))) return true;
    logger.warn(`kaeru property api: 合い言葉が違う・無い ip=${req.ip ?? ''}`);
    res.setHeader('WWW-Authenticate', 'Bearer');
    res.status(401).json({ status: 'error', message: '合い言葉が違うか、ありません（Authorization: Bearer <合い言葉>）' });
    return false;
  };

  router.get(PATH, limiter, async (req: Request, res: Response) => {
    if (!authorized(req, res)) return;
    const flag = String(req.query.display_flag ?? '');
    if (flag !== '' && !/^[0-9]$/.test(flag)) {
      res.status(400).json({ status: 'error', message: 'display_flag は数字1文字です（例 display_flag=1）。' });
      return;
    }
    try {
      const rows = await query<PropertyRow>(
        `${SELECT} WHERE listed = 1${flag !== '' ? ' AND display_flag = ?' : ''} ORDER BY CAST(estate_id AS UNSIGNED), estate_id`,
        flag !== '' ? [flag] : []
      );
      logger.info(`kaeru property api: 一覧 ip=${req.ip ?? ''} display_flag=${flag || '-'} count=${rows.length}`);
      res.json({ status: 'ok', count: rows.length, properties: rows.map(toProperty) });
    } catch (error) {
      logger.error(`kaeru property api: 一覧の読み出しに失敗: ${(error as Error).message}`);
      res.status(500).json({ status: 'error', message: '読み出しに失敗しました。時間をおいてもう一度送ってください。' });
    }
  });

  router.get(`${PATH}/:id`, limiter, async (req: Request, res: Response) => {
    if (!authorized(req, res)) return;
    const id = String(req.params.id ?? '');
    if (!ESTATE_ID.test(id)) {
      res.status(400).json({ status: 'error', message: '物件番号が正しくありません。' });
      return;
    }
    try {
      const [row] = await query<PropertyRow>(`${SELECT} WHERE estate_id = ? AND listed = 1 LIMIT 1`, [id]);
      if (!row) {
        res.status(404).json({ status: 'error', message: 'その物件はありません（物件番号が違うか、最新の CSV に載っていません）。' });
        return;
      }
      res.json({ status: 'ok', property: toProperty(row) });
    } catch (error) {
      logger.error(`kaeru property api: 1件の読み出しに失敗: ${(error as Error).message}`);
      res.status(500).json({ status: 'error', message: '読み出しに失敗しました。時間をおいてもう一度送ってください。' });
    }
  });

  return router;
};
