import React, { useEffect, useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import apiClient from '../../utils/apiClient';
import TagListInput, { TagChips } from '../../shared/ui/TagListInput';
import { contentIconOf } from '../../shared/ui/contentIcons';
import { CALENDAR_CSS } from './calendarStyle';
import { parseContents } from './calendarContents';

/**
 * 社内キャンペーンの登録・変更・削除（v2.2.347 新規）。カレンダーの全体表示の「社内キャンペーン」の行を押すと開く。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 期間・キャンペーン名・内容（プレゼントなど。TagListInput）で登録する。⚠️ 店舗は持たない（全店舗へ展開は無い）。
 * ⚠️ 保存は ② の POST internal_campaign_save（features/calendarContents.ts）。保存したら onSaved で月を読み直す。
 *   ⚠️ ② に届かないときは保存できない（理由を出す）。
 * ⚠️ 表には、表示中の月にかかるキャンペーン（calendar_month の campaign）を出す。
 * ─────────────────────────────────────────────
 */
export type InternalCampaign = { id: number; startDate: string; endDate: string; title: string; contents: string | null };

type Props = {
    show: boolean;
    onHide: () => void;
    /** 表示中の月（'YYYY/MM'） */
    month: string;
    /** 押した日（'YYYY-MM-DD'。新しく登録するときの開始日・終了日のはじめの値） */
    day: string;
    campaigns: InternalCampaign[];
    suggestions: string[];
    onSaved: () => void;
};

type Draft = { id: number; startDate: string; endDate: string; title: string; contents: string[] };
const emptyDraft = (day: string): Draft => ({ id: 0, startDate: day, endDate: day, title: '', contents: [] });

const InternalCampaignModal: React.FC<Props> = ({ show, onHide, month, day, campaigns, suggestions, onSaved }) => {
    const [draft, setDraft] = useState<Draft>(emptyDraft(day));
    const [saving, setSaving] = useState(false);
    /** 結果の一言（error のときは赤） */
    const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
    const fail = (text: string) => setMessage({ text, error: true });

    useEffect(() => {
        if (show) { setDraft(emptyDraft(day)); setMessage(null); }
    }, [show, day]);

    const post = async (body: Record<string, unknown>, done: string) => {
        setSaving(true);
        setMessage(null);
        try {
            const res = await apiClient.post('', { request: 'internal_campaign_save', ...body });
            if (res?.data?.status !== 'ok') throw new Error(res?.data?.message ?? '保存できませんでした');
            setMessage({ text: done, error: false });
            setDraft(emptyDraft(day));
            onSaved();
        } catch (e) {
            const m = (e as { response?: { data?: { message?: string } } }).response?.data?.message ?? (e as Error).message;
            fail(`保存できませんでした（${m}）。時間をおいてもう一度試してください。`);
        } finally {
            setSaving(false);
        }
    };

    const save = () => {
        if (!draft.title.trim() || !draft.startDate || !draft.endDate) { fail('キャンペーン名・開始日・終了日を入れてください。'); return; }
        if (draft.startDate > draft.endDate) { fail('開始日が終了日より後になっています。'); return; }
        void post({ action: draft.id ? 'update' : 'add', id: draft.id, title: draft.title, startDate: draft.startDate, endDate: draft.endDate, contents: draft.contents },
            draft.id ? '変更しました。' : '登録しました。');
    };
    const remove = (c: InternalCampaign) => {
        if (!window.confirm(`「${c.title}」を削除してもよろしいですか？`)) return;
        void post({ action: 'delete', id: c.id }, '削除しました。');
    };

    return (
        <Modal show={show} onHide={onHide} size="xl" className="cal_modal">
            <Modal.Header closeButton>
                <Modal.Title className="cal_modal_title">社内キャンペーン（{month}）</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <style>{CALENDAR_CSS}</style>
                <div className="cal_modal_note">全店舗共通のキャンペーンです（店舗ごとの登録はありません）。内容には、プレゼントなどを1つずつ「追加」してください。</div>
                <div className="cal_card">
                    <table className="table cal_modal_table" aria-label="社内キャンペーンの一覧">
                        <thead>
                            <tr><th>キャンペーン名</th><th>開始日</th><th>終了日</th><th>内容</th><th>変更</th><th>削除</th></tr>
                        </thead>
                        <tbody>
                            {campaigns.length === 0 && <tr><td colSpan={6} className="text-center text-secondary" style={{ fontSize: 12 }}>この月の社内キャンペーンはありません</td></tr>}
                            {campaigns.map(c => (
                                <tr key={c.id} className="align-middle" data-campaign-id={c.id}>
                                    <td>{c.title}</td>
                                    <td>{c.startDate}</td>
                                    <td>{c.endDate}</td>
                                    <td><TagChips items={parseContents(c.contents)} label="キャンペーンの内容" iconOf={contentIconOf} /></td>
                                    <td className="text-center cal_link" onClick={() => { setDraft({ id: c.id, startDate: c.startDate, endDate: c.endDate, title: c.title, contents: parseContents(c.contents) }); setMessage(null); }}>
                                        <i className="fa-solid fa-pen"></i> 変更
                                    </td>
                                    <td className="text-center cal_link is_danger" onClick={() => remove(c)}><i className="fa-solid fa-trash"></i> 削除</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="cal_card mt-2 p-3" aria-label={draft.id ? 'キャンペーンの変更' : 'キャンペーンの追加'}>
                    <div className="fw-bold mb-2" style={{ fontSize: 13 }}>{draft.id ? `「${draft.title}」を変更` : '追加'}</div>
                    <div className="d-flex flex-wrap align-items-start" style={{ gap: 12 }}>
                        <input type="text" className="target calendar_title" placeholder="キャンペーン名" aria-label="キャンペーン名" value={draft.title}
                            onChange={(e) => setDraft(d => ({ ...d, title: e.target.value }))} />
                        <input type="date" className="target calendar_date" aria-label="開始日" value={draft.startDate}
                            onChange={(e) => setDraft(d => ({ ...d, startDate: e.target.value }))} />
                        <span className="pt-2">〜</span>
                        <input type="date" className="target calendar_date" aria-label="終了日" value={draft.endDate}
                            onChange={(e) => setDraft(d => ({ ...d, endDate: e.target.value }))} />
                        <div style={{ flex: '1 1 320px' }}>
                            <TagListInput value={draft.contents} onChange={(next) => setDraft(d => ({ ...d, contents: next }))} suggestions={suggestions} iconOf={contentIconOf}
                                label="キャンペーンの内容" placeholder="例 Amazonギフトカード20,000円分" />
                        </div>
                    </div>
                    <div className="d-flex align-items-center mt-3" style={{ gap: 8 }}>
                        <button type="button" className="rk_btn" onClick={save} disabled={saving}><i className="fa-solid fa-file-pen"></i> {draft.id ? '変更を保存' : '保存'}</button>
                        {draft.id > 0 && <button type="button" className="rk_btn rk_btn_ghost" onClick={() => { setDraft(emptyDraft(day)); setMessage(null); }}>変更をやめる</button>}
                        {message && <span role="status" style={{ fontSize: 12, color: message.error ? '#b91c1c' : '#15803d' }}>{message.text}</span>}
                    </div>
                </div>
                <div className="d-flex justify-content-end mt-2">
                    <button type="button" className="rk_btn rk_btn_ghost" onClick={onHide}>閉じる</button>
                </div>
            </Modal.Body>
        </Modal>
    );
};

export default InternalCampaignModal;
