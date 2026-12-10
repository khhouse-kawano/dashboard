# デプロイ手順 v2.2.373　マーケティング用の「消化予算」（DRAFT.md）

⚠️ v2.2.372 のあと（v2.2.373 のブランチは main（v2.2.372 マージ済み）から切ってある）。
- マーケティング用（/storeQuadrant）の良好〜危険の4つの表（と「判定できない」の表）の上に「**消化予算**」のスイッチを付けた。表ごとに ON／OFF でき、入れるたびに ② の GET `marketing_ad_budget` を読む。
- ON にすると、各店舗の行の下に2段目が出る（上の行と同じ列の下）：消化広告費・反響単価・来場単価・次アポ単価・契約単価（**反響日起算**。店舗別広告費 ShopOrder・ShopKaeru と同じ数え方）・必要予算（契約目標 × 契約単価）・過不足（消化広告費 − 必要予算）。
- 読み込み中は2段目のセルだけが点滅し、表の並べ替え・行の選択はそのまま使える。期間・事業部を変えてもスイッチは ON のまま読み直す。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・業務ガイドの記事「マーケティング用（店舗の4象限）」 | ① DB `backend/scripts/sql/2026-12-10_update_log_2.2.373.sql` |
| 2 | 新しい GET `marketing_ad_budget`（Master のみ）・反響日起算の数え方（kpi/inquiryBasis.ts） | ② VPS `backend-express/src/features/marketing/adBudget.ts`・`features/kpi/inquiryBasis.ts`・`gateway/registry.ts` |
| 3 | 許可リストに `marketing_ad_budget` | ① PHP `backend/src/core/express_proxy.php`（2か所）・`backend/src/core/db.php`（GET_ALLOWED_REQUESTS） |
| 4 | 表のスイッチと2段目・共通の部品（ToggleSwitch・useToggleGet・unitPrice）・版の表示 2.2.373 | ① 画面 `frontend` |
| ― | ① の DB の表・環境変数・テーブル定義書 | **変更なし** |

## 順序
```
1. GitHub で v2.2.373 を production へマージ（PR）
2. ① SQL：2026-12-10_update_log_2.2.373.sql   ← 1回だけ（更新履歴と業務ガイドの記事）
3. ② VPS：コードを取る → express-api を作り直す
4. ① PHP：express_proxy.php・db.php を上げる     ← ② のあと（先に上げると ② に無い request を中継して 404）
5. ① 画面：ビルドして上げる                        ← ① PHP のあと（スイッチを押すと 404 になるため）
```

### 手順2　【① SQL】
```bash
mysql < 2026-12-10_update_log_2.2.373.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SELECT title, updated_at FROM guide_article WHERE title = 'マーケティング用（店舗の4象限）';
```

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
dcp build express-api
dcp up -d express-api
```
登録の確認（一覧は約190行・五十音順なので `--tail` を付けない）：
```bash
dcp logs express-api | grep marketing_ad_budget
```

### 手順4　【① PHP】
`backend/src/core/express_proxy.php` と `backend/src/core/db.php` を ① の `/dashboard/api/gateway/core/` に上げる（今までの PHP と同じ置き場所）。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. 【① → ②】`https://khg-marketing.info/dashboard/api/gateway/?request=marketing_ad_budget&division=order&startMonth=202606&endMonth=202611` にトークン無しで送り、**401** なら ② まで届いている（404 なら手順4 の PHP がまだ）。
2. 【① 画面】Master で「数値管理 → マーケティング用」を開き、良好の表の「消化予算」を ON → 各店舗の下に消化広告費・単価・必要予算・過不足が出る。
3. 【① 画面】同じ期間・店舗で「店舗別広告費」を開き、反響単価・来場単価・契約単価が同じ（※店舗別は「まとめ」を OFF にして比べる）。
4. 【① 画面】版の表示が 2.2.373。

## 確かめたこと（ローカル）
- `bk/api373.cjs`（**① を通す。18 項目すべて OK**）
  - トークン無し 401・Master 以外 403・事業部 used は 400・期間なしは 400。
  - 注文・建売 × 3つの期間（2025/06〜11・2024/12〜2025/03・2025/11 の1か月）で、店舗ごとの消化広告費・総反響・来場・次アポ・契約が、店舗別広告費の GET `shop_period` を ShopOrder・ShopKaeru と同じ式で数えた値とすべて一致（注文 30 店舗・建売 7 店舗）。
  - 店舗の並びが `marketing_quadrant` と同じ・all は注文＋建売を並べたもの・months の形が同じ。
- `bk/ui373.cjs`（**Playwright。16 項目すべて OK**。Active users の小窓は隠した）
  - 開いただけでは読まない／ON で GET を1本／読み込み中は2段目だけ点滅し、並べ替えもできる。
  - 2段目は店舗の数＋合計・並べ替えても各店舗の下に2段目・KH熊本店の消化広告費と契約単価が ② と同じ。
  - OFF で消える・もう一度 ON で読み直す・ほかの表は OFF のまま・危険の表も列がそろう（9列）。
  - 期間を変えると ON の表は読み直す（ON の2つの表で2本）・画面のエラーなし。
- 型チェック（画面・②）・PHP の文法（express_proxy.php・db.php）OK。
- ① のトークン確認が遅い（ローカルで1回 約 4.5 秒。staff.log のせい。既知）。

## 決めたこと・判断したこと（2026-12-10）
- 表示は DRAFT の案①（各行の下にもう1段）。上の行と同じ列の下に並べる（総反響の下＝反響単価 … 目標達成率の下＝過不足）。
- 契約目標は今の表の「予算」（全社報告用フォーマットと同じ。期間の月の合計）。必要予算 ＝ 契約目標 × 契約単価、過不足 ＝ 消化広告費 − 必要予算（マイナスを赤で「不足」、プラスを緑で「余剰」）。
- 合計の行は、足した広告費・件数・契約目標から同じ式で出す（店舗の必要予算の足し算ではない）。
- 単価と必要予算は画面で計算する（契約目標が `marketing_quadrant` にあるため。② は広告費と件数だけ返す）。
- スイッチは表ごとに独立。ON の表ごとに GET を1本送る（DRAFT の「切り替えるごとに GET」）。ON／OFF は画面（親）で覚え、期間を変えても ON のまま。
- 予備（② に届かないときの読み込み）は無し（4象限と同じ。新しい機能のため）。

## 次の版でやること
- 反響日起算・実績日起算の数え方を画面の `shared/` にまとめる：店舗別広告費（ShopOrder・ShopKaeru の filteredValue・unitPrice）を `shared/format/unitPrice.ts` と共通の数え方に置き換える（既存の画面の書き換えになるので別の版。DRAFT の「工数が多ければ別ブランチ」）。② は `features/kpi/inquiryBasis.ts`（反響日起算）と `teamSummary/kpi.ts`（実績日起算）。
- 同じ条件の `marketing_ad_budget` を表ごとに読んでいるので、必要なら画面で1本にまとめる（今は1本 約 0.5 秒 ＋ ① のトークン確認）。

## 学ぶべき知識（この版の作業から）
### Docker
1. ② の新しい request は、`express-api` を作り直すまで ① から 404（許可リストにあっても ② に無い）。① の PHP は ② のあとに上げる。
2. ローカルの DB へ SQL を流すときは `docker cp` → `docker exec … mariadb --default-character-set=utf8mb4`。パスワードはコンテナの環境変数のまま使う。
3. 業務ガイドの記事だけを流すときは、update_log の行を二重に入れないよう、記事の SQL だけを別のファイルにして流す。

