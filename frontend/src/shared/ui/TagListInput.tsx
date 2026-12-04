import React, { useId, useMemo, useState } from 'react';
import { useOnceStyle } from './useOnceStyle';

/**
 * 言葉を1つずつ「追加」してリストにする入力（候補つき。v2.2.347 新規。カレンダーのイベント内容から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 欄に打つと、候補（suggestions）のうち打った文字を含むものが下に出る（空の欄では出さない）。押すと欄に入る（すぐには足さない）。
 *   ↑↓ で選び、Enter で欄に入れる。欄に入ったあと「追加」か Enter でリストに足す。
 * ⚠️ 足したものは欄の下に札で並び、札の右の「削除」で外す。⚠️ 前後の空白は落とし、同じものは2回足さない。
 * ⚠️ 値（value）は呼ぶ側が持つ（onChange で新しい配列を返すだけ）。保存も呼ぶ側。
 * ⚠️ 見た目は rk_btn（rankingUi）に合わせる。CSS はこのファイルの TLI_CSS（tli_ の接頭辞）。
 *
 * @example
 *   <TagListInput value={items} onChange={setItems} suggestions={['Amazonギフトカード20,000円分', 'Refa']} placeholder="例 Amazonギフトカード20,000円分" />
 * ─────────────────────────────────────────────
 */
type Props = {
    value: string[];
    onChange: (next: string[]) => void;
    /** 候補（多く使われた順に並べて渡す） */
    suggestions?: string[];
    placeholder?: string;
    /** 欄の読み上げ名 */
    label?: string;
    /** 1つの長さの上限（既定 100） */
    maxLength?: number;
    /** 候補を出す数（既定 8） */
    maxSuggestions?: number;
    disabled?: boolean;
    /** 札の頭に付けるアイコン（'fa-gift' など。v2.2.348。shared/ui/contentIcons.ts の contentIconOf を渡す） */
    iconOf?: (label: string) => string;
};

const TLI_CSS = `
.tli_wrap { position: relative; min-width: 260px; }
.tli_row { display: flex; gap: 6px; align-items: center; }
.tli_input { flex: 1 1 auto; height: 32px; border: 1px solid #d1d5db; border-radius: 6px; padding: 0 10px; font-size: 12px; min-width: 0; }
.tli_input:focus { outline: 2px solid #93c5fd; outline-offset: 0; border-color: #60a5fa; }
.tli_list { position: absolute; z-index: 20; left: 0; right: 0; top: 34px; background: #fff; border: 1px solid #e5e7eb; border-radius: 8px;
            box-shadow: 0 6px 16px rgba(15, 23, 42, .12); max-height: 240px; overflow-y: auto; padding: 4px 0; margin: 0; list-style: none; }
.tli_option { padding: 5px 10px; font-size: 12px; cursor: pointer; display: flex; justify-content: space-between; gap: 8px; text-align: left; }
.tli_option.is_active, .tli_option:hover { background: #eff6ff; }
.tli_hit { font-weight: 700; color: #1d4ed8; }
.tli_tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.tli_tag { display: inline-flex; align-items: center; gap: 6px; background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 999px;
           padding: 2px 4px 2px 10px; font-size: 12px; color: #1f2937; max-width: 100%; }
.tli_tag_text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tli_tag_view { padding: 1px 10px; font-size: 11px; }
.tli_icon { color: #64748b; font-size: 11px; }
.tli_del { border: none; background: #fee2e2; color: #b91c1c; border-radius: 999px; font-size: 11px; font-weight: 700; padding: 1px 8px; cursor: pointer; }
.tli_del:hover { background: #fecaca; }
.tli_del:focus-visible, .tli_option:focus-visible { outline: 2px solid #2563eb; outline-offset: 1px; }
.tli_empty { font-size: 11px; color: #9ca3af; margin-top: 6px; }
`;

/** 候補の中の、打った文字の部分を太字にする */
const highlight = (text: string, key: string) => {
    const i = key ? text.indexOf(key) : -1;
    if (i < 0) return text;
    return <>{text.slice(0, i)}<span className="tli_hit">{text.slice(i, i + key.length)}</span>{text.slice(i + key.length)}</>;
};

