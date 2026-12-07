import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';
import { anyMonthCondition } from '../../utils/period';
import { runAdspend } from '../analysis/adspend';
import { resolveTrendMedium } from '../analysis/trendMedium';
import { ACHIEVEMENT_SQL, CONTRACT_KAERU_SQL, CONTRACT_SQL } from '../company/queries';
import { customerTrendSql } from '../customerTrend/queries';
import type { Division, KpiCounts, Row } from './kpi';
import { countAll, monthOf, ratesOf } from './kpi';
import type { PersonaKey } from './persona';
import { fixedBands, PERSONA_KEYS, PERSONA_LABEL, personaOf, UNKNOWN } from './persona';

/**
 * チームサマリー（v2.2.332。frontend/src/components/teamSummary/。注文・建売）。GET・② だけ・部品ごとに1つずつ。
 *
 * ─────────────────────────────────────────────
 *   team_summary_options  … 課（section_list）・店舗（shop_list の事業・report_flag = 1）・今の期（6月〜翌5月）
 *   team_summary_medium   … 販促媒体ごと：総反響・来場・次アポ・契約と率（実績日起算・分母は総反響）＋単価（反響日起算。顧客分析と同じ）
 *                           ＋ v2.2.348 昨対 last（前の年の同じ月の 総反響・来場・次アポ・契約。同じ数え方）
 *   team_summary_campaign … キャンペーン（hp_campaign）ごと：総反響・来場・次アポ・契約と率（実績日起算）
 *   team_summary_monthly  … 月ごと：総反響・来場・次アポ（実績日起算）・契約と契約目標と達成率（全社報告用フォーマットと同じ）
 *   team_summary_staff    … 担当者ごと・月ごと：来場・次アポ・契約（interview_sheet の日付）。⚠️ v2.2.334 出す人は staff_list の名簿（loadRoster）
 *   team_summary_persona  … 年代・総予算・年収・重視項目ごと：総反響・来場・次アポ・契約と率（実績日起算）。掛け合わせの条件つき
 * 引数：division（order / spec）・section・shop・from・to（'YYYY-MM'）。persona は key と age・budget・income・priority・medium（区切りの名前）
 *   ⚠️ 本文の category はゲートウェイの鍵に入るので使わない（division で受ける）
 * 返すのは数字だけ（お客様の名前・連絡先は返さない）。
 * ⚠️ 数え方は kpi.ts（反響推移の画面と同じ）・persona.ts。販促媒体の行の名前は「顧客分析」と同じ（analysis/trendMedium.ts の反響日起算の形）。
 * ─────────────────────────────────────────────
 */

interface DynamicRow extends RowDataPacket { [key: string]: unknown }
type Body = Record<string, unknown>;
type Result = { httpStatus: number; body: Record<string, unknown> };

const DIVISION_NAME: Record<Division, string> = { order: '注文事業', spec: '建売分譲事業' };
const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v).trim());
const bad = (message: string): Result => ({ httpStatus: 400, body: { status: 'error', message } });
const ok = (body: Record<string, unknown>): Result => ({ httpStatus: 200, body: { status: 'ok', ...body } });

/** 今の期（6月〜翌5月。日本時間） */
export const currentTerm = (now = new Date()): { from: string; to: string } => {
  const j = new Date(now.getTime() + 9 * 3600_000);
  const y = j.getUTCMonth() + 1 >= 6 ? j.getUTCFullYear() : j.getUTCFullYear() - 1;
  return { from: `${y}-06`, to: `${y + 1}-05` };
};

/** 'YYYY-MM' の from〜to → 'YYYY/MM' の一覧（36か月まで） */
const monthsOf = (from: string, to: string): string[] | null => {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(from) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(to) || from > to) return null;
  const out: string[] = [];
  let [y, m] = from.split('-').map(Number);
  const [ey, em] = to.split('-').map(Number);
  while (y < ey || (y === ey && m <= em)) {
    out.push(`${y}/${String(m).padStart(2, '0')}`);
    if (out.length > 36) return null;
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
};

