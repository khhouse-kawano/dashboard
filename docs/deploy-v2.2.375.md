# デプロイ手順 v2.2.375　Nexus の API を「② で発行した鍵（Bearer）」で認証する

⚠️ v2.2.374 のあと（v2.2.375 のブランチは v2.2.374（未マージ）から切ってある。**v2.2.374 → v2.2.375 の順にマージ**）。
- ② の `GET /api/nexus`（v2.2.374 で ① の index.php を移したもの）の認証を、**② の CLI で発行した鍵**に変えた。Nexus は `Authorization: Bearer nxk_…` を付けて送る。
- 鍵は 256bit の乱数。表 `nexus_api_key` には SHA-256 のハッシュだけを残す（表示は発行時の1回だけ）。1つの鍵で1つの表（scope：nexus／staff／master）。既定は無期限で、止めるときは `--revoke`。
- v2.2.374 の環境変数の鍵（`NEXUS_API_KEY_*`。index.php と同じ固定の値）と、Bearer の無い生の値は**廃止**。
- 画面の変更はない。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・表 `nexus_api_key`（新規）・テーブル定義書1つ | ① DB `backend/scripts/sql/2026-12-10_update_log_2.2.375.sql` |
| 2 | `/api/nexus` の認証・鍵の CLI `issueNexusKey.ts`・環境変数 `NEXUS_API_KEY_*` の削除・分析DB に写さない表に追加 | ② VPS `backend-express/src/features/nexusApi.ts`・`cli/issueNexusKey.ts`・`config/env.ts`・`app.ts`・`analytics/maskRules.ts`・`maskPolicy.ts`・`docker-compose.prod.yml` |
| 3 | 版の表示 2.2.375 | ① 画面 `frontend`（version.ts だけ） |
| ― | ① PHP・許可リスト・業務ガイド | **変更なし**（/api/nexus は ① を通らない） |

## 順序
```
（v2.2.374 の手順のうち、手順3「.env.prod に NEXUS_API_KEY_* を足す」は飛ばしてよい。ほかは v2.2.374 の手順書どおり）
1. GitHub で v2.2.375 を production へマージ（PR）
2. ① SQL：2026-12-10_update_log_2.2.375.sql   ← 1回だけ。② より先（② が nexus_api_key を読むため）
3. ② VPS：コードを取る → express-api を作り直す
4. ② VPS：鍵を発行する（CLI）
5. 鍵を Nexus の担当者にパスワード管理ツールで渡す → Nexus 側で送り先とヘッダーを変える
6. ① 画面：ビルドして上げる（版の表示だけ。v2.2.374 と一緒に上げてよい）
7. （Nexus が動いたのを確かめてから）① の index.php を消す
```

### 手順2　【① SQL】
```bash
mysql < 2026-12-10_update_log_2.2.375.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW COLUMNS FROM nexus_api_key;
```

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
dcp build express-api
dcp up -d express-api
```
- v2.2.374 で `.env.prod` に `NEXUS_API_KEY_*` を足していたら、消してよい（もう読まない）。

### 手順4　【② VPS】鍵の発行
Nexus が使う表の分だけ発行する（例：顧客DB と担当営業）：
```bash
dcp exec express-api node dist/cli/issueNexusKey.js --scope master --label "Nexus 本番"
dcp exec express-api node dist/cli/issueNexusKey.js --scope staff --label "Nexus 本番"
```
- scope：`master`＝master_data（注文の顧客DB）／`staff`＝staff_list（担当営業）／`nexus`＝表 nexus（2025年7月の顧客の写し。使っていなければ発行しない）
- 表示された `nxk_…` は**この1回しか出ない**。控え忘れたら発行し直す（古い鍵は `--revoke`）。
- 期限を付けるときは `--days 365`（既定は無期限）。
- 一覧：`dcp exec express-api node dist/cli/issueNexusKey.js --list`（鍵そのものは出ない。先頭・用途・最後に使った日時）
- 無効化：`dcp exec express-api node dist/cli/issueNexusKey.js --revoke <id>`

### 手順5　Nexus 側に渡す内容
- 送り先：`GET https://api.khg-marketing.info/api/nexus?列名=値…`（今は ① の index.php）
- ヘッダー：`Authorization: Bearer <手順4 の鍵>`（⚠️ Bearer が無い・URL の `?key=` では受けない）
- 鍵ごとに返す表が決まる（master の鍵 → 顧客DB、staff の鍵 → 担当営業）。
- 絞り込み・返す形は v2.2.374 と同じ（どの列でも `?列名=値`。行の配列・値は文字列）。1分に60回まで。
- ⚠️ 鍵はチャット・メールに貼らず、パスワード管理ツールで渡す。

