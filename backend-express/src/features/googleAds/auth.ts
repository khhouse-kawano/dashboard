import { createSign } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { env } from '../../config/env';

/**
 * Google 広告 API のアクセストークン（v2.2.361）。サービスアカウントの鍵で JWT を作り、トークンに換える。
 *
 * ─────────────────────────────────────────────
 * ⚠️ ライブラリ（google-auth-library）は足さず、node:crypto で RS256 の署名をする（② に依存を増やさない）。
 * ⚠️ 鍵は env.googleAdsKeyFile。⚠️ 鍵・トークンの中身はログ・エラーの文面に出さない（mask）。
 * ⚠️ トークンは約1時間有効。切れる1分前まで使い回す。
 * ─────────────────────────────────────────────
 */

const SCOPE = 'https://www.googleapis.com/auth/adwords';
const DEFAULT_TOKEN_URI = 'https://oauth2.googleapis.com/token';
const REQUEST_TIMEOUT_MS = 30_000;

interface ServiceAccountKey {
  type?: string;
  client_email?: string;
  private_key?: string;
  token_uri?: string;
}

let cached: { token: string; expiresAt: number } | null = null;

export const hasGoogleAdsKey = (): boolean => existsSync(env.googleAdsKeyFile);

const readKey = (): Required<Pick<ServiceAccountKey, 'client_email' | 'private_key'>> & { token_uri: string } => {
  let key: ServiceAccountKey;
  try {
    key = JSON.parse(readFileSync(env.googleAdsKeyFile, 'utf8')) as ServiceAccountKey;
  } catch {
    throw new Error('Google 広告の鍵（JSON）を読めませんでした');
  }
  if (key.type !== 'service_account' || !key.client_email || !key.private_key) {
    throw new Error('Google 広告の鍵がサービスアカウントの形ではありません');
  }
  return { client_email: key.client_email, private_key: key.private_key, token_uri: key.token_uri || DEFAULT_TOKEN_URI };
};

const base64url = (value: string | Buffer): string => Buffer.from(value).toString('base64url');

/** 文面からトークンを伏せる */
export const maskToken = (text: string): string => (cached?.token ? text.split(cached.token).join('***') : text);

export const googleAdsAccessToken = async (): Promise<string> => {
  if (cached && cached.expiresAt - 60_000 > Date.now()) return cached.token;
  const key = readKey();
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64url(JSON.stringify({ iss: key.client_email, scope: SCOPE, aud: key.token_uri, iat: now, exp: now + 3600 }));
  const signer = createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const assertion = `${header}.${claim}.${base64url(signer.sign(key.private_key))}`;

  const response = await fetch(key.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body = (await response.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string; error_description?: string };
  if (!response.ok || !body.access_token) {
    // ⚠️ error・error_description には鍵の中身は入らない
    throw new Error(`Google の認証に失敗しました（${response.status} ${body.error ?? ''} ${body.error_description ?? ''}）`.trim());
  }
  cached = { token: body.access_token, expiresAt: Date.now() + (body.expires_in ?? 3600) * 1000 };
  return cached.token;
};
