/**
 * 分析DB を今すぐ作り直す（v2.2.370）。初回・定義を直したあと・確かめるときに使う。
 *
 * 使い方：
 *   本番 ② VPS：dcp exec express-api node dist/cli/analyticsRebuild.js
 *   ローカル  ：MSYS_NO_PATHCONV=1 docker exec dashboard-express-api-1 npx tsx src/cli/analyticsRebuild.ts
 *   テーブルを絞る（試すとき。⚠️ 絞らなかったテーブルは analytics から消える）：… analyticsRebuild.ts staff shop_list
 */
import { closePool } from '../db/pool';
import { rebuildAnalytics } from '../features/analytics/rebuild';

const only = process.argv.slice(2).filter((a) => a !== '');

rebuildAnalytics(only.length > 0 ? only : undefined)
  .then((result) => {
    console.log(JSON.stringify({ ...result, unclassifiedColumns: result.unclassifiedColumns.slice(0, 50) }, null, 2));
    if (result.status === 'error' || result.status === 'skipped') process.exitCode = 1;
  })
  .catch((error: unknown) => { console.error(error); process.exitCode = 1; })
  .finally(() => { void closePool(); });
