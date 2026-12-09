---
table: estate_patrol
title: 土地情報DB 巡回リスト
business: common
source: 改修
---
土地情報DB の拡張機能のポップアップに出す、社員が毎日開く一覧ページの一覧（v2.2.366）。社員が押したときだけ新しいタブで開く（拡張機能は自動で開いたり回ったりしない）。
読むのは ② features/estateDb/patrol.ts の estate_patrol_list（ログインした人。拡張機能と「土地情報の取り込み状況」の画面）。直すのは estate_patrol_save（Master だけ。画面 header/system/EstatePatrolList.tsx）。
「最後に取り込んだ日時」は持たない（estate_import_log の page_url がこの URL で始まる記録から、読むたびに出す）。

## 列
- id: 連番
- site: サイト（athome アットホーム／suumo SUUMO／homes HOME'S）。URL から ② が決める
- label: 表示名（ポップアップに出す名前）
- url: 一覧ページの URL（3サイトの土地の一覧の形だけ。https）
- sort: 並び順（小さい順）
- enabled: 拡張機能に出すか（1 出す／0 出さない）
- created_at: 作った日時（日本時間）
- updated_at: 最後に直した日時（日本時間）
- updated_staff_id: 最後に直した社員（staff.id。はじめの行は空）
