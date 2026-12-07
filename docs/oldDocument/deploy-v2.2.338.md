# デプロイ手順 v2.2.338　広告流入の着地に、流入の地域（国・都道府県）を記録する（テーブルと ② だけ）

⚠️ v2.2.337 のあと（v2.2.338 のブランチは v2.2.337 から切ってある）。⚠️ 画面は変えない（version.ts だけ）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | `tracking_touches` に `geo_country`（国）・`geo_pref`（都道府県）を足す | ① DB `backend/scripts/sql/2026-12-03_tracking_touches_geo.sql` |
| 2 | 更新履歴1行・テーブル定義書（tracking_touches） | ① DB `backend/scripts/sql/2026-12-03_update_log_2.2.338.sql` |
| 3 | 着地の受け付けで IP から国・都道府県を引いて保存する（IP は保存しない）。DB-IP の表を月に1回取ってきて、日本の行だけの小さな表（jp-pref.json）にする | ② VPS `backend-express`（features/tracking/geoip.ts（新規）・tracking/touch.ts・server.ts・Dockerfile）・`docker-compose.prod.yml`（geoip-data ボリューム） |
| 4 | 版の番号だけ | ① 画面 `frontend`（utils/version.ts） |

- ② の環境変数は足さない。⚠️ ② は外（https://download.db-ip.com）へ CSV を取りに行く（約130MB を流しながら読み、日本の行だけ残す。メモリに全部は載せない）。

## 順序
```
1. GitHub で v2.2.338 を production へマージ（PR。v2.2.337 のあと）
2. ① SQL：2026-12-03_tracking_touches_geo.sql   ← ⚠️ ② より先（列が無いと、着地の保存が失敗する）
3. ① SQL：2026-12-03_update_log_2.2.338.sql     ← ⚠️ 1回だけ
4. ② VPS：取り込んで express-api を作り直す（新しいボリューム geoip-data ができる）
5. ① 画面：ビルドして上げる（版の番号だけ）
```

### 手順2・3　【① SQL】
```bash
mysql < 2026-12-03_tracking_touches_geo.sql
mysql < 2026-12-03_update_log_2.2.338.sql
```
- 1本目の最後の `SHOW COLUMNS` に2行（geo_country・geo_pref）出ればよい。何度流してもよい。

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
- `git log` が v2.2.338 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。
- 起動の直後に、② が DB-IP の表を取りに行く（1〜数分）。終わったかをログで見る：
  ```bash
  dcp logs --since 10m express-api | grep geoip
  ```
  - `geoip: 地域の表を作りました（dbip-city-lite-2026-12・IPv4 ○○・IPv6 ○○）` が出ればよい。
  - `geoip: 都道府県に直せなかった名前 …` が出たら、その名前を知らせてください（対応表に足します。そのあいだは、その地域の流入は「日本・都道府県なし」で記録されます）。
  - `geoip: … を取れませんでした` が続くときは、VPS から外へ出られるかを確かめてください（着地の記録そのものは止まりません。地域が空になるだけ）。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. 翌日以降に ① で、地域が入っているかを見る：
   ```sql
   SELECT geo_pref, COUNT(*) FROM tracking_touches WHERE created_at >= CURDATE() GROUP BY geo_pref ORDER BY 2 DESC;
   ```
   鹿児島県・熊本県などが並び、NULL（海外・分からない）が少しあればよい。全部が NULL なら手順4のログを見る。

## 確かめたこと（ローカル）
- DB-IP と同じ形の CSV からの取り込み・IP の引き方の単体テスト 27/27（県名の揺れ（Ōsaka・Kumamoto Prefecture・Miyazaki-ken・日本語）、IPv6、海外、読めない IP、表が無いとき）
- ② の受け付け（POST /api/track/touch。本番と同じくブラウザから ② へ直接）に送り、地域が保存されること・表が無いときも保存されて地域が NULL になること
- ⚠️ DB-IP から実際に取ってくるところは、ローカルでは外へ出られないため確かめていない。手順4のログで確かめる。

## 切り戻し
- ② を前の版に戻す（列は残ってよい。NULL のままになるだけ）。
