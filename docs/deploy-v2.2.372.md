# デプロイ手順 v2.2.372　分析ビュー（DRAFT_MCP.md 段階3）

⚠️ v2.2.371 のあと（v2.2.372 のブランチは main（v2.2.371 マージ済み）から切ってある）。
- 「自由)」の質問で、総反響・来場・次アポ・契約の数え方が**画面（チームサマリー・販促媒体別反響推移）と同じ**になるように、分析DB に「ビュー」を4つ足した。
- ビューは毎晩の作り直しのときに**計算済みの表（索引つき）**として作る（本物の VIEW は読むたびに計算し直し、ビューどうしの JOIN が 15 秒の上限に掛かったため）。
- `describe_schema` の一覧の先頭にビューを出し、「KPI はまずビュー」と案内する。作り直しで見つかった未分類の列（まだ写していない新しい列）も出す。
- 2026-12-09 の決定：店舗だけに絞ったキーの仕組みは配るときの版に回す（今のキーは全員 Master＝全社）／`analytics_ro` は生のテーブルも読めるまま／ビューは注文・建売（中古リノベは次の版）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行 | ① DB `backend/scripts/sql/2026-12-09_update_log_2.2.372.sql` |
| 2 | ビュー（v_kpi_actual・v_customer・v_store・v_medium）を作り直しで作る・スキーマの説明 | ② VPS `backend-express/src/features/analytics/` |
| 3 | MCP の説明（ビューを先に使う） | 各スタッフの PC（MCP の `dist` を差し替え） |
| 4 | 版の表示 2.2.372 | ① 画面 `frontend` |
| ― | ① の PHP・① の DB の表・画面の機能・環境変数 | **変更なし** |

## 順序
```
1. GitHub で v2.2.372 を production へマージ（PR）
2. ① SQL：2026-12-09_update_log_2.2.372.sql   ← 1回だけ
3. ② VPS：コードを取る → express-api を作り直す
4. ② VPS：分析DB を作り直す（ビューを作るため。待てば今夜 3 時台に自動）
5. ① 画面：ビルドして上げる
6. 各スタッフの PC：MCP の dist を差し替える（v2.2.371 と同じ手順。まだなら一緒に）
```

### 手順2　【① SQL】
```bash
mysql < 2026-12-09_update_log_2.2.372.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
dcp build express-api
dcp up -d express-api
```

### 手順4　【② VPS】分析DB の作り直し（任意。今夜 3 時台に自動でも作られる）
```bash
dcp exec -d express-api node dist/cli/analyticsRebuild.js
```
進み具合（`status` が `ok` になれば終わり。ローカルで約 3 分）：
```bash
dcp exec analytics-db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" -e "SELECT id, started_at, status, table_count FROM analytics_meta.rebuild_log ORDER BY id DESC LIMIT 3; SELECT COUNT(*) AS kpi_rows FROM analytics.v_kpi_actual;"'
```
- `ok` で、`kpi_rows` が数万行あればよい。`ok_with_errors` なら `table_errors` を見る（ビューで失敗すると `v_` の名前が出る。写しそのものは使える）：
```bash
dcp exec analytics-db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" -e "SELECT table_errors FROM analytics_meta.rebuild_log ORDER BY id DESC LIMIT 1;"'
```

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

### 手順6　【各スタッフの PC】MCP の更新
`mcp-server/docs/distribute-checklist.md` の「更新するとき」（`npm run build` → `dist` を zip で渡す → `%LOCALAPPDATA%\khg-analysis-mcp\dist` を置き換え → Claude Desktop を起動し直す）。

## 終わったら（動作確認）
1. 【② VPS】手順4 の `status` が `ok`・`kpi_rows` が数万行。
2. 【Claude Desktop】`自由)注文営業の 2026年4月〜9月の月別・店舗別の契約数` → `v_kpi_actual` を使った SQL が流れ、チームサマリーの同じ月・店舗の契約数と合う。
3. 【Claude Desktop】`自由)今年の建売の媒体別の来場数` → `v_kpi_actual` の `medium_actual`（画面と同じ媒体名）で出る。
4. 【① 画面】版の表示が 2.2.372。

## 確かめたこと（ローカル）
- `bk/analytics/view372.ts`（**11 項目すべて OK**）：`v_kpi_actual` の件数を、画面と同じ処理（`teamSummary/kpi.ts` の `counts`）で数えた件数と突き合わせた。
  - 注文：2024/01〜2026/12 の月×店舗×KPI 6,192 区画（計 37,028 件）がすべて一致。
  - 建売：1,152 区画（計 12,533 件）がすべて一致。
  - 半期（2026/04〜09）でまとめた数（`COUNT(DISTINCT customer_id)`）も KPI ごとに一致（注文の契約 333・建売の契約 167 など）。
  - `v_customer` の件数＝show_dashboard = 1 の顧客（注文 27,735・建売 9,159）。
  - 全部を集計する SQL：本物の VIEW で 5.6 秒 → 計算済みの表で 0.3 秒。
