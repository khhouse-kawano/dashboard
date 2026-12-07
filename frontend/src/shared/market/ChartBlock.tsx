import React from 'react';
import { ResponsiveContainer } from 'recharts';
import { INK } from './chartTheme';

/**
 * グラフ1枚ぶんの枠（見出し・注記・高さ）。v2.2.356 で market/MarketDetailModal.tsx から切り出した。
 *
 * ⚠️ 子は recharts のグラフ1つ（ResponsiveContainer で包む）。
 * 使っている画面：マーケット情報の詳細・チームサマリーの市況情報
 *
 * @example
 *   <ChartBlock title="人口ピラミッド" note="左が男性、右が女性" height={480}><BarChart …/></ChartBlock>
 */
const ChartBlock: React.FC<{
  title: string;
  note?: string;
  height?: number;
  children: React.ReactElement;
}> = ({ title, note, height = 260, children }) => (
  <div className="mb-4">
    <div style={{ fontSize: '12px', fontWeight: 600, color: INK.primary }}>{title}</div>
    {note !== undefined && <div style={{ fontSize: '10px', color: INK.muted }}>{note}</div>}
    <div style={{ width: '100%', height: `${height}px`, marginTop: '6px' }}>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  </div>
);

export default ChartBlock;
