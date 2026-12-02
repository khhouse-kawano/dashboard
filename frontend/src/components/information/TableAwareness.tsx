import React, { memo, useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import { joinAwareness, splitAwareness } from '../../shared/awarenessMedia';

/**
 * 顧客情報の「認知媒体」（当社を知ったきっかけ。v2.2.325）。master_data(_kaeru).awareness_media（カンマ区切りの複数選択）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 反響フォーム（form_get）と同じく、欄を押すとモーダルで選ぶ。選んだものは欄の中にアイコン（札）で並べる。
 * ⚠️ 選んだ時点で information に入る（保存は顧客情報の「保存」でまとめて）。
 * ⚠️ 選択肢は媒体マスタから作る（2026-12-01 の決定。shared/awarenessMedia.ts の awarenessOptionsFromMaster。注文 medium_list・建売 medium_kaeru）。
 * ⚠️ 選択肢に無い値（取込で入った古い呼び名など）も札で出し、モーダルの最後に「いまの値」として外せるようにする。
 * ⚠️ 中古（master_data_resale）では使わない（列はあるが画面に出さない）。
 * ─────────────────────────────────────────────
 */

type Props = {
    information: Record<string, string>;
    setInformation: React.Dispatch<React.SetStateAction<Record<string, string>>>;
    /** 選択肢（媒体マスタから作ったもの） */
    options: string[];
};

const KEY = 'awareness_media';

const TableAwareness = ({ information, setInformation, options }: Props) => {
    const [open, setOpen] = useState(false);
    const selected = splitAwareness(information[KEY]);
    const extra = selected.filter(v => !options.includes(v));

    const toggle = (value: string) => setInformation(prev => {
        const now = splitAwareness(prev[KEY]);
        const next = now.includes(value) ? now.filter(v => v !== value) : [...now, value];
        return { ...prev, [KEY]: joinAwareness(next) };
    });

    return (
        <>
            <style>{CSS}</style>
            <button type="button" className="awm_field" onClick={() => setOpen(true)} aria-haspopup="dialog">
                {selected.length === 0
                    ? <span className="awm_placeholder">選択してください（複数選択可）</span>
                    : selected.map(v => <span key={v} className="awm_chip"><i className="fa-solid fa-check" aria-hidden="true" />{v}</span>)}
                <i className="fa-solid fa-chevron-down awm_caret" aria-hidden="true" />
            </button>
            <Modal show={open} onHide={() => setOpen(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title style={{ fontSize: '14px', fontWeight: 700 }}>認知媒体（当社を知ったきっかけ）</Modal.Title>
                </Modal.Header>
                <Modal.Body className="awm_body">
                    <div className="awm_note">当てはまるものをすべて選んでください。押すたびに選択・解除が切り替わります。</div>
                    <div className="awm_grid">
                        {[...options, ...extra].map(v => {
                            const on = selected.includes(v);
                            const isExtra = extra.includes(v);
                            return (
                                <label key={v} className={`awm_option${on ? ' is_on' : ''}`}>
                                    <input type="checkbox" checked={on} onChange={() => toggle(v)} />
                                    <span>{v}{isExtra && <span className="awm_extra">（いまの値）</span>}</span>
                                </label>
                            );
                        })}
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <span className="awm_count">{selected.length}件選択中</span>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => setOpen(false)}>閉じる</button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

/** ⚠️ GoogleReview.tsx の配色（接頭辞 awm_） */
const CSS = `
.awm_field { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; min-height: 30px; width: 100%; margin: 5px; padding: 3px 28px 3px 8px;
  position: relative; border: 1px solid #d2d6da; border-radius: 4px; background: #fff; text-align: left; cursor: pointer; font-size: 12px; color: #303030; }
.awm_field:hover { border-color: #93c5fd; }
.awm_field:focus-visible { outline: 2px solid #2563eb; outline-offset: 1px; }
.awm_placeholder { color: #9ca3af; }
.awm_caret { position: absolute; right: 9px; top: 50%; transform: translateY(-50%); font-size: 10px; color: #6b7280; }
.awm_chip { display: inline-flex; align-items: center; gap: 4px; border-radius: 999px; padding: 1px 9px; font-size: 11px; font-weight: 700;
  color: #1d4ed8; background: #eff6ff; border: 1px solid #bfdbfe; white-space: nowrap; }
.awm_chip i { font-size: 9px; }
.awm_body { font-size: 13px; color: #1f2937; }
.awm_note { font-size: 11px; color: #6b7280; margin-bottom: 10px; }
.awm_grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.awm_option { display: flex; align-items: center; gap: 8px; border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px 10px; cursor: pointer; margin: 0; }
.awm_option:hover { background: #f0f7ff; }
.awm_option.is_on { border-color: #2563eb; background: #eff6ff; font-weight: 700; }
.awm_option input { margin: 0; }
.awm_extra { font-size: 10px; color: #9ca3af; font-weight: 400; margin-left: 2px; }
.awm_count { font-size: 11px; color: #6b7280; margin-right: auto; }
`;

export default memo(TableAwareness, (prev, next) =>
    prev.information[KEY] === next.information[KEY] && prev.options.length === next.options.length);
