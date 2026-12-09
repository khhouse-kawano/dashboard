/**
 * Dashboard のページ（本番・ローカル）で動く。ログインの token（localStorage の token）を拡張機能へ写す。
 * これで「Dashboard にログインしていれば拡張機能も使える」になる。
 * ⚠️ token はログ・画面に出さない。読むのはこのページの localStorage だけ。
 */
import { envOfDashboard } from '../shared/config';

const env = envOfDashboard(location.origin);

if (env) {
  let last: string | null | undefined;
  const copy = () => {
    const token = localStorage.getItem('token');
    if (token === last) return;
    last = token;
    chrome.runtime.sendMessage({ type: 'token', env, token }).catch(() => {
      last = undefined; // 拡張機能を入れ直した直後など。次の確認で送り直す
    });
  };
  copy();
  // ログイン・ログアウトは同じタブの中で起きるので、storage イベントだけでは気づけない。値が変わったときだけ送る
  window.setInterval(copy, 5000);
  window.addEventListener('storage', copy);
}