### 手順6　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる。

## 終わったら（動作確認）
1. 【②】`curl -s -o /dev/null -w "%{http_code}" https://api.khg-marketing.info/api/nexus` → **401**（鍵なし）。
2. 【②】旧い固定の値（index.php の鍵）を `Authorization` に付けても **401**。
3. 【②】`curl -s -H "Authorization: Bearer <鍵>" "https://api.khg-marketing.info/api/nexus?id=1"` → 行の配列。そのあと `--list` で「最後に使った」が入っている。
4. 【① 画面】版の表示が 2.2.375。

## 確かめたこと（ローカル）
- `bk/nexus375.cjs`（**② の /api/nexus と CLI。21 項目すべて OK**）
  - CLI：3つの scope で発行（`nxk_` ＋ 43文字）・scope 違い／label なし／days が数でない は止まる・DB はハッシュだけ・一覧に鍵そのものは出ない。
  - 認証：鍵なし／Bearer の無い生の鍵／旧い固定の鍵（v2.2.374）／1文字違いの鍵 はすべて 401。
  - master の鍵 → master_data（列 196 すべて・値は文字列）、staff の鍵 → staff_list 769 行、nexus の鍵 → 表 nexus 144 行（`bearer` 小文字も可）。
  - 絞り込み（無い列は無視）・last_used_at が入る・CORS（Nexus だけ）。
  - `--days 30` で期限が入り期限内は読める・期限切れは 401（一覧で「期限切れ」）・`--revoke` で 401（ほかの鍵は読める）・二重の無効化／無い id は止まる。
  - テストの鍵は最後に消した。
- 型チェック（②）OK。テーブル定義書の原稿と実物の列が一致（`--check`）。
- ローカルの `docker-compose.yml` からダミーの鍵を消し、`express-api` を作り直して確かめた。

## 決めたこと・判断したこと（2026-12-10）
- 1つの鍵で1つの表（利用者 OK）。Nexus 側はヘッダーと URL を変えるだけで済む。
- 既定は無期限、止めるのは `--revoke`（利用者 OK）。期限で突然 Nexus が止まらないように。
- 表 nexus は今までどおり読めるまま残す（鍵を発行しなければ誰も読めない）。
- 鍵の照合はハッシュの一意索引で1件引く（分析 API の `apiKeyAuth.ts` と同じ。`hashApiKey` を共用）。理由は返さず 401 だけ（ログに残す）。
- 発行は画面ではなく VPS の CLI だけ（鍵を画面・通信に出さないため。利用者の指示「VPS 内で発行」）。

## 次の版でやること
- Nexus が ② に移ったのを確かめたら、① の index.php を消す。

## 学ぶべき知識（この版の作業から）
### Docker
1. compose の `environment:` を変えたら `docker compose up -d express-api` で作り直す（restart では環境変数が変わらない）。
2. 鍵の発行のような一度きりの作業は `dcp exec express-api node dist/cli/….js` で、動いているコンテナの DB の設定のまま行う。
3. 秘密の値は環境変数よりも「DB にハッシュだけ」のほうが、止める・増やすが再起動なしでできる。

### Linux
1. `randomBytes(32).toString('base64url')` の鍵は記号が `-` と `_` だけで、シェルやヘッダーに貼っても壊れにくい。
2. `sha256sum` と同じ SHA-256 の16進64文字を `CHAR(64)` の一意索引で持つ。
3. MariaDB の `-B` の出力では、タブは文字の `\t` になる（定義書の `--check` 用の TSV で一度つまずいた）。

