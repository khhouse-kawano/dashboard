/**
 * 左のメニューの見た目（v2.2.339）。⚠️ 接頭辞 mn_。⚠️ この文字列の中にバッククォートを書かないこと。
 *
 * ⚠️ 背景は紺（#1e3a5f）、アイコンと名前は白。選ばれた項目は明るい青（#3b82f6）。
 * ⚠️ 名前は折り返さない（入りきらない分は … で隠す）。⚠️ 下にはみ出す分はメニューの中でスクロールする。
 * ⚠️ 項目には今までのクラス category_menu・selected も付けてある（テスト・ほかの画面が「選ばれた表示」をこれで見る）。
 *   ⚠️ SearchBox.css の .category_menu（白い札の見た目）は、ここで上書きする（.mn_root .mn_item.category_menu のほうが強い）。
 */
export const MN_CSS = `
.mn_root { height: 100%; overflow-y: auto; overflow-x: hidden; background: #1e3a5f; color: #fff;
           padding: 8px 6px 24px; display: flex; flex-direction: column; gap: 2px;
           scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.3) transparent; }
.mn_logo { background: #fff; border-radius: 10px; padding: 8px 8px 16px; margin: 2px 2px 10px; cursor: pointer; position: relative; flex-shrink: 0; }
.mn_logo img { width: 100%; display: block; }
.mn_ver { position: absolute; right: 6px; bottom: 2px; font-size: 10px; color: #1f2937; white-space: nowrap; }
.mn_ver span { font-size: 8px; }

.mn_group { display: flex; flex-direction: column; gap: 2px; }
.mn_head { appearance: none; border: none; background: transparent; width: 100%; display: flex; align-items: center; gap: 6px;
           padding: 10px 8px 4px; font-size: 10px; font-weight: 700; letter-spacing: .08em; color: #cbd5e1;
           cursor: pointer; white-space: nowrap; overflow: hidden; text-align: left; }
.mn_head:hover { color: #fff; }
.mn_head:focus-visible { outline: 2px solid #93c5fd; outline-offset: -2px; border-radius: 6px; }
.mn_head .mn_chev { margin-left: auto; font-size: 9px; transition: transform .15s; }
.mn_head[aria-expanded="false"] .mn_chev { transform: rotate(-90deg); }
.mn_sep { height: 1px; background: rgba(255,255,255,.18); margin: 6px 4px; flex-shrink: 0; }

.mn_root .mn_item.category_menu { display: flex; align-items: center; gap: 8px; padding: 7px 10px; margin: 0; border: none;
           box-shadow: none; border-radius: 8px; background: transparent; color: #fff; font-size: 12px; font-weight: 500;
           letter-spacing: .02em; white-space: nowrap; overflow: hidden; cursor: pointer; position: relative; flex-shrink: 0; }
.mn_root .mn_item.category_menu:hover { background: rgba(255,255,255,.10); }
.mn_root .mn_item.category_menu:focus-visible { outline: 2px solid #93c5fd; outline-offset: -2px; }
.mn_root .mn_item.category_menu.selected { background: #3b82f6; color: #fff; font-weight: 700; font-size: 12px; }
.mn_icon { width: 16px; text-align: center; flex-shrink: 0; color: #fff; font-size: 12px; }
span.mn_icon { display: inline-flex; align-items: center; justify-content: center; }
.mn_label { overflow: hidden; text-overflow: ellipsis; min-width: 0; flex: 1 1 auto; }
.mn_lock { font-size: 9px; opacity: .7; flex-shrink: 0; }
.mn_pending { font-size: 8px; padding: 1px 4px; border-radius: 3px; background: rgba(255,255,255,.2); flex-shrink: 0; }
.mn_badges { display: flex; flex-direction: column; gap: 1px; flex-shrink: 0; align-items: flex-end; }
.mn_badge { background: #dc2626; color: #fff; font-size: 9px; font-weight: 700; border-radius: 999px; padding: 0 6px; line-height: 1.5; white-space: nowrap; }
.mn_dot { position: absolute; top: 5px; right: 6px; width: 8px; height: 8px; border-radius: 50%; background: #ef4444; }

/* ⚠️ v2.2.342 ブックマーク（MenuNav.tsx）。☆はマウスを乗せた・フォーカスしたときだけ（登録済みはいつも） */
.mn_head_icon { font-size: 9px; color: #fcd34d; }
.mn_root .mn_star { margin-left: auto; flex-shrink: 0; opacity: 0; }
.mn_root .mn_badges + .mn_star { margin-left: 4px; }
.mn_root .mn_item:hover .mn_star, .mn_root .mn_star:focus-visible, .mn_root .mn_star.is_marked { opacity: 1; }
/* ⚠️ マウスの無い端末（スマホ）は見えない☆を押してしまうので出さない（登録は画面の上のラベルの☆で） */
@media (hover: none) { .mn_root .mn_star:not(.is_marked) { display: none; } }
/* ⚠️ v2.2.351 ブックマークの中の「よく使う画面」の小見出し（★とは別のアイコン。吹き出し mn_bm_empty はやめた） */
.mn_sub { display: flex; align-items: center; gap: 6px; padding: 6px 8px 2px 12px; font-size: 9px; font-weight: 700; letter-spacing: .06em;
          color: #94a3b8; white-space: nowrap; overflow: hidden; }
.mn_sub_icon { font-size: 9px; color: #7dd3fc; }

.mn_root.is_collapsed { padding: 8px 4px 24px; }
.mn_root.is_collapsed .mn_item.category_menu { justify-content: center; padding: 9px 0; }
.mn_root.is_collapsed .mn_label, .mn_root.is_collapsed .mn_lock, .mn_root.is_collapsed .mn_pending { display: none; }

/* 幅を変えるつまみ（PC。メニューの右の端） */
.mn_resizer { position: absolute; top: 0; right: -3px; width: 6px; height: 100%; cursor: col-resize; z-index: 5; }
.mn_resizer:hover, .mn_resizer.is_drag { background: rgba(59,130,246,.55); }
@media (prefers-reduced-motion: reduce) { .mn_head .mn_chev { transition: none; } }
`;