- `bk/analytics/test372.cjs`（② を直接呼ぶ。**58 項目すべて OK**）：v2.2.371 の 55 項目に加えて、一覧の先頭にビュー4つ（全 165）・ビューの詳細に列の説明・`analytics_ro` で `v_kpi_actual` を集計（0.1 秒）・ビューどうしの JOIN（媒体別の契約。本物の VIEW では 15 秒で止まっていた → 0.6 秒）。
- 未分類の列：作り直しの記録に未分類があると、`describe_schema` の meta に「まだ写していない新しい列」が出る（記録をわざと置いて確かめ、消した）。
- `bk/analytics/mcp371.cjs`（7 項目 OK）・`bk/analytics/test370.cjs`（段階1 の確かめ。43 項目 OK）。
- 作り直し：161 テーブル＋ビュー4つで約 3 分（ビューの分は約 20 秒）。型チェック（②・MCP）。

## 決めたこと・判断したこと（2026-12-09）
- キーごとの範囲（店舗だけ）は、配る相手が出たときの版で作る。作るときは「SQL に WHERE を差し込む」のではなく、範囲ごとに DB のユーザーとその店舗の行だけの表を作り、DB の権限で絞る（自由な SQL への差し込みは抜け道が残るため）。
- `analytics_ro` は生のテーブルも読めるまま（ビューだけにすると、ビューに無い切り口が聞けなくなる）。説明で「KPI はまずビュー」と案内する。
- ビューは注文・建売。中古リノベは数え方の作りが別（`analysis/used.ts`）なので次の版。
- 数え方は `teamSummary/kpi.ts`（＝販促媒体別反響推移の getValue）をそのまま SQL にした。担当の読み替えは `analysis/dimensions.ts` の `STAFF_SQL`、媒体の項目名は `analysis/trendMedium.ts` の式（媒体マスタは作り直しのときに本番から読む）。⚠️ これらを直すときは `views.ts` も同じ版で確かめる（`bk/analytics/view372.ts` の突き合わせ）。
- 名前は `v_` で始めて「ビュー」と呼ぶが、実体は毎晩作る表（索引つき）。

## 次の版でやること
- 中古リノベのビュー（`analysis/used.ts` の数え方）。
- 店舗だけに絞ったキー（配る相手が決まったら）。

## 学ぶべき知識（この版の作業から）
### Docker
1. 分析DB のような「毎晩作り直す写し」は、重い計算も作り直しのときに済ませておくと、昼に読むときの負担が小さい。
2. コンテナの中の MariaDB にも `max_statement_time` が効く。重い SQL はユーザーごとの上限で止まり、ほかの人に響かない。
3. `dcp exec -d` で流した作り直しは、表（rebuild_log）を見れば進み具合が分かる。

### Linux
1. 作業の結果を JSON で記録しておくと、`mariadb -e` で取り出して読める（`table_errors` など）。
2. 時刻のずれ（ローカルの DB は UTC、記録は日本時間）に気をつける。記録の時刻は書く側で日本時間にそろえている。
3. 長いコマンドは `-d` で裏に回し、終わったかどうかは別のコマンドで確かめる。

### Express
1. 画面と同じ数え方を SQL にするときは、元の関数（`kpi.ts`）と全区画で突き合わせるテストを作る（1区画でも違えば直す）。
2. 同じ式（担当の読み替え・媒体の名寄せ）は1か所に置いて import する。写すと片方だけ直されて数字が食い違う。
3. 外の口（describe_schema）の説明文は、Claude が読む「使い方」そのもの。よく使う SQL の例を入れておくと正しく書きやすい。

### SQL
1. VIEW は読むたびに中の SELECT を計算する。重い VIEW どうしの JOIN は遅いので、毎晩作る表にして索引を張ると速い（5.6 秒 → 0.3 秒）。
2. `CREATE TABLE … AS SELECT` は列の型が TEXT になりがちで、索引が張れない（「キーが長すぎる」）。先に型を決めて CREATE TABLE し、`INSERT … SELECT` で入れる。
3. `LEAST(a, b)` はどれかが NULL だと NULL になる。「いちばん古い日」は空を '9999' にしてから比べ、最後に NULLIF で戻す。

### React
1. 今回は画面の変更なし。版の表示（version.ts）だけ上げる。
2. 画面（チームサマリー）の数え方を変えるときは、分析DB のビューも同じ版で直す（数字が食い違う）。
3. 画面の数字と Claude の答えが同じになるように、数え方は1か所（kpi.ts）から写している。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 何か |
|---|---|---|
| backend-express/src/features/analytics/ | **views.ts**（新規） | ANALYTICS_VIEWS・VIEW_NAMES・createViews（v_customer・v_kpi_actual・v_store・v_medium） |
| 〃 | rebuild.ts | 入れ替えの前にビューを作る・入れ替えはテーブルだけ |
| 〃 | schema.ts | 一覧の先頭にビュー・ビューの詳細・未分類の列・注意書き |
| mcp-server/src/ | index.ts | describe_schema・run_sql の説明（ビューを先に） |
| mcp-server/ | README.md | ビューの一覧 |
| backend/scripts/sql/ | 2026-12-09_update_log_2.2.372.sql（新規） | update_log |
| frontend/src/utils/ | version.ts | newVersion 2.2.372 |

## 業務ガイド・テーブル定義書
- 業務ガイド：画面が変わらないので直していない。
- テーブル定義書：① の DB の表は変えていないので直していない（ビューは ② の分析DB の中。説明は `views.ts` の ANALYTICS_VIEWS）。

