デプロイ手順 v2.2.362　Google 広告の取り込みの直し（MCC の ID・配信先の名前）

⚠️ v2.2.361 のあと（v2.2.362 のブランチは origin/main＝v2.2.361 のマージから切ってある）。v2.2.361 で作った取り込みを、本物の API に通して見つかったことの直し。

| # | 何が変わるか | どこ |
|---|---|---|
| 1 | 更新履歴1行。テーブル定義書（google_ad_clicks の network の説明） | ① DB `backend/scripts/sql/2026-12-08_update_log_2.2.362.sql` |
| 2 | **MCC の ID は 425-718-7654**（v2.2.361 の手順書の 452-718-7654 は誤り）。`.env.prod` を確かめて直す | ② VPS `.env.prod`（コードは変わらない） |
| 3 | 流入履歴の配信先に Discover・Gmail・Googleマップの名前。版の表示 2.2.362 | ① 画面 `frontend` |

- ② のコード・① の PHP・テーブルの形は変えない。ローカルの `docker-compose.yml` の ID と、`docs/deploy-v2.2.361.md` の ID も直した。

## 順序
```
1. GitHub で v2.2.362 を production へマージ（PR。v2.2.361 のあと）
2. ① SQL：2026-12-08_update_log_2.2.362.sql   ← 1回だけ
3. ② VPS：.env.prod の MCC の ID を確かめる → 作り直す
4. ① 画面：ビルドして上げる
```

### 手順2　【① SQL】
```bash
mysql < 2026-12-08_update_log_2.2.362.sql
```
```sql
SELECT no, version, date FROM update_log ORDER BY no DESC LIMIT 3;
```

### 手順3　【② VPS】
```bash
cd ~/dashboard
grep GOOGLE_ADS_ .env.prod
```
- `GOOGLE_ADS_LOGIN_CUSTOMER_ID=4257187654` でなければ直す（`4527187654` だと全アカウントが `401 UNAUTHENTICATED`。中身は CUSTOMER_NOT_FOUND）。
- 鍵がまだなら v2.2.361 の手順 3-1。⚠️ scp の前に `mkdir -p ~/dashboard/secrets/google-ads`（無いと `dest open … Failure`）。
```bash
git fetch --depth 1 origin production
git checkout FETCH_HEAD
git log -1 --oneline
dcp build express-api
dcp up -d express-api
dcp ps express-api
```
起動の2分後から取り込み（初回は約10分）：
```bash
dcp logs --since 20m express-api | grep googleAds
```
`googleAds: 取り込み 完了（クリック N 件・問い合わせ M 回）` ならよい（ローカルでは 157,851 件・637 回）。

### 手順4　【① 画面】
```bash
cd frontend
npm run build
```
`build/` の中身を ① の `/dashboard/` に上げる（`build/index.html` は必ず差し替える）。

## 終わったら（動作確認）
1. 【① SQL】
   ```sql
   SELECT brand, COUNT(*) AS clicks, MIN(click_date), MAX(click_date) FROM google_ad_clicks GROUP BY brand;
   SELECT COUNT(*) AS touches, SUM(g.gclid IS NOT NULL) AS matched
     FROM tracking_touches t LEFT JOIN google_ad_clicks g ON g.gclid = t.gclid
    WHERE t.gclid <> '' AND t.created_at >= CURDATE() - INTERVAL 80 DAY;
   ```
   7ブランドに約90日分。matched が touches の大半（ローカルでは 97%）ならよい。
2. 反響一覧（注文）で Google 広告から来た反響の「流入」→「Google 広告」の欄が出る。配信先が Discover などのとき、日付の後ろに（Discover・スマホ）のように出る。
3. 版の表示が 2.2.362。

