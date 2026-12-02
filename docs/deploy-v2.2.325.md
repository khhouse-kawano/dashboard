# デプロイ手順 v2.2.325　認知媒体（当社を知ったきっかけ・複数選択）／ホームページ反響の反響媒体をラストクリック媒体に

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 列 `awareness_media`（反響2表・顧客3表）、フォームの項目 `awareness`（form_table・form_database）、反響媒体の選択肢の表 `last_click_medium`（新規）、媒体マスタ（注文）に6件、更新履歴1行、業務ガイド5本、テーブル定義書10本 | ① DB `backend/scripts/sql/2026-12-01_update_log_2.2.325.sql` |
| 2 | 公開フォーム・見学クラウドの受付で認知媒体を保存し、反響媒体（response_medium）をラストクリック媒体にする。メール2通に「当社を知ったきっかけ」。顧客情報の読み込みに反響媒体の選択肢。反響一覧・取込・顧客情報の保存で `awareness_media` を扱う | ② VPS `backend-express`（features/inquiryMedia（新規）・campaignForm・kengakuCloud・information・list） |
| 3 | ② が落ちたときの予備（公開フォーム）・顧客情報の読み込み・反響一覧・保存の許可リスト | ① PHP `backend/src/core/allowed_columns.php`・`last_click.php`（新規）・`handlers/campaign_form.php`・`informationAction/information_order.php`・`information_spec.php`・`listAction/list_order.php`・`list_spec.php` |
| 4 | 顧客情報に「認知媒体」の欄（複数選択）、反響媒体の選択肢、取込で認知媒体を入れる、キャンペーン作成に「当社を知ったきっかけ」の項目 | Dashboard（frontend の build） |
| 5 | 公開フォームに「当社を知ったきっかけ」（モーダルで複数選択） | form_get（⚠️ git の外。build して各ブランドサイトへ） |
| 6 | 今あるフォーム（チラシなどを選ばせていたもの）を「当社を知ったきっかけ」に切り替える | ① DB `2026-12-01_awareness_form_switch_2.2.325.sql` |
| 7 | 今いる顧客の認知媒体を埋め、ホームページ反響の反響媒体をラストクリック媒体に直す | ① DB `2026-12-01_awareness_backfill_2.2.325.sql` |
| 8 | 見学クラウドの「ご予約のきっかけ(複数選択可)」を決まった名前で送る | GTM（担当者に依頼。`docs/gtm/`） |

## 順序
```
1. GitHub で v2.2.325 を production へマージ（PR）
2. ① SQL：2026-12-01_update_log_2.2.325.sql            ← ⚠️ 1回だけ（列が無いと ② が反響を保存できない。必ず最初）
3. ② VPS：取り込んで express-api を作り直す
4. ① PHP：7ファイルをアップロード
5. Dashboard の画面を build してアップロード
6. form_get を build して各ブランドサイトへアップロード
7. ① SQL：2026-12-01_awareness_form_switch_2.2.325.sql   ← ⚠️ 6 のあと
8. ① SQL：2026-12-01_awareness_backfill_2.2.325.sql      ← ⚠️ 3〜5 のあと。1回で足りる（何度流しても同じ）
9. GTM の担当者へ依頼（docs/gtm/GTM担当者への依頼_見学クラウド_v2.2.325.txt）
```
- ⚠️ 2 を最初に。② が `awareness_media` を書きに行ったとき、列が無いと反響ごと保存できない（Unknown column）。
- ⚠️ 7 は 6 のあと。先に流すと、古いフォームの画面では「ご予約のきっかけ」の欄が消え、新しい欄も出ない。
- ⚠️ 8 は 3〜5 のあと。流したあとに古い画面で取り込むと、その顧客の認知媒体が入らない（入らないだけで壊れはしない。顧客情報で直せる）。

