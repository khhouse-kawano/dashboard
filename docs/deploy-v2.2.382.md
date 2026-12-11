# デプロイ手順 v2.2.382 AI チャットのための知識（指標の定義・開ける画面・用語）

| 対象 | 変わるもの |
|---|---|
| ① SQL | update_log 1行・新しい表3つ（chat_metric・chat_screen・chat_term）と中身・テーブル定義書3本 |
| ① 画面 | `version.ts`（2.2.382）だけ |
| ① PHP・② VPS | なし |

## 順序
```
1. GitHub で v2.2.382 を production へマージ（PR）
2. ① SQL：backend/scripts/sql/2026-12-11_update_log_2.2.382.sql（約44KB。phpMyAdmin の「インポート」で流す）
3. ① 画面：npm run build → /dashboard/
```
- ⚠️ 何度流しても同じ結果になる（表は CREATE TABLE IF NOT EXISTS、中身は「WHERE id > 0」で消して入れ直す。SQL_SAFE_UPDATES のままで通る）。ただし update_log の行は流すたびに増えるので、2回目は先頭の INSERT を除いて流す。

## 何をしたか
DRAFT_chat.md の「材料の渡し方」のうち、変わらない知識を表にした（チャットの画面・② の処理は次の版から）。
- **chat_metric（24件）**：KPI・歩留まり・予算・広告費の定義。言い換え・起算（実績日／反響日）・事業・数える元・数字を出す処理・出ている画面・注意。
  - 分かったこと：同じ「来場率」「契約率」でも画面で分母が違う（チームサマリーは総反響、マーケティング用は来場、建売の販促媒体別は申込）。注文の契約は解約を含み、建売は含まない。「予算」は契約件数の目標（company_achievement）で、広告費（budget）とは別。
  - 要確認（コードから決められないもの）：総反響が未同期の反響を含むか／反響目標・来場予約目標の単位／MKT・PR の分け方／着工・引渡しは Dashboard で数えていない。
- **chat_screen（88件）**：左のメニューとヘッダーの画面すべて。パス・事業・権限・PC だけか・業務ガイドの記事・URL で渡せる条件（JSON）。
  - ⚠️ 反響一覧（/list）は URL で期間しか受け取らない（店舗・担当・媒体は URL から読まない）。DRAFT_chat の例「KH鹿児島店の本日の反響」を開くには、1版目で反響一覧の URL 対応が要る。
  - お客様の名前・電話・住所・メールで探すキーは入れていない（チャットから渡さない）。
  - 業務ガイドの記事が無い画面（28件）は「〇〇の画面」とだけ書いた。
- **chat_term（29件）**：事業・店舗・ブランド・課・反響・同期・起算・歩留まり・販管・広告費・期間・権限など。
- 原稿：`backend/scripts/chat/metrics.md`・`screens.md`・`terms.md`。SQL は `node backend/scripts/chat/build-chat-sql.cjs`（原稿が正）。

## 終わったあとの動作確認（① の phpMyAdmin）
- `SELECT COUNT(*) FROM chat_metric;` → 24、`chat_screen` → 88、`chat_term` → 29
- ヘッダー「システム管理 → テーブル定義書」で chat_metric・chat_screen・chat_term が出る

## 確かめたこと（ローカル）
- SQL を `--safe-updates` 付きで2回流して、件数が同じ（24・88・29）。日本語が化けない。
- テーブル定義書の原稿と実物の列が一致（`--check`。chat_ の3表は問題なし）。

## 次の版でやること
- DRAFT_chat の1版目：② の `ai_chat`・`open_screen`（chat_screen を読む）・`list_shops`・`ai_chat_log`、反響一覧の URL 対応、右上のパネルの入力欄。

## 学ぶべき知識（この版の作業から）
### Docker
1. `docker exec ... mariadb --safe-updates` で ① の SQL_SAFE_UPDATES と同じ条件を試せる。
2. 同じ SQL を2回流して結果が変わらない（冪等）ことを確かめてから本番に出す。
3. スクリプトの標準エラー（件数の表示）を SQL に混ぜない。`2>/dev/null` で標準出力だけを取る（この版で一度混ざって流れなかった）。
### Linux
1. 原稿（md）から SQL を作るスクリプトは標準出力に SQL、標準エラーに件数を出し分ける。
2. 大きな SQL は phpMyAdmin のインポートで流す（貼り付けは長さで切れることがある）。
3. `rg --files` で記事のファイルを全部挙げてから frontmatter を読む。
### Express
1. この版は ② を変えていない。次の版の `open_screen` は chat_screen にある画面と条件だけを許す（それ以外は拒否）。
2. 数字は Claude に数えさせず、chat_metric の logic にある ② の処理で出す。
3. 道具が返すのは定義の文・店舗名・件数だけ（お客様の情報は返さない）。
### SQL
1. 「原稿が正」の表は DELETE して入れ直す。SAFE_UPDATES の下では `WHERE id > 0`（キーの条件）で書く。
2. `CREATE TABLE IF NOT EXISTS` で何度流しても壊れない。
3. 条件の一覧のような可変の形は JSON の文字列で1列に入れる（params）。
### React
1. 画面の URL の条件（readListUrl・useListUrlSync）がそろっていると、チャットから同じ画面を同じ条件で開ける。
2. URL から条件を読まない画面（反響一覧の店舗など）は、チャットからは開くだけになる。
3. 画面を足したら menuDefaults・GUIDE_SCREENS・chat_screen の3つをそろえる。

