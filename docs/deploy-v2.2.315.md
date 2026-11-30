# デプロイ手順 v2.2.315　販促媒体別反響推移（注文）の「公式LINE」を「ALLGRIT」と表示

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・業務ガイド「反響推移（販促媒体別・店舗別）」 | ① DB `backend/scripts/sql/2026-11-30_update_log_2.2.315.sql` |
| 2 | 販促媒体別反響推移（注文）：媒体の「公式LINE」を「ALLGRIT」と表示する（表の行の見出し・グラフの凡例とツールチップ・数字を押したときの一覧の見出し）。数え方は変わらない | Dashboard（frontend の build） |

- v2.2.314 で全画面を「ALLGRIT」にそろえたときの取りこぼしです（20 画面を開いて確かめたとき、この画面にだけ 1 か所残っていた）。
- ② VPS・① PHP・表の変更はありません。

## 順序
```
1. GitHub で v2.2.315 を production へマージ（PR）
2. ① SQL：2026-11-30_update_log_2.2.315.sql   ← ⚠️ 1回だけ
3. Dashboard の画面を build してアップロード
```

### 手順2　【① SQL】
```bash
mysql < 2026-11-30_update_log_2.2.315.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```

### 手順3　【Dashboard の画面】
いつもどおり build して、アップロードします。
- 変えたファイル：`src/components/customerTrend/CustomerTrendOrder.tsx`・`src/shared/README.md`・`src/utils/version.ts`

## 終わったら（動作確認）
1. 注文営業で「販促媒体別反響推移」を開く。表の行に「公式LINE」が無く「ALLGRIT」がある。
2. 「グラフ」を開くと、凡例とツールチップも「ALLGRIT」。
3. ALLGRIT の行の数字を押すと、一覧の見出しが「ALLGRIT 2026/11 総反響」のようになる。

## 切り戻し
- 画面：前の build に戻す（この画面だけ「公式LINE」の表示に戻る）。
