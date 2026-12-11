---
table: chat_term
title: AI チャットの知識：社内の用語
business: common
source: 改修
---
AI チャットが使う社内の用語と言い換え（事業・店舗・反響・起算など。v2.2.382）。1行が1語。
原稿は backend/scripts/chat/terms.md。原稿が正。

## 列
- id: 連番（流すたびに振り直す）
- name: 用語（重ならない）
- aliases: 言い換え（, 区切り）
- divisions: 関係する事業（空は全事業）
- description: 説明（非エンジニア向け）
- updated_version: 原稿から入れた版（frontend/src/utils/version.ts の newVersion）
- updated_at: 入れた日時
