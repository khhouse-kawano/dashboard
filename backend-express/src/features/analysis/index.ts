import { z } from 'zod';
import { adspendMeta, runAdspend } from './adspend';
import { recordAnalysisQuery } from './audit';
import type { AnalysisDivision } from './columns';
import { DIVISION_CONFIG } from './columns';
import type { CompetitorDivision } from './competitor';
import { runCompetitor } from './competitor';
import { getReport, listReports, MAX_HTML_BYTES, reportSpec, saveReport } from './report';
import { currentFiscalYear, runCompanyReport } from './companyReport';
import { glossaryOf } from './glossary';
import { loadRealty, realtyMedia, realtySummary } from './realty';
import { runUsed, USED_LABELS, USED_SHOPS } from './used';
import type { DimensionKey } from './dimensions';
import { DIMENSION_KEYS } from './dimensions';
import { buildCatalog, buildResponseMeta, unsyncedCaveats } from './meta';
import type { MetricKey, RateKey } from './metrics';
import { FUNNEL_METRICS, METRIC_KEYS, RATE_KEYS } from './metrics';
import type { Basis, UnsyncedDimensionKey } from './query';
import {
  MAX_ROWS,
  runPivot,
  runUnsynced,
  UNSYNCED_DIMENSION_KEYS,
  unsyncedDimensionLabel,
} from './query';
import { describeAnalytics, latestRebuild, MAX_DETAIL_TABLES } from '../analytics/schema';
import { checkSql, MAX_ROWS as MAX_SQL_ROWS } from '../analytics/sqlGuard';
import { runReadOnly } from '../analytics/readonly';
import { isAnalyticsConfigured } from '../analytics/rebuild';
import { AppError } from '../../errors/AppError';
import { defineFeature } from '../../core/feature';
import { route } from '../../core/route';
import { booleanQuery, optionalText } from '../../core/schema';

/**
 * 分析API（注文事業）。
 *
 * Claude Desktop から MCP サーバー経由で呼ばれ、返ってきたJSONだけを根拠に
 * 日本語で推論される想定。そのため
 *   ・個人情報は集計値に落として一切返さない
 *   ・数字の意味とデータの癖を meta に日本語で必ず添える
 *   ・1レスポンスがコンテキストに載る大きさに収まるよう制限する
 *   ・誰がいつ何を引いたかを監査ログに残す
 * の4点をすべてのルートで守る。
 *
 * 参照テーブル: master_data / interview_sheet / call_sheet / inquiry_customer / shop_list
 */

// ---------------------------------------------------------------------------
// クエリスキーマ
// ---------------------------------------------------------------------------

/**
 * カンマ区切り、または同名パラメータの繰り返しを配列として受け取る。
 * 値は許可リスト（z.enum）で検証されるため、SQLに未知の文字列が渡ることはない。
 */
const csvEnum = <T extends string>(values: readonly [T, ...T[]], max: number) =>
  z
    .union([z.string(), z.array(z.string())])
    .transform((raw) =>
      (Array.isArray(raw) ? raw : raw.split(','))
        .map((value) => value.trim())
        .filter((value) => value !== '')
    )
    .pipe(z.array(z.enum(values)).max(max, `指定できるのは最大 ${max} 件です`));

/** 'YYYY-MM' 形式の月 */
const monthString = z
  .string()
  .regex(/^\d{4}-\d{2}$/, 'YYYY-MM 形式（例: 2026-04）で指定してください');

/** 軸を4つ以上重ねると行数が跳ね上がり、Claude のコンテキストに載らなくなる */
const MAX_GROUP_BY = 3;

/** 全ての集計軸を、そのまま等値絞り込みの条件としても受け取れるようにする */
const filterShape = Object.fromEntries(
  DIMENSION_KEYS.map((key) => [key, optionalText])
) as Record<DimensionKey, typeof optionalText>;

const extractFilters = (source: Record<string, unknown>): Record<string, string> => {
  const filters: Record<string, string> = {};
  for (const key of DIMENSION_KEYS) {
    const value = source[key];
    if (typeof value === 'string' && value !== '') filters[key] = value;
  }
  return filters;
};

