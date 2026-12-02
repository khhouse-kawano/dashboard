---
table: last_click_medium
title: 反響媒体の選択肢
business: common
source: 改修
---
顧客情報の「反響媒体」の欄（顧客台帳の sales_promotion_name）の選択肢（v2.2.325 新規）。1媒体＝1行。
ホームページ反響の反響媒体が v2.2.325 からラストクリック媒体（Google広告・自然検索 など。② inquiryMedia/lastClick.ts）になったため、媒体マスタ（medium_list・medium_kaeru）とは別に持つ。
中身はラストクリック媒体と、今までの反響媒体の名前（注文は medium_list、建売は medium_kaeru から。ポータルなど）。
読むのは顧客情報の読み込み（② features/information/index.ts の lastClickMediumOf・① informationAction/information_order.php・information_spec.php）。画面は TableMedium.tsx。
⚠️ 表が無い・読めないときは、画面は今までどおり媒体マスタで選択肢を作る。
⚠️ 認知媒体（awareness_media）の選択肢はこの表ではなく媒体マスタから作る。

## 列
- no: 連番
- medium: 媒体名（顧客台帳の sales_promotion_name に入る値）。⚠️ 同じ名前は1行（注文・建売の両方で使うものは order_flag・spec_flag を両方 1）
- kind: 種類。ラストクリック（ホームページ反響の最後の流入元）／反響媒体（ポータルなど今までの名前）
- sort_key: 選択肢の並び（小さい順。ラストクリックが先、今までの反響媒体が後）
- order_flag: 注文の顧客情報で選べるか（1＝選べる）
- spec_flag: 建売の顧客情報で選べるか（1＝選べる）
