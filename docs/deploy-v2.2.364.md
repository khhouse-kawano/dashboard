デプロイ手順 v2.2.364　土地情報DB の拡張機能の配布の zip の直し

⚠️ v2.2.363 のあと（v2.2.364 のブランチは v2.2.363 から切ってある）。v2.2.363 の手順6（`npm run zip`）で作った zip が、WSL では **zip ではなく tar** になっていた（`unzip -l` で `End-of-central-directory signature not found`）ことの直し。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行 | ① DB `backend/scripts/sql/2026-12-09_update_log_2.2.364.sql` |
| 2 | 配布の zip を Node だけで作る（`estate-collector/zip.mjs` を新しく作り、`build.mjs` から呼ぶ）。WSL・Git Bash・PowerShell のどれで作っても同じ zip になる | 拡張機能 `estate-collector/`（作り方だけ。拡張機能の中身と版 0.1.0 は変わらない） |
| 3 | 版の表示 2.2.364 | ① 画面 `frontend` |

- ①の PHP・②・テーブルは変わらない。
- 原因：v2.2.363 は `tar -a -c -f x.zip` で zip を作っていた。`-a`（拡張子で形式を選ぶ）で zip になるのは Windows の tar（bsdtar）だけ。WSL・Git Bash の GNU tar は zip を作れず、名前だけ .zip の tar になる。ローカルの確認は Windows の tar でしか作っておらず、気づけなかった。

## 順序
```
1. GitHub で v2.2.364 を production へマージ（PR。v2.2.363 のあと）
2. ① SQL：2026-12-09_update_log_2.2.364.sql   ← 1回だけ
3. ① 画面：ビルドして上げる
4. 拡張機能：zip を作る → 各 PC で展開して読み込む（下の「拡張機能の配り方と入れ方」）
```
- v2.2.363 の手順（表・②・PHP）がまだなら、先に v2.2.363 の手順2〜5を済ませる。

### 手順2　【① SQL】
```bash
mysql < 2026-12-09_update_log_2.2.364.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```

### 手順3　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 拡張機能の配り方と入れ方（v2.2.363 の手順6の書き直し）

### A. zip を作る（配る人が1回。WSL の例）
```bash
cd /mnt/c/Users/shinji-kawano/react/dashboard/estate-collector
git pull                     # または v2.2.364 以降を checkout
npm install                  # 初回と package.json が変わったときだけ
npm run zip
unzip -l estate-collector-0.1.0.zip
```
`unzip -l` で次の **6 ファイル** が出ればよい（v2.2.363 のときの `End-of-central-directory signature not found` が出たら、古い build.mjs のまま）。
```
background.js / dashboardToken.js / listing.js / manifest.json / popup.html / popup.js
```
- PowerShell で作るときも同じ（`cd estate-collector` → `npm install` → `npm run zip`）。
- ⚠️ `node_modules` は作った環境（WSL か Windows）用になる。WSL で `npm install` したあと Windows の PowerShell で `npm run zip` すると、`You installed esbuild for another platform` で止まる。**zip を作る環境で `npm install` する**（両方で使うなら、使う側でもう一度 `npm install`）。
- zip の中は `dist/` の中身そのもの（フォルダの入れ子なし）。

### B. 各 PC で入れる（社員ごとに1回）
1. **zip を置き場所に展開する**
   - zip を右クリック →「すべて展開」。展開先は消さないフォルダにする（例 `C:\Users\<名前>\estate-collector`）。
   - ⚠️ **展開したフォルダを消す・動かすと拡張機能が動かなくなる**（Chrome はそのフォルダを読み続ける）。ダウンロードフォルダや一時フォルダには置かない。
   - 展開したフォルダを開いて、`manifest.json` がすぐ見える（さらにフォルダの中に入っていない）ことを確かめる。
2. **Chrome に読み込む**
   - Chrome のアドレス欄に `chrome://extensions` と入れて開く。
   - 右上の「**デベロッパー モード**」をオンにする。
   - 左上の「**パッケージ化されていない拡張機能を読み込む**」を押し、1 のフォルダ（`manifest.json` のあるフォルダ）を選ぶ。
   - 一覧に「土地情報DB 取り込み 0.1.0」が出ればよい。エラーが出たら、選んだフォルダが1つ上や下になっていないかを見る。
