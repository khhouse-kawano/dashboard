デプロイ手順 v2.2.357　画面の上のブックマークの☆に枠とスクロールバーが出るのを直す（至急）

⚠️ v2.2.356 のあと（v2.2.357 のブランチは v2.2.356 から切ってある）。v2.2.356 と一緒に上げてよい。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行 | ① DB `backend/scripts/sql/2026-12-07_update_log_2.2.357.sql` |
| 2 | 世帯構成の部品（shared/market/HouseholdBreakdown.tsx）の CSS の接頭辞を `hb_` → `hh_` に変える | ① 画面 `frontend` |

- ② VPS・① PHP は変わらない。

## 原因
v2.2.356 で作った世帯構成の部品の CSS（`.hb_wrap { border …; overflow: auto; }`）が、ブックマークの☆を包む吹き出しの部品（shared/ui/HintBubble.tsx）の `.hb_wrap` と同じ名前だった。
マーケット情報の詳細やチームサマリー（市況情報）を一度開くとこの CSS が入り、どの画面でも☆に枠とスクロールバー（▲▼）が出た。

## 順序
```
1. GitHub で v2.2.357 を production へマージ（PR。v2.2.356 のあと）
2. ① SQL：2026-12-07_update_log_2.2.357.sql   ← 1回だけ
3. ① 画面：ビルドして上げる
```

### 手順2　【① SQL】
```bash
mysql < 2026-12-07_update_log_2.2.357.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```

### 手順3　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. 「チームサマリー」を開き、市況情報 →「人口・世帯」を出したあと、画面の上の名前の右の☆に枠・▲▼が無い。
2. 「マーケット情報」で「＋」→「人口・世帯」を開いたあとも同じ。世帯構成の内訳の表は今までどおり枠つき。

## 確かめたこと（ローカル）
- **画面（Playwright・ポート 3100）`bk/ui356.cjs` 29/29**：v2.2.356 の27項目に加え、世帯構成の部品が出たあとの☆（`.pl_bar .hb_wrap`）が `overflow: visible`・枠 0px（チームサマリー・マーケット情報の両方）。
- 型チェック（画面）。
- 業務ガイドの記事は直していない（画面の使い方は変わらない）。

## 次の版でやること
- CSS の接頭辞が重なっていないかを確かめる仕組み（`shared/` の接頭辞の一覧を README に持つなど）。

## 学ぶべき知識（この版の作業から）
### Docker
- 画面だけの直しは ② のコンテナを作り直さなくてよい（`dcp build` は要らない）。何が変わったかで手順を減らせる。
- `docker cp` → `docker exec … < /tmp/ul.sql` で update_log の1行をローカルにも入れる（版を上げるたびに同じ）。
- ローカルの DB の時計は UTC。update_log の date は SQL に書いた日付のまま入る。

### Linux
- `grep -r "hb_"` のように接頭辞で全体を探すと、同じ名前を使っている別のファイルがすぐ分かる（今回の原因）。
- `git checkout -b v2.2.357` は今いるブランチ（v2.2.356）から切る。前の版がマージ前でも、その上に積める。
- `git diff -- ファイル` で、レビューに出す差分だけを絞って出す。

### Express
- 今回 ② は変えていない。① の画面の直しだけで済むかを先に見分けると、デプロイの手間とリスクが減る。
- 画面の部品が増えても、② の request は変わらない（見た目の不具合は画面側で閉じる）。
- ② を変えない版でも、手順書には「② は変わらない」と書く（どちらのサーバーかを毎回明記する）。

### SQL
- update_log の `no` は AUTO_INCREMENT なので INSERT に書かない。
- `--default-character-set=utf8mb4` を付けないと日本語が落ちる。
- 確かめは `ORDER BY no DESC LIMIT 3` で直近だけを見る。

### React
- `<style>` で入れた CSS はページ全体に効く。接頭辞が別の部品と同じだと、その部品が一度表示されたあと、別の画面の見た目まで変わる（開いた順で出たり出なかったりする）。
- `useOnceStyle` は CSS を1回だけ入れて残すので、画面を移っても効き続ける。だから接頭辞の重なりが全画面に広がった。
- 見た目の不具合は Playwright の `getComputedStyle` で、実際に効いている値（overflow・border）を確かめられる。

---

## 変更したコード（レビュー用）

