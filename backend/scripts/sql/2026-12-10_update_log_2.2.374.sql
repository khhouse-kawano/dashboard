-- =====================================================================
-- v2.2.374 土地情報：学校区（小学校区・中学校区）の付与と検索 ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.374', '2026-12-10', '土地情報に小学校区・中学校区を付けました。学校区で絞り込めて、地図に学校区の範囲も出せます。');

-- ---------------------------------------------------------------
-- 学校区の区域（国土数値情報 A27 小学校区・A32 中学校区。令和5年度）
-- ⚠️ 中身はこの SQL では入れない。② の CLI（src/cli/importSchoolDistrict.ts）が国土数値情報から読んで入れる（デプロイ手順書）
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS school_district (
    id              INT           NOT NULL AUTO_INCREMENT,
    kind            VARCHAR(10)   NOT NULL COMMENT 'elementary 小学校区／junior 中学校区',
    district_key    VARCHAR(60)   NOT NULL COMMENT '学校区の鍵（学校コード。無ければ 行政区域コード:学校名）',
    pref_code       CHAR(2)       NOT NULL COMMENT '都道府県コード（2桁）',
    lg_code         CHAR(5)       NOT NULL COMMENT '学校のある市区町村の行政区域コード（5桁）',
    city_name       VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '学校のある市区町村の名前',
    school_code     VARCHAR(20)   NOT NULL DEFAULT '' COMMENT '学校コード（文部科学省）',
    school_name     VARCHAR(100)  NOT NULL COMMENT '学校名',
    founder         VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '設置主体（例 鹿児島市立）',
    school_address  VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '学校の所在地',
    caution         VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '市区町村が付けた注意（目安である旨など）',
    lat_min         DECIMAL(10,7) NOT NULL,
    lat_max         DECIMAL(10,7) NOT NULL,
    lng_min         DECIMAL(10,7) NOT NULL,
    lng_max         DECIMAL(10,7) NOT NULL,
    shape           LONGTEXT      NOT NULL COMMENT '区域の形（JSON。多角形の配列→輪の配列→[経度,緯度,…]。簡略化済み）',
    point_count     INT           NOT NULL DEFAULT 0 COMMENT '形の点の数',
    data_year       VARCHAR(10)   NOT NULL COMMENT 'データの年度（例 2023）',
    imported_at     DATETIME      NOT NULL COMMENT '取り込んだ日時（日本時間）',
    PRIMARY KEY (id),
    UNIQUE KEY uq_school_district (kind, district_key),
    KEY idx_school_district_pref (pref_code, kind)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='学校区の区域（国土数値情報 A27・A32。v2.2.374）';

-- 土地情報の物件に学校区（② features/schoolDistrict/assign.ts が経緯度から付ける）
ALTER TABLE estate_listing
    ADD COLUMN IF NOT EXISTS elementary_school       VARCHAR(100) NOT NULL DEFAULT '' COMMENT '小学校区（学校名）' AFTER geo_source,
    ADD COLUMN IF NOT EXISTS elementary_school_key   VARCHAR(60)  NOT NULL DEFAULT '' COMMENT '小学校区の鍵（school_district.district_key）' AFTER elementary_school,
    ADD COLUMN IF NOT EXISTS junior_high_school      VARCHAR(100) NOT NULL DEFAULT '' COMMENT '中学校区（学校名）' AFTER elementary_school_key,
    ADD COLUMN IF NOT EXISTS junior_high_school_key  VARCHAR(60)  NOT NULL DEFAULT '' COMMENT '中学校区の鍵（school_district.district_key）' AFTER junior_high_school,
    ADD COLUMN IF NOT EXISTS school_near_boundary    TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '1 = 学校区の境目の近く（要確認）' AFTER junior_high_school_key,
    ADD COLUMN IF NOT EXISTS school_checked_at       DATETIME     NULL COMMENT '学校区を付けた日時（NULL = まだ）' AFTER school_near_boundary;
ALTER TABLE estate_listing ADD INDEX IF NOT EXISTS idx_estate_listing_elementary (elementary_school_key);
ALTER TABLE estate_listing ADD INDEX IF NOT EXISTS idx_estate_listing_junior (junior_high_school_key);
ALTER TABLE estate_listing ADD INDEX IF NOT EXISTS idx_estate_listing_school_checked (school_checked_at);

-- ---------------------------------------------------------------
-- 業務ガイドの記事（1本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- common/screen-277.md：土地情報
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '土地情報';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('土地情報', 'common', '画面の使い方', '拡張機能で集めたポータルの土地を、市区町村・学校区・価格・坪数などで絞って一覧と地図で探し、選んだ物件をまとめてポータルで開く画面（注文営業。2026年12月から）。', '左のメニューの見出し「土地情報」の「土地情報」（注文営業だけ）。社員が[[土地情報DBの拡張機能]]でアットホーム・SUUMO・HOME''S の土地の一覧を見たときに集まった物件を、条件で絞って一覧と地図で探す画面です。架電やご来社のお客様に、条件に合う土地をすぐ提案するときに使います。2026年12月に「土地情報DB」から名前を変え、一覧に出す項目を選べるようにし、選んだ物件をまとめて開くボタンと、価格で色を分けた地図を足しました。2026年12月10日から、物件に**小学校区・中学校区**が付き、学校区で絞れるようになりました。

[[画面:土地情報]]

> 社員が見た一覧ページの物件だけが入ります。見ていないエリア・ページの物件は入りません。毎日ポータルの一覧を新着順で見ると、新しい物件がたまっていきます。

## 上のカード
- **掲載中**：いま掲載中として持っている物件の数
- **今日の新着**：今日初めて取り込んだ物件の数
- **この7日の値下げ**：この7日のうちに価格が下がった物件の数
- **要確認**：しばらく一覧に出てこない物件など、確かめが要る物件の数
- カードを押すと、その条件で絞ります
- 「同じ土地をまとめる」が付いているときは、カードの数も土地の数です

## 絞り込み
- **サイト**：アットホーム・SUUMO・HOME''S
- **市区町村**：かっこの中は掲載中の件数です
- **小学校区**・**中学校区**：市区町村を選ぶと、その市区町村の学校区が件数付きで出ます（市区町村を選ぶまでは選べません）。市区町村を変えると、学校区の選択は外れます。くわしくは下の「学校区」
- **区分**：土地・建築条件付・分譲地・その他
- **価格（万円）**・**坪数（坪）**：下限と上限を入れて「表示」を押します（Enter でも絞れます）
- **期間**：今日の新着・7日以内の新着・30日以内の新着・7日以内の値下げ・30日以内の値下げ
- **状態**：はじめは「掲載中」。要確認・終了・すべても選べます
- **言葉**：物件名・所在地・掲載会社・交通・学校区に含まれる言葉（例 駅の名前・町の名前・学校の名前）。市区町村を選ばずに学校の名前で探すときにも使えます
- 「条件を消す」で、はじめの状態に戻ります

## 同じ土地をまとめる
同じ土地が、アットホーム・SUUMO・HOME''S の複数のサイトに出ていることがよくあります。はじめは「同じ土地をまとめる」に印が付いていて、同じ土地は1件にまとめ、**いちばん安い掲載**を出します。
- まとめた物件は、「ほかに掲載」の列に、ほかのサイトの印と価格が出ます。押すとそのサイトのページが開きます
- 同じ土地とみなすのは、サイトが違い、町名と土地面積が同じで、番地が同じ（番地が分からないときは価格がほぼ同じ）掲載です
- 印を外すと、掲載ごとに1行ずつ出します（件数は掲載の数になります）

> 注意：番地まで出ていない分譲地などは、同じ土地なのにまとまらないことや、まれに別の区画がまとまることがあります。ご案内の前に、ポータルの詳しいページで所在地を確かめてください。

> 注意：分譲地のように価格や面積に幅のある物件は、いちばん小さい値（下限）で比べます。価格や面積が分からない物件は、価格・坪数の条件を付けると出ません。

## 一覧と地図の切り替え
絞り込みの下の「一覧」「地図」のボタンで切り替えます。はじめは「一覧」です。

## 一覧
- 物件名を押すと、そのポータルの詳しいページが別のタブで開きます
- 「サイト」の列の丸い印でポータルが分かります。**赤の「at」がアットホーム、緑の「S」が SUUMO、橙の「H」が HOME''S** です
- 「価格」「坪数」「坪単価」の見出しを押すと並べ替えます。もう一度押すと逆の順になります（はじめは、一覧で最近見かけた物件が上です）
- 物件名の上の印：**新着**（直近7日に初めて取り込んだ）・**値下げ**・**値上げ**（直近7日）・**要確認**／**終了**（掲載中でない物件）と、区分
- 30件ずつ出します。一覧の下までスクロールすると続きが出ます
- 「履歴」を押すと、その物件の履歴（新着・値下げ・値上げ・再掲載・項目の変化と、そのときに一覧を開いていた社員）が小さな画面で出ます。同じ土地のほかの掲載も上に出ます

## 学校区
物件の位置から、その土地の**小学校区**と**中学校区**を自動で付けています。一覧の「学校区」の列に「小 ○○小学校」「中 ○○中学校」と出ます。地図のピンを押したときの小さな画面にも出ます。
- 学校区を選んで「地図」に切り替えると、選んだ学校区の範囲が線で囲まれて出ます（小学校区は青、中学校区は紫）
- **町の中心**の印：所在地が町名までしか分からない物件です。町の中心の位置で学校区を決めているので、広い町では実際とは違う学校区のことがあります
- **要確認**の印：学校区の境目の近くの物件か、同じ町の中で学校区が分かれている物件です。隣の学校区の可能性があります
- 所在地に丁目・番地まで出ている物件は、丁目・番地の位置で学校区を決めます（新しく入った物件は、位置を細かくするまで少し時間がかかります）
- 学校区が空（「-」）の物件は、位置が分からないか、学校区のデータが無い市町村の物件です。福岡市・北九州市・熊本市・宮崎市・霧島市・糸島市・飯塚市などはデータが無く、姶良市は中学校区だけです

> 要確認：学校区は、国の公開データ（国土数値情報の小学校区・中学校区。令和5年度）をもとにした**目安**です。学校区は見直されることがあり、境目の近くは特に違うことがあります。お客様にご案内する前に、必ず市町村の教育委員会のホームページなどで正式な通学区域を確かめてください。

## 表示する項目
一覧の上の「表示する項目」の印で、一覧に出す列を選べます（物件名はいつも出ます）。はじめは土地面積・建築条件・状態の列を出していません。選んだ列は人ごとに覚えるので、次に開いたときも同じ形で出ます。「はじめに戻す」で元の列に戻ります。

## 選んだ物件をまとめて開く
気になる物件をいくつも選んで、各ポータルのページを一度に新しいタブで開けます。
- 一覧では、左の端の印で物件を選びます。見出しの印を押すと、読み込んでいる物件をすべて選びます（もう一度押すと外れます）
- 地図では、ピンを押して出る小さな画面の「選ぶ」か、地図の上の「見えている物件を選ぶ」（いま見えている物件を一度に30件まで）で選びます
- 選ぶと、一覧と地図の上に「選んだ物件 ○件」と、サイトごとの件数が出ます。「まとめて開く」を押すと開きます。一度に開くのは20件までです（10件を超えるときは確かめが出ます）
- 選んだ物件は、条件を変えても、一覧と地図を切り替えても残ります。「選択を外す」で全部外れます

> 注意：はじめて「まとめて開く」を押したとき、ブラウザが2件目からのタブを止めることがあります。そのときは画面に出る案内のとおり、アドレス欄の右のアイコンから、このサイトのポップアップを「常に許可」にして、もう一度押してください。

> 注意：ポータルのページを短い時間にたくさん開くと、ポータルから「ロボットではありませんか」の確認が出ることがあります。必要な物件だけを選んで開いてください。

## 要確認になる物件
最後に一覧で見てから14日たち、その後も同じサイト・同じ市区町村の一覧はだれかが見ているのに出てこない物件は、自動で「要確認」になります（売れた・掲載をやめた可能性があります）。「終了」には自動ではしません。もう一度一覧に出てくれば「掲載中」に戻ります。

## 地図
- 「地図」を押すと、絞り込んだ物件を地図に出します。近い物件はまとまって数字の丸になり、近づけると分かれます
- ピンには価格が書いてあり、**価格で色が分かれます**（500万円未満は青、1,000万円未満は水色、1,500万円未満は緑、2,000万円未満は黄土色、2,000万円以上は赤、価格の分からない物件は灰色）。ピンの左の丸い印はポータルです
- 地図を動かしたり拡大したりすると、その辺りの物件を読み込みます（広い範囲を一度に読まないので、速く開きます）。たくさんある場所では新しい順に出すので、拡大するか条件で絞ってください
- 条件を変えると、地図は条件に合う物件のある辺りへ動きます。「条件に合う物件の範囲へ」を押しても戻れます
- ピンを押すと、物件名・価格・坪数・所在地と、ポータルで開く・選ぶ・履歴のボタンが出ます
- **点線の枠のピン**は、所在地（町名まで）から位置を推定したものです。ポータルの一覧には番地まで出ないことが多いので、ピンは**町の中心**に立ちます。実際の場所はポータルの詳しいページで確かめてください
- 所在地に丁目・番地まで出ている物件は、丁目・番地の位置にピンが立ちます（実線の枠。小さな画面に「位置は丁目・番地から推定」と出ます）
- 町名まで分からない物件や、新しく入ったばかりの物件（位置を調べるのに少し時間がかかります）は地図に出ません。出ない件数は地図の上に出ます

## 画面のアドレス（URL）
絞り込み・並べ替えは画面のアドレスにも入ります。ブラウザで再読み込みしても同じ条件で開き、アドレスを送れば同じ一覧をほかの人にも見せられます（地図の場所・選んだ物件は入りません）。以前の「土地情報DB」のアドレスで開いても、この画面に移ります。

> 要確認：集めた情報は社内の提案用です。ポータルの掲載内容を外に出したり、ほかのサイトに載せたりしないでください（社内のルールに従ってください）。

## 関係する記事
- [[土地情報DBの拡張機能]]
- [[土地情報の取り込み状況]]
', 277, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);

-- ---------------------------------------------------------------
-- テーブル定義書（3 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.374）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- school_district：学校区の区域（小学校区・中学校区）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('school_district', '学校区の区域（小学校区・中学校区）', 'common', '小学校区・中学校区の範囲（v2.2.374）。1行が1つの学校区（同じ学校の飛び地は1行にまとめる）。元は国土数値情報の「小学校区（A27）」「中学校区（A32）」令和5年度（国土交通省）。
入れるのは ② の CLI（src/cli/importSchoolDistrict.ts）だけで、画面は無い。都道府県ごとに消して入れ直す。いまは九州の6県（福岡・佐賀・熊本・大分・宮崎・鹿児島）。
② features/schoolDistrict/ がメモリに読み、土地情報の物件の学校区（estate_listing の elementary_school など）を付ける・所在地から学校区を引く（school_district_lookup）・地図に範囲を描く（school_district_shape）。
⚠️ 市区町村ごとに利用条件があり、商用利用ができない市（宮崎市・福岡県朝倉市・熊本県菊陽町）は入れていない。福岡市・北九州市・熊本市・霧島市などは元のデータに無い。
⚠️ 学校区はおおよその範囲（元のデータの位置の誤差は標準偏差 25m。さらに約5m の幅で間引いている）。正式な通学区域は各市区町村の教育委員会に確かめる。', '改修', '2.2.374', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'school_district' AND column_name NOT IN ('id', 'kind', 'district_key', 'pref_code', 'lg_code', 'city_name', 'school_code', 'school_name', 'founder', 'school_address', 'caution', 'lat_min', 'lat_max', 'lng_min', 'lng_max', 'shape', 'point_count', 'data_year', 'imported_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('school_district', 'id', '連番（自動採番）', '改修', '2.2.374', NOW()),
  ('school_district', 'kind', '種類（elementary 小学校区／junior 中学校区）', '改修', '2.2.374', NOW()),
  ('school_district', 'district_key', '学校区の鍵。学校コード（無ければ「行政区域コード:学校名」）。estate_listing.elementary_school_key・junior_high_school_key と同じ値。土地情報の画面の URL（elementary・junior）にも出る', '改修', '2.2.374', NOW()),
  ('school_district', 'pref_code', '都道府県コード（2桁。例 46）', '改修', '2.2.374', NOW()),
  ('school_district', 'lg_code', '学校のある市区町村の行政区域コード（5桁。lg_code.code の先頭5桁と同じ）', '改修', '2.2.374', NOW()),
  ('school_district', 'city_name', '学校のある市区町村の名前（学校の所在地から。読めなければ lg_code の名前）', '改修', '2.2.374', NOW()),
  ('school_district', 'school_code', '学校コード（文部科学省）', '改修', '2.2.374', NOW()),
  ('school_district', 'school_name', '学校名（例 中郡小学校）', '改修', '2.2.374', NOW()),
  ('school_district', 'founder', '設置主体（例 鹿児島市立）', '改修', '2.2.374', NOW()),
  ('school_district', 'school_address', '学校の所在地', '改修', '2.2.374', NOW()),
  ('school_district', 'caution', '市区町村が付けた注意（「目安です」など。大分市・佐伯市・宗像市・宇美町）。無ければ空', '改修', '2.2.374', NOW()),
  ('school_district', 'lat_min', '範囲の南の端（緯度）。点がこの範囲に入るかを先に見る（速くするため）', '改修', '2.2.374', NOW()),
  ('school_district', 'lat_max', '範囲の北の端（緯度）', '改修', '2.2.374', NOW()),
  ('school_district', 'lng_min', '範囲の西の端（経度）', '改修', '2.2.374', NOW()),
  ('school_district', 'lng_max', '範囲の東の端（経度）', '改修', '2.2.374', NOW()),
  ('school_district', 'shape', '区域の形（JSON。多角形の配列 → 輪の配列 → 経度・緯度を交互に並べた数。1つ目の輪が外周、2つ目からが穴）', '改修', '2.2.374', NOW()),
  ('school_district', 'point_count', '形の点の数（間引いたあと）', '改修', '2.2.374', NOW()),
  ('school_district', 'data_year', '元のデータの年度（例 2023）', '改修', '2.2.374', NOW()),
  ('school_district', 'imported_at', '取り込んだ日時（日本時間）。② はこれと行の数が変わったら区域を読み直す', '改修', '2.2.374', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_listing：土地情報DB 物件（3サイト共通）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_listing', '土地情報DB 物件（3サイト共通）', 'common', '土地情報DB の層B（共通の表）。アットホーム・SUUMO・HOME''S の土地の物件を、検索・地図・突き合わせに使う項目だけ正規化して1サイトの1物件＝1行で持つ（v2.2.363。段階1はアットホームだけ）。site と site_listing_id で重複をまとめる。
書くのは ② features/estateDb/import.ts（request estate_import）。サイトの表（estate_athome など）と同じトランザクションで書き、変化は estate_listing_history に残す。数値への直し方は features/estateDb/normalize.ts。
⚠️ 社員が開いた一覧ページの物件しか集まらない。見えなくなった物件を「終了」とは決めない（v2.2.366〜 しばらく見えない物件は ② features/estateDb/maintenance.ts が「要確認」にする）。
画面は「土地情報DB」（components/estateDb/EstateDb.tsx。v2.2.365）。② features/estateDb/list.ts の estate_list・estate_map_points・estate_price_history で読む。', '改修', '2.2.374', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_listing' AND column_name NOT IN ('id', 'site', 'site_listing_id', 'url', 'title', 'property_type_raw', 'property_type', 'price_text', 'price_min', 'price_max', 'land_area_text', 'land_m2_min', 'land_m2_max', 'tsubo_price', 'coverage_ratio', 'floor_area_ratio', 'address_raw', 'pref', 'city', 'town', 'access', 'use_district', 'building_condition', 'transaction_type', 'rights', 'current_status', 'company', 'lat', 'lng', 'geo_source', 'elementary_school', 'elementary_school_key', 'junior_high_school', 'junior_high_school_key', 'school_near_boundary', 'school_checked_at', 'property_group_id', 'status', 'first_seen_at', 'last_seen_at', 'last_seen_staff_id', 'updated_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_listing', 'id', '連番（estate_listing_history.listing_id が指す）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'site', 'サイト（athome アットホーム／suumo SUUMO／homes HOME''S）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'site_listing_id', 'サイトの物件番号', '改修', '2.2.374', NOW()),
  ('estate_listing', 'url', '詳細ページの URL（? 以降は除く）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'title', '物件名', '改修', '2.2.374', NOW()),
  ('estate_listing', 'property_type_raw', '種別（サイトの表記のまま）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'property_type', '共通の区分（land 土地／conditional 建築条件付き土地／subdivision 分譲／other その他）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'price_text', '価格の表記', '改修', '2.2.374', NOW()),
  ('estate_listing', 'price_min', '価格の下限（万円。価格未定は空）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'price_max', '価格の上限（万円。幅が無ければ下限と同じ）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'land_area_text', '土地面積の表記', '改修', '2.2.374', NOW()),
  ('estate_listing', 'land_m2_min', '土地面積の下限（m²。坪だけの表記は m² に直す）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'land_m2_max', '土地面積の上限（m²）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'tsubo_price', '坪単価（万円。表記のある物件だけ）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'coverage_ratio', '建ぺい率（%）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'floor_area_ratio', '容積率（%）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'address_raw', '所在地（表示のまま）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'pref', '都道府県（所在地に無いときは一覧ページの URL から）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'city', '市区町村（政令市は区まで、郡は町村まで）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'town', '町名（丁目・番地・かっこ書きは除く）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'access', '交通', '改修', '2.2.374', NOW()),
  ('estate_listing', 'use_district', '用途地域（表記のある物件だけ）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'building_condition', '建築条件（表記のある物件だけ）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'transaction_type', '取引態様（表記のある物件だけ）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'rights', '権利（表記のある物件だけ）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'current_status', '現況（表記のある物件だけ）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'company', '掲載会社', '改修', '2.2.374', NOW()),
  ('estate_listing', 'lat', '緯度（v2.2.365〜。② features/estateDb/geocode.ts が「都道府県＋市区町村＋町名」から国土地理院の住所検索で付ける。町名が空の物件には付けない）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'lng', '経度（lat と同じ）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'geo_source', '経緯度の出どころ（none まだ無い／address 住所から推定＝町の中心／detail 丁目・番地から推定（v2.2.374〜）／site サイトの値）。取り込みで住所（都道府県・市区町村・町名）が変わると、address の経緯度は消して none に戻す（付け直す）。detail は所在地の表記が変わったら none に戻す。町の中心を付け終わったあと、所在地に丁目・番地の数字がある物件は ② geocode.ts が丁目・番地まで問い合わせ直し、町より細かく当たれば detail にする', '改修', '2.2.374', NOW()),
  ('estate_listing', 'elementary_school', '小学校区（学校名。v2.2.374〜）。② features/schoolDistrict/assign.ts が経緯度から付ける（区域は school_district）。分からない・データの無い市町村は空', '改修', '2.2.374', NOW()),
  ('estate_listing', 'elementary_school_key', '小学校区の鍵（school_district.district_key）。土地情報の画面の絞り込み（elementary）に使う', '改修', '2.2.374', NOW()),
  ('estate_listing', 'junior_high_school', '中学校区（学校名。v2.2.374〜）。小学校区と同じ', '改修', '2.2.374', NOW()),
  ('estate_listing', 'junior_high_school_key', '中学校区の鍵（school_district.district_key）。絞り込み（junior）に使う', '改修', '2.2.374', NOW()),
  ('estate_listing', 'school_near_boundary', '1＝学校区が確かでない（要確認）。点が学校区の境目の近く（町の中心は300m・丁目番地は150m以内にほかの学校区）か、同じ町で丁目・番地まで分かった物件の学校区が分かれている町の、町の中心で付けた物件', '改修', '2.2.374', NOW()),
  ('estate_listing', 'school_checked_at', '学校区を付けた日時（日本時間）。空ならまだ（経緯度・住所が変わったとき、区域を入れ直したときに空に戻る）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'property_group_id', '名寄せの単位（v2.2.366〜）。同じ土地が複数のサイトに出ているとき、まとめた中でいちばん小さい id（1件だけ・終了・町名が空なら空）。② features/estateDb/group.ts が、サイトが違い・同じ町・土地面積が±1%以内で、番地が同じ（番地が無ければ価格が±3%以内）の物件をまとめる。取り込みのあとその町を、1時間ごとに全体を付け直す', '改修', '2.2.374', NOW()),
  ('estate_listing', 'status', '状態（active 掲載中／check 要確認／ended 終了）。取り込まれると active に戻る。v2.2.366〜 最後に見た日から14日たち、その後14日以上たってから同じサイト・同じ市区町村のほかの物件が取り込まれていれば、1時間ごとの処理が check にする（ended には自動ではしない）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'first_seen_at', '初めて取り込んだ日時（日本時間）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'last_seen_at', '最後に取り込んだ日時（日本時間。変化が無くても更新する）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'last_seen_staff_id', '最後にこの物件を表示した社員（staff.id）', '改修', '2.2.374', NOW()),
  ('estate_listing', 'updated_at', '項目が最後に変わった日時（日本時間。新着・価格・項目の変化・再掲載のとき）', '改修', '2.2.374', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_geocode：土地情報DB 住所→経緯度の控え
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_geocode', '土地情報DB 住所→経緯度の控え', 'common', '土地情報DB の物件に経緯度を付けるための、住所ごとの控え（v2.2.365）。同じ住所を国土地理院に2度問い合わせないために持つ。見つからなかった住所も lat・lng を空で残す（もう問い合わせない）。
書くのは ② features/estateDb/geocode.ts（5分ごと・1回に30件まで・1秒に1件まで。ESTATE_GEOCODE=off で止まる）。控えの経緯度は estate_listing.lat・lng に写す（geo_source = address）。
⚠️ 問い合わせ先は国土地理院の住所検索だけ（ポータルのサイトには問い合わせない）。⚠️ 答えの住所が「都道府県＋市区町村」で始まらないものは使わない。⚠️ 通信の失敗は控えに入れない（次の回にまた問い合わせる）。', '改修', '2.2.374', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_geocode' AND column_name NOT IN ('address', 'lat', 'lng', 'matched_title', 'created_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_geocode', 'address', '問い合わせた住所（estate_listing の都道府県＋市区町村＋町名をつないだもの。v2.2.374〜 丁目・番地まで付けた住所と、学校区を引く API（school_district_lookup）に渡された所在地も入る）', '改修', '2.2.374', NOW()),
  ('estate_geocode', 'lat', '緯度（見つからなければ空。丁目・番地の問い合わせで町より細かく当たらなかったときも空）', '改修', '2.2.374', NOW()),
  ('estate_geocode', 'lng', '経度（見つからなければ空）', '改修', '2.2.374', NOW()),
  ('estate_geocode', 'matched_title', '国土地理院が返した住所（どの住所に当たったかの確認用）', '改修', '2.2.374', NOW()),
  ('estate_geocode', 'created_at', '問い合わせた日時（日本時間）', '改修', '2.2.374', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
