import React from 'react';
import { useOnceStyle } from './useOnceStyle';

/**
 * ブックマークの☆ボタン（v2.2.342 新規）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 登録済み（on）は塗りつぶしの黄色い★、未登録は中が透けた枠線だけの☆。
 * ⚠️ tone="dark" は紺の背景（左のメニュー）の上で使う色。
 * ⚠️ 押したときの処理（② へ送る・知らせを出す）は呼んだ側（components/menu/BookmarkProvider.tsx の toggle）。
 * ⚠️ 使っている画面：画面の上のラベル（shared/ui/PageLabel.tsx）・左のメニューの項目
 *
 * @example
 *   <BookmarkStar on={isBookmarked(path)} onClick={() => toggle(item)} label="全社報告用フォーマット" />
 * ─────────────────────────────────────────────
 */
type Props = {
    on: boolean;
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
    /** 画面の名前（読み上げ・title に使う） */
    label: string;
    tone?: 'light' | 'dark';
    className?: string;
};

export const BOOKMARK_STAR_CSS = `
.bs_btn { appearance: none; border: none; background: transparent; padding: 2px 4px; line-height: 1; cursor: pointer;
          border-radius: 6px; display: inline-flex; align-items: center; justify-content: center; transition: transform .12s, color .12s; }
.bs_btn:hover { transform: scale(1.15); }
.bs_btn:focus-visible { outline: 2px solid #93c5fd; outline-offset: 1px; }
.bs_btn.is_light { color: #94a3b8; font-size: 16px; }
.bs_btn.is_light:hover { color: #f59e0b; }
.bs_btn.is_dark { color: rgba(255,255,255,.55); font-size: 11px; }
.bs_btn.is_dark:hover { color: #fcd34d; }
.bs_btn.is_on { color: #f59e0b; }
.bs_btn.is_dark.is_on { color: #fcd34d; }
@media (prefers-reduced-motion: reduce) { .bs_btn { transition: none; } .bs_btn:hover { transform: none; } }
`;

const BookmarkStar: React.FC<Props> = ({ on, onClick, label, tone = 'light', className = '' }) => {
    useOnceStyle('bookmark-star', BOOKMARK_STAR_CSS);
    const title = on ? `${label}のブックマークを外す` : `${label}をブックマークに登録`;
    return (
        <button
            type="button"
            className={`bs_btn is_${tone}${on ? ' is_on' : ''} ${className}`.trim()}
            aria-pressed={on}
            aria-label={title}
            onClick={onClick}
        >
            <i className={`${on ? 'fa-solid' : 'fa-regular'} fa-star`} aria-hidden="true"></i>
        </button>
    );
};

export default BookmarkStar;
