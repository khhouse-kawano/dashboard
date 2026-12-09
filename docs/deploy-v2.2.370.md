# デプロイ手順 v2.2.370　分析用の安全なDB（DRAFT_MCP.md 段階1）

⚠️ v2.2.369 のあと（v2.2.370 のブランチは main（v2.2.369 マージ済み）から切ってある）。
- ② VPS に**分析DB（別コンテナ analytics-db）**を足し、本番の DB から**個人情報を除いた写し**を毎晩 3 時台に作り直す。段階2（SQL の窓口・MCP の道具）の土台。
- 作り方は「写すと決めた列だけを本番から SELECT して入れる」。氏名・電話・メール・番地・自由記述のメモは**SELECT もしない**ので、分析DB にも VPS のディスクにも書かれない。
- 本番に新しい列・テーブルが増えたら、**写さずに「未分類」として知らせる**（作り直しは止めない。2026-12-09 決定）。
- 読み取り専用のユーザー `analytics_ro`（SELECT だけ・analytics.* だけ・1文 15 秒まで・同時 5 接続まで）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行 | ① DB `backend/scripts/sql/2026-12-09_update_log_2.2.370.sql` |
| 2 | 分析DB のコンテナ・作り直しの処理・毎晩の予定・手で作り直す道具 | ② VPS `docker-compose.prod.yml`・`backend-express/src/features/analytics/`・`src/cli/analyticsRebuild.ts` |
| 3 | 環境変数 3 つ（パスワード 2・ソルト 1） | ② VPS `.env.prod`（⚠️ 手で足す） |
| 4 | 版の表示 2.2.370 | ① 画面 `frontend` |
| ― | ① の PHP・① の DB の表・画面の機能・MCP | **変更なし**（MCP の道具は段階2） |

## 順序
```
1. GitHub で v2.2.370 を production へマージ（PR）
2. ① SQL：2026-12-09_update_log_2.2.370.sql   ← 1回だけ
3. ② VPS：.env.prod に 3 つ足す → コードを取る → analytics-db を立てる → express-api を作り直す
4. ② VPS：初回の作り直しを手で流す（夜か、① が空いている時間に）
5. ① 画面：ビルドして上げる
```

### 手順2　【① SQL】
```bash
mysql < 2026-12-09_update_log_2.2.370.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```

### 手順3　【② VPS】
⚠️ 値は画面に出さずに .env.prod の末尾へ足す（1回だけ。⚠️ 2回流すと行が重なる。先に `grep -c ANALYTICS_ .env.prod` が 0 であることを確かめる）。
```bash
cd ~/dashboard
grep -c ANALYTICS_ .env.prod
printf 'ANALYTICS_DB_ADMIN_PASSWORD=%s\n' "$(openssl rand -hex 24)" >> .env.prod
printf 'ANALYTICS_RO_PASSWORD=%s\n' "$(openssl rand -hex 24)" >> .env.prod
printf 'ANALYTICS_PSEUDO_SALT=%s\n' "$(openssl rand -hex 24)" >> .env.prod
grep -c ANALYTICS_ .env.prod
```
- 最後の数が 3 ならよい。⚠️ `ANALYTICS_PSEUDO_SALT` は**これから変えない**（変えると代理キーが前の日と合わなくなる）。
```bash
git fetch --depth 1 origin production
git checkout FETCH_HEAD
dcp up -d analytics-db
dcp ps analytics-db
dcp build express-api
dcp up -d express-api
dcp logs express-api | grep analytics
```
- `dcp ps analytics-db` が `healthy` になってから express-api を上げる（初回は 1〜2 分）。
- ログに「analytics: 毎晩 3 時台（日本時間）に分析DB を作り直します」が出ればよい。「環境変数が無い」なら .env.prod を見直す。

### 手順4　【② VPS】初回の作り直し（手で）
⚠️ ① の DB を 2〜3 分ほど読み続ける（ローカルで約 2.5 分・250 万行）。昼の忙しい時間は避ける（そのまま待てば今夜 3 時台に自動で作る）。
```bash
dcp exec express-api node dist/cli/analyticsRebuild.js
```
- 最後に `"status": "ok"`・`"tables": 161` 前後・`"unclassifiedColumns": []`・`"tableErrors": []` が出ればよい。
- 未分類（`unclassifiedColumns`・`unclassifiedTables`）が出たら、そのまま使ってよい（その列は写していない）。エージェントに伝えて定義に足す。
```bash
dcp exec analytics-db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" -e "SELECT id, started_at, status, table_count, row_count, duration_ms FROM analytics_meta.rebuild_log ORDER BY id DESC LIMIT 3; SELECT user, max_user_connections, max_statement_time FROM mysql.user WHERE user = \"analytics_ro\";"'
```
- `analytics_ro` が 5・15.000000 で出ればよい。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. 【② VPS】`dcp ps` で analytics-db が `healthy`、express-api が `Up`。
2. 【② VPS】手順4 の rebuild_log が `ok`。翌朝、3 時台の行が増えている（`started_at` が今日の 03 時台）。
3. 【② VPS】`docker stats --no-stream` で analytics-db のメモリが 1.5GB の上限の中。
4. 【① 画面】版の表示が 2.2.370。画面の機能は変わらない。
- ① の動作確認（トークン無しで 401）は、新しい request が無いので不要。

## 確かめたこと（ローカル）
- ローカルの compose に同じ analytics-db（127.0.0.1:3308）を立て、ローカルの DB（本番の日次バックアップ）から作り直した：**161 テーブル・約 250 万行・約 2.5 分**、エラーなし。
- `bk/analytics/test370.cjs`（**43 項目すべて OK**）：
  - 写すテーブルがすべてある・写さないテーブル（退避・秘密・操作の記録 46）が無い・件数が本番（ローカル）と同じ。
  - 「写さない」と決めた列（730）が無い・写す列はすべてある。氏名・電話・`ip_hash`・`staff.password`・`api_token`・資金計画書の名前・メモが無い。勝因メモ・年収・生年月日・販促媒体・社員名はある（決定どおり）。
  - お客様の情報が入るテーブルの文字の列（2,534 列）をすべて REGEXP で調べ、**メール・電話の形の値が 0 件**。
  - 代理キーは 64 桁の16進だけ・計算（ソルト付き SHA-256）と同じ・顧客DB と反響を代理キーでつなげる（40,230 件）。
  - 住所の列（107）に番地の数字が無い（例「鹿児島県鹿児島市」）。URL に ? 以降が無い。
  - `analytics_ro`：SELECT はできる／INSERT・UPDATE・DELETE・CREATE・DROP・ALTER・analytics_meta・mysql.user・ファイルへの書き出し・ユーザーの作成は断られる／15 秒を超える SQL は止まる／6 本目の接続は断られる。
  - ローカルの DB に一時の列とテーブルを足して作り直すと、**未分類として知らせ、写さない**。rebuild_log にも残る（一時の列とテーブルは消した）。
  - 作り直しの最中に `analytics_ro` で 707 回読み、**失敗 0**（ブルーグリーンの入れ替え）。
- 毎晩の予定が「その日に作り終えたか」を rebuild_log で判断できることを確かめた。型チェック（②）。
- ⚠️ 1回目の確かめで、**日本語の列名**（`raclear_*` の「メールアドレス」「電話番号」、`pgcloud` の「携帯番号」など）と**自由記述の記録**（`call_log`・`action`・`survey`・`raw_data`）にメール・電話が残るのが見つかった。英語の名前のルールだけでは足りないので、次の 3 つを足した。
  1. 日本語の列名のルール。
  2. 定義を作るときにローカルの値を実際に調べる（多ければ写さない・まれならその部分を伏せる）。
  3. 作り直しのときに、お客様のテーブルの文字の列をすべて伏せる。

## 決めたこと・判断したこと（2026-12-09）
- 置き場所：② VPS の別コンテナ（案A）。VPS は 4コア・3.8GB・ディスク空き 133GB。analytics-db はメモリ 1.5GB（innodb 768MB）・CPU 1.5 まで。外には出さない（ports なし）。
- 勝因メモ・年収・生年月日（・年齢・性別）は分析に要るので**写す**（利用者の決定）。
- 新しい列・テーブルは**止めずに除外して知らせる**（利用者の決定。DRAFT の「構築を止める」から変更）。
- 毎晩 1 回でよい（利用者の決定）。起動しただけでは作らない（昼に ① を読みに行かないため）。
- 段階2 の SQL の道具は既存の MCP（`mcp-server/`）に**同じサーバーとして足す**。使い分けは質問の頭の印で決める：`固定)`＝今の集計ツール、`自由)`＝SQL（利用者の決定）。
- 写し方：`keep`（そのまま）・`drop`（写さない）・`pseudo`（代理キー）・`area`（都道府県＋市区町村まで）・`urlpath`（? 以降を捨てる）・`scrub`（メール・電話を伏せる）。
- テーブルは3つに分けた：写さない（46）／業務の台帳（社員・店舗・物件・広告など。名前や所在地もそのまま）／それ以外＝お客様の情報が入るテーブル（**既定はこちら＝厳しいほう**）。
- `competitor_name`（競合負けの相手）・`customized_input_*`（他決理由のメモ）・`competitor_lost_contract_reason` は DRAFT どおり写さない。⚠️ 競合の会社名は個人情報ではないので、分析に要るなら写すように変えられる（要確認）。
- 定義（`maskPolicy.ts`）はルール（`maskRules.ts`）から作る生成物でコミットする。一覧表は `backend-express/docs/analytics-mask-policy.md`（定義書の原稿の代わり。① の DB の表は増えていないので、テーブル定義書は直していない）。

## 次の版でやること（段階2）
- `GET /api/v1/analysis/schema`（テーブル・列・業務の意味。写していない列は「使えない」と明記）と `/api/v1/analysis/sql`（SELECT だけ・構文で判定・自動の LIMIT・二重のタイムアウト・写していない列名の拒否・監査ログ）。
- MCP（`mcp-server/`）に `describe_schema`・`run_sql` などを足す。`自由)` で始まる質問だけ `run_sql`、`固定)` は今の道具。
- 作り直しの記録（未分類の列）を、段階2 のスキーマの応答か Master の画面で見られるようにする。

