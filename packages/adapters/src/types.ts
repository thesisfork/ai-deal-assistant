export type Platform = 'taobao' | 'jd' | 'pdd';

export interface TaobaoCredentials {
  appKey: string;
  appSecret: string;
  adzoneId: string;
  /** 默认 https://eco.taobao.com/router/rest */
  endpoint?: string;
}

export interface JdCredentials {
  appKey: string;
  appSecret: string;
  accessToken?: string;
  /** 默认 https://api.jd.com/routerjson */
  endpoint?: string;
}

export interface PddCredentials {
  clientId: string;
  clientSecret: string;
  pid: string;
  /** 默认 https://gw-api.pinduoduo.com/api/router */
  endpoint?: string;
}

export interface Credentials {
  taobao?: TaobaoCredentials;
  jd?: JdCredentials;
  pdd?: PddCredentials;
}

export interface SearchOptions {
  keyword: string;
  pageSize?: number;
  timeoutMs?: number;
}

/** 各平台字段归一后的报价（价格单位：元） */
export interface NormalizedOffer {
  platform: Platform;
  externalId: string;
  title: string;
  shopName: string;
  shopType: 'self' | 'flagship' | 'third';
  /** 划线价 */
  listPrice: number;
  /** 活动价（已含官方立减） */
  promoPrice: number;
  /** 公开券金额（元），到手价引擎会再扣减 */
  couponAmount: number;
  couponLabel?: string;
  couponClaimRequired: boolean;
  imageUrl?: string;
  itemUrl?: string;
  sales?: number;
  /** 佣金率（百分比数值，如 3.5 表示 3.5%） */
  commissionRate?: number;
  deliveryDays?: number;
  officialWarranty?: boolean;
  raw?: unknown;
}

export class PlatformApiError extends Error {
  readonly platform: Platform;
  readonly code?: string | number;

  constructor(platform: Platform, message: string, code?: string | number, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'PlatformApiError';
    this.platform = platform;
    this.code = code;
  }
}

export function configuredPlatforms(credentials: Credentials): Platform[] {
  const platforms: Platform[] = [];
  if (credentials.taobao?.appKey && credentials.taobao.appSecret) platforms.push('taobao');
  if (credentials.jd?.appKey && credentials.jd.appSecret) platforms.push('jd');
  if (credentials.pdd?.clientId && credentials.pdd.clientSecret) platforms.push('pdd');
  return platforms;
}
