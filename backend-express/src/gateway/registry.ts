import {
  runAmbassadorInsert,
  runAmbassadorList,
  runAmbassadorUpdate,
  runInquiryAmbassadorList,
  runInquiryAmbassadorSync,
  runInquiryAmbassadorUpdate,
} from '../features/ambassador';
import { runAmbassadorInquiry } from '../features/ambassador/inquiry';
import { runAmbassadorKpi } from '../features/ambassador/kpi';
import { canViewStaffContract, runStaffContract, toDepartment } from '../features/staffContract';
import { runIntroductorySummary } from '../features/introductory/summary';
import { runDuplicateSummary } from '../features/duplicateSummary';
import { getGuide, listGuide, saveGuide } from '../features/guide';
import { canManageTracking, listTrackingSites, saveTrackingSite } from '../features/tracking/sites';
import { trackingSiteSummary } from '../features/tracking/summary';
import { trackingDetail } from '../features/tracking/detail';
import { trackingVendorFunnel } from '../features/tracking/vendorFunnel';
import { parsePeriod } from '../features/tracking/period';
import { importMetaAds, isMetaConfigured } from '../features/metaAds/importer';
import { listInquiryTouches } from '../features/tracking/touches';
import { listCustomerPageviews } from '../features/tracking/customerPageviews';
import {
  runAuthAccessTimes,
  runAuthInsert,
  runAuthList,
  runAuthUpdate,
  runStaffEdit,
  runStaffInsert,
  runStaffUpdate,
} from '../features/staffAdmin';
import { runAmbassadorMaster } from '../features/ambassador/master';
import {
  runInquiryIntroductoryList,
  runInquiryIntroductoryPage,
  runInquiryIntroductorySync,
  runInquiryIntroductoryTag,
  runInquiryIntroductoryUpdate,
} from '../features/introductory';
import { runEventReservation } from '../features/event/reservation';
import { runEventCheckin } from '../features/event/checkin';
import { runEventFormList, runEventFormSave } from '../features/eventForm/admin';
import { runEventFormEntry, runEventFormPublic } from '../features/eventForm/public';
import type { CallStatusCategory } from '../features/callStatusList';
import { runCallStatusList, runCallStatusSummary } from '../features/callStatusList';
import { runFamilyInfoShow, runFamilyInfoUpdate } from '../features/familyInfo';
import { runEventSummary, runEventSummaryBudget, runEventSummaryDetail } from '../features/eventSummary';
import {
  runEventBudgetOptions,
  runEventBudgetSave,
  runEventBudgetUpdate,
} from '../features/eventBudget';
import { runList } from '../features/list';
import { runInquiryDup } from '../features/inquiryDup';
import { runShopTrend } from '../features/shopTrend';
import { runCustomerTrend } from '../features/customerTrend';
import { runShop, runShopPeriod } from '../features/shop';
import { runInside, runInsideWeek } from '../features/inside';
import { runQuarterSummary } from '../features/quarterSummary';
import { runMarketingQuadrant } from '../features/marketing/quadrant';
import { runMarketingAdBudget } from '../features/marketing/adBudget';
import { runMenuItems } from '../features/menuItems';
import { runUserState, runUserStateSave } from '../features/userState';
import { runBookmarks, runBookmarkSave } from '../features/bookmarks';
import { runBudgetSimulator } from '../features/budgetSimulator';
import { runDatabase } from '../features/database';
import { runDatabaseList, type DatabaseListParams } from '../features/database/list';
import { runCustomer, runCustomerPeriod } from '../features/customer';
import { runMap } from '../features/map';
import { runMapOptions, runMapPoints } from '../features/map/points';
import type { MapCategory } from '../features/map/queries';
import { runSatbaseImport, runSatbaseList, runSatbaseUpdate } from '../features/satbase';
import { runSatbasePage } from '../features/satbasePage';
import {
  runLandApproachDelete, runLandApproachList, runLandApproachSave, runLandDaily, runLandDailySave, runLandDealDelete, runLandDealGet,
  runLandDealList, runLandDealSave, runLandMaster, runLandMemberSave, runLandReportSave, runLandStaffCandidates,
  runLandVendorDelete, runLandVendorGet, runLandVendorList, runLandVendorSave, type LandResult,
} from '../features/landAcquisition';
import { runLandSummary } from '../features/landAcquisition/analysis';
import { runEstateImport } from '../features/estateDb/import';
import { runEstateImportStatus, runEstateReportError } from '../features/estateDb/status';
import { runEstateCrawlStatus } from '../features/estateDb/crawl';
import { runEstateList, runEstateMapPoints, runEstatePriceHistory } from '../features/estateDb/list';
import { runSchoolDistrictLookup, runSchoolDistrictSearch, runSchoolDistrictShape } from '../features/schoolDistrict/api';
import { runEstatePatrolList, runEstatePatrolSave } from '../features/estateDb/patrol';
import { runLandImport } from '../features/landAcquisition/importLegacy';
import {
  runLandAnalysis, runLandKpiSave, runLandManualSave, runLandOptionSave, runLandReview, runLandReviewSave, runLandSettingSave,
  runLandSettingsData, runLandSourceSave, runLandStockSave, runLandTargetSave, runLandTargets,
} from '../features/landAcquisition/analysis';
import { runGoogleReviewList, runGoogleReviewSave, runGoogleReviewSummary } from '../features/googleReview';
import type { CustomerCategory } from '../features/customer/queries';
import type { DatabaseCategory } from '../features/database/queries';
import {
  runListBlack,
  runListInsert,
  runListShopChange,
  runListStaffChange,
  runListTag,
} from '../features/list/save';
import { runRank, runRankList } from '../features/rank';
import {
  runContractExpectedUpdate,
  runInterviewLogShow,
  runInterviewLogUpdate,
} from '../features/interviewLog';
import {
  runFundingPlanDelete,
  runFundingPlanGet,
  runFundingPlanSave,
} from '../features/fundingPlan';
import { runChangeCompanyAchievement, runCompany, runCompanyYear } from '../features/company';
import { runListEvent, runListEventPage } from '../features/list/event';
import { runHeader } from '../features/header';
import type { InformationCategory } from '../features/information';
import { runInformationInit } from '../features/information';
import type { SaveCategory } from '../features/information/save';
import {
  runInformationCustomerInfo,
  runInformationLog,
  runInformationUpdateCallLog,
  runInformationUpdateInterviewLog,
} from '../features/information/save';
import { runKpiAnalysisGet, runKpiAnalysisList } from '../features/kpi/history';
import { runKpiFilterMaster } from '../features/kpi/master';
import {
  runKSnap,
  runKSnapCustomer,
  runKSnapCustomerUpdate,
  runKSnapEdit,
  runKSnapLoad,
  runKSnapLogin,
  runKSnapPublic,
  runKSnapShow,
} from '../features/ksnap';
import { runMenu } from '../features/menu';
import { runDailyAction } from '../features/dailyAction';
import {
  runCampaignFormDetail,
  runCampaignFormInsert,
  runCampaignFormList,
  runCampaignFormMaster,
  runCampaignFormUpdate,
} from '../features/campaignForm';
import { runCampaignFormEntry, runCampaignFormPublic } from '../features/campaignForm/entry';
import { runKengakuCloudEntry } from '../features/kengakuCloud/entry';
import { runCampaignSummary } from '../features/campaignSummary';
import { runCampaignSummaryCustomers, runCampaignSummaryPage } from '../features/campaignSummaryPage';
import { runDailyReport } from '../features/dailyReport';
import { runLostList } from '../features/lostList';
import { runCompetitor } from '../features/competitor';
import { runCompetitorCardsPage, runCompetitorSummaryPage } from '../features/competitorSummary';
import {
  runTeamSummaryCampaign, runTeamSummaryMedium, runTeamSummaryMonthly, runTeamSummaryOptions, runTeamSummaryPersona, runTeamSummaryStaff,
} from '../features/teamSummary';
import { runTeamSummaryMeta } from '../features/teamSummary/meta';
import { runTeamSummaryMarket } from '../features/teamSummary/market';
import {
  runInquiryUpdateBeforeSurvey,
  runInquiryUpdateDuplicate,
  runInquiryUpdateNewCustomer,
  runInquiryUpdateNote,
  runInquiryUpdateRobo,
  runInquiryUpdateSync,
  runInquiryUpdateSyncError,
} from '../features/inquiryUpdate';
import { runBlacklistEdit, runBlacklistInsert, runBlacklistUpdate } from '../features/blacklist';
import { runCompetitorPdf } from '../features/competitorPdf';
import {
  deleteReport,
  getReport,
  listReports,
  logReportView,
  MAX_HTML_BYTES,
  saveReport,
} from '../features/analysis/report';
import { runMetaAdsBookmark, runMetaAdsList } from '../features/metaAds';
import { runMetaScrape } from '../features/metaAds/scrape';
import { runPropertySuumo } from '../features/property';
import { runPropertyDetail, runPropertyList, runPropertySuumoLatest } from '../features/propertyGet';
import { importPropertyFromPortal } from '../features/propertyPortal';
import { runSuumoPropertyInsert } from '../features/suumoProperty';
import { runShopList } from '../features/shopList';
import { runUpdateLog, runUpdateLogPage } from '../features/updateLog';
import { runCalendarMonth } from '../features/calendarMonth';
import { runCalendarContentsSuggest, runInternalCampaignSave } from '../features/calendarContents';
import { getLatestLoanRates, uploadLoanRates } from '../features/loanRate';
import { listLoanPlanRates, uploadLoanPlanRates } from '../features/loanPlanRate';
import { listSecurityLog } from '../features/securityLog';
import {
  runAccessLogPage, runAuthPage, runSecurityLogPage, runShopPage, runStaffPage, runSyncLogPage,
} from '../features/headerPages';
import { runTableDefinition } from '../features/tableDefinition';
import { listSyncLog, writeSyncLog } from '../features/syncLog';
import { importSuumoKaeruActions } from '../features/suumoKaeru';
import { importKaeruEstate } from '../features/kaeruEstate';
import { BUDGET_TABLE_AUTHORITY, listBudgetTable, uploadBudgetTable } from '../features/budgetTable';
import { CALL_STATUS_AUTHORITY, adminCallStatus, listCallStatusOptions, saveCallStatus, saveInsideStaff } from '../features/callStatusMaster';
import { runBeforeSurveyEntry } from '../features/beforeSurvey/entry';
import { issueFormToken } from '../features/beforeSurvey/guard';
import { runSurveyCustomers, runSurveyLink, runSurveyStaff } from '../features/survey/staff';
import { runSurveyPublicAfter, runSurveyPublicBefore, runSurveyPublicMaster, runSurveyPublicStaff } from '../features/survey/public';
import { runMemberEntry } from '../features/memberEntry/entry';
import { runMemberAddressBackfill } from '../features/memberEntry/addressBackfill';
import { runHousingBazarEntry } from '../features/housingBazar/entry';
import { runKagosumaEntry } from '../features/kagosuma/entry';
import { runTochishinchakuEntry } from '../features/tochishinchaku/entry';
import { runMyhomesEntry } from '../features/myhomes/entry';
import { importOwnersHouseApplication, listOwnersHouseApplications } from '../features/ownersHouse/application';
import { importHomesAssessment } from '../features/realty/homesAssessment';
import { appendAllgritSurvey } from '../features/list/allgritSurvey';
import { runAgeBackfillImport } from '../features/customerAgeImport';
import { runOwnersHouseReservation } from '../features/ownersHouse/reservation';
import { getOwnersHouse, listOwnersHouses } from '../features/ownersHouse/houses';
import { listOwnersHouseAdmin, saveOwnersHouseAdmin } from '../features/ownersHouse/admin';
import { runOwnersHouseAdminPage } from '../features/ownersHouse/adminPage';
import { saveOwnersHouseImage } from '../features/ownersHouse/images';
import { runEstimateEntry } from '../features/estimate/entry';
import {
  AI_ANALYSIS_AUTHORITY,
  deleteAiAnalysis,
  getAiAnalysis,
  listAiAnalysis,
  startAiAnalysis,
} from '../features/aiAnalysis';
import {
  BROKER_SHOPS,
  REALTY_SHOPS,
  runActivityHistory,
  runActivityNotice,
  runActivityRead,
  runBrokerCustomer,
  runBrokerList,
  runBrokerUpdate,
  runPlannerLead,
  runPlannerRecords,
  runPlannerSummary,
  shopForbidden,
} from '../features/realty';
import type { Result as RealtyResult } from '../features/realty';
import { runPlannerCompliance, runPlannerSettings, runPlannerState, runPlannerWeekly } from '../features/realty/state';
import { runImportCheck, runImportFinish, runImportRecords } from '../features/realty/importer';
import { runCallLogs, runCallLogsImport, runCallMark, runCallUndo, runNaviSave, runPracticeLogsImport } from '../features/realty/calls';
import { runLedgerLink } from '../features/realty/ledgerLink';
import { runIeloveCandidates, runIeloveMatchNow } from '../features/realty/ieloveMatch';
import { runBrokerLedgerList } from '../features/realty/ledgerList';
import { runIeloveImport, runIeloveImportStatus } from '../features/realty/ieloveImport';
import { runUsedQueueList, runUsedQueueMark } from '../features/callq/usedQueue';
import { INQUIRY_CATEGORIES, MASTER_CATEGORIES, runPrivacyEraseInquiry, runPrivacyEraseMaster } from '../features/privacy';
import type { AuthenticatedStaff } from '../types/staff';
import { frequentScreens, heartbeat, listAccessLog, openAccess } from '../features/accessLog';
import { createSharedReport, getSharedReport, listSharedReports, revokeSharedReport } from '../features/sharedReport';
import { runAreaLpStats } from '../features/areaLp/stats';
import type { GatewayContext, GatewayEntry, GatewayKey } from './types';
import { gatewayKey } from './types';

/**
 * Express へ移植済みのエンドポイント一覧。
 *
 * ここに登録されたものは Express が処理し、無いものは ① レンタルサーバーの
 * PHP へそのまま転送される（phpFallback.ts）。
 *
 * ⚠️ この方式の要点は「1機能ずつ移せる」こと。
 *   186個すべてを移し終わるまで切り替えを待つ必要がない。
 *   1つ移植 → 差分比較 → 問題なければ登録、を繰り返す。
 *
 * ─────────────────────────────────────────────
 * 登録の書き方
 *
 *   register({
 *     request: 'menu',
 *     summary: 'メニューの件数バッジ',
 *     phpSource: 'backend/src/handlers/menu.php',
 *     auth: 'staff',
 *     handler: async (ctx) => runMenu(),
 *   });
 *
 *   roll / category で分岐するものは、その値ごとに1件ずつ登録する。
 *   ⚠️ 「roll を省略したら全部にマッチ」のようなワイルドカードは用意しない。
 *     どれが移植済みでどれが未移植かが曖昧になり、
 *     未移植のものが誤って Express に流れる事故が起きるため。
 * ─────────────────────────────────────────────
 */

const entries = new Map<GatewayKey, GatewayEntry>();

export interface RegisterInput extends GatewayEntry {
  request: string;
  /** 省略時は空文字（roll を使わないエンドポイント） */
  roll?: string;
  /** 省略時は空文字（category を使わないエンドポイント） */
  category?: string;
}

/** エンドポイントを1件登録する */
export const register = (input: RegisterInput): void => {
  const key = gatewayKey(input.request, input.roll ?? '', input.category ?? '');

  if (entries.has(key)) {
    // 同じキーを二重登録すると、どちらが動いているか分からなくなる
    throw new Error(`ゲートウェイのキーが重複しています: ${key}`);
  }

  entries.set(key, {
    summary: input.summary,
    phpSource: input.phpSource,
    auth: input.auth,
    handler: input.handler,
  });
};

/** 移植済みかどうかを引く。未登録なら undefined（＝PHPへ転送する） */
export const findEntry = (
  request: string,
  roll: string,
  category: string
): GatewayEntry | undefined => entries.get(gatewayKey(request, roll, category));

/** 登録済みの一覧。起動ログと /api/gateway/_routes で使う */
export const listEntries = (): { key: GatewayKey; entry: GatewayEntry }[] =>
  [...entries.entries()]
    .map(([key, entry]) => ({ key, entry }))
    .sort((a, b) => a.key.localeCompare(b.key));

export const entryCount = (): number => entries.size;

// ---------------------------------------------------------------------------
// 移植済みエンドポイントの登録
//
// ⚠️ ここに登録されていないものは PHP へ転送される。
//   移植したら1件ずつ足していく。問題が起きたら該当の register() を
//   コメントアウトして再デプロイすれば、即座に PHP に戻る。
// ---------------------------------------------------------------------------

/**
 * メニューの通知バッジ。
 *
 * ⚠️ auth: 'none' にしている理由
 *   移植元の menu.php は認証を一切行っていない。
 *   'staff' にすると Express 側だけが厳しくなり、
 *   PHP では動いていた状態から挙動が変わる。
 *   認証強化は移行と分けて、全エンドポイントに対して一括で行う。
 *   （GATEWAY_REQUIRE_AUTH で切り替えられるようにしてある）
 */
register({
  request: 'menu',
  summary: 'メニューの通知バッジ用データ（未同期・キャンセル・失注・新着物件）',
  phpSource: 'backend/src/handlers/menu.php',
  auth: 'none',
  handler: async () => runMenu(),
});

/**
 * 注文営業のダッシュボードを開いたときのモーダル（要確認）。
 *
 * ⚠️⚠️ **`auth: 'staff'` にしてある。** ⚠️ menu（'none'）とはここが違う。
 *   ⚠️ 「その人が今日もう確認したか」を `staff.check_daily_action` で見るため、
 *     ⚠️ ⚠️ **誰が見ているかが分からないと判定できない。**
 *   ⚠️ フロント（utils/apiClient.ts）は `Token` ヘッダを必ず付けている。
 *
 * ⚠️⚠️ **roll は 'list'（参照）だけを登録する。**
 *   ⚠️ 「確認しました」の記録（roll: 'check'）は **UPDATE** なので、
 *     ⚠️ ⚠️ **② へ転送しない。① だけで処理する。**
 *     ⚠️ 自動フォールバックがあるため、書き込みを転送すると**二重に走りうる。**
 *   ⚠️ ① の express_proxy.php でも 'daily_action:list' とだけ書いてある。
 */
/**
 * ⚠️⚠️ **`category` ごとに登録すること**（2026-09-28 に気づいて足した）。
 *   ⚠️ 鍵は `request:roll:category` の**完全一致**である（`findEntry` を参照）。
 *   ⚠️ ⚠️ **DailyAction.tsx は `category` を送っている**ため、
 *     ⚠️ `category` 無しの登録だけだと**毎回ここで外れ、502 を返して ① へ落ちていた。**
 *     ⚠️ 画面は ① のフォールバックで動くので、⚠️ **ログを見ないと気づけない。**
 *   ⚠️ 出るのは注文（order）だけだが、⚠️ **`category` 無しも残す**
 *     （⚠️ 比較ツールなど `category` を送らない呼び出しのため）。
 */
/*
 * ⚠️ v2.2.175: 建売（spec）・中古（used）でも出すようになったので登録を足した。
 *   ⚠️ 事業は body.category で決まる（⚠️ category 無しは注文）。
 */
['', 'order', 'spec', 'used'].forEach((category) => {
  register({
    request: 'daily_action',
    roll: 'list',
    category,
    summary: '要確認の顧客（本日要連絡・未同期・来場日未入力）と本日の予定',
    phpSource: 'backend/src/handlers/daily_action.php',
    auth: 'staff',
    handler: async (ctx) => runDailyAction(ctx.staff?.id ?? null, category || 'order'),
  });
});

/** ヘッダーの新着物件バッジ。件数だけを返す */
register({
  request: 'header',
  summary: 'ヘッダーの新着物件バッジ（直近3日の登録件数）',
  phpSource: 'backend/src/handlers/header.php',
  auth: 'none',
  handler: async () => runHeader(),
});

/**
 * 更新履歴と所属店舗。
 *
 * ⚠️ 名前に update が入っているが SELECT のみ。
 *   比較ツールで検証するときは --read-only-verified が必要。
 */
register({
  request: 'update_log',
  summary: '更新履歴と、ログイン中スタッフの所属店舗',
  phpSource: 'backend/src/handlers/update_log.php',
  auth: 'none',
  handler: async (ctx) => {
    // ⚠️ PHP は $data['userName'] ?? '' としている。
    //   未指定でも空文字で検索し、該当なし（shop: false）を返すのが正しい挙動。
    const userName = typeof ctx.body.userName === 'string' ? ctx.body.userName : '';
    return runUpdateLog(userName);
  },
});

// ⚠️ v2.2.326 トップの更新履歴を10件ずつ（GET）。所属はトークンの人から。予備は上の POST の update_log
register({
  request: 'update_log_page',
  summary: '更新履歴を新しい順に少しずつ（offset・limit）と、ログイン中スタッフの所属（最初のページだけ）',
  phpSource: '（新規。PHP版なし。予備は POST の update_log）',
  auth: 'staff',
  handler: async (ctx) => runUpdateLogPage(ctx.body as Record<string, unknown>, ctx.staff?.shop ?? ''),
});

/**
 * 架電状況一覧の初期データ。
 *
 * ⚠️ category ごとに1件ずつ登録する。ワイルドカードは用意していない。
 *   ここに無い category（想定外の値）は ① の PHP へ転送される。
 *   PHP は未知の値も master_data として扱うが、Express が黙って
 *   既定テーブルを返すより、既存の挙動に任せるほうが安全。
 *
 * ⚠️ category 空（未指定）も PHP の既定値に合わせて登録する。
 *   フロント（CallStatusList.tsx）は必ず値を送るが、
 *   PHP が受け付ける形は残しておく。
 */
const callStatusCategories: (CallStatusCategory | '')[] = ['', 'order', 'spec', 'used'];

for (const category of callStatusCategories) {
  register({
    request: 'callStatusList',
    category,
    summary: `架電状況一覧の初期データ（${category === '' ? '既定=注文' : category}）`,
    phpSource: 'backend/src/handlers/callStatusList.php',
    auth: 'none',
    handler: async () => runCallStatusList(category === '' ? undefined : category),
  });
}

/**
 * 架電状況を期間で読む（v2.2.294。GET。header/callStatus/CallStatusList.tsx）。features/callStatusList.ts の runCallStatusSummary。
 *
 * ⚠️ ① に PHP ハンドラは無い（express_proxy.php の転送リストと転送専用リストの両方、db.php の GET_ALLOWED_REQUESTS に入れてある）。
 *   ⚠️ ② に届かないときは、画面が上の callStatusList（POST・① の予備あり）に切り替えて全件を読み、画面で同じ条件で絞る。
 * ⚠️ auth: 'staff'（⚠️ 上の callStatusList は移植元に合わせて 'none' のまま）。
 */
