#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/server';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { getJson, loadConfig, postJson } from './apiClient.js';

/**
 * 注文事業・建売分譲事業・中古リノベ・不動産企画係のKPI・歩留まりを Claude Desktop から問い合わせるための MCP サーバー。
 *
 * ─────────────────────────────────────────────
 * 構成
 *   Claude Desktop ─(stdio)→ このプロセス ─(HTTPS)→ VPS の分析API ─→ 本番DB
 *
 *   マネージャーのPC上で動く「ローカルMCP」にしてある。
 *   リモートMCP（Claude Desktop のカスタムコネクタ）にすると OAuth 認可サーバーの
 *   構築が必須になるため、APIキーを環境変数で渡せる stdio を選んだ。
 * ─────────────────────────────────────────────
 *
 * ⚠️ ツールの description は Claude が読む唯一の説明である。
 *   「どういう日本語の質問のときに使うか」「何を返すか」「使ってはいけない場面」を
 *   ここに書いておかないと、Claude は軸を取り違えたり、意味のない集計を要求したりする。
 *   実装の都合ではなく、利用者の言葉で書くこと。
 */

const config = loadConfig();
/**
 * ⚠️ v2.2.371：質問の頭の印で道具を使い分ける（2026-12-09 利用者の決定。サーバーは1つのまま）。
 *   「固定)」＝今までの集計の道具だけ。「自由)」＝分析DB に SQL（describe_schema → run_sql）。
 */
const INSTRUCTIONS = [
  'KHG の営業・反響・契約・広告などを分析する道具。質問の頭の印で使う道具を決める。',
  '・「固定)」で始まる質問：今までの集計の道具（list_analysis_dimensions・get_funnel・query_analysis_pivot など）だけを使う。describe_schema・run_sql は使わない。',
  '・「自由)」で始まる質問：分析DB に SQL を流す。先に describe_schema で一覧を見て、使うテーブルの列を確かめてから run_sql を呼ぶ。固定の道具の数字と比べたいときは両方を使ってよい。',
  '・印が無い質問：固定の道具で答えられるならそちらを使い、足りないときだけ run_sql を使う。',
  '分析DB は本番の写しで、毎晩作り直す（今日の分は無い）。名前・電話・メール・番地・自由記述のメモは入っていない。',
  '数字を答えるときは、どの道具（SQL ならその SQL）で出したかと、データの日時を書く。',
].join('\n');

const server = new McpServer({ name: 'khg-analysis', version: '0.2.0' }, { instructions: INSTRUCTIONS });

/** APIの応答をそのまま Claude に渡す。meta に日本語の注意書きが入っている */
const asToolResult = (payload: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(payload, null, 2) }],
});

/** 失敗はエラー内容を本文に載せて返す。Claude が理由を読んで直せるようにする */
const asToolError = (error: unknown) => ({
  isError: true,
  content: [
    {
      type: 'text' as const,
      text: error instanceof Error ? error.message : String(error),
    },
  ],
});

/** 全ツール共通の実行部。例外を必ずツールエラーに変換する */
const call = async (path: string, params: Record<string, string | undefined>) => {
  try {
    return asToolResult(await getJson(config, path, params));
  } catch (error) {
    return asToolError(error);
  }
};

/** 保存系の実行部。GETと同じく例外をツールエラーに変換する */
const send = async (path: string, payload: unknown) => {
  try {
    return asToolResult(await postJson(config, path, payload));
  } catch (error) {
    return asToolError(error);
  }
};

/** 配列で受け取った軸・指標をAPIのクエリ形式（カンマ区切り）に直す */
const csv = (values: string[] | undefined): string | undefined =>
  values === undefined || values.length === 0 ? undefined : values.join(',');

const monthField = z
  .string()
  .regex(/^\d{4}-\d{2}$/, 'YYYY-MM 形式（例: 2026-04）')
  .optional();

// ---------------------------------------------------------------------------
// 1. カタログ
// ---------------------------------------------------------------------------

