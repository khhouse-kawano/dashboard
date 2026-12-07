# デプロイ手順 v2.2.323　かえるホームの物件 API の合い言葉が ② に届かなかったのを直す

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行 | ① DB `backend/scripts/sql/2026-12-01_update_log_2.2.323.sql` |
| 2 | ② に `KAERU_PROPERTY_API_KEY` を渡す（`environment:` に1行足した） | ② VPS `docker-compose.prod.yml` |
| 3 | 版の番号だけ | Dashboard（frontend の build。`version.ts`） |

## 何が起きていたか
- 本番の ② は、`.env.prod` の変数を全部受け取るのではなく、`docker-compose.prod.yml` の `environment:` に書いた変数だけを受け取る。
- v2.2.322 で `KAERU_PROPERTY_API_KEY` をここに書き忘れたため、`.env.prod` に合い言葉を入れても ② には空で届き、正しい合い言葉でも 401 になっていた。
- ② のコードの変更はありません（`docker-compose.prod.yml` だけ）。ローカル用の `docker-compose.yml` にも開発用のダミーの合い言葉を足した（本番には関係しない）。

## 順序
```
1. GitHub で v2.2.323 を production へマージ（PR）
2. ① SQL：2026-12-01_update_log_2.2.323.sql   ← ⚠️ 1回だけ
3. ② VPS：取り込んで express-api を起動し直す（build は不要だが、いつもの手順でよい）
4. Dashboard の画面を build してアップロード
```

### 手順2　【① SQL】
```bash
mysql < 2026-12-01_update_log_2.2.323.sql
```

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
git log -1 --oneline
```
```bash
dcp up -d express-api
dcp ps express-api
```
- ⚠️ `up -d` で ② を作り直さないと、新しい `environment:` が読まれません。
- ⚠️ `.env.prod` の `KAERU_PROPERTY_API_KEY`（32文字以上）は v2.2.322 で入れたものをそのまま使います。
- 合い言葉が ② に届いたかの確認（値は出さずに文字数だけ）：
  ```bash
  dcp exec express-api sh -c 'printf %s "$KAERU_PROPERTY_API_KEY" | wc -c'
  ```
  32 以上の数が出ればよいです（0 なら届いていない）。

### 手順4　【Dashboard の画面】
いつもどおり build して、アップロードします（`src/utils/version.ts` だけ）。

## 終わったら（動作確認）
```bash
curl -s -H "Authorization: Bearer <合い言葉>" "https://api.khg-marketing.info/api/kaeru/properties?display_flag=1"
```
`{"status":"ok","count":…` が返ればよいです。

## 切り戻し
- `docker-compose.prod.yml` を前の版に戻すと、API はまた全部 401 になります（ほかの機能には影響しません）。
