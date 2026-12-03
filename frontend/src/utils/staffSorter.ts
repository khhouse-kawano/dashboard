/**
 * ⚠️ v2.2.334 担当営業の並び順（役職順 → 社員番号順）は shared/sort/staffSorter.ts に移した。
 *   今までの読み込み先（utils/staffSorter）のまま動くように、ここから渡し直している。新しく使うときは shared から読み込む。
 */
export { staffSorter } from '../shared/sort/staffSorter';
