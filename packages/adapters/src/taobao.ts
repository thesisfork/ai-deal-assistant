import { postForm } from './http';
import { formatTimestampBeijing, signParams } from './sign';
import {
  PlatformApiError,
  type NormalizedOffer,
  type SearchOptions,
  type TaobaoCredentials,
} from './types';

const DEFAULT_ENDPOINT = 'https://eco.taobao.com/router/rest';

/**
 * 淘宝联盟 · 物料搜索（taobao.tbk.dg.material.optional.upgrade）
 * 文档：https://open.taobao.com/ （权限需媒体备案 + 推广位 PID）
 * 注意：字段可能随平台版本变化，联调时需要按真实返回校验映射。
 */
export async function searchTaobao(
  credentials: TaobaoCredentials,
  options: SearchOptions,
): Promise<NormalizedOffer[]> {
  const params: Record<string, string> = {
    method: 'taobao.tbk.dg.material.optional.upgrade',
    app_key: credentials.appKey,
    timestamp: formatTimestampBeijing(),
    format: 'json',
    v: '2.0',
    sign_method: 'md5',
    adzone_id: credentials.adzoneId,
    q: options.keyword,
    page_no: '1',
    page_size: String(options.pageSize ?? 10),
  };

  const sign = signParams(params, credentials.appSecret);
  let json: Record<string, unknown>;
  try {
    json = await postForm(
      credentials.endpoint ?? DEFAULT_ENDPOINT,
      { ...params, sign },
      { timeoutMs: options.timeoutMs },
    );
  } catch (error) {
    throw new PlatformApiError('taobao', `淘宝联盟请求失败：${(error as Error).message}`, undefined, {
      cause: error,
    });
  }

  const error = json.error_response as
    | { code?: string; msg?: string; sub_msg?: string; sub_code?: string }
    | undefined;
  if (error) {
    throw new PlatformApiError(
      'taobao',
      `淘宝联盟返回错误：${error.sub_msg ?? error.msg ?? error.sub_code ?? error.code ?? 'unknown'}`,
      error.code,
    );
  }

  const response = json.tbk_dg_material_optional_upgrade_response as
    | { result_list?: { map_data?: unknown[] } }
    | undefined;
  const items = response?.result_list?.map_data;
  if (!Array.isArray(items)) return [];
  return items.map((item) => mapTaobaoItem(item as Record<string, unknown>));
}

/** 淘宝物料字段归一（价格为元） */
export function mapTaobaoItem(raw: Record<string, unknown>): NormalizedOffer {
  const listPrice = toNumber(raw.reserve_price);
  const promoPrice = toNumber(raw.zk_final_price, listPrice);
  const couponAmount = toNumber(raw.coupon_amount);
  const userType = toNumber(raw.user_type);
  const shopTitle = String(raw.shop_title ?? raw.nick ?? '淘宝店铺');

  return {
    platform: 'taobao',
    externalId: String(raw.item_id ?? ''),
    title: String(raw.title ?? ''),
    shopName: shopTitle,
    shopType: userType === 1 ? 'flagship' : 'third',
    listPrice: Math.max(listPrice, promoPrice),
    promoPrice,
    couponAmount,
    couponLabel: couponAmount > 0 ? `店铺券 ¥${couponAmount}` : undefined,
    couponClaimRequired: couponAmount > 0,
    imageUrl: toOptionalString(raw.pict_url),
    itemUrl: toOptionalString(raw.coupon_share_url) ?? toOptionalString(raw.url),
    sales: toOptionalNumber(raw.volume),
    // 淘宝联盟 commission_rate 通常以「百分比 ×100」返回（350 = 3.5%），联调时校验
    commissionRate: toOptionalNumber(raw.commission_rate),
    officialWarranty: userType === 1,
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
