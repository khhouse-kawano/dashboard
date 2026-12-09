import mysql from 'mysql2/promise';
import type { FieldPacket, Pool } from 'mysql2/promise';
import { env } from '../../config/env';
import { LIVE_DB, RO_MAX_STATEMENT_SECONDS, RO_USER } from './rebuild';

/**
 * 分析DB を読み取り専用のユーザー（analytics_ro）で読む（v2.2.371）。
 * ⚠️ 書き込み・ほかのスキーマ・15 秒を超える SQL は DB の権限が止める。② の側でも 20 秒で切る（二重）。
 * ⚠️ analytics_ro は同時 5 本まで。② は 3 本までにして、手で確かめる人の分を残す。
 */

/** ② の側の時間の上限（DB の上限より少し長く。DB の理由文を先に受け取るため） */
const APP_TIMEOUT_MS = (RO_MAX_STATEMENT_SECONDS + 5) * 1000;
/** 1つの値の長さの上限（長い文章で Claude の会話の容量を使い切らない） */
const MAX_CELL_CHARS = 500;

let roPool: Pool | null = null;

const getPool = (): Pool => {
  roPool ??= mysql.createPool({
    host: env.analytics.host,
    port: env.analytics.port,
    user: RO_USER,
    password: env.analytics.roPassword,
    database: LIVE_DB,
    charset: 'utf8mb4',
    dateStrings: true,
    supportBigNumbers: true,
    bigNumberStrings: true,
    connectionLimit: 3,
    maxIdle: 1,
    idleTimeout: 60_000,
  });
  return roPool;
};

const clipCell = (value: unknown): unknown => {
  if (Buffer.isBuffer(value)) return `（バイナリ ${value.length} バイト）`;
  if (typeof value === 'string' && value.length > MAX_CELL_CHARS) return `${value.slice(0, MAX_CELL_CHARS)}…（全 ${value.length} 文字）`;
  return value;
};

export interface ReadOnlyResult {
  columns: string[];
  rows: unknown[][];
  truncated: boolean;
}

/** 検査済みの SQL を流す（rowsAsArray：列名は1回だけ返して容量を減らす） */
export const runReadOnly = async (sql: string, maxRows: number): Promise<ReadOnlyResult> => {
  const [rows, fields] = (await getPool().query({ sql, rowsAsArray: true, timeout: APP_TIMEOUT_MS })) as unknown as [unknown[][], FieldPacket[]];
  const list = Array.isArray(rows) ? rows : [];
  return {
    columns: (fields ?? []).map((f) => f.name),
    rows: list.slice(0, maxRows).map((row) => row.map(clipCell)),
    truncated: list.length > maxRows,
  };
};

/** analytics_ro で読む（スキーマの説明用） */
export const queryReadOnly = async <T>(sql: string, params: unknown[] = []): Promise<T[]> => {
  const [rows] = await getPool().query({ sql, timeout: APP_TIMEOUT_MS }, params);
  return rows as T[];
};