### Linux
1. `grep` で登録を確かめるときは `--tail` を付けない（登録の一覧は約190行あり、tail では届かない）。
2. 長く動く開発サーバーは裏で動かし、`curl -w "%{http_code}"` で立ち上がったかを確かめてからテストを流す。
3. Git Bash のコマンドラインの日本語は化けることがある。日本語の SQL はファイルに書いて流す。

### Express
1. 画面と同じ数え方は「画面の式を写したテスト」と突き合わせる（`shop_period` の行を ShopOrder の式で数えた値と全店舗で一致）。
2. 期間の絞り込みは SQL で月を粗く絞ってから、画面と同じ式（`filterByRegister`）でもう一度絞る。読み込む行が減り、数は変わらない。
3. 同じ店舗の範囲（`buildScopes`）を使うと、別の request（marketing_quadrant）と行を `事業:店舗` でつなげる。

### SQL
1. `COALESCE(列, '')` を付けてから `LEFT(REPLACE(列, '-', '/'), 7) IN (...)` で月を比べる（NULL の行で条件が NULL にならない）。
2. 広告費（budget）は `response_medium = 0` と事業の `section` で絞る（店舗別広告費と同じ）。
3. `ON DUPLICATE KEY UPDATE` の前に履歴へ写す（記事の SQL は guide_history に直前の内容を残す）。

### React
1. 読み込み中に表を消して出し直す画面では、子の state（スイッチの ON）は消える。残したい状態は親で覚えて渡す（今回 1 回失敗してテストで見つけた）。
2. 表の1行を2段にするときは `<React.Fragment key>` で2つの `<tr>` をまとめる（並べ替えても離れない）。
3. 読み込み中は画面全体を止めず、待っている場所だけを点滅させる（スケルトン）。ほかの操作はそのままできる。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 何か |
|---|---|---|
| backend-express/src/features/marketing/ | **adBudget.ts**（新規） | `runMarketingAdBudget`・`shopsOfDivision`・型 `AdBudgetShop` |
| backend-express/src/features/kpi/ | **inquiryBasis.ts**（新規） | `countInquiryBasis`（反響日起算の 総反響・来場・次アポ・契約）・ORDER・SPEC |
| backend-express/src/gateway/ | registry.ts | `marketing_ad_budget` の登録（auth: master） |
| backend/src/core/ | express_proxy.php | `expressProxyRequests()`・`expressProxyExclusive()` に `marketing_ad_budget` |
| 〃 | db.php | `GET_ALLOWED_REQUESTS` に `marketing_ad_budget` |
| frontend/src/components/marketing/ | **adBudget.ts**（新規） | 型・`adBudgetId`・`adBudgetView`（単価・必要予算・過不足）・`sumAdBudget` |
| 〃 | QuadrantTable.tsx | スイッチ・`AdRow`・`AdCell`・`Gap`・2段目・注意書き・props（adParams・adExpect・adOn・onAdOnChange） |
| 〃 | MarketingQuadrant.tsx | `adExpect`・`adOn`（表ごとの ON／OFF を覚える）・`adToggle`・CSS（mq_adrow・mq_ad_*・mq_gap_*・mq_skel） |
| frontend/src/shared/hooks/ | **useToggleGet.ts**（新規） | トグルを入れたときだけ GET |
| frontend/src/shared/ui/ | **ToggleSwitch.tsx**（新規） | ON／OFF のスイッチ（接頭辞 tgs_） |
| frontend/src/shared/format/ | **unitPrice.ts**（新規） | `unitPrice`・`yen` |
| frontend/src/shared/ | README.md | 上の3つを追記 |
| frontend/src/utils/ | version.ts | 2.2.373 |
| backend/scripts/guide/articles/common/ | screen-116.md | 記事の更新 |
| backend/scripts/sql/ | 2026-12-10_update_log_2.2.373.sql（新規） | update_log・記事 |

## 業務ガイド・テーブル定義書
- 記事「**マーケティング用（店舗の4象限）**」（common/screen-116.md）：要約に消化予算を追記。「## 消化予算（表ごとの切り替え）」の節を追加（スイッチの使い方・下の段に出るもの・反響日起算の注意・短い期間で契約単価が高く出る注意・契約0件／広告費未登録の要確認）。
- テーブル定義書：表を変えていないので変更なし。

## 変更したコード（レビュー用）
### backend-express/src/features/marketing/adBudget.ts（新規）
```ts
import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { monthCondition, periodMonths } from '../../utils/period';
import { SECTION_SQL, SHOP_SQL } from '../company/queries';
import { countInquiryBasis } from '../kpi/inquiryBasis';
import type { InquiryDivision, InquiryRow } from '../kpi/inquiryBasis';
import { filterByBudgetPeriod, filterByRegister, periodOf } from '../periodFilter';
import type { QsDivision } from '../quarterSummary/calc';
import { buildScopes } from '../quarterSummary/calc';
import { shopSql } from '../shop/queries';

/**
 * マーケティング用の「消化予算」（v2.2.373 新規。frontend/src/components/marketing/QuadrantTable.tsx のトグル）。GET `marketing_ad_budget`。Master のみ。
 *
 * ─────────────────────────────────────────────
 * 引数：division（order・spec・all）・startMonth・endMonth（'YYYYMM'。marketing_quadrant と同じ）
 * 返す：店舗ごとの 消化広告費・総反響・来場・次アポ・契約（反響日起算）
 * ⚠️ 店舗は marketing_quadrant と同じ（4半期サマリーの店舗。FH は除く）。画面は `事業:店舗` で4象限の行とつなぐ。
 * ⚠️ 数え方は店舗別（shop/ShopOrder.tsx・ShopKaeru.tsx）と同じ：
 *   消化広告費 … 販促費（budget。response_medium = 0・その事業の section）のうち budget_period が期間に入る行の budget_value の合計
 *   反響の件数 … 反響日が期間に入るお客様を kpi/inquiryBasis.ts で数える（反響日起算）
 * ⚠️ 単価・必要予算（契約目標 × 契約単価）・過不足は画面で出す（契約目標は marketing_quadrant の予算をそのまま使うため）。
 * ⚠️ お客様の名前・連絡先は返さない（数字だけ）。中古リノベは対象外（4象限と同じ）。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket { [key: string]: unknown }
type Result = { httpStatus: number; body: Record<string, unknown> };

export type AdBudgetShop = {
  shop: string;
  division: InquiryDivision;
  /** 消化広告費（円） */
  adSpend: number;
  register: number;
  interview: number;
  appointment: number;
  contract: number;
};

const DIVISIONS: Record<string, InquiryDivision[]> = { order: ['order'], spec: ['spec'], all: ['order', 'spec'] };
/** 反響日の列（shop/queries.ts の register と同じ列） */
const REGISTER_COLUMN = 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99';

const bad = (message: string): Result => ({ httpStatus: 400, body: { status: 'error', message } });
const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));

const shopsOfDivision = async (
  division: InquiryDivision, slashMonths: string[], shopList: { shop: string; section: string; division: string }[], sections: { name: string; division: string }[],
): Promise<AdBudgetShop[]> => {
  const scopes = buildScopes(division as QsDivision, shopList, sections).filter((sc) => sc.kind === 'shop');
  const sql = shopSql(division);
  const period = periodOf(slashMonths[0], slashMonths[slashMonths.length - 1]);
  // ⚠️ SQL で反響日の月に絞ってから、画面と同じ式（filterByRegister）でもう一度絞る
  const cond = monthCondition(`COALESCE(${REGISTER_COLUMN}, '')`, slashMonths);
  const [customerRows, budgetRows] = await Promise.all([
    query<DynamicRow>(`${sql.customer} AND ${cond.sql}`, cond.params),
    query<DynamicRow>(sql.budget, [sql.budgetSection]),
  ]);
  const customers = filterByRegister(customerRows, period) as InquiryRow[];
  const budgets = filterByBudgetPeriod(budgetRows, period);

  return scopes.map((scope) => {
    const inScope = (row: Record<string, unknown>) => scope.shops?.has(str(row.shop)) ?? false;
    const kpi = countInquiryBasis(division, customers.filter(inScope));
    const adSpend = budgets.filter(inScope).reduce((sum, b) => sum + (Number(b.budget_value) || 0), 0);
    return { shop: scope.label, division, adSpend, ...kpi };
  });
};

export const runMarketingAdBudget = async (body: Record<string, unknown>): Promise<Result> => {
  const divisions = DIVISIONS[str(body.division)];
  if (divisions === undefined) return bad('事業部の指定が正しくありません（order・spec・all）');
  const slashMonths = periodMonths(body.startMonth, body.endMonth);
  if (slashMonths === null || slashMonths === 'invalid' || slashMonths.length === 0) return bad('期間（startMonth・endMonth）が正しくありません');

  const [shopRows, sectionRows] = await Promise.all([query<DynamicRow>(SHOP_SQL), query<DynamicRow>(SECTION_SQL)]);
  const shopList = shopRows.map((r) => ({ shop: str(r.shop), section: str(r.section), division: str(r.division) }));
  const sections = sectionRows.map((r) => ({ name: str(r.name), division: str(r.division) }));
  const lists = await Promise.all(divisions.map((d) => shopsOfDivision(d, slashMonths, shopList, sections)));
  return {
    httpStatus: 200,
    body: { status: 'ok', division: str(body.division), months: slashMonths.map((m) => m.replace('/', '-')), shops: lists.flat() },
  };
};
```

