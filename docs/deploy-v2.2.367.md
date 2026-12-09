# デプロイ手順 v2.2.367　土地情報（土地情報DB の作り替え・注文営業だけ）＋ 割り算の共通化

⚠️ v2.2.366 のあと（v2.2.367 のブランチは main（v2.2.366 マージ済み）から切ってある）。
- **土地情報**：「土地情報DB」（/estateDb）を `components/estate/` に移して「土地情報」（/estate）に作り替え。**注文営業（category = order）だけ**（左のメニューに見出し「土地情報」→ 項目「土地情報」。ほかの事業はメニューに出ず、URL で開いても「権限がありません」）。
  - 表と地図の切り替え（state `view: 'table' | 'map'`、はじめは表）。表は30件ずつ・下までスクロールで続き（usePagedList → shared の useNearBottom）。
  - 表示する項目をチェックボックスで選ぶ（人ごとに user_state `columns.estate` に残す）。
  - ポータルの印（アットホーム 赤「at」・SUUMO 緑「S」・HOME'S 橙「H」）。ロゴの画像は使っていない。
  - 物件を選んで「まとめて開く」（表のチェック・地図の小窓の「選ぶ」・「見えている物件を選ぶ」）。一度に20件まで（10件を超えると確かめる。超えた分は次に押すと続き）。
  - 地図のピンは価格を書いた吹き出しで、価格帯で5色（＋価格不明の灰色）。② に**地図の中心と zoom を送り、その周りだけ**読む（zoom ごとに幅を変える）。
  - 古い URL（/estateDb?…）は条件を付けたまま /estate へ移す。
- **割り算の共通化（仕様①）**：営業別契約率は v2.2.360 で GET 化・shared 化済み。今回は `rate`・`percent` を `shared/format/ratio.ts` に移し、`staffContractRules.ts` は渡し直すだけ（レガシー）。同じ式を持っていた紹介キャンペーンサマリー・重複反響サマリーも ratio.ts を使う（表示は変わらない）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・estate_listing の索引（lat, lng）・記事「土地情報DB」を「土地情報」に改名・業務ガイドの記事3本・メニュー（menu_item）・テーブル定義書（user_state） | ① DB `backend/scripts/sql/2026-12-09_update_log_2.2.367.sql` |
| 2 | estate_map_points が lat・lng・zoom を受けて中心の周りだけ返す（price・bounds・located・area を足す）。user_state に `columns.estate` | ② `backend-express/src/features/estateDb/list.ts`・`features/userState.ts` |
| 3 | 土地情報の画面・メニュー・共通の部品・版の表示 2.2.367 | ① 画面 `frontend` |
| ― | ① の PHP・拡張機能・環境変数・ライブラリ | **変更なし**（新しい request は無い） |

## 順序
```
1. GitHub で v2.2.367 を production へマージ（PR）
2. ① SQL：2026-12-09_update_log_2.2.367.sql   ← 1回だけ
3. ② VPS：estate_map_points・user_state の更新
4. ① 画面：ビルドして上げる
```
- ② を先に上げる。画面だけ先に上がると、地図は中心を送っても ② が無視して全部返す（動くが重い）。列の選び方は保存できない（400。画面は止まらない）。

### 手順2　【① SQL】
```bash
mysql < 2026-12-09_update_log_2.2.367.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW INDEX FROM estate_listing WHERE Key_name = 'idx_estate_listing_latlng';   -- 2行（lat・lng）
SELECT category, menu_key, heading, label FROM menu_item WHERE menu_key IN ('estate', 'estateDb');   -- order の estate だけ1行
SELECT title FROM guide_article WHERE title LIKE '土地情報%';   -- 土地情報・土地情報DBの拡張機能・土地情報の取り込み状況
```
- ⚠️ `information_schema` は使わない（① では権限エラー）。
- ⚠️ `ADD INDEX IF NOT EXISTS` が ① で文法エラーになったら、`SHOW INDEX` で無いことを確かめてから `IF NOT EXISTS` を外して流す。
- ⚠️ 記事の改名（`UPDATE guide_article SET title = '土地情報' WHERE title = '土地情報DB';`）は記事の SQL より前に入っている。順番を入れ替えない（入れ替えると別の記事として増える）。

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
dcp build express-api
dcp up -d express-api
dcp logs express-api | grep -E "estate_map_points|user_state"
```
- ログの登録一覧に `estate_map_points`・`user_state_save` が出ればよい（`--tail` は付けない）。新しい request・環境変数は無い。

### 手順4　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. 【① 画面】注文営業で開くと、左のメニューに見出し「土地情報」→「土地情報」。顧客管理の中の「土地情報DB」は無くなっている。
2. 【① 画面】建売営業・中古リノベ・不動産企画係では「土地情報」の見出しが出ない。
3. 【① 画面】「土地情報」で、表示する項目の印を外すと列が消え、開き直しても同じ。表のサイトの列に赤・緑・橙の丸。
4. 【① 画面】2件選んで「まとめて開く」→ 2つのタブ（はじめてのときはブラウザのポップアップの許可が要ることがある。案内が出る）。
5. 【① 画面】「地図」で価格の吹き出しのピン。拡大・移動すると、その辺りを読み直す（ブラウザの開発者ツールの Network で `estate_map_points` に lat・lng・zoom が付く）。
6. 【① 画面】古いアドレス `…/dashboard/estateDb?site=suumo` で開くと `…/dashboard/estate?site=suumo` に移る。
7. 【① 画面】営業別契約率・紹介キャンペーンサマリー・重複反響サマリーの率が今までどおり（12.5%・—）。
8. 版の表示が 2.2.367。
- ⚠️ 確かめるときも、ポータルのページを短い時間にたくさん開かない（「まとめて開く」は2〜3件で）。

## 確かめたこと（ローカル）
すべて ① の PHP（`localhost:8080`）を通して確かめた。
- **API**（`bk/estate/api367.cjs`。21項目すべて OK）：トークン無しで 401／中心を送らなければ今までどおり全部（area は null）／bounds は条件に合う物件の範囲／点に priceMin（DB と同じ）／zoom 15・13・11・9・5 で中心から緯度±0.02・0.08・0.3・1.2・4（経度はその2倍）の点だけ・total は条件どおり／zoom 14 と 13 は同じ幅／物件の無い場所（札幌）は0件／読めない中心・範囲外の zoom は中心で絞らない／まとめるときも中心の周りは一覧と同じ代表／サイトで絞るとそのサイトだけ／`columns.estate` を保存して読める・知らない名前は 400／営業別契約率の GET（Master は 200・一般は 403）。
- **画面**（Playwright・`localhost:3100`。`bk/estate/screen367.cjs`。32項目すべて OK）：注文営業のメニューに見出しと項目／はじめは表・30件／はじめの列／サイトの印の色／開発サーバーのエラー表示なし／項目を外す・足す・開き直しても残る／スクロールで続き／2件選んでまとめて開く（開いた URL が一致）／見出しの印で読み込んだ物件をすべて選ぶ／一度に20件まで・開いた分は選択から外れ、もう一度押すと続き／選択を外す／地図は中心と zoom を送る／ピンの色が価格帯どおり／はじめに範囲へ合わせて読み直す／拡大で狭い幅／見えている物件を選ぶ（30件まで）／小窓の「選ぶ」と黒い枠／地図で選んだ物件もまとめて開く／条件を変えると読み直して範囲へ／SUUMO で絞るとピンも SUUMO だけ／表と地図を切り替えても選んだ物件は残る／ブラウザが止めたら案内／古い URL は条件付きで /estate へ／建売・中古・不動産企画係はメニューに無く画面も開けない／営業別契約率の率が出る／**ポータルへは1回も通信していない**（route で止め、window.open は差し替えて開こうとした URL だけ記録）／画面のエラーなし。
- 型チェック（画面・②）。ESLint（今回のファイルは警告なし。App.tsx の3件はもとからのもの）。
- ローカルの DB には投入済み（update_log no 475・索引・メニュー・記事・定義書）。
- ⚠️ ファイルを `git mv` で移したあと、開発サーバーの型チェックが古い結果（`Cannot find module './EstateHistoryModal'`）を出し続けた。開発サーバーを立て直すと消えた（`tsc` は通っていた）。

## 決めたこと・判断したこと（2026-12-09）
- 新しい画面は作らず、v2.2.365〜366 の「土地情報DB」を `components/estate/` に移して作り替えた（同じ物件の画面が2つ並ばないように。利用者の承認）。
- 「ポータルサイトへ一括ジャンプ」は、物件を選んで各ポータルのページをまとめて開く形（A。利用者の決定）。
- 「土地情報」は注文営業（category = order）だけ（2026-12-09 の追加の指示）。メニュー（menuDefaults.ts）と画面（headerScreens.tsx の allow）と業務ガイドの「開く」ボタン（GUIDE_SCREENS の divisions）の3か所でそろえた。⚠️ ② の estate_list などはログインしていれば読める（画面で絞っている）。拡張機能・取り込み状況（Master）は全事業のまま。
- ロゴの画像は使わず、各社の色の丸と略字にした（画像をポータルから取ってこないため。社内の管理用なので色は各社に近づけた）。
- 地図の読む幅（緯度の片側）：zoom 15〜 0.02°／13〜14 0.08°／11〜12 0.3°／9〜10 1.2°／〜8 4°。経度はその2倍（横長の地図のため）。中心は幅の 1/4 刻みに丸め、zoom は境目に丸めて送る（少し動かしただけでは読み直さない）。1回に返す点は2000件まで。
- 「まとめて開く」は一度に20件まで（ブラウザが重くならないように・ポータルのボット判定を避けるため）。
- 仕様①：営業別契約率は v2.2.360 で GET 化済み（初期値は今の期・開いている事業の部門、条件が変わるたびに GET）。今回は割り算だけを共通にし、丸め方の違う古い関数（toFixed だけ・切り上げ・整数）は数字が 0.1 ずれるので置き換えていない。
- ⚠️ 2日たった手順書（deploy-v2.2.322・343・353）は、利用者のローカルの直しが入っているので oldDocument へ動かしていない（動かすと直しが一緒に移る。322 には秘密の値がある）。

## estate_geocode を手で取りに行く（質問への答え）
② の定時の処理（5分ごと・1回に住所30件・1秒に1件）と同じものを1回だけ呼ぶ。`looked: 0` になるまで繰り返せば残りが無くなる。
```bash
# ② VPS（本番のコンテナは dist だけ。⚠️ 本番では未確認の形）
dcp exec express-api node -e "require('./dist/features/estateDb/geocode').geocodeBatch().then((r) => { console.log(r); process.exit(0); })"
```
- 調べ直すときは、先に `DELETE FROM estate_geocode WHERE address = '…';` と、物件の位置を空に戻す UPDATE（`SET lat = NULL, lng = NULL, geo_source = 'none' WHERE geo_source = 'address' AND CONCAT(pref, city, town) = '…'`。① では `SQL_SAFE_UPDATES` を 0/1 で挟む）。

## 次の版でやること
- 「土地情報」で、表の行の「選ぶ」を同じ土地のほかの掲載にも広げるか（今は代表の掲載だけ）。
- 地図の点が2000件を超える場所が出てきたら、② で点をまとめて返す形（グリッドの件数）を考える。
- 丸め方の違う率の関数（TrackingVendorFunnel・MetaAdsTable の pct など）を ratio.ts にそろえるか（数字が 0.1 変わるので利用者の確認が要る）。

## 学ぶべき知識（この版の作業から）
### Docker
1. 開発用のコンテナ（`development` ステージ）は `src/` と `tsx` があるので `npx tsx -e` で関数を呼べるが、本番（`production` ステージ）は `dist/` と本番の依存だけなので `node -e "require('./dist/…')"` で呼ぶ。
2. `dcp exec` で動かした処理は、動いている ② の定時の処理とは別のプロセス。前の回が終わっていなければ飛ばす旗（`running`）は共有されない。
3. ② のコードを直すと、開発用のコンテナは保存しただけで読み直す（tsx watch）。ライブラリを足していなければ作り直しは要らない。

### Linux
1. `netstat -ano | grep ":3100 "` で、そのポートで待っているプロセスの番号が分かる（Windows では Git Bash でも使える）。
2. 子のプロセスごと止めるのは `taskkill //PID 番号 //T //F`（Git Bash では `/` を `//` と書く。`/` のままだとパスに変換される）。
3. `git mv` は「消して足す」を1つの移動として記録する。`git diff --cached -M` で移動と中身の差分を一緒に見られる。

### Express
1. GET の条件を足すときは、無いときに今までどおり動くようにする（`lat`・`lng`・`zoom` のどれかが読めなければ中心で絞らない）。画面と ② を別々に上げても壊れない。
2. 応答に「読んだ範囲（area）」と「条件全体の範囲（bounds）」を分けて返すと、画面は「この辺りの件数」と「条件に合う物件の範囲へ移動」を両方出せる。
3. 保存できる名前の一覧（USER_STATE_KEYS）で受ける形にしておくと、知らない名前は 400 で断れる（勝手に何でも保存されない）。

### SQL
1. `lat BETWEEN ? AND ? AND lng BETWEEN ? AND ?` の四角で絞るときは `(lat, lng)` の複合索引が効く（先頭の lat の範囲で絞り、lng は索引の中で比べる）。
2. `MIN(lat)・MAX(lat)・MIN(lng)・MAX(lng)` を1回の集計で取ると、条件に合う点の範囲（地図の fitBounds）が分かる。
3. 記事の名前を変えるときは `UPDATE … SET title = '新' WHERE title = '旧'` を先に流す（タイトルで探して上書きする作りなので、順番を逆にすると別の記事が増える）。

