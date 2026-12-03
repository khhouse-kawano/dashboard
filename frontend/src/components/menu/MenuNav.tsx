import React from 'react';
import { headingsOf, isClaudeSpark } from './menuDefaults';
import ClaudeSpark from '../header/claude/ClaudeSpark';
import type { MenuDef } from './menuDefaults';

/**
 * 左のメニューの見出しと項目（v2.2.339）。
 *
 * ⚠️ 見出しを押すと開閉する（アコーディオン）。⚠️ はじめは全部開いている。閉じた見出しは isOpen が false を返す（ユーザーごとに残る）。
 * ⚠️ アイコンだけの表示（collapsed）では見出しを出さず、区切りの線だけにする。項目は全部出す（名前はマウスを乗せると出る）。
 * ⚠️ 件数の札（badges）は、アイコンだけの表示では赤い点にする。
 */
type Props = {
    items: MenuDef[];
    collapsed: boolean;
    isOpen: (heading: string) => boolean;
    onToggle: (heading: string) => void;
    isActive: (item: MenuDef) => boolean;
    badgesOf: (item: MenuDef) => string[];
    onNavigate: (path: string) => void;
};

const MenuNav: React.FC<Props> = ({ items, collapsed, isOpen, onToggle, isActive, badgesOf, onNavigate }) => (
    <>
        {headingsOf(items).map((heading, index) => {
            const group = items.filter((i) => i.heading === heading);
            const open = collapsed || isOpen(heading);
            const groupId = `mn_group_${index}`;
            return (
                <div className="mn_group" key={heading}>
                    {collapsed
                        ? index > 0 && <div className="mn_sep" role="separator" aria-label={heading} />
                        : (
                            <button type="button" className="mn_head" aria-expanded={open} aria-controls={groupId} onClick={() => onToggle(heading)}>
                                {heading}
                                <i className="fa-solid fa-chevron-down mn_chev" aria-hidden="true"></i>
                            </button>
                        )}
                    {open && (
                        <div id={groupId} className="mn_group">
                            {group.map((item) => {
                                const active = isActive(item);
                                const badges = badgesOf(item);
                                return (
                                    <div
                                        key={item.key}
                                        className={`mn_item category_menu ${active ? 'selected' : ''}`}
                                        role="link"
                                        tabIndex={0}
                                        aria-current={active ? 'page' : undefined}
                                        title={collapsed ? item.label : undefined}
                                        onClick={() => onNavigate(item.path)}
                                        onKeyDown={(e) => { if (e.key === 'Enter') onNavigate(item.path); }}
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
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            );
        })}
    </>
);

export default MenuNav;
