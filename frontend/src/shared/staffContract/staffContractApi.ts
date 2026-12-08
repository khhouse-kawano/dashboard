import { useMemo } from 'react';
import { useGatewayGet } from '../hooks/useGatewayGet';
import { StaffContractData, StaffContractQuery, staffContractParams } from './staffContractRules';

/**
 * 営業別契約率の読み込み（v2.2.360 新規）。② の GET `staff_contract_rate` を、条件が変わるたびに1本送る。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 予備（fallback）は無い。① に PHP 版が無く、② が落ちていれば POST の staff_contract も読めないため。
 * ⚠️ 読み込み中も前の結果（data）は残る（useGatewayGet）。画面は薄く表示して待つ。
 *
 * @example
 *   const { data, loading, error } = useStaffContractRate({ department: 'order', from: '2026-06', to: '2027-05', section: '', shop: '' });
 * ─────────────────────────────────────────────
 */
export const useStaffContractRate = (query: StaffContractQuery, enabled = true) => {
    const params = useMemo(() => staffContractParams(query), [query]);
    return useGatewayGet<StaffContractData>('staff_contract_rate', params, { enabled });
};
