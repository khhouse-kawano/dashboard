import { useEffect, useState } from 'react';
import apiClient from '../../utils/apiClient';
import { MENU_DEFAULTS } from './menuDefaults';
import type { MenuCategory, MenuDef } from './menuDefaults';

/**
 * 左のメニューの項目を読む（v2.2.339）。
 *
 * ⚠️ ② の GET `menu_items`（menu_item の表）。⚠️ 事業ごとに開いているあいだ1回だけ読む（Menu は PC 用とスマホ用で2回マウントされる）。
 * ⚠️ 読むまで・② に届かないときは menuDefaults.ts をそのまま使う（メニューが空にならない）。
 * ⚠️ 事業は division で送る（本文の category はゲートウェイの鍵に入るので使わない）。
 */
const cache: Partial<Record<MenuCategory, Promise<MenuDef[]>>> = {};

const isCategory = (c: string): c is MenuCategory => c === 'order' || c === 'spec' || c === 'used' || c === 'realty';

const load = (category: MenuCategory): Promise<MenuDef[]> => {
    let p = cache[category];
    if (p === undefined) {
        p = apiClient.get('', { params: { request: 'menu_items', division: category } }).then((res) => {
            const items = res?.data?.status === 'ok' ? (res.data.items as MenuDef[]) : null;
            if (!items || items.length === 0) throw new Error('menu_items が空');
            return items;
        });
        cache[category] = p;
        p.catch((e) => {
            console.warn('menu_items を ② から読めませんでした（画面の中のメニューで動きます）:', e);
            delete cache[category];
        });
    }
    return p;
};

export const useMenuItems = (category: string): MenuDef[] => {
    const fallback = isCategory(category) ? MENU_DEFAULTS[category] : [];
    const [items, setItems] = useState<MenuDef[]>(fallback);
    useEffect(() => {
        if (!isCategory(category)) { setItems([]); return undefined; }
        setItems(MENU_DEFAULTS[category]);
        let alive = true;
        load(category).then((rows) => { if (alive) setItems(rows); }).catch(() => undefined);
        return () => { alive = false; };
    }, [category]);
    return items;
};
