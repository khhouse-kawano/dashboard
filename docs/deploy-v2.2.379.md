# デプロイ手順 v2.2.379 エリア別LP（kh-house.jp）の直し

| 対象 | 変わるもの |
|---|---|
| ① SQL | update_log 1行・業務ガイドの記事「エリア別LP（kh-house.jp）」 |
| ② VPS | なし |
| ① PHP | なし |
| ① 画面 | `version.ts`（2.2.379）。⚠️ 地図のキーを差し替えた `.env.production` でビルドする |
| kh-house.jp | LP（`/area/`）を作り直して上げる |

## 順序
```
1. GitHub で v2.2.379 を production へマージ（PR）
2. ① SQL：2026-12-11_update_log_2.2.379.sql   ← 1回だけ
3. ① 画面：npm run build（新しい地図のキーの .env.production）→ /dashboard/ に上げる
4. kh-house.jp：LP_GOOGLE_MAPS_KEY=<キー> node lp/area/build.mjs → /area/ に上書き
```
- Git Bash では `LP_GOOGLE_MAPS_KEY="キー" node lp/area/build.mjs`。最後の行が「地図 Google マップ」になること。

## 変わること
- 来場予約の上のリード文「モデルハウスで、国分ハウジングの家づくりを体感してください。」と、ご来場予約特典の枠を外した（注意書きは残す。特典進呈条件はフォームの下とギフトのバナーから開ける）。
- オーナー様の声の窓の「記事のページで見る」を外した（使わなくなった link も読まない）。
- 店舗・モデルハウス：非公開の物件（題名・地図の名前が「非公開: 」で始まるもの。例 姶良市東餅田平屋モデルハウス・MBC国分住宅展平屋モデル）を出さない。ページは WordPress にログインしていない状態で読む（credentials: 'omit'）。ログインしている人が LP を開くと、非公開の記事もページに出るため。
- 各欄の英字の見出し（LINEUP・PERFORMANCE など）を大きなゴシック（Outfit）・くすんだ色（#b9ae9c）にした（taiyodesign.co.jp を参考）。日本語の見出しは小さめに。

## 終わったら（動作確認）
- https://kh-house.jp/area/kagoshima/ ：英字の見出しが大きい・来場予約の上に特典の枠が無い・オーナー様の声の窓に「記事のページで見る」が無い・店舗・モデルハウスに「非公開」が出ない（WordPress にログインしたブラウザでも）。
- Dashboard：土地の地図・反響の地図が出る（新しいキー）。

## 確かめたこと（ローカル）
- `bk/ui379.cjs`（Playwright）68項目 OK。非公開の物件は、保存したページに「非公開: 」の記事と地図の印を足して、出ないことを確かめた。
- Dashboard の新しいキー（localhost:3100）：地図・マップ ID・AdvancedMarker・Geocoding がエラーなく動いた。本番のドメインでの表示は未確認（キーのウェブサイトの制限しだい）。

## 次の版でやること
- LP の地図を Dashboard と同じマップ ID ＋ AdvancedMarker に切り替えるか（google.maps.Marker は非推奨）。
- 土地の巡回：デプロイ前の物件（last_list_key が空）の扱い（未回答）。

## 学ぶべき知識（この版の作業から）
### Docker
1. 版ごとの SQL はコンテナに docker cp してから中で流す。ホストのパスはコンテナから見えない。
2. update_log のように1回だけの INSERT は、流し直すと行が増える。直しは UPDATE で当てる。
3. コンテナを止めなくても、SQL だけならいつでも流せる。
### Linux
1. `名前=値 コマンド` はそのコマンドだけに環境変数を渡す（Git Bash）。PowerShell は `$env:名前 = 値`。書き方を混ぜると「command not found」になる。
2. 同じポートで古いサーバーが残っていると、新しく立てても「already running」で終わる。プロセスの起動時刻で古いものを見分ける。
3. `taskkill /T` は子のプロセスもまとめて止める。
### Express
1. この版は ② を変えていない。LP は ② の campaign_form（public）と area_lp_stats を読むだけ。
2. 認証なしの口は、LP からの読み込みが増えても1時間のキャッシュで DB を守る。
3. CORS は ② が返すヘッダーで決まる。kh-house.jp のページ（/modelhouse/）は同じドメインなので CORS は要らない。
### SQL
1. guide_article は題名が鍵。同じ題名で流すと上書きし、前の内容は guide_history に残る。
2. update_log の no は AUTO_INCREMENT なので書かない。
3. 本番とローカルで同じ SQL を流し、版の行が揃っているかを ORDER BY no DESC で確かめる。
### React
1. CRA は .env.development を npm start のときに一度だけ読む。キーを変えたらサーバーを立て直す。
2. マップ ID は Google Cloud のプロジェクトに紐づく。キーと同じプロジェクトのものを使う。
3. fetch の credentials: 'omit' はクッキーを送らない。ログインの状態で中身が変わるページを読むときに使う。

