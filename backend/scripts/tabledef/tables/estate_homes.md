---
table: estate_homes
title: 土地情報DB HOME'Sの物件
business: common
source: 改修
---
土地情報DB の層A（ポータル別の表）。HOME'S の土地の一覧で読める項目を、サイトの表記のまま1物件＝1行で持つ（v2.2.364）。物件番号で重複をまとめる。
書くのは ② features/estateDb/（request estate_import）。社員が Chrome の拡張機能（estate-collector/）を入れて HOME'S の土地の一覧を開いたときに、そのページに表示されている物件だけが届く。
一覧の形は3つ：分譲の物件（価格・面積・会社名が上の表）、仲介の物件（価格・面積・坪単価・建ぺい率が下の表の1行。会社名は下の欄の（）の中）、PR 枠（価格・所在地・交通・面積だけ）。
⚠️ PR 枠で見た物件が既にあるときは、見た日時だけを更新して項目は上書きしない（項目が空になって「変化」と数えないため）。PR 枠だけで見た物件は is_pr = 1 で入り、通常の一覧で見ると 0 になる。
同じ物件を、正規化した値で estate_listing（site = homes）にも1行書く。

## 列
- id: 連番
- listing_no: HOME'S の物件番号（詳細ページの URL の b- の後ろの数字）
- id_kind: 物件番号の種類（BSale 仲介の物件／BKodate 分譲の物件。PR 枠だけで見た物件は空）
- url: 詳細ページの URL
- title: 物件名
- type_text: 種別（土地）
- is_bunjo: 分譲の物件（1）
- price_text: 価格の表記
- access: 交通（複数のときは「 / 」でつなぐ）
- address: 所在地（表示のまま。都道府県から書かれている）
- land_area_text: 土地面積の表記
- tsubo_text: 坪数と坪単価の表記（例「63.58坪（31.2万円）」。仲介の物件）
- ratio_text: 建ぺい率/容積率の表記（例「50% / 80%」。仲介の物件）
- use_district: 用途地域（分譲の物件）
- building_condition: 建築条件（有／無）
- current_status: 現況（更地 など。仲介の物件）
- transaction_type: 取引態様（分譲の物件）
- lots_text: 販売区画/総区画（分譲の物件）
- features: 主な特徴（キーワードを「、」でつないだもの）
- company: 掲載会社
- is_pr: PR 枠だけで見た物件（1）
- raw: その物件で読めた見出しと値の組すべて（JSON）
- first_seen_at: 初めて取り込んだ日時（日本時間）
- last_seen_at: 最後に取り込んだ日時（日本時間）
- last_seen_staff_id: 最後にこの物件を表示した社員（staff.id）