server.registerTool(
  'list_analysis_dimensions',
  {
    title: '分析APIで使える軸と指標の一覧',
    description:
      '分析APIで指定できる集計軸・指標・比率の一覧と、データ品質の注意点を返す。' +
      '⚠️ 注文事業（order）と建売分譲事業（kaeru）の両方に対応している。' +
      '⚠️ 中古リノベ（中専・リノベ）は get_used_kpi、不動産企画係（企画係・仲介チーム）は get_realty_kpi、' +
      '全社報告用フォーマットの中古・企画係（万円）は get_company_division を使う。' +
      '\n\n他のツールを使う前に必ず1度呼ぶこと。軸や指標の正確な名前がわからないまま' +
      'query_analysis_pivot を呼ぶと、存在しない名前を指定してエラーになる。' +
      '\n\nこの応答には「フェーズの到達件数は単調減少しない」など、数字を読み違えないための' +
      '重要な前提が含まれている。分析結果を述べる前に必ず目を通すこと。',
    inputSchema: z.object({}),
  },
  async () => call('meta', {})
);

// ---------------------------------------------------------------------------
// 2. ファネル
// ---------------------------------------------------------------------------

server.registerTool(
  'get_funnel',
  {
    title: 'ファネルと転換率',
    description:
      '反響→通電→初回面談→第二面談→事前審査→契約 の件数と、反響数を分母にした転換率を返す。' +
      '\n\n「歩留まりを見たい」「契約率はどうなっている」「どの店舗の成績が良いか」' +
      'といった質問に最初に使うツール。パラメータなしで呼ぶと月×営業課の全期間になる。' +
      '\n\n⚠️ 転換率の分母はすべて反響数。前のフェーズを分母にした段階別の転換率' +
      '（通電→初回面談など）を自分で計算してはならない。フェーズごとに入力率が' +
      '大きく違うため、意味のない数字になる。' +
      '\n\n⚠️ 直近3ヶ月は面談・契約がまだ出揃っておらず転換率が低く見える。' +
      '応答の meta に「直近月の読み方」が入っているので必ず読むこと。' +
      '\n\n「●●さんの実績を教えて」のような担当者の質問には groupBy=["staff"] を使う。' +
      '1人に絞るときは staff にその氏名を入れる。' +
      '⚠️ staff は「現在の担当者」であり、担当替えがあると過去の実績ごと移る。' +
      '\n\n⚠️ ダッシュボードの画面と数字を突き合わせるときは、firstInterview ではなく' +
      'query_analysis_pivot の visits（実来場数）/ nextAppointments（次アポ数）を使うこと。' +
      'これらは「上位の工程に進んだ人は下位も達成した」として数えており、画面と同じになる。',
    inputSchema: z.object({
      groupBy: z
        .array(
          z.enum([
            'month',
            'quarter',
            'year',
            'store',
            'brand',
            'section',
            'area',
            // ⚠️ 2026-09-22 追加。⚠️ **担当者別**（master_data.in_charge_user）
            'staff',
            'medium',
            'rank',
            'status',
            'lostReason',
            'competitorLostReason',
            'responseMedium',
          ])
        )
        .max(3)
        .optional()
        .describe('集計軸。最大3つ。省略すると month と section。例: ["month","store"]'),
      division: z
        .enum(['order', 'kaeru'])
        .optional()
        .describe(
          '事業。order = 注文事業（既定） / kaeru = 建売分譲事業。' +
            '⚠️ 建売は工程が違う（総反響→接触→来場・案内→次アポ→事前審査→申込→契約）。' +
            '⚠️ 指標名は注文と揃えてあるが中身は切り替わる。' +
            '⚠️ 建売に「失注」は無いため lost は null になる'
        ),
      from: monthField.describe('開始月。省略すると最古のデータから'),
      to: monthField.describe('終了月。省略すると最新のデータまで'),
      section: z.string().optional().describe('営業課で絞る。例: 宮崎営業課'),
      store: z.string().optional().describe('店舗で絞る。例: KH鹿児島店'),
      brand: z.string().optional().describe('ブランドで絞る。例: KH'),
      // ⚠️ 2026-09-22 追加。⚠️ **氏名は台帳の表記どおりに**（姓名の間に空白が入る）
      staff: z.string().optional().describe('担当者で絞る。例: 中川 稜。⚠️ 姓名の間の空白も台帳どおりに'),
      excludeDuplicated: z
        .boolean()
        .optional()
        .describe('true にするとステータス「重複」の顧客を母数から外す'),
    }),
  },
  async (args) =>
    call('funnel', {
      groupBy: csv(args.groupBy),
      division: args.division,
      from: args.from,
      to: args.to,
      section: args.section,
      store: args.store,
      brand: args.brand,
      staff: args.staff,
      excludeDuplicated: args.excludeDuplicated === true ? 'true' : undefined,
    })
);

