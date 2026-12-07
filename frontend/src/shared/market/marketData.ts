/**
 * 市況（人口・世帯）の区分と、グラフに渡す形への変換（v2.2.356 新規。components/market/types.ts・useMarketDetail.ts から切り出した）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 使うところ：マーケット情報の詳細（market/MarketDetailModal.tsx）・チームサマリーの市況情報（teamSummary/MarketInfo.tsx）。
 * ⚠️ 5歳階級の並び（AGE_BANDS）と世帯の家族類型（HOUSEHOLD_TYPES）は ② の features/teamSummary/market.ts の列の並びと同じ。片方だけ直さないこと。
 * ⚠️ 人口・世帯は統計の1時点（期間で変わらない）。
 *
 * @example
 *   const pyramid = toPyramid(male, female);           // 男女の21階級 → 人口ピラミッドの行
 *   const { groups, detail } = toHouseholds(byType);    // 住宅の種類ごとの家族類型 → 3つにまとめた棒と11区分の表
 * ─────────────────────────────────────────────
 */

/** 5歳階級の人口列。表示順に並べる。 */
export const AGE_BANDS = [
  'age_0_4', 'age_5_9', 'age_10_14', 'age_15_19', 'age_20_24',
  'age_25_29', 'age_30_34', 'age_35_39', 'age_40_44', 'age_45_49',
  'age_50_54', 'age_55_59', 'age_60_64', 'age_65_69', 'age_70_74',
  'age_75_79', 'age_80_84', 'age_85_89', 'age_90_94', 'age_95_99',
  'age_100_',
] as const;

export type AgeBand = (typeof AGE_BANDS)[number];

/** 「0~4」のような表示用ラベル */
export const ageBandLabel = (band: AgeBand): string =>
  band === 'age_100_' ? '100~' : band.replace('age_', '').replace('_', '~');

/** 世帯数内訳の家族類型。 */
export const HOUSEHOLD_TYPES = [
  'one_person_under30', 'one_person_30_64', 'one_person_over65',
  'wife_husband', 'wife_husband_over65',
  'wife_husband_child_under3', 'wife_husband_child_3_5', 'wife_husband_child_6_9',
  'wife_husband_child_10_17', 'wife_husband_child_18_24', 'wife_husband_child_over25',
] as const;

export type HouseholdType = (typeof HOUSEHOLD_TYPES)[number];

/** 住宅の建て方。「賃貸」は長屋建と共同住宅の合算。 */
export const HOUSE_KINDS = [
  { label: '総数', types: ['総数'] },
  { label: '一戸建', types: ['一戸建'] },
  { label: '賃貸', types: ['長屋建', '共同住宅'] },
] as const;

export const HOUSE_KIND_LABELS = HOUSE_KINDS.map((k) => k.label);

/**
 * 家族類型を3つにまとめる。
 *
 * 元データは11区分あるが、11系列のグラフは色で見分けられない。
 * 「単身 / 夫婦のみ / 夫婦＋子」の3つに畳んでグラフにし、11区分の内訳は表で見せる。
 */
export const HOUSEHOLD_GROUPS = [
  { key: 'single' as const, label: '単身', members: ['one_person_under30', 'one_person_30_64', 'one_person_over65'] as const },
  { key: 'couple' as const, label: '夫婦のみ', members: ['wife_husband', 'wife_husband_over65'] as const },
  {
    key: 'withChild' as const,
    label: '夫婦＋子',
    members: [
      'wife_husband_child_under3', 'wife_husband_child_3_5', 'wife_husband_child_6_9',
      'wife_husband_child_10_17', 'wife_husband_child_18_24', 'wife_husband_child_over25',
    ] as const,
  },
] as const;

/** 表で見せる11区分のラベル */
export const HOUSEHOLD_DETAIL_LABELS: Record<HouseholdType, string> = {
  one_person_under30: '30歳未満 単身',
  one_person_30_64: '30〜64歳 単身',
  one_person_over65: '65歳以上 単身',
  wife_husband: '夫婦のみ',
  wife_husband_over65: '夫婦のみ（65歳以上）',
  wife_husband_child_under3: '夫婦＋子（0〜2歳）',
  wife_husband_child_3_5: '夫婦＋子（3〜5歳）',
  wife_husband_child_6_9: '夫婦＋子（6〜9歳）',
  wife_husband_child_10_17: '夫婦＋子（10〜17歳）',
  wife_husband_child_18_24: '夫婦＋子（18〜24歳）',
  wife_husband_child_over25: '夫婦＋子（25歳以上）',
};

/** 人口ピラミッドの1行（男は負の値にして左へ伸ばす。表示で絶対値に戻す） */
export type PyramidRow = { age: string; male: number; female: number; total: number };
/** 世帯構成（3グループ × 建て方） */
export type HouseholdGroupRow = { kind: string; single: number; couple: number; withChild: number };
/** 世帯構成の内訳表（11区分 × 建て方） */
export type HouseholdDetailRow = { key: HouseholdType; label: string; values: Record<string, number> };

/** 男女の5歳階級（AGE_BANDS の順）→ 人口ピラミッド（上が高齢） */
export const toPyramid = (male: readonly number[], female: readonly number[]): PyramidRow[] =>
  AGE_BANDS.map((band, i) => ({ age: ageBandLabel(band), male: -(male[i] ?? 0), female: female[i] ?? 0, total: (male[i] ?? 0) + (female[i] ?? 0) })).reverse();

/** 住宅の種類（総数・一戸建・長屋建・共同住宅）ごとの家族類型の世帯数 → 3つにまとめた棒と11区分の表 */
export const toHouseholds = (byType: Record<string, Partial<Record<HouseholdType, number>>>): { groups: HouseholdGroupRow[]; detail: HouseholdDetailRow[] } => {
  const sumOf = (types: readonly string[], keys: readonly HouseholdType[]) =>
    types.reduce((acc, type) => acc + keys.reduce((inner, key) => inner + (byType[type]?.[key] ?? 0), 0), 0);
  const groups = HOUSE_KINDS.map((kind) => ({
    kind: kind.label,
    single: sumOf(kind.types, HOUSEHOLD_GROUPS[0].members),
    couple: sumOf(kind.types, HOUSEHOLD_GROUPS[1].members),
    withChild: sumOf(kind.types, HOUSEHOLD_GROUPS[2].members),
  }));
  const detail = HOUSEHOLD_TYPES.map((key) => ({
    key,
    label: HOUSEHOLD_DETAIL_LABELS[key],
    values: Object.fromEntries(HOUSE_KINDS.map((kind) => [kind.label, sumOf(kind.types, [key])])),
  }));
  return { groups, detail };
};