3. **アイコンを出しておく**
   - Chrome の右上のパズルの形（拡張機能）を押し、「土地情報DB 取り込み」の横のピンを押す。ツールバーにアイコンが出る（件数のバッジが見える）。
4. **Dashboard にログインする**
   - `https://khg-marketing.info/dashboard/` を開いてログインする（ログイン済みなら開くだけ）。拡張機能が Dashboard のログインを受け取る。
   - アイコンを押し、「● Dashboard にログイン済み」・送り先「本番」になっていればよい。「Dashboard を開いてログインしてください」のままなら、Dashboard のタブを再読み込みして5秒ほど待つ。
5. **使う**
   - アットホームの土地の一覧（例 `https://www.athome.co.jp/tochi/kagoshima/kagoshima-city/list/`）を開く。数秒でアイコンのバッジに件数が出る。
   - 新着順で見ると、毎日の作業が少なくて済む。**自動では動かない**（開いたページの物件だけを送る。ページを送るのも人）。
   - 「認証にご協力ください。」の画面が出たら、画面のパズル認証を済ませる（アイコンが「!」になり、ポップアップに案内が出る）。

### C. 新しい版を配るとき
1. A と同じく zip を作る（manifest の版が上がっていれば zip の名前も変わる）。
2. 各 PC で、B-1 の**同じフォルダの中身を入れ替える**（フォルダごと消して作り直さない）。
3. `chrome://extensions` の「土地情報DB 取り込み」の **更新（↻）** を押す。ログインと今日の件数はそのまま残る。

### D. うまく動かないとき
| 見えること | 見るところ |
|---|---|
| バッジが出ない | 開いているのがアットホームの「一覧」ページか（物件の詳細ページでは動かない）。`chrome://extensions` で拡張機能がオンか |
| バッジが橙で数字 | 送れずに貯まっている数。ポップアップの「最後のエラー」を見て、ログインし直してから「送り直す」 |
| バッジが赤い「!」 | 読み取れなかった。認証の画面ならパズル認証を済ませる。一覧なのに出るならサイトの画面が変わった（拡張機能の直しが要るので知らせる） |
| 「Dashboard にログインし直してください」 | Dashboard を開いてログインし直す |

## 終わったら（動作確認）
1. A の `unzip -l` で6ファイル。
2. B の手順で入れた Chrome で、アットホームの一覧を開いてバッジに件数が出る。
3. 【① SQL】`SELECT staff_id, item_count, new_count, ext_version, created_at FROM estate_import_log ORDER BY id DESC LIMIT 3;` に行が増える。
4. 版の表示が 2.2.364。

## 確かめたこと（ローカル）
- **WSL（Ubuntu-24.04・Node 26.13）**で `node build.mjs --zip` → `unzip -l` で6ファイル・`unzip -t` でエラーなし。
- **Windows（Node 26.14）**でも同じ。Windows の展開（PowerShell の `Expand-Archive`＝「すべて展開」と同じ）で6ファイル。
- **展開したフォルダを拡張機能として読み込んで**、v2.2.363 の通しのテスト（`bk/estate/e2e363.cjs`。token の受け取り → 取り込み → 再読み込みで二重にならない → 未ログインで貯める → 送り直す）がすべて通った（アットホームへは通信せず、保存した実物の HTML で）。
- ローカルの `node_modules` は WSL の `npm install` で Linux 用の esbuild だけになっていたため、Windows 用も `--no-save` で並べて入れた（package.json は変えない）。
- update_log はローカルに投入済み（no 472）。

## 決めたこと・判断したこと（2026-12-09）
- 直しは v2.2.363 に足さず v2.2.364 に（CLAUDE.md の決まり・利用者の指示）。
- zip は外部の道具（tar・zip・PowerShell）に頼らず Node で作る。どの環境で作っても同じ結果にするため。
- 拡張機能の中身は変わらないので、manifest の版は 0.1.0 のまま。

