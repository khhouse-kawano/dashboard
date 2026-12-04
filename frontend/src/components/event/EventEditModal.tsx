import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Button, Form } from 'react-bootstrap';

/**
 * 集客イベントの反響一覧（EventList.tsx）の行の同期のボタンで開く、編集と同期のモーダル（v2.2.350 新規。2026-12-04 の指示）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 編集できるのは表の中と同じ7項目だけ（⚠️ 表の中でも編集できる。EventList.tsx の INLINE_FIELDS）：
 *     お名前・電話番号・メール … 受付で誤記に気づいたときに直す
 *     チェックイン・チェックアウト … 受付の記録
 *     担当スタッフ（自由入力）・備考 … 社内のメモ
 *   ⚠️ それ以外（来場予定・住所・相談内容など）は来場者本人が入力した原本なので出すだけ（2026-09-07 の決まり）。
 *   ⚠️ ② の features/list/event.ts の ALLOWED_COLUMNS と ① の list_event.php にもない列は、ここに足しても保存されない。
 * ⚠️ 「保存」は変えた項目だけを送る（onSave に渡すのは変わった項目だけ）。
 * ⚠️ 同期（顧客DBへの取り込み）は今までのモーダルと同じ：担当店舗（必須）→ 担当営業（必須）→「同期する」。同期済みの行では出さない。
 *   店舗を変えたら担当営業は選び直す（候補が入れ替わるため）。
 * ─────────────────────────────────────────────
 */

export type EditField = 'name' | 'phone' | 'mail' | 'check_in_time' | 'check_out_time' | 'staff' | 'remarks';

export type EditTarget = {
    id: string;
    title: string;
    date: string;
    time: string;
    kana: string;
    shop: string;
    sync: number | null;
} & Record<EditField, string | null>;

const FIELDS: { key: EditField; label: string; placeholder?: string; multiline?: boolean }[] = [
    { key: 'name', label: 'お名前' },
    { key: 'phone', label: '電話番号' },
    { key: 'mail', label: 'メールアドレス' },
    { key: 'check_in_time', label: 'チェックイン', placeholder: '2026/03/21 10:05' },
    { key: 'check_out_time', label: 'チェックアウト', placeholder: '2026/03/21 11:30' },
    { key: 'staff', label: '担当スタッフ', placeholder: '担当スタッフ' },
    { key: 'remarks', label: '備考', placeholder: '受付スタッフ用メモ...', multiline: true },
];

type Values = Record<EditField, string>;

const valuesOf = (t: EditTarget | null): Values =>
    Object.fromEntries(FIELDS.map(f => [f.key, t?.[f.key] ?? ''])) as Values;

type Props = {
    target: EditTarget | null;
    busy: boolean;
    /** 担当店舗の選択肢（report_flag = 1。並びは事業区分 → ブランド → id） */
    shopOptions: string[];
    /** 店舗の担当営業の選択肢（⚠️ 末尾に「店舗名 管理」） */
    staffOptionsFor: (shop: string) => string[];
    onHide: () => void;
    onSave: (changed: Partial<Values>) => void;
    onSync: (shop: string, staff: string) => void;
};