## 変更したコード（レビュー用）
### backend-express/src/features/analytics/views.ts（新規）
```ts
import type { Connection } from 'mysql2/promise';
import { STAFF_SQL } from '../analysis/dimensions';
import { resolveTrendMedium } from '../analysis/trendMedium';

/**
 * 分析ビュー（v2.2.372。DRAFT_MCP.md 段階3）。
 *
 * ─────────────────────────────────────────────
 * よく使う数え方を分析DB のビューに固定し、Claude が毎回むずかしい JOIN・日付の扱いを書かなくても、同じ問いに同じ数字が返るようにする。
 * ⚠️ 本物の VIEW ではなく、作り直しのたびに analytics_build の中に計算済みの表（索引つき）として作り、ほかの表と一緒に入れ替える。
 *   VIEW だと読むたびに計算し直し、ビューどうしの JOIN が 15 秒の上限に掛かった（v2.2.372 の確かめ）。
 * ⚠️ 対象は注文（master_data）と建売（master_data_kaeru）の show_dashboard = 1 の顧客（画面と同じ）。中古リノベは次の版。
 * ⚠️⚠️ 実績日起算は teamSummary/kpi.ts（＝販促媒体別反響推移の getValue）をそのまま SQL にしたもの。片方だけ直さないこと。
 *   月は日付の「-」を「/」にした先頭7文字（'YYYY/MM'）。
 * ⚠️ 販促媒体は analysis/trendMedium.ts の式（画面と同じ項目名）。媒体マスタを本番から読んで式を作る。
 * ─────────────────────────────────────────────
 */

/** 日付の列 → 'YYYY/MM/DD'（空は NULL）。⚠️ kpi.ts の dayOf と同じく TRIM しない */
const day = (column: string | null): string =>
  column === null ? 'CAST(NULL AS CHAR)' : `NULLIF(REPLACE(COALESCE(m.${column}, ''), '-', '/'), '')`;

/** いちばん古い日（どれも空なら NULL）。⚠️ LEAST は NULL があると NULL になるので、空は '9999' にしてから比べる */
const oldest = (...columns: string[]): string =>
  columns.length === 1 ? columns[0] : `NULLIF(LEAST(${columns.map((c) => `COALESCE(${c}, '9999')`).join(', ')}), '9999')`;

/** 事業ごとの日付の列（⚠️ 同じ列が事業で別の意味。teamSummary/index.ts の CUSTOMER_COLUMNS と同じ） */
const DATE_COLUMNS = {
  order: {
    register: 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99',
    interview: 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7',
    tour: null,
    appointment: 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA',
    screening: 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR',
    obtain: null,
    application: null,
    contract: 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG',
    contract_broker: null,
  },
  spec: {
    register: 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99',
    interview: 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7',
    tour: 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG',
    appointment: 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA',
    screening: 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR',
    obtain: 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV',
    application: 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG',
    contract: 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW',
    contract_broker: 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0',
  },
} as const;
type Division = keyof typeof DATE_COLUMNS;
const DATE_KEYS = Object.keys(DATE_COLUMNS.order) as (keyof typeof DATE_COLUMNS.order)[];
const TABLE: Record<Division, string> = { order: 'master_data', spec: 'master_data_kaeru' };
const SHOP_DIVISION: Record<Division, string> = { order: '注文事業', spec: '建売分譲事業' };

const customerSelect = async (db: string, division: Division): Promise<string> => {
  const [actual, cohort] = await Promise.all([
    resolveTrendMedium(division === 'spec' ? 'kaeru' : 'order', true),
    resolveTrendMedium(division === 'spec' ? 'kaeru' : 'order', false),
  ]);
  const dates = DATE_KEYS.map((k) => `${day(DATE_COLUMNS[division][k])} AS d_${k}`).join(',\n    ');
  return `SELECT
    '${division}' AS division,
    m.id AS customer_id,
    COALESCE(m.in_charge_store, '') AS store,
    COALESCE(s.section, '') AS section,
    COALESCE(s.brand, '') AS brand,
    COALESCE(s.area, '') AS store_area,
    COALESCE(s.report_flag, 0) AS report_store,
    ${STAFF_SQL} AS staff,
    COALESCE(m.in_charge_user, '') AS staff_current,
    COALESCE(m.status, '') AS status,
    ${actual.sql} AS medium_actual,
    ${cohort.sql} AS medium_cohort,
    TRIM(REPLACE(REPLACE(COALESCE(m.sales_promotion_name, ''), '\\r', ''), '\\n', '')) AS medium_raw,
    COALESCE(m.hp_campaign, '') AS hp_campaign,
    m.customer_contacts_email AS mail_key,
    m.customer_contacts_mobile_phone_number AS mobile_key,
    ${dates}
  FROM ${db}.\`${TABLE[division]}\` m
  LEFT JOIN ${db}.\`shop_list\` s ON s.shop = m.in_charge_store AND s.division = '${SHOP_DIVISION[division]}'
  WHERE m.show_dashboard = 1`;
};

/** 実績日起算の1つの枝（顧客×KPI×月） */
const branch = (db: string, kpi: string, month: string, where: string, division: Division): string =>
  `SELECT division, customer_id, '${kpi}' AS kpi, LEFT(${month}, 7) AS month, store, section, staff, medium_actual, status
     FROM ${db}.v_customer WHERE division = '${division}' AND ${where}`;

