# 海内外购物/比价/省钱 Agent 竞品与市场格局调研

> **一句话结论**：2025—2026 年"AI 帮用户买"已完成从 Demo 到基础设施的跨越，但所有巨头做的都是**"在自家货架内更高效地成交"**；用户最痛的**跨平台真实到手价（含直播间价、隐藏券）+ 心理价位区间持续监控**，恰是平台"结构上没有动力做好"的一环——这是本项目唯一清晰的生态位。
> 调研截止 2026-11-28。图例：所有数字均可点击对应来源；【推断】= 作者判断，无直接来源；「未查到公开信息」已显式标注。

---

## 1. 市场格局总览

赛道是**三层同时开打**：

**第一层｜平台内嵌 AI 导购（流量守门人）**：Amazon（Rufus → Alexa for Shopping）、Google（AI Mode）、Walmart（Sparky）、淘宝（AI 万能搜）、京东（京言/东东）、抖音（豆包+商城）。数据最强、入口最大，但立场是"把交易留在自己锅里"——能做站内最优解，做不到全网最优解。

**第二层｜AI 原生入口 + 协议层（新裁判）**：OpenAI（Instant Checkout + ACP）、Perplexity（Buy with Pro/Comet）、Microsoft（Copilot Checkout）、Klarna（Agentic Product Protocol）、Shopify + Google（UCP）。争的不是货架，而是**"谁定义 Agent 读取商品与下单的标准"**。2025-09 与 2026-01 是两个关键节点。

**第三层｜比价/返利/省钱工具（旧势力，被 Agent 化重估）**：海外 Honey、Capital One Shopping、Karma、Slickdeals、RetailMeNot、Ibotta、Fetch、CamelCamelCamel、Keepa；国内慢慢买、购物党、一淘、返利网、什么值得买。有真实价格数据与 CPS 闭环，但形态二十年未变，且正集体陷入"联盟链接劫持"信任危机。

**三个结构性变化：**
1. **从"帮你选"到"帮你买"**：2025-09-29 OpenAI Instant Checkout；2026-01 Google UCP 结账与 Microsoft Copilot Checkout 同期开放；Klarna 2026-11-17 的 AI-assistant 已做到"替你买、货到再付款"。
2. **平台反向封堵**：eBay **2026-01-20 生效**新规明确禁止"代理式购物"AI，仅给 Google 购物机器人例外（此前 2025 年秋已用 robots.txt 限制）；Perplexity 与 Amazon 陷法律争议，Perplexity 指 Amazon "bullying"。**这是本赛道最重要风险信号。**
3. **中国比海外更早把 AI 塞进交易闭环**：路透社 2026-11 引 WPIC 数据，2026 年 10 月抖音约 **5%** 购买经聊天机器人链接促成，保健品等重决策类目 **>20%**，显著高于海外公开口径。

**中美形态差异【推断】**：海外走"协议 + 独立 Agent"（ACP/UCP + ChatGPT/Comet/Copilot），中国走"超级 App 内嵌"（站内 AI 功能 + 豆包站外入口）。前者对第三方友好但被封堵，后者闭环但天然排斥跨平台。**中国至今没有一个"中立、跨平台、以到手价为唯一目标函数"的 Agent。**

---

## 2. 海外玩家逐个拆解

### 2.1 Amazon：Rufus → Alexa for Shopping（全球最大规模验证）

