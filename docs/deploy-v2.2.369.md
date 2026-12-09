# デプロイ手順 v2.2.369　画面の外側のスクロールバーをなくす（PC）

⚠️ v2.2.368 のあと（v2.2.369 のブランチは main（v2.2.368 マージ済み）から切ってある）。
- PC（幅 769px 以上）で、画面全体（ブラウザ）の縦のスクロールバーが出ないようにした。右側（左のメニューの右）は「画面の高さ − ヘッダー」に固定し、各画面はその中でスクロールする。
  - 原因：各画面の外枠（`.content`）の高さが「100vh − 画面名の帯」で、**ヘッダーの高さ（約46px）と余白 6px を引いていなかった**。ほぼすべての画面で画面全体が 52px はみ出し、外側のスクロールバーが出ていた（土地情報では、画面全体・外枠・表の枠で3重）。
  - スマホ（768px 以下）は今までどおり（画面全体がスクロール）。
- 土地情報：表が残りの高さいっぱいに広がり、スクロールは表の枠の1つだけ（以前は表の高さを `100vh − 330px` の決め打ち）。行の中の読み上げ用の文字が画面全体を 1000px 以上伸ばしていたのも止めた。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行 | ① DB `backend/scripts/sql/2026-12-09_update_log_2.2.369.sql` |
| 2 | 画面の高さ（index.css）・ページのスクロールの共通の関数・版の表示 2.2.369 | ① 画面 `frontend` |
| ― | ② VPS・① PHP・テーブル・環境変数 | **変更なし** |

## 順序
```
1. GitHub で v2.2.369 を production へマージ（PR）
2. ① SQL：2026-12-09_update_log_2.2.369.sql   ← 1回だけ
3. ① 画面：ビルドして上げる
```

### 手順2　【① SQL】
```bash
mysql < 2026-12-09_update_log_2.2.369.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```

### 手順3　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. 【① 画面】PC で「土地情報」を開くと、右の端に出るスクロールバーは表の枠の1本だけ。ブラウザの右の端のスクロールバーが無い。
2. 【① 画面】反響一覧・顧客DB・全社報告用フォーマットなど、いくつかの画面でブラウザの右の端のスクロールバーが出ない。下の端（注意書きなど）まで見える。
3. 【① 画面】ISカレンダーで下までスクロールすると続きが出る。
4. 【① 画面】スマホでは今までどおり、画面ごと上下に動く。
5. 版の表示が 2.2.369。

## 確かめたこと（ローカル）
すべて ① の PHP（`localhost:8080`）を通して、Playwright（`localhost:3100`）で確かめた。
- **注文営業の左のメニューの58画面**を PC（1500×900）で開いて測った（`bk/layout/crawl.cjs`）：画面全体がはみ出す画面は **直す前 54 → 直したあと 0**。直す前は 54 画面が 52px 以上（反響一覧 132px・ISカレンダー 88px）はみ出していた。直したあとは右の枠（.pl_main）がはみ出す画面が ISカレンダー の1つだけで、その中でスクロールする。
- `bk/layout/shots.cjs`（7項目 OK）：PC では html・body はスクロールせず右の枠が auto／土地情報は画面全体・右の枠・外枠がはみ出さず表の枠だけがスクロールし、注意書きまで画面に収まる／土地情報の表の下までスクロールで続き（30→60件）／ISカレンダーで右の枠の下までスクロールすると続き（useNearBottom の ref なしの形）／画面のエラーなし／スマホ幅（390px）では今までどおり。スクリーンショットで反響一覧・土地情報・ISカレンダー・スマホの反響一覧を目で確かめた。
- 土地情報の画面のテスト（`bk/estate/screen368.cjs`。35項目すべて OK）を流し直した。
- 型チェック（画面）・ESLint（今回のファイル）。ローカルの DB には投入済み（update_log no 477）。

## 決めたこと・判断したこと（2026-12-09）
- 外側を止める場所は index.css の1か所（PC だけ）。画面ごとの CSS は直していない（土地情報だけは表が3重の一つだったので直した）。
- 右の枠（.pl_main）を `overflow-y: auto` にしたので、まだ高さに収まらない画面（ISカレンダーなど）も外側ではなくこの枠でスクロールする。
- 画面全体のスクロールを使っていた処理（useNearBottom の ref なしの形＝ISカレンダー・売り反響・買い反響、一番上へ戻す＝日次・アプローチ・架電キュー）は、新しい共通の関数 `shared/browser/pageScroller.ts` を通すようにした（PC は右の枠、スマホは window）。
- 業務ガイドの記事は直していない（画面の文言・操作は変わらない。スクロールバーの位置だけ）。

