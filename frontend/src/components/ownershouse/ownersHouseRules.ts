import type { OwnersHouse } from './types';

/**
 * オーナーズハウスの管理画面の絞り込み・KPI（v2.2.324）。
 * ⚠️ ふだんは ② の owners_house_admin_page（GET）が絞って30件ずつ返す。② に届かないときだけ、今までの POST の全件をここで絞る。
 * ⚠️⚠️ ② の backend-express/src/features/ownersHouse/adminPage.ts と同じ式。片方だけ直さない。
 */

export type HouseFilter = { kind: string; visibility: string; pref: string; q: string };

export type HouseKpi = { total: number; published: number; owners: number; model: number; noPin: number };

export const filterHouses = (houses: OwnersHouse[], f: HouseFilter): OwnersHouse[] => {
    const k = f.q.trim();
    return houses.filter(h =>
        (f.kind ? h.category === f.kind : true)
        && (f.visibility === '' ? true : f.visibility === '1' ? h.flag === '1' : h.flag !== '1')
        && (f.pref ? h.pref === f.pref : true)
        && (k ? [h.id, h.title, h.name, h.area, h.shop, h.tag, h.staff].some(v => (v ?? '').includes(k)) : true));
};

/** 上の数字（⚠️ 絞り込みに関係なく全件） */
export const houseKpi = (houses: OwnersHouse[]): HouseKpi => ({
    total: houses.length,
    published: houses.filter(h => h.flag === '1').length,
    owners: houses.filter(h => h.category === 'オーナーズハウス').length,
    model: houses.filter(h => h.category === 'モデルハウス').length,
    noPin: houses.filter(h => !h.lat_and_long).length,
});

/** 都道府県の選択肢（⚠️ 物件に出てくる順。空は除く） */
export const housePrefs = (houses: OwnersHouse[]): string[] => [...new Set(houses.map(h => h.pref).filter(Boolean))];