## 確かめたこと（ローカル）
- **本物の Google Ads API**（ローカルの ②。鍵は `secrets/google-ads/key.json`）：はじめ MCC の ID 4527187654 で全アカウント 401。`customers:listAccessibleCustomers` が返したのは `customers/4257187654`（国分ハウジンググループ）。直したあと、7アカウント・2026-09-10〜12-08 で **157,851 クリック・637 回・約10分**。
- gclid のある着地 15,757 件のうち **15,320 件（97%）** が結びついた。
- 配信先の内訳：YouTube 91,150・検索 41,427・Discover 11,415・ディスプレイ 6,943・マップ 5,705・Gmail 1,131・検索パートナー 45・P-MAX 6。Discover・Gmail・マップは名前が無かったので足した。
- ① を通した実データ（なごみ工務店の反響）：流入履歴に【PMAX】のキャンペーン。P-MAX は広告グループ・キーワードが空（想定どおり）。
- 画面の型チェック。update_log はローカルに投入済み（no 469）。

## 決めたこと・判断したこと（2026-12-08）
- v2.2.361 はデプロイ済みなので、直しは v2.2.362 に（利用者の指示）。
- かえるホームのクリックが 10万件と多いのは YouTube の配信が多いため。表は gclid の主キーだけで引くので、件数が増えても流入履歴は遅くならない。

## 次の版でやること
- Bander の申請が通ったら `googleAds/clicks.ts` の `GOOGLE_ADS_VENDORS` に `'pt2'`。
- アクセス解析にキャンペーン・キーワード別の着地と CV。取り込みの状態を画面で見られるようにする。
- google_ad_clicks の古い行の整理（YouTube が多く、1年で約60万行の見込み）。

## 学ぶべき知識（この版の作業から）
### Docker
1. **`.env.prod` を変えたら `up -d`**：環境変数はコンテナを作るときに渡る。`restart` では変わらず、`up -d` が差分を見て作り直す。
2. **`dcp exec … ls`**：コンテナの中からファイルが見えるかを確かめる（つないだ鍵の置き場所・持ち主の確認）。
3. **`docker logs --since`**：起動のあとの一部だけ見る。`grep` と組み合わせると、取り込みの1行だけ拾える。

### Linux
1. **scp は送り先のフォルダを作らない**：無いと `dest open … Failure`。先に `ssh … mkdir -p`。
2. **`mkdir -p`**：途中のフォルダもまとめて作る。あっても失敗しない。
3. **`grep 名前 ファイル`**：.env.prod の全体を出さず、必要な行だけ見る（ほかの秘密を画面に出さない）。

### Express
1. **401 の理由は本文の中**：Google は 401 でも `details` に本当の理由（CUSTOMER_NOT_FOUND）を入れる。状態コードだけで判断しない。
2. **切り分けは小さい呼び出しから**：トークンの確認（tokeninfo）→ 見られる顧客の一覧（listAccessibleCustomers）→ 1件の検索、の順で、どこで止まるかを見る。
3. **外部の値の一覧は「知らない値」を前提に**：配信先のように API が増やす値は、対応表に無ければ出さない（壊れない）作りにしておき、実データを見て足す。

### SQL
1. **`SUM(条件)`**：MariaDB では真が1なので、`SUM(g.gclid IS NOT NULL)` で結びついた数を数えられる。
2. **`GROUP BY` で内訳**：取り込んだあと配信先ごとに数えると、想定外の値（DISCOVER など）がすぐ分かる。
3. **定義書は原稿が正**：列の説明を変えたら SQL を出し直して流す（画面の定義書が古いままにならない）。

### React
1. **対応表に足すだけ**：`NETWORK_LABEL` に3つ足すだけで、表示の処理は変えずに済む。
2. **無い値は出さない**：`[…].filter((v) => v !== '')` で、名前の無い配信先は補足から外れる。
3. **版の表示**：`version.ts` を上げないと、利用者の画面が古いまま残ったことに気づけない。