// ---------------------------------------------------------------------------
// 3. 汎用集計
// ---------------------------------------------------------------------------

server.registerTool(
  'query_analysis_pivot',
  {
    title: '軸と指標を指定した集計',
    description:
      '集計軸と指標を自由に指定して集計する。get_funnel で足りないときに使う。' +
      '\n\n例: 「媒体別のリードタイム」なら groupBy=["medium"]、' +
      'metrics=["leads","contracts","medianDaysToContract"]。' +
      '\n\n指定できる軸と指標の正確な名前は list_analysis_dimensions で確認すること。' +
      '\n\n⚠️ basis="contract" にすると契約日が入っている顧客だけが母数になり、' +
      'leads と contracts が必ず同じ値・契約率が常に100%になる。' +
      'basis="contract" は「その月に何件契約したか」の内訳を見るためのもの。' +
      '\n\n⚠️ basis を指定しないときは実績日起算になる（画面と突き合わせられる数え方）。' +
      'コホートとしての転換率（その月に取った反響が後にどこまで進んだか）を見たいときは' +
      'basis="reaction" を明示すること。',
    inputSchema: z.object({
      groupBy: z
        .array(z.string())
        .max(3)
        .optional()
        .describe('集計軸。最大3つ。list_analysis_dimensions の「集計軸」から選ぶ'),
      metrics: z
        .array(z.string())
        .optional()
        .describe('指標。list_analysis_dimensions の「指標」から選ぶ'),
      rates: z
        .array(z.string())
        .optional()
        .describe('比率。list_analysis_dimensions の「比率」から選ぶ'),
      division: z
        .enum(['order', 'kaeru'])
        .optional()
        .describe(
          '事業。order = 注文事業（既定） / kaeru = 建売分譲事業。' +
            '⚠️ 建売は工程が違う（総反響→接触→来場・案内→次アポ→事前審査→申込→契約）。' +
            '⚠️ 指標名は注文と揃えてあるが中身は切り替わる。' +
            '⚠️ 建売に「失注」は無いため lost は null になる'
        ),
      basis: z
        .enum(['reaction', 'contract'])
        .optional()
        .describe(
          '集計基準日。⚠️ 省略すると実績日起算（その出来事が起きた月に数える。画面と同じ）。' +
            'reaction = 反響取得日でのコホート集計 / contract = 契約日'
        ),
      from: monthField.describe('開始月'),
      to: monthField.describe('終了月'),
      section: z.string().optional().describe('営業課で絞る'),
      store: z.string().optional().describe('店舗で絞る'),
      brand: z.string().optional().describe('ブランドで絞る'),
      medium: z.string().optional().describe('販促媒体で絞る'),
      rank: z.string().optional().describe('顧客ランクで絞る。例: Aランク'),
      status: z.string().optional().describe('ステータスで絞る。例: 契約済み'),
      excludeDuplicated: z.boolean().optional().describe('ステータス「重複」を母数から外す'),
    }),
  },
  async (args) =>
    call('pivot', {
      groupBy: csv(args.groupBy),
      metrics: csv(args.metrics),
      rates: csv(args.rates),
      division: args.division,
      basis: args.basis,
      from: args.from,
      to: args.to,
      section: args.section,
      store: args.store,
      brand: args.brand,
      medium: args.medium,
      rank: args.rank,
      status: args.status,
      excludeDuplicated: args.excludeDuplicated === true ? 'true' : undefined,
    })
);

// ---------------------------------------------------------------------------
// 4. 未同期リード
// ---------------------------------------------------------------------------

