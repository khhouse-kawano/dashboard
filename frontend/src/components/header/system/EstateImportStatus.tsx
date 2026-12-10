import React, { useMemo, useState } from 'react';
import { useGatewayGet } from '../../../shared/hooks/useGatewayGet';
import EstatePatrolList from './EstatePatrolList';

/**
 * 土地情報の取り込み状況（v2.2.364 新規）。ヘッダーの「システム管理 → 土地情報の取り込み状況」（⚠️ Master だけ。headerScreens.tsx）。
 *
 * ─────────────────────────────────────────────
 *   ② estate_import_status（GET。backend-express/src/features/estateDb/status.ts）で読む。⚠️ ② も Master だけに絞っている。
 *   書くのは Chrome の拡張機能 estate-collector/（社員がポータルの土地の一覧を開いたときに、そのページの物件を送る）。
 *
 * ⚠️ 読み取りエラーは「拡張機能の直しが要る合図」（一覧なのに0件・必須の項目が半分以上取れない）。同じページは1日1回だけ届く。
 * ⚠️ ② だけの画面なので予備（POST）は無い。届かないときは「読み込めません」と出す。
 * ⚠️ v2.2.366 いちばん下に巡回リスト（EstatePatrolList.tsx。拡張機能のポップアップに出す一覧ページ）。
 * ⚠️ 見た目は GoogleReview.tsx・SyncLog.tsx に合わせている（接頭辞 eis_）。⚠️ 閉じるボタンは無い（ページ。HeaderPage.tsx）。
 * ─────────────────────────────────────────────
 */

type Site = 'athome' | 'suumo' | 'homes';
const SITE_LABEL: Record<Site, string> = { athome: 'アットホーム', suumo: 'SUUMO', homes: "HOME'S" };
const siteLabel = (s: string) => SITE_LABEL[s as Site] ?? s;

interface SiteStat {
    site: Site;
    total: number;
    active: number;
    /** v2.2.376 売却済み（以前は check 要確認） */
    ended: number;
    newToday: number;
    priceDownWeek: number;
    pagesToday: number;
    lastSeen: string | null;
}
interface StaffStat {
    staffId: number | null;
    name: string;
    pages: number;
    items: number;
    newItems: number;
    sites: string[];
    lastAt: string;
}
interface ErrorRow {
    id: number;
    createdAt: string;
    staffName: string;
    site: Site;
    pageUrl: string;
    count: number;
    extVersion: string;
    parserVersion: string;
    error: string;
}
interface StatusData {
    status: 'ok';
    staffDays: number;
    kpi: { active: number; newToday: number; priceDownWeek: number; ended: number; errorsWeek: number };
    sites: SiteStat[];
    staff: StaffStat[];
    errors: ErrorRow[];
}

type StaffKey = 'name' | 'pages' | 'items' | 'newItems' | 'lastAt';
const NO_PARAMS = {};

