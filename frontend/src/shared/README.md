# src/shared

いくつもの画面で使う「画面の部品」と「フック」を置く場所です（v2.2.312〜）。

- `utils/` との違い：`utils/` は計算・変換の関数（日付・金額・CSV など）。ここは画面に関わるもの（React のフック・部品）。
- 1つの画面でしか使わないものは、その画面のフォルダに置く。2つ以上の画面で使うようになったら、ここへ移す。
- 置いたら、ファイルの先頭のコメントに「何に使うか・使い方の例・気をつけること」を書く。

## hooks

| ファイル | 何をするか | 使っている画面 |
|---|---|---|
| `hooks/useNearBottom.ts` | スクロールが下の端に近づいたら続きを読む（表の枠／画面全体。⚠️ v2.2.369 画面全体は PC では右の枠 `.pl_main`） | 媒介獲得台帳・SatBaseサマリー・仕入案件一覧・業者マスタ・イベント広告費・ISカレンダー・売り反響・買い反響 |
| `hooks/useGatewayGet.ts` | ② の GET を1本送って結果を持つ（条件が変わったら読み直す・古い応答で上書きしない）。`fallback` を渡すと、② に届かないときに今までの POST などで読む（`via` でどちらか分かる）（v2.2.336〜） | ISカレンダー・4半期サマリー・マーケティング用・反響MAP・チームサマリーの反響MAP・チームサマリーの Meta 広告・チームサマリーの市況情報・営業別契約率 |
| `hooks/useDebounce.ts` | 入力欄の値を、打ち終わって少し待ってから確定させる（`inputValue` は欄に、`debouncedValue` は絞り込み・通信に使う）。1文字ごとに読みに行かない。v2.2.346 で database/useDebounce.ts から移した（あちらは渡し直しているだけ） | 顧客DB（注文・建売・中古・仲介業者・物件）・SatBaseデータベース・仕入案件一覧・業者マスタ |
| `hooks/useInView.ts` | 要素が画面に見えたら true（一度見えたら true のまま）。スクロールの枠の中なら `root` にその枠を渡す。`active` が false のあいだは見張らない（上の部品の読み込み中など）。見えるまで読み込まないときに使う（v2.2.352〜） | チームサマリーの反響MAP・Meta 広告・市況情報・競合サマリー |
| `hooks/useColumnVisibility.ts` | 表に出す列をチェックボックスで選ぶ（`ColumnDef` の `hidden` ははじめ出さない・`fixed` は外せない）。選び方は人ごとに user_state の `columns.<画面>` に残す（名前は shared/userState/keys.ts と ② の USER_STATE_KEYS に足す）。選ぶ欄は `ui/ColumnToggle.tsx`（v2.2.367〜） | 土地情報・顧客DB（顧客の編集の土地検索） |
| `hooks/useToggleGet.ts` | トグルを入れたときだけ ② の GET を送る（入れるたびに読み直す・切ると送らない）。`useGatewayGet` の上に ON／OFF を足したもの。部品が出し直される画面では、ON／OFF を親で覚えて `initial`・`onToggle` で渡す。スイッチの見た目は `ui/ToggleSwitch.tsx`（v2.2.373〜） | マーケティング用（表ごとの消化予算） |
| `hooks/useSortable.ts` | 見出しを押して表を並べ替える（同じ列でもう一度押すと逆・空は最後・先頭の合計の行を固定できる）。v2.2.344 で teamSummary/teamSummaryRules.ts から移した（あちらは渡し直しているだけ） | チームサマリー・マーケティング用・Meta 広告の表（meta/MetaAdsTable.tsx）・アクセス記録（画面ごと・担当者ごと）・チームサマリーの市況情報 |

## browser

ブラウザの操作（v2.2.367〜）。

| ファイル | 何をするか | 使っている画面 |
|---|---|---|
| `browser/openTabs.ts` | いくつものページを新しいタブでまとめて開く（`max` 件まで）。ブラウザのポップアップの止めにかかった数（`blocked`）と開かなかった数（`skipped`）を返す。⚠️ 人がボタンを押したときだけ呼ぶ | 土地情報 |
| `browser/pageScroller.ts` | ページ全体の縦スクロールを受け持つ枠を返す（`pageScroller`。PC は右の枠 `.pl_main`、スマホは `null`＝window）・下の端までの距離（`pageDistanceToBottom`）・一番上へ戻す（`scrollPageTop`）。⚠️ v2.2.369 から PC は window がスクロールしないので、`window.scrollTo`・`window.scrollY` を直接使わずにこれを通す | useNearBottom・日次アプローチ・架電キュー |

