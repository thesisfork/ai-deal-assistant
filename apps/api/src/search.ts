import {
  configuredPlatforms,
  searchPlatform,
  type NormalizedOffer,
  type Platform,
} from '@deal/adapters';
import {
  buildPlans,
  type Coupon,
  type Offer,
  type PriceHistory,
  type ProductEntity,
  type SearchApiResponse,
  type SearchResult,
  type UserProfile,
} from '@deal/domain';
import { parseInput } from '@deal/agent';
import type { AppConfig } from './env';
import { parseQuery } from './llm';

export const DEFAULT_PROFILE: UserProfile = {
  nickname: '戴维',
  membership: { taobao88Vip: true, jdPlus: true, douyinGold: false },
  newUser: false,
  city: '杭州',
  paymentDiscount: 40,
};

function countByPlatform(offers: Array<{ platform: Platform }>): Partial<Record<Platform, number>> {
  const counts: Partial<Record<Platform, number>> = {};
  for (const offer of offers) {
    counts[offer.platform] = (counts[offer.platform] ?? 0) + 1;
  }
  return counts;
}

function runMock(query: string, profile: UserProfile): SearchApiResponse {
  const startedAt = Date.now();
  const parsed = parseInput(query);
  const product = parsed.product;
  const entity = { ...product.entity, query: query.trim() };
  const { plans, summary } = buildPlans(entity, product.offers, profile, product.history);
  return {
    meta: {
      mode: 'mock',
      platforms: countByPlatform(product.offers),
      warnings: ['未检测到平台凭据：当前为内置演示数据（配置 apps/api/.env 后自动切换真实数据）'],
      llm: false,
      durationMs: Date.now() - startedAt,
      thoughts: [
        `识别为 ${product.entity.name}（演示数据）`,
        `已获取 ${product.offers.length} 个报价，计算到手价并生成 ${plans.length} 个方案`,
      ],
    },
    result: {
      entity,
      offers: product.offers,
      plans,
      history: product.history,
      summary,
    },
  };
}

/** 同款聚类：以销量最高的报价为锚点，用标题 token 相似度过滤，避免把不同商品混在一起 */
function selectCluster(offers: NormalizedOffer[]): NormalizedOffer[] {
  if (offers.length <= 1) return offers;
  const sorted = [...offers].sort((a, b) => (b.sales ?? 0) - (a.sales ?? 0));
  const anchor = sorted[0];
  if (!anchor) return offers;
  const cluster = offers.filter(
    (offer) => offer.platform === anchor.platform || titleSimilarity(offer.title, anchor.title) >= 0.18,
  );
  const selected = cluster.length >= 2 ? cluster : offers.slice(0, 6);
  return selected.slice(0, 12);
}

function tokenize(title: string): Set<string> {
  const tokens = new Set<string>();
  const latin = title.toLowerCase().match(/[a-z0-9-]{2,}/g) ?? [];
  for (const token of latin) tokens.add(token);
  const chinese = (title.match(/[\u4e00-\u9fff]/g) ?? []).join('');
  for (let i = 0; i < chinese.length - 1; i += 1) tokens.add(chinese.slice(i, i + 2));
  return tokens;
}

function titleSimilarity(a: string, b: string): number {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  return intersection / Math.min(setA.size, setB.size);
}

/** 真实模式下从报价标题推断一个可展示的商品实体（避免把用户原话当商品名） */
function inferEntity(base: ProductEntity, anchor: import('@deal/domain').Offer | undefined) {
  const title = anchor?.title ?? base.name;
  const latin = title.match(/[A-Za-z][A-Za-z0-9-]{1,}/g) ?? [];
  const brandFromTitle = latin.find((word) => !/\d/.test(word)) ?? '';
  const modelMatch = title.match(/[A-Za-z]{1,5}[-\s]?\d{2,}[A-Za-z0-9-]*/);
  const model = base.model || modelMatch?.[0] || '';
  const brand = base.brand || brandFromTitle;
  const concise = [brand, model].filter(Boolean).join(' ').trim();
  return {
    ...base,
    brand,
    model,
    name: concise || title.slice(0, 40),
    spec: base.spec.includes('待同款校验') ? '真实搜索结果 · 待同款校验' : base.spec,
  };
}

