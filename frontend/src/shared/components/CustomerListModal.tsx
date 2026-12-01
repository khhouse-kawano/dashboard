import React, { useEffect, useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import Table from 'react-bootstrap/Table';
import { CustomerName, isDelete } from '../../utils/deletedCustomer';

/**
 * 歩留まりの数字を押したときの「案件詳細」（v2.2.320。rank/RankOrder.tsx のモーダルを共通にした）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 列・20件ずつの切り替え・削除済み顧客の扱い・王冠の印は RankOrder.tsx の以前のモーダルと同じ。
 * ⚠️ 編集画面（InformationEdit）と商談ステップ（InterviewLog）は使う側に置き、onEdit・onInterview で開く。
 * ⚠️ rankEdit を渡すと、ランク・見込み月をその場で直せる（RankOrder）。渡さなければ文字で出すだけ（キャンペーンサマリー）。
 * ⚠️ 20件ずつのページは、開いたとき（show が true になったとき）だけ先頭に戻す（ランクを直して一覧が入れ替わっても戻さない）。
 * ─────────────────────────────────────────────
 */
export type ModalCustomer = {
    id: string;
    customer: string;
    shop: string;
    /** 担当営業。⚠️ RankOrder は [今の担当, 前の担当] の配列で渡す。文字なら prev_staff を前の担当とみなす */
    staff: string | string[];
    prev_staff?: string;
    rank: string;
    rank_period: string;
    status: string;
    register: string;
    interview: string;
    contract: string;
};

export type RankEdit = {
    /** 見込み月の選択肢（RankOrder は対象の月から3か月） */
    months: string[];
    /** 見込み月が空の顧客に出す月 */
    defaultMonth: string;
    /** 直したとき。⚠️ 直さなかったほうは空で渡す（② は空でない値だけ保存する） */
    onChange: (id: string, rank: string, period: string) => void;
};

type Props = {
    show: boolean;
    customers: ModalCustomer[];
    /** 読み込み中（⚠️ show が true で customers がまだ空のとき） */
    loading?: boolean;
    /** 読めなかったときの文 */
    error?: string;
    onClose: () => void;
    onEdit: (id: string) => void;
    onInterview: (id: string) => void;
    rankEdit?: RankEdit;
};

const RANKS = ['Sランク', 'Aランク', 'Bランク', 'Cランク', 'Dランク', 'Eランク'];
const PAGE = 20;

const dateFormate = (value: string) => (value ?? '').replace(/-/g, '/');

const staffOf = (item: ModalCustomer): [string, string] =>
    Array.isArray(item.staff) ? [item.staff[0] ?? '', item.staff[1] ?? ''] : [item.staff ?? '', item.prev_staff ?? ''];

const CustomerListModal = ({ show, customers, loading = false, error = '', onClose, onEdit, onInterview, rankEdit }: Props) => {
    const [page, setPage] = useState(PAGE);
    useEffect(() => { if (show) setPage(PAGE); }, [show]);

    return (
        <Modal show={show} onHide={onClose} size='xl'>
            <Modal.Header closeButton>
                <Modal.Title style={{ fontSize: '15px' }}>案件詳細</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {error !== ''
                    ? <div className="text-danger" style={{ fontSize: '12px' }}>{error}</div>
                    : customers.length === 0
                        ? <div className="text-center mt-1 w-100">
                            {loading ? <><i className='fa-solid fa-arrows-rotate sticky-column pointer spinning me-1'></i>Loading...</> : '該当するお客様はいません'}
                        </div>
                        :
                        <>
                            {rankEdit && <div style={{ fontSize: '10px', fontWeight: '500' }} className='text-danger mb-2'>※「見込み月」には契約見込みの月を選択する。</div>}
                            <Table bordered striped style={{ fontSize: '11px' }} className='align-middle'>
                                <tbody>
                                    <tr>
                                        <td>No</td>
                                        <td>店舗</td>
                                        <td>担当営業(前担当)</td>
                                        <td>お客様名</td>
                                        <td>ランク</td>
                                        <td>見込み月</td>
                                        <td>反響日</td>
                                        <td>初回来場日</td>
                                        <td>契約日</td>
                                        <td>商談ステップ</td>
                                    </tr>
                                    {customers.slice(page - PAGE, page).map((item, index) => {
                                        const [currentStaff, prev] = staffOf(item);
                                        return <tr key={item.id || index}>
                                            <td>{page - PAGE + index + 1}</td>
                                            <td>{item.shop}</td>
                                            <td>{currentStaff}{prev ? `(${prev})` : ''}</td>
                                            <td>
                                                {/* v2.2.229: 削除済みの顧客は「削除済み顧客」で押せない */}
                                                <CustomerName row={item} onClick={() => onEdit(item.id)} style={{ display: 'inline-block' }}>
                                                    {item.status === '契約済み' && <i className="fa-solid fa-crown pe-1"></i>}{item.customer}
                                                </CustomerName>
                                            </td>
                                            <td>
                                                {rankEdit
                                                    ? <select className='target' style={{ width: '80px' }} value={item.rank}
                                                        onChange={(e) => rankEdit.onChange(item.id, e.target.value, '')}>
                                                        <option value=''>未設定</option>
                                                        {RANKS.map(rank => <option value={rank} key={rank}>{rank}</option>)}
                                                    </select>
                                                    : (item.rank || '未設定')}
                                            </td>
                                            <td>
                                                {rankEdit
                                                    ? <select className='target' style={{ width: '80px' }} value={item.rank_period || rankEdit.defaultMonth}
                                                        onChange={(e) => rankEdit.onChange(item.id, '', e.target.value)}>
                                                        {rankEdit.months.map(period => <option value={period} key={period}>{period}</option>)}
                                                    </select>
                                                    : (item.rank_period || '-')}
                                            </td>
                                            <td>{dateFormate(item.register)}</td>
                                            <td>{dateFormate(item.interview)}</td>
                                            <td>{dateFormate(item.contract)}</td>
                                            <td>{isDelete(item)
                                                ? <div className="text-secondary text-center">-</div>
                                                : <div className="bg-danger text-white rounded text-center px-3 py-1 mx-auto" style={{ width: 'fit-content', cursor: 'pointer' }}
                                                    onClick={() => onInterview(item.id)}>表示</div>}</td>
                                        </tr>
                                    })}
                                </tbody>
                            </Table>
                            <div className="d-flex justify-content-around" style={{ fontSize: '12px' }}>
                                <div className="text-primary" style={{ cursor: 'pointer' }}
                                    onClick={() => setPage(page - PAGE)}>{(customers.length > PAGE && page > PAGE) && '前の20件'}</div>
                                <div className="text-primary" style={{ cursor: 'pointer' }}
                                    onClick={() => setPage(page + PAGE)}>{(customers.length > PAGE && customers.length > page) && '次の20件'}</div>
                            </div>
                        </>}
            </Modal.Body>
        </Modal>
    );
};

export default CustomerListModal;
