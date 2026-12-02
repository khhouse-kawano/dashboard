import type { RowDataPacket } from 'mysql2/promise';
import { query } from '../../db/pool';

/**
 * 分析API：不動産企画係（企画係・仲介チーム）の売上・契約・媒介・反響の歩留まり（v2.2.329。GET /api/v1/analysis/realty）。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ Dashboard の画面と同じ数え方にする（式をそのまま写している。**片方だけ直さないこと**）。
 *   売上・契約・媒介・目標 … チームサマリー（frontend/src/components/realty/summary/Summary.tsx の kpi・kpi.ts）
 *   歩留まり・反響KPI     … チームサマリーの歩留まりファネル・売りKPI／買いKPI（Summary.tsx の funnelData・sellKpiSummary・buyKpiSummary）
 *   媒体別・担当者別      … 媒体別KPI（summary/mediaKpi.ts の dskAgg。期間は common/leadFunnel.ts）
 * データ：brokerage_listings（kind = leads 売り反響・buyLeads 買い反響・deals 商談案件・ledger 媒介台帳）と app_state の settings（担当者・目標・反響単価・期首月）。
 *   ⚠️ 消した行（show_dashboard = 0）は数えない（画面の isSoftDeleted と同じ）。
 * ⚠️ 「今日」「今月」は日本時間で決める（画面は端末の時刻）。
 * ─────────────────────────────────────────────
 */

export type Row = Record<string, unknown>;
interface DynamicRow extends RowDataPacket { [key: string]: unknown }

type StaffSetting = { id?: string; abbr?: string; name?: string; budget?: number; monthlyGoal?: number; baikaiTarget?: number };
export type RealtySettings = {
  staff?: StaffSetting[];
  srcCosts?: Record<string, number>;
  portalCosts?: Record<string, number>;
  fiscalStart?: string;
  sources?: unknown;
  buyPortals?: unknown;
};

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
const num = (v: unknown): number => Number(v) || 0;

/** 日本時間の 'YYYY-MM-DD' */
export const todayJst = (now = new Date()): string => {
  const j = new Date(now.getTime() + 9 * 3600_000);
  return `${j.getUTCFullYear()}-${String(j.getUTCMonth() + 1).padStart(2, '0')}-${String(j.getUTCDate()).padStart(2, '0')}`;
};

// ---------------------------------------------------------------------------
// kpi.ts と同じ（関数名の後ろの括弧は kpi.ts の名前）
// ---------------------------------------------------------------------------

/** 期首から12か月（fiscalMonths） */
export const fiscalMonths = (fiscalStart: string | undefined, now = new Date()): string[] => {
  const [y, m] = (fiscalStart && /^\d{4}-\d{2}$/.test(fiscalStart) ? fiscalStart : `${todayJst(now).slice(0, 4)}-01`).split('-').map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const mm = ((m - 1 + i) % 12) + 1;
    const yy = y + Math.floor((m - 1 + i) / 12);
    return `${yy}-${String(mm).padStart(2, '0')}`;
  });
};

