import { createHmac, timingSafeEqual } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { secret } from '../survey/link';

/**
 * 事前アンケートの迷惑送信（ボット・クローラー）対策（v2.2.328。before_survey_entry の受付の前に確かめる）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 2026-12 に、ボットとみられる送信で通知メールが100通近く届いた。画面（survey の HTML）の対策だけでは、
 *   ページを使わずに ② へ直接送られるとすり抜けるので、② でも同じ決まりで確かめる。
 * 1. 合い札（before_survey_token）… ページを開いたときに ② が渡す、開いた時刻入りの署名。送るときに付ける。
 *    無い・署名が合わない → ボットとみなす（保存もメールもせず、成功したように返す）
 *    開いてから 20 秒未満 → 「送信が早すぎます」／24 時間を過ぎた → 「ページを開き直してください」
 * 2. おとり欄（website_url）… 人には見えない欄。中身があればボットとみなす
 * 3. メールアドレス … 画面と同じ決まり（形・「.」の位置・使い捨てやダミーのドメイン）
 * 4. 記入欄の URL・HTML … 受け付けない
 * 5. 同じメールアドレス … 10 分以内にもう1件 → 受け付けたことにして捨てる（二度押し・ボットの連投）
 *                         24 時間で 3 件を超える → 受け付けない
 *    ⚠️ before_survey に時刻の列が無いので、② の中の記録（再起動で消える）と、DB の今日（日本時間）の件数の両方で数える
 * ⚠️ 止めた理由はログに残す（呼び出し側）。回答の中身は残さない。
 * ⚠️ 署名の鍵は面談アンケートのリンクと同じ（SURVEY_LINK_SECRET）。用途を分けるため、署名する文字の頭に 'before-survey-form|' を付ける。
 * ⚠️ 画面（backend/forms/survey/index.html）の GUARD・BLOCKED_MAIL_DOMAINS・SPAM_RE と同じ値にする。片方だけ直さない。
 * ─────────────────────────────────────────────
 */

export const GUARD = {
  /** ページを開いてから送るまでの最短（人が全項目を答えるのに 20 秒未満はまずあり得ない） */
  minFillMs: 20_000,
  /** 合い札の有効期間 */
  tokenTtlMs: 24 * 60 * 60_000,
  /** 同じメールアドレスの2件目を捨てる時間 */
  duplicateMs: 10 * 60_000,
  /** 同じメールアドレスの 24 時間の上限 */
  maxPerDay: 3,
};

export const BLOCKED_MAIL_DOMAINS = new Set([
  'example.com', 'example.net', 'example.org', 'example.jp', 'test.com', 'test.jp', 'invalid', 'localhost',
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', '10minutemail.com', 'tempmail.com', 'temp-mail.org', 'yopmail.com',
  'trashmail.com', 'sharklasers.com', 'getnada.com', 'dispostable.com', 'maildrop.cc', 'fakeinbox.com', 'throwawaymail.com',
]);

