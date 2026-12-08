import React, { useCallback, useContext, useMemo, useRef, useState } from 'react';
import AuthContext from '../../context/AuthContext';
import DataLoading from '../../shared/ui/DataLoading';
import { RankingStyle } from '../rankingUi';
import { DBK_CSS } from '../database/databaseListStyle';
import { SAAS_CONTROL_CSS } from '../saasControlStyle';
import { useListUrlSync } from '../database/listUrl';
import KpiTable, { KPI_COLUMNS } from './KpiTable';
import type { Column } from './KpiTable';
import MonthlyChart from './MonthlyChart';
import type { MonthlyRow } from './MonthlyChart';
import StaffTable from './StaffTable';
import type { StaffData } from './StaffTable';
import PersonaSection, { PERSONA_FILTER_KEYS } from './PersonaSection';
import type { PersonaFilters } from './PersonaSection';
import { useTeamSummaryPart } from './teamSummaryApi';
import type { Params } from './teamSummaryApi';
import type { KpiRow } from './teamSummaryRules';
import { currentTerm, monthLabel, monthOptions } from './teamSummaryRules';
import { TS_CSS } from './teamSummaryStyle';
import LeadMap from '../../shared/map/LeadMap';
import MapPhaseToggle from '../../shared/map/MapPhaseToggle';
import { PHASES, useLeadMapPoints } from '../../shared/map/leadMapApi';
import type { MapPhase } from '../../shared/map/leadMapApi';
import { useInView } from '../../shared/hooks/useInView';
import { useGatewayGet } from '../../shared/hooks/useGatewayGet';
import MetaAdsTable from '../../shared/meta/MetaAdsTable';
import type { MetaAdRow, MetaStatus } from '../../shared/meta/MetaAdsTable';
import MarketInfo from './MarketInfo';
import type { MarketInfoData } from './MarketInfo';
import CompetitorTable, { toggleCompetitorSort } from '../../shared/competitor/CompetitorTable';
import { DEFAULT_SORT } from '../../shared/competitor/competitorRules';
import type { CompetitorQuery } from '../../shared/competitor/competitorApi';

/**
 * チームサマリー（v2.2.332。注文・建売。メニュー「チームサマリー」・/teamSummary）。
 *
 * ─────────────────────────────────────────────
 * 上：課（全体＋課）・店舗・期間（開始月・終了月。既定は今の期 6月〜翌5月）。変えると部品ごとに ② の GET を送り直す。条件は URL にも出す。
 * ② 販促媒体ごと … 総反響・来場・次アポ・契約と率は実績日起算（分母は総反響）、単価は反響日起算（顧客分析と同じ）
 * ③ キャンペーンごと … 実績日起算
 * ④ 月ごと … 総反響・来場・次アポ（実績日起算）・契約と達成率（全社報告用フォーマットと同じ）
 * ⑤ 担当者ごと … 課か店舗を選んだときに出す（全体はボタンで読む。人数が多く転送量が大きいため）
 * ⑥〜⑩ 顧客ペルソナ … PersonaSection.tsx
 * ⚠️ 部品ごとに読み込み、読み終わるまでその場所に DataLoading を出す（画面全体を真っ白で待たせない）。
 * ⚠️ v2.2.333 タイトル・操作部分・部品へのリンクは固定し、その下（ts_scroll）だけがスクロールする。
 * ⚠️ 数え方は ② の features/teamSummary/。画面では数えない。
 * ⚠️ v2.2.348 販促媒体ごとに昨対（前の年の同じ月の数と増減）。URL の division（order・spec）で事業を決められる（マーケティング用の表の店舗名から開くとき。無ければログインの事業）。
 * ⚠️ v2.2.352 ⑤ の下に反響MAP（shared/map/LeadMap.tsx。反響MAP の画面と同じ部品）。課・店舗・期間・事業は上の条件のまま、数え方は実績日起算（上の表と同じ件数）。
 *   ⚠️ 見えるまで読まない（useInView）。総反響・来場・契約のボタン（MapPhaseToggle）を押すと GET を送り直す。フェーズは URL の mapPhase（既定の来場は出さない）。
 * ⚠️ v2.2.355 反響MAP の下に Meta 広告（shared/meta/MetaAdsTable.tsx。アクセス解析の詳細と同じ表）。② の team_summary_meta を useGatewayGet で読む。
 *   課・店舗・期間は上の条件のまま（期間の初期値も上と同じ）。見えるまで読まない（useInView）。
 * ⚠️ v2.2.356 反響MAP の下に市況情報（MarketInfo.tsx。② の team_summary_market）。商圏（表 trade_area）の市町村ごとのエリア全体と自社の数。
 *   課・店舗・期間は上の条件のまま。見えるまで読まない（useInView）。
 * ⚠️ v2.2.358 市況情報の下に競合サマリー（shared/competitor/CompetitorTable.tsx。競合サマリーの画面と同じ表。② の competitor_summary）。
 *   ⚠️ 注文だけ（競合の記録は注文の顧客にしか無い）。課・店舗・期間は上の条件のまま（期間は反響日の月で絞る）。
 *   ⚠️ 見えてから表を置く（CompetitorTable は置いたらすぐ読むため）。並べ替えはこの画面の中だけ（URL には出さない）。
 * ─────────────────────────────────────────────
 */

