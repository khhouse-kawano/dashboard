/**
 * 反響媒体の表示名をそろえる（v2.2.314）。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ 「公式LINE」と「ALLGRIT」は同じ媒体で、画面にはすべて「ALLGRIT」と出す（2026-11-30 の指示）。
 *   DB の値は変えていない。表記がテーブルごとに違うまま残っている。
 *       媒体マスタ（medium_list・medium_kaeru）・予算 … 公式LINE
 *       反響（inquiry_customer）                  … ALLGRIT
 *       顧客DB（master_data・master_data_kaeru）   … ALLGRIT と 公式LINE の両方
 *
 * 使い方
 *   表示     <td>{mediumLabel(item.medium)}</td>
 *   選択肢   <option value={m.medium}>{mediumLabel(m.medium)}</option>
 *            ⚠️ value は DB の値のまま（公式LINE）。変えると保存した値がマスタ・予算と合わなくなる
 *   絞り込み mediumIncludes(item.medium, selected)   … どちらの名前で入っていても当たる
 *
 * ⚠️ ② の顧客DBの絞り込み（backend-express/src/features/database/list.ts の mediumIncludes）と同じ考え方。
 *   片方だけ直すと、② が落ちたとき（画面の予備の絞り込み）だけ件数が変わる。
 * ⚠️ 分析の画面（媒体別反響推移・予算シミュレーター）は、それぞれ自前で ALLGRIT にまとめている。
 * ─────────────────────────────────────────────
 */

/** 表示名にそろえる別名（DB の値 → 画面の名前） */
const MEDIUM_ALIASES: ReadonlyArray<readonly [string, string]> = [['公式LINE', 'ALLGRIT']];

/** 画面に出す媒体名。⚠️ 「ALLGRIT、イベント」のように複数入っている値も、その中の名前を置き換える */
export const mediumLabel = (value: string | null | undefined): string =>
    MEDIUM_ALIASES.reduce((text, [from, to]) => text.split(from).join(to), value ?? '');

/** 媒体の部分一致。⚠️ 両方を表示名にそろえてから比べる（選んだのが「公式LINE」でも ALLGRIT の顧客が当たる） */
export const mediumIncludes = (value: string | null | undefined, selected: string): boolean =>
    selected === '' || mediumLabel(value).includes(mediumLabel(selected));
