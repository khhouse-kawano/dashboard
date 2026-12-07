import React, { useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import Tab from 'react-bootstrap/Tab';
import Tabs from 'react-bootstrap/Tabs';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
// ⚠️ v2.2.356 グラフの色・枠・人口ピラミッド・世帯構成は shared/market/（チームサマリーの市況情報と同じ部品）
import {
  CATEGORY_COLOR,
  FUNNEL_COLOR,
  INK,
  axisTick,
  formatCount,
  formatShare,
  legendStyle,
  tooltipStyle,
} from '../../shared/market/chartTheme';
import ChartBlock from '../../shared/market/ChartBlock';
import PopulationPyramid from '../../shared/market/PopulationPyramid';
import HouseholdBreakdown from '../../shared/market/HouseholdBreakdown';
import { useMarketDetail } from './useMarketDetail';
import type { CategorySummary, MarketData, MarketFilter, MarketRow } from './types';

/**
 * 商圏1件の詳細。
 *
 * 旧実装からの主な変更
 *   - 6枚のグラフを縦に積んでいたのをタブで分けた。1画面に収まらず、
 *     どのグラフが何のものか分からなくなっていたため。
 *   - 円グラフ（11区分×3枚）をやめた。11色は見分けがつかず、
 *     ラベルも重なって読めなかった。3グループの横棒＋内訳表に置き換えている。
 *   - 世代別人口の3系列棒グラフを人口ピラミッドにした。
 *   - シェアの推移を独立したグラフにした。KHG着工とエリア着工は桁が違うので
 *     同じ図に重ねると片方が潰れる（2軸にするのは誤読のもとなので採らない）。
 *   - 開いていなくても AI 分析の POST が走っていたのを、押したときだけにした。
 */

const AI_ENDPOINT = 'https://sync-pg-cloud-9f739ab131ed.herokuapp.com/api/areasummary';

type Props = {
  data: MarketData;
  filter: MarketFilter;
  row: MarketRow | null;
  onClose: () => void;
};

/** 期間の見せ方。月次は '2025-01' を '2025/01'、年次は '2024' のまま。 */
const formatPeriod = (period: string): string => period.replace('-', '/');

// ---------------------------------------------------------------------------
// 小さな部品
// ---------------------------------------------------------------------------

/** 数値ひとつぶんのカード */
const StatTile: React.FC<{ label: string; value: string; accent?: string }> = ({
  label,
  value,
  accent,
}) => (
  <div className="px-3 py-2 border rounded" style={{ minWidth: '92px', flex: '1 1 92px' }}>
    <div style={{ fontSize: '10px', color: INK.muted }}>{label}</div>
    <div style={{ fontSize: '17px', fontWeight: 700, color: accent ?? INK.primary }}>{value}</div>
  </div>
);

/** 注文／建売それぞれのKPI一式 */
const SummaryTiles: React.FC<{ title: string; summary: CategorySummary; color: string }> = ({
  title,
  summary,
  color,
}) => (
  <div className="mb-3">
    <div className="d-flex align-items-center mb-2" style={{ fontSize: '12px', fontWeight: 600 }}>
      {/* 色は凡例代わりの小さな四角で示し、文字自体はインクの色のままにする */}
      <span
        className="d-inline-block me-2 rounded"
        style={{ width: '10px', height: '10px', backgroundColor: color }}
      />
      {title}
    </div>
    <div className="d-flex flex-wrap gap-2">
      <StatTile label="反響" value={formatCount(summary.register)} />
      <StatTile label="来場" value={formatCount(summary.visit)} />
      <StatTile label="契約" value={formatCount(summary.contract)} />
      <StatTile label="KHG着工" value={formatCount(summary.construction)} />
      <StatTile label="エリア着工" value={formatCount(summary.areaConstruction)} />
      <StatTile label="KHGシェア" value={formatShare(summary.share)} accent={color} />
    </div>
  </div>
);

/** 反響〜契約の推移。注文と建売を同じ形で並べて比べられるようにする。 */
const FunnelChart: React.FC<{
  title: string;
  data: Record<string, number | string>[];
  keys: { register: string; visit: string; contract: string };
}> = ({ title, data, keys }) => (
  <ChartBlock title={title}>
    <LineChart data={data} margin={{ top: 4, right: 12, bottom: 0, left: -18 }}>
      <CartesianGrid stroke={INK.grid} vertical={false} />
      <XAxis dataKey="period" tick={axisTick} tickFormatter={formatPeriod} tickLine={false} axisLine={{ stroke: INK.grid }} />
      <YAxis tick={axisTick} allowDecimals={false} tickLine={false} axisLine={false} width={52} />
      <Tooltip
        {...tooltipStyle}
        labelFormatter={formatPeriod}
        formatter={(value: number) => formatCount(value)}
      />
      <Legend wrapperStyle={legendStyle} iconType="plainline" iconSize={14} />
      <Line type="monotone" dataKey={keys.register} name="反響" stroke={FUNNEL_COLOR.register} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
      <Line type="monotone" dataKey={keys.visit} name="来場" stroke={FUNNEL_COLOR.visit} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
      <Line type="monotone" dataKey={keys.contract} name="契約" stroke={FUNNEL_COLOR.contract} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
    </LineChart>
  </ChartBlock>
);

// ---------------------------------------------------------------------------
// 本体
// ---------------------------------------------------------------------------

const MarketDetailModal: React.FC<Props> = ({ data, filter, row, onClose }) => {
  const [aiState, setAiState] = useState<{
    loading: boolean;
    html: string | null;
    error: string | null;
  }>({ loading: false, html: null, error: null });

  const detail = useMarketDetail(data, filter, row);

  const close = (): void => {
    setAiState({ loading: false, html: null, error: null });
    onClose();
  };

  const title = row === null ? '' : row.isTotal ? `${row.pref}全域` : row.label;
  const periodLabel =
    filter.periodFrom === null || filter.periodTo === null
      ? '全期間'
      : `${formatPeriod(filter.periodFrom)} 〜 ${formatPeriod(filter.periodTo)}`;

  return (
    <Modal show={row !== null} onHide={close} size="xl" scrollable>
      <Modal.Header closeButton>
        <Modal.Title style={{ fontSize: '15px' }}>
          {title}
          <span className="ms-2" style={{ fontSize: '11px', color: INK.muted, fontWeight: 400 }}>
            {periodLabel}（{filter.periodType === 'year' ? '年次' : '月次'}）
          </span>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {row !== null && detail !== null && (
          <>
            {/* ---- KPI。タブを切り替えても常に見える位置に置く ---- */}
            <SummaryTiles title="KHG注文営業" summary={row.order} color={CATEGORY_COLOR.注文} />
            <SummaryTiles title="KHG建売営業" summary={row.spec} color={CATEGORY_COLOR.建売} />

            <div className="d-flex flex-wrap gap-2 mb-3">
              <StatTile label="人口計" value={formatCount(row.population)} />
              <StatTile
                label="世帯数"
                value={row.households === null ? '-' : formatCount(row.households)}
              />
            </div>

            {aiState.html !== null && (
              <div className="mb-4">
                <div style={{ fontSize: '12px', fontWeight: 600 }}>AIによる市場分析結果</div>
                {/* サーバーが整形済みHTMLを返す既存仕様に合わせている */}
                <div className="comment mt-2" dangerouslySetInnerHTML={{ __html: aiState.html }} />
              </div>
            )}

            <Tabs defaultActiveKey="funnel" className="mb-3" style={{ fontSize: '12px' }}>
              {/* ------------------------------------------------------- */}
              <Tab eventKey="funnel" title="反響の推移">
                <FunnelChart
                  title="注文営業"
                  data={detail.funnelTrend}
                  keys={{ register: 'orderRegister', visit: 'orderVisit', contract: 'orderContract' }}
                />
                <FunnelChart
                  title="建売営業"
                  data={detail.funnelTrend}
                  keys={{ register: 'specRegister', visit: 'specVisit', contract: 'specContract' }}
                />
              </Tab>

              {/* ------------------------------------------------------- */}
              <Tab eventKey="construction" title="着工とシェア">
                <ChartBlock
                  title="エリア全体の着工棟数（e-Stat）"
                  note="持家は注文住宅、分譲は建売のシェアの分母にあたる"
                >
                  <LineChart data={detail.areaTrend} margin={{ top: 4, right: 12, bottom: 0, left: -18 }}>
                    <CartesianGrid stroke={INK.grid} vertical={false} />
                    <XAxis dataKey="period" tick={axisTick} tickFormatter={formatPeriod} tickLine={false} axisLine={{ stroke: INK.grid }} />
                    <YAxis tick={axisTick} allowDecimals={false} tickLine={false} axisLine={false} width={52} />
                    <Tooltip {...tooltipStyle} labelFormatter={formatPeriod} formatter={(v: number) => formatCount(v)} />
                    <Legend wrapperStyle={legendStyle} iconType="plainline" iconSize={14} />
                    <Line type="monotone" dataKey="owner" name="持家" stroke={CATEGORY_COLOR.注文} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                    <Line type="monotone" dataKey="condominiums" name="分譲" stroke={CATEGORY_COLOR.建売} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                  </LineChart>
                </ChartBlock>

                <ChartBlock
                  title="KHGシェアの推移"
                  note="KHGの着工棟数 ÷ エリアの着工棟数。分母が0の期間は線が途切れる"
                >
                  <LineChart data={detail.shareTrend} margin={{ top: 4, right: 12, bottom: 0, left: -18 }}>
                    <CartesianGrid stroke={INK.grid} vertical={false} />
                    <XAxis dataKey="period" tick={axisTick} tickFormatter={formatPeriod} tickLine={false} axisLine={{ stroke: INK.grid }} />
                    <YAxis tick={axisTick} tickLine={false} axisLine={false} width={52} unit="%" />
                    <Tooltip
                      {...tooltipStyle}
                      labelFormatter={formatPeriod}
                      formatter={(value) =>
                        // 分母が0の期間は値が null で来る。0% と出すと誤読されるため '-'。
                        typeof value === 'number' ? `${value.toFixed(1)}%` : '-'
                      }
                    />
                    <Legend wrapperStyle={legendStyle} iconType="plainline" iconSize={14} />
                    <Line type="monotone" dataKey="order" name="注文" stroke={CATEGORY_COLOR.注文} strokeWidth={2} dot={{ r: 2 }} connectNulls={false} />
                    <Line type="monotone" dataKey="spec" name="建売" stroke={CATEGORY_COLOR.建売} strokeWidth={2} dot={{ r: 2 }} connectNulls={false} />
                  </LineChart>
                </ChartBlock>
              </Tab>

              {/* ------------------------------------------------------- */}
              <Tab eventKey="demographics" title="人口・世帯">
                <div className="alert alert-light border py-2 mb-3" style={{ fontSize: '10px', color: INK.secondary }}>
                  人口・世帯数は経年比較の対象外です。期間を変えても同じ値を表示します。
                </div>

                <PopulationPyramid data={detail.pyramid} />
                <HouseholdBreakdown groups={detail.householdGroups} detail={detail.householdDetail} />
              </Tab>
            </Tabs>
          </>
        )}
      </Modal.Body>
    </Modal>
  );
};

export default MarketDetailModal;