## 次の版でやること
- 右の枠でスクロールしている画面（ISカレンダー）と、画面の中で枠が2重になっている画面（チームサマリー・Claudeによる分析・反響一覧の表など）を、画面ごとに1本にそろえるか。
- 不動産企画係・建売・中古のメニューだけにある画面も同じ測り方で確かめる（今回は注文営業の58画面）。

## 学ぶべき知識（この版の作業から）
### Docker
1. PC のメモリが足りなくなると、裏で動かしていた開発サーバーが止められることがある。`docker ps` でコンテナが動いているかを先に確かめてから画面のテストを流す。
2. コンテナを立て直したあとの最初の ① の通信は遅い（トークンの確認で 30 秒ほど）。テストは決まった秒数ではなく、画面の部品が出るまで待つ（`waitForSelector`）。
3. 開発サーバーの子のプロセスが残ると、立て直しても「Something is already running on port 3100」で終わる。ポートを使っているプロセスを止めてから立てる。

### Linux
1. Git Bash は `/estate` のような引数を Windows のパス（`C:/…/Git/estate`）に変える。`MSYS_NO_PATHCONV=1` を付けると変えない。
2. `netstat -ano | grep LISTEN` の最後の列がプロセスの番号。`taskkill //PID 番号 //T //F` で子ごと止める。
3. 測った結果は JSON に書いておく（`crawl_before.json`・`crawl_after.json`）と、直す前と後を同じ形で比べられる。

### Express
1. 画面だけの直しでは ② は変わらない。手順書の表に「変更なし」を書き、上げる手間を減らす。
2. ① のトークン確認が遅いと、画面を開き直すたびに待つ。テストでは1回ログインして、画面の中で URL を切り替える（`history.pushState` ＋ `popstate`）と速い。
3. 一覧を少しずつ読む画面は、スクロールの場所が変わっても ② の呼び方（offset・件数）は変わらない。変えるのは「いつ呼ぶか」の判定だけ。

### SQL
1. update_log の SQL は版ごとに1つ。画面だけの版でも作って ① とローカルに流す（無いと更新履歴が欠ける）。
2. テストで作った一時の社員は、`staff_access_log`・`user_state` の行も一緒に消す（残すと集計に混ざる）。
3. `SELECT … ORDER BY no DESC LIMIT 3` で、流した行が一番上に来ていることを確かめる。

### React
1. `height: 100vh` の枠をヘッダーの下に置くと、ヘッダーの分だけ必ずはみ出す。`calc(100vh - var(--header-h))` のように、上にあるものの高さを引く。
2. `position: absolute` の要素は、`overflow: auto` の枠でも `position: relative` が無いと枠の外に出て、画面全体を伸ばす（Bootstrap の `visually-hidden` など）。
3. `scroll` は泡立たない（親に伝わらない）ので、どの枠のスクロールも拾うには `document.addEventListener('scroll', fn, true)`（capture）で待つ。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 何か |
|---|---|---|
| frontend/src/ | **index.css** | PC（769px〜）：html・body の overflow: hidden、.pl_main の高さ固定と overflow-y: auto、.content の高さからヘッダーの分を引く |
| frontend/src/shared/browser/ | **pageScroller.ts**（新規） | pageScroller・pageDistanceToBottom・scrollPageTop |
| frontend/src/shared/hooks/ | useNearBottom.ts | ref なしの形は pageDistanceToBottom で判定し、document で scroll を待つ（capture） |
| frontend/src/components/estate/ | Estate.tsx | 表が残りの高さいっぱい（flex）、表の枠に position: relative |
| frontend/src/components/landAcquisition/ | LandDaily.tsx | 一番上へ戻すのを scrollPageTop に |
| frontend/src/components/realty/callq/ | CallQueue.tsx | 同上 |
| frontend/src/shared/ | README.md | pageScroller を足し、useNearBottom の説明を直した |
| frontend/src/utils/ | version.ts | newVersion 2.2.369 |
| backend/scripts/sql/ | 2026-12-09_update_log_2.2.369.sql（新規） | update_log |

