import React from 'react';
import { CartesianGrid, LabelList, ReferenceArea, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts';

/**
 * 4象限の散布図（v2.2.344 新規。マーケティング用の「来場率 × 目標達成率」で作った）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 何を軸にするか・境目・象限の名前と色は呼ぶ側が決める（この部品は描くだけ。BI の画面で使い回すため）。
 * ⚠️ 境目（xLine・yLine）で4つに分け、象限ごとに薄い地色と名前を出す。点には名前（label）を付ける。
 * ⚠️ 軸は 0 から。上は「いちばん大きい点」と「境目の 1.25 倍」の大きいほうを 10 刻みで切り上げる（境目が端に寄りすぎない）。
 * ⚠️ 点を押すと onSelect（表の行へ移るなど）。選んだ点（selectedId）は枠を太くする。
 * ⚠️ 値が無い点（目標0で率が出ない店舗など）は呼ぶ側で除く。
 *
 * @example
 *   <QuadrantChart points={[{ id: 'a', label: '鹿児島', x: 120, y: 80, color: '#2563eb' }]}
 *     xLine={100} yLine={100} xLabel="来場率" yLabel="目標達成率"
 *     quadrants={{ topRight: { label: '良好', color: '#16a34a' }, topLeft: …, bottomRight: …, bottomLeft: … }} />
 * ─────────────────────────────────────────────
 */
export type QuadrantPoint = { id: string; label: string; x: number; y: number; color: string };
export type QuadrantArea = { label: string; color: string };
export type QuadrantKey = 'topRight' | 'topLeft' | 'bottomRight' | 'bottomLeft';

type Props = {
    points: QuadrantPoint[];
    xLine: number;
    yLine: number;
    xLabel: string;
    yLabel: string;
    quadrants: Record<QuadrantKey, QuadrantArea>;
    /** 目盛り・境目の書き方（既定は「%」付き） */
    format?: (v: number) => string;
    height?: number;
    selectedId?: string | null;
    onSelect?: (id: string) => void;
    /** 点にかざしたときの中身（既定は名前と2つの値） */
    renderTooltip?: (point: QuadrantPoint) => React.ReactNode;
};

const pct = (v: number): string => `${Math.round(v * 10) / 10}%`;
const niceMax = (values: number[], line: number): number => Math.max(10, Math.ceil(Math.max(...values, line * 1.25) / 10) * 10);

/** 象限の名前を置く位置（その象限の外側の角） */
const LABEL_POSITION: Record<QuadrantKey, 'insideTopRight' | 'insideTopLeft' | 'insideBottomRight' | 'insideBottomLeft'> = {
    topRight: 'insideTopRight', topLeft: 'insideTopLeft', bottomRight: 'insideBottomRight', bottomLeft: 'insideBottomLeft',
};

const QuadrantChart: React.FC<Props> = ({ points, xLine, yLine, xLabel, yLabel, quadrants, format = pct, height = 420, selectedId = null, onSelect, renderTooltip }) => {
    const xMax = niceMax(points.map(p => p.x), xLine);
    const yMax = niceMax(points.map(p => p.y), yLine);
    const areas: { key: QuadrantKey; x1: number; x2: number; y1: number; y2: number }[] = [
        { key: 'topRight', x1: xLine, x2: xMax, y1: yLine, y2: yMax },
        { key: 'topLeft', x1: 0, x2: xLine, y1: yLine, y2: yMax },
        { key: 'bottomRight', x1: xLine, x2: xMax, y1: 0, y2: yLine },
        { key: 'bottomLeft', x1: 0, x2: xLine, y1: 0, y2: yLine },
    ];
    const tooltip = ({ active, payload }: { active?: boolean; payload?: readonly { payload?: unknown }[] }) => {
        const p = active ? (payload?.[0]?.payload as QuadrantPoint | undefined) : undefined;
        if (!p) return null;
        return (
            <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '6px 10px', fontSize: 12, boxShadow: '0 2px 8px rgba(15,23,42,.08)' }}>
                {renderTooltip ? renderTooltip(p) : <>
                    <div style={{ fontWeight: 700 }}>{p.label}</div>
                    <div>{xLabel} {format(p.x)} ／ {yLabel} {format(p.y)}</div>
                </>}
            </div>
        );
    };
    return (
        <div style={{ width: '100%', height }}>
            <ResponsiveContainer>
                <ScatterChart margin={{ top: 16, right: 24, bottom: 24, left: 8 }}>
                    <CartesianGrid stroke="#f1f5f9" />
                    {areas.map(a => (
                        <ReferenceArea key={a.key} x1={a.x1} x2={a.x2} y1={a.y1} y2={a.y2} fill={quadrants[a.key].color} fillOpacity={0.07} stroke="none"
                            label={{ value: quadrants[a.key].label, position: LABEL_POSITION[a.key], fill: quadrants[a.key].color, fontSize: 13, fontWeight: 700 }} />
                    ))}
                    <XAxis type="number" dataKey="x" domain={[0, xMax]} tickFormatter={format} tick={{ fontSize: 11, fill: '#6b7280' }}
                        label={{ value: xLabel, position: 'insideBottom', offset: -14, fontSize: 12, fill: '#4b5563', fontWeight: 700 }} />
                    <YAxis type="number" dataKey="y" domain={[0, yMax]} tickFormatter={format} tick={{ fontSize: 11, fill: '#6b7280' }}
                        label={{ value: yLabel, angle: -90, position: 'insideLeft', fontSize: 12, fill: '#4b5563', fontWeight: 700 }} />
                    <ReferenceLine x={xLine} stroke="#64748b" strokeDasharray="4 3" label={{ value: format(xLine), position: 'top', fontSize: 10, fill: '#64748b' }} />
                    <ReferenceLine y={yLine} stroke="#64748b" strokeDasharray="4 3" label={{ value: format(yLine), position: 'right', fontSize: 10, fill: '#64748b' }} />
                    <Tooltip content={tooltip} cursor={{ strokeDasharray: '3 3' }} />
                    {/* ⚠️ 押したときは点の丸で受ける（Scatter の onClick は recharts の版で渡る値の形が違うため） */}
                    <Scatter data={points} isAnimationActive={false}
                        shape={(props: unknown) => {
                            const { cx, cy, payload } = props as { cx: number; cy: number; payload: QuadrantPoint };
                            const selected = payload.id === selectedId;
                            return <circle cx={cx} cy={cy} r={selected ? 8 : 6} fill={payload.color} fillOpacity={0.85} data-point-id={payload.id}
                                stroke={selected ? '#0f172a' : '#fff'} strokeWidth={selected ? 2.5 : 1.5} style={{ cursor: onSelect ? 'pointer' : 'default' }}
                                onClick={onSelect ? () => onSelect(payload.id) : undefined} />;
                        }}>
                        <LabelList dataKey="label" position="top" offset={8} style={{ fontSize: 10, fill: '#374151', pointerEvents: 'none' }} />
                    </Scatter>
                </ScatterChart>
            </ResponsiveContainer>
        </div>
    );
};

export default QuadrantChart;
