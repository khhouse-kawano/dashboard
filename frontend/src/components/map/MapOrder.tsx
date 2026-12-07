import React from 'react';
import MapScreen from './MapScreen';

/**
 * 反響MAP（注文）。⚠️ v2.2.352 から中身は MapScreen.tsx（3つの事業で共通）。ここは注文の違いだけ。
 * ⚠️ 店舗の選択肢は「未設定」「全店舗」を除く。ブランドは店舗名の先頭2文字で絞る（v2.2.351 までと同じ）。
 */
const BRANDS = [
    { value: 'KH', label: 'KH' },
    { value: 'DJ', label: 'DJH' },
    { value: 'なご', label: 'なごみ' },
    { value: '2L', label: '2L' },
    { value: 'PG', label: 'PG HOUSE' },
    { value: 'JH', label: 'JH' },
];

const MapOrder: React.FC = () => (
    <MapScreen
        division="order"
        phaseLabels={{ lead: '全反響', interview: '来場済み', contract: '契約者' }}
        shopFilter={(s) => !s.includes('未設定') && !s.includes('全店舗')}
        brands={BRANDS}
    />
);

export default MapOrder;
