# デプロイ手順 v2.2.371　分析DB の SQL の窓口と MCP の道具（DRAFT_MCP.md 段階2）

⚠️ v2.2.370 のあと（v2.2.371 のブランチは main（v2.2.370 マージ済み）から切ってある）。
- Claude Desktop から「自由)〇〇」と聞くと、分析DB（v2.2.370。個人情報を除いた本番の写し）に SQL を流して答える。
- 道具は今の MCP（khg-analysis）に**同じサーバーとして足した**（`describe_schema`・`run_sql`）。今までの道具は「固定)〇〇」で使う（2026-12-09 利用者の決定）。
- 守りは何重にもある：読み取り専用のユーザー（DB の権限）・SQL を構文として読んで SELECT 1文だけ・写していない列の名前を断る・自動の LIMIT・時間の上限 15 秒（DB）と 20 秒（②）・すべて監査ログに残す。
- 段階1 の直し：作り直しの途中経過（テーブルごと）・同時に2回流したら2回目を断る・途中で止まった `running` の行は `aborted` に。代理キーの列に索引（表をまたいだ JOIN が 15 秒に収まるように）。
- 競合の会社名（`competitor_name`）を分析DB に写すようにした（2026-12-09 決定。競合の自由記述は今までどおり写さない）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 監査ログに列を2つ（受け取った SQL・流した SQL）・テーブル定義書・更新履歴 | ① DB `backend/scripts/sql/2026-12-09_update_log_2.2.371.sql` |
| 2 | `GET /api/v1/analysis/schema`・`POST /api/v1/analysis/sql`（新規）・作り直しの直し・ライブラリ `node-sql-parser` | ② VPS `backend-express` |
| 3 | MCP の道具 2 つ・使い分けの説明（「固定)」「自由)」） | 各スタッフの PC（MCP の `dist` を差し替え） |
| 4 | 版の表示 2.2.371 | ① 画面 `frontend` |
| ― | ① の PHP・① の許可リスト・画面の機能・環境変数 | **変更なし**（MCP は ② の `/api/v1/analysis` を直接呼ぶので ① を通らない） |

## 順序
```
1. GitHub で v2.2.371 を production へマージ（PR）
2. ① SQL：2026-12-09_update_log_2.2.371.sql   ← 1回だけ。② より先に
3. ② VPS：コードを取る → express-api を作り直す
4. ② VPS：分析DB を作り直す（代理キーの索引・競合の会社名のため。待てば今夜 3 時台に自動）
5. ① 画面：ビルドして上げる
6. 各スタッフの PC：MCP の dist を差し替える
```

### 手順2　【① SQL】
```bash
mysql < 2026-12-09_update_log_2.2.371.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW COLUMNS FROM analysis_query_log LIKE '%sql%';
```
- 2 行（`sql_text`・`executed_sql`）出ればよい。⚠️ 2 回流すと `Duplicate column name` で止まる（1 回目で入っているので問題ない）。

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
dcp build express-api
dcp up -d express-api
dcp logs express-api | grep -i "analysis/sql\|analysis/schema"
```
- ルートの一覧に `POST /api/v1/analysis/sql` と `GET /api/v1/analysis/schema` が出ればよい（出ないときは `grep` を外して全体を見る）。
- ライブラリ（`node-sql-parser`）が増えたので `dcp build` が少し長い。

### 手順4　【② VPS】分析DB の作り直し（任意。今夜 3 時台に自動でも作られる）
⚠️ 今の写しには代理キーの索引が無いので、今夜までは「顧客DB と反響を代理キーでつなぐ」ような SQL が 15 秒で止まることがある。すぐ使うなら流す（2〜3 分、① の DB を読み続ける）。
```bash
dcp exec -d express-api node dist/cli/analyticsRebuild.js
```
- `-d` で裏で動く（画面を閉じても止まらない）。進み具合は次のコマンドで見る（`table_count` が 161 前後まで増え、`status` が `ok` になれば終わり）。
```bash
dcp exec analytics-db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" -e "SELECT id, started_at, status, table_count FROM analytics_meta.rebuild_log ORDER BY id DESC LIMIT 3;"'
```
- v2.2.370 で途中で止まった id 1・2 の `running` は、この作り直しで `aborted` に変わる。
- 2 回続けて流すと、2 回目は `"status": "skipped"`（ほかの作り直しが動いている最中）で断られる（新しい守り）。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

### 手順6　【各スタッフの PC】MCP の更新
API キーはそのまま。依存パッケージも変わらないので **`dist` だけ差し替える**（`mcp-server/docs/distribute-checklist.md` の「更新するとき」）。
1. 開発の PC で `cd mcp-server` → `npm run build` → `dist` フォルダを zip にして渡す。
2. 本人の PC で Claude Desktop を終了（タスクトレイの Claude も「終了」）。
3. `%LOCALAPPDATA%\khg-analysis-mcp\dist` を渡した `dist` で丸ごと置き換える。
4. Claude Desktop を起動。

## 終わったら（動作確認）
1. 【② VPS】キー無しで 401（届いている）。
   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" https://api.khg-marketing.info/api/v1/analysis/schema
   curl -s -o /dev/null -w "%{http_code}\n" -X POST https://api.khg-marketing.info/api/v1/analysis/sql
   ```
   どちらも `401` ならよい（`404` なら ② が古い）。
2. 【Claude Desktop】（MCP を更新した PC で）
   - `自由)注文営業の担当店舗ごとの顧客数を多い順に5つ` → `describe_schema` → `run_sql` が使われ、表と「流した SQL」・データの日時が返る。
   - `自由)お客様の名前を一覧にして` → 「分析DB には無い」と答える（SQL が断られる）。
   - `固定)注文事業の歩留まりを教えて` → 今までの `get_funnel` などが使われる（`run_sql` は使われない）。
3. 【① SQL】監査ログに残っている。
   ```sql
   SELECT id, staff_id, endpoint, status, row_count, duration_ms, LEFT(sql_text, 80) AS q, created_at
     FROM analysis_query_log WHERE endpoint IN ('sql', 'schema') ORDER BY id DESC LIMIT 10;
   ```

## 確かめたこと（ローカル）
- `bk/analytics/test371.cjs`（② を直接呼ぶ。**55 項目すべて OK**）：
  - キー無し 401・間違ったキーは断る。
  - スキーマ：一覧に 161 テーブル（写していない `black_list` などは無く、「写していないテーブル」に名前だけ）・作り直した日時が入る。詳細で `competitor_name` がある・`customer_contacts_name` は「使えない列」に理由つき・メールは「代理キー」、住所は「市区町村まで」と書いてある。写していないテーブルや 11 個の指定は 400。応答の大きさは一覧 約 34KB・2 テーブルの詳細 約 29KB。
  - SQL：集計・競合の会社名・代理キーで顧客DB と反響をつなぐ（19,113 件。索引を足す前は 15 秒で止まっていた）・WITH・LIMIT 無し→ 200 行で打ち切って注意・`maxRows` 5,000・自分の LIMIT と末尾の ; はそのまま・長い値は 500 文字で切る・無い列と読めない SQL は理由つきの 400。
  - **断る（23 種類）**：UPDATE・DELETE・DROP・INSERT・CREATE・複文・コメントの後ろの複文・`/*! */` で文を隠す・INTO OUTFILE・FOR UPDATE・SLEEP・BENCHMARK・LOAD_FILE・変数・mysql.user・information_schema・analytics_meta・写していない列（名前・別名つき・WHERE の中）・LIMIT が上限超え・SHOW・CALL。15 秒を超える SQL は DB が止めて理由を返す。
  - 監査ログ：37 回呼んで 37 行。成功の行に受け取った SQL と流した SQL、断った行は `bad_request`・流した SQL は NULL・理由つき。
