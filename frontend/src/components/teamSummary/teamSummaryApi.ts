import { useEffect, useRef, useState } from 'react';
import apiClient from '../../utils/apiClient';

/**
 * チームサマリー（v2.2.332）の読み込み。部品ごとに ② の GET を1本ずつ送る（team_summary_*。backend-express/src/features/teamSummary/）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ params が変わったら読み直す。読み込みの順番が入れ替わっても、古い応答で上書きしない（seq）。
 * ⚠️ enabled が false のあいだは読まない（担当者別を全体で出さないときなど）。
 * ⚠️ 新しい画面なので POST の予備は無い。② に届かないときは error に理由を入れる（部品の枠に出す）。
 * ⚠️ 事業は division で送る（本文の category はゲートウェイの鍵に入るので使わない）。
 * ─────────────────────────────────────────────
 */
export type Params = Record<string, string>;

export const useTeamSummaryPart = <T,>(request: string, params: Params, enabled = true) => {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(enabled);
    const [error, setError] = useState('');
    const seq = useRef(0);
    const key = JSON.stringify(params);

    useEffect(() => {
        if (!enabled) { setLoading(false); return; }
        const my = ++seq.current;
        setLoading(true);
        setError('');
        // ⚠️ StrictMode で effect が2回走っても1回だけ送る
        const timer = window.setTimeout(async () => {
            try {
                const res = await apiClient.get('', { params: { request, ...JSON.parse(key) } });
                if (my !== seq.current) return;
                const body = res?.data as (T & { status?: string }) | undefined;
                if (!body || body.status !== 'ok') throw new Error(`invalid ${request} response`);
                setData(body);
            } catch (e) {
                if (my !== seq.current) return;
                console.error(`${request} に失敗しました:`, e);
                const status = (e as { response?: { status?: number } }).response?.status;
                setError(status === 401 ? 'ログインし直してください。' : '読み込めませんでした。時間をおいて開き直してください。');
            } finally {
                if (my === seq.current) setLoading(false);
            }
        }, 0);
        return () => window.clearTimeout(timer);
    }, [request, key, enabled]);

    return { data, loading, error };
};