function iconLabelOf(title: string): string {
  const latin = title.match(/[A-Za-z0-9-]{2,}/g) ?? [];
  const model = latin.find((token) => /[0-9]/.test(token)) ?? latin[0] ?? '好价';
  return model.slice(0, 3).toUpperCase();
}

function toDomainOffer(raw: NormalizedOffer): Offer {
  const coupons: Coupon[] =
    raw.couponAmount > 0
      ? [
          {
            id: `${raw.platform}-coupon-${raw.externalId}`,
            label: raw.couponLabel ?? '优惠券',
            amount: raw.couponAmount,
            kind: 'platform',
            claimRequired: raw.couponClaimRequired,
          },
        ]
      : [];
  return {
    id: `${raw.platform}-${raw.externalId}`,
    platform: raw.platform,
    shopName: raw.shopName,
    shopType: raw.shopType,
    title: raw.title,
    listPrice: raw.listPrice,
    promoPrice: raw.promoPrice,
    coupons,
    shipping: 0,
    stock: 1,
    deliveryDays: raw.deliveryDays ?? 3,
    officialWarranty: raw.officialWarranty ?? raw.shopType === 'self',
    capturedAt: new Date().toISOString(),
    iconLabel: iconLabelOf(raw.title),
  };
}

/** 真实模式：配置的平台若全部失败/无结果，抛错并由上层返回可读原因 */
export async function runSearch(
  query: string,
  profile: UserProfile,
  config: AppConfig,
): Promise<SearchApiResponse> {
  const startedAt = Date.now();
  const platforms = configuredPlatforms(config.credentials);
  if (config.forceMock || platforms.length === 0) {
    return runMock(query, profile);
  }

  const parse = await parseQuery(query, config.llm);
  const warnings = [...parse.warnings];
  const thoughts = [...parse.thoughts];

  const settled = await Promise.all(
    platforms.map(async (platform) => {
      try {
        const offers = await searchPlatform(platform, config.credentials, {
          keyword: parse.keywords,
          pageSize: 8,
        });
        return { platform, offers, error: undefined };
      } catch (error) {
        return { platform, offers: [] as NormalizedOffer[], error: (error as Error).message };
      }
    }),
  );

  const normalized: NormalizedOffer[] = [];
  const counts: Partial<Record<Platform, number>> = {};
  for (const item of settled) {
    counts[item.platform] = item.offers.length;
    if (item.error) {
      warnings.push(`${item.platform} 搜索失败：${item.error}`);
    } else {
      normalized.push(...item.offers);
    }
  }

  if (normalized.length === 0) {
    const error = new Error(
      `真实搜索无结果${warnings.length > 0 ? `：${warnings.join('；')}` : '（请检查商品关键词或平台权限）'}`,
    ) as Error & { warnings?: string[] };
    error.warnings = warnings;
    throw error;
  }

  thoughts.push(
    `真实数据：${platforms
      .map((platform) => `${platform} ${counts[platform] ?? 0} 条`)
      .join(' / ')}`,
  );

  const cluster = selectCluster(normalized);
  const offers = cluster.map(toDomainOffer);
  const entity = inferEntity(parse.entity, offers[0]);
  // 真实模式暂未接入 L2 历史价数据服务：明确标记不可用，不做「历史低价」判断
  const history: PriceHistory = {
    available: false,
    points: [],
    min90: 0,
    modePrice: 0,
    currentPercentile: 50,
    windowDays: 90,
  };
  const { plans, summary } = buildPlans(entity, offers, profile, history);
  const result: SearchResult = { entity, offers, plans, history, summary };

  return {
    meta: {
      mode: 'real',
      platforms: counts,
      warnings,
      llm: parse.usedLlm,
      durationMs: Date.now() - startedAt,
      thoughts,
    },
    result,
  };
}
