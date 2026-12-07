import React from 'react';
import { useOnceStyle } from '../ui/useOnceStyle';
import { PHASES, PHASE_COLORS, PHASE_ICONS } from './leadMapApi';
import type { MapPhase } from './leadMapApi';
import { LEAD_MAP_CSS } from './leadMapStyle';

/**
 * 反響MAP のフェーズの切り替え（総反響・来場・契約。v2.2.352 新規）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ アイコンつきのボタン。選んでいるボタンは地図のピンと同じ色で塗る（aria-pressed）。
 * ⚠️ 名前は呼ぶ側が決める（事業・画面で違う。反響MAP の画面は「全反響・来場済み・契約者」、チームサマリーは「総反響・来場・契約」）。
 * ⚠️ 押したら onChange。読み込み直しは呼ぶ側（state が変わると useLeadMapPoints が GET を送り直す）。
 *
 * @example
 *   <MapPhaseToggle value={phase} onChange={setPhase} labels={{ lead: '総反響', interview: '来場', contract: '契約' }} />
 * ─────────────────────────────────────────────
 */
type Props = {
    value: MapPhase;
    onChange: (phase: MapPhase) => void;
    labels: Record<MapPhase, string>;
    disabled?: boolean;
};

const MapPhaseToggle: React.FC<Props> = ({ value, onChange, labels, disabled }) => {
    useOnceStyle('lead-map', LEAD_MAP_CSS);
    return (
        <div className="lm_phases" role="group" aria-label="地図に出すお客様">
            {PHASES.map((p) => (
                <button key={p} type="button" className={`lm_phase${p === value ? ' is_on' : ''}`} aria-pressed={p === value}
                    disabled={disabled} style={{ '--lm-c': PHASE_COLORS[p].border } as React.CSSProperties} onClick={() => onChange(p)}>
                    <i className={`fa-solid ${PHASE_ICONS[p]}`} aria-hidden="true"></i>{labels[p]}
                </button>
            ))}
        </div>
    );
};

export default MapPhaseToggle;
