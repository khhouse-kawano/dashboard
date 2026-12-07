/**
 * イベントカレンダーの見た目（v2.2.326。Calendar.tsx・CalendarHeader.tsx）。クラス名は cal_ で始める（共通の CSS を汚さない）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 色・枠・角丸は顧客DB（database/DatabaseOrder.tsx と rankingUi.tsx の rk_・databaseListStyle.ts の dbk_）と同じ値にする。
 *   枠 #e5e7eb・角丸 10px・見出しの背景 #f8fafc・見出しの文字 #4b5563 太字 11px・本文 #1f2937 12px・強調 #2563eb
 * ⚠️ 実績の4色（新規来場・有効新規・次アポ・管理客）は以前の色のまま（SearchBox.css の .response.* と同じ値）。
 * ⚠️ 全体表示は見出しの2行（日付・曜日）と店舗名の列を固定する。⚠️ 2行目の top は1行目の高さ（30px）に合わせる。
 * ⚠️ この文字列の中にバッククォートを書かないこと（テンプレートリテラルが閉じてビルドが壊れる）。
 * ─────────────────────────────────────────────
 */
export const CALENDAR_CSS = `
.cal_page { display: flex; flex-direction: column; min-width: 0; }
.cal_error { border: 1px solid #fecaca; background: #fef2f2; color: #b91c1c; border-radius: 10px; padding: 8px 12px; font-size: 12px; margin-bottom: 12px; }
.cal_loading { display: flex; justify-content: center; padding: 12px; }

/* 上の操作カード（月・表示の切り替え・店舗・反響集計） */
.cal_month { align-self: center; font-size: 15px; font-weight: 700; color: #1f2937; min-width: 104px; text-align: center; font-variant-numeric: tabular-nums; }
.cal_seg { display: inline-flex; margin: 4px; border: 1px solid #d1d5db; border-radius: 8px; overflow: hidden; height: 32px; background: #fff; }
.cal_seg button { border: 0; background: #fff; color: #4b5563; font-size: 12px; font-weight: 700; padding: 0 14px; cursor: pointer; }
.cal_seg button + button { border-left: 1px solid #d1d5db; }
.cal_seg button.is_on { background: #2563eb; color: #fff; }
.cal_kpis { display: inline-flex; gap: 6px; align-items: center; margin: 4px; flex-wrap: wrap; }
.cal_kpi { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 10px; border: 1px solid #e5e7eb; border-radius: 8px; background: #fff; font-size: 11px; color: #6b7280; }
.cal_kpi b { font-size: 14px; color: #1f2937; font-variant-numeric: tabular-nums; }
.cal_dot { width: 8px; height: 8px; border-radius: 999px; display: inline-block; }

/* 実績の4色（以前の色のまま） */
.cal_dot.register, .cal_count.register { background-color: #E57373; }
.cal_dot.new, .cal_count.new { background-color: #64B5F6; }
.cal_dot.appointment, .cal_count.appointment { background-color: #81C784; }
.cal_dot.listed, .cal_count.listed { background-color: #9E9E9E; }

/* カード（顧客DB の dbk_table_wrap と同じ枠） */
.cal_card { border: 1px solid #e5e7eb; border-radius: 10px; background: #fff; }
.cal_scroll { overflow: auto; max-height: calc(100vh - 210px); }

/* 店舗表示（月のカレンダー） */
.cal_grid { width: 100%; border-collapse: separate; border-spacing: 0; table-layout: fixed; font-size: 12px; color: #1f2937; }
.cal_grid_head { background: #f8fafc; color: #4b5563; font-weight: 700; font-size: 11px; text-align: center; padding: 8px 4px; border-bottom: 1px solid #e5e7eb; }
.cal_grid_head:first-child { border-top-left-radius: 10px; }
.cal_grid_head:last-child { border-top-right-radius: 10px; }
.cal_day { vertical-align: top; height: 128px; padding: 6px; border-right: 1px solid #eef2f7; border-bottom: 1px solid #eef2f7; cursor: pointer; position: relative; }
.cal_day:last-child { border-right: 0; }
.cal_grid tbody tr:last-child .cal_day { border-bottom: 0; }
.cal_day:hover { background: #f8fafc; }
.cal_day.is_out { background: #fafbfc; cursor: default; }
.cal_day_top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
.cal_date { font-weight: 700; font-size: 12px; color: #1f2937; min-width: 22px; height: 22px; line-height: 22px; text-align: center; border-radius: 999px; font-variant-numeric: tabular-nums; }
.cal_date.is_today { background: #2563eb; color: #fff; }
.cal_more { font-size: 10px; color: #6b7280; }
.cal_events { display: flex; flex-direction: column; gap: 3px; }
.cal_event { font-size: 11px; line-height: 18px; padding: 0 6px; border-left: 3px solid #2563eb; border-radius: 4px; background: #eff6ff; color: #1e3a8a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cal_counts { position: absolute; right: 6px; bottom: 6px; display: flex; gap: 3px; }
.cal_count { min-width: 22px; height: 18px; line-height: 18px; padding: 0 4px; border-radius: 5px; color: #fff; font-size: 10px; font-weight: 700; text-align: center; font-variant-numeric: tabular-nums; }

/* 全体表示（店舗×日）。⚠️ 見出し2行と店舗名の列を固定 */
.cal_list { border-collapse: separate; border-spacing: 0; font-size: 12px; color: #1f2937; width: max-content; min-width: 100%; }
.cal_list th, .cal_list td { border-right: 1px solid #eef2f7; border-bottom: 1px solid #eef2f7; }
.cal_list thead th { position: sticky; background: #f8fafc; color: #4b5563; font-weight: 700; font-size: 11px; text-align: center; height: 30px; z-index: 3; }
.cal_list tr.cal_list_h1 > th { top: 0; }
.cal_list tr.cal_list_h2 > th { top: 30px; border-bottom: 1px solid #e5e7eb; }
.cal_list .cal_list_shop { position: sticky; left: 0; z-index: 2; min-width: 150px; width: 150px; background: #fff; font-weight: 700; padding: 0 10px; text-align: left; border-right: 1px solid #e5e7eb; white-space: nowrap; }
.cal_list thead th.cal_list_shop { z-index: 5; background: #f8fafc; color: #4b5563; font-size: 11px; }
.cal_list_day { min-width: 46px; width: 46px; }
.cal_list_day.is_today { color: #fff; background: #2563eb !important; }
.cal_sun { color: #dc2626 !important; }
.cal_sat { color: #2563eb !important; }
.cal_list_cell { position: relative; padding: 0; cursor: pointer; vertical-align: top; min-width: 46px; }
.cal_list_cell.cal_sun, .cal_list_cell.cal_sat { background: #fafbfc; }
.cal_list_cell:hover { background: #f1f5f9; }
.cal_list tbody tr:hover > .cal_list_shop { background: #f8fafc; }
.cal_bar { position: absolute; left: 0; width: 100%; height: 22px; line-height: 22px; background: #dbeafe; color: #1e3a8a; font-size: 11px; padding-left: 6px; white-space: nowrap; z-index: 1; }
.cal_bar.is_first { border-left: 3px solid #2563eb; border-radius: 4px 0 0 4px; font-weight: 700; z-index: 2; overflow: visible; }
.cal_list_empty { text-align: center; color: #6b7280; padding: 24px; }
/* v2.2.347 社内キャンペーンの行（探客イベントの下）。店舗のイベントと見分けるため橙 */
.cal_campaign_row > .cal_list_shop { color: #9a3412; }
.cal_bar.cal_bar_campaign { background: #ffedd5; color: #9a3412; }
.cal_bar.cal_bar_campaign.is_first { border-left-color: #ea580c; }
/* v2.2.348 イベントの一覧の「イベント内容」の列（アイコンつきの札・編集・ページへのリンク） */
.cal_contents_cell { min-width: 360px; }
.cal_contents_edit { min-width: 360px; }
.cal_contents_empty { font-size: 11px; color: #9ca3af; padding-top: 3px; }
.cal_contents_btn { border: 1px solid #d1d5db; background: #fff; color: #2563eb; border-radius: 6px; font-size: 11px; padding: 2px 8px; white-space: nowrap; cursor: pointer; }
.cal_contents_btn:hover { background: #eff6ff; }
.cal_contents_btn:focus-visible { outline: 2px solid #2563eb; outline-offset: 1px; }
.cal_contents_link { font-size: 11px; white-space: nowrap; padding-top: 3px; }
/* v2.2.354 その日のイベントのモーダルを広く（人数・詳細の列を戻したため。反響集計のモーダルは今のまま） */
.modal-dialog.cal_modal_wide { max-width: min(96vw, 1680px); }
/* v2.2.354 詳細の 🔍（メモか URL が入っていれば右上に青い点） */
.cal_note_btn { position: relative; border: none; background: none; color: #2563eb; padding: 2px 6px; cursor: pointer; }
.cal_note_btn:hover { color: #1d4ed8; }
.cal_note_btn:focus-visible { outline: 2px solid #2563eb; outline-offset: 1px; border-radius: 4px; }
.cal_note_dot { position: absolute; top: 0; right: 0; width: 6px; height: 6px; border-radius: 50%; background: #2563eb; }
.cal_add_hint { font-size: 11px; color: #9ca3af; text-align: center; }
/* v2.2.354 詳細の吹き出し（SearchBox.css の event_note）。⚠️ 見出しの中に置くので、見出しの「折り返さない・小さい文字」を打ち消し、欄を縦に並べる */
.cal_modal_table thead .event_note { white-space: normal; text-align: left; font-size: 12px; font-weight: 400; color: #1f2937; }
.cal_modal_table .event_note .event_textarea, .cal_modal_table .event_note .event_url { display: block; box-sizing: border-box; }

/* モーダル（その日のイベント・反響集計） */
.cal_modal_title { font-size: 14px; font-weight: 700; color: #1f2937; }
.cal_modal_note { font-size: 11px; color: #6b7280; margin-bottom: 8px; }
.cal_modal_table { margin-bottom: 0; font-size: 12px; color: #1f2937; }
.cal_modal_table thead th { background: #f8fafc; color: #4b5563; font-weight: 700; font-size: 11px; border-bottom: 1px solid #e5e7eb; white-space: nowrap; vertical-align: middle; }
.cal_modal_table td { border-color: #eef2f7; vertical-align: middle; }
.cal_modal_shop { font-weight: 700; }
.cal_num { text-align: right; font-variant-numeric: tabular-nums; }
.cal_pg { color: #6b7280; margin-left: 2px; }
.cal_link { color: #2563eb; cursor: pointer; white-space: nowrap; }
.cal_link.is_danger { color: #dc2626; }
.cal_add_row > td { background: #f8fafc; }
`;
