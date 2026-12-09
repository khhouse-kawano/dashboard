-- =====================================================================
-- v2.2.366 土地情報DB 段階4（名寄せ・要確認への切り替え・巡回リスト）＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.366', '2026-12-09', '「土地情報DB」で、同じ土地が複数のサイトに出ているものを1行にまとめて、いちばん安い掲載を出すようにしました。しばらく見かけない物件は「要確認」になります。拡張機能に巡回リストを足しました。');

-- ---------------------------------------------------------------
-- 土地情報DB 段階4（v2.2.366）：巡回リスト（② features/estateDb/patrol.ts。拡張機能のポップアップに出す）
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS estate_patrol (
    id                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    site                VARCHAR(10)   NOT NULL COMMENT 'athome / suumo / homes（URL から決める）',
    label               VARCHAR(100)  NOT NULL COMMENT '表示名（例 鹿児島市の土地）',
    url                 VARCHAR(500)  NOT NULL COMMENT '一覧ページの URL',
    sort                INT           NOT NULL DEFAULT 0 COMMENT '並び順（小さい順）',
    enabled             TINYINT(1)    NOT NULL DEFAULT 1 COMMENT '1 拡張機能に出す／0 出さない',
    created_at          DATETIME      NOT NULL COMMENT '作った日時（日本時間）',
    updated_at          DATETIME      NOT NULL COMMENT '最後に直した日時（日本時間）',
    updated_staff_id    INT           NULL COMMENT '最後に直した社員（staff.id）',
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='土地情報DB：巡回リスト（v2.2.366）';

-- はじめの3行（鹿児島市。⚠️ 表が空のときだけ）
INSERT INTO estate_patrol (site, label, url, sort, enabled, created_at, updated_at)
SELECT * FROM (
  SELECT 'athome' AS site, 'アットホーム 鹿児島市の土地' AS label, 'https://www.athome.co.jp/tochi/kagoshima/kagoshima-city/list/' AS url, 10 AS sort, 1 AS enabled, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 9 HOUR) AS c, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 9 HOUR) AS u
  UNION ALL SELECT 'suumo', 'SUUMO 鹿児島市の土地', 'https://suumo.jp/tochi/kagoshima/sc_kagoshima/', 20, 1, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 9 HOUR), DATE_ADD(UTC_TIMESTAMP(), INTERVAL 9 HOUR)
  UNION ALL SELECT 'homes', 'HOME''S 鹿児島市の土地', 'https://www.homes.co.jp/tochi/kagoshima/kagoshima-city/list/', 30, 1, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 9 HOUR), DATE_ADD(UTC_TIMESTAMP(), INTERVAL 9 HOUR)
) s WHERE NOT EXISTS (SELECT 1 FROM estate_patrol);

-- 名寄せ（同じ土地の掲載を引く・代表を選ぶ）
ALTER TABLE estate_listing ADD INDEX IF NOT EXISTS idx_estate_listing_group (property_group_id);

