import { mediumLabel } from '../../shared/format/mediumLabel';

/**
 * 反響一覧（注文）の「詳細」（v2.2.316）。
 *
 * - isPortalInquiry … ポータルサイトからの反響か
 * - parseRemarks    … 反響内容（inquiry_customer.remarks）を「見出し：値」の並びにする
 *
 * ⚠️ 反響内容は ② が作る（backend-express/src/features/list/inquiryRemarks.ts・campaignForm/entry.ts の formRemarks）。
 */

/**
 * ポータルサイトの媒体名。⚠️ 公式LINE は mediumLabel で ALLGRIT に直してから比べる。
 * ⚠️ ② の features/list/portal.ts（ポータル反響の印）のサイトに、マイホームズ・イエタッタを足したもの。
 */
const PORTAL_SITES: ReadonlySet<string> = new Set([
    'SUUMO', "HOME'S", 'athome', 'タウンライフ', 'ALLGRIT', 'カゴスマ', '持ち家計画',
    '土地新着ネット', 'ハウジングバザール', 'メタ住宅展示場', 'マイホームズ', 'イエタッタ',
]);

/** ポータルサイトからの反響か（媒体と反響媒体が同じで、媒体がポータルサイト） */
export const isPortalInquiry = (item: { medium?: string | null; response_medium?: string | null }): boolean => {
    const medium = item.medium ?? '';
    return medium !== '' && medium === (item.response_medium ?? '') && PORTAL_SITES.has(mediumLabel(medium));
};

export type RemarksRow = { label: string; value: string };

/** 「見出し：値」の行。見出しは 30 文字まで（それより長いものは文の途中の「：」とみなす） */
const LABEL_LINE = /^([^：\n]{1,30})：(.*)$/;

/**
 * この見出しより後ろの行は、すべてこの項目の続きとして読む（中に「：」があっても新しい項目にしない）。
 * ⚠️ ホームページのフォームの反響内容は、ご質問が必ず最後（② campaignForm/entry.ts の formRemarks）。
 */
const LAST_FREE_TEXT_LABEL = 'その他ご質問・ご要望';

/**
 * 反響内容を行に分ける。
 * - 「見出し：値」の行は1項目
 * - 見出しの無い行は、前の項目の続き（ご質問・ご要望などの複数行）。先頭なら見出しの無い項目
 */
export const parseRemarks = (text: string | null | undefined): RemarksRow[] => {
    const rows: RemarksRow[] = [];
    (text ?? '').replace(/\r\n?/g, '\n').split('\n').forEach(line => {
        const m = rows[rows.length - 1]?.label === LAST_FREE_TEXT_LABEL ? null : LABEL_LINE.exec(line);
        if (m) {
            rows.push({ label: m[1].trim(), value: m[2].trim() });
        } else if (rows.length > 0) {
            const last = rows[rows.length - 1];
            last.value = last.value === '' ? line : `${last.value}\n${line}`;
        } else if (line.trim() !== '') {
            rows.push({ label: '', value: line });
        }
    });
    return rows
        .map(r => ({ ...r, value: r.value.trim() }))
        .filter(r => r.value !== '');
};
