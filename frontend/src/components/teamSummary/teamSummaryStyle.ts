/**
 * チームサマリー（v2.2.332）のスタイル。⚠️ クラス名は ts_ で始める（共通の CSS を汚さない）。
 * ⚠️ 色・文字・枠・角丸は業務の画面のベンチマーク（header/GoogleReview.tsx と、それを元にした競合サマリーなど）に合わせる：
 *   文字 #1f2937 / 補足 #6b7280、枠 #e5e7eb・角丸 10px、見出しの背景 #f8fafc、表の文字 12px・見出し 11px 太字。
 * ⚠️ 上の操作カードは顧客DB と同じクラス（rk_head・rk_bar・dbk_bar。saasControlStyle.ts）を使う。
 * ⚠️ この文字列の中にバッククォートを書かないこと。
 */
export const TS_CSS = `
/* ⚠️ v2.2.333 画面全体の枠（.content）は高さ 100vh・overflow hidden。上の部分は縮めず、ts_scroll だけが残りの高さでスクロールする */
.ts_page > .rk_head, .ts_page > .rk_bar, .ts_page > .ts_nav { flex-shrink: 0; }
.ts_nav { display: flex; gap: 6px; flex-wrap: wrap; margin: 8px 0 10px; }
.ts_nav button { height: 28px; padding: 0 12px; border: 1px solid #d1d5db; border-radius: 999px; background: #fff;
                 color: #374151; font-size: 12px; white-space: nowrap; }
.ts_nav button:hover { border-color: #2563eb; color: #1d4ed8; }
.ts_nav button.is_on { background: #2563eb; border-color: #2563eb; color: #fff; font-weight: 700; }
.ts_nav button:focus-visible { outline: 2px solid #93c5fd; outline-offset: 1px; }
.ts_scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding-bottom: 24px; }
.ts_grid { display: grid; gap: 14px; grid-template-columns: minmax(0, 1fr); }
.ts_grid2 { display: grid; gap: 14px; grid-template-columns: repeat(auto-fit, minmax(520px, 1fr)); }
.ts_card { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px 16px; min-width: 0; }
.ts_card_head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
.ts_card_title { font-weight: 700; font-size: 14px; color: #1f2937; }
.ts_note { font-size: 11px; color: #6b7280; }
.ts_badge { font-size: 10px; color: #475569; background: #f1f5f9; border-radius: 999px; padding: 2px 8px; white-space: nowrap; }
.ts_placeholder { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 18px; font-size: 12px; color: #6b7280;
                  background: #f8fafc; border: 1px dashed #e5e7eb; border-radius: 10px; }
/* v2.2.355 Meta 広告：店舗と広告セット名の突き合わせ */
.ts_meta_targets { display: block; margin-bottom: 6px; line-height: 1.6; }
.ts_error {font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 10px 12px; }

/* 表。⚠️ 見出しを固定し、表だけがスクロールする */
.ts_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; max-height: 520px; }
.ts_table { border-collapse: separate; border-spacing: 0; width: 100%; font-size: 12px; color: #1f2937; }
.ts_table th { position: sticky; top: 0; z-index: 2; background: #f8fafc; color: #4b5563; font-size: 11px; font-weight: 700;
               border-bottom: 1px solid #e5e7eb; padding: 7px 10px; white-space: nowrap; text-align: right; }
.ts_table th:first-child, .ts_table td:first-child { text-align: left; position: sticky; left: 0; z-index: 1; background: #fff; }
.ts_table th:first-child { z-index: 3; background: #f8fafc; }
.ts_table td { border-bottom: 1px solid #f1f5f9; padding: 6px 10px; text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.ts_table td:first-child { font-weight: 700; max-width: 260px; overflow: hidden; text-overflow: ellipsis; }
.ts_table tr:hover > td { background: #f8fafc; }
.ts_table tr.ts_total > td { background: #f1f5f9; font-weight: 700; border-bottom: 2px solid #e2e8f0; }
.ts_table td.ts_group { border-left: 2px solid #e5e7eb; }
.ts_table td.ts_zero { color: #cbd5e1; }
/* v2.2.348 昨対（販促媒体ごと）。数の下に小さく */
.ts_table .ts_last { display: block; font-size: 10px; font-weight: 500; color: #9ca3af; line-height: 1.2; }
/* v2.2.353 歩留まりの昨対の矢印（良い＝緑の上向き・悪い＝赤の下向き）。v2.2.354 来場・次アポにも。
   v2.2.355 塗りつぶしの SVG。⚠️ 面が大きいので文字の緑・赤（#16a34a・#dc2626）より一段淡い 500 の色にする（トンマナ） */
.ts_table .ts_trend { display: inline-flex; margin-left: 4px; line-height: 1; vertical-align: -1px; }
.ts_table .ts_trend svg { fill: currentColor; }
.ts_table .ts_trend.is_up { color: #22c55e; }
.ts_table .ts_trend.is_down { color: #ef4444; }
.ts_table tr.ts_best > td { background: #eff6ff; }
/* 並べ替えの見出し（v2.2.333）。⇅ は薄く、並べ替えている列は ▲▼ を青で */
.ts_sort { background: none; border: none; padding: 2px 4px; margin: -2px -4px; border-radius: 6px; font: inherit; color: inherit; cursor: pointer; white-space: nowrap; }
.ts_sort:hover { color: #1d4ed8; background: #eff6ff; }
.ts_sort:focus-visible { outline: 2px solid #93c5fd; outline-offset: 1px; }
.ts_sort.is_on { color: #1d4ed8; }
.ts_mark { font-size: 10px; margin-left: 3px; color: #cbd5e1; }
.ts_sort:hover .ts_mark { color: #93c5fd; }
.ts_sort.is_on .ts_mark { color: #2563eb; }
/* ⚠️ 合計の行は見出しのすぐ下に固定する（スクロールしても見える）。top は見出しの高さ */
.ts_table tr.ts_total > td { position: sticky; top: 31px; z-index: 1; }
.ts_table tr.ts_total > td:first-child { z-index: 2; }

/* ペルソナ：区切りごとの横棒（総反響の薄い棒に、来場・次アポ・契約を重ねる） */
.ts_filter { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; background: #f8fafc; border: 1px solid #e5e7eb;
             border-radius: 10px; padding: 10px 12px; margin-bottom: 12px; }
.ts_filter label { display: block; font-size: 11px; font-weight: 700; color: #6b7280; margin-bottom: 2px; }
.ts_filter select { border: 1px solid #d8dee6; border-radius: 8px; height: 32px; color: #1f2937; font-size: 12px; background: #fff; padding: 0 8px; min-width: 140px; }
.ts_filter select.is_on { border-color: #2563eb; background: #eff6ff; color: #1d4ed8; font-weight: 700; }
.ts_filter .ts_clear { height: 32px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; font-size: 12px; padding: 0 10px; color: #374151; }
.ts_bars { display: grid; grid-template-columns: 110px 1fr 64px; gap: 4px 10px; align-items: center; font-size: 11px; margin-bottom: 10px; }
.ts_bars .ts_band { color: #374151; font-weight: 700; white-space: nowrap; }
.ts_bars .ts_track { position: relative; height: 16px; background: #f8fafc; border-radius: 4px; overflow: hidden; }
.ts_bars .ts_seg { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 4px; }
.ts_bars .ts_rate { text-align: right; color: #1f2937; font-weight: 700; font-variant-numeric: tabular-nums; }
.ts_legend { display: flex; gap: 12px; flex-wrap: wrap; font-size: 11px; color: #4b5563; margin-bottom: 8px; }
.ts_legend i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; vertical-align: -1px; }
`;

/** グラフ・棒の色（⚠️ 青の濃淡で工程の深さを表す。達成率だけ橙） */
export const KPI_COLORS = { register: '#cbd5e1', interview: '#93c5fd', appointment: '#3b82f6', contract: '#1e3a8a', achievement: '#f59e0b' };
