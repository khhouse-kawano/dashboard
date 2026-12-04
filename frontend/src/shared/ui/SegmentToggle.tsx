import React from 'react';

/**
 * 2〜3択の切り替えボタン（v2.2.344 新規。マーケティング用の「相対評価／絶対評価」で作った）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 見た目は 4半期サマリーの「契約実績報告／反響実績報告」と同じ（選んでいるのは rk_btn、ほかは rk_btn_ghost。m-1）。
 *   ⚠️ 操作カード（shared/ui/ControlCard.tsx）の中に置く。CSS は持たない。
 * ⚠️ 選んでいるボタンは aria-pressed="true"（テスト・読み上げで分かる）。
 *
 * @example
 *   <SegmentToggle label="評価" value={mode} onChange={setMode}
 *     options={[{ value: 'relative', label: '相対評価' }, { value: 'absolute', label: '絶対評価' }]} />
 * ─────────────────────────────────────────────
 */
type Option<T extends string> = { value: T; label: React.ReactNode; title?: string };

type Props<T extends string> = {
    /** まとまりの名前（読み上げ用） */
    label: string;
    value: T;
    options: Option<T>[];
    onChange: (value: T) => void;
    disabled?: boolean;
};

const SegmentToggle = <T extends string>({ label, value, options, onChange, disabled }: Props<T>) => (
    <div role="group" aria-label={label} className="d-flex align-items-center flex-wrap">
        {options.map(o => (
            <button key={o.value} type="button" className={`rk_btn m-1 ${o.value === value ? '' : 'rk_btn_ghost'}`}
                aria-pressed={o.value === value} title={o.title} disabled={disabled} onClick={() => onChange(o.value)}>
                {o.label}
            </button>
        ))}
    </div>
);

export default SegmentToggle;
