# デプロイ手順 v2.2.378 エリア別LP（kh-house.jp）の直し：契約数を会社実績と同じ数え方に・写真の切り替え・アンカー・ラインナップの詳細・ギフトカード・特典進呈条件・店舗とモデルハウスの地図

| 対象 | 変わるもの |
|---|---|
| ① SQL | update_log 1行・業務ガイドの記事「エリア別LP（kh-house.jp）」・定義書 contract_customer の説明 |
| ② VPS | `features/areaLp/stats.ts`（area_lp_stats の数え方） |
| ① PHP | なし |
| ① 画面 | `version.ts` だけ（2.2.378） |
| kh-house.jp | LP（`/area/`）を作り直して上げる |

## 順序
```
1. GitHub で v2.2.378 を production へマージ（PR）
2. ① SQL：2026-12-11_update_log_2.2.378.sql   ← 1回だけ
3. ② VPS：コードを取る → express-api を作り直す
4. ① 画面：ビルドして上げる
5. Google Cloud：Dashboard の地図のキーに https://kh-house.jp/* を足す
6. kh-house.jp：LP をキー付きでビルドして /area/ に上げる
```

### 手順2　【① SQL】
```bash
mysql < 2026-12-11_update_log_2.2.378.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SELECT LENGTH(body) FROM guide_article WHERE title = 'エリア別LP（kh-house.jp）';   -- 1行
```
- 表の変更は無い。

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
dcp build express-api
dcp up -d express-api
```
- 新しい環境変数は無い。
- 確かめる：
```bash
curl -s -X POST https://api.khg-marketing.info/api/gateway -H "Content-Type: application/json" -d '{"request":"area_lp_stats","area":"kagoshima"}'
```
  `count` が会社実績（/company）の鹿児島営業1〜3課の注文の契約（同じ月の範囲の合計）と同じになる。
- ⚠️ ② は1時間同じ結果を返す（キャッシュ）。作り直した直後は新しい数え方になる。

### 手順4　【① 画面】
```bash
cd frontend
npm run build
```
build の中身を ① の `/dashboard/` に上げる。

### 手順5　【Google Cloud】地図のキー
- 店舗・モデルハウスの地図は、利用者の指示で **Dashboard と同じ Google マップのキー** を使う（`frontend/.env` の `REACT_APP_API_KEY` と同じもの）。
- Google Cloud コンソール → 認証情報 → そのキー → 「ウェブサイトの制限」に `https://kh-house.jp/*` を足す。足さないと地図が「正しく読み込まれませんでした」になる。
- 使う API は Maps JavaScript API（Dashboard と同じ）。

### 手順6　【kh-house.jp】LP のアップロード
```bash
LP_GOOGLE_MAPS_KEY=<Dashboardの地図のキー> node lp/area/build.mjs
```
- 最後の行が「地図 Google マップ」になっていることを確かめる（キーを付けないと「Leaflet＋地理院タイル」の地図になる。それでも動く）。
- ⚠️ キーはリポジトリ・手順書に書かない。`dist/` はコミットしない。
- `lp/area/dist/area/` の中身を kh-house.jp の `/area/` に置く（v2.2.377 と同じ。assets と4つの index.html を上書き）。

## 終わったら（動作確認）
- https://kh-house.jp/area/kagoshima/ を開く
  - いちばん上の写真が数秒ごとに切り替わる（右下の点で選べる）
  - 「鹿児島県内契約数 ●●棟」の下に「※YYYY年MM月～YYYY年MM月 国分ハウジンググループ注文住宅契約実績」。No.1 の下は「※2025年度(株)住宅産業研究所調べ」
  - 写真の下に、写真付きのリンク4つ（豊富なラインナップ・国分ハウジングの性能・資料請求・来場予約する）
  - ボタンは「お近くの店舗へ来場予約」
  - ラインナップの「詳しく見る」で、ページを移らずに説明が開く・もう一度押すと閉じる
  - ギフトカードの案内が途中に2か所。スクロールすると右下に追従の案内（×で閉じる）
  - 店舗・モデルハウス：鹿児島エリアの地図と一覧（はじめ6件）。エリアのボタンで切り替わる。店舗の「来場予約する」でフォームにその店舗が選ばれる
  - 来場予約の上に特典の案内と注意書き、下に個人情報の文。「特典進呈条件を見る」で条件の窓が開く
- 数字：会社実績（/company）の課の行（鹿児島営業1〜3課・宮崎営業課・熊本営業課・大分営業課）の注文の契約を、同じ月の範囲で足した数と同じ。

## 確かめたこと（ローカル）
- ① を通して area_lp_stats（`localhost:8080/`）：鹿児島 307・宮崎 141・熊本 148・大分 49（v2.2.377 の数え方では 128・57・77・58）。
- 会社実績の画面の数え方（companyAggregate.ts：契約日があり、状況が契約済みか解約、契約日の月が範囲内、担当店舗がその課）を Node で再現して数え、4エリアとも一致。
- `bk/api378.cjs`：15項目 OK（期待値は会社実績と同じ数え方の SQL）。
- `bk/ui378.cjs`（Playwright）：66項目 OK。写真の切り替え・点・アンカー・アンカーで欄へ移る・ラインナップの開閉・特典の窓（上・下・バナーから）・Esc で閉じる・ギフトバナー2つ・追従バナーを×で閉じる・店舗の一覧6件と「すべて表示する」・エリアの切り替え・店舗の来場予約でフォームに店舗・注記の文・フォームの送信の中身（特典の設定の読み込み POST は送信に数えない）。
- `bk/gmap378.cjs`：キー付きでビルドすると Google マップの script を読み、地図と一覧が出る（ダミーのキーで確認。本物のキーでの表示は未確認）。
- 型チェック（②）OK・`node --check area.js` OK。

## 決めたこと
- **契約数**：会社実績（全社報告用フォーマット）・歩留まりと同じ数え方にした。注文の顧客（master_data）・Dashboard に出す（show_dashboard = 1）・状況が「契約済み」か「解約」・契約日の月。
- **エリア**：shop_list の section で決める（利用者の指示）。鹿児島＝鹿児島営業1〜3課、宮崎＝宮崎営業課、熊本＝熊本営業課、大分＝大分営業課（大分は同じ形に合わせた）。ブランドは問わない（課の行は全ブランド。注記も「国分ハウジンググループ」）。
- ⚠️ 会社実績に合わせて「解約」も数える。
- 大分の起点（出店の月）は v2.2.377 のまま（マーケット情報の大分県のいちばん古い着工月）。
- ギフトカードは「最大20,000円分」（初回来場1万円分＋事前審査申込1万円分。八代店・佐賀店は額が違うと条件に書かれているため「最大」）。Fit LP の「8年連続No.1」は、この LP の No.1 の表記と出典が違うので使わず「ご来場予約キャンペーン」にした。
- 色：kh-house.jp の紺（#0f3675）と黄（#f4d722）。ボタン・ギフト・追従バナー・特典の枠をこの2色にした（v2.2.377 の橙はやめた）。
- 注意書き・個人情報・特典の条件は、Dashboard のキャンペーン設定（form_table の notice・attention）を読んで出す。読めないときは HTML に入れた文（ビルドした日の写し）。⚠️ この読み込みは form_show（フォームの表示の記録）にも1行入る。
- 店舗・モデルハウスは kh-house.jp の /modelhouse/?area=m_県 を読む（地図の印は同じページの model_list）。ホームページに足すと自動で出る。

## 次の版でやること
- 本物のキーでの Google マップの表示を本番で確かめる。
- 土地の巡回：デプロイ前の物件（last_list_key が空）の扱い（未回答）。

## 学ぶべき知識（この版の作業から）
### Docker
1. `docker restart` は作り直さない。② の TypeScript は起動のときに tsx が読むので、ローカルでは restart で新しい stats.ts が効く（本番は build し直す）。
2. `docker exec ... sh -c 'mariadb ... < /tmp/x.sql'` の `<` はコンテナの中のシェルが解く。外のシェルで解くとホストのファイルを探す。
3. 再起動の直後は ② がまだ待ち受けておらず、① が 502 を返すことがある。10秒ほど待ってから確かめる。
### Linux
1. `LP_GOOGLE_MAPS_KEY=... node build.mjs` のように、コマンドの前に書いた環境変数はそのコマンドだけに渡る（シェルに残らない）。
2. `curl -I` は HEAD で、画像の有無（200・404）を中身を落とさずに確かめられる（LP の画像49個を確認）。
3. `grep` より `rg` は .gitignore を見て速い。`rg -l` でファイル名だけ。
### Express
1. 認証なしの口（auth: 'none'）は1時間のキャッシュで DB を守る。数え方を変えたら、作り直すまで古い数が出る。
2. SQL の IN に配列を渡すときは `?` を配列の数だけ並べ、値を広げて渡す（プリペアドステートメントでは1つの ? に配列は入らない）。
3. 同じ request（campaign_form）でも roll で処理が分かれる。LP の「設定を読む」（public）と「送信」（entry）は別物。
### SQL
1. 日付が文字の列は `LEFT(REPLACE(列, '-', '/'), 7)` で月をそろえて比べる（'2026-1-5' のような1桁の月は外れるので、テストは STR_TO_DATE の '%c' で別に数えて照らした）。
2. `IN (SELECT shop FROM shop_list WHERE section IN (...))` で、課から店舗を引いて数える。会社実績の課の行と同じ考え方。
3. 同じ数を別の画面と合わせるときは、条件（状況・日付の列・店舗の範囲）を1つずつ並べて比べる。今回は「解約を数えるか」「建築地の県か店舗の課か」が違っていた。
### React
1. 会社実績の数え方は companyAggregate.ts の isContracted（契約済み・解約）にある。画面の外（LP）で同じ数を出すときは、画面の関数の条件をそのまま SQL に移す。
2. `process.env.REACT_APP_*` はビルドのときに JS に埋め込まれ、誰でも読める。地図のキーは「ウェブサイトの制限」で守る（隠すことはできない）。
3. 画面の外の LP は素の JS。DOMParser で読んだ HTML の script は動かないので、他のページの HTML を安全に読める（textContent だけを使う）。

## 変更したファイル
- backend-express/src/features/areaLp/stats.ts（数え方）
- lp/area/build.mjs（地図のキー・説明文）
- lp/area/src/index.html・assets/area.js・assets/area.css（写真の切り替え・アンカー・ラインナップの詳細・ギフト・特典・店舗とモデルハウス・色）
- backend/scripts/guide/articles/order/screen-185.md（記事）
- backend/scripts/tabledef/tables/contract_customer.md（読み手の説明）
- backend/scripts/sql/2026-12-11_update_log_2.2.378.sql
- frontend/src/utils/version.ts

## 業務ガイド・定義書
- 記事「エリア別LP（kh-house.jp）」：実績の数の出どころ（会社実績と同じ・課で決める・グループ全体・解約も数える）、注記の文、写真の切り替え・リンク・詳しく見る・ギフトの案内・店舗とモデルハウス・注意書きと特典の窓を足した。
- 定義書 contract_customer：LP の契約数はこの表を使わなくなった（大分の起点だけ）。

