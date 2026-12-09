import React, { useState } from 'react';
import { useGatewayGet } from '../../../shared/hooks/useGatewayGet';
import apiClient from '../../../utils/apiClient';

/**
 * 土地情報DB の巡回リスト（v2.2.366 新規）。「土地情報の取り込み状況」（EstateImportStatus.tsx。Master だけ）の下に出す。
 *
 * ─────────────────────────────────────────────
 *   読む：② estate_patrol_list（GET）。書く：② estate_patrol_save（POST・Master。応答は直したあとの一覧）。features/estateDb/patrol.ts。
 *   社員の拡張機能のポップアップに、ここで有効にした一覧ページが並ぶ（開くのは社員のクリックだけ）。
 * ⚠️ URL は3サイトの土地の一覧ページだけ（サイトは ② が URL から決める）。
 * ⚠️ 表の見た目は親の eis_ のクラスを使う（同じ画面の中だけで使う部品）。入力欄だけ接頭辞 epl_。
 * ─────────────────────────────────────────────
 */
type Site = 'athome' | 'suumo' | 'homes';
const SITE_LABEL: Record<Site, string> = { athome: 'アットホーム', suumo: 'SUUMO', homes: "HOME'S" };

interface PatrolRow {
    id: number;
    site: Site;
    label: string;
    url: string;
    sort: number;
    enabled: boolean;
    lastAt: string | null;
    lastStaff: string;
}
interface PatrolData {
    status: 'ok';
    recentDays: number;
    rows: PatrolRow[];
}
interface Form {
    id?: number;
    label: string;
    url: string;
    sort: string;
    enabled: boolean;
}

const EMPTY_FORM: Form = { label: '', url: '', sort: '', enabled: true };
const NO_PARAMS = {};

const messageOf = (e: unknown): string =>
    (e as { response?: { data?: { message?: string } } }).response?.data?.message ?? '保存できませんでした。時間をおいてやり直してください。';

