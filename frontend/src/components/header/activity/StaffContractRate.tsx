import React, { useContext, useEffect, useMemo, useState } from 'react';
import AuthContext from '../../../context/AuthContext';
import ControlCard from '../../../shared/ui/ControlCard';
import MonthRangeSelect from '../../../shared/ui/MonthRangeSelect';
import SortableTh from '../../../shared/ui/SortableTh';
import DataLoading from '../../../shared/ui/DataLoading';
import HintBubble from '../../../shared/ui/HintBubble';
import { isMonthKey } from '../../../shared/period/fiscal';
import { useListUrlSync } from '../../database/listUrl';
import { useStaffContractRate } from '../../../shared/staffContract/staffContractApi';
import {
    DEPARTMENTS, Department, REASON_PREFIX, SortOrder, StaffContractQuery, StaffSortKey,
    departmentOf, sortStaffRows, staffContractParams, staffContractTerm, staffTotalsOf,
} from '../../../shared/staffContract/staffContractRules';
import { percent, rate } from '../../../shared/format/ratio';

/**
 * 営業別の契約率（左のメニュー「数値管理」→ 営業別契約率）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ データは ② の GET `staff_contract_rate`（features/staffContract.ts）。v2.2.360 から GET（以前は POST の staff_contract）。
 *   ⚠️⚠️ **① に PHP ハンドラは無い。** ⚠️ ② が落ちるとこの画面は動かない（予備は無い）。
 *   ⚠️ 条件（部門・期間・課・店舗）が変わるたびに GET を1本送る。⚠️ 課・店舗も ② で絞る（v2.2.360〜）。
 *   ⚠️ 条件は URL（/staffContractRate?…）にも出し、URL の条件で開く（キーは ② に送るキーと同じ。既定は出さない）。
 *   ⚠️ 既定は今の期（6月〜5月）・開いている事業の部門（建売なら建売、それ以外は注文）。
 * ⚠️ 見られるのは一般（ordinary）以外（v2.2.360〜。headerScreens.tsx の allow・② も同じ）。画面の上に鍵の印を出す。
 * ⚠️ 並べ替え・合計は shared/staffContract/staffContractRules.ts、割り算（rate・percent）は shared/format/ratio.ts（v2.2.367〜）。
 *
 * ⚠️⚠️ **契約数は顧客DBの「契約済み」を現担当で数える**（商談ログでは数えない。記録が少ないため）。契約率の分子もこれ。
 *
 * ⚠️⚠️ **担当変更理由の8列（2026-10-02 追加）は、左の契約率とは別の集計。**
 *   ⚠️ 突合キーは ⚠️⚠️ **担当変更前の営業**（`master_data.first_interviewed_user`）。
 *   ⚠️ 期間は ⚠️⚠️ **反響取得日**で見る（⚠️ 左の列は商談日・契約日）。
 *   ⚠️ ⚠️ **同じ行に並んでいても足し引きできる数字ではない。** ⚠️ 画面に注記を出すこと。
 *
 * ⚠️ 見た目は GoogleReview.tsx に合わせてある（⚠️ 並べ替えは見出しクリック）。絞り込みは顧客DB と同じ操作カード（ControlCard）。
 * ⚠️ 閉じるボタンは無い（v2.2.241 からページ。HeaderPage.tsx）。ここにも作らないこと。
 * ⚠️ CSS の接頭辞は scrt_（v2.2.360。以前の sc_ は操作カードの saasControlStyle の sc_note・sc_table と重なるため替えた）。
 * ─────────────────────────────────────────────
 */

/** URL の条件で開く（⚠️ state の初期値にだけ使う）。⚠️ 読めない値は既定に戻す */
const initialQuery = (category: string, term: { start: string; end: string }, months: string[]): StaffContractQuery => {
    const sp = new URLSearchParams(window.location.search);
    const url = (key: string) => sp.get(key) ?? '';
    const month = (key: string, def: string) => (isMonthKey(url(key)) && months.includes(url(key)) ? url(key) : def);
    const from = month('from', term.start);
    const to = month('to', term.end);
    const department = url('department');
    return {
        department: department === 'order' || department === 'spec' ? department : departmentOf(category),
        from: from <= to ? from : to,
        to: from <= to ? to : from,
        section: url('section'),
        shop: url('shop'),
    };
};

