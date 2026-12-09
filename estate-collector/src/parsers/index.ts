import type { SiteParser } from '../shared/types';
import { athomeParser } from './athome';

/** ホスト名から読み取りを選ぶ（サイトを足すときはここに1行） */
const PARSERS: Record<string, SiteParser> = {
  'www.athome.co.jp': athomeParser,
};

export const parserFor = (hostname: string): SiteParser | null => PARSERS[hostname] ?? null;
