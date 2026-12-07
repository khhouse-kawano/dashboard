import React from 'react';
import MapScreen from './MapScreen';

/**
 * 反響MAP（建売）。⚠️ v2.2.352 から中身は MapScreen.tsx（3つの事業で共通）。ここは建売の違いだけ。
 * ⚠️ 店舗の選択肢は名前に「係」が入るものだけ。ブランドの絞り込みは無い（v2.2.351 までと同じ）。
 */
const MapKaeru: React.FC = () => (
    <MapScreen
        division="spec"
        phaseLabels={{ lead: '全反響', interview: '来場・物件案内', contract: '契約者' }}
        shopFilter={(s) => s.includes('係')}
    />
);

export default MapKaeru;