const kpiActualSql = (db: string): string => {
  // 注文：kpi.ts の orderIn
  const later = ['d_appointment', 'd_screening', 'd_contract'];
  const order = [
    branch(db, 'register', 'd_register', 'd_register IS NOT NULL', 'order'),
    branch(db, 'interview', 'd_interview', 'd_interview IS NOT NULL', 'order'),
    ...later.map((c) => branch(db, 'interview', c, `d_interview IS NULL AND ${c} IS NOT NULL`, 'order')),
    branch(db, 'appointment', 'd_interview', `d_interview IS NOT NULL AND (${later.map((c) => `${c} IS NOT NULL`).join(' OR ')})`, 'order'),
    ...later.map((c) => branch(db, 'appointment', c, `d_interview IS NULL AND ${c} IS NOT NULL`, 'order')),
    branch(db, 'contract', 'd_contract', "d_contract IS NOT NULL AND status IN ('契約済み', '解約')", 'order'),
  ];
  // 建売：kpi.ts の kaeruIn（その工程のいちばん古い日。空なら上の工程のいちばん古い日）
  const contractDays = ['d_contract', 'd_contract_broker'];
  const aboveAppointment = ['d_screening', 'd_obtain', 'd_application', ...contractDays];
  const interviewDay = `COALESCE(${oldest('d_interview', 'd_tour')}, ${oldest('d_appointment', ...aboveAppointment)})`;
  const appointmentDay = `COALESCE(d_appointment, ${oldest(...aboveAppointment)})`;
  const contractDay = oldest(...contractDays);
  const spec = [
    branch(db, 'register', 'd_register', 'd_register IS NOT NULL', 'spec'),
    branch(db, 'interview', interviewDay, `${interviewDay} IS NOT NULL`, 'spec'),
    branch(db, 'appointment', appointmentDay, `${appointmentDay} IS NOT NULL`, 'spec'),
    branch(db, 'contract', contractDay, `status = '契約済み' AND ${contractDay} IS NOT NULL`, 'spec'),
  ];
  // ⚠️ 注文は1人が同じ KPI で複数の月に立つことがある（面談日が空で、次アポ・審査・契約の月が違う）。同じ月の重なりは DISTINCT で1行に
  return `SELECT DISTINCT * FROM (\n${[...order, ...spec].join('\nUNION ALL\n')}\n) k`;
};

const storeSql = (db: string): string => `SELECT
    CASE division WHEN '注文事業' THEN 'order' WHEN '建売分譲事業' THEN 'spec' WHEN '中古リノベ' THEN 'used' WHEN '不動産企画室' THEN 'realty' ELSE '' END AS division,
    division AS division_name, shop AS store, section, brand, area, report_flag, show_flag,
    resister_goal AS register_goal, reserve_goal
  FROM ${db}.\`shop_list\` WHERE COALESCE(shop, '') <> ''`;

const mediumSql = (db: string): string => `SELECT division, medium_actual, medium_cohort, medium_raw,
    CASE WHEN TRIM(hp_campaign) <> '' THEN 'あり' ELSE 'なし' END AS campaign, COUNT(*) AS customers
  FROM ${db}.v_customer GROUP BY division, medium_actual, medium_cohort, medium_raw, campaign`;

export interface ViewDef {
  name: string;
  title: string;
  description: string;
  columns: Record<string, string>;
}

