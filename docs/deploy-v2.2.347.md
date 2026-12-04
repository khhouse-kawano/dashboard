# デプロイ手順 v2.2.347　カレンダー：イベント内容（プレゼント）・社内キャンペーン

⚠️ v2.2.346 のあと（v2.2.347 のブランチは v2.2.346 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・event_calendar に contents（イベント内容。JSON の配列）を足す・新しい表 internal_campaign（社内キャンペーン）・過去のイベント247行の内容（自社サイトと突き合わせたもの）・定義書2表・業務ガイド1本（「カレンダー」） | ① DB `backend/scripts/sql/2026-12-04_update_log_2.2.347.sql` |
| 2 | イベントの登録・変更が contents を受ける（小さな差を丸める：全角英数→半角・空白の続き→1つ）。② だけの request を2つ通す | ① PHP `backend/src/core/calendar.php`・`handlers/calendar_add.php`・`handlers/calendar_change.php`・`core/express_proxy.php`（2つのリスト）・`core/db.php`（GET_ALLOWED_REQUESTS） |
| 3 | 内容の候補（GET `calendar_contents_suggest`）・社内キャンペーンの保存（POST `internal_campaign_save`）・calendar_month が社内キャンペーンも返す | ② VPS `backend-express`（features/calendarContents.ts（新規）・calendarMonth.ts・gateway/registry.ts） |
| 4 | 画面：追加の行は「イベント内容」（候補つき・追加・削除）。登録済みは詳細の吹き出しで内容を直す。全体表示の探客イベントの下に「社内キャンペーン」の行 | ① 画面 `frontend`（calendar/Calendar.tsx・calendarStyle.ts・calendarContents.ts（新規）・InternalCampaignModal.tsx（新規）、shared/ui/TagListInput.tsx（新規）・shared/README.md・utils/version.ts） |

- 直したテーブル：event_calendar（列 contents を足す）・internal_campaign（新規）。定義書の原稿 `backend/scripts/tabledef/tables/event_calendar.md`・`internal_campaign.md`。
- ② の環境変数は足さない。

## 順序
```
1. GitHub で v2.2.347 を production へマージ（PR。v2.2.346 のあと）
2. ① SQL：2026-12-04_update_log_2.2.347.sql   ← ⚠️ 1回だけ
3. ① PHP：calendar.php・calendar_add.php・calendar_change.php・express_proxy.php・db.php
4. ② VPS：取り込んで express-api を作り直す
5. ① 画面：ビルドして上げる
```
- ⚠️ 2 を 3 より先に（PHP が contents の列に書くため。列が無いとイベントの登録が失敗する）。
- ⚠️ 5 を 4 より先に上げると、候補が出ない・社内キャンペーンを保存できない（イベントの登録はできる）。

### 手順2　【① SQL】
```bash
mysql < 2026-12-04_update_log_2.2.347.sql
```
確かめる：
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW FULL COLUMNS FROM event_calendar WHERE Field = 'contents';
SHOW TABLES LIKE 'internal_campaign';
SELECT COUNT(*) FROM event_calendar WHERE contents IS NOT NULL;
```
いちばん上が 2.2.347、contents の列（text・utf8mb4）と internal_campaign があり、内容の入った行がおよそ 247 ならよい（本番にしか無い行・ローカルと名前が違う行は入らないので、少し少なくてもよい）。
- 過去の内容の UPDATE は id と title の両方で絞り、すでに内容がある行は書き換えない（何度流しても同じ）。

### 手順3　【① PHP】
5つのファイルを上げる。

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
- `git log` が v2.2.347 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. トークン無しで 401 が返ること（① を通って ② に届いている）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=calendar_contents_suggest"
   ```
   「認証が必要です」なら届いている。「該当する処理がありません」（404）なら ① の PHP が古い。
2. カレンダーの全体表示で、探客イベントの下に「社内キャンペーン」の行が出る。押すと登録のモーダルが開き、登録すると橙色の帯が出る。
3. 日付を押したモーダルの「追加」の行に、総新規などの欄の代わりに「イベント内容」がある。「アマ」などと打つと候補が出る。
4. 2026年11〜12月のクリスマスマイホームフェアの行のタイトルの下に、Amazonギフトカード20,000円分・ReFa などの札が出る。

