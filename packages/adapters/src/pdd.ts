import { postForm } from './http';
import { signParams, timestampSeconds } from './sign';
import {
  PlatformApiError,
  type NormalizedOffer,
  type PddCredentials,
  type SearchOptions,
} from './types';

const DEFAULT_ENDPOINT = 'https://gw-api.pinduoduo.com/api/router';

/**
 * 多多进宝 · 商品搜索（pdd.ddk.goods.search）
 * 文档：https://open.pinduoduo.com/
 * 说明：金额字段单位为「分」，需要 /100 转元。
 */
export async function searchPdd(
  credentials: PddCredentials,
  options: SearchOptions,
): Promise<NormalizedOffer[]> {
  const params: Record<string, string> = {
    type: 'pdd.ddk.goods.search',
    client_id: credentials.clientId,
    timestamp: String(timestampSeconds()),
    data_type: 'JSON',
    keyword: options.keyword,
    page: '1',
    page_size: String(options.pageSize ?? 10),
    pid: credentials.pid,
  };

  const sign = signParams(params, credentials.clientSecret);
  let json: Record<string, unknown>;
  try {
    json = await postForm(
      credentials.endpoint ?? DEFAULT_ENDPOINT,
      { ...params, sign },
      { timeoutMs: options.timeoutMs },
    );
  } catch (error) {
    throw new PlatformApiError('pdd', `多多进宝请求失败：${(error as Error).message}`, undefined, {
      cause: error,
    });
  }

  const error = json.error_response as
    | { error_code?: number; error_msg?: string; sub_msg?: string; sub_code?: string }
    | undefined;
  if (error) {
    throw new PlatformApiError(
      'pdd',
      `多多进宝返回错误：${error.sub_msg ?? error.error_msg ?? error.sub_code ?? error.error_code ?? 'unknown'}`,
      error.error_code,
    );
  }

  const response = json.goods_search_response as { goods_list?: unknown[] } | undefined;
  const items = response?.goods_list;
  if (!Array.isArray(items)) return [];
  return items.map((item) => mapPddItem(item as Record<string, unknown>));
}

/** 多多进宝字段归一（分 → 元） */
export function mapPddItem(raw: Record<string, unknown>): NormalizedOffer {
  const listPrice = toNumber(raw.goods_price) / 100;
  const promoPrice = toNumber(raw.min_group_price, toNumber(raw.goods_price)) / 100;
  const couponAmount = toNumber(raw.coupon_discount) / 100;
  const shopName = String(raw.mall_name ?? '拼多多店铺');

  return {
    platform: 'pdd',
    externalId: String(raw.goods_id ?? ''),
    title: String(raw.goods_name ?? ''),
    shopName,
    shopType: 'third',
    listPrice: Math.max(listPrice, promoPrice),
    promoPrice,
    couponAmount,
    couponLabel: couponAmount > 0 ? `百亿补贴券 ¥${couponAmount}` : undefined,
    couponClaimRequired: couponAmount > 0,
    imageUrl: toOptionalString(raw.goods_image_url) ?? toOptionalString(raw.goods_thumbnail_url),
    sales: toOptionalNumber(raw.sales_tip),
    // 多多进宝 promotion_rate 通常为千分比（100 = 10%），联调时校验
    commissionRate: toOptionalNumber(raw.promotion_rate),
    deliveryDays: 2,
    officialWarranty: false,
    raw,
  };
}

function toNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number.parseFloat(String(value ?? ''));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toOptionalNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = typeof value === 'number' ? value : Number.parseFloat(String(value));
  return Number.isFinite(parsed) ? parsed : undefined;
}

function toOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}