## 変更したコード（レビュー用）
```diff
warning: in the working copy of 'backend/scripts/guide/articles/order/screen-185.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'frontend/src/utils/version.ts', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'lp/area/src/assets/area.css', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'lp/area/src/assets/area.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'lp/area/src/index.html', LF will be replaced by CRLF the next time Git touches it
diff --git a/backend/scripts/guide/articles/order/screen-185.md b/backend/scripts/guide/articles/order/screen-185.md
index 6b03721fa..753e846d9 100644
--- a/backend/scripts/guide/articles/order/screen-185.md
+++ b/backend/scripts/guide/articles/order/screen-185.md
@@ -53,7 +53,7 @@ summary: kh-house.jp の県ごとのページ（鹿児島・宮崎・熊本・
   - 店舗の「来場予約する」を押すと、来場予約のフォームでその店舗が選ばれた状態になります（そのページで選べる店舗のときだけ）
 
 ## 来場予約の注意書きと特典
-- 来場予約の欄の上に、特典の案内と予約の注意書きが出ます。下には個人情報の取り扱いが出ます
+- 来場予約の欄の上に、予約の注意書きが出ます。下には個人情報の取り扱いと、特典進呈条件の案内が出ます
 - 「特典進呈条件を見る」を押すと、特典の条件が小さな窓で開きます
 - 注意書き・個人情報の文・特典の条件は、キャンペーン「20260000【KH共通】エリアターゲティングLP」の設定の文がそのまま出ます。キャンペーンの設定で文を直すと、ページにも出ます
 
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index 35f4b8b2d..003d9334f 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.378';
+export const newVersion = '2.2.379';
diff --git a/lp/area/src/assets/area.css b/lp/area/src/assets/area.css
index 2080149ad..8d69ff53b 100644
--- a/lp/area/src/assets/area.css
+++ b/lp/area/src/assets/area.css
@@ -112,10 +112,11 @@ p { margin: 0; }
 .al-sec--tint { background: var(--al-tint); }
 .al-wrap { width: min(1120px, 100% - 40px); margin: 0 auto; }
 .al-wrap--narrow { width: min(720px, 100% - 40px); }
-.al-sec__en { font-family: "Zen Kaku Gothic New", sans-serif; font-size: 12px; letter-spacing: .3em; color: var(--al-gold); font-weight: 700; }
-.al-sec__title { font-size: 26px; margin-top: 4px; letter-spacing: .08em; }
+/* v2.2.379 セクションの英字の見出しは大きく・ゴシック・くすんだ色（taiyodesign.co.jp を参考） */
+.al-sec__en { font-family: "Outfit", "Zen Kaku Gothic New", sans-serif; font-size: clamp(40px, 11vw, 96px); line-height: 1; letter-spacing: .02em; color: #b9ae9c; font-weight: 700; margin: 0 0 6px; text-transform: uppercase; opacity: .9; }
+.al-sec__title { font-size: 20px; margin-top: 4px; letter-spacing: .08em; color: var(--al-ink); }
 .al-sec__lead { margin-top: 14px; color: var(--al-sub); font-size: 14px; }
-@media (min-width: 900px) { .al-sec { padding: 110px 0; } .al-sec__title { font-size: 34px; } .al-sec__lead { font-size: 15px; } }
+@media (min-width: 900px) { .al-sec { padding: 110px 0; } .al-sec__title { font-size: 24px; } .al-sec__lead { font-size: 15px; } }
 
 /* ラインナップ */
 .al-lineup { display: grid; gap: 22px; margin-top: 36px; }
@@ -305,13 +306,7 @@ p { margin: 0; }
 .al-detail__foot { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin-top: 28px; }
 .al-btn--ghost { background: #fff; color: var(--al-ink); border: 1px solid var(--al-line); }
 
-/* 来場予約の上の特典・注意書き、下の注意書き */
-.al-perk { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; max-width: 760px; margin: 0 auto 14px; padding: 14px 18px; border: 2px solid var(--al-cta); border-radius: 12px; background: var(--al-cta-tint); }
-.al-perk__badge { margin: 0; padding: 4px 12px; border-radius: 999px; background: var(--al-cta); color: #fff; font-size: 12px; font-weight: 700; letter-spacing: .06em; }
-.al-perk__text { margin: 0; flex: 1 1 260px; font-weight: 700; }
-.al-perk__text b { color: var(--al-cta); }
-.al-perk__btn { padding: 7px 14px; border: 1px solid var(--al-cta); border-radius: 999px; background: #fff; color: var(--al-cta); font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
-.al-perk__btn:hover { background: var(--al-cta); color: #fff; }
+/* 来場予約の上の注意書き、下の注意書き */
 .al-notice { max-width: 760px; margin: 0 auto 20px; padding: 12px 16px; background: var(--al-tint); border-left: 3px solid var(--al-gold); border-radius: 6px; font-size: 12.5px; line-height: 1.9; white-space: pre-line; }
 .al-attention { margin-top: 18px; }
 .al-attention__perk { margin: 8px 0 0; font-size: 12.5px; color: var(--al-cta); }
diff --git a/lp/area/src/assets/area.js b/lp/area/src/assets/area.js
index 048ccbc51..653fbd78d 100644
--- a/lp/area/src/assets/area.js
+++ b/lp/area/src/assets/area.js
@@ -206,7 +206,7 @@
     voice.loading = true;
     voice.status.hidden = false;
     voice.status.textContent = '読み込んでいます…';
-    var url = WP + '/wp-json/wp/v2/gallery?per_page=' + count + '&offset=' + voice.items.length + '&_fields=id,link,title,content';
+    var url = WP + '/wp-json/wp/v2/gallery?per_page=' + count + '&offset=' + voice.items.length + '&_fields=id,title,content';
     return fetch(url)
       .then(function (res) {
         if (!res.ok) throw new Error('HTTP ' + res.status);
@@ -218,7 +218,6 @@
           var doc = parseHtml(row.content && row.content.rendered);
           return {
             id: row.id,
-            link: row.link,
             title: textOf(row.title && row.title.rendered),
             place: placeOf(doc),
             thumb: thumbOf(doc),
@@ -323,8 +322,6 @@
     body.textContent = '';
     var root = it.doc.querySelector('.article_contents') || it.doc.body;
     copySafe(root, body);
-    var link = $('[data-modal-link]', modal);
-    link.href = /^https:\/\/kh-house\.jp\//.test(it.link || '') ? it.link : 'https://kh-house.jp/gallery/';
     if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
     modal.querySelector('.al-modal__inner').scrollTop = 0;
     document.documentElement.classList.add('is-modal');
@@ -506,11 +503,20 @@
       };
     }).filter(function (c) { return c.name; });
   };
+  var isPrivate = function (name) { return /^\s*(非公開|限定公開)\s*[:：]/.test(String(name || '')); };
   var fetchShops = function (key) {
     if (shopsCache[key]) return shopsCache[key];
-    shopsCache[key] = fetch(WP + '/modelhouse/?area=m_' + key)
+    // ⚠️ credentials: 'omit' … WordPress にログインしている人が開くと、非公開の記事（題名が「非公開: 」で始まる）もページに出るため、
+    //   ログインしていない状態で読む。念のため題名・地図の名前が「非公開」で始まるものも外す（v2.2.379）
+    shopsCache[key] = fetch(WP + '/modelhouse/?area=m_' + key, { credentials: 'omit' })
       .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.text(); })
-      .then(function (html) { return { pins: readModelList(html)['m_' + key] || [], cards: readCards(html) }; });
+      .then(function (html) {
+        var pins = (readModelList(html)['m_' + key] || []).map(function (p) {
+          var content = (p.content || []).filter(function (c) { return !isPrivate(c.name); });
+          return content.length ? Object.assign({}, p, { content: content }) : null;
+        }).filter(Boolean);
+        return { pins: pins, cards: readCards(html).filter(function (c) { return !isPrivate(c.name); }) };
+      });
     shopsCache[key].catch(function () { delete shopsCache[key]; });
     return shopsCache[key];
   };
diff --git a/lp/area/src/index.html b/lp/area/src/index.html
index e9168a4d0..678c2feeb 100644
--- a/lp/area/src/index.html
+++ b/lp/area/src/index.html
@@ -21,7 +21,7 @@ j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
 <meta name="description" content="{{DESCRIPTION}}">
 <link rel="preconnect" href="https://fonts.googleapis.com">
 <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
-<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&family=Zen+Kaku+Gothic+New:wght@500;700;900&display=swap" rel="stylesheet">
+<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@600;700&family=Noto+Sans+JP:wght@400;500;700&family=Zen+Kaku+Gothic+New:wght@500;700;900&display=swap" rel="stylesheet">
 <link rel="stylesheet" href="../assets/area.css?v={{BUILD}}">
 </head>
 <body data-area="{{AREA}}" data-gmaps-key="{{GMAPS_KEY}}">
@@ -414,13 +414,7 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
     <div class="al-wrap al-wrap--narrow">
       <p class="al-sec__en">RESERVATION</p>
       <h2 class="al-sec__title">来場予約する</h2>
-      <p class="al-sec__lead">モデルハウスで、国分ハウジングの家づくりを体感してください。</p>
-      <!-- 上の注意書き・特典（文は Dashboard のキャンペーン設定から読んで差し替える。読めないときはこの文のまま） -->
-      <div class="al-perk">
-        <p class="al-perk__badge">ご来場予約特典</p>
-        <p class="al-perk__text">最大 <b>20,000円分</b> のギフトカード（Amazonギフトコード）を進呈（条件あり）</p>
-        <button type="button" class="al-perk__btn" data-perk-open>特典進呈条件を見る</button>
-      </div>
+      <!-- 上の注意書き（文は Dashboard のキャンペーン設定から読んで差し替える。読めないときはこの文のまま）。v2.2.379 リード文と特典の枠は外した（利用者の指示） -->
       <p class="al-notice" data-form-notice>時間を指定してじっくりヒアリングをご希望の方や、初めてのご予約で特典をご希望の方は、必ず事前のご予約をお願いいたします。また「来場希望日」 欄で ”翌日” を希望される場合は、”前日18:00まで” にご予約ください。※当日のご予約はご来場希望の店舗へ直接お電話ください。ご予約の皆さまへスムーズなご案内をさせていただくため、ご理解・ご協力のほどお願いいたします。弊社からの、予約の確認をもってご予約の確定とさせていただきます。予めご了承ください。</p>
       <form id="khg-form" class="al-form">
         <p class="al-field">
@@ -587,9 +581,7 @@ height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
     <h3 class="al-modal__title" id="al-modal-title" data-modal-title></h3>
     <div class="al-modal__body" data-modal-body></div>
     <div class="al-modal__foot">
-      <button type="button" class="al-btn al-btn--cta" data-modal-consult>お近くの店舗に相談する</button>
-      <a class="al-link" data-modal-link href="https://kh-house.jp/gallery/" target="_blank" rel="noopener">記事のページで見る</a>
-    </div>
+      <button type="button" class="al-btn al-btn--cta" data-modal-consult>お近くの店舗に相談する</button>    </div>
   </div>
 </dialog>
```
