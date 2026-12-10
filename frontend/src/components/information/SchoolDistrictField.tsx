import React, { useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import { buttonStyle, inputStyle, labelStyle } from '../../utils/informationUtils';

/**
 * 学校区の入力（v2.2.346 新規）。顧客の編集の表に「学校区を入力」ボタンと、入っている学校区の短い表示を出す。
 *
 * ─────────────────────────────────────────────
 * ⚠️ ボタンでモーダルを開き、希望の小学校区・中学校区を3つずつ入れる（表に6つの欄を並べると場所を取るため。2026-12-04 の指示）。
 * ⚠️ 列は master_data の desired_elementary_school1〜3・desired_junior_high_school1〜3（建売・中古の表にも同じ名前の列がある）。
 * ⚠️ 「決定」は画面の値（information）に入れるだけ。DB への保存は、ほかの項目と同じく顧客の編集の「保存」でまとめて行う。
 *   ⚠️ 「キャンセル」・× で閉じたときは、モーダルで打った内容を捨てる（画面の値は変えない）。
 * ⚠️ 前後の空白は落として入れる。空にした欄は空文字で入れる（保存すると ② がほかの項目と同じく NULL にする）。
 * ⚠️ 顧客DB（注文）の「学校区で検索」は、この6つの列のどれかに含む顧客を出す（features/database/list.ts の schoolIncludes）。
 * ─────────────────────────────────────────────
 */

export const SCHOOL_KEYS = {
    elementary: ['desired_elementary_school1', 'desired_elementary_school2', 'desired_elementary_school3'],
    juniorHigh: ['desired_junior_high_school1', 'desired_junior_high_school2', 'desired_junior_high_school3'],
} as const;
const ALL_KEYS: readonly string[] = [...SCHOOL_KEYS.elementary, ...SCHOOL_KEYS.juniorHigh];
const GROUPS: { title: string; keys: readonly string[]; short: string }[] = [
    { title: '小学校区', keys: SCHOOL_KEYS.elementary, short: '小' },
    { title: '中学校区', keys: SCHOOL_KEYS.juniorHigh, short: '中' },
];

type Props = {
    information: Record<string, string>;
    setInformation: React.Dispatch<React.SetStateAction<Record<string, string>>>;
};

/** 入っている学校区の短い表示（例「小 西小・東小 ／ 中 西中」）。どれも無ければ '' */
const schoolSummary =(information: Record<string, string>): string => GROUPS
    .map(g => ({ short: g.short, names: g.keys.map(k => (information[k] ?? '').trim()).filter(v => v !== '') }))
    .filter(g => g.names.length > 0)
    .map(g => `${g.short} ${g.names.join('・')}`)
    .join(' ／ ');

const SchoolDistrictField = ({ information, setInformation }: Props) => {
    const [show, setShow] = useState(false);
    const [draft, setDraft] = useState<Record<string, string>>({});

    const open = () => {
        setDraft(Object.fromEntries(ALL_KEYS.map(k => [k, information[k] ?? ''])));
        setShow(true);
    };
    const apply = () => {
        setInformation(prev => ({ ...prev, ...Object.fromEntries(ALL_KEYS.map(k => [k, (draft[k] ?? '').trim()])) }));
        setShow(false);
    };
    const summary = schoolSummary(information);

    return (
        <>
            <div className="d-flex align-items-center flex-wrap" style={{ gap: '8px', margin: '5px' }}>
                <button type="button" style={{ ...buttonStyle, marginBottom: 0 }} onClick={open}>
                    <i className="fa-solid fa-school me-1"></i>学校区を入力
                </button>
                <span style={{ fontSize: '11px', color: summary ? '#303030' : '#9ca3af' }} data-testid="school-summary">
                    {summary || '未入力'}
                </span>
            </div>
            <Modal show={show} onHide={() => setShow(false)} centered size="lg">
                <Modal.Header closeButton>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', letterSpacing: '1px' }}>
                        <i className="fa-solid fa-school me-2"></i>学校区を入力
                    </div>
                </Modal.Header>
                <Modal.Body>
                    <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '10px' }}>
                        お客様が希望する学校区を、第3希望まで入れてください。「決定」のあと、顧客の編集の「保存」で保存されます。
                    </div>
                    <div className="d-flex flex-wrap" style={{ gap: '24px' }}>
                        {GROUPS.map(g => (
                            <div key={g.title} style={{ minWidth: '300px', flex: '1 1 300px' }}>
                                <div style={{ ...labelStyle, fontWeight: 700, fontSize: '12px' }}>{g.title}</div>
                                {g.keys.map((k, i) => (
                                    <div key={k} className="d-flex align-items-center">
                                        <span style={{ ...labelStyle, width: '64px', marginBottom: 0 }}>第{i + 1}希望</span>
                                        <input style={{ ...inputStyle, width: '220px' }} placeholder={`${g.title}（第${i + 1}希望）`}
                                            aria-label={`${g.title} 第${i + 1}希望`} value={draft[k] ?? ''}
                                            onChange={(e) => setDraft(prev => ({ ...prev, [k]: e.target.value }))}
                                            onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} />
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setShow(false)}>キャンセル</button>
                    <button type="button" className="btn btn-sm btn-primary" onClick={apply}>決定</button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default SchoolDistrictField;
