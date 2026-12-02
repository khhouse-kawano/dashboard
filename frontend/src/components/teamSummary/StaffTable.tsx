import React from 'react';
import DataLoading from '../../shared/ui/DataLoading';
import { useSortable } from './teamSummaryRules';

/**
 * チームサマリー ⑤ 担当者ごとの月ごとの来場・次アポ・契約（商談記録 interview_sheet の日付）。
 * ⚠️ ② は月ごとの値を [来場, 次アポ, 契約] の配列で返す（転送量を抑えるため）。
 * ⚠️ 担当者は記録に担当者が無いときはそのお客様の担当営業（② が決める）。
 */
export type StaffData = { months: string[]; rows: { staff: string; months: number[][]; total: number[] }[] };
const LABELS = ['来場', '次アポ', '契約'];

const StaffTable: React.FC<{ data: StaffData | null; loading: boolean; error: string }> = ({ data, loading, error }) => {
    const flat = (data?.rows ?? []).map((r) => ({ staff: r.staff, interview: r.total[0], appointment: r.total[1], contract: r.total[2], r }));
    const { sorted, toggle, mark } = useSortable(flat, { key: 'contract', dir: 'desc' });
    if (error) return <div className="ts_error">{error}</div>;
    if (loading && !data) return <DataLoading variant="block" />;
    const months = data?.months ?? [];
    return (
        <div className="ts_table_wrap" style={{ opacity: loading ? 0.6 : 1 }}>
            <table className="ts_table">
                <thead>
                    <tr>
                        <th rowSpan={2}><button type="button" className="ts_sort" onClick={() => toggle('staff', 'asc')}>担当者<span className="ts_mark">{mark('staff')}</span></button></th>
                        <th colSpan={3} style={{ textAlign: 'center' }}>期間の合計</th>
                        {months.map((m) => <th key={m} colSpan={3} style={{ textAlign: 'center', borderLeft: '2px solid #e5e7eb' }}>{m}</th>)}
                    </tr>
                    <tr>
                        {(['interview', 'appointment', 'contract'] as const).map((k, i) => (
                            <th key={k} style={{ top: 30 }}><button type="button" className="ts_sort" onClick={() => toggle(k)}>{LABELS[i]}<span className="ts_mark">{mark(k)}</span></button></th>
                        ))}
                        {months.map((m) => LABELS.map((l, i) => <th key={`${m}-${l}`} style={{ top: 30, ...(i === 0 ? { borderLeft: '2px solid #e5e7eb' } : {}) }}>{l}</th>))}
                    </tr>
                </thead>
                <tbody>
                    {sorted.length === 0 && <tr><td colSpan={3 + months.length * 3 + 1} style={{ textAlign: 'center', color: '#9ca3af' }}>該当するデータがありません</td></tr>}
                    {sorted.map((x) => (
                        <tr key={x.staff}>
                            <td>{x.staff}</td>
                            {[x.interview, x.appointment, x.contract].map((v, i) => <td key={i} className={v === 0 ? 'ts_zero' : ''} style={{ fontWeight: 700 }}>{v}</td>)}
                            {x.r.months.map((cells, mi) => cells.map((v, i) => (
                                <td key={`${mi}-${i}`} className={[i === 0 ? 'ts_group' : '', v === 0 ? 'ts_zero' : ''].join(' ').trim()}>{v}</td>
                            )))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default StaffTable;