### frontend/src/shared/market/HouseholdBreakdown.tsx（全体）
```tsx
import React from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import ChartBlock from './ChartBlock';
import { HOUSEHOLD_GROUP_COLOR, INK, axisTick, formatCount, legendStyle, tooltipStyle } from './chartTheme';
import { HOUSE_KIND_LABELS } from './marketData';
import type { HouseholdDetailRow, HouseholdGroupRow } from './marketData';
import { useOnceStyle } from '../ui/useOnceStyle';

/**
 * 世帯構成（3つにまとめた横棒）と11区分の内訳表（v2.2.356 で market/MarketDetailModal.tsx から切り出した）。
 *
 * ⚠️ 行は marketData.ts の toHouseholds で作る。
 * ⚠️ 表の見た目は GoogleReview.tsx に合わせる（接頭辞 hh_。useOnceStyle で1回だけ入れる）。以前は react-bootstrap の Table（bordered striped）。
 * ⚠️ v2.2.357 接頭辞を hb_ から hh_ に変えた（hb_ は shared/ui/HintBubble.tsx が使っていて、.hb_wrap が重なり、画面の上のブックマークの☆に枠とスクロールバーが出た）。
 * 使っている画面：マーケット情報の詳細・チームサマリーの市況情報
 */
const CSS = `
.hh_title { font-size: 12px; font-weight: 600; color: ${INK.primary}; margin-bottom: 6px; }
.hh_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; background: #fff; }
.hh_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 11px; }
.hh_table th { position: sticky; top: 0; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 6px 10px; font-weight: 700; color: #4b5563; white-space: nowrap; text-align: left; }
.hh_table td { border-bottom: 1px solid #f1f5f9; padding: 5px 10px; }
.hh_table tr:last-child td { border-bottom: none; }
.hh_table .hh_num { text-align: right; font-variant-numeric: tabular-nums; }
`;

const HouseholdBreakdown: React.FC<{ groups: HouseholdGroupRow[]; detail: HouseholdDetailRow[] }> = ({ groups, detail }) => {
  useOnceStyle('household-breakdown', CSS);
  return (
    <>
      <ChartBlock title="世帯構成" note="賃貸は長屋建と共同住宅の合算。内訳は下表を参照" height={220}>
        <BarChart data={groups} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 8 }} barGap={2}>
          <CartesianGrid stroke={INK.grid} horizontal={false} />
          <XAxis type="number" tick={axisTick} tickLine={false} axisLine={{ stroke: INK.grid }} tickFormatter={(v: number) => formatCount(v)} />
          <YAxis type="category" dataKey="kind" tick={axisTick} tickLine={false} axisLine={false} width={52} />
          <Tooltip {...tooltipStyle} formatter={(v: number) => formatCount(v)} />
          <Legend wrapperStyle={legendStyle} iconType="square" iconSize={10} />
          <Bar dataKey="single" name="単身" fill={HOUSEHOLD_GROUP_COLOR.single} radius={[0, 3, 3, 0]} />
          <Bar dataKey="couple" name="夫婦のみ" fill={HOUSEHOLD_GROUP_COLOR.couple} radius={[0, 3, 3, 0]} />
          <Bar dataKey="withChild" name="夫婦＋子" fill={HOUSEHOLD_GROUP_COLOR.withChild} radius={[0, 3, 3, 0]} />
        </BarChart>
      </ChartBlock>
      {/* グラフでは3つに畳んでいるので、11区分の実数はここで見せる */}
      <div className="hh_title">世帯構成の内訳</div>
      <div className="hh_wrap">
        <table className="hh_table">
          <thead>
            <tr>
              <th>家族類型</th>
              {HOUSE_KIND_LABELS.map((kind) => <th key={kind} className="hh_num">{kind}</th>)}
            </tr>
          </thead>
          <tbody>
            {detail.map((entry) => (
              <tr key={entry.key}>
                <td>{entry.label}</td>
                {HOUSE_KIND_LABELS.map((kind) => <td key={kind} className="hh_num">{formatCount(entry.values[kind] ?? 0)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default HouseholdBreakdown;
```

### 差分
```diff
diff --git a/frontend/src/shared/README.md b/frontend/src/shared/README.md
-| `market/HouseholdBreakdown.tsx` | 世帯の家族類型のグラフと11行の表（接頭辞 `hb_`） | マーケット情報・チームサマリーの市況情報 |
+| `market/HouseholdBreakdown.tsx` | 世帯の家族類型のグラフと11行の表（接頭辞 `hh_`。⚠️ `hb_` は ui/HintBubble.tsx が使っている） | マーケット情報・チームサマリーの市況情報 |

diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
-export const newVersion = '2.2.356';
+export const newVersion = '2.2.357';
```
