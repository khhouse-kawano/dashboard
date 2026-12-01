import { RefObject, useCallback, useEffect, useRef, useState } from 'react';
import apiClient from '../../utils/apiClient';
import { useNearBottom } from './useNearBottom';

/**
 * ② から一覧を少しずつ（GET・既定 30件ずつ）読み、表の下に近づいたら続きを読む（v2.2.319 新規。システム管理の6画面で使う）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ params（絞り込み・並べ替え）が変わったら、初めの pageSize 件から読み直す（表の枠も上に戻す）。
 * ⚠️ ② の応答は { status: 'ok', rows, total, offset, ...meta }。⚠️ meta（選択肢・KPI など）は offset 0 のときだけ届くので、そのときだけ入れ替える。
 * ⚠️ スクロールの見張りは useNearBottom（表の枠＝scrollRef。返す onScroll をその要素に付けること）。
 * ⚠️ ② に届かないとき（① の GET の許可リストが古い・② が止まっているなど）は、fallback（今までの POST の全件読み込み）に切り替え、
 *   fallback が params で絞って並べた全行を、画面で pageSize 件ずつ出す。⚠️ 権限・ログイン切れ（401・403）は切り替えない。
 * ⚠️ onPage：ページを読むたびに応答をそのまま渡す（ログイン権限の総アクセス時間など、ページごとに届くものを受け取る）。
 * ⚠️ patchRows：画面で直した行を、読み込み済みの行（予備のときは全行）に反映する。
 * ⚠️ 読み込みの順番が入れ替わっても古い応答で上書きしない（seq）。StrictMode の2回の effect は setTimeout(0) で1回にまとめる。
 * ─────────────────────────────────────────────
 */
type Meta = Record<string, unknown>;
type Params = Record<string, string>;

export interface PagedListOptions<R> {
    request: string;
    params: Params;
    scrollRef: RefObject<HTMLElement | null>;
    fallback: (params: Params) => Promise<{ rows: R[]; meta: Meta }>;
    pageSize?: number;
    margin?: number;
    onPage?: (data: Record<string, unknown>) => void;
    /** false のあいだはスクロールで続きを読まない（同じ枠に別の表を出しているときなど）。既定 true */
    scrollEnabled?: boolean;
}

const statusOf = (e: unknown): number | undefined => (e as { response?: { status?: number } }).response?.status;

export const usePagedList = <R,>({
    request, params, scrollRef, fallback, pageSize = 30, margin = 200, onPage, scrollEnabled = true,
}: PagedListOptions<R>) => {
    const [serverMode, setServerMode] = useState(true);
    const [rows, setRows] = useState<R[]>([]);
    const [total, setTotal] = useState(0);
    const [meta, setMeta] = useState<Meta>({});
    const [shown, setShown] = useState(pageSize);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const seqRef = useRef(0);
    const paramsKey = JSON.stringify(params);
    // ⚠️ 最新の値を ref で持つ（読み込みの関数を作り直さない）
    const latest = useRef({ request, params, fallback, onPage, pageSize });
    latest.current = { request, params, fallback, onPage, pageSize };

    const loadFallback = useCallback(async () => {
        const seq = ++seqRef.current;
        setLoading(true);
        try {
            const result = await latest.current.fallback(latest.current.params);
            if (seq !== seqRef.current) return;
            setRows(result.rows);
            setTotal(result.rows.length);
            setMeta(result.meta);
            setError('');
        } catch (e) {
            if (seq !== seqRef.current) return;
            console.error(`${latest.current.request} の予備（全件の読み込み）にも失敗しました:`, e);
            setError('読み込めませんでした。時間をおいて開き直してください。');
        } finally {
            if (seq === seqRef.current) setLoading(false);
        }
    }, []);

    /** offset 件目から limit 件を GET で読む。replace＝読み込み済みを入れ替える（条件を変えた・読み直し） */
    const fetchPage = useCallback(async (offset: number, limit: number, replace: boolean) => {
        const seq = ++seqRef.current;
        setLoading(true);
        try {
            const res = await apiClient.get('', { params: { request: latest.current.request, ...latest.current.params, offset, limit } });
            if (seq !== seqRef.current) return;
            const data = res?.data as Record<string, unknown> | undefined;
            if (!data || data.status !== 'ok' || !Array.isArray(data.rows)) throw new Error(`invalid ${latest.current.request} response`);
            const pageRows = data.rows as R[];
            setRows((prev) => (replace ? pageRows : [...prev.slice(0, offset), ...pageRows]));
            setTotal(Number(data.total) || 0);
            if (offset === 0) {
                const rest: Meta = { ...data };
                ['rows', 'total', 'offset', 'status'].forEach((k) => delete rest[k]);
                setMeta(rest);
            }
            latest.current.onPage?.(data);
            setError('');
            setLoading(false);
        } catch (e) {
            if (seq !== seqRef.current) return;
            const status = statusOf(e);
            if (status === 401 || status === 403) {
                setError(status === 403 ? 'この画面を見る権限がありません。' : 'ログインし直してください。');
                setLoading(false);
                return;
            }
            console.error(`${latest.current.request} に失敗しました。全件の読み込みに切り替えます:`, e);
            setServerMode(false);
        }
    }, []);

    // 条件を変えたら初めの pageSize 件から
    useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
        setShown(latest.current.pageSize);
        const timer = window.setTimeout(() => {
            if (serverMode) void fetchPage(0, latest.current.pageSize, true);
            else void loadFallback();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [serverMode, paramsKey, fetchPage, loadFallback, scrollRef]);

    /** 書き込みのあと：読み込み済みの範囲を読み直す */
    const reload = useCallback(() => {
        if (serverMode) void fetchPage(0, Math.max(latest.current.pageSize, rows.length), true);
        else void loadFallback();
    }, [serverMode, rows.length, fetchPage, loadFallback]);

    const visibleRows = serverMode ? rows : rows.slice(0, shown);
    const hasMore = visibleRows.length < total;

    const { onScroll } = useNearBottom({
        ref: scrollRef, margin, enabled: scrollEnabled && !loading && hasMore, recheck: [loading, visibleRows.length, total, scrollEnabled],
        onReach: () => {
            if (serverMode) void fetchPage(rows.length, pageSize, false);
            else setShown((n) => n + pageSize);
        },
    });

    /** 画面で直した行を反映する（⚠️ 読み直さない） */
    const patchRows = useCallback((update: (prev: R[]) => R[]) => setRows(update), []);

    return { rows: visibleRows, total, meta, loading, error, hasMore, onScroll, reload, patchRows, serverMode };
};
