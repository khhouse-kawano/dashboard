import React, { useMemo } from 'react';
import { useSortable } from '../hooks/useSortable';
import DataLoading from '../ui/DataLoading';
import SortableTh from '../ui/SortableTh';
import { useOnceStyle } from '../ui/useOnceStyle';

/**
 * Meta 広告の成果の表（v2.2.355 新規。アクセス解析の詳細 header/inquiry/TrackingDetail.tsx の「Meta 広告」から切り出した）。
 *
 * ─────────────────────────────────────────────
 * 上に合計（費用・表示・クリック・CTR・CV・CPA）、下に広告ごとの表（見出しを押すと並べ替え。shared/hooks/useSortable.ts）。
 * ⚠️ 行の形は ② の tracking_detail の ads・team_summary_meta の ads と同じ（MetaAdRow）。
 * ⚠️ meta が false の行（Meta に無い広告ID。utm_content だけ）は、費用・表示・クリックを「—」にする。
 * ⚠️ 広告の画像の URL は数日で期限が切れる（② が取り込むたびに新しくする）。読めないときは隠す（場所は空けておく）。
 * ⚠️ 読み込み中は表の中に DataLoading（shared/ui/DataLoading.tsx）を出す。
 * ⚠️ 見た目は GoogleReview.tsx に合わせる（接頭辞 ma_。useOnceStyle で1回だけ入れる）。
 *
 * 使っている画面：アクセス解析の詳細（流入元が Meta・Meta の広告に着地したページ）・チームサマリー
 * ─────────────────────────────────────────────
 */

export type MetaAdRow = {
    adId: string; name: string; campaign: string; adset: string; status: string; thumbnail: string; meta: boolean;
    impressions: number; clicks: number; spend: number; landings: number; cv: number;
};
/** ② の Meta の準備の状態（configured：トークンがある／ready：表がある） */
export type MetaStatus = { configured: boolean; ready: boolean };

const yen = (n: number): string => `${Math.round(n).toLocaleString()}円`;
export const pct = (a: number, b: number): string => (b > 0 ? `${((a / b) * 100).toFixed(1)}%` : '—');

const CSS = `
.ma_wrap { display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: #1f2937; }
.ma_note { font-size: 11px; color: #92400e; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 6px 10px; }
.ma_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; }
.ma_sum { font-size: 12px; background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 8px; padding: 6px 10px; }
.ma_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; }
.ma_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.ma_th { position: sticky; top: 0; z-index: 1; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 7px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
.ma_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: middle; }
.ma_num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ma_empty { color: #9ca3af; text-align: center; padding: 16px; }
.ma_ad { display: flex; gap: 8px; align-items: center; min-width: 200px; }
.ma_thumb { width: 40px; height: 40px; border-radius: 6px; object-fit: cover; flex-shrink: 0; background: #f3f4f6; border: 1px solid #e5e7eb; }
.ma_ad_name { font-weight: 700; font-size: 12px; }
.ma_sub { font-size: 11px; color: #6b7280; }
.ma_status { margin-left: 6px; font-size: 10px; color: #6b7280; background: #f3f4f6; border-radius: 999px; padding: 1px 6px; }
`;

type Props = {
    /** 読み込み前・失敗は null */
    ads: MetaAdRow[] | null;
    /** 合計と Meta の数字の注意書きを出すか（false：utm_content だけの広告別） */
    showMeta: boolean;
    status?: MetaStatus;
    loading?: boolean;
    error?: string;
    /** 表の高さの上限（px）。見出しは固定 */
    maxHeight?: number;
    /** 表が空のときの一言 */
    emptyText?: string;
};

const COLS = 8;

