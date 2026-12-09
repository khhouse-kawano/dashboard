import type { SiteParser } from '../shared/types';
import { athomeParser } from './athome';
import { homesParser } from './homes';
import { suumoParser } from './suumo';

/** ホスト名から読み取りを選ぶ（サイトを足すときはここに1行） */
const PARSERS: Record<string, SiteParser> = {
  'www.athome.co.jp': athomeParser,
  'suumo.jp': suumoParser,
  'www.homes.co.jp': homesParser,
};

export const parserFor = (hostname: string): SiteParser | null => PARSERS[hostname] ?? null;