const EstatePatrolList = () => {
    const { data, loading, error } = useGatewayGet<PatrolData>('estate_patrol_list', NO_PARAMS);
    /** 保存・削除のあとの一覧（② の応答）。それまでは読み込んだ一覧 */
    const [saved, setSaved] = useState<PatrolRow[] | null>(null);
    const [form, setForm] = useState<Form>(EMPTY_FORM);
    const [busy, setBusy] = useState(false);
    const [saveError, setSaveError] = useState('');
    const rows = saved ?? data?.rows ?? [];

    const send = async (body: Record<string, unknown>): Promise<boolean> => {
        setBusy(true);
        setSaveError('');
        try {
            const res = await apiClient.post('', { request: 'estate_patrol_save', ...body });
            const next = (res?.data as { rows?: PatrolRow[] } | undefined)?.rows;
            if (!Array.isArray(next)) throw new Error('invalid estate_patrol_save response');
            setSaved(next);
            return true;
        } catch (e) {
            console.error('estate_patrol_save に失敗しました:', e);
            setSaveError(messageOf(e));
            return false;
        } finally {
            setBusy(false);
        }
    };

    const save = async () => {
        const ok = await send({ action: 'save', ...(form.id ? { id: form.id } : {}), label: form.label, url: form.url, sort: form.sort || '0', enabled: form.enabled ? 1 : 0 });
        if (ok) setForm(EMPTY_FORM);
    };
    const remove = async (row: PatrolRow) => {
        if (!window.confirm(`巡回リストから「${row.label}」を消しますか？`)) return;
        if (await send({ action: 'delete', id: row.id }) && form.id === row.id) setForm(EMPTY_FORM);
    };

    return (
        <>
            <style>{`
                .epl_form { display: flex; gap: 8px; align-items: flex-end; flex-wrap: wrap; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; }
                .epl_label { font-size: 11px; color: #6b7280; margin-bottom: 2px; }
                .epl_check { display: flex; align-items: center; gap: 5px; font-size: 12px; height: 31px; }
                .epl_off { color: #9ca3af; }
                .epl_btn { border: none; background: none; padding: 0; color: #1d4ed8; cursor: pointer; font: inherit; margin-right: 10px; white-space: nowrap; }
                .epl_btn.is_danger { color: #b91c1c; }
            `}</style>
            <div className="eis_h">巡回リスト（拡張機能のポップアップに出す一覧ページ）</div>
            <div className="eis_note">
                社員は拡張機能のアイコンからこの一覧を開けます（開くのは社員のクリックだけで、自動では回りません）。
                「最後に取り込んだ」は、その URL で始まる一覧ページを社員が開いて取り込んだ日時です（直近{data?.recentDays ?? 60}日）。
            </div>
            {error !== '' && <div className="eis_error" role="alert">巡回リストを読み込めません。（{error}）</div>}
            <div className="epl_form">
                <div>
                    <div className="epl_label">表示名</div>
                    <input className="form-control form-control-sm" style={{ width: 200 }} value={form.label} maxLength={100} aria-label="表示名"
                        onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} />
                </div>
                <div style={{ flex: '1 1 320px' }}>
                    <div className="epl_label">一覧ページの URL（アットホーム・SUUMO・HOME'S の土地の一覧）</div>
                    <input className="form-control form-control-sm" value={form.url} maxLength={500} aria-label="URL" placeholder="https://www.athome.co.jp/tochi/kagoshima/kagoshima-city/list/"
                        onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))} />
                </div>
                <div>
                    <div className="epl_label">並び順</div>
                    <input type="number" min={0} className="form-control form-control-sm" style={{ width: 80 }} value={form.sort} aria-label="並び順"
                        onChange={(e) => setForm((f) => ({ ...f, sort: e.target.value }))} />
                </div>
                <label className="epl_check">
                    <input type="checkbox" checked={form.enabled} onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))} />
                    拡張機能に出す
                </label>
                <button type="button" className="btn btn-sm btn-primary" disabled={busy || form.label.trim() === '' || form.url.trim() === ''} onClick={() => void save()}>
                    {form.id ? '保存' : '追加'}
                </button>
                {form.id && <button type="button" className="btn btn-sm btn-outline-secondary" disabled={busy} onClick={() => setForm(EMPTY_FORM)}>やめる</button>}
            </div>
            {saveError !== '' && <div className="eis_error" role="alert">{saveError}</div>}
            <div className="eis_table_wrap">
                <table className="eis_table">
                    <thead>
                        <tr>
                            <th className="eis_th eis_num">並び順</th>
                            <th className="eis_th">表示名</th>
                            <th className="eis_th">サイト</th>
                            <th className="eis_th">URL</th>
                            <th className="eis_th">最後に取り込んだ</th>
                            <th className="eis_th">操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading && rows.length === 0 && <tr><td className="eis_td eis_empty" colSpan={6}>読み込み中…</td></tr>}
                        {!loading && rows.length === 0 && <tr><td className="eis_td eis_empty" colSpan={6}>巡回リストはまだありません</td></tr>}
                        {rows.map((r) => (
                            <tr key={r.id} className={`eis_row${r.enabled ? '' : ' epl_off'}`}>
                                <td className="eis_td eis_num">{r.sort}</td>
                                <td className="eis_td">{r.label}{!r.enabled && <div className="eis_sub">拡張機能に出さない</div>}</td>
                                <td className="eis_td">{SITE_LABEL[r.site] ?? r.site}</td>
                                <td className="eis_td"><a className="eis_url" href={r.url} target="_blank" rel="noopener noreferrer">{r.url}</a></td>
                                <td className="eis_td eis_time">{r.lastAt ?? <span className="eis_sub">まだありません</span>}{r.lastStaff && <div className="eis_sub">{r.lastStaff}</div>}</td>
                                <td className="eis_td">
                                    <button type="button" className="epl_btn" disabled={busy}
                                        onClick={() => setForm({ id: r.id, label: r.label, url: r.url, sort: String(r.sort), enabled: r.enabled })}>直す</button>
                                    <button type="button" className="epl_btn is_danger" disabled={busy} onClick={() => void remove(r)}>消す</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
};

export default EstatePatrolList;
