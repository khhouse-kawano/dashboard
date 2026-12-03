-- =====================================================================
-- v2.2.336 ISカレンダー：表示している週の架電だけを読む（GET）・上の操作部分をカードに ＋ update_log ＋ 業務ガイド
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。
-- ⚠️ テーブルは変えない。⚠️ update_log の INSERT は1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.336', '2026-12-03', 'ISカレンダーを、表示している週の架電だけを読むようにして速くしました。週・担当者・日表示はアドレスに残るので、再読み込みや共有でも同じ表示で開きます。');

-- (append336: bk/guide336.sql)
-- ---------------------------------------------------------------
-- 業務ガイドの記事（1本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- order/screen-180.md：ISカレンダー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'ISカレンダー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('ISカレンダー', 'order', '画面の使い方', 'インサイドセールスの架電の記録を、週・日のカレンダーで見る（管理者・インサイドセールスだけ）。', '左のメニュー「ISカレンダー」（注文営業・管理者とインサイドセールスだけ）。インサイドセールスが架電した記録を、日付ごとのカードで見る画面です。

[[画面:ISカレンダー]]

## 上の操作
- **担当者**：「全員」か、インサイドセールスの担当者を選びます。全員のときは、カードの右に架電した人の名前が出ます
- **週・日**：1週間（月〜日）をまとめて見るか、1日だけを見るかを切り替えます
- **前・今日・次**：週（日表示のときは日）を前後に動かします。「今日」で今日を含む週に戻ります
- タイトルの右に、表示している期間と架電の件数が出ます

## カード
- 1枚が1回の架電です。時刻・店舗・アクション・お客様の名前・メモが出ます
- メモが長いときは、押すと全文が開きます（もう一度押すと閉じます）
- 1日の枚数が多いときは、下までスクロールすると続きが出ます

## 速さ（2026年12月から）
表示している週の架電だけを読み込むようになりました。週を変えたときだけ、その週を読み込みます（日表示で同じ週の中を動くときは読み込みません）。読み込み中はタイトルの右に印が出ます。

## 条件を残す・人に送る
週・日表示・担当者は、ブラウザの上のアドレス（URL）に入ります。再読み込みしても、アドレスを送った相手も、同じ週・担当者で開きます。今週・週表示・全員のときは何も付きません。

> 注意：対象の店舗は KH熊本店・KH八代店・JH熊本店・JH八代店・PGH霧島店です。店舗を増やすときは管理者に知らせてください。

## 関係する記事
- [[架電ステータスの設定]]
', 180, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
