# デプロイ手順 v2.2.349　紹介キャンペーンの画面の GET 化・同期のモーダル ＋ 佐賀駅前のイベントの反響を event_db へ

⚠️ v2.2.348 のあと（v2.2.349 のブランチは v2.2.348 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行。佐賀駅前交流広場「住まいるクリスマス スウィーツマルシェ」の反響を event_db へ移す（inquiry_customer 23行 → event_db。消す前に inquiry_customer・master_data の対象を写しの表 *_bk_349 に残し、写しにある行だけ消す。master_data は29行）。カレンダーに探客イベント（khg）として1行。定義書2表（写しの表）。業務ガイド2本（紹介キャンペーンサマリー・紹介キャンペーンの反響一覧（新規）） | ① DB `backend/scripts/sql/2026-12-04_update_log_2.2.349.sql` |
| 2 | 新しい GET `inquiry_introductory_page` を ② へ通す。`introductory_summary` を GET で通す | ① PHP `backend/src/core/express_proxy.php`（2つのリスト）・`backend/src/core/db.php`（GET_ALLOWED_REQUESTS） |
| 3 | 紹介の反響一覧の1ページ（30件ずつ・期間・未同期／同期済み・店舗・検索）。同期がモーダルの事業・店舗・担当を受ける（担当が空なら「{店舗名} 管理」）。見学クラウドの予約のうち、佐賀駅前のキャンペーンは event_db に入れる（一時的。キャンペーン名は kengakuCloud/entry.ts の EVENT_DB_CAMPAIGNS） | ② VPS `backend-express`（features/introductory/index.ts・features/kengakuCloud/entry.ts・gateway/registry.ts） |
| 4 | 紹介キャンペーンの2画面を components/introductory/ へ移した。反響一覧は GET で30件ずつ・スクロールで続き・期間・条件を URL に・同期はモーダル（IntroductorySyncModal.tsx 新規）・操作部分は顧客DB に合わせた。サマリーは GET・期間のはじめは今月の5か月前〜今月・条件を URL に | ① 画面 `frontend`（introductory/InquiryIntroductory.tsx・IntroductorySummary.tsx・IntroductorySyncModal.tsx、header/headerScreens.tsx・utils/version.ts） |

- 新しいテーブル：inquiry_customer_bk_349・master_data_bk_349（移行前の写し。画面からは読まない）。定義書の原稿 `backend/scripts/tabledef/tables/inquiry_customer_bk_349.md`・`master_data_bk_349.md`。
- ② の環境変数は足さない。

## 順序
```
1. GitHub で v2.2.349 を production へマージ（PR。v2.2.348 のあと）
2. ② VPS：取り込んで express-api を作り直す   ← ⚠️ SQL より先（移したあとに届く予約を inquiry_customer に入れないため）
3. ① SQL：2026-12-04_update_log_2.2.349.sql   ← ⚠️ 1回だけ（何度流しても結果は同じ作り）
4. ① PHP：express_proxy.php・db.php
5. ① 画面：ビルドして上げる
```
- ⚠️ 2 と 3 のあいだに届いた佐賀駅前の予約は、2 を先にしておけば event_db に入る。3 を先にすると、そのあいだの予約が inquiry_customer に残る（その場合は 3 をもう一度流せば移る）。
- ⚠️ 5 を 4 より先に上げると、紹介の2画面が「読み込めません」になる（反響一覧は予備の全件読み込みに切り替わるが、サマリーは GET が通らない）。

### 手順2　【② VPS】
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
- `git log` が v2.2.349 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順3　【① SQL】
⚠️ 先に件数を控える：
```sql
SELECT COUNT(*) FROM inquiry_customer WHERE hp_campaign = '【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ';
SELECT COUNT(*) FROM master_data WHERE hp_campaign = '【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ';
```
```bash
mysql < 2026-12-04_update_log_2.2.349.sql
```
確かめる：
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SELECT COUNT(*) FROM event_db WHERE title = '2026-12-13_【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ';
SELECT COUNT(*) FROM inquiry_customer_bk_349;
SELECT COUNT(*) FROM master_data_bk_349;
SELECT COUNT(*) FROM inquiry_customer WHERE hp_campaign = '【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ';
SELECT COUNT(*) FROM master_data WHERE hp_campaign = '【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ';
SELECT id, startDate, title, shop FROM event_calendar WHERE title = '【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ';
```
- event_db の件数 ＝ 控えた inquiry_customer の件数、写しの表の件数 ＝ 控えたそれぞれの件数、元の表は 0 件、カレンダーに khg の1行（2026-12-13）なら よい。
- ⚠️ 戻すとき：`INSERT INTO inquiry_customer SELECT * FROM inquiry_customer_bk_349;`・`INSERT INTO master_data SELECT * FROM master_data_bk_349;`（id・no も同じ値のまま）。event_db の行は title で消す。

### 手順4　【① PHP】
`backend/src/core/express_proxy.php` と `backend/src/core/db.php` を上げる。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. トークン無しで 401 が返ること（① を通って ② に届いている）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=inquiry_introductory_page"
   ```
   「認証が必要です」なら届いている。「該当する処理がありません」（404）なら ① の PHP が古い。
