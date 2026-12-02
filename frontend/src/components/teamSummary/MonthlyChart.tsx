import React from 'react';
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import DataLoading from '../../shared/ui/DataLoading';
import { KPI_COLORS } from './teamSummaryStyle';

/**
 * チームサマリー ④ 月ごとの KPI（縦棒：総反響・来場・次アポ・契約／折れ線：達成率）。
 * ⚠️ 契約と目標は全社報告用フォーマットと同じ数え方（建売は仲介契約も足す）。達成率 ＝ 契約 ÷ 契約目標。目標が0の月は出さない。
 */
export type MonthlyRow = {
    month: string; register: number; interview: number; appointment: number; contract: number; broker: number;
    target: number; achievement: number | null;
};

const MonthlyChart: React.FC<{ rows: MonthlyRow[] | null; loading: boolean; error: string }> = ({ rows, loading, error }) => {
    if (error) return <div className="ts_error">{error}</div>;
    if (loading && !rows) return <DataLoading variant="block" />;
    const data = rows ?? [];
    const sum = data.reduce((a, r) => ({ contract: a.contract + r.contract, target: a.target + r.target }), { contract: 0, target: 0 });
    return (
        <div style={{ opacity: loading ? 0.6 : 1 }}>
            <div className="ts_note mb-1">
                期間の契約 <b>{sum.contract.toLocaleString()}</b> 件 ／ 契約目標 <b>{sum.target.toLocaleString()}</b> 件
                {sum.target > 0 && <> ／ 達成率 <b>{(Math.round((sum.contract / sum.target) * 1000) / 10).toFixed(1)}%</b></>}
            </div>
            <div style={{ width: '100%', height: 320 }}>
                <ResponsiveContainer>
                    <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -10 }}>
                        <CartesianGrid stroke="#f1f5f9" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280' }} />
                        <YAxis yAxisId="n" tick={{ fontSize: 11, fill: '#6b7280' }} allowDecimals={false} label={{ value: '人', position: 'insideTopLeft', fontSize: 11, fill: '#6b7280', dx: 14, dy: -6 }} />
                        <YAxis yAxisId="pct" orientation="right" tick={{ fontSize: 11, fill: '#6b7280' }} unit="%" />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#e5e7eb' }}
                            formatter={(v: unknown, name: unknown) => [name === '達成率' ? (v === null || v === undefined ? '―' : `${v}%`) : Number(v).toLocaleString(), String(name)]} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar yAxisId="n" dataKey="register" name="総反響" fill={KPI_COLORS.register} radius={[3, 3, 0, 0]} />
                        <Bar yAxisId="n" dataKey="interview" name="来場" fill={KPI_COLORS.interview} radius={[3, 3, 0, 0]} />
                        <Bar yAxisId="n" dataKey="appointment" name="次アポ" fill={KPI_COLORS.appointment} radius={[3, 3, 0, 0]} />
                        <Bar yAxisId="n" dataKey="contract" name="契約" fill={KPI_COLORS.contract} radius={[3, 3, 0, 0]} />
                        <Line yAxisId="pct" type="linear" dataKey="achievement" name="達成率" stroke={KPI_COLORS.achievement} strokeWidth={2} dot={{ r: 3 }} connectNulls />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default MonthlyChart;
