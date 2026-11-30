import React, { useEffect, useState, useContext, useRef, useMemo } from 'react';
import Modal from 'react-bootstrap/Modal';
import Table from "react-bootstrap/Table";
import { databaseList } from '../../utils/databaseList';
import FamilyInfo from '../FamilyInfo';
import { generateULID } from '../../utils/createULID';
import AuthContext from '../../context/AuthContext';
import { labelStyle, buttonStyle, valueStyle, inputStyle, selectStyle, requiredStyle, safeFormate, isPropertyName, competitorsStyle, collapsedMask, openOnClickCapture } from '../../utils/informationUtils';
import { kpiColumnFor } from '../../utils/interviewKpi';
import TableInput from './TableInput';
import LineIdRow from './LineIdRow';
import TableSelect from './TableSelect';
import TableInterview from './TableInterview';
import TableCall from './TableCall';
import TableStatus from './TableStatus';
import TableMedium from './TableMedium';
import TableTextarea from './TableTextarea';
import { calculateAge } from '../../utils/informationUtils';
import { dateFormate } from '../../utils/informationUtils';
import { useIsSp } from '../../utils/isSp';
import apiClient from '../../utils/apiClient';
import { confirmPrivacyErase, postPrivacyErase } from '../../utils/privacyErase';
import { uploadCompetitorPdf } from '../../utils/competitorPdfUpload';
import type { CompetitorPdfItem } from '../../utils/competitorPdfUpload';
import PropertyRegister from '../database/PropertyRegister';
import { BrokerData } from '../database/PropertyRegister';
import { generateNewId } from '../database/databaseUtils';

type Staff = { name: string; shop: string; category: number, section: string, position: string };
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
    trigger: boolean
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

const actionMap = {
    '買い:中古リノベ': {
        '初回来場': 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7',
        '物件案内': 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG',
        // ⚠️ v2.2.175 追加。⚠️ この列だけ「一番新しい日付」が入る（utils/interviewKpi.ts の LATEST_COLUMNS）
        '次回アクション日': 'next_action_date',
        '2回目以降面談': 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA',
        '2回目以降物件案内': 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV',
        '事前審査': 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR',
        'リフォーム契約': 'step_migration_item_01J82Z5F1RR18Z792C7KZS88QG',
        '売買契約': 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW',
    },
    '買い:ポータル': {
        '初回来場': 'step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7',
        '物件案内': 'step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG',
        // ⚠️ v2.2.175 追加。⚠️ この列だけ「一番新しい日付」が入る（utils/interviewKpi.ts の LATEST_COLUMNS）
        '次回アクション日': 'next_action_date',
        '2回目以降面談': 'step_migration_item_01JSENACS2FC422ZHEZWNSXNYA',
        '2回目以降物件案内': 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV',
        '事前審査': 'step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR',
        '売買契約': 'step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW',
    },
    '売り:ポータル': {
        // ⚠️ v2.2.175 追加。⚠️ 2回目以降面談が無いので先頭（2026-10-08 合意）
        '次回アクション日': 'next_action_date',
        '査定アポ': 'step_migration_item_01J95TGVT725CV1Z4HTWB22DAV',
        '査定書提出': 'step_migration_item_01J82Z5F1WE8SKEES6VNN37B22',
        '訪問査定': 'step_migration_item_01JSE75MPCGQW7V2MTY9VM4HXN',
        '媒介取得': 'step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0',
    }
};

const positions = ['常務', '部長', '課長', '課長代理', '店長', '店長代理', '一般'];

