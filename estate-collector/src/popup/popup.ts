/**
 * ポップアップ：ログインの状態・今日送った件数（サイト別）・未送信・最後のエラー・読み取りの状態。
 * ⚠️ token の値は出さない（ある／ないだけ）。⚠️ ページを開くのは人のクリックだけ（Dashboard のログイン画面・巡回リストの一覧ページ）。
 * v2.2.366 巡回リスト（② estate_patrol_list を background が読む）。押した一覧ページを新しいタブで開く（自動では開かない・回らない）。
 * v2.2.376 最後に一覧を最後のページまで見終わった回（ページ数・売却済みにした件数）。
 */
import { ENV_LABEL } from '../shared/config';
import { loadStore, saveStore, todayJst } from '../shared/store';
import { SITE_LABEL, type Env, type PatrolResult, type Site } from '../shared/types';

const DASHBOARD_URL: Record<Env, string> = {
  production: 'https://khg-marketing.info/dashboard/',
  local: 'http://localhost:3000/dashboard/',
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const el = (tag: string, text: string, className = ''): HTMLElement => {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
};

/** 巡回リスト（今日まだ誰も取り込んでいない一覧は「今日まだ」） */
const renderPatrol = async () => {
  const box = $('patrol');
  box.replaceChildren(el('li', '読み込み中…', 'sub'));
  const result = (await chrome.runtime.sendMessage({ type: 'patrol' })) as PatrolResult | undefined;
  if (!result || !result.ok) {
    box.replaceChildren(el('li', result?.message ?? '読み込めませんでした', 'ng'));
    return;
  }
  if (result.rows.length === 0) {
    box.replaceChildren(el('li', '巡回リストはまだありません（管理者が Dashboard で登録します）', 'sub'));
    return;
  }
  const today = todayJst();
  box.replaceChildren(
    ...result.rows.map((r) => {
      const li = el('li', '');
      const link = el('a', r.label);
      link.title = r.url;
      link.addEventListener('click', () => void chrome.tabs.create({ url: r.url }));
      const last = r.lastAt === null ? 'まだ取り込まれていません' : `最後：${r.lastAt}${r.lastStaff ? `（${r.lastStaff}）` : ''}`;
      const todayDone = r.lastAt !== null && r.lastAt.slice(0, 10) === today;
      li.append(link, el('div', `${todayDone ? '✓ 今日 ' : ''}${SITE_LABEL[r.site] ?? r.site}・${last}`, todayDone ? 'sub ok' : 'sub'));
      return li;
    }),
  );
};

const render = async () => {
  const store = await loadStore();
  $('version').textContent = `v${chrome.runtime.getManifest().version}`;

  const envSelect = $<HTMLSelectElement>('env');
  envSelect.replaceChildren(
    ...(Object.keys(ENV_LABEL) as Env[]).map((env) => {
      const option = el('option', ENV_LABEL[env]) as HTMLOptionElement;
      option.value = env;
      option.selected = env === store.env;
      return option;
    }),
  );

  const login = $('login');
  if (store.tokens[store.env]) {
    login.replaceChildren(el('span', '● Dashboard にログイン済み', 'ok'));
  } else {
    const open = el('button', 'Dashboard を開く');
    open.addEventListener('click', () => void chrome.tabs.create({ url: DASHBOARD_URL[store.env] }));
    login.replaceChildren(el('div', 'Dashboard を開いてログインしてください', 'ng'), open);
  }

  const perSite = store.stats.date === todayJst() ? store.stats.perSite : {};
  $('stats').replaceChildren(
    ...(Object.keys(SITE_LABEL) as Site[]).map((site) => {
      const li = el('li', '');
      li.append(el('span', SITE_LABEL[site]), el('span', `${perSite[site] ?? 0} 件`));
      return li;
    }),
  );

  $('queueBox').hidden = store.queue.length === 0;
  $('queue').replaceChildren(el('span', `未送信 ${store.queue.length} ページ分`, 'warn'));

  $('error').replaceChildren(
    store.lastError ? el('span', `${store.lastError.at}　${store.lastError.message}`, 'ng') : el('span', 'なし', 'ok'),
  );

  const crawl = store.lastCrawl;
  $('crawl').replaceChildren(
    ...(crawl === null
      ? [el('span', 'まだありません（一覧を1ページ目から最後のページまで続けて見ると記録されます）', 'sub')]
      : [
          el('div', `${SITE_LABEL[crawl.site]}：${crawl.pages} ページを最後まで見ました・売却済み ${crawl.sold} 件`, 'ok'),
          el('div', `${crawl.at}　${crawl.pageUrl}`, 'url'),
        ]),
  );

  const health = store.health;
  $('health').replaceChildren(
    ...(health === null
      ? [el('span', 'まだ一覧ページを開いていません')]
      : [
          health.ok
            ? el('div', `${SITE_LABEL[health.site]}：${health.count} 件を読みました`, 'ok')
            : el('div', `${SITE_LABEL[health.site]}：${health.reason}（拡張機能の直しが要ります）`, 'ng'),
          el('div', `${health.at}　${health.pageUrl}`, 'url'),
        ]),
  );
};

$<HTMLSelectElement>('env').addEventListener('change', (e) => {
  void saveStore({ env: (e.target as HTMLSelectElement).value as Env }).then(render).then(renderPatrol);
});

$<HTMLButtonElement>('flush').addEventListener('click', async (e) => {
  const button = e.currentTarget as HTMLButtonElement;
  button.disabled = true;
  await chrome.runtime.sendMessage({ type: 'flush' });
  button.disabled = false;
  await render();
});

void render();
void renderPatrol();