- **形态**：Rufus 2024 年上线；**2026-05-13 Amazon 停用 Rufus，上线 "Alexa for Shopping"**，合并 Rufus 商品知识与 Alexa+ 个性化，嵌入搜索框、App 与 Echo，**无需 Prime 即可用**（[CommerceIQ 2026-05-13](https://www.commerceiq.ai/blog/amazon-rufus-gets-a-new-name)；[Canopy 2026-05](https://canopymanagement.com/amazon-listing-optimization-rufus-ai-search/)）。日本 2026-11-12 跟进（[Impress Watch](https://ai.watch.impress.co.jp/docs/news/2155952.html)）。
- **关键能力（正面对标我们）**：并列对比、**最长一年价格历史**（美国；日本口径为 30/90 天）、**设置价格提醒**、购物清单、按家庭画像个性化、跨设备记忆。**"价史 + 价格提醒"已是 Amazon 标配。**
- **商业模式**：既有 Sponsored Products 广告**自动获得进入 AI 回答资格**，排序机制未公开。
- **数据**：Q3 2025 电话会 Jassy 称覆盖 **2.5 亿活跃客户**、MAU **+140%**、交互 **+210%**、使用 Rufus 的会话成交率高 **60%**、预计带来 **超 100 亿美元年化增量销售**；黑五 Rufus 参与会话占 40% 却贡献 66% 购买（[The Drum 2026-01-29](https://www.thedrum.com/opinion/while-everyone-debates-agentic-shopping-amazon-s-rufus-is-racking-up-sales)）。2025 全年**超 3 亿客户使用、带来 120 亿美元以上年销售、MAU +115%、互动 +400%**（CommerceIQ）。
- **优劣**：规模+数据+广告闭环；但仅覆盖 Amazon，且回答开始承载广告。

### 2.2 Amazon Buy for Me / Shop Direct：把 Agent 伸出站外

2025-04-03 Beta：Amazon 不卖的品牌商品，可由 **Agent 替你到品牌官网下单**——搜索出现 "Shop brand sites directly" → 点 Buy for Me → 在 Amazon 结算页确认地址/税费/支付 → Agent 用加密身份与支付信息在品牌站完成结账；物流、退换、客服归品牌，Amazon 称看不到你在其他站的历史订单；技术栈为 **Bedrock + Amazon Nova + Claude**（[About Amazon](https://www.aboutamazon.com/news/retail/amazon-shopping-app-buy-for-me-brands)）。2026-01 报道部分小商家**未 opt-in 即被挂牌**（[Yahoo Tech](https://tech.yahoo.com/ai/deals/articles/amazon-ai-agent-shopper-roping-015031218.html)）；2026-11-04 开放 **Shop Direct Merchant Workspace** 供商家自助接入（[PYMNTS](https://www.pymnts.com/commerce/ecommerce/2026/amazon-offers-merchants-new-connection-to-alexa-for-shopping/)）。
**含义**：代下单可跑通；但它**只代下单、不比价**。

### 2.3 Perplexity：Shopping / Comet / Buy with Pro

Buy with Pro 于 2024 年感恩节前后面向 Pro/Max 推出；**2025-11 免费开放给美国 Comet 用户**，自 11-24 起上线自然语言购物应答、个性化结果、商品卡片与 **PayPal agentic commerce 驱动的结账**（[DC360](https://www.digitalcommerce360.com/2025/11/19/perplexity-agentic-commerce-experience-to-expand-to-free-users/)；[eMarketer](https://www.emarketer.com/content/perplexity-agentic-shopping-relaunch-paypal-black-friday)）。商业模式：PayPal 系商家作 merchant of record，最终打通 **5,000+ 商家**；更早有"付费换更高推荐概率"的商家计划——**推荐位可买，中立性天然受损**。数据：Comet **约 1,800 万 MAU（2026Q1）**，一年前 240 万（第三方估算：[Presenc AI](https://presenc.ai/research/comet-usage-statistics-2026)）；电商层 2026-06 年化 GMV 20 亿美元**未获官方确认**（[Ecommerce Times](https://ecommerce-times.com/perplexity-commerce-hits-2b-gmv-run-rate-after-aggressive-merchant-push/)）。
**优劣**：浏览器即 Agent 的形态最贴近我们；但无自有供给、被平台封堵、商业化损害推荐可信度。

### 2.4 Google：AI Mode + Agentic Checkout + UCP + Universal Cart

2025 年 I/O 宣布购物体验进入 AI Mode，并推出 **agentic checkout**：用户可对商品点 "track price"，设定尺寸、颜色与**愿意支付的价格上限**，达价后由 Google 完成购买（[Think with Google](https://business.google.com/uk/think/search-and-video/google-shopping-ai-mode-virtual-try-on-update/)）。**这几乎是我们"心理价位 + 监控 + 代下单"的完整版，必须高度警惕。**
**UCP**：与 **Shopify 共同开发**的开源标准，覆盖发现→购买→售后，**已有 20+ 大型零售商采用**，AI Mode、Gemini App、Microsoft Copilot Checkout 均已支持（[Shopify 日本博客](https://www.shopify.com/jp/blog/agentic-commerce-market-entry-conditions)；[Salesforce 新闻稿 2026-01-13](https://www.salesforce.com/news/stories/google-universal-commerce-protocol-support-announcement/)）。2026 年 I/O 发布 **Universal Cart**（跨零售商统一购物车，2026-10-15 美国上线）；Shopping Graph 有 **500 亿+ 商品、每小时刷新 20 亿条**（[Kantar Retail IQ](https://kriq.kantarretailiq.com/en/p-iq/insights/blogs/google-just-changed-the-rules-of-digital-commerce)）。**AI Mode 月活已超 10 亿**（2026 I/O 披露）。
**优劣**：全球最强"意图→商品→结账"基建，且明确支持价格追踪+预算上限；但对**直播间价、隐藏券、跨平台到手价**无覆盖【推断】。

### 2.5 OpenAI：Instant Checkout + Agentic Commerce Protocol（ACP）

2025-09-29 上线 **Instant Checkout**，由**与 Stripe 共建的 ACP** 驱动：美国 ChatGPT Plus/Pro/Free 用户可在对话内向 Etsy 卖家下单，随后扩展至 **100 万+ Shopify 商家**（[OpenAI 官方](https://openai.com/index/buy-it-in-chatgpt/)）。底座为 ChatGPT **周活 7 亿+**。费率：官方文档**从未公布**，第三方估算约 4% 平台费 + 2.9% Stripe 通道费（[Nexbid](https://nexbid.dev/blog/publisher-revenue-gap-acp-ucp-2026-04)，**不可作为事实**；[VerityScore](https://verityscore.io/en/kb/acp-agentic-commerce-protocol/) 明确指出无官方 4%）。合作商家含 Target、Sephora、Nordstrom、Lowe's、Best Buy（2026-03 公告，二手转述）。另有分析称其已收缩直接结账范围——**未证实**。
**含义**：对话内成交可行，但创业公司做"结账"没有胜算，做"决策与价格情报"才有。

### 2.6 Walmart Sparky

2025-06 在 App 上线，用"说目标（办烧烤派对）"替代关键词搜索，横跨目录、库存、定价、履约（[HBS 案例](https://hbsp.harvard.edu/product/KE1435-PDF-ENG?activeTab=overview)）。已推到 Walmart.com 全站；**约半数 App 用户尝试过**；AI 用户**客单价高约 35%**；**FY27 Q1 周活环比翻倍以上**（[Stellagent](https://stellagent.ai/insights/walmart-q1-fy2027-ecommerce-advertising)）；2026-11 使用量同比 **+129%**、购物篮 **+40%**（[AIM](https://aimmediahouse.com/retail/ai-shopping-assistants-are-taking-over-thanksgiving)）。优势同 Amazon，弱在仅覆盖 Walmart。

### 2.7 eBay：先做 Agent，再封 Agent

2025-05 上线 AI 购物 Agent，支持对话发现与**拍照找相似**（[eBay Innovation](https://innovation.ebayinc.com/stories/ebay-uses-agentic-ai-to-supercharge-personalized-ecommerce/)）；**2026-01-20** 平台规则明确**禁止"代理式购物"AI**，同步改仲裁条款，**Google 购物机器人获例外**（[澎湃](https://www.thepaper.cn/newsDetail_forward_32449000)；[亿邦](https://m.ebrun.com/637108.html)）。**这是最直接的"供给风险"案例**：依赖平台页面/接口的跨平台 Agent，必须假设随时被封。

### 2.8 Klarna：从支付到"商品数据层 + 个人助理"

**2025-12-12** 发布 **Agentic Product Protocol**：统一商品数据层，即取 **1 亿+ 商品、4 亿+ 价格、美国+11 个欧洲市场、每日处理 10 亿+ 价格**；提供跨商家归一化（同一 product ID 挂多个 offer）、持久商品引用（**明确点名支持 save for later 与 price alerts**）、LLM 友好 JSON/embedding（[Klarna 官方](https://www.klarna.com/international/press/introducing-klarnas-agentic-product-protocol/)）。**2026-11-17** 发布 **Klarna AI-assistant**（WhatsApp/iMessage 内）：找最优商品与最优价格、**替你买下、到货再付款**，并处理退货、订餐、发票；已小范围灰度（[Klarna IR](https://investors.klarna.com/News--Events/news/news-details/2026/From-returns-to-restaurant-bookings-Klarnas-AI-assistant-finds-the-best-product-and-price-buys-it-for-you-and-you-dont-pay-until-it-arrives-2026-AsJ__j3bx3/default.aspx)）。
**含义**：**Klarna 是海外最像"我们想做的数据底座"的公司**——跨商家归一化 + 多 offer + 持久商品 ID + 价格提醒；区别是它服务 B 端，我们服务 C 端。

### 2.9 Shopify

UCP 联合开发方，店铺**默认 UCP-enabled**，无需配置即支持 Google agentic checkout（[Shopify AU](https://www.shopify.com/au/blog/google-ai-shopping)）；Shopify 商家**自动加入 Microsoft Copilot Checkout**（有 opt-out 窗口）。2026-10-13 据 The Verge 报道，Shopify 向**"用户自行配置的个人购物 Agent"**开放目录，但**每笔购买保留人类签字确认**（官方原文核查时不可访问，标注为媒体报道：[Yahoo Tech 转述](https://tech.yahoo.com/ai/copilot/articles/shopify-widening-catalog-door-personal-025928745.html)）。
**含义**：商家欢迎 Agent 带流量，但不愿放弃 merchant of record 与客户关系——给"导流型 Agent"留了空间。

### 2.10 Microsoft Copilot Checkout + Brand Agents

**2026-01-08**（NRF 2026）发布 **Copilot Checkout**：对话内直接购买，**商家保持 merchant of record**，首批通过 **PayPal / Shopify / Stripe** 接入，覆盖 Copilot.com 后扩至 Bing、MSN、Edge；首批商家含 Urban Outfitters、Anthropologie、Ashley Furniture、Etsy 卖家。**Brand Agents** 把品牌 AI 导购部署到商家官网，几小时上线（案例 Alexander Del Rossa 转化率 3 倍+）。效果数据（Microsoft 内部数据 2025-08）：含 Copilot 的路径 30 分钟内成交率高 **53%**，有明确意图时高 **194%**。明确采纳 **ACP**（[Microsoft Advertising](https://about.ads.microsoft.com/en/blog/post/january-2026/conversations-that-convert-copilot-checkout-and-brand-agents)）。

### 2.11 海外省钱与比价工具（旧势力盘点）

| 产品 | 形态 | 规模 | 商业模式 | 关键事件 |
|---|---|---|---|---|
| **Honey** | 插件+App，自动试券+返现 | 2012 年成立；**2019-11 PayPal 以约 40 亿美元收购** | CPS 佣金（last-click 归因生意） | **2024-12 MegaLag 视频引爆争议**（指控覆盖创作者联盟链接、只推商家自有"假券"），2025-01 创作者集体诉讼（[ABC](https://www.abc.net.au/news/2025-01-09/paypal-sued-by-youtubers-over-honey-extension/104791528)） |
| **Capital One Shopping** | 插件，找更低价+自动试券+返 Shopping Rewards | **Chrome 商店 1,100 万用户**，覆盖 **10 万+ 商家** | 联盟佣金 + 银行生态导流 | 前身 Wikibuy（2018 收购）；同类指控，**2025-09 与创作者和解、不认错**（[Nasdaq/Reuters](https://www.nasdaq.com/articles/cof-reaches-settlement-influencers-over-affiliate-marketing-clash)） |
| **Karma** | 插件：比价+自动试券+降价/补货提醒+返现 | **Chrome 商店 50 万用户** | CPS + 返现 | 2026-03 有安全研究指同名团体收购插件注入联盟劫持代码（需与本品区分） |
| **Slickdeals** | 社区型 Deal 站（用户发帖投票） | 第三方估算月流量 6,000–7,600 万、月活超 932 万（**非官方**） | 联盟佣金+广告+商家合作 | 1999 年成立，美国最大 Deal 渠道之一 |
| **RetailMeNot** | 优惠券+Deal 聚合 | 2026 年 20 周年；Ziff Davis 整合为 **RetailMeNot Group**（2026-01） | 联盟佣金+广告 | 2025 年遭**插件集体诉讼**（S.D.N.Y. 1:25-cv-00783），争点是"覆盖联盟追踪码+上传浏览 URL" |
| **Ibotta** | 返现 App + B 端效果广告网络 | 2025Q4 营收 **8,850 万美元（-10%）**；全年第三方兑换 2.558 亿次（+12%）；调整后 EBITDA 6,290 万（18%） | 品牌付费（CPA）+返现 | 已上市，收入连续下滑，转 B 端（[SEC](https://www.sec.gov/Archives/edgar/data/1538379/000162828026011669/earningsrelease123125.htm)） |
| **Fetch** | 收据扫描积分换礼品卡 | 估值约 **25 亿美元**（2021），累计融资约 7.93 亿美元（第三方数据库，可靠性中等） | 品牌付费（一手消费数据） | 不收佣金、卖数据/洞察 |
| **CamelCamelCamel** | Amazon 价史站+插件 | 2008 年成立，多国站点，长期免费 | Amazon 联盟佣金 | 品类标杆，只覆盖 Amazon |
| **Keepa** | Amazon 价格追踪 + 付费 API | 未查到官方用户数 | 订阅 + API | 数据颗粒度与 API 是行业天花板，同样单平台 |

**三条结论【推断】**：① 它们的护城河是**联盟账号 + 归因位**，不是技术，Agent 直接比价会大幅稀释插件价值；② **商业模式与用户利益天然冲突**（收入来自"尽快在能拿佣金的店成交"，与"等到最低价"矛盾），Honey/Capital One/RetailMeNot 三起诉讼是同一冲突的外化；③ **没有一家做"心理价位区间 + 多方案 + 直播间价"**。

---

## 3. 国内玩家逐个拆解

### 3.1 什么值得买（300308）：最接近"消费决策基础设施"

- **2025 年报**：营收 **12.88 亿元**，归母净利 **8,651.65 万元（+14.99%）**，**AI 相关收入 8,716.60 万元**，研发 1.65 亿元（占营收 **12.78%**），毛利率 50.17%；内容发布 3,980.12 万篇（**AIGC 占 56.59%**）；注册用户 **3,173.74 万**、App 激活 **8,312.31 万**、**月均 MAU 4,004.96 万**、下单用户渗透率 **14.97%**（[网经社](http://ec100.cn/detail--6658816.html)；[上证报](https://www.cnstock.com/commonDetail/683497)）。
- **2026 半年报**：营收 6.19 亿元（+6.43%），归母净利 0.09 亿元（-28.90%）；**AI 收入 6,852.48 万元、占总营收 11%**；MAU 3,828.58 万；**"张大妈"App 618 GMV 环比 +164.78%**；**"海纳"MCP Server 2026H1 内容输出 22.4 亿次（+474.3%）**；7 月发布 OpenHubs（[东方财富](https://caifuhao.eastmoney.com/news/20260824175155482982870)；[中财网](https://vipwt1.cfi.net.cn/p20260911000304.html)）。
- **AI 产品线**：**"小值"** 2024-02-29 上线（口碑总结、商品对比、全网比价，已过生成式 AI 备案）→ **2025-05 升级为 AI 购物管家"张大妈"**（意图解析 + 任务执行、支持语音）→ **2025-09 独立 App**。
- **对心理价位/监控的支持**：小值核心功能明确含**商品对比与价格监控**；**是否支持"心理价位区间 + 多方案到手价"未查到公开信息**。
- **优劣**：内容+社区+20 万兴趣场景消费数据库，已把能力 MCP 化输出给 40+ AI 伙伴——**它更像我们的数据上游而非纯竞品**；但商业仍靠内容/广告/佣金，AI 未证独立模型。

### 3.2 慢慢买：中国最完整的"历史价 + 全网比价"工具

支持**复制商品链接一键查历史价**（30/90/180 天走势）、**100+ 电商平台**实时比价与优惠、"**好价行情**"品类价格监控、满减/跨店/支付的"满减攻略"（[官方公众号](http://mp.weixin.qq.com/s?__biz=MjM5MDM5NTUyMA==&mid=2660826003&idx=1&sn=255daf793e743608ba6994c9fdff6728)）。App Store 中国区 **4.25 分（3,778 评分）**，2014 年上架、2026-09 仍在更新；2018 年地方媒体报道 MAU 超 100 万（旧数据，仅作量级参考）。商业模式：免费 App 做入口 → **① 导购返利佣金 ② B 端价格监测**（data.manmanbuy.com：50+ 平台、上万家品牌、超 1,000 万商品）③ 商城入驻；**无订阅**。
**对心理价位/监控**：**支持**——可设"心仪价格"自动通知、降价提醒。
**优劣**：**国内功能最贴近我们**；但无 Agent 对话层、无直播间价、无多方案到手价、无种草整合，交互仍是十年前的"工具型"。

### 3.3 购物党：插件形态的同一件事

**180 天历史价**（识别先涨后降）、自动货比三家找全网最低、**自动提示促销与隐藏优惠券**、收藏后**微信推送降价提醒**，还支持海淘/二手房/游戏平台（[Chrome 商店](https://chromewebstore.google.com/detail/%E8%B4%AD%E7%89%A9%E5%85%9A%E8%87%AA%E5%8A%A8%E6%AF%94%E4%BB%B7%E5%B7%A5%E5%85%B7/jgphnjokjhjlcnnajmfjlacjnjkhleah)）。规模：**10 万+ 用户**、评分 **3.5/5（5,417 评分）**、最后更新 2025-01-05。
**含义**：功能已覆盖我们想做的大半，但**用户量级小、更新缓慢**——说明"纯工具"在中国难长大，缺的是入口与信任。

### 3.4 一淘（阿里）：站内最优解的极限

2010 年成立，淘宝账号直通、同步购物车；核心功能：**优惠雷达比价、历史价格查询、降价提醒**、返利/立减/优惠券、集分宝；2025 版新增**购物车补贴**与**拍图找优惠**。**未查到最新 MAU/用户数公开信息。**
**优劣**：**券叠加计算能力全场最强**（能读账户内实际可用券并动态计算，外部大模型做不到），但只覆盖淘系，必然不会告诉你京东更便宜。

### 3.5 返利网（返利科技 600228）：旧模式的衰退样本

截至 2024 年末注册用户 **2.66 亿**；2025Q1 营收 5,360 万元（-21.9%）、归母净利 **-1,398 万元**（-940.4%），被实施退市风险警示（[凤凰网](https://news.ifeng.com/c/8ip708cpKLK)）。2025 全年营收 **5.53 亿元（+126.77%）**、归母净利 **-6,332.78 万元**（二手汇总）。
**含义**：**2.66 亿注册用户却做成亏损+退市警示**——"返利"作为单一卖点已失效，**决策质量比返利额度更值得做**。

### 3.6 高佣联盟 / 花生日记：淘客生态（供给端，非竞品）

淘宝联盟/多多进宝/京东联盟的 CPS 分销，靠"领券+返佣+邀请分成"裂变。花生日记 2017 年成立，官方称有 **20 万活跃社群、10 万 KOC**（企业自述）；高佣联盟由青岛高佣网络科技运营，对接淘宝/天猫/拼多多/京东券与返佣。
**含义**：这是**潜在供给方**。行业测算：2025 年淘客规模约 **2,400 万**（活跃仅"小几十万"）、淘宝联盟**平均佣金率约 3%–4%**（[CPS 行业底层数据盘点](http://mp.weixin.qq.com/s?__biz=MjM5ODI3NzAyOA==&mid=2650302349&idx=1&sn=a757b90dde91c43f14e1be71c9d7949e)）。**纯 CPS 养不活一个比价 Agent。**

### 3.7 淘宝问问 → AI 万能搜

淘宝问问 2023-09 内测（通义千问 + 淘宝/飞猪生态），**截至 2024-11 累计用户超 1,500 万、累计使用 3.37 亿次**；**2025-09 上线 "AI 万能搜"**（深度思考、实时联网、多模态，直接生成整合攻略/评测/优惠/商品的答案）。**2026 双 11**：与千问打通，上线 **AI 万能搜、AI 帮我挑、AI 试衣、AI 清单**；官方称 AI 相关品类**浏览量超 40 亿**、**超 1,000 万用户完成 AI 趋势互动**；接入 AI 试穿/试妆后**服饰退货率降 5%、美妆转化 +18%**（[四川在线](https://sichuan.scol.com.cn/ggxw/202611/83354204.html)）。千问另有"**陪逛**"：屏幕共享，边逛淘宝边问"值不值得买"。
**优劣**：**券叠加计算最强**（可读账户内实际券），但立场决定它不做跨平台。业内 AI 技术人员原话："技术上跨平台比价不难，难在平台做 AI 的动力是把交易留在自己锅里"（[界面/锌刻度 2026-11-07](https://www.jiemian.com/article/15306905.html)）。

### 3.8 京东京言 / 东东

京言 2023 年上线（言犀大模型，覆盖 App/PC/小程序），**2025-01 累计用户超 5,000 万**；**2026Q1 在京东 App 用京言辅助购物的用户近 8,000 万、同比增超 200%**（[新浪科技](https://finance.sina.com.cn/tech/shenji/2026-05-18/doc-inhyhyqp2891586.shtml)）。**"东东"**：2026 双 11 使用其寻求购物建议的用户**接近 8,000 万，是去年三倍多**（路透社，[凤凰网科技](https://m.jrj.com.cn/madapter/finance/2026/11/12091759113524.shtml)）；京东 2026 年 AI 相关研发投入增长将超 200%。入口克制、语音识别仍不佳（媒体实测），但自营供应链+履约数据是独有优势。

### 3.9 抖音商城 + 豆包：最危险的对手

抖音电商 2025 年 GMV **突破 4 万亿元**（另有高盛预计 **5.2 万亿元**、约 20% 份额、用户年均下单 75 次、服饰占 49%，两口径并存）。
**豆包时间线**：2025 年初步接入抖音电商 → **2026-04 上线"帮你选"、后升级"买前问豆包"**（提需求→梳理需求、比较商品、推荐→链到抖音电商，无需跳转即可下单）→ **2026 双 11 前后**商品推荐新增**抖音直播间**，绑定账号后可**直接在豆包内下单** → **2026-11-24"豆包购物"灰度，首次成为首页一级入口**。同日 **"小豆"公测**：能**主动提示商品降价**、团购券到期、按用量估算余量并主动询问补货、确认后下单并设下次提醒（[上观新闻](https://www.shobserver.com/staticsg/res/html/web/newsDetail.html?id=1219554)）。
**规模**：豆包 **2026 年 5 月 DAU 1.58 亿**（同比 +3.6 倍，QuestMobile/野村）。**渗透**：2026 年 10 月抖音约 **5%** 购买经聊天机器人链接促成，保健品等 **>20%**。
**【推断】含义**：**豆包+抖音直播+抖音商城 = "对话+直播价+站内下单"闭环，与我形态高度重叠**，但只有抖音一个供给源，且"主动推券"被媒体批为"制造欲望的销售员"。我们唯一差异是**跨平台 + 用户侧目标函数**。

### 3.10 小红书「点点」：从种草到"AI 直接给商品名单"

演进：2024 年底上线点点 AI（DeepSeek-R1，语料为站内笔记含评论）→ 2025-03 上线**评论区 @点点** → **2025-12-04 全资收购开发主体**（独立 App 下载量仅 **2 万次**，靠主站导流）→ **2026-09"问一问"与"点点"整合统一"点点"** → **2026-10-16 AI 一级部门 Dots 与基础设施团队打通**（[观点网](https://www.guandian.cn/article/20251204/528708.html)；[钛媒体/南方财经](https://m.sfccn.com/2026/10-19/wNMDE0MDdfMjI3NDAwNA.html)）。现状：搜"蓝牙耳机推荐"**先看到 AI 整理的商品名单**（标注参考数千人真实经验、附推荐比例），笔记排下方，部分商品可**直达购买**。数据：站内 AI 问答助手**月活过亿**（媒体报道）；**70% MAU 有搜索行为、88% 为主动搜索、约九成用户消费决策受搜索影响**；AI 搜索后 **9 字以上搜索词占比环比 +17%**。
**优劣**：种草→决策最强资产，但**极端封闭于站内**，商业化压力正侵蚀创作者信任——**这是"跨平台种草信息聚合"的窗口**。

### 3.11 百度优选：直播 + 数字人 + MCP

2023-05 上线；2023 年 GMV 同比 **+594%**、AI 大模型参与促成的交易占 **20%**；2024-05 GMV 年同比 **+227%**；2025-05 罗永浩真人直播首秀 GMV **超 5,000 万元**；2025-06 数字人直播 GMV **突破 5,500 万元**、观看超 1,300 万；**2025-04 开放 MCP Server，为首个支持 MCP 的电商平台**（智能体可调用完成购前决策、下单、售后）（[百度百科](https://baike.baidu.com/item/%E7%99%BE%E5%BA%A6%E4%BC%98%E9%80%89/63026686)）。
**含义**：其"AI 能力对外开放（MCP）+ 直播电商自营"路径，可作**供给接入范式参考**。

---

## 4. 学术与 benchmark

| Benchmark | 出处 | 规模 | 关键结论 |
|---|---|---|---|
| **WebShop** | Yao et al., 2022 | **118 万真实 Amazon 商品**、12,087 条指令 | 最佳 IL+RL Agent 得分 62.4、**成功率 28.7%**；人类 82.1 / **59.6%** |
| **WebArena** | CMU, 2023 | **812 个长程任务**，自托管购物/Reddit/GitLab/Wikipedia/地图 | 2025 年 ICLR 论文报告购物域 SR 约 **32%**、整体 22%；**2026-02 推出 WebArena-Verified 审计版**，2026-10 榜首 71.2（[排行榜](https://atlas.village.dev/benchmarks/webarena-verified?tab=scores)） |
| **Mind2Web** | Deng et al., NeurIPS 2023 | **2,000+ 任务、137 个真实网站、31 个领域**；购物占 **17.5%**（旅行 27.4%） | 首个通用网页 Agent 数据集，强调跨站/跨域泛化 |
| **ShoppingBench** | **AAAI 2026** | 沙盒 **250 万+ 真实商品** | 明确指出旧 benchmark 只考核"能否下单"，真实意图含**用券、预算管理、跨店满邮、找多商品卖家**；提出 grounded intent 分级 |
| **What Is Your AI Agent Buying?** | arXiv 2508.02630, 2025-12 | 电商 Agent 评测框架 | 指令遵循错误率随代际下降，最新模型**接近零错误**；但存在模型依赖与偏差 |
| **Cost-LLM** | EMNLP 2026 Industry | 电商采购成本多模态推理 | 同等精度下**互补品检测产出相对基线 +30.73%** |
| **Deal Finder vs Price Estimator** | 新里斯本大学硕士论文, 2025 | Amazon 数据集 + 四种 LLM 配置 | 通过外部 API 暴露可突破 LLM 冻结参数限制 |

**四条工程启示【推断】**：① **ShoppingBench 的问题设定几乎就是我们的产品定义**（预算+券+多商品+卖家选择），可直接借其任务生成框架做内部评测；② WebShop 28.7% vs 人类 59.6% 说明端到端自主购物仍不成熟，**产品必须"AI 给方案 + 人确认下单"**；③ WebArena-Verified 榜首 71.2% 说明模型能力已够用，**瓶颈在数据获取（反爬/联盟 API/页面结构）**；④ 指令遵循近零错误意味着**约束（"到手价≤899 元"）可放心交给模型做硬过滤**，但**算券必须用确定性代码**——双 11 翻车案例全是算术错，不是理解错。

---

## 5. 功能矩阵对比表

> ✅ 支持｜◐ 部分或有限覆盖｜❌ 不支持｜? 未查到公开信息

| 能力维度 | Alexa for Shopping | Buy for Me | Google AI Mode/UCP | ChatGPT+ACP | Perplexity Comet | Sparky | Klarna | 淘宝 AI万能搜 | 京东京言/东东 | 豆包+抖音 | 小红书点点 | 慢慢买/购物党 | 值得买张大妈 | **本项目** |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 商品识别输入（链接/名称/截图） | ◐ 站内搜/语音 | ◐ 站内搜 | ◐ 文字/图片 | ◐ 文字/图片 | ✅ 浏览器上下文+图 | ◐ App 内 | ◐ 文字/图片 | ◐ 站内搜/拍照 | ◐ 站内搜/拍照 | ◐ 文字/语音 | ◐ 笔记/文字 | ✅ 链接/名称/拍照 | ◐ 链接/文字 | **✅ 链接+名称+截图** |
| 跨平台全网比价 | ❌ 仅 Amazon | ❌ 代下单不比价 | ◐ UCP 接入方 | ◐ ACP 接入方 | ◐ 5,000+ 商家 | ❌ 仅 Walmart | ◐ 1 亿商品/4 亿价格 | ❌ 仅淘系 | ❌ 仅京东 | ❌ 仅抖音 | ❌ 仅站内 | ✅ 100+ 平台 | ◐ 全网比价 | **✅ 全网+直播** |
| 直播间价/直播专属券 | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ◐ 淘宝直播 | ◐ 京东直播 | ✅ 直播间直下单 | ❌ | ❌ | ❌ | **✅ 核心差异** |
| 种草内容整合 | ◐ 评论摘要 | ❌ | ◐ 评论/评分 | ◐ 评论 | ◐ 引用网页 | ◐ 评论 | ◐ 评论 | ◐ 攻略/评测 | ◐ 评论 | ◐ 抖音内容 | ✅ 笔记含评论 | ❌ | ✅ 3,980 万篇 | **✅ 三平台聚合** |
| 优惠券叠加计算 | ◐ 站内券 | ❌ | ◐ 商家侧 | ◐ 商家侧 | ◐ 商家侧 | ◐ 站内 | ◐ 商家侧 | ✅ 可读账户实际券 | ◐ 站内 | ◐ 站内券 | ❌ | ◐ 隐藏券/攻略 | ◐ 优惠信息 | **✅ 多方案求解** |
| 心理价位区间筛选 | ◐ 单一目标价 | ❌ | ✅ 预算上限+达价购买 | ❌ | ❌ | ❌ | ◐ 最优价无区间 | ❌ | ❌ | ❌ | ❌ | ◐ 单值心仪价 | ◐ 监控 | **✅ 区间+多档** |
| 价格监控与降价提醒 | ✅ 一年价史 | ❌ | ✅ | ❌ | ◐ | ◐ | ✅ 明确支持 alerts | ✅ | ◐ | ✅ 小豆主动提醒 | ❌ | ✅ 微信/App | ✅ | **✅ 长期+跨平台** |
| 多方案输出（含"再等等"） | ◐ 并列对比 | ❌ | ◐ 商品对比 | ◐ 商品对比 | ◐ 商品卡片 | ◐ | ◐ | ◐ 清单 | ◐ 对比 | ◐ 推荐 | ◐ 商品名单 | ◐ 走势 | ◐ 好价 | **✅ 含不买/等待** |
| 是否可代下单 | ◐ 站外 Buy for Me | ✅ 站外代下单 | ✅ UCP 结账 | ✅ Instant Checkout | ✅ PayPal 结账 | ✅ 站内 | ✅ 代买后付款 | ✅ 站内 | ✅ 站内 | ✅ 站内/直播 | ✅ 部分直达 | ❌ 跳转 | ◐ 跳转 | **◐ 一期不做** |
| 商业模式 | 广告+成交 | 成交+曝光 | 广告+结账 | 平台费(未公开)+成交 | 订阅+商家计划+PayPal | 成交+广告 | 支付/分期+商家 | 佣金+广告 | 佣金+自营 | 佣金+广告 | 广告+佣金 | CPS+B 端数据 | 佣金+广告+AI | **CPS+会员+B 端** |
| 中立性（不被单平台绑定） | ❌ | ❌ | ❌ | ❌ | ◐ | ❌ | ◐ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ 自称中立 | **✅ 唯一卖点** |

**三个空位**：① **"直播间价"全场只有抖音自家能做且仅限抖音**，跨平台直播间到手价（主播专属券、限时秒杀、福袋）**无任何产品覆盖**；② **"心理价位区间 + 多方案 + 价格监控"从未被同一产品同时做到**（Google 有目标价无区间与多方案；慢慢买/购物党有区间与监控无 AI 方案；Alexa 有价史与提醒只有一个平台）；③ **中立性是全表空白**——这正是"跨平台比价"最本质的护城河。

---

## 6. 市场数据

### 6.1 中国网络零售与直播电商

| 指标 | 数值 | 增速 | 来源与时间 |
|---|---|---|---|
| 全国网上零售额（2025） | **159,722 亿元** | **+8.6%** | 国家统计局 2026-01-18（[华尔街见闻](https://wallstreetcn.com/livenews/3039451)） |
| 实物商品网上零售额 | **130,923 亿元** | +5.2%，占社零 **26.1%** | 同上 |
| 社零总额 | **501,202 亿元** | +3.7% | 同上 |
| 直播电商交易规模 | **69,461 亿元** | **+30.42%** | 网经社《2025 年度中国网络零售市场数据报告》2026-06-10（[报告页](http://www.100ec.cn/zt/26wllssj/)） |
| 直播电商用户规模 | **6.6 亿人**，渗透率 **58.7%** | — | 《中国直播电商发展报告（2026）》新华社+美腕 2026-06-18（[新华财经](https://www.cnfin.com/cmjj-lb/detail/20260618/4429201_1.html)） |
| 抖音电商 GMV | **突破 4 万亿** / 高盛预计 **5.2 万亿**（约 20% 份额） | — | 两口径并存，均标注来源 |
| 小红书电商 GMV（2025） | 突破 **8,500 亿元** | — | 二手行业汇总，**可靠性中等** |

> 口径提示：网经社另给"网上零售额 +2.89%"，与统计局 +8.6% 有差异，**本文采用统计局**。

### 6.2 CPS / 导购市场

- **直播 CPS 佣金池 ≈ 5,000 亿元，联盟 CPS ≈ 1,000 亿元**（差 5 倍）；淘宝联盟**平均佣金率约 3%–4%**（个别高佣可达 50%，但导购类占比小）；淘客总量约 2,400 万、活跃"小几十万"（行业从业者测算，[CPS 行业底层数据盘点](http://mp.weixin.qq.com/s?__biz=MjM5ODI3NzAyOA==&mid=2650302349&idx=1&sn=a757b90dde91c43f14e1be71c9d7949e)）。
- **电商导购市场**：2024 年交易引导规模 **突破 2.8 万亿元**（+18.5%），2025 预计 **3.3 万亿元**；广义市场（内容佣金+广告分成+SaaS+技术服务）2023 年 4,860 亿元，2026 预计突破 7,200 亿元（行业报告汇总站，**二手、可靠性中等**，建议用艾瑞原报告复核）。
- **中国电商控价/价格监测服务市场超 50 亿元，年增速 25%+**（行业分析，二手）。

### 6.3 用户价格敏感度（最硬的需求证据）

| 证据 | 数值 | 来源 |
|---|---|---|
| 快消"消费平替" | 2024 销售额 **+0.8%**：**销量 +4.4%、均价 -3.4%**（四年最大降幅） | 贝恩+凯度《2025 年中国购物者报告》2025-06-12（[经济日报](http://www.jingjiribao.cn/static/detail.jsp?id=592076)） |
| 趋势延续 | 2025 城镇快消支出 **+0.9%**：**销量 +3.6%、均价 -2.6%**；2026Q1 销量 +1.3% 但销售额 -1.3% | 贝恩+Worldpanel《2026 年中国购物者报告》2026-06（[中国经营报](https://caifuhao.eastmoney.com/news/20260620235442324027360)） |
| 主动比价 | **超半数**受访者表示将更积极"寻求低价""聚焦必需品""线上比价" | 尼尔森 IQ 消费展望，转引自 2025-11（[蓝鲸财经](https://www.lanjinger.com/d/1763198155363498625)） |
| 退货痛点 | 线上服饰退货率**最高 40%**，**七成源于尺码/风格不匹配** | 网经社+36 氪研究院调研，转引 2026-11 |
| AI 购物渗透（中） | 2026-10 抖音约 **5%** 购买经聊天机器人链接，保健品 **>20%** | 路透社引 WPIC 2026-11-11 |
| AI 购物渗透（外） | Copilot 购物路径 30 分钟内成交 **+53%**；有明确意图 **+194%** | Microsoft 内部数据 2025-08 |

**数据结论【推断】**："**售价在降、销量在涨、比价成为主流行为**"是 2024—2026 最确定的三条曲线。用户不是不花钱，而是**不愿在信息不对称上吃亏**——这就是"到手价透明化"的需求底座。

---

## 7. 差异化机会与风险

### 7.1 三个未被满足的需求

**① 跨平台"到手价"而非"标价"。** 平台内嵌 AI 算券能力最强（一淘/淘宝可读账户内实际券），但**结构上不会做跨平台**；外部大模型算券最弱——2026 双 11 有用户实测问豆包/千问/元宝后仍漏领店铺券、多花 100 多元。**"全网+券叠加+实际到手价"是被双方同时让出的空位。**

**② 直播间的价格是黑箱。** 直播 CPS 佣金池约 5,000 亿元（联盟 CPS 的 5 倍），但直播价、主播专属券、限时秒杀、福袋**没有任何跨平台工具在采集**。抖音做到了"豆包内直下直播间"，但仅限抖音。**这是全网比价最后一块无人开采的高价值数据。**

**③ 用户要的是"什么时候买"，而不是"买什么"。** 均价连续两年下降、销量上升，说明用户在**等**。现有能力：慢慢买/购物党可设单一心仪价、Alexa 有一年价史+提醒、Klarna 协议把 price alerts 当一等公民——但**没有产品把"心理价位区间 × 多方案 × 长期监控"做成连续决策流**，用户仍在"截图→问大模型→自己算→自己盯"。

### 7.2 组合的独特性【推断，基于第 5 节矩阵】

「**全网 + 直播间 + 种草 + 心理价位监控 + 多方案**」在 12 个对标产品里**没有任何一个同时具备超过 4 项**：平台内嵌 AI 占 5–7 项但缺跨平台与中立性；AI 原生入口占 4–6 项但缺供给控制权与直播/种草；比价工具占 3–5 项但缺 AI 方案与内容整合。

**真正的差异化不在"AI 能力"，而在三件别人不愿做的事**：① 做平台没有动力做的跨平台比价（从业者原话已佐证动机冲突）；② 做平台不愿开放的用户侧目标函数（"这个别买""再等两周"——平台 KPI 是转化率）；③ 做平台数据拿不到的直播价与隐藏券。

### 7.3 竞争壁垒（按可建立性排序）

| 壁垒 | 内容 | 可建立性 | 说明 |
|---|---|---|---|
| **供给/数据** | 多平台联盟矩阵 + 直播价采集 + 隐藏券库 + 跨平台 SKU 归一化 | 中高 | Klarna 用 1 亿商品/4 亿价格证明归一化价值；国内 2,400 万淘客是现成供给 |
| **技术** | ① 多模态商品识别 ② 券组合确定性求解 ③ 价格预测 ④ 多方案规划 | 中 | ShoppingBench/Cost-LLM 提供方法论；难点在页面结构变化与反爬 |
| **信任** | 不靠佣金排序、公开推荐理由、可核对的到手价 | 高（需长期） | Honey/Capital One/RetailMeNot 三起诉讼造成行业信任赤字，**这是新玩家机会** |
| **规模** | 用户量→议价能力→更高佣金/更好数据 | 低（早期） | 冷启动最难，建议先用 B 端数据服务/会员订阅破局 |

### 7.4 五个必须正视的风险

1. **平台封堵（最高风险）**。eBay 已 2026-01-20 禁止代理式购物 AI 且只给 Google 例外；Perplexity 与 Amazon 有法律争议。**必须假设主流平台随时封禁抓取与代下单。** 缓解：优先走官方能力（百度优选 MCP、值得买"海纳" MCP、淘宝/京东联盟 API、Klarna 式数据合作），爬取只作兜底。
2. **平台自建功能侵蚀**。Alexa for Shopping 已同时具备**一年价史+价格提醒+多商品对比+家庭画像**；Google 已具备**预算上限+达价自动购买**。**"价格监控"本身不再是差异点**，差异必须在"跨平台"与"到手价"。
3. **商业模式脆弱**。CPS 平均佣金率仅 3%–4%，且比价用户对商家是"存量而非增量"，商家会主动调低佣金（CPS 行业盘点原文指出）。**纯 CPS 无法支撑团队**，需"会员订阅 + B 端价格数据/洞察"双轮（参考慢慢买 B 端路径与 Ibotta 品牌付费，但 Ibotta 2025 收入已下滑，需谨慎）。
4. **合规**。涉及生成式 AI 服务备案（小值已于 2024 年通过）、算法备案、个人信息保护（购物截图含隐私）、代下单的支付资质与授权边界。**建议一期不做代下单**，只做"方案+一键跳转"，同时规避 eBay 式封堵与支付合规风险。
5. **算错券 = 信任崩塌**。真实翻车案例（漏领店铺券多花 100 元、拆单算错门槛）说明：**券叠加必须用确定性求解器 + 可核对明细**，LLM 只负责理解意图与解释方案。这是产品红线。

### 7.5 建议定位一句话（供 PRD 参考）

> **不是"更聪明的购物助手"，而是"唯一站在你这边、把全网（含直播间）真实到手价算清楚、并替你盯到心理价位的 Agent"。**
> 平台卖"更快成交"，我们卖"更少后悔"。

---

## 8. 参考来源

**海外 AI 购物 Agent**

1. [Amazon Buy for Me 官方发布（2025-04-03）](https://www.aboutamazon.com/news/retail/amazon-shopping-app-buy-for-me-brands) — 代下单机制、Bedrock/Nova/Claude。
2. [Rufus 销售数据（The Drum, 2026-01-29）](https://www.thedrum.com/opinion/while-everyone-debates-agentic-shopping-amazon-s-rufus-is-racking-up-sales) — 2.5 亿活跃客户、MAU +140%、+60% 成交率、100 亿美元增量。
3. [Rufus 更名 Alexa for Shopping（CommerceIQ, 2026-05-13）](https://www.commerceiq.ai/blog/amazon-rufus-gets-a-new-name) — 3 亿客户、120 亿美元、全年价史+提醒、广告打通。
4. [Alexa for Shopping 日本上线（Impress Watch, 2026-11-12）](https://ai.watch.impress.co.jp/docs/news/2155952.html) — 30/90 天价史、免费、跨设备记忆。
5. [Shop Direct Merchant Workspace（PYMNTS, 2026-11-04）](https://www.pymnts.com/commerce/ecommerce/2026/amazon-offers-merchants-new-connection-to-alexa-for-shopping/)。
6. [Buy for Me 未 opt-in 争议（Yahoo Tech, 2026-01-08）](https://tech.yahoo.com/ai/deals/articles/amazon-ai-agent-shopper-roping-015031218.html)。
7. [Perplexity 免费化 agentic commerce（DC360, 2025-11-19）](https://www.digitalcommerce360.com/2025/11/19/perplexity-agentic-commerce-experience-to-expand-to-free-users/) — PayPal 结账、5,000+ 商家。
8. [Perplexity×PayPal（eMarketer, 2025-11-18）](https://www.emarketer.com/content/perplexity-agentic-shopping-relaunch-paypal-black-friday)。
9. [Google 购物 AI Mode + agentic checkout（Think with Google, 2025-05）](https://business.google.com/uk/think/search-and-video/google-shopping-ai-mode-virtual-try-on-update/) — "track price"+预算上限、虚拟试穿。
10. [Google UCP + Shopping Graph（Kantar Retail IQ, 2026-05）](https://kriq.kantarretailiq.com/en/p-iq/insights/blogs/google-just-changed-the-rules-of-digital-commerce) — 500 亿商品/每小时刷 20 亿、Universal Cart。
11. [Google AI Mode 月活超 10 亿（2026 I/O 转述）](https://www.valuespectrum.com/corporate_news/1482067-google-gemini-optimisation-what-brands-should-do-to-get-recommended-as-ai-mode-passes-1-billion-users)。
12. [Salesforce 支持 UCP（官方新闻稿, 2026-01-13）](https://www.salesforce.com/news/stories/google-universal-commerce-protocol-support-announcement/)。
13. [Shopify 与 UCP（官方博客, 2026-04）](https://www.shopify.com/au/blog/google-ai-shopping) — 店铺默认 UCP-enabled。
14. [OpenAI Instant Checkout + ACP（官方, 2025-09-29）](https://openai.com/index/buy-it-in-chatgpt/) — 7 亿周活、Etsy→100 万 Shopify 商家、Stripe 共建。
15. [ACP 费率核查（VerityScore, 2026-08）](https://verityscore.io/en/kb/acp-agentic-commerce-protocol/) — 官方未公布 4%。
16. [ACP/UCP 收入分配分析（Nexbid, 2026-04）](https://nexbid.dev/blog/publisher-revenue-gap-acp-ucp-2026-04) — 第三方估算，仅供参考。
17. [Walmart Sparky 战略（HBS 案例, 2026-01-05）](https://hbsp.harvard.edu/product/KE1435-PDF-ENG?activeTab=overview)。
18. [Walmart FY27Q1 Sparky 周活翻倍（Stellagent, 2026-05-22）](https://stellagent.ai/insights/walmart-q1-fy2027-ecommerce-advertising) — AOV +35%、电商 +26%。
19. [Sparky 使用量 +129%（AIM, 2026-11-26）](https://aimmediahouse.com/retail/ai-shopping-assistants-are-taking-over-thanksgiving)。
20. [eBay AI 购物 Agent（eBay Innovation, 2025-05）](https://innovation.ebayinc.com/stories/ebay-uses-agentic-ai-to-supercharge-personalized-ecommerce/)。
21. [eBay 禁止代理式购物（澎湃, 2026-01-24）](https://www.thepaper.cn/newsDetail_forward_32449000) / [亿邦动力](https://m.ebrun.com/637108.html) — 2026-01-20 生效、Google 例外。
22. [Klarna Agentic Product Protocol（官方, 2025-12-12）](https://www.klarna.com/international/press/introducing-klarnas-agentic-product-protocol/) — 1 亿商品/4 亿价格/12 市场、归一化+price alerts。
23. [Klarna AI-assistant（官方, 2026-11-17）](https://investors.klarna.com/News--Events/news/news-details/2026/From-returns-to-restaurant-bookings-Klarnas-AI-assistant-finds-the-best-product-and-price-buys-it-for-you-and-you-dont-pay-until-it-arrives-2026-AsJ__j3bx3/default.aspx)。
24. [Microsoft Copilot Checkout + Brand Agents（官方, 2026-01-08）](https://about.ads.microsoft.com/en/blog/post/january-2026/conversations-that-convert-copilot-checkout-and-brand-agents) — +53%/+194%、商家保持 MoR。
25. [Shopify 向个人 Agent 开放目录（媒体报道, 2026-10-13）](https://tech.yahoo.com/ai/copilot/articles/shopify-widening-catalog-door-personal-025928745.html) — 人工签字确认。

**海外省钱/比价工具**

26. [PayPal 40 亿美元收购 Honey（官方, 2019-11-20）](https://newsroom.uk.paypal-corp.com/2019-11-20-PayPal-to-Acquire-Honey)。
27. [Honey 争议与集体诉讼（ABC, 2025-01-09）](https://www.abc.net.au/news/2025-01-09/paypal-sued-by-youtubers-over-honey-extension/104791528)。
28. [Capital One Shopping 插件（Chrome Web Store）](https://chromewebstore.google.com/detail/capital-one-shopping-save/nenlahapcbofgnanklpelkaejcehkggg) — 1,100 万用户、10 万+ 商家。
29. [Capital One 与创作者和解（Nasdaq/Reuters, 2025-09-21）](https://www.nasdaq.com/articles/cof-reaches-settlement-influencers-over-affiliate-marketing-clash)。
30. [Karma 插件（Chrome Web Store）](https://chromewebstore.google.com/detail/karma-online-shopping-but/emalgedpdlghbkikiaeocoblajamonoh) — 50 万用户。
31. [Ibotta 2025 全年财报（SEC）](https://www.sec.gov/Archives/edgar/data/1538379/000162828026011669/earningsrelease123125.htm)。
32. [RetailMeNot 插件诉讼卷宗（CourtListener）](https://www.courtlistener.com/docket/69582183/65/in-re-retailmenot-browser-extension-litigation/)。
33. [RetailMeNot Group 成立（FT 公告, 2026-01-27）](https://markets-data-api-proxy.ft.com/data/announce/detail?dockey=600-202601280930PR_NEWS_USPRX____DA72868-1)。
34. [CamelCamelCamel 对比（SlashGear, 2025-12-07）](https://www.slashgear.com/2044120/camelcamelcamel-popular-amazon-price-tracker-how-compares-to-others/)。
35. [Slickdeals 流量（中文自媒体, 2025-12，可靠性中等）](http://mp.weixin.qq.com/s?__biz=Mzk0NjY2MzA2Mw==&mid=2247484649&idx=1&sn=cbc33bd803fb5c561c445e7ecc789b30)。

**国内玩家**

36. [值得买 2025 年报（网经社, 2026-04-24）](http://ec100.cn/detail--6658816.html)。
37. [值得买 2025 年报解读（上证报, 2026-04-23）](https://www.cnstock.com/commonDetail/683497)。
38. [值得买 2026 半年报（东方财富, 2026-08-24）](https://caifuhao.eastmoney.com/news/20260824175155482982870)。
39. [值得买 2026H1 研报要点（中财网, 2026-09-11）](https://vipwt1.cfi.net.cn/p20260911000304.html)。
40. [「小值」词条](https://baike.baidu.com/item/%E5%B0%8F%E5%80%BC/64124594) — 2024-02-29 上线、2025-05 升级张大妈、2025-09 独立 App。
41. [慢慢买官方功能介绍（2025-06-12）](http://mp.weixin.qq.com/s?__biz=MjM5MDM5NTUyMA==&mid=2660826003&idx=1&sn=255daf793e743608ba6994c9fdff6728)。
42. [购物党插件（Chrome 商店）](https://chromewebstore.google.com/detail/%E8%B4%AD%E7%89%A9%E5%85%9A%E8%87%AA%E5%8A%A8%E6%AF%94%E4%BB%B7%E5%B7%A5%E5%85%B7/jgphnjokjhjlcnnajmfjlacjnjkhleah) — 180 天价史、微信提醒、10 万+ 用户。
43. [一淘（百度百科）](https://baike.baidu.com/item/%e6%9c%89%e4%b8%80%e6%b7%98/1041703) / [应用商店说明](https://app.flyme.cn/apps/public/detail?package_name=com.taobao.etao)。
44. [返利网 2025Q1 与退市风险（凤凰网, 2025-04-24）](https://news.ifeng.com/c/8ip708cpKLK)。
45. [淘宝问问词条](https://baike.baidu.com/item/%E6%B7%98%E5%AE%9D%E9%97%AE%E9%97%AE/63450950)。
46. [淘宝 2026 双 11 AI 数据（四川在线, 2026-11-09）](https://sichuan.scol.com.cn/ggxw/202611/83354204.html)。
47. [京东京言词条](https://baike.baidu.com/item/%E4%BA%AC%E4%B8%9C%E4%BA%AC%E8%A8%80/67934388) / [京言 8,000 万用户（新浪科技, 2026-05-18）](https://finance.sina.com.cn/tech/shenji/2026-05-18/doc-inhyhyqp2891586.shtml)。
48. [AI 导购与双 11 深度分析（界面/锌刻度, 2026-11-07）](https://www.jiemian.com/article/15306905.html) — 算券翻车、"平台没有动力做比价"原话、三条路线分化。
49. [豆包购物灰度 + 小豆公测（上观新闻, 2026-11-24）](https://www.shobserver.com/staticsg/res/html/web/newsDetail.html?id=1219554)。
50. [路透社：双 11 检验 AI 带货（凤凰网科技, 2026-11-12）](https://m.jrj.com.cn/madapter/finance/2026/11/12091759113524.shtml) — 抖音 5%/>20%、东东 8,000 万。
51. [小红书全资收购点点（观点网, 2025-12-04）](https://www.guandian.cn/article/20251204/528708.html)。
52. [小红书点点整合与 AI 部门重组（钛媒体/南方财经, 2026-10-19）](https://m.sfccn.com/2026/10-19/wNMDE0MDdfMjI3NDAwNA.html)。
53. [百度优选词条](https://baike.baidu.com/item/%E7%99%BE%E5%BA%A6%E4%BC%98%E9%80%89/63026686)。
54. [花生日记/高佣联盟应用说明](https://www.liqucn.com/rj/1106236.shtml)。

**学术与 benchmark**

55. [WebShop 引述（ACL 2025 Industry）](https://aclanthology.org/anthology-files/anthology-files/pdf/acl/2025.acl-industry.64.pdf) — 118 万商品、28.7% vs 人类 59.6%。
56. [WebArena-Verified 排行榜（2026-10）](https://atlas.village.dev/benchmarks/webarena-verified?tab=scores) — 812 任务、榜首 71.2。
57. [Mind2Web 规模（斯坦福 CS329Z 讲义转述）](https://hub.baai.ac.cn/view/59903) — 2,000+ 任务、137 网站、购物 17.5%。
58. [ShoppingBench（AAAI 2026）](https://ojs.aaai.org/index.php/AAAI/article/download/40640/44601) — 250 万商品沙盒、券/预算/多商品意图。
59. [What Is Your AI Agent Buying?（arXiv 2508.02630）](https://arxiv.org/html/2508.02630v3)。
60. [Cost-LLM（EMNLP 2026 Industry）](https://aclanthology.org/2026.emnlp-industry.13.pdf) — 互补品检测 +30.73%。

**市场数据**

61. [国家统计局 2025 网络零售数据（华尔街见闻, 2026-01-18）](https://wallstreetcn.com/livenews/3039451) / [东方财富](https://finance.eastmoney.com/a/202601193623014948.html)。
62. [网经社《2025 年度中国网络零售市场数据报告》（2026-06-10）](http://www.100ec.cn/zt/26wllssj/) — 直播电商 69,461 亿元、+30.42%。
63. [《中国直播电商发展报告（2026）》（新华财经, 2026-06-18）](https://www.cnfin.com/cmjj-lb/detail/20260618/4429201_1.html) — 6.6 亿用户、渗透率 58.7%。
64. [CPS 行业底层数据盘点（2025-08）](http://mp.weixin.qq.com/s?__biz=MjM5ODI3NzAyOA==&mid=2650302349&idx=1&sn=a757b90dde91c43f14e1be71c9d7949e) — 直播 CPS 5,000 亿、联盟 1,000 亿、佣金率 3%–4%。
65. [贝恩《2025 年中国购物者报告》（经济日报, 2025-06-12）](http://www.jingjiribao.cn/static/detail.jsp?id=592076)。
66. [贝恩《2026 年中国购物者报告》（中国经营报, 2026-06）](https://caifuhao.eastmoney.com/news/20260620235442324027360)。
67. [尼尔森 IQ 消费展望（转引自蓝鲸财经, 2025-11-16）](https://www.lanjinger.com/d/1763198155363498625)。
68. [抖音电商 GMV 与高盛预测（网经社, 2025-12-03）](http://ec100.cn/detail--6654699.html)。
69. [抖音/小红书电商 GMV 汇总（行业报告站，二手）](https://www.sgpjbg.com/labelsyh/daogoupingtaishichangguimo/2/7225259.html)。
70. [电商价格监控行业规模（行业综述, 2025-12）](https://kdniao.csdn.net/69f5ef960a2f6a37c5a76859.html)。

---

### 核查说明

- **已核实**：正文数据均取自上述可点击来源，优先财报/统计局/官方新闻稿；行业自媒体与报告汇总站已标注"二手/可靠性中等"。
- **【推断】**：第 1、5、7 节中关于"平台动机""差异化空间""壁垒可建立性"的判断为作者推断。
- **未查到公开信息**：一淘最新 MAU、Keepa 用户数、张大妈是否支持"心理价位区间"、Shopify 2026-10 公告原文、OpenAI ACP 官方费率、Perplexity 官方 GMV 确认。
- **口径冲突**：抖音电商 GMV（4 万亿 vs 5.2 万亿）、直播电商规模（6.95 万亿 vs "突破 6 万亿"）、网上零售额增速（8.6% vs 2.89%）均已并列标注，建议后续用一手报告复核。
