# デプロイ手順 v2.2.380 エリア別LP：姶良の店舗・モデルハウスが地図の日本の外（アフリカの沖）に出る不具合

| 対象 | 変わるもの |
|---|---|
| ① SQL | update_log 1行 |
| ② VPS・① PHP | なし |
| ① 画面 | `version.ts`（2.2.380） |
| kh-house.jp | LP（`/area/assets/area.js` と4つの index.html）を作り直して上げる |

## 順序
```
1. GitHub で v2.2.380 を production へマージ（PR）
2. ① SQL：2026-12-11_update_log_2.2.380.sql
3. ① 画面：npm run build → /dashboard/
4. kh-house.jp：LP_GOOGLE_MAPS_KEY="キー" node lp/area/build.mjs → /area/ に上書き
```

## 原因と直し
- kh-house.jp の店舗・モデルハウスのページの地図の情報（model_list）で、姶良（姶良市脇元491-1：姶良店・姶良展示場の平屋と2階建て）だけ緯度・経度が空（null）。
- LP は Number(null) = 0 として緯度0・経度0（アフリカの沖、ギニア湾）に印を立てていた。
- 直し：住所ごとの補正（PIN_FIX）に「姶良市脇元491-1 → 31.70766348294179, 130.61425539599」（利用者の指定）を入れた。空の緯度・経度と日本の外（緯度24〜46・経度122〜154の外）の印は出さない。
- ⚠️ 本当の直しは kh-house.jp の管理画面で姶良の店舗の位置を入れること（ホームページの地図にも出ていないはず）。入ったあとも補正はそのまま使える。

## 確かめたこと（ローカル）
- `bk/ui380.cjs` 69項目 OK。鹿児島エリアの地図に姶良の印が姶良市に立ち、日本の外の印が無いことを画像で確認。

## 学ぶべき知識（この版の作業から）
### Docker
1. LP はコンテナを使わない静的なページ。ビルドは手元の node だけ。
2. 版の SQL はいつもどおり docker cp → mariadb で流す。
3. ② を変えない版でも update_log は必ず作る（画面の更新履歴が欠ける）。
### Linux
1. 小数の座標はそのまま文字で持つ（丸めると数メートルずれる）。
2. `node --check` で JS の文法だけを確かめられる。
3. 画像の確認は Playwright の要素スクリーンショットで地図だけを撮る。
### Express
1. この版は ② を変えていない。
2. 外のデータ（ホームページ）は空や誤りがある前提で受ける。② の API でも同じ（zod で弾く）。
3. 補正の表はコードに置くと版で管理できる。件数が増えたら DB に移す。
### SQL
1. NULL を数に変えると 0 になる言語が多い（JS の Number(null) も 0）。SQL の COALESCE(lat, 0) も同じ落とし穴。
2. 緯度・経度の妥当な範囲（日本なら緯度24〜46・経度122〜154）で弾くのが簡単な守り。
3. 位置の列は NULL を許すなら、読む側で必ず NULL を見る。
### React
1. Dashboard の地図も、緯度・経度が空の点は描かない（LeadMap・EstateMap は lat/lng が数のときだけ）。
2. Leaflet と Google マップで同じ印のデータを使うため、印を作る処理（toMarkers）を1つにした。
3. 地図の範囲は fitBounds。外れた点が1つあると地図全体が世界地図になる。

## 変更したコード（レビュー用）
```diff
warning: in the working copy of 'frontend/src/utils/version.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'lp/area/src/assets/area.js', LF will be replaced by CRLF the next time Git touches it
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index 003d9334f..dc47a0c4a 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.379';
+export const newVersion = '2.2.380';
diff --git a/lp/area/src/assets/area.js b/lp/area/src/assets/area.js
index 653fbd78d..7b26043ce 100644
--- a/lp/area/src/assets/area.js
+++ b/lp/area/src/assets/area.js
@@ -450,6 +450,10 @@
   // ---------------------------------------------------------------
   var LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/';
   var PIN_BASE = 'https://kh-house.jp/wp-content/themes/kokubu';
+  /** ホームページの地図の情報で緯度・経度が入っていない所（住所 → [緯度, 経度]）。v2.2.380 利用者の指示 */
+  var PIN_FIX = {
+    '姶良市脇元491-1': [31.70766348294179, 130.61425539599]
+  };
   var shopsCache = {};
   var loadScript = function (src) {
     return new Promise(function (resolve, reject) {
@@ -541,8 +545,11 @@
     /** 地図の印（緯度・経度・印の絵・吹き出しの中身）にする */
     var toMarkers = function (pins) {
       return pins.map(function (p) {
-        var lat = Number(p.lat), lng = Number(p.lng);
-        if (!isFinite(lat) || !isFinite(lng)) return null;
+        var fix = PIN_FIX[String(p.address || '').trim()];
+        var lat = fix ? fix[0] : Number(p.lat), lng = fix ? fix[1] : Number(p.lng);
+        // ⚠️ 緯度・経度が空（null）だと Number(null) = 0 になり、アフリカの沖に印が立つ。日本の外は出さない
+        if (p.lat === null || p.lng === null) { if (!fix) return null; }
+        if (!isFinite(lat) || !isFinite(lng) || lat < 24 || lat > 46 || lng < 122 || lng > 154) return null;
         var icon = /^\/img\/common\/imgPinMap0[1-4]\.png$/.test(p.icon || '') ? PIN_BASE + p.icon : PIN_BASE + '/img/common/imgPinMap03.png';
         var box = document.createElement('div');
         box.className = 'al-shops__pop';
```