const prevMonth = (mk: string): string => {
  const [y, m] = mk.split('-').map(Number);
  if (!y || !m) return mk;
  const d = new Date(Date.UTC(y, m - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

/** 確定とみなす商談のフェーズ（CONFIRMED） */
export const CONFIRMED = ['契約済', '契約予定', '決済完了'];
/** 標準の仲介手数料（stdFee）。800万円以下は30万円、それ超は 3%＋6万円 */
export const stdFee = (price: number): number => (!price || price <= 0 ? 0 : price <= 8_000_000 ? 300_000 : Math.round(price * 0.03 + 60_000));
/** 仲介手数料（dealFee）。手入力のときはその値 */
export const dealFee = (d: Row): number => (num(d.feeManual) ? num(d.fee) : stdFee(num(d.price)));
export const dealReform = (d: Row): number => Math.max(0, Math.round(num(d.reformPrice)));
export const dealReformGp = (d: Row): number => Math.round(num(d.reformGp));
/** 売上計上額＝仲介手数料＋リフォーム粗利（dealSales） */
export const dealSales = (d: Row): number => dealFee(d) + dealReformGp(d);

type Share = { name: string; ratio: number; cnt: number };
/** 主担当と共同担当の按分（dealShares） */
export const dealShares = (d: Row): Share[] => {
  const main = str(d.staff).trim();
  const sub = str(d.subStaff).trim();
  const r = Math.min(100, Math.max(0, num(d.subRatio)));
  if (!sub || r <= 0 || sub === main) return main ? [{ name: main, ratio: 1, cnt: 1 }] : [];
  if (!main) return [{ name: sub, ratio: 1, cnt: 1 }];
  return [{ name: main, ratio: (100 - r) / 100, cnt: 0.5 }, { name: sub, ratio: r / 100, cnt: 0.5 }];
};

export type StaffMonth = Record<string, Record<string, number>>;
/** 担当者 × 契約月（dealSumByStaffMonth）。⚠️ 契約日のない案件・失注は数えない */
export const sumByStaffMonth = (deals: Row[], pick: (d: Row) => number): StaffMonth => {
  const out: StaffMonth = {};
  for (const d of deals) {
    const cd = str(d.contractDate);
    if (!cd || str(d.phase) === '失注') continue;
    const mk = cd.slice(0, 7);
    const v = pick(d);
    for (const sh of dealShares(d)) {
      const row = (out[sh.name] = out[sh.name] ?? {});
      row[mk] = (row[mk] ?? 0) + Math.round(v * sh.ratio);
    }
  }
  return out;
};
/** 契約件数（dealCountByStaffMonth）。⚠️ 共同担当ありは0.5件ずつ */
export const dealCountByStaffMonth = (deals: Row[]): StaffMonth => {
  const out: StaffMonth = {};
  for (const d of deals) {
    const cd = str(d.contractDate);
    if (!cd || str(d.phase) === '失注') continue;
    const mk = cd.slice(0, 7);
    for (const sh of dealShares(d)) {
      const row = (out[sh.name] = out[sh.name] ?? {});
      row[mk] = (row[mk] ?? 0) + sh.cnt;
    }
  }
  return out;
};
/** 設定の担当者を氏名か略称で探す（findStaff）→ 設定の氏名（staffNameOf） */
const staffNameOf = (list: StaffSetting[] | undefined, v: string): string => {
  const k = v.replace(/[\s　]/g, '');
  if (!k) return v;
  return (list ?? []).find((s) => str(s.name).replace(/[\s　]/g, '') === k || (!!s.abbr && s.abbr === k))?.name ?? v;
};
/** 媒介獲得数（ledgerCountBy。契約日の月） */
const ledgerCountByStaffMonth = (ledger: Row[], abbrToName: (ab: string) => string): StaffMonth => {
  const out: StaffMonth = {};
  for (const l of ledger) {
    const cd = str(l.contractDate);
    if (!cd) continue;
    const mk = cd.slice(0, 7);
    const k = abbrToName(str(l.staff));
    const row = (out[k] = out[k] ?? {});
    row[mk] = (row[mk] ?? 0) + 1;
  }
  return out;
};
const sumRow = (row: Record<string, number> | undefined, mks: string[]): number => mks.reduce((a, mk) => a + (row?.[mk] ?? 0), 0);

// ---------------------------------------------------------------------------
// leadFunnel.ts・mediaKpi.ts と同じ
// ---------------------------------------------------------------------------

const recvMonthKey = (l: Row): string => {
  const mk = str(l.receivedDate).slice(0, 7);
  return /^\d{4}-\d{2}$/.test(mk) ? mk : '';
};
const fyStartOf = (mk: string, fiscalStart: string | undefined): string => {
  const fs = Number(str(fiscalStart || '2026-06').slice(5, 7)) || 4;
  const [y, m] = mk.split('-').map(Number);
  return `${m >= fs ? y : y - 1}-${String(fs).padStart(2, '0')}`;
};
const periodHas = (p: string, mk: string, fiscalStart: string | undefined): boolean => {
  if (!mk) return false;
  if (p === 'all') return true;
  if (p.startsWith('m:')) return mk === p.slice(2);
  if (p.startsWith('fy:')) return fyStartOf(mk, fiscalStart) === p.slice(3);
  return false;
};
const LEAD_AFTER_CONNECT = ['通電済', '訪問査定予定', '訪問査定済', '査定書提出', '媒介受託'];
const LEAD_AFTER_APPO = ['訪問査定予定', '訪問査定済', '査定書提出', '媒介受託'];
const LEAD_AFTER_VISIT = ['訪問査定済', '査定書提出', '媒介受託'];
/** アポの日付（原本 raw_data の appt.date） */
const apptDate = (l: Row): string => {
  const raw = l.raw_data;
  if (typeof raw !== 'string' || raw === '') return '';
  try {
    const p: unknown = JSON.parse(raw);
    const a = p !== null && typeof p === 'object' ? (p as { appt?: unknown }).appt : null;
    return a !== null && typeof a === 'object' ? str((a as { date?: unknown }).date) : '';
  } catch {
    return '';
  }
};
type Step = { k: string; label: string; f?: (l: Row) => boolean };
type RateDef = { k: string; label: string; a: string; b: string };
/** 売りKPI・買いKPI の定義（DSK_KIND） */
export const DSK_KIND: Record<'sell' | 'buy', { key: 'source' | 'portal'; keyLabel: string; steps: Step[]; rates: RateDef[] }> = {
  sell: {
    key: 'source', keyLabel: '反響媒体',
    steps: [
      { k: 'leads', label: '売却反響' },
      { k: 'connects', label: '通電', f: (l) => !!l.connectDate || LEAD_AFTER_CONNECT.includes(str(l.phase)) },
      { k: 'appos', label: '通電アポ', f: (l) => !!apptDate(l) || !!l.visitDate || LEAD_AFTER_APPO.includes(str(l.phase)) },
      { k: 'visits', label: '訪問査定', f: (l) => !!l.visitDate || LEAD_AFTER_VISIT.includes(str(l.phase)) },
      { k: 'wins', label: '受託', f: (l) => str(l.phase) === '媒介受託' },
    ],
    rates: [
      { k: 'r1', label: '通電率', a: 'connects', b: 'leads' },
      { k: 'r2', label: 'アポ率', a: 'appos', b: 'connects' },
      { k: 'r3', label: '通電査定率', a: 'visits', b: 'connects' },
      { k: 'r4', label: '査定受託率', a: 'wins', b: 'visits' },
    ],
  },
  buy: {
    key: 'portal', keyLabel: 'ポータル',
    steps: [
      { k: 'leads', label: '買い反響' },
      { k: 'connects', label: '通電', f: (l) => !!l.connectDate || ['通電済', '内見予約', '内見済', '購入申込', '成約'].includes(str(l.phase)) },
      { k: 'appos', label: '内見予約', f: (l) => !!l.viewDate || ['内見予約', '内見済', '購入申込', '成約'].includes(str(l.phase)) },
      { k: 'views', label: '内見', f: (l) => !!l.viewDate || ['内見済', '購入申込', '成約'].includes(str(l.phase)) },
      { k: 'offers', label: '購入申込', f: (l) => ['購入申込', '成約'].includes(str(l.phase)) },
      { k: 'wins', label: '成約', f: (l) => str(l.phase) === '成約' },
    ],
    rates: [
      { k: 'r1', label: '通電率', a: 'connects', b: 'leads' },
      { k: 'r2', label: '内見率', a: 'views', b: 'connects' },
      { k: 'r3', label: '申込率', a: 'offers', b: 'views' },
      { k: 'r4', label: '成約率', a: 'wins', b: 'offers' },
    ],
  },
};
const NOSRC = '（未設定）';
const NOSTAFF = '（未割当）';

/** 媒体別・担当者別の集計（dskAgg の 'src'・'staff'）。p は 'cum'（期首〜tm の累計）・'m:YYYY-MM'・'fy:YYYY-MM'・'all' */
export const dskAgg = (kind: 'sell' | 'buy', rows: Row[], axis: 'src' | 'staff', p: string, tm: string, fs: string | undefined, order: string[], staffNames: string[]) => {
  const K = DSK_KIND[kind];
  const byRow: Record<string, Record<string, number>> = {};
  const fresh = () => Object.fromEntries(K.steps.map((s) => [s.k, 0])) as Record<string, number>;
  const srcOf = (l: Row) => str(l[K.key]) || NOSRC;
  const staffOf = (l: Row) => str(l.staff) || NOSTAFF;
  const rowOf = axis === 'src' ? srcOf : staffOf;
  if (axis !== 'src') staffNames.forEach((n) => { byRow[n] = fresh(); });
  const inP = (mk: string): boolean => (p !== 'cum' ? periodHas(p, mk, fs) : !!mk && mk >= fyStartOf(tm, fs) && mk <= tm);
  for (const l of rows) {
    if (!inP(recvMonthKey(l))) continue;
    const r = rowOf(l);
    const o = (byRow[r] = byRow[r] ?? fresh());
    o.leads++;
    for (const s of K.steps) if (s.f && s.f(l)) o[s.k]++;
  }
  const list = axis === 'src' ? order : staffNames;
  const none = axis === 'src' ? NOSRC : NOSTAFF;
  const rank = (s: string): number => (s === none ? 1e6 : list.indexOf(s) < 0 ? 1e5 : list.indexOf(s));
  const names = Object.keys(byRow).sort((a, b) => rank(a) - rank(b) || byRow[b].leads - byRow[a].leads);
  const total = fresh();
  for (const n of names) for (const s of K.steps) total[s.k] += byRow[n][s.k];
  const withRates = (name: string, c: Record<string, number>) => ({
    name,
    counts: Object.fromEntries(K.steps.map((s) => [s.label, c[s.k]])),
    rates: Object.fromEntries(K.rates.map((r) => [r.label, c[r.b] ? Math.round((c[r.a] / c[r.b]) * 1000) / 10 : null])),
  });
  return { 行の軸: axis === 'src' ? K.keyLabel : '担当者', rows: names.map((n) => withRates(n, byRow[n])), 合計: withRates('合計', total) };
};

/**
 * チームサマリーの売りKPI・買いKPI（MediaKpiCard）と同じ引数で dskAgg を呼ぶ。
 *   並び＝設定の sources（売り）・buyPortals（買い）、担当者＝設定の担当者、対象月＝今期の月を選んだときはその月・通期は今月。
 */
export const realtyMedia = (data: RealtyData, kind: 'sell' | 'buy', axis: 'src' | 'staff', p: string, targetMonth: string | undefined, now = new Date()) => {
  const { settings } = data;
  const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
  const tm = targetMonth ?? todayJst(now).slice(0, 7);
  const staffNames = (settings.staff ?? []).map((x) => str(x.name)).filter(Boolean);
  const order = list(kind === 'sell' ? settings.sources : settings.buyPortals);
  return dskAgg(kind, kind === 'sell' ? data.leads : data.buyLeads, axis, p, tm, settings.fiscalStart, order, staffNames);
};

// ---------------------------------------------------------------------------
// チームサマリー（Summary.tsx の funnelData・kpi・sellKpiSummary・buyKpiSummary）
// ---------------------------------------------------------------------------

/** 画面の countCalls（📞架電だけ。type が無ければ架電・その月にした架電） */
const countCalls = (leads: Row[], month: string): number => leads.reduce((total, lead) => {
  let calls: unknown = lead.callDates;
  if (typeof calls === 'string') { try { calls = JSON.parse(calls); } catch { calls = []; } }
  const list = Array.isArray(calls) ? (calls as Array<{ type?: unknown; date?: unknown }>) : [];
  return total + list.filter((c) => (c?.type ? String(c.type) : 'call') === 'call' && String(c?.date ?? '').slice(0, 7) === month).length;
}, 0);

export interface RealtyData {
  leads: Row[];
  buyLeads: Row[];
  deals: Row[];
  ledger: Row[];
  settings: RealtySettings;
}

const parseSettings = (raw: unknown): RealtySettings => {
  try {
    const parsed: unknown = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as RealtySettings) : {};
  } catch {
    return {};
  }
};

/** brokerage_listings と設定を読む（⚠️ 消した行は除く。画面の isSoftDeleted と同じ） */
export const loadRealty = async (): Promise<RealtyData> => {
  const [rows, state] = await Promise.all([
    query<DynamicRow>("SELECT * FROM brokerage_listings WHERE kind IN ('leads', 'buyLeads', 'deals', 'ledger')"),
    query<DynamicRow>("SELECT `data` FROM app_state WHERE `key` = 'settings' LIMIT 1"),
  ]);
  const live = rows.filter((r) => Number(r.show_dashboard) !== 0);
  return {
    leads: live.filter((r) => r.kind === 'leads'),
    buyLeads: live.filter((r) => r.kind === 'buyLeads'),
    deals: live.filter((r) => r.kind === 'deals'),
    ledger: live.filter((r) => r.kind === 'ledger'),
    settings: parseSettings(state[0]?.data),
  };
};

/**
 * チームサマリーと同じ集計。period は 'fy'（今期の通期。既定）か 'YYYY-MM'（今期の月）。
 * ⚠️ 画面と同じく、月は今期の中だけ（年間予算の進捗は期首から対象月までの累計のため）。今期に無い月は通期にする。
 */
export const realtySummary = (data: RealtyData, period: string, now = new Date()) => {
  const { leads, buyLeads, deals, ledger, settings } = data;
  const fyMonths = fiscalMonths(settings.fiscalStart, now);
  const isFy = period === 'fy' || !fyMonths.includes(period);
  const selectedMonth = isFy ? 'fy' : period;
  const selMonths = isFy ? fyMonths : [selectedMonth];
  const inSel = (d: unknown) => selMonths.includes(str(d).replace(/\//g, '-').slice(0, 7));
  const nowMk = todayJst(now).slice(0, 7);

  // 歩留まりファネル（funnelData）
  const sell = { leads: 0, connects: 0, visits: 0, proposes: 0, wins: 0 };
  const buy = { leads: 0, connects: 0, views: 0, offers: 0, wins: 0 };
  const targetSell = leads.filter((l) => inSel(l.receivedDate));
  sell.leads = targetSell.length;
  targetSell.forEach((l) => {
    const ph = str(l.phase);
    if (l.connectDate || ['通電済', '訪問査定予定', '訪問査定済', '査定書提出', '媒介受託'].includes(ph)) sell.connects++;
    if (l.visitDate || ['訪問査定済', '査定書提出', '媒介受託'].includes(ph)) sell.visits++;
    if (['査定書提出', '媒介受託'].includes(ph)) sell.proposes++;
    if (ph === '媒介受託') sell.wins++;
  });
  const targetBuy = buyLeads.filter((l) => inSel(l.receivedDate));
  buy.leads = targetBuy.length;
  targetBuy.forEach((l) => {
    const ph = str(l.phase);
    if (l.connectDate || ['通電済', '内見予約', '内見済', '購入申込', '成約'].includes(ph)) buy.connects++;
    if (l.viewDate || ['内見済', '購入申込', '成約'].includes(ph)) buy.views++;
    if (['購入申込', '成約'].includes(ph)) buy.offers++;
    if (ph === '成約') buy.wins++;
  });

  // 売りKPI・買いKPI のまとめ（sellKpiSummary・buyKpiSummary）
  const srcCosts = settings.srcCosts || {};
  const portalCosts = settings.portalCosts || {};
  const annualTarget = (settings.staff || []).reduce((s, st) => s + (Number(st.baikaiTarget) || 0), 0);
  const prev = prevMonth(selectedMonth);
  const sellKpi = {
    反響: sell.leads,
    架電: selMonths.reduce((t, mk) => t + countCalls(leads, mk), 0),
    通電: sell.connects,
    訪問査定: sell.visits,
    査定書提出: sell.proposes,
    媒介受託: sell.wins,
    媒介受託の目標: Math.round(annualTarget / 12 * selMonths.length),
    前月比_受託: isFy ? null : sell.wins - leads.filter((l) => str(l.receivedDate).startsWith(prev) && l.phase === '媒介受託').length,
    反響費用_円: targetSell.reduce((s, l) => s + (Number(srcCosts[str(l.source)]) || 0), 0),
  };
  const buyKpi = {
    反響: buy.leads,
    架電: selMonths.reduce((t, mk) => t + countCalls(buyLeads, mk), 0),
    通電: buy.connects,
    内見: buy.views,
    購入申込: buy.offers,
    成約: buy.wins,
    前月比_申込: isFy ? null : buy.offers - buyLeads.filter((l) => str(l.receivedDate).startsWith(prev) && ['購入申込', '成約'].includes(str(l.phase))).length,
    反響費用_円: targetBuy.reduce((s, l) => s + (Number(portalCosts[str(l.portal)]) || 0), 0),
  };

  // 年間予算進捗・月次KPI（kpi）
  const staffSettings = (settings.staff ?? []).filter((st) => st.name);
  const names = staffSettings.map((st) => String(st.name));
  const cumMks = isFy ? fyMonths : fyMonths.slice(0, fyMonths.indexOf(selectedMonth) + 1);
  const salesAll = sumByStaffMonth(deals, dealSales);
  const feeAll = sumByStaffMonth(deals, dealFee);
  const rfAll = sumByStaffMonth(deals, dealReform);
  const rgAll = sumByStaffMonth(deals, dealReformGp);
  const cntAll = dealCountByStaffMonth(deals);
  const bCnt = ledgerCountByStaffMonth(ledger, (ab) => staffNameOf(staffSettings, ab));
  const totalBudget = staffSettings.reduce((a, st) => a + (Number(st.budget) || 0), 0);
  const sumCum = (all: StaffMonth) => names.reduce((a, n) => a + sumRow(all[n], cumMks), 0);
  const cum = sumCum(salesAll);
  const prog = totalBudget ? cum / totalBudget : 0;
  const elapsed = isFy ? Math.max(1, fyMonths.filter((mk) => mk <= nowMk).length) : cumMks.length;
  const staffRows = staffSettings.map((st) => {
    const n = String(st.name);
    const dAll = deals.filter((d) => (d.staff === n || d.subStaff === n) && d.phase !== '失注');
    const dCon = dAll.filter((d) => CONFIRMED.includes(str(d.phase)));
    return {
      担当者: n,
      目標_円: isFy ? Number(st.budget) || 0 : Number(st.monthlyGoal) || 0,
      年間予算_円: Number(st.budget) || 0,
      売上計上額_円: sumRow(salesAll[n], selMonths),
      仲介手数料_円: sumRow(feeAll[n], selMonths),
      リフォーム粗利_円: sumRow(rgAll[n], selMonths),
      リフォーム受注額_円: sumRow(rfAll[n], selMonths),
      商談案件数: dAll.length,
      確定案件数: dCon.length,
      未確定案件数: dAll.length - dCon.length,
      契約件数: sumRow(cntAll[n], selMonths),
      媒介獲得数: sumRow(bCnt[n], selMonths),
      期首からの売上累計_円: sumRow(salesAll[n], cumMks),
    };
  });
  const total = staffRows.reduce((t, r) => ({
    目標_円: t.目標_円 + r.目標_円, 売上計上額_円: t.売上計上額_円 + r.売上計上額_円, 仲介手数料_円: t.仲介手数料_円 + r.仲介手数料_円,
    リフォーム粗利_円: t.リフォーム粗利_円 + r.リフォーム粗利_円, リフォーム受注額_円: t.リフォーム受注額_円 + r.リフォーム受注額_円,
    商談案件数: t.商談案件数 + r.商談案件数, 契約件数: t.契約件数 + r.契約件数, 媒介獲得数: t.媒介獲得数 + r.媒介獲得数, 未確定案件数: t.未確定案件数 + r.未確定案件数,
  }), { 目標_円: 0, 売上計上額_円: 0, 仲介手数料_円: 0, リフォーム粗利_円: 0, リフォーム受注額_円: 0, 商談案件数: 0, 契約件数: 0, 媒介獲得数: 0, 未確定案件数: 0 });

  return {
    期間: isFy ? `今期の通期（${fyMonths[0]}〜${fyMonths[11]}）` : selectedMonth,
    期首月: fyMonths[0],
    歩留まり: {
      売り: { 反響: sell.leads, 通電: sell.connects, 訪問査定: sell.visits, 査定書提出: sell.proposes, 媒介受託: sell.wins },
      買い: { 反響: buy.leads, 通電: buy.connects, 内見: buy.views, 購入申込: buy.offers, 成約: buy.wins },
    },
    売りKPI: sellKpi,
    買いKPI: buyKpi,
    年間予算進捗: {
      年間予算_円: totalBudget,
      期首からの売上累計_円: cum,
      達成率: Math.round(prog * 1000) / 10,
      経過月数: elapsed,
      経過に対する遅れ先行_ポイント: Math.round((prog - elapsed / 12) * 1000) / 10,
      累計の月: `${cumMks[0]}〜${cumMks[cumMks.length - 1]}`,
      期首からの仲介手数料_円: sumCum(feeAll),
      期首からのリフォーム受注額_円: sumCum(rfAll),
      期首からのリフォーム粗利_円: sumCum(rgAll),
    },
    担当者別: staffRows,
    合計: total,
  };
};
