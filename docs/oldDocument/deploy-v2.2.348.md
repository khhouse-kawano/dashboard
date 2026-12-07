# デプロイ手順 v2.2.348　カレンダーのイベント内容のアイコン・マーケティング用 → チームサマリー・販促媒体ごとの昨対・1月のキャンペーン

⚠️ v2.2.347 のあと（v2.2.348 のブランチは v2.2.347 から切ってある）。⚠️ v2.2.347 の SQL を流してから、この版の SQL を流すこと。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・2026年1月に始まるイベント（全ブランド・全店舗。ISアポは除く。68行）のギフトカードを「Amazonギフトカード50,000円分」にする・業務ガイド3本（カレンダー・チームサマリー（注文・建売）・マーケティング用（店舗の4象限））。テーブルは変えない | ① DB `backend/scripts/sql/2026-12-04_update_log_2.2.348.sql` |
| 2 | チームサマリーの販促媒体ごとに昨対（last：前の年の同じ月の 総反響・来場・次アポ・契約）を返す。request は今までの team_summary_medium のまま | ② VPS `backend-express`（features/teamSummary/index.ts） |
| 3 | カレンダー：イベントの一覧から総新規・有効新規・次アポ・管理客・詳細の列をなくし、イベント内容をアイコンつきで並べる（「編集」でその行で内容・URL を直す）。マーケティング用：表の店舗名からチームサマリーのその店舗（期間・事業を引き継ぐ）。チームサマリー：販促媒体ごとに昨対・URL の division で事業を決める | ① 画面 `frontend`（calendar/Calendar.tsx・calendarStyle.ts・InternalCampaignModal.tsx、marketing/MarketingQuadrant.tsx・QuadrantTable.tsx、teamSummary/TeamSummary.tsx・KpiTable.tsx・teamSummaryStyle.ts、shared/ui/TagListInput.tsx・contentIcons.ts（新規）・shared/README.md・utils/version.ts） |

- ① の PHP は変えない。② の環境変数は足さない。テーブルは変えない（定義書もそのまま）。
- 人数の記録（reserved_calendar）は消していない。店舗表示のカレンダーの数と「反響集計」は今までどおり（2026-12-04 の指示で残す）。

## 順序
```
1. GitHub で v2.2.348 を production へマージ（PR。v2.2.347 のあと）
2. ① SQL：2026-12-04_update_log_2.2.348.sql   ← ⚠️ 1回だけ。⚠️ v2.2.347 の SQL のあと
3. ② VPS：取り込んで express-api を作り直す
4. ① 画面：ビルドして上げる
```
- ⚠️ 4 を 3 より先に上げると、販促媒体ごとの昨対が出ないだけ（ほかは動く）。

