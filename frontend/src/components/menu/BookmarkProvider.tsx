import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AuthContext from '../../context/AuthContext';
import apiClient from '../../utils/apiClient';
import FlashMessage from '../../shared/ui/FlashMessage';
import type { MenuDef } from './menuDefaults';

/**
 * ブックマーク（v2.2.342 新規）。画面の上のラベルの☆と、左のメニューの「ブックマーク」が同じ状態を使う。
 *
 * ─────────────────────────────────────────────
 * ⚠️ App.tsx で1回だけ置く（AuthProvider の中）。どこからも `useBookmarks()` で読み書きする。
 * ⚠️ 中身は事業ごとの画面の path の並び（登録した順）。② の GET `bookmarks`・POST `bookmark_save`（staff.bookmarks）。
 *   ⚠️ 事業（category）が変わったら、その事業の分を読み直す。⚠️ 事業は division で送る（category はゲートウェイの鍵に入る）。
 * ⚠️ 押したら画面はすぐ変える（メニューにもすぐ出る）。② へは1本ずつ順に送る。送れなかったら ② から読み直して知らせる。
 *   ⚠️ 送り終わったら ② が返した並びで置き直す（ほかのタブで変えた分もそろう）。
 * ⚠️ 押したら2秒だけ「数値管理 全社報告用フォーマットをブックマーク登録しました」と出す（shared/ui/FlashMessage.tsx）。
 *
 * @example
 *   const { isBookmarked, toggle } = useBookmarks();
 *   <BookmarkStar on={isBookmarked(item.path)} onClick={() => toggle(item)} label={item.label} />
 * ─────────────────────────────────────────────
 */
type Ctx = {
    /** 登録した画面の path（登録した順） */
    paths: string[];
    isBookmarked: (path: string) => boolean;
    toggle: (item: Pick<MenuDef, 'heading' | 'label' | 'path'>) => void;
};

const BookmarkContext = createContext<Ctx>({ paths: [], isBookmarked: () => false, toggle: () => undefined });

type Flash = { id: number; text: string; on: boolean };

export const BookmarkProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { token, staffId, category } = useContext(AuthContext);
    const [paths, setPaths] = useState<string[]>([]);
    const [flash, setFlash] = useState<Flash | null>(null);
    // ⚠️ 事業を切り替えた直後に前の事業の応答が届いても使わない
    const divisionRef = useRef(category);
    divisionRef.current = category;

    // ⚠️ 送るのは1本ずつ順に（続けて押したとき、② で読み書きが重なって前の登録が消えないように）。送り終わっていない数も数える
    const queueRef = useRef<Promise<void>>(Promise.resolve());
    const pendingRef = useRef(0);

    /** ② から読み直す（事業が変わったとき・保存に失敗したとき） */
    const load = useCallback((division: string) => {
        apiClient.get('', { params: { request: 'bookmarks', division } })
            .then((res) => {
                if (divisionRef.current === division && res?.data?.status === 'ok' && Array.isArray(res.data.paths)) setPaths(res.data.paths as string[]);
            })
            .catch((e) => console.warn('ブックマークを ② から読めませんでした:', e));
    }, []);

    useEffect(() => {
        setPaths([]);
        if (!token || !staffId || !category) return;
        load(category);
    }, [token, staffId, category, load]);

    const isBookmarked = useCallback((path: string) => paths.includes(path), [paths]);

    const toggle = useCallback((item: Pick<MenuDef, 'heading' | 'label' | 'path'>) => {
        const division = category;
        const on = !paths.includes(item.path);
        setPaths(on ? [...paths, item.path] : paths.filter((p) => p !== item.path));
        const name = `${item.heading} ${item.label}`;
        setFlash({ id: Date.now(), on, text: on ? `${name}をブックマーク登録しました` : `${name}のブックマークを解除しました` });
        pendingRef.current += 1;
        queueRef.current = queueRef.current
            .then(() => apiClient.post('', { request: 'bookmark_save', division, path: item.path, on: on ? '1' : '0' }))
            .then((res) => {
                if (res?.data?.status !== 'ok' || !Array.isArray(res.data.paths)) throw new Error(res?.data?.message ?? 'bookmark_save が ok を返しませんでした');
                pendingRef.current -= 1;
                // ⚠️ まだ送っていない分があるときは、② の並びで上書きしない（押した分が一度消えて見えるため）
                if (pendingRef.current === 0 && divisionRef.current === division) setPaths(res.data.paths as string[]);
            })
            .catch((e) => {
                pendingRef.current -= 1;
                console.warn('ブックマークを保存できませんでした:', e);
                if (divisionRef.current !== division) return;
                // ⚠️ 失敗したら ② にある状態へ戻す（画面だけ登録したように見えたままにしない）
                load(division);
                setFlash({ id: Date.now(), on: false, text: 'ブックマークを保存できませんでした。時間をおいてもう一度押してください。' });
            });
    }, [category, paths, load]);

    const clearFlash = useCallback(() => setFlash(null), []);
    const value = useMemo(() => ({ paths, isBookmarked, toggle }), [paths, isBookmarked, toggle]);
    return (
        <BookmarkContext.Provider value={value}>
            {children}
            <FlashMessage
                key={flash?.id ?? 0}
                message={flash?.text ?? null}
                onDone={clearFlash}
                icon={flash?.on ? 'fa-solid fa-star' : 'fa-regular fa-star'}
            />
        </BookmarkContext.Provider>
    );
};

export const useBookmarks = (): Ctx => useContext(BookmarkContext);