type Options = { sections: string[]; shops: { shop: string; section: string }[]; term: { from: string; to: string } };
type MediumRow = KpiRow & { medium: string; last?: Record<string, number>; adSpend: number; leadUnit: number | null; interviewUnit: number | null; appointmentUnit: number | null; contractUnit: number | null };
type CampaignRow = KpiRow & { campaign: string };
/** v2.2.355 Meta 広告（② team_summary_meta。features/teamSummary/meta.ts） */
type MetaData = { ads: MetaAdRow[]; meta: MetaStatus; period: { start: string; end: string }; targets: { shop: string; words: string[] }[] };

/** 部品へのリンク（v2.2.333）。⚠️ id は下の部品の枠の id と同じにする */
const SECTIONS = [
    { id: 'ts_medium', label: '販促媒体ごと' },
    { id: 'ts_monthly', label: '月ごとの実績と達成率' },
    { id: 'ts_campaign', label: 'キャンペーンごと' },
    { id: 'ts_staff', label: '担当者ごと' },
    { id: 'ts_map', label: '反響MAP' },
    { id: 'ts_market', label: '市況情報' },
    { id: 'ts_competitor', label: '競合サマリー' },
    { id: 'ts_meta', label: 'Meta 広告' },
    { id: 'ts_persona', label: '顧客ペルソナ' },
] as const;

/** 反響MAP のボタンの名前（v2.2.352。上の表の列と同じ名前） */
const MAP_LABELS: Record<MapPhase, string> = { lead: '総反響', interview: '来場', contract: '契約' };

const MEDIUM_COLUMNS: Column[] = [
    ...KPI_COLUMNS,
    { key: 'adSpend', label: '広告費', kind: 'yen', group: true },
    { key: 'leadUnit', label: '反響単価', kind: 'yen', title: '広告費 ÷ 総反響（反響日起算）' },
    { key: 'interviewUnit', label: '来場単価', kind: 'yen', title: '広告費 ÷ 来場（反響日起算）' },
    { key: 'appointmentUnit', label: '次アポ単価', kind: 'yen', title: '広告費 ÷ 次アポ（反響日起算）' },
    { key: 'contractUnit', label: '契約単価', kind: 'yen', title: '広告費 ÷ 契約（反響日起算）' },
];

