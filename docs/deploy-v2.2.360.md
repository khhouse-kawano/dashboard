デプロイ手順 v2.2.360　営業別契約率を GET に（今の期・開いている事業で開く／一般以外が見られる）

⚠️ v2.2.359 のあと（v2.2.360 のブランチは origin/main＝v2.2.359 のマージから切ってある）。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行。業務ガイド2本（営業別契約率・ヘッダーのメニュー） | ① DB `backend/scripts/sql/2026-12-08_update_log_2.2.360.sql` |
| 2 | 新しい GET `staff_contract_rate`（部門・期間・課・店舗で絞る）。見られる権限を「一般（ordinary）以外」に（POST の `staff_contract` も） | ② VPS `backend-express`（features/staffContract.ts・gateway/registry.ts） |
| 3 | ① の許可リストに `staff_contract_rate` を足す（`expressProxyRequests`・`expressProxyExclusive`・`GET_ALLOWED_REQUESTS`） | ① PHP `backend/src/core/express_proxy.php`・`db.php` |
| 4 | 営業別契約率の画面を GET に。既定は今の期・開いている事業。条件を URL に出す。鍵の印。一般以外が開ける。版の表示 2.2.360 | ① 画面 `frontend` |

- テーブルは変えない（定義書も直さない）。② の環境変数も足さない。左のメニューの SQL も変えない（営業別契約率は前から鍵の印＝admin_mark 1）。
- 予備（fallback）は無い。① に PHP 版が無く、② が落ちていれば今までの POST でも読めないため。

## 順序
```
1. GitHub で v2.2.360 を production へマージ（PR。v2.2.359 のあと）
2. ① SQL：2026-12-08_update_log_2.2.360.sql   ← 1回だけ
3. ② VPS：取り込んで express-api を作り直す
4. ① PHP：backend/src/core/express_proxy.php・db.php を上げる
5. ① 画面：ビルドして上げる
```
- 必ず 3・4 → 5 の順。5 だけ先に上げると、画面の GET が ① で 404（該当する処理がありません）か ② で 404 になり、表が出ない。

### 手順2　【① SQL】
```bash
mysql < 2026-12-08_update_log_2.2.360.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
SELECT title, updated_by FROM guide_article WHERE title IN ('営業別契約率', 'ヘッダーのメニュー');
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
dcp up -d express-api
dcp ps express-api
```
- `git log` が v2.2.360 のマージのコミットで、`STATUS` が `Up` のまま続けばよい。

### 手順4　【① PHP】
`backend/src/core/express_proxy.php` と `backend/src/core/db.php` を ① の `/dashboard/api/gateway/core/` に上げる（今までの PHP と同じ置き場所）。

### 手順5　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. トークン無しで 401（① を通って ② に届いている）：
   ```bash
   curl -s "https://khg-marketing.info/dashboard/api/gateway/?request=staff_contract_rate"
   ```
   401（認証が必要です）ならよい。404 なら手順4（許可リスト）か手順3（②）が済んでいない。
2. 「数値管理」→「営業別契約率」：はじめは今の期（2026/06〜2027/05）・開いている事業の部門で出る。画面の上に鍵の印があり、乗せると「一般の権限の方には表示されない画面です」。
3. 課・店舗・期間を変えると表が読み直され、アドレスに `?section=…` などが付く。そのアドレスを開き直すと同じ条件で出る。「条件を戻す」でアドレスの条件が消える。
4. マネージャーの権限の人で開ける。一般（ordinary）の人には、左のメニューに出ない。
5. 版の表示が 2.2.360。

## 確かめたこと（ローカル）
- **API（① を通して）`bk/api360.cjs` 22/22**
  - トークン無し 401／一般 403（GET・POST とも）／マネージャー・コンサル 200
  - 注文・建売それぞれ7通り（全期間・今の期・2025年・課・店舗・課＋店舗・別の課）で、GET の行が「今までの POST を今までの画面と同じ式で課・店舗で絞った行」と一致（人数・数字・注記の件数・課の選択肢）。例：注文 今の期 101人・商談 2,566／鹿児島営業1課 13人／KH鹿児島店 8人、建売 今の期 26人・商談 680
  - 形の違う月は全期間扱い、部門が order・spec 以外は注文
  - 1回あたり 6〜9秒（① のトークン確認の遅さ＝既知。POST でも同じ）
- **画面（Playwright・ポート 3100）`bk/ui360.cjs` 21/21**：既定（注文・今の期・URL に出さない）／開いたときの GET は1本／鍵と吹き出し／課を選ぶと GET が飛び、URL に出て、店舗の選択肢がその課だけ／期間を変えると GET・URL／並べ替えは GET を送らない（契約率の多い順）／建売にすると課が外れる／条件を戻す／URL の条件で開く・選択肢に無い店舗は外す／建売の事業で開くと建売／一般は画面が出ない／画面のエラー無し
- 型チェック（画面・②）、PHP の文法（express_proxy.php・db.php）。開発サーバーの eslint の警告に今回のファイルは無い。

## 決めたこと・判断したこと（2026-12-08）
- 見られるのは「一般（ordinary）以外」。権限が空の人は見られない。綴り違いの `BrandAdimn`（実データに1件）も一般ではないので見られるようになる（以前は Master・BrandAdmin の完全一致で外れていた）。
- 課・店舗の絞り込みも ② に移した（DRAFT の「state が変わるたびに GET」に合わせる）。並べ替えは画面のまま（100人ほどなので）。
- 以前の「指定なし（全期間）」の選択肢は無くなった（期間は開始月〜終了月の2つで、選べるのは3期前の6月〜今の期の5月。競合サマリーと同じ）。URL で `from`・`to` を空にはできない（既定の期になる）。② は from・to が空なら全期間で返す（古い画面の POST のため）。
- 中古リノベを開いているときは注文で開く（営業別契約率は注文・建売だけ）。
- 左のメニューの鍵はそのまま。画面の上にも鍵と吹き出しを足した。
- CSS の接頭辞を `sc_` から `scrt_` に替えた（操作カードの saasControlStyle が `.sc_note`・`.sc_table` を使っていて重なるため）。

## 次の版でやること
- ① のトークン確認の遅さ（staff.log を毎回読む。既知）。この画面も1回 6〜9秒かかる。
- 2日以上たった手順書 `docs/deploy-v2.2.322.md`（12-01）・`deploy-v2.2.343.md`（12-04）は、利用者の手直し（未コミット）が入っているので oldDocument へ移していない。

## 学ぶべき知識（この版の作業から）
### Docker
- ② はファイルを保存すると作り直される（nodemon）ので、registry.ts に足した GET をすぐ ① 経由で叩けた。本番は `dcp build` が要る。
- テスト用のスタッフ（権限ごとに4人）を `docker exec -i … mariadb` に SQL を流し込んで作り、終わったら消した。標準入力で渡すと、シェルの引用符で日本語や記号が崩れない。
- update_log の SQL は先に流してあるので、あとから足した記事の SQL は別ファイル（`bk/guide360.sql`）だけを流した（同じファイルを2回流すと update_log が2行になる）。

### Linux
- `git log --diff-filter=A --format=%ad -- ファイル` で、ファイルが最初に入った日を調べた（手順書を oldDocument へ移すかの判断）。
- `curl -s -o /dev/null -w "%{http_code}"` で開発サーバー（3100）が立ち上がったかを待った。
- `git diff -- ファイル…` でファイルを指定して、今回の版の変更だけを手順書に貼った（作業中の他のファイルを混ぜない）。

