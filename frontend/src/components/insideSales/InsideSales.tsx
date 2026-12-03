import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Card from 'react-bootstrap/Card';
import { useIsSp } from '../../utils/isSp';
import { useNearBottom } from '../../shared/hooks/useNearBottom';
import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
import ControlCard from '../../shared/ui/ControlCard';
import DataLoading from '../../shared/ui/DataLoading';
import { formatDate, getWeekDays, loadWeekByPost, parseDate } from './insideWeek';
import type { InsideWeekData } from './insideWeek';

/**
 * ISカレンダー（インサイドセールスの架電の記録を、週・日のカレンダーで見る）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ v2.2.336 表示している週（月〜日）の架電だけを ② の GET `inside_week` で読む（insideWeek.ts）。
 *   週を変えたときだけ読み直す（⚠️ 日表示で同じ週の中を移っても読み直さない）。担当者は週の中で画面が絞る。
 *   ⚠️ ② に届かないときは今までの POST `inside:list` を1回読み、画面で週に絞る（同じ結果になる）。
 * ⚠️ 週・日表示・担当者は URL にも出す（week・view・date・staff。⚠️ 今週・週表示・全員は出さない）。URL の条件で開く。
 * ⚠️ 上の操作部分は顧客DB と同じカード（shared/ui/ControlCard）。
 * ─────────────────────────────────────────────
 */

// スペース除去ヘルパー
const removeSpaces = (str: string | null | undefined): string => {
    if (!str) return '';
    return str.replace(/[\s　]+/g, '');
};

const WEEK_DAY = ['日', '月', '火', '水', '木', '金', '土'];

/** 開いたときの URL から表示の条件を読む（⚠️ 最初の1回だけ） */
const readUrl = (sp: URLSearchParams) => {
    const view: 'day' | 'week' = sp.get('view') === 'day' ? 'day' : 'week';
    const base = (view === 'day' ? parseDate(sp.get('date')) : null) ?? parseDate(sp.get('week')) ?? new Date();
    return { view, base, staff: sp.get('staff') ?? '' };
};