for (const category of ['order', 'spec', 'used'] as CallStatusCategory[]) {
  register({
    request: 'call_status_summary',
    category,
    summary: `架電状況を期間（from / to）で読む（${category}。期間の数字に要る顧客・架電シートだけ。GET）`,
    phpSource: '（新規。PHP版なし）',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runCallStatusSummary(category, ctx.body as Record<string, unknown>);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

/**
 * K-SNAP の顧客詳細（information/KSnap.tsx）。
 *
 * ⚠️ auth: 'none'。移植元の kSnap.php は認証していない。
 *   ⚠️ ただし顧客のパスワードと閲覧履歴を返すエンドポイントである。
 *     認証強化の対象として優先度が高い（GATEWAY_REQUIRE_AUTH の一括適用時に効く）。
 */
register({
  request: 'kSnap',
  summary: 'K-SNAP の顧客1件（パスワード・閲覧ログ・お気に入り）とスナップ写真の全件',
  phpSource: 'backend/src/handlers/kSnap.php',
  auth: 'none',
  handler: async (ctx) => runKSnap(ctx.body.id),
});

// ---------------------------------------------------------------------------
// Instagram 公式アンバサダー管理
//
// ⚠️⚠️ **Express のみで実装している。PHPハンドラは存在しない。**
//
//   ・差分比較（cli/compareBackends）は使えない（比較相手が無い）
//   ・② が落ちるとこの画面だけ動かなくなる（① にフォールバック先が無い）
//   ・⚠️ ② のDBユーザーに INSERT / UPDATE 権限が必要
//
// ⚠️ PHPハンドラが無いおかげで、**書き込み系を ① の転送許可リストに入れても安全**。
//   ① が自動フォールバックしても実行するPHPが無く、404 になるだけで
//   二重実行にならない。
//   （PHPハンドラがある request では二重実行になるため入れてはいけない）
//
// ⚠️ auth: 'staff'。新規の機能なので最初から認証を要求する。
//   移植ではないため「PHPが認証していない」という制約が無い。
// ---------------------------------------------------------------------------

register({
  request: 'ambassador_list',
  summary: 'アンバサダー台帳の一覧（反響数・未同期数を集計して付与）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runAmbassadorList();
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 台帳のKPI（紹介した顧客の歩留まり）。
 *
 * ⚠️⚠️ **`ambassador_list` とは別の request にしてある。**
 *   ⚠️ 台帳は1セル保存のたびに一覧を引き直すため、
 *     ⚠️ ⚠️ **同じ口にすると保存のたびに3テーブルを舐めることになる。**
 *
 * ⚠️ 集計はせず行を返すだけ。⚠️ **モーダルの一覧にも同じ行を使う。**
 */
register({
  request: 'ambassador_kpi',
  summary: 'アンバサダーが紹介した顧客の行（歩留まりの集計は画面側）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runAmbassadorKpi();
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'ambassador_list',
  roll: 'insert',
  summary: '【書き込み】アンバサダーの新規追加。採番した no を返す',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runAmbassadorInsert(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'ambassador_list',
  roll: 'update',
  summary: '【書き込み】アンバサダーの更新。送られた列だけを更新する',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runAmbassadorUpdate(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 反響画面の店舗・担当営業マスタ。
 *
 * ⚠️ **アンバサダー専用ではない。** 紹介キャンペーン反響一覧も同じものを使う。
 *   request 名が `ambassador_master` なのは先にアンバサダーで作った経緯による。
 *   **条件を変えると3画面（台帳・アンバサダー反響・紹介反響）すべてに効く。**
 *
 * ⚠️ 2026-09-06 に店舗の条件を report_flag = 1 → show_flag = 1 へ変更した。
 *   選択肢が5件減り14件増える。詳細は features/ambassador/master.ts を参照。
 */
register({
  request: 'ambassador_master',
  summary: '反響画面の店舗（show_flag=1・division付き）と営業職（category=1）のマスタ',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runAmbassadorMaster();
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'inquiry_ambassador',
  summary: 'アンバサダー経由の反響一覧（台帳の氏名・アカウントを添える）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runInquiryAmbassadorList();
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 反響の担当店舗・担当営業を割り当てる。
 *
 * ⚠️ 更新できるのは shop / staff だけ。氏名や連絡先は顧客本人の入力であり、
 *   社内で書き換えると原本が失われる。
 * ⚠️ 同期済みの行は拒否される（features/ambassador/index.ts）。
 */
register({
  request: 'inquiry_ambassador',
  roll: 'update',
  summary: '【書き込み】反響の担当店舗・担当営業・事業区分を更新する（同期前のみ）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runInquiryAmbassadorUpdate(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 反響を顧客として取り込む。
 *
 * ⚠️ 同期先は事業区分で変わる（master_data / master_data_kaeru / master_data_resale）。
 *   分岐は features/inquirySync.ts にある。
 *
 * トランザクションで囲んでおり、既に sync = 1 の行は拒否する。
 * 連打や古い画面からのリクエストで顧客が二重に作られないようにするため。
 */
register({
  request: 'inquiry_ambassador',
  roll: 'sync',
  summary: '【書き込み】反響を顧客テーブル（事業区分で決まる）へ取り込み、sync を 1 にする',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runInquiryAmbassadorSync(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 公開フォームからの反響受付。
 *
 * ⚠️⚠️ **このシステムで唯一の「認証なしの書き込み口」である。**
 *
 *   反響元: https://kh-house.jp/ambassador/?id=<ambassador_list.no>
 *   ブラウザからも curl からも、社外の誰でも叩ける。
 *
 * ⚠️ auth: 'none' は**意図的**である。フォームの利用者は顧客であり、
 *   スタッフのトークンを持たない。'staff' にすると反響が1件も届かなくなる。
 *
 * ⚠️ GATEWAY_REQUIRE_AUTH=true（'none' にも認証を要求する一括強化モード）を
 *   有効にすると、**このエンドポイントも 401 になり反響が止まる。**
 *   有効化するときは、ここを例外にする仕組みを先に入れること。
 *
 * ⚠️ 防御は3段。どれか1つでも外すと穴になる。
 *     1. middlewares/publicFormRateLimit.ts … IP単位の流量制限
 *     2. features/ambassador/inquiry.ts     … 全項目の検証・長さ制限
 *     3. CORS（app.ts）                      … kh-house.jp のみ許可
 *   ⚠️ ただし CORS はブラウザの仕組みであり、curl には効かない。
 *     防御として数えてはいけない。
 *
 * ⚠️ kh-house.jp は ② から見て別オリジン。本番の CORS_ORIGINS に
 *   https://kh-house.jp を追加しないとブラウザから送信できない。
 */
register({
  request: 'ambassador_inquiry',
  summary: '【書き込み・認証なし】公開フォーム（kh-house.jp）からの反響受付',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runAmbassadorInquiry(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// お友達紹介キャンペーン
//
// ⚠️⚠️ **反響の受付だけは ① の PHP にある。**
//   受付:   request 'introductory'        → backend/src/handlers/introductory.php
//   画面:   request 'inquiry_introductory' → ここ（Express のみ）
//
//   受付を ① に置いているのは、GAS からの経路に ② を挟むと
//   ② が落ちている間の反響が失われるため（GAS は再送しない）。
//   ⚠️ request 名が似ているので取り違えないこと。
//
// ⚠️ 店舗・担当営業のマスタは `ambassador_master` を共用している。
//   専用のものは作っていない（条件が同じため）。
// ---------------------------------------------------------------------------

// ⚠️ v2.2.349 反響一覧の1ページ（GET・30件ずつ・期間／未同期・店舗・検索で絞る）。① の express_proxy.php の2つのリストと db.php の GET_ALLOWED_REQUESTS に入れてある
register({
  request: 'inquiry_introductory_page',
  summary: 'お友達紹介キャンペーンの反響一覧（1ページ分。from・to・filter・shop・keyword・offset・limit。GET）',
  phpSource: '（新規。PHP版なし。予備は POST の inquiry_introductory の全件）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runInquiryIntroductoryPage(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'inquiry_introductory',
  summary: 'お友達紹介キャンペーンの反響一覧',
  phpSource: '(Express のみ。受付の introductory.php とは別物)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runInquiryIntroductoryList();
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 反響の担当店舗・担当営業・事業区分を割り当てる。
 *
 * ⚠️ 更新できるのは shop / staff / division だけ。紹介者名や連絡先は
 *   メール本文から取り込んだ原本であり、社内で書き換えると原本が失われる。
 * ⚠️ 同期済みの行は拒否される（features/introductory/index.ts）。
 */
register({
  request: 'inquiry_introductory',
  roll: 'update',
  summary: '【書き込み】紹介反響の担当店舗・担当営業・事業区分を更新する（同期前のみ）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runInquiryIntroductoryUpdate(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 反響を顧客として取り込む。
 *
 * ⚠️ 同期先は事業区分で変わる（master_data / master_data_kaeru / master_data_resale）。
 * ⚠️ 顧客として作るのは**お友達（紹介された人）**であり、紹介者ではない。
 */
/**
 * イベント来場予約の公開受付。
 *
 * ⚠️⚠️ **認証なしの書き込み口**（ambassador_inquiry に次いで2つ目）。
 *
 *   予約元: https://kh-house.jp/festa/ （おうちづくりフェスタ2026 のLP）
 *   ブラウザからも curl からも、社外の誰でも叩ける。
 *
 * ⚠️ auth: 'none' は**意図的**である。予約するのは来場者であり、
 *   スタッフのトークンを持たない。'staff' にすると予約が1件も入らなくなる。
 *
 * ⚠️ GATEWAY_REQUIRE_AUTH=true（'none' にも認証を要求する一括強化モード）を
 *   有効にすると、**このエンドポイントも 401 になり予約が止まる。**
 *   ambassador_inquiry と同じ扱いで例外にすること。
 *
 * ⚠️ 保存先の event_db は既存イベントと共用。`title` はサーバー側の固定値であり、
 *   リクエストからは受け取らない（features/event/reservation.ts）。
 *
 * ⚠️ 流量制限は middlewares/publicFormRateLimit.ts の GUARDED_REQUESTS で行う。
 *   ここに登録しただけでは制限が掛からない。
 */
register({
  request: 'event_reservation',
  summary: '【書き込み・認証なし】おうちづくりフェスタ2026 のLPからの来場予約受付',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runEventReservation(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// v2.2.298 イベントの予約フォーム（集客イベント → フォーム作成。features/eventForm/）
//
// ⚠️ event_form … 社内の画面（auth staff・反響一覧を開けるスタッフ全員）。① の express_proxy.php の2つのリストに入れてある。
// ⚠️ event_form_public / event_form_entry … 公開フォーム（https://khg-marketing.info/form/<番号>/）から ② へ直接届く。認証なし。
//   ⚠️ event_form_entry は publicFormRateLimit の GUARDED_REQUESTS に入れてある（ここに登録しただけでは制限が掛からない）。
//   ⚠️ 本文に category を入れないこと（鍵がずれて ① へ転送される）。
// ---------------------------------------------------------------------------
register({
  request: 'event_form',
  roll: 'list',
  summary: 'イベントの予約フォームの一覧・入力欄の定義・選べるイベント名',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runEventFormList();
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'event_form',
  roll: 'save',
  summary: '【書き込み】イベントの予約フォームの作成・更新（番号は自動）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runEventFormSave(ctx.body, ctx.staff);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'event_form_public',
  summary: '【認証なし】イベントの予約フォームの設定（通知先は返さない）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runEventFormPublic(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'event_form_entry',
  summary: '【書き込み・認証なし】イベントの予約フォームからの申し込み（event_db）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runEventFormEntry(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * イベント当日の受付（チェックイン・退場）。
 *
 * ⚠️⚠️ **認証なしの書き込み口**（3つ目）。しかも来場者の氏名を返す。
 *
 *   スタッフがスマホの標準カメラで来場者のQRを読むと
 *   https://kh-house.jp/festa/reservation/?id=... が開き、その画面から叩かれる。
 *   ダッシュボードからは使わない（スマホではヘッダーが表示されないため）。
 *
 * ⚠️ auth: 'none' だが**無防備ではない。** 合い言葉（EVENT_CHECKIN_PASSCODE）を
 *   検証するまで氏名を返さない。実装は features/event/checkin.ts。
 *
 * ⚠️ **合い言葉が未設定なら全て拒否される。** 素通しにはしていない。
 *   ② の .env.prod に設定しないと当日の受付ができない。
 *
 * ⚠️ 流量制限は失敗回数のみを数える専用の設定を使う
 *   （middlewares/publicFormRateLimit.ts）。フォームと同じ制限にすると
 *   1台のスマホで連続して受付したときに止まる。
 *
 * ⚠️⚠️ **roll ごとに1件ずつ登録すること。** ゲートウェイは request + roll の
 *   完全一致で引くため、登録の無い roll は「未移植」として ① へ転送されてしまう
 *   （① には対応するPHPが無いので 404 になり、当日の受付が動かない）。
 */
const eventCheckinHandler = async (
  ctx: { body: Record<string, unknown>; res: { status: (code: number) => unknown } }
): Promise<unknown> => {
  const result = await runEventCheckin(ctx.body);
  if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
  return result.body;
};

// roll 省略（＝照会）。⚠️ 記録はしない
register({
  request: 'event_checkin',
  summary: '【合い言葉】イベント受付：予約内容の照会（記録しない）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'none',
  handler: eventCheckinHandler,
});

register({
  request: 'event_checkin',
  roll: 'lookup',
  summary: '【合い言葉】イベント受付：予約内容の照会（記録しない）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'none',
  handler: eventCheckinHandler,
});

register({
  request: 'event_checkin',
  roll: 'checkin',
  summary: '【書き込み・合い言葉】イベント受付：来場時刻を記録する',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'none',
  handler: eventCheckinHandler,
});

register({
  request: 'event_checkin',
  roll: 'checkout',
  summary: '【書き込み・合い言葉】イベント受付：退場時刻を記録する',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'none',
  handler: eventCheckinHandler,
});

register({
  request: 'inquiry_introductory',
  roll: 'sync',
  summary: '【書き込み】紹介反響のお友達を顧客テーブルへ取り込み、sync を 1 にする',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runInquiryIntroductorySync(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 反響に「重複」「ブラックリスト」の判定を付け外しする。
 *
 * ⚠️⚠️ **顧客は作らない。** sync を 1 にして未同期の一覧から外すだけ。
 *   `master_data_id` は NULL のままで、そこが本当の同期済みとの違いである。
 *
 * ⚠️ 顧客が作られた行（master_data_id あり）は拒否する。
 *   タグを外すと sync が 0 に戻り、次の同期で顧客が二重に作られるため。
 *
 * ⚠️ 列の追加は backend/scripts/sql/2026-09-11_inquiry_introductory_skip_tags.sql。
 *   **先に実行すること。** 無いと UPDATE が落ちる。
 */
register({
  request: 'inquiry_introductory',
  roll: 'tag',
  summary: '【書き込み】紹介反響に重複・ブラックリストの判定を付け外しする（顧客は作らない）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runInquiryIntroductoryTag(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 紹介キャンペーンサマリー（v2.2.192）。
 *
 * ⚠️⚠️ **お友達紹介の受付表（inquiry_introductory）ではなく、3つの顧客台帳の「紹介」を集計する。**
 *   ⚠️ 中身は features/introductory/summary.ts。
 * ⚠️ 期間は `YYYY-MM`（反響取得日）。店舗は親店舗（併売店は親店舗として数える）。⚠️ 空はすべて「絞らない」。
 */
/**
 * 重複反響サマリー（v2.2.193）。
 *
 * ⚠️⚠️ **status＝重複 ではなく、連絡先が他ブランドの顧客と一致する反響を数える。**
 *   ⚠️ 中身は features/duplicateSummary.ts。⚠️ 期間は `YYYY-MM`（反響取得日）、エリアは都道府県。空は「絞らない」。
 */
register({
  request: 'duplicate_summary',
  summary: 'ブランドごとの他ブランドとの重複反響と、相手ブランドでの来場・次アポ・契約',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const text = (key: string) => (typeof ctx.body[key] === 'string' ? (ctx.body[key] as string).trim() : '');
    const result = await runDuplicateSummary({ start: text('startMonth'), end: text('endMonth'), area: text('area') });
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 業務ガイド（v2.2.194）。⚠️ 中身は features/guide.ts。
 *
 * ⚠️⚠️ **① に PHP ハンドラは無い。** ⚠️ express_proxy.php の転送リストと転送専用リストの両方に入れてある。
 * ⚠️⚠️ **guide_save は `auth: 'staff'` で受け、編集権限（Master / BrandAdmin）は saveGuide の中で見る。**
 *   ⚠️ `auth: 'master'` にすると BrandAdmin が保存できなくなる。
 */
register({
  request: 'guide_list',
  summary: '業務ガイドの記事一覧（本文なし）と、編集できるか',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await listGuide(ctx.staff);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'guide_article',
  summary: '業務ガイドの記事1本',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await getGuide(ctx.staff, ctx.body.id);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'guide_save',
  summary: '【書き込み】業務ガイドの記事を作る・直す（Master / BrandAdmin のみ。直前の内容を履歴に残す）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const { id, title, division, section, summary, body, sort, published } = ctx.body;
    const result = await saveGuide(ctx.staff, { id, title, division, section, summary, body, sort, published });
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 広告流入トラッキング（v2.2.199）。⚠️ 中身は features/tracking/。
 *
 * ⚠️⚠️ **① に PHP ハンドラは無い。** ⚠️ express_proxy.php の転送リストと転送専用リストの両方に入れてある。
 * ⚠️ サイトの一覧・登録は Master / BrandAdmin（⚠️ `auth: 'master'` だと BrandAdmin が入れないので sites.ts で判定）。
 * ⚠️ 公開の口（tracker.js・POST /api/track/touch）はゲートウェイではない（features/tracking/publicRouter.ts）。
 */
register({
  request: 'tracking_site_list',
  summary: '広告流入トラッキングのサイト一覧（期間の着地数・CV つき。v2.2.287 から画面は GET で startDate / endDate を送る。Master / BrandAdmin のみ）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await listTrackingSites(ctx.staff, parsePeriod(ctx.body.startDate, ctx.body.endDate));
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'tracking_site_save',
  summary: '【書き込み】広告流入トラッキングのサイトを登録・更新・無効化（Master / BrandAdmin のみ）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const { id, name, brand, origins, active, memo, cv_pages: cvPages } = ctx.body;
    const result = await saveTrackingSite(ctx.staff, { id, name, brand, origins, active, memo, cvPages });
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'tracking_site_summary',
  summary: 'トラッキング設定のサイト1つのサマリー（期間の着地ページ別・流入元別の訪問数とCV。v2.2.287 から GET で startDate / endDate。Master / BrandAdmin のみ）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await trackingSiteSummary(ctx.staff, ctx.body.site_id, parsePeriod(ctx.body.startDate, ctx.body.endDate));
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'tracking_vendor_funnel',
  summary: 'アクセス解析の業者別の歩留まり（サイト1つ・業者1つ。2026-10-22 以降の Google リスティング広告（_pt2 を含めば Bander、それ以外は PURE GROWTH）から来た顧客の店舗別の反響・来場・次アポ・契約。v2.2.287 完了ページを登録したサイトは CV から数え、期間は GET の startDate / endDate。Master / BrandAdmin のみ）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await trackingVendorFunnel(ctx.staff, ctx.body.site_id, ctx.body.vendor, parsePeriod(ctx.body.startDate, ctx.body.endDate));
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'tracking_detail',
  summary: 'アクセス解析の詳細（サイト1つの着地ページ1つ／流入元1つ。期間（v2.2.287 GET の startDate / endDate）の日別・時間帯・端末・広告別・CV。Meta 広告の数字つき。Master / BrandAdmin のみ）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await trackingDetail(ctx.staff, { siteId: ctx.body.site_id, axis: ctx.body.axis, key: ctx.body.key }, parsePeriod(ctx.body.startDate, ctx.body.endDate));
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * Meta 広告（自社）の取り込みを今すぐ始める（v2.2.203）。
 * ⚠️ 取り込みは数分かかる（2026-10-21 ローカルで約4分半）。⚠️ 待たずに「始めた」と返し、画面は最後の取り込み日時で終わりを見る。
 * ⚠️ 自動の取り込み（features/metaAds/scheduler.ts）と重なっても、2つ同時には動かない（importer.ts）。
 */
register({
  request: 'meta_ads_import',
  summary: '【書き込み】Meta 広告（自社）の一覧と日別の数字の取り込みを始める（Master / BrandAdmin のみ。待たずに返す）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    if (!canManageTracking(ctx.staff)) {
      ctx.res.status(403);
      return { status: 'error', message: 'この画面は管理者だけが使えます。' };
    }
    if (!isMetaConfigured()) {
      ctx.res.status(400);
      return { status: 'error', message: 'Meta 広告のトークンが設定されていません。管理者に連絡してください。' };
    }
    void importMetaAds().catch(() => undefined);
    return { status: 'ok', started: true };
  },
});

register({
  request: 'tracking_touches',
  summary: '反響1件に結びつく広告流入の着地履歴（landing_params の khg_vid → クリックIDの順で探す）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await listInquiryTouches(ctx.body.inquiry_id);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'customer_pageviews',
  summary: '顧客1人の HP閲覧履歴（顧客の landing_params の khg_vid → tracking_pageviews。division: order（既定）／spec）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await listCustomerPageviews(ctx.body.id, ctx.body.division);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'introductory_summary',
  summary: '紹介（注文・建売・中古）の紹介元・事業部・ブランド・エリア別の歩留まり',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const text = (key: string) => (typeof ctx.body[key] === 'string' ? (ctx.body[key] as string).trim() : '');
    const result = await runIntroductorySummary({
      startMonth: text('startMonth'),
      endMonth: text('endMonth'),
      shop: text('shop'),
      area: text('area'),
      // ⚠️ v2.2.220。⚠️ 名前は `source`（`category` にすると ② の振り分けのキーに入り、未登録扱いになる）
      source: text('source'),
    });
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// K-SNAP（スナップ写真）
//
// ⚠️⚠️ 顧客向け（公開）とスタッフ向けが混在している。
//   認証を一括で強化するとき、**顧客向けを除外しないと公開ギャラリーが止まる**
//   （顧客はスタッフのトークンを持たない）。下の各コメントで区分を明記している。
//
// ⚠️ k-snap_update（画像アップロード）は登録していない。
//   画像の保存先が ① のファイルシステムであり、② から書き込めないため。
// ---------------------------------------------------------------------------

/** 顧客向け（公開）。⚠️ 認証を要求してはいけない */
register({
  request: 'k-snap_login',
  summary: '【公開】ギャラリーのログイン。パスワードから顧客IDを引く',
  phpSource: 'backend/src/handlers/k-snap_login.php',
  auth: 'none',
  handler: async (ctx) => runKSnapLogin(ctx.body.pass),
});

/** 顧客向け（公開）。⚠️ 認証を要求してはいけない */
register({
  request: 'k-snap',
  summary: '【公開】ギャラリー向けスナップ一覧（show_snap = 1・owner は暗号化）',
  phpSource: 'backend/src/handlers/k-snap.php',
  auth: 'none',
  handler: async () => runKSnapPublic(),
});

/** 顧客向け（公開）。⚠️ 認証を要求してはいけない */
register({
  request: 'k-snap_customer',
  summary: '【公開】ギャラリー用の顧客1件',
  phpSource: 'backend/src/handlers/k-snap_customer.php',
  auth: 'none',
  handler: async (ctx) => runKSnapCustomer(ctx.body.id),
});

/**
 * 顧客向け（公開）。⚠️ 認証を要求してはいけない。
 *
 * ⚠️⚠️ **書き込み系。① の expressProxyRequests() に追加してはいけない。**
 *   自動フォールバックで二重実行される。
 *   ここに登録しているのは、将来フロントを ② へ直接向けたときのため。
 */
register({
  request: 'k-snap_customer_update',
  summary: '【公開・書き込み】顧客の閲覧ログ・お気に入り・タグの記録',
  phpSource: 'backend/src/handlers/k-snap_customer_update.php',
  auth: 'none',
  handler: async (ctx) => {
    await runKSnapCustomerUpdate(ctx.body);
    // ⚠️ 移植元は何も出力しない。空文字を返して形を揃える
    ctx.res.type('application/json').send('');
    return undefined;
  },
});

/**
 * スタッフ向け。
 *
 * ⚠️ auth: 'none' にしているのは、移植元の k-snap_edit.php が
 *   認証していないため（PHPと挙動を揃える）。本来は認証すべき対象であり、
 *   一括強化の際は 'staff' に上げること。
 */
register({
  request: 'k-snap_edit',
  summary: '【スタッフ】スナップ一覧（全件・owner は平文）',
  phpSource: 'backend/src/handlers/k-snap_edit.php',
  auth: 'none',
  handler: async () => runKSnapEdit(),
});

/** スタッフ向け。⚠️ 上記と同じ理由で 'none'。一括強化の対象 */
register({
  request: 'k-snap_load',
  summary: '【スタッフ】編集画面の初期データ（スナップ1件＋オーナー名一覧）',
  phpSource: 'backend/src/handlers/k-snap_load.php',
  auth: 'none',
  handler: async (ctx) => runKSnapLoad(ctx.body.id),
});

/**
 * スタッフ向け。
 *
 * ⚠️⚠️ **書き込み系。① の expressProxyRequests() に追加してはいけない。**
 */
register({
  request: 'k-snap_show',
  summary: '【スタッフ・書き込み】写真の公開/非公開、営業名表示の切り替え',
  phpSource: 'backend/src/handlers/k-snap_show.php',
  auth: 'none',
  handler: async (ctx) => runKSnapShow(ctx.body),
});

/**
 * 店舗マスタ。
 *
 * ⚠️ auth: 'none'。移植元が認証していないため。
 *   ⚠️ ただし公開ギャラリー（顧客向け）も使っている。
 *     認証を一括強化するときに 'staff' へ上げると**公開ギャラリーが止まる**。
 *
 * ⚠️ 配列そのものを返す。`{ status, ... }` で包むと呼び出し側3箇所が壊れる。
 */
register({
  request: 'shop_list',
  summary: '店舗マスタ（show_flag = 1 のブランド・課・エリア・事業区分）',
  phpSource: 'backend/src/handlers/shop_list.php',
  auth: 'none',
  handler: async () => runShopList(),
});

/**
 * SUUMO の掲載順位（SuumoPropertySummary.tsx）。
 *
 * ⚠️ roll = 'suumo' だけを登録する。'list' / 'detail' は未移植なので
 *   ① へ転送される。ワイルドカードを作らない方針どおり。
 *
 * ⚠️ auth: 'none' にしている。移植元の property.php は認証していない。
 */
register({
  request: 'property',
  roll: 'suumo',
  summary: 'SUUMO の掲載順位データ（全期間）',
  phpSource: 'backend/src/handlers/propertyAction/property_suumo.php',
  auth: 'none',
  handler: async () => runPropertySuumo(),
});

// ---------------------------------------------------------------------------
// v2.2.301 物件DB・詳細・SUUMO物件サマリーを GET で読む（features/propertyGet.ts）。
// ⚠️ ① に PHP ハンドラは無い（② だけ）。① の db.php の GET_ALLOWED_REQUESTS と express_proxy.php の2つのリストに入れてある。
// ⚠️ ① の GET は roll 付きを受けないので、名前に roll を入れない。
// ⚠️ ② に届かないときは、画面が今までの property（POST・① の予備）に切り替える。
// ---------------------------------------------------------------------------
const propertyHandler = (run: (body: Record<string, unknown>) => Promise<{ httpStatus: number; body: unknown }>) =>
  async (ctx: { body: Record<string, unknown>; res: { status: (code: number) => unknown } }) => {
    const result = await run(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  };

/**
 * v2.2.301 物件DB をポータルのデータで補う（features/propertyPortal.ts）。
 * ⚠️ sync の summary の処理が ② へ直接送る（① を通さない。① の express_proxy.php にも入れない）。ログイン無し・合い言葉（SYNC_LOG_SECRET）。
 *   ⚠️ 合い言葉の総当たりは publicFormRateLimit.ts の syncLogLimiter（失敗だけを数える）。
 * ⚠️ 物件DB にある物件は空の列だけ埋め、無い物件はアカウントの店舗で作る（2026-11-25 の決定）。
 */
register({
  request: 'property_db_portal',
  summary: '【書き込み・合い言葉】物件DB をポータル（SUUMO・HOME\'S・at home）の書き出しで補う（空の列だけ・無い物件は作る）',
  phpSource: '（新規。PHP版なし）',
  auth: 'none',
  handler: async (ctx) => {
    const result = await importPropertyFromPortal(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ⚠️ 本文の category はゲートウェイの鍵に入る（request:roll:category の完全一致）。⚠️ 事業ごとに登録する（無しも）。
//   ⚠️ property_list は category で返す物件が変わる（spec・realty 以外は空）。detail・suumo_latest は category を見ないが、送られても当たるように登録する。
['', 'order', 'spec', 'used', 'realty'].forEach((category) => {
  register({
    request: 'property_list',
    category,
    summary: `物件DB の一覧（${category || '事業なし'}。事業の店舗の物件・その物件のポータル3つ・問い合わせ物件名のある顧客）`,
    phpSource: '(Express のみ。予備は backend/src/handlers/propertyAction/property_list.php)',
    auth: 'staff',
    handler: propertyHandler(runPropertyList),
  });

  register({
    request: 'property_detail',
    category,
    summary: '物件の詳細（物件・ポータル3つ・その物件に問い合わせた顧客）',
    phpSource: '(Express のみ。予備は backend/src/handlers/propertyAction/property_detail.php)',
    auth: 'staff',
    handler: propertyHandler(runPropertyDetail),
  });

  register({
    request: 'property_suumo_latest',
    category,
    summary: 'SUUMO物件サマリー（選んだ取得日・省略は最新の日の行と、前回の順位用の行・取得日の一覧）',
    phpSource: '(Express のみ。予備は backend/src/handlers/propertyAction/property_suumo.php)',
    auth: 'staff',
    handler: propertyHandler(runPropertySuumoLatest),
  });

  /**
   * v2.2.301 テーブル定義書（features/tableDefinition.ts。システム管理 → テーブル定義書）。閲覧のみ。
   * ⚠️ v2.2.302 から Master のうち TABLE_DEFINITION_STAFF_ID のスタッフだけ（それ以外の Master は runTableDefinition が 403）。
   * ⚠️ ① に PHP ハンドラは無い（② だけ）。① の db.php の GET_ALLOWED_REQUESTS と express_proxy.php の2つのリストに入れてある。
   * ⚠️ 画面は category を送らないが、ログインの事業が付いても当たるように事業ごとに登録する。
   */
  register({
    request: 'table_definition',
    category,
    summary: 'テーブル定義書（table なし＝一覧と列の説明・table あり＝その表の列。型は実物から）',
    phpSource: '（新規。PHP版なし）',
    auth: 'master',
    handler: async (ctx) => {
      const result = await runTableDefinition(ctx.body, ctx.staff);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
});

// ---------------------------------------------------------------------------
// SUUMO 掲載順位の収集（書き込み）。2026-09-24 移植。
//
// ⚠️⚠️ **呼び出し元は画面ではない。**
//   `C:\Users\shinji-kawano\extensions\meta_scraper\suumo_scraper.ts`
//   （playwright）を **オーナーが週1回ローカルで実行**する。
//   ⚠️ 送信先は ① のゲートウェイのままで、① が ② へ転送する。
//     スクレイパーは改造していないので、再配布は不要。
//
// ⚠️⚠️ **`suumo_property` には UNIQUE キーが無い。**
//   ⚠️ 二重実行で同じ物件が2行できるため、① では
//     `expressProxyExclusive()`（フォールバック禁止）に登録している。
//   ⚠️ **`expressProxyRequests()` へ移してはいけない。**
//
// ⚠️ auth: 'none'。⚠️⚠️ **スクレイパーは Token を送らない**（Content-Type のみ）。
//   ⚠️ 'staff' にすると収集が全件 401 で止まる。
//   ⚠️ google_review:save と同じ状態であり、認証強化は
//     GATEWAY_REQUIRE_AUTH の一括適用で行う。
//
// ⚠️ 読み出し側は上の property::suumo。同じテーブルだがファイルが別。
// ---------------------------------------------------------------------------

register({
  request: 'suumo_property',
  summary: '【書き込み・フォールバック禁止】SUUMO掲載順位の収集結果を1件保存する',
  phpSource: 'backend/src/handlers/suumo_property.php',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runSuumoPropertyInsert(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// KPI分析（ClaudeAnalysis.tsx）— 参照系のみ
//
// ⚠️ v2.2.217 から Master・BrandAdmin・Manager が見られる（AI_ANALYSIS_AUTHORITY）。
//   auth: 'staff' で本人を特定したうえで、権限を手で確かめる（① は requireAuthority）。
//   ⚠️ 'none' にすると認証なしで経営数値を取得できてしまう。
//
// ⚠️ kpi_analyze（Claude API呼び出し＋INSERT）と kpi_analysis_delete（DELETE）は
//   移植していない。自動フォールバックがあるため、② で完了した直後に応答が
//   失われると ① でも実行され、**二重課金・履歴の二重INSERT**になる。
//   v2.2.217 で画面から定型分析の実行を外したため、これらはもう呼ばれない。
// ---------------------------------------------------------------------------

const aiAnalysisForbidden = (ctx: { staff: { brand: string } | null; res: { status: (code: number) => unknown } }) => {
  if (AI_ANALYSIS_AUTHORITY.includes(ctx.staff?.brand ?? '')) return null;
  ctx.res.status(403);
  return { status: 'error', message: 'この操作を行う権限がありません。' };
};

register({
  request: 'kpi_filter_master',
  summary: 'KPI分析の絞り込みマスタ（部門→課→店舗→スタッフ）',
  phpSource: 'backend/src/handlers/kpi_filter_master.php',
  auth: 'staff',
  handler: async (ctx) => aiAnalysisForbidden(ctx) ?? runKpiFilterMaster(),
});

register({
  request: 'kpi_analysis_list',
  summary: '保存済みKPI分析の一覧（本体JSONは含まない）',
  phpSource: 'backend/src/handlers/kpi_analysis_list.php',
  auth: 'staff',
  handler: async (ctx) => {
    const denied = aiAnalysisForbidden(ctx);
    if (denied !== null) return denied;
    const result = await runKpiAnalysisList({
      limit: ctx.body.limit,
      offset: ctx.body.offset,
      division: ctx.body.division,
      type: ctx.body.type,
    });
    // 一覧は常に 200 だが、他と同じ書き方に揃えておく
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'kpi_analysis_get',
  summary: '保存済みKPI分析の1件取得（結果画面の復元用。課金は発生しない）',
  phpSource: 'backend/src/handlers/kpi_analysis_get.php',
  auth: 'staff',
  handler: async (ctx) => {
    const denied = aiAnalysisForbidden(ctx);
    if (denied !== null) return denied;
    const result = await runKpiAnalysisGet(ctx.body.id);
    // ⚠️ PHP は 400 / 404 / 422 を出し分けている。同じコードを返す
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// 不動産企画係（category = realty）のデータ（v2.2.221 で ① から移植）
//
// ⚠️⚠️ v2.2.220 までは ① で**ログインしていなくても読み書きできた**。ここで本人と担当事業を確かめる。
//   planner:* / activity:* … 担当事業が realty / all（REALTY_SHOPS）
//   broker:*               … realty / all / used（BROKER_SHOPS。中古の顧客DB・顧客詳細も台帳を書く）
// ⚠️ 書き込み（broker:update・activity:read）は express_proxy.php の expressProxyExclusive() に入れてある
//   （② で済んだ直後に応答が失われて ① でも動くと、二重に書き込むため）。
// ---------------------------------------------------------------------------

/** 担当事業を確かめてから実行し、HTTP ステータスを付けて返す */
const realty = (allowed: string[], run: (staff: AuthenticatedStaff, body: GatewayContext['body']) => Promise<RealtyResult>) =>
  async (ctx: GatewayContext) => {
    const denied = shopForbidden(ctx.staff, allowed);
    const result = denied !== null || ctx.staff === null ? denied : await run(ctx.staff, ctx.body);
    if (result === null) return null;
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  };

register({ request: 'planner', roll: 'lead', summary: '不動産企画係: 案件一覧（売り・買い反響・媒介台帳・買取再販）', phpSource: 'plannerAction/planner_lead.php', auth: 'staff', handler: realty(REALTY_SHOPS, () => runPlannerLead()) });
register({ request: 'planner', roll: 'summary', summary: '不動産企画係: チームサマリーの元データと設定', phpSource: 'plannerAction/planner_summary.php', auth: 'staff', handler: realty(REALTY_SHOPS, () => runPlannerSummary()) });
register({ request: 'broker', roll: 'list', summary: '媒介台帳などの全件と担当者', phpSource: 'brokerAction/broker_list.php', auth: 'staff', handler: realty(BROKER_SHOPS, () => runBrokerList()) });
register({ request: 'broker', roll: 'report', summary: '月次報告書の元データ（broker:list と同じ）', phpSource: 'brokerAction/broker_report.php', auth: 'staff', handler: realty(BROKER_SHOPS, () => runBrokerList()) });
register({ request: 'broker', roll: 'customer', summary: '中古の顧客と物件（台帳との紐づけ用）', phpSource: 'brokerAction/broker_customer.php', auth: 'staff', handler: realty(BROKER_SHOPS, () => runBrokerCustomer()) });
register({ request: 'broker', roll: 'update', summary: '【書き込み】台帳などの1件を保存（UPSERT）', phpSource: 'brokerAction/broker_update.php', auth: 'staff', handler: realty(BROKER_SHOPS, (_s, body) => runBrokerUpdate(body)) });
// ⚠️ v2.2.258 新規（② だけ）。媒介獲得台帳といえらぶの物件・買い反響のつながり。features/realty/ieloveMatch.ts
//   台帳の編集画面（PropertyRegister.tsx）は中古の顧客DB・顧客詳細からも開くので broker と同じ担当事業
register({ request: 'broker', roll: 'ielove_candidates', summary: '媒介獲得台帳の、いえらぶの物件の候補と状態', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(BROKER_SHOPS, (_s, body) => runIeloveCandidates(body)) });
// ⚠️ v2.2.308 新規（② だけ・GET）。媒介獲得台帳を絞り込み・並べ替えて30件ずつ（features/realty/ledgerList.ts）。
//   ⚠️ GET は roll を受けないので request だけ。① の db.php の GET_ALLOWED_REQUESTS と express_proxy.php の2つのリストに入れてある。画面は落ちたら POST の broker:list（全件）に切り替える
register({ request: 'broker_ledger_list', summary: '媒介獲得台帳を絞り込み・並べ替えて少しずつ（offset・limit）', phpSource: '（新規。PHP版なし。予備は POST の broker:list）', auth: 'staff', handler: realty(BROKER_SHOPS, (_s, body) => runBrokerLedgerList(body)) });
register({ request: 'broker', roll: 'ielove_match', summary: '【書き込み】媒介獲得台帳といえらぶの物件・買い反響を今すぐ突き合わせる', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(BROKER_SHOPS, () => runIeloveMatchNow()) });
// ⚠️ v2.2.260 新規（② だけ）。いえらぶの物件一覧（CSV）の取り込み（設定・データ管理）。features/realty/ieloveImport.ts
//   ⚠️ いえらぶの2段階認証の義務化で sync（runIeloveProperty.ts）の自動の取り込みが止まったための代わり
register({ request: 'planner', roll: 'ielove_import', summary: '【書き込み】いえらぶの物件一覧（CSV）を property_db に取り込む（dryRun なら件数だけ）', phpSource: '(Express のみ。① の property_db_update.php と同じ書き方)', auth: 'staff', handler: realty(REALTY_SHOPS, (_s, body) => runIeloveImport(body)) });
register({ request: 'planner', roll: 'ielove_import_status', summary: 'いえらぶの物件の件数と、最後に取り込んだ日', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(REALTY_SHOPS, () => runIeloveImportStatus()) });
register({ request: 'activity', roll: 'history', summary: '不動産企画係: 変更履歴', phpSource: 'activityAction/activity_history.php', auth: 'staff', handler: realty(REALTY_SHOPS, (_s, body) => runActivityHistory(body)) });
register({ request: 'activity', roll: 'notice', summary: '不動産企画係: 本人宛の通知', phpSource: 'activityAction/activity_notice.php', auth: 'staff', handler: realty(REALTY_SHOPS, (s, body) => runActivityNotice(s, body)) });
register({ request: 'activity', roll: 'read', summary: '【書き込み】不動産企画係: 本人宛の通知を既読にする', phpSource: 'activityAction/activity_read.php', auth: 'staff', handler: realty(REALTY_SHOPS, (s, body) => runActivityRead(s, body)) });

// ⚠️ v2.2.223 新規（② だけ）。設定・週次行動計画・コンプライアンス（app_state）。features/realty/state.ts
//   ⚠️ 本番アプリと同じく、担当事業が realty / all の人なら誰でも直せる。
//     ⚠️ 例外は確定済みの月の週次目標（マスター・マネージャーだけ。state.ts の isWeeklyAdmin）
register({ request: 'planner', roll: 'records', summary: '不動産企画係: 種類を指定して行と設定を読む（以前のアプリから移す画面用）', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(REALTY_SHOPS, (_s, body) => runPlannerRecords(body)) });
register({ request: 'planner', roll: 'state', summary: '不動産企画係: 設定・週次行動計画・コンプライアンスと、架電実績を数える売り反響', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(REALTY_SHOPS, (s) => runPlannerState(s)) });
register({ request: 'planner', roll: 'settings', summary: '【書き込み】不動産企画係: 設定の項目を保存', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(REALTY_SHOPS, (_s, body) => runPlannerSettings(body)) });
register({ request: 'planner', roll: 'weekly', summary: '【書き込み】不動産企画係: 週次行動計画のセルを保存', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(REALTY_SHOPS, (s, body) => runPlannerWeekly(s, body)) });
register({ request: 'planner', roll: 'compliance', summary: '【書き込み】不動産企画係: コンプライアンスの入力を保存・クリア', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(REALTY_SHOPS, (_s, body) => runPlannerCompliance(body)) });

// ⚠️ v2.2.224 新規（② だけ）。以前の不動産企画係アプリのバックアップの取り込み。features/realty/importer.ts
//   ⚠️ マスターだけ（auth: 'master'）。担当事業は問わない（マスターは全事業）
const realtyMaster = (run: (body: GatewayContext['body']) => Promise<RealtyResult>) =>
  async (ctx: GatewayContext) => {
    const result = await run(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  };
register({ request: 'planner', roll: 'import_check', summary: '不動産企画係: 以前のアプリのバックアップの下見（書き込まない）', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'master', handler: realtyMaster(runImportCheck) });
register({ request: 'planner', roll: 'import_records', summary: '【書き込み】不動産企画係: 以前のアプリのバックアップの行を取り込む（300件まで）', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'master', handler: realtyMaster(runImportRecords) });
register({ request: 'planner', roll: 'import_finish', summary: '【書き込み】不動産企画係: 取り込みの仕上げ（消えた行の非表示・設定の置き換え）', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'master', handler: realtyMaster(runImportFinish) });

// ⚠️ v2.2.226 新規（② だけ）。今日の架電キュー・架電ナビ・通話記録。features/realty/calls.ts
//   ⚠️ 通話記録（文字起こし）は不動産企画係の全員が読める（2026-10-28 の利用者の判断。以前のアプリと同じ）
//   ⚠️ CSV の取り込み（以前のアプリの call_logs・practice_logs）はマスターだけ
register({ request: 'planner', roll: 'call_mark', summary: '【書き込み】不動産企画係: 架電キューの1タップ記録（架電記録・フェーズ・次回連絡予定日）', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(REALTY_SHOPS, (s, body) => runCallMark(s, body)) });
register({ request: 'planner', roll: 'call_undo', summary: '【書き込み】不動産企画係: 架電キューの直前の記録を取り消す', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(REALTY_SHOPS, (_s, body) => runCallUndo(body)) });
register({ request: 'planner', roll: 'navi_save', summary: '【書き込み】不動産企画係: 架電ナビの記録（反響の更新と通話記録）', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(REALTY_SHOPS, (s, body) => runNaviSave(s, body)) });
register({ request: 'planner', roll: 'call_logs', summary: '不動産企画係: 架電ナビの通話記録（期間を指定）', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(REALTY_SHOPS, (_s, body) => runCallLogs(body)) });
register({ request: 'planner', roll: 'call_logs_import', summary: '【書き込み】不動産企画係: 以前のアプリの通話記録（CSV）を取り込む（300件まで）', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'master', handler: realtyMaster(runCallLogsImport) });
// ⚠️ v2.2.248 新規（② だけ）。連動トリガー仕様書の ① 媒介獲得（売り反響 → 台帳を1つのトランザクションで）。features/realty/ledgerLink.ts
register({ request: 'planner', roll: 'ledger_link', summary: '【書き込み】不動産企画係: 売り反響の媒介紐付（前提条件を確かめ、台帳の作成・反響の媒介受託・変更履歴を1つのトランザクションで）', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(REALTY_SHOPS, (s, body) => runLedgerLink(s, body)) });
register({ request: 'planner', roll: 'practice_logs_import', summary: '【書き込み】不動産企画係: 以前のアプリの練習記録（CSV）を取り込む（300件まで）', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'master', handler: realtyMaster(runPracticeLogsImport) });

// ⚠️ v2.2.239 新規（② だけ）。中古リノベの今日の架電キュー。features/callq/usedQueue.ts
//   ⚠️ 担当事業が used / all の人だけ（USED_SHOPS）。⚠️ mark は書き込み（express_proxy.php の expressProxyExclusive() にも入れてある）
const USED_SHOPS = ['used', 'all'];
register({ request: 'callq_used', roll: 'list', summary: '中古リノベ: 今日の架電キュー（次回架電日が今日以前の顧客と、今日・今週・今月の架電数）', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(USED_SHOPS, (s) => runUsedQueueList(s)) });
register({ request: 'callq_used', roll: 'mark', summary: '【書き込み】中古リノベ: 架電キューのカードの記録（架電記録に1件足す・次回架電日）', phpSource: '(Express のみ。PHPハンドラは無い)', auth: 'staff', handler: realty(USED_SHOPS, (s, body) => runUsedQueueMark(s, body)) });

// ---------------------------------------------------------------------------
// Claudeによる分析（v2.2.217。Dashboard からの自由分析）— ② のみ（① に PHP 版は無い）
//
// ⚠️ ai_analysis_start は受け付けて番号を返すだけ。分析は ② の中で数分〜十数分かけて続き、
//   画面は ai_analysis_list を数秒ごとに呼んで進み具合を見る（実行中の分析があるあいだだけ）。
// ⚠️ 実行のたびに課金される。1人1日1回・同時3件まで（features/aiAnalysis/index.ts）。
// ⚠️ express_proxy.php の expressProxyRequests() と expressProxyExclusive() の両方に入れてある。
// ---------------------------------------------------------------------------

/** 結果の型を問わず、HTTP ステータスを付けて本文を返す */
const withStatus = <T>(ctx: { res: { status: (code: number) => unknown } }, result: { httpStatus: number; body: T }): T => {
  if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
  return result.body;
};

register({
  request: 'ai_analysis_start',
  summary: 'Claudeによる分析を始める（受付番号を返す。分析は裏で続く）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const denied = aiAnalysisForbidden(ctx);
    if (denied !== null || ctx.staff === null) return denied;
    return withStatus(ctx, await startAiAnalysis({ id: ctx.staff.id, name: ctx.staff.name }, ctx.body));
  },
});

register({
  request: 'ai_analysis_list',
  summary: 'Claudeによる分析の一覧（全員分。本文は含まない）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => aiAnalysisForbidden(ctx) ?? listAiAnalysis(ctx.staff?.id ?? 0, ctx.body),
});

register({
  request: 'ai_analysis_get',
  summary: 'Claudeによる分析の結果（HTML 本文つき）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => aiAnalysisForbidden(ctx) ?? withStatus(ctx, await getAiAnalysis(ctx.body)),
});

register({
  request: 'ai_analysis_delete',
  summary: 'Claudeによる分析の削除（実行した本人か Master のみ）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const denied = aiAnalysisForbidden(ctx);
    if (denied !== null || ctx.staff === null) return denied;
    return withStatus(ctx, await deleteAiAnalysis({ id: ctx.staff.id, brand: ctx.staff.brand }, ctx.body));
  },
});

// ---------------------------------------------------------------------------
// レポートの共有（v2.2.268。features/sharedReport.ts）
// ⚠️ 共有URL（/report?k=…）は Dashboard にログインしていれば誰でも見られる（auth: 'staff' で毎回トークンを確かめる）。
// ⚠️ 作る権限は sharedReport.ts の中で見る（分析は実行した本人か Master、HTML の登録は Master）。
// ⚠️ express_proxy.php の expressProxyRequests() と expressProxyExclusive() の両方に入れてある。
// ---------------------------------------------------------------------------

register({
  request: 'shared_report_create',
  summary: 'レポートの共有URLを作る（Claudeによる分析から／HTML の登録から）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => (ctx.staff === null ? null : withStatus(ctx, await createSharedReport(ctx.staff, ctx.body))),
});

register({
  request: 'shared_report_get',
  summary: '共有したレポート（HTML 本文つき。ログインしていれば誰でも）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => withStatus(ctx, await getSharedReport(ctx.body)),
});

register({
  request: 'shared_report_list',
  summary: '共有したレポートの一覧（Master は全員分、ほかは自分の分）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => (ctx.staff === null ? null : listSharedReports(ctx.staff)),
});

register({
  request: 'shared_report_revoke',
  summary: 'レポートの共有を止める（共有した本人か Master）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => (ctx.staff === null ? null : withStatus(ctx, await revokeSharedReport(ctx.staff, ctx.body))),
});

// ---------------------------------------------------------------------------
// 顧客詳細モーダルの初期データ（InformationEdit / Kaeru / Resale）— 参照系のみ
//
// ⚠️⚠️ **roll 付きの書き込み系は絶対に登録しないこと。**
//
//   この request は ① に PHP ハンドラが**実在する**（information.php）。
//   ② への転送が失敗すると ① が自動フォールバックして同じ処理を実行するため、
//   書き込みを登録すると二重登録・二重更新になる。
//
//   登録してはいけない roll:
//     customer_info          … master_data の upsert（さらに multipart のため
//                              express_proxy.php が転送自体を拒否する）
//     update_call_log        … call_sheet の upsert
//     update_interview_log   … interview_sheet の upsert
//     log                    … master_data_log への INSERT（UNIQUE キーが無い）
//
//   これらを移すには「フロントを ② に直接向ける」段階へ進む必要がある
//   （express_proxy.php の冒頭コメントが想定している次フェーズ）。
//
// ⚠️ category ごとに1件ずつ登録する。ワイルドカードは用意していない。
//   ① の information.php は category に 'common' も許可しているが、
//   roll 無しの 'common'（information_common.php）は存在しないため登録しない。
// ---------------------------------------------------------------------------

const informationCategories: InformationCategory[] = ['order', 'spec', 'used'];

for (const category of informationCategories) {
  register({
    request: 'information',
    category,
    summary: `顧客詳細モーダルの初期データ（${category}）：マスタ＋顧客・架電・面談・競合PDF`,
    phpSource: `backend/src/handlers/informationAction/information_${category}.php`,
    auth: 'none',
    handler: async (ctx) => {
      // ⚠️ PHP は `$data['id'] ?? ''`。未指定でも空文字で処理を続け、
      //   マスタだけを返すのが正しい挙動。400 にしない
      const id = typeof ctx.body.id === 'string' ? ctx.body.id : '';
      return runInformationInit(category, id);
    },
  });
}

// ---------------------------------------------------------------------------
// 家族情報（FamilyInfo.tsx）
//
// ⚠️ 移植元は**旧API**（`/dashboard/api/` の demand 形式）で、
//   現行 backend/ にPHPハンドラが無い。アンバサダー／紹介キャンペーンと
//   同じ「Express のみ」の扱いになるため、書き込み（update）も登録してよい。
//   自動フォールバックしても ① に実行するPHPが無く、二重実行にならない。
//
// ⚠️ 逆に、この request に**PHPハンドラを作ってはいけない。**
//   作った瞬間に二重実行の危険が生まれる。
//
// ⚠️ ② が落ちると家族情報モーダルだけが動かなくなる（フォールバック先が無い）。
//
// ⚠️ auth: 'none'。旧APIは認証していなかった。'staff' に上げると
//   移行と同時に挙動が変わり、原因の切り分けが難しくなる。
//   認証強化は GATEWAY_REQUIRE_AUTH の一括適用で行う。
// ---------------------------------------------------------------------------

register({
  request: 'family_info',
  summary: '家族情報の1件取得（該当なしは false を返す）',
  phpSource: '(旧API demand: show_family_info。現行 backend/ にPHPハンドラは無い)',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runFamilyInfoShow(ctx.body.id);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'family_info',
  roll: 'update',
  summary: '【書き込み】家族情報の登録・更新（upsert）。保存後の行を返す',
  phpSource: '(旧API demand: update_family_info。現行 backend/ にPHPハンドラは無い)',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runFamilyInfoUpdate(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// AIデジタル資金計画書（information/FundingPlan.tsx →
//                        frontend/public/funding-plan/index.html）
//
// ⚠️ 移植ではなく、最初から Express のみで実装した機能である。
//   ① に PHP ハンドラが無いため、① が自動フォールバックしても 404 に
//   なるだけで二重実行にならない。書き込み（save）も登録してよい。
//
// ⚠️ 逆に backend/src/handlers/funding_plan.php を**作ってはいけない。**
//   作った瞬間に二重実行の経路が生まれる。
//
// ⚠️⚠️ save は **master_data も更新する**（ヒアリングした数値7項目）。
//   顧客台帳を書き換える数少ないエンドポイントなので、
//   auth: 'staff' を外さないこと。
// ---------------------------------------------------------------------------

register({
  request: 'funding_plan',
  summary: '資金計画書の取得。未作成なら master_data と family_info から初期値を組み立てて返す',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runFundingPlanGet(ctx.body.id);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'funding_plan',
  roll: 'save',
  summary: '【書き込み】資金計画書の保存（upsert）。⚠️ master_data の数値7項目も更新する',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runFundingPlanSave(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 資金計画書の削除。
 *
 * ⚠️ master_data には触らない。書き戻した数値は顧客台帳に残る
 *   （features/fundingPlan/index.ts のコメント参照）。
 */
register({
  request: 'funding_plan',
  roll: 'delete',
  summary: '【書き込み】資金計画書の削除。⚠️ master_data は変更しない',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runFundingPlanDelete(ctx.body.id);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// 顧客詳細モーダルの保存系
//
// ⚠️⚠️ **これらは「フォールバック禁止」で運用する。**
//   ① にも同じ処理をする PHP が**残っている**ため、通常の許可リストに
//   入れると転送失敗時の自動フォールバックで二重登録になる。
//
//   ① 側では core/express_proxy.php の `expressProxyExclusive()` に登録し、
//   転送に失敗したら ① では実行せず 502 を返すようにした。
//
//   ⚠️ 代償: ② が落ちている間は保存ができない（502）。
//     参照系は従来どおりフォールバックするので画面は開ける。
//   ⚠️ 切り戻しは expressProxyExclusive() から該当行を消すだけ。
//     ① の PHP は消していない。
//
// ⚠️ auth: 'none'。移植元の information.php は認証していない。
//   ここだけ厳しくすると PHP で動いていた状態から挙動が変わる。
//   認証強化は GATEWAY_REQUIRE_AUTH の一括適用で行う。
//
// ⚠️⚠️ 競合PDFのアップロード（multipart）はここでは扱わない。
//   ファイルは ① の uploads/competitors/ に置いて ① の URL で配信している。
//   ② からは ① のファイルシステムへ書けないため、フロントが
//   「PDF は ① へ multipart」「顧客情報は JSON でゲートウェイへ」に
//   分けている。multipart は shouldProxyToExpress() が転送を拒否する。
// ---------------------------------------------------------------------------

const saveCategories: SaveCategory[] = ['order', 'spec', 'used'];

for (const category of saveCategories) {
  register({
    request: 'information',
    roll: 'customer_info',
    category,
    summary: `【書き込み・フォールバック禁止】顧客情報の保存（${category}）。⚠️ 競合PDFは含まない`,
    phpSource: 'backend/src/handlers/informationAction/customer_info.php',
    auth: 'none',
    handler: async (ctx) => {
      const result = await runInformationCustomerInfo(category, ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

register({
  request: 'information',
  roll: 'update_call_log',
  category: 'common',
  summary: '【書き込み・フォールバック禁止】架電記録の保存（call_sheet の upsert）',
  phpSource: 'backend/src/handlers/informationAction/information_update_call_log.php',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runInformationUpdateCallLog(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'information',
  roll: 'update_interview_log',
  category: 'common',
  summary: '【書き込み・フォールバック禁止】面談記録の保存（interview_sheet の upsert）',
  phpSource: 'backend/src/handlers/informationAction/information_update_interview_log.php',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runInformationUpdateInterviewLog(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 変更履歴の追記。
 *
 * ⚠️⚠️ UNIQUE キーが無い純粋な INSERT。二重実行すれば2行できる。
 *   フォールバック禁止の仕組みが無いと移植できないものだった。
 */
register({
  request: 'information',
  roll: 'log',
  category: 'common',
  summary: '【書き込み・フォールバック禁止】変更履歴の追記（master_data_log）',
  phpSource: 'backend/src/handlers/informationAction/information_log.php',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runInformationLog(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// 集客サマリー（header/EventSummary.tsx）
//
// ⚠️ Express のみ。① に PHPハンドラが無いため、① が自動フォールバックしても
//   404 になるだけで二重実行にならない。
// ⚠️ 逆に backend/src/handlers/event_summary.php を**作ってはいけない。**
//
// ⚠️ 参照のみ。master_data / event_db / event_calendar / budget を読む。
// ---------------------------------------------------------------------------

register({
  request: 'event_summary',
  summary: 'イベントごとのファネル（反響〜契約）と広告費の集計',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async () => runEventSummary(),
});

/**
 * KPI をクリックしたときの顧客一覧。
 *
 * ⚠️ 表の件数と一覧の件数が食い違わないよう、判定に使う列は
 *   features/eventSummary.ts の KPI_SQL と共通にしている。
 */
register({
  request: 'event_summary',
  roll: 'detail',
  summary: 'イベントの1KPIに該当する顧客の一覧（顧客詳細を開く導線用）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runEventSummaryDetail(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 総予算をクリックしたときの予算の明細（v2.2.261）。⚠️ 表の総予算と同じ完全一致（features/eventSummary.ts の runEventSummaryBudget）
 * ⚠️ ① の express_proxy.php は request 'event_summary' の単位で転送しているので、足さなくてよい
 */
register({
  request: 'event_summary',
  roll: 'budget',
  summary: 'イベントの総予算の明細（budget の行）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runEventSummaryBudget(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// ランク管理（rank/RankOrder.tsx / RankKaeru.tsx / RankResale.tsx）
//
// ⚠️⚠️ **1つの request が参照と書き込みを兼ねる。** 分岐は runRank の中で行う
//   （rank.php と同じ）。roll では分かれていない。
//
// ⚠️ category ごとに1件ずつ登録する。ワイルドカードは無い。
//   ⚠️ category を送らない呼び出しがある（担当営業メモの保存）。
//     PHP の `?? 'order'` と同じ扱いにするため category: '' も登録する。
//
// ⚠️ ① の PHP ハンドラは実在する。書き込みのときだけ ① のフォールバックを
//   禁止している（express_proxy.php の rankRequestIsWrite）。
// ---------------------------------------------------------------------------

for (const category of ['', 'order', 'spec', 'used']) {
  register({
    request: 'rank',
    category,
    summary: `ランク管理（${category === '' ? '既定=order。担当営業メモの保存もここ' : category}）。参照とランク更新を兼ねる`,
    phpSource: 'backend/src/handlers/rank.php',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runRank(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });

  /**
   * v2.2.305 ランクを月ごとに読む（GET。period＝'YYYY/MM' か期の 'YYYY'）。⚠️ 顧客は対象の月に関係する人とランク付きの人だけ。
   * ⚠️ ① に PHP ハンドラは無い（db.php の GET_ALLOWED_REQUESTS と express_proxy.php の2つのリストに入れてある）。画面は落ちたら POST の rank（全件）に切り替える。
   */
  register({
    request: 'rank_list',
    category,
    summary: `ランクの月ごとの読み込み（${category === '' ? '既定=order' : category}。対象の月に関係する顧客とランク付きの顧客だけ）`,
    phpSource: '（新規。PHP版なし。予備は POST の rank）',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runRankList(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ---------------------------------------------------------------------------
// 商談ステップ（components/InterviewLog.tsx）
// ---------------------------------------------------------------------------

register({
  request: 'interviewLog',
  summary: '商談ステップの取得（interview_sheet と該当顧客）',
  phpSource: 'backend/src/handlers/interviewLog.php',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runInterviewLogShow(ctx.body.id);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️⚠️ 書き込み。interview_sheet の upsert と master_data の KPI 更新を行う。
 *   ① に PHP ハンドラが実在するため、フォールバック禁止に登録している。
 */
register({
  request: 'interviewLog_update_interview',
  summary: '【書き込み・フォールバック禁止】商談ステップの保存と master_data のKPI更新',
  phpSource: 'backend/src/handlers/interviewLog_update_interview.php',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runInterviewLogUpdate(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 契約見込み数の登録。
 * ⚠️ 書き込み。PHP ハンドラが実在するためフォールバック禁止に登録している。
 */
register({
  request: 'contract_ex_update',
  summary: '【書き込み・フォールバック禁止】契約見込み数の登録（contract_expected の upsert）',
  phpSource: 'backend/src/handlers/contract_ex_update.php',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runContractExpectedUpdate(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// 集客イベントの広告費入力（header/EventBudget.tsx）
//
// ⚠️ Express のみ。① に PHP ハンドラは存在しない。
//   ⚠️ backend/src/handlers/event_budget.php を**作ってはいけない。**
//     budget には UNIQUE キーが無いため、二重実行で同じ行が2組できる。
// ---------------------------------------------------------------------------

register({
  request: 'event_budget',
  summary: '広告費入力の選択肢（report_flag=1 の店舗と集客イベント）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runEventBudgetOptions();
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'event_budget',
  roll: 'save',
  summary: '【書き込み】広告費の登録（budget への INSERT。複数店舗は案分）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runEventBudgetSave(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 登録済みの広告費を1行だけ修正する。
 *
 * ⚠️⚠️ WHERE に medium = 'イベント' を必ず含める（features/eventBudget.ts 参照）。
 *   id だけで UPDATE すると、イベント以外の広告費（28,000件超）を
 *   画面から書き換えられてしまう。
 */
register({
  request: 'event_budget',
  roll: 'update',
  summary: '【書き込み】登録済みの広告費（medium=イベント）の1行を修正',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runEventBudgetUpdate(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// 反響一覧（list/ListOrder.tsx / ListKaeru.tsx / ListResale.tsx）
//
// ⚠️ 参照のみ。① に PHP ハンドラが実在するのでフォールバックしてよい。
//
// ⚠️ roll 付きの list はすべて移植済み
//   （insert / black / tag / shop_change / staff_change / event）。
//   ⚠️⚠️ **ゲートウェイは request + roll + category の完全一致で引く。**
//     登録漏れがあると ② が「ループ検知」で 502 を返し、① にフォールバックする。
//     画面は動くが往復が無駄になり、① と ② の両方のログが汚れる。
//     2026-09-10 に roll = 'event' の登録漏れで実際に起きた。
// ---------------------------------------------------------------------------

for (const category of ['order', 'spec', 'used']) {
  register({
    request: 'list',
    category,
    summary: `反響一覧の初期データ（${category}）`,
    phpSource: `backend/src/handlers/listAction/list_${category}.php`,
    auth: 'staff',
    handler: async (ctx) => {
      // ⚠️ v2.2.274: 期間（startMonth / endMonth）も渡す
      const result = await runList(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ---------------------------------------------------------------------------
// 反響一覧の重複の詳細（v2.2.276。list/DuplicateBadge.tsx）
//
// ⚠️⚠️ **① に PHP ハンドラが存在しない。** express_proxy.php の expressProxyRequests() と
//   expressProxyExclusive() の両方、request_auth.php の REQUEST_AUTH_REQUIRED に入れてある。
// ⚠️ 参照のみ（重複判定の表を作り直すことはある。features/inquiryDup/refresh.ts）。
// ---------------------------------------------------------------------------

for (const category of ['order', 'spec', 'used']) {
  register({
    request: 'inquiryDup',
    category,
    summary: `反響一覧の重複の詳細（${category}）`,
    phpSource: '（なし。② だけ）',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runInquiryDup(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ---------------------------------------------------------------------------
// 反響一覧の書き込み
//
// ⚠️⚠️ **いずれも ① に PHP ハンドラが実在する。**
//   転送に失敗したまま ① で再実行されると二重に反映されるため、
//   backend/src/core/express_proxy.php の expressProxyExclusive() に
//   登録している。外すと二重実行の経路が戻る。
//
// ⚠️ category ごとに1件ずつ登録する。ワイルドカードは無い。
//   ⚠️ black は category を送らない（listUtils.ts の handleBlack）ので
//     category: '' で1件だけ登録する。
// ---------------------------------------------------------------------------

for (const category of ['order', 'spec', 'used']) {
  register({
    request: 'list',
    roll: 'shop_change',
    category,
    summary: `【書き込み・フォールバック禁止】担当店舗の変更（${category}）⚠️ used は category 列`,
    phpSource: 'backend/src/handlers/listAction/list_shop_change.php',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runListShopChange(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });

  register({
    request: 'list',
    roll: 'staff_change',
    category,
    summary: `【書き込み・フォールバック禁止】担当営業の変更（${category}）`,
    phpSource: 'backend/src/handlers/listAction/list_staff_change.php',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runListStaffChange(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });

  register({
    request: 'list',
    roll: 'tag',
    category,
    summary: `【書き込み・フォールバック禁止】顧客タグの ON・OFF（${category}）`,
    phpSource: 'backend/src/handlers/listAction/list_tag.php',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runListTag(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });

  register({
    request: 'list',
    roll: 'insert',
    category,
    summary: `【書き込み・フォールバック禁止】顧客台帳への取り込み（${category}）`,
    phpSource: 'backend/src/handlers/listAction/list_insert.php',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runListInsert(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

/**
 * ブラックリストの登録・解除。
 *
 * ⚠️⚠️ **category ごとに登録すること。**
 *   2026-09-09 に category: '' で1件だけ登録して失敗した。
 *   listUtils.ts の handleBlack は **category を送っている**ため、
 *   category: '' では引けず ① へ転送されてしまう。
 *   ⚠️ さらに ① の list.php は roll で分岐する**前に** category を
 *     検証するので、category 無しでは 400「無効なカテゴリです」になる。
 *
 * ⚠️ 処理自体は category を使わない（black_list は事業共通）。
 *   引くためだけに3件登録する。
 */
for (const category of ['order', 'spec', 'used']) {
  register({
    request: 'list',
    roll: 'black',
    category,
    summary: `【書き込み・フォールバック禁止】ブラックリストの登録・解除（トグル。${category}）`,
    phpSource: 'backend/src/handlers/listAction/list_black.php',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runListBlack(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ---------------------------------------------------------------------------
// 個人情報削除（v2.2.227。② だけ）。features/privacy.ts
//   privacy_erase:master  … 顧客DB（InformationEdit / Kaeru / Resale のヘッダー）。注文・建売・中古
//   privacy_erase:inquiry … 反響一覧（ListOrder / Kaeru / Resale の各行）。注文・建売・中古
// ⚠️ 元に戻せない書き込み。⚠️ express_proxy.php の expressProxyRequests() と expressProxyExclusive() の両方に入れてある
// ⚠️ 押せるのはその画面を使える全員（2026-10-29 の利用者の判断）。ログインは必須（auth: 'staff'）
// ⚠️ category は本文の値（事業区分）。ゲートウェイの鍵に入るので値ごとに登録する
// ---------------------------------------------------------------------------
for (const category of MASTER_CATEGORIES) {
  register({
    request: 'privacy_erase',
    roll: 'master',
    category,
    summary: `【書き込み・元に戻せない】顧客DBの個人情報を伏せて非表示（${category}）`,
    phpSource: '(Express のみ。PHPハンドラは無い)',
    auth: 'staff',
    handler: async (ctx) => {
      if (!ctx.staff) return null;
      const result = await runPrivacyEraseMaster(ctx.staff, category, ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}
for (const category of INQUIRY_CATEGORIES) {
  register({
    request: 'privacy_erase',
    roll: 'inquiry',
    category,
    summary: `【書き込み・元に戻せない】反響の個人情報を伏せて取込済みに（${category}）`,
    phpSource: '(Express のみ。PHPハンドラは無い)',
    auth: 'staff',
    handler: async (ctx) => {
      if (!ctx.staff) return null;
      const result = await runPrivacyEraseInquiry(ctx.staff, category, ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ---------------------------------------------------------------------------
// 店舗別動向（shopTrend/ShopTrendOrder.tsx / ShopTrendKaeru.tsx / ShopTrendResale.tsx）
//
// ⚠️ 参照のみ。① に PHP ハンドラが実在するのでフォールバックしてよい。
// ⚠️ roll では分岐しない。category だけ。
//
// ⚠️⚠️ category を送らない呼び出しがあった（v2.2.276 までの ShopTrendOrder.tsx の
//   closeInformationEdit）。PHP の既定値 'order' に合わせるため
//   category: '' も登録する。登録しないと ① へ転送される。
//   ⚠️ v2.2.277 から画面は必ず category を送るが、古い画面が残っている間のために残す。
// ⚠️ v2.2.277: 画面は GET で期間（startMonth / endMonth）・lastYear・budget を送る。本文ごと runShopTrend に渡す。
// ---------------------------------------------------------------------------

for (const category of ['', 'order', 'spec', 'used']) {
  register({
    request: 'shopTrend',
    category,
    summary: `店舗別動向の初期データ（${category === '' ? '既定=order' : category}）`,
    phpSource: `backend/src/handlers/shopTrendAction/shopTrend_${category === '' ? 'order' : category}.php`,
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runShopTrend(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ---------------------------------------------------------------------------
// 販促媒体別動向（customerTrend/CustomerTrendOrder.tsx / CustomerTrendKaeru.tsx）
//
// ⚠️ 参照のみ。① に PHP ハンドラが実在するのでフォールバックしてよい。
// ⚠️ roll では分岐しない。category だけ。
//
// ⚠️⚠️ **`used` は登録しない。** ① の customerTrendAction/customerTrend_used.php が
//   存在せず、CustomerTrendResale.tsx も中身の無いプレースホルダのため、
//   そもそも動いていない経路である。登録すると壊れた経路を
//   「動いているように見せる」ことになる。
//
// ⚠️ category を送らない呼び出しに備えて '' も登録する（PHP の既定値 'order'）。
// ⚠️ v2.2.278: 画面は GET で期間（startMonth / endMonth）・lastYear・budget・duplicate を送る。本文ごと runCustomerTrend に渡す。
// ---------------------------------------------------------------------------

for (const category of ['', 'order', 'spec']) {
  register({
    request: 'customerTrend',
    category,
    summary: `販促媒体別動向の初期データ（${category === '' ? '既定=order' : category}）`,
    phpSource: `backend/src/handlers/customerTrendAction/customerTrend_${category === '' ? 'order' : category}.php`,
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runCustomerTrend(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ---------------------------------------------------------------------------
// 店舗ランキング（shop/ShopOrder.tsx / ShopKaeru.tsx）
//
// ⚠️ 参照のみ。roll では分岐しない。category だけ。
//
// ⚠️⚠️ **order と spec で ① の状況が違う。**
//     order … ① に shopAction/shop_order.php が実在する → フォールバック可
//     spec  … ① に shopAction/shop_spec.php は**無い** → ② が落ちると見られない
//   ⚠️ 利用者と相談のうえ ① には作らない方針（2026-09-11）。
//     SQL を2箇所に書くと片方だけ直して鼠算になるため。
//
// ⚠️ `used` は登録しない。画面も ① の PHP も無い。
// ---------------------------------------------------------------------------

for (const category of ['', 'order', 'spec']) {
  register({
    request: 'shop',
    category,
    summary: `店舗ランキングの初期データ（${category === '' ? '既定=order' : category}）`,
    phpSource: category === 'spec'
      ? '(Express のみ。① に shop_spec.php は無い)'
      : 'backend/src/handlers/shopAction/shop_order.php',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runShop(ctx.body.category);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ⚠️ v2.2.326 期間のぶんだけ（GET）。予備は上の POST の shop（全件。⚠️ 建売は ① に PHP が無い）
for (const category of ['order', 'spec'] as const) {
  register({
    request: 'shop_period',
    category,
    summary: `店舗ランキング：開始月〜終了月の反響と販促費だけ（${category}。GET）`,
    phpSource: '（新規。PHP版なし。予備は POST の shop）',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runShopPeriod(category, ctx.body as Record<string, unknown>);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

register({
  request: 'calendar_month',
  summary: 'イベントカレンダーの1か月分（その月のイベント・実績・反響集計の顧客・注文事業の店舗。GET）',
  phpSource: '（新規。PHP版なし。予備は POST の calendar・shop_list・customer_list）',
  auth: 'staff',
  handler: async (ctx) => runCalendarMonth(ctx.body as Record<string, unknown>),
});

// ⚠️ v2.2.347 カレンダーのイベント内容の候補（GET）と社内キャンペーンの書き込み（POST）。features/calendarContents.ts。
//   ⚠️ ① の express_proxy.php の2つのリストと、db.php の GET_ALLOWED_REQUESTS（suggest だけ）に入れてある。
register({
  request: 'calendar_contents_suggest',
  summary: 'カレンダーのイベント内容（プレゼント）の入力候補（今までの内容を使われた回数の多い順。GET）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async () => runCalendarContentsSuggest(),
});
register({
  request: 'internal_campaign_save',
  summary: '【書き込み】社内キャンペーンの追加・変更・削除（action = add / update / delete）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runInternalCampaignSave(ctx.body as Record<string, unknown>, String(ctx.staff?.name ?? ''));
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// インサイドセールスの架電一覧（insideSales/InsideSales.tsx）
//
// ⚠️ 参照のみ。① に inside.php / insideAction/inside_list.php が実在するので
//   フォールバックしてよい。
//
// ⚠️ roll は 'list' だけ。① の inside.php も 'list' しか許可していない。
// ⚠️ 対象店舗は features/inside.ts の TARGET_SHOPS。
//   ⚠️ ① の inside_list.php にも同じ内容がある。片方だけ直さないこと。
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 広告費シミュレーター（header/BudgetSimulator.tsx）
//
// ⚠️ 参照のみ。① に budget_simulator.php が実在するのでフォールバックしてよい。
//
// ⚠️⚠️ **注文と建売をまとめて返すので応答が大きい。**
//   列は集計に要るものだけに絞ってある。足すときは転送量を意識すること。
//
// ⚠️ roll / category では分岐しない。
// ---------------------------------------------------------------------------

register({
  request: 'budget_simulator',
  summary: '広告費シミュレーターの初期データ（注文・建売をまとめて返す）',
  phpSource: 'backend/src/handlers/budget_simulator.php',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runBudgetSimulator();
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ⚠️ v2.2.339 左のメニュー（GET）とユーザーごとの画面の状態（GET・POST）。② だけ。予備は無い（画面の中のメニュー・ブラウザの写しで動く）
register({
  request: 'menu_items',
  summary: '左のメニューの項目（事業ごと・見出しつき。menu_item）',
  phpSource: '（新規。PHP版なし。予備は画面の menuDefaults.ts）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runMenuItems(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});
register({
  request: 'user_state',
  summary: 'ログインしている人の画面の状態（メニューの開閉・幅など。user_state）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runUserState(ctx.staff?.id);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});
register({
  request: 'user_state_save',
  summary: '【書き込み】ログインしている人の画面の状態を1つ保存（key・value は JSON の文字列）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runUserStateSave(ctx.staff?.id, ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ⚠️ v2.2.342 ブックマーク（GET・POST。staff.bookmarks。features/bookmarks.ts）。② だけ
register({
  request: 'bookmarks',
  summary: 'ログインしている人のブックマーク（division の事業の画面の path。staff.bookmarks）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runBookmarks(ctx.staff?.id, ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});
register({
  request: 'bookmark_save',
  summary: '【書き込み】ブックマークを1つ登録・解除（division・path・on=1/0）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runBookmarkSave(ctx.staff?.id, ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ⚠️ v2.2.337 4半期サマリー（GET。② だけ。features/quarterSummary/。予備は画面が POST の company・customerTrend を読んで同じ calc で数える）
register({
  request: 'quarter_summary',
  summary: '4半期サマリー：契約実績報告（part=contract）・反響実績報告（part=lead。前期つき）の月ごとの数',
  phpSource: '（新規。PHP版なし。予備は POST の company・customerTrend）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runQuarterSummary(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ⚠️ v2.2.344 マーケティング用（GET。② だけ。Master のみ。features/marketing/quadrant.ts。予備は無い）
register({
  request: 'marketing_quadrant',
  summary: 'マーケティング用：店舗ごとの総反響・来場・次アポ・契約・契約実績・予算・来場目標（division=order/spec/all・startMonth/endMonth=YYYYMM）',
  phpSource: '（新規。PHP版なし）',
  auth: 'master',
  handler: async (ctx) => {
    const result = await runMarketingQuadrant(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ⚠️ v2.2.373 マーケティング用の消化予算（GET。② だけ。Master のみ。features/marketing/adBudget.ts。予備は無い）
register({
  request: 'marketing_ad_budget',
  summary: 'マーケティング用：店舗ごとの消化広告費と反響日起算の総反響・来場・次アポ・契約（division=order/spec/all・startMonth/endMonth=YYYYMM）',
  phpSource: '（新規。PHP版なし）',
  auth: 'master',
  handler: async (ctx) => {
    const result = await runMarketingAdBudget(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ⚠️ v2.2.336 ISカレンダーの1週間分（GET。② だけ。予備は画面が上の inside:list に切り替える）
register({
  request: 'inside_week',
  summary: 'ISカレンダー：その週（月〜日）の架電と担当者',
  phpSource: '（新規。PHP版なし。予備は POST の inside:list）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runInsideWeek(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'inside',
  roll: 'list',
  summary: 'インサイドセールスの架電一覧と担当者',
  phpSource: 'backend/src/handlers/insideAction/inside_list.php',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runInside(ctx.body.roll);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// 会社実績（company/Company.tsx）
//
// ⚠️ `company` は参照のみ。① に PHP ハンドラが実在するのでフォールバックしてよい。
// ⚠️⚠️ `change_company_achievement` は**書き込み**。① の PHP も残るため
//   フォールバック禁止（express_proxy.php の exclusive）に登録している。
//   両方で走ると company_achievement が二重に書かれる。
//
// ⚠️ どちらも roll / category では分岐しない。
// ---------------------------------------------------------------------------

register({
  request: 'company',
  summary: '会社実績の初期データ（担当営業・店舗・課・契約者3事業・契約目標）',
  phpSource: 'backend/src/handlers/company.php',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runCompany();
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * v2.2.300 会社実績を年度ごとに読む（company/Company.tsx。画面は GET で ?request=company_year&year=2026）。
 * ⚠️ ① に PHP ハンドラは無い（② だけ）。① の db.php の GET_ALLOWED_REQUESTS と express_proxy.php の2つのリストに入れてある。
 * ⚠️ ② に届かないときは、画面が今までの company（POST・① の予備あり）に切り替えて画面で絞る。
 */
register({
  request: 'company_year',
  summary: '会社実績の初期データ（年度で絞った契約者。ほかは company と同じ）。v2.2.312 part（base・order・spec・used・realty）でその部分だけ',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runCompanyYear(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️⚠️ **契約目標の登録は `category` の値ごとに登録する**（v2.2.164）。
 *
 *   ⚠️ company_achievement には **`category` という列**（'shop' = 店舗の予算 / 'staff' = 営業の目標）がある。
 *   ⚠️ ⚠️ **画面（Company.tsx の changeAchievement）はそれを `category: 'shop'` のように送るため、
 *     ゲートウェイの振り分けキー `request:roll:category` に入ってしまう。**
 *   ⚠️ 1件（category 空）だけの登録だと ⚠️ `change_company_achievement::shop` が見つからず、
 *     ⚠️⚠️ **「ループ検知」で 502 になる。** ⚠️ フォールバック禁止なので ① でも保存されない
 *     （⚠️ 2026-10-05「予算の修正ができない」で発覚。⚠️ 入力欄は画面上だけ変わり、再読込で消える）。
 *
 *   ⚠️ 来るのは `'shop'`・`'staff'`。⚠️ `''` は従来の登録を残すため。
 *   ⚠️ ⚠️ **ハンドラは同じ。** ⚠️ `category` は列の値として本文から読む。
 *   ⚠️ 画面に新しい種類（例: 'section'）を足したら、⚠️ **ここにも足すこと。**
 */
const COMPANY_ACHIEVEMENT_CATEGORY_VALUES = ['', 'shop', 'staff'];

for (const category of COMPANY_ACHIEVEMENT_CATEGORY_VALUES) {
  register({
    request: 'change_company_achievement',
    category,
    summary: '【書き込み・フォールバック禁止】契約目標の登録（company_achievement の upsert）',
    phpSource: 'backend/src/handlers/change_company_achievement.php',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runChangeCompanyAchievement(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ---------------------------------------------------------------------------
// 集客イベントの来場予約一覧（header/EventList.tsx）
//
// ⚠️⚠️ **1つの roll で参照と書き込みを兼ねる。** `function` で分かれる
//   （load = 参照 / update = 書き込み）。`rank` と同じ構造である。
//
// ⚠️ ① に PHP ハンドラが実在する（listAction/list_event.php）。
//   ⚠️⚠️ **フォールバック禁止には登録しない。**
//     update は単純な代入だけで冪等なので、① で再実行されても結果は同じ。
//     理由の詳細は features/list/event.ts のコメントを参照。
//
// ⚠️ category は AuthContext 由来で order / spec / used のいずれか。
//   ワイルドカードは無いので3件登録する。
//   ⚠️ 登録漏れがあると 2026-09-10 に起きた「ループ検知 502」が再発する。
// ---------------------------------------------------------------------------

for (const category of ['order', 'spec', 'used']) {
  register({
    request: 'list',
    roll: 'event',
    category,
    summary: `集客イベントの来場予約一覧（${category}）⚠️ function で参照と更新を兼ねる`,
    phpSource: 'backend/src/handlers/listAction/list_event.php',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runListEvent(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ⚠️ v2.2.350 反響一覧の1ページ（GET・30件ずつ。イベント・店舗・来場予定日・時間・来場状況で絞る）。
//   ① の express_proxy.php の2つのリストと db.php の GET_ALLOWED_REQUESTS に入れてある。
//   ⚠️ 予備（② に届かないとき）は上の list / event の load（全件）を画面で絞る
register({
  request: 'event_list_page',
  summary: '集客イベントの反響一覧（1ページ分。title・shop・date・time・visited・offset・limit。GET）',
  phpSource: '（新規。PHP版なし。予備は POST の list / event の load）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runListEventPage(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// 顧客一覧（database/DatabaseOrder.tsx / DatabaseKaeru.tsx）
//
// ⚠️ 参照のみ。① に database.php / databaseAction/database_{category}.php が
//   実在するのでフォールバックしてよい。
//
// ⚠️⚠️ **登録するのは order と spec だけ。**
//   ① の database.php は 'used' と 'common' も許可しているが、
//   中古（DatabaseResale.tsx）はここでは扱わない。登録していない category は
//   そのまま ① へ転送されるので、これまでどおり ① が応答する。
//
// ⚠️⚠️ **roll（trash / copy）は登録しない。** 書き込みを伴う別経路である。
//   ① の database.php は roll があれば database_{category}_{roll}.php を読む。
//   ここに roll 付きを登録すると、書き込み経路まで ② に寄せてしまう。
//
// ⚠️⚠️ **応答が大きい。** 顧客は注文で約24,000件・建売で約10,000件。
//   ⚠️ 列を足すときは転送量を意識すること。
// ---------------------------------------------------------------------------

const databaseCategories: DatabaseCategory[] = ['order', 'spec'];

for (const category of databaseCategories) {
  register({
    request: 'database',
    category,
    summary: `顧客一覧の初期データ（${category}）：マスタ＋顧客＋ギフト進呈可否`,
    phpSource: `backend/src/handlers/databaseAction/database_${category}.php`,
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runDatabase(category);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ---------------------------------------------------------------------------
// 顧客DB を1ページずつ（v2.2.289。database/DatabaseKaeru.tsx）
//
// ⚠️ 画面は GET で条件・ページ・表示件数を送る（① の core/db.php の GET_ALLOWED_REQUESTS）。
// ⚠️⚠️ ① に PHP は無い（express_proxy.php の転送リストと転送専用リストの両方に入れてある）。
//   ⚠️ ② に届かないときは、画面が今までの database（POST・① の予備あり）に切り替えて全件を読む。
// ⚠️ v2.2.289 で建売（spec）、v2.2.291 で注文（order。database/DatabaseOrder.tsx）。v2.2.292 で中古（used。database/DatabaseResale.tsx）。
// ---------------------------------------------------------------------------
const databaseListSummary: Record<DatabaseCategory, string> = {
  spec: '顧客DB（建売）を1ページずつ返す（絞り込みは ② で行う。GET。master=1 で選択肢、dupOf で名寄せの候補）',
  order: '顧客DB（注文）を1ページずつ返す（絞り込みは ② で行う。GET。master=1 で選択肢と要回答の件数。表示する行の Hotlead も返す）',
};
for (const category of databaseCategories) {
  register({
    request: 'database_list',
    category,
    summary: databaseListSummary[category],
    phpSource: '（新規。PHP版なし）',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runDatabaseList(category, ctx.body as DatabaseListParams);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}
// ⚠️ v2.2.292 中古（database/DatabaseResale.tsx）。⚠️ request database（全件）の中古は今までどおり ① が返す（上の databaseCategories に入れない）
register({
  request: 'database_list',
  category: 'used',
  summary: '顧客DB（中古）を1ページずつ返す（絞り込みは ② で行う。GET。master=1 で選択肢、dupOf で名寄せの候補。表示する行の初回通電日・次回架電日・媒介も返す）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runDatabaseList('used', ctx.body as DatabaseListParams);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// 販促媒体別ランキング（customer/CustomerOrder.tsx / CustomerKaeru.tsx）
//
// ⚠️ 参照のみ。① に customer.php / customerAction/customer_{category}.php が
//   実在するのでフォールバックしてよい。
//
// ⚠️⚠️ **登録するのは order と spec だけ。**
//   ① の customer.php は 'used' も許可しているが、CustomerRouter.tsx は
//   order / spec しか描画しない。登録していない category は ① へ転送される。
//
// ⚠️ SQL は shop/queries.ts と同じ内容にしてある（行が店舗か媒体かの違いだけ）。
//   ⚠️ 移植にあたり、① の customer_spec.php にあった誤り2つ
//     （契約の列の取り違え／販促費を事業で絞っていない）を直してある。
//     ① の PHP も同じ形に直した。**片方だけ直さないこと。**
// ---------------------------------------------------------------------------

const customerCategories: CustomerCategory[] = ['order', 'spec'];

for (const category of customerCategories) {
  register({
    request: 'customer',
    category,
    summary: `販促媒体別ランキングの初期データ（${category}）`,
    phpSource: `backend/src/handlers/customerAction/customer_${category}.php`,
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runCustomer(category);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
  // ⚠️ v2.2.326 期間のぶんだけ（GET）。予備は上の POST の customer（全件）
  register({
    request: 'customer_period',
    category,
    summary: `販促媒体別ランキング：開始月〜終了月の反響と販促費だけ（${category}。GET）`,
    phpSource: '（新規。PHP版なし。予備は POST の customer）',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runCustomerPeriod(category, ctx.body as Record<string, unknown>);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ---------------------------------------------------------------------------
// 地図（map/MapOrder.tsx / MapKaeru.tsx / MapResale.tsx）。2026-09-22 移植。
//
// ⚠️ 参照のみ。① に map.php / mapAction/map_{category}.php が実在するので
//   フォールバックしてよい。
//
// ⚠️⚠️ **3事業とも登録する。** ⚠️ MapRouter.tsx は order / spec / used を
//   すべて描画しており、① の map.php も3つを許可している。
//
// ⚠️⚠️ **画面は 2026-09-22 まで `axios` で ① の本番URLを直に叩いていた。**
//   ⚠️ ⚠️ **ローカルで開発していても本番DBを見ていた。**
//     ⚠️ 同時に `apiClient` 経由へ直してある。
// ---------------------------------------------------------------------------

const mapCategories: MapCategory[] = ['order', 'spec', 'used'];

for (const category of mapCategories) {
  register({
    request: 'map',
    category,
    summary: `地図の初期データ（${category}）`,
    phpSource: `backend/src/handlers/mapAction/map_${category}.php`,
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runMap(category);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ⚠️ v2.2.352 反響MAP の GET（features/map/points.ts）。座標とエリア別の件数だけを返す。事業は division（本文の category は使わない）
//   ① の express_proxy.php の2つのリストと db.php の GET_ALLOWED_REQUESTS に入れてある。⚠️ 予備は上の POST `map`
const MAP_GET: [string, string, (body: Record<string, unknown>) => Promise<{ httpStatus: number; body: Record<string, unknown> }>][] = [
  ['map_points', '反響MAP：条件に合うお客様の座標・エリア別の件数（反響日起算／実績日起算）', runMapPoints],
  ['map_options', '反響MAP：販促媒体・店舗の選択肢', runMapOptions],
];
for (const [request, summary, run] of MAP_GET) {
  register({
    request,
    summary,
    phpSource: '（新規。PHP版なし）',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await run(ctx.body as Record<string, unknown>);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ---------------------------------------------------------------------------
// SatBaseサマリー（header/SatBaseDatabase.tsx）。2026-09-22 新規。
//
// ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある。**
//   ⚠️ そのため express_proxy.php の
//     ⚠️ **expressProxyRequests() と expressProxyExclusive() の両方**に入れてある。
//
// ⚠️⚠️ **更新できるのは `ad_posted` と `instagram_posted` の2列だけ。**
//   ⚠️ ⚠️ **列名は features/satbase.ts の許可リストで弾いている。**
// ---------------------------------------------------------------------------

register({
  request: 'satbase_list',
  summary: 'SatBase の物件台帳の一覧（全件。絞り込みと並べ替えは画面）。v2.2.309 から satbase_page の予備',
  // ⚠️ 移植元は無い。⚠️ **最初から Express だけにある**（① に PHP は置かない）
  phpSource: '（新規。PHP版なし）',
  // ⚠️ v2.2.309 から Master だけ（画面がシステム管理の Master だけになった。お客様名の列があるため）
  auth: 'master',
  handler: async () => runSatbaseList(),
});

register({
  request: 'satbase_update',
  summary: '【書き込み】広告出稿状況 / Instagram投稿状況のトグルを更新する',
  // ⚠️ 移植元は無い。⚠️ **最初から Express だけにある**（① に PHP は置かない）
  phpSource: '（新規。PHP版なし）',
  // ⚠️ v2.2.309 から Master だけ（画面と同じ）
  auth: 'master',
  handler: async (ctx) =>
    runSatbaseUpdate({
      propertyId: Number(ctx.body.propertyId ?? 0),
      column: String(ctx.body.column ?? ''),
      value: Number(ctx.body.value ?? 0),
      staff: String(ctx.staff?.name ?? ''),
    }),
});

/**
 * v2.2.309 SatBaseサマリーを絞り込み・並べ替えて30件ずつ（GET。features/satbasePage.ts）。Master だけ。
 * ⚠️ ① に PHP ハンドラは無い（db.php の GET_ALLOWED_REQUESTS と express_proxy.php の2つのリストに入れてある）。画面は落ちたら POST の satbase_list（全件）に切り替える。
 */
register({
  request: 'satbase_page',
  summary: 'SatBase の物件台帳を絞り込み・並べ替えて少しずつ（offset・limit）。カードの数と選択肢も',
  phpSource: '（新規。PHP版なし。予備は POST の satbase_list）',
  auth: 'master',
  handler: async (ctx) => runSatbasePage(ctx.body),
});

/**
 * v2.2.311 土地仕入（建売営業のメニューの「土地仕入」。features/landAcquisition/。移行元は仕入KPI管理 v7.3）。
 * ⚠️ 担当事業（staff.shop）が spec・all の人だけ。移行元の取り込み（land:import）だけ Master。
 * ⚠️ 読み込み（land_*）は GET。⚠️ GET は roll を受けないので request ごとに名前を分けた。① の db.php の GET_ALLOWED_REQUESTS と
 *   express_proxy.php の2つのリストに入れてある。画面は GET が落ちたら同じ request を POST で送る（中身は同じ）。
 * ⚠️ 書き込みは POST の land:<roll>。
 */
const LAND_SHOPS = ['spec', 'all'];
const land = (run: (staff: AuthenticatedStaff, body: GatewayContext['body']) => Promise<LandResult>) =>
  async (ctx: GatewayContext) => {
    if (ctx.staff === null || !LAND_SHOPS.includes(ctx.staff.shop)) {
      ctx.res.status(403);
      return { status: 'error', message: 'この操作を行う権限がありません（建売営業の画面です）。' };
    }
    const result = await run(ctx.staff, ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  };
const LAND_PHP = '（新規。PHP版なし）';
register({ request: 'land_master', summary: '土地仕入: 担当者・エリア・選択肢・KPI の定義・反響ソース・設定と、ログイン中の人の担当', phpSource: LAND_PHP, auth: 'staff', handler: land((s) => runLandMaster(s)) });
register({ request: 'land_summary', summary: '土地仕入: 仕入ダッシュボード（KPI の実績・目標・達成率、返答期日アラート、案件化待ち、担当者別、月次推移、エリア別）', phpSource: LAND_PHP, auth: 'staff', handler: land((_s, body) => runLandSummary(body)) });
register({ request: 'land_deal_list', summary: '土地仕入: 仕入案件を絞り込み・並べ替えて少しずつ（offset・limit）', phpSource: LAND_PHP, auth: 'staff', handler: land((_s, body) => runLandDealList(body)) });
register({ request: 'land_deal_get', summary: '土地仕入: 仕入案件1件', phpSource: LAND_PHP, auth: 'staff', handler: land((_s, body) => runLandDealGet(body)) });
register({ request: 'land_vendor_list', summary: '土地仕入: 業者マスタを絞り込み・並べ替えて少しずつ（アプローチ・案件の数も）', phpSource: LAND_PHP, auth: 'staff', handler: land((_s, body) => runLandVendorList(body)) });
register({ request: 'land_vendor_get', summary: '土地仕入: 業者1社と、そのアプローチ履歴・案件', phpSource: LAND_PHP, auth: 'staff', handler: land((_s, body) => runLandVendorGet(body)) });
register({ request: 'land_approach_list', summary: '土地仕入: アプローチの記録を少しずつ（担当・月・種別・案件化待ち）', phpSource: LAND_PHP, auth: 'staff', handler: land((_s, body) => runLandApproachList(body)) });
register({ request: 'land_daily', summary: '土地仕入: 担当者×月の、まとめ入力・日報・日別の件数', phpSource: LAND_PHP, auth: 'staff', handler: land((_s, body) => runLandDaily(body)) });
register({ request: 'land_staff_candidates', summary: '土地仕入: 担当者に結び付けるスタッフの候補（担当事業が spec・all）', phpSource: LAND_PHP, auth: 'staff', handler: land(() => runLandStaffCandidates()) });
register({ request: 'land', roll: 'deal_save', summary: '【書き込み】土地仕入: 仕入案件を保存（送った項目だけ。ステータスを変えたら日付を埋める）', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandDealSave(s, body)) });
register({ request: 'land', roll: 'deal_delete', summary: '【書き込み】土地仕入: 仕入案件を消す（delete_flag）', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandDealDelete(s, body)) });
register({ request: 'land', roll: 'vendor_save', summary: '【書き込み】土地仕入: 業者を保存', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandVendorSave(s, body)) });
register({ request: 'land', roll: 'vendor_delete', summary: '【書き込み】土地仕入: 業者を業者マスタから外す（delete_flag）', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandVendorDelete(s, body)) });
register({ request: 'land', roll: 'approach_save', summary: '【書き込み】土地仕入: アプローチを保存', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandApproachSave(s, body)) });
register({ request: 'land', roll: 'approach_delete', summary: '【書き込み】土地仕入: アプローチを消す（delete_flag）', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandApproachDelete(s, body)) });
register({ request: 'land', roll: 'daily_save', summary: '【書き込み】土地仕入: まとめ入力（1日・1担当者に1件）', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandDailySave(s, body)) });
register({ request: 'land', roll: 'report_save', summary: '【書き込み】土地仕入: 日報（1日・1担当者に1本）', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandReportSave(s, body)) });
register({ request: 'land', roll: 'member_save', summary: '【書き込み】土地仕入: 担当者のスタッフとの結び付け・エリア・停止中', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandMemberSave(s, body)) });
register({ request: 'land_analysis', summary: '土地仕入: 仕入分析（ボトルネック診断・工程別転換率・達成率ヒートマップ・失注の要因・適正在庫）', phpSource: LAND_PHP, auth: 'staff', handler: land((_s, body) => runLandAnalysis(body)) });
register({ request: 'land_targets', summary: '土地仕入: 目標・月次入力（月間目標・手入力の実績・自動の実績・年間目標）', phpSource: LAND_PHP, auth: 'staff', handler: land((_s, body) => runLandTargets(body)) });
register({ request: 'land_review', summary: '土地仕入: 担当者の月次レビュー（新しい順に24か月）', phpSource: LAND_PHP, auth: 'staff', handler: land((_s, body) => runLandReview(body)) });
register({ request: 'land_settings_data', summary: '土地仕入: 仕入設定（年度・アラート・適正在庫・選択肢・反響ソース・KPI の定義・エリア・更新履歴）', phpSource: LAND_PHP, auth: 'staff', handler: land(() => runLandSettingsData()) });
register({ request: 'land', roll: 'target_save', summary: '【書き込み】土地仕入: 月間・年間目標（0 や空は消す）', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandTargetSave(s, body)) });
register({ request: 'land', roll: 'manual_save', summary: '【書き込み】土地仕入: 手入力の実績', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandManualSave(s, body)) });
register({ request: 'land', roll: 'review_save', summary: '【書き込み】土地仕入: 月次レビュー（担当者×月に1件）', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandReviewSave(s, body)) });
register({ request: 'land', roll: 'setting_save', summary: '【書き込み】土地仕入: 年度・返答期日の日数', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandSettingSave(s, body)) });
register({ request: 'land', roll: 'stock_save', summary: '【書き込み】土地仕入: 適正在庫（年度の行を入れ替える）', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandStockSave(s, body)) });
register({ request: 'land', roll: 'option_save', summary: '【書き込み】土地仕入: 選択肢（1つの種類をまるごと。消さずに止める）', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandOptionSave(s, body)) });
register({ request: 'land', roll: 'source_save', summary: '【書き込み】土地仕入: 反響ソース', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandSourceSave(s, body)) });
register({ request: 'land', roll: 'kpi_save', summary: '【書き込み】土地仕入: KPI の定義（新しい KPI は手入力だけ）', phpSource: LAND_PHP, auth: 'staff', handler: land((s, body) => runLandKpiSave(s, body)) });
register({ request: 'land', roll: 'import', summary: '【書き込み】土地仕入: 移行元（仕入KPI管理）の JSON を取り込む（記録を入れ替える。dryRun なら件数だけ）。Master だけ', phpSource: LAND_PHP, auth: 'master', handler: async (ctx) => {
  if (ctx.staff === null) return null;
  const result = await runLandImport(ctx.staff, ctx.body);
  if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
  return result.body;
} });

// ⚠️ 物件更新（CSV 取り込み）。v2.2.170 新規。⚠️ **Master だけ**（台帳を丸ごと書き換えるため）。
//   ⚠️ `dryRun: true` は件数を返すだけ（⚠️ 書かない）。
register({
  request: 'satbase_import',
  summary: '【書き込み】SatBase の CSV で物件台帳（satbase_property）を更新・追加する',
  phpSource: '（新規。PHP版なし）',
  auth: 'master',
  handler: async (ctx) =>
    runSatbaseImport({
      rows: ctx.body.rows,
      lines: ctx.body.lines,
      dryRun: ctx.body.dryRun === true,
    }),
});

// ---------------------------------------------------------------------------
// Google クチコミの取得（projects/sync から呼ばれる。画面は無い）
//
// ⚠️⚠️ **① に PHP ハンドラは無い。** 以前は post_review.php / shop_review.php が
//   あったが現行の backend/src/handlers/ から消えている
//   （backup/back/20260625/api/actions/ にだけ残っている）。
//   ⚠️ そのため express_proxy.php の expressProxyExclusive() に入れてある。
//     転送に失敗したら 502 で終わり、① で二重に実行されることはない。
//
// ⚠️ `list` は参照、`save` は書き込み。roll で分けている。
//
// ⚠️⚠️ **Places API はクチコミを最大5件しか返さない。**
//   毎回5件取って、まだ持っていないものだけを足していく運用である。
//   突き合わせは features/googleReview.ts が行う（sync 側ではない）。
// ---------------------------------------------------------------------------

/**
 * ⚠️⚠️ **auth: 'none' にしている理由**
 *   呼び出し元は projects/sync（無人のバッチ）で、**認証ヘッダを送らない**
 *   （utils/postGateway.ts は Content-Type しか付けない）。
 *   移植元の post_review.php も認証していなかった。
 *   ⚠️ 'staff' にすると sync から一切叩けなくなる。
 *
 * ⚠️⚠️ **書き込み（save）なのに認証が無いことは認識しておくこと。**
 *   他の sync 経由の request（suumo_db_order など）も同じ状態で、
 *   認証強化は移行と分けて一括で行う方針である
 *   （GATEWAY_REQUIRE_AUTH で切り替えられる）。
 */
register({
  request: 'google_review',
  roll: 'list',
  summary: 'Google クチコミ取得の対象店舗と Place ID（本文は返さない）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runGoogleReviewList();
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️ 口コミ集計画面（header/GoogleReview.tsx）用。
 *   ⚠️ `list` とは別物である。あちらは sync 専用で本文を返さない。
 *   ⚠️ こちらは画面から呼ぶので auth: 'staff'（sync は呼ばない）。
 */
register({
  request: 'google_review',
  roll: 'summary',
  summary: '口コミ集計画面の初期データ（クチコミ本文＋店舗マスタ）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runGoogleReviewSummary();
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'google_review',
  roll: 'save',
  summary: '【書き込み・フォールバック禁止】Google クチコミの保存（増えた分だけ追記）',
  phpSource: '(Express のみ。PHPハンドラは無い)',
  // ⚠️ 上の list と同じ理由で 'none'。sync は認証ヘッダを送らない
  auth: 'none',
  handler: async (ctx) => {
    const result = await runGoogleReviewSave(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// キャンペーンフォーム（form_table）
//
// ⚠️⚠️ **移植元は dashboard のゲートウェイではない別API**である。
//   `https://khg-marketing.info/api/` の index.php で、
//   ルーティングに `request` ではなく **`Authorization` ヘッダ**を使っていた
//   （`Authorization: form_list` 等）。
//
//   対応:
//     form_list     → campaign_form:list
//     form_edit     → campaign_form:detail
//     form_post     → campaign_form:insert
//     form_update   → campaign_form:update
//     form_database → campaign_form:master
//     form_get      → campaign_form:public   ⚠️ 認証なし
//     form_register → campaign_form:entry    ⚠️ 認証なし・書き込み
//
// ⚠️ 公開フォーム（272件）は各ブランドサイトの `form/api/index.php` を経由して届く。
//   ⚠️ そちらの `$targetUrl` を ② へ向けると切り替わる（**8ファイルの1行**）。
//   ⚠️ 問題があれば1行戻すだけで元に戻せる。
// ---------------------------------------------------------------------------

register({
  request: 'campaign_form',
  roll: 'list',
  summary: 'キャンペーンフォームの一覧（ブランド別）',
  phpSource: 'khg-marketing.info/api/index.php (Authorization: form_list)',
  auth: 'staff',
  handler: async (ctx) => runCampaignFormList(ctx.body),
});

register({
  request: 'campaign_form',
  roll: 'detail',
  summary: 'キャンペーンフォーム1件の設定（編集用）',
  phpSource: 'khg-marketing.info/api/index.php (Authorization: form_edit)',
  auth: 'staff',
  handler: async (ctx) => runCampaignFormDetail(ctx.body),
});

register({
  request: 'campaign_form',
  roll: 'insert',
  summary: '【書き込み】キャンペーンフォームの新規登録',
  phpSource: 'khg-marketing.info/api/index.php (Authorization: form_post)',
  auth: 'staff',
  handler: async (ctx) => runCampaignFormInsert(ctx.body),
});

register({
  request: 'campaign_form',
  roll: 'update',
  summary: '【書き込み】キャンペーンフォームの更新',
  phpSource: 'khg-marketing.info/api/index.php (Authorization: form_update)',
  auth: 'staff',
  handler: async (ctx) => runCampaignFormUpdate(ctx.body),
});

register({
  request: 'campaign_form',
  roll: 'master',
  summary: 'ブランドごとのフォーム既定値（form_database）',
  phpSource: 'khg-marketing.info/api/index.php (Authorization: form_database)',
  auth: 'staff',
  handler: async (ctx) => runCampaignFormMaster(ctx.body),
});

/**
 * ⚠️⚠️ **公開フォームの初期表示。認証なし。**
 *   ⚠️ 移植元は `SELECT *` で **mail_to / mail_cc をブラウザへ返していた**。
 *     フォームのソースを見れば誰でも通知先が読めた。
 *   ⚠️ こちらは表示に必要な列だけを返す。**通知先を返さないこと。**
 */
register({
  request: 'campaign_form',
  roll: 'public',
  summary: '【認証なし】公開フォームの設定（通知先は返さない）＋表示記録',
  phpSource: 'khg-marketing.info/api/index.php (Authorization: form_get)',
  auth: 'none',
  handler: async (ctx) => runCampaignFormPublic(ctx.body),
});

/**
 * ⚠️⚠️ **公開フォームからの反響受付。認証なしの書き込み口である。**
 *   ⚠️ 社外の誰でも、ブラウザでも curl でも叩ける。
 *   ⚠️ 防御は3つ:
 *     1. middlewares/publicFormRateLimit.ts … IP単位の流量制限
 *     2. features/campaignForm/entry.ts     … 全項目の長さ制限・通知先はDBから
 *     3. CORS（app.ts）
 *   ⚠️ CORS はブラウザの仕組みで curl には効かない。防御として数えないこと。
 *
 * ⚠️ 各ブランドサイトが別オリジンなので、本番の CORS_ORIGINS への追加が必要。
 *   ⚠️ ただし**経由するのは各サイトの form/api/index.php（サーバー間通信）**なので、
 *     プロキシのままなら CORS は関係しない。
 */
register({
  request: 'campaign_form',
  roll: 'entry',
  summary: '【書き込み・認証なし】公開フォームからの反響受付（inquiry_customer）',
  phpSource: 'khg-marketing.info/api/index.php (Authorization: form_register)',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runCampaignFormEntry(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️⚠️ **見学クラウド（www.ie-miru.jp）の予約受付。認証なしの書き込み口である。**
 *   ⚠️ 見学クラウドの完了画面の GTM（gtm_reserve_send.html）が `sendBeacon` などでフォーム形式で送ってくる。
 *   ⚠️ 防御は campaign_form:entry と同じ（publicFormRateLimit の流量制限・全項目の長さ制限・通知先はコード内の表）。
 *   ⚠️ 本番の CORS_ORIGINS に `https://www.ie-miru.jp` が要る（無いと fetch / XHR に回ったとき応答を読めず、二重送信やエラー表示になりうる）。
 */
register({
  request: 'kengaku_cloud',
  roll: 'entry',
  summary: '【書き込み・認証なし】見学クラウドの予約受付（inquiry_customer）',
  phpSource: 'khg-marketing.info/api/kengakuCloud/all/index.php',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runKengakuCloudEntry(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️⚠️ **事前アンケート（khg-marketing.info/survey_<ブランド>/）の回答受付。認証なしの書き込み口である。**（v2.2.207）
 *   ⚠️ 防御は campaign_form:entry と同じ（publicFormRateLimit の流量制限・全項目の長さ制限・通知先はコード内の表）。
 *   ⚠️ ブラウザから ② へ直接送る（① の PHP を通らない）。本番の CORS_ORIGINS に https://khg-marketing.info が要る（2026-10-22 時点で許可済み）。
 *   ⚠️ 本文に `category` を入れないこと（ゲートウェイの鍵に入る）。
 */
register({
  request: 'before_survey_entry',
  summary: '【書き込み・認証なし】事前アンケートの回答受付（before_survey）＋通知メール',
  phpSource: '(Express のみ。旧: survey_<ブランド>/thanks.php のメール → GAS Pre_survey)',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runBeforeSurveyEntry(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️ v2.2.328 事前アンケートの合い札（ページを開いた証明。features/beforeSurvey/guard.ts）。
 *   ページを開いたときに受け取り、回答と一緒に送る。② で「開いてから 20 秒以上・24 時間以内」を確かめる。
 *   ⚠️ 画面は ② へ直接 POST する（before_survey_entry と同じ道。② は GET を直接受けない）。⚠️ 中身は時刻と署名だけ（個人情報なし）
 */
register({
  request: 'before_survey_token',
  summary: '【認証なし・読み込み】事前アンケートの合い札（開いた時刻の署名）',
  phpSource: '(Express のみ)',
  auth: 'none',
  handler: async () => ({ status: 'ok', token: issueFormToken() }),
});

/**
 * 面談アンケート（survey。khg-marketing.info/survey/）のスタッフの画面（v2.2.257。features/survey/staff.ts）。
 *   ⚠️ 移植元は旧 API（`/dashboard/api/` の demand: survey_list・staff_list）。旧 API は固定の合い言葉だけで通していた。
 *   ⚠️ auth: 'staff'。survey は Dashboard と同じ khg-marketing.info にあり、Dashboard のトークンで ① を通して届く
 *     （⚠️ express_proxy.php の expressProxyRequests() と expressProxyExclusive() の両方に入れてある）。
 *   ⚠️ 店舗の一覧は今ある `shop_list` を使う。
 */
register({
  request: 'interview_survey', roll: 'customers',
  summary: '面談アンケート：検索の一覧（customers の name・id・shop・register・staff）',
  phpSource: '(Express のみ。旧 API demand: survey_list。現行 backend/ に PHP ハンドラは無い)',
  auth: 'staff',
  handler: async () => runSurveyCustomers(),
});
register({
  request: 'interview_survey', roll: 'staff',
  summary: '面談アンケート：担当の一覧（staff_list の id・name・pg_id・shop・category・period）',
  phpSource: '(Express のみ。旧 API demand: staff_list。現行 backend/ に PHP ハンドラは無い)',
  auth: 'staff',
  handler: async () => runSurveyStaff(),
});
register({
  request: 'interview_survey', roll: 'link',
  summary: '面談アンケート：お客様用 QR のリンクの署名（7日間有効）',
  phpSource: '(Express のみ。v2.2.257 新規)',
  auth: 'staff',
  handler: async (ctx) => runSurveyLink(ctx.body as Record<string, unknown>),
});

/**
 * ⚠️⚠️ **面談アンケートのお客様の画面（QR から開く）。認証なしの読み書き口である。**（v2.2.257。features/survey/public.ts）
 *   ⚠️ お客様の情報の読み込みと、お客様の記録の上書きは、QR の URL の署名（interview_survey:link が作る。7日間）があるときだけ。
 *   ⚠️ 署名が使えなくても回答の行は保存する（お客様が送れない事態を避ける。利用者の指示）。
 *   ⚠️ ブラウザから ② へ直接送る（before_survey_entry と同じ。本番の CORS_ORIGINS に https://khg-marketing.info が要る。許可済み）。
 *   ⚠️ 保存（before・after）の流量の上限は publicFormRateLimit.ts。⚠️ 本文に `category` を入れないこと（ゲートウェイの鍵に入る）。
 */
register({
  request: 'interview_survey_public', roll: 'master',
  summary: '【認証なし・署名で絞る】面談アンケート：お客様情報の初期値（master_data の23列）',
  phpSource: '(Express のみ。旧 API demand: master_data_for_survey は全列・誰でも読めた)',
  auth: 'none',
  handler: async (ctx) => runSurveyPublicMaster(ctx.body as Record<string, unknown>),
});
register({
  request: 'interview_survey_public', roll: 'staff',
  summary: '【認証なし】面談アンケート：その店舗の担当の名前',
  phpSource: '(Express のみ。旧 API demand: staff_list)',
  auth: 'none',
  handler: async (ctx) => runSurveyPublicStaff(ctx.body as Record<string, unknown>),
});
register({
  request: 'interview_survey_public', roll: 'before',
  summary: '【書き込み・認証なし】面談前アンケートの保存（before_interview。署名があれば customers・master_data も）',
  phpSource: '(Express のみ。旧: survey/api/ の before_interview。⚠️ survey/api/ は sync が使うので残す)',
  auth: 'none',
  handler: async (ctx) => runSurveyPublicBefore(ctx.body as Record<string, unknown>),
});
register({
  request: 'interview_survey_public', roll: 'after',
  summary: '【書き込み・認証なし】面談後アンケートの保存（after_interview。署名があれば customers も）',
  phpSource: '(Express のみ。旧: survey/api/ の after_interview)',
  auth: 'none',
  handler: async (ctx) => runSurveyPublicAfter(ctx.body as Record<string, unknown>),
});

/**
 * ⚠️⚠️ **ホームページの会員登録（KH・2L・なごみ・JH）の取り込み。書き込み口である。**（v2.2.209）
 *   ⚠️ 送ってくるのは GAS（MEMBERtoDashboard）。スタッフのトークンは無いので auth は none、
 *     代わりに合い言葉（MEMBER_ENTRY_KEY）を本文の `key` で確かめる。
 *   ⚠️ GAS は ② に届かなければ ① の handlers/member_entry.php へ送り直す（同じ処理）。
 *   ⚠️ 同じ inquiry_id は二度入らない（2回目は status: exists）。① の転送が二度届いても安全。
 *   ⚠️ GATEWAY_REQUIRE_AUTH を true にすると止まる（GAS はスタッフのトークンを持たない）。
 */
register({
  request: 'member_entry',
  summary: '【書き込み・合い言葉】ホームページの会員登録の取り込み（inquiry_customer）',
  phpSource: 'khg-marketing.info/api/member.php（handlers/member_entry.php に作り直し）',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runMemberEntry(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});
/**
 * ⚠️ v2.2.355 会員登録のお客様の住所に建物名を足す（GAS MEMBERaddressBackfill。1回きりの補完）。合い言葉は member_entry と同じ。
 *   ⚠️ ② だけ（① に PHP 版は無い）。dry_run '1' で件数だけを返す。
 */
register({
  request: 'member_address_backfill',
  summary: '【書き込み・合い言葉】会員登録のお客様の住所（master_data.full_address・inquiry_customer.building）に建物名を足す',
  phpSource: '（新規。PHP版なし）',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runMemberAddressBackfill(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️⚠️ **ハウジングバザールの問い合わせの取り込み。書き込み口である。**（v2.2.210）
 *   ⚠️ 送ってくるのは GAS（HousingBtoDashboard）。⚠️ 合い言葉は member_entry と同じ MEMBER_ENTRY_KEY（本文の `key`）。
 *   ⚠️ GAS は ② に届かなければ ① の handlers/housing_bazar_entry.php へ送り直す（同じ処理）。
 *   ⚠️ 同じ inquiry_id は二度入らない（2回目は status: exists）。① の転送が二度届いても安全。
 */
register({
  request: 'housing_bazar_entry',
  summary: '【書き込み・合い言葉】ハウジングバザールの問い合わせの取り込み（inquiry_customer）',
  phpSource: 'khg-marketing.info/api/portal.php（誤って消えた。handlers/housing_bazar_entry.php に作り直し）',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runHousingBazarEntry(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️⚠️ **カゴスマ・タテルヤの資料送付／イベント参加リクエストの取り込み。書き込み口である。**（v2.2.211）
 *   ⚠️ 送ってくるのは GAS（KagosumatoDashboard）。⚠️ 合い言葉は member_entry と同じ MEMBER_ENTRY_KEY（本文の `key`）。
 *   ⚠️ GAS は ② に届かなければ ① の handlers/kagosuma_entry.php へ送り直す（同じ処理）。
 *   ⚠️ 同じ inquiry_id は二度入らない（2回目は status: exists）。① の転送が二度届いても安全。
 */
register({
  request: 'kagosuma_entry',
  summary: '【書き込み・合い言葉】カゴスマ・タテルヤの反響の取り込み（inquiry_customer）',
  phpSource: 'khg-marketing.info/api/portal.php（誤って消えた。handlers/kagosuma_entry.php に作り直し）',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runKagosumaEntry(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️⚠️ **土地新着ネットの新規会員登録の取り込み。書き込み口である。**（v2.2.212）
 *   ⚠️ 送ってくるのは GAS（TochishinchakuToDashboard）。⚠️ 合い言葉は member_entry と同じ MEMBER_ENTRY_KEY（本文の `key`）。
 *   ⚠️ GAS は ② に届かなければ ① の handlers/tochishinchaku_entry.php へ送り直す（同じ処理）。
 *   ⚠️ 同じ inquiry_id（と、同じ日の同じ人）は二度入らない（2回目は status: exists）。① の転送が二度届いても安全。
 */
register({
  request: 'tochishinchaku_entry',
  summary: '【書き込み・合い言葉】土地新着ネットの新規会員登録の取り込み（inquiry_customer）',
  phpSource: 'khg-marketing.info/api/（誤って消えた。handlers/tochishinchaku_entry.php に作り直し）',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runTochishinchakuEntry(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️⚠️ **マイホームズの新規リード通知の取り込み。書き込み口である。**（v2.2.214）
 *   ⚠️ 送ってくるのは GAS（MyhomestoDashboard）。⚠️ 合い言葉は member_entry と同じ MEMBER_ENTRY_KEY（本文の `key`）。
 *   ⚠️ GAS は ② に届かなければ ① の handlers/myhomes_entry.php へ送り直す（同じ処理）。
 *   ⚠️ 同じ inquiry_id（と、同じ日の同じ人）は二度入らない（2回目は status: exists）。① の転送が二度届いても安全。
 */
register({
  request: 'myhomes_entry',
  summary: '【書き込み・合い言葉】マイホームズの新規リード通知の取り込み（inquiry_customer）',
  phpSource: 'khg-marketing.info/api/（Authorization: 4081Kokubu_myhomes。誤って消えた。handlers/myhomes_entry.php に作り直し）',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runMyhomesEntry(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * オーナーズハウス募集の一覧（Dashboard の「反響管理 → オーナーズハウス募集」）。（v2.2.215）
 *   ⚠️ フォームからの受付は ① の handlers/owners_house_application.php（写真を含むので ② には無い）。
 *   ⚠️ ① に PHP ハンドラは無い → express_proxy の expressProxyExclusive() にも入れてある（落ちたとき 502）。
 */
register({
  request: 'owners_house_application_list',
  summary: 'オーナーズハウス募集の一覧（owners_house_application）',
  phpSource: '(Express のみ)',
  auth: 'staff',
  handler: async () => listOwnersHouseApplications(),
});

/**
 * ⚠️⚠️ **オーナーズハウス募集の過去の通知メールの取り込み。書き込み口である。**（v2.2.215）
 *   ⚠️ 送ってくるのは GAS（OwnersHouseMailImport）。⚠️ 合い言葉は member_entry と同じ MEMBER_ENTRY_KEY（本文の `key`）。
 *   ⚠️ 同じメール（Gmail の ID）は二度入らない（2回目は status: exists）。
 */
register({
  request: 'owners_house_application_import',
  summary: '【書き込み・合い言葉】オーナーズハウス募集の過去メールの取り込み（owners_house_application）',
  phpSource: '(Express のみ)',
  auth: 'none',
  handler: async (ctx) => {
    const result = await importOwnersHouseApplication(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️⚠️ **LIFULL HOME'S の査定依頼メール → 売り反響（brokerage_listings の kind = leads）。書き込み口である。**（v2.2.236）
 *   ⚠️ 送ってくるのは GAS（HomesSaleAssessmentToDashboard。5分おき・newer_than:1d）。⚠️ 合い言葉は MEMBER_ENTRY_KEY（本文の `key`）。
 *   ⚠️ 同じ査定ID・前後90日に同じ電話番号の売り反響があれば入れない（status: exists）。features/realty/homesAssessment.ts
 */
register({
  request: 'homes_sale_assessment_entry',
  summary: "【書き込み・合い言葉】LIFULL HOME'S の査定依頼メールを売り反響に登録（brokerage_listings）",
  phpSource: '(Express のみ)',
  auth: 'none',
  handler: async (ctx) => {
    const result = await importHomesAssessment(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️⚠️ **ALLGRIT の事前アンケートのメール → 反響（inquiry_customer）の remarks の末尾に足す。書き込み口である。**（v2.2.318）
 *   ⚠️ 送ってくるのは GAS（AllgritOrderSurveyMail。5分おき・newer_than:1d）。⚠️ 合い言葉は MEMBER_ENTRY_KEY（本文の `key`）。
 *   ⚠️ 反響がまだ無ければ何もしない（status: not_found）。同じメールは二度足さない（status: exists）。features/list/allgritSurvey.ts
 */
register({
  request: 'allgrit_order_survey',
  summary: '【書き込み・合い言葉】ALLGRIT の事前アンケートのメールを反響内容に足す（inquiry_customer.remarks）',
  phpSource: '(Express のみ)',
  auth: 'none',
  handler: async (ctx) => {
    const result = await appendAllgritSurvey(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️⚠️ **一時的な書き込み口（v2.2.331）。** 通知メールの「年齢：」を、メールアドレスが一致する顧客台帳（注文）と反響一覧に入れる。
 *   ⚠️ 送ってくるのは GAS（backend/scripts/gas/AgeBackfill.gs。過去500日を1回だけ）。⚠️ 合い言葉は MEMBER_ENTRY_KEY（本文の `key`）。
 *   ⚠️ 取り込みが終わったら消してよい（features/customerAgeImport.ts とこの登録）。
 */
register({
  request: 'age_backfill_import',
  summary: '【一時・書き込み・合い言葉】通知メールの年齢を顧客台帳（注文）と反響一覧に入れる（current_age）',
  phpSource: '(Express のみ)',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runAgeBackfillImport(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️⚠️ **簡単見積もり（2L・JH）の反響受付。認証なしの書き込み口である。**（v2.2.216）
 *   ⚠️ 中身は campaign_form:entry（見積もりの3キャンペーンだけ受ける）。⚠️ publicFormRateLimit の対象。
 *   ⚠️ ② に届かないとき送り元は ① の handlers/estimate_entry.php へ送り直す（① の campaign_form.php を使う）。
 */
register({
  request: 'estimate_entry',
  summary: '【書き込み・認証なし】簡単見積もり（2L・JH）の反響受付（inquiry_customer）',
  phpSource: 'khg-marketing.info/api/（Authorization: registration, request: homepage。消えた）→ handlers/estimate_entry.php',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runEstimateEntry(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * ⚠️⚠️ **オーナーズハウスの見学予約。認証なしの書き込み口である。**（v2.2.216）
 *   ⚠️ publicFormRateLimit の対象。⚠️ 社内通知の宛先はコードの表から（リクエストの値は使わない）。
 *   ⚠️ ② に届かないとき送り元は ① の handlers/owners_house_reservation.php へ送り直す（同じ処理）。
 */
register({
  request: 'owners_house_reservation',
  summary: '【書き込み・認証なし】オーナーズハウスの見学予約（inquiry_customer）',
  phpSource: 'khg-marketing.info/api/（Authorization: registration, request: owners_house。消えた）→ handlers/owners_house_reservation.php',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runOwnersHouseReservation(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * オーナーズハウス・モデルハウスの物件（ownershouse）。読み取りだけ・認証なし（公開の物件情報）。（v2.2.283）
 *   ⚠️ 読むのは react/owners_house（ブラウザから直接）。① に PHP ハンドラは無い（予備なし。利用者の判断）。
 *   ⚠️ features/ownersHouse/houses.ts
 */
register({
  request: 'owners_house_list',
  summary: 'オーナーズハウス・モデルハウスの物件一覧（ownershouse。flag = 1）',
  phpSource: 'kh-house.jp/owners_house/api/（request: owners_house）',
  auth: 'none',
  handler: async (ctx) => {
    const result = await listOwnersHouses();
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'owners_house_detail',
  summary: 'オーナーズハウス・モデルハウスの物件1件（ownershouse。本文の id）',
  phpSource: 'kh-house.jp/owners_house/api/（request: owners_id）',
  auth: 'none',
  handler: async (ctx) => {
    const result = await getOwnersHouse((ctx.body ?? {}) as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * オーナーズハウスの管理画面（Dashboard の「オーナーズハウス」）。（v2.2.284）features/ownersHouse/admin.ts
 *   ⚠️ ① に PHP ハンドラは無い（② だけ）→ express_proxy の2つの一覧に入れてある。
 */
register({
  request: 'owners_house_admin_list',
  summary: 'オーナーズハウスの管理画面の一覧（ownershouse 全件・注文事業の店舗・lg_code）',
  phpSource: '(Express のみ)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await listOwnersHouseAdmin();
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/** ⚠️ v2.2.324: 上の一覧を絞って30件ずつ（GET。features/ownersHouse/adminPage.ts）。予備は POST の owners_house_admin_list */
register({
  request: 'owners_house_admin_page',
  summary: 'オーナーズハウスの管理画面の一覧を30件ずつ（種別・公開・都道府県・キーワードで絞る）。選択肢と KPI は最初のページだけ',
  phpSource: '（新規。PHP版なし。予備は POST の owners_house_admin_list）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runOwnersHouseAdminPage((ctx.body ?? {}) as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'owners_house_admin_save',
  summary: '【書き込み】オーナーズハウスの物件1件の保存（ownershouse）',
  phpSource: '(Express のみ)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await saveOwnersHouseAdmin(ctx.staff, (ctx.body ?? {}) as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * オーナーズハウスの画像1枠の登録・入れ替え・削除（v2.2.285）。features/ownersHouse/images.ts
 *   ⚠️ 画像は ② の owners-house-img ボリュームに置く（① には置かない）。⚠️ ① に PHP ハンドラは無い（② だけ）。
 */
register({
  request: 'owners_house_admin_image',
  summary: '【書き込み】オーナーズハウスの画像1枠の登録・削除（ownershouse.img_1〜img_14 と ② の置き場）',
  phpSource: '(Express のみ)',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await saveOwnersHouseImage(ctx.staff, (ctx.body ?? {}) as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// 他社広告ライブラリ（meta_ads）
//
// ⚠️⚠️ **移植元は1つの request で読み書きを兼ねていた**
//   （backend/src/handlers/meta_ads.php。`id` があれば更新、無ければ一覧）。
//   ⚠️ そのため ① の許可リストに **request 名だけで載せてはいけない。**
//     載せると書き込みまで ② へ流れ、PHP 側と二重に走る経路ができる。
//   ⚠️ roll で分けてある。許可リストにも roll 込みで書くこと。
// ---------------------------------------------------------------------------

register({
  request: 'meta_ads',
  roll: 'list',
  summary: '他社広告ライブラリの一覧（バナー・広告主・エリア）',
  phpSource: 'backend/src/handlers/meta_ads.php',
  auth: 'staff',
  handler: async () => runMetaAdsList(),
});

register({
  request: 'meta_ads',
  roll: 'bookmark',
  summary: '【書き込み】他社広告のブックマーク',
  phpSource: 'backend/src/handlers/meta_ads.php',
  auth: 'staff',
  handler: async (ctx) => runMetaAdsBookmark(ctx.body),
});

/**
 * ⚠️⚠️ **他社広告の取り込み。書き込み口である。**（v2.2.230）
 *   ⚠️ 送ってくるのは拡張機能 extensions/meta（scraper.ts が押す「自社DBに保存」）。スタッフのトークンは無いので auth は none、
 *     代わりに合い言葉（META_SCRAPER_KEY）を本文の `key` で確かめる。
 *   ⚠️ 拡張機能は ② に届かない・5xx なら ① の handlers/meta_scrape.php へ送り直す（同じ処理）。同じ広告は二度入らない（skipped）。
 *   ⚠️ 画像は ① の meta_scrape_image へ渡して ① の dashboard/img/meta/ に置く（features/metaAds/scrape.ts）。
 *   ⚠️ ① の許可リスト（express_proxy.php）には入れない（拡張機能は ② へ直接送る。① に届いたものは ① が処理する予備）。
 */
register({
  request: 'meta_scrape',
  summary: '【書き込み・合い言葉】他社広告（Meta 広告ライブラリ）の取り込み（meta_ads・画像は ①）',
  phpSource: 'khg-marketing.info/api/meta/（handlers/meta_scrape.php に作り直し）',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runMetaScrape(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// 失注一覧
//
// ⚠️ 参照のみ。⚠️ ① に PHP ハンドラが実在するので、
//   転送に失敗しても ① へ自動フォールバックして動く。
//
// ⚠️⚠️ **移植元は master_data を全件返していた。**
//   ⚠️ 画面が受け取ったあとで失注だけに絞っていたため、
//     使わない行まで送っていた。⚠️ ここでは SQL 側で絞る。
// ---------------------------------------------------------------------------

register({
  request: 'lostList',
  summary: '失注一覧（未入力の失注理由・失注先の確認用）',
  phpSource: 'backend/src/handlers/lostList.php',
  auth: 'staff',
  handler: async () => runLostList(),
});

// ---------------------------------------------------------------------------
// 競合サマリー
//
// ⚠️ 参照のみ。⚠️ ① に PHP ハンドラが実在する（competitor.php）ので、
//   転送に失敗しても ① へ自動フォールバックして動く。
//
// ⚠️⚠️ **`master_data` に勝因・敗因の5列が必要**（v2.2.136 の SQL）。
//   ⚠️ 無いと `Unknown column` になり、⚠️ **② も ① も同じように失敗する。**
// ---------------------------------------------------------------------------

register({
  request: 'competitor',
  summary: '競合サマリー（競合他社別の総数・契約・失注・追客）',
  phpSource: 'backend/src/handlers/competitor.php',
  auth: 'staff',
  handler: async () => runCompetitor(),
});
// ⚠️ v2.2.330 競合サマリーを30件ずつ・カードを20件ずつ（GET。② だけ。予備は上の POST の competitor）
register({
  request: 'competitor_summary',
  summary: '競合サマリーの行を30件ずつ（総数・契約・失注・勝率・追客中）。総数行・選択肢は最初のページだけ',
  phpSource: '（新規。PHP版なし。予備は POST の competitor）',
  auth: 'staff',
  handler: async (ctx) => runCompetitorSummaryPage(ctx.body),
});
// ⚠️ v2.2.332 チームサマリー（注文・建売。GET・② だけ・部品ごと。features/teamSummary/。予備は無い＝新しい画面）
const TEAM_SUMMARY: [string, string, (body: Record<string, unknown>) => Promise<{ httpStatus: number; body: Record<string, unknown> }>][] = [
  ['team_summary_options', 'チームサマリー：課・店舗・今の期', runTeamSummaryOptions],
  ['team_summary_medium', 'チームサマリー：販促媒体ごとの歩留まり（実績日起算）と単価（反響日起算）', runTeamSummaryMedium],
  ['team_summary_campaign', 'チームサマリー：キャンペーンごとの歩留まり（実績日起算）', runTeamSummaryCampaign],
  ['team_summary_monthly', 'チームサマリー：月ごとの実績と契約目標・達成率', runTeamSummaryMonthly],
  ['team_summary_staff', 'チームサマリー：担当者ごと・月ごとの来場・次アポ・契約（商談記録）', runTeamSummaryStaff],
  ['team_summary_persona', 'チームサマリー：ペルソナ（年代・総予算・年収・重視項目）ごとの歩留まり', runTeamSummaryPersona],
  // ⚠️ v2.2.355 Meta 広告（課・店舗の広告セットを店舗名で LIKE。features/teamSummary/meta.ts）
  ['team_summary_meta', 'チームサマリー：Meta 広告の費用・表示・クリック・着地・CV（広告ごと）', runTeamSummaryMeta],
  ['team_summary_market', 'チームサマリー：市況情報（商圏の市町村ごとの人口・世帯・着工と自社の反響・来場・契約・着工）', runTeamSummaryMarket],
];
for (const [request, summary, run] of TEAM_SUMMARY) {
  register({
    request,
    summary,
    phpSource: '（新規。PHP版なし）',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await run(ctx.body as Record<string, unknown>);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}
register({
  request: 'competitor_cards',
  summary: '競合サマリーの契約・失注のカードを20件ずつ（お客様名・担当は返さない）',
  phpSource: '（新規。PHP版なし。予備は POST の competitor）',
  auth: 'staff',
  handler: async (ctx) => runCompetitorCardsPage(ctx.body),
});

// ---------------------------------------------------------------------------
// キャンペーン別集計
//
// ⚠️ 参照のみ。⚠️ ① に PHP ハンドラが実在する（campaignSummary.php）ので、
//   転送に失敗しても ① へ自動フォールバックして動く。
//
// ⚠️ 絞り込みは画面側にある。⚠️ ここは移植元と同じく全件返す。
//   ⚠️ 期間の起点が画面側の定数なので、SQL に写すと食い違う。
// ---------------------------------------------------------------------------

register({
  request: 'campaignSummary',
  summary: 'キャンペーン別の反響〜契約の集計',
  phpSource: 'backend/src/handlers/campaignSummary.php',
  auth: 'staff',
  handler: async () => runCampaignSummary(),
});

/**
 * v2.2.320 キャンペーンサマリーを期間の分だけ ② で数える（GET。features/campaignSummaryPage.ts）。
 * ⚠️ GET は roll を受けないので request を2つに分けた。① の db.php の GET_ALLOWED_REQUESTS と express_proxy.php の2つのリストに入れてある。
 * ⚠️ 画面は GET が落ちたら今までの POST（campaignSummary）で全件を読み、画面で数える。
 */
register({
  request: 'campaign_summary',
  summary: 'キャンペーンサマリーの集計の行を30行ずつ（キャンペーンごと／ブランド・店舗ごと）。合計と店舗の一覧は最初のページだけ',
  phpSource: '（新規。PHP版なし。予備は POST の campaignSummary）',
  auth: 'staff',
  handler: async (ctx) => runCampaignSummaryPage(ctx.body),
});
register({
  request: 'campaign_summary_customers',
  summary: 'キャンペーンサマリーの数字を押したときの顧客の一覧（RankOrder の「案件詳細」と同じ列）',
  // ⚠️ 予備は無い（今までの POST の campaignSummary は顧客の名前などを返さないため）。② に届かないときは画面が一覧を出せないと伝える
  phpSource: '（新規。PHP版なし。② だけ）',
  auth: 'staff',
  handler: async (ctx) => runCampaignSummaryCustomers(ctx.body),
});

// ---------------------------------------------------------------------------
// 月次日報（header/DailyReports.tsx）。v2.2.174 で移植。
//
// ⚠️ 参照のみ。⚠️ ① に PHP ハンドラが実在する（daily_report.php）ので、
//   転送に失敗しても ① へ自動フォールバックして動く（⚠️ expressProxyExclusive には入れない）。
// ⚠️⚠️ 1つの事業 × 1か月分だけを返す（⚠️ 全件を返す形に戻さない）。
// ⚠️ 事業・月が正しくなければ 400（PHP と同じ）。
// ---------------------------------------------------------------------------

register({
  request: 'daily_report',
  summary: '月次日報（1事業 × 1か月の反響・架電・面談ログ）',
  phpSource: 'backend/src/handlers/daily_report.php',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runDailyReport(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// ブラックリスト名簿の編集（header/EditBlackList.tsx）
//
// ⚠️⚠️ **`black_list` テーブル（名簿）と、反響の `black` タグは別物。**
//   ⚠️ タグ側は features/list/ が扱う。ここは名簿そのものである。
//
// ⚠️⚠️ **insert / update は書き込みだが `expressProxyExclusive` には入れない。**
//   ⚠️ ① に PHP ハンドラが3本とも実在するため、② が落ちても ① で動く。
//   ⚠️ 転送が成功した時点で ① 側は実行しないので、二重書き込みにはならない。
//
// ⚠️ 主キーは `no`（AUTO_INCREMENT）。⚠️ `id` は飾りの text 列である。
// ---------------------------------------------------------------------------

register({
  request: 'header_blacklist_edit',
  summary: 'ブラックリスト名簿の一覧（解除済みも含む）',
  phpSource: 'backend/src/handlers/header_blacklist_edit.php',
  auth: 'staff',
  /**
   * ⚠️⚠️ **`result.body` を返すこと。`result` をそのまま返さない。**
   *   ⚠️ `runBlacklistEdit()` は `{ httpStatus, body }` を返す。
   *   ⚠️ そのまま返すと応答が `{"httpStatus":200,"body":{"blacklist":[...]}}` になり、
   *     ⚠️ 画面の `response.data.blacklist` が **undefined** になる。
   *   ⚠️ ⚠️ **エラーにならず、一覧が空のまま出る**ので気づきにくい。
   */
  handler: async () => {
    const result = await runBlacklistEdit();
    return result.body;
  },
});

register({
  request: 'header_blacklist_insert',
  summary: '【書き込み】ブラックリスト名簿へ1件追加（採番された no を返す）',
  phpSource: 'backend/src/handlers/header_blacklist_insert.php',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runBlacklistInsert(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// 他社資料一覧（header/CompetitorMaterials.tsx）
//
// ⚠️ 参照のみ。⚠️ ① に PHP ハンドラが実在する（competitor_pdf.php）ので、
//   転送に失敗しても ① へ自動フォールバックして動く。
//
// ⚠️⚠️ **アップロードは ① に残す**（competitor_pdf_upload.php）。
//   ⚠️ ファイルの実体は ① の uploads/competitors/ にあり、
//     ⚠️ **② から ① のファイルシステムへは書けない。**
//
// ⚠️⚠️ **competitor_pdf は 2026-09-21 に「1ファイル1行」へ作り替えてある。**
//   ⚠️ 2026-09-21_competitor_pdf_one_row_per_file.sql を先に流すこと。
//   ⚠️ 流していないと `Unknown column 'path'` で失敗する。
// ---------------------------------------------------------------------------

register({
  request: 'competitor_pdf',
  summary: '他社資料一覧（PDF・顧客・店舗を結合したもの＋他社マスタ）',
  phpSource: 'backend/src/handlers/competitor_pdf.php',
  auth: 'staff',
  handler: async () => {
    const result = await runCompetitorPdf();
    return result.body;
  },
});

register({
  request: 'header_blacklist_update',
  summary: '【書き込み】ブラックリスト名簿の1列だけ更新（許可リストあり）',
  phpSource: 'backend/src/handlers/header_blacklist_update.php',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runBlacklistUpdate(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// 分析レポート（HTML）。2026-09-21 追加。
//
// ⚠️⚠️ **① に PHP ハンドラは無い。Express 専用である。**
//   ⚠️ そのため ① の expressProxyRequests() と expressProxyExclusive() の
//     ⚠️ **両方に入れること。** ⚠️ 片方だけだと ① が404を返す。
//
// ⚠️⚠️ **html は「こちらが書いたコード」ではない。**
//   ⚠️ 画面では ⚠️ **iframe に sandbox="allow-scripts" で出す。**
//   ⚠️ ⚠️ **allow-same-origin を付けないこと。**
//     ⚠️ 付けると、レポートの中のスクリプトから
//       ⚠️ **ダッシュボードのログイン情報を読めてしまう。**
// ---------------------------------------------------------------------------

register({
  request: 'analysis_report_list',
  summary: '分析レポートの一覧（⚠️ 本文は含まない）',
  // ⚠️ 移植元は無い。⚠️ **最初から Express だけにある**（① に PHP は置かない）
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    // ⚠️⚠️ **`category` という名前は使えない。**
    //   ⚠️ ゲートウェイは request / roll / category の3つで登録先を引く
    //     （findEntry / gatewayKey）。⚠️ **完全一致でしか引かない。**
    //   ⚠️ ⚠️ **body に category を入れると別のキーとして扱われ、未登録になる。**
    //     ⚠️ 2026-09-22、画面が category: 'competitor' を送っていたため
    //       ⚠️ **「ループ検知」で 502 になった。**
    const category = String(ctx.body.reportCategory ?? '');
    return { reports: await listReports(category) };
  },
});

register({
  request: 'analysis_report_get',
  summary: '分析レポートを1件、本文つきで取得',
  // ⚠️ 移植元は無い。⚠️ **最初から Express だけにある**（① に PHP は置かない）
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const no = Number(ctx.body.no ?? 0);
    if (!Number.isInteger(no) || no <= 0) {
      return { status: 'error', message: 'レポートが指定されていません。' };
    }

    const report = await getReport(no);
    if (report === null) {
      return { status: 'error', message: 'レポートが見つかりませんでした。' };
    }

    // ⚠️ v2.2.194: 開いた人を記録する（⚠️ Master は記録しない・⚠️ 失敗してもレポートは返す。features/analysis/report.ts）
    await logReportView(no, ctx.staff);
    return { report };
  },
});

register({
  request: 'analysis_report_upload',
  summary: '【書き込み】分析レポート（HTML）を画面から登録する',
  // ⚠️ 移植元は無い。⚠️ **最初から Express だけにある**（① に PHP は置かない）
  phpSource: '（新規。PHP版なし）',
  auth: 'master',
  handler: async (ctx) => {
    const title = String(ctx.body.title ?? '').trim();
    const html = String(ctx.body.html ?? '');

    if (title === '') {
      return { status: 'error', message: '見出しを入力してください。' };
    }
    if (html.trim() === '') {
      return { status: 'error', message: 'HTMLファイルを選んでください。' };
    }
    // ⚠️ 大きさだけは見る。⚠️ **DB と画面の両方が詰まるため**
    if (Buffer.byteLength(html, 'utf8') > MAX_HTML_BYTES) {
      return {
        status: 'error',
        message: `HTMLが大きすぎます（上限 ${Math.floor(MAX_HTML_BYTES / 1024)}KB）。`,
      };
    }

    const no = await saveReport({
      title,
      // ⚠️⚠️ **`category` は使えない**（ゲートウェイの振り分けキーと衝突する）。
      //   ⚠️ 詳しくは analysis_report_list の注記。
      category: String(ctx.body.reportCategory ?? '') || 'competitor',
      division: String(ctx.body.division ?? ''),
      period: String(ctx.body.period ?? ''),
      html,
      // ⚠️ MCP から入った分（staff = 'MCP'）と区別が付くようにする
      staff: String(ctx.staff?.name ?? ''),
      dataAsOf: String(ctx.body.dataAsOf ?? '') || undefined,
    });

    return { status: 'ok', no };
  },
});

register({
  request: 'analysis_report_delete',
  summary: '【書き込み】分析レポートを削除する',
  // ⚠️ 移植元は無い。⚠️ **最初から Express だけにある**（① に PHP は置かない）
  phpSource: '（新規。PHP版なし）',
  auth: 'master',
  handler: async (ctx) => {
    const no = Number(ctx.body.no ?? 0);
    if (!Number.isInteger(no) || no <= 0) {
      return { status: 'error', message: 'レポートが指定されていません。' };
    }

    await deleteReport(no);
    return { status: 'ok' };
  },
});

/**
 * 住宅ローン金利（v2.2.168）。features/loanRate.ts 参照。
 *
 * ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある。**
 *   ⚠️ ① の express_proxy.php の ⚠️ **転送リストと転送専用リストの両方**に入れてある。
 *
 * ⚠️ 読むのは全員（⚠️ 計画書が使う）、⚠️ 登録は Master だけ（⚠️ お客様に出る金利のため）。
 */
register({
  request: 'loan_rate_latest',
  summary: '住宅ローン金利（商品ごとの最新の確定済み金利）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async () => getLatestLoanRates(),
});

register({
  request: 'loan_rate_upload',
  summary: '【書き込み】住宅ローン金利を CSV の内容で登録・確定する',
  phpSource: '（新規。PHP版なし）',
  auth: 'master',
  handler: async (ctx) => uploadLoanRates(
    { base_date: ctx.body.base_date, rows: ctx.body.rows },
    String(ctx.staff?.name ?? '')
  ),
});

/**
 * 商圏内の金融機関のプラン別金利（v2.2.240）。features/loanPlanRate.ts 参照。
 *
 * ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある。**
 *   ⚠️ ① の express_proxy.php の ⚠️ **転送リストと転送専用リストの両方**に入れてある。
 * ⚠️ 読むのは全員（ヘッダーの「金利データ」）、⚠️ 登録は Master だけ。
 * ⚠️ 月の分析レポート（HTML）は既存の analysis_report_upload / analysis_report_get（reportCategory = 'loan_rate'）。
 */
register({
  request: 'loan_plan_rate_list',
  summary: '金利データ（プラン別金利の月の一覧・指定月の行・分析レポートの一覧）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => listLoanPlanRates({ month: ctx.body.month }),
});

register({
  request: 'loan_plan_rate_upload',
  summary: '【書き込み】金利データ: plan_rates の CSV でその月を丸ごと入れ替える',
  phpSource: '（新規。PHP版なし）',
  auth: 'master',
  handler: async (ctx) => uploadLoanPlanRates(
    { month: ctx.body.month, rows: ctx.body.rows },
    String(ctx.staff?.name ?? '')
  ),
});

/**
 * セキュリティログの一覧（v2.2.242）。features/securityLog.ts 参照。
 *
 * ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある。**
 *   ⚠️ ① の express_proxy.php の ⚠️ **転送リストと転送専用リストの両方**に入れてある。
 * ⚠️ 読むのは Master だけ（ヘッダーの「システム管理 → セキュリティログ」）。⚠️ 書くのは ①（core/security_log.php）と ②（recordSecurityEvent）。
 */
register({
  request: 'security_log_list',
  summary: 'セキュリティログ（期間の行・種類ごとの件数・要注意の IP）',
  phpSource: '（新規。PHP版なし）',
  auth: 'master',
  handler: async (ctx) => listSecurityLog(ctx.body),
});

/**
 * 画面のアクセス記録（v2.2.266。表 staff_access_log）。features/accessLog.ts 参照。
 *
 * ⚠️ access_log:open は画面を移ったとき、heartbeat は 20秒ごと（どちらも ActiveUser.tsx）。担当者はトークンで決める。
 * ⚠️⚠️ heartbeat は ① の heartbeat.php から移した。**staff.log には書き足さない**（① の予備も同じに直した）。
 *   ⚠️ heartbeat は ① に PHP があるので、② に届かなければ ① が代わりに staff.heartbeat だけ更新する（express_proxy.php の許可リストだけに入れてある）。
 *   ⚠️ access_log は ① に PHP が無い書き込み（expressProxyExclusive にも入れてある）。
 * ⚠️ access_log_list は Master だけ（ヘッダーの「システム管理 → アクセス記録」）。
 */
register({
  request: 'access_log',
  roll: 'open',
  summary: '【書き込み】画面を開いた記録（1行足して id を返す）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await openAccess(ctx.staff as AuthenticatedStaff, ctx.body, ctx.req);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});
register({
  request: 'heartbeat',
  summary: '【書き込み】20秒ごとの在席（staff.heartbeat と、開いている画面の記録の最後の日時）',
  phpSource: 'backend/src/handlers/heartbeat.php',
  auth: 'staff',
  handler: async (ctx) => heartbeat(ctx.staff as AuthenticatedStaff, ctx.body),
});
register({
  request: 'access_log_list',
  summary: '画面のアクセス記録（期間の行・画面ごと・担当者ごとの集計）',
  phpSource: '（新規。PHP版なし）',
  auth: 'master',
  handler: async (ctx) => listAccessLog(ctx.body),
});

// ⚠️ v2.2.351 左のメニューの「よく使う画面」（GET。自分の直近90日の staff_access_log）。② だけ。
//   ① の express_proxy.php の2つのリストと db.php の GET_ALLOWED_REQUESTS に入れてある
register({
  request: 'frequent_screens',
  summary: 'ログインしている人がよく開く画面（直近90日の回数の多い順）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => frequentScreens(ctx.staff as AuthenticatedStaff),
});

/**
 * sync（Heroku の自動取り込み）の実行結果（v2.2.259）。features/syncLog.ts 参照。
 *
 * ⚠️ write は sync が ② へ直接送る（① を通さない。① の express_proxy.php にも入れない）。ログイン無し・合い言葉（SYNC_LOG_SECRET）。
 *   ⚠️ 合い言葉の総当たりは publicFormRateLimit.ts の syncLogLimiter（失敗だけを数える）。
 * ⚠️ sync_log_list は Master だけ（システム管理 →「同期の実行結果」）。① の express_proxy.php の両方のリストに入れてある。
 */
register({
  request: 'sync_log',
  roll: 'write',
  summary: '【書き込み】sync の実行結果（合い言葉で確かめる）',
  phpSource: '（新規。PHP版なし）',
  auth: 'none',
  handler: async (ctx) => {
    const result = await writeSyncLog(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});
register({
  request: 'sync_log_list',
  summary: 'sync の実行結果（期間の行・タスクごとの最新と最後の成功）',
  phpSource: '（新規。PHP版なし）',
  auth: 'master',
  handler: async (ctx) => (await listSyncLog(ctx.body)).body,
});

/**
 * SUUMO（建売）の反響を、反響ごとに取り込む（v2.2.263）。features/suumoKaeru.ts 参照。
 *
 * ⚠️ sync が ② へ直接送る（① を通さない。① の express_proxy.php にも入れない）。ログイン無し・合い言葉（SYNC_LOG_SECRET。sync_log:write と同じ）。
 *   ⚠️ 合い言葉の総当たりは publicFormRateLimit.ts の syncLogLimiter（失敗だけを数える）。
 * ⚠️ 顧客ごとの CSV は今までどおり ① の suumo_db_kaeru.php が受ける（反響一覧に足すのはここだけ）。
 */
register({
  request: 'suumo_kaeru',
  roll: 'actions',
  summary: '【書き込み】SUUMO（建売）の反響ごとの取り込み（合い言葉で確かめる）',
  phpSource: '（新規。PHP版なし）',
  auth: 'none',
  handler: async (ctx) => {
    const result = await importSuumoKaeruActions(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * かえるホームの物件管理（estaterobo）の物件 CSV を取り込む（v2.2.321）。features/kaeruEstate.ts 参照。
 *
 * ⚠️ sync（タスク kaeru_estate）が ② へ直接送る（① を通さない。① の express_proxy.php にも入れない）。ログイン無し・合い言葉（SYNC_LOG_SECRET）。
 *   ⚠️ 合い言葉の総当たりは publicFormRateLimit.ts の syncLogLimiter（失敗だけを数える）。
 */
register({
  request: 'kaeru_estate',
  roll: 'import',
  summary: '【書き込み】かえるホームの物件 CSV（estaterobo）を kaeru_estate_property へ（合い言葉で確かめる）',
  phpSource: '（新規。PHP版なし）',
  auth: 'none',
  handler: async (ctx) => {
    const result = await importKaeruEstate(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * 予算テーブル（v2.2.243）。features/budgetTable.ts 参照。
 *
 * ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある。**
 *   ⚠️ ① の express_proxy.php の ⚠️ **転送リストと転送専用リストの両方**に入れてある。
 * ⚠️⚠️ **Master と BrandAdmin だけ。** `auth: 'master'` は Master しか通さないので、
 *   `auth: 'staff'` のうえで BUDGET_TABLE_AUTHORITY を確かめる（staff_contract と同じ形）。
 */
register({
  request: 'budget_table_list',
  summary: '予算テーブル（budget の期間などで絞った行・件数と金額の合計。Master / BrandAdmin のみ）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    if (!BUDGET_TABLE_AUTHORITY.includes(ctx.staff?.brand ?? '')) return forbidden(ctx);
    return listBudgetTable(ctx.body);
  },
});

register({
  request: 'budget_table_upload',
  summary: '【書き込み】予算テーブル: CSV の行を budget へ INSERT（mode = check は確かめるだけ。Master / BrandAdmin のみ）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    if (!BUDGET_TABLE_AUTHORITY.includes(ctx.staff?.brand ?? '')) return forbidden(ctx);
    return uploadBudgetTable(ctx.body);
  },
});

// ---------------------------------------------------------------------------
// 反響の付帯情報の更新（同期サービス projects/sync から呼ばれる）
//
// ⚠️⚠️ **旧API `dashboard/api/changeShop.php` からの移植**（2026-09-30 / v2.2.155）。
//   ⚠️ 枝分かれは旧APIの `demand` を `roll` に読み替えてある。
//
// ⚠️⚠️ **`auth: 'none'` は意図的である。**
//   ⚠️ 呼び出し元は画面ではなく**サーバー**であり、⚠️ **トークンを持てない。**
//   ⚠️ 移植元の旧APIも合い言葉すら見ていなかった。
//
// ⚠️⚠️ **書き込みだが `expressProxyExclusive()` には入れない。**
//   ⚠️ ① に PHP ハンドラが実在する（inquiry_update.php）ので、
//     ⚠️ ② が落ちても ① へ自動フォールバックして動く。
//   ⚠️ ⚠️ **二重書き込みにはならない**（転送が成功した時点で ① は実行しない）。
//
// ⚠️⚠️ **`shop` / `staff` / `tag` はここに無い。**
//   ⚠️ すでに `list:shop_change` などで移植済み。**二重に持たせない。**
// ---------------------------------------------------------------------------

register({
  request: 'inquiry_update',
  roll: 'robo',
  summary: '【書き込み】反響にマイホームロボのID・URLを入れる',
  phpSource: 'backend/src/handlers/inquiry_update.php',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runInquiryUpdateRobo(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'inquiry_update',
  roll: 'before_survey',
  summary: '【書き込み】事前アンケートを同期済みにする',
  phpSource: 'backend/src/handlers/inquiry_update.php',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runInquiryUpdateBeforeSurvey(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'inquiry_update',
  roll: 'sync',
  summary: '【書き込み】反響を同期済みにして pg_id を入れる',
  phpSource: 'backend/src/handlers/inquiry_update.php',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runInquiryUpdateSync(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'inquiry_update',
  roll: 'sync_error',
  summary: '【書き込み】反響の同期済みを取り消す',
  phpSource: 'backend/src/handlers/inquiry_update.php',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runInquiryUpdateSyncError(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'inquiry_update',
  roll: 'note',
  summary: '【書き込み】反響の備考を更新する',
  phpSource: 'backend/src/handlers/inquiry_update.php',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runInquiryUpdateNote(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'inquiry_update',
  roll: 'duplicate',
  summary: '【書き込み】反響を重複名簿として伏せる',
  phpSource: 'backend/src/handlers/inquiry_update.php',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runInquiryUpdateDuplicate(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'inquiry_update',
  roll: 'new_customer',
  summary: '【書き込み】顧客を作る（customers と master_data。無いときだけ）',
  phpSource: 'backend/src/handlers/inquiry_update.php',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runInquiryUpdateNewCustomer(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// 営業別の契約率（日報 → 営業別契約率）
//
// ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある。**
//   ⚠️ ⚠️ **core/express_proxy.php の両方のリストに入れること**
//     （expressProxyRequests と expressProxyExclusive）。
//     ⚠️ 片方だけだと ① が404を返し、画面には何も出ない。
//
// ⚠️⚠️ **一般（ordinary）以外が見られる**（v2.2.360〜。以前は Master と BrandAdmin だけ。headerScreens.tsx の allow と同じ条件）。
//   ⚠️ ⚠️ **画面で隠すだけにしないこと。** ⚠️ 直接叩けば誰でも取れてしまう。
// ⚠️ v2.2.360 画面は GET の staff_contract_rate で読む（下）。POST の staff_contract は開いたままの古い画面のために残す。
//
// ⚠️⚠️ **`auth: 'master'` は使えない。** ⚠️ あちらは `Master` しか通さない。
//   ⚠️ `auth: 'staff'` で本人を特定したうえで、⚠️ **ここで権限を確かめる。**
//   ⚠️ ⚠️ **応答の形は `auth: 'master'` と同じ**にしてある
//     （⚠️ 403 ＋ 「この操作を行う権限がありません。」）。
// ---------------------------------------------------------------------------

register({
  request: 'staff_contract',
  summary: '営業別の商談顧客数・次アポ数・契約数。注文・建売（一般以外）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    if (!canViewStaffContract(ctx.staff?.brand ?? '')) {
      ctx.res.status(403);
      return { status: 'error', message: 'この操作を行う権限がありません。' };
    }

    const text = (key: string) => (typeof ctx.body[key] === 'string' ? (ctx.body[key] as string) : '');

    // ⚠️ 期間は `YYYY-MM`。⚠️⚠️ **既定は全期間**（空文字）
    // ⚠️ 部門（v2.2.191）。⚠️⚠️ **'spec' 以外はすべて注文**（⚠️ 古い画面は送ってこない）
    const result = await runStaffContract(text('period'), {
      start: text('startMonth').trim(),
      end: text('endMonth').trim(),
    }, toDepartment(text('department')));
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ⚠️ v2.2.360 営業別契約率（GET・② だけ。予備は無い＝① に PHP 版が無いため）。
//   ⚠️ 条件：department（order / spec）・from / to（YYYY-MM。空なら全期間）・section・shop（空なら絞らない）
register({
  request: 'staff_contract_rate',
  summary: '営業別契約率（GET。部門・期間・課・店舗で絞る。一般以外）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    if (!canViewStaffContract(ctx.staff?.brand ?? '')) {
      ctx.res.status(403);
      return { status: 'error', message: 'この操作を行う権限がありません。' };
    }
    const text = (key: string) => (typeof ctx.body[key] === 'string' ? (ctx.body[key] as string).trim() : '');
    // ⚠️ 形の違う月は「指定なし」にする（そのまま比べると文字列の大小で全部外れる）
    const month = (key: string) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(text(key)) ? text(key) : '');
    const result = await runStaffContract('', { start: month('from'), end: month('to') },
      toDepartment(text('department')), { section: text('section'), shop: text('shop') });
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

// ---------------------------------------------------------------------------
// スタッフ管理（2026-10-05 移植 / v2.2.163）
//
// ⚠️⚠️ **移植元の header_edit_auth.php は、認証なしで全スタッフの
//   `api_token` と `password` を返していた。** ⚠️ 詳細は features/staffAdmin.ts。
//
// ⚠️ 権限:
//   ログイン権限の閲覧 … Master / BrandAdmin（⚠️ BrandAdmin は画面上も読み取り専用）
//   ログイン権限の作成・変更 … ⚠️⚠️ **Master のみ**（`auth: 'master'`）
//   人事マスタ … ログインしていれば可（⚠️ 移植元の画面と同じ。一般は一部の欄が無効）
//
// ⚠️⚠️ **`BrandAdimn`（綴り違い）は通さない。** ⚠️ 完全一致で判定している。
// ---------------------------------------------------------------------------
const AUTH_VIEW_AUTHORITY = ['Master', 'BrandAdmin'];

const forbidden = (ctx: { res: { status: (code: number) => unknown } }) => {
  ctx.res.status(403);
  return { status: 'error', message: 'この操作を行う権限がありません。' };
};

register({
  request: 'header_edit_auth',
  summary: 'ログイン権限の一覧（⚠️ password / api_token / log は返さない）',
  phpSource: 'header_edit_auth.php',
  auth: 'staff',
  handler: async (ctx) => {
    if (!AUTH_VIEW_AUTHORITY.includes(ctx.staff?.brand ?? '')) return forbidden(ctx);
    return runAuthList();
  },
});

register({
  request: 'header_auth_access_time',
  summary: 'ログイン権限の総アクセス時間（秒）。⚠️ 一覧とは別に後から取る',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    if (!AUTH_VIEW_AUTHORITY.includes(ctx.staff?.brand ?? '')) return forbidden(ctx);
    return runAuthAccessTimes();
  },
});

register({
  request: 'header_auth_insert',
  summary: 'ログイン用アカウントの作成（Master のみ）',
  phpSource: 'header_auth_insert.php',
  auth: 'master',
  handler: async (ctx) => {
    const result = await runAuthInsert(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'header_auth_update',
  summary: 'ログイン権限の1項目更新（Master のみ）',
  phpSource: 'header_auth_update.php',
  auth: 'master',
  handler: async (ctx) => {
    const result = await runAuthUpdate(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

register({
  request: 'header_staff_edit',
  summary: '人事マスタの一覧と、課・店舗のマスタ',
  phpSource: 'header_staff_edit.php',
  auth: 'staff',
  handler: async () => runStaffEdit(),
});

/**
 * v2.2.319 ヘッダー「システム管理」の6画面を30件ずつ（GET）。features/headerPages.ts 参照。
 * ⚠️ GET は roll を受けないので request ごとに名前を分けた。① の db.php の GET_ALLOWED_REQUESTS と
 *   express_proxy.php の2つのリストに入れてある。画面は GET が落ちたら今までの POST（header_staff_edit など）で全件を読み、画面で絞る。
 * ⚠️ 権限は今までの一覧の request と同じ（人事・店舗は staff、ログイン権限は Master / BrandAdmin、ログ3つは Master）。
 */
register({
  request: 'header_staff_page',
  summary: '人事マスタを絞り込んで30件ずつ（年度・店舗・状態・課・役職）。課・店舗のマスタと氏名の候補は最初のページだけ',
  phpSource: '（新規。PHP版なし。予備は POST の header_staff_edit）',
  auth: 'staff',
  handler: async (ctx) => runStaffPage(ctx.body),
});
register({
  request: 'header_auth_page',
  summary: 'ログイン権限を権限の順に30件ずつ。その30人の総アクセス時間も（⚠️ password / api_token / log は返さない）',
  phpSource: '（新規。PHP版なし。予備は POST の header_edit_auth）',
  auth: 'staff',
  handler: async (ctx) => {
    if (!AUTH_VIEW_AUTHORITY.includes(ctx.staff?.brand ?? '')) return forbidden(ctx);
    return runAuthPage(ctx.body);
  },
});
register({
  request: 'header_shop_page',
  summary: '店舗マスタを30件ずつ（① の header_shop_edit.php と同じ表）',
  phpSource: '（新規。PHP版なし。予備は POST の header_shop_edit（①））',
  auth: 'staff',
  handler: async (ctx) => runShopPage(ctx.body),
});
register({
  request: 'security_log_page',
  summary: 'セキュリティログを30件ずつ（並べ替え・要注意の IP だけも ②）。KPI・要注意の IP は最初のページだけ',
  phpSource: '（新規。PHP版なし。予備は POST の security_log_list）',
  auth: 'master',
  handler: async (ctx) => runSecurityLogPage(ctx.body),
});
register({
  request: 'sync_log_page',
  summary: 'ポータル連携ログの履歴を30件ずつ。状態ごとの数・タスクごとの最新は最初のページだけ',
  phpSource: '（新規。PHP版なし。予備は POST の sync_log_list）',
  auth: 'master',
  handler: async (ctx) => runSyncLogPage(ctx.body),
});
register({
  request: 'access_log_page',
  summary: 'アクセス記録の明細を30件ずつ。KPI・画面ごと・担当者ごとは最初のページだけ',
  phpSource: '（新規。PHP版なし。予備は POST の access_log_list）',
  auth: 'master',
  handler: async (ctx) => runAccessLogPage(ctx.body),
});

/**
 * ⚠️⚠️ **人事マスタの登録・更新は `category` の値ごとに登録する。**
 *
 *   ⚠️ `staff_list` には **`category` という列**（全社報告フォーマットのスイッチ・0/1）がある。
 *   ⚠️ ⚠️ **画面はそれを `category: '1'` のように送ってくるため、
 *     ゲートウェイの振り分けキー `request:roll:category` に入ってしまう。**
 *   ⚠️ 1件だけの登録だと ⚠️ `header_staff_insert::1` が見つからず、
 *     ⚠️⚠️ **「ループ検知」で 502 になる**（2026-10-05 の動作確認で踏んだ）。
 *
 *   ⚠️ 来るのは `''`（送らない／他の列を更新）・`'0'`・`'1'` の3通り。
 *   ⚠️ ⚠️ **ハンドラは同じ。** ⚠️ `category` は列の値として本文から読む。
 */
const STAFF_LIST_CATEGORY_VALUES = ['', '0', '1'];

for (const category of STAFF_LIST_CATEGORY_VALUES) {
  register({
    request: 'header_staff_insert',
    category,
    summary: '人事マスタへの登録（⚠️ 課と店舗は必須）',
    phpSource: 'header_staff_insert.php',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runStaffInsert(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });

  register({
    request: 'header_staff_update',
    category,
    summary: '人事マスタの1項目更新',
    phpSource: 'header_staff_update.php',
    auth: 'staff',
    handler: async (ctx) => {
      const result = await runStaffUpdate(ctx.body);
      if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
      return result.body;
    },
  });
}

// ---------------------------------------------------------------------------
// 架電ステータス・架電アクションの選択肢と、インサイドセールスの管理店舗（v2.2.293）。features/callStatusMaster.ts 参照。
//
// ⚠️⚠️ ① に PHP ハンドラは無い。express_proxy.php の転送リストと転送専用リストの両方に入れてある。
// ⚠️ call_status_options は全員（顧客DB・顧客情報が開くたびに読む）。⚠️ 画面は category ではなく division で事業を送る
//   （category を送るとゲートウェイの鍵に入り、登録の無い組になって ② が受けない）。
// ⚠️⚠️ 管理の3つは **Master と insideSales だけ**。`auth: 'master'` は Master しか通さないので、
//   `auth: 'staff'` のうえで CALL_STATUS_AUTHORITY を確かめる（budget_table と同じ形）。
// ---------------------------------------------------------------------------
const callStatusResult = (ctx: { res: { status: (code: number) => unknown } }, result: { httpStatus: number; body: Record<string, unknown> }) => {
  if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
  return result.body;
};

register({
  request: 'call_status_options',
  summary: '架電ステータス・アクションの選択肢（division の事業と全事業の、表示するもの）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => callStatusResult(ctx, await listCallStatusOptions(ctx.body)),
});

register({
  request: 'call_status_admin',
  summary: '架電ステータスの管理画面の一覧（選択肢すべて・インサイドセールスの担当者・注文事業の店舗。Master / insideSales のみ）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    if (!CALL_STATUS_AUTHORITY.includes(ctx.staff?.brand ?? '')) return forbidden(ctx);
    return callStatusResult(ctx, await adminCallStatus());
  },
});

register({
  request: 'call_status_save',
  summary: '【書き込み】架電ステータス・アクションの選択肢の追加・編集（Master / insideSales のみ）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    if (!CALL_STATUS_AUTHORITY.includes(ctx.staff?.brand ?? '')) return forbidden(ctx);
    return callStatusResult(ctx, await saveCallStatus(ctx.body));
  },
});

register({
  request: 'inside_staff_save',
  summary: '【書き込み】インサイドセールスの担当者の在籍／退職と管理店舗（今年度の担当者だけ。Master / insideSales のみ）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    if (!CALL_STATUS_AUTHORITY.includes(ctx.staff?.brand ?? '')) return forbidden(ctx);
    return callStatusResult(ctx, await saveInsideStaff(ctx.body));
  },
});

/**
 * v2.2.363 土地情報DB：拡張機能（estate-collector/）が、社員の開いたポータルの一覧ページの物件を送る（features/estateDb/）。
 * ⚠️ 権限では絞らない（拡張機能を入れてログインしていれば誰でも）。見た社員は staff.id で記録する。
 * ⚠️ ① に PHP ハンドラは無い（express_proxy.php の2つのリストに入れてある）。
 */
register({
  request: 'estate_import',
  summary: '【書き込み】土地情報DB: 一覧ページ1枚分の物件を取り込む（層A→層B・価格などの変化を履歴に。物件ごとに new／updated／same）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    if (ctx.staff === null) return null;
    const result = await runEstateImport(ctx.staff, ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * v2.2.364 土地情報DB：拡張機能の読み取りエラーの報告（POST・ログインしていれば誰でも）と、取り込みの状況（GET・Master。
 * システム管理 → 土地情報の取り込み状況 header/system/EstateImportStatus.tsx）。features/estateDb/status.ts。
 * ⚠️ ① に PHP ハンドラは無い（express_proxy.php の2つのリスト、GET は db.php の GET_ALLOWED_REQUESTS にも入れてある）。
 */
register({
  request: 'estate_report_error',
  summary: '【書き込み】土地情報DB: 拡張機能の読み取りエラー（0件・必須の項目が取れない）を取り込みの記録に残す',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    if (ctx.staff === null) return null;
    const result = await runEstateReportError(ctx.staff, ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});
register({
  request: 'estate_import_status',
  summary: '土地情報DB: 取り込みの状況（サイト別の件数・社員別の件数（直近30日）・読み取りエラーの一覧）',
  phpSource: '（新規。PHP版なし）',
  auth: 'master',
  handler: async () => runEstateImportStatus(),
});

/**
 * v2.2.365 土地情報DB の画面（components/estateDb/EstateDb.tsx。左のメニュー「土地情報DB」）。features/estateDb/list.ts。
 * ⚠️ ログインしていれば誰でも（全事業）。⚠️ ① に PHP ハンドラは無い（express_proxy.php の2つのリストと db.php の GET_ALLOWED_REQUESTS に入れてある）。
 */
register({
  request: 'estate_list',
  summary: '土地情報DB: 物件の一覧（site・city・type・status・価格・坪数・recent・q で絞る。offset・limit。KPI・市区町村は offset 0 のときだけ）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => runEstateList(ctx.body),
});
register({
  request: 'estate_map_points',
  summary: '土地情報DB: 地図の点（一覧と同じ絞り込み・経緯度のある物件だけ）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => runEstateMapPoints(ctx.body),
});
register({
  request: 'estate_price_history',
  summary: '土地情報DB: 1物件の履歴（新着・値下げ・値上げ・再掲載・項目の変化。id）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runEstatePriceHistory(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * v2.2.376 土地情報DB の巡回の状況（features/estateDb/crawl.ts）。一覧ごとに最後まで見た日時・途中の巡回。土地情報の画面で読む（ログインしていれば誰でも）。
 * ⚠️ ① に PHP ハンドラは無い（express_proxy.php の2つのリストと db.php の GET_ALLOWED_REQUESTS に入れてある）。
 */
register({
  request: 'estate_crawl_status',
  summary: '土地情報DB: 巡回の状況（一覧ごとに最後まで見た日時・ページ・売却済みの件数と、途中の巡回）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async () => runEstateCrawlStatus(),
});

/**
 * v2.2.377 kh-house.jp のエリア別LP（lp/area/）に出す契約数（features/areaLp/stats.ts）。
 * ⚠️ auth: 'none' は**意図的**。LP は社外のお客様が開き、api.khg-marketing.info の ② へ直接 POST する（① は通らない）。
 * ⚠️ 返すのは件数と期間だけ。1時間は同じ結果を返す。
 */
register({
  request: 'area_lp_stats',
  summary: '【認証なし】エリア別LPの契約数（エリアごとの件数と期間だけ）',
  phpSource: '（新規。PHP版なし）',
  auth: 'none',
  handler: async (ctx) => {
    const result = await runAreaLpStats(ctx.body as Record<string, unknown>);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * v2.2.374 学校区（features/schoolDistrict/api.ts）。所在地・経緯度から小学校区・中学校区を引く／1つの学校区の範囲（土地情報の地図に描く）。
 * ⚠️ ログインしていれば誰でも（全事業）。⚠️ ① に PHP ハンドラは無い（express_proxy.php の2つのリストと db.php の GET_ALLOWED_REQUESTS に入れてある）。
 */
register({
  request: 'school_district_lookup',
  summary: '学校区: 所在地（address。都道府県から）か経緯度（lat・lng）から小学校区・中学校区を引く（国土数値情報）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runSchoolDistrictLookup(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});
register({
  request: 'school_district_search',
  summary: '学校区: 学校名の一部（q）から学校区を探す（v2.2.376。土地情報の「学校区を探す」。販売中の物件の数つき・最大20件）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runSchoolDistrictSearch(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});
register({
  request: 'school_district_shape',
  summary: '学校区: 1つの学校区の範囲（kind・key。地図に描く用）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async (ctx) => {
    const result = await runSchoolDistrictShape(ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});

/**
 * v2.2.366 土地情報DB の巡回リスト（features/estateDb/patrol.ts）。
 * 読むのは拡張機能のポップアップと「土地情報の取り込み状況」（ログインしていれば誰でも）。直すのは Master だけ（画面も Master だけ）。
 * ⚠️ ① に PHP ハンドラは無い（express_proxy.php の2つのリストと、GET は db.php の GET_ALLOWED_REQUESTS に入れてある）。
 */
register({
  request: 'estate_patrol_list',
  summary: '土地情報DB: 巡回リスト（各 URL を最後に取り込んだ日時と社員つき）',
  phpSource: '（新規。PHP版なし）',
  auth: 'staff',
  handler: async () => runEstatePatrolList(),
});
register({
  request: 'estate_patrol_save',
  summary: '【書き込み】土地情報DB: 巡回リストの追加・編集（action save）・削除（action delete）。応答は直したあとの一覧',
  phpSource: '（新規。PHP版なし）',
  auth: 'master',
  handler: async (ctx) => {
    if (ctx.staff === null) return null;
    const result = await runEstatePatrolSave(ctx.staff, ctx.body);
    if (result.httpStatus !== 200) ctx.res.status(result.httpStatus);
    return result.body;
  },
});
