import { useEffect, useRef, useState } from 'react';
import apiClient from '../../utils/apiClient';

/**
 * 開始月〜終了月のぶんだけ読む（GET。v2.2.326。販促媒体別 customer_period・店舗別 shop_period）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 読み直すのは開始月・終了月が変わったときだけ（店舗・課・エリアなどの絞り込みは今までどおり画面で行う）。
 * ⚠️ ② に届かないとき（① の GET の許可リストが古い・② が止まっているなど）は、今までの POST（全件）を1回だけ読み、
 *   それからは期間を変えても読み直さない（全件を持っているので、画面の絞り込みだけで足りる）。
 *   ⚠️ 権限・ログイン切れ（401・403）は切り替えない。
 * ⚠️ 届いた行は、画面が今までと同じ式でもう一度絞る（② の絞り込みは features/periodFilter.ts。同じ式なので数は変わらない）。
 * ⚠️ 読み込みの順番が入れ替わっても古い応答で上書きしない（seq）。
 * ─────────────────────────────────────────────
 */
export interface PeriodDataOptions {
    /** GET の request（customer_period / shop_period） */
    request: string;
    /** 予備の POST の request（customer / shop） */
    fallbackRequest: string;
    category: string;
    startMonth: string;
    endMonth: string;
}

export type PeriodData = Record<string, unknown>;

const statusOf = (e: unknown): number | undefined => (e as { response?: { status?: number } }).response?.status;

export const usePeriodData = ({ request, fallbackRequest, category, startMonth, endMonth }: PeriodDataOptions) => {
    const [data, setData] = useState<PeriodData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    /** 予備（全件）を読み込み済みか。⚠️ 読み込み済みなら期間を変えても読み直さない */
    const fallbackLoaded = useRef(false);
    const seq = useRef(0);

    useEffect(() => {
        if (fallbackLoaded.current) return;
        const mySeq = ++seq.current;
        setLoading(true);
        // ⚠️ StrictMode の2回の effect を setTimeout(0) で1回にまとめる（usePagedList と同じ）
        const timer = window.setTimeout(async () => {
            try {
                const res = await apiClient.get('', { params: { request, category, startMonth, endMonth } });
                const body = res?.data as PeriodData | undefined;
                if (!body || body.status !== 'ok' || !Array.isArray(body.customer)) throw new Error(`invalid ${request} response`);
                if (mySeq !== seq.current) return;
                setData(body);
                setError('');
                setLoading(false);
            } catch (e) {
                if (mySeq !== seq.current) return;
                const status = statusOf(e);
                if (status === 401 || status === 403) {
                    setError(status === 403 ? 'この画面を見る権限がありません。' : 'ログインし直してください。');
                    setLoading(false);
                    return;
                }
                console.error(`${request} に失敗しました。全件の読み込みに切り替えます:`, e);
                try {
                    const res = await apiClient.post('', { request: fallbackRequest, category });
                    if (mySeq !== seq.current) return;
                    fallbackLoaded.current = true;
                    setData(res.data as PeriodData);
                    setError('');
                } catch (e2) {
                    if (mySeq !== seq.current) return;
                    console.error(`${fallbackRequest} の予備（全件の読み込み）にも失敗しました:`, e2);
                    setError('読み込めませんでした。時間をおいて開き直してください。');
                } finally {
                    if (mySeq === seq.current) setLoading(false);
                }
            }
        }, 0);
        return () => window.clearTimeout(timer);
    }, [request, fallbackRequest, category, startMonth, endMonth]);

    return { data, loading, error };
};

/** 開いたときの期間（v2.2.326 の指示：今月の5か月前〜今月の6か月）。'YYYY/MM' */
export const defaultPeriod = (now: Date = new Date()): { start: string; end: string } => {
    const fmt = (d: Date) => `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    return { start: fmt(new Date(now.getFullYear(), now.getMonth() - 5, 1)), end: fmt(new Date(now.getFullYear(), now.getMonth(), 1)) };
};