## chart

グラフの部品（v2.2.344〜）。何を軸にするか・色・名前は呼ぶ側が決め、部品は描くだけ（BI の画面で使い回すため）。

| ファイル | 何をするか | 使っている画面 |
|---|---|---|
| `chart/QuadrantChart.tsx` | 4象限の散布図（recharts）。境目の点線・象限ごとの薄い地色と名前・点の名前。点を押すと `onSelect`、選んだ点は枠が太くなる | マーケティング用 |

## competitor

競合サマリー（競合他社ごとの総数・契約・失注・勝率・追客中 × ブランド）（v2.2.358〜。components/header/competitor から移した）。② の GET `competitor_summary`・`competitor_cards`。

| ファイル | 何をするか | 使っている画面 |
|---|---|---|
| `competitor/competitorRules.ts` | 数え方・絞り込み（営業課・店舗・期間＝反響日の月。`filterRows`）・並べ替え・カードの案件。⚠️ ② の `features/competitorSummary.ts` と同じ式（片方だけ直さない） | 競合サマリー・チームサマリーの競合サマリー |
| `competitor/competitorApi.ts` | GET の読み込み（`useCompetitorSummary`・`useCompetitorCards`。usePagedList）・② に届かないときの予備（POST `competitor` を1回だけ読む `useCompetitorFull`）・② に送る条件（`competitorParams`） | 競合サマリー・チームサマリーの競合サマリー |
| `competitor/CompetitorTable.tsx` | 表（先頭列・見出し2段・総数行を固定。見出しで並べ替え＝SortableTh。下までスクロールで続き）と、契約・失注の数字を押したときのカード。条件は呼ぶ側が持ち、選択肢と件数は `onMeta` で返す。`fill`（全画面）か `maxHeight`。接頭辞 `cmp_`（⚠️ `cs_` は CampaignSummary・CallStatusSettings が使っている） | 競合サマリー・チームサマリーの競合サマリー |

## staffContract

営業別契約率（営業ごとの商談顧客数・次アポ・契約・契約率と担当変更理由）（v2.2.360〜。header/activity/StaffContractRate.tsx から移した）。② の GET `staff_contract_rate`。

| ファイル | 何をするか | 使っている画面 |
|---|---|---|
| `staffContract/staffContractRules.ts` | 型・部門（`DEPARTMENTS`・開いている事業から決める `departmentOf`）・見られる人（`canViewStaffContract`＝一般以外。⚠️ ② の同じ名前の関数と同じ条件）・② に送る条件（`staffContractParams`）・今の期と期間の選択肢（`staffContractTerm`）・並べ替え（`sortStaffRows`）・合計（`staffTotalsOf`）。⚠️ `rate`・`percent` は v2.2.367 から `format/ratio.ts` を渡し直しているだけ（レガシー） | 営業別契約率 |
| `staffContract/staffContractApi.ts` | GET の読み込み（`useStaffContractRate`。useGatewayGet。予備は無い＝① に PHP 版が無いため） | 営業別契約率 |

## format

画面に出す名前をそろえる関数（v2.2.314〜）。DB の値はそのままで、表示だけを変える。

