import React, { useEffect, useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import { DIVISION_KEYS, SHOP_DIVISION, asDivision } from '../header/divisions';
import type { DivisionKey } from '../header/divisions';

/**
 * 紹介の反響の同期（お友達を顧客として取り込む）の小さなモーダル（v2.2.349 新規。InquiryIntroductory.tsx の「同期」から開く）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 事業・担当店舗・担当営業を選んで「同期する」。⚠️ 店舗を選んでいれば同期できる（2026-12-04 の指示）。
 * ⚠️ 担当営業が空なら、② が「{店舗名} 管理」（例 KH霧島店 管理）を担当にする（担当の名簿の店舗管理の名前）。
 * ⚠️ 事業を変えたら店舗・担当を外す。店舗を変えたら、その店舗に居ない担当を外す（別の事業・店舗の組み合わせで顧客を作らない）。
 * ⚠️ 取り消せない操作なので、ボタンの下に誰をどの事業の顧客にするかを出す。
 * ─────────────────────────────────────────────
 */
export type SyncTarget = { no: number; friendName: string; registrantName: string; division: string | null; shop: string | null; staff: string | null };

type Props = {
    target: SyncTarget | null;
    busy: boolean;
    onHide: () => void;
    onSync: (value: { division: DivisionKey; shop: string; staff: string }) => void;
    shopOptionsForDivision: (division: string) => string[];
    staffOptionsFor: (shop: string | null) => string[];
};

const IntroductorySyncModal: React.FC<Props> = ({ target, busy, onHide, onSync, shopOptionsForDivision, staffOptionsFor }) => {
    const [division, setDivision] = useState<DivisionKey>('注文');
    const [shop, setShop] = useState('');
    const [staff, setStaff] = useState('');

    useEffect(() => {
        if (!target) return;
        setDivision(asDivision(target.division));
        setShop(target.shop ?? '');
        setStaff(target.staff ?? '');
    }, [target]);

    const shops = shopOptionsForDivision(SHOP_DIVISION[division]);
    const staffs = shop === '' ? [] : staffOptionsFor(shop);

    return (
        <Modal show={target !== null} onHide={onHide} centered size="sm">
            <Modal.Header closeButton>
                <Modal.Title style={{ fontSize: 14, fontWeight: 700 }}>同期（顧客として取り込む）</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {target && (
                    <div style={{ fontSize: 12 }}>
                        <div className="mb-2">
                            お友達：<b>{target.friendName}様</b>
                            <div className="text-muted">紹介者：{target.registrantName || '（不明）'}</div>
                        </div>
                        <label className="d-block mb-2">
                            <span className="d-block fw-bold text-muted" style={{ fontSize: 11 }}>事業</span>
                            <select className="target w-100" aria-label="同期する事業" value={division}
                                onChange={(e) => { setDivision(e.target.value as DivisionKey); setShop(''); setStaff(''); }}>
                                {DIVISION_KEYS.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </label>
                        <label className="d-block mb-2">
                            <span className="d-block fw-bold text-muted" style={{ fontSize: 11 }}>担当店舗（必須）</span>
                            <select className="target w-100" aria-label="同期する担当店舗" value={shop}
                                onChange={(e) => { const s = e.target.value; setShop(s); if (!staffOptionsFor(s).includes(staff)) setStaff(''); }}>
                                <option value="">選んでください</option>
                                {shops.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </label>
                        <label className="d-block mb-2">
                            <span className="d-block fw-bold text-muted" style={{ fontSize: 11 }}>担当営業</span>
                            <select className="target w-100" aria-label="同期する担当営業" value={staff} disabled={shop === ''} onChange={(e) => setStaff(e.target.value)}>
                                <option value="">{shop === '' ? '先に店舗を選んでください' : `空のまま（${shop} 管理）`}</option>
                                {staffs.map(n => <option key={n} value={n}>{n}</option>)}
                            </select>
                        </label>
                        <div className="text-muted mb-3" style={{ fontSize: 11 }}>
                            {shop === '' ? '担当店舗を選ぶと同期できます。' : `${target.friendName}様を【${division}事業】の顧客として登録します（担当：${staff || `${shop} 管理`}）。取り消せません。`}
                        </div>
                        <div className="d-flex justify-content-end" style={{ gap: 8 }}>
                            <button type="button" className="rk_btn rk_btn_ghost" onClick={onHide}>やめる</button>
                            <button type="button" className="rk_btn" disabled={shop === '' || busy} onClick={() => onSync({ division, shop, staff })}>
                                {busy ? '処理中…' : '同期する'}
                            </button>
                        </div>
                    </div>
                )}
            </Modal.Body>
        </Modal>
    );
};

export default IntroductorySyncModal;
