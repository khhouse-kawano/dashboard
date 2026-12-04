import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useLocation } from "react-router-dom";
import Table from "react-bootstrap/Table";
import apiClient from '../../utils/apiClient';
import { colorCodes } from "../../utils/colors";
import Modal from 'react-bootstrap/Modal';
import IceWorld from './IceWorld';
import CalendarHeader from './CalendarHeader';
import { RankingStyle } from '../rankingUi';
import { DBK_CSS } from '../database/databaseListStyle';
import { SAAS_CONTROL_CSS } from '../saasControlStyle';
import { CALENDAR_CSS } from './calendarStyle';
import DataLoading from '../../shared/ui/DataLoading';
import TagListInput, { TagChips } from '../../shared/ui/TagListInput';
import InternalCampaignModal from './InternalCampaignModal';
import type { InternalCampaign } from './InternalCampaignModal';
import { parseContents, useContentsSuggest } from './calendarContents';

/**
 * イベントカレンダー（注文事業）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ v2.2.326（2026-12-02 の指示）
 *   - 開いたときは全体表示（店舗×日の一覧）。全体表示は見出しの2行（日付・曜日）と店舗名の列を固定する
 *   - 見た目は顧客DB（database/DatabaseOrder.tsx）にそろえたカード（calendarStyle.ts の cal_。操作カードは rk_bar・dbk_bar）
 *   - 読み込みは GET の calendar_month で、表示中の月のぶんだけ（その月のイベント・実績・反響集計の顧客・店舗）。月を変えるたびに読む
 *     ⚠️ ② に届かないときは、今までの POST（calendar・shop_list・customer_list の全件）を1回だけ読み、月は画面で絞る（以前と同じ）
 *   - 店舗は shop_list の division = 注文事業・report_flag = 1（全体表示の行・店舗表示の選択肢）。先頭に「探客イベント」（khg）
 * ⚠️ 書き込み（calendar_add・calendar_change）は今までどおり。⚠️ 応答は全件のイベント（実績）なので、そのまま入れる（画面は月で絞る）
 * ⚠️ 月で絞る式（getColoredEvents など）は以前のまま。⚠️ ② の calendar_month も同じ式（features/calendarMonth.ts）
 * ⚠️ v2.2.347（2026-12-04 の指示）
 *   - イベント内容（プレゼントなど。event_calendar.contents）。追加の行は総新規・有効新規・次アポ・管理客・詳細の代わりに shared/ui/TagListInput（候補つき）。
 *     登録済みのイベントは詳細の吹き出しで直し、足す・消すたびに保存する（saveContents）。候補は calendarContents.ts の useContentsSuggest
 *   - 全体表示の探客イベントの下に「社内キャンペーン」の行（campaignRow・InternalCampaignModal.tsx。表は internal_campaign。② だけ）
 * ─────────────────────────────────────────────
 */

/** ⚠️ v2.2.347 contents＝イベント内容（JSON の配列の文字列。NULL は未入力） */
type Calendar = { id: number, shop: string, startDate: string, endDate: string, category: string, title: string, flag: number, color: string, note: string, url: string, contents?: string | null };
type ResponseChange = {
    id: number | null,
    shop: string,
    startDate: string,
    endDate: string,
    category: string,
    title: string,
    flag: number,
    color: string,
    date: string,
    reserved: number | null,
    new: number | null,
    next: number | null,
    registered: number | null,
    note: string,
    url: string,
    /** v2.2.347 イベント内容（追加のときだけ使う） */
    contents: string[]
};
type Shop = { brand: string, shop: string, division?: string, report_flag?: number | string };
type ColoredEvent = Calendar & {
    color: string;
};
type CalendarListItem = {
    date: number;
    shop: string;
    event: ColoredEvent[];
};
type CalendarList = CalendarListItem[][];
type Response = { id: number, shop: string, event: string, date: string, count: number, category: string, url: string, note: string };
type ModalList = { id: number, startDate: string, endDate: string, category: string, title: string, flag: number, shop: string, reserved: number, url: string, note: string, contents?: string | null };
type Customer = { register: string, reserve: string, shop: string, contract: string, section: string, second_reserve: string };

const EMPTY_EVENT: ResponseChange = {
    id: null,
    shop: '',
    startDate: '',
    endDate: '',
    category: '',
    title: '',
    flag: 1,
    color: '',
    date: '',
    reserved: null,
    new: null,
    next: null,
    registered: null,
    note: '',
    url: '',
    contents: []
};

/** 探客イベント（全店舗共通）の行。⚠️ 店舗名は khg のまま保存している */
const KHG_ROW: Shop = { shop: 'khg', brand: '' };

/** 予備（POST の shop_list）から店舗を選ぶ。⚠️ calendar_month の店舗と同じ条件（division = 注文事業・report_flag = 1） */
const calendarShops = (rows: Shop[]): Shop[] =>
    rows.filter(s => s.division === '注文事業' && Number(s.report_flag) === 1);

const statusOf = (e: unknown): number | undefined => (e as { response?: { status?: number } }).response?.status;