server.registerTool(
  'get_unsynced_inquiries',
  {
    title: '追客漏れの可能性がある反響',
    description:
      '反響台帳に来たが顧客台帳に取り込まれていない反響（未同期リード）の件数と比率を返す。' +
      '\n\n「取りこぼしはないか」「追客漏れを知りたい」といった質問に使う。' +
      '\n\n⚠️ ここで数える反響は get_funnel / query_analysis_pivot の母数には' +
      '一切含まれていない。両者の件数を足し合わせてはならない（二重計上になる）。' +
      '\n\n⚠️ 未同期であること自体が必ず問題とは限らない。重複反響や明らかな冷やかしも' +
      '含まれるため、店舗間・媒体間の差を見る指標として扱うこと。',
    inputSchema: z.object({
      groupBy: z
        .array(z.enum(['month', 'store', 'brand', 'section', 'area', 'responseMedium']))
        .max(3)
        .optional()
        .describe('集計軸。最大3つ。省略すると month と section'),
      from: monthField.describe('開始月'),
      to: monthField.describe('終了月'),
    }),
  },
  async (args) =>
    call('unsynced', {
      groupBy: csv(args.groupBy),
      from: args.from,
      to: args.to,
    })
);

// ---------------------------------------------------------------------------
// 4-2. 広告費とKPI単価
// ---------------------------------------------------------------------------

server.registerTool(
  'get_ad_spend',
  {
    title: '販促媒体ごとの広告費とKPI単価',
    description:
      '販促媒体ごとの広告費（総額）と、反響・来場・次アポ・契約それぞれの単価を返す。' +
      '歩留まり（各工程の通過率）も一緒に返す。' +
      '\n\n「指定期間の◯◯（媒体名）の広告費を」「指定期間の販促媒体ごとの広告費を」' +
      '「反響単価が高いのはどの媒体か」「どこに予算を寄せるべきか」といった質問に使う。' +
      '\n\n⚠️ 広告費を扱えるのはこのツールだけである。query_analysis_pivot では取れない。' +
      '広告費は 媒体 × 月 × 店舗 でしか持っておらず、担当者別・ランク別には割り振れない。' +
      '\n\n⚠️ このツールだけは反響日起算で固定されている（他のツールの既定は実績日起算）。' +
      'ダッシュボードの「顧客分析」の画面とまったく同じ歩留まり・単価を返すためである。' +
      '⚠️ そのため query_analysis_pivot の visits / contracts とは数字が一致しない。' +
      '広告費や単価を語るときは、件数もこのツールが返したものを使うこと。' +
      '\n\n⚠️ 予算の増減を助言する前に、応答の meta にある' +
      '「予算適正化を助言するときに必ず踏まえること」を必ず読むこと。' +
      '件数の少ない媒体の単価は数件で大きく動き、広告費0円の媒体は単価が null になる。',
    inputSchema: z.object({
      division: z
        .enum(['order', 'kaeru'])
        .optional()
        .describe(
          '事業。order = 注文事業（既定） / kaeru = 建売分譲事業。' +
            '⚠️ 工程が違う（注文: 反響→来場→次アポ→契約 / 建売: 反響→接触→来場→申込→契約）'
        ),
      from: monthField.describe('開始月。省略すると最古のデータから（建売は2025-01から）'),
      to: monthField.describe('終了月。省略すると最新のデータまで'),
      medium: z
        .string()
        .optional()
        .describe(
          '販促媒体で絞る。例: SUUMO。⚠️ 名前は list_analysis_dimensions の medium 軸と同じ。' +
            '⚠️ 指定しても総反響の行は必ず返る（全体に対する位置が分かるように）'
        ),
      shop: z.string().optional().describe('店舗で絞る。例: KH鹿児島店'),
      section: z.string().optional().describe('営業課で絞る。例: 宮崎営業課'),
      area: z.string().optional().describe('エリアで絞る。例: 鹿児島県'),
    }),
  },
  async (args) =>
    call('adspend', {
      division: args.division,
      from: args.from,
      to: args.to,
      medium: args.medium,
      shop: args.shop,
      section: args.section,
      area: args.area,
    })
);

// ---------------------------------------------------------------------------
// 4-3. 中古リノベ・不動産企画係・全社報告・指標の説明（v2.2.329）
// ---------------------------------------------------------------------------