const StaffContractRate = () => {
    const { category } = useContext(AuthContext);
    const [{ term, months }] = useState(() => staffContractTerm());
    const defaultDepartment = departmentOf(category);
    const [query, setQuery] = useState<StaffContractQuery>(() => initialQuery(category, term, months));
    const { data, loading, error } = useStaffContractRate(query);

    /** URL（⚠️ 既定の部門・期間は出さない） */
    const urlParams = useMemo(() => {
        const p = staffContractParams(query);
        if (query.department === defaultDepartment) delete p.department;
        if (query.from === term.start && query.to === term.end) { delete p.from; delete p.to; }
        return p;
    }, [query, term, defaultDepartment]);
    useListUrlSync(urlParams, 1, 20, []);

    /** 既定は商談顧客数の多い順。⚠️ 率を既定にすると分母1人で100%の行が先頭に来る */
    const [sortKey, setSortKey] = useState<StaffSortKey>('talk');
    const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

    const sections = useMemo(() => data?.sections ?? [], [data]);
    /** 店舗の選択肢。⚠️ 課を選んだら、その課の店舗だけ（課が空の店舗は消える。その課の店舗ではないため） */
    const shopOptions = useMemo(() => {
        const shops = data?.shops ?? [];
        return query.section === '' ? shops : shops.filter(s => s.section === query.section);
    }, [data, query.section]);

    /**
     * 選択肢に無い課・店舗は外す（URL の打ち間違い・古いアドレス・課を変えて選べなくなった店舗）。
     * ⚠️ 読み込み中は判定しない（部門を変えた直後は前の部門の選択肢のため）。
     */
    useEffect(() => {
        if (loading || data === null) return;
        const badSection = query.section !== '' && !sections.includes(query.section);
        const badShop = query.shop !== '' && !shopOptions.some(s => s.name === query.shop);
        if (badSection || badShop) setQuery(q => ({ ...q, section: badSection ? '' : q.section, shop: badShop || badSection ? '' : q.shop }));
    }, [loading, data, sections, shopOptions, query.section, query.shop]);

    const rows = useMemo(() => data?.rows ?? [], [data]);
    const reasonLabels = data?.reasonLabels ?? [];
    const coverage = data?.coverage ?? { sheets: 0, withStaff: 0 };
    const sorted = useMemo(() => sortStaffRows(rows, sortKey, sortOrder), [rows, sortKey, sortOrder]);
    const total = useMemo(() => staffTotalsOf(rows), [rows]);

    const isDefault = query.department === defaultDepartment && query.from === term.start && query.to === term.end
        && query.section === '' && query.shop === '';
    const change = (patch: Partial<StaffContractQuery>) => setQuery(q => ({ ...q, ...patch }));

    /** 並べ替えの見出しを押したとき。⚠️ 別の列は降順から（件数や率は「多い順」を先に見たい） */
    const toggleSort = (key: StaffSortKey) => {
        if (sortKey === key) setSortOrder(o => (o === 'asc' ? 'desc' : 'asc'));
        else { setSortKey(key); setSortOrder('desc'); }
    };
    const mark = (key: StaffSortKey) => (sortKey === key ? (sortOrder === 'asc' ? '▲' : '▼') : '');
    const head = (label: string, key: StaffSortKey, opts: { width: string; right?: boolean; note?: string; divider?: boolean }) => (
        <SortableTh
            key={key}
            label={label}
            mark={mark(key)}
            onClick={() => toggleSort(key)}
            className={`scrt_th${opts.right ? ' text-end' : ''}${opts.divider ? ' scrt_divider' : ''}`}
            style={{ width: opts.width }}
            title={opts.note}
        />
    );

    const departmentInfo = DEPARTMENTS.find(d => d.value === (data?.department ?? query.department));

    return (
        <div className="scrt_wrap">
            {/* ⚠️ このコンポーネント専用のスタイル。共通CSSを汚さない */}
            <style>{`
                /**
                   ⚠️ 2026-10-02（v2.2.162）: ⚠️⚠️ **全画面にしたら端まで詰まって読みづらくなった。**
                     ⚠️ 左右と下に余白を取る。
                   ⚠️⚠️ **固定値にしないこと。** ⚠️ 狭い画面で左右48pxも空けると、
                     ⚠️ 16列ある表の見える幅がそのぶん削られる。
                     ⚠️ ⚠️ **clamp で画面幅に追従させている**（16px 〜 48px）。
                   ⚠️ 上は少なめ。⚠️ モーダルの見出しのすぐ下なので、空けすぎると間延びする。 */
                .scrt_wrap { font-size: 13px; color: #1f2937;
                           padding: 4px clamp(16px, 3vw, 48px) 28px; }
                .scrt_head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
                .scrt_note { font-size: 11px; color: #6b7280; }

                .scrt_kpi { display: flex; gap: 8px; flex-wrap: wrap; }
                .scrt_kpi_card { flex: 1 1 110px; background: #fff; border: 1px solid #e5e7eb;
                               border-radius: 10px; padding: 8px 12px; }
                .scrt_kpi_label { font-size: 10px; color: #6b7280; white-space: nowrap; }
                .scrt_kpi_value { font-size: 18px; font-weight: 700; line-height: 1.2;
                                font-variant-numeric: tabular-nums; }

                /* ⚠️ 記録の網羅率の注意書き。⚠️⚠️ **消さないこと。**
                      ⚠️ 数字だけ見せると「実力差」と受け取られる */
                .scrt_caution { font-size: 11px; color: #92400e; line-height: 1.8;
                              background: #fffbeb; border: 1px solid #fde68a;
                              border-radius: 8px; padding: 8px 12px; }
                .scrt_caution b { color: #78350f; }

                /* ⚠️ 縦は 60vh で止めて、見出しを固定したまま中だけ流す。
                   ⚠️ min-width を外すと狭い画面で列が潰れる */
                .scrt_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto;
                                 background: #fff; max-height: 60vh; }
                .scrt_table { width: 100%; border-collapse: separate; border-spacing: 0;
                            font-size: 12px; min-width: 1480px; }

                /* ⚠️ 見出しは下段（列）。⚠️⚠️ **上段が 28px あるぶん下げて貼り付ける。** */
                .scrt_th { position: sticky; top: 28px; z-index: 2; background: #f8fafc;
                         border-bottom: 1px solid #e5e7eb; padding: 8px 10px;
                         font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; }

                /* ⚠️⚠️ **上段（区分）の高さを 28px に固定している。**
                      ⚠️ 下段の top: 28px がこの値に依存している。
                      ⚠️⚠️ **ここでバッククォートを使わないこと**（テンプレートリテラルが切れる）。
                      ⚠️ ⚠️ **片方だけ変えると見出しが重なって読めなくなる。**
                      ⚠️ padding ではなく height + line-height で決めているのは、
                        ⚠️ 高さを確実に 28px に保つため（padding だと字詰めで揺れる）。
                      ⚠️⚠️ **必ず .scrt_th より後ろに置くこと。**
                        ⚠️ 同じ詳細度なので、前に置くと .scrt_th の top: 28px に負けて
                        ⚠️ **上段まで 28px 下がり、見出しが重なる。** */
                .scrt_th_group { top: 0; z-index: 4; height: 28px; line-height: 28px;
                               padding: 0 10px; text-align: center; background: #eef2f7;
                               color: #374151; letter-spacing: .04em; }
                /* ⚠️ 担当変更理由の区分。⚠️ 左の契約率と**別物だと一目で分かる色**にする */
                .scrt_group_reason { background: #eef6ee; color: #2f5d3a; }

                /* ⚠️ 区分の境目。⚠️ 担当変更理由の**先頭の列だけ**に入る */
                .scrt_divider { border-left: 2px solid #d7e3d9; }
                .scrt_td { border-bottom: 1px solid #f1f5f9; padding: 8px 10px;
                         vertical-align: middle; white-space: nowrap; }
                .scrt_row:hover > .scrt_td { background: #f8fafc; }
                .scrt_name { font-weight: 700; font-size: 13px; }
                .scrt_sub { font-size: 10px; color: #6b7280; }
                .scrt_num { text-align: right; font-variant-numeric: tabular-nums; }
                .scrt_rate { text-align: right; font-weight: 700; color: #b45309;
                           font-variant-numeric: tabular-nums; }
                /* ⚠️ 契約率だけ背景を敷く。⚠️ この画面の主役なので目で追えるように */
                .scrt_main { background: #fdf2f3; color: #b02a37; }
                /* ⚠️ 顧客DB側は**率を持たない**ので、色を変えて別物だと分かるようにする */
                .scrt_db { text-align: right; font-variant-numeric: tabular-nums; color: #374151;
                         background: #f8fafc; }
                /* ⚠️ 担当変更理由の数値。⚠️ 左の契約率の列と地色で分ける */
                .scrt_reason { background: #fafdfa; color: #2f5d3a; }
                .scrt_row:hover > .scrt_reason { background: #f1f7f2; }
                .scrt_zero { color: #cbd5e1; }
                .scrt_empty { color: #9ca3af; font-size: 12px; padding: 24px; text-align: center; }
                /* ⚠️ v2.2.360 読み込み中は前の表を薄く残す（条件を変えるたびに読み直すため、表を消すとちらつく） */
                .scrt_busy { opacity: .55; transition: opacity .15s; }
                .scrt_lock { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px;
                             border-radius: 50%; background: #f1f5f9; color: #64748b; font-size: 11px; cursor: default; }
                .scrt_lock:focus-visible { outline: 2px solid #93c5fd; outline-offset: 1px; }
            `}</style>

            <ControlCard extra={(
                <span className="scrt_head">
                    {/* ⚠️ v2.2.360 見られる人を限った画面の印（左のメニューの鍵と同じ） */}
                    <HintBubble text="一般の権限の方には表示されない画面です">
                        <span className="scrt_lock" tabIndex={0} aria-label="一般の権限の方には表示されない画面です">
                            <i className="fa-solid fa-lock" aria-hidden="true"></i>
                        </span>
                    </HintBubble>
                    <span className="scrt_note">
                        {departmentInfo?.division}
                        {data?.period ? ` / ${data.period}年度` : ''}（報告対象）
                    </span>
                    {loading && <DataLoading variant="inline" />}
                </span>
            )}>
                {/* ⚠️ 部門を変えたら課・店舗の選択を外す（課も店舗も部門ごとに別物） */}
                <div className="m-1">
                    <select className="target" aria-label="部門" value={query.department}
                        onChange={(e) => change({ department: e.target.value as Department, section: '', shop: '' })}>
                        {DEPARTMENTS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                    </select>
                </div>
                <div className="m-1">
                    <select className="target" aria-label="課" value={query.section}
                        onChange={(e) => change({ section: e.target.value, shop: '' })}>
                        <option value="">すべての課</option>
                        {sections.map(v => <option key={v} value={v}>{v}</option>)}
                    </select>
                </div>
                <div className="m-1">
                    <select className="target" aria-label="店舗" value={query.shop} onChange={(e) => change({ shop: e.target.value })}>
                        <option value="">すべての店舗</option>
                        {shopOptions.map(v => <option key={v.name} value={v.name}>{v.name}</option>)}
                    </select>
                </div>
                <MonthRangeSelect months={months} start={query.from} end={query.to} onChange={(from, to) => change({ from, to })} />
                <button type="button" className="rk_btn rk_btn_ghost m-1" disabled={isDefault}
                    onClick={() => setQuery({ department: defaultDepartment, from: term.start, to: term.end, section: '', shop: '' })}>
                    条件を戻す
                </button>
            </ControlCard>

            {error !== '' && (
                <div className="alert alert-danger" style={{ fontSize: '13px' }}>{error}</div>
            )}

            {data === null ? (loading && <DataLoading variant="block" />) : (
                <div className={loading ? 'scrt_busy' : undefined}>
                    <div className="scrt_kpi mb-2">
                        <div className="scrt_kpi_card">
                            <div className="scrt_kpi_label">対象営業</div>
                            <div className="scrt_kpi_value">{total.staff}</div>
                        </div>
                        <div className="scrt_kpi_card">
                            <div className="scrt_kpi_label">商談顧客数</div>
                            <div className="scrt_kpi_value">{total.talk.toLocaleString()}</div>
                        </div>
                        <div className="scrt_kpi_card">
                            <div className="scrt_kpi_label">次アポ数</div>
                            <div className="scrt_kpi_value">{total.next.toLocaleString()}</div>
                        </div>
                        <div className="scrt_kpi_card">
                            <div className="scrt_kpi_label">契約数</div>
                            <div className="scrt_kpi_value">{total.contract.toLocaleString()}</div>
                        </div>
                    </div>

                    {/* ⚠️⚠️ **この注記を外さないこと。** 記録の有無が数字を大きく左右する */}
                    <div className="scrt_caution mb-2">
                        ※ 商談顧客数は、<b>商談シートに記録がある顧客</b>と、<b>顧客情報に商談フェーズの日付が入っている顧客</b>の
                        どちらかに当てはまる人数です。次アポ数はそのうち第二面談・事前審査・契約まで進んだ人数です。
                        <br />
                        ※ <b>契約数は顧客情報の状況が「契約済み」の人数</b>です（商談ログでは数えていません）。
                        <br />
                        ※ 誰の実績かは<b>顧客の担当営業</b>で決めています。商談ログに担当営業が書かれている記録はそちらを優先します
                        （全 {coverage.sheets.toLocaleString()} 件中 <b>{coverage.withStaff.toLocaleString()} 件</b>
                        {coverage.sheets === 0 ? '' : `・${(coverage.withStaff / coverage.sheets * 100).toFixed(1)}%`}）。
                        <b>担当変更があった顧客は、現在の担当の実績になります。</b>
                        <br />
                        ※ 数えているのは商談の回数ではなく<b>顧客の人数</b>です。
                        <br />
                        {/* ⚠️⚠️ **この1行は 2026-10-02 の指示で入れたもの。消さないこと。**
                              ⚠️ 左の契約率が商談日・契約日で期間を見るのに対し、
                              ⚠️ ⚠️ **担当変更理由だけ反響取得日で見ている。**
                                ⚠️ 書いておかないと、同じ行の中で基準が違うことに気づけない。 */}
                        ※ <b>担当変更理由は反響取得日を基準に抽出</b>しています。
                        担当が変わる前の営業（変更前の担当）の件数として数えています。
                    </div>

                    <div className="scrt_table_wrap">
                        <table className="scrt_table">
                            <thead>
                                {/*
                                    ⚠️⚠️ **見出しは2段。** ⚠️ 上段が区分、下段が列。
                                      ⚠️ ⚠️ **下段の `top` は上段の高さぶんずらしてある**（CSS の `.scrt_th_group` / `.scrt_th`）。
                                        ⚠️ **高さを変えるなら両方直すこと。** 重なって読めなくなる。
                                */}
                                <tr>
                                    <th className="scrt_th scrt_th_group" colSpan={8}>担当営業別契約率</th>
                                    <th className="scrt_th scrt_th_group scrt_group_reason" colSpan={reasonLabels.length}>
                                        担当変更理由
                                    </th>
                                </tr>
                                <tr>
                                    {head('営業名', 'name', { width: '150px' })}
                                    {head('店舗', 'shop', { width: '150px' })}
                                    {head('課', 'section', { width: '120px' })}
                                    {head('商談顧客数', 'talk', { width: '86px', right: true })}
                                    {head('次アポ数', 'next', { width: '78px', right: true })}
                                    {head('次アポ率', 'nextRate', { width: '80px', right: true })}
                                    {head('契約数', 'contract', { width: '80px', right: true, note: '顧客情報の状況が「契約済み」の人数' })}
                                    {head('契約率', 'contractRate', { width: '78px', right: true, note: '契約数 ÷ 商談顧客数' })}
                                    {/* ⚠️ 担当変更理由。⚠️⚠️ 並びは ② が返す順をそのまま使う。最初の1列だけ左に区切り線 */}
                                    {reasonLabels.map((label, index) => head(label, `${REASON_PREFIX}${label}`, {
                                        width: '84px', right: true, divider: index === 0,
                                        note: `この営業が担当していたときに「${label}」で止まった顧客の人数（反響取得日で期間を判定）`,
                                    }))}
                                </tr>
                            </thead>
                            <tbody>
                                {sorted.map(row => {
                                    const nextRate = rate(row.next, row.talk);
                                    const contractRate = rate(row.contract, row.talk);
                                    return (
                                        <tr key={row.name} className="scrt_row">
                                            <td className="scrt_td scrt_name">{row.name}</td>
                                            <td className="scrt_td"><span className="scrt_sub">{row.shop}</span></td>
                                            <td className="scrt_td"><span className="scrt_sub">{row.section}</span></td>
                                            <td className={`scrt_td scrt_num${row.talk === 0 ? ' scrt_zero' : ''}`}>{row.talk}</td>
                                            <td className={`scrt_td scrt_num${row.next === 0 ? ' scrt_zero' : ''}`}>{row.next}</td>
                                            <td className="scrt_td scrt_rate">{percent(nextRate)}</td>
                                            <td className={`scrt_td scrt_num${row.contract === 0 ? ' scrt_zero' : ''}`}>{row.contract}</td>
                                            <td className="scrt_td scrt_rate scrt_main">{percent(contractRate)}</td>
                                            {/* ⚠️ 担当変更理由。⚠️⚠️ 0は薄く出す（空欄にしない。無記録と区別がつかなくなる） */}
                                            {reasonLabels.map((label, index) => {
                                                const count = row.reasons?.[label] ?? 0;
                                                return (
                                                    <td key={label}
                                                        className={`scrt_td scrt_num scrt_reason${count === 0 ? ' scrt_zero' : ''}${index === 0 ? ' scrt_divider' : ''}`}>
                                                        {count}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    );
                                })}

                                {sorted.length === 0 && (
                                    <tr>
                                        {/* ⚠️ 列数は 8 ＋ 担当変更理由。⚠️ 固定値を書かない（列が増えると崩れる） */}
                                        <td className="scrt_empty" colSpan={8 + reasonLabels.length}>
                                            対象の営業がいません。
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <p className="scrt_note mt-2 mb-0">
                        見出しをクリックすると並び替わります。もう一度押すと昇順・降順が入れ替わります。
                    </p>
                </div>
            )}
        </div>
    );
};

export default StaffContractRate;
