import React from 'react'
import Modal from 'react-bootstrap/Modal';
import { parseRemarks } from './inquiryDetail';

type Survey = { id: number, sync: number, brand: string, dateStr: string, name: string, considerationStart: string, desiredMoveIn: string, visitedCompanies: string, reasonForConsidering: string, reasonOther: string, futurePlan: string, futureOther: string, desiredSize: string, desiredLayout: string, priorityItem: string, expectedResidents: string, totalBudget: string, monthlyRepayment: string, annualIncome: string, yearsOfService: string, otherIncomePerson: string, otherAnnualIncome: string, ownFunds: string, otherLoans: string, thingsToDo: string, thingsToDoOther: string, housingType: string, housingTypeOther: string, landArea: string, referrerName: string, emailAddress: string, campaign: string };

/** 「詳細」で開く中身（v2.2.316）。survey・remarks は出すものだけ渡す */
export type InquiryDetail = {
    name: string,
    date: string,
    medium: string,
    survey?: Survey,
    remarks?: string,
    /** ALLGRIT の事前アンケート（v2.2.318。remarks から splitAllgritSurvey で分けた「見出し：値」の行） */
    allgritSurvey?: string
};

type Props = {
    detail: InquiryDetail | null,
    onClose: () => void
};

/** 事前アンケートの項目（⚠️ 並びと見出しは v2.2.315 までの「アンケート詳細」と同じ） */
const SURVEY_FIELDS: ReadonlyArray<readonly [label: string, key: keyof Survey]> = [
    ['受信日', 'dateStr'],
    ['顧客名', 'name'],
    ['ブランド', 'brand'],
    ['反響経路', 'campaign'],
    ['検討時期', 'considerationStart'],
    ['入居希望時期', 'desiredMoveIn'],
    ['住宅会社訪問数', 'visitedCompanies'],
    ['新築検討理由', 'reasonForConsidering'],
    ['その他の検討理由', 'reasonOther'],
    ['今後の行動予定', 'futurePlan'],
    ['その他の行動予定', 'futureOther'],
    ['希望の広さ', 'desiredSize'],
    ['希望の間取り', 'desiredLayout'],
    ['重視項目', 'priorityItem'],
    ['入居予定人数', 'expectedResidents'],
    ['総予算', 'totalBudget'],
    ['返済額', 'monthlyRepayment'],
    ['前年度の年収', 'annualIncome'],
    ['勤続年数', 'yearsOfService'],
    ['年収がある方', 'otherIncomePerson'],
    ['年収がある方の年収', 'otherAnnualIncome'],
    ['自己資金の支払予定', 'ownFunds'],
    ['その他ローン', 'otherLoans'],
    ['当日したいこと', 'thingsToDo'],
    ['その他当日したいこと', 'thingsToDoOther'],
    ['新居の希望', 'housingType'],
    ['その他の希望', 'housingTypeOther'],
    ['希望の土地エリア', 'landArea'],
    ['紹介者様', 'referrerName'],
    ['メールアドレス', 'emailAddress'],
];

