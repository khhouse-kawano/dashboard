import React from 'react'
import DataLoading from '../../shared/ui/DataLoading';

/**
 * イベントカレンダーの上の操作カード（v2.2.326 で作り直した）。
 * ⚠️ 見た目は顧客DB と同じ操作カード（rk_bar・dbk_bar。selects は .target）。カレンダー専用の部品は calendarStyle.ts の cal_。
 * ⚠️ 以前は position: fixed で画面の上に貼り付けていた。いまはページの中の1枚のカード（表だけが動く）。
 * ⚠️ 全体表示のときは店舗を選べない（以前と同じ）。店舗表示のときだけ、その月の実績の合計（4色）を出す。
 */
type Shop = { brand: string, shop: string };
type Response = { id: number, shop: string, event: string, date: string, count: number, category: string, url: string, note: string };
type Props = {
    targetMonth: string,
    setTargetMonth: React.Dispatch<React.SetStateAction<string>>,
    setShow: React.Dispatch<React.SetStateAction<boolean>>,
    setSummary: React.Dispatch<React.SetStateAction<boolean>>
    setListShop: React.Dispatch<React.SetStateAction<string>>,
    setDisplay: React.Dispatch<React.SetStateAction<string>>,
    display: string,
    targetShop: string,
    setTargetShop: React.Dispatch<React.SetStateAction<string>>,
    shopList: Shop[],
    response: Response[],
    /** その月を読み込んでいる途中 */
    loading: boolean,
};

const today = new Date();
const year = today.getFullYear();
const month = today.getMonth() + 1;

/** 実績の4区分（⚠️ 色は calendarStyle.ts の cal_dot。以前の色のまま） */
const COUNTS = [
    { key: 'reserved', label: '新規来場者', className: 'register' },
    { key: 'new', label: '有効新規数', className: 'new' },
    { key: 'next', label: '次アポ数', className: 'appointment' },
    { key: 'registered', label: '管理客', className: 'listed' },
];

const CalendarHeader = ({ targetMonth, setTargetMonth, setShow, setSummary, setListShop, setDisplay, display, targetShop, setTargetShop, shopList, response, loading }: Props) => {
    const moveMonth = (diff: number) => {
        const [y, m] = targetMonth.split('/').map(Number);
        const next = new Date(y, m - 1 + diff, 1);
        setTargetMonth(`${next.getFullYear()}/${String(next.getMonth() + 1).padStart(2, '0')}`);
    };
    const changeDisplay = (value: string) => {
        if (value === display) return;
        setListShop('');
        setDisplay(value);
    };
    return (
        <div className="rk_bar dbk_bar">
            <button type="button" className="rk_btn rk_btn_ghost m-1" onClick={() => moveMonth(-1)} aria-label="前の月">
                <i className="fa-solid fa-chevron-left" aria-hidden="true" />前の月
            </button>
            <div className="cal_month">{targetMonth.replace('/', '年')}月</div>
            <button type="button" className="rk_btn rk_btn_ghost m-1" onClick={() => moveMonth(1)} aria-label="次の月">
                次の月<i className="fa-solid fa-chevron-right" aria-hidden="true" />
            </button>
            <button type="button" className="rk_btn rk_btn_ghost m-1" onClick={() => setTargetMonth(`${year}/${String(month).padStart(2, '0')}`)}>今月</button>
            <div className="cal_seg" role="group" aria-label="表示">
                <button type="button" className={display === 'list' ? 'is_on' : ''} onClick={() => changeDisplay('list')}>全体表示</button>
                <button type="button" className={display === 'shop' ? 'is_on' : ''} onClick={() => changeDisplay('shop')}>店舗表示</button>
            </div>
            <div className="m-1">
                <select className='target' aria-label="店舗" value={display === 'list' ? '' : targetShop}
                    onChange={(e) => setTargetShop(e.target.value)} disabled={display === 'list'}>
                    <option value="">店舗を選択</option>
                    <option value="iceWorld">アイスワールド</option>
                    {shopList.map((shop) => <option value={shop.shop} key={shop.shop}>{shop.shop === 'khg' ? '探客イベント' : shop.shop}</option>)}
                </select>
            </div>
            <button type="button" className="rk_btn m-1" onClick={() => {
                setShow(true);
                setSummary(true);
            }}>反響集計</button>
            {loading && <DataLoading label="データ取得中…" />}
            {display === 'shop' && <div className="cal_kpis">
                {COUNTS.map(c => (
                    <span key={c.key} className="cal_kpi">
                        <span className={`cal_dot ${c.className}`} aria-hidden="true" />{c.label}
                        <b>{response.filter(r => r.category === c.key).reduce((acc, cur) => acc + cur.count, 0)}</b>名
                    </span>
                ))}
            </div>}
        </div>
    )
}

export default CalendarHeader
