/**
 * v2.2.376 土地情報DB：巡回（一覧を1ページ目から最後のページまで見た回）と、売却済みの判定。
 *
 * ─────────────────────────────────────────────
 * 状態は2つ：active 販売中（最近の巡回で一覧に出てきた）／ended 売却済み（一覧を最後まで見たのに続けて出てこなかった）。
 *   ⚠️ 巡回していない一覧の物件は、最後に見たときの状態のまま（売れていても販売中のまま。「売れていないのに売却済み」を作らないため）。
 *   ⚠️ 売却済みの物件がまた一覧に出てきたら、import.ts が販売中に戻す（履歴は「再掲載」）。
 *
 * 一覧（list_key）：一覧ページの URL からページ番号（アットホーム /pageN/、SUUMO・HOME'S ?page=N）を除き、残りの ? の値を名前の順に並べたもの。
 * 巡回が終わったか：拡張機能が読んだ最後のページ番号（lastPage）のページを受けたとき、同じ社員・同じ一覧の取り込みの記録で、
 *   いちばん新しい1ページ目から後に 1〜lastPage のページがそろっているかを確かめる（⚠️ 拡張機能の言うことだけでは決めない）。
 *   そろっていれば estate_crawl に1行（同じ1ページ目の回は1度だけ）。
 * 売却済み：その一覧が最後に出てきた一覧（estate_listing.last_list_key）で、販売中の物件のうち、
 *   **MISSED_CRAWLS 回続けて**巡回に出てこなかったもの（＝ MISSED_CRAWLS 回前の巡回の1ページ目より前にしか見ていない）。
 *   ⚠️ 1回だけで決めないのは、何時間もかかる巡回のあいだに物件が前のページへずれると、1回の巡回では見落とすことがあるため。
 *   売却済みにしたら履歴に「売却済み（sold）」を1行（staff_id は NULL）。
 * ⚠️ 1行ずつ主キーで書く（① は SQL_SAFE_UPDATES）。
 * ─────────────────────────────────────────────
 */
import type { RowDataPacket } from 'mysql2/promise';
import { execute, query, withTransaction } from '../../db/pool';
import { insertHistory } from './import';
import { prefFromPageUrl } from './normalize';
import type { Site } from './sites';

/** 何回続けて巡回に出てこなかったら売却済みにするか */
export const MISSED_CRAWLS = 2;
/** 1ページ目からの巡回をこれより長くは待たない（日をまたぐ巡回に備えて長め） */
const MAX_CRAWL_HOURS = 48;
/** ページ番号の上限（おかしな値を弾く） */
export const MAX_PAGE = 5000;

/** SUUMO の一覧の ta（都道府県コード）→ 都道府県（normalize.ts の並びは都道府県コードの順） */
const PREF_BY_CODE = (() => {
  const names = [
    '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県', '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県',
    '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県',
    '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県', '福岡県', '佐賀県',
    '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県',
  ];
  return new Map(names.map((n, i) => [String(i + 1).padStart(2, '0'), n]));
})();

/**
 * v2.2.376 一覧の鍵に入れないクエリ：ページ番号（page）と1ページの件数（SUUMO の pc・アットホームの limit）。
 * ⚠️ 件数を変えても同じ一覧として巡回の記録がつながるように（巡回スクリプトは SUUMO を pc=100 で開く）。
 */
const NOT_LIST_PARAMS = new Set(['page', 'pc', 'limit']);

/** 一覧ページの URL → 一覧（ページ番号・件数を除く）とページ番号。URL が読めなければ list_key は空 */
export const listPageOf = (pageUrl: string): { listKey: string; page: number } => {
  let url: URL;
  try {
    url = new URL(pageUrl);
  } catch {
    return { listKey: '', page: 1 };
  }
  let page = 1;
  const pathPage = url.pathname.match(/\/page(\d+)\/?$/);
  let path = url.pathname;
  if (pathPage) {
    page = Number(pathPage[1]);
    path = path.slice(0, pathPage.index) + '/';
  }
  const queryPage = url.searchParams.get('page');
  if (queryPage !== null && /^\d+$/.test(queryPage)) page = Number(queryPage);
  const params = [...url.searchParams.entries()].filter(([k]) => !NOT_LIST_PARAMS.has(k)).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const query = params.length > 0 ? `?${new URLSearchParams(params).toString()}` : '';
  const listKey = `${url.host}${path}${query}`.slice(0, 255);
  return { listKey, page: page >= 1 && page <= MAX_PAGE ? page : 1 };
};

/** 一覧の都道府県（URL のローマ字。SUUMO は ta の都道府県コード）。分からなければ空 */
export const prefOfList = (listKey: string): string => {
  const fromPath = prefFromPageUrl(`https://${listKey}`);
  if (fromPath) return fromPath;
  const ta = listKey.match(/[?&]ta=(\d{2})(?:&|$)/)?.[1];
  return ta ? PREF_BY_CODE.get(ta) ?? '' : '';
};