server.registerTool(
  'explain_division_metrics',
  {
    title: '事業部ごとの指標の意味（説明用）',
    description:
      '事業部ごとに、指標の意味・計算のしかた・どの日付で数えるか・同じ数字が出るダッシュボードの画面を返す。' +
      '事業部の呼び方の対応も返す。' +
      '\n\n「◯◯率ってどういう意味？」「この数字はどう出しているの？」「画面の数字と合う？」と聞かれたら、' +
      '必ずこれを呼んで、その内容を相手の言葉に言いかえて説明すること。推測で説明しないこと。' +
      '\n\n事業部の呼び方：' +
      'order＝注文事業・注文 / kaeru＝建売分譲事業・建売 / ' +
      'used＝中古リノベ・中古住宅専門店・中専・リノベ・リノベ事業 / ' +
      'realty＝不動産企画係・企画係・仲介チーム。',
    inputSchema: z.object({
      division: z
        .enum(['order', 'kaeru', 'used', 'realty'])
        .optional()
        .describe('事業部。省略すると全事業部'),
    }),
  },
  async (args) => call('glossary', { division: args.division })
);

server.registerTool(
  'get_used_kpi',
  {
    title: '中古リノベの反響・歩留まり・粗利・広告費',
    description:
      '中古リノベ事業（中古住宅専門店・中専・リノベ・リノベ事業）の 総反響 → 接触 → 対面 → 契約 の件数と率、' +
      '粗利総額（万円）、広告費と単価を返す。' +
      '\n\n⚠️ ダッシュボードの「店舗別反響推移（中古リノベ）」とまったく同じ数え方（実績日起算）。' +
      '\n\n中古は区分（買い:中古リノベ・買い:ポータル・売り:ポータル）ごとに工程の名前が違う' +
      '（例：売り:ポータルは 査定アポ → 訪問査定 → 媒介取得）。応答の meta の「区分ごとの工程の名前」を使って説明すること。' +
      '\n\n⚠️ 中古には query_analysis_pivot・get_funnel・get_ad_spend は使えない（注文・建売だけ）。中古はこのツールを使う。' +
      '\n\n担当者別に見たいときは shop（区分）を指定する。月ごとの推移は byMonth=true。' +
      '\n\n全社報告用フォーマットの粗利（万円・期・予算）は get_company_division（division=used）。',
    inputSchema: z.object({
      from: monthField.describe('開始月。省略すると 2025-01（画面と同じ）'),
      to: monthField.describe('終了月。省略すると今月'),
      medium: z.string().optional().describe('販促媒体で絞る。例: SUUMO'),
      shop: z
        .enum(['買い:中古リノベ', '買い:ポータル', '売り:ポータル'])
        .optional()
        .describe('区分。指定するとその区分と全体だけを返し、担当者別も付く'),
      byMonth: z.boolean().optional().describe('true なら月ごとの数字も返す（行が増える）'),
      withAdSpend: z.boolean().optional().describe('true なら広告費と単価（反響・対面・契約）も返す'),
    }),
  },
  async (args) =>
    call('used', {
      from: args.from,
      to: args.to,
      medium: args.medium,
      shop: args.shop,
      byMonth: args.byMonth ? 'true' : undefined,
      withAdSpend: args.withAdSpend ? 'true' : undefined,
    })
);

server.registerTool(
  'get_realty_kpi',
  {
    title: '不動産企画係の売上・契約・媒介・歩留まり',
    description:
      '不動産企画係（企画係・仲介チーム）の 売上計上額（仲介手数料＋リフォーム粗利）・契約件数・媒介獲得数・' +
      '年間予算の進捗・担当者別の数字と、売り（売却反響→通電→訪問査定→査定書提出→媒介受託）・' +
      '買い（買い反響→通電→内見→購入申込→成約）の歩留まり、反響費用を返す。' +
      '\n\n⚠️ ダッシュボードの「チームサマリー」とまったく同じ数え方。金額は円。' +
      '\n\n反響媒体（売り）・ポータル（買い）ごとや担当者ごとの歩留まり（売りKPI・買いKPI）は media と axis を指定する。' +
      '\n\n⚠️ 企画係の「期」は設定の期首月から12か月。全社報告用フォーマットの数字（万円・6月〜翌5月・予算）は ' +
      'get_company_division（division=realty）を使う。',
    inputSchema: z.object({
      period: z
        .string()
        .regex(/^(fy|\d{4}-\d{2})$/, "'fy' か YYYY-MM")
        .optional()
        .describe("'fy' = 今期の通期（既定） / 'YYYY-MM' = 今期のその月（今期に無い月は通期になる）"),
      media: z.enum(['sell', 'buy']).optional().describe('売りKPI（sell）か買いKPI（buy）の媒体別・担当者別も返す'),
      axis: z.enum(['src', 'staff']).optional().describe('media の行。src = 反響媒体・ポータル（既定） / staff = 担当者'),
      mediaPeriod: z
        .string()
        .regex(/^(cum|all|m:\d{4}-\d{2}|fy:\d{4}-\d{2})$/)
        .optional()
        .describe("media の期間。cum = 期首〜対象月の累計（既定・画面と同じ） / all = 全期間 / m:YYYY-MM = その月 / fy:YYYY-MM = その期首月からの期"),
    }),
  },
  async (args) =>
    call('realty', { period: args.period, media: args.media, axis: args.axis, mediaPeriod: args.mediaPeriod })
);

