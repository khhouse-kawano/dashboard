/**
 * ユーザーごとの画面の状態の名前と形（v2.2.339）。
 *
 * ⚠️ ② の backend-express/src/features/userState.ts の USER_STATE_KEYS と同じ名前にすること（無い名前は ② が保存しない）。
 * ⚠️ 足すときは：ここに名前と形を足す → ② の USER_STATE_KEYS に足す → テーブル定義書（user_state の原稿）に書く。
 */
export type UserStateMap = {
    /** 左のメニューの閉じた見出し（{ 事業: { 見出し: false } }）。⚠️ 書いていない見出しは開いている（はじめは全部開いている） */
    'menu.headings': Record<string, Record<string, boolean>>;
    /** 左のメニューをアイコンだけの細い表示にしているか */
    'menu.collapsed': boolean;
    /** 左のメニューの幅（px。ドラッグで変える） */
    'menu.width': number;
};

export type UserStateKey = keyof UserStateMap;