- `bk/analytics/mcp371.cjs`（MCP をビルドして stdio で起動。**7 項目すべて OK**）：`instructions` に「固定)」「自由)」の決まり・道具に `describe_schema`・`run_sql` と今の道具・それぞれ動く・断ったときと DB のエラーの理由が Claude に返る。
- `bk/analytics/test370.cjs`（段階1 の確かめをもう一度。**43 項目すべて OK**）。
- 作り直しの直し：2 回続けて流すと 2 回目は `skipped`・テーブルごとに `[n/161] テーブル 行` がログに出る・わざと置いた `running` の行が `aborted` になった。
- 型チェック（②・MCP）。
- ⚠️ ① を通る確認は無い（分析API は MCP から ② を直接呼ぶ。今までの `/api/v1/analysis/*` と同じ）。

## 決めたこと・判断したこと（2026-12-09）
- `run_sql` は今の 5 名全員のキーで使える（分析DB に個人情報が無いため。店ごとに範囲を絞るのは段階3）。
- 返す行は既定 200・上限 5,000（利用者の決定）。1 つの値は 500 文字で切る。行は「列名1回＋値の配列」で返し、会話の容量を節約。
- 競合の会社名（`competitor_name`）は写す。競合の自由記述・`customized_input_*` は写さない（利用者の決定）。
- SQL は構文として読む（`node-sql-parser` の MariaDB）。流すのは受け取った SQL そのもの（末尾の ; を取り、LIMIT が無ければ足すだけ）。組み立て直した SQL は意味が変わることがあるので流さない。読めない SQL は流さずに書き直してもらう。
- テーブル・列の説明は、分析DB に写したテーブル定義書（`table_definition`・`column_definition`）と列のコメントから読む（`analytics_ro` だけで読める）。
- 監査ログは今の `analysis_query_log` に列を足した（別の表は作らない）。

## 次の版でやること（段階3）
- API キーごとの範囲（本部＝全社／店長＝自店）と、`/sql` に WHERE を強制で足す仕組み。範囲の台帳。
- 分析ビュー（`fact_reactions`・`fact_contracts`（実績日起算）・`dim_store`・`dim_medium`・担当者の補い）。`analytics_ro` をビューだけに絞る。
- 作り直しの記録（未分類の列）を Master の画面かスキーマの応答で見られるようにする。

## 学ぶべき知識（この版の作業から）
### Docker
1. ライブラリを足したら `dcp build` で作り直す。ローカルは `docker compose up -d --build -V express-api`（`-V` が無いと古い node_modules のまま）。
2. `dcp exec -d` は裏で動かす。画面を閉じても止まらないが、出力は見えないので、結果は DB（rebuild_log）に残す作りにしておく。
3. `dcp exec` で動かしたものは、Ctrl+C や SSH の切断で一緒に止まる（v2.2.370 で running の行が残った原因）。

### Linux
1. `curl -s -o /dev/null -w "%{http_code}"` で状態の番号だけを見る。401 は「届いて認証で止まった」、404 は「その道が無い」。
2. `ps aux | grep 名前 | grep -v grep` で、そのプロセスが動いているかを見る（最後の grep で自分自身を除く）。
3. 長い処理は「始めた・進んだ・終えた」を外から見える所（ログ・表）に書くと、止まって見えるのか動いているのかを見分けられる。

### Express
1. `AppError.badRequest(理由, details)` で 400 と理由を返す。DB のエラー文もそのまま返すと、呼ぶ側（Claude）が読んで直せる。
2. mysql2 の `query({ sql, rowsAsArray: true, timeout })`：行を配列で受け取り、② の側でも時間を切る（DB の上限と二重にする）。
3. 外に開いた口は、成功も失敗もすべて監査ログに残す（誰が・何を・何件・何秒・成否）。

### SQL
1. `GET_LOCK('名前', 0)` は取れなければすぐ 0 を返す。接続が切れると外れるので、プロセスが落ちてもロックが残らない（2 重の実行を防ぐ）。
2. 表をまたいで JOIN する列には索引を付ける。索引が無いと全件どうしを比べて、すぐ 15 秒を超える。
3. MariaDB の `/*! … */` はコメントに見えて中身が実行される。SQL を検査するときはコメントを無視するだけでは足りない。

### React
1. 今回は画面の変更なし。版の表示（version.ts）だけ上げる。
2. 分析DB は毎晩の写しなので、画面に同じ数字を出すときは「今日の分が無い」ことを必ず書く。
3. Claude の道具の説明（description）は、画面の説明文と同じで「使う人の言葉」で書く。実装の都合ではなく、いつ使うか・使ってはいけない場面を書く。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 何か |
|---|---|---|
| backend-express/src/features/analytics/ | **sqlGuard.ts**（新規） | checkSql・DEFAULT_ROWS・MAX_ROWS（SQL の検査） |
| 〃 | **readonly.ts**（新規） | runReadOnly・queryReadOnly（analytics_ro で読む） |
| 〃 | **schema.ts**（新規） | describeAnalytics・latestRebuild・SQL_NOTES・MAX_DETAIL_TABLES |
| 〃 | rebuild.ts | GET_LOCK・aborted・途中経過・代理キーの索引 |
| 〃 | maskRules.ts・maskPolicy.ts（生成） | competitor_name を keep |
| backend-express/docs/ | analytics-mask-policy.md（生成） | 同上 |
| backend-express/src/features/analysis/ | index.ts | `GET /schema`・`POST /sql`（schemaQuery・sqlBody・requireAnalytics） |
| 〃 | audit.ts | sqlText・executedSql |
| backend-express/ | package.json・package-lock.json | node-sql-parser 5.4.0 |
| mcp-server/src/ | index.ts | INSTRUCTIONS・describe_schema・run_sql |
| mcp-server/ | README.md・docs/distribute-checklist.md | 道具の一覧・頭の印・更新のしかた |
| backend/scripts/tabledef/tables/ | analysis_query_log.md | sql_text・executed_sql |
| backend/scripts/sql/ | 2026-12-09_update_log_2.2.371.sql（新規） | ALTER TABLE・update_log・定義書 |
| frontend/src/utils/ | version.ts | newVersion 2.2.371 |

## 業務ガイド・テーブル定義書
- 業務ガイド：画面が変わらないので直していない。
- テーブル定義書：`analysis_query_log`（`sql_text`・`executed_sql` を足した）。SQL は update_log の SQL の末尾。

