デプロイ手順 v2.2.358　チームサマリーに競合サマリー ＋ 競合サマリーに期間（反響日） ＋ 他社動向の画面を components/competitor へ ＋ 競合サマリーの部品を shared/competitor へ

⚠️ v2.2.357 のあと（v2.2.358 のブランチは v2.2.357 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行。業務ガイド2本（チームサマリー（注文・建売）・競合サマリー） | ① DB `backend/scripts/sql/2026-12-08_update_log_2.2.358.sql` |
| 2 | `competitor_summary`・`competitor_cards`（GET）が `from`・`to`（'YYYY-MM'。反響日の月）で絞れるようになる。POST `competitor` が反響日（`register`）も返す | ② VPS `backend-express`（features/competitorSummary.ts・features/competitor.ts） |
| 3 | POST `competitor` が反響日（`register`）も返す（② に届かないときの予備） | ① PHP `backend/src/handlers/competitor.php` |
| 4 | 競合サマリーに期間（はじめは今の期）。絞り込みバーを顧客DB と同じ操作カードに。チームサマリーの市況情報の下に「競合サマリー」（注文だけ）。`components/header/competitor/` を `components/competitor/` へ移す（他社広告ライブラリ・他社資料・Claudeによる競合分析は中身そのまま）。競合サマリーの表・読み込み・数え方を `shared/competitor/` へ | ① 画面 `frontend` |

- 新しい request は無い（① の許可リスト `express_proxy.php`・`db.php` は直さない）。② の環境変数も足さない。テーブルも変えない。
- ⚠️ 競合サマリーの画面は、はじめに開いたときの期間が「すべて」→「今の期（6月〜翌5月）」に変わる。前の期以前の数を見たいときは開始月を広げる（業務ガイドに書いた）。

## 順序
```
1. GitHub で v2.2.358 を production へマージ（PR。v2.2.357 のあと）
2. ① SQL：2026-12-08_update_log_2.2.358.sql   ← 1回だけ
3. ① PHP：handlers/competitor.php を上げる
4. ② VPS：取り込んで express-api を作り直す
5. ① 画面：ビルドして上げる
```
- ⚠️ 5 を 4 より先にすると、② が期間を知らないので、競合サマリーの期間を変えても数が変わらない（全期間のまま）。4 → 5 の順で。
- 3 は 2・4・5 のどこで上げても止まらない（列が1つ増えるだけ。今までの画面は使わない）。

### 手順2　【① SQL】
```bash
mysql < 2026-12-08_update_log_2.2.358.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SELECT title, updated_by FROM guide_article WHERE title IN ('チームサマリー（注文・建売）', '競合サマリー');
```

### 手順3　【① PHP】
`backend/src/handlers/competitor.php` を ① の `/dashboard/api/gateway/handlers/` に上げる。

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
- `git log` が v2.2.358 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. トークン無しで 401（① を通って ② に届いている）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=competitor_summary&from=2026-06&to=2027-05"
   ```
   401（認証が必要です）ならよい。
2. 「他社動向」→「競合サマリー」：上の操作カードに期間（今の期 2026/06〜2027/05）・営業課・店舗・競合名検索。アドレスに `from` は付かない。
3. 開始月を変えると、アドレスに `from=…&to=…` が付き、いちばん上の行の数が変わる。「今の期に戻す」で戻る。見出しの「競合他社名」を押すと名前の順（アドレスに `sort=name&dir=asc`）。
4. 見出しの2段目（総数・契約・失注・勝率・追客中）が、1段目のブランド（KHG・KH…）の下にそろっている（「競合他社名」の下にずれていない）。
5. 「チームサマリー」（注文）→ 上のリンクの「競合サマリー」：店舗で「KH鹿児島店」を選ぶと、いちばん上の行が「KH鹿児島店全体」。期間の札がチームサマリーの期間。上の期間を変えると数が変わる。
6. 「チームサマリー」（建売）：「競合サマリー」のリンクも枠も無い。
7. 「他社広告ライブラリ」「他社資料」「Claudeによる競合分析」「日報」が今までどおり開く。

## 確かめたこと（ローカル）
- **API（① を通して）`bk/cmp358_api.ts` 17/17**（tsx で `shared/competitor/competitorRules.ts` をそのまま読み込み、予備の式と ② を比べた）：トークン無しで 401・予備（POST competitor）に register（28,063件）・全期間／今の期／KH鹿児島店＋期間／鹿児島営業1課＋前の期／1か月＋勝率の少ない順の5通りで、② の行（379社の数・並び）と総数行が予備の式と一致・今の期の総数（645）が SQL で数えた件数と一致・期間で絞ると全期間（2,056）より少ない・カード（失注・今の期 282件）が一致・カードにお客様名と担当が無い・期間の形が違えば絞らない。
- **画面（Playwright・ポート 3100）`bk/ui358.cjs` 23/23**：競合サマリー（既定は今の期・既定の期間は URL に出さない・総数行が API と一致・操作カード・見出しの並べ替えの印36・見出しの2段目が競合他社名の右から始まる・期間を変えると URL と数・今の期に戻す・並べ替えが URL に出る・失注の数字でカード・URL の期間と店舗で開く・例外なし）、チームサマリー（リンク・親の店舗と期間の数・総数行の名前・期間の札・親の期間を変えると読み直す・並べ替えは URL に出さない・例外なし・建売は出さない）、移した画面（他社資料・他社広告ライブラリ・Claudeによる競合分析・日報）が例外なく開く（`bk/ui358_moved.cjs` で画面も確かめた）。
- 型チェック（画面・②）・PHP の文法（competitor.php）。

## 決めたこと（2026-12-08）
- 期間は反響日の月で絞る（1件の案件を1つの日付で数え、総数・契約・失注・追客中・勝率の関係を崩さない）。
- チームサマリーの上のリンクの名前は「競合サマリー」。
- 競合サマリーの画面の期間の既定は今の期。チームサマリーの中では親の期間。

## 次の版でやること
- テーブル定義書の analysis_report の説明に、読む画面の場所が古いまま（`header/competitor/CompetitorAnalysisReports.tsx` → 今は `components/competitor/`）。次に定義書を直すときにそろえる。
- ① のトークン確認の遅さ（staff.log を毎回読む。既知）。

## 学ぶべき知識（この版の作業から）
### Docker
- `docker ps` の一覧に dashboard のコンテナが無ければ止まっている。Docker Desktop が動いていても、compose のコンテナは別に起こす必要がある（今回は利用者が起動した）。
- ② は nodemon で src の保存のたびに作り直される。② の SQL に列を足したあと、作り直しを待たずに API を叩くと古い SQL のまま答えることがある。
- `docker exec … php -l` で ① の PHP の文法をコンテナの中で確かめる（handlers/competitor.php）。

### Linux
- `git mv フォルダ 新しい場所` はフォルダごと移し、git は「名前の変更」として覚える（履歴が切れない）。移したあとは相対パス（`../../../utils` → `../../utils`）を直す。
- `curl -s -o /dev/null -w "%{http_code}"` で開発サーバーが立っているかを確かめた（200）。
- `grep -r "cs_"` で CSS の接頭辞が他の画面と重なっていないかを先に調べた（重なっていたので `cmp_` にした）。

### Express
- GET の条件は ② で形を確かめてから使う（`from`・`to` は `^\d{4}-\d{2}$` だけ受け、それ以外は絞らない）。
- 画面の予備と ② で「同じ式」を2つ持つときは、テストで両方を同じデータに通して比べる（tsx で画面の .ts をそのまま読み込めた）。
- 新しい条件を足すだけなら request は増やさない（許可リストを直さずに済む）。

### SQL
- 日付が 'YYYY-MM-DD' と 'YYYY/MM/DD' で混ざる列は、`LEFT(REPLACE(col, '-', '/'), 7)` で月にそろえてから比べる。
- 'YYYY/MM' の形の文字列なら、そのまま大小（`BETWEEN '2025/06' AND '2026/05'`）で比べられる。
- 列を足すときは別名（`as register`）を付け、今までの列の並びや名前を変えない（今までの画面が壊れない）。

### React
- 表の部品は「条件は呼ぶ側、読み込みと描画は部品」にすると、全画面（URL と同期）とチームサマリー（親の条件）の両方で使える。選択肢は `onMeta` で呼ぶ側に返す。
- 置いたらすぐ読む部品は、見えるまで置かない（`useInView` が true になってから描く）と、画面を開く速さを落とさない。
- `<th rowSpan={2}>` を共通の部品に置き換えるときは、rowSpan も渡せるようにしないと2段目の見出しが1列ずれる（SortableTh に rowSpan を足した）。

---

## 変更したコード（レビュー用）

### 新しいファイル
#### frontend/src/shared/competitor/competitorApi.ts
```ts
import { RefObject, useCallback, useMemo, useRef } from 'react';
import apiClient from '../../utils/apiClient';
import { usePagedList } from '../hooks/usePagedList';
import { DEFAULT_SORT, cardRecordsOf, filterRows, shopOptions, summaryRowsOf, totalLabelOf, totalsOf } from './competitorRules';
import type { BrandKey, Cell, Summary, SummaryRow } from './competitorRules';

/**
 * 競合サマリーの読み込み（v2.2.358 新規。competitor/CompetitorSummary.tsx から切り出した）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ ② の competitor_summary・competitor_cards（GET）を usePagedList で少しずつ読む。
 * ⚠️ ② に届かないときは、今までの POST の competitor（全件）を1回だけ読み、competitorRules.ts の同じ式で画面で数える（予備）。
 *   ⚠️ 予備の全件は useCompetitorFull で1つ作り、表とカードで使い回す。
 * ⚠️ 条件（CompetitorQuery）の from・to は 'YYYY-MM'（反響日の月）。空は絞らない。
 * ⚠️ 使っている画面：競合サマリー・チームサマリーの競合サマリー
 *
 * @example
 *   const full = useCompetitorFull();
 *   const list = useCompetitorSummary(query, tableRef, full);   // rows・total・meta（totals・sections・shops）・loading・error・onScroll
 * ─────────────────────────────────────────────
 */

export type CompetitorQuery = { section: string; shop: string; from: string; to: string; q: string; sort: string; dir: 'asc' | 'desc' };
export type CompetitorTotals = { name: string; cells: Record<BrandKey, Cell> };
export type CardTarget = { maker: string; title: string; brand: BrandKey; type: 'contract' | 'lose' };