### backend-express/src/features/kpi/inquiryBasis.ts（新規）
```ts
/**
 * 反響日起算の数え方（v2.2.373 新規。マーケティング用の消化予算から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 反響日起算＝「期間内に反響があった人」のうち、その工程まで進んだ人を数える（工程の日付の月は見ない）。
 *   店舗別の反響・単価（frontend/src/components/shop/ShopOrder.tsx・ShopKaeru.tsx の filteredValue）をそのまま写している。
 *   ⚠️ 片方だけ直さないこと（店舗別とマーケティング用の単価が食い違う）。
 * ⚠️ 実績日起算（それぞれの日付の月で数える）は features/teamSummary/kpi.ts。
 * ⚠️ 渡す行は、すでに反響日で期間に絞ったもの（features/periodFilter.ts の filterByRegister）。
 *
 *   注文 … 来場＝面談・次アポ・審査・契約のどれかがある人
 *          次アポ＝次アポ・審査・契約のどれかがある人
 *          契約＝契約日があり、ステータスが「契約済み」「解約」
 *   建売 … 上の工程に進んだ人は下の工程も達成として数える（ShopKaeru）
 *          来場＝来場・物件案内・申込・契約のどれかがある人
 *          次アポ＝次アポ・審査・取得・申込・契約のどれかがある人（⚠️ ShopKaeru に次アポの列は無い。4半期サマリーの建売の段に合わせた）
 *          契約＝自社か仲介の契約日があり、ステータスが「契約済み」（⚠️ 解約は数えない。注文と違う）
 * ─────────────────────────────────────────────
 */

export type InquiryDivision = 'order' | 'spec';
export type InquiryRow = Record<string, unknown>;
export type InquiryKpi = { register: number; interview: number; appointment: number; contract: number };

const has = (b: InquiryRow, ...keys: string[]): boolean => keys.some((k) => b[k] !== null && b[k] !== undefined && String(b[k]) !== '');

const ORDER = {
  interview: (b: InquiryRow) => has(b, 'interview', 'appointment', 'screening', 'contract'),
  appointment: (b: InquiryRow) => has(b, 'appointment', 'screening', 'contract'),
  contract: (b: InquiryRow) => has(b, 'contract') && (b.status === '契約済み' || b.status === '解約'),
};

const specContract = (b: InquiryRow) => has(b, 'contract', 'contract_broker') && b.status === '契約済み';
const specApplication = (b: InquiryRow) => has(b, 'application') || specContract(b);
const SPEC = {
  interview: (b: InquiryRow) => has(b, 'interview', 'tour') || specApplication(b),
  appointment: (b: InquiryRow) => has(b, 'appointment', 'screening', 'obtain') || specApplication(b),
  contract: specContract,
};

/** 反響日起算の 総反響・来場・次アポ・契約 */
export const countInquiryBasis = (division: InquiryDivision, rows: InquiryRow[]): InquiryKpi => {
  const p = division === 'spec' ? SPEC : ORDER;
  return {
    register: rows.length,
    interview: rows.filter(p.interview).length,
    appointment: rows.filter(p.appointment).length,
    contract: rows.filter(p.contract).length,
  };
};
```

### frontend/src/components/marketing/adBudget.ts（新規）
```ts
import { unitPrice } from '../../shared/format/unitPrice';
import type { MarketingDivision } from './quadrantCalc';

/**
 * マーケティング用の「消化予算」（v2.2.373 新規）。表のトグルを入れたときの2段目の数字。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 数は ② の GET `marketing_ad_budget`（backend-express/src/features/marketing/adBudget.ts）。
 *   消化広告費 … 店舗別広告費と同じ販促費の合計（期間の月）
 *   総反響・来場・次アポ・契約 … **反響日起算**（店舗別 ShopOrder・ShopKaeru と同じ。② の kpi/inquiryBasis.ts）
 * ⚠️ 画面で出すもの：
 *   各単価   ＝ 消化広告費 ÷ 件数（shared/format/unitPrice.ts。件数 0 は null）
 *   必要予算 ＝ 契約目標 × 契約単価（契約目標は4象限の表の「予算」＝ marketing_quadrant の budget。契約単価が出ないと null）
 *   過不足   ＝ 消化広告費 − 必要予算（マイナス＝不足、プラス＝余剰）
 * ⚠️ 合計の行は、足した消化広告費・件数・契約目標から同じ式で出す（店舗の必要予算の足し算ではない）。
 * ─────────────────────────────────────────────
 */

export type AdBudgetShop = {
    shop: string; division: 'order' | 'spec';
    adSpend: number; register: number; interview: number; appointment: number; contract: number;
};
export type AdBudgetResponse = { status: 'ok'; division: MarketingDivision; months: string[]; shops: AdBudgetShop[] };

export type AdBudgetCounts = Pick<AdBudgetShop, 'adSpend' | 'register' | 'interview' | 'appointment' | 'contract'>;

/** 2段目に出す数 */
export type AdBudgetView = AdBudgetCounts & {
    registerUnit: number | null;
    interviewUnit: number | null;
    appointmentUnit: number | null;
    contractUnit: number | null;
    /** 契約目標（件） */
    target: number;
    required: number | null;
    gap: number | null;
};

export const adBudgetId = (s: Pick<AdBudgetShop, 'division' | 'shop'>): string => `${s.division}:${s.shop}`;

export const adBudgetView = (c: AdBudgetCounts, target: number): AdBudgetView => {
    const contractUnit = unitPrice(c.adSpend, c.contract);
    const required = contractUnit === null ? null : Math.round(target * contractUnit);
    return {
        ...c,
        registerUnit: unitPrice(c.adSpend, c.register),
        interviewUnit: unitPrice(c.adSpend, c.interview),
        appointmentUnit: unitPrice(c.adSpend, c.appointment),
        contractUnit,
        target,
        required,
        gap: required === null ? null : c.adSpend - required,
    };
};

/** 店舗をまとめた数（合計の行） */
export const sumAdBudget = (list: AdBudgetCounts[]): AdBudgetCounts => list.reduce(
    (a, c) => ({ adSpend: a.adSpend + c.adSpend, register: a.register + c.register, interview: a.interview + c.interview, appointment: a.appointment + c.appointment, contract: a.contract + c.contract }),
    { adSpend: 0, register: 0, interview: 0, appointment: 0, contract: 0 },
);
```