## 変更したコード（レビュー用）
### backend-express/src/features/areaLp/stats.ts（全文）
```ts
import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';

/**
 * v2.2.377 kh-house.jp のエリア別LP（lp/area/）に出す契約数。⚠️ 認証なし（社外の誰でも読める）。
 *
 * ─────────────────────────────────────────────
 * 出すもの（エリアごと）
 *   kagoshima・miyazaki … 県内の契約数（1年前の月〜当月）
 *   kumamoto            … 出店（2025年1月）から当月までの契約数と、その長さ（Y年Mヶ月）
 *   oita                … 同上。起点は市況分析（マーケット情報）の自社の着工（注文）で、大分県のいちばん古い着工月
 *
 * 数え方（v2.2.378〜）：会社実績（/company 全社報告用フォーマット）・歩留まりと同じ数え方にする。
 *   注文の顧客（master_data）で、Dashboard に出す（show_dashboard = 1）・状況が「契約済み」か「解約」・契約日の月がその期間・
 *   担当店舗がそのエリアの課の店舗（店舗の一覧 shop_list の section。注文事業）。
 *   ⚠️ エリアは shop_list.area ではなく section で決める（利用者の指示。area は DJH延岡店が鹿児島県のように課と合わない行がある）。
 *   ⚠️ 課の行の数字（会社実績）と合わせるため、ブランド（KH・DJH・なごみ など）は問わない。
 *   ⚠️ 会社実績は「解約」も契約に数える（companyAggregate.ts の isContracted・teamSummary/kpi.ts も同じ）。それに合わせる。
 *   ⚠️ v2.2.377 は契約者一覧（contract_customer）の建築地の県で数えていたが、会社実績と合わないので v2.2.378 で変えた。
 *   ⚠️ 起点の着工月（大分）だけは今までどおりマーケット情報（contract_customer）のグループ全体のいちばん古い着工月。
 * ⚠️ 返すのは件数と期間だけ（お客様の情報は返さない）。
 * ⚠️ 1時間は同じ結果を返す（LP は誰でも何度でも開くため、毎回数えない）。
 * ⚠️ 契約者一覧はスプレッドシートからの取り込みなので、取り込みが止まると数字も止まる。
 * ─────────────────────────────────────────────
 */

interface AreaDef {
  pref: string;
  /** 数える課（shop_list.section）。⚠️ 会社実績の課の行と同じ。ブランドは問わない（課の行に全ブランドの店舗が入る） */
  sections: string[];
  /** year：1年前の月〜当月／since：起点の月〜当月 */
  mode: 'year' | 'since';
  /** since のときの起点（'YYYY-MM'）。null は着工のいちばん古い月 */
  since?: string | null;
}

const LP_AREAS: Record<string, AreaDef> = {
  kagoshima: { pref: '鹿児島県', sections: ['鹿児島営業1課', '鹿児島営業2課', '鹿児島営業3課'], mode: 'year' },
  miyazaki: { pref: '宮崎県', sections: ['宮崎営業課'], mode: 'year' },
  kumamoto: { pref: '熊本県', sections: ['熊本営業課'], mode: 'since', since: '2025-01' },
  oita: { pref: '大分県', sections: ['大分営業課'], mode: 'since', since: null },
};

/** 契約に数える状況（⚠️ 会社実績の isContracted と同じ） */
const CONTRACTED = ['契約済み', '解約'];
const CACHE_MS = 60 * 60 * 1000;

interface CountRow extends RowDataPacket { n: number }
interface MonthRow extends RowDataPacket { m: string | null }

export interface AreaLpStats {
  status: 'ok';
  area: string;
  pref: string;
  mode: 'year' | 'since';
  /** 契約数 */
  count: number;
  /** 数えた期間（'YYYY-MM'） */
  from: string;
  to: string;
  /** since のときの長さ（起点の月から当月まで） */
  elapsed: { years: number; months: number } | null;
  /** 数えた日時（日本時間） */
  countedAt: string;
}

export interface AreaLpResult {
  httpStatus: number;
  body: AreaLpStats | { status: 'error'; message: string };
}

const cache = new Map<string, { at: number; body: AreaLpStats }>();

/** 日本時間の今（'YYYY-MM-DD HH:MM:SS'） */
const nowJst = (): string => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');

/** 'YYYY-MM' に月を足す */
const addMonths = (ym: string, n: number): string => {
  const [y, m] = ym.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
};

/** 起点の月から当月までの長さ（2025-01 → 2026-12 は 1年11ヶ月） */
const elapsedOf = (from: string, to: string): { years: number; months: number } => {
  const [fy, fm] = from.split('-').map(Number);
  const [ty, tm] = to.split('-').map(Number);
  const total = Math.max(0, ty * 12 + tm - (fy * 12 + fm));
  return { years: Math.floor(total / 12), months: total % 12 };
};

/** マーケット情報の自社の着工（注文・解約でない）で、その県のいちばん古い着工月 */
const firstConstructionMonth = async (pref: string): Promise<string | null> => {
  const [row] = await query<MonthRow>(
    `SELECT DATE_FORMAT(MIN(constructionDate), '%Y-%m') AS m FROM contract_customer
      WHERE category = '注文' AND status <> '解約' AND constructionDate IS NOT NULL AND pref = ?`,
    [pref],
  );
  return row?.m ?? null;
};

/** from〜to の月（'YYYY/MM'。両端を含む） */
const monthsOf = (from: string, to: string): string[] => {
  const out: string[] = [];
  for (let ym = from; ym <= to; ym = addMonths(ym, 1)) out.push(ym.replace('-', '/'));
  return out;
};

/**
 * 契約数（会社実績の注文の契約と同じ数え方）。
 * ⚠️ 契約日は文字（'YYYY/MM/DD' と 'YYYY-MM-DD' が混在）。'-' を '/' にした先頭7文字で月を比べる。
 */
const countContracts = async (sections: string[], from: string, to: string): Promise<number> => {
  const months = monthsOf(from, to);
  const [row] = await query<CountRow>(
    `SELECT COUNT(*) AS n FROM master_data
      WHERE show_dashboard = 1
        AND status IN (?, ?)
        AND LEFT(REPLACE(step_migration_item_01J82Z5F1RR18Z792C7KZS88QG, '-', '/'), 7) IN (${months.map(() => '?').join(',')})
        AND in_charge_store IN (SELECT shop FROM shop_list WHERE division = '注文事業' AND section IN (${sections.map(() => '?').join(',')}))`,
    [...CONTRACTED, ...months, ...sections],
  );
  return Number(row?.n ?? 0);
};

export const runAreaLpStats = async (body: Record<string, unknown>): Promise<AreaLpResult> => {
  const area = typeof body.area === 'string' ? body.area.trim().toLowerCase() : '';
  const def = LP_AREAS[area];
  if (def === undefined) return { httpStatus: 400, body: { status: 'error', message: 'エリアが正しくありません。' } };

  const hit = cache.get(area);
  if (hit !== undefined && Date.now() - hit.at < CACHE_MS) return { httpStatus: 200, body: hit.body };

  const countedAt = nowJst();
  const to = countedAt.slice(0, 7);
  let from: string;
  if (def.mode === 'year') {
    from = addMonths(to, -12);
  } else {
    const since = def.since ?? (await firstConstructionMonth(def.pref));
    if (since === null) return { httpStatus: 404, body: { status: 'error', message: 'このエリアの実績はまだありません。' } };
    from = since;
  }
  const count = await countContracts(def.sections, from, to);
  const stats: AreaLpStats = {
    status: 'ok',
    area,
    pref: def.pref,
    mode: def.mode,
    count,
    from,
    to,
    elapsed: def.mode === 'since' ? elapsedOf(from, to) : null,
    countedAt,
  };
  cache.set(area, { at: Date.now(), body: stats });
  return { httpStatus: 200, body: stats };
};

```

### backend/scripts/guide/articles/order/screen-185.md（全文）
```markdown
---
title: エリア別LP（kh-house.jp）
section: 画面の使い方
sort: 185
summary: kh-house.jp の県ごとのページ（鹿児島・宮崎・熊本・大分）。会社実績と同じ数え方の契約数を出し、来場予約はその県の店舗だけを選べる。
---
国分ハウジングのホームページ（kh-house.jp）に、県ごとの広告用のページ（LP）があります（2026年12月から）。広告の飛び先に使います。

- 鹿児島県：https://kh-house.jp/area/kagoshima/
- 宮崎県：https://kh-house.jp/area/miyazaki/
- 熊本県：https://kh-house.jp/area/kumamoto/
- 大分県：https://kh-house.jp/area/oita/

## 県で変わるところ
県で変わるのは、いちばん上の「実績の数」と、来場予約で選べる店舗の2つだけです。ほかの内容は4つのページで同じです。

- **鹿児島県・宮崎県**：「鹿児島県内契約数 ●●棟」。1年前の月から今月までの契約の数です（例 2025年12月〜2026年12月）。下に「※2025年12月～2026年12月 国分ハウジンググループ注文住宅契約実績」と出ます
- **熊本県**：「熊本県に出店して1年11ヶ月で ●●棟契約」。2025年1月から今月までの契約の数です
- **大分県**：「大分県に出店して2年11ヶ月で ●●棟契約」。起点は「マーケット情報」で見られる、大分県で自社がいちばん初めに着工した月です
- 来場予約で選べる店舗
  - 鹿児島県：鹿児島店・姶良店・霧島店・薩摩川内店・鹿屋店・出水阿久根店・加世田店
  - 宮崎県：都城店・宮崎店・延岡店
  - 熊本県：八代店・熊本店
  - 大分県：大分店（はじめから選ばれています）

## 実績の数の出どころ（2026年12月11日から）
- 「会社実績」（全社報告用フォーマット）と同じ数え方です。注文住宅の顧客で、状況が「契約済み」か「解約」の人を、契約日の月で数えます
- 県は担当の店舗の課で決めます
  - 鹿児島県：鹿児島営業1課・2課・3課の店舗
  - 宮崎県：宮崎営業課の店舗
  - 熊本県：熊本営業課の店舗
  - 大分県：大分営業課の店舗
- 課に入っている店舗は、国分ハウジング以外のブランドも含めたグループ全体です（会社実績の課の行と同じ数）
- 数は1時間ごとに数え直します
- 数が取れないときは、実績の行を出さずにページを表示します

> 注意：会社実績と同じく「解約」も契約に数えます。店舗の課を変えると、ページの数も変わります。

> 要確認：「着工棟数No.1」の表記（※2025年度(株)住宅産業研究所調べ）は、調査の年度が変わったら直してください。

## ページの中身（全エリア共通）
- いちばん上の写真：施工実例とモデルハウスの写真6枚が、数秒ごとに切り替わります
- 写真の下と、画面の上のリンク：豊富なラインナップ・国分ハウジングの性能・資料請求・来場予約する
- 豊富なラインナップ：平屋・2階建て・Fit。「詳しく見る」を押すと、ページを移らずにその下に説明（コンセプト・メリット・プランの例など）が開きます。もう一度押すと閉じます
- ギフトカードの案内：ページの途中に2か所と、スクロールすると右下に出る小さな案内（×で閉じられます）。押すと来場予約へ移ります
- 国分ハウジングの性能：基礎・構造、断熱・遮熱、換気、設備、Kダンパー、保証
- オーナー様の声：ホームページの「施工実例・お客様インタビュー」の記事をすべて読み込みます。はじめは4件、「もっと見る」で枠の中をスクロールして続きが出ます。写真を押すと記事が開き、「お近くの店舗に相談する」で来場予約へ移ります
  - ホームページに記事を足すと、このページにも自動で出ます
- 資料請求：ホームページの資料請求のページへ移ります
- 店舗・モデルハウス：地図と店舗・モデルハウスの一覧です。ホームページの「店舗・モデルハウス」のページを読み込むので、ホームページで店舗・モデルハウスを足すと、ここにも自動で出ます
  - はじめはそのページの県のエリアが開きます。エリアのボタンで切り替えられます
  - 一覧ははじめ6件で、「すべて表示する」で全部出ます
  - 店舗の「来場予約する」を押すと、来場予約のフォームでその店舗が選ばれた状態になります（そのページで選べる店舗のときだけ）

## 来場予約の注意書きと特典
- 来場予約の欄の上に、特典の案内と予約の注意書きが出ます。下には個人情報の取り扱いが出ます
- 「特典進呈条件を見る」を押すと、特典の条件が小さな窓で開きます
- 注意書き・個人情報の文・特典の条件は、キャンペーン「20260000【KH共通】エリアターゲティングLP」の設定の文がそのまま出ます。キャンペーンの設定で文を直すと、ページにも出ます

> 注意：ギフトカードの金額（最大20,000円分）はページに書いてある文です。特典の内容が変わったら、ページの直しを頼んでください。

## 来場予約が届いたら
- キャンペーン「20260000【KH共通】エリアターゲティングLP」の反響として届きます
- どの県のページから来たかは、反響の URL（/area/kagoshima/ など）で分かります

> 注意：通知先とお客様へのサンクスメールは、ダッシュボードのキャンペーン設定で決めます。キャンペーンを登録していないと通知が届きません。

```

