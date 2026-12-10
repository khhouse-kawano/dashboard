/**
 * v2.2.375 Nexus の API（GET /api/nexus。features/nexusApi.ts）の鍵を発行・一覧・無効化する。
 *
 * 使い方
 *   本番（② VPS。dist にビルド済み）:
 *     dcp exec express-api node dist/cli/issueNexusKey.js --scope master --label "Nexus 本番"            … 発行（無期限）
 *     dcp exec express-api node dist/cli/issueNexusKey.js --scope staff --label "Nexus 本番" --days 365  … 発行（365日）
 *     dcp exec express-api node dist/cli/issueNexusKey.js --list                                         … 一覧
 *     dcp exec express-api node dist/cli/issueNexusKey.js --revoke 3                                     … 無効化（id は一覧の左）
 *   ローカル開発（tsx で直接）:
 *     docker exec dashboard-express-api-1 npx tsx src/cli/issueNexusKey.ts --scope master --label "検証用"
 *
 * ─────────────────────────────────────────────
 * ⚠️ scope は読める表：nexus（表 nexus）／staff（staff_list）／master（master_data）。1つの鍵で1つの表（2026-12-10 利用者の判断）。
 * ⚠️ 鍵は 256bit の乱数（base64url）に nxk_ を付けたもの。**表示はこの実行の1回だけ**。DB にはハッシュしか残らないので、控え忘れたら発行し直す。
 * ⚠️ 既定は無期限（期限で突然 Nexus が止まらないように。2026-12-10 利用者の判断）。止めるときは --revoke。
 * ⚠️ 鍵はチャット・メールに貼らない。パスワード管理ツールで Nexus の担当者に渡す。
 * ⚠️ src/ の下に置くのは、本番のイメージが dist しか持たないため（issueAnalysisKey.ts と同じ）。
 * ─────────────────────────────────────────────
 */
import { randomBytes } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { closePool, execute, query } from '../db/pool';
import { hashApiKey } from '../middlewares/apiKeyAuth';
import { isNexusScope, jstNow, NEXUS_KEY_PREFIX, NEXUS_SCOPES } from '../features/nexusApi';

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

interface KeyRow extends RowDataPacket {
  id: number;
  label: string;
  scope: string;
  key_prefix: string;
  created_at: string;
  expires_at: string | null;
  revoked_at: string | null;
  last_used_at: string | null;
}

const text = (v: unknown): string => (v === null || v === undefined ? '-' : v instanceof Date ? v.toISOString().slice(0, 19).replace('T', ' ') : String(v));

const list = async (): Promise<void> => {
  const rows = await query<KeyRow>(
    'SELECT id, label, scope, key_prefix, created_at, expires_at, revoked_at, last_used_at FROM nexus_api_key ORDER BY id',
  );
  if (rows.length === 0) {
    console.log('発行した鍵はありません');
    return;
  }
  console.log('id\t状態\tscope\t鍵の先頭\t用途\t発行\t期限\t最後に使った');
  const now = jstNow();
  for (const r of rows) {
    const state = r.revoked_at !== null ? '無効' : r.expires_at !== null && text(r.expires_at) <= now ? '期限切れ' : '有効';
    console.log([r.id, state, r.scope, `${r.key_prefix}…`, r.label, text(r.created_at), text(r.expires_at), text(r.last_used_at)].join('\t'));
  }
};

const revoke = async (idText: string): Promise<void> => {
  const id = Number(idText);
  if (!Number.isInteger(id) || id <= 0) fail('--revoke に鍵の id（--list の左の数）を指定してください');
  const r = await execute('UPDATE nexus_api_key SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL', [jstNow(), id]);
  if (r.affectedRows === 0) fail(`id = ${id} の有効な鍵がありません（--list で確かめてください）`);
  console.log(`id = ${id} の鍵を無効にしました（これ以降は 401）`);
};

const issue = async (): Promise<void> => {
  const scope = arg('scope') ?? '';
  const label = (arg('label') ?? '').trim();
  const daysText = arg('days');
  if (!isNexusScope(scope)) fail(`--scope は ${Object.keys(NEXUS_SCOPES).join('・')} のどれか（読める表）`);
  if (label === '' || label.length > 100) fail('--label に用途が分かる名前を100文字以内で指定してください（例 "Nexus 本番"）');
  const days = daysText === undefined ? null : Number(daysText);
  if (days !== null && (!Number.isInteger(days) || days <= 0)) fail('--days は正の整数（省略すると無期限）');

  const secret = randomBytes(32).toString('base64url');
  const key = `${NEXUS_KEY_PREFIX}${secret}`;
  const prefix = `${NEXUS_KEY_PREFIX}${secret.slice(0, 6)}`;
  const expiresAt = days === null ? null : new Date(Date.now() + 9 * 3600e3 + days * 86_400_000).toISOString().slice(0, 19).replace('T', ' ');
  await execute(
    'INSERT INTO nexus_api_key (label, scope, key_hash, key_prefix, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
    [label, scope, hashApiKey(key), prefix, jstNow(), expiresAt],
  );

  console.log('');
  console.log('Nexus の API の鍵を発行しました。この表示は一度きりです。');
  console.log('------------------------------------------------------------');
  console.log(`  読める表 : ${NEXUS_SCOPES[scope]}（scope = ${scope}）`);
  console.log(`  用途     : ${label}`);
  console.log(`  有効期限 : ${expiresAt ?? '無期限'}`);
  console.log('');
  console.log(`  鍵       : ${key}`);
  console.log('------------------------------------------------------------');
  console.log('Nexus 側は  Authorization: Bearer <鍵>  を付けて GET https://api.khg-marketing.info/api/nexus に送ります。');
  console.log('チャットやメールに貼らず、パスワード管理ツールで渡してください。');
  console.log('');
};

const main = async (): Promise<void> => {
  if (process.argv.includes('--list')) return list();
  const revokeId = arg('revoke');
  if (revokeId !== undefined) return revoke(revokeId);
  return issue();
};

main()
  .catch((error: unknown) => {
    console.error('鍵の処理に失敗しました', error);
    process.exitCode = 1;
  })
  .finally(() => {
    void closePool();
  });
