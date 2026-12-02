import React, { memo } from 'react';
import { inputStyle } from '../../utils/informationUtils';
import { safeFormate } from '../../utils/informationUtils';
import { labelStyle } from '../../utils/informationUtils';
import { mediumLabel } from '../../shared/format/mediumLabel';

type Medium = { id: number; medium: string, list_medium: number };

type Props = {
    information: Record<string, string>,
    setInformation: React.Dispatch<React.SetStateAction<Record<string, string>>>,
    idMapping: (text: string) => string,
    setShowDetail: React.Dispatch<React.SetStateAction<string>>,
    mediumArray: Medium[],
    /**
     * ⚠️ v2.2.325 反響媒体の選択肢（last_click_medium。ラストクリック媒体＋今までの反響媒体の名前）。
     *   ホームページ反響の反響媒体が Google広告・自然検索 などになったため、媒体マスタとは別の表から作る。
     *   ⚠️ 渡されない・空（表が無い・中古）のときは今までどおり mediumArray から作る
     */
    options?: string[]
}

const TableMedium = ({ information, setInformation, idMapping, setShowDetail, mediumArray, options }: Props) => {
    /**
     * ⚠️ v2.2.314: 選択肢は値も表示も ALLGRIT にそろえる（shared/format/mediumLabel.ts）。
     *   媒体マスタは「公式LINE」、顧客は「ALLGRIT」「公式LINE」の両方で入っている。
     *   以前は値が「公式LINE」だけだったので、ALLGRIT の顧客は「反響媒体を選択」（空欄）に見えていた。
     *   ⚠️ 選び直して保存すると「ALLGRIT」で保存される（選び直さなければ DB の値はそのまま）。
     */
    const mediumOptions = options && options.length > 0
        ? [...new Set(options.map(item => mediumLabel(item)))].filter(item => item !== 'イベント')
        : [...new Set(
            mediumArray
                .filter(item => item.list_medium === 1 && !/(Amazonギフトカード|HOTLEAD|アポラック|システム利用料)/.test(item.medium))
                .map(item => mediumLabel(item.medium))
        )];
    // ⚠️ 今の値が選択肢に無い（古い呼び名など）ときは「いまの値」として残す（選び直さなければそのまま保存される）
    const current = mediumLabel(safeFormate(information[idMapping('反響媒体')]));
    const isUnlisted = current !== '' && current !== 'イベント' && !mediumOptions.includes(current);
    return (
        <>
            <div className="d-flex align-items-center">
                <select style={inputStyle} value={mediumLabel(safeFormate(information[idMapping('反響媒体')]))}
                    onChange={(e) => {
                        setInformation(prev => (
                            {
                                ...prev,
                                [idMapping('反響媒体')]: e.target.value
                            }
                        ));
                        if (e.target.value === '紹介') setShowDetail('medium');
                        if (e.target.value === 'イベント') setShowDetail('event');
                    }}>
                    <option value=''>反響媒体を選択</option>
                    {isUnlisted && <option value={current}>{current}（いまの値）</option>}
                    {mediumOptions.map(medium =>
                        <option key={medium} value={medium}>{medium}</option>
                    )}
                    <option value='イベント'>イベント</option>
                </select>
                {(information[idMapping('反響媒体')] === '紹介' && information.introduction_person_category)
                    ? <div className="ms-2">紹介者:{safeFormate(information.introduction_person_category)}</div> :
                    (information[idMapping('反響媒体')] === '紹介' && !information.introduction_person_category) ?
                        <div className="bg-primary text-white py-1 px-2 rounded" style={{ ...labelStyle, width: 'fit-content', cursor: 'pointer' }}
                            onClick={() => setShowDetail('medium')}>紹介者を入力</div> : ''}
                {(information[idMapping('反響媒体')] === 'イベント' && information.customized_input_01JRCT12N9X24PCQ5QZPAYKB93)
                    ? <div className="ms-2">イベント名:{safeFormate(information.customized_input_01JRCT12N9X24PCQ5QZPAYKB93)}</div> :
                    (information[idMapping('反響媒体')] === 'イベント' && !information.customized_input_01JRCT12N9X24PCQ5QZPAYKB93) ?
                        <div className="bg-primary text-white py-1 px-2 rounded" style={{ ...labelStyle, width: 'fit-content', cursor: 'pointer' }}
                            onClick={() => setShowDetail('event')}>イベント名を入力</div> : ''}
            </div></>
    )
}

export default memo(TableMedium, (prevProps, nextProps) => {
    // 1. idMappingを使って、対象となるキー名を取得
    const mediumKey = prevProps.idMapping('反響媒体');

    // 2. このコンポーネントの表示・条件分岐に直接関係する information のキーだけを監視する
    const fieldsToCheck = [
        mediumKey,                                      // 反響媒体の値
        'introduction_person_category',                 // 紹介者
        'customized_input_01JRCT12N9X24PCQ5QZPAYKB93'   // イベント名
    ];

    for (const field of fieldsToCheck) {
        if (prevProps.information[field] !== nextProps.information[field]) {
            return false;
        }
    }
    if (prevProps.mediumArray.length !== nextProps.mediumArray.length) return false;
    if ((prevProps.options?.length ?? 0) !== (nextProps.options?.length ?? 0)) return false;

    return true;
});