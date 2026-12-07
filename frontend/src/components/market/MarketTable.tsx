import React from 'react';
import { useOnceStyle } from '../../shared/ui/useOnceStyle';
import type { CategorySummary, MarketRow } from './types';

/**
 * 市況分析の一覧表。
 *
 * 旧実装との違い
 *   - No を「表示している行の通し番号」にした。以前は絞り込み前の添字だったため、
 *     非表示行があると 1, 3, 7 と番号が飛んでいた。
 *   - シェアの分母が0のときは 0% ではなく「-」を出す。旧実装は 0 除算の結果が
 *     そのまま NaN% / Infinity% として画面に出ることがあった。
 *   - v2.2.356 見た目を GoogleReview.tsx に合わせた（react-bootstrap の Table をやめ、接頭辞 mk_ の <style>。useOnceStyle）。
 *     ⚠️ 見出しを「自社（KHG注文営業／建売営業）」と「エリア全体（統計・持家／分譲）」に分け、色と2段の見出しで、
 *       自社の数なのかエリア全体の数なのかが分かるようにした（2026-12-07 の指示）。県全域の行は札を付けて強調する。
 *     ⚠️ 見出しは固定（表の枠の中でスクロール）。動き（行の ＋ で詳細を開く）は変えていない。
 */

type Props = {
  rows: MarketRow[];
  onSelect: (row: MarketRow) => void;
  selectedKey: string | null;
};

const CSS = `
.mk_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; max-height: calc(100vh - 260px); background: #fff; }
.mk_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; color: #1f2937; }
.mk_table th { position: sticky; z-index: 1; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 6px 8px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: center; }
.mk_table thead tr:first-child th { top: 0; }
.mk_table thead tr:nth-child(2) th { top: 29px; }
.mk_table th.mk_grp { border-bottom: 2px solid; }
.mk_table th.is_order { color: #1d4ed8; background: #eff6ff; border-bottom-color: #60a5fa; }
.mk_table th.is_spec { color: #047857; background: #ecfdf5; border-bottom-color: #34d399; }
.mk_table th.is_area { color: #475569; background: #f1f5f9; border-bottom-color: #94a3b8; }
.mk_table td { border-bottom: 1px solid #f1f5f9; padding: 6px 8px; white-space: nowrap; }
.mk_table td.is_order { background: #f5f9ff; }
.mk_table td.is_spec { background: #f3fbf8; }
.mk_table td.is_area { background: #f8fafc; color: #334155; }
.mk_table td.is_share { font-weight: 700; }
.mk_num { text-align: right; font-variant-numeric: tabular-nums; }
.mk_table tbody tr.is_total td { font-weight: 700; border-bottom: 2px solid #cbd5e1; }
.mk_table tbody tr.is_on td { box-shadow: inset 0 0 0 9999px rgba(245, 158, 11, 0.12); }
.mk_tag { display: inline-block; font-size: 10px; font-weight: 700; border-radius: 999px; padding: 1px 7px; margin-right: 6px; color: #92400e; background: #fef3c7; }
.mk_open { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; margin-left: 8px; border: none; border-radius: 6px; color: #fff; background: #2563eb; font-size: 10px; cursor: pointer; vertical-align: middle; }
.mk_open.is_on { background: #6b7280; }
.mk_empty { text-align: center; margin: 40px 0; font-size: 13px; color: #6b7280; }
`;

const numberFormat = new Intl.NumberFormat('ja-JP');

const formatShare = (share: number | null): string =>
  share === null ? '-' : `${(Math.ceil(share * 1000) / 10).toFixed(1)}%`;

/** 自社の4列（反響・来場・契約・着工）とエリア全体の着工・シェア */
const CategoryCells: React.FC<{ summary: CategorySummary; tone: 'order' | 'spec' }> = ({ summary, tone }) => (
  <>
    <td className={`mk_num is_${tone}`}>{numberFormat.format(summary.register)}</td>
    <td className={`mk_num is_${tone}`}>{numberFormat.format(summary.visit)}</td>
    <td className={`mk_num is_${tone}`}>{numberFormat.format(summary.contract)}</td>
    <td className={`mk_num is_${tone}`}>{numberFormat.format(summary.construction)}</td>
    <td className="mk_num is_area">{numberFormat.format(summary.areaConstruction)}</td>
    <td className={`mk_num is_${tone} is_share`}>{formatShare(summary.share)}</td>
  </>
);

const MarketTable: React.FC<Props> = ({ rows, onSelect, selectedKey }) => {
  useOnceStyle('market-table', CSS);
  if (rows.length === 0) {
    return <p className="mk_empty">条件に一致する商圏がありません。</p>;
  }

  return (
    <div className="mk_wrap">
      <table className="mk_table">
        <thead>
          <tr>
            <th rowSpan={2}>No</th>
            <th rowSpan={2}>都道府県</th>
            <th rowSpan={2}>市町村</th>
            <th colSpan={4} className="mk_grp is_order">自社・KHG注文営業</th>
            <th className="mk_grp is_area">エリア全体（統計）</th>
            <th className="mk_grp is_order">注文のシェア</th>
            <th colSpan={4} className="mk_grp is_spec">自社・KHG建売営業</th>
            <th className="mk_grp is_area">エリア全体（統計）</th>
            <th className="mk_grp is_spec">建売のシェア</th>
            <th colSpan={2} className="mk_grp is_area">エリア全体（統計）</th>
          </tr>
          <tr>
            <th className="is_order">反響</th>
            <th className="is_order">来場</th>
            <th className="is_order">契約</th>
            <th className="is_order">着工棟数</th>
            <th className="is_area">着工棟数（持家）</th>
            <th className="is_order" title="自社の着工 ÷ エリア全体の着工（持家）">KHGシェア</th>
            <th className="is_spec">反響</th>
            <th className="is_spec">来場</th>
            <th className="is_spec">契約</th>
            <th className="is_spec">着工棟数</th>
            <th className="is_area">着工棟数（分譲）</th>
            <th className="is_spec" title="自社の着工 ÷ エリア全体の着工（分譲）">KHGシェア</th>
            <th className="is_area">人口計</th>
            <th className="is_area">世帯数</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const on = row.key === selectedKey;
            return (
              <tr key={row.key} className={`${row.isTotal ? 'is_total' : ''} ${on ? 'is_on' : ''}`}>
                <td className="mk_num">{index + 1}</td>
                <td>{row.pref}</td>
                <td>
                  {row.isTotal && <span className="mk_tag">県全域</span>}
                  {row.label}
                  <button type="button" className={`mk_open ${on ? 'is_on' : ''}`} aria-label={`${row.label}の詳細を開く`}
                    onClick={() => onSelect(row)}>
                    <i className={`fa-solid ${on ? 'fa-minus' : 'fa-plus'}`} aria-hidden="true" />
                  </button>
                </td>
                <CategoryCells summary={row.order} tone="order" />
                <CategoryCells summary={row.spec} tone="spec" />
                <td className="mk_num is_area">{numberFormat.format(row.population)}</td>
                <td className="mk_num is_area">{row.households === null ? '-' : numberFormat.format(row.households)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default MarketTable;
