import React from 'react';
import { descending } from '../../utils/descending';

/**
 * 期間（開始月〜終了月）の2つの選択（v2.2.343 新規。全社報告用フォーマットで作った）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 見た目は反響一覧の期間と同じ（`<div className="m-1"><select className="target">` と `sc_tilde` の「~」）。
 *   ⚠️ 操作カード（rk_bar・dbk_bar・saasControlStyle の sc_）の中に置く。CSS は持たない。
 * ⚠️ 選択肢は新しい順（降順。2026-11-18 の指示）。⚠️ 値の形は months と同じ（'YYYY-MM' でも 'YYYY/MM' でもよい）。
 * ⚠️ 開始月より前の終了月・終了月より後の開始月は選べない（disabled）。
 * ⚠️ 表示の文字は format で変える（既定は 'YYYY-MM' → 'YYYY/MM'）。
 *
 * @example
 *   <MonthRangeSelect months={months} start={start} end={end} onChange={(s, e) => setPeriod(s, e)} />
 * ─────────────────────────────────────────────
 */
type Props = {
    /** 選べる月（古い順） */
    months: string[];
    start: string;
    end: string;
    /** ⚠️ 片方を変えても両方を渡す */
    onChange: (start: string, end: string) => void;
    format?: (month: string) => string;
    disabled?: boolean;
};

const slash = (m: string): string => m.replace('-', '/');

const MonthRangeSelect: React.FC<Props> = ({ months, start, end, onChange, format = slash, disabled }) => {
    const options = descending(months);
    return (
        <>
            <div className="m-1">
                <select className="target" aria-label="開始月" value={start} disabled={disabled} onChange={(e) => onChange(e.target.value, end)}>
                    {options.map(m => <option key={m} value={m} disabled={m > end}>{format(m)}</option>)}
                </select>
            </div>
            <div className="sc_tilde">~</div>
            <div className="m-1">
                <select className="target" aria-label="終了月" value={end} disabled={disabled} onChange={(e) => onChange(start, e.target.value)}>
                    {options.map(m => <option key={m} value={m} disabled={m < start}>{format(m)}</option>)}
                </select>
            </div>
        </>
    );
};

export default MonthRangeSelect;
