import React, { useEffect, useState, useContext, useRef, useMemo } from 'react';
import Modal from 'react-bootstrap/Modal';
import OverlayTrigger from 'react-bootstrap/OverlayTrigger';
import Tooltip from 'react-bootstrap/Tooltip';
import Table from "react-bootstrap/Table";
import { databaseList } from '../../utils/databaseList';
import FamilyInfo from '../FamilyInfo';
import { generateULID } from '../../utils/createULID';
import AuthContext from '../../context/AuthContext';
import { labelStyle, collapsedMask, openOnClickCapture } from '../../utils/informationUtils';
import { kpiColumnFor } from '../../utils/interviewKpi';
import { buttonStyle } from '../../utils/informationUtils';
import { valueStyle } from '../../utils/informationUtils';
import { inputStyle } from '../../utils/informationUtils';
import { selectStyle } from '../../utils/informationUtils';
import { requiredStyle } from '../../utils/informationUtils';
import { safeFormate, isPropertyName } from '../../utils/informationUtils';
import { competitorsStyle } from '../../utils/informationUtils';
import TableInput from './TableInput';
import LineIdRow from './LineIdRow';
import TableSelect from './TableSelect';
import TableInterview from './TableInterview';
import TableCall from './TableCall';
import TableStatus from './TableStatus';
import TableMedium from './TableMedium';
import TableAwareness from './TableAwareness';
import { awarenessOptionsFromMaster } from '../../shared/awarenessMedia';
import TableCompetitor from './TableCompetitor';
import TableCompetitorPdf from './TableCompetitorPdf';
import CustomerPageviews from './CustomerPageviews';
import { calculateAge } from '../../utils/informationUtils';
import { dateFormate } from '../../utils/informationUtils';
import { useIsSp } from '../../utils/isSp';
import apiClient from '../../utils/apiClient';
import { confirmPrivacyErase, postPrivacyErase } from '../../utils/privacyErase';
import { uploadCompetitorPdf } from '../../utils/competitorPdfUpload';
import type { CompetitorPdfItem } from '../../utils/competitorPdfUpload';

type Staff = { name: string; shop: string; category: number, section: string };
type Customer = Record<string, string>;
type Medium = { id: number; medium: string, list_medium: number };
type InterviewLog = {
    id: string,
    shop: string,
    name: string,
    interview_log: InterviewAction[],
    add: Boolean
};
type InterviewAction = {
    day: string;
    action: string;
    note: string;
    staff: string;
};
type CallAction = {
    day: string;
    time: string;
    action: string;
    note: string;
    staff: string;
    status: string
};
type CallLog = {
    id: string;
    shop: string;
    staff: string;
    name: string;
    status: string;
    reserved_status: string;
    call_log: CallAction[];
    add: Boolean;
};
type Shop = {
    shop: string,
    section: string
};
type Expand = {
    interview: boolean,
    call: boolean,
    remarks: boolean,
    reason: boolean,
    trigger: boolean,
    history: boolean
};

type Props = {
    id: string,
    token: string,
    onClose: () => void,
    authority: string
};

type Maker = {
    label: string,
    letter: string
};

const idMapping = (text: string) => {
    const targetId = databaseList.find(d => d.value === text)?.id ?? '';
    return targetId;
};

const actionMap = {
    '接触（通話・返信）': 'step_migration_item_01J82Z5F1990Y4G2TZ6XSCRX3Z',
    '初回面談': 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7',
    // '物件案内': 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG',
    // ⚠️ v2.2.175 追加。⚠️ この列だけ「一番新しい日付」が入る（utils/interviewKpi.ts の LATEST_COLUMNS）
    '次回アクション日': 'next_action_date',
    '2回目以降面談': 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA',
    // '次回アクション': 'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22',
    // '事前取得（現金確認含む）': 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV',
    // 'ローン事前承認済み': 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR',
    '申し込み': 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG',
    '自社契約': 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW',
    '仲介契約': 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0',
};

const OverlayTriggerComponent = ({ label, desc }) => {
    return (
        <OverlayTrigger placement="top" overlay={<Tooltip id="tooltip-top" style={{
            fontSize: "12px",
            "--bs-tooltip-bg": "#4a90e2",
            "--bs-tooltip-color": "#ffffff"
        } as React.CSSProperties}>{desc}</Tooltip>}>
            <span style={{ textDecoration: 'underline dotted', cursor: 'pointer', color: '#4a90e2' }}>{label}<i className="fa-regular fa-circle-question"></i></span>
        </OverlayTrigger>)
};

