# デプロイ手順 v2.2.368　土地情報の小さな直し（「一覧」・見た日を出さない）

⚠️ v2.2.367 のあと（v2.2.368 のブランチは main（v2.2.367 マージ済み）から切ってある）。
- 「土地情報」の切り替えボタンの「表」を「**一覧**」にした。
- 「初めて見た日」「最後に見た日」を画面に出さない（一覧の列・「表示する項目」・履歴の小窓）。⚠️ 並びの既定（最後に見た日の新しい順）と、URL の `sort=lastSeen`・`firstSeen` はそのまま使える（② は変えていない）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・業務ガイドの記事「土地情報」 | ① DB `backend/scripts/sql/2026-12-09_update_log_2.2.368.sql` |
| 2 | 土地情報の画面・版の表示 2.2.368 | ① 画面 `frontend` |
| ― | ② VPS・① PHP・拡張機能・環境変数 | **変更なし** |

## 順序
```
1. GitHub で v2.2.368 を production へマージ（PR）
2. ① SQL：2026-12-09_update_log_2.2.368.sql   ← 1回だけ
3. ① 画面：ビルドして上げる
```
- ② は上げなくてよい（`dcp build` 不要）。

### 手順2　【① SQL】
```bash
mysql < 2026-12-09_update_log_2.2.368.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SELECT title, updated_at FROM guide_article WHERE title = '土地情報';
```

### 手順3　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. 【① 画面】注文営業で「土地情報」を開くと、ボタンが「一覧」「地図」。
2. 【① 画面】一覧の見出しと「表示する項目」に「初めて見た日」「最後に見た日」が無い。「履歴」の小窓にも出ない。
3. 版の表示が 2.2.368。

## 確かめたこと（ローカル）
- 画面（Playwright・`localhost:3100`・① を通す。`bk/estate/screen368.cjs`。35項目すべて OK）：v2.2.367 の32項目（表示する項目・まとめて開く・地図の中心と zoom・注文営業だけ・古い URL・営業別契約率・ポータルへ通信しない など）に、ボタンが「一覧」「地図」・見た日が列にも「表示する項目」にも無い・履歴の小窓にも無い、を足した。
- 型チェック（画面）。ローカルの DB には投入済み（update_log no 476・記事）。

## estate_geocode の課金について（確認の結果）
- ② が経緯度を取りに行く先は、**国土地理院の住所検索（`https://msearch.gsi.go.jp/address-search/AddressSearch`）だけ**。キーも契約も無い無料の窓口で、**課金されることは無い**（`features/estateDb/` の中で外へ通信しているのは `geocode.ts` のこの1か所だけ。Google の Geocoding API などは使っていない）。
- 1秒に1件・5分ごとに30件までに抑え、同じ住所は2度問い合わせない。
- ⚠️ 別の話として、画面の**地図の表示**は Google Maps（JavaScript API）を使う（反響MAP と同じキー）。こちらは地図を作った回数（「地図」を押して地図が出た回数）で数える有料の API で、今までの反響MAP と同じ契約の範囲。地図を動かす・拡大する・ピンを出すことでは回数は増えない。v2.2.367 から地図を動かすたびに ② へ読みに行くが、これは自社の ② への通信で Google の課金とは関係ない。

## 次の版でやること
- 特になし（v2.2.367 の「次の版でやること」のまま）。

## 学ぶべき知識（この版の作業から）
### Docker
1. 画面だけの直しは ② のコンテナを作り直さなくてよい。手順書の表で「変更なし」を書いておくと、手を動かす量が分かる。
2. ローカルの開発サーバー（CRA）はコンテナの外で動いている。コンテナを立て直しても画面の型チェックの結果は変わらない。
3. `docker cp` → `docker exec … mariadb < /tmp/ul.sql` は、同じファイル名で上書きされる。流し終えてから次の SQL を置く。

### Linux
1. `git branch --unset-upstream` で、`origin/main` から切ったブランチの追跡先を外せる（そのままだと `git push` が main へ向かうおそれがある）。
2. `git grep -n "fetch("` で、そのフォルダから外へ通信している所を洗い出せる（課金のある API を使っていないかの確認）。
3. `grep` の結果が空のとき、終わりの値は 1（失敗ではなく「見つからない」）。

