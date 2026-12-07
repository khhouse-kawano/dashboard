/**
 * 反響MAP の部品（LeadMap.tsx・MapPhaseToggle.tsx）のスタイル（v2.2.352）。⚠️ クラス名は lm_ で始める（共通の CSS を汚さない）。
 * ⚠️ 色・文字・枠・角丸は業務の画面のベンチマーク（header/GoogleReview.tsx・teamSummary/teamSummaryStyle.ts）に合わせる：
 *   文字 #1f2937 / 補足 #6b7280、枠 #e5e7eb・角丸 10px、見出しの背景 #f8fafc、表の文字 12px・見出し 11px 太字。
 * ⚠️ useOnceStyle('lead-map', LEAD_MAP_CSS) で <head> に1回だけ入れる。⚠️ この文字列の中にバッククォートを書かないこと。
 */
export const LEAD_MAP_CSS = `
.lm_wrap { display: grid; gap: 14px; grid-template-columns: minmax(0, 1fr) 300px; align-items: stretch; }
@media (max-width: 991px) { .lm_wrap { grid-template-columns: minmax(0, 1fr); } }
.lm_card { position: relative; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 12px 14px; min-width: 0; }
.lm_head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; min-height: 24px; }
.lm_title { font-weight: 700; font-size: 13px; color: #1f2937; }
.lm_count { font-size: 12px; color: #1f2937; font-variant-numeric: tabular-nums; }
.lm_count b { font-size: 15px; }
.lm_note { font-size: 11px; color: #6b7280; }
.lm_canvas { position: relative; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; }
.lm_canvas.is_loading > div:first-child { opacity: .55; transition: opacity .2s; }
.lm_busy { position: absolute; top: 10px; left: 50%; transform: translateX(-50%); z-index: 5; background: #fff; border: 1px solid #e5e7eb;
           border-radius: 999px; padding: 4px 12px; box-shadow: 0 2px 8px rgba(15, 23, 42, .12); }
.lm_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 10px 12px; margin-bottom: 8px; }

/* エリア別集計。⚠️ 見出しを固定し、表だけがスクロールする */
.lm_area { display: flex; flex-direction: column; }
.lm_table_wrap { flex: 1 1 auto; border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; }
.lm_table { border-collapse: separate; border-spacing: 0; width: 100%; font-size: 12px; color: #1f2937; }
.lm_table th { position: sticky; top: 0; z-index: 1; background: #f8fafc; color: #4b5563; font-size: 11px; font-weight: 700;
               border-bottom: 1px solid #e5e7eb; padding: 7px 10px; text-align: left; white-space: nowrap; }
.lm_table th:last-child, .lm_table td:last-child { text-align: right; white-space: nowrap; }
.lm_table td { border-bottom: 1px solid #f1f5f9; padding: 6px 10px; font-variant-numeric: tabular-nums; }
/* ⚠️ エリア名は残りの幅だけを使い、入りきらなければ … にする（width: 100% と max-width: 0 の組。件数の列を切らない。v2.2.353） */
.lm_table td:first-child { width: 100%; max-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lm_table tr:hover > td { background: #f8fafc; }
.lm_bar { display: inline-block; height: 6px; border-radius: 3px; margin-right: 6px; vertical-align: middle; opacity: .75; }
.lm_empty { padding: 18px 10px; text-align: center; color: #6b7280; }
.lm_pager { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 8px; font-size: 11px; color: #6b7280; }
.lm_pager button { height: 26px; padding: 0 10px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; font-size: 12px; color: #374151; }
.lm_pager button:disabled { opacity: .4; }
.lm_pager button:not(:disabled):hover { border-color: #2563eb; color: #1d4ed8; }

/* 地図のピン（⚠️ 数千個を出すので、Google の PinElement ではなく軽い丸にした） */
.lm_dot { width: 12px; height: 12px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 0 1px rgba(15, 23, 42, .35); }

/* フェーズの切り替え（総反響・来場・契約）。⚠️ 丸の色は地図のピンと同じ */
.lm_phases { display: inline-flex; gap: 6px; flex-wrap: wrap; }
.lm_phase { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; border: 1px solid #d1d5db; border-radius: 999px;
            background: #fff; color: #374151; font-size: 12px; white-space: nowrap; }
.lm_phase i { font-size: 12px; }
.lm_phase:hover { border-color: var(--lm-c); color: var(--lm-c); }
.lm_phase.is_on { background: var(--lm-c); border-color: var(--lm-c); color: #fff; font-weight: 700; }
.lm_phase:focus-visible { outline: 2px solid #93c5fd; outline-offset: 1px; }
.lm_phase:disabled { opacity: .5; }
`;