## 学ぶべき知識（この版の作業から）
### Docker
1. 本番の DB とは**別のコンテナ**にすると、重い SQL が本番の DB に響かない。`mem_limit`・`cpus` で VPS の中の取り合いも抑えられる。
2. `ports` を書かないコンテナは、同じ compose の中（express-api）からしか届かない。外に出したくない DB はこうする。
3. compose の `${VAR:?message}` は値が無いと**すべての dcp のコマンド**が止まる。1つのコンテナのための値には `${VAR:-}` を使い、そのコンテナだけ起動に失敗させる。

### Linux
1. `printf 'KEY=%s\n' "$(openssl rand -hex 24)" >> .env.prod` で、秘密の値を画面に出さずにファイルへ足せる。
2. `grep -c` で行の数だけを数えると、中身（秘密の値）を見ずに「入っているか」を確かめられる。
3. `sh -c '… "$MARIADB_ROOT_PASSWORD" …'` と単引用符で包むと、変数はコンテナの中で展開される（VPS のシェルの履歴に値が残らない）。

### Express
1. 大きな表を写すときは `query().stream()` で 1 行ずつ読み、`for await` の中で INSERT を待つ。メモリに全件を載せず、読む速さが書く速さに合う。
2. mysql2 の promise 版の接続には stream が無い。中の callback 版の接続（`connection.connection`）で流す。
3. 定時の処理は「時刻が来たか」だけでなく「今日もう済んだか」を DB で確かめると、② を再起動しても二重に走らない。

### SQL
1. `RENAME TABLE a.x TO old.x, build.x TO a.x, …` は**1文で入れ替わる**。読む人には前の版か新しい版のどちらかが見える（ブルーグリーン）。
2. MariaDB は `ALTER USER … WITH MAX_USER_CONNECTIONS 5 MAX_STATEMENT_TIME 15` でユーザーごとに接続数と1文の時間を縛れる。アプリの判定に頼らず DB が止める。
3. 長いテキストの一意の索引は、MariaDB が裏で HASH 型の索引を作る。`SHOW INDEX` の `Index_type` が BTREE でない索引は、そのまま写すと「キーが長すぎる」になる。

### React
1. 今回は画面の変更なし。版の表示（version.ts）だけ上げる。update_log が無いと更新履歴が欠ける。
2. 画面に出す数字を「分析DB」から読むようにするときは、毎晩の写しなので**今日の分が入っていない**ことを画面に書く（段階2 以降の注意）。
3. 新しい道具（MCP）が増えても、画面の GET・POST の作りは変えない（分析DB は Claude の分析専用）。

## 変更したファイルの一覧
| ディレクトリ | ファイル | 何か |
|---|---|---|
| backend-express/src/features/analytics/ | **maskRules.ts**（新規） | 写し方のルール（decide・excludedTableReason・BUSINESS_TABLES・EXCLUDED_TABLES・PSEUDO_COLUMNS・URLPATH_COLUMNS・OVERRIDES・SCAN_SKIP_RE） |
| 〃 | **maskPolicy.ts**（新規・生成物 4,666 行） | EXCLUDED_TABLE_LIST・MASK_POLICY（テーブル→列→扱い） |
| 〃 | **transform.ts**（新規） | pseudonymize・toArea・toUrlPath・scrubText・transformValue |
| 〃 | **rebuild.ts**（新規） | rebuildAnalytics・isAnalyticsConfigured・connectAnalyticsAdmin・jstNow（copyTable・swap・ensureReadOnlyUser・ensureMeta） |
| 〃 | **scheduler.ts**（新規） | startAnalyticsScheduler（10分ごとに確かめ、3 時台にその日まだなら作る） |
| backend-express/src/cli/ | **analyticsRebuild.ts**（新規） | 手で作り直す |
| 〃 | **analyticsPolicy.ts**（新規） | maskPolicy.ts と一覧表を作り直す（ローカル専用。値も調べる） |
| backend-express/docs/ | **analytics-mask-policy.md**（新規・生成物） | 写さないテーブル・そのまま写さない列の一覧 |
| backend-express/src/config/ | env.ts | env.analytics |
| backend-express/src/ | server.ts | startAnalyticsScheduler を呼ぶ |
| リポジトリ直下 | docker-compose.prod.yml・docker-compose.yml | analytics-db・ANALYTICS_* |
| frontend/src/utils/ | version.ts | newVersion 2.2.370 |
| backend/scripts/sql/ | 2026-12-09_update_log_2.2.370.sql（新規） | update_log |

## 業務ガイド・テーブル定義書
- 業務ガイド：画面が変わらないので直していない。
- テーブル定義書：① の DB の表は増えていないので直していない（分析DB の写し方は `backend-express/docs/analytics-mask-policy.md`）。

