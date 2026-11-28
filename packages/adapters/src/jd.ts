import { postForm } from './http';
import { formatTimestampBeijing, signParams } from './sign';
import {
  PlatformApiError,
  type JdCredentials,
  type NormalizedOffer,
  type SearchOptions,
} from './types';

const DEFAULT_ENDPOINT = 'https://api.jd.com/routerjson';

/**
 * 京东联盟 · 商品查询（jd.union.open.goods.query）
 * 文档：https://union.jd.com/ / https://jos.jd.com/
 * 说明：京东返回的 queryResult 是 JSON 字符串，需要二次解析。
 */
export async function searchJd(
  credentials: JdCredentials,
  options: SearchOptions,
): Promise<NormalizedOffer[]> {
  const goodsReqDTO = {
    keyword: options.keyword,
    pageIndex: 1,
    pageSize: options.pageSize ?? 10,
  };
  const params: Record<string, string> = {
    method: 'jd.union.open.goods.query',
    app_key: credentials.appKey,
    timestamp: formatTimestampBeijing(),
    format: 'json',
    v: '1.0',
    sign_method: 'md5',
    '360buy_param_json': JSON.stringify({ goodsReqDTO }),
  };
  if (credentials.accessToken) params.access_token = credentials.accessToken;

  const sign = signParams(params, credentials.appSecret);
  let json: Record<string, unknown>;
  try {
    json = await postForm(
      credentials.endpoint ?? DEFAULT_ENDPOINT,
      { ...params, sign },
      { timeoutMs: options.timeoutMs },
    );
  } catch (error) {
    throw new PlatformApiError('jd', `京东联盟请求失败：${(error as Error).message}`, undefined, {
      cause: error,
    });
  }

  const error = json.error_response as { code?: string; zh_desc?: string; en_desc?: string } | undefined;
  if (error) {
    throw new PlatformApiError(
      'jd',
      `京东联盟返回错误：${error.zh_desc ?? error.en_desc ?? error.code ?? 'unknown'}`,
      error.code,
    );
  }

  const response = json.jd_union_open_goods_query_responce as { queryResult?: unknown } | undefined;
  const rawResult = response?.queryResult;
  let parsed: { code?: number | string; message?: string; data?: unknown[] } | undefined;
  if (typeof rawResult === 'string') {
    try {
      parsed = JSON.parse(rawResult) as { code?: number | string; message?: string; data?: unknown[] };
    } catch {
      throw new PlatformApiError('jd', '京东联盟 queryResult 解析失败');
    }
  } else if (rawResult && typeof rawResult === 'object') {
    parsed = rawResult as { code?: number | string; message?: string; data?: unknown[] };
  }

  if (parsed?.code !== undefined && String(parsed.code) !== '0') {
    throw new PlatformApiError('jd', `京东联盟返回错误：${parsed.message ?? parsed.code}`, parsed.code);
  }

  const items = Array.isArray(parsed?.data) ? parsed.data : [];
  return items.map((item) => mapJdItem(item as Record<string, unknown>));
}

/** 京东商品字段归一（价格为元） */
export function mapJdItem(raw: Record<string, unknown>): NormalizedOffer {
  const priceInfo = (raw.priceInfo ?? {}) as Record<string, unknown>;
  const couponInfo = (raw.couponInfo ?? {}) as Record<string, unknown>;
  const shopInfo = (raw.shopInfo ?? {}) as Record<string, unknown>;
  const commissionInfo = (raw.commissionInfo ?? {}) as Record<string, unknown>;
  const imageInfo = (raw.imageInfo ?? {}) as Record<string, unknown>;

  const price = toNumber(priceInfo.price);
  const lowestCouponPrice = toNumber(priceInfo.lowestCouponPrice);
  const couponAmount = lowestCouponPrice > 0 && lowestCouponPrice < price ? price - lowestCouponPrice : 0;

  const couponList = Array.isArray(couponInfo.couponList) ? (couponInfo.couponList as Array<Record<string, unknown>>) : [];
  const bestCoupon = couponList
    .map((item) => toNumber(item.discount))
    .sort((a, b) => b - a)[0];

  const shopName = String(shopInfo.shopName ?? '京东店铺');
  const isSelf = shopName.includes('自营');
  const images = Array.isArray(imageInfo.imageList) ? (imageInfo.imageList as Array<Record<string, unknown>>) : [];

  return {
    platform: 'jd',
    externalId: String(raw.skuId ?? ''),
    title: String(raw.skuName ?? ''),
    shopName,
    shopType: isSelf ? 'self' : 'third',
    listPrice: price,
    promoPrice: price,
    couponAmount: couponAmount || bestCoupon || 0,
    couponLabel: couponAmount > 0 ? '京东优惠券' : undefined,
    couponClaimRequired: couponAmount > 0,
    imageUrl: images.length > 0 ? toOptionalString(images[0]?.url) : undefined,
    itemUrl: toOptionalString(raw.materialUrl) ?? toOptionalString(raw.itemUrl),
    sales: toOptionalNumber(raw.inOrderCount30Days),
    // 京东佣金率通常以百分比数值返回，联调时校验
    commissionRate: toOptionalNumber(commissionInfo.commissionRate),
    deliveryDays: isSelf ? 1 : 3,
    officialWarranty: isSelf,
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
