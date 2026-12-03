import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AuthContext from '../../context/AuthContext';
import apiClient from '../../utils/apiClient';
import type { UserStateKey, UserStateMap } from './keys';

/**
 * ユーザーごとの画面の状態（v2.2.339 新規。メニューの開閉・幅など）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ App.tsx で1回だけ置く。どの画面からも `useUserState('menu.collapsed', false)` で読み書きする。
 * ⚠️ 読む：ログインした人が分かったら（staffId）② の GET `user_state` で全部を1回読む。
 *   ⚠️ 読むまでのあいだ・② に届かないときは、ブラウザに残した写し（localStorage。人ごと）を使う。
 * ⚠️ 書く：画面はすぐ変わり、写しにも残す。② へは少し待ってから送る（ドラッグなど続けて変わるときに何度も送らない）。
 *   ⚠️ 中身は JSON の文字列で送る（① を通ると本文の {} が [] になるため）。⚠️ 送れなくても画面は止めない（ログだけ）。
 * ⚠️ 名前は keys.ts の UserStateMap にあるものだけ（② も同じ一覧で受ける）。
 *
 * @example
 *   const [collapsed, setCollapsed] = useUserState('menu.collapsed', false);
 * ─────────────────────────────────────────────
 */

type Store = Partial<UserStateMap>;
type Ctx = { state: Store; set: <K extends UserStateKey>(key: K, value: UserStateMap[K]) => void };

const UserStateContext = createContext<Ctx>({ state: {}, set: () => undefined });

const SEND_DELAY_MS = 800;
const cacheKey = (staffId: number) => `user_state:${staffId}`;

const readCache = (staffId: number): Store => {
    if (!staffId) return {};
    try { return JSON.parse(localStorage.getItem(cacheKey(staffId)) ?? '{}') as Store; } catch { return {}; }
};
const writeCache = (staffId: number, state: Store) => {
    if (!staffId) return;
    try { localStorage.setItem(cacheKey(staffId), JSON.stringify(state)); } catch { /* 写しが残せなくても動く */ }
};

export const UserStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { token, staffId } = useContext(AuthContext);
    const [state, setState] = useState<Store>(() => readCache(staffId));
    const timers = useRef<Record<string, number>>({});

    // ログインした人が変わったら、その人の写し → ② の順に読む
    useEffect(() => {
        setState(readCache(staffId));
        if (!token || !staffId) return undefined;
        let alive = true;
        apiClient.get('', { params: { request: 'user_state' } })
            .then((res) => {
                const server = res?.data?.status === 'ok' ? (res.data.state as Store) : null;
                if (!alive || server === null) return;
                setState((prev) => {
                    const next = { ...prev, ...server };
                    writeCache(staffId, next);
                    return next;
                });
            })
            .catch((e) => console.warn('user_state を ② から読めませんでした（ブラウザの写しで動きます）:', e));
        return () => { alive = false; };
    }, [token, staffId]);

    const set = useCallback(<K extends UserStateKey>(key: K, value: UserStateMap[K]) => {
        setState((prev) => {
            const next = { ...prev, [key]: value };
            writeCache(staffId, next);
            return next;
        });
        if (!token || !staffId) return;
        window.clearTimeout(timers.current[key]);
        timers.current[key] = window.setTimeout(() => {
            apiClient.post('', { request: 'user_state_save', key, value: JSON.stringify(value) })
                .catch((e) => console.warn(`user_state（${key}）を保存できませんでした:`, e));
        }, SEND_DELAY_MS);
    }, [token, staffId]);

    const value = useMemo(() => ({ state, set }), [state, set]);
    return <UserStateContext.Provider value={value}>{children}</UserStateContext.Provider>;
};

/** 状態を1つ読み書きする（⚠️ 無ければ fallback） */
export const useUserState = <K extends UserStateKey>(key: K, fallback: UserStateMap[K]): [UserStateMap[K], (value: UserStateMap[K]) => void] => {
    const { state, set } = useContext(UserStateContext);
    const value = (state[key] ?? fallback) as UserStateMap[K];
    const setter = useCallback((v: UserStateMap[K]) => set(key, v), [set, key]);
    return [value, setter];
};