/** 予備：今までの POST の competitor（全件） */
export type FullData = { contract: Summary[]; makers: string[]; shops: Summary[]; sections: string[] };
const loadFull = async (): Promise<FullData> => {
    const res = await apiClient.post('', { request: 'competitor' });
    const d = res.data ?? {};
    return {
        contract: (d.contract ?? []) as Summary[],
        makers: ((d.maker ?? []) as { label: string }[]).map(m => String(m.label)),
        shops: (d.shop ?? []) as Summary[],
        sections: ((d.section ?? []) as { division: string; no: unknown; name: string }[])
            .filter(s => s.division === '注文事業')
            .sort((a, b) => Number(a.no) - Number(b.no))
            .map(s => String(s.name)),
    };
};

/** 予備の全件を読む関数（⚠️ 1回だけ読む。失敗したら次に呼んだときに読み直す） */
export const useCompetitorFull = (): (() => Promise<FullData>) => {
    const ref = useRef<Promise<FullData> | null>(null);
    return useCallback(() => {
        if (!ref.current) ref.current = loadFull().catch(e => { ref.current = null; throw e; });
        return ref.current;
    }, []);
};

/** ② に送る条件（⚠️ 空の条件と既定の並びは出さない。画面の URL にも同じキーで出す） */
export const competitorParams = (c: CompetitorQuery): Record<string, string> => {
    const p: Record<string, string> = {};
    (['section', 'shop', 'from', 'to', 'q'] as const).forEach(k => { if (c[k] !== '') p[k] = c[k]; });
    if (c.sort !== DEFAULT_SORT || c.dir !== 'desc') { p.sort = c.sort; p.dir = c.dir; }
    return p;
};

const filterOfParams = (p: Record<string, string>) => ({ section: p.section ?? '', shop: p.shop ?? '', from: p.from ?? '', to: p.to ?? '' });

/** 競合ごとの行（30件ずつ）。meta は totals（総数行）・sections・shops（選択肢） */
export const useCompetitorSummary = (query: CompetitorQuery, scrollRef: RefObject<HTMLElement | null>, full: () => Promise<FullData>) => {
    const params = useMemo(() => competitorParams(query), [query]);
    const fallback = useCallback(async (p: Record<string, string>) => {
        const d = await full();
        const f = filterOfParams(p);
        const rows = filterRows(d.contract, d.shops, f);
        return {
            rows: summaryRowsOf(rows, d.makers, p.q ?? '', p.sort ?? DEFAULT_SORT, p.dir === 'asc' ? 'asc' : 'desc'),
            meta: { totals: { name: totalLabelOf(f), cells: totalsOf(rows) }, sections: d.sections, shops: shopOptions(d.shops).map(s => s.shop) },
        };
    }, [full]);
    const list = usePagedList<SummaryRow>({ request: 'competitor_summary', params, scrollRef, fallback });
    return {
        ...list,
        totals: list.meta.totals as CompetitorTotals | undefined,
        sections: (list.meta.sections ?? []) as string[],
        shops: (list.meta.shops ?? []) as string[],
    };
};

