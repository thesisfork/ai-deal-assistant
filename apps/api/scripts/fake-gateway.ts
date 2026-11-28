/**
 * 本地模拟网关：按淘宝/京东/拼多多的真实响应结构返回 fixture。
 * 用途：在没有联盟凭据的情况下验证「HTTP → 签名 → 字段映射 → 到手价 → 方案」真实链路。
 *
 * 运行：pnpm --filter @deal/api fake-gateway
 * 配合环境变量：
 *   TAOBAO_ENDPOINT=http://127.0.0.1:8899/taobao
 *   JD_ENDPOINT=http://127.0.0.1:8899/jd
 *   PDD_ENDPOINT=http://127.0.0.1:8899/pdd
 */
import { createServer } from 'node:http';

const PORT = Number(process.env.FAKE_GATEWAY_PORT ?? 8899);

const taobaoItems = [
  {
    item_id: 'tb-301',
    title: 'Sony WH-1000XM6 黑色 国行 头戴式降噪耳机',
    pict_url: '//img.example.com/xm6-black.jpg',
    reserve_price: '2799.00',
    zk_final_price: '2599.00',
    coupon_amount: '150',
    coupon_share_url: 'https://uland.taobao.com/coupon/demo',
    commission_rate: '350',
    shop_title: '索尼官方旗舰店',
    user_type: 1,
    volume: 1200,
  },
  {
    item_id: 'tb-302',
    title: 'Sony WH-1000XM6 铂金银 国行 无线降噪耳机',
    pict_url: '//img.example.com/xm6-silver.jpg',
    reserve_price: '2799.00',
    zk_final_price: '2599.00',
    coupon_amount: '120',
    coupon_share_url: 'https://uland.taobao.com/coupon/demo2',
    commission_rate: '320',
    shop_title: '索尼官方旗舰店',
    user_type: 1,
    volume: 800,
  },
];

const jdItems = [
  {
    skuId: 401,
    skuName: 'Sony WH-1000XM6 黑色 国行 降噪耳机',
    imageInfo: { imageList: [{ url: '//img.example.com/jd-xm6.jpg' }] },
    priceInfo: { price: 2699, lowestPrice: 2499, lowestCouponPrice: 2499 },
    couponInfo: { couponList: [{ discount: 200 }] },
    shopInfo: { shopName: '京东自营' },
    commissionInfo: { commissionRate: 2.5 },
    inOrderCount30Days: 3000,
    materialUrl: 'https://u.jd.com/demo',
  },
  {
    skuId: 402,
    skuName: 'Sony WH-1000XM6 银色 国行 降噪耳机',
    imageInfo: { imageList: [{ url: '//img.example.com/jd-xm6-silver.jpg' }] },
    priceInfo: { price: 2699, lowestPrice: 2549, lowestCouponPrice: 2549 },
    couponInfo: { couponList: [{ discount: 150 }] },
    shopInfo: { shopName: '京东自营' },
    commissionInfo: { commissionRate: 2.5 },
    inOrderCount30Days: 1500,
    materialUrl: 'https://u.jd.com/demo2',
  },
];

const pddItems = [
  {
    goods_id: 501,
    goods_name: 'Sony WH-1000XM6 黑色 国行 降噪耳机',
    goods_price: 279900,
    min_group_price: 259900,
    coupon_discount: 15000,
    mall_name: '索尼品牌店',
    goods_image_url: 'https://img.example.com/pdd-xm6.jpg',
    promotion_rate: 100,
  },
  {
    goods_id: 502,
    goods_name: 'Sony WH-1000XM6 铂金银 国行 降噪耳机',
    goods_price: 279900,
    min_group_price: 259900,
    coupon_discount: 12000,
    mall_name: '索尼品牌店',
    goods_image_url: 'https://img.example.com/pdd-xm6-silver.jpg',
    promotion_rate: 80,
  },
];

function readBody(request: import('node:http').IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    request.on('data', (chunk: Buffer) => chunks.push(chunk));
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
  });
}

const server = createServer(async (request, response) => {
  const url = request.url ?? '/';
  const body = request.method === 'POST' ? await readBody(request) : '';
  const params = new URLSearchParams(body);
  const hasSign = Boolean(params.get('sign'));
  console.log(`[fake-gateway] ${request.method} ${url} sign=${hasSign ? 'yes' : 'no'} app_key=${params.get('app_key') ?? params.get('client_id') ?? '-'}`);

  response.setHeader('content-type', 'application/json');

  if (url.startsWith('/taobao')) {
    response.end(
      JSON.stringify({
        tbk_dg_material_optional_upgrade_response: {
          result_list: { map_data: taobaoItems },
        },
      }),
    );
    return;
  }
  if (url.startsWith('/jd')) {
    response.end(
      JSON.stringify({
        jd_union_open_goods_query_responce: {
          queryResult: JSON.stringify({ code: 0, message: 'success', data: jdItems }),
        },
      }),
    );
    return;
  }
  if (url.startsWith('/pdd')) {
    response.end(JSON.stringify({ goods_search_response: { goods_list: pddItems } }));
    return;
  }

  response.statusCode = 404;
  response.end(JSON.stringify({ error: 'not found' }));
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[fake-gateway] listening on http://127.0.0.1:${PORT}`);
});