| ファイル | 何をするか | 使っている画面 |
|---|---|---|
| `format/ratio.ts` | 歩留まり（○○率）の割り算 `rate`（小数1桁の %。分母0は null）と表示 `percent`（'12.5%'／'—'）・2つをまとめた `pctOf`。⚠️ 丸めの違う古い関数（toFixed だけ・切り上げ・整数）は数字が 0.1 ずれるので、同じ丸めのものだけ置き換える（v2.2.367〜） | 営業別契約率・紹介キャンペーンサマリー・重複反響サマリー |
| `format/unitPrice.ts` | 単価（広告費 ÷ 件数）`unitPrice`（四捨五入・件数0は null。店舗別広告費の unitPrice と同じ式）と金額の表示 `yen`（'¥1,234'／'―'）（v2.2.373〜） | マーケティング用（消化予算） |
| `format/jstDate.ts` | 日本時間の日時の文字列（② の 'YYYY-MM-DD HH:MM:SS'）を読む `parseJst`・何時間前か `hoursSince`・表示 `monthDay`（'12/10'）・`monthDayTime`（'12/10 08:05'）（v2.2.376〜） | 土地情報（確認日・売却日・巡回の状況） |
| `format/mediumLabel.ts` | 反響媒体の「公式LINE」を「ALLGRIT」と表示する（`mediumLabel`）。絞り込みで両方を同じ媒体として比べる（`mediumIncludes`） | 反響一覧（注文・建売・中古）・重複の札・顧客DB（注文・建売・中古）・顧客の編集（反響媒体・商談ステップ）・物件の登録／集計・反響MAP・販促媒体別広告費・店舗別広告費・店舗別反響推移・販促媒体別反響推移（注文・建売）・予算の表・予算の経理・失注一覧・顧客の一覧の小窓・商談記録・重複反響の集計・Claude による分析のグラフ |

## map

反響MAP の地図（v2.2.352〜）。絞り込みは ② の GET `map_points`（座標とエリア別の件数だけを返す）。部品は描くだけで、条件は呼ぶ側の state。

| ファイル | 何をするか | 使っている画面 |
|---|---|---|
| `map/LeadMap.tsx` | 地図（クラスター）とエリア別集計。点が変わったらクラスターの中身だけを差し替える。読み込み中は前の点を薄く残す。`toolbar` に切り替えボタンなどを置く。応答に `center`（選んでいる店舗の位置。shop_list.lat・lng）があれば、店舗が変わったときだけ地図をそこへ移す（v2.2.353〜） | 反響MAP（注文・建売・中古）・チームサマリー |
| `map/MapPhaseToggle.tsx` | 総反響（全反響）・来場・契約のアイコンつきの切り替え（ピンと同じ色）。名前は呼ぶ側が渡す | 反響MAP・チームサマリー |
| `map/leadMapApi.ts` | `useLeadMapPoints`（map_points を読む。`basis=actual` で実績日起算）・型・フェーズの色とアイコン・予備（POST map を1回読んで ② と同じ判定をする `filterMapRows`） | 反響MAP・チームサマリー |
| `map/leadMapStyle.ts` | 上の部品の CSS（接頭辞 `lm_`。`useOnceStyle` で1回だけ入れる） | ― |

## market

市況（e-Stat の人口・世帯・着工）のグラフと定数（v2.2.356〜。components/market から移した）。

| ファイル | 何をするか | 使っている画面 |
|---|---|---|
| `market/chartTheme.ts` | chart.js の共通の色・軸・凡例の設定（v2.2.356 で components/market から移した） | マーケット情報・チームサマリーの市況情報 |
| `market/marketData.ts` | 5歳階級（`AGE_BANDS`・`ageBandLabel`）・世帯の家族類型（`HOUSEHOLD_TYPES`・グループと内訳の名前）・住宅の種類（`HOUSE_KINDS`）と、人口ピラミッド・世帯の内訳の行を作る `toPyramid`・`toHouseholds` | マーケット情報・チームサマリーの市況情報 |
| `market/ChartBlock.tsx` | 見出しつきのグラフの枠 | マーケット情報・チームサマリーの市況情報 |
| `market/PopulationPyramid.tsx` | 人口ピラミッド（男女・5歳階級）。`height` を変えられる | マーケット情報・チームサマリーの市況情報 |
| `market/HouseholdBreakdown.tsx` | 世帯の家族類型のグラフと11行の表（接頭辞 `hh_`。⚠️ `hb_` は ui/HintBubble.tsx が使っている） | マーケット情報・チームサマリーの市況情報 |

## meta

Meta 広告（自社）の成果（v2.2.355〜）。

| ファイル | 何をするか | 使っている画面 |
|---|---|---|
| `meta/MetaAdsTable.tsx` | 合計（費用・表示・クリック・CTR・CV・CPA）と広告ごとの表（見出しで並べ替え。useSortable・SortableTh）。行の形（`MetaAdRow`）は ② の `tracking_detail`・`team_summary_meta` の `ads`。`loading` のあいだは表の中に DataLoading。v2.2.355 でアクセス解析の詳細から切り出した | アクセス解析の詳細・チームサマリー |

