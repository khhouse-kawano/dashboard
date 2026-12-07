/**
 * 上部の操作カード・表の見出しを、顧客DB（database/DatabaseOrder.tsx）と同じ見た目にするための CSS（v2.2.326）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 操作カードそのものは顧客DB と同じクラスを使う（rankingUi.tsx の rk_head・rk_title・rk_bar と、databaseListStyle.ts の dbk_bar）。
 *   ⚠️ 値を写さずにクラスを共有するので、色・文字・枠・角丸は顧客DB と必ず同じになる。ここには顧客DB に無いものだけを書く。
 * ⚠️ 使う画面：反響一覧（ListOrder・ListKaeru・ListResale）・全社報告用フォーマット・反響推移（CustomerTrendOrder・ShopTrendOrder）・カレンダー・トップ
 * ⚠️ 反響一覧の操作カードの幅だけは、既にあるクラス（.pl_main・.inquiry_table・.rk_bar）に当てている（v2.2.352）。
 * ⚠️ クラス名は sc_ で始める（共通の CSS を汚さない）。⚠️ この文字列の中にバッククォートを書かないこと（テンプレートリテラルが閉じる）。
 * ─────────────────────────────────────────────
 */
export const SAAS_CONTROL_CSS = `
/* ⚠️ 顧客DB は外側の rk_wrap が文字の大きさ（13px）と色を決めている。外側に rk_wrap が無い画面でも同じになるよう、タイトルと操作カードに付ける */
.rk_head, .rk_bar.dbk_bar { font-size: 13px; color: #1f2937; }
/* 操作カードの中のチェック（顧客DB の .target と同じ高さ・枠・角丸） */
.dbk_bar .sc_check { display: inline-flex; align-items: center; gap: 6px; height: 32px; margin: 4px; padding: 0 10px;
                     border: 1px solid #d1d5db; border-radius: 8px; background: #fff; color: #1f2937; font-size: 12px;
                     cursor: pointer; white-space: nowrap; user-select: none; }
.dbk_bar .sc_check:hover { border-color: #2563eb; }
.dbk_bar .sc_check input { margin: 0; }
/* 今の画面のチェック（label.target.checkbox）も同じ札にする（中の書き方を変えずに済む） */
.dbk_bar label.target.checkbox { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; white-space: nowrap; user-select: none; }
.dbk_bar label.target.checkbox input { margin: 0 !important; }
.dbk_bar .sc_tilde { align-self: center; color: #9ca3af; padding: 0 2px; }
/* 操作カードの中の改行（絞り込みの段とチェックの段を分ける） */
.dbk_bar .sc_break { flex-basis: 100%; height: 0; }
.dbk_bar .sc_note { align-self: center; font-size: 11px; color: #6b7280; margin-left: auto; padding-right: 4px; }
/* ⚠️ ボタンは顧客DB と同じく rk_btn（・rk_btn_ghost）＋ m-1 で書く。ここで大きさを変えない */
.dbk_bar .rk_btn:disabled { opacity: .6; cursor: wait; }
.dbk_bar .rk_btn i { margin-right: 4px; }
.sc_btn_success { background: #16a34a; }
.sc_btn_success:hover { background: #15803d; }
/* 反響一覧（v2.2.352〜）：枠（.inquiry_table）は表に合わせて 2600px 固定なので、中の操作カードも 2600px に広がり右が切れていた。
   ⚠️ ページの枠（.pl_main）を幅の基準にして、操作カードだけを見えている幅に収める（入りきらない分は折り返す）。表は今までどおり横にスクロール */
.pl_main:has(.inquiry_table) { container-type: inline-size; }
.inquiry_table .rk_bar { max-width: calc(100cqw - 16px); }

/* 表の先頭行・先頭列（顧客DB の dbk_table の見出しと同じ色・太さ・大きさ）。⚠️ KPI の色分けのセルには当てない */
.sc_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; background: #fff; }
.sc_table { margin-bottom: 0; color: #1f2937; }
/* ⚠️ box-shadow は Bootstrap の縞模様（striped）の色。見出しと先頭列は打ち消して顧客DB と同じ色にする */
.sc_table tr.sticky-header > td, .sc_table tr.sticky-header > th { background-color: #f8fafc; color: #4b5563; box-shadow: none;
                                                                   font-weight: 700; font-size: 11px; border-color: #e5e7eb; }
.sc_table td.sticky-column, .sc_table td.sc_first { background-color: #f8fafc; color: #1f2937; box-shadow: none; font-weight: 700; font-size: 12px; }
.sc_table tr.sticky-header > td.sticky-column { color: #4b5563; font-size: 11px; }
`;