/** describe_schema に出す説明（⚠️ 列の名前は下の SQL と合わせる） */
export const ANALYTICS_VIEWS: readonly ViewDef[] = [
  {
    name: 'v_kpi_actual',
    title: '【ビュー】実績日起算の KPI（顧客×KPI×月）',
    description:
      '総反響・来場・次アポ・契約を実績日起算（それぞれの日付の月）で数えるための表。チームサマリー・販促媒体別反響推移と同じ数え方。' +
      '注文と建売の show_dashboard = 1 の顧客。⚠️ 件数は必ず COUNT(DISTINCT customer_id)（注文は1人が同じ KPI で複数の月に立つことがある）。' +
      '例：月×店舗の契約数 … SELECT month, store, COUNT(DISTINCT customer_id) FROM v_kpi_actual WHERE division = \'order\' AND kpi = \'contract\' AND month BETWEEN \'2026/04\' AND \'2026/09\' GROUP BY month, store',
    columns: {
      division: "事業（order＝注文営業 / spec＝建売営業）",
      customer_id: '顧客の id（master_data.id / master_data_kaeru.id）',
      kpi: "register＝総反響 / interview＝来場（建売は内覧を含む） / appointment＝次アポ / contract＝契約",
      month: "数える月（'YYYY/MM'）",
      store: '担当店舗（in_charge_store）',
      section: '営業課（shop_list）',
      staff: '担当営業（「◯◯店 管理」は旧担当に読み替え。固定の道具の staff と同じ）',
      medium_actual: '販促媒体（実績日起算の画面と同じ項目名）',
      status: 'ステータス',
    },
  },
  {
    name: 'v_customer',
    title: '【ビュー】顧客（注文・建売をまとめたもの）',
    description:
      '注文と建売の show_dashboard = 1 の顧客を1つにまとめ、事業・店舗・営業課・担当（読み替え済み）・販促媒体（画面と同じ項目名）・各工程の日付（YYYY/MM/DD にそろえた）を持たせた表。' +
      '⚠️ 日付の意味は事業で違うものがある（建売の d_application は注文には無い）。月は LEFT(d_xxx, 7)。',
    columns: {
      division: 'order＝注文営業 / spec＝建売営業',
      customer_id: '顧客の id',
      store: '担当店舗', section: '営業課', brand: 'ブランド（shop_list）', store_area: '店舗の所在地の県（顧客の住所ではない）',
      report_store: '集計の対象の店舗（shop_list.report_flag = 1）',
      staff: '担当営業（「◯◯店 管理」は旧担当に読み替え）', staff_current: '今の担当（読み替え前）',
      status: 'ステータス（見込み・契約済み・失注・解約など）',
      medium_actual: '販促媒体（実績日起算の画面＝販促媒体別動向と同じ項目名）',
      medium_cohort: '販促媒体（反響日起算の画面＝顧客分析と同じ項目名）',
      medium_raw: '販促媒体の元の値（空白・改行を除いた）', hp_campaign: 'ホームページのキャンペーン名',
      mail_key: 'メールの代理キー（反響 inquiry_customer.mail などと JOIN できる）', mobile_key: '携帯の代理キー',
      d_register: '反響日', d_interview: '初回面談（来場）日', d_tour: '内覧日（建売）', d_appointment: '次アポ（第二面談）日',
      d_screening: '事前審査日', d_obtain: '取得日（建売）', d_application: '申込日（建売）', d_contract: '契約日', d_contract_broker: '仲介の契約日（建売）',
    },
  },
  {
    name: 'v_store',
    title: '【ビュー】店舗',
    description: '店舗の一覧（事業・営業課・ブランド・県・集計の対象か・目標）。',
    columns: {
      division: 'order / spec / used / realty', division_name: '事業の名前', store: '店舗', section: '営業課', brand: 'ブランド', area: '所在地の県',
      report_flag: '1＝集計の対象', show_flag: '1＝画面に出す', register_goal: '反響の目標', reserve_goal: '来場予約の目標',
    },
  },
  {
    name: 'v_medium',
    title: '【ビュー】販促媒体の名寄せ',
    description: '元の販促媒体の値が、画面の項目名（実績日起算・反響日起算）のどれにまとめられているかと顧客数。媒体の数字が画面と合わないときに見る。',
    columns: {
      division: 'order / spec', medium_actual: '実績日起算の項目名', medium_cohort: '反響日起算の項目名', medium_raw: '元の値',
      campaign: 'キャンペーン名の有無', customers: '顧客数',
    },
  },
];

export const VIEW_NAMES: ReadonlySet<string> = new Set(ANALYTICS_VIEWS.map((v) => v.name));

const T = 'VARCHAR(255)';
/** 計算済みの表の列（⚠️ 名前と順は各 SELECT と同じ。⚠️ 型を決めておく：CREATE TABLE … AS SELECT だと TEXT になり索引を張れない） */
const COLUMNS: Record<string, [string, string][]> = {
  v_customer: [
    ['division', 'VARCHAR(8)'], ['customer_id', 'VARCHAR(64)'], ['store', T], ['section', T], ['brand', T], ['store_area', T],
    ['report_store', 'INT'], ['staff', T], ['staff_current', T], ['status', T], ['medium_actual', T], ['medium_cohort', T],
    ['medium_raw', 'TEXT'], ['hp_campaign', 'TEXT'], ['mail_key', 'CHAR(64) CHARACTER SET ascii'], ['mobile_key', 'CHAR(64) CHARACTER SET ascii'],
    ...DATE_KEYS.map((k): [string, string] => [`d_${k}`, T]),
  ],
  v_kpi_actual: [
    ['division', 'VARCHAR(8)'], ['customer_id', 'VARCHAR(64)'], ['kpi', 'VARCHAR(16)'], ['month', 'VARCHAR(16)'],
    ['store', T], ['section', T], ['staff', T], ['medium_actual', T], ['status', T],
  ],
  v_store: [
    ['division', 'VARCHAR(8)'], ['division_name', T], ['store', T], ['section', T], ['brand', T], ['area', T],
    ['report_flag', 'INT'], ['show_flag', 'INT'], ['register_goal', 'INT'], ['reserve_goal', 'INT'],
  ],
  v_medium: [
    ['division', 'VARCHAR(8)'], ['medium_actual', T], ['medium_cohort', T], ['medium_raw', 'TEXT'], ['campaign', 'VARCHAR(8)'], ['customers', 'INT'],
  ],
};

/**
 * ビュー（計算済みの表）を作る。db は作り直しの途中のデータベース（analytics_build）。失敗した表の名前と理由を返す。
 * ⚠️ v_kpi_actual・v_medium は v_customer から作るので、v_customer が先。
 */
