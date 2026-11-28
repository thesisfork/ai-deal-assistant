# 价格监控、优惠计算与提醒引擎调研

**一句话结论**：监控的难点不在"抓"，而在**用分层抓取把成本压到可承受区间、用版本化规则引擎把到手价算到可复核、用"阈值+分位+大促日历"替代不可靠的最低价预测**；2025-2026 年最大变量是京东"二元促销"重排叠加层级、淘天 2026 双 11 取消跨店满减，写死的规则半年就失效。

> 核查时间 2026-11-28。规则类结论标注来源与发布时间，上线前须以平台当期官方公告复核；标「推断」者为工程判断而非已核实事实。

## 1. 价格历史与追踪产品

**Keepa**（Amazon 标杆）。官网口径"追踪超 70 亿 Amazon 商品"（[pricing](https://keepa.com/api/pricing)）。展示上按状态分曲线：Amazon 自营、New、Used、List Price、Buy Box、Lightning Deal、销量排名——**"价格"是一组按条件切分的序列，不是单值**，这是最该抄的设计。API 用 token bucket：每档固定每分钟产 token、60 分钟过期，Product 1 token/商品、Search 10 token（[官方](https://keepa.com/api-docs/plans-tokens.html)），套餐约 20/250/2,000/10,000 token-min 对应 €49/€459/€2,499/€11,099 每月、无免费 API 层（[第三方整理](https://ecominsights.io/keepa-pricing/)，2026-11）。**最有参考价值的是监控计价**：Regular Tracking 每 ASIN 每次更新扣 0.9 token/站点、Marketplace 扣 9，官方示例"2,000 个 Tracking 每小时刷新 = 削减 30 token/min"（[Tracking API](https://keepa.com/api-docs/tracking.html)），即监控成本≈商品数×频率，与"查历史"成本分离；通知对象 24 小时后删除。

**CamelCamelCamel**：免费、邮件阈值提醒为核心，展示 high/low/average 三类曲线并提示回 Amazon 核对（[官方](https://camelcamelcamel.com/features)），低频异步邮件、极低成本覆盖长尾。

**慢慢买**：C 端"历史价格+全网比价+降价通知"，官方 FAQ 称支持京东、天猫、淘宝、拼多多、抖音等 40 多家平台，且"展示价格会综合优惠券、满减、促销及用户爆料，尽量呈现接近实际购买的到手价"——**展示的是算完的到手价而非标价**（[官方工具页](https://tool.manmanbuy.com/HistoryLowest.aspx)）。B 端卖"拆解满减/满折/首单/隐藏券算到手价+自动破价预警"、覆盖 50+ 平台（[data.manmanbuy.com](http://data.manmanbuy.com/)）。采集方式公开信息只确认"机器采集+用户爆料"，第三方逆向显示其接口需"商品链接+JS 生成 token"（[GitHub](https://github.com/gendseo/history-price-manmanbuy)），**推断**为爬虫为主、爆料为辅。

**购物党**：插件主打"180 天历史价格跟踪、识别虚假促销""微信提醒"（[Chrome 商店](https://chromewebstore.google.com/detail/jgphnjokjhjlcnnajmfjlacjnjkhleah)），180 天窗口刻意覆盖两个大促周期。

**什么值得买的价格标签**是最值得抄的低价判定定义（[官方规则](https://static.smzdm.com/public/rule/wap/index.html?banner_key=biaoqian)）：`N 天新低`（往前找更低价，N>15 天才展示）、`低于双 11/618`（对比最近 618 周期 05-20～06-19 / 双 11 周期 10-30～11-12 的爆料价）、`低于常卖价`（**180 天价格众数**，一天只取最低价计一次）、`比上次发布低 N%`（N>5%）、`历史低价`。**它把"便宜"拆成时间、大促、常态价、幅度、绝对低点五个语义**，我们的标签体系应直接沿用这种多标签+口径可见做法。

## 2. 监控系统架构

流水线：**调度 → 抓取 → 归一化/变更检测 → 时序存储 → 规则判定 → 推送**。公开案例给出可参照目标：1 亿 URL、稳态约 1,500 次抓取/秒；告警 p99<60 秒；新鲜度分层（热品<1h、温品<24h、冷品<7d）；保留 2 年、压缩 90-98%（[Price Tracking System Design](https://github.com/handbook-academy/engineering-handbook/blob/main/content/hld/part-8-case-studies/49-price-tracking.md)，2026）。

**调度**：别用一张 cron 表打天下，应多级时间轮+优先级队列——用户关注（15-30 分钟）/近期有降价（2-6 小时）/长尾榜单（每日、凌晨错峰）。分布式可用 XXL-Job（分片广播、路由策略、失败重试，[实践](https://jishuzhan.net/article/2016664995850403841)）或 K8s CronJob；调度只发任务，节流在消费端（令牌桶+平台并发上限）。平台侧量级：淘天价格力团队掌握淘内外全量价格（原价、券后价多维），**每日增量亿级以上**、大促期间变动数倍增长，链路 Flink+Hologres+MetaQ、报表分钟级（[淘天工程师原文](https://my.oschina.net/u/5583868/blog/19204580)，2026-01）——**价格变更是稀疏事件，CDC/增量优于全量扫描**。

**变更检测**：归一化后取 hash（platform|sku|price_type|price|promo_fingerprint）比对，变化才落"价格事件"；更稳的是双抽取器交叉校验，不一致时降级"待审核"而非直接推送，否则一次改版会造出大量假降价。**幂等**：`(sku_id, platform, price_type, effective_ts)` 唯一键 upsert，消费端按业务主键去重。

**存储**：价格是典型时序数据，推荐 TimescaleDB（hypertable+分区+列存压缩）或 InfluxDB。核心表 `price_point(sku_id, platform, price_type, price_cents, promo_snapshot_id, captured_at)`，派生 `daily_price(sku_id, date, min_price, mode_price, p10)`——**常卖价（众数）与分位数必须预计算**；原始点留 90-180 天、日聚合永久。

**成本量级（推断；公开单价：代理 0.0022-0.005 元/IP、隧道代理包月 155-310 元/通道，[实测](https://www.mayihttp.com/help/article/361)）**：

| 场景 | 抓取量 | 代理成本估算 |
|---|---|---|
| MVP 5 万 SKU × 4 次/天 | 20 万次/天 ≈2.3 次/秒 | ≈600 元/天，加 20% 重跑 ≈**2.2 万/月** |
| 5 万 SKU × 24 次/天 | 120 万次/天 ≈14 次/秒 | ≈**10.8 万/月**，不可持续 |
| 30 万 SKU × 6 次/天 | 180 万次/天 ≈21 次/秒 | ≈**16 万/月**，需官方接口替代 |

**对照 Keepa**：5 万 ASIN 每小时刷新=45,000 token/min，是 Enterprise 档（10,000 token/min，€11,099/月）的 4.5 倍、粗算 €5 万/月；改每日一次仅 1,875 token/min，Business 档（€2,499）即可覆盖——**全量高频在任何模型下都不成立，必须分层采样**：① 用户关注 SKU 全量高频；② 同款/同系列每日 1-2 次供比价；③ 热销榜与百亿补贴池 2-6 小时一次；④ 长尾**读时抓取**（点开时实时抓+缓存）——长尾 SKU 可能一辈子只被访问一次，这招能砍掉 80% 无效请求。

## 3. 中国电商优惠体系与到手价计算（重点）

### 3.1 两次结构性变化

**淘天取消跨店满减（2026 双 11）**：淘宝官方学习中心公告 2026 天猫双 11"活动玩法为官方立减"，预售 10/15 20:00 付定金、10/20 20:00–10/25 付尾款，现货 10/20 20:00–11/13（[官方](https://daxue.taobao.com/information/detail.jhtml?id=2010)，2026-09-21）。多方报道一致：取消跨店满减与凑单，约 7000 万款商品改单品官方立减，按类目分 1%/5%/15% 三档、上限 15%，成本由商家承担，可再叠店铺券、品类券、88VIP、红包、国补（[野马财经](https://www.yemacaijing.com/Index/view/id/97340.html)、[有赞解读](https://www.youzan.com/cms/article/78984.html)，2026-11）。2026 618 已是"官方立减 8.5 折起+88VIP 消费券（200-25/480-60/1500-180/3000-400）"（[海报新闻转述天猫官方](https://www.dzwww.com/news/hlcjnews/202605/t20260523_17764108.htm)）。

**京东二元促销（2025-12-16 生效）**：把六七层促销压成两层——**单促层**（单品直降含官方直降、礼金促销、CPS 京享礼金券、广告智能补贴券、新品首购礼金券）与**总促层**（总促三选一=平台跨店满减/跨品类总促/店铺总促，+店铺券、普通限品类券、全品类券）。总原则：**不同层可叠，同层互斥取最优**；原本可叠的总促三选一×店铺券、单品直降×新品礼金券变为不叠（[商家侧解读](http://mp.weixin.qq.com/s?__biz=MzE5ODYyMDIyMw==&mid=2247495874&idx=1&sn=075a217255c5546a9e96c08e3315cce2)，2025-12）。⚠️ 属商家侧解读而非规则原文，**上线前须以京麦《促销简化一图懂》为准**。

方向一致：**平台在减少叠加层级，把凑单数学题变成单件直降**。对我们是利好（组合空间变小），也是风险（规则半年重写）。

### 3.2 各平台要点

**淘宝/天猫**。门槛判定自 2019 年 5 月由"递进式"改"**平行式门槛**"：各层级都以**单品优惠价（详情页价）**判断门槛，而非上一层扣完的中间价——A100+B200、店铺满 300-20、店铺券 300-30、津贴 200-20 可同时生效，实付 230 元（[服务商解读](https://help.dzsofts.net/default.php?action=content&id=1029)、[变更说明](http://ask.vv-tool.com/article/2965)；官方原文以淘宝规则中心为准）。注意**商品券后价不算单品优惠价**。扣减按单品级→店铺级→跨店级，**每层扣减前校验剩余金额>0**，不足则取该层次优活动或跳过，故不会出现负数。**标价/券后价官方口径**：标价=单品优惠后价格（只对特定渠道/人群生效的定向优惠不计入）；券后价=实时计算标价可直减优惠，含跨店满减、店铺券、商品券，且**只计"全网自动推广券"**，不满足满减门槛的不计入（天猫官方 FAQ 转述，[2022 双 12 价格规则](https://www.shuaishou.com/school/infos61714.html)）。**平台自己算到手价时排除了定向券/隐藏券/首单礼金，我们不能把定向券算进默认到手价**。其余：88VIP 95 折（部分商品）+大促消费券，用户实测称消费券门槛按"前面优惠扣完后、抵扣消费券前"的金额算（[社区帖](https://post.smzdm.com/p/a5rpmdk8/)，**非官方需验证**）；淘金币抵现（100 金币=1 元、有单笔上限）与红包均在店铺券之后结算；百亿补贴独立频道、单件直降、多数**不叠普通店铺券**（以上社区内容，非官方）；预售定金因买家原因未付尾款**不退**，付完尾款后计入价款、退款含定金，卖家原因则退定金并补偿同额（[《预售协议》官方，2026-09-20 版](https://terms.alicdn.com/legal-agreement/terms/suit_bu1_tmall/suit_bu1_tmall202203151048_70887.html)）；直播专属券常"领取后 2 小时"有效，**不计入最低券后普惠价、不参与价保**（[第三方整理](https://insight.xiaoduoai.com/latest-news/how-to-set-up-taobao-live-coupons-qkzvd.html)，非官方）。

**京东**：二元促销见 3.1；PLUS 自营 95 折（部分品类除外）+PLUS 专享价；京豆 1000 豆=1 元、单笔最低 500 豆起、有等级上限与有效期；预售（定金+尾款）亦存在，规则以《京东预售规则》原文为准（本次未取得官方原文，**待核实**）。秒杀/月黑风高库存极少（什么值得买把"库存<50 件"直接排除），不宜作常态低价基准。价保支持 7/15/30/90/180/365 天多档（家电 30 天、多数 7 天、生鲜 48 小时），另有"30 天自动价保"由系统定期监控退差（[京东帮助中心](https://help.jd.com/user/issue/291-4537.html)、[自动价保](https://help.jd.com/user/issue/292-4272.html)）——**京东自己就在做下单后监控，我们的差异化必须在"下单前"**。

**拼多多**：百亿补贴官方规则（2026-06-12 生效）把"品质"纳入准入、临期判定由揽件时间改签收时间、缺货赔付最高 300 元（[网经社转官方](http://www.ec100.cn/detail--6659922.html)、[2026-10 修订](http://ec100.cn/detail--6665032.html)）；限时秒杀据第三方整理要求"全网同款最低价、平台跨平台比价"（非官方）；多件优惠为商家级工具，是否计入历史最低因平台而异。

**抖音**。官方《营销优惠叠加规则》（2026-09-16 版）是中文电商里**最精确的计算规范**（[官方](https://school.jinritemai.com/doudian/wap/articlev0/aHwMeX7MccpH)）：工具分**单品级**（限时限量购/大促价/超值购价）、**店铺级**（店铺券含全店/商品/会员券、多件优惠、礼金、满返、赠品）、**跨店级**（达人券、平台通用券含平台礼金/消费券、加补券、官方立减、金卡 95 折）、**其他类**（红包）；**递进式满减**，按优先级顺序生效、各自核门槛。**五级门槛校验基数**：① 单品级无门槛；② 店铺级+除平台通用券/加补券/金卡 95 折外的跨店级——按**单品优惠价**（有单品级优惠时）或商品价格；③ 平台通用券、限时惊喜加补券——按扣完①②后金额；④ 金卡 95 折——按扣完①②③后；⑤ 其他类——按扣完前四级后。同层互斥：一子订单最多 1 个同类型跨店优惠（大促时"大促限时券"可与"平台消费券"叠）。《小店优惠券规则》（2025-11-12 生效）明确同子订单**不同类型券可叠**、店铺券多件可多张、平台券/主播券各 1 张（[官方](https://school.jinritemai.com/doudian/web/articlev0/aJa2Xn74MkNC)）。超级福袋是**有奖销售工具不是优惠**，禁"必须下单才能参与"（[官方](https://school.jinritemai.com/doudian/wap/articlev0/aHRzTA8g6UqU)），不能折算成钱。

**国家补贴（2026）**：自 2026-01-01，对 1 级能效/水效的冰箱、洗衣机、电视、空调、热水器、电脑 6 类家电，及单价≤6000 元的手机、平板、智能手表、智能眼镜 4 类数码，按**扣除各环节优惠后最终销售价的 15%** 补贴；家电每件≤1500 元、数码每件≤500 元、每人每类 1 件，支付立减（[商务部等 5 部门通知，商办流通函 2025 年第 469 号](http://swt.gxzf.gov.cn/zfxxgk/fdzdgknr/zcyjd/gjzc/t27079318.shtml)），政策 **2026-12-31 结束**（[地方公告](http://www.syswlwz.gov.cn/News/NewsDetail-20847-2.html)）。国补给到手价加了 15% 乘性项，且**补贴基数是"扣除各环节优惠后"的价格**，顺序算错会错几百元。

### 3.3 到手价引擎：口径、数据结构、校验、求解

**口径统一**（UI 必须标注，参考[三口径辨析](https://www.fenxianglife.com/news/125)，2026-11）：`券后价`=页面价−店铺券−平台满减/品类券（只计公开可领券）；`实付价`=券后价−红包−支付立减+运费；`到手价`=实付价−确定性返现/补贴（国补、以旧换新）。**概率性优惠（抽奖、随机券、签到红包、个人账户积分）不计入**——与什么值得买爆料规范一致（"特殊优惠计算折扣…不可计入到手价格"，[官方](https://post.m.smzdm.com/shequ/show_shequ_center_rule?tab=baoliao)）。

**数据结构**（建议设计）：

```
Promo { id, platform, type, layer(L0单品价→L1店铺→L2跨店→L3平台券→L4会员→L5其他),
        base_rule(detail_price|after_L1_L2|after_all_prev), threshold, amount|rate, cap,
        exclusive_group(同组互斥取最优), stack_allow[](显式白名单，默认不叠),
        eligibility{member_level,new_user,region,channel,time_window,claim_required,
                    claim_channel,quota_per_user,coupon_ttl},
        evidence{source_url,snapshot_at,rule_version} }
```

**券可用性校验**是"算得准"的真正难点：门槛基数按哪个金额算；叠加白名单与同层取最优；资格（88VIP/PLUS/金卡、新客、国补地区、定向券不计入公开到手价）；状态（已领/需口令入会/库存张数/过期）；限购（每人件数、每单张数、SKU 限购）；时段（整点秒杀、直播券 2 小时、大促分段）；支付立减与运费。

**求解**建议"枚举+剪枝"而非纯贪心：互斥组通常 3-5 个候选、层级不超 5 层，组合数万级以内，直接算所有合法组合取实付最小；同一 SKU 输出 Top 3 方案（最低价/最省事/最低风险）并附**省钱明细**（哪张券减多少），用户可复核。

**边界与降级**：先涨后降——天猫官方已定义"假预热"：预热期日销券后价<活动期券后价（[天猫价格 FAQ](https://www.shuaishou.com/school/infos61714.html)），2026 双 11 也管控先涨后降（[淘宝官方 Q&A](https://daxue.taobao.com/information/detail.jhtml?id=2023)）；券失效——推送前二次校验、标注"以结算页为准"、保留 30 分钟一键重算；预售——提示定金沉没成本；地域/会员——区分"公开到手价"与"我的到手价"。

## 4. 低价判定与价格预测

**六种"低价"**：历史最低价、N 天最低（什么值得买 N>15 天才展示）、近 30/90 天最低（天猫"近 90 天最低价"自动打标、苏宁 30/15 天、1688 30/180 天）、常卖价（180 天众数）、大促基准价（对比最近 618/双 11 周期）、分位价（p5/p10，抗极值）。1688 官方列出 11 类**不计入**最低成交价的情形：手工改价、1 分钱拿样、进货券/补货券、秒杀/闪购/伙拼等"明显大幅低于正常价"的官方活动、单人定向优惠、返利金等（[官方 FAQ](https://114.1688.com/kb/detail/1040008688.html)）。**剔除"不可复现的价格"是行业共识**——删掉秒杀、定向券、一次性补贴，剩下的才可比。

**建议"三标签+置信度"**：`史低`（全历史最低，标注数据覆盖天数）、`近 90 天低`、`低于常卖价 X%`（X≥5%）；强制显示"数据起始日期"——只收录 20 天就说"史低"不诚实。

**异常检测**：z-score（`(p−μ)/σ`）适合近似正态场景，但价格右偏且有促销尖峰，直接用会漏报误报；**IQR（推荐）**区间 `[Q1−1.5·IQR, Q3+1.5·IQR]` 无需正态假设、对极端值稳健（[工程实践](https://www.volcengine.com/article/3455907)）；重尾用 MAD；更稳的是 **STL 分解+残差检测**（剥离周内周期与大促趋势，显著降误报）。**先涨后降识别**（推断规则）：候选促销日 T 前 30～7 天若出现"常态价 P→P'、P'/P≥1.1，随后以 P' 为基准打折"，判为疑似虚假促销，再用"活动价是否低于 90 天前常态价"二次确认。这与监管口径一致——《互联网平台价格行为规则》（发改价格规〔2025〕1607 号，2025-12-09）明确治理"先涨后降""虚假促销""大数据杀熟"（[市场监管总局](https://www.samr.gov.cn:8002/zw/zfxxgk/fdzdgknr/jjjzs/art/2025/art_eef66659c9624c5091bd3acd050b1710.html)），2026 年七部门又纠治"自动跟价""全网最低价"（[报道](https://businesstimescn.com/articles/631611.html)）——**我们的文案不能再出现"全网最低价"**。

**大促日历**（"要不要等"的先验）：年货节 1-2 月、38 女神节、618（2026 天猫 5-21 开卖、京东 5-30，均至 6-21）、818、99 划算节、双 11（2026 年 10-12 至 11-11）、双 12/年终（[moojing 日历](https://moojing-global.com/wiki/china-ecommerce-calendar)，2026-10；快手 2026 七大 S++/S+ 活动，[网经社](https://imgs-b2b.100ec.cn/detail--6656628.html)）——价值不是"提醒大促来了"，而是给预测加先验。

**预测：学术界怎么说**。① **最优策略是阈值策略，不是预测最低点**：Fu & Hu《Strategic Buying Agents》（2026）把"代理在有限窗口内决定何时买"形式化为平稳/贝叶斯/鲁棒三情形；平稳情形（Poisson 调价、调价后分布已知）下最优为**动态购买阈值**（ODE 决定），鲁棒情形用**随机化阈值**达最优竞争比与 minimax regret。他们用 Keepa 367 个商品、48,933 条观测验证，并指出**语言模型更适合"选择情形与校准样本"，不适合直接做买/等决策**（[论文页](https://www.roboticscenter.ai/research/papers/strategic-buying-agents-2607)）。② **Prophet 在水平漂移上系统性失效**：一项 2025 实证中 Prophet 预测线几乎水平（1,270-1,310），实际价格从 1,380 涨到 1,560，误差由 80 扩大到 250（[论文](https://ir.buse.ac.zw/bitstreams/05118364-8cea-4458-8854-97d056acf514/download)）——电商里一次规则变更就是一次水平漂移。③ **模型间差距远小于"有无协变量"**：零售需求预测基准 WRMSSE 为 ETS 0.581 / ARIMA 0.593 / Prophet 0.569 / LSTM 0.552 / DeepAR 0.546 / N-BEATS 0.538 / Informer 0.526 / FEDformer 0.517（越低越好，[AIMS Mathematics 2026](https://aimspress.com/article/doi/10.3934/math.2026885?viewType=HTML)），提升主要来自层次结构与协变量。④ **"等"是有成本的**：NBER《Discounts and Deadlines in Consumer Search》指出消费者先搜折扣、临近 deadline 才转向全价卖家，解释了折扣与全价卖家共存的均衡价格离散（[NBER w22038](https://www.nber.org/papers/w22038)）——这正是"预测性提醒"的理论基础：deadline 越近，阈值应越高。

**因此不该承诺"预测最低价"，而应输出概率判断**（推断）：给 `未来 14 天出现 ≤ 当前价×0.95 的概率`（用历史降价频率+大促日历先验做经验分布/生存分析，而非拟合价格曲线）；给建议 `立即买`（已处 p10 以下或低于常卖价 15%+）/`可等 3-7 天`（临近大促且当前价高于 p25）/`观望`（数据不足）；每条附**依据字段**（分位、区间、样本天数、日历节点）。

## 5. 提醒策略与推送

**微信生态是最大坑也是最大机会**：小程序订阅消息分一次性与长期——一次性订阅"订阅后可不限时间下发一条服务消息，每条需单独订阅或退订"；**长期订阅仅向政务民生、医疗、交通、金融、教育等线下公共服务开放**（[官方文档](https://developers.weixin.qq.com/miniprogram/dev/framework/open-ability/subscribe-message-overview.html)，更新至 2026-11-24），即**普通电商小程序拿不到"长期降价推送"权限**。两个口子：① **新版一次性订阅消息 Beta**——用户在小程序内微信支付后，可用**微信支付订单号作为 code** 下发服务通知；② 服务号模板消息须"用户触发过服务"，且官方明确把"商品降价类通知""消费优惠类通知"列为**不允许发送**的营销消息（[运营规范](https://developers.weixin.qq.com/doc/service/guide/product/template_message/Template_Message_Operation_Specifications.html)）。下发量上限：开通支付的小程序 3,000 万条/日、未开通 1,000 万条/日（[开发指南](https://developers.weixin.qq.com/miniprogram/dev/framework/open-ability/subscribe-message.html)）。**结论**：微信内不能"随时降价随时推"，可行组合是**小程序消息中心（无硬限）+一次性订阅消息+支付后订阅消息+服务号仅交易/服务类通知**。

**其他通道**：APNs/FCM——iOS 通知授权拒绝率中位数约 50.6%（Airship 2024 数据，[汇总](https://privacyterms.io/what-percentage-of-users-refuse-app-permissions)），App Push 平均许可率约 61%（iOS 56%/Android 67%，Batch 2025，[整理](https://www.engagelab.com/ja_JP/blog/push-notification-opt-in-rate)）；**静默推送系统不承诺送达**（低电量、长期未打开会限流，[实践](https://www.volcengine.com/article/3291870)）。短信 0.036-0.055 元/条、到达率高但贵，只用于高价值强时效场景（[阿里云计费](https://developer.aliyun.com/article/1695981)）。邮件成本极低但打开率常<5%，适合日报/周报；企微/钉钉/Webhook 适合 B 端与自建。

**防打扰**：频率上限（每日≤2 条、每周≤5 条主动提醒，远低于营销场景的每日 200/每周 2,000，[参考](https://www.pushengage.com/features/frequency-capping/)）；默认每日 1 次 digest（晚 20:00），仅"到达心理价位""券将过期"即时单发；静默时段 22:30-08:00；同一 SKU 24 小时不重复，阈值附近加**滞回区间**（低于 3% 才触发、回升超 2% 才复位）；分级 P0 立即/P1 聚合/P2 站内；每条带"不再关注/降频/只在大促提醒"，把退订前置为降级。

**触发与文案**：阈值、较常卖价降≥10%、进入近 90 天 p10、大促临近且当前价高于历史大促价、补货、券将过期、价格异常跳变。模板：「你关注的 {商品} 已到 {价格} 元，比 {基准} 低 {差额}（{百分比}），{优惠明细}。{时效}」——说清"和什么比""为什么便宜""有效期"，一键深链，禁用"全网最低/历史最低"等绝对化表述。

**主流产品提醒设计**：Keepa 条件维度极细（目标价、商品状态、跟踪时长、通知方式、webhook），但不管防打扰、由用户自担；Camel 单一阈值+邮件、极简；慢慢买/购物党降价通知+微信提醒，C 端免费、B 端数据变现，提醒长在"查历史价"里；什么值得买不做个体监控，用社区爆料+好价标签替代机器判定。**启示：提醒应该长在"查价/比价"动作里，而非独立推送模块**。

## 6. 对本项目的启示

**（1）MVP 监控能力定义**：只做用户显式关注的 SKU（免费 10 个/会员 50 个）；频率分层（关注 30 分钟、同类目 6 小时、长尾读时抓取）；只覆盖淘天/京东/拼多多/抖音 4 平台核心类目（3C、家电、美妆、日用）；到手价输出三档口径+明细+时间戳+"以结算页为准"；提醒走小程序消息中心+一次性订阅+支付后订阅；低价标签只上 3 个并显示数据覆盖天数。

**（2）精确 vs 估算**：必须精确——"当下要下单"方案（到手价明细、券可用性、门槛基数、叠加顺序），错一个就信任崩塌；可估算——历史价格、非关注 SKU 比价、未来概率，须标注"参考"并给区间。折中：**"参考到手价+帮我算准"双层输出**。

**（3）成本控制**：抓取按 SKU 聚合而非按用户；读时抓取替代写时轮询；**用 Keepa 式"监控额度"产品化，把成本变成定价**；优先接开放平台/联盟 API，爬虫只做兜底；加"预算熔断"，单日抓取量超阈值自动降频。

**（4）准确性风险**：规则变更（京东二元促销、淘天取消跨店满减）→ 配置化+版本化+公告监控+灰度；券失效 → 推送前二次校验+30 分钟重算；口径混用 → 统一三口径并 UI 标注；先涨后降 → 90 天常态价基线+抬价检测；平台风控 → 令牌桶+IP 池+失败退避+官方 API 优先；数据不足 → 显示数据天数、不足 30 天不打"史低"；合规 → 对齐《互联网平台价格行为规则》与广告法极限词。

**（5）最该先建的两块基础设施**：① **版本化优惠规则知识库**——把各平台层级、门槛基数、叠加白名单、互斥组、定向条件抽成配置，改规则只改配置不改代码，保留历史版本用于回溯"当时为什么算错"；② **可复核价格事实库**——每个价格点存 `source_url+抓取时间+页面 hash/截图+券快照`，用户质疑时能逐层复现。这是核心资产。

**（6）战略判断**：价格监控是红海，差异化不在"数据更多"，而在**把到手价算到可复核、把该不该等说清楚、把提醒做得不烦人**。

## 7. 参考来源

**价格历史产品**
1. [Keepa Plans & Tokens](https://keepa.com/api-docs/plans-tokens.html) — token bucket 与各请求成本（官方）
2. [Keepa Tracking API](https://keepa.com/api-docs/tracking.html) — 监控 token 削减 0.9/9、webhook、通知 24h 过期（官方）
3. [Keepa 套餐与单价整理](https://ecominsights.io/keepa-pricing/) — 20/250/2,000/10,000 token-min 档位（第三方，2026-11）
4. [CamelCamelCamel Features](https://camelcamelcamel.com/features) — 邮件阈值提醒、三类价格曲线（官方）
5. [慢慢买历史价格工具](https://tool.manmanbuy.com/HistoryLowest.aspx) — 40+ 平台、到手价口径（官方 FAQ）
6. [慢慢买大数据 B 端](http://data.manmanbuy.com/) — 50+ 平台、拆解满减/隐藏券算到手价、破价预警（官方）
7. [购物党 Chrome 插件](https://chromewebstore.google.com/detail/jgphnjokjhjlcnnajmfjlacjnjkhleah) — 180 天历史价、虚假促销识别、微信提醒
8. [什么值得买价格标签规则](https://static.smzdm.com/public/rule/wap/index.html?banner_key=biaoqian) — 常卖价/历史低价/N 天新低精确算法（官方）
9. [什么值得买爆料管理规范](https://post.m.smzdm.com/shequ/show_shequ_center_rule?tab=baoliao) — 特殊优惠不计入到手价、库存<50 件不发布（官方）

**架构与成本**
10. [Price Tracking System Design](https://github.com/handbook-academy/engineering-handbook/blob/main/content/hld/part-8-case-studies/49-price-tracking.md) — 1 亿 URL、1500 次/秒、新鲜度分层、2 年保留
11. [淘天价格力 Hologres 实践](https://my.oschina.net/u/5583868/blog/19204580) — 亿级日增量、大促数倍增长、分钟级链路（淘天工程师，2026-01）
12. [XXL-Job 分布式调度](https://jishuzhan.net/article/2016664995850403841) — 分片广播、路由策略、失败重试
13. [电商比价代理 IP 成本实测](https://www.mayihttp.com/help/article/361) — 显性/隐性成本与重跑率（2026-07）
14. [隧道代理报价](https://www.juliangip.com/news/1368.html) — 包月 155-310 元/通道（2026-08）
15. [阿里云短信计费](https://developer.aliyun.com/article/1695981) — 通知类 0.036-0.045 元/条（2025-12）

**中国电商规则（官方优先）**
16. [淘宝官方学习中心·2026 双 11 招商规则](https://daxue.taobao.com/information/detail.jhtml?id=2010) — 官方立减玩法与预售/尾款/现货时间（2026-09-21）
17. [淘宝官方学习中心·2026 双 11 价格管控 Q&A](https://daxue.taobao.com/information/detail.jhtml?id=2023) — 先涨后降管控场景（2026-09-23）
18. [天猫《预售协议》](https://terms.alicdn.com/legal-agreement/terms/suit_bu1_tmall/suit_bu1_tmall202203151048_70887.html) — 定金/尾款规则（官方，2026-09-20 版）
19. [天猫双 12 价格规则 FAQ](https://www.shuaishou.com/school/infos61714.html) — 标价/券后价/商品价格力/假预热定义（官方 FAQ 转述）
20. [抖音《营销优惠叠加规则》](https://school.jinritemai.com/doudian/wap/articlev0/aHwMeX7MccpH) — 四层工具分类、五级门槛校验基数（官方，2026-09-16）
21. [抖音《小店优惠券规则》修订](https://school.jinritemai.com/doudian/web/articlev0/aJa2Xn74MkNC) — 不同类型券可叠、店铺券多张（官方，2025-11-12 生效）
22. [抖音《超级福袋管理规则》](https://school.jinritemai.com/doudian/wap/articlev0/aHRzTA4g6UqU) — 福袋是有奖销售非优惠（官方）
23. [京东二元促销商家解读](http://mp.weixin.qq.com/s?__biz=MzE5ODYyMDIyMw==&mid=2247495874&idx=1&sn=075a217255c5546a9e96c08e3315cce2) — 单促层/总促层、不同层可叠同层取最优（2025-12，⚠️非规则原文）
24. [京东 2025 促销规则优化 10 问](http://mp.weixin.qq.com/s?__biz=MzU3OTMyNzM1NQ==&mid=2247488923&idx=1&sn=9ced839e1553782fa8302ab8154ab333) — 二元促销上线时间与叠加变化表（2025-11）
25. [拼多多《百亿补贴活动规则》修订](http://www.ec100.cn/detail--6659922.html) — 6-12 生效、准入与临期判定（网经社转官方，2026-06）
26. [拼多多百亿补贴 2026-10 新规](http://ec100.cn/detail--6665032.html) — 品质入准入、缺货赔付（网经社，2026-10）
27. [1688·30/180 天最低成交价逻辑](https://114.1688.com/kb/detail/1040008688.html) — 11 类不计入最低价的排除项（官方 FAQ）
28. [商务部等 5 部门·2026 家电/数码购新补贴通知](http://swt.gxzf.gov.cn/zfxxgk/fdzdgknr/zcyjd/gjzc/t27079318.shtml) — 15%、家电≤1500/数码≤500、单价≤6000（官方）
29. [2026 国补延续要点](https://www.cnfin.com/hg-lb/detail/20260102/4359529_1.html) — 执行时间与品类扩围（央视新闻，2026-01）
30. [《互联网平台价格行为规则》](https://www.samr.gov.cn:8002/zw/zfxxgk/fdzdgknr/jjjzs/art/2025/art_eef66659c9624c5091bd3acd050b1710.html) — 先涨后降/虚假促销/大数据杀熟（官方，2025-12-09）
31. [双 11 告别凑单：官方立减重塑利益链](https://businesstimescn.com/articles/631611.html) — 取消跨店满减、立减上限 15%、七部门纠治"全网最低价"（2026-10）
32. [官方立减三档比例与计算基数](https://www.youzan.com/cms/article/78984.html) — 1%/5%/15%、成本由商家承担（2026-11）
33. [2026 天猫 618 官方立减+88VIP 消费券](https://www.dzwww.com/news/hlcjnews/202605/t20260523_17764108.htm) — 立减 8.5 折起、券面额（2026-05）
34. [券后价/实付价/到手价三口径](https://www.fenxianglife.com/news/125) — 各层定义与常见错项（2026-11）
35. [京东帮助中心·价格保护](https://help.jd.com/user/issue/291-4537.html) / [30 天自动价保](https://help.jd.com/user/issue/292-4272.html) — 价保周期与自动监控（官方）
36. [2026 大促日历（moojing）](https://moojing-global.com/wiki/china-ecommerce-calendar) — 618/双 11 时间（2026-10）
37. [快手电商 2026 营销日历](https://imgs-b2b.100ec.cn/detail--6656628.html) — 七大 S++/S+ 活动（2026-01）

**低价判定与预测**
38. [Strategic Buying Agents（Fu & Hu, 2026）](https://www.roboticscenter.ai/research/papers/strategic-buying-agents-2607) — 阈值策略、Poisson 调价、Keepa 367 商品/48,933 观测
39. [Discounts and Deadlines in Consumer Search（NBER w22038）](https://www.nber.org/papers/w22038) — 折扣卖家与全价卖家共存的均衡解释
40. [IQR 判定异常定价工程实践](https://www.volcengine.com/article/3455907) — IQR 优于 z-score 的原因（2026-10）
41. [零售时序预测多模型基准（AIMS Mathematics 2026）](https://aimspress.com/article/doi/10.3934/math.2026885?viewType=HTML) — ETS/ARIMA/Prophet/LSTM/N-BEATS/Informer 的 WRMSSE
42. [Prophet 在价格水平漂移上的失效实证](https://ir.buse.ac.zw/bitstreams/05118364-8cea-4458-8854-97d056acf514/download) — 预测线水平而实际持续上行（2025）

**提醒与推送**
43. [微信小程序订阅消息概览](https://developers.weixin.qq.com/miniprogram/dev/framework/open-ability/subscribe-message-overview.html) — 一次性/长期订阅权限、新版一次性订阅 Beta（官方，2026-11-24）
44. [微信小程序订阅消息开发指南](https://developers.weixin.qq.com/miniprogram/dev/framework/open-ability/subscribe-message.html) — 下发量上限 3,000 万/1,000 万条每日（官方）
45. [微信服务号模板消息运营规范](https://developers.weixin.qq.com/doc/service/guide/product/template_message/Template_Message_Operation_Specifications.html) — 明确禁止"商品降价类通知"（官方，2026-03）
46. [iOS 推送授权拒绝率（Airship 2024）](https://privacyterms.io/what-percentage-of-users-refuse-app-permissions) — iOS 中位数 50.6% 拒绝
47. [推送许可率基准（Batch 2025）](https://www.engagelab.com/ja_JP/blog/push-notification-opt-in-rate) — App Push 61%、iOS 56%、Android 67%
48. [APNs/FCM 静默通知实践](https://www.volcengine.com/article/3291870) — 静默推送不承诺送达（2026-10）
49. [推送频率上限设计参考](https://www.pushengage.com/features/frequency-capping/) — 日/周频率上限配置（2026-10）
