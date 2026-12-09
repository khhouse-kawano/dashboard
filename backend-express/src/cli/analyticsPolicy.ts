/**
 * 分析DB に写す列の定義（features/analytics/maskPolicy.ts）と、その一覧表（backend/scripts/analytics/mask-policy.md）を作り直す（v2.2.370）。
 *
 * ⚠️ 開発用の道具。ローカルの DB（本番の日次バックアップを戻したもの）の列の一覧を読み、maskRules.ts のルールで決める。
 *   ⚠️ information_schema を読むので ① では動かない（ローカル専用）。
 * ⚠️ 本番に列が増えたら：バックアップをローカルに戻す → これを流す → 差分を目で確かめる → コミット。
 *
 * 使い方（ローカル）：
 *   MSYS_NO_PATHCONV=1 docker exec dashboard-express-api-1 npx tsx src/cli/analyticsPolicy.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env';
import { closePool, query } from '../db/pool';
import { SCAN_SKIP_RE, decide, excludedTableReason, type Method } from '../features/analytics/maskRules';

interface ColumnRow extends RowDataPacket { t: string; c: string; cm: string | null; ty: string }
interface TableRow extends RowDataPacket { t: string; cm: string | null }

const POLICY_FILE = path.resolve(__dirname, '../features/analytics/maskPolicy.ts');
// ⚠️ コンテナの中では /app が backend-express。リポジトリ直下の backend/ は見えないので、doc は backend-express/ の中に書く
const DOC_FILE = path.resolve(__dirname, '../../docs/analytics-mask-policy.md');

const LABEL: Record<Method, string> = { keep: 'そのまま', drop: '写さない', pseudo: '代理キー', area: '市区町村まで', urlpath: 'URLの?以降を捨てる', scrub: 'メール・電話を伏せる' };

/** 値にメール・電話の形があるか（MariaDB の REGEXP。⚠️ 全角は数えない。全角は作り直しのときの scrub が拾う） */
const EMAIL_SQL = "'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\\\.[A-Za-z]{2,}'";
const PHONE_SQL = "'(^|[^0-9])(0[789]0-?[0-9]{4}-?[0-9]{4}|0[0-9]{1,4}-[0-9]{1,4}-[0-9]{4})([^0-9]|$)'";
/** これ以上あれば写さない（列そのものが連絡先・記録）。下ならその部分だけ伏せる */
const DROP_HITS = 20;
const DROP_RATIO = 0.01;

