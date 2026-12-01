import { listOwnersHouseAdmin } from './admin';
import type { AdminResult } from './admin';

/**
 * オーナーズハウスの管理画面の一覧を30件ずつ（GET。v2.2.324。frontend/src/components/ownershouse/OwnersHouseAdmin.tsx）。
 *
 * ─────────────────────────────────────────────
 * 引数：kind（種別）・visibility（'1' 公開中 / '0' 非公開）・pref（都道府県）・q（キーワード）・offset・limit（既定 0・30）
 * 応答：{ status: 'ok', rows, total, offset, ...meta }
 *   meta（⚠️ offset 0 のときだけ）：shops・codes・categories・brands・prefs（都道府県の選択肢）・kpi（全件の数）
 * ⚠️ 物件は百件に満たないので、今までの一覧（listOwnersHouseAdmin）の全件を絞ってから切る（並びも同じ）。
 * ⚠️⚠️ 画面の予備（② に届かないとき。frontend/src/components/ownershouse/ownersHouseRules.ts）と同じ式。片方だけ直さない。
 * ⚠️ 種別のキーを category にしない（本文の category はゲートウェイの鍵に入り、502「ループ検知」になる）。
 * ─────────────────────────────────────────────
 */

type Row = Record<string, unknown>;
type Body = Record<string, unknown>;

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 500;

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));

const pageArgs = (body: Body): { offset: number; limit: number } => {
  const offset = Math.floor(Number(body.offset));
  const limit = Math.floor(Number(body.limit));
  return {
    offset: Number.isFinite(offset) && offset > 0 ? offset : 0,
    limit: Number.isFinite(limit) && limit > 0 ? Math.min(limit, MAX_LIMIT) : DEFAULT_LIMIT,
  };
};

export interface HouseFilter {
  kind: string;
  visibility: string;
  pref: string;
  q: string;
}

/** 絞り込み（⚠️ 今までの画面の filtered と同じ式） */
export const filterHouses = <T extends Row>(houses: T[], f: HouseFilter): T[] => {
  const k = f.q.trim();
  return houses.filter((h) =>
    (f.kind ? str(h.category) === f.kind : true)
    && (f.visibility === '' ? true : f.visibility === '1' ? str(h.flag) === '1' : str(h.flag) !== '1')
    && (f.pref ? str(h.pref) === f.pref : true)
    && (k ? ['id', 'title', 'name', 'area', 'shop', 'tag', 'staff'].some((key) => str(h[key]).includes(k)) : true));
};

/** 上の数字（⚠️ 絞り込みに関係なく全件） */
export const houseKpi = (houses: Row[]) => ({
  total: houses.length,
  published: houses.filter((h) => str(h.flag) === '1').length,
  owners: houses.filter((h) => h.category === 'オーナーズハウス').length,
  model: houses.filter((h) => h.category === 'モデルハウス').length,
  noPin: houses.filter((h) => !h.lat_and_long).length,
});

/** 都道府県の選択肢（⚠️ 物件に出てくる順。空は除く） */
export const housePrefs = (houses: Row[]): string[] => [...new Set(houses.map((h) => str(h.pref)).filter(Boolean))];

export const runOwnersHouseAdminPage = async (body: Body): Promise<AdminResult> => {
  const all = await listOwnersHouseAdmin();
  if (all.httpStatus !== 200) return all;
  const houses = (all.body.houses ?? []) as Row[];
  const rows = filterHouses(houses, { kind: str(body.kind), visibility: str(body.visibility), pref: str(body.pref), q: str(body.q) });
  const { offset, limit } = pageArgs(body);
  const meta = offset === 0 ? {
    shops: all.body.shops, codes: all.body.codes, categories: all.body.categories, brands: all.body.brands,
    prefs: housePrefs(houses), kpi: houseKpi(houses),
  } : {};
  return { httpStatus: 200, body: { ...meta, status: 'ok', rows: rows.slice(offset, offset + limit), total: rows.length, offset } };
};
