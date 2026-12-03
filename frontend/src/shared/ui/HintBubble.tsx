import React, { useId, useState } from 'react';
import { useOnceStyle } from './useOnceStyle';

/**
 * 薄い吹き出し（v2.2.342 新規）。ボタンなどの使い方を一言だけ添える。
 *
 * ─────────────────────────────────────────────
 * ⚠️ children を渡すと、マウスを乗せた・フォーカスしたときだけ出す（ボタンの説明）。
 * ⚠️ children が無ければ、吹き出しだけをその場に出す（いつも見せておく案内。例：ブックマークが0件のとき）。
 * ⚠️ 見た目は薄め（白に近い背景・灰色の文字・細い枠）。紺のメニューの上でも白い画面の上でも同じ見た目。
 * ⚠️ 使っている画面：画面の上のラベル（shared/ui/PageLabel.tsx の☆）・左のメニューの「ブックマーク」
 *
 * @example
 *   <HintBubble text="クリックするとブックマークに登録されて簡単にアクセスできます" placement="right">
 *     <button …>☆</button>
 *   </HintBubble>
 *   <HintBubble text={<>☆をクリックするとブックマーク登録されて便利</>} />   // いつも出す
 * ─────────────────────────────────────────────
 */
type Props = {
    text: React.ReactNode;
    /** 吹き出しの出る向き（既定 bottom）。⚠️ children が無いときは矢印の向きだけが変わる */
    placement?: 'bottom' | 'right' | 'top';
    children?: React.ReactNode;
};

export const HINT_BUBBLE_CSS = `
.hb_wrap { position: relative; display: inline-flex; align-items: center; }
.hb_bubble { background: #f8fafc; color: #64748b; border: 1px solid #e2e8f0; border-radius: 8px;
             box-shadow: 0 4px 12px rgba(15,23,42,.08); font-size: 11px; font-weight: 500; line-height: 1.5;
             letter-spacing: .02em; padding: 6px 10px; white-space: nowrap; position: relative; }
.hb_bubble::before { content: ''; position: absolute; width: 8px; height: 8px; background: #f8fafc;
             border: 1px solid #e2e8f0; transform: rotate(45deg); }
.hb_bubble.is_bottom::before { top: -5px; left: 14px; border-right: none; border-bottom: none; }
.hb_bubble.is_top::before { bottom: -5px; left: 14px; border-left: none; border-top: none; }
.hb_bubble.is_right::before { left: -5px; top: calc(50% - 4px); border-top: none; border-right: none; }
.hb_float { position: absolute; z-index: 1080; pointer-events: none; opacity: 0; transition: opacity .12s; }
.hb_float.is_bottom { top: calc(100% + 8px); left: -6px; }
.hb_float.is_top { bottom: calc(100% + 8px); left: -6px; }
.hb_float.is_right { left: calc(100% + 10px); top: 50%; transform: translateY(-50%); }
.hb_wrap.is_show .hb_float { opacity: 1; }
.hb_static { display: block; white-space: normal; }
@media (prefers-reduced-motion: reduce) { .hb_float { transition: none; } }
`;

const HintBubble: React.FC<Props> = ({ text, placement = 'bottom', children }) => {
    const [show, setShow] = useState(false);
    const id = useId();
    useOnceStyle('hint-bubble', HINT_BUBBLE_CSS);
    if (children === undefined) {
        return <div className={`hb_bubble hb_static is_${placement}`} role="note">{text}</div>;
    }
    return (
        <span
            className={`hb_wrap${show ? ' is_show' : ''}`}
            aria-describedby={id}
            onMouseEnter={() => setShow(true)}
            onMouseLeave={() => setShow(false)}
            onFocus={() => setShow(true)}
            onBlur={() => setShow(false)}
        >
            {children}
            <span className={`hb_float is_${placement}`}>
                <span id={id} role="tooltip" className={`hb_bubble is_${placement}`}>{text}</span>
            </span>
        </span>
    );
};

export default HintBubble;