const Company = () => {
    const [targetMonth, setTargetMonth] = useState('');
    const [targetShop, setTargetShop] = useState('');
    // ⚠️ v2.2.326 開いたときは全体表示（'list'）。店舗表示は 'shop'
    const [display, setDisplay] = useState('list');

    const [weeks, setWeeks] = useState<{ date: number, isCurrentMonth: boolean }[][]>([]);
    const [calendar, setCalendar] = useState<Calendar[]>([]);
    const [shopList, setShopList] = useState<Shop[]>([]);

    const [eventShopList, setEventShopList] = useState<Calendar[][][]>([]); //店舗別用
    const [eventList, setEventList] = useState<CalendarList>([]); //一覧表示用
    const [firstDay, setFirstDay] = useState<number>(0);
    const [lastDay, setLastDay] = useState<number>(0);

    const [originalResponse, setOriginalResponse] = useState<Response[]>([]);
    const [response, setResponse] = useState<Response[]>([]);

    const [show, setShow] = useState(false);
    const [modalList, setModalList] = useState<ModalList[][]>([]);
    const [modalOriginalList, setModalOriginalList] = useState<ModalList[]>([]);
    const [modalDay, setModalDay] = useState<number>(0);
    const [allShop, setAllShop] = useState(false);
    const [showIceWorld, setShowIceWorld] = useState(false);

    const [eventData, setEventData] = useState<ResponseChange>(EMPTY_EVENT);
    const [newEventData, setNewEventData] = useState<ResponseChange>(EMPTY_EVENT);
    const [showNote, setShowNote] = useState(false);
    const [modalNote, setModalNote] = useState('');
    const [modalUrl, setModalUrl] = useState('');
    const [listShop, setListShop] = useState('');
    /** v2.2.347 詳細の吹き出しで直しているイベントの内容 */
    const [noteContents, setNoteContents] = useState<string[]>([]);
    /** v2.2.347 社内キャンペーン（表示中の月。calendar_month の campaign）と、そのモーダル */
    const [campaigns, setCampaigns] = useState<InternalCampaign[]>([]);
    const [campaignDay, setCampaignDay] = useState('');
    const contentsSuggest = useContentsSuggest(true);

    const [summary, setSummary] = useState(false);
    const [customer, setCustomer] = useState<Customer[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    /** 予備（全件）を読み込み済みか。⚠️ 読み込み済みなら月を変えても読み直さない（画面で月を絞る） */
    const fallbackLoaded = useRef(false);
    const loadSeq = useRef(0);
    const location = useLocation();
    const params = new URLSearchParams(location.search);
    const editId = params.get('id');

    // 共通
    const youbi = ['日', '月', '火', '水', '木', '金', '土'];
    const today = new Date();
    const todayDate = today.getDate();
    const year = today.getFullYear();
    const month = today.getMonth() + 1;
    const thisMonth = `${year}/${String(month).padStart(2, '0')}`;
    const numberKey = ['reserved', 'new', 'next', 'registered'];
    const eventKey = ['title', 'startDate', 'endDate', 'note', 'url'];
    /** 社内キャンペーンを保存したあと、その月を読み直す（⚠️ 予備で全件を読んでいるときは読み直さない＝② に届いていない） */
    const reloadMonth = () => { if (!fallbackLoaded.current && targetMonth) void loadMonth(targetMonth); };

    useEffect(() => {
        setTargetMonth(thisMonth);
        if (editId) {
            setTargetShop('iceWorld');
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /**
     * その月を読む（v2.2.326。GET の calendar_month）。
     * ⚠️ ② に届かないときは今までの POST の全件を1回だけ読む（店舗は calendarShops で同じ条件に絞る）。
     */
    const loadMonth = useCallback(async (monthValue: string) => {
        if (fallbackLoaded.current) return;
        const seq = ++loadSeq.current;
        setLoading(true);
        try {
            const res = await apiClient.get('', { params: { request: 'calendar_month', month: monthValue } });
            const data = res?.data;
            if (!data || data.status !== 'ok' || !Array.isArray(data.event)) throw new Error('invalid calendar_month response');
            if (seq !== loadSeq.current) return;
            setCalendar(data.event);
            setModalOriginalList(data.event);
            setOriginalResponse(data.reserved ?? []);
            setCustomer(data.customer ?? []);
            setShopList([KHG_ROW, ...(data.shop ?? [])]);
            setCampaigns(Array.isArray(data.campaign) ? data.campaign : []);
            setLoadError('');
            setLoading(false);
        } catch (e) {
            if (seq !== loadSeq.current) return;
            const status = statusOf(e);
            if (status === 401 || status === 403) {
                setLoadError(status === 403 ? 'この画面を見る権限がありません。' : 'ログインし直してください。');
                setLoading(false);
                return;
            }
            console.error('calendar_month に失敗しました。全件の読み込みに切り替えます:', e);
            try {
                /**
                 * ⚠️⚠️ **2026-09-30（v2.2.155）に旧APIから移した。**
                 *   ⚠️ 新: `request: 'calendar'` の1回で `event` と `reserved` が返る。
                 *   ⚠️ `customer_list` は **PGクラウド側の実績**（反響集計の括弧内の数値）
                 */
                const [calendarRes, shopRes, customerRes] = await Promise.all([
                    apiClient.post('', { request: 'calendar' }),
                    apiClient.post('', { request: 'shop_list' }),
                    apiClient.post('', { request: 'customer_list' }),
                ]);
                if (seq !== loadSeq.current) return;
                fallbackLoaded.current = true;
                setCalendar(calendarRes.data.event ?? []);
                setModalOriginalList(calendarRes.data.event ?? []);
                setOriginalResponse(calendarRes.data.reserved ?? []);
                setCustomer(Array.isArray(customerRes.data) ? customerRes.data : []);
                setShopList([KHG_ROW, ...calendarShops(Array.isArray(shopRes.data) ? shopRes.data : [])]);
                setLoadError('');
            } catch (e2) {
                if (seq !== loadSeq.current) return;
                console.error('カレンダーの予備（全件の読み込み）にも失敗しました:', e2);
                setLoadError('読み込めませんでした。時間をおいて開き直してください。');
            } finally {
                if (seq === loadSeq.current) setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        if (!targetMonth) return;
        // ⚠️ StrictMode の2回の effect を setTimeout(0) で1回にまとめる
        const timer = window.setTimeout(() => void loadMonth(targetMonth), 0);
        return () => window.clearTimeout(timer);
    }, [targetMonth, loadMonth]);

    useEffect(() => {
        if (!targetMonth) return;

        const [year, month] = targetMonth.split('/').map(Number);
        const start = new Date(year, month - 1, 1);
        const end = new Date(year, month, 0);

        if (display === 'shop') {
            const firstDayOfWeek = start.getDay();
            const daysInMonth = end.getDate();
            const cells = Array.from({ length: 42 }, (_, i) => {
                const date = i - firstDayOfWeek + 1;
                return {
                    date,
                    isCurrentMonth: date >= 1 && date <= daysInMonth
                };
            });

            // ⚠️ v2.2.326 月の日が1つも無い週（6週目が空になる月）は出さない
            const weekRows = Array.from({ length: 6 }, (_, i) =>
                cells.slice(i * 7, i * 7 + 7)
            ).filter(week => week.some(cell => cell.isCurrentMonth));
            setWeeks(weekRows);
        } else {
            setFirstDay(start.getDay());
            setLastDay(end.getDate());
        }
    }, [targetMonth, display]);


    useEffect(() => {
        if (targetShop !== 'iceWorld') return;
        setShowIceWorld(true);
    }, [targetShop]);

    const getColoredEvents = useCallback(() => {
        const [year, month] = targetMonth.split('/').map(Number);
        const monthStart = new Date(year, month - 1, 1).getTime();
        const monthEnd = new Date(year, month, 0).getTime();

        return calendar
            .filter(c => {
                const start = new Date(c.startDate + "T00:00:00").getTime();
                const end = new Date(c.endDate + "T23:59:59").getTime();
                return !(end < monthStart || start > monthEnd) && (targetShop ? c.shop === targetShop : true);
            })
            .sort((a, b) =>
                new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
            )
            .map((c, i) => ({
                ...c,
                color: colorCodes[i]
            }));
    }, [calendar, targetMonth, targetShop]);

    const getColoredShopEvents = useCallback(() => {
        const [year, month] = targetMonth.split('/').map(Number);
        const monthStart = new Date(year, month - 1, 1).getTime();
        const monthEnd = new Date(year, month, 0).getTime();

        return calendar
            .filter(c => {
                const start = new Date(c.startDate + "T00:00:00").getTime();
                const end = new Date(c.endDate + "T23:59:59").getTime();
                return !(end < monthStart || start > monthEnd);
            })
            .sort((a, b) =>
                new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
            )
            .map((c, i) => ({
                ...c,
                color: colorCodes[i % colorCodes.length]
            }));
    }, [calendar, targetMonth]);


    useEffect(() => {
        if (!targetMonth) return;
        const [year, month] = targetMonth.split('/').map(Number);
        const end = new Date(year, month, 0);

        if (display === 'shop') {
            const coloredEvents = getColoredEvents();
            // ⚠️ v2.2.326 その月のイベントが0件でも、前の月の表示を残さない（月ごとに読むため空の月がある）
            if (!weeks.length) return;

            const newEventShopList = weeks.map(week =>
                week.map(cell => {
                    if (!cell.isCurrentMonth) return [];

                    const thisDate = new Date(year, month - 1, cell.date).getTime();

                    return coloredEvents.filter(c => {
                        const start = new Date(c.startDate + "T00:00:00").getTime();
                        const end = new Date(c.endDate + "T23:59:59").getTime();
                        return thisDate >= start && thisDate <= end && c.flag === 1;
                    });
                })
            );
            setEventShopList(newEventShopList);
            const filteredModalList = [...Array(end.getDate())].map((_, index) => {
                const thisDate = new Date(year, month - 1, index + 1).getTime();

                const list = modalOriginalList.filter(m => {
                    const start = new Date(m.startDate + "T00:00:00").getTime();
                    const end = new Date(m.endDate + "T23:59:59").getTime();
                    return thisDate >= start && thisDate <= end && m.flag === 1 && (targetShop ? targetShop === m.shop : true);
                });

                return list;
            });
            setModalList(filteredModalList);
        } else {
            if (!lastDay) return;
            const coloredEvents = getColoredShopEvents();
            const monthDays = Array.from({ length: lastDay }, (_, i) => i);
            const newEventList = shopList
                .filter(s => !s.shop.includes("未設定"))
                .map(s => {
                    const shopEvents = coloredEvents.filter(e => e.shop === s.shop);
                    return monthDays.map(day => {
                        const date = day + 1;
                        const thisDate = new Date(year, month - 1, date).getTime();
                        const filteredEvents = shopEvents.filter(e => {
                            const start = new Date(e.startDate + "T00:00:00").getTime();
                            const end = new Date(e.endDate + "T23:59:59").getTime();
                            return thisDate >= start && thisDate <= end && e.flag === 1;
                        });
                        return {
                            shop: s.shop,
                            date,
                            event: filteredEvents
                        };
                    });
                });
            setEventList(newEventList);
            const filteredModalList = [...Array(end.getDate())].map((_, index) => {
                const thisDate = new Date(year, month - 1, index + 1).getTime();

                const list = modalOriginalList.filter(m => {
                    const start = new Date(m.startDate + "T00:00:00").getTime();
                    const end = new Date(m.endDate + "T23:59:59").getTime();
                    return thisDate >= start && thisDate <= end && m.flag === 1;
                });
                return list;
            });
            setModalList(filteredModalList);
        }

        const filteredResponse = originalResponse.filter(r => (targetShop ? r.shop === targetShop : true) && r.date.includes(targetMonth.replace('/', '-')));
        setResponse(filteredResponse);
    }, [weeks, calendar, targetMonth, targetShop, display, lastDay, modalOriginalList, getColoredEvents, getColoredShopEvents, shopList, originalResponse]);



    const modalOpen = async (date: number) => {
        setModalDay(date);
        setShowNote(false);
        setShow(true);
    };

    const modalClose = async () => {
        const hasInput =
            newEventData.title ||
            newEventData.startDate ||
            newEventData.endDate ||
            newEventData.contents.length > 0;

        if (hasInput) {
            const ok = window.confirm("登録途中のイベントがありますが閉じますか？");
            if (!ok) return; // キャンセルなら終了
        }

        if (targetShop === 'iceWorld') {
            setTargetShop('');
        }
        setShow(false);
        setSummary(false);
    };

    const addEvent = async () => {
        if (!newEventData.title || !newEventData.startDate || !newEventData.endDate) {
            alert('未入力項目があります');
            return;
        }

        if (allShop) {
            if (window.confirm("全店舗にイベントを登録しますか？")) {
                const brandValue = targetShop.slice(0, 2);
                const targets = shopList.filter(
                    s => s.brand.slice(0, 2) === brandValue && !s.shop.includes('未設定')
                );

                for (const s of targets) {
                    try {
                        const response = await apiClient.post('', {
                            ...newEventData,
                            shop: s.shop,
                            request: 'calendar_add'
                        });

                        setCalendar(response.data);
                        setModalOriginalList(response.data);

                    } catch (error) {
                        console.error("エラー:", error);
                    }
                }
            }

        } else {
            if (window.confirm("イベントを登録しますか？")) {
                const postData = {
                    ...newEventData,
                    shop: targetShop,
                    request: 'calendar_add'
                };
                const fetchData = async () => {
                    const response = await apiClient.post('', postData);
                    setCalendar(response.data);
                    setModalOriginalList(response.data);
                };
                await fetchData();
            }
        }

        setNewEventData(EMPTY_EVENT);
        // ⚠️ v2.2.347 入れた内容を次の候補に出す
        contentsSuggest.reload();
    };

    /**
     * 登録済みのイベントの内容を直す（v2.2.347。詳細の吹き出しの TagListInput）。⚠️ 足す・消すたびにすぐ保存する（① の calendar_change）。
     */
    const saveContents = async (id: number, next: string[]) => {
        const before = noteContents;
        setNoteContents(next);
        try {
            const response = await apiClient.post('', { id, contents: next, request: 'calendar_change', roll: 'calendar_change', requestArray: ['contents'] });
            setCalendar(response.data);
            setModalOriginalList(response.data);
            contentsSuggest.reload();
        } catch (error) {
            console.error('イベント内容の保存に失敗しました:', error);
            // ⚠️ 保存できなかったので、吹き出しの札を元に戻す
            setNoteContents(before);
            alert('イベント内容を保存できませんでした。時間をおいてもう一度試してください。');
        }
    };

    const changeEvent = async () => {
        const requestArray: string[] = [];
        if (eventData.title !== '') requestArray.push('title');
        if (eventData.startDate !== '') requestArray.push('startDate');
        if (eventData.endDate !== '') requestArray.push('endDate');
        if (eventData.reserved !== null) requestArray.push('reserved');
        if (eventData.new !== null) requestArray.push('new');
        if (eventData.next !== null) requestArray.push('next');
        if (eventData.registered !== null) requestArray.push('registered');
        if (eventData.note !== '') requestArray.push('note');
        if (eventData.url !== '') requestArray.push('url');

        if (numberKey.some(n => requestArray.includes(n))) {
            /**
             * ⚠️⚠️ **枝分かれは `roll` で指定する**（2026-09-30 / v2.2.155）。
             *   ⚠️ 旧APIは `request` を使っていたが、
             *     ⚠️ ⚠️ **新しいAPIでは `request` が振り分けそのものに使われる。**
             */
            const postData = {
                ...eventData,
                id: eventData.id ?? 0,
                request: 'calendar_change',
                roll: 'response_change',
                requestArray: requestArray
            };
            const fetchData = async () => {
                const response = await apiClient.post('', postData);
                setOriginalResponse(response.data);
            };
            await fetchData();
        }

        if (eventKey.some(n => requestArray.includes(n))) {
            const postData = {
                ...eventData,
                request: 'calendar_change',
                roll: 'calendar_change',
                requestArray: requestArray
            };
            const fetchData = async () => {
                const response = await apiClient.post('', postData);
                setCalendar(response.data);
                setModalOriginalList(response.data);
            };
            await fetchData();
        }

        setEventData(EMPTY_EVENT);

    };

    const deleteEvent = async (idValue: number) => {
        const postData = {
            id: idValue,
            request: 'calendar_change',
            roll: 'delete_calendar'
        }

        const fetchData = async () => {
            const response = await apiClient.post('', postData);
            setCalendar(response.data);
            setModalOriginalList(response.data);
        };
        if (window.confirm("削除してもよろしいですか？")) {
            await fetchData();
        } else {
            return;
        }

        setEventData(EMPTY_EVENT);
    };

    /** 全体表示の行（未設定の店舗は出さない） */
    const listShops = useMemo(() => shopList.filter(s => !s.shop.includes('未設定')), [shopList]);
    /** 表示中の月が今月か（今日の印を付けるため） */
    const isThisMonth = targetMonth === thisMonth;
    /** 曜日の色（土＝青・日＝赤） */
    const dayClass = (weekday: number) => (weekday === 0 ? ' cal_sun' : weekday === 6 ? ' cal_sat' : '');
    /** その月の i 日目（0 始まり）の 'YYYY-MM-DD' */
    const dayKey = (i: number) => `${targetMonth.replace('/', '-')}-${String(i + 1).padStart(2, '0')}`;

    /**
     * v2.2.347 全体表示の「社内キャンペーン」の行（探客イベントの下）。⚠️ 並べ方は店舗の行と同じ（キャンペーンごとに段を分け、最初の日だけ名前を出す）。
     * ⚠️ 押すと社内キャンペーンのモーダル（InternalCampaignModal）。⚠️ 予備（全件の読み込み）のときは ② に届いていないので空。
     */
    const campaignRow = (() => {
        const order = campaigns.map(c => c.id);
        return (
            <tr className="cal_campaign_row" data-row="internal-campaign">
                <td className="cal_list_shop">社内キャンペーン</td>
                {[...Array(lastDay)].map((_, i) => {
                    const d = dayKey(i);
                    const todays = campaigns.filter(c => c.startDate <= d && c.endDate >= d);
                    return (
                        <td key={i} style={{ height: (order.length + 1) * 28 }} className={`cal_list_cell${dayClass((firstDay + i) % 7)}`}
                            onClick={() => setCampaignDay(d)} aria-label={`${d} の社内キャンペーン`}>
                            {todays.map(c => {
                                const showTitle = i === 0 || c.startDate === d;
                                return (
                                    <div key={c.id} className={`cal_bar cal_bar_campaign${showTitle ? ' is_first' : ''}`} style={{ top: order.indexOf(c.id) * 28 + 6 }} title={c.title}>
                                        {showTitle ? c.title : ''}
                                    </div>
                                );
                            })}
                        </td>
                    );
                })}
            </tr>
        );
    })();

    return (
        <>
            <RankingStyle />
            <style>{DBK_CSS}</style>
            <style>{SAAS_CONTROL_CSS}</style>
            <style>{CALENDAR_CSS}</style>
            <div className='content bg-white rk_wrap cal_page'>
                <div className="rk_head">
                    <span className="rk_note">店舗は注文事業の報告対象の店舗です。日付を押すと、その日のイベントの登録・実績の入力ができます。</span>
                </div>
                <CalendarHeader
                    targetMonth={targetMonth}
                    setTargetMonth={setTargetMonth}
                    setShow={setShow}
                    setSummary={setSummary}
                    setListShop={setListShop}
                    setDisplay={setDisplay}
                    display={display}
                    targetShop={targetShop}
                    setTargetShop={setTargetShop}
                    shopList={shopList}
                    response={response}
                    loading={loading}
                />
                {loadError && <div className="cal_error" role="alert">{loadError}</div>}
                {display === 'shop' ?
                    <div className="cal_card" data-perf="calendar">
                        <table className="cal_grid">
                            <thead>
                                <tr>
                                    {youbi.map((item, i) => (
                                        <th key={i} className={`cal_grid_head${dayClass(i)}`}>{item}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {weeks.map((week, weekIndex) => (
                                    <tr key={weekIndex}>
                                        {week.map((cell, youbiIndex) => {
                                            const dateValue = `${targetMonth.replace('/', '-')}-${String(cell.date).padStart(2, '0')}`;
                                            const base = response.filter(r => r.date === dateValue);
                                            const reservedLength = base.filter(b => b.category === 'reserved').reduce((acc, cur) => acc + cur.count, 0);
                                            const newLength = base.filter(b => b.category === 'new').reduce((acc, cur) => acc + cur.count, 0);
                                            const nextLength = base.filter(b => b.category === 'next').reduce((acc, cur) => acc + cur.count, 0);
                                            const registeredLength = base.filter(b => b.category === 'registered').reduce((acc, cur) => acc + cur.count, 0);
                                            const dayEvents = eventShopList[weekIndex]?.[youbiIndex] ?? [];
                                            if (!cell.isCurrentMonth) return <td key={youbiIndex} className="cal_day is_out" />;
                                            return (
                                                <td key={youbiIndex} className="cal_day" onClick={() => modalOpen(cell.date - 1)}>
                                                    <div className="cal_day_top">
                                                        <span className={`cal_date${dayClass(youbiIndex)}${isThisMonth && cell.date === todayDate ? ' is_today' : ''}`}>{cell.date}</span>
                                                        {dayEvents.length > 4 && <span className="cal_more">ほか{dayEvents.length - 4}件</span>}
                                                    </div>
                                                    <div className="cal_events">
                                                        {dayEvents.slice(0, 4).map(e => (
                                                            <div key={e.id} className="cal_event" style={{ borderLeftColor: e.color }} title={e.title}>
                                                                {e.title}
                                                            </div>
                                                        ))}
                                                    </div>
                                                    <div className="cal_counts">
                                                        <span className="cal_count register" title="新規来場者">{reservedLength}</span>
                                                        <span className="cal_count new" title="有効新規数">{newLength}</span>
                                                        <span className="cal_count appointment" title="次アポ数">{nextLength}</span>
                                                        <span className="cal_count listed" title="管理客">{registeredLength}</span>
                                                    </div>
                                                </td>
                                            )
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    : <div className="cal_card cal_scroll" data-perf="calendar">
                        <table className="cal_list">
                            <thead>
                                <tr className="cal_list_h1">
                                    <th rowSpan={2} className="cal_list_shop">店舗名</th>
                                    {[...Array(lastDay)].map((_, i) => (
                                        <th key={i} className={`cal_list_day${dayClass((firstDay + i) % 7)}${isThisMonth && i + 1 === todayDate ? ' is_today' : ''}`}>{i + 1}</th>
                                    ))}
                                </tr>
                                <tr className="cal_list_h2">
                                    {[...Array(lastDay)].map((_, i) => (
                                        <th key={i} className={`cal_list_day${dayClass((firstDay + i) % 7)}`}>{youbi[(firstDay + i) % 7]}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {listShops.map((s, sIndex) => {
                                    const list = eventList[sIndex];
                                    const targetEvent = Array.isArray(list) ? list.filter(e => e.shop === s.shop) : [];

                                    const firstAppear: Record<number, number> = {};
                                    const thisMonthEvent: number[] = [];

                                    for (let i = 0; i < lastDay; i++) {
                                        const ev = targetEvent.find(t => t.date === i + 1);
                                        if (!ev) continue;
                                        for (const e of ev.event) {
                                            if (firstAppear[e.id] === undefined) {
                                                firstAppear[e.id] = i;
                                            }
                                            if (!thisMonthEvent.includes(e.id)) {
                                                thisMonthEvent.push(e.id);
                                            }
                                        }
                                    }

                                    return (
                                        <React.Fragment key={s.shop}>
                                        <tr>
                                            <td className="cal_list_shop">{s.shop === 'khg' ? '探客イベント' : s.shop}</td>
                                            {[...Array(lastDay)].map((_, i) => {
                                                const ev = targetEvent.find(t => t.date === i + 1);
                                                const eventsForDay = ev ? ev.event : [];
                                                return (
                                                    <td key={i} style={{ height: (thisMonthEvent.length + 1) * 28 }}
                                                        className={`cal_list_cell${dayClass((firstDay + i) % 7)}`} onClick={() => {
                                                            setListShop(s.shop);
                                                            setTargetShop(s.shop);
                                                            modalOpen(i);
                                                        }}>
                                                        {eventsForDay.map((e) => {
                                                            const top = thisMonthEvent.indexOf(e.id) * 28 + 6;
                                                            const showTitle = firstAppear[e.id] === i;
                                                            return (
                                                                <div key={e.id} className={`cal_bar${showTitle ? ' is_first' : ''}`} style={{ top }} title={e.title}>
                                                                    {showTitle ? e.title : ''}
                                                                </div>
                                                            );
                                                        })}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                        {s.shop === 'khg' && campaignRow}
                                        </React.Fragment>
                                    );
                                })}
                                {!loading && listShops.length === 0 && <tr><td className="cal_list_empty" colSpan={lastDay + 1}>店舗がありません</td></tr>}
                            </tbody>
                        </table>
                    </div>
                }
                {loading && <div className="cal_loading"><DataLoading label="データ取得中…" /></div>}
            </div>
            <Modal show={show} onHide={modalClose} size={summary ? 'lg' : 'xl'} className="cal_modal">
                <Modal.Header closeButton>
                    <Modal.Title className="cal_modal_title">{summary ? `${targetMonth.replace('/', '年')}月 反響集計` : `${targetMonth}/${String(modalDay + 1).padStart(2, '0')} のイベント`}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <style>{CALENDAR_CSS}</style>
                    {summary ? <>
                        <div className="cal_modal_note">※カレンダーに登録した人数を表示<br />※()内はPGクラウドに入力された数値</div>
                        <div className="cal_card">
                            <Table className="cal_modal_table">
                                <thead>
                                    <tr>
                                        <th>店舗</th>
                                        <th>新規来場</th>
                                        <th>有効新規</th>
                                        <th>次アポ</th>
                                        <th>管理客</th>
                                        <th>契約者数</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {shopList.filter(s => !s.shop.includes('未設定') && s.brand !== 'FH').map(s => {
                                        const base = originalResponse.filter(o => o.shop === s.shop && o.date.includes(targetMonth.replace('/', '-')));
                                        const registerLength = base.filter(b => b.category === 'reserved').reduce((acc, cur) => acc + cur.count, 0);
                                        const newLength = base.filter(b => b.category === 'new').reduce((acc, cur) => acc + cur.count, 0);
                                        const nextLength = base.filter(b => b.category === 'next').reduce((acc, cur) => acc + cur.count, 0);
                                        const registeredLength = base.filter(b => b.category === 'registered').reduce((acc, cur) => acc + cur.count, 0);
                                        const contractLength = customer.filter(c => c.shop === s.shop && c.contract.includes(targetMonth)).length;
                                        const pgReservedLength = customer.filter(c => c.shop === s.shop && c.reserve.includes(targetMonth)).length;
                                        const pgNextLength = customer.filter(c => c.shop === s.shop && c.reserve.includes(targetMonth) && c.second_reserve).length;
                                        return <tr key={s.shop}>
                                            <td className="cal_modal_shop">{s.shop === 'khg' ? '探客イベント' : s.shop}</td>
                                            <td className="cal_num">{registerLength}</td>
                                            <td className="cal_num">{newLength}<span className="cal_pg">({pgReservedLength})</span></td>
                                            <td className="cal_num">{nextLength}<span className="cal_pg">({pgNextLength})</span></td>
                                            <td className="cal_num">{registeredLength}</td>
                                            <td className="cal_num">{contractLength}</td>
                                        </tr>
                                    }
                                    )}
                                </tbody>
                            </Table>
                        </div></>
                        : <div className="cal_card">
                            <Table className="cal_modal_table">
                                <thead>
                                    <tr>
                                        <th>No</th>
                                        <th>店舗</th>
                                        <th>タイトル</th>
                                        <th>開始日</th>
                                        <th>終了日</th>
                                        <th>総新規</th>
                                        <th>有効新規</th>
                                        <th>次アポ</th>
                                        <th>管理客</th>
                                        <th className='position-relative'>詳細
                                            <div className={`event_note ${showNote ? '' : 'd-none'}`}>
                                                <div className="text-center mt-3 text-dark">イベント詳細</div>
                                                {/* ⚠️ v2.2.347 イベント内容。⚠️ 足す・消すたびにすぐ保存（saveContents） */}
                                                {showNote && (eventData.id ?? 0) > 0 && <div className="cal_note_contents">
                                                    <div className="cal_note_label">イベント内容（プレゼントなど）</div>
                                                    <TagListInput value={noteContents} onChange={(next) => void saveContents(eventData.id as number, next)}
                                                        suggestions={contentsSuggest.suggestions} label="イベント内容" placeholder="例 Amazonギフトカード20,000円分" />
                                                </div>}
                                                <textarea className='target event_textarea' defaultValue={modalNote} placeholder='イベント詳細'
                                                    onChange={(e) => {
                                                        newEventData.id === 0 ?
                                                            setNewEventData(prev => ({
                                                                ...prev,
                                                                note: e.target.value
                                                            }))
                                                            : setEventData(prev => ({
                                                                ...prev,
                                                                note: e.target.value
                                                            }));
                                                    }}
                                                    onBlur={changeEvent}></textarea>
                                                <input type="text" className='target event_url' defaultValue={modalUrl} placeholder='URL'
                                                    onChange={(e) => {
                                                        newEventData.id === 0 ?
                                                            setNewEventData(prev => ({
                                                                ...prev,
                                                                url: e.target.value
                                                            }))
                                                            : setEventData(prev => ({
                                                                ...prev,
                                                                url: e.target.value
                                                            }));
                                                    }}
                                                    onBlur={changeEvent} />
                                                {modalUrl && <div className="w-100 d-flex align-items-center justify-content-center mt-3">
                                                    <button type="button" className="rk_btn"
                                                        onClick={() => {
                                                            const url = calendar.find(c => c.id === eventData.id)?.url ?? '';
                                                            window.open(url, '_blank');
                                                        }}>リンクへ移動</button>
                                                </div>}
                                                <div className="w-100 d-flex align-items-center justify-content-center mt-3">
                                                    <button type="button" className="rk_btn rk_btn_ghost"
                                                        onClick={() => {
                                                            setModalNote('');
                                                            setModalUrl('');
                                                            setShowNote(false);
                                                        }}
                                                    >閉じる</button>
                                                </div>
                                            </div>
                                        </th>
                                        <th>変更</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {[...(targetShop ? [{ id: 0, startDate: '', endDate: '', category: '', title: '常設EV・モデル見学', flag: 1, shop: targetShop, reserved: 0, url: '', note: '' }] : []), ...(modalList[modalDay] ?? [])]?.
                                        filter(m => (listShop ? m.shop === listShop : true)).
                                        map((m, index) => {
                                            const date = `${targetMonth.replace('/', '-')}-${String(modalDay + 1).padStart(2, '0')}`;
                                            const base = response.filter(r => (index > 0 ? r.shop === m.shop : true) && r.date === date && r.event === m.title);
                                            const reservedLength = base.find(r => r.category === 'reserved') ? base.find(r => r.category === 'reserved')?.count : 0;
                                            const newLength = base.find(r => r.category === 'new') ? base.find(r => r.category === 'new')?.count : 0;
                                            const nextLength = base.find(r => r.category === 'next') ? base.find(r => r.category === 'next')?.count : 0;
                                            const registeredLength = base.find(r => r.category === 'registered') ? base.find(r => r.category === 'registered')?.count : 0;
                                            return (
                                                <tr key={m.id} className='align-middle'>
                                                    <td>{index + 1}</td>
                                                    <td>{m.shop === 'khg' ? '探客イベント' : m.shop}</td>
                                                    <td>{m.title !== '常設EV・モデル見学' ? <input type="text" className='target calendar_title' defaultValue={m.title}
                                                        onChange={(e) => setEventData(prev => ({
                                                            ...prev,
                                                            id: m.id,
                                                            title: e.target.value
                                                        }))}
                                                        onBlur={changeEvent} /> : m.title}
                                                        {/* ⚠️ v2.2.347 イベント内容（直すのは右の詳細の吹き出し） */}
                                                        <TagChips items={parseContents(m.contents)} label="イベント内容" /></td>
                                                    <td>{m.title !== '常設EV・モデル見学' ? <input type="date" className='target calendar_date' defaultValue={m.startDate}
                                                        onChange={(e) => setEventData(prev => ({
                                                            ...prev,
                                                            id: m.id,
                                                            startDate: e.target.value
                                                        }))} /> : ''}</td>
                                                    <td>{m.title !== '常設EV・モデル見学' ? <input type="date" className='target calendar_date' defaultValue={m.endDate}
                                                        onChange={(e) => setEventData(prev => ({
                                                            ...prev,
                                                            id: m.id,
                                                            endDate: e.target.value
                                                        }))}
                                                        onBlur={changeEvent} /> : ''}</td>
                                                    <td style={{ textAlign: targetShop ? 'center' : 'right' }}>
                                                        <input type="number" min="0" className='target calendar_count' defaultValue={reservedLength}
                                                            onChange={(e) => setEventData(prev => ({
                                                                ...prev,
                                                                id: m.id,
                                                                title: m.title,
                                                                reserved: Number(e.target.value),
                                                                date: date,
                                                                shop: m.shop
                                                            }))}
                                                            onBlur={changeEvent} /></td>
                                                    <td style={{ textAlign: targetShop ? 'center' : 'right' }}>
                                                        <input type="number" min="0" className='target calendar_count' defaultValue={newLength}
                                                            onChange={(e) => setEventData(prev => ({
                                                                ...prev,
                                                                id: m.id,
                                                                title: m.title,
                                                                new: Number(e.target.value),
                                                                date: date,
                                                                shop: m.shop
                                                            }))}
                                                            onBlur={changeEvent} /></td>
                                                    <td style={{ textAlign: targetShop ? 'center' : 'right' }}>
                                                        <input type="number" min="0" className='target calendar_count' defaultValue={nextLength}
                                                            onChange={(e) => setEventData(prev => ({
                                                                ...prev,
                                                                id: m.id,
                                                                title: m.title,
                                                                next: Number(e.target.value),
                                                                date: date,
                                                                shop: m.shop
                                                            }))}
                                                            onBlur={changeEvent} /></td>
                                                    <td style={{ textAlign: targetShop ? 'center' : 'right' }}>
                                                        <input type="number" min="0" className='target calendar_count' defaultValue={registeredLength}
                                                            onChange={(e) => setEventData(prev => ({
                                                                ...prev,
                                                                id: m.id,
                                                                title: m.title,
                                                                registered: Number(e.target.value),
                                                                date: date,
                                                                shop: m.shop
                                                            }))}
                                                            onBlur={changeEvent} /></td>
                                                    <td className='text-center cal_link' onClick={() => {
                                                        setEventData(prev => ({
                                                            ...prev,
                                                            id: m.id,
                                                        }));
                                                        setModalNote(m.note);
                                                        setModalUrl(m.url);
                                                        setNoteContents(parseContents(m.contents));
                                                        setShowNote(true);
                                                    }}><i className="fa-solid fa-magnifying-glass"></i>
                                                    </td>
                                                    <td className='text-center cal_link is_danger' onClick={() => deleteEvent(m.id)} >{m.title !== '常設EV・モデル見学' && <><i className="fa-solid fa-trash"></i> 削除</>}</td>
                                                </tr>
                                            )
                                        }
                                        )}
                                    {targetShop && <tr className='align-middle cal_add_row'>
                                        <td>追加</td>
                                        <td>{allShop ? '全店舗' : targetShop === 'khg' ? '探客イベント' : targetShop}</td>
                                        <td><input type="text" className='target calendar_title' value={newEventData.title}
                                            onChange={(e) => setNewEventData(prev => ({
                                                ...prev,
                                                title: e.target.value
                                            }))} /></td>
                                        <td><input type="date" className='target calendar_date' value={newEventData.startDate}
                                            onChange={(e) => setNewEventData(prev => ({
                                                ...prev,
                                                startDate: e.target.value
                                            }))} /></td>
                                        <td><input type="date" className='target calendar_date' value={newEventData.endDate}
                                            onChange={(e) => setNewEventData(prev => ({
                                                ...prev,
                                                endDate: e.target.value
                                            }))} /></td>
                                        {/* ⚠️ v2.2.347 総新規・有効新規・次アポ・管理客・詳細の欄の代わりに、イベント内容（プレゼントなど）を入れる（2026-12-04 の指示） */}
                                        <td colSpan={5}>
                                            <TagListInput value={newEventData.contents} onChange={(next) => setNewEventData(prev => ({ ...prev, contents: next }))}
                                                suggestions={contentsSuggest.suggestions} label="イベント内容" placeholder="イベント内容（例 Amazonギフトカード20,000円分）" />
                                            <div className="d-flex align-items-center mt-2">
                                                <input type="checkbox" value='' id='allShop' onChange={() => setAllShop(prev => !prev)} checked={allShop} />
                                                <label htmlFor="allShop" className='ms-2'>全店舗へ展開</label>
                                            </div>
                                        </td>
                                        <td className='text-center'><button type="button" className="rk_btn" onClick={addEvent}><i className="fa-solid fa-file-pen"></i> 保存</button></td>
                                    </tr>}
                                </tbody>
                            </Table>
                        </div>}
                    <div className="d-flex justify-content-end mt-2">
                        <button type="button" className="rk_btn rk_btn_ghost" onClick={() => modalClose()}>閉じる</button>
                    </div>
                </Modal.Body>
            </Modal>
            <InternalCampaignModal show={campaignDay !== ''} onHide={() => setCampaignDay('')} month={targetMonth} day={campaignDay}
                campaigns={campaigns} suggestions={contentsSuggest.suggestions}
                onSaved={() => { reloadMonth(); contentsSuggest.reload(); }} />
            <IceWorld shopList={shopList} editId={editId} showIceWorld={showIceWorld} setShowIceWorld={setShowIceWorld} />
        </>
    );
};

export default Company;
