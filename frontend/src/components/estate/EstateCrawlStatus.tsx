import React, { useState } from 'react';
import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
import { monthDayTime } from '../../shared/format/jstDate';
import PortalBadge from '../../shared/estate/PortalBadge';
import { siteLabel, type EstateCrawlStatus as CrawlStatusData } from '../../shared/estate/estateTypes';

/**
 * 巡回の状況（v2.2.376 新規）。土地情報の画面の上に、一覧（ポータル×エリア）ごとに「最後に1ページ目から最後まで見た日時」を出す。
 *
 * ─────────────────────────────────────────────
 *   ② estate_crawl_status（GET。backend-express/src/features/estateDb/crawl.ts）で読む。
 *   売却済みの判定は「一覧を最後まで見たのに続けて出てこなかった」なので、巡回が古い一覧の物件は販売中のまま残る。それが分かるように出す。
 * ⚠️ 最後まで見てから staleHours（36時間）を過ぎた一覧は黄色（毎日巡回する前提）。途中の巡回は「n／最後 ページ」。
 * ⚠️ はじめは畳んでおき、見出しに一覧の数と古い一覧の数だけ出す。
 * ⚠️ ② だけの表なので予備（POST）は無い。読めなければ何も出さない（物件の一覧は見られるように）。
 * ─────────────────────────────────────────────
 */

const CSS = `
.ecs_box { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; font-size: 12px; }
.ecs_head { width: 100%; display: flex; align-items: center; gap: 8px; padding: 7px 12px; background: none; border: none; text-align: left; color: #374151; cursor: pointer; }
.ecs_head b { font-weight: 600; }
.ecs_warn { color: #92400e; background: #fef3c7; border-radius: 999px; padding: 0 8px; }
.ecs_table { width: 100%; border-collapse: collapse; }
.ecs_table th { font-weight: 500; color: #6b7280; background: #f9fafb; padding: 4px 10px; border-top: 1px solid #e5e7eb; white-space: nowrap; }
.ecs_table td { padding: 4px 10px; border-top: 1px solid #f3f4f6; vertical-align: middle; }
.ecs_table tr.is_stale td { background: #fffbeb; }
.ecs_num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ecs_sub { color: #6b7280; }
.ecs_key { color: #9ca3af; font-size: 11px; word-break: break-all; }
.ecs_foot { padding: 6px 12px; color: #6b7280; border-top: 1px solid #f3f4f6; }
`;

const NO_PARAMS = {};

const EstateCrawlStatus = () => {
    const { data } = useGatewayGet<CrawlStatusData>('estate_crawl_status', NO_PARAMS);
    const [open, setOpen] = useState(false);
    if (!data) return null;
    const stale = data.rows.filter((r) => r.stale).length;

    return (
        <div className="ecs_box">
            <style>{CSS}</style>
            <button type="button" className="ecs_head" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
                <i className={`fa-solid ${open ? 'fa-chevron-down' : 'fa-chevron-right'}`} aria-hidden="true" />
                <b>巡回の状況</b>
                <span className="ecs_sub">{data.rows.length > 0 ? `${data.rows.length} 件の一覧` : 'まだ巡回がありません'}</span>
                {stale > 0 && <span className="ecs_warn">{`${data.staleHours}時間以上 最後まで見ていない一覧 ${stale} 件`}</span>}
            </button>
            {open && (
                <>
                    {data.rows.length > 0 && (
                        <table className="ecs_table">
                            <thead>
                                <tr>
                                    <th>ポータル</th><th>エリア</th><th>最後まで見た日時</th>
                                    <th className="ecs_num">ページ</th><th className="ecs_num">物件</th><th className="ecs_num">売却済みにした</th><th>途中の巡回</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.rows.map((r) => (
                                    <tr key={`${r.site} ${r.listKey}`} className={r.stale ? 'is_stale' : ''}>
                                        <td><PortalBadge site={r.site} size={14} /> {siteLabel(r.site)}</td>
                                        <td>{r.pref || '-'}<div className="ecs_key">{r.listKey}</div></td>
                                        <td>{r.last ? monthDayTime(r.last.finishedAt) : <span className="ecs_sub">まだ最後まで見ていません</span>}</td>
                                        <td className="ecs_num">{r.last ? r.last.pages.toLocaleString() : '-'}</td>
                                        <td className="ecs_num">{r.last ? r.last.items.toLocaleString() : '-'}</td>
                                        <td className="ecs_num">{r.last ? r.last.sold.toLocaleString() : '-'}</td>
                                        <td className="ecs_sub">
                                            {r.progress
                                                ? `${r.progress.pages}／${r.progress.lastPage ?? '?'} ページ（${monthDayTime(r.progress.lastAt)}・${r.progress.staffName}）`
                                                : '-'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                    <div className="ecs_foot">
                        一覧を1ページ目から最後のページまで続けて見ると「最後まで見た」になります。
                        {`最後まで見た巡回で ${data.missedCrawls} 回続けて出てこなかった物件を「売却済み」にします。`}
                        巡回していない一覧の物件は販売中のままです（黄色の一覧は、売れていても販売中と出ていることがあります）。
                    </div>
                </>
            )}
        </div>
    );
};

export default EstateCrawlStatus;
