/**
 * 認知媒体（当社を知ったきっかけ。v2.2.325）。反響・顧客の awareness_media（カンマ区切りの複数選択）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 既定の選択肢は ② の features/inquiryMedia/awareness.ts の AWARENESS_DEFAULT・SQL の既定値と同じ（2026-12-01 に決定）。
 * ⚠️ 反響媒体（response_medium）とは別物。HP 反響の response_medium は v2.2.325 からラストクリック媒体（Google広告・自然検索など）。
 * ⚠️ AWARENESS_OPTIONS はフォームの既定の選択肢（キャンペーン作成）。顧客情報の選択肢は媒体マスタから作る（awarenessOptionsFromMaster）。
 *   ⚠️ 媒体マスタ（medium_list）には同じ名前を足してある（2026-12-01_update_log_2.2.325.sql）。
 * ─────────────────────────────────────────────
 */
import { mediumLabel } from './format/mediumLabel';

export const AWARENESS_OPTIONS = [
    'SUUMO', "HOME'S", 'タウンライフ', 'ALLGRIT', 'カゴスマ', 'アットホーム',
    'Instagram', 'Facebook', 'TikTok', 'YouTube', 'LINE', 'X',
    'インターネット検索', 'チラシ', 'フリーペーパー', '看板', '建築現場を見て', 'CM/ラジオ', 'バス広告', 'ハガキ/DM',
    'イベント', '紹介', '公式アンバサダー', 'その他',
] as const;

/**
 * 媒体の名前 → 認知媒体の名前（⚠️ フォームの選択肢・取込の値と同じ表記にそろえる）。
 * ⚠️ 2026-12-01_awareness_backfill_2.2.325.sql の「表記のそろえ方」と同じ（公式LINE → ALLGRIT・athome → アットホーム・Youtube → YouTube・ハガキDM → ハガキ/DM）
 */
const LABEL_FIX: Record<string, string> = { athome: 'アットホーム', Youtube: 'YouTube', 'ハガキDM': 'ハガキ/DM' };
export const awarenessLabel = (medium: string): string => {
    const label = mediumLabel(medium).trim();
    return LABEL_FIX[label] ?? label;
};

/** 媒体ではない値（同意・特典の【A】…・未設定）。⚠️ 認知媒体に入れない（バックフィルの SQL と同じ） */
const isNotAwareness = (value: string): boolean => /^(同意|未設定)$/.test(value) || value.startsWith('【');

/** 媒体マスタのうち、顧客の媒体として選ばせないもの（社内の費用の項目。TableMedium と同じ） */
const NOT_A_MEDIUM = /(Amazonギフトカード|HOTLEAD|アポラック|システム利用料)/;

/**
 * 顧客情報の認知媒体の選択肢（2026-12-01 の決定：媒体マスタから作る。注文は medium_list の list_medium = 1、建売は medium_kaeru の全件）。
 * ⚠️ 並びは媒体マスタの順。⚠️ 同じ表示名は1つにまとめる
 */
export const awarenessOptionsFromMaster = (rows: ReadonlyArray<{ medium: string; list_medium?: number }>): string[] =>
    [...new Set(rows
        .filter(r => (r.list_medium ?? 1) === 1 && !NOT_A_MEDIUM.test(r.medium))
        .map(r => awarenessLabel(r.medium))
        .filter(Boolean))];

/** 'A,B' → ['A','B']（⚠️ 「、」区切りの古い値も読む） */
export const splitAwareness = (value: string | null | undefined): string[] =>
    [...new Set(String(value ?? '').split(/[,、，]/).map(v => v.trim()).filter(Boolean))];

export const joinAwareness = (values: string[]): string => [...new Set(values.map(v => v.trim()).filter(Boolean))].join(',');

/**
 * ラストクリック媒体にしか無い値（② の inquiryMedia/lastClick.ts の LAST_CLICK_MEDIA のうち、認知媒体の選択肢に無いもの）。
 * ⚠️ 新しいフォームの反響で認知媒体が未選択のとき、response_medium（ラストクリック媒体）を認知媒体と取り違えないために使う。
 */
const LAST_CLICK_ONLY = new Set([
    'Google広告', 'Yahoo!広告', 'Meta広告', 'TikTok広告', 'LINE広告', 'Instagram/Facebook', 'Threads', 'その他SNS',
    'チラシ・QR', '自然検索', 'AI検索', 'ポータル経由', '参照サイト', '直接', 'ホームページ反響',
]);

type InquiryMedia = { medium?: string | null; response_medium?: string | null; awareness_media?: string | null };

/**
 * 反響一覧の取込（handleSync）で顧客台帳（master_data(_kaeru).awareness_media）に入れる認知媒体。
 *
 * ─────────────────────────────────────────────
 * ⚠️ ポータル反響（medium が「ホームページ反響」以外）… ポータル名そのもの（例 SUUMO の反響 → 認知媒体も SUUMO）。
 * ⚠️ HP 反響 … 反響の awareness_media（新しいフォーム・見学クラウド）。
 *   ⚠️ 無ければ response_medium（古いフォームの「ご予約のきっかけ」。建売は「知ったきっかけ」が「、」区切りで入っている）。
 *     ⚠️ ただしラストクリック媒体にしか無い値（Google広告など）・媒体ではない値（同意など）は認知媒体にしない。
 *     ⚠️ 表記はバックフィルの SQL と同じにそろえる（awarenessLabel）
 * ─────────────────────────────────────────────
 */
export const awarenessAtSync = (item: InquiryMedia): string => {
    const medium = String(item.medium ?? '').trim();
    if (medium !== '' && medium !== 'ホームページ反響') return awarenessLabel(medium);
    const own = splitAwareness(item.awareness_media);
    if (own.length > 0) return joinAwareness(own);
    return joinAwareness(splitAwareness(item.response_medium)
        .filter(v => !LAST_CLICK_ONLY.has(v) && !isNotAwareness(v))
        .map(awarenessLabel));
};
