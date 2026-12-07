import apiClient from '../../utils/apiClient';
import { compareBy } from '../header/system/headerPageRules';
import { GUIDE_SCREENS } from '../guide/guideScreens';
import { HEADER_SCREENS } from '../header/headerScreens';
import { REALTY_MENU } from '../realty/RealtyMenu';

/**
 * アクセス記録（AccessLog.tsx）の型と、表示を整える関数（v2.2.355 で AccessLog.tsx から分けた。中身は同じ）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 画面の名前は、左のメニュー（guideScreens.ts）・ヘッダー（headerScreens.tsx）・不動産企画係（RealtyMenu.tsx）から URL で引く。
 *   ⚠️ headerScreens.tsx はアクセス記録の画面を読み込むので（循環）、HEADER_SCREENS は buildScreenNames を呼んだときに読む（モジュールの最初では読まない）。
 * ─────────────────────────────────────────────
 */

/** 明細の1行（② access_log_page / access_log_list） */
export type LogRow = {
    id: number;
    staffId: number;
    staffName: string;
    authority: string;
    division: string;
    path: string;
    openedAt: string;
    lastSeenAt: string | null;
    seconds: number | null;
    ip: string;
    userAgent: string;
};
/** ⚠️ type で書く（useSortable の Record<string, unknown> に入れられるように） */
export type PathRow = { path: string; views: number; staffCount: number; avgSeconds: number | null; lastAt: string };
export type StaffRow = { staffId: number; staffName: string; views: number; screens: number; lastAt: string };

/** 最初のページだけに届く KPI・画面ごと・担当者ごとの集計（v2.2.319。明細の行は rows で30件ずつ） */
export interface ListMeta {
    from: string;
    to: string;
    totals: { views: number; staffCount: number; screens: number };
    byPath: PathRow[];
    byStaff: StaffRow[];
    staffNames: string[];
    truncated: boolean;
    maxRows: number;
    keepMonths: number;
}

export type Tab = 'path' | 'staff' | 'rows';
export type Filter = { from: string; to: string; staff: string; path: string; q: string };
/** ② に送る条件（⚠️ キーは URL と同じ。sort・dir は明細の並べ替え） */
export type Conditions = Filter & { sort: string; dir: string };
export const DEFAULT_ROWS_SORT = { key: 'openedAt', dir: 'desc' };

/** ② に届かないときの予備：今までの POST の access_log_list を読み、明細を ② と同じ式で並べる */
export const loadAllLogs = async (p: Record<string, string>) => {
    const res = await apiClient.post('', {
        request: 'access_log_list', from: p.from ?? '', to: p.to ?? '', staff: p.staff ?? '', path: p.path ?? '', q: p.q ?? '',
    });
    const { rows = [], status, ...meta } = res.data ?? {};
    if (status !== 'ok') throw new Error('unexpected response');
    const sorted = [...(rows as LogRow[])].sort(compareBy(p.sort ?? DEFAULT_ROWS_SORT.key, (p.dir ?? DEFAULT_ROWS_SORT.dir) === 'asc' ? 'asc' : 'desc'));
    return { rows: sorted, meta };
};

export const DIVISION: Record<string, string> = { order: '注文', spec: '建売', used: '中古', all: '全事業', realty: '不動産企画係' };

/** URL → 画面の名前（⚠️ 描くときに作る。上の注記） */
export const buildScreenNames = (): Map<string, string> => {
    const names = new Map<string, string>();
    const add = (path: string | undefined, name: string) => {
        const p = (path ?? '').split('?')[0];
        if (p !== '' && !names.has(p)) names.set(p, name);
    };
    Object.entries(GUIDE_SCREENS).forEach(([name, s]) => {
        if (typeof s.route === 'string') add(s.route, name);
        else if (s.route) Object.values(s.route).forEach((r) => add(r, name));
    });
    HEADER_SCREENS.forEach((s) => add(s.path, s.menu ? `${s.menu} › ${s.item}` : s.item));
    REALTY_MENU.forEach((g) => g.items.forEach((i) => add(i.path, `不動産企画係 › ${i.label}`)));
    return names;
};

/** 滞在時間（⚠️ heartbeat が1回も届かなければ 20秒未満） */
export const duration = (seconds: number | null): string => {
    if (seconds === null) return '20秒未満';
    if (seconds < 60) return `${seconds}秒`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}分`;
    return `${Math.floor(seconds / 3600)}時間${Math.floor((seconds % 3600) / 60)}分`;
};

/** 端末（User-Agent を短く） */
export const device = (ua: string): string => {
    const os = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : '';
    const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : /Firefox\//.test(ua) ? 'Firefox' : '';
    return [os, browser].filter(Boolean).join(' ・ ') || (ua === '' ? '不明' : 'その他');
};