### Express
- GET の値はすべて文字列で届く（`ctx.body`）。月は正規表現で形を確かめ、違えば「指定なし」にした。そのまま比べると文字列の大小で全部の行が外れる。
- 権限の判定は関数（`canViewStaffContract`）にして、GET と POST の両方で同じものを呼ぶ。画面の allow とも同じ条件にする（画面で隠すだけでは閉じない）。
- 絞り込みの結果を返すときも、選択肢（課・店舗のマスタ）は絞らずに全部返す。絞ると、選んだ課以外が選択肢から消えて戻せなくなる。

### SQL
- 権限の値は完全一致で見ている。「〜以外」にすると、綴り違いの値（BrandAdimn）も通るようになる。許す値を並べる形と、外す値を並べる形の違いに気をつける。
- 期間は `staff_list.period`（年度）とは別に、商談の記録1件ごとの日付で見ている（顧客単位にすると期間外の面談しか無い人まで入る）。
- `SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3` で版の行を確かめた（no は AUTO_INCREMENT）。

### React
- `useGatewayGet` は条件（params）が変わるたびに1本だけ送り、古い応答で上書きしない。読み込み中も前の data を持っているので、表を消さずに薄くして待てる（ちらつかない）。
- URL から開いた条件は state の初期値にだけ使い、あとは state → URL の一方通行（`useListUrlSync`）。選択肢が届いてから、選択肢に無い値を外す（読み込み中は判定しない）。
- 並べ替えのような「表示だけの state」は ② に送らない。送る条件と送らない条件を分けると、押すたびに通信しなくて済む。

---

## 変更したコード（レビュー用）

### frontend/src/shared/staffContract/staffContractRules.ts（新規）
```ts
import { fiscalRange, fiscalYearOf, monthsBetween } from '../period/fiscal';

/**
 * 営業別契約率の数え方・並べ替え・条件（v2.2.360 新規。header/activity/StaffContractRate.tsx から移した）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 集計は ② の features/staffContract.ts（GET staff_contract_rate）。ここは画面に出すための割り算と並べ替えだけ。
 * ⚠️ 歩留まりの割り算は画面で行う（分母が0のときに — と出すのは見せ方の判断。② は件数だけ返す）。
 * ⚠️ 見られる人（canViewStaffContract）は ② の同じ名前の関数と同じ条件にすること。
 *
 * @example
 *   const sorted = sortStaffRows(rows, 'contractRate', 'desc');
 *   percent(rate(row.contract, row.talk)) // '12.5%' / '—'
 * ─────────────────────────────────────────────
 */

export type StaffContractRow = {
    name: string;
    /** ⚠️ 複数ブランドに登録されている人は ` / ` でつながっている */
    shop: string;
    section: string;
    /** 商談顧客数（契約率の分母） */
    talk: number;
    next: number;
    /** 契約数。⚠️ 顧客DBの `status = 契約済み` を現担当で数えたもの */
    contract: number;
    /** 担当変更理由ごとの件数。⚠️ キーは ② が返す reasonLabels。⚠️ 左の契約率とは別の集計（担当変更前の営業・反響取得日） */
    reasons: Record<string, number>;
};

export type StaffContractCoverage = { sheets: number; withStaff: number };

/** 店舗の選択肢。⚠️ section は課を選んだときの絞り込みに使う */
export type StaffContractShop = { name: string; section: string };

/** ② の staff_contract_rate の応答 */
export type StaffContractData = {
    status: 'ok';
    /** 報告対象の年度（staff_list.period） */
    period: string;
    department: Department;
    rows: StaffContractRow[];
    /** 課の選択肢（⚠️ ② の順のまま。並べ直さない） */
    sections: string[];
    shops: StaffContractShop[];
    coverage: StaffContractCoverage;
    /** 担当変更理由の列の順（⚠️ 画面に8つを書き写さない） */
    reasonLabels: string[];
};

/** 部門。⚠️ ② の department にそのまま送る値（order … master_data / spec … master_data_kaeru） */
export type Department = 'order' | 'spec';
export const DEPARTMENTS: { value: Department; label: string; division: string }[] = [
    { value: 'order', label: '注文営業', division: '注文事業' },
    { value: 'spec', label: '建売営業', division: '建売分譲事業' },
];

/** 開いている事業から部門を決める（⚠️ 建売だけ spec。中古などは注文にする。中古の集計は無いため） */
export const departmentOf = (category: string): Department => (category === 'spec' ? 'spec' : 'order');

/** 見られる人（v2.2.360〜 一般（ordinary）以外。⚠️ 権限が空の人は見られない）。⚠️ ② の canViewStaffContract と同じ */
export const canViewStaffContract = (authority: string): boolean => authority !== '' && authority !== 'ordinary';

/** ② に送る条件（⚠️ URL のキーも同じ） */
export type StaffContractQuery = { department: Department; from: string; to: string; section: string; shop: string };

/** ② に送る形（⚠️ 空の条件は送らない） */
export const staffContractParams = (q: StaffContractQuery): Record<string, string> => {
    const p: Record<string, string> = { department: q.department, from: q.from, to: q.to };
    if (q.section !== '') p.section = q.section;
    if (q.shop !== '') p.shop = q.shop;
    return p;
};

/** 今の期（6月〜5月）と、期間の選択肢（3期前の6月〜今の期の5月）。⚠️ 競合サマリーと同じ範囲 */
export const staffContractTerm = (now: Date = new Date()) => {
    const year = fiscalYearOf(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
    const term = fiscalRange(year);
    return { term, months: monthsBetween(fiscalRange(year - 3).start, term.end) };
};

/**
 * 歩留まり（%。小数1桁）。
 * ⚠️⚠️ 分母が0のときは null（`0%` と出さない。「商談の記録が無い」と「商談したが契約が無い」は意味が違う）。
 */
export const rate = (count: number, denominator: number): number | null =>
    denominator === 0 ? null : Math.round((count / denominator) * 1000) / 10;

export const percent = (value: number | null): string => (value === null ? '—' : `${value.toFixed(1)}%`);

/** 担当変更理由の列の並べ替えキーの頭（⚠️ 理由名を直接キーにすると name などと衝突する恐れがある） */
export const REASON_PREFIX = 'reason:';

export type StaffSortKey =
    | 'name' | 'shop' | 'section' | 'talk' | 'next' | 'nextRate' | 'contract' | 'contractRate'
    | `${typeof REASON_PREFIX}${string}`;
export type SortOrder = 'asc' | 'desc';

/** 並べ替え用の値。⚠️ 率の null は一番下へ回す（-1）。⚠️ 理由の列は0件の人も0として並べる */
const sortValueOf = (row: StaffContractRow, key: StaffSortKey): number | string => {
    if (key.startsWith(REASON_PREFIX)) return row.reasons?.[key.slice(REASON_PREFIX.length)] ?? 0;
    switch (key) {
        case 'name': return row.name;
        case 'shop': return row.shop;
        case 'section': return row.section;
        case 'talk': return row.talk;
        case 'next': return row.next;
        case 'nextRate': return rate(row.next, row.talk) ?? -1;
        case 'contract': return row.contract;
        case 'contractRate': return rate(row.contract, row.talk) ?? -1;
        default: return 0;
    }
};

/** 並べ替え（⚠️ 同じ値は名前の順で安定させる。並べ替えのたびに順が変わらないように） */
export const sortStaffRows = (rows: StaffContractRow[], key: StaffSortKey, order: SortOrder): StaffContractRow[] =>
    [...rows].sort((a, b) => {
        const x = sortValueOf(a, key);
        const y = sortValueOf(b, key);
        if (typeof x === 'string' || typeof y === 'string') {
            return order === 'asc' ? String(x).localeCompare(String(y), 'ja') : String(y).localeCompare(String(x), 'ja');
        }
        if (x === y) return a.name.localeCompare(b.name, 'ja');
        return order === 'asc' ? x - y : y - x;
    });

/** KPI カードの合計（⚠️ 表と同じ行で数える） */
export const staffTotalsOf = (rows: StaffContractRow[]) => ({
    staff: rows.length,
    talk: rows.reduce((a, r) => a + r.talk, 0),
    next: rows.reduce((a, r) => a + r.next, 0),
    contract: rows.reduce((a, r) => a + r.contract, 0),
});
```

