# デプロイ手順 v2.2.381 右上のパネル（アクティブユーザー）：ドラッグで止まる不具合・通信を軽く・業務ガイドのボタンを外す

| 対象 | 変わるもの |
|---|---|
| ① SQL | update_log 1行・業務ガイドの記事3本 |
| ① PHP | `handlers/login_log.php`（返す人を直近だけに） |
| ① 画面 | `ActiveUser.tsx`・`version.ts`（2.2.381） |
| ② VPS | なし |

## 順序
```
1. GitHub で v2.2.381 を production へマージ（PR）
2. ① SQL：backend/scripts/sql/2026-12-11_update_log_2.2.381.sql
3. ① PHP：backend/src/handlers/login_log.php を上書き
4. ① 画面：npm run build → /dashboard/
```

## 原因と直し
- **ドラッグで止まる・つかんだまま戻らない**：パネルのどこを押してもドラッグが始まり、押したボタンがマウスを捕まえたままになっていた。離したことを取りこぼすとドラッグ中のまま残り、パネルがマウスについて来る・指の形が戻らない・クリックが効かなくなっていた。
  - 直し：ボタン・リンク・入力欄の上からは始めない。捕まえるのはパネル。離した・捕まえが外れた（lostpointercapture）・窓を離れた（blur）ときは必ず終える。位置の書き換えは1コマに1回（requestAnimationFrame）。
- **画面が定期的に止まる**：パネルが10秒ごとに全社員（約240人・約13.6KB）を受け取り、そのたびに描き直していた。
  - 直し：① の login_log は、いちばん新しい heartbeat から120秒以内の人の「名前・時刻」だけを返す（基準を DB の中の時刻にして、PHP と DB の時計の違いに左右されない）。画面は30秒ごと・タブが裏にあるときは読まない・中身が同じなら描き直さない。
- **業務ガイドのボタン**：パネルから外した（指示）。業務ガイドはトップ画面のボタンと左のメニューの「業務ガイドを探す」から開ける。
- 業務ガイドの記事：「アクティブユーザー（右上のパネル）」（業務ガイドの行を消し、ドラッグはボタンの無い所をつかむと書いた）、「業務ガイドの使い方」（開き方からパネルを外した）、「左のメニュー」（別の窓で開く方法を直した）。

## LP の地図（v2.2.380 の続き）
- LP の地図が等高線の入った国土地理院の地図になるのは、キーを渡さずにビルドしたとき。kh-house.jp へ上げる LP は必ずキー付きでビルドする（Git Bash）：
  `LP_GOOGLE_MAPS_KEY="キー" node lp/area/build.mjs`（PowerShell は `$env:LP_GOOGLE_MAPS_KEY="キー"; node lp/area/build.mjs`）

## 終わったあとの動作確認
- `https://khg-marketing.info/dashboard/api/gateway/?request=...` ではなく画面で：右上のパネルを白い所でつかんで動かし、離したらマウスについて来ないこと。▾ の上から引っぱっても動かないこと。「業務ガイド」ボタンが無いこと。▾ で使っている人の一覧が出ること。

## 確かめたこと（ローカル・① localhost:8080 経由）
- `bk/drag381.cjs`（Playwright）すべて OK：業務ガイドのボタンが無い／白い所をつかむと動く／ドラッグ中は grabbing・離すと戻る／離したあとついて来ない／ボタンの上からは動かない／窓を離れたらドラッグを終える／60秒で login_log は2回／login_log の応答 13,632 → 63 バイト（テストのときアクティブは1人）。
- 反響一覧で画面が止まった時間：前 30秒で約1.2秒 → 後 60秒で約1.15秒（ほぼ半分）。残りは一覧そのものの処理（開発用のビルドで測定）。
- 型チェック OK・PHP 文法 OK。

## 次の版でやること
- パネルの空いた所に AI チャットの入力欄（DRAFT_chat.md）。計画を出してから。

