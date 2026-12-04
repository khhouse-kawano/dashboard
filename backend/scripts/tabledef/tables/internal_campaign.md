---
table: internal_campaign
title: 社内キャンペーン
business: order
source: 改修
---
カレンダーの全体表示の「社内キャンペーン」の行（探客イベントの下。v2.2.347）。1キャンペーン＝1行。店舗は持たない（全店舗共通）。
登録・変更・削除は画面「カレンダー」（calendar/InternalCampaignModal.tsx → ② internal_campaign_save。features/calendarContents.ts）。読むのは ② calendar_month（その月にかかる行）と、イベント内容の入力候補（calendar_contents_suggest）。
⚠️ event_calendar に入れないのは、顧客DB のイベントの選択肢・集客イベントの集計などに混ざらないようにするため。
⚠️ 削除は行を消す。

## 列
- id: 連番（自動採番）
- start_date: 開始日
- end_date: 終了日
- title: キャンペーン名
- contents: 内容（プレゼントなど）。JSON の配列の文字列（event_calendar.contents と同じ形）。NULL は未入力
- created_by: 登録した人（staff.name）
- updated_by: 最後に直した人（staff.name）
- created_at: 登録日時
- updated_at: 更新日時
