import React from 'react';

/**
 * 「データ取得中」の表示（v2.2.312 新規。読み込みを待つ場所で共通に使う）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 3つの形がある。
 *   ・variant="inline" … 文字の横に小さく（バー・見出しの横）
 *   ・variant="row"    … 表の1行（colSpan で横いっぱい）。表の中で、まだ読んでいない部分の場所に出す
 *   ・variant="block"  … 枠いっぱい（カード・表の代わり）
 * ⚠️ 見た目はこのファイルの <style> だけで決める（接頭辞 dl_。共通CSSを汚さない）。
 * ⚠️ role="status" を付ける（読み上げで「データ取得中」と伝わる）。
 * ─────────────────────────────────────────────
 */
const STYLE = `
.dl_spin { display: inline-block; width: .8rem; height: .8rem; border: 2px solid #cbd5e1; border-top-color: #2563eb;
           border-radius: 50%; animation: dl_rotate .8s linear infinite; vertical-align: -1px; }
@keyframes dl_rotate { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .dl_spin { animation-duration: 2.4s; } }
.dl_inline { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; color: #6b7280; }
.dl_row td.dl_cell { padding: 10px 12px; font-size: 12px; color: #6b7280; background: #f8fafc; }
.dl_block { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 24px; font-size: 12px; color: #6b7280;
            background: #f8fafc; border: 1px dashed #e5e7eb; border-radius: 10px; }
`;

type Props =
    | { variant?: 'inline' | 'block'; label?: string }
    | { variant: 'row'; label?: string; colSpan: number };

const DataLoading = (props: Props) => {
    const label = props.label ?? 'データ取得中…';
    // ⚠️ <style> は role="status" の外に置く（中に置くと、読み上げ・textContent に CSS の文字が混ざる）
    const body = <><span className="dl_spin" aria-hidden="true" />{label}</>;
    if (props.variant === 'row') {
        return (
            <tr className="dl_row">
                <td className="dl_cell" colSpan={props.colSpan}><style>{STYLE}</style><span className="dl_inline" role="status">{body}</span></td>
            </tr>
        );
    }
    return (
        <>
            <style>{STYLE}</style>
            <span className={props.variant === 'block' ? 'dl_block' : 'dl_inline'} role="status">{body}</span>
        </>
    );
};

export default DataLoading;