## 変更したコード（レビュー用）
### backend-express/src/features/analytics/maskRules.ts（新規）
```ts
/**
 * 分析DB（analytics。② VPS の別コンテナ analytics-db）に写す列の決め方（v2.2.370。DRAFT_MCP.md 段階1）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ ここは「ルール」。実際に使うのは、このルールで作った **maskPolicy.ts（生成物・コミットする）**。
 *   ルールを直したら `npx tsx src/cli/analyticsPolicy.ts` で maskPolicy.ts を作り直し、差分を目で確かめてからコミットする。
 * ⚠️ 作り直しのとき（rebuild.ts）は maskPolicy.ts に**書いていない列は写さない**（新しい列は「未分類」として除外して知らせる。2026-12-09 決定）。
 *   ⚠️ ルールで自動に写すことはしない（新しい列に個人情報が入っていても素通りしないように）。
 *
 * 扱い（Method）
 *   keep    … そのまま写す
 *   drop    … 写さない（氏名・電話・メール・番地まで・自由記述のメモ・URL のパラメータ・秘密の値）
 *   pseudo  … 代理キー（SHA-256(ソルト＋正規化した値)）。同じ人を数えるためだけに使う。元には戻せない
 *   area    … 住所を「都道府県＋市区町村」まで（番地・建物名は捨てる。読めなければ NULL）
 *   urlpath … URL の ? と # より後ろを捨てる（パラメータに個人の値が入ることがある）
 *   scrub   … 写すが、値の中のメールアドレス・電話番号を「[メール]」「[電話]」に置き換える
 *
 * ⚠️ 名前のルールのあとで、ローカルの値を実際に調べる（src/cli/analyticsPolicy.ts）。メール・電話の形の値が
 *   多い列（20件以上か1%以上）は drop、まれな列は scrub にする（日本語の列名・自由記述の記録のもれを値で拾う）。
 * ⚠️ さらに作り直しのとき、お客様の情報が入るテーブルの keep の文字の列は、すべて scrub と同じ置き換えをする（後から書き込まれた値の分）。
 *
 * ⚠️ 2026-12-09 の決定：勝因メモ（competitor_win_reason）・年収・生年月日・年齢・性別は分析に要るので keep。
 * ─────────────────────────────────────────────
 */

export type Method = 'keep' | 'drop' | 'pseudo' | 'area' | 'urlpath' | 'scrub';

export interface Decision {
  method: Method;
  /** なぜその扱いか（maskPolicy.ts と定義書に出す） */
  reason: string;
}

/** 名前で写さないテーブル（退避・旧版・取り込み途中のコピー） */
export const BACKUP_TABLE_RE = /(_bk|backup|_old|_import$|_349$|^zz\d+_)/;

/**
 * 中身で写さないテーブル。
 * ⚠️ 秘密の値・ログイン/操作の記録（社員の行動）・個人情報の差分を丸ごと持つ記録・AI の出力・ユーザーの画面の状態。
 */
export const EXCLUDED_TABLES: Readonly<Record<string, string>> = {
  api_credential: '外部APIの資格情報（暗号文）',
  analysis_api_key: '分析APIのキー',
  analysis_query_log: '分析APIの監査ログ（誰が何を引いたか）',
  analysis_report: 'Claude の分析レポート（本文に集計値・名前が入る）',
  analysis_report_view_log: 'レポートの閲覧記録（社員の行動）',
  ai_analysis_job: 'Claude の分析の本文',
  ai_usage_log: 'AI の利用ログ',
  kpi_analysis_history: 'Claude の KPI 分析の保存結果',
  app_state: 'アプリの設定',
  black_list: 'ブラックリスト（個人の名簿）',
  maillist: 'メールの名簿',
  inquiry_dup_exclude: '重複判定から外す値（社員のメール・電話そのもの）',
  'k-snap_customer': '公開ギャラリーのお客様（パスワード）',
  security_log: 'セキュリティログ（IP・端末）',
  login_log: 'ログインの記録（社員の行動）',
  staff_access_log: '画面のアクセス記録（社員の行動）',
  user_state: 'ユーザーごとの画面の状態',
  master_data_log: '顧客の変更履歴（変更前後の値＝個人情報をそのまま持つ）',
  guide_history: '業務ガイドの変更履歴',
  shared_report: '共有したレポート（共有キー）',
  sync_run_log: 'sync の実行結果',
  estate_import_log: '土地情報の取り込みの記録',
  land_audit: '土地仕入の更新履歴（変更前後の値）',
  realty_practice_logs: 'ロープレ練習の記録',
};

/**
 * 業務の台帳（お客様の個人情報が入らないテーブル）。
 * ⚠️ ここに無いテーブルは「お客様の情報が入るテーブル」として厳しく扱う（既定は厳しいほう）。
 *   ⚠️ 名前（name）・住所・自由記述を写してよいのは、ここに入れたテーブルだけ。
 */
export const BUSINESS_TABLES: ReadonlySet<string> = new Set([
  'achievement', 'athome_summary_db', 'budget', 'building', 'building_yearly', 'call_achievement', 'call_status',
  'column_definition', 'company_achievement', 'competitor_pdf', 'contract_expected', 'contract_goal',
  'estate_athome', 'estate_geocode', 'estate_homes', 'estate_info', 'estate_listing', 'estate_listing_history', 'estate_patrol', 'estate_suumo',
  'event_calendar', 'event_form', 'form_list', 'form_table', 'google_ad_clicks', 'google_review', 'guide_article',
  'homes_summary_db', 'house_maker', 'households', 'households_c', 'information', 'internal_campaign', 'introductory',
  'kaeru_building', 'kaeru_estate_property',
  'land_approach', 'land_area', 'land_daily_count', 'land_deal', 'land_kpi_def', 'land_manual_actual', 'land_member', 'land_option',
  'land_report', 'land_review', 'land_setting', 'land_source', 'land_stock', 'land_target', 'land_vendor',
  'last_click_medium', 'lg_code', 'loan_plan_rate', 'loan_product', 'loan_rate', 'medium_kaeru', 'medium_list', 'medium_resale',
  'menu_item', 'meta_ad_daily', 'meta_ad_items', 'meta_ads', 'ownershouse', 'pg_estate_info', 'population', 'property_db', 'property_list_kaeru',
  'registered_estate', 'satbase_property', 'satbase_property_flag', 'section_list', 'shop_list', 'shop_list_accounting',
  'spreadSheet', 'staff', 'staff_count', 'staff_list', 'staffcontract', 'suumo_property', 'suumo_resale_summary',
  'table_definition', 'tracking_sites', 'trade_area', 'update_log',
]);

/** どのテーブルでも写さない：秘密の値 */
const SECRET_RE = /^(password|pass|api_token|token|.*_token|key_hash|key_ciphertext|key_iv|key_tag|key_fingerprint|key_hint|share_key|heartbeat|log)$/i;

/** どのテーブルでも写さない：人の連絡先（業務の台帳の社員のメールも） */
const CONTACT_RE = /(^|_)(e?mail|mail_?(to|cc)|tel\d?|telephone|phone(_?\d|_number|_call)?|mobile(_phone_number)?|landline|fax|line_?(id|uid)|line_display_name|zip(_?code)?(_\d)?|postal_?code|postalcode)(_[a-z]+)?$|^(emailAddress|mhl_mail|friendTel|friendLineId|x_tel|k_tel|k_mail|origin_agent_tel|company_tel|listing_company_tel|shop_zip)$/i;

/** 連絡先に見えるが、数・印・区分なので写す */
const CONTACT_OK = new Set([
  'mail_sent', 'mailPermission', 'email_send_flag', 'email_subscription_status', 'notify_sent', 'cnt_mail', 'inquiry_mobile', 'pv_mobile',
  'inquiry_line', 'mail_message_id', 'customer_contacts_preferred_method_of_contact', 'preferred_contact_method', 'other_contact_method',
]);

/** 代理キーにする列（テーブル.列）。⚠️ 同じ人を事業・表をまたいで数えるため。元の値は写さない */
export const PSEUDO_COLUMNS: ReadonlySet<string> = new Set([
  'inquiry_dup_key.mail_key', 'inquiry_dup_key.mobile_key',
  'tracking_conversions.email_hash', 'tracking_conversions.tel_hash',
  'master_data.customer_contacts_email', 'master_data.customer_contacts_mobile_phone_number',
  'master_data_kaeru.customer_contacts_email', 'master_data_kaeru.customer_contacts_mobile_phone_number',
  'master_data_resale.customer_contacts_email', 'master_data_resale.customer_contacts_mobile_phone_number',
  'master_data_planner.customer_contacts_email', 'master_data_planner.customer_contacts_mobile_phone_number',
  'inquiry_customer.mail', 'inquiry_customer.mobile',
  'inquiry_customer_kaeru.mail', 'inquiry_customer_kaeru.mobile',
  'inquiry_customer_resale.mail', 'inquiry_customer_resale.mobile',
  'inquiry_introductory.dedupKey',
]);

/** お客様の情報が入るテーブルで写さない：人の名前（社員の名前の列は STAFF_RE で残す） */
const PERSON_NAME_RE = /^(building|name|name_?kana|namekana|kana|furigana|full_?name|(first|last)_name(_kana|_kanji)?|(sei|mei)_kana.*|kana_.*|name_[a-z]+|.*_name_kana(_\d)?|customer_contacts_name(_\d)?|customer_?name|client_user_name|registrant(name|kana)|registername|friend(name|kana)|introduction(_person)?_?name|referrername|survey_referrer_allgrit|line_name_allgrit|username|user_name|updatename|seller_name|car_name|unit_name|k_(h_|w_)?name|k_kana|selling_address_kana|family_member_\d|kids|family|family_info|relationship|estate_name_\d|contract_property_name|customerName)$/i;

/** 社員・店舗・媒体など、お客様のテーブルにあっても写す名前 */
const STAFF_RE = /(^|_)(staff|staffname|staff_name|user|by_name|created_by|updated_by|confirmed_by|edited_by|interviewed_user|store|store_name|shop|shop_name|branch_name|division_name|media_name\d?|medium|campaign_?name|sales_promotion_name(_\d)?|discovered_reason_name|ad_name|adset_name|ad_group_name|advertiser_name|property_tour_name|property_name(_\d|\d)?|property_db_name|propname|building_name|buildingname|mansionname|line_name|station(\d_)?name|desired_nearby_station\d_(line_)?name|bank_name|city_name|pref_name|area_name|ms_name|agent_name|vendor_name|origin_agent|origin_company|original_company|company_staff|handling_company|real_estate_company|listing_company|construction_company)$/i;

/** お客様の情報が入るテーブルでは「都道府県＋市区町村」まで（業務の台帳では物件の所在地なのでそのまま） */
const ADDRESS_RE = /(address|addr\d?$|^addr|street|full_address|^area$|place_detail|preferred_area_\d|desired_area\d_address|desired_area_detail|company_location|propertyaddress|t_addr|k_addr)/i;
/** extra_address_info は名前に反して「メールアドレス②」 */
const ADDRESS_NOT = new Set(['extra_address_info', 'map_address', 'shop_address']);

/** お客様の情報が入るテーブルで写さない：自由記述（名前・電話が書き込まれていることがある）・勤め先・URL */
const FREE_TEXT_RE = /(memo|note|notes|remark|remarks|comment|message|body|bikou|hearing|detail|_text$|^text$|content|contents|other|free|requests|wish|lots|lands|^s\d$|reason|employer|work|company|url|referr|params|landing|user_agent|ip_hash|^ip$|via_ip|request_material_file_name\d|social_style_note|interest_other|callDates|keyinfo|(^|_)log$|history|^action$|survey$|opinion|raw_data)/i;

/** 自由記述に見えるが、選択肢・区分・数（分析の次元）なので写す */
const FREE_TEXT_OK = new Set([
  'competitor_win_reason', // ⚠️ 2026-12-09 決定（勝因。分析に要る）
  'discovered_reason_name', 'ticket_stop_reason_type', 'appointment_cancel_reason_type', 'lostReason', 'endReason',
  'reasonForConsidering', 'survey_reason_allGrit', 'otherLoans', 'otherIncomePerson', 'otherAnnualIncome', 'survey_other_earner_allGrit',
  'survey_other_income_allGrit', 'survey_other_loans_allGrit', 'other_property_type_1', 'other_property_type_2', 'other_property_type_3', 'other_property_type_4',
  'utm_content', 'otherCompaniesInterested', 'ourCompanyFirstChoice', 'interview', 'message_allGrit', 'message_received', 'detail_page_views',
  'companyId', 'company_code', 'company_property_code', 'company_property_id', 'company_management_number', 'job_mochiie',
  'customer_contacts_preferred_contact_time', 'customer_contacts_preferred_method_of_contact', 'preferred_contact_time', 'preferredContactTime',
]);

/** URL のパラメータを捨てて写す列（テーブル.列）。サイトの中のページの場所は分析に使う */
export const URLPATH_COLUMNS: ReadonlySet<string> = new Set([
  'tracking_touches.landing_url', 'tracking_pageviews.url', 'tracking_pageviews.prev_url', 'tracking_conversions.page_url',
]);

/** 個別に決めたもの（ルールより先に見る）。⚠️ 理由を必ず書く */
export const OVERRIDES: Readonly<Record<string, Decision>> = {
  'tracking_touches.ip_hash': { method: 'drop', reason: 'IP のハッシュ（IP は候補が少なく総当たりで戻せる。DRAFT_MCP）' },
  'tracking_touches.geo_country': { method: 'keep', reason: 'IP から推した国（個人を指さない）' },
  'tracking_touches.geo_pref': { method: 'keep', reason: 'IP から推した都道府県（個人を指さない）' },
  'satbase_property.customer_name': { method: 'drop', reason: 'お客様名（業務の台帳だがこの列だけ個人情報）' },
  'staff.mail': { method: 'drop', reason: '社員のメール（分析に要らない）' },
  'staff.url': { method: 'drop', reason: '社員の画面の URL' },
  'contract_customer.name': { method: 'drop', reason: '邸名（契約者名）' },
  'competitor_pdf.name': { method: 'keep', reason: '他社の資料の表示名' },
  'event_db.child': { method: 'keep', reason: '来場人数（子ども）' },
  'inquiry_customer.referrer': { method: 'drop', reason: '参照元の URL（パラメータに個人の値が入ることがある）' },
  'master_data.competitor_name': { method: 'drop', reason: '競合負けの相手（DRAFT_MCP でマスク）' },
  'master_data_kaeru.competitor_name': { method: 'drop', reason: '競合負けの相手（DRAFT_MCP でマスク）' },
  'master_data_resale.competitor_name': { method: 'drop', reason: '競合負けの相手（DRAFT_MCP でマスク）' },
  'master_data_planner.competitor_name': { method: 'drop', reason: '競合負けの相手（DRAFT_MCP でマスク）' },
  'contract.company': { method: 'keep', reason: 'グループの会社（お客様の勤め先ではない）' },
  'land_deal.seller_name': { method: 'drop', reason: '売主の名前（業務の台帳だがこの列だけ個人）' },
  'ieuru_resale.mansionName': { method: 'drop', reason: '査定を頼んだお客様の家の建物名（住所と合わせると個人が分かる）' },
  'ieuru_resale.buildingName': { method: 'drop', reason: '査定を頼んだお客様の家の建物名（住所と合わせると個人が分かる）' },
};

const CUSTOM_INPUT_RE = /^customized_input_/i;

/** 日本語の列名（取り込んだ CSV のまま。pgcloud・raclear_*）：どのテーブルでも写さない連絡先 */
const JP_CONTACT_RE = /メールアドレス|電話|携帯|FAX|ファックス|郵便/;
/** 日本語の列名：お客様の情報が入るテーブルで写さない（名前・番地・建物・自由記述） */
const JP_PERSON_RE = /^(姓|名|セイ|メイ)$|名前|氏名|ニックネーム|ビル名|建物|番地|備考|メモ|質問|ネック|コメント|要望/;

/** 値を調べない・置き換えない列（ID・キー・ハッシュ・経緯度・URL。数字の並びが電話に見えるだけ） */
export const SCAN_SKIP_RE = /(^|_)(id|ids|no|key|hash|uuid|lat|lng|lat_lng|lat_and_long|url|uri|path)$|_id$|Id$|_?url\d?$|_key$|_hash$/i;

/**
 * 1列の扱いを決める。⚠️ 写さないテーブル（BACKUP_TABLE_RE・EXCLUDED_TABLES）には呼ばない。
 */
export const decide = (table: string, column: string): Decision => {
  const key = `${table}.${column}`;
  const override = OVERRIDES[key];
  if (override) return override;
  if (PSEUDO_COLUMNS.has(key)) return { method: 'pseudo', reason: '同じ人を数える代理キー（元の値は写さない）' };
  if (URLPATH_COLUMNS.has(key)) return { method: 'urlpath', reason: 'サイトの中の場所（? 以降は捨てる）' };
  if (SECRET_RE.test(column)) return { method: 'drop', reason: '秘密の値・大きな記録' };
  if (JP_CONTACT_RE.test(column) && !/可否/.test(column)) return { method: 'drop', reason: '連絡先（日本語の列名）' };
  if (CONTACT_RE.test(column) && !CONTACT_OK.has(column)) return { method: 'drop', reason: '連絡先（メール・電話・LINE・郵便番号）' };

  const business = BUSINESS_TABLES.has(table);
  if (business) return { method: 'keep', reason: '業務の台帳' };

  // ここから下は、お客様の情報が入るテーブル
  if (CUSTOM_INPUT_RE.test(column)) return { method: 'drop', reason: '自由入力の項目（他決理由のメモなど。DRAFT_MCP）' };
  if (JP_PERSON_RE.test(column)) return { method: 'drop', reason: '人の名前・番地・建物・自由記述（日本語の列名）' };
  if (/employer|employment|_work$/i.test(column)) return { method: 'drop', reason: 'お客様の勤め先' };
  if (PERSON_NAME_RE.test(column) && !STAFF_RE.test(column)) return { method: 'drop', reason: '人の名前・家族' };
  if (ADDRESS_RE.test(column) && !ADDRESS_NOT.has(column)) return { method: 'area', reason: '住所は都道府県＋市区町村まで' };
  if (ADDRESS_NOT.has(column)) return column === 'extra_address_info' ? { method: 'drop', reason: '名前に反してメールアドレス②' } : { method: 'keep', reason: '店舗・地図の情報' };
  if (FREE_TEXT_RE.test(column) && !FREE_TEXT_OK.has(column) && !STAFF_RE.test(column)) return { method: 'drop', reason: '自由記述・勤め先・URL（個人の値が入ることがある）' };
  return { method: 'keep', reason: '分析の次元・数値・日付' };
};

/** そのテーブルを丸ごと写さないなら理由、写すなら null */
export const excludedTableReason = (table: string): string | null => {
  if (BACKUP_TABLE_RE.test(table)) return '退避・旧版のテーブル';
  return EXCLUDED_TABLES[table] ?? null;
};
```

