import { computeLandedPrice, effectiveTotal } from './pricing';
import type {
  LandedPrice,
  Offer,
  Plan,
  PriceHistory,
  ProductEntity,
  SearchResult,
  UserProfile,
} from './types';

const PLATFORM_LABEL: Record<Offer['platform'], string> = {
  taobao: '淘宝',
  jd: '京东',
  pdd: '拼多多',
};

interface ScoredPlan {
  offer: Offer;
  landed: LandedPrice;
  total: number;
  tags: string[];
  risks: string[];
  score: number;
}

function scoreOffer(offer: Offer, landed: LandedPrice, total: number, history: PriceHistory): ScoredPlan {
  const tags: string[] = [];
  if (offer.shopType === 'self') tags.push('自营');
  if (offer.shopType === 'flagship') tags.push('官方旗舰');
  if (history.available) {
    if (total <= history.min90) tags.push('历史低价');
    else if (total <= history.min90 * 1.05) tags.push('近 90 天低位');
    if (history.modePrice > 0 && total <= history.modePrice * 0.9) {
      tags.push(`低于常卖价 ${Math.round((1 - total / history.modePrice) * 100)}%`);
    }
  }
  if (offer.coupons.some((c) => c.claimRequired)) tags.push('需领券');
  if (landed.mineExtraLines.some((l) => l.kind === 'member')) tags.push('含会员券');

  const risks: string[] = [];
  if (offer.shopType === 'third') risks.push('第三方店铺，建议核验');
  if (offer.coupons.some((c) => c.claimRequired)) risks.push('需先领券，未领取按原价');
  if (offer.deliveryDays >= 3) risks.push(`预计 ${offer.deliveryDays} 天到货`);
  if (!offer.officialWarranty) risks.push('非官方保修');

  // 推荐打分：价格为主，自营/到货/保修作为修正项（演示用简单权重）
  const score =
    total +
    (offer.shopType === 'third' ? 30 : 0) +
    (offer.deliveryDays >= 3 ? 10 : 0) -
    (offer.officialWarranty ? 8 : 0);

  return { offer, landed, total, tags, risks, score };
}

function reasonFor(scored: ScoredPlan, all: ScoredPlan[], recommended: boolean): string {
  const lowest = Math.min(...all.map((s) => s.total));
  const platform = PLATFORM_LABEL[scored.offer.platform];
  if (recommended && scored.total === lowest) return '当前最低到手价，且渠道可信';
  if (recommended) {
    return `${platform} ${scored.offer.shopType === 'self' ? '自营' : '官方店'}，只比最低价高 ¥${scored.total - lowest}，到货更快`;
  }
  if (scored.total === lowest) return '当前最低到手价';
  if (scored.offer.shopType === 'third') return '价格更低，但为第三方店铺，需自行核验';
  return `${platform} 渠道方案，可作备选`;
}

export function buildPlans(
  entity: ProductEntity,
  offers: Offer[],
  profile: UserProfile,
  history: PriceHistory,
): { plans: Plan[]; summary: SearchResult['summary'] } {
  const scored = offers
    .filter((o) => o.stock > 0)
    .map((offer) => {
      const landed = computeLandedPrice(offer, profile);
      const total = effectiveTotal(landed, profile);
      return scoreOffer(offer, landed, total, history);
    })
    .sort((a, b) => a.total - b.total);

  const bestScore = Math.min(...scored.map((s) => s.score));

  const plans: Plan[] = scored.map((s, index) => ({
    id: `plan-${s.offer.id}`,
    offerId: s.offer.id,
    platform: s.offer.platform,
    shopName: s.offer.shopName,
    shopType: s.offer.shopType,
    title: s.offer.title,
    total: s.total,
    publicTotal: s.landed.publicTotal,
    mineTotal: s.landed.mineTotal,
    landed: s.landed,
    rank: index + 1,
    recommended: s.score === bestScore,
    recommendReason: reasonFor(s, scored, s.score === bestScore),
    risks: s.risks,
    tags: s.tags,
    deliveryDays: s.offer.deliveryDays,
    officialWarranty: s.offer.officialWarranty,
    iconLabel: s.offer.iconLabel,
  }));

  const lowest = scored[0]?.total ?? 0;
  const waitTarget = Math.round(history.min90 * 1.02);
  if (history.available && scored.length > 0 && lowest > waitTarget) {
    const emptyLanded: LandedPrice = {
      publicTotal: waitTarget,
      mineTotal: waitTarget,
      publicLines: [],
      mineExtraLines: [],
      appliedCoupons: [],
      confidence: 'low',
      disclaimer: '等待方案：达到目标价后再比价',
    };
    plans.push({
      id: 'plan-wait',
      offerId: 'wait',
      platform: 'jd',
      shopName: '等待方案',
      shopType: 'self',
      title: '现在略高于近 90 天低位',
      total: waitTarget,
      publicTotal: waitTarget,
      mineTotal: waitTarget,
      landed: emptyLanded,
      rank: plans.length + 1,
      recommended: false,
      recommendReason: `近 90 天最低 ¥${history.min90}，建议等到约 ¥${waitTarget}`,
      risks: ['等待期间价格可能继续波动'],
      tags: ['等待方案'],
      deliveryDays: 0,
      officialWarranty: false,
      iconLabel: '等',
      isWaitPlan: true,
      suggestedTarget: waitTarget,
    });
  }

  const hasMine = scored.some((s) => s.landed.mineTotal < s.landed.publicTotal);
  const lowestPublic = Math.min(...scored.map((s) => s.landed.publicTotal));
  const lowestMine = hasMine ? Math.min(...scored.map((s) => s.landed.mineTotal)) : lowestPublic;
  const basis = hasMine ? lowestMine : lowestPublic;

  return {
    plans,
    summary: {
      lowestPublic,
      lowestMine,
      savingVsMode: history.available ? Math.max(0, Math.round(history.modePrice - basis)) : 0,
      platformCount: new Set(offers.map((o) => o.platform)).size,
      historyAvailable: history.available,
    },
  };
}

export { PLATFORM_LABEL };
export type { ProductEntity };
