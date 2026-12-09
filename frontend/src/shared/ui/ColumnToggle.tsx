import React from 'react';
import { useOnceStyle } from './useOnceStyle';
import type { ColumnDef } from '../hooks/useColumnVisibility';

/**
 * 「表示する項目」のチェックボックスの並び（v2.2.367 新規。event/EventList.tsx の ev_cols と同じ見た目を共通にしたもの）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 描くだけ。どの列を出すかは呼ぶ側（shared/hooks/useColumnVisibility.ts）。⚠️ fixed の列は出さない（外せないため）。
 * ⚠️ onReset を渡すと「はじめに戻す」を出す。⚠️ 接頭辞は clt_。
 * ─────────────────────────────────────────────
 */
const CSS = `
.clt_wrap { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; font-size: 12px; color: #374151;
    background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 8px 14px; }
.clt_label { font-size: 11px; font-weight: 700; color: #6b7280; }
.clt_item { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; white-space: nowrap; margin: 0; }
.clt_reset { border: none; background: none; padding: 0; color: #1d4ed8; font-size: 11px; cursor: pointer; margin-left: auto; }
.clt_reset:hover { text-decoration: underline; }
`;

type Props<K extends string> = {
    columns: readonly ColumnDef<K>[];
    visible: Record<K, boolean>;
    onToggle: (key: K) => void;
    onReset?: () => void;
    label?: string;
};

const ColumnToggle = <K extends string>({ columns, visible, onToggle, onReset, label = '表示する項目' }: Props<K>) => {
    useOnceStyle('clt_', CSS);
    return (
        <div className="clt_wrap" role="group" aria-label={label}>
            <span className="clt_label">{label}</span>
            {columns.filter((c) => !c.fixed).map((c) => (
                <label key={c.key} className="clt_item">
                    <input type="checkbox" checked={visible[c.key]} onChange={() => onToggle(c.key)} />
                    {c.label}
                </label>
            ))}
            {onReset && <button type="button" className="clt_reset" onClick={onReset}>はじめに戻す</button>}
        </div>
    );
};

export default ColumnToggle;
