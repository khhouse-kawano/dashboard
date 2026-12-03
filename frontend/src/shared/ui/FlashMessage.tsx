import React, { useEffect } from 'react';

/**
 * 画面の中央に短いあいだだけ出す知らせ（v2.2.342 新規）。「〜を登録しました」など、押した結果を伝える。
 *
 * ─────────────────────────────────────────────
 * ⚠️ message が入ると出て、duration（既定 2 秒）たつと onDone を呼ぶ（呼んだ側が message を null に戻す）。
 * ⚠️ 画面の操作は止めない（下の画面を押せる。⚠️ 背景を暗くしない）。⚠️ 読み上げ（role="status"）にも伝わる。
 * ⚠️ 同じ文言を続けて出すときは key を変えて置き直す（タイマーを始め直すため）。
 * ⚠️ 使っている画面：ブックマークの登録・解除（components/menu/BookmarkProvider.tsx）
 *
 * @example
 *   const [msg, setMsg] = useState<string | null>(null);
 *   <FlashMessage message={msg} onDone={() => setMsg(null)} />
 * ─────────────────────────────────────────────
 */
type Props = {
    message: React.ReactNode | null;
    onDone: () => void;
    /** 出しておく時間（ミリ秒） */
    duration?: number;
    /** 印（Font Awesome。既定は丸のチェック） */
    icon?: string;
};

const CSS = `
.fm_layer { position: fixed; inset: 0; z-index: 2000; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.fm_box { display: inline-flex; align-items: center; gap: 10px; background: #fff; color: #1e293b; border: 1px solid #e2e8f0;
          border-radius: 12px; box-shadow: 0 12px 32px rgba(15,23,42,.18); padding: 14px 22px; font-size: 14px; font-weight: 600;
          max-width: min(560px, 90vw); animation: fm_in .18s ease-out; }
.fm_box i { color: #f59e0b; font-size: 18px; flex-shrink: 0; }
@keyframes fm_in { from { opacity: 0; transform: translateY(6px) scale(.98); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .fm_box { animation: none; } }
`;

const FlashMessage: React.FC<Props> = ({ message, onDone, duration = 2000, icon = 'fa-solid fa-circle-check' }) => {
    useEffect(() => {
        if (message === null) return undefined;
        const t = window.setTimeout(onDone, duration);
        return () => window.clearTimeout(t);
    }, [message, onDone, duration]);
    if (message === null) return null;
    return (
        <div className="fm_layer">
            <style>{CSS}</style>
            <div className="fm_box" role="status" aria-live="polite">
                <i className={icon} aria-hidden="true"></i>
                <span>{message}</span>
            </div>
        </div>
    );
};

export default FlashMessage;
