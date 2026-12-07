# デプロイ手順 v2.2.313　全社報告用フォーマットの読み込みを速くする

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行 | ① DB `backend/scripts/sql/2026-11-30_update_log_2.2.313.sql` |
| 2 | 全社報告用フォーマット：v2.2.312 で事業ごとの5つの読み込みを1つずつ待っていたのを、同時に送るようにする（表に出す順番・「データ取得中」の出方は v2.2.312 のまま） | Dashboard（frontend の build） |

- ⚠️ v2.2.312 のマージ（PR #438）に、この直しが入っていなかった（PR のあとに push したため）。v2.2.312 では、読み込みの待ち時間が5回分たまり、前より遅くなっていた。
- ② VPS・① PHP・表の変更はありません。

## 順序
```
1. GitHub で v2.2.313 を production へマージ（PR）
2. ① SQL：2026-11-30_update_log_2.2.313.sql   ← ⚠️ 1回だけ
3. Dashboard の画面を build してアップロード
```

### 手順2　【① SQL】
```bash
mysql < 2026-11-30_update_log_2.2.313.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```

### 手順3　【Dashboard の画面】
いつもどおり build して、アップロードします。
- 変えたファイル：`src/components/company/Company.tsx`・`src/utils/version.ts`

## 終わったら（動作確認）
1. 「全社報告用フォーマット」を開き、開発者ツールの Network で `request=company_year` の GET 5つが**同時に**始まる（1つ終わってから次、ではない）。
2. 表は今までどおり、自分の事業から順に「データ取得中」が数字に変わる。
3. v2.2.312 のときより、全部が出るまでが速い（v2.2.311 以前の1回で読む形と同じくらい）。

## 切り戻し
- 画面：前の build に戻す（v2.2.312 の1つずつ待つ形に戻る）。