## 次の版でやること
- 段階2（v2.2.365）：SUUMO・HOME'S の読み取り、ページへの目印、読み取りエラーの報告、取り込みの状況の画面。

## 学ぶべき知識（この版の作業から）
### Docker
1. Docker Desktop の WSL の統合では、`docker-desktop` という専用のディストリビューションが動いている（`wsl -l -v` に出る）。作業用の Ubuntu とは別物なので、そこに Node を入れたりしない。
2. コンテナの中のファイルはコンテナの OS 用。`node_modules` を Windows とコンテナで共有すると、esbuild のような OS ごとのバイナリが合わなくなる（ローカルの ② で `up -d --build -V` が要るのも同じ理由）。
3. 今回は Docker の外（ホストの Node）で zip を作った。配布物は、どの OS でも同じ結果になる作り方を選ぶ。

### Linux
1. GNU tar の `-a` は「拡張子を見て圧縮の方法（gzip・xz など）を選ぶ」だけで、zip は作れない。zip を作れるのは bsdtar（Windows・macOS の tar）。同じ `tar` という名前でも別物。
2. `unzip -l` は中身の一覧、`unzip -t` は壊れていないかの確認。配布物は作ったら必ず開いてみる。
3. `wsl -e bash -lic "..."` は、WSL のログインシェルで実行する。nvm で入れた node は、ログインシェルでないと PATH に入らない（`node: command not found` になる）。

### Express
1. zip は「ファイルごとの見出し＋圧縮したデータ」を並べ、最後に「目次（セントラルディレクトリ）」と「目次の終わり」を置く形。`unzip` は最後から目次を探すので、終わりの印が無いと今回のエラーになる。
2. `node:zlib` の `deflateRawSync` は zip の中身と同じ形式（見出しの無い deflate）を作る。Express が gzip で返すときの圧縮と中身は同じ。
3. `Buffer.alloc` と `writeUInt32LE` で、バイナリの見出しを数値の位置で組み立てられる（リトルエンディアン）。

### SQL
1. update_log は版ごとに1行。画面の変わらない直しでも行を足す（版の表示と更新履歴をそろえる）。
2. `ORDER BY no DESC LIMIT 3` で、入れた行と前の2行を一緒に見て、入れ忘れ・二重を確かめる。
3. 取り込みの記録の `ext_version` を見れば、各 PC の拡張機能の版が分かる（古い版を使っている人を探せる）。

### React（拡張機能の側）
1. 「パッケージ化されていない拡張機能」は、選んだフォルダを Chrome が読み続ける。フォルダを消すと動かなくなり、中身を入れ替えて「更新」を押すと新しい版になる。
2. `chrome.storage.local` は拡張機能の「更新」では消えない（ログインと今日の件数が残る）。拡張機能を削除すると消える。
3. 拡張機能のアイコンは、ピン留めしないとパズルの形の中に隠れる。バッジを見てもらうには、入れ方の手順にピン留めを書く。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 何か |
|---|---|---|
| estate-collector/ | **zip.mjs**（新規） | 関数 zipDirectory（と crc32・dosTime・dosDate・listFiles）。Node だけで zip を作る |
| 〃 | **build.mjs** | --zip のときに tar ではなく zipDirectory を呼ぶ |
| backend/scripts/sql/ | **2026-12-09_update_log_2.2.364.sql**（新規） | update_log |
| frontend/src/utils/ | **version.ts** | newVersion 2.2.364 |

## 変更したコード（レビュー用）

