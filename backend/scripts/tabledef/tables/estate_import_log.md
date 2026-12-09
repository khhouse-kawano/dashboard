---
table: estate_import_log
title: 土地情報DB 取り込みの記録
business: common
source: 改修
---
土地情報DB の拡張機能（estate-collector/）から届いた送信の記録。一覧ページ1枚分の送信＝1行（v2.2.363）。
書くのは ② features/estateDb/import.ts（request estate_import）と status.ts（request estate_report_error。読み取りエラーの行）。読むのはシステム管理の「土地情報の取り込み状況」（request estate_import_status。v2.2.364）。
⚠️ 拡張機能は送れなかった送信を貯めて後で送り直すので、created_at はページを開いた時刻より遅いことがある。

## 列
- id: 連番
- staff_id: 送った社員（staff.id。ページを表示した人）
- site: サイト（athome アットホーム／suumo SUUMO／homes HOME'S）
- page_url: 一覧ページの URL
- item_count: 取り込んだ件数（形の合わない物件は数えない）。読み取りエラーの行では読めた件数
- new_count: そのうち新着の件数
- updated_count: そのうち更新（値下げ・項目の変化・再掲載）の件数
- ext_version: 拡張機能の版（manifest.json の version）
- parser_version: 読み取りの版（例 athome-1。サイトの読み方を変えたら上がる）
- error: 読み取りエラーの内容（request estate_report_error。拡張機能が「一覧なのに0件」「必須の項目が半分以上取れない」ときに送る。同じページは1日1回。取り込みの行では空）
- created_at: 受けた日時（日本時間）