/** 見出しと値の表。⚠️ 空の値は出さない */
const DetailTable = ({ rows }: { rows: { label: string, value: string }[] }) => (
    <div className="om_table_wrap">
        <table className="om_table">
            <tbody>
                {rows.map((r, i) => (
                    <tr key={`${i}-${r.label}`}>
                        <th className="om_th">{r.label}</th>
                        <td className="om_td">{r.value}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);

/**
 * 反響一覧（注文）の「詳細」（v2.2.316。⚠️ v2.2.315 までは事前アンケートだけの「アンケート詳細」）。
 * - 事前アンケート … ポータル以外の反響で、アンケートの回答があるとき。
 *                    v2.2.318 から ALLGRIT の反響で、ALLGRIT の事前アンケートのメールが届いたとき（allgritSurvey）も
 * - 反響内容       … remarks（「見出し：値」の行。② が作る）
 * ⚠️ どちらを出すかは ListOrder.tsx の rowDetail が決める。
 */
const OrderModal = ({ detail, onClose }: Props) => {
    const surveyRows = detail?.survey
        ? SURVEY_FIELDS
            .map(([label, key]) => ({ label, value: String(detail.survey?.[key] ?? '').trim() }))
            .filter(r => r.value !== '')
        : parseRemarks(detail?.allgritSurvey);
    const remarksRows = parseRemarks(detail?.remarks);

    return (
        <Modal show={detail !== null} onHide={onClose} size='lg' scrollable className="om_modal">
            {/* ⚠️ このコンポーネント専用（om_ で始まるクラス）。色・角丸は GoogleReview.tsx にそろえる */}
            <style>{`
                .om_modal .modal-content { border: 0; border-radius: 14px; overflow: hidden; }
                .om_modal .modal-header { background: #fff; border-bottom: 1px solid #e5e7eb; padding: 14px 18px; }
                .om_modal .modal-body { background: #f6f7f9; padding: 14px 18px 18px; color: #1f2937; }
                .om_title { font-weight: 700; font-size: 15px; letter-spacing: .02em; }
                .om_sub { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-top: 4px; font-size: 12px; color: #6b7280; }
                .om_chip { background: #eff6ff; color: #1d4ed8; border-radius: 999px; padding: 1px 10px; font-size: 11px; font-weight: 700; }
                .om_section + .om_section { margin-top: 16px; }
                .om_section_head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
                .om_section_title { font-weight: 700; font-size: 13px; }
                .om_count { font-size: 11px; color: #6b7280; }
                .om_icon { width: 24px; height: 24px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; }
                .om_icon_survey { background: #ecfdf5; color: #059669; }
                .om_icon_remarks { background: #eff6ff; color: #2563eb; }
                .om_table_wrap { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden; }
                .om_table { width: 100%; border-collapse: collapse; font-size: 12px; }
                .om_table tr + tr > * { border-top: 1px solid #eef0f3; }
                .om_th { width: 34%; background: #f8fafc; color: #4b5563; font-weight: 700; font-size: 11px; padding: 8px 12px; vertical-align: top; }
                .om_td { padding: 8px 12px; white-space: pre-wrap; word-break: break-word; }
                .om_empty { background: #fff; border: 1px dashed #d1d5db; border-radius: 10px; padding: 14px; font-size: 12px; color: #6b7280; text-align: center; }
            `}</style>
            <Modal.Header closeButton>
                <div>
                    <div className="om_title">詳細</div>
                    <div className="om_sub">
                        <span>{detail?.name ?? ''}</span>
                        {detail?.date ? <span>反響日 {detail.date}</span> : null}
                        {detail?.medium ? <span className="om_chip">{detail.medium}</span> : null}
                    </div>
                </div>
            </Modal.Header>
            <Modal.Body>
                {surveyRows.length > 0 && (
                    <section className="om_section">
                        <div className="om_section_head">
                            <span className="om_icon om_icon_survey"><i className="fa-solid fa-clipboard-list" /></span>
                            <span className="om_section_title">事前アンケート</span>
                            <span className="om_count">{surveyRows.length}項目</span>
                        </div>
                        <DetailTable rows={surveyRows} />
                    </section>
                )}
                <section className="om_section">
                    <div className="om_section_head">
                        <span className="om_icon om_icon_remarks"><i className="fa-solid fa-envelope-open-text" /></span>
                        <span className="om_section_title">反響内容</span>
                        {remarksRows.length > 0 && <span className="om_count">{remarksRows.length}項目</span>}
                    </div>
                    {remarksRows.length > 0
                        ? <DetailTable rows={remarksRows} />
                        : <div className="om_empty">反響内容は登録されていません</div>}
                </section>
            </Modal.Body>
        </Modal>
    )
}

export default OrderModal