server.registerTool(
  'get_company_division',
  {
    title: '全社報告用フォーマットの中古リノベ・不動産企画係（万円）',
    description:
      'ダッシュボードの「全社報告用フォーマット」と同じ、中古リノベの粗利・不動産企画係の売上の実績と予算を万円で返す。' +
      '期（Y年5月期＝前年6月〜Y年5月）の月別・期合計・昨年。' +
      '\n\n中古リノベ（division=used）は事業部の合計と、店舗別・担当者別の粗利。' +
      '不動産企画係（division=realty）は事業部の合計と担当者別の売上（担当者一覧に居ない人は「その他」）。' +
      '\n\n「中専の今期の粗利は予算に対してどうか」「企画係の売上の予算達成は」といった質問に使う。',
    inputSchema: z.object({
      division: z.enum(['used', 'realty']).describe('used = 中古リノベ（中専・リノベ） / realty = 不動産企画係（企画係・仲介チーム）'),
      year: z.number().int().min(2020).max(2100).optional().describe('Y年5月期の Y。例: 2027 = 2026年6月〜2027年5月。省略すると今の期'),
    }),
  },
  async (args) =>
    call('company', { division: args.division, year: args.year === undefined ? undefined : String(args.year) })
);

// ---------------------------------------------------------------------------
// 5. 競合分析（顧客1件ごと）
// ---------------------------------------------------------------------------

server.registerTool(
  'get_competitor_deals',
  {
    title: '競合との勝敗（顧客1件ごと）',
    description:
      '競合の記録がある商談を、顧客1件ごとに返す。契約（win）と失注（lost）の両方が入っており、' +
      '他社名・失注理由・面談メモ・予算帯・土地の有無が付いている。' +
      '\n\n「どの会社に負けているか」「なぜ負けたのか」「勝ちパターンは何か」' +
      'といった、集計値では答えられない質問に使う。' +
      '\n\n⚠️ 他のツールと違い、これだけは集計値ではなく生の行を返す。' +
      '行数が多いので、months を必要以上に広げないこと（既定の12ヶ月で足りることが多い）。' +
      '\n\n⚠️ 応答の meta にある「データ品質の注意点」を必ず読むこと。' +
      'とくに counts.truncated が true のときは全件ではないため、' +
      'ここから勝率を出して全社の実力値として語ってはならない。' +
      '\n\n⚠️ own_group は国分ハウジンググループ自身の社名で、競合ではない。勝敗に数えないこと。' +
      '\n\n⚠️ memo の **** は伏字（個人情報）である。中身を推測しないこと。' +
      '\n\n「●●店の▲▲さんの勝敗分析」のような質問には staff と shop で絞る。' +
      '⚠️ 担当者は「◯◯店 管理」に付け替えられた顧客も旧担当で拾うので、' +
      '失注した商談も本人の実績として出る。' +
      '⚠️ 絞ると件数が一気に減る。⚠️ 数十件で勝率を語らないこと。',
    inputSchema: z.object({
      division: z
        .enum(['order', 'kaeru'])
        .optional()
        .describe('order = 注文事業（既定） / kaeru = 建売分譲事業'),
      months: z
        .number()
        .int()
        .min(1)
        .max(36)
        .optional()
        .describe('さかのぼる月数。既定は12。24を超えると古すぎて打ち手に使えない'),
    }),
  },
  async (args) =>
    call('competitor', {
      division: args.division,
      months: args.months === undefined ? undefined : String(args.months),
    })
);

