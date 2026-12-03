import React from 'react';

/**
 * Claude の spark（放射状の印）だけのアイコン（v2.2.340。左のメニューの「Claudeによる分析」「Claudeによる競合分析」）。
 *
 * ⚠️ 色は文字の色（currentColor）。左のメニューでは白。
 * ⚠️ 公式の画像ではなく、形をまねて線で描いたもの（リポジトリに spark だけの画像が無いため）。公式の SVG が手に入ったら差し替える。
 * ⚠️ 「Claude」の文字入りのロゴは ClaudeIcon.tsx（画像）。
 */
const RAYS: { deg: number; len: number }[] = [
    { deg: 0, len: 10.5 }, { deg: 31, len: 8.5 }, { deg: 58, len: 10 }, { deg: 92, len: 8 },
    { deg: 121, len: 10.5 }, { deg: 150, len: 8.5 }, { deg: 182, len: 10 }, { deg: 211, len: 8 },
    { deg: 239, len: 10.5 }, { deg: 270, len: 8.5 }, { deg: 301, len: 10 }, { deg: 331, len: 8 },
];

const ClaudeSpark: React.FC<{ size?: number; className?: string }> = ({ size = 14, className }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
        <g stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
            {RAYS.map(({ deg, len }) => {
                const r = (deg * Math.PI) / 180;
                return <line key={deg} x1={12 + Math.cos(r) * 1.2} y1={12 + Math.sin(r) * 1.2} x2={12 + Math.cos(r) * len} y2={12 + Math.sin(r) * len} />;
            })}
        </g>
    </svg>
);

export default ClaudeSpark;