const main = async (): Promise<void> => {
  const tables = await query<TableRow>(
    "SELECT table_name AS t, table_comment AS cm FROM information_schema.tables WHERE table_schema = ? AND table_type = 'BASE TABLE' ORDER BY table_name",
    [env.db.database]
  );
  const columns = await query<ColumnRow>(
    'SELECT table_name AS t, column_name AS c, column_comment AS cm, data_type AS ty FROM information_schema.columns WHERE table_schema = ? ORDER BY table_name, ordinal_position',
    [env.db.database]
  );

  const excluded: [string, string][] = [];
  const policy = new Map<string, { c: string; method: Method; reason: string; cm: string }[]>();
  for (const t of tables) {
    const why = excludedTableReason(t.t);
    if (why) { excluded.push([t.t, why]); continue; }
    policy.set(t.t, []);
  }
  for (const col of columns) {
    const list = policy.get(col.t);
    if (!list) continue;
    const d = decide(col.t, col.c);
    list.push({ c: col.c, method: d.method, reason: d.reason, cm: (col.cm ?? '').replace(/\s+/g, ' ') });
  }

  // 値を調べる：keep・scrub の文字の列にメール・電話の形があれば、多ければ drop、まれなら scrub
  const escId = (s: string): string => `\`${s.replace(/\`/g, '\`\`')}\``;
  const typeOf = new Map(columns.map((c) => [`${c.t}.${c.c}`, c.ty]));
  for (const [t, cols] of policy) {
    const targets = cols.filter((x) => x.method === 'keep' && /char|text/i.test(typeOf.get(`${t}.${x.c}`) ?? '') && !SCAN_SKIP_RE.test(x.c));
    if (targets.length === 0) continue;
    const parts = targets.flatMap((x, i) => [
      `SUM(${escId(x.c)} IS NOT NULL AND ${escId(x.c)} <> '') AS n${i}`,
      `SUM(${escId(x.c)} REGEXP ${EMAIL_SQL} OR ${escId(x.c)} REGEXP ${PHONE_SQL}) AS h${i}`,
    ]);
    const [row] = await query<RowDataPacket>(`SELECT ${parts.join(', ')} FROM ${escId(t)}`);
    targets.forEach((x, i) => {
      const hits = Number(row?.[`h${i}`] ?? 0);
      const filled = Number(row?.[`n${i}`] ?? 0);
      if (hits === 0) return;
      if (hits >= DROP_HITS || hits / Math.max(filled, 1) >= DROP_RATIO) {
        x.method = 'drop';
        x.reason = `値にメール・電話が多く入っていた（${hits}件／${filled}件）`;
      } else {
        x.method = 'scrub';
        x.reason = `値にメール・電話がまれに入っていた（${hits}件）→ その部分を伏せる`;
      }
    });
  }

  const q = (s: string): string => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  const lines: string[] = [];
  lines.push('/* eslint-disable */');
  lines.push('/**');
  lines.push(' * ⚠️⚠️ 生成物。手で直さない。src/cli/analyticsPolicy.ts が maskRules.ts のルールで作る（v2.2.370）。');
  lines.push(' * 分析DB に写すテーブルと列の扱い。⚠️ ここに無い列・テーブルは写さない（作り直しのたびに「未分類」として知らせる）。');
  lines.push(' */');
  lines.push("import type { Method } from './maskRules';");
  lines.push('');
  lines.push('/** 丸ごと写さないテーブルと理由 */');
  lines.push('export const EXCLUDED_TABLE_LIST: Readonly<Record<string, string>> = {');
  for (const [t, why] of excluded) lines.push(`  ${q(t)}: ${q(why)},`);
  lines.push('};');
  lines.push('');
  lines.push('/** 写すテーブル → 列 → 扱い（列の並びは本番と同じ） */');
  lines.push('export const MASK_POLICY: Readonly<Record<string, Readonly<Record<string, Method>>>> = {');
  for (const [t, cols] of policy) {
    lines.push(`  ${q(t)}: {`);
    for (const col of cols) lines.push(`    ${q(col.c)}: ${q(col.method)},${col.method === 'keep' ? '' : ` // ${col.reason}`}`);
    lines.push('  },');
  }
  lines.push('};');
  writeFileSync(POLICY_FILE, lines.join('\n') + '\n');

  const md: string[] = [];
  md.push('# 分析DB に写す列（マスクの定義）');
  md.push('');
  md.push('⚠️ 生成物（`backend-express/src/cli/analyticsPolicy.ts`）。ルールは `backend-express/src/features/analytics/maskRules.ts`。v2.2.370〜。');
  md.push('');
  const count = (m: Method): number => [...policy.values()].reduce((n, cols) => n + cols.filter((x) => x.method === m).length, 0);
  md.push(`- 写すテーブル ${policy.size}・写さないテーブル ${excluded.length}`);
  md.push(`- 列：そのまま ${count('keep')}・写さない ${count('drop')}・代理キー ${count('pseudo')}・市区町村まで ${count('area')}・URLの?以降を捨てる ${count('urlpath')}・メール電話を伏せる ${count('scrub')}`);
  md.push('- ⚠️ お客様の情報が入るテーブルの「そのまま」の文字の列も、作り直しのときにメール・電話を伏せる（ID・キー・URL は除く）');
  md.push('');
  md.push('## 写さないテーブル');
  md.push('| テーブル | 理由 |');
  md.push('|---|---|');
  for (const [t, why] of excluded) md.push(`| ${t} | ${why} |`);
  md.push('');
  md.push('## 写すテーブルで、そのまま写さない列');
  md.push('| テーブル | 列 | 扱い | 理由 | 列の説明（DB のコメント） |');
  md.push('|---|---|---|---|---|');
  for (const [t, cols] of policy) for (const col of cols) if (col.method !== 'keep') md.push(`| ${t} | ${col.c} | ${LABEL[col.method]} | ${col.reason} | ${col.cm.replace(/\|/g, '／').slice(0, 60)} |`);
  mkdirSync(path.dirname(DOC_FILE), { recursive: true });
  writeFileSync(DOC_FILE, md.join('\n') + '\n');

  console.log(`写すテーブル ${policy.size}・写さないテーブル ${excluded.length}・keep ${count('keep')} drop ${count('drop')} pseudo ${count('pseudo')} area ${count('area')} urlpath ${count('urlpath')} scrub ${count('scrub')}`);
};

main()
  .catch((error: unknown) => { console.error(error); process.exitCode = 1; })
  .finally(() => { void closePool(); });