// ---------------------------------------------------------------------------
// 6. レポート（HTML）
// ---------------------------------------------------------------------------

server.registerTool(
  'get_report_spec',
  {
    title: 'レポートHTMLの書き方',
    description:
      '分析レポートを HTML で書くときの決まり（1ファイル完結・外部読み込み禁止・必ず書くこと・' +
      '書いてはいけないこと）と、保存のしかたを返す。' +
      '\n\n⚠️ 「HTMLで出力して」「レポートにまとめて」と言われたら、書き始める前に必ず1度呼ぶこと。' +
      'ここで体裁をそろえておかないと、過去の分析と読み比べられなくなる。',
    inputSchema: z.object({}),
  },
  async () => call('report/spec', {})
);

server.registerTool(
  'save_analysis_report',
  {
    title: 'レポート（HTML）を保存する',
    description:
      '書き上げた分析レポートの HTML をダッシュボードに保存する。保存すると' +
      '「他社動向 → Claudeによる競合分析」から誰でも開けるようになる。' +
      '\n\n⚠️ 呼ぶ前に get_report_spec を読むこと。体裁の決まりがある。' +
      '\n\n⚠️ 上書きではなく毎回1件増える。作り直すたびに古い版も残る。' +
      '\n\n⚠️ 利用者が「保存して」と言っていないのに勝手に保存しないこと。' +
      '全社が見る画面に出るため。',
    inputSchema: z.object({
      title: z.string().describe('一覧に出す見出し。例: 競合別 勝因・敗因分析（2026年5月期）'),
      html: z.string().describe('HTMLの全文。1ファイルで完結していること'),
      category: z.string().optional().describe("分析の種類。いまは 'competitor' のみ（既定）"),
      division: z
        .enum(['order', 'kaeru', ''])
        .optional()
        .describe("'order' = 注文事業 / 'kaeru' = 建売分譲事業 / '' = 全社"),
      period: z.string().optional().describe('分析の対象期間。例: 2025/06〜2026/05'),
      dataAsOf: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD 形式')
        .optional()
        .describe(
          'データを取得した日。⚠️ 画面に常時表示され、読む人が最新だと誤解しないための表示に使う'
        ),
    }),
  },
  async (args) =>
    send('report', {
      title: args.title,
      html: args.html,
      category: args.category,
      division: args.division,
      period: args.period,
      dataAsOf: args.dataAsOf,
    })
);

server.registerTool(
  'list_analysis_reports',
  {
    title: '保存済みレポートの一覧',
    description:
      'ダッシュボードに保存されている分析レポートの一覧を返す（本文は含まない）。' +
      '\n\n「前回はどう分析したか」「いつのデータで作ったか」を確かめるときに使う。' +
      '本文を読みたいときは get_analysis_report を呼ぶこと。',
    inputSchema: z.object({
      category: z.string().optional().describe("種類で絞る。例: competitor"),
    }),
  },
  async (args) => call('report', { category: args.category })
);

server.registerTool(
  'get_analysis_report',
  {
    title: '保存済みレポートを1件読む',
    description:
      '保存済みの分析レポートを本文（HTML）つきで1件返す。' +
      '\n\n⚠️ 本文は60KB前後ある。前回の内容を踏まえて書き直すときだけ呼ぶこと。' +
      '一覧を見たいだけなら list_analysis_reports で足りる。',
    inputSchema: z.object({
      no: z.number().int().positive().describe('レポート番号。list_analysis_reports で確認する'),
    }),
  },
  async (args) => call(`report/${args.no}`, {})
);

// ---------------------------------------------------------------------------
// 7. 自由な分析（分析DB に SQL。v2.2.371）
// ---------------------------------------------------------------------------

