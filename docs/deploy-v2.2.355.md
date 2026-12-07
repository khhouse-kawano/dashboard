デプロイ手順 v2.2.355　チームサマリーに Meta 広告 ＋ 会員登録の建物名 ＋ アクセス記録の部品化 ＋ 昨対の矢印を塗りつぶし・実数の差

⚠️ v2.2.354 のあと（v2.2.355 のブランチは v2.2.354 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行。`tracking_touches` に索引 `idx_tracking_touches_site_content`（site_id, created_at, utm_content）を足す。テーブル定義書（tracking_touches）。業務ガイド3本（チームサマリー（注文・建売）・アクセス解析・アクセス記録） | ① DB `backend/scripts/sql/2026-12-07_update_log_2.2.355.sql` |
| 2 | 新しい request 2つ。`team_summary_meta`（GET。チームサマリーの Meta 広告）・`member_address_backfill`（POST・合い言葉。会員登録の住所に建物名を足す） | ② VPS `backend-express`（features/teamSummary/meta.ts・features/memberEntry/addressBackfill.ts・gateway/registry.ts） |
| 3 | 上の2つを ① の許可リストに入れる（`express_proxy.php` の2つのリスト。GET の `team_summary_meta` は `db.php` の `GET_ALLOWED_REQUESTS`、トークンの無い `member_address_backfill` は `request_auth.php` の `REQUEST_AUTH_PUBLIC`） | ① PHP `backend/src/core/`（express_proxy.php・db.php・request_auth.php） |
| 4 | チームサマリーの反響MAP の下に「Meta 広告」。アクセス解析の詳細の Meta 広告の表を共通の部品（shared/meta/MetaAdsTable.tsx）にして両方で使う。並べ替えの見出しの共通部品（shared/ui/SortableTh.tsx）。販促媒体ごとの昨対の矢印を塗りつぶしの SVG にし（色は一段淡い #22c55e・#ef4444）、総反響〜契約の4列すべてに付けて実数の差で比べる（下の「昨年 ○・±○」も実数の差。以前は「±○%」）。アクセス記録を components/accessLog/ に移して部品に分ける（見た目・URL は同じ） | ① 画面 `frontend` |
| 5 | 会員登録の取り込みで、KH・なごみ・JH も「ビル名・建物名・番号」を住所の後ろにつなげる。過去の分を補う GAS（MemberAddressBackfill.gs）を新しく作る | GAS（MEMBERtoDashboard.gs・MemberAddressBackfill.gs） |

- ② の環境変数は足さない（合い言葉は今までの `MEMBER_ENTRY_KEY`）。
- `member_entry`（② の entry.ts・① の member_entry.php）は変えない。住所は今までどおり GAS が組み立てて `building` の列にまとめて入る。GAS が建物名までつなげて送るようになるだけ。

## 順序
```
1. GitHub で v2.2.355 を production へマージ（PR。v2.2.354 のあと）
2. ① SQL：2026-12-07_update_log_2.2.355.sql   ← 1回だけ
3. ① PHP：core/express_proxy.php・core/db.php・core/request_auth.php を上げる
4. ② VPS：取り込んで express-api を作り直す
5. ① 画面：ビルドして上げる
6. GAS：MEMBERtoDashboard.gs を差し替え、MemberAddressBackfill.gs を足す
7. GAS：MEMBERaddressBackfillDryRun → 件数を確かめてから MEMBERaddressBackfill（1回だけ）
```
- ⚠️ 2 の索引は無くても動く（遅いだけ。ローカルで着地の集計が 7.4秒 → 1.4秒）。
- ⚠️ 5 を 4 より先にしても止まらない（Meta 広告の枠に「読み込めませんでした」と出るだけ。ほかの部品は今までどおり）。
- ⚠️ 7 は 3・4 のあと（② と ① の許可リストが無いと 404）。

### 手順2　【① SQL】
```bash
mysql < 2026-12-07_update_log_2.2.355.sql
```
- `ALTER TABLE tracking_touches ADD INDEX …` は数十万行あるので数秒〜十数秒かかる。⚠️ 2回流すと `Duplicate key name` で止まる（害は無い。その後の定義書・記事の SQL は流れない → 2回目は ALTER の行を除いて流す）。
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW INDEX FROM tracking_touches WHERE Key_name = 'idx_tracking_touches_site_content';   -- 3行
SELECT title, updated_by FROM guide_article WHERE title IN ('チームサマリー（注文・建売）', 'アクセス解析', 'アクセス記録');
SELECT updated_version FROM table_definition WHERE table_name = 'tracking_touches';      -- 2.2.355
```

### 手順3　【① PHP】
`backend/src/core/` の3つを ① の `/dashboard/api/gateway/core/` に上げる。
- express_proxy.php（`team_summary_meta`・`member_address_backfill` を2つのリストに）
- db.php（`GET_ALLOWED_REQUESTS` に `team_summary_meta`）
- request_auth.php（`REQUEST_AUTH_PUBLIC` に `member_address_backfill`）

### 手順4　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
git log -1 --oneline
```
```bash
dcp build express-api
dcp up -d express-api
dcp ps express-api
```
- `git log` が v2.2.355 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

### 手順6　【GAS】
会員登録の取り込み（トリガー MEMBERtoDashboard）の GAS のプロジェクトで：
1. `MEMBERtoDashboard.gs` を `backend/scripts/gas/MEMBERtoDashboard.gs` の中身に差し替える（関数名・トリガーはそのまま）
2. 同じプロジェクトにファイルを足し、`backend/scripts/gas/MemberAddressBackfill.gs` の中身を貼る（⚠️ トリガーは付けない）

### 手順7　【GAS】過去の会員登録の住所に建物名を足す（1回だけ）
1. `MEMBERaddressBackfillDryRun` を実行 → 実行ログで「【試し】書き換える件数 顧客台帳 ○（見送り ○）・反響 ○（見送り ○）」と「例 … → …」を確かめる。何も書き換えない
2. よければ `MEMBERaddressBackfill` を実行 → 「書き換えた件数 …」
3. もう一度 `MEMBERaddressBackfillDryRun` を実行すると、書き換える件数が 0 になる
- 書き換えるのは、メールが一致して `hp_campaign` に「会員登録」を含む顧客台帳（master_data）の住所①（full_address）と、反響（inquiry_customer）の住所（building。pref・city・street が空の行）。
- ⚠️ 今の住所が新しい住所の先頭と同じとき（建物名を足すだけのとき）か、今の住所が空のときだけ書き換える。営業が手で直した住所は書き換えない（ログの「見送り」）。台帳を書き換えたら `master_data_log` に前後が残る（staff は「会員登録の住所の補完」）。
- ⚠️ 時間切れ（5分）のときはログに出る。もう一度動かせば最初から読み直す（書き換え済みは飛ばされる）。

## 終わったら（動作確認）
1. トークン無しで 401（① を通って ② に届いている）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=team_summary_meta&division=order"
   curl -s -X POST -H "Content-Type: application/json" -d '{"request":"member_address_backfill","key":"x","items":"[]"}' "https://khg-marketing.info/dashboard/api/gateway/"
   ```
   1本目は 401（認証が必要です）、2本目は 401（合い言葉が違います）。404 なら許可リストの漏れ。
2. 「チームサマリー」→ 上の「Meta 広告」：店舗で「KH加世田店」を選ぶと、表の上に「突き合わせ：KH加世田店（加世田店・【加世田】）」、広告セット「鹿児島店_加世田店」「加世田店」の広告が出る。費用の見出しを押すと少ない順（▲）。
3. 「チームサマリー」（建売）→「鹿児島3係」：広告セットに曽於市・霧島市・鹿屋市・都城市・北諸県郡のどれかが入った広告だけ。
4. 「チームサマリー」→「販促媒体ごと」：総反響・来場・次アポ・契約の数の右に塗りつぶしの矢印（緑の上向き・赤の下向き）。数の下は「昨年 ○・±○」（件数の差）。率の下は今までどおり「昨年 ○%・±○pt」。
5. 「アクセス解析」→ サイトを開く →「流入元」→「meta」：Meta 広告の表が今までどおり出る。見出しをもう一度押すと逆の順。
6. 「システム管理」→「アクセス記録」：今までどおり出る。画面ごと・担当者ごと・明細の並べ替え、名前を押した絞り込み。
7. 会員登録の通知メールが来たら、反響一覧の住所が建物名まで入っている。

## 確かめたこと（ローカル）
- **API（① を通して）`bk/meta355.cjs` 16/16**：トークン無しで 401・注文全体の費用の合計が DB と一致（539 広告・着地 251,862・CV 117）・KH加世田店／KH鹿児島店に「鹿児島店_加世田店」が両方入る・DJH霧島店は「【霧島】DJH」・なごみ全店舗はなごみの広告すべて（34）・建売の鹿児島3係は5つの市・姶良市は1係と2係の両方・外販は0・存在しない店舗は 400。
- **速さ**：② の処理は注文全体（今の期）で 19秒 → 4.9秒（索引と、CV をサイトごとでなく1回で数えるように直して）。① を通すと約11〜15秒（① のトークン確認の遅さ。既知）。建売の全体・今の期は約23秒（CV の計算。見えるまで読まないので画面を開く速さには響かない）。
- **会員登録 `bk/member355.cjs` 18/18**：GAS（vm で読み込み）で、見本のメールから「熊本県宇城市豊野町糸石2966豊野仮設団地5-2」・郵便番号・店舗（KH八代店）・媒体が今までどおり・建物名の行が無いメールは今までどおり・2L は今までどおり・backfill の検索は期間なし。API（① を通して）：合い言葉違いで 401・試しは書き換えない・本番で台帳と反響に建物名が足される・手で直した住所と会員登録でないお客様はそのまま・master_data_log に残る・2回目は0件・items が読めなければ 400。
- **画面（Playwright・ポート 3100）`bk/ui355.cjs` 24/24**：チームサマリー（リンクに Meta 広告・合計の行の4列の矢印と「昨年 ○・±○」が API の実数の差と一致・矢印は SVG・色・率の表示は今までどおり・Meta 広告の行数と費用の合計が API と一致・突き合わせの表示・期間の札・並べ替え・全体に切り替え・例外なし）、アクセス解析の詳細（流入元 meta で共通の表が177行・合計・CPA の並べ替え・例外なし）、アクセス記録（KPI・はじめは多い順・もう一度で少ない順・タブを移っても並べ替えが残る・明細の並べ替えが URL に出る・担当者で絞り込み・例外なし）。
- 型チェック（画面・②）・PHP の文法（express_proxy.php・db.php・request_auth.php）。
- 定義書の原稿と実物（tracking_touches）の列の照合：食い違いなし。

## 決めたこと（2026-12-07）
- 店舗と広告セットの突き合わせは LIKE でゆるく（「鹿児島店_加世田店」は両方の店舗）。DJH の「【鹿児島】」の形も拾う。
- 建売の係の市：鹿児島1係＝鹿児島市・指宿市・南さつま市・姶良市／鹿児島2係＝薩摩川内市・出水市・日置市・いちき串木野・姶良市／鹿児島3係＝曽於市・霧島市・鹿屋市・都城市・北諸県郡。表に無い係は「係」を外した名前、外販は対象なし。
- 会員登録の住所は建物名を後ろにつなげる。backfill は Gmail に残っている全件。
- 昨対の矢印は塗りつぶし（色は文字の緑・赤より一段淡い）。総反響〜契約の実数は率ではなく実数の差で比べる。

## 夜間モードで残ったこと
- ⚠️ `frontend/src/components/header/system/AccessLog.tsx` を消せなかった（削除の確認が断られた）。中身は新しい場所（components/accessLog/AccessLog.tsx）を渡し直す1行だけで、どこからも読んでいない。`git rm frontend/src/components/header/system/AccessLog.tsx` で消してよい。

## 次の版でやること
- ① のトークン確認の遅さ（staff.log を毎回読む。既知）を直すと、チームサマリーの全部の部品が数秒ずつ速くなる。
- 建売の全体・今の期の Meta 広告が約23秒。CV の計算を期間で分けて覚えておくなど。
- Meta の広告の状態（ADSET_PAUSED など）を日本語で出す（今は「停止中」以外は英語のまま。アクセス解析の詳細も同じ）。

## 学ぶべき知識（この版の作業から）
### Docker
- `docker exec コンテナ sh -c '… < /tmp/x.sql'`：SQL のファイルはホストからではなくコンテナの中で読む。だから先に `docker cp` で入れる。
- `docker logs --since 2m コンテナ`：直近の分だけ見る。② に一時的に計測のログを足し、どこで時間がかかっているか（着地 7.6秒・サイトごとの CV 約2秒×6）を突き止めた。
- ② は `tsx watch`（nodemon）で保存のたびに作り直される。保存の直後に呼ぶと 502 になることがある（このとき1回 502 が出た）。

### Linux
- `curl -s -o /dev/null -w "%{http_code}"`：中身は捨てて状態コードだけ出す。開発サーバーが立っているかの確認に使った。
- `ls -l` で `M`（変更）・`??`（未追跡）の作業ファイルを見分け、コミットに入れないものを確かめる（`git status --short`）。
- 改行コード CRLF のファイルを置き換えるときは、一度 LF にそろえてから探し、書き戻すときに CRLF に戻す（PHP のファイルが CRLF だった）。

### Express
- 同じ入口（/api/gateway）に request ごとの処理を `register` で足す。トークンが無い GAS からの書き込みは `auth: 'none'` にして、本文の合い言葉を `timingSafeEqual` で比べる（keyMatches を使い回した）。
- 本文の配列は JSON の文字列で受けて ② で parse する（① を通ると `{}` が `[]` になるため）。読めなければ 400。
- 重い集計は「1回で全部読んでから絞る」ほうが速いことがある（CV をサイトごとに6回ではなく1回。反響を毎回読み直さない）。

### SQL
- 覆う索引（covering index）：`(site_id, created_at, utm_content)` にすると、表の行を読まずに索引だけで数えられる（7.4秒 → 1.4秒）。`utm_content IN (…)` で絞ると逆に行を読みに行って遅くなった。
- `LIKE '%加世田店%'` の `%`・`_` は利用者の文字に入っていると意味が変わるので、`\` でエスケープする（escapeLike）。
- キー以外の WHERE で UPDATE しない（① は SQL_SAFE_UPDATES）。先に SELECT で主キー（master_data.no・inquiry_customer.id）を取り、1行ずつ書き換えた。

### React
- 共通の部品は「見た目のクラスは呼ぶ側、押せる見た目と印だけ部品」（SortableTh の className・numClass）にすると、画面ごとの CSS を壊さずに使い回せる。
- `useSortable` を親で呼ぶと、タブを移って表が消えても並べ替えの状態が残る（子で呼ぶと、表が消えるたびに戻る）。
- 見えるまで読まない（`useInView` → `useGatewayGet` の `enabled`）で、重い部品があっても画面を開く速さを落とさない。

---

## 変更したコード（レビュー用）

### 新しいファイル
#### backend-express/src/features/teamSummary/meta.ts
```ts
import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { isMetaConfigured } from '../metaAds/importer';
import { attributeConversions, touchedKeys } from '../tracking/conversions';
import { contextOf } from './index';
import type { Ctx } from './index';

/**
 * チームサマリーの Meta 広告（v2.2.355。request team_summary_meta）。画面は shared/meta/MetaAdsTable.tsx（アクセス解析の詳細と同じ表）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 対象の広告：選んだ課・店舗の広告セット（meta_ad_items.adset_name）を、店舗名で**ゆるく**突き合わせる（LIKE。2026-12-07 の指示）。
 *   ・注文：店舗名からブランドの略称を外した名前（KH鹿児島店 → 鹿児島店）を含む広告セット。
 *     ⚠️ 「鹿児島店_加世田店」のような広告セットは、両方の店舗に入る。
 *     ⚠️ DJH の広告セットは「【鹿児島】DJH」の形なので「【鹿児島】」も探す。⚠️ 「なごみ全店舗」はなごみの広告すべて。
 *   ・建売：係ごとの市の表（SPEC_AREAS）の市名を含む広告セット。⚠️ 姶良市は鹿児島1係・2係の両方。
 *     表に無い係は「係」を外した名前（熊本係 → 熊本）。⚠️ 外販は対象なし。
 *   ・全体：その事業の店舗のブランドの広告すべて。
 * ⚠️ ブランドは shop_list.brand → meta_ad_items.brand（BRAND_TO_META）。表に無いブランドは対象なし。
 * ⚠️ 期間は上の開始月の1日〜終了月の末日（今日より先は今日まで）。費用・表示・クリックは meta_ad_daily、
 *   着地は tracking_touches の utm_content（広告ID）、CV はアクセス解析と同じ数え方（tracking/conversions.ts。その広告に来た CV に1件ずつ）。
 * ⚠️ 返す行の形はアクセス解析の詳細（tracking/detail.ts の ads）と同じ。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket { [key: string]: unknown }
type Result = { httpStatus: number; body: Record<string, unknown> };

/** shop_list.brand → meta_ad_items.brand */
const BRAND_TO_META: Record<string, string> = { KH: 'kh', DJH: 'djh', なごみ: 'nagomi', PGH: 'pg', PG: 'pg', JH: 'jh', '2L': '2l', KHF: 'khf' };

/** 建売の係ごとの市（2026-12-07 の指示。⚠️ 姶良市は 1係・2係の共通エリア） */
const SPEC_AREAS: Record<string, string[]> = {
  鹿児島1係: ['鹿児島市', '指宿市', '南さつま市', '姶良市'],
  鹿児島2係: ['薩摩川内市', '出水市', '日置市', 'いちき串木野', '姶良市'],
  鹿児島3係: ['曽於市', '霧島市', '鹿屋市', '都城市', '北諸県郡'],
};

/** 1つの店舗の突き合わせ（words が null ならブランドの広告すべて） */
interface MetaTarget { shop: string; brand: string; words: string[] | null }

const escapeLike = (s: string): string => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** 店舗 → 広告セット名に含まれていればよい言葉 */
const targetOf = (division: Ctx['division'], shop: string, shopBrand: string): MetaTarget | null => {
  const brand = BRAND_TO_META[shopBrand];
  if (!brand) return null;
  const name = shop.startsWith(shopBrand) ? shop.slice(shopBrand.length) : shop;
  if (division === 'spec') {
    if (SPEC_AREAS[name]) return { shop, brand, words: SPEC_AREAS[name] };
    const base = name.replace(/係$/, '');
    return base === name || base === '' ? { shop, brand, words: [] } : { shop, brand, words: [base] };
  }
  if (name.includes('全店舗')) return { shop, brand, words: null };
  const base = name.replace(/店$/, '');
  return { shop, brand, words: base === '' ? [] : [name, `【${base}】`] };
};

