# デプロイ手順 v2.2.352　反響MAP の GET 化・共通化 ＋ チームサマリーに反響MAP

⚠️ v2.2.351 のあと（v2.2.352 のブランチは v2.2.351 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行。業務ガイド2本（反響MAP・チームサマリー（注文・建売）） | ① DB `backend/scripts/sql/2026-12-07_update_log_2.2.352.sql` |
| 2 | 新しい GET `map_points`・`map_options` を ② へ通す | ① PHP `backend/src/core/express_proxy.php`（2つのリスト）・`backend/src/core/db.php`（GET_ALLOWED_REQUESTS） |
| 3 | 反響MAP の絞り込みを ② で行い、座標・エリア別の件数・件数だけを返す（`basis=actual` はチームサマリーと同じ実績日起算） | ② VPS `backend-express`（features/map/points.ts（新規）・gateway/registry.ts・features/teamSummary/index.ts（4つを export しただけ）） |
| 4 | 反響MAP の画面を GET 化・共通化（開いたときは今月の5か月前〜今月・来場）。チームサマリーの「担当者ごと」の下に反響MAP | ① 画面 `frontend`（shared/map/（新規4つ）・shared/hooks/useInView.ts（新規）・map/MapScreen.tsx（新規）・MapOrder・MapKaeru・MapResale・teamSummary/TeamSummary.tsx・shared/README.md・utils/version.ts） |
| 5 | 反響一覧（注文・建売・中古）の上の操作カードの右端が切れていたのを、画面の幅に収めて折り返す | ① 画面 `frontend`（components/saasControlStyle.ts に CSS 2行。List*.tsx は変えない） |

- テーブルは変えない。② の環境変数も足さない。
- 今までの POST `map` は消さない（画面が ② に届かないときの予備に使う）。

