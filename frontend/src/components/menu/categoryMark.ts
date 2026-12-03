/**
 * 事業の印（ロゴの横の「注文営業」など。v2.2.340 で menu/Menu.tsx から分けた）。
 * ⚠️ PC はヘッダー（header/Header.tsx。≡ の右のロゴ）、スマホは左のメニューの上のロゴで使う。
 */
export const CATEGORY_MARK: Record<string, { label: string; className: string }> = {
    order: { label: '注文営業', className: 'text-white bg-primary rounded px-2 py-0 ms-1' },
    spec: { label: '建売営業', className: 'text-white bg-success rounded px-2 py-0 ms-1' },
    used: { label: '中古リノベ', className: 'text-white bg-warning rounded px-2 py-0 ms-1' },
    realty: { label: '不動産企画係', className: 'text-white bg-info rounded px-2 py-0 ms-1' },
};