### frontend/src/shared/hooks/useToggleGet.ts（新規）
```ts
import { useState } from 'react';
import { useGatewayGet } from './useGatewayGet';
import type { GatewayParams } from './useGatewayGet';

/**
 * トグルを入れたときだけ ② の GET を送る（v2.2.373 新規。マーケティング用の「消化予算」から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ on にするたびに読み直す（off → on で useGatewayGet の enabled が変わるため）。⚠️ on のあいだは params が変わっても読み直す。
 * ⚠️ off のあいだは送らない。前に読んだ data は残る（呼ぶ側が on のときだけ見せる）。
 * ⚠️ 部品が出し直される（読み込み中に表を消す画面など）ときに on を保つなら、親で覚えて initial に渡し、onToggle で受け取る。
 * ⚠️ 読み込み中も表は操作できるように、呼ぶ側は loading のあいだ該当の場所だけを「取得中」にする（画面全体を止めない）。
 * ⚠️ スイッチの見た目は shared/ui/ToggleSwitch.tsx。
 *
 * @example
 *   const ad = useToggleGet<AdBudgetResponse>('marketing_ad_budget', params);
 *   <ToggleSwitch label="消化予算" checked={ad.on} onChange={ad.setOn} loading={ad.on && ad.loading} />
 * ─────────────────────────────────────────────
 */
type Options = { enabled?: boolean; initial?: boolean; onToggle?: (on: boolean) => void };

export const useToggleGet = <T,>(request: string, params: GatewayParams, { enabled = true, initial = false, onToggle }: Options = {}) => {
    const [on, setOnState] = useState(initial);
    const setOn = (next: boolean) => { setOnState(next); onToggle?.(next); };
    const result = useGatewayGet<T>(request, params, { enabled: enabled && on });
    return { on, setOn, ...result };
};
```