## 変更したコード（レビュー用）
### frontend/src/shared/browser/pageScroller.ts（新規）
```ts
/**
 * ページの縦スクロールを受け持つ枠（v2.2.369 新規）。
 *
 * ⚠️ PC（幅 769px 以上）は画面全体（window）をスクロールさせない（index.css）。左のメニューの右の枠（App.tsx の .pl_main）が
 *   「100vh − ヘッダー」の高さに固定され、はみ出す画面はこの枠の中でスクロールする。
 * ⚠️ スマホでは .pl_main は高さを決めておらず、今までどおり window がスクロールする。
 * ⚠️ 「画面全体のスクロール」を見る・動かす処理は、window ではなくここを通す（どちらがスクロールしているかをここで決める）。
 */
const PAGE_SCROLLER_SELECTOR = '.pl_main';

/** いまページをスクロールしている枠。PC では .pl_main、スマホ（枠がスクロールしない）では null（＝ window） */
export const pageScroller = (): HTMLElement | null => {
    const el = document.querySelector<HTMLElement>(PAGE_SCROLLER_SELECTOR);
    if (!el) return null;
    return /(auto|scroll)/.test(getComputedStyle(el).overflowY) ? el : null;
};

/** ページの下の端まで、あと何 px か */
export const pageDistanceToBottom = (): number => {
    const el = pageScroller();
    if (el) return el.scrollHeight - el.scrollTop - el.clientHeight;
    return document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
};

/** ページの一番上へ戻す */
export const scrollPageTop = (behavior: ScrollBehavior = 'smooth'): void => {
    const el = pageScroller();
    if (el) el.scrollTo({ top: 0, behavior });
    else window.scrollTo({ top: 0, behavior });
};
```

