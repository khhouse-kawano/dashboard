import React from 'react';
import DataLoading from '../../shared/ui/DataLoading';
import SortableTh from '../../shared/ui/SortableTh';
import { DIVISION, device, duration } from './accessLogFormat';
import type { LogRow, PathRow, StaffRow } from './accessLogFormat';

/**
 * アクセス記録の3つの表（画面ごと・担当者ごと・明細）（v2.2.355 で AccessLog.tsx から分けた）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 見出しは shared/ui/SortableTh.tsx。並べ替えの状態は親が持つ（画面ごと・担当者ごとは shared/hooks/useSortable.ts、明細は ② の sort・dir）。
 *   ⚠️ 数の列と「最後に開いた」は多い順（新しい順）から、名前の列は あいうえお順から。
 * ⚠️ 読み込み中は表の中に DataLoading（shared/ui/DataLoading.tsx）を出す。
 * ⚠️ 画面・担当者の名前を押すと、その画面（人）だけの明細にする（onPath・onStaff）。
 * ─────────────────────────────────────────────
 */

/** 並べ替えの見出しに渡すもの（mark は '▲'・'▼'・''） */
export type SortProps = { mark: (key: string) => string; toggle: (key: string, firstDir?: 'asc' | 'desc') => void };

type CellProps = { screenName: (path: string) => string; onPath: (path: string) => void; onStaff: (name: string) => void };

const PathCell: React.FC<{ path: string } & Pick<CellProps, 'screenName' | 'onPath'>> = ({ path, screenName, onPath }) => (
    <button type="button" className="al_link" title="この画面だけを出す" onClick={() => onPath(path)}>
        {screenName(path) !== '' ? screenName(path) : path}
        {screenName(path) !== '' && <span className="al_sub"> {path}</span>}
    </button>
);
const StaffCell: React.FC<{ name: string; onStaff: (name: string) => void }> = ({ name, onStaff }) => (
    <button type="button" className="al_link" title="この人だけを出す" onClick={() => onStaff(name)}>{name}</button>
);

const Empty: React.FC<{ cols: number; loading: boolean }> = ({ cols, loading }) => (loading
    ? <DataLoading variant="row" colSpan={cols} />
    : <tr><td className="al_td al_empty" colSpan={cols}>該当する記録はありません</td></tr>);

/** 見出し（firstDir：はじめに押したときの向き） */
const head = (s: SortProps, label: string, key: string, width?: number, numeric = false) => (
    <SortableTh className="al_th" numClass={numeric ? 'al_num' : undefined} style={{ width }} label={label} mark={s.mark(key)}
        onClick={() => s.toggle(key, numeric || key.endsWith('At') ? 'desc' : 'asc')} />
);

export const PathTable: React.FC<{ rows: PathRow[]; sort: SortProps; loading: boolean } & Pick<CellProps, 'screenName' | 'onPath'>> = ({ rows, sort, loading, screenName, onPath }) => (
    <>
        <thead>
            <tr>
                {head(sort, '画面', 'path')}
                {head(sort, '開いた回数', 'views', 110, true)}
                {head(sort, '人数', 'staffCount', 80, true)}
                {head(sort, '平均の滞在', 'avgSeconds', 110, true)}
                {head(sort, '最後に開いた', 'lastAt', 140)}
            </tr>
        </thead>
        <tbody>
            {rows.length === 0 && <Empty cols={5} loading={loading} />}
            {rows.map((r) => (
                <tr key={r.path} className="al_row">
                    <td className="al_td"><PathCell path={r.path} screenName={screenName} onPath={onPath} /></td>
                    <td className="al_td al_num">{r.views.toLocaleString()}</td>
                    <td className="al_td al_num">{r.staffCount.toLocaleString()}</td>
                    <td className="al_td al_num">{duration(r.avgSeconds)}</td>
                    <td className="al_td al_time">{r.lastAt}</td>
                </tr>
            ))}
        </tbody>
    </>
);

export const StaffTable: React.FC<{ rows: StaffRow[]; sort: SortProps; loading: boolean; onStaff: (name: string) => void }> = ({ rows, sort, loading, onStaff }) => (
    <>
        <thead>
            <tr>
                {head(sort, '担当者', 'staffName')}
                {head(sort, '開いた回数', 'views', 110, true)}
                {head(sort, '画面の種類', 'screens', 110, true)}
                {head(sort, '最後に開いた', 'lastAt', 140)}
            </tr>
        </thead>
        <tbody>
            {rows.length === 0 && <Empty cols={4} loading={loading} />}
            {rows.map((r) => (
                <tr key={r.staffId} className="al_row">
                    <td className="al_td"><StaffCell name={r.staffName} onStaff={onStaff} /></td>
                    <td className="al_td al_num">{r.views.toLocaleString()}</td>
                    <td className="al_td al_num">{r.screens.toLocaleString()}</td>
                    <td className="al_td al_time">{r.lastAt}</td>
                </tr>
            ))}
        </tbody>
    </>
);

export const RowsTable: React.FC<{ rows: LogRow[]; total: number; sort: SortProps; loading: boolean } & CellProps> = ({ rows, total, sort, loading, screenName, onPath, onStaff }) => (
    <>
        <thead>
            <tr>
                {head(sort, '開いた日時', 'openedAt', 150)}
                {head(sort, '担当者', 'staffName', 160)}
                {head(sort, '画面', 'path')}
                {head(sort, '滞在', 'seconds', 90, true)}
                {head(sort, 'IP', 'ip', 130)}
                <th className="al_th">端末</th>
            </tr>
        </thead>
        <tbody>
            {rows.length === 0 && <Empty cols={6} loading={loading} />}
            {rows.map((r) => (
                <tr key={r.id} className="al_row">
                    <td className="al_td al_time">{r.openedAt}</td>
                    <td className="al_td">
                        <StaffCell name={r.staffName} onStaff={onStaff} />
                        <div className="al_sub">{r.authority}{r.division !== '' ? ` ・ ${DIVISION[r.division] ?? r.division}` : ''}</div>
                    </td>
                    <td className="al_td"><PathCell path={r.path} screenName={screenName} onPath={onPath} /></td>
                    <td className="al_td al_num">{duration(r.seconds)}</td>
                    <td className="al_td al_ip">{r.ip}</td>
                    <td className="al_td" title={r.userAgent}>{device(r.userAgent)}</td>
                </tr>
            ))}
            {rows.length > 0 && loading && <DataLoading variant="row" colSpan={6} label="続きを読み込み中…" />}
            {rows.length > 0 && !loading && rows.length < total && (
                <tr><td className="al_td al_empty" colSpan={6}>
                    {`${rows.length.toLocaleString()} / ${total.toLocaleString()} 行を表示中（下までスクロールすると続きを読みます）`}
                </td></tr>
            )}
        </tbody>
    </>
);
