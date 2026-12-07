import React from 'react';
import type { Filter } from './accessLogFormat';

/**
 * アクセス記録の絞り込み（期間・担当者・キーワード）と、いま掛かっている絞り込みの札（v2.2.355 で AccessLog.tsx から分けた）。
 *
 * ⚠️ 入力欄の値（filter）は親が持つ。期間・キーワードは「表示」か Enter で、担当者は選んだときに確定する（onApply）。
 * ⚠️ 札を押すと、その絞り込みを外す。
 */
type Props = {
    filter: Filter;
    onChange: (patch: Partial<Filter>) => void;
    /** 入力欄の値を条件に移す（patch はそのとき一緒に変える値） */
    onApply: (patch?: Partial<Filter>) => void;
    staffNames: string[];
    loading: boolean;
    screenName: (path: string) => string;
};

const AccessLogFilterBar: React.FC<Props> = ({ filter, onChange, onApply, staffNames, loading, screenName }) => (
    <>
        <div className="al_bar">
            <div>
                <div className="al_label">期間</div>
                <div className="d-flex align-items-center gap-1">
                    <input type="date" className="form-control form-control-sm" style={{ width: 140 }} value={filter.from}
                        onChange={(e) => onChange({ from: e.target.value })} aria-label="期間の始め" />
                    <span className="al_note">〜</span>
                    <input type="date" className="form-control form-control-sm" style={{ width: 140 }} value={filter.to}
                        onChange={(e) => onChange({ to: e.target.value })} aria-label="期間の終わり" />
                </div>
            </div>
            <div>
                <div className="al_label">担当者</div>
                <select className="form-select form-select-sm" style={{ width: 160 }} value={filter.staff}
                    onChange={(e) => onApply({ staff: e.target.value })} aria-label="担当者">
                    <option value="">すべて</option>
                    {staffNames.map((n) => <option key={n} value={n}>{n}</option>)}
                    {filter.staff !== '' && !staffNames.includes(filter.staff) && <option value={filter.staff}>{filter.staff}</option>}
                </select>
            </div>
            <div>
                <div className="al_label">キーワード</div>
                <input className="form-control form-control-sm" style={{ width: 200 }} value={filter.q} placeholder="名前・URL・IP の一部"
                    onChange={(e) => onChange({ q: e.target.value })}
                    onKeyDown={(e) => { if (e.key === 'Enter') onApply(); }} aria-label="キーワード" />
            </div>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => onApply()} disabled={loading}>
                {loading ? '読み込み中…' : '表示'}
            </button>
        </div>

        {(filter.path !== '' || filter.staff !== '') && (
            <div className="al_chips">
                <span className="al_note">絞り込み（押すと外す）:</span>
                {filter.staff !== '' && <button type="button" className="al_chip" onClick={() => onApply({ staff: '' })}>担当者：{filter.staff} ✕</button>}
                {filter.path !== '' && (
                    <button type="button" className="al_chip" onClick={() => onApply({ path: '' })}>
                        画面：{screenName(filter.path) || filter.path} ✕
                    </button>
                )}
            </div>
        )}
    </>
);

export default AccessLogFilterBar;
