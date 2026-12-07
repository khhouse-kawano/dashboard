import React from 'react';
import MapScreen from './MapScreen';

/**
 * 反響MAP（中古リノベ）。⚠️ v2.2.352 から中身は MapScreen.tsx（3つの事業で共通）。ここは中古リノベの違いだけ。
 * ⚠️ 店舗は ② が返さないので、選択肢は固定の3つ。ブランドの絞り込みは無い（v2.2.351 までと同じ）。
 */
const SHOPS = ['買い:中古リノベ', '買い:ポータル', '売り:ポータル'];

const MapResale: React.FC = () => (
    <MapScreen
        division="used"
        phaseLabels={{ lead: '全反響', interview: '接触済み(店舗来場・物件案内・訪問査定)', contract: '契約者' }}
        fixedShops={SHOPS}
    />
);

export default MapResale;