### Express
1. `Authorization: Bearer <鍵>` は正規表現 `/^Bearer\s+(\S+)$/i` で取り出し、頭の印（`nxk_`）が無ければ DB を引かずに 401。
2. 認証の失敗は理由（無い・期限切れ・無効）を返さず 401 だけにする（総当たりのヒントを与えない）。理由はログに。
3. last_used_at の更新は待たずに投げ、失敗しても応答は止めない（棚卸し用の記録のために業務を止めない）。

### SQL
1. 有効な鍵の条件 `revoked_at IS NULL AND (expires_at IS NULL OR expires_at > ?)` を SQL に入れ、アプリで日時を比べない。
2. 無効化は `UPDATE … WHERE id = ? AND revoked_at IS NULL` の affectedRows で「無かった／もう無効」を判定する。
3. 秘密を持つ表は分析DB の写さない表（EXCLUDED_TABLES）に入れる。

### React
1. 画面を変えない版でも version.ts は上げる（版の表示と update_log をそろえる）。
2. 鍵を発行する画面を作らないのは、ブラウザに秘密を出さないため（今回は CLI だけ）。
3. 画面から呼ばない API（機械向け）は、① の許可リスト・GET_ALLOWED_REQUESTS に入れない。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 何か |
|---|---|---|
| backend-express/src/features/ | nexusApi.ts | `keyOf`（Bearer の鍵をハッシュで照合）・`NEXUS_KEY_PREFIX`・`NEXUS_SCOPES`・`isNexusScope`・`jstNow`・last_used_at |
| backend-express/src/cli/ | **issueNexusKey.ts**（新規） | 発行 `issue`・一覧 `list`・無効化 `revoke` |
| backend-express/src/config/ | env.ts | `nexusApiKeys` を削除 |
| backend-express/src/ | app.ts | コメント |
| backend-express/src/features/analytics/ | maskRules.ts・maskPolicy.ts | `nexus_api_key` を写さない |
| backend-express/docs/ | analytics-mask-policy.md | 生成物の更新 |
| / | docker-compose.yml・docker-compose.prod.yml | `NEXUS_API_KEY_*` を削除 |
| frontend/src/utils/ | version.ts | 2.2.375 |
| backend/scripts/tabledef/tables/ | **nexus_api_key.md**（新規） | 定義書 |
| backend/scripts/sql/ | 2026-12-10_update_log_2.2.375.sql（新規） | update_log・表・定義書 |

## 業務ガイド・テーブル定義書
- 業務ガイド：画面を変えていないので変更なし。
- テーブル定義書：`nexus_api_key`（新規）。

## 変更したコード（レビュー用）
### backend-express/src/features/nexusApi.ts（全文）
```ts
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
```

### backend-express/src/cli/issueNexusKey.ts（新規）
```ts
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
```

