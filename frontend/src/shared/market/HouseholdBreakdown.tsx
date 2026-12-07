import React from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import ChartBlock from './ChartBlock';
import { HOUSEHOLD_GROUP_COLOR, INK, axisTick, formatCount, legendStyle, tooltipStyle } from './chartTheme';
import { HOUSE_KIND_LABELS } from './marketData';
import type { HouseholdDetailRow, HouseholdGroupRow } from './marketData';
import { useOnceStyle } from '../ui/useOnceStyle';

/**
 * 世帯構成（3つにまとめた横棒）と11区分の内訳表（v2.2.356 で market/MarketDetailModal.tsx から切り出した）。
 *
 * ⚠️ 行は marketData.ts の toHouseholds で作る。
 * ⚠️ 表の見た目は GoogleReview.tsx に合わせる（接頭辞 hh_。useOnceStyle で1回だけ入れる）。以前は react-bootstrap の Table（bordered striped）。
 * ⚠️ v2.2.357 接頭辞を hb_ から hh_ に変えた（hb_ は shared/ui/HintBubble.tsx が使っていて、.hb_wrap が重なり、画面の上のブックマークの☆に枠とスクロールバーが出た）。
 * 使っている画面：マーケット情報の詳細・チームサマリーの市況情報
 */
const CSS = `
.hh_title { font-size: 12px; font-weight: 600; color: ${INK.primary}; margin-bottom: 6px; }
.hh_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; }
.hh_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 11px; }
.hh_table th { position: sticky; top: 0; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 6px 10px; font-weight: 700; color: #4b5563; white-space: nowrap; text-align: left; }
.hh_table td { border-bottom: 1px solid #f1f5f9; padding: 5px 10px; }
.hh_table tr:last-child td { border-bottom: none; }
.hh_table .hh_num { text-align: right; font-variant-numeric: tabular-nums; }
`;

const HouseholdBreakdown: React.FC<{ groups: HouseholdGroupRow[]; detail: HouseholdDetailRow[] }> = ({ groups, detail }) => {
  useOnceStyle('household-breakdown', CSS);
  return (
    <>
      <ChartBlock title="世帯構成" note="賃貸は長屋建と共同住宅の合算。内訳は下表を参照" height={220}>
        <BarChart data={groups} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 8 }} barGap={2}>
          <CartesianGrid stroke={INK.grid} horizontal={false} />
          <XAxis type="number" tick={axisTick} tickLine={false} axisLine={{ stroke: INK.grid }} tickFormatter={(v: number) => formatCount(v)} />
          <YAxis type="category" dataKey="kind" tick={axisTick} tickLine={false} axisLine={false} width={52} />
          <Tooltip {...tooltipStyle} formatter={(v: number) => formatCount(v)} />
          <Legend wrapperStyle={legendStyle} iconType="square" iconSize={10} />
          <Bar dataKey="single" name="単身" fill={HOUSEHOLD_GROUP_COLOR.single} radius={[0, 3, 3, 0]} />
          <Bar dataKey="couple" name="夫婦のみ" fill={HOUSEHOLD_GROUP_COLOR.couple} radius={[0, 3, 3, 0]} />
          <Bar dataKey="withChild" name="夫婦＋子" fill={HOUSEHOLD_GROUP_COLOR.withChild} radius={[0, 3, 3, 0]} />
        </BarChart>
      </ChartBlock>
      {/* グラフでは3つに畳んでいるので、11区分の実数はここで見せる */}
      <div className="hh_title">世帯構成の内訳</div>
      <div className="hh_wrap">
        <table className="hh_table">
          <thead>
            <tr>
              <th>家族類型</th>
              {HOUSE_KIND_LABELS.map((kind) => <th key={kind} className="hh_num">{kind}</th>)}
            </tr>
          </thead>
          <tbody>
            {detail.map((entry) => (
              <tr key={entry.key}>
                <td>{entry.label}</td>
                {HOUSE_KIND_LABELS.map((kind) => <td key={kind} className="hh_num">{formatCount(entry.values[kind] ?? 0)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default HouseholdBreakdown;
