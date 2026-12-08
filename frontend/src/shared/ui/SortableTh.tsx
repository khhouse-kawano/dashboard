import React from 'react';
import { useOnceStyle } from './useOnceStyle';

/**
 * 押すと並べ替える表の見出し（v2.2.355 新規。アクセス記録・Meta 広告の表から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 並べ替えていない列にも薄い ⇅ を出して、押せることが分かるようにする。並べ替えている列は ▲（少ない順）／▼（多い順）を青で。
 * ⚠️ 見た目（背景・文字・余白）は呼ぶ側の th のクラス（className）で決める。ここは押せる見た目と印だけ（接頭辞 st_）。
 * ⚠️ 並べ替えの状態は呼ぶ側が持つ（shared/hooks/useSortable.ts の mark をそのまま渡せる）。
 *
 * @example
 *   const { sorted, toggle, mark } = useSortable(rows, { key: 'views', dir: 'desc' });
 *   <SortableTh className="al_th" label="開いた回数" mark={mark('views')} onClick={() => toggle('views')} numeric />
 * ─────────────────────────────────────────────
 */
const CSS = `
.st_th { cursor: pointer; user-select: none; }
.st_th:hover { background: #eef2f7; }
.st_th:focus-visible { outline: 2px solid #93c5fd; outline-offset: -2px; }
.st_icon { margin-left: 4px; font-size: 10px; color: #cbd5e1; }
.st_icon.is_active { color: #2563eb; }
`;

type Props = {
    label: React.ReactNode;
    /** '▲'（少ない順）・'▼'（多い順）・''（並べ替えていない） */
    mark: string;
    onClick: () => void;
    className?: string;
    /** 数の列（右寄せのクラス名を足す。呼ぶ側の CSS の名前） */
    numClass?: string;
    style?: React.CSSProperties;
    title?: string;
    /** 見出しが2段のときの縦のつなぎ（v2.2.358。競合サマリーの「競合他社名」） */
    rowSpan?: number;
};

const SortableTh: React.FC<Props> = ({ label, mark, onClick, className = '', numClass, style, title, rowSpan }) => {
    useOnceStyle('sortable-th', CSS);
    return (
        <th className={[className, numClass ?? '', 'st_th'].filter(Boolean).join(' ')} style={style} tabIndex={0} rowSpan={rowSpan}
            title={title ?? 'クリックで並べ替え'} aria-sort={mark === '▲' ? 'ascending' : mark === '▼' ? 'descending' : undefined}
            onClick={onClick} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}>
            {label}<span className={`st_icon${mark ? ' is_active' : ''}`} aria-hidden="true">{mark || '⇅'}</span>
        </th>
    );
};

export default SortableTh;