## 学ぶべき知識（この版の作業から）
### Docker
1. PHP の文法は `docker exec dashboard-php-web-1 php -l` でコンテナの中の PHP で確かめる。
2. コンテナの DB の時計は UTC。時刻の比べ方は「DB の中の時刻どうし」にすると時計の違いに左右されない。
3. 開発用の画面（npm start）は本番のビルドより重い。速さの比べは同じ条件で前後を測る。
### Linux
1. 応答の大きさは `curl -w "%{size_download}"` で測れる。
2. 定期の通信は小さくても、受け取ったあとの処理が重いと画面が止まる。
3. 測るときは他の重い処理を止め、同じ画面・同じ時間で比べる。
### Express
1. この版は ② を変えていない（login_log は ① の PHP）。
2. 一覧の API は「画面が使う列・行だけ」返す。全件を返して画面で絞ると、利用者が増えるほど重くなる。
3. ポーリングは間隔・裏タブでの停止・変化が無いときの省略の3つで軽くできる。
### SQL
1. `SELECT name, heartbeat FROM staff` は全社員を返していた。条件で絞る。
2. 日付が文字列の列（`YYYY-MM-DD` と `YYYY/MM/DD` の混在）は、比べる前に形をそろえる（PHP で `/` を `-` に）。
3. 「いちばん新しい値から何秒以内」は、時計に頼らない相対の条件。
### React
1. setState に前と同じ中身の新しい配列を渡すと描き直しが起きる。文字列にして比べ、同じなら渡さない。
2. ドラッグは pointerdown で setPointerCapture、lostpointercapture・blur で必ず終える。ボタンの上では始めない。
3. pointermove ごとに DOM を書き換えず requestAnimationFrame で1コマ1回にまとめる。

