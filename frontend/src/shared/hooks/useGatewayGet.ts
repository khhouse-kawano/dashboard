import { useEffect, useRef, useState } from 'react';
import apiClient from '../../utils/apiClient';

/**
 * ② の GET を1本送って結果を持つ（v2.2.336 新規。ISカレンダーから。チームサマリーの teamSummaryApi.ts と同じ考え方を共通にしたもの）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ params が変わったら読み直す。読み込みの順番が入れ替わっても、古い応答で上書きしない（seq）。
 * ⚠️ enabled が false のあいだは読まない。
 * ⚠️ fallback を渡すと、② に届かないとき（401 以外の失敗）にそれを呼んで結果にする（GET 化した画面の「今までの POST の読み込み」）。
 *   ⚠️ via で、どちらの経路で読んだかが分かる（'get' / 'fallback'）。
 * ⚠️ 応答は { status: 'ok', ... } の形であること（② の GET の決まり）。
 * ⚠️ URL に条件を出すのは呼ぶ側（database/listUrl.ts の useListUrlSync など）。
 *
 * @example
 *   const { data, loading, error } = useGatewayGet<WeekData>('inside_week', { week }, { fallback: () => loadByPost(week) });
 * ─────────────────────────────────────────────
 */
export type GatewayParams = Record<string, string>;

export interface GatewayGetOptions<T> {
    enabled?: boolean;
    /** ② に届かないときの読み方（今までの POST など）。⚠️ 例外を投げたら error になる */
    fallback?: (params: GatewayParams) => Promise<T>;
}

export const useGatewayGet = <T,>(request: string, params: GatewayParams, { enabled = true, fallback }: GatewayGetOptions<T> = {}) => {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(enabled);
    const [error, setError] = useState('');
    const [via, setVia] = useState<'get' | 'fallback' | ''>('');
    const seq = useRef(0);
    const key = JSON.stringify(params);
    // ⚠️ fallback は毎回新しい関数になりがちなので、最新を ref で持つ（読み直しのきっかけにしない）
    const fallbackRef = useRef(fallback);
    fallbackRef.current = fallback;

    useEffect(() => {
        if (!enabled) { setLoading(false); return undefined; }
        const my = ++seq.current;
        setLoading(true);
        setError('');
        // ⚠️ StrictMode で effect が2回走っても1回だけ送る
        const timer = window.setTimeout(async () => {
            const p = JSON.parse(key) as GatewayParams;
            try {
                const res = await apiClient.get('', { params: { request, ...p } });
                const body = res?.data as (T & { status?: string }) | undefined;
                if (!body || body.status !== 'ok') throw new Error(`invalid ${request} response`);
                if (my !== seq.current) return;
                setData(body);
                setVia('get');
            } catch (e) {
                if (my !== seq.current) return;
                const status = (e as { response?: { status?: number } }).response?.status;
                const fb = fallbackRef.current;
                if (status !== 401 && fb) {
                    console.warn(`${request} を ② から読めなかったので、予備の読み込みに切り替えます:`, e);
                    try {
                        const body = await fb(p);
                        if (my !== seq.current) return;
                        setData(body);
                        setVia('fallback');
                        return;
                    } catch (e2) {
                        if (my !== seq.current) return;
                        console.error(`${request} の予備の読み込みにも失敗しました:`, e2);
                    }
                } else {
                    console.error(`${request} に失敗しました:`, e);
                }
                setError(status === 401 ? 'ログインし直してください。' : '読み込めませんでした。時間をおいて開き直してください。');
            } finally {
                if (my === seq.current) setLoading(false);
            }
        }, 0);
        return () => window.clearTimeout(timer);
    }, [request, key, enabled]);

    return { data, loading, error, via };
};