const jst = (offsetHours = 0): string =>
  new Date(Date.now() + (9 + offsetHours) * 3600e3).toISOString().slice(0, 19).replace('T', ' ');

interface StartRow extends RowDataPacket { started_at: string | null }
interface PageRow extends RowDataPacket { page_no: number }
interface CrawlRow extends RowDataPacket { started_at: string }
interface IdRow extends RowDataPacket { id: number }
interface CountRow extends RowDataPacket { n: number }

export interface CrawlOutcome {
  /** この送信で巡回が終わったか */
  complete: boolean;
  pages: number;
  /** 売却済みにした件数 */
  sold: number;
}

/**
 * 最後のページを受けたあとに呼ぶ。巡回がそろっていれば estate_crawl に1行入れ、売却済みを付ける。
 * ⚠️ 取り込みのトランザクションの後で呼ぶ（取り込みの記録が見えるように）。
 */
export const finishCrawlIfComplete = async (
  site: Site, listKey: string, lastPage: number, staffId: number, now: string,
): Promise<CrawlOutcome> => {
  const none: CrawlOutcome = { complete: false, pages: lastPage, sold: 0 };
  if (listKey === '' || lastPage < 1) return none;
  const [start] = await query<StartRow>(
    `SELECT MAX(created_at) AS started_at FROM estate_import_log
      WHERE site = ? AND list_key = ? AND staff_id = ? AND page_no = 1 AND error IS NULL AND created_at >= ?`,
    [site, listKey, staffId, jst(-MAX_CRAWL_HOURS)],
  );
  const startedAt = start?.started_at ?? null;
  if (startedAt === null) return none;
  const pages = await query<PageRow>(
    `SELECT DISTINCT page_no FROM estate_import_log
      WHERE site = ? AND list_key = ? AND staff_id = ? AND error IS NULL AND created_at >= ? AND page_no BETWEEN 1 AND ?`,
    [site, listKey, staffId, startedAt, lastPage],
  );
  if (pages.length < lastPage) return none;

  const [seen] = await query<CountRow>(
    'SELECT COUNT(*) AS n FROM estate_listing WHERE site = ? AND last_list_key = ? AND last_seen_at >= ?',
    [site, listKey, startedAt],
  );
  const inserted = await execute(
    `INSERT IGNORE INTO estate_crawl (site, list_key, pref, pages, items, sold_count, started_at, finished_at, staff_id)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)`,
    [site, listKey, prefOfList(listKey), lastPage, Number(seen?.n ?? 0), startedAt, now, staffId],
  );
  // 同じ巡回の最後のページを送り直しただけ（もう数えてある）
  if (inserted.affectedRows === 0) return { complete: true, pages: lastPage, sold: 0 };

  const sold = await markSold(site, listKey, now);
  if (sold > 0) await execute('UPDATE estate_crawl SET sold_count = ? WHERE id = ?', [sold, inserted.insertId]);
  return { complete: true, pages: lastPage, sold };
};

/** MISSED_CRAWLS 回続けて巡回に出てこなかった販売中の物件を売却済みにする。件数を返す */
export const markSold = async (site: Site, listKey: string, now: string): Promise<number> => {
  const crawls = await query<CrawlRow>(
    `SELECT started_at FROM estate_crawl WHERE site = ? AND list_key = ? ORDER BY started_at DESC LIMIT ${MISSED_CRAWLS}`,
    [site, listKey],
  );
  if (crawls.length < MISSED_CRAWLS) return 0;
  const before = crawls[MISSED_CRAWLS - 1].started_at;
  const rows = await query<IdRow>(
    `SELECT id FROM estate_listing WHERE site = ? AND last_list_key = ? AND status = 'active' AND last_seen_at < ?`,
    [site, listKey, before],
  );
  if (rows.length === 0) return 0;
  return withTransaction(async (tx) => {
    let changed = 0;
    for (const { id } of rows) {
      const r = await tx.execute(
        "UPDATE estate_listing SET status = 'ended', ended_at = ?, updated_at = ? WHERE id = ? AND status = 'active'",
        [now, now, id],
      );
      if (r.affectedRows === 0) continue;
      await insertHistory(tx, id, 'sold', null, null, { status: 'active' }, { status: 'ended' }, null, now);
      changed += 1;
    }
    return changed;
  });
};

/** 最後に最後まで見てからこの時間がたった一覧は「古い」（画面で黄色）。毎日巡回する前提 */
export const STALE_HOURS = 36;
/** 巡回の状況に出す一覧（この日数のあいだに巡回または途中までの巡回があったもの） */
const STATUS_DAYS = 30;

