-- =====================================================================
-- v2.2.376 土地情報：販売中（active）／売却済み（ended）。巡回で一覧を最後まで見たら、出てこなかった物件を売却済みにする ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。② を上げる前に流す。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.376', '2026-12-10', '土地情報には販売中の物件だけを出すようにしました。拡張機能で一覧を最後のページまで続けて見ると、2回続けて出てこなかった物件は売却済みとして外れます。巡回の状況（最後まで見た日時）と、物件ごとの確認日も見られます。顧客の編集に、希望の学校区・建設予定地に合う土地を探す「土地検索」を足しました。土地情報では学校名から学校区を探せます。マーケティング用の消化予算の必要予算は、昨年の同じ時期の契約単価で出すようにしました。');

-- ---------------------------------------------------------------
-- 物件：最後に出てきた一覧・売却済みにした日時
-- ---------------------------------------------------------------
ALTER TABLE estate_listing
    ADD COLUMN IF NOT EXISTS last_list_key VARCHAR(255) NOT NULL DEFAULT '' COMMENT '最後に出てきた一覧（ページ番号・件数の指定を除いた URL。v2.2.376）' AFTER last_seen_staff_id,
    ADD COLUMN IF NOT EXISTS ended_at DATETIME NULL COMMENT '売却済みにした日時（日本時間。販売中に戻ったら空。v2.2.376）' AFTER last_list_key;
ALTER TABLE estate_listing ADD INDEX IF NOT EXISTS idx_estate_listing_list_key (site, last_list_key, status);

-- 要確認（check）は使わない（v2.2.376〜。販売中か売却済みの2つ）。今ある要確認は販売中に戻す（次の巡回で決まる）
SET SQL_SAFE_UPDATES = 0;
UPDATE estate_listing SET status = 'active' WHERE id > 0 AND status = 'check';
SET SQL_SAFE_UPDATES = 1;

-- ---------------------------------------------------------------
-- 取り込みの記録：一覧とページ番号
-- ---------------------------------------------------------------
ALTER TABLE estate_import_log
    ADD COLUMN IF NOT EXISTS list_key VARCHAR(255) NOT NULL DEFAULT '' COMMENT '一覧（ページ番号・件数の指定を除いた URL。v2.2.376）' AFTER page_url,
    ADD COLUMN IF NOT EXISTS page_no INT NOT NULL DEFAULT 1 COMMENT 'ページ番号（URL から。v2.2.376）' AFTER list_key,
    ADD COLUMN IF NOT EXISTS last_page INT NULL COMMENT '拡張機能が読んだ最後のページ番号（読めなければ空。v2.2.376）' AFTER page_no;
ALTER TABLE estate_import_log ADD INDEX IF NOT EXISTS idx_estate_import_log_list (site, list_key, created_at);

