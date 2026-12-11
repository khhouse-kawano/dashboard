# デプロイ手順 v2.2.380 エリア別LP：姶良の店舗・モデルハウスの地図の位置・エリア名を大きく打ち出す

| 対象 | 変わるもの |
|---|---|
| ① SQL | update_log 1行・業務ガイドの記事 |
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

## エリア名を打ち出す（v2.2.380 の追加）
- ファーストビューの写真の上に白い文字で、県名の英字（KAGOSHIMA など・半透明で大きく）、「（県名）で／注文住宅を建てるなら／国分ハウジングへ！」、小さなコピーを重ねた（taiyodesign.co.jp・一条工務店のエリアページを参考）。写真の下に暗いグラデーションを敷いて文字を読めるようにした。
- 写真の横（スマホは下）は「鹿児島・宮崎 着工棟数No.1」と契約数・ボタン（No.1 は少し小さく）。
- スマホは写真を縦長（幅の132%・最大720px）にし、左端から右端へゆっくり動かして（少しずつ引く）全体を見せる。「動きを減らす」設定では動かさない。写真の説明（施工実例 …）は左上へ。
- 見出しに県名：「（県名）で選ばれる 豊富なラインナップ」「（県名）の気候に応える 国分ハウジングの性能」「（県）の 店舗・モデルハウス」「（県）のお近くの店舗へ 来場予約する」。build.mjs が {{AREA_EN}}・{{AREA_SHORT}}・{{PREF}} を入れる。
- 業務ガイドの記事「エリア別LP（kh-house.jp）」に、写真の文字と見出しの県名を足した。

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
warning: in the working copy of 'lp/area/build.mjs', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'lp/area/src/assets/area.css', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'lp/area/src/index.html', LF will be replaced by CRLF the next time Git touches it
diff --git a/lp/area/build.mjs b/lp/area/build.mjs
index d08b6ee7e..23c1a37cb 100644
--- a/lp/area/build.mjs
+++ b/lp/area/build.mjs
@@ -27,6 +27,9 @@ const template = readFileSync(join(src, 'index.html'), 'utf8');
 for (const [area, pref] of Object.entries(AREAS)) {
   const html = template
     .replaceAll('{{AREA}}', area)
+    .replaceAll('{{AREA_EN}}', area.toUpperCase())
+    .replaceAll('{{AREA_SHORT}}', pref.replace(/県$/, ''))
+    .replaceAll('{{PREF}}', pref)
     .replaceAll('{{TITLE}}', `${pref}で注文住宅を建てるなら｜鹿児島・宮崎 着工棟数No.1｜【公式】国分ハウジング`)
     .replaceAll('{{DESCRIPTION}}', `${pref}で家づくりをお考えの方へ。鹿児島・宮崎 着工棟数No.1の国分ハウジング。平屋・2階建て・Fit のラインナップ、高性能な標準仕様、オーナー様の声、お近くの店舗への来場予約。`)
     .replaceAll('{{BUILD}}', build)
diff --git a/lp/area/src/assets/area.css b/lp/area/src/assets/area.css
index 8d69ff53b..e0b984081 100644
--- a/lp/area/src/assets/area.css
+++ b/lp/area/src/assets/area.css
@@ -52,20 +52,36 @@ p { margin: 0; }
 
 /* ファーストビュー */
 .al-fv { position: relative; display: grid; background: var(--al-tint); overflow: hidden; }
-.al-fv__photo { position: relative; height: 56vw; max-height: 560px; overflow: hidden; background: #d9d3c7; }
+.al-fv__photo { position: relative; height: 132vw; max-height: 720px; overflow: hidden; background: #d9d3c7; }
 .al-slide { position: absolute; inset: 0; margin: 0; opacity: 0; transition: opacity 1.6s ease; }
 .al-slide.is-active { opacity: 1; z-index: 1; }
 .al-slide img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 45%; display: block; transform: scale(1.06); }
 .al-slide.is-active img { animation: al-zoom 7s ease-out forwards; }
 @keyframes al-zoom { from { transform: scale(1.06); } to { transform: scale(1); } }
-.al-slide figcaption { position: absolute; left: 14px; bottom: 12px; font-size: 11px; letter-spacing: .08em; color: #fff; background: rgba(0,0,0,.38); padding: 3px 10px; border-radius: 999px; }
+.al-slide figcaption { position: absolute; z-index: 3; left: 14px; top: 12px; font-size: 11px; letter-spacing: .08em; color: #fff; background: rgba(0,0,0,.38); padding: 3px 10px; border-radius: 999px; }
 .al-slide__dots { position: absolute; right: 14px; bottom: 14px; z-index: 3; display: flex; gap: 7px; }
 .al-slide__dots button { width: 8px; height: 8px; padding: 0; border: 0; border-radius: 999px; background: rgba(255,255,255,.55); cursor: pointer; transition: width .4s, background .4s; }
 .al-slide__dots button.is-active { width: 22px; background: #fff; }
+/* v2.2.380 スマホは縦長の枠なので、写真を左右にゆっくり動かして全体を見せる（左端 → 右端・少しずつ引く） */
+@media (max-width: 899px) {
+  .al-slide img { object-position: 0% 50%; }
+  .al-slide.is-active img { animation: al-pan 6.5s ease-in-out forwards; }
+  .al-slide figcaption { top: 12px; bottom: auto; }
+}
+@keyframes al-pan { from { object-position: 0% 50%; transform: scale(1.08); } to { object-position: 100% 50%; transform: scale(1); } }
 @media (prefers-reduced-motion: reduce) { .al-slide { transition: none; } .al-slide.is-active img { animation: none; transform: none; } }
 .al-fv__body { padding: 28px 22px 40px; }
-.al-fv__lead { font-size: 13px; color: var(--al-sub); letter-spacing: .12em; }
-.al-fv__title { margin-top: 8px; font-size: 30px; line-height: 1.35; letter-spacing: .06em; }
+/* v2.2.380 エリア名を大きく */
+.al-fv__over { position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column; justify-content: flex-end; padding: 24px 20px 56px; color: #fff; pointer-events: none; background: linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,.55) 100%); }
+.al-fv__areaEn { margin: 0; font-family: "Outfit", sans-serif; font-weight: 700; font-size: clamp(40px, 12vw, 96px); line-height: .95; letter-spacing: .02em; color: rgba(255,255,255,.55); }
+.al-fv__catch { margin: 8px 0 0; font-family: "Zen Kaku Gothic New", sans-serif; font-weight: 900; font-size: 27px; line-height: 1.45; letter-spacing: .04em; text-shadow: 0 2px 12px rgba(0,0,0,.35); }
+.al-fv__catch span { display: block; }
+.al-fv__catch b { font-size: 1.2em; }
+.al-fv__copy { margin: 12px 0 0; font-size: 12px; line-height: 1.9; letter-spacing: .05em; text-shadow: 0 1px 6px rgba(0,0,0,.4); }
+@media (min-width: 900px) { .al-fv__over { padding: 40px 44px 64px; } .al-fv__catch { font-size: 40px; } .al-fv__copy { font-size: 14px; } }
+@media (max-width: 899px) { .al-fv__copy br { display: none; } }
+.al-sec__area { display: block; font-size: .8em; color: var(--al-cta); letter-spacing: .06em; margin-bottom: 2px; }
+.al-fv__title { margin-top: 14px; font-size: 20px; line-height: 1.35; letter-spacing: .06em; }
 .al-fv__title span { display: block; }
 .al-fv__title em { font-style: normal; color: var(--al-gold); font-size: 1.5em; margin-left: .15em; font-family: "Zen Kaku Gothic New", serif; }
 .al-fv__note { font-size: 11px; color: var(--al-sub); margin-top: 2px; }
@@ -79,7 +95,7 @@ p { margin: 0; }
   .al-fv { grid-template-columns: 1.25fr 1fr; min-height: calc(100vh - var(--al-head)); max-height: 820px; }
   .al-fv__photo { height: auto; max-height: none; }
   .al-fv__body { align-self: center; padding: 48px 56px; }
-  .al-fv__title { font-size: 46px; }
+  .al-fv__title { font-size: 26px; }
   .al-fv__statText { font-size: 20px; }
   .al-fv__statText b { font-size: 48px; }
   .al-fv__badge { top: auto; bottom: 28px; right: auto; left: calc(55.5% - 160px); width: 140px; padding: 10px; }
diff --git a/lp/area/src/index.html b/lp/area/src/index.html
index 678c2feeb..fd880ddec 100644
--- a/lp/area/src/index.html
+++ b/lp/area/src/index.html
@@ -72,9 +72,14 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
         <figcaption>施工実例　出水市 S様邸</figcaption>
       </figure>
       <div class="al-slide__dots" data-slide-dots></div>
+      <!-- v2.2.380 写真の上に白い文字でエリア名とタイトル（taiyodesign.co.jp・一条工務店のエリアページを参考）。{{…}} は build.mjs が入れる -->
+      <div class="al-fv__over">
+        <p class="al-fv__areaEn" aria-hidden="true">{{AREA_EN}}</p>
+        <p class="al-fv__catch"><span><b>{{PREF}}</b>で</span><span>注文住宅を建てるなら</span><span>国分ハウジングへ！</span></p>
+        <p class="al-fv__copy">{{AREA_SHORT}}の気候と暮らしを知りつくした地元の住宅会社が、<br>家族の毎日にちょうどいい住まいを、無理のない予算でかたちにします。</p>
+      </div>
     </div>
     <div class="al-fv__body">
-      <p class="al-fv__lead">家族の毎日を、いちばん近くで。</p>
       <h1 class="al-fv__title"><span>鹿児島・宮崎</span><span>着工棟数<em>No.1</em></span></h1>
       <p class="al-fv__note">※2025年度(株)住宅産業研究所調べ</p>
       <div class="al-fv__stat" data-stat hidden>
@@ -119,7 +124,7 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
   <section class="al-sec" id="lineup">
     <div class="al-wrap">
       <p class="al-sec__en">LINEUP</p>
-      <h2 class="al-sec__title">豊富なラインナップ</h2>
+      <h2 class="al-sec__title"><span class="al-sec__area">{{AREA_SHORT}}で選ばれる</span>豊富なラインナップ</h2>
       <p class="al-sec__lead">暮らし方に合わせて選べる、3つのスタイル。<br>どれも国分ハウジングの高性能な標準仕様でお届けします。</p>
       <div class="al-lineup">
         <article class="al-card">
@@ -288,7 +293,7 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
   <section class="al-sec al-sec--tint" id="performance">
     <div class="al-wrap">
       <p class="al-sec__en">PERFORMANCE</p>
-      <h2 class="al-sec__title">国分ハウジングの性能</h2>
+      <h2 class="al-sec__title"><span class="al-sec__area">{{AREA_SHORT}}の気候に応える</span>国分ハウジングの性能</h2>
       <p class="al-sec__lead">「夏涼しくて冬暖かい」そんな当たり前の住まいを。<br>他社ではオプションになる設備の多くが、標準仕様です。</p>
       <div class="al-perf">
         <article class="al-perf__item">
@@ -384,7 +389,7 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
   <section class="al-sec al-shops" id="shops" data-shops>
     <div class="al-wrap">
       <p class="al-sec__en">SHOP &amp; MODEL HOUSE</p>
-      <h2 class="al-sec__title">店舗・モデルハウス</h2>
+      <h2 class="al-sec__title"><span class="al-sec__area">{{PREF}}の</span>店舗・モデルハウス</h2>
       <p class="al-sec__lead">お近くの店舗・モデルハウスで、実際の住まいを体感してください。</p>
       <div class="al-shops__tabs" role="tablist" data-shops-tabs>
         <button type="button" role="tab" data-shops-area="kagoshima">鹿児島エリア</button>
@@ -413,7 +418,7 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
   <section class="al-sec" id="reserve">
     <div class="al-wrap al-wrap--narrow">
       <p class="al-sec__en">RESERVATION</p>
-      <h2 class="al-sec__title">来場予約する</h2>
+      <h2 class="al-sec__title"><span class="al-sec__area">{{PREF}}のお近くの店舗へ</span>来場予約する</h2>
       <!-- 上の注意書き（文は Dashboard のキャンペーン設定から読んで差し替える。読めないときはこの文のまま）。v2.2.379 リード文と特典の枠は外した（利用者の指示） -->
       <p class="al-notice" data-form-notice>時間を指定してじっくりヒアリングをご希望の方や、初めてのご予約で特典をご希望の方は、必ず事前のご予約をお願いいたします。また「来場希望日」 欄で ”翌日” を希望される場合は、”前日18:00まで” にご予約ください。※当日のご予約はご来場希望の店舗へ直接お電話ください。ご予約の皆さまへスムーズなご案内をさせていただくため、ご理解・ご協力のほどお願いいたします。弊社からの、予約の確認をもってご予約の確定とさせていただきます。予めご了承ください。</p>
       <form id="khg-form" class="al-form">
```
