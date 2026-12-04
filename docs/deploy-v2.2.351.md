# デプロイ手順 v2.2.351　集客イベントの反響一覧の右の余白 ＋ 左のメニューの「よく使う画面」

⚠️ v2.2.350 のあと（v2.2.351 のブランチは v2.2.350 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行。業務ガイド2本（左のメニュー・ブックマーク） | ① DB `backend/scripts/sql/2026-12-04_update_log_2.2.351.sql` |
| 2 | 新しい GET `frequent_screens` を ② へ通す | ① PHP `backend/src/core/express_proxy.php`（2つのリスト）・`backend/src/core/db.php`（GET_ALLOWED_REQUESTS） |
| 3 | ログインしている人がよく開く画面（自分の直近90日の staff_access_log を画面ごとに数えて多い順。30件まで） | ② VPS `backend-express`（features/accessLog.ts の frequentScreens・gateway/registry.ts） |
| 4 | 集客イベントの反響一覧の枠の幅を 100% にした（右にメニュー1本分の余白ができていた）。左のメニューのブックマークの吹き出し（☆をクリックすると…）を消し、代わりに「よく使う画面」（上位5つ。ブックマーク済みは出さず、下の順位から補わない） | ① 画面 `frontend`（event/EventList.tsx、menu/Menu.tsx・MenuNav.tsx・menuStyle.ts・useFrequentScreens.ts（新規）、utils/version.ts） |

- テーブルは変えない（staff_access_log を読むだけ）。② の環境変数も足さない。

## 右の余白の原因
画面の外側の `.content` の幅は「全体 − 左のメニューの幅」（SearchBox.css）。この画面は、すでにメニューの右の枠（`.pl_main`）の中にある別の枠に描かれるので、メニューの幅を2回引いていた。`.content.ev_page { width: 100%; }` で直した。

## 順序
```
1. GitHub で v2.2.351 を production へマージ（PR。v2.2.350 のあと）
2. ② VPS：取り込んで express-api を作り直す
3. ① SQL：2026-12-04_update_log_2.2.351.sql   ← 1回だけ
4. ① PHP：express_proxy.php・db.php
5. ① 画面：ビルドして上げる
```
- ⚠️ 5 を 2・4 より先に上げても画面は止まらない（よく使う画面が出ないだけ。コンソールに警告が出る）。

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
- `git log` が v2.2.351 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順3　【① SQL】
```bash
mysql < 2026-12-04_update_log_2.2.351.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SELECT title, updated_by FROM guide_article WHERE title IN ('左のメニュー', 'ブックマーク');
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
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=frequent_screens"
   ```
   「認証が必要です」なら届いている。「該当する処理がありません」（404）なら ① の PHP が古い。
2. 左のメニューの「ブックマーク」の中に、時計のアイコンの「よく使う画面」と、よく開く画面が5つまで出る。吹き出しは出ない。
3. よく使う画面の1つに☆を押すと、ブックマークへ移り、よく使う画面は1つ減る。
4. 「顧客管理」→「集客イベント」：絞り込みの枠と一覧が、画面の右端近くまで広がっている。

## 確かめたこと（ローカル）
- ① を通した API 4/4：トークン無し 401・自分の直近90日を多い順（同じ回数は最後に開いたのが新しい順）・91日前の行は数えない・ほかの人の行は数えない
- 画面（Playwright）：
  - よく使う画面 7/7：5つ出る（トップは数えない）・小見出しと時計のアイコン・吹き出しが無い・1位をブックマークすると4つ（6位で補わない）・ブックマークに入る・押すとその画面へ・例外なし
  - 右の余白：画面の枠の幅が親の枠と同じ（1700px・右の余白 0）。表の枠の右端から画面の右端まで 20px
  - v2.2.350 の集客イベントの画面テスト 19/19 をもう一度通した
- 型チェック（画面・②）・PHP の文法チェック・使っていない変数なし（今回のファイル）
- ⚠️ アイコンだけの細い表示での「よく使う画面」は、ブラウザでは確かめていない（項目のアイコンを並べるだけで、小見出しは出さない作り）

## 次の版でやること
- 紹介キャンペーンの反響一覧（introductory/InquiryIntroductory.tsx）も、同じ原因で右に 200px の余白がある（測った値）。直すなら同じ1行
- 商圏からのアクセス（市町村まで）

## 学ぶべき知識（この版の作業から）
### Docker
1. **コンテナの中で PHP の文法を確かめる**（`docker exec … php -l`）：手元に PHP を入れずに、① と同じ PHP で検査できる。
2. **テスト用の行を時刻をずらして入れる**：DB のコンテナは UTC なので、日本時間の「90日前」を `UTC_TIMESTAMP() + INTERVAL 9 HOUR - INTERVAL 90 DAY` で作った。
3. **テストが終わったら（失敗しても）消す**：テスト用のログイン・アクセス記録は、finally で必ず消した。

### Linux
1. **画面の幅を数字で比べる**：見た目ではなく、枠の幅と余白を px で測って、直る前と後を比べた。
2. **同じ原因を探す**：1つ直したら、同じ作りの画面（紹介キャンペーン）も測って、同じ原因があるかを確かめた。
3. **報告した版には足さない**：直しは新しい版のブランチで行い、マージで漏れないようにした。

### Express
1. **自分の記録だけを返す**：だれの記録かは、画面から送られた値ではなく、トークンから決めた人（ctx.staff）で決める。ほかの人の記録は見えない。
2. **索引に合う WHERE**：`staff_id = ? AND opened_at >= ?` は、索引（staff_id, opened_at）にそのまま合うので、1万件以上の表でも速い。
3. **失敗しても止めない機能**：よく使う画面は、読めなければ出さないだけにした（メニューそのものは止めない）。

### SQL
1. **`GROUP BY` と `COUNT(*)`**：画面ごとの回数を数え、多い順に並べた。
2. **並びの2つめの決め方**（`ORDER BY views DESC, MAX(opened_at) DESC`）：同じ回数のとき、最後に開いたのが新しい方を先にして、並びを毎回同じにした。
3. **期間で絞る**：`opened_at >= 90日前` で、最近の使い方だけを数えた。

### React
1. **選ぶ決まりを画面に置く理由**：② は回数の順を返すだけ。どの項目か（事業ごとのメニュー・権限で見られるか）・ブックマーク済みかは画面が知っているので、画面で決めた。
2. **1回だけ読む**（モジュールの変数にキャッシュ）：メニューは PC 用とスマホ用で2回作られるが、通信は1回にした。ログインし直したら読み直す。
3. **CSS の強さ**：`.content.ev_page` とクラスを2つ重ねて、共通の `.content` の幅に確実に勝つようにした。