## 変更したコード（レビュー用）
### frontend/src/components/list/TrackingTouches.tsx（全文）
```tsx
import React, { useEffect, useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import apiClient from '../../utils/apiClient';

/**
 * 反響1件の流入履歴（v2.2.199 新規）。反響一覧（注文）の「反響媒体」の欄の「流入」から開く（ListOrder.tsx）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ ② の tracking_touches（features/tracking/touches.ts）。反響の landing_params を読んで着地の記録を探す。
 *   1. 顧客ID（khg_vid）が一致する着地  2. 無ければ gclid などのクリックIDが一致する着地
 * ⚠️ 顧客ID（khg_vid）は tracker.js が訪問者全員に振る（2026-10-20 の追加指示。MA で使う）。⚠️ サイト（ドメイン）ごとの ID。
 * ⚠️ 流入元・キャンペーンは反響に保存されていないので、landing_params から読み取って出す。
 * ⚠️ v2.2.361 gclid が Google 広告の API から取り込んだクリックにあれば、キャンペーン名・広告グループ・キーワードを出す
 *   （② googleAds/clicks.ts。いまは PURE GROWTH の広告だけ。約90日前より古いクリックは無い）。
 * ─────────────────────────────────────────────
 */

/** 反響一覧の札に出す流入元。⚠️ 決め方はフォーム・tracker.js と同じ順。広告の情報が無く ID だけなら「ID」 */
export const landingLabel = (landingParams: string | null | undefined): string => {
    if (!landingParams) return '';
    let p: URLSearchParams;
    try { p = new URLSearchParams(landingParams); } catch { return ''; }
    if (p.get('utm_source')) return p.get('utm_source') ?? '';
    if (p.get('fbclid')) return 'Facebook/Instagram';
    if (p.get('gclid') || p.get('wbraid') || p.get('gbraid')) return 'Google';
    if (p.get('yclid')) return 'Yahoo';
    if (p.get('flyer')) return 'Flyer';
    return p.get('khg_vid') ? 'ID' : '';
};

/** パラメータの見出し */
const PARAM_LABEL: Record<string, string> = {
    gclid: 'gclid（Google広告）', gbraid: 'gbraid（Google広告）', wbraid: 'wbraid（Google広告）', fbclid: 'fbclid（Meta広告）', yclid: 'yclid（Yahoo!広告）',
    gad_source: 'gad_source', gad_campaignid: 'gad_campaignid（Google広告のキャンペーン）',
    utm_source: 'utm_source（流入元）', utm_medium: 'utm_medium（媒体）', utm_campaign: 'utm_campaign（キャンペーン）', utm_term: 'utm_term（キーワード）', utm_content: 'utm_content（広告）',
    flyer: 'flyer（チラシ）',
};

/** Google 広告のクリック情報（② googleAds/clicks.ts の GoogleClick） */
interface GoogleClick {
    clickDate: string;
    campaign: string;
    adGroup: string;
    keyword: string;
    matchType: string;
    device: string;
    network: string;
}

const MATCH_TYPE_LABEL: Record<string, string> = { EXACT: '完全一致', PHRASE: 'フレーズ一致', BROAD: '部分一致' };
const DEVICE_LABEL: Record<string, string> = { MOBILE: 'スマホ', DESKTOP: 'パソコン', TABLET: 'タブレット', CONNECTED_TV: 'テレビ' };
const NETWORK_LABEL: Record<string, string> = {
    SEARCH: '検索', SEARCH_PARTNERS: '検索パートナー', CONTENT: 'ディスプレイ', YOUTUBE: 'YouTube', YOUTUBE_SEARCH: 'YouTube', YOUTUBE_WATCH: 'YouTube', DISCOVER: 'Discover', GMAIL: 'Gmail', MAPS: 'Googleマップ', MIXED: 'P-MAX など',
};

/** キーワード（マッチタイプ） */
const keywordText = (g: GoogleClick): string =>
    g.keyword ? `${g.keyword}${MATCH_TYPE_LABEL[g.matchType] ? `（${MATCH_TYPE_LABEL[g.matchType]}）` : ''}` : '';

/** 検索・スマホ などの補足 */
const clickNote = (g: GoogleClick): string =>
    [NETWORK_LABEL[g.network] ?? '', DEVICE_LABEL[g.device] ?? ''].filter((v) => v !== '').join('・');

interface Touch {
    id: number;
    createdAt: string;
    site: string;
    source: string;
    params: Record<string, string>;
    landingUrl: string;
    referrer: string;
    google: GoogleClick | null;
}

interface Result {
    found: boolean;
    landing: Record<string, string>;
    visitorId: string;
    source: string;
    campaign: string;
    matchedBy: 'khg_vid' | 'click_id' | null;
    googleClick: GoogleClick | null;
    touches: Touch[];
    limit: number;
}

interface Props {
    inquiryId: string | null;
    customerName: string;
    onClose: () => void;
}

const TrackingTouches: React.FC<Props> = ({ inquiryId, customerName, onClose }) => {
    const [result, setResult] = useState<Result | null>(null);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (inquiryId === null) return;
        let cancelled = false;
        setResult(null);
        setError('');
        setCopied(false);
        (async () => {
            try {
                const response = await apiClient.post('', { request: 'tracking_touches', inquiry_id: inquiryId });
                if (!cancelled) setResult(response.data as Result);
            } catch (e) {
                console.error('tracking_touches failed:', e);
                if (!cancelled) setError('流入履歴を読み込めませんでした。');
            }
        })();
        return () => { cancelled = true; };
    }, [inquiryId]);

    const copyId = async () => {
        if (!result?.visitorId) return;
        try {
            await navigator.clipboard.writeText(result.visitorId);
            setCopied(true);
        } catch {
            setCopied(false);
        }
    };

    const landingKeys = result ? Object.keys(result.landing) : [];

    return (
        <Modal show={inquiryId !== null} onHide={onClose} size="lg" scrollable>
            <style>{CSS}</style>
            <Modal.Header closeButton>
                <Modal.Title style={{ fontSize: '15px' }}>流入履歴{customerName ? `（${customerName}）` : ''}</Modal.Title>
            </Modal.Header>
            <Modal.Body className="tt_body">
                {error !== '' && <div className="alert alert-danger" style={{ fontSize: '13px' }}>{error}</div>}
                {result === null && error === '' && <div className="tt_empty">読み込み中…</div>}
                {result !== null && (
                    <>
                        <div className="tt_cards">
                            <div className="tt_card">
                                <div className="tt_label">顧客ID</div>
                                {result.visitorId ? (
                                    <div className="tt_id_row">
                                        <code className="tt_id">{result.visitorId}</code>
                                        <button type="button" className="tt_btn" onClick={copyId}>{copied ? 'コピーしました' : 'コピー'}</button>
                                    </div>
                                ) : <div className="tt_none">なし（タグを貼る前の反響、またはタグの無いページからの送信）</div>}
                            </div>
                            <div className="tt_card">
                                <div className="tt_label">流入元</div>
                                <div className="tt_value">{result.source || '—'}</div>
                            </div>
                            <div className="tt_card">
                                <div className="tt_label">キャンペーン（utm_campaign）</div>
                                <div className="tt_value">{result.campaign || '—'}</div>
                            </div>
                        </div>

                        {result.googleClick && (
                            <>
                                <div className="tt_section">Google 広告（反響と一緒に届いたクリック）<span className="tt_how">広告の管理画面から取り込んだ情報</span></div>
                                <dl className="tt_params tt_google">
                                    <dt>キャンペーン</dt><dd>{result.googleClick.campaign || '—'}</dd>
                                    <dt>広告グループ</dt><dd>{result.googleClick.adGroup || '—'}</dd>
                                    <dt>キーワード</dt><dd>{keywordText(result.googleClick) || '—'}</dd>
                                    <dt>クリックした日</dt><dd>{result.googleClick.clickDate}{clickNote(result.googleClick) ? `（${clickNote(result.googleClick)}）` : ''}</dd>
                                </dl>
                            </>
                        )}

                        {landingKeys.length > 0 && (
                            <>
                                <div className="tt_section">反響と一緒に届いた広告の情報</div>
                                <dl className="tt_params">
                                    {landingKeys.map((k) => (
                                        <React.Fragment key={k}>
                                            <dt>{PARAM_LABEL[k] ?? k}</dt><dd>{result.landing[k]}</dd>
                                        </React.Fragment>
                                    ))}
                                </dl>
                            </>
                        )}

                        <div className="tt_section">
                            広告からの着地（新しい順）
                            {result.matchedBy === 'khg_vid' && <span className="tt_how">顧客IDで結びつけました（同じブラウザの着地）</span>}
                            {result.matchedBy === 'click_id' && <span className="tt_how is_warn">顧客IDが無いため、クリックID（gclid など）で結びつけました</span>}
                        </div>
                        {result.touches.length === 0 ? (
                            <div className="tt_empty">
                                {result.matchedBy === null ? '結びつける情報がありません。' : '広告からの着地の記録はありません（自然検索・直接の訪問など）。'}
                            </div>
                        ) : (
                            <div className="tt_table_wrap">
                                <table className="tt_table">
                                    <thead>
                                        <tr><th>日時</th><th>サイト</th><th>流入元</th><th>キャンペーン</th><th>着地したページ</th></tr>
                                    </thead>
                                    <tbody>
                                        {result.touches.map((t) => (
                                            <tr key={t.id}>
                                                <td className="tt_date">{t.createdAt}</td>
                                                <td>{t.site}</td>
                                                <td>{t.source}{t.params.utm_medium ? <div className="tt_sub">{t.params.utm_medium}</div> : null}</td>
                                                <td>
                                                    {t.google?.campaign || t.params.utm_campaign || t.params.gad_campaignid || ''}
                                                    {t.google?.adGroup ? <div className="tt_sub">広告グループ：{t.google.adGroup}</div> : null}
                                                    {t.google && keywordText(t.google) ? <div className="tt_sub">キーワード：{keywordText(t.google)}</div> : null}
                                                </td>
                                                <td className="tt_url">{t.landingUrl}{t.referrer && <div className="tt_sub">参照元：{t.referrer}</div>}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {result.touches.length >= result.limit && <div className="tt_sub">新しい {result.limit} 件だけを出しています。</div>}
                            </div>
                        )}
                    </>
                )}
            </Modal.Body>
        </Modal>
    );
};

/** ⚠️ GoogleReview.tsx と同じ配色（接頭辞 tt_） */
const CSS = `
.tt_body { font-size: 13px; color: #1f2937; }
.tt_cards { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 12px; }
.tt_card { flex: 1 1 180px; border: 1px solid #e5e7eb; border-radius: 10px; padding: 8px 12px; background: #fff; min-width: 0; }
.tt_card:first-child { flex-basis: 100%; }
.tt_label { font-size: 11px; font-weight: 700; color: #6b7280; }
.tt_value { font-size: 15px; font-weight: 700; word-break: break-all; }
.tt_id_row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.tt_id { font-family: ui-monospace, Consolas, monospace; font-size: 13px; color: #1f2937; background: #f3f4f6; border-radius: 6px; padding: 2px 8px; }
.tt_none { font-size: 12px; color: #9ca3af; }
.tt_btn { border: 1px solid #e5e7eb; background: #fff; border-radius: 8px; padding: 3px 10px; font-size: 11px; font-weight: 700; cursor: pointer; color: #374151; }
.tt_btn:hover { background: #f8fafc; }
.tt_section { font-size: 12px; font-weight: 700; margin: 14px 0 6px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.tt_how { font-size: 10px; font-weight: 700; color: #047857; background: #ecfdf5; border-radius: 999px; padding: 1px 8px; }
.tt_how.is_warn { color: #92400e; background: #fffbeb; }
.tt_params { display: grid; grid-template-columns: max-content 1fr; gap: 2px 14px; margin: 0; font-size: 12px; }
.tt_params dt { color: #6b7280; font-weight: 400; }
.tt_params dd { margin: 0; word-break: break-all; font-family: ui-monospace, Consolas, monospace; font-size: 11px; }
.tt_google dd { font-family: inherit; font-size: 12px; }
.tt_table_wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: auto; }
.tt_table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
.tt_table th { position: sticky; top: 0; background: #f8fafc; border-bottom: 1px solid #e5e7eb; padding: 7px 10px; font-size: 11px; color: #4b5563; white-space: nowrap; }
.tt_table td { border-bottom: 1px solid #f1f5f9; padding: 7px 10px; vertical-align: top; }
.tt_date { white-space: nowrap; font-variant-numeric: tabular-nums; }
.tt_url { word-break: break-all; }
.tt_sub { font-size: 11px; color: #6b7280; }
.tt_empty { color: #9ca3af; font-size: 12px; padding: 8px 0; }
`;

export default TrackingTouches;
```

### 差分（TrackingTouches.tsx・docker-compose.yml・google_ad_clicks.md・deploy-v2.2.361.md・version.ts）
```diff
warning: in the working copy of 'backend/scripts/tabledef/tables/google_ad_clicks.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docker-compose.yml', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'docs/deploy-v2.2.361.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'frontend/src/components/list/TrackingTouches.tsx', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'frontend/src/utils/version.ts', LF will be replaced by CRLF the next time Git touches it
diff --git a/backend/scripts/tabledef/tables/google_ad_clicks.md b/backend/scripts/tabledef/tables/google_ad_clicks.md
index b2e398161..dc7367240 100644
--- a/backend/scripts/tabledef/tables/google_ad_clicks.md
+++ b/backend/scripts/tabledef/tables/google_ad_clicks.md
@@ -22,7 +22,7 @@ Google 広告の1クリック＝1行（v2.2.361）。主キーは gclid。
 - keyword: 入札したキーワード（検索広告のときだけ。お客様が打ち込んだ語そのものではない）
 - match_type: キーワードのマッチタイプ（EXACT 完全一致・PHRASE フレーズ一致・BROAD 部分一致）
 - device: 端末（MOBILE・DESKTOP・TABLET など）
-- network: 配信先（SEARCH 検索・CONTENT ディスプレイ・YOUTUBE・MIXED（P-MAX など）など）
+- network: 配信先（SEARCH 検索・SEARCH_PARTNERS・CONTENT ディスプレイ・YOUTUBE・DISCOVER・GMAIL・MAPS・MIXED（P-MAX など））
 - click_type: クリックの種類（URL_CLICKS など）
 - slot: 広告の位置（SEARCH_TOP・SEARCH_OTHER など）
 - page_number: 検索結果のページ番号（検索のときだけ）
diff --git a/docker-compose.yml b/docker-compose.yml
index 2cbccbaeb..6d1ca5bbb 100644
--- a/docker-compose.yml
+++ b/docker-compose.yml
@@ -91,7 +91,7 @@ services:
       # かえるホームの物件を渡す API の合い言葉。⚠️ 開発用のダミー値（32文字以上）。本番の値は ② VPS の .env.prod にのみ書く（v2.2.322）
       - KAERU_PROPERTY_API_KEY=localtest-kaeru-property-api-key-0001
       # Google 広告の MCC と広告アカウント（v2.2.361。秘密の値ではない。本番は ② VPS の .env.prod）。⚠️ 鍵が無ければ取り込みをしない
-      - GOOGLE_ADS_LOGIN_CUSTOMER_ID=4527187654
+      - GOOGLE_ADS_LOGIN_CUSTOMER_ID=4257187654
       - GOOGLE_ADS_ACCOUNTS=kh:5328991468,khf:9435314784,nagomi:9685918803,jh:1074877394,djh:5586527462,2l:3625423582,pg:4951845723
     env_file:
       # Meta 広告 API のトークンと対象の ID（v2.2.203。META_ACCESS_TOKEN・META_AD_ACCOUNTS）。
diff --git a/docs/deploy-v2.2.361.md b/docs/deploy-v2.2.361.md
index 1036c8e34..bcda20a7e 100644
--- a/docs/deploy-v2.2.361.md
+++ b/docs/deploy-v2.2.361.md
@@ -10,7 +10,7 @@
 
 - ① の PHP は変えない（新しい request は無い。`tracking_touches` は前からある）。
 - **開発者トークンは要らない**（2026-09-09 に Google が廃止）。認証はサービスアカウントの鍵（JSON）だけ。アクセスのレベルは GCP のプロジェクトで Explorer（本番の広告アカウントを読める。1日 2,880 回まで）。
-- サービスアカウントは MCC「国分ハウジンググループ」（452-718-7654）のユーザーに読み取り専用で追加済み（2026-12-08）。
+- サービスアカウントは MCC「国分ハウジンググループ」（425-718-7654）のユーザーに読み取り専用で追加済み（2026-12-08）。
 - 画面に付けるのは **PURE GROWTH の広告の着地だけ**（utm_campaign・utm_medium に `_pt2` が無いもの。アクセス解析の業者別と同じ判定）。Bander は API の利用を申請中。
 
 ## 順序
@@ -54,7 +54,7 @@ ls -la secrets/google-ads
 
 **3-2 .env.prod に2行足す**（秘密ではないが、ほかの設定と同じく .env.prod に書く）
 ```
-GOOGLE_ADS_LOGIN_CUSTOMER_ID=4527187654
+GOOGLE_ADS_LOGIN_CUSTOMER_ID=4257187654
 GOOGLE_ADS_ACCOUNTS=kh:5328991468,khf:9435314784,nagomi:9685918803,jh:1074877394,djh:5586527462,2l:3625423582,pg:4951845723
 ```
 - 左がブランドキー（tracking_sites.brand）、右が広告アカウントID。kh 国分ハウジング／khf かえるホーム／nagomi なごみ工務店／jh ジャスフィーホーム／djh デイジャストハウス／2l ニーエルホーム（2L home）／pg PGハウス九州。
@@ -1005,7 +1005,7 @@ index ac77e50ee..2cbccbaeb 100644
        # かえるホームの物件を渡す API の合い言葉。⚠️ 開発用のダミー値（32文字以上）。本番の値は ② VPS の .env.prod にのみ書く（v2.2.322）
        - KAERU_PROPERTY_API_KEY=localtest-kaeru-property-api-key-0001
 +      # Google 広告の MCC と広告アカウント（v2.2.361。秘密の値ではない。本番は ② VPS の .env.prod）。⚠️ 鍵が無ければ取り込みをしない
-+      - GOOGLE_ADS_LOGIN_CUSTOMER_ID=4527187654
++      - GOOGLE_ADS_LOGIN_CUSTOMER_ID=4257187654
 +      - GOOGLE_ADS_ACCOUNTS=kh:5328991468,khf:9435314784,nagomi:9685918803,jh:1074877394,djh:5586527462,2l:3625423582,pg:4951845723
      env_file:
        # Meta 広告 API のトークンと対象の ID（v2.2.203。META_ACCESS_TOKEN・META_AD_ACCOUNTS）。
diff --git a/frontend/src/components/list/TrackingTouches.tsx b/frontend/src/components/list/TrackingTouches.tsx
index efabd4013..18748c5bb 100644
--- a/frontend/src/components/list/TrackingTouches.tsx
+++ b/frontend/src/components/list/TrackingTouches.tsx
@@ -50,7 +50,7 @@ interface GoogleClick {
 const MATCH_TYPE_LABEL: Record<string, string> = { EXACT: '完全一致', PHRASE: 'フレーズ一致', BROAD: '部分一致' };
 const DEVICE_LABEL: Record<string, string> = { MOBILE: 'スマホ', DESKTOP: 'パソコン', TABLET: 'タブレット', CONNECTED_TV: 'テレビ' };
 const NETWORK_LABEL: Record<string, string> = {
-    SEARCH: '検索', SEARCH_PARTNERS: '検索パートナー', CONTENT: 'ディスプレイ', YOUTUBE: 'YouTube', YOUTUBE_SEARCH: 'YouTube', YOUTUBE_WATCH: 'YouTube', MIXED: 'P-MAX など',
+    SEARCH: '検索', SEARCH_PARTNERS: '検索パートナー', CONTENT: 'ディスプレイ', YOUTUBE: 'YouTube', YOUTUBE_SEARCH: 'YouTube', YOUTUBE_WATCH: 'YouTube', DISCOVER: 'Discover', GMAIL: 'Gmail', MAPS: 'Googleマップ', MIXED: 'P-MAX など',
 };
 
 /** キーワード（マッチタイプ） */
diff --git a/frontend/src/utils/version.ts b/frontend/src/utils/version.ts
index d344aa3bd..9f99d2979 100644
--- a/frontend/src/utils/version.ts
+++ b/frontend/src/utils/version.ts
@@ -1 +1 @@
-export const newVersion = '2.2.361';
+export const newVersion = '2.2.362';
```

### backend/scripts/sql/2026-12-08_update_log_2.2.362.sql
```sql
-- =====================================================================
-- v2.2.362 Google 広告の取り込みの直し（MCC の ID・配信先の名前） ＋ update_log
--
-- ⚠️ 実行環境: ① レンタルサーバー（mysql / phpMyAdmin）。⚠️ ローカルも同じ SQL。⚠️ 1回だけ。
-- =====================================================================

INSERT INTO update_log (version, date, note) VALUES
('2.2.362', '2026-12-08', '流入履歴の Google 広告の配信先に、Discover・Gmail・Googleマップを表示するようにしました。');

-- ---------------------------------------------------------------
-- テーブル定義書（google_ad_clicks の network の説明）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成
-- ---------------------------------------------------------------
-- ---------------------------------------------------------------
-- テーブル定義書（1 テーブル）。backend/scripts/tabledef/build-tabledef-sql.cjs で作成（2.2.362）
-- ⚠️ 先に table_definition / column_definition の表があること（2026-11-25_update_log_2.2.301.sql）
-- ⚠️ 原稿に無い列の説明は消す（原稿が正）
-- ---------------------------------------------------------------
-- google_ad_clicks：Google 広告のクリック情報
INSERT INTO table_definition (table_name, title, business, description, source, updated_version, updated_at)
  VALUES ('google_ad_clicks', 'Google 広告のクリック情報', 'common', 'Google 広告の1クリック＝1行（v2.2.361）。主キーは gclid。
書くのは ② features/googleAds/importer.ts（Google Ads API の click_view。起動の2分後と6時間ごと。scheduler.ts）。初回は約90日前から、次からは最後の日の2日前から今日までを読み直して上書きする。
読むのは反響ごとの流入の一覧（request tracking_touches。features/tracking/touches.ts → list/TrackingTouches.tsx）。tracking_touches.gclid と結ぶ。
⚠️ 対象は .env の GOOGLE_ADS_ACCOUNTS の広告アカウント（MCC 国分ハウジンググループ経由）。⚠️ 画面に付けるのは PURE GROWTH の広告の着地だけ（googleAds/clicks.ts の GOOGLE_ADS_VENDORS）。
⚠️ Google が返すのは約90日前まで。それより古いクリックは取り込めない（取り込んだ行は消さない）。', '改修', '2.2.362', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(title <=> VALUES(title) AND business <=> VALUES(business) AND description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    title = VALUES(title), business = VALUES(business), description = VALUES(description), source = VALUES(source);
DELETE FROM column_definition WHERE table_name = 'google_ad_clicks' AND column_name NOT IN ('gclid', 'brand', 'customer_id', 'click_date', 'campaign_id', 'campaign_name', 'ad_group_id', 'ad_group_name', 'keyword', 'match_type', 'device', 'network', 'click_type', 'slot', 'page_number', 'imported_at');
INSERT INTO column_definition (table_name, column_name, description, source, updated_version, updated_at) VALUES
  ('google_ad_clicks', 'gclid', 'Google 広告のクリックID（tracking_touches.gclid と同じ値）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'brand', 'ブランドキー（GOOGLE_ADS_ACCOUNTS の左側。tracking_sites.brand と同じ）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'customer_id', '広告アカウントID（ハイフン無しの10桁）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'click_date', 'クリックした日（広告アカウントの時間帯）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'campaign_id', 'キャンペーンID', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'campaign_name', 'キャンペーン名', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'ad_group_id', '広告グループID（P-MAX などでは空）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'ad_group_name', '広告グループ名（広告グループの一覧から引く。P-MAX などでは空）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'keyword', '入札したキーワード（検索広告のときだけ。お客様が打ち込んだ語そのものではない）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'match_type', 'キーワードのマッチタイプ（EXACT 完全一致・PHRASE フレーズ一致・BROAD 部分一致）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'device', '端末（MOBILE・DESKTOP・TABLET など）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'network', '配信先（SEARCH 検索・SEARCH_PARTNERS・CONTENT ディスプレイ・YOUTUBE・DISCOVER・GMAIL・MAPS・MIXED（P-MAX など））', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'click_type', 'クリックの種類（URL_CLICKS など）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'slot', '広告の位置（SEARCH_TOP・SEARCH_OTHER など）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'page_number', '検索結果のページ番号（検索のときだけ）', '改修', '2.2.362', NOW()),
  ('google_ad_clicks', 'imported_at', '最後に取り込んだ日時', '改修', '2.2.362', NOW())
  ON DUPLICATE KEY UPDATE updated_version = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_version, VALUES(updated_version)),
    updated_at = IF(description <=> VALUES(description) AND source <=> VALUES(source), updated_at, VALUES(updated_at)),
    description = VALUES(description), source = VALUES(source);
```
