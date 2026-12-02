---
table: master_data_kaeru_media_bk_20261201
title: 建売の顧客の反響媒体・認知媒体（埋め込み前の控え）
business: spec
source: 改修
---
v2.2.325 で今いる顧客の認知媒体を埋めたとき（2026-12-01_awareness_backfill_2.2.325.sql）の、流す前の値の控え。戻すときに使う（SQL の末尾の「戻し方」）。
⚠️ 埋め込みの SQL は、この表と反響媒体が同じ顧客だけを対象にする（2回流しても同じ結果にするため）。消すのは、戻す必要が無いと決まってから。

## 列
- id: 顧客の id（master_data_kaeru.id）
- sales_promotion_name: 流す前の反響媒体
- awareness_media: 流す前の認知媒体（流す前は空の顧客だけ控えるので、ふつうは空）
- saved_at: 控えた日時