export const createViews = async (admin: Connection, dbName: string): Promise<{ table: string; message: string }[]> => {
  const db = `\`${dbName}\``;
  const errors: { table: string; message: string }[] = [];
  const defs: [string, () => Promise<string> | string, string[]][] = [
    ['v_customer', async () => `${await customerSelect(db, 'order')}\nUNION ALL\n${await customerSelect(db, 'spec')}`,
      ['KEY ak_customer (division, customer_id)', 'KEY ak_mail (mail_key)', 'KEY ak_mobile (mobile_key)', 'KEY ak_store (store)']],
    ['v_kpi_actual', () => kpiActualSql(db), ['KEY ak_kpi (division, kpi, month)', 'KEY ak_customer (division, customer_id)', 'KEY ak_store (store)']],
    ['v_store', () => storeSql(db), []],
    ['v_medium', () => mediumSql(db), []],
  ];
  for (const [name, sql, keys] of defs) {
    const cols = COLUMNS[name] ?? [];
    const table = `${db}.\`${name}\``;
    try {
      await admin.query(`DROP TABLE IF EXISTS ${table}`);
      await admin.query(`CREATE TABLE ${table} (${[...cols.map(([c, t]) => `\`${c}\` ${t} NULL`), ...keys].join(', ')}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await admin.query(`INSERT INTO ${table} (${cols.map(([c]) => `\`${c}\``).join(', ')}) ${await sql()}`);
    } catch (error) {
      errors.push({ table: name, message: (error instanceof Error ? error.message : String(error)).slice(0, 500) });
    }
  }
  return errors;
};
```

### backend/scripts/sql/2026-12-09_update_log_2.2.372.sql
```sql
-- =====================================================================
-- v2.2.372 分析DB のビュー（DRAFT_MCP 段階3）＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- ⚠️ ① の DB の表は変えない（ビューは ② VPS の分析DB の中に作る）。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.372', '2026-12-09', 'Claude の自由な分析（「自由)」）で、総反響・来場・次アポ・契約の数え方が画面（チームサマリー・販促媒体別反響推移）と同じになるようにしました。');
```

### 差分（rebuild.ts・schema.ts・MCP・README）
```diff
diff --git a/backend-express/src/features/analytics/rebuild.ts b/backend-express/src/features/analytics/rebuild.ts
index ba8cd5028..25d04221f 100644
--- a/backend-express/src/features/analytics/rebuild.ts
+++ b/backend-express/src/features/analytics/rebuild.ts
@@ -7,6 +7,7 @@ import { logger } from '../../utils/logger';
 import { EXCLUDED_TABLE_LIST, MASK_POLICY } from './maskPolicy';
 import { BUSINESS_TABLES, SCAN_SKIP_RE, excludedTableReason, type Method } from './maskRules';
 import { transformValue } from './transform';
+import { createViews } from './views';
 
 /**
  * 分析DB の作り直し（v2.2.370。DRAFT_MCP.md 段階1）。
@@ -194,8 +195,9 @@ const swap = async (admin: Connection): Promise<void> => {
   await admin.query(`CREATE DATABASE IF NOT EXISTS ${id(LIVE_DB)} CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`);
   await admin.query(`DROP DATABASE IF EXISTS ${id(OLD_DB)}`);
   await admin.query(`CREATE DATABASE ${id(OLD_DB)}`);
+  // ⚠️ テーブルだけ（VIEW は RENAME TABLE で別のデータベースへ動かせない。分析ビューは計算済みの表として作るので analytics に VIEW は置かない）
   const names = async (db: string): Promise<string[]> => {
-    const [rows] = await admin.query<FullTable[]>(`SHOW TABLES FROM ${id(db)}`);
+    const [rows] = await admin.query<FullTable[]>(`SHOW FULL TABLES FROM ${id(db)} WHERE Table_type = 'BASE TABLE'`);
     return rows.map((r) => String(Object.values(r)[0]));
   };
   const renames = [
@@ -294,6 +296,8 @@ export const rebuildAnalytics = async (only?: readonly string[]): Promise<Rebuil
     source = null;
 
     if (result.tables === 0) throw new Error('写せたテーブルが1つも無い（前の版のまま残す）');
+    // v2.2.372：分析ビュー（計算済みの表。失敗しても写しは使えるので ok_with_errors にして続ける）
+    result.tableErrors.push(...(await createViews(admin, BUILD_DB)));
     await swap(admin);
     await ensureReadOnlyUser(admin);
     if (result.tableErrors.length > 0) result.status = 'ok_with_errors';
diff --git a/backend-express/src/features/analytics/schema.ts b/backend-express/src/features/analytics/schema.ts
index c154a1660..619816f57 100644
--- a/backend-express/src/features/analytics/schema.ts
+++ b/backend-express/src/features/analytics/schema.ts
@@ -6,6 +6,7 @@ import { BACKUP_TABLE_RE, BUSINESS_TABLES, decide } from './maskRules';
 import { queryReadOnly } from './readonly';
 import { connectAnalyticsAdmin, META_DB } from './rebuild';
 import { DEFAULT_ROWS, MAX_ROWS } from './sqlGuard';
+import { ANALYTICS_VIEWS, VIEW_NAMES } from './views';
 
 /**
  * 分析DB のテーブル・列の説明（v2.2.371。GET /api/v1/analysis/schema・MCP の describe_schema）。
@@ -28,16 +29,17 @@ const METHOD_NOTE: Record<string, string> = {
 };
 
 export const SQL_NOTES: readonly string[] = [
+  'KPI（総反響・来場・次アポ・契約）の件数は、まずビュー v_kpi_actual（実績日起算）を使う。顧客の属性・媒体・担当は v_customer。数え方が画面・固定の道具と同じになる（v2.2.372）。',
   '分析DB は本番の写しで、毎晩 3 時台（日本時間）に作り直す。今日の分は入っていない（作り直した日時は meta を見る）。',
   '名前・電話・メール・番地・自由記述のメモは写していない。社員の名前（staff.name・各表の担当者）は使える。',
   '日付は文字列の列が多く、YYYY-MM-DD と YYYY/MM/DD が混ざる。月で比べるときは LEFT(REPLACE(列, \'-\', \'/\'), 7) のように「- を / にした先頭7文字」で比べる。',
   '事業：master_data＝注文営業、master_data_kaeru＝建売営業、master_data_resale＝中古リノベ。',
-  '総反響・来場・次アポ・契約の数え方（実績日起算など）は固定の集計の道具が正しい。同じ数字を SQL で出すときは、固定の道具の結果と比べて違いを説明する。',
+  'ビュー（v_ で始まる表）は画面・固定の道具と同じ数え方。生のテーブルから自分で数え方を組み立てた数字は、画面と違うことがある（違うときはその理由を説明する）。',
   `1文 15 秒まで。行は既定 ${DEFAULT_ROWS}・上限 ${MAX_ROWS}。行を並べるより GROUP BY で集計して返す。`,
   'お客様の情報が入るテーブルの文字の列は、値の中のメール・電話が［メール］［電話］に置き換わっている。',
 ];
 
-interface Rebuilt { finishedAt: string; status: string }
+interface Rebuilt { finishedAt: string; status: string; unclassified: string[] }
 let rebuiltCache: { at: number; value: Rebuilt | null } | null = null;
 
 /** 最後に作り終えた日時（60 秒覚えておく）。⚠️ analytics_meta は analytics_ro に見せないので管理者で読む */
@@ -48,9 +50,20 @@ export const latestRebuild = async (): Promise<Rebuilt | null> => {
     const admin = await connectAnalyticsAdmin();
     try {
       const [rows] = await admin.query<RowDataPacket[]>(
-        `SELECT finished_at, status FROM \`${META_DB}\`.rebuild_log WHERE status IN ('ok', 'ok_with_errors') ORDER BY id DESC LIMIT 1`
+        `SELECT finished_at, status, unclassified_columns, unclassified_tables FROM \`${META_DB}\`.rebuild_log WHERE status IN ('ok', 'ok_with_errors') ORDER BY id DESC LIMIT 1`
       );
