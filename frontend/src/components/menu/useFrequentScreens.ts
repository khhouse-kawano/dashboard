import { useEffect, useState } from 'react';
import apiClient from '../../utils/apiClient';

/**
 * ログインしている人がよく開く画面の path（多い順）を読む（v2.2.351）。左のメニューのブックマークの中の「よく使う画面」。
 *
 * ⚠️ ② の GET `frequent_screens`（自分の直近90日の staff_access_log。features/accessLog.ts）。
 * ⚠️ 開いているあいだ1回だけ読む（Menu は PC 用とスマホ用で2回マウントされる。回数はゆっくりしか変わらない）。
 * ⚠️ ログインし直したら（トークンが変わったら）読み直す。
 * ⚠️ ② に届かないときは空（よく使う画面を出さないだけ。メニューは止めない）。
 * ⚠️ どの項目か・上位5つ・ブックマーク済みを外すのは Menu.tsx（いまの事業のメニューで決めるため）。
 */
let cache: { token: string; promise: Promise<string[]> } | null = null;

const load = (token: string): Promise<string[]> => {
    if (cache === null || cache.token !== token) {
        const promise = apiClient.get('', { params: { request: 'frequent_screens' } }).then((res) => {
            const screens = res?.data?.status === 'ok' ? (res.data.screens as { path: string }[]) : [];
            return screens.map((s) => s.path);
        });
        cache = { token, promise };
        promise.catch((e) => {
            console.warn('frequent_screens を ② から読めませんでした（よく使う画面を出しません）:', e);
            cache = null;
        });
    }
    return cache.promise;
};

export const useFrequentScreens = (token: string): string[] => {
    const [paths, setPaths] = useState<string[]>([]);
    useEffect(() => {
        if (!token) { setPaths([]); return undefined; }
        let alive = true;
        load(token).then((p) => { if (alive) setPaths(p); }).catch(() => undefined);
        return () => { alive = false; };
    }, [token]);
    return paths;
};
