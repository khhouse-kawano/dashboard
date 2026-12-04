import { useState, useRef, useCallback } from 'react';

/**
 * 入力欄の値を、打ち終わってから少し待って確定させる（v2.2.346 で components/database/useDebounce.ts から移した。中身は同じ）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ inputValue は打ったそのまま（入力欄の value に使う）、debouncedValue は delay ミリ秒止まってからの値（絞り込み・通信に使う）。
 *   1文字ごとに一覧を絞り直したり ② へ読みに行ったりしないので、打っている間も重くならない。
 * ⚠️ 初期値（URL から戻した値など）は両方にそのまま入る。
 * ⚠️ components/database/useDebounce.ts はここを渡し直しているだけ。
 *
 * @example
 *   const school = useDebounce(initUrl.get('school'), 300);
 *   <input value={school.inputValue} onChange={school.onChange} />
 *   useEffect(() => { ... }, [school.debouncedValue]);
 * ─────────────────────────────────────────────
 */
export const useDebounce = (initialValue: string = '', delay: number = 200) => {
    const [inputValue, setInputValue] = useState<string>(initialValue);
    const [debouncedValue, setDebouncedValue] = useState<string>(initialValue);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    const onChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setInputValue(val);

        if (timerRef.current) {
            clearTimeout(timerRef.current);
        }
        timerRef.current = setTimeout(() => {
            setDebouncedValue(val);
        }, delay);
    }, [delay]);

    return { inputValue, debouncedValue, onChange };
};
