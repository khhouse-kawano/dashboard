import { useEffect, useState } from 'react';
import apiClient from '../../utils/apiClient';
import { getYearMonthArray } from '../../utils/getYearMonthArray';
import { isPendingSync } from '../list/listTags';
import { missingLostFields } from '../../utils/informationUtils';

/**
 * メニューの件数の札（反響一覧の「未同期」・顧客DB の「来場未入力」「失注未入力」）。注文だけ。
 *
 * ─────────────────────────────────────────────
 * ⚠️ v2.2.339 components/Menu.tsx から中身を変えずに移した。
 * ⚠️⚠️ **Menu は App.tsx で2箇所にマウントされている**（PC用の .modal_menu とスマホ用の .modal_menu_sp）。
 *   ⚠️ 何もしないと useEffect が2回走り、同じデータを2回取る（2026-09-14 の実測で 18.2MB を2回）。
 *   ⚠️ key（再読み込みのたびに変わる）が同じ間は同じ Promise を返す（fetchMenuOnce）。
 * ⚠️⚠️ **新旧どちらの応答でも動くようにしてある。** 2026-09-14 にサーバー側で COUNT するよう変えた（18.2MB → 数十バイト）。
 *   ⚠️ ① と ② の両方が新しい形になったら、旧経路（全件を受け取ってフロントで数える）は消してよい。
 * ⚠️ 失注の判定は informationUtils の missingLostFields()。⚠️ ここで条件を書き足さないこと。
 * ─────────────────────────────────────────────
 */

type UnSync = { inquiry_date: string, sync: number, duplicate_flag: number, support_flag: number, black_flag: number };
type Cancel = Record<string, string>;

let menuRequest: { key: number, promise: Promise<any> } | null = null;
const fetchMenuOnce = (key: number) => {
    if (menuRequest && menuRequest.key === key) return menuRequest.promise;
    menuRequest = { key, promise: apiClient.post('', { request: 'menu' }) };
    return menuRequest.promise;
};

const dateFormate = (value: string) => (value ?? '').replace(/\//g, '-');

export type MenuBadgeCounts = { sync: number; cancel: number; lost: number };

export const useMenuBadges = (reloadKey: number): MenuBadgeCounts => {
    const [serverCounts, setServerCounts] = useState<MenuBadgeCounts | null>(null);
    const [unSyncList, setUnSyncList] = useState<UnSync[]>([]);
    const [cancelList, setCancelList] = useState<Cancel[]>([]);
    const [monthArray, setMonthArray] = useState<string[]>([]);
    const [counts, setCounts] = useState<MenuBadgeCounts>({ sync: 0, cancel: 0, lost: 0 });

    useEffect(() => {
        const fetchData = async () => {
            const response = await fetchMenuOnce(reloadKey);
            const data = response.data ?? {};
            if (typeof data.sync === 'number') {
                setServerCounts({ sync: data.sync, cancel: data.cancel ?? 0, lost: data.lost ?? 0 });
            } else {
                // 旧形式（全件を受け取ってフロントで数える）
                setServerCounts(null);
                setUnSyncList(data.inquiry ?? []);
                setCancelList(data.customer ?? []);
            }
        };
        fetchData().catch((e) => console.error('menu の件数を読めませんでした:', e));
        setMonthArray(getYearMonthArray(2025, 1).slice(5));
    }, [reloadKey]);

    useEffect(() => {
        if (serverCounts) { setCounts(serverCounts); return; }
        const sync = unSyncList.filter(c => monthArray.includes(c.inquiry_date.slice(0, 7)) && isPendingSync(c)).length;
        const today = new Date().getTime();
        const cancel = cancelList.filter(item => {
            const target = new Date(dateFormate(item.reserved_interview)).getTime();
            const base = new Date('2026-01-01').getTime();
            return target < today && base < target && (!item.interview && !item.cancel_status) && item.status !== '重複';
        }).length;
        const lost = cancelList.filter(item => {
            const target = new Date(dateFormate(item.register)).getTime();
            const base = new Date('2026-06-01').getTime();
            return target < today && base < target && item.status === '失注' && missingLostFields(item).length > 0 && Number(item.trash) === 1;
        }).length;
        setCounts({ sync, cancel, lost });
    }, [serverCounts, unSyncList, cancelList, monthArray]);

    return counts;
};
