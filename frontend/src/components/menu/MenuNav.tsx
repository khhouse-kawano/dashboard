import React from 'react';
import { headingsOf, isClaudeSpark } from './menuDefaults';
import ClaudeSpark from '../header/claude/ClaudeSpark';
import BookmarkStar from '../../shared/ui/BookmarkStar';
import type { MenuDef } from './menuDefaults';

/**
 * 左のメニューの見出しと項目（v2.2.339）。
 *
 * ⚠️ 見出しを押すと開閉する（アコーディオン）。⚠️ はじめは全部開いている。閉じた見出しは isOpen が false を返す（ユーザーごとに残る）。
 * ⚠️ アイコンだけの表示（collapsed）では見出しを出さず、区切りの線だけにする。項目は全部出す（名前はマウスを乗せると出る）。
 * ⚠️ 件数の札（badges）は、アイコンだけの表示では赤い点にする。
 * ⚠️ v2.2.342 いちばん上に見出し「ブックマーク」（BOOKMARK_HEADING）。登録した画面（bookmarks）を登録した順に出す。
 *   ⚠️ 各項目の☆はマウスを乗せたときだけ出す（登録済みはいつも黄色の★）。☆を押しても画面は移らない（stopPropagation）。
 * ⚠️ v2.2.351 ブックマークの下に小見出し「よく使う画面」（★とは別のアイコン）と、その項目（frequent。Menu.tsx が選ぶ。最大5つ）。
 *   ⚠️ それまでの「☆をクリックするとブックマーク登録されて便利」の吹き出しはやめた（2026-12-04 の指示）。
 *   ⚠️ ブックマークもよく使う画面も無いときは、見出しだけ出す（アイコンだけの表示では出さない）。
 */
type Props = {
    items: MenuDef[];
    /** ブックマークした項目（登録した順。⚠️ items の中のもの） */
    bookmarks: MenuDef[];
    /** よく使う画面（多い順。⚠️ ブックマーク済みは Menu.tsx で外してある） */
    frequent: MenuDef[];
    collapsed: boolean;
    isOpen: (heading: string) => boolean;
    onToggle: (heading: string) => void;
    isActive: (item: MenuDef) => boolean;
    badgesOf: (item: MenuDef) => string[];
    onNavigate: (path: string) => void;
    isBookmarked: (path: string) => boolean;
    onToggleBookmark: (item: MenuDef) => void;
};

/** いちばん上の見出し（v2.2.342）。⚠️ 開閉の状態（user_state の menu.headings）もこの名前で残る */
export const BOOKMARK_HEADING = 'ブックマーク';

const MenuNav: React.FC<Props> = ({ items, bookmarks, frequent, collapsed, isOpen, onToggle, isActive, badgesOf, onNavigate, isBookmarked, onToggleBookmark }) => {
    const renderItem = (item: MenuDef) => {
        const active = isActive(item);
        const badges = badgesOf(item);
        const marked = isBookmarked(item.path);
        return (
            <div
                key={item.key}
                className={`mn_item category_menu ${active ? 'selected' : ''}`}
                role="link"
                tabIndex={0}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                onClick={() => onNavigate(item.path)}
                onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) onNavigate(item.path); }}
            >
                {/* ⚠️ v2.2.340 Claude の画面は白い spark（header/claude/ClaudeSpark.tsx）。ほかは Font Awesome */}
                {isClaudeSpark(item.icon)
                    ? <span className="mn_icon"><ClaudeSpark size={13} /></span>
                    : <i className={`fa-solid ${item.icon} mn_icon`} aria-hidden="true"></i>}
                <span className="mn_label">{item.label}</span>
                {/* ⚠️ v2.2.305 「管理者専用」は鍵のアイコン（ヘッダーのメニューの見られる人を限った項目と同じ印） */}
                {item.admin && <i className="fa-solid fa-lock mn_lock" title="管理者専用" aria-label="管理者専用"></i>}
                {item.pending && <span className="mn_pending">移行中</span>}
                {badges.length > 0 && (collapsed
                    ? <span className="mn_dot" aria-label={badges.join('・')}></span>
                    : <span className="mn_badges">{badges.map((b) => <span key={b} className="mn_badge">{b}</span>)}</span>)}
                {/* ⚠️ v2.2.342 ブックマークの☆（押しても画面は移らない） */}
                {!collapsed && (
                    <BookmarkStar
                        on={marked}
                        tone="dark"
                        label={item.label}
                        className={`mn_star${marked ? ' is_marked' : ''}`}
                        onClick={(e) => { e.stopPropagation(); onToggleBookmark(item); }}
                    />
                )}
            </div>
        );
    };

    /** ブックマークの見出しの中が空か（⚠️ アイコンだけの表示では、空なら見出しごと出さない。区切りの線もこれで決める） */
    const bookmarkEmpty = bookmarks.length === 0 && frequent.length === 0;

    const renderGroup = (heading: string, group: MenuDef[], index: number, extra?: React.ReactNode) => {
        const open = collapsed || isOpen(heading);
        const groupId = `mn_group_${index}`;
        if (collapsed && group.length === 0 && extra === undefined) return null;
        return (
            <div className={`mn_group${heading === BOOKMARK_HEADING ? ' mn_bookmarks' : ''}`} key={heading}>
                {collapsed
                    ? index > (bookmarkEmpty ? 1 : 0) && <div className="mn_sep" role="separator" aria-label={heading} />
                    : (
                        <button type="button" className="mn_head" aria-expanded={open} aria-controls={groupId} onClick={() => onToggle(heading)}>
                            {heading === BOOKMARK_HEADING && <i className="fa-solid fa-star mn_head_icon" aria-hidden="true"></i>}
                            {heading}
                            <i className="fa-solid fa-chevron-down mn_chev" aria-hidden="true"></i>
                        </button>
                    )}
                {open && (
                    <div id={groupId} className="mn_group">
                        {group.map(renderItem)}
                        {extra}
                    </div>
                )}
            </div>
        );
    };

    /** ⚠️ v2.2.351 ブックマークの中の「よく使う画面」。⚠️ 小見出しはアイコンだけの表示では出さない（項目のアイコンだけ並べる） */
    const frequentList = frequent.length === 0 ? undefined : (
        <div className="mn_group mn_frequent" role="group" aria-label="よく使う画面">
            {!collapsed && (
                <div className="mn_sub">
                    <i className="fa-solid fa-clock-rotate-left mn_sub_icon" aria-hidden="true"></i>よく使う画面
                </div>
            )}
            {frequent.map(renderItem)}
        </div>
    );

    return (
        <>
            {/* ⚠️ v2.2.342 ブックマークはいちばん上（数値管理より上）。⚠️ アイコンだけの表示で中が空なら出さない */}
            {renderGroup(BOOKMARK_HEADING, bookmarks, 0, frequentList)}
            {headingsOf(items).map((heading, index) => renderGroup(heading, items.filter((i) => i.heading === heading), index + 1))}
        </>
    );
};

export default MenuNav;