-- ---------------------------------------------------------------
-- 業務ガイドの記事（3本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- common/screen-277.md：土地情報DB
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '土地情報DB';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('土地情報DB', 'common', '画面の使い方', '拡張機能で集めたポータルの土地を、市区町村・価格・坪数などで絞って一覧と地図で探す画面。同じ土地が複数のサイトに出ているときは1件にまとめます（全事業。2026年12月から）。', '左のメニュー「顧客管理」の「土地情報DB」（不動産企画係は「土地情報」の見出し）。社員が[[土地情報DBの拡張機能]]でアットホーム・SUUMO・HOME''S の土地の一覧を見たときに集まった物件を、条件で絞って一覧と地図で探す画面です。架電やご来社のお客様に、条件に合う土地をすぐ提案するときに使います。

[[画面:土地情報DB]]

> 社員が見た一覧ページの物件だけが入ります。見ていないエリア・ページの物件は入りません。毎日ポータルの一覧を新着順で見ると、新しい物件がたまっていきます。

## 上のカード
- **掲載中**：いま掲載中として持っている物件の数
- **今日の新着**：今日初めて取り込んだ物件の数
- **この7日の値下げ**：この7日のうちに価格が下がった物件の数
- **要確認**：しばらく一覧に出てこない物件など、確かめが要る物件の数
- カードを押すと、その条件で一覧を絞ります
- 「同じ土地をまとめる」が付いているときは、カードの数も土地の数です

## 絞り込み
- **サイト**：アットホーム・SUUMO・HOME''S
- **市区町村**：かっこの中は掲載中の件数です
- **区分**：土地・建築条件付・分譲地・その他
- **価格（万円）**・**坪数（坪）**：下限と上限を入れて「表示」を押します（Enter でも絞れます）
- **期間**：今日の新着・7日以内の新着・30日以内の新着・7日以内の値下げ・30日以内の値下げ
- **状態**：はじめは「掲載中」。要確認・終了・すべても選べます
- **言葉**：物件名・所在地・掲載会社・交通に含まれる言葉（例 駅の名前・町の名前）
- 「条件を消す」で、はじめの状態に戻ります

## 同じ土地をまとめる
同じ土地が、アットホーム・SUUMO・HOME''S の複数のサイトに出ていることがよくあります。はじめは「同じ土地をまとめる」に印が付いていて、同じ土地は1件にまとめ、**いちばん安い掲載**を出します。
- まとめた物件は、物件名の下に「ほかに掲載：SUUMO 2,200万円」のように、ほかのサイトの掲載と価格が出ます。押すとそのサイトのページが開きます
- 同じ土地とみなすのは、サイトが違い、町名と土地面積が同じで、番地が同じ（番地が分からないときは価格がほぼ同じ）掲載です
- 印を外すと、掲載ごとに1行ずつ出します（件数は掲載の数になります）

> 注意：番地まで出ていない分譲地などは、同じ土地なのにまとまらないことや、まれに別の区画がまとまることがあります。ご案内の前に、ポータルの詳しいページで所在地を確かめてください。

> 注意：分譲地のように価格や面積に幅のある物件は、いちばん小さい値（下限）で比べます。価格や面積が分からない物件は、価格・坪数の条件を付けると出ません。

## 一覧
- 物件名を押すと、そのポータルの詳しいページが別のタブで開きます
- 「価格」「坪数」「坪単価」「初めて見た日」「最後に見た日」の見出しを押すと並べ替えます。もう一度押すと逆の順になります（はじめは最後に見た日の新しい順）
- 物件名の上の印：**新着**（直近7日に初めて取り込んだ）・**値下げ**・**値上げ**（直近7日）・**要確認**／**終了**（掲載中でない物件）と、区分
- 30件ずつ出します。表の下までスクロールすると続きが出ます
- 「履歴」を押すと、その物件の履歴（新着・値下げ・値上げ・再掲載・項目の変化と、そのときに一覧を開いていた社員）が小さな画面で出ます。同じ土地のほかの掲載も上に出ます

## 要確認になる物件
最後に一覧で見てから14日たち、その後も同じサイト・同じ市区町村の一覧はだれかが見ているのに出てこない物件は、自動で「要確認」になります（売れた・掲載をやめた可能性があります）。「終了」には自動ではしません。もう一度一覧に出てくれば「掲載中」に戻ります。

## 地図
- 「地図」を押すと、絞り込んだ物件を地図に出します。近い物件はまとまって数字の丸になり、近づけると分かれます
- ピンを押すと、物件名・価格・坪数・所在地と、ポータルで開く・履歴のボタンが出ます
- **白抜きのピン**は、所在地（町名まで）から位置を推定したものです。ポータルの一覧には番地まで出ないことが多いので、ピンは**町の中心**に立ちます。実際の場所はポータルの詳しいページで確かめてください
- 町名まで分からない物件や、新しく入ったばかりの物件（位置を調べるのに少し時間がかかります）は地図に出ません。出ない件数は地図の上に出ます

## 画面のアドレス（URL）
絞り込み・並べ替えは画面のアドレスにも入ります。ブラウザで再読み込みしても同じ条件で開き、アドレスを送れば同じ一覧をほかの人にも見せられます。

> 要確認：集めた情報は社内の提案用です。ポータルの掲載内容を外に出したり、ほかのサイトに載せたりしないでください（社内のルールに従ってください）。

## 関係する記事
- [[土地情報DBの拡張機能]]
- [[土地情報の取り込み状況]]
', 277, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-275.md：土地情報DBの拡張機能
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '土地情報DBの拡張機能';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('土地情報DBの拡張機能', 'common', '画面の使い方', 'アットホーム・SUUMO・HOME''S の土地の一覧を見るだけで、その物件を社内の土地情報DBに取り込む Chrome の拡張機能の入れ方と使い方（2026年12月から）。', '社員がふだんどおりポータルサイトの土地の一覧を見るだけで、表示されている物件を社内の土地情報DBに取り込む、Chrome の拡張機能「土地情報DB 取り込み」の説明です。集めた土地は、架電やご来社のお客様にすぐ提案できるように、Dashboard の[[土地情報DB]]の画面で、市区町村・価格・坪数などで絞って一覧と地図で探せます（2026年12月から）。

> 自動では動きません。社員が一覧ページを開いたときに、そのページに表示されている物件だけを取り込みます。ページを送るのも、詳しいページを開くのも人です。

## 取り込めるページ
- **アットホーム**：土地の一覧（例 鹿児島市の土地の一覧）
- **SUUMO**：土地の一覧（市区町村から選んだ一覧・条件で絞った一覧）
- **HOME''S**：土地の一覧
- 物件の詳しいページでは動きません。取り込むのは、物件名・価格・所在地・土地面積・坪単価・建ぺい率と容積率・交通・掲載会社など、物件を特定して提案に使う項目だけです（写真や紹介文は取り込みません）

## 入れ方（パソコンごとに1回）
配られた zip ファイル（estate-collector で始まる名前）を使います。
1. zip を右クリックして「すべて展開」を押し、消さない場所（例 自分のフォルダの中）に展開します。⚠️ 展開したフォルダを消したり動かしたりすると、拡張機能が動かなくなります
2. Chrome のアドレス欄に「chrome://extensions」と入れて開き、右上の「デベロッパー モード」をオンにします
3. 左上の「パッケージ化されていない拡張機能を読み込む」を押し、1 で展開したフォルダ（中に manifest.json があるフォルダ）を選びます
4. Chrome の右上のパズルの形を押し、「土地情報DB 取り込み」の横のピンを押します。ツールバーにアイコンが出ます
5. Dashboard を開いてログインします。拡張機能のアイコンを押して「● Dashboard にログイン済み」と出ればできあがりです

> 注意：「Dashboard を開いてログインしてください」のままのときは、Dashboard の画面を開き直して5秒ほど待ってから、もう一度アイコンを押してください。

## 毎日の使い方
- ポータルの土地の一覧を、**新着順**に並べて見てください
- 数秒で、各物件の名前の横に小さな印が付きます
  - **新着**（赤）：初めて取り込んだ物件
  - **値下げ**（橙）：前に取り込んだときより価格が下がった物件
  - **更新**（青）：前から項目が変わった物件
  - **取得済み**（灰）：取り込み済みで変化の無い物件
- 新着順で見ていて「取得済み」ばかりになったら、そこから先は取り込み済みです。毎日数ページ見るだけで足ります
- アイコンの数字は、今日取り込んだ件数です。アイコンを押すと、サイト別の件数・最後のエラーが見られます

## 巡回リスト（2026年12月から）
アイコンを押すと、いちばん上に「巡回リスト」が出ます。毎日見てほしい一覧ページを、管理者が登録したものです。
- 名前を押すと、その一覧ページが新しいタブで開きます（自動では開きません。ページを送るのも人です）
- 名前の下に、その一覧をだれがいつ最後に取り込んだかが出ます。今日だれかが見ていれば「✓ 今日」と緑で出ます
- 今日まだ見られていない一覧から開くと、手分けして回れます
- 拡張機能を入れ替える必要があります（版 0.3.0 から。入れ替え方は管理者に聞いてください）

## アイコンの色と、困ったとき
- **緑の数字**：今日取り込んだ件数です
- **橙の数字**：送れずに貯まっているページの数です。アイコンを押して「最後のエラー」を見て、Dashboard にログインし直してから「送り直す」を押してください
- **赤い「!」**：読み取れなかったページがあります。アイコンを押して内容を見てください

> 注意：ポータルで「認証にご協力ください。」という画面が出たら、画面の案内に従ってパズル認証を済ませてください。拡張機能はこの画面を回避しません。短い時間に同じページを何度も開くと出やすくなります。

> 要確認：一覧なのに赤い「!」が続くときは、ポータルの画面が変わって読み取れなくなった可能性があります。システムの担当者に知らせてください（管理者は[[土地情報の取り込み状況]]でも見られます）。

> 要確認：ポータルの規約に合わせた使い方（見てよいページ・使い方の範囲）は、社内のルールに従ってください。集めた情報は社内の提案用で、外に出したり、ほかのサイトに載せたりはしません。

## 関係する記事
- [[土地情報DB]]
- [[土地情報の取り込み状況]]
', 275, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-276.md：土地情報の取り込み状況
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '土地情報の取り込み状況';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('土地情報の取り込み状況', 'common', '画面の使い方', '土地情報DBの拡張機能で取り込んだ物件の数（サイト別・社員別）と、読み取りエラーを見る画面（管理者だけ。2026年12月から）。', '左のメニュー「システム管理」の「土地情報の取り込み状況」（管理者だけ）。社員が[[土地情報DBの拡張機能]]でポータルの土地の一覧を見て取り込んだ物件の数と、拡張機能が読み取れなかったページ（読み取りエラー）を見る画面です。

[[画面:土地情報の取り込み状況]]

## 見方
- 上のカードに、掲載中の物件の数・今日の新着・この7日の値下げ・要確認・この7日の読み取りエラーが出ます
- **サイト別**：アットホーム・SUUMO・HOME''S ごとの物件の数、今日の新着、この7日の値下げ、今日開かれたページの数、最後に取り込んだ日時
- **社員別**：直近30日に、だれがどれだけ一覧を開いて取り込んだか。見出しを押すと並べ替えられます。「取り込んだ物件（のべ）」は、同じ物件を2回見れば2と数えます
- **読み取りエラー**：一覧ページなのに物件を1件も読めない、または物件番号・価格・所在地が半分以上取れなかったページ。新しい順に50件出ます

## 巡回リスト（2026年12月から）
いちばん下に、社員の拡張機能のアイコンに出す「巡回リスト」（毎日見てほしい一覧ページ）があります。
- 表示名と一覧ページの URL（アットホーム・SUUMO・HOME''S の土地の一覧ページ）、並び順を入れて「追加」を押します。ポータルでその一覧を開き、アドレス欄の URL をそのまま貼ってください
- 「直す」で入力欄に入るので、直して「保存」を押します。「拡張機能に出す」の印を外すと、消さずに出さないようにできます
- 「消す」で巡回リストから消えます
- 「最後に取り込んだ」は、その URL で始まる一覧を社員が開いて取り込んだ日時と社員です（ページ送りした2ページ目以降も数えます）

> 注意：物件の詳しいページや、土地以外の一覧の URL は登録できません。

> 注意：取り込むのは、社員が開いた一覧のページだけです。見ていないエリアやページの物件は入りません。物件が一覧に出なくなっても、すぐに「掲載終了」とは決めません。

> 注意：同じページの読み取りエラーは1日1回だけ届きます。ポータルの「認証にご協力ください。」の画面はエラーに入りません。

> 要確認：同じサイトで読み取りエラーが続くときは、ポータルの画面が変わった可能性があります。システムの担当者に、エラーのページと拡張機能の版（表の「版」の列）を伝えてください。

## 関係する記事
- [[土地情報DBの拡張機能]]
- [[ポータル連携ログ]]
', 276, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);

-- ---------------------------------------------------------------
-- テーブル定義書（3 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.366）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- estate_listing：土地情報DB 物件（3サイト共通）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_listing', '土地情報DB 物件（3サイト共通）', 'common', '土地情報DB の層B（共通の表）。アットホーム・SUUMO・HOME''S の土地の物件を、検索・地図・突き合わせに使う項目だけ正規化して1サイトの1物件＝1行で持つ（v2.2.363。段階1はアットホームだけ）。site と site_listing_id で重複をまとめる。
書くのは ② features/estateDb/import.ts（request estate_import）。サイトの表（estate_athome など）と同じトランザクションで書き、変化は estate_listing_history に残す。数値への直し方は features/estateDb/normalize.ts。
⚠️ 社員が開いた一覧ページの物件しか集まらない。見えなくなった物件を「終了」とは決めない（v2.2.366〜 しばらく見えない物件は ② features/estateDb/maintenance.ts が「要確認」にする）。
画面は「土地情報DB」（components/estateDb/EstateDb.tsx。v2.2.365）。② features/estateDb/list.ts の estate_list・estate_map_points・estate_price_history で読む。', '改修', '2.2.366', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_listing' AND column_name NOT IN ('id', 'site', 'site_listing_id', 'url', 'title', 'property_type_raw', 'property_type', 'price_text', 'price_min', 'price_max', 'land_area_text', 'land_m2_min', 'land_m2_max', 'tsubo_price', 'coverage_ratio', 'floor_area_ratio', 'address_raw', 'pref', 'city', 'town', 'access', 'use_district', 'building_condition', 'transaction_type', 'rights', 'current_status', 'company', 'lat', 'lng', 'geo_source', 'property_group_id', 'status', 'first_seen_at', 'last_seen_at', 'last_seen_staff_id', 'updated_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_listing', 'id', '連番（estate_listing_history.listing_id が指す）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'site', 'サイト（athome アットホーム／suumo SUUMO／homes HOME''S）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'site_listing_id', 'サイトの物件番号', '改修', '2.2.366', NOW()),
  ('estate_listing', 'url', '詳細ページの URL（? 以降は除く）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'title', '物件名', '改修', '2.2.366', NOW()),
  ('estate_listing', 'property_type_raw', '種別（サイトの表記のまま）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'property_type', '共通の区分（land 土地／conditional 建築条件付き土地／subdivision 分譲／other その他）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'price_text', '価格の表記', '改修', '2.2.366', NOW()),
  ('estate_listing', 'price_min', '価格の下限（万円。価格未定は空）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'price_max', '価格の上限（万円。幅が無ければ下限と同じ）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'land_area_text', '土地面積の表記', '改修', '2.2.366', NOW()),
  ('estate_listing', 'land_m2_min', '土地面積の下限（m²。坪だけの表記は m² に直す）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'land_m2_max', '土地面積の上限（m²）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'tsubo_price', '坪単価（万円。表記のある物件だけ）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'coverage_ratio', '建ぺい率（%）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'floor_area_ratio', '容積率（%）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'address_raw', '所在地（表示のまま）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'pref', '都道府県（所在地に無いときは一覧ページの URL から）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'city', '市区町村（政令市は区まで、郡は町村まで）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'town', '町名（丁目・番地・かっこ書きは除く）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'access', '交通', '改修', '2.2.366', NOW()),
  ('estate_listing', 'use_district', '用途地域（表記のある物件だけ）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'building_condition', '建築条件（表記のある物件だけ）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'transaction_type', '取引態様（表記のある物件だけ）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'rights', '権利（表記のある物件だけ）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'current_status', '現況（表記のある物件だけ）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'company', '掲載会社', '改修', '2.2.366', NOW()),
  ('estate_listing', 'lat', '緯度（v2.2.365〜。② features/estateDb/geocode.ts が「都道府県＋市区町村＋町名」から国土地理院の住所検索で付ける。町名が空の物件には付けない）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'lng', '経度（lat と同じ）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'geo_source', '経緯度の出どころ（none まだ無い／address 住所から推定＝町の中心／site サイトの値）。取り込みで住所（都道府県・市区町村・町名）が変わると、address の経緯度は消して none に戻す（付け直す）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'property_group_id', '名寄せの単位（v2.2.366〜）。同じ土地が複数のサイトに出ているとき、まとめた中でいちばん小さい id（1件だけ・終了・町名が空なら空）。② features/estateDb/group.ts が、サイトが違い・同じ町・土地面積が±1%以内で、番地が同じ（番地が無ければ価格が±3%以内）の物件をまとめる。取り込みのあとその町を、1時間ごとに全体を付け直す', '改修', '2.2.366', NOW()),
  ('estate_listing', 'status', '状態（active 掲載中／check 要確認／ended 終了）。取り込まれると active に戻る。v2.2.366〜 最後に見た日から14日たち、その後14日以上たってから同じサイト・同じ市区町村のほかの物件が取り込まれていれば、1時間ごとの処理が check にする（ended には自動ではしない）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'first_seen_at', '初めて取り込んだ日時（日本時間）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'last_seen_at', '最後に取り込んだ日時（日本時間。変化が無くても更新する）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'last_seen_staff_id', '最後にこの物件を表示した社員（staff.id）', '改修', '2.2.366', NOW()),
  ('estate_listing', 'updated_at', '項目が最後に変わった日時（日本時間。新着・価格・項目の変化・再掲載のとき）', '改修', '2.2.366', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_listing_history：土地情報DB 物件の変化の履歴
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_listing_history', '土地情報DB 物件の変化の履歴', 'common', '土地情報DB の物件（estate_listing）の新着・値下げ・値上げ・再掲載・項目の変化を1行ずつ残す（v2.2.363）。毎回の閲覧は残さない（変化が無ければ estate_listing.last_seen_at を更新するだけ）。
書くのは ② features/estateDb/import.ts（request estate_import）。1回の取り込みで、再掲載・価格・項目の変化が重なれば1物件に複数行。
v2.2.366〜 ② features/estateDb/maintenance.ts が要確認に切り替えたときも changed で1行（before_json {"status":"active"}・after_json {"status":"check"}・staff_id は空）。', '改修', '2.2.366', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_listing_history' AND column_name NOT IN ('id', 'listing_id', 'change_type', 'price_before', 'price_after', 'before_json', 'after_json', 'staff_id', 'created_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_listing_history', 'id', '連番', '改修', '2.2.366', NOW()),
  ('estate_listing_history', 'listing_id', '物件（estate_listing.id）', '改修', '2.2.366', NOW()),
  ('estate_listing_history', 'change_type', '変化の種類（new 新着／price_down 値下げ／price_up 値上げ／relisted 再掲載／changed 価格以外の項目の変化）', '改修', '2.2.366', NOW()),
  ('estate_listing_history', 'price_before', '変わる前の価格の下限（万円。値下げ・値上げのとき）', '改修', '2.2.366', NOW()),
  ('estate_listing_history', 'price_after', '変わった後の価格の下限（万円。新着・値下げ・値上げ・再掲載のとき）', '改修', '2.2.366', NOW()),
  ('estate_listing_history', 'before_json', '変わる前の値（変わった項目だけ。JSON。列の名前は estate_listing と同じ）', '改修', '2.2.366', NOW()),
  ('estate_listing_history', 'after_json', '変わった後の値（変わった項目だけ。JSON）', '改修', '2.2.366', NOW()),
  ('estate_listing_history', 'staff_id', 'その変化が出たページを表示した社員（staff.id）。② の定時の処理（要確認への切り替え）は空', '改修', '2.2.366', NOW()),
  ('estate_listing_history', 'created_at', '記録した日時（日本時間）', '改修', '2.2.366', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_patrol：土地情報DB 巡回リスト
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_patrol', '土地情報DB 巡回リスト', 'common', '土地情報DB の拡張機能のポップアップに出す、社員が毎日開く一覧ページの一覧（v2.2.366）。社員が押したときだけ新しいタブで開く（拡張機能は自動で開いたり回ったりしない）。
読むのは ② features/estateDb/patrol.ts の estate_patrol_list（ログインした人。拡張機能と「土地情報の取り込み状況」の画面）。直すのは estate_patrol_save（Master だけ。画面 header/system/EstatePatrolList.tsx）。
「最後に取り込んだ日時」は持たない（estate_import_log の page_url がこの URL で始まる記録から、読むたびに出す）。', '改修', '2.2.366', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_patrol' AND column_name NOT IN ('id', 'site', 'label', 'url', 'sort', 'enabled', 'created_at', 'updated_at', 'updated_staff_id');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_patrol', 'id', '連番', '改修', '2.2.366', NOW()),
  ('estate_patrol', 'site', 'サイト（athome アットホーム／suumo SUUMO／homes HOME''S）。URL から ② が決める', '改修', '2.2.366', NOW()),
  ('estate_patrol', 'label', '表示名（ポップアップに出す名前）', '改修', '2.2.366', NOW()),
  ('estate_patrol', 'url', '一覧ページの URL（3サイトの土地の一覧の形だけ。https）', '改修', '2.2.366', NOW()),
  ('estate_patrol', 'sort', '並び順（小さい順）', '改修', '2.2.366', NOW()),
  ('estate_patrol', 'enabled', '拡張機能に出すか（1 出す／0 出さない）', '改修', '2.2.366', NOW()),
  ('estate_patrol', 'created_at', '作った日時（日本時間）', '改修', '2.2.366', NOW()),
  ('estate_patrol', 'updated_at', '最後に直した日時（日本時間）', '改修', '2.2.366', NOW()),
  ('estate_patrol', 'updated_staff_id', '最後に直した社員（staff.id。はじめの行は空）', '改修', '2.2.366', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