## 順序
```
1. GitHub で v2.2.352 を production へマージ（PR。v2.2.351 のあと）
2. ② VPS：取り込んで express-api を作り直す
3. ① SQL：2026-12-07_update_log_2.2.352.sql   ← 1回だけ
4. ① PHP：express_proxy.php・db.php
5. ① 画面：ビルドして上げる
```
- ⚠️ 5 を 2・4 より先に上げても画面は止まらない（反響MAP は予備の POST map で今までどおり出る。チームサマリーの地図だけ「読み込めませんでした」になる）。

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
- `git log` が v2.2.352 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順3　【① SQL】
```bash
mysql < 2026-12-07_update_log_2.2.352.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SELECT title, updated_by FROM guide_article WHERE title IN ('反響MAP', 'チームサマリー（注文・建売）');
```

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
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=map_points&division=order&phase=interview"
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=map_options&division=order"
   ```
   「認証が必要です」なら届いている。「該当する処理がありません」（404）なら ① の PHP が古い。
2. 「反響MAP」：期間が今月の5か月前〜今月、「来場済み」が押された状態で開き、地図の上に件数が出る。「予備の読み込みで表示しています」が出ない。
3. 「全反響」を押すと件数とピンが変わり、アドレスに `phase=lead` が付く。
4. 「チームサマリー」→ 部品のボタン「反響MAP」：地図が出て、件数が「販促媒体ごと」の合計の来場と同じ。「契約」を押すと契約の合計と同じ。
5. 「反響一覧」（注文・建売・中古）：上の操作カードの右端が切れず、入りきらない欄が次の行に折り返す。表は今までどおり横にスクロールできる。

## 確かめたこと（ローカル）
- ① を通した API 43/43（bk/api352.ts）：
  - トークン無し 401（map_points・map_options）・フェーズ／事業の指定違いは 400
  - 3事業 × 10条件前後で、今までの POST map を今までの画面の絞り込みで絞った結果と、件数・地図に出る点の数・エリア別の件数が一致
    （違うのは反響日が空・「反響日時」の行だけ。注文 85件・中古 3件。「決めたこと」参照）
  - 実績日起算（basis=actual）の総反響・来場・契約が、チームサマリーの販促媒体ごとの合計と一致（注文・建売。課で絞ったときも）
- 転送量（初期条件＝今月の5か月前〜今月・来場）：注文 10,489KB → 90KB、建売 3,170KB → 19KB、中古 1,075KB → 3KB。条件をいちばん広げても 690KB（注文・全期間の全反響）
- 画面（Playwright）21/21（bk/ui352.cjs）：
  - 反響MAP：開いたら GET（期間・来場）・件数が応答と同じ・全件の POST を送らない・ピンとエリア別集計・全反響で読み直し・URL に条件・URL の条件で開く
  - 予備：② に届かないとき POST map を1回だけ読み、件数が GET と同じ（フェーズを変えても POST は増えない）・選択肢も出る
  - チームサマリー：上の部品が読み終わるまで・地図が見えるまで読まない・リンクで見えたら読む・件数＝販促媒体ごとの合計・契約ボタンで読み直し（URL に mapPhase）・課を変えると読み直す・例外なし
- 反響一覧（Playwright・bk/listfix352.cjs）12/12：注文・建売・中古（幅 1600）と注文（幅 1280）で、操作カードの右端が見えている幅の中・はみ出す部品 0・表の枠は今までどおり 2600px・例外なし
  - 原因：`SearchBox.css` の `.inquiry_table`（2600px 固定）の中に操作カードがあり、一緒に 2600px に広がっていた。この枠を使うのは反響一覧の3画面だけ（CSS で 1000px 以上の固定幅をすべて調べた。ほかは表だけが広く、表の枠の中で横にスクロールする）
  - 直し：ページの枠（`.pl_main`）を幅の基準（`container-type: inline-size`）にし、操作カードに `max-width: calc(100cqw - 16px)`
- 型チェック（画面・②）・PHP の文法チェック
- ⚠️ ローカルでは画面を開いてから件数が出るまで約1分かかる（① のトークン確認が1回約7秒かかる既知の遅さ。メモ「①のトークン確認が staff.log のせいで遅い」）。本番の速さは手順の「終わったら」で確かめる

## 決めたこと
- 反響MAP の「全反響」は今までどおり「来場にも契約にも進んでいない反響だけ」（2026-12-07）。
- チームサマリーの地図は実績日起算（上の表と同じ件数）。スクロールして見えたときに初めて読む（2026-12-07）。
- 反響日が空のお客様は、期間を選んだときは出さない。今までの画面は空の反響日を 1970年 と読み、「終了月だけ」を選んだときに含めていた（注文 85件・中古 3件）。

## 次の版でやること
- 紹介キャンペーンの反響一覧（introductory/InquiryIntroductory.tsx）の右の 200px の余白（v2.2.351 の手順書から引き継ぎ）
- 商圏からのアクセス（市町村まで）

## 学ぶべき知識（この版の作業から）
### Docker
1. **テストを同時に流しすぎない**：3本を同時に流したら ① のログイン確認が間に合わず、画面がログインへ戻された。重いテストは1本ずつ。
2. **② は保存すると作り直される**（nodemon）：テストの途中で ② のコードを直すと、途中から新しいコードで答える。直したらテストは最初から流す。
3. **コンテナの DB に直接聞いて原因を探す**：1件の差を、`docker exec … mariadb` で反響日の値を調べて「反響日時」という見出しの行だと突き止めた。

### Linux
1. **出力をファイルに書く**（`> bk/xxx.log 2>&1`）：長いテストの結果を、あとから何度でも読める。
2. **`tail -f` と `grep` で必要な行だけ見る**：OK/NG の行だけを拾って、進み具合を知る。
3. **大文字と小文字だけ違うファイル名を作らない**：Windows では `LeadMap.tsx` と `leadMap.ts` が同じ名前とみなされ、型チェックが壊れた（`leadMapApi.ts` に改名）。

### Express
1. **絞り込みを ② に移す**：全件を送って画面で絞るのをやめ、条件に合う座標と集計だけを返した（転送量が 1/100 程度）。
2. **今までの判定を写して、件数で突き合わせる**：画面の getPhase・年収・住所の切り方を ② に写し、今までの結果と全条件で比べた。
3. **数え方を引数で切り替える**（basis）：同じ request で、反響MAP（反響日起算）とチームサマリー（実績日起算）を出し分けた。

### SQL
1. **利用者の値は `?` で渡す**：媒体・店舗・居住形態は全部 `?`。列名は固定の文字だけを SQL に書く。
2. **文字の比較の落とし穴**：`'反響日時' >= '2025/06'` は真になる（日本語は数字より後ろ）。`REGEXP '^[0-9]{4}/[0-9]{2}$'` で形を確かめてから比べた。
3. **NULL の扱い**：今までの画面は NULL の日付を 1970年 と読んでいた。SQL では `COALESCE(列, '')` で空にしてから比べた。

### React
1. **地図は1回だけ作る**：点が変わったらクラスターの中身だけを差し替え、地図を作り直さない。ピンも軽い丸にして数千個でも速くした。
2. **見えるまで読まない**（IntersectionObserver）：スクロールの枠を root に渡す。上の部品が読み込み中だと一時的に見えてしまうので、読み終わってから見張る。
3. **部品は描くだけ、条件は親が持つ**：LeadMap は data を描くだけにしたので、反響MAP とチームサマリーの両方で同じ部品を使えた。