const commonQuery = {
  /**
   * ⚠️ 事業（2026-09-22 追加）。⚠️ **省略すると注文事業**（今までと同じ結果）。
   *   ⚠️⚠️ **建売は工程がまるごと違う**（接触・来場・申込・契約）。
   */
  division: z
    .enum(['order', 'kaeru'])
    .optional()
    .transform((v) => v ?? 'order'),
  /**
   * ⚠️⚠️ **2026-09-24 に既定を実績日起算（actual）へ変えた**（利用者の指示）。
   *   > とくに「反響日起算で」「実績日起算で」の文言がない場合、デフォルトは実績日起算とする
   *
   * ⚠️ ⚠️ **MCP サーバーは変えていない。**
   *   ⚠️ MCP の `basis` は `enum(['reaction','contract'])` のままだが、
   *     ⚠️ ⚠️ **実績日起算は「指定しない」で出せる**ので不足しない。
   *   ⚠️ 「反響日起算で」と言われたら `basis=reaction` を送ればよく、これは今の enum で通る。
   *   ⚠️⚠️ **MCP の説明文には「既定は reaction」と書いてあり、そこだけ古い。**
   *     ⚠️ そのため ⚠️ **カタログ（GET /meta）と毎回の応答 meta に既定を明記している。**
   *     ⚠️⚠️ **コメントに「アスタリスク＋スラッシュ」を書かないこと。** ⚠️ ここでコメントが閉じる。
   */
  basis: z.enum(['actual', 'reaction', 'contract']).optional().transform((v) => v ?? 'actual'),
  from: monthString.optional(),
  to: monthString.optional(),
  excludeDuplicated: booleanQuery.optional().transform((v) => v === true),
  ...filterShape,
};

const pivotQuery = z.object({
  groupBy: csvEnum(DIMENSION_KEYS as [DimensionKey, ...DimensionKey[]], MAX_GROUP_BY)
    .optional()
    .transform((v) => v ?? (['month'] as DimensionKey[])),
  metrics: csvEnum(METRIC_KEYS as [MetricKey, ...MetricKey[]], METRIC_KEYS.length)
    .optional()
    .transform((v) => v ?? FUNNEL_METRICS),
  rates: csvEnum(RATE_KEYS as [RateKey, ...RateKey[]], RATE_KEYS.length)
    .optional()
    .transform((v) => v ?? ([] as RateKey[])),
  ...commonQuery,
});

const funnelQuery = z.object({
  groupBy: csvEnum(DIMENSION_KEYS as [DimensionKey, ...DimensionKey[]], MAX_GROUP_BY)
    .optional()
    .transform((v) => v ?? (['month', 'section'] as DimensionKey[])),
  ...commonQuery,
});

/**
 * 競合分析のデータ。
 *
 * ⚠️ `months` は ⚠️ **そのまま渡す行数に効く**（＝Claude 側の読み込み量に効く）。
 *   ⚠️ 既定は12ヶ月。⚠️ 24を超えると古すぎて打ち手に使えない。
 */
const competitorQuery = z.object({
  division: z
    .enum(['order', 'kaeru'])
    .optional()
    .transform((v) => v ?? 'order'),
  months: z.coerce.number().int().min(1).max(36).optional().transform((v) => v ?? 12),
  /**
   * ⚠️ 2026-09-22 追加。⚠️ **担当者・店舗で絞れるようにした**（利用者の指示）。
   *   > KH八代店のスタッフ井上健太郎の勝敗分析をhtmlで出力して
   *   ⚠️⚠️ **担当者は「◯◯店 管理」に付け替えられた顧客も旧担当で拾う。**
   */
  staff: optionalText,
  shop: optionalText,
});

/** レポートの保存。⚠️ html だけは長さの上限を別に見る */
const reportBody = z.object({
  title: z.string().min(1, 'title は必須です').max(255),
  category: z.string().max(64).optional().transform((v) => v ?? 'competitor'),
  division: z.string().max(32).optional().transform((v) => v ?? ''),
  period: z.string().max(64).optional().transform((v) => v ?? ''),
  dataAsOf: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'dataAsOf は YYYY-MM-DD 形式で指定してください')
    .optional(),
  html: z.string().min(1, 'html は必須です'),
});

const reportListQuery = z.object({
  category: z.string().max(64).optional(),
});

/**
 * 広告費とKPI単価（2026-09-29 追加）。
 *
 * ⚠️⚠️ **`basis` を受け取らない。** ⚠️ 反響日起算で固定である（adspend.ts の注記）。
 * ⚠️ ⚠️ **軸も受け取らない。** ⚠️ 販促媒体でしか割れない（広告費がそこまでしか無い）。
 */
const adspendQuery = z.object({
  division: z
    .enum(['order', 'kaeru'])
    .optional()
    .transform((v) => v ?? 'order'),
  from: monthString.optional(),
  to: monthString.optional(),
  medium: optionalText,
  shop: optionalText,
  section: optionalText,
  area: optionalText,
});

/** 月（01〜12 だけ。v2.2.329 の新しいルートで使う） */
const strictMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'YYYY-MM 形式（例: 2026-04）で指定してください');

/** 中古リノベ（v2.2.329）。店舗別反響推移（中古リノベ）と同じ */
const usedQuery = z.object({
  from: strictMonth.optional(),
  to: strictMonth.optional(),
  medium: optionalText,
  shop: z.enum(USED_SHOPS).optional(),
  byMonth: booleanQuery.optional().transform((v) => v === true),
  withAdSpend: booleanQuery.optional().transform((v) => v === true),
});

