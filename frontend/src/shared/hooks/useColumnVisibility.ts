import { useCallback, useMemo } from 'react';
import { useUserState } from '../userState/UserStateProvider';
import type { UserStateKey } from '../userState/keys';

/**
 * 表に出す列をチェックボックスで選ぶ（v2.2.367 新規。土地情報から。イベントの顧客一覧（event/EventList.tsx の columnVisible）と同じ考え方を共通にしたもの）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 選んだ列は人ごとに残す（user_state の 'columns.<画面>'。shared/userState/keys.ts と ② の USER_STATE_KEYS に名前を足すこと）。
 * ⚠️ 残すのは「選び直した列」だけ。書いていない列は hidden（はじめは出さない）のとおり。⚠️ 列を足しても、残した選び方はそのまま使える。
 * ⚠️ fixed の列は外せない（チェックボックスも出さない）。
 * ⚠️ 選ぶ欄は shared/ui/ColumnToggle.tsx。
 *
 * @example
 *   const COLUMNS: ColumnDef<'price' | 'company'>[] = [{ key: 'price', label: '価格', fixed: true }, { key: 'company', label: '掲載会社', hidden: true }];
 *   const cols = useColumnVisibility(COLUMNS, 'columns.estate');
 *   cols.visibleColumns.map((c) => <th key={c.key}>{c.label}</th>)
 *   <ColumnToggle columns={COLUMNS} visible={cols.visible} onToggle={cols.toggle} onReset={cols.reset} />
 * ─────────────────────────────────────────────
 */
export interface ColumnDef<K extends string> {
    key: K;
    label: string;
    /** はじめは出さない */
    hidden?: boolean;
    /** 外せない */
    fixed?: boolean;
}

/** 列の選び方を残す名前（'columns.' で始まるもの） */
export type ColumnStateKey = Extract<UserStateKey, `columns.${string}`>;

export const useColumnVisibility = <K extends string>(columns: readonly ColumnDef<K>[], stateKey: ColumnStateKey) => {
    const [saved, setSaved] = useUserState(stateKey, {});
    const visible = useMemo(
        () => Object.fromEntries(columns.map((c) => [c.key, c.fixed === true || (saved[c.key] ?? !c.hidden)])) as Record<K, boolean>,
        [columns, saved],
    );
    const visibleColumns = useMemo(() => columns.filter((c) => visible[c.key]), [columns, visible]);
    const toggle = useCallback((key: K) => setSaved({ ...saved, [key]: !visible[key] }), [saved, setSaved, visible]);
    /** はじめの形に戻す */
    const reset = useCallback(() => setSaved({}), [setSaved]);
    return { visible, visibleColumns, toggle, reset };
};
