# デプロイ手順 v2.2.312　全社報告用フォーマットを事業ごとの順に読む・「データ取得中」とスクロールの処理の共通化

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行・業務ガイド3本（全社報告用フォーマット／（建売営業）／（中古リノベ）に「読み込む順番」） | ① DB `backend/scripts/sql/2026-11-30_update_log_2.2.312.sql` |
| 2 | `company_year` に `part`（base・order・spec・used・realty）を足す。指定したときはその部分だけを返す（無ければ今までどおり全部） | ② VPS（features/company/index.ts・gateway/registry.ts の説明） |
| 3 | 全社報告用フォーマット：担当・店舗・予算 → ログイン中の事業の表の並びの順に、注文・建売・中古・不動産企画係を1つずつ読み、読んだ事業部から表に出す。まだの事業部・グループの行は「データ取得中」。ランキング・4半期サマリーは読み終えるまで押せない。共通の部品 `src/shared/`（新規）：`useNearBottom`（下までスクロールしたら続きを読む）を8画面に当てた（動きは変えない）・`DataLoading`（データ取得中の表示） | Dashboard（frontend の build） |

- 表の変更はありません。① PHP の変更もありません（`company_year` は v2.2.300 から GET の許可リスト・② へ送るリストに入っている）。
- ⚠️ ② を画面より先に上げてください。画面だけ先に上げると、② が `part` を知らずに毎回全部を返します。画面はその中から要る部分だけを使うので数字は正しく開けますが、全部を5回読むので遅くなります。
- 送る量（ローカル 2026年5月期）：1回 702KB → 5回に分けて合計 703KB（合計は同じ。最初の表が早く出る）。

## 順序
```
1. GitHub で v2.2.312 を production へマージ（PR）
2. ① SQL：2026-11-30_update_log_2.2.312.sql   ← ⚠️ 1回だけ
3. ② VPS
4. Dashboard の画面を build してアップロード
```

### 手順2　【① SQL】
```bash
mysql < 2026-11-30_update_log_2.2.312.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```

### 手順3　【② VPS】
```bash
cd ~/dashboard
git fetch --depth 1 origin production
git checkout FETCH_HEAD
git log -1 --oneline
```
```bash
dcp build express-api
```
```bash
dcp up -d express-api
dcp ps express-api
```
- `git log` が v2.2.312 のマージのコミットならよいです。`STATUS` が `Up` のまま続けばよいです（`Restarting` なら `dcp logs --tail 60 express-api`）。
- ⚠️ `git pull` は使わない。⚠️ `dcp` を使う。

確認（トークン無しで 401 なら ② まで届いています）：
```bash
curl -s -o /dev/null -w '%{http_code}\n' 'https://khg-marketing.info/dashboard/api/gateway/?request=company_year&year=2026&part=order'
```

### 手順4　【Dashboard の画面】
いつもどおり build して、アップロードします。
- 新しいファイル：`src/shared/hooks/useNearBottom.ts`・`src/shared/ui/DataLoading.tsx`・`src/shared/README.md`
- 変えたファイル：
  - `src/components/company/Company.tsx`・`CompanyTable.tsx`・`CompanyToolbar.tsx`・`companyAggregate.ts`・`companyTypes.ts`
  - スクロールを共通化：`database/DatabaseBroker.tsx`・`header/system/SatBaseDatabase.tsx`・`landAcquisition/LandDeals.tsx`・`landAcquisition/LandVendors.tsx`・`header/event/EventBudget.tsx`・`insideSales/InsideSales.tsx`・`realty/buy/LeadBuy.tsx`・`realty/sell/LeadSell.tsx`
  - `src/utils/version.ts`

## 終わったら（動作確認）
1. 注文営業で「全社報告用フォーマット」を開く。開発者ツールで `request=company_year` の GET が `part=base → order → spec → used → realty` の順に出る。
2. 読んでいる途中、まだの事業部に「（事業部の名前）：データ取得中…」が出て、読み終えると数字に変わる。グループ予算・実績は最後に出る。
3. 読み終えたあと、数字が前の版と同じ（いくつかの事業部・店舗で見比べる）。期を変えても同じ順で読み直す。
4. 建売営業・中古リノベ・不動産企画係でも、自分の事業から先に読む。
5. 媒介獲得台帳・SatBaseサマリー・仕入案件一覧・業者マスタ・売り反響・買い反響で、下までスクロールすると続きが出る（今までどおり）。

## 切り戻し
- 画面：前の build に戻せば、1回で全部を読む形に戻ります。
- ② ：`part` を足しただけなので、前の画面にも影響しません（戻さなくてよい）。