### backend-express/src/features/analytics/transform.ts（新規）
```ts
import { createHash } from 'node:crypto';
import type { Method } from './maskRules';

/**
 * 分析DB に写すときの値の変え方（v2.2.370）。maskRules.ts の Method ごと。
 * ⚠️ 読めない値は元の値を返さず NULL にする（個人情報を素通りさせないため）。
 */

/** 電話番号に見える値（数字・ハイフン・空白・括弧・+ だけ） */
const PHONE_LIKE = /^[\d\s\-+()（）－ー]+$/;

/** 代理キー：NFKC・前後の空白を除いて小文字に（電話は数字だけ）してから、ソルト付きの SHA-256 */
export const pseudonymize = (value: unknown, salt: string): string | null => {
  if (value === null || value === undefined) return null;
  let s = String(value).normalize('NFKC').trim().toLowerCase();
  if (s === '') return null;
  if (PHONE_LIKE.test(s)) s = s.replace(/\D/g, '');
  if (s === '') return null;
  return createHash('sha256').update(`${salt}\u0000${s}`).digest('hex');
};

/** ⚠️ 数字・記号は入れない（番地を市区町村と読み違えない） */
const PREF_RE = /^(北海道|東京都|京都府|大阪府|[^\d\-－ー・,、]{2,3}?県)/;
/** 郡＋町村 ／ 市（政令市は区まで）／ 東京の区・町村 */
const CITY_RE = /^([^\d\-－ー・,、]{1,5}?郡[^\d\-－ー・,、]{1,5}?[町村]|[^\d\-－ー・,、]{1,6}?市(?:[^\d\-－ー・,、]{1,4}?区)?|[^\d\-－ー・,、]{1,5}?[区町村])/;

/** 住所 → 「都道府県＋市区町村」。どちらも読めなければ NULL */
export const toArea = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  let s = String(value).normalize('NFKC').replace(/\s+/g, '');
  if (s === '') return null;
  const pref = PREF_RE.exec(s)?.[1] ?? '';
  s = s.slice(pref.length);
  const city = CITY_RE.exec(s)?.[1] ?? '';
  const area = pref + city;
  return area === '' ? null : area.slice(0, 100);
};

/** URL の ? と # より後ろを捨てる */
export const toUrlPath = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const s = String(value).split(/[?#]/)[0];
  return s === '' ? null : s.slice(0, 2048);
};

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const MOBILE_RE = /(?<!\d)0[789]0-?\d{4}-?\d{4}(?!\d)/g;
const LANDLINE_RE = /(?<!\d)0\d{1,4}-\d{1,4}-\d{4}(?!\d)/g;

/** 文字の中のメールアドレス・電話番号を伏せる（全角は半角にしてから探す。見つからなければ元の値のまま） */
export const scrubText = (value: unknown): unknown => {
  if (typeof value !== 'string' || value === '') return value;
  const normalized = value.normalize('NFKC');
  const replaced = normalized.replace(EMAIL_RE, '[メール]').replace(MOBILE_RE, '[電話]').replace(LANDLINE_RE, '[電話]');
  return replaced === normalized ? value : replaced;
};

/** 1つの値を扱いどおりに変える（drop は呼ばない） */
export const transformValue = (method: Exclude<Method, 'drop'>, value: unknown, salt: string): unknown => {
  switch (method) {
    case 'keep': return value;
    case 'pseudo': return pseudonymize(value, salt);
    case 'area': return toArea(value);
    case 'urlpath': return toUrlPath(value);
    case 'scrub': return scrubText(value);
  }
};
```

### backend-express/src/features/analytics/rebuild.ts（新規）
```ts
import mysql from 'mysql2/promise';
import type { Connection, PoolConnection, RowDataPacket } from 'mysql2/promise';
import type { Connection as CallbackConnection } from 'mysql2';
import { env } from '../../config/env';
import { pool } from '../../db/pool';
import { logger } from '../../utils/logger';
import { EXCLUDED_TABLE_LIST, MASK_POLICY } from './maskPolicy';
import { BUSINESS_TABLES, SCAN_SKIP_RE, excludedTableReason, type Method } from './maskRules';
import { transformValue } from './transform';

/**
 * 分析DB の作り直し（v2.2.370。DRAFT_MCP.md 段階1）。
 *
 * ─────────────────────────────────────────────
 * 本番の DB（② の pool。本番では SSH トンネルの先の ①）から、maskPolicy.ts で写すと決めた列だけを SELECT し、
 * 値を変えて（代理キー・市区町村まで・URL の ? 以降を捨てる）分析DB（analytics-db コンテナ）に入れる。
 *
 * ⚠️ 生の個人情報は分析DB にも VPS のディスクにも書かない（写さない列は SELECT もしない）。
 * ⚠️ maskPolicy.ts に無い列・テーブルは写さない。「未分類」として rebuild_log と ② のログに出す（2026-12-09 決定：止めずに除外して知らせる）。
 * ⚠️ 入れ替えはブルーグリーン：analytics_build に作り終えてから、RENAME TABLE 1文で analytics と入れ替える（途中で読む人は前の版を読む）。
 * ⚠️ 読み取り専用のユーザー analytics_ro（SELECT だけ・analytics.* だけ・1文 15 秒まで・同時 5 接続まで）を毎回そろえ直す。
 * ⚠️ 1つのテーブルで失敗しても、ほかのテーブルは続ける（status = ok_with_errors。失敗したテーブルは前の版も残らない）。
 * ─────────────────────────────────────────────
 */

export const LIVE_DB = 'analytics';
const BUILD_DB = 'analytics_build';
const OLD_DB = 'analytics_old';
export const META_DB = 'analytics_meta';
export const RO_USER = 'analytics_ro';
/** analytics_ro の 1文の上限（秒）と同時接続の上限 */
export const RO_MAX_STATEMENT_SECONDS = 15;
const RO_MAX_CONNECTIONS = 5;

/** 1回の INSERT の行数と、おおよその大きさ（バイト）の上限 */
const BATCH_ROWS = 500;
const BATCH_BYTES = 2 * 1024 * 1024;

type CopyMethod = Exclude<Method, 'drop'>;

interface SourceColumn extends RowDataPacket {
  Field: string;
  Type: string;
  Collation: string | null;
  Comment: string;
}
interface SourceIndex extends RowDataPacket {
  Key_name: string;
  Seq_in_index: number;
  Column_name: string;
  Sub_part: number | null;
  Index_type: string;
}
interface TableStatus extends RowDataPacket { Name: string; Comment: string }
type FullTable = RowDataPacket;

export interface RebuildResult {
  status: 'ok' | 'ok_with_errors' | 'error' | 'skipped';
  tables: number;
  rows: number;
  durationMs: number;
  /** 本番にあって maskPolicy.ts に無い列（写していない）。「テーブル.列」 */
  unclassifiedColumns: string[];
  /** 本番にあって maskPolicy.ts にも写さない一覧にも無いテーブル（写していない） */
  unclassifiedTables: string[];
  /** maskPolicy.ts にあって本番に無い列（本番で消えた・名前が変わった） */
  missingColumns: string[];
  tableErrors: { table: string; message: string }[];
  error?: string;
}

export const isAnalyticsConfigured = (): boolean => {
  const a = env.analytics;
  return a.host !== '' && a.adminPassword !== '' && a.roPassword !== '' && a.pseudoSalt.length >= 16;
};

const id = (name: string): string => `\`${name.replace(/\`/g, '\`\`')}\``;
const qualified = (db: string, table: string): string => `${id(db)}.${id(table)}`;

/** 日本時間の「YYYY-MM-DD HH:MM:SS」 */
export const jstNow = (): string => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 19).replace('T', ' ');

