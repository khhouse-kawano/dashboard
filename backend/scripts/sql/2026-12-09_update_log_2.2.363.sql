-- =====================================================================
-- v2.2.363 土地情報DB（段階1：表・取り込み・アットホームの拡張機能） ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.363', '2026-12-09', '土地情報DBの準備として、Chrome の拡張機能でアットホームの土地の一覧ページの物件を取り込めるようにしました（画面は今後追加します）。');

-- ---------------------------------------------------------------
-- 土地情報DB の表（v2.2.363 新規）。② の features/estate/ が書く
--   層A estate_athome（アットホームの表記のまま）→ 層B estate_listing（正規化した共通の表）
--   変化は estate_listing_history、1回の送信は estate_import_log
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS estate_athome (
    id                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    listing_no          VARCHAR(32)   NOT NULL COMMENT 'アットホームの物件番号',
    url                 VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '詳細ページの URL（? 以降は除く）',
    card_kind           VARCHAR(10)   NOT NULL DEFAULT '' COMMENT 'カードの種類（nyuko 分譲業者／ryutsu 仲介）',
    title               VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '物件名',
    type_tag            VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '種別のタグ（土地・建築条件付き土地 など）',
    price_text          VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '価格の表記',
    land_area_text      VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '土地面積の表記（m² と坪）',
    private_road_area   VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '私道負担面積',
    optimal_use         VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '最適用途',
    ratio_text          VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '建ぺい率/容積率の表記',
    address             VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '所在地（表示のまま）',
    access              VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '交通',
    tsubo_price_text    VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '坪単価の表記（仲介の物件だけ）',
    rights              VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '権利（仲介の物件だけ）',
    company             VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '掲載会社',
    new_mark            TINYINT(1)    NOT NULL DEFAULT 0 COMMENT 'サイトの新着の印（埋め込み JSON）',
    house_count         VARCHAR(20)   NOT NULL DEFAULT '' COMMENT '区画数（埋め込み JSON。分譲業者の物件）',
    move_date           VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '引渡し（埋め込み JSON。分譲業者の物件）',
    raw                 MEDIUMTEXT    NULL COMMENT '読めた見出しと値の組すべて（JSON）',
    first_seen_at       DATETIME      NOT NULL COMMENT '初めて取り込んだ日時（日本時間）',
    last_seen_at        DATETIME      NOT NULL COMMENT '最後に取り込んだ日時（日本時間）',
    last_seen_staff_id  INT           NULL COMMENT '最後に見た社員（staff.id）',
    PRIMARY KEY (id),
    UNIQUE KEY uq_estate_athome_listing_no (listing_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='土地情報DB 層A：アットホームの一覧で読める項目（v2.2.363）';

CREATE TABLE IF NOT EXISTS estate_listing (
    id                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    site                VARCHAR(10)   NOT NULL COMMENT 'athome / suumo / homes',
    site_listing_id     VARCHAR(32)   NOT NULL COMMENT 'サイトの物件番号',
    url                 VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '詳細ページの URL',
    title               VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '物件名',
    property_type_raw   VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '種別（サイトの表記）',
    property_type       VARCHAR(20)   NOT NULL DEFAULT 'other' COMMENT '共通の区分（land 土地／conditional 建築条件付き／subdivision 分譲／other）',
    price_text          VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '価格の表記',
    price_min           DECIMAL(12,1) NULL COMMENT '価格の下限（万円。価格未定は NULL）',
    price_max           DECIMAL(12,1) NULL COMMENT '価格の上限（万円。幅が無ければ下限と同じ）',
    land_area_text      VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '土地面積の表記',
    land_m2_min         DECIMAL(10,2) NULL COMMENT '土地面積の下限（m²）',
    land_m2_max         DECIMAL(10,2) NULL COMMENT '土地面積の上限（m²）',
    tsubo_price         DECIMAL(10,2) NULL COMMENT '坪単価（万円）',
    coverage_ratio      DECIMAL(5,1)  NULL COMMENT '建ぺい率（%）',
    floor_area_ratio    DECIMAL(6,1)  NULL COMMENT '容積率（%）',
    address_raw         VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '所在地（表示のまま）',
    pref                VARCHAR(10)   NOT NULL DEFAULT '' COMMENT '都道府県',
    city                VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '市区町村',
    town                VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '町名（丁目・番地は除く）',
    access              VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '交通',
    use_district        VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '用途地域',
    building_condition  VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '建築条件',
    transaction_type    VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '取引態様',
    rights              VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '権利',
    current_status      VARCHAR(100)  NOT NULL DEFAULT '' COMMENT '現況',
    company             VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '掲載会社',
    lat                 DECIMAL(10,7) NULL COMMENT '緯度（段階3で付ける）',
    lng                 DECIMAL(10,7) NULL COMMENT '経度（段階3で付ける）',
    geo_source          VARCHAR(10)   NOT NULL DEFAULT 'none' COMMENT '経緯度の出どころ（none／address 住所から推定／site サイトの値）',
    property_group_id   INT UNSIGNED  NULL COMMENT '名寄せの単位（段階4）',
    status              VARCHAR(10)   NOT NULL DEFAULT 'active' COMMENT '状態（active 掲載中／check 要確認／ended 終了）',
    first_seen_at       DATETIME      NOT NULL COMMENT '初めて取り込んだ日時（日本時間）',
    last_seen_at        DATETIME      NOT NULL COMMENT '最後に取り込んだ日時（日本時間）',
    last_seen_staff_id  INT           NULL COMMENT '最後に見た社員（staff.id）',
    updated_at          DATETIME      NOT NULL COMMENT '項目が最後に変わった日時（日本時間）',
    PRIMARY KEY (id),
    UNIQUE KEY uq_estate_listing_site (site, site_listing_id),
    KEY idx_estate_listing_city (city),
    KEY idx_estate_listing_price (price_min),
    KEY idx_estate_listing_land (land_m2_min),
    KEY idx_estate_listing_last_seen (last_seen_at),
    KEY idx_estate_listing_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='土地情報DB 層B：3サイト共通の正規化した表（v2.2.363）';

CREATE TABLE IF NOT EXISTS estate_listing_history (
    id                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    listing_id          INT UNSIGNED  NOT NULL COMMENT 'estate_listing.id',
    change_type         VARCHAR(20)   NOT NULL COMMENT 'new 新着／price_down 値下げ／price_up 値上げ／relisted 再掲載／changed 項目の変化',
    price_before        DECIMAL(12,1) NULL COMMENT '変わる前の価格の下限（万円）',
    price_after         DECIMAL(12,1) NULL COMMENT '変わった後の価格の下限（万円）',
    before_json         TEXT          NULL COMMENT '変わる前の値（変わった項目だけ。JSON）',
    after_json          TEXT          NULL COMMENT '変わった後の値（変わった項目だけ。JSON）',
    staff_id            INT           NULL COMMENT '見た社員（staff.id）',
    created_at          DATETIME      NOT NULL COMMENT '記録した日時（日本時間）',
    PRIMARY KEY (id),
    KEY idx_estate_history_listing (listing_id),
    KEY idx_estate_history_type (change_type, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='土地情報DB：新着・値下げ・値上げ・再掲載・項目の変化（v2.2.363）';

CREATE TABLE IF NOT EXISTS estate_import_log (
    id                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    staff_id            INT           NULL COMMENT '送った社員（staff.id）',
    site                VARCHAR(10)   NOT NULL COMMENT 'athome / suumo / homes',
    page_url            VARCHAR(1000) NOT NULL DEFAULT '' COMMENT '一覧ページの URL',
    item_count          INT           NOT NULL DEFAULT 0 COMMENT '読めた件数',
    new_count           INT           NOT NULL DEFAULT 0 COMMENT '新着の件数',
    updated_count       INT           NOT NULL DEFAULT 0 COMMENT '更新の件数',
    ext_version         VARCHAR(20)   NOT NULL DEFAULT '' COMMENT '拡張機能の版',
    parser_version      VARCHAR(20)   NOT NULL DEFAULT '' COMMENT '読み取りの版',
    error               VARCHAR(500)  NULL COMMENT 'エラー（段階2の読み取りエラーの報告で使う）',
    created_at          DATETIME      NOT NULL COMMENT '受けた日時（日本時間）',
    PRIMARY KEY (id),
    KEY idx_estate_import_created (created_at),
    KEY idx_estate_import_site (site, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='土地情報DB：拡張機能からの取り込みの記録（v2.2.363）';

-- ---------------------------------------------------------------
-- テーブル定義書（estate_athome・estate_listing・estate_listing_history・estate_import_log 新規）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成
-- ---------------------------------------------------------------
-- ---------------------------------------------------------------
-- テーブル定義書（4 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.363）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- estate_athome：土地情報DB アットホームの物件
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_athome', '土地情報DB アットホームの物件', 'common', '土地情報DB の層A（ポータル別の表）。アットホームの土地の一覧で読める項目を、サイトの表記のまま1物件＝1行で持つ（v2.2.363）。物件番号で重複をまとめる。
書くのは ② features/estateDb/（request estate_import）。社員が Chrome の拡張機能（estate-collector/）を入れてアットホームの一覧ページを開いたときに、そのページに表示されている物件だけが届く（自動の巡回はしない）。
同じ物件を、正規化した値で estate_listing（site = athome）にも1行書く。画面の一覧・地図は estate_listing を読み、行を開いたときにこの表の全項目を見せる（段階3）。
⚠️ 写真・説明文（ポイント・おすすめコメント）・会社の電話番号と営業時間は取らない。⚠️ 売地の在庫の表 estate_info（土地情報）とは別物。', '改修', '2.2.363', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_athome' AND column_name NOT IN ('id', 'listing_no', 'url', 'card_kind', 'title', 'type_tag', 'price_text', 'land_area_text', 'private_road_area', 'optimal_use', 'ratio_text', 'address', 'access', 'tsubo_price_text', 'rights', 'company', 'new_mark', 'house_count', 'move_date', 'raw', 'first_seen_at', 'last_seen_at', 'last_seen_staff_id');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_athome', 'id', '連番', '改修', '2.2.363', NOW()),
  ('estate_athome', 'listing_no', 'アットホームの物件番号（詳細ページの URL /tochi/<番号>/ の番号）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'url', '詳細ページの URL（? 以降の計測用のパラメータは除く）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'card_kind', '一覧のカードの種類（nyuko 分譲業者の物件／ryutsu 仲介の物件）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'title', '物件名', '改修', '2.2.363', NOW()),
  ('estate_athome', 'type_tag', '種別のタグ（土地・建築条件付き土地 など）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'price_text', '価格の表記（例「1,820万円」）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'land_area_text', '土地面積の表記（m² と坪）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'private_road_area', '私道負担面積', '改修', '2.2.363', NOW()),
  ('estate_athome', 'optimal_use', '最適用途（仲介の物件）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'ratio_text', '建ぺい率/容積率の表記（例「50%/80%」。分譲業者の物件は「-/-」が多い）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'address', '所在地（表示のまま。番地まである物件と町名までの物件がある。都道府県は書かれていない）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'access', '交通', '改修', '2.2.363', NOW()),
  ('estate_athome', 'tsubo_price_text', '坪単価の表記（仲介の物件だけ）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'rights', '権利（仲介の物件だけ）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'company', '掲載会社', '改修', '2.2.363', NOW()),
  ('estate_athome', 'new_mark', 'サイトの新着の印（ページに埋め込まれた情報。1＝新着）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'house_count', '区画数（分譲業者の物件）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'move_date', '引渡しの時期（分譲業者の物件）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'raw', 'その物件で読めた見出しと値の組すべて（JSON。列に無い項目が出てきたとき用）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'first_seen_at', '初めて取り込んだ日時（日本時間）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'last_seen_at', '最後に取り込んだ日時（日本時間）', '改修', '2.2.363', NOW()),
  ('estate_athome', 'last_seen_staff_id', '最後にこの物件を表示した社員（staff.id）', '改修', '2.2.363', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_listing：土地情報DB 物件（3サイト共通）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_listing', '土地情報DB 物件（3サイト共通）', 'common', '土地情報DB の層B（共通の表）。アットホーム・SUUMO・HOME''S の土地の物件を、検索・地図・突き合わせに使う項目だけ正規化して1サイトの1物件＝1行で持つ（v2.2.363。段階1はアットホームだけ）。site と site_listing_id で重複をまとめる。
書くのは ② features/estateDb/import.ts（request estate_import）。サイトの表（estate_athome など）と同じトランザクションで書き、変化は estate_listing_history に残す。数値への直し方は features/estateDb/normalize.ts。
⚠️ 社員が開いた一覧ページの物件しか集まらない。見えなくなった物件を「終了」とは決めない（要確認への切り替えは段階4）。', '改修', '2.2.363', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_listing' AND column_name NOT IN ('id', 'site', 'site_listing_id', 'url', 'title', 'property_type_raw', 'property_type', 'price_text', 'price_min', 'price_max', 'land_area_text', 'land_m2_min', 'land_m2_max', 'tsubo_price', 'coverage_ratio', 'floor_area_ratio', 'address_raw', 'pref', 'city', 'town', 'access', 'use_district', 'building_condition', 'transaction_type', 'rights', 'current_status', 'company', 'lat', 'lng', 'geo_source', 'property_group_id', 'status', 'first_seen_at', 'last_seen_at', 'last_seen_staff_id', 'updated_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_listing', 'id', '連番（estate_listing_history.listing_id が指す）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'site', 'サイト（athome アットホーム／suumo SUUMO／homes HOME''S）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'site_listing_id', 'サイトの物件番号', '改修', '2.2.363', NOW()),
  ('estate_listing', 'url', '詳細ページの URL（? 以降は除く）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'title', '物件名', '改修', '2.2.363', NOW()),
  ('estate_listing', 'property_type_raw', '種別（サイトの表記のまま）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'property_type', '共通の区分（land 土地／conditional 建築条件付き土地／subdivision 分譲／other その他）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'price_text', '価格の表記', '改修', '2.2.363', NOW()),
  ('estate_listing', 'price_min', '価格の下限（万円。価格未定は空）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'price_max', '価格の上限（万円。幅が無ければ下限と同じ）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'land_area_text', '土地面積の表記', '改修', '2.2.363', NOW()),
  ('estate_listing', 'land_m2_min', '土地面積の下限（m²。坪だけの表記は m² に直す）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'land_m2_max', '土地面積の上限（m²）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'tsubo_price', '坪単価（万円。表記のある物件だけ）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'coverage_ratio', '建ぺい率（%）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'floor_area_ratio', '容積率（%）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'address_raw', '所在地（表示のまま）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'pref', '都道府県（所在地に無いときは一覧ページの URL から）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'city', '市区町村（政令市は区まで、郡は町村まで）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'town', '町名（丁目・番地・かっこ書きは除く）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'access', '交通', '改修', '2.2.363', NOW()),
  ('estate_listing', 'use_district', '用途地域（表記のある物件だけ）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'building_condition', '建築条件（表記のある物件だけ）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'transaction_type', '取引態様（表記のある物件だけ）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'rights', '権利（表記のある物件だけ）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'current_status', '現況（表記のある物件だけ）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'company', '掲載会社', '改修', '2.2.363', NOW()),
  ('estate_listing', 'lat', '緯度（段階3で付ける）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'lng', '経度（段階3で付ける）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'geo_source', '経緯度の出どころ（none まだ無い／address 住所から推定／site サイトの値）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'property_group_id', '名寄せの単位（同じ土地が複数のサイトに出ているのをまとめる。段階4）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'status', '状態（active 掲載中／check 要確認／ended 終了）。取り込まれると active に戻る', '改修', '2.2.363', NOW()),
  ('estate_listing', 'first_seen_at', '初めて取り込んだ日時（日本時間）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'last_seen_at', '最後に取り込んだ日時（日本時間。変化が無くても更新する）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'last_seen_staff_id', '最後にこの物件を表示した社員（staff.id）', '改修', '2.2.363', NOW()),
  ('estate_listing', 'updated_at', '項目が最後に変わった日時（日本時間。新着・価格・項目の変化・再掲載のとき）', '改修', '2.2.363', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_listing_history：土地情報DB 物件の変化の履歴
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_listing_history', '土地情報DB 物件の変化の履歴', 'common', '土地情報DB の物件（estate_listing）の新着・値下げ・値上げ・再掲載・項目の変化を1行ずつ残す（v2.2.363）。毎回の閲覧は残さない（変化が無ければ estate_listing.last_seen_at を更新するだけ）。
書くのは ② features/estateDb/import.ts（request estate_import）。1回の取り込みで、再掲載・価格・項目の変化が重なれば1物件に複数行。', '改修', '2.2.363', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_listing_history' AND column_name NOT IN ('id', 'listing_id', 'change_type', 'price_before', 'price_after', 'before_json', 'after_json', 'staff_id', 'created_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_listing_history', 'id', '連番', '改修', '2.2.363', NOW()),
  ('estate_listing_history', 'listing_id', '物件（estate_listing.id）', '改修', '2.2.363', NOW()),
  ('estate_listing_history', 'change_type', '変化の種類（new 新着／price_down 値下げ／price_up 値上げ／relisted 再掲載／changed 価格以外の項目の変化）', '改修', '2.2.363', NOW()),
  ('estate_listing_history', 'price_before', '変わる前の価格の下限（万円。値下げ・値上げのとき）', '改修', '2.2.363', NOW()),
  ('estate_listing_history', 'price_after', '変わった後の価格の下限（万円。新着・値下げ・値上げ・再掲載のとき）', '改修', '2.2.363', NOW()),
  ('estate_listing_history', 'before_json', '変わる前の値（変わった項目だけ。JSON。列の名前は estate_listing と同じ）', '改修', '2.2.363', NOW()),
  ('estate_listing_history', 'after_json', '変わった後の値（変わった項目だけ。JSON）', '改修', '2.2.363', NOW()),
  ('estate_listing_history', 'staff_id', 'その変化が出たページを表示した社員（staff.id）', '改修', '2.2.363', NOW()),
  ('estate_listing_history', 'created_at', '記録した日時（日本時間）', '改修', '2.2.363', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_import_log：土地情報DB 取り込みの記録
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_import_log', '土地情報DB 取り込みの記録', 'common', '土地情報DB の拡張機能（estate-collector/）から届いた送信の記録。一覧ページ1枚分の送信＝1行（v2.2.363）。
書くのは ② features/estateDb/import.ts（request estate_import）。社員ごと・サイトごとの取り込みの状況の画面（段階2）で読む。
⚠️ 拡張機能は送れなかった送信を貯めて後で送り直すので、created_at はページを開いた時刻より遅いことがある。', '改修', '2.2.363', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_import_log' AND column_name NOT IN ('id', 'staff_id', 'site', 'page_url', 'item_count', 'new_count', 'updated_count', 'ext_version', 'parser_version', 'error', 'created_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_import_log', 'id', '連番', '改修', '2.2.363', NOW()),
  ('estate_import_log', 'staff_id', '送った社員（staff.id。ページを表示した人）', '改修', '2.2.363', NOW()),
  ('estate_import_log', 'site', 'サイト（athome アットホーム／suumo SUUMO／homes HOME''S）', '改修', '2.2.363', NOW()),
  ('estate_import_log', 'page_url', '一覧ページの URL', '改修', '2.2.363', NOW()),
  ('estate_import_log', 'item_count', '取り込んだ件数（形の合わない物件は数えない）', '改修', '2.2.363', NOW()),
  ('estate_import_log', 'new_count', 'そのうち新着の件数', '改修', '2.2.363', NOW()),
  ('estate_import_log', 'updated_count', 'そのうち更新（値下げ・項目の変化・再掲載）の件数', '改修', '2.2.363', NOW()),
  ('estate_import_log', 'ext_version', '拡張機能の版（manifest.json の version）', '改修', '2.2.363', NOW()),
  ('estate_import_log', 'parser_version', '読み取りの版（例 athome-1。サイトの読み方を変えたら上がる）', '改修', '2.2.363', NOW()),
  ('estate_import_log', 'error', 'エラー（段階2の読み取りエラーの報告で使う。取り込みでは空）', '改修', '2.2.363', NOW()),
  ('estate_import_log', 'created_at', '受けた日時（日本時間）', '改修', '2.2.363', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
