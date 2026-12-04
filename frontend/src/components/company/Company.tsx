import React, { useState, useEffect, useContext, useMemo, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AuthContext from "../../context/AuthContext";
import { getYears } from '../../utils/getYears';
import { fiscalRange, fiscalYearOf, fromParam, lastYearOf, monthsBetween, toParam, toSlash } from '../../shared/period/fiscal';
import InformationEdit from '../information/InformationEdit';
import InformationEditKaeru from '../information/InformationEditKaeru';
import InformationEditResale from '../information/InformationEditResale';
import { thisYear } from '../../utils/thisYear';
import apiClient from '../../utils/apiClient';
import CustomerDetail from './CustomerDetail';
import Ranking from './Ranking';
import CompanyToolbar from './CompanyToolbar';
import CompanyTable, { GROUP_PENDING } from './CompanyTable';
import DataLoading from '../../shared/ui/DataLoading';
import type { CommitBudget } from './CompanyTable';
import { COMPANY_STYLE } from './companyStyle';
import { RankingStyle } from '../rankingUi';
import { DBK_CSS } from '../database/databaseListStyle';
import { SAAS_CONTROL_CSS } from '../saasControlStyle';
import { formattedThisMonth } from './companyUtils';
import { DIVISION_ORDER, REALTY_NAME, aggregateContracts, buildRows, multiChildrenOf } from './companyAggregate';
import type { Achievement, Customer, RealtyDeal, Section, Shop, Staff } from './companyTypes';

/**
 * 全社報告用フォーマット（会社実績）。
 *
 * ─────────────────────────────────────────────
 * v2.2.264 で、1つだった画面を分けた（2026-11-11 の指示：表示の速さ・見やすさ）。
 *   Company.tsx          … データの取得と、画面の状態（このファイル）
 *   companyAggregate.ts  … 集計（契約の振り分け・行とセルの文字づくり）。⚠️ 数え方の決まりはここの注記
 *   CompanyTable.tsx     … 表（並べるだけ。セルは memo）
 *   CompanyToolbar.tsx   … 上のバー
 *   companyStyle.ts      … 見た目
 *
 * ⚠️ 速さのために守ること
 *   ・部品（セル・行）を Company の中で定義しない（描き直すたびに全セルを作り直すことになる）
 *   ・表に渡す関数は useCallback で固定する（変わると全セルを描き直す）
 *   ・集計は useMemo の2段（契約の振り分け → 行づくり）。予算の保存では、1段目は動かない
 *   ・予算の入力中は state を変えない（欄を離れたときに保存。CompanyTable.tsx の BudgetInput）
 *
 * ⚠️⚠️ **「要確認」モーダルはこの画面が持っていない**（2026-09-28 に移した）。
 *   ⚠️ 「URL が変わるたびに出す」ため `App.tsx` に1つだけ置いてある。**ここに戻さないこと。**
 *
 * ⚠️ v2.2.300 年度ごとに読む（GET の company_year。② の features/company/index.ts の runCompanyYear）
 *   ・開いたとき・期（targetYear）を変えたときに、その年度で読み直す。⚠️ 表示の切り替え（昨年実績・キャンセル・併売店）では読まない
 *   ・② は契約者だけを年度（＋前年度・今月・S〜C ランク）で絞って返す。画面はそれを今までと同じ集計にかける（数字は変わらない）
 *   ・期は画面の URL にも出す（?year=2025。今年度は出さない）。URL の year で開くと、その期で開く
 *   ・② に届かないときは、今までの company（POST・① の予備あり）で全年度を1回だけ読み、以後は読み直さない（画面が期で絞る）
 *
 * ⚠️ v2.2.312 事業ごとに順に読む（company_year に part を付ける。partOrderOf）
 *   ・5つ（担当・店舗・予算／注文／建売／中古／不動産企画係）の GET は同時に送る。表に出すのは、担当・店舗・予算 → ログイン中の事業の表の並びの順に1つずつ（前を出し終えてから次）
 *   ・まだ読んでいない事業部は、表がその場所に「データ取得中」を出す（共通の部品 shared/ui/DataLoading.tsx）。グループの行は全部を読むまで待つ
 *   ・ランキングは、全部を読み終えるまで押せない（全部の事業の数字を使うため）。⚠️ v2.2.337 4半期サマリーはページで、自分で ② から読む
 *
 * ⚠️ v2.2.343 期間を選べる（開始月〜終了月。期をまたいでも選べる）
 *   ・既定は今年度の6月〜5月。期を選ぶと、その期の6月〜5月にする。開始月・終了月を変えると company_year を読み直す（startMonth・endMonth を付ける）
 *   ・月の列・合計・予算の合計・昨年実績（前年の同じ月）・契約棟数ランキングは選んだ月で数える。⚠️ S〜C ランクの列は今の見込みなので変わらない
 *   ・期（targetYear）は終了月の期。担当の行は、選んだ月にかかる期の担当をまとめて出す（同じ人は新しい期の行を使う）。個人目標は終了月の期のもの
 *   ・期間は URL にも出す（?startMonth=202510&endMonth=202603。今年度の6月〜5月なら出さない）。⚠️ 前の版の ?year= で開いたら、その期の6月〜5月で開く
 *
 * ⚠️ 不動産企画係（v2.2.264）
 *   ・1つの事業部として売上を出す（② の company が返す realty_deals。数え方は月次売上管理と同じ）
 *   ・事業が不動産企画係のときも開ける（不動産企画係の事業部を先頭に出す。中古リノベのときは中古リノベのすぐ次、注文・建売は最後）
 *   ・売上のセルは押せない。⚠️ 中古リノベの下にあった「不動産企画係」の店舗の行は出さない（事業部として出すため）
 * ─────────────────────────────────────────────
 */

const EMPTY_EDIT_ID: Record<string, string> = { order: '', kaeru: '', resale: '' };

type Period = { start: string; end: string };

/** 選べる月（'YYYY-MM'。いちばん古い期の6月〜今年度の5月） */
const selectableMonths = (): string[] => {
    const years = getYears().map(Number);
    return monthsBetween(fiscalRange(years[0]).start, fiscalRange(years[years.length - 1]).end);
};

/**
 * URL の期間。⚠️ startMonth・endMonth（YYYYMM）が両方とも選べる月で、開始 ≦ 終了のときだけ使う。
 * ⚠️ 無ければ、前の版の year（選べる期のどれか）の6月〜5月。それも無ければ今年度の6月〜5月。
 */
const periodFromUrl = (months: string[]): Period => {
    const params = new URLSearchParams(window.location.search);
    const start = fromParam(params.get('startMonth'));
    const end = fromParam(params.get('endMonth'));
    if (start && end && months.includes(start) && months.includes(end) && start <= end) return { start, end };
    const year = params.get('year') ?? '';
    return fiscalRange(getYears().includes(year) ? Number(year) : thisYear);
};

/**
 * 選んだ月にかかる期の担当（v2.2.343）。⚠️ 同じ人（氏名 × 店舗）は新しい期の行を使う（並び・報告対象はその期の値）。
 * ⚠️ 期が1つなら今までと同じ（その期の担当だけ・並びもそのまま）。
 */
const staffOfYears = (list: Staff[], fromYear: number, toYear: number): Staff[] => {
    if (fromYear === toYear) return list.filter(o => o.period === String(toYear));
    const picked = new Map<string, Staff>();
    for (let y = toYear; y >= fromYear; y--) {
        list.filter(o => o.period === String(y)).forEach(o => {
            const key = `${o.name}\u0000${o.shop}`;
            if (!picked.has(key)) picked.set(key, o);
        });
    }
    return Array.from(picked.values());
};

/** company / company_year の応答（⚠️ 形を確かめてから state に入れる。途中で切れた応答・エラーの本文を入れない） */
type CompanyBody = {
    staff: Staff[]; shop: Shop[]; section: Section[];
    contract: Customer[]; contract_kaeru: Customer[]; contract_resale: Customer[];
    achievement: Achievement[]; realty_deals?: RealtyDeal[];
};
const isCompanyBody = (body: unknown): body is CompanyBody => {
    const b = body as Partial<CompanyBody> | null;
    return !!b && [b.staff, b.shop, b.section, b.contract, b.contract_kaeru, b.contract_resale, b.achievement].every(Array.isArray);
};

/**
 * v2.2.312 事業ごとに順に読む（② の company_year に part を付ける）。
 *   base … 担当営業・店舗・課・予算 ／ order … 注文（master_data）／ spec … 建売（master_data_kaeru）
 *   used … 中古（master_data_resale）／ realty … 不動産企画係（brokerage_listings）
 * ⚠️ GET は同時に送り、表には1つずつ順に出す（前を描き終えるのを待ってから次）。まだ出していない事業部は表が「データ取得中」を出す。
 */
type ContractPart = 'order' | 'spec' | 'used';
type Part = 'base' | ContractPart | 'realty';
const ALL_PARTS: Part[] = ['base', 'order', 'spec', 'used', 'realty'];
const PART_KEYS: Record<Part, string[]> = {
    base: ['staff', 'shop', 'section', 'achievement'], order: ['contract'], spec: ['contract_kaeru'], used: ['contract_resale'], realty: ['realty_deals'],
};
const PART_OF_DIVISION: Record<string, ContractPart> = { 注文事業: 'order', 建売分譲事業: 'spec', 中古リノベ: 'used' };
const DIVISION_OF_PART: Record<Exclude<Part, 'base'>, string> = { order: '注文事業', spec: '建売分譲事業', used: '中古リノベ', realty: REALTY_NAME };
/** 読む順番：表の事業部の並び（DIVISION_ORDER）と同じ。不動産企画係は表と同じ場所（不動産企画係なら先頭、中古なら中古のすぐ次、注文・建売は最後） */
const partOrderOf = (category: string): Part[] => {
    const parts: Part[] = (DIVISION_ORDER[category] ?? DIVISION_ORDER.order).map(d => PART_OF_DIVISION[d]);
    if (category === 'realty') return ['base', 'realty', ...parts];
    if (category === 'used') return ['base', ...parts.flatMap(p => (p === 'used' ? [p, 'realty' as Part] : [p]))];
    return ['base', ...parts, 'realty'];
};
const isPartBody = (part: Part, body: unknown): boolean =>
    !!body && typeof body === 'object' && PART_KEYS[part].every(k => Array.isArray((body as Record<string, unknown>)[k]));
/** 描き終えるのを待つ（⚠️ setState の結果が画面に出てから次を読む） */
const nextPaint = () => new Promise<void>(resolve => requestAnimationFrame(() => window.setTimeout(resolve, 0)));
const EMPTY_CONTRACTS: Record<ContractPart, Customer[]> = { order: [], spec: [], used: [] };

const Company = () => {
    const { token, authority, category } = useContext(AuthContext);

    const [originalStaffList, setOriginalStaffList] = useState<Staff[]>([]);
    const [shopList, setShopList] = useState<Shop[]>([]);
    const [sectionList, setSectionList] = useState<Section[]>([]);
    /** 事業ごとの契約者（⚠️ customerList は 注文 → 建売 → 中古 の順につなぐ。読んだ順にしない（ランキングの同着の並びが変わるため）） */
    const [contracts, setContracts] = useState<Record<ContractPart, Customer[]>>(EMPTY_CONTRACTS);
    const customerList = useMemo(() => [...contracts.order, ...contracts.spec, ...contracts.used], [contracts]);
    const [realtyDeals, setRealtyDeals] = useState<RealtyDeal[]>([]);
    /** v2.2.312 読み終えた部分（base・order・spec・used・realty） */
    const [loadedParts, setLoadedParts] = useState<Part[]>([]);
    const [show, setShow] = useState(false);
    const [contract, setContract] = useState<Customer[]>([]);
    const [achievement, setAchievement] = useState<Achievement[]>([]);
    /** v2.2.343 選べる月（'YYYY-MM'）と、選んでいる期間 */
    const months = useMemo(selectableMonths, []);
    const [period, setPeriod] = useState<Period>(() => periodFromUrl(months));
    /** 期（Y年5月期の Y）＝ 終了月の期 */
    const targetYear = fiscalYearOf(period.end);
    const [editId, setEditId] = useState<Record<string, string>>(EMPTY_EDIT_ID);
    const [showLastYear, setShowLastYear] = useState(false);
    const [showCancel, setShowCancel] = useState(true);
    /**
     * 併売店をまとめるか。⚠️ 既定は false（false のときは従来の表示と1つも変わらない）。
     *   true にすると、子店舗の行を隠し、親店舗の行が「自店＋子店」を数え、重複している担当の行を1本にまとめる。
     */
    const [showMulti, setShowMulti] = useState<boolean>(false);
    const [showRanking, setShowRanking] = useState(false);
    const navigate = useNavigate();

    /** v2.2.300 ② で年度ごとに読めるか（⚠️ 一度失敗したら false にして、以後は全年度の company を使う） */
    const [serverMode, setServerMode] = useState(true);
    /** ⚠️ はじめは true（最初の読み込みは setTimeout のあとに始まるので、false だと開いた直後に「読み込み済み」に見える） */
    const [loading, setLoading] = useState(true);
    /** 全年度の company を読み終えたか（⚠️ 予備のときは1回だけ読む） */
    const fullLoadedRef = useRef(false);
    /** 読み込みの番号（⚠️ 期を続けて変えたとき、古い応答を表に入れない） */
    const loadSeqRef = useRef(0);

    /** 1つの部分を state に入れる（⚠️ 全部を一度に読んだ予備のときは、5つを続けて入れる） */
    const applyPart = useCallback((part: Part, body: Partial<CompanyBody>) => {
        if (part === 'base') {
            setOriginalStaffList(body.staff ?? []);
            setShopList(body.shop ?? []);
            setSectionList(body.section ?? []);
            setAchievement(body.achievement ?? []);
        } else if (part === 'order') setContracts(c => ({ ...c, order: body.contract ?? [] }));
        else if (part === 'spec') setContracts(c => ({ ...c, spec: body.contract_kaeru ?? [] }));
        else if (part === 'used') setContracts(c => ({ ...c, used: body.contract_resale ?? [] }));
        // ⚠️ ② だけが返す（① が代わりに返したときは無い → 不動産企画係の売上は空）
        else setRealtyDeals(body.realty_deals ?? []);
    }, []);
    const apply = useCallback((body: CompanyBody) => {
        ALL_PARTS.forEach(p => applyPart(p, body));
        setLoadedParts(ALL_PARTS);
    }, [applyPart]);

    useEffect(() => {
        // ⚠️ 予備で全年度を読み終えていれば、期を変えても読み直さない（画面が期で絞る）
        if (!serverMode && fullLoadedRef.current) return;
        const seq = ++loadSeqRef.current;
        const fetchData = async () => {
            setLoading(true);
            try {
                if (serverMode) {
                    try {
                        // ⚠️ v2.2.312 5つの GET は同時に送る（1つずつ待つと ① を通る待ち時間が5回分たまり、前の1回で読む形より遅くなった）。
                        //   ⚠️ 表に出すのは事業の順のまま：前の部分を出し終えるまで、届いていても次は出さない（期を変えたら初めから）
                        setLoadedParts([]);
                        setContracts(EMPTY_CONTRACTS);
                        const order = partOrderOf(category);
                        // ⚠️ v2.2.343 期間（startMonth・endMonth は 'YYYY/MM'）。year は終了月の期（期間を受け取らない ② のときの絞り方）
                        const requests = order.map(part => apiClient.get('', { params: {
                            request: 'company_year', year: targetYear, part, startMonth: toSlash(period.start), endMonth: toSlash(period.end),
                        } }));
                        // ⚠️ 途中で失敗したとき、残りの失敗が「捕まえていない失敗」にならないように
                        requests.forEach(r => r.catch(() => undefined));
                        for (const [i, part] of order.entries()) {
                            const response = await requests[i];
                            if (seq !== loadSeqRef.current) return;
                            if (!isPartBody(part, response?.data)) throw new Error(`invalid company_year response (${part})`);
                            applyPart(part, response.data);
                            setLoadedParts(prev => [...prev, part]);
                            await nextPaint();
                            if (seq !== loadSeqRef.current) return;
                        }
                        return;
                    } catch (error) {
                        if (seq !== loadSeqRef.current) return;
                        console.error('company_year に失敗しました。全年度の読み込みに切り替えます:', error);
                        // ⚠️ 全年度の読み込みは serverMode が変わったあとの読み込みで行う（ここで読むと2回読む）
                        setServerMode(false);
                        return;
                    }
                }
                const response = await apiClient.post('', { request: 'company' });
                if (seq !== loadSeqRef.current) return;
                if (!isCompanyBody(response?.data)) throw new Error('invalid company response');
                fullLoadedRef.current = true;
                apply(response.data);
            } catch (error) {
                console.error('全社報告用フォーマットの読み込みに失敗しました:', error);
                alert('全社報告用フォーマットのデータを読み込めませんでした。時間をおいて開き直してください。');
            } finally {
                if (seq === loadSeqRef.current) setLoading(false);
            }
        };
        // ⚠️ setTimeout(0) で1回にまとめる（StrictMode で effect が2回走ったときに2回読まない）
        const timer = window.setTimeout(() => { void fetchData(); }, 0);
        return () => window.clearTimeout(timer);
    // ⚠️ targetYear は period.end から決まるので、期間が変われば読み直す
    }, [period, targetYear, serverMode, apply, applyPart, category]);

    /** v2.2.312 まだ読んでいない事業部（表が「データ取得中」に置き換える）。⚠️ 注文・建売・中古のどれかが無ければグループの行も待つ */
    const pending = useMemo(() => {
        const set = new Set<string>();
        (Object.keys(DIVISION_OF_PART) as Exclude<Part, 'base'>[]).forEach(p => { if (!loadedParts.includes(p)) set.add(DIVISION_OF_PART[p]); });
        if ((['order', 'spec', 'used'] as Part[]).some(p => !loadedParts.includes(p))) set.add(GROUP_PENDING);
        return set;
    }, [loadedParts]);

    // ⚠️ v2.2.343 期間を URL にも出す（startMonth・endMonth は YYYYMM。⚠️ 今年度の6月〜5月なら出さない。前の版の year は消す。
    //   ほかのパラメータ（顧客を開く ?id= など）は残す）
    const [searchParams, setSearchParams] = useSearchParams();
    useEffect(() => {
        const next = new URLSearchParams(searchParams);
        next.delete('year');
        const def = fiscalRange(thisYear);
        if (period.start === def.start && period.end === def.end) {
            next.delete('startMonth');
            next.delete('endMonth');
        } else {
            next.set('startMonth', toParam(period.start));
            next.set('endMonth', toParam(period.end));
        }
        if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true });
    }, [period, searchParams, setSearchParams]);

    /** 期を選んだら、その期の6月〜5月 */
    const selectYear = useCallback((year: number) => setPeriod(fiscalRange(year)), []);
    /** 開始月・終了月を選んだら（⚠️ 開始が終了より後にはならない。MonthRangeSelect が選ばせない） */
    const selectPeriod = useCallback((start: string, end: string) => { if (start <= end) setPeriod({ start, end }); }, []);

    const divisionArray: string[] = useMemo(() => DIVISION_ORDER[category] ?? DIVISION_ORDER.order, [category]);
    const staffList = useMemo(
        () => staffOfYears(originalStaffList, fiscalYearOf(period.start), targetYear),
        [originalStaffList, period.start, targetYear]);
    const monthArray: string[] = useMemo(() => monthsBetween(period.start, period.end), [period]);
    const lastYearMonthArray: string[] = useMemo(() => monthArray.map(lastYearOf), [monthArray]);
    /** 個人目標の月（終了月の期の6月。⚠️ 以前は表の最初の月＝期の6月だった） */
    const goalPeriod = fiscalRange(targetYear).start;

    /** まとめ表示で隠す店舗（＝子店舗）の名前 */
    const mergedChildShops = useMemo(() => {
        const set = new Set<string>();
        multiChildrenOf(shopList).forEach(children => children.forEach(c => set.add(c)));
        return set;
    }, [shopList]);
    /** バーの「店舗を選択」に出す店舗（⚠️ まとめ表示中は、隠れている子店舗を選ばせない） */
    const jumpShops = useMemo(
        // ⚠️ 不動産企画係は店舗の行が無い（事業部として出す）ので、ここには出さない
        () => shopList.filter(s => s.section && s.shop !== REALTY_NAME && !(showMulti && mergedChildShops.has(s.shop))),
        [shopList, showMulti, mergedChildShops]);

    // 1段目：契約を グループ → 事業部 → 課 → 店舗 に分ける（⚠️ 予算の保存・表示の切り替えでは動かない）
    const aggregated = useMemo(
        () => aggregateContracts(customerList, monthArray, lastYearMonthArray, divisionArray, sectionList, shopList),
        [customerList, monthArray, lastYearMonthArray, divisionArray, sectionList, shopList]);

    // 2段目：行とセルの文字を作る
    const rows = useMemo(() => buildRows({
        customerList, achievement, staffList, shopList, sectionList, monthArray, lastYearMonthArray, divisionArray, showMulti,
        agg: aggregated, realtyDeals, thisMonth: formattedThisMonth, goalPeriod,
        // ⚠️ 不動産企画係の事業部の場所：不動産企画係なら先頭、中古リノベ（used）なら中古リノベのすぐ次、注文・建売は最後
        realtyPlace: category === 'realty' ? 'first' : category === 'used' ? 'afterUsed' : 'last',
    }), [customerList, achievement, staffList, shopList, sectionList, monthArray, lastYearMonthArray, divisionArray, showMulti, aggregated, realtyDeals, category, goalPeriod]);

    /** その行まで表を動かす。⚠️ 行が無い（「〜を選択」を選んだ）ときは、表の先頭へ */
    const moveToTarget = useCallback((targetValue: string) => {
        const target = targetValue ? document.getElementById(targetValue) : null;
        if (!target) {
            document.querySelector('.co_scroll')?.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, []);

    const informationEditClose = useCallback(() => setEditId(EMPTY_EDIT_ID), []);

    /**
     * 予算を保存する（⚠️ 欄を離れたときに呼ばれる）。画面の値を先に直してから送る。
     * ⚠️ 保存に失敗したら、画面の値を元に戻す（戻さないと、保存できていない値が表に残り、同じ値を入れ直しても送られない）。
     */
    const changeAchievement: CommitBudget = useCallback(async (periodValue, categoryValue, nameValue, achievementValue) => {
        const same = (a: Achievement) => a.category === categoryValue && a.period === periodValue && a.name === nameValue;
        /** 直す前の値（null は、行が無かった） */
        let before: string | null = null;
        setAchievement(prev => {
            const hit = prev.find(same);
            before = hit ? hit.value : null;
            return hit
                ? prev.map(a => (same(a) ? { ...a, value: achievementValue } : a))
                : [...prev, { category: categoryValue, period: periodValue, name: nameValue, value: achievementValue }];
        });
        try {
            await apiClient.post('', { request: 'change_company_achievement', category: categoryValue, name: nameValue, period: periodValue, value: achievementValue });
        } catch (error) {
            console.error('Error updating achievement:', error);
            const restore = before;
            setAchievement(prev => (restore === null ? prev.filter(a => !same(a)) : prev.map(a => (same(a) ? { ...a, value: restore } : a))));
            alert('予算を保存できませんでした。入力前の値に戻しました。通信の状態を確かめて、もう一度入力してください。');
        }
    }, []);

    const showCustomer = useCallback((list: Customer[]) => {
        if (list.length === 0) return;
        setContract(list);
        setShow(true);
    }, []);

    const toggleLastYear = useCallback(() => setShowLastYear(v => !v), []);
    const toggleCancel = useCallback(() => setShowCancel(v => !v), []);
    const toggleMulti = useCallback(() => setShowMulti(v => !v), []);
    const openRanking = useCallback(() => setShowRanking(true), []);
    /**
     * ⚠️ v2.2.337 4半期サマリーはページ（/quarterSummary。左のメニューが見える）。期は今の期で開く（⚠️ 今年度は URL に出さない）。
     *   ⚠️ 事業はログイン中の事業（注文・建売）。数字は 4半期サマリーが ② で数えるので、この画面のデータは渡さない。
     */
    const openQuarter = useCallback(() => {
        navigate(`/quarterSummary${targetYear !== null && targetYear !== thisYear ? `?year=${targetYear}` : ''}`);
    }, [navigate, targetYear]);

    return (
        <>
            <div className={`content company co_page p-0${loading ? ' co_loading' : ''}`}>
                {/* ⚠️ v2.2.326 上の操作カードは顧客DB と同じ（rankingUi.tsx の rk_・databaseListStyle.ts の dbk_・saasControlStyle.ts の sc_） */}
                <RankingStyle />
                <style>{DBK_CSS}</style>
                <style>{SAAS_CONTROL_CSS}</style>
                <style>{COMPANY_STYLE}</style>
                <CompanyToolbar
                    category={category}
                    targetYear={targetYear}
                    months={months}
                    period={period}
                    onPeriod={selectPeriod}
                    divisionArray={divisionArray}
                    sectionList={sectionList}
                    shops={jumpShops}
                    showLastYear={showLastYear}
                    showCancel={showCancel}
                    showMulti={showMulti}
                    canMerge={mergedChildShops.size > 0}
                    onYear={selectYear}
                    onJump={moveToTarget}
                    onRanking={openRanking}
                    onQuarter={openQuarter}
                    onLastYear={toggleLastYear}
                    onCancel={toggleCancel}
                    onMulti={toggleMulti}
                    loading={loading}
                />
                {loadedParts.includes('base') ? <CompanyTable
                    pending={pending}
                    rows={rows}
                    monthArray={monthArray}
                    showLastYear={showLastYear}
                    showCancel={showCancel}
                    onOpen={showCustomer}
                    onCommit={changeAchievement}
                /> : <div className="p-3"><DataLoading variant="block" label="担当・店舗・予算：データ取得中…" /></div>}
            </div>
            <CustomerDetail show={show} setShow={setShow} contract={contract} setEditId={setEditId} category={category} />
            <InformationEdit id={editId.order} token={token} onClose={informationEditClose} authority={authority} />
            <InformationEditKaeru id={editId.kaeru} token={token} onClose={informationEditClose} authority={authority} />
            <InformationEditResale id={editId.resale} token={token} onClose={informationEditClose} authority={authority} />
            <Ranking showRanking={showRanking} setShowRanking={setShowRanking} customerList={customerList} monthArray={monthArray} staffList={staffList} achievement={achievement} />
        </>
    )
}

export default Company;
