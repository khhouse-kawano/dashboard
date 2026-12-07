import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePagedList } from '../../shared/hooks/usePagedList';
import { useSortable } from '../../shared/hooks/useSortable';
import DataLoading from '../../shared/ui/DataLoading';
import { useListUrlSync } from '../database/listUrl';
import AccessLogFilterBar from './AccessLogFilterBar';
import { PathTable, RowsTable, StaffTable } from './AccessLogTables';
import type { SortProps } from './AccessLogTables';
import { buildScreenNames, DEFAULT_ROWS_SORT, loadAllLogs } from './accessLogFormat';
import type { Conditions, Filter, ListMeta, LogRow, PathRow, StaffRow, Tab } from './accessLogFormat';
import { AL_CSS } from './accessLogStyle';

/**
 * アクセス記録（v2.2.266 新規）。ヘッダーの「システム管理 → アクセス記録」（⚠️ Master だけ。headerScreens.tsx）。
 *
 * ─────────────────────────────────────────────
 *   ② access_log_list（backend-express/src/features/accessLog.ts）で読む。⚠️ ② も Master だけに絞っている。
 *   書くのは ActiveUser.tsx（画面を移ったとき access_log:open、20秒ごとに heartbeat）。
 *
 * ⚠️ 滞在時間は「開いてから最後の heartbeat まで」（20秒ごと）。⚠️ タブを開いたままにしていれば、見ていなくても伸びる。
 * ⚠️ 集計（KPI・画面ごと・担当者ごと）は絞り込み後の全件。明細は新しい順に上限まで。
 * ⚠️ 画面の名前は accessLogFormat.ts の buildScreenNames（URL で引く。名前が無い URL はそのまま出す）。
 * ⚠️ v2.2.355 header/system/AccessLog.tsx から components/accessLog/ に移して部品に分けた（URL /accessLog・見た目・動きは同じ）。
 *   絞り込み AccessLogFilterBar.tsx ／ 3つの表 AccessLogTables.tsx ／ 型と表示の関数 accessLogFormat.ts ／ CSS accessLogStyle.ts。
 *   shared を使う：画面ごと・担当者ごとの並べ替えは useSortable、見出しは SortableTh、読み込み中は DataLoading。
 * ⚠️ 見た目は GoogleReview.tsx・SecurityLog.tsx に合わせている（接頭辞 al_）。⚠️ 閉じるボタンは無い（ページ）。
 * ─────────────────────────────────────────────
 */

