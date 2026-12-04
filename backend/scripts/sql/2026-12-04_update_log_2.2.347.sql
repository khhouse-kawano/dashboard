-- =====================================================================
-- v2.2.347 カレンダー：イベント内容（プレゼント）の入力・社内キャンペーンの行 ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.347', '2026-12-04', 'カレンダーでイベントの内容（プレゼント）を入れられるようにしました（過去の内容から候補が出ます）。全体表示に「社内キャンペーン」の行を追加しました。');

-- (イベント内容。JSON の配列の文字列。例 ["Amazonギフトカード20,000円分","Refa"]。NULL＝未入力)
ALTER TABLE event_calendar
  ADD COLUMN IF NOT EXISTS contents TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NULL DEFAULT NULL
  COMMENT 'イベント内容（主にプレゼント）。JSON の配列の文字列（v2.2.347〜）。NULL は未入力';

-- (社内キャンペーン。カレンダーの全体表示の「社内キャンペーン」の行。⚠️ event_calendar とは分ける（イベントの選択肢・集計に混ぜないため）)
CREATE TABLE IF NOT EXISTS internal_campaign (
  id INT NOT NULL AUTO_INCREMENT COMMENT '連番（自動採番）',
  start_date DATE NOT NULL COMMENT '開始日',
  end_date DATE NOT NULL COMMENT '終了日',
  title VARCHAR(200) NOT NULL COMMENT 'キャンペーン名',
  contents TEXT NULL DEFAULT NULL COMMENT '内容。JSON の配列の文字列（event_calendar.contents と同じ形）',
  created_by VARCHAR(100) NOT NULL DEFAULT '' COMMENT '登録した人（staff.name）',
  updated_by VARCHAR(100) NOT NULL DEFAULT '' COMMENT '最後に直した人（staff.name）',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '登録日時',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新日時',
  PRIMARY KEY (id),
  KEY idx_ic_period (start_date, end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='社内キャンペーン（カレンダーの全体表示。v2.2.347）';

-- (過去のイベント内容。自社サイトのイベントページ・LP と突き合わせて入れる（2026-12-04。bk/crawl_*.cjs）。⚠️ id と title の両方で絞り、すでに内容がある行は書き換えない)
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 667 AND title = 'モデルハウス見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 668 AND title = 'モデルハウス見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 670 AND title = 'モデルハウス見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 729 AND title = 'モデルハウス見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 730 AND title = 'モデルハウス見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 803 AND title = 'モデルハウス見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 804 AND title = 'モデルハウス見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 838 AND title = 'モデルハウス見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 840 AND title = 'モデルハウス見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 917 AND title = 'モデルハウス見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 918 AND title = 'モデルハウス見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 955 AND title = 'モデルハウス見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 956 AND title = 'モデルハウス見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","今治タオル・檜ボールセット"]' WHERE id = 50 AND title = '自然調湿の家づくり' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","今治タオル・檜ボールセット"]' WHERE id = 98 AND title = '自然調湿の家づくり' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","今治タオル・檜ボールセット"]' WHERE id = 51 AND title = '無垢だから叶う 自然調湿の家づくり' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","アンパンマン映画招待券"]' WHERE id = 95 AND title = '「採光・調湿・太陽光」すべて自然の家 体感見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","アンパンマン映画招待券"]' WHERE id = 96 AND title = '「採光・調湿・太陽光」すべて自然の家 体感見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 130 AND title = '完成見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","今治タオル・檜ボールセット"]' WHERE id = 133 AND title = ' 自然素材の家で快適空間生活体感見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","今治タオル・檜ボールセット"]' WHERE id = 136 AND title = '自然素材の家で快適空間生活体感見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 199 AND title = '(7/23校了)見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 200 AND title = '(7/23校了)見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 201 AND title = '(7/23校了)見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 203 AND title = '(7/23校了)見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 204 AND title = '(7/30校了)見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 205 AND title = '(7/30校了)見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 221 AND title = 'モデルハウス見学会＆販売会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ヘラカブコネクション"]' WHERE id = 252 AND title = '(8/27校了)モデルハウス6棟同時見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ヘラカブコネクション"]' WHERE id = 253 AND title = '(9/3校了)モデルハウス6棟同時見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["1億円キャンペーン（100万円値引き）","ホテルで使えるギフト券（秋の味覚キャンペーン）"]' WHERE id = 290 AND title = '(9/23校了)1億円キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 317 AND title = '10/15校了　アイスワールドグランドオープン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 319 AND title = '10/15校了　アイスワールドグランドオープン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 339 AND title = '10/15校了　アイスワールドグランドオープン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 340 AND title = '10/15校了　アイスワールドグランドオープン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 341 AND title = '10/15校了　アイスワールドグランドオープン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 318 AND title = '10/28校了　ブラックフライデー' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 355 AND title = '10/28校了　ブラックフライデー' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 356 AND title = '10/28校了　ブラックフライデー' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 357 AND title = '10/28校了　ブラックフライデー' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 358 AND title = '10/28校了　ブラックフライデー' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 359 AND title = '10/28校了　ブラックフライデー' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 360 AND title = '10/28校了　ブラックフライデー' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 361 AND title = '10/28校了　ブラックフライデー' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 362 AND title = '10/28校了　ブラックフライデー' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 363 AND title = '10/28校了　ブラックフライデー' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 364 AND title = '10/28校了　ブラックフライデー' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 365 AND title = '10/28校了　ブラックフライデー' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 321 AND title = '10/25校了　モデルハウスグランドオープン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 329 AND title = '10/8校了 マイホーム応援キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 354 AND title = 'アイスワールドグランドオープン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 369 AND title = '11/12校了 ウインターマイホームフェア（オーナー感謝祭）' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","こども商品券10,000円分","ぷくぷくシール","補助金キャンペーン210万円"]' WHERE id = 370 AND title = '11/26校了 クリスマスマイホームフェア・のりものフェス' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","こども商品券10,000円分","ぷくぷくシール","補助金キャンペーン210万円"]' WHERE id = 409 AND title = '11/26校了 クリスマスマイホームフェア・のりものフェス' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 371 AND title = '11/5校了　土地探しフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 389 AND title = '11/5校了　土地探しフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 390 AND title = '11/5校了　土地探しフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 372 AND title = '11/19校了 土地探しフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 376 AND title = '11/12校了 ウインターマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 377 AND title = '11/12校了 ウインターマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 378 AND title = '11/12校了 ウインターマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 379 AND title = '11/12校了 ウインターマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 380 AND title = '11/12校了 ウインターマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 381 AND title = '11/12校了 ウインターマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 383 AND title = '11/12校了 ウインターマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 384 AND title = '11/12校了 ウインターマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 385 AND title = '11/12校了 ウインターマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 386 AND title = '11/12校了 ウインターマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 387 AND title = '11/12校了 ウインターマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","家づくり応援キャンペーン100万円"]' WHERE id = 388 AND title = '11/12校了 ウインターマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 391 AND title = '11/12校了　土地探しフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","こども商品券10,000円分","ぷくぷくシール","補助金キャンペーン210万円"]' WHERE id = 408 AND title = '12/3校了　クリスマスマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","こども商品券10,000円分","ぷくぷくシール","補助金キャンペーン210万円"]' WHERE id = 410 AND title = '12/3校了　クリスマスマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","こども商品券10,000円分","ぷくぷくシール","補助金キャンペーン210万円"]' WHERE id = 413 AND title = '12/3校了　クリスマスマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","こども商品券10,000円分","ぷくぷくシール","補助金キャンペーン210万円"]' WHERE id = 414 AND title = '12/3校了　クリスマスマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","こども商品券10,000円分","ぷくぷくシール","補助金キャンペーン210万円"]' WHERE id = 415 AND title = '12/3校了　クリスマスマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","こども商品券10,000円分","ぷくぷくシール","補助金キャンペーン210万円"]' WHERE id = 416 AND title = '12/3校了　クリスマスマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","こども商品券10,000円分","ぷくぷくシール","補助金キャンペーン210万円"]' WHERE id = 417 AND title = '12/3校了　クリスマスマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","こども商品券10,000円分","ぷくぷくシール","補助金キャンペーン210万円"]' WHERE id = 418 AND title = '12/3校了　クリスマスマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","こども商品券10,000円分","ぷくぷくシール","補助金キャンペーン210万円"]' WHERE id = 419 AND title = '12/3校了　クリスマスマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","こども商品券10,000円分","ぷくぷくシール","補助金キャンペーン210万円"]' WHERE id = 420 AND title = '12/3校了　クリスマスマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","こども商品券10,000円分","ぷくぷくシール","補助金キャンペーン210万円"]' WHERE id = 412 AND title = '12/3校了　クリスマスマイホームフェア　福岡様邸、野本様邸' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 422 AND title = '11/19校了　土地探しフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 423 AND title = '11/19校了　土地探しフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 427 AND title = '三股町_猿澤様邸' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 428 AND title = '下長飯町_桐野様邸' AND contents IS NULL;
UPDATE event_calendar SET contents = '["補助金キャンペーン210万円"]' WHERE id = 431 AND title = 'みらいエコ住宅補助金キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["補助金キャンペーン210万円"]' WHERE id = 432 AND title = 'みらいエコ住宅補助金キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["補助金キャンペーン210万円"]' WHERE id = 433 AND title = 'みらいエコ住宅補助金キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["補助金キャンペーン210万円"]' WHERE id = 434 AND title = 'みらいエコ住宅補助金キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["補助金キャンペーン210万円"]' WHERE id = 436 AND title = 'みらいエコ住宅補助金キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["補助金キャンペーン210万円"]' WHERE id = 437 AND title = 'みらいエコ住宅補助金キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["補助金キャンペーン210万円"]' WHERE id = 438 AND title = 'みらいエコ住宅補助金キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["補助金キャンペーン210万円"]' WHERE id = 439 AND title = 'みらいエコ住宅補助金キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["補助金キャンペーン210万円"]' WHERE id = 440 AND title = 'みらいエコ住宅補助金キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["補助金キャンペーン210万円"]' WHERE id = 441 AND title = 'みらいエコ住宅補助金キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["補助金キャンペーン210万円"]' WHERE id = 442 AND title = 'みらいエコ住宅補助金キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["補助金キャンペーン210万円"]' WHERE id = 443 AND title = 'みらいエコ住宅補助金キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["補助金キャンペーン210万円"]' WHERE id = 444 AND title = 'みらいエコ住宅補助金キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["補助金キャンペーン210万円"]' WHERE id = 445 AND title = 'みらいエコ住宅補助金キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード50,000円分"]' WHERE id = 475 AND title = '新春キャンペーン(仮)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード50,000円分"]' WHERE id = 476 AND title = '新春キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード50,000円分"]' WHERE id = 477 AND title = '新春キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード50,000円分"]' WHERE id = 478 AND title = '新春キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード50,000円分"]' WHERE id = 479 AND title = '新春キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード50,000円分"]' WHERE id = 480 AND title = '新春キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード50,000円分"]' WHERE id = 481 AND title = '新春キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード50,000円分"]' WHERE id = 482 AND title = '新春キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード50,000円分"]' WHERE id = 483 AND title = '新春キャンペーン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 494 AND title = '800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 495 AND title = '800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 497 AND title = '800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 498 AND title = '800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 499 AND title = '800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 500 AND title = '800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 501 AND title = '800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 502 AND title = '800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 503 AND title = '800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 504 AND title = '800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 505 AND title = '800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 506 AND title = '800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 507 AND title = '800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 681 AND title = '800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円"]' WHERE id = 496 AND title = '(1/14校了)800棟記念' AND contents IS NULL;
UPDATE event_calendar SET contents = '["QUOカード20,000円分"]' WHERE id = 634 AND title = '住まいる博覧会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円","ぷくぷくシール","つかみ取り","ミニカー","アニア","アンパンマン"]' WHERE id = 636 AND title = '(2/4校了)バレンタインマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円","ぷくぷくシール","つかみ取り","ミニカー","アニア","アンパンマン"]' WHERE id = 637 AND title = '(2/4校了)バレンタインマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円","ぷくぷくシール","つかみ取り","ミニカー","アニア","アンパンマン"]' WHERE id = 638 AND title = 'バレンタインマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円","ぷくぷくシール","つかみ取り","ミニカー","アニア","アンパンマン"]' WHERE id = 639 AND title = 'バレンタインマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円","ぷくぷくシール","つかみ取り","ミニカー","アニア","アンパンマン"]' WHERE id = 640 AND title = 'バレンタインマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円","ぷくぷくシール","つかみ取り","ミニカー","アニア","アンパンマン"]' WHERE id = 641 AND title = 'バレンタインマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円","ぷくぷくシール","つかみ取り","ミニカー","アニア","アンパンマン"]' WHERE id = 642 AND title = 'バレンタインマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円","ぷくぷくシール","つかみ取り","ミニカー","アニア","アンパンマン"]' WHERE id = 643 AND title = 'バレンタインマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円","ぷくぷくシール","つかみ取り","ミニカー","アニア","アンパンマン"]' WHERE id = 644 AND title = 'バレンタインマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円","ぷくぷくシール","つかみ取り","ミニカー","アニア","アンパンマン"]' WHERE id = 645 AND title = 'バレンタインマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円","ぷくぷくシール","つかみ取り","ミニカー","アニア","アンパンマン"]' WHERE id = 646 AND title = 'バレンタインマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円","ぷくぷくシール","つかみ取り","ミニカー","アニア","アンパンマン"]' WHERE id = 647 AND title = 'バレンタインマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円","ぷくぷくシール","つかみ取り","ミニカー","アニア","アンパンマン"]' WHERE id = 648 AND title = 'バレンタインマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ガラポン抽選会","補助金キャンペーン210万円","ぷくぷくシール","つかみ取り","ミニカー","アニア","アンパンマン"]' WHERE id = 649 AND title = 'バレンタインマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 657 AND title = '【来場特典2万円分】資金相談会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 658 AND title = '【来場特典2万円分】資金相談会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 659 AND title = '月々3万円台からの平屋づくり' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 660 AND title = '月々3万円台からの平屋づくり' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 661 AND title = '【未公開物件多数!!】土地探しフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 662 AND title = '【未公開物件多数!!】土地探しフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 805 AND title = '月々３万円台からの平屋づくり' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 806 AND title = '月々３万円台からの平屋づくり' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 957 AND title = '月々３万円台からの平屋づくり' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 958 AND title = '月々３万円台からの平屋づくり' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 807 AND title = '土地探しフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 808 AND title = '土地探しフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 959 AND title = '土地探しフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 960 AND title = '土地探しフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 809 AND title = '【来場特典２万円分】資金相談会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 810 AND title = '【来場特典２万円分】資金相談会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 920 AND title = '省エネ×住宅性能フェア(175万円CP)※チラシ6/13' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 921 AND title = '省エネ×住宅性能フェア(175万円CP)※チラシ6/13' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 922 AND title = '省エネ×住宅性能フェア(175万円CP)※チラシ6/13' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 923 AND title = '省エネ×住宅性能フェア(175万円CP)※チラシ6/13' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 924 AND title = '省エネ×住宅性能フェア(175万円CP)※チラシ6/13' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 925 AND title = '省エネ×住宅性能フェア(175万円CP)※チラシ6/13' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 926 AND title = '省エネ×住宅性能フェア(175万円CP)※チラシ6/13' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 927 AND title = '省エネ×住宅性能フェア(175万円CP)※チラシ6/13' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 928 AND title = '省エネ×住宅性能フェア(175万円CP)※チラシ6/13' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 929 AND title = '省エネ×住宅性能フェア(175万円CP)※チラシ6/13' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 930 AND title = '省エネ×住宅性能フェア(175万円CP)※チラシ6/13' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 931 AND title = '省エネ×住宅性能フェア(175万円CP)※チラシ6/13' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 932 AND title = '省エネ×住宅性能フェア(175万円CP)※チラシ6/13' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 933 AND title = '省エネ×住宅性能フェア(175万円CP)※チラシ6/13' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ReFa","ガラポン抽選会","恐竜フィギュア","省エネキャンペーン175万円相当"]' WHERE id = 941 AND title = '省エネ×住宅性能フェア(175万円CP)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ブースチケット500円分"]' WHERE id = 970 AND title = '衣食住 パパママフェスタ' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","今治タオル・檜ボールセット"]' WHERE id = 1024 AND title = '涼夏体感見学会' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ゲームカード"]' WHERE id = 1054 AND title = 'シルバーウィークマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ゲームカード"]' WHERE id = 1055 AND title = 'シルバーウィークマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ゲームカード"]' WHERE id = 1056 AND title = 'シルバーウィークマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ゲームカード"]' WHERE id = 1057 AND title = 'シルバーウィークマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ゲームカード"]' WHERE id = 1058 AND title = 'シルバーウィークマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ゲームカード"]' WHERE id = 1059 AND title = 'シルバーウィークマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ゲームカード"]' WHERE id = 1060 AND title = 'シルバーウィークマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ゲームカード"]' WHERE id = 1061 AND title = 'シルバーウィークマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ゲームカード"]' WHERE id = 1062 AND title = 'シルバーウィークマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ゲームカード"]' WHERE id = 1063 AND title = 'シルバーウィークマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ゲームカード"]' WHERE id = 1065 AND title = 'シルバーウィークマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ゲームカード"]' WHERE id = 1066 AND title = 'シルバーウィークマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ゲームカード"]' WHERE id = 1067 AND title = 'シルバーウィークマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 1078 AND title = 'モデルハウスグランドオープン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 1081 AND title = 'グランドオープン' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1146 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1147 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1148 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1149 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1150 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1151 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1152 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1153 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1154 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1155 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1156 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1157 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1158 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1159 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1160 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1168 AND title = 'ハロウィンマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1183 AND title = 'ブラックフライデーマイホームフェア(チラシ校了11/4)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1184 AND title = 'ブラックフライデーマイホームフェア(チラシ校了11/4)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1185 AND title = 'ブラックフライデーマイホームフェア(チラシ校了11/4)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1187 AND title = 'ブラックフライデーマイホームフェア(チラシ校了11/4)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1188 AND title = 'ブラックフライデーマイホームフェア(チラシ校了11/4)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1189 AND title = 'ブラックフライデーマイホームフェア(チラシ校了11/4)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1190 AND title = 'ブラックフライデーマイホームフェア(チラシ校了11/4)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1191 AND title = 'ブラックフライデーマイホームフェア(チラシ校了11/4)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1192 AND title = 'ブラックフライデーマイホームフェア(チラシ校了11/4)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1193 AND title = 'ブラックフライデーマイホームフェア(チラシ校了11/4)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1194 AND title = 'ブラックフライデーマイホームフェア(チラシ校了11/4)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1195 AND title = 'ブラックフライデーマイホームフェア(チラシ校了11/4)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1196 AND title = 'ブラックフライデーマイホームフェア(チラシ校了11/4)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1197 AND title = 'ブラックフライデーマイホームフェア(チラシ校了11/4)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1186 AND title = 'ブラックフライデーマイホームフェア(チラシ校了10/29)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アニア"]' WHERE id = 1205 AND title = 'ブラックフライデーマイホームフェア' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ブースチケット1,500円分","キッチンカー","マルシェ"]' WHERE id = 1228 AND title = 'あきいろフェス(チラシ校了11/11)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["ブースチケット1,500円分","キッチンカー","マルシェ"]' WHERE id = 1229 AND title = 'あきいろフェスinセンノオト' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1230 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1231 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1232 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1233 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1234 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1235 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1236 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1237 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1238 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1239 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1240 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1241 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1242 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1243 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1244 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分","ReFa","ガラポン抽選会","お菓子詰め放題","つかみ取り","スクイーズ","ミニカー","アンパンマン","アニア"]' WHERE id = 1252 AND title = 'クリスマスマイホームフェア(チラシ校了12/3)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 1257 AND title = '50代から考える新築建替え相談会(SNS)' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 1265 AND title = '歳末大感謝祭' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 1266 AND title = '歳末大感謝祭' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 1267 AND title = '歳末大感謝祭' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 1268 AND title = '歳末大感謝祭' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 1269 AND title = '歳末大感謝祭' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 1270 AND title = '歳末大感謝祭' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 1271 AND title = '歳末大感謝祭' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 1272 AND title = '歳末大感謝祭' AND contents IS NULL;
UPDATE event_calendar SET contents = '["Amazonギフトカード20,000円分"]' WHERE id = 1273 AND title = '歳末大感謝祭' AND contents IS NULL;

