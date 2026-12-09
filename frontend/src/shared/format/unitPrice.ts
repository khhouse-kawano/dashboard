/**
 * 単価（広告費 ÷ 件数）と金額の表示（v2.2.373 新規。マーケティング用の消化予算から）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ unitPrice は店舗別（shop/ShopOrder.tsx・ShopKaeru.tsx の unitPrice）と同じ式：Math.round(広告費 ÷ 件数)、件数が 0 なら null。
 *   ⚠️ 店舗別の画面は今は自分の関数を持っている（置き換えは別の版。丸めが同じなので置き換えても数は変わらない）。
 * ⚠️ yen は '¥1,234'。null は '―'。マイナスは '-¥1,234'。
 *
 * @example
 *   yen(unitPrice(1000000, 3))  // '¥333,333'
 *   yen(unitPrice(1000000, 0))  // '―'
 * ─────────────────────────────────────────────
 */
export const unitPrice = (budget: number, count: number): number | null =>
    count > 0 && Number.isFinite(budget) ? Math.round(budget / count) : null;

export const yen = (value: number | null): string =>
    value === null ? '―' : `${value < 0 ? '-' : ''}¥${Math.abs(Math.round(value)).toLocaleString()}`;
