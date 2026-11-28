export * from './types';
export * from './sign';
export * from './http';
export * from './taobao';
export * from './jd';
export * from './pdd';

import { searchJd } from './jd';
import { searchPdd } from './pdd';
import { searchTaobao } from './taobao';
import type { Credentials, NormalizedOffer, Platform, SearchOptions } from './types';

/** 按平台分发搜索；未配置凭据时抛错 */
export async function searchPlatform(
  platform: Platform,
  credentials: Credentials,
  options: SearchOptions,
): Promise<NormalizedOffer[]> {
  switch (platform) {
    case 'taobao':
      if (!credentials.taobao) throw new Error('淘宝联盟凭据未配置');
      return searchTaobao(credentials.taobao, options);
    case 'jd':
      if (!credentials.jd) throw new Error('京东联盟凭据未配置');
      return searchJd(credentials.jd, options);
    case 'pdd':
      if (!credentials.pdd) throw new Error('多多进宝凭据未配置');
      return searchPdd(credentials.pdd, options);
    default:
      return [];
  }
}
