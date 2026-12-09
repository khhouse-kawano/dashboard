---
table: estate_import_log
title: 土地情報DB 取り込みの記録
business: common
source: 改修
---
土地情報DB の拡張機能（estate-collector/）から届いた送信の記録。一覧ページ1枚分の送信＝1行（v2.2.363）。
書くのは ② features/estateDb/import.ts（request estate_import）。社員ごと・サイトごとの取り込みの状況の画面（段階2）で読む。
⚠️ 拡張機能は送れなかった送信を貯めて後で送り直すので、created_at はページを開いた時刻より遅いことがある。

## 列
- id: 連番
- staff_id: 送った社員（staff.id。ページを表示した人）
- site: サイト（athome アットホーム／suumo SUUMO／homes HOME'S）
- page_url: 一覧ページの URL
- item_count: 取り込んだ件数（形の合わない物件は数えない）
- new_count: そのうち新着の件数
- updated_count: そのうち更新（値下げ・項目の変化・再掲載）の件数
- ext_version: 拡張機能の版（manifest.json の version）
- parser_version: 読み取りの版（例 athome-1。サイトの読み方を変えたら上がる）
- error: エラー（段階2の読み取りエラーの報告で使う。取り込みでは空）
- created_at: 受けた日時（日本時間）