const InformationEditResale = ({ id, token, onClose, authority }: Props) => {
    const { userName } = useContext(AuthContext);
    const { category } = useContext(AuthContext);
    const [shopArray, setShopArray] = useState<string[]>([]);
    const [information, setInformation] = useState<Customer>({});
    const [staffArray, setStaffArray] = useState<Staff[]>([]);
    const [mediumArray, setMediumArray] = useState<Medium[]>([]);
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
        staff: ''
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
        trigger: false
    });
    const propertyRef = useRef<HTMLInputElement>(null);

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const today = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const thisMonth = `${year}-${String(month).padStart(2, '0')}`;
    const thisYear = now.getMonth() <= 4 ? year : year + 1;
    const [propertyInput, setPropertyInput] = useState('');
    const [originalPropertyList, setOriginalPropertyList] = useState<string[]>([]);
    const categoryList = ['買い:ポータル', '売り:ポータル', '買い:中古リノベ'];
    const [showDetail, setShowDetail] = useState('');
    const [showLostReason, setShowLostReason] = useState(false);
    const competitorsRef = useRef<HTMLInputElement>(null);
    const [competitorsInput, setCompetitorsInput] = useState('');
    const [originalMakerList, setOriginalMakerList] = useState<Maker[]>([]);
    const [makerList, setMakerList] = useState<Maker[]>([]);
    const [competitorPdfFile, setCompetitorPdfFile] = useState<CompetitorPdfItem[]>([]);
    const [introductoryList, setIntroductoryList] = useState<string[]>([]);
    const [eventList, setEventList] = useState<Record<string, string>[]>([]);

    //以下媒介獲得用の状態管理
    const [targetPropertyId, setTargetPropertyId] = useState<string>('');
    const [editData, setEditData] = useState<Partial<BrokerData>>({});
    const [isSaving, setIsSaving] = useState(false);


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

                setShopArray(categoryList);
                setStaffArray(response.data.staff
                    .sort((a, b) => {
                        const positionA = positions.indexOf(a.position);
                        const positionB = positions.indexOf(b.position);
                        return positionA - positionB
                    })
                    .filter(s => s.category === 1 && Number(s.period) === thisYear));
                setMediumArray(response.data.medium.map(m => ({ ...m, list_medium: 1 })));
                // ⚠️ v2.2.314: 物件名が無い物件は候補に入れない。v2.2.301 から sync が物件DB に足りない物件を作るため、
                //   物件名が NULL の行がある。入れると候補の絞り込み（propertyList）の includes で画面が落ちる
                setOriginalPropertyList(response.data.property.filter(p => p.store_name === '国分ハウジンググループ中古住宅専門店').map(p => p.property_name).filter(isPropertyName));
                setOriginalMakerList(response.data.maker);
                setIntroductoryList(response.data.introductory.map(i => i.name));
                const responseBroker = response.data.broker ?? {};
                setEditData(responseBroker);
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

    const idMapping = (text: string) => {
        const targetId = databaseList.find(d => d.value === text)?.id ?? '';
        return targetId;
    };

    const modalClose = () => onClose();

    const familyModalClose = () => {
        setFamilyMShow(false);
    };

    useEffect(() => {
        const filtered = originalMakerList.filter(o => o.letter.includes(competitorsInput) || o.label.includes(competitorsInput));
        setMakerList(filtered);
    }, [originalMakerList, competitorsInput]);

    const handleSave = async () => {
        const requiredList = ['customer_contacts_name', 'in_charge_store', 'in_charge_user', 'status', 'sales_promotion_name'];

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
            const key = kpiColumnFor(actionMap[information.in_charge_store], interview.action);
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
            trigger: false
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

    const handleAddNew = () => {
        const newId = generateNewId();
        setTargetPropertyId(newId);
        setEditData({ id: newId, kind: 'ledger' });
    };

    const handleUpdate = async () => {
        if (!targetPropertyId) return;
        setIsSaving(true);
        try {
            const payload = {
                request: 'broker',
                roll: 'update',
                id: targetPropertyId,
                data: editData
            };
            const response = await apiClient.post('', payload);
            if (response.data.status === 'error') alert('更新に失敗しました');
        } catch (e) {
            console.error(e);
            alert('更新に失敗しました。');
        } finally {
            setIsSaving(false);
            setTargetPropertyId('');
        }
    };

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
                                            <div>
                                                <TableInput information={information} setInformation={setInformation} itemKey={idMapping('お客様名')} defaultValue='氏名①' />
                                                <TableInput information={information} setInformation={setInformation} itemKey={idMapping('名前（かな）')} defaultValue='ふりがな①' />
                                            </div>
                                            <div>
                                                <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_name_2' defaultValue='氏名②' />
                                                <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_name_kana_2' defaultValue='ふりがな②' />
                                            </div>
                                        </td>
                                        <td style={{ ...labelStyle, width: '10%' }}>連絡先</td>
                                        <td style={{ ...valueStyle, width: '40%' }}>
                                            <div>
                                                <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_phone_number' defaultValue='電話番号①' widthValue='100px' numeric={true} />
                                                <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_mobile_phone_number' defaultValue='電話番号' widthValue='100px' numeric={true} />
                                            </div>
                                            <div>
                                                <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_email' defaultValue='メールアドレス①' />
                                                <TableInput information={information} setInformation={setInformation} itemKey='extra_address_info' defaultValue='メールアドレス②' />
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
                                                        <option key={index} value={item}>
                                                            {item}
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
                                                    .filter(item => item.section === '中古住宅専門店')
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
                                        <td style={labelStyle}>ステータス</td>
                                        <td style={valueStyle}>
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
                                        <td style={labelStyle}>顧客ランク<br />(契約見込み月)</td>
                                        <td style={valueStyle}>
                                            <div className="d-flex">
                                                <TableSelect information={information} setInformation={setInformation} itemKey={idMapping('顧客ランク')}
                                                    list={['Sランク', 'Aランク', 'Bランク', 'Cランク', 'Dランク', 'Eランク']}
                                                    defaultValue='ランクを選択' />
                                                <TableInput information={information} setInformation={setInformation} itemKey='rank_period' widthValue='100px' type='month'
                                                    formattedValue={information.rank_period && information.rank_period >= thisMonth ? information.rank_period.replace(/\//g, '-') : thisMonth} />
                                            </div>
                                        </td>
                                        <td style={labelStyle}>反響媒体<span style={requiredStyle}>必須</span></td>
                                        <td style={valueStyle}>
                                            <TableMedium
                                                information={information}
                                                setInformation={setInformation}
                                                idMapping={idMapping}
                                                setShowDetail={setShowDetail}
                                                mediumArray={mediumArray} />
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={labelStyle}>家族情報</td>
                                        <td style={valueStyle}><div style={buttonStyle}
                                            onClick={() => setFamilyMShow(true)}>入力・確認</div></td>
                                        <td style={labelStyle}>物件連携</td>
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
                                    {/* 削除要望のためいったんコメントアウト */}
                                    {/* <tr>
                                        <td style={labelStyle}>競合情報</td>
                                        <td style={valueStyle}>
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

                                        <td style={labelStyle}>競合資料 (PDF)</td>
                                        <td style={valueStyle}>
                                            <TableCompetitorPdf
                                                userName={userName}
                                                setCompetitorPdfFile={setCompetitorPdfFile}
                                                competitorPdfFile={competitorPdfFile}
                                                competitorsText={information.competitors_text}
                                            />
                                        </td>
                                    </tr> */}
                                    <tr>
                                        <td style={{ ...labelStyle, verticalAlign: 'top', paddingTop: '35px' }}>
                                            <div className="position-relative">
                                                商談ステップ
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
                                                    actionMap={actionMap[information.in_charge_store] ?? {}}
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
                                                架電状況
                                                <div className='position-absolute'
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
                                            メモ</td>
                                        <td style={{ ...valueStyle, verticalAlign: 'top', paddingTop: '25px' }}>
                                            <TableTextarea information={information} setInformation={setInformation} itemKey='customized_input_01J95TC6KEES87F0YXH29AJP7K' placeholder='自由記載' />
                                        </td>
                                        <td style={{ ...labelStyle, verticalAlign: 'top', paddingTop: '35px' }}>反響内容</td>
                                        <td style={{ ...valueStyle, verticalAlign: 'top', paddingTop: '25px' }}>
                                            <TableTextarea information={information} setInformation={setInformation} itemKey='remarks' placeholder='反響内容' />
                                        </td>
                                    </tr>
                                </tbody>
                            </Table>
                            <Table>
                                <tbody>
                                    <tr>
                                        <td style={labelStyle}>生年月日</td>
                                        <td style={valueStyle}>
                                            <div className="d-flex align-items-center">
                                                <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_birth_date'
                                                    type='date' formattedValue={dateFormate(information.customer_contacts_birth_date)} />
                                                {information.customer_contacts_birth_date && <div className="ms-2">({calculateAge(information.customer_contacts_birth_date)}歳)</div>}
                                            </div>
                                        </td>
                                        <td style={labelStyle}>仲介粗利見込</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='contract_building_application_date'
                                                defaultValue='仲介粗利見込' formattedValue={(information.contract_building_application_date ?? '').replace('万円', '')} />
                                            万円
                                        </td>
                                        <td style={labelStyle}>リフォーム粗利見込</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='contract_land_application_date'
                                                defaultValue='リフォーム粗利見込' formattedValue={(information.contract_land_application_date ?? '').replace('万円', '')} />
                                            万円
                                        </td>
                                    </tr>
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
                                                defaultValue='返済希望年数' formattedValue={(information.repayment_years ?? '').replace(/[年\/]/g, '')} />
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
                                                defaultValue='勤続年数' />
                                            年
                                        </td>
                                        <td style={labelStyle}>年収</td>
                                        <td style={valueStyle}>
                                            <TableInput information={information} setInformation={setInformation} itemKey='customer_contacts_annual_income'
                                                defaultValue='年収' moneyManYen={true} />
                                            万円
                                        </td>
                                    </tr>
                                </tbody>
                            </Table>
                        </div>
                    </div>
                    <Modal.Footer className="bg-light border-top pb-3 pt-3" style={{ zoom: isSp ? 0.3 : 1 }}>
                        <div className="d-flex justify-content-end w-100 gap-2">
                            {editData.id ? <button
                                className="btn btn-warning btn-sm rounded-pill px-5 shadow-sm d-flex align-items-center"
                                style={{ fontSize: '12px', fontWeight: 'bold', letterSpacing: '1px', opacity: sending ? '1' : '0.5' }}
                                onClick={() => setTargetPropertyId(editData.id ?? '')}
                            >
                                <i className="fa-solid fa-check me-2"></i>媒介編集
                            </button> : <button
                                className="btn btn-warning btn-sm rounded-pill px-5 shadow-sm d-flex align-items-center"
                                style={{ fontSize: '12px', fontWeight: 'bold', letterSpacing: '1px', opacity: sending ? '1' : '0.5' }}
                                onClick={handleAddNew}
                            >
                                <i className="fa-solid fa-check me-2"></i>媒介追加
                            </button>}

                            <button
                                className="btn btn-primary btn-sm rounded-pill px-5 shadow-sm d-flex align-items-center"
                                style={{ fontSize: '12px', fontWeight: 'bold', letterSpacing: '1px', opacity: sending ? '1' : '0.5' }}
                                onClick={handleSave}
                            >
                                <i className="fa-solid fa-check me-2"></i>保存
                            </button>
                        </div>
                    </Modal.Footer>
                </Modal.Body>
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
            <PropertyRegister
                targetPropertyId={targetPropertyId}
                setTargetPropertyId={setTargetPropertyId}
                editData={editData} setEditData={setEditData}
                staffList={[...new Set(staffArray.filter(s => s.shop === '中古住宅専門店' || s.shop === '不動産企画係').map(s => s.name))]}
                isSaving={isSaving}
                handleUpdate={handleUpdate}
                customerId={information.id} />
        </>
    );
};

export default InformationEditResale