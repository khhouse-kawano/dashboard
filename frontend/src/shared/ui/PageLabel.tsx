import React from 'react';
import BookmarkStar from './BookmarkStar';
import HintBubble from './HintBubble';
import { useOnceStyle } from './useOnceStyle';

/**
 * 画面の上のラベル「見出し　メニュー名」とブックマークの☆（v2.2.342 新規）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 見た目だけの部品。どの画面のラベルかは components/menu/MenuPageLabel.tsx が menu_item から決めて渡す（App.tsx で1回だけ置く）。
 *   ⚠️ 各画面が自分で置かない（画面の名前はここに出るので、画面の中に機能名の見出しを書かない）。
 * ⚠️ 見出しは小さく薄い灰色、メニュー名は大きく太い濃い色（メリハリ）。☆は名前のすぐ右。
 * ⚠️ ☆にマウスを乗せると、薄い吹き出しで使い方を出す（HintBubble）。
 * ⚠️ クラス名の接頭辞は pl_。⚠️ テストは .pl_bar・.pl_heading・.pl_label を見る。
 *
 * @example
 *   <PageLabel heading="数値管理" label="全社報告用フォーマット" icon={<i className="fa-solid fa-rainbow" />}
 *              bookmarked={false} onToggleBookmark={() => …} />
 * ─────────────────────────────────────────────
 */
type Props = {
    heading: string;
    label: string;
    /** 名前の左のアイコン（左のメニューと同じもの）。⚠️ 無ければ出さない */
    icon?: React.ReactNode;
    bookmarked: boolean;
    onToggleBookmark: () => void;
    /** 名前の右に出すもの（ページの切り替えボタンなど） */
    extra?: React.ReactNode;
};

export const PAGE_LABEL_CSS = `
.pl_bar { flex: none; display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; padding: 8px 16px 4px; min-height: 36px; }
.pl_heading { font-size: 12px; font-weight: 600; color: #94a3b8; letter-spacing: .06em; white-space: nowrap; }
.pl_name { display: inline-flex; align-items: center; gap: 8px; margin: 0; font-size: 17px; font-weight: 700; color: #1e293b;
           letter-spacing: .02em; line-height: 1.3; }
.pl_icon { color: #3b82f6; font-size: 14px; display: inline-flex; align-items: center; }
.pl_extra { display: inline-flex; align-items: center; gap: 6px; }
/* ⚠️ スマホは画面の上の帯（App.tsx の .header_sp。高さ 55px・固定）の ≡ の右に重ねる（ページの位置を動かさない） */
@media screen and (max-width: 768px) {
  .pl_fixed_sp { position: fixed; top: 0; left: 54px; right: 0; height: 55px; z-index: 101; display: flex; align-items: center; }
  .pl_fixed_sp .pl_bar { padding: 0 8px; min-height: 0; flex-wrap: nowrap; overflow: hidden; }
  .pl_fixed_sp .pl_name { font-size: 15px; white-space: nowrap; }
}
`;

const PageLabel: React.FC<Props> = ({ heading, label, icon, bookmarked, onToggleBookmark, extra }) => {
    useOnceStyle('page-label', PAGE_LABEL_CSS);
    return (
    <div className="pl_bar">
        <span className="pl_heading">{heading}</span>
        <h1 className="pl_name">
            {icon && <span className="pl_icon" aria-hidden="true">{icon}</span>}
            <span className="pl_label">{label}</span>
        </h1>
        <HintBubble text="クリックするとブックマークに登録されて簡単にアクセスできます">
            <BookmarkStar on={bookmarked} onClick={onToggleBookmark} label={label} />
        </HintBubble>
        {extra && <span className="pl_extra">{extra}</span>}
    </div>
    );
};

export default PageLabel;
