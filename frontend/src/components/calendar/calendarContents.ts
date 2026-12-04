import { useMemo, useState } from 'react';
import { useGatewayGet } from '../../shared/hooks/useGatewayGet';

/**
 * カレンダーのイベント内容（プレゼント）（v2.2.347）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 内容は DB に JSON の配列の文字列で入っている（event_calendar.contents・internal_campaign.contents）。画面では string[] で持つ。
 * ⚠️ 候補は ② の GET calendar_contents_suggest（今までの内容を使われた回数の多い順）。保存したら reload() で読み直す。
 *   ⚠️ ② に届かないときは候補なし（入力はできる）。
 * ─────────────────────────────────────────────
 */

/** DB の値（JSON の配列の文字列）→ 配列。⚠️ 読めなければ空 */
export const parseContents = (value: unknown): string[] => {
    if (Array.isArray(value)) return value.filter((v): v is string => typeof v === 'string' && v.trim() !== '');
    if (typeof value !== 'string' || value.trim() === '') return [];
    try {
        const list = JSON.parse(value);
        return Array.isArray(list) ? list.filter((v): v is string => typeof v === 'string' && v.trim() !== '') : [];
    } catch {
        return [];
    }
};

type SuggestResponse = { status: 'ok'; items: { label: string; count: number }[] };

/** 入力の候補（多く使われた順の言葉）と読み直し */
export const useContentsSuggest = (enabled: boolean) => {
    const [version, setVersion] = useState(0);
    // ⚠️ v は読み直しのきっかけにだけ使う（② は見ない）
    const params = useMemo(() => {
        const p: Record<string, string> = {};
        if (version) p.v = String(version);
        return p;
    }, [version]);
    const { data } = useGatewayGet<SuggestResponse>('calendar_contents_suggest', params, { enabled });
    const suggestions = useMemo(() => (data?.items ?? []).map(i => i.label), [data]);
    return { suggestions, reload: () => setVersion(v => v + 1) };
};