const MAIL_RE = /^([A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+)@([A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+)$/;

/** 記入欄に URL や HTML を入れる迷惑送信が多いので止める */
export const SPAM_RE = /(https?:\/\/|www\.|<\s*\/?\s*[a-z][^>]*>|\[\s*url\s*=|href\s*=)/i;

/** メールアドレスの問題。'' = OK（画面の mailProblem と同じ文言） */
export const mailProblem = (value: string): string => {
  const m = MAIL_RE.exec(value);
  if (!m || value.length > 254) return 'メールアドレスの形式が正しくありません。';
  const local = m[1];
  const domain = m[2].toLowerCase();
  if (local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return 'メールアドレスの形式が正しくありません。';
  if (!/\.[a-z]{2,}$/.test(domain)) return 'メールアドレスの形式が正しくありません。';
  if (BLOCKED_MAIL_DOMAINS.has(domain)) return 'このメールアドレスはご利用いただけません。普段お使いのメールアドレスをご入力ください。';
  return '';
};

// ---- 合い札 ----

const PURPOSE = 'before-survey-form|';
const sign = (body: string): string => createHmac('sha256', secret()).update(PURPOSE + body).digest().subarray(0, 16).toString('base64url');

/** 合い札を作る（ページを開いたとき） */
export const issueFormToken = (now = Date.now()): string => {
  const body = Buffer.from(JSON.stringify({ iat: now }), 'utf8').toString('base64url');
  return `${body}.${sign(body)}`;
};

export type TokenCheck = { ok: true; issuedAt: number } | { ok: false; reason: 'missing' | 'invalid' };

export const verifyFormToken = (token: unknown): TokenCheck => {
  if (typeof token !== 'string' || token === '') return { ok: false, reason: 'missing' };
  const [body, mac, extra] = token.split('.');
  if (!body || !mac || extra !== undefined) return { ok: false, reason: 'invalid' };
  const a = Buffer.from(mac, 'utf8');
  const b = Buffer.from(sign(body), 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, reason: 'invalid' };
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as { iat?: unknown };
    return typeof parsed.iat === 'number' && Number.isFinite(parsed.iat) ? { ok: true, issuedAt: parsed.iat } : { ok: false, reason: 'invalid' };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
};

// ---- 同じメールアドレスの記録（② の中。⚠️ 再起動で消える。DB の今日の件数と併せて見る） ----

const sentByMail = new Map<string, number[]>();

const recentOf = (mail: string, now: number): number[] =>
  (sentByMail.get(mail) ?? []).filter((t) => now - t < GUARD.tokenTtlMs);

/** 受け付けたことを記録する（保存できたあと） */
export const rememberSent = (mail: string, now = Date.now()): void => {
  const list = [...recentOf(mail, now), now];
  sentByMail.set(mail, list);
  // ⚠️ 記録が増え続けないよう、ときどき古いものを捨てる
  if (sentByMail.size > 5000) for (const [key] of sentByMail) if (recentOf(key, now).length === 0) sentByMail.delete(key);
};

/** テスト用：記録を消す */
export const resetSentLog = (): void => sentByMail.clear();

/**
 * 判定の結果。
 *   silent … ボットとみなす（保存もメールもせず、成功したように返す）
 *   reject … お客様に理由を返す（400）
 */
export type GuardResult =
  | { action: 'pass' }
  | { action: 'silent'; reason: string }
  | { action: 'reject'; reason: string; message: string };

const todayJst = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).replace(/-/g, '/');

/**
 * 送信を確かめる。answers は entry.ts で整えたあとの値（メールは小文字・空白なし）。
 * ⚠️ 必須の未入力は entry.ts が先に確かめる。
 */
export const guardBeforeSurvey = async (
  body: Record<string, unknown>,
  answers: Record<string, string>,
  now = Date.now(),
): Promise<GuardResult> => {
  // 1) おとり欄
  if (typeof body.website_url === 'string' && body.website_url.trim() !== '') return { action: 'silent', reason: 'honeypot' };
  // 2) 合い札（ページを開いた証明）
  const token = verifyFormToken(body.form_token);
  if (!token.ok) return { action: 'silent', reason: `token_${token.reason}` };
  const elapsed = now - token.issuedAt;
  if (elapsed < GUARD.minFillMs) {
    return { action: 'reject', reason: 'too_fast', message: '送信が早すぎます。入力内容をご確認のうえ、数秒おいてからもう一度ボタンを押してください。' };
  }
  if (elapsed > GUARD.tokenTtlMs) {
    return { action: 'reject', reason: 'token_expired', message: 'ページを開いてから時間がたちすぎました。お手数ですが、ページを開き直してからご回答ください。' };
  }
  // 3) メールアドレス
  const mail = answers.emailAddress;
  const problem = mailProblem(mail);
  if (problem !== '') return { action: 'reject', reason: 'mail', message: problem };
  // 4) 記入欄の URL・HTML
  const spam = Object.entries(answers).find(([key, value]) => key !== 'emailAddress' && SPAM_RE.test(value));
  if (spam) return { action: 'reject', reason: `spam_${spam[0]}`, message: 'URL や HTML タグは入力できません。' };
  // 5) 同じメールアドレス
  const recent = recentOf(mail, now);
  if (recent.some((t) => now - t < GUARD.duplicateMs)) return { action: 'silent', reason: 'duplicate' };
  const rows = await query<RowDataPacket>(
    'SELECT COUNT(*) AS n FROM before_survey WHERE dateStr = ? AND emailAddress = ?',
    [todayJst(), mail],
  );
  const today = Number(rows[0]?.n ?? 0);
  if (Math.max(recent.length, today) >= GUARD.maxPerDay) {
    return { action: 'reject', reason: 'per_day', message: '本日の送信回数の上限に達しました。お急ぎの場合はお電話でお問い合わせください。' };
  }
  return { action: 'pass' };
};