### 差分（env.ts・app.ts・maskRules.ts・docker-compose.yml・docker-compose.prod.yml）
```diff
diff --git a/backend-express/src/app.ts b/backend-express/src/app.ts
index e68a6c281..3d9d45a40 100644
--- a/backend-express/src/app.ts
+++ b/backend-express/src/app.ts
@@ -88,7 +88,7 @@ export const createApp = (): BuiltApp => {
   // ---------------------------------------------------------------
   // 1-5. Nexus に顧客・担当営業を渡す API（v2.2.374。GET /api/nexus。① の index.php を移したもの）
   //
-  //   ⚠️ 鍵（Authorization。NEXUS_API_KEY_*）で読む表が決まる。⚠️ 全体の CORS より前に置く（CORS は Nexus のオリジンだけ）。
+  //   ⚠️ 鍵（Authorization: Bearer。表 nexus_api_key・cli/issueNexusKey.ts で発行。v2.2.375〜）で読む表が決まる。⚠️ 全体の CORS より前に置く（CORS は Nexus のオリジンだけ）。
   //   ⚠️ このパス以外は素通しする（features/nexusApi.ts）。
   // ---------------------------------------------------------------
   app.use(createNexusApiRouter());
diff --git a/backend-express/src/config/env.ts b/backend-express/src/config/env.ts
index e0472cf8f..0a7db70dc 100644
--- a/backend-express/src/config/env.ts
+++ b/backend-express/src/config/env.ts
@@ -291,18 +291,9 @@ export const env = {
   kaeruPropertyApiKey: (process.env.KAERU_PROPERTY_API_KEY ?? '').trim(),
 
   /**
-   * Nexus に顧客・担当営業を渡す API（GET /api/nexus。v2.2.374。features/nexusApi.ts。① の index.php を移したもの）の鍵。
-   *
-   * ⚠️ 鍵ごとに読む表が決まる（nexus・staff_list・master_data）。値は index.php と同じものを入れる（Nexus 側は URL を変えるだけ）。
-   * ⚠️ **未設定の鍵の表は読めない**（素通しにしない）。⚠️ requireEnv にはしない（他の機能まで止めないため）。
-   * ⚠️ 設定先は ② VPS の .env.prod のみ。⚠️ **リポジトリに書かないこと。** ⚠️ docker-compose.prod.yml の environment: にも書く。
+   * Nexus に顧客・担当営業を渡す API（GET /api/nexus。features/nexusApi.ts）を、Nexus の画面から読むときに CORS を許すオリジン（カンマ区切り。既定 https://nexus.kh-group.jp）。
+   * ⚠️ 鍵は環境変数ではなく表 nexus_api_key（v2.2.375〜。cli/issueNexusKey.ts で発行）。
    */
-  nexusApiKeys: {
-    nexus: (process.env.NEXUS_API_KEY_NEXUS ?? '').trim(),
-    staff: (process.env.NEXUS_API_KEY_STAFF ?? '').trim(),
-    master: (process.env.NEXUS_API_KEY_MASTER ?? '').trim(),
-  },
-  /** Nexus の画面から読むときに CORS を許すオリジン（カンマ区切り。既定 https://nexus.kh-group.jp） */
   nexusApiOrigins: (process.env.NEXUS_API_ORIGINS ?? 'https://nexus.kh-group.jp')
     .split(',')
     .map((s) => s.trim())
diff --git a/backend-express/src/features/analytics/maskRules.ts b/backend-express/src/features/analytics/maskRules.ts
index 708f7a22d..015ce13ff 100644
--- a/backend-express/src/features/analytics/maskRules.ts
+++ b/backend-express/src/features/analytics/maskRules.ts
@@ -41,6 +41,7 @@ export const BACKUP_TABLE_RE = /(_bk|backup|_old|_import$|_349$|^zz\d+_)/;
 export const EXCLUDED_TABLES: Readonly<Record<string, string>> = {
   api_credential: '外部APIの資格情報（暗号文）',
   analysis_api_key: '分析APIのキー',
+  nexus_api_key: 'Nexus の API の鍵（ハッシュ）',
   analysis_query_log: '分析APIの監査ログ（誰が何を引いたか）',
   analysis_report: 'Claude の分析レポート（本文に集計値・名前が入る）',
   analysis_report_view_log: 'レポートの閲覧記録（社員の行動）',
diff --git a/docker-compose.prod.yml b/docker-compose.prod.yml
index a688acbfe..ed2323632 100644
--- a/docker-compose.prod.yml
+++ b/docker-compose.prod.yml
@@ -160,13 +160,8 @@ services:
       # ⚠️ ここに書かないと .env.prod に入れても ② に届かない（v2.2.322 で書き忘れ、正しい合い言葉でも 401 になった）
       - KAERU_PROPERTY_API_KEY=${KAERU_PROPERTY_API_KEY:-}
 
-      # Nexus（https://nexus.kh-group.jp/）に顧客・担当営業を渡す API（GET /api/nexus。v2.2.374。features/nexusApi.ts）の鍵。
-      # ⚠️ 鍵ごとに読む表が決まる（NEXUS：表 nexus／STAFF：staff_list／MASTER：master_data）。値は ① の index.php と同じもの。
-      # ⚠️ 未設定の鍵の表は読めない（401）。⚠️ 値は .env.prod にのみ書くこと。**リポジトリには書かない。**
-      - NEXUS_API_KEY_NEXUS=${NEXUS_API_KEY_NEXUS:-}
-      - NEXUS_API_KEY_STAFF=${NEXUS_API_KEY_STAFF:-}
-      - NEXUS_API_KEY_MASTER=${NEXUS_API_KEY_MASTER:-}
-      # CORS を許すオリジン（カンマ区切り。省略時 https://nexus.kh-group.jp）
+      # Nexus（https://nexus.kh-group.jp/）に顧客・担当営業を渡す API（GET /api/nexus。features/nexusApi.ts）で CORS を許すオリジン（カンマ区切り。省略時 https://nexus.kh-group.jp）。
+      # ⚠️ 鍵は環境変数ではない（v2.2.375〜。表 nexus_api_key に ② の CLI issueNexusKey.ts で発行）
       - NEXUS_API_ORIGINS=${NEXUS_API_ORIGINS:-https://nexus.kh-group.jp}
 
       # HOTLEAD の API の認証情報（v2.2.267。② が30分ごとに追客情報を取り込む）。KH と DJH（_2）。
diff --git a/docker-compose.yml b/docker-compose.yml
index ee38bc39e..491b0cb73 100644
--- a/docker-compose.yml
+++ b/docker-compose.yml
@@ -90,10 +90,6 @@ services:
       - TRACKING_EXPORT_KEYS=localtest-tracking-export-key-000001,localtest-tracking-export-key-000002
       # かえるホームの物件を渡す API の合い言葉。⚠️ 開発用のダミー値（32文字以上）。本番の値は ② VPS の .env.prod にのみ書く（v2.2.322）
       - KAERU_PROPERTY_API_KEY=localtest-kaeru-property-api-key-0001
-      # Nexus に顧客・担当営業を渡す API の鍵（v2.2.374）。⚠️ 開発用のダミー値。本番の値は ② VPS の .env.prod にのみ書く
-      - NEXUS_API_KEY_NEXUS=localtest-nexus
-      - NEXUS_API_KEY_STAFF=localtest-nexus-staff
-      - NEXUS_API_KEY_MASTER=localtest-nexus-master
       # Google 広告の MCC と広告アカウント（v2.2.361。秘密の値ではない。本番は ② VPS の .env.prod）。⚠️ 鍵が無ければ取り込みをしない
       - GOOGLE_ADS_LOGIN_CUSTOMER_ID=4257187654
       - GOOGLE_ADS_ACCOUNTS=kh:5328991468,khf:9435314784,nagomi:9685918803,jh:1074877394,djh:5586527462,2l:3625423582,pg:4951845723
```