### 手順2　【① SQL】
```bash
mysql < 2026-12-04_update_log_2.2.348.sql
```
確かめる：
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SELECT contents, COUNT(*) FROM event_calendar WHERE flag = 1 AND startDate BETWEEN '2026-01-01' AND '2026-01-31' GROUP BY contents;
```
いちばん上が 2.2.348、1月のイベントがほぼすべて「Amazonギフトカード50,000円分」（800棟記念はガラポン抽選会・補助金キャンペーンも）で、NULL が ISアポ の2行ならよい。
- UPDATE は id と title で絞っている（何度流しても同じ）。本番にしか無い1月のイベントは入らないので、残ったものはカレンダーの「編集」で直す。

### 手順3　【② VPS】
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
- `git log` が v2.2.348 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順4　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. カレンダーで日付を押すと、一覧の列が「No・店舗・タイトル・開始日・終了日・イベント内容・変更」になり、内容がアイコンつきの札で出る。「編集」で内容を足すと、すぐ保存される。
2. マーケティング用の表の店舗名を押すと、チームサマリーがその店舗・同じ期間で開く。全体（注文・建売）から建売の店舗を押すと建売で開く。
3. チームサマリーの「販促媒体ごと」で、件数の下に「昨年 ○・+○%」が出る。

## 確かめたこと（ローカル）
- ① を通した API 5/5：トークン無し 401。販促媒体ごとの last が、同じ条件で期間だけ1年前にして読んだ数と全行一致（注文の全体・KH霧島店、建売の全体、期をまたぐ 2025/12〜2026/03）
- 画面（Playwright）15/15：カレンダーの見出し（人数・詳細の列なし）・人数の入力欄なし・アイコン（ギフト・さいころ・車）・ページのリンク・編集で足すとすぐ保存・URL は欄を離れると保存・閉じると戻る／マーケティング用の店舗名のリンク・チームサマリーを店舗・期間つきで開く・店舗の選択・昨対の表示・② への条件・注文は division を URL に出さない・全体から建売の店舗は division=spec／例外なし
- 前の版のテスト：マーケティング用（ui345）47/47・チームサマリー（ui334）13/13
- 1月のイベント：ローカルで 68 行（ISアポ の2行は除く）
- 型チェック（画面・②）・使っていない変数なし（今回直したファイル）

## 計画から変えたこと
- チームサマリーの部品（表・グラフ）を shared へ移す件は、行っていない。同じ URL（/teamSummary）で開く形にしたので、マーケティング用の画面からは部品を使わず、移す利点が無いため（移すと動いている画面の作りを変えることになる）。

## 次の版（v2.2.349）でやること
- 商圏からのアクセス（市町村まで）。商圏は sync の `src/utils/shopList.ts`（店舗ごとの市町村）を正とする。
- sync の shopList.ts に KH久留米店の福岡県60市町村を足した（2026-12-04。portalShopList.ts と同じ60件。sync のリポジトリは未コミット）。
- shopList.ts で商圏の抜けている店舗（要確認）：2L出水店・DJH加世田店（どこにも無い）、DJH延岡店・PGH霧島店・なごみ加世田店（portalShopList.ts にだけある）、PGH宮崎店（shopList.ts では「PG HOUSE宮崎店」の名前で、DB と合わない）。

## 学ぶべき知識（この版の作業から）
### Docker
1. **コンテナの中のファイルと、手元のファイルの関係**（ボリューム・バインドマウント）：ローカルの PHP は手元の `backend/src` をそのまま読むので、直すとすぐ効く。② の Express はイメージに焼き込むので、作り直し（`dcp build`）が要る。
2. **`docker exec` でコンテナの中のコマンドを動かす**：今回も DB の確認は `docker exec … mariadb` で行った。パスワードはコンテナの中の環境変数のまま使い、画面に出さない。
3. **`docker cp` でファイルを出し入れする**：SQL ファイルをコンテナに入れてから流した（`docker cp` → `mariadb < /tmp/…`）。

### Linux
1. **標準入力・標準出力とリダイレクト**（`<`・`>`・`|`）：`mariadb < ファイル` は SQL を流し込み、`> ファイル` は結果を書き出す。
2. **文字コード（UTF-8）と改行（LF／CRLF）**：git の「LF will be replaced by CRLF」は Windows と Linux の改行の違い。VPS（Linux）で動くファイルは LF が基本。
3. **環境変数**（`$VAR`・`export`）：コマンドの中の `$MARIADB_ROOT_PASSWORD` は、コンテナの中の値を使う。シェルによって `$` の展開のされ方が違うので、どこで展開されるかを意識する。

### Express
1. **同じ処理を条件だけ変えて使い回す**：昨対は、今の期間の数え方（loadCustomers・countAll）を、月だけ1年前にずらした条件（lastYearCtx）でもう一度呼んでいる。数え方を2つ持たないので、今年と昨年で食い違わない。
2. **`Promise.all` で並べて待つ**：今年・昨年・広告費の3つを同時に読み、待ち時間を短くしている。
3. **応答の形を壊さずに足す**：`last` を各行に足しただけで、古い画面は知らない項目を無視するので、画面と ② をどちらから出しても止まらない。

### SQL
1. **主キーで絞る UPDATE**（`WHERE id = ? AND title = ?`）：1月のキャンペーンは id で行を決め、title も合わせて、本番とローカルで違う行を直さないようにした。
2. **`BETWEEN` と日付の範囲**：`startDate BETWEEN '2026-01-01' AND '2026-01-31'` は両端を含む。日時の列なら 31日の 00:00 までしか入らないので注意。
3. **`GROUP BY` で結果を数えて確かめる**：流したあとに `GROUP BY contents` で、どの内容が何行あるかを数えて確かめた。1行ずつ見るより、まとめて確かめるほうが漏れに気づける。

### React
1. **props で振る舞いを足す**：TagListInput に `iconOf`（アイコンを決める関数）を渡せるようにした。部品の中身を変えずに、使う側でアイコンの決め方を選べる。
2. **リンクとクリックの重なり**（`e.stopPropagation()`）：表の行を押すと「選ぶ」、店舗名を押すと「チームサマリーへ」。リンクの押下が行まで伝わらないように止めている。
3. **URL を状態として使う**（`URLSearchParams`）：チームサマリーは URL の shop・from・to・division で開く。既定の値は URL に出さないので、アドレスが短く保てる。