## 変更したファイル（レビュー用）
- 追加：`backend/scripts/chat/build-chat-sql.cjs`（原稿 → SQL）・`metrics.md`・`screens.md`・`terms.md`
- 追加：`backend/scripts/tabledef/tables/chat_metric.md`・`chat_screen.md`・`chat_term.md`
- 追加：`backend/scripts/sql/2026-12-11_update_log_2.2.382.sql`
- 変更：`frontend/src/utils/version.ts`

### build-chat-sql.cjs
```js
#!/usr/bin/env node
/**
 * AI チャット（DRAFT_chat）が使う知識の原稿から、① に流す SQL を作る（v2.2.382 新規）。
 *
 * ─────────────────────────────────────────────
 * 使い方（リポジトリの直下で）:
 *   node backend/scripts/chat/build-chat-sql.cjs            … 3つの原稿すべて（表を作る文＋中身の入れ替え）
 *   ⚠️ 出力は標準出力。⚠️ その版の update_log の SQL ファイルの末尾に貼る（テーブル定義書と同じ扱い）。
 *
 * 原稿（このディレクトリ）:
 *   metrics.md … 表 chat_metric（指標の定義。KPI・歩留まり・予算・広告費）
 *   screens.md … 表 chat_screen（チャットで開ける画面と、URL で渡せる条件）
 *   terms.md   … 表 chat_term（社内の用語と言い換え）
 *
 * 原稿の形（1件 ＝ 「## 名前」から次の「## 」まで）:
 *   ## 来場
 *   - aliases: 来場数, 来店         （「- キー: 値」の行。キーは表ごとに下の FIELDS）
 *   - basis: actual
 *   説明の文（複数行可。「- キー:」でない行はすべて説明）
 *
 *   ⚠️ screens.md の params は「- param: キー | 意味 | 例」の行を何行でも（JSON の配列にして入れる）。
 *
 * ⚠️⚠️ 原稿が正。SQL は表の中身を消して入れ直す（原稿に無い行は消える）。⚠️ 何度流しても同じ結果になる。
 * ⚠️ ① は SQL_SAFE_UPDATES。消すのは「WHERE id > 0」（キーの条件）で書く。
 * ⚠️ お客様の名前・電話・住所などの実際の値を書かない。数字（件数）も書かない（数字は ② の集計で出す）。
 * ─────────────────────────────────────────────
 */
const fs = require('fs');
const path = require('path');

const version = (() => {
  const text = fs.readFileSync(path.join(__dirname, '../../../frontend/src/utils/version.ts'), 'utf8');
  const m = /newVersion\s*=\s*['"]([^'"]+)['"]/.exec(text);
  if (m === null) throw new Error('version.ts の newVersion が読めません');
  return m[1];
})();

const q = (s) => (s === null || s === undefined || s === '' ? 'NULL' : "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "''") + "'");

/** 表ごとの列（原稿のキー → 列）。⚠️ name と description はどの表にもある */
const TABLES = {
  'metrics.md': {
    table: 'chat_metric',
    comment: 'AI チャットの知識：指標の定義（原稿 backend/scripts/chat/metrics.md）',
    fields: {
      aliases: ['aliases', 'VARCHAR(500)', '言い換え（, 区切り）'],
      basis: ['basis', 'VARCHAR(20)', '起算：actual 実績日 / inquiry 反響日 / both / none'],
      divisions: ['divisions', 'VARCHAR(100)', '事業（order,spec,used,realty の , 区切り）'],
      formula: ['formula', 'VARCHAR(500)', '率・単価の計算（分子 / 分母）'],
      source: ['source', 'TEXT', '数える元（表・列・条件）'],
      logic: ['logic', 'VARCHAR(500)', '数字を出す処理（ファイル・関数）。⚠️ 数字は必ずここで出す'],
      screens: ['screens', 'VARCHAR(500)', '出ている画面のパス（, 区切り）'],
      caution: ['caution', 'TEXT', '注意・事業の違い・要確認'],
    },
  },
  'screens.md': {
    table: 'chat_screen',
    comment: 'AI チャットの知識：開ける画面と URL で渡せる条件（原稿 backend/scripts/chat/screens.md）',
    fields: {
      aliases: ['aliases', 'VARCHAR(500)', '言い換え（, 区切り）'],
      path: ['path', 'VARCHAR(100)', '画面の URL のパス（1段）'],
      menu: ['menu', 'VARCHAR(100)', 'メニューの見出し'],
      divisions: ['divisions', 'VARCHAR(100)', '開ける事業（order,spec,used,realty の , 区切り。空は全事業）'],
      authority: ['authority', 'VARCHAR(200)', '見られる権限（空は全員）'],
      pc_only: ['pc_only', 'TINYINT(1)', '1 = PC だけ'],
      guide: ['guide', 'VARCHAR(200)', '業務ガイドの記事のタイトル'],
      param: ['params', 'TEXT', 'URL で渡せる条件（JSON 配列 [{key, meaning, example}]）'],
      note: ['note', 'TEXT', '注意'],
    },
  },
  'terms.md': {
    table: 'chat_term',
    comment: 'AI チャットの知識：社内の用語（原稿 backend/scripts/chat/terms.md）',
    fields: {
      aliases: ['aliases', 'VARCHAR(500)', '言い換え（, 区切り）'],
      divisions: ['divisions', 'VARCHAR(100)', '関係する事業（空は全事業）'],
    },
  },
};

const parse = (file, def) => {
  const text = fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/\r\n/g, '\n');
  const blocks = text.split(/^## /m).slice(1);
  const seen = new Set();
  return blocks.map((b) => {
    const [head, ...rest] = b.split('\n');
    const name = head.trim();
    if (!name) throw new Error(`${file}: 名前の無い「## 」があります`);
    if (seen.has(name)) throw new Error(`${file}: 「${name}」が2つあります`);
    seen.add(name);
    const row = { name, description: [] };
    const params = [];
    for (const line of rest) {
      const m = /^- ([a-z_]+): ?(.*)$/.exec(line);
      if (m && def.fields[m[1]]) {
        if (m[1] === 'param') {
          const [key, meaning, example] = m[2].split('|').map((s) => s.trim());
          params.push({ key, meaning: meaning || '', example: example || '' });
        } else row[m[1]] = m[2].trim();
      } else if (m && !def.fields[m[1]]) {
        throw new Error(`${file}「${name}」: 知らないキー ${m[1]}`);
      } else row.description.push(line);
    }
    row.description = row.description.join('\n').trim();
    if (def.fields.param) row.param = params.length ? JSON.stringify(params) : '[]';
    if (!row.description) throw new Error(`${file}「${name}」: 説明がありません`);
    return row;
  });
};

