# デプロイ手順 v2.2.346　学校区の入力（顧客の編集）・顧客DB（注文）の学校区の検索・master_data の学校区6列のコメント

⚠️ v2.2.345 のあと（v2.2.346 のブランチは v2.2.345 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・master_data の学校区6列（desired_elementary_school1〜3・desired_junior_high_school1〜3）にコメント（型・NULL・既定値は変えない）・テーブル定義書（master_data）・業務ガイド1本（「顧客DB」に学校区を足す） | ① DB `backend/scripts/sql/2026-12-04_update_log_2.2.346.sql` |
| 2 | 顧客DB の予備（② に届かないとき）も学校区を返す（`school`） | ① PHP `backend/src/handlers/databaseAction/database_order.php` |
| 3 | 顧客DB（注文）の一覧が学校区を返し、`school` で絞る（request は今までの database・database_list のまま。許可リストは変えない） | ② VPS `backend-express`（features/database/queries.ts・list.ts） |
| 4 | 顧客の編集（注文）に「学校区を入力」（モーダルで小・中 3つずつ）。顧客DB（注文）に「学校区で検索」。useDebounce を shared へ移した（顧客DB の5画面の読み込み先を直した。中身は同じ） | ① 画面 `frontend`（information/SchoolDistrictField.tsx（新規）・InformationEdit.tsx、database/DatabaseOrder.tsx・DatabaseKaeru.tsx・DatabaseResale.tsx・DatabaseBroker.tsx・DatabaseProperty.tsx・useDebounce.ts、shared/hooks/useDebounce.ts（新規）・shared/README.md・utils/version.ts） |

- 直したテーブル：master_data（学校区6列のコメントだけ。列の追加・削除は無い）。定義書の原稿 `backend/scripts/tabledef/tables/master_data.md`。
- ② の環境変数は足さない。

## 順序
```
1. GitHub で v2.2.346 を production へマージ（PR。v2.2.345 のあと）
2. ① SQL：2026-12-04_update_log_2.2.346.sql   ← ⚠️ 1回だけ。⚠️ 流す前に下の確認
3. ① PHP：database_order.php
4. ② VPS：取り込んで express-api を作り直す
5. ① 画面：ビルドして上げる
```
- ⚠️ 2〜4 はどの順でも画面は止まらない（今の画面は school を使わないだけ）。5 を 3・4 より先に上げると、学校区で検索しても絞られない（ほかの検索は動く）。

### 手順2　【① SQL】
⚠️ 先に列の今の定義を確かめる（MODIFY COLUMN は型を書き直すため）：
```sql
SHOW FULL COLUMNS FROM master_data WHERE Field LIKE 'desired_%school%';
```
6行とも Type が `text`・Collation が `utf8mb3_general_ci`・Null が `YES`・Default が `NULL` なら流してよい。⚠️ 違っていたら流さずに止めて相談。
```bash
mysql < 2026-12-04_update_log_2.2.346.sql
```
確かめる：
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SHOW FULL COLUMNS FROM master_data WHERE Field LIKE 'desired_%school%';
```
いちばん上が 2.2.346、6列の Comment に「希望の小学校区（第1希望）…」などが入り、Type・Collation が流す前と同じならよい。
- ⚠️ ALTER TABLE は master_data（約2.8万行）にかかる。コメントだけの変更なので通常は一瞬で終わる（ローカルは即時）。

### 手順3　【① PHP】
`backend/src/handlers/databaseAction/database_order.php` を上げる。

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
- `git log` が v2.2.346 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. トークン無しで 401 が返ること（① を通って ② に届いている）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=database_list&category=order&school=%E5%B0%8F"
   ```
   「認証が必要です」なら届いている。
2. 注文の顧客DB で、お客様の「編集」→ 表の下の方「土地の予算」の右の「学校区」に「学校区を入力」ボタンが出る。押すと小学校区・中学校区の欄が3つずつ開く。入れて「決定」→「保存」→ もう一度開くと残っている。
3. 顧客DB の「学校区で検索」（住所で検索の右）に学校区の名前の一部を入れると、一覧が絞られ、アドレスに `?school=…` が出る。再読み込みしても同じ。
4. 建売・中古の顧客DB の「住所で検索」なども、今までどおり打ち終わってから絞られる（useDebounce の読み込み先を変えただけ）。

## 確かめたこと（ローカル）
- ① を通した API 12/12：トークン無し 401。小学校区の最多（34件）・中学校区の最多（38件）・語の一部で、件数が DB を直接数えたもの（6列のどれかに空白を除いて含む・表示中・削除されていない）と一致し、全ページの id と並びが予備（POST database の全件を画面と同じ条件で絞ったもの）と一致。空白を混ぜても同じ。2つの学校区をまたいだ語では当たらない。school 無しは今までと同じ件数。① の PHP と同じ式の値が ② の school と一致
- 画面（Playwright）17/17：入っている学校区の表示・モーダルは入っている値で開く・6つの欄・キャンセルで捨てる・決定で表示が変わる（前後の空白を落とす）・決定だけでは DB は変わらない・保存で6つを送って DB に入る（空にした欄は NULL）・学校区で検索（打ち終わってから1回だけ読む・1件・URL・再読み込みで戻る・中学校区でも当たる・消した学校区では当たらない・空にすると URL から消える）・例外なし
- useDebounce の移動の確かめ 6/6：注文・建売・中古の顧客DB で、住所を打ち終わってから1回だけ読む・例外なし
- SQL をローカルに流して、6列のコメント・型・照合順序（utf8mb3_general_ci）・値の件数（小学校区① 1,374件・中学校区① 833件）が変わらないことを確認。定義書の原稿と実物の列（--check）は master_data で問題なし
- 型チェック（画面・②）・PHP の文法チェック

## 切り戻し
- ① の画面を前の版（v2.2.345）に戻す。② と ① の PHP は戻さなくてよい（school を返すだけで、使われなくなる）。
- コメントは戻さなくてよい（値・型は変えていない）。
