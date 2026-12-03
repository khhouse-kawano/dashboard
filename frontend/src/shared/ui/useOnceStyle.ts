import { useInsertionEffect } from 'react';

/**
 * 部品の CSS を <head> に1回だけ入れる（v2.2.342 新規）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 1つの画面にいくつも置く部品（メニューの項目ごとの☆など）で使う。<style> を部品の中に書くと、置いた数だけ同じ CSS が入る。
 * ⚠️ id ごとに1回だけ。⚠️ 外さない（同じ部品がまた出たときにそのまま使う）。
 * ⚠️ 1画面に1回しか置かない部品は、今までどおり部品の中の <style> でよい。
 *
 * @example
 *   useOnceStyle('bookmark-star', BOOKMARK_STAR_CSS);
 * ─────────────────────────────────────────────
 */
export const useOnceStyle = (id: string, css: string): void => {
    useInsertionEffect(() => {
        const elementId = `once-style-${id}`;
        if (document.getElementById(elementId)) return;
        const style = document.createElement('style');
        style.id = elementId;
        style.textContent = css;
        document.head.appendChild(style);
    }, [id, css]);
};
