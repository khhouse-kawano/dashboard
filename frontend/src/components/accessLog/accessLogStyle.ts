/**
 * アクセス記録（AccessLog.tsx）のスタイル（v2.2.355 で AccessLog.tsx から分けた。中身は同じ）。
 * ⚠️ クラス名は al_ で始める（共通の CSS を汚さない）。見た目は GoogleReview.tsx・SecurityLog.tsx に合わせている。
 * ⚠️ 並べ替えの見出しの押せる見た目と ⇅▲▼ は shared/ui/SortableTh.tsx が持つ（v2.2.355〜）。
 * ⚠️ この文字列の中にバッククォートを書かないこと。
 */
export const AL_CSS = `
.al_wrap { font-size: 13px; color: #1f2937; height: 100%; display: flex; flex-direction: column;
           padding: 12px 40px 20px; box-sizing: border-box; }
.al_inner { width: 100%; max-width: 1500px; margin: 0 auto; display: flex; flex-direction: column;
            min-height: 0; flex: 1; gap: 10px; }
.al_note { font-size: 11px; color: #6b7280; }
.al_bar { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; background: #f8fafc;
          border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; flex-shrink: 0; }
.al_label { font-size: 11px; font-weight: 700; color: #6b7280; margin-bottom: 2px; }
.al_kpi { display: flex; gap: 10px; flex-wrap: wrap; flex-shrink: 0; }
.al_kpi_card { flex: 1 1 130px; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; }
.al_kpi_label { font-size: 11px; color: #6b7280; }
.al_kpi_value { font-size: 20px; font-weight: 700; line-height: 1.2; font-variant-numeric: tabular-nums; }
.al_caution { font-size: 11px; color: #92400e; line-height: 1.8; background: #fffbeb; border: 1px solid #fde68a;
              border-radius: 8px; padding: 8px 12px; flex-shrink: 0; }
.al_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px;
            padding: 8px 12px; flex-shrink: 0; }
.al_chips { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; flex-shrink: 0; }
.al_chip { border: 1px solid #bfdbfe; background: #eff6ff; color: #1e40af; border-radius: 999px; font-size: 11px;
           padding: 2px 10px; cursor: pointer; }
.al_chip:hover { background: #dbeafe; }
.al_tabs { display: flex; gap: 4px; border-bottom: 1px solid #e5e7eb; flex-shrink: 0; }
.al_tab { border: none; background: none; padding: 6px 14px; font-size: 12px; font-weight: 700; color: #6b7280;
          border-bottom: 2px solid transparent; margin-bottom: -1px; cursor: pointer; }
.al_tab.is_active { color: #1d4ed8; border-bottom-color: #2563eb; }
.al_tab_count { margin-left: 4px; font-weight: 400; color: #9ca3af; }
.al_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff;
                 flex: 1 1 auto; min-height: 240px; }
.al_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.al_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb;
         padding: 9px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
.al_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
.al_row:hover > .al_td { background: #f8fafc; }
.al_num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.al_time { white-space: nowrap; font-variant-numeric: tabular-nums; }
.al_sub { font-size: 11px; color: #9ca3af; }
.al_link { border: none; background: none; padding: 0; color: #1d4ed8; cursor: pointer; font: inherit; text-align: left; }
.al_link:hover { text-decoration: underline; }
.al_ip { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; white-space: nowrap; }
.al_empty { text-align: center; color: #9ca3af; padding: 32px 0; }
@media (max-width: 900px) { .al_wrap { padding: 12px 16px 16px; } }
`;