/** 'YYYY-MM' の月の末日 */
const lastDayOf = (ym: string): string => {
  const [y, m] = ym.split('-').map(Number);
  return `${ym}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`;
};
const todayJst = (): string => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

interface AdRow extends RowDataPacket {
  ad_id: string;
  ad_name: string;
  campaign_name: string;
  adset_name: string;
  status: string;
  thumbnail_url: string | null;
  impressions: number | null;
  clicks: number | null;
  spend: number | null;
  first_day: string | null;
}

export const runTeamSummaryMeta = async (body: Record<string, unknown>): Promise<Result> => {
  const c = await contextOf(body);
  if ('httpStatus' in c) return c;

  const today = todayJst();
  const start = `${c.from}-01`;
  const end = lastDayOf(c.to) > today ? today : lastDayOf(c.to);
  const period = { start, end };
  const meta = { configured: isMetaConfigured(), ready: true, isMetaSource: true };
  const ok = (extra: Record<string, unknown>): Result => ({ httpStatus: 200, body: { status: 'ok', period, meta, ...extra } });

  // 対象の店舗とブランド（⚠️ 全体はその事業の店舗のブランドの広告すべて）
  const shopRows = await query<DynamicRow>(
    'SELECT shop, brand FROM shop_list WHERE division = ? AND report_flag = 1 AND shop <> \'\'',
    [c.division === 'spec' ? '建売分譲事業' : '注文事業']
  );
  const brandOf = new Map(shopRows.map((r) => [String(r.shop), String(r.brand ?? '')]));
  const targets: MetaTarget[] = c.shops === null
    ? [...new Set(shopRows.map((r) => BRAND_TO_META[String(r.brand ?? '')]).filter(Boolean))].map((brand) => ({ shop: '', brand, words: null }))
    : c.shops.map((s) => targetOf(c.division, s, brandOf.get(s) ?? '')).filter((t): t is MetaTarget => t !== null);

  const conds: string[] = [];
  const params: string[] = [];
  for (const t of targets) {
    if (t.words === null) { conds.push('i.brand = ?'); params.push(t.brand); continue; }
    if (t.words.length === 0) continue;
    conds.push(`(i.brand = ? AND (${t.words.map(() => 'i.adset_name LIKE ?').join(' OR ')}))`);
    params.push(t.brand, ...t.words.map((w) => `%${escapeLike(w)}%`));
  }
  const targetBody = targets.filter((t) => t.shop !== '').map((t) => ({ shop: t.shop, words: t.words ?? ['（ブランドの広告すべて）'] }));
  if (conds.length === 0 || start > end) return ok({ ads: [], targets: targetBody });

  let rows: AdRow[];
  try {
    rows = await query<AdRow>(
      `SELECT i.ad_id, i.ad_name, i.campaign_name, i.adset_name, i.status, i.thumbnail_url,
              SUM(d.impressions) AS impressions, SUM(d.clicks) AS clicks, SUM(d.spend) AS spend,
              DATE_FORMAT(MIN(d.day), '%Y-%m-%d') AS first_day
         FROM meta_ad_items i
         JOIN meta_ad_daily d ON d.ad_id = i.ad_id AND d.day BETWEEN ? AND ?
        WHERE ${conds.join(' OR ')}
        GROUP BY i.ad_id, i.ad_name, i.campaign_name, i.adset_name, i.status, i.thumbnail_url
       HAVING SUM(d.spend) > 0 OR SUM(d.impressions) > 0`,
      [start, end, ...params]
    );
  } catch {
    // ⚠️ 表がまだ無い（① に SQL を流す前）
    return ok({ ads: [], targets: targetBody, meta: { ...meta, ready: false } });
  }

  // 着地・CV（⚠️ 広告の費用が出始めた日から。読む量を減らす）
  const ids = rows.map((r) => String(r.ad_id));
  const landings = new Map<string, number>();
  const cvs = new Map<string, number>();
  if (ids.length > 0) {
    const firstDay = rows.reduce((m, r) => (r.first_day && r.first_day < m ? r.first_day : m), end);
    const range = { since: `${firstDay} 00:00:00`, until: `${end} 23:59:59` };
    const brands = [...new Set(targets.map((t) => t.brand))];
    const sites = (await query<DynamicRow>(
      `SELECT id FROM tracking_sites WHERE brand IN (${brands.map(() => '?').join(', ')})`, brands
    )).map((r) => Number(r.id));
    if (sites.length > 0) {
      const idSet = new Set(ids);
      // ⚠️ 索引 idx_tracking_touches_site_content（site_id, created_at, utm_content）だけで数える（v2.2.355。表の行を読まない）。
      //   ⚠️ 広告ID の IN で絞ると行を読みに行って遅くなるので、広告ごとに数えてから画面の広告だけを取る
      const touches = await query<DynamicRow>(
        `SELECT utm_content AS ad_id, COUNT(*) AS n FROM tracking_touches
          WHERE site_id IN (${sites.map(() => '?').join(', ')}) AND created_at BETWEEN ? AND ?
          GROUP BY utm_content`,
        [...sites, range.since, range.until]
      );
      for (const t of touches) if (idSet.has(String(t.ad_id))) landings.set(String(t.ad_id), Number(t.n));
      // ⚠️ CV はサイトをまとめて1回で数える（サイトごとに呼ぶと反響を毎回読み直して遅い）
      const siteSet = new Set(sites);
      for (const [site, list] of await attributeConversions(undefined, range)) {
        if (!siteSet.has(site)) continue;
        for (const conv of list) {
          for (const adId of touchedKeys(conv, (t) => t.adId, false, (t) => idSet.has(t.adId))) cvs.set(adId, (cvs.get(adId) ?? 0) + 1);
        }
      }
    }
  }

  const ads = rows.map((r) => ({
    adId: String(r.ad_id),
    name: r.ad_name ?? '',
    campaign: r.campaign_name ?? '',
    adset: r.adset_name ?? '',
    status: r.status ?? '',
    thumbnail: r.thumbnail_url ?? '',
    meta: true,
    impressions: Number(r.impressions ?? 0),
    clicks: Number(r.clicks ?? 0),
    spend: Number(r.spend ?? 0),
    landings: landings.get(String(r.ad_id)) ?? 0,
    cv: cvs.get(String(r.ad_id)) ?? 0,
  })).sort((x, y) => y.spend - x.spend || y.landings - x.landings);

  return ok({ ads, targets: targetBody });
};
```
#### backend-express/src/features/memberEntry/addressBackfill.ts
```ts
import type { RowDataPacket } from 'mysql2/promise';
import { execute, query } from '../../db/pool';
import { logger } from '../../utils/logger';
import { clean } from '../campaignForm/text';
import { keyMatches } from './entry';

/**
 * 会員登録のお客様の住所に建物名を足す（v2.2.355。request member_address_backfill。POST）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 送ってくるのは GAS の MEMBERaddressBackfill（backend/scripts/gas/MemberAddressBackfill.gs）。
 *   過去の会員登録の通知メールを読み直し、「ビル名・建物名・番号」まで含めた住所を、メールアドレスと組にして送ってくる。
 *   ⚠️ v2.2.355 より前の MEMBERtoDashboard は KH・なごみ・JH の建物名を読んでいなかった（2L だけ読んでいた）。
 * ⚠️ 合い言葉は member_entry と同じ MEMBER_ENTRY_KEY（本文の key）。
 * ⚠️ 本文の items は JSON の文字列（[{ mail, address }]）。① を通ると {} が [] になるため文字列で受ける。
 * ⚠️ dry_run が '1' のときは書き換えず、書き換える件数と例だけを返す（先に試すため）。
 *
 * 書き換えるもの：
 *   ・顧客台帳（master_data）… メールが一致し、hp_campaign に「会員登録」を含むお客様の full_address（住所①）。
 *     ⚠️ 今の住所（空白を除く）が、新しい住所の先頭と同じとき（建物名などを足すだけのとき）か、今の住所が空のときだけ。
 *       違うとき（営業が手で直した・引っ越した）は書き換えず skipped に数える。⚠️ 書き換えたら master_data_log に前後を残す。
 *   ・反響（inquiry_customer）… メールが一致し、hp_campaign に「会員登録」を含み、住所を building にまとめて入れている行（pref・city・street が空）。
 *     ⚠️ 台帳と同じく、今の住所が新しい住所の先頭と同じときだけ。
 * ⚠️ 1回に 200 件まで（GAS は分けて送る）。
 * ⚠️ ① は SQL_SAFE_UPDATES が有効。主キー（no・id）で1行ずつ書き換える。
 * ─────────────────────────────────────────────
 */

export interface AddressBackfillResult {
  httpStatus: number;
  body: Record<string, unknown>;
}

const MAX_ITEMS = 200;
const MEMBER_CAMPAIGN = '%会員登録%';

/** 比べるときは空白（半角・全角）を除く */
const squash = (s: string): string => s.replace(/[\s　]+/g, '');

/** 今の住所を新しい住所に替えてよいか（空、または新しい住所が今の住所の続き） */
const canReplace = (current: string, next: string): boolean => {
  const a = squash(current);
  const b = squash(next);
  return b !== '' && a !== b && (a === '' || b.startsWith(a));
};

