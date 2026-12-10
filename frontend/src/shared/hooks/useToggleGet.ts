import { useState } from 'react';
import { useGatewayGet } from './useGatewayGet';
import type { GatewayParams } from './useGatewayGet';

/**
 * トグルを入れたときだけ ② の GET を送る（v2.2.373 新規。マーケティング用の「消化予算」から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ on にするたびに読み直す（off → on で useGatewayGet の enabled が変わるため）。⚠️ on のあいだは params が変わっても読み直す。
 * ⚠️ off のあいだは送らない。前に読んだ data は残る（呼ぶ側が on のときだけ見せる）。
 * ⚠️ 部品が出し直される（読み込み中に表を消す画面など）ときに on を保つなら、親で覚えて initial に渡し、onToggle で受け取る。
 * ⚠️ 読み込み中も表は操作できるように、呼ぶ側は loading のあいだ該当の場所だけを「取得中」にする（画面全体を止めない）。
 * ⚠️ スイッチの見た目は shared/ui/ToggleSwitch.tsx。
 *
 * @example
 *   const ad = useToggleGet<AdBudgetResponse>('marketing_ad_budget', params);
 *   <ToggleSwitch label="消化予算" checked={ad.on} onChange={ad.setOn} loading={ad.on && ad.loading} />
 * ─────────────────────────────────────────────
 */
type Options = { enabled?: boolean; initial?: boolean; onToggle?: (on: boolean) => void };

export const useToggleGet = <T,>(request: string, params: GatewayParams, { enabled = true, initial = false, onToggle }: Options = {}) => {
    const [on, setOnState] = useState(initial);
    const setOn = (next: boolean) => { setOnState(next); onToggle?.(next); };
    const result = useGatewayGet<T>(request, params, { enabled: enabled && on });
    return { on, setOn, ...result };
};