export const connectAnalyticsAdmin = (): Promise<Connection> =>
  mysql.createConnection({
    host: env.analytics.host,
    port: env.analytics.port,
    user: env.analytics.adminUser,
    password: env.analytics.adminPassword,
    charset: 'utf8mb4',
    dateStrings: true,
    supportBigNumbers: true,
    bigNumberStrings: true,
  });

/** 作り直しの記録の表（analytics_meta.rebuild_log）。⚠️ analytics_ro には見せない */
const ensureMeta = async (admin: Connection): Promise<void> => {
  await admin.query(`CREATE DATABASE IF NOT EXISTS ${id(META_DB)} CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`);
  await admin.query(`CREATE TABLE IF NOT EXISTS ${qualified(META_DB, 'rebuild_log')} (
    id INT AUTO_INCREMENT PRIMARY KEY,
    started_at DATETIME NOT NULL COMMENT '始めた日時（日本時間）',
    finished_at DATETIME NULL COMMENT '終えた日時（日本時間）',
    status VARCHAR(16) NOT NULL COMMENT 'running / ok / ok_with_errors / error',
    table_count INT NULL,
    row_count BIGINT NULL,
    duration_ms INT NULL,
    unclassified_columns MEDIUMTEXT NULL COMMENT '本番にあって定義に無い列（写していない）。JSON',
    unclassified_tables TEXT NULL COMMENT '本番にあって定義に無いテーブル（写していない）。JSON',
    missing_columns TEXT NULL COMMENT '定義にあって本番に無い列。JSON',
    table_errors MEDIUMTEXT NULL COMMENT '失敗したテーブルと理由。JSON',
    error_message TEXT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='分析DB の作り直しの記録（v2.2.370）'`);
};

/** 本番の列の型を、分析DB の列の定義にする（⚠️ すべて NULL 可・既定値なし。読むだけの写しなので） */
const columnDdl = (admin: Connection, col: SourceColumn, method: CopyMethod): string => {
  if (method === 'pseudo') return `${id(col.Field)} CHAR(64) CHARACTER SET ascii NULL COMMENT ${admin.escape(`${col.Comment}（分析DB：代理キー）`.slice(0, 1024))}`;
  if (method === 'area') return `${id(col.Field)} VARCHAR(100) NULL COMMENT ${admin.escape(`${col.Comment}（分析DB：都道府県＋市区町村まで）`.slice(0, 1024))}`;
  const charset = col.Collation ? ` CHARACTER SET ${col.Collation.split('_')[0]} COLLATE ${col.Collation}` : '';
  const note = method === 'urlpath' ? `${col.Comment}（分析DB：? 以降を捨てた）` : method === 'scrub' ? `${col.Comment}（分析DB：メール・電話を伏せた）` : col.Comment;
  return `${id(col.Field)} ${col.Type}${charset} NULL COMMENT ${admin.escape(note.slice(0, 1024))}`;
};

/** 写す列だけでできている索引を写す（PRIMARY は主キー、ほかは重複を許す索引。全文検索の索引は写さない） */
const indexDdl = (indexes: SourceIndex[], kept: Set<string>): string[] => {
  const byName = new Map<string, SourceIndex[]>();
  for (const ix of indexes) {
    // ⚠️ BTREE だけ写す（全文検索・空間・長いテキストの一意（HASH。MariaDB が裏で作る）は写さない）
    if (ix.Index_type !== 'BTREE') continue;
    byName.set(ix.Key_name, [...(byName.get(ix.Key_name) ?? []), ix]);
  }
  const out: string[] = [];
  for (const [name, parts] of byName) {
    const sorted = parts.sort((a, b) => a.Seq_in_index - b.Seq_in_index);
    if (!sorted.every((p) => kept.has(p.Column_name))) continue;
    const cols = sorted.map((p) => `${id(p.Column_name)}${p.Sub_part ? `(${p.Sub_part})` : ''}`).join(', ');
    out.push(name === 'PRIMARY' ? `PRIMARY KEY (${cols})` : `KEY ${id(name)} (${cols})`);
  }
  return out;
};

/** 1テーブルを写す。写した行数を返す */
const copyTable = async (
  admin: Connection,
  source: PoolConnection,
  table: string,
  plan: { col: SourceColumn; method: CopyMethod }[],
  indexes: SourceIndex[],
  tableComment: string
): Promise<number> => {
  const kept = new Set(plan.filter((p) => p.method === 'keep').map((p) => p.col.Field));
  const columnsDdl = plan.map((p) => columnDdl(admin, p.col, p.method));
  const create = (defs: string[]): Promise<unknown> =>
    admin.query(`CREATE TABLE ${qualified(BUILD_DB, table)} (${defs.join(', ')}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT=${admin.escape(tableComment.slice(0, 2048))}`);
  // ⚠️ 索引が作れない（長すぎるなど）ときは、索引なしで作る（読むのが遅くなるだけ）
  await create([...columnsDdl, ...indexDdl(indexes, kept)]).catch(async (error: unknown) => {
    logger.warn(`analytics: ${table} の索引を写せないので索引なしで作ります（${error instanceof Error ? error.message : String(error)}）`);
    await create(columnsDdl);
  });

  const colList = plan.map((p) => id(p.col.Field)).join(', ');
  const insertSql = `INSERT INTO ${qualified(BUILD_DB, table)} (${colList}) VALUES ?`;
  const salt = env.analytics.pseudoSalt;
  let batch: unknown[][] = [];
  let bytes = 0;
  let rows = 0;
  const flush = async (): Promise<void> => {
    if (batch.length === 0) return;
    await admin.query(insertSql, [batch]);
    rows += batch.length;
    batch = [];
    bytes = 0;
  };

  // ⚠️ 1行ずつ流して読む（全件をメモリに載せない）。for await の中で INSERT を待つので、読む速さが書く速さに合う
  // ⚠️ promise 版の接続には stream が無いので、中の callback 版の接続で流す
  const raw = source.connection as unknown as CallbackConnection;
  const stream = raw.query({ sql: `SELECT ${colList} FROM ${id(table)}`, rowsAsArray: true }).stream({ highWaterMark: 1000 });
  for await (const values of stream as AsyncIterable<unknown[]>) {
    const row = plan.map((p, i) => transformValue(p.method, values[i], salt));
    for (const v of row) bytes += typeof v === 'string' ? v.length * 3 : Buffer.isBuffer(v) ? v.length : 8;
    batch.push(row);
    if (batch.length >= BATCH_ROWS || bytes >= BATCH_BYTES) await flush();
  }
  await flush();
  return rows;
};

/** analytics_build と analytics を RENAME TABLE 1文で入れ替える（⚠️ 1文なので、読む人には前の版か新しい版のどちらかが見える） */
const swap = async (admin: Connection): Promise<void> => {
  await admin.query(`CREATE DATABASE IF NOT EXISTS ${id(LIVE_DB)} CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`);
  await admin.query(`DROP DATABASE IF EXISTS ${id(OLD_DB)}`);
  await admin.query(`CREATE DATABASE ${id(OLD_DB)}`);
  const names = async (db: string): Promise<string[]> => {
    const [rows] = await admin.query<FullTable[]>(`SHOW TABLES FROM ${id(db)}`);
    return rows.map((r) => String(Object.values(r)[0]));
  };
  const renames = [
    ...(await names(LIVE_DB)).map((t) => `${qualified(LIVE_DB, t)} TO ${qualified(OLD_DB, t)}`),
    ...(await names(BUILD_DB)).map((t) => `${qualified(BUILD_DB, t)} TO ${qualified(LIVE_DB, t)}`),
  ];
  if (renames.length > 0) await admin.query(`RENAME TABLE ${renames.join(', ')}`);
  await admin.query(`DROP DATABASE IF EXISTS ${id(OLD_DB)}`);
  await admin.query(`DROP DATABASE IF EXISTS ${id(BUILD_DB)}`);
};

/** 読み取り専用のユーザーをそろえる（⚠️ 毎回、権限を全部外してから SELECT だけを付け直す） */
const ensureReadOnlyUser = async (admin: Connection): Promise<void> => {
  const user = `${admin.escape(RO_USER)}@'%'`;
  await admin.query(`CREATE USER IF NOT EXISTS ${user} IDENTIFIED BY ${admin.escape(env.analytics.roPassword)}`);
  await admin.query(
    `ALTER USER ${user} IDENTIFIED BY ${admin.escape(env.analytics.roPassword)} WITH MAX_USER_CONNECTIONS ${RO_MAX_CONNECTIONS} MAX_STATEMENT_TIME ${RO_MAX_STATEMENT_SECONDS}`
  );
  await admin.query(`REVOKE ALL PRIVILEGES, GRANT OPTION FROM ${user}`);
  await admin.query(`GRANT SELECT ON ${id(LIVE_DB)}.* TO ${user}`);
};

let running = false;
export const isRebuildRunning = (): boolean => running;

/**
 * 分析DB を作り直す。
 * @param only 写すテーブルを絞る（試すとき用。⚠️ 絞ると、絞らなかったテーブルは analytics から消える）
 */