### React
1. 地図のように「動かし終わり（idle）」が何度も起きるものは、値を丸めてから state に入れ、同じ値なら前の state を返す（`setViewport((cur) => 同じなら cur)`）。読み直しが無駄に起きない。
2. 「条件を変えたあとに届いたデータ」だけに反応するには、変えたときに持っていたデータ（参照）を覚えておき、それと違う参照が来たら動く（`fitFrom`）。古いデータの範囲に地図を合わせない。
3. ブラウザの `window.open` は人のクリックの中でしか許されず、2つ目からは止められることがある。`noopener` を3つ目に渡すと開けても `null` が返るので、開いたあとに `opener = null` にして、止められた数を数える。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 何か |
|---|---|---|
| backend-express/src/features/estateDb/ | **list.ts** | runEstateMapPoints（lat・lng・zoom で中心の周り。priceMin・located・area・bounds）。SPAN_BY_ZOOM・latSpanOf・viewOf・MAX_POINTS_IN_VIEW |
| backend-express/src/features/ | **userState.ts** | USER_STATE_KEYS に columns.estate |
| frontend/src/components/estate/ | **Estate.tsx**（estateDb/EstateDb.tsx を移して作り替え） | 表／地図（view）・表示する項目・選んでまとめて開く（picks・openPicked）・地図の中心（viewport）・条件を変えたら範囲へ（fitFrom） |
| 〃 | **EstateTable.tsx**（新規） | 表。ESTATE_COLUMNS・cell・toPick |
| 〃 | **EstateMap.tsx**（作り替え） | 価格の吹き出しのピン・中心と zoom を知らせる（toViewport）・範囲へ合わせる（fitTo）・選ぶ（pickVisible） |
| 〃 | **PortalBadge.tsx**（新規） | ポータルの印（PortalBadge・portalBadgeEl） |
| 〃 | **EstateDbRedirect.tsx**（新規） | /estateDb → /estate |
| 〃 | estateTypes.ts（estateDbTypes.ts を移した）・EstateHistoryModal.tsx（移した） | PORTAL_STYLE・PRICE_BANDS・priceColor・spanBandOf・EstateBounds・EstateViewport・EstatePick |
| frontend/src/shared/ | **format/ratio.ts**・**hooks/useColumnVisibility.ts**・**ui/ColumnToggle.tsx**・**browser/openTabs.ts**（新規）・README.md・userState/keys.ts | 共通の部品 |
| frontend/src/shared/staffContract/ | staffContractRules.ts | rate・percent を ratio.ts から渡し直す（レガシー） |
| frontend/src/components/ | header/activity/StaffContractRate.tsx・introductory/IntroductorySummary.tsx・header/inquiry/DuplicateInquirySummary.tsx | ratio.ts を使う |
| frontend/src/ | App.tsx・components/header/headerScreens.tsx・components/menu/menuDefaults.ts・components/guide/guideScreens.ts | 経路・注文営業だけ・メニュー・業務ガイドの画面キー |
| frontend/src/utils/ | **version.ts** | newVersion 2.2.367 |
| backend/scripts/sql/ | **2026-12-09_update_log_2.2.367.sql**（新規） | update_log・索引・記事の改名・メニュー・業務ガイド・定義書 |
| backend/scripts/guide/articles/common/ | screen-277.md・screen-275.md・screen-104.md | 業務ガイド |
| backend/scripts/tabledef/tables/ | user_state.md | 定義書 |

## 業務ガイドの記事
- 「**土地情報**」（「土地情報DB」から改名）：開き方（見出し「土地情報」・注文営業だけ）、表と地図の切り替え、表（ポータルの印の色）、「表示する項目」、「選んだ物件をまとめて開く」（ポップアップの許可・ボット判定の注意）、地図（価格の色・その辺りを読み込む・範囲へ・点線の枠）、URL（古いアドレスも移る）。
- 「**土地情報DBの拡張機能**」：リンクを [[土地情報]] に。
- 「**左のメニュー**」：見出し「土地情報」（注文営業だけ）。顧客管理・不動産企画係から「土地情報DB」を外した。

## テーブル定義書
- **user_state**：state_key に columns.estate（列は変わらない）。
- estate_listing の列は変わらない（索引 idx_estate_listing_latlng を足しただけ）。