-- ---------------------------------------------------------------
-- 巡回：一覧を1ページ目から最後まで抜けなく見た回（② features/estateDb/crawl.ts）
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS estate_crawl (
    id           INT          NOT NULL AUTO_INCREMENT,
    site         VARCHAR(10)  NOT NULL COMMENT 'サイト（athome／suumo／homes）',
    list_key     VARCHAR(255) NOT NULL COMMENT '一覧（ページ番号・件数の指定を除いた URL）',
    pref         VARCHAR(10)  NOT NULL DEFAULT '' COMMENT '一覧の都道府県（URL から。分からなければ空）',
    pages        INT          NOT NULL COMMENT 'ページの数',
    items        INT          NOT NULL DEFAULT 0 COMMENT 'この回に出てきた物件の数',
    sold_count   INT          NOT NULL DEFAULT 0 COMMENT 'この回で売却済みにした物件の数',
    started_at   DATETIME     NOT NULL COMMENT '1ページ目を受けた日時（日本時間）',
    finished_at  DATETIME     NOT NULL COMMENT '最後のページを受けた日時（日本時間）',
    staff_id     INT          NULL     COMMENT '最後のページを送った社員（staff.id）',
    PRIMARY KEY (id),
    UNIQUE KEY uq_estate_crawl (site, list_key, started_at),
    KEY idx_estate_crawl_finished (finished_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='土地情報DB 巡回（一覧を最後まで見た回。v2.2.376）';

-- =====================================================================
-- 業務ガイドの記事（土地情報・土地情報DBの拡張機能・土地情報の取り込み状況）
-- =====================================================================
-- ---------------------------------------------------------------
-- 業務ガイドの記事（3本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- common/screen-277.md：土地情報
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '土地情報';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('土地情報', 'common', '画面の使い方', '拡張機能で集めたポータルの土地を、市区町村・学校区・価格・坪数などで絞って一覧と地図で探し、選んだ物件をまとめてポータルで開く画面（注文営業。2026年12月から）。', '左のメニューの見出し「土地情報」の「土地情報」（注文営業だけ）。社員が[[土地情報DBの拡張機能]]でアットホーム・SUUMO・HOME''S の土地の一覧を見たときに集まった物件を、条件で絞って一覧と地図で探す画面です。架電やご来社のお客様に、条件に合う土地をすぐ提案するときに使います。2026年12月に「土地情報DB」から名前を変え、一覧に出す項目を選べるようにし、選んだ物件をまとめて開くボタンと、価格で色を分けた地図を足しました。2026年12月10日から、物件に**小学校区・中学校区**が付き、学校区で絞れるようになりました。また、出すのは**販売中の物件だけ**になりました（売れた物件は自動で外れます）。

[[画面:土地情報]]

> 社員が見た一覧ページの物件だけが入ります。見ていないエリア・ページの物件は入りません。毎日ポータルの一覧を新着順で見ると、新しい物件がたまっていきます。

## 上のカード
- **販売中**：いま販売中の物件の数
- **今日の新着**：今日初めて取り込んだ物件の数
- **この7日の値下げ**：この7日のうちに価格が下がった物件の数
- カードを押すと、その条件で絞ります
- 「同じ土地をまとめる」が付いているときは、カードの数も土地の数です

## 絞り込み
- **サイト**：アットホーム・SUUMO・HOME''S
- **市区町村**：かっこの中は販売中の件数です
- **小学校区**・**中学校区**：市区町村を選ぶと、その市区町村の学校区が件数付きで出ます（市区町村を選ぶまでは選べません）。市区町村を変えると、学校区の選択は外れます。くわしくは下の「学校区」
- **区分**：土地・建築条件付・分譲地・その他
- **価格（万円）**・**坪数（坪）**：下限と上限を入れて「表示」を押します（Enter でも絞れます）
- **期間**：今日の新着・7日以内の新着・30日以内の新着・7日以内の値下げ・30日以内の値下げ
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
- 物件名の上の印：**新着**（直近7日に初めて取り込んだ）・**値下げ**・**値上げ**（直近7日）と、区分
- 物件名の下の「**確認 12/10**」は、最後にポータルの一覧でその物件を確かめた日です。2日以上前のものは薄い字になります（しばらく巡回していない一覧の物件です）
- 30件ずつ出します。一覧の下までスクロールすると続きが出ます
- 「履歴」を押すと、その物件の履歴（新着・値下げ・値上げ・再掲載・売却済み・項目の変化と、そのときに一覧を開いていた社員）が小さな画面で出ます。同じ土地のほかの掲載も上に出ます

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

## 販売中だけを出す（売却済みの物件）
この画面に出すのは**販売中の物件だけ**です。売れた物件（売却済み）は一覧にも地図にも出ません。
- 拡張機能で、ポータルの一覧を**1ページ目から最後のページまで続けて**見ると、その一覧を「最後まで見た」ことになります
- 最後まで見た巡回で**2回続けて**出てこなかった物件を「売却済み」にして、この画面から外します（1回だけでは外しません。巡回のあいだに物件の並びがずれて、見落とすことがあるためです）
- 売却済みの物件がまたポータルの一覧に出てくれば、販売中に戻ります（履歴に「再掲載」と出ます）
- 巡回していない一覧の物件は、販売中のまま残ります

> 注意：しばらく巡回していないエリアの物件は、実際には売れていても出ていることがあります。物件名の下の「確認」の日付と、上の「巡回の状況」で、いつ確かめたかを見てください。

## 巡回の状況
画面の上の「巡回の状況」を押すと、ポータルとエリアの一覧ごとに、次のことが出ます。
- **最後まで見た日時**・ページの数・出てきた物件の数・その回で売却済みにした数
- **途中の巡回**：いま巡回している一覧の、見終わったページの数と最後のページ（例 12／84 ページ）・最後に見た日時・社員
- 最後まで見てから36時間以上たった一覧（または、まだ一度も最後まで見ていない一覧）は**黄色**になります。毎日の巡回が止まっていないかを確かめるのに使います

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
-- common/screen-275.md：土地情報DBの拡張機能
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '土地情報DBの拡張機能';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('土地情報DBの拡張機能', 'common', '画面の使い方', 'アットホーム・SUUMO・HOME''S の土地の一覧を見るだけで、その物件を社内の土地情報DBに取り込む Chrome の拡張機能の入れ方と使い方（2026年12月から）。', '社員がふだんどおりポータルサイトの土地の一覧を見るだけで、表示されている物件を社内の土地情報DBに取り込む、Chrome の拡張機能「土地情報DB 取り込み」の説明です。集めた土地は、架電やご来社のお客様にすぐ提案できるように、Dashboard の[[土地情報]]の画面で、市区町村・価格・坪数などで絞って一覧と地図で探せます（2026年12月から）。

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
- 新着順で見ていて「取得済み」ばかりになったら、そこから先は取り込み済みです。新しい物件を集めるだけなら、毎日数ページ見るだけで足ります
- 売れた物件を見分けるには、一覧を**1ページ目から最後のページまで続けて**見ます（下の「最後のページまで見る」）
- アイコンの数字は、今日取り込んだ件数です。アイコンを押すと、サイト別の件数・最後のエラーが見られます

## 巡回リスト（2026年12月から）
アイコンを押すと、いちばん上に「巡回リスト」が出ます。毎日見てほしい一覧ページを、管理者が登録したものです。
- 名前を押すと、その一覧ページが新しいタブで開きます（自動では開きません。ページを送るのも人です）
- 名前の下に、その一覧をだれがいつ最後に取り込んだかが出ます。今日だれかが見ていれば「✓ 今日」と緑で出ます
- 今日まだ見られていない一覧から開くと、手分けして回れます
- 拡張機能を入れ替える必要があります（版 0.3.0 から。入れ替え方は管理者に聞いてください）

## 最後のページまで見る（2026年12月10日から）
拡張機能は、一覧の下のページ番号から最後のページを読み取って、一緒に送ります。同じ一覧を1ページ目から最後のページまで抜けなく見ると、その一覧を「最後まで見た」ことになり、続けて出てこなかった物件が「売却済み」になって[[土地情報]]の画面から外れます。
- 1ページ目から順に、ページを飛ばさずに最後のページまで見てください（途中のページが抜けると「最後まで見た」になりません）
- 並び順や絞り込みの条件を途中で変えると、別の一覧として数えます
- 最後まで見終わると、アイコンを押したときの「最後まで見た一覧」に、ページの数と売却済みにした件数が出ます
- 拡張機能を版 0.4.0 に入れ替える必要があります（入れ替え方は管理者に聞いてください。古い版のままでも、取り込みは今までどおりできます）

## アイコンの色と、困ったとき
- **緑の数字**：今日取り込んだ件数です
- **橙の数字**：送れずに貯まっているページの数です。アイコンを押して「最後のエラー」を見て、Dashboard にログインし直してから「送り直す」を押してください
- **赤い「!」**：読み取れなかったページがあります。アイコンを押して内容を見てください

> 注意：ポータルで「認証にご協力ください。」という画面が出たら、画面の案内に従ってパズル認証を済ませてください。拡張機能はこの画面を回避しません。短い時間に同じページを何度も開くと出やすくなります。

> 要確認：一覧なのに赤い「!」が続くときは、ポータルの画面が変わって読み取れなくなった可能性があります。システムの担当者に知らせてください（管理者は[[土地情報の取り込み状況]]でも見られます）。

> 要確認：ポータルの規約に合わせた使い方（見てよいページ・使い方の範囲）は、社内のルールに従ってください。集めた情報は社内の提案用で、外に出したり、ほかのサイトに載せたりはしません。

## 関係する記事
- [[土地情報]]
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
- 上のカードに、販売中の物件の数・今日の新着・この7日の値下げ・売却済みの物件の数・この7日の読み取りエラーが出ます（2026年12月10日から「要確認」は「売却済み」になりました）
- 「サイト別」の表にも、サイトごとの販売中・売却済みの数が出ます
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

-- =====================================================================
-- テーブル定義書（estate_listing・estate_import_log・estate_crawl・estate_listing_history）
-- =====================================================================
-- ---------------------------------------------------------------
-- テーブル定義書（4 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.376）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- estate_listing：土地情報DB 物件（3サイト共通）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_listing', '土地情報DB 物件（3サイト共通）', 'common', '土地情報DB の層B（共通の表）。アットホーム・SUUMO・HOME''S の土地の物件を、検索・地図・突き合わせに使う項目だけ正規化して1サイトの1物件＝1行で持つ（v2.2.363。段階1はアットホームだけ）。site と site_listing_id で重複をまとめる。
書くのは ② features/estateDb/import.ts（request estate_import）。サイトの表（estate_athome など）と同じトランザクションで書き、変化は estate_listing_history に残す。数値への直し方は features/estateDb/normalize.ts。
⚠️ 社員が開いた一覧ページの物件しか集まらない。見えなくなった物件を「終了」とは決めない（v2.2.366〜 しばらく見えない物件は ② features/estateDb/maintenance.ts が「要確認」にする）。
画面は「土地情報DB」（components/estateDb/EstateDb.tsx。v2.2.365）。② features/estateDb/list.ts の estate_list・estate_map_points・estate_price_history で読む。', '改修', '2.2.376', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_listing' AND column_name NOT IN ('id', 'site', 'site_listing_id', 'url', 'title', 'property_type_raw', 'property_type', 'price_text', 'price_min', 'price_max', 'land_area_text', 'land_m2_min', 'land_m2_max', 'tsubo_price', 'coverage_ratio', 'floor_area_ratio', 'address_raw', 'pref', 'city', 'town', 'access', 'use_district', 'building_condition', 'transaction_type', 'rights', 'current_status', 'company', 'lat', 'lng', 'geo_source', 'elementary_school', 'elementary_school_key', 'junior_high_school', 'junior_high_school_key', 'school_near_boundary', 'school_checked_at', 'property_group_id', 'status', 'first_seen_at', 'last_seen_at', 'last_seen_staff_id', 'last_list_key', 'ended_at', 'updated_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_listing', 'id', '連番（estate_listing_history.listing_id が指す）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'site', 'サイト（athome アットホーム／suumo SUUMO／homes HOME''S）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'site_listing_id', 'サイトの物件番号', '改修', '2.2.376', NOW()),
  ('estate_listing', 'url', '詳細ページの URL（? 以降は除く）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'title', '物件名', '改修', '2.2.376', NOW()),
  ('estate_listing', 'property_type_raw', '種別（サイトの表記のまま）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'property_type', '共通の区分（land 土地／conditional 建築条件付き土地／subdivision 分譲／other その他）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'price_text', '価格の表記', '改修', '2.2.376', NOW()),
  ('estate_listing', 'price_min', '価格の下限（万円。価格未定は空）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'price_max', '価格の上限（万円。幅が無ければ下限と同じ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'land_area_text', '土地面積の表記', '改修', '2.2.376', NOW()),
  ('estate_listing', 'land_m2_min', '土地面積の下限（m²。坪だけの表記は m² に直す）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'land_m2_max', '土地面積の上限（m²）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'tsubo_price', '坪単価（万円。表記のある物件だけ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'coverage_ratio', '建ぺい率（%）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'floor_area_ratio', '容積率（%）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'address_raw', '所在地（表示のまま）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'pref', '都道府県（所在地に無いときは一覧ページの URL から）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'city', '市区町村（政令市は区まで、郡は町村まで）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'town', '町名（丁目・番地・かっこ書きは除く）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'access', '交通', '改修', '2.2.376', NOW()),
  ('estate_listing', 'use_district', '用途地域（表記のある物件だけ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'building_condition', '建築条件（表記のある物件だけ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'transaction_type', '取引態様（表記のある物件だけ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'rights', '権利（表記のある物件だけ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'current_status', '現況（表記のある物件だけ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'company', '掲載会社', '改修', '2.2.376', NOW()),
  ('estate_listing', 'lat', '緯度（v2.2.365〜。② features/estateDb/geocode.ts が「都道府県＋市区町村＋町名」から国土地理院の住所検索で付ける。町名が空の物件には付けない）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'lng', '経度（lat と同じ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'geo_source', '経緯度の出どころ（none まだ無い／address 住所から推定＝町の中心／detail 丁目・番地から推定（v2.2.374〜）／site サイトの値）。取り込みで住所（都道府県・市区町村・町名）が変わると、address の経緯度は消して none に戻す（付け直す）。detail は所在地の表記が変わったら none に戻す。町の中心を付け終わったあと、所在地に丁目・番地の数字がある物件は ② geocode.ts が丁目・番地まで問い合わせ直し、町より細かく当たれば detail にする', '改修', '2.2.376', NOW()),
  ('estate_listing', 'elementary_school', '小学校区（学校名。v2.2.374〜）。② features/schoolDistrict/assign.ts が経緯度から付ける（区域は school_district）。分からない・データの無い市町村は空', '改修', '2.2.376', NOW()),
  ('estate_listing', 'elementary_school_key', '小学校区の鍵（school_district.district_key）。土地情報の画面の絞り込み（elementary）に使う', '改修', '2.2.376', NOW()),
  ('estate_listing', 'junior_high_school', '中学校区（学校名。v2.2.374〜）。小学校区と同じ', '改修', '2.2.376', NOW()),
  ('estate_listing', 'junior_high_school_key', '中学校区の鍵（school_district.district_key）。絞り込み（junior）に使う', '改修', '2.2.376', NOW()),
  ('estate_listing', 'school_near_boundary', '1＝学校区が確かでない（要確認）。点が学校区の境目の近く（町の中心は300m・丁目番地は150m以内にほかの学校区）か、同じ町で丁目・番地まで分かった物件の学校区が分かれている町の、町の中心で付けた物件', '改修', '2.2.376', NOW()),
  ('estate_listing', 'school_checked_at', '学校区を付けた日時（日本時間）。空ならまだ（経緯度・住所が変わったとき、区域を入れ直したときに空に戻る）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'property_group_id', '名寄せの単位（v2.2.366〜）。同じ土地が複数のサイトに出ているとき、まとめた中でいちばん小さい id（1件だけ・終了・町名が空なら空）。② features/estateDb/group.ts が、サイトが違い・同じ町・土地面積が±1%以内で、番地が同じ（番地が無ければ価格が±3%以内）の物件をまとめる。取り込みのあとその町を、1時間ごとに全体を付け直す', '改修', '2.2.376', NOW()),
  ('estate_listing', 'status', '状態（active 販売中／ended 売却済み。v2.2.376〜 check 要確認は使わない）。取り込まれると active に戻る（売却済みからは「再掲載」）。② features/estateDb/crawl.ts が、一覧を1ページ目から最後まで見た巡回（estate_crawl）で2回続けて出てこなかった物件（last_list_key がその一覧・last_seen_at が2回前の巡回の始まりより前）を ended にする。巡回していない一覧の物件は active のまま。土地情報の画面（estate_list・地図）は active だけを出す', '改修', '2.2.376', NOW()),
  ('estate_listing', 'first_seen_at', '初めて取り込んだ日時（日本時間）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'last_seen_at', '最後に取り込んだ日時（日本時間。変化が無くても更新する）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'last_seen_staff_id', '最後にこの物件を表示した社員（staff.id）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'last_list_key', '最後にこの物件が出てきた一覧（v2.2.376〜。一覧ページの URL からページ番号を除き、? の値を名前の順に並べたもの。例 www.athome.co.jp/tochi/kagoshima/list/?limit=50）。売却済みの判定はこの一覧の巡回で行う。v2.2.376 より前に取り込んだ物件は空（次に取り込まれるまで売却済みにならない）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'ended_at', '売却済みにした日時（日本時間。v2.2.376〜）。販売中に戻ると空', '改修', '2.2.376', NOW()),
  ('estate_listing', 'updated_at', '項目が最後に変わった日時（日本時間。新着・価格・項目の変化・再掲載のとき）', '改修', '2.2.376', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_import_log：土地情報DB 取り込みの記録
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_import_log', '土地情報DB 取り込みの記録', 'common', '土地情報DB の拡張機能（estate-collector/）から届いた送信の記録。一覧ページ1枚分の送信＝1行（v2.2.363）。
書くのは ② features/estateDb/import.ts（request estate_import）と status.ts（request estate_report_error。読み取りエラーの行）。読むのはシステム管理の「土地情報の取り込み状況」（request estate_import_status。v2.2.364）と、巡回の状況（request estate_crawl_status・巡回の終わりの判定。v2.2.376 crawl.ts）。
⚠️ 拡張機能は送れなかった送信を貯めて後で送り直すので、created_at はページを開いた時刻より遅いことがある。', '改修', '2.2.376', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_import_log' AND column_name NOT IN ('id', 'staff_id', 'site', 'page_url', 'list_key', 'page_no', 'last_page', 'item_count', 'new_count', 'updated_count', 'ext_version', 'parser_version', 'error', 'created_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_import_log', 'id', '連番', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'staff_id', '送った社員（staff.id。ページを表示した人）', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'site', 'サイト（athome アットホーム／suumo SUUMO／homes HOME''S）', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'page_url', '一覧ページの URL', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'list_key', '一覧（v2.2.376〜。page_url からページ番号を除いたもの。estate_listing.last_list_key と同じ形）。② crawl.ts が巡回の終わりを確かめるのに使う', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'page_no', 'ページ番号（v2.2.376〜。page_url から。アットホーム /pageN/、SUUMO・HOME''S ?page=N。無ければ 1）', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'last_page', '拡張機能がページ送りから読んだ最後のページ番号（v2.2.376〜。読めない・古い拡張機能は空）。page_no が last_page の送信を受けたとき、同じ社員の1ページ目から後に 1〜last_page がそろっていれば巡回の終わり（estate_crawl に1行）', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'item_count', '取り込んだ件数（形の合わない物件は数えない）。読み取りエラーの行では読めた件数', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'new_count', 'そのうち新着の件数', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'updated_count', 'そのうち更新（値下げ・項目の変化・再掲載）の件数', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'ext_version', '拡張機能の版（manifest.json の version）', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'parser_version', '読み取りの版（例 athome-1。サイトの読み方を変えたら上がる）', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'error', '読み取りエラーの内容（request estate_report_error。拡張機能が「一覧なのに0件」「必須の項目が半分以上取れない」ときに送る。同じページは1日1回。取り込みの行では空）', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'created_at', '受けた日時（日本時間）', '改修', '2.2.376', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_crawl：土地情報DB 巡回（一覧を最後まで見た回）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_crawl', '土地情報DB 巡回（一覧を最後まで見た回）', 'common', '土地情報DB の一覧（ポータル×一覧の URL）を、1ページ目から最後のページまで抜けなく見た回の記録（v2.2.376）。1回の巡回＝1行。
書くのは ② features/estateDb/crawl.ts（request estate_import で最後のページを受けたとき）。読むのは同じ crawl.ts（売却済みの判定・request estate_crawl_status＝土地情報の画面の「巡回の状況」）。
⚠️ 巡回の終わりは拡張機能の申告ではなく、estate_import_log で同じ社員の1ページ目から後に 1〜最後のページがそろっていることで決める。同じ1ページ目の回は1行だけ（最後のページを送り直しても増えない）。
⚠️ 売却済み：同じ一覧の新しい2回の巡回のうち古いほうの started_at より前にしか見ていない販売中の物件を ended にする（2回続けて出てこなかった物件）。', '改修', '2.2.376', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_crawl' AND column_name NOT IN ('id', 'site', 'list_key', 'pref', 'pages', 'items', 'sold_count', 'started_at', 'finished_at', 'staff_id');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_crawl', 'id', '連番', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'site', 'サイト（athome アットホーム／suumo SUUMO／homes HOME''S）', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'list_key', '一覧（一覧ページの URL からページ番号を除いたもの。estate_listing.last_list_key・estate_import_log.list_key と同じ形）', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'pref', '一覧の都道府県（URL のローマ字、SUUMO は ta の都道府県コードから。分からなければ空）', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'pages', 'ページの数（最後のページ番号）', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'items', 'この回に出てきた物件の数（その一覧が最後に出てきた一覧で、1ページ目のあとに確かめた物件）', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'sold_count', 'この回で売却済みにした物件の数', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'started_at', '1ページ目を受けた日時（日本時間）', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'finished_at', '最後のページを受けた日時（日本時間）', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'staff_id', '巡回した社員（staff.id）', '改修', '2.2.376', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_listing_history：土地情報DB 物件の変化の履歴
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_listing_history', '土地情報DB 物件の変化の履歴', 'common', '土地情報DB の物件（estate_listing）の新着・値下げ・値上げ・再掲載・項目の変化を1行ずつ残す（v2.2.363）。毎回の閲覧は残さない（変化が無ければ estate_listing.last_seen_at を更新するだけ）。
書くのは ② features/estateDb/import.ts（request estate_import）。1回の取り込みで、再掲載・価格・項目の変化が重なれば1物件に複数行。
v2.2.366〜v2.2.375 は ② features/estateDb/maintenance.ts が要確認に切り替えたときも changed で1行（before_json {"status":"active"}・after_json {"status":"check"}・staff_id は空。v2.2.376 でやめた）。v2.2.376〜 巡回で売却済みにしたときは sold で1行（before_json {"status":"active"}・after_json {"status":"ended"}・staff_id は空）。', '改修', '2.2.376', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_listing_history' AND column_name NOT IN ('id', 'listing_id', 'change_type', 'price_before', 'price_after', 'before_json', 'after_json', 'staff_id', 'created_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_listing_history', 'id', '連番', '改修', '2.2.376', NOW()),
  ('estate_listing_history', 'listing_id', '物件（estate_listing.id）', '改修', '2.2.376', NOW()),
  ('estate_listing_history', 'change_type', '変化の種類（new 新着／price_down 値下げ／price_up 値上げ／relisted 再掲載（v2.2.376〜 売却済みから販売中に戻ったときも）／changed 価格以外の項目の変化／sold 売却済み（v2.2.376〜。② crawl.ts が巡回で付ける。staff_id は空））', '改修', '2.2.376', NOW()),
  ('estate_listing_history', 'price_before', '変わる前の価格の下限（万円。値下げ・値上げのとき）', '改修', '2.2.376', NOW()),
  ('estate_listing_history', 'price_after', '変わった後の価格の下限（万円。新着・値下げ・値上げ・再掲載のとき）', '改修', '2.2.376', NOW()),
  ('estate_listing_history', 'before_json', '変わる前の値（変わった項目だけ。JSON。列の名前は estate_listing と同じ）', '改修', '2.2.376', NOW()),
  ('estate_listing_history', 'after_json', '変わった後の値（変わった項目だけ。JSON）', '改修', '2.2.376', NOW()),
  ('estate_listing_history', 'staff_id', 'その変化が出たページを表示した社員（staff.id）。② の処理（v2.2.376〜 巡回での売却済み。以前は要確認への切り替え）は空', '改修', '2.2.376', NOW()),
  ('estate_listing_history', 'created_at', '記録した日時（日本時間）', '改修', '2.2.376', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);

-- =====================================================================
-- v2.2.376 追加（2026-12-11）：業務ガイド4本（土地情報・拡張機能・マーケティング用・顧客情報の編集）とテーブル定義書（一覧の鍵から件数の指定を外した説明）
-- ⚠️ update_log の文は先頭の INSERT に入れてある（追加分を含む）
-- =====================================================================
-- ---------------------------------------------------------------
-- 業務ガイドの記事（4本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- common/screen-277.md：土地情報
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '土地情報';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('土地情報', 'common', '画面の使い方', '拡張機能で集めたポータルの土地を、市区町村・学校区・価格・坪数などで絞って一覧と地図で探し、選んだ物件をまとめてポータルで開く画面（注文営業。2026年12月から）。', '左のメニューの見出し「土地情報」の「土地情報」（注文営業だけ）。社員が[[土地情報DBの拡張機能]]でアットホーム・SUUMO・HOME''S の土地の一覧を見たときに集まった物件を、条件で絞って一覧と地図で探す画面です。架電やご来社のお客様に、条件に合う土地をすぐ提案するときに使います。2026年12月に「土地情報DB」から名前を変え、一覧に出す項目を選べるようにし、選んだ物件をまとめて開くボタンと、価格で色を分けた地図を足しました。2026年12月10日から、物件に**小学校区・中学校区**が付き、学校区で絞れるようになりました。また、出すのは**販売中の物件だけ**になりました（売れた物件は自動で外れます）。

[[画面:土地情報]]

> 社員が見た一覧ページの物件だけが入ります。見ていないエリア・ページの物件は入りません。毎日ポータルの一覧を新着順で見ると、新しい物件がたまっていきます。

## 上のカード
- **販売中**：いま販売中の物件の数
- **今日の新着**：今日初めて取り込んだ物件の数
- **この7日の値下げ**：この7日のうちに価格が下がった物件の数
- カードを押すと、その条件で絞ります
- 「同じ土地をまとめる」が付いているときは、カードの数も土地の数です

## 絞り込み
- **サイト**：アットホーム・SUUMO・HOME''S
- **市区町村**：かっこの中は販売中の件数です
- **学校区を探す**（2026年12月10日から）：学校の名前の一部（例「西谷山」）を入れると、九州全体から学校区の候補が出ます（小か中か・市町村・販売中の件数）。候補を押すと、その学校区で絞ります（市区町村の選択は外れます）。市区町村を選ばずに学校区で探せます
- **小学校区**・**中学校区**：市区町村を選ぶと、その市区町村の学校区が件数付きで出ます（市区町村を選ぶまでは選べません）。市区町村を変えると、学校区の選択は外れます。くわしくは下の「学校区」
- **区分**：土地・建築条件付・分譲地・その他
- **価格（万円）**・**坪数（坪）**：下限と上限を入れて「表示」を押します（Enter でも絞れます）
- **期間**：今日の新着・7日以内の新着・30日以内の新着・7日以内の値下げ・30日以内の値下げ
- **言葉**：物件名・所在地・掲載会社・交通・学校区に含まれる言葉（例 駅の名前・町の名前・学校の名前）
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
- 物件名の上の印：**新着**（直近7日に初めて取り込んだ）・**値下げ**・**値上げ**（直近7日）と、区分
- 物件名の下の「**確認 12/10**」は、最後にポータルの一覧でその物件を確かめた日です。2日以上前のものは薄い字になります（しばらく巡回していない一覧の物件です）
- 30件ずつ出します。一覧の下までスクロールすると続きが出ます
- 「履歴」を押すと、その物件の履歴（新着・値下げ・値上げ・再掲載・売却済み・項目の変化と、そのときに一覧を開いていた社員）が小さな画面で出ます。同じ土地のほかの掲載も上に出ます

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

## 販売中だけを出す（売却済みの物件）
この画面に出すのは**販売中の物件だけ**です。売れた物件（売却済み）は一覧にも地図にも出ません。
- 拡張機能で、ポータルの一覧を**1ページ目から最後のページまで続けて**見ると、その一覧を「最後まで見た」ことになります
- 最後まで見た巡回で**2回続けて**出てこなかった物件を「売却済み」にして、この画面から外します（1回だけでは外しません。巡回のあいだに物件の並びがずれて、見落とすことがあるためです）
- 売却済みの物件がまたポータルの一覧に出てくれば、販売中に戻ります（履歴に「再掲載」と出ます）
- 巡回していない一覧の物件は、販売中のまま残ります

> 注意：しばらく巡回していないエリアの物件は、実際には売れていても出ていることがあります。物件名の下の「確認」の日付と、上の「巡回の状況」で、いつ確かめたかを見てください。

## 巡回の状況
画面の上の「巡回の状況」を押すと、ポータルとエリアの一覧ごとに、次のことが出ます。
- **最後まで見た日時**・ページの数・出てきた物件の数・その回で売却済みにした数
- **途中の巡回**：いま巡回している一覧の、見終わったページの数と最後のページ（例 12／84 ページ）・最後に見た日時・社員
- 最後まで見てから36時間以上たった一覧（または、まだ一度も最後まで見ていない一覧）は**黄色**になります。毎日の巡回が止まっていないかを確かめるのに使います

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
-- common/screen-275.md：土地情報DBの拡張機能
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '土地情報DBの拡張機能';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('土地情報DBの拡張機能', 'common', '画面の使い方', 'アットホーム・SUUMO・HOME''S の土地の一覧を見るだけで、その物件を社内の土地情報DBに取り込む Chrome の拡張機能の入れ方と使い方（2026年12月から）。', '社員がふだんどおりポータルサイトの土地の一覧を見るだけで、表示されている物件を社内の土地情報DBに取り込む、Chrome の拡張機能「土地情報DB 取り込み」の説明です。集めた土地は、架電やご来社のお客様にすぐ提案できるように、Dashboard の[[土地情報]]の画面で、市区町村・価格・坪数などで絞って一覧と地図で探せます（2026年12月から）。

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
- 新着順で見ていて「取得済み」ばかりになったら、そこから先は取り込み済みです。新しい物件を集めるだけなら、毎日数ページ見るだけで足ります
- 売れた物件を見分けるには、一覧を**1ページ目から最後のページまで続けて**見ます（下の「最後のページまで見る」）
- アイコンの数字は、今日取り込んだ件数です。アイコンを押すと、サイト別の件数・最後のエラーが見られます

## 巡回リスト（2026年12月から）
アイコンを押すと、いちばん上に「巡回リスト」が出ます。毎日見てほしい一覧ページを、管理者が登録したものです。
- 名前を押すと、その一覧ページが新しいタブで開きます（自動では開きません。ページを送るのも人です）
- 名前の下に、その一覧をだれがいつ最後に取り込んだかが出ます。今日だれかが見ていれば「✓ 今日」と緑で出ます
- 今日まだ見られていない一覧から開くと、手分けして回れます
- 拡張機能を入れ替える必要があります（版 0.3.0 から。入れ替え方は管理者に聞いてください）

## 最後のページまで見る（2026年12月10日から）
拡張機能は、一覧の下のページ番号から最後のページを読み取って、一緒に送ります。同じ一覧を1ページ目から最後のページまで抜けなく見ると、その一覧を「最後まで見た」ことになり、続けて出てこなかった物件が「売却済み」になって[[土地情報]]の画面から外れます。
- 1ページ目から順に、ページを飛ばさずに最後のページまで見てください（途中のページが抜けると「最後まで見た」になりません）
- 並び順や絞り込みの条件を途中で変えると、別の一覧として数えます
- 最後まで見終わると、アイコンを押したときの「最後まで見た一覧」に、ページの数と売却済みにした件数が出ます
- 拡張機能を版 0.4.0 以上に入れ替える必要があります（入れ替え方は管理者に聞いてください。古い版のままでも、取り込みは今までどおりできます）
- 版 0.5.0（2026年12月10日から）は、ページの物件を送り終えたかどうかの印をページに付けます。自動の巡回が、送り終えたのを確かめてから次のページへ進むために使います。人が見るときの使い方は変わりません

## アイコンの色と、困ったとき
- **緑の数字**：今日取り込んだ件数です
- **橙の数字**：送れずに貯まっているページの数です。アイコンを押して「最後のエラー」を見て、Dashboard にログインし直してから「送り直す」を押してください
- **赤い「!」**：読み取れなかったページがあります。アイコンを押して内容を見てください

> 注意：ポータルで「認証にご協力ください。」という画面が出たら、画面の案内に従ってパズル認証を済ませてください。拡張機能はこの画面を回避しません。短い時間に同じページを何度も開くと出やすくなります。

> 要確認：一覧なのに赤い「!」が続くときは、ポータルの画面が変わって読み取れなくなった可能性があります。システムの担当者に知らせてください（管理者は[[土地情報の取り込み状況]]でも見られます）。

> 要確認：ポータルの規約に合わせた使い方（見てよいページ・使い方の範囲）は、社内のルールに従ってください。集めた情報は社内の提案用で、外に出したり、ほかのサイトに載せたりはしません。

## 関係する記事
- [[土地情報]]
- [[土地情報の取り込み状況]]
', 275, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- common/screen-116.md：マーケティング用（店舗の4象限）
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'マーケティング用（店舗の4象限）';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('マーケティング用（店舗の4象限）', 'common', '画面の使い方', '店舗ごとの来場率（横）と目標達成率（縦）を4つのまとまりに分けて見る。まとまりごとに、総反響・来場・次アポ・契約・契約率・目標達成率の表が出る。表ごとの「消化予算」で、使った広告費・各単価・昨年の同じ時期の契約単価をもとにした必要な広告予算と過不足も見られる（Master のみ）。', '左のメニュー「数値管理」の「マーケティング用」（注文営業・建売営業。Master の権限の人だけ）。店舗ごとに「来場が足りているか」と「契約の目標に届いているか」を1つのグラフで見て、どこに手を打つかを決めるための画面です。

[[画面:マーケティング用]]

## 上の選択
- **事業部**：注文事業・建売分譲事業・全体（注文・建売）から選びます。はじめは注文事業です
- **期間**：開始月と終了月。はじめは**今の期の6月〜先月**です（例：12月に開けば6月〜11月。6月に開いたときは前の期の6月〜5月）。期をまたいで選べます
- 期間のはじめを先月までにしているのは、まだ来ていない月まで入れると、その月の予算だけが目標に入り、ほぼすべての店舗の目標達成率が低く出るためです
- **評価**：相対評価と絶対評価を切り替えます（下の「評価のしかた」）。はじめは相対評価です
- 事業部・期間を変えると、数字を読み直します（「データ取得中…」が出ます）。評価の切り替えは読み直さずにすぐ変わります
- 選んだ条件はブラウザのアドレスに残ります。再読み込みしても、アドレスを送った相手も、同じ条件で開きます

## グラフの見方（店舗評価マトリクス）
- グラフの名前は「店舗評価マトリクス」です
- **横軸は来場率**です。来場 ÷ 来場目標で出します
- **縦軸は目標達成率**です。契約実績 ÷ 予算で出します
- 点が1つの店舗で、点の上に店舗の名前が出ます。点にマウスを乗せると、来場・来場目標・契約実績・予算が出ます
- 点を押すと、下の表のその店舗の行へ移って、行が青くなります
- 点線が「基準」です。点線と同じ値は「上」に入れます

## 4つのまとまり
上から順に、手を打つ優先度が低い → 高い の4段階です。
- **1. 良好**（右上）：来場も目標達成率も基準以上。今のやり方を他の店舗へ広げます
- **2. 集客課題**（左上）：目標達成率は基準以上ですが、来場が基準未満。来場が増えれば伸びしろが大きい店舗です（反響・来場の打ち手）
- **3. 商談課題**（右下）：来場は基準以上ですが、目標達成率が基準未満。来場を契約にできていない店舗です（次アポ・商談の見直し）
- **4. 危険**（左下）：来場も目標達成率も基準未満。集客と商談の両方を優先して手当てします

上のカードに、まとまりごとの店舗の数が出ます。カードを押すと、そのまとまりの表へ移ります。

## 危険の店舗の危険度（高・中・低）
危険に入った店舗は、基準からどれだけ遠いかで、危険度を高・中・低の3つに分けます。
- **充足率**で分けます。充足率は「来場率が基準の何割か」と「目標達成率が基準の何割か」の平均です
- 例：基準が来場率80%・目標達成率60%で、来場率40%・目標達成率30%の店舗なら、どちらも基準の5割なので充足率は50%です
- **相対評価**：充足率が60%未満は「高」、60%以上80%未満は「中」、80%以上は「低」
- **絶対評価**：充足率が50%未満は「高」、50%以上70%未満は「中」、70%以上は「低」
- 絶対評価のほうが境目が低いのは、目標（100%）を基準にすると危険に入る店舗が多くなるため、「高」を本当に遠い店舗だけにするためです
- グラフの点は、危険度が高いほど濃い赤になります。上の「4. 危険」のカードに、高・中・低の店舗の数が出ます
- 危険の表では、店舗名の横に危険度の札が付き、「危険度」の列に充足率が出ます。はじめは危険度の高い順（充足率の低い順）に並びます

## 評価のしかた
- **相対評価**：全店舗の平均を基準にします。平均は、率が出る店舗の率をそのまま平均したものです（店舗の大きさで重みを付けません）。全店舗の中で良い・悪いを見るときに使います
- **絶対評価**：100%（目標どおり）を基準にします。目標に届いているかどうかだけで分けます
- いまの基準の値は、上のカード「基準」に出ます

## 来場目標
- 来場目標は「営業の人数 × 月4件」を、期間の月の数だけ足したものです
- 営業の人数は、在籍していて、全社報告用フォーマットに出す人のうち、課長を除いた人数です
- 例：4人の店舗で4か月なら、4人 × 4件 × 4か月 ＝ 64件
- 人数は月ごとに、その月の期（6月から翌年度）の登録で数えます。期をまたぐ期間でも、それぞれの月の期の人数を使います

> 要確認：来場目標がおかしいときは、左のメニュー「システム管理」の「スタッフ編集・追加」で、その年度の行の所属店舗・「全社報告に出す」・在籍かどうか・役職（課長は数えません）を確かめてください。

## まとまりごとの表
グラフの下に、まとまりごとに店舗の表が出ます。いちばん上の行は、そのまとまりの合計です。
- **総反響・来場・次アポ・契約**：件数の下の小さい％は、前の段からの歩留まりです（来場は総反響から、次アポは来場から）
- **来場率**：来場 ÷ 来場目標。下に来場目標が出ます
- **契約率**：契約 ÷ 来場
- **目標達成率**：契約実績 ÷ 予算。下に契約実績と予算が出ます
- 見出しを押すと並べ替えます。もう一度押すと逆の順です。はじめは目標達成率の高い順です（危険の表だけは危険度の高い順）
- **店舗名を押すと**、その店舗の[[チームサマリー（注文・建売）]]が、同じ期間で開きます（2026年12月から）。販促媒体ごとの歩留まりや昨対で、原因を探すときに使います
- 全体（注文・建売）を選んだときは、店舗の下に「注文・」「建売・」が付きます

来場目標か予算が0の店舗は、率が出ないので4つのまとまりに入れられません。その店舗は「判定できない」の表に出ます。

## 消化予算（表ごとの切り替え）
それぞれの表の上にある「**消化予算**」のスイッチを入れると、各店舗の行の下にもう1段が出ます（2026年12月から）。いま使っている広告費で、契約の目標に届くにはあといくら要るかを見るためのものです。
- スイッチは表ごとです。見たい表だけ入れられます。入れるたびに数字を読み直します
- 読み込んでいるあいだは下の段だけが点滅します。表の並べ替えや店舗の選択はそのままできます
- 期間や事業部を変えても、スイッチは入ったままで、新しい条件で読み直します

下の段に出るもの（上の段と同じ列の下に出ます）：
- **消化広告費**（店舗名の下）：期間の月に使った広告費の合計です。[[店舗別広告費]]と同じ広告費です
- **反響単価・来場単価・次アポ単価・契約単価**（総反響・来場・次アポ・契約の下）：消化広告費 ÷ それぞれの件数です。数字にマウスを乗せると、割った件数が出ます
- **基準（昨年）**（契約単価の下の小さい数字）：**昨年の同じ時期**の 消化広告費 ÷ 契約 です（2026年12月10日から）。2026年6月〜11月を見ているときは、2025年6月〜11月の契約単価です。これを「基準契約単価」と呼びます
- **必要予算**（契約率の下）：契約目標（目標達成率の下に出ている「予算」）× 基準契約単価です。昨年と同じ契約単価で目標の数だけ契約するには、広告費がいくら要るかを表します（2026年12月10日から。それまでは今の期間の契約単価で出していました）
- **過不足**（目標達成率の下）：消化広告費 − 必要予算です。足りないときは赤で「不足」、多いときは緑で「余剰」と出ます
- 合計の行の下の段は、その表の店舗の広告費と件数を足してから、同じ式で出します

> 注意：単価の件数は**反響日起算**です（期間に反響があったお客様のうち、その段まで進んだ人を数えます）。[[店舗別広告費]]の単価と同じ数え方なので、上の段の総反響・来場・次アポ・契約の数とは違うことがあります。

> 注意：期間の終わりのほうに反響があったお客様は、まだ契約まで進んでいないことが多いので、短い期間や最近の月だけで見ると今の期間の契約単価は高く出ます。必要予算は、契約が出そろった昨年の同じ時期の契約単価（基準）で出すので、この影響を受けにくくなっています。

> 要確認：昨年の同じ時期の契約が0件の店舗（新しい店舗など）は基準契約単価が出ないので、必要予算と過不足は「―」になります（マウスを乗せると理由が出ます）。今の期間の契約が0件の店舗は、契約単価が「―」になります。広告費が入っていない店舗は単価がすべて0円になります。広告費の登録を確かめてください。

## 数え方
- 総反響・来場・次アポ・契約は、[[4半期サマリー]]の「反響実績報告」と同じ数え方です。期間でまとめて数えるので、同じお客様を二重に数えません
- 契約実績と予算は、[[全社報告用フォーマット]]と同じ数え方です。契約済み・解約を契約日で数え、建売は仲介の契約も足します
- そのため、表の「契約」と「契約実績」の数が違うことがあります
- 率は小数点以下を切り捨てて出します（4半期サマリーと同じ）。まとまりへの分け方は、切り捨てる前の値で決めます
- 店舗は4半期サマリーの店舗と同じです（FH は出しません）
- 中古リノベは、契約を粗利で数えるため対象外です

> 注意：期間の途中の月は、まだ契約が入りきっていないので目標達成率が低く出ます。今月を含む期間で比べるときは気をつけてください。

> 要確認：予算が入っていない月は、目標達成率に入りません。予算の登録が遅れている店舗が「判定できない」に出ることがあります。

## 関係する記事
- [[全社報告用フォーマット]]
- [[4半期サマリー]]
- [[チームサマリー（注文・建売）]]
', 116, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
-- order/screen-020.md：顧客DB
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = '顧客DB';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('顧客DB', 'order', '画面の使い方', 'お客様の検索と、商談の日付・ステータス・ランクの入力。', '左のメニュー「顧客DB」。取り込んだお客様を探して、情報を直す画面です。お客様の名前を押すと、顧客情報の編集が開きます。

[[画面:顧客DB]]

## 画面の見方
- 上のグレーの枠に、絞り込みの欄が並んでいます。枠のいちばん右の青い「**新規登録**」で、お客様を新しく登録します
- 枠の下に件数・表示件数・ページ送りがあり、その右に「非表示リストへ移動（一覧へ戻る）」「架電状況集計」「キャンセル集計」「失注集計」「アンケート集計」のボタンがあります。キャンセル集計・失注集計のボタンの中の赤い札（「要回答 ○」）は、回答が必要な件数です（0件のときは出ません）
- 一覧の左端の「**編集**」を押すと、そのお客様の顧客情報の編集が開きます。顧客名は太字で出ます

## 絞り込み
- 店舗（選ぶと担当でも絞れます）
- 反響月・初回来場月（「未来場・来場キャンセル」も選べます）
- ランク・媒体・ステータス・架電状況（ステータスには「中長期管理」もあります。2026年12月から。[[失注したら]]）
- 氏名・電話・メール・住所・学校区（下の「学校区」）

## 表示の速さ・ページ
- 開いたときは、条件に合うお客様の**1ページ分**（表示件数の数）だけを読み込みます。条件・ページ・表示件数を変えるたびに、その分だけ読み込み直します。件数の右に「読み込み中…」と出ている間は、少し待ってください
- 条件や表示件数を変えると、1ページ目に戻ります
- 一覧を**横に動かしても**、左の「顧客情報編集・店舗・顧客名・担当営業」の4列は残ります

> 注意：サーバーの片方に届かないときは、自動で今までの読み込み方（全件を読み込む）に切り替わります。そのときは開くまでに時間がかかりますが、使い方は同じです。

## 条件を残す・人に送る
選んだ条件・ページ・表示件数は、ブラウザの上のアドレス（URL）にも入ります。
- 画面を読み込み直しても、同じ条件・同じページで開きます
- そのアドレスをコピーして送ると、受け取った人も同じ条件の一覧を開けます

## 商談・架電記録から検索
ページ送りの右の「**商談・架電記録**」の枠で、商談記録・架電記録に書いた内容からお客様を探せます（2026年11月から）。
- 枠の欄に言葉を入れて、「**商談・架電記録から検索**」を押すか Enter を押します。入力しただけでは探しません
- 上の絞り込み（店舗・ランク・ステータスなど）は**そのまま残り**、その中から、記録にその言葉があるお客様に絞り込みます
- 探している間は、一覧に「商談・架電内容」の列が増えます（担当営業とステータスの間）。当てはまった記録が「日付・架電か商談か（と、そのときの内容）・記録の文」の形で、新しい順に5件まで出ます。6件目からは「ほか ○ 件」とだけ出ます
- 言葉は**空白（全角・半角）で区切ると、5つまで並べられます**。枠の「**すべて含む**」「**いずれかを含む**」で合わせ方を選びます（初めは「すべて含む」）
  - すべて含む：そのお客様の記録のどこかに、すべての言葉があるお客様（1つの記録にそろっていなくても、架電記録と商談記録に分かれていても当たります）
  - いずれかを含む：どれか1つでも言葉があるお客様
- 記録の文は、探した言葉の前後だけが出ます。文の中の探した言葉は、どれも**黄色の太字**です。一覧に出る記録は、どれかの言葉を含む記録です
- 英字の大文字と小文字は区別しません
- 「**解除**」を押すと、記録での絞り込みをやめて、列も消えます。ほかの絞り込みは残ります
- 探した言葉と合わせ方もアドレス（URL）に入るので、読み込み直しても、送った相手も同じ一覧を開けます

> 注意：記録の全部から探すため、1回に数秒かかります。件数の右に「読み込み中…」と出ている間は待ってください。

> 注意：サーバーの片方に届かず、全件を読み込む方法に切り替わっているときは、この検索は使えません（枠に「この検索は今は使えません」と出ます）。

> 注意：検索がうまくいかなかったときは、枠に赤で「記録の検索に失敗しました（理由）」と出て、一覧は検索の前のまま残ります。もう一度「商談・架電記録から検索」を押すと探し直します。何度も出るときは、出ている理由を添えて管理者に知らせてください。

## SUUMO(ポータル反響)
媒体の欄の一番下にある「SUUMO(ポータル反響)」を選ぶと、SUUMO のサイトから届いた反響で取り込んだお客様だけが出ます（一般スタッフには出ません）。
- 反響一覧から取り込むときに、どのポータルサイトから来た反響かを記録しています（2026年11月から）。それより前に取り込んだお客様も、反響一覧の記録から付け直してあります
- ホームページのフォームで「SUUMO を見て」と答えたお客様は入りません
- 来場予約のあるお客様も入ります（以前は来場予約のないお客様だけでした）

> 注意：反響一覧を通さずに登録したお客様は入りません。

## 媒体の「ALLGRIT」
LINE（ALLGRIT）から来たお客様の媒体は、これまで「公式LINE」と「ALLGRIT」の2つの名前で入っていました。2026年11月30日から、画面ではどちらも「**ALLGRIT**」と出ます。
- 媒体の絞り込みで「ALLGRIT」を選ぶと、どちらの名前で入っているお客様も出ます
- 顧客情報の「反響媒体」も「ALLGRIT」が選ばれた状態で開きます。これまで「ALLGRIT」の名前で入っていたお客様は、反響媒体が「反響媒体を選択」（空欄）に見えていましたが、直りました
- 反響媒体を選び直して保存すると「ALLGRIT」で保存されます
- 反響一覧・反響MAP・広告費・反響推移などの画面でも「ALLGRIT」と出ます

## 名前の横の印
- **緑の点**：ギフト進呈の条件がそろっている（担当が決まっている・反響日がある・初回面談の記録がある・家族情報が入っている）
- **赤の点**：まだそろっていない
- **N**：Nexus に連携済み

## 担当営業の選び方
顧客情報の「担当営業」を押すと、一覧が開きます。
- はじめは、**担当店舗の営業**と「〇〇店 管理」だけが出ます
- 一番下の **他店舗の営業を表示** を押すと、注文営業の全店舗の営業が店舗ごとに出ます。上の欄で名前や店舗名で探せます
- 他店舗の営業を選んでも、**担当店舗は変わりません**。欄の右に「他店舗：〇〇店」と出ます
- 今の担当が一覧に無いとき（他店舗の営業・今年度の名簿にいない人）は、一番上に「現在の担当」として出ます

> 注意：「〇〇店 管理」を選ぶと、店舗管理に変える理由を入力する画面が出ます。

## SUUMO から届いた反響のとき
SUUMO のサイトから届いた反響で取り込んだお客様は、顧客情報の「反響媒体」の欄の下に赤い字で「成約時に【請負金額の5%】の課金が発生します。見積り時はご注意ください。」と出ます（2026年11月から）。
- 出るのは、上の「SUUMO(ポータル反響)」で絞り込んだときに出てくるお客様と同じです。反響媒体の欄で SUUMO を選んだだけのお客様や、ホームページのフォームで「SUUMO を見て」と答えたお客様には出ません
- 見積りを作るときは、この課金を忘れずに考えてください
- 注意書きが出ても、保存はそのままできます

## 閉じている欄（「編集」「閲覧」）
商談ステップ・架電状況・アンケートなどの欄は、はじめは閉じています。
- 閉じている欄は、上の数行が見えて、下へ向かって薄く消えています。開く前でも、だいたいの中身がわかります
- 左の **編集**（HP閲覧履歴は **閲覧**）を押すか、薄くなっている部分を押すと開きます
- 閉じるときは **×閉じる** を押します

> 注意：閉じているあいだに中のボタンを押しても、欄が開くだけでボタンは動きません。開いてから押してください。

## HP閲覧履歴
商談ステップのすぐ上の欄です。そのお客様が、反響を送ったブランドのサイトで**どのページを、いつ見たか**が出ます。
- 上に、訪問の回数・見たページの数・最後に見た日時が出ます
- 訪問（30分以上あくと別の訪問）ごとにまとまり、新しい訪問が上です。訪問の中は見た順に並びます
- ページの名前を押すと、そのページが別のタブで開きます
- 欄が出るのは、サイトのフォームから流入の情報つきで反響が来たお客様だけです

> 注意：記録が始まったのは 2026年10月21日 からです。それより前に見たページは出ません。また、出るのは反響を送ったサイト（ドメイン）の閲覧だけです。

> 要確認：お客様に閲覧履歴の話をそのまま伝えるかどうかは、社内のルールに従ってください。

## 上のボタン
- **キャンセル集計（要回答）**：来場予約日を過ぎても、初回面談もキャンセル理由も空のお客様
- **失注集計（要回答）**：失注理由などが抜けているお客様（[[失注したら]]）

> 注意：個人情報を削除したお客様は、キャンセル集計の件数・来場キャンセルリスト・メニューのキャンセルの件数・[[毎日の確認（要確認）]] の「来場日未入力」には入りません（2026年11月から）。

## 関係する記事
- [[来場予約が入ったら・来場したら]]
- [[契約したら（注文営業）]]
- [[ランク]]

## 認知媒体（2026年12月から）
顧客情報の「反響媒体」の下に「**認知媒体**」の欄があります。お客様が当社を知ったきっかけで、いくつでも入ります。
- 反響一覧から取り込むと入ります。ポータルの反響はポータルの名前（例 SUUMO）、ホームページの反響はフォームの「当社を知ったきっかけ」で選んだものです（[[反響一覧]]）
- 欄を押すと一覧が開きます。当てはまるものを押すたびに、選ぶ・外すが切り替わります。「閉じる」か右上の × で閉じ、いつもどおり「保存」を押してください
- 選んだものは、欄の中に札で並びます
- 一覧に無い呼び名（取り込んだときの古い呼び名など）は「いまの値」として一覧の最後に出るので、そこで外せます
- 面談でヒアリングできたら、直してください

> 注意：反響媒体（最初の接点・必須）とは別の欄です。反響媒体はこれまでどおり選んでください。

- 認知媒体の選択肢は、媒体の一覧（チラシ・SUUMO・Instagram など）と同じです

## 反響媒体の選択肢（2026年12月から）
ホームページの反響を取り込むと、反響媒体に「最後にどこから来て問い合わせたか」（Google広告・Yahoo!広告・Meta広告・自然検索・直接 など）が入るようになりました（[[反響一覧]]）。
- そのため、顧客情報の「反響媒体」の選択肢に、これらの名前が加わりました。SUUMO などのポータルや、これまでの名前（チラシ・紹介 など）もそのまま選べます
- 一覧に無い名前で入っているお客様は「（いまの値）」と出ます。選び直さなければ、そのまま保存されます

## これまでのお客様の認知媒体（2026年12月）
2026年12月に、これまでに取り込んだお客様にも認知媒体を入れました。
- ポータルの反響のお客様：反響媒体と同じ（例 SUUMO）
- ホームページの反響で、広告などから来た情報が残っているお客様：これまでの反響媒体（例 SNS広告・インターネット検索）を認知媒体に移し、反響媒体は「最後にどこから来たか」（例 Meta広告・Google広告）に直しました
- それ以外のお客様：反響媒体と同じ
- 「公式LINE」は「ALLGRIT」、「athome」は「アットホーム」のように、名前をそろえて入れています。反響媒体が空のお客様や、媒体ではない値（特典の名前など）のお客様は、認知媒体は空のままです

## 年齢（2026年12月から）
顧客情報の「生年月日」の横に、お客様の年齢が「**34歳(反響時32歳)**」のように出ます。お客様のペルソナを考えるときや、マーケティングの対象の年代を決めるときに使えます。
- **今の年齢**：生年月日が入っていれば、生年月日から数えます
- **反響時の年齢**：反響日の時点の年齢です。反響日が空のお客様は、今の年齢だけが出ます
- 生年月日が入っていないお客様でも、フォームやポータルサイトで年齢を入れていた人は、その年齢から出します。そのときの年齢に、反響してから何年たったかを足して今の年齢にしています
- どちらも分からないお客様には出ません
- 保存すると、生年月日から数えた今の年齢が残ります。生年月日を入れたら保存してください

年齢が入るところ
- ホームページのフォームで入力された年齢（2026年12月から。反響一覧から取り込むと顧客DBに入ります）
- HOME''S の反響の年齢（2026年12月から）
- これまでのお客様：2026年12月に、フォームの控え・HOME''S の反響・社内に届いた通知メールの年齢を、メールアドレスで突き合わせて入れました

> 注意：フォームなどの年齢は、お客様が自分で入れた数字です。「30代」のように幅のある入力は年齢として使っていません。

> 要確認：年齢は個人情報です。社外に出す資料には、お客様が分かる形で載せないでください。

## 予算と年収（2026年12月から）
顧客情報の「予算総額」と「年収」には、「2500～3000万円」のような幅のある答えも、そのまま入れられます。
- 数字だけを入れたとき（例「2750」「2,750万円」）は、今までどおり万円の数字として残ります。全角の数字も半角に直します
- 幅のある答えや「未定」などの文字は、入れたとおりに残ります。欄の後ろに「万円」と出ているので、「2500～3000」と入れれば「2500～3000万円」として残ります
- 月々支払予算・自己資金・家賃などのほかの金額の欄は、今までどおり数字だけです

予算と年収が入るところ
- タウンライフ・SUUMO の反響の予算、HOME''S の反響の予算と年収（2026年12月から。反響一覧から取り込むと顧客DBに入ります）
- 事前アンケートの総予算と年収：答えが届いたときに、同じメールアドレスの反響と顧客DBの、空いている欄に入ります
- これまでのお客様：2026年12月に、タウンライフ・SUUMO・HOME''S・事前アンケートの答えを、メールアドレスか電話番号で突き合わせて入れました（どの媒体から入ったお客様でも入ります）
- すでに予算・年収が入っているお客様は書き換えません。「0万円」は空とみなして入れています

> 注意：幅のある答えは、[[チームサマリー（注文・建売）]]や資金計画書では、まん中の値（「2500～3000万円」なら 2,750万円）として使います。

## 学校区（2026年12月から）
お客様が希望する小学校区・中学校区を、3つずつ入れられます。学校区でお客様を探すこともできます。

入れ方
- 顧客情報の編集の、「土地の予算」の右の「**学校区**」の欄にある「**学校区を入力**」を押します
- 小学校区・中学校区の欄が、第1希望から第3希望まで開きます。入れたら「**決定**」を押し、いつもどおり「保存」を押してください（「決定」だけでは保存されません）
- 「キャンセル」か右上の × で閉じると、開いてから入れた内容は消えます
- 入っている学校区は、ボタンの右に「小 ○○小学校・△△小学校 ／ 中 ○○中学校」のように出ます。何も入っていないときは「未入力」と出ます
- 欄を空にして保存すると、その学校区は消えます

探し方
- 上の絞り込みの「**学校区で検索**」（住所で検索の右）に、学校区の名前の一部を入れます。例：「中山」「川内北」
- 小学校区・中学校区の6つの欄の**どれか1つに**、入れた文字が含まれるお客様が出ます。空白は無視します
- 入れ終わって少し待つと、一覧が絞り込まれます
- ほかの条件と同じく、アドレス（URL）にも入ります

> 注意：これまでのお客様にも、学校区がすでに入っていることがあります（以前の顧客管理から移したもの）。そのお客様も、同じように探せて、直せます。

## 土地検索（2026年12月10日から）
お客様の希望の学校区や建設予定地に合う、販売中の土地を顧客情報の編集の中で探せます。土地は[[土地情報]]と同じものです。
- 希望の学校区（6つの欄のどれか）か「建設予定地」が入っているときだけ、下のボタンの**一番左**に「**土地検索**」が出ます
- 押すと、その時点で入っている内容で探し、下に土地の表が出て、表のところまで画面が動きます（保存する前の内容でも探せます）
- 学校区か建設予定地の**どれかに合う**土地が出ます。学校区と建設予定地の**両方に合う**土地が上に並びます
- 学校区は名前で当てます。「西小」は「西小学校」、「東中」は「東中学校」として探します。「○○市立」は付けても付けなくても同じです
- 同じ名前の学校はほかの市町村にもあるので、建設予定地に市町村（例「鹿児島市」）が入っていれば、学校区はその市町村の中だけで探します
- 建設予定地は「、」で区切ると、それぞれで探します（例「合志市、菊池郡大津町」）。番地の数字は使わず、町名までで探します。県だけのときは、その県の土地が出ます
- はじめは30件出ます。表を下までスクロールすると、続きの30件を読みます
- 表に出す項目は「表示する項目」で選べます（はじめは 物件・サイト・所在地・価格・坪数・坪単価・学校区）
- 物件名を押すと、ポータルのページが新しいタブで開きます。「閉じる」で表を閉じます
- 希望を直してもう一度「土地検索」を押すと、直した内容で探し直します

> 注意：学校区は物件の位置から推定した目安です。お客様にご案内する前に、市町村の教育委員会で正式な通学区域を確かめてください（くわしくは[[土地情報]]）。

## 個人情報削除
顧客情報の編集の上（お客様の名前の横）の「個人情報削除」を押すと、そのお客様の**氏名・ふりがな・電話番号・メールアドレス・住所**を「********」に置き換え、顧客DBから外します。
- 誰がいつ消したかは、そのお客様の変更履歴に残ります（消した値は残りません）
- 顧客DBの一覧にも、お客様の詳細にも出なくなります（詳細を開こうとすると「個人情報を削除済みのため開けません」と出ます）
- キャンセル集計・来場キャンセルリスト・「来場日未入力」にも出なくなります
- 集計の画面（店舗・担当別反響・反響推移・全社報告用フォーマットなど）の数には、そのまま入ります。数を押して出る一覧では「削除済み顧客」と出て、開けません

> 注意：元に戻せません。押すと確認が出るので、お客様の名前を確かめてから「OK」を押してください。

> 要確認：個人情報を消してよいか（お客様からの削除の依頼など）は、社内のルールに従ってください。
', 20, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);

-- ---------------------------------------------------------------
-- テーブル定義書（3 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.376）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- estate_listing：土地情報DB 物件（3サイト共通）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_listing', '土地情報DB 物件（3サイト共通）', 'common', '土地情報DB の層B（共通の表）。アットホーム・SUUMO・HOME''S の土地の物件を、検索・地図・突き合わせに使う項目だけ正規化して1サイトの1物件＝1行で持つ（v2.2.363。段階1はアットホームだけ）。site と site_listing_id で重複をまとめる。
書くのは ② features/estateDb/import.ts（request estate_import）。サイトの表（estate_athome など）と同じトランザクションで書き、変化は estate_listing_history に残す。数値への直し方は features/estateDb/normalize.ts。
⚠️ 社員が開いた一覧ページの物件しか集まらない。見えなくなった物件を「終了」とは決めない（v2.2.366〜 しばらく見えない物件は ② features/estateDb/maintenance.ts が「要確認」にする）。
画面は「土地情報DB」（components/estateDb/EstateDb.tsx。v2.2.365）。② features/estateDb/list.ts の estate_list・estate_map_points・estate_price_history で読む。', '改修', '2.2.376', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_listing' AND column_name NOT IN ('id', 'site', 'site_listing_id', 'url', 'title', 'property_type_raw', 'property_type', 'price_text', 'price_min', 'price_max', 'land_area_text', 'land_m2_min', 'land_m2_max', 'tsubo_price', 'coverage_ratio', 'floor_area_ratio', 'address_raw', 'pref', 'city', 'town', 'access', 'use_district', 'building_condition', 'transaction_type', 'rights', 'current_status', 'company', 'lat', 'lng', 'geo_source', 'elementary_school', 'elementary_school_key', 'junior_high_school', 'junior_high_school_key', 'school_near_boundary', 'school_checked_at', 'property_group_id', 'status', 'first_seen_at', 'last_seen_at', 'last_seen_staff_id', 'last_list_key', 'ended_at', 'updated_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_listing', 'id', '連番（estate_listing_history.listing_id が指す）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'site', 'サイト（athome アットホーム／suumo SUUMO／homes HOME''S）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'site_listing_id', 'サイトの物件番号', '改修', '2.2.376', NOW()),
  ('estate_listing', 'url', '詳細ページの URL（? 以降は除く）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'title', '物件名', '改修', '2.2.376', NOW()),
  ('estate_listing', 'property_type_raw', '種別（サイトの表記のまま）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'property_type', '共通の区分（land 土地／conditional 建築条件付き土地／subdivision 分譲／other その他）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'price_text', '価格の表記', '改修', '2.2.376', NOW()),
  ('estate_listing', 'price_min', '価格の下限（万円。価格未定は空）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'price_max', '価格の上限（万円。幅が無ければ下限と同じ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'land_area_text', '土地面積の表記', '改修', '2.2.376', NOW()),
  ('estate_listing', 'land_m2_min', '土地面積の下限（m²。坪だけの表記は m² に直す）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'land_m2_max', '土地面積の上限（m²）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'tsubo_price', '坪単価（万円。表記のある物件だけ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'coverage_ratio', '建ぺい率（%）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'floor_area_ratio', '容積率（%）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'address_raw', '所在地（表示のまま）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'pref', '都道府県（所在地に無いときは一覧ページの URL から）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'city', '市区町村（政令市は区まで、郡は町村まで）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'town', '町名（丁目・番地・かっこ書きは除く）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'access', '交通', '改修', '2.2.376', NOW()),
  ('estate_listing', 'use_district', '用途地域（表記のある物件だけ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'building_condition', '建築条件（表記のある物件だけ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'transaction_type', '取引態様（表記のある物件だけ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'rights', '権利（表記のある物件だけ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'current_status', '現況（表記のある物件だけ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'company', '掲載会社', '改修', '2.2.376', NOW()),
  ('estate_listing', 'lat', '緯度（v2.2.365〜。② features/estateDb/geocode.ts が「都道府県＋市区町村＋町名」から国土地理院の住所検索で付ける。町名が空の物件には付けない）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'lng', '経度（lat と同じ）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'geo_source', '経緯度の出どころ（none まだ無い／address 住所から推定＝町の中心／detail 丁目・番地から推定（v2.2.374〜）／site サイトの値）。取り込みで住所（都道府県・市区町村・町名）が変わると、address の経緯度は消して none に戻す（付け直す）。detail は所在地の表記が変わったら none に戻す。町の中心を付け終わったあと、所在地に丁目・番地の数字がある物件は ② geocode.ts が丁目・番地まで問い合わせ直し、町より細かく当たれば detail にする', '改修', '2.2.376', NOW()),
  ('estate_listing', 'elementary_school', '小学校区（学校名。v2.2.374〜）。② features/schoolDistrict/assign.ts が経緯度から付ける（区域は school_district）。分からない・データの無い市町村は空', '改修', '2.2.376', NOW()),
  ('estate_listing', 'elementary_school_key', '小学校区の鍵（school_district.district_key）。土地情報の画面の絞り込み（elementary）に使う', '改修', '2.2.376', NOW()),
  ('estate_listing', 'junior_high_school', '中学校区（学校名。v2.2.374〜）。小学校区と同じ', '改修', '2.2.376', NOW()),
  ('estate_listing', 'junior_high_school_key', '中学校区の鍵（school_district.district_key）。絞り込み（junior）に使う', '改修', '2.2.376', NOW()),
  ('estate_listing', 'school_near_boundary', '1＝学校区が確かでない（要確認）。点が学校区の境目の近く（町の中心は300m・丁目番地は150m以内にほかの学校区）か、同じ町で丁目・番地まで分かった物件の学校区が分かれている町の、町の中心で付けた物件', '改修', '2.2.376', NOW()),
  ('estate_listing', 'school_checked_at', '学校区を付けた日時（日本時間）。空ならまだ（経緯度・住所が変わったとき、区域を入れ直したときに空に戻る）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'property_group_id', '名寄せの単位（v2.2.366〜）。同じ土地が複数のサイトに出ているとき、まとめた中でいちばん小さい id（1件だけ・終了・町名が空なら空）。② features/estateDb/group.ts が、サイトが違い・同じ町・土地面積が±1%以内で、番地が同じ（番地が無ければ価格が±3%以内）の物件をまとめる。取り込みのあとその町を、1時間ごとに全体を付け直す', '改修', '2.2.376', NOW()),
  ('estate_listing', 'status', '状態（active 販売中／ended 売却済み。v2.2.376〜 check 要確認は使わない）。取り込まれると active に戻る（売却済みからは「再掲載」）。② features/estateDb/crawl.ts が、一覧を1ページ目から最後まで見た巡回（estate_crawl）で2回続けて出てこなかった物件（last_list_key がその一覧・last_seen_at が2回前の巡回の始まりより前）を ended にする。巡回していない一覧の物件は active のまま。土地情報の画面（estate_list・地図）は active だけを出す', '改修', '2.2.376', NOW()),
  ('estate_listing', 'first_seen_at', '初めて取り込んだ日時（日本時間）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'last_seen_at', '最後に取り込んだ日時（日本時間。変化が無くても更新する）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'last_seen_staff_id', '最後にこの物件を表示した社員（staff.id）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'last_list_key', '最後にこの物件が出てきた一覧（v2.2.376〜。一覧ページの URL からページ番号と1ページの件数の指定（SUUMO の pc・アットホームの limit）を除き、? の値を名前の順に並べたもの。例 www.athome.co.jp/tochi/kagoshima/list/）。売却済みの判定はこの一覧の巡回で行う。v2.2.376 より前に取り込んだ物件は空（次に取り込まれるまで売却済みにならない）', '改修', '2.2.376', NOW()),
  ('estate_listing', 'ended_at', '売却済みにした日時（日本時間。v2.2.376〜）。販売中に戻ると空', '改修', '2.2.376', NOW()),
  ('estate_listing', 'updated_at', '項目が最後に変わった日時（日本時間。新着・価格・項目の変化・再掲載のとき）', '改修', '2.2.376', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_import_log：土地情報DB 取り込みの記録
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_import_log', '土地情報DB 取り込みの記録', 'common', '土地情報DB の拡張機能（estate-collector/）から届いた送信の記録。一覧ページ1枚分の送信＝1行（v2.2.363）。
書くのは ② features/estateDb/import.ts（request estate_import）と status.ts（request estate_report_error。読み取りエラーの行）。読むのはシステム管理の「土地情報の取り込み状況」（request estate_import_status。v2.2.364）と、巡回の状況（request estate_crawl_status・巡回の終わりの判定。v2.2.376 crawl.ts）。
⚠️ 拡張機能は送れなかった送信を貯めて後で送り直すので、created_at はページを開いた時刻より遅いことがある。', '改修', '2.2.376', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_import_log' AND column_name NOT IN ('id', 'staff_id', 'site', 'page_url', 'list_key', 'page_no', 'last_page', 'item_count', 'new_count', 'updated_count', 'ext_version', 'parser_version', 'error', 'created_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_import_log', 'id', '連番', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'staff_id', '送った社員（staff.id。ページを表示した人）', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'site', 'サイト（athome アットホーム／suumo SUUMO／homes HOME''S）', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'page_url', '一覧ページの URL', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'list_key', '一覧（v2.2.376〜。page_url からページ番号と1ページの件数の指定（pc・limit）を除いたもの。estate_listing.last_list_key と同じ形）。② crawl.ts が巡回の終わりを確かめるのに使う', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'page_no', 'ページ番号（v2.2.376〜。page_url から。アットホーム /pageN/、SUUMO・HOME''S ?page=N。無ければ 1）', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'last_page', '拡張機能がページ送りから読んだ最後のページ番号（v2.2.376〜。読めない・古い拡張機能は空）。page_no が last_page の送信を受けたとき、同じ社員の1ページ目から後に 1〜last_page がそろっていれば巡回の終わり（estate_crawl に1行）', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'item_count', '取り込んだ件数（形の合わない物件は数えない）。読み取りエラーの行では読めた件数', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'new_count', 'そのうち新着の件数', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'updated_count', 'そのうち更新（値下げ・項目の変化・再掲載）の件数', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'ext_version', '拡張機能の版（manifest.json の version）', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'parser_version', '読み取りの版（例 athome-1。サイトの読み方を変えたら上がる）', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'error', '読み取りエラーの内容（request estate_report_error。拡張機能が「一覧なのに0件」「必須の項目が半分以上取れない」ときに送る。同じページは1日1回。取り込みの行では空）', '改修', '2.2.376', NOW()),
  ('estate_import_log', 'created_at', '受けた日時（日本時間）', '改修', '2.2.376', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- estate_crawl：土地情報DB 巡回（一覧を最後まで見た回）
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('estate_crawl', '土地情報DB 巡回（一覧を最後まで見た回）', 'common', '土地情報DB の一覧（ポータル×一覧の URL）を、1ページ目から最後のページまで抜けなく見た回の記録（v2.2.376）。1回の巡回＝1行。
書くのは ② features/estateDb/crawl.ts（request estate_import で最後のページを受けたとき）。読むのは同じ crawl.ts（売却済みの判定・request estate_crawl_status＝土地情報の画面の「巡回の状況」）。
⚠️ 巡回の終わりは拡張機能の申告ではなく、estate_import_log で同じ社員の1ページ目から後に 1〜最後のページがそろっていることで決める。同じ1ページ目の回は1行だけ（最後のページを送り直しても増えない）。
⚠️ 売却済み：同じ一覧の新しい2回の巡回のうち古いほうの started_at より前にしか見ていない販売中の物件を ended にする（2回続けて出てこなかった物件）。', '改修', '2.2.376', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'estate_crawl' AND column_name NOT IN ('id', 'site', 'list_key', 'pref', 'pages', 'items', 'sold_count', 'started_at', 'finished_at', 'staff_id');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('estate_crawl', 'id', '連番', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'site', 'サイト（athome アットホーム／suumo SUUMO／homes HOME''S）', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'list_key', '一覧（一覧ページの URL からページ番号と1ページの件数の指定（SUUMO の pc・アットホームの limit）を除いたもの。estate_listing.last_list_key・estate_import_log.list_key と同じ形）', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'pref', '一覧の都道府県（URL のローマ字、SUUMO は ta の都道府県コードから。分からなければ空）', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'pages', 'ページの数（最後のページ番号）', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'items', 'この回に出てきた物件の数（その一覧が最後に出てきた一覧で、1ページ目のあとに確かめた物件）', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'sold_count', 'この回で売却済みにした物件の数', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'started_at', '1ページ目を受けた日時（日本時間）', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'finished_at', '最後のページを受けた日時（日本時間）', '改修', '2.2.376', NOW()),
  ('estate_crawl', 'staff_id', '巡回した社員（staff.id）', '改修', '2.2.376', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);