/** ⚠️ v2.2.352 反響MAP（features/map/points.ts）も使う */
export interface Ctx {
  division: Division;
  months: string[];
  inPeriod: (m: string) => boolean;
  from: string;
  to: string;
  section: string;
  shop: string;
  /** 対象の店舗（課・店舗を選んだときだけ。全体は null） */
  shops: string[] | null;
  /** 事業の店舗（report_flag = 1） */
  allShops: { shop: string; section: string }[];
}

const loadShops = async (division: Division) =>
  (await query<DynamicRow>('SELECT shop, section FROM shop_list WHERE division = ? AND report_flag = 1 AND shop <> \'\'', [DIVISION_NAME[division]]))
    .map((r) => ({ shop: text(r.shop), section: text(r.section) }));

/** 引数を読む（⚠️ 課・店舗は一覧にあるものだけ）。⚠️ v2.2.352 反響MAP も使う */
export const contextOf =async (body: Body): Promise<Ctx | Result> => {
  const division = text(body.division) === 'spec' ? 'spec' : text(body.division) === 'order' || text(body.division) === '' ? 'order' : null;
  if (division === null) return bad('事業の指定が正しくありません');
  const term = currentTerm();
  const from = text(body.from) || term.from;
  const to = text(body.to) || term.to;
  const months = monthsOf(from, to);
  if (months === null) return bad('期間の指定が正しくありません（36か月まで）');
  const allShops = await loadShops(division);
  const section = text(body.section);
  const shop = text(body.shop);
  if (shop && !allShops.some((s) => s.shop === shop)) return bad('店舗の指定が正しくありません');
  if (section && !allShops.some((s) => s.section === section)) return bad('課の指定が正しくありません');
  const shops = shop ? [shop] : section ? allShops.filter((s) => s.section === section).map((s) => s.shop) : null;
  const set = new Set(months);
  return { division, months, inPeriod: (m) => set.has(m), from, to, section, shop, shops, allShops };
};

// ---------------------------------------------------------------------------
// 顧客（実績日起算の材料）
// ---------------------------------------------------------------------------

const PERSONA_COLUMNS = `
  COALESCE(m.customer_contacts_birth_date, '') AS birth,
  COALESCE(m.current_age, '') AS current_age,
  COALESCE(m.current_age_date, '') AS current_age_date,
  COALESCE(m.budget, '') AS budget,
  COALESCE(m.customer_contacts_annual_income, '') AS income,
  COALESCE(m.customized_input_01JSE7DKY5RYY3T8T8NVR1AJMN, '') AS priority`;

/** ⚠️ 列の意味は customerTrend/queries.ts と同じ（同じ列が事業で別の意味を持つ） */
export const CUSTOMER_COLUMNS: Record<Division, string> = {
  order: `
    COALESCE(m.in_charge_store, '') AS shop,
    COALESCE(m.hp_campaign, '') AS hp_campaign,
    COALESCE(m.step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99, '') AS register,
    COALESCE(m.step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7, '') AS interview,
    COALESCE(m.step_migration_item_01JSENACS2FC422ZHEZWNSXNYA, '') AS appointment,
    COALESCE(m.step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR, '') AS screening,
    COALESCE(m.step_migration_item_01J82Z5F1RR18Z792C7KZS88QG, '') AS contract,
    COALESCE(m.status, '') AS status`,
  spec: `
    COALESCE(m.in_charge_store, '') AS shop,
    COALESCE(m.hp_campaign, '') AS hp_campaign,
    COALESCE(m.step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99, '') AS register,
    COALESCE(m.step_migration_item_01J82Z5F1GQB02S1DEBZPBFDW7, '') AS interview,
    COALESCE(m.step_migration_item_01JV6AVXR4X6HW3JQ0G53Y26GG, '') AS tour,
    COALESCE(m.step_migration_item_01JSENACS2FC422ZHEZWNSXNYA, '') AS appointment,
    COALESCE(m.step_migration_item_01JSE0CRECT96FMYTZ1ZREC3QR, '') AS screening,
    COALESCE(m.step_migration_item_01J95TGVT725CV1Z4HTWB22DAV, '') AS obtain,
    COALESCE(m.step_migration_item_01J82Z5F1RR18Z792C7KZS88QG, '') AS application,
    COALESCE(m.step_migration_item_01JP74NGRTT95X4Z8AQZ2QK2PW, '') AS contract,
    COALESCE(m.step_migration_item_01JV6AVXQMJY6XR4STWCHNKVE0, '') AS contract_broker,
    COALESCE(m.status, '') AS status`,
};
export const TABLE: Record<Division, string> = { order: 'master_data', spec: 'master_data_kaeru' };

