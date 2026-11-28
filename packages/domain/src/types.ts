/** 平台 */
export type Platform = 'taobao' | 'jd' | 'pdd';

/** 价格口径：公开到手价 / 我的到手价 */
export type PriceMode = 'public' | 'mine';

/** 店铺类型：自营 / 官方旗舰 / 第三方 */
export type ShopType = 'self' | 'flagship' | 'third';

export interface Membership {
  taobao88Vip: boolean;
  jdPlus: boolean;
  douyinGold: boolean;
}

/** 用户身份档案：只用于算「我的到手价」，不用于差别定价 */
export interface UserProfile {
  nickname: string;
  membership: Membership;
  newUser: boolean;
  city: string;
  /** 支付立减（元），仅计入「我的到手价」 */
  paymentDiscount: number;
}

export type CouponKind = 'shop' | 'platform' | 'redpacket' | 'vip' | 'payment';

export interface Coupon {
  id: string;
  label: string;
  amount: number;
  kind: CouponKind;
  /** 需要会员身份才可用；为 null/undefined 表示公开券 */
  requiresMember?: keyof Membership | null;
  claimRequired?: boolean;
  note?: string;
}

/** 一个可购买的报价（某平台某店铺） */
export interface Offer {
  id: string;
  platform: Platform;
  shopName: string;
  shopType: ShopType;
  title: string;
  /** 划线价 */
  listPrice: number;
  /** 活动价（已含官方立减） */
  promoPrice: number;
  coupons: Coupon[];
  shipping: number;
  stock: number;
  deliveryDays: number;
  officialWarranty: boolean;
  capturedAt: string;
  /** 列表缩略标签，如 XM6 / V15 / 17 */
  iconLabel: string;
}

/** 商品实体（同款簇的锚点） */
export interface ProductEntity {
  id: string;
  brand: string;
  model: string;
  name: string;
  spec: string;
  category: string;
  /** 识别置信度 0–1 */
  confidence: number;
  /** 原始查询 */
  query: string;
}

export interface PriceLine {
  label: string;
  /** 正数为加项，负数为减项 */
  amount: number;
  kind: 'base' | 'promo' | 'coupon' | 'shipping' | 'member' | 'payment';
  note?: string;
}

export interface LandedPrice {
  publicTotal: number;
  mineTotal: number;
  /** 公开口径明细 */
  publicLines: PriceLine[];
  /** 我的专属优惠明细（会员券 / 支付立减） */
  mineExtraLines: PriceLine[];
  appliedCoupons: Coupon[];
  confidence: 'high' | 'medium' | 'low';
  disclaimer: string;
}

export interface Plan {
  id: string;
  offerId: string;
  platform: Platform;
  shopName: string;
  shopType: ShopType;
  title: string;
  /** 当前用户身份下的排序用总价（有会员身份则按「我的」） */
  total: number;
  publicTotal: number;
  mineTotal: number;
  landed: LandedPrice;
  rank: number;
  recommended: boolean;
  recommendReason: string;
  risks: string[];
  tags: string[];
  deliveryDays: number;
  officialWarranty: boolean;
  iconLabel: string;
  /** 等待方案（当前不达标，建议等） */
  isWaitPlan?: boolean;
  suggestedTarget?: number;
}

export interface PriceHistory {
  /** 是否有可用的历史价数据（真实模式在未接入 L2 数据服务时为 false） */
  available: boolean;
  /** 近 30 天价格点（元） */
  points: number[];
  min90: number;
  modePrice: number;
  /** 当前价在近 90 天的分位（0–100） */
  currentPercentile: number;
  windowDays: number;
}

export interface SearchResult {
  entity: ProductEntity;
  offers: Offer[];
  plans: Plan[];
  history: PriceHistory;
  summary: {
    lowestPublic: number;
    lowestMine: number;
    savingVsMode: number;
    platformCount: number;
    historyAvailable: boolean;
  };
}

/* ---------------- Agent 事件 ---------------- */

export type StepStatus = 'pending' | 'running' | 'done';

export interface AgentStep {
  id: string;
  label: string;
  status: StepStatus;
  detail?: string;
}

export type AgentEvent =
  | { type: 'thought'; text: string }
  | { type: 'entity'; entity: ProductEntity }
  | { type: 'step'; step: AgentStep }
  | { type: 'offers'; offers: Offer[] }
  | { type: 'result'; result: SearchResult }
  | { type: 'error'; message: string };