### 差分（LP・build.mjs・contract_customer.md・version.ts）
```diff
warning: in the working copy of 'backend/scripts/tabledef/tables/contract_customer.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'frontend/src/utils/version.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'lp/area/build.mjs', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'lp/area/src/assets/area.css', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'lp/area/src/assets/area.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'lp/area/src/index.html', LF will be replaced by CRLF the next time Git touches it
diff --git a/backend/scripts/tabledef/tables/contract_customer.md b/backend/scripts/tabledef/tables/contract_customer.md
index c94ed668c..4c218dac9 100644
--- a/backend/scripts/tabledef/tables/contract_customer.md
+++ b/backend/scripts/tabledef/tables/contract_customer.md
@@ -5,7 +5,7 @@ business: common
 source: 改修
 ---
 注文住宅（と一部の建売）の契約者一覧。スプレッドシート「受注完工【KHG】」の CSV から取り込む。1行＝1契約者（CSV の1行）。
-取り込みは backend-express/scripts/import-construction-csv.mjs。読むのは市況分析（Market）の「KHGの着工棟数」（① market_construction.php）と、kh-house.jp のエリア別LPの契約数（② areaLp/stats.ts の area_lp_stats。v2.2.377。注文・解約でない・事業所が KH〜・建築地の県 pref・契約計上年月日 contractDate で数え、大分の起点は pref の最初の着工月）。
+取り込みは backend-express/scripts/import-construction-csv.mjs。読むのは市況分析（Market）の「KHGの着工棟数」（① market_construction.php）と、kh-house.jp のエリア別LP（② areaLp/stats.ts の area_lp_stats）の大分の起点（pref が大分県のいちばん古い着工月）。⚠️ LP の契約数は v2.2.378 から会社実績と同じ master_data で数える（この表は使わない）。
 2026-08-26 に作り直した（backend-express/scripts/sql/2026-08-26_market_construction.sql）。日付列は date 型にし、日付でない値（解約・未定・未入力・工程表無し）は status に逃がしている。
 ⚠️ 建売の着工は物件単位の kaeru_building で数える（契約者一覧には未販売の着工物件が載らないため）。⚠️ 氏名にサロゲートペアがあるので utf8mb4 のまま扱う。
 
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index 5c2c136bb..35f4b8b2d 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.377';
+export const newVersion = '2.2.378';
diff --git a/lp/area/build.mjs b/lp/area/build.mjs
index 09cdc04b3..d08b6ee7e 100644
--- a/lp/area/build.mjs
+++ b/lp/area/build.mjs
@@ -1,5 +1,8 @@
 // v2.2.377 エリア別LP のビルド。src/ の原稿から dist/area/<エリア>/index.html と dist/area/assets/ を作る。
 //   使い方：node lp/area/build.mjs  → lp/area/dist/area/ の中身を kh-house.jp/area/ にアップロードする。
+//   v2.2.378 店舗・モデルハウスの地図を Google マップにするときは、Dashboard と同じキーを環境変数 LP_GOOGLE_MAPS_KEY に入れてビルドする
+//     （例：LP_GOOGLE_MAPS_KEY=キー node lp/area/build.mjs）。⚠️ キーはリポジトリに書かない（dist はコミットしない）。
+//     ⚠️ Google Cloud のキーの「ウェブサイトの制限」に https://kh-house.jp/* を足すこと。キーが無いときの地図は Leaflet ＋ 地理院タイル。
 // ⚠️ エリアで変わるのは body の data-area とタイトル・説明文だけ（実績と店舗は assets/area.js がエリアから決める）。
 import { mkdirSync, readFileSync, writeFileSync, copyFileSync, readdirSync, rmSync } from 'node:fs';
 import { dirname, join } from 'node:path';
@@ -16,6 +19,8 @@ const AREAS = {
   oita: '大分県',
 };
 
+const gmapsKey = (process.env.LP_GOOGLE_MAPS_KEY || '').trim();
+if (gmapsKey !== '' && !/^[A-Za-z0-9_-]+$/.test(gmapsKey)) throw new Error('LP_GOOGLE_MAPS_KEY の形が正しくありません');
 const build = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
 rmSync(join(here, 'dist'), { recursive: true, force: true });
 const template = readFileSync(join(src, 'index.html'), 'utf8');
@@ -23,12 +28,13 @@ for (const [area, pref] of Object.entries(AREAS)) {
   const html = template
     .replaceAll('{{AREA}}', area)
     .replaceAll('{{TITLE}}', `${pref}で注文住宅を建てるなら｜鹿児島・宮崎 着工棟数No.1｜【公式】国分ハウジング`)
-    .replaceAll('{{DESCRIPTION}}', `${pref}で家づくりをお考えの方へ。鹿児島・宮崎 着工棟数No.1の国分ハウジング。平屋・2階建て・Fit のラインナップ、高性能な標準仕様、オーナー様の声、モデルハウスの来場予約。`)
-    .replaceAll('{{BUILD}}', build);
+    .replaceAll('{{DESCRIPTION}}', `${pref}で家づくりをお考えの方へ。鹿児島・宮崎 着工棟数No.1の国分ハウジング。平屋・2階建て・Fit のラインナップ、高性能な標準仕様、オーナー様の声、お近くの店舗への来場予約。`)
+    .replaceAll('{{BUILD}}', build)
+    .replaceAll('{{GMAPS_KEY}}', gmapsKey);
   if (/{{[A-Z]+}}/.test(html)) throw new Error('置き換え忘れ: ' + html.match(/{{[A-Z]+}}/)[0]);
   mkdirSync(join(out, area), { recursive: true });
   writeFileSync(join(out, area, 'index.html'), html);
 }
 mkdirSync(join(out, 'assets'), { recursive: true });
 for (const f of readdirSync(join(src, 'assets'))) copyFileSync(join(src, 'assets', f), join(out, 'assets', f));
-console.log(`built ${Object.keys(AREAS).length} areas → ${out}（版 ${build}）`);
+console.log(`built ${Object.keys(AREAS).length} areas → ${out}（版 ${build}・地図 ${gmapsKey ? 'Google マップ' : 'Leaflet＋地理院タイル'}）`);
diff --git a/lp/area/src/assets/area.css b/lp/area/src/assets/area.css
index 3a0b26e93..2080149ad 100644
--- a/lp/area/src/assets/area.css
+++ b/lp/area/src/assets/area.css
@@ -5,8 +5,10 @@
   --al-line: #e6e1d8;
   --al-tint: #f7f4ee;
   --al-gold: #a8874f;
-  --al-cta: #d9652b;
-  --al-cta-hover: #c2561f;
+  --al-cta: #0f3675;        /* kh-house.jp の紺 */
+  --al-cta-hover: #0a2756;
+  --al-yellow: #f4d722;     /* kh-house.jp の黄 */
+  --al-cta-tint: #eef2f9;
   --al-dark: #2b2a28;
   --al-radius: 14px;
   --al-head: 64px;
@@ -26,15 +28,15 @@ p { margin: 0; }
 .al-header__logo img { width: 104px; display: block; }
 .al-nav { display: flex; gap: 4px; margin-left: auto; overflow-x: auto; scrollbar-width: none; white-space: nowrap; font-size: 12px; }
 .al-nav::-webkit-scrollbar { display: none; }
-.al-nav a { text-decoration: none; padding: 8px 10px; border-radius: 999px; color: var(--al-ink); }
-.al-nav a:hover { background: var(--al-tint); }
-.al-nav__cta { background: var(--al-cta); color: #fff !important; font-weight: 700; }
+.al-nav a { text-decoration: none; padding: 8px 14px; border-radius: 999px; color: var(--al-ink); background: var(--al-tint); border: 1px solid var(--al-line); transition: background .2s, border-color .2s; }
+.al-nav a:hover { background: #efe8da; border-color: var(--al-gold); }
+.al-nav__cta { background: var(--al-cta) !important; border-color: var(--al-cta) !important; color: #fff !important; font-weight: 700; }
 .al-nav__cta:hover { background: var(--al-cta-hover) !important; }
 @media (max-width: 767px) { .al-nav a:not(.al-nav__cta) { display: none; } }
 
 /* ボタン・リンク */
 .al-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 52px; padding: 0 28px; border-radius: 999px; border: 0; font: inherit; font-weight: 700; text-decoration: none; cursor: pointer; transition: background .2s, transform .2s, box-shadow .2s; }
-.al-btn--cta { background: var(--al-cta); color: #fff; box-shadow: 0 6px 18px rgba(217,101,43,.28); }
+.al-btn--cta { background: var(--al-cta); color: #fff; box-shadow: 0 6px 18px rgba(15,54,117,.28); }
 .al-btn--cta:hover { background: var(--al-cta-hover); transform: translateY(-1px); }
 .al-btn--dark { background: var(--al-dark); color: #fff; }
 .al-btn--dark:hover { background: #000; }
@@ -50,7 +52,17 @@ p { margin: 0; }
 
 /* ファーストビュー */
 .al-fv { position: relative; display: grid; background: var(--al-tint); overflow: hidden; }
-.al-fv__photo img { width: 100%; height: 56vw; max-height: 560px; object-fit: cover; object-position: 50% 40%; display: block; }
+.al-fv__photo { position: relative; height: 56vw; max-height: 560px; overflow: hidden; background: #d9d3c7; }
+.al-slide { position: absolute; inset: 0; margin: 0; opacity: 0; transition: opacity 1.6s ease; }
+.al-slide.is-active { opacity: 1; z-index: 1; }
+.al-slide img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 45%; display: block; transform: scale(1.06); }
+.al-slide.is-active img { animation: al-zoom 7s ease-out forwards; }
+@keyframes al-zoom { from { transform: scale(1.06); } to { transform: scale(1); } }
+.al-slide figcaption { position: absolute; left: 14px; bottom: 12px; font-size: 11px; letter-spacing: .08em; color: #fff; background: rgba(0,0,0,.38); padding: 3px 10px; border-radius: 999px; }
+.al-slide__dots { position: absolute; right: 14px; bottom: 14px; z-index: 3; display: flex; gap: 7px; }
+.al-slide__dots button { width: 8px; height: 8px; padding: 0; border: 0; border-radius: 999px; background: rgba(255,255,255,.55); cursor: pointer; transition: width .4s, background .4s; }
+.al-slide__dots button.is-active { width: 22px; background: #fff; }
+@media (prefers-reduced-motion: reduce) { .al-slide { transition: none; } .al-slide.is-active img { animation: none; transform: none; } }
 .al-fv__body { padding: 28px 22px 40px; }
 .al-fv__lead { font-size: 13px; color: var(--al-sub); letter-spacing: .12em; }
 .al-fv__title { margin-top: 8px; font-size: 30px; line-height: 1.35; letter-spacing: .06em; }
@@ -62,10 +74,10 @@ p { margin: 0; }
 .al-fv__statText b { font-size: 34px; color: var(--al-gold); margin: 0 .12em; letter-spacing: .02em; font-variant-numeric: tabular-nums; }
 .al-fv__statNote { font-size: 11px; color: var(--al-sub); }
 .al-fv__stat[hidden] + .al-btn { margin-top: 22px; }
-.al-fv__badge { position: absolute; right: 10px; top: calc(56vw - 120px); width: 92px; filter: drop-shadow(0 4px 10px rgba(0,0,0,.18)); background: rgba(255,255,255,.92); border-radius: 12px; padding: 6px; }
+.al-fv__badge { position: absolute; z-index: 4; right: 10px; top: calc(56vw - 120px); width: 92px; filter: drop-shadow(0 4px 10px rgba(0,0,0,.18)); background: rgba(255,255,255,.92); border-radius: 12px; padding: 6px; }
 @media (min-width: 900px) {
   .al-fv { grid-template-columns: 1.25fr 1fr; min-height: calc(100vh - var(--al-head)); max-height: 820px; }
-  .al-fv__photo img { height: 100%; max-height: none; }
+  .al-fv__photo { height: auto; max-height: none; }
   .al-fv__body { align-self: center; padding: 48px 56px; }
   .al-fv__title { font-size: 46px; }
   .al-fv__statText { font-size: 20px; }
@@ -73,6 +85,28 @@ p { margin: 0; }
   .al-fv__badge { top: auto; bottom: 28px; right: auto; left: calc(55.5% - 160px); width: 140px; padding: 10px; }
 }
 
+/* ファーストビューの下のアンカーリンク（写真の背景・暗いグラデーション・英字・番号・下向きの矢印） */
+.al-anchors { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1px; background: #fff; }
+@media (min-width: 900px) { .al-anchors { grid-template-columns: repeat(4, 1fr); } }
+.al-anchor { position: relative; display: flex; flex-direction: column; justify-content: flex-end; min-height: 132px; padding: 16px 16px 18px; color: #fff; text-decoration: none; overflow: hidden; isolation: isolate; }
+@media (min-width: 900px) { .al-anchor { min-height: 190px; padding: 22px 26px 26px; } }
+.al-anchor::before { content: ""; position: absolute; inset: 0; z-index: -2; background: var(--bg) center / cover no-repeat; transition: transform .6s ease; }
+.al-anchor::after { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, rgba(30,26,20,.15) 0%, rgba(30,26,20,.72) 100%); transition: background .4s; }
+.al-anchor:hover::before { transform: scale(1.07); }
+.al-anchor:hover::after { background: linear-gradient(180deg, rgba(168,135,79,.35) 0%, rgba(30,26,20,.8) 100%); }
+.al-anchor--cta::after { background: linear-gradient(180deg, rgba(15,54,117,.2) 0%, rgba(15,54,117,.88) 100%); }
+.al-anchor--cta:hover::after { background: linear-gradient(180deg, rgba(15,54,117,.35) 0%, rgba(10,39,86,.94) 100%); }
+.al-anchor__no { position: absolute; top: 12px; left: 16px; font-family: "Zen Kaku Gothic New", sans-serif; font-weight: 900; font-size: 13px; letter-spacing: .1em; opacity: .85; }
+.al-anchor__no::after { content: ""; display: inline-block; width: 22px; height: 1px; background: currentColor; vertical-align: middle; margin-left: 8px; }
+@media (min-width: 900px) { .al-anchor__no { top: 20px; left: 26px; } }
+.al-anchor__en { font-family: "Zen Kaku Gothic New", sans-serif; font-size: 10px; letter-spacing: .28em; opacity: .9; }
+.al-anchor__ja { font-family: "Zen Kaku Gothic New", sans-serif; font-weight: 700; font-size: 15px; letter-spacing: .06em; line-height: 1.45; margin-top: 2px; padding-right: 34px; }
+@media (min-width: 900px) { .al-anchor__en { font-size: 11px; } .al-anchor__ja { font-size: 19px; } }
+.al-anchor__arrow { position: absolute; right: 14px; bottom: 16px; width: 28px; height: 28px; border: 1px solid rgba(255,255,255,.8); border-radius: 50%; transition: background .3s, transform .3s; }
+.al-anchor__arrow::after { content: ""; position: absolute; left: 50%; top: 44%; width: 7px; height: 7px; border-right: 1.5px solid #fff; border-bottom: 1.5px solid #fff; transform: translate(-50%, -50%) rotate(45deg); }
+.al-anchor:hover .al-anchor__arrow { background: rgba(255,255,255,.2); transform: translateY(3px); }
+@media (min-width: 900px) { .al-anchor__arrow { right: 24px; bottom: 26px; width: 34px; height: 34px; } }
+
 /* セクション */
 .al-sec { padding: 72px 0; }
 .al-sec--tint { background: var(--al-tint); }
@@ -174,8 +208,40 @@ p { margin: 0; }
 .al-footer__copy { font-size: 11px; color: #999; margin-top: 8px; }
 
 /* 画面の下の来場予約 */
-.al-float { position: fixed; left: 50%; bottom: 14px; transform: translate(-50%, 140%); z-index: 40; background: var(--al-cta); color: #fff; text-decoration: none; font-weight: 700; padding: 14px 34px; border-radius: 999px; box-shadow: 0 8px 22px rgba(0,0,0,.22); transition: transform .3s; }
-.al-float.is-show { transform: translate(-50%, 0); }
+/* 追従バナー（ギフトカード）。右下。×で閉じる */
+.al-float { position: fixed; z-index: 40; right: 12px; bottom: 12px; width: 172px; opacity: 0; transform: translateY(20px); visibility: hidden; pointer-events: none; transition: opacity .3s, transform .3s, visibility .3s; }
+.al-float.is-show { opacity: 1; transform: none; visibility: visible; pointer-events: auto; }
+@media (min-width: 900px) { .al-float { right: 20px; bottom: 20px; width: 210px; } }
+.al-float__inner { position: relative; display: block; overflow: hidden; padding: 14px 10px 14px; border-radius: 14px; background: linear-gradient(160deg, #164a9a 0%, var(--al-cta) 60%, #0a2756 100%); border: 2px solid var(--al-yellow); box-shadow: 0 6px 18px rgba(0,0,0,.3); color: #fff; text-align: center; text-decoration: none; line-height: 1.25; font-weight: 900; }
+.al-float__lead { display: block; font-size: 11px; letter-spacing: .08em; color: var(--al-yellow); }
+.al-float__amount { display: block; font-size: 13px; }
+.al-float__amount b { font-size: 26px; color: var(--al-yellow); margin: 0 2px; }
+.al-float__name { display: block; margin: 2px 40px 0 0; font-size: 14px; }
+.al-float__btn { display: block; margin: 10px 30px 0 0; padding: 7px 0; border-radius: 999px; background: var(--al-yellow); color: var(--al-cta); font-size: 11.5px; box-shadow: 0 3px 0 #b89c0c; white-space: nowrap; }
+.al-float__person { position: absolute; right: 2px; bottom: -46px; width: 38px; height: auto; }
+@media (min-width: 900px) { .al-float__amount b { font-size: 30px; } .al-float__name { font-size: 16px; } .al-float__btn { font-size: 13px; } .al-float__person { width: 46px; bottom: -56px; } }
+.al-float__close { position: absolute; top: -10px; left: -10px; width: 28px; height: 28px; border: 0; border-radius: 50%; background: #333; color: #fff; font-size: 16px; line-height: 1; cursor: pointer; }
+
+/* 来場予約特典（ギフトカード）の中間バナー */
+.al-gift { padding: 40px 16px 8px; max-width: 760px; margin: 0 auto; }
+.al-gift__inner { position: relative; display: block; overflow: hidden; padding: 30px 16px 28px; border-radius: 18px; text-align: center; text-decoration: none; color: #fff;
+  background: linear-gradient(160deg, #164a9a 0%, var(--al-cta) 55%, #0a2756 100%);
+  box-shadow: 0 10px 24px rgba(15,54,117,.25); }
+.al-gift__inner::before { content: ""; position: absolute; inset: 8px; border: 1px solid rgba(244,215,34,.6); border-radius: 12px; pointer-events: none; }
+.al-gift__lead { margin: 0; font-size: 15px; font-weight: 700; letter-spacing: .12em; color: var(--al-yellow); }
+.al-gift__amount { margin: 4px 0 0; font-size: 20px; font-weight: 900; line-height: 1.2; }
+.al-gift__amount b { font-size: 2.4em; color: var(--al-yellow); margin: 0 4px; letter-spacing: .02em; }
+.al-gift__slash { font-weight: 400; margin: 0 8px; color: var(--al-yellow); }
+.al-gift__name { margin: 2px 0 0; font-size: 22px; font-weight: 900; letter-spacing: .04em; }
+.al-gift__btn { position: relative; display: inline-block; margin-top: 22px; padding: 14px 34px 14px 64px; border-radius: 999px; background: var(--al-yellow); color: var(--al-cta); font-weight: 900; font-size: 16px; box-shadow: 0 5px 0 #b89c0c; animation: al-pulse 2s infinite; }
+.al-gift__card { position: absolute; left: -6px; top: -22px; width: 64px; padding: 9px 0 7px; border-radius: 6px; background: #fff; color: var(--al-cta); font-size: 12px; line-height: 1; font-weight: 900; box-shadow: 3px 3px 0 #dfe6f2, 0 2px 6px rgba(0,0,0,.25); transform: rotate(-12deg); }
+.al-gift__card small { display: block; width: 70%; margin: 3px auto 0; padding: 1px 0; background: var(--al-cta); color: #fff; font-size: 7px; }
+.al-gift__person { position: absolute; right: 8px; bottom: -70px; width: 56px; height: auto; }
+@media (min-width: 900px) { .al-gift__inner { padding: 40px 24px 36px; } .al-gift__amount { font-size: 26px; } .al-gift__name { font-size: 30px; } .al-gift__btn { font-size: 19px; } .al-gift__person { width: 86px; right: 40px; bottom: -110px; } }
+@media (max-width: 420px) { .al-gift__person { display: none; } }
+.al-gift__note { margin: 12px 0 0; font-size: 12px; color: var(--al-sub); text-align: center; }
+@keyframes al-pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.04); } }
+@media (prefers-reduced-motion: reduce) { .al-gift__btn { animation: none; } }
 
 /* モーダル */
 .al-modal { border: 0; padding: 0; width: min(880px, 100% - 24px); max-height: calc(100% - 24px); border-radius: var(--al-radius); box-shadow: 0 20px 60px rgba(0,0,0,.35); }
@@ -197,3 +263,89 @@ p { margin: 0; }
 .al-modal__body li { font-size: 13px; }
 .al-modal__body li .img { font-weight: 700; }
 .al-modal__foot { position: sticky; bottom: 0; background: linear-gradient(transparent, #fff 28%); padding: 30px 0 20px; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 14px 22px; }
+
+/* ラインナップの「詳しく見る」（ページを移らずに開く中身） */
+.al-more { margin-top: auto; align-self: flex-start; display: inline-flex; align-items: center; gap: 8px; padding: 9px 18px; border: 1px solid var(--al-gold); border-radius: 999px; background: #fff; color: var(--al-ink); font: inherit; font-size: 14px; font-weight: 700; cursor: pointer; transition: background .2s, color .2s; }
+.al-more::after { content: ""; width: 7px; height: 7px; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: translateY(-2px) rotate(45deg); transition: transform .3s; }
+.al-more:hover, .al-more.is-open { background: var(--al-gold); color: #fff; }
+.al-more.is-open::after { transform: translateY(2px) rotate(-135deg); }
+.al-detail { margin-top: 28px; scroll-margin-top: calc(var(--al-head) + 12px); animation: al-open .45s ease; }
+@keyframes al-open { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
+.al-detail__inner { position: relative; background: #fff; border: 1px solid var(--al-line); border-top: 3px solid var(--al-gold); border-radius: 14px; padding: 28px 18px 24px; }
+@media (min-width: 900px) { .al-detail__inner { padding: 40px 48px 36px; } }
+.al-detail__close { position: absolute; top: 10px; right: 10px; width: 36px; height: 36px; border: 0; border-radius: 50%; background: var(--al-tint); font-size: 20px; cursor: pointer; }
+.al-dt__title { font-family: "Zen Kaku Gothic New", sans-serif; font-size: 24px; margin: 4px 0 8px; }
+.al-dt__catch { font-size: 15px; font-weight: 700; color: var(--al-gold); line-height: 1.8; margin: 0 0 16px; }
+.al-dt__text { margin: 0 0 12px; }
+.al-dt__h { font-family: "Zen Kaku Gothic New", sans-serif; font-size: 16px; margin: 30px 0 14px; padding-left: 12px; border-left: 3px solid var(--al-gold); line-height: 1.5; }
+.al-dt__photos, .al-dt__plans, .al-dt__points, .al-dt__cards, .al-dt__basics { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
+.al-dt__photos { grid-template-columns: repeat(3, 1fr); }
+.al-dt__photos img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 8px; display: block; }
+.al-dt__points { grid-template-columns: 1fr; }
+@media (min-width: 700px) { .al-dt__points, .al-dt__cards { grid-template-columns: repeat(3, 1fr); } }
+.al-dt__points li { background: var(--al-tint); border-radius: 10px; padding: 16px; display: flex; flex-direction: column; gap: 6px; }
+.al-dt__points img { width: 56px; height: 56px; object-fit: contain; }
+.al-dt__points span, .al-dt__cards span { font-size: 13px; line-height: 1.8; }
+.al-dt__merits { margin: 0; padding: 0; list-style: none; counter-reset: m; display: grid; gap: 10px; }
+.al-dt__merits li { counter-increment: m; position: relative; padding: 12px 14px 12px 52px; background: var(--al-tint); border-radius: 10px; font-size: 14px; }
+.al-dt__merits li::before { content: "0" counter(m); position: absolute; left: 14px; top: 12px; font-family: "Zen Kaku Gothic New", sans-serif; font-weight: 900; color: var(--al-gold); }
+.al-dt__merits b { display: block; }
+.al-dt__plans { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
+.al-dt__plans li { border: 1px solid var(--al-line); border-radius: 10px; padding: 10px; text-align: center; font-size: 13px; }
+.al-dt__plans img { width: 100%; height: auto; display: block; margin-bottom: 6px; }
+.al-dt__cards li { border: 1px solid var(--al-line); border-radius: 10px; overflow: hidden; display: flex; flex-direction: column; }
+.al-dt__cards img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; display: block; }
+.al-dt__cards b { padding: 12px 14px 4px; }
+.al-dt__cards span { padding: 0 14px 14px; }
+.al-dt__basics { grid-template-columns: repeat(2, 1fr); }
+@media (min-width: 700px) { .al-dt__basics { grid-template-columns: repeat(3, 1fr); } }
+.al-dt__basics li { font-size: 12px; line-height: 1.7; background: var(--al-tint); border-radius: 10px; padding: 12px; }
+.al-dt__basics img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: 6px; display: block; margin-bottom: 8px; }
+.al-dt__basics b { display: block; font-size: 13px; }
+.al-detail__foot { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin-top: 28px; }
+.al-btn--ghost { background: #fff; color: var(--al-ink); border: 1px solid var(--al-line); }
+
+/* 来場予約の上の特典・注意書き、下の注意書き */
+.al-perk { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; max-width: 760px; margin: 0 auto 14px; padding: 14px 18px; border: 2px solid var(--al-cta); border-radius: 12px; background: var(--al-cta-tint); }
+.al-perk__badge { margin: 0; padding: 4px 12px; border-radius: 999px; background: var(--al-cta); color: #fff; font-size: 12px; font-weight: 700; letter-spacing: .06em; }
+.al-perk__text { margin: 0; flex: 1 1 260px; font-weight: 700; }
+.al-perk__text b { color: var(--al-cta); }
+.al-perk__btn { padding: 7px 14px; border: 1px solid var(--al-cta); border-radius: 999px; background: #fff; color: var(--al-cta); font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
+.al-perk__btn:hover { background: var(--al-cta); color: #fff; }
+.al-notice { max-width: 760px; margin: 0 auto 20px; padding: 12px 16px; background: var(--al-tint); border-left: 3px solid var(--al-gold); border-radius: 6px; font-size: 12.5px; line-height: 1.9; white-space: pre-line; }
+.al-attention { margin-top: 18px; }
+.al-attention__perk { margin: 8px 0 0; font-size: 12.5px; color: var(--al-cta); }
+.al-textbtn { margin-left: 4px; padding: 0; border: 0; background: none; color: var(--al-cta); font: inherit; font-weight: 700; text-decoration: underline; cursor: pointer; }
+.al-modal--small { max-width: 640px; }
+.al-perk__conditions { white-space: pre-line; font-size: 13.5px; line-height: 1.9; margin: 0; padding: 16px; background: var(--al-cta-tint); border-radius: 10px; color: var(--al-ink); }
+
+/* 店舗・モデルハウス（地図と一覧） */
+.al-shops__tabs { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin: 0 0 18px; }
+.al-shops__tabs button { padding: 9px 18px; border: 1px solid var(--al-line); border-radius: 999px; background: #fff; color: var(--al-ink); font: inherit; font-size: 14px; font-weight: 700; cursor: pointer; transition: background .2s, color .2s; }
+.al-shops__tabs button:hover { border-color: var(--al-cta); }
+.al-shops__tabs button.is-active { background: var(--al-cta); border-color: var(--al-cta); color: #fff; }
+.al-shops__mapwrap { position: relative; border-radius: 14px; overflow: hidden; border: 1px solid var(--al-line); }
+.al-shops__map { height: 340px; background: #eef0ec; z-index: 0; }
+@media (min-width: 900px) { .al-shops__map { height: 460px; } }
+.al-shops__legend { list-style: none; margin: 0; padding: 10px 14px; display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 12px; background: #fff; border-top: 1px solid var(--al-line); }
+.al-shops__legend li { display: flex; align-items: center; gap: 6px; }
+.al-shops__legend img { width: 16px; height: auto; }
+.al-shops__pop a { display: block; font-weight: 700; color: var(--al-cta); margin-bottom: 4px; }
+.al-shops__pop p { margin: 4px 0 0 !important; font-size: 12px; color: var(--al-sub); }
+.al-shops__count { margin: 22px 0 12px; font-weight: 700; }
+.al-shops__list { list-style: none; margin: 0; padding: 0; display: grid; gap: 16px; grid-template-columns: 1fr; }
+@media (min-width: 700px) { .al-shops__list { grid-template-columns: repeat(2, 1fr); } }
+@media (min-width: 1000px) { .al-shops__list { grid-template-columns: repeat(3, 1fr); } }
+.al-shop { display: flex; flex-direction: column; background: #fff; border: 1px solid var(--al-line); border-radius: 12px; overflow: hidden; }
+.al-shop__img { position: relative; display: block; aspect-ratio: 690 / 483; background: var(--al-tint); }
+.al-shop__img img { width: 100%; height: 100%; object-fit: cover; display: block; }
+.al-shop__label { position: absolute; left: 10px; top: 10px; padding: 2px 10px; border-radius: 999px; background: rgba(255,255,255,.92); color: var(--al-ink); font-size: 11px; font-weight: 700; }
+.al-shop__label.is-shop { background: var(--al-cta); color: #fff; }
+.al-shop__body { display: flex; flex-direction: column; flex: 1; padding: 14px 16px 16px; }
+.al-shop__body h3 { margin: 0; font-size: 16px; line-height: 1.5; }
+.al-shop__catch { margin: 4px 0 0; font-size: 13px; color: var(--al-gold); font-weight: 700; }
+.al-shop__addr { margin: 6px 0 0; font-size: 12.5px; color: var(--al-sub); }
+.al-shop__btns { display: flex; gap: 8px; margin-top: auto; padding-top: 12px; }
+.al-shop__btn { flex: 1; text-align: center; padding: 8px 0; border: 1px solid var(--al-line); border-radius: 999px; color: var(--al-ink); text-decoration: none; font-size: 13px; font-weight: 700; }
+.al-shop__btn:hover { border-color: var(--al-cta); }
+.al-shop__btn--cta { background: var(--al-yellow); border-color: var(--al-yellow); color: var(--al-cta); }
diff --git a/lp/area/src/assets/area.js b/lp/area/src/assets/area.js
index a91e0864f..048ccbc51 100644
--- a/lp/area/src/assets/area.js
+++ b/lp/area/src/assets/area.js
@@ -89,7 +89,7 @@
           text.appendChild(num);
           text.appendChild(document.createTextNode('棟'));
         }
-        note.textContent = '※' + ym(s.from) + '～' + ym(s.to);
+        note.textContent = '※' + ym(s.from) + '～' + ym(s.to) + ' 国分ハウジンググループ注文住宅契約実績';
         box.hidden = false;
         countUp(num, s.count);
       })
@@ -350,6 +350,391 @@
     });
   };
 
+  // ---------------------------------------------------------------
+  // 豊富なラインナップの「詳しく見る」（ページを移らず、カードの下に中身を開く）
+  //   同じボタンをもう一度押すと閉じる。別のボタンなら中身を入れ替える
+  // ---------------------------------------------------------------
+  var setupDetail = function () {
+    var box = $('[data-detail-box]');
+    if (!box) return;
+    var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-detail]'));
+    var openKey = null;
+    var close = function () {
+      box.hidden = true;
+      openKey = null;
+      buttons.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); b.classList.remove('is-open'); });
+    };
+    var open = function (key) {
+      Array.prototype.forEach.call(box.querySelectorAll('[data-detail-panel]'), function (p) {
+        p.hidden = p.getAttribute('data-detail-panel') !== key;
+      });
+      buttons.forEach(function (b) {
+        var on = b.getAttribute('data-detail') === key;
+        b.setAttribute('aria-expanded', on ? 'true' : 'false');
+        b.classList.toggle('is-open', on);
+      });
+      box.hidden = false;
+      openKey = key;
+      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
+    };
+    buttons.forEach(function (b) {
+      b.addEventListener('click', function () {
+        var key = b.getAttribute('data-detail');
+        if (openKey === key) close(); else open(key);
+      });
+    });
+    Array.prototype.forEach.call(box.querySelectorAll('[data-detail-close]'), function (b) {
+      b.addEventListener('click', function () {
+        var key = openKey;
+        close();
+        var from = key && $('[data-detail="' + key + '"]');
+        if (from) from.scrollIntoView({ behavior: 'smooth', block: 'center' });
+      });
+    });
+  };
+
+  // ---------------------------------------------------------------
+  // 来場予約の注意書き・特典進呈条件（Dashboard のキャンペーン設定の文に差し替える）
+  //   ⚠️ 読めないときは HTML に書いた文のまま（ビルドした時点の設定の写し）
+  //   ⚠️ この問い合わせは Dashboard のフォームの「表示」の記録にもなる（form_show）
+  // ---------------------------------------------------------------
+  var CAMPAIGN_ID = '20260000_khkyotsu_area_targeting';
+  var setText = function (sel, text) {
+    var el = $(sel);
+    if (el && typeof text === 'string' && text.trim() !== '') el.textContent = text;
+  };
+  var parseSetting = function (raw) {
+    try { return JSON.parse(raw); } catch (e) { return null; }
+  };
+  var loadFormSetting = function () {
+    fetch(API, {
+      method: 'POST',
+      headers: { 'Content-Type': 'application/json' },
+      body: JSON.stringify({ request: 'campaign_form', roll: 'public', brand: 'kh', campaign_id: CAMPAIGN_ID, url: location.href, source: document.referrer })
+    })
+      .then(function (res) { return res.json(); })
+      .then(function (data) {
+        if (!data || data.status !== 'success' || !data.data) return;
+        var notice = parseSetting(data.data.notice);
+        var attention = parseSetting(data.data.attention);
+        if (notice && notice.bool) setText('[data-form-notice]', notice.text);
+        if (attention && attention.bool) setText('[data-form-attention]', attention.text);
+        if (attention && attention.bool_red) setText('[data-perk-text]', attention.text_red);
+      })
+      .catch(function (e) { console.warn('フォームの設定を読めませんでした', e); });
+  };
+
+  var setupPerk = function () {
+    var dialog = $('[data-perk-modal]');
+    if (!dialog) return;
+    var close = function () { if (dialog.open) dialog.close(); document.documentElement.classList.remove('is-modal'); };
+    Array.prototype.forEach.call(document.querySelectorAll('[data-perk-open]'), function (b) {
+      b.addEventListener('click', function () {
+        if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
+        document.documentElement.classList.add('is-modal');
+      });
+    });
+    $('[data-perk-close]', dialog).addEventListener('click', close);
+    dialog.addEventListener('click', function (e) { if (e.target === dialog) close(); });
+    dialog.addEventListener('close', function () { document.documentElement.classList.remove('is-modal'); });
+    $('[data-perk-reserve]', dialog).addEventListener('click', function () {
+      close();
+      var reserve = document.getElementById('reserve');
+      if (reserve) reserve.scrollIntoView({ behavior: 'smooth', block: 'start' });
+    });
+  };
+
+  // ---------------------------------------------------------------
+  // 店舗・モデルハウス（地図と一覧）
+  //   ⚠️ kh-house.jp の「店舗・モデルハウス」のページ（/modelhouse/?area=m_県）を読んで、地図の印（model_list）と一覧を作る
+  //     ホームページで店舗・モデルハウスを足すと、ここにも自動で出る
+  //   ⚠️ 地図は Google マップ（キーがあるとき）か Leaflet ＋ 地理院タイル。ページを読み終えてから読む（ファーストビューを遅くしない）
+  //   ⚠️ 読めないときは「すべての店舗・モデルハウスを見る」のリンクだけ残す
+  // ---------------------------------------------------------------
+  var LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/';
+  var PIN_BASE = 'https://kh-house.jp/wp-content/themes/kokubu';
+  var shopsCache = {};
+  var loadScript = function (src) {
+    return new Promise(function (resolve, reject) {
+      var s = document.createElement('script');
+      s.src = src; s.onload = resolve; s.onerror = reject;
+      document.head.appendChild(s);
+    });
+  };
+  var loadLeaflet = function () {
+    if (window.L) return Promise.resolve(window.L);
+    var css = document.createElement('link');
+    css.rel = 'stylesheet'; css.href = LEAFLET + 'leaflet.css';
+    document.head.appendChild(css);
+    return loadScript(LEAFLET + 'leaflet.js').then(function () { return window.L; });
+  };
+  // ⚠️ v2.2.378 利用者の指示で、Dashboard と同じ Google マップのキーを使う。キーはビルドのときに body の data-gmaps-key に入る
+  //   （lp/area/build.mjs が環境変数 LP_GOOGLE_MAPS_KEY から入れる。リポジトリには書かない）。キーが無いときは Leaflet ＋ 地理院タイル
+  var GMAPS_KEY = document.body.getAttribute('data-gmaps-key') || '';
+  var loadGoogle = function () {
+    if (window.google && window.google.maps) return Promise.resolve(window.google.maps);
+    return new Promise(function (resolve, reject) {
+      window.__alGmapsReady = function () { resolve(window.google.maps); };
+      loadScript('https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(GMAPS_KEY) + '&callback=__alGmapsReady').catch(reject);
+    });
+  };
+  var loadMapLib = function () { return GMAPS_KEY ? loadGoogle() : loadLeaflet(); };
+
+  /** ページの JSON.parse('...') の中身（JS の文字列）を読む */
+  var readModelList = function (html) {
+    var m = /var model_list = JSON\.parse\('((?:[^'\\]|\\.)*)'\)/.exec(html);
+    if (!m) return {};
+    try {
+      var json = JSON.parse('"' + m[1].replace(/\\'/g, "'").replace(/"/g, '\\"') + '"');
+      return JSON.parse(json) || {};
+    } catch (e) { console.warn('地図の印を読めませんでした', e); return {}; }
+  };
+  var elText = function (el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
+  var readCards = function (html) {
+    var doc = parseHtml(html);
+    return Array.prototype.map.call(doc.querySelectorAll('.secModel li.box'), function (li) {
+      var a = li.querySelector('a.imgBoxList') || li.querySelector('a');
+      var img = li.querySelector('.imgBox img');
+      var src = img ? (img.getAttribute('data-src') || img.getAttribute('src') || '') : '';
+      return {
+        name: elText(li.querySelector('.boxTit')),
+        label: elText(li.querySelector('.boxLavel')),
+        catchText: elText(li.querySelector('.boxTxtDetails')),
+        address: elText(li.querySelector('.boxSubTxtDetails')),
+        link: a ? absolute(a.getAttribute('href') || '') : '',
+        img: isOwnImage(absolute(src)) && !/noimg|tp\.gif/.test(src) ? absolute(src) : ''
+      };
+    }).filter(function (c) { return c.name; });
+  };
+  var fetchShops = function (key) {
+    if (shopsCache[key]) return shopsCache[key];
+    shopsCache[key] = fetch(WP + '/modelhouse/?area=m_' + key)
+      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.text(); })
+      .then(function (html) { return { pins: readModelList(html)['m_' + key] || [], cards: readCards(html) }; });
+    shopsCache[key].catch(function () { delete shopsCache[key]; });
+    return shopsCache[key];
+  };
+  var setupShops = function () {
+    var sec = $('[data-shops]');
+    if (!sec) return;
+    var tabs = Array.prototype.slice.call(sec.querySelectorAll('[data-shops-area]'));
+    var list = $('[data-shops-list]', sec);
+    var count = $('[data-shops-count]', sec);
+    var status = $('[data-shops-status]', sec);
+    var mapEl = $('[data-shops-map]', sec);
+    var moreBtn = $('[data-shops-more]', sec);
+    moreBtn.addEventListener('click', function () {
+      Array.prototype.forEach.call(list.children, function (li) { li.hidden = false; });
+      moreBtn.hidden = true;
+    });
+    var map = null;
+    var layer = null;
+    var current = AREAS[areaKey] ? areaKey : 'kagoshima';
+    var safeLink = function (u) { return /^https:\/\/kh-house\.jp\//.test(u) ? u : 'https://kh-house.jp/modelhouse/'; };
+
+    /** 地図の印（緯度・経度・印の絵・吹き出しの中身）にする */
+    var toMarkers = function (pins) {
+      return pins.map(function (p) {
+        var lat = Number(p.lat), lng = Number(p.lng);
+        if (!isFinite(lat) || !isFinite(lng)) return null;
+        var icon = /^\/img\/common\/imgPinMap0[1-4]\.png$/.test(p.icon || '') ? PIN_BASE + p.icon : PIN_BASE + '/img/common/imgPinMap03.png';
+        var box = document.createElement('div');
+        box.className = 'al-shops__pop';
+        (p.content || []).forEach(function (c) {
+          var a = document.createElement('a');
+          a.href = safeLink(String(c.url || ''));
+          a.target = '_blank'; a.rel = 'noopener';
+          a.textContent = String(c.name || '');
+          box.appendChild(a);
+        });
+        var ad = document.createElement('p');
+        ad.textContent = String(p.address || '');
+        box.appendChild(ad);
+        return { lat: lat, lng: lng, icon: icon, box: box };
+      }).filter(Boolean);
+    };
+    var gMarkers = [];
+    var gInfo = null;
+    var drawGoogle = function (g, markers) {
+      if (!map) {
+        map = new g.Map(mapEl, { zoom: 10, center: { lat: 31.6, lng: 130.55 }, mapTypeControl: false, streetViewControl: false, gestureHandling: 'cooperative' });
+        gInfo = new g.InfoWindow();
+      }
+      gMarkers.forEach(function (m) { m.setMap(null); });
+      var bounds = new g.LatLngBounds();
+      gMarkers = markers.map(function (m) {
+        var mk = new g.Marker({ position: { lat: m.lat, lng: m.lng }, map: map, icon: { url: m.icon, scaledSize: new g.Size(26, 36) } });
+        mk.addListener('click', function () { gInfo.setContent(m.box); gInfo.open({ map: map, anchor: mk }); });
+        bounds.extend(mk.getPosition());
+        return mk;
+      });
+      if (markers.length > 1) map.fitBounds(bounds, 40);
+      else if (markers.length === 1) { map.setCenter({ lat: markers[0].lat, lng: markers[0].lng }); map.setZoom(13); }
+    };
+    var drawLeaflet = function (L, markers) {
+      if (!map) {
+        map = L.map(mapEl, { scrollWheelZoom: false });
+        L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png', {
+          maxZoom: 18,
+          attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>'
+        }).addTo(map);
+      }
+      if (layer) layer.remove();
+      layer = L.layerGroup().addTo(map);
+      markers.forEach(function (m) {
+        L.marker([m.lat, m.lng], { icon: L.icon({ iconUrl: m.icon, iconSize: [26, 36], iconAnchor: [13, 36], popupAnchor: [0, -32] }) })
+          .bindPopup(m.box).addTo(layer);
+      });
+      var bounds = markers.map(function (m) { return [m.lat, m.lng]; });
+      if (bounds.length > 1) map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
+      else if (bounds.length === 1) map.setView(bounds[0], 13);
+    };
+    var drawMap = function (lib, pins) {
+      var markers = toMarkers(pins);
+      if (GMAPS_KEY) drawGoogle(lib, markers); else drawLeaflet(lib, markers);
+    };
+
+    var SHOPS_FIRST = 6;
+    var renderList = function (cards) {
+      list.textContent = '';
+      count.textContent = cards.length + '件の店舗・モデルハウス';
+      moreBtn.hidden = cards.length <= SHOPS_FIRST;
+      moreBtn.textContent = 'すべて表示する（' + cards.length + '件）';
+      cards.forEach(function (c, i) {
+        var li = document.createElement('li');
+        li.className = 'al-shop';
+        var fig = document.createElement('a');
+        fig.className = 'al-shop__img';
+        fig.href = safeLink(c.link); fig.target = '_blank'; fig.rel = 'noopener';
+        if (c.img) {
+          var im = document.createElement('img');
+          im.alt = c.name; im.loading = 'lazy'; im.src = c.img;
+          fig.appendChild(im);
+        }
+        var label = document.createElement('span');
+        label.className = 'al-shop__label' + (c.label.indexOf('店舗') >= 0 ? ' is-shop' : '');
+        label.textContent = c.label;
+        fig.appendChild(label);
+        var body = document.createElement('div');
+        body.className = 'al-shop__body';
+        var h = document.createElement('h3');
+        h.textContent = c.name;
+        body.appendChild(h);
+        if (c.catchText) { var cp = document.createElement('p'); cp.className = 'al-shop__catch'; cp.textContent = c.catchText; body.appendChild(cp); }
+        var ad = document.createElement('p');
+        ad.className = 'al-shop__addr'; ad.textContent = c.address;
+        body.appendChild(ad);
+        var btns = document.createElement('div');
+        btns.className = 'al-shop__btns';
+        var more = document.createElement('a');
+        more.className = 'al-shop__btn'; more.href = safeLink(c.link); more.target = '_blank'; more.rel = 'noopener';
+        more.textContent = '詳しく見る';
+        var rsv = document.createElement('a');
+        rsv.className = 'al-shop__btn al-shop__btn--cta'; rsv.href = '#reserve';
+        rsv.textContent = '来場予約する';
+        // ⚠️ 店舗なら、フォームの来場希望場所にその店舗を選んでおく（このページで選べる店舗のときだけ）
+        rsv.addEventListener('click', function () {
+          var select = $('#khg-form select[name="shop"]');
+          if (!select) return;
+          Array.prototype.forEach.call(select.options, function (o) {
+            if (o.value && c.name.indexOf(o.value) >= 0) select.value = o.value;
+          });
+        });
+        btns.appendChild(more); btns.appendChild(rsv);
+        body.appendChild(btns);
+        li.appendChild(fig); li.appendChild(body);
+        // ⚠️ はじめは6件だけ（件数の多いエリアで、来場予約のフォームが遠くならないように）
+        if (i >= SHOPS_FIRST) li.hidden = true;
+        list.appendChild(li);
+      });
+    };
+
+    var show = function (key) {
+      current = key;
+      tabs.forEach(function (t) {
+        var on = t.getAttribute('data-shops-area') === key;
+        t.classList.toggle('is-active', on);
+        t.setAttribute('aria-selected', on ? 'true' : 'false');
+      });
+      status.hidden = false;
+      status.textContent = '読み込み中…';
+      Promise.all([fetchShops(key), loadMapLib()])
+        .then(function (r) {
+          if (current !== key) return;
+          status.hidden = true;
+          renderList(r[0].cards);
+          drawMap(r[1], r[0].pins);
+        })
+        .catch(function (e) {
+          console.error(e);
+          if (current !== key) return;
+          status.textContent = '店舗・モデルハウスを読み込めませんでした。下のリンクからご覧ください。';
+        });
+    };
+    tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.getAttribute('data-shops-area')); }); });
+    tabs.forEach(function (t) { t.classList.toggle('is-active', t.getAttribute('data-shops-area') === current); });
+    // ⚠️ ページを読み終えたらすぐ読む（欄が近づいてからだと、来場予約へスクロールしている途中で一覧が伸び、フォームの位置がずれる）
+    if (document.readyState === 'complete') show(current); else window.addEventListener('load', function () { show(current); });
+  };
+
+  // ---------------------------------------------------------------
+  // ファーストビューの写真（数秒ごとにフェードで切り替える）
+  //   ⚠️ 1枚目だけをはじめに読み、2枚目からはページを読み終えてから読む（ファーストビューを遅くしない）
+  //   ⚠️ 読み終えていない写真は飛ばす。タブが隠れているあいだと「動きを減らす」設定では切り替えない
+  // ---------------------------------------------------------------
+  var SLIDE_MS = 5500;
+  var setupSlides = function () {
+    var box = $('[data-slides]');
+    if (!box) return;
+    var slides = Array.prototype.slice.call(box.querySelectorAll('.al-slide'));
+    if (slides.length < 2) return;
+    var dots = $('[data-slide-dots]', box);
+    var current = 0;
+    var timer = null;
+    var ready = function (s) { var img = s.querySelector('img'); return img.complete && img.naturalWidth > 0; };
+    var show = function (i) {
+      if (i === current) return;
+      slides[current].classList.remove('is-active');
+      slides[i].classList.add('is-active');
+      if (dots) {
+        dots.children[current].classList.remove('is-active');
+        dots.children[i].classList.add('is-active');
+      }
+      current = i;
+    };
+    var next = function () {
+      for (var step = 1; step < slides.length; step++) {
+        var i = (current + step) % slides.length;
+        if (ready(slides[i])) { show(i); return; }
+      }
+    };
+    var start = function () {
+      if (timer !== null || document.hidden) return;
+      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
+      timer = window.setInterval(next, SLIDE_MS);
+    };
+    var stop = function () { if (timer !== null) { window.clearInterval(timer); timer = null; } };
+    if (dots) {
+      slides.forEach(function (_slide, i) {
+        var b = document.createElement('button');
+        b.type = 'button';
+        b.setAttribute('aria-label', (i + 1) + '枚目の写真');
+        if (i === 0) b.classList.add('is-active');
+        b.addEventListener('click', function () { if (ready(slides[i])) { show(i); stop(); start(); } });
+        dots.appendChild(b);
+      });
+    }
+    var loadRest = function () {
+      slides.forEach(function (s) {
+        var img = s.querySelector('img[data-src]');
+        if (img) { img.src = img.getAttribute('data-src'); img.removeAttribute('data-src'); }
+      });
+      start();
+    };
+    if (document.readyState === 'complete') loadRest(); else window.addEventListener('load', loadRest);
+    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
+  };
+
   // ---------------------------------------------------------------
   // 画面の下の「来場予約する」（ファーストビューを過ぎたら出し、フォームが見えたら隠す）
   // ---------------------------------------------------------------
@@ -360,7 +745,10 @@
     if (!btn || !fv || !form || !('IntersectionObserver' in window)) return;
     var pastFv = false;
     var atForm = false;
-    var apply = function () { btn.classList.toggle('is-show', pastFv && !atForm); };
+    var closed = false;
+    var apply = function () { btn.classList.toggle('is-show', pastFv && !atForm && !closed); };
+    var close = $('[data-float-close]', btn);
+    if (close) close.addEventListener('click', function () { closed = true; apply(); });
     new IntersectionObserver(function (en) { pastFv = !en[0].isIntersecting; apply(); }).observe(fv);
     new IntersectionObserver(function (en) { atForm = en[0].isIntersecting; apply(); }).observe(form);
   };
@@ -451,7 +839,12 @@
   };
 
   limitShops();
+  setupSlides();
+  setupDetail();
   loadStats();
+  loadFormSetting();
+  setupPerk();
+  setupShops();
   setupVoice();
   setupModal();
   setupFloat();
diff --git a/lp/area/src/index.html b/lp/area/src/index.html
index 75994acee..e9168a4d0 100644
--- a/lp/area/src/index.html
+++ b/lp/area/src/index.html
@@ -24,7 +24,7 @@ j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
 <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&family=Zen+Kaku+Gothic+New:wght@500;700;900&display=swap" rel="stylesheet">
 <link rel="stylesheet" href="../assets/area.css?v={{BUILD}}">
 </head>
-<body data-area="{{AREA}}">
+<body data-area="{{AREA}}" data-gmaps-key="{{GMAPS_KEY}}">
 <!-- Google Tag Manager (noscript) -->
 <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-5HFRLKR"
 height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
@@ -45,22 +45,76 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
 <main>
   <!-- ファーストビュー（エリアで変わるのは実績の行だけ） -->
   <section class="al-fv">
-    <div class="al-fv__photo">
-      <img src="https://kh-house.jp/wp-content/uploads/2026/11/S1A0867-scaled.jpg" alt="国分ハウジングで家を建てたご家族" width="2352" height="1568" fetchpriority="high">
+    <!-- 写真は数秒ごとにフェードで切り替わる（assets/area.js の setupSlides）。2枚目からは1枚目を出したあとに読む -->
+    <div class="al-fv__photo" data-slides>
+      <figure class="al-slide is-active">
+        <img src="https://kh-house.jp/wp-content/uploads/2026/11/S1A0867-1536x1024.jpg" fetchpriority="high" alt="国分ハウジングで家を建てたご家族" width="1536" height="1024">
+        <figcaption>施工実例　霧島市 I様邸</figcaption>
+      </figure>
+      <figure class="al-slide">
+        <img data-src="https://kh-house.jp/lp/modelhouse_kamimashiki/img/hiraya_ldk.webp" alt="平屋のモデルハウスのLDK" width="1536" height="1024">
+        <figcaption>モデルハウス　平屋のLDK</figcaption>
+      </figure>
+      <figure class="al-slide">
+        <img data-src="https://kh-house.jp/wp-content/uploads/2026/04/S_S1A6328-1536x1024.jpg" alt="平屋の外観とご家族" width="1536" height="1024">
+        <figcaption>施工実例　薩摩郡さつま町 H様邸</figcaption>
+      </figure>
+      <figure class="al-slide">
+        <img data-src="https://kh-house.jp/lp/modelhouse_kamimashiki/img/2f_living.webp" alt="2階建てのモデルハウスの吹き抜けのリビング" width="1536" height="1024">
+        <figcaption>モデルハウス　2階建ての吹き抜け</figcaption>
+      </figure>
+      <figure class="al-slide">
+        <img data-src="https://kh-house.jp/wp-content/uploads/2026/09/S1A4592-1536x1024.jpg" alt="ご家族がくつろぐリビング" width="1536" height="1024">
+        <figcaption>施工実例　出水市 M様邸</figcaption>
+      </figure>
+      <figure class="al-slide">
+        <img data-src="https://kh-house.jp/wp-content/uploads/2026/04/DSC08803-1536x1024.jpg" alt="お庭で過ごすご家族" width="1536" height="1024">
+        <figcaption>施工実例　出水市 S様邸</figcaption>
+      </figure>
+      <div class="al-slide__dots" data-slide-dots></div>
     </div>
     <div class="al-fv__body">
       <p class="al-fv__lead">家族の毎日を、いちばん近くで。</p>
       <h1 class="al-fv__title"><span>鹿児島・宮崎</span><span>着工棟数<em>No.1</em></span></h1>
-      <p class="al-fv__note">※住宅産業研究所調べ</p>
+      <p class="al-fv__note">※2025年度(株)住宅産業研究所調べ</p>
       <div class="al-fv__stat" data-stat hidden>
         <p class="al-fv__statText" data-stat-text></p>
         <p class="al-fv__statNote" data-stat-note></p>
       </div>
-      <a class="al-btn al-btn--cta" href="#reserve">モデルハウスの来場予約</a>
+      <a class="al-btn al-btn--cta" href="#reserve">お近くの店舗へ来場予約</a>
     </div>
     <img class="al-fv__badge" src="https://kh-house.jp/wp-content/themes/kokubu/img/index/imgHeroLogo.png" alt="鹿児島・宮崎シェアNo.1 国分ハウジンググループ 年間着工棟数 ※2025年度（株）住宅産業研究所調べ" width="230" height="316">
   </section>
 
+
+  <!-- ファーストビューの下のアンカーリンク（写真の背景つき） -->
+  <nav class="al-anchors" aria-label="このページの内容">
+    <a class="al-anchor" href="#lineup" style="--bg: url('https://kh-house.jp/lp/modelhouse_kamimashiki/img/hiraya_ext.webp')">
+      <span class="al-anchor__no">01</span>
+      <span class="al-anchor__en">LINEUP</span>
+      <span class="al-anchor__ja">豊富なラインナップ</span>
+      <span class="al-anchor__arrow" aria-hidden="true"></span>
+    </a>
+    <a class="al-anchor" href="#performance" style="--bg: url('https://kh-house.jp/wp-content/themes/kokubu/img/cost/imgSpec02.jpg')">
+      <span class="al-anchor__no">02</span>
+      <span class="al-anchor__en">PERFORMANCE</span>
+      <span class="al-anchor__ja">国分ハウジングの性能</span>
+      <span class="al-anchor__arrow" aria-hidden="true"></span>
+    </a>
+    <a class="al-anchor" href="#catalog" style="--bg: url('https://kh-house.jp/lp/modelhouse_kamimashiki/img/kitchen.webp')">
+      <span class="al-anchor__no">03</span>
+      <span class="al-anchor__en">CATALOG</span>
+      <span class="al-anchor__ja">資料請求</span>
+      <span class="al-anchor__arrow" aria-hidden="true"></span>
+    </a>
+    <a class="al-anchor al-anchor--cta" href="#reserve" style="--bg: url('https://kh-house.jp/lp/modelhouse_kamimashiki/img/2f_living.webp')">
+      <span class="al-anchor__no">04</span>
+      <span class="al-anchor__en">RESERVATION</span>
+      <span class="al-anchor__ja">来場予約する</span>
+      <span class="al-anchor__arrow" aria-hidden="true"></span>
+    </a>
+  </nav>
+
   <!-- 豊富なラインナップ -->
   <section class="al-sec" id="lineup">
     <div class="al-wrap">
@@ -79,7 +133,7 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
               <li>家族の気配を近くに感じられる</li>
               <li>階段のないバリアフリーな住まい</li>
             </ul>
-            <a class="al-link" href="https://kh-house.jp/hiraya/" target="_blank" rel="noopener">平屋スタイルを見る</a>
+            <button type="button" class="al-more" data-detail="hiraya" aria-expanded="false" aria-controls="lineup-detail">平屋を詳しく見る</button>
           </div>
         </article>
         <article class="al-card">
@@ -93,7 +147,7 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
               <li>備え付けの収納でお部屋すっきり</li>
               <li>家族の時間と自分の時間を両立</li>
             </ul>
-            <a class="al-link" href="https://kh-house.jp/2ndfloor/" target="_blank" rel="noopener">2階建てスタイルを見る</a>
+            <button type="button" class="al-more" data-detail="second" aria-expanded="false" aria-controls="lineup-detail">2階建てを詳しく見る</button>
           </div>
         </article>
         <article class="al-card">
@@ -104,10 +158,110 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
             <p class="al-card__catch">価格も性能もちょうどイイ。</p>
             <p class="al-card__price">新価格 <b>1,380</b>万円（税抜）〜<span>税込1,518万円〜</span></p>
             <p class="al-card__small">※表記は本体工事費。付帯工事は別となります。</p>
-            <a class="al-link" href="https://kh-house.jp/lp/2611_fit/" target="_blank" rel="noopener">Fit を見る</a>
+            <button type="button" class="al-more" data-detail="fit" aria-expanded="false" aria-controls="lineup-detail">Fit を詳しく見る</button>
           </div>
         </article>
       </div>
+      <!-- 「詳しく見る」で開く中身（ページを移らずにここで読める） -->
+      <div class="al-detail" id="lineup-detail" data-detail-box hidden>
+        <div class="al-detail__inner">
+          <button type="button" class="al-detail__close" data-detail-close aria-label="閉じる">×</button>
+
+          <article class="al-dt" data-detail-panel="hiraya" hidden>
+            <p class="al-card__tag">HIRAYA STYLE</p>
+            <h3 class="al-dt__title">平屋スタイル</h3>
+            <p class="al-dt__catch">ワンフロアで完結！<br>将来を見据えた暮らしが、月々5万円から叶う。</p>
+            <ul class="al-dt__photos">
+              <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/hiraya/imgHead01.jpg" alt="平屋の施工例" loading="lazy"></li>
+              <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/hiraya/imgHead02.jpg" alt="平屋の施工例" loading="lazy"></li>
+              <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/hiraya/imgHead03.jpg" alt="平屋の施工例" loading="lazy"></li>
+            </ul>
+            <h4 class="al-dt__h">CONCEPT　憧れの平屋を「生涯安心予算で」「無理なく」</h4>
+            <ul class="al-dt__points">
+              <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/hiraya/imgConcept01.png" alt="" loading="lazy"><b>家賃並みの安心価格</b><span>無理のない返済計画のために、今のアパートの家賃並みで建てられることを大切に。ご予算に応じた安心価格をお約束します。</span></li>
+              <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/hiraya/imgConcept02.png" alt="" loading="lazy"><b>高品質＆充実標準設備</b><span>低価格でありながら高品質を保つために、さまざまなコストダウンと企業努力を行っています。</span></li>
+              <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/hiraya/imgConcept03.png" alt="" loading="lazy"><b>資金計画・ライフプランシミュレーション</b><span>建てた後にご家族でかかると予想されるコストをもとに、資金計画と将来設計を個別にシミュレーションします。</span></li>
+            </ul>
+            <h4 class="al-dt__h">MERIT　平屋スタイルのメリット</h4>
+            <ol class="al-dt__merits">
+              <li><b>生活動線・家事動線が効率的</b>空間・スペースを必要なだけ。適材適所の間取り設計が、圧倒的な暮らしやすさの秘訣です。</li>
+              <li><b>家族の温もりを近くに感じられる</b>ひとつの階に生活空間があり、家族どうしのコミュニケーションも自然に生まれます。</li>
+              <li><b>バリアフリーで誰でも暮らしやすい</b>開放的で階段のない平屋は、年齢の変化にも柔軟に対応できる安心の住まいです。</li>
+            </ol>
+            <h4 class="al-dt__h">PLAN　プランの例</h4>
+            <ul class="al-dt__plans">
+              <li><img src="https://kh-house.jp/wp-content/uploads/2022/03/平屋_1_1.png" alt="平屋プラン1（22.04坪）" loading="lazy"><span>平屋プラン1　22.04坪</span></li>
+              <li><img src="https://kh-house.jp/wp-content/uploads/2022/03/平屋_2_1-1.png" alt="平屋プラン2（24.54坪）" loading="lazy"><span>平屋プラン2　24.54坪</span></li>
+            </ul>
+          </article>
+
+          <article class="al-dt" data-detail-panel="second" hidden>
+            <p class="al-card__tag">2ND FLOOR STYLE</p>
+            <h3 class="al-dt__title">2階建てスタイル</h3>
+            <p class="al-dt__catch">忙しい毎日を、彩りある生活へ。<br>家事ラク×充実した収納のある暮らし。</p>
+            <ul class="al-dt__photos">
+              <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/secondfloor/imgHead01.jpg" alt="2階建ての施工例" loading="lazy"></li>
+              <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/secondfloor/imgHead02.jpg" alt="2階建ての施工例" loading="lazy"></li>
+              <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/secondfloor/imgHead03.jpg" alt="2階建ての施工例" loading="lazy"></li>
+            </ul>
+            <h4 class="al-dt__h">CONCEPT　抜群の収納力と、家事動線を考えた理想の間取り</h4>
+            <p class="al-dt__text">家族共有のスペースとプライベートのスペースを分けられる2階建て。家族時間も自分時間も大切にして、収納や日々の家事を楽にする間取りで、日々の暮らしに彩りを。</p>
+            <ul class="al-dt__points">
+              <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/hiraya/imgConcept01.png" alt="" loading="lazy"><b>家賃並みの安心価格</b><span>無理のない返済計画のために、今のアパートの家賃並みで建てられることを大切に。ご予算に応じた安心価格をお約束します。</span></li>
+              <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/hiraya/imgConcept02.png" alt="" loading="lazy"><b>高品質＆充実標準設備</b><span>低価格でありながら高品質を保つために、さまざまなコストダウンと企業努力を行っています。</span></li>
+              <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/hiraya/imgConcept03.png" alt="" loading="lazy"><b>資金計画・ライフプランシミュレーション</b><span>建てた後にご家族でかかると予想されるコストをもとに、資金計画と将来設計を個別にシミュレーションします。</span></li>
+            </ul>
+            <h4 class="al-dt__h">MERIT　2階建てスタイルのメリット</h4>
+            <ol class="al-dt__merits">
+              <li><b>高効率による時短</b>生活動線を考えた間取りで、料理や洗濯など毎日の家事が効率的になるよう設計します。</li>
+              <li><b>お部屋すっきりの抜群収納</b>備え付けの収納で収納家具を最小限に。すっきりしたお部屋で見栄えもばっちり。</li>
+              <li><b>共有・個のスペースの分離</b>自分時間やリモートワークに対応できる個のスペース。家族のつながりと自分だけの時間を両立します。</li>
+            </ol>
+            <h4 class="al-dt__h">PLAN　プランの例</h4>
+            <ul class="al-dt__plans">
+              <li><img src="https://kh-house.jp/wp-content/uploads/2022/03/２F_1-1.png" alt="2階建てプラン2（31.31坪）" loading="lazy"><span>2階建てプラン2　31.31坪</span></li>
+            </ul>
+          </article>
+
+          <article class="al-dt" data-detail-panel="fit" hidden>
+            <p class="al-card__tag">NEW / Fit</p>
+            <h3 class="al-dt__title">新商品「Fit」</h3>
+            <p class="al-dt__catch">価格も性能もちょうどイイ。<br>自由も性能も、あきらめない。</p>
+            <p class="al-card__price">新価格 <b>1,380</b>万円（税抜）〜<span>税込1,518万円〜　※表記は本体工事費。付帯工事は別となります。</span></p>
+            <ul class="al-dt__photos">
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/fv_living.webp" alt="Fit のリビング" loading="lazy"></li>
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/fv_kitchen.webp" alt="Fit のキッチン" loading="lazy"></li>
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/fv_house.webp" alt="Fit の外観" loading="lazy"></li>
+            </ul>
+            <h4 class="al-dt__h">REASON　国分ハウジングが選ばれる3つの理由</h4>
+            <ul class="al-dt__cards">
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/reason1.webp" alt="" loading="lazy"><b>01 高気密・高断熱</b><span>「オプションで断熱」はもう古い。断熱等級5の断熱性能を実現可能。家中の温度差を無くし、ヒートショックのリスクを減らす健康的な暮らしを。</span></li>
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/reason2.webp" alt="" loading="lazy"><b>02 第1種熱交換換気システム</b><span>窓を開けなくても、森の中にいるような綺麗な空気が循環。花粉やPM2.5をブロックし、アレルギー対策にも有効な「空気の質」を提供します。</span></li>
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/reason3.webp" alt="" loading="lazy"><b>03 耐震等級3相当×制震ダンパー</b><span>最高ランクの耐震性能に加え、地震の揺れを吸収する制振装置を標準採用。繰り返す地震にも強く、資産価値を守り抜く構造です。</span></li>
+            </ul>
+            <h4 class="al-dt__h">DESIGN　理想を叶える自由設計</h4>
+            <ul class="al-dt__cards">
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/design1.webp" alt="" loading="lazy"><b>間取りのプロに相談</b><span>規格プランから選ぶのではなく、白紙の状態からご要望をヒアリング。変形地や狭小地でも、自由な発想で唯一無二の価値へ。</span></li>
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/design2.webp" alt="" loading="lazy"><b>デザインコードの開放</b><span>1万通り以上のプランデータを「構造の知恵」として活用し、自由なのに無駄が無い、美しい設計を実現します。</span></li>
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/design3.webp" alt="" loading="lazy"><b>インテリアも完全フリー</b><span>素材・色・照明・造作家具・外構まで、経験豊富なインテリアコーディネーターと共にこだわり抜けます。</span></li>
+            </ul>
+            <h4 class="al-dt__h">BASIC　ローコストで快適な暮らしを実現する高性能な標準仕様</h4>
+            <ul class="al-dt__basics">
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/basic1.webp" alt="" loading="lazy"><b>断熱材＋遮熱シート</b>隙間なく発泡する断熱材と遮熱シートで家全体を包み込みます。</li>
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/basic2.webp" alt="" loading="lazy"><b>第一種換気システム</b>室温を変えずに新鮮な空気へ。花粉やPM2.5も除去します。</li>
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/basic3.webp" alt="" loading="lazy"><b>耐震ダンパー</b>耐震×制震の「Kダンパー」が揺れを吸収。メンテナンスフリー。</li>
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/basic4.webp" alt="" loading="lazy"><b>超長期60年保証</b>10年ごとの定期点検と必要な有償メンテナンスで、最長60年の安心。</li>
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/basic5.webp" alt="" loading="lazy"><b>防蟻20年保証</b>シロアリから家を守る、安心の20年長期保証。</li>
+              <li><img src="https://kh-house.jp/lp/2611_fit/img/basic6.webp" alt="" loading="lazy"><b>住宅設備延長保証10年</b>給湯器・キッチン・お風呂・トイレなどを、メーカー保証の終了後も無償修理。</li>
+            </ul>
+          </article>
+
+          <div class="al-detail__foot">
+            <a class="al-btn al-btn--cta" href="#reserve" data-detail-reserve>モデルハウスで実物を見る（来場予約）</a>
+            <button type="button" class="al-btn al-btn--ghost" data-detail-close>閉じる</button>
+          </div>
+        </div>
+      </div>
       <ul class="al-strip" aria-label="モデルハウスの写真">
         <li><img src="https://kh-house.jp/lp/modelhouse_kamimashiki/img/hiraya_ldk.webp" alt="平屋のLDK" loading="lazy"></li>
         <li><img src="https://kh-house.jp/lp/modelhouse_kamimashiki/img/kitchen.webp" alt="キッチン" loading="lazy"></li>
@@ -117,6 +271,19 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
     </div>
   </section>
 
+
+  <!-- 来場予約特典（ギフトカード）。Fit LP（/lp/fit/）の中間CTAを参考に、色は kh-house.jp の紺・黄 -->
+  <div class="al-gift">
+    <a class="al-gift__inner" href="#reserve" data-cta="gift1">
+      <p class="al-gift__lead">ご来場予約キャンペーン</p>
+      <p class="al-gift__amount"><span class="al-gift__slash">＼</span>最大<b>20,000</b>円分<span class="al-gift__slash">／</span></p>
+      <p class="al-gift__name">ギフトカードプレゼント!!</p>
+      <span class="al-gift__btn"><span class="al-gift__card" aria-hidden="true">GIFT<small>CARD</small></span>ご来場予約はこちら</span>
+      <img class="al-gift__person" src="https://kh-house.jp/lp/fit/img/woman_basic.webp" alt="" width="250" height="755" loading="lazy">
+    </a>
+    <p class="al-gift__note">※特典進呈には条件がございます。<button type="button" class="al-textbtn" data-perk-open>特典進呈条件を見る</button></p>
+  </div>
+
   <!-- 国分ハウジングの性能 -->
   <section class="al-sec al-sec--tint" id="performance">
     <div class="al-wrap">
@@ -184,6 +351,19 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
     </div>
   </section>
 
+
+  <!-- 来場予約特典（ギフトカード）。Fit LP（/lp/fit/）の中間CTAを参考に、色は kh-house.jp の紺・黄 -->
+  <div class="al-gift">
+    <a class="al-gift__inner" href="#reserve" data-cta="gift2">
+      <p class="al-gift__lead">ご来場予約キャンペーン</p>
+      <p class="al-gift__amount"><span class="al-gift__slash">＼</span>最大<b>20,000</b>円分<span class="al-gift__slash">／</span></p>
+      <p class="al-gift__name">ギフトカードプレゼント!!</p>
+      <span class="al-gift__btn"><span class="al-gift__card" aria-hidden="true">GIFT<small>CARD</small></span>ご来場予約はこちら</span>
+      <img class="al-gift__person" src="https://kh-house.jp/lp/fit/img/woman_basic.webp" alt="" width="250" height="755" loading="lazy">
+    </a>
+    <p class="al-gift__note">※特典進呈には条件がございます。<button type="button" class="al-textbtn" data-perk-open>特典進呈条件を見る</button></p>
+  </div>
+
   <!-- 資料請求 -->
   <section class="al-sec al-sec--tint" id="catalog">
     <div class="al-wrap">
@@ -200,12 +380,48 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
     </div>
   </section>
 
+  <!-- 店舗・モデルハウス（https://kh-house.jp/modelhouse/ を参考。地図と一覧は kh-house.jp の店舗・モデルハウスのページから読む） -->
+  <section class="al-sec al-shops" id="shops" data-shops>
+    <div class="al-wrap">
+      <p class="al-sec__en">SHOP &amp; MODEL HOUSE</p>
+      <h2 class="al-sec__title">店舗・モデルハウス</h2>
+      <p class="al-sec__lead">お近くの店舗・モデルハウスで、実際の住まいを体感してください。</p>
+      <div class="al-shops__tabs" role="tablist" data-shops-tabs>
+        <button type="button" role="tab" data-shops-area="kagoshima">鹿児島エリア</button>
+        <button type="button" role="tab" data-shops-area="miyazaki">宮崎エリア</button>
+        <button type="button" role="tab" data-shops-area="kumamoto">熊本エリア</button>
+        <button type="button" role="tab" data-shops-area="oita">大分エリア</button>
+      </div>
+      <div class="al-shops__mapwrap">
+        <div class="al-shops__map" data-shops-map aria-label="店舗・モデルハウスの地図"></div>
+        <ul class="al-shops__legend" aria-label="地図の印">
+          <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/common/imgPinMap03.png" alt="" width="20" height="28">店舗</li>
+          <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/common/imgPinMap04.png" alt="" width="20" height="28">モデルハウス併設店舗</li>
+          <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/common/imgPinMap01.png" alt="" width="20" height="28">モデルハウス</li>
+          <li><img src="https://kh-house.jp/wp-content/themes/kokubu/img/common/imgPinMap02.png" alt="" width="20" height="28">まちかどモデルハウス</li>
+        </ul>
+      </div>
+      <p class="al-shops__count" data-shops-count></p>
+      <ul class="al-shops__list" data-shops-list></ul>
+      <p class="al-center"><button type="button" class="al-more" data-shops-more hidden></button></p>
+      <p class="al-voice__status" data-shops-status hidden></p>
+      <p class="al-center"><a class="al-link" href="https://kh-house.jp/modelhouse/" target="_blank" rel="noopener">すべての店舗・モデルハウスを見る</a></p>
+    </div>
+  </section>
+
   <!-- 来場予約（エリアで変わるのは来場希望場所の選択肢だけ） -->
   <section class="al-sec" id="reserve">
     <div class="al-wrap al-wrap--narrow">
       <p class="al-sec__en">RESERVATION</p>
       <h2 class="al-sec__title">来場予約する</h2>
       <p class="al-sec__lead">モデルハウスで、国分ハウジングの家づくりを体感してください。</p>
+      <!-- 上の注意書き・特典（文は Dashboard のキャンペーン設定から読んで差し替える。読めないときはこの文のまま） -->
+      <div class="al-perk">
+        <p class="al-perk__badge">ご来場予約特典</p>
+        <p class="al-perk__text">最大 <b>20,000円分</b> のギフトカード（Amazonギフトコード）を進呈（条件あり）</p>
+        <button type="button" class="al-perk__btn" data-perk-open>特典進呈条件を見る</button>
+      </div>
+      <p class="al-notice" data-form-notice>時間を指定してじっくりヒアリングをご希望の方や、初めてのご予約で特典をご希望の方は、必ず事前のご予約をお願いいたします。また「来場希望日」 欄で ”翌日” を希望される場合は、”前日18:00まで” にご予約ください。※当日のご予約はご来場希望の店舗へ直接お電話ください。ご予約の皆さまへスムーズなご案内をさせていただくため、ご理解・ご協力のほどお願いいたします。弊社からの、予約の確認をもってご予約の確定とさせていただきます。予めご了承ください。</p>
       <form id="khg-form" class="al-form">
         <p class="al-field">
           <label for="f-shop">来場希望場所<em>必須</em></label>
@@ -229,16 +445,16 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
           </select>
         </p>
         <div class="al-row">
-          <p class="al-field"><label for="f-sei">姓<em>必須</em></label><input id="f-sei" type="text" name="sei" required autocomplete="family-name"></p>
-          <p class="al-field"><label for="f-mei">名<em>必須</em></label><input id="f-mei" type="text" name="mei" required autocomplete="given-name"></p>
+          <p class="al-field"><label for="f-sei">姓<em>必須</em></label><input id="f-sei" type="text" name="sei" placeholder="お名前(姓)をご入力ください。" required autocomplete="family-name"></p>
+          <p class="al-field"><label for="f-mei">名<em>必須</em></label><input id="f-mei" type="text" name="mei" placeholder="お名前(名)をご入力ください。" required autocomplete="given-name"></p>
         </div>
         <div class="al-row">
-          <p class="al-field"><label for="f-seiKana">せい<em>必須</em></label><input id="f-seiKana" type="text" name="seiKana" required></p>
-          <p class="al-field"><label for="f-meiKana">めい<em>必須</em></label><input id="f-meiKana" type="text" name="meiKana" required></p>
+          <p class="al-field"><label for="f-seiKana">せい<em>必須</em></label><input id="f-seiKana" type="text" name="seiKana" placeholder="お名前(せい)をご入力ください。" required></p>
+          <p class="al-field"><label for="f-meiKana">めい<em>必須</em></label><input id="f-meiKana" type="text" name="meiKana" placeholder="お名前(めい)をご入力ください。" required></p>
         </div>
-        <p class="al-field"><label for="f-phone">電話番号<em>必須</em></label><input id="f-phone" type="tel" name="phone" required autocomplete="tel"></p>
-        <p class="al-field"><label for="f-mail">メールアドレス<em>必須</em></label><input id="f-mail" type="email" name="mail" required autocomplete="email"></p>
-        <p class="al-field"><label for="f-line">LINE ID<i>任意</i></label><input id="f-line" type="text" name="line_id"></p>
+        <p class="al-field"><label for="f-phone">電話番号<em>必須</em></label><input id="f-phone" type="tel" name="phone" placeholder="携帯番号(半角数字、-(ハイフン)不要)" required autocomplete="tel"></p>
+        <p class="al-field"><label for="f-mail">メールアドレス<em>必須</em></label><input id="f-mail" type="email" name="mail" placeholder="メールアドレスをご入力ください。" required autocomplete="email"></p>
+        <p class="al-field"><label for="f-line">LINE ID<i>任意</i></label><input id="f-line" type="text" name="line_id" placeholder="LINE IDをご入力ください"></p>
         <p class="al-field">
           <label for="f-age">年齢<em>必須</em></label>
           <select id="f-age" name="age" required>
@@ -251,12 +467,12 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
           </select>
         </p>
         <div class="al-row">
-          <p class="al-field"><label for="f-zip">郵便番号<em>必須</em></label><input id="f-zip" type="text" name="zip" required autocomplete="postal-code" inputmode="numeric"></p>
-          <p class="al-field"><label for="f-pref">都道府県<em>必須</em></label><input id="f-pref" type="text" name="pref" required autocomplete="address-level1"></p>
+          <p class="al-field"><label for="f-zip">郵便番号<em>必須</em></label><input id="f-zip" type="text" name="zip" placeholder="郵便番号(半角数字、-(ハイフン)不要)" required autocomplete="postal-code" inputmode="numeric"></p>
+          <p class="al-field"><label for="f-pref">都道府県<em>必須</em></label><input id="f-pref" type="text" name="pref" placeholder="都道府県をご入力ください。" required autocomplete="address-level1"></p>
         </div>
-        <p class="al-field"><label for="f-city">市区町村<em>必須</em></label><input id="f-city" type="text" name="city" required autocomplete="address-level2"></p>
-        <p class="al-field"><label for="f-town">町名<em>必須</em></label><input id="f-town" type="text" name="town" required></p>
-        <p class="al-field"><label for="f-street">番地<em>必須</em></label><input id="f-street" type="text" name="street" required></p>
+        <p class="al-field"><label for="f-city">市区町村<em>必須</em></label><input id="f-city" type="text" name="city" placeholder="市・区名をご入力ください。" required autocomplete="address-level2"></p>
+        <p class="al-field"><label for="f-town">町名<em>必須</em></label><input id="f-town" type="text" name="town" placeholder="町村名をご入力ください。" required></p>
+        <p class="al-field"><label for="f-street">番地<em>必須</em></label><input id="f-street" type="text" name="street" placeholder="番地・建物名をご入力ください。" required></p>
         <div class="al-row">
           <p class="al-field"><label for="f-date">来場希望日<em>必須</em></label><input id="f-date" type="date" name="date" required></p>
           <p class="al-field">
@@ -305,8 +521,11 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
             <label><input type="checkbox" name="awareness_media" value="その他"> その他</label>
           </span>
         </div>
-        <p class="al-field"><label for="f-question">ご要望・ご質問<i>任意</i></label><textarea id="f-question" name="question" rows="4"></textarea></p>
-        <p class="al-privacy">お客様に入力して頂いた氏名・住所・電話番号・E-mailアドレス等の個人情報は今後、弊社もしくは関係会社において、弊社が出展または主催する展示会・セミナーのご案内、弊社が提供する商品・サービスに関するご案内など各種情報のご提供、及び弊社営業部門からのご連絡などを目的として利用させて頂きます。弊社は、ご提供いただいた個人情報を、法令に基づく命令などを除いて、あらかじめお客様の同意を得ないで第三者に提供することはありません。</p>
+        <p class="al-field"><label for="f-question">ご要望・ご質問<i>任意</i></label><textarea id="f-question" name="question" rows="4" placeholder="その他ご質問やご希望がございましたらご記入ください。"></textarea></p>
+        <div class="al-attention">
+          <p class="al-privacy" data-form-attention>お客様に入力して頂いた氏名・住所・電話番号・E-mailアドレス等の個人情報は今後、弊社もしくは関係会社において、弊社が出展または主催する展示会・セミナーのご案内、弊社が提供する商品・サービスに関するご案内など各種情報のご提供、及び弊社営業部門からのご連絡などを目的として利用させて頂きます。弊社は、ご提供いただいた個人情報を、法令に基づく命令などを除いて、あらかじめお客様の同意を得ないで第三者に提供することはありません。</p>
+          <p class="al-attention__perk">ご来場予約特典の進呈には条件がございます。<button type="button" class="al-textbtn" data-perk-open>特典進呈条件を見る</button></p>
+        </div>
         <p class="al-center"><button type="submit" id="khg-submit" class="al-btn al-btn--cta al-btn--wide">送信する</button></p>
         <p id="khg-error" class="al-error" role="alert" hidden></p>
       </form>
@@ -320,7 +539,45 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
   <p class="al-footer__copy">© KOKUBU HOUSING</p>
 </footer>
 
-<a class="al-float" href="#reserve" data-float>来場予約する</a>
+<!-- 追従バナー（Fit LP の追従ギフトカードを参考。×で閉じられる。ファーストビューを過ぎたら出し、フォームでは隠す） -->
+<div class="al-float" data-float>
+  <a class="al-float__inner" href="#reserve" data-cta="float">
+    <span class="al-float__lead">ご来場予約特典</span>
+    <span class="al-float__amount">最大<b>20,000</b>円分</span>
+    <span class="al-float__name">ギフトカード<br>プレゼント!!</span>
+    <span class="al-float__btn">ご来場予約はこちら</span>
+    <img class="al-float__person" src="https://kh-house.jp/lp/fit/img/woman_basic.webp" alt="" width="250" height="755" loading="lazy">
+  </a>
+  <button type="button" class="al-float__close" data-float-close aria-label="閉じる">×</button>
+</div>
+
+<!-- 特典進呈条件のモーダル（文は Dashboard のキャンペーン設定から読んで差し替える） -->
+<dialog class="al-modal al-modal--small" data-perk-modal aria-labelledby="al-perk-title">
+  <div class="al-modal__inner">
+    <button type="button" class="al-modal__close" data-perk-close aria-label="閉じる">×</button>
+    <p class="al-modal__place">ご来場予約特典</p>
+    <h3 class="al-modal__title" id="al-perk-title">特典進呈条件</h3>
+    <p class="al-perk__conditions" data-perk-text>＜初回来場特典(1万円分)＞
+・初めてのご来場であること(1家族様1回限り)
+・1年以内に弊社施工可能エリアにてマイホームの建築を検討されていること(リフォームを除く)
+・事前来場予約の場合はご来場予約後に担当者からの電話連絡等でご来場日時を確約されていること
+
+＜事前審査申込特典(1万円分)＞
+・事前審査をお申し込みいただくこと
+・事前審査をお申し込み済の場合は審査結果をご提示いただくこと
+・全額自己資金で建築をご予定の方は自己資金証明書をご掲示いただくこと
+
+※他キャンペーンとの併用はできません
+※本キャンペーンは予告なく変更または終了する場合がございます
+※未成年者へ特典進呈はできません
+※建築予定のご本人以外へ特典進呈はできません
+※上記条件を満たすお客様のみAmazonギフトコードをメールにて進呈いたします
+※八代店/佐賀店は特典進呈額が異なります</p>
+    <div class="al-modal__foot">
+      <button type="button" class="al-btn al-btn--cta" data-perk-reserve>来場予約へ進む</button>
+    </div>
+  </div>
+</dialog>
 
 <!-- オーナー様の声のモーダル -->
 <dialog class="al-modal" data-modal aria-labelledby="al-modal-title">

```