-- (テーブル定義書：event_calendar・internal_campaign)
-- ---------------------------------------------------------------
-- テーブル定義書（2 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.347）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- event_calendar：イベントカレンダー
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('event_calendar', 'イベントカレンダー', 'order', '集客イベント（見学会・フェアなど）の予定。1イベント＝1行。店舗ごとのイベントと、全社のイベント（shop = ''khg''）がある。
登録・変更は画面「イベントカレンダー」（calendar/Calendar.tsx。① handlers/calendar.php・calendar_add.php・calendar_change.php）。v2.2.299 からはフォーム作成（EventFormBuilder.tsx・② eventForm/admin.ts）でも全社のイベントを1行足す。
読むのはイベントカレンダー、フォーム作成（shop = ''khg'' AND flag = 1）、顧客DB・架電状況（全社のイベントの一覧）、集客イベントの集計（eventSummary.ts・eventBudget.ts。title で予算・反響と突き合わせる）。
⚠️ 削除は行を消さず flag = 0 にする。一覧は flag = 1 だけ読む。
⚠️ 社内キャンペーン（カレンダーの全体表示の行）はこの表に入れない（internal_campaign。v2.2.347）。
⚠️ 実績の人数は reserved_calendar に入る。この表の new・reserved・registered・next は使っていない（新しい行は 0）。', '改修', '2.2.347', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'event_calendar' AND column_name NOT IN ('id', 'startDate', 'endDate', 'category', 'title', 'shop', 'flag', 'new', 'reserved', 'registered', 'next', 'note', 'url', 'contents');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('event_calendar', 'id', '連番（reserved_calendar.event_id・event_form.calendar_id から指す）', '改修', '2.2.347', NOW()),
  ('event_calendar', 'startDate', '開始日', '改修', '2.2.347', NOW()),
  ('event_calendar', 'endDate', '終了日', '改修', '2.2.347', NOW()),
  ('event_calendar', 'category', '（推定）イベントの種類（event・event_even・openhouse・medium）。⚠️ 今の画面は空で登録する', '推論', '2.2.347', NOW()),
  ('event_calendar', 'title', 'イベント名（例「住まいるフェスティバル2026_出水阿久根」）。集客イベントの集計は予算の note・反響の名前とこの値の完全一致で結ぶ', '改修', '2.2.347', NOW()),
  ('event_calendar', 'shop', '店舗名（KH霧島店 など）。全社のイベントは khg。係（鹿児島1係 など）の行もある', '改修', '2.2.347', NOW()),
  ('event_calendar', 'flag', '1 = 表示、0 = 削除済み', '改修', '2.2.347', NOW()),
  ('event_calendar', 'new', '（推定）旧版の実績「有効新規数」。今は reserved_calendar に入るので使っていない', '推論', '2.2.347', NOW()),
  ('event_calendar', 'reserved', '（推定）旧版の実績「新規来場者」。今は使っていない', '推論', '2.2.347', NOW()),
  ('event_calendar', 'registered', '（推定）旧版の実績「管理客」。今は使っていない', '推論', '2.2.347', NOW()),
  ('event_calendar', 'next', '（推定）旧版の実績「次アポ数」。今は使っていない', '推論', '2.2.347', NOW()),
  ('event_calendar', 'note', 'メモ', '改修', '2.2.347', NOW()),
  ('event_calendar', 'url', 'イベントのページの URL。フォーム作成で作ったときは、空ならフォームの URL を入れる', '改修', '2.2.347', NOW()),
  ('event_calendar', 'contents', 'イベント内容（主にプレゼント。v2.2.347）。JSON の配列の文字列（例 ["Amazonギフトカード20,000円分","ReFa"]）。NULL は未入力。カレンダーの「イベント内容」で入れ、入力の候補（② calendar_contents_suggest）にも使う。過去のイベントは自社サイトのイベントページ・LP から入れた（v2.2.347）', '改修', '2.2.347', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
-- internal_campaign：社内キャンペーン
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('internal_campaign', '社内キャンペーン', 'order', 'カレンダーの全体表示の「社内キャンペーン」の行（探客イベントの下。v2.2.347）。1キャンペーン＝1行。店舗は持たない（全店舗共通）。
登録・変更・削除は画面「カレンダー」（calendar/InternalCampaignModal.tsx → ② internal_campaign_save。features/calendarContents.ts）。読むのは ② calendar_month（その月にかかる行）と、イベント内容の入力候補（calendar_contents_suggest）。
⚠️ event_calendar に入れないのは、顧客DB のイベントの選択肢・集客イベントの集計などに混ざらないようにするため。
⚠️ 削除は行を消す。', '改修', '2.2.347', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'internal_campaign' AND column_name NOT IN ('id', 'start_date', 'end_date', 'title', 'contents', 'created_by', 'updated_by', 'created_at', 'updated_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('internal_campaign', 'id', '連番（自動採番）', '改修', '2.2.347', NOW()),
  ('internal_campaign', 'start_date', '開始日', '改修', '2.2.347', NOW()),
  ('internal_campaign', 'end_date', '終了日', '改修', '2.2.347', NOW()),
  ('internal_campaign', 'title', 'キャンペーン名', '改修', '2.2.347', NOW()),
  ('internal_campaign', 'contents', '内容（プレゼントなど）。JSON の配列の文字列（event_calendar.contents と同じ形）。NULL は未入力', '改修', '2.2.347', NOW()),
  ('internal_campaign', 'created_by', '登録した人（staff.name）', '改修', '2.2.347', NOW()),
  ('internal_campaign', 'updated_by', '最後に直した人（staff.name）', '改修', '2.2.347', NOW()),
  ('internal_campaign', 'created_at', '登録日時', '改修', '2.2.347', NOW()),
  ('internal_campaign', 'updated_at', '更新日時', '改修', '2.2.347', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);

-- (業務ガイド：カレンダー)
-- ---------------------------------------------------------------
-- 業務ガイドの記事（1本）。backend/scripts/guide/build-guide-sql.cjs で作成
-- ⚠️ 先に guide_article / guide_history の表があること（2026-10-16_guide_article.sql）
-- ⚠️ 同じタイトルの記事は上書きする（⚠️ 手で直された記事でも開発側を優先）。⚠️ 直前の内容は guide_history に残す
-- ---------------------------------------------------------------
-- order/screen-080.md：カレンダー
INSERT INTO guide_history (article_id, title, section, summary, body, published, edited_by, edited_at)
  SELECT id, title, section, summary, body, published, updated_by, updated_at FROM guide_article WHERE title = 'カレンダー';
INSERT INTO guide_article (title, division, section, summary, body, sort, published, updated_by)
  VALUES ('カレンダー', 'order', '画面の使い方', '店舗のイベント予定と、イベントごとの来場の記録。', '左のメニュー「カレンダー」（PC のみ）。店舗ごとのイベント予定を登録します。

[[画面:カレンダー]]

## 画面の見方（2026年12月から）
- 開くと**全体表示**（店舗×日付の一覧）です。上の2行（日付・曜日）と左の店舗名は、動かしても残ります。土曜は青、日曜は赤、今日は青い印で出ます
- 上の枠で、月を「前の月」「次の月」「今月」で切り替えます。月を変えるたびに、その月のぶんだけ読み込みます
- 「全体表示」「店舗表示」で表示を切り替えます。店舗表示では、店舗を選ぶと月のカレンダーになり、その月の新規来場者・有効新規数・次アポ数・管理客の合計が上に出ます
- 出る店舗は、注文事業の報告対象の店舗です。先頭の「探客イベント」は全店舗共通の行です
- 全体表示では、探客イベントのすぐ下に「**社内キャンペーン**」の行があります（下の「社内キャンペーン」）

## イベントの登録と実績の入力
- 全体表示ではマスを、店舗表示では日付を押すと、その日のイベントの一覧が開きます
- いちばん下の「追加」の行に、タイトル・開始日・終了日・**イベント内容**を入れて「保存」を押します（下の「イベント内容」）
- 「全店舗へ展開」で、同じ予定を全店舗に入れられます
- 登録済みのイベントごとに、新規来場・有効新規・次アポ・管理客の人数を入力できます
- 「反響集計」では、入力した人数と、顧客情報から数えた実績（括弧内）を並べて見られます

## イベント内容（2026年12月から）
イベントで用意したプレゼントなどを、1つずつ入れておけます。例：「Amazonギフトカード20,000円分」「ReFa」「ガラポン抽選会」「お菓子詰め放題」
- 欄に入れて「**追加**」（か Enter）を押すと、欄の下に札で並びます。札の右の「**削除**」で外せます
- 欄に打つと、これまでに入れた内容から**候補**が出ます（よく使われたものが上）。押すと欄に入るので、「追加」を押してください。同じ書き方にそろえると、あとで探したり数えたりしやすくなります
- 登録済みのイベントは、一覧の右の虫めがね（詳細）を押すと、内容を直せます。足す・消すたびに、すぐ保存されます
- 入っている内容は、一覧のタイトルの下に札で出ます
- 保存するときに、全角の英数字は半角に、続いた空白は1つにそろえます（例「Ｒｅｆａ」→「Refa」）。同じものが2つにならないようにするためです
- これまでのイベントのうち、会社のサイトのイベントページ・LP と結びついたもの（約250件）には、ページに載っていたプレゼントを入れてあります（2026年12月）。「ギフトカード」はすべて「Amazonギフトカード」にそろえています。入っていないイベントや違うところがあれば、直してください

> 注意：イベントを登録するときの、総新規・有効新規・次アポ・管理客・詳細の欄は無くなりました。人数は、登録したあとにその行で入れてください。

## 社内キャンペーン（2026年12月から）
全店舗共通のキャンペーン（成約者向けのプレゼントなど）を登録する行です。店舗ごとの登録はありません。
- 全体表示の「社内キャンペーン」の行のマスを押すと、その月のキャンペーンの一覧が開きます
- 下の「追加」に、キャンペーン名・開始日・終了日・内容を入れて「保存」を押します。内容の入れ方は、イベント内容と同じです
- 一覧の「変更」で直し、「削除」で消せます
- 登録したキャンペーンは、行に橙色の帯で出ます

> 注意：社内キャンペーンは、顧客DB のイベントの選択肢や、集客イベントの集計には入りません。

> 注意：店舗表示のカレンダーで1日に5件以上イベントがあるときは、4件まで出て「ほか○件」と出ます。日付を押すと全部見られます。
', 80, 1, '開発（業務ガイド更新）')
  ON DUPLICATE KEY UPDATE division = VALUES(division), section = VALUES(section), summary = VALUES(summary),
    body = VALUES(body), sort = VALUES(sort), published = 1, updated_by = VALUES(updated_by);