## 変更したコード（レビュー用）
### frontend/src/components/estate/Estate.tsx（新規。components/estateDb/EstateDb.tsx を移して作り替え）
```tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePagedList } from '../../shared/hooks/usePagedList';
import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
import { useColumnVisibility } from '../../shared/hooks/useColumnVisibility';
import ColumnToggle from '../../shared/ui/ColumnToggle';
import { openTabs } from '../../shared/browser/openTabs';
import { useListUrlSync } from '../database/listUrl';
import EstateHistoryModal from './EstateHistoryModal';
import EstateMap from './EstateMap';
import EstateTable, { ESTATE_COLUMNS, toPick, type EstateSortKey } from './EstateTable';
import PortalBadge from './PortalBadge';
import {
    EMPTY_FILTER, FILTER_KEYS, RECENT_LABEL, SITE_LABEL, TYPE_LABEL,
    type EstateFilter, type EstateListMeta, type EstateListRow, type EstatePick, type EstatePoints, type EstateSite, type EstateViewport,
} from './estateTypes';

/**
 * 土地情報（v2.2.365 新規「土地情報DB」。v2.2.367 で components/estate/ に移して作り替え）。左のメニュー「土地情報」→「土地情報」（ページ '/estate'。header/headerScreens.tsx）。
 *
 * ─────────────────────────────────────────────
 *   社員が Chrome の拡張機能（estate-collector/）でポータルの土地の一覧を見て集めた物件を、絞り込んで表と地図で探す。
 *   ② estate_list（GET。30件ずつ・表の下までスクロールで続き。usePagedList → shared/hooks/useNearBottom）／
 *   estate_map_points（地図の点。地図の中心と zoom を送り、その周りだけ）／estate_price_history（履歴の小窓）。
 *
 * ⚠️ 表と地図は view（'table' | 'map'。はじめは table）で切り替える。読むのは見ているほうだけ。
 * ⚠️ 絞り込み・並べ替えは画面の URL にも出す（キーは ② に送るキーと同じ。既定の並び（最後に見た日の新しい順）と空の条件は出さない）。
 *   ⚠️ 地図の中心は URL に出さない（動かすたびに URL が変わるため）。
 * ⚠️ ② だけの表なので予備（POST）は無い。届かないときは「読み込めませんでした」と出す。
 * ⚠️ 表に出す列はチェックボックスで選ぶ（人ごとに残す。user_state 'columns.estate'）。
 * ⚠️ 物件を選んで「まとめて開く」で、各ポータルのページを新しいタブで開く（表のチェック・地図の小窓の「選ぶ」・「見えている物件を選ぶ」）。
 *   ⚠️ 選んだ物件は、条件を変えても表と地図を切り替えても残る（外すのは「選択を外す」）。一度に開くのは OPEN_MAX 件まで。
 * ⚠️ 条件を変えたら、地図は条件に合う物件の範囲に合わせて動く（fitFrom）。
 * ⚠️ 既定で同じ土地（名寄せ）を1行にまとめ、いちばん安い掲載を出す（「同じ土地をまとめる」を外すと group=off で掲載ごと）。
 * ⚠️ 見た目は GoogleReview.tsx・EstateImportStatus.tsx に合わせる（接頭辞 edb_）。⚠️ 閉じるボタンは無い（ページ）。
 * ─────────────────────────────────────────────
 */
type View = 'table' | 'map';
const DEFAULT_SORT: { sort: EstateSortKey; dir: 'asc' | 'desc' } = { sort: 'lastSeen', dir: 'desc' };
const SORT_KEYS: EstateSortKey[] = ['lastSeen', 'firstSeen', 'price', 'tsubo', 'tsuboPrice'];
/** 並べ替えの最初の向き（価格・坪単価は安い順から） */
const FIRST_DIR: Record<EstateSortKey, 'asc' | 'desc'> = { lastSeen: 'desc', firstSeen: 'desc', price: 'asc', tsubo: 'desc', tsuboPrice: 'asc' };
/** まとめて開くときに一度に開く数・確かめる数 */
const OPEN_MAX = 20;
const OPEN_CONFIRM = 10;

const noFallback = async (): Promise<never> => { throw new Error('estate_list は ② だけ（予備なし）'); };

const CSS = `
.edb_wrap { font-size: 13px; color: #1f2937; height: 100%; display: flex; flex-direction: column; padding: 12px 40px 20px; box-sizing: border-box; overflow: auto; }
.edb_inner { width: 100%; max-width: 1600px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
.edb_note { font-size: 11px; color: #6b7280; }
.edb_bar { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; }
.edb_label { font-size: 11px; color: #6b7280; margin-bottom: 2px; }
.edb_range { display: flex; align-items: center; gap: 4px; }
.edb_range input { width: 80px; }
.edb_kpi { display: flex; gap: 10px; flex-wrap: wrap; }
.edb_kpi_card { flex: 1 1 140px; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; cursor: pointer; text-align: left; }
.edb_kpi_card:hover { border-color: #93c5fd; }
.edb_kpi_label { font-size: 11px; color: #6b7280; }
.edb_kpi_value { font-size: 20px; font-weight: 700; line-height: 1.2; font-variant-numeric: tabular-nums; }
.edb_kpi_value.is_new { color: #b91c1c; }
.edb_kpi_value.is_down { color: #c2410c; }
.edb_kpi_value.is_check { color: #b45309; }
.edb_tabs { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.edb_tab { border: 1px solid #d1d5db; background: #fff; color: #374151; border-radius: 999px; padding: 4px 14px; font-size: 12px; font-weight: 700; cursor: pointer; }
.edb_tab.is_active { background: #1d4ed8; border-color: #1d4ed8; color: #fff; }
.edb_count { font-size: 12px; color: #4b5563; margin-left: 8px; }
.edb_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; }
.edb_caution { font-size: 11px; color: #92400e; line-height: 1.8; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 8px 12px; }
.edb_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; max-height: calc(100vh - 330px); min-height: 260px; }
.edb_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.edb_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 9px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
.edb_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
.edb_row:hover > .edb_td { background: #f8fafc; }
.edb_num { white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; }
.edb_time { white-space: nowrap; font-variant-numeric: tabular-nums; }
.edb_title { font-weight: 700; color: #1d4ed8; overflow-wrap: anywhere; }
.edb_sub { font-size: 11px; color: #9ca3af; overflow-wrap: anywhere; }
.edb_pill { display: inline-block; border-radius: 999px; font-size: 10.5px; font-weight: 700; padding: 0 7px; margin-right: 4px; white-space: nowrap; }
.edb_pill.is_new { background: #fee2e2; color: #991b1b; }
.edb_pill.is_down { background: #ffedd5; color: #9a3412; }
.edb_pill.is_up { background: #e0e7ff; color: #3730a3; }
.edb_pill.is_check { background: #fef3c7; color: #92400e; }
.edb_pill.is_type { background: #f1f5f9; color: #334155; }
.edb_link { border: none; background: none; padding: 0; color: #1d4ed8; cursor: pointer; font: inherit; white-space: nowrap; }
.edb_link:hover { text-decoration: underline; }
.edb_empty { text-align: center; color: #9ca3af; padding: 32px 0; }
.edb_others { font-size: 11px; color: #6b7280; margin-top: 2px; }
.edb_others a { color: #1d4ed8; margin-right: 8px; white-space: nowrap; display: inline-flex; align-items: center; gap: 3px; }
.edb_picks { display: flex; align-items: center; gap: 8px 12px; flex-wrap: wrap; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 8px 14px; font-size: 12px; }
.edb_picks_count { display: inline-flex; align-items: center; gap: 4px; }
.edb_pick_td { width: 34px; text-align: center; }
.edb_row.is_picked > .edb_td { background: #eff6ff; }
.edb_check { display: flex; align-items: center; gap: 5px; font-size: 12px; color: #374151; height: 31px; cursor: pointer; }
@media (max-width: 900px) { .edb_wrap { padding: 12px 16px 16px; } }
`;

const Estate = () => {
    /** 開いたときの URL の条件（⚠️ state の初期値にだけ使う） */
    const [initUrl] = useState(() => new URLSearchParams(window.location.search));
    const initial = useMemo(() => {
        const f = { ...EMPTY_FILTER };
        FILTER_KEYS.forEach((k) => { f[k] = initUrl.get(k) ?? ''; });
        const sort = SORT_KEYS.includes(initUrl.get('sort') as EstateSortKey) ? (initUrl.get('sort') as EstateSortKey) : DEFAULT_SORT.sort;
        const dir: 'asc' | 'desc' = initUrl.get('dir') === 'asc' ? 'asc' : initUrl.get('dir') === 'desc' ? 'desc' : DEFAULT_SORT.dir;
        return { f, sort, dir };
    }, [initUrl]);
    /** 入力欄（⚠️ 数・言葉の欄は「表示」で cond に移す。選ぶ欄はすぐ移す） */
    const [filter, setFilter] = useState<EstateFilter>(initial.f);
    /** ② に送っている条件 */
    const [cond, setCond] = useState<EstateFilter>(initial.f);
    const [sort, setSort] = useState<{ sort: EstateSortKey; dir: 'asc' | 'desc' }>({ sort: initial.sort, dir: initial.dir });
    const [view, setView] = useState<View>('table');
    const [historyId, setHistoryId] = useState<number | null>(null);
    /** 地図の中心（EstateMap が丸めて知らせる。null のあいだは地図の点を読まない） */
    const [viewport, setViewport] = useState<EstateViewport | null>(null);
    /** まとめて開くために選んだ物件（id → 物件） */
    const [picks, setPicks] = useState<Map<number, EstatePick>>(() => new Map());
    const [openNote, setOpenNote] = useState('');
    const columns = useColumnVisibility(ESTATE_COLUMNS, 'columns.estate');

    /** ② に送る絞り込み（⚠️ 空の条件は送らない。地図も同じ） */
    const filterParams = useMemo(() => {
        const p: Record<string, string> = {};
        FILTER_KEYS.forEach((k) => { if (cond[k] !== '') p[k] = cond[k]; });
        return p;
    }, [cond]);
    const listParams = useMemo(() => (
        sort.sort === DEFAULT_SORT.sort && sort.dir === DEFAULT_SORT.dir ? filterParams : { ...filterParams, sort: sort.sort, dir: sort.dir }
    ), [filterParams, sort]);
    useListUrlSync(listParams, 1, 20, []);

    const tableWrapRef = useRef<HTMLDivElement>(null);
    const { rows, total, meta, loading, error, onScroll } = usePagedList<EstateListRow>({
        request: 'estate_list', params: listParams, scrollRef: tableWrapRef, fallback: noFallback, scrollEnabled: view === 'table',
    });
    const info = meta.kpi ? (meta as unknown as EstateListMeta) : null;
    const mapParams = useMemo(() => ({ ...filterParams, ...(viewport ?? {}) }), [filterParams, viewport]);
    const map = useGatewayGet<EstatePoints>('estate_map_points', mapParams, { enabled: view === 'map' && viewport !== null });

    /**
     * 条件を変えたら、そのあとに届いた地図の点の範囲へ地図を合わせる。
     * ⚠️ fitFrom は「条件を変えたときに持っていた点」（undefined は合わせ終わり）。それと違う点が届いたら合わせる（古い点の範囲に合わせない）。
     */
    const mapDataRef = useRef<EstatePoints | null>(null);
    mapDataRef.current = map.data;
    const [fitFrom, setFitFrom] = useState<EstatePoints | null | undefined>(null);
    const filterKey = JSON.stringify(filterParams);
    useEffect(() => { setFitFrom(mapDataRef.current); }, [filterKey]);
    const fitReady = fitFrom !== undefined && !map.loading && map.data !== null && map.data !== fitFrom;
    useEffect(() => { if (fitReady && !map.data?.bounds) setFitFrom(undefined); }, [fitReady, map.data]);
    const onFitted = useCallback(() => setFitFrom(undefined), []);
    const onViewport = useCallback((v: EstateViewport) => {
        setViewport((cur) => (cur && cur.lat === v.lat && cur.lng === v.lng && cur.zoom === v.zoom ? cur : v));
    }, []);

    const picked = useMemo(() => new Set(picks.keys()), [picks]);
    const togglePick = useCallback((p: EstatePick) => setPicks((cur) => {
        const next = new Map(cur);
        if (next.has(p.id)) next.delete(p.id); else next.set(p.id, p);
        return next;
    }), []);
    const pickMany = useCallback((list: EstatePick[]) => setPicks((cur) => {
        const next = new Map(cur);
        list.forEach((p) => next.set(p.id, p));
        return next;
    }), []);
    const pickRows = useCallback((list: EstateListRow[], pick: boolean) => {
        if (pick) { pickMany(list.map(toPick)); return; }
        setPicks((cur) => {
            const next = new Map(cur);
            list.forEach((r) => next.delete(r.id));
            return next;
        });
    }, [pickMany]);
    const pickCounts = useMemo(() => {
        const c: Partial<Record<EstateSite, number>> = {};
        picks.forEach((p) => { c[p.site as EstateSite] = (c[p.site as EstateSite] ?? 0) + 1; });
        return c;
    }, [picks]);

    /** 選んだ物件のページをまとめて開く（⚠️ 押した操作の中で開く。ブラウザが止めたら知らせる） */
    const openPicked = () => {
        const list = Array.from(picks.values());
        const n = Math.min(list.length, OPEN_MAX);
        if (n > OPEN_CONFIRM && !window.confirm(`${n} 件のページを新しいタブで開きます。よろしいですか？`)) return;
        const r = openTabs(list.map((p) => p.url), OPEN_MAX);
        const notes: string[] = [`${r.opened} 件を開きました。`];
        if (r.blocked > 0) notes.push(`ブラウザが ${r.blocked} 件を止めました。アドレス欄の右のアイコンから、このサイトのポップアップを「常に許可」にして、もう一度押してください。`);
        // ⚠️ 開ききれなかったとき（20件を超える）は、開けた物件を選択から外す（もう一度押すと続きが開く）。⚠️ ブラウザに止められたときは外さない（開いていないため）
        if (r.skipped > 0 && r.blocked === 0) {
            const done = new Set(list.slice(0, OPEN_MAX).map((p) => p.id));
            setPicks((cur) => new Map(Array.from(cur).filter(([id]) => !done.has(id))));
            notes.push(`一度に開くのは ${OPEN_MAX} 件までです。開いた物件は選択から外しました（残り ${r.skipped} 件。もう一度押すと続きを開きます）。`);
        } else if (r.skipped > 0) {
            notes.push(`一度に開くのは ${OPEN_MAX} 件までです（${r.skipped} 件は開いていません）。`);
        }
        setOpenNote(notes.join(''));
    };
    const clearPicks = () => { setPicks(new Map()); setOpenNote(''); };

    const apply = (patch: Partial<EstateFilter> = {}) => {
        const next = { ...filter, ...patch };
        setFilter(next);
        setCond(next);
    };
    const toggleSort = (key: EstateSortKey) =>
        setSort((s) => (s.sort === key ? { sort: key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { sort: key, dir: FIRST_DIR[key] }));
    const mark = (key: EstateSortKey) => (sort.sort === key ? (sort.dir === 'asc' ? '▲' : '▼') : '');

    const kpi = (label: string, value: number, tone: string, patch: Partial<EstateFilter>) => (
        <button type="button" className="edb_kpi_card" title="押すとこの条件で絞ります" onClick={() => apply({ ...EMPTY_FILTER, group: filter.group, ...patch })}>
            <div className="edb_kpi_label">{label}</div>
            <div className={`edb_kpi_value${tone ? ` is_${tone}` : ''}`}>{value.toLocaleString()}</div>
        </button>
    );
    const select = (key: keyof EstateFilter, label: string, options: [string, string][], width: number, empty = 'すべて') => (
        <div>
            <div className="edb_label">{label}</div>
            <select className="form-select form-select-sm" style={{ width }} value={filter[key]} aria-label={label}
                onChange={(e) => apply({ [key]: e.target.value })}>
                <option value="">{empty}</option>
                {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
        </div>
    );
    const range = (label: string, minKey: keyof EstateFilter, maxKey: keyof EstateFilter, unit: string) => (
        <div>
            <div className="edb_label">{label}（{unit}）</div>
            <div className="edb_range">
                <input type="number" min={0} className="form-control form-control-sm" value={filter[minKey]} aria-label={`${label}の下限`}
                    onChange={(e) => setFilter((f) => ({ ...f, [minKey]: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} />
                <span className="edb_note">〜</span>
                <input type="number" min={0} className="form-control form-control-sm" value={filter[maxKey]} aria-label={`${label}の上限`}
                    onChange={(e) => setFilter((f) => ({ ...f, [maxKey]: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} />
            </div>
        </div>
    );

    return (
        <div className="edb_wrap">
            <style>{CSS}</style>
            <div className="edb_inner">
                <div className="edb_note">
                    社員が Chrome の拡張機能「土地情報DB 取り込み」でアットホーム・SUUMO・HOME'S の土地の一覧を見たときに集まった物件です。
                    見ていないエリア・ページの物件は入りません。
                </div>

                {info && (
                    <div className="edb_kpi">
                        {kpi('掲載中', info.kpi.active, '', {})}
                        {kpi('今日の新着', info.kpi.newToday, 'new', { recent: 'new1' })}
                        {kpi('この7日の値下げ', info.kpi.priceDownWeek, 'down', { recent: 'down7' })}
                        {kpi('要確認', info.kpi.check, 'check', { status: 'check' })}
                    </div>
                )}

                <div className="edb_bar">
                    {select('site', 'サイト', Object.entries(SITE_LABEL), 130)}
                    {select('city', '市区町村', (info?.cities ?? []).map((c) => [c.city, `${c.city}（${c.count}）`]), 170)}
                    {select('type', '区分', Object.entries(TYPE_LABEL), 120)}
                    {range('価格', 'priceMin', 'priceMax', '万円')}
                    {range('坪数', 'tsuboMin', 'tsuboMax', '坪')}
                    {select('recent', '期間', Object.entries(RECENT_LABEL), 150, '指定なし')}
                    <div>
                        <div className="edb_label">状態</div>
                        <select className="form-select form-select-sm" style={{ width: 110 }} value={filter.status} aria-label="状態"
                            onChange={(e) => apply({ status: e.target.value })}>
                            <option value="">掲載中</option>
                            <option value="check">要確認</option>
                            <option value="ended">終了</option>
                            <option value="all">すべて</option>
                        </select>
                    </div>
                    <div>
                        <div className="edb_label">言葉（物件名・所在地・会社・交通）</div>
                        <input type="search" className="form-control form-control-sm" style={{ width: 200 }} value={filter.q} aria-label="言葉"
                            onChange={(e) => setFilter((f) => ({ ...f, q: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} />
                    </div>
                    <label className="edb_check" title="同じ土地が複数のサイトに出ているときは、いちばん安い掲載を1行だけ出します">
                        <input type="checkbox" checked={filter.group !== 'off'} onChange={(e) => apply({ group: e.target.checked ? '' : 'off' })} />
                        同じ土地をまとめる
                    </label>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => apply()}>表示</button>
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => apply({ ...EMPTY_FILTER })}>条件を消す</button>
                </div>

                <div className="edb_tabs" role="tablist">
                    {([['table', '表'], ['map', '地図']] as [View, string][]).map(([v, label]) => (
                        <button key={v} type="button" role="tab" aria-selected={view === v} className={`edb_tab${view === v ? ' is_active' : ''}`}
                            onClick={() => setView(v)}>
                            <i className={`fa-solid ${v === 'table' ? 'fa-table-list' : 'fa-map-location-dot'} me-1`} aria-hidden="true" />{label}
                        </button>
                    ))}
                    {view === 'table' && <span className="edb_count"><b>{total.toLocaleString()}</b> 件{cond.group !== 'off' && '（同じ土地はまとめて1件）'}</span>}
                </div>

                {picks.size > 0 && (
                    <div className="edb_picks" role="region" aria-label="選んだ物件">
                        <span>選んだ物件 <b>{picks.size.toLocaleString()}</b> 件</span>
                        {(Object.keys(SITE_LABEL) as EstateSite[]).filter((s) => pickCounts[s]).map((s) => (
                            <span key={s} className="edb_picks_count"><PortalBadge site={s} size={16} />{pickCounts[s]}</span>
                        ))}
                        <button type="button" className="btn btn-sm btn-primary" onClick={openPicked}>
                            <i className="fa-solid fa-arrow-up-right-from-square me-1" aria-hidden="true" />まとめて開く
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={clearPicks}>選択を外す</button>
                        {openNote !== '' && <span className="edb_note">{openNote}</span>}
                    </div>
                )}

                {error !== '' && <div className="edb_error" role="alert">{error}</div>}

                {view === 'map' && (
                    <EstateMap
                        data={map.data} loading={map.loading} error={map.error} onHistory={setHistoryId}
                        onViewport={onViewport} initialView={viewport}
                        fitBounds={fitReady ? map.data?.bounds ?? null : null} onFitted={onFitted}
                        picked={picked} onTogglePick={togglePick} onPickMany={pickMany}
                    />
                )}

                {view === 'table' && (
                    <>
                        <ColumnToggle columns={ESTATE_COLUMNS} visible={columns.visible} onToggle={columns.toggle} onReset={columns.reset} />
                        <EstateTable
                            rows={rows} loading={loading} error={error} columns={columns.visibleColumns} mark={mark} onSort={toggleSort}
                            picked={picked} onTogglePick={togglePick} onPickRows={pickRows} onHistory={setHistoryId}
                            wrapRef={tableWrapRef} onScroll={onScroll}
                        />
                    </>
                )}

                <div className="edb_caution">
                    価格・坪数で絞るときは、幅のある物件（分譲地など）は下限で比べます。価格や面積の分からない物件は、その条件を付けると出ません。
                    物件名を押すとポータルの詳しいページが開きます。「新着」「値下げ」の印は直近7日のものです。
                    「同じ土地をまとめる」では、所在地・面積・価格が同じとみられる複数のサイトの掲載を1件にし、いちばん安い掲載を出します（ほかの掲載は「ほかに掲載」の列）。
                    物件を選んで「まとめて開く」を押すと、各ポータルのページを新しいタブで開きます（一度に {OPEN_MAX} 件まで）。
                </div>
            </div>

            <EstateHistoryModal id={historyId} onClose={() => setHistoryId(null)} />
        </div>
    );
};

export default Estate;
```

### frontend/src/components/estate/EstateTable.tsx（新規）
```tsx
import React from 'react';
import DataLoading from '../../shared/ui/DataLoading';
import SortableTh from '../../shared/ui/SortableTh';
import type { ColumnDef } from '../../shared/hooks/useColumnVisibility';
import PortalBadge from './PortalBadge';
import { STATUS_LABEL, TYPE_LABEL, dayOf, siteLabel, type EstateListRow, type EstatePick } from './estateTypes';

/**
 * 土地情報の表（v2.2.367 新規。Estate.tsx から分けた）。⚠️ 描くだけ。読み込み・並べ替え・選ぶのは呼ぶ側。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 列は COLUMNS（表示する項目のチェックボックスで出し入れ。shared/hooks/useColumnVisibility.ts）。物件と選ぶ欄は外せない。
 * ⚠️ 並べ替えのできる列は sortKey を持つ（② の sort と同じキー）。
 * ⚠️ 見た目の CSS は Estate.tsx の edb_。
 * ─────────────────────────────────────────────
 */
export type EstateSortKey = 'lastSeen' | 'firstSeen' | 'price' | 'tsubo' | 'tsuboPrice';
export type EstateColumnKey =
    | 'title' | 'portal' | 'address' | 'access' | 'price' | 'tsubo' | 'landArea' | 'tsuboPrice' | 'ratio'
    | 'company' | 'condition' | 'status' | 'firstSeen' | 'lastSeen' | 'others' | 'history';

type EstateColumn = ColumnDef<EstateColumnKey> & { sortKey?: EstateSortKey; num?: boolean; minWidth?: number };

export const ESTATE_COLUMNS: EstateColumn[] = [
    { key: 'title', label: '物件', fixed: true, minWidth: 240 },
    { key: 'portal', label: 'サイト' },
    { key: 'address', label: '所在地', minWidth: 160 },
    { key: 'access', label: '交通', minWidth: 160 },
    { key: 'price', label: '価格', sortKey: 'price', num: true },
    { key: 'tsubo', label: '坪数', sortKey: 'tsubo', num: true },
    { key: 'landArea', label: '土地面積', hidden: true, num: true },
    { key: 'tsuboPrice', label: '坪単価', sortKey: 'tsuboPrice', num: true },
    { key: 'ratio', label: '建ぺい／容積', num: true },
    { key: 'company', label: '掲載会社', minWidth: 140 },
    { key: 'condition', label: '建築条件', hidden: true },
    { key: 'status', label: '状態', hidden: true },
    { key: 'firstSeen', label: '初めて見た日', sortKey: 'firstSeen' },
    { key: 'lastSeen', label: '最後に見た日', sortKey: 'lastSeen' },
    { key: 'others', label: 'ほかに掲載', minWidth: 130 },
    { key: 'history', label: '履歴' },
];

/** 直近7日の印（新着・値下げ・値上げ） */
const isRecent = (s: string | null, days = 7): boolean => {
    if (!s) return false;
    const t = Date.parse(s.replace(' ', 'T') + '+09:00');
    return Number.isFinite(t) && Date.now() - t < days * 86400e3;
};

export const toPick = (r: EstateListRow): EstatePick => ({ id: r.id, site: r.site, url: r.url, title: r.title });

const cell = (key: EstateColumnKey, r: EstateListRow, onHistory: (id: number) => void): React.ReactNode => {
    switch (key) {
        case 'title':
            return (
                <>
                    <div>
                        {isRecent(r.firstSeenAt) && <span className="edb_pill is_new">新着</span>}
                        {isRecent(r.downAt) && <span className="edb_pill is_down">値下げ</span>}
                        {isRecent(r.upAt) && <span className="edb_pill is_up">値上げ</span>}
                        {r.status !== 'active' && <span className="edb_pill is_check">{STATUS_LABEL[r.status] ?? r.status}</span>}
                        <span className="edb_pill is_type">{TYPE_LABEL[r.propertyType] ?? r.propertyType}</span>
                    </div>
                    <a className="edb_title" href={r.url} target="_blank" rel="noopener noreferrer" title={`${siteLabel(r.site)}で開く`}>
                        {r.title || '（物件名なし）'}
                    </a>
                </>
            );
        case 'portal': return <PortalBadge site={r.site} withLabel />;
        case 'address': return r.address;
        case 'access': return <span className="edb_sub">{r.access}</span>;
        case 'price': return r.priceText;
        case 'tsubo': return r.tsubo !== null ? `${r.tsubo.toLocaleString()}坪` : '-';
        case 'landArea': return r.landAreaText || '-';
        case 'tsuboPrice': return r.tsuboPrice !== null ? `${r.tsuboPrice.toLocaleString()}万円` : '-';
        case 'ratio': return `${r.coverage ?? '-'}％／${r.floorArea ?? '-'}％`;
        case 'company': return r.company;
        case 'condition': return r.buildingCondition || '-';
        case 'status': return STATUS_LABEL[r.status] ?? r.status;
        case 'firstSeen': return dayOf(r.firstSeenAt);
        case 'lastSeen': return dayOf(r.lastSeenAt);
        case 'others':
            return r.others.length === 0 ? '' : (
                <div className="edb_others">
                    {r.others.map((o) => (
                        <a key={o.id} href={o.url} target="_blank" rel="noopener noreferrer" title={`${siteLabel(o.site)}で開く`}>
                            <PortalBadge site={o.site} size={14} />{o.priceText}{o.status !== 'active' ? `（${STATUS_LABEL[o.status] ?? o.status}）` : ''}
                        </a>
                    ))}
                </div>
            );
        case 'history': return <button type="button" className="edb_link" onClick={() => onHistory(r.id)}>履歴</button>;
        default: return null;
    }
};

type Props = {
    rows: EstateListRow[];
    loading: boolean;
    error: string;
    columns: EstateColumn[];
    mark: (key: EstateSortKey) => string;
    onSort: (key: EstateSortKey) => void;
    picked: ReadonlySet<number>;
    onTogglePick: (p: EstatePick) => void;
    /** 読み込んだ行をまとめて選ぶ（true）／外す（false） */
    onPickRows: (rows: EstateListRow[], pick: boolean) => void;
    onHistory: (id: number) => void;
    wrapRef: React.RefObject<HTMLDivElement | null>;
    onScroll: () => void;
};

const EstateTable: React.FC<Props> = ({ rows, loading, error, columns, mark, onSort, picked, onTogglePick, onPickRows, onHistory, wrapRef, onScroll }) => {
    const allPicked = rows.length > 0 && rows.every((r) => picked.has(r.id));
    const span = columns.length + 1;
    return (
        <div className="edb_table_wrap" ref={wrapRef} onScroll={onScroll}>
            <table className="edb_table">
                <thead>
                    <tr>
                        <th className="edb_th edb_pick_td">
                            <input type="checkbox" checked={allPicked} disabled={rows.length === 0} aria-label="読み込んだ物件をすべて選ぶ"
                                title="読み込んだ物件をすべて選ぶ／外す" onChange={() => onPickRows(rows, !allPicked)} />
                        </th>
                        {columns.map((c) => (c.sortKey
                            ? <SortableTh key={c.key} className="edb_th" numClass={c.num ? 'edb_num' : undefined} label={c.label} mark={mark(c.sortKey)}
                                onClick={() => c.sortKey && onSort(c.sortKey)} />
                            : <th key={c.key} className={`edb_th${c.num ? ' edb_num' : ''}`}>{c.label}</th>))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r) => (
                        <tr key={r.id} className={`edb_row${picked.has(r.id) ? ' is_picked' : ''}`}>
                            <td className="edb_td edb_pick_td">
                                <input type="checkbox" checked={picked.has(r.id)} aria-label={`${r.title || '物件'}を選ぶ`} onChange={() => onTogglePick(toPick(r))} />
                            </td>
                            {columns.map((c) => (
                                <td key={c.key} className={`edb_td${c.num ? ' edb_num' : ''}${c.sortKey === 'firstSeen' || c.sortKey === 'lastSeen' ? ' edb_time' : ''}`}
                                    style={c.minWidth ? { minWidth: c.minWidth } : undefined}>
                                    {cell(c.key, r, onHistory)}
                                </td>
                            ))}
                        </tr>
                    ))}
                    {loading && <DataLoading variant="row" colSpan={span} />}
                    {!loading && rows.length === 0 && error === '' && (
                        <tr><td className="edb_td edb_empty" colSpan={span}>条件に合う物件はありません</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
};

export default EstateTable;
```

### frontend/src/components/estate/EstateMap.tsx（新規。estateDb/EstateMap.tsx を作り替え）
```tsx
/* global google */
import React, { useContext, useEffect, useRef, useState } from 'react';
import { GoogleMap } from '@react-google-maps/api';
import { MarkerClusterer } from '@googlemaps/markerclusterer';
import type { Cluster, Renderer } from '@googlemaps/markerclusterer';
import { GoogleMapContext } from '../../context/GoogleMapContext';
import DataLoading from '../../shared/ui/DataLoading';
import { portalBadgeEl } from './PortalBadge';
import {
    NO_PRICE_COLOR, PRICE_BANDS, priceColor, siteLabel, spanBandOf,
    type EstateBounds, type EstatePick, type EstatePoint, type EstatePoints, type EstateViewport,
} from './estateTypes';

/**
 * 土地情報の地図（v2.2.365 新規。v2.2.367 で作り替え）。⚠️ 描くだけ。点の読み込み（estate_map_points）は呼ぶ側。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 作り方は shared/map/LeadMap.tsx と同じ（地図は1回だけ作り、点が変わったらクラスターの中身だけ差し替える）。
 * ⚠️ v2.2.367 地図を動かし終わったら（idle）中心と zoom を onViewport で知らせる。呼ぶ側はそれを ② に送り、中心の周りの点だけを読む。
 *   ⚠️ 中心は読む幅の 1/4 刻み、zoom は幅の境目に丸める（estateTypes.ts の spanBandOf）。少し動かしただけでは読み直さない。
 * ⚠️ ピンは価格を書いた吹き出し。色は価格帯（PRICE_BANDS）、左の丸はポータル（PortalBadge）。
 *   位置が住所からの推定（町の中心）のピンは点線の枠で薄く出す。選んだ物件は黒い枠。
 * ⚠️ fitBounds を渡すと、その範囲に地図を合わせて onFitted を呼ぶ（条件を変えたとき。呼ぶ側が決める）。
 * ⚠️ ピンを押すと小窓（物件名・価格・坪数・所在地・サイトで開く・選ぶ・履歴）。⚠️ 文字は textContent で入れる（物件名に記号が入っても崩れない）。
 * ⚠️ 見た目の接頭辞は emp_。
 * ─────────────────────────────────────────────
 */
const CSS = `
.emp_card { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; }
.emp_head { display: flex; align-items: center; gap: 8px 14px; flex-wrap: wrap; font-size: 12px; color: #4b5563; margin-bottom: 8px; }
.emp_legend { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.emp_swatch { width: 12px; height: 12px; border-radius: 3px; display: inline-block; }
.emp_swatch.is_address { background: #fff !important; border: 1.5px dashed #6b7280; }
.emp_btn { border: 1px solid #d1d5db; background: #fff; color: #374151; border-radius: 6px; padding: 2px 10px; font-size: 12px; cursor: pointer; }
.emp_btn:hover { border-color: #93c5fd; }
.emp_warn { color: #b45309; }
.emp_canvas { position: relative; }
.emp_canvas.is_loading { opacity: .7; }
.emp_busy { position: absolute; top: 8px; left: 50%; transform: translateX(-50%); background: #fff; border-radius: 6px; padding: 2px 10px; box-shadow: 0 1px 4px rgba(0,0,0,.15); }
.emp_pin { position: relative; display: inline-flex; align-items: center; gap: 3px; padding: 2px 6px 2px 2px; border-radius: 999px; color: #fff;
    font: 700 11px/1.2 Arial, sans-serif; white-space: nowrap; box-shadow: 0 1px 3px rgba(0,0,0,.35); border: 2px solid #fff; cursor: pointer; }
.emp_pin::after { content: ''; position: absolute; left: 50%; bottom: -9px; transform: translateX(-50%); border: 5px solid transparent; border-top-color: var(--emp-color); }
.emp_pin.is_address { opacity: .8; border-style: dashed; }
.emp_pin.is_picked { border-color: #111827; box-shadow: 0 0 0 2px #fff, 0 1px 4px rgba(0,0,0,.5); }
.emp_info { font-size: 12px; line-height: 1.6; max-width: 280px; }
.emp_info_title { font-weight: 700; font-size: 13px; display: flex; gap: 6px; align-items: flex-start; }
.emp_info_sub { color: #6b7280; }
.emp_info_actions { margin-top: 4px; }
.emp_info_actions a, .emp_info_actions button { color: #1d4ed8; background: none; border: none; padding: 0; margin-right: 12px; font: inherit; cursor: pointer; text-decoration: underline; }
`;

const INITIAL_CENTER: google.maps.LatLngLiteral = { lat: 31.5966, lng: 130.5571 };
const INITIAL_ZOOM = 11;
/** 条件に合わせて動かすとき、これより寄らない（1件だけのときに寄りすぎない） */
const FIT_MAX_ZOOM = 16;
const MAP_ID = '4b6e2e3028fa3ddba1806a73';
const CLUSTER_COLOR = '#334155';
/** 「見えている物件を選ぶ」で一度に選ぶ数 */
export const PICK_VISIBLE_MAX = 30;

/** ピンの価格（1820 → 1,820万／12000 → 1.2億） */
const shortPrice = (v: number | null): string =>
    v === null ? '価格?' : v >= 10000 ? `${(Math.round(v / 1000) / 10).toLocaleString()}億` : `${v.toLocaleString()}万`;

/** 中心と zoom を ② に送る形に丸める */
const toViewport = (map: google.maps.Map): EstateViewport | null => {
    const c = map.getCenter();
    const z = map.getZoom();
    if (!c || z === undefined) return null;
    const [band, span] = spanBandOf(z);
    const step = span / 4;
    const round = (v: number) => (Math.round(v / step) * step).toFixed(5);
    return { lat: round(c.lat()), lng: round(c.lng()), zoom: String(band) };
};

const toPick = (p: EstatePoint): EstatePick => ({ id: p.id, site: p.site, url: p.url, title: p.title });

type Props = {
    data: EstatePoints | null;
    loading: boolean;
    error: string;
    onHistory: (id: number) => void;
    onViewport: (v: EstateViewport) => void;
    /** 地図を合わせる範囲（合わせ終わったら onFitted） */
    fitBounds: EstateBounds | null;
    onFitted: () => void;
    picked: ReadonlySet<number>;
    onTogglePick: (p: EstatePick) => void;
    onPickMany: (ps: EstatePick[]) => void;
    /** はじめの中心（⚠️ 一覧から戻ったときに、前に見ていた場所から始める） */
    initialView?: EstateViewport | null;
    height?: number;
};

const EstateMap: React.FC<Props> = ({
    data, loading, error, onHistory, onViewport, fitBounds, onFitted, picked, onTogglePick, onPickMany, initialView = null, height = 620,
}) => {
    const { isLoaded } = useContext(GoogleMapContext);
    const mapRef = useRef<google.maps.Map | null>(null);
    const clustererRef = useRef<MarkerClusterer | null>(null);
    const infoRef = useRef<google.maps.InfoWindow | null>(null);
    const pinsRef = useRef<Map<number, HTMLElement>>(new Map());
    // ⚠️ 小窓・待ち受けから呼ぶものは最新を ref で持つ（点を描き直さずに今の値で動く）
    const latest = useRef({ onHistory, onViewport, onTogglePick, picked });
    latest.current = { onHistory, onViewport, onTogglePick, picked };
    const [ready, setReady] = useState(false);

    // 点を描く
    useEffect(() => {
        const map = mapRef.current;
        if (!ready || !data || !map) return undefined;
        let cancelled = false;
        (async () => {
            const { AdvancedMarkerElement } = await google.maps.importLibrary('marker') as google.maps.MarkerLibrary;
            if (cancelled) return;
            if (!infoRef.current) infoRef.current = new google.maps.InfoWindow();
            const info = infoRef.current;
            const pins = new Map<number, HTMLElement>();
            const markers = data.points.map((p) => {
                const pin = document.createElement('div');
                pin.className = `emp_pin${p.geoSource === 'address' ? ' is_address' : ''}${latest.current.picked.has(p.id) ? ' is_picked' : ''}`;
                pin.style.background = priceColor(p.priceMin);
                pin.style.setProperty('--emp-color', priceColor(p.priceMin));
                const price = document.createElement('span');
                price.textContent = shortPrice(p.priceMin);
                pin.append(portalBadgeEl(p.site, 15), price);
                pins.set(p.id, pin);
                const marker = new AdvancedMarkerElement({ position: { lat: p.lat, lng: p.lng }, content: pin, title: p.title });
                marker.addListener('click', () => {
                    const box = document.createElement('div');
                    box.className = 'emp_info';
                    const title = document.createElement('div');
                    title.className = 'emp_info_title';
                    const name = document.createElement('span');
                    name.textContent = p.title || '（物件名なし）';
                    title.append(portalBadgeEl(p.site, 18), name);
                    box.appendChild(title);
                    const line = (cls: string, text: string) => {
                        const d = document.createElement('div');
                        d.className = cls;
                        d.textContent = text;
                        box.appendChild(d);
                    };
                    line('', `${p.priceText}${p.tsubo !== null ? `・${p.tsubo}坪` : ''}`);
                    line('emp_info_sub', `${p.address}（${siteLabel(p.site)}）`);
                    if (p.geoSource === 'address') line('emp_info_sub', '位置は町の中心（住所から推定）');
                    const actions = document.createElement('div');
                    actions.className = 'emp_info_actions';
                    const link = document.createElement('a');
                    link.href = p.url;
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    link.textContent = `${siteLabel(p.site)}で開く`;
                    const pick = document.createElement('button');
                    pick.type = 'button';
                    const pickLabel = () => { pick.textContent = latest.current.picked.has(p.id) ? '選択を外す' : '選ぶ'; };
                    pickLabel();
                    pick.addEventListener('click', () => {
                        latest.current.onTogglePick(toPick(p));
                        // ⚠️ 選んだ結果はまだ props に来ていないので、押した向きで文字を変える
                        pick.textContent = pick.textContent === '選ぶ' ? '選択を外す' : '選ぶ';
                    });
                    const history = document.createElement('button');
                    history.type = 'button';
                    history.textContent = '履歴';
                    history.addEventListener('click', () => latest.current.onHistory(p.id));
                    actions.append(link, pick, history);
                    box.appendChild(actions);
                    info.setContent(box);
                    info.open({ map, anchor: marker });
                });
                return marker;
            });
            pinsRef.current = pins;
            if (clustererRef.current) {
                clustererRef.current.clearMarkers(true);
                clustererRef.current.addMarkers(markers);
                return;
            }
            const renderer: Renderer = {
                render: ({ count, position }: Cluster) => {
                    const div = document.createElement('div');
                    div.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">
                        <circle cx="20" cy="20" r="18" fill="${CLUSTER_COLOR}" fill-opacity="0.9" stroke="white" stroke-width="2"/>
                        <text x="50%" y="50%" text-anchor="middle" fill="white" font-size="12" font-family="Arial" dy=".3em">${count}</text>
                    </svg>`;
                    return new AdvancedMarkerElement({ position, content: div.firstElementChild as HTMLElement, zIndex: Number(google.maps.Marker.MAX_ZINDEX) + count });
                },
            };
            clustererRef.current = new MarkerClusterer({ map, markers, renderer });
        })().catch((e) => console.error('土地情報の地図のピンを描けませんでした:', e));
        return () => { cancelled = true; };
    }, [ready, data]);

    // 選んだ物件の枠（⚠️ ピンは描き直さず、印だけ付け替える）
    useEffect(() => {
        pinsRef.current.forEach((pin, id) => pin.classList.toggle('is_picked', picked.has(id)));
    }, [picked, data]);

    const fitTo = (b: EstateBounds) => {
        const map = mapRef.current;
        if (!map) return;
        if (b.latMin === b.latMax && b.lngMin === b.lngMax) {
            map.setCenter({ lat: b.latMin, lng: b.lngMin });
            map.setZoom(FIT_MAX_ZOOM);
            return;
        }
        map.fitBounds(new google.maps.LatLngBounds({ lat: b.latMin, lng: b.lngMin }, { lat: b.latMax, lng: b.lngMax }), 40);
        google.maps.event.addListenerOnce(map, 'idle', () => {
            if ((map.getZoom() ?? 0) > FIT_MAX_ZOOM) map.setZoom(FIT_MAX_ZOOM);
        });
    };

    // 呼ぶ側が決めた範囲に合わせる（条件を変えたとき）
    useEffect(() => {
        if (!ready || !fitBounds) return;
        fitTo(fitBounds);
        onFitted();
    }, [ready, fitBounds, onFitted]);

    useEffect(() => () => { clustererRef.current?.setMap(null); clustererRef.current = null; infoRef.current?.close(); }, []);

    /** 今の地図に見えている物件（まだ選んでいないもの）を選ぶ */
    const pickVisible = () => {
        const b = mapRef.current?.getBounds();
        if (!b || !data) return;
        onPickMany(data.points.filter((p) => !picked.has(p.id) && b.contains({ lat: p.lat, lng: p.lng })).slice(0, PICK_VISIBLE_MAX).map(toPick));
    };

    const noPosition = data ? data.total - data.located : 0;
    return (
        <div className="emp_card">
            <style>{CSS}</style>
            <div className="emp_head">
                {data && (
                    <span>
                        <b>{data.located.toLocaleString()}</b> 件が地図にあります（この辺りに {data.points.length.toLocaleString()} 件）
                        {noPosition > 0 && `。位置の分からない ${noPosition.toLocaleString()} 件は地図に出ません`}
                    </span>
                )}
                {PRICE_BANDS.map((b) => (
                    <span key={b.label} className="emp_legend"><span className="emp_swatch" style={{ background: b.color }} />{b.label}</span>
                ))}
                <span className="emp_legend"><span className="emp_swatch" style={{ background: NO_PRICE_COLOR }} />価格不明</span>
                <span className="emp_legend"><span className="emp_swatch is_address" />点線は町の中心（住所から推定）</span>
                <button type="button" className="emp_btn" disabled={!data?.bounds} onClick={() => data?.bounds && fitTo(data.bounds)}>条件に合う物件の範囲へ</button>
                <button type="button" className="emp_btn" disabled={!data || data.points.length === 0} onClick={pickVisible}
                    title={`いま地図に見えている物件を、まとめて開くために選びます（一度に ${PICK_VISIBLE_MAX} 件まで）`}>見えている物件を選ぶ</button>
                {data?.truncated && <span className="emp_warn">⚠️ この辺りは新しい順に {data.points.length.toLocaleString()} 件まで出しています。拡大するか絞り込んでください</span>}
            </div>
            {error !== '' && <div className="text-danger small" role="alert">地図の点を読み込めません。（{error}）</div>}
            {!isLoaded
                ? <DataLoading variant="block" label="地図を準備中…" />
                : (
                    <div className={`emp_canvas${loading ? ' is_loading' : ''}`}>
                        <GoogleMap
                            mapContainerStyle={{ width: '100%', height: `${height}px` }}
                            onLoad={(map) => {
                                mapRef.current = map;
                                map.setCenter(initialView ? { lat: Number(initialView.lat), lng: Number(initialView.lng) } : INITIAL_CENTER);
                                map.setZoom(initialView ? Number(initialView.zoom) : INITIAL_ZOOM);
                                map.addListener('idle', () => {
                                    const v = toViewport(map);
                                    if (v) latest.current.onViewport(v);
                                });
                                setReady(true);
                            }}
                            options={{ gestureHandling: 'greedy', scrollwheel: true, mapId: MAP_ID, disableDefaultUI: false }}
                        />
                        {loading && <div className="emp_busy"><DataLoading variant="inline" /></div>}
                    </div>
                )}
        </div>
    );
};

export default EstateMap;
```

### frontend/src/components/estate/PortalBadge.tsx（新規）
```tsx
import React from 'react';
import { portalStyle, siteLabel } from './estateTypes';

/**
 * ポータルの印（v2.2.367 新規）。アットホームは赤の「at」、SUUMO は緑の「S」、HOME'S は橙の「H」の丸。
 * ⚠️ 地図のピン・小窓は DOM で作るので portalBadgeEl（同じ見た目）を使う。⚠️ 見た目は style で持つ（CSS の接頭辞を増やさない）。
 */
const base = (color: string, size: number): React.CSSProperties => ({
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none',
    width: size, height: size, borderRadius: '50%', background: color, color: '#fff',
    fontSize: Math.round(size * 0.5), fontWeight: 800, fontFamily: 'Arial, sans-serif', lineHeight: 1, letterSpacing: '-0.5px',
});

type Props = { site: string; size?: number; withLabel?: boolean };

const PortalBadge: React.FC<Props> = ({ site, size = 18, withLabel = false }) => {
    const s = portalStyle(site);
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }} title={siteLabel(site)}>
            <span style={base(s.color, size)} aria-hidden="true">{s.short}</span>
            {withLabel ? siteLabel(site) : <span className="visually-hidden">{siteLabel(site)}</span>}
        </span>
    );
};

/** 地図用（DOM）。⚠️ 文字は textContent で入れる */
export const portalBadgeEl = (site: string, size = 16): HTMLSpanElement => {
    const s = portalStyle(site);
    const el = document.createElement('span');
    Object.assign(el.style, {
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none',
        width: `${size}px`, height: `${size}px`, borderRadius: '50%', background: s.color, color: '#fff',
        fontSize: `${Math.round(size * 0.5)}px`, fontWeight: '800', fontFamily: 'Arial, sans-serif', lineHeight: '1',
    });
    el.textContent = s.short;
    el.title = siteLabel(site);
    return el;
};

export default PortalBadge;
```

### frontend/src/components/estate/EstateDbRedirect.tsx（新規）
```tsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

/**
 * v2.2.367 古い URL（/estateDb。v2.2.365〜366 の「土地情報DB」）で開いたら、条件を付けたまま /estate へ移す（ブックマーク・共有したアドレスのため）。
 */
const EstateDbRedirect: React.FC = () => {
    const { search } = useLocation();
    return <Navigate to={`/estate${search}`} replace />;
};

export default EstateDbRedirect;
```

### frontend/src/shared/format/ratio.ts（新規）
```ts
/**
 * 歩留まり（○○率）の割り算と表示（v2.2.367 新規。shared/staffContract/staffContractRules.ts の rate・percent を共通にしたもの）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ rate は小数1桁の %（12.5）。分母が0のときは null（「0%」ではなく「—」と出すため）。
 * ⚠️ percent は rate の値の表示（'12.5%'／'—'）。pctOf はその2つをまとめたもの。
 * ⚠️ 丸めは Math.round(× 1000) / 10。画面ごとに丸め方の違う古い関数（toFixed だけ・切り上げ・整数）は、数字が 0.1 ずれることがあるので、
 *   置き換えるときは同じ丸め方のものだけにする。
 *
 * @example
 *   percent(rate(3, 24))  // '12.5%'
 *   pctOf(0, 0)           // '—'
 * ─────────────────────────────────────────────
 */
export const rate = (count: number, denominator: number): number | null =>
    denominator === 0 ? null : Math.round((count / denominator) * 1000) / 10;

export const percent = (value: number | null): string => (value === null ? '—' : `${value.toFixed(1)}%`);

export const pctOf = (count: number, denominator: number): string => percent(rate(count, denominator));
```

### frontend/src/shared/hooks/useColumnVisibility.ts（新規）
```ts
import { useCallback, useMemo } from 'react';
import { useUserState } from '../userState/UserStateProvider';
import type { UserStateKey } from '../userState/keys';

/**
 * 表に出す列をチェックボックスで選ぶ（v2.2.367 新規。土地情報から。イベントの顧客一覧（event/EventList.tsx の columnVisible）と同じ考え方を共通にしたもの）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 選んだ列は人ごとに残す（user_state の 'columns.<画面>'。shared/userState/keys.ts と ② の USER_STATE_KEYS に名前を足すこと）。
 * ⚠️ 残すのは「選び直した列」だけ。書いていない列は hidden（はじめは出さない）のとおり。⚠️ 列を足しても、残した選び方はそのまま使える。
 * ⚠️ fixed の列は外せない（チェックボックスも出さない）。
 * ⚠️ 選ぶ欄は shared/ui/ColumnToggle.tsx。
 *
 * @example
 *   const COLUMNS: ColumnDef<'price' | 'company'>[] = [{ key: 'price', label: '価格', fixed: true }, { key: 'company', label: '掲載会社', hidden: true }];
 *   const cols = useColumnVisibility(COLUMNS, 'columns.estate');
 *   cols.visibleColumns.map((c) => <th key={c.key}>{c.label}</th>)
 *   <ColumnToggle columns={COLUMNS} visible={cols.visible} onToggle={cols.toggle} onReset={cols.reset} />
 * ─────────────────────────────────────────────
 */
export interface ColumnDef<K extends string> {
    key: K;
    label: string;
    /** はじめは出さない */
    hidden?: boolean;
    /** 外せない */
    fixed?: boolean;
}

/** 列の選び方を残す名前（'columns.' で始まるもの） */
export type ColumnStateKey = Extract<UserStateKey, `columns.${string}`>;

export const useColumnVisibility = <K extends string>(columns: readonly ColumnDef<K>[], stateKey: ColumnStateKey) => {
    const [saved, setSaved] = useUserState(stateKey, {});
    const visible = useMemo(
        () => Object.fromEntries(columns.map((c) => [c.key, c.fixed === true || (saved[c.key] ?? !c.hidden)])) as Record<K, boolean>,
        [columns, saved],
    );
    const visibleColumns = useMemo(() => columns.filter((c) => visible[c.key]), [columns, visible]);
    const toggle = useCallback((key: K) => setSaved({ ...saved, [key]: !visible[key] }), [saved, setSaved, visible]);
    /** はじめの形に戻す */
    const reset = useCallback(() => setSaved({}), [setSaved]);
    return { visible, visibleColumns, toggle, reset };
};
```

### frontend/src/shared/ui/ColumnToggle.tsx（新規）
```tsx
import React from 'react';
import { useOnceStyle } from './useOnceStyle';
import type { ColumnDef } from '../hooks/useColumnVisibility';

/**
 * 「表示する項目」のチェックボックスの並び（v2.2.367 新規。event/EventList.tsx の ev_cols と同じ見た目を共通にしたもの）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 描くだけ。どの列を出すかは呼ぶ側（shared/hooks/useColumnVisibility.ts）。⚠️ fixed の列は出さない（外せないため）。
 * ⚠️ onReset を渡すと「はじめに戻す」を出す。⚠️ 接頭辞は clt_。
 * ─────────────────────────────────────────────
 */
const CSS = `
.clt_wrap { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; font-size: 12px; color: #374151;
    background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 8px 14px; }
.clt_label { font-size: 11px; font-weight: 700; color: #6b7280; }
.clt_item { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; white-space: nowrap; margin: 0; }
.clt_reset { border: none; background: none; padding: 0; color: #1d4ed8; font-size: 11px; cursor: pointer; margin-left: auto; }
.clt_reset:hover { text-decoration: underline; }
`;

type Props<K extends string> = {
    columns: readonly ColumnDef<K>[];
    visible: Record<K, boolean>;
    onToggle: (key: K) => void;
    onReset?: () => void;
    label?: string;
};

const ColumnToggle = <K extends string>({ columns, visible, onToggle, onReset, label = '表示する項目' }: Props<K>) => {
    useOnceStyle('clt_', CSS);
    return (
        <div className="clt_wrap" role="group" aria-label={label}>
            <span className="clt_label">{label}</span>
            {columns.filter((c) => !c.fixed).map((c) => (
                <label key={c.key} className="clt_item">
                    <input type="checkbox" checked={visible[c.key]} onChange={() => onToggle(c.key)} />
                    {c.label}
                </label>
            ))}
            {onReset && <button type="button" className="clt_reset" onClick={onReset}>はじめに戻す</button>}
        </div>
    );
};

export default ColumnToggle;
```

### frontend/src/shared/browser/openTabs.ts（新規）
```ts
/**
 * いくつものページを新しいタブでまとめて開く（v2.2.367 新規。土地情報の「選んだ物件をまとめて開く」から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 人がボタンを押したときだけ呼ぶこと（ブラウザは押した操作のあとの window.open しか許さない）。
 * ⚠️ 2つ目からはブラウザのポップアップの止め（ブロック）にかかることがある。止められた数を blocked で返すので、画面で「許可してください」と出す。
 *   ⚠️ noopener を window.open の3つ目に渡すと、開けても null が返って区別できない。開いたあとで opener を外す。
 * ⚠️ max を超える分は開かない（skipped）。一度に大量のタブを開いてブラウザを重くしないため。
 *
 * @example
 *   const r = openTabs(urls, 20);
 *   if (r.blocked > 0) alert('ポップアップを許可してください');
 * ─────────────────────────────────────────────
 */
export interface OpenTabsResult {
    opened: number;
    blocked: number;
    skipped: number;
}

export const openTabs = (urls: string[], max = 20): OpenTabsResult => {
    const list = Array.from(new Set(urls.filter((u) => /^https?:\/\//.test(u))));
    let opened = 0;
    let blocked = 0;
    list.slice(0, max).forEach((url) => {
        const w = window.open(url, '_blank');
        if (w) {
            w.opener = null;
            opened += 1;
        } else {
            blocked += 1;
        }
    });
    return { opened, blocked, skipped: Math.max(0, list.length - max) };
};
```

### backend-express/src/features/estateDb/list.ts（差分）
```diff
diff --git a/backend-express/src/features/estateDb/list.ts b/backend-express/src/features/estateDb/list.ts
index 762a36c9a..3ba4d1342 100644
--- a/backend-express/src/features/estateDb/list.ts
+++ b/backend-express/src/features/estateDb/list.ts
@@ -1,9 +1,9 @@
 /**
- * v2.2.365 土地情報DB の画面（components/estateDb/EstateDb.tsx）が読む GET 3本。
+ * 土地情報の画面（v2.2.365 新規。v2.2.367 から components/estate/Estate.tsx。以前は「土地情報DB」）が読む GET 3本。
  *
  * ─────────────────────────────────────────────
  *   estate_list           一覧を offset／limit で（usePagedList）。KPI・市区町村の選択肢は offset 0 のときだけ
- *   estate_map_points     地図の点（絞り込みは一覧と同じ。経緯度のある物件だけ・軽い形）
+ *   estate_map_points     地図の点（絞り込みは一覧と同じ。経緯度のある物件だけ・軽い形）。v2.2.367〜 地図の中心（lat・lng）と zoom を渡すと、その周りだけ
  *   estate_price_history  1物件の履歴（新着・値下げ・値上げ・再掲載・項目の変化）
  *
  * ⚠️ 絞り込みのキーは画面の URL にも出る（GET 化の決まり）。site・city・type・status・priceMin・priceMax・tsuboMin・tsuboMax・recent・q・group・sort・dir。
@@ -38,6 +38,17 @@ const MAX_LIMIT = 100;
 /** 地図に出す点の上限 */
 const MAX_POINTS = 5000;
 
+/**
+ * v2.2.367 地図の中心から読む範囲（緯度の片側の幅。度）。zoom がこの値以上なら、この幅。
+ * ⚠️ 地図の見える範囲より少し広く取る（経度は横長の地図に合わせて LNG_RATIO 倍）。画面は中心を幅の 1/4 刻みに丸めて送るので、少し動かしただけでは読み直さない。
+ */
+const SPAN_BY_ZOOM: ReadonlyArray<readonly [number, number]> = [[15, 0.02], [13, 0.08], [11, 0.3], [9, 1.2]];
+const WIDEST_SPAN = 4;
+const LNG_RATIO = 2;
+const latSpanOf = (zoom: number): number => SPAN_BY_ZOOM.find(([z]) => zoom >= z)?.[1] ?? WIDEST_SPAN;
+/** 中心から読むときの点の上限（⚠️ 送る量を抑える。超えたら truncated） */
+const MAX_POINTS_IN_VIEW = 2000;
+
 const jst = (offsetDays = 0): string =>
   new Date(Date.now() + 9 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 19).replace('T', ' ');
 /** 期間の始まり（days 0 は今日の0時） */
@@ -283,34 +294,71 @@ interface PointRow extends RowDataPacket {
   url: string;
   title: string;
   price_text: string;
+  price_min: string | null;
   land_m2_min: string | null;
   address_raw: string;
   lat: string;
   lng: string;
   geo_source: string;
 }
+interface BoundsRow extends RowDataPacket { n: number; lat_min: string | null; lat_max: string | null; lng_min: string | null; lng_max: string | null }
 
+/** 地図の中心（緯度・経度・zoom）。⚠️ どれかが読めなければ null（中心で絞らない＝v2.2.366 までと同じ） */
+const viewOf = (p: Record<string, unknown>): { lat: number; lng: number; zoom: number } | null => {
+  const n = (k: string) => { const v = Number(str(p[k], 20)); return str(p[k], 20) !== '' && Number.isFinite(v) ? v : null; };
+  const lat = n('lat');
+  const lng = n('lng');
+  const zoom = n('zoom');
+  if (lat === null || lng === null || zoom === null || Math.abs(lat) > 90 || Math.abs(lng) > 180 || zoom < 0 || zoom > 22) return null;
+  return { lat, lng, zoom };
+};
+
+/**
+ * 地図の点。⚠️ v2.2.367〜 lat・lng・zoom を渡すと、中心から latSpanOf(zoom)（経度はその LNG_RATIO 倍）の中だけを返す。
+ * ⚠️ total は条件に合う件数（位置の無い物件も含む）、bounds は条件に合う位置のある物件の範囲（画面の「条件に合う物件の範囲へ」）。
+ */
 export const runEstateMapPoints = async (body: unknown) => {
-  const { where, params } = buildWhere((body ?? {}) as Record<string, unknown>);
+  const p = (body ?? {}) as Record<string, unknown>;
+  const { where, params } = buildWhere(p);
   const geoWhere = andWhere(where, 'l.lat IS NOT NULL AND l.lng IS NOT NULL');
-  const [points, [count]] = await Promise.all([
+  const view = viewOf(p);
+  const span = view ? latSpanOf(view.zoom) : 0;
+  const pointWhere = view ? andWhere(geoWhere, 'l.lat BETWEEN ? AND ? AND l.lng BETWEEN ? AND ?') : geoWhere;
+  const pointParams = view
+    ? [...params, view.lat - span, view.lat + span, view.lng - span * LNG_RATIO, view.lng + span * LNG_RATIO]
+    : params;
+  const max = view ? MAX_POINTS_IN_VIEW : MAX_POINTS;
+  const [points, [count], [bounds]] = await Promise.all([
     query<PointRow>(
-      `SELECT l.id, l.site, l.url, l.title, l.price_text, l.land_m2_min, l.address_raw, l.lat, l.lng, l.geo_source
-         FROM estate_listing l ${geoWhere} ORDER BY l.last_seen_at DESC LIMIT ${MAX_POINTS + 1}`,
-      params,
+      `SELECT l.id, l.site, l.url, l.title, l.price_text, l.price_min, l.land_m2_min, l.address_raw, l.lat, l.lng, l.geo_source
+         FROM estate_listing l ${pointWhere} ORDER BY l.last_seen_at DESC LIMIT ${max + 1}`,
+      pointParams,
     ),
     query<CountRow>(`SELECT COUNT(*) AS n FROM estate_listing l ${where}`, params),
+    query<BoundsRow>(
+      `SELECT COUNT(*) AS n, MIN(l.lat) AS lat_min, MAX(l.lat) AS lat_max, MIN(l.lng) AS lng_min, MAX(l.lng) AS lng_max FROM estate_listing l ${geoWhere}`,
+      params,
+    ),
   ]);
+  const located = Number(bounds?.n ?? 0);
   return {
     status: 'ok',
     total: Number(count?.n ?? 0),
-    truncated: points.length > MAX_POINTS,
-    points: points.slice(0, MAX_POINTS).map((r) => ({
+    /** 条件に合う位置のある物件の数（地図のどこかに出る数） */
+    located,
+    truncated: points.length > max,
+    /** 読んだ範囲（中心で絞らないときは null） */
+    area: view ? { latMin: view.lat - span, latMax: view.lat + span, lngMin: view.lng - span * LNG_RATIO, lngMax: view.lng + span * LNG_RATIO } : null,
+    bounds: located > 0
+      ? { latMin: Number(bounds.lat_min), latMax: Number(bounds.lat_max), lngMin: Number(bounds.lng_min), lngMax: Number(bounds.lng_max) }
+      : null,
+    points: points.slice(0, max).map((r) => ({
       id: r.id,
       site: r.site,
       url: r.url,
       title: r.title,
       priceText: r.price_text,
+      priceMin: toNum(r.price_min),
       tsubo: r.land_m2_min === null ? null : Math.round(Number(r.land_m2_min) * TSUBO_PER_M2 * 100) / 100,
       address: r.address_raw,
       lat: Number(r.lat),
```

### backend-express/src/features/userState.ts（差分）
```diff
diff --git a/backend-express/src/features/userState.ts b/backend-express/src/features/userState.ts
index ca1463204..0647ea7a4 100644
--- a/backend-express/src/features/userState.ts
+++ b/backend-express/src/features/userState.ts
@@ -19,6 +19,7 @@ export const USER_STATE_KEYS = [
   'menu.headings', // 左のメニューの閉じた見出し（{ 事業: { 見出し: false } }）
   'menu.collapsed', // 左のメニューをアイコンだけにしているか（true / false）
   'menu.width', // 左のメニューの幅（px）
+  'columns.estate', // v2.2.367 土地情報の表に出す列（{ 列のキー: 出すか }。書いていない列ははじめの形）
 ];
 const MAX_BYTES = 16 * 1024;
```

### frontend/src/components/estate/estateTypes.ts（差分）
```diff
diff --git a/frontend/src/components/estateDb/estateDbTypes.ts b/frontend/src/components/estate/estateTypes.ts
similarity index 60%
rename from frontend/src/components/estateDb/estateDbTypes.ts
rename to frontend/src/components/estate/estateTypes.ts
index 540bbc938..21787d35c 100644
--- a/frontend/src/components/estateDb/estateDbTypes.ts
+++ b/frontend/src/components/estate/estateTypes.ts
@@ -1,10 +1,42 @@
 /**
- * 土地情報DB の画面（v2.2.365）の型と表示の名前。② は backend-express/src/features/estateDb/list.ts。
+ * 土地情報の画面（v2.2.365 新規「土地情報DB」。v2.2.367 から components/estate/）の型と表示の名前。② は backend-express/src/features/estateDb/list.ts。
  */
 export type EstateSite = 'athome' | 'suumo' | 'homes';
 export const SITE_LABEL: Record<EstateSite, string> = { athome: 'アットホーム', suumo: 'SUUMO', homes: "HOME'S" };
 export const siteLabel = (s: string): string => SITE_LABEL[s as EstateSite] ?? s;
 
+/**
+ * v2.2.367 ポータルの印の色と略字（PortalBadge.tsx・地図のピン）。⚠️ 社内の管理用の画面なので、各社のコーポレートカラーに近い色にしている（ロゴの画像は使わない）。
+ */
+export const PORTAL_STYLE: Record<EstateSite, { color: string; short: string }> = {
+    athome: { color: '#e60012', short: 'at' },
+    suumo: { color: '#16a34a', short: 'S' },
+    homes: { color: '#f97316', short: 'H' },
+};
+export const portalStyle = (s: string) => PORTAL_STYLE[s as EstateSite] ?? { color: '#6b7280', short: '?' };
+
+/**
+ * v2.2.367 地図のピンの色（価格帯。価格の下限＝万円）。⚠️ 上から順に max 未満なら、その色。価格の分からない物件は灰色。
+ */
+export const PRICE_BANDS: { max: number; color: string; label: string }[] = [
+    { max: 500, color: '#2563eb', label: '500万円未満' },
+    { max: 1000, color: '#0891b2', label: '500〜1,000万円' },
+    { max: 1500, color: '#16a34a', label: '1,000〜1,500万円' },
+    { max: 2000, color: '#d97706', label: '1,500〜2,000万円' },
+    { max: Infinity, color: '#dc2626', label: '2,000万円以上' },
+];
+export const NO_PRICE_COLOR = '#9ca3af';
+export const priceColor = (priceMin: number | null): string =>
+    priceMin === null ? NO_PRICE_COLOR : (PRICE_BANDS.find((b) => priceMin < b.max)?.color ?? NO_PRICE_COLOR);
+
+/**
+ * v2.2.367 地図の中心から読む範囲（緯度の片側の幅。度）の境目の zoom。⚠️ ② list.ts の SPAN_BY_ZOOM と同じ境目にすること。
+ * ⚠️ ② に送る zoom はこの境目に丸める（同じ幅のあいだは zoom を変えても読み直さない）。
+ */
+const SPAN_BY_ZOOM: [number, number][] = [[15, 0.02], [13, 0.08], [11, 0.3], [9, 1.2]];
+const WIDEST: [number, number] = [0, 4];
+export const spanBandOf = (zoom: number): [number, number] => SPAN_BY_ZOOM.find(([z]) => zoom >= z) ?? WIDEST;
+
 export const TYPE_LABEL: Record<string, string> = { land: '土地', conditional: '建築条件付', subdivision: '分譲地', other: 'その他' };
 export const STATUS_LABEL: Record<string, string> = { active: '掲載中', check: '要確認', ended: '終了' };
 /** 期間の絞り込み（② の RECENT と同じキー） */
@@ -78,18 +110,32 @@ export interface EstatePoint {
     url: string;
     title: string;
     priceText: string;
+    /** v2.2.367 価格の下限（万円。ピンの色） */
+    priceMin: number | null;
     tsubo: number | null;
     address: string;
     lat: number;
     lng: number;
     geoSource: string;
 }
+export interface EstateBounds { latMin: number; latMax: number; lngMin: number; lngMax: number }
 export interface EstatePoints {
     status: 'ok';
+    /** 条件に合う件数（位置の分からない物件も含む） */
     total: number;
+    /** v2.2.367 条件に合う位置のある物件の数 */
+    located: number;
     truncated: boolean;
+    /** v2.2.367 読んだ範囲（中心から。中心を送らないときは null） */
+    area: EstateBounds | null;
+    /** v2.2.367 条件に合う位置のある物件の範囲（「条件に合う物件の範囲へ」） */
+    bounds: EstateBounds | null;
     points: EstatePoint[];
 }
+/** v2.2.367 地図の中心（② に送る形。lat・lng は幅の 1/4 刻みに丸め、zoom は境目に丸める） */
+export type EstateViewport = { lat: string; lng: string; zoom: string };
+/** v2.2.367 まとめて開くために選んだ物件 */
+export type EstatePick = { id: number; site: string; url: string; title: string };
 
 export interface EstateHistoryItem {
     id: number;
```

### frontend/src/components/estate/EstateHistoryModal.tsx（差分）
```diff
diff --git a/frontend/src/components/estateDb/EstateHistoryModal.tsx b/frontend/src/components/estate/EstateHistoryModal.tsx
similarity index 97%
rename from frontend/src/components/estateDb/EstateHistoryModal.tsx
rename to frontend/src/components/estate/EstateHistoryModal.tsx
index df5518237..9ec8f7ece 100644
--- a/frontend/src/components/estateDb/EstateHistoryModal.tsx
+++ b/frontend/src/components/estate/EstateHistoryModal.tsx
@@ -2,10 +2,10 @@ import React, { useMemo } from 'react';
 import { Modal } from 'react-bootstrap';
 import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
 import DataLoading from '../../shared/ui/DataLoading';
-import { CHANGE_LABEL, FIELD_LABEL, STATUS_LABEL, manYen, siteLabel, type EstateHistory } from './estateDbTypes';
+import { CHANGE_LABEL, FIELD_LABEL, STATUS_LABEL, manYen, siteLabel, type EstateHistory } from './estateTypes';
 
 /**
- * 土地情報DB：1物件の履歴の小窓（v2.2.365）。② estate_price_history（GET）。
+ * 土地情報：1物件の履歴の小窓（v2.2.365）。② estate_price_history（GET）。
  * ⚠️ 新しい順。値下げ・値上げは前後の価格、項目の変化は変わった項目ごとに前→後。⚠️ 見た目の接頭辞は ehm_。
  * ⚠️ v2.2.366 同じ土地のほかの掲載（名寄せ）があれば、履歴の上に出す。
  */
```

### frontend/src/App.tsx（差分）
```diff
diff --git a/frontend/src/App.tsx b/frontend/src/App.tsx
index 05b2890b1..372935bb7 100644
--- a/frontend/src/App.tsx
+++ b/frontend/src/App.tsx
@@ -39,6 +39,7 @@ import Dev from "./components/Dev";
 import Header from "./components/header/Header";
 import HeaderPage from "./components/header/HeaderPage";
 import { HEADER_SCREENS } from "./components/header/headerScreens";
+import EstateDbRedirect from "./components/estate/EstateDbRedirect";
 import CustomerTrendRouter from "./components/customerTrend/CustomerTrendRouter";
 import MapRouter from "./components/map/MapRouter";
 import { useIsSp } from './utils/isSp';
@@ -237,6 +238,8 @@ function AppInner() {
             <Route path="/loanRates" element={<LoanRates />} />
             {/* ⚠️ v2.2.241: ヘッダーのメニューの画面（⚠️ それまではヘッダーのモーダル）。⚠️ 一覧・URL・見られる人は header/headerScreens.tsx
                 ⚠️ key に path を渡す（⚠️ 渡さないと、架電状況の注文 → 建売のように同じ部品のページへ移ったとき、前の画面の状態が残って取り直さない） */}
+            {/* ⚠️ v2.2.367 土地情報DB（/estateDb）は /estate へ（条件はそのまま） */}
+            <Route path="/estateDb" element={<EstateDbRedirect />} />
             {HEADER_SCREENS.filter((s) => s.path).map((s) => (
               <Route key={s.path} path={s.path} element={<HeaderPage key={s.path} screen={s} />} />
             ))}
```

### frontend/src/components/header/headerScreens.tsx（差分）
```diff
diff --git a/frontend/src/components/header/headerScreens.tsx b/frontend/src/components/header/headerScreens.tsx
index 1d4cca006..8ae3f2179 100644
--- a/frontend/src/components/header/headerScreens.tsx
+++ b/frontend/src/components/header/headerScreens.tsx
@@ -13,7 +13,7 @@ import CallStatusSettings from './system/CallStatusSettings';
 import TableDefinition from './system/TableDefinition';
 import SatBaseDatabase from './system/SatBaseDatabase';
 import EstateImportStatus from './system/EstateImportStatus';
-import EstateDb from '../estateDb/EstateDb';
+import Estate from '../estate/Estate';
 import EditBlackList from './inquiry/EditBlackList';
 import BudgetSimulator from './inquiry/BudgetSimulator';
 import AfterInterview from './inquiry/AfterInterview';
@@ -173,8 +173,8 @@ export const HEADER_SCREENS: HeaderScreen[] = [
     { menu: '反響管理', item: '広告費シミュレーター', path: '/budgetSimulator', allow: isMaster, render: () => <BudgetSimulator /> },
     { menu: '反響管理', item: '事後アンケート', path: '/afterInterview', padded: true, render: () => <AfterInterview name="" staff="" id="" shop="" /> },
     { menu: '反響管理', item: '重複反響サマリー', path: '/duplicateInquiry', render: () => <DuplicateInquirySummary /> },
-    // ⚠️ v2.2.365 土地情報DB（拡張機能 estate-collector/ で集めた土地の一覧・地図）。ログインしていれば誰でも（② estate_list も auth: 'staff'）
-    { menu: '反響管理', item: '土地情報DB', path: '/estateDb', render: () => <EstateDb /> },
+    // ⚠️ v2.2.367 土地情報（以前の「土地情報DB」'/estateDb'。古い URL は App.tsx で /estate へ移す）。⚠️ 注文営業（category = order）のときだけ（2026-12-09 の指示）
+    { menu: '反響管理', item: '土地情報', path: '/estate', allow: ({ category }) => category === 'order', render: () => <Estate /> },
     { menu: '反響管理', item: 'オーナーズハウス募集', path: '/ownersHouse', render: () => <OwnersHouseApplication /> },
     // ⚠️ アクセス解析は Master / BrandAdmin（② の tracking_site_* も確かめる）
     { menu: '反響管理', item: 'アクセス解析', path: '/accessAnalysis', allow: isAdmin, render: () => <TrackingSettings /> },
```

### frontend/src/components/menu/menuDefaults.ts（差分）
```diff
diff --git a/frontend/src/components/menu/menuDefaults.ts b/frontend/src/components/menu/menuDefaults.ts
index 45beac965..58be0273b 100644
--- a/frontend/src/components/menu/menuDefaults.ts
+++ b/frontend/src/components/menu/menuDefaults.ts
@@ -138,8 +138,12 @@ const tail = (): MenuDef[] => [...under(COMPETITOR_HEADING, COMPETITOR_ITEMS), .
 /** 数値管理・顧客管理の後ろに足す（3事業で同じ） */
 const NUMBERS_MOVED = [market, loanRates, dailyReports, staffContractRate, ranking, duplicateInquiry, accessAnalysis];
 const NUMBERS_MOVED_TAIL = [introductorySummary, eventSummary, googleReview];
-/** v2.2.365 土地情報DB（拡張機能で集めた土地の一覧・地図。全事業・ログインしていれば誰でも） */
-const estateDb = moved({ key: 'estateDb', label: '土地情報DB', path: '/estateDb', icon: 'fa-location-dot' });
+/**
+ * v2.2.367 土地情報（拡張機能で集めた土地の表・地図。以前の「土地情報DB」）。⚠️ 見出しも「土地情報」。
+ * ⚠️ 注文営業（order）だけ（2026-12-09 の指示。画面も headerScreens.tsx の allow で order だけ）。
+ */
+const ESTATE = '土地情報';
+const estate = moved({ key: 'estate', label: '土地情報', path: '/estate', icon: 'fa-location-dot' });
 const CUSTOMERS_MOVED = [blackList, afterInterview, ambassadorInquiry, introductoryInquiry, eventInquiry, festa];
 const EVENTS = 'イベント管理';
 
@@ -148,7 +152,8 @@ export const MENU_DEFAULTS: Record<MenuCategory, MenuDef[]> = {
         ...under(NUMBERS, [claudeAnalysis, company, teamSummary, marketing, rank, map, ...NUMBERS_MOVED, callStatusOf('/callStatusOrder'), ...NUMBERS_MOVED_TAIL]),
         ...under(CUSTOMERS, [list, database,
             { key: 'insideSales', label: 'ISカレンダー', path: '/insideSales', icon: 'fa-headset', exact: false, authority: ['insideSales', 'Master'], admin: true },
-            estateDb, ...CUSTOMERS_MOVED]),
+            ...CUSTOMERS_MOVED]),
+        ...under(ESTATE, [estate]),
         ...under(BUDGET, [shop, customer, budget]),
         ...under(KPI, [shopTrend, customerTrend]),
         ...under(EVENTS, [
@@ -162,7 +167,7 @@ export const MENU_DEFAULTS: Record<MenuCategory, MenuDef[]> = {
     ],
     spec: [
         ...under(NUMBERS, [claudeAnalysis, company, teamSummary, marketing, rank, map, ...NUMBERS_MOVED, callStatusOf('/callStatusSpec'), ...NUMBERS_MOVED_TAIL]),
-        ...under(CUSTOMERS, [list, database, { key: 'property', label: '物件DB', path: '/property', icon: 'fa-house', sp: false, exact: false }, estateDb, ...CUSTOMERS_MOVED]),
+        ...under(CUSTOMERS, [list, database, { key: 'property', label: '物件DB', path: '/property', icon: 'fa-house', sp: false, exact: false }, ...CUSTOMERS_MOVED]),
         ...under(BUDGET, [shop, customer, budget]),
         ...under(KPI, [shopTrend, customerTrend]),
         ...under(EVENTS, [ownersHouse, eventForm]),
@@ -176,7 +181,6 @@ export const MENU_DEFAULTS: Record<MenuCategory, MenuDef[]> = {
             { key: 'callq_used', label: '今日の架電キュー', path: '/usedCallQueue', icon: 'fa-phone-volume' },
             { ...list, key: 'list_renove', path: '/list?shop=renove' },
             database,
-            estateDb,
             ...CUSTOMERS_MOVED,
         ]),
         ...under(BUDGET, [budget]),
@@ -192,7 +196,6 @@ export const MENU_DEFAULTS: Record<MenuCategory, MenuDef[]> = {
             // ⚠️ ?view= の付いた「移行中」の画面は URL が同じときだけ。ほかは条件が付いても選ばれた表示（媒介獲得台帳など）
             exact: i.path.includes('?'),
         }))),
-        ...under('土地情報', [estateDb]),
         ...tail(),
     ],
 };
```

### frontend/src/components/guide/guideScreens.ts（差分）
```diff
diff --git a/frontend/src/components/guide/guideScreens.ts b/frontend/src/components/guide/guideScreens.ts
index 5f00b39fc..ebc303770 100644
--- a/frontend/src/components/guide/guideScreens.ts
+++ b/frontend/src/components/guide/guideScreens.ts
@@ -142,8 +142,8 @@ export const GUIDE_SCREENS: Record<string, GuideScreen> = {
     'SatBaseサマリー': { header: 'システム管理/SatBaseサマリー', authority: ['Master'] },
     // ⚠️ v2.2.364。headerScreens.tsx と同じく Master だけ
     '土地情報の取り込み状況': { header: 'システム管理/土地情報の取り込み状況', authority: ['Master'] },
-    // ⚠️ v2.2.365。headerScreens.tsx の '反響管理/土地情報DB'（ログインしていれば誰でも）
-    '土地情報DB': { header: '反響管理/土地情報DB' },
+    // ⚠️ v2.2.367 headerScreens.tsx の '反響管理/土地情報'（以前の「土地情報DB」。注文営業のときだけ開ける＝allow）
+    '土地情報': { header: '反響管理/土地情報', divisions: ['order'] },
 };
 // GUIDE_SCREENS_END
```

### frontend/src/shared/userState/keys.ts（差分）
```diff
diff --git a/frontend/src/shared/userState/keys.ts b/frontend/src/shared/userState/keys.ts
index 418ded3df..afa0f7988 100644
--- a/frontend/src/shared/userState/keys.ts
+++ b/frontend/src/shared/userState/keys.ts
@@ -14,6 +14,11 @@ export type UserStateMap = {
     'menu.collapsed': boolean;
     /** 左のメニューの幅（px。ドラッグで変える） */
     'menu.width': number;
+    /**
+     * v2.2.367 表に出す列（{ 列のキー: 出すか }）。⚠️ 書いていない列ははじめの形（列の hidden）。shared/hooks/useColumnVisibility.ts
+     *   ⚠️ 名前は 'columns.<画面>'。画面を足すときはここと ② の USER_STATE_KEYS に足す。
+     */
+    'columns.estate': Record<string, boolean>;
 };
 
 export type UserStateKey = keyof UserStateMap;
```

### frontend/src/shared/staffContract/staffContractRules.ts（差分）
```diff
diff --git a/frontend/src/shared/staffContract/staffContractRules.ts b/frontend/src/shared/staffContract/staffContractRules.ts
index 3c55ee41d..2b4a3fcb3 100644
--- a/frontend/src/shared/staffContract/staffContractRules.ts
+++ b/frontend/src/shared/staffContract/staffContractRules.ts
@@ -1,4 +1,5 @@
 import { fiscalRange, fiscalYearOf, monthsBetween } from '../period/fiscal';
+import { percent, rate } from '../format/ratio';
 
 /**
  * 営業別契約率の数え方・並べ替え・条件（v2.2.360 新規。header/activity/StaffContractRate.tsx から移した）。
@@ -80,13 +81,10 @@ export const staffContractTerm = (now: Date = new Date()) => {
 };
 
 /**
- * 歩留まり（%。小数1桁）。
- * ⚠️⚠️ 分母が0のときは null（`0%` と出さない。「商談の記録が無い」と「商談したが契約が無い」は意味が違う）。
+ * 歩留まり（%。小数1桁）と表示。⚠️⚠️ 分母が0のときは null（`0%` と出さない。「商談の記録が無い」と「商談したが契約が無い」は意味が違う）。
+ * ⚠️ v2.2.367 から本体は shared/format/ratio.ts（ほかの画面と共通）。ここは今までの呼び方のために渡し直しているだけ（レガシー）。新しく使うときは ratio.ts から読む。
  */
-export const rate = (count: number, denominator: number): number | null =>
-    denominator === 0 ? null : Math.round((count / denominator) * 1000) / 10;
-
-export const percent = (value: number | null): string => (value === null ? '—' : `${value.toFixed(1)}%`);
+export { percent, rate };
 
 /** 担当変更理由の列の並べ替えキーの頭（⚠️ 理由名を直接キーにすると name などと衝突する恐れがある） */
 export const REASON_PREFIX = 'reason:';
```

### frontend/src/components/header/activity/StaffContractRate.tsx（差分）
```diff
diff --git a/frontend/src/components/header/activity/StaffContractRate.tsx b/frontend/src/components/header/activity/StaffContractRate.tsx
index 24c4211f6..9afa5b6b4 100644
--- a/frontend/src/components/header/activity/StaffContractRate.tsx
+++ b/frontend/src/components/header/activity/StaffContractRate.tsx
@@ -10,8 +10,9 @@ import { useListUrlSync } from '../../database/listUrl';
 import { useStaffContractRate } from '../../../shared/staffContract/staffContractApi';
 import {
     DEPARTMENTS, Department, REASON_PREFIX, SortOrder, StaffContractQuery, StaffSortKey,
-    departmentOf, percent, rate, sortStaffRows, staffContractParams, staffContractTerm, staffTotalsOf,
+    departmentOf, sortStaffRows, staffContractParams, staffContractTerm, staffTotalsOf,
 } from '../../../shared/staffContract/staffContractRules';
+import { percent, rate } from '../../../shared/format/ratio';
 
 /**
  * 営業別の契約率（左のメニュー「数値管理」→ 営業別契約率）。
@@ -23,7 +24,7 @@ import {
  *   ⚠️ 条件は URL（/staffContractRate?…）にも出し、URL の条件で開く（キーは ② に送るキーと同じ。既定は出さない）。
  *   ⚠️ 既定は今の期（6月〜5月）・開いている事業の部門（建売なら建売、それ以外は注文）。
  * ⚠️ 見られるのは一般（ordinary）以外（v2.2.360〜。headerScreens.tsx の allow・② も同じ）。画面の上に鍵の印を出す。
- * ⚠️ 割り算・並べ替えは shared/staffContract/staffContractRules.ts。
+ * ⚠️ 並べ替え・合計は shared/staffContract/staffContractRules.ts、割り算（rate・percent）は shared/format/ratio.ts（v2.2.367〜）。
  *
  * ⚠️⚠️ **契約数は顧客DBの「契約済み」を現担当で数える**（商談ログでは数えない。記録が少ないため）。契約率の分子もこれ。
  *
```

### frontend/src/components/introductory/IntroductorySummary.tsx（差分）
```diff
diff --git a/frontend/src/components/introductory/IntroductorySummary.tsx b/frontend/src/components/introductory/IntroductorySummary.tsx
index 200bed181..c71a01658 100644
--- a/frontend/src/components/introductory/IntroductorySummary.tsx
+++ b/frontend/src/components/introductory/IntroductorySummary.tsx
@@ -2,6 +2,7 @@ import React, { useCallback, useEffect, useMemo, useState } from 'react';
 import Form from 'react-bootstrap/Form';
 import apiClient from '../../utils/apiClient';
 import { useListUrlSync } from '../database/listUrl';
+import { percent, rate } from '../../shared/format/ratio';
 
 /**
  * 紹介キャンペーンサマリー（ヘッダー → 紹介キャンペーン → 紹介キャンペーンサマリー）。v2.2.192 新規。
@@ -57,10 +58,7 @@ const isUnset = (key: string) => key === UNSET_SOURCE || key === UNKNOWN_AREA;
 /** マトリクスの列に出す紹介元の最低件数。⚠️ 少ない紹介元まで並べると列が20近くになる */
 const MIN_SOURCE_COLUMN = 5;
 
-/** 率。⚠️⚠️ **分母が0なら null**（⚠️ 0% と出さない。「記録が無い」と「0件」は違う） */
-const rate = (count: number, denominator: number): number | null =>
-    denominator === 0 ? null : Math.round((count / denominator) * 1000) / 10;
-const percent = (value: number | null) => (value === null ? '—' : `${value.toFixed(1)}%`);
+// ⚠️ 率（rate。分母が0なら null）と表示（percent）は v2.2.367 から shared/format/ratio.ts（「記録が無い」と「0件」は違うので 0% と出さない）
 
 /**
  * 月の選択肢。⚠️ 当月から過去36ヶ月。
```

### frontend/src/components/header/inquiry/DuplicateInquirySummary.tsx（差分）
```diff
diff --git a/frontend/src/components/header/inquiry/DuplicateInquirySummary.tsx b/frontend/src/components/header/inquiry/DuplicateInquirySummary.tsx
index 9fedad48f..5decc152d 100644
--- a/frontend/src/components/header/inquiry/DuplicateInquirySummary.tsx
+++ b/frontend/src/components/header/inquiry/DuplicateInquirySummary.tsx
@@ -5,6 +5,7 @@ import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxi
 import apiClient from '../../../utils/apiClient';
 import { setStyleClass } from '../../../utils/setStyleClass';
 import { mediumLabel } from '../../../shared/format/mediumLabel';
+import { percent, rate } from '../../../shared/format/ratio';
 
 /**
  * 重複反響サマリー（ヘッダー → 反響管理 → 重複反響サマリー）。v2.2.193 新規。
@@ -67,10 +68,7 @@ const brandColorOf = (brand: string): string => {
     return typeof color === 'string' && color !== '' ? color : '#8898aa';
 };
 
-/** 率。⚠️ 分母0は null（⚠️ 0% と出さない） */
-const rate = (count: number, denominator: number): number | null =>
-    denominator === 0 ? null : Math.round((count / denominator) * 1000) / 10;
-const percent = (value: number | null) => (value === null ? '—' : `${value.toFixed(1)}%`);
+// ⚠️ 率（rate。分母0は null）と表示（percent）は v2.2.367 から shared/format/ratio.ts
 
 /** 月の選択肢。⚠️ 当月から過去36ヶ月。⚠️ `new Date(y, m, 1)` で作る（文字列から作ると月がずれることがある） */
 const MONTHS = (() => {
```

### frontend/src/utils/version.ts（差分）
```diff
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index ad53b4804..a206b9fcf 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.366';
+export const newVersion = '2.2.367';
```

