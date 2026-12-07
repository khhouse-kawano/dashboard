import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import type { Division } from './kpi';

/**
 * 店舗の商圏（v2.2.356。表 trade_area。チームサマリーの市況情報 market.ts・Meta 広告 meta.ts が読む）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 1行が「店舗（係）× 市町村」。商圏を直すときは表を直す（コードには持たない。2026-12-07 の指示）。
 * ⚠️ はじめの中身（v2.2.356 の SQL）：
 *   ・注文 … sync（PG CLOUD の取り込み）の src/utils/shopList.ts の写し（2026-12-07）。
 *     ⚠️ 名前をそろえた：「PG HOUSE宮崎店」→「PGH宮崎店」（shop_list の名前）、ブランド「Nagomi」→「なごみ」。同じ店舗・同じ市町村の重複は1つにした。
 *     ⚠️ 郡（「神埼郡」など）も入っている。市況情報では郡の中の町村に読み替える（郡の行は町村と数が重なるため）。
 *   ・建売 … 係の市の割り振り（2026-12-07 の指示）。⚠️ 姶良市は 1係・2係の共通エリア。
 *     ⚠️ Meta 広告は広告セットの名前と LIKE で比べるので、「いちき串木野」（市を付けない）・「北諸県郡」のまま入れている。
 * ─────────────────────────────────────────────
 */

export interface TradeArea { brand: string; areas: string[] }

interface TradeAreaRow extends RowDataPacket { brand: string; shop: string; area: string }

/** 事業の店舗 → 商圏の市町村（並び順のまま） */
export const loadTradeAreas = async (division: Division): Promise<Record<string, TradeArea>> => {
  const rows = await query<TradeAreaRow>(
    'SELECT brand, shop, area FROM trade_area WHERE division = ? ORDER BY shop, sort_no, id', [division]
  );
  const out: Record<string, TradeArea> = {};
  for (const r of rows) {
    const e = out[r.shop] ?? { brand: r.brand, areas: [] };
    e.areas.push(r.area);
    out[r.shop] = e;
  }
  return out;
};