/**
 * 不動産企画係（v2.2.329）。チームサマリー・売りKPI／買いKPI と同じ。
 *   period … 'fy'（今期の通期。既定）か 'YYYY-MM'（今期の月）
 *   media  … 'sell' / 'buy' を指定すると媒体別（axis=src）か担当者別（axis=staff）の歩留まりも返す。
 *            mediaPeriod は 'cum'（期首〜対象月の累計。既定）・'all'・'m:YYYY-MM'・'fy:YYYY-MM'（期首月）
 */
const realtyQuery = z.object({
  period: z.union([z.literal('fy'), strictMonth]).optional().transform((v) => v ?? 'fy'),
  media: z.enum(['sell', 'buy']).optional(),
  axis: z.enum(['src', 'staff']).optional().transform((v) => v ?? 'src'),
  mediaPeriod: z
    .string()
    .regex(/^(cum|all|m:\d{4}-\d{2}|fy:\d{4}-\d{2})$/, "mediaPeriod は cum・all・m:YYYY-MM・fy:YYYY-MM のどれかです")
    .optional()
    .transform((v) => v ?? 'cum'),
});

/** 全社報告用フォーマットの中古リノベ・不動産企画係（v2.2.329）。year は Y 年5月期の Y */
const companyQuery = z.object({
  division: z.enum(['used', 'realty']),
  year: z.coerce.number().int().min(2020).max(2100).optional(),
});

const glossaryQuery = z.object({
  division: z.enum(['order', 'kaeru', 'used', 'realty']).optional(),
});

const unsyncedQuery = z.object({
  groupBy: csvEnum(
    UNSYNCED_DIMENSION_KEYS as [UnsyncedDimensionKey, ...UnsyncedDimensionKey[]],
    MAX_GROUP_BY
  )
    .optional()
    .transform((v) => v ?? (['month', 'section'] as UnsyncedDimensionKey[])),
  from: monthString.optional(),
  to: monthString.optional(),
});

/** v2.2.371：分析DB のテーブルの説明。tables を付けないと一覧 */
const schemaQuery = z.object({
  tables: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((raw) =>
      (raw === undefined ? [] : Array.isArray(raw) ? raw : raw.split(','))
        .map((v) => v.trim())
        .filter((v) => v !== '')
    )
    .pipe(z.array(z.string().max(64)).max(MAX_DETAIL_TABLES, `tables は ${MAX_DETAIL_TABLES} 個までです`)),
});

/** v2.2.371：分析DB に流す SQL（SELECT だけ） */
const sqlBody = z.object({
  sql: z.string().min(1, 'sql が空です').max(20000, 'sql は 20,000 文字までです'),
  maxRows: z.coerce.number().int().min(1).max(MAX_SQL_ROWS).optional(),
});

/** 分析DB が使えないときは先に断る（環境変数が無い＝まだ作っていない） */
const requireAnalytics = (): void => {
  if (!isAnalyticsConfigured()) throw new AppError(503, 'INTERNAL_ERROR', '分析DB が用意されていません（② の環境変数が無い）。');
};

// ---------------------------------------------------------------------------
// ルート定義
// ---------------------------------------------------------------------------