### 手順2　【① SQL】
```bash
mysql < 2026-12-01_update_log_2.2.325.sql
```
- 末尾の確認の SELECT で、5つの表がどれも `filled = 0`（まだ空）で出ればよい。
- ```sql
  SELECT COUNT(*), SUM(order_flag), SUM(spec_flag) FROM last_click_medium;
  ```
  件数が 22 より多く（ラストクリック媒体 22 件＋今までの反響媒体）、注文と建売のどちらにも数が入っていればよい。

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
- `git log` が v2.2.325 のマージのコミットで、`STATUS` が `Up` のまま続けばよい（`Restarting` なら `dcp logs --tail 60 express-api`）。

### 手順4　【① PHP】
次の7ファイルをアップロードする。
- `backend/src/core/allowed_columns.php`（`awareness_media`）
- `backend/src/core/last_click.php`（⚠️ 新規）
- `backend/src/handlers/campaign_form.php`
- `backend/src/handlers/informationAction/information_order.php`
- `backend/src/handlers/informationAction/information_spec.php`
- `backend/src/handlers/listAction/list_order.php`
- `backend/src/handlers/listAction/list_spec.php`

### 手順5　【Dashboard の画面】
いつもどおり build して、アップロードする。

### 手順6　【form_get】
`C:/Users/shinji-kawano/react/form_get` で build して、いつもどおり各ブランドサイトのフォームの場所へアップロードする（変えたのは `src/components/Form.tsx`・`Confirm.tsx`・`publicForm.css`・`MultiSelect.tsx`（新規））。
```bash
npx tsc -b && npx vite build
```

### 手順7　【① SQL】フォームの切り替え
```bash
mysql < 2026-12-01_awareness_form_switch_2.2.325.sql
```
- 「ご予約のきっかけ」にチラシを含む選択肢を出しているフォームを、「当社を知ったきっかけ」（複数選択）に切り替える。ローカルでは 312 件が切り替わり、11 件はそのまま（「ご予約のきっかけ」を特典の選択などに使っているフォーム）。
- 末尾の確認の SELECT で、`awareness_on` が切り替えた数、`medium_on` が残したフォームの数になっていればよい。

### 手順8　【① SQL】今いる顧客の認知媒体
```bash
mysql < 2026-12-01_awareness_backfill_2.2.325.sql
```
- 流す前の値は `master_data_media_bk_20261201`・`master_data_kaeru_media_bk_20261201` に残る。戻すときは SQL の末尾の「戻し方」。
- 途中の「確認（流す前の見込み）」と「確認（流したあと）」の件数を見比べる。ローカルでは、注文 25,558 件に認知媒体が入り 273 件の反響媒体がラストクリック媒体に、建売 10,663 件に入り 229 件が直った。

### 手順9　【GTM】
`docs/gtm/GTM担当者への依頼_見学クラウド_v2.2.325.txt` をそのまま送る（タグの全文が入っている。`docs/gtm/gtm_reserve_save_v5.html` と同じ中身）。
- 今のタグのままでも、② は「ご予約のきっかけ(複数選択可)」の見出しの名前で読むので取り込める。差し替えは名前をそろえるため。

## 終わったら（動作確認）
1. 公開フォーム（切り替えたキャンペーン）を開き、「当社を知ったきっかけ」を押すとモーダルが開き、複数選べる。× と「閉じる」で閉じ、選んだものが欄の下に札で出る。
2. テストで送る：確認画面と、サンクスメール・社内通知に「当社を知ったきっかけ：A、B」が出る。反響一覧の反響内容にも同じ行が出る。
3. 反響一覧でその反響を取り込み、顧客情報を開く：「認知媒体」に選んだものが札で出る。反響媒体はラストクリック媒体（広告から来ていなければ「自然検索」「直接」「ホームページ反響」など）。
4. 顧客情報で認知媒体を足す・外す →「保存」→ 開き直して残っている。
5. ポータル（SUUMO など）の反響を取り込むと、認知媒体にポータル名が入る。

## 切り戻し
- 画面・② を前の版に戻しても、列が残るだけで動く。
- form_get を前の版に戻すと、切り替えたフォームでは「当社を知ったきっかけ」の欄が出ず、「ご予約のきっかけ」も出ない。戻すときは手順7の SQL の末尾の「戻し方」も流す。
- 顧客の認知媒体・反響媒体は手順8の「戻し方」で戻せる。