/**
 * 期間に日付のどれかが入る顧客（⚠️ 反響推移と同じ。注文・建売とも show_dashboard = 1。建売の「重複を含める」は使わない）。
 * withMedium … 販促媒体の行の名前（顧客分析と同じ）も付ける
 * extra … ほかに読む列（v2.2.356 市況情報 market.ts が住所を読む。例 "COALESCE(m.full_address, '') AS address"）
 */
export const loadCustomers = async (c: Ctx, withPersona: boolean, withMedium: boolean, extra = ''): Promise<Row[]> => {
  const dateCond = anyMonthCondition(customerTrendSql(c.division).dateColumns.map((col) => `m.${col}`), c.months);
  const shopCond = c.shops === null ? '' : c.shops.length === 0 ? ' AND 1 = 0' : ` AND m.in_charge_store IN (${c.shops.map(() => '?').join(', ')})`;
  const medium = withMedium ? `, ${(await resolveTrendMedium(c.division === 'spec' ? 'kaeru' : 'order', false)).sql} AS medium_row` : '';
  const rows = await query<DynamicRow>(
    `SELECT ${CUSTOMER_COLUMNS[c.division]}${withPersona ? `, ${PERSONA_COLUMNS}` : ''}${medium}${extra ? `, ${extra}` : ''}
       FROM ${TABLE[c.division]} m
      WHERE m.show_dashboard = 1 AND ${dateCond.sql}${shopCond}`,
    [...dateCond.params, ...(c.shops ?? [])]
  );
  return rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, text(v)])) as Row);
};

const withRates = (kpi: KpiCounts) => ({ ...kpi, ...ratesOf(kpi) });

// ---------------------------------------------------------------------------
// 部品
// ---------------------------------------------------------------------------

export const runTeamSummaryOptions = async (body: Body): Promise<Result> => {
  const division = text(body.division) === 'spec' ? 'spec' : 'order';
  const [shops, sections] = await Promise.all([
    loadShops(division),
    query<DynamicRow>('SELECT name FROM section_list WHERE division = ? ORDER BY no', [DIVISION_NAME[division]]),
  ]);
  const used = new Set(shops.map((s) => s.section));
  return ok({
    sections: sections.map((s) => text(s.name)).filter((n) => used.has(n)),
    shops,
    term: currentTerm(),
  });
};

/** 前の年の同じ月（v2.2.348 昨対）。⚠️ 期間・店舗の条件は同じで、月だけ12か月前にずらす */
const lastYearCtx = (c: Ctx): Ctx => {
  const months = c.months.map((m) => `${Number(m.slice(0, 4)) - 1}${m.slice(4)}`);
  const set = new Set(months);
  const shift = (ym: string) => `${Number(ym.slice(0, 4)) - 1}${ym.slice(4)}`;
  return { ...c, months, inPeriod: (m) => set.has(m), from: shift(c.from), to: shift(c.to) };
};

