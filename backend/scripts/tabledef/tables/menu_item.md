---
table: menu_item
title: 左のメニューの項目
business: common
source: 改修
---
画面の左のメニューに出す項目（v2.2.339）。1行＝事業 × 項目1つ。
読むのは ② の GET menu_items（features/menuItems.ts）。画面は frontend/src/components/menu/（届かないときは画面の中の menuDefaults.ts で出す）。
⚠️ 元の原稿は frontend/src/components/menu/menuDefaults.ts。項目を足す・直すときはそこを直し、backend/scripts/menu/build-menu-sql.ts で SQL を作って版の update_log の SQL の末尾に入れる（原稿に無い項目は消える）。
⚠️ 見られる権限はメニューの入口だけ。ページの権限は各ページが守る。

## 列
- id: 連番
- category: 事業（order 注文営業 / spec 建売営業 / used 中古リノベ / realty 不動産企画係）
- menu_key: 項目の名前（事業の中で重ならない）。件数の札（未同期・来場未入力など）もこれで付ける
- heading: 見出し（例 数値管理・顧客管理）。見出しを押すと開閉する
- heading_sort: 見出しの並び（小さい順）
- sort: 項目の並び（小さい順）
- label: メニューに出す名前
- path: 開くページの URL（1段。例 /database）
- icon: Font Awesome のアイコン名（例 fa-magnifying-glass）
- authority: 見られる権限（カンマ区切り。空は全員）
- sp_show: 1 ＝ スマホのメニューにも出す
- match_paths: 選ばれた表示にする URL（カンマ区切り。含んでいれば選ばれた表示。空は path で決める）
- exact_match: 1 ＝ URL が path と同じときだけ選ばれた表示 / 0 ＝ path を含んでいれば
- admin_mark: 1 ＝ 鍵の印を出す（見られる人を限った項目）
- pending: 1 ＝ 「移行中」の札を出す
- show_flag: 1 ＝ 出す / 0 ＝ 出さない
- updated_at: 最後に変えた日時