export const rebuildAnalytics = async (only?: readonly string[]): Promise<RebuildResult> => {
  const empty: RebuildResult = { status: 'skipped', tables: 0, rows: 0, durationMs: 0, unclassifiedColumns: [], unclassifiedTables: [], missingColumns: [], tableErrors: [] };
  if (!isAnalyticsConfigured()) return { ...empty, error: '分析DB の環境変数が無い' };
  if (running) return { ...empty, error: '作り直しの最中' };
  running = true;
  const started = Date.now();
  const result: RebuildResult = { ...empty, status: 'ok' };
  let admin: Connection | null = null;
  let source: PoolConnection | null = null;
  let logId = 0;
  try {
    admin = await connectAnalyticsAdmin();
    await ensureMeta(admin);
    const [ins] = await admin.query<mysql.ResultSetHeader>(`INSERT INTO ${qualified(META_DB, 'rebuild_log')} (started_at, status) VALUES (?, 'running')`, [jstNow()]);
    logId = ins.insertId;

    await admin.query(`DROP DATABASE IF EXISTS ${id(BUILD_DB)}`);
    await admin.query(`CREATE DATABASE ${id(BUILD_DB)} CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`);

    source = await pool.getConnection();
    const [fullTables] = await source.query<FullTable[]>('SHOW FULL TABLES');
    const sourceTables = fullTables.filter((r) => Object.values(r)[1] === 'BASE TABLE').map((r) => String(Object.values(r)[0]));
    result.unclassifiedTables = sourceTables.filter((t) => !(t in MASK_POLICY) && !(t in EXCLUDED_TABLE_LIST) && excludedTableReason(t) === null);

    const targets = sourceTables.filter((t) => t in MASK_POLICY && (!only || only.includes(t)));
    const [statuses] = await source.query<TableStatus[]>('SHOW TABLE STATUS');
    const commentOf = new Map(statuses.map((s) => [s.Name, s.Comment ?? '']));

    for (const table of targets) {
      try {
        const policy = MASK_POLICY[table];
        const [cols] = await source.query<SourceColumn[]>(`SHOW FULL COLUMNS FROM ${id(table)}`);
        const [indexes] = await source.query<SourceIndex[]>(`SHOW INDEX FROM ${id(table)}`);
        const present = new Set(cols.map((c) => c.Field));
        for (const c of cols) if (!(c.Field in policy)) result.unclassifiedColumns.push(`${table}.${c.Field}`);
        for (const c of Object.keys(policy)) if (!present.has(c)) result.missingColumns.push(`${table}.${c}`);
        // ⚠️ お客様の情報が入るテーブルの keep の文字の列は、後から書き込まれたメール・電話を伏せる（scrub。ID・キーなどは除く）
        const business = BUSINESS_TABLES.has(table);
        const plan = cols
          .filter((c) => c.Field in policy && policy[c.Field] !== 'drop')
          .map((c) => {
            const method = policy[c.Field] as CopyMethod;
            const text = /char|text/i.test(c.Type);
            return { col: c, method: method === 'keep' && !business && text && !SCAN_SKIP_RE.test(c.Field) ? 'scrub' as const : method };
          });
        if (plan.length === 0) continue;
        result.rows += await copyTable(admin, source, table, plan, indexes, commentOf.get(table) ?? '');
        result.tables += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        result.tableErrors.push({ table, message: message.slice(0, 500) });
        logger.error(`analytics: ${table} を写せませんでした`, error);
      }
    }
    source.release();
    source = null;

    if (result.tables === 0) throw new Error('写せたテーブルが1つも無い（前の版のまま残す）');
    await swap(admin);
    await ensureReadOnlyUser(admin);
    if (result.tableErrors.length > 0) result.status = 'ok_with_errors';
  } catch (error) {
    result.status = 'error';
    result.error = (error instanceof Error ? error.message : String(error)).slice(0, 1000);
    logger.error('analytics: 作り直しに失敗しました（前の版のまま）', error);
    if (admin) await admin.query(`DROP DATABASE IF EXISTS ${id(BUILD_DB)}`).catch(() => undefined);
  } finally {
    source?.release();
    result.durationMs = Date.now() - started;
    if (admin && logId > 0) {
      await admin
        .query(
          `UPDATE ${qualified(META_DB, 'rebuild_log')} SET finished_at = ?, status = ?, table_count = ?, row_count = ?, duration_ms = ?,
             unclassified_columns = ?, unclassified_tables = ?, missing_columns = ?, table_errors = ?, error_message = ? WHERE id = ?`,
          [
            jstNow(), result.status, result.tables, result.rows, result.durationMs,
            JSON.stringify(result.unclassifiedColumns), JSON.stringify(result.unclassifiedTables), JSON.stringify(result.missingColumns),
            JSON.stringify(result.tableErrors), result.error ?? null, logId,
          ]
        )
        .catch((error: unknown) => logger.error('analytics: 作り直しの記録に失敗しました', error));
    }
    await admin?.end().catch(() => undefined);
    running = false;
  }

  const unclassified = result.unclassifiedColumns.length + result.unclassifiedTables.length;
  logger.info(`analytics: 作り直し ${result.status}（テーブル ${result.tables}・行 ${result.rows}・${Math.round(result.durationMs / 1000)} 秒）`);
  if (unclassified > 0) {
    logger.warn(
      `analytics: 未分類のため写していない列 ${result.unclassifiedColumns.length}・テーブル ${result.unclassifiedTables.length}。` +
        `maskRules.ts を見直し、src/cli/analyticsPolicy.ts で maskPolicy.ts を作り直してください：${[...result.unclassifiedTables, ...result.unclassifiedColumns].slice(0, 30).join(', ')}`
    );
  }
  return result;
};
```

### backend-express/src/features/analytics/scheduler.ts（新規）
```ts
import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import { META_DB, connectAnalyticsAdmin, isAnalyticsConfigured, isRebuildRunning, jstNow, rebuildAnalytics } from './rebuild';

/**
 * 分析DB の毎晩の作り直し（v2.2.370）。10分ごとに確かめ、日本時間の ANALYTICS_REBUILD_HOUR 時台に、その日まだ作っていなければ作る。
 * ⚠️ cron は要らない。② を再起動しても、その日に作り終えていれば作り直さない（analytics_meta.rebuild_log で判断）。
 * ⚠️ 起動しただけでは作らない（昼に ① へ重い読み込みをしないため）。初回は手で作る（src/cli/analyticsRebuild.ts）。
 * ⚠️ 環境変数が無い・ANALYTICS_REBUILD=off なら何もしない。
 */
const CHECK_INTERVAL_MS = 10 * 60 * 1000;

/** その日（日本時間）に、作り直しを終えているか（失敗も含む。失敗しても同じ夜に何度も ① を読みに行かない） */
const doneToday = async (): Promise<boolean> => {
  const admin = await connectAnalyticsAdmin();
  try {
    const [rows] = await admin.query(
      `SELECT COUNT(*) AS n FROM \`${META_DB}\`.rebuild_log WHERE started_at >= ? AND status <> 'running'`,
      [`${jstNow().slice(0, 10)} 00:00:00`]
    );
    return Number((rows as { n: number }[])[0]?.n ?? 0) > 0;
  } catch {
    return false; // まだ一度も作っていない（analytics_meta が無い）
  } finally {
    await admin.end().catch(() => undefined);
  }
};

export const startAnalyticsScheduler = (): void => {
  if (!isAnalyticsConfigured()) {
    logger.info('analytics: 分析DB の環境変数が無いため、毎晩の作り直しはしません');
    return;
  }
  if (!env.analytics.rebuild) {
    logger.info('analytics: ANALYTICS_REBUILD=off のため、毎晩の作り直しはしません');
    return;
  }
  const tick = (): void => {
    const hour = Number(jstNow().slice(11, 13));
    if (hour !== env.analytics.rebuildHour || isRebuildRunning()) return;
    doneToday()
      .then((done) => (done ? undefined : rebuildAnalytics().then(() => undefined)))
      .catch((error: unknown) => logger.error('analytics: 毎晩の作り直しに失敗しました', error));
  };
  setInterval(tick, CHECK_INTERVAL_MS).unref();
  logger.info(`analytics: 毎晩 ${env.analytics.rebuildHour} 時台（日本時間）に分析DB を作り直します`);
};
```

### backend-express/src/cli/analyticsRebuild.ts（新規）
```ts
/**
 * 分析DB を今すぐ作り直す（v2.2.370）。初回・定義を直したあと・確かめるときに使う。
 *
 * 使い方：
 *   本番 ② VPS：dcp exec express-api node dist/cli/analyticsRebuild.js
 *   ローカル  ：MSYS_NO_PATHCONV=1 docker exec dashboard-express-api-1 npx tsx src/cli/analyticsRebuild.ts
 *   テーブルを絞る（試すとき。⚠️ 絞らなかったテーブルは analytics から消える）：… analyticsRebuild.ts staff shop_list
 */
import { closePool } from '../db/pool';
import { rebuildAnalytics } from '../features/analytics/rebuild';

const only = process.argv.slice(2).filter((a) => a !== '');

rebuildAnalytics(only.length > 0 ? only : undefined)
  .then((result) => {
    console.log(JSON.stringify({ ...result, unclassifiedColumns: result.unclassifiedColumns.slice(0, 50) }, null, 2));
    if (result.status === 'error' || result.status === 'skipped') process.exitCode = 1;
  })
  .catch((error: unknown) => { console.error(error); process.exitCode = 1; })
  .finally(() => { void closePool(); });
```

### backend-express/src/cli/analyticsPolicy.ts（新規）
```ts
/**
 * 分析DB に写す列の定義（features/analytics/maskPolicy.ts）と、その一覧表（backend/scripts/analytics/mask-policy.md）を作り直す（v2.2.370）。
 *
 * ⚠️ 開発用の道具。ローカルの DB（本番の日次バックアップを戻したもの）の列の一覧を読み、maskRules.ts のルールで決める。
 *   ⚠️ information_schema を読むので ① では動かない（ローカル専用）。
 * ⚠️ 本番に列が増えたら：バックアップをローカルに戻す → これを流す → 差分を目で確かめる → コミット。
 *
 * 使い方（ローカル）：
 *   MSYS_NO_PATHCONV=1 docker exec dashboard-express-api-1 npx tsx src/cli/analyticsPolicy.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env';
import { closePool, query } from '../db/pool';
import { SCAN_SKIP_RE, decide, excludedTableReason, type Method } from '../features/analytics/maskRules';

interface ColumnRow extends RowDataPacket { t: string; c: string; cm: string | null; ty: string }
interface TableRow extends RowDataPacket { t: string; cm: string | null }

const POLICY_FILE = path.resolve(__dirname, '../features/analytics/maskPolicy.ts');
// ⚠️ コンテナの中では /app が backend-express。リポジトリ直下の backend/ は見えないので、doc は backend-express/ の中に書く
const DOC_FILE = path.resolve(__dirname, '../../docs/analytics-mask-policy.md');

const LABEL: Record<Method, string> = { keep: 'そのまま', drop: '写さない', pseudo: '代理キー', area: '市区町村まで', urlpath: 'URLの?以降を捨てる', scrub: 'メール・電話を伏せる' };

/** 値にメール・電話の形があるか（MariaDB の REGEXP。⚠️ 全角は数えない。全角は作り直しのときの scrub が拾う） */
const EMAIL_SQL = "'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\\\.[A-Za-z]{2,}'";
const PHONE_SQL = "'(^|[^0-9])(0[789]0-?[0-9]{4}-?[0-9]{4}|0[0-9]{1,4}-[0-9]{1,4}-[0-9]{4})([^0-9]|$)'";
/** これ以上あれば写さない（列そのものが連絡先・記録）。下ならその部分だけ伏せる */
const DROP_HITS = 20;
const DROP_RATIO = 0.01;