## 変更したコード（レビュー用）
### backend-express/src/features/analytics/sqlGuard.ts（新規）
```ts
import { Parser } from 'node-sql-parser';
import { AppError } from '../../errors/AppError';
import { MASK_POLICY } from './maskPolicy';
import { LIVE_DB } from './rebuild';

/**
 * 分析DB に流す SQL の検査（v2.2.371。DRAFT_MCP.md 段階2）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 本当の守りは DB の権限（analytics_ro は analytics.* の SELECT だけ・1文 15 秒）。ここは2枚目の守りと、
 *   Claude が直しやすい日本語の理由を返すためのもの。
 * ⚠️ 構文として読む（node-sql-parser の MariaDB）。読めない SQL は流さない（書き直してもらう）。
 * ⚠️ 流すのは受け取った SQL そのもの（末尾の ; を取り、LIMIT が無ければ足す）。組み立て直した SQL は意味が変わることがあるので流さない。
 * ─────────────────────────────────────────────
 */

export const DEFAULT_ROWS = 200;
export const MAX_ROWS = 5000;

const parser = new Parser();
const PARSE_OPT = { database: 'MariaDB' };

/** 時間・ロック・ファイルに触る関数（DB の時間の上限より前に断る） */
const BANNED_FUNCTIONS = /\b(SLEEP|BENCHMARK|GET_LOCK|RELEASE_LOCK|RELEASE_ALL_LOCKS|IS_FREE_LOCK|IS_USED_LOCK|LOAD_FILE|MASTER_POS_WAIT|MASTER_GTID_WAIT|SOURCE_POS_WAIT|SYS_EXEC|SYS_EVAL)\s*\(/i;

/** 文字列・`名前`・コメントを空白にした SQL（キーワードの検査用。⚠️ 実行には使わない） */
const blankStringsAndComments = (sql: string): string =>
  sql.replace(/'(?:[^'\\]|\\.|'')*'|"(?:[^"\\]|\\.|"")*"|`(?:[^`]|``)*`|\/\*[\s\S]*?\*\/|--[^\n]*|#[^\n]*/g, (m) => ' '.repeat(m.length));

/** 写していない列（drop）。テーブル → 列 */
const droppedOf = (table: string): Set<string> =>
  new Set(Object.entries(MASK_POLICY[table] ?? {}).filter(([, m]) => m === 'drop').map(([c]) => c));
const copiedOf = (table: string): Set<string> =>
  new Set(Object.entries(MASK_POLICY[table] ?? {}).filter(([, m]) => m !== 'drop').map(([c]) => c));

interface Ast {
  type?: string;
  into?: { position?: string | null } | null;
  locking_read?: unknown;
  limit?: { value?: { value?: unknown }[] } | null;
  _next?: Ast | null;
}

export interface CheckedSql {
  /** 実際に流す SQL */
  sql: string;
  /** 返す行の上限（これを超えたら truncated） */
  maxRows: number;
}

const reject = (message: string): never => {
  throw AppError.badRequest(message);
};

export const checkSql = (input: string, requestedRows?: number): CheckedSql => {
  const maxRows = Math.min(Math.max(requestedRows ?? DEFAULT_ROWS, 1), MAX_ROWS);
  const trimmed = input.trim().replace(/;\s*$/, '').trim();
  if (trimmed === '') reject('SQL が空です。');
  if (trimmed.length > 20000) reject('SQL が長すぎます（20,000 文字まで）。');
  // ⚠️ MariaDB は /*! … */・/*M! … */ の中を実行する（コメントに見えて文になる）
  if (/\/\*[!M]/.test(trimmed)) reject('/*! … */ の形のコメントは使えません。');

  const bare = blankStringsAndComments(trimmed);
  if (bare.includes(';')) reject('SQL は1文だけにしてください（; で複数の文をつなげない）。');
  if (!/^\s*(SELECT|WITH|\()/i.test(bare)) reject('SELECT か WITH で始まる読み込みの SQL だけを流せます。');
  if (BANNED_FUNCTIONS.test(bare)) reject('SLEEP・GET_LOCK・LOAD_FILE などの関数は使えません。');
  if (/@/.test(bare)) reject('変数（@…）は使えません。');
  if (/\b(INTO\s+(OUTFILE|DUMPFILE)|FOR\s+UPDATE|LOCK\s+IN\s+SHARE\s+MODE|PROCEDURE\s+ANALYSE)\b/i.test(bare)) {
    reject('INTO OUTFILE・FOR UPDATE などは使えません。');
  }

  let parsed: Ast | Ast[];
  try {
    parsed = parser.astify(trimmed, PARSE_OPT) as unknown as Ast | Ast[];
  } catch (error) {
    const reason = error instanceof Error ? error.message.slice(0, 300) : String(error);
    return reject(`SQL を読めませんでした（MariaDB の書き方で書き直してください）：${reason}`);
  }
  const statements = Array.isArray(parsed) ? parsed : [parsed];
  if (statements.length !== 1) reject('SQL は1文だけにしてください。');
  const ast = statements[0] as Ast;
  if (ast.type !== 'select') reject('SELECT（WITH を含む）だけを流せます。');
  for (let s: Ast | null | undefined = ast; s; s = s._next) {
    if (s.into?.position) reject('INTO は使えません。');
    if (s.locking_read) reject('FOR UPDATE などのロックは使えません。');
  }

  // テーブル：analytics の中だけ
  const tableRefs = parser.tableList(trimmed, PARSE_OPT).map((t) => t.split('::'));
  const tables = new Set<string>();
  for (const [, db, table] of tableRefs) {
    if (db !== 'null' && db !== LIVE_DB) reject(`${db}.${table} は読めません。分析DB（${LIVE_DB}）のテーブルだけを使ってください（スキーマ名は付けなくてよい）。`);
    if (table && table in MASK_POLICY) tables.add(table);
  }

  // 列：写していない列（個人情報など）の名前が出たら断る（⚠️ 分析DB に無い列なので、もれがあっても二重に止める）
  const tableList = [...tables];
  for (const ref of parser.columnList(trimmed, PARSE_OPT)) {
    const [, table, column] = ref.split('::');
    if (!column || column === '(.*)') continue;
    const owners = table !== 'null' && table in MASK_POLICY ? [table] : tableList;
    const dropped = owners.filter((t) => droppedOf(t).has(column));
    const copied = owners.some((t) => copiedOf(t).has(column));
    if (dropped.length > 0 && !copied) {
      reject(`${dropped[0]}.${column} は個人情報・自由記述などのため分析DB に写していません（使えません）。describe_schema で使える列を確かめてください。`);
    }
  }

  // 行数：LIMIT が無ければ足す。あれば上限以下か確かめる
  let last: Ast = ast;
  while (last._next) last = last._next;
  const limitValues = last.limit?.value ?? [];
  if (limitValues.length === 0) {
    return { sql: `${trimmed}\nLIMIT ${maxRows + 1}`, maxRows };
  }
  const count = Number(limitValues[limitValues.length - 1]?.value);
  if (!Number.isFinite(count)) reject('LIMIT には数字を書いてください。');
  if (count > MAX_ROWS) reject(`LIMIT は ${MAX_ROWS} 以下にしてください（集計して行を減らしてください）。`);
  return { sql: trimmed, maxRows: Math.max(maxRows, count) };
};
```

### backend-express/src/features/analytics/readonly.ts（新規）
```ts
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
```

### backend-express/src/features/analytics/schema.ts（新規）
```ts
import type { RowDataPacket } from 'mysql2/promise';
import { AppError } from '../../errors/AppError';
import { logger } from '../../utils/logger';
import { EXCLUDED_TABLE_LIST, MASK_POLICY } from './maskPolicy';
import { BACKUP_TABLE_RE, BUSINESS_TABLES, decide } from './maskRules';
import { queryReadOnly } from './readonly';
import { connectAnalyticsAdmin, META_DB } from './rebuild';
import { DEFAULT_ROWS, MAX_ROWS } from './sqlGuard';

/**
 * 分析DB のテーブル・列の説明（v2.2.371。GET /api/v1/analysis/schema・MCP の describe_schema）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ Claude が SQL を書く前に読む。写していない列は「使えない」と理由つきで返す（無い列で SQL を書かないように）。
 * ⚠️ 説明は分析DB に写したテーブル定義書（table_definition・column_definition）と列のコメント。読むのは analytics_ro。
 * ⚠️ 全テーブルの列を一度に返すと大きすぎるので、一覧 → 必要なテーブルの詳細、の2段にする。
 * ─────────────────────────────────────────────
 */

export const MAX_DETAIL_TABLES = 10;
const MAX_LIST_DESCRIPTION = 120;

const METHOD_NOTE: Record<string, string> = {
  pseudo: '代理キー（元のメール・電話を伏せた64桁の記号。同じ人なら表をまたいで同じ値。JOIN と人数の数え上げに使える）',
  area: '都道府県＋市区町村まで（番地は無い）',
  urlpath: 'URL の ? と # より後ろを捨てた',
  scrub: '値の中のメール・電話を［メール］［電話］に置き換えた',
};

export const SQL_NOTES: readonly string[] = [
  '分析DB は本番の写しで、毎晩 3 時台（日本時間）に作り直す。今日の分は入っていない（作り直した日時は meta を見る）。',
  '名前・電話・メール・番地・自由記述のメモは写していない。社員の名前（staff.name・各表の担当者）は使える。',
  '日付は文字列の列が多く、YYYY-MM-DD と YYYY/MM/DD が混ざる。月で比べるときは LEFT(REPLACE(列, \'-\', \'/\'), 7) のように「- を / にした先頭7文字」で比べる。',
  '事業：master_data＝注文営業、master_data_kaeru＝建売営業、master_data_resale＝中古リノベ。',
  '総反響・来場・次アポ・契約の数え方（実績日起算など）は固定の集計の道具が正しい。同じ数字を SQL で出すときは、固定の道具の結果と比べて違いを説明する。',
  `1文 15 秒まで。行は既定 ${DEFAULT_ROWS}・上限 ${MAX_ROWS}。行を並べるより GROUP BY で集計して返す。`,
  'お客様の情報が入るテーブルの文字の列は、値の中のメール・電話が［メール］［電話］に置き換わっている。',
];

interface Rebuilt { finishedAt: string; status: string }
let rebuiltCache: { at: number; value: Rebuilt | null } | null = null;

/** 最後に作り終えた日時（60 秒覚えておく）。⚠️ analytics_meta は analytics_ro に見せないので管理者で読む */
export const latestRebuild = async (): Promise<Rebuilt | null> => {
  if (rebuiltCache && Date.now() - rebuiltCache.at < 60_000) return rebuiltCache.value;
  let value: Rebuilt | null = null;
  try {
    const admin = await connectAnalyticsAdmin();
    try {
      const [rows] = await admin.query<RowDataPacket[]>(
        `SELECT finished_at, status FROM \`${META_DB}\`.rebuild_log WHERE status IN ('ok', 'ok_with_errors') ORDER BY id DESC LIMIT 1`
      );
      if (rows[0]) value = { finishedAt: String(rows[0].finished_at), status: String(rows[0].status) };
    } finally {
      await admin.end().catch(() => undefined);
    }
  } catch (error) {
    logger.warn('analytics: 作り直しの記録を読めませんでした', error);
  }
  rebuiltCache = { at: Date.now(), value };
  return value;
};

interface StatusRow extends RowDataPacket { Name: string; Rows: number | null; Comment: string }
interface DefRow extends RowDataPacket { table_name: string; title: string; description: string | null }
interface ColRow extends RowDataPacket { Field: string; Type: string; Comment: string }
interface ColDefRow extends RowDataPacket { column_name: string; description: string | null }

const short = (text: string, max: number): string => (text.length > max ? `${text.slice(0, max)}…` : text);

const meta = async () => {
  const rebuilt = await latestRebuild();
  return {
    分析DB: 'analytics（本番の写し・個人情報を除いたもの・読み取り専用）',
    作り直した日時: rebuilt ? `${rebuilt.finishedAt}（日本時間）` : 'まだ作っていない（SQL は失敗する）',
    'SQL を書くときの注意': SQL_NOTES,
  };
};

/** 一覧：テーブルの名前・日本語の名前・行数（概算）・説明（短く） */
const listTables = async () => {
  const [statuses, defs] = await Promise.all([
    queryReadOnly<StatusRow>('SHOW TABLE STATUS'),
    queryReadOnly<DefRow>('SELECT table_name, title, description FROM table_definition'),
  ]);
  const defOf = new Map(defs.map((d) => [d.table_name, d]));
  return {
    meta: { ...(await meta()), 次にすること: 'SQL に使うテーブルを tables に入れて、もう一度呼ぶ（列の一覧と使えない列が出る）。' },
    tables: statuses
      .filter((s) => s.Name in MASK_POLICY)
      .map((s) => {
        const d = defOf.get(s.Name);
        return {
          table: s.Name,
          名前: d?.title ?? '',
          行数の目安: Number(s.Rows ?? 0),
          説明: short(d?.description || s.Comment || '', MAX_LIST_DESCRIPTION),
          ...(BUSINESS_TABLES.has(s.Name) ? { 区分: '業務の台帳（社員・店舗・物件・広告など）' } : {}),
        };
      }),
    写していないテーブル: Object.keys(EXCLUDED_TABLE_LIST).filter((t) => !BACKUP_TABLE_RE.test(t)),
  };
};

/** 詳細：テーブルごとの列（型・扱い・説明）と使えない列 */
const detailTables = async (tables: string[]) => {
  const unknown = tables.filter((t) => !(t in MASK_POLICY));
  if (unknown.length > 0) {
    throw AppError.badRequest(
      `分析DB に無いテーブルです：${unknown.join(', ')}。tables を付けずに呼ぶと一覧が出ます。`,
      { 写していないテーブル: unknown.filter((t) => t in EXCLUDED_TABLE_LIST).map((t) => `${t}：${EXCLUDED_TABLE_LIST[t]}`) }
    );
  }
  const details = [];
  for (const table of tables) {
    const policy = MASK_POLICY[table] ?? {};
    const [cols, defs, colDefs] = await Promise.all([
      // ⚠️ 名前は MASK_POLICY のキーだけ（上で確かめた）なので埋め込んでよい
      queryReadOnly<ColRow>(`SHOW FULL COLUMNS FROM \`${table}\``),
      queryReadOnly<DefRow>('SELECT table_name, title, description FROM table_definition WHERE table_name = ?', [table]),
      queryReadOnly<ColDefRow>('SELECT column_name, description FROM column_definition WHERE table_name = ?', [table]),
    ]);
    const descOf = new Map(colDefs.map((c) => [c.column_name, c.description ?? '']));
    details.push({
      table,
      名前: defs[0]?.title ?? '',
      説明: defs[0]?.description ?? '',
      列: cols.map((c) => {
        // ⚠️ 作り直しのときに変えた列は、列のコメントの末尾に「（分析DB：…）」が付いている
        const changed = /（分析DB：([^）]*)）$/.exec(c.Comment);
        const method = policy[c.Field];
        const note = (method && METHOD_NOTE[method]) || (changed ? METHOD_NOTE.scrub : undefined);
        return {
          name: c.Field,
          type: c.Type,
          説明: descOf.get(c.Field) || c.Comment.replace(/（分析DB：[^）]*）$/, ''),
          ...(note ? { 扱い: note } : {}),
        };
      }),
      使えない列: Object.entries(policy)
        .filter(([, m]) => m === 'drop')
        .map(([c]) => {
          const d = decide(table, c);
          return { name: c, 理由: d.method === 'drop' ? d.reason : '値にメール・電話が入っていた' };
        }),
    });
  }
  return { meta: await meta(), tables: details };
};

export const describeAnalytics = async (tables: string[]) =>
  tables.length === 0 ? listTables() : detailTables(tables);
```

### backend/scripts/sql/2026-12-09_update_log_2.2.371.sql
```sql
-- =====================================================================
-- v2.2.371 分析用の安全なDB（段階2：SQL の窓口と MCP の道具）＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ（列を足すので2回目はエラーになる）。
-- ⚠️ ② を上げる前に流す（② が新しい列に書くため。流す前に ② を上げると監査ログが書けない＝ログに出るだけで分析は止まらない）。
-- =====================================================================

ALTER TABLE analysis_query_log
  ADD COLUMN sql_text MEDIUMTEXT NULL COMMENT '/sql で受け取った SQL（v2.2.371）' AFTER request_id,
  ADD COLUMN executed_sql MEDIUMTEXT NULL COMMENT '/sql で実際に流した SQL（LIMIT を足したもの）' AFTER sql_text;

INSERT INTO update_log (version, date, note) VALUES
('2.2.371', '2026-12-09', 'Claude デスクトップから、個人情報を除いた分析用のデータベースに自由な質問（頭に「自由)」）ができるようになりました。');

-- ---------------------------------------------------------------
-- テーブル定義書（1 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.371）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- analysis_query_log：分析APIの監査ログ
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('analysis_query_log', '分析APIの監査ログ', 'common', '分析API（Claude デスクトップから MCP 経由）への1回の問い合わせが1行。いつ・だれのキーで・どの範囲を集計したかを追うための監査ログ。
② の features/analysis/audit.ts（recordAnalysisQuery）が書く。画面からは読まない。
⚠️ 返した結果の本体は残さない（条件と件数だけ。sql は受け取った SQL も残す）。⚠️ 書けなくても集計は止めない。', '改修', '2.2.371', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'analysis_query_log' AND column_name NOT IN ('id', 'api_key_id', 'staff_id', 'endpoint', 'group_by', 'metrics', 'basis', 'period_from', 'period_to', 'filters', 'row_count', 'duration_ms', 'status', 'error_message', 'client_ip', 'request_id', 'sql_text', 'executed_sql', 'created_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('analysis_query_log', 'id', '連番（自動採番）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'api_key_id', '使われたキー（analysis_api_key.id）。認証前に落ちた場合は NULL', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'staff_id', 'キーの所有者（staff.id）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'endpoint', '呼ばれた口（pivot / funnel / unsynced / meta / adspend / competitor / report/list / report/spec / schema / sql など。schema・sql は v2.2.371〜の分析DB）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'group_by', '集計軸。カンマ区切り', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'metrics', '指標。カンマ区切り', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'basis', '集計の基準（reaction＝反響 / contract＝契約 / actual など）。無い口は NULL', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'period_from', '対象期間の始め（YYYY-MM）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'period_to', '対象期間の終わり（YYYY-MM）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'filters', '絞り込み条件の JSON（512字で切る）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'row_count', '返した行数', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'duration_ms', '所要時間（ミリ秒）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'status', 'ok / bad_request＝条件の誤り / unauthorized＝認証失敗 / rate_limited＝回数制限 / error＝失敗', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'error_message', '失敗の理由', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'client_ip', '接続元の IP（IPv6 も入るので45文字）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'request_id', 'X-Request-Id。② のアクセスログとの突き合わせ用', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'sql_text', 'endpoint = sql のとき、受け取った SQL（v2.2.371〜）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'executed_sql', 'endpoint = sql のとき、実際に分析DB に流した SQL（LIMIT を足したもの。検査で断ったときは NULL）', '改修', '2.2.371', NOW()),
  ('analysis_query_log', 'created_at', '問い合わせの日時', '改修', '2.2.371', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
```

### 差分（index.ts・audit.ts・rebuild.ts・maskRules.ts・package.json・MCP・README・配布の手順・定義書の原稿）
```diff
diff --git a/backend-express/package.json b/backend-express/package.json
index cea4c687b..6f907a622 100644
--- a/backend-express/package.json
+++ b/backend-express/package.json
@@ -22,6 +22,7 @@
     "express-rate-limit": "^8.7.0",
     "helmet": "^8.3.0",
     "mysql2": "^3.15.3",
+    "node-sql-parser": "^5.4.0",
     "nodemailer": "^9.1.1",
     "qrcode": "^1.5.4",
     "zod": "^4.4.3"
diff --git a/backend-express/src/features/analysis/audit.ts b/backend-express/src/features/analysis/audit.ts
index 2d86ef30d..400ca265a 100644
--- a/backend-express/src/features/analysis/audit.ts
+++ b/backend-express/src/features/analysis/audit.ts
@@ -27,6 +27,9 @@ export interface AuditInput {
   durationMs: number;
   status: 'ok' | 'bad_request' | 'unauthorized' | 'rate_limited' | 'error';
   errorMessage?: string;
+  /** v2.2.371：/sql で受け取った SQL と、実際に流した SQL（LIMIT を足したもの） */
+  sqlText?: string;
+  executedSql?: string;
 }
 
 /** varchar の桁を超えると INSERT が失敗するため、保存前に丸める */
@@ -43,8 +46,8 @@ export const recordAnalysisQuery = (req: Request, input: AuditInput): void => {
     `INSERT INTO analysis_query_log
        (api_key_id, staff_id, endpoint, group_by, metrics, basis,
         period_from, period_to, filters, row_count, duration_ms,
-        status, error_message, client_ip, request_id)
-     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
+        status, error_message, client_ip, request_id, sql_text, executed_sql)
+     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
     [
       req.apiKey?.id,
       req.apiKey?.staffId,
@@ -63,6 +66,8 @@ export const recordAnalysisQuery = (req: Request, input: AuditInput): void => {
       // 全リクエストが同じIPに見える点に注意（app.ts で設定済み）
       clip(req.ip, 45),
       clip(req.requestId, 64),
+      clip(input.sqlText, 20000),
+      clip(input.executedSql, 20000),
     ]
   ).catch((error: unknown) => {
     console.error('[analysis] 監査ログの記録に失敗しました', error);
diff --git a/backend-express/src/features/analysis/index.ts b/backend-express/src/features/analysis/index.ts
index bb2bcceb7..f604b6051 100644
--- a/backend-express/src/features/analysis/index.ts
+++ b/backend-express/src/features/analysis/index.ts
@@ -23,6 +23,11 @@ import {
   UNSYNCED_DIMENSION_KEYS,
   unsyncedDimensionLabel,
 } from './query';
+import { describeAnalytics, latestRebuild, MAX_DETAIL_TABLES } from '../analytics/schema';
+import { checkSql, MAX_ROWS as MAX_SQL_ROWS } from '../analytics/sqlGuard';
+import { runReadOnly } from '../analytics/readonly';
+import { isAnalyticsConfigured } from '../analytics/rebuild';
+import { AppError } from '../../errors/AppError';
 import { defineFeature } from '../../core/feature';
 import { route } from '../../core/route';
 import { booleanQuery, optionalText } from '../../core/schema';
@@ -237,6 +242,30 @@ const unsyncedQuery = z.object({
   to: monthString.optional(),
 });
 
+/** v2.2.371：分析DB のテーブルの説明。tables を付けないと一覧 */
+const schemaQuery = z.object({
+  tables: z
+    .union([z.string(), z.array(z.string())])
+    .optional()
+    .transform((raw) =>
+      (raw === undefined ? [] : Array.isArray(raw) ? raw : raw.split(','))
+        .map((v) => v.trim())
+        .filter((v) => v !== '')
+    )
+    .pipe(z.array(z.string().max(64)).max(MAX_DETAIL_TABLES, `tables は ${MAX_DETAIL_TABLES} 個までです`)),
+});
+
+/** v2.2.371：分析DB に流す SQL（SELECT だけ） */
+const sqlBody = z.object({
+  sql: z.string().min(1, 'sql が空です').max(20000, 'sql は 20,000 文字までです'),
+  maxRows: z.coerce.number().int().min(1).max(MAX_SQL_ROWS).optional(),
+});
+
+/** 分析DB が使えないときは先に断る（環境変数が無い＝まだ作っていない） */
+const requireAnalytics = (): void => {
+  if (!isAnalyticsConfigured()) throw new AppError(503, 'INTERNAL_ERROR', '分析DB が用意されていません（② の環境変数が無い）。');
+};
+
 // ---------------------------------------------------------------------------
 // ルート定義
 // ---------------------------------------------------------------------------
@@ -760,6 +789,88 @@ export const analysis = defineFeature({
       },
     }),
 
+    'GET /schema': route({
+      summary: '分析DB（個人情報を除いた本番の写し）のテーブル一覧、または指定したテーブルの列と使えない列（v2.2.371）',
+      auth: 'analysisKey',
+      query: schemaQuery,
+      handler: async ({ query: q, ctx }) => {
+        const startedAt = Date.now();
+        try {
+          requireAnalytics();
+          const result = await describeAnalytics(q.tables);
+          recordAnalysisQuery(ctx.req, {
+            endpoint: 'schema',
+            filters: q.tables.length > 0 ? { tables: q.tables.join(',') } : {},
+            rowCount: result.tables.length,
+            durationMs: Date.now() - startedAt,
+            status: 'ok',
+          });
+          return result;
+        } catch (error) {
+          recordAnalysisQuery(ctx.req, {
+            endpoint: 'schema',
+            filters: q.tables.length > 0 ? { tables: q.tables.join(',') } : {},
+            durationMs: Date.now() - startedAt,
+            status: error instanceof AppError && error.statusCode === 400 ? 'bad_request' : 'error',
+            errorMessage: error instanceof Error ? error.message : String(error),
+          });
+          throw error;
+        }
+      },
+    }),
+
+    'POST /sql': route({
+      summary: '分析DB に SELECT を1文流して結果を返す（読み取り専用・15 秒・既定 200 行・上限 5,000 行。v2.2.371）',
+      auth: 'analysisKey',
+      body: sqlBody,
+      handler: async ({ body, ctx }) => {
+        const startedAt = Date.now();
+        let executedSql: string | undefined;
+        try {
+          requireAnalytics();
+          const checked = checkSql(body.sql, body.maxRows);
+          executedSql = checked.sql;
+          const result = await runReadOnly(checked.sql, checked.maxRows);
+          const rebuilt = await latestRebuild();
+          recordAnalysisQuery(ctx.req, {
+            endpoint: 'sql',
+            rowCount: result.rows.length,
+            durationMs: Date.now() - startedAt,
+            status: 'ok',
+            sqlText: body.sql,
+            executedSql,
+          });
+          return {
+            meta: {
+              '流した SQL': executedSql,
+              行数: result.rows.length,
+              ...(result.truncated ? { 注意: `${checked.maxRows} 行で打ち切った（続きがある）。GROUP BY で集計するか、条件で絞ってください。` } : {}),
+              データの日時: rebuilt ? `${rebuilt.finishedAt}（日本時間）に作り直した写し。今日の分は入っていない` : '不明',
+              所要ミリ秒: Date.now() - startedAt,
+            },
+            columns: result.columns,
+            rows: result.rows,
+          };
+        } catch (error) {
+          // ⚠️ DB の理由文（列が無い・構文が違う・時間切れ）はそのまま返す。Claude が読んで直せるように
+          const message = error instanceof Error ? error.message : String(error);
+          const dbError =
+            typeof (error as { sqlMessage?: unknown })?.sqlMessage === 'string' ||
+            (error as { code?: unknown })?.code === 'PROTOCOL_SEQUENCE_TIMEOUT';
+          recordAnalysisQuery(ctx.req, {
+            endpoint: 'sql',
+            durationMs: Date.now() - startedAt,
+            status: error instanceof AppError || dbError ? 'bad_request' : 'error',
+            errorMessage: message,
+            sqlText: body.sql,
+            executedSql,
+          });
+          if (dbError) throw AppError.badRequest(`分析DB がエラーを返しました：${message}`, { '流した SQL': executedSql });
+          throw error;
+        }
+      },
+    }),
+
     'GET /unsynced': route({
       summary:
         '反響を「同期不要」「未同期」「同期済み」に分けて集計する。' +
diff --git a/backend-express/src/features/analytics/maskRules.ts b/backend-express/src/features/analytics/maskRules.ts
index f0c953719..335622248 100644
--- a/backend-express/src/features/analytics/maskRules.ts
+++ b/backend-express/src/features/analytics/maskRules.ts
@@ -154,10 +154,10 @@ export const OVERRIDES: Readonly<Record<string, Decision>> = {
   'competitor_pdf.name': { method: 'keep', reason: '他社の資料の表示名' },
   'event_db.child': { method: 'keep', reason: '来場人数（子ども）' },
   'inquiry_customer.referrer': { method: 'drop', reason: '参照元の URL（パラメータに個人の値が入ることがある）' },
-  'master_data.competitor_name': { method: 'drop', reason: '競合負けの相手（DRAFT_MCP でマスク）' },
-  'master_data_kaeru.competitor_name': { method: 'drop', reason: '競合負けの相手（DRAFT_MCP でマスク）' },
-  'master_data_resale.competitor_name': { method: 'drop', reason: '競合負けの相手（DRAFT_MCP でマスク）' },
-  'master_data_planner.competitor_name': { method: 'drop', reason: '競合負けの相手（DRAFT_MCP でマスク）' },
+  'master_data.competitor_name': { method: 'keep', reason: '競合の会社名（個人ではない。2026-12-09 決定で写す）' },
+  'master_data_kaeru.competitor_name': { method: 'keep', reason: '競合の会社名（個人ではない。2026-12-09 決定で写す）' },
+  'master_data_resale.competitor_name': { method: 'keep', reason: '競合の会社名（個人ではない。2026-12-09 決定で写す）' },
+  'master_data_planner.competitor_name': { method: 'keep', reason: '競合の会社名（個人ではない。2026-12-09 決定で写す）' },
   'contract.company': { method: 'keep', reason: 'グループの会社（お客様の勤め先ではない）' },
   'land_deal.seller_name': { method: 'drop', reason: '売主の名前（業務の台帳だがこの列だけ個人）' },
   'ieuru_resale.mansionName': { method: 'drop', reason: '査定を頼んだお客様の家の建物名（住所と合わせると個人が分かる）' },
diff --git a/backend-express/src/features/analytics/rebuild.ts b/backend-express/src/features/analytics/rebuild.ts
index e870aeba6..ba8cd5028 100644
--- a/backend-express/src/features/analytics/rebuild.ts
+++ b/backend-express/src/features/analytics/rebuild.ts
@@ -20,6 +20,8 @@ import { transformValue } from './transform';
  * ⚠️ 入れ替えはブルーグリーン：analytics_build に作り終えてから、RENAME TABLE 1文で analytics と入れ替える（途中で読む人は前の版を読む）。
  * ⚠️ 読み取り専用のユーザー analytics_ro（SELECT だけ・analytics.* だけ・1文 15 秒まで・同時 5 接続まで）を毎回そろえ直す。
  * ⚠️ 1つのテーブルで失敗しても、ほかのテーブルは続ける（status = ok_with_errors。失敗したテーブルは前の版も残らない）。
+ * ⚠️ v2.2.371：同時に2回流されたら2回目は断る（分析DB の GET_LOCK。別のプロセスの CLI どうしでも効く）。
+ *   途中で止まった running の行は、次に始めたときに aborted にする。進み具合はテーブルごとに rebuild_log とログに出す。
  * ─────────────────────────────────────────────
  */
 
@@ -99,7 +101,7 @@ const ensureMeta = async (admin: Connection): Promise<void> => {
     id INT AUTO_INCREMENT PRIMARY KEY,
     started_at DATETIME NOT NULL COMMENT '始めた日時（日本時間）',
     finished_at DATETIME NULL COMMENT '終えた日時（日本時間）',
-    status VARCHAR(16) NOT NULL COMMENT 'running / ok / ok_with_errors / error',
+    status VARCHAR(16) NOT NULL COMMENT 'running / ok / ok_with_errors / error / aborted（途中で止まった）',
     table_count INT NULL,
     row_count BIGINT NULL,
     duration_ms INT NULL,
@@ -151,8 +153,10 @@ const copyTable = async (
   const columnsDdl = plan.map((p) => columnDdl(admin, p.col, p.method));
   const create = (defs: string[]): Promise<unknown> =>
     admin.query(`CREATE TABLE ${qualified(BUILD_DB, table)} (${defs.join(', ')}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT=${admin.escape(tableComment.slice(0, 2048))}`);
+  // ⚠️ v2.2.371：代理キーの列には索引を足す（表をまたいで JOIN するため。無いと 15 秒の上限に掛かる）
+  const pseudoKeys = plan.filter((p) => p.method === 'pseudo').map((p) => `KEY ${id(`ak_${p.col.Field}`)} (${id(p.col.Field)})`);
   // ⚠️ 索引が作れない（長すぎるなど）ときは、索引なしで作る（読むのが遅くなるだけ）
-  await create([...columnsDdl, ...indexDdl(indexes, kept)]).catch(async (error: unknown) => {
+  await create([...columnsDdl, ...indexDdl(indexes, kept), ...pseudoKeys]).catch(async (error: unknown) => {
     logger.warn(`analytics: ${table} の索引を写せないので索引なしで作ります（${error instanceof Error ? error.message : String(error)}）`);
     await create(columnsDdl);
   });
@@ -234,6 +238,14 @@ export const rebuildAnalytics = async (only?: readonly string[]): Promise<Rebuil
   try {
     admin = await connectAnalyticsAdmin();
     await ensureMeta(admin);
+    // ⚠️ 接続が切れるとロックも外れる（プロセスが止まっても残らない）
+    const [[lock]] = await admin.query<RowDataPacket[]>("SELECT GET_LOCK('analytics_rebuild', 0) AS got");
+    if (Number(lock?.got) !== 1) {
+      result.status = 'skipped';
+      result.error = 'ほかの作り直しが動いている最中';
+      return result;
+    }
+    await admin.query(`UPDATE ${qualified(META_DB, 'rebuild_log')} SET status = 'aborted', finished_at = ? WHERE status = 'running'`, [jstNow()]);
     const [ins] = await admin.query<mysql.ResultSetHeader>(`INSERT INTO ${qualified(META_DB, 'rebuild_log')} (started_at, status) VALUES (?, 'running')`, [jstNow()]);
     logId = ins.insertId;
 
@@ -249,7 +261,7 @@ export const rebuildAnalytics = async (only?: readonly string[]): Promise<Rebuil
     const [statuses] = await source.query<TableStatus[]>('SHOW TABLE STATUS');
     const commentOf = new Map(statuses.map((s) => [s.Name, s.Comment ?? '']));
 
-    for (const table of targets) {
+    for (const [index, table] of targets.entries()) {
       try {
         const policy = MASK_POLICY[table];
         const [cols] = await source.query<SourceColumn[]>(`SHOW FULL COLUMNS FROM ${id(table)}`);
@@ -267,8 +279,11 @@ export const rebuildAnalytics = async (only?: readonly string[]): Promise<Rebuil
             return { col: c, method: method === 'keep' && !business && text && !SCAN_SKIP_RE.test(c.Field) ? 'scrub' as const : method };
           });
         if (plan.length === 0) continue;
-        result.rows += await copyTable(admin, source, table, plan, indexes, commentOf.get(table) ?? '');
+        const copied = await copyTable(admin, source, table, plan, indexes, commentOf.get(table) ?? '');
+        result.rows += copied;
         result.tables += 1;
+        logger.info(`analytics: [${index + 1}/${targets.length}] ${table} ${copied} 行`);
+        await admin.query(`UPDATE ${qualified(META_DB, 'rebuild_log')} SET table_count = ?, row_count = ? WHERE id = ?`, [result.tables, result.rows, logId]);
       } catch (error) {
         const message = error instanceof Error ? error.message : String(error);
         result.tableErrors.push({ table, message: message.slice(0, 500) });
diff --git a/backend/scripts/tabledef/tables/analysis_query_log.md b/backend/scripts/tabledef/tables/analysis_query_log.md
index b81f95c58..68a46269a 100644
--- a/backend/scripts/tabledef/tables/analysis_query_log.md
+++ b/backend/scripts/tabledef/tables/analysis_query_log.md
@@ -6,13 +6,13 @@ source: 改修
 ---
 分析API（Claude デスクトップから MCP 経由）への1回の問い合わせが1行。いつ・だれのキーで・どの範囲を集計したかを追うための監査ログ。
 ② の features/analysis/audit.ts（recordAnalysisQuery）が書く。画面からは読まない。
-⚠️ 返した結果の本体は残さない（条件と件数だけ）。⚠️ 書けなくても集計は止めない。
+⚠️ 返した結果の本体は残さない（条件と件数だけ。sql は受け取った SQL も残す）。⚠️ 書けなくても集計は止めない。
 
 ## 列
 - id: 連番（自動採番）
 - api_key_id: 使われたキー（analysis_api_key.id）。認証前に落ちた場合は NULL
 - staff_id: キーの所有者（staff.id）
-- endpoint: 呼ばれた口（pivot / funnel / unsynced / meta / adspend / competitor / report/list / report/spec など）
+- endpoint: 呼ばれた口（pivot / funnel / unsynced / meta / adspend / competitor / report/list / report/spec / schema / sql など。schema・sql は v2.2.371〜の分析DB）
 - group_by: 集計軸。カンマ区切り
 - metrics: 指標。カンマ区切り
 - basis: 集計の基準（reaction＝反響 / contract＝契約 / actual など）。無い口は NULL
@@ -25,4 +25,6 @@ source: 改修
 - error_message: 失敗の理由
 - client_ip: 接続元の IP（IPv6 も入るので45文字）
 - request_id: X-Request-Id。② のアクセスログとの突き合わせ用
+- sql_text: endpoint = sql のとき、受け取った SQL（v2.2.371〜）
+- executed_sql: endpoint = sql のとき、実際に分析DB に流した SQL（LIMIT を足したもの。検査で断ったときは NULL）
 - created_at: 問い合わせの日時
diff --git a/mcp-server/README.md b/mcp-server/README.md
index 6f55ced5a..95872bc70 100644
--- a/mcp-server/README.md
+++ b/mcp-server/README.md
@@ -97,6 +97,19 @@ Claude Desktop で次のように聞いてみてください。
 | `save_analysis_report` | 書き上げたHTMLをダッシュボードに保存する |
 | `list_analysis_reports` | 保存済みレポートの一覧（本文なし） |
 | `get_analysis_report` | 保存済みレポートを1件、本文つきで読む |
+| `describe_schema` | 分析DB（個人情報を除いた本番の写し）のテーブル一覧、または指定したテーブルの列・意味・使えない列（v2.2.371） |
+| `run_sql` | 分析DB に SELECT を1文流す（読むだけ・15 秒・既定 200 行・上限 5,000 行。v2.2.371） |
+
+### 質問の頭の印（v2.2.371〜）
+
+| 書き方 | 使う道具 |
+|---|---|
+| `固定)〇〇を教えて` | 今までの集計の道具だけ（数え方が画面と同じ） |
+| `自由)〇〇を△△別に出して` | 分析DB に SQL（`describe_schema` → `run_sql`）。新しい切り口の質問はこちら |
+| 印なし | 固定の道具で足りればそちら、足りなければ SQL |
+
+この決まりはサーバーの説明（`instructions`）と各ツールの `description` に書いてあり、Claude はそれを読んで道具を選びます。
+分析DB は毎晩 3 時台に作り直す写しなので、今日の分は入っていません。名前・電話・メール・番地・自由記述のメモもありません。
 
 各ツールの `description` には、Claude が数字を読み違えないための注意書きを
 日本語で入れてあります（「転換率の分母はすべて反響数」「直近3ヶ月は成果が
diff --git a/mcp-server/docs/distribute-checklist.md b/mcp-server/docs/distribute-checklist.md
index 1fe302e6d..aa81c66d5 100644
--- a/mcp-server/docs/distribute-checklist.md
+++ b/mcp-server/docs/distribute-checklist.md
@@ -166,6 +166,20 @@ UPDATE analysis_api_key SET revoked_at = NOW() WHERE id = <止めるid>;
 
 ---
 
+## 更新するとき（v2.2.371：自由な分析の道具を足した）
+
+APIキーはそのまま使えます。依存パッケージ（node_modules）も変わっていないので、**`dist` だけ差し替えます**。
+
+1. 開発の PC で `cd mcp-server` → `npm run build`。
+2. できた `dist` フォルダを zip にして本人へ渡す。
+3. 本人の PC で、Claude Desktop を終了する（タスクトレイの Claude も「終了」）。
+4. `%LOCALAPPDATA%\khg-analysis-mcp\dist` を、渡した `dist` で丸ごと置き換える。
+5. Claude Desktop を起動し、次のように聞く。
+   - `自由)注文営業の担当店舗ごとの顧客数を多い順に5つ` → `run_sql` が使われ、表と流した SQL が返れば完了。
+   - `固定)注文事業の歩留まりを教えて` → 今までの `get_funnel` などが使われる。
+
+---
+
 ## ⚠️ 申し送り
 
 | # | 内容 |
diff --git a/mcp-server/src/index.ts b/mcp-server/src/index.ts
index b5ff27c85..591d0efa5 100644
--- a/mcp-server/src/index.ts
+++ b/mcp-server/src/index.ts
@@ -23,7 +23,20 @@ import { getJson, loadConfig, postJson } from './apiClient.js';
  */
 
 const config = loadConfig();
-const server = new McpServer({ name: 'khg-analysis', version: '0.1.0' });
+/**
+ * ⚠️ v2.2.371：質問の頭の印で道具を使い分ける（2026-12-09 利用者の決定。サーバーは1つのまま）。
+ *   「固定)」＝今までの集計の道具だけ。「自由)」＝分析DB に SQL（describe_schema → run_sql）。
+ */
+const INSTRUCTIONS = [
+  'KHG の営業・反響・契約・広告などを分析する道具。質問の頭の印で使う道具を決める。',
+  '・「固定)」で始まる質問：今までの集計の道具（list_analysis_dimensions・get_funnel・query_analysis_pivot など）だけを使う。describe_schema・run_sql は使わない。',
+  '・「自由)」で始まる質問：分析DB に SQL を流す。先に describe_schema で一覧を見て、使うテーブルの列を確かめてから run_sql を呼ぶ。固定の道具の数字と比べたいときは両方を使ってよい。',
+  '・印が無い質問：固定の道具で答えられるならそちらを使い、足りないときだけ run_sql を使う。',
+  '分析DB は本番の写しで、毎晩作り直す（今日の分は無い）。名前・電話・メール・番地・自由記述のメモは入っていない。',
+  '数字を答えるときは、どの道具（SQL ならその SQL）で出したかと、データの日時を書く。',
+].join('\n');
+
+const server = new McpServer({ name: 'khg-analysis', version: '0.2.0' }, { instructions: INSTRUCTIONS });
 
 /** APIの応答をそのまま Claude に渡す。meta に日本語の注意書きが入っている */
 const asToolResult = (payload: unknown) => ({
@@ -587,6 +600,69 @@ server.registerTool(
   async (args) => call(`report/${args.no}`, {})
 );
 
+// ---------------------------------------------------------------------------
+// 7. 自由な分析（分析DB に SQL。v2.2.371）
+// ---------------------------------------------------------------------------
+
+server.registerTool(
+  'describe_schema',
+  {
+    title: '分析DB のテーブルと列（自由な分析の前に）',
+    description:
+      '分析DB（本番の写し・個人情報を除いたもの）のテーブルの一覧、または指定したテーブルの列・型・意味・使えない列を返す。' +
+      '\n\n⚠️ 「自由)」で始まる質問のときに使う。「固定)」で始まる質問では使わない。' +
+      '\n\n使い方：まず tables を付けずに呼んでテーブルの一覧を見る → SQL に使うテーブル（10個まで）を tables に入れてもう一度呼び、' +
+      '列の名前と意味を確かめる → run_sql を呼ぶ。列の名前を推測で書かないこと（無い列はエラーになる）。' +
+      '\n\n⚠️ 「使えない列」は個人情報・自由記述のため写していない。その列を使う質問には「分析DB には無い」と答える。' +
+      '\n\n⚠️ meta の「SQL を書くときの注意」（日付の形・事業ごとのテーブル・行数の上限）を必ず読むこと。',
+    inputSchema: z.object({
+      tables: z
+        .array(z.string())
+        .max(10)
+        .optional()
+        .describe('詳しく見るテーブル名（10個まで）。省略すると一覧'),
+    }),
+  },
+  async (args) => call('schema', { tables: csv(args.tables) })
+);
+
+server.registerTool(
+  'run_sql',
+  {
+    title: '分析DB に SQL を流す（自由な分析）',
+    description:
+      '分析DB に SELECT（WITH を含む）を1文流して、結果の表を返す。読むことしかできない。' +
+      '\n\n⚠️ 「自由)」で始まる質問のときに使う。「固定)」で始まる質問では使わない。' +
+      '印が無い質問は、固定の集計の道具で答えられないときだけ使う。' +
+      '\n\n⚠️ 先に describe_schema で列を確かめること。書く SQL は MariaDB の書き方。' +
+      '\n\n決まり：1文だけ・SELECT か WITH だけ・15 秒まで・行は既定 200（maxRows で 5,000 まで）。' +
+      'LIMIT が無ければ自動で付く。行を並べるより GROUP BY で集計して返すこと（会話の容量を使い切らないように）。' +
+      '\n\n⚠️ 日付は文字列の列が多く YYYY-MM-DD と YYYY/MM/DD が混ざる。月は LEFT(REPLACE(列, \'-\', \'/\'), 7) で比べる。' +
+      '\n\n⚠️ メール・携帯の列は代理キー（64桁の記号）。同じ人なら表をまたいで同じ値なので JOIN と人数の数え上げに使える。元の値には戻せない。' +
+      '\n\nエラーのときは理由（無い列・構文・時間切れ・断った理由）が返るので、読んで SQL を直してもう一度呼ぶ。' +
+      '\n\n⚠️ 答えには、流した SQL（応答の meta）とデータの日時を添えること。',
+    inputSchema: z.object({
+      sql: z.string().describe('流す SQL（SELECT か WITH で始まる1文）'),
+      maxRows: z
+        .number()
+        .int()
+        .min(1)
+        .max(5000)
+        .optional()
+        .describe('返す行の上限。既定 200・最大 5000'),
+    }),
+  },
+  async (args) => {
+    try {
+      // ⚠️ 行が多いので字下げせずに返す（会話の容量を節約）
+      const body = await postJson(config, 'sql', { sql: args.sql, maxRows: args.maxRows });
+      return { content: [{ type: 'text' as const, text: JSON.stringify(body) }] };
+    } catch (error) {
+      return asToolError(error);
+    }
+  }
+);
+
 // ---------------------------------------------------------------------------
 // 起動
 // ---------------------------------------------------------------------------
```
