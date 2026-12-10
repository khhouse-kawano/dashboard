/**
 * ユーザーごとの画面の状態の名前と形（v2.2.339）。
 *
 * ⚠️ ② の backend-express/src/features/userState.ts の USER_STATE_KEYS と同じ名前にすること（無い名前は ② が保存しない）。
 * ⚠️ 足すときは：ここに名前と形を足す → ② の USER_STATE_KEYS に足す → テーブル定義書（user_state の原稿）に書く。
 */
export type UserStateMap = {
    /**
     * 左のメニューの見出しの開閉（{ 事業: { 見出し: 開いているか } }）。⚠️ 書いていない見出しははじめの形
     *   （v2.2.340 から「他社動向」「システム管理」ははじめ閉じている。ほかは開いている。components/menu/Menu.tsx の DEFAULT_CLOSED）
     */
    'menu.headings': Record<string, Record<string, boolean>>;
    /** 左のメニューをアイコンだけの細い表示にしているか */
    'menu.collapsed': boolean;
    /** 左のメニューの幅（px。ドラッグで変える） */
    'menu.width': number;
    /**
     * v2.2.367 表に出す列（{ 列のキー: 出すか }）。⚠️ 書いていない列ははじめの形（列の hidden）。shared/hooks/useColumnVisibility.ts
     *   ⚠️ 名前は 'columns.<画面>'。画面を足すときはここと ② の USER_STATE_KEYS に足す。
     */
    'columns.estate': Record<string, boolean>;
    /** v2.2.376 顧客の編集の土地検索の表に出す列 */
    'columns.estateWish': Record<string, boolean>;
};

export type UserStateKey = keyof UserStateMap;