### frontend/src/shared/staffContract/staffContractApi.ts（新規）
```ts
import { useMemo } from 'react';
import { useGatewayGet } from '../hooks/useGatewayGet';
import { StaffContractData, StaffContractQuery, staffContractParams } from './staffContractRules';

/**
 * 営業別契約率の読み込み（v2.2.360 新規）。② の GET `staff_contract_rate` を、条件が変わるたびに1本送る。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 予備（fallback）は無い。① に PHP 版が無く、② が落ちていれば POST の staff_contract も読めないため。
 * ⚠️ 読み込み中も前の結果（data）は残る（useGatewayGet）。画面は薄く表示して待つ。
 *
 * @example
 *   const { data, loading, error } = useStaffContractRate({ department: 'order', from: '2026-06', to: '2027-05', section: '', shop: '' });
 * ─────────────────────────────────────────────
 */
export const useStaffContractRate = (query: StaffContractQuery, enabled = true) => {
    const params = useMemo(() => staffContractParams(query), [query]);
    return useGatewayGet<StaffContractData>('staff_contract_rate', params, { enabled });
};
```

### frontend/src/components/header/activity/StaffContractRate.tsx（書き直し。全文）
```tsx
import React, { useContext, useEffect, useMemo, useState } from 'react';
import AuthContext from '../../../context/AuthContext';
import ControlCard from '../../../shared/ui/ControlCard';
import MonthRangeSelect from '../../../shared/ui/MonthRangeSelect';
import SortableTh from '../../../shared/ui/SortableTh';
import DataLoading from '../../../shared/ui/DataLoading';
import HintBubble from '../../../shared/ui/HintBubble';
import { isMonthKey } from '../../../shared/period/fiscal';
import { useListUrlSync } from '../../database/listUrl';
import { useStaffContractRate } from '../../../shared/staffContract/staffContractApi';
import {
    DEPARTMENTS, Department, REASON_PREFIX, SortOrder, StaffContractQuery, StaffSortKey,
    departmentOf, percent, rate, sortStaffRows, staffContractParams, staffContractTerm, staffTotalsOf,
} from '../../../shared/staffContract/staffContractRules';

/**
 * 営業別の契約率（左のメニュー「数値管理」→ 営業別契約率）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ データは ② の GET `staff_contract_rate`（features/staffContract.ts）。v2.2.360 から GET（以前は POST の staff_contract）。
 *   ⚠️⚠️ **① に PHP ハンドラは無い。** ⚠️ ② が落ちるとこの画面は動かない（予備は無い）。
 *   ⚠️ 条件（部門・期間・課・店舗）が変わるたびに GET を1本送る。⚠️ 課・店舗も ② で絞る（v2.2.360〜）。
 *   ⚠️ 条件は URL（/staffContractRate?…）にも出し、URL の条件で開く（キーは ② に送るキーと同じ。既定は出さない）。
 *   ⚠️ 既定は今の期（6月〜5月）・開いている事業の部門（建売なら建売、それ以外は注文）。
 * ⚠️ 見られるのは一般（ordinary）以外（v2.2.360〜。headerScreens.tsx の allow・② も同じ）。画面の上に鍵の印を出す。
 * ⚠️ 割り算・並べ替えは shared/staffContract/staffContractRules.ts。
 *
 * ⚠️⚠️ **契約数は顧客DBの「契約済み」を現担当で数える**（商談ログでは数えない。記録が少ないため）。契約率の分子もこれ。
 *
 * ⚠️⚠️ **担当変更理由の8列（2026-10-02 追加）は、左の契約率とは別の集計。**
 *   ⚠️ 突合キーは ⚠️⚠️ **担当変更前の営業**（`master_data.first_interviewed_user`）。
 *   ⚠️ 期間は ⚠️⚠️ **反響取得日**で見る（⚠️ 左の列は商談日・契約日）。
 *   ⚠️ ⚠️ **同じ行に並んでいても足し引きできる数字ではない。** ⚠️ 画面に注記を出すこと。
 *
 * ⚠️ 見た目は GoogleReview.tsx に合わせてある（⚠️ 並べ替えは見出しクリック）。絞り込みは顧客DB と同じ操作カード（ControlCard）。
 * ⚠️ 閉じるボタンは無い（v2.2.241 からページ。HeaderPage.tsx）。ここにも作らないこと。
 * ⚠️ CSS の接頭辞は scrt_（v2.2.360。以前の sc_ は操作カードの saasControlStyle の sc_note・sc_table と重なるため替えた）。
 * ─────────────────────────────────────────────
 */

/** URL の条件で開く（⚠️ state の初期値にだけ使う）。⚠️ 読めない値は既定に戻す */
const initialQuery = (category: string, term: { start: string; end: string }, months: string[]): StaffContractQuery => {
    const sp = new URLSearchParams(window.location.search);
    const url = (key: string) => sp.get(key) ?? '';
    const month = (key: string, def: string) => (isMonthKey(url(key)) && months.includes(url(key)) ? url(key) : def);
    const from = month('from', term.start);
    const to = month('to', term.end);
    const department = url('department');
    return {
        department: department === 'order' || department === 'spec' ? department : departmentOf(category),
        from: from <= to ? from : to,
        to: from <= to ? to : from,
        section: url('section'),
        shop: url('shop'),
    };
};

const StaffContractRate = () => {
    const { category } = useContext(AuthContext);
    const [{ term, months }] = useState(() => staffContractTerm());
    const defaultDepartment = departmentOf(category);
    const [query, setQuery] = useState<StaffContractQuery>(() => initialQuery(category, term, months));
    const { data, loading, error } = useStaffContractRate(query);

    /** URL（⚠️ 既定の部門・期間は出さない） */
    const urlParams = useMemo(() => {
        const p = staffContractParams(query);
        if (query.department === defaultDepartment) delete p.department;
        if (query.from === term.start && query.to === term.end) { delete p.from; delete p.to; }
        return p;
    }, [query, term, defaultDepartment]);
    useListUrlSync(urlParams, 1, 20, []);

    /** 既定は商談顧客数の多い順。⚠️ 率を既定にすると分母1人で100%の行が先頭に来る */
    const [sortKey, setSortKey] = useState<StaffSortKey>('talk');
    const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

    const sections = useMemo(() => data?.sections ?? [], [data]);
    /** 店舗の選択肢。⚠️ 課を選んだら、その課の店舗だけ（課が空の店舗は消える。その課の店舗ではないため） */
    const shopOptions = useMemo(() => {
        const shops = data?.shops ?? [];
        return query.section === '' ? shops : shops.filter(s => s.section === query.section);
    }, [data, query.section]);

    /**
     * 選択肢に無い課・店舗は外す（URL の打ち間違い・古いアドレス・課を変えて選べなくなった店舗）。
     * ⚠️ 読み込み中は判定しない（部門を変えた直後は前の部門の選択肢のため）。
     */
    useEffect(() => {
        if (loading || data === null) return;
        const badSection = query.section !== '' && !sections.includes(query.section);
        const badShop = query.shop !== '' && !shopOptions.some(s => s.name === query.shop);
        if (badSection || badShop) setQuery(q => ({ ...q, section: badSection ? '' : q.section, shop: badShop || badSection ? '' : q.shop }));
    }, [loading, data, sections, shopOptions, query.section, query.shop]);

    const rows = useMemo(() => data?.rows ?? [], [data]);
    const reasonLabels = data?.reasonLabels ?? [];
    const coverage = data?.coverage ?? { sheets: 0, withStaff: 0 };
    const sorted = useMemo(() => sortStaffRows(rows, sortKey, sortOrder), [rows, sortKey, sortOrder]);
    const total = useMemo(() => staffTotalsOf(rows), [rows]);

    const isDefault = query.department === defaultDepartment && query.from === term.start && query.to === term.end
        && query.section === '' && query.shop === '';
    const change = (patch: Partial<StaffContractQuery>) => setQuery(q => ({ ...q, ...patch }));

    /** 並べ替えの見出しを押したとき。⚠️ 別の列は降順から（件数や率は「多い順」を先に見たい） */
    const toggleSort = (key: StaffSortKey) => {
        if (sortKey === key) setSortOrder(o => (o === 'asc' ? 'desc' : 'asc'));
        else { setSortKey(key); setSortOrder('desc'); }
    };
    const mark = (key: StaffSortKey) => (sortKey === key ? (sortOrder === 'asc' ? '▲' : '▼') : '');
    const head = (label: string, key: StaffSortKey, opts: { width: string; right?: boolean; note?: string; divider?: boolean }) => (
        <SortableTh
            key={key}
            label={label}
            mark={mark(key)}
            onClick={() => toggleSort(key)}
            className={`scrt_th${opts.right ? ' text-end' : ''}${opts.divider ? ' scrt_divider' : ''}`}
            style={{ width: opts.width }}
            title={opts.note}
        />
    );

    const departmentInfo = DEPARTMENTS.find(d => d.value === (data?.department ?? query.department));

    return (
        <div className="scrt_wrap">
            {/* ⚠️ このコンポーネント専用のスタイル。共通CSSを汚さない */}
            <style>{`
                /**
                   ⚠️ 2026-10-02（v2.2.162）: ⚠️⚠️ **全画面にしたら端まで詰まって読みづらくなった。**
                     ⚠️ 左右と下に余白を取る。
                   ⚠️⚠️ **固定値にしないこと。** ⚠️ 狭い画面で左右48pxも空けると、
                     ⚠️ 16列ある表の見える幅がそのぶん削られる。
                     ⚠️ ⚠️ **clamp で画面幅に追従させている**（16px 〜 48px）。
                   ⚠️ 上は少なめ。⚠️ モーダルの見出しのすぐ下なので、空けすぎると間延びする。 */
                .scrt_wrap { font-size: 13px; color: #1f2937;
                           padding: 4px clamp(16px, 3vw, 48px) 28px; }
                .scrt_head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
                .scrt_note { font-size: 11px; color: #6b7280; }

                .scrt_kpi { display: flex; gap: 8px; flex-wrap: wrap; }
                .scrt_kpi_card { flex: 1 1 110px; background: #fff; border: 1px solid #e5e7eb;
                               border-radius: 10px; padding: 8px 12px; }
                .scrt_kpi_label { font-size: 10px; color: #6b7280; white-space: nowrap; }
                .scrt_kpi_value { font-size: 18px; font-weight: 700; line-height: 1.2;
                                font-variant-numeric: tabular-nums; }

                /* ⚠️ 記録の網羅率の注意書き。⚠️⚠️ **消さないこと。**
                      ⚠️ 数字だけ見せると「実力差」と受け取られる */
                .scrt_caution { font-size: 11px; color: #92400e; line-height: 1.8;
                              background: #fffbeb; border: 1px solid #fde68a;
                              border-radius: 8px; padding: 8px 12px; }
                .scrt_caution b { color: #78350f; }

                /* ⚠️ 縦は 60vh で止めて、見出しを固定したまま中だけ流す。
                   ⚠️ min-width を外すと狭い画面で列が潰れる */
                .scrt_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto;
                                 background: #fff; max-height: 60vh; }
                .scrt_table { width: 100%; border-collapse: separate; border-spacing: 0;
                            font-size: 12px; min-width: 1480px; }

                /* ⚠️ 見出しは下段（列）。⚠️⚠️ **上段が 28px あるぶん下げて貼り付ける。** */
                .scrt_th { position: sticky; top: 28px; z-index: 2; background: #f8fafc;
                         border-bottom: 1px solid #e5e7eb; padding: 8px 10px;
                         font-weight: 700; font-size: 11px; color: #4b5563; white-space: nowrap; }

                /* ⚠️⚠️ **上段（区分）の高さを 28px に固定している。**
                      ⚠️ 下段の top: 28px がこの値に依存している。
                      ⚠️⚠️ **ここでバッククォートを使わないこと**（テンプレートリテラルが切れる）。
                      ⚠️ ⚠️ **片方だけ変えると見出しが重なって読めなくなる。**
                      ⚠️ padding ではなく height + line-height で決めているのは、
                        ⚠️ 高さを確実に 28px に保つため（padding だと字詰めで揺れる）。
                      ⚠️⚠️ **必ず .scrt_th より後ろに置くこと。**
                        ⚠️ 同じ詳細度なので、前に置くと .scrt_th の top: 28px に負けて
                        ⚠️ **上段まで 28px 下がり、見出しが重なる。** */
                .scrt_th_group { top: 0; z-index: 4; height: 28px; line-height: 28px;
                               padding: 0 10px; text-align: center; background: #eef2f7;
                               color: #374151; letter-spacing: .04em; }
                /* ⚠️ 担当変更理由の区分。⚠️ 左の契約率と**別物だと一目で分かる色**にする */
                .scrt_group_reason { background: #eef6ee; color: #2f5d3a; }

                /* ⚠️ 区分の境目。⚠️ 担当変更理由の**先頭の列だけ**に入る */
                .scrt_divider { border-left: 2px solid #d7e3d9; }
                .scrt_td { border-bottom: 1px solid #f1f5f9; padding: 8px 10px;
                         vertical-align: middle; white-space: nowrap; }
                .scrt_row:hover > .scrt_td { background: #f8fafc; }
                .scrt_name { font-weight: 700; font-size: 13px; }
                .scrt_sub { font-size: 10px; color: #6b7280; }
                .scrt_num { text-align: right; font-variant-numeric: tabular-nums; }
                .scrt_rate { text-align: right; font-weight: 700; color: #b45309;
                           font-variant-numeric: tabular-nums; }
                /* ⚠️ 契約率だけ背景を敷く。⚠️ この画面の主役なので目で追えるように */
                .scrt_main { background: #fdf2f3; color: #b02a37; }
                /* ⚠️ 顧客DB側は**率を持たない**ので、色を変えて別物だと分かるようにする */
                .scrt_db { text-align: right; font-variant-numeric: tabular-nums; color: #374151;
                         background: #f8fafc; }
                /* ⚠️ 担当変更理由の数値。⚠️ 左の契約率の列と地色で分ける */
                .scrt_reason { background: #fafdfa; color: #2f5d3a; }
                .scrt_row:hover > .scrt_reason { background: #f1f7f2; }
                .scrt_zero { color: #cbd5e1; }
                .scrt_empty { color: #9ca3af; font-size: 12px; padding: 24px; text-align: center; }
                /* ⚠️ v2.2.360 読み込み中は前の表を薄く残す（条件を変えるたびに読み直すため、表を消すとちらつく） */
                .scrt_busy { opacity: .55; transition: opacity .15s; }
                .scrt_lock { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px;
                             border-radius: 50%; background: #f1f5f9; color: #64748b; font-size: 11px; cursor: default; }
                .scrt_lock:focus-visible { outline: 2px solid #93c5fd; outline-offset: 1px; }
            `}</style>

            <ControlCard extra={(
                <span className="scrt_head">
                    {/* ⚠️ v2.2.360 見られる人を限った画面の印（左のメニューの鍵と同じ） */}
                    <HintBubble text="一般の権限の方には表示されない画面です">
                        <span className="scrt_lock" tabIndex={0} aria-label="一般の権限の方には表示されない画面です">
                            <i className="fa-solid fa-lock" aria-hidden="true"></i>
                        </span>
                    </HintBubble>
                    <span className="scrt_note">
                        {departmentInfo?.division}
                        {data?.period ? ` / ${data.period}年度` : ''}（報告対象）
                    </span>
                    {loading && <DataLoading variant="inline" />}
                </span>
            )}>
                {/* ⚠️ 部門を変えたら課・店舗の選択を外す（課も店舗も部門ごとに別物） */}
                <div className="m-1">
                    <select className="target" aria-label="部門" value={query.department}
                        onChange={(e) => change({ department: e.target.value as Department, section: '', shop: '' })}>
                        {DEPARTMENTS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                    </select>
                </div>
                <div className="m-1">
                    <select className="target" aria-label="課" value={query.section}
                        onChange={(e) => change({ section: e.target.value, shop: '' })}>
                        <option value="">すべての課</option>
                        {sections.map(v => <option key={v} value={v}>{v}</option>)}
                    </select>
                </div>
                <div className="m-1">
                    <select className="target" aria-label="店舗" value={query.shop} onChange={(e) => change({ shop: e.target.value })}>
                        <option value="">すべての店舗</option>
                        {shopOptions.map(v => <option key={v.name} value={v.name}>{v.name}</option>)}
                    </select>
                </div>
                <MonthRangeSelect months={months} start={query.from} end={query.to} onChange={(from, to) => change({ from, to })} />
                <button type="button" className="rk_btn rk_btn_ghost m-1" disabled={isDefault}
                    onClick={() => setQuery({ department: defaultDepartment, from: term.start, to: term.end, section: '', shop: '' })}>
                    条件を戻す
                </button>
            </ControlCard>

            {error !== '' && (
                <div className="alert alert-danger" style={{ fontSize: '13px' }}>{error}</div>
            )}

            {data === null ? (loading && <DataLoading variant="block" />) : (
                <div className={loading ? 'scrt_busy' : undefined}>
                    <div className="scrt_kpi mb-2">
                        <div className="scrt_kpi_card">
                            <div className="scrt_kpi_label">対象営業</div>
                            <div className="scrt_kpi_value">{total.staff}</div>
                        </div>
                        <div className="scrt_kpi_card">
                            <div className="scrt_kpi_label">商談顧客数</div>
                            <div className="scrt_kpi_value">{total.talk.toLocaleString()}</div>
                        </div>
                        <div className="scrt_kpi_card">
                            <div className="scrt_kpi_label">次アポ数</div>
                            <div className="scrt_kpi_value">{total.next.toLocaleString()}</div>
                        </div>
                        <div className="scrt_kpi_card">
                            <div className="scrt_kpi_label">契約数</div>
                            <div className="scrt_kpi_value">{total.contract.toLocaleString()}</div>
                        </div>
                    </div>

                    {/* ⚠️⚠️ **この注記を外さないこと。** 記録の有無が数字を大きく左右する */}
                    <div className="scrt_caution mb-2">
                        ※ 商談顧客数は、<b>商談シートに記録がある顧客</b>と、<b>顧客情報に商談フェーズの日付が入っている顧客</b>の
                        どちらかに当てはまる人数です。次アポ数はそのうち第二面談・事前審査・契約まで進んだ人数です。
                        <br />
                        ※ <b>契約数は顧客情報の状況が「契約済み」の人数</b>です（商談ログでは数えていません）。
                        <br />
                        ※ 誰の実績かは<b>顧客の担当営業</b>で決めています。商談ログに担当営業が書かれている記録はそちらを優先します
                        （全 {coverage.sheets.toLocaleString()} 件中 <b>{coverage.withStaff.toLocaleString()} 件</b>
                        {coverage.sheets === 0 ? '' : `・${(coverage.withStaff / coverage.sheets * 100).toFixed(1)}%`}）。
                        <b>担当変更があった顧客は、現在の担当の実績になります。</b>
                        <br />
                        ※ 数えているのは商談の回数ではなく<b>顧客の人数</b>です。
                        <br />
                        {/* ⚠️⚠️ **この1行は 2026-10-02 の指示で入れたもの。消さないこと。**
                              ⚠️ 左の契約率が商談日・契約日で期間を見るのに対し、
                              ⚠️ ⚠️ **担当変更理由だけ反響取得日で見ている。**
                                ⚠️ 書いておかないと、同じ行の中で基準が違うことに気づけない。 */}
                        ※ <b>担当変更理由は反響取得日を基準に抽出</b>しています。
                        担当が変わる前の営業（変更前の担当）の件数として数えています。
                    </div>

                    <div className="scrt_table_wrap">
                        <table className="scrt_table">
                            <thead>
                                {/*
                                    ⚠️⚠️ **見出しは2段。** ⚠️ 上段が区分、下段が列。
                                      ⚠️ ⚠️ **下段の `top` は上段の高さぶんずらしてある**（CSS の `.scrt_th_group` / `.scrt_th`）。
                                        ⚠️ **高さを変えるなら両方直すこと。** 重なって読めなくなる。
                                */}
                                <tr>
                                    <th className="scrt_th scrt_th_group" colSpan={8}>担当営業別契約率</th>
                                    <th className="scrt_th scrt_th_group scrt_group_reason" colSpan={reasonLabels.length}>
                                        担当変更理由
                                    </th>
                                </tr>
                                <tr>
                                    {head('営業名', 'name', { width: '150px' })}
                                    {head('店舗', 'shop', { width: '150px' })}
                                    {head('課', 'section', { width: '120px' })}
                                    {head('商談顧客数', 'talk', { width: '86px', right: true })}
                                    {head('次アポ数', 'next', { width: '78px', right: true })}
                                    {head('次アポ率', 'nextRate', { width: '80px', right: true })}
                                    {head('契約数', 'contract', { width: '80px', right: true, note: '顧客情報の状況が「契約済み」の人数' })}
                                    {head('契約率', 'contractRate', { width: '78px', right: true, note: '契約数 ÷ 商談顧客数' })}
                                    {/* ⚠️ 担当変更理由。⚠️⚠️ 並びは ② が返す順をそのまま使う。最初の1列だけ左に区切り線 */}
                                    {reasonLabels.map((label, index) => head(label, `${REASON_PREFIX}${label}`, {
                                        width: '84px', right: true, divider: index === 0,
                                        note: `この営業が担当していたときに「${label}」で止まった顧客の人数（反響取得日で期間を判定）`,
                                    }))}
                                </tr>
                            </thead>
                            <tbody>
                                {sorted.map(row => {
                                    const nextRate = rate(row.next, row.talk);
                                    const contractRate = rate(row.contract, row.talk);
                                    return (
                                        <tr key={row.name} className="scrt_row">
                                            <td className="scrt_td scrt_name">{row.name}</td>
                                            <td className="scrt_td"><span className="scrt_sub">{row.shop}</span></td>
                                            <td className="scrt_td"><span className="scrt_sub">{row.section}</span></td>
                                            <td className={`scrt_td scrt_num${row.talk === 0 ? ' scrt_zero' : ''}`}>{row.talk}</td>
                                            <td className={`scrt_td scrt_num${row.next === 0 ? ' scrt_zero' : ''}`}>{row.next}</td>
                                            <td className="scrt_td scrt_rate">{percent(nextRate)}</td>
                                            <td className={`scrt_td scrt_num${row.contract === 0 ? ' scrt_zero' : ''}`}>{row.contract}</td>
                                            <td className="scrt_td scrt_rate scrt_main">{percent(contractRate)}</td>
                                            {/* ⚠️ 担当変更理由。⚠️⚠️ 0は薄く出す（空欄にしない。無記録と区別がつかなくなる） */}
                                            {reasonLabels.map((label, index) => {
                                                const count = row.reasons?.[label] ?? 0;
                                                return (
                                                    <td key={label}
                                                        className={`scrt_td scrt_num scrt_reason${count === 0 ? ' scrt_zero' : ''}${index === 0 ? ' scrt_divider' : ''}`}>
                                                        {count}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    );
                                })}

                                {sorted.length === 0 && (
                                    <tr>
                                        {/* ⚠️ 列数は 8 ＋ 担当変更理由。⚠️ 固定値を書かない（列が増えると崩れる） */}
                                        <td className="scrt_empty" colSpan={8 + reasonLabels.length}>
                                            対象の営業がいません。
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <p className="scrt_note mt-2 mb-0">
                        見出しをクリックすると並び替わります。もう一度押すと昇順・降順が入れ替わります。
                    </p>
                </div>
            )}
        </div>
    );
};

export default StaffContractRate;
```

### backend-express/src/features/staffContract.ts（②）
```diff
diff --git a/backend-express/src/features/staffContract.ts b/backend-express/src/features/staffContract.ts
index 453843999..d330a5487 100644
--- a/backend-express/src/features/staffContract.ts
+++ b/backend-express/src/features/staffContract.ts
@@ -167,6 +167,25 @@ export interface MonthRange {
   end: string;
 }
 
+/**
+ * 課・店舗の絞り込み（v2.2.360。GET の staff_contract_rate から）。⚠️ **空なら絞らない。**
+ *   ⚠️ 1人が複数の課・店舗に属していると ` / ` でつないで返すので、割ってから突き合わせる（画面で絞っていたときと同じ）。
+ */
+export interface StaffFilter {
+  section: string;
+  shop: string;
+}
+
+/**
+ * 営業別契約率を見られる権限か（v2.2.360〜 一般（ordinary）以外。2026-12-08 の指示）。
+ *   ⚠️ 権限が空の人は見られない（ログイン権限が無い人）。⚠️ 画面の shared/staffContract/staffContractRules.ts と同じ条件にすること。
+ */
+export const canViewStaffContract = (brand: string): boolean => brand !== '' && brand !== 'ordinary';
+
+/** ` / ` でつないだ値のどれかが target と一致するか。⚠️ target が空なら常に true */
+const matchesPart = (joined: string, target: string): boolean =>
+  target === '' || joined.split('/').map((v) => v.trim()).includes(target);
+
 /**
  * その月が期間に入っているか。
  *
@@ -323,7 +342,8 @@ export interface StaffContractResult {
 export const runStaffContract = async (
   period: string,
   range: MonthRange = { start: '', end: '' },
-  department: Department = 'order'
+  department: Department = 'order',
+  filter: StaffFilter = { section: '', shop: '' }
 ): Promise<StaffContractResult> => {
   const target = period.trim() === '' ? '2027' : period.trim();
   const dept = DEPARTMENTS[department];
@@ -554,7 +574,9 @@ export const runStaffContract = async (
       department,
       // ⚠️ 選んだ期間をそのまま返す。⚠️ 画面が「全期間」かどうかの判定に使う
       range,
-      rows,
+      // ⚠️ v2.2.360 課・店舗は ② で絞る（選択肢の sections・shops は絞らずに全部返す）
+      filter,
+      rows: rows.filter((r) => matchesPart(r.section, filter.section) && matchesPart(r.shop, filter.shop)),
       /**
        * ⚠️ 選択肢のマスタ。⚠️⚠️ **並び順もこの順をそのまま使う。**
        *   ⚠️ ⚠️ **画面側で並べ直さないこと。** ⚠️ マスタの意図した順が崩れる。
```

### backend-express/src/gateway/registry.ts（②）
```diff
diff --git a/backend-express/src/gateway/registry.ts b/backend-express/src/gateway/registry.ts
index 7be81d3f5..f2974df5b 100644
--- a/backend-express/src/gateway/registry.ts
+++ b/backend-express/src/gateway/registry.ts
@@ -8,7 +8,7 @@ import {
 } from '../features/ambassador';
 import { runAmbassadorInquiry } from '../features/ambassador/inquiry';
 import { runAmbassadorKpi } from '../features/ambassador/kpi';
-import { runStaffContract, toDepartment } from '../features/staffContract';
+import { canViewStaffContract, runStaffContract, toDepartment } from '../features/staffContract';
 import { runIntroductorySummary } from '../features/introductory/summary';
 import { runDuplicateSummary } from '../features/duplicateSummary';
 import { getGuide, listGuide, saveGuide } from '../features/guide';
@@ -4251,8 +4251,9 @@ register({
 //     （expressProxyRequests と expressProxyExclusive）。
 //     ⚠️ 片方だけだと ① が404を返し、画面には何も出ない。
 //
-// ⚠️⚠️ **Master と BrandAdmin だけが見られる**（Header.tsx のメニューと同じ条件）。
+// ⚠️⚠️ **一般（ordinary）以外が見られる**（v2.2.360〜。以前は Master と BrandAdmin だけ。headerScreens.tsx の allow と同じ条件）。
 //   ⚠️ ⚠️ **画面で隠すだけにしないこと。** ⚠️ 直接叩けば誰でも取れてしまう。
+// ⚠️ v2.2.360 画面は GET の staff_contract_rate で読む（下）。POST の staff_contract は開いたままの古い画面のために残す。
 //
 // ⚠️⚠️ **`auth: 'master'` は使えない。** ⚠️ あちらは `Master` しか通さない。
 //   ⚠️ `auth: 'staff'` で本人を特定したうえで、⚠️ **ここで権限を確かめる。**
@@ -4260,23 +4261,13 @@ register({
 //     （⚠️ 403 ＋ 「この操作を行う権限がありません。」）。
 // ---------------------------------------------------------------------------
 
-/**
- * 営業別契約率を見られる権限。
- *
- * ⚠️⚠️ **`BrandAdimn`（綴り違い）が実データに1件ある。** ⚠️ **ここには入れない。**
- *   ⚠️ 権限の判定を綴り違いに合わせると、⚠️ **誤記がそのまま仕様になる。**
- *   ⚠️ ⚠️ **staff 側の値を直すこと。**
- */
-const STAFF_CONTRACT_AUTHORITY = ['Master', 'BrandAdmin'];
-
 register({
   request: 'staff_contract',
-  summary: '営業別の商談顧客数・次アポ数・契約数。注文・建売（Master / BrandAdmin のみ）',
+  summary: '営業別の商談顧客数・次アポ数・契約数。注文・建売（一般以外）',
   phpSource: '（新規。PHP版なし）',
   auth: 'staff',
   handler: async (ctx) => {
-    const brand = ctx.staff?.brand ?? '';
-    if (!STAFF_CONTRACT_AUTHORITY.includes(brand)) {
+    if (!canViewStaffContract(ctx.staff?.brand ?? '')) {
       ctx.res.status(403);
       return { status: 'error', message: 'この操作を行う権限がありません。' };
     }
@@ -4294,6 +4285,28 @@ register({
   },
 });
 
+// ⚠️ v2.2.360 営業別契約率（GET・② だけ。予備は無い＝① に PHP 版が無いため）。
+//   ⚠️ 条件：department（order / spec）・from / to（YYYY-MM。空なら全期間）・section・shop（空なら絞らない）
+register({
+  request: 'staff_contract_rate',
+  summary: '営業別契約率（GET。部門・期間・課・店舗で絞る。一般以外）',
+  phpSource: '（新規。PHP版なし）',
+  auth: 'staff',
+  handler: async (ctx) => {
+    if (!canViewStaffContract(ctx.staff?.brand ?? '')) {
+      ctx.res.status(403);
+      return { status: 'error', message: 'この操作を行う権限がありません。' };
+    }
+    const text = (key: string) => (typeof ctx.body[key] === 'string' ? (ctx.body[key] as string).trim() : '');
+    // ⚠️ 形の違う月は「指定なし」にする（そのまま比べると文字列の大小で全部外れる）
+    const month = (key: string) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(text(key)) ? text(key) : '');
+    const result = await runStaffContract('', { start: month('from'), end: month('to') },
+      toDepartment(text('department')), { section: text('section'), shop: text('shop') });
+    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
+    return result.body;
+  },
+});
+
 // ---------------------------------------------------------------------------
 // スタッフ管理（2026-10-05 移植 / v2.2.163）
 //
```

### backend/src/core/express_proxy.php・db.php（①）
```diff
diff --git a/backend/src/core/db.php b/backend/src/core/db.php
index 715ffa069..8d5ee26f9 100644
--- a/backend/src/core/db.php
+++ b/backend/src/core/db.php
@@ -49,6 +49,8 @@ const GET_ALLOWED_REQUESTS = [
     'customer_period', 'shop_period', 'calendar_month', 'update_log_page',
     // ⚠️ v2.2.330 競合サマリーを30件ずつ・カードを20件ずつ（② 専用。予備は POST の competitor）
     'competitor_summary', 'competitor_cards',
+    // ⚠️ v2.2.360 営業別契約率（② 専用・一般以外。予備は無い）
+    'staff_contract_rate',
     // ⚠️ v2.2.332 チームサマリー（② 専用。予備は無い）
     'team_summary_options', 'team_summary_medium', 'team_summary_campaign', 'team_summary_monthly', 'team_summary_staff', 'team_summary_persona',
     // ⚠️ v2.2.355 チームサマリーの Meta 広告（② 専用）
diff --git a/backend/src/core/express_proxy.php b/backend/src/core/express_proxy.php
index 20f6941a4..4c890de70 100644
--- a/backend/src/core/express_proxy.php
+++ b/backend/src/core/express_proxy.php
@@ -227,6 +227,8 @@ function expressProxyRequests(): array
         // ⚠️ 2026-10-01 追加（v2.2.159）。営業別の契約率（日報）。
         //   ⚠️⚠️ **① に PHP ハンドラは無い。** ⚠️ expressProxyExclusive() にも入れてある。
         'staff_contract',
+        // ⚠️ v2.2.360 営業別契約率の GET（② だけ。db.php の GET_ALLOWED_REQUESTS にもある）
+        'staff_contract_rate',
 
         // -----------------------------------------------------------------
         // 2026-10-05 移植（v2.2.163）。スタッフ管理（EditAuth / EditStaff）。
@@ -1159,6 +1161,7 @@ function expressProxyExclusive(): array
         //   ⚠️ ⚠️ **画面に「集計できません」とだけ出て原因が分からなくなる。**
         // -----------------------------------------------------------------
         'staff_contract',
+        'staff_contract_rate', // ⚠️ v2.2.360 GET
 
         // -----------------------------------------------------------------
         // 2026-10-05 移植（v2.2.163）。スタッフ管理。
```

### frontend/src/components/header/headerScreens.tsx
```diff
diff --git a/frontend/src/components/header/headerScreens.tsx b/frontend/src/components/header/headerScreens.tsx
index 94cc5c504..fadd7e8e3 100644
--- a/frontend/src/components/header/headerScreens.tsx
+++ b/frontend/src/components/header/headerScreens.tsx
@@ -26,6 +26,7 @@ import CompetitorAnalysisReports from '../competitor/CompetitorAnalysisReports';
 import CallStatusList from './callStatus/CallStatusList';
 import DailyReports from './activity/DailyReports';
 import StaffContractRate from './activity/StaffContractRate';
+import { canViewStaffContract } from '../../shared/staffContract/staffContractRules';
 import RankingLoader from './activity/RankingLoader';
 import AmbassadorList from './ambassador/AmbassadorList';
 import { InquiryAmbassador } from './ambassador/InquiryAmbassador';
@@ -184,8 +185,8 @@ export const HEADER_SCREENS: HeaderScreen[] = [
 
     // ── 活動サマリー
     { menu: '活動サマリー', item: '月次日報', path: '/dailyReports', render: () => <DailyReportsPage /> },
-    // ⚠️ 営業別契約率は ⚠️⚠️ **Master と BrandAdmin のみ**（個人別の成績が並ぶため。② の staff_contract も同じ2つ）
-    { menu: '活動サマリー', item: '営業別契約率', path: '/staffContractRate', allow: isAdmin, render: () => <StaffContractRate /> },
+    // ⚠️ 営業別契約率は ⚠️⚠️ **一般（ordinary）以外**（v2.2.360〜。以前は Master と BrandAdmin のみ。② の staff_contract・staff_contract_rate も同じ）
+    { menu: '活動サマリー', item: '営業別契約率', path: '/staffContractRate', allow: ({ authority }) => canViewStaffContract(authority), render: () => <StaffContractRate /> },
     // ⚠️ アクションボードは ⚠️ **注文営業だけ**。⚠️ ページにしない（App.tsx の DailyAction を開く。右上の「要確認」と同じ画面）
     { menu: '活動サマリー', item: 'アクションボード', action: openDailyAction, allow: ({ category }) => category === 'order' },
     { menu: '活動サマリー', item: '契約数ランキング', path: '/ranking', padded: true, render: () => <RankingLoader /> },
```

### frontend/src/components/guide/guideScreens.ts
```diff
diff --git a/frontend/src/components/guide/guideScreens.ts b/frontend/src/components/guide/guideScreens.ts
index 31e52c988..36675c89c 100644
--- a/frontend/src/components/guide/guideScreens.ts
+++ b/frontend/src/components/guide/guideScreens.ts
@@ -43,6 +43,8 @@ export interface GuideScreen {
 }
 
 const ADMIN = ['Master', 'BrandAdmin'];
+/** 一般（ordinary）以外（v2.2.360 営業別契約率）。⚠️ ここは許す権限を並べる形なので、ordinary 以外の権限をすべて書く（EditAuth.tsx の選択肢と ISカレンダーの insideSales） */
+const NOT_ORDINARY = ['Master', 'BrandAdmin', 'Manager', 'Consulting', 'insideSales'];
 
 /* ⚠️ build-guide-sql.cjs はこの印から下の `    '名前': {` を読む（GUIDE_SCREENS_BEGIN 〜 END） */
 // GUIDE_SCREENS_BEGIN
@@ -101,7 +103,7 @@ export const GUIDE_SCREENS: Record<string, GuideScreen> = {
     '紹介キャンペーンサマリー': { header: '紹介キャンペーン/紹介キャンペーンサマリー' },
     '紹介キャンペーンの反響一覧': { header: '紹介キャンペーン/反響一覧' },
     '月次日報': { header: '活動サマリー/月次日報' },
-    '営業別契約率': { header: '活動サマリー/営業別契約率', authority: ADMIN },
+    '営業別契約率': { header: '活動サマリー/営業別契約率', authority: NOT_ORDINARY },
     'アクションボード': { header: '活動サマリー/アクションボード', divisions: ['order'] },
     '契約数ランキング': { header: '活動サマリー/契約数ランキング' },
     '他社広告ライブラリ': { header: '他社動向/他社広告ライブラリ' },
```

### frontend/src/utils/version.ts
```diff
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index 123432720..ca23bcccd 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.359';
+export const newVersion = '2.2.360';
```

### 業務ガイド（backend/scripts/guide/articles/common/screen-130.md「営業別契約率」・screen-105.md「ヘッダーのメニュー」）
- 営業別契約率：見られる人を「一般の権限の方には表示されません」に。絞り込みに、課を選ぶと店舗が絞られること・はじめの期間（今の期）・はじめの部門（開いている事業）・条件を変えるたびに読み直すこと・「条件を戻す」・アドレスで共有できること・鍵の印を足した。
- ヘッダーのメニュー：「見られる人」で、営業別契約率を「管理者・ブランド管理者だけ」から外し、「一般以外の方（管理者・ブランド管理者・マネージャー・コンサルなど）」の行を足した。
```diff
diff --git a/backend/scripts/guide/articles/common/screen-105.md b/backend/scripts/guide/articles/common/screen-105.md
index 7963e068a..b5a781bee 100644
--- a/backend/scripts/guide/articles/common/screen-105.md
+++ b/backend/scripts/guide/articles/common/screen-105.md
@@ -33,9 +33,10 @@ summary: 画面のいちばん上にあったメニューは、2026年12月に
 次の項目は見られる人が決まっています。見られない項目はメニューに出ません。見られる人が決まっている項目には、メニューで名前の横に鍵の印が付きます。
 - **ローン情報更新**・**セキュリティログ**・**ポータル連携ログ**・**アクセス記録**・**SatBaseサマリー**：管理者だけ
 - **テーブル定義書**：管理者のうち決まった人だけ
-- **アクセス解析**・**営業別契約率**・**予算テーブル**：管理者・ブランド管理者だけ
+- **アクセス解析**・**予算テーブル**：管理者・ブランド管理者だけ
 - **Claudeによる分析**・**共有レポート**：管理者・ブランド管理者・マネージャーだけ
 - **架電ステータス**：管理者・インサイドセールスだけ
+- **営業別契約率**：一般以外の方（管理者・ブランド管理者・マネージャー・コンサルなど）
 
 > 見られない画面を、アドレスを直接入れて開いたときは「この画面を見る権限がありません」と出ます。
 
diff --git a/backend/scripts/guide/articles/common/screen-130.md b/backend/scripts/guide/articles/common/screen-130.md
index 8e44a41e0..279116ce3 100644
--- a/backend/scripts/guide/articles/common/screen-130.md
+++ b/backend/scripts/guide/articles/common/screen-130.md
@@ -4,13 +4,20 @@ section: 画面の使い方
 sort: 130
 summary: 営業ごとの商談顧客数・次アポ・契約と、担当変更理由。
 ---
-左のメニュー「数値管理」の「営業別契約率」（ブランド管理者・管理者のみ）。営業ごとに、商談したお客様のうち何人が次アポ・契約まで進んだかを見ます。
+左のメニュー「数値管理」の「営業別契約率」（一般の権限の方には表示されません）。営業ごとに、商談したお客様のうち何人が次アポ・契約まで進んだかを見ます。
 
 [[画面:営業別契約率]]
 
 ## 絞り込み
 - **部門**：注文営業／建売営業（変えると、課・店舗の選択は外れます）
-- 課・店舗・開始月・終了月（はじめは全期間・全課・全店舗）
+- **課・店舗**：課を選ぶと、店舗はその課の店舗だけになります（はじめはすべての課・すべての店舗）
+- **期間**：開始月〜終了月（はじめは今の期。6月〜翌年5月）
+- はじめの部門は、いま開いている事業に合わせます（建売営業を開いていれば建売営業、それ以外は注文営業）
+- 条件を変えると、そのたびに読み込み直します。「条件を戻す」で、はじめの条件に戻ります
+
+> 選んだ条件は画面のアドレスにも入ります。アドレスをそのまま共有したり、ブックマークしたりすると、同じ条件で開けます。
+
+画面の上の鍵の印は、見られる人が決まっている画面であることを表します。
 
 ## 列の見方
 - **商談顧客数**：商談シートに記録があるか、顧客情報に商談の日付が入っているお客様の人数
```

### backend/scripts/sql/2026-12-08_update_log_2.2.360.sql
update_log の1行（「営業別契約率を速くしました（条件を変えるたびに必要な分だけ読み込みます）。開いたときは今の期・開いている事業（注文／建売）で表示し、条件は画面のアドレスにも残ります。一般以外の権限の方も見られるようになりました。」）と、`build-guide-sql.cjs common/screen-130.md common/screen-105.md` の出力（記事2本の上書き。直前の内容は guide_history に残る）。