interface LastCrawlRow extends RowDataPacket {
  site: Site;
  list_key: string;
  pref: string;
  pages: number;
  items: number;
  sold_count: number;
  started_at: string;
  finished_at: string;
}
interface ProgressRow extends RowDataPacket {
  site: Site;
  list_key: string;
  staff_id: number | null;
  staff_name: string | null;
  started_at: string;
}
interface ProgressPageRow extends RowDataPacket { pages: number; last_page: number | null; last_at: string }

/**
 * 巡回の状況（GET・ログインしていれば誰でも。土地情報の画面の「巡回の状況」）。
 * 一覧ごとに：最後に最後まで見た回（日時・ページ・売却済みの件数）と、いま途中の巡回（1ページ目から何ページまで）。
 */
export const runEstateCrawlStatus = async () => {
  const from = jst(-STATUS_DAYS * 24);
  const [crawls, starts] = await Promise.all([
    query<LastCrawlRow>(
      `SELECT c.site, c.list_key, c.pref, c.pages, c.items, c.sold_count, c.started_at, c.finished_at
         FROM estate_crawl c
         JOIN (SELECT site, list_key, MAX(started_at) AS s FROM estate_crawl WHERE finished_at >= ? GROUP BY site, list_key) m
           ON m.site = c.site AND m.list_key = c.list_key AND m.s = c.started_at`,
      [from],
    ),
    // 社員ごとの、いちばん新しい1ページ目（途中の巡回の始まり）
    query<ProgressRow>(
      `SELECT g.site, g.list_key, g.staff_id, MAX(s.name) AS staff_name, MAX(g.created_at) AS started_at
         FROM estate_import_log g LEFT JOIN staff s ON s.id = g.staff_id
        WHERE g.page_no = 1 AND g.error IS NULL AND g.list_key <> '' AND g.created_at >= ?
        GROUP BY g.site, g.list_key, g.staff_id`,
      [jst(-MAX_CRAWL_HOURS)],
    ),
  ]);
  const keyOf = (site: string, listKey: string) => `${site} ${listKey}`;
  const lists = new Map<string, {
    site: Site; listKey: string; pref: string;
    last: { startedAt: string; finishedAt: string; pages: number; items: number; sold: number } | null;
    progress: { startedAt: string; pages: number; lastPage: number | null; lastAt: string; staffName: string } | null;
  }>();
  for (const c of crawls) {
    lists.set(keyOf(c.site, c.list_key), {
      site: c.site, listKey: c.list_key, pref: c.pref || prefOfList(c.list_key),
      last: { startedAt: c.started_at, finishedAt: c.finished_at, pages: Number(c.pages), items: Number(c.items), sold: Number(c.sold_count) },
      progress: null,
    });
  }
  for (const s of starts) {
    const key = keyOf(s.site, s.list_key);
    const entry = lists.get(key) ?? { site: s.site, listKey: s.list_key, pref: prefOfList(s.list_key), last: null, progress: null };
    // 最後まで見た回より後に始めた巡回だけ（⚠️ 終わった回の1ページ目は除く）
    if (entry.last !== null && s.started_at <= entry.last.startedAt) { lists.set(key, entry); continue; }
    const [p] = await query<ProgressPageRow>(
      `SELECT COUNT(DISTINCT page_no) AS pages, MAX(last_page) AS last_page, MAX(created_at) AS last_at FROM estate_import_log
        WHERE site = ? AND list_key = ? AND error IS NULL AND created_at >= ? AND ${s.staff_id === null ? 'staff_id IS NULL' : 'staff_id = ?'}`,
      s.staff_id === null ? [s.site, s.list_key, s.started_at] : [s.site, s.list_key, s.started_at, s.staff_id],
    );
    const progress = {
      startedAt: s.started_at, pages: Number(p?.pages ?? 0), lastPage: p?.last_page === null || p?.last_page === undefined ? null : Number(p.last_page),
      lastAt: p?.last_at ?? s.started_at, staffName: s.staff_name ?? '（不明）',
    };
    // 同じ一覧を2人が途中まで見ているときは、新しく始めたほう
    if (entry.progress === null || entry.progress.startedAt < progress.startedAt) entry.progress = progress;
    lists.set(key, entry);
  }
  const staleBefore = jst(-STALE_HOURS);
  const rows = [...lists.values()]
    .map((l) => ({ ...l, stale: l.last === null || l.last.finishedAt < staleBefore }))
    .sort((a, b) => (a.site === b.site ? a.listKey.localeCompare(b.listKey) : a.site.localeCompare(b.site)));
  return { status: 'ok', staleHours: STALE_HOURS, missedCrawls: MISSED_CRAWLS, rows };
};