export const runTeamSummaryMedium = async (body: Body): Promise<Result> => {
  const c = await contextOf(body);
  if ('httpStatus' in c) return c;
  const last = lastYearCtx(c);
  const [customers, lastCustomers, ad] = await Promise.all([
    loadCustomers(c, false, true),
    // ⚠️ v2.2.348 昨対：前の年の同じ月を、同じ数え方（実績日起算）で数える
    loadCustomers(last, false, true),
    runAdspend({
      division: c.division === 'spec' ? 'kaeru' : 'order', from: c.from, to: c.to,
      ...(c.shop ? { shop: c.shop } : c.section ? { section: c.section } : {}),
    }),
  ]);
  const byMedium = new Map<string, Row[]>();
  for (const b of customers) byMedium.set(b.medium_row, [...(byMedium.get(b.medium_row) ?? []), b]);
  const lastByMedium = new Map<string, Row[]>();
  for (const b of lastCustomers) lastByMedium.set(b.medium_row, [...(lastByMedium.get(b.medium_row) ?? []), b]);
  const unit = (r: Record<string, unknown> | undefined, key: string): number | null => {
    const v = r?.[key];
    return typeof v === 'number' ? v : null;
  };
  // ⚠️ 媒体マスタに「その他」があると、顧客分析の行の並び（媒体マスタ＋どれにも当たらない「その他」）に「その他」が2回出る。1回にする（2回目を数えると同じ人を2回数える）
  const seen = new Set<string>();
  const adRows = ad.rows.filter((r) => (seen.has(r.medium) ? false : (seen.add(r.medium), true)));
  const rows = adRows.map((r) => {
    const isTotal = r.medium === '総反響';
    const kpi = countAll(c.division, isTotal ? customers : byMedium.get(r.medium) ?? [], c.inPeriod);
    return {
      medium: isTotal ? '合計' : r.medium,
      ...withRates(kpi),
      // ⚠️ v2.2.348 昨対（前の年の同じ月の 総反響・来場・次アポ・契約）。⚠️ 媒体の行の並びは今年の顧客分析のまま
      //   ⚠️ v2.2.353 率（来場率・次アポ率・契約率）も足した（画面が歩留まりの右に前年との比べの矢印を出す）
      last: withRates(countAll(c.division, isTotal ? lastCustomers : lastByMedium.get(r.medium) ?? [], last.inPeriod)),
      adSpend: r.adSpend,
      leadUnit: unit(r, 'leadUnitPrice'),
      interviewUnit: unit(r, 'visitsUnitPrice'),
      // ⚠️ 建売の顧客分析には次アポが無い（接触・来場・申込・契約）ので、次アポ単価は出さない
      appointmentUnit: c.division === 'order' ? unit(r, 'nextAppointmentsUnitPrice') : null,
      contractUnit: unit(r, 'contractsUnitPrice'),
    };
  }).filter((r, i) => i === 0 || r.register > 0 || r.interview > 0 || r.appointment > 0 || r.contract > 0 || r.adSpend > 0);
  return ok({ rows });
};

export const runTeamSummaryCampaign = async (body: Body): Promise<Result> => {
  const c = await contextOf(body);
  if ('httpStatus' in c) return c;
  const customers = await loadCustomers(c, false, false);
  const groups = new Map<string, Row[]>();
  for (const b of customers) {
    const key = b.hp_campaign || '（キャンペーンなし）';
    groups.set(key, [...(groups.get(key) ?? []), b]);
  }
  const rows = [...groups.entries()]
    .map(([campaign, list]) => ({ campaign, ...withRates(countAll(c.division, list, c.inPeriod)) }))
    .filter((r) => r.register > 0 || r.interview > 0 || r.appointment > 0 || r.contract > 0)
    .sort((a, b) => b.register - a.register || b.contract - a.contract);
  return ok({ rows, total: withRates(countAll(c.division, customers, c.inPeriod)) });
};