-      if (rows[0]) value = { finishedAt: String(rows[0].finished_at), status: String(rows[0].status) };
+      const row = rows[0];
+      if (row) {
+        const list = (v: unknown): string[] => {
+          try {
+            const parsed: unknown = JSON.parse(String(v ?? '[]'));
+            return Array.isArray(parsed) ? parsed.map(String) : [];
+          } catch {
+            return [];
+          }
+        };
+        value = { finishedAt: String(row.finished_at), status: String(row.status), unclassified: [...list(row.unclassified_tables), ...list(row.unclassified_columns)] };
+      }
     } finally {
       await admin.end().catch(() => undefined);
     }
@@ -74,6 +87,10 @@ const meta = async () => {
     分析DB: 'analytics（本番の写し・個人情報を除いたもの・読み取り専用）',
     作り直した日時: rebuilt ? `${rebuilt.finishedAt}（日本時間）` : 'まだ作っていない（SQL は失敗する）',
     'SQL を書くときの注意': SQL_NOTES,
+    // v2.2.372：本番に増えたがまだ写していない列・テーブル（定義に足すまで使えない）
+    ...(rebuilt && rebuilt.unclassified.length > 0
+      ? { まだ写していない新しい列: `${rebuilt.unclassified.slice(0, 30).join('、')}（個人情報かどうかを決めるまで使えない）` }
+      : {}),
   };
 };
 