const TeamSummary: React.FC = () => {
    const { category } = useContext(AuthContext);
    const term = useMemo(() => currentTerm(), []);
    const months = useMemo(() => monthOptions(), []);

    // ⚠️ 開いたときの URL の条件（state の初期値にだけ使う）
    const [init] = useState(() => new URLSearchParams(window.location.search));
    const url = (k: string) => init.get(k) ?? '';
    // ⚠️ v2.2.348 事業は URL の division が先（マーケティング用の全体表示から建売の店舗を開くとき）。無ければログインの事業
    const loginDivision = category === 'spec' ? 'spec' : 'order';
    const division = url('division') === 'spec' || url('division') === 'order' ? url('division') : loginDivision;
    const [section, setSection] = useState(url('section'));
    const [shop, setShop] = useState(url('shop'));
    const [from, setFrom] = useState(months.includes(url('from')) ? url('from') : term.from);
    const [to, setTo] = useState(months.includes(url('to')) ? url('to') : term.to);
    const [persona, setPersona] = useState<PersonaFilters>(() =>
        Object.fromEntries(PERSONA_FILTER_KEYS.map((k) => [k, url(k)])) as PersonaFilters);
    const [staffAll, setStaffAll] = useState(false);
    const [mapPhase, setMapPhase] = useState<MapPhase>(PHASES.includes(url('mapPhase') as MapPhase) ? url('mapPhase') as MapPhase : 'interview');

    const options = useTeamSummaryPart<Options>('team_summary_options', useMemo(() => ({ division }), [division]));
    const sections = options.data?.sections ?? [];
    const shops = (options.data?.shops ?? []).filter((s) => !section || s.section === section);

    // ② に送る条件（⚠️ 開始月が終了月より後なら入れ替える）
    const base: Params = useMemo(() => {
        const [f, t] = from <= to ? [from, to] : [to, from];
        const p: Params = { division, from: f, to: t };
        if (section) p.section = section;
        if (shop) p.shop = shop;
        return p;
    }, [division, from, to, section, shop]);

    // URL（⚠️ 既定値と空の条件は出さない）
    const listParams = useMemo(() => {
        const p: Record<string, string> = {};
        if (division !== loginDivision) p.division = division;
        if (section) p.section = section;
        if (shop) p.shop = shop;
        if (from !== term.from) p.from = from;
        if (to !== term.to) p.to = to;
        PERSONA_FILTER_KEYS.forEach((k) => { if (persona[k]) p[k] = persona[k]; });
        if (mapPhase !== 'interview') p.mapPhase = mapPhase;
        return p;
    }, [division, loginDivision, section, shop, from, to, persona, term, mapPhase]);
    useListUrlSync(listParams, 1, 20, []);

    const medium = useTeamSummaryPart<{ rows: MediumRow[] }>('team_summary_medium', base);
    const campaign = useTeamSummaryPart<{ rows: CampaignRow[] }>('team_summary_campaign', base);
    const monthly = useTeamSummaryPart<{ rows: MonthlyRow[] }>('team_summary_monthly', base);
    const showStaff = !!section || !!shop || staffAll;
    const staff = useTeamSummaryPart<StaffData>('team_summary_staff', base, showStaff);

    /**
     * ⚠️ v2.2.333 下の部品だけがスクロールする（画面全体の枠 .content は高さ 100vh・overflow hidden なので、
     *   自分でスクロールの枠を持たないと1枚目より下が見えない）。上のタイトル・操作部分・リンクは動かない。
     * 今見えている部品のリンクに色を付ける（枠の上の端から 40px 以内に入った最後の部品）。
     */
    const scrollRef = useRef<HTMLDivElement>(null);

    // ⚠️ v2.2.352 反響MAP は見えるまで読まない（画面を開く速さを落とさない）。
    //   ⚠️ 上の部品が読み込み中のあいだは高さが小さく地図の枠が見えてしまうので、上が読み終わってから見張る
    const mapBoxRef = useRef<HTMLDivElement>(null);
    const aboveLoaded = !medium.loading && !monthly.loading && !campaign.loading && !(showStaff && staff.loading);
    const mapSeen = useInView(mapBoxRef, { root: scrollRef, active: aboveLoaded });
    const teamMap = useLeadMapPoints(useMemo(() => ({ ...base, phase: mapPhase, basis: 'actual' }), [base, mapPhase]), { enabled: mapSeen });

    // ⚠️ v2.2.355 Meta 広告も見えるまで読まない（着地・CV の計算に数秒かかる）。期間・課・店舗は上の条件のまま
    const metaBoxRef = useRef<HTMLDivElement>(null);
    const metaSeen = useInView(metaBoxRef, { root: scrollRef, active: aboveLoaded });
    const meta = useGatewayGet<MetaData>('team_summary_meta', base, { enabled: metaSeen });

    // ⚠️ v2.2.356 市況情報も見えるまで読まない。期間・課・店舗は上の条件のまま
    const marketBoxRef = useRef<HTMLDivElement>(null);
    const marketSeen = useInView(marketBoxRef, { root: scrollRef, active: aboveLoaded });
    const market = useGatewayGet<MarketInfoData>('team_summary_market', base, { enabled: marketSeen });

    // ⚠️ v2.2.358 競合サマリー（注文だけ）。見えてから表を置く。課・店舗・期間は上の条件のまま
    const isOrder = division === 'order';
    const competitorBoxRef = useRef<HTMLDivElement>(null);
    const competitorSeen = useInView(competitorBoxRef, { root: scrollRef, active: aboveLoaded && isOrder });
    const [competitorSort, setCompetitorSort] = useState<Pick<CompetitorQuery, 'sort' | 'dir'>>({ sort: DEFAULT_SORT, dir: 'desc' });
    const competitorQuery: CompetitorQuery = useMemo(() => ({
        section, shop, from: base.from, to: base.to, q: '', ...competitorSort,
    }), [section, shop, base.from, base.to, competitorSort]);
    /** 部品へのリンク（⚠️ 建売は競合サマリーを出さない） */
    const navSections = useMemo(() => SECTIONS.filter((s) => isOrder || s.id !== 'ts_competitor'), [isOrder]);

    const [active, setActive] = useState<string>(SECTIONS[0].id);
    const onScroll = useCallback(() => {
        const box = scrollRef.current;
        if (!box) return;
        const top = box.getBoundingClientRect().top + 40;
        let current: string = SECTIONS[0].id;
        for (const s of SECTIONS) {
            const el = document.getElementById(s.id);
            if (el && el.getBoundingClientRect().top <= top) current = s.id;
        }
        // ⚠️ いちばん下までスクロールしたら最後の部品（短い部品が最後にあると上の端に届かないため）
        if (box.scrollTop + box.clientHeight >= box.scrollHeight - 4) current = SECTIONS[SECTIONS.length - 1].id;
        setActive(current);
    }, []);
    const jump = (id: string) => {
        const box = scrollRef.current;
        const el = document.getElementById(id);
        if (!box || !el) return;
        box.scrollTo({ top: box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top - 4, behavior: 'smooth' });
        setActive(id);
    };

    const scope = shop || section || '全体';
    const periodText = `${monthLabel(base.from)}〜${monthLabel(base.to)}`;

    return (
        <>
            <RankingStyle />
            <style>{DBK_CSS}</style>
            <style>{SAAS_CONTROL_CSS}</style>
            <style>{TS_CSS}</style>
            <div className="content bg-white rk_wrap dbk_wrap ts_page">
                <div className="rk_head">
                    {options.loading && <DataLoading variant="inline" />}
                </div>
                <div className="rk_bar dbk_bar">
                    <div className="m-1">
                        <select className="target" value={section} aria-label="課"
                            onChange={(e) => { setSection(e.target.value); setShop(''); }}>
                            <option value="">全体</option>
                            {sections.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                    <div className="m-1">
                        <select className="target" value={shop} aria-label="店舗" onChange={(e) => setShop(e.target.value)}>
                            <option value="">店舗を選択</option>
                            {shops.map((s) => <option key={s.shop} value={s.shop}>{s.shop}</option>)}
                        </select>
                    </div>
                    <div className="m-1">
                        <select className="target" value={from} aria-label="開始月" onChange={(e) => setFrom(e.target.value)}>
                            {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
                        </select>
                    </div>
                    <span className="sc_tilde">〜</span>
                    <div className="m-1">
                        <select className="target" value={to} aria-label="終了月" onChange={(e) => setTo(e.target.value)}>
                            {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
                        </select>
                    </div>
                    {(from !== term.from || to !== term.to) && (
                        <button type="button" className="rk_btn rk_btn_ghost m-1" onClick={() => { setFrom(term.from); setTo(term.to); }}>今の期に戻す</button>
                    )}
                    <span className="sc_note">{scope}・{periodText}</span>
                </div>

                {/* ⚠️ v2.2.333 部品へのリンク。⚠️ ここから上は固定（下の ts_scroll だけがスクロールする） */}
                <nav className="ts_nav" aria-label="チームサマリーの部品">
                    {navSections.map((s) => (
                        <button key={s.id} type="button" className={active === s.id ? 'is_on' : ''} aria-current={active === s.id ? 'true' : undefined}
                            onClick={() => jump(s.id)}>{s.label}</button>
                    ))}
                </nav>

                <div className="ts_scroll" ref={scrollRef} onScroll={onScroll}>
                    <div className="ts_grid">
                        <div className="ts_card" id="ts_medium">
                            <div className="ts_card_head">
                                <span className="ts_card_title">販促媒体ごと</span>
                                <span className="ts_note">件数と率は実績日起算（率の分母は総反響）。件数の下は前の年の同じ月の数と、その差（件数）。件数と率の右の矢印は前の年より良い（緑の上向き）・悪い（赤の下向き）。件数は実数の差、率は率の差で比べます。広告費と単価は反響日起算（「顧客分析」と同じ）{division === 'spec' ? '。建売の次アポ単価は「顧客分析」に次アポが無いため出しません' : ''}</span>
                            </div>
                            <KpiTable nameKey="medium" nameLabel="販促媒体" columns={MEDIUM_COLUMNS} rows={medium.data?.rows ?? null} loading={medium.loading} error={medium.error} pinFirst lastKey="last" />
                        </div>

                        <div className="ts_card" id="ts_monthly">
                            <div className="ts_card_head">
                                <span className="ts_card_title">月ごとの実績と達成率</span>
                                <span className="ts_note">総反響・来場・次アポは実績日起算。契約と契約目標は全社報告用フォーマットと同じ{division === 'spec' ? '（仲介契約を含む）' : ''}。達成率 ＝ 契約 ÷ 契約目標</span>
                            </div>
                            <MonthlyChart rows={monthly.data?.rows ?? null} loading={monthly.loading} error={monthly.error} />
                        </div>

                        <div className="ts_card" id="ts_campaign">
                            <div className="ts_card_head">
                                <span className="ts_card_title">キャンペーンごと</span>
                                <span className="ts_note">実績日起算（率の分母は総反響）。キャンペーンの入っていないお客様は「（キャンペーンなし）」</span>
                            </div>
                            <KpiTable nameKey="campaign" nameLabel="キャンペーン" columns={KPI_COLUMNS} rows={campaign.data?.rows ?? null} loading={campaign.loading} error={campaign.error} />
                        </div>

                        <div className="ts_card" id="ts_staff">
                            <div className="ts_card_head">
                                <span className="ts_card_title">担当者ごと（月別）</span>
                                <span className="ts_note">商談記録の日付で数えます（初回面談＝来場、2回目以降面談＝次アポ、{division === 'spec' ? '自社契約・仲介契約' : '契約'}＝契約）。記録に担当者が無いときは、そのお客様の担当営業。出すのは全社報告に出す営業（その年度・対象の店舗）で、はじめは役職順</span>
                            </div>
                            {showStaff
                                ? <StaffTable data={staff.data} loading={staff.loading} error={staff.error} />
                                : (
                                    <div className="ts_placeholder">
                                        課か店舗を選ぶと出ます。
                                        <button type="button" className="rk_btn rk_btn_ghost" onClick={() => setStaffAll(true)}>全体で表示する</button>
                                    </div>
                                )}
                        </div>

                        <div className="ts_card" id="ts_map" ref={mapBoxRef}>
                            <div className="ts_card_head">
                                <span className="ts_card_title">反響MAP</span>
                                <span className="ts_note">上の表と同じ数え方（実績日起算）で、選んだ課・店舗・期間のお客様を地図に出します。ボタンで総反響・来場・契約を切り替えます。住所の位置が分からないお客様は地図に出ません（件数とエリア別集計には入ります）</span>
                            </div>
                            <LeadMap data={teamMap.data} loading={teamMap.loading} error={teamMap.error} phase={mapPhase} height={520}
                                toolbar={<MapPhaseToggle value={mapPhase} onChange={setMapPhase} labels={MAP_LABELS} />} />
                        </div>

                        <div className="ts_card" id="ts_market" ref={marketBoxRef}>
                            <div className="ts_card_head">
                                <span className="ts_card_title">市況情報</span>
                                <span className="ts_badge">{periodText}</span>
                                <span className="ts_note">選んだ課・店舗の商圏の市町村ごとに、エリア全体（統計の人口・世帯数・着工）と自社（選んだ店舗のお客様の総反響・来場・契約〈上の表と同じ数え方〉と着工）を並べます。市町村はお客様の住所で分けます。見る範囲や表の行を押すと、その市町村だけを見られます</span>
                            </div>
                            <MarketInfo data={market.data} loading={market.loading || !marketSeen} error={market.error} shopLabel={scope} />
                        </div>

                        {isOrder && (
                            <div className="ts_card" id="ts_competitor" ref={competitorBoxRef}>
                                <div className="ts_card_head">
                                    <span className="ts_card_title">競合サマリー</span>
                                    <span className="ts_badge">{periodText}</span>
                                    <span className="ts_note">選んだ課・店舗のお客様で、競合他社ごとの総数・契約・失注・勝率・追客中を数えます（「競合サマリー」の画面と同じ数え方。期間は反響日の月）</span>
                                </div>
                                {competitorSeen
                                    ? <CompetitorTable query={competitorQuery} onSort={(key) => setCompetitorSort((c) => toggleCompetitorSort(c, key))} maxHeight={560} />
                                    : <DataLoading variant="block" />}
                            </div>
                        )}

                        <div className="ts_card" id="ts_meta" ref={metaBoxRef}>
                            <div className="ts_card_head">
                                <span className="ts_card_title">Meta 広告</span>
                                {meta.data && <span className="ts_badge">{meta.data.period.start.replace(/-/g, '/')}〜{meta.data.period.end.replace(/-/g, '/')}</span>}
                                <span className="ts_note">選んだ課・店舗の広告セット（広告セットの名前に店舗名{division === 'spec' ? '・係の市の名前' : ''}を含むもの）を集計します。全体はブランドの広告すべて。「アクセス解析」の詳細と同じ数え方です</span>
                            </div>
                            {meta.data && meta.data.targets.length > 0 && (
                                <div className="ts_note ts_meta_targets">
                                    突き合わせ：{meta.data.targets.map((t) => `${t.shop}（${t.words.length > 0 ? t.words.join('・') : '対象なし'}）`).join('、')}
                                </div>
                            )}
                            <MetaAdsTable ads={meta.data?.ads ?? null} showMeta status={meta.data?.meta} loading={meta.loading || !metaSeen} error={meta.error}
                                maxHeight={520} emptyText="この期間・この課や店舗に、費用・表示のある Meta 広告はありません。" />
                        </div>

                        <div id="ts_persona">
                            <PersonaSection base={base} filters={persona} onChange={setPersona} division={division} />
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default TeamSummary;
