---
table: chat_metric
title: AI チャットの知識：指標の定義
business: common
source: 改修
---
AI チャット（DRAFT_chat。実装は次の版から）が使う、KPI・歩留まり・予算・広告費の定義（v2.2.382）。1行が1指標。
原稿は backend/scripts/chat/metrics.md、SQL は build-chat-sql.cjs が作る（原稿が正。流すたびに中身を入れ替える）。
⚠️ 数字は持たない。数字は logic の処理で出す。

## 列
- id: 連番（流すたびに振り直す）
- name: 指標の名前（重ならない）
- aliases: 言い換え（, 区切り）
- basis: 起算：actual 実績日 / inquiry 反響日 / both / none
- divisions: 事業（order,spec,used の , 区切り）
- formula: 率・単価の計算（分子 ÷ 分母）
- source: 数える元（表・列・条件）
- logic: 数字を出す処理（ファイル・関数）
- screens: 出ている画面のパス（, 区切り）
- caution: 注意・事業の違い・要確認
- description: 説明（非エンジニア向け）
- updated_version: 原稿から入れた版（frontend/src/utils/version.ts の newVersion）
- updated_at: 入れた日時