## 変更したコード（レビュー用）
```diff
warning: in the working copy of 'backend/src/handlers/login_log.php', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'frontend/src/components/ActiveUser.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'frontend/src/utils/version.ts', LF will be replaced by CRLF the next time Git touches it
diff --git a/backend/src/handlers/login_log.php b/backend/src/handlers/login_log.php
index e5eadbcfc..8633fc7bb 100644
--- a/backend/src/handlers/login_log.php
+++ b/backend/src/handlers/login_log.php
@@ -1,9 +1,20 @@
 <?php
+/**
+ * 右上のパネル（アクティブユーザー）の一覧。
+ * ⚠️ v2.2.381: 全員分を返していたのを、直近に動きのあった人（いちばん新しい heartbeat から 120 秒以内）だけにした。
+ *   ⚠️ 基準は DB の中のいちばん新しい heartbeat（PHP と DB の時計・時間帯の違いに左右されない）。
+ *   ⚠️ 画面（ActiveUser.tsx）は 60 秒を超えた人を出さないので、120 秒あれば足りる。
+ */
 try {
-    $sql = "SELECT name, heartbeat FROM staff";
-    $stmt = $pdo->prepare($sql);
+    $stmt = $pdo->prepare("SELECT name, heartbeat FROM staff WHERE heartbeat IS NOT NULL AND heartbeat <> ''");
     $stmt->execute();
-    $result = $stmt->fetchAll(PDO::FETCH_ASSOC);
+    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
+    $times = array_map(fn($r) => strtotime(str_replace('/', '-', $r['heartbeat'])), $rows);
+    $latest = $times ? max($times) : false;
+    $result = [];
+    foreach ($rows as $i => $r) {
+        if ($latest !== false && $times[$i] !== false && $times[$i] >= $latest - 120) $result[] = $r;
+    }
     echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
 } catch (PDOException $e) {
     echo json_encode(["message" => "error", "details" => "データベースエラーが発生しました: " . $e->getMessage()]);
diff --git a/frontend/src/components/ActiveUser.tsx b/frontend/src/components/ActiveUser.tsx
index bd4b15ca2..5f1b9f14e 100644
--- a/frontend/src/components/ActiveUser.tsx
+++ b/frontend/src/components/ActiveUser.tsx
@@ -3,7 +3,6 @@ import AuthContext from '../context/AuthContext';
 import { useLocation } from "react-router-dom";
 import apiClient from '../utils/apiClient';
 import { openDailyAction, DAILY_CATEGORIES, NO_DAILY_ACTION } from './DailyAction';
-import { isGuideCategory, openGuide } from './guide/openGuide';
 import { logout } from '../utils/logout';
 
 type User = { id?: string | number, name: string, heartbeat: string };
@@ -28,15 +27,6 @@ const alertButtonStyle: React.CSSProperties = {
     whiteSpace: 'nowrap',
 };
 
-/**
- * 「業務ガイド」ボタンの見た目（v2.2.194）。⚠️ 要確認ボタンと同じ形で、色だけ変える（⚠️ 赤＝要対応と紛れないように緑）。
- */
-const guideButtonStyle: React.CSSProperties = {
-    ...alertButtonStyle,
-    background: '#f0fdfa',
-    border: '1px solid #99f6e4',
-    color: '#0f766e',
-};
 
 /**
  * パネルを右端に隠しているか（v2.2.193）。⚠️⚠️ **ページを移っても・再読み込みしても保つ**（2026-10-16 の指示）。
@@ -96,7 +86,6 @@ const ActiveUser: React.FC = () => {
     }, []);
 
 
-    const [_, forceRerender] = useState(0); // 最小限の再描画用
 
     useEffect(() => {
         if (typeof window !== 'undefined' && window.innerWidth < 600) {
@@ -150,19 +139,34 @@ const ActiveUser: React.FC = () => {
     useEffect(() => {
         if (!token) return;
 
+        /**
+         * ⚠️ v2.2.381: 10秒 → 30秒ごと。⚠️ タブが裏にあるあいだは読まない（表に戻ったらすぐ読む）。
+         * ⚠️ 中身が前回と同じなら state を変えない（描き直しで画面が止まるのを防ぐ）。
+         */
+        let last = '';
         const fetchData = async () => {
+            if (document.hidden) return;
             try {
                 const res = await apiClient.post("", { request: 'login_log' });
-                setActiveUsers(Array.isArray(res.data) ? res.data : []);
+                const list = Array.isArray(res.data) ? res.data : [];
+                const text = JSON.stringify(list);
+                if (text === last) return;
+                last = text;
+                setActiveUsers(list);
             } catch (e) {
                 console.error('active users fetch error', e);
             }
         };
+        const onVisible = () => { if (!document.hidden) void fetchData(); };
 
-        fetchData();
-        const interval = setInterval(() => fetchData(), 10000);
+        void fetchData();
+        const interval = setInterval(() => void fetchData(), 30000);
+        document.addEventListener('visibilitychange', onVisible);
 
-        return () => clearInterval(interval);
+        return () => {
+            clearInterval(interval);
+            document.removeEventListener('visibilitychange', onVisible);
+        };
     }, [token]);
 
     const getStatus = (heartbeat: string) => {
@@ -260,50 +264,53 @@ const ActiveUser: React.FC = () => {
 
         initPos();
 
+        /**
+         * ⚠️ v2.2.381: ドラッグで画面が止まる・つかんだまま戻らない不具合の直し。
+         *   ⚠️ ボタン・リンク・入力欄の上からはドラッグを始めない（押したボタンがマウスを捕まえたまま残っていた）。
+         *   ⚠️ マウスを捕まえるのはパネル（wrapper）。離した・捕まえが外れた・窓を離れたときは必ず終える。
+         *   ⚠️ 位置の書き換えは描き直し1コマに1回（requestAnimationFrame）。
+         */
+        let frame = 0;
+        let next = { x: 0, y: 0 };
+
         const onPointerDown = (e: PointerEvent) => {
-            // 折りたたみボタンなどのクリックを妨げないように、左ボタンのみで開始
-            if (e.button !== undefined && e.button !== 0) return;
+            if (e.button !== 0) return;
+            if ((e.target as Element).closest('button, a, input, textarea, select')) return;
             draggingRef.current = true;
-            (e.target as Element).setPointerCapture?.(e.pointerId);
-            startRef.current = { x: e.clientX, y: e.clientY };
-            // 現在の位置を取得
-            const left = posRef.current.x ?? wrapper.getBoundingClientRect().left;
-            const top = posRef.current.y ?? wrapper.getBoundingClientRect().top;
-            startRef.current = { x: e.clientX - left, y: e.clientY - top };
+            try { wrapper.setPointerCapture(e.pointerId); } catch { /* ⚠️ 捕まえられなくても window の pointerup で終わる */ }
+            startRef.current = { x: e.clientX - posRef.current.x, y: e.clientY - posRef.current.y };
             wrapper.style.cursor = 'grabbing';
         };
 
         const onPointerMove = (e: PointerEvent) => {
             if (!draggingRef.current) return;
             e.preventDefault();
-            const newLeft = e.clientX - startRef.current.x;
-            const newTop = e.clientY - startRef.current.y;
-
-            // 画面外に出さない簡易制限
-            const clampedLeft = Math.max(0, Math.min(window.innerWidth - wrapper.offsetWidth, newLeft));
-            const clampedTop = Math.max(0, Math.min(window.innerHeight - wrapper.offsetHeight, newTop));
-
-            posRef.current.x = clampedLeft;
-            posRef.current.y = clampedTop;
-
-            wrapper.style.left = `${clampedLeft}px`;
-            wrapper.style.top = `${clampedTop}px`;
+            next = {
+                x: Math.max(0, Math.min(window.innerWidth - wrapper.offsetWidth, e.clientX - startRef.current.x)),
+                y: Math.max(0, Math.min(window.innerHeight - wrapper.offsetHeight, e.clientY - startRef.current.y)),
+            };
+            if (frame) return;
+            frame = requestAnimationFrame(() => {
+                frame = 0;
+                posRef.current.x = next.x;
+                posRef.current.y = next.y;
+                wrapper.style.left = `${next.x}px`;
+                wrapper.style.top = `${next.y}px`;
+            });
         };
 
-        const onPointerUp = (e: PointerEvent) => {
+        const endDrag = () => {
             if (!draggingRef.current) return;
             draggingRef.current = false;
-            try { (e.target as Element).releasePointerCapture?.(e.pointerId); } catch { }
-            wrapper.style.cursor = 'grab';
-            // 最小限の再描画（必要なら UI を更新）
-            forceRerender(n => n + 1);
+            wrapper.style.cursor = '';
         };
 
-        // pointer events を使う（マウス・タッチ両対応）
         wrapper.addEventListener('pointerdown', onPointerDown);
+        wrapper.addEventListener('lostpointercapture', endDrag);
         window.addEventListener('pointermove', onPointerMove);
-        window.addEventListener('pointerup', onPointerUp);
-        window.addEventListener('pointercancel', onPointerUp);
+        window.addEventListener('pointerup', endDrag);
+        window.addEventListener('pointercancel', endDrag);
+        window.addEventListener('blur', endDrag);
 
         // ウィンドウリサイズ時に位置を補正
         const onResize = () => {
@@ -319,10 +326,13 @@ const ActiveUser: React.FC = () => {
         window.addEventListener('resize', onResize);
 
         return () => {
+            if (frame) cancelAnimationFrame(frame);
             wrapper.removeEventListener('pointerdown', onPointerDown);
+            wrapper.removeEventListener('lostpointercapture', endDrag);
             window.removeEventListener('pointermove', onPointerMove);
-            window.removeEventListener('pointerup', onPointerUp);
-            window.removeEventListener('pointercancel', onPointerUp);
+            window.removeEventListener('pointerup', endDrag);
+            window.removeEventListener('pointercancel', endDrag);
+            window.removeEventListener('blur', endDrag);
             window.removeEventListener('resize', onResize);
         };
     }, []);
@@ -362,15 +372,6 @@ const ActiveUser: React.FC = () => {
                             要確認
                         </button>
                     )}
-                    {/*
-                      ⚠️ v2.2.194: 「業務ガイド」（⚠️ 要確認の下・指示）。⚠️ 押すと別ウインドウで開く（guide/openGuide.ts）。
-                        ⚠️ 注文営業・建売営業・中古リノベ（指示）。⚠️ 要確認が出ない画面（トップなど）でも出す。
-                    */}
-                    {isGuideCategory(category) && (
-                        <button type="button" style={guideButtonStyle} onClick={() => openGuide()} aria-label="業務ガイドを別ウインドウで開く">
-                            業務ガイド
-                        </button>
-                    )}
                     <div style={headerStyle}>
                         <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                             <span style={{ color: '#0d6efd' }}>●</span>
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index dc47a0c4a..99c9e5f18 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.380';
+export const newVersion = '2.2.381';
diff --git a/backend/scripts/guide/articles/common/screen-105.md b/backend/scripts/guide/articles/common/screen-105.md
index 2b1f59f35..a5220fd35 100644
--- a/backend/scripts/guide/articles/common/screen-105.md
+++ b/backend/scripts/guide/articles/common/screen-105.md
@@ -18,7 +18,7 @@ summary: 画面のいちばん上にあったメニューは、2026年12月に
 「他社動向」と「システム管理」は、はじめは閉じています。見出しを押すと開きます。
 
 ## 移さなかったもの
-- **業務ガイド**のボタン：左のメニューの「業務ガイドを探す」から読めるので、なくしました。別のウインドウで開きたいときは、右上のパネルのボタンを使います
+- **業務ガイド**のボタン：左のメニューの「業務ガイドを探す」から読めるので、なくしました。別のウインドウで開きたいときは、トップ画面の「業務ガイド」ボタンか、記事の「別の窓で開く」を使います
 - **アクションボード**：右上の「要確認」から開きます
 - **広告費シミュレーター**：メニューから外しました（管理者はアドレスを直接入れると開けます）
 - **架電状況**は、ログインしている事業の表だけをメニューに出します
diff --git a/backend/scripts/guide/articles/common/screen-170.md b/backend/scripts/guide/articles/common/screen-170.md
index 236575887..3d6ef1f49 100644
--- a/backend/scripts/guide/articles/common/screen-170.md
+++ b/backend/scripts/guide/articles/common/screen-170.md
@@ -8,7 +8,6 @@ summary: 右上のパネルの見方と、ログアウト・隠し方・戻し
 
 ## できること
 - **要確認**：その日に確認するお客様の一覧を開く
-- **業務ガイド**：このガイドを別ウインドウで開く（[[業務ガイドの使い方]]）
 - 自分の名前と、いま使っている人の数
 - **ログアウトのボタン**（名前の右の、四角から矢印が出ているアイコン）：ログアウトする（下の「ログアウト」）
 - **▾**：使っている人の一覧を開く・閉じる
@@ -25,4 +24,6 @@ summary: 右上のパネルの見方と、ログアウト・隠し方・戻し
 ## 隠したパネルを戻すには
 右端に残る「‹ ● 人数」のつまみを押します。隠した状態は、ほかの画面へ移っても、再読み込みしても保たれます。
 
-> パネルはドラッグで好きな場所へ動かせます。
+> パネルは、ボタンの無いところ（白い部分）をつかんでドラッグすると、好きな場所へ動かせます。ボタンの上からは動きません。
+
+> 業務ガイドのボタンは、2026年12月にパネルから外しました。業務ガイドは、左のメニューの「業務ガイドを探す」から読めます（[[業務ガイドの使い方]]）。
diff --git a/backend/scripts/guide/articles/common/screen-180.md b/backend/scripts/guide/articles/common/screen-180.md
index 00f8354e9..0cdf411f7 100644
--- a/backend/scripts/guide/articles/common/screen-180.md
+++ b/backend/scripts/guide/articles/common/screen-180.md
@@ -5,9 +5,7 @@ sort: 180
 summary: このガイドの開き方と読み方。
 ---
 ## 開き方
-次の2か所の「業務ガイド」ボタンから開けます（注文営業・建売営業・中古リノベの方向け）。
-- 右上のパネル（[[アクティブユーザー（右上のパネル）]]）
-- トップ画面の4つのボタンの下
+トップ画面の4つのボタンの下にある「業務ガイド」ボタンから開けます（注文営業・建売営業・中古リノベの方向け）。左のメニューの「業務ガイドを探す」からも読めます（下の「左のメニューから探す」）。
 
 ガイドは**別のウインドウ**で開きます。作業中の画面と並べて読めます。何度押しても窓は1つで、中身が切り替わります。
```
