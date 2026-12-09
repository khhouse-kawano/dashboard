import type { Env } from './types';

/**
 * 送り先は ① の入口だけ（① が ② へ中継する）。⚠️ ここ以外へ fetch しない。
 */
export const ENDPOINTS: Record<Env, string> = {
  production: 'https://khg-marketing.info/dashboard/api/gateway/',
  local: 'http://localhost:8080/',
};

export const ENV_LABEL: Record<Env, string> = { production: '本番', local: 'ローカル' };

/** Dashboard のページの origin から、どちらの環境の token かを決める */
export const envOfDashboard = (origin: string): Env | null => {
  if (origin === 'https://khg-marketing.info') return 'production';
  if (/^http:\/\/localhost:\d+$/.test(origin)) return 'local';
  return null;
};

/** 送れなかった送信を貯めておく上限（古いものから捨てる） */
export const MAX_QUEUE = 100;