export const analysis = defineFeature({
  name: '分析（注文事業）',
  basePath: '/analysis',
  routes: {
    'GET /meta': route({
      summary: '集計軸・指標の一覧と、データ品質の注意点を返す（Claude / MCP の導入用）',
      auth: 'analysisKey',
      handler: async ({ ctx }) => {
        recordAnalysisQuery(ctx.req, { endpoint: 'meta', durationMs: 0, status: 'ok' });
        return buildCatalog();
      },
    }),

    'GET /pivot': route({
      summary: '軸と指標を指定して顧客データを集計する（汎用）',
      auth: 'analysisKey',
      query: pivotQuery,
      handler: async ({ query: q, ctx }) => {
        const filters = extractFilters(q);
        const startedAt = Date.now();

        try {
          const { rows, basis, actual, mediumNote } = await runPivot({
            groupBy: q.groupBy,
            metrics: q.metrics,
            rates: q.rates,
            basis: q.basis as Basis,
            from: q.from,
            to: q.to,
            filters,
            excludeDuplicated: q.excludeDuplicated,
            division: q.division as AnalysisDivision,
          });

          recordAnalysisQuery(ctx.req, {
            endpoint: 'pivot',
            groupBy: q.groupBy,
            metrics: q.metrics,
            basis: q.basis,
            from: q.from,
            to: q.to,
            filters,
            rowCount: rows.length,
            durationMs: Date.now() - startedAt,
            status: 'ok',
          });

          return {
            meta: buildResponseMeta({
              groupBy: q.groupBy,
              metrics: q.metrics,
              rates: q.rates,
              basis,
              from: q.from,
              to: q.to,
              filters,
              excludeDuplicated: q.excludeDuplicated,
              rowCount: rows.length,
              division: q.division as AnalysisDivision,
              actual,
              mediumNote,
            }),
            rows,
          };
        } catch (error) {
          recordAnalysisQuery(ctx.req, {
            endpoint: 'pivot',
            groupBy: q.groupBy,
            metrics: q.metrics,
            basis: q.basis,
            from: q.from,
            to: q.to,
            filters,
            durationMs: Date.now() - startedAt,
            status: 'bad_request',
            errorMessage: error instanceof Error ? error.message : String(error),
          });
          throw error;
        }
      },
    }),

    'GET /funnel': route({
      summary:
        '反響→通電→初回面談→第二面談→事前審査→契約 のファネルと転換率を返す（既定は 月 × 営業課）',
      auth: 'analysisKey',
      query: funnelQuery,
      handler: async ({ query: q, ctx }) => {
        const filters = extractFilters(q);
        const startedAt = Date.now();

        const { rows, basis, actual, mediumNote } = await runPivot({
          groupBy: q.groupBy,
          metrics: FUNNEL_METRICS,
          rates: RATE_KEYS,
          basis: q.basis as Basis,
          from: q.from,
          to: q.to,
          filters,
          excludeDuplicated: q.excludeDuplicated,
          division: q.division as AnalysisDivision,
        });

        recordAnalysisQuery(ctx.req, {
          endpoint: 'funnel',
          groupBy: q.groupBy,
          metrics: FUNNEL_METRICS,
          basis: q.basis,
          from: q.from,
          to: q.to,
          filters,
          rowCount: rows.length,
          durationMs: Date.now() - startedAt,
          status: 'ok',
        });

        const meta = buildResponseMeta({
          groupBy: q.groupBy,
          metrics: FUNNEL_METRICS,
          rates: RATE_KEYS,
          basis,
          from: q.from,
          to: q.to,
          filters,
          excludeDuplicated: q.excludeDuplicated,
          rowCount: rows.length,
          division: q.division as AnalysisDivision,
          actual,
          mediumNote,
        });

        // 直近の月は「まだ結果が出ていない」だけで、成績が悪いわけではない。
        // これを書いておかないと、直近月の転換率の低下を実態のある悪化として読まれる。
        const now = new Date();
        const ym = (offsetMonths: number): string => {
          const d = new Date(now.getFullYear(), now.getMonth() + offsetMonths, 1);
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        };
        meta['直近月の読み方'] =
          q.basis === 'reaction'
            ? `契約までは平均で2ヶ月前後かかる。basis = reaction の場合、直近3ヶ月（${ym(-2)} 以降）の` +
              `コホートは面談・契約の数がまだ出揃っていないため、転換率が低く見える。` +
              `当月（${ym(0)}）は反響数そのものもまだ増える。`
            : /**
               * ⚠️⚠️ **実績日起算では「コホートが育っていない」問題は起きない。**
               *   ⚠️ その月に起きたことを数えるだけなので、⚠️ **過去月の数字は後から増えない。**
               *   ⚠️ ⚠️ **代わりに当月だけは締まっていない。**
               */
              `⚠️ 実績日起算では、その月に起きた出来事を数えている。` +
              `過去の月の数字は後から大きく増えたりしないため、月同士をそのまま比べてよい。` +
              `⚠️ ただし当月（${ym(0)}）だけは月の途中であり、まだ件数が増える。` +
              `⚠️ 同じ月の leads と contracts は別々の顧客である。` +
              `その比率を「この月の反響の契約率」と読んではならない（それは basis = reaction）。`;

        return { meta, rows };
      },
    }),

    'GET /competitor': route({
      summary:
        '競合との勝敗を分析するための、顧客1件ごとのデータを返す。' +
        '個人情報は伏字。集計値ではないのはこのエンドポイントだけ',
      auth: 'analysisKey',
      query: competitorQuery,
      handler: async ({ query: q, ctx }) => {
        const startedAt = Date.now();
        const result = await runCompetitor({
          division: q.division as CompetitorDivision,
          months: q.months,
          staff: q.staff,
          shop: q.shop,
        });

        recordAnalysisQuery(ctx.req, {
          endpoint: 'competitor',
          filters: { division: q.division },
          rowCount: result.rows.length,
          durationMs: Date.now() - startedAt,
          status: 'ok',
        });

        return {
          meta: {
            generatedAt: new Date().toISOString(),
            対象: `${result.division}。show_dashboard = 1 の顧客のうち、競合の記録があるものだけ。`,
            期間: `直近 ${result.months} ヶ月`,
            絞り込み: {
              担当者: q.staff === undefined || q.staff === '' ? '（指定なし）' : q.staff,
              店舗: q.shop === undefined || q.shop === '' ? '（指定なし）' : q.shop,
              担当者の拾い方:
                '⚠️ 3つの経路のいずれかに当たれば拾う。' +
                '(1) 現在の担当（「◯◯店 管理」なら旧担当に読み替え）' +
                '(2) first_interviewed_user（旧担当）' +
                '(3) interview_sheet.interview_log の staff（実際に面談した人）。' +
                '⚠️ そのため、いま担当していない商談も本人の実績として出る。',
            },
            件数: result.counts,
            列の意味: {
              outcome: 'win = 契約（解約を含む） / lost = 失注。決着していない案件と重複は含まない',
              status: '台帳のステータスそのもの',
              staff:
                '担当営業。⚠️ 失注や長期化で担当が「◯◯店 管理」に付け替えられた顧客は、' +
                'first_interviewed_user（旧担当）を担当として扱っている',
              first_staff:
                '旧担当（first_interviewed_user）。⚠️ 誰から引き継いだ商談かが分かる。' +
                '⚠️ 2026年6月より前は記録の運用が始まっておらず、空のことがある',
              month: '契約月（win）または失注月（lost）。失注日が無ければ反響月',
              competitors: '競合欄と面談シートの両方から拾った他社名。複数は | 区切り',
              own_group:
                '国分ハウジンググループ自身の社名。' +
                '⚠️ 競合ではなくグループ内での取り合いを表す。競合の勝敗に数えないこと',
              lost_reason: '選択式の失注理由。⚠️ 空欄が多い',
              memo:
                '面談シート（面談ごとに担当者が書いた記録）。「日付 アクション: 内容」を / でつないだもの。' +
                '⚠️ 他社名が出てくる面談を優先して入れてあり、全部の面談が入っているわけではない',
              has_land: '顧客が土地を持っているか',
              budget: '予算の帯。⚠️ 金額そのものは返していない',
            },
            データ品質の注意点: [
              '⚠️ 最重要: counts.truncated = true のとき、返しているのは全件ではない。' +
                '契約・失注それぞれ最大 ' +
                `${result.counts.quotaPerSide} 件までを新しい順に返している。` +
                '⚠️ wins と losses から勝率を計算し、全社の実力値として語ってはならない。',
              '⚠️ lost_reason が空の行が多いのは入力されていないためで、理由が無いという意味ではない。' +
                '記録率そのものを課題として扱うこと。',
              '⚠️ competitors は自由記述から拾っているため、表記ゆれがある' +
                '（例:「タマホーム」と「タマホーム_大安心の家」）。数えるときは寄せること。',
              '⚠️ counts.foundFromMemo は、競合欄が空で面談シートからのみ他社名が見つかった件数。' +
                '競合欄の記録率が低いことを示す。',
              '⚠️ 建売分譲事業には「失注」というステータスが無いため「追客終了」を負けとして扱っている。' +
                'これは他社に負けたとは限らず、予算・時期の都合も含む。',
              '⚠️ 個人情報（氏名・電話・メール・住所・物件名）は含めていない。' +
                'memo の中の **** は伏字である。⚠️ 中身を推測しないこと。',
            ],
            HTMLで出力したい場合: 'GET /analysis/report/spec に書き方の指示がある。',
          },
          columns: result.columns,
          rows: result.rows,
        };
      },
    }),

    'GET /report/spec': route({
      summary: '分析レポート（HTML）の書き方と、保存のしかたを返す',
      auth: 'analysisKey',
      handler: async ({ ctx }) => {
        recordAnalysisQuery(ctx.req, { endpoint: 'report/spec', durationMs: 0, status: 'ok' });
        return reportSpec();
      },
    }),

    'GET /report': route({
      summary: '保存済みの分析レポートの一覧（本文は含まない）',
      auth: 'analysisKey',
      query: reportListQuery,
      handler: async ({ query: q, ctx }) => {
        const startedAt = Date.now();
        const rows = await listReports(q.category);

        recordAnalysisQuery(ctx.req, {
          endpoint: 'report/list',
          rowCount: rows.length,
          durationMs: Date.now() - startedAt,
          status: 'ok',
        });

        return { rows };
      },
    }),

    'POST /report': route({
      summary: '書き上げた分析レポート（HTML）を保存する。ダッシュボードの画面に出る',
      auth: 'analysisKey',
      body: reportBody,
      handler: async ({ body, ctx }) => {
        const startedAt = Date.now();

        /**
         * ⚠️⚠️ **中身は検査しない。** ⚠️ 画面側で iframe に閉じ込める。
         *   ⚠️ 検査ですり抜けを防ぐ設計にしないこと（必ず抜け道が残る）。
         * ⚠️ 大きさだけは見る。⚠️ **DB と画面の両方が詰まるため。**
         */
        if (Buffer.byteLength(body.html, 'utf8') > MAX_HTML_BYTES) {
          recordAnalysisQuery(ctx.req, {
            endpoint: 'report/save',
            durationMs: Date.now() - startedAt,
            status: 'bad_request',
            errorMessage: 'html too large',
          });
          throw new Error(
            `HTML が大きすぎます（上限 ${Math.floor(MAX_HTML_BYTES / 1024)}KB）。` +
              '画像を埋め込んでいる場合は外してください。'
          );
        }

        const no = await saveReport({
          title: body.title,
          category: body.category,
          division: body.division,
          period: body.period,
          html: body.html,
          // ⚠️ MCP から入った分は誰が実行したか分からない。⚠️ **画面と区別が付くようにする**
          staff: 'MCP',
          dataAsOf: body.dataAsOf,
        });

        recordAnalysisQuery(ctx.req, {
          endpoint: 'report/save',
          rowCount: 1,
          durationMs: Date.now() - startedAt,
          status: 'ok',
        });

        return {
          no,
          message: '保存しました。ダッシュボードの 他社動向 → Claudeによる競合分析 から開けます。',
        };
      },
    }),

    'GET /report/:no': route({
      summary: '保存済みの分析レポートを1件、本文つきで返す',
      auth: 'analysisKey',
      params: z.object({ no: z.coerce.number().int().positive() }),
      handler: async ({ params, ctx }) => {
        const startedAt = Date.now();
        const row = await getReport(params.no);

        recordAnalysisQuery(ctx.req, {
          endpoint: 'report/get',
          rowCount: row === null ? 0 : 1,
          durationMs: Date.now() - startedAt,
          status: row === null ? 'bad_request' : 'ok',
        });

        if (row === null) {
          throw new Error(`レポート ${params.no} は見つかりませんでした。`);
        }

        return row;
      },
    }),

    'GET /adspend': route({
      summary:
        '販促媒体ごとの広告費と、反響・来場・次アポ・契約の単価を返す。' +
        '⚠️ ダッシュボードの「顧客分析」の画面とまったく同じ歩留まり・単価。反響日起算で固定',
      auth: 'analysisKey',
      query: adspendQuery,
      handler: async ({ query: q, ctx }) => {
        const startedAt = Date.now();
        const options = {
          division: q.division as AnalysisDivision,
          from: q.from,
          to: q.to,
          medium: q.medium,
          shop: q.shop,
          section: q.section,
          area: q.area,
        };

        const result = await runAdspend(options);

        recordAnalysisQuery(ctx.req, {
          endpoint: 'adspend',
          basis: 'reaction',
          from: q.from,
          to: q.to,
          filters: {
            division: q.division,
            ...(q.medium === undefined ? {} : { medium: q.medium }),
            ...(q.shop === undefined ? {} : { shop: q.shop }),
            ...(q.section === undefined ? {} : { section: q.section }),
            ...(q.area === undefined ? {} : { area: q.area }),
          },
          rowCount: result.rows.length,
          durationMs: Date.now() - startedAt,
          status: 'ok',
        });

        return { meta: adspendMeta(options, result), rows: result.rows };
      },
    }),

    'GET /used': route({
      summary:
        '中古リノベ（中古住宅専門店・中専・リノベ）の反響・接触・対面・契約・粗利・広告費。' +
        '⚠️ ダッシュボードの「店舗別反響推移（中古リノベ）」と同じ数え方（実績日起算）',
      auth: 'analysisKey',
      query: usedQuery,
      handler: async ({ query: q, ctx }) => {
        const startedAt = Date.now();
        const result = await runUsed(q);
        recordAnalysisQuery(ctx.req, {
          endpoint: 'used',
          basis: 'actual',
          from: q.from,
          to: q.to,
          filters: {
            ...(q.medium === undefined ? {} : { medium: q.medium }),
            ...(q.shop === undefined ? {} : { shop: q.shop }),
          },
          rowCount: result.rows.length + (result.staffRows?.length ?? 0),
          durationMs: Date.now() - startedAt,
          status: 'ok',
        });
        return {
          meta: {
            generatedAt: new Date().toISOString(),
            事業部: '中古リノベ（中古住宅専門店）',
            同じ数字が出る画面: '店舗別反響推移（中古リノベ）',
            期間: `${result.months[0]}〜${result.months[result.months.length - 1]}（${result.months.length}か月）`,
            区分ごとの工程の名前: USED_LABELS,
            読み方: [
              '各区分の steps は 総反響 → 接触 → 対面 → 契約 の並び。ratePct は rateOf（○○ ÷ ○○）の割合（%・切り捨て）。',
              '⚠️ 工程ごとにその工程の日付の月で数えるため、率が100%を超えることがある（画面も同じ）。1人ずつ追った割合ではない。',
              'profitMan は契約に数えた人の粗利の合計（万円）。買い:中古リノベは売買契約とリフォーム契約を分けて出す。',
              'adSpend は withAdSpend=true のときだけ。perLeadYen＝広告費÷総反響、perVisitYen＝広告費÷対面、perContractYen＝広告費÷契約（円・切り上げ）。件数0は null。',
              'staffRows は shop（区分）を指定したときだけ。その区分の顧客を担当者ごとに数える（件数が全部0の担当者は省く）。',
              '指標の意味の詳しい説明は explain_division_metrics（division=used）。',
            ],
          },
          ...result,
        };
      },
    }),

    'GET /realty': route({
      summary:
        '不動産企画係（企画係・仲介チーム）の売上・契約・媒介・年間予算進捗・歩留まり・売りKPI／買いKPI。' +
        '⚠️ ダッシュボードの「チームサマリー」と同じ数え方',
      auth: 'analysisKey',
      query: realtyQuery,
      handler: async ({ query: q, ctx }) => {
        const startedAt = Date.now();
        const data = await loadRealty();
        const summary = realtySummary(data, q.period);
        // ⚠️ 今期に無い月は通期になる（realtySummary）。媒体別KPIの対象月もそれに合わせる（画面と同じ：通期は今月）
        const targetMonth = summary.期間 === q.period ? q.period : undefined;
        const media = q.media ? realtyMedia(data, q.media, q.axis, q.mediaPeriod, targetMonth) : undefined;
        recordAnalysisQuery(ctx.req, {
          endpoint: 'realty',
          from: q.period,
          filters: { ...(q.media ? { media: q.media, axis: q.axis, mediaPeriod: q.mediaPeriod } : {}) },
          rowCount: summary.担当者別.length + (media?.rows.length ?? 0),
          durationMs: Date.now() - startedAt,
          status: 'ok',
        });
        return {
          meta: {
            generatedAt: new Date().toISOString(),
            事業部: '不動産企画係（仲介チーム）',
            同じ数字が出る画面: 'チームサマリー（売りKPI・買いKPI を含む）',
            単位: '「_円」は円。達成率・ポイントは%。率は%（小数1桁）。',
            読み方: [
              '売上計上額＝仲介手数料＋リフォーム粗利（商談案件の契約日の月。失注は除く。共同担当は割合で按分）。',
              '歩留まり・売りKPI・買いKPI は、反響を受けた月で数える（その月の反響が今どこまで進んだか）。',
              '目標_円 は、通期のときは年間予算、月のときは月の目標。',
              ...(media ? [`媒体別KPI：${media.行の軸}ごと。期間 ${q.mediaPeriod}（cum は期首〜対象月の累計）。`] : []),
              '指標の意味の詳しい説明は explain_division_metrics（division=realty）。',
            ],
          },
          ...summary,
          ...(media ? { 媒体別KPI: media } : {}),
        };
      },
    }),

    'GET /company': route({
      summary:
        '全社報告用フォーマットの中古リノベ（粗利）・不動産企画係（売上）の実績と予算（万円）。月別・期合計・昨年',
      auth: 'analysisKey',
      query: companyQuery,
      handler: async ({ query: q, ctx }) => {
        const startedAt = Date.now();
        const result = await runCompanyReport({ division: q.division, year: q.year });
        recordAnalysisQuery(ctx.req, {
          endpoint: 'company',
          from: String(q.year ?? currentFiscalYear()),
          filters: { division: q.division },
          rowCount: '店舗別' in result ? result.店舗別.length : result.担当別.length,
          durationMs: Date.now() - startedAt,
          status: 'ok',
        });
        return {
          meta: {
            generatedAt: new Date().toISOString(),
            同じ数字が出る画面: '全社報告用フォーマット',
            単位: '万円',
            読み方: q.division === 'used'
              ? [
                '粗利実績＝ステータスが「契約済み」で、リフォーム契約・売買契約・媒介のどれかの日付がその月にある顧客の粗利の合計。',
                '予算は中古リノベの店舗の予算の合計（不動産企画係は除く）。店舗別はその店舗の担当者（その期の担当者一覧）の顧客。',
              ]
              : [
                '売上実績＝商談案件の売上計上額（仲介手数料＋リフォーム粗利。契約日の月・失注は除く・共同担当は按分）を万円（小数1桁）にしたもの。',
                '予算は全社報告の「不動産企画係」の予算。担当者の一覧に居ない人の売上は「その他」。',
              ],
          },
          ...result,
        };
      },
    }),

    'GET /glossary': route({
      summary: '事業部ごとの指標の意味・計算・日付の基準・同じ数字が出る画面と、事業部の呼び方（中専・企画係など）',
      auth: 'analysisKey',
      query: glossaryQuery,
      handler: async ({ query: q, ctx }) => {
        recordAnalysisQuery(ctx.req, {
          endpoint: 'glossary',
          filters: q.division ? { division: q.division } : {},
          durationMs: 0,
          status: 'ok',
        });
        return glossaryOf(q.division);
      },
    }),

    'GET /schema': route({
      summary: '分析DB（個人情報を除いた本番の写し）のテーブル一覧、または指定したテーブルの列と使えない列（v2.2.371）',
      auth: 'analysisKey',
      query: schemaQuery,
      handler: async ({ query: q, ctx }) => {
        const startedAt = Date.now();
        try {
          requireAnalytics();
          const result = await describeAnalytics(q.tables);
          recordAnalysisQuery(ctx.req, {
            endpoint: 'schema',
            filters: q.tables.length > 0 ? { tables: q.tables.join(',') } : {},
            rowCount: result.tables.length,
            durationMs: Date.now() - startedAt,
            status: 'ok',
          });
          return result;
        } catch (error) {
          recordAnalysisQuery(ctx.req, {
            endpoint: 'schema',
            filters: q.tables.length > 0 ? { tables: q.tables.join(',') } : {},
            durationMs: Date.now() - startedAt,
            status: error instanceof AppError && error.statusCode === 400 ? 'bad_request' : 'error',
            errorMessage: error instanceof Error ? error.message : String(error),
          });
          throw error;
        }
      },
    }),

    'POST /sql': route({
      summary: '分析DB に SELECT を1文流して結果を返す（読み取り専用・15 秒・既定 200 行・上限 5,000 行。v2.2.371）',
      auth: 'analysisKey',
      body: sqlBody,
      handler: async ({ body, ctx }) => {
        const startedAt = Date.now();
        let executedSql: string | undefined;
        try {
          requireAnalytics();
          const checked = checkSql(body.sql, body.maxRows);
          executedSql = checked.sql;
          const result = await runReadOnly(checked.sql, checked.maxRows);
          const rebuilt = await latestRebuild();
          recordAnalysisQuery(ctx.req, {
            endpoint: 'sql',
            rowCount: result.rows.length,
            durationMs: Date.now() - startedAt,
            status: 'ok',
            sqlText: body.sql,
            executedSql,
          });
          return {
            meta: {
              '流した SQL': executedSql,
              行数: result.rows.length,
              ...(result.truncated ? { 注意: `${checked.maxRows} 行で打ち切った（続きがある）。GROUP BY で集計するか、条件で絞ってください。` } : {}),
              データの日時: rebuilt ? `${rebuilt.finishedAt}（日本時間）に作り直した写し。今日の分は入っていない` : '不明',
              所要ミリ秒: Date.now() - startedAt,
            },
            columns: result.columns,
            rows: result.rows,
          };
        } catch (error) {
          // ⚠️ DB の理由文（列が無い・構文が違う・時間切れ）はそのまま返す。Claude が読んで直せるように
          const message = error instanceof Error ? error.message : String(error);
          const dbError =
            typeof (error as { sqlMessage?: unknown })?.sqlMessage === 'string' ||
            (error as { code?: unknown })?.code === 'PROTOCOL_SEQUENCE_TIMEOUT';
          recordAnalysisQuery(ctx.req, {
            endpoint: 'sql',
            durationMs: Date.now() - startedAt,
            status: error instanceof AppError || dbError ? 'bad_request' : 'error',
            errorMessage: message,
            sqlText: body.sql,
            executedSql,
          });
          if (dbError) throw AppError.badRequest(`分析DB がエラーを返しました：${message}`, { '流した SQL': executedSql });
          throw error;
        }
      },
    }),

    'GET /unsynced': route({
      summary:
        '反響を「同期不要」「未同期」「同期済み」に分けて集計する。' +
        '重複・業者・ブラックリストは同期不要として別枠にし、未同期（追客漏れの可能性）には数えない',
      auth: 'analysisKey',
      query: unsyncedQuery,
      handler: async ({ query: q, ctx }) => {
        const startedAt = Date.now();
        const rows = await runUnsynced({ groupBy: q.groupBy, from: q.from, to: q.to });

        recordAnalysisQuery(ctx.req, {
          endpoint: 'unsynced',
          groupBy: q.groupBy,
          from: q.from,
          to: q.to,
          rowCount: rows.length,
          durationMs: Date.now() - startedAt,
          status: 'ok',
        });

        return {
          meta: {
            generatedAt: new Date().toISOString(),
            対象: '注文事業の店舗に紐づく反響（inquiry_customer）。report_flag = 1 の店舗のみ。',
            集計基準日: '反響日（inquiry_customer.inquiry_date）',
            期間: {
              from: q.from ?? '指定なし（最古のデータから）',
              to: q.to ?? '指定なし（最新のデータまで）',
            },
            集計軸: q.groupBy.map((key) => `${key} = ${unsyncedDimensionLabel(key)}`),
            指標の意味: {
              inquiries: '反響の総件数。noSyncNeeded + unsynced + synced に一致する',
              noSyncNeeded:
                '「同期不要」と判断された件数（重複クリック / 業者 / ブラックリスト）。' +
                '担当者が意図的に顧客台帳へ取り込まなかったもので、追客漏れではない',
              syncTarget: '同期すべき件数（inquiries − noSyncNeeded）。以降の分母はこれ',
              unsynced:
                '同期すべきなのに未同期の件数（sync = 0）。これだけが「追客漏れの可能性」を示す',
              synced: '同期すべきもののうち同期済みの件数（sync = 1）',
              unsyncedRatePct:
                '未同期率（unsynced ÷ syncTarget）。単位はパーセント。分母は inquiries ではない',
            },
            行数: rows.length,
            制約: `1レスポンスの最大行数は ${MAX_ROWS} 行`,
            データ品質の注意点: unsyncedCaveats(),
          },
          rows,
        };
      },
    }),
  },
});