@@ -86,7 +103,9 @@ const listTables = async () => {
   const defOf = new Map(defs.map((d) => [d.table_name, d]));
   return {
     meta: { ...(await meta()), 次にすること: 'SQL に使うテーブルを tables に入れて、もう一度呼ぶ（列の一覧と使えない列が出る）。' },
-    tables: statuses
+    tables: [
+      ...ANALYTICS_VIEWS.map((v) => ({ table: v.name, 名前: v.title, 行数の目安: 0, 説明: short(v.description, 200) })),
+      ...statuses
       .filter((s) => s.Name in MASK_POLICY)
       .map((s) => {
         const d = defOf.get(s.Name);
@@ -98,13 +117,14 @@ const listTables = async () => {
           ...(BUSINESS_TABLES.has(s.Name) ? { 区分: '業務の台帳（社員・店舗・物件・広告など）' } : {}),
         };
       }),
+    ],
     写していないテーブル: Object.keys(EXCLUDED_TABLE_LIST).filter((t) => !BACKUP_TABLE_RE.test(t)),
   };
 };
 
 /** 詳細：テーブルごとの列（型・扱い・説明）と使えない列 */
 const detailTables = async (tables: string[]) => {
-  const unknown = tables.filter((t) => !(t in MASK_POLICY));
+  const unknown = tables.filter((t) => !(t in MASK_POLICY) && !VIEW_NAMES.has(t));
   if (unknown.length > 0) {
     throw AppError.badRequest(
       `分析DB に無いテーブルです：${unknown.join(', ')}。tables を付けずに呼ぶと一覧が出ます。`,
@@ -113,6 +133,19 @@ const detailTables = async (tables: string[]) => {
   }
   const details = [];
   for (const table of tables) {
+    const view = ANALYTICS_VIEWS.find((v) => v.name === table);
+    if (view) {
+      // ⚠️ 名前は VIEW_NAMES のものだけ（上で確かめた）
+      const cols = await queryReadOnly<ColRow>(`SHOW FULL COLUMNS FROM \`${table}\``);
+      details.push({
+        table,
+        名前: view.title,
+        説明: view.description,
+        列: cols.map((c) => ({ name: c.Field, type: c.Type, 説明: view.columns[c.Field] ?? '' })),
+        使えない列: [],
+      });
+      continue;
+    }
     const policy = MASK_POLICY[table] ?? {};
     const [cols, defs, colDefs] = await Promise.all([
       // ⚠️ 名前は MASK_POLICY のキーだけ（上で確かめた）なので埋め込んでよい
diff --git a/mcp-server/README.md b/mcp-server/README.md
index 95872bc70..50cf42ce0 100644
--- a/mcp-server/README.md
+++ b/mcp-server/README.md
@@ -109,6 +109,15 @@ Claude Desktop で次のように聞いてみてください。
 | 印なし | 固定の道具で足りればそちら、足りなければ SQL |
 
 この決まりはサーバーの説明（`instructions`）と各ツールの `description` に書いてあり、Claude はそれを読んで道具を選びます。
+
+分析DB には、画面と同じ数え方を組み込んだ表（ビュー）があります（v2.2.372〜。毎晩の作り直しで作る計算済みの表）。
+
+| ビュー | 中身 |
+|---|---|
+| `v_kpi_actual` | 実績日起算の KPI（顧客×KPI×月）。チームサマリー・販促媒体別反響推移と同じ数え方。件数は `COUNT(DISTINCT customer_id)` |
+| `v_customer` | 注文・建売の顧客。店舗・営業課・担当（「◯◯店 管理」は旧担当に読み替え）・販促媒体（画面と同じ項目名）・各工程の日付 |
+| `v_store` | 店舗の一覧 |
+| `v_medium` | 販促媒体の名寄せ（元の値がどの項目名になったか） |
 分析DB は毎晩 3 時台に作り直す写しなので、今日の分は入っていません。名前・電話・メール・番地・自由記述のメモもありません。
 
 各ツールの `description` には、Claude が数字を読み違えないための注意書きを
diff --git a/mcp-server/src/index.ts b/mcp-server/src/index.ts
index 591d0efa5..dd4f9e5b6 100644
--- a/mcp-server/src/index.ts
+++ b/mcp-server/src/index.ts
@@ -614,7 +614,8 @@ server.registerTool(
       '\n\n使い方：まず tables を付けずに呼んでテーブルの一覧を見る → SQL に使うテーブル（10個まで）を tables に入れてもう一度呼び、' +
       '列の名前と意味を確かめる → run_sql を呼ぶ。列の名前を推測で書かないこと（無い列はエラーになる）。' +
       '\n\n⚠️ 「使えない列」は個人情報・自由記述のため写していない。その列を使う質問には「分析DB には無い」と答える。' +
-      '\n\n⚠️ meta の「SQL を書くときの注意」（日付の形・事業ごとのテーブル・行数の上限）を必ず読むこと。',
+      '\n\n⚠️ meta の「SQL を書くときの注意」（日付の形・事業ごとのテーブル・行数の上限）を必ず読むこと。' +
+      '\n\n⚠️ 一覧の先頭の【ビュー】（v_kpi_actual・v_customer・v_store・v_medium）は、画面と同じ数え方を組み込んだ表。KPI の件数はまずこれを使う。',
     inputSchema: z.object({
       tables: z
         .array(z.string())
@@ -635,6 +636,8 @@ server.registerTool(
       '\n\n⚠️ 「自由)」で始まる質問のときに使う。「固定)」で始まる質問では使わない。' +
       '印が無い質問は、固定の集計の道具で答えられないときだけ使う。' +
       '\n\n⚠️ 先に describe_schema で列を確かめること。書く SQL は MariaDB の書き方。' +
+      '\n\n⚠️ 総反響・来場・次アポ・契約の件数は、ビュー v_kpi_actual（実績日起算。画面・チームサマリーと同じ数え方）を COUNT(DISTINCT customer_id) で数える。' +
+      '顧客の属性・媒体・担当で分けるときは v_customer。生のテーブルから自分で数え方を組み立てるのは、ビューに無い切り口のときだけ。' +
       '\n\n決まり：1文だけ・SELECT か WITH だけ・15 秒まで・行は既定 200（maxRows で 5,000 まで）。' +
       'LIMIT が無ければ自動で付く。行を並べるより GROUP BY で集計して返すこと（会話の容量を使い切らないように）。' +
       '\n\n⚠️ 日付は文字列の列が多く YYYY-MM-DD と YYYY/MM/DD が混ざる。月は LEFT(REPLACE(列, \'-\', \'/\'), 7) で比べる。' +
```