export const runTeamSummaryMonthly = async (body: Body): Promise<Result> => {
  const c = await contextOf(body);
  if ('httpStatus' in c) return c;
  const [customers, contracts, achievement] = await Promise.all([
    loadCustomers(c, false, false),
    query<DynamicRow>(c.division === 'order' ? CONTRACT_SQL : CONTRACT_KAERU_SQL),
    query<DynamicRow>(ACHIEVEMENT_SQL),
  ]);
  // ⚠️ 契約と目標は全社報告用フォーマット（companyAggregate.ts）と同じ：ステータスが「契約済み」「解約」で契約日の月。建売は仲介契約も足す
  const targetShops = new Set(c.shops ?? c.allShops.map((s) => s.shop));
  const inScope = (r: DynamicRow): boolean => c.shops === null || targetShops.has(text(r.shop));
  const contracted = contracts.filter((r) => inScope(r) && (r.status === '契約済み' || r.status === '解約'));
  const rows = c.months.map((m) => {
    const one = (x: string) => x === m;
    const kpi = countAll(c.division, customers, one);
    const own = contracted.filter((r) => monthOf(text(r.contract)) === m).length;
    const broker = c.division === 'spec' ? contracted.filter((r) => monthOf(text(r.contract_broker)) === m).length : 0;
    const target = achievement
      .filter((a) => text(a.category) === 'shop' && targetShops.has(text(a.name)) && monthOf(text(a.period)) === m)
      .reduce((acc, a) => acc + (Number(a.value) || 0), 0);
    const contract = own + broker;
    return {
      month: m, register: kpi.register, interview: kpi.interview, appointment: kpi.appointment,
      contract, broker, target, achievement: target > 0 ? Math.round((contract / target) * 1000) / 10 : null,
    };
  });
  return ok({ rows });
};

/** 担当者の月ごと（interview_sheet）。⚠️ アクションと KPI の対応は顧客情報の actionMap と同じ */
const STAFF_ACTIONS: Record<Division, Record<string, 'interview' | 'appointment' | 'contract'>> = {
  order: { 初回面談: 'interview', '2回目以降面談': 'appointment', 契約: 'contract' },
  spec: { 初回面談: 'interview', '2回目以降面談': 'appointment', 自社契約: 'contract', 仲介契約: 'contract' },
};

/** 名前の突き合わせ（⚠️ staff_list.name は「姓 名」と「姓名」が混在する。空白を除いて比べる） */
const nameKey = (v: unknown): string => text(v).replace(/[\s　]/g, '');

/** 'YYYY/MM' の年度（staff_list.period。6月始まり：6月以降は翌年） */
const periodOf = (month: string): string => {
  const [y, m] = month.split('/').map(Number);
  return String(m >= 6 ? y + 1 : y);
};

/**
 * 担当者の表に出す人（v2.2.334）。staff_list の、期間の終わりの月の年度（period）・report = 1・対象の店舗に所属する人。
 * ⚠️ 並びは画面（shared/sort/staffSorter.ts。役職順 → 社員番号順）が決めるので、役職と社員番号も返す。
 */
const loadRoster = async (c: Ctx): Promise<{ name: string; position: string; khg_id: string }[]> => {
  const shops = c.shops ?? c.allShops.map((s) => s.shop);
  if (shops.length === 0) return [];
  const rows = await query<DynamicRow>(
    `SELECT name, position, khg_id FROM staff_list
      WHERE report = 1 AND period = ? AND shop IN (${shops.map(() => '?').join(', ')})
      ORDER BY id`,
    [periodOf(c.months[c.months.length - 1]), ...shops]
  );
  // ⚠️ 同じ人が2店舗に登録されていることがあるので、名前で1人にまとめる（先の行を使う）
  const byName = new Map<string, { name: string; position: string; khg_id: string }>();
  for (const r of rows) {
    const key = nameKey(r.name);
    if (key !== '' && !byName.has(key)) byName.set(key, { name: text(r.name), position: text(r.position), khg_id: text(r.khg_id) });
  }
  return [...byName.values()];
};

