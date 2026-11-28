import type { Coupon, LandedPrice, Membership, Offer, PriceLine, UserProfile } from './types';

const MEMBER_KEY: Record<keyof Membership, keyof Membership> = {
  taobao88Vip: 'taobao88Vip',
  jdPlus: 'jdPlus',
  douyinGold: 'douyinGold',
};

/** 会员券是否对当前用户可用 */
export function isCouponAvailable(coupon: Coupon, profile: UserProfile): boolean {
  if (!coupon.requiresMember) return true;
  return Boolean(profile.membership[MEMBER_KEY[coupon.requiresMember]]);
}

/**
 * 确定性到手价引擎（MVP 版）
 *
 * 口径（对齐 PRD 03 F4.1 / F4.4）：
 * - 公开到手价：商品活动价 − 公开券/平台券/红包 + 运费；
 * - 我的到手价：公开到手价 − 会员券（88VIP/PLUS） − 支付立减；
 * - 会员券、支付立减不计入公开价；输出逐项明细，可核对。
 *
 * 注意：本 MVP 只实现固定金额券与固定支付立减；
 * 满减门槛基数、比例券、国补等复杂规则在真实版本中由规则库处理（见 docs/prd/06）。
 */
export function computeLandedPrice(offer: Offer, profile: UserProfile): LandedPrice {
  const publicLines: PriceLine[] = [];
  const mineExtraLines: PriceLine[] = [];

  const visibleCoupons = offer.coupons.filter((c) => !c.requiresMember);
  const memberCoupons = offer.coupons.filter((c) => Boolean(c.requiresMember) && isCouponAvailable(c, profile));

  publicLines.push({ label: '商品价', amount: offer.listPrice, kind: 'base' });
  const promoDiscount = offer.listPrice - offer.promoPrice;
  if (promoDiscount > 0) {
    publicLines.push({ label: '官方立减', amount: -promoDiscount, kind: 'promo' });
  }

  let total = offer.promoPrice;
  for (const coupon of visibleCoupons) {
    // 每层扣减前校验剩余金额 > 0，不足则跳过（避免负数，对齐 PRD 04 §3.2）
    if (total > 0) {
      publicLines.push({
        label: coupon.label,
        amount: -coupon.amount,
        kind: 'coupon',
        note: coupon.claimRequired ? '需领取' : undefined,
      });
      total -= coupon.amount;
    }
  }
  if (offer.shipping > 0) {
    publicLines.push({ label: '运费', amount: offer.shipping, kind: 'shipping' });
    total += offer.shipping;
  }
  const publicTotal = Math.max(0, Math.round(total));

  let mine = publicTotal;
  for (const coupon of memberCoupons) {
    mineExtraLines.push({ label: coupon.label, amount: -coupon.amount, kind: 'member' });
    mine -= coupon.amount;
  }
  if (profile.paymentDiscount > 0) {
    mineExtraLines.push({ label: '支付立减', amount: -profile.paymentDiscount, kind: 'payment' });
    mine -= profile.paymentDiscount;
  }
  const mineTotal = Math.max(0, Math.round(mine));

  const confidence: LandedPrice['confidence'] =
    offer.shopType === 'third' ? 'medium' : 'high';

  return {
    publicTotal,
    mineTotal,
    publicLines,
    mineExtraLines,
    appliedCoupons: [...visibleCoupons, ...memberCoupons],
    confidence,
    disclaimer: '价格为预估值，以平台结算页为准',
  };
}

/** 当前身份下应展示的总价 */
export function effectiveTotal(landed: LandedPrice, profile: UserProfile): number {
  const hasMember = profile.membership.taobao88Vip || profile.membership.jdPlus || profile.membership.douyinGold;
  const hasMine = landed.mineExtraLines.length > 0;
  return hasMember && hasMine ? landed.mineTotal : landed.publicTotal;
}
