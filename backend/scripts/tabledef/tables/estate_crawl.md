---
table: estate_crawl
title: 土地情報DB 巡回（一覧を最後まで見た回）
business: common
source: 改修
---
土地情報DB の一覧（ポータル×一覧の URL）を、1ページ目から最後のページまで抜けなく見た回の記録（v2.2.376）。1回の巡回＝1行。
書くのは ② features/estateDb/crawl.ts（request estate_import で最後のページを受けたとき）。読むのは同じ crawl.ts（売却済みの判定・request estate_crawl_status＝土地情報の画面の「巡回の状況」）。
⚠️ 巡回の終わりは拡張機能の申告ではなく、estate_import_log で同じ社員の1ページ目から後に 1〜最後のページがそろっていることで決める。同じ1ページ目の回は1行だけ（最後のページを送り直しても増えない）。
⚠️ 売却済み：同じ一覧の新しい2回の巡回のうち古いほうの started_at より前にしか見ていない販売中の物件を ended にする（2回続けて出てこなかった物件）。

## 列
- id: 連番
- site: サイト（athome アットホーム／suumo SUUMO／homes HOME'S）
- list_key: 一覧（一覧ページの URL からページ番号と1ページの件数の指定（SUUMO の pc・アットホームの limit）を除いたもの。estate_listing.last_list_key・estate_import_log.list_key と同じ形）
- pref: 一覧の都道府県（URL のローマ字、SUUMO は ta の都道府県コードから。分からなければ空）
- pages: ページの数（最後のページ番号）
- items: この回に出てきた物件の数（その一覧が最後に出てきた一覧で、1ページ目のあとに確かめた物件）
- sold_count: この回で売却済みにした物件の数
- started_at: 1ページ目を受けた日時（日本時間）
- finished_at: 最後のページを受けた日時（日本時間）
- staff_id: 巡回した社員（staff.id）