const EventEditModal = ({ target, busy, shopOptions, staffOptionsFor, onHide, onSave, onSync }: Props) => {
    const [values, setValues] = useState<Values>(valuesOf(null));
    const [syncShop, setSyncShop] = useState('');
    const [syncStaff, setSyncStaff] = useState('');

    // ⚠️ 開くたびに、その行の値から始める（店舗は入っていれば既定にする。空なら選んでもらう）
    useEffect(() => {
        setValues(valuesOf(target));
        setSyncShop((target?.shop ?? '').trim());
        setSyncStaff('');
    }, [target]);

    const original = useMemo(() => valuesOf(target), [target]);
    const changed = useMemo(
        () => Object.fromEntries(FIELDS.filter(f => values[f.key] !== original[f.key]).map(f => [f.key, values[f.key]])) as Partial<Values>,
        [values, original]
    );
    const dirty = Object.keys(changed).length > 0;
    const staffOptions = useMemo(() => (syncShop === '' ? [] : staffOptionsFor(syncShop)), [syncShop, staffOptionsFor]);
    // ⚠️ 選んでいる店舗が選択肢に無い（イベントの店舗が「A,B」のように複数など）ときも、選んだ値は見えるようにする
    const shopChoices = useMemo(() => (syncShop !== '' && !shopOptions.includes(syncShop) ? [syncShop, ...shopOptions] : shopOptions), [syncShop, shopOptions]);
    const synced = Number(target?.sync) === 1;

    return (
        <Modal show={target !== null} onHide={onHide} centered>
            <Modal.Header closeButton className="py-2">
                <Modal.Title style={{ fontSize: '14px', fontWeight: 700, color: '#1f2937' }}>
                    {target?.name ?? ''} 様
                    {target?.kana ? <span className="ms-2 fw-normal" style={{ fontSize: '11px', color: '#6b7280' }}>{target.kana}</span> : null}
                </Modal.Title>
            </Modal.Header>
            <Modal.Body style={{ fontSize: '12px' }}>
                <div className="mb-2" style={{ color: '#6b7280', fontSize: '11px' }}>
                    {target?.title ?? ''}
                    <br />
                    来場予定：{target?.date ?? ''} {target?.time ?? ''}{target?.shop ? `　店舗：${target.shop}` : ''}
                </div>

                {FIELDS.map(f => (
                    <Form.Group key={f.key} className="mb-2" controlId={`ev_edit_${f.key}`}>
                        <Form.Label className="mb-0 fw-bold" style={{ fontSize: '11px', color: '#6b7280' }}>{f.label}</Form.Label>
                        {f.multiline ? (
                            <Form.Control size="sm" as="textarea" rows={3} placeholder={f.placeholder} value={values[f.key]} disabled={busy}
                                onChange={(e) => setValues(prev => ({ ...prev, [f.key]: e.target.value }))} />
                        ) : (
                            <Form.Control size="sm" placeholder={f.placeholder} value={values[f.key]} disabled={busy}
                                onChange={(e) => setValues(prev => ({ ...prev, [f.key]: e.target.value }))} />
                        )}
                    </Form.Group>
                ))}
                {/* ⚠️ ボタンは左に並べる（右下の Active users に隠れないように） */}
                <div className="d-flex gap-2 mb-3">
                    <Button size="sm" variant="primary" disabled={busy || !dirty} onClick={() => onSave(changed)}>
                        <i className="fa-solid fa-floppy-disk me-1" aria-hidden="true" />{busy ? '処理中…' : '保存'}
                    </Button>
                    <Button size="sm" variant="outline-secondary" disabled={busy} onClick={onHide}>閉じる</Button>
                </div>

                <div className="border-top pt-2">
                    <div className="fw-bold mb-1" style={{ fontSize: '12px', color: '#1f2937' }}>顧客DBへの同期</div>
                    {synced ? (
                        <div style={{ color: '#2563eb' }}>同期済みです。</div>
                    ) : (
                        <>
                            <Form.Select size="sm" className="mb-2" aria-label="担当店舗" value={syncShop} disabled={busy}
                                onChange={(e) => { setSyncShop(e.target.value); setSyncStaff(''); }}>
                                <option value="">担当店舗を選択</option>
                                {shopChoices.map(name => <option key={name} value={name}>{name}</option>)}
                            </Form.Select>
                            <Form.Select size="sm" className="mb-2" aria-label="担当営業" value={syncStaff} disabled={busy || syncShop === ''}
                                onChange={(e) => setSyncStaff(e.target.value)}>
                                <option value="">担当営業を選択</option>
                                {staffOptions.map(name => <option key={name} value={name}>{name}</option>)}
                            </Form.Select>
                            {/* ⚠️ 店舗・担当が空のまま同期させない（空で入れると担当者の画面に出てこない顧客ができる） */}
                            <Button size="sm" variant="danger" disabled={busy || syncShop === '' || syncStaff === ''} onClick={() => onSync(syncShop, syncStaff)}>
                                <i className="fa-solid fa-rotate me-1" aria-hidden="true" />同期する
                            </Button>
                            {dirty && <div className="mt-1" style={{ fontSize: '11px', color: '#b45309' }}>⚠️ 直した項目は、先に「保存」を押してください（同期は保存した値で行います）。</div>}
                        </>
                    )}
                </div>
            </Modal.Body>
        </Modal>
    );
};

export default EventEditModal;
