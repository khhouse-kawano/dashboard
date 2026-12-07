import React from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import ChartBlock from './ChartBlock';
import { GENDER_COLOR, INK, axisTick, formatCount, legendStyle, tooltipStyle } from './chartTheme';
import type { PyramidRow } from './marketData';

/**
 * 人口ピラミッド（v2.2.356 で market/MarketDetailModal.tsx から切り出した。見た目は同じ）。
 *
 * ⚠️ 行は marketData.ts の toPyramid で作る（男は負の値。軸・ツールチップは絶対値で出す）。
 * 使っている画面：マーケット情報の詳細・チームサマリーの市況情報
 */
const PopulationPyramid: React.FC<{ data: PyramidRow[]; title?: string; height?: number }> = ({ data, title = '人口ピラミッド', height = 480 }) => (
  <ChartBlock title={title} note="左が男性、右が女性" height={height}>
    <BarChart data={data} layout="vertical" stackOffset="sign" margin={{ top: 4, right: 16, bottom: 0, left: 8 }} barCategoryGap={2}>
      <CartesianGrid stroke={INK.grid} horizontal={false} />
      <XAxis type="number" tick={axisTick} tickLine={false} axisLine={{ stroke: INK.grid }} tickFormatter={(v: number) => formatCount(Math.abs(v))} />
      <YAxis type="category" dataKey="age" tick={axisTick} tickLine={false} axisLine={false} width={44} interval={0} />
      <Tooltip {...tooltipStyle} formatter={(v: number, name: string) => [formatCount(Math.abs(v)), name]} labelFormatter={(label: string) => `${label}歳`} />
      <Legend wrapperStyle={legendStyle} iconType="square" iconSize={10} />
      <Bar dataKey="male" name="男性" fill={GENDER_COLOR.male} stackId="pyramid" />
      <Bar dataKey="female" name="女性" fill={GENDER_COLOR.female} stackId="pyramid" />
    </BarChart>
  </ChartBlock>
);

export default PopulationPyramid;