## period

月と期（Y年5月期 ＝ 前年6月〜その年の5月）の計算（v2.2.343〜）。月は 'YYYY-MM'。

| ファイル | 何をするか | 使っている画面 |
|---|---|---|
| `period/fiscal.ts` | 月が入っている期（`fiscalYearOf`）・期の最初と最後の月（`fiscalRange`）・2つの月のあいだの月（`monthsBetween`）・期の一覧の最初〜最後の月（`monthsOfFiscalYears`。期間の選択肢。v2.2.344〜）・1年前の同じ月（`lastYearOf`）・先月（`lastMonthOf`。v2.2.345〜）・その月の期の6月〜その月（`fiscalToDate`。v2.2.345〜）・URL（YYYYMM）や表示（YYYY/MM）との変換 | 全社報告用フォーマット・マーケティング用・競合サマリー（今の期・期間の選択肢）・営業別契約率 |

## sort

並び順の関数（v2.2.334〜）。

| ファイル | 何をするか | 使っている画面 |
|---|---|---|
| `sort/staffSorter.ts` | 担当営業を役職の順 → 社員番号の順に並べる（`[...staff].sort(staffSorter())`）。⚠️ `utils/staffSorter.ts` はここを渡し直しているだけ | 全社報告用フォーマット・案件一覧（注文・建売・中古）・架電状況・顧客DB・公式アンバサダー・チームサマリーの担当者ごと |

## userState

ログインしている人ごとに画面の状態を覚える（v2.2.339〜）。② の表 `user_state`（GET `user_state`・POST `user_state_save`）。

| ファイル | 何をするか | 使っている画面 |
|---|---|---|
| `userState/UserStateProvider.tsx` | `useUserState('名前', 既定値)` で状態を1つ読み書きする。ログインした人の状態をはじめに1回読み、変えたら少し待ってから保存する。ブラウザにも写しを残し、② に届かないときは写しで動く。⚠️ App.tsx で1回だけ置く（AuthProvider の中） | 左のメニュー（見出しの開閉・幅・アイコンだけの表示） |
| `userState/keys.ts` | 使える名前と中身の型（`UserStateMap`）。⚠️ 新しい状態を足すときは、ここと ② の `features/userState.ts` の `USER_STATE_KEYS` の両方に足す | ― |

## estate

| ファイル | 何をするか | 使っている画面 |
|---|---|---|
| `estate/estateTypes.ts` | 土地情報の型・ラベル・色（サイト・区分・状態・学校区など）。v2.2.376 で components/estate/ から移した | 土地情報・顧客DB（顧客の編集の土地検索） |
| `estate/PortalBadge.tsx` | ポータル（アットホーム・SUUMO・HOME'S）の丸い印。地図用の `portalBadgeEl` も（v2.2.376 で移した） | 土地情報・顧客DB（顧客の編集の土地検索） |
| `estate/EstateTable.tsx` | 土地の表（列は `ESTATE_COLUMNS` から選ぶ・見出しで並べ替え・物件名でポータルを開く）。CSS（接頭辞 `edb_`）も持つ。`picked` などを渡さなければ選ぶ欄は出ない。`height` で枠の高さを決められる。`estateNoFallback`・`ESTATE_FIRST_DIR` も（v2.2.376 で移した） | 土地情報・顧客DB（顧客の編集の土地検索） |
| `estate/EstateWishSearch.tsx` | 顧客の希望（学校区・建設予定地）に合う販売中の土地の表。② `estate_list` の `wishElementary`・`wishJunior`・`wishPlace` で30件ずつ読み、下までスクロールで続き。出したら表へスクロールしてフォーカス。接頭辞 `ews_`（v2.2.376〜） | 顧客DB（顧客の編集の「土地検索」） |

## ui