### Express
1. 画面から列を消しても、② の並べ替えのキー（`lastSeen`）は残しておくと、前に共有された URL がそのまま開ける。
2. 外の API を呼ぶ処理は1つのファイル（`geocode.ts`）に集めておくと、課金や利用条件の確認がそのファイルだけで済む。
3. 定時の処理の間隔・件数（5分ごと・30件・1秒に1件）を定数にしておくと、相手の負担と自社の待ち時間を同じ場所で調整できる。

### SQL
1. 業務ガイドの記事は、タイトルが同じなら上書き（前の内容は guide_history に残る）。タイトルを変えない直しは UPDATE を手で書かなくてよい。
2. update_log の `no` は AUTO_INCREMENT なので、SQL に書かない。
3. 画面に出さなくなった列（first_seen_at・last_seen_at）も、並べ替えや「新着」の判定に使っているので消さない。

### React
1. `String.prototype.replace` の2つ目に文字列を渡すと `$$` が `$` になる（テストの `p.$$eval` が `p.$eval` に化けた）。中身をそのまま入れたいときは関数（`() => 文字列`）で渡す。
2. 列の定義（`ESTATE_COLUMNS`）から1行消すだけで、表の見出し・中身・「表示する項目」がそろって消える（列ごとに書き分けていないため）。
3. 人ごとに残した列の選び方（user_state）に消した列のキーが残っていても、定義に無い列は使われないので害は無い。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 何か |
|---|---|---|
| frontend/src/components/estate/ | Estate.tsx | ボタンの名前「一覧」。使わなくなった CSS（edb_time）を消した |
| 〃 | EstateTable.tsx | 列 firstSeen・lastSeen を消した（EstateColumnKey・ESTATE_COLUMNS・cell） |
| 〃 | EstateHistoryModal.tsx | 初めて見た日／最後に見た日の行を消した |
| 〃 | estateTypes.ts | 使わなくなった dayOf を消した |
| frontend/src/utils/ | version.ts | newVersion 2.2.368 |
| backend/scripts/sql/ | 2026-12-09_update_log_2.2.368.sql（新規） | update_log・業務ガイド |
| backend/scripts/guide/articles/common/ | screen-277.md | 記事「土地情報」：「表」を「一覧」に、並べ替えの見出しから見た日を外した |