### frontend/src/shared/ui/ToggleSwitch.tsx（新規）
```tsx
import React from 'react';
import { useOnceStyle } from './useOnceStyle';

/**
 * 小さい ON／OFF のスイッチ（v2.2.373 新規。マーケティング用の表の「消化予算」から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ role="switch"・aria-checked（テスト・読み上げで分かる）。⚠️ loading のあいだは横に小さく回る印を出す（押せるまま）。
 * ⚠️ CSS はこのファイル（接頭辞 tgs_。useOnceStyle で1回だけ入れる）。表の見出しの横・カードの見出しの横に置く大きさ。
 * ⚠️ ② の GET と組み合わせるときは shared/hooks/useToggleGet.ts。
 *
 * @example
 *   <ToggleSwitch label="消化予算" checked={on} onChange={setOn} loading={loading} title="消化した広告費と単価を出す" />
 * ─────────────────────────────────────────────
 */
type Props = {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    loading?: boolean;
    title?: string;
    /** 頭のアイコン（Font Awesome のクラス。例 'fa-yen-sign'） */
    icon?: string;
};

const STYLE = `
.tgs_btn { display: inline-flex; align-items: center; gap: 6px; border: 1px solid #e5e7eb; background: #fff; border-radius: 999px;
           padding: 2px 10px 2px 4px; font-size: 11px; font-weight: 700; color: #4b5563; cursor: pointer; line-height: 18px; }
.tgs_btn:hover { background: #f8fafc; }
.tgs_btn:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
.tgs_btn[aria-checked="true"] { border-color: #bfdbfe; background: #eff6ff; color: #1d4ed8; }
.tgs_track { position: relative; width: 26px; height: 14px; border-radius: 999px; background: #cbd5e1; transition: background .15s; flex-shrink: 0; }
.tgs_track::after { content: ''; position: absolute; top: 2px; left: 2px; width: 10px; height: 10px; border-radius: 50%; background: #fff; transition: transform .15s; }
.tgs_btn[aria-checked="true"] .tgs_track { background: #2563eb; }
.tgs_btn[aria-checked="true"] .tgs_track::after { transform: translateX(12px); }
.tgs_spin { width: 10px; height: 10px; border: 2px solid #bfdbfe; border-top-color: #2563eb; border-radius: 50%; animation: tgs_rotate .8s linear infinite; }
@keyframes tgs_rotate { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .tgs_track, .tgs_track::after { transition: none; } .tgs_spin { animation-duration: 2.4s; } }
`;

const ToggleSwitch = ({ label, checked, onChange, loading = false, title, icon }: Props) => {
    useOnceStyle('tgs', STYLE);
    return (
        <button type="button" role="switch" aria-checked={checked} className="tgs_btn" title={title} onClick={() => onChange(!checked)}>
            <span className="tgs_track" aria-hidden="true" />
            {icon && <i className={`fa-solid ${icon}`} aria-hidden="true" />}
            {label}
            {loading && <span className="tgs_spin" role="status" aria-label="取得中" />}
        </button>
    );
};

export default ToggleSwitch;
```

### frontend/src/shared/format/unitPrice.ts（新規）
```ts
/**
 * 単価（広告費 ÷ 件数）と金額の表示（v2.2.373 新規。マーケティング用の消化予算から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ unitPrice は店舗別（shop/ShopOrder.tsx・ShopKaeru.tsx の unitPrice）と同じ式：Math.round(広告費 ÷ 件数)、件数が 0 なら null。
 *   ⚠️ 店舗別の画面は今は自分の関数を持っている（置き換えは別の版。丸めが同じなので置き換えても数は変わらない）。
 * ⚠️ yen は '¥1,234'。null は '―'。マイナスは '-¥1,234'。
 *
 * @example
 *   yen(unitPrice(1000000, 3))  // '¥333,333'
 *   yen(unitPrice(1000000, 0))  // '―'
 * ─────────────────────────────────────────────
 */
export const unitPrice = (budget: number, count: number): number | null =>
    count > 0 && Number.isFinite(budget) ? Math.round(budget / count) : null;

export const yen = (value: number | null): string =>
    value === null ? '―' : `${value < 0 ? '-' : ''}¥${Math.abs(Math.round(value)).toLocaleString()}`;
```

### frontend/src/components/marketing/QuadrantTable.tsx（変更。全文）
```tsx
import React from 'react';
import { Link } from 'react-router-dom';
import { useSortable } from '../../shared/hooks/useSortable';
import { SortIcon } from '../rankingUi';
import { useToggleGet } from '../../shared/hooks/useToggleGet';
import type { GatewayParams } from '../../shared/hooks/useGatewayGet';
import ToggleSwitch from '../../shared/ui/ToggleSwitch';
import { yen } from '../../shared/format/unitPrice';
import type { AdBudgetResponse, AdBudgetView } from './adBudget';
import { adBudgetId, adBudgetView, sumAdBudget } from './adBudget';
import type { QuadrantId, RiskLevel, ShopRow, Totals } from './quadrantCalc';
import { QUADRANTS, RISK_LEVELS, fmtRate, rateOf, totalOf } from './quadrantCalc';

/**
 * マーケティング用：象限ごとの店舗の表（v2.2.344 新規）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 列は 店舗・総反響・来場・来場率・次アポ・契約・契約率・目標達成率。件数の下の小さい％は前の段からの歩留まり（4半期サマリーと同じ。切り捨て）。
 *   来場 … 来場 ÷ 総反響 ／ 次アポ … 次アポ ÷ 来場 ／ 契約率 … 契約 ÷ 来場 ／ 来場率 … 来場 ÷ 来場目標 ／ 目標達成率 … 契約実績 ÷ 予算
 * ⚠️ 見出しを押すと並べ替え（shared/hooks/useSortable）。⚠️ 先頭の「合計」の行は動かさない（率は合計した数から出す）。
 * ⚠️ 見た目は GoogleReview（gr_table）に合わせた。CSS は MarketingQuadrant.tsx の MQ_CSS（mq_ の接頭辞）。
 * ⚠️ quadrant が null の表は「判定できない店舗」（来場目標か予算が0）。
 * ⚠️ v2.2.348 店舗名はチームサマリーのその店舗へのリンク（linkOf。期間・事業を引き継ぐ）。⚠️ 行を押したとき（選ぶ）とは別に動く。
 * ⚠️ v2.2.345 危険の表だけ、店舗名の横に危険度の札、店舗の次に「危険度」の列（充足率）を出し、はじめは危険度の高い順（充足率の低い順）に並べる。
 * ⚠️ v2.2.373 表の上の「消化予算」のトグル（表ごと）。入れるたびに ② の GET `marketing_ad_budget` を読み、各行の下に2段目
 *   （消化広告費・反響日起算の各単価・必要予算・過不足。adBudget.ts）を出す。⚠️ 読み込み中は2段目のセルだけが点滅し、表は操作できる。
 *   ⚠️ 2段目は上の行と同じ列にそろえる（総反響の下＝反響単価、来場の下＝来場単価、次アポの下＝次アポ単価、契約の下＝契約単価、契約率の下＝必要予算、目標達成率の下＝過不足）。
 * ─────────────────────────────────────────────
 */
type Props = {
    quadrant: QuadrantId | null;
    rows: ShopRow[];
    /** 全体のときは店舗の横に事業を出す */
    showDivision: boolean;
    selectedId: string | null;
    onSelect: (id: string) => void;
    /** 店舗名のリンク先（v2.2.348。チームサマリー） */
    linkOf?: (r: ShopRow) => string;
    /** 消化予算の GET の条件（v2.2.373。division・startMonth・endMonth）と、応答が今の条件のものかを見るための事業部・最初と最後の月（'YYYY-MM'） */
    adParams: GatewayParams;
    adExpect: { division: string; first: string; last: string };
    /** トグルの ON／OFF（⚠️ 親で覚える。期間を変えると表が出し直されるため） */
    adOn: boolean;
    onAdOnChange: (on: boolean) => void;
};

type SortKey = 'shop' | 'fulfillment' | 'register' | 'interview' | 'visitRate' | 'appointment' | 'contract' | 'contractRate' | 'achievementRate';
type Column = { key: SortKey; label: string; note: string };
const SHOP_COLUMN: Column = { key: 'shop', label: '店舗', note: '' };
/** 危険の表だけ（⚠️ 充足率の低い＝危険度の高い順が先） */
const RISK_COLUMN: Column = { key: 'fulfillment', label: '危険度', note: '充足率' };
const NUM_COLUMNS: Column[] = [
    { key: 'register', label: '総反響', note: '' },
    { key: 'interview', label: '来場', note: '÷総反響' },
    { key: 'visitRate', label: '来場率', note: '÷来場目標' },
    { key: 'appointment', label: '次アポ', note: '÷来場' },
    { key: 'contract', label: '契約', note: '' },
    { key: 'contractRate', label: '契約率', note: '契約÷来場' },
    { key: 'achievementRate', label: '目標達成率', note: '契約実績÷予算' },
];

const n = (v: number): string => v.toLocaleString();

/** 店舗名以外のセル（合計の行と店舗の行で同じ） */
const NumCells = ({ r }: { r: Totals }) => (
    <>
        <td className="mq_td mq_num">{n(r.register)}</td>
        <td className="mq_td mq_num">{n(r.interview)}<span className="mq_sub">{fmtRate(rateOf(r.interview, r.register))}</span></td>
        <td className="mq_td mq_num mq_axis">{fmtRate(r.visitRate)}<span className="mq_sub">目標 {n(r.visitGoal)}</span></td>
        <td className="mq_td mq_num">{n(r.appointment)}<span className="mq_sub">{fmtRate(rateOf(r.appointment, r.interview))}</span></td>
        <td className="mq_td mq_num">{n(r.contract)}</td>
        <td className="mq_td mq_num">{fmtRate(r.contractRate)}</td>
        <td className="mq_td mq_num mq_axis">{fmtRate(r.achievementRate)}<span className="mq_sub">{n(r.actual)} / 予算 {n(r.budget)}</span></td>
    </>
);

/** 消化予算の2段目の状態 */
type AdState = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ok'; view: AdBudgetView | null };

/** 2段目の1セル（小さい見出し＋金額）。⚠️ 読み込み中は点滅する棒 */
const AdCell = ({ state, label, value, note, className = '', title }: { state: AdState; label: string; value: (v: AdBudgetView) => React.ReactNode; note?: (v: AdBudgetView) => string; className?: string; title?: (v: AdBudgetView) => string }) => {
    if (state.kind === 'loading') return <td className={`mq_td mq_num mq_ad ${className}`}><span className="mq_ad_label">{label}</span><span className="mq_skel" aria-hidden="true" /></td>;
    const v = state.kind === 'ok' ? state.view : null;
    return (
        <td className={`mq_td mq_num mq_ad ${className}`} title={v && title ? title(v) : undefined}>
            <span className="mq_ad_label">{label}</span>
            {v ? value(v) : '―'}
            {v && note && <span className="mq_sub">{note(v)}</span>}
        </td>
    );
};

/** 過不足（マイナス＝不足は赤、プラス＝余剰は緑） */
const Gap = ({ gap }: { gap: number | null }) => (gap === null
    ? <>―</>
    : <span className={gap < 0 ? 'mq_gap_short' : 'mq_gap_over'}>{gap < 0 ? '不足 ' : '余剰 '}{yen(Math.abs(gap))}</span>);

/** 2段目の行（店舗の行・合計の行の下） */
const AdRow = ({ state, isDanger, total = false }: { state: AdState; isDanger: boolean; total?: boolean }) => {
    const count = (n: number, kind: string) => `消化広告費 ÷ ${kind} ${n.toLocaleString()} 件（反響日起算）`;
    return (
        <tr className={`mq_adrow${total ? ' mq_adrow_total' : ''}`}>
            <td className="mq_td mq_ad mq_ad_shop">
                <span className="mq_ad_label"><i className="fa-solid fa-yen-sign" aria-hidden="true" /> 消化広告費</span>
                {state.kind === 'loading' ? <span className="mq_skel" aria-hidden="true" />
                    : state.kind === 'error' ? <span className="mq_ad_error">{state.message}</span>
                        : state.view ? yen(state.view.adSpend) : '―'}
            </td>
            {isDanger && <td className="mq_td mq_ad" />}
            <AdCell state={state} label="反響単価" value={v => yen(v.registerUnit)} title={v => count(v.register, '総反響')} />
            <AdCell state={state} label="来場単価" value={v => yen(v.interviewUnit)} title={v => count(v.interview, '来場')} />
            <td className="mq_td mq_ad" />
            <AdCell state={state} label="次アポ単価" value={v => yen(v.appointmentUnit)} title={v => count(v.appointment, '次アポ')} />
            <AdCell state={state} label="契約単価" value={v => yen(v.contractUnit)} title={v => count(v.contract, '契約')} className="mq_ad_key" />
            <AdCell state={state} label="必要予算" value={v => yen(v.required)} note={v => `目標 ${v.target.toLocaleString()} 件 × 契約単価`} className="mq_ad_key" />
            <AdCell state={state} label="過不足" value={v => <Gap gap={v.gap} />} title={() => '消化広告費 − 必要予算'} />
        </tr>
    );
};

/** 危険度の札 */
const RiskBadge = ({ risk }: { risk: RiskLevel }) => (
    <span className="mq_risk" style={{ background: RISK_LEVELS[risk].color }} title={`危険度 ${RISK_LEVELS[risk].label}`}>{RISK_LEVELS[risk].label}</span>
);

const QuadrantTable: React.FC<Props> = ({ quadrant, rows, showDivision, selectedId, onSelect, linkOf, adParams, adExpect, adOn, onAdOnChange }) => {
    const isDanger = quadrant === 'danger';
    const { sorted, toggle, sort } = useSortable(rows as unknown as Record<string, unknown>[], isDanger ? { key: 'fulfillment', dir: 'asc' } : { key: 'achievementRate', dir: 'desc' });
    const list = sorted as unknown as ShopRow[];
    const q = quadrant ? QUADRANTS[quadrant] : null;
    const total = totalOf(rows);
    const columns = isDanger ? [SHOP_COLUMN, RISK_COLUMN, ...NUM_COLUMNS] : [SHOP_COLUMN, ...NUM_COLUMNS];

    // v2.2.373 消化予算（⚠️ 今の条件と違う応答＝前の条件の読み込みは使わない）
    const ad = useToggleGet<AdBudgetResponse>('marketing_ad_budget', adParams, { initial: adOn, onToggle: onAdOnChange });
    const adData = ad.data && ad.data.division === adExpect.division && ad.data.months[0] === adExpect.first && ad.data.months[ad.data.months.length - 1] === adExpect.last ? ad.data : null;
    const adById = new Map((adData?.shops ?? []).map(s => [adBudgetId(s), s]));
    const adStateOf = (r: ShopRow | null): AdState => {
        if (ad.error) return { kind: 'error', message: ad.error };
        if (!adData) return { kind: 'loading' };
        if (r === null) return { kind: 'ok', view: adBudgetView(sumAdBudget(rows.flatMap(x => adById.get(x.id) ?? [])), total.budget) };
        const s = adById.get(r.id);
        return { kind: 'ok', view: s ? adBudgetView(s, r.budget) : null };
    };
    return (
        <section className="mq_qcard" style={{ borderTopColor: q?.color ?? '#9ca3af' }} aria-label={q ? q.label : '判定できない店舗'} data-quadrant={quadrant ?? 'none'}>
            <div className="mq_qhead">
                <span className="mq_badge" style={{ background: q?.color ?? '#9ca3af' }}>{q ? `${q.rank}. ${q.label}` : '判定できない'}</span>
                <span className="mq_qcount">{rows.length} 店舗</span>
                {rows.length > 0 && (
                    <ToggleSwitch label="消化予算" icon="fa-yen-sign" checked={ad.on} onChange={ad.setOn} loading={ad.on && ad.loading}
                        title="各店舗の下に、消化した広告費・各単価（反響日起算）・契約目標に必要な広告予算・過不足を出します" />
                )}
                <span className="mq_qnote">{q ? `${q.summary} ／ ${q.action}` : '来場目標か予算が 0 のため、率が出ず象限に入れられない店舗'}</span>
            </div>
            {rows.length === 0 ? (
                <div className="mq_empty">この象限の店舗はありません</div>
            ) : (
                <>
                    <div className="mq_table_wrap">
                        <table className="mq_table">
                            <thead>
                                <tr>
                                    {columns.map(c => (
                                        <th key={c.key} className={`mq_th mq_th_sort${c.key === 'shop' ? ' mq_th_shop' : ''}`} onClick={() => toggle(c.key, c.key === 'shop' || c.key === 'fulfillment' ? 'asc' : 'desc')}
                                            aria-sort={sort?.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                                            {c.label}<SortIcon active={sort?.key === c.key} order={sort?.dir ?? 'desc'} />
                                            {c.note && <span className="mq_th_note">{c.note}</span>}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="mq_total">
                                    <td className="mq_td mq_shop">合計</td>
                                    {isDanger && <td className="mq_td mq_num">―</td>}
                                    <NumCells r={total} />
                                </tr>
                                {ad.on && <AdRow state={adStateOf(null)} isDanger={isDanger} total />}
                                {list.map(r => (
                                    <React.Fragment key={r.id}>
                                        <tr id={`mq-row-${r.id}`} className={`mq_row${r.id === selectedId ? ' is_selected' : ''}`} onClick={() => onSelect(r.id)} data-risk={r.risk ?? undefined}>
                                            <td className="mq_td mq_shop">
                                                {linkOf
                                                    ? <Link className="mq_shop_link" to={linkOf(r)} onClick={(e) => e.stopPropagation()} title={`${r.shop} のチームサマリーを開く`}>{r.shop}</Link>
                                                    : r.shop}{r.risk && <span className="mq_risk_after"><RiskBadge risk={r.risk} /></span>}
                                                <span className="mq_sub mq_sub_left">{showDivision ? `${r.division === 'spec' ? '建売' : '注文'}・` : ''}{r.section}</span>
                                            </td>
                                            {isDanger && (
                                                <td className="mq_td mq_num">
                                                    {r.risk ? <span style={{ color: RISK_LEVELS[r.risk].color, fontWeight: 700 }}>{RISK_LEVELS[r.risk].label}</span> : '―'}
                                                    <span className="mq_sub">{fmtRate(r.fulfillment)}</span>
                                                </td>
                                            )}
                                            <NumCells r={r} />
                                        </tr>
                                        {ad.on && <AdRow state={adStateOf(r)} isDanger={isDanger} />}
                                    </React.Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {ad.on && (
                        <div className="mq_ad_note">
                            下の段（消化予算）：消化広告費は店舗別広告費と同じ販促費の合計です。各単価は 消化広告費 ÷ 件数 で、件数は<b>反響日起算</b>（期間に反響があったお客様のうち、その段まで進んだ人。上の段の件数とは数え方が違います）。
                            必要予算 ＝ 契約目標（予算）× 契約単価、過不足 ＝ 消化広告費 − 必要予算 です。
                        </div>
                    )}
                </>
            )}
        </section>
    );
};

export default QuadrantTable;
```

### 差分（registry.ts・express_proxy.php・db.php・MarketingQuadrant.tsx・shared/README.md）
```diff
diff --git a/backend-express/src/gateway/registry.ts b/backend-express/src/gateway/registry.ts
index 555c3f81c..116b1fea8 100644
--- a/backend-express/src/gateway/registry.ts
+++ b/backend-express/src/gateway/registry.ts
@@ -58,6 +58,7 @@ import { runShop, runShopPeriod } from '../features/shop';
 import { runInside, runInsideWeek } from '../features/inside';
 import { runQuarterSummary } from '../features/quarterSummary';
 import { runMarketingQuadrant } from '../features/marketing/quadrant';
+import { runMarketingAdBudget } from '../features/marketing/adBudget';
 import { runMenuItems } from '../features/menuItems';
 import { runUserState, runUserStateSave } from '../features/userState';
 import { runBookmarks, runBookmarkSave } from '../features/bookmarks';
@@ -2506,6 +2507,19 @@ register({
   },
 });
 
+// ⚠️ v2.2.373 マーケティング用の消化予算（GET。② だけ。Master のみ。features/marketing/adBudget.ts。予備は無い）
+register({
+  request: 'marketing_ad_budget',
+  summary: 'マーケティング用：店舗ごとの消化広告費と反響日起算の総反響・来場・次アポ・契約（division=order/spec/all・startMonth/endMonth=YYYYMM）',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'master',
+  handler: async (ctx) => {
+    const result = await runMarketingAdBudget(ctx.body as Record<string, unknown>);
+    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
+    return result.body;
+  },
+});
+
 // ⚠️ v2.2.336 ISカレンダーの1週間分（GET。② だけ。予備は画面が上の inside:list に切り替える）
 register({
   request: 'inside_week',
diff --git a/backend/src/core/db.php b/backend/src/core/db.php
index a4aaec32d..aa8692087 100644
--- a/backend/src/core/db.php
+++ b/backend/src/core/db.php
@@ -63,6 +63,8 @@ const GET_ALLOWED_REQUESTS = [
     'quarter_summary',
     // ⚠️ v2.2.344 マーケティング用（② 専用。Master のみ。予備は無い）
     'marketing_quadrant',
+    // ⚠️ v2.2.373 マーケティング用の消化予算（② 専用。Master のみ。予備は無い）
+    'marketing_ad_budget',
     // ⚠️ v2.2.347 カレンダーのイベント内容の候補（② 専用。社内キャンペーンの保存 internal_campaign_save は POST なのでここには入れない）
     'calendar_contents_suggest',
     // ⚠️ v2.2.349 紹介キャンペーンの反響一覧（1ページ分）・サマリー（② 専用。反響一覧の予備は POST の inquiry_introductory）
diff --git a/backend/src/core/express_proxy.php b/backend/src/core/express_proxy.php
index 8595dfc18..b3d07b370 100644
--- a/backend/src/core/express_proxy.php
+++ b/backend/src/core/express_proxy.php
@@ -475,6 +475,8 @@ function expressProxyRequests(): array
         'quarter_summary',
         // ⚠️ v2.2.344: マーケティング用（GET。② だけ。features/marketing/quadrant.ts）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
         'marketing_quadrant',
+        // ⚠️ v2.2.373: マーケティング用の消化予算（GET。② だけ。features/marketing/adBudget.ts）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
+        'marketing_ad_budget',
         // ⚠️ v2.2.347: カレンダーのイベント内容の候補（GET）・社内キャンペーンの保存（POST）。② だけ（features/calendarContents.ts）。⚠️ 候補は db.php の GET_ALLOWED_REQUESTS にも入れてある
         'calendar_contents_suggest',
         'internal_campaign_save',
@@ -1122,6 +1124,8 @@ function expressProxyExclusive(): array
         'quarter_summary',
         // ⚠️ v2.2.344: マーケティング用（② だけ）
         'marketing_quadrant',
+        // ⚠️ v2.2.373: マーケティング用の消化予算（② だけ）
+        'marketing_ad_budget',
         // ⚠️ v2.2.347: カレンダーのイベント内容の候補・社内キャンペーンの保存（② だけ）
         'calendar_contents_suggest',
         'internal_campaign_save',
diff --git a/frontend/src/components/marketing/MarketingQuadrant.tsx b/frontend/src/components/marketing/MarketingQuadrant.tsx
index 14682a4e5..8ce6099b7 100644
--- a/frontend/src/components/marketing/MarketingQuadrant.tsx
+++ b/frontend/src/components/marketing/MarketingQuadrant.tsx
@@ -26,7 +26,8 @@ import { DIVISION_LABEL, QUADRANTS, QUADRANT_ORDER, RISK_LEVELS, RISK_LIMITS, RI
  *     ⚠️ 6月に開くと先月は5月なので、前の期の6月〜5月（まるごと1期）になる。
  *   ⚠️ URL にも出す（division・startMonth・endMonth・mode。既定の値は出さない。ほかのパラメータは残す）。
  * ⚠️ v2.2.345 グラフの題を「店舗評価マトリクス」に。危険の店舗は危険度（高・中・低）で点の赤の濃さを変え、カードに内訳を出す（分け方は quadrantCalc.ts の RISK_LIMITS）。
- * ⚠️ 部品は共通（shared/）：操作カード・期間・切り替えボタン・4象限のグラフ・並べ替え。⚠️ BI の画面を足すときも同じ部品で組む。
+ * ⚠️ v2.2.373 表ごとの「消化予算」のトグル（QuadrantTable.tsx・adBudget.ts。② の GET `marketing_ad_budget`）。
+ * ⚠️ 部品は共通（shared/）：操作カード・期間・切り替えボタン・4象限のグラフ・並べ替え・ON／OFF のスイッチ（ToggleSwitch・useToggleGet）。⚠️ BI の画面を足すときも同じ部品で組む。
  * ⚠️ 見た目は GoogleReview（KPI カード・注意書きの枠・表）。CSS はこのファイルの MQ_CSS（mq_ の接頭辞）。
  * ─────────────────────────────────────────────
  */
@@ -83,6 +84,11 @@ const MarketingQuadrant = () => {
     }, [division, period, mode, searchParams, setSearchParams]);
 
     const params = useMemo(() => ({ division, startMonth: toParam(period.start), endMonth: toParam(period.end) }), [division, period]);
+    // v2.2.373 表の「消化予算」（応答が今の条件のものかを見る）
+    const adExpect = useMemo(() => ({ division, first: period.start, last: period.end }), [division, period]);
+    // ⚠️ トグルは表ごと。⚠️ 読み込み中は表を消して出し直すので、ON／OFF はここで覚える（期間・事業部を変えても ON のまま読み直す）
+    const [adOn, setAdOn] = useState<Record<QuadrantId | 'none', boolean>>({ good: false, visit: false, closing: false, danger: false, none: false });
+    const adToggle = (q: QuadrantId | 'none') => ({ adOn: adOn[q], onAdOnChange: (on: boolean) => setAdOn(s => ({ ...s, [q]: on })) });
     const { data: raw, loading, error } = useGatewayGet<QuadrantResponse>('marketing_quadrant', params, { enabled: isMaster });
     // ⚠️ 条件と違う応答（読み込み中の前の条件）は使わない
     const data = raw && raw.division === division && raw.months[0] === period.start && raw.months[raw.months.length - 1] === period.end ? raw : null;
@@ -209,12 +215,12 @@ const MarketingQuadrant = () => {
 
                     <div className="mq_grid">
                         {QUADRANT_ORDER.map(q => (
-                            <QuadrantTable key={q} quadrant={q} rows={byQuadrant[q]} showDivision={division === 'all'} selectedId={selectedId} onSelect={select} linkOf={teamSummaryLink} />
+                            <QuadrantTable key={q} quadrant={q} rows={byQuadrant[q]} showDivision={division === 'all'} selectedId={selectedId} onSelect={select} linkOf={teamSummaryLink} adParams={params} adExpect={adExpect} {...adToggle(q)} />
                         ))}
                     </div>
                     {byQuadrant.none.length > 0 && (
                         <div className="mt-3">
-                            <QuadrantTable quadrant={null} rows={byQuadrant.none} showDivision={division === 'all'} selectedId={selectedId} onSelect={select} linkOf={teamSummaryLink} />
+                            <QuadrantTable quadrant={null} rows={byQuadrant.none} showDivision={division === 'all'} selectedId={selectedId} onSelect={select} linkOf={teamSummaryLink} adParams={params} adExpect={adExpect} {...adToggle('none')} />
                         </div>
                     )}
 
@@ -290,6 +296,21 @@ const MQ_CSS = `
 .mq_row.is_selected > .mq_shop { box-shadow: inset 3px 0 0 #2563eb; }
 
 .mq_note { font-size: 11px; color: #6b7280; line-height: 1.8; margin-top: 10px; }
+
+/* v2.2.373 消化予算の2段目（上の行と同じ列。薄い青の地で上の行とひとまとまりに見せる） */
+.mq_adrow > .mq_td { background: #f8fbff; border-bottom: 1px solid #e5e7eb; padding-top: 3px; padding-bottom: 6px; font-size: 11px; color: #334155; }
+.mq_adrow_total > .mq_td { background: #eef4fc; font-weight: 700; }
+.mq_ad_label { display: block; font-size: 9px; font-weight: 600; color: #64748b; line-height: 1.3; }
+.mq_ad_shop { text-align: left; }
+.mq_ad_key { font-weight: 700; color: #1e3a8a; }
+.mq_ad_error { color: #b91c1c; font-size: 10px; white-space: normal; }
+.mq_gap_short { color: #dc2626; font-weight: 700; }
+.mq_gap_over { color: #16a34a; font-weight: 700; }
+.mq_skel { display: inline-block; width: 64px; height: 10px; border-radius: 4px; vertical-align: middle;
+           background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%); background-size: 200% 100%; animation: mq_shimmer 1.2s linear infinite; }
+@keyframes mq_shimmer { to { background-position: -200% 0; } }
+@media (prefers-reduced-motion: reduce) { .mq_skel { animation: none; } }
+.mq_ad_note { font-size: 10px; color: #6b7280; line-height: 1.7; padding: 6px 12px 8px; border-top: 1px solid #eef0f3; }
 @media (prefers-reduced-motion: reduce) { * { scroll-behavior: auto !important; } }
 `;
 
diff --git a/frontend/src/shared/README.md b/frontend/src/shared/README.md
index a9753cc79..df34dcefb 100644
--- a/frontend/src/shared/README.md
+++ b/frontend/src/shared/README.md
@@ -15,6 +15,7 @@
 | `hooks/useDebounce.ts` | 入力欄の値を、打ち終わって少し待ってから確定させる（`inputValue` は欄に、`debouncedValue` は絞り込み・通信に使う）。1文字ごとに読みに行かない。v2.2.346 で database/useDebounce.ts から移した（あちらは渡し直しているだけ） | 顧客DB（注文・建売・中古・仲介業者・物件）・SatBaseデータベース・仕入案件一覧・業者マスタ |
 | `hooks/useInView.ts` | 要素が画面に見えたら true（一度見えたら true のまま）。スクロールの枠の中なら `root` にその枠を渡す。`active` が false のあいだは見張らない（上の部品の読み込み中など）。見えるまで読み込まないときに使う（v2.2.352〜） | チームサマリーの反響MAP・Meta 広告・市況情報・競合サマリー |
 | `hooks/useColumnVisibility.ts` | 表に出す列をチェックボックスで選ぶ（`ColumnDef` の `hidden` ははじめ出さない・`fixed` は外せない）。選び方は人ごとに user_state の `columns.<画面>` に残す（名前は shared/userState/keys.ts と ② の USER_STATE_KEYS に足す）。選ぶ欄は `ui/ColumnToggle.tsx`（v2.2.367〜） | 土地情報 |
+| `hooks/useToggleGet.ts` | トグルを入れたときだけ ② の GET を送る（入れるたびに読み直す・切ると送らない）。`useGatewayGet` の上に ON／OFF を足したもの。部品が出し直される画面では、ON／OFF を親で覚えて `initial`・`onToggle` で渡す。スイッチの見た目は `ui/ToggleSwitch.tsx`（v2.2.373〜） | マーケティング用（表ごとの消化予算） |
 | `hooks/useSortable.ts` | 見出しを押して表を並べ替える（同じ列でもう一度押すと逆・空は最後・先頭の合計の行を固定できる）。v2.2.344 で teamSummary/teamSummaryRules.ts から移した（あちらは渡し直しているだけ） | チームサマリー・マーケティング用・Meta 広告の表（meta/MetaAdsTable.tsx）・アクセス記録（画面ごと・担当者ごと）・チームサマリーの市況情報 |
 
 ## browser
@@ -60,6 +61,7 @@
 | ファイル | 何をするか | 使っている画面 |
 |---|---|---|
 | `format/ratio.ts` | 歩留まり（○○率）の割り算 `rate`（小数1桁の %。分母0は null）と表示 `percent`（'12.5%'／'—'）・2つをまとめた `pctOf`。⚠️ 丸めの違う古い関数（toFixed だけ・切り上げ・整数）は数字が 0.1 ずれるので、同じ丸めのものだけ置き換える（v2.2.367〜） | 営業別契約率・紹介キャンペーンサマリー・重複反響サマリー |
+| `format/unitPrice.ts` | 単価（広告費 ÷ 件数）`unitPrice`（四捨五入・件数0は null。店舗別広告費の unitPrice と同じ式）と金額の表示 `yen`（'¥1,234'／'―'）（v2.2.373〜） | マーケティング用（消化予算） |
 | `format/mediumLabel.ts` | 反響媒体の「公式LINE」を「ALLGRIT」と表示する（`mediumLabel`）。絞り込みで両方を同じ媒体として比べる（`mediumIncludes`） | 反響一覧（注文・建売・中古）・重複の札・顧客DB（注文・建売・中古）・顧客の編集（反響媒体・商談ステップ）・物件の登録／集計・反響MAP・販促媒体別広告費・店舗別広告費・店舗別反響推移・販促媒体別反響推移（注文・建売）・予算の表・予算の経理・失注一覧・顧客の一覧の小窓・商談記録・重複反響の集計・Claude による分析のグラフ |
 
 ## map
@@ -134,4 +136,5 @@ Meta 広告（自社）の成果（v2.2.355〜）。
 | `ui/TagListInput.tsx` | 言葉を1つずつ「追加」してリストにする入力（候補つき・↑↓と Enter・札の「削除」）。`TagChips` は札を見せるだけ（v2.2.347〜）。`iconOf` で札の頭にアイコン（v2.2.348〜） | カレンダー（イベント内容・社内キャンペーン） |
 | `ui/contentIcons.ts` | イベント内容の言葉 → Font Awesome のアイコン（ギフト・抽選・お菓子・車…。当たらなければ星）。`contentIconOf` を `iconOf` に渡す（v2.2.348〜） | カレンダー（イベント内容・社内キャンペーン） |
 | `ui/SegmentToggle.tsx` | 2〜3択の切り替えボタン（選んでいるのは rk_btn、ほかは rk_btn_ghost。aria-pressed）。操作カードの中に置く（v2.2.344〜） | マーケティング用（相対評価／絶対評価）・チームサマリーの市況情報 |
-| `ui/useOnceStyle.ts` | コンポーネントの CSS を `<head>` に1回だけ入れる（同じ部品を何個も出すとき用） | 上の4つ |
+| `ui/ToggleSwitch.tsx` | 小さい ON／OFF のスイッチ（role="switch"・aria-checked・頭のアイコン・読み込み中の回る印）。表やカードの見出しの横に置く。接頭辞 `tgs_`（useOnceStyle）（v2.2.373〜） | マーケティング用（表ごとの消化予算） |
+| `ui/useOnceStyle.ts` | コンポーネントの CSS を `<head>` に1回だけ入れる（同じ部品を何個も出すとき用） | 上の4つ・ToggleSwitch |
```

### backend/scripts/sql/2026-12-10_update_log_2.2.373.sql（先頭。末尾は業務ガイドの記事の SQL）
```sql
-- =====================================================================
-- v2.2.373 マーケティング用：消化予算（契約単価から必要な広告予算と過不足）＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- ⚠️ 表は変えない（業務ガイドの記事だけ）。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.373', '2026-12-10', 'マーケティング用の4つの表に「消化予算」の切り替えを付けました。消化した広告費・各単価（反響日起算）と、契約目標に必要な広告予算・過不足を店舗ごとに見られます。');
```