const InformationEditKaeru = ({ id, token, onClose, authority }: Props) => {
    const { userName } = useContext(AuthContext);
    const { category } = useContext(AuthContext);
    const [shopArray, setShopArray] = useState<Shop[]>([]);
    const [information, setInformation] = useState<Customer>({});
    const [staffArray, setStaffArray] = useState<Staff[]>([]);
    const [mediumArray, setMediumArray] = useState<Medium[]>([]);
    /** v2.2.325 反響媒体の選択肢（last_click_medium）。⚠️ 空なら TableMedium は mediumArray で作る */
    const [lastClickOptions, setLastClickOptions] = useState<string[]>([]);
    /** v2.2.325 認知媒体の選択肢（媒体マスタ medium_kaeru から） */
    const awarenessOptions = useMemo(() => awarenessOptionsFromMaster(mediumArray), [mediumArray]);
    const [interviewLog, setInterviewLog] = useState<InterviewLog>({
        id: '',
        shop: '',
        name: '',
        interview_log: [],
        add: false
    });
    const [interview, setInterview] = useState<InterviewAction>({
        day: '',
        action: '',
        note: '',
        staff: ''
    });
    const [call, setCall] = useState({
        status: '',
        day: '',
        time: '',
        action: '',
        note: '',
        staff: '',
    });
    const [callLog, setCallLog] = useState<CallLog>({
        id: '',
        shop: '',
        staff: '',
        name: '',
        status: '',
        reserved_status: '',
        call_log: [],
        add: false
    });
    const [interviewer, setInterviewer] = useState('');
    const [familyModalShow, setFamilyMShow] = useState(false);
    const [sending, setSending] = useState(true);
    const [expand, setExpand] = useState<Expand>({
        interview: false,
        call: false,
        remarks: false,
        reason: false,
        trigger: false,
        history: false
    });
    const propertyRef = useRef<HTMLInputElement>(null);

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const today = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const thisMonth = `${year}-${String(month).padStart(2, '0')}`;
    const thisYear = now.getMonth() <= 4 ? year : year + 1;
    const [competitorsInput, setCompetitorsInput] = useState('');
    const [originalMakerList, setOriginalMakerList] = useState<Maker[]>([]);
    const [makerList, setMakerList] = useState<Maker[]>([]);
    const [propertyInput, setPropertyInput] = useState('');
    const [originalPropertyList, setOriginalPropertyList] = useState<string[]>([]);
    const competitorsRef = useRef<HTMLInputElement>(null);
    const isSp = useIsSp();

    const safeParse = (data: any) => {
        if (typeof data !== 'string' || data.trim() === '') return data ?? [];
        try {
            return JSON.parse(data);
        } catch (e) {
            console.error("JSONの解析に失敗しました。不正なデータです:", data);
            return [];
        }
    };

    const [showDetail, setShowDetail] = useState('');
    const [introductoryList, setIntroductoryList] = useState<string[]>([]);
    const [eventList, setEventList] = useState<Record<string, string>[]>([]);
    const [showLostReason, setShowLostReason] = useState(false);
    const [competitorPdfFile, setCompetitorPdfFile] = useState<CompetitorPdfItem[]>([]);

    useEffect(() => {
        if (!id) return;

        setInterviewer(userName);


        if (id === 'new') {
            setInformation({
                step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99: today,
                id: generateULID()
            });
            /**
             * ⚠️⚠️ **新規顧客でも架電記録・商談ステップを必ず空にすること。**
             *   下の fetchData は `if (id !== 'new')` の中でしか
             *   `setCallLog` / `setInterviewLog` を呼ばない。
             *   ここで空にしないと**前に開いていた顧客の履歴が残ったまま**になり、
             *   保存時に ID だけ差し替わって
             *   **他人の架電履歴が新しい顧客の行に書き込まれる。**
             */
            setCallLog({
                id: '',
                shop: '',
                staff: '',
                name: '',
                status: '',
                reserved_status: '',
                call_log: [],
                add: false
            });
            setInterviewLog({
                id: '',
                shop: '',
                name: '',
                interview_log: [],
                add: false
            });
            setSending(false);
        }

        const fetchData = async () => {
            try {
                const response = await apiClient.post("", { request: "information", category, id });
                // v2.2.229: 個人情報削除で削除済みの顧客は ② が中身を返さない（deleted: true）。空の入力欄のまま保存されないよう閉じる
                if (response.data.deleted) {
                    alert('この顧客は個人情報を削除済みのため開けません。');
                    modalClose();
                    return;
                }

                setShopArray(response.data.shop);
                setStaffArray(response.data.staff.filter(s => s.category === 1 && Number(s.period) === thisYear));
                setMediumArray(response.data.medium.map(m => ({ ...m, list_medium: 1 })));
                setLastClickOptions(Array.isArray(response.data.last_click_medium) ? response.data.last_click_medium : []);
                // ⚠️ v2.2.314: 物件名が無い物件は候補に入れない（InformationEditResale.tsx と同じ。NULL だと絞り込みで画面が落ちる）
                setOriginalPropertyList(response.data.property.filter(p => p.store_name === '株式会社　国分ハウジング不動産　本店').map(p => p.property_name).filter(isPropertyName));
                setIntroductoryList(response.data.introductory.map(i => i.name));
                setOriginalMakerList(response.data.maker);
                setIntroductoryList(response.data.introductory.map(i => i.name));
                if (id !== 'new') {
                    setInformation(response.data.customer);

                    const callResData = {
                        id: response.data.call.id ?? response.data.customer.id,
                        shop: response.data.call.shop ?? response.data.customer.in_charge_store,
                        staff: userName,
                        name: response.data.call.name ?? response.data.customer.customer_contacts_name,
                        status: response.data.call.status ?? '',
                        reserved_status: response.data.call.reserved_status ?? '',
                        call_log: safeParse(response.data.call.call_log),
                        add: false
                    };
                    setCallLog(callResData);

                    const interviewResData: InterviewLog = {
                        id: response.data.interview.id ?? response.data.customer.id,
                        shop: response.data.interview.shop ?? response.data.customer.in_charge_store,
                        name: response.data.interview.name ?? response.data.customer.customer_contacts_name,
                        interview_log: typeof response.data.interview.interview_log === 'string' && response.data.interview.interview_log.trim() !== ''
                            ? JSON.parse(response.data.interview.interview_log)
                            : response.data.interview.interview_log ?? [],
                        add: false
                    };
                    setInterviewLog(interviewResData);
                    /**
                     * ⚠️⚠️ **2026-09-21 に competitor_pdf を「1ファイル1行」へ作り替えた。**
                     *   ⚠️ 以前は1行の `pdf_path`（JSON配列）を safeParse していた。
                     *   ⚠️ ⚠️ **いまは行の配列がそのまま来る。**
                     *   ⚠️ `file` は画面用の項目なので必ず null を入れる
                     *     （⚠️ 入れないと「新規アップロード」と誤判定される）。
                     */
                    setCompetitorPdfFile((response.data.pdf ?? []).map((p: any) => ({
                        name: p.name ?? '',
                        file: null,
                        path: p.path ?? '',
                        staff: p.staff ?? '',
                        company: p.company ?? '',
                        category: p.category ?? '',
                    })));
                }
            } catch (error) {
                console.error("データの取得に失敗しました", error);
            } finally {
                setSending(true);
            }

        };

        fetchData();
    }, [id]);

    const modalClose = () => onClose();

    const familyModalClose = () => {
        setFamilyMShow(false);
    };

    useEffect(() => {
        const filtered = originalMakerList.filter(o => o.letter.includes(competitorsInput) || o.label.includes(competitorsInput));
        setMakerList(filtered);
    }, [originalMakerList, competitorsInput]);

    const handleSave = async () => {
        const requiredList = ['customer_contacts_name', 'in_charge_store', 'in_charge_user'];

        if (!information.status) information.status = '見込み';
        if (!information.step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99 && id === 'new') information.step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99 = today;
        for (const key of requiredList) {
            if (!information[key]) {
                const targetLabel = databaseList.find(d => d.id === key)?.value;
                alert(`必須項目が未入力です:${targetLabel}`)
                return;
            }
        }

        setSending(false);

        let updatedMasterData: any = {};

        // 面談記録の保存
        let updatedInterviewData;

        const isAddInterview = interview.day && interview.action;

        if (isAddInterview) {
            /**
             * ⚠️⚠️ **`baseAction()` を通してから actionMap を引くこと**（2026-09-21 の修正）。
             *   ⚠️ 自社契約・仲介契約・売買契約は TableInterview.tsx が
             *     ⚠️ **`自社契約,物件名` という値**を option に出す。
             *   ⚠️ 素の文字列で引くと `undefined` になり、
             *     ⚠️ **`information['undefined']` に日付が入って KPI 列が空のまま**になる。
             *     ⚠️ `interview_sheet` には残るので「登録できた」ように見える。
             *   ⚠️ 判定は utils/interviewKpi.ts の `kpiColumnFor()` に集約してある。
             *
             * ⚠️ 対応表に無いアクションでは `undefined` が返る。
             *   ⚠️ **その場合は KPI 列に触らない。** 従来は 'undefined' という列名で書いていた。
             */
            const key = kpiColumnFor(actionMap, interview.action);
            if (key !== undefined) information[key] = interview.day;
            updatedMasterData = key === undefined
                ? information
                : { ...information, [key]: interview.day };
            const newInterviewLog = {
                ...interviewLog,
                id: information.id,
                name: information.customer_contacts_name,
                shop: information.in_charge_store,
                interview_log: [
                    ...interviewLog.interview_log,
                    { day: interview.day, action: interview.action, note: interview.note }
                ]
            };
            updatedInterviewData = newInterviewLog;
        } else {
            updatedInterviewData = {
                ...interviewLog,
                id: information.id,
                name: information.customer_contacts_name,
                shop: information.in_charge_store,
            };
            updatedMasterData = information;
        }

        if (isAddInterview || interviewLog.add) {
            try {
                await apiClient.post("", { ...updatedInterviewData, request: 'information', roll: 'update_interview_log', category: 'common' });
            } catch (error) {
                console.error("データ取得エラー:", error);
            }
        }

        // 架電記録の保存
        let updatedCallData;
        let calendarAdd;
        let callLength;
        const isAddCallLog = call.day && call.action;
        const currentCallLogArray = Array.isArray(callLog?.call_log)
            ? callLog.call_log
            : (typeof callLog?.call_log === 'string' && (callLog.call_log as string).trim() !== ''
                ? JSON.parse(callLog.call_log as string)
                : []);

        if (isAddCallLog) {
            const newCallLog = {
                ...callLog,
                call_log: [
                    ...currentCallLogArray,
                    { day: call.day, time: call.time ?? '', action: call.action, note: call.note ?? '', staff: interviewer ?? '' }
                ]
            };
            updatedCallData = {
                ...newCallLog,
                id: information.id,
                name: information.customer_contacts_name,
                shop: information.in_charge_store,
                staff: information.in_charge_user,
            };
            calendarAdd = true;
            callLength = newCallLog.call_log.filter(c => c.action === '通電' || c.action === '未通電').length;
        } else {
            updatedCallData = {
                ...callLog,
                id: information.id,
                name: information.customer_contacts_name,
                shop: information.in_charge_store,
                staff: information.in_charge_user,
            };
            calendarAdd = callLog.add;
            callLength = currentCallLogArray.filter((c: any) => c.action === '通電' || c.action === '未通電').length;
        }

        if (callLog.status || isAddCallLog || callLog.add) {
            try {
                await apiClient.post("", { ...updatedCallData, request: 'information', roll: 'update_call_log', category: 'common' });
            } catch (error) {
                console.error("データ取得エラー:", error);
            }
        }

        console.log("送信するマスタデータ:", updatedMasterData);

        // ⚠️⚠️ **保存を2リクエストに分けている。**
        //
        //   ① 顧客情報（master_data）… JSON でゲートウェイへ → ② の Express が処理
        //   ② 競合PDF                … multipart で ① へ直接
        //
        //   PDF の実体は ① の uploads/competitors/ に置き、① の URL で配信して
        //   いる。② から ① のファイルシステムへは書けない。
        //   また multipart は core/express_proxy.php が転送しない設計である。
        //
        // ⚠️ **顧客情報を先に送る。** 新規顧客のときに master_data の行が
        //   無い状態で PDF だけ登録されるのを避けるため。
        //
        // ⚠️⚠️ 顧客情報の保存が失敗したら**利用者に見せて中断する。**
        //   以前は catch で console.error に流していたため、保存できていない
        //   のに閉じてしまい、面談で聞き取った内容が消えていた。
        //   ② が落ちている間はゲートウェイが 502 を返す（フォールバック禁止の
        //   仕組み。core/express_proxy.php の expressProxyExclusive を参照）。
        try {
            await apiClient.post("", {
                ...updatedMasterData,
                request: 'information',
                roll: 'customer_info',
                call_log: callLength,
                category,
            });
        } catch (error) {
            console.error("データ保存エラー:", error);
            alert('顧客情報の保存に失敗しました。\n通信状態を確認して、もう一度保存してください。');
            // ⚠️ 保存ボタンを押せる状態に戻す。戻さないと閉じるしかなくなる
            setSending(true);
            return;
        }

        try {
            await uploadCompetitorPdf(information.id, competitorPdfFile, token);
        } catch (error) {
            // ⚠️ PDF の失敗では中断しない。顧客情報は保存済みである。
            //   ただし黙って捨てず、何が保存できていないかを伝える。
            console.error("競合PDFの保存エラー:", error);
            alert('顧客情報は保存しました。\nただし競合資料(PDF)の保存に失敗しました。\nPDFのみ、もう一度添付して保存してください。');
        }

        const logJson = JSON.stringify(information);

        const logData = {
            id: information.id,
            customer: information.customer_contacts_name,
            staff: userName,
            log: logJson,
        };

        try {
            await apiClient.post("", { ...logData, request: 'information', category: 'common', roll: 'log' });
        } catch (err) {
            console.error("データ取得エラー:", err);
        }

        //以下インサイドセールス連携
        // const callLogs = updatedCallData.call_log;
        // const hasCallLog = callLogs && callLogs.length > 0;
        // const lastLog = hasCallLog ? callLogs[callLogs.length - 1] : null;

        // if (brand === 'insideSales' && calendarAdd && lastLog && lastLog.time) {
        //     const pad = (num: number): string => String(num).padStart(2, '0');

        //     const parseDateAndTime = (dateStr: string, timeStr: string): Date => {
        //         const [year, month, day] = dateStr.split('-').map(Number);
        //         const [hours, minutes] = timeStr.split(':').map(Number);
        //         return new Date(year, month - 1, day, hours, minutes, 0);
        //     };

        //     const formatLocalISO = (d: Date): string => {
        //         const year = d.getFullYear();
        //         const month = pad(d.getMonth() + 1);
        //         const day = pad(d.getDate());
        //         const hours = pad(d.getHours());
        //         const minutes = pad(d.getMinutes());
        //         const seconds = pad(d.getSeconds());
        //         return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
        //     };

        //     const lastLog = updatedCallData.call_log[updatedCallData.call_log.length - 1];
        //     const startDate = parseDateAndTime(lastLog.day, lastLog.time);
        //     const endDate = new Date(startDate.getTime() + 10 * 60000); // 10分後

        //     const data = {
        //         name: callLog.name,
        //         detail: `${lastLog.action}\n${lastLog.note}`,
        //         startTime: formatLocalISO(startDate),
        //         endTime: formatLocalISO(endDate)
        //     };

        //     const fetchCallData = async () => {
        //         try {

        //             await axios.post(`${baseURL}/api/add_event`, data, { headers });
        //         } catch (error) {
        //             console.error("データ取得エラー:", error);
        //         }
        //     };
        //     await fetchCallData();
        // }

        setInformation(prev =>
            Object.fromEntries(
                Object.keys(prev).map(key => [key, ''])
            )
        );
        setInterview({
            day: '',
            action: '',
            note: '',
            staff: ''
        });
        setCall({
            status: '',
            day: '',
            time: '',
            action: '',
            note: '',
            staff: ''
        });
        /**
         * ⚠️⚠️ **架電記録・商談ステップも必ず空に戻すこと。**
         *
         *   2026-09-14 まで、この保存経路だけ `setCallLog` / `setInterviewLog` が
         *   抜けていた（`handleClose` には両方ある）。そのため
         *
         *     顧客A を保存して閉じる → callLog に A の履歴が残る
         *       → 新規顧客を開く（fetchData は id === 'new' では
         *          callLog を初期化しない）
         *       → 保存すると **A の架電履歴が新しい顧客の行に丸ごとコピーされる**
         *
         *   という状態になっていた。保存時に `id: information.id` で
         *   ID だけ差し替わるため、**中身が他人のものだと気づけない。**
         *
         * ⚠️ 注文（InformationEdit.tsx）でも同じ修正をしている。片方だけ戻さないこと。
         */
        setCallLog({
            id: '',
            shop: '',
            staff: '',
            name: '',
            status: '',
            reserved_status: '',
            call_log: [],
            add: false
        });
        setInterviewLog({
            id: '',
            shop: '',
            name: '',
            interview_log: [],
            add: false
        });
        modalClose();
    };

    const expandStyle = (key: string) => {
        return {
            padding: key === 'interview' || key === 'call' ? '15px' : '0',
            border: key === 'interview' || key === 'call' ? '1px solid #dddddda9' : 'transparent',
            borderRadius: '7px',
            height: expand[key] ? 'auto' : '80px',
            ...(expand[key] ? {} : collapsedMask),
            overflowY: 'hidden' as const
        }
    };

    /** v2.2.204 閉じている欄は、薄く消えている部分を押しても開く */
    const expandProps = (key: keyof Expand) => ({
        style: expandStyle(key),
        onClickCapture: openOnClickCapture(expand[key], () => setExpand(prev => ({ ...prev, [key]: true })))
    });
    /**
     * 個人情報削除（v2.2.227）。氏名・電話番号・メールアドレス・住所を ******** にして、顧客DBの一覧から外す（show_dashboard = 0）。
     * ⚠️ 元に戻せない。⚠️ 入力中で保存していない内容は保存せずに閉じる
     */
    const erasePersonalInfo = async () => {
        if (!id || id === 'new') return;
        if (!confirmPrivacyErase(String(information.customer_contacts_name ?? ''), '顧客DBから外します（集計の数には残ります）')) return;
        try {
            await postPrivacyErase('master', category, { id });
            alert('個人情報を削除しました。');
            modalClose();
            handleClose();
        } catch (e) {
            alert((e as Error).message);
        }
    };

    const handleClose = () => {
        setInterviewLog({
            id: '',
            shop: '',
            name: '',
            interview_log: [],
            add: false
        });
        setInterview({
            day: '',
            action: '',
            note: '',
            staff: ''
        });
        setCall({
            status: '',
            day: '',
            time: '',
            action: '',
            note: '',
            staff: ''
        });
        setCallLog({
            id: '',
            shop: '',
            staff: '',
            name: '',
            status: '',
            reserved_status: '',
            call_log: [],
            add: false
        });
        setInterviewer('');

        setExpand({
            interview: false,
            call: false,
            remarks: false,
            reason: false,
            trigger: false,
            history: false
        });

        setInformation({});
    };

    const handleCompetitors = (maker?: string) => {
        const value = (maker || competitorsInput || '').trim();
        if (!value) return;

        setInformation(prev => {
            const existing = (prev.competitors_text ?? '')
                .split(',')
                .map(s => s.trim())
                .filter(s => s !== '' && s !== 'null');

            if (existing.includes(value)) return prev;

            const newArr = [...existing, value];
            return {
                ...prev,
                competitors_text: newArr.join(',')
            };
        });

        setCompetitorsInput('');
        if (competitorsRef.current) {
            competitorsRef.current.value = '';
        }
    };

    const handleCompetitorsDelete = () => {
        if (competitorsRef.current && competitorsRef.current.value.length > 0) return;
        if (!information.competitors_text) return;
        setInformation(prev => {
            const existing = (prev.competitors_text ?? '')
                .split(',')
                .map(s => s.trim())
                .filter(s => s !== '' && s !== 'null');
            existing.pop();
            return {
                ...prev,
                competitors_text: existing.length ? existing.join(',') : ''
            }
        });
    };

    const handleProperty = (property?: string) => {
        if (property) {
            setInformation(prev => {
                const existing = safeFormate(prev.property_name)
                    .split(',')
                    .map(s => s.trim())
                    .filter(s => s !== '' && s !== 'null');
                const newArr = existing.concat(property);
                return {
                    ...prev,
                    property_name: newArr.length ? newArr.join(',') : ''
                }
            });
            if (propertyRef.current) propertyRef.current.value = '';
            setPropertyInput('');
            return;
        }
        const value = propertyRef.current?.value?.trim();
        if (!value) return;
        setInformation(prev => {
            const existing = (prev.competitors_text ?? '')
                .split(',')
                .map(s => s.trim())
                .filter(s => s !== '' && s !== 'null');
            const newArr = existing.concat(value);
            return {
                ...prev,
                property_name: newArr.length ? newArr.join(',') : ''
            }
        });
        setPropertyInput('');
        if (propertyRef.current) propertyRef.current.value = '';
    };

    const handlePropertyDelete = () => {
        if (propertyRef.current && propertyRef.current.value.length > 0) return;
        if (!information.property_name) return;
        setInformation(prev => {
            const existing = safeFormate(prev.property_name)
                .split(',')
                .map(s => s.trim())
                .filter(s => s !== '' && s !== 'null');
            existing.pop();
            return {
                ...prev,
                property_name: existing.length ? existing.join(',') : ''
            }
        });
    };

    const propertyList = useMemo(() => {
        const filtered = originalPropertyList.filter(o => o.includes(propertyInput));
        return filtered;
    }, [originalPropertyList, propertyInput]);

    useEffect(() => {
        if (showDetail !== 'event') return;
        const fetchData = async () => {
            const response = await apiClient.post('', { request: 'event_list' });
            setEventList(response.data.event);
        };
        fetchData();
    }, [showDetail]);

    return (
        <>
            <Modal
                show={!!id}
                size='xl'
                onHide={() => {
                    modalClose();
                    handleClose();
                }}
            >
                <Modal.Header closeButton>
                    <div style={{ fontSize: '12px', letterSpacing: '1px', fontWeight: 'bold' }}>{id === 'new' ? <div>新規顧客登録 <span className='text-danger'>※は入力必須</span></div> : `${information.in_charge_store ?? ''} ${information.customer_contacts_name ?? ''}様`}</div>
                    {/* ⚠️ v2.2.227: 個人情報削除（元に戻せない。utils/privacyErase.ts） */}
                    {id !== 'new' && (
                        <button type="button" className="btn btn-outline-danger btn-sm ms-3" style={{ fontSize: '11px', padding: '1px 10px' }}
                            disabled={!information.id} title={information.id ? undefined : '読み込み中'}
                            onClick={() => void erasePersonalInfo()}>
                            <i className="fa-solid fa-user-slash me-1" aria-hidden="true" />個人情報削除
                        </button>
                    )}
                </Modal.Header>
                <Modal.Body>
                    <div style={{ height: '78vh', overflowY: 'scroll', overflowX: 'scroll', zoom: isSp ? 0.35 : 1 }}>
                        <div style={{ minWidth: '1000px' }}>
                            <Table responsive style={{ fontSize: '11px', textAlign: 'left' }} className='list_table database'>
                                <tbody>
                                    <tr>
                                        <td style={{ ...labelStyle, width: '10%' }}>お客様名<span style={requiredStyle}>必須</span></td>
                                        <td style={{ ...valueStyle, width: '40%' }}>
                                            <div className='d-flex align-items-center'>
                                                <div className='text-secondary'>①</div>
                                                <TableInput information={information} setInformation={setInformation} itemKey={idMapping('お客様名')} defaultValue='氏名①' />
                                                <TableInput information={information} setInformation={setInformation} itemKey={idMapping('名前（かな）')} defaultValue='ふりがな①' />
                                            </div>
                                            <div className='d-flex align-items-center'>
                                                <div className='text-secondary'>②</div>
                                                <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_name_2' defaultValue='氏名②' />
                                                <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_name_kana_2' defaultValue='ふりがな②' />
                                            </div>
                                        </td>
                                        <td style={{ ...labelStyle, width: '10%' }}><OverlayTriggerComponent label="連絡先" desc={(<>※「氏名②」に入力したら「電話番号②」「メールアドレス①」にも登録可能になります。</>)} /></td>
                                        <td style={{ ...valueStyle, width: '40%' }}>
                                            <div className='d-flex align-items-center'>
                                                <div className='text-secondary'>①</div>
                                                <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_phone_number' defaultValue='電話番号①' widthValue='100px' numeric={true} />
                                                <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_email' defaultValue='メールアドレス①' />
                                            </div>
                                            <div>
                                                <div className='d-flex align-items-center'>
                                                    <div className='text-secondary'>②</div>
                                                    <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_mobile_phone_number' defaultValue='電話番号②' widthValue='100px' numeric={true} disabled={!information.customer_contacts_name_2} />
                                                    <TableInput information={information} setInformation={setInformation} itemKey='extra_address_info' defaultValue='メールアドレス②' disabled={!information.customer_contacts_name_2} />
                                                </div>
                                            </div>
                                            <LineIdRow information={information} setInformation={setInformation} />
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={labelStyle}>住所</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='postal_code' defaultValue='郵便番号' widthValue='80px' numeric={true} />
                                            <TableInput information={information} setInformation={setInformation} itemKey='full_address' defaultValue='住所' widthValue='300px' />
                                        </td>
                                        <td style={labelStyle}>担当店舗<span style={requiredStyle}>必須</span></td>
                                        <td style={valueStyle}>
                                            <select
                                                style={selectStyle}
                                                value={safeFormate(information[idMapping('担当店舗')])}
                                                onChange={(e) => {
                                                    const selected = staffArray.find(item => item.shop === e.target.value);
                                                    setInformation(prev => ({
                                                        ...prev,
                                                        [idMapping('担当店舗')]: e.target.value,
                                                        [idMapping('担当営業')]: selected?.name || "",
                                                    }));
                                                }}
                                            >
                                                <option value=''>担当店舗を選択</option>
                                                {shopArray
                                                    .map((item, index) => (
                                                        <option key={index} value={item.shop}>
                                                            {item.shop}
                                                        </option>
                                                    ))}
                                            </select>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={labelStyle}>担当営業<span style={requiredStyle}>必須</span></td>
                                        <td style={valueStyle}>
                                            <select
                                                style={selectStyle}
                                                value={safeFormate(information[idMapping('担当営業')])}
                                                onChange={(e) => {
                                                    const newStaff = e.target.value;
                                                    const listedCustomer = `${information.in_charge_store} 管理`;

                                                    const selected = staffArray.find(item => item.name === newStaff);
                                                    const nextStaffName = selected?.name || newStaff;

                                                    setInformation(prev => ({
                                                        ...prev,
                                                        [idMapping('担当営業')]: nextStaffName,
                                                        first_interviewed_user: id !== 'new' ? safeFormate(prev[idMapping('担当営業')]) : ''
                                                    }));

                                                    if (newStaff === listedCustomer && id !== 'new') {
                                                        setShowDetail('staff');
                                                    }
                                                }}
                                            >
                                                <option value=''>担当営業を選択</option>
                                                {staffArray
                                                    .filter(item => item.shop === information.in_charge_store)
                                                    .map((item, index) => (
                                                        <option key={index} value={item.name}>
                                                            {item.name}
                                                        </option>
                                                    ))}
                                                <option value={`${information.in_charge_store} 管理`}>{information.in_charge_store} 管理</option>
                                            </select>

                                            {(information[idMapping('担当営業')] === `${information.in_charge_store} 管理` && information.first_interviewed_user)
                                                && <div className="ms-2">変更前:{safeFormate(information.first_interviewed_user)}({safeFormate(information.last_action_step_migration_item_name)})</div>}
                                        </td>
                                        <td style={labelStyle}><OverlayTriggerComponent label="ステータス" desc={(<>現在の進捗に合わせて、常に最新の状態へ更新してください。</>)} /></td>                                        <td style={valueStyle}>
                                            <TableStatus
                                                information={information}
                                                setInformation={setInformation}
                                                idMapping={idMapping}
                                                setShowLostReason={setShowLostReason}
                                                competitorsRef={competitorsRef}
                                                competitorsInput={competitorsInput}
                                                handleCompetitorsDelete={handleCompetitorsDelete}
                                                handleCompetitors={handleCompetitors}
                                                setCompetitorsInput={setCompetitorsInput}
                                                makerList={makerList} />
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={labelStyle}><OverlayTriggerComponent label="顧客ランク" desc={(<>当月の契約見込み数を把握するための重要な指標です。<br />常に最新の状態に更新してください。<br />【S】契約済 <br />【A】契約予定(申込有) <br />【B】次回結論<br />【C】商談案件 <br />【D】追加保有名簿 <br />【E】フリー <br />【F】没</>)} /><br />(契約見込み月)</td>                                        <td style={valueStyle}>
                                            <div className="d-flex">
                                                <TableSelect information={information} setInformation={setInformation} itemKey={idMapping('顧客ランク')}
                                                    list={['Sランク', 'Aランク', 'Bランク', 'Cランク', 'Dランク', 'Eランク', 'Fランク', 'Gランク', 'Hランク']}
                                                    defaultValue='ランクを選択' />
                                                <TableInput information={information} setInformation={setInformation} itemKey='rank_period' widthValue='100px' type='month'
                                                    formattedValue={information.rank_period && information.rank_period >= thisMonth ? information.rank_period.replace(/\//g, '-') : thisMonth} />
                                            </div>
                                        </td>
                                        <td style={labelStyle}><OverlayTriggerComponent label="反響媒体" desc={(<>お客様との最初の接点となった媒体を選択してください。<br />飛び込み来場などの場合は、面談時にヒアリングしてご登録をお願いいたします。</>)} /><span style={requiredStyle}>必須</span></td>                                        <td style={valueStyle}>
                                            <TableMedium
                                                information={information}
                                                setInformation={setInformation}
                                                idMapping={idMapping}
                                                setShowDetail={setShowDetail}
                                                mediumArray={mediumArray}
                                                options={lastClickOptions} />
                                        </td>
                                    </tr>
                                    {/* ⚠️ v2.2.325 認知媒体（当社を知ったきっかけ。複数選択。反響媒体とは別） */}
                                    <tr>
                                        <td style={labelStyle}><OverlayTriggerComponent label="認知媒体" desc={(<>お客様が当社を知ったきっかけです（複数選択可）。<br />反響一覧から取り込んだときに入ります。面談でヒアリングできたら直してください。</>)} /></td>
                                        <td style={valueStyle} colSpan={3}>
                                            <TableAwareness information={information} setInformation={setInformation} options={awarenessOptions} />
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={labelStyle}><OverlayTriggerComponent label="家族情報" desc={(<>ギフトカードなど、特典進呈の条件となる場合があります。<br />ご面談でヒアリングできた範囲でご入力をお願いいたします。</>)} /></td>
                                        <td style={valueStyle}><div style={buttonStyle}
                                            onClick={() => setFamilyMShow(true)}>入力・確認</div></td>
                                        <td style={labelStyle}><OverlayTriggerComponent label="物件" desc={(<>ご案内した物件や、お客様が関心を持たれている物件は必ずご登録ください。<br />※物件DBの反響状況やステータスと連携されます。</>)} /></td>
                                        <td style={valueStyle}>
                                            <div className="text-secondary" style={{ fontSize: '10px' }}>※リストをクリックして選択</div>
                                            <div className="d-flex align-items-center position-relative">
                                                <div className="d-flex flex-wrap align-items-center flex-grow-1 p-1 bg-white border rounded shadow-sm position-relative" style={{ minHeight: '34px' }}>
                                                    {information.property_name &&
                                                        information.property_name.split(',')
                                                            .filter(c => c !== 'null')
                                                            .map((c, cIndex) =>
                                                                <div className='badge border d-flex align-items-center me-1 my-1 px-2 py-1 shadow-sm bg-light text-secondary border-secondary' key={cIndex}>{c}
                                                                    <span className='ms-1'
                                                                        style={{ fontSize: '8px', cursor: 'pointer' }}
                                                                        onClick={() => {
                                                                            setInformation(prev => {
                                                                                const arr = safeFormate(prev.property_name)
                                                                                    .split(',')
                                                                                    .map(s => s.trim())
                                                                                    .filter(s => s !== '' && s !== 'null');
                                                                                arr.splice(cIndex, 1);
                                                                                if (!arr[0]) {
                                                                                    arr.slice(1);
                                                                                }
                                                                                return {
                                                                                    ...prev,
                                                                                    property_name: arr.length ? arr.join(',') : ''
                                                                                }
                                                                            }
                                                                            )
                                                                        }}>
                                                                        ×
                                                                    </span></div>)}
                                                    <input type='text' style={competitorsStyle} ref={propertyRef}
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Backspace') {
                                                                handlePropertyDelete();
                                                            }
                                                        }}
                                                        onChange={(e) => setPropertyInput(e.target.value)} />
                                                    <div className="position-absolute bg-white"
                                                        style={{ top: '30px', zIndex: '1000' }}>
                                                        {propertyInput &&
                                                            propertyList
                                                                .map((m, mIndex) =>
                                                                    <div key={mIndex}
                                                                        style={{ cursor: 'pointer', width: 'fit-content' }}
                                                                        className='badge border d-flex align-items-center me-1 my-1 px-2 py-1 shadow-sm bg-light text-secondary border-secondary'
                                                                        onClick={() => handleProperty(m)}
                                                                    >{m.replace('(公開)', '')}</div>)}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={labelStyle}><OverlayTriggerComponent label="競合情報" desc={(<>今後の競合対策や分析に活用する重要なデータとなります。<br />他社の検討状況が判明した際は、必ずご入力をお願いいたします。</>)} /></td>                                        <td style={valueStyle}>
                                            <TableCompetitor
                                                information={information}
                                                setInformation={setInformation}
                                                competitorsRef={competitorsRef}
                                                competitorsInput={competitorsInput}
                                                handleCompetitorsDelete={handleCompetitorsDelete}
                                                handleCompetitors={handleCompetitors}
                                                setCompetitorsInput={setCompetitorsInput}
                                                makerList={makerList}
                                            />
                                        </td>

                                        <td style={labelStyle}><OverlayTriggerComponent label="競合資料(PDF)" desc={(<>他社の提案資料や見積書などを取得した場合はこちらへ保存してください。<br />今後の貴重な対策データとして社内で蓄積されます。</>)} /></td>                                        <td style={valueStyle}>
                                            <TableCompetitorPdf
                                                userName={userName}
                                                setCompetitorPdfFile={setCompetitorPdfFile}
                                                competitorPdfFile={competitorPdfFile}
                                                competitorsText={information.competitors_text}
                                            />
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={labelStyle}><OverlayTriggerComponent label="入居希望地" desc={(<>お客様へ自動送信される「物件マッチングメール」の配信に必須となる条件です。<br />漏れなくご入力ください。</>)} /></td>                                        <td style={valueStyle}>
                                            <div className="">
                                                <TableInput information={information} setInformation={setInformation} itemKey='planned_construction_site' defaultValue='入居希望地①'
                                                />
                                                <TableInput information={information} setInformation={setInformation} itemKey='planned_construction_site_2' defaultValue='入居希望地②'
                                                />
                                                <TableInput information={information} setInformation={setInformation} itemKey='planned_construction_site_3' defaultValue='入居希望地③'
                                                />
                                            </div>
                                        </td>
                                        <td style={labelStyle}>生年月日</td>
                                        <td style={valueStyle}>
                                            <div className="d-flex align-items-center">
                                                <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_birth_date'
                                                    type='date' formattedValue={dateFormate(information.customer_contacts_birth_date)} />
                                                {information.customer_contacts_birth_date && <div className="ms-2">({calculateAge(information.customer_contacts_birth_date)}歳)</div>}
                                            </div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={{ ...labelStyle, verticalAlign: 'top', paddingTop: '35px' }}>
                                            <div className="position-relative">
                                                <OverlayTriggerComponent label="架電状況" desc={(<>架電数や次のステップへの引き上げ率を自動集計する元データとなります。<br />お電話でのアクションを行うたびに、必ずご入力をお願いいたします。</>)} />                                                <div className='position-absolute'
                                                    style={buttonStyle}
                                                    onClick={() => {
                                                        setExpand(prev =>
                                                        ({
                                                            ...prev,
                                                            call: !prev.call
                                                        })
                                                        );
                                                    }}>{expand.call ? '×閉じる' : '編集'}</div>
                                            </div>
                                        </td>
                                        <td colSpan={3}>
                                            <div {...expandProps('call')}>
                                                <TableCall
                                                    information={information}
                                                    setInformation={setInformation}
                                                    callLog={callLog}
                                                    setCallLog={setCallLog}
                                                    interviewer={interviewer}
                                                    call={call}
                                                    setCall={setCall} />
                                            </div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={{ ...labelStyle, verticalAlign: 'top', paddingTop: '35px' }}>
                                            <div className="position-relative">
                                                <OverlayTriggerComponent label="商談ステップ" desc={(<>日々の商談記録としてはもちろん、個人・店舗・課のKPI（実績）に直結する重要なデータとなります。<br />お客様とのご連絡やご面談の際は、漏れなく都度ご入力をお願いいたします。</>)} />
                                                <div className='position-absolute'
                                                    style={buttonStyle}
                                                    onClick={() => {
                                                        setExpand(prev =>
                                                        ({
                                                            ...prev,
                                                            interview: !prev.interview
                                                        })
                                                        );
                                                    }}>{expand.interview ? '×閉じる' : '編集'}</div>
                                            </div>
                                        </td>
                                        <td colSpan={3}>
                                            <div {...expandProps('interview')}>
                                                <TableInterview
                                                    information={information}
                                                    setInformation={setInformation}
                                                    interviewLog={interviewLog}
                                                    setInterviewLog={setInterviewLog}
                                                    actionMap={actionMap}
                                                    interview={interview}
                                                    setInterview={setInterview}
                                                    userName={userName

                                                    } />
                                            </div>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={{ ...labelStyle, verticalAlign: 'top', paddingTop: '35px' }}>
                                            <div className="position-relative">
                                                <OverlayTriggerComponent label="備考" desc={(<>反響発生時の情報は自動的にこちらへ反映されます。<br />その他、引き継ぎや共有が必要な特記事項があればご入力ください。</>)} />                                                <div className='position-absolute'
                                                    style={buttonStyle}
                                                    onClick={() => {
                                                        setExpand(prev =>
                                                        ({
                                                            ...prev,
                                                            remarks: !prev.remarks
                                                        })
                                                        );
                                                    }}>{expand.remarks ? '×閉じる' : '編集'}</div>
                                            </div></td>
                                        <td style={{ ...valueStyle, verticalAlign: 'top', paddingTop: '25px' }}>
                                            <div {...expandProps('remarks')}>
                                                <textarea placeholder='反響内容・備考' style={{ ...inputStyle, width: '90%', height: 'auto' }} value={information.remarks}
                                                    rows={information.remarks ? Math.max(2, information.remarks.length / 23) + 2 : 2}
                                                    onChange={(e) => {
                                                        setInformation(prev => (
                                                            {
                                                                ...prev,
                                                                remarks: e.target.value
                                                            }
                                                        ));
                                                    }} />
                                            </div>
                                        </td>
                                        <td></td><td></td>
                                    </tr>
                                    {/* ⚠️ v2.2.205: その顧客が自社サイト（かえるホーム）で見たページ（CustomerPageviews.tsx。注文の顧客情報と同じ）
                                        ⚠️ landing_params（反響から引き継いだ流入の情報）がある顧客だけ行を出す（2026-10-21 の指示） */}
                                    {safeFormate(information.landing_params).trim() !== '' && <tr>
                                        <td style={{ ...labelStyle, verticalAlign: 'top', paddingTop: '35px' }}>
                                            <div className="position-relative">
                                                HP閲覧履歴
                                                <div className='position-absolute'
                                                    style={buttonStyle}
                                                    onClick={() => {
                                                        setExpand(prev =>
                                                        ({
                                                            ...prev,
                                                            history: !prev.history
                                                        })
                                                        );
                                                    }}>{expand.history ? '×閉じる' : '閲覧'}</div>
                                            </div>
                                        </td>
                                        <td colSpan={3} style={{ verticalAlign: 'top', paddingTop: '25px' }}>
                                            <div {...expandProps('history')}>
                                                <CustomerPageviews customerId={id === 'new' ? '' : information.id ?? ''} division='spec' />
                                            </div>
                                        </td>
                                    </tr>}
                                </tbody>
                            </Table>
                            <Table>
                                <tbody>
                                    <tr>
                                        <td style={labelStyle}>入居希望時期</td>
                                        <td style={valueStyle}>
                                            <TableSelect information={information} setInformation={setInformation} itemKey={idMapping('入居時期')}
                                                list={['すぐにでも', '半年～1年以内', '1年～2年以内', '2年以上後', 'その他']} defaultValue='選択してください' />
                                        </td>
                                        <td style={labelStyle}>購入可能時期</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='customized_input_01JSE7RNV3VK78YC2GYAG0554D'
                                                type='month' />
                                        </td>
                                        <td style={labelStyle}>予算総額</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='budget'
                                                defaultValue='予算総額' moneyManYen={true} />
                                            万円
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={labelStyle}>月々支払予算</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='monthly_repayment_amount'
                                                defaultValue='月々支払予算' moneyManYen={true} />
                                            万円
                                        </td>
                                        <td style={labelStyle}>返済希望年数</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='repayment_years'
                                                defaultValue='返済希望年数' formattedValue={(information.repayment_years ?? '').replace(/[年\/]/g, '')}  />
                                            年
                                        </td>
                                        <td style={labelStyle}>現居家賃</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='current_rent'
                                                defaultValue='現居家賃' moneyManYen={true} />
                                            万円
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={labelStyle}>自己資金</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='self_budget'
                                                defaultValue='自己資金' moneyManYen={true} />
                                            万円
                                        </td>
                                        <td style={labelStyle}>現居光熱費</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='current_utility_costs'
                                                defaultValue='現居光熱費' moneyManYen={true} />
                                            万円
                                        </td>
                                        <td style={labelStyle}>負債総額</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='current_loan_balance'
                                                defaultValue='自己資金' moneyManYen={true} />
                                            万円
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={labelStyle}>現居契約形態</td>
                                        <td style={valueStyle}>
                                            <TableSelect information={information} setInformation={setInformation} itemKey='current_contract_type'
                                                list={['賃貸(マンション)', '賃貸(戸建)', '持家(マンション)', '持家(戸建)', '賃貸(アパート)']} defaultValue='選択してください' />
                                        </td>
                                        <td style={labelStyle}>雇用形態</td>
                                        <td style={valueStyle}>
                                            <TableSelect information={information} setInformation={setInformation} itemKey='customer_contacts_employment_type'
                                                list={['経営者', '正社員', '契約社員', 'パート・アルバイト', '派遣社員', '専業主婦']} defaultValue='選択してください' />
                                        </td>
                                        <td style={labelStyle}>勤務先名</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_employer_name'
                                                defaultValue='勤務先名' />
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={labelStyle}>勤務先住所</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_employer_address'
                                                defaultValue='勤務先住所' />
                                        </td>
                                        <td style={labelStyle}>勤続年数</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_years_of_service'
                                                defaultValue='勤続年数'  />
                                            年
                                        </td>
                                        <td style={labelStyle}>年収</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_annual_income'
                                                defaultValue='年収' moneyManYen={true} />
                                            万円
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={labelStyle}>事前取得（現金確認含む）</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='step_migration_item_01J95TGVT725CV1Z4HTWB22DAV'
                                                type='date' />
                                        </td>
                                        <td style={labelStyle}>ローン事前承認済み</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR'
                                                type='date' />
                                        </td>
                                    </tr>
                                </tbody>
                            </Table>
                        </div>
                    </div>
                    <Modal.Footer className="bg-light border-top pb-3 pt-3" style={{ zoom: isSp ? 0.3 : 1 }}>
                        <div className="d-flex justify-content-end w-100 gap-2">
                            <button
                                className="btn btn-primary btn-sm rounded-pill px-5 shadow-sm d-flex align-items-center"
                                style={{ fontSize: '12px', fontWeight: 'bold', letterSpacing: '1px', opacity: sending ? '1' : '0.5' }}
                                onClick={handleSave}
                            >
                                <i className="fa-solid fa-check me-2"></i>保存
                            </button>
                        </div>
                    </Modal.Footer>
                </Modal.Body >
            </Modal >
            <Modal show={familyModalShow} onHide={familyModalClose} size='lg'>
                <FamilyInfo idValue={information.id} shopValue={information.in_charge_store} nameValue={information.customer_contacts_name} modalClose={familyModalClose} />
            </Modal>
            <Modal show={!!showDetail} centered>
                <Modal.Body>
                    {showDetail === 'staff' && <><div className="fw-bold text-center mb-3">店舗管理への変更理由</div>
                        <div className="d-flex align-items-center justify-content-around pb-2">
                            <select style={{ ...inputStyle, fontSize: '12px', width: '240px' }} value={safeFormate(information.last_action_step_migration_item_name)}
                                onChange={(e) => {
                                    setInformation(prev => (
                                        {
                                            ...prev,
                                            last_action_step_migration_item_name: e.target.value
                                        }
                                    ));
                                }}>
                                <option value="">選択してください</option>
                                {["失注", "計画中止", "計画延期", "ブラックリスト", "建築エリア外", "物貰い", "連絡不能", "その他"].map(reason => <option value={reason} key={reason}>{reason}</option>)}
                            </select>
                            <div className="bg-danger text-white px-4 py-1 rounded-pill" style={{ fontSize: '12px', cursor: 'pointer' }} onClick={() => {
                                if (information.last_action_step_migration_item_name) {
                                    setShowDetail('');
                                } else {
                                    alert('理由を選択してください');
                                }

                            }}>
                                保存
                            </div>
                        </div></>}
                    {showDetail === 'medium' && <><div className="fw-bold text-center mb-3">紹介者を選択</div>
                        <div className="d-flex align-items-center justify-content-around pb-2">
                            <select style={{ ...inputStyle, fontSize: '12px', width: '240px' }} value={safeFormate(information.introduction_person_category)}
                                onChange={(e) => {
                                    setInformation(prev => (
                                        {
                                            ...prev,
                                            introduction_person_category: e.target.value
                                        }
                                    ));
                                }}>
                                <option value="">選択してください</option>
                                {introductoryList.map((item, index) => <option key={index} value={item}>{item}</option>)}
                            </select>
                            <div className="bg-danger text-white px-4 py-1 rounded-pill" style={{ fontSize: '12px', cursor: 'pointer' }} onClick={() => {
                                setShowDetail('');
                            }}>
                                保存
                            </div>
                        </div></>}
                    {showDetail === 'event' && <><div className="fw-bold text-center mb-3">イベント名を選択</div>
                        <div className="d-flex align-items-center justify-content-around pb-2">
                            <select style={{ ...inputStyle, fontSize: '12px', width: '240px' }} value={safeFormate(information.customized_input_01JRCT12N9X24PCQ5QZPAYKB93)}
                                onChange={(e) => {
                                    setInformation(prev => (
                                        {
                                            ...prev,
                                            customized_input_01JRCT12N9X24PCQ5QZPAYKB93: e.target.value
                                        }
                                    ));
                                }}>
                                <option value="">選択してください</option>
                                {eventList.map((item, index) => <option key={index} value={`${item.startDate}_${item.title}`}>{item.startDate}_{item.title}</option>)}
                            </select>
                            <div className="bg-danger text-white px-4 py-1 rounded-pill" style={{ fontSize: '12px', cursor: 'pointer' }} onClick={() => {
                                setShowDetail('');
                            }}>
                                保存
                            </div>
                        </div></>}
                </Modal.Body>
            </Modal >
        </>
    );
};

export default InformationEditKaeru