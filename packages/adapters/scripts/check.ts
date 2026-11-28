/**
 * 适配层自检（无需真实凭据）：
 * - 签名规则（排序、排除 sign、与 MD5 手工结果一致）
 * - 三平台字段映射（用官方文档结构的 fixture 验证）
 *
 * 运行：pnpm --filter @deal/adapters check
 */
import { mapJdItem } from '../src/jd';
import { mapPddItem } from '../src/pdd';
import { signParams, md5 } from '../src/sign';
import { mapTaobaoItem } from '../src/taobao';
import { configuredPlatforms } from '../src/types';

let failed = 0;
let passed = 0;

function check(name: string, condition: boolean, detail?: unknown): void {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failed += 1;
    console.error(`  ✗ ${name}`, detail ?? '');
  }
}

function near(actual: number, expected: number, epsilon = 0.01): boolean {
  return Math.abs(actual - expected) <= epsilon;
}

console.log('\n[1] 签名规则');
check('参数顺序不影响签名', signParams({ b: '2', a: '1' }, 'secret') === signParams({ a: '1', b: '2' }, 'secret'));
check('空值不参与签名', signParams({ a: '1', b: '' }, 'secret') === signParams({ a: '1' }, 'secret'));
check('sign 字段不参与签名', signParams({ a: '1', sign: 'x' }, 'secret') === signParams({ a: '1' }, 'secret'));
check(
  '签名 = MD5(secret + sorted(kv) + secret).toUpperCase',
  signParams({ a: '1' }, 'secret') === md5('secreta1secret').toUpperCase(),
);
check('签名结果为 32 位大写十六进制', /^[0-9A-F]{32}$/.test(signParams({ a: '1' }, 'secret')));

console.log('\n[2] 淘宝字段映射');
const taobao = mapTaobaoItem({
  item_id: '123456',
  title: 'Sony WH-1000XM6 头戴式降噪耳机',
  pict_url: '//img.example.com/a.jpg',
  reserve_price: '2799.00',
  zk_final_price: '2599.00',
  coupon_amount: '150',
  coupon_share_url: 'https://uland.taobao.com/coupon/xxx',
  commission_rate: '350',
  shop_title: '索尼官方旗舰店',
  user_type: 1,
  volume: 1200,
});
check('平台=taobao', taobao.platform === 'taobao');
check('划线价 2799', near(taobao.listPrice, 2799));
check('活动价 2599', near(taobao.promoPrice, 2599));
check('券 150 且需领取', near(taobao.couponAmount, 150) && taobao.couponClaimRequired);
check('天猫店铺 = flagship', taobao.shopType === 'flagship');
check('销量 1200', taobao.sales === 1200);

console.log('\n[3] 京东字段映射');
const jd = mapJdItem({
  skuId: '10001',
  skuName: 'Sony WH-1000XM6 黑色',
  imageInfo: { imageList: [{ url: '//img.example.com/jd.jpg' }] },
  priceInfo: { price: 2799, lowestPrice: 2599, lowestCouponPrice: 2449 },
  couponInfo: { couponList: [{ discount: 150 }] },
  shopInfo: { shopName: '京东自营' },
  commissionInfo: { commissionRate: 2.5 },
  inOrderCount30Days: 3000,
  materialUrl: 'https://u.jd.com/xxx',
});
check('平台=jd', jd.platform === 'jd');
check('原价 2799', near(jd.listPrice, 2799));
check('券后差额 350（2799-2449）', near(jd.couponAmount, 350));
check('京东自营 = self', jd.shopType === 'self');
check('自营次日达', jd.deliveryDays === 1);

console.log('\n[4] 拼多多字段映射（分 → 元）');
const pdd = mapPddItem({
  goods_id: '20002',
  goods_name: 'Sony WH-1000XM6 国行',
  goods_price: 279900,
  min_group_price: 259900,
  coupon_discount: 15000,
  mall_name: '索尼品牌店',
  goods_image_url: 'https://img.example.com/pdd.jpg',
  promotion_rate: 100,
});
check('平台=pdd', pdd.platform === 'pdd');
check('原价 2799', near(pdd.listPrice, 2799));
check('拼团价 2599', near(pdd.promoPrice, 2599));
check('券 150', near(pdd.couponAmount, 150));
check('拼多多 = third', pdd.shopType === 'third');

console.log('\n[5] 凭据配置检测');
check(
  '三平台均已配置时返回 3 个',
  configuredPlatforms({
    taobao: { appKey: 'a', appSecret: 'b', adzoneId: 'c' },
    jd: { appKey: 'a', appSecret: 'b' },
    pdd: { clientId: 'a', clientSecret: 'b', pid: 'c' },
  }).length === 3,
);
check('空配置返回 0 个', configuredPlatforms({}).length === 0);

console.log(`\n结果：${passed} 通过 / ${failed} 失败\n`);
if (failed > 0) process.exit(1);
