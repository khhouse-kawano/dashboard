---
table: chat_screen
title: AI チャットの知識：開ける画面
business: common
source: 改修
---
AI チャットが開ける画面と、URL で渡せる条件（v2.2.382）。1行が1画面。
原稿は backend/scripts/chat/screens.md（左のメニュー・ヘッダーの画面・業務ガイド・各画面の URL の読み方から作った）。原稿が正。

## 列
- id: 連番（流すたびに振り直す）
- name: 画面の名前（重ならない。同じ名前の画面は事業かパスを括弧で付ける）
- aliases: 言い換え（, 区切り）
- path: 画面の URL のパス（1段）
- menu: メニューの見出し
- divisions: 開ける事業（空は全事業）
- authority: 見られる権限（空は全員）
- pc_only: 1 = PC だけ
- guide: 業務ガイドの記事のタイトル
- params: URL で渡せる条件（JSON 配列 [{key, meaning, example}]）。お客様の情報で探すキーは入れない
- note: 注意（URL から読まない画面など）
- description: 説明（非エンジニア向け）
- updated_version: 原稿から入れた版（frontend/src/utils/version.ts の newVersion）
- updated_at: 入れた日時