const EstateImportStatus = () => {
    const { data, loading, error } = useGatewayGet<StatusData>('estate_import_status', NO_PARAMS);
    const [sort, setSort] = useState<{ key: StaffKey; dir: 'asc' | 'desc' }>({ key: 'items', dir: 'desc' });

    const staff = useMemo(() => {
        const dir = sort.dir === 'asc' ? 1 : -1;
        return [...(data?.staff ?? [])].sort((a, b) => {
            const av = a[sort.key];
            const bv = b[sort.key];
            return (typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv), 'ja')) * dir;
        });
    }, [data, sort]);

    const th = (label: string, key: StaffKey, numeric = false) => {
        const active = sort.key === key;
        return (
            <th className={`eis_th eis_th_sort${numeric ? ' eis_num' : ''}`} title="クリックで並べ替え"
                onClick={() => setSort((s) => (active ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'name' ? 'asc' : 'desc' }))}>
                {label}<span className={`eis_sort_icon${active ? ' is_active' : ''}`}>{active ? (sort.dir === 'asc' ? '▲' : '▼') : '⇅'}</span>
            </th>
        );
    };

    const kpi = (label: string, value: number, tone?: 'bad' | 'warn') => (
        <div className="eis_kpi_card">
            <div className="eis_kpi_label">{label}</div>
            <div className={`eis_kpi_value${tone && value > 0 ? ` is_${tone}` : ''}`}>{value.toLocaleString()}</div>
        </div>
    );

    return (
        <div className="eis_wrap">
            <style>{`
                .eis_wrap { font-size: 13px; color: #1f2937; height: 100%; display: flex; flex-direction: column;
                            padding: 12px 40px 20px; box-sizing: border-box; overflow: auto; }
                .eis_inner { width: 100%; max-width: 1500px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
                .eis_note { font-size: 11px; color: #6b7280; }
                .eis_h { font-size: 13px; font-weight: 700; color: #374151; margin: 4px 0 0; }
                .eis_kpi { display: flex; gap: 10px; flex-wrap: wrap; }
                .eis_kpi_card { flex: 1 1 130px; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 14px; }
                .eis_kpi_label { font-size: 11px; color: #6b7280; }
                .eis_kpi_value { font-size: 20px; font-weight: 700; line-height: 1.2; font-variant-numeric: tabular-nums; }
                .eis_kpi_value.is_bad { color: #b91c1c; }
                .eis_kpi_value.is_warn { color: #b45309; }
                .eis_caution { font-size: 11px; color: #92400e; line-height: 1.8; background: #fffbeb; border: 1px solid #fde68a;
                               border-radius: 8px; padding: 8px 12px; }
                .eis_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; }
                .eis_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; max-height: 420px; }
                .eis_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
                .eis_th { position: sticky; top: 0; z-index: 2; background: #f8fafc; border-bottom: 1px solid #e5e7eb;
                          padding: 9px 10px; font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; text-align: left; }
                .eis_th_sort { cursor: pointer; user-select: none; }
                .eis_th_sort:hover { background: #eef2f7; }
                .eis_sort_icon { margin-left: 6px; font-size: 10px; color: #cbd5e1; }
                .eis_sort_icon.is_active { color: #2563eb; }
                .eis_td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
                .eis_row:hover > .eis_td { background: #f8fafc; }
                .eis_num { white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; }
                .eis_time { white-space: nowrap; font-variant-numeric: tabular-nums; }
                .eis_url { font-size: 11px; color: #1d4ed8; overflow-wrap: anywhere; }
                .eis_sub { font-size: 11px; color: #9ca3af; }
                .eis_bad { color: #b91c1c; font-weight: 700; }
                .eis_empty { text-align: center; color: #9ca3af; padding: 24px 0; }
                @media (max-width: 900px) { .eis_wrap { padding: 12px 16px 16px; } }
            `}</style>

            <div className="eis_inner">
                <div className="eis_note">
                    社員が Chrome の拡張機能「土地情報DB 取り込み」を入れてアットホーム・SUUMO・HOME'S の土地の一覧を開いたときに、
                    そのページの物件が取り込まれます。サイト別の件数・社員別の取り込み・読み取りエラーを見る画面です（管理者だけ）。
                </div>

                {loading && <div className="eis_note">読み込み中…</div>}
                {error !== '' && <div className="eis_error" role="alert">取り込み状況を読み込めません。（{error}）</div>}

                {data && (
                    <>
                        <div className="eis_kpi">
                            {kpi('販売中の物件', data.kpi.active)}
                            {kpi('今日の新着', data.kpi.newToday)}
                            {kpi('この7日の値下げ', data.kpi.priceDownWeek, 'warn')}
                            {kpi('売却済み', data.kpi.ended)}
                            {kpi('この7日の読み取りエラー', data.kpi.errorsWeek, 'bad')}
                        </div>

                        <div className="eis_h">サイト別</div>
                        <div className="eis_table_wrap">
                            <table className="eis_table">
                                <thead>
                                    <tr>
                                        <th className="eis_th">サイト</th>
                                        <th className="eis_th eis_num">物件（全体）</th>
                                        <th className="eis_th eis_num">販売中</th>
                                        <th className="eis_th eis_num">売却済み</th>
                                        <th className="eis_th eis_num">今日の新着</th>
                                        <th className="eis_th eis_num">この7日の値下げ</th>
                                        <th className="eis_th eis_num">今日開かれたページ</th>
                                        <th className="eis_th">最後に取り込んだ日時</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.sites.map((s) => (
                                        <tr key={s.site} className="eis_row">
                                            <td className="eis_td">{siteLabel(s.site)}</td>
                                            <td className="eis_td eis_num">{s.total.toLocaleString()}</td>
                                            <td className="eis_td eis_num">{s.active.toLocaleString()}</td>
                                            <td className="eis_td eis_num">{s.ended.toLocaleString()}</td>
                                            <td className="eis_td eis_num">{s.newToday.toLocaleString()}</td>
                                            <td className="eis_td eis_num">{s.priceDownWeek.toLocaleString()}</td>
                                            <td className="eis_td eis_num">{s.pagesToday.toLocaleString()}</td>
                                            <td className="eis_td eis_time">{s.lastSeen ?? <span className="eis_sub">まだありません</span>}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="eis_h">社員別（直近{data.staffDays}日）</div>
                        <div className="eis_table_wrap">
                            <table className="eis_table">
                                <thead>
                                    <tr>
                                        {th('社員', 'name')}
                                        <th className="eis_th">見たサイト</th>
                                        {th('開いたページ', 'pages', true)}
                                        {th('取り込んだ物件（のべ）', 'items', true)}
                                        {th('新着', 'newItems', true)}
                                        {th('最後に開いた日時', 'lastAt')}
                                    </tr>
                                </thead>
                                <tbody>
                                    {staff.length === 0 && <tr><td className="eis_td eis_empty" colSpan={6}>この期間の取り込みはありません</td></tr>}
                                    {staff.map((s) => (
                                        <tr key={s.staffId ?? s.name} className="eis_row">
                                            <td className="eis_td">{s.name}</td>
                                            <td className="eis_td">{s.sites.map(siteLabel).join('・')}</td>
                                            <td className="eis_td eis_num">{s.pages.toLocaleString()}</td>
                                            <td className="eis_td eis_num">{s.items.toLocaleString()}</td>
                                            <td className="eis_td eis_num">{s.newItems.toLocaleString()}</td>
                                            <td className="eis_td eis_time">{s.lastAt}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="eis_h">読み取りエラー（新しい順に50件）</div>
                        <div className="eis_caution">
                            一覧ページなのに物件を1件も読めない、または必須の項目（物件番号・価格・所在地）が半分以上取れないときに届きます。
                            同じサイトで続くときは、サイトの画面が変わった可能性があります（拡張機能の直しが要ります）。サイトの認証の画面は届きません。
                        </div>
                        <div className="eis_table_wrap">
                            <table className="eis_table">
                                <thead>
                                    <tr>
                                        <th className="eis_th">日時</th>
                                        <th className="eis_th">サイト</th>
                                        <th className="eis_th">社員</th>
                                        <th className="eis_th">内容</th>
                                        <th className="eis_th eis_num">読めた件数</th>
                                        <th className="eis_th">版</th>
                                        <th className="eis_th">ページ</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.errors.length === 0 && <tr><td className="eis_td eis_empty" colSpan={7}>読み取りエラーはありません</td></tr>}
                                    {data.errors.map((e) => (
                                        <tr key={e.id} className="eis_row">
                                            <td className="eis_td eis_time">{e.createdAt}</td>
                                            <td className="eis_td">{siteLabel(e.site)}</td>
                                            <td className="eis_td">{e.staffName}</td>
                                            <td className="eis_td eis_bad">{e.error}</td>
                                            <td className="eis_td eis_num">{e.count.toLocaleString()}</td>
                                            <td className="eis_td eis_time">{e.extVersion}<div className="eis_sub">{e.parserVersion}</div></td>
                                            <td className="eis_td"><a className="eis_url" href={e.pageUrl} target="_blank" rel="noopener noreferrer">{e.pageUrl}</a></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                <EstatePatrolList />
            </div>
        </div>
    );
};

export default EstateImportStatus;