2. 左のメニュー「顧客管理」→「紹介キャンペーン」：30件出て、下までスクロールすると続きが出る。期間・未同期／すべて・店舗・検索で絞れる。「同期」で小さな画面が開き、店舗を選ぶと同期できる。
3. 「数値管理」→「紹介キャンペーン」（サマリー）：期間が今月の5か月前〜今月で開く。
4. 集客イベントの反響一覧に「2026-12-13_【佐賀駅前交流広場】住まいるクリスマス スウィーツマルシェ」の反響が出る。カレンダーの探客イベントの行の 12/13 にイベントが出る。

## 確かめたこと（ローカル）
- 移行の SQL（① と同じ --safe-updates で2回）：inquiry_customer 23 → 0・master_data 29 → 0・event_db +23・写しの表 23・29・カレンダー +1。2回目は変わらない。event_db の受付日時・予約日・時刻・店舗・担当が元の値のまま
- 見学クラウドの予約（② に直接。本番と同じ経路）4/4：佐賀駅前のキャンペーンは event_db（title・予約日・時刻・店舗・電話）・inquiry_customer に入らない・ほかのキャンペーンは今までどおり inquiry_customer
- ① を通した API 15/15：トークン無し 401・サマリーの GET・件数（counts）が DB と同じ・1ページ30件で新しい順・全ページの並びが DB と同じ・既定は未同期・店舗で絞れる・既定の期間・開始＞終了は 400・検索（空白は無視）・モーダルからの同期で担当が「KH霧島店 管理」・反響の行と顧客に店舗・担当が入る・2回目は二重に作らない
- 画面（Playwright）15/15：GET の条件（今月の5か月前〜今月・未同期・30件）・URL に出さない・30件まで・行に担当の選択欄なし・スクロールで offset=30・「すべて」で URL に filter・検索・モーダル（店舗を選ぶまで押せない・担当が空なら「店舗名 管理」）・同期で同期済み・DB・再読み込みで条件が戻る・サマリーの GET と期間・例外なし
- 型チェック（画面・②）・PHP の文法チェック・使っていない変数なし（今回のファイル）・定義書の原稿と実物（2表）一致

## 次の版でやること
- 集客イベントの反響一覧（header/event/EventList.tsx）の移動・GET 化・見た目の変更（2026-12-04 の追加の依頼。計画を出して承認のあと）
- 商圏からのアクセス（市町村まで）

## 学ぶべき知識（この版の作業から）
### Docker
1. **コンテナを作り直す順番とデータの移行**：今回は ② を先に新しくしてから SQL を流す順にした。新しい受け口が動いてから古いデータを移すと、移すあいだに届いたデータが古い場所に残らない。
2. **コンテナの外から中の DB に SQL を流す**（`docker cp` ＋ `docker exec … mariadb < ファイル`）：ローカルでは ① と同じ `--safe-updates` を付けて、本番で止まる文が無いかを先に確かめた。
3. **コンテナごとの役割を分ける**：見学クラウドの予約は ① を通らず ② に直接届く。どのコンテナ（サーバー）がどの入口を受けるかを知っていると、テストの送り先を間違えない。

### Linux
1. **改行コード（CRLF／LF）**：今回 CRLF のファイルを置き換えようとして一致しなかった。`\r\n` を意識して直し、元の改行のまま書き戻した。
2. **シェルの特殊文字**（`` ` ``・`$`・`!`）：バッククォートはシェルではコマンドの実行になる。SQL のバッククォートをシェルの中に書くと消えてしまったので、ファイルに書いてから使った。
3. **ファイルの移動と履歴**（`git mv`）：ディレクトリを移すときに `git mv` を使うと、履歴が移動として残る。

### Express
1. **ページ分け**（offset・limit）：1回に返す行を30件にし、合計の件数（total）とボタン用の件数（counts）は別の SQL で数えた。全件を送らないので転送量が小さい。
2. **トランザクション**：同期では、反響の行の担当を直すことと顧客を作ることを、1つのトランザクションにまとめた。途中で失敗すると、どちらも元に戻る。
3. **受け口の中で行き先を分ける**：見学クラウドの予約は、キャンペーン名で event_db と inquiry_customer に振り分けた。一時的な分け方は、1か所の一覧（EVENT_DB_CAMPAIGNS）にまとめて外しやすくした。

### SQL
1. **消す前に写しを取る**（`CREATE TABLE … LIKE`・`INSERT … SELECT`）：元の表と同じ形の表を作り、消す行を丸ごと写した。
2. **写しと突き合わせて消す**（`DELETE … JOIN`）：写しの表にある行だけを消すので、写しに失敗していれば何も消えない。
3. **何度流しても同じになる INSERT**（`NOT EXISTS`・`INSERT IGNORE`）：すでにある行は足さないので、手順を2回流しても重ならない。

### React
1. **無限スクロールの共通フック**（usePagedList）：条件が変わると最初の30件から読み直し、下に近づくと続きを読む。画面ごとに同じ仕組みを書かずに済む。
2. **モーダルを別の部品にする**（IntroductorySyncModal）：同期の入力と確認を1つの部品にまとめ、一覧の表から入力欄をなくした。表が軽く、押し間違いも減る。
3. **URL を状態の入れ物にする**（useListUrlSync）：絞り込みの条件を URL に出し、開いたときに URL から戻す。既定の値は出さないので、アドレスが短い。