const out = [];
out.push(`-- AI チャットの知識（v${version}）。backend/scripts/chat/build-chat-sql.cjs で作成。⚠️ 原稿が正（表の中身を入れ替える）`);
for (const [file, def] of Object.entries(TABLES)) {
  const rows = parse(file, def);
  const cols = Object.values(def.fields);
  out.push('');
  out.push(`CREATE TABLE IF NOT EXISTS ${def.table} (`);
  out.push("  id INT UNSIGNED NOT NULL AUTO_INCREMENT,");
  out.push("  name VARCHAR(100) NOT NULL COMMENT '名前（チャットが探す言葉）',");
  for (const [col, type, cm] of cols) out.push(`  ${col} ${type} NULL COMMENT ${q(cm)},`);
  out.push("  description TEXT NOT NULL COMMENT '説明（非エンジニア向け）',");
  out.push("  updated_version VARCHAR(20) NOT NULL COMMENT '原稿から入れた版',");
  out.push("  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,");
  out.push("  PRIMARY KEY (id),");
  out.push("  UNIQUE KEY uk_name (name)");
  out.push(`) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT=${q(def.comment)};`);
  out.push(`DELETE FROM ${def.table} WHERE id > 0;`);
  const keys = Object.keys(def.fields);
  const colNames = ['name', ...keys.map((k) => def.fields[k][0]), 'description', 'updated_version'];
  out.push(`INSERT INTO ${def.table} (${colNames.join(', ')}) VALUES`);
  out.push(rows.map((r) => '(' + [q(r.name), ...keys.map((k) => (def.fields[k][1].startsWith('TINYINT') ? (r[k] === '1' ? '1' : '0') : q(r[k]))), q(r.description), q(version)].join(', ') + ')').join(',\n') + ';');
  process.stderr.write(`${def.table}: ${rows.length} 件\n`);
}
process.stdout.write(out.join('\n') + '\n');
```
