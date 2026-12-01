# デプロイ手順 v2.2.322　かえるホームの物件を渡す API

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・定義書（kaeru_estate_property の「読むもの」に API を追記。表の変更は無し） | ① DB `backend/scripts/sql/2026-12-01_update_log_2.2.322.sql` |
| 2 | 新しい API（GET）：`/api/kaeru/properties`（一覧）・`/api/kaeru/properties/{物件番号}`（1件）。合い言葉 `KAERU_PROPERTY_API_KEY` | ② VPS `features/kaeruEstateApi.ts`（新規）・`app.ts`・`config/env.ts`・`.env.prod`（変数を足す） |
| 3 | 版の番号だけ | Dashboard（frontend の build。`version.ts`） |

- ① PHP の変更はありません（GET の口は ② に直接。① の許可リストにも入れていません）。
- ⚠️ v2.2.321（表 `kaeru_estate_property` を作る）のデプロイが先に済んでいること。

## ② VPS の `.env.prod` に足す変数
| 変数名 | 中身 |
|---|---|
| `KAERU_PROPERTY_API_KEY` | API の合い言葉（**32文字以上**）。呼ぶ側のサーバーにも同じ値を渡す |

- ⚠️ 未設定・32文字より短いときは、API はすべて 401 になります（開きっぱなしにはなりません）。起動のログに `kaeru property api: KAERU_PROPERTY_API_KEY が無いか 32文字より短いので、すべて 401 にします` と出ます。
- ⚠️ 合い言葉はリポジトリ・チャット・URL に書かないでください。

## 順序
```
1. GitHub で v2.2.322 を production へマージ（PR）
2. ① SQL：2026-12-01_update_log_2.2.322.sql   ← ⚠️ 1回だけ
3. ② VPS：.env.prod に KAERU_PROPERTY_API_KEY を足してから、build・up
4. Dashboard の画面を build してアップロード
```

### 手順2　【① SQL】更新履歴・定義書
```bash
mysql < 2026-12-01_update_log_2.2.322.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
git log -1 --oneline
```
`.env.prod` に `KAERU_PROPERTY_API_KEY=（32文字以上）` の1行を足します（エディタで。値は画面に出さない）。
```bash
dcp build express-api
```
```bash
dcp up -d express-api
dcp ps express-api
```
- `git log` が v2.2.322 のマージのコミットならよいです。`STATUS` が `Up` のまま続けばよいです（`Restarting` なら `dcp logs --tail 60 express-api`）。
- 届いたかの確認（合い言葉なし）：
  ```bash
  curl -s https://api.khg-marketing.info/api/kaeru/properties
  ```
  `合い言葉が違うか、ありません` が返ればよいです。
- 合い言葉ありの確認（VPS の中で。⚠️ 合い言葉を画面・履歴に残さないよう、.env.prod から読んで渡す）：
  ```bash
  curl -s -H "Authorization: Bearer $(grep '^KAERU_PROPERTY_API_KEY=' ~/dashboard/.env.prod | cut -d= -f2-)" 'https://api.khg-marketing.info/api/kaeru/properties?display_flag=1' | head -c 300
  ```
  `{"status":"ok","count":…` が返ればよいです。

### 手順4　【Dashboard の画面】
いつもどおり build して、アップロードします（`src/utils/version.ts` だけ）。

## API の使い方（呼ぶ側に渡す内容）
- 送り先：`https://api.khg-marketing.info/api/kaeru/properties`
- ヘッダー：`Authorization: Bearer <合い言葉>`（⚠️ URL の `?key=` では受けません）
- ⚠️ ほかのサーバーから呼ぶ前提です。ブラウザ（サイトの JavaScript）からは呼べません（CORS を付けていない。合い言葉が見えてしまうため）。
- 1分に60回まで（同じ接続元）。

| 呼び方 | 返すもの |
|---|---|
| `GET /api/kaeru/properties` | 最新の CSV に載っている物件すべて（2026-12-01 のローカルで475件・275KB） |
| `GET /api/kaeru/properties?display_flag=1` | 公開の物件だけ（同じく165件・97KB） |
| `GET /api/kaeru/properties/{物件番号}` | 1件（無い・CSV から消えた物件は 404） |

返事の形：
```json
{ "status": "ok", "count": 165, "properties": [ { …1件… } ] }
{ "status": "ok", "property": { …1件… } }
```

1件の項目（値はすべて文字。DB のまま）：

| キー | 中身 |
|---|---|
| `estate_id` | 物件番号 |
| `price` | 物件価格（万円。例 `2280.0000`） |
| `address1`・`address2`・`address3` | 物件所在地１〜３ |
| `property_name` | 物件名称 |
| `lat`・`lng` | 物件緯度・物件経度 |
| `line_name` | 路線 |
| `feature_text` | 特徴フリースペース |
| `display_flag` | 物件表示設定フラグ（`1`＝公開・`2`＝非公開） |
| `layout` | 間取り |
| `built_month` | 築年月 |
| `land_area`・`building_area` | 土地面積・建物面積 |
| `image_url` | 1枚目の画像（`https://www.kaeruhome.jp/photo/property/{物件番号}/img_{物件番号}_01.jpg`）。2枚目以降は `_02`・`_03`… と続く（枚数は物件ごとに違い、API では返さない） |

エラー：401（合い言葉が違う・無い）・400（display_flag や物件番号の形が違う）・404（物件が無い）・429（回数の上限）・500。

## 終わったら（動作確認）
1. 手順3の2つの curl が、それぞれ 401 と `status: ok` を返す。
2. ② のログに `kaeru property api: 一覧 … count=…` が出る（合い言葉は残らない）。

## 切り戻し
- ② を前の版に戻すと、API が無くなります（ほかの機能には影響しません）。
- `.env.prod` の `KAERU_PROPERTY_API_KEY` を消すと、API はすべて 401 になります（止めたいときはこれだけでよい）。