server.registerTool(
  'describe_schema',
  {
    title: '分析DB のテーブルと列（自由な分析の前に）',
    description:
      '分析DB（本番の写し・個人情報を除いたもの）のテーブルの一覧、または指定したテーブルの列・型・意味・使えない列を返す。' +
      '\n\n⚠️ 「自由)」で始まる質問のときに使う。「固定)」で始まる質問では使わない。' +
      '\n\n使い方：まず tables を付けずに呼んでテーブルの一覧を見る → SQL に使うテーブル（10個まで）を tables に入れてもう一度呼び、' +
      '列の名前と意味を確かめる → run_sql を呼ぶ。列の名前を推測で書かないこと（無い列はエラーになる）。' +
      '\n\n⚠️ 「使えない列」は個人情報・自由記述のため写していない。その列を使う質問には「分析DB には無い」と答える。' +
      '\n\n⚠️ meta の「SQL を書くときの注意」（日付の形・事業ごとのテーブル・行数の上限）を必ず読むこと。' +
      '\n\n⚠️ 一覧の先頭の【ビュー】（v_kpi_actual・v_customer・v_store・v_medium）は、画面と同じ数え方を組み込んだ表。KPI の件数はまずこれを使う。',
    inputSchema: z.object({
      tables: z
        .array(z.string())
        .max(10)
        .optional()
        .describe('詳しく見るテーブル名（10個まで）。省略すると一覧'),
    }),
  },
  async (args) => call('schema', { tables: csv(args.tables) })
);

server.registerTool(
  'run_sql',
  {
    title: '分析DB に SQL を流す（自由な分析）',
    description:
      '分析DB に SELECT（WITH を含む）を1文流して、結果の表を返す。読むことしかできない。' +
      '\n\n⚠️ 「自由)」で始まる質問のときに使う。「固定)」で始まる質問では使わない。' +
      '印が無い質問は、固定の集計の道具で答えられないときだけ使う。' +
      '\n\n⚠️ 先に describe_schema で列を確かめること。書く SQL は MariaDB の書き方。' +
      '\n\n⚠️ 総反響・来場・次アポ・契約の件数は、ビュー v_kpi_actual（実績日起算。画面・チームサマリーと同じ数え方）を COUNT(DISTINCT customer_id) で数える。' +
      '顧客の属性・媒体・担当で分けるときは v_customer。生のテーブルから自分で数え方を組み立てるのは、ビューに無い切り口のときだけ。' +
      '\n\n決まり：1文だけ・SELECT か WITH だけ・15 秒まで・行は既定 200（maxRows で 5,000 まで）。' +
      'LIMIT が無ければ自動で付く。行を並べるより GROUP BY で集計して返すこと（会話の容量を使い切らないように）。' +
      '\n\n⚠️ 日付は文字列の列が多く YYYY-MM-DD と YYYY/MM/DD が混ざる。月は LEFT(REPLACE(列, \'-\', \'/\'), 7) で比べる。' +
      '\n\n⚠️ メール・携帯の列は代理キー（64桁の記号）。同じ人なら表をまたいで同じ値なので JOIN と人数の数え上げに使える。元の値には戻せない。' +
      '\n\nエラーのときは理由（無い列・構文・時間切れ・断った理由）が返るので、読んで SQL を直してもう一度呼ぶ。' +
      '\n\n⚠️ 答えには、流した SQL（応答の meta）とデータの日時を添えること。',
    inputSchema: z.object({
      sql: z.string().describe('流す SQL（SELECT か WITH で始まる1文）'),
      maxRows: z
        .number()
        .int()
        .min(1)
        .max(5000)
        .optional()
        .describe('返す行の上限。既定 200・最大 5000'),
    }),
  },
  async (args) => {
    try {
      // ⚠️ 行が多いので字下げせずに返す（会話の容量を節約）
      const body = await postJson(config, 'sql', { sql: args.sql, maxRows: args.maxRows });
      return { content: [{ type: 'text' as const, text: JSON.stringify(body) }] };
    } catch (error) {
      return asToolError(error);
    }
  }
);

// ---------------------------------------------------------------------------
// 起動
// ---------------------------------------------------------------------------

const main = async (): Promise<void> => {
  // ⚠️ stdout は MCP のプロトコルが流れる経路なので、絶対に console.log しないこと。
  //   1行でも混ざるとJSON-RPCのパースが壊れ、Claude Desktop から
  //   「サーバーが応答しない」ように見える。ログは stderr に出す。
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`[khg-analysis] 起動しました。接続先: ${config.baseUrl}`);
};

main().catch((error: unknown) => {
  console.error('[khg-analysis] 起動に失敗しました:', error);
  process.exit(1);
});