const AccessLog = () => {
    /** 開いたときの URL の条件（⚠️ state の初期値にだけ使う） */
    const [initUrl] = useState(() => new URLSearchParams(window.location.search));
    const urlValue = (key: string) => initUrl.get(key) ?? '';
    const initial: Conditions = {
        from: urlValue('from'), to: urlValue('to'), staff: urlValue('staff'), path: urlValue('path'), q: urlValue('q'),
        sort: urlValue('sort') || DEFAULT_ROWS_SORT.key, dir: urlValue('dir') === 'asc' ? 'asc' : urlValue('dir') === 'desc' ? 'desc' : DEFAULT_ROWS_SORT.dir,
    };
    /** 入力欄（⚠️ 「表示」・選択で cond に移す） */
    const [filter, setFilter] = useState<Filter>({ from: initial.from, to: initial.to, staff: initial.staff, path: initial.path, q: initial.q });
    /** ② に送っている条件（⚠️ 変わったら明細を初めの30件から読み直す） */
    const [cond, setCond] = useState<Conditions>(initial);
    const [tab, setTab] = useState<Tab>(initial.path !== '' || initial.staff !== '' ? 'rows' : 'path');

    const screenNames = useMemo(buildScreenNames, []);
    const screenName = useCallback((path: string) => screenNames.get(path) ?? '', [screenNames]);

    /** ② に送る条件・URL（⚠️ 空の条件と既定の並びは出さない。⚠️ 期間が空なら ② が直近7日にする） */
    const listParams = useMemo(() => {
        const p: Record<string, string> = {};
        (['from', 'to', 'staff', 'path', 'q'] as const).forEach((k) => { if (cond[k] !== '') p[k] = cond[k]; });
        if (cond.sort !== DEFAULT_ROWS_SORT.key || cond.dir !== DEFAULT_ROWS_SORT.dir) { p.sort = cond.sort; p.dir = cond.dir; }
        return p;
    }, [cond]);
    useListUrlSync(listParams, 1, 20, []);

    /**
     * v2.2.319 ② の access_log_page（GET）で、明細を並べた30件ずつ読む。明細の表の下までスクロールすると続きを読む（usePagedList）。
     * ⚠️ KPI・画面ごと・担当者ごとは最初のページだけ届く（meta）。⚠️ ② に届かないときは今までの POST の access_log_list に切り替える。
     */
    const tableWrapRef = useRef<HTMLDivElement>(null);
    const { rows, total, meta, loading, error, onScroll } = usePagedList<LogRow>({
        request: 'access_log_page', params: listParams, scrollRef: tableWrapRef, fallback: loadAllLogs, scrollEnabled: tab === 'rows',
    });
    const data = meta.totals ? (meta as unknown as ListMeta) : null;

    // ⚠️ 期間を空で送ったときは ② が決めた期間（直近7日）を入力欄に出す
    useEffect(() => {
        if (data && filter.from === '' && filter.to === '') setFilter((f) => ({ ...f, from: data.from, to: data.to }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data]);

    const apply = (patch: Partial<Filter> = {}) => {
        const next = { ...filter, ...patch };
        setFilter(next);
        setCond((c) => ({ ...c, ...next }));
    };
    const showPath = (path: string) => { setTab('rows'); apply({ path }); };
    const showStaff = (staff: string) => { setTab('rows'); apply({ staff }); };

    /** 画面ごと・担当者ごとの並べ替え（⚠️ 集計は全部届くので画面で並べる。タブを移っても覚えておく） */
    const byPath = useSortable<PathRow>(data?.byPath ?? [], { key: 'views', dir: 'desc' });
    const byStaff = useSortable<StaffRow>(data?.byStaff ?? [], { key: 'views', dir: 'desc' });
    /** 明細の並べ替え（⚠️ ② が並べる。cond の sort・dir） */
    const rowsSort: SortProps = {
        mark: (key) => (cond.sort === key ? (cond.dir === 'asc' ? '▲' : '▼') : ''),
        toggle: (key, firstDir = 'desc') => setCond((c) => (c.sort === key ? { ...c, dir: c.dir === 'asc' ? 'desc' : 'asc' } : { ...c, sort: key, dir: firstDir })),
    };

    const t = data?.totals;
    const kpi = (label: string, value: string) => (
        <div className="al_kpi_card">
            <div className="al_kpi_label">{label}</div>
            <div className="al_kpi_value">{value}</div>
        </div>
    );

    return (
        <div className="al_wrap">
            <style>{AL_CSS}</style>

            <div className="al_inner">
                <div className="al_note">
                    誰が・いつ・どの画面を開いたかの記録です（v2.2.266 から）。管理者だけが見られます。
                </div>

                <AccessLogFilterBar filter={filter} onChange={(patch) => setFilter((f) => ({ ...f, ...patch }))} onApply={apply}
                    staffNames={data?.staffNames ?? []} loading={loading} screenName={screenName} />

                {error !== '' && <div className="al_error" role="alert">{error}</div>}
                {!data && loading && <DataLoading variant="block" />}

                {data && t && (
                    <>
                        <div className="al_kpi">
                            {kpi('開いた回数', t.views.toLocaleString())}
                            {kpi('担当者', `${t.staffCount.toLocaleString()}人`)}
                            {kpi('画面の種類', t.screens.toLocaleString())}
                            {kpi('1人あたりの回数', t.staffCount > 0 ? (Math.round((t.views / t.staffCount) * 10) / 10).toLocaleString() : '0')}
                        </div>

                        <div className="al_caution">
                            滞在時間は、画面を開いてから最後に在席の合図（20秒ごと）が届くまでのおおよその時間です。画面を開いたまま席を離れても伸びます。
                            記録は {data.keepMonths}か月で消えます。
                            {data.truncated && <><br />⚠️ 明細は新しい順に {data.maxRows.toLocaleString()} 行までを出しています（集計はすべての行で数えています）。期間を短くするか、担当者・画面で絞ってください。</>}
                        </div>

                        <div className="al_tabs" role="tablist">
                            {([['path', '画面ごと', byPath.sorted.length], ['staff', '担当者ごと', byStaff.sorted.length], ['rows', '明細', total]] as [Tab, string, number][]).map(([k, label, n]) => (
                                <button key={k} type="button" role="tab" aria-selected={tab === k} className={`al_tab${tab === k ? ' is_active' : ''}`}
                                    onClick={() => setTab(k)}>
                                    {label}<span className="al_tab_count">{n.toLocaleString()}</span>
                                </button>
                            ))}
                        </div>

                        <div className="al_table_wrap" ref={tableWrapRef} onScroll={onScroll}>
                            <table className="al_table">
                                {tab === 'path' && <PathTable rows={byPath.sorted} sort={byPath} loading={loading} screenName={screenName} onPath={showPath} />}
                                {tab === 'staff' && <StaffTable rows={byStaff.sorted} sort={byStaff} loading={loading} onStaff={showStaff} />}
                                {tab === 'rows' && <RowsTable rows={rows} total={total} sort={rowsSort} loading={loading} screenName={screenName} onPath={showPath} onStaff={showStaff} />}
                            </table>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default AccessLog;
