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

/**
 * ALLGRIT の事前アンケートの見出しの行（v2.2.318）。「事前アンケート（ALLGRIT）：受信日時」の形で remarks の末尾に入る。
 * ⚠️ ② の features/list/allgritSurvey.ts の SURVEY_HEADER と同じ文字にすること。
 */
const ALLGRIT_SURVEY_HEADER = '事前アンケート（ALLGRIT）：';

/**
 * 反響内容から ALLGRIT の事前アンケート（最初の見出しの行から下）を分ける（v2.2.318）。
 * ⚠️ 見出しの行は「受信日：受信日時」に直す（アンケートが2通あれば、受信日の行が2つ並ぶ）。
 */
export const splitAllgritSurvey = (text: string | null | undefined): { remarks: string; survey: string } => {
    const lines = (text ?? '').replace(/\r\n?/g, '\n').split('\n');
    const start = lines.findIndex(line => line.startsWith(ALLGRIT_SURVEY_HEADER));
    if (start === -1) return { remarks: (text ?? '').trim(), survey: '' };
    return {
        remarks: lines.slice(0, start).join('\n').trim(),
        survey: lines.slice(start)
            .map(line => line.startsWith(ALLGRIT_SURVEY_HEADER) ? `受信日：${line.slice(ALLGRIT_SURVEY_HEADER.length)}` : line)
            .join('\n'),
    };
};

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