### estate-collector/zip.mjs（新規）
```js
// 配る用の zip を Node だけで作る（v2.2.364）。
// ⚠️ 以前は `tar -a` に任せていたが、zip になるのは Windows の tar（bsdtar）だけで、WSL・Git Bash の GNU tar では
//   中身がただの tar になった。OS の道具に頼らず、node:zlib の deflate で zip の形を組み立てる。
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { deflateRawSync } from 'node:zlib';

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

/** zip の日時（MS-DOS 形式。2秒単位） */
const dosTime = (d) => ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff;
const dosDate = (d) => (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;

const listFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });

/** dir の中身（dir 自体は含めない）を zip にして out に書く。zip の中の道のりは / 区切り */
export const zipDirectory = (dir, out) => {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const file of listFiles(dir).sort()) {
    const name = Buffer.from(relative(dir, file).split(sep).join('/'), 'utf8');
    const data = readFileSync(file);
    const deflated = deflateRawSync(data);
    const mtime = statSync(file).mtime;
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); // ローカルファイルヘッダー
    local.writeUInt16LE(20, 4); // 展開に要る版（2.0）
    local.writeUInt16LE(0x0800, 6); // 名前は UTF-8
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(dosTime(mtime), 10);
    local.writeUInt16LE(dosDate(mtime), 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(deflated.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, name, deflated);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); // セントラルディレクトリ
    central.writeUInt16LE(20, 4); // 作った版
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(dosTime(mtime), 12);
    central.writeUInt16LE(dosDate(mtime), 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(deflated.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    // 30〜41：拡張・コメントの長さ・ディスク番号・属性は 0
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);

    offset += local.length + name.length + deflated.length;
  }
  const centralSize = centrals.reduce((n, b) => n + b.length, 0);
  const count = centrals.length / 2;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); // セントラルディレクトリの終わり
  end.writeUInt16LE(count, 8);
  end.writeUInt16LE(count, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  writeFileSync(out, Buffer.concat([...locals, ...centrals, end]));
  return count;
};
```

### estate-collector/build.mjs（全文）
```js
// 拡張機能のビルド。dist/ をそのまま「パッケージ化されていない拡張機能」として読み込める。
//   node build.mjs        … dist/ を作る
//   node build.mjs --zip  … dist/ を作り、配る用の estate-collector-<版>.zip も作る
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { zipDirectory } from './zip.mjs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');

await build({
  entryPoints: {
    background: 'src/background.ts',
    listing: 'src/content/listing.ts',
    dashboardToken: 'src/content/dashboardToken.ts',
    popup: 'src/popup/popup.ts',
  },
  bundle: true,
  format: 'iife',
  target: 'chrome120',
  outdir: 'dist',
  logLevel: 'info',
});
copyFileSync('static/manifest.json', 'dist/manifest.json');
copyFileSync('static/popup.html', 'dist/popup.html');

if (process.argv.includes('--zip')) {
  const { version } = JSON.parse(readFileSync('static/manifest.json', 'utf8'));
  const zip = `estate-collector-${version}.zip`;
  const count = zipDirectory('dist', zip);
  console.log(`${zip} を作りました（${count} ファイル）`);
}
```

### 差分（build.mjs・version.ts）
```diff
diff --git a/estate-collector/build.mjs b/estate-collector/build.mjs
index 1054e7784..fa5872b8e 100644
--- a/estate-collector/build.mjs
+++ b/estate-collector/build.mjs
@@ -3,7 +3,7 @@
 //   node build.mjs --zip  … dist/ を作り、配る用の estate-collector-<版>.zip も作る
 import { build } from 'esbuild';
 import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
-import { execFileSync } from 'node:child_process';
+import { zipDirectory } from './zip.mjs';
 
 rmSync('dist', { recursive: true, force: true });
 mkdirSync('dist');
@@ -27,7 +27,6 @@ copyFileSync('static/popup.html', 'dist/popup.html');
 if (process.argv.includes('--zip')) {
   const { version } = JSON.parse(readFileSync('static/manifest.json', 'utf8'));
   const zip = `estate-collector-${version}.zip`;
-  rmSync(zip, { force: true });
-  execFileSync('tar', ['-a', '-c', '-f', zip, '-C', 'dist', '.']);
-  console.log(`${zip} を作りました`);
+  const count = zipDirectory('dist', zip);
+  console.log(`${zip} を作りました（${count} ファイル）`);
 }
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index 24a2bcbf4..df5fe0047 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.363';
+export const newVersion = '2.2.364';
```

### backend/scripts/sql/2026-12-09_update_log_2.2.364.sql（新規）
```sql
-- =====================================================================
-- v2.2.364 土地情報DB の拡張機能の配布の zip の直し ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.364', '2026-12-09', '土地情報DBの拡張機能を配るための zip ファイルが、正しく作られるようにしました。');
```
