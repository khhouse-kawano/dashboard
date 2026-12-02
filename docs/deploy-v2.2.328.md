# デプロイ手順 v2.2.328　事前アンケートの迷惑送信（ボット）対策を ② でも行う

⚠️ v2.2.325〜v2.2.327 を先に上げること（v2.2.328 のブランチは v2.2.327 から切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・業務ガイド1本（反響一覧に「事前アンケートの迷惑送信」）。テーブルは変えない | ① DB `backend/scripts/sql/2026-12-02_update_log_2.2.328.sql` |
| 2 | 事前アンケートのページ：開いたときに ② から合い札を受け取り、回答と一緒に送る（おとり欄の値も送る）。ブラウザの中の確認（直していただいた版）はそのまま | ① `https://khg-marketing.info/survey_<ブランド>/index.html` の8か所（`backend/forms/survey/index.html` を同じものを置く） |
| 3 | 受付で確かめる：合い札（ページを開いた証明・開いてから20秒以上・24時間以内）・おとり欄・メールアドレス（形・使い捨てやダミーのドメイン）・記入欄の URL や HTML・同じメールアドレス（10分以内は1件・同じ日は3件まで）。新しい request `before_survey_token`（合い札） | ② VPS `backend-express`（features/beforeSurvey/guard.ts（新規）・entry.ts・features/survey/link.ts・gateway/registry.ts） |

## 順序
```
1. GitHub で v2.2.328 を production へマージ（PR。v2.2.327 のあと）
2. ① SQL：2026-12-02_update_log_2.2.328.sql   ← ⚠️ 1回だけ
3. ① 事前アンケートのページ（8か所）を上げる   ← ⚠️ 必ず ② より先
4. ② VPS：取り込んで express-api を作り直す
```
- ⚠️ **3（ページ）を 4（②）より先に。** ② を先に上げると、古いページ（合い札を付けない）から送ったお客様の回答も「ボット」とみなして捨ててしまう。
  新しいページは、古い ② でも今までどおり受け付けられる（合い札・おとり欄の値は古い ② では無視される）。
- ⚠️ 4 のあと、上げる前からページを開きっぱなしだったお客様は、送ると捨てられる（合い札が無いため）。数分〜数時間のあいだだけで、ページを開き直せば送れる。
- `SURVEY_LINK_SECRET`（② の .env.prod）は新しく足さなくてよい。面談アンケートのリンクと同じ鍵を、用途を分けて使う（未設定でも DB の接続情報から作った鍵で動く）。
- ① の PHP（許可リスト）は変えない（ページは ② へ直接送る。今の回答の送信と同じ道）。

### 手順2　【① SQL】
```bash
mysql < 2026-12-02_update_log_2.2.328.sql
```

### 手順3　【① 事前アンケートのページ】
`backend/forms/survey/index.html` を、次の8か所に `index.html` として上げる（8か所とも同じファイル）。
```
/survey_kh/  /survey_khg/  /survey_djh/  /survey_nagomi/  /survey_fh/  /survey_pg/  /survey_jh/  /survey_2l/
```
- ⚠️ Downloads/survey の版（直していただいた版）に、合い札と おとり欄の値を送る処理を足したもの。Downloads の版ではなく、リポジトリの版を上げる。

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
- `git log` が v2.2.328 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

## 終わったら（動作確認）
1. 合い札が返ること：
   ```bash
   curl -s -X POST https://api.khg-marketing.info/api/gateway -H "Content-Type: application/json" -d '{"request":"before_survey_token"}'
   ```
   `{"status":"ok","token":"…"}` が返ればよい。
2. いずれかの `survey_<ブランド>/index.html` を開き、20秒以上たってから答えて送る → 完了の画面が出て、通知メールが届き、反響一覧の事前アンケートにも出る。
3. 止めた送信は ② のログで確かめられる：
   ```bash
   dcp logs --since 24h express-api | grep before_survey_entry
   ```
   「迷惑送信とみなして捨てました reason=…」（honeypot・token_missing・token_invalid・duplicate）、「受け付けませんでした reason=…」（too_fast・token_expired・mail・spam_…・per_day）が出る。

## 切り戻し
- ② だけ前の版に戻せば、今までどおりすべて受け付ける（新しいページから送られても、合い札は無視される）。
