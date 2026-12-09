/**
 * ポップアップ：ログインの状態・今日送った件数（サイト別）・未送信・最後のエラー・読み取りの状態。
 * ⚠️ token の値は出さない（ある／ないだけ）。⚠️ ページを開くのは人のクリックだけ（Dashboard のログイン画面）。
 */
import { ENV_LABEL } from '../shared/config';
import { loadStore, saveStore, todayJst } from '../shared/store';
import type { Env, Site } from '../shared/types';

const SITE_LABEL: Record<Site, string> = { athome: 'アットホーム' };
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
  void saveStore({ env: (e.target as HTMLSelectElement).value as Env }).then(render);
});

$<HTMLButtonElement>('flush').addEventListener('click', async (e) => {
  const button = e.currentTarget as HTMLButtonElement;
  button.disabled = true;
  await chrome.runtime.sendMessage({ type: 'flush' });
  button.disabled = false;
  await render();
});

void render();
