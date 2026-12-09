import React, { useMemo } from 'react';
import { Modal } from 'react-bootstrap';
import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
import DataLoading from '../../shared/ui/DataLoading';
import { CHANGE_LABEL, FIELD_LABEL, STATUS_LABEL, manYen, siteLabel, type EstateHistory } from './estateDbTypes';

/**
 * 土地情報DB：1物件の履歴の小窓（v2.2.365）。② estate_price_history（GET）。
 * ⚠️ 新しい順。値下げ・値上げは前後の価格、項目の変化は変わった項目ごとに前→後。⚠️ 見た目の接頭辞は ehm_。
 * ⚠️ v2.2.366 同じ土地のほかの掲載（名寄せ）があれば、履歴の上に出す。
 */
const CSS = `
.ehm_head { font-size: 12px; color: #4b5563; line-height: 1.7; }
.ehm_title { font-size: 14px; font-weight: 700; color: #111827; }
.ehm_list { list-style: none; margin: 10px 0 0; padding: 0; font-size: 12px; }
.ehm_item { border-top: 1px solid #f1f5f9; padding: 8px 0; display: flex; gap: 10px; }
.ehm_time { width: 130px; flex: none; color: #6b7280; font-variant-numeric: tabular-nums; }
.ehm_pill { display: inline-block; border-radius: 999px; font-size: 11px; font-weight: 700; padding: 1px 8px; margin-right: 6px; }
.ehm_pill.is_new { background: #fee2e2; color: #991b1b; }
.ehm_pill.is_price_down { background: #ffedd5; color: #9a3412; }
.ehm_pill.is_price_up { background: #e0e7ff; color: #3730a3; }
.ehm_pill.is_relisted, .ehm_pill.is_changed { background: #f1f5f9; color: #334155; }
.ehm_change { color: #374151; margin-top: 2px; overflow-wrap: anywhere; }
.ehm_arrow { color: #9ca3af; margin: 0 4px; }
.ehm_sub { color: #9ca3af; font-size: 11px; }
.ehm_group { margin-top: 10px; background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px 12px; font-size: 12px; }
.ehm_group a { color: #1d4ed8; margin-right: 6px; }
`;

const show = (key: string, v: unknown): string => {
    if (v === null || v === undefined || v === '') return '（空）';
    if (key === 'status') return STATUS_LABEL[String(v)] ?? String(v);
    return String(v);
};

type Props = { id: number | null; onClose: () => void };

const EstateHistoryModal: React.FC<Props> = ({ id, onClose }) => {
    const params = useMemo(() => ({ id: String(id ?? '') }), [id]);
    const { data, loading, error } = useGatewayGet<EstateHistory>('estate_price_history', params, { enabled: id !== null });
    const l = data?.listing.id === id ? data.listing : null;

    return (
        <Modal show={id !== null} onHide={onClose} size="lg" centered scrollable>
            <style>{CSS}</style>
            <Modal.Header closeButton><Modal.Title as="div" className="ehm_title">物件の履歴</Modal.Title></Modal.Header>
            <Modal.Body>
                {error !== '' && <div className="text-danger small" role="alert">履歴を読み込めません。（{error}）</div>}
                {loading && !l && <DataLoading variant="block" />}
                {l && data && (
                    <>
                        <div className="ehm_head">
                            <div className="ehm_title">{l.title || '（物件名なし）'}</div>
                            {siteLabel(l.site)}・{l.address}・{l.priceText}・{l.landAreaText}
                            <div className="ehm_sub">初めて見た日 {l.firstSeenAt}／最後に見た日 {l.lastSeenAt}</div>
                        </div>
                        {data.group.length > 0 && (
                            <div className="ehm_group">
                                <div className="ehm_sub">同じ土地のほかの掲載</div>
                                {data.group.map((o) => (
                                    <div key={o.id}>
                                        <a href={o.url} target="_blank" rel="noopener noreferrer">{siteLabel(o.site)}</a>
                                        {o.priceText}{o.status !== 'active' ? `（${STATUS_LABEL[o.status] ?? o.status}）` : ''}
                                    </div>
                                ))}
                            </div>
                        )}
                        <ul className="ehm_list">
                            {data.history.map((h) => (
                                <li key={h.id} className="ehm_item">
                                    <div className="ehm_time">{h.createdAt}<div className="ehm_sub">{h.staffName}</div></div>
                                    <div>
                                        <span className={`ehm_pill is_${h.changeType}`}>{CHANGE_LABEL[h.changeType] ?? h.changeType}</span>
                                        {(h.changeType === 'price_down' || h.changeType === 'price_up') && (
                                            <span>{manYen(h.priceBefore)}<span className="ehm_arrow">→</span><b>{manYen(h.priceAfter)}</b></span>
                                        )}
                                        {h.changeType === 'new' && <span>{manYen(h.priceAfter)}で掲載</span>}
                                        {(h.changeType === 'changed' || h.changeType === 'relisted') && h.after && Object.keys(h.after).map((k) => (
                                            <div key={k} className="ehm_change">
                                                {FIELD_LABEL[k] ?? k}：{show(k, h.before?.[k])}<span className="ehm_arrow">→</span>{show(k, h.after?.[k])}
                                            </div>
                                        ))}
                                    </div>
                                </li>
                            ))}
                            {data.history.length === 0 && <li className="ehm_item ehm_sub">履歴はありません</li>}
                        </ul>
                    </>
                )}
            </Modal.Body>
        </Modal>
    );
};

export default EstateHistoryModal;