export const runTeamSummaryStaff = async (body: Body): Promise<Result> => {
  const c = await contextOf(body);
  if ('httpStatus' in c) return c;
  const roster = await loadRoster(c);
  const shopCond = c.shops === null ? '' : c.shops.length === 0 ? ' AND 1 = 0' : ` AND m.in_charge_store IN (${c.shops.map(() => '?').join(', ')})`;
  const rows = await query<DynamicRow>(
    `SELECT s.interview_log, COALESCE(m.in_charge_user, '') AS staff
       FROM interview_sheet s JOIN ${TABLE[c.division]} m ON m.id = s.id
      WHERE m.show_dashboard = 1${shopCond}`,
    c.shops ?? []
  );
  const actions = STAFF_ACTIONS[c.division];
  const table = new Map<string, Map<string, { interview: number; appointment: number; contract: number }>>();
  for (const r of rows) {
    let log: unknown;
    try { log = JSON.parse(text(r.interview_log)); } catch { continue; }
    if (!Array.isArray(log)) continue;
    for (const e of log as Array<Record<string, unknown>>) {
      const kpi = actions[text(e.action).split(',')[0]];
      const m = monthOf(text(e.day));
      if (!kpi || !c.inPeriod(m)) continue;
      // ⚠️ 記録に担当者が無いときは、そのお客様の担当営業。⚠️ v2.2.334 名前は空白を除いて名簿（roster）と突き合わせる
      const staff = nameKey(text(e.staff) || text(r.staff));
      if (staff === '') continue;
      const byMonth = table.get(staff) ?? new Map();
      const cell = byMonth.get(m) ?? { interview: 0, appointment: 0, contract: 0 };
      cell[kpi]++;
      byMonth.set(m, cell);
      table.set(staff, byMonth);
    }
  }
  // ⚠️ 転送量を抑えるため、月ごとの値は [来場, 次アポ, 契約] の配列で返す（全体だと100人を超える）
  // ⚠️ v2.2.334 出すのは名簿の人だけ（0件の人も出す）。名簿にいない名前（退職・管理用・「◯◯店 管理」など）は出さない
  const out = roster.map((s) => {
    const byMonth = table.get(nameKey(s.name));
    const months = c.months.map((m) => {
      const v = byMonth?.get(m);
      return v ? [v.interview, v.appointment, v.contract] : [0, 0, 0];
    });
    const total = months.reduce((a, x) => [a[0] + x[0], a[1] + x[1], a[2] + x[2]], [0, 0, 0]);
    return { staff: s.name, position: s.position, khg_id: s.khg_id, months, total };
  });
  return ok({ months: c.months, rows: out });
};

export const runTeamSummaryPersona = async (body: Body): Promise<Result> => {
  const c = await contextOf(body);
  if ('httpStatus' in c) return c;
  const key = text(body.key) as PersonaKey;
  if (!PERSONA_KEYS.includes(key)) return bad('ペルソナの指定が正しくありません');
  const customers = await loadCustomers(c, true, true);
  // ⚠️ 掛け合わせ：自分の軸の条件は使わない（年代の表は、年代を選んでいても全年代を出す）
  const filters = PERSONA_KEYS.filter((k) => k !== key && text(body[k]) !== '').map((k) => [k, text(body[k])] as const);
  const medium = text(body.medium);
  const base = customers.filter((b) => filters.every(([k, v]) => personaOf(k, b) === v) && (!medium || b.medium_row === medium));
  const groups = new Map<string, Row[]>();
  for (const b of base) {
    const band = personaOf(key, b);
    groups.set(band, [...(groups.get(band) ?? []), b]);
  }
  const fixed = fixedBands(key);
  const order = fixed ?? [...groups.keys()].filter((k) => k !== UNKNOWN).sort((a, b) => (groups.get(b)?.length ?? 0) - (groups.get(a)?.length ?? 0)).concat(UNKNOWN);
  const rows = order.map((band) => ({ band, ...withRates(countAll(c.division, groups.get(band) ?? [], c.inPeriod)) }));
  // 絞り込みの選択肢（⚠️ 重視項目と販促媒体は、この事業・期間に出てくる値）
  const choices: Record<string, string[]> = {
    age: fixedBands('age') ?? [], budget: fixedBands('budget') ?? [], income: fixedBands('income') ?? [],
    priority: [...new Set(customers.map((b) => personaOf('priority', b)))].sort((a, b) => (a === UNKNOWN ? 1 : b === UNKNOWN ? -1 : a.localeCompare(b, 'ja'))),
    medium: [...new Set(customers.map((b) => b.medium_row))].sort((a, b) => a.localeCompare(b, 'ja')),
  };
  return ok({ key, label: PERSONA_LABEL[key], rows, total: withRates(countAll(c.division, base, c.inPeriod)), choices });
};
