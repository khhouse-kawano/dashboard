/**
 * 一覧の物件に「新着」「値下げ」「更新」「取得済み」の小さな目印を重ねる（v2.2.364）。
 * ⚠️ 表示中のページの見た目を変えるだけ。サイトへは何も送らない・ページを動かさない。
 * ⚠️ クラス名は ec-mark（拡張機能の接頭辞）。サイトの CSS と重ならないように、見た目はここの <style> で持つ。
 */
import type { ItemResult } from '../shared/types';

type Kind = 'new' | 'down' | 'updated' | 'same';
const LABEL: Record<Kind, { text: string; title: string }> = {
  new: { text: '新着', title: '土地情報DB：初めて取り込んだ物件' },
  down: { text: '値下げ', title: '土地情報DB：前に取り込んだときより価格が下がった物件' },
  updated: { text: '更新', title: '土地情報DB：前に取り込んだときから項目が変わった物件' },
  same: { text: '取得済み', title: '土地情報DB：取り込み済みで変化の無い物件' },
};

const STYLE_ID = 'ec-mark-style';
const CSS = `
.ec-mark { display: inline-block; margin-left: 6px; padding: 1px 6px; border-radius: 4px; font-size: 11px; font-weight: bold;
           line-height: 1.6; vertical-align: middle; color: #fff; white-space: nowrap; font-family: sans-serif; }
.ec-mark--new { background: #c62828; }
.ec-mark--down { background: #ef6c00; }
.ec-mark--updated { background: #1565c0; }
.ec-mark--same { background: #9e9e9e; }
`;

const kindOf = (r: ItemResult): Kind => (r.result === 'new' ? 'new' : r.priceDown ? 'down' : r.result === 'updated' ? 'updated' : 'same');

/** 物件ごとの結果の目印を付ける。同じ目印が付いていれば触らない（DOM の変化を増やさない） */
export const applyMarks = (marks: Map<string, Element>, results: Map<string, ItemResult>) => {
  if (results.size === 0) return;
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }
  for (const [id, el] of marks) {
    const result = results.get(id);
    if (!result) continue;
    const kind = kindOf(result);
    const current = el.querySelector(':scope > .ec-mark') as HTMLElement | null;
    if (current?.dataset.kind === kind) continue;
    current?.remove();
    const mark = document.createElement('span');
    mark.className = `ec-mark ec-mark--${kind}`;
    mark.dataset.kind = kind;
    mark.textContent = LABEL[kind].text;
    mark.title = LABEL[kind].title;
    el.appendChild(mark);
  }
};
