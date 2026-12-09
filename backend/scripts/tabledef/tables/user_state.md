---
table: user_state
title: ユーザーごとの画面の状態
business: common
source: 改修
---
ログインしている人ごとに、画面の状態を覚えておく表（v2.2.339）。1行＝人 × 状態1つ。
読むのは ② の GET user_state、書くのは POST user_state_save（features/userState.ts）。誰の状態かはトークンで決める（画面から人を指定できない）。
画面は frontend/src/shared/userState/（useUserState）。ブラウザにも写しを残し、② に届かないときは写しで動く。
⚠️ 使える名前（state_key）は ② の USER_STATE_KEYS と画面の keys.ts に書いたものだけ。新しい状態を覚えさせるときは両方に足す。
⚠️ 1つの中身は 16KB まで。

## 列
- staff_id: ログインしている人（staff.id）
- state_key: 状態の名前。menu.headings（左のメニューの閉じた見出し）・menu.collapsed（アイコンだけの表示）・menu.width（左のメニューの幅）・columns.estate（v2.2.367〜 土地情報の表に出す列。選び直した列だけ { 列: 出すか }）
- value: 状態の中身（JSON）。例 menu.headings は事業ごとの閉じた見出し、menu.width は幅（px）
- updated_at: 最後に変えた日時