### 差分
```diff
diff --git a/frontend/src/components/estate/Estate.tsx b/frontend/src/components/estate/Estate.tsx
index c9cd9a82a..18cb845aa 100644
--- a/frontend/src/components/estate/Estate.tsx
+++ b/frontend/src/components/estate/Estate.tsx
@@ -47,7 +47,7 @@ const noFallback = async (): Promise<never> => { throw new Error('estate_list 
 
 const CSS = `
 .edb_wrap { font-size: 13px; color: #1f2937; height: 100%; display: flex; flex-direction: column; padding: 12px 40px 20px; box-sizing: border-box; overflow: auto; }
-.edb_inner { width: 100%; max-width: 1600px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
+.edb_inner { width: 100%; max-width: 1600px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; flex: 1 0 auto; }
 .edb_note { font-size: 11px; color: #6b7280; }
 .edb_bar { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; }
 .edb_label { font-size: 11px; color: #6b7280; margin-bottom: 2px; }
@@ -67,7 +67,9 @@ const CSS = `
 .edb_count { font-size: 12px; color: #4b5563; margin-left: 8px; }
 .edb_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; }
 .edb_caution { font-size: 11px; color: #92400e; line-height: 1.8; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 8px 12px; }
-.edb_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; max-height: calc(100vh - 330px); min-height: 260px; }
+/* ⚠️ v2.2.369 表は残りの高さいっぱい（以前は max-height: calc(100vh - 330px) の決め打ちで、外枠のスクロールと重なっていた）。低い画面では 260px を下限にし、外枠（.edb_wrap）がスクロールする。
+   ⚠️ position: relative は、行の中の読み上げ用の文字（visually-hidden。position: absolute）を表の枠の中に閉じ込めるため（無いと画面全体が 1000px 以上伸びていた） */
+.edb_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; flex: 1 1 0; min-height: 260px; position: relative; }
 .edb_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
 .edb_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 9px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
 .edb_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
diff --git a/frontend/src/components/landAcquisition/LandDaily.tsx b/frontend/src/components/landAcquisition/LandDaily.tsx
index 6a122f22e..90744ec21 100644
--- a/frontend/src/components/landAcquisition/LandDaily.tsx
+++ b/frontend/src/components/landAcquisition/LandDaily.tsx
@@ -6,6 +6,7 @@ import LandDealModal, { type DealPreset } from './LandDealModal';
 import { downloadCsv, fetchAllRows, stamp } from './landCsv';
 import { LAND_CSS, rateClass } from './landStyle';
 import { AP_TYPES_LEAD, TSUBO_M2 } from './landLogic';
+import { scrollPageTop } from '../../shared/browser/pageScroller';
 
 /**
  * 日次・アプローチ（建売営業 → 土地仕入 → 日次・アプローチ。/landDaily。v2.2.311。移行元の「日次・アプローチ」タブ）。
@@ -104,7 +105,7 @@ const LandDaily = () => {
     const editAp = (a: LandApproach) => {
         setDate(a.date);
         setAp({ id: a.id, time: a.time, vendorName: a.vendorName, vendorId: a.vendorId, type: a.type, contact: a.contact, reaction: a.reaction, infoCount: a.infoCount, landM2: a.landM2 === null ? '' : String(a.landM2), address: a.address, mapUrl: a.mapUrl, memo: a.memo, isCandidate: a.isCandidate });
-        window.scrollTo({ top: 0, behavior: 'smooth' });
+        scrollPageTop();
     };
     const deleteAp = (a: LandApproach) => {
         if (!window.confirm(`${a.date} ${a.vendorName || ''} のアプローチを削除します。よろしいですか？`)) return;
diff --git a/frontend/src/components/realty/callq/CallQueue.tsx b/frontend/src/components/realty/callq/CallQueue.tsx
index 012ac6d0f..b0b8b8474 100644
--- a/frontend/src/components/realty/callq/CallQueue.tsx
+++ b/frontend/src/components/realty/callq/CallQueue.tsx
@@ -12,6 +12,7 @@ import {
     sameName, scriptFor, setDone, splitKey, tagsOf, telOf, weekGoal, weekRange,
 } from './callqLogic';
 import type { LeadKind, Outcome, UndoToken } from './callqLogic';
+import { scrollPageTop } from '../../../shared/browser/pageScroller';
 
 /**
  * 📞 今日の架電キュー（不動産企画係。v2.2.226）。
@@ -178,7 +179,7 @@ const CallQueue: React.FC = () => {
     const scrollToNext = () => window.setTimeout(() => {
         const e = document.getElementById('rlt-cq-next');
         if (e) e.scrollIntoView({ block: 'center', behavior: 'smooth' });
-        else window.scrollTo({ top: 0, behavior: 'smooth' });
+        else scrollPageTop();
     }, 60);
 
     /** 4つのボタン（V16.mark） */
diff --git a/frontend/src/index.css b/frontend/src/index.css
index 8c1a66232..c5a48b4f3 100644
--- a/frontend/src/index.css
+++ b/frontend/src/index.css
@@ -199,6 +199,24 @@ textarea::placeholder {
   height: calc(100vh - var(--pl-h, 0px));
 }
 
+/* ⚠️ v2.2.369 PC は画面全体（window）をスクロールさせない（スクロールバーが3重になっていた）。
+   ⚠️ 右の枠（.pl_main）を「100vh − ヘッダーの高さ − 6px」（App.tsx の paddingTop と同じ）に固定し、はみ出す画面はこの枠の中でスクロールする。
+   ⚠️ 各画面の .content も同じ高さからラベルの分を引く（HeaderPage.tsx の .content.hp_page と同じ式。以前はヘッダーの分を引いておらず 52px はみ出していた）。
+   ⚠️ 画面全体のスクロールを見る・動かす処理は shared/browser/pageScroller.ts を通す（useNearBottom など）。スマホは今までどおり window がスクロールする */
+@media screen and (min-width: 769px) {
+  html,
+  body {
+    overflow: hidden;
+  }
+  .pl_main {
+    height: calc(100vh - var(--header-h, 30px) - 6px);
+    overflow-y: auto;
+  }
+  .pl_main > .content.content {
+    height: calc(100vh - var(--header-h, 30px) - 6px - var(--pl-h, 0px));
+  }
+}
+
 @media screen and (min-width: 769px) {
   .modal_menu_sp {
     display: none;
diff --git a/frontend/src/shared/README.md b/frontend/src/shared/README.md
index 49cd26bb8..a9753cc79 100644
--- a/frontend/src/shared/README.md
+++ b/frontend/src/shared/README.md
@@ -10,7 +10,7 @@
 
 | ファイル | 何をするか | 使っている画面 |
 |---|---|---|
-| `hooks/useNearBottom.ts` | スクロールが下の端に近づいたら続きを読む（表の枠／画面全体） | 媒介獲得台帳・SatBaseサマリー・仕入案件一覧・業者マスタ・イベント広告費・ISカレンダー・売り反響・買い反響 |
+| `hooks/useNearBottom.ts` | スクロールが下の端に近づいたら続きを読む（表の枠／画面全体。⚠️ v2.2.369 画面全体は PC では右の枠 `.pl_main`） | 媒介獲得台帳・SatBaseサマリー・仕入案件一覧・業者マスタ・イベント広告費・ISカレンダー・売り反響・買い反響 |
 | `hooks/useGatewayGet.ts` | ② の GET を1本送って結果を持つ（条件が変わったら読み直す・古い応答で上書きしない）。`fallback` を渡すと、② に届かないときに今までの POST などで読む（`via` でどちらか分かる）（v2.2.336〜） | ISカレンダー・4半期サマリー・マーケティング用・反響MAP・チームサマリーの反響MAP・チームサマリーの Meta 広告・チームサマリーの市況情報・営業別契約率 |
 | `hooks/useDebounce.ts` | 入力欄の値を、打ち終わって少し待ってから確定させる（`inputValue` は欄に、`debouncedValue` は絞り込み・通信に使う）。1文字ごとに読みに行かない。v2.2.346 で database/useDebounce.ts から移した（あちらは渡し直しているだけ） | 顧客DB（注文・建売・中古・仲介業者・物件）・SatBaseデータベース・仕入案件一覧・業者マスタ |
 | `hooks/useInView.ts` | 要素が画面に見えたら true（一度見えたら true のまま）。スクロールの枠の中なら `root` にその枠を渡す。`active` が false のあいだは見張らない（上の部品の読み込み中など）。見えるまで読み込まないときに使う（v2.2.352〜） | チームサマリーの反響MAP・Meta 広告・市況情報・競合サマリー |
@@ -24,6 +24,7 @@
 | ファイル | 何をするか | 使っている画面 |
 |---|---|---|
 | `browser/openTabs.ts` | いくつものページを新しいタブでまとめて開く（`max` 件まで）。ブラウザのポップアップの止めにかかった数（`blocked`）と開かなかった数（`skipped`）を返す。⚠️ 人がボタンを押したときだけ呼ぶ | 土地情報 |
+| `browser/pageScroller.ts` | ページ全体の縦スクロールを受け持つ枠を返す（`pageScroller`。PC は右の枠 `.pl_main`、スマホは `null`＝window）・下の端までの距離（`pageDistanceToBottom`）・一番上へ戻す（`scrollPageTop`）。⚠️ v2.2.369 から PC は window がスクロールしないので、`window.scrollTo`・`window.scrollY` を直接使わずにこれを通す | useNearBottom・日次アプローチ・架電キュー |
 
 ## chart
 
diff --git a/frontend/src/shared/hooks/useNearBottom.ts b/frontend/src/shared/hooks/useNearBottom.ts
index 1b3d394a0..345e56c4b 100644
--- a/frontend/src/shared/hooks/useNearBottom.ts
+++ b/frontend/src/shared/hooks/useNearBottom.ts
@@ -1,4 +1,5 @@
 import { RefObject, useCallback, useEffect, useRef } from 'react';
+import { pageDistanceToBottom } from '../browser/pageScroller';
 
 /**
  * スクロールが下の端に近づいたら onReach を呼ぶ（v2.2.312 新規。一覧を「下までスクロールしたら続きを読む」画面で共通に使う）。
@@ -6,7 +7,8 @@ import { RefObject, useCallback, useEffect, useRef } from 'react';
  * ─────────────────────────────────────────────
  * ⚠️ 2つの形がある。
  *   ・ref を渡す … その要素（overflow: auto の表の枠）のスクロールを見る。⚠️ 返す onScroll をその要素に付けること
- *   ・ref を渡さない … ブラウザの画面全体（window）のスクロールを見る（自分で scroll の待ち受けを付け外しする）
+ *   ・ref を渡さない … ページ全体のスクロールを見る（自分で scroll の待ち受けを付け外しする）。
+ *     ⚠️ v2.2.369 PC はページの枠（.pl_main）、スマホは window（shared/browser/pageScroller.ts が決める）。
  * ⚠️ enabled が false のあいだは呼ばない（読み込み中・続きが無いとき）。
  * ⚠️ recheck を渡すと、その値が変わったとき（読み終わった・件数が変わった）にも確かめる。
  *   ⚠️ 表が1画面に収まって下の端が見えたままだと、スクロールが起きず続きを読めないため。
@@ -42,14 +44,14 @@ export const useNearBottom = ({ ref, margin = 200, enabled, onReach, recheck }:
             if (el && el.scrollHeight - el.scrollTop - el.clientHeight < m) reach();
             return;
         }
-        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - m) reach();
+        if (pageDistanceToBottom() <= m) reach();
     }, [ref]);
 
-    // 画面全体のときだけ、自分で待ち受ける
+    // ページ全体のときだけ、自分で待ち受ける。⚠️ v2.2.369 枠（.pl_main）の scroll は window に届かないので、document で捕まえる（capture。window のスクロールも届く）
     useEffect(() => {
         if (ref) return undefined;
-        window.addEventListener('scroll', check);
-        return () => window.removeEventListener('scroll', check);
+        document.addEventListener('scroll', check, true);
+        return () => document.removeEventListener('scroll', check, true);
     }, [ref, check]);
 
     // recheck が変わったときにも確かめる（⚠️ 渡されたときだけ）
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index 797e1bc65..6333e6b9e 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.368';
+export const newVersion = '2.2.369';
```