const nowForLog = (): string => {
  const parts = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const get = (t: string): string => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}/${get('month')}/${get('day')} ${get('hour')}:${get('minute')}`;
};

interface MasterRow extends RowDataPacket { no: number; id: string | null; name: string | null; full_address: string | null }
interface InquiryRow extends RowDataPacket { id: number; building: string | null }

const parseItems = (raw: unknown): { mail: string; address: string }[] | null => {
  let list: unknown = raw;
  if (typeof raw === 'string') {
    try { list = JSON.parse(raw); } catch { return null; }
  }
  if (!Array.isArray(list)) return null;
  return list.map((v) => {
    const o = (v ?? {}) as Record<string, unknown>;
    return { mail: clean(o.mail, 190), address: clean(o.address, 300) };
  }).filter((v) => v.mail !== '' && v.address !== '');
};

export const runMemberAddressBackfill = async (raw: Record<string, unknown>): Promise<AddressBackfillResult> => {
  const body = raw ?? {};
  if (!keyMatches(clean(body.key, 200))) {
    return { httpStatus: 401, body: { status: 'error', message: '合い言葉が違います。' } };
  }
  const items = parseItems(body.items);
  if (items === null) return { httpStatus: 400, body: { status: 'error', message: 'items が読めません。' } };
  if (items.length > MAX_ITEMS) return { httpStatus: 400, body: { status: 'error', message: `1回に ${MAX_ITEMS} 件までです。` } };
  const dryRun = String(body.dry_run ?? '') === '1';

  const count = { received: items.length, master: 0, masterSkipped: 0, inquiry: 0, inquirySkipped: 0, notFound: 0 };
  /** 例（⚠️ 名前は出さない。台帳の id と前後の住所だけ。最初の5件） */
  const samples: { id: string; before: string; after: string }[] = [];
  const skippedSamples: { id: string; current: string; next: string }[] = [];

  try {
    for (const { mail, address } of items) {
      const masters = await query<MasterRow>(
        `SELECT no, id, customer_contacts_name AS name, COALESCE(full_address, '') AS full_address FROM master_data
          WHERE customer_contacts_email = ? AND hp_campaign LIKE ?`, [mail, MEMBER_CAMPAIGN]
      );
      const inquiries = await query<InquiryRow>(
        `SELECT id, COALESCE(building, '') AS building FROM inquiry_customer
          WHERE mail = ? AND hp_campaign LIKE ? AND COALESCE(pref, '') = '' AND COALESCE(city, '') = '' AND COALESCE(street, '') = ''`,
        [mail, MEMBER_CAMPAIGN]
      );
      if (masters.length === 0 && inquiries.length === 0) count.notFound += 1;

      for (const m of masters) {
        const before = m.full_address ?? '';
        if (squash(before) === squash(address)) continue;
        if (!canReplace(before, address)) {
          count.masterSkipped += 1;
          if (skippedSamples.length < 5) skippedSamples.push({ id: String(m.id ?? ''), current: before, next: address });
          continue;
        }
        count.master += 1;
        if (samples.length < 5) samples.push({ id: String(m.id ?? ''), before, after: address });
        if (dryRun) continue;
        await execute('UPDATE master_data SET full_address = ? WHERE no = ?', [address, m.no]);
        await execute(
          'INSERT INTO master_data_log (id, customer, staff, updated_at, log) VALUES (?, ?, ?, ?, ?)',
          [m.id ?? '', m.name ?? '', '会員登録の住所の補完', nowForLog(), JSON.stringify({ source: 'member_address_backfill', full_address: { before, after: address } })]
        );
      }
      for (const r of inquiries) {
        const before = r.building ?? '';
        if (squash(before) === squash(address)) continue;
        if (!canReplace(before, address)) { count.inquirySkipped += 1; continue; }
        count.inquiry += 1;
        if (!dryRun) await execute('UPDATE inquiry_customer SET building = ? WHERE id = ?', [address, r.id]);
      }
    }
  } catch (error) {
    logger.error(`member_address_backfill: 書き換えに失敗: ${(error as Error).message}`);
    return { httpStatus: 500, body: { status: 'error', message: '書き換えに失敗しました。', count } };
  }

  logger.info(`member_address_backfill ${dryRun ? '（試し）' : ''}受信 ${count.received} 台帳 ${count.master}（見送り ${count.masterSkipped}） 反響 ${count.inquiry}（見送り ${count.inquirySkipped}）`);
  return { httpStatus: 200, body: { status: 'ok', dryRun, count, samples, skippedSamples } };
};
```
#### frontend/src/shared/meta/MetaAdsTable.tsx
```tsx
import React, { useMemo } from 'react';
import { useSortable } from '../hooks/useSortable';
import DataLoading from '../ui/DataLoading';
import SortableTh from '../ui/SortableTh';
import { useOnceStyle } from '../ui/useOnceStyle';

/**
 * Meta 広告の成果の表（v2.2.355 新規。アクセス解析の詳細 header/inquiry/TrackingDetail.tsx の「Meta 広告」から切り出した）。
 *
 * ─────────────────────────────────────────────
 * 上に合計（費用・表示・クリック・CTR・CV・CPA）、下に広告ごとの表（見出しを押すと並べ替え。shared/hooks/useSortable.ts）。
 * ⚠️ 行の形は ② の tracking_detail の ads・team_summary_meta の ads と同じ（MetaAdRow）。
 * ⚠️ meta が false の行（Meta に無い広告ID。utm_content だけ）は、費用・表示・クリックを「—」にする。
 * ⚠️ 広告の画像の URL は数日で期限が切れる（② が取り込むたびに新しくする）。読めないときは隠す（場所は空けておく）。
 * ⚠️ 読み込み中は表の中に DataLoading（shared/ui/DataLoading.tsx）を出す。
 * ⚠️ 見た目は GoogleReview.tsx に合わせる（接頭辞 ma_。useOnceStyle で1回だけ入れる）。
 *
 * 使っている画面：アクセス解析の詳細（流入元が Meta・Meta の広告に着地したページ）・チームサマリー
 * ─────────────────────────────────────────────
 */

export type MetaAdRow = {
    adId: string; name: string; campaign: string; adset: string; status: string; thumbnail: string; meta: boolean;
    impressions: number; clicks: number; spend: number; landings: number; cv: number;
};
/** ② の Meta の準備の状態（configured：トークンがある／ready：表がある） */
export type MetaStatus = { configured: boolean; ready: boolean };

const yen = (n: number): string => `${Math.round(n).toLocaleString()}円`;
export const pct = (a: number, b: number): string => (b > 0 ? `${((a / b) * 100).toFixed(1)}%` : '—');

const CSS = `
.ma_wrap { display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: #1f2937; }
.ma_note { font-size: 11px; color: #92400e; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 6px 10px; }
.ma_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; }
.ma_sum { font-size: 12px; background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 8px; padding: 6px 10px; }
.ma_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; }
.ma_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.ma_th { position: sticky; top: 0; z-index: 1; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 7px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
.ma_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: middle; }
.ma_num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ma_empty { color: #9ca3af; text-align: center; padding: 16px; }
.ma_ad { display: flex; gap: 8px; align-items: center; min-width: 200px; }
.ma_thumb { width: 40px; height: 40px; border-radius: 6px; object-fit: cover; flex-shrink: 0; background: #f3f4f6; border: 1px solid #e5e7eb; }
.ma_ad_name { font-weight: 700; font-size: 12px; }
.ma_sub { font-size: 11px; color: #6b7280; }
.ma_status { margin-left: 6px; font-size: 10px; color: #6b7280; background: #f3f4f6; border-radius: 999px; padding: 1px 6px; }
`;

type Props = {
    /** 読み込み前・失敗は null */
    ads: MetaAdRow[] | null;
    /** 合計と Meta の数字の注意書きを出すか（false：utm_content だけの広告別） */
    showMeta: boolean;
    status?: MetaStatus;
    loading?: boolean;
    error?: string;
    /** 表の高さの上限（px）。見出しは固定 */
    maxHeight?: number;
    /** 表が空のときの一言 */
    emptyText?: string;
};

const COLS = 8;

const MetaAdsTable: React.FC<Props> = ({ ads, showMeta, status, loading = false, error = '', maxHeight = 280, emptyText = 'この期間に費用・表示・着地のある広告はありません。' }) => {
    useOnceStyle('meta-ads-table', CSS);
    // ⚠️ CPA は CV が無い・Meta に無い広告では空（並べ替えで最後）
    const rows = useMemo(() => (ads ?? []).map((a) => ({ ...a, cpa: a.meta && a.cv > 0 ? a.spend / a.cv : null })), [ads]);
    const { sorted, toggle, mark } = useSortable(rows, { key: 'spend', dir: 'desc' });
    const total = useMemo(() => rows.filter((a) => a.meta).reduce((t, a) => ({ spend: t.spend + a.spend, imp: t.imp + a.impressions, clicks: t.clicks + a.clicks, cv: t.cv + a.cv }), { spend: 0, imp: 0, clicks: 0, cv: 0 }), [rows]);

    const head = (label: string, key: string, firstDir: 'asc' | 'desc' = 'desc') => (
        <SortableTh className="ma_th" numClass="ma_num" label={label} mark={mark(key)} onClick={() => toggle(key, firstDir)} />
    );

    return (
        <div className="ma_wrap">
            {error !== '' && <div className="ma_error" role="alert">{error}</div>}
            {showMeta && status && !status.configured && <div className="ma_note">※ Meta 広告のトークンが設定されていないため、表示回数・費用はありません。</div>}
            {showMeta && status && status.configured && !status.ready && <div className="ma_note">※ Meta 広告の表がまだありません（データベースの準備が必要です）。</div>}
            {showMeta && total.spend > 0 && (
                <div className="ma_sum">
                    費用 <b>{yen(total.spend)}</b>・表示 <b>{total.imp.toLocaleString()}</b>・クリック <b>{total.clicks.toLocaleString()}</b>（CTR {pct(total.clicks, total.imp)}）・CV <b>{total.cv}</b>・CPA <b>{total.cv > 0 ? yen(total.spend / total.cv) : '—'}</b>
                </div>
            )}
            <div className="ma_table_wrap" style={{ maxHeight }}>
                <table className="ma_table">
                    <thead>
                        <tr>
                            <th className="ma_th">広告</th>
                            {head('費用', 'spend')}
                            {head('表示', 'impressions')}
                            {head('クリック', 'clicks')}
                            <th className="ma_th ma_num">CTR</th>
                            {head('着地', 'landings')}
                            {head('CV', 'cv')}
                            {head('CPA', 'cpa', 'asc')}
                        </tr>
                    </thead>
                    <tbody>
                        {loading && <DataLoading variant="row" colSpan={COLS} />}
                        {!loading && sorted.length === 0 && error === '' && (
                            <tr><td className="ma_td ma_empty" colSpan={COLS}>{emptyText}</td></tr>
                        )}
                        {!loading && sorted.map((a) => (
                            <tr key={a.adId}>
                                <td className="ma_td">
                                    <div className="ma_ad">
                                        {a.thumbnail ? <img className="ma_thumb" src={a.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer"
                                                onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} /> : <div className="ma_thumb" />}
                                        <div>
                                            <div className="ma_ad_name">{a.name || a.adId}</div>
                                            <div className="ma_sub">{a.campaign}{a.adset && ` ／ ${a.adset}`}{a.status && a.status !== 'ACTIVE' && <span className="ma_status">{a.status === 'PAUSED' ? '停止中' : a.status}</span>}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className="ma_td ma_num">{a.meta ? yen(a.spend) : '—'}</td>
                                <td className="ma_td ma_num">{a.meta ? a.impressions.toLocaleString() : '—'}</td>
                                <td className="ma_td ma_num">{a.meta ? a.clicks.toLocaleString() : '—'}</td>
                                <td className="ma_td ma_num">{a.meta ? pct(a.clicks, a.impressions) : '—'}</td>
                                <td className="ma_td ma_num">{a.landings.toLocaleString()}</td>
                                <td className="ma_td ma_num">{a.cv > 0 ? <b>{a.cv}</b> : 0}</td>
                                <td className="ma_td ma_num">{a.cpa !== null ? yen(a.cpa) : '—'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="ma_note">※ 費用・表示・クリックは Meta の数字、着地・CV はサイトの記録です。広告ブロッカーや表示前の離脱があるため、クリックと着地は一致しません。</div>
        </div>
    );
};

export default MetaAdsTable;
```
#### frontend/src/shared/ui/SortableTh.tsx
```tsx
import React from 'react';
import { useOnceStyle } from './useOnceStyle';

/**
 * 押すと並べ替える表の見出し（v2.2.355 新規。アクセス記録・Meta 広告の表から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 並べ替えていない列にも薄い ⇅ を出して、押せることが分かるようにする。並べ替えている列は ▲（少ない順）／▼（多い順）を青で。
 * ⚠️ 見た目（背景・文字・余白）は呼ぶ側の th のクラス（className）で決める。ここは押せる見た目と印だけ（接頭辞 st_）。
 * ⚠️ 並べ替えの状態は呼ぶ側が持つ（shared/hooks/useSortable.ts の mark をそのまま渡せる）。
 *
 * @example
 *   const { sorted, toggle, mark } = useSortable(rows, { key: 'views', dir: 'desc' });
 *   <SortableTh className="al_th" label="開いた回数" mark={mark('views')} onClick={() => toggle('views')} numeric />
 * ─────────────────────────────────────────────
 */
const CSS = `
.st_th { cursor: pointer; user-select: none; }
.st_th:hover { background: #eef2f7; }
.st_th:focus-visible { outline: 2px solid #93c5fd; outline-offset: -2px; }
.st_icon { margin-left: 4px; font-size: 10px; color: #cbd5e1; }
.st_icon.is_active { color: #2563eb; }
`;

type Props = {
    label: React.ReactNode;
    /** '▲'（少ない順）・'▼'（多い順）・''（並べ替えていない） */
    mark: string;
    onClick: () => void;
    className?: string;
    /** 数の列（右寄せのクラス名を足す。呼ぶ側の CSS の名前） */
    numClass?: string;
    style?: React.CSSProperties;
    title?: string;
};

const SortableTh: React.FC<Props> = ({ label, mark, onClick, className = '', numClass, style, title }) => {
    useOnceStyle('sortable-th', CSS);
    return (
        <th className={[className, numClass ?? '', 'st_th'].filter(Boolean).join(' ')} style={style} tabIndex={0}
            title={title ?? 'クリックで並べ替え'} aria-sort={mark === '▲' ? 'ascending' : mark === '▼' ? 'descending' : undefined}
            onClick={onClick} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}>
            {label}<span className={`st_icon${mark ? ' is_active' : ''}`} aria-hidden="true">{mark || '⇅'}</span>
        </th>
    );
};

export default SortableTh;
```
#### frontend/src/components/accessLog/AccessLog.tsx
```tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePagedList } from '../../shared/hooks/usePagedList';
import { useSortable } from '../../shared/hooks/useSortable';
import DataLoading from '../../shared/ui/DataLoading';
import { useListUrlSync } from '../database/listUrl';
import AccessLogFilterBar from './AccessLogFilterBar';
import { PathTable, RowsTable, StaffTable } from './AccessLogTables';
import type { SortProps } from './AccessLogTables';
import { buildScreenNames, DEFAULT_ROWS_SORT, loadAllLogs } from './accessLogFormat';
import type { Conditions, Filter, ListMeta, LogRow, PathRow, StaffRow, Tab } from './accessLogFormat';
import { AL_CSS } from './accessLogStyle';

/**
 * アクセス記録（v2.2.266 新規）。ヘッダーの「システム管理 → アクセス記録」（⚠️ Master だけ。headerScreens.tsx）。
 *
 * ─────────────────────────────────────────────
 *   ② access_log_list（backend-express/src/features/accessLog.ts）で読む。⚠️ ② も Master だけに絞っている。
 *   書くのは ActiveUser.tsx（画面を移ったとき access_log:open、20秒ごとに heartbeat）。
 *
 * ⚠️ 滞在時間は「開いてから最後の heartbeat まで」（20秒ごと）。⚠️ タブを開いたままにしていれば、見ていなくても伸びる。
 * ⚠️ 集計（KPI・画面ごと・担当者ごと）は絞り込み後の全件。明細は新しい順に上限まで。
 * ⚠️ 画面の名前は accessLogFormat.ts の buildScreenNames（URL で引く。名前が無い URL はそのまま出す）。
 * ⚠️ v2.2.355 header/system/AccessLog.tsx から components/accessLog/ に移して部品に分けた（URL /accessLog・見た目・動きは同じ）。
 *   絞り込み AccessLogFilterBar.tsx ／ 3つの表 AccessLogTables.tsx ／ 型と表示の関数 accessLogFormat.ts ／ CSS accessLogStyle.ts。
 *   shared を使う：画面ごと・担当者ごとの並べ替えは useSortable、見出しは SortableTh、読み込み中は DataLoading。
 * ⚠️ 見た目は GoogleReview.tsx・SecurityLog.tsx に合わせている（接頭辞 al_）。⚠️ 閉じるボタンは無い（ページ）。
 * ─────────────────────────────────────────────
 */

const AccessLog = () => {
    /** 開いたときの URL の条件（⚠️ state の初期値にだけ使う） */
    const [initUrl] = useState(() => new URLSearchParams(window.location.search));
    const urlValue = (key: string) => initUrl.get(key) ?? '';
    const initial: Conditions = {
        from: urlValue('from'), to: urlValue('to'), staff: urlValue('staff'), path: urlValue('path'), q: urlValue('q'),
        sort: urlValue('sort') || DEFAULT_ROWS_SORT.key, dir: urlValue('dir') === 'asc' ? 'asc' : urlValue('dir') === 'desc' ? 'desc' : DEFAULT_ROWS_SORT.dir,
    };
    /** 入力欄（⚠️ 「表示」・選択で cond に移す） */
    const [filter, setFilter] = useState<Filter>({ from: initial.from, to: initial.to, staff: initial.staff, path: initial.path, q: initial.q });
    /** ② に送っている条件（⚠️ 変わったら明細を初めの30件から読み直す） */
    const [cond, setCond] = useState<Conditions>(initial);
    const [tab, setTab] = useState<Tab>(initial.path !== '' || initial.staff !== '' ? 'rows' : 'path');

    const screenNames = useMemo(buildScreenNames, []);
    const screenName = useCallback((path: string) => screenNames.get(path) ?? '', [screenNames]);

    /** ② に送る条件・URL（⚠️ 空の条件と既定の並びは出さない。⚠️ 期間が空なら ② が直近7日にする） */
    const listParams = useMemo(() => {
        const p: Record<string, string> = {};
        (['from', 'to', 'staff', 'path', 'q'] as const).forEach((k) => { if (cond[k] !== '') p[k] = cond[k]; });
        if (cond.sort !== DEFAULT_ROWS_SORT.key || cond.dir !== DEFAULT_ROWS_SORT.dir) { p.sort = cond.sort; p.dir = cond.dir; }
        return p;
    }, [cond]);
    useListUrlSync(listParams, 1, 20, []);

    /**
     * v2.2.319 ② の access_log_page（GET）で、明細を並べた30件ずつ読む。明細の表の下までスクロールすると続きを読む（usePagedList）。
     * ⚠️ KPI・画面ごと・担当者ごとは最初のページだけ届く（meta）。⚠️ ② に届かないときは今までの POST の access_log_list に切り替える。
     */
    const tableWrapRef = useRef<HTMLDivElement>(null);
    const { rows, total, meta, loading, error, onScroll } = usePagedList<LogRow>({
        request: 'access_log_page', params: listParams, scrollRef: tableWrapRef, fallback: loadAllLogs, scrollEnabled: tab === 'rows',
    });
    const data = meta.totals ? (meta as unknown as ListMeta) : null;

    // ⚠️ 期間を空で送ったときは ② が決めた期間（直近7日）を入力欄に出す
    useEffect(() => {
        if (data && filter.from === '' && filter.to === '') setFilter((f) => ({ ...f, from: data.from, to: data.to }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data]);

    const apply = (patch: Partial<Filter> = {}) => {
        const next = { ...filter, ...patch };
        setFilter(next);
        setCond((c) => ({ ...c, ...next }));
    };
    const showPath = (path: string) => { setTab('rows'); apply({ path }); };
    const showStaff = (staff: string) => { setTab('rows'); apply({ staff }); };

    /** 画面ごと・担当者ごとの並べ替え（⚠️ 集計は全部届くので画面で並べる。タブを移っても覚えておく） */
    const byPath = useSortable<PathRow>(data?.byPath ?? [], { key: 'views', dir: 'desc' });
    const byStaff = useSortable<StaffRow>(data?.byStaff ?? [], { key: 'views', dir: 'desc' });
    /** 明細の並べ替え（⚠️ ② が並べる。cond の sort・dir） */
    const rowsSort: SortProps = {
        mark: (key) => (cond.sort === key ? (cond.dir === 'asc' ? '▲' : '▼') : ''),
        toggle: (key, firstDir = 'desc') => setCond((c) => (c.sort === key ? { ...c, dir: c.dir === 'asc' ? 'desc' : 'asc' } : { ...c, sort: key, dir: firstDir })),
    };

    const t = data?.totals;
    const kpi = (label: string, value: string) => (
        <div className="al_kpi_card">
            <div className="al_kpi_label">{label}</div>
            <div className="al_kpi_value">{value}</div>
        </div>
    );

    return (
        <div className="al_wrap">
            <style>{AL_CSS}</style>

            <div className="al_inner">
                <div className="al_note">
                    誰が・いつ・どの画面を開いたかの記録です（v2.2.266 から）。管理者だけが見られます。
                </div>

                <AccessLogFilterBar filter={filter} onChange={(patch) => setFilter((f) => ({ ...f, ...patch }))} onApply={apply}
                    staffNames={data?.staffNames ?? []} loading={loading} screenName={screenName} />

                {error !== '' && <div className="al_error" role="alert">{error}</div>}
                {!data && loading && <DataLoading variant="block" />}

                {data && t && (
                    <>
                        <div className="al_kpi">
                            {kpi('開いた回数', t.views.toLocaleString())}
                            {kpi('担当者', `${t.staffCount.toLocaleString()}人`)}
                            {kpi('画面の種類', t.screens.toLocaleString())}
                            {kpi('1人あたりの回数', t.staffCount > 0 ? (Math.round((t.views / t.staffCount) * 10) / 10).toLocaleString() : '0')}
                        </div>

                        <div className="al_caution">
                            滞在時間は、画面を開いてから最後に在席の合図（20秒ごと）が届くまでのおおよその時間です。画面を開いたまま席を離れても伸びます。
                            記録は {data.keepMonths}か月で消えます。
                            {data.truncated && <><br />⚠️ 明細は新しい順に {data.maxRows.toLocaleString()} 行までを出しています（集計はすべての行で数えています）。期間を短くするか、担当者・画面で絞ってください。</>}
                        </div>

                        <div className="al_tabs" role="tablist">
                            {([['path', '画面ごと', byPath.sorted.length], ['staff', '担当者ごと', byStaff.sorted.length], ['rows', '明細', total]] as [Tab, string, number][]).map(([k, label, n]) => (
                                <button key={k} type="button" role="tab" aria-selected={tab === k} className={`al_tab${tab === k ? ' is_active' : ''}`}
                                    onClick={() => setTab(k)}>
                                    {label}<span className="al_tab_count">{n.toLocaleString()}</span>
                                </button>
                            ))}
                        </div>

                        <div className="al_table_wrap" ref={tableWrapRef} onScroll={onScroll}>
                            <table className="al_table">
                                {tab === 'path' && <PathTable rows={byPath.sorted} sort={byPath} loading={loading} screenName={screenName} onPath={showPath} />}
                                {tab === 'staff' && <StaffTable rows={byStaff.sorted} sort={byStaff} loading={loading} onStaff={showStaff} />}
                                {tab === 'rows' && <RowsTable rows={rows} total={total} sort={rowsSort} loading={loading} screenName={screenName} onPath={showPath} onStaff={showStaff} />}
                            </table>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default AccessLog;
```
#### frontend/src/components/accessLog/AccessLogFilterBar.tsx
```tsx
import React from 'react';
import type { Filter } from './accessLogFormat';

/**
 * アクセス記録の絞り込み（期間・担当者・キーワード）と、いま掛かっている絞り込みの札（v2.2.355 で AccessLog.tsx から分けた）。
 *
 * ⚠️ 入力欄の値（filter）は親が持つ。期間・キーワードは「表示」か Enter で、担当者は選んだときに確定する（onApply）。
 * ⚠️ 札を押すと、その絞り込みを外す。
 */
type Props = {
    filter: Filter;
    onChange: (patch: Partial<Filter>) => void;
    /** 入力欄の値を条件に移す（patch はそのとき一緒に変える値） */
    onApply: (patch?: Partial<Filter>) => void;
    staffNames: string[];
    loading: boolean;
    screenName: (path: string) => string;
};

const AccessLogFilterBar: React.FC<Props> = ({ filter, onChange, onApply, staffNames, loading, screenName }) => (
    <>
        <div className="al_bar">
            <div>
                <div className="al_label">期間</div>
                <div className="d-flex align-items-center gap-1">
                    <input type="date" className="form-control form-control-sm" style={{ width: 140 }} value={filter.from}
                        onChange={(e) => onChange({ from: e.target.value })} aria-label="期間の始め" />
                    <span className="al_note">〜</span>
                    <input type="date" className="form-control form-control-sm" style={{ width: 140 }} value={filter.to}
                        onChange={(e) => onChange({ to: e.target.value })} aria-label="期間の終わり" />
                </div>
            </div>
            <div>
                <div className="al_label">担当者</div>
                <select className="form-select form-select-sm" style={{ width: 160 }} value={filter.staff}
                    onChange={(e) => onApply({ staff: e.target.value })} aria-label="担当者">
                    <option value="">すべて</option>
                    {staffNames.map((n) => <option key={n} value={n}>{n}</option>)}
                    {filter.staff !== '' && !staffNames.includes(filter.staff) && <option value={filter.staff}>{filter.staff}</option>}
                </select>
            </div>
            <div>
                <div className="al_label">キーワード</div>
                <input className="form-control form-control-sm" style={{ width: 200 }} value={filter.q} placeholder="名前・URL・IP の一部"
                    onChange={(e) => onChange({ q: e.target.value })}
                    onKeyDown={(e) => { if (e.key === 'Enter') onApply(); }} aria-label="キーワード" />
            </div>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => onApply()} disabled={loading}>
                {loading ? '読み込み中…' : '表示'}
            </button>
        </div>

        {(filter.path !== '' || filter.staff !== '') && (
            <div className="al_chips">
                <span className="al_note">絞り込み（押すと外す）:</span>
                {filter.staff !== '' && <button type="button" className="al_chip" onClick={() => onApply({ staff: '' })}>担当者：{filter.staff} ✕</button>}
                {filter.path !== '' && (
                    <button type="button" className="al_chip" onClick={() => onApply({ path: '' })}>
                        画面：{screenName(filter.path) || filter.path} ✕
                    </button>
                )}
            </div>
        )}
    </>
);

export default AccessLogFilterBar;
```
#### frontend/src/components/accessLog/AccessLogTables.tsx
```tsx
import React from 'react';
import DataLoading from '../../shared/ui/DataLoading';
import SortableTh from '../../shared/ui/SortableTh';
import { DIVISION, device, duration } from './accessLogFormat';
import type { LogRow, PathRow, StaffRow } from './accessLogFormat';

/**
 * アクセス記録の3つの表（画面ごと・担当者ごと・明細）（v2.2.355 で AccessLog.tsx から分けた）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 見出しは shared/ui/SortableTh.tsx。並べ替えの状態は親が持つ（画面ごと・担当者ごとは shared/hooks/useSortable.ts、明細は ② の sort・dir）。
 *   ⚠️ 数の列と「最後に開いた」は多い順（新しい順）から、名前の列は あいうえお順から。
 * ⚠️ 読み込み中は表の中に DataLoading（shared/ui/DataLoading.tsx）を出す。
 * ⚠️ 画面・担当者の名前を押すと、その画面（人）だけの明細にする（onPath・onStaff）。
 * ─────────────────────────────────────────────
 */

/** 並べ替えの見出しに渡すもの（mark は '▲'・'▼'・''） */
export type SortProps = { mark: (key: string) => string; toggle: (key: string, firstDir?: 'asc' | 'desc') => void };

type CellProps = { screenName: (path: string) => string; onPath: (path: string) => void; onStaff: (name: string) => void };

const PathCell: React.FC<{ path: string } & Pick<CellProps, 'screenName' | 'onPath'>> = ({ path, screenName, onPath }) => (
    <button type="button" className="al_link" title="この画面だけを出す" onClick={() => onPath(path)}>
        {screenName(path) !== '' ? screenName(path) : path}
        {screenName(path) !== '' && <span className="al_sub"> {path}</span>}
    </button>
);
const StaffCell: React.FC<{ name: string; onStaff: (name: string) => void }> = ({ name, onStaff }) => (
    <button type="button" className="al_link" title="この人だけを出す" onClick={() => onStaff(name)}>{name}</button>
);

const Empty: React.FC<{ cols: number; loading: boolean }> = ({ cols, loading }) => (loading
    ? <DataLoading variant="row" colSpan={cols} />
    : <tr><td className="al_td al_empty" colSpan={cols}>該当する記録はありません</td></tr>);

/** 見出し（firstDir：はじめに押したときの向き） */
const head = (s: SortProps, label: string, key: string, width?: number, numeric = false) => (
    <SortableTh className="al_th" numClass={numeric ? 'al_num' : undefined} style={{ width }} label={label} mark={s.mark(key)}
        onClick={() => s.toggle(key, numeric || key.endsWith('At') ? 'desc' : 'asc')} />
);

export const PathTable: React.FC<{ rows: PathRow[]; sort: SortProps; loading: boolean } & Pick<CellProps, 'screenName' | 'onPath'>> = ({ rows, sort, loading, screenName, onPath }) => (
    <>
        <thead>
            <tr>
                {head(sort, '画面', 'path')}
                {head(sort, '開いた回数', 'views', 110, true)}
                {head(sort, '人数', 'staffCount', 80, true)}
                {head(sort, '平均の滞在', 'avgSeconds', 110, true)}
                {head(sort, '最後に開いた', 'lastAt', 140)}
            </tr>
        </thead>
        <tbody>
            {rows.length === 0 && <Empty cols={5} loading={loading} />}
            {rows.map((r) => (
                <tr key={r.path} className="al_row">
                    <td className="al_td"><PathCell path={r.path} screenName={screenName} onPath={onPath} /></td>
                    <td className="al_td al_num">{r.views.toLocaleString()}</td>
                    <td className="al_td al_num">{r.staffCount.toLocaleString()}</td>
                    <td className="al_td al_num">{duration(r.avgSeconds)}</td>
                    <td className="al_td al_time">{r.lastAt}</td>
                </tr>
            ))}
        </tbody>
    </>
);

export const StaffTable: React.FC<{ rows: StaffRow[]; sort: SortProps; loading: boolean; onStaff: (name: string) => void }> = ({ rows, sort, loading, onStaff }) => (
    <>
        <thead>
            <tr>
                {head(sort, '担当者', 'staffName')}
                {head(sort, '開いた回数', 'views', 110, true)}
                {head(sort, '画面の種類', 'screens', 110, true)}
                {head(sort, '最後に開いた', 'lastAt', 140)}
            </tr>
        </thead>
        <tbody>
            {rows.length === 0 && <Empty cols={4} loading={loading} />}
            {rows.map((r) => (
                <tr key={r.staffId} className="al_row">
                    <td className="al_td"><StaffCell name={r.staffName} onStaff={onStaff} /></td>
                    <td className="al_td al_num">{r.views.toLocaleString()}</td>
                    <td className="al_td al_num">{r.screens.toLocaleString()}</td>
                    <td className="al_td al_time">{r.lastAt}</td>
                </tr>
            ))}
        </tbody>
    </>
);

export const RowsTable: React.FC<{ rows: LogRow[]; total: number; sort: SortProps; loading: boolean } & CellProps> = ({ rows, total, sort, loading, screenName, onPath, onStaff }) => (
    <>
        <thead>
            <tr>
                {head(sort, '開いた日時', 'openedAt', 150)}
                {head(sort, '担当者', 'staffName', 160)}
                {head(sort, '画面', 'path')}
                {head(sort, '滞在', 'seconds', 90, true)}
                {head(sort, 'IP', 'ip', 130)}
                <th className="al_th">端末</th>
            </tr>
        </thead>
        <tbody>
            {rows.length === 0 && <Empty cols={6} loading={loading} />}
            {rows.map((r) => (
                <tr key={r.id} className="al_row">
                    <td className="al_td al_time">{r.openedAt}</td>
                    <td className="al_td">
                        <StaffCell name={r.staffName} onStaff={onStaff} />
                        <div className="al_sub">{r.authority}{r.division !== '' ? ` ・ ${DIVISION[r.division] ?? r.division}` : ''}</div>
                    </td>
                    <td className="al_td"><PathCell path={r.path} screenName={screenName} onPath={onPath} /></td>
                    <td className="al_td al_num">{duration(r.seconds)}</td>
                    <td className="al_td al_ip">{r.ip}</td>
                    <td className="al_td" title={r.userAgent}>{device(r.userAgent)}</td>
                </tr>
            ))}
            {rows.length > 0 && loading && <DataLoading variant="row" colSpan={6} label="続きを読み込み中…" />}
            {rows.length > 0 && !loading && rows.length < total && (
                <tr><td className="al_td al_empty" colSpan={6}>
                    {`${rows.length.toLocaleString()} / ${total.toLocaleString()} 行を表示中（下までスクロールすると続きを読みます）`}
                </td></tr>
            )}
        </tbody>
    </>
);
```
#### frontend/src/components/accessLog/accessLogFormat.ts
```ts
import apiClient from '../../utils/apiClient';
import { compareBy } from '../header/system/headerPageRules';
import { GUIDE_SCREENS } from '../guide/guideScreens';
import { HEADER_SCREENS } from '../header/headerScreens';
import { REALTY_MENU } from '../realty/RealtyMenu';

/**
 * アクセス記録（AccessLog.tsx）の型と、表示を整える関数（v2.2.355 で AccessLog.tsx から分けた。中身は同じ）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 画面の名前は、左のメニュー（guideScreens.ts）・ヘッダー（headerScreens.tsx）・不動産企画係（RealtyMenu.tsx）から URL で引く。
 *   ⚠️ headerScreens.tsx はアクセス記録の画面を読み込むので（循環）、HEADER_SCREENS は buildScreenNames を呼んだときに読む（モジュールの最初では読まない）。
 * ─────────────────────────────────────────────
 */

/** 明細の1行（② access_log_page / access_log_list） */
export type LogRow = {
    id: number;
    staffId: number;
    staffName: string;
    authority: string;
    division: string;
    path: string;
    openedAt: string;
    lastSeenAt: string | null;
    seconds: number | null;
    ip: string;
    userAgent: string;
};
/** ⚠️ type で書く（useSortable の Record<string, unknown> に入れられるように） */
export type PathRow = { path: string; views: number; staffCount: number; avgSeconds: number | null; lastAt: string };
export type StaffRow = { staffId: number; staffName: string; views: number; screens: number; lastAt: string };

/** 最初のページだけに届く KPI・画面ごと・担当者ごとの集計（v2.2.319。明細の行は rows で30件ずつ） */
export interface ListMeta {
    from: string;
    to: string;
    totals: { views: number; staffCount: number; screens: number };
    byPath: PathRow[];
    byStaff: StaffRow[];
    staffNames: string[];
    truncated: boolean;
    maxRows: number;
    keepMonths: number;
}

export type Tab = 'path' | 'staff' | 'rows';
export type Filter = { from: string; to: string; staff: string; path: string; q: string };
/** ② に送る条件（⚠️ キーは URL と同じ。sort・dir は明細の並べ替え） */
export type Conditions = Filter & { sort: string; dir: string };
export const DEFAULT_ROWS_SORT = { key: 'openedAt', dir: 'desc' };

/** ② に届かないときの予備：今までの POST の access_log_list を読み、明細を ② と同じ式で並べる */
export const loadAllLogs = async (p: Record<string, string>) => {
    const res = await apiClient.post('', {
        request: 'access_log_list', from: p.from ?? '', to: p.to ?? '', staff: p.staff ?? '', path: p.path ?? '', q: p.q ?? '',
    });
    const { rows = [], status, ...meta } = res.data ?? {};
    if (status !== 'ok') throw new Error('unexpected response');
    const sorted = [...(rows as LogRow[])].sort(compareBy(p.sort ?? DEFAULT_ROWS_SORT.key, (p.dir ?? DEFAULT_ROWS_SORT.dir) === 'asc' ? 'asc' : 'desc'));
    return { rows: sorted, meta };
};

export const DIVISION: Record<string, string> = { order: '注文', spec: '建売', used: '中古', all: '全事業', realty: '不動産企画係' };

/** URL → 画面の名前（⚠️ 描くときに作る。上の注記） */
export const buildScreenNames = (): Map<string, string> => {
    const names = new Map<string, string>();
    const add = (path: string | undefined, name: string) => {
        const p = (path ?? '').split('?')[0];
        if (p !== '' && !names.has(p)) names.set(p, name);
    };
    Object.entries(GUIDE_SCREENS).forEach(([name, s]) => {
        if (typeof s.route === 'string') add(s.route, name);
        else if (s.route) Object.values(s.route).forEach((r) => add(r, name));
    });
    HEADER_SCREENS.forEach((s) => add(s.path, s.menu ? `${s.menu} › ${s.item}` : s.item));
    REALTY_MENU.forEach((g) => g.items.forEach((i) => add(i.path, `不動産企画係 › ${i.label}`)));
    return names;
};

/** 滞在時間（⚠️ heartbeat が1回も届かなければ 20秒未満） */
export const duration = (seconds: number | null): string => {
    if (seconds === null) return '20秒未満';
    if (seconds < 60) return `${seconds}秒`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}分`;
    return `${Math.floor(seconds / 3600)}時間${Math.floor((seconds % 3600) / 60)}分`;
};

/** 端末（User-Agent を短く） */
export const device = (ua: string): string => {
    const os = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : '';
    const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : /Firefox\//.test(ua) ? 'Firefox' : '';
    return [os, browser].filter(Boolean).join(' ・ ') || (ua === '' ? '不明' : 'その他');
};
```
#### frontend/src/components/accessLog/accessLogStyle.ts
```ts
/**
 * アクセス記録（AccessLog.tsx）のスタイル（v2.2.355 で AccessLog.tsx から分けた。中身は同じ）。
 * ⚠️ クラス名は al_ で始める（共通の CSS を汚さない）。見た目は GoogleReview.tsx・SecurityLog.tsx に合わせている。
 * ⚠️ 並べ替えの見出しの押せる見た目と ⇅▲▼ は shared/ui/SortableTh.tsx が持つ（v2.2.355〜）。
 * ⚠️ この文字列の中にバッククォートを書かないこと。
 */
export const AL_CSS = `
.al_wrap { font-size: 13px; color: #1f2937; height: 100%; display: flex; flex-direction: column;
           padding: 12px 40px 20px; box-sizing: border-box; }
.al_inner { width: 100%; max-width: 1500px; margin: 0 auto; display: flex; flex-direction: column;
            min-height: 0; flex: 1; gap: 10px; }
.al_note { font-size: 11px; color: #6b7280; }
.al_bar { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; background: #f8fafc;
          border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; flex-shrink: 0; }
.al_label { font-size: 11px; font-weight: 700; color: #6b7280; margin-bottom: 2px; }
.al_kpi { display: flex; gap: 10px; flex-wrap: wrap; flex-shrink: 0; }
.al_kpi_card { flex: 1 1 130px; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; }
.al_kpi_label { font-size: 11px; color: #6b7280; }
.al_kpi_value { font-size: 20px; font-weight: 700; line-height: 1.2; font-variant-numeric: tabular-nums; }
.al_caution { font-size: 11px; color: #92400e; line-height: 1.8; background: #fffbeb; border: 1px solid #fde68a;
              border-radius: 8px; padding: 8px 12px; flex-shrink: 0; }
.al_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px;
            padding: 8px 12px; flex-shrink: 0; }
.al_chips { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; flex-shrink: 0; }
.al_chip { border: 1px solid #bfdbfe; background: #eff6ff; color: #1e40af; border-radius: 999px; font-size: 11px;
           padding: 2px 10px; cursor: pointer; }
.al_chip:hover { background: #dbeafe; }
.al_tabs { display: flex; gap: 4px; border-bottom: 1px solid #e5e7eb; flex-shrink: 0; }
.al_tab { border: none; background: none; padding: 6px 14px; font-size: 12px; font-weight: 700; color: #6b7280;
          border-bottom: 2px solid transparent; margin-bottom: -1px; cursor: pointer; }
.al_tab.is_active { color: #1d4ed8; border-bottom-color: #2563eb; }
.al_tab_count { margin-left: 4px; font-weight: 400; color: #9ca3af; }
.al_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff;
                 flex: 1 1 auto; min-height: 240px; }
.al_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.al_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb;
         padding: 9px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
.al_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
.al_row:hover > .al_td { background: #f8fafc; }
.al_num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.al_time { white-space: nowrap; font-variant-numeric: tabular-nums; }
.al_sub { font-size: 11px; color: #9ca3af; }
.al_link { border: none; background: none; padding: 0; color: #1d4ed8; cursor: pointer; font: inherit; text-align: left; }
.al_link:hover { text-decoration: underline; }
.al_ip { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; white-space: nowrap; }
.al_empty { text-align: center; color: #9ca3af; padding: 32px 0; }
@media (max-width: 900px) { .al_wrap { padding: 12px 16px 16px; } }
`;
```
#### backend/scripts/gas/MemberAddressBackfill.gs
```js
// =====================================================================
// 会員登録のお客様の住所に建物名を足す（v2.2.355。1回きりの補完）
//
// ⚠️ 置き場所: MEMBERtoDashboard.gs と**同じ GAS のプロジェクト**に、別のファイルとして足す。
//   （MEMBER_BRANDS・memberParseBody・memberBuildAddress・memberIsTarget などをそのまま使う）
// ⚠️ 使い方:
//   1. MEMBERaddressBackfillDryRun を実行 → ログで「書き換える件数」と例を確かめる（何も書き換えない）
//   2. よければ MEMBERaddressBackfill を実行 → 書き換える
//   ⚠️ トリガーは付けない（1回だけ手で動かす）。何度動かしても、同じ住所になっていれば書き換えない。
//
// ⚠️ 何をするか:
//   Gmail に残っている会員登録の通知メールを**すべて**読み、メールアドレスごとに最新の住所（建物名まで）を作って、
//   ② の member_address_backfill へ送る（届かなければ ① のゲートウェイ経由で ② へ）。
//   受け側（features/memberEntry/addressBackfill.ts）が、メールが一致し hp_campaign に「会員登録」を含む
//   顧客台帳の住所①と反響の住所を書き換える。
//   ⚠️ 今の住所が新しい住所の先頭と同じとき（建物名を足すだけのとき）だけ書き換える。
//     営業が手で直した住所は書き換えない（ログの「見送り」に出る）。
// ⚠️ 合い言葉はスクリプト プロパティ MEMBER_ENTRY_KEY（MEMBERtoDashboard と同じ）。
// ⚠️ 退会の通知・氏名が読めないメール・連絡先が無いメールは使わない（MEMBERtoDashboard と同じ）。
// =====================================================================

/** 1回に送る件数（⚠️ 受け側の上限は 200） */
const MEMBER_BACKFILL_BATCH = 100;
/** Gmail を1回に読むスレッドの数 */
const MEMBER_BACKFILL_PAGE = 100;
/** 実行時間の上限（GAS は 6分）。超えそうなら途中でやめる（⚠️ もう一度動かせば最初から。書き換え済みは飛ばされる） */
const MEMBER_BACKFILL_LIMIT_MS = 5 * 60 * 1000;

/** 試し（書き換えない） */
function MEMBERaddressBackfillDryRun() {
  memberAddressBackfillRun(true);
}

/** 書き換える */
function MEMBERaddressBackfill() {
  memberAddressBackfillRun(false);
}

/** 会員登録の通知メールすべて（⚠️ newer_than を付けない） */
function memberBackfillQuery(config) {
  const subjects = config.subjects.map(function (s) { return '"' + s + '"'; }).join(' OR ');
  return 'from:' + config.from + ' subject:(' + subjects + ')';
}

/** メールアドレス → 最新の住所 */
function memberCollectAddresses(startedAt) {
  const latest = {};
  let read = 0;
  let stopped = false;
  MEMBER_BRANDS.forEach(function (config) {
    if (stopped) return;
    for (let start = 0; ; start += MEMBER_BACKFILL_PAGE) {
      if (Date.now() - startedAt > MEMBER_BACKFILL_LIMIT_MS) { stopped = true; return; }
      const threads = GmailApp.search(memberBackfillQuery(config), start, MEMBER_BACKFILL_PAGE);
      if (threads.length === 0) break;
      threads.forEach(function (thread) {
        thread.getMessages().forEach(function (message) {
          if (!memberIsTarget(config, message.getFrom(), message.getSubject())) return;
          read += 1;
          const payload = memberBuildPayload(config, message.getSubject(), message.getPlainBody(), message.getDate());
          if (payload.skip || !payload.mail || !payload.address) return;
          const at = message.getDate().getTime();
          // ⚠️ 同じ人のメールが何通もあるとき（登録情報の更新）は新しいほう
          if (!latest[payload.mail] || latest[payload.mail].at < at) {
            latest[payload.mail] = { at: at, address: payload.address };
          }
        });
      });
      if (threads.length < MEMBER_BACKFILL_PAGE) break;
    }
  });
  return { latest: latest, read: read, stopped: stopped };
}

/** 送る（② → 届かなければ ①）。応答の JSON を返す */
function memberBackfillPost(body) {
  const options = { method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true };
  const targets = [['②', MEMBER_EXPRESS_URL], ['①', MEMBER_PHP_URL]];
  for (const target of targets) {
    try {
      const response = UrlFetchApp.fetch(target[1], options);
      const code = response.getResponseCode();
      if (code < 500) {
        if (code !== 200) Logger.log(target[0] + ' ' + code + ' : ' + response.getContentText());
        return code === 200 ? JSON.parse(response.getContentText()) : null;
      }
      Logger.log(target[0] + ' ' + code + '（送り直します）');
    } catch (e) {
      Logger.log(target[0] + ' 送信エラー : ' + e.toString());
    }
  }
  return null;
}

function memberAddressBackfillRun(dryRun) {
  const key = PropertiesService.getScriptProperties().getProperty('MEMBER_ENTRY_KEY');
  if (!key) {
    Logger.log('⚠️ スクリプト プロパティ MEMBER_ENTRY_KEY が未設定です。中止しました。');
    return;
  }
  const startedAt = Date.now();
  const collected = memberCollectAddresses(startedAt);
  const items = Object.keys(collected.latest).map(function (mail) { return { mail: mail, address: collected.latest[mail].address }; });
  Logger.log((dryRun ? '【試し】' : '') + '読んだメール ' + collected.read + ' 通・お客様 ' + items.length + ' 人'
    + (collected.stopped ? '（⚠️ 時間切れで途中まで。もう一度動かしてください）' : ''));

  const total = { received: 0, master: 0, masterSkipped: 0, inquiry: 0, inquirySkipped: 0, notFound: 0 };
  for (let i = 0; i < items.length; i += MEMBER_BACKFILL_BATCH) {
    const result = memberBackfillPost({
      request: 'member_address_backfill',
      key: key,
      dry_run: dryRun ? '1' : '0',
      // ⚠️ 文字列で送る（① を通ると {} が [] になるため）
      items: JSON.stringify(items.slice(i, i + MEMBER_BACKFILL_BATCH))
    });
    if (!result) {
      Logger.log('⚠️ ' + (i + 1) + ' 件目からの送信に失敗しました。中止します。');
      break;
    }
    Object.keys(total).forEach(function (k) { total[k] += Number(result.count[k] || 0); });
    (result.samples || []).forEach(function (s) { Logger.log('例 ' + s.id + ' : ' + s.before + ' → ' + s.after); });
    (result.skippedSamples || []).forEach(function (s) { Logger.log('見送り ' + s.id + ' : 今 ' + s.current + ' ／ メール ' + s.next); });
  }
  Logger.log((dryRun ? '【試し】書き換える件数' : '書き換えた件数')
    + ' 顧客台帳 ' + total.master + '（見送り ' + total.masterSkipped + '）'
    + '・反響 ' + total.inquiry + '（見送り ' + total.inquirySkipped + '）'
    + '・見つからない ' + total.notFound + ' 人');
}
```

### 直したところ（差分）
```diff
diff --git a/backend-express/src/gateway/registry.ts b/backend-express/src/gateway/registry.ts
index 4c3e8ec5f..64fb6954a 100644
--- a/backend-express/src/gateway/registry.ts
+++ b/backend-express/src/gateway/registry.ts
@@ -146,6 +146,7 @@ import { runCompetitorCardsPage, runCompetitorSummaryPage } from '../features/co
 import {
   runTeamSummaryCampaign, runTeamSummaryMedium, runTeamSummaryMonthly, runTeamSummaryOptions, runTeamSummaryPersona, runTeamSummaryStaff,
 } from '../features/teamSummary';
+import { runTeamSummaryMeta } from '../features/teamSummary/meta';
 import {
   runInquiryUpdateBeforeSurvey,
   runInquiryUpdateDuplicate,
@@ -192,6 +193,7 @@ import { issueFormToken } from '../features/beforeSurvey/guard';
 import { runSurveyCustomers, runSurveyLink, runSurveyStaff } from '../features/survey/staff';
 import { runSurveyPublicAfter, runSurveyPublicBefore, runSurveyPublicMaster, runSurveyPublicStaff } from '../features/survey/public';
 import { runMemberEntry } from '../features/memberEntry/entry';
+import { runMemberAddressBackfill } from '../features/memberEntry/addressBackfill';
 import { runHousingBazarEntry } from '../features/housingBazar/entry';
 import { runKagosumaEntry } from '../features/kagosuma/entry';
 import { runTochishinchakuEntry } from '../features/tochishinchaku/entry';
@@ -3251,6 +3253,21 @@ register({
     return result.body;
   },
 });
+/**
+ * ⚠️ v2.2.355 会員登録のお客様の住所に建物名を足す（GAS MEMBERaddressBackfill。1回きりの補完）。合い言葉は member_entry と同じ。
+ *   ⚠️ ② だけ（① に PHP 版は無い）。dry_run '1' で件数だけを返す。
+ */
+register({
+  request: 'member_address_backfill',
+  summary: '【書き込み・合い言葉】会員登録のお客様の住所（master_data.full_address・inquiry_customer.building）に建物名を足す',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'none',
+  handler: async (ctx) => {
+    const result = await runMemberAddressBackfill(ctx.body as Record<string, unknown>);
+    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
+    return result.body;
+  },
+});
 
 /**
  * ⚠️⚠️ **ハウジングバザールの問い合わせの取り込み。書き込み口である。**（v2.2.210）
@@ -3625,6 +3642,8 @@ const TEAM_SUMMARY: [string, string, (body: Record<string, unknown>) => Promise<
   ['team_summary_monthly', 'チームサマリー：月ごとの実績と契約目標・達成率', runTeamSummaryMonthly],
   ['team_summary_staff', 'チームサマリー：担当者ごと・月ごとの来場・次アポ・契約（商談記録）', runTeamSummaryStaff],
   ['team_summary_persona', 'チームサマリー：ペルソナ（年代・総予算・年収・重視項目）ごとの歩留まり', runTeamSummaryPersona],
+  // ⚠️ v2.2.355 Meta 広告（課・店舗の広告セットを店舗名で LIKE。features/teamSummary/meta.ts）
+  ['team_summary_meta', 'チームサマリー：Meta 広告の費用・表示・クリック・着地・CV（広告ごと）', runTeamSummaryMeta],
 ];
 for (const [request, summary, run] of TEAM_SUMMARY) {
   register({
diff --git a/backend/scripts/gas/MEMBERtoDashboard.gs b/backend/scripts/gas/MEMBERtoDashboard.gs
index ada6ff936..124bfb574 100644
--- a/backend/scripts/gas/MEMBERtoDashboard.gs
+++ b/backend/scripts/gas/MEMBERtoDashboard.gs
@@ -21,6 +21,8 @@
 //     （福岡県 → KH久留米店 を追加。存在しない「DJH八代店」「2L出水店」を使わない）
 //   - 退会の通知・氏名が読めないメール・連絡先が無いメールは送らない
 //   - 送信の結果（成功・登録済み・失敗）をログに残す
+//   - v2.2.355 KH・なごみ・JH も「ビル名・建物名・番号」を住所の後ろにつなげる（以前は 2L だけ）。
+//     過去の分は MemberAddressBackfill.gs（MEMBERaddressBackfill）で補った
 // =====================================================================
 
 /** ② のゲートウェイ */
@@ -52,6 +54,8 @@ const MEMBER_BRANDS = [
       '年齢': 'age',
       'ご住所': 'address',
       '町村・番地': 'street',
+      // ⚠️ v2.2.355 建物名も住所に入れる（以前は読んでいなかった）
+      'ビル名・建物名・番号': 'building',
       '何を見て「国分ハウジング」お知りになりましたか？': 'medium',
       '新しいお住まいのご希望': 'wish',
       'ご希望の土地のエリア': 'area',
@@ -94,6 +98,8 @@ const MEMBER_BRANDS = [
       '年齢': 'age',
       'ご住所': 'address',
       '町村・番地': 'street',
+      // ⚠️ v2.2.355 建物名も住所に入れる（フォームに欄があれば。無ければ空のまま）
+      'ビル名・建物名・番号': 'building',
       '何を見て「なごみ工務店」お知りになりましたか？': 'medium',
       '新しいお住まいのご希望': 'wish',
       'ご希望の土地のエリア': 'area',
@@ -111,6 +117,8 @@ const MEMBER_BRANDS = [
       '電話番号': 'mobile',
       'メールアドレス': 'mail',
       'ご住所': 'address',
+      // ⚠️ v2.2.355 建物名も住所に入れる（フォームに欄があれば。無ければ空のまま）
+      'ビル名・建物名・番号': 'building',
       'ジャスフィーホームを知ったきっかけ': 'medium',
       'ご希望の土地のエリアを教えてください': 'area',
       'ご質問・ご相談等': 'question'
@@ -512,6 +520,22 @@ function memberFormatDate(date, pattern) {
   return Utilities.formatDate(date, 'Asia/Tokyo', pattern);
 }
 
+/**
+ * 住所と郵便番号（⚠️ MemberAddressBackfill.gs も使う）。
+ * ⚠️ 2L は項目が分かれて届く。他は「ご住所（〒＋都道府県市区町村）」＋「町村・番地」＋「ビル名・建物名・番号」（v2.2.355〜）。
+ *   例：〒8614301 熊本県宇城市 ／ 豊野町糸石2966 ／ 豊野仮設団地5-2 → 熊本県宇城市豊野町糸石2966豊野仮設団地5-2
+ */
+function memberBuildAddress(config, v) {
+  if (config.brand === '2L') {
+    return {
+      zip: memberToHalfWidth(String(v.zip || '').replace(/[〒\-ー－\s]/g, '')),
+      address: [v.pref, v.city, v.street, v.building].join('').trim()
+    };
+  }
+  const split = memberSplitZip(v.address);
+  return { zip: split[0], address: (split[1] + (v.street || '') + (v.building || '')).trim() };
+}
+
 /**
  * 1通のメールから送る内容を作る。⚠️ 送らないメールは null（理由をログに出す）。
  */
@@ -529,16 +553,9 @@ function memberBuildPayload(config, subject, body, date) {
   if (name === '') return { skip: 'お名前が読めない' };
   if (mail === '' && mobile === '') return { skip: 'メールも電話も無い' };
 
-  // ⚠️ 2L は項目が分かれて届く。他は「ご住所（〒＋都道府県市区町村）」＋「町村・番地」
-  let zip = memberToHalfWidth(String(v.zip || '').replace(/[〒\-ー－\s]/g, ''));
-  let address = '';
-  if (config.brand === '2L') {
-    address = [v.pref, v.city, v.street, v.building].join('').trim();
-  } else {
-    const split = memberSplitZip(v.address);
-    zip = split[0];
-    address = (split[1] + (v.street || '')).trim();
-  }
+  const built = memberBuildAddress(config, v);
+  const zip = built.zip;
+  const address = built.address;
 
   const remarks = [
     ['年齢', v.age],
diff --git a/backend/src/core/db.php b/backend/src/core/db.php
index 6691b035f..b2d8cf3c3 100644
--- a/backend/src/core/db.php
+++ b/backend/src/core/db.php
@@ -51,6 +51,8 @@ const GET_ALLOWED_REQUESTS = [
     'competitor_summary', 'competitor_cards',
     // ⚠️ v2.2.332 チームサマリー（② 専用。予備は無い）
     'team_summary_options', 'team_summary_medium', 'team_summary_campaign', 'team_summary_monthly', 'team_summary_staff', 'team_summary_persona',
+    // ⚠️ v2.2.355 チームサマリーの Meta 広告（② 専用）
+    'team_summary_meta',
     // ⚠️ v2.2.336 ISカレンダーの1週間分（② 専用。予備は POST の inside:list）
     'inside_week',
     // ⚠️ v2.2.337 4半期サマリー（② 専用。予備は POST の company・customerTrend）
diff --git a/backend/src/core/express_proxy.php b/backend/src/core/express_proxy.php
index a9b938210..20db0f4e5 100644
--- a/backend/src/core/express_proxy.php
+++ b/backend/src/core/express_proxy.php
@@ -405,6 +405,8 @@ function expressProxyRequests(): array
         // -----------------------------------------------------------------
         'owners_house_application_list',
         'owners_house_application_import',
+        // ⚠️ v2.2.355 会員登録の住所に建物名を足す（GAS MemberAddressBackfill。合い言葉。② だけ。features/memberEntry/addressBackfill.ts）
+        'member_address_backfill',
         // v2.2.283 新規。オーナーズハウス・モデルハウスの物件（ownershouse）の一覧・1件。読み取り・認証なし。⚠️ ① に PHP ハンドラは無い（② だけ）
         'owners_house_list',
         'owners_house_detail',
@@ -461,6 +463,8 @@ function expressProxyRequests(): array
         'team_summary_monthly',
         'team_summary_staff',
         'team_summary_persona',
+        // ⚠️ v2.2.355: チームサマリーの Meta 広告（GET。② だけ。features/teamSummary/meta.ts）
+        'team_summary_meta',
         // ⚠️ v2.2.336: ISカレンダーの1週間分（GET。② だけ。features/inside.ts）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
         'inside_week',
         // ⚠️ v2.2.337: 4半期サマリー（GET。② だけ。features/quarterSummary/）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
@@ -1038,6 +1042,8 @@ function expressProxyExclusive(): array
         // -----------------------------------------------------------------
         'owners_house_application_list',
         'owners_house_application_import',
+        // ⚠️ v2.2.355 会員登録の住所に建物名を足す（GAS MemberAddressBackfill。合い言葉。② だけ。features/memberEntry/addressBackfill.ts）
+        'member_address_backfill',
         // v2.2.283 新規。オーナーズハウス・モデルハウスの物件（ownershouse）の一覧・1件。読み取り・認証なし。⚠️ ① に PHP ハンドラは無い（② だけ）
         'owners_house_list',
         'owners_house_detail',
@@ -1094,6 +1100,8 @@ function expressProxyExclusive(): array
         'team_summary_monthly',
         'team_summary_staff',
         'team_summary_persona',
+        // ⚠️ v2.2.355: チームサマリーの Meta 広告（GET。② だけ。features/teamSummary/meta.ts）
+        'team_summary_meta',
         // ⚠️ v2.2.336: ISカレンダーの1週間分（GET。② だけ）
         'inside_week',
         // ⚠️ v2.2.337: 4半期サマリー（GET。② だけ）
diff --git a/backend/src/core/request_auth.php b/backend/src/core/request_auth.php
index cd4565796..8f8a09844 100644
--- a/backend/src/core/request_auth.php
+++ b/backend/src/core/request_auth.php
@@ -36,6 +36,7 @@ const REQUEST_AUTH_PUBLIC = [
     'housing_bazar_entry',
     'kagosuma_entry',
     'member_entry',
+    'member_address_backfill',
     'myhomes_entry',
     'tochishinchaku_entry',
     'homes_sale_assessment_entry',
diff --git a/frontend/src/components/header/headerScreens.tsx b/frontend/src/components/header/headerScreens.tsx
index 8146e7934..ee52c32ab 100644
--- a/frontend/src/components/header/headerScreens.tsx
+++ b/frontend/src/components/header/headerScreens.tsx
@@ -6,7 +6,7 @@ import EditShop from './system/EditShop';
 import UploadLoan from './system/UploadLoan';
 import SecurityLog from './system/SecurityLog';
 import SyncLog from './system/SyncLog';
-import AccessLog from './system/AccessLog';
+import AccessLog from '../accessLog/AccessLog';
 import SharedReports from './system/SharedReports';
 import BudgetTable from './system/BudgetTable';
 import CallStatusSettings from './system/CallStatusSettings';
diff --git a/frontend/src/components/header/inquiry/TrackingDetail.tsx b/frontend/src/components/header/inquiry/TrackingDetail.tsx
index 1e04d8e62..3818a084a 100644
--- a/frontend/src/components/header/inquiry/TrackingDetail.tsx
+++ b/frontend/src/components/header/inquiry/TrackingDetail.tsx
@@ -1,6 +1,8 @@
-import React, { useEffect, useMemo, useState } from 'react';
+import React, { useEffect, useState } from 'react';
 import { Modal } from 'react-bootstrap';
 import apiClient from '../../../utils/apiClient';
+import MetaAdsTable, { pct } from '../../../shared/meta/MetaAdsTable';
+import type { MetaAdRow } from '../../../shared/meta/MetaAdsTable';
 
 /**
  * アクセス解析の詳細（v2.2.203 新規）。TrackingSettings.tsx のサマリーで、着地ページ・流入元を押すと開く（size="lg"）。
@@ -11,7 +13,7 @@ import apiClient from '../../../utils/apiClient';
  *   ⚠️ 完了ページで数えるサイトは、CV の一覧に CV の種類と時刻も出す。
  * ⚠️ PV は訪問（30分以内の移動はまとめて1件）。⚠️ 着地ページでは、ページの閲覧の記録（v2.2.203〜）から閲覧回数と前後のページも出す。
  * ⚠️ Meta 広告の数字は ② が取り込んだもの（features/metaAds/）。⚠️ Meta のクリックとこちらの着地は一致しない。
- * ⚠️ 広告の画像の URL は数日で期限が切れる（② が取り込むたびに新しくする）。読めないときは隠す（場所は空けておく）。
+ * ⚠️ v2.2.355 Meta 広告の表は shared/meta/MetaAdsTable.tsx（チームサマリーと共通。見出しを押すと並べ替え、もう一度押すと逆の順）。
  * ⚠️ CV の一覧は個人情報を出さない（日付・反響媒体・キャンペーン・店舗だけ）。
  * ⚠️ アクセス解析（全画面モーダル）の上に重ねるので、後ろを暗くする幕を z-index 1055 に上げる（AmbassadorList.tsx の歩留まりと同じ）。
  * ⚠️ 見た目は GoogleReview.tsx に合わせる（接頭辞 td_）。
@@ -21,10 +23,6 @@ import apiClient from '../../../utils/apiClient';
 export type DetailAxis = 'landing' | 'source';
 
 interface Bucket { key: string; visits: number; ad: number; cv: number }
-interface AdRow {
-    adId: string; name: string; campaign: string; adset: string; status: string; thumbnail: string; meta: boolean;
-    impressions: number; clicks: number; spend: number; landings: number; cv: number;
-}
 interface CvRow { day: string; time: string; kind: string; medium: string; campaign: string; shop: string; source: string; landingUrl: string; adId: string }
 /** 期間（'YYYY-MM-DD'。⚠️ TrackingSettings.tsx の TrackingPeriod と同じ形） */
 export interface DetailPeriod { start: string; end: string }
@@ -38,25 +36,20 @@ interface Detail {
     hours: { hour: number; visits: number }[];
     breakdown: Bucket[];
     devices: Bucket[];
-    ads: AdRow[];
+    ads: MetaAdRow[];
     cvList: CvRow[];
     pageFlow: { views: number; visitors: number; next: Flow[]; prev: Flow[] } | null;
     meta: { configured: boolean; ready: boolean; isMetaSource: boolean };
 }
 
-const yen = (n: number): string => `${Math.round(n).toLocaleString()}円`;
-const pct = (a: number, b: number): string => (b > 0 ? `${((a / b) * 100).toFixed(1)}%` : '—');
 const readable = (url: string): string => {
     if (url === '') return '（不明）';
     try { return decodeURI(url.replace(/^https?:\/\//, '')); } catch { return url.replace(/^https?:\/\//, ''); }
 };
 
-type AdSortKey = 'spend' | 'impressions' | 'clicks' | 'landings' | 'cv' | 'cpa';
-
 const TrackingDetail: React.FC<{ siteId: number; axis: DetailAxis; value: string; period: DetailPeriod; onClose: () => void }> = ({ siteId, axis, value, period, onClose }) => {
     const [data, setData] = useState<Detail | null>(null);
     const [error, setError] = useState('');
-    const [adSort, setAdSort] = useState<AdSortKey>('spend');
 
     useEffect(() => {
         let alive = true;
@@ -71,24 +64,11 @@ const TrackingDetail: React.FC<{ siteId: number; axis: DetailAxis; value: string
         return () => { alive = false; };
     }, [siteId, axis, value, period.start, period.end]);
 
-    const ads = useMemo(() => {
-        const list = [...(data?.ads ?? [])];
-        const cpa = (a: AdRow): number => (a.cv > 0 ? a.spend / a.cv : Number.POSITIVE_INFINITY);
-        return list.sort((a, b) => (adSort === 'cpa' ? cpa(a) - cpa(b) : b[adSort] - a[adSort]));
-    }, [data, adSort]);
-
     const maxDaily = Math.max(1, ...(data?.daily ?? []).map((d) => d.visits));
     /** v2.2.287 CV の種類がある（完了ページで数えるサイト） */
     const hasKind = (data?.cvList ?? []).some((c) => c.kind !== '');
     const maxHour = Math.max(1, ...(data?.hours ?? []).map((h) => h.visits));
     const showMeta = data !== null && (data.meta.isMetaSource || data.ads.some((a) => a.meta));
-    const metaTotal = ads.filter((a) => a.meta).reduce((t, a) => ({ spend: t.spend + a.spend, imp: t.imp + a.impressions, clicks: t.clicks + a.clicks, cv: t.cv + a.cv }), { spend: 0, imp: 0, clicks: 0, cv: 0 });
-
-    const AdHead = ({ label, k }: { label: string; k: AdSortKey }) => (
-        <th className="td_th td_num td_sort" onClick={() => setAdSort(k)} title="クリックで並べ替え">
-            {label}<span className={`td_sort_icon${adSort === k ? ' is_active' : ''}`}>{adSort === k ? (k === 'cpa' ? '▲' : '▼') : '⇅'}</span>
-        </th>
-    );
 
     return (
         <Modal show onHide={onClose} size="lg" centered scrollable backdropClassName="td_backdrop" contentClassName="td_content">
@@ -147,58 +127,10 @@ const TrackingDetail: React.FC<{ siteId: number; axis: DetailAxis; value: string
                             <BucketTable rows={data.breakdown} label={axis === 'landing' ? '流入元' : '着地ページ'} url={axis === 'source'} />
                         </section>
 
-                        {(showMeta || ads.length > 0) && (
+                        {(showMeta || data.ads.length > 0) && (
                             <section className="td_section">
                                 <h6 className="td_h">{showMeta ? 'Meta 広告' : '広告別（utm_content）'}</h6>
-                                {showMeta && !data.meta.configured && <div className="td_note">※ Meta 広告のトークンが設定されていないため、表示回数・費用はありません。</div>}
-                                {showMeta && data.meta.configured && !data.meta.ready && <div className="td_note">※ Meta 広告の表がまだありません（データベースの準備が必要です）。</div>}
-                                {showMeta && metaTotal.spend > 0 && (
-                                    <div className="td_meta_sum">
-                                        費用 <b>{yen(metaTotal.spend)}</b>・表示 <b>{metaTotal.imp.toLocaleString()}</b>・クリック <b>{metaTotal.clicks.toLocaleString()}</b>（CTR {pct(metaTotal.clicks, metaTotal.imp)}）・CV <b>{metaTotal.cv}</b>・CPA <b>{metaTotal.cv > 0 ? yen(metaTotal.spend / metaTotal.cv) : '—'}</b>
-                                    </div>
-                                )}
-                                <div className="td_table_wrap">
-                                    <table className="td_table">
-                                        <thead>
-                                            <tr>
-                                                <th className="td_th">広告</th>
-                                                <AdHead label="費用" k="spend" />
-                                                <AdHead label="表示" k="impressions" />
-                                                <AdHead label="クリック" k="clicks" />
-                                                <th className="td_th td_num">CTR</th>
-                                                <AdHead label="着地" k="landings" />
-                                                <AdHead label="CV" k="cv" />
-                                                <AdHead label="CPA" k="cpa" />
-                                            </tr>
-                                        </thead>
-                                        <tbody>
-                                            {ads.length === 0 ? (
-                                                <tr><td className="td_td td_empty" colSpan={8}>この期間に費用・表示・着地のある広告はありません。</td></tr>
-                                            ) : ads.map((a) => (
-                                                <tr key={a.adId}>
-                                                    <td className="td_td">
-                                                        <div className="td_ad">
-                                                            {a.thumbnail ? <img className="td_thumb" src={a.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer"
-                                                                    onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} /> : <div className="td_thumb td_thumb_none" />}
-                                                            <div>
-                                                                <div className="td_ad_name">{a.name || a.adId}</div>
-                                                                <div className="td_sub">{a.campaign}{a.adset && ` ／ ${a.adset}`}{a.status && a.status !== 'ACTIVE' && <span className="td_status">{a.status === 'PAUSED' ? '停止中' : a.status}</span>}</div>
-                                                            </div>
-                                                        </div>
-                                                    </td>
-                                                    <td className="td_td td_num">{a.meta ? yen(a.spend) : '—'}</td>
-                                                    <td className="td_td td_num">{a.meta ? a.impressions.toLocaleString() : '—'}</td>
-                                                    <td className="td_td td_num">{a.meta ? a.clicks.toLocaleString() : '—'}</td>
-                                                    <td className="td_td td_num">{a.meta ? pct(a.clicks, a.impressions) : '—'}</td>
-                                                    <td className="td_td td_num">{a.landings.toLocaleString()}</td>
-                                                    <td className="td_td td_num">{a.cv > 0 ? <b>{a.cv}</b> : 0}</td>
-                                                    <td className="td_td td_num">{a.meta && a.cv > 0 ? yen(a.spend / a.cv) : '—'}</td>
-                                                </tr>
-                                            ))}
-                                        </tbody>
-                                    </table>
-                                </div>
-                                <div className="td_note">※ 費用・表示・クリックは Meta の数字、着地・CV はサイトの記録です。広告ブロッカーや表示前の離脱があるため、クリックと着地は一致しません。</div>
+                                <MetaAdsTable ads={data.ads} showMeta={showMeta} status={data.meta} />
                             </section>
                         )}
 
@@ -332,10 +264,6 @@ const CSS = `
 .td_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; max-height: 280px; }
 .td_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
 .td_th { position: sticky; top: 0; z-index: 1; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 7px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; }
-.td_sort { cursor: pointer; user-select: none; }
-.td_sort:hover { background: #eef2f7; }
-.td_sort_icon { margin-left: 4px; font-size: 10px; color: #cbd5e1; }
-.td_sort_icon.is_active { color: #2563eb; }
 .td_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: middle; }
 .td_num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
 .td_date { white-space: nowrap; font-variant-numeric: tabular-nums; }
@@ -343,11 +271,6 @@ const CSS = `
 .td_link { color: #1d4ed8; text-decoration: none; }
 .td_link:hover { text-decoration: underline; }
 .td_empty { color: #9ca3af; text-align: center; padding: 16px; }
-.td_ad { display: flex; gap: 8px; align-items: center; min-width: 200px; }
-.td_thumb { width: 40px; height: 40px; border-radius: 6px; object-fit: cover; flex-shrink: 0; background: #f3f4f6; border: 1px solid #e5e7eb; }
-.td_ad_name { font-weight: 700; font-size: 12px; }
-.td_status { margin-left: 6px; font-size: 10px; color: #6b7280; background: #f3f4f6; border-radius: 999px; padding: 1px 6px; }
-.td_meta_sum { font-size: 12px; background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 8px; padding: 6px 10px; }
 `;
 
 export default TrackingDetail;
diff --git a/frontend/src/components/header/system/AccessLog.tsx b/frontend/src/components/header/system/AccessLog.tsx
index 6a5f947a1..296621984 100644
--- a/frontend/src/components/header/system/AccessLog.tsx
+++ b/frontend/src/components/header/system/AccessLog.tsx
@@ -1,426 +1,5 @@
-import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
-import apiClient from '../../../utils/apiClient';
-import { usePagedList } from '../../../shared/hooks/usePagedList';
-import { useListUrlSync } from '../../database/listUrl';
-import { compareBy } from './headerPageRules';
-import { GUIDE_SCREENS } from '../../guide/guideScreens';
-import { HEADER_SCREENS } from '../headerScreens';
-import { REALTY_MENU } from '../../realty/RealtyMenu';
-
 /**
- * アクセス記録（v2.2.266 新規）。ヘッダーの「システム管理 → アクセス記録」（⚠️ Master だけ。headerScreens.tsx）。
- *
- * ─────────────────────────────────────────────
- *   ② access_log_list（backend-express/src/features/accessLog.ts）で読む。⚠️ ② も Master だけに絞っている。
- *   書くのは ActiveUser.tsx（画面を移ったとき access_log:open、20秒ごとに heartbeat）。
- *
- * ⚠️ 滞在時間は「開いてから最後の heartbeat まで」（20秒ごと）。⚠️ タブを開いたままにしていれば、見ていなくても伸びる。
- * ⚠️ 集計（KPI・画面ごと・担当者ごと）は絞り込み後の全件。明細は新しい順に上限まで。
- * ⚠️ 画面の名前は、左のメニュー（guideScreens.ts）・ヘッダー（headerScreens.tsx）・不動産企画係（RealtyMenu.tsx）から URL で引く。
- *   ⚠️ 名前が無い URL はそのまま出す。
- *   ⚠️ headerScreens.tsx はこの画面を読み込むので、HEADER_SCREENS は描くときに読む（モジュールの最初では読まない）。
- * ⚠️ 見た目は GoogleReview.tsx・SecurityLog.tsx に合わせている（接頭辞 al_）。⚠️ 閉じるボタンは無い（ページ）。
- * ─────────────────────────────────────────────
+ * ⚠️ v2.2.355 アクセス記録は components/accessLog/ に移した。このファイルは移した先を渡し直しているだけ（どこからも読んでいない）。
+ * ⚠️ 夜間モードでファイルを消せなかったため残している。消してよい（git rm frontend/src/components/header/system/AccessLog.tsx）。
  */
-
-interface LogRow {
-    id: number;
-    staffId: number;
-    staffName: string;
-    authority: string;
-    division: string;
-    path: string;
-    openedAt: string;
-    lastSeenAt: string | null;
-    seconds: number | null;
-    ip: string;
-    userAgent: string;
-}
-interface PathRow { path: string; views: number; staffCount: number; avgSeconds: number | null; lastAt: string }
-interface StaffRow { staffId: number; staffName: string; views: number; screens: number; lastAt: string }
-
-/** 最初のページだけに届く KPI・画面ごと・担当者ごとの集計（v2.2.319。明細の行は rows で30件ずつ） */
-interface ListMeta {
-    from: string;
-    to: string;
-    totals: { views: number; staffCount: number; screens: number };
-    byPath: PathRow[];
-    byStaff: StaffRow[];
-    staffNames: string[];
-    truncated: boolean;
-    maxRows: number;
-    keepMonths: number;
-}
-
-type Tab = 'path' | 'staff' | 'rows';
-type Filter = { from: string; to: string; staff: string; path: string; q: string };
-/** ② に送る条件（⚠️ キーは URL と同じ。sort・dir は明細の並べ替え） */
-type Conditions = Filter & { sort: string; dir: string };
-const DEFAULT_ROWS_SORT = { key: 'openedAt', dir: 'desc' };
-
-/** ② に届かないときの予備：今までの POST の access_log_list を読み、明細を ② と同じ式で並べる */
-const loadAllLogs = async (p: Record<string, string>) => {
-    const res = await apiClient.post('', {
-        request: 'access_log_list', from: p.from ?? '', to: p.to ?? '', staff: p.staff ?? '', path: p.path ?? '', q: p.q ?? '',
-    });
-    const { rows = [], status, ...meta } = res.data ?? {};
-    if (status !== 'ok') throw new Error('unexpected response');
-    const sorted = [...(rows as LogRow[])].sort(compareBy(p.sort ?? DEFAULT_ROWS_SORT.key, (p.dir ?? DEFAULT_ROWS_SORT.dir) === 'asc' ? 'asc' : 'desc'));
-    return { rows: sorted, meta };
-};
-
-const DIVISION: Record<string, string> = { order: '注文', spec: '建売', used: '中古', all: '全事業', realty: '不動産企画係' };
-
-/** URL → 画面の名前（⚠️ 描くときに作る。上の注記） */
-const buildScreenNames = (): Map<string, string> => {
-    const names = new Map<string, string>();
-    const add = (path: string | undefined, name: string) => {
-        const p = (path ?? '').split('?')[0];
-        if (p !== '' && !names.has(p)) names.set(p, name);
-    };
-    Object.entries(GUIDE_SCREENS).forEach(([name, s]) => {
-        if (typeof s.route === 'string') add(s.route, name);
-        else if (s.route) Object.values(s.route).forEach((r) => add(r, name));
-    });
-    HEADER_SCREENS.forEach((s) => add(s.path, s.menu ? `${s.menu} › ${s.item}` : s.item));
-    REALTY_MENU.forEach((g) => g.items.forEach((i) => add(i.path, `不動産企画係 › ${i.label}`)));
-    return names;
-};
-
-/** 滞在時間（⚠️ heartbeat が1回も届かなければ 20秒未満） */
-const duration = (seconds: number | null): string => {
-    if (seconds === null) return '20秒未満';
-    if (seconds < 60) return `${seconds}秒`;
-    if (seconds < 3600) return `${Math.floor(seconds / 60)}分`;
-    return `${Math.floor(seconds / 3600)}時間${Math.floor((seconds % 3600) / 60)}分`;
-};
-
-/** 端末（User-Agent を短く） */
-const device = (ua: string): string => {
-    const os = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : '';
-    const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : /Firefox\//.test(ua) ? 'Firefox' : '';
-    return [os, browser].filter(Boolean).join(' ・ ') || (ua === '' ? '不明' : 'その他');
-};
-
-type SortState = { key: string; order: 'asc' | 'desc' };
-
-const sortRows = <T,>(list: T[], { key, order }: SortState): T[] => {
-    const dir = order === 'asc' ? 1 : -1;
-    return [...list].sort((a, b) => {
-        const av = (a as Record<string, unknown>)[key] ?? '';
-        const bv = (b as Record<string, unknown>)[key] ?? '';
-        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
-        return String(av).localeCompare(String(bv), 'ja') * dir;
-    });
-};
-
-const AccessLog = () => {
-    /** 開いたときの URL の条件（⚠️ state の初期値にだけ使う） */
-    const [initUrl] = useState(() => new URLSearchParams(window.location.search));
-    const urlValue = (key: string) => initUrl.get(key) ?? '';
-    const initial: Conditions = {
-        from: urlValue('from'), to: urlValue('to'), staff: urlValue('staff'), path: urlValue('path'), q: urlValue('q'),
-        sort: urlValue('sort') || DEFAULT_ROWS_SORT.key, dir: urlValue('dir') === 'asc' ? 'asc' : urlValue('dir') === 'desc' ? 'desc' : DEFAULT_ROWS_SORT.dir,
-    };
-    /** 入力欄（⚠️ 「表示」・選択で cond に移す） */
-    const [filter, setFilter] = useState<Filter>({ from: initial.from, to: initial.to, staff: initial.staff, path: initial.path, q: initial.q });
-    /** ② に送っている条件（⚠️ 変わったら明細を初めの30件から読み直す） */
-    const [cond, setCond] = useState<Conditions>(initial);
-    const [tab, setTab] = useState<Tab>(initial.path !== '' || initial.staff !== '' ? 'rows' : 'path');
-    /** 画面ごと・担当者ごとの並べ替え（⚠️ 集計は全部届くので画面で並べる。明細は cond の sort・dir で ② が並べる） */
-    const [sort, setSort] = useState<Record<'path' | 'staff', SortState>>({
-        path: { key: 'views', order: 'desc' },
-        staff: { key: 'views', order: 'desc' },
-    });
-
-    const screenNames = useMemo(buildScreenNames, []);
-    const screenName = useCallback((path: string) => screenNames.get(path) ?? '', [screenNames]);
-
-    /** ② に送る条件・URL（⚠️ 空の条件と既定の並びは出さない。⚠️ 期間が空なら ② が直近7日にする） */
-    const listParams = useMemo(() => {
-        const p: Record<string, string> = {};
-        (['from', 'to', 'staff', 'path', 'q'] as const).forEach((k) => { if (cond[k] !== '') p[k] = cond[k]; });
-        if (cond.sort !== DEFAULT_ROWS_SORT.key || cond.dir !== DEFAULT_ROWS_SORT.dir) { p.sort = cond.sort; p.dir = cond.dir; }
-        return p;
-    }, [cond]);
-    useListUrlSync(listParams, 1, 20, []);
-
-    /**
-     * v2.2.319 ② の access_log_page（GET）で、明細を並べた30件ずつ読む。明細の表の下までスクロールすると続きを読む（usePagedList）。
-     * ⚠️ KPI・画面ごと・担当者ごとは最初のページだけ届く（meta）。⚠️ ② に届かないときは今までの POST の access_log_list に切り替える。
-     */
-    const tableWrapRef = useRef<HTMLDivElement>(null);
-    const { rows, total, meta, loading, error, onScroll } = usePagedList<LogRow>({
-        request: 'access_log_page', params: listParams, scrollRef: tableWrapRef, fallback: loadAllLogs, scrollEnabled: tab === 'rows',
-    });
-    const data = meta.totals ? (meta as unknown as ListMeta) : null;
-
-    // ⚠️ 期間を空で送ったときは ② が決めた期間（直近7日）を入力欄に出す
-    useEffect(() => {
-        if (data && filter.from === '' && filter.to === '') setFilter((f) => ({ ...f, from: data.from, to: data.to }));
-        // eslint-disable-next-line react-hooks/exhaustive-deps
-    }, [data]);
-
-    const apply = (patch: Partial<Filter> = {}) => {
-        const next = { ...filter, ...patch };
-        setFilter(next);
-        setCond((c) => ({ ...c, ...next }));
-    };
-
-    const th = (t: Tab, label: string, key: string, width?: number, numeric = false) => {
-        const current: SortState = t === 'rows' ? { key: cond.sort, order: cond.dir === 'asc' ? 'asc' : 'desc' } : sort[t];
-        const active = current.key === key;
-        const next: SortState = active ? { key, order: current.order === 'asc' ? 'desc' : 'asc' } : { key, order: numeric || key.endsWith('At') ? 'desc' : 'asc' };
-        return (
-            <th className={`al_th al_th_sort${numeric ? ' al_num' : ''}`} style={{ width }} title="クリックで並べ替え"
-                onClick={() => (t === 'rows' ? setCond((c) => ({ ...c, sort: next.key, dir: next.order })) : setSort((p) => ({ ...p, [t]: next })))}>
-                {label}<span className={`al_sort_icon${active ? ' is_active' : ''}`}>{active ? (current.order === 'asc' ? '▲' : '▼') : '⇅'}</span>
-            </th>
-        );
-    };
-
-    const byPath = useMemo(() => sortRows(data?.byPath ?? [], sort.path), [data, sort.path]);
-    const byStaff = useMemo(() => sortRows(data?.byStaff ?? [], sort.staff), [data, sort.staff]);
-
-    const kpi = (label: string, value: string) => (
-        <div className="al_kpi_card">
-            <div className="al_kpi_label">{label}</div>
-            <div className="al_kpi_value">{value}</div>
-        </div>
-    );
-
-    const pathCell = (path: string) => (
-        <button type="button" className="al_link" title="この画面だけを出す" onClick={() => { setTab('rows'); apply({ path }); }}>
-            {screenName(path) !== '' ? screenName(path) : path}
-            {screenName(path) !== '' && <span className="al_sub"> {path}</span>}
-        </button>
-    );
-    const staffCell = (name: string) => (
-        <button type="button" className="al_link" title="この人だけを出す" onClick={() => { setTab('rows'); apply({ staff: name }); }}>{name}</button>
-    );
-
-    const t = data?.totals;
-    const empty = (cols: number) => (
-        <tr><td className="al_td al_empty" colSpan={cols}>{loading ? '読み込み中…' : '該当する記録はありません'}</td></tr>
-    );
-
-    return (
-        <div className="al_wrap">
-            <style>{`
-                .al_wrap { font-size: 13px; color: #1f2937; height: 100%; display: flex; flex-direction: column;
-                           padding: 12px 40px 20px; box-sizing: border-box; }
-                .al_inner { width: 100%; max-width: 1500px; margin: 0 auto; display: flex; flex-direction: column;
-                            min-height: 0; flex: 1; gap: 10px; }
-                .al_note { font-size: 11px; color: #6b7280; }
-                .al_bar { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; background: #f8fafc;
-                          border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; flex-shrink: 0; }
-                .al_label { font-size: 11px; font-weight: 700; color: #6b7280; margin-bottom: 2px; }
-                .al_kpi { display: flex; gap: 10px; flex-wrap: wrap; flex-shrink: 0; }
-                .al_kpi_card { flex: 1 1 130px; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; }
-                .al_kpi_label { font-size: 11px; color: #6b7280; }
-                .al_kpi_value { font-size: 20px; font-weight: 700; line-height: 1.2; font-variant-numeric: tabular-nums; }
-                .al_caution { font-size: 11px; color: #92400e; line-height: 1.8; background: #fffbeb; border: 1px solid #fde68a;
-                              border-radius: 8px; padding: 8px 12px; flex-shrink: 0; }
-                .al_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px;
-                            padding: 8px 12px; flex-shrink: 0; }
-                .al_chips { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; flex-shrink: 0; }
-                .al_chip { border: 1px solid #bfdbfe; background: #eff6ff; color: #1e40af; border-radius: 999px; font-size: 11px;
-                           padding: 2px 10px; cursor: pointer; }
-                .al_chip:hover { background: #dbeafe; }
-                .al_tabs { display: flex; gap: 4px; border-bottom: 1px solid #e5e7eb; flex-shrink: 0; }
-                .al_tab { border: none; background: none; padding: 6px 14px; font-size: 12px; font-weight: 700; color: #6b7280;
-                          border-bottom: 2px solid transparent; margin-bottom: -1px; cursor: pointer; }
-                .al_tab.is_active { color: #1d4ed8; border-bottom-color: #2563eb; }
-                .al_tab_count { margin-left: 4px; font-weight: 400; color: #9ca3af; }
-                .al_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff;
-                                 flex: 1 1 auto; min-height: 240px; }
-                .al_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
-                .al_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb;
-                         padding: 9px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
-                .al_th_sort { cursor: pointer; user-select: none; }
-                .al_th_sort:hover { background: #eef2f7; }
-                .al_sort_icon { margin-left: 6px; font-size: 10px; color: #cbd5e1; }
-                .al_sort_icon.is_active { color: #2563eb; }
-                .al_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
-                .al_row:hover > .al_td { background: #f8fafc; }
-                .al_num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
-                .al_time { white-space: nowrap; font-variant-numeric: tabular-nums; }
-                .al_sub { font-size: 11px; color: #9ca3af; }
-                .al_link { border: none; background: none; padding: 0; color: #1d4ed8; cursor: pointer; font: inherit; text-align: left; }
-                .al_link:hover { text-decoration: underline; }
-                .al_pill { display: inline-block; border-radius: 999px; font-size: 10px; font-weight: 700; padding: 0 7px;
-                           background: #f3f4f6; color: #4b5563; margin-left: 4px; white-space: nowrap; }
-                .al_ip { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; white-space: nowrap; }
-                .al_empty { text-align: center; color: #9ca3af; padding: 32px 0; }
-                @media (max-width: 900px) { .al_wrap { padding: 12px 16px 16px; } }
-            `}</style>
-
-            <div className="al_inner">
-                <div className="al_note">
-                    誰が・いつ・どの画面を開いたかの記録です（v2.2.266 から）。管理者だけが見られます。
-                </div>
-
-                <div className="al_bar">
-                    <div>
-                        <div className="al_label">期間</div>
-                        <div className="d-flex align-items-center gap-1">
-                            <input type="date" className="form-control form-control-sm" style={{ width: 140 }} value={filter.from}
-                                onChange={(e) => setFilter((f) => ({ ...f, from: e.target.value }))} aria-label="期間の始め" />
-                            <span className="al_note">〜</span>
-                            <input type="date" className="form-control form-control-sm" style={{ width: 140 }} value={filter.to}
-                                onChange={(e) => setFilter((f) => ({ ...f, to: e.target.value }))} aria-label="期間の終わり" />
-                        </div>
-                    </div>
-                    <div>
-                        <div className="al_label">担当者</div>
-                        <select className="form-select form-select-sm" style={{ width: 160 }} value={filter.staff}
-                            onChange={(e) => apply({ staff: e.target.value })} aria-label="担当者">
-                            <option value="">すべて</option>
-                            {(data?.staffNames ?? []).map((n) => <option key={n} value={n}>{n}</option>)}
-                            {filter.staff !== '' && !(data?.staffNames ?? []).includes(filter.staff) && <option value={filter.staff}>{filter.staff}</option>}
-                        </select>
-                    </div>
-                    <div>
-                        <div className="al_label">キーワード</div>
-                        <input className="form-control form-control-sm" style={{ width: 200 }} value={filter.q} placeholder="名前・URL・IP の一部"
-                            onChange={(e) => setFilter((f) => ({ ...f, q: e.target.value }))}
-                            onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} aria-label="キーワード" />
-                    </div>
-                    <button type="button" className="btn btn-sm btn-primary" onClick={() => apply()} disabled={loading}>
-                        {loading ? '読み込み中…' : '表示'}
-                    </button>
-                </div>
-
-                {(filter.path !== '' || filter.staff !== '') && (
-                    <div className="al_chips">
-                        <span className="al_note">絞り込み（押すと外す）:</span>
-                        {filter.staff !== '' && <button type="button" className="al_chip" onClick={() => apply({ staff: '' })}>担当者：{filter.staff} ✕</button>}
-                        {filter.path !== '' && (
-                            <button type="button" className="al_chip" onClick={() => apply({ path: '' })}>
-                                画面：{screenName(filter.path) || filter.path} ✕
-                            </button>
-                        )}
-                    </div>
-                )}
-
-                {error !== '' && <div className="al_error" role="alert">{error}</div>}
-
-                {data && t && (
-                    <>
-                        <div className="al_kpi">
-                            {kpi('開いた回数', t.views.toLocaleString())}
-                            {kpi('担当者', `${t.staffCount.toLocaleString()}人`)}
-                            {kpi('画面の種類', t.screens.toLocaleString())}
-                            {kpi('1人あたりの回数', t.staffCount > 0 ? (Math.round((t.views / t.staffCount) * 10) / 10).toLocaleString() : '0')}
-                        </div>
-
-                        <div className="al_caution">
-                            滞在時間は、画面を開いてから最後に在席の合図（20秒ごと）が届くまでのおおよその時間です。画面を開いたまま席を離れても伸びます。
-                            記録は {data.keepMonths}か月で消えます。
-                            {data.truncated && <><br />⚠️ 明細は新しい順に {data.maxRows.toLocaleString()} 行までを出しています（集計はすべての行で数えています）。期間を短くするか、担当者・画面で絞ってください。</>}
-                        </div>
-
-                        <div className="al_tabs" role="tablist">
-                            {([['path', '画面ごと', byPath.length], ['staff', '担当者ごと', byStaff.length], ['rows', '明細', total]] as [Tab, string, number][]).map(([k, label, n]) => (
-                                <button key={k} type="button" role="tab" aria-selected={tab === k} className={`al_tab${tab === k ? ' is_active' : ''}`}
-                                    onClick={() => setTab(k)}>
-                                    {label}<span className="al_tab_count">{n.toLocaleString()}</span>
-                                </button>
-                            ))}
-                        </div>
-
-                        <div className="al_table_wrap" ref={tableWrapRef} onScroll={onScroll}>
-                            <table className="al_table">
-                                {tab === 'path' && (
-                                    <>
-                                        <thead>
-                                            <tr>
-                                                {th('path', '画面', 'path')}
-                                                {th('path', '開いた回数', 'views', 110, true)}
-                                                {th('path', '人数', 'staffCount', 80, true)}
-                                                {th('path', '平均の滞在', 'avgSeconds', 110, true)}
-                                                {th('path', '最後に開いた', 'lastAt', 140)}
-                                            </tr>
-                                        </thead>
-                                        <tbody>
-                                            {byPath.length === 0 && empty(5)}
-                                            {byPath.map((r) => (
-                                                <tr key={r.path} className="al_row">
-                                                    <td className="al_td">{pathCell(r.path)}</td>
-                                                    <td className="al_td al_num">{r.views.toLocaleString()}</td>
-                                                    <td className="al_td al_num">{r.staffCount.toLocaleString()}</td>
-                                                    <td className="al_td al_num">{duration(r.avgSeconds)}</td>
-                                                    <td className="al_td al_time">{r.lastAt}</td>
-                                                </tr>
-                                            ))}
-                                        </tbody>
-                                    </>
-                                )}
-                                {tab === 'staff' && (
-                                    <>
-                                        <thead>
-                                            <tr>
-                                                {th('staff', '担当者', 'staffName')}
-                                                {th('staff', '開いた回数', 'views', 110, true)}
-                                                {th('staff', '画面の種類', 'screens', 110, true)}
-                                                {th('staff', '最後に開いた', 'lastAt', 140)}
-                                            </tr>
-                                        </thead>
-                                        <tbody>
-                                            {byStaff.length === 0 && empty(4)}
-                                            {byStaff.map((r) => (
-                                                <tr key={r.staffId} className="al_row">
-                                                    <td className="al_td">{staffCell(r.staffName)}</td>
-                                                    <td className="al_td al_num">{r.views.toLocaleString()}</td>
-                                                    <td className="al_td al_num">{r.screens.toLocaleString()}</td>
-                                                    <td className="al_td al_time">{r.lastAt}</td>
-                                                </tr>
-                                            ))}
-                                        </tbody>
-                                    </>
-                                )}
-                                {tab === 'rows' && (
-                                    <>
-                                        <thead>
-                                            <tr>
-                                                {th('rows', '開いた日時', 'openedAt', 150)}
-                                                {th('rows', '担当者', 'staffName', 160)}
-                                                {th('rows', '画面', 'path')}
-                                                {th('rows', '滞在', 'seconds', 90, true)}
-                                                {th('rows', 'IP', 'ip', 130)}
-                                                <th className="al_th">端末</th>
-                                            </tr>
-                                        </thead>
-                                        <tbody>
-                                            {rows.length === 0 && empty(6)}
-                                            {rows.map((r) => (
-                                                <tr key={r.id} className="al_row">
-                                                    <td className="al_td al_time">{r.openedAt}</td>
-                                                    <td className="al_td">
-                                                        {staffCell(r.staffName)}
-                                                        <div className="al_sub">{r.authority}{r.division !== '' ? ` ・ ${DIVISION[r.division] ?? r.division}` : ''}</div>
-                                                    </td>
-                                                    <td className="al_td">{pathCell(r.path)}</td>
-                                                    <td className="al_td al_num">{duration(r.seconds)}</td>
-                                                    <td className="al_td al_ip">{r.ip}</td>
-                                                    <td className="al_td" title={r.userAgent}>{device(r.userAgent)}</td>
-                                                </tr>
-                                            ))}
-                                            {rows.length > 0 && (rows.length < total || loading) && (
-                                                <tr><td className="al_td al_empty" colSpan={6}>
-                                                    {loading ? '読み込み中…' : `${rows.length.toLocaleString()} / ${total.toLocaleString()} 行を表示中（下までスクロールすると続きを読みます）`}
-                                                </td></tr>
-                                            )}
-                                        </tbody>
-                                    </>
-                                )}
-                            </table>
-                        </div>
-                    </>
-                )}
-            </div>
-        </div>
-    );
-};
-
-export default AccessLog;
+export { default } from '../../accessLog/AccessLog';
diff --git a/frontend/src/components/teamSummary/KpiTable.tsx b/frontend/src/components/teamSummary/KpiTable.tsx
index 92a911275..92e0c299a 100644
--- a/frontend/src/components/teamSummary/KpiTable.tsx
+++ b/frontend/src/components/teamSummary/KpiTable.tsx
@@ -8,15 +8,16 @@ import { fmtNum, fmtPct, fmtYen, useSortable } from './teamSummaryRules';
  * ⚠️ 読み込み中は表の場所に DataLoading を出す（真っ白で待たせない）。
  * ⚠️ v2.2.348 lastKey を渡すと、数の列の下に前の年の数と増減を出す（販促媒体ごとの昨対。行の r[lastKey] に同じキーの数がある）。
  * ⚠️ v2.2.353 率の列（歩留まり）も、前の年より良ければ右に緑の上向き矢印、悪ければ赤の下向き矢印。下に前の年の率と差（pt）。
- * ⚠️ v2.2.354 数の列のうち trend の列（来場・次アポ）にも、前の年より多ければ緑の ⇧、少なければ赤の ⇩。矢印は ⇧ ⇩ の文字（太く見せる。2026-12-07 の指示）。
+ * ⚠️ v2.2.355 数の列（総反響・来場・次アポ・契約）は、率ではなく実数の差で比べる（矢印の向きも下の「昨年 ○・±○」も）。
+ * ⚠️ v2.2.354 数の列のうち trend の列（v2.2.355 から総反響〜契約の4列）にも、前の年より多ければ緑の上向き、少なければ赤の下向き。v2.2.355 から矢印は塗りつぶし（SVG。TrendArrow）。
  */
 export type Column = { key: string; label: string; kind: 'num' | 'pct' | 'yen'; group?: boolean; title?: string; trend?: boolean };
 
 export const KPI_COLUMNS: Column[] = [
-    { key: 'register', label: '総反響', kind: 'num' },
+    { key: 'register', label: '総反響', kind: 'num', trend: true },
     { key: 'interview', label: '来場', kind: 'num', trend: true },
     { key: 'appointment', label: '次アポ', kind: 'num', trend: true },
-    { key: 'contract', label: '契約', kind: 'num' },
+    { key: 'contract', label: '契約', kind: 'num', trend: true },
     { key: 'interviewRate', label: '来場率', kind: 'pct', group: true, title: '来場 ÷ 総反響' },
     { key: 'appointmentRate', label: '次アポ率', kind: 'pct', title: '次アポ ÷ 総反響' },
     { key: 'contractRate', label: '契約率', kind: 'pct', title: '契約 ÷ 総反響' },
@@ -41,12 +42,15 @@ const cell = (c: Column, v: unknown): string => {
     const n = typeof v === 'number' ? v : null;
     return c.kind === 'pct' ? fmtPct(n) : c.kind === 'yen' ? fmtYen(n) : fmtNum(n);
 };
-/** 昨対の一言（例「昨年 120・+8%」）。⚠️ 前の年が 0 のときは増減を出さない */
+/**
+ * 昨対の一言（例「昨年 120・+8」）。
+ * ⚠️ v2.2.355 実数（総反響〜契約）は率ではなく実数の差で出す（2026-12-07 の指示。以前は「+8%」）。差が 0 のときは「±0」。
+ */
 export const lastYearText = (now: unknown, last: unknown): string | null => {
     if (typeof last !== 'number') return null;
-    if (typeof now !== 'number' || last === 0) return `昨年 ${last.toLocaleString()}`;
-    const pct = Math.round(((now - last) / last) * 100);
-    return `昨年 ${last.toLocaleString()}・${pct > 0 ? '+' : ''}${pct}%`;
+    if (typeof now !== 'number') return `昨年 ${last.toLocaleString()}`;
+    const diff = now - last;
+    return `昨年 ${last.toLocaleString()}・${diff > 0 ? '+' : diff < 0 ? '' : '±'}${diff.toLocaleString()}`;
 };
 
 /**
@@ -67,7 +71,7 @@ export const lastYearRate = (now: unknown, last: unknown): { text: string; dir:
 
 type Trend = { dir: 'up' | 'down' | null; title: string };
 
-/** 数の昨対の向き（v2.2.354。来場・次アポ）。多ければ up、少なければ down。⚠️ 前の年が 0 でも今年が多ければ up */
+/** 数の昨対の向き（v2.2.354。v2.2.355 から総反響〜契約の4列）。実数の差で、多ければ up、少なければ down。⚠️ 前の年が 0 でも今年が多ければ up */
 export const lastYearCount = (now: unknown, last: unknown): Trend | null => {
     if (typeof now !== 'number' || typeof last !== 'number') return null;
     const diff = now - last;
@@ -77,9 +81,16 @@ export const lastYearCount = (now: unknown, last: unknown): Trend | null => {
     };
 };
 
-/** 昨対の矢印（v2.2.354 から ⇧ ⇩ の文字。良い＝緑・悪い＝赤） */
+/**
+ * 昨対の矢印（良い＝緑・悪い＝赤）。⚠️ v2.2.355 塗りつぶしの矢印（軸のある形の SVG。2026-12-07 の指示）。
+ *   ⚠️ 並べ替えの ▲▼ と見分けられるよう三角だけにしない。⚠️ 色は塗りの面が大きいので文字の色より一段淡く（teamSummaryStyle.ts）。
+ */
 const TrendArrow: React.FC<{ dir: 'up' | 'down' | null | undefined }> = ({ dir }) => (dir ? (
-    <span className={`ts_trend is_${dir}`} role="img" aria-label={dir === 'up' ? '昨年より良い' : '昨年より悪い'}>{dir === 'up' ? '⇧' : '⇩'}</span>
+    <span className={`ts_trend is_${dir}`} role="img" aria-label={dir === 'up' ? '昨年より良い' : '昨年より悪い'}>
+        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
+            <path d={dir === 'up' ? 'M6 0.5 11.5 6.5H8V11.5H4V6.5H0.5Z' : 'M6 11.5 11.5 5.5H8V0.5H4V5.5H0.5Z'} />
+        </svg>
+    </span>
 ) : null);
 
 /** 0件は薄く（数字があるところに目が行くように） */
diff --git a/frontend/src/components/teamSummary/TeamSummary.tsx b/frontend/src/components/teamSummary/TeamSummary.tsx
index 2af9b5336..241af4e11 100644
--- a/frontend/src/components/teamSummary/TeamSummary.tsx
+++ b/frontend/src/components/teamSummary/TeamSummary.tsx
@@ -23,6 +23,9 @@ import MapPhaseToggle from '../../shared/map/MapPhaseToggle';
 import { PHASES, useLeadMapPoints } from '../../shared/map/leadMapApi';
 import type { MapPhase } from '../../shared/map/leadMapApi';
 import { useInView } from '../../shared/hooks/useInView';
+import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
+import MetaAdsTable from '../../shared/meta/MetaAdsTable';
+import type { MetaAdRow, MetaStatus } from '../../shared/meta/MetaAdsTable';
 
 /**
  * チームサマリー（v2.2.332。注文・建売。メニュー「チームサマリー」・/teamSummary）。
@@ -40,12 +43,16 @@ import { useInView } from '../../shared/hooks/useInView';
  * ⚠️ v2.2.348 販促媒体ごとに昨対（前の年の同じ月の数と増減）。URL の division（order・spec）で事業を決められる（マーケティング用の表の店舗名から開くとき。無ければログインの事業）。
  * ⚠️ v2.2.352 ⑤ の下に反響MAP（shared/map/LeadMap.tsx。反響MAP の画面と同じ部品）。課・店舗・期間・事業は上の条件のまま、数え方は実績日起算（上の表と同じ件数）。
  *   ⚠️ 見えるまで読まない（useInView）。総反響・来場・契約のボタン（MapPhaseToggle）を押すと GET を送り直す。フェーズは URL の mapPhase（既定の来場は出さない）。
+ * ⚠️ v2.2.355 反響MAP の下に Meta 広告（shared/meta/MetaAdsTable.tsx。アクセス解析の詳細と同じ表）。② の team_summary_meta を useGatewayGet で読む。
+ *   課・店舗・期間は上の条件のまま（期間の初期値も上と同じ）。見えるまで読まない（useInView）。
  * ─────────────────────────────────────────────
  */
 
 type Options = { sections: string[]; shops: { shop: string; section: string }[]; term: { from: string; to: string } };
 type MediumRow = KpiRow & { medium: string; last?: Record<string, number>; adSpend: number; leadUnit: number | null; interviewUnit: number | null; appointmentUnit: number | null; contractUnit: number | null };
 type CampaignRow = KpiRow & { campaign: string };
+/** v2.2.355 Meta 広告（② team_summary_meta。features/teamSummary/meta.ts） */
+type MetaData = { ads: MetaAdRow[]; meta: MetaStatus; period: { start: string; end: string }; targets: { shop: string; words: string[] }[] };
 
 /** 部品へのリンク（v2.2.333）。⚠️ id は下の部品の枠の id と同じにする */
 const SECTIONS = [
@@ -54,6 +61,7 @@ const SECTIONS = [
     { id: 'ts_campaign', label: 'キャンペーンごと' },
     { id: 'ts_staff', label: '担当者ごと' },
     { id: 'ts_map', label: '反響MAP' },
+    { id: 'ts_meta', label: 'Meta 広告' },
     { id: 'ts_persona', label: '顧客ペルソナ' },
 ] as const;
 
@@ -136,6 +144,11 @@ const TeamSummary: React.FC = () => {
     const mapSeen = useInView(mapBoxRef, { root: scrollRef, active: aboveLoaded });
     const teamMap = useLeadMapPoints(useMemo(() => ({ ...base, phase: mapPhase, basis: 'actual' }), [base, mapPhase]), { enabled: mapSeen });
 
+    // ⚠️ v2.2.355 Meta 広告も見えるまで読まない（着地・CV の計算に数秒かかる）。期間・課・店舗は上の条件のまま
+    const metaBoxRef = useRef<HTMLDivElement>(null);
+    const metaSeen = useInView(metaBoxRef, { root: scrollRef, active: aboveLoaded });
+    const meta = useGatewayGet<MetaData>('team_summary_meta', base, { enabled: metaSeen });
+
     const [active, setActive] = useState<string>(SECTIONS[0].id);
     const onScroll = useCallback(() => {
         const box = scrollRef.current;
@@ -215,7 +228,7 @@ const TeamSummary: React.FC = () => {
                         <div className="ts_card" id="ts_medium">
                             <div className="ts_card_head">
                                 <span className="ts_card_title">販促媒体ごと</span>
-                                <span className="ts_note">件数と率は実績日起算（率の分母は総反響）。件数の下は前の年の同じ月の数と増減。来場・次アポ・率の右の矢印は前の年より良い（緑の⇧）・悪い（赤の⇩）。広告費と単価は反響日起算（「顧客分析」と同じ）{division === 'spec' ? '。建売の次アポ単価は「顧客分析」に次アポが無いため出しません' : ''}</span>
+                                <span className="ts_note">件数と率は実績日起算（率の分母は総反響）。件数の下は前の年の同じ月の数と、その差（件数）。件数と率の右の矢印は前の年より良い（緑の上向き）・悪い（赤の下向き）。件数は実数の差、率は率の差で比べます。広告費と単価は反響日起算（「顧客分析」と同じ）{division === 'spec' ? '。建売の次アポ単価は「顧客分析」に次アポが無いため出しません' : ''}</span>
                             </div>
                             <KpiTable nameKey="medium" nameLabel="販促媒体" columns={MEDIUM_COLUMNS} rows={medium.data?.rows ?? null} loading={medium.loading} error={medium.error} pinFirst lastKey="last" />
                         </div>
@@ -260,6 +273,21 @@ const TeamSummary: React.FC = () => {
                                 toolbar={<MapPhaseToggle value={mapPhase} onChange={setMapPhase} labels={MAP_LABELS} />} />
                         </div>
 
+                        <div className="ts_card" id="ts_meta" ref={metaBoxRef}>
+                            <div className="ts_card_head">
+                                <span className="ts_card_title">Meta 広告</span>
+                                {meta.data && <span className="ts_badge">{meta.data.period.start.replace(/-/g, '/')}〜{meta.data.period.end.replace(/-/g, '/')}</span>}
+                                <span className="ts_note">選んだ課・店舗の広告セット（広告セットの名前に店舗名{division === 'spec' ? '・係の市の名前' : ''}を含むもの）を集計します。全体はブランドの広告すべて。「アクセス解析」の詳細と同じ数え方です</span>
+                            </div>
+                            {meta.data && meta.data.targets.length > 0 && (
+                                <div className="ts_note ts_meta_targets">
+                                    突き合わせ：{meta.data.targets.map((t) => `${t.shop}（${t.words.length > 0 ? t.words.join('・') : '対象なし'}）`).join('、')}
+                                </div>
+                            )}
+                            <MetaAdsTable ads={meta.data?.ads ?? null} showMeta status={meta.data?.meta} loading={meta.loading || !metaSeen} error={meta.error}
+                                maxHeight={520} emptyText="この期間・この課や店舗に、費用・表示のある Meta 広告はありません。" />
+                        </div>
+
                         <div id="ts_persona">
                             <PersonaSection base={base} filters={persona} onChange={setPersona} division={division} />
                         </div>
diff --git a/frontend/src/components/teamSummary/teamSummaryStyle.ts b/frontend/src/components/teamSummary/teamSummaryStyle.ts
index d53d6af87..948f9f694 100644
--- a/frontend/src/components/teamSummary/teamSummaryStyle.ts
+++ b/frontend/src/components/teamSummary/teamSummaryStyle.ts
@@ -24,7 +24,9 @@ export const TS_CSS = `
 .ts_badge { font-size: 10px; color: #475569; background: #f1f5f9; border-radius: 999px; padding: 2px 8px; white-space: nowrap; }
 .ts_placeholder { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 18px; font-size: 12px; color: #6b7280;
                   background: #f8fafc; border: 1px dashed #e5e7eb; border-radius: 10px; }
-.ts_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 10px 12px; }
+/* v2.2.355 Meta 広告：店舗と広告セット名の突き合わせ */
+.ts_meta_targets { display: block; margin-bottom: 6px; line-height: 1.6; }
+.ts_error {font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 10px 12px; }
 
 /* 表。⚠️ 見出しを固定し、表だけがスクロールする */
 .ts_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; max-height: 520px; }
@@ -41,10 +43,12 @@ export const TS_CSS = `
 .ts_table td.ts_zero { color: #cbd5e1; }
 /* v2.2.348 昨対（販促媒体ごと）。数の下に小さく */
 .ts_table .ts_last { display: block; font-size: 10px; font-weight: 500; color: #9ca3af; line-height: 1.2; }
-/* v2.2.353 歩留まりの昨対の矢印（良い＝緑の上向き・悪い＝赤の下向き）。v2.2.354 来場・次アポにも。⇧ ⇩ の文字を太く大きめに */
-.ts_table .ts_trend { margin-left: 4px; font-size: 15px; font-weight: 700; line-height: 1; vertical-align: -1px; }
-.ts_table .ts_trend.is_up { color: #16a34a; }
-.ts_table .ts_trend.is_down { color: #dc2626; }
+/* v2.2.353 歩留まりの昨対の矢印（良い＝緑の上向き・悪い＝赤の下向き）。v2.2.354 来場・次アポにも。
+   v2.2.355 塗りつぶしの SVG。⚠️ 面が大きいので文字の緑・赤（#16a34a・#dc2626）より一段淡い 500 の色にする（トンマナ） */
+.ts_table .ts_trend { display: inline-flex; margin-left: 4px; line-height: 1; vertical-align: -1px; }
+.ts_table .ts_trend svg { fill: currentColor; }
+.ts_table .ts_trend.is_up { color: #22c55e; }
+.ts_table .ts_trend.is_down { color: #ef4444; }
 .ts_table tr.ts_best > td { background: #eff6ff; }
 /* 並べ替えの見出し（v2.2.333）。⇅ は薄く、並べ替えている列は ▲▼ を青で */
 .ts_sort { background: none; border: none; padding: 2px 4px; margin: -2px -4px; border-radius: 6px; font: inherit; color: inherit; cursor: pointer; white-space: nowrap; }
diff --git a/frontend/src/shared/README.md b/frontend/src/shared/README.md
index 7f982ab0f..cfd952ffe 100644
--- a/frontend/src/shared/README.md
+++ b/frontend/src/shared/README.md
@@ -11,10 +11,10 @@
 | ファイル | 何をするか | 使っている画面 |
 |---|---|---|
 | `hooks/useNearBottom.ts` | スクロールが下の端に近づいたら続きを読む（表の枠／画面全体） | 媒介獲得台帳・SatBaseサマリー・仕入案件一覧・業者マスタ・イベント広告費・ISカレンダー・売り反響・買い反響 |
-| `hooks/useGatewayGet.ts` | ② の GET を1本送って結果を持つ（条件が変わったら読み直す・古い応答で上書きしない）。`fallback` を渡すと、② に届かないときに今までの POST などで読む（`via` でどちらか分かる）（v2.2.336〜） | ISカレンダー・4半期サマリー・マーケティング用・反響MAP・チームサマリーの反響MAP |
+| `hooks/useGatewayGet.ts` | ② の GET を1本送って結果を持つ（条件が変わったら読み直す・古い応答で上書きしない）。`fallback` を渡すと、② に届かないときに今までの POST などで読む（`via` でどちらか分かる）（v2.2.336〜） | ISカレンダー・4半期サマリー・マーケティング用・反響MAP・チームサマリーの反響MAP・チームサマリーの Meta 広告 |
 | `hooks/useDebounce.ts` | 入力欄の値を、打ち終わって少し待ってから確定させる（`inputValue` は欄に、`debouncedValue` は絞り込み・通信に使う）。1文字ごとに読みに行かない。v2.2.346 で database/useDebounce.ts から移した（あちらは渡し直しているだけ） | 顧客DB（注文・建売・中古・仲介業者・物件）・SatBaseデータベース・仕入案件一覧・業者マスタ |
-| `hooks/useInView.ts` | 要素が画面に見えたら true（一度見えたら true のまま）。スクロールの枠の中なら `root` にその枠を渡す。`active` が false のあいだは見張らない（上の部品の読み込み中など）。見えるまで読み込まないときに使う（v2.2.352〜） | チームサマリーの反響MAP |
-| `hooks/useSortable.ts` | 見出しを押して表を並べ替える（同じ列でもう一度押すと逆・空は最後・先頭の合計の行を固定できる）。v2.2.344 で teamSummary/teamSummaryRules.ts から移した（あちらは渡し直しているだけ） | チームサマリー・マーケティング用 |
+| `hooks/useInView.ts` | 要素が画面に見えたら true（一度見えたら true のまま）。スクロールの枠の中なら `root` にその枠を渡す。`active` が false のあいだは見張らない（上の部品の読み込み中など）。見えるまで読み込まないときに使う（v2.2.352〜） | チームサマリーの反響MAP・Meta 広告 |
+| `hooks/useSortable.ts` | 見出しを押して表を並べ替える（同じ列でもう一度押すと逆・空は最後・先頭の合計の行を固定できる）。v2.2.344 で teamSummary/teamSummaryRules.ts から移した（あちらは渡し直しているだけ） | チームサマリー・マーケティング用・Meta 広告の表（meta/MetaAdsTable.tsx）・アクセス記録（画面ごと・担当者ごと） |
 
 ## chart
 
@@ -43,6 +43,14 @@
 | `map/leadMapApi.ts` | `useLeadMapPoints`（map_points を読む。`basis=actual` で実績日起算）・型・フェーズの色とアイコン・予備（POST map を1回読んで ② と同じ判定をする `filterMapRows`） | 反響MAP・チームサマリー |
 | `map/leadMapStyle.ts` | 上の部品の CSS（接頭辞 `lm_`。`useOnceStyle` で1回だけ入れる） | ― |
 
+## meta
+
+Meta 広告（自社）の成果（v2.2.355〜）。
+
+| ファイル | 何をするか | 使っている画面 |
+|---|---|---|
+| `meta/MetaAdsTable.tsx` | 合計（費用・表示・クリック・CTR・CV・CPA）と広告ごとの表（見出しで並べ替え。useSortable・SortableTh）。行の形（`MetaAdRow`）は ② の `tracking_detail`・`team_summary_meta` の `ads`。`loading` のあいだは表の中に DataLoading。v2.2.355 でアクセス解析の詳細から切り出した | アクセス解析の詳細・チームサマリー |
+
 ## period
 
 月と期（Y年5月期 ＝ 前年6月〜その年の5月）の計算（v2.2.343〜）。月は 'YYYY-MM'。
@@ -72,7 +80,8 @@
 
 | ファイル | 何をするか | 使っている画面 |
 |---|---|---|
-| `ui/DataLoading.tsx` | 「データ取得中」の表示（文字・表の行・枠） | 全社報告用フォーマット・ISカレンダー・4半期サマリー・マーケティング用 |
+| `ui/DataLoading.tsx` | 「データ取得中」の表示（文字・表の行・枠） | 全社報告用フォーマット・ISカレンダー・4半期サマリー・マーケティング用・Meta 広告の表・アクセス記録 |
+| `ui/SortableTh.tsx` | 押すと並べ替える表の見出し（th）。並べ替えていない列は薄い ⇅、並べ替えている列は青の ▲▼。Enter・スペースでも押せる。見た目は呼ぶ側の th のクラスのまま（v2.2.355〜） | Meta 広告の表・アクセス記録 |
 | `ui/ControlCard.tsx` | 画面の上のタイトルと操作カード（顧客DB と同じ見た目。中は `<div className="m-1"><select className="target">`・`rk_btn`）。⚠️ 右端は Active users の小窓に隠れるので、件数などはタイトルの右（`extra`）に出す（v2.2.336〜）。v2.2.342〜 `title` は省略できる（メニューにある画面は共通のラベルが名前を出すので付けない） | ISカレンダー・4半期サマリー・インサイドセールス・マーケティング用・反響MAP |
 | `ui/PageLabel.tsx` | 画面の上の「見出し　メニュー名」と★（v2.2.342〜）。中身は menu/MenuPageLabel.tsx が menu_item から決める | 全画面（App.tsx） |
 | `ui/BookmarkStar.tsx` | ブックマークの★ボタン（登録済みは塗り・未登録は線。`tone` は light／dark） | 画面のラベル・左のメニュー |
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index d330c2070..4bc113ea6 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.354';
+export const newVersion = '2.2.355';
```