const main = async (): Promise<void> => {
  const tables = await query<TableRow>(
    "SELECT table_name AS t, table_comment AS cm FROM information_schema.tables WHERE table_schema = ? AND table_type = 'BASE TABLE' ORDER BY table_name",
    [env.db.database]
  );
  const columns = await query<ColumnRow>(
    'SELECT table_name AS t, column_name AS c, column_comment AS cm, data_type AS ty FROM information_schema.columns WHERE table_schema = ? ORDER BY table_name, ordinal_position',
    [env.db.database]
  );

  const excluded: [string, string][] = [];
  const policy = new Map<string, { c: string; method: Method; reason: string; cm: string }[]>();
  for (const t of tables) {
    const why = excludedTableReason(t.t);
    if (why) { excluded.push([t.t, why]); continue; }
    policy.set(t.t, []);
  }
  for (const col of columns) {
    const list = policy.get(col.t);
    if (!list) continue;
    const d = decide(col.t, col.c);
    list.push({ c: col.c, method: d.method, reason: d.reason, cm: (col.cm ?? '').replace(/\s+/g, ' ') });
  }

  // 値を調べる：keep・scrub の文字の列にメール・電話の形があれば、多ければ drop、まれなら scrub
  const escId = (s: string): string => `\`${s.replace(/\`/g, '\`\`')}\``;
  const typeOf = new Map(columns.map((c) => [`${c.t}.${c.c}`, c.ty]));
  for (const [t, cols] of policy) {
    const targets = cols.filter((x) => x.method === 'keep' && /char|text/i.test(typeOf.get(`${t}.${x.c}`) ?? '') && !SCAN_SKIP_RE.test(x.c));
    if (targets.length === 0) continue;
    const parts = targets.flatMap((x, i) => [
      `SUM(${escId(x.c)} IS NOT NULL AND ${escId(x.c)} <> '') AS n${i}`,
      `SUM(${escId(x.c)} REGEXP ${EMAIL_SQL} OR ${escId(x.c)} REGEXP ${PHONE_SQL}) AS h${i}`,
    ]);
    const [row] = await query<RowDataPacket>(`SELECT ${parts.join(', ')} FROM ${escId(t)}`);
    targets.forEach((x, i) => {
      const hits = Number(row?.[`h${i}`] ?? 0);
      const filled = Number(row?.[`n${i}`] ?? 0);
      if (hits === 0) return;
      if (hits >= DROP_HITS || hits / Math.max(filled, 1) >= DROP_RATIO) {
        x.method = 'drop';
        x.reason = `値にメール・電話が多く入っていた（${hits}件／${filled}件）`;
      } else {
        x.method = 'scrub';
        x.reason = `値にメール・電話がまれに入っていた（${hits}件）→ その部分を伏せる`;
      }
    });
  }

  const q = (s: string): string => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  const lines: string[] = [];
  lines.push('/* eslint-disable */');
  lines.push('/**');
  lines.push(' * ⚠️⚠️ 生成物。手で直さない。src/cli/analyticsPolicy.ts が maskRules.ts のルールで作る（v2.2.370）。');
  lines.push(' * 分析DB に写すテーブルと列の扱い。⚠️ ここに無い列・テーブルは写さない（作り直しのたびに「未分類」として知らせる）。');
  lines.push(' */');
  lines.push("import type { Method } from './maskRules';");
  lines.push('');
  lines.push('/** 丸ごと写さないテーブルと理由 */');
  lines.push('export const EXCLUDED_TABLE_LIST: Readonly<Record<string, string>> = {');
  for (const [t, why] of excluded) lines.push(`  ${q(t)}: ${q(why)},`);
  lines.push('};');
  lines.push('');
  lines.push('/** 写すテーブル → 列 → 扱い（列の並びは本番と同じ） */');
  lines.push('export const MASK_POLICY: Readonly<Record<string, Readonly<Record<string, Method>>>> = {');
  for (const [t, cols] of policy) {
    lines.push(`  ${q(t)}: {`);
    for (const col of cols) lines.push(`    ${q(col.c)}: ${q(col.method)},${col.method === 'keep' ? '' : ` // ${col.reason}`}`);
    lines.push('  },');
  }
  lines.push('};');
  writeFileSync(POLICY_FILE, lines.join('\n') + '\n');

  const md: string[] = [];
  md.push('# 分析DB に写す列（マスクの定義）');
  md.push('');
  md.push('⚠️ 生成物（`backend-express/src/cli/analyticsPolicy.ts`）。ルールは `backend-express/src/features/analytics/maskRules.ts`。v2.2.370〜。');
  md.push('');
  const count = (m: Method): number => [...policy.values()].reduce((n, cols) => n + cols.filter((x) => x.method === m).length, 0);
  md.push(`- 写すテーブル ${policy.size}・写さないテーブル ${excluded.length}`);
  md.push(`- 列：そのまま ${count('keep')}・写さない ${count('drop')}・代理キー ${count('pseudo')}・市区町村まで ${count('area')}・URLの?以降を捨てる ${count('urlpath')}・メール電話を伏せる ${count('scrub')}`);
  md.push('- ⚠️ お客様の情報が入るテーブルの「そのまま」の文字の列も、作り直しのときにメール・電話を伏せる（ID・キー・URL は除く）');
  md.push('');
  md.push('## 写さないテーブル');
  md.push('| テーブル | 理由 |');
  md.push('|---|---|');
  for (const [t, why] of excluded) md.push(`| ${t} | ${why} |`);
  md.push('');
  md.push('## 写すテーブルで、そのまま写さない列');
  md.push('| テーブル | 列 | 扱い | 理由 | 列の説明（DB のコメント） |');
  md.push('|---|---|---|---|---|');
  for (const [t, cols] of policy) for (const col of cols) if (col.method !== 'keep') md.push(`| ${t} | ${col.c} | ${LABEL[col.method]} | ${col.reason} | ${col.cm.replace(/\|/g, '／').slice(0, 60)} |`);
  mkdirSync(path.dirname(DOC_FILE), { recursive: true });
  writeFileSync(DOC_FILE, md.join('\n') + '\n');

  console.log(`写すテーブル ${policy.size}・写さないテーブル ${excluded.length}・keep ${count('keep')} drop ${count('drop')} pseudo ${count('pseudo')} area ${count('area')} urlpath ${count('urlpath')} scrub ${count('scrub')}`);
};

main()
  .catch((error: unknown) => { console.error(error); process.exitCode = 1; })
  .finally(() => { void closePool(); });
```

### backend-express/src/features/analytics/maskPolicy.ts（新規・生成物の先頭だけ。全体は 4,666 行）
```ts
/* eslint-disable */
/**
 * ⚠️⚠️ 生成物。手で直さない。src/cli/analyticsPolicy.ts が maskRules.ts のルールで作る（v2.2.370）。
 * 分析DB に写すテーブルと列の扱い。⚠️ ここに無い列・テーブルは写さない（作り直しのたびに「未分類」として知らせる）。
 */
import type { Method } from './maskRules';

/** 丸ごと写さないテーブルと理由 */
export const EXCLUDED_TABLE_LIST: Readonly<Record<string, string>> = {
  'ai_analysis_job': 'Claude の分析の本文',
  'ai_usage_log': 'AI の利用ログ',
  'analysis_api_key': '分析APIのキー',
  'analysis_query_log': '分析APIの監査ログ（誰が何を引いたか）',
  'analysis_report': 'Claude の分析レポート（本文に集計値・名前が入る）',
  'analysis_report_view_log': 'レポートの閲覧記録（社員の行動）',
  'api_credential': '外部APIの資格情報（暗号文）',
  'app_state': 'アプリの設定',
  'app_state_bk_import': '退避・旧版のテーブル',
  'black_list': 'ブラックリスト（個人の名簿）',
  'brokerage_listings_bk_20261105_contact': '退避・旧版のテーブル',
  'brokerage_listings_bk_20261105_contact_fill': '退避・旧版のテーブル',
  'brokerage_listings_bk_20261105_staff': '退避・旧版のテーブル',
  'brokerage_listings_bk_import': '退避・旧版のテーブル',
  'building_backup_20260827': '退避・旧版のテーブル',
  'competitor_pdf_old_20260921': '退避・旧版のテーブル',
  'contract_customer_backup_20260827': '退避・旧版のテーブル',
  'estate_import_log': '土地情報の取り込みの記録',
  'form_table_bk_20261105_attention': '退避・旧版のテーブル',
  'guide_history': '業務ガイドの変更履歴',
  'households_backup_20260827': '退避・旧版のテーブル',
  'households_c_backup_20260827': '退避・旧版のテーブル',
  'inquiry_customer_bk_349': '退避・旧版のテーブル',
  'inquiry_dup_exclude': '重複判定から外す値（社員のメール・電話そのもの）',
  'k-snap_customer': '公開ギャラリーのお客様（パスワード）',
  'kaeru_building_backup_20260827': '退避・旧版のテーブル',
  'kpi_analysis_history': 'Claude の KPI 分析の保存結果',
  'land_audit': '土地仕入の更新履歴（変更前後の値）',
  'login_log': 'ログインの記録（社員の行動）',
  'maillist': 'メールの名簿',
  'master_data_bk_349': '退避・旧版のテーブル',
…
```

### 差分（env.ts・server.ts・compose）
```diff
diff --git a/backend-express/src/config/env.ts b/backend-express/src/config/env.ts
index 27089db28..d428364c4 100644
--- a/backend-express/src/config/env.ts
+++ b/backend-express/src/config/env.ts
@@ -98,6 +98,24 @@ export const env = {
   ownersHouseImgDir: process.env.OWNERS_HOUSE_IMG_DIR ?? '/data/owners_house',
   ownersHouseImgBase: process.env.OWNERS_HOUSE_IMG_BASE ?? 'https://api.khg-marketing.info/owners_house/img/',
 
+  /**
+   * 分析DB（v2.2.370。features/analytics/）。② VPS の別コンテナ analytics-db に、個人情報を除いた写しを毎晩作る。
+   * ⚠️ ANALYTICS_DB_HOST・ANALYTICS_DB_ADMIN_PASSWORD・ANALYTICS_RO_PASSWORD・ANALYTICS_PSEUDO_SALT のどれかが空なら何もしない（起動は止めない）。
+   * ⚠️ 値は .env にのみ書く（本番は .env.prod、ローカルは docker-compose.yml のダミー値）。⚠️ 画面・ログに出さない。
+   * ⚠️ ANALYTICS_PSEUDO_SALT は一度決めたら変えない（変えると代理キーが前の日と合わなくなる）。16文字以上。
+   * ⚠️ ANALYTICS_REBUILD=off で毎晩の作り直しを止める。ANALYTICS_REBUILD_HOUR は日本時間の時（既定 3 時）。
+   */
+  analytics: {
+    host: (process.env.ANALYTICS_DB_HOST ?? '').trim(),
+    port: numberEnv('ANALYTICS_DB_PORT', 3306),
+    adminUser: (process.env.ANALYTICS_DB_ADMIN_USER ?? '').trim() || 'root',
+    adminPassword: process.env.ANALYTICS_DB_ADMIN_PASSWORD ?? '',
+    roPassword: process.env.ANALYTICS_RO_PASSWORD ?? '',
+    pseudoSalt: process.env.ANALYTICS_PSEUDO_SALT ?? '',
+    rebuild: (process.env.ANALYTICS_REBUILD ?? 'on').trim() !== 'off',
+    rebuildHour: numberEnv('ANALYTICS_REBUILD_HOUR', 3),
+  },
+
   /** リクエストボディの上限。PDF等のアップロードを見込んで少し大きめ */
   bodyLimit: process.env.BODY_LIMIT ?? '10mb',
 
diff --git a/backend-express/src/server.ts b/backend-express/src/server.ts
index cc0f8634d..b1cbf3ba8 100644
--- a/backend-express/src/server.ts
+++ b/backend-express/src/server.ts
@@ -14,6 +14,7 @@ import { startInquiryDupScheduler } from './features/inquiryDup/refresh';
 import { startEstateGeocodeScheduler } from './features/estateDb/geocode';
 import { startEstateMaintenanceScheduler } from './features/estateDb/maintenance';
 import { startAccessLogMaintenance } from './features/accessLog';
+import { startAnalyticsScheduler } from './features/analytics/scheduler';
 import { gatewaySummary, logGatewayRoutes } from './gateway';
 import { logger } from './utils/logger';
 
@@ -65,6 +66,8 @@ const bootstrap = async (): Promise<void> => {
     startEstateGeocodeScheduler();
     // 土地情報DB の手入れ（v2.2.366。1時間ごと：しばらく見かけない物件を要確認に・名寄せの付け直し）
     startEstateMaintenanceScheduler();
+    // 分析DB（v2.2.370。個人情報を除いた写し。毎晩 ANALYTICS_REBUILD_HOUR 時台に作り直す。環境変数が無ければ何もしない）
+    startAnalyticsScheduler();
     // Claudeによる分析（v2.2.217）。再起動で消えた実行中の分析を失敗にする（画面が待ち続けないように）
     failInterruptedJobs()
       .then((count) => { if (count > 0) logger.warn(`ai_analysis: 再起動で中断された分析 ${count} 件を失敗にしました`); })
diff --git a/docker-compose.prod.yml b/docker-compose.prod.yml
index 73a9c80e4..f27a42831 100644
--- a/docker-compose.prod.yml
+++ b/docker-compose.prod.yml
@@ -210,11 +210,59 @@ services:
       # ⚠️ 値は .env.prod に書く。⚠️ GOOGLE_ADS_ACCOUNTS が空か鍵が無ければ取り込みをしない（起動は止まらない）。
       - GOOGLE_ADS_LOGIN_CUSTOMER_ID=${GOOGLE_ADS_LOGIN_CUSTOMER_ID:-}
       - GOOGLE_ADS_ACCOUNTS=${GOOGLE_ADS_ACCOUNTS:-}
+
+      # 分析DB（v2.2.370。features/analytics/。下の analytics-db コンテナ）。個人情報を除いた写しを毎晩作る。
+      #
+      # ⚠️ 値は .env.prod にのみ書くこと。**リポジトリには書かない。**（openssl rand -hex 24 で作る）
+      # ⚠️ ANALYTICS_DB_ADMIN_PASSWORD は analytics-db の root と**同じ値**（下の MARIADB_ROOT_PASSWORD に同じ変数を渡している）。
+      # ⚠️ ANALYTICS_RO_PASSWORD：読み取り専用のユーザー analytics_ro（② が毎回作り直す）。段階2の SQL の窓口が使う。
+      # ⚠️ ANALYTICS_PSEUDO_SALT：代理キーのソルト。16文字以上。⚠️ 一度決めたら変えない。
+      # ⚠️ どれかが空なら何もしない（起動は止まらない）。ANALYTICS_REBUILD=off で毎晩の作り直しを止める。
+      - ANALYTICS_DB_HOST=analytics-db
+      - ANALYTICS_DB_PORT=3306
+      - ANALYTICS_DB_ADMIN_PASSWORD=${ANALYTICS_DB_ADMIN_PASSWORD:-}
+      - ANALYTICS_RO_PASSWORD=${ANALYTICS_RO_PASSWORD:-}
+      - ANALYTICS_PSEUDO_SALT=${ANALYTICS_PSEUDO_SALT:-}
+      - ANALYTICS_REBUILD=${ANALYTICS_REBUILD:-on}
+      - ANALYTICS_REBUILD_HOUR=${ANALYTICS_REBUILD_HOUR:-3}
     depends_on:
       ssh-tunnel:
         condition: service_started
     restart: unless-stopped
 
+  # ------------------------------------------------------------------
+  # 分析DB（v2.2.370。DRAFT_MCP.md 段階1）
+  #
+  # 個人情報を除いた本番の写し。express-api が毎晩作り直す（features/analytics/rebuild.ts）。
+  # ⚠️ 本番の DB（①）とは別のインスタンス。ここで重い SQL が走っても ① には響かない（VPS の CPU・メモリは使う）。
+  # ⚠️ 外には出さない（ports を書かない）。express-api からだけ届く。
+  # ⚠️ メモリ 1.5GB・CPU 1.5 までに抑える（VPS は 3.8GB・4コア）。
+  # ⚠️ ボリュームを消しても、次の作り直しで元に戻る（中身は写し）。
+  # ------------------------------------------------------------------
+  analytics-db:
+    image: mariadb:10.11
+    command:
+      - --innodb-buffer-pool-size=768M
+      - --max-connections=20
+      - --character-set-server=utf8mb4
+      - --collation-server=utf8mb4_general_ci
+      - --skip-name-resolve
+    environment:
+      # ⚠️ .env.prod に無いとこのコンテナだけ起動に失敗する（:? にすると dcp のすべてのコマンドが止まるので使わない）
+      - MARIADB_ROOT_PASSWORD=${ANALYTICS_DB_ADMIN_PASSWORD:-}
+      - TZ=Asia/Tokyo
+    volumes:
+      - analytics-data:/var/lib/mysql
+    mem_limit: 1536m
+    cpus: 1.5
+    healthcheck:
+      test: ["CMD", "healthcheck.sh", "--connect", "--innodb_initialized"]
+      interval: 30s
+      timeout: 5s
+      retries: 5
+      start_period: 120s
+    restart: unless-stopped
+
   # ------------------------------------------------------------------
   # エックスサーバーのMySQLへのSSHトンネル
   #
@@ -245,6 +293,8 @@ volumes:
   owners-house-img:
   # ⚠️ v2.2.338: 流入の地域の表（features/tracking/geoip.ts）
   geoip-data:
+  # ⚠️ v2.2.370: 分析DB（写しなので消えても次の作り直しで戻る）
+  analytics-data:
   caddy-data:
   caddy-config:
   caddy-logs:
diff --git a/docker-compose.yml b/docker-compose.yml
index 6d1ca5bbb..491b0cb73 100644
--- a/docker-compose.yml
+++ b/docker-compose.yml
@@ -93,6 +93,14 @@ services:
       # Google 広告の MCC と広告アカウント（v2.2.361。秘密の値ではない。本番は ② VPS の .env.prod）。⚠️ 鍵が無ければ取り込みをしない
       - GOOGLE_ADS_LOGIN_CUSTOMER_ID=4257187654
       - GOOGLE_ADS_ACCOUNTS=kh:5328991468,khf:9435314784,nagomi:9685918803,jh:1074877394,djh:5586527462,2l:3625423582,pg:4951845723
+      # 分析DB（v2.2.370。下の analytics-db）。⚠️ 開発用のダミー値。本番の値は ② VPS の .env.prod にのみ書く
+      # ⚠️ ローカルでは毎晩の作り直しはしない（ANALYTICS_REBUILD=off）。作るときは src/cli/analyticsRebuild.ts を手で流す
+      - ANALYTICS_DB_HOST=analytics-db
+      - ANALYTICS_DB_PORT=3306
+      - ANALYTICS_DB_ADMIN_PASSWORD=local_analytics_root
+      - ANALYTICS_RO_PASSWORD=local_analytics_ro
+      - ANALYTICS_PSEUDO_SALT=local-analytics-salt-0001
+      - ANALYTICS_REBUILD=off
     env_file:
       # Meta 広告 API のトークンと対象の ID（v2.2.203。META_ACCESS_TOKEN・META_AD_ACCOUNTS）。
       #
@@ -156,7 +164,30 @@ services:
       start_period: 600s
     restart: unless-stopped
 
+  # ------------------------------------------------------------------
+  # 分析DB（v2.2.370。個人情報を除いた写し。本番は ② VPS の別コンテナ）
+  # ⚠️ ローカルは 127.0.0.1:3308 で見られる（analytics_ro / local_analytics_ro で SELECT だけ）
+  # ------------------------------------------------------------------
+  analytics-db:
+    image: mariadb:10.11
+    command:
+      - --innodb-buffer-pool-size=256M
+      - --max-connections=20
+      - --character-set-server=utf8mb4
+      - --collation-server=utf8mb4_general_ci
+      - --skip-name-resolve
+    ports:
+      - "127.0.0.1:3308:3306"
+    environment:
+      - MARIADB_ROOT_PASSWORD=local_analytics_root
+    volumes:
+      - analytics-data:/var/lib/mysql
+    mem_limit: 768m
+    restart: unless-stopped
+
 volumes:
   db-data:
+  # ⚠️ v2.2.370: 分析DB（写しなので消えても作り直せる）
+  analytics-data:
   # ⚠️ v2.2.285: オーナーズハウスの画像
   owners-house-img:
```
