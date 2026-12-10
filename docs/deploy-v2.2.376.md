# デプロイ手順 v2.2.376　土地情報：販売中の物件だけを出す（巡回で売却済みを外す）

⚠️ v2.2.375 のあと（v2.2.376 のブランチは v2.2.375 から切ってある）。
- 土地情報の物件の状態を **販売中（active）／売却済み（ended）** の2つにした（v2.2.366 の「14日で要確認（check）」はやめた。今ある要確認は SQL で販売中に戻す）。
- 拡張機能（0.4.0）が一覧の**最後のページ番号**を一緒に送る。② は、同じ社員が同じ一覧を **1ページ目から最後のページまで抜けなく**送ったことを取り込みの記録で確かめたら「巡回が終わった」として表 `estate_crawl` に1行入れる。
- 最後まで見た巡回で **2回続けて**出てこなかった販売中の物件を売却済みにする（1回だけで決めないのは、何時間もかかる巡回のあいだに物件の並びがずれて見落とすことがあるため）。巡回していない一覧の物件は販売中のまま。また一覧に出てくれば販売中に戻る（履歴は「再掲載」）。
- 画面 /estate（土地情報）は **販売中だけ**を出す（表も地図も。状態の選択・要確認のカードは外した。2026-12-10 の指示「売却済みをテーブルやマップに表示する必要はない」）。物件名の下に「確認 12/10」（最後に一覧で確かめた日。2日以上前は薄く）。上に「巡回の状況」（一覧ごとに最後まで見た日時・途中の巡回。36時間以上たった一覧は黄色）。
- システム管理の「土地情報の取り込み状況」は「要確認」を「売却済み」の数に変えた。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・`estate_listing` に2列（`last_list_key`・`ended_at`）・要確認を販売中に戻す・`estate_import_log` に3列（`list_key`・`page_no`・`last_page`）・表 `estate_crawl`（新規）・業務ガイド3本・テーブル定義書4つ | ① DB `backend/scripts/sql/2026-12-10_update_log_2.2.376.sql` |
| 2 | 巡回の終わりの判定と売却済み（`crawl.ts` 新規）・取り込みで一覧とページを記録・一覧は販売中だけ・新しい GET `estate_crawl_status`・要確認の定時の処理をやめる・分析DBに `estate_crawl` | ② VPS `backend-express/src/features/estateDb/`（crawl.ts・import.ts・schema.ts・list.ts・status.ts・maintenance.ts）・`gateway/registry.ts`・`analytics/maskRules.ts`・`maskPolicy.ts` |
| 3 | 許可リストに `estate_crawl_status` | ① PHP `backend/src/core/express_proxy.php`（2つのリスト）・`backend/src/core/db.php`（GET_ALLOWED_REQUESTS） |
| 4 | 土地情報（販売中だけ・確認日・巡回の状況）・取り込み状況（売却済み）・版の表示 2.2.376 | ① 画面 `frontend` |
| 5 | 拡張機能 0.4.0（最後のページ番号を送る・ポップアップに「最後まで見た一覧」） | 拡張機能 `estate-collector/`（配り直し） |

### この版に追加したもの（2026-12-11。同じ版で続けた）
- **マーケティング用（/storeQuadrant）の消化予算**：必要予算を **昨年の同じ時期の契約単価（基準契約単価）** で出すようにした（例 2026/06〜11 を見ているときは 2025/06〜11 の 消化広告費 ÷ 契約。どちらも反響日起算）。契約単価のセルの下に小さく「基準（昨年）¥…」。昨年の契約が0件の店舗は必要予算・過不足が「―」。
- **顧客の編集（注文。InformationEdit.tsx）に「土地検索」**：フッターの一番左。希望の学校区（6つのどれか）か建設予定地が入っているときだけ出る。押すとモーダルの下に土地の表（土地情報と同じ表を shared/estate/ に移して共通化）が出て、表までスクロールしてフォーカス。30件ずつ、表を下までスクロールで次の30件。学校区か建設予定地の**どれかに合う**販売中の土地（両方に合う物件が先）。
- **土地情報（/estate）に「学校区を探す」**：学校名の一部から九州全体の学校区を候補に出し（販売中の件数つき・最大20件）、選ぶとその学校区で絞る（市区町村を選ばなくてよい）。新しい GET `school_district_search`。
- **拡張機能 0.5.0**：ページの物件を送り終えたかの印を `<html>` の data 属性に付ける（`data-ec-state` など）。
- **巡回（portal-crawl。この PC の `~/.claude/skills/portal-crawl/`。リポジトリの外）**：拡張機能の印を待って次のページへ（1ページの最低の間隔 10 秒。今までは 45〜60 秒滞在で約77秒）、送れなかったページは開き直す、SUUMO は1ページ100件、認証の画面が出たら10分止めて3回続いたら巡回をやめる（突破・回避はしない）。
- **② の一覧の鍵（list_key）**から1ページの件数の指定（SUUMO の `pc`・アットホームの `limit`）を外した（件数を変えても同じ一覧として巡回の記録がつながる）。

| # | 何が変わるか（追加分） | どこ |
|---|---|---|
| 1 | 更新履歴の文（同じ INSERT に追記）・業務ガイド4本（土地情報・拡張機能・マーケティング用・顧客DB）・テーブル定義書3つ（一覧の鍵の説明） | ① DB 同じ SQL ファイルの末尾 |
| 2 | 消化予算の基準（`adBudget.ts`）・顧客の希望に合う土地（`estateDb/wish.ts` 新規・`list.ts`）・`school_district_search`（`schoolDistrict/api.ts`・`registry.ts`）・一覧の鍵（`crawl.ts`）・user_state の `columns.estateWish` | ② VPS |
| 3 | 許可リストに `school_district_search` | ① PHP `express_proxy.php`（2つ）・`db.php` |
| 4 | 4象限の基準契約単価・顧客の編集の土地検索・土地情報の学校区を探す・共通の部品（`shared/estate/`・`shared/ui/SuggestInput.tsx`） | ① 画面 |
| 5 | 拡張機能 0.5.0（送り終えた印） | 拡張機能（配り直し。0.4.0 の代わりに 0.5.0） |
| 6 | 巡回の高速化 | 巡回に使う PC の `~/.claude/skills/portal-crawl/`（この PC は入れ替え済み） |

## 順序
```
1. GitHub で v2.2.376 を production へマージ（PR）
2. ① SQL：2026-12-10_update_log_2.2.376.sql   ← 1回だけ。② より先（② が新しい列と estate_crawl に書くため）
3. ② VPS：コードを取る → express-api を作り直す
4. ① PHP：express_proxy.php・db.php を上げる
5. ① 画面：ビルドして上げる
6. 拡張機能：0.5.0 の zip を作る → 巡回に使う PC で入れ替える
7. 巡回：巡回に使う PC の portal-crawl（スキル）を入れ替える（この PC は済み。拡張機能 0.5.0 を入れてから）
```
- ② を上げてから ① の PHP。0.3.0 の拡張機能のままでも取り込みは今までどおり動く（最後のページ番号が届かないので、巡回が終わった扱いにならず、売却済みにならないだけ）。

### 手順2　【① SQL】
```bash
mysql < 2026-12-10_update_log_2.2.376.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW COLUMNS FROM estate_listing LIKE 'last_list_key';
SHOW COLUMNS FROM estate_listing LIKE 'ended_at';
SHOW COLUMNS FROM estate_import_log LIKE 'page_no';
SHOW COLUMNS FROM estate_crawl;
SELECT status, COUNT(*) FROM estate_listing GROUP BY status;   -- check が 0 になっている
SELECT title FROM guide_article WHERE title IN ('土地情報', '土地情報DBの拡張機能', '土地情報の取り込み状況');  -- 3行
```
- 要確認を販売中に戻す UPDATE は `SET SQL_SAFE_UPDATES = 0/1` で挟んである（主キーの WHERE `id > 0` 付き）。

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
dcp build express-api
dcp up -d express-api
```
- 新しい環境変数は無い。
- 起動のログに `estateMaintenance: 土地情報DB の手入れ（名寄せ）を始めます（1時間ごと）` が出る（「要確認」の文字が消えている）。

### 手順4　【① PHP】
`backend/src/core/express_proxy.php` と `backend/src/core/db.php` を ① の `/dashboard/api/core/` に上げる。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
build の中身を ① の `/dashboard/` に上げる（いつもどおり）。

### 手順6　【拡張機能】
v2.2.364 の手順書（`docs/deploy-v2.2.364.md`）の「拡張機能の配り方と入れ方」の **A（zip を作る）** と **C（新しい版を配るとき）** と同じ。今回の zip は `estate-collector-0.5.0.zip`（6ファイル。2026-12-11 に作り直した）。
- 巡回（portal-crawl）に使う Chrome は必ず 0.5.0 に入れ替える（0.4.0 未満だと売却済みが付かない。0.5.0 未満だと巡回が印を待てず、前と同じ 45〜60 秒の滞在になる）。

### 手順7　【巡回（portal-crawl）】
- この PC（`C:\Users\shinji-kawano\.claude\skills\portal-crawl\`）は入れ替え済み。直す前の写しは `bk/portal-crawl-before376/`（コミットしない）。
- 別の PC でも回すときは、このフォルダをそのまま相手の PC の同じ場所にコピーする（SKILL.md の「別の Windows PC へ移す」）。
- 巡回専用 Chrome（`~/tools/portal-crawl/chrome-profile`）の拡張機能を 0.5.0 に入れ替えてから回す。
- 初回は1県だけ回し、ログ（`~/tools/portal-crawl/crawl-<portal>.log`）に `pageN sent (items=… sent=…)` と `done pageN (10s)` 前後の秒数が出ることを確かめる。`no send mark` が続くときは拡張機能が 0.5.0 になっていない。
- ⚠️ 認証の画面が出たら `auth screen: pause 10 min`、3回続くと `STOPPED (auth screen)` で止まる。時間をおいて `-Prefs <県> -Start N` で再開する（判定の画面は突破・回避しない）。

## 終わったら（動作確認）
1. 【①】`https://khg-marketing.info/dashboard/api/gateway/?request=estate_crawl_status` にトークン無しで送り、401 が返る（② まで届いている。404 なら許可リストの漏れ）。
2. 【① 画面】土地情報を開く：カードが「販売中・今日の新着・この7日の値下げ」の3つ／状態の選択が無い／物件名の下に「確認 月/日」／上に「巡回の状況」。
3. 【拡張機能】0.4.0 で一覧を1ページ目から最後のページまで続けて開く → アイコンを押すと「最後まで見た一覧」に「○ ページを最後まで見ました・売却済み 0 件」。土地情報の「巡回の状況」にその一覧が出る。
4. 売却済みが付き始めるのは、デプロイのあと**3回目に最後まで見た巡回**から（1回目で物件に一覧が付き、2回目・3回目に続けて出てこなかった物件が売却済みになる）。
5. （追加分）【①】`?request=school_district_search&q=西` にトークン無しで送り 401。
6. （追加分）【① 画面】土地情報の「学校区を探す」に学校名の一部を入れる → 候補を押すとその学校区で絞れる。
7. （追加分）【① 画面】顧客DB で希望の学校区か建設予定地が入っているお客様を開く → フッターの一番左の「土地検索」→ 下に土地の表。表を下までスクロールすると続きが出る。
8. （追加分）【① 画面】マーケティング用で「消化予算」を入れる → 契約単価の下に「基準（昨年）」、必要予算が「目標 × 基準契約単価」。
9. （追加分）【巡回】1県だけ回して、ログの1ページの秒数（`done pageN (Ns)`）と `sent` を確かめる。

## 確かめたこと（ローカル）

追加分（2026-12-11）：
- ① を通した API（`bk/api376b.cjs`）22項目 OK：消化予算の base が 2025/06〜11 を直接読んだ値と全店舗で一致（注文30店舗・建売7店舗）／`school_district_search`（401・西谷山 → 西谷山小学校 113 件・最大20件・空は0件）／選んだ学校区で一覧（市区町村なし）／顧客の希望：学校区「西谷山小」113件・建設予定地「鹿児島県鹿児島市草牟田２丁目」75件・県だけ7,538件・学校区は建設予定地の市区町村の中だけ・両方に合う40件が先・「鹿児島市立谷山中学校」192件・meta=off・30件ずつで重ならない。件数はすべて SQL で数えた値と一致。
- 画面（Playwright・ポート 3100。`bk/ui376c.cjs`）18項目 OK：学校区を探す→候補→選ぶと URL に elementary・表が西谷山小学校だけ／顧客の編集のフッターの一番左に「土地検索」・押すと表にフォーカス・はじめ30件・列は7つ・xl のモーダルに横スクロールなしで収まる・下までスクロールで60件・閉じる・希望の無い顧客には出ない／4象限の消化予算に「基準（昨年）」。
- 前に作ったテスト（巡回の API 24項目・土地情報の画面 10項目）も、表を共通の部品に移したあとにもう一度通した（すべて OK）。
- 一覧の鍵：`…&pc=100&page=3` と `…&pc=50` が同じ鍵、アットホーム `/page7/?limit=50` → `www.athome.co.jp/tochi/kagoshima/list/`（② のコンテナの中で確かめた）。
- 拡張機能 0.5.0：型チェック・ビルド・zip。
- 巡回スクリプト：ローカルのテスト用ページ（`bk/crawlsrv376.cjs`。ポータルの代わり）と別のポート・別のログの置き場所で、送り終えたら10秒で次へ／送れなかったページは開き直して送れたら次へ／印が無いページは前と同じ 45〜60 秒／認証の画面が3回続いたら STOPPED、を確かめた。
  - ⚠️ 1回目のテストでは `-TestBase` が効かず（PowerShell の変数名は大文字小文字を区別しないため、common.ps1 の `$Script:TestBase` が引数 `-TestBase` を消していた）、**実物の HOME'S（鹿児島県）を 1〜12 ページ開いた**（23:24〜23:34、1ページ約50秒。テスト用の Chrome には拡張機能が無いので取り込みは無し。認証の画面は出ていない）。気づいて止め、変数名を `$Script:PageBaseForTest` に変えてから、ローカルのページだけを開くことを確かめて試し直した。
- 型チェック（画面・②・拡張機能）・PHP の文法（express_proxy.php・db.php）・定義書の原稿と実物の照合（estate_listing・estate_import_log・estate_crawl に問題なし）。
- **未確認**：実物のポータルでの新しい巡回の速さ（戻ってから1県で測る）。本番の ① の応答の速さ（送信の待ちに効く）。
- **API（① を通して。`bk/api376.cjs`。24項目すべて OK）**：トークン無しの `estate_crawl_status` は 401／1ページ目で `crawl` は null・一覧の鍵はページ番号を除いた URL・物件に `last_list_key`／最後のページで巡回が終わる（売却済み 0。1回目は決めない）・`estate_crawl` に1行／最後のページを送り直しても行は増えない／2ページ目が抜けた巡回は終わらない／2回目の巡回で1回だけ出てこない物件は販売中のまま／3回目の巡回で売却済み 1（`ended`・`ended_at`・履歴 `sold`（staff_id は空）・`sold_count` 1）・ほかの物件は販売中のまま／`estate_list` は `status=ended`・`status=all` を付けても販売中だけ／行に `lastSeenAt`・KPI に check と soldWeek が無い／`estate_crawl_status` の最後まで見た回（2ページ・売却済み1・古くない・鹿児島県）と途中の巡回／売却済みの物件がまた出てくると販売中に戻り（`ended_at` は空）履歴に `relisted`／`lastPage` の無い古い拡張機能の送信も成功／実データの物件は売却済みにならない。
  - ⚠️ ローカルの実データ（約3.9万件）は消さないよう、テストの物件は番号 9376xxxxxx・一覧は `?t376=1` 付きで作り、最後にそれだけ消した。
- **一覧の鍵の読み方**（② の `listPageOf`・`prefOfList`）：アットホーム `/list/page12/?limit=50` → 12・`/list/?limit=50`、SUUMO の `JJ010FJ001/?…&ta=46&pc=50&page=7` → 7・ほかの値は名前の順・鹿児島県、HOME'S `?page=3` → 3。
- **拡張機能の最後のページ**（保存した3サイトの HTML。`bk/paging376.cjs`。5項目すべて OK）：アットホーム 84（1ページ目・84ページ目）・SUUMO 40（787件÷20件）・HOME'S 43（1ページ目・43ページ目。⚠️ HOME'S のページ送りはクラス名に `listPaging` を含む要素の中の ul。件数の「1,285」は数えない）。ポータルには通信していない（route で全部止めた）。
- **画面（Playwright・ポート 3100。`bk/ui376.cjs`。10項目すべて OK）**：カードは3つ／状態の選択なし／URL に `status=ended` があっても販売中だけ／売却済み・要確認の札なし／「確認 月/日」と3日前の物件は薄い字／巡回の状況（見出し・開くと一覧の行・途中の巡回）／取り込み状況に「販売中の物件」「売却済み」・「要確認」なし／画面のエラーなし。
- 型チェック（画面・②・拡張機能）・PHP の文法（express_proxy.php・db.php）・拡張機能のビルド（zip 6ファイル）・テーブル定義書の原稿と実物（`--check`。4表とも問題なし）。

## 決めたこと・判断したこと（2026-12-10）
- 状態は2つ（販売中・売却済み）。毎日巡回する前提で、「一覧に出ていれば販売中、最後まで見たのに無ければ売却済み」（利用者の決定）。巡回しなかった一覧の物件は販売中のまま（利用者の確認済み）。
- 売却済みは表にも地図にも出さない（利用者の指示）。② の `estate_list`・`estate_map_points` は `status` を受けても使わず、いつも販売中だけ。
- 1回の巡回で決めず、**2回続けて**出てこなかったら売却済み（`MISSED_CRAWLS = 2`）。巡回のあいだに並びがずれて見落とした物件を売却済みにしないため。
- 巡回の終わりは拡張機能の申告ではなく、② が取り込みの記録（同じ社員・同じ一覧・1ページ目から後に 1〜最後のページがそろう）で確かめる。ページ番号も拡張機能に頼らず URL から読む。
- 一覧は「ページ番号を除いた URL」で分ける（並び順・絞り込みを変えると別の一覧）。売却済みにするのは、その物件が**最後に出てきた一覧**の巡回だけ（ほかの一覧の巡回では消さない）。

## 次の版でやること
- ⚠️ デプロイより前に取り込んだ物件は `last_list_key` が空で、デプロイのあと一度も一覧に出てこなければ売却済みにならない（＝デプロイ前に売れた物件は残る）。都道府県まるごとの一覧を最後まで見た巡回のときに、同じサイト・同じ都道府県の「一覧が空の物件」も対象にするかを利用者と決める。
- 巡回を速くする件（滞在時間を短く・送信が届いたら次のページへ・1ページの件数を増やす）は portal-crawl のスキル側の改修として別に相談する。

## 学ぶべき知識（この版の作業から）
### Docker
- （追加分）ローカルの `tsx` で ② のファイルを読むと `env.ts` が DB の環境変数を求めて止まる。② の関数だけを試すときは `docker exec dashboard-express-api-1 npx tsx <file>` でコンテナの中で動かす（環境変数がそろっている）。
- ネイティブのバイナリを含むライブラリ（esbuild）は OS ごとに中身が違う。`estate-collector/node_modules` は Linux 用が入っていて Windows では動かなかったので、`ESBUILD_BINARY_PATH` で Windows 用の実行ファイル（`backend-express/node_modules/@esbuild/win32-x64`）を指してビルドした。コンテナと手元で node_modules を共有すると起きる。
- `docker exec … npx tsx -e` で、② のコンテナの中の関数（`listPageOf`）を直接呼んで確かめられる。ビルドし直さずに小さな関数を試すのに便利。
- `dcp up -d express-api` は作り直したコンテナだけを入れ替える。DB の列を先に足しておけば（手順2）、新しい ② が起動直後から新しい列に書ける。順番を逆にすると、取り込みが「列が無い」で失敗する。
### Linux
- （追加分）PowerShell の変数名は大文字小文字を区別せず、`$Script:TestBase` と引数 `$TestBase` は同じ変数になる。dot-source（`. common.ps1`）した中で同じ名前に代入すると、引数が上書きされる。テスト用の切り替えは名前を分け、ポータルに通信していないことを最初の数十秒で確かめてから続ける。
- `sh -c '… < /tmp/t.sql'` のリダイレクトはコンテナの中のシェルで行われる。手元のファイルは先に `docker cp` で入れる（Git Bash では `MSYS_NO_PATHCONV=1` でパスの書き換えを止める）。
- `mariadb -N -B` の出力のタブは文字の `\t` に置き換わることがある。ファイルにしてから別のツール（定義書の `--check`）に渡すときは本物のタブに直す。
- テストで実データを消さないために、テスト用の値に目印（番号 9376…、URL の `?t376=1`）を付け、消すときはその目印だけを条件にした。
### Express
- （追加分）同じ GET（`estate_list`）に条件を足して別の画面から使うとき、要らない重い集計（KPI・選択肢）は `meta=off` のように呼ぶ側で切れるようにする。並べ替えの式に `?` を使うときは、WHERE の値のあとに ORDER BY の値を並べる（SQL の中の順番どおり）。
- 取り込みのトランザクションの**後**で巡回の判定をした。判定は取り込みの記録（同じトランザクションで書いた行）を読むので、コミットの前だと自分の行は見えても、失敗したときに取り込みまで巻き戻ってしまう。判定の失敗は `try/catch` でログだけにして、取り込みは成功のまま返す。
- 同じ巡回を2回数えないように、`UNIQUE (site, list_key, started_at)` と `INSERT IGNORE` の `affectedRows` で「初めて入れたときだけ」売却済みの処理をした（拡張機能は送れなかった送信を後で送り直すため）。
- zod の `z.coerce.number().int().min(1).max(5000).nullable().optional().catch(null)` で、古い拡張機能（値が無い）やおかしな値でも 400 にせず null として受けた（後方互換）。
### SQL
- （追加分）「どれかに合う（OR）」と「両方に合うものを先に」は、WHERE に OR、ORDER BY に `(CASE WHEN 条件1 THEN 1 ELSE 0 END) + (CASE WHEN 条件2 …)` DESC で1本の SQL にできる。
- 「2回続けて出てこなかった」は `ORDER BY started_at DESC LIMIT 2` の2行目の `started_at` より `last_seen_at` が前、の1つの比べで書ける。巡回ごとの出欠を表に持たなくてよい。
- 売却済みにするのは `SELECT id …` で先に選び、1行ずつ主キーで `UPDATE … WHERE id = ? AND status = 'active'`（① は SQL_SAFE_UPDATES。`AND status = 'active'` で同時に戻った物件を上書きしない）。
- `ADD COLUMN IF NOT EXISTS`・`ADD INDEX IF NOT EXISTS`・`CREATE TABLE IF NOT EXISTS` で、手順書の SQL を2回流しても壊れないようにした（update_log の INSERT だけは2回流すと2行になる）。
### React
- （追加分）「押すたびに作り直す」部品は `key={Date.now()}` を変えて出し直すと、中の読み込み（usePagedList）が最初から走り、条件も押した時点の値で固まる。出したあと `scrollIntoView` と `tabIndex={-1}` ＋ `focus({ preventScroll: true })` で表に移る。
- 「巡回の状況」は畳んだ状態で始め、見出しに一覧の数と古い一覧の数だけ出した。読めなければ `null` を返して何も出さず、物件の一覧は見られるようにした（② だけの GET で予備が無いため）。
- 日本時間の文字列の比べは `shared/format/jstDate.ts`（`parseJst`・`hoursSince`）にまとめた。`Date.parse('2026-12-10 08:00')` はブラウザの時刻帯で読まれるので、`Date.UTC(…, 時 - 9)` で日本時間として読む。
- 絞り込みのキー（`FILTER_KEYS`）から `status` を外したので、古い URL の `?status=ended` は画面の条件に入らない（URL に残っていても無害）。② 側でも `status` を使わないので、どちらから来ても販売中だけになる。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 内容 |
|---|---|---|
| backend-express/src/features/estateDb/ | **crawl.ts**（新規） | `MISSED_CRAWLS`・`MAX_PAGE`・`STALE_HOURS`・関数 `listPageOf`（URL → 一覧とページ番号）・`prefOfList`・`finishCrawlIfComplete`（巡回の終わりの判定）・`markSold`（2回続けて出てこない物件を売却済み）・`runEstateCrawlStatus`（GET estate_crawl_status） |
| backend-express/src/features/estateDb/ | import.ts | `upsertListing` に引数 `listKey`（`last_list_key` を記録・売却済みから戻すとき `ended_at` を空に・partial でも売却済みなら販売中に戻して履歴 relisted）・`runEstateImport`（一覧とページを記録・最後のページで `finishCrawlIfComplete`・応答に `page`・`crawl`） |
| backend-express/src/features/estateDb/ | schema.ts | `importSchema` に `lastPage` |
| backend-express/src/features/estateDb/ | list.ts | いつも販売中だけ（`STATUSES` を削除）・KPI から `check`・ほかの掲載も販売中だけ・地図の点に `lastSeenAt` |
| backend-express/src/features/estateDb/ | status.ts | 要確認 → 売却済み（`ended`） |
| backend-express/src/features/estateDb/ | maintenance.ts | `markStaleListings`・`STALE_DAYS` を削除（名寄せだけ） |
| backend-express/src/gateway/ | registry.ts | `estate_crawl_status`（GET・staff） |
| backend-express/src/features/analytics/ | maskRules.ts・maskPolicy.ts・docs/analytics-mask-policy.md | `estate_crawl` を業務の表に（生成） |
| backend/src/core/ | express_proxy.php・db.php | 許可リストに `estate_crawl_status` |
| estate-collector/src/shared/ | **paging.ts**（新規） | `pageFromUrl`・`maxPageIn`・`lastPageOf` |
| estate-collector/src/parsers/ | athome.ts・suumo.ts・homes.ts | `lastPage` を読む（読み取りの版 athome-2・suumo-2・homes-2） |
| estate-collector/src/ | background.ts・content/listing.ts・popup/popup.ts・shared/store.ts・shared/types.ts | `lastPage` を送る・応答の `crawl` を `lastCrawl` に残してポップアップに出す（`noteCrawl`・型 `CrawlResult`） |
| estate-collector/static/ | manifest.json・popup.html | 0.4.0・「最後まで見た一覧」 |
| frontend/src/components/estate/ | **EstateCrawlStatus.tsx**（新規） | 巡回の状況（接頭辞 ecs_） |
| frontend/src/components/estate/ | Estate.tsx・EstateTable.tsx・EstateMap.tsx・estateTypes.ts | 販売中だけ（状態の選択・要確認のカードを削除）・確認日（`SEEN_OLD_HOURS`）・地図の小窓に確認日・型 `EstateCrawlStatus` |
| frontend/src/components/header/system/ | EstateImportStatus.tsx | 要確認 → 売却済み・掲載中 → 販売中 |
| frontend/src/shared/format/ | **jstDate.ts**（新規）・README.md | `parseJst`・`hoursSince`・`monthDay`・`monthDayTime` |
| frontend/src/utils/ | version.ts | 2.2.376 |

## 業務ガイド・テーブル定義書
- 「**土地情報**」：はじめの段落（販売中だけ）・カード（販売中。要確認を削除）・絞り込み（状態を削除）・一覧の印（要確認／終了を削除・「確認 12/10」）・履歴（売却済み）・「要確認になる物件」を「販売中だけを出す（売却済みの物件）」に書き換え・「巡回の状況」の節を新規。
- 「**土地情報DBの拡張機能**」：毎日の使い方（売れた物件を見分けるには最後のページまで）・「最後のページまで見る」の節を新規（0.4.0 への入れ替え）。
- 「**土地情報の取り込み状況**」：カード（販売中・売却済み）・サイト別の表。
- テーブル定義書：`estate_listing`（status の説明・`last_list_key`・`ended_at`）・`estate_import_log`（`list_key`・`page_no`・`last_page`）・`estate_crawl`（新規）・`estate_listing_history`（`sold`）。

## 変更したコード（レビュー用）
### backend-express/src/features/estateDb/crawl.ts（新規）
```ts
/**
 * v2.2.376 土地情報DB：巡回（一覧を1ページ目から最後のページまで見た回）と、売却済みの判定。
 *
 * ─────────────────────────────────────────────
 * 状態は2つ：active 販売中（最近の巡回で一覧に出てきた）／ended 売却済み（一覧を最後まで見たのに続けて出てこなかった）。
 *   ⚠️ 巡回していない一覧の物件は、最後に見たときの状態のまま（売れていても販売中のまま。「売れていないのに売却済み」を作らないため）。
 *   ⚠️ 売却済みの物件がまた一覧に出てきたら、import.ts が販売中に戻す（履歴は「再掲載」）。
 *
 * 一覧（list_key）：一覧ページの URL からページ番号（アットホーム /pageN/、SUUMO・HOME'S ?page=N）を除き、残りの ? の値を名前の順に並べたもの。
 * 巡回が終わったか：拡張機能が読んだ最後のページ番号（lastPage）のページを受けたとき、同じ社員・同じ一覧の取り込みの記録で、
 *   いちばん新しい1ページ目から後に 1〜lastPage のページがそろっているかを確かめる（⚠️ 拡張機能の言うことだけでは決めない）。
 *   そろっていれば estate_crawl に1行（同じ1ページ目の回は1度だけ）。
 * 売却済み：その一覧が最後に出てきた一覧（estate_listing.last_list_key）で、販売中の物件のうち、
 *   **MISSED_CRAWLS 回続けて**巡回に出てこなかったもの（＝ MISSED_CRAWLS 回前の巡回の1ページ目より前にしか見ていない）。
 *   ⚠️ 1回だけで決めないのは、何時間もかかる巡回のあいだに物件が前のページへずれると、1回の巡回では見落とすことがあるため。
 *   売却済みにしたら履歴に「売却済み（sold）」を1行（staff_id は NULL）。
 * ⚠️ 1行ずつ主キーで書く（① は SQL_SAFE_UPDATES）。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { execute, query, withTransaction } from '../../db/pool';
import { insertHistory } from './import';
import { prefFromPageUrl } from './normalize';
import type { Site } from './sites';

/** 何回続けて巡回に出てこなかったら売却済みにするか */
export const MISSED_CRAWLS = 2;
/** 1ページ目からの巡回をこれより長くは待たない（日をまたぐ巡回に備えて長め） */
const MAX_CRAWL_HOURS = 48;
/** ページ番号の上限（おかしな値を弾く） */
export const MAX_PAGE = 5000;

/** SUUMO の一覧の ta（都道府県コード）→ 都道府県（normalize.ts の並びは都道府県コードの順） */
const PREF_BY_CODE = (() => {
  const names = [
    '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県', '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県',
    '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県',
    '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県', '福岡県', '佐賀県',
    '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県',
  ];
  return new Map(names.map((n, i) => [String(i + 1).padStart(2, '0'), n]));
})();

/** 一覧ページの URL → 一覧（ページ番号を除く）とページ番号。URL が読めなければ list_key は空 */
export const listPageOf = (pageUrl: string): { listKey: string; page: number } => {
  let url: URL;
  try {
    url = new URL(pageUrl);
  } catch {
    return { listKey: '', page: 1 };
  }
  let page = 1;
  const pathPage = url.pathname.match(/\/page(\d+)\/?$/);
  let path = url.pathname;
  if (pathPage) {
    page = Number(pathPage[1]);
    path = path.slice(0, pathPage.index) + '/';
  }
  const queryPage = url.searchParams.get('page');
  if (queryPage !== null && /^\d+$/.test(queryPage)) page = Number(queryPage);
  const params = [...url.searchParams.entries()].filter(([k]) => k !== 'page').sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const query = params.length > 0 ? `?${new URLSearchParams(params).toString()}` : '';
  const listKey = `${url.host}${path}${query}`.slice(0, 255);
  return { listKey, page: page >= 1 && page <= MAX_PAGE ? page : 1 };
};

/** 一覧の都道府県（URL のローマ字。SUUMO は ta の都道府県コード）。分からなければ空 */
export const prefOfList = (listKey: string): string => {
  const fromPath = prefFromPageUrl(`https://${listKey}`);
  if (fromPath) return fromPath;
  const ta = listKey.match(/[?&]ta=(\d{2})(?:&|$)/)?.[1];
  return ta ? PREF_BY_CODE.get(ta) ?? '' : '';
};

