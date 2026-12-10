import React, { useEffect, useRef, useState } from 'react';
import { useGatewayGet, type GatewayParams } from '../hooks/useGatewayGet';

/**
 * 打った言葉で ② の GET から候補を読み、下に並べて選ばせる入力欄（v2.2.376 新規。土地情報の「学校区を探す」から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 打ち終わって delay ミリ秒止まったら、request に { [param]: 言葉 } を付けて読む（minLength 文字より短いと読まない）。
 * ⚠️ 候補は toOptions で応答から取り出す。↑↓ で動かし Enter で選ぶ、Esc で閉じる。選んだら入力欄は空に戻す。
 * ⚠️ 欄の外を押したら閉じる（onBlur。候補を押す前に閉じないよう onMouseDown で選ぶ）。
 * ⚠️ CSS は接頭辞 sgi_。
 *
 * @example
 *   <SuggestInput label="学校区を探す" request="school_district_search" param="q"
 *     toOptions={(d: { schools: School[] }) => d.schools} optionKey={(s) => s.key} renderOption={(s) => s.name} onPick={pick} />
 * ─────────────────────────────────────────────
 */
const CSS = `
.sgi_wrap { position: relative; }
.sgi_label { font-size: 11px; color: #6b7280; margin-bottom: 2px; }
.sgi_list { position: absolute; z-index: 20; top: 100%; left: 0; margin: 2px 0 0; padding: 4px 0; list-style: none; background: #fff; border: 1px solid #d1d5db;
  border-radius: 8px; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12); max-height: 320px; overflow: auto; min-width: 100%; }
.sgi_item { padding: 5px 10px; font-size: 12px; cursor: pointer; white-space: nowrap; }
.sgi_item.is_active, .sgi_item:hover { background: #eff6ff; }
.sgi_msg { padding: 6px 10px; font-size: 12px; color: #9ca3af; white-space: nowrap; }
`;

type Props<T> = {
    label: string;
    placeholder?: string;
    request: string;
    /** 言葉を入れるキー（既定 q） */
    param?: string;
    /** 一緒に送る条件 */
    params?: GatewayParams;
    toOptions: (data: never) => T[];
    optionKey: (option: T) => string;
    renderOption: (option: T) => React.ReactNode;
    onPick: (option: T) => void;
    width?: number;
    minLength?: number;
    delay?: number;
};

const SuggestInput = <T,>({ label, placeholder, request, param = 'q', params, toOptions, optionKey, renderOption, onPick, width = 200, minLength = 1, delay = 300 }: Props<T>) => {
    const [text, setText] = useState('');
    const [q, setQ] = useState('');
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);
    const closeTimer = useRef<number | undefined>(undefined);

    useEffect(() => {
        const t = window.setTimeout(() => setQ(text.trim()), delay);
        return () => window.clearTimeout(t);
    }, [text, delay]);
    useEffect(() => () => window.clearTimeout(closeTimer.current), []);

    const enabled = q.length >= minLength;
    const { data, loading, error } = useGatewayGet<unknown>(request, { ...(params ?? {}), [param]: q }, { enabled });
    const options = enabled && data ? toOptions(data as never) : [];
    useEffect(() => { setActive(0); }, [q]);

    const pick = (o: T) => {
        onPick(o);
        setText('');
        setQ('');
        setOpen(false);
    };
    const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, options.length - 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
        else if (e.key === 'Enter' && open && options[active]) { e.preventDefault(); pick(options[active]); }
        else if (e.key === 'Escape') setOpen(false);
    };
    const showList = open && text.trim().length >= minLength;

    return (
        <div className="sgi_wrap" style={{ width }}>
            <style>{CSS}</style>
            <div className="sgi_label">{label}</div>
            <input type="search" className="form-control form-control-sm" value={text} placeholder={placeholder} aria-label={label}
                role="combobox" aria-expanded={showList} aria-autocomplete="list"
                onChange={(e) => { setText(e.target.value); setOpen(true); }}
                onFocus={() => setOpen(true)}
                onBlur={() => { closeTimer.current = window.setTimeout(() => setOpen(false), 150); }}
                onKeyDown={onKeyDown} />
            {showList && (
                <ul className="sgi_list" role="listbox" aria-label={`${label}の候補`}>
                    {(loading || q !== text.trim()) && options.length === 0 && <li className="sgi_msg">探しています…</li>}
                    {error !== '' && <li className="sgi_msg">{error}</li>}
                    {!loading && q === text.trim() && error === '' && options.length === 0 && <li className="sgi_msg">見つかりません</li>}
                    {options.map((o, i) => (
                        <li key={optionKey(o)} role="option" aria-selected={i === active} className={`sgi_item${i === active ? ' is_active' : ''}`}
                            onMouseDown={(e) => { e.preventDefault(); pick(o); }} onMouseEnter={() => setActive(i)}>
                            {renderOption(o)}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default SuggestInput;
