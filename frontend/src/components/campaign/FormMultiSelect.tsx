// ⚠️ React.useState などで書く（ダッシュボードは React を import して JSX を変換し、form_get は不要。どちらでも同じコードで通すため）
import React from 'react';

/**
 * 複数選択の欄（v2.2.325。認知媒体「当社を知ったきっかけ」）。欄を押すとモーダルで選び、選んだものは欄の下に札で並ぶ。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ **公開フォーム（react/form_get の src/components/MultiSelect.tsx）と同じコード。** 片方だけ直さない。
 *   ダッシュボードではキャンペーン作成のプレビュー（formPreview.tsx）が使う。見た目は publicForm.css / formPreview.css の pf-multi・pf-chip・pf-modal。
 * ⚠️ フォームは iframe に入り、iframe の高さが中身に合わせて伸びることがある。画面に固定した窓だと見えない位置に出るので、
 *   窓は押した欄の位置に置く（.pf の中で absolute）。はみ出すときは .pf の中に収まるよう上へずらす。背景の暗幕だけ fixed。
 * ⚠️ 閉じ方：右上の ×、下の「閉じる」、暗幕を押す、Esc。選ぶたびに onChange（「決定」は無い）。
 * ─────────────────────────────────────────────
 */

type Props = {
    id: string;
    options: string[];
    value: string[];
    onChange: (next: string[]) => void;
    /** モーダルの見出し */
    title?: string;
};

const MARGIN = 8;

const FormMultiSelect = ({ id, options, value, onChange, title = '当てはまるものをすべてお選びください' }: Props) => {
    const [top, setTop] = React.useState<number | null>(null);
    const buttonRef = React.useRef<HTMLButtonElement>(null);
    const modalRef = React.useRef<HTMLDivElement>(null);
    const open = top !== null;

    const openModal = () => {
        const button = buttonRef.current;
        const root = button?.closest('.pf');
        if (!button || !root) { setTop(MARGIN); return; }
        // ⚠️ 窓の上端を欄の上端にそろえる（欄が画面の上端にあっても窓の上が切れない）
        setTop(Math.max(MARGIN, button.getBoundingClientRect().top - root.getBoundingClientRect().top));
    };
    const close = () => { setTop(null); buttonRef.current?.focus(); };

    // ⚠️ 窓が .pf の下にはみ出すときは上へずらす（iframe の高さが中身どおりのとき、はみ出た分は見えない）
    React.useLayoutEffect(() => {
        if (top === null) return;
        const modal = modalRef.current;
        const root = modal?.closest('.pf') as HTMLElement | null;
        if (!modal || !root) return;
        const limit = root.scrollHeight - modal.offsetHeight - MARGIN;
        if (top > limit) { setTop(Math.max(MARGIN, limit)); return; }
        // ⚠️ 欄が画面の端にあると窓の上や下が切れるので、窓が見えるところまで送る（iframe のときは親のページも送られる）
        modal.scrollIntoView?.({ block: 'nearest' });
    }, [top]);

    React.useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            setTop(null);
            buttonRef.current?.focus();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    const toggle = (option: string) =>
        onChange(value.includes(option) ? value.filter(v => v !== option) : [...value, option]);

    return (
        <>
            <button id={id} ref={buttonRef} type="button" className={`pf-select pf-multi${value.length === 0 ? ' is-empty' : ''}`}
                onClick={openModal} aria-haspopup="dialog" aria-expanded={open}>
                {value.length === 0 ? '選択してください（複数選択可）' : `${value.length}件選択中（押すと選び直せます）`}
            </button>
            {value.length > 0 &&
                <ul className="pf-chips" aria-label="選んだもの">
                    {value.map(v => (
                        <li key={v} className="pf-chip">
                            <span aria-hidden="true">✓</span>{v}
                            <button type="button" className="pf-chip-x" aria-label={`${v}を外す`} onClick={() => toggle(v)}>×</button>
                        </li>
                    ))}
                </ul>}
            {open && <>
                <div className="pf-modal-backdrop" onClick={close} />
                <div className="pf-modal" ref={modalRef} role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} style={{ top }}>
                    <div className="pf-modal-head">
                        <span className="pf-modal-title" id={`${id}-title`}>{title}</span>
                        <button type="button" className="pf-modal-x" aria-label="閉じる" onClick={close}>×</button>
                    </div>
                    <div className="pf-modal-body">
                        {options.map(option => {
                            const on = value.includes(option);
                            return (
                                <label key={option} className={`pf-option${on ? ' is-on' : ''}`}>
                                    <input type="checkbox" checked={on} onChange={() => toggle(option)} />
                                    <span>{option}</span>
                                </label>
                            );
                        })}
                    </div>
                    <div className="pf-modal-foot">
                        <span className="pf-modal-count">{value.length}件選択中</span>
                        <button type="button" className="pf-btn pf-btn-primary" onClick={close}>閉じる</button>
                    </div>
                </div>
            </>}
        </>
    );
};

export default FormMultiSelect;
