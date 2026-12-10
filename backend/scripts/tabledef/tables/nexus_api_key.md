---
table: nexus_api_key
title: Nexus の API の鍵
business: common
source: 改修
---
Nexus（社内の別システム）に顧客・担当営業を渡す API（② の GET /api/nexus）の鍵（v2.2.375）。1行が1つの鍵。
発行・一覧・無効化は ② の CLI（src/cli/issueNexusKey.ts）だけで、画面は無い。Nexus は「Authorization: Bearer 鍵」を付けて送る。
⚠️ 鍵そのものは残さない（ハッシュだけ）。控え忘れたら発行し直す。⚠️ 分析DB には写さない。

## 列
- id: 連番（自動採番）。無効にするときに CLI で指定する番号
- label: 用途（例 Nexus 本番）
- scope: 読める表（nexus＝表 nexus／staff＝担当営業 staff_list／master＝注文の顧客DB master_data）。1つの鍵で1つの表
- key_hash: 鍵の SHA-256（16進64文字）。届いた鍵のハッシュとこれを照らす
- key_prefix: 鍵の先頭（nxk_ と6文字）。一覧・ログで鍵を見分ける用
- created_at: 発行した日時（日本時間）
- expires_at: 有効期限（日本時間）。空は無期限（既定）
- revoked_at: 無効にした日時（日本時間）。空は有効
- last_used_at: 最後に使われた日時（日本時間）