/** 契約・失注のカード（20件ずつ） */
export const useCompetitorCards = (
    target: CardTarget, filter: Pick<CompetitorQuery, 'section' | 'shop' | 'from' | 'to'>, scrollRef: RefObject<HTMLElement | null>, full: () => Promise<FullData>,
) => {
    const { section, shop, from, to } = filter;
    const params = useMemo(() => {
        const p: Record<string, string> = { brand: target.brand, type: target.type };
        if (target.maker) p.maker = target.maker;
        Object.entries({ section, shop, from, to }).forEach(([k, v]) => { if (v) p[k] = v; });
        return p;
    }, [target, section, shop, from, to]);
    const fallback = useCallback(async (p: Record<string, string>) => {
        const d = await full();
        const rows = filterRows(d.contract, d.shops, filterOfParams(p));
        return { rows: cardRecordsOf(rows, p.maker ?? '', p.brand as BrandKey, p.type === 'contract' ? 'contract' : 'lose'), meta: {} };
    }, [full]);
    return usePagedList<Summary>({ request: 'competitor_cards', params, scrollRef, fallback, pageSize: 20 });
};
```

#### frontend/src/shared/competitor/CompetitorTable.tsx
```tsx
import React, { useEffect, useRef, useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import DataLoading from '../ui/DataLoading';
import SortableTh from '../ui/SortableTh';
import { useOnceStyle } from '../ui/useOnceStyle';
import { BRANDS, METRICS, isBlank } from './competitorRules';
import type { BrandKey, Cell, MetricKey } from './competitorRules';
import { useCompetitorCards, useCompetitorFull, useCompetitorSummary } from './competitorApi';
import type { CardTarget, CompetitorQuery, CompetitorTotals, FullData } from './competitorApi';

/**
 * 競合サマリーの表（v2.2.358 新規。competitor/CompetitorSummary.tsx から切り出した）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 表：先頭列（競合他社名）・見出し2段（ブランド × 総数・契約・失注・勝率・追客中）・総数行を固定。下までスクロールすると続きを読む。
 *   契約（勝因があるとき）・失注の数字を押すと、案件ごとのカード（モーダル）。
 * ⚠️ 読み込みは competitorApi.ts（② の GET。届かなければ POST の全件で画面で数える）。条件（query）は呼ぶ側が持つ。
 *   選択肢（営業課・店舗）と件数は onMeta で呼ぶ側へ渡す（絞り込みバーは呼ぶ側）。
 * ⚠️ 並べ替えは ② で行う（見出しを押すと onSort。同じ列でもう一度押すと逆は呼ぶ側の toggleCompetitorSort）。
 * ⚠️ 数字は「案件数」。1件の案件に競合が複数いると、それぞれの行に数えられる（縦に足しても総数行にならない）。注記も出す。
 * ⚠️ 接頭辞は cmp_（⚠️ cs_ は CampaignSummary・CallStatusSettings が使っている）。useOnceStyle で1回だけ入れる。
 * ⚠️ 高さ：fill なら親の残りを使い切って中だけスクロール（競合サマリーの全画面）。無ければ maxHeight（チームサマリー）。
 * ⚠️ 使っている画面：競合サマリー・チームサマリーの競合サマリー
 *
 * @example
 *   <CompetitorTable query={query} onSort={(key) => setQuery(q => toggleCompetitorSort(q, key))} onMeta={setMeta} fill />
 * ─────────────────────────────────────────────
 */

/** カードに出す項目。⚠️ 値が空のものは行ごと出さない */
type CardField = { key: string; label: string; unit?: string };

/** 勝ちのカード（契約列）の項目 */
const WIN_FIELDS: CardField[] = [
    { key: 'win_reason', label: '勝因' },
    { key: 'price_gap', label: '価格差', unit: '万円' },
    { key: 'sales_person', label: '他社営業' },
];

/** 負けのカード（失注列）の項目。⚠️ `reason_detail` が敗因、`lost_reason_detail` が他決理由 */
const LOSE_FIELDS: CardField[] = [
    { key: 'lost_reason_detail', label: '他決理由' },
    { key: 'reason_detail', label: '敗因' },
    { key: 'price_gap', label: '価格差', unit: '万円' },
    { key: 'sales_person', label: '他社営業' },
    { key: 'countermeasure', label: '今後の対策' },
    { key: 'rival_campaign', label: '他社のキャンペーン' },
];

/** 並べ替えの切り替え（⚠️ 同じ列をもう一度押すと逆。名前は昇順から、数字は多い順から） */
export const toggleCompetitorSort = <Q extends Pick<CompetitorQuery, 'sort' | 'dir'>>(q: Q, key: string): Q => (q.sort === key
    ? { ...q, dir: q.dir === 'asc' ? 'desc' : 'asc' }
    : { ...q, sort: key, dir: key === 'name' ? 'asc' : 'desc' });

export type CompetitorMeta = { total: number; sections: string[]; shops: string[]; totals: CompetitorTotals | undefined };

const CSS = `
.cmp_note { font-size: 11px; color: #6b7280; margin-bottom: 6px; }
.cmp_error { font-size: 13px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; margin-bottom: 8px; }
/* ⚠️ 表。見出しと総数行と先頭列を固定する。fill は flex:1 と min-height:0 で「残りの高さを使い切って中だけスクロール」 */
.cmp_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; }
.cmp_wrap.is_fill { flex: 1 1 auto; min-height: 0; }
.cmp_table { border-collapse: separate; border-spacing: 0; font-size: 12px; min-width: 1500px; width: 100%; text-align: center; }
.cmp_th { position: sticky; top: 0; z-index: 3; background: #f8fafc; height: 30px; border-bottom: 1px solid #e5e7eb; padding: 0 8px;
          font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; }
/* ⚠️ 2段目の見出し。⚠️ top を1段目の高さ（30px）ぶん下げないと重なる */
.cmp_th_sub { top: 30px; height: 26px; font-size: 10px; color: #6b7280; }
.cmp_th_alt { background: #f1f5f9; }
/* ⚠️ 先頭列。横スクロールしても競合他社名が見えるようにする */
.cmp_name_th { left: 0; z-index: 5; border-right: 2px solid #e5e7eb; text-align: left; }
.cmp_name_td { position: sticky; left: 0; z-index: 2; background: #fff; border-right: 2px solid #e5e7eb; text-align: left;
               font-weight: 700; color: #111827; white-space: nowrap; padding: 7px 10px; border-bottom: 1px solid #f1f5f9; }
.cmp_td { border-bottom: 1px solid #f1f5f9; padding: 6px 8px; }
/* ⚠️ ブランドごとに背景を交互にして、35列を見分けやすくする */
.cmp_alt { background: #fafbfc; }
.cmp_row:hover > td { background: #f1f5f9; }
.cmp_sep { border-left: 2px solid #e2e8f0; }
/* ⚠️ 総数行。見出しのすぐ下に固定する。⚠️ top は1段目＋2段目の高さ（30＋26） */
.cmp_total_row > td { position: sticky; top: 56px; z-index: 2; background: #f1f5f9; border-bottom: 2px solid #cbd5e1; font-weight: 700; }
.cmp_total_row > .cmp_name_td { z-index: 4; background: #f1f5f9; }
/* ⚠️ 数字は1色（濃いグレー）にそろえる */
.cmp_num { font-variant-numeric: tabular-nums; font-weight: 700; font-size: 13px; color: #334155; }
.cmp_num small { font-size: 10px; font-weight: 600; margin-left: 1px; color: #64748b; }
.cmp_zero { color: #cbd5e1; font-variant-numeric: tabular-nums; }
/* ⚠️ 押せることは下線で示す。失注は点線の色だけ少し変える */
.cmp_click { background: none; border: none; padding: 0; cursor: pointer; text-decoration: underline dotted #94a3b8; text-underline-offset: 3px; }
.cmp_click:hover { text-decoration: underline solid #334155; }
.cmp_click.is_lose { text-decoration-color: #c08497; }
/* 勝率：数字の下に細い棒 */
.cmp_rate { display: inline-flex; flex-direction: column; align-items: center; gap: 2px; min-width: 38px; }
.cmp_bar_track { display: block; width: 36px; height: 3px; border-radius: 2px; background: #e2e8f0; overflow: hidden; }
.cmp_bar_fill { display: block; height: 100%; background: #64748b; }
.cmp_empty { color: #9ca3af; font-size: 12px; }
.cmp_more { color: #94a3b8; font-size: 11px; padding: 8px; text-align: center; }
/* カードのグリッド */
.cmp_cards { display: grid; gap: 10px; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
.cmp_card { border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; background: #fff; }
/* ⚠️ カードの中の文字は少しくすませる（自由記述のほうが目立たないように）。⚠️ これ以上薄くしないこと */
.cmp_meta { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.cmp_chip { font-size: 10px; color: #6b7280; background: #f5f6f8; border-radius: 999px; padding: 2px 8px; white-space: nowrap; }
.cmp_field { margin-bottom: 6px; }
.cmp_field_label { font-size: 10px; color: #8b95a1; font-weight: 700; }
.cmp_field_value { font-size: 12px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; color: #4b5563; }
`;

type Props = {
    query: CompetitorQuery;
    onSort: (key: string) => void;
    /** 選択肢・件数・総数行を呼ぶ側へ（最初のページが届くたび） */
    onMeta?: (meta: CompetitorMeta) => void;
    /** 親の残りの高さを使い切る（全画面）。⚠️ 親は flex の縦並び */
    fill?: boolean;
    /** fill でないときの高さの上限（px） */
    maxHeight?: number;
};

const CompetitorTable: React.FC<Props> = ({ query, onSort, onMeta, fill = false, maxHeight = 560 }) => {
    useOnceStyle('competitor-table', CSS);
    const full = useCompetitorFull();
    const tableRef = useRef<HTMLDivElement>(null);
    const { rows, total, totals, sections, shops, loading, error, onScroll } = useCompetitorSummary(query, tableRef, full);
    const [card, setCard] = useState<CardTarget | null>(null);

    const latestOnMeta = useRef(onMeta);
    latestOnMeta.current = onMeta;
    useEffect(() => {
        if (totals) latestOnMeta.current?.({ total, sections, shops, totals });
    }, [total, sections, shops, totals]);

    const mark = (key: string) => (query.sort === key ? (query.dir === 'asc' ? '▲' : '▼') : '');

    /** 数字のセル。⚠️ 押せるのは中身があるときだけ（契約は勝因が入っている案件があるとき・失注は1件以上）。押せるセルは点線の下線 */
    const countCell = (c: Cell, metric: Exclude<MetricKey, 'rate'>, maker: string, title: string, brand: BrandKey) => {
        const count = c[metric];
        if (count === 0) return <span className="cmp_zero">0</span>;
        const clickable = (metric === 'contract' && c.contractWithReason > 0) || metric === 'lose';
        if (!clickable) return <span className="cmp_num">{count}</span>;
        const type = metric === 'contract' ? 'contract' : 'lose';
        return (
            <button
                type="button"
                className={`cmp_num cmp_click ${type === 'lose' ? 'is_lose' : ''}`}
                title={type === 'contract' ? `クリックで勝因を表示（${c.contractWithReason}件）` : 'クリックで敗因を表示'}
                onClick={() => setCard({ maker, title: `${title} ${type === 'contract' ? '契約一覧' : '失注一覧'}`, brand, type })}
            >
                {count}
            </button>
        );
    };

    /** 勝率のセル。⚠️ 分母（契約＋失注）が0なら ―。⚠️ 色ではなく下の細い棒で高さを見せる */
    const rateCell = (c: Cell) => (c.rate === null
        ? <span className="cmp_zero">―</span>
        : (
            <span className="cmp_rate" title={`契約 ${c.contract} ÷（契約 ${c.contract}＋失注 ${c.lose}）`}>
                <span className="cmp_num">{c.rate}<small>%</small></span>
                <span className="cmp_bar_track"><span className="cmp_bar_fill" style={{ width: `${c.rate}%` }} /></span>
            </span>
        ));

    /** 1社（または総数行）の、ブランドごとの5列 */
    const brandCells = (cells: Record<BrandKey, Cell>, maker: string, title: string) => BRANDS.map((b, bi) => {
        const c = cells[b.key];
        const group = bi % 2 === 1 ? 'cmp_alt' : '';
        return (
            <React.Fragment key={b.key}>
                <td className={`cmp_td cmp_sep ${group}`}>{countCell(c, 'total', maker, title, b.key)}</td>
                <td className={`cmp_td ${group}`}>{countCell(c, 'contract', maker, title, b.key)}</td>
                <td className={`cmp_td ${group}`}>{countCell(c, 'lose', maker, title, b.key)}</td>
                <td className={`cmp_td ${group}`}>{rateCell(c)}</td>
                <td className={`cmp_td ${group}`}>{countCell(c, 'follow', maker, title, b.key)}</td>
            </React.Fragment>
        );
    });

    /** ⚠️ 列の総数（「該当なし」・読み込み中の colSpan） */
    const columnCount = 1 + BRANDS.length * METRICS.length;

    return (
        <>
            {/* ⚠️ 縦に足しても総数行にならない理由を必ず出す */}
            <div className="cmp_note">
                ※ 1件の案件に競合が複数いる場合、それぞれの行に数えられます（各行の合計は総数と一致しません）。期間は反響日の月で絞ります。
                <b>見出しを押すと並べ替え・契約・失注の数字はクリックできます</b>
            </div>
            {error !== '' && <div className="cmp_error" role="alert">{error}</div>}
            <div className={`cmp_wrap${fill ? ' is_fill' : ''}`} style={fill ? undefined : { maxHeight: `${maxHeight}px` }} ref={tableRef} onScroll={onScroll}>
                <table className="cmp_table">
                    <thead>
                        <tr>
                            <SortableTh label="競合他社名" mark={mark('name')} onClick={() => onSort('name')} className="cmp_th cmp_name_th" rowSpan={2} />
                            {BRANDS.map((b, bi) => (
                                <th key={b.key} colSpan={METRICS.length} className={`cmp_th cmp_sep ${bi % 2 === 1 ? 'cmp_th_alt' : ''}`}>{b.label}</th>
                            ))}
                        </tr>
                        <tr>
                            {BRANDS.map((b, bi) => METRICS.map((m, mi) => {
                                const key = `${b.key}.${m.key}`;
                                return (
                                    <SortableTh key={key} label={m.label} mark={mark(key)} onClick={() => onSort(key)}
                                        className={`cmp_th cmp_th_sub ${mi === 0 ? 'cmp_sep' : ''} ${bi % 2 === 1 ? 'cmp_th_alt' : ''}`}
                                        title={m.key === 'rate' ? '勝率 ＝ 契約 ÷（契約＋失注）。クリックで並べ替え' : undefined} />
                                );
                            }))}
                        </tr>
                    </thead>
                    <tbody>
                        {totals && (
                            <tr className="cmp_total_row">
                                <td className="cmp_name_td">{totals.name}</td>
                                {brandCells(totals.cells, '', totals.name)}
                            </tr>
                        )}
                        {rows.map((row, index) => (
                            <tr className="cmp_row" key={`${row.name}-${index}`}>
                                <td className="cmp_name_td">{row.name}</td>
                                {brandCells(row.cells, row.name, row.name)}
                            </tr>
                        ))}
                        {!loading && rows.length === 0 && error === '' && (
                            <tr><td className="cmp_td cmp_empty py-4" colSpan={columnCount}>該当するデータがありません</td></tr>
                        )}
                        {loading && <DataLoading variant="row" colSpan={columnCount} />}
                    </tbody>
                </table>
            </div>

            {card && (
                <CardsModal target={card} query={query} full={full} onClose={() => setCard(null)} />
            )}
        </>
    );
};

/**
 * 案件ごとのカード（契約・失注の数字を押したとき）。② の competitor_cards（GET）で20件ずつ、下までスクロールすると続きを読む。
 * ⚠️ 担当店舗と反響媒体は勝ち・負けの両方で、自由記述の上に出す。⚠️ お客様名と担当営業は出さない（② も返さない）。
 */
const CardsModal: React.FC<{ target: CardTarget; query: CompetitorQuery; full: () => Promise<FullData>; onClose: () => void }> = ({ target, query, full, onClose }) => {
    const fields = target.type === 'contract' ? WIN_FIELDS : LOSE_FIELDS;
    const bodyRef = useRef<HTMLDivElement>(null);
    const { rows, total, loading, error, hasMore, onScroll } = useCompetitorCards(target, query, bodyRef, full);

    return (
        <Modal show onHide={onClose} size="xl" centered scrollable>
            <Modal.Header closeButton className="border-bottom-0 pb-0">
                <Modal.Title style={{ fontSize: '15px', fontWeight: 700, color: '#565f6b' }}>
                    {target.title}
                    <span className="ms-2" style={{ fontSize: '12px', fontWeight: 400, color: '#8b95a1' }}>{total}件</span>
                </Modal.Title>
            </Modal.Header>
            {/* ⚠️ スクロールを見張るので、この枠に ref を付ける（Modal の scrollable は外側の枠） */}
            <div className="modal-body" ref={bodyRef} onScroll={onScroll} style={{ maxHeight: '75vh', overflowY: 'auto' }}>
                {error !== '' && <div className="cmp_error" role="alert">{error}</div>}
                {!loading && rows.length === 0 && error === '' ? (
                    <div className="cmp_empty py-3">データがありません</div>
                ) : (
                    <div className="cmp_cards">
                        {rows.map((record, index) => {
                            const filled = fields.filter(f => !isBlank(record[f.key]));
                            return (
                                <div className="cmp_card" key={`${record.id}-${index}`}>
                                    <div className="cmp_meta">
                                        <span className="cmp_chip">
                                            <i className="fa-solid fa-shop me-1" aria-hidden="true" />
                                            {record.shop || '店舗未設定'}
                                        </span>
                                        <span className="cmp_chip">
                                            <i className="fa-solid fa-bullhorn me-1" aria-hidden="true" />
                                            {isBlank(record.medium) ? '媒体未設定' : record.medium}
                                        </span>
                                    </div>
                                    {filled.length === 0 ? (
                                        <div className="cmp_empty">まだ入力されていません</div>
                                    ) : filled.map(f => (
                                        <div className="cmp_field" key={f.key}>
                                            <div className="cmp_field_label">{f.label}</div>
                                            <div className="cmp_field_value">{record[f.key]}{f.unit ?? ''}</div>
                                        </div>
                                    ))}
                                </div>
                            );
                        })}
                    </div>
                )}
                {loading && <div className="cmp_more">読み込み中…</div>}
                {!loading && hasMore && <div className="cmp_more">下までスクロールすると続きを表示します</div>}
            </div>
        </Modal>
    );
};

export default CompetitorTable;
```

#### frontend/src/components/competitor/CompetitorSummary.tsx（移して書き直した。全体）
```tsx
import React, { useEffect, useMemo, useState } from 'react';
import { useListUrlSync } from '../database/listUrl';
import ControlCard from '../../shared/ui/ControlCard';
import MonthRangeSelect from '../../shared/ui/MonthRangeSelect';
import { fiscalRange, fiscalYearOf, isMonthKey, monthsBetween } from '../../shared/period/fiscal';
import { DEFAULT_SORT, SORT_KEYS } from '../../shared/competitor/competitorRules';
import { competitorParams } from '../../shared/competitor/competitorApi';
import type { CompetitorQuery } from '../../shared/competitor/competitorApi';
import CompetitorTable, { toggleCompetitorSort } from '../../shared/competitor/CompetitorTable';
import type { CompetitorMeta } from '../../shared/competitor/CompetitorTable';

/**
 * 競合サマリー（ヘッダー → 他社動向 → 競合サマリー）。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ **全画面と「左上の閉じるボタン」は Header.tsx の `isFullscreenMenu` が面倒を見る。** ⚠️ ここに閉じるボタンを実装しないこと。
 * ⚠️⚠️ **Modal.Body は p-0 かつ overflow: hidden**（Header.tsx）。余白はこちらで持ち、**表だけがスクロールする**形にする
 *   （`height: 100%` と `min-height: 0` を外すと、表が画面外へ出て見えなくなる）。
 *
 * v2.2.330 速く・軽くした（② の competitor_summary・competitor_cards を GET で少しずつ。② に届かなければ POST の全件で画面で数える）。
 * v2.2.358 components/header/competitor/ から components/competitor/ へ移した。表・読み込み・数え方は shared/competitor/ へ
 *   （チームサマリーの「競合サマリー」と同じ部品）。
 *   ・期間（反響日の月）を足した。既定は今の期（6月〜5月）。⚠️ チームサマリーの中では親の期間を使う（あちらは TeamSummary.tsx）
 *   ・絞り込みバーは顧客DB と同じ操作カード（shared/ui/ControlCard・MonthRangeSelect）
 *   ・条件（営業課・店舗・期間・競合名・並べ替え）は URL（/competitorSummary?…）にも出し、URL の条件で開く（キーは ② に送るキーと同じ。既定は出さない）
 *
 * ⚠️⚠️ **数字は「案件数」であって「延べ数」ではない。** 1件の案件に競合が複数いると、それぞれの行に数えられる。
 * ─────────────────────────────────────────────
 */

/** 今の期と、期間の選択肢（3期前の6月〜今の期の5月） */
const termOf = () => {
    const now = new Date();
    const year = fiscalYearOf(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
    const term = fiscalRange(year);
    return { term, months: monthsBetween(fiscalRange(year - 3).start, term.end) };
};

const PAGE_CSS = `
.csp_wrap { font-size: 13px; color: #1f2937; height: 100%; display: flex; flex-direction: column; padding: 16px 32px 20px; box-sizing: border-box; }
.csp_wrap .rk_bar { margin-bottom: 10px; }
`;

const CompetitorSummary: React.FC = () => {
    const [{ term, months }] = useState(termOf);
    /** 開いたときの URL の条件（⚠️ state の初期値にだけ使う） */
    const [query, setQuery] = useState<CompetitorQuery>(() => {
        const sp = new URLSearchParams(window.location.search);
        const url = (key: string) => sp.get(key) ?? '';
        const month = (key: string, def: string) => (isMonthKey(url(key)) && months.includes(url(key)) ? url(key) : def);
        const from = month('from', term.start);
        const to = month('to', term.end);
        return {
            section: url('section'),
            shop: url('shop'),
            from: from <= to ? from : to,
            to: from <= to ? to : from,
            q: url('q'),
            sort: SORT_KEYS.includes(url('sort')) ? url('sort') : DEFAULT_SORT,
            dir: url('dir') === 'asc' ? 'asc' : 'desc',
        };
    });
    /** 競合名の入力欄（⚠️ 打ち終わって 300ms たってから query に移す。1文字ごとに読みにいかない） */
    const [searchInput, setSearchInput] = useState(query.q);
    useEffect(() => {
        const timer = window.setTimeout(() => setQuery(c => (c.q === searchInput ? c : { ...c, q: searchInput })), 300);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    /** URL（⚠️ 既定の期間は出さない） */
    const urlParams = useMemo(() => {
        const p = competitorParams(query);
        if (query.from === term.start && query.to === term.end) { delete p.from; delete p.to; }
        return p;
    }, [query, term]);
    useListUrlSync(urlParams, 1, 20, []);

    const [meta, setMeta] = useState<CompetitorMeta | null>(null);
    // ⚠️ URL から開いた課・店舗が選択肢に無いとき（古いアドレス・打ち間違い）は外す
    useEffect(() => {
        if (!meta) return;
        setQuery(c => {
            const section = c.section && !meta.sections.includes(c.section) ? '' : c.section;
            const shop = c.shop && !meta.shops.includes(c.shop) ? '' : c.shop;
            return section === c.section && shop === c.shop ? c : { ...c, section, shop };
        });
    }, [meta]);

    const isTerm = query.from === term.start && query.to === term.end;

    return (
        <div className="csp_wrap">
            <style>{PAGE_CSS}</style>
            <ControlCard>
                <MonthRangeSelect months={months} start={query.from} end={query.to} onChange={(from, to) => setQuery(c => ({ ...c, from, to }))} />
                {!isTerm && (
                    <button type="button" className="rk_btn rk_btn_ghost m-1" onClick={() => setQuery(c => ({ ...c, from: term.start, to: term.end }))}>今の期に戻す</button>
                )}
                <div className="m-1">
                    <select className="target" aria-label="営業課" value={query.section} onChange={(e) => setQuery(c => ({ ...c, section: e.target.value }))}>
                        <option value="">全課を表示</option>
                        {(meta?.sections ?? []).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                <div className="m-1">
                    <select className="target" aria-label="店舗" value={query.shop} onChange={(e) => setQuery(c => ({ ...c, shop: e.target.value }))}>
                        <option value="">全店舗を表示</option>
                        {(meta?.shops ?? []).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                <div className="m-1">
                    <input className="target" aria-label="競合名検索" placeholder="競合名で検索" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
                </div>
                <span className="sc_note">該当 {meta?.total ?? 0} 件</span>
            </ControlCard>
            <CompetitorTable query={query} onSort={(key) => setQuery(c => toggleCompetitorSort(c, key))} onMeta={setMeta} fill />
        </div>
    );
};

export default CompetitorSummary;
```

### 直したところ（差分）
`components/header/competitor/` の7つのファイルは `components/competitor/` へ移した（git mv）。`competitorRules.ts` はさらに `shared/competitor/` へ移した。

```diff
diff --git a/backend-express/src/features/competitor.ts b/backend-express/src/features/competitor.ts
index 7c8dc1ee6..f60f28451 100644
--- a/backend-express/src/features/competitor.ts
+++ b/backend-express/src/features/competitor.ts
@@ -81,6 +81,7 @@ const CONTRACT_SQL = `
     COALESCE(step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR, '') as screening,
     COALESCE(status, '') as status,
     COALESCE(rank_period, '') as rank_period,
+    COALESCE(step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99, '') as register, -- v2.2.358 反響日（競合サマリーの予備で期間を絞る。① competitor.php にも同じ行）
     COALESCE(customer_contacts_name, '') as customer,
     COALESCE(competitor_win_reason, '') as win_reason,
     COALESCE(competitor_price_gap, '') as price_gap,
diff --git a/backend-express/src/features/competitorSummary.ts b/backend-express/src/features/competitorSummary.ts
index 001de3569..fdcfca852 100644
--- a/backend-express/src/features/competitorSummary.ts
+++ b/backend-express/src/features/competitorSummary.ts
@@ -2,15 +2,16 @@ import type { RowDataPacket } from 'mysql2/promise';
 import { query } from '../db/pool';
 
 /**
- * 競合サマリー（header/competitor/CompetitorSummary.tsx）を少しずつ読む（v2.2.330。GET・② だけ）。
+ * 競合サマリー（components/competitor/CompetitorSummary.tsx）とチームサマリーの競合情報を少しずつ読む（v2.2.330。GET・② だけ）。
  *
  * ─────────────────────────────────────────────
  *   competitor_summary … 競合ごとの行を30件ずつ（総数・契約・失注・勝率・追客中 × KHG と6ブランド）。
  *                        最初のページ（offset 0）だけ、総数行・営業課・店舗の選択肢も付ける
  *   competitor_cards   … 契約・失注の数字を押したときのカードを20件ずつ（勝因・敗因など。⚠️ お客様名・担当は送らない）
- * 引数：section・shop・q（競合名の検索）・sort（'name' か '<ブランド>.<指標>'）・dir・offset・limit
- *       カードは maker（空なら総数行）・brand・type（contract / lose）・section・shop・offset・limit
- * ⚠️⚠️ 数え方は画面の予備（frontend/src/components/header/competitor/competitorRules.ts）と**同じ式**。片方だけ直さないこと。
+ * 引数：section・shop・from・to（'YYYY-MM'。反響日の月。v2.2.358〜）・q（競合名の検索）・sort（'name' か '<ブランド>.<指標>'）・dir・offset・limit
+ *       カードは maker（空なら総数行）・brand・type（contract / lose）・section・shop・from・to・offset・limit
+ * ⚠️⚠️ 数え方は画面の予備（frontend/src/shared/competitor/competitorRules.ts）と**同じ式**。片方だけ直さないこと。
+ * ⚠️ v2.2.358 期間は反響日の月で絞る（1件の案件を1つの日付で数え、総数・契約・失注・追客中・勝率の関係を崩さないため。2026-12-08 の指示）。
  * ⚠️ 顧客は競合か失注先が入っている人だけを読む（どちらも空の人はどの数にも入らない）。⚠️ 並びは今までの competitor と同じ（並べ替えない）
  * ⚠️ 予備は今までの POST の competitor（features/competitor.ts。① にも competitor.php がある）。
  * ⚠️ 絞り込みのキーに category を使わない（本文の category はゲートウェイの鍵に入る）。
@@ -93,16 +94,27 @@ const cellOf = (l: Lists): Cell => {
   };
 };
 
-export type Filter = { section?: string; shop?: string };
+/** 絞り込み。⚠️ v2.2.358 from・to（'YYYY-MM'）は反響日の月で絞る（空なら絞らない） */
+export type Filter = { section?: string; shop?: string; from?: string; to?: string };
 
 /** 店舗の選択肢（⚠️ 未設定・全店舗の行は除く）。⚠️ 営業課での絞り込みもこの店舗で行う */
 export const shopOptions = (shops: Summary[]): Summary[] =>
   shops.filter(s => !String(s.shop ?? '').includes('未設定') && !String(s.shop ?? '').includes('全店舗'));
 
-/** 営業課・店舗で絞る */
+/** 日付の月（'YYYY/MM'）。⚠️ DB の日付は 'YYYY-MM-DD' と 'YYYY/MM/DD' が混ざる */
+const monthOf = (date: string | undefined): string => String(date ?? '').replace(/-/g, '/').slice(0, 7);
+
+/** 営業課・店舗・期間（反響日の月）で絞る */
 export const filterRows = (rows: Summary[], shops: Summary[], f: Filter): Summary[] => {
   const sectionShops = f.section ? shopOptions(shops).filter(s => s.section === f.section).map(s => s.shop) : [];
-  return rows.filter(d => (!f.shop || d.shop === f.shop) && (!f.section || sectionShops.includes(d.shop)));
+  const from = f.from ? monthOf(f.from) : '';
+  const to = f.to ? monthOf(f.to) : '';
+  const inPeriod = (d: Summary) => {
+    if (!from && !to) return true;
+    const m = monthOf(d.register);
+    return m.length === 7 && (!from || m >= from) && (!to || m <= to);
+  };
+  return rows.filter(d => (!f.shop || d.shop === f.shop) && (!f.section || sectionShops.includes(d.shop)) && inPeriod(d));
 };
 
 const byBrand = (rows: Summary[]): Record<BrandKey, Summary[]> =>
@@ -217,6 +229,7 @@ const CUSTOMER_SQL = `
     COALESCE(customized_input_01JRF9CZSW65A151WR30NA4PB3, '') as lost_reason_detail,
     COALESCE(sales_promotion_name, '') as medium,
     COALESCE(status, '') as status,
+    COALESCE(step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99, '') as register,
     COALESCE(competitor_win_reason, '') as win_reason,
     COALESCE(competitor_price_gap, '') as price_gap,
     COALESCE(competitor_sales_person, '') as sales_person,
@@ -239,7 +252,9 @@ const pageArgs = (body: Body, def: number): { offset: number; limit: number } =>
     limit: Number.isFinite(limit) && limit > 0 ? Math.min(limit, 200) : def,
   };
 };
-const filterOf = (body: Body): Filter => ({ section: text(body.section), shop: text(body.shop) });
+/** 'YYYY-MM' だけ受ける（それ以外は絞らない） */
+const monthArg = (v: unknown): string => (/^\d{4}-\d{2}$/.test(text(v)) ? text(v) : '');
+const filterOf = (body: Body): Filter => ({ section: text(body.section), shop: text(body.shop), from: monthArg(body.from), to: monthArg(body.to) });
 
 const load = async () => {
   const [shops, customers] = await Promise.all([query<DynamicRow>(SHOP_SQL), query<DynamicRow>(CUSTOMER_SQL)]);
diff --git a/backend/scripts/guide/articles/common/screen-115.md b/backend/scripts/guide/articles/common/screen-115.md
index 8ab06b06e..edf7b562e 100644
--- a/backend/scripts/guide/articles/common/screen-115.md
+++ b/backend/scripts/guide/articles/common/screen-115.md
@@ -2,7 +2,7 @@
 title: チームサマリー（注文・建売）
 section: 画面の使い方
 sort: 115
-summary: 課・店舗・期間を選んで、販促媒体ごと・キャンペーンごと・月ごと・担当者ごとの歩留まり、反響MAP、商圏の市況情報、Meta 広告の成果、お客様のペルソナ（年代・総予算・年収・重視項目）ごとの歩留まりを1画面で見る。
+summary: 課・店舗・期間を選んで、販促媒体ごと・キャンペーンごと・月ごと・担当者ごとの歩留まり、反響MAP、商圏の市況情報、競合サマリー（注文）、Meta 広告の成果、お客様のペルソナ（年代・総予算・年収・重視項目）ごとの歩留まりを1画面で見る。
 ---
 左のメニュー「チームサマリー」（注文営業・建売営業）。課・店舗のチームの成績を、1つの画面でまとめて見るための画面です。
 
@@ -19,7 +19,7 @@ summary: 課・店舗・期間を選んで、販促媒体ごと・キャンペ
 
 ## 画面の動かし方
 - 上のタイトル・選択・部品のボタンは動きません。その下の表やグラフだけがスクロールします
-- 部品のボタン（販促媒体ごと・月ごとの実績と達成率・キャンペーンごと・担当者ごと・反響MAP・市況情報・Meta 広告・顧客ペルソナ）を押すと、その部品へ移ります
+- 部品のボタン（販促媒体ごと・月ごとの実績と達成率・キャンペーンごと・担当者ごと・反響MAP・市況情報・競合サマリー・Meta 広告・顧客ペルソナ）を押すと、その部品へ移ります。競合サマリーは注文営業だけです
 - 今見ている部品のボタンは青くなります
 
 ## 表の並べ替え
@@ -105,8 +105,19 @@ summary: 課・店舗・期間を選んで、販促媒体ごと・キャンペ
 
 > 要確認：商圏（どの店舗がどの市町村を受け持つか）は、反響を店舗に振り分ける決まりと同じものを登録しています。違うと思うときは、システムの担当者に伝えてください。
 
+## 競合サマリー（注文営業。2026年12月から）
+市況情報の下に、選んだ課・店舗のお客様について、競合した会社ごとの総数・契約・失注・勝率・追客中が出ます。表は[[競合サマリー]]の画面と同じもので、数え方も同じです。
+- 課・店舗・期間は上で選んだものをそのまま使います。期間は**反響日**の月で絞ります（1人のお客様を反響日の1つの日付で数えるので、総数・契約・失注・勝率の関係がくずれません）
+- 見出しを押すと並べ替えます。点線の下線の数字（契約・失注）を押すと、勝因・敗因のカードが出ます
+- 表を下までスクロールすると、続きの会社が出ます
+- スクロールして見えたときに初めて読み込みます
+
+> 注意：上の表（販促媒体ごとなど）は実績日起算、この表は反響日の月で絞ります。同じ期間でも、数える人がそろわないことがあります。
+
+> 注意：競合の記録は注文営業のお客様にしか無いため、建売営業では出ません。
+
 ## Meta 広告（2026年12月から）
-市況情報の下に、選んだ課・店舗・期間の Meta 広告（Facebook・Instagram）の成果が広告ごとに出ます。表は[[アクセス解析]]で流入元の「meta」を押したときと同じものです。
+競合サマリーの下に（建売営業は市況情報の下に）、選んだ課・店舗・期間の Meta 広告（Facebook・Instagram）の成果が広告ごとに出ます。表は[[アクセス解析]]で流入元の「meta」を押したときと同じものです。
 - 上に合計（費用・表示・クリック・CTR・CV・CPA）、下に広告ごとの表が出ます。見出しを押すと並べ替えます（CPA は、はじめに押すと安い順）
 - 期間は上で選んだ開始月の1日から終了月の末日までです（今日より先は今日まで）
 - 店舗との結び付けは、広告セットの名前に店舗名が入っているかで見ます。たとえば「KH加世田店」なら、名前に「加世田店」か「【加世田】」が入った広告セットです。「鹿児島店_加世田店」のように2つの店舗名が入った広告セットは、両方の店舗に入ります
@@ -158,6 +169,7 @@ summary: 課・店舗・期間を選んで、販促媒体ごと・キャンペ
 ## 関係する記事
 - [[反響MAP]]
 - [[マーケット情報]]
+- [[競合サマリー]]
 - [[アクセス解析]]
 - [[全社報告用フォーマット]]
 - [[顧客DB]]
diff --git a/backend/scripts/guide/articles/order/screen-120.md b/backend/scripts/guide/articles/order/screen-120.md
index 3d9a52d8e..908f29d77 100644
--- a/backend/scripts/guide/articles/order/screen-120.md
+++ b/backend/scripts/guide/articles/order/screen-120.md
@@ -23,6 +23,7 @@ summary: 競合した会社ごとに、どれだけ競合し、何件勝って
 > 注意：勝率は、契約と失注の数が少ないと大きく動きます。数件のときは、勝率だけで判断しないでください。
 
 ## 絞り込みと並べ替え
+- 上の**期間**（開始月〜終了月）で、反響日がその期間のお客様だけを数えます。はじめは今の期（6月〜翌5月）です。「今の期に戻す」で戻ります（2026年12月から。以前は期間を選べず、すべての期間でした）
 - 上の「営業課」「店舗」で絞れます。いちばん上の行の名前も「○○全体」に変わります
 - 「競合名検索」に会社名の一部を入れると、その会社だけが出ます
 - 表の見出し（会社名・総数・契約・失注・勝率・追客中）を押すと、その順に並べ替えます。もう一度押すと逆の順になります。並べている見出しには ▲（少ない順）▼（多い順）が付きます
@@ -30,6 +31,8 @@ summary: 競合した会社ごとに、どれだけ競合し、何件勝って
 
 > 注意：勝率が「―」の会社は、どちらの順でも最後に並びます。
 
+> 注意：期間は反響日で絞ります。契約した月・失注した月ではありません。たとえば今の期を選ぶと、前の期に反響があって今の期に契約したお客様は入りません。前の期からのお客様も見たいときは、開始月を前に広げてください。
+
 ## たくさんの会社を見るとき
 表ははじめに30社だけ出ます。表を下までスクロールすると、続きの30社が出ます（2026年12月から。以前の「前へ・次へ」のボタンはなくなりました）。
 
@@ -43,8 +46,12 @@ summary: 競合した会社ごとに、どれだけ競合し、何件勝って
 > 注意：勝因・敗因は、契約や失注のときに顧客情報に入れたものです。入れ方は [[契約したら（注文営業）]]・[[失注したら]] を見てください。
 
 ## 画面のアドレス
-営業課・店舗・競合名・並べ替えを変えると、ブラウザのアドレスの末尾に付きます。再読み込み（F5）をしても同じ条件のまま開きます。アドレスをコピーして送ると、相手も同じ条件で開けます。
+期間・営業課・店舗・競合名・並べ替えを変えると、ブラウザのアドレスの末尾に付きます（期間が今の期のときは付きません）。再読み込み（F5）をしても同じ条件のまま開きます。アドレスをコピーして送ると、相手も同じ条件で開けます。
+
+## チームサマリーでも見られます
+[[チームサマリー（注文・建売）]]の「競合サマリー」に同じ表が出ます。そちらは、チームサマリーの上で選んだ課・店舗・期間で数えます（2026年12月から）。
 
 ## 関係する記事
+- [[チームサマリー（注文・建売）]]
 - [[失注したら]]
 - [[契約したら（注文営業）]]
diff --git a/backend/src/handlers/competitor.php b/backend/src/handlers/competitor.php
index 26af67a6b..60c6c1279 100644
--- a/backend/src/handlers/competitor.php
+++ b/backend/src/handlers/competitor.php
@@ -39,6 +39,8 @@ $sql_contract = "SELECT
     COALESCE(step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR, '') as screening,
     COALESCE(status, '') as status,
     COALESCE(rank_period, '') as rank_period,
+    -- v2.2.358 反響日（競合サマリーの予備で期間を絞る。② features/competitor.ts にも同じ行）
+    COALESCE(step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99, '') as register,
     -- ⚠️ 2026-09-18 に追加。契約列・失注列のモーダル（案件ごとのカード）で使う。
     -- ⚠️⚠️ **master_data にこれらの列が無いと Unknown column で画面が開かない。**
     --   ⚠️ v2.2.136 の 2026-09-17_master_data_win_lose.sql を先に流すこと。
diff --git a/frontend/src/components/DailyAction.tsx b/frontend/src/components/DailyAction.tsx
index e4da12e2e..ca80cfb41 100644
--- a/frontend/src/components/DailyAction.tsx
+++ b/frontend/src/components/DailyAction.tsx
@@ -7,7 +7,7 @@ import { useIsSp } from '../utils/isSp';
 // ⚠️ 店舗名 → ブランド色。⚠️ **対応表はあちらに持たせたまま使う**（brandColor を参照）
 import { setStyleClass } from '../utils/setStyleClass';
 // ⚠️ v2.2.165: 「最新の他社分析 〇件」。⚠️ 数え方は月次日報と共用（countRecentReports）
-import CompetitorAnalysisReports, { countRecentReports, RECENT_DAYS } from './header/competitor/CompetitorAnalysisReports';
+import CompetitorAnalysisReports, { countRecentReports, RECENT_DAYS } from './competitor/CompetitorAnalysisReports';
 import ClaudeIcon, { CLAUDE_ORANGE } from './header/claude/ClaudeIcon';
 
 /**
diff --git a/frontend/src/components/header/competitor/CompetitorAnalysisReports.tsx b/frontend/src/components/competitor/CompetitorAnalysisReports.tsx
similarity index 99%
rename from frontend/src/components/header/competitor/CompetitorAnalysisReports.tsx
rename to frontend/src/components/competitor/CompetitorAnalysisReports.tsx
index d31559133..e014ff36b 100644
--- a/frontend/src/components/header/competitor/CompetitorAnalysisReports.tsx
+++ b/frontend/src/components/competitor/CompetitorAnalysisReports.tsx
@@ -1,8 +1,8 @@
 import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
-import apiClient from '../../../utils/apiClient';
-import AuthContext from '../../../context/AuthContext';
-import { CLAUDE_ORANGE } from '../claude/ClaudeIcon';
-import { toLocalDate } from '../../../utils/toLocalDate';
+import apiClient from '../../utils/apiClient';
+import AuthContext from '../../context/AuthContext';
+import { CLAUDE_ORANGE } from '../header/claude/ClaudeIcon';
+import { toLocalDate } from '../../utils/toLocalDate';
 
 /**
  * Claudeによる競合分析（ヘッダー → 他社動向 → Claudeによる競合分析）。
diff --git a/frontend/src/components/header/competitor/CompetitorMaterials.tsx b/frontend/src/components/competitor/CompetitorMaterials.tsx
similarity index 99%
rename from frontend/src/components/header/competitor/CompetitorMaterials.tsx
rename to frontend/src/components/competitor/CompetitorMaterials.tsx
index 5cb357a4c..8f7db3a93 100644
--- a/frontend/src/components/header/competitor/CompetitorMaterials.tsx
+++ b/frontend/src/components/competitor/CompetitorMaterials.tsx
@@ -1,13 +1,13 @@
 import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
-import apiClient from '../../../utils/apiClient';
-import AuthContext from '../../../context/AuthContext';
+import apiClient from '../../utils/apiClient';
+import AuthContext from '../../context/AuthContext';
 import {
     PDF_CATEGORIES,
     UNSORTED_CATEGORY,
     UNSORTED_COMPANY,
     uploadCompetitorPdf,
-} from '../../../utils/competitorPdfUpload';
-import type { PdfCategory } from '../../../utils/competitorPdfUpload';
+} from '../../utils/competitorPdfUpload';
+import type { PdfCategory } from '../../utils/competitorPdfUpload';
 
 /**
  * 他社資料一覧（ヘッダー → 他社動向 → 他社資料）。
diff --git a/frontend/src/components/header/competitor/MetaAdsDashboard.tsx b/frontend/src/components/competitor/MetaAdsDashboard.tsx
similarity index 99%
rename from frontend/src/components/header/competitor/MetaAdsDashboard.tsx
rename to frontend/src/components/competitor/MetaAdsDashboard.tsx
index 0320c73a7..b3bf40683 100644
--- a/frontend/src/components/header/competitor/MetaAdsDashboard.tsx
+++ b/frontend/src/components/competitor/MetaAdsDashboard.tsx
@@ -1,6 +1,6 @@
 import React, { useState, useEffect, useMemo } from 'react';
 import { Card, Table, Button, Form, Badge, ButtonGroup, InputGroup, Spinner, Pagination, Modal } from "react-bootstrap";
-import apiClient from '../../../utils/apiClient';
+import apiClient from '../../utils/apiClient';
 import {
     AdData, summarizeByAdvertiser, summarizeByTitle, summarizeByMonth,
 } from './metaAdsUtils';
diff --git a/frontend/src/components/header/competitor/MetaAdsSummary.tsx b/frontend/src/components/competitor/MetaAdsSummary.tsx
similarity index 100%
rename from frontend/src/components/header/competitor/MetaAdsSummary.tsx
rename to frontend/src/components/competitor/MetaAdsSummary.tsx
diff --git a/frontend/src/components/header/competitor/metaAdsUtils.ts b/frontend/src/components/competitor/metaAdsUtils.ts
similarity index 100%
rename from frontend/src/components/header/competitor/metaAdsUtils.ts
rename to frontend/src/components/competitor/metaAdsUtils.ts
diff --git a/frontend/src/components/header/activity/DailyReports.tsx b/frontend/src/components/header/activity/DailyReports.tsx
index 863d2e91b..53bd83a87 100644
--- a/frontend/src/components/header/activity/DailyReports.tsx
+++ b/frontend/src/components/header/activity/DailyReports.tsx
@@ -3,7 +3,7 @@ import Table from 'react-bootstrap/Table';
 import Card from 'react-bootstrap/Card';
 import AuthContext from '../../../context/AuthContext';
 import apiClient from '../../../utils/apiClient';
-import { countRecentReports, RECENT_DAYS } from '../competitor/CompetitorAnalysisReports';
+import { countRecentReports, RECENT_DAYS } from '../../competitor/CompetitorAnalysisReports';
 import { CLAUDE_ORANGE } from '../claude/ClaudeIcon';
 
 type Props = {
diff --git a/frontend/src/components/header/headerScreens.tsx b/frontend/src/components/header/headerScreens.tsx
index ee52c32ab..94cc5c504 100644
--- a/frontend/src/components/header/headerScreens.tsx
+++ b/frontend/src/components/header/headerScreens.tsx
@@ -18,10 +18,11 @@ import AfterInterview from './inquiry/AfterInterview';
 import DuplicateInquirySummary from './inquiry/DuplicateInquirySummary';
 import OwnersHouseApplication from './inquiry/OwnersHouseApplication';
 import TrackingSettings from './inquiry/TrackingSettings';
-import MetaAdsDashboard from './competitor/MetaAdsDashboard';
-import CompetitorMaterials from './competitor/CompetitorMaterials';
-import CompetitorSummary from './competitor/CompetitorSummary';
-import CompetitorAnalysisReports from './competitor/CompetitorAnalysisReports';
+// ⚠️ v2.2.358 competitor は components/competitor/ へ移した
+import MetaAdsDashboard from '../competitor/MetaAdsDashboard';
+import CompetitorMaterials from '../competitor/CompetitorMaterials';
+import CompetitorSummary from '../competitor/CompetitorSummary';
+import CompetitorAnalysisReports from '../competitor/CompetitorAnalysisReports';
 import CallStatusList from './callStatus/CallStatusList';
 import DailyReports from './activity/DailyReports';
 import StaffContractRate from './activity/StaffContractRate';
diff --git a/frontend/src/components/teamSummary/TeamSummary.tsx b/frontend/src/components/teamSummary/TeamSummary.tsx
index cad921300..e01eaa16d 100644
--- a/frontend/src/components/teamSummary/TeamSummary.tsx
+++ b/frontend/src/components/teamSummary/TeamSummary.tsx
@@ -28,6 +28,9 @@ import MetaAdsTable from '../../shared/meta/MetaAdsTable';
 import type { MetaAdRow, MetaStatus } from '../../shared/meta/MetaAdsTable';
 import MarketInfo from './MarketInfo';
 import type { MarketInfoData } from './MarketInfo';
+import CompetitorTable, { toggleCompetitorSort } from '../../shared/competitor/CompetitorTable';
+import { DEFAULT_SORT } from '../../shared/competitor/competitorRules';
+import type { CompetitorQuery } from '../../shared/competitor/competitorApi';
 
 /**
  * チームサマリー（v2.2.332。注文・建売。メニュー「チームサマリー」・/teamSummary）。
@@ -49,6 +52,9 @@ import type { MarketInfoData } from './MarketInfo';
  *   課・店舗・期間は上の条件のまま（期間の初期値も上と同じ）。見えるまで読まない（useInView）。
  * ⚠️ v2.2.356 反響MAP の下に市況情報（MarketInfo.tsx。② の team_summary_market）。商圏（表 trade_area）の市町村ごとのエリア全体と自社の数。
  *   課・店舗・期間は上の条件のまま。見えるまで読まない（useInView）。
+ * ⚠️ v2.2.358 市況情報の下に競合サマリー（shared/competitor/CompetitorTable.tsx。競合サマリーの画面と同じ表。② の competitor_summary）。
+ *   ⚠️ 注文だけ（競合の記録は注文の顧客にしか無い）。課・店舗・期間は上の条件のまま（期間は反響日の月で絞る）。
+ *   ⚠️ 見えてから表を置く（CompetitorTable は置いたらすぐ読むため）。並べ替えはこの画面の中だけ（URL には出さない）。
  * ─────────────────────────────────────────────
  */
 
@@ -66,6 +72,7 @@ const SECTIONS = [
     { id: 'ts_staff', label: '担当者ごと' },
     { id: 'ts_map', label: '反響MAP' },
     { id: 'ts_market', label: '市況情報' },
+    { id: 'ts_competitor', label: '競合サマリー' },
     { id: 'ts_meta', label: 'Meta 広告' },
     { id: 'ts_persona', label: '顧客ペルソナ' },
 ] as const;
@@ -159,6 +166,17 @@ const TeamSummary: React.FC = () => {
     const marketSeen = useInView(marketBoxRef, { root: scrollRef, active: aboveLoaded });
     const market = useGatewayGet<MarketInfoData>('team_summary_market', base, { enabled: marketSeen });
 
+    // ⚠️ v2.2.358 競合サマリー（注文だけ）。見えてから表を置く。課・店舗・期間は上の条件のまま
+    const isOrder = division === 'order';
+    const competitorBoxRef = useRef<HTMLDivElement>(null);
+    const competitorSeen = useInView(competitorBoxRef, { root: scrollRef, active: aboveLoaded && isOrder });
+    const [competitorSort, setCompetitorSort] = useState<Pick<CompetitorQuery, 'sort' | 'dir'>>({ sort: DEFAULT_SORT, dir: 'desc' });
+    const competitorQuery: CompetitorQuery = useMemo(() => ({
+        section, shop, from: base.from, to: base.to, q: '', ...competitorSort,
+    }), [section, shop, base.from, base.to, competitorSort]);
+    /** 部品へのリンク（⚠️ 建売は競合サマリーを出さない） */
+    const navSections = useMemo(() => SECTIONS.filter((s) => isOrder || s.id !== 'ts_competitor'), [isOrder]);
+
     const [active, setActive] = useState<string>(SECTIONS[0].id);
     const onScroll = useCallback(() => {
         const box = scrollRef.current;
@@ -227,7 +245,7 @@ const TeamSummary: React.FC = () => {
 
                 {/* ⚠️ v2.2.333 部品へのリンク。⚠️ ここから上は固定（下の ts_scroll だけがスクロールする） */}
                 <nav className="ts_nav" aria-label="チームサマリーの部品">
-                    {SECTIONS.map((s) => (
+                    {navSections.map((s) => (
                         <button key={s.id} type="button" className={active === s.id ? 'is_on' : ''} aria-current={active === s.id ? 'true' : undefined}
                             onClick={() => jump(s.id)}>{s.label}</button>
                     ))}
@@ -292,6 +310,19 @@ const TeamSummary: React.FC = () => {
                             <MarketInfo data={market.data} loading={market.loading || !marketSeen} error={market.error} shopLabel={scope} />
                         </div>
 
+                        {isOrder && (
+                            <div className="ts_card" id="ts_competitor" ref={competitorBoxRef}>
+                                <div className="ts_card_head">
+                                    <span className="ts_card_title">競合サマリー</span>
+                                    <span className="ts_badge">{periodText}</span>
+                                    <span className="ts_note">選んだ課・店舗のお客様で、競合他社ごとの総数・契約・失注・勝率・追客中を数えます（「競合サマリー」の画面と同じ数え方。期間は反響日の月）</span>
+                                </div>
+                                {competitorSeen
+                                    ? <CompetitorTable query={competitorQuery} onSort={(key) => setCompetitorSort((c) => toggleCompetitorSort(c, key))} maxHeight={560} />
+                                    : <DataLoading variant="block" />}
+                            </div>
+                        )}
+
                         <div className="ts_card" id="ts_meta" ref={metaBoxRef}>
                             <div className="ts_card_head">
                                 <span className="ts_card_title">Meta 広告</span>
diff --git a/frontend/src/shared/README.md b/frontend/src/shared/README.md
index e38f4b685..9d4f7e40b 100644
--- a/frontend/src/shared/README.md
+++ b/frontend/src/shared/README.md
@@ -13,7 +13,7 @@
 | `hooks/useNearBottom.ts` | スクロールが下の端に近づいたら続きを読む（表の枠／画面全体） | 媒介獲得台帳・SatBaseサマリー・仕入案件一覧・業者マスタ・イベント広告費・ISカレンダー・売り反響・買い反響 |
 | `hooks/useGatewayGet.ts` | ② の GET を1本送って結果を持つ（条件が変わったら読み直す・古い応答で上書きしない）。`fallback` を渡すと、② に届かないときに今までの POST などで読む（`via` でどちらか分かる）（v2.2.336〜） | ISカレンダー・4半期サマリー・マーケティング用・反響MAP・チームサマリーの反響MAP・チームサマリーの Meta 広告・チームサマリーの市況情報 |
 | `hooks/useDebounce.ts` | 入力欄の値を、打ち終わって少し待ってから確定させる（`inputValue` は欄に、`debouncedValue` は絞り込み・通信に使う）。1文字ごとに読みに行かない。v2.2.346 で database/useDebounce.ts から移した（あちらは渡し直しているだけ） | 顧客DB（注文・建売・中古・仲介業者・物件）・SatBaseデータベース・仕入案件一覧・業者マスタ |
-| `hooks/useInView.ts` | 要素が画面に見えたら true（一度見えたら true のまま）。スクロールの枠の中なら `root` にその枠を渡す。`active` が false のあいだは見張らない（上の部品の読み込み中など）。見えるまで読み込まないときに使う（v2.2.352〜） | チームサマリーの反響MAP・Meta 広告・市況情報 |
+| `hooks/useInView.ts` | 要素が画面に見えたら true（一度見えたら true のまま）。スクロールの枠の中なら `root` にその枠を渡す。`active` が false のあいだは見張らない（上の部品の読み込み中など）。見えるまで読み込まないときに使う（v2.2.352〜） | チームサマリーの反響MAP・Meta 広告・市況情報・競合サマリー |
 | `hooks/useSortable.ts` | 見出しを押して表を並べ替える（同じ列でもう一度押すと逆・空は最後・先頭の合計の行を固定できる）。v2.2.344 で teamSummary/teamSummaryRules.ts から移した（あちらは渡し直しているだけ） | チームサマリー・マーケティング用・Meta 広告の表（meta/MetaAdsTable.tsx）・アクセス記録（画面ごと・担当者ごと）・チームサマリーの市況情報 |
 
 ## chart
@@ -24,6 +24,16 @@
 |---|---|---|
 | `chart/QuadrantChart.tsx` | 4象限の散布図（recharts）。境目の点線・象限ごとの薄い地色と名前・点の名前。点を押すと `onSelect`、選んだ点は枠が太くなる | マーケティング用 |
 
+## competitor
+
+競合サマリー（競合他社ごとの総数・契約・失注・勝率・追客中 × ブランド）（v2.2.358〜。components/header/competitor から移した）。② の GET `competitor_summary`・`competitor_cards`。
+
+| ファイル | 何をするか | 使っている画面 |
+|---|---|---|
+| `competitor/competitorRules.ts` | 数え方・絞り込み（営業課・店舗・期間＝反響日の月。`filterRows`）・並べ替え・カードの案件。⚠️ ② の `features/competitorSummary.ts` と同じ式（片方だけ直さない） | 競合サマリー・チームサマリーの競合サマリー |
+| `competitor/competitorApi.ts` | GET の読み込み（`useCompetitorSummary`・`useCompetitorCards`。usePagedList）・② に届かないときの予備（POST `competitor` を1回だけ読む `useCompetitorFull`）・② に送る条件（`competitorParams`） | 競合サマリー・チームサマリーの競合サマリー |
+| `competitor/CompetitorTable.tsx` | 表（先頭列・見出し2段・総数行を固定。見出しで並べ替え＝SortableTh。下までスクロールで続き）と、契約・失注の数字を押したときのカード。条件は呼ぶ側が持ち、選択肢と件数は `onMeta` で返す。`fill`（全画面）か `maxHeight`。接頭辞 `cmp_`（⚠️ `cs_` は CampaignSummary・CallStatusSettings が使っている） | 競合サマリー・チームサマリーの競合サマリー |
+
 ## format
 
 画面に出す名前をそろえる関数（v2.2.314〜）。DB の値はそのままで、表示だけを変える。
@@ -69,7 +79,7 @@ Meta 広告（自社）の成果（v2.2.355〜）。
 
 | ファイル | 何をするか | 使っている画面 |
 |---|---|---|
-| `period/fiscal.ts` | 月が入っている期（`fiscalYearOf`）・期の最初と最後の月（`fiscalRange`）・2つの月のあいだの月（`monthsBetween`）・期の一覧の最初〜最後の月（`monthsOfFiscalYears`。期間の選択肢。v2.2.344〜）・1年前の同じ月（`lastYearOf`）・先月（`lastMonthOf`。v2.2.345〜）・その月の期の6月〜その月（`fiscalToDate`。v2.2.345〜）・URL（YYYYMM）や表示（YYYY/MM）との変換 | 全社報告用フォーマット・マーケティング用 |
+| `period/fiscal.ts` | 月が入っている期（`fiscalYearOf`）・期の最初と最後の月（`fiscalRange`）・2つの月のあいだの月（`monthsBetween`）・期の一覧の最初〜最後の月（`monthsOfFiscalYears`。期間の選択肢。v2.2.344〜）・1年前の同じ月（`lastYearOf`）・先月（`lastMonthOf`。v2.2.345〜）・その月の期の6月〜その月（`fiscalToDate`。v2.2.345〜）・URL（YYYYMM）や表示（YYYY/MM）との変換 | 全社報告用フォーマット・マーケティング用・競合サマリー（今の期・期間の選択肢） |
 
 ## sort
 
@@ -92,14 +102,14 @@ Meta 広告（自社）の成果（v2.2.355〜）。
 
 | ファイル | 何をするか | 使っている画面 |
 |---|---|---|
-| `ui/DataLoading.tsx` | 「データ取得中」の表示（文字・表の行・枠） | 全社報告用フォーマット・ISカレンダー・4半期サマリー・マーケティング用・Meta 広告の表・アクセス記録・マーケット情報・チームサマリーの市況情報 |
-| `ui/SortableTh.tsx` | 押すと並べ替える表の見出し（th）。並べ替えていない列は薄い ⇅、並べ替えている列は青の ▲▼。Enter・スペースでも押せる。見た目は呼ぶ側の th のクラスのまま（v2.2.355〜） | Meta 広告の表・アクセス記録・チームサマリーの市況情報 |
-| `ui/ControlCard.tsx` | 画面の上のタイトルと操作カード（顧客DB と同じ見た目。中は `<div className="m-1"><select className="target">`・`rk_btn`）。⚠️ 右端は Active users の小窓に隠れるので、件数などはタイトルの右（`extra`）に出す（v2.2.336〜）。v2.2.342〜 `title` は省略できる（メニューにある画面は共通のラベルが名前を出すので付けない） | ISカレンダー・4半期サマリー・インサイドセールス・マーケティング用・反響MAP |
+| `ui/DataLoading.tsx` | 「データ取得中」の表示（文字・表の行・枠） | 全社報告用フォーマット・ISカレンダー・4半期サマリー・マーケティング用・Meta 広告の表・アクセス記録・マーケット情報・チームサマリーの市況情報・競合サマリー |
+| `ui/SortableTh.tsx` | 押すと並べ替える表の見出し（th）。並べ替えていない列は薄い ⇅、並べ替えている列は青の ▲▼。Enter・スペースでも押せる。見た目は呼ぶ側の th のクラスのまま（v2.2.355〜）。見出しが2段のときは `rowSpan`（v2.2.358〜） | Meta 広告の表・アクセス記録・チームサマリーの市況情報・競合サマリーの表 |
+| `ui/ControlCard.tsx` | 画面の上のタイトルと操作カード（顧客DB と同じ見た目。中は `<div className="m-1"><select className="target">`・`rk_btn`）。⚠️ 右端は Active users の小窓に隠れるので、件数などはタイトルの右（`extra`）に出す（v2.2.336〜）。v2.2.342〜 `title` は省略できる（メニューにある画面は共通のラベルが名前を出すので付けない） | ISカレンダー・4半期サマリー・インサイドセールス・マーケティング用・反響MAP・競合サマリー |
 | `ui/PageLabel.tsx` | 画面の上の「見出し　メニュー名」と★（v2.2.342〜）。中身は menu/MenuPageLabel.tsx が menu_item から決める | 全画面（App.tsx） |
 | `ui/BookmarkStar.tsx` | ブックマークの★ボタン（登録済みは塗り・未登録は線。`tone` は light／dark） | 画面のラベル・左のメニュー |
 | `ui/HintBubble.tsx` | 薄い色の吹き出し。子を渡すとホバー・フォーカスで出し、渡さないとその場に出しっぱなし | 画面のラベルの★・左のメニューのブックマーク0件 |
 | `ui/FlashMessage.tsx` | 画面の中央に2秒だけ出る知らせ（クリックを邪魔しない） | ブックマークの登録・解除 |
-| `ui/MonthRangeSelect.tsx` | 期間（開始月〜終了月）の2つの選択。新しい順・開始より前の終了は選べない。操作カード（rk_bar・dbk_bar）の中に置く（v2.2.343〜） | 全社報告用フォーマット・マーケティング用・反響MAP |
+| `ui/MonthRangeSelect.tsx` | 期間（開始月〜終了月）の2つの選択。新しい順・開始より前の終了は選べない。操作カード（rk_bar・dbk_bar）の中に置く（v2.2.343〜） | 全社報告用フォーマット・マーケティング用・反響MAP・競合サマリー |
 | `ui/TagListInput.tsx` | 言葉を1つずつ「追加」してリストにする入力（候補つき・↑↓と Enter・札の「削除」）。`TagChips` は札を見せるだけ（v2.2.347〜）。`iconOf` で札の頭にアイコン（v2.2.348〜） | カレンダー（イベント内容・社内キャンペーン） |
 | `ui/contentIcons.ts` | イベント内容の言葉 → Font Awesome のアイコン（ギフト・抽選・お菓子・車…。当たらなければ星）。`contentIconOf` を `iconOf` に渡す（v2.2.348〜） | カレンダー（イベント内容・社内キャンペーン） |
 | `ui/SegmentToggle.tsx` | 2〜3択の切り替えボタン（選んでいるのは rk_btn、ほかは rk_btn_ghost。aria-pressed）。操作カードの中に置く（v2.2.344〜） | マーケティング用（相対評価／絶対評価）・チームサマリーの市況情報 |
diff --git a/frontend/src/components/header/competitor/competitorRules.ts b/frontend/src/shared/competitor/competitorRules.ts
similarity index 90%
rename from frontend/src/components/header/competitor/competitorRules.ts
rename to frontend/src/shared/competitor/competitorRules.ts
index 98862e450..e66158674 100644
--- a/frontend/src/components/header/competitor/competitorRules.ts
+++ b/frontend/src/shared/competitor/competitorRules.ts
@@ -1,5 +1,6 @@
 /**
  * 競合サマリーの数え方・絞り込み・並べ替え・カード（v2.2.330）。
+ * ⚠️ v2.2.358 components/header/competitor/ から shared/competitor/ へ移した（チームサマリーの競合サマリーでも使う）。期間（反響日の月）の絞り込みを足した。
  *
  * ─────────────────────────────────────────────
  * ⚠️⚠️ ② の backend-express/src/features/competitorSummary.ts と**同じ式**にしてある。片方だけ直さないこと。
@@ -89,16 +90,27 @@ const cellOf = (l: Lists): Cell => {
     };
 };
 
-export type Filter = { section?: string; shop?: string };
+/** 絞り込み。⚠️ v2.2.358 from・to（'YYYY-MM'）は反響日の月で絞る（空なら絞らない） */
+export type Filter = { section?: string; shop?: string; from?: string; to?: string };
 
 /** 店舗の選択肢（⚠️ 未設定・全店舗の行は除く）。⚠️ 営業課での絞り込みもこの店舗で行う */
 export const shopOptions = (shops: Summary[]): Summary[] =>
     shops.filter(s => !String(s.shop ?? '').includes('未設定') && !String(s.shop ?? '').includes('全店舗'));
 
-/** 営業課・店舗で絞る */
+/** 日付の月（'YYYY/MM'）。⚠️ DB の日付は 'YYYY-MM-DD' と 'YYYY/MM/DD' が混ざる */
+const monthOf = (date: string | undefined): string => String(date ?? '').replace(/-/g, '/').slice(0, 7);
+
+/** 営業課・店舗・期間（反響日の月）で絞る（fetch 後の絞り込み。② と同じ式） */
 export const filterRows = (rows: Summary[], shops: Summary[], f: Filter): Summary[] => {
     const sectionShops = f.section ? shopOptions(shops).filter(s => s.section === f.section).map(s => s.shop) : [];
-    return rows.filter(d => (!f.shop || d.shop === f.shop) && (!f.section || sectionShops.includes(d.shop)));
+    const from = f.from ? monthOf(f.from) : '';
+    const to = f.to ? monthOf(f.to) : '';
+    const inPeriod = (d: Summary) => {
+        if (!from && !to) return true;
+        const m = monthOf(d.register);
+        return m.length === 7 && (!from || m >= from) && (!to || m <= to);
+    };
+    return rows.filter(d => (!f.shop || d.shop === f.shop) && (!f.section || sectionShops.includes(d.shop)) && inPeriod(d));
 };
 
 const byBrand = (rows: Summary[]): Record<BrandKey, Summary[]> =>
diff --git a/frontend/src/shared/ui/SortableTh.tsx b/frontend/src/shared/ui/SortableTh.tsx
index 53fcfef48..8c9dbd673 100644
--- a/frontend/src/shared/ui/SortableTh.tsx
+++ b/frontend/src/shared/ui/SortableTh.tsx
@@ -32,12 +32,14 @@ type Props = {
     numClass?: string;
     style?: React.CSSProperties;
     title?: string;
+    /** 見出しが2段のときの縦のつなぎ（v2.2.358。競合サマリーの「競合他社名」） */
+    rowSpan?: number;
 };
 
-const SortableTh: React.FC<Props> = ({ label, mark, onClick, className = '', numClass, style, title }) => {
+const SortableTh: React.FC<Props> = ({ label, mark, onClick, className = '', numClass, style, title, rowSpan }) => {
     useOnceStyle('sortable-th', CSS);
     return (
-        <th className={[className, numClass ?? '', 'st_th'].filter(Boolean).join(' ')} style={style} tabIndex={0}
+        <th className={[className, numClass ?? '', 'st_th'].filter(Boolean).join(' ')} style={style} tabIndex={0} rowSpan={rowSpan}
             title={title ?? 'クリックで並べ替え'} aria-sort={mark === '▲' ? 'ascending' : mark === '▼' ? 'descending' : undefined}
             onClick={onClick} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}>
             {label}<span className={`st_icon${mark ? ' is_active' : ''}`} aria-hidden="true">{mark || '⇅'}</span>
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index cb9879879..b54cf7cca 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.357';
+export const newVersion = '2.2.358';
```