| ファイル | 何をするか | 使っている画面 |
|---|---|---|
| `ui/ColumnToggle.tsx` | 「表示する項目」のチェックボックスの並び（`fixed` の列は出さない・「はじめに戻す」）。描くだけで、どの列を出すかは `hooks/useColumnVisibility.ts`。接頭辞 `clt_`（v2.2.367〜） | 土地情報・顧客DB（顧客の編集の土地検索） |
| `ui/SuggestInput.tsx` | 打った言葉で ② の GET から候補を読み、下に並べて選ばせる入力欄（打ち終わって少し待ってから読む・↑↓ Enter Esc・選んだら空に戻る）。`toOptions` で応答から候補を取り出し、`renderOption` で描く。接頭辞 `sgi_`（v2.2.376〜） | 土地情報（学校区を探す） |
| `ui/DataLoading.tsx` | 「データ取得中」の表示（文字・表の行・枠） | 全社報告用フォーマット・ISカレンダー・4半期サマリー・マーケティング用・Meta 広告の表・アクセス記録・マーケット情報・チームサマリーの市況情報・競合サマリー・営業別契約率 |
| `ui/SortableTh.tsx` | 押すと並べ替える表の見出し（th）。並べ替えていない列は薄い ⇅、並べ替えている列は青の ▲▼。Enter・スペースでも押せる。見た目は呼ぶ側の th のクラスのまま（v2.2.355〜）。見出しが2段のときは `rowSpan`（v2.2.358〜） | Meta 広告の表・アクセス記録・チームサマリーの市況情報・競合サマリーの表・営業別契約率 |
| `ui/ControlCard.tsx` | 画面の上のタイトルと操作カード（顧客DB と同じ見た目。中は `<div className="m-1"><select className="target">`・`rk_btn`）。⚠️ 右端は Active users の小窓に隠れるので、件数などはタイトルの右（`extra`）に出す（v2.2.336〜）。v2.2.342〜 `title` は省略できる（メニューにある画面は共通のラベルが名前を出すので付けない） | ISカレンダー・4半期サマリー・インサイドセールス・マーケティング用・反響MAP・競合サマリー・営業別契約率 |
| `ui/PageLabel.tsx` | 画面の上の「見出し　メニュー名」と★（v2.2.342〜）。中身は menu/MenuPageLabel.tsx が menu_item から決める | 全画面（App.tsx） |
| `ui/BookmarkStar.tsx` | ブックマークの★ボタン（登録済みは塗り・未登録は線。`tone` は light／dark） | 画面のラベル・左のメニュー |
| `ui/HintBubble.tsx` | 薄い色の吹き出し。子を渡すとホバー・フォーカスで出し、渡さないとその場に出しっぱなし | 画面のラベルの★・左のメニューのブックマーク0件・営業別契約率の鍵 |
| `ui/FlashMessage.tsx` | 画面の中央に2秒だけ出る知らせ（クリックを邪魔しない） | ブックマークの登録・解除 |
| `ui/MonthRangeSelect.tsx` | 期間（開始月〜終了月）の2つの選択。新しい順・開始より前の終了は選べない。操作カード（rk_bar・dbk_bar）の中に置く（v2.2.343〜） | 全社報告用フォーマット・マーケティング用・反響MAP・競合サマリー・営業別契約率 |
| `ui/TagListInput.tsx` | 言葉を1つずつ「追加」してリストにする入力（候補つき・↑↓と Enter・札の「削除」）。`TagChips` は札を見せるだけ（v2.2.347〜）。`iconOf` で札の頭にアイコン（v2.2.348〜） | カレンダー（イベント内容・社内キャンペーン） |
| `ui/contentIcons.ts` | イベント内容の言葉 → Font Awesome のアイコン（ギフト・抽選・お菓子・車…。当たらなければ星）。`contentIconOf` を `iconOf` に渡す（v2.2.348〜） | カレンダー（イベント内容・社内キャンペーン） |
| `ui/SegmentToggle.tsx` | 2〜3択の切り替えボタン（選んでいるのは rk_btn、ほかは rk_btn_ghost。aria-pressed）。操作カードの中に置く（v2.2.344〜） | マーケティング用（相対評価／絶対評価）・チームサマリーの市況情報 |
| `ui/ToggleSwitch.tsx` | 小さい ON／OFF のスイッチ（role="switch"・aria-checked・頭のアイコン・読み込み中の回る印）。表やカードの見出しの横に置く。接頭辞 `tgs_`（useOnceStyle）（v2.2.373〜） | マーケティング用（表ごとの消化予算） |
| `ui/useOnceStyle.ts` | コンポーネントの CSS を `<head>` に1回だけ入れる（同じ部品を何個も出すとき用） | 上の4つ・ToggleSwitch |