const jst = (offsetHours = 0): string =>
  new Date(Date.now() + (9 + offsetHours) * 3600e3).toISOString().slice(0, 19).replace('T', ' ');

interface StartRow extends RowDataPacket { started_at: string | null }
interface PageRow extends RowDataPacket { page_no: number }
interface CrawlRow extends RowDataPacket { started_at: string }
interface IdRow extends RowDataPacket { id: number }
interface CountRow extends RowDataPacket { n: number }

export interface CrawlOutcome {
  /** この送信で巡回が終わったか */
  complete: boolean;
  pages: number;
  /** 売却済みにした件数 */
  sold: number;
}

/**
 * 最後のページを受けたあとに呼ぶ。巡回がそろっていれば estate_crawl に1行入れ、売却済みを付ける。
 * ⚠️ 取り込みのトランザクションの後で呼ぶ（取り込みの記録が見えるように）。
 */
export const finishCrawlIfComplete = async (
  site: Site, listKey: string, lastPage: number, staffId: number, now: string,
): Promise<CrawlOutcome> => {
  const none: CrawlOutcome = { complete: false, pages: lastPage, sold: 0 };
  if (listKey === '' || lastPage < 1) return none;
  const [start] = await query<StartRow>(
    `SELECT MAX(created_at) AS started_at FROM estate_import_log
      WHERE site = ? AND list_key = ? AND staff_id = ? AND page_no = 1 AND error IS NULL AND created_at >= ?`,
    [site, listKey, staffId, jst(-MAX_CRAWL_HOURS)],
  );
  const startedAt = start?.started_at ?? null;
  if (startedAt === null) return none;
  const pages = await query<PageRow>(
    `SELECT DISTINCT page_no FROM estate_import_log
      WHERE site = ? AND list_key = ? AND staff_id = ? AND error IS NULL AND created_at >= ? AND page_no BETWEEN 1 AND ?`,
    [site, listKey, staffId, startedAt, lastPage],
  );
  if (pages.length < lastPage) return none;

  const [seen] = await query<CountRow>(
    'SELECT COUNT(*) AS n FROM estate_listing WHERE site = ? AND last_list_key = ? AND last_seen_at >= ?',
    [site, listKey, startedAt],
  );
  const inserted = await execute(
    `INSERT IGNORE INTO estate_crawl (site, list_key, pref, pages, items, sold_count, started_at, finished_at, staff_id)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)`,
    [site, listKey, prefOfList(listKey), lastPage, Number(seen?.n ?? 0), startedAt, now, staffId],
  );
  // 同じ巡回の最後のページを送り直しただけ（もう数えてある）
  if (inserted.affectedRows === 0) return { complete: true, pages: lastPage, sold: 0 };

  const sold = await markSold(site, listKey, now);
  if (sold > 0) await execute('UPDATE estate_crawl SET sold_count = ? WHERE id = ?', [sold, inserted.insertId]);
  return { complete: true, pages: lastPage, sold };
};

/** MISSED_CRAWLS 回続けて巡回に出てこなかった販売中の物件を売却済みにする。件数を返す */
export const markSold = async (site: Site, listKey: string, now: string): Promise<number> => {
  const crawls = await query<CrawlRow>(
    `SELECT started_at FROM estate_crawl WHERE site = ? AND list_key = ? ORDER BY started_at DESC LIMIT ${MISSED_CRAWLS}`,
    [site, listKey],
  );
  if (crawls.length < MISSED_CRAWLS) return 0;
  const before = crawls[MISSED_CRAWLS - 1].started_at;
  const rows = await query<IdRow>(
    `SELECT id FROM estate_listing WHERE site = ? AND last_list_key = ? AND status = 'active' AND last_seen_at < ?`,
    [site, listKey, before],
  );
  if (rows.length === 0) return 0;
  return withTransaction(async (tx) => {
    let changed = 0;
    for (const { id } of rows) {
      const r = await tx.execute(
        "UPDATE estate_listing SET status = 'ended', ended_at = ?, updated_at = ? WHERE id = ? AND status = 'active'",
        [now, now, id],
      );
      if (r.affectedRows === 0) continue;
      await insertHistory(tx, id, 'sold', null, null, { status: 'active' }, { status: 'ended' }, null, now);
      changed += 1;
    }
    return changed;
  });
};

/** 最後に最後まで見てからこの時間がたった一覧は「古い」（画面で黄色）。毎日巡回する前提 */
export const STALE_HOURS = 36;
/** 巡回の状況に出す一覧（この日数のあいだに巡回または途中までの巡回があったもの） */
const STATUS_DAYS = 30;

interface LastCrawlRow extends RowDataPacket {
  site: Site;
  list_key: string;
  pref: string;
  pages: number;
  items: number;
  sold_count: number;
  started_at: string;
  finished_at: string;
}
interface ProgressRow extends RowDataPacket {
  site: Site;
  list_key: string;
  staff_id: number | null;
  staff_name: string | null;
  started_at: string;
}
interface ProgressPageRow extends RowDataPacket { pages: number; last_page: number | null; last_at: string }

/**
 * 巡回の状況（GET・ログインしていれば誰でも。土地情報の画面の「巡回の状況」）。
 * 一覧ごとに：最後に最後まで見た回（日時・ページ・売却済みの件数）と、いま途中の巡回（1ページ目から何ページまで）。
 */
export const runEstateCrawlStatus = async () => {
  const from = jst(-STATUS_DAYS * 24);
  const [crawls, starts] = await Promise.all([
    query<LastCrawlRow>(
      `SELECT c.site, c.list_key, c.pref, c.pages, c.items, c.sold_count, c.started_at, c.finished_at
         FROM estate_crawl c
         JOIN (SELECT site, list_key, MAX(started_at) AS s FROM estate_crawl WHERE finished_at >= ? GROUP BY site, list_key) m
           ON m.site = c.site AND m.list_key = c.list_key AND m.s = c.started_at`,
      [from],
    ),
    // 社員ごとの、いちばん新しい1ページ目（途中の巡回の始まり）
    query<ProgressRow>(
      `SELECT g.site, g.list_key, g.staff_id, MAX(s.name) AS staff_name, MAX(g.created_at) AS started_at
         FROM estate_import_log g LEFT JOIN staff s ON s.id = g.staff_id
        WHERE g.page_no = 1 AND g.error IS NULL AND g.list_key <> '' AND g.created_at >= ?
        GROUP BY g.site, g.list_key, g.staff_id`,
      [jst(-MAX_CRAWL_HOURS)],
    ),
  ]);
  const keyOf = (site: string, listKey: string) => `${site} ${listKey}`;
  const lists = new Map<string, {
    site: Site; listKey: string; pref: string;
    last: { startedAt: string; finishedAt: string; pages: number; items: number; sold: number } | null;
    progress: { startedAt: string; pages: number; lastPage: number | null; lastAt: string; staffName: string } | null;
  }>();
  for (const c of crawls) {
    lists.set(keyOf(c.site, c.list_key), {
      site: c.site, listKey: c.list_key, pref: c.pref || prefOfList(c.list_key),
      last: { startedAt: c.started_at, finishedAt: c.finished_at, pages: Number(c.pages), items: Number(c.items), sold: Number(c.sold_count) },
      progress: null,
    });
  }
  for (const s of starts) {
    const key = keyOf(s.site, s.list_key);
    const entry = lists.get(key) ?? { site: s.site, listKey: s.list_key, pref: prefOfList(s.list_key), last: null, progress: null };
    // 最後まで見た回より後に始めた巡回だけ（⚠️ 終わった回の1ページ目は除く）
    if (entry.last !== null && s.started_at <= entry.last.startedAt) { lists.set(key, entry); continue; }
    const [p] = await query<ProgressPageRow>(
      `SELECT COUNT(DISTINCT page_no) AS pages, MAX(last_page) AS last_page, MAX(created_at) AS last_at FROM estate_import_log
        WHERE site = ? AND list_key = ? AND error IS NULL AND created_at >= ? AND ${s.staff_id === null ? 'staff_id IS NULL' : 'staff_id = ?'}`,
      s.staff_id === null ? [s.site, s.list_key, s.started_at] : [s.site, s.list_key, s.started_at, s.staff_id],
    );
    const progress = {
      startedAt: s.started_at, pages: Number(p?.pages ?? 0), lastPage: p?.last_page === null || p?.last_page === undefined ? null : Number(p.last_page),
      lastAt: p?.last_at ?? s.started_at, staffName: s.staff_name ?? '（不明）',
    };
    // 同じ一覧を2人が途中まで見ているときは、新しく始めたほう
    if (entry.progress === null || entry.progress.startedAt < progress.startedAt) entry.progress = progress;
    lists.set(key, entry);
  }
  const staleBefore = jst(-STALE_HOURS);
  const rows = [...lists.values()]
    .map((l) => ({ ...l, stale: l.last === null || l.last.finishedAt < staleBefore }))
    .sort((a, b) => (a.site === b.site ? a.listKey.localeCompare(b.listKey) : a.site.localeCompare(b.site)));
  return { status: 'ok', staleHours: STALE_HOURS, missedCrawls: MISSED_CRAWLS, rows };
};
```

### frontend/src/components/estate/EstateCrawlStatus.tsx（新規）
```tsx
import React, { useState } from 'react';
import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
import { monthDayTime } from '../../shared/format/jstDate';
import PortalBadge from './PortalBadge';
import { siteLabel, type EstateCrawlStatus as CrawlStatusData } from './estateTypes';

/**
 * 巡回の状況（v2.2.376 新規）。土地情報の画面の上に、一覧（ポータル×エリア）ごとに「最後に1ページ目から最後まで見た日時」を出す。
 *
 * ─────────────────────────────────────────────
 *   ② estate_crawl_status（GET。backend-express/src/features/estateDb/crawl.ts）で読む。
 *   売却済みの判定は「一覧を最後まで見たのに続けて出てこなかった」なので、巡回が古い一覧の物件は販売中のまま残る。それが分かるように出す。
 * ⚠️ 最後まで見てから staleHours（36時間）を過ぎた一覧は黄色（毎日巡回する前提）。途中の巡回は「n／最後 ページ」。
 * ⚠️ はじめは畳んでおき、見出しに一覧の数と古い一覧の数だけ出す。
 * ⚠️ ② だけの表なので予備（POST）は無い。読めなければ何も出さない（物件の一覧は見られるように）。
 * ─────────────────────────────────────────────
 */

const CSS = `
.ecs_box { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; font-size: 12px; }
.ecs_head { width: 100%; display: flex; align-items: center; gap: 8px; padding: 7px 12px; background: none; border: none; text-align: left; color: #374151; cursor: pointer; }
.ecs_head b { font-weight: 600; }
.ecs_warn { color: #92400e; background: #fef3c7; border-radius: 999px; padding: 0 8px; }
.ecs_table { width: 100%; border-collapse: collapse; }
.ecs_table th { font-weight: 500; color: #6b7280; background: #f9fafb; padding: 4px 10px; border-top: 1px solid #e5e7eb; white-space: nowrap; }
.ecs_table td { padding: 4px 10px; border-top: 1px solid #f3f4f6; vertical-align: middle; }
.ecs_table tr.is_stale td { background: #fffbeb; }
.ecs_num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ecs_sub { color: #6b7280; }
.ecs_key { color: #9ca3af; font-size: 11px; word-break: break-all; }
.ecs_foot { padding: 6px 12px; color: #6b7280; border-top: 1px solid #f3f4f6; }
`;

const NO_PARAMS = {};