/** 札の頭のアイコン */
const Icon = ({ name }: { name?: string }) => (name ? <i className={`fa-solid ${name} tli_icon`} aria-hidden="true" /> : null);

const TagListInput: React.FC<Props> = ({ value, onChange, suggestions = [], placeholder, label = '内容', maxLength = 100, maxSuggestions = 8, disabled, iconOf }) => {
    useOnceStyle('tli', TLI_CSS);
    const listId = useId();
    const [text, setText] = useState('');
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const key = text.trim();

    const options = useMemo(() => suggestions
        .filter(s => !value.includes(s) && (key === '' || s.includes(key)) && s !== key)
        .slice(0, maxSuggestions), [suggestions, value, key, maxSuggestions]);
    // ⚠️ 候補は打ったときだけ出す（空のまま開くと、下の札の「削除」を隠す）
    const showList = open && key !== '' && options.length > 0 && !disabled;

    const add = () => {
        const item = key.slice(0, maxLength);
        if (item === '' || value.includes(item)) { setText(''); return; }
        onChange([...value, item]);
        setText('');
        setActive(-1);
    };
    const pick = (s: string) => { setText(s); setActive(-1); setOpen(false); };

    const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'ArrowDown' && options.length) { e.preventDefault(); setOpen(true); setActive(a => (a + 1) % options.length); }
        else if (e.key === 'ArrowUp' && options.length) { e.preventDefault(); setActive(a => (a <= 0 ? options.length - 1 : a - 1)); }
        else if (e.key === 'Escape') setOpen(false);
        else if (e.key === 'Enter') {
            e.preventDefault();
            if (showList && active >= 0) pick(options[active]);
            else add();
        }
    };

    return (
        <div className="tli_wrap">
            <div className="tli_row">
                <input className="tli_input" value={text} placeholder={placeholder} aria-label={label} disabled={disabled} maxLength={maxLength}
                    role="combobox" aria-expanded={showList} aria-controls={listId} aria-autocomplete="list"
                    onChange={(e) => { setText(e.target.value); setOpen(true); setActive(-1); }}
                    onFocus={() => setOpen(true)}
                    onBlur={() => window.setTimeout(() => setOpen(false), 150)}
                    onKeyDown={onKeyDown} />
                <button type="button" className="rk_btn" onClick={add} disabled={disabled || key === ''}>追加</button>
            </div>
            {showList && (
                <ul className="tli_list" id={listId} role="listbox" aria-label={`${label}の候補`}>
                    {options.map((s, i) => (
                        // ⚠️ onMouseDown（blur より先）で選ぶ。onClick だと欄の blur でリストが先に閉じる
                        <li key={s} role="option" aria-selected={i === active} className={`tli_option${i === active ? ' is_active' : ''}`}
                            onMouseDown={(e) => { e.preventDefault(); pick(s); }}>
                            <span>{highlight(s, key)}</span>
                        </li>
                    ))}
                </ul>
            )}
            {value.length > 0 ? (
                <div className="tli_tags" aria-label={`${label}のリスト`}>
                    {value.map(v => (
                        <span key={v} className="tli_tag">
                            <Icon name={iconOf?.(v)} />
                            <span className="tli_tag_text" title={v}>{v}</span>
                            <button type="button" className="tli_del" disabled={disabled} aria-label={`${v} を削除`}
                                onClick={() => onChange(value.filter(x => x !== v))}>削除</button>
                        </span>
                    ))}
                </div>
            ) : <div className="tli_empty">まだありません</div>}
        </div>
    );
};

/** 札を並べて見せるだけ（直さない）。⚠️ TagListInput と同じ見た目。1つも無ければ何も出さない */
export const TagChips: React.FC<{ items: string[]; label?: string; iconOf?: (label: string) => string }> = ({ items, label = '内容', iconOf }) => {
    useOnceStyle('tli', TLI_CSS);
    if (items.length === 0) return null;
    return (
        <div className="tli_tags" aria-label={label}>
            {items.map(v => <span key={v} className="tli_tag tli_tag_view" title={v}><Icon name={iconOf?.(v)} /><span className="tli_tag_text">{v}</span></span>)}
        </div>
    );
};

export default TagListInput;
