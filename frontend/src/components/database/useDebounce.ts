/**
 * ⚠️ v2.2.346 で shared/hooks/useDebounce.ts へ移した。ここは渡し直しているだけ（SatBaseDatabase・LandDeals・LandVendors が読む）。
 *   新しく使うときは shared/hooks/useDebounce から読むこと。
 */
export { useDebounce } from '../../shared/hooks/useDebounce';
