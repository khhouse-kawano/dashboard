import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePagedList } from '../hooks/usePagedList';
import { useColumnVisibility } from '../hooks/useColumnVisibility';
import ColumnToggle from '../ui/ColumnToggle';
import EstateTable, { ESTATE_COLUMNS, ESTATE_FIRST_DIR, estateNoFallback, type EstateColumnKey, type EstateSortKey } from './EstateTable';
import type { EstateListRow } from './estateTypes';

/**
 * 顧客の希望に合う土地の表（v2.2.376 新規。顧客の編集 information/InformationEdit.tsx の「土地検索」で出す）。
 *
 * ─────────────────────────────────────────────
 * ⚠️ ② の GET estate_list に wishElementary・wishJunior・wishPlace を付けて読む（backend-express/src/features/estateDb/wish.ts）。
 *   希望の学校区・建設予定地の **どれか** に合う販売中の土地。両方に合う物件が先。meta=off（KPI・選択肢は要らない）。
 * ⚠️ 30件ずつ読み、表の枠を下までスクロールすると次の30件（shared/hooks/usePagedList）。
 * ⚠️ 表は土地情報と同じ部品（EstateTable）。顧客の編集のモーダルは xl（幅 約1140px）なので、はじめは 物件・サイト・所在地・価格・坪数・坪単価・学校区 だけ出す
 *   （交通・建ぺい／容積・掲載会社・ほかに掲載は「表示する項目」で出せる。人ごとに残す user_state 'columns.estateWish'）。
 *   選ぶ欄（まとめて開く）と履歴は出さない（モーダルの上にモーダルを重ねないため）。物件名を押すとポータルのページが開く。
 * ⚠️ 出したら表の見出しまでスクロールしてフォーカスする。条件を変えて探し直すときは、呼ぶ側が key を変えて作り直す。
 * ⚠️ CSS は接頭辞 ews_（表の中は EstateTable の edb_）。
 * ─────────────────────────────────────────────
 */
export type EstateWish = { elementary: string[]; junior: string[]; place: string };

/** はじめは隠す列（xl のモーダルに収めるため） */
const HIDDEN_FIRST: EstateColumnKey[] = ['access', 'ratio', 'company', 'others'];
const WISH_COLUMNS = ESTATE_COLUMNS.filter((c) => c.key !== 'history').map((c) => (HIDDEN_FIRST.includes(c.key) ? { ...c, hidden: true } : c));
/** 表の枠の高さ（px） */
const TABLE_HEIGHT = 420;

const CSS = `
.ews_wrap { margin-top: 14px; padding: 12px 14px; background: #fff; border: 1px solid #bfdbfe; border-radius: 10px; font-size: 13px; color: #1f2937; outline: none; scroll-margin-top: 12px; }
.ews_head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 6px; }
.ews_title { font-size: 14px; font-weight: 700; letter-spacing: 1px; }
.ews_count { font-size: 12px; color: #4b5563; }
.ews_close { margin-left: auto; }
.ews_cond { font-size: 11.5px; color: #374151; background: #eff6ff; border-radius: 8px; padding: 6px 10px; margin-bottom: 8px; }
.ews_cond b { margin-right: 4px; }
.ews_error { font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 12px; margin-bottom: 8px; }
.ews_note { font-size: 11px; color: #92400e; line-height: 1.7; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 6px 10px; margin-top: 8px; }
`;

type Props = { wish: EstateWish; onClose: () => void };

const EstateWishSearch: React.FC<Props> = ({ wish, onClose }) => {
    const sectionRef = useRef<HTMLElement>(null);
    const tableWrapRef = useRef<HTMLDivElement>(null);
    const columns = useColumnVisibility(WISH_COLUMNS, 'columns.estateWish');
    const [sort, setSort] = useState<{ sort: EstateSortKey; dir: 'asc' | 'desc' }>({ sort: 'lastSeen', dir: 'desc' });
    const params = useMemo(() => ({
        wishElementary: wish.elementary.join(','), wishJunior: wish.junior.join(','), wishPlace: wish.place, meta: 'off', sort: sort.sort, dir: sort.dir,
    }), [wish, sort]);
    const { rows, total, loading, error, onScroll } = usePagedList<EstateListRow>({
        request: 'estate_list', params, scrollRef: tableWrapRef, fallback: estateNoFallback,
    });

    useEffect(() => {
        sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        sectionRef.current?.focus({ preventScroll: true });
    }, []);

    const toggleSort = (key: EstateSortKey) =>
        setSort((s) => (s.sort === key ? { sort: key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { sort: key, dir: ESTATE_FIRST_DIR[key] }));
    const mark = (key: EstateSortKey) => (sort.sort === key ? (sort.dir === 'asc' ? '▲' : '▼') : '');
    const schools = [...wish.elementary.map((s) => `小 ${s}`), ...wish.junior.map((s) => `中 ${s}`)];

    return (
        <section ref={sectionRef} className="ews_wrap" tabIndex={-1} aria-label="希望に合う土地" data-testid="estate-wish-search">
            <style>{CSS}</style>
            <div className="ews_head">
                <span className="ews_title"><i className="fa-solid fa-map-location-dot me-1" aria-hidden="true" />希望に合う土地</span>
                {!loading && error === '' && <span className="ews_count"><b>{total.toLocaleString()}</b> 件（販売中・同じ土地はまとめて1件）</span>}
                <button type="button" className="btn btn-sm btn-outline-secondary ews_close" onClick={onClose}>閉じる</button>
            </div>
            <div className="ews_cond">
                {schools.length > 0 && <span className="me-3"><b>希望の学校区</b>{schools.join('・')}</span>}
                {wish.place !== '' && <span><b>建設予定地</b>{wish.place}</span>}
                <div className="text-muted">どれかに合う販売中の土地です（学校区と建設予定地の両方に合う物件が先）。建設予定地から市区町村が分かるときは、学校区はその市区町村の中だけで探します。</div>
            </div>
            {error !== '' && <div className="ews_error" role="alert">{error}</div>}
            <ColumnToggle columns={WISH_COLUMNS} visible={columns.visible} onToggle={columns.toggle} onReset={columns.reset} />
            <EstateTable
                rows={rows} loading={loading} error={error} columns={columns.visibleColumns} mark={mark} onSort={toggleSort}
                wrapRef={tableWrapRef} onScroll={onScroll} height={TABLE_HEIGHT}
            />
            <div className="ews_note">
                物件名を押すとポータルのページが開きます。学校区は物件の位置から推定した目安です（正式な通学区域は各市区町村の教育委員会で確かめてください）。
                集まっているのは、社員が拡張機能でポータルの一覧を見た物件だけです。
            </div>
        </section>
    );
};

export default EstateWishSearch;
