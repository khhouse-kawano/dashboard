import React from 'react';
import { useOnceStyle } from './useOnceStyle';

/**
 * 小さい ON／OFF のスイッチ（v2.2.373 新規。マーケティング用の表の「消化予算」から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ role="switch"・aria-checked（テスト・読み上げで分かる）。⚠️ loading のあいだは横に小さく回る印を出す（押せるまま）。
 * ⚠️ CSS はこのファイル（接頭辞 tgs_。useOnceStyle で1回だけ入れる）。表の見出しの横・カードの見出しの横に置く大きさ。
 * ⚠️ ② の GET と組み合わせるときは shared/hooks/useToggleGet.ts。
 *
 * @example
 *   <ToggleSwitch label="消化予算" checked={on} onChange={setOn} loading={loading} title="消化した広告費と単価を出す" />
 * ─────────────────────────────────────────────
 */
type Props = {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    loading?: boolean;
    title?: string;
    /** 頭のアイコン（Font Awesome のクラス。例 'fa-yen-sign'） */
    icon?: string;
};

const STYLE = `
.tgs_btn { display: inline-flex; align-items: center; gap: 6px; border: 1px solid #e5e7eb; background: #fff; border-radius: 999px;
           padding: 2px 10px 2px 4px; font-size: 11px; font-weight: 700; color: #4b5563; cursor: pointer; line-height: 18px; }
.tgs_btn:hover { background: #f8fafc; }
.tgs_btn:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
.tgs_btn[aria-checked="true"] { border-color: #bfdbfe; background: #eff6ff; color: #1d4ed8; }
.tgs_track { position: relative; width: 26px; height: 14px; border-radius: 999px; background: #cbd5e1; transition: background .15s; flex-shrink: 0; }
.tgs_track::after { content: ''; position: absolute; top: 2px; left: 2px; width: 10px; height: 10px; border-radius: 50%; background: #fff; transition: transform .15s; }
.tgs_btn[aria-checked="true"] .tgs_track { background: #2563eb; }
.tgs_btn[aria-checked="true"] .tgs_track::after { transform: translateX(12px); }
.tgs_spin { width: 10px; height: 10px; border: 2px solid #bfdbfe; border-top-color: #2563eb; border-radius: 50%; animation: tgs_rotate .8s linear infinite; }
@keyframes tgs_rotate { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .tgs_track, .tgs_track::after { transition: none; } .tgs_spin { animation-duration: 2.4s; } }
`;

const ToggleSwitch = ({ label, checked, onChange, loading = false, title, icon }: Props) => {
    useOnceStyle('tgs', STYLE);
    return (
        <button type="button" role="switch" aria-checked={checked} className="tgs_btn" title={title} onClick={() => onChange(!checked)}>
            <span className="tgs_track" aria-hidden="true" />
            {icon && <i className={`fa-solid ${icon}`} aria-hidden="true" />}
            {label}
            {loading && <span className="tgs_spin" role="status" aria-label="取得中" />}
        </button>
    );
};

export default ToggleSwitch;