const InsideSales = () => {
    const isSp = useIsSp();
    const [searchParams, setSearchParams] = useSearchParams();
    const [init] = useState(() => readUrl(searchParams));

    // 💡 状態管理
    const [viewMode, setViewMode] = useState<'day' | 'week'>(init.view);
    const [selectedStaff, setSelectedStaff] = useState<string>(init.staff); // 空文字は全員
    const [baseDate, setBaseDate] = useState<Date>(init.base);
    const [expandedLogIds, setExpandedLogIds] = useState<string[]>([]);
    const [displayLimit, setDisplayLimit] = useState<number>(10);

    // その週（月〜日）。⚠️ これが変わったときだけ ② に取りに行く
    const weekDays = useMemo(() => getWeekDays(baseDate), [baseDate]);
    const week = formatDate(weekDays[0]);
    const thisWeek = formatDate(getWeekDays(new Date())[0]);

    // ==========================================
    // 💡 データ取得（v2.2.336 その週だけ。② に届かないときは今までの POST）
    // ==========================================
    const params = useMemo(() => ({ week }), [week]);
    const fallback = useCallback((p: Record<string, string>) => loadWeekByPost(p.week), []);
    const { data, loading, error } = useGatewayGet<InsideWeekData>('inside_week', params, { fallback });
    // ⚠️ 読み込み中は前の週を出さない（別の週の架電に見えるため）
    const weekData = data && data.week === week ? data : null;

    // ==========================================
    // 💡 URL（⚠️ 既定値は出さない。⚠️ ほかのパラメータは残す）
    // ==========================================
    useEffect(() => {
        const next = new URLSearchParams(searchParams);
        ['week', 'view', 'date', 'staff'].forEach((k) => next.delete(k));
        if (viewMode === 'day') {
            next.set('view', 'day');
            if (formatDate(baseDate) !== formatDate(new Date())) next.set('date', formatDate(baseDate));
        } else if (week !== thisWeek) {
            next.set('week', week);
        }
        if (selectedStaff) next.set('staff', selectedStaff);
        if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true });
    }, [viewMode, baseDate, week, thisWeek, selectedStaff, searchParams, setSearchParams]);

    // ==========================================
    // 💡 スクロール監視 (無限スクロール)
    // ==========================================
    // ⚠️ v2.2.312 共通のフックに（画面全体のスクロール・下の端から100px）
    useNearBottom({ margin: 100, enabled: true, onReach: () => setDisplayLimit(prev => prev + 10) });

    // 表示条件変更時に表示上限をリセット
    useEffect(() => {
        setDisplayLimit(10);
    }, [baseDate, viewMode, selectedStaff]);

    // セレクトボックス用のスタッフ一覧（⚠️ ② が担当者を返さなかったときは、その週の架電の担当者）
    const uniqueStaffList = useMemo(() => {
        if (weekData && weekData.staff.length > 0) return weekData.staff;
        const names = (weekData?.logs ?? []).map(l => removeSpaces(l.staff)).filter(Boolean);
        return Array.from(new Set(names));
    }, [weekData]);

    // 💡 担当者でフィルタリング（未選択は全員）
    const filteredLogs = useMemo(() => {
        const logs = weekData?.logs ?? [];
        if (!selectedStaff) return logs;
        return logs.filter(l => removeSpaces(l.staff) === selectedStaff);
    }, [weekData, selectedStaff]);

    // カレンダーの表示日付
    const targetDays = useMemo(() => (viewMode === 'day' ? [baseDate] : weekDays), [baseDate, viewMode, weekDays]);

    // ==========================================
    // 💡 操作ハンドラー
    // ==========================================
    const moveBy = (days: number) => {
        const d = new Date(baseDate);
        d.setDate(d.getDate() + days);
        setBaseDate(d);
    };
    const handlePrev = () => moveBy(viewMode === 'week' ? -7 : -1);
    const handleNext = () => moveBy(viewMode === 'week' ? 7 : 1);
    const handleToday = () => setBaseDate(new Date());

    const toggleExpand = (logId: string) => {
        setExpandedLogIds(prev =>
            prev.includes(logId) ? prev.filter(id => id !== logId) : [...prev, logId]
        );
    };

    const rangeText = viewMode === 'week'
        ? `${formatDate(targetDays[0])} 〜 ${formatDate(targetDays[6])}`
        : `${formatDate(targetDays[0])}（${WEEK_DAY[targetDays[0].getDay()]}）`;

    return (
        // ⚠️ minWidth: 0 が無いと横スクロールが効かない。
        //   App.tsx の <div className="d-flex pt-4"> の直下に <Routes> があるため、
        //   この要素は flex アイテムになる。flex アイテムの min-width は既定で auto で、
        //   中身（週表示の minWidth: 1400px のグリッド）より小さくなれない。
        //   結果、この要素自体が 1400px 以上に広がってページ全体がはみ出し、
        //   下の overflowX: 'auto' が働く余地が無くなっていた。
        //   minWidth: 0 で「中身より小さくなってよい」と明示すると、
        //   はみ出し分が内側のスクロールに収まる。
        <div
            className="rk_wrap dbk_wrap"
            style={{
                backgroundColor: '#fff',
                // ⚠️ スマホは上にヘッダーが重なるので空ける（以前の画面と同じ 30px）
                paddingTop: isSp ? '46px' : undefined,
                minHeight: '100vh',
                width: '100%',
                minWidth: 0,
                flex: 1,
            }}
        >
            {/* ⚠️ v2.2.336 上の操作部分は顧客DB と同じカード */}
            {/* ⚠️ 週の範囲と件数はタイトルの右（⚠️ 操作カードの右端は Active users の小窓に隠れる） */}
            {/* ⚠️ v2.2.342 画面の名前は画面の上のラベル（App.tsx）。ここにはタイトルを出さない */}
            <ControlCard extra={(
                <>
                    <span className="text-secondary" style={{ fontSize: '12px' }}>
                        {rangeText}{weekData && `・${filteredLogs.filter(l => targetDays.some(d => formatDate(d) === l.day)).length}件`}
                    </span>
                    {loading && <DataLoading variant="inline" />}
                </>
            )}>
                <div className="m-1">
                    <select className="target" value={selectedStaff} aria-label="担当者" onChange={(e) => setSelectedStaff(e.target.value)}>
                        <option value="">担当者：全員</option>
                        {uniqueStaffList.map(s => <option key={s} value={removeSpaces(s)}>{s}</option>)}
                    </select>
                </div>
                <button type="button" className={`rk_btn m-1 ${viewMode === 'week' ? '' : 'rk_btn_ghost'}`} aria-pressed={viewMode === 'week'}
                    onClick={() => setViewMode('week')}>週</button>
                <button type="button" className={`rk_btn m-1 ${viewMode === 'day' ? '' : 'rk_btn_ghost'}`} aria-pressed={viewMode === 'day'}
                    onClick={() => setViewMode('day')}>日</button>
                <button type="button" className="rk_btn rk_btn_ghost m-1" onClick={handlePrev}><i className="fa-solid fa-chevron-left"></i>前</button>
                <button type="button" className="rk_btn rk_btn_ghost m-1" onClick={handleToday}>今日</button>
                <button type="button" className="rk_btn rk_btn_ghost m-1" onClick={handleNext}>次<i className="fa-solid fa-chevron-right ms-1"></i></button>
            </ControlCard>

            {error && <div className="alert alert-danger py-2 mt-2" style={{ fontSize: '12px' }}>{error}</div>}

            {/* 💡 横幅100%固定・スクロールラッパー */}
            <div className="w-100 mt-3" style={{ overflowX: 'auto', paddingBottom: '16px', WebkitOverflowScrolling: 'touch' }}>
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: viewMode === 'week' ? 'repeat(7, 1fr)' : '1fr',
                        gap: '12px',
                        minWidth: viewMode === 'week' ? '1400px' : '100%'
                    }}
                >
                    {targetDays.map(d => {
                        const dateStr = formatDate(d);
                        const dayLogs = filteredLogs.filter(l => l.day === dateStr);
                        const weekDayStr = WEEK_DAY[d.getDay()];
                        const isToday = dateStr === formatDate(new Date());

                        return (
                            <div key={dateStr} className="d-flex flex-column">
                                {/* 日付ヘッダー */}
                                <div className={`text-center fw-bold mb-2 p-2 rounded shadow-sm border ${isToday ? 'border-primary bg-primary text-white' : 'border-light bg-white'}`}>
                                    <span style={{ fontSize: '13px', color: isToday ? '#fff' : (d.getDay() === 0 ? '#e53e3e' : d.getDay() === 6 ? '#3182ce' : '#4a5568') }}>
                                        {dateStr} ({weekDayStr})
                                    </span>
                                </div>

                                {/* 架電カードリスト */}
                                <div className="d-flex flex-column gap-2" style={{ flexGrow: 1, backgroundColor: '#f4f5f7', padding: '8px', borderRadius: '6px' }}>
                                    {!weekData ? (
                                        loading ? <DataLoading variant="block" /> : null
                                    ) : dayLogs.length > 0 ? (
                                        dayLogs.slice(0, displayLimit).map((log) => {
                                            const isExpanded = expandedLogIds.includes(log.logId);
                                            const isLongNote = log.note.length > 20;
                                            const truncatedNote = isLongNote ? log.note.substring(0, 20) + '...' : log.note;

                                            return (
                                                <Card
                                                    key={log.logId}
                                                    className="shadow-sm border-0"
                                                    style={{ borderLeft: '3px solid #5e72e4' }}
                                                >
                                                    <Card.Body className="p-2">
                                                        {/* 1行目: 時間 / 店舗 / アクション */}
                                                        <div className="d-flex justify-content-between align-items-center mb-1 gap-2">
                                                            <div className="d-flex align-items-center gap-2 text-muted fw-bold" style={{ fontSize: '10px' }}>
                                                                <span>{log.time}</span>
                                                                <span><i className="bi bi-shop me-1"></i>{log.shop}</span>
                                                            </div>
                                                            <span className="badge bg-light text-primary border border-primary px-1 py-0" style={{ fontSize: '9px' }}>
                                                                {log.action}
                                                            </span>
                                                        </div>

                                                        {/* 💡 顧客名 と 架電スタッフ（未選択時） */}
                                                        <div className="d-flex justify-content-between align-items-center mb-2 gap-1">
                                                            <div className="fw-bold text-dark text-truncate" style={{ fontSize: '12px' }}>
                                                                {log.name} 様
                                                            </div>
                                                            {/* 担当者が全員表示(空文字)の場合は、誰が架電したかわかるようにバッジを表示 */}
                                                            {!selectedStaff && (
                                                                <span className="badge bg-secondary text-white" style={{ fontSize: '9px', fontWeight: 'normal' }}>
                                                                    <i className="bi bi-headset me-1"></i>{log.staff}
                                                                </span>
                                                            )}
                                                        </div>

                                                        {/* note表示 (クリック展開) */}
                                                        <div
                                                            className="text-secondary p-2 rounded"
                                                            style={{
                                                                fontSize: '11px',
                                                                whiteSpace: 'pre-wrap',
                                                                wordBreak: 'break-word',
                                                                backgroundColor: isExpanded ? '#fffaf0' : '#f8f9fa',
                                                                cursor: isLongNote ? 'pointer' : 'default',
                                                                transition: 'background-color 0.2s'
                                                            }}
                                                            onClick={() => isLongNote && toggleExpand(log.logId)}
                                                        >
                                                            {isExpanded ? log.note : truncatedNote}

                                                            {isLongNote && (
                                                                <div className="text-primary text-end mt-1 fw-bold" style={{ fontSize: '9px' }}>
                                                                    {isExpanded ? (
                                                                        <span><i className="bi bi-chevron-up"></i> 閉じる</span>
                                                                    ) : (
                                                                        <span><i className="bi bi-chevron-down"></i> 続きを読む</span>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </Card.Body>
                                                </Card>
                                            );
                                        })
                                    ) : (
                                        <div className="text-center text-muted p-2" style={{ fontSize: '10px' }}>
                                            -
                                        </div>
                                    )}
                                    {/* さらに表示のアナウンス */}
                                    {dayLogs.length > displayLimit && (
                                        <div className="text-center text-muted mt-2" style={{ fontSize: '10px' }}>
                                            ...スクロールしてさらに表示
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default InsideSales;