### backend/scripts/sql/2026-12-10_update_log_2.2.375.sql（先頭。末尾は定義書の SQL）
```sql
-- =====================================================================
-- v2.2.375 Nexus の API（GET /api/nexus）を、② で発行した鍵（Bearer）で認証する ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- ⚠️ 鍵は ② の CLI（src/cli/issueNexusKey.ts）で発行する。この SQL では入れない。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.375', '2026-12-10', 'Nexus に顧客・担当営業を渡す仕組みの認証を、発行した鍵で行うように変えました（画面の変更はありません）。');

-- ---------------------------------------------------------------
-- Nexus の API の鍵（② features/nexusApi.ts。発行・一覧・無効化は ② の CLI issueNexusKey.ts）
-- ⚠️ 鍵そのものは入れない（SHA-256 のハッシュだけ）。⚠️ 分析DB には写さない（analytics/maskRules.ts の EXCLUDED_TABLES）
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nexus_api_key (
    id            INT          NOT NULL AUTO_INCREMENT,
    label         VARCHAR(100) NOT NULL COMMENT '用途（例 Nexus 本番）',
    scope         VARCHAR(20)  NOT NULL COMMENT '読める表（nexus／staff／master）',
    key_hash      CHAR(64)     NOT NULL COMMENT '鍵の SHA-256（16進）。鍵そのものは残さない',
    key_prefix    VARCHAR(20)  NOT NULL COMMENT '鍵の先頭（見分ける用。例 nxk_AbCdEf）',
    created_at    DATETIME     NOT NULL COMMENT '発行した日時（日本時間）',
    expires_at    DATETIME     NULL     COMMENT '有効期限（日本時間）。NULL は無期限',
    revoked_at    DATETIME     NULL     COMMENT '無効にした日時（日本時間）。NULL は有効',
    last_used_at  DATETIME     NULL     COMMENT '最後に使われた日時（日本時間）',
    PRIMARY KEY (id),
    UNIQUE KEY uq_nexus_api_key_hash (key_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Nexus の API の鍵（v2.2.375）';
```
