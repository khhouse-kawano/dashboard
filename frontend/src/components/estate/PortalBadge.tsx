import React from 'react';
import { portalStyle, siteLabel } from './estateTypes';

/**
 * ポータルの印（v2.2.367 新規）。アットホームは赤の「at」、SUUMO は緑の「S」、HOME'S は橙の「H」の丸。
 * ⚠️ 地図のピン・小窓は DOM で作るので portalBadgeEl（同じ見た目）を使う。⚠️ 見た目は style で持つ（CSS の接頭辞を増やさない）。
 */
const base = (color: string, size: number): React.CSSProperties => ({
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none',
    width: size, height: size, borderRadius: '50%', background: color, color: '#fff',
    fontSize: Math.round(size * 0.5), fontWeight: 800, fontFamily: 'Arial, sans-serif', lineHeight: 1, letterSpacing: '-0.5px',
});

type Props = { site: string; size?: number; withLabel?: boolean };

const PortalBadge: React.FC<Props> = ({ site, size = 18, withLabel = false }) => {
    const s = portalStyle(site);
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }} title={siteLabel(site)}>
            <span style={base(s.color, size)} aria-hidden="true">{s.short}</span>
            {withLabel ? siteLabel(site) : <span className="visually-hidden">{siteLabel(site)}</span>}
        </span>
    );
};

/** 地図用（DOM）。⚠️ 文字は textContent で入れる */
export const portalBadgeEl = (site: string, size = 16): HTMLSpanElement => {
    const s = portalStyle(site);
    const el = document.createElement('span');
    Object.assign(el.style, {
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none',
        width: `${size}px`, height: `${size}px`, borderRadius: '50%', background: s.color, color: '#fff',
        fontSize: `${Math.round(size * 0.5)}px`, fontWeight: '800', fontFamily: 'Arial, sans-serif', lineHeight: '1',
    });
    el.textContent = s.short;
    el.title = siteLabel(site);
    return el;
};

export default PortalBadge;