const EstateCrawlStatus = () => {
    const { data } = useGatewayGet<CrawlStatusData>('estate_crawl_status', NO_PARAMS);
    const [open, setOpen] = useState(false);
    if (!data) return null;
    const stale = data.rows.filter((r) => r.stale).length;

    return (
        <div className="ecs_box">
            <style>{CSS}</style>
            <button type="button" className="ecs_head" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
                <i className={`fa-solid ${open ? 'fa-chevron-down' : 'fa-chevron-right'}`} aria-hidden="true" />
                <b>巡回の状況</b>
                <span className="ecs_sub">{data.rows.length > 0 ? `${data.rows.length} 件の一覧` : 'まだ巡回がありません'}</span>
                {stale > 0 && <span className="ecs_warn">{`${data.staleHours}時間以上 最後まで見ていない一覧 ${stale} 件`}</span>}
            </button>
            {open && (
                <>
                    {data.rows.length > 0 && (
                        <table className="ecs_table">
                            <thead>
                                <tr>
                                    <th>ポータル</th><th>エリア</th><th>最後まで見た日時</th>
                                    <th className="ecs_num">ページ</th><th className="ecs_num">物件</th><th className="ecs_num">売却済みにした</th><th>途中の巡回</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.rows.map((r) => (
                                    <tr key={`${r.site} ${r.listKey}`} className={r.stale ? 'is_stale' : ''}>
                                        <td><PortalBadge site={r.site} size={14} /> {siteLabel(r.site)}</td>
                                        <td>{r.pref || '-'}<div className="ecs_key">{r.listKey}</div></td>
                                        <td>{r.last ? monthDayTime(r.last.finishedAt) : <span className="ecs_sub">まだ最後まで見ていません</span>}</td>
                                        <td className="ecs_num">{r.last ? r.last.pages.toLocaleString() : '-'}</td>
                                        <td className="ecs_num">{r.last ? r.last.items.toLocaleString() : '-'}</td>
                                        <td className="ecs_num">{r.last ? r.last.sold.toLocaleString() : '-'}</td>
                                        <td className="ecs_sub">
                                            {r.progress
                                                ? `${r.progress.pages}／${r.progress.lastPage ?? '?'} ページ（${monthDayTime(r.progress.lastAt)}・${r.progress.staffName}）`
                                                : '-'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                    <div className="ecs_foot">
                        一覧を1ページ目から最後のページまで続けて見ると「最後まで見た」になります。
                        {`最後まで見た巡回で ${data.missedCrawls} 回続けて出てこなかった物件を「売却済み」にします。`}
                        巡回していない一覧の物件は販売中のままです（黄色の一覧は、売れていても販売中と出ていることがあります）。
                    </div>
                </>
            )}
        </div>
    );
};

export default EstateCrawlStatus;
```

### frontend/src/shared/format/jstDate.ts（新規）
```ts
/**
 * 日本時間の日時の文字列（② が返す 'YYYY-MM-DD HH:MM:SS'。'YYYY/MM/DD' も可）の表示と経過時間（v2.2.376〜）。
 * ⚠️ ブラウザの時計の時刻帯に関係なく、日本時間として読む。
 */

/** 日本時間の文字列 → 時刻（ミリ秒）。読めなければ null */
export const parseJst = (s: string | null | undefined): number | null => {
    if (!s) return null;
    const m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (!m) return null;
    const t = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0) - 9, +(m[5] ?? 0), +(m[6] ?? 0));
    return Number.isFinite(t) ? t : null;
};

/** いまからさかのぼって何時間前か（読めなければ null） */
export const hoursSince = (s: string | null | undefined): number | null => {
    const t = parseJst(s);
    return t === null ? null : (Date.now() - t) / 3600e3;
};

/** '12/10'（月/日）。読めなければ '-' */
export const monthDay = (s: string | null | undefined): string => {
    const m = s?.match(/^\d{4}[-/](\d{1,2})[-/](\d{1,2})/);
    return m ? `${Number(m[1])}/${Number(m[2])}` : '-';
};

/** '12/10 08:05'（月/日 時:分）。読めなければ '-' */
export const monthDayTime = (s: string | null | undefined): string => {
    const m = s?.match(/^\d{4}[-/](\d{1,2})[-/](\d{1,2})[ T](\d{1,2}):(\d{2})/);
    return m ? `${Number(m[1])}/${Number(m[2])} ${m[3].padStart(2, '0')}:${m[4]}` : monthDay(s);
};
```

### estate-collector/src/shared/paging.ts（新規）
```ts
/**
 * 一覧のページ番号と最後のページ（v2.2.376）。② が「一覧を1ページ目から最後まで見たか」を確かめるのに使う。
 * ⚠️ 読むのは表示中のページのページ送り（リンクと番号の文字）だけ。ページを動かしたり、ほかのページを読みに行ったりはしない。
 * ⚠️ ページ番号の読み方は ② の features/estateDb/crawl.ts の listPageOf と同じ（アットホーム /pageN/、SUUMO・HOME'S ?page=N）。
 */

/** URL のページ番号（無ければ 1） */
export const pageFromUrl = (href: string): number => {
  try {
    const url = new URL(href);
    const q = url.searchParams.get('page');
    if (q !== null && /^\d+$/.test(q)) return Number(q);
    const p = url.pathname.match(/\/page(\d+)\/?$/);
    return p ? Number(p[1]) : 1;
  } catch {
    return 1;
  }
};

/** ページ送りの中の、リンクの URL と番号の文字からいちばん大きいページ番号（無ければ 0） */
export const maxPageIn = (root: ParentNode | null, hrefPattern: RegExp): number => {
  if (!root) return 0;
  let max = 0;
  for (const a of root.querySelectorAll('a[href]')) {
    const m = (a.getAttribute('href') ?? '').match(hrefPattern);
    if (m) max = Math.max(max, Number(m[1]));
  }
  for (const el of root.querySelectorAll('a, li, span')) {
    const t = (el.textContent ?? '').trim();
    if (/^\d{1,4}$/.test(t)) max = Math.max(max, Number(t));
  }
  return max;
};

/**
 * 最後のページ番号。ページ送りから読めなければ、1ページに収まっている（総件数 ≦ そのページの件数）ときだけ 1、それ以外は null。
 * ⚠️ 今のページの番号より小さくはしない（最後のページにはその先のリンクが無い）。
 */
export const lastPageOf = (current: number, maxInPaging: number, totalHits: number | null | undefined, cardCount: number): number | null => {
  if (maxInPaging > 0) return Math.max(current, maxInPaging);
  if (current === 1 && cardCount > 0 && totalHits !== null && totalHits !== undefined && totalHits <= cardCount) return 1;
  return null;
};
```

### 差分（そのほかのファイル）
```diff
diff --git a/backend-express/src/features/analytics/maskRules.ts b/backend-express/src/features/analytics/maskRules.ts
index 015ce13ff..121440f70 100644
--- a/backend-express/src/features/analytics/maskRules.ts
+++ b/backend-express/src/features/analytics/maskRules.ts
@@ -74,7 +74,7 @@ export const EXCLUDED_TABLES: Readonly<Record<string, string>> = {
 export const BUSINESS_TABLES: ReadonlySet<string> = new Set([
   'achievement', 'athome_summary_db', 'budget', 'building', 'building_yearly', 'call_achievement', 'call_status',
   'column_definition', 'company_achievement', 'competitor_pdf', 'contract_expected', 'contract_goal',
-  'estate_athome', 'estate_geocode', 'estate_homes', 'estate_info', 'estate_listing', 'estate_listing_history', 'estate_patrol', 'estate_suumo',
+  'estate_athome', 'estate_crawl', 'estate_geocode', 'estate_homes', 'estate_info', 'estate_listing', 'estate_listing_history', 'estate_patrol', 'estate_suumo',
   'event_calendar', 'event_form', 'form_list', 'form_table', 'google_ad_clicks', 'google_review', 'guide_article',
   'homes_summary_db', 'house_maker', 'households', 'households_c', 'information', 'internal_campaign', 'introductory',
   'kaeru_building', 'kaeru_estate_property',
diff --git a/backend-express/src/features/estateDb/import.ts b/backend-express/src/features/estateDb/import.ts
index a5093aaa1..02a4c7b6e 100644
--- a/backend-express/src/features/estateDb/import.ts
+++ b/backend-express/src/features/estateDb/import.ts
@@ -14,6 +14,7 @@ import { importSchema, itemSchema, MAX_ITEMS, type EstateItem } from './schema';
 import { regroupTowns, type TownKey } from './group';
 import { SITE_ADAPTERS, type Site } from './sites';
 import { logger } from '../../utils/logger';
+import { finishCrawlIfComplete, listPageOf, type CrawlOutcome } from './crawl';
 
 export interface EstateResult {
   httpStatus: number;
@@ -121,7 +122,7 @@ export interface ItemResult {
 
 const countOf = (results: ItemResult[], outcome: ItemOutcome): number => results.filter((r) => r.result === outcome).length;
 
-/** 履歴に1行。⚠️ staffId が null は ② の定時の処理（v2.2.366 要確認への切り替え。maintenance.ts） */
+/** 履歴に1行。⚠️ staffId が null は ② の処理（v2.2.376〜 巡回で売却済みにしたとき。crawl.ts） */
 export const insertHistory = async (
   tx: Tx, listingId: number, changeType: string, priceBefore: number | null, priceAfter: number | null,
   before: Record<string, unknown> | null, after: Record<string, unknown> | null, staffId: number | null, now: string,
@@ -139,7 +140,7 @@ export const insertHistory = async (
  * ⚠️ partial（HOME'S の PR 枠など項目の少ない表示）で既にある物件は、見た日時だけを更新する（項目の比べ・履歴はしない）。
  */
 const upsertListing = async (
-  tx: Tx, site: Site, siteListingId: string, row: CommonRow, staffId: number, now: string, partial: boolean,
+  tx: Tx, site: Site, siteListingId: string, row: CommonRow, staffId: number, now: string, partial: boolean, listKey: string,
 ): Promise<ItemResult> => {
   const [existing] = await tx.query<ExistingRow>(
     `SELECT id, status, ${TRACKED.join(', ')}, price_min, pref, city, town, geo_source FROM estate_listing WHERE site = ? AND site_listing_id = ? FOR UPDATE`,
@@ -149,17 +150,26 @@ const upsertListing = async (
 
   if (existing === undefined) {
     const result = await tx.execute(
-      `INSERT INTO estate_listing (site, site_listing_id, ${COMMON_COLUMNS.join(', ')}, status, first_seen_at, last_seen_at, last_seen_staff_id, updated_at)
-       VALUES (?, ?, ${COMMON_COLUMNS.map(() => '?').join(', ')}, 'active', ?, ?, ?, ?)`,
-      [site, siteListingId, ...values, now, now, staffId, now],
+      `INSERT INTO estate_listing (site, site_listing_id, ${COMMON_COLUMNS.join(', ')}, status, first_seen_at, last_seen_at, last_seen_staff_id, last_list_key, updated_at)
+       VALUES (?, ?, ${COMMON_COLUMNS.map(() => '?').join(', ')}, 'active', ?, ?, ?, ?, ?)`,
+      [site, siteListingId, ...values, now, now, staffId, listKey, now],
     );
     await insertHistory(tx, result.insertId, 'new', null, row.price_min, null, null, staffId, now);
     return { id: siteListingId, result: 'new', priceDown: false };
   }
-  if (partial) {
-    await tx.execute('UPDATE estate_listing SET last_seen_at = ?, last_seen_staff_id = ? WHERE id = ?', [now, staffId, existing.id]);
+  // ⚠️ v2.2.376 売却済みの物件は partial でも販売中に戻す（一覧に出てきたので）。項目の比べはしない
+  if (partial && existing.status === 'active') {
+    await tx.execute('UPDATE estate_listing SET last_seen_at = ?, last_seen_staff_id = ?, last_list_key = ? WHERE id = ?', [now, staffId, listKey, existing.id]);
     return { id: siteListingId, result: 'same', priceDown: false };
   }
+  if (partial) {
+    await insertHistory(tx, existing.id, 'relisted', null, null, { status: existing.status }, { status: 'active' }, staffId, now);
+    await tx.execute(
+      "UPDATE estate_listing SET status = 'active', ended_at = NULL, last_seen_at = ?, last_seen_staff_id = ?, last_list_key = ?, updated_at = ? WHERE id = ?",
+      [now, staffId, listKey, now, existing.id],
+    );
+    return { id: siteListingId, result: 'updated', priceDown: false };
+  }
 
   const beforePrice = numOrNull(existing.price_min);
   const priceMoved = beforePrice !== null && row.price_min !== null && beforePrice !== row.price_min;
@@ -188,10 +198,10 @@ const upsertListing = async (
     (existing.geo_source === 'detail' && existing.address_raw !== row.address_raw);
   await tx.execute(
     `UPDATE estate_listing SET ${COMMON_COLUMNS.map((c) => `${c} = ?`).join(', ')},
-       status = 'active', last_seen_at = ?, last_seen_staff_id = ?${isUpdated ? ', updated_at = ?' : ''}
+       status = 'active', ended_at = NULL, last_seen_at = ?, last_seen_staff_id = ?, last_list_key = ?${isUpdated ? ', updated_at = ?' : ''}
        ${moved ? ", lat = NULL, lng = NULL, geo_source = 'none', elementary_school = '', elementary_school_key = '', junior_high_school = '', junior_high_school_key = '', school_near_boundary = 0, school_checked_at = NULL" : ''}
      WHERE id = ?`,
-    [...values, now, staffId, ...(isUpdated ? [now] : []), existing.id],
+    [...values, now, staffId, listKey, ...(isUpdated ? [now] : []), existing.id],
   );
   return {
     id: siteListingId,
@@ -204,6 +214,9 @@ export const runEstateImport = async (staff: AuthenticatedStaff, body: unknown):
   const parsed = importSchema.safeParse(body);
   if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? '入力が正しくありません。');
   const { site, pageUrl, extVersion, parserVersion } = parsed.data;
+  const lastPage = parsed.data.lastPage ?? null;
+  // v2.2.376 一覧（ページ番号を除いた URL）とページ番号。⚠️ ページ番号は拡張機能に頼らず URL から
+  const { listKey, page } = listPageOf(pageUrl);
 
   let rawItems: unknown;
   try {
@@ -235,13 +248,13 @@ export const runEstateImport = async (staff: AuthenticatedStaff, body: unknown):
       const partial = adapter.isPartial?.(item) ?? false;
       const row = toCommon(site, item, prefHint);
       towns.push({ pref: row.pref, city: row.city, town: row.town });
-      out.push(await upsertListing(tx, site, item.siteListingId, row, staff.id, now, partial));
+      out.push(await upsertListing(tx, site, item.siteListingId, row, staff.id, now, partial, listKey));
     }
     await tx.execute(
       `INSERT INTO estate_import_log
-         (staff_id, site, page_url, item_count, new_count, updated_count, ext_version, parser_version, created_at)
-       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
-      [staff.id, site, pageUrl, out.length, countOf(out, 'new'), countOf(out, 'updated'), extVersion, parserVersion, now],
+         (staff_id, site, page_url, list_key, page_no, last_page, item_count, new_count, updated_count, ext_version, parser_version, created_at)
+       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
+      [staff.id, site, pageUrl, listKey, page, lastPage, out.length, countOf(out, 'new'), countOf(out, 'updated'), extVersion, parserVersion, now],
     );
     return out;
   });
@@ -253,11 +266,24 @@ export const runEstateImport = async (staff: AuthenticatedStaff, body: unknown):
     logger.error('estate_import: 名寄せの付け直しに失敗しました', error);
   }
 
+  // v2.2.376 最後のページなら、一覧を最後まで見たかを確かめて売却済みを付ける（⚠️ 失敗しても取り込みは成功のまま）
+  let crawl: CrawlOutcome | null = null;
+  if (lastPage !== null && page === lastPage) {
+    try {
+      crawl = await finishCrawlIfComplete(site, listKey, lastPage, staff.id, now);
+      if (crawl.complete) logger.info(`estate_import: 巡回が終わりました ${site} ${listKey}（${crawl.pages} ページ・売却済み ${crawl.sold} 件）`);
+    } catch (error) {
+      logger.error('estate_import: 巡回の終わりの処理に失敗しました', error);
+    }
+  }
+
   return {
     httpStatus: 200,
     body: {
       status: 'success',
       site,
+      page,
+      crawl,
       counts: { received: rawItems.length, skipped, new: countOf(results, 'new'), updated: countOf(results, 'updated'), same: countOf(results, 'same') },
       items: results,
     },
diff --git a/backend-express/src/features/estateDb/list.ts b/backend-express/src/features/estateDb/list.ts
index a5df39fad..f4149ad40 100644
--- a/backend-express/src/features/estateDb/list.ts
+++ b/backend-express/src/features/estateDb/list.ts
@@ -6,7 +6,7 @@
  *   estate_map_points     地図の点（絞り込みは一覧と同じ。経緯度のある物件だけ・軽い形）。v2.2.367〜 地図の中心（lat・lng）と zoom を渡すと、その周りだけ
  *   estate_price_history  1物件の履歴（新着・値下げ・値上げ・再掲載・項目の変化）
  *
- * ⚠️ 絞り込みのキーは画面の URL にも出る（GET 化の決まり）。site・city・type・status・priceMin・priceMax・tsuboMin・tsuboMax・recent・q・group・elementary・junior・sort・dir。
+ * ⚠️ 絞り込みのキーは画面の URL にも出る（GET 化の決まり）。site・city・type・priceMin・priceMax・tsuboMin・tsuboMax・recent・q・group・elementary・junior・sort・dir。
  * ⚠️ v2.2.374 学校区：elementary・junior は学校区の鍵（school_district.district_key。学校コード）。物件の学校区は schoolDistrict/assign.ts が付ける。
  *   学校区の選択肢（schools）は市区町村を選んだときだけ返す（九州全体だと数千校になるため）。言葉（q）は学校名にも当てる。
  * ⚠️ v2.2.366 既定で同じ土地（名寄せ。group.ts）を1行にまとめる（group=off で掲載ごと）。行には同じ土地のほかの掲載（others）を付ける。
@@ -21,7 +21,6 @@ import { SITES } from './sites';
 
 const TSUBO_PER_M2 = 0.3025;
 const TYPES = ['land', 'conditional', 'subdivision', 'other'] as const;
-const STATUSES = ['active', 'check', 'ended'] as const;
 /** 期間の絞り込み：新着（初めて見た日）・値下げ（値下げの履歴の日）。⚠️ days 0 は今日（日本時間の0時から。KPI の「今日の新着」と同じ） */
 const RECENT: Record<string, { kind: 'new' | 'down'; days: number }> = {
   new1: { kind: 'new', days: 0 }, new7: { kind: 'new', days: 7 }, new30: { kind: 'new', days: 30 },
@@ -74,8 +73,8 @@ const buildConds = (p: Record<string, unknown>, a: string): { conds: string[]; p
   if (city) { conds.push(`${a}.city = ?`); params.push(city); }
   const type = oneOf(p.type, TYPES);
   if (type) { conds.push(`${a}.property_type = ?`); params.push(type); }
-  const status = str(p.status) === 'all' ? 'all' : oneOf(p.status, STATUSES) || 'active';
-  if (status !== 'all') { conds.push(`${a}.status = ?`); params.push(status); }
+  // v2.2.376 販売中（active）だけ。⚠️ 売却済み（ended）は表にも地図にも出さない（2026-12-10 の指示）。status は受けても使わない
+  conds.push(`${a}.status = 'active'`);
   const priceMin = num(p.priceMin);
   if (priceMin !== null) { conds.push(`${a}.price_min >= ?`); params.push(priceMin); }
   const priceMax = num(p.priceMax);
@@ -249,17 +248,16 @@ const countWhere = async (p: Record<string, unknown>): Promise<number> => {
 
 /**
  * KPI（ほかの絞り込みに関係なく全体）と市区町村の選択肢（掲載中の件数つき）。offset 0 のときだけ。
- * ⚠️ カードを押したときの絞り込み（recent=new1・down7・status=check）と同じ条件で数える（同じ件数になるように）。
+ * ⚠️ カードを押したときの絞り込み（recent=new1・down7）と同じ条件で数える（同じ件数になるように）。
  * ⚠️ v2.2.366 同じ土地をまとめているときは、KPI・市区町村の件数も土地の数。
  */
 const listMeta = async (p: Record<string, unknown>) => {
   const base = isGrouped(p) ? {} : { group: 'off' };
   const cityWhere = buildWhere(base);
-  const [active, newToday, priceDownWeek, check, cities, schools] = await Promise.all([
+  const [active, newToday, priceDownWeek, cities, schools] = await Promise.all([
     countWhere(base),
     countWhere({ ...base, recent: 'new1' }),
     countWhere({ ...base, recent: 'down7' }),
-    countWhere({ ...base, status: 'check' }),
     query<CityRow>(
       `SELECT l.city, COUNT(*) AS n FROM estate_listing l ${andWhere(cityWhere.where, "l.city <> ''")} GROUP BY l.city ORDER BY n DESC, l.city`,
       cityWhere.params,
@@ -267,7 +265,7 @@ const listMeta = async (p: Record<string, unknown>) => {
     schoolOptions(p, base),
   ]);
   return {
-    kpi: { active, newToday, priceDownWeek, check },
+    kpi: { active, newToday, priceDownWeek },
     cities: cities.map((c) => ({ city: c.city, count: Number(c.n) })),
     schools,
   };
@@ -298,7 +296,7 @@ const groupSiblings = async (groupIds: Array<number | null>): Promise<Map<number
   if (ids.length === 0) return map;
   const rows = await query<SiblingRow>(
     `SELECT id, site, url, price_text, price_min, status, property_group_id FROM estate_listing
-      WHERE property_group_id IN (${ids.map(() => '?').join(', ')}) AND status <> 'ended'
+      WHERE property_group_id IN (${ids.map(() => '?').join(', ')}) AND status = 'active'
       ORDER BY price_min IS NULL, price_min, id`,
     ids,
   );
@@ -363,6 +361,7 @@ interface PointRow extends RowDataPacket {
   elementary_school: string;
   junior_high_school: string;
   school_near_boundary: number;
+  last_seen_at: string;
 }
 interface BoundsRow extends RowDataPacket { n: number; lat_min: string | null; lat_max: string | null; lng_min: string | null; lng_max: string | null }
 
@@ -394,7 +393,7 @@ export const runEstateMapPoints = async (body: unknown) => {
   const [points, [count], [bounds]] = await Promise.all([
     query<PointRow>(
       `SELECT l.id, l.site, l.url, l.title, l.price_text, l.price_min, l.land_m2_min, l.address_raw, l.lat, l.lng, l.geo_source,
-              l.elementary_school, l.junior_high_school, l.school_near_boundary
+              l.elementary_school, l.junior_high_school, l.school_near_boundary, l.last_seen_at
          FROM estate_listing l ${pointWhere} ORDER BY l.last_seen_at DESC LIMIT ${max + 1}`,
       pointParams,
     ),
@@ -431,6 +430,8 @@ export const runEstateMapPoints = async (body: unknown) => {
       elementarySchool: r.elementary_school,
       juniorHighSchool: r.junior_high_school,
       schoolNearBoundary: Number(r.school_near_boundary) === 1,
+      /** v2.2.376 最後に一覧で確かめた日時 */
+      lastSeenAt: r.last_seen_at,
     })),
   };
 };
diff --git a/backend-express/src/features/estateDb/maintenance.ts b/backend-express/src/features/estateDb/maintenance.ts
index 5510b6953..59e0dabd7 100644
--- a/backend-express/src/features/estateDb/maintenance.ts
+++ b/backend-express/src/features/estateDb/maintenance.ts
@@ -1,61 +1,19 @@
 /**
- * v2.2.366 土地情報DB 段階4：1時間ごとの手入れ（要確認への切り替え・名寄せの全体の付け直し）。
+ * v2.2.366 土地情報DB 段階4：1時間ごとの手入れ（名寄せの全体の付け直し）。
  *
  * ─────────────────────────────────────────────
- * 要確認：掲載中の物件のうち、最後に見た日から STALE_DAYS 日たち、しかもその後 STALE_DAYS 日以上たってから
- *   同じサイト・同じ市区町村のほかの物件が取り込まれているもの（＝その一覧は見られているのに出てこない）。
- *   ⚠️ 人が見た範囲しか集まらないので「終了」にはしない。次に取り込まれたら import.ts が掲載中に戻す（履歴は「再掲載」）。
- *   切り替えたら履歴に「項目の変化（状態：掲載中→要確認）」を1行（staff_id は NULL）。
+ * ⚠️ v2.2.376 「最後に見てから14日で要確認（check）にする」処理はやめた。状態は販売中（active）／売却済み（ended）の2つで、
+ *   売却済みは巡回（一覧を最後のページまで見た回）で決める（crawl.ts）。
  * ⚠️ 例外を外に出さない作り（ログに書いて次の回へ）。
  * ─────────────────────────────────────────────
  */
-import type { RowDataPacket } from 'mysql2/promise';
-import { query, withTransaction } from '../../db/pool';
 import { logger } from '../../utils/logger';
 import { regroupAll } from './group';
-import { insertHistory } from './import';
 
-/** 見えなくなってから要確認にするまでの日数 */
-export const STALE_DAYS = 14;
-/** 1回に切り替える上限 */
-const STALE_BATCH = 1000;
 const INTERVAL_MS = 60 * 60_000;
 
-const jst = (offsetDays = 0): string =>
-  new Date(Date.now() + 9 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 19).replace('T', ' ');
-
-interface IdRow extends RowDataPacket { id: number }
-
-/** 要確認に切り替える。切り替えた件数を返す */
-export const markStaleListings = async (): Promise<number> => {
-  const rows = await query<IdRow>(
-    `SELECT l.id FROM estate_listing l
-      WHERE l.status = 'active' AND l.city <> '' AND l.last_seen_at < ?
-        AND EXISTS (SELECT 1 FROM estate_listing m
-                     WHERE m.site = l.site AND m.city = l.city AND m.last_seen_at >= DATE_ADD(l.last_seen_at, INTERVAL ${STALE_DAYS} DAY))
-      ORDER BY l.id LIMIT ${STALE_BATCH}`,
-    [jst(-STALE_DAYS)],
-  );
-  if (rows.length === 0) return 0;
-  const now = jst();
-  return withTransaction(async (tx) => {
-    let changed = 0;
-    for (const { id } of rows) {
-      const result = await tx.execute("UPDATE estate_listing SET status = 'check', updated_at = ? WHERE id = ? AND status = 'active'", [now, id]);
-      if (result.affectedRows === 0) continue;
-      await insertHistory(tx, id, 'changed', null, null, { status: 'active' }, { status: 'check' }, null, now);
-      changed += 1;
-    }
-    return changed;
-  });
-};
-
-/** 1回分（要確認 → 名寄せ） */
-export const runEstateMaintenance = async (): Promise<{ stale: number; regrouped: number }> => {
-  const stale = await markStaleListings();
-  const regrouped = await regroupAll();
-  return { stale, regrouped };
-};
+/** 1回分（名寄せ） */
+export const runEstateMaintenance = async (): Promise<{ regrouped: number }> => ({ regrouped: await regroupAll() });
 
 let running = false;
 
@@ -64,11 +22,11 @@ export const startEstateMaintenanceScheduler = (): void => {
     if (running) return;
     running = true;
     runEstateMaintenance()
-      .then((r) => { if (r.stale > 0 || r.regrouped > 0) logger.info(`estateMaintenance: 要確認 ${r.stale} 件・名寄せの付け直し ${r.regrouped} 件`); })
+      .then((r) => { if (r.regrouped > 0) logger.info(`estateMaintenance: 名寄せの付け直し ${r.regrouped} 件`); })
       .catch((error: unknown) => logger.error('estateMaintenance: 土地情報DB の手入れに失敗しました', error))
       .finally(() => { running = false; });
   };
   setTimeout(tick, 60_000).unref();
   setInterval(tick, INTERVAL_MS).unref();
-  logger.info('estateMaintenance: 土地情報DB の手入れ（要確認・名寄せ）を始めます（1時間ごと）');
+  logger.info('estateMaintenance: 土地情報DB の手入れ（名寄せ）を始めます（1時間ごと）');
 };
diff --git a/backend-express/src/features/estateDb/schema.ts b/backend-express/src/features/estateDb/schema.ts
index bb2cd3609..1626ed83e 100644
--- a/backend-express/src/features/estateDb/schema.ts
+++ b/backend-express/src/features/estateDb/schema.ts
@@ -42,4 +42,6 @@ export const importSchema = z.object({
   extVersion: text(20),
   parserVersion: text(20),
   items: z.string({ message: 'items（JSON の文字列）がありません' }),
+  /** v2.2.376 拡張機能が一覧のページ送りから読んだ最後のページ番号（読めなければ無し。古い拡張機能も無し） */
+  lastPage: z.coerce.number().int().min(1).max(5000).nullable().optional().catch(null),
 });
diff --git a/backend-express/src/features/estateDb/status.ts b/backend-express/src/features/estateDb/status.ts
index 1f2315931..7fd44ec06 100644
--- a/backend-express/src/features/estateDb/status.ts
+++ b/backend-express/src/features/estateDb/status.ts
@@ -47,7 +47,7 @@ interface SiteRow extends RowDataPacket {
   site: Site;
   total: number;
   active: number;
-  check_count: number;
+  ended_count: number;
   new_today: number;
   last_seen: string | null;
 }
@@ -84,7 +84,7 @@ export const runEstateImportStatus = async () => {
 
   const [siteRows, downRows, todayPages, staffRows, errorRows, errorWeek] = await Promise.all([
     query<SiteRow>(
-      `SELECT site, COUNT(*) AS total, SUM(status = 'active') AS active, SUM(status = 'check') AS check_count,
+      `SELECT site, COUNT(*) AS total, SUM(status = 'active') AS active, SUM(status = 'ended') AS ended_count,
               SUM(first_seen_at >= ?) AS new_today, MAX(last_seen_at) AS last_seen
          FROM estate_listing GROUP BY site`,
       [today],
@@ -118,19 +118,20 @@ export const runEstateImportStatus = async () => {
       site,
       total: Number(r?.total ?? 0),
       active: Number(r?.active ?? 0),
-      check: Number(r?.check_count ?? 0),
+      /** v2.2.376 売却済み（以前は要確認） */
+      ended: Number(r?.ended_count ?? 0),
       newToday: Number(r?.new_today ?? 0),
       priceDownWeek: countOf(downRows, site),
       pagesToday: countOf(todayPages, site),
       lastSeen: r?.last_seen ?? null,
     };
   });
-  const sum = (key: 'active' | 'newToday' | 'priceDownWeek' | 'check') => sites.reduce((n, s) => n + s[key], 0);
+  const sum = (key: 'active' | 'newToday' | 'priceDownWeek' | 'ended') => sites.reduce((n, s) => n + s[key], 0);
 
   return {
     status: 'ok',
     staffDays: STAFF_DAYS,
-    kpi: { active: sum('active'), newToday: sum('newToday'), priceDownWeek: sum('priceDownWeek'), check: sum('check'), errorsWeek: Number(errorWeek[0]?.n ?? 0) },
+    kpi: { active: sum('active'), newToday: sum('newToday'), priceDownWeek: sum('priceDownWeek'), ended: sum('ended'), errorsWeek: Number(errorWeek[0]?.n ?? 0) },
     sites,
     staff: staffRows.map((r) => ({
       staffId: r.staff_id,
diff --git a/backend-express/src/gateway/registry.ts b/backend-express/src/gateway/registry.ts
index f156ead75..f0aa25bde 100644
--- a/backend-express/src/gateway/registry.ts
+++ b/backend-express/src/gateway/registry.ts
@@ -79,6 +79,7 @@ import {
 import { runLandSummary } from '../features/landAcquisition/analysis';
 import { runEstateImport } from '../features/estateDb/import';
 import { runEstateImportStatus, runEstateReportError } from '../features/estateDb/status';
+import { runEstateCrawlStatus } from '../features/estateDb/crawl';
 import { runEstateList, runEstateMapPoints, runEstatePriceHistory } from '../features/estateDb/list';
 import { runSchoolDistrictLookup, runSchoolDistrictShape } from '../features/schoolDistrict/api';
 import { runEstatePatrolList, runEstatePatrolSave } from '../features/estateDb/patrol';
@@ -4622,6 +4623,18 @@ register({
   },
 });
 
+/**
+ * v2.2.376 土地情報DB の巡回の状況（features/estateDb/crawl.ts）。一覧ごとに最後まで見た日時・途中の巡回。土地情報の画面で読む（ログインしていれば誰でも）。
+ * ⚠️ ① に PHP ハンドラは無い（express_proxy.php の2つのリストと db.php の GET_ALLOWED_REQUESTS に入れてある）。
+ */
+register({
+  request: 'estate_crawl_status',
+  summary: '土地情報DB: 巡回の状況（一覧ごとに最後まで見た日時・ページ・売却済みの件数と、途中の巡回）',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'staff',
+  handler: async () => runEstateCrawlStatus(),
+});
+
 /**
  * v2.2.374 学校区（features/schoolDistrict/api.ts）。所在地・経緯度から小学校区・中学校区を引く／1つの学校区の範囲（土地情報の地図に描く）。
  * ⚠️ ログインしていれば誰でも（全事業）。⚠️ ① に PHP ハンドラは無い（express_proxy.php の2つのリストと db.php の GET_ALLOWED_REQUESTS に入れてある）。
diff --git a/backend/src/core/db.php b/backend/src/core/db.php
index a78a85f53..f9f360d4f 100644
--- a/backend/src/core/db.php
+++ b/backend/src/core/db.php
@@ -87,6 +87,8 @@ const GET_ALLOWED_REQUESTS = [
     'estate_patrol_list',
     // ⚠️ v2.2.374 学校区（② 専用・ログインしていれば誰でも。所在地・経緯度から学校区／1つの学校区の範囲）
     'school_district_lookup', 'school_district_shape',
+    // ⚠️ v2.2.376 土地情報DB の巡回の状況（② 専用・ログインしていれば誰でも）
+    'estate_crawl_status',
 ];
 
 if ($_SERVER['REQUEST_METHOD'] === 'GET') {
diff --git a/backend/src/core/express_proxy.php b/backend/src/core/express_proxy.php
index 0d5c8d73b..5642767a0 100644
--- a/backend/src/core/express_proxy.php
+++ b/backend/src/core/express_proxy.php
@@ -932,6 +932,8 @@ function expressProxyRequests(): array
         'estate_patrol_list', 'estate_patrol_save',
         // ⚠️ 2026-12-10（v2.2.374）。学校区（GET・ログインした人。所在地・経緯度から学校区／1つの学校区の範囲）。⚠️ ② だけ
         'school_district_lookup', 'school_district_shape',
+        // ⚠️ 2026-12-10（v2.2.376）。土地情報DB の巡回の状況（GET・ログインした人）。⚠️ ② だけ
+        'estate_crawl_status',
     ];
 }
 
@@ -1394,6 +1396,8 @@ function expressProxyExclusive(): array
         'estate_patrol_list', 'estate_patrol_save',
         // ⚠️ 2026-12-10（v2.2.374）。学校区（GET・ログインした人。所在地・経緯度から学校区／1つの学校区の範囲）。⚠️ ② だけ
         'school_district_lookup', 'school_district_shape',
+        // ⚠️ 2026-12-10（v2.2.376）。土地情報DB の巡回の状況（GET・ログインした人）。⚠️ ② だけ
+        'estate_crawl_status',
     ];
 }
 
diff --git a/estate-collector/src/background.ts b/estate-collector/src/background.ts
index 870176e5e..7006e0f86 100644
--- a/estate-collector/src/background.ts
+++ b/estate-collector/src/background.ts
@@ -7,15 +7,16 @@
  * ⚠️ ① を通ると本文の {} が [] になるため、物件の配列は JSON の文字列で送る（② で parse）。
  * v2.2.364 読み取りエラー（0件・必須の項目が取れない）を ② へ報告する（同じページは1日1回。認証の画面は送らない）。
  * v2.2.366 ポップアップの巡回リストを ② から GET で読む（getApi。送り先は同じ ① の入口）。
+ * v2.2.376 一覧の最後のページ番号（lastPage）も送る。② が「1ページ目から最後まで見た」と確かめたら応答の crawl に入るので、ポップアップに出す。
  */
 import { ENDPOINTS, MAX_QUEUE } from './shared/config';
 import { loadStore, nowJst, saveStore, todayJst, type Payload, type Store } from './shared/store';
-import type { Env, ItemResult, Message, PatrolEntry, PatrolResult } from './shared/types';
+import type { CrawlResult, Env, ItemResult, Message, PatrolEntry, PatrolResult } from './shared/types';
 
 const EXT_VERSION = chrome.runtime.getManifest().version;
 
 type PostResult =
-  | { ok: true; items: ItemResult[] }
+  | { ok: true; items: ItemResult[]; crawl: CrawlResult | null }
   /** retry：あとで送り直すか（入力の誤りなど、送り直しても通らないものは false） */
   | { ok: false; retry: boolean; message: string };
 
@@ -33,8 +34,8 @@ const callApi = async (env: Env, store: Store, body: Record<string, unknown>): P
   } catch {
     return { ok: false, retry: true, message: '送信先に接続できませんでした' };
   }
-  const json = (await res.json().catch(() => null)) as { status?: string; message?: string; items?: ItemResult[] } | null;
-  if (res.ok && json?.status === 'success') return { ok: true, items: json.items ?? [] };
+  const json = (await res.json().catch(() => null)) as { status?: string; message?: string; items?: ItemResult[]; crawl?: CrawlResult | null } | null;
+  if (res.ok && json?.status === 'success') return { ok: true, items: json.items ?? [], crawl: json.crawl ?? null };
   if (res.status === 401) return { ok: false, retry: true, message: 'Dashboard にログインし直してください' };
   const message = `送信に失敗しました（${res.status}${json?.message ? `：${json.message}` : ''}）`;
   return { ok: false, retry: res.status !== 400, message };
@@ -73,6 +74,7 @@ const post = (payload: Payload, store: Store): Promise<PostResult> =>
     extVersion: payload.extVersion,
     parserVersion: payload.parserVersion,
     items: JSON.stringify(payload.items),
+    lastPage: payload.lastPage ?? null,
   });
 
 const updateBadge = (store: Store) => {
@@ -100,6 +102,11 @@ const countSent = (store: Store, payload: Payload) => {
   store.lastSentAt = nowJst();
 };
 
+/** v2.2.376 一覧を最後まで見終わった回を覚える（ポップアップに出す） */
+const noteCrawl = (store: Store, payload: Payload, crawl: CrawlResult | null) => {
+  if (crawl?.complete) store.lastCrawl = { at: nowJst(), site: payload.site, pageUrl: payload.pageUrl, ...crawl };
+};
+
 /** 貯めた送信を古い順に送る。1つでも送り直しが要る失敗があればそこで止める */
 const flushQueue = async (store: Store) => {
   while (store.queue.length > 0) {
@@ -108,7 +115,10 @@ const flushQueue = async (store: Store) => {
       store.lastError = { at: nowJst(), message: result.message };
       return;
     }
-    if (result.ok) countSent(store, store.queue[0]);
+    if (result.ok) {
+      countSent(store, store.queue[0]);
+      noteCrawl(store, store.queue[0], result.crawl);
+    }
     else store.lastError = { at: nowJst(), message: result.message };
     store.queue.shift();
   }
@@ -131,13 +141,14 @@ const sendPayload = (payload: Omit<Payload, 'env'>): Promise<ItemResult[] | null
     if (result.ok) {
       items = result.items;
       countSent(store, full);
+      noteCrawl(store, full, result.crawl);
       store.lastError = null;
       await flushQueue(store);
     } else {
       store.lastError = { at: nowJst(), message: result.message };
       if (result.retry) store.queue = [...store.queue, full].slice(-MAX_QUEUE);
     }
-    await saveStore({ queue: store.queue, stats: store.stats, lastError: store.lastError, lastSentAt: store.lastSentAt });
+    await saveStore({ queue: store.queue, stats: store.stats, lastError: store.lastError, lastSentAt: store.lastSentAt, lastCrawl: store.lastCrawl });
     updateBadge(store);
     return items;
   });
@@ -172,7 +183,7 @@ const retryQueue = (): Promise<void> =>
     if (store.queue.length === 0) return;
     store.lastError = null;
     await flushQueue(store);
-    await saveStore({ queue: store.queue, stats: store.stats, lastError: store.lastError, lastSentAt: store.lastSentAt });
+    await saveStore({ queue: store.queue, stats: store.stats, lastError: store.lastError, lastSentAt: store.lastSentAt, lastCrawl: store.lastCrawl });
     updateBadge(store);
   });
 
@@ -185,6 +196,7 @@ chrome.runtime.onMessage.addListener((message: Message | { type: 'flush' }, _sen
         extVersion: EXT_VERSION,
         parserVersion: message.parserVersion,
         items: message.items,
+        lastPage: message.lastPage,
       }).then((items) => sendResponse({ items }));
       return true; // 応答を非同期で返す（段階2でページへの目印に使う）
     case 'health':
diff --git a/estate-collector/src/content/listing.ts b/estate-collector/src/content/listing.ts
index 83df5fd58..9d9347391 100644
--- a/estate-collector/src/content/listing.ts
+++ b/estate-collector/src/content/listing.ts
@@ -1,6 +1,7 @@
 /**
  * ポータルの一覧ページでだけ動く（manifest の matches で絞る）。表示中のページの DOM を読み、background へ渡す。
  * v2.2.364 ② の応答（物件ごとの new／updated／same）で、各物件に目印を重ねる（marks.ts）。
+ * v2.2.376 ページ送りから読んだ最後のページ番号（lastPage）も一緒に送る（② が巡回の終わりを確かめる）。
  *
  * ⚠️ 絶対に守ること：ページを移動しない・裏で読みに行かない（fetch／XHR／iframe）・自動で再読み込みしない。
  *   ここでするのは「人が開いたページを読む」ことと、目印の見た目を足すことだけ。送るのは background（自社の API だけ）。
@@ -53,7 +54,9 @@ if (parser) {
     if (fresh.length === 0) return;
     fresh.forEach((i) => sent.add(i.siteListingId));
     const forUrl = pageUrl;
-    void send<{ items: ItemResult[] | null }>({ type: 'import', site: parser.site, pageUrl, parserVersion: parser.parserVersion, items: fresh })
+    void send<{ items: ItemResult[] | null }>({
+      type: 'import', site: parser.site, pageUrl, parserVersion: parser.parserVersion, items: fresh, lastPage: result.lastPage ?? null,
+    })
       .then((response) => {
         if (!response?.items || forUrl !== pageUrl) return;
         response.items.forEach((r) => results.set(r.id, r));
diff --git a/estate-collector/src/parsers/athome.ts b/estate-collector/src/parsers/athome.ts
index ff485a7ea..808a9d82f 100644
--- a/estate-collector/src/parsers/athome.ts
+++ b/estate-collector/src/parsers/athome.ts
@@ -7,9 +7,10 @@
  *   DOM に無い項目（新着の印・区画数・引渡し）と会社名をここから補う。物件番号が DOM のカードと合うものだけ使う。
  */
 import { readTotal } from '../shared/health';
+import { lastPageOf, maxPageIn, pageFromUrl } from '../shared/paging';
 import { emptyItem, type ListingItem, type ParseResult, type SiteParser } from '../shared/types';
 
-const PARSER_VERSION = 'athome-1';
+const PARSER_VERSION = 'athome-2';
 const ORIGIN = 'https://www.athome.co.jp';
 
 const text = (el: Element | null | undefined): string => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
@@ -124,6 +125,9 @@ export const athomeParser: SiteParser = {
       const head = card.querySelector('.card-box-open .title-wrap') ?? card.querySelector('.title-wrap');
       if (head) marks.set(item.siteListingId, head);
     }
-    return { cardCount: cards.length, items, marks, totalHits: readTotal(doc, '.area-top__property--number') };
+    const totalHits = readTotal(doc, '.area-top__property--number');
+    // v2.2.376 最後のページ（ページ送り .pagination のリンク /list/pageN/ と番号）
+    const lastPage = lastPageOf(pageFromUrl(doc.URL), maxPageIn(doc.querySelector('.pagination'), /\/list\/page(\d+)\//), totalHits, cards.length);
+    return { cardCount: cards.length, items, marks, totalHits, lastPage };
   },
 };
diff --git a/estate-collector/src/parsers/homes.ts b/estate-collector/src/parsers/homes.ts
index 285e1e0e2..538928bd9 100644
--- a/estate-collector/src/parsers/homes.ts
+++ b/estate-collector/src/parsers/homes.ts
@@ -11,9 +11,10 @@
  * ⚠️ 見出しにゼロ幅の空白が入っている（「販売区画​/​総区画」）。取り除いてから比べる。
  */
 import { readTotal } from '../shared/health';
+import { lastPageOf, maxPageIn, pageFromUrl } from '../shared/paging';
 import { emptyItem, type ListingItem, type ParseResult, type SiteParser } from '../shared/types';
 
-const PARSER_VERSION = 'homes-1';
+const PARSER_VERSION = 'homes-2';
 
 const clean = (s: string | null | undefined): string => (s ?? '').replace(/[​‌‍﻿]/g, '').replace(/\s+/g, ' ').trim();
 const text = (el: Element | null | undefined): string => clean(el?.textContent);
@@ -186,6 +187,10 @@ export const homesParser: SiteParser = {
     }
     // PR 枠は通常の物件のあとに見る（同じ物件番号なら通常の物件を使う）。⚠️ PR だけの物件は数に入れるが、壊れた判定の分母には入れない
     for (const box of doc.querySelectorAll('.prg-kksBukken')) add(parsePr(box), box.querySelector('.moduleHead h3'));
-    return { cardCount: Math.max(cardCount, items.length), items, marks, totalHits: readTotal(doc, '.totalNum') };
+    const totalHits = readTotal(doc, '.totalNum');
+    // v2.2.376 最後のページ（ページ送り（クラス名に listPaging を含む）の中の ul。⚠️ 件数の「1,285」は数えない）
+    const paging = doc.querySelector('[class*="listPaging"] ul');
+    const lastPage = lastPageOf(pageFromUrl(doc.URL), maxPageIn(paging, /[?&]page=(\d+)/), totalHits, Math.max(cardCount, items.length));
+    return { cardCount: Math.max(cardCount, items.length), items, marks, totalHits, lastPage };
   },
 };
diff --git a/estate-collector/src/parsers/suumo.ts b/estate-collector/src/parsers/suumo.ts
index b765c699a..a9bf78c04 100644
--- a/estate-collector/src/parsers/suumo.ts
+++ b/estate-collector/src/parsers/suumo.ts
@@ -10,9 +10,10 @@
  * 会社名：.shopmore-title（無いカードがある。無ければ空）
  */
 import { readTotal } from '../shared/health';
+import { lastPageOf, maxPageIn, pageFromUrl } from '../shared/paging';
 import { emptyItem, type ListingItem, type ParseResult, type SiteParser } from '../shared/types';
 
-const PARSER_VERSION = 'suumo-1';
+const PARSER_VERSION = 'suumo-2';
 const ORIGIN = 'https://suumo.jp';
 
 const text = (el: Element | null | undefined): string => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
@@ -74,6 +75,9 @@ export const suumoParser: SiteParser = {
       const title = card.querySelector('.property_unit-title');
       if (title) marks.set(item.siteListingId, title);
     }
-    return { cardCount: cards.length, items, marks, totalHits: readTotal(doc, '.pagination_set-hit') };
+    const totalHits = readTotal(doc, '.pagination_set-hit');
+    // v2.2.376 最後のページ（ページ送り .pagination_set-nav のリンク ?page=N と番号）
+    const lastPage = lastPageOf(pageFromUrl(doc.URL), maxPageIn(doc.querySelector('.pagination_set-nav'), /[?&]page=(\d+)/), totalHits, cards.length);
+    return { cardCount: cards.length, items, marks, totalHits, lastPage };
   },
 };
diff --git a/estate-collector/src/popup/popup.ts b/estate-collector/src/popup/popup.ts
index cd8956754..8aba375a6 100644
--- a/estate-collector/src/popup/popup.ts
+++ b/estate-collector/src/popup/popup.ts
@@ -2,6 +2,7 @@
  * ポップアップ：ログインの状態・今日送った件数（サイト別）・未送信・最後のエラー・読み取りの状態。
  * ⚠️ token の値は出さない（ある／ないだけ）。⚠️ ページを開くのは人のクリックだけ（Dashboard のログイン画面・巡回リストの一覧ページ）。
  * v2.2.366 巡回リスト（② estate_patrol_list を background が読む）。押した一覧ページを新しいタブで開く（自動では開かない・回らない）。
+ * v2.2.376 最後に一覧を最後のページまで見終わった回（ページ数・売却済みにした件数）。
  */
 import { ENV_LABEL } from '../shared/config';
 import { loadStore, saveStore, todayJst } from '../shared/store';
@@ -87,6 +88,16 @@ const render = async () => {
     store.lastError ? el('span', `${store.lastError.at}　${store.lastError.message}`, 'ng') : el('span', 'なし', 'ok'),
   );
 
+  const crawl = store.lastCrawl;
+  $('crawl').replaceChildren(
+    ...(crawl === null
+      ? [el('span', 'まだありません（一覧を1ページ目から最後のページまで続けて見ると記録されます）', 'sub')]
+      : [
+          el('div', `${SITE_LABEL[crawl.site]}：${crawl.pages} ページを最後まで見ました・売却済み ${crawl.sold} 件`, 'ok'),
+          el('div', `${crawl.at}　${crawl.pageUrl}`, 'url'),
+        ]),
+  );
+
   const health = store.health;
   $('health').replaceChildren(
     ...(health === null
diff --git a/estate-collector/src/shared/store.ts b/estate-collector/src/shared/store.ts
index 2de74a234..735b01325 100644
--- a/estate-collector/src/shared/store.ts
+++ b/estate-collector/src/shared/store.ts
@@ -2,7 +2,7 @@
  * chrome.storage.local に置く拡張機能の状態。background とポップアップで読む。
  * ⚠️ token はここに置くだけで、ログ・画面には出さない（ポップアップは「ある／ない」だけ見る）。
  */
-import type { Env, ListingItem, Site } from './types';
+import type { CrawlResult, Env, ListingItem, Site } from './types';
 
 /** 1回の送信（一覧ページ1枚分）。送れなかったら queue に貯める */
 export interface Payload {
@@ -12,6 +12,8 @@ export interface Payload {
   extVersion: string;
   parserVersion: string;
   items: ListingItem[];
+  /** v2.2.376 最後のページ番号（読めなければ null。v0.3 までに貯めた送信には無い） */
+  lastPage?: number | null;
 }
 
 export interface Store {
@@ -26,6 +28,8 @@ export interface Store {
   lastSentAt: string | null;
   /** 読み取りエラーを報告したページ（URL → 日付）。同じページは1日1回 */
   reported: Record<string, string>;
+  /** v2.2.376 最後に一覧を最後のページまで見終わった回（② の応答） */
+  lastCrawl: ({ at: string; site: Site; pageUrl: string } & CrawlResult) | null;
 }
 
 const DEFAULTS: Store = {
@@ -37,6 +41,7 @@ const DEFAULTS: Store = {
   health: null,
   lastSentAt: null,
   reported: {},
+  lastCrawl: null,
 };
 
 export const loadStore = async (): Promise<Store> => {
diff --git a/estate-collector/src/shared/types.ts b/estate-collector/src/shared/types.ts
index 68f2e9ae1..ac226166a 100644
--- a/estate-collector/src/shared/types.ts
+++ b/estate-collector/src/shared/types.ts
@@ -44,6 +44,8 @@ export interface ParseResult {
   marks: Map<string, Element>;
   /** サイトが出している総件数（読めなければ null）。0 なら「検索の結果が0件」で、読み取りの故障ではない */
   totalHits?: number | null;
+  /** v2.2.376 最後のページ番号（ページ送りから。読めなければ null）。② が巡回の終わりを確かめるのに使う */
+  lastPage?: number | null;
 }
 
 export interface SiteParser {
@@ -53,6 +55,15 @@ export interface SiteParser {
   parse(doc: Document): ParseResult;
 }
 
+/** v2.2.376 最後のページを送ったときの、巡回の結果（② の応答の crawl） */
+export interface CrawlResult {
+  /** 一覧を1ページ目から最後まで見終わったか（② が取り込みの記録で確かめる） */
+  complete: boolean;
+  pages: number;
+  /** 売却済みにした件数 */
+  sold: number;
+}
+
 /** 物件ごとの取り込みの結果（② の応答） */
 export interface ItemResult {
   id: string;
@@ -62,7 +73,8 @@ export interface ItemResult {
 
 /** content script → background のメッセージ */
 export type Message =
-  | { type: 'import'; site: Site; pageUrl: string; parserVersion: string; items: ListingItem[] }
+  /** v2.2.376 lastPage：ページ送りから読んだ最後のページ番号（② が巡回の終わりを確かめる） */
+  | { type: 'import'; site: Site; pageUrl: string; parserVersion: string; items: ListingItem[]; lastPage: number | null }
   /** blocked：サイトの認証の画面（読み取りの故障ではないので ② へは報告しない） */
   | { type: 'health'; ok: boolean; blocked: boolean; site: Site; pageUrl: string; parserVersion: string; count: number; reason: string }
   | { type: 'token'; env: Env; token: string | null }
diff --git a/estate-collector/static/manifest.json b/estate-collector/static/manifest.json
index cc3ebd94b..160905d3b 100644
--- a/estate-collector/static/manifest.json
+++ b/estate-collector/static/manifest.json
@@ -1,7 +1,7 @@
 {
   "manifest_version": 3,
   "name": "土地情報DB 取り込み",
-  "version": "0.3.0",
+  "version": "0.4.0",
   "description": "社員が開いたポータル（アットホーム・SUUMO・HOME'S）の土地の一覧ページに表示されている物件を、社内の Dashboard（土地情報DB）へ送ります。自動では動きません。",
   "permissions": ["storage"],
   "host_permissions": [
diff --git a/estate-collector/static/popup.html b/estate-collector/static/popup.html
index 54f6022e0..812e2c64d 100644
--- a/estate-collector/static/popup.html
+++ b/estate-collector/static/popup.html
@@ -24,6 +24,7 @@
   .patrol a { color: #1a5fb4; cursor: pointer; text-decoration: underline; }
   .patrol .sub { font-size: 11px; color: #888; }
   .patrol .sub.ok { color: #2e7d32; }
+  .sub { font-size: 11px; color: #888; }
 </style>
 </head>
 <body>
@@ -47,6 +48,10 @@
     <h2>最後のエラー</h2>
     <div id="error"></div>
   </section>
+  <section>
+    <h2>最後まで見た一覧（売却済みの判定）</h2>
+    <div id="crawl"></div>
+  </section>
   <section>
     <h2>読み取りの状態（最後に開いた一覧ページ）</h2>
     <div id="health"></div>
diff --git a/frontend/src/components/estate/Estate.tsx b/frontend/src/components/estate/Estate.tsx
index 1143a9078..4920803b7 100644
--- a/frontend/src/components/estate/Estate.tsx
+++ b/frontend/src/components/estate/Estate.tsx
@@ -5,6 +5,7 @@ import { useColumnVisibility } from '../../shared/hooks/useColumnVisibility';
 import ColumnToggle from '../../shared/ui/ColumnToggle';
 import { openTabs } from '../../shared/browser/openTabs';
 import { useListUrlSync } from '../database/listUrl';
+import EstateCrawlStatus from './EstateCrawlStatus';
 import EstateHistoryModal from './EstateHistoryModal';
 import EstateMap from './EstateMap';
 import EstateTable, { ESTATE_COLUMNS, toPick, type EstateSortKey } from './EstateTable';
@@ -63,7 +64,6 @@ const CSS = `
 .edb_kpi_value { font-size: 20px; font-weight: 700; line-height: 1.2; font-variant-numeric: tabular-nums; }
 .edb_kpi_value.is_new { color: #b91c1c; }
 .edb_kpi_value.is_down { color: #c2410c; }
-.edb_kpi_value.is_check { color: #b45309; }
 .edb_tabs { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
 .edb_tab { border: 1px solid #d1d5db; background: #fff; color: #374151; border-radius: 999px; padding: 4px 14px; font-size: 12px; font-weight: 700; cursor: pointer; }
 .edb_tab.is_active { background: #1d4ed8; border-color: #1d4ed8; color: #fff; }
@@ -85,6 +85,8 @@ const CSS = `
 .edb_pill.is_down { background: #ffedd5; color: #9a3412; }
 .edb_pill.is_up { background: #e0e7ff; color: #3730a3; }
 .edb_pill.is_check { background: #fef3c7; color: #92400e; }
+.edb_seen { font-size: 11px; color: #6b7280; }
+.edb_seen.is_old { color: #c0c4cc; }
 .edb_pill.is_type { background: #f1f5f9; color: #334155; }
 .edb_link { border: none; background: none; padding: 0; color: #1d4ed8; cursor: pointer; font: inherit; white-space: nowrap; }
 .edb_link:hover { text-decoration: underline; }
@@ -266,15 +268,16 @@ const Estate = () => {
             <div className="edb_inner">
                 <div className="edb_note">
                     社員が Chrome の拡張機能「土地情報DB 取り込み」でアットホーム・SUUMO・HOME'S の土地の一覧を見たときに集まった物件です。
-                    見ていないエリア・ページの物件は入りません。
+                    見ていないエリア・ページの物件は入りません。出しているのは販売中の物件だけです（一覧を最後まで見たのに続けて出てこなかった物件は売却済みとして外します）。
                 </div>
 
+                <EstateCrawlStatus />
+
                 {info && (
                     <div className="edb_kpi">
-                        {kpi('掲載中', info.kpi.active, '', {})}
+                        {kpi('販売中', info.kpi.active, '', {})}
                         {kpi('今日の新着', info.kpi.newToday, 'new', { recent: 'new1' })}
                         {kpi('この7日の値下げ', info.kpi.priceDownWeek, 'down', { recent: 'down7' })}
-                        {kpi('要確認', info.kpi.check, 'check', { status: 'check' })}
                     </div>
                 )}
 
@@ -295,16 +298,6 @@ const Estate = () => {
                     {range('価格', 'priceMin', 'priceMax', '万円')}
                     {range('坪数', 'tsuboMin', 'tsuboMax', '坪')}
                     {select('recent', '期間', Object.entries(RECENT_LABEL), 150, '指定なし')}
-                    <div>
-                        <div className="edb_label">状態</div>
-                        <select className="form-select form-select-sm" style={{ width: 110 }} value={filter.status} aria-label="状態"
-                            onChange={(e) => apply({ status: e.target.value })}>
-                            <option value="">掲載中</option>
-                            <option value="check">要確認</option>
-                            <option value="ended">終了</option>
-                            <option value="all">すべて</option>
-                        </select>
-                    </div>
                     <div>
                         <div className="edb_label">言葉（物件名・所在地・会社・交通・学校区）</div>
                         <input type="search" className="form-control form-control-sm" style={{ width: 200 }} value={filter.q} aria-label="言葉"
diff --git a/frontend/src/components/estate/EstateMap.tsx b/frontend/src/components/estate/EstateMap.tsx
index c1fbd397a..92e7fe9e8 100644
--- a/frontend/src/components/estate/EstateMap.tsx
+++ b/frontend/src/components/estate/EstateMap.tsx
@@ -6,6 +6,7 @@ import type { Cluster, Renderer } from '@googlemaps/markerclusterer';
 import { GoogleMapContext } from '../../context/GoogleMapContext';
 import DataLoading from '../../shared/ui/DataLoading';
 import { portalBadgeEl } from './PortalBadge';
+import { monthDay } from '../../shared/format/jstDate';
 import {
     GEO_SOURCE_NOTE, NO_PRICE_COLOR, PRICE_BANDS, SCHOOL_KIND_LABEL, priceColor, siteLabel, spanBandOf,
     type EstateBounds, type EstatePick, type EstatePoint, type EstatePoints, type EstateViewport, type SchoolKind, type SchoolShape,
@@ -155,6 +156,8 @@ const EstateMap: React.FC<Props> = ({
                         line('', `小 ${p.elementarySchool || '-'}・中 ${p.juniorHighSchool || '-'}${p.schoolNearBoundary ? '（要確認）' : ''}`);
                     }
                     if (GEO_SOURCE_NOTE[p.geoSource]) line('emp_info_sub', GEO_SOURCE_NOTE[p.geoSource]);
+                    // v2.2.376 最後に一覧で確かめた日
+                    line('emp_info_sub', `確認 ${monthDay(p.lastSeenAt)}`);
                     const actions = document.createElement('div');
                     actions.className = 'emp_info_actions';
                     const link = document.createElement('a');
diff --git a/frontend/src/components/estate/EstateTable.tsx b/frontend/src/components/estate/EstateTable.tsx
index 86e411db5..2af56578c 100644
--- a/frontend/src/components/estate/EstateTable.tsx
+++ b/frontend/src/components/estate/EstateTable.tsx
@@ -3,7 +3,8 @@ import DataLoading from '../../shared/ui/DataLoading';
 import SortableTh from '../../shared/ui/SortableTh';
 import type { ColumnDef } from '../../shared/hooks/useColumnVisibility';
 import PortalBadge from './PortalBadge';
-import { STATUS_LABEL, TYPE_LABEL, siteLabel, type EstateListRow, type EstatePick } from './estateTypes';
+import { hoursSince, monthDay } from '../../shared/format/jstDate';
+import { SEEN_OLD_HOURS, STATUS_LABEL, TYPE_LABEL, siteLabel, type EstateListRow, type EstatePick } from './estateTypes';
 
 /**
  * 土地情報の表（v2.2.367 新規。Estate.tsx から分けた）。⚠️ 描くだけ。読み込み・並べ替え・選ぶのは呼ぶ側。
@@ -11,6 +12,7 @@ import { STATUS_LABEL, TYPE_LABEL, siteLabel, type EstateListRow, type EstatePic
  * ─────────────────────────────────────────────
  * ⚠️ 列は COLUMNS（表示する項目のチェックボックスで出し入れ。shared/hooks/useColumnVisibility.ts）。物件と選ぶ欄は外せない。
  * ⚠️ 並べ替えのできる列は sortKey を持つ（② の sort と同じキー）。
+ * ⚠️ v2.2.376 物件名の下に小さく「確認 12/10」（最後に一覧で確かめた日。SEEN_OLD_HOURS を過ぎたら薄く）。⚠️ 売却済みは表にも地図にも出さない（② が販売中だけ返す。2026-12-10 の指示）。
  * ⚠️ v2.2.368 初めて見た日・最後に見た日の列は出さない（2026-12-09 の指示）。並びの既定（最後に見た日の新しい順）と URL の sort=lastSeen・firstSeen はそのまま使える。
  * ⚠️ v2.2.374 学校区の列（小学校区・中学校区）。② schoolDistrict/assign.ts が付けたもの。境目の近く・町の中で分かれている物件は「要確認」、
  *   町の中心で判定した物件は「町の中心」の印。
@@ -60,12 +62,14 @@ const cell = (key: EstateColumnKey, r: EstateListRow, onHistory: (id: number) =>
                         {isRecent(r.firstSeenAt) && <span className="edb_pill is_new">新着</span>}
                         {isRecent(r.downAt) && <span className="edb_pill is_down">値下げ</span>}
                         {isRecent(r.upAt) && <span className="edb_pill is_up">値上げ</span>}
-                        {r.status !== 'active' && <span className="edb_pill is_check">{STATUS_LABEL[r.status] ?? r.status}</span>}
                         <span className="edb_pill is_type">{TYPE_LABEL[r.propertyType] ?? r.propertyType}</span>
                     </div>
                     <a className="edb_title" href={r.url} target="_blank" rel="noopener noreferrer" title={`${siteLabel(r.site)}で開く`}>
                         {r.title || '（物件名なし）'}
                     </a>
+                    <div className={`edb_seen${(hoursSince(r.lastSeenAt) ?? Infinity) >= SEEN_OLD_HOURS ? ' is_old' : ''}`} title="最後にポータルの一覧で確かめた日">
+                        確認 {monthDay(r.lastSeenAt)}
+                    </div>
                 </>
             );
         case 'portal': return <PortalBadge site={r.site} withLabel />;
diff --git a/frontend/src/components/estate/estateTypes.ts b/frontend/src/components/estate/estateTypes.ts
index b9c1a767b..2ac8e666b 100644
--- a/frontend/src/components/estate/estateTypes.ts
+++ b/frontend/src/components/estate/estateTypes.ts
@@ -38,13 +38,16 @@ const WIDEST: [number, number] = [0, 4];
 export const spanBandOf = (zoom: number): [number, number] => SPAN_BY_ZOOM.find(([z]) => zoom >= z) ?? WIDEST;
 
 export const TYPE_LABEL: Record<string, string> = { land: '土地', conditional: '建築条件付', subdivision: '分譲地', other: 'その他' };
-export const STATUS_LABEL: Record<string, string> = { active: '掲載中', check: '要確認', ended: '終了' };
+/** v2.2.376 販売中／売却済みの2つ（check 要確認は使わなくなった。古い履歴の表示のために残す） */
+export const STATUS_LABEL: Record<string, string> = { active: '販売中', ended: '売却済み', check: '要確認' };
+/** v2.2.376 最後に一覧で確かめてからこの時間がたった物件は、確認日を薄く出す（毎日巡回する前提） */
+export const SEEN_OLD_HOURS = 48;
 /** 期間の絞り込み（② の RECENT と同じキー） */
 export const RECENT_LABEL: Record<string, string> = {
     new1: '今日の新着', new7: '7日以内の新着', new30: '30日以内の新着', down7: '7日以内の値下げ', down30: '30日以内の値下げ',
 };
 export const CHANGE_LABEL: Record<string, string> = {
-    new: '新着', price_down: '値下げ', price_up: '値上げ', relisted: '再掲載', changed: '項目の変化',
+    new: '新着', price_down: '値下げ', price_up: '値上げ', relisted: '再掲載', changed: '項目の変化', sold: '売却済み',
 };
 /** 項目の変化で出す列の名前（② の TRACKED） */
 export const FIELD_LABEL: Record<string, string> = {
@@ -84,6 +87,7 @@ export interface EstateRow {
     /** v2.2.366 名寄せ（同じ土地の掲載に同じ値。1件だけなら null） */
     groupId: number | null;
     firstSeenAt: string;
+    /** 最後に一覧で確かめた日時（v2.2.376〜 画面に「確認」として出す） */
     lastSeenAt: string;
     downAt: string | null;
     upAt: string | null;
@@ -109,7 +113,8 @@ export type SchoolKind = 'elementary' | 'junior';
 export const SCHOOL_KIND_LABEL: Record<SchoolKind, string> = { elementary: '小学校区', junior: '中学校区' };
 
 export interface EstateListMeta {
-    kpi: { active: number; newToday: number; priceDownWeek: number; check: number };
+    /** v2.2.376 check（要確認）は無くなった。売却済みは画面に出さない */
+    kpi: { active: number; newToday: number; priceDownWeek: number };
     cities: { city: string; count: number }[];
     /** v2.2.374 市区町村を選んだときだけ中身がある */
     schools: Record<SchoolKind, SchoolOption[]>;
@@ -149,6 +154,8 @@ export interface EstatePoint {
     elementarySchool: string;
     juniorHighSchool: string;
     schoolNearBoundary: boolean;
+    /** v2.2.376 最後に一覧で確かめた日時 */
+    lastSeenAt: string;
 }
 export interface EstateBounds { latMin: number; latMax: number; lngMin: number; lngMax: number }
 export interface EstatePoints {
@@ -192,7 +199,6 @@ export interface EstateFilter {
     site: string;
     city: string;
     type: string;
-    status: string;
     priceMin: string;
     priceMax: string;
     tsuboMin: string;
@@ -206,11 +212,30 @@ export interface EstateFilter {
     junior: string;
 }
 export const FILTER_KEYS: (keyof EstateFilter)[] = [
-    'site', 'city', 'type', 'status', 'priceMin', 'priceMax', 'tsuboMin', 'tsuboMax', 'recent', 'q', 'group', 'elementary', 'junior',
+    'site', 'city', 'type', 'priceMin', 'priceMax', 'tsuboMin', 'tsuboMax', 'recent', 'q', 'group', 'elementary', 'junior',
 ];
 export const EMPTY_FILTER: EstateFilter = {
-    site: '', city: '', type: '', status: '', priceMin: '', priceMax: '', tsuboMin: '', tsuboMax: '', recent: '', q: '', group: '', elementary: '', junior: '',
+    site: '', city: '', type: '', priceMin: '', priceMax: '', tsuboMin: '', tsuboMax: '', recent: '', q: '', group: '', elementary: '', junior: '',
 };
 
 /** 万円の表示（1820 → 1,820万円） */
 export const manYen = (v: number | null): string => (v === null ? '-' : `${v.toLocaleString()}万円`);
+
+/** v2.2.376 巡回の状況（② estate_crawl_status。features/estateDb/crawl.ts） */
+export interface EstateCrawlList {
+    site: EstateSite;
+    listKey: string;
+    pref: string;
+    /** 最後に1ページ目から最後まで見た回（無ければ null） */
+    last: { startedAt: string; finishedAt: string; pages: number; items: number; sold: number } | null;
+    /** いま途中の巡回（無ければ null） */
+    progress: { startedAt: string; pages: number; lastPage: number | null; lastAt: string; staffName: string } | null;
+    /** 最後まで見てから staleHours 時間を過ぎた（または一度も最後まで見ていない） */
+    stale: boolean;
+}
+export interface EstateCrawlStatus {
+    status: 'ok';
+    staleHours: number;
+    missedCrawls: number;
+    rows: EstateCrawlList[];
+}
diff --git a/frontend/src/components/header/system/EstateImportStatus.tsx b/frontend/src/components/header/system/EstateImportStatus.tsx
index 920ea876a..8b322f66b 100644
--- a/frontend/src/components/header/system/EstateImportStatus.tsx
+++ b/frontend/src/components/header/system/EstateImportStatus.tsx
@@ -24,7 +24,8 @@ interface SiteStat {
     site: Site;
     total: number;
     active: number;
-    check: number;
+    /** v2.2.376 売却済み（以前は check 要確認） */
+    ended: number;
     newToday: number;
     priceDownWeek: number;
     pagesToday: number;
@@ -53,7 +54,7 @@ interface ErrorRow {
 interface StatusData {
     status: 'ok';
     staffDays: number;
-    kpi: { active: number; newToday: number; priceDownWeek: number; check: number; errorsWeek: number };
+    kpi: { active: number; newToday: number; priceDownWeek: number; ended: number; errorsWeek: number };
     sites: SiteStat[];
     staff: StaffStat[];
     errors: ErrorRow[];
@@ -140,10 +141,10 @@ const EstateImportStatus = () => {
                 {data && (
                     <>
                         <div className="eis_kpi">
-                            {kpi('掲載中の物件', data.kpi.active)}
+                            {kpi('販売中の物件', data.kpi.active)}
                             {kpi('今日の新着', data.kpi.newToday)}
                             {kpi('この7日の値下げ', data.kpi.priceDownWeek, 'warn')}
-                            {kpi('要確認', data.kpi.check, 'warn')}
+                            {kpi('売却済み', data.kpi.ended)}
                             {kpi('この7日の読み取りエラー', data.kpi.errorsWeek, 'bad')}
                         </div>
 
@@ -154,8 +155,8 @@ const EstateImportStatus = () => {
                                     <tr>
                                         <th className="eis_th">サイト</th>
                                         <th className="eis_th eis_num">物件（全体）</th>
-                                        <th className="eis_th eis_num">掲載中</th>
-                                        <th className="eis_th eis_num">要確認</th>
+                                        <th className="eis_th eis_num">販売中</th>
+                                        <th className="eis_th eis_num">売却済み</th>
                                         <th className="eis_th eis_num">今日の新着</th>
                                         <th className="eis_th eis_num">この7日の値下げ</th>
                                         <th className="eis_th eis_num">今日開かれたページ</th>
@@ -168,7 +169,7 @@ const EstateImportStatus = () => {
                                             <td className="eis_td">{siteLabel(s.site)}</td>
                                             <td className="eis_td eis_num">{s.total.toLocaleString()}</td>
                                             <td className="eis_td eis_num">{s.active.toLocaleString()}</td>
-                                            <td className="eis_td eis_num">{s.check.toLocaleString()}</td>
+                                            <td className="eis_td eis_num">{s.ended.toLocaleString()}</td>
                                             <td className="eis_td eis_num">{s.newToday.toLocaleString()}</td>
                                             <td className="eis_td eis_num">{s.priceDownWeek.toLocaleString()}</td>
                                             <td className="eis_td eis_num">{s.pagesToday.toLocaleString()}</td>
diff --git a/frontend/src/shared/README.md b/frontend/src/shared/README.md
index df34dcefb..aebe5e0f3 100644
--- a/frontend/src/shared/README.md
+++ b/frontend/src/shared/README.md
@@ -62,6 +62,7 @@
 |---|---|---|
 | `format/ratio.ts` | 歩留まり（○○率）の割り算 `rate`（小数1桁の %。分母0は null）と表示 `percent`（'12.5%'／'—'）・2つをまとめた `pctOf`。⚠️ 丸めの違う古い関数（toFixed だけ・切り上げ・整数）は数字が 0.1 ずれるので、同じ丸めのものだけ置き換える（v2.2.367〜） | 営業別契約率・紹介キャンペーンサマリー・重複反響サマリー |
 | `format/unitPrice.ts` | 単価（広告費 ÷ 件数）`unitPrice`（四捨五入・件数0は null。店舗別広告費の unitPrice と同じ式）と金額の表示 `yen`（'¥1,234'／'―'）（v2.2.373〜） | マーケティング用（消化予算） |
+| `format/jstDate.ts` | 日本時間の日時の文字列（② の 'YYYY-MM-DD HH:MM:SS'）を読む `parseJst`・何時間前か `hoursSince`・表示 `monthDay`（'12/10'）・`monthDayTime`（'12/10 08:05'）（v2.2.376〜） | 土地情報（確認日・売却日・巡回の状況） |
 | `format/mediumLabel.ts` | 反響媒体の「公式LINE」を「ALLGRIT」と表示する（`mediumLabel`）。絞り込みで両方を同じ媒体として比べる（`mediumIncludes`） | 反響一覧（注文・建売・中古）・重複の札・顧客DB（注文・建売・中古）・顧客の編集（反響媒体・商談ステップ）・物件の登録／集計・反響MAP・販促媒体別広告費・店舗別広告費・店舗別反響推移・販促媒体別反響推移（注文・建売）・予算の表・予算の経理・失注一覧・顧客の一覧の小窓・商談記録・重複反響の集計・Claude による分析のグラフ |
 
 ## map
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index b9debce62..154d015b4 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.375';
+export const newVersion = '2.2.376';
```

### backend/scripts/sql/2026-12-10_update_log_2.2.376.sql（先頭。末尾は業務ガイドと定義書の SQL）
```sql
-- =====================================================================
-- v2.2.376 土地情報：販売中（active）／売却済み（ended）。巡回で一覧を最後まで見たら、出てこなかった物件を売却済みにする ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。② を上げる前に流す。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.376', '2026-12-10', '土地情報には販売中の物件だけを出すようにしました。拡張機能で一覧を最後のページまで続けて見ると、2回続けて出てこなかった物件は売却済みとして外れます。巡回の状況（最後まで見た日時）と、物件ごとの確認日も見られます。');

-- ---------------------------------------------------------------
-- 物件：最後に出てきた一覧・売却済みにした日時
-- ---------------------------------------------------------------
ALTER TABLE estate_listing
    ADD COLUMN IF NOT EXISTS last_list_key VARCHAR(255) NOT NULL DEFAULT '' COMMENT '最後に出てきた一覧（ページ番号を除いた URL。v2.2.376）' AFTER last_seen_staff_id,
    ADD COLUMN IF NOT EXISTS ended_at DATETIME NULL COMMENT '売却済みにした日時（日本時間。販売中に戻ったら空。v2.2.376）' AFTER last_list_key;
ALTER TABLE estate_listing ADD INDEX IF NOT EXISTS idx_estate_listing_list_key (site, last_list_key, status);

-- 要確認（check）は使わない（v2.2.376〜。販売中か売却済みの2つ）。今ある要確認は販売中に戻す（次の巡回で決まる）
SET SQL_SAFE_UPDATES = 0;
UPDATE estate_listing SET status = 'active' WHERE id > 0 AND status = 'check';
SET SQL_SAFE_UPDATES = 1;

-- ---------------------------------------------------------------
-- 取り込みの記録：一覧とページ番号
-- ---------------------------------------------------------------
ALTER TABLE estate_import_log
    ADD COLUMN IF NOT EXISTS list_key VARCHAR(255) NOT NULL DEFAULT '' COMMENT '一覧（ページ番号を除いた URL。v2.2.376）' AFTER page_url,
    ADD COLUMN IF NOT EXISTS page_no INT NOT NULL DEFAULT 1 COMMENT 'ページ番号（URL から。v2.2.376）' AFTER list_key,
    ADD COLUMN IF NOT EXISTS last_page INT NULL COMMENT '拡張機能が読んだ最後のページ番号（読めなければ空。v2.2.376）' AFTER page_no;
ALTER TABLE estate_import_log ADD INDEX IF NOT EXISTS idx_estate_import_log_list (site, list_key, created_at);

-- ---------------------------------------------------------------
-- 巡回：一覧を1ページ目から最後まで抜けなく見た回（② features/estateDb/crawl.ts）
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS estate_crawl (
    id           INT          NOT NULL AUTO_INCREMENT,
    site         VARCHAR(10)  NOT NULL COMMENT 'サイト（athome／suumo／homes）',
    list_key     VARCHAR(255) NOT NULL COMMENT '一覧（ページ番号を除いた URL）',
    pref         VARCHAR(10)  NOT NULL DEFAULT '' COMMENT '一覧の都道府県（URL から。分からなければ空）',
    pages        INT          NOT NULL COMMENT 'ページの数',
    items        INT          NOT NULL DEFAULT 0 COMMENT 'この回に出てきた物件の数',
    sold_count   INT          NOT NULL DEFAULT 0 COMMENT 'この回で売却済みにした物件の数',
    started_at   DATETIME     NOT NULL COMMENT '1ページ目を受けた日時（日本時間）',
    finished_at  DATETIME     NOT NULL COMMENT '最後のページを受けた日時（日本時間）',
    staff_id     INT          NULL     COMMENT '最後のページを送った社員（staff.id）',
    PRIMARY KEY (id),
    UNIQUE KEY uq_estate_crawl (site, list_key, started_at),
    KEY idx_estate_crawl_finished (finished_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='土地情報DB 巡回（一覧を最後まで見た回。v2.2.376）';
```

## 追加分（2026-12-11）の変更したファイル

- 新規：`backend-express/src/features/estateDb/wish.ts`・`frontend/src/shared/estate/EstateWishSearch.tsx`・`frontend/src/shared/ui/SuggestInput.tsx`・`estate-collector/src/content/pageState.ts`
- 移動（中身は差分のとおり）：`frontend/src/components/estate/` の `EstateTable.tsx`・`PortalBadge.tsx`・`estateTypes.ts` → `frontend/src/shared/estate/`
- 変更：`backend-express/src/features/estateDb/list.ts`・`backend-express/src/features/estateDb/crawl.ts`・`backend-express/src/features/estateDb/import.ts`・`backend-express/src/features/marketing/adBudget.ts`・`backend-express/src/features/schoolDistrict/api.ts`・`backend-express/src/features/userState.ts`・`backend-express/src/gateway/registry.ts`・`backend/src/core/express_proxy.php`・`backend/src/core/db.php`・`estate-collector/src/content/listing.ts`・`estate-collector/static/manifest.json`・`frontend/src/components/estate/Estate.tsx`・`frontend/src/components/estate/EstateCrawlStatus.tsx`・`frontend/src/components/estate/EstateHistoryModal.tsx`・`frontend/src/components/estate/EstateMap.tsx`・`frontend/src/components/information/InformationEdit.tsx`・`frontend/src/components/information/SchoolDistrictField.tsx`・`frontend/src/components/marketing/QuadrantTable.tsx`・`frontend/src/components/marketing/adBudget.ts`・`frontend/src/shared/estate/EstateTable.tsx`・`frontend/src/shared/estate/estateTypes.ts`・`frontend/src/shared/userState/keys.ts`・`frontend/src/shared/README.md`
- 業務ガイド：「土地情報」（学校区を探す）・「土地情報DBの拡張機能」（0.5.0）・「マーケティング用（店舗の4象限）」（基準契約単価）・「顧客DB」（土地検索）
- テーブル定義書：estate_listing・estate_import_log・estate_crawl（一覧の鍵から件数の指定を外した説明）
- リポジトリの外：`~/.claude/skills/portal-crawl/`（SKILL.md・scripts/worker.ps1・common.ps1・cdp.ps1）

## 追加分（2026-12-11）のコード（レビュー用）

### backend-express/src/features/estateDb/wish.ts（新規）
```ts
import type { SqlParam } from '../../db/pool';

/**
 * v2.2.376 顧客の希望（希望の学校区・建設予定地）に合う土地の条件（顧客の編集の「土地検索」。estate_list の wishElementary・wishJunior・wishPlace）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 学校区と建設予定地の **どちらか** に合う販売中の土地を出す（OR）。並びは「両方に合う」を先にする（scoreSql）。
 * ⚠️ 学校区は名前の完全一致（物件の elementary_school・junior_high_school）。顧客の入力はそろえてから比べる（schoolName）：
 *   「〇〇市立」などの設置者・かっこ書き・空白を外し、「西小」→「西小学校」、「東中」→「東中学校」、学校の字が無ければ足す。
 *   ⚠️ 同じ名前の学校は市区町村ごとにあるので、建設予定地から市区町村が読めたら、学校区の一致はその市区町村の物件だけにする。
 * ⚠️ 建設予定地は「、」「,」「・」「/」で区切り、1つずつ所在地（空白を除いた address_raw）に含むかを見る（placePart）：
 *   都道府県名と、最初の数字から後ろ（番地など）を外す（例「熊本県八代市岡町小路５７３」→「八代市岡町小路」）。2文字未満は使わない。
 *   ⚠️ 都道府県だけの指定（「鹿児島県」）はその県の物件（pref）にする。
 * ⚠️ 値は 1つ 60 文字・学校区は種類ごとに 3 つ・建設予定地は 6 つまで（それより後ろは使わない）。
 * ─────────────────────────────────────────────
 */

const MAX_SCHOOLS = 3;
const MAX_PLACES = 6;
const PREF_RE = /^(北海道|東京都|京都府|大阪府|.{2,3}県)/;

/** ⚠️ 空白では区切らない（「鹿児島県 鹿児島市」を県まるごとにしないため） */
const list = (v: unknown, max: number): string[] => (typeof v === 'string' ? v : '')
  .split(/[,、，・/／]+/).map((s) => s.trim().slice(0, 60)).filter((s) => s !== '').slice(0, max);

/** 顧客が入れた学校名を、物件の学校区の名前の形にそろえる。'' は使わない */
export const schoolName = (raw: string, kind: 'elementary' | 'junior'): string => {
  const s = raw.normalize('NFKC').replace(/[(（][^)）]*[)）]/g, '').replace(/\s+/g, '').replace(/^.*?[都道府県市区町村]立/, '');
  if (s === '') return '';
  if (s.endsWith('学校')) return s;
  if (kind === 'elementary') return s.endsWith('小') ? `${s}学校` : `${s}小学校`;
  return s.endsWith('中') ? `${s}学校` : `${s}中学校`;
};

/** 建設予定地の1つを、所在地に含むかを見る形にする。都道府県だけなら pref に入れる */
export const placePart = (raw: string): { text: string; pref: string } => {
  const s = raw.normalize('NFKC').replace(/\s+/g, '');
  const pref = s.match(PREF_RE)?.[1] ?? '';
  const text = s.slice(pref.length).replace(/[0-9].*$/, '').replace(/[-ー－の丁目番地号]+$/, '');
  return text.length >= 2 ? { text, pref: '' } : { text: '', pref: text === '' ? pref : '' };
};

/** 建設予定地の中の市区町村（「八代市岡町」→「八代市」、「菊池郡大津町」→「菊池郡大津町」） */
const cityOf = (text: string): string => text.match(/^(.+?郡.+?[町村]|.+?市)/)?.[1] ?? '';

const like = (s: string): string => `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export type WishMatch = { cond: string; params: SqlParam[]; scoreSql: string; scoreParams: SqlParam[] };

/** 希望の条件。どれも無ければ null。a は表の別名 */
export const wishMatch = (p: Record<string, unknown>, a: string): WishMatch | null => {
  const elementary = [...new Set(list(p.wishElementary, MAX_SCHOOLS).map((s) => schoolName(s, 'elementary')).filter((s) => s !== ''))];
  const junior = [...new Set(list(p.wishJunior, MAX_SCHOOLS).map((s) => schoolName(s, 'junior')).filter((s) => s !== ''))];
  const parts = list(p.wishPlace, MAX_PLACES).map(placePart);
  const texts = [...new Set(parts.map((x) => x.text).filter((s) => s !== ''))];
  const prefs = [...new Set(parts.map((x) => x.pref).filter((s) => s !== ''))];
  if (elementary.length + junior.length + texts.length + prefs.length === 0) return null;

  const addr = `REPLACE(${a}.address_raw, ' ', '')`;
  // 学校区（市区町村が読めたらその中だけ）
  const schoolConds: string[] = [];
  const schoolParams: SqlParam[] = [];
  if (elementary.length > 0) { schoolConds.push(`${a}.elementary_school IN (${elementary.map(() => '?').join(', ')})`); schoolParams.push(...elementary); }
  if (junior.length > 0) { schoolConds.push(`${a}.junior_high_school IN (${junior.map(() => '?').join(', ')})`); schoolParams.push(...junior); }
  let school = schoolConds.length > 0 ? `(${schoolConds.join(' OR ')})` : '';
  const cities = [...new Set(texts.map(cityOf).filter((s) => s !== ''))];
  if (school && cities.length > 0) {
    school = `(${school} AND (${cities.map(() => `${addr} LIKE ?`).join(' OR ')}))`;
    schoolParams.push(...cities.map(like));
  }
  // 建設予定地
  const placeConds = [...texts.map(() => `${addr} LIKE ?`), ...prefs.map(() => `${a}.pref = ?`)];
  const placeParams: SqlParam[] = [...texts.map(like), ...prefs];
  const place = placeConds.length > 0 ? `(${placeConds.join(' OR ')})` : '';

  const both = [school, place].filter((s) => s !== '');
  return {
    cond: `(${both.join(' OR ')})`,
    params: [...(school ? schoolParams : []), ...(place ? placeParams : [])],
    scoreSql: both.map((s) => `(CASE WHEN ${s} THEN 1 ELSE 0 END)`).join(' + '),
    scoreParams: [...(school ? schoolParams : []), ...(place ? placeParams : [])],
  };
};
```

### frontend/src/shared/estate/EstateWishSearch.tsx（新規）
```tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePagedList } from '../hooks/usePagedList';
import { useColumnVisibility } from '../hooks/useColumnVisibility';
import ColumnToggle from '../ui/ColumnToggle';
import EstateTable, { ESTATE_COLUMNS, ESTATE_FIRST_DIR, estateNoFallback, type EstateColumnKey, type EstateSortKey } from './EstateTable';
import type { EstateListRow } from './estateTypes';

/**
 * 顧客の希望に合う土地の表（v2.2.376 新規。顧客の編集 information/InformationEdit.tsx の「土地検索」で出す）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ ② の GET estate_list に wishElementary・wishJunior・wishPlace を付けて読む（backend-express/src/features/estateDb/wish.ts）。
 *   希望の学校区・建設予定地の **どれか** に合う販売中の土地。両方に合う物件が先。meta=off（KPI・選択肢は要らない）。
 * ⚠️ 30件ずつ読み、表の枠を下までスクロールすると次の30件（shared/hooks/usePagedList）。
 * ⚠️ 表は土地情報と同じ部品（EstateTable）。顧客の編集のモーダルは xl（幅 約1140px）なので、はじめは 物件・サイト・所在地・価格・坪数・坪単価・学校区 だけ出す
 *   （交通・建ぺい／容積・掲載会社・ほかに掲載は「表示する項目」で出せる。人ごとに残す user_state 'columns.estateWish'）。
 *   選ぶ欄（まとめて開く）と履歴は出さない（モーダルの上にモーダルを重ねないため）。物件名を押すとポータルのページが開く。
 * ⚠️ 出したら表の見出しまでスクロールしてフォーカスする。条件を変えて探し直すときは、呼ぶ側が key を変えて作り直す。
 * ⚠️ CSS は接頭辞 ews_（表の中は EstateTable の edb_）。
 * ─────────────────────────────────────────────
 */
export type EstateWish = { elementary: string[]; junior: string[]; place: string };

/** はじめは隠す列（xl のモーダルに収めるため） */
const HIDDEN_FIRST: EstateColumnKey[] = ['access', 'ratio', 'company', 'others'];
const WISH_COLUMNS = ESTATE_COLUMNS.filter((c) => c.key !== 'history').map((c) => (HIDDEN_FIRST.includes(c.key) ? { ...c, hidden: true } : c));
/** 表の枠の高さ（px） */
const TABLE_HEIGHT = 420;

const CSS = `
.ews_wrap { margin-top: 14px; padding: 12px 14px; background: #fff; border: 1px solid #bfdbfe; border-radius: 10px; font-size: 13px; color: #1f2937; outline: none; scroll-margin-top: 12px; }
.ews_head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 6px; }
.ews_title { font-size: 14px; font-weight: 700; letter-spacing: 1px; }
.ews_count { font-size: 12px; color: #4b5563; }
.ews_close { margin-left: auto; }
.ews_cond { font-size: 11.5px; color: #374151; background: #eff6ff; border-radius: 8px; padding: 6px 10px; margin-bottom: 8px; }
.ews_cond b { margin-right: 4px; }
.ews_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; margin-bottom: 8px; }
.ews_note { font-size: 11px; color: #92400e; line-height: 1.7; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 6px 10px; margin-top: 8px; }
`;

type Props = { wish: EstateWish; onClose: () => void };

const EstateWishSearch: React.FC<Props> = ({ wish, onClose }) => {
    const sectionRef = useRef<HTMLElement>(null);
    const tableWrapRef = useRef<HTMLDivElement>(null);
    const columns = useColumnVisibility(WISH_COLUMNS, 'columns.estateWish');
    const [sort, setSort] = useState<{ sort: EstateSortKey; dir: 'asc' | 'desc' }>({ sort: 'lastSeen', dir: 'desc' });
    const params = useMemo(() => ({
        wishElementary: wish.elementary.join(','), wishJunior: wish.junior.join(','), wishPlace: wish.place, meta: 'off', sort: sort.sort, dir: sort.dir,
    }), [wish, sort]);
    const { rows, total, loading, error, onScroll } = usePagedList<EstateListRow>({
        request: 'estate_list', params, scrollRef: tableWrapRef, fallback: estateNoFallback,
    });

    useEffect(() => {
        sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        sectionRef.current?.focus({ preventScroll: true });
    }, []);

    const toggleSort = (key: EstateSortKey) =>
        setSort((s) => (s.sort === key ? { sort: key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { sort: key, dir: ESTATE_FIRST_DIR[key] }));
    const mark = (key: EstateSortKey) => (sort.sort === key ? (sort.dir === 'asc' ? '▲' : '▼') : '');
    const schools = [...wish.elementary.map((s) => `小 ${s}`), ...wish.junior.map((s) => `中 ${s}`)];

    return (
        <section ref={sectionRef} className="ews_wrap" tabIndex={-1} aria-label="希望に合う土地" data-testid="estate-wish-search">
            <style>{CSS}</style>
            <div className="ews_head">
                <span className="ews_title"><i className="fa-solid fa-map-location-dot me-1" aria-hidden="true" />希望に合う土地</span>
                {!loading && error === '' && <span className="ews_count"><b>{total.toLocaleString()}</b> 件（販売中・同じ土地はまとめて1件）</span>}
                <button type="button" className="btn btn-sm btn-outline-secondary ews_close" onClick={onClose}>閉じる</button>
            </div>
            <div className="ews_cond">
                {schools.length > 0 && <span className="me-3"><b>希望の学校区</b>{schools.join('・')}</span>}
                {wish.place !== '' && <span><b>建設予定地</b>{wish.place}</span>}
                <div className="text-muted">どれかに合う販売中の土地です（学校区と建設予定地の両方に合う物件が先）。建設予定地から市区町村が分かるときは、学校区はその市区町村の中だけで探します。</div>
            </div>
            {error !== '' && <div className="ews_error" role="alert">{error}</div>}
            <ColumnToggle columns={WISH_COLUMNS} visible={columns.visible} onToggle={columns.toggle} onReset={columns.reset} />
            <EstateTable
                rows={rows} loading={loading} error={error} columns={columns.visibleColumns} mark={mark} onSort={toggleSort}
                wrapRef={tableWrapRef} onScroll={onScroll} height={TABLE_HEIGHT}
            />
            <div className="ews_note">
                物件名を押すとポータルのページが開きます。学校区は物件の位置から推定した目安です（正式な通学区域は各市区町村の教育委員会で確かめてください）。
                集まっているのは、社員が拡張機能でポータルの一覧を見た物件だけです。
            </div>
        </section>
    );
};

export default EstateWishSearch;
```

### frontend/src/shared/ui/SuggestInput.tsx（新規）
```tsx
import React, { useEffect, useRef, useState } from 'react';
import { useGatewayGet, type GatewayParams } from '../hooks/useGatewayGet';

/**
 * 打った言葉で ② の GET から候補を読み、下に並べて選ばせる入力欄（v2.2.376 新規。土地情報の「学校区を探す」から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 打ち終わって delay ミリ秒止まったら、request に { [param]: 言葉 } を付けて読む（minLength 文字より短いと読まない）。
 * ⚠️ 候補は toOptions で応答から取り出す。↑↓ で動かし Enter で選ぶ、Esc で閉じる。選んだら入力欄は空に戻す。
 * ⚠️ 欄の外を押したら閉じる（onBlur。候補を押す前に閉じないよう onMouseDown で選ぶ）。
 * ⚠️ CSS は接頭辞 sgi_。
 *
 * @example
 *   <SuggestInput label="学校区を探す" request="school_district_search" param="q"
 *     toOptions={(d: { schools: School[] }) => d.schools} optionKey={(s) => s.key} renderOption={(s) => s.name} onPick={pick} />
 * ─────────────────────────────────────────────
 */
const CSS = `
.sgi_wrap { position: relative; }
.sgi_label { font-size: 11px; color: #6b7280; margin-bottom: 2px; }
.sgi_list { position: absolute; z-index: 20; top: 100%; left: 0; margin: 2px 0 0; padding: 4px 0; list-style: none; background: #fff; border: 1px solid #d1d5db;
  border-radius: 8px; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12); max-height: 320px; overflow: auto; min-width: 100%; }
.sgi_item { padding: 5px 10px; font-size: 12px; cursor: pointer; white-space: nowrap; }
.sgi_item.is_active, .sgi_item:hover { background: #eff6ff; }
.sgi_msg { padding: 6px 10px; font-size: 12px; color: #9ca3af; white-space: nowrap; }
`;

type Props<T> = {
    label: string;
    placeholder?: string;
    request: string;
    /** 言葉を入れるキー（既定 q） */
    param?: string;
    /** 一緒に送る条件 */
    params?: GatewayParams;
    toOptions: (data: never) => T[];
    optionKey: (option: T) => string;
    renderOption: (option: T) => React.ReactNode;
    onPick: (option: T) => void;
    width?: number;
    minLength?: number;
    delay?: number;
};

const SuggestInput = <T,>({ label, placeholder, request, param = 'q', params, toOptions, optionKey, renderOption, onPick, width = 200, minLength = 1, delay = 300 }: Props<T>) => {
    const [text, setText] = useState('');
    const [q, setQ] = useState('');
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);
    const closeTimer = useRef<number | undefined>(undefined);

    useEffect(() => {
        const t = window.setTimeout(() => setQ(text.trim()), delay);
        return () => window.clearTimeout(t);
    }, [text, delay]);
    useEffect(() => () => window.clearTimeout(closeTimer.current), []);

    const enabled = q.length >= minLength;
    const { data, loading, error } = useGatewayGet<unknown>(request, { ...(params ?? {}), [param]: q }, { enabled });
    const options = enabled && data ? toOptions(data as never) : [];
    useEffect(() => { setActive(0); }, [q]);

    const pick = (o: T) => {
        onPick(o);
        setText('');
        setQ('');
        setOpen(false);
    };
    const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, options.length - 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
        else if (e.key === 'Enter' && open && options[active]) { e.preventDefault(); pick(options[active]); }
        else if (e.key === 'Escape') setOpen(false);
    };
    const showList = open && text.trim().length >= minLength;

    return (
        <div className="sgi_wrap" style={{ width }}>
            <style>{CSS}</style>
            <div className="sgi_label">{label}</div>
            <input type="search" className="form-control form-control-sm" value={text} placeholder={placeholder} aria-label={label}
                role="combobox" aria-expanded={showList} aria-autocomplete="list"
                onChange={(e) => { setText(e.target.value); setOpen(true); }}
                onFocus={() => setOpen(true)}
                onBlur={() => { closeTimer.current = window.setTimeout(() => setOpen(false), 150); }}
                onKeyDown={onKeyDown} />
            {showList && (
                <ul className="sgi_list" role="listbox" aria-label={`${label}の候補`}>
                    {(loading || q !== text.trim()) && options.length === 0 && <li className="sgi_msg">探しています…</li>}
                    {error !== '' && <li className="sgi_msg">{error}</li>}
                    {!loading && q === text.trim() && error === '' && options.length === 0 && <li className="sgi_msg">見つかりません</li>}
                    {options.map((o, i) => (
                        <li key={optionKey(o)} role="option" aria-selected={i === active} className={`sgi_item${i === active ? ' is_active' : ''}`}
                            onMouseDown={(e) => { e.preventDefault(); pick(o); }} onMouseEnter={() => setActive(i)}>
                            {renderOption(o)}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default SuggestInput;
```

### estate-collector/src/content/pageState.ts（新規）
```ts
/**
 * 0.5.0（v2.2.376）このページを送り終えたかの印。巡回スクリプト（portal-crawl の worker.ps1）が見て、送り終えたら次のページへ進む。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 印は <html> の data 属性：
 *   data-ec-url    印を付けたページの URL（巡回スクリプトは今の URL と同じときだけ信じる）
 *   data-ec-state  reading（読んでいる）／sending（送っている）／done（全部送れた）／error（送れなかった物件がある）／empty（物件が無い）／blocked（認証などの画面）
 *   data-ec-items  ページから読めた物件の数　data-ec-sent  ② が受け取った物件の数
 * ⚠️ 印を付けるだけ。ページを動かしたり、読みに行ったりはしない（listing.ts の決まり）。
 * ─────────────────────────────────────────────
 */
export type PageState = 'reading' | 'sending' | 'done' | 'error' | 'empty' | 'blocked';

export const setPageState = (url: string, state: PageState, items: number, sent: number): void => {
  const el = document.documentElement;
  el.dataset.ecUrl = url;
  el.dataset.ecState = state;
  el.dataset.ecItems = String(items);
  el.dataset.ecSent = String(sent);
};
```

### 差分（追加分のそのほかのファイル）
```diff
diff --git a/backend-express/src/features/estateDb/crawl.ts b/backend-express/src/features/estateDb/crawl.ts
index 2d9932a6f..7784e8f0e 100644
--- a/backend-express/src/features/estateDb/crawl.ts
+++ b/backend-express/src/features/estateDb/crawl.ts
@@ -41,7 +41,13 @@ const PREF_BY_CODE = (() => {
   return new Map(names.map((n, i) => [String(i + 1).padStart(2, '0'), n]));
 })();
 
-/** 一覧ページの URL → 一覧（ページ番号を除く）とページ番号。URL が読めなければ list_key は空 */
+/**
+ * v2.2.376 一覧の鍵に入れないクエリ：ページ番号（page）と1ページの件数（SUUMO の pc・アットホームの limit）。
+ * ⚠️ 件数を変えても同じ一覧として巡回の記録がつながるように（巡回スクリプトは SUUMO を pc=100 で開く）。
+ */
+const NOT_LIST_PARAMS = new Set(['page', 'pc', 'limit']);
+
+/** 一覧ページの URL → 一覧（ページ番号・件数を除く）とページ番号。URL が読めなければ list_key は空 */
 export const listPageOf = (pageUrl: string): { listKey: string; page: number } => {
   let url: URL;
   try {
@@ -58,7 +64,7 @@ export const listPageOf = (pageUrl: string): { listKey: string; page: number } =
   }
   const queryPage = url.searchParams.get('page');
   if (queryPage !== null && /^\d+$/.test(queryPage)) page = Number(queryPage);
-  const params = [...url.searchParams.entries()].filter(([k]) => k !== 'page').sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
+  const params = [...url.searchParams.entries()].filter(([k]) => !NOT_LIST_PARAMS.has(k)).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
   const query = params.length > 0 ? `?${new URLSearchParams(params).toString()}` : '';
   const listKey = `${url.host}${path}${query}`.slice(0, 255);
   return { listKey, page: page >= 1 && page <= MAX_PAGE ? page : 1 };
diff --git a/backend-express/src/features/estateDb/import.ts b/backend-express/src/features/estateDb/import.ts
index 02a4c7b6e..458bce096 100644
--- a/backend-express/src/features/estateDb/import.ts
+++ b/backend-express/src/features/estateDb/import.ts
@@ -215,7 +215,7 @@ export const runEstateImport = async (staff: AuthenticatedStaff, body: unknown):
   if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? '入力が正しくありません。');
   const { site, pageUrl, extVersion, parserVersion } = parsed.data;
   const lastPage = parsed.data.lastPage ?? null;
-  // v2.2.376 一覧（ページ番号を除いた URL）とページ番号。⚠️ ページ番号は拡張機能に頼らず URL から
+  // v2.2.376 一覧（ページ番号・件数の指定を除いた URL）とページ番号。⚠️ ページ番号は拡張機能に頼らず URL から
   const { listKey, page } = listPageOf(pageUrl);
 
   let rawItems: unknown;
diff --git a/backend-express/src/features/estateDb/list.ts b/backend-express/src/features/estateDb/list.ts
index f4149ad40..b5b5543fc 100644
--- a/backend-express/src/features/estateDb/list.ts
+++ b/backend-express/src/features/estateDb/list.ts
@@ -13,11 +13,14 @@
  * ⚠️ 価格は price_min（万円）、坪数は land_m2_min × 0.3025 で比べる（幅のある物件は下限で）。価格・面積が未定の物件は、その条件を付けると出ない。
  * ⚠️ 状態の既定は active（掲載中）。'all' で全部。
  * ⚠️ ② だけの表なので、① の予備（POST）は無い。
+ * ⚠️ v2.2.376 顧客の編集の「土地検索」：wishElementary・wishJunior・wishPlace（wish.ts。希望の学校区・建設予定地のどれかに合う土地）。
+ *   これがあるときは「両方に合う」を先に並べる。meta=off で KPI・選択肢を返さない（顧客の編集では使わないため）。
  * ─────────────────────────────────────────────
  */
 import type { RowDataPacket } from 'mysql2/promise';
 import { query, type SqlParam } from '../../db/pool';
 import { SITES } from './sites';
+import { wishMatch } from './wish';
 
 const TSUBO_PER_M2 = 0.3025;
 const TYPES = ['land', 'conditional', 'subdivision', 'other'] as const;
@@ -99,6 +102,8 @@ const buildConds = (p: Record<string, unknown>, a: string): { conds: string[]; p
     const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
     params.push(like, like, like, like, like, like);
   }
+  const wish = wishMatch(p, a);
+  if (wish) { conds.push(wish.cond); params.push(...wish.params); }
   return { conds, params };
 };
 
@@ -318,6 +323,8 @@ export const runEstateList = async (body: unknown) => {
   const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(num(p.limit) ?? DEFAULT_LIMIT)));
   const column = SORTS[str(p.sort)] ?? SORTS.lastSeen;
   const dir = str(p.dir) === 'asc' ? 'ASC' : 'DESC';
+  const wish = wishMatch(p, 'l');
+  const wishOrder = wish ? `${wish.scoreSql} DESC, ` : '';
 
   const [rows, [count], meta] = await Promise.all([
     query<ListRow>(
@@ -328,12 +335,12 @@ export const runEstateList = async (body: unknown) => {
               (SELECT MAX(h.created_at) FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_down') AS down_at,
               (SELECT MAX(h.created_at) FROM estate_listing_history h WHERE h.listing_id = l.id AND h.change_type = 'price_up') AS up_at
          FROM estate_listing l ${where}
-        ORDER BY ${column} IS NULL, ${column} ${dir}, l.id DESC
+        ORDER BY ${wishOrder}${column} IS NULL, ${column} ${dir}, l.id DESC
         LIMIT ${limit} OFFSET ${offset}`,
-      params,
+      [...params, ...(wish?.scoreParams ?? [])],
     ),
     query<CountRow>(`SELECT COUNT(*) AS n FROM estate_listing l ${where}`, params),
-    offset === 0 ? listMeta(p) : Promise.resolve(null),
+    offset === 0 && str(p.meta) !== 'off' ? listMeta(p) : Promise.resolve(null),
   ]);
   const siblings = await groupSiblings(rows.map((r) => r.property_group_id));
   return {
diff --git a/backend-express/src/features/marketing/adBudget.ts b/backend-express/src/features/marketing/adBudget.ts
index 1f00fef07..d20380dc7 100644
--- a/backend-express/src/features/marketing/adBudget.ts
+++ b/backend-express/src/features/marketing/adBudget.ts
@@ -15,6 +15,8 @@ import { shopSql } from '../shop/queries';
  * ─────────────────────────────────────────────
  * 引数：division（order・spec・all）・startMonth・endMonth（'YYYYMM'。marketing_quadrant と同じ）
  * 返す：店舗ごとの 消化広告費・総反響・来場・次アポ・契約（反響日起算）
+ * ⚠️ v2.2.376 昨年の同じ月（例 2026/06〜11 → 2025/06〜11）の消化広告費・契約も base で返す（画面の「基準契約単価」。必要予算はこれで出す）。
+ *   ⚠️ baseMonths は昨年の月。昨年に無かった店舗は base が 0・0（契約 0 件は基準を出せない）。
  * ⚠️ 店舗は marketing_quadrant と同じ（4半期サマリーの店舗。FH は除く）。画面は `事業:店舗` で4象限の行とつなぐ。
  * ⚠️ 数え方は店舗別（shop/ShopOrder.tsx・ShopKaeru.tsx）と同じ：
  *   消化広告費 … 販促費（budget。response_medium = 0・その事業の section）のうち budget_period が期間に入る行の budget_value の合計
@@ -36,8 +38,15 @@ export type AdBudgetShop = {
   interview: number;
   appointment: number;
   contract: number;
+  /** v2.2.376 昨年の同じ月の消化広告費・契約（反響日起算） */
+  base: { adSpend: number; contract: number };
 };
 
+type ShopCounts = Omit<AdBudgetShop, 'base'>;
+
+/** 'YYYY/MM' の1年前 */
+const lastYearMonth = (m: string): string => `${Number(m.slice(0, 4)) - 1}${m.slice(4)}`;
+
 const DIVISIONS: Record<string, InquiryDivision[]> = { order: ['order'], spec: ['spec'], all: ['order', 'spec'] };
 /** 反響日の列（shop/queries.ts の register と同じ列） */
 const REGISTER_COLUMN = 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99';
@@ -47,7 +56,7 @@ const str = (v: unknown): string => (v === null || v === undefined ? '' : String
 
 const shopsOfDivision = async (
   division: InquiryDivision, slashMonths: string[], shopList: { shop: string; section: string; division: string }[], sections: { name: string; division: string }[],
-): Promise<AdBudgetShop[]> => {
+): Promise<ShopCounts[]> => {
   const scopes = buildScopes(division as QsDivision, shopList, sections).filter((sc) => sc.kind === 'shop');
   const sql = shopSql(division);
   const period = periodOf(slashMonths[0], slashMonths[slashMonths.length - 1]);
@@ -77,9 +86,19 @@ export const runMarketingAdBudget = async (body: Record<string, unknown>): Promi
   const [shopRows, sectionRows] = await Promise.all([query<DynamicRow>(SHOP_SQL), query<DynamicRow>(SECTION_SQL)]);
   const shopList = shopRows.map((r) => ({ shop: str(r.shop), section: str(r.section), division: str(r.division) }));
   const sections = sectionRows.map((r) => ({ name: str(r.name), division: str(r.division) }));
-  const lists = await Promise.all(divisions.map((d) => shopsOfDivision(d, slashMonths, shopList, sections)));
+  const baseMonths = slashMonths.map(lastYearMonth);
+  const [lists, baseLists] = await Promise.all([
+    Promise.all(divisions.map((d) => shopsOfDivision(d, slashMonths, shopList, sections))),
+    Promise.all(divisions.map((d) => shopsOfDivision(d, baseMonths, shopList, sections))),
+  ]);
+  const baseById = new Map(baseLists.flat().map((s) => [`${s.division}:${s.shop}`, s]));
+  const shops: AdBudgetShop[] = lists.flat().map((s) => {
+    const b = baseById.get(`${s.division}:${s.shop}`);
+    return { ...s, base: { adSpend: b?.adSpend ?? 0, contract: b?.contract ?? 0 } };
+  });
+  const dash = (m: string) => m.replace('/', '-');
   return {
     httpStatus: 200,
-    body: { status: 'ok', division: str(body.division), months: slashMonths.map((m) => m.replace('/', '-')), shops: lists.flat() },
+    body: { status: 'ok', division: str(body.division), months: slashMonths.map(dash), baseMonths: baseMonths.map(dash), shops },
   };
 };
diff --git a/backend-express/src/features/schoolDistrict/api.ts b/backend-express/src/features/schoolDistrict/api.ts
index d6b3057ad..85f36944a 100644
--- a/backend-express/src/features/schoolDistrict/api.ts
+++ b/backend-express/src/features/schoolDistrict/api.ts
@@ -4,6 +4,7 @@
  * ─────────────────────────────────────────────
  *   school_district_lookup  所在地（address）か経緯度（lat・lng）から小学校区・中学校区を引く
  *   school_district_shape   1つの学校区の範囲（地図に描く用。kind・key）
+ *   school_district_search  v2.2.376 学校名の一部（q）から学校区を探す（土地情報の「学校区を探す」。市区町村を選ばずに九州全体から）
  *
  * ⚠️ 所在地は国土地理院の住所検索で経緯度にする（estateDb/geocode.ts の lookupAddress。控え estate_geocode を先に見る）。
  *   ⚠️ 控えに書くのは、町名の後ろに数字の無い所在地（町まで）だけ。数字のある所在地は geocode.ts の丁目・番地の控え（町より細かく当たらなければ緯度が空）
@@ -121,3 +122,37 @@ export const runSchoolDistrictShape = async (body: unknown) => {
     },
   };
 };
+
+interface SearchRow extends RowDataPacket { kind: string; district_key: string; school_name: string; city_name: string; n: number | string }
+
+/** v2.2.376 学校区を探すときに返す数 */
+const SEARCH_LIMIT = 20;
+
+/**
+ * v2.2.376 学校名の一部から学校区を探す。販売中の物件が多い順・名前順に最大 SEARCH_LIMIT 件。
+ * ⚠️ count は、その学校区の販売中の物件の数（同じ土地をまとめない掲載の数）。
+ * @example GET ?request=school_district_search&q=西谷山
+ */
+export const runSchoolDistrictSearch = async (body: unknown) => {
+  const p = (body ?? {}) as Record<string, unknown>;
+  const q = str(p.q, 30).normalize('NFKC').replace(/\s+/g, '');
+  if (q === '') return { httpStatus: 200, body: { status: 'ok', schools: [] } };
+  const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
+  const rows = await query<SearchRow>(
+    `SELECT s.kind, s.district_key, s.school_name, s.city_name,
+            (SELECT COUNT(*) FROM estate_listing l
+              WHERE l.status = 'active' AND (CASE WHEN s.kind = 'elementary' THEN l.elementary_school_key ELSE l.junior_high_school_key END) = s.district_key) AS n
+       FROM school_district s
+      WHERE s.school_name LIKE ?
+      ORDER BY n DESC, s.school_name, s.city_name
+      LIMIT ${SEARCH_LIMIT}`,
+    [like],
+  );
+  return {
+    httpStatus: 200,
+    body: {
+      status: 'ok',
+      schools: rows.map((r) => ({ kind: r.kind, key: r.district_key, name: r.school_name, cityName: r.city_name, count: Number(r.n) })),
+    },
+  };
+};
diff --git a/backend-express/src/features/userState.ts b/backend-express/src/features/userState.ts
index 0647ea7a4..b50506643 100644
--- a/backend-express/src/features/userState.ts
+++ b/backend-express/src/features/userState.ts
@@ -20,6 +20,7 @@ export const USER_STATE_KEYS = [
   'menu.collapsed', // 左のメニューをアイコンだけにしているか（true / false）
   'menu.width', // 左のメニューの幅（px）
   'columns.estate', // v2.2.367 土地情報の表に出す列（{ 列のキー: 出すか }。書いていない列ははじめの形）
+  'columns.estateWish', // v2.2.376 顧客の編集の土地検索の表に出す列（同じ形）
 ];
 const MAX_BYTES = 16 * 1024;
 
diff --git a/backend-express/src/gateway/registry.ts b/backend-express/src/gateway/registry.ts
index f0aa25bde..7e5582e9f 100644
--- a/backend-express/src/gateway/registry.ts
+++ b/backend-express/src/gateway/registry.ts
@@ -81,7 +81,7 @@ import { runEstateImport } from '../features/estateDb/import';
 import { runEstateImportStatus, runEstateReportError } from '../features/estateDb/status';
 import { runEstateCrawlStatus } from '../features/estateDb/crawl';
 import { runEstateList, runEstateMapPoints, runEstatePriceHistory } from '../features/estateDb/list';
-import { runSchoolDistrictLookup, runSchoolDistrictShape } from '../features/schoolDistrict/api';
+import { runSchoolDistrictLookup, runSchoolDistrictSearch, runSchoolDistrictShape } from '../features/schoolDistrict/api';
 import { runEstatePatrolList, runEstatePatrolSave } from '../features/estateDb/patrol';
 import { runLandImport } from '../features/landAcquisition/importLegacy';
 import {
@@ -4650,6 +4650,17 @@ register({
     return result.body;
   },
 });
+register({
+  request: 'school_district_search',
+  summary: '学校区: 学校名の一部（q）から学校区を探す（v2.2.376。土地情報の「学校区を探す」。販売中の物件の数つき・最大20件）',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'staff',
+  handler: async (ctx) => {
+    const result = await runSchoolDistrictSearch(ctx.body);
+    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
+    return result.body;
+  },
+});
 register({
   request: 'school_district_shape',
   summary: '学校区: 1つの学校区の範囲（kind・key。地図に描く用）',
diff --git a/backend/src/core/db.php b/backend/src/core/db.php
index f9f360d4f..76a7a6fc2 100644
--- a/backend/src/core/db.php
+++ b/backend/src/core/db.php
@@ -86,7 +86,7 @@ const GET_ALLOWED_REQUESTS = [
     // ⚠️ v2.2.366 土地情報DB の巡回リスト（② 専用。直す estate_patrol_save は POST なのでここには入れない）
     'estate_patrol_list',
     // ⚠️ v2.2.374 学校区（② 専用・ログインしていれば誰でも。所在地・経緯度から学校区／1つの学校区の範囲）
-    'school_district_lookup', 'school_district_shape',
+    'school_district_lookup', 'school_district_shape', 'school_district_search',
     // ⚠️ v2.2.376 土地情報DB の巡回の状況（② 専用・ログインしていれば誰でも）
     'estate_crawl_status',
 ];
diff --git a/backend/src/core/express_proxy.php b/backend/src/core/express_proxy.php
index 5642767a0..14d828179 100644
--- a/backend/src/core/express_proxy.php
+++ b/backend/src/core/express_proxy.php
@@ -931,7 +931,7 @@ function expressProxyRequests(): array
         // ⚠️ 2026-12-09（v2.2.366）。土地情報DB の巡回リスト（GET・ログインした人／POST・Master）。⚠️ ② だけ
         'estate_patrol_list', 'estate_patrol_save',
         // ⚠️ 2026-12-10（v2.2.374）。学校区（GET・ログインした人。所在地・経緯度から学校区／1つの学校区の範囲）。⚠️ ② だけ
-        'school_district_lookup', 'school_district_shape',
+        'school_district_lookup', 'school_district_shape', 'school_district_search',
         // ⚠️ 2026-12-10（v2.2.376）。土地情報DB の巡回の状況（GET・ログインした人）。⚠️ ② だけ
         'estate_crawl_status',
     ];
@@ -1395,7 +1395,7 @@ function expressProxyExclusive(): array
         // ⚠️ 2026-12-09（v2.2.366）。土地情報DB の巡回リスト（GET・ログインした人／POST・Master）。⚠️ ② だけ
         'estate_patrol_list', 'estate_patrol_save',
         // ⚠️ 2026-12-10（v2.2.374）。学校区（GET・ログインした人。所在地・経緯度から学校区／1つの学校区の範囲）。⚠️ ② だけ
-        'school_district_lookup', 'school_district_shape',
+        'school_district_lookup', 'school_district_shape', 'school_district_search',
         // ⚠️ 2026-12-10（v2.2.376）。土地情報DB の巡回の状況（GET・ログインした人）。⚠️ ② だけ
         'estate_crawl_status',
     ];
diff --git a/estate-collector/src/content/listing.ts b/estate-collector/src/content/listing.ts
index 9d9347391..c9236626a 100644
--- a/estate-collector/src/content/listing.ts
+++ b/estate-collector/src/content/listing.ts
@@ -2,6 +2,7 @@
  * ポータルの一覧ページでだけ動く（manifest の matches で絞る）。表示中のページの DOM を読み、background へ渡す。
  * v2.2.364 ② の応答（物件ごとの new／updated／same）で、各物件に目印を重ねる（marks.ts）。
  * v2.2.376 ページ送りから読んだ最後のページ番号（lastPage）も一緒に送る（② が巡回の終わりを確かめる）。
+ * 0.5.0（v2.2.376）送り終えたかの印を <html> に付ける（pageState.ts。巡回スクリプトが見て次のページへ進む）。
  *
  * ⚠️ 絶対に守ること：ページを移動しない・裏で読みに行かない（fetch／XHR／iframe）・自動で再読み込みしない。
  *   ここでするのは「人が開いたページを読む」ことと、目印の見た目を足すことだけ。送るのは background（自社の API だけ）。
@@ -10,6 +11,7 @@ import { parserFor } from '../parsers';
 import { checkHealth } from '../shared/health';
 import type { ItemResult, Message } from '../shared/types';
 import { applyMarks } from './marks';
+import { setPageState } from './pageState';
 
 /** DOM が描き直されてから読むまで待つ時間。写真のスライドなどで描き直しが止まらなくても MAX_WAIT_MS で読む */
 const SETTLE_MS = 1500;
@@ -25,6 +27,14 @@ if (parser) {
   let timer: number | undefined;
   let firstChangeAt = 0;
   let lastHealth = '';
+  /** このページで送っている途中の数・送れなかった物件があるか・② が受け取った物件の数 */
+  let pending = 0;
+  let failed = false;
+  let accepted = 0;
+  let itemCount = 0;
+
+  /** 送り終えたかの印を付け直す（⚠️ 送っている途中があれば sending、全部返ってきたら done／error） */
+  const markState = () => setPageState(pageUrl, pending > 0 ? 'sending' : failed ? 'error' : 'done', itemCount, accepted);
 
   const send = <T = unknown>(message: Message): Promise<T | undefined> =>
     chrome.runtime.sendMessage(message).catch(() => undefined); // 拡張機能を入れ直した直後など。次に読んだときにまた送る
@@ -35,6 +45,9 @@ if (parser) {
       pageUrl = location.href;
       sent = new Set();
       results = new Map();
+      pending = 0;
+      failed = false;
+      accepted = 0;
     }
     firstChangeAt = 0;
     const result = parser.parse(document);
@@ -49,16 +62,25 @@ if (parser) {
       });
     }
     applyMarks(result.marks, results);
+    itemCount = result.items.length;
+    if (result.blockedReason) { setPageState(pageUrl, 'blocked', 0, 0); return; }
+    if (itemCount === 0 && sent.size === 0) { setPageState(pageUrl, 'empty', 0, 0); return; }
 
     const fresh = result.items.filter((i) => !sent.has(i.siteListingId));
-    if (fresh.length === 0) return;
+    if (fresh.length === 0) { markState(); return; }
     fresh.forEach((i) => sent.add(i.siteListingId));
     const forUrl = pageUrl;
+    pending += 1;
+    markState();
     void send<{ items: ItemResult[] | null }>({
       type: 'import', site: parser.site, pageUrl, parserVersion: parser.parserVersion, items: fresh, lastPage: result.lastPage ?? null,
     })
       .then((response) => {
-        if (!response?.items || forUrl !== pageUrl) return;
+        if (forUrl !== pageUrl) return;
+        pending -= 1;
+        if (!response?.items) { failed = true; markState(); return; }
+        accepted += response.items.length;
+        markState();
         response.items.forEach((r) => results.set(r.id, r));
         applyMarks(parser.parse(document).marks, results);
       });
diff --git a/estate-collector/static/manifest.json b/estate-collector/static/manifest.json
index 160905d3b..4d039d046 100644
--- a/estate-collector/static/manifest.json
+++ b/estate-collector/static/manifest.json
@@ -1,7 +1,7 @@
 {
   "manifest_version": 3,
   "name": "土地情報DB 取り込み",
-  "version": "0.4.0",
+  "version": "0.5.0",
   "description": "社員が開いたポータル（アットホーム・SUUMO・HOME'S）の土地の一覧ページに表示されている物件を、社内の Dashboard（土地情報DB）へ送ります。自動では動きません。",
   "permissions": ["storage"],
   "host_permissions": [
diff --git a/frontend/src/components/estate/Estate.tsx b/frontend/src/components/estate/Estate.tsx
index 4920803b7..fd573a178 100644
--- a/frontend/src/components/estate/Estate.tsx
+++ b/frontend/src/components/estate/Estate.tsx
@@ -3,18 +3,19 @@ import { usePagedList } from '../../shared/hooks/usePagedList';
 import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
 import { useColumnVisibility } from '../../shared/hooks/useColumnVisibility';
 import ColumnToggle from '../../shared/ui/ColumnToggle';
+import SuggestInput from '../../shared/ui/SuggestInput';
 import { openTabs } from '../../shared/browser/openTabs';
 import { useListUrlSync } from '../database/listUrl';
 import EstateCrawlStatus from './EstateCrawlStatus';
 import EstateHistoryModal from './EstateHistoryModal';
 import EstateMap from './EstateMap';
-import EstateTable, { ESTATE_COLUMNS, toPick, type EstateSortKey } from './EstateTable';
-import PortalBadge from './PortalBadge';
+import EstateTable, { ESTATE_COLUMNS, ESTATE_FIRST_DIR, estateNoFallback, toPick, type EstateSortKey } from '../../shared/estate/EstateTable';
+import PortalBadge from '../../shared/estate/PortalBadge';
 import {
     EMPTY_FILTER, FILTER_KEYS, RECENT_LABEL, SCHOOL_KIND_LABEL, SITE_LABEL, TYPE_LABEL,
     type EstateFilter, type EstateListMeta, type EstateListRow, type EstatePick, type EstatePoints, type EstateSite, type EstateViewport,
-    type SchoolKind, type SchoolShape,
-} from './estateTypes';
+    type SchoolHit, type SchoolKind, type SchoolShape,
+} from '../../shared/estate/estateTypes';
 
 /**
  * 土地情報（v2.2.365 新規「土地情報DB」。v2.2.367 で components/estate/ に移して作り替え）。左のメニュー「土地情報」→「土地情報」（ページ '/estate'。header/headerScreens.tsx）。
@@ -34,6 +35,7 @@ import {
  * ⚠️ 条件を変えたら、地図は条件に合う物件の範囲に合わせて動く（fitFrom）。
  * ⚠️ 既定で同じ土地（名寄せ）を1行にまとめ、いちばん安い掲載を出す（「同じ土地をまとめる」を外すと group=off で掲載ごと）。
  * ⚠️ v2.2.374 学校区（小学校区・中学校区）で絞る。選択肢は市区町村を選んだときだけ（② が件数つきで返す）。市区町村を変えたら学校区の選択は外す。
+ *   ⚠️ v2.2.376 「学校区を探す」（shared/ui/SuggestInput。② school_district_search）で、市区町村を選ばずに学校名から選べる。選ぶと市区町村の選択は外す。
  *   ⚠️ 地図では、選んだ学校区の範囲を描く（② school_district_shape）。⚠️ 出典（国土数値情報）と「目安」の注意を下の枠に出す。
  * ⚠️ 見た目は GoogleReview.tsx・EstateImportStatus.tsx に合わせる（接頭辞 edb_）。⚠️ 閉じるボタンは無い（ページ）。
  * ─────────────────────────────────────────────
@@ -41,14 +43,10 @@ import {
 type View = 'table' | 'map';
 const DEFAULT_SORT: { sort: EstateSortKey; dir: 'asc' | 'desc' } = { sort: 'lastSeen', dir: 'desc' };
 const SORT_KEYS: EstateSortKey[] = ['lastSeen', 'firstSeen', 'price', 'tsubo', 'tsuboPrice'];
-/** 並べ替えの最初の向き（価格・坪単価は安い順から） */
-const FIRST_DIR: Record<EstateSortKey, 'asc' | 'desc'> = { lastSeen: 'desc', firstSeen: 'desc', price: 'asc', tsubo: 'desc', tsuboPrice: 'asc' };
 /** まとめて開くときに一度に開く数・確かめる数 */
 const OPEN_MAX = 20;
 const OPEN_CONFIRM = 10;
 
-const noFallback = async (): Promise<never> => { throw new Error('estate_list は ② だけ（予備なし）'); };
-
 const CSS = `
 .edb_wrap { font-size: 13px; color: #1f2937; height: 100%; display: flex; flex-direction: column; padding: 12px 40px 20px; box-sizing: border-box; overflow: auto; }
 .edb_inner { width: 100%; max-width: 1600px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; flex: 1 0 auto; }
@@ -70,35 +68,12 @@ const CSS = `
 .edb_count { font-size: 12px; color: #4b5563; margin-left: 8px; }
 .edb_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; }
 .edb_caution { font-size: 11px; color: #92400e; line-height: 1.8; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 8px 12px; }
-/* ⚠️ v2.2.369 表は残りの高さいっぱい（以前は max-height: calc(100vh - 330px) の決め打ちで、外枠のスクロールと重なっていた）。低い画面では 260px を下限にし、外枠（.edb_wrap）がスクロールする。
-   ⚠️ position: relative は、行の中の読み上げ用の文字（visually-hidden。position: absolute）を表の枠の中に閉じ込めるため（無いと画面全体が 1000px 以上伸びていた） */
-.edb_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; flex: 1 1 0; min-height: 260px; position: relative; }
-.edb_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
-.edb_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 9px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
-.edb_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
-.edb_row:hover > .edb_td { background: #f8fafc; }
-.edb_num { white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; }
-.edb_title { font-weight: 700; color: #1d4ed8; overflow-wrap: anywhere; }
-.edb_sub { font-size: 11px; color: #9ca3af; overflow-wrap: anywhere; }
-.edb_pill { display: inline-block; border-radius: 999px; font-size: 10.5px; font-weight: 700; padding: 0 7px; margin-right: 4px; white-space: nowrap; }
-.edb_pill.is_new { background: #fee2e2; color: #991b1b; }
-.edb_pill.is_down { background: #ffedd5; color: #9a3412; }
-.edb_pill.is_up { background: #e0e7ff; color: #3730a3; }
-.edb_pill.is_check { background: #fef3c7; color: #92400e; }
-.edb_seen { font-size: 11px; color: #6b7280; }
-.edb_seen.is_old { color: #c0c4cc; }
-.edb_pill.is_type { background: #f1f5f9; color: #334155; }
-.edb_link { border: none; background: none; padding: 0; color: #1d4ed8; cursor: pointer; font: inherit; white-space: nowrap; }
-.edb_link:hover { text-decoration: underline; }
-.edb_empty { text-align: center; color: #9ca3af; padding: 32px 0; }
-.edb_others { font-size: 11px; color: #6b7280; margin-top: 2px; }
-.edb_others a { color: #1d4ed8; margin-right: 8px; white-space: nowrap; display: inline-flex; align-items: center; gap: 3px; }
 .edb_picks { display: flex; align-items: center; gap: 8px 12px; flex-wrap: wrap; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 8px 14px; font-size: 12px; }
 .edb_picks_count { display: inline-flex; align-items: center; gap: 4px; }
-.edb_pick_td { width: 34px; text-align: center; }
-.edb_row.is_picked > .edb_td { background: #eff6ff; }
+.edb_kind { display: inline-block; width: 18px; text-align: center; border-radius: 4px; font-size: 10.5px; font-weight: 700; margin-right: 6px; color: #fff; }
+.edb_kind.is_elementary { background: #16a34a; }
+.edb_kind.is_junior { background: #2563eb; }
 .edb_check { display: flex; align-items: center; gap: 5px; font-size: 12px; color: #374151; height: 31px; cursor: pointer; }
-.edb_school { font-size: 11.5px; white-space: nowrap; }
 @media (max-width: 900px) { .edb_wrap { padding: 12px 16px 16px; } }
 `;
 
@@ -139,7 +114,7 @@ const Estate = () => {
 
     const tableWrapRef = useRef<HTMLDivElement>(null);
     const { rows, total, meta, loading, error, onScroll } = usePagedList<EstateListRow>({
-        request: 'estate_list', params: listParams, scrollRef: tableWrapRef, fallback: noFallback, scrollEnabled: view === 'table',
+        request: 'estate_list', params: listParams, scrollRef: tableWrapRef, fallback: estateNoFallback, scrollEnabled: view === 'table',
     });
     const info = meta.kpi ? (meta as unknown as EstateListMeta) : null;
     const mapParams = useMemo(() => ({ ...filterParams, ...(viewport ?? {}) }), [filterParams, viewport]);
@@ -221,7 +196,7 @@ const Estate = () => {
         setCond(next);
     };
     const toggleSort = (key: EstateSortKey) =>
-        setSort((s) => (s.sort === key ? { sort: key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { sort: key, dir: FIRST_DIR[key] }));
+        setSort((s) => (s.sort === key ? { sort: key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { sort: key, dir: ESTATE_FIRST_DIR[key] }));
     const mark = (key: EstateSortKey) => (sort.sort === key ? (sort.dir === 'asc' ? '▲' : '▼') : '');
 
     const kpi = (label: string, value: number, tone: string, patch: Partial<EstateFilter>) => (
@@ -283,6 +258,19 @@ const Estate = () => {
 
                 <div className="edb_bar">
                     {select('site', 'サイト', Object.entries(SITE_LABEL), 130)}
+                    {/* v2.2.376 学校名の一部から九州全体の学校区を探す（市区町村を選ばずに）。選ぶと市区町村の選択を外して、その学校区で絞る */}
+                    <SuggestInput<SchoolHit>
+                        label="学校区を探す" placeholder="学校名の一部" request="school_district_search" width={170}
+                        toOptions={(d: { schools: SchoolHit[] }) => d.schools}
+                        optionKey={(s) => `${s.kind}:${s.key}`}
+                        renderOption={(s) => (
+                            <>
+                                <span className={`edb_kind is_${s.kind}`}>{s.kind === 'elementary' ? '小' : '中'}</span>
+                                {s.name}<span className="edb_note ms-2">{s.cityName}・販売中 {s.count.toLocaleString()} 件</span>
+                            </>
+                        )}
+                        onPick={(s) => apply({ city: '', elementary: s.kind === 'elementary' ? s.key : '', junior: s.kind === 'junior' ? s.key : '' })}
+                    />
                     <div>
                         <div className="edb_label">市区町村</div>
                         {/* ⚠️ v2.2.374 市区町村を変えたら学校区の選択は外す（ほかの市の学校区のまま0件にならないように） */}
diff --git a/frontend/src/components/estate/EstateCrawlStatus.tsx b/frontend/src/components/estate/EstateCrawlStatus.tsx
index 9650b14e7..621f7720f 100644
--- a/frontend/src/components/estate/EstateCrawlStatus.tsx
+++ b/frontend/src/components/estate/EstateCrawlStatus.tsx
@@ -1,8 +1,8 @@
 import React, { useState } from 'react';
 import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
 import { monthDayTime } from '../../shared/format/jstDate';
-import PortalBadge from './PortalBadge';
-import { siteLabel, type EstateCrawlStatus as CrawlStatusData } from './estateTypes';
+import PortalBadge from '../../shared/estate/PortalBadge';
+import { siteLabel, type EstateCrawlStatus as CrawlStatusData } from '../../shared/estate/estateTypes';
 
 /**
  * 巡回の状況（v2.2.376 新規）。土地情報の画面の上に、一覧（ポータル×エリア）ごとに「最後に1ページ目から最後まで見た日時」を出す。
diff --git a/frontend/src/components/estate/EstateHistoryModal.tsx b/frontend/src/components/estate/EstateHistoryModal.tsx
index 907127040..4285081cf 100644
--- a/frontend/src/components/estate/EstateHistoryModal.tsx
+++ b/frontend/src/components/estate/EstateHistoryModal.tsx
@@ -2,7 +2,7 @@ import React, { useMemo } from 'react';
 import { Modal } from 'react-bootstrap';
 import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
 import DataLoading from '../../shared/ui/DataLoading';
-import { CHANGE_LABEL, FIELD_LABEL, STATUS_LABEL, manYen, siteLabel, type EstateHistory } from './estateTypes';
+import { CHANGE_LABEL, FIELD_LABEL, STATUS_LABEL, manYen, siteLabel, type EstateHistory } from '../../shared/estate/estateTypes';
 
 /**
  * 土地情報：1物件の履歴の小窓（v2.2.365）。② estate_price_history（GET）。
diff --git a/frontend/src/components/estate/EstateMap.tsx b/frontend/src/components/estate/EstateMap.tsx
index 92e7fe9e8..3e9400eea 100644
--- a/frontend/src/components/estate/EstateMap.tsx
+++ b/frontend/src/components/estate/EstateMap.tsx
@@ -5,12 +5,12 @@ import { MarkerClusterer } from '@googlemaps/markerclusterer';
 import type { Cluster, Renderer } from '@googlemaps/markerclusterer';
 import { GoogleMapContext } from '../../context/GoogleMapContext';
 import DataLoading from '../../shared/ui/DataLoading';
-import { portalBadgeEl } from './PortalBadge';
+import { portalBadgeEl } from '../../shared/estate/PortalBadge';
 import { monthDay } from '../../shared/format/jstDate';
 import {
     GEO_SOURCE_NOTE, NO_PRICE_COLOR, PRICE_BANDS, SCHOOL_KIND_LABEL, priceColor, siteLabel, spanBandOf,
     type EstateBounds, type EstatePick, type EstatePoint, type EstatePoints, type EstateViewport, type SchoolKind, type SchoolShape,
-} from './estateTypes';
+} from '../../shared/estate/estateTypes';
 
 /**
  * 土地情報の地図（v2.2.365 新規。v2.2.367 で作り替え）。⚠️ 描くだけ。点の読み込み（estate_map_points）は呼ぶ側。
diff --git a/frontend/src/components/information/InformationEdit.tsx b/frontend/src/components/information/InformationEdit.tsx
index 93484e34d..8e3530d1d 100644
--- a/frontend/src/components/information/InformationEdit.tsx
+++ b/frontend/src/components/information/InformationEdit.tsx
@@ -28,7 +28,8 @@ import TableCompetitorPdf from './TableCompetitorPdf';
 import TableShop from './TableShop';
 import TableTextarea from './TableTextarea';
 import TableCheckboxGroup from './TableCheckboxGroup';
-import SchoolDistrictField from './SchoolDistrictField';
+import SchoolDistrictField, { SCHOOL_KEYS } from './SchoolDistrictField';
+import EstateWishSearch, { type EstateWish } from '../../shared/estate/EstateWishSearch';
 import FundingPlan from './FundingPlan';
 import CustomerPageviews from './CustomerPageviews';
 import { useIsSp } from '../../utils/isSp';
@@ -211,6 +212,20 @@ const InformationEdit = ({ id, token, onClose, authority }: Props) => {
     });
     const [interviewer, setInterviewer] = useState('');
     const [familyModalShow, setFamilyMShow] = useState(false);
+    /**
+     * v2.2.376 「土地検索」で出した希望に合う土地の表（shared/estate/EstateWishSearch.tsx）。key は押すたびに変え、表を作り直す（押した時点の入力で探し直す）。
+     * ⚠️ 別のお客様を開いたら閉じる。
+     */
+    const [wishSearch, setWishSearch] = useState<{ key: number; wish: EstateWish } | null>(null);
+    const customerWish = useMemo<EstateWish>(() => {
+        const values = (keys: readonly string[]) => keys.map(k => (information[k] ?? '').trim()).filter(v => v !== '');
+        return {
+            elementary: values(SCHOOL_KEYS.elementary),
+            junior: values(SCHOOL_KEYS.juniorHigh),
+            place: (information.planned_construction_site ?? '').trim(),
+        };
+    }, [information]);
+    useEffect(() => { setWishSearch(null); }, [information.id]);
     const [sending, setSending] = useState(true);
     const [expand, setExpand] = useState<Expand>({
         interview: false,
@@ -1344,10 +1359,30 @@ const InformationEdit = ({ id, token, onClose, authority }: Props) => {
                             </Table>
                         </div>
                     </div>
+                    {wishSearch && (
+                        <div className="px-3 pb-3">
+                            <EstateWishSearch key={wishSearch.key} wish={wishSearch.wish} onClose={() => setWishSearch(null)} />
+                        </div>
+                    )}
                     <Modal.Footer className="bg-light border-top pb-3 pt-3" style={{ zoom: isSp ? 0.3 : 1 }}>
                         <div className="d-flex justify-content-end w-100 gap-2">
                             {/*
-                              ⚠️ 並びの一番左。指示どおり isSp（スマートフォン）では表示しない。
+                              ⚠️ v2.2.376 並びの一番左。希望の学校区（6つのどれか）か建設予定地が入っているときだけ出す。
+                                押した時点の入力（保存前でも）で、② の estate_list から希望に合う販売中の土地を30件ずつ読み、モーダルの下に表を出す。
+                            */}
+                            {customerWish.elementary.length + customerWish.junior.length > 0 || customerWish.place !== '' ? (
+                                <button
+                                    className="btn btn-outline-success btn-sm rounded-pill px-2 d-flex align-items-center"
+                                    style={footerButtonStyle}
+                                    title="希望の学校区・建設予定地に合う、販売中の土地を探します"
+                                    onClick={() => setWishSearch({ key: Date.now(), wish: customerWish })}
+                                >
+                                    <i className="fa-solid fa-map-location-dot me-1"></i>土地検索
+                                </button>
+                            ) : null}
+
+                            {/*
+                              ⚠️ 並びの一番左（v2.2.376 から「土地検索」の右）。指示どおり isSp（スマートフォン）では表示しない。
                                 別ウインドウで10タブ分の表を扱う画面なので、
                                 スマートフォンでは実用にならない。
                               ⚠️ ボタン自体を出さない（disabled にしない）。
diff --git a/frontend/src/components/information/SchoolDistrictField.tsx b/frontend/src/components/information/SchoolDistrictField.tsx
index 64c6c65b3..6f1c0f0c9 100644
--- a/frontend/src/components/information/SchoolDistrictField.tsx
+++ b/frontend/src/components/information/SchoolDistrictField.tsx
@@ -15,7 +15,7 @@ import { buttonStyle, inputStyle, labelStyle } from '../../utils/informationUtil
  * ─────────────────────────────────────────────
  */
 
-const SCHOOL_KEYS = {
+export const SCHOOL_KEYS = {
     elementary: ['desired_elementary_school1', 'desired_elementary_school2', 'desired_elementary_school3'],
     juniorHigh: ['desired_junior_high_school1', 'desired_junior_high_school2', 'desired_junior_high_school3'],
 } as const;
diff --git a/frontend/src/components/marketing/QuadrantTable.tsx b/frontend/src/components/marketing/QuadrantTable.tsx
index 03f3d09df..2d240adef 100644
--- a/frontend/src/components/marketing/QuadrantTable.tsx
+++ b/frontend/src/components/marketing/QuadrantTable.tsx
@@ -24,6 +24,7 @@ import { QUADRANTS, RISK_LEVELS, fmtRate, rateOf, totalOf } from './quadrantCalc
  * ⚠️ v2.2.345 危険の表だけ、店舗名の横に危険度の札、店舗の次に「危険度」の列（充足率）を出し、はじめは危険度の高い順（充足率の低い順）に並べる。
  * ⚠️ v2.2.373 表の上の「消化予算」のトグル（表ごと）。入れるたびに ② の GET `marketing_ad_budget` を読み、各行の下に2段目
  *   （消化広告費・反響日起算の各単価・必要予算・過不足。adBudget.ts）を出す。⚠️ 読み込み中は2段目のセルだけが点滅し、表は操作できる。
+ *   ⚠️ v2.2.376 必要予算は 契約目標 × 基準契約単価（昨年の同じ月の契約単価）。契約単価のセルの下に小さく基準を出す。
  *   ⚠️ 2段目は上の行と同じ列にそろえる（総反響の下＝反響単価、来場の下＝来場単価、次アポの下＝次アポ単価、契約の下＝契約単価、契約率の下＝必要予算、目標達成率の下＝過不足）。
  * ─────────────────────────────────────────────
  */
@@ -95,6 +96,9 @@ const Gap = ({ gap }: { gap: number | null }) => (gap === null
     ? <>―</>
     : <span className={gap < 0 ? 'mq_gap_short' : 'mq_gap_over'}>{gap < 0 ? '不足 ' : '余剰 '}{yen(Math.abs(gap))}</span>);
 
+/** 基準契約単価の内訳（昨年の同じ月） */
+const baseText = (v: AdBudgetView): string => `昨年の同じ時期の消化広告費 ${yen(v.base.adSpend)} ÷ 契約 ${v.base.contract.toLocaleString()} 件（反響日起算）`;
+
 /** 2段目の行（店舗の行・合計の行の下） */
 const AdRow = ({ state, isDanger, total = false }: { state: AdState; isDanger: boolean; total?: boolean }) => {
     const count = (n: number, kind: string) => `消化広告費 ÷ ${kind} ${n.toLocaleString()} 件（反響日起算）`;
@@ -111,8 +115,10 @@ const AdRow = ({ state, isDanger, total = false }: { state: AdState; isDanger: b
             <AdCell state={state} label="来場単価" value={v => yen(v.interviewUnit)} title={v => count(v.interview, '来場')} />
             <td className="mq_td mq_ad" />
             <AdCell state={state} label="次アポ単価" value={v => yen(v.appointmentUnit)} title={v => count(v.appointment, '次アポ')} />
-            <AdCell state={state} label="契約単価" value={v => yen(v.contractUnit)} title={v => count(v.contract, '契約')} className="mq_ad_key" />
-            <AdCell state={state} label="必要予算" value={v => yen(v.required)} note={v => `目標 ${v.target.toLocaleString()} 件 × 契約単価`} className="mq_ad_key" />
+            <AdCell state={state} label="契約単価" value={v => yen(v.contractUnit)} note={v => `基準（昨年）${yen(v.baseContractUnit)}`}
+                title={v => `${count(v.contract, '契約')}／基準：${baseText(v)}`} className="mq_ad_key" />
+            <AdCell state={state} label="必要予算" value={v => yen(v.required)} note={v => `目標 ${v.target.toLocaleString()} 件 × 基準契約単価`}
+                title={v => (v.baseContractUnit === null ? '昨年の同じ時期の契約が 0 件のため、基準契約単価・必要予算を出せません' : `基準：${baseText(v)}`)} className="mq_ad_key" />
             <AdCell state={state} label="過不足" value={v => <Gap gap={v.gap} />} title={() => '消化広告費 − 必要予算'} />
         </tr>
     );
@@ -203,7 +209,8 @@ const QuadrantTable: React.FC<Props> = ({ quadrant, rows, showDivision, selected
                     {ad.on && (
                         <div className="mq_ad_note">
                             下の段（消化予算）：消化広告費は店舗別広告費と同じ販促費の合計です。各単価は 消化広告費 ÷ 件数 で、件数は<b>反響日起算</b>（期間に反響があったお客様のうち、その段まで進んだ人。上の段の件数とは数え方が違います）。
-                            必要予算 ＝ 契約目標（予算）× 契約単価、過不足 ＝ 消化広告費 − 必要予算 です。
+                            基準契約単価は<b>昨年の同じ時期</b>（例 2026年6〜11月なら 2025年6〜11月）の 消化広告費 ÷ 契約 です。
+                            必要予算 ＝ 契約目標（予算）× 基準契約単価、過不足 ＝ 消化広告費 − 必要予算 です（昨年の契約が 0 件の店舗は「―」）。
                         </div>
                     )}
                 </>
diff --git a/frontend/src/components/marketing/adBudget.ts b/frontend/src/components/marketing/adBudget.ts
index 262a5e3fc..0ae8a9853 100644
--- a/frontend/src/components/marketing/adBudget.ts
+++ b/frontend/src/components/marketing/adBudget.ts
@@ -10,7 +10,8 @@ import type { MarketingDivision } from './quadrantCalc';
  *   総反響・来場・次アポ・契約 … **反響日起算**（店舗別 ShopOrder・ShopKaeru と同じ。② の kpi/inquiryBasis.ts）
  * ⚠️ 画面で出すもの：
  *   各単価   ＝ 消化広告費 ÷ 件数（shared/format/unitPrice.ts。件数 0 は null）
- *   必要予算 ＝ 契約目標 × 契約単価（契約目標は4象限の表の「予算」＝ marketing_quadrant の budget。契約単価が出ないと null）
+ *   基準契約単価 ＝ 昨年の同じ月の 消化広告費 ÷ 契約（v2.2.376。② の base。昨年の契約 0 件は null）
+ *   必要予算 ＝ 契約目標 × 基準契約単価（v2.2.376 から。契約目標は4象限の表の「予算」＝ marketing_quadrant の budget。基準が出ないと null。今期の契約単価では代わりに出さない）
  *   過不足   ＝ 消化広告費 − 必要予算（マイナス＝不足、プラス＝余剰）
  * ⚠️ 合計の行は、足した消化広告費・件数・契約目標から同じ式で出す（店舗の必要予算の足し算ではない）。
  * ─────────────────────────────────────────────
@@ -19,10 +20,12 @@ import type { MarketingDivision } from './quadrantCalc';
 export type AdBudgetShop = {
     shop: string; division: 'order' | 'spec';
     adSpend: number; register: number; interview: number; appointment: number; contract: number;
+    /** v2.2.376 昨年の同じ月の消化広告費・契約 */
+    base: { adSpend: number; contract: number };
 };
-export type AdBudgetResponse = { status: 'ok'; division: MarketingDivision; months: string[]; shops: AdBudgetShop[] };
+export type AdBudgetResponse = { status: 'ok'; division: MarketingDivision; months: string[]; baseMonths: string[]; shops: AdBudgetShop[] };
 
-export type AdBudgetCounts = Pick<AdBudgetShop, 'adSpend' | 'register' | 'interview' | 'appointment' | 'contract'>;
+export type AdBudgetCounts = Pick<AdBudgetShop, 'adSpend' | 'register' | 'interview' | 'appointment' | 'contract' | 'base'>;
 
 /** 2段目に出す数 */
 export type AdBudgetView = AdBudgetCounts & {
@@ -30,6 +33,8 @@ export type AdBudgetView = AdBudgetCounts & {
     interviewUnit: number | null;
     appointmentUnit: number | null;
     contractUnit: number | null;
+    /** v2.2.376 基準契約単価（昨年の同じ月） */
+    baseContractUnit: number | null;
     /** 契約目標（件） */
     target: number;
     required: number | null;
@@ -40,13 +45,15 @@ export const adBudgetId = (s: Pick<AdBudgetShop, 'division' | 'shop'>): string =
 
 export const adBudgetView = (c: AdBudgetCounts, target: number): AdBudgetView => {
     const contractUnit = unitPrice(c.adSpend, c.contract);
-    const required = contractUnit === null ? null : Math.round(target * contractUnit);
+    const baseContractUnit = unitPrice(c.base.adSpend, c.base.contract);
+    const required = baseContractUnit === null ? null : Math.round(target * baseContractUnit);
     return {
         ...c,
         registerUnit: unitPrice(c.adSpend, c.register),
         interviewUnit: unitPrice(c.adSpend, c.interview),
         appointmentUnit: unitPrice(c.adSpend, c.appointment),
         contractUnit,
+        baseContractUnit,
         target,
         required,
         gap: required === null ? null : c.adSpend - required,
@@ -55,6 +62,9 @@ export const adBudgetView = (c: AdBudgetCounts, target: number): AdBudgetView =>
 
 /** 店舗をまとめた数（合計の行） */
 export const sumAdBudget = (list: AdBudgetCounts[]): AdBudgetCounts => list.reduce(
-    (a, c) => ({ adSpend: a.adSpend + c.adSpend, register: a.register + c.register, interview: a.interview + c.interview, appointment: a.appointment + c.appointment, contract: a.contract + c.contract }),
-    { adSpend: 0, register: 0, interview: 0, appointment: 0, contract: 0 },
+    (a, c) => ({
+        adSpend: a.adSpend + c.adSpend, register: a.register + c.register, interview: a.interview + c.interview, appointment: a.appointment + c.appointment, contract: a.contract + c.contract,
+        base: { adSpend: a.base.adSpend + c.base.adSpend, contract: a.base.contract + c.base.contract },
+    }),
+    { adSpend: 0, register: 0, interview: 0, appointment: 0, contract: 0, base: { adSpend: 0, contract: 0 } },
 );
diff --git a/frontend/src/shared/estate/EstateTable.tsx b/frontend/src/shared/estate/EstateTable.tsx
index 2af56578c..71c188d31 100644
--- a/frontend/src/shared/estate/EstateTable.tsx
+++ b/frontend/src/shared/estate/EstateTable.tsx
@@ -1,9 +1,9 @@
 import React from 'react';
-import DataLoading from '../../shared/ui/DataLoading';
-import SortableTh from '../../shared/ui/SortableTh';
-import type { ColumnDef } from '../../shared/hooks/useColumnVisibility';
+import DataLoading from '../ui/DataLoading';
+import SortableTh from '../ui/SortableTh';
+import type { ColumnDef } from '../hooks/useColumnVisibility';
 import PortalBadge from './PortalBadge';
-import { hoursSince, monthDay } from '../../shared/format/jstDate';
+import { hoursSince, monthDay } from '../format/jstDate';
 import { SEEN_OLD_HOURS, STATUS_LABEL, TYPE_LABEL, siteLabel, type EstateListRow, type EstatePick } from './estateTypes';
 
 /**
@@ -16,7 +16,8 @@ import { SEEN_OLD_HOURS, STATUS_LABEL, TYPE_LABEL, siteLabel, type EstateListRow
  * ⚠️ v2.2.368 初めて見た日・最後に見た日の列は出さない（2026-12-09 の指示）。並びの既定（最後に見た日の新しい順）と URL の sort=lastSeen・firstSeen はそのまま使える。
  * ⚠️ v2.2.374 学校区の列（小学校区・中学校区）。② schoolDistrict/assign.ts が付けたもの。境目の近く・町の中で分かれている物件は「要確認」、
  *   町の中心で判定した物件は「町の中心」の印。
- * ⚠️ 見た目の CSS は Estate.tsx の edb_。
+ * ⚠️ v2.2.376 shared/estate/ に移した（土地情報 components/estate/Estate.tsx と顧客の編集の土地検索 shared/estate/EstateWishSearch.tsx で使う）。
+ *   見た目の CSS（接頭辞 edb_）もここで持つ（ESTATE_TABLE_CSS）。⚠️ picked などを渡さなければ選ぶ欄は出ない。履歴の列は onHistory を渡したときだけ意味がある（呼ぶ側で列を外す）。
  * ─────────────────────────────────────────────
  */
 export type EstateSortKey = 'lastSeen' | 'firstSeen' | 'price' | 'tsubo' | 'tsuboPrice';
@@ -44,6 +45,35 @@ export const ESTATE_COLUMNS: EstateColumn[] = [
     { key: 'history', label: '履歴' },
 ];
 
+export const ESTATE_TABLE_CSS = `
+/* ⚠️ v2.2.369 表は残りの高さいっぱい（以前は max-height: calc(100vh - 330px) の決め打ちで、外枠のスクロールと重なっていた）。低い画面では 260px を下限にし、外枠（土地情報の .edb_wrap）がスクロールする。⚠️ v2.2.376 height を渡すと決まった高さ（顧客の編集の土地検索）。
+   ⚠️ position: relative は、行の中の読み上げ用の文字（visually-hidden。position: absolute）を表の枠の中に閉じ込めるため（無いと画面全体が 1000px 以上伸びていた） */
+.edb_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; flex: 1 1 0; min-height: 260px; position: relative; }
+.edb_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
+.edb_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 9px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
+.edb_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
+.edb_row:hover > .edb_td { background: #f8fafc; }
+.edb_num { white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; }
+.edb_title { font-weight: 700; color: #1d4ed8; overflow-wrap: anywhere; }
+.edb_sub { font-size: 11px; color: #9ca3af; overflow-wrap: anywhere; }
+.edb_pill { display: inline-block; border-radius: 999px; font-size: 10.5px; font-weight: 700; padding: 0 7px; margin-right: 4px; white-space: nowrap; }
+.edb_pill.is_new { background: #fee2e2; color: #991b1b; }
+.edb_pill.is_down { background: #ffedd5; color: #9a3412; }
+.edb_pill.is_up { background: #e0e7ff; color: #3730a3; }
+.edb_pill.is_check { background: #fef3c7; color: #92400e; }
+.edb_seen { font-size: 11px; color: #6b7280; }
+.edb_seen.is_old { color: #c0c4cc; }
+.edb_pill.is_type { background: #f1f5f9; color: #334155; }
+.edb_link { border: none; background: none; padding: 0; color: #1d4ed8; cursor: pointer; font: inherit; white-space: nowrap; }
+.edb_link:hover { text-decoration: underline; }
+.edb_empty { text-align: center; color: #9ca3af; padding: 32px 0; }
+.edb_others { font-size: 11px; color: #6b7280; margin-top: 2px; }
+.edb_others a { color: #1d4ed8; margin-right: 8px; white-space: nowrap; display: inline-flex; align-items: center; gap: 3px; }
+.edb_pick_td { width: 34px; text-align: center; }
+.edb_row.is_picked > .edb_td { background: #eff6ff; }
+.edb_school { font-size: 11.5px; white-space: nowrap; }
+`;
+
 /** 直近7日の印（新着・値下げ・値上げ） */
 const isRecent = (s: string | null, days = 7): boolean => {
     if (!s) return false;
@@ -51,9 +81,14 @@ const isRecent = (s: string | null, days = 7): boolean => {
     return Number.isFinite(t) && Date.now() - t < days * 86400e3;
 };
 
+/** 並べ替えの最初の向き（見出しを初めて押したとき。価格・坪単価は安い順から） */
+export const ESTATE_FIRST_DIR: Record<EstateSortKey, 'asc' | 'desc'> = { lastSeen: 'desc', firstSeen: 'desc', price: 'asc', tsubo: 'desc', tsuboPrice: 'asc' };
+/** estate_list は ② だけ（① の予備は無い）。usePagedList の fallback に渡す */
+export const estateNoFallback = async (): Promise<never> => { throw new Error('estate_list は ② だけ（予備なし）'); };
+
 export const toPick = (r: EstateListRow): EstatePick => ({ id: r.id, site: r.site, url: r.url, title: r.title });
 
-const cell = (key: EstateColumnKey, r: EstateListRow, onHistory: (id: number) => void): React.ReactNode => {
+const cell = (key: EstateColumnKey, r: EstateListRow, onHistory?: (id: number) => void): React.ReactNode => {
     switch (key) {
         case 'title':
             return (
@@ -107,7 +142,7 @@ const cell = (key: EstateColumnKey, r: EstateListRow, onHistory: (id: number) =>
                     ))}
                 </div>
             );
-        case 'history': return <button type="button" className="edb_link" onClick={() => onHistory(r.id)}>履歴</button>;
+        case 'history': return onHistory ? <button type="button" className="edb_link" onClick={() => onHistory(r.id)}>履歴</button> : null;
         default: return null;
     }
 };
@@ -119,27 +154,34 @@ type Props = {
     columns: EstateColumn[];
     mark: (key: EstateSortKey) => string;
     onSort: (key: EstateSortKey) => void;
-    picked: ReadonlySet<number>;
-    onTogglePick: (p: EstatePick) => void;
+    /** 選ぶ欄（3つそろって渡したときだけ出す） */
+    picked?: ReadonlySet<number>;
+    onTogglePick?: (p: EstatePick) => void;
     /** 読み込んだ行をまとめて選ぶ（true）／外す（false） */
-    onPickRows: (rows: EstateListRow[], pick: boolean) => void;
-    onHistory: (id: number) => void;
+    onPickRows?: (rows: EstateListRow[], pick: boolean) => void;
+    onHistory?: (id: number) => void;
     wrapRef: React.RefObject<HTMLDivElement | null>;
     onScroll: () => void;
+    /** v2.2.376 表の枠の高さ（px）。無ければ残りの高さいっぱい */
+    height?: number;
 };
 
-const EstateTable: React.FC<Props> = ({ rows, loading, error, columns, mark, onSort, picked, onTogglePick, onPickRows, onHistory, wrapRef, onScroll }) => {
-    const allPicked = rows.length > 0 && rows.every((r) => picked.has(r.id));
-    const span = columns.length + 1;
+const EstateTable: React.FC<Props> = ({ rows, loading, error, columns, mark, onSort, picked, onTogglePick, onPickRows, onHistory, wrapRef, onScroll, height }) => {
+    const pick = picked && onTogglePick && onPickRows ? { picked, onTogglePick, onPickRows } : null;
+    const allPicked = pick !== null && rows.length > 0 && rows.every((r) => pick.picked.has(r.id));
+    const span = columns.length + (pick ? 1 : 0);
     return (
-        <div className="edb_table_wrap" ref={wrapRef} onScroll={onScroll}>
+        <div className="edb_table_wrap" ref={wrapRef} onScroll={onScroll} style={height ? { flex: 'none', height, minHeight: 0 } : undefined}>
+            <style>{ESTATE_TABLE_CSS}</style>
             <table className="edb_table">
                 <thead>
                     <tr>
-                        <th className="edb_th edb_pick_td">
-                            <input type="checkbox" checked={allPicked} disabled={rows.length === 0} aria-label="読み込んだ物件をすべて選ぶ"
-                                title="読み込んだ物件をすべて選ぶ／外す" onChange={() => onPickRows(rows, !allPicked)} />
-                        </th>
+                        {pick && (
+                            <th className="edb_th edb_pick_td">
+                                <input type="checkbox" checked={allPicked} disabled={rows.length === 0} aria-label="読み込んだ物件をすべて選ぶ"
+                                    title="読み込んだ物件をすべて選ぶ／外す" onChange={() => pick.onPickRows(rows, !allPicked)} />
+                            </th>
+                        )}
                         {columns.map((c) => (c.sortKey
                             ? <SortableTh key={c.key} className="edb_th" numClass={c.num ? 'edb_num' : undefined} label={c.label} mark={mark(c.sortKey)}
                                 onClick={() => c.sortKey && onSort(c.sortKey)} />
@@ -148,10 +190,12 @@ const EstateTable: React.FC<Props> = ({ rows, loading, error, columns, mark, onS
                 </thead>
                 <tbody>
                     {rows.map((r) => (
-                        <tr key={r.id} className={`edb_row${picked.has(r.id) ? ' is_picked' : ''}`}>
-                            <td className="edb_td edb_pick_td">
-                                <input type="checkbox" checked={picked.has(r.id)} aria-label={`${r.title || '物件'}を選ぶ`} onChange={() => onTogglePick(toPick(r))} />
-                            </td>
+                        <tr key={r.id} className={`edb_row${pick?.picked.has(r.id) ? ' is_picked' : ''}`}>
+                            {pick && (
+                                <td className="edb_td edb_pick_td">
+                                    <input type="checkbox" checked={pick.picked.has(r.id)} aria-label={`${r.title || '物件'}を選ぶ`} onChange={() => pick.onTogglePick(toPick(r))} />
+                                </td>
+                            )}
                             {columns.map((c) => (
                                 <td key={c.key} className={`edb_td${c.num ? ' edb_num' : ''}`}
                                     style={c.minWidth ? { minWidth: c.minWidth } : undefined}>
diff --git a/frontend/src/shared/estate/estateTypes.ts b/frontend/src/shared/estate/estateTypes.ts
index 2ac8e666b..7016513a2 100644
--- a/frontend/src/shared/estate/estateTypes.ts
+++ b/frontend/src/shared/estate/estateTypes.ts
@@ -110,6 +110,8 @@ export interface EstateListRow extends EstateRow {
 /** v2.2.374 学校区の選択肢（count は選んだ市区町村での件数。選んだ学校区が市区町村に無いときは null） */
 export interface SchoolOption { key: string; name: string; count: number | null }
 export type SchoolKind = 'elementary' | 'junior';
+/** v2.2.376 学校区を探したときの候補（② school_district_search） */
+export type SchoolHit = { kind: SchoolKind; key: string; name: string; cityName: string; count: number };
 export const SCHOOL_KIND_LABEL: Record<SchoolKind, string> = { elementary: '小学校区', junior: '中学校区' };
 
 export interface EstateListMeta {
diff --git a/frontend/src/shared/userState/keys.ts b/frontend/src/shared/userState/keys.ts
index afa0f7988..6e6f8e79b 100644
--- a/frontend/src/shared/userState/keys.ts
+++ b/frontend/src/shared/userState/keys.ts
@@ -19,6 +19,8 @@ export type UserStateMap = {
      *   ⚠️ 名前は 'columns.<画面>'。画面を足すときはここと ② の USER_STATE_KEYS に足す。
      */
     'columns.estate': Record<string, boolean>;
+    /** v2.2.376 顧客の編集の土地検索の表に出す列 */
+    'columns.estateWish': Record<string, boolean>;
 };
 
 export type UserStateKey = keyof UserStateMap;
```

### 巡回（portal-crawl。リポジトリの外）の差分
```diff
--- bk/portal-crawl-before376/scripts/worker.ps1	2026-12-10 22:55:20.942697300 +0900
+++ C:/Users/shinji-kawano/.claude/skills/portal-crawl/scripts/worker.ps1	2026-12-11 00:34:41.030658500 +0900
@@ -5,14 +5,22 @@
   [Parameter(Mandatory = $true)][string[]]$Prefs,
   [int]$Start = 1,
   [int]$End = 0,
-  [int]$StaySec = 45,
-  [int]$MaxPages = 400
+  # v2.2.376 1ページの最低の間隔（ページを開いてから次を開くまで。秒）。拡張機能 0.5.0 の「送り終えた」の印を待ってから、この間隔まで待つ
+  [int]$StaySec = 10,
+  [int]$MaxPages = 400,
+  # 送り終えた印を待つ上限（秒）。過ぎたら開き直す
+  [int]$SendWaitSec = 60,
+  # 認証の画面が出たときに止める時間（分）
+  [int]$AuthPauseMin = 10,
+  # テスト用：ポータルの代わりに開く URL の頭（例 http://127.0.0.1:8765）。空ならポータル
+  [string]$TestBase = ''
 )
 $ErrorActionPreference = 'Continue'
 $dir = $PSScriptRoot
 . (Join-Path $dir 'common.ps1')
 . (Join-Path $dir 'cdp.ps1')
 $P = $Script:PortalDefs[$Portal]
+if ($TestBase) { $Script:PageBaseForTest = $TestBase }
 $log = Join-Path $Script:DataDir "crawl-$Portal.log"
 $lock = Join-Path $Script:DataDir "crawl-$Portal.lock"
 $targetFile = Join-Path $Script:DataDir "window-$Portal.txt"
@@ -63,7 +71,7 @@
   $script:conn
 }
 
-# 同じタブで URL へ移動し、読み込み・認証画面の通過を最大60秒待つ。@{Title; Err} を返す
+# 同じタブで URL へ移動し、読み込み・認証画面の通過を最大60秒待つ。@{Title; Err; Auth} を返す（Auth: 60秒たっても認証の画面のまま）
 function Open-Page([string]$url, $pf) {
   $nav = Invoke-Cdp (Get-Tab) 'Page.navigate' @{ url = $url } 60
   if ($nav.errorText) { return @{ Title = ''; Err = $nav.errorText } }
@@ -76,7 +84,37 @@
       if ($rs -ne 'loading' -and $title -notlike '*認証中*' -and $title -like "*$($pf.N)*") { break }
     }
   }
-  @{ Title = $title; Err = '' }
+  @{ Title = $title; Err = ''; Auth = ($title -like '*認証中*') }
+}
+
+# v2.2.376 拡張機能 0.5.0 が <html> に付ける「送り終えた」の印を待つ（content/pageState.ts）。
+# done / error / blocked / empty / none（印が無い＝古い拡張機能か入っていない）を返す。⚠️ 印の URL が今の URL と違えば前のページの印なので待つ
+$Script:StateJs = "(() => { const d = document.documentElement.dataset; return (d.ecUrl === location.href ? (d.ecState || 'none') : 'none') + '|' + (d.ecItems || 0) + '|' + (d.ecSent || 0) })()"
+function Wait-Sent {
+  $t0 = Get-Date; $state = 'none'; $info = ''
+  while (((Get-Date) - $t0).TotalSeconds -lt $SendWaitSec) {
+    $v = try { Invoke-PageJs (Get-Tab) $Script:StateJs } catch { Reset-Tab; $null }
+    if ($v) { $state, $items, $sent = $v -split '\|'; $info = "items=$items sent=$sent" }
+    if ($state -in @('done', 'error', 'blocked')) { break }
+    Start-Sleep -Milliseconds 700
+  }
+  @{ State = $state; Info = $info; Sec = [int]((Get-Date) - $t0).TotalSeconds }
+}
+# 認証の画面が続いたときに止める回数と、止める時間（分）。⚠️ 判定の画面の突破・回避はしない
+$Script:AuthMax = 3
+$script:authCount = 0
+$script:stopAll = $false
+# 認証の画面が出たとき：止めて待つ（$true＝続ける）。$AuthMax 回続いたら巡回をやめる（$false）
+function Wait-Auth {
+  $script:authCount++
+  if ($script:authCount -ge $Script:AuthMax) {
+    Write-Log "STOPPED: auth screen $($script:authCount) times in a row (not bypassed). run again later with -Start"
+    $script:stopAll = $true
+    return $false
+  }
+  Write-Log "auth screen: pause $AuthPauseMin min ($($script:authCount)/$($Script:AuthMax))"
+  Start-Sleep -Seconds ($AuthPauseMin * 60)
+  $true
 }
 
 # 描画済みの1ページ目から最終ページ番号を読む（ページ送りリンクの最大値。読めなければ自動判定）
@@ -98,9 +136,9 @@
     for ($i = 0; $i -lt 8 -and $max -lt 1; $i++) {
       $max = [int](Invoke-PageJs (Get-Tab) $js)
       if ($max -lt 1 -and $Portal -eq 'suumo') {
-        # SUUMO はヒット件数からも出せる（50件/ページ）
+        # SUUMO はヒット件数からも出せる（v2.2.376 から 100件/ページ。common.ps1 の Get-PageUrl の pc と同じ）
         $hits = [int]((Invoke-PageJs (Get-Tab) "((document.querySelector('.pagination_set-hit')||{}).textContent||'').replace(/[^0-9]/g,'')") -as [int])
-        if ($hits -gt 0) { $max = [int][Math]::Ceiling($hits / 50) }
+        if ($hits -gt 0) { $max = [int][Math]::Ceiling($hits / $Script:SuumoPerPage) }
       }
       if ($max -lt 1) { Start-Sleep -Seconds 2 }
     }
@@ -130,25 +168,56 @@
     $skipped = @()
     for ($n = $s; $n -le $last; $n++) {
       $url = Get-PageUrl $Portal $pf $n
-      # 開けなかったページはネットの復旧を待って開き直す（最大3回）
-      $valid = $false; $title = ''; $err = ''
+      # 開けなかったページ・送れなかったページは開き直す（最大3回）
+      # v2.2.376 拡張機能の「送り終えた」の印（Wait-Sent）を待ち、ページを開いてから $StaySec 秒たったら次へ進む
+      $valid = $false; $title = ''; $err = ''; $legacy = $false; $opened = Get-Date
       for ($try = 1; $try -le 3; $try++) {
         Wait-Online
+        $opened = Get-Date; $auth = $false
         if ($n -eq 1 -and $script:pre -and $script:pre.S -eq $pf.S) {
           # 最終ページを読むために1ページ目はもう表示済み
           $title = $script:pre.Title; $err = ''; $script:pre = $null
           Write-Log 'open page1 (already loaded)'
         } else {
           Write-Log "open page$n$(if ($try -gt 1) { " (retry $($try-1))" })"
-          try { $o = Open-Page $url $pf; $title = $o.Title; $err = $o.Err } catch { Reset-Tab; $title = ''; $err = $_.Exception.Message }
+          try { $o = Open-Page $url $pf; $title = $o.Title; $err = $o.Err; $auth = $o.Auth } catch { Reset-Tab; $title = ''; $err = $_.Exception.Message }
         }
+        if ($auth) { $valid = $false; $err = 'auth screen'; if (-not (Wait-Auth)) { break }; continue }
         $valid = (-not $err) -and ($title -like "*$($pf.N)*") -and ($Portal -ne 'athome' -or $n -le 1 -or $title -like "*$n*ページ目*")
-        if ($valid) { break }
-        $online = Test-Online -Force
-        if ($err) { Write-Log "page$n open failed: $err (online=$online)" } else { Write-Log "page$n not a listing page: [$title] (online=$online)" }
-        # ネットはつながっていて最終ページ自動判定中なら、本当に物件が無いページの可能性 → 開き直さない
-        if ($online -and $auto -and -not $err) { break }
-        Start-Sleep -Seconds 20
+        if (-not $valid) {
+          $online = Test-Online -Force
+          if ($err) { Write-Log "page$n open failed: $err (online=$online)" } else { Write-Log "page$n not a listing page: [$title] (online=$online)" }
+          # ネットはつながっていて最終ページ自動判定中なら、本当に物件が無いページの可能性 → 開き直さない
+          if ($online -and $auto -and -not $err) { break }
+          Start-Sleep -Seconds 20
+          continue
+        }
+        try {
+          $vis = Invoke-PageJs (Get-Tab) 'document.visibilityState'
+          if ($vis -eq 'hidden') { Write-Log 'warning: crawl window is minimized (page may not render)' }
+        } catch { Reset-Tab }
+        # 遅延描画を促すため下へスクロール（ページにホイール操作を送る。入力は奪わない）
+        for ($i = 0; $i -lt 6; $i++) {
+          try { [void](Invoke-Cdp (Get-Tab) 'Input.dispatchMouseEvent' @{ type = 'mouseWheel'; x = 300; y = 400; deltaX = 0; deltaY = 600 }) } catch { Reset-Tab }
+          Start-Sleep -Milliseconds 700
+        }
+        $s = Wait-Sent
+        if ($s.State -eq 'done') { $script:authCount = 0; Write-Log "page$n sent ($($s.Info), $($s.Sec)s)"; break }
+        if ($s.State -eq 'blocked') { $valid = $false; $err = 'auth screen (extension)'; if (-not (Wait-Auth)) { break }; continue }
+        if ($s.State -eq 'none') {
+          # 印が無い：拡張機能が 0.5.0 より古いか入っていない。前の決まり（45秒以上）で待つ
+          Write-Log "page$n no send mark after $($s.Sec)s (extension 0.5.0 not installed?) - waiting as before"
+          $legacy = $true; break
+        }
+        if ($s.State -eq 'empty') { Write-Log "page$n no listings read by the extension"; break }
+        # error（送れなかった）・sending のまま時間切れ → 開き直す
+        Write-Log "page$n not sent: $($s.State) $($s.Info) after $($s.Sec)s"
+        $valid = $false; $err = "not sent ($($s.State))"
+        Start-Sleep -Seconds 5
+      }
+      if ($script:stopAll) {
+        $skipped += $n..$last
+        break
       }
       if (-not $valid) {
         if ($auto -and -not $err) {
@@ -156,27 +225,21 @@
           if ($miss -ge 2) { Write-Log "end of $($pf.N): last page = $($n-2)"; break }
           continue
         }
-        $skipped += $n; Write-Log "page$n SKIPPED"; continue
+        $skipped += $n; Write-Log "page$n SKIPPED ($err)"; continue
       }
       $miss = 0
-      try {
-        $vis = Invoke-PageJs (Get-Tab) 'document.visibilityState'
-        if ($vis -eq 'hidden') { Write-Log 'warning: crawl window is minimized (page may not render)' }
-      } catch { Reset-Tab }
-      # 遅延描画を促すため少しずつ下へスクロール（ページにホイール操作を送る。入力は奪わない）
-      for ($i = 0; $i -lt 15; $i++) {
-        try { [void](Invoke-Cdp (Get-Tab) 'Input.dispatchMouseEvent' @{ type = 'mouseWheel'; x = 300; y = 400; deltaX = 0; deltaY = (Get-Random -Minimum 250 -Maximum 450) }) } catch { Reset-Tab }
-        Start-Sleep -Milliseconds 1200
-      }
-      Start-Sleep -Seconds ($StaySec + (Get-Random -Minimum 0 -Maximum 15))
-      Write-Log "done page$n"
-      Start-Sleep -Seconds 3
+      # ページを開いてから最低の間隔まで待つ（古い拡張機能のときは前と同じ 45〜60 秒）
+      $stay = if ($legacy) { 45 + (Get-Random -Minimum 0 -Maximum 15) } else { $StaySec }
+      $rest = $stay - ((Get-Date) - $opened).TotalSeconds
+      if ($rest -gt 0) { Start-Sleep -Milliseconds ([int]($rest * 1000)) }
+      Write-Log "done page$n ($([int]((Get-Date) - $opened).TotalSeconds)s)"
     }
+    if ($script:stopAll) { Write-Log "finished $($pf.N) STOPPED at page$($skipped[0]) (auth screen)"; break }
     if ($skipped.Count) { Write-Log "finished $($pf.N) WITH SKIPPED PAGES: $($skipped -join ',')" }
     else { Write-Log "finished $($pf.N) (complete)" }
   }
   $script:pref = '-'
-  Write-Log 'ALL DONE'
+  Write-Log $(if ($script:stopAll) { 'STOPPED (auth screen)' } else { 'ALL DONE' })
   # 巡回が終わったら自分用ウインドウを閉じる
   if ($script:tid) { Reset-Tab; Close-CrawlWindow $script:tid; Remove-Item $targetFile -Force -ErrorAction SilentlyContinue }
 } finally {
--- bk/portal-crawl-before376/scripts/common.ps1	2026-12-10 22:55:20.940692700 +0900
+++ C:/Users/shinji-kawano/.claude/skills/portal-crawl/scripts/common.ps1	2026-12-11 00:34:40.930752600 +0900
@@ -1,71 +1,78 @@
-﻿# 共通定義（ポータル・都道府県・地方）
-# ログと lock の置き場所（PC やユーザー名に依存しないようホーム基準）
-$Script:DataDir = Join-Path $HOME 'tools\portal-crawl'
-if (-not (Test-Path $Script:DataDir)) { New-Item -ItemType Directory -Path $Script:DataDir -Force | Out-Null }
-$Script:PrefList = @(
-  @{N='北海道';S='hokkaido'},@{N='青森県';S='aomori'},@{N='岩手県';S='iwate'},@{N='宮城県';S='miyagi'},@{N='秋田県';S='akita'},@{N='山形県';S='yamagata'},@{N='福島県';S='fukushima'},
-  @{N='茨城県';S='ibaraki'},@{N='栃木県';S='tochigi'},@{N='群馬県';S='gunma'},@{N='埼玉県';S='saitama'},@{N='千葉県';S='chiba'},@{N='東京都';S='tokyo'},@{N='神奈川県';S='kanagawa'},
-  @{N='新潟県';S='niigata'},@{N='富山県';S='toyama'},@{N='石川県';S='ishikawa'},@{N='福井県';S='fukui'},@{N='山梨県';S='yamanashi'},@{N='長野県';S='nagano'},
-  @{N='岐阜県';S='gifu'},@{N='静岡県';S='shizuoka'},@{N='愛知県';S='aichi'},@{N='三重県';S='mie'},
-  @{N='滋賀県';S='shiga'},@{N='京都府';S='kyoto'},@{N='大阪府';S='osaka'},@{N='兵庫県';S='hyogo'},@{N='奈良県';S='nara'},@{N='和歌山県';S='wakayama'},
-  @{N='鳥取県';S='tottori'},@{N='島根県';S='shimane'},@{N='岡山県';S='okayama'},@{N='広島県';S='hiroshima'},@{N='山口県';S='yamaguchi'},
-  @{N='徳島県';S='tokushima'},@{N='香川県';S='kagawa'},@{N='愛媛県';S='ehime'},@{N='高知県';S='kochi'},
-  @{N='福岡県';S='fukuoka'},@{N='佐賀県';S='saga'},@{N='長崎県';S='nagasaki'},@{N='熊本県';S='kumamoto'},@{N='大分県';S='oita'},@{N='宮崎県';S='miyazaki'},@{N='鹿児島県';S='kagoshima'},@{N='沖縄県';S='okinawa'}
-)
-for ($i = 0; $i -lt $Script:PrefList.Count; $i++) { $Script:PrefList[$i].Code = $i + 1 }
-
-# 地方 → 都道府県コード範囲
-$Script:Regions = [ordered]@{
-  '北海道'=@(1); '東北'=2..7; '関東'=8..14; '北陸'=@(15,16,17,18); '甲信越'=@(15,19,20); '北陸甲信越'=15..20
-  '東海'=21..24; '関西'=25..30; '近畿'=25..30; '中国'=31..35; '四国'=36..39; '九州'=40..47; '九州沖縄'=40..47
-}
-
-$Script:PortalDefs = [ordered]@{
-  athome = @{ Label='アットホーム'; Marker='アットホーム'; Slot=0 }
-  suumo  = @{ Label='SUUMO';        Marker='SUUMO';        Slot=1 }
-  homes  = @{ Label="HOME'S";       Marker='ホームズ';     Slot=2 }
-}
-
-function Resolve-Portals([string[]]$Names) {
-  $out = @()
-  foreach ($n in ($Names | ForEach-Object { $_ -split '[,、\s]+' } | Where-Object { $_ })) {
-    $k = $n.ToLower() -replace "[’']", ''
-    switch -Regex ($k) {
-      '^(all|全部|全ポータル|すべて)$' { $out += $Script:PortalDefs.Keys; continue }
-      '^(athome|アットホーム)$'        { $out += 'athome'; continue }
-      '^(suumo|スーモ)$'               { $out += 'suumo'; continue }
-      '^(homes|ホームズ|lifull)$'       { $out += 'homes'; continue }
-      default { throw "ポータルが分かりません: $n（athome / suumo / homes / all）" }
-    }
-  }
-  $out | Select-Object -Unique
-}
-
-function Resolve-Prefs([string[]]$Names) {
-  $out = @()
-  foreach ($n in ($Names | ForEach-Object { $_ -split '[,、\s]+' } | Where-Object { $_ })) {
-    $p = $n.Trim()
-    if ($p -match '^(all|全国|全エリア|全部|すべて)$') { $out += $Script:PrefList; continue }
-    $r = $Script:Regions.Keys | Where-Object { $_ -eq $p -or "${_}地方" -eq $p } | Select-Object -First 1
-    if ($r -and $p -ne '北海道') { $out += $Script:Regions[$r] | ForEach-Object { $Script:PrefList[$_ - 1] }; continue }
-    $hit = $Script:PrefList | Where-Object { $_.N -eq $p -or $_.S -eq $p.ToLower() -or $_.N.TrimEnd('都','府','県') -eq $p } | Select-Object -First 1
-    if (-not $hit) { throw "エリアが分かりません: $p" }
-    $out += $hit
-  }
-  # 重複除去（順序維持）
-  $seen = @{}; $out | Where-Object { if ($seen.ContainsKey($_.S)) { $false } else { $seen[$_.S] = 1; $true } }
-}
-
-function Get-SuumoArea([int]$code) {
-  if ($code -eq 1) { '010' } elseif ($code -le 7) { '020' } elseif ($code -le 14) { '030' } elseif ($code -le 20) { '040' }
-  elseif ($code -le 24) { '050' } elseif ($code -le 30) { '060' } elseif ($code -le 35) { '070' } elseif ($code -le 39) { '080' } else { '090' }
-}
-
-function Get-PageUrl([string]$Portal, $Pref, [int]$n) {
-  switch ($Portal) {
-    'athome' { if ($n -le 1) { "https://www.athome.co.jp/tochi/$($Pref.S)/list/?limit=50" } else { "https://www.athome.co.jp/tochi/$($Pref.S)/list/page$n/?limit=50" } }
-    # 収集用拡張機能の対象は JJ010FJ001（JJ012FC001 だと拡張機能が動かない）
-    'suumo'  { $u = "https://suumo.jp/jj/bukken/ichiran/JJ010FJ001/?ar=$(Get-SuumoArea $Pref.Code)&bs=030&ta=$('{0:D2}' -f $Pref.Code)&pc=50"; if ($n -le 1) { $u } else { "$u&page=$n" } }
-    'homes'  { "https://www.homes.co.jp/tochi/$($Pref.S)/list/?page=$n" }
-  }
-}
+﻿# 共通定義（ポータル・都道府県・地方）
+# ログと lock の置き場所（PC やユーザー名に依存しないようホーム基準）
+$Script:DataDir = if ($env:PORTAL_CRAWL_DIR) { $env:PORTAL_CRAWL_DIR } else { Join-Path $HOME 'tools\portal-crawl' }  # PORTAL_CRAWL_DIR はテスト用
+if (-not (Test-Path $Script:DataDir)) { New-Item -ItemType Directory -Path $Script:DataDir -Force | Out-Null }
+$Script:PrefList = @(
+  @{N='北海道';S='hokkaido'},@{N='青森県';S='aomori'},@{N='岩手県';S='iwate'},@{N='宮城県';S='miyagi'},@{N='秋田県';S='akita'},@{N='山形県';S='yamagata'},@{N='福島県';S='fukushima'},
+  @{N='茨城県';S='ibaraki'},@{N='栃木県';S='tochigi'},@{N='群馬県';S='gunma'},@{N='埼玉県';S='saitama'},@{N='千葉県';S='chiba'},@{N='東京都';S='tokyo'},@{N='神奈川県';S='kanagawa'},
+  @{N='新潟県';S='niigata'},@{N='富山県';S='toyama'},@{N='石川県';S='ishikawa'},@{N='福井県';S='fukui'},@{N='山梨県';S='yamanashi'},@{N='長野県';S='nagano'},
+  @{N='岐阜県';S='gifu'},@{N='静岡県';S='shizuoka'},@{N='愛知県';S='aichi'},@{N='三重県';S='mie'},
+  @{N='滋賀県';S='shiga'},@{N='京都府';S='kyoto'},@{N='大阪府';S='osaka'},@{N='兵庫県';S='hyogo'},@{N='奈良県';S='nara'},@{N='和歌山県';S='wakayama'},
+  @{N='鳥取県';S='tottori'},@{N='島根県';S='shimane'},@{N='岡山県';S='okayama'},@{N='広島県';S='hiroshima'},@{N='山口県';S='yamaguchi'},
+  @{N='徳島県';S='tokushima'},@{N='香川県';S='kagawa'},@{N='愛媛県';S='ehime'},@{N='高知県';S='kochi'},
+  @{N='福岡県';S='fukuoka'},@{N='佐賀県';S='saga'},@{N='長崎県';S='nagasaki'},@{N='熊本県';S='kumamoto'},@{N='大分県';S='oita'},@{N='宮崎県';S='miyazaki'},@{N='鹿児島県';S='kagoshima'},@{N='沖縄県';S='okinawa'}
+)
+for ($i = 0; $i -lt $Script:PrefList.Count; $i++) { $Script:PrefList[$i].Code = $i + 1 }
+
+# 地方 → 都道府県コード範囲
+$Script:Regions = [ordered]@{
+  '北海道'=@(1); '東北'=2..7; '関東'=8..14; '北陸'=@(15,16,17,18); '甲信越'=@(15,19,20); '北陸甲信越'=15..20
+  '東海'=21..24; '関西'=25..30; '近畿'=25..30; '中国'=31..35; '四国'=36..39; '九州'=40..47; '九州沖縄'=40..47
+}
+
+$Script:PortalDefs = [ordered]@{
+  athome = @{ Label='アットホーム'; Marker='アットホーム'; Slot=0 }
+  suumo  = @{ Label='SUUMO';        Marker='SUUMO';        Slot=1 }
+  homes  = @{ Label="HOME'S";       Marker='ホームズ';     Slot=2 }
+}
+
+function Resolve-Portals([string[]]$Names) {
+  $out = @()
+  foreach ($n in ($Names | ForEach-Object { $_ -split '[,、\s]+' } | Where-Object { $_ })) {
+    $k = $n.ToLower() -replace "[’']", ''
+    switch -Regex ($k) {
+      '^(all|全部|全ポータル|すべて)$' { $out += $Script:PortalDefs.Keys; continue }
+      '^(athome|アットホーム)$'        { $out += 'athome'; continue }
+      '^(suumo|スーモ)$'               { $out += 'suumo'; continue }
+      '^(homes|ホームズ|lifull)$'       { $out += 'homes'; continue }
+      default { throw "ポータルが分かりません: $n（athome / suumo / homes / all）" }
+    }
+  }
+  $out | Select-Object -Unique
+}
+
+function Resolve-Prefs([string[]]$Names) {
+  $out = @()
+  foreach ($n in ($Names | ForEach-Object { $_ -split '[,、\s]+' } | Where-Object { $_ })) {
+    $p = $n.Trim()
+    if ($p -match '^(all|全国|全エリア|全部|すべて)$') { $out += $Script:PrefList; continue }
+    $r = $Script:Regions.Keys | Where-Object { $_ -eq $p -or "${_}地方" -eq $p } | Select-Object -First 1
+    if ($r -and $p -ne '北海道') { $out += $Script:Regions[$r] | ForEach-Object { $Script:PrefList[$_ - 1] }; continue }
+    $hit = $Script:PrefList | Where-Object { $_.N -eq $p -or $_.S -eq $p.ToLower() -or $_.N.TrimEnd('都','府','県') -eq $p } | Select-Object -First 1
+    if (-not $hit) { throw "エリアが分かりません: $p" }
+    $out += $hit
+  }
+  # 重複除去（順序維持）
+  $seen = @{}; $out | Where-Object { if ($seen.ContainsKey($_.S)) { $false } else { $seen[$_.S] = 1; $true } }
+}
+
+function Get-SuumoArea([int]$code) {
+  if ($code -eq 1) { '010' } elseif ($code -le 7) { '020' } elseif ($code -le 14) { '030' } elseif ($code -le 20) { '040' }
+  elseif ($code -le 24) { '050' } elseif ($code -le 30) { '060' } elseif ($code -le 35) { '070' } elseif ($code -le 39) { '080' } else { '090' }
+}
+
+# v2.2.376 SUUMO の1ページの件数（50→100。ページ数が半分になる）。⚠️ ② は一覧の鍵から pc・limit を外すので、件数を変えても巡回の記録はつながる
+$Script:SuumoPerPage = 100
+# ⚠️ 名前を worker.ps1 の引数 -TestBase と変える（PowerShell の変数名は大文字小文字を区別せず、同じ名前だと dot-source で引数が消える）
+$Script:PageBaseForTest = ''
+
+function Get-PageUrl([string]$Portal, $Pref, [int]$n) {
+  # テスト用（worker.ps1 -TestBase）：ポータルの代わりにローカルのページを開く
+  if ($Script:PageBaseForTest) { return "$($Script:PageBaseForTest)/$Portal/$($Pref.S)/$n" }
+  switch ($Portal) {
+    'athome' { if ($n -le 1) { "https://www.athome.co.jp/tochi/$($Pref.S)/list/?limit=50" } else { "https://www.athome.co.jp/tochi/$($Pref.S)/list/page$n/?limit=50" } }
+    # 収集用拡張機能の対象は JJ010FJ001（JJ012FC001 だと拡張機能が動かない）
+    'suumo'  { $u = "https://suumo.jp/jj/bukken/ichiran/JJ010FJ001/?ar=$(Get-SuumoArea $Pref.Code)&bs=030&ta=$('{0:D2}' -f $Pref.Code)&pc=$($Script:SuumoPerPage)"; if ($n -le 1) { $u } else { "$u&page=$n" } }
+    'homes'  { "https://www.homes.co.jp/tochi/$($Pref.S)/list/?page=$n" }
+  }
+}
--- bk/portal-crawl-before376/scripts/cdp.ps1	2026-12-10 22:55:20.949303900 +0900
+++ C:/Users/shinji-kawano/.claude/skills/portal-crawl/scripts/cdp.ps1	2026-12-10 23:24:16.097771700 +0900
@@ -1,7 +1,7 @@
 ﻿# 巡回専用 Chrome（別プロファイル）を DevTools Protocol で操作する部品
 # いつもの Chrome とは別のプロセス・別プロファイルで動き、ページ移動は同じタブの中で行うので
 # 新しいウインドウが開いて入力を奪うことはない。裏に隠れても描画を止めない設定で起動する。
-$Script:CdpPort = 9227
+$Script:CdpPort = if ($env:PORTAL_CRAWL_PORT) { [int]$env:PORTAL_CRAWL_PORT } else { 9227 }  # PORTAL_CRAWL_PORT はテスト用（本番の巡回専用 Chrome と分ける）
 $Script:CdpProfile = Join-Path $Script:DataDir 'chrome-profile'
 $Script:ChromeExe = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
                       "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
--- bk/portal-crawl-before376/SKILL.md	2026-12-10 22:55:20.952512100 +0900
+++ C:/Users/shinji-kawano/.claude/skills/portal-crawl/SKILL.md	2026-12-11 00:39:58.383830600 +0900
@@ -17,7 +17,11 @@
 Claude in Chrome は使わない。いつもの Chrome とは別プロセス・別プロファイルの **巡回専用 Chrome**（DevTools ポート 9227、
 裏に隠れても描画を止めない設定）を使う。ワーカーは起動時にその中へ自分用ウインドウを1つ作り（athome 左 / SUUMO 中 / HOME'S 右）、
 以後は同じタブの中でページを移動する。新しいウインドウは開かないので、ユーザーの作業中に入力を奪わない。
-1ページあたり: 読み込み待ち → ホイール操作で下までスクロール → 45〜60秒滞在（平均約77秒）。巡回が全部終わると自分用ウインドウを閉じる。
+1ページあたり（v2.2.376〜）: 読み込み待ち → ホイール操作で下までスクロール（約4秒）→ 収集用の拡張機能（0.5.0 以上）が「送り終えた」の印を付けるまで待つ（最大 `-SendWaitSec` 秒）→ ページを開いてから `-StaySec`（既定10秒）たったら次へ。1ページ約12〜20秒（以前は 45〜60秒滞在で約77秒）。
+- 印が「送れなかった」・時間切れ → 開き直す（最大3回。だめなら SKIPPED）。印が無い（拡張機能が 0.5.0 より古い）→ 前と同じ 45〜60秒待つ。
+- 認証の画面（タイトル「認証中」か、拡張機能の blocked）→ 突破・回避はしない。`-AuthPauseMin`（既定10分）止めて開き直し、3回続いたら `STOPPED (auth screen)` で巡回をやめる。
+- SUUMO は1ページ100件（pc=100。common.ps1 の `$Script:SuumoPerPage`）。アットホームは50件（上限）、HOME'S は件数の指定なし。
+巡回が全部終わると自分用ウインドウを閉じる。
 巡回専用 Chrome やウインドウが閉じられたら、次のページで自動的に開き直す。
 
 WMI 経由で起動するので Claude Code の子プロセスにならず、セッション終了・再起動・上限到達でも巡回は止まらない（巡回専用 Chrome も WMI で起動）。
@@ -33,7 +37,8 @@
    - `-Portals`: `athome` / `suumo` / `homes`（日本語名も可）をカンマ区切り。`all` で3つすべて（既定）。
    - `-Prefs`（必須）: 都道府県（福岡県 / 福岡 / fukuoka）、地方（北海道 東北 関東 北陸 甲信越 東海 関西 近畿 中国 四国 九州）、`all`（全国47都道府県）をカンマ区切り。指定順に巡回。
    - `-Start` / `-End`: 最初のエリアだけに効く開始・終了ページ（途中再開用）。`-End 0`（既定）なら1ページ目の HTML から最終ページを読み、読めなければタイトル判定で終了。
-   - `-StaySec`: 滞在秒数の基準（既定 45）。ユーザーは今の速度を希望しているので、頼まれない限り変えない。
+   - `-StaySec`: 1ページの最低の間隔（秒。既定 10）。`-SendWaitSec`: 送り終えた印を待つ上限（既定 60）。`-AuthPauseMin`: 認証の画面で止める分（既定 10）。
+   - テスト用：`-TestBase http://127.0.0.1:8765`（ポータルの代わりに `<TestBase>/<portal>/<県>/<ページ>` を開く）と環境変数 `PORTAL_CRAWL_DIR`（ログの置き場所）・`PORTAL_CRAWL_PORT`（巡回専用 Chrome のポート）。テストでは必ず3つとも本番と分ける（本番の Chrome・ログを使わない）。
 2. 起動する（すぐ戻る）:
    ```
    powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.claude\skills\portal-crawl\scripts\portal-crawl.ps1" -Portals all -Prefs 九州
@@ -44,8 +49,8 @@
 
 ## 進捗・所要時間
 
-- ログ末尾の `open pageN` と、その県の `end page: N` から残りページを数え、1ページ約77秒で見積もる。
-- 全部終わると各ログに `ALL DONE`。掲載終了の判定に使うので、終了時は県ごとに `finished <県>` があり `SKIPPED` が無いことを確認して報告する。抜けたページは `-Prefs <県> -Start N -End M` で回し直す。
+- ログ末尾の `open pageN` と、その県の `end page: N` から残りページを数え、1ページ約15秒で見積もる（ログの `done pageN (Ns)` が実際の秒数）。
+- 全部終わると各ログに `ALL DONE`（認証の画面で止まったときは `STOPPED (auth screen)`。時間をおいて `-Start N` で再開）。掲載終了の判定に使うので、終了時は県ごとに `finished <県>` があり `SKIPPED` が無いことを確認して報告する。抜けたページは `-Prefs <県> -Start N -End M` で回し直す。
 
 ## 停止・再開
 
@@ -60,6 +65,6 @@
 ## 注意
 
 - 各サイトを curl / Invoke-WebRequest で取得しない。最終ページは巡回ウインドウに表示した1ページ目のページ送りから読む（読めなければタイトル判定で終了）。アットホームは連続取得で「認証中」の判定画面になる。判定画面の突破・回避はしない。
-- SUUMO の URL は `JJ010FJ001`（収集用拡張機能の対象。`JJ012FC001` では拡張機能が動かない）で、`ar`（地方コード）と `ta`（都道府県コード）で決まる。北海道・東北・九州以外で `last page unknown` になる場合は common.ps1 の Get-SuumoArea を疑う。
-- 収集できているかの確認: 拡張機能は送信し終えた物件に `.ec-mark`（新着・取得済みなどの印）を付ける。巡回ウインドウ（`window-<portal>.txt` の ID）に DevTools で接続し `document.querySelectorAll('.ec-mark').length` が物件数と同じなら送れている。
-
+- SUUMO の URL は `JJ010FJ001`（収集用拡張機能の対象。`JJ012FC001` では拡張機能が動かない）で、`ar`（地方コード）と `ta`（都道府県コード）で決まる。北海道・東北・九州以外で `last page unknown` になる場合は common.ps1 の Get-SuumoArea を疑う。
+- 収集できているかの確認: 拡張機能は送信し終えた物件に `.ec-mark`（新着・取得済みなどの印）を付ける。巡回ウインドウ（`window-<portal>.txt` の ID）に DevTools で接続し `document.querySelectorAll('.ec-mark').length` が物件数と同じなら送れている。
+
```