## 確かめたこと（ローカル）
- ① を通した API 25/25：トークン無し 401（候補・社内キャンペーン）。イベントの登録（① の PHP）で contents が JSON で入る（空白・空・重複を落とす）。内容だけの変更・空で NULL・名前だけの変更では内容を変えない。社内キャンペーンの追加・変更・削除と入力の誤り（400）。calendar_month がその月にかかるキャンペーンだけ返す・イベントに contents が入る。候補はイベントとキャンペーンの両方から回数の多い順・消したイベントは数えない。小さな差の丸めが ① の PHP と ② で同じ
- 画面（Playwright）23/23：社内キャンペーンの行の位置・追加の行に人数の欄が無い・候補が出て押すと欄に入る・追加／Enter／重複しない／削除・保存で contents を送り DB に入る・詳細の吹き出しで足す／消すとすぐ保存・社内キャンペーンの登録／変更／削除／帯・event_calendar に入らない・例外なし
- 過去のイベント内容：自社サイト7つ（国分ハウジング・DAY JUST HOUSE・なごみ・2L・JUSFY・PG HOUSE・ie-miru）のサイトマップと、カレンダーの URL・アクセスの記録の着地ページから 2,093 ページを読み、イベント名（作業用の書き込みを除く）・ブランド・時期で突き合わせた。文章から取れないページは画像を目で読んで書き起こした。59種類・247行。「ギフトカード」は「Amazonギフトカード」にそろえた。当たらなかった・読めなかったもの（DAY JUST HOUSE の一部など）は入れていない
- 定義書の原稿と実物（--check）が2表で一致・型チェック（画面・②）・PHP の文法チェック

## 切り戻し
- ① の画面を前の版（v2.2.346）に戻す。② と ① の PHP は戻さなくてよい（使われなくなるだけ）。
- 表と列は残してよい（使われなくなるだけ）。

## 学ぶべき知識（この版の作業から）
### Docker
1. **イメージとコンテナの違い、`build` と `up -d` の役割**：手順4の `dcp build express-api`（コードからイメージを作り直す）と `dcp up -d express-api`（新しいイメージでコンテナを入れ替える）。片方だけでは新しいコードが動かない理由が分かる。
2. **compose での環境変数の渡し方**：`.env` を置くだけでは届かず、`environment:` に書いたものだけがコンテナに渡る。② で 401 になった過去の原因（v2.2.322）がこれ。
3. **コンテナのメモリ・CPU の上限と再起動の決まり**（`mem_limit`・`cpus`・`restart`）：sync を ② に移すとき（DRAFT_SYNC.md の段階3）に、Chromium が暴れても API が止まらないようにする仕組み。

### Linux
1. **プロセスとメモリの見方**（`top`・`free -h`・`ps aux`）：VPS が重いときに、何がメモリを食っているかを自分で確かめられる。
2. **パスと作業場所**（絶対パス・相対パス・`cd`）：コマンドが「どこで」動くかで結果が変わる。手順4の `cd ~/dashboard` が抜けると、別の場所で git が動く。
3. **ログの読み方**（`tail -f`・`grep`・`docker compose logs`）：失敗したときに最初に見る場所。全部を読まず、時刻とキーワードで絞る。

### Express
1. **リクエストが届いて応答を返すまでの流れ**（ルーティング → 認証 → 処理 → 応答）：② のゲートウェイ（registry.ts）は、`request` の名前で処理を選び、`auth: 'staff'` で認証している。
2. **async/await と失敗の返し方**（`try/catch`・ステータスコード 400／401／403／500）：社内キャンペーンの保存は、入力の誤りを 400、ログインなしを 401 で返している。画面はその番号で出す文言を変える。
3. **入力をそのまま SQL に入れない**（プレースホルダ `?`）：`execute('... WHERE id = ?', [id])` のように値を分けて渡すと、SQL インジェクションを防げる。

### SQL
1. **文字コードと照合順序**（utf8mb3／utf8mb4・`COLLATE`）：今回の contents の列は絵文字も入る utf8mb4。古い表（utf8mb3）に列を足すときに、列ごとに文字コードを選べる。
2. **何度流しても同じ結果になる UPDATE**（冪等）：今回の過去の内容は `WHERE id = ? AND title = ? AND contents IS NULL`。主キーで絞り、すでに入っている行は書き換えないので、2回流しても壊れない。
3. **JSON を1つの列に持つか、別の表に分けるか**：contents は JSON の配列の文字列で持った（入力と表示が簡単）。「プレゼントごとに集計したい」が増えたら、1行1プレゼントの表に分けるほうが SQL で数えやすい。

### React
1. **state と「制御された入力」**（`value` と `onChange`）：イベント内容の部品（TagListInput）は、値を呼ぶ側が持ち、部品は新しい配列を返すだけ。どこに値があるかが分かると、不具合を追いやすい。
2. **useEffect・useMemo の依存配列**：配列に入れ忘れると、条件を変えても画面が変わらない（顧客DB のコメントにある「入れ忘れると絞り込まれない」）。
3. **共通部品の作り方**（props の決め方・CSS の閉じ込め）：TagListInput は shared に置き、カレンダーと社内キャンペーンの両方で使っている。CSS は接頭辞（`tli_`）を付けて、ほかの画面を汚さない。