## 変更したコード（レビュー用）
```diff
diff --git a/frontend/src/components/estate/Estate.tsx b/frontend/src/components/estate/Estate.tsx
index 9cb3867be..c9cd9a82a 100644
--- a/frontend/src/components/estate/Estate.tsx
+++ b/frontend/src/components/estate/Estate.tsx
@@ -22,7 +22,7 @@ import {
  *   ② estate_list（GET。30件ずつ・表の下までスクロールで続き。usePagedList → shared/hooks/useNearBottom）／
  *   estate_map_points（地図の点。地図の中心と zoom を送り、その周りだけ）／estate_price_history（履歴の小窓）。
  *
- * ⚠️ 表と地図は view（'table' | 'map'。はじめは table）で切り替える。読むのは見ているほうだけ。
+ * ⚠️ 一覧（表）と地図は view（'table' | 'map'。はじめは table）で切り替える。読むのは見ているほうだけ。⚠️ v2.2.368 ボタンの名前は「一覧」（以前は「表」）。
  * ⚠️ 絞り込み・並べ替えは画面の URL にも出す（キーは ② に送るキーと同じ。既定の並び（最後に見た日の新しい順）と空の条件は出さない）。
  *   ⚠️ 地図の中心は URL に出さない（動かすたびに URL が変わるため）。
  * ⚠️ ② だけの表なので予備（POST）は無い。届かないときは「読み込めませんでした」と出す。
@@ -73,7 +73,6 @@ const CSS = `
 .edb_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
 .edb_row:hover > .edb_td { background: #f8fafc; }
 .edb_num { white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; }
-.edb_time { white-space: nowrap; font-variant-numeric: tabular-nums; }
 .edb_title { font-weight: 700; color: #1d4ed8; overflow-wrap: anywhere; }
 .edb_sub { font-size: 11px; color: #9ca3af; overflow-wrap: anywhere; }
 .edb_pill { display: inline-block; border-radius: 999px; font-size: 10.5px; font-weight: 700; padding: 0 7px; margin-right: 4px; white-space: nowrap; }
@@ -286,7 +285,7 @@ const Estate = () => {
                 </div>
 
                 <div className="edb_tabs" role="tablist">
-                    {([['table', '表'], ['map', '地図']] as [View, string][]).map(([v, label]) => (
+                    {([['table', '一覧'], ['map', '地図']] as [View, string][]).map(([v, label]) => (
                         <button key={v} type="button" role="tab" aria-selected={view === v} className={`edb_tab${view === v ? ' is_active' : ''}`}
                             onClick={() => setView(v)}>
                             <i className={`fa-solid ${v === 'table' ? 'fa-table-list' : 'fa-map-location-dot'} me-1`} aria-hidden="true" />{label}
diff --git a/frontend/src/components/estate/EstateHistoryModal.tsx b/frontend/src/components/estate/EstateHistoryModal.tsx
index 9ec8f7ece..907127040 100644
--- a/frontend/src/components/estate/EstateHistoryModal.tsx
+++ b/frontend/src/components/estate/EstateHistoryModal.tsx
@@ -8,6 +8,7 @@ import { CHANGE_LABEL, FIELD_LABEL, STATUS_LABEL, manYen, siteLabel, type Estate
  * 土地情報：1物件の履歴の小窓（v2.2.365）。② estate_price_history（GET）。
  * ⚠️ 新しい順。値下げ・値上げは前後の価格、項目の変化は変わった項目ごとに前→後。⚠️ 見た目の接頭辞は ehm_。
  * ⚠️ v2.2.366 同じ土地のほかの掲載（名寄せ）があれば、履歴の上に出す。
+ * ⚠️ v2.2.368 初めて見た日・最後に見た日は出さない（2026-12-09 の指示。履歴の日時で分かる）。
  */
 const CSS = `
 .ehm_head { font-size: 12px; color: #4b5563; line-height: 1.7; }
@@ -52,7 +53,6 @@ const EstateHistoryModal: React.FC<Props> = ({ id, onClose }) => {
                         <div className="ehm_head">
                             <div className="ehm_title">{l.title || '（物件名なし）'}</div>
                             {siteLabel(l.site)}・{l.address}・{l.priceText}・{l.landAreaText}
-                            <div className="ehm_sub">初めて見た日 {l.firstSeenAt}／最後に見た日 {l.lastSeenAt}</div>
                         </div>
                         {data.group.length > 0 && (
                             <div className="ehm_group">
diff --git a/frontend/src/components/estate/EstateTable.tsx b/frontend/src/components/estate/EstateTable.tsx
index 44383b108..48067b699 100644
--- a/frontend/src/components/estate/EstateTable.tsx
+++ b/frontend/src/components/estate/EstateTable.tsx
@@ -3,7 +3,7 @@ import DataLoading from '../../shared/ui/DataLoading';
 import SortableTh from '../../shared/ui/SortableTh';
 import type { ColumnDef } from '../../shared/hooks/useColumnVisibility';
 import PortalBadge from './PortalBadge';
-import { STATUS_LABEL, TYPE_LABEL, dayOf, siteLabel, type EstateListRow, type EstatePick } from './estateTypes';
+import { STATUS_LABEL, TYPE_LABEL, siteLabel, type EstateListRow, type EstatePick } from './estateTypes';
 
 /**
  * 土地情報の表（v2.2.367 新規。Estate.tsx から分けた）。⚠️ 描くだけ。読み込み・並べ替え・選ぶのは呼ぶ側。
@@ -11,13 +11,14 @@ import { STATUS_LABEL, TYPE_LABEL, dayOf, siteLabel, type EstateListRow, type Es
  * ─────────────────────────────────────────────
  * ⚠️ 列は COLUMNS（表示する項目のチェックボックスで出し入れ。shared/hooks/useColumnVisibility.ts）。物件と選ぶ欄は外せない。
  * ⚠️ 並べ替えのできる列は sortKey を持つ（② の sort と同じキー）。
+ * ⚠️ v2.2.368 初めて見た日・最後に見た日の列は出さない（2026-12-09 の指示）。並びの既定（最後に見た日の新しい順）と URL の sort=lastSeen・firstSeen はそのまま使える。
  * ⚠️ 見た目の CSS は Estate.tsx の edb_。
  * ─────────────────────────────────────────────
  */
 export type EstateSortKey = 'lastSeen' | 'firstSeen' | 'price' | 'tsubo' | 'tsuboPrice';
 export type EstateColumnKey =
     | 'title' | 'portal' | 'address' | 'access' | 'price' | 'tsubo' | 'landArea' | 'tsuboPrice' | 'ratio'
-    | 'company' | 'condition' | 'status' | 'firstSeen' | 'lastSeen' | 'others' | 'history';
+    | 'company' | 'condition' | 'status' | 'others' | 'history';
 
 type EstateColumn = ColumnDef<EstateColumnKey> & { sortKey?: EstateSortKey; num?: boolean; minWidth?: number };
 
@@ -34,8 +35,6 @@ export const ESTATE_COLUMNS: EstateColumn[] = [
     { key: 'company', label: '掲載会社', minWidth: 140 },
     { key: 'condition', label: '建築条件', hidden: true },
     { key: 'status', label: '状態', hidden: true },
-    { key: 'firstSeen', label: '初めて見た日', sortKey: 'firstSeen' },
-    { key: 'lastSeen', label: '最後に見た日', sortKey: 'lastSeen' },
     { key: 'others', label: 'ほかに掲載', minWidth: 130 },
     { key: 'history', label: '履歴' },
 ];
@@ -77,8 +76,6 @@ const cell = (key: EstateColumnKey, r: EstateListRow, onHistory: (id: number) =>
         case 'company': return r.company;
         case 'condition': return r.buildingCondition || '-';
         case 'status': return STATUS_LABEL[r.status] ?? r.status;
-        case 'firstSeen': return dayOf(r.firstSeenAt);
-        case 'lastSeen': return dayOf(r.lastSeenAt);
         case 'others':
             return r.others.length === 0 ? '' : (
                 <div className="edb_others">
@@ -135,7 +132,7 @@ const EstateTable: React.FC<Props> = ({ rows, loading, error, columns, mark, onS
                                 <input type="checkbox" checked={picked.has(r.id)} aria-label={`${r.title || '物件'}を選ぶ`} onChange={() => onTogglePick(toPick(r))} />
                             </td>
                             {columns.map((c) => (
-                                <td key={c.key} className={`edb_td${c.num ? ' edb_num' : ''}${c.sortKey === 'firstSeen' || c.sortKey === 'lastSeen' ? ' edb_time' : ''}`}
+                                <td key={c.key} className={`edb_td${c.num ? ' edb_num' : ''}`}
                                     style={c.minWidth ? { minWidth: c.minWidth } : undefined}>
                                     {cell(c.key, r, onHistory)}
                                 </td>
diff --git a/frontend/src/components/estate/estateTypes.ts b/frontend/src/components/estate/estateTypes.ts
index 21787d35c..c8d8c0951 100644
--- a/frontend/src/components/estate/estateTypes.ts
+++ b/frontend/src/components/estate/estateTypes.ts
@@ -175,5 +175,3 @@ export const EMPTY_FILTER: EstateFilter = { site: '', city: '', type: '', status
 
 /** 万円の表示（1820 → 1,820万円） */
 export const manYen = (v: number | null): string => (v === null ? '-' : `${v.toLocaleString()}万円`);
-/** 日時の表示（日付だけ） */
-export const dayOf = (s: string | null): string => (s ? s.slice(0, 10) : '');
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index a206b9fcf..797e1bc65 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.367';
+export const newVersion = '2.2.368';
```