const MetaAdsTable: React.FC<Props> = ({ ads, showMeta, status, loading = false, error = '', maxHeight = 280, emptyText = 'この期間に費用・表示・着地のある広告はありません。' }) => {
    useOnceStyle('meta-ads-table', CSS);
    // ⚠️ CPA は CV が無い・Meta に無い広告では空（並べ替えで最後）
    const rows = useMemo(() => (ads ?? []).map((a) => ({ ...a, cpa: a.meta && a.cv > 0 ? a.spend / a.cv : null })), [ads]);
    const { sorted, toggle, mark } = useSortable(rows, { key: 'spend', dir: 'desc' });
    const total = useMemo(() => rows.filter((a) => a.meta).reduce((t, a) => ({ spend: t.spend + a.spend, imp: t.imp + a.impressions, clicks: t.clicks + a.clicks, cv: t.cv + a.cv }), { spend: 0, imp: 0, clicks: 0, cv: 0 }), [rows]);

    const head = (label: string, key: string, firstDir: 'asc' | 'desc' = 'desc') => (
        <SortableTh className="ma_th" numClass="ma_num" label={label} mark={mark(key)} onClick={() => toggle(key, firstDir)} />
    );

    return (
        <div className="ma_wrap">
            {error !== '' && <div className="ma_error" role="alert">{error}</div>}
            {showMeta && status && !status.configured && <div className="ma_note">※ Meta 広告のトークンが設定されていないため、表示回数・費用はありません。</div>}
            {showMeta && status && status.configured && !status.ready && <div className="ma_note">※ Meta 広告の表がまだありません（データベースの準備が必要です）。</div>}
            {showMeta && total.spend > 0 && (
                <div className="ma_sum">
                    費用 <b>{yen(total.spend)}</b>・表示 <b>{total.imp.toLocaleString()}</b>・クリック <b>{total.clicks.toLocaleString()}</b>（CTR {pct(total.clicks, total.imp)}）・CV <b>{total.cv}</b>・CPA <b>{total.cv > 0 ? yen(total.spend / total.cv) : '—'}</b>
                </div>
            )}
            <div className="ma_table_wrap" style={{ maxHeight }}>
                <table className="ma_table">
                    <thead>
                        <tr>
                            <th className="ma_th">広告</th>
                            {head('費用', 'spend')}
                            {head('表示', 'impressions')}
                            {head('クリック', 'clicks')}
                            <th className="ma_th ma_num">CTR</th>
                            {head('着地', 'landings')}
                            {head('CV', 'cv')}
                            {head('CPA', 'cpa', 'asc')}
                        </tr>
                    </thead>
                    <tbody>
                        {loading && <DataLoading variant="row" colSpan={COLS} />}
                        {!loading && sorted.length === 0 && error === '' && (
                            <tr><td className="ma_td ma_empty" colSpan={COLS}>{emptyText}</td></tr>
                        )}
                        {!loading && sorted.map((a) => (
                            <tr key={a.adId}>
                                <td className="ma_td">
                                    <div className="ma_ad">
                                        {a.thumbnail ? <img className="ma_thumb" src={a.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer"
                                                onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} /> : <div className="ma_thumb" />}
                                        <div>
                                            <div className="ma_ad_name">{a.name || a.adId}</div>
                                            <div className="ma_sub">{a.campaign}{a.adset && ` ／ ${a.adset}`}{a.status && a.status !== 'ACTIVE' && <span className="ma_status">{a.status === 'PAUSED' ? '停止中' : a.status}</span>}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className="ma_td ma_num">{a.meta ? yen(a.spend) : '—'}</td>
                                <td className="ma_td ma_num">{a.meta ? a.impressions.toLocaleString() : '—'}</td>
                                <td className="ma_td ma_num">{a.meta ? a.clicks.toLocaleString() : '—'}</td>
                                <td className="ma_td ma_num">{a.meta ? pct(a.clicks, a.impressions) : '—'}</td>
                                <td className="ma_td ma_num">{a.landings.toLocaleString()}</td>
                                <td className="ma_td ma_num">{a.cv > 0 ? <b>{a.cv}</b> : 0}</td>
                                <td className="ma_td ma_num">{a.cpa !== null ? yen(a.cpa) : '—'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="ma_note">※ 費用・表示・クリックは Meta の数字、着地・CV はサイトの記録です。広告ブロッカーや表示前の離脱があるため、クリックと着地は一致しません。</div>
        </div>
    );
};

export default MetaAdsTable;
