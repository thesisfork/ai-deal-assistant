# Agentic Commerce 协议、代理支付与商业模式调研

**一句话结论**：协议层已收敛为「UCP（发现+结账）/ AP2（授权）/ x402（机器微支付）」三件套，但**交易层真实渗透率极低**（Bain 2026-11：自主 agent 购买仅占全球电商交易 0.4%、金额 0.2%），OpenAI 已于 2026-03 下线 Instant Checkout；因此 AI 好价助手短期应做「合规导购 CPS + 会员」，代理下单必须等平台书面授权通道（支付宝 Agent Pay / 淘宝开放能力）成熟，且**绝不能以爬虫或自动化操作平台作为接入方式**。

> 标注说明：【已核实】=可追溯原始公告/法规/财报；【推断】=基于事实的分析；【待验证】=仅二手来源、口径不明。

---

## 1. 行业协议与标准

### 1.1 ACP — Agentic Commerce Protocol（OpenAI + Stripe）

**发起方**：OpenAI 与 Stripe 共建，2025-09-29 随 ChatGPT Instant Checkout 首发（Etsy 首家，30+ Shopify 商家跟进）。**解决什么**：让 agent 不靠浏览器自动化逛站，而通过确定性 API 结账并安全中转支付凭证——agent 渲染 checkout UI、收集选择与凭证，商家保留既有后端与支付处理【已核实，[agenticcommerce.dev](https://www.agenticcommerce.dev/docs)】。**技术**：`agentic_checkout` + `delegate_payment` 两套规范；核心对象 CheckoutSession（create/update/complete/cancel）；**Shared Payment Token（SPT）** 为一次性、限商户、限额、限时的支付凭证。版本 2025-09-29 → 2025-12-12 → 2026-01-30（capability negotiation、payment handlers 框架、Extensions、折扣扩展）→ 2026-04-17（delegate authentication，3DS2 生命周期 Create→Authenticate→Retrieve + webhook）【已核实，[官方 changelog](https://www.agenticcommerce.dev/docs/changelog)】。**现状**：**Instant Checkout 于 2026-03-04 下线，仅存活 5 个月**；OpenAI 对 CNBC 称"初始版本灵活性不足，转向商品发现"（PYMNTS 2026-03-20）【已核实】。ACP 转入 ChatGPT Apps 内商家自有环境（Target、DoorDash、Instacart、Uber）做底层管道【已核实，[Forkast](https://forkast.news/openai-built-in-chat-checkout-for-ai-commerce-five-months-later-it-walked-away/)】。

### 1.2 AP2 — Agent Payments Protocol（Google）

**发起方/时间**：Google 2025-09-16/17 发布，60+ 组织共建（Adyen、Amex、蚂蚁国际、Coinbase、Etsy、Forter、Intuit、JCB、Mastercard、PayPal、Revolut、Salesforce、银联国际、Worldpay 等）。**解决什么**：让支付机构能验证 agent 交易真实性、用户意图与责任归属；支付方式无关（卡/转账/稳定币），作为 A2A 与 MCP 扩展使用。**技术**：**Mandates 以 Verifiable Credentials 签发**——Intent Mandate（"在约束内找并买"）、Cart Mandate（"买这件这家这个价"）、Payment Mandate（"这样付、谁负责"），密码学签名形成不可否认审计链。**现状**：与 UCP 兼容，构成 Google I/O 2026「Universal Cart + AP2 + UCP」的授权层【已核实，[Google Cloud Blog](https://cloud.google.com/blog/products/ai-machine-learning/announcing-agents-to-payments-ap2-protocol)、[W3C 分享](https://www.w3.org/2025/Talks/ap2-intro-wpsig-20251113.pdf)】。

### 1.3 UCP — Universal Commerce Protocol（Google 主导）

**发起方/时间**：Google 与 Shopify、Etsy、Wayfair、Target、Walmart 共同开发，**2026-01-11 NRF 发布**；Adyen、Amex、Best Buy、Flipkart、Macy's、Mastercard、Stripe、Home Depot、Visa、Zalando 等 20+ 背书【已核实，[SEJ](https://www.searchenginejournal.com/google-announces-ai-mode-checkout-protocol-business-agent/564764/)】。**解决什么**：为 Google 搜索 AI Mode / Gemini 内结账提供统一标准，**零售商仍是 seller of record**。**技术**：结算走 Google Pay + Google Wallet（PayPal 随后接入）；商家侧有 Native Checkout API 与 Embedded Checkout（iframe 内嵌自有结账页）两条路径，版本 `2026-01-23`/`2026-04-08`【已核实，[Google 开发者文档](https://developers.google.com/merchant/ucp/implementation/2026-04-08/native-checkout-api)】。**生态动作**：Business Agent（品牌 AI 销售顾问，2026-01-12 上线 Lowe's、Michael's、Poshmark、Reebok）、Direct Offers（AI Mode 品牌折扣广告 pilot）、Universal Cart（2026-05 I/O）。**现状**：先美国合规零售商，全球扩张中，是海外**商品发现+结账的事实主协议**。

### 1.4 x402（Coinbase → Linux Foundation）

2025-05 Coinbase 发布；**2026-07-14 Linux Foundation 成立 x402 Foundation，40 家成员**，Visa、Mastercard、Ripple 为首席成员（另有 Amex、Stripe、Google、AWS、Circle、Cloudflare、Shopify、Solana、Coinbase、Fiserv）。**技术**：复活 HTTP `402 Payment Required`，服务端返回价格与收款地址，客户端用稳定币（多为 USDC）签名重试，在标准请求-响应内结算，无银行账户、无信用检查【已核实】。**真实数据**：2026-09 累计约 1.38 亿笔、总额 >5000 万美元，多为 $0.0001–$0.10 微支付；Cloudflare Monetization Gateway 首月 7541 万笔但仅结算约 2400 万美元，Artemis 认为约半数为刷量，CoinDesk 估真实日交易额约 2.8 万美元【已核实但口径冲突，仅作量级参考】。**判断**：适合 API/数据按次付费，**不适合实物商品交易**（无地址、无售后、无 MoR）。

### 1.5 MCP / A2A

**MCP**（Anthropic 2024-11 提出，2025 年成为工具调用事实标准）在电商的用法已从"查目录"演化到"交易入口"：Shopify Storefront MCP 的 catalog/cart 工具被弃用，迁至 **Shop MCP** 与 **UCP MCP**（`/api/ucp/mcp`）；Visa 推出面向 agent 的 MCP Server；Coinbase CDP 的 Bazaar MCP Server 支持"搜服务+付费调用"；支付宝 AI 付把 MCP Tool/Skill 调用做成可计量计费单元【已核实】。**MCP 本身不解决支付与责任，必须与 ACP/AP2/UCP/x402 组合。**

**A2A**（Google 2025-04-09 发布，2025-06-23 捐赠 Linux Foundation）2026-04 一周年时 150+ 组织支持，Google/Microsoft/AWS 深度集成并有生产部署【已核实】。**国内京东 AI Agent 即通过 A2A 接入华为小艺、OPPO 小布、荣耀 YOYO**——这是国内 agent 电商最现实的路径。

### 1.6 卡组织与钱包

| 主体 | 方案 | 关键点与时间 |
|---|---|---|
| Visa | Intelligent Commerce + **Trusted Agent Protocol（TAP）** | 与 Cloudflare 合作，基于 RFC 9421 HTTP Message Signatures 做 agent 密码学身份；TAP 2025-10 发布；2026-04 Intelligent Commerce Connect pilot（AWS、Highnote），GA 目标 2026-06；2026-07-02 欧洲 30+ 银行完成首笔真实 agent 交易；2026-10-20 与 BILL/Billtrust 做 B2B 发票 agent 支付【已核实】 |
| Mastercard | Agent Pay + Agentic Tokens | 动态 scoped token；**agent 不可复用商家已有 card-on-file**，否则网络无法识别为 agentic；2026-03 开源 **Verifiable Intent**（与 Google 共建，基于 FIDO/EMVCo/IETF/W3C）；花旗/美银先行，美国持卡人 2025-11 中旬全量；2026-10-29 Q3 财报宣布与 OpenAI 战略合作（含 Agent Pay），CEO 称仍处 "early days"【已核实】 |
| Amex | ACE | 业内首个 **Agent Purchase Protection**，覆盖注册 agent 出错导致的持卡人损失【已核实】 |
| PayPal | Agentic Commerce Services + Store Sync | 2025-10-28 发布（Wix/Cymbio/Commerce/Shopware 合作，Perplexity 为发现端）；2026-01-08 支持 Microsoft Copilot Checkout；2026-04-29 BigCommerce 集成 Store Sync【已核实】 |
| Stripe | Agentic Commerce Suite | 2025-12-10 发布：AI-ready 商品 feed、托管 ACP 商品端点、多 agent 分发、Radar 风控、SPT；客户含 Coach、Kate Spade、URBN、Revolve、Etsy、WooCommerce、BigCommerce、Squarespace、Wix；**不单独收 ACP 费用，按标准费率（美国 2.9%+$0.30）**；2026 Sessions 再发 Link Wallets、Machine Payments Protocol、稳定币栈【已核实】 |

### 1.7 中国标准进展

中国信通院 AIIA 端侧智能工作组 **2026-05 启动《智能体支付协议技术规范》**编制（委托授权、商业交互、支付结算、服务安全、生态协同），2026-07 再启《端侧智能 可信智能体支付技术要求》，点名银联、支付宝、微信支付及 Visa/Mastercard/Amex/OpenAI 方案并存、痛点是"信任模型与授权表达碎片化、厂商绑定"；2026-06-09《2026 智能体十大关键词》将"智能体支付协议"列入，定义为解决"主体资格受限、责任归属模糊、动态条款适配不足"【已核实，信通院征集通知/移动支付网】。**判断：国内尚无强制国标，2026–2027 是规范窗口期。**

---

## 2. 平台与商家接入

### 2.1 海外

- **Shopify（最激进）**：2025-05 Catalog 早期访问（Perplexity 首用）→ 2025-12 Storefront MCP → **2026-10-14 向外部 AI agent 开放 10 亿+ 商品**，推出基于 MCP 的 **Shop MCP**，开发者**无需与 Shopify 单独签约**即可搜索、加购、下单；用户在 Shop 账号预设预算上限与配送偏好，付款仍需确认金额与支付方式（Shop Pay）。2026-10-28 Fall '26 Edition 进一步把 checkout 对 agent 开放，所有 Liquid/Hydrogen 店面与结账页部署 WebMCP 工具。**商家始终是 merchant of record**。2026-09 与 Meta 合作给 Muse 供商品能力【已核实】。
- **Etsy**：ACP/Instant Checkout 首发商家，UCP 共创方【已核实】。
- **Walmart**：UCP 共创方。关键数据：**聊天内成交转化率约为跳转 Walmart 自有平台的 1/3**（Berkeley CMR 2026-11）——"发现留 AI、交易回商家"的量化依据【已核实】。
- **Amazon**：2025-04 上线 **Buy for Me**（Amazon 的 agent 代用户在第三方网站下单，用户不离开 Amazon App）；同时封堵外部 agent，2026-01 Forbes 批其"Agents for me but not for thee"。**Amazon v. Perplexity 案**：一审判 Comet 规避反爬"strong evidence"违反 CFAA 并下禁令，**2026-08-04 第九巡回法院撤销禁令**，认定"是用户访问了 Amazon 的计算机，而非 Perplexity"（No. 26-1444）【已核实】。**但 ToS/合同违约之诉未被该判决覆盖**【推断】。
- **Instacart**：2025-12-07 与 OpenAI 合作，首个在 ChatGPT 内完成结账的生鲜 App；2026-03 后转入 ChatGPT Apps 内以商家自有环境运行【已核实】。
- **Meta**：Muse 个人 agent 2026-09 上线，22 天美国 500 万下载，购物是第一用例；近 1/3 消费者表示不信任该平台【已核实，Bain 2026-11】。

### 2.2 国内（2025–2026 公开动作）

| 主体 | 动作 | 时间 | 要点 |
|---|---|---|---|
| 阿里 | **千问 App 与淘宝全面互通** | 2026-05-11 | 接入淘宝天猫 40 亿+ 商品库，覆盖发现/比较/下单/售后全链路；淘宝 App 内上线"千问 AI 购物助手"，含 AI 试穿、AI 算优惠、AI 低价帮抢【已核实】 |
| 京东 | **AI Agent + A2A 多端** | 2025-09 起 | A2A 接入华为小艺、OPPO 小布、荣耀 YOYO；2026-07-15 与腾讯元宝打通小程序生态；2026-06-08 为微信 AI 生态首批内测；2026-11-20 接入华为星芒 OSTA；京东 AI 购月活环比 +229.7%（浙江消保委 2026-11 引述）【已核实】 |
| 字节 | **豆包购物灰度** | 2026-11-24 | 入口置侧边栏、加载抖音商城商品流，查看完整价格/库存/下单需关联抖音账号；交易、支付、售后全在抖音体系内【已核实，21 世纪经济报道】 |
| 腾讯 | **微信开放 AI 生态接入** | 2026-06-08 | 开发者在小程序后台主动授权接入微信 AI；京东、美团首批内测；元宝+京东走"对话→商品卡→小程序下单"【已核实】 |
| 小红书 | 蜜薯 Agent | 2026-11 | 借 Rokid AI 眼镜进入线下场景，愿景"Personal OS"【已核实】 |
| 支付宝 | **AI 付（Agent Pay/Machine Pay/Skill Pay/Vibe Pay/Token Pay）** | 2026 全年 | 官网称 agent 支付 **3 亿+ 笔、1 亿+ 用户**、12 个商业场景（高德、大麦、蜜雪冰城、联华、美宜佳、淘宝闪购等）；提供沙箱与 `npx @alipay/agent-payment` 一键接入；能力含智能体身份认证、用户授权、支付意图校验、可信存证、权责判定、意图安全检测、多因子核身【已核实，[aipay.alipay.com](https://aipay.alipay.com/)】 |

**国内共性**：所有大厂都选「AI 只做意图翻译与商品卡，交易闭环留在自有 App/小程序」，不做 chat 内直接扣款——豆包购物明确"只做翻译、不当主人"。**这与海外 in-chat checkout 退潮是同一结构**【推断，有事实支撑】。

---

## 3. 代理支付与授权

### 3.1 授权模型（四层）

1. **网络层 token**：Visa/Mastercard 要求 agent 用 scoped token，且**禁止复用商家已有 card-on-file**；单次/限商户/限额/限时是通行设计，商户 PCI 范围不变。
2. **意图凭证层**：AP2 的 Intent/Cart/Payment Mandate（VC 签名）；Mastercard **Verifiable Intent**（2026-03 开源）把"用户身份+指令原文+交易结果"做成防篡改记录，选择性披露给商户/发卡行/争议处理方。
3. **协议层 token**：ACP 的 **SPT**——agent 平台向支付服务商 `delegate_payment` 申请，携带 merchant_id、最大金额、过期时间、单次标记，商户只能按边界扣款；2026-04-17 版本补齐 3DS2 委派认证。
4. **平台层授权**：支付宝 Agent Pay 支持"按场景、金额、商户、任务、有效期"五维边界，高风险/高金额触发指纹、人脸、密码多因子核身。

### 3.2 责任、风控与售后

- **商家仍是 merchant of record**（Stripe/UCP/Shopify 一致）：履约、退款、售后走原平台。
- **agent 平台责任**：Amex ACE 的 Agent Purchase Protection 首次明确"agent 出错"可赔付；支付宝提供"基于授权记录、交易日志、风控的责任判定"。
- **佣金与退款联动**：淘宝联盟规则——确认收货前全额退款不结算，部分退款按未退款金额结算，确认收货后维权成功按最终成交额重算并返还多扣佣金；次月 15 日前维权成功系统自动返佣【已核实】。**返利收入必须预留退款准备金**【推断】。
- **风控**：Stripe Radar 用 SPT 携带风险信号；意图偏移检测（支付决策显著偏离用户指令/授权范围时拦截或二次确认）；Web Bot Auth（IETF 2025-10 成立工作组，Cloudflare/Google/AWS/Akamai/Vercel 支持）区分合规 agent 与恶意爬虫。

### 3.3 用户信任：行业天花板

| 来源 | 时间/样本 | 关键数字 |
|---|---|---|
| Bain Consumer Lab | 2026-11，全球 | **55%** 使用 AI 的购物者不完全信任 AI 完成购买；自主 agent 购买占全球电商交易 **0.4%**、金额 **0.2%**；AI referral 占零售商流量 **<1%**；1P 助手信任 21% vs 3P AI 12%；**30%** 用户用 AI 后可选零售商变少 |
| Product.ai | 2026-04 | 仅 **14%** 信任 AI 无人验证执行购买；**42%** 拒绝 >$25 的 AI 交易 |
| Wildfire Systems | 2026-10，n=1007 美国 | 71% 用过 AI chatbot；56% 用于比价、44% 找优惠；**仅 5%** 信任 AI 平台处理支付，41% 不信任任何支付方式 |
| Checkout.com | 2026-06，n=12,005 六市场 | **13%** 已用 AI agent 完成 ≥10% 网购；**24%** 永不愿委托 |
| Sopra Steria | 2026-06，n=8,400 欧洲 | **41%** 对任何单一主体都不信任；银行最受信任 |
| Adobe Analytics | 2026-03 | AI 流量转化率比非 AI **高 42%**（2025-03 为低 38%）；停留 +48%、浏览页 +13% |

**解读**：**"帮用户找"的转化已在改善，"帮用户买"的信任远未建立。** 这直接决定短期不做代下单。

### 3.4 「agent 代下单」的法律风险

- **中国**：智能体不具民事法律主体资格，其自主决策"既不属于民事代理，也不属于民事委托"；学界主张按"人类意志影响程度"分层认定效力，并权衡保护善意相对人还是用户（《光明日报》2026-08-02，赵精武）【已核实】。实务风险：越权/错误/重复下单、优惠错用的损失分配无明确规则【推断】。
- **美国**：CFAA 路径在 Amazon v. Perplexity 被第九巡回否定（2026-08-04），但平台仍可依 ToS 主张违约与禁令；绕过验证码、伪装身份是最高危行为【推断】。
- **结论**：代下单的法律安全性取决于**平台是否书面授权**（支付宝 Agent Pay 签约、淘宝开放平台能力），而非"用户口头同意"。

---

## 4. 商业模式与 UE 测算

### 4.1 CPS 佣金：国内平台公开规则

| 平台 | 佣金率 | 技术服务费/抽成 | 结算周期 | 追踪期 |
|---|---|---|---|---|
| 淘宝联盟 | 商家按类目设置；**类目最低佣金率 0.5%–2.5%**（2026 新类目公告）；业内估算均值 **3%–4%**【待验证】 | **扣 10% 技术服务费**（高级账户）；佣金 =（实付金额−运费）×佣金比例×（1−10%） | **每月 20 日结算上月确认收货订单** | 点击后 **15 天** |
| 京东联盟 | 常见 **1%–10%**，数码 3C 约 3%–8%【二手来源，待验证】 | 以平台统计与《佣金规则》为准 | 每月 20 日结算上月 | 首购用户 **90 天**复购跟踪 |
| 抖音精选联盟 | **2026-04-01 起最低挂链佣金统一提至 5%**（黄金/二奢/二手 3C 等 1%） | 技术服务费按推广者评级 **A/B+/B=10%、C=20%、D=40%** | 确认收货 **15 天后** | — |
| 多多进宝 | 食品 3%–10%、日用 5%–15%、服饰 10%–20%、数码 0.5%–3%【第三方整理，待验证】 | 团长分层 70%/80%/100% | — | — |

**行业规模**：淘宝联盟年佣金约 500 亿元量级、联盟 CPS 总盘约 1000 亿、直播 CPS 约 5000 亿【自媒体测算，待验证】；值得买披露的综合佣金率从 2015 年 **3.1%** 降至 2018 年 **2.1%**（阿里约 3.2%–4.1%、京东约 1.5%–1.9%）【已核实，招股书/研报】。**含义：take rate 薄（3%–5%）+ 账期 30–60 天，必须靠高复购与低获客成本，不能靠单次比价。**

### 4.2 其他收入线

- **会员订阅**：淘宝 88VIP **6400 万**（2026-06 阿里财报口径，88 元/年）；京东 PLUS **约 4000 万**（2026-08，标价 299 元/年、渠道低至 99 元）；山姆中国付费会员 1070 万、会员费年收入近 30 亿元【媒体引述财报，口径待核】。会员是"确定性身份价值"，与"心理价位/降价提醒"天然匹配。
- **广告**：ChatGPT 2026-02 上线广告后 WAU 从 9 亿增至 12 亿、广告年化收入 **10 亿美元**（Bain）；Google 在 AI Mode 推 Direct Offers（品牌折扣广告 pilot）【已核实】。
- **数据/能力输出**：值得买「海纳 MCP Server」2026H1 输出 **22.4 亿次**（环比 +474%），接入 **40+** 大模型/agent/终端（Kimi、智谱清言、豆包、讯飞星火、夸克、Soul；理想、联想、华为、vivo、荣耀），入驻腾讯元器/阿里百炼/火山引擎/华为云；AI 相关收入 **0.69 亿元**（2026H1）【已核实】。**这是"消费数据 MCP 服务商"最可对标的路径。**

### 4.3 国内导购返利生态对照

| 玩家 | 模式 | 规模/财务 |
|---|---|---|
| 什么值得买（300785） | 内容社区+导购佣金+广告+品牌运营服务 | 2026H1 收入 6.19 亿元（+6.4%）；GMV 61.8 亿（−29.7%）；月活 3828 万；注册用户 3270 万；下单渗透率 12.92%；信息推广 1.19 亿、效果营销 1.20 亿、运营服务 3.77 亿（+136.6%）；毛利率 43.6%【已核实】 |
| 返利网（返利科技 600228） | 返利导购，2024 起转海外 | 2025 年营收 8.44 亿元（2024 4.12 亿、2023 1.91 亿）；2025 前三季度 3.15 亿（+63.7%）但归母净利 −4478 万、经营现金流 −1.00 亿；海外导购覆盖 100+ 国家【已核实】 |
| 花生日记/高佣联盟/蜜源 | 代理+返利+社交裂变分层 | 淘宝联盟 2025 年度榜单中**返利派占获奖者约 90%、纯导购仅约 10%**；蜜源、花生日记为代理+返利 Top2【已核实，行业解读】 |

**结论**：国内纯"内容导购"已被"返利"压制（用户对省钱的敏感度远高于决策质量）。我们的主张应是**"省时间+不漏券+守心理价位"**，而非"返利最高"（红海、毛利被用户返点吃掉）。

### 4.4 UE 测算模板

```
月度毛利 = MAU × 人均月下单频次 × AOV × 有效佣金率 × (1−平台技术服务费率) × (1−退款/无效折损率)
          + 付费会员数 × 会员月均价 × 会员毛利率 + 广告/品牌合作月收入
          − 算力成本(LLM+抓取+存储) − 数据/接口成本 − 人力

ARPU(月毛利) = 第一项 / MAU
CAC 回收周期(月) = CAC / ARPU(月毛利)
LTV = ARPU(月毛利) × 平均留存月数        健康线：LTV/CAC ≥ 3
```

| 参数 | 参考区间 | 依据 |
|---|---|---|
| AOV | 综合电商 100–300 元；3C 家电 1000–5000 元 | 【推断，需自测】 |
| 有效佣金率 | 综合 3%–5%；3C 1%–3% | 淘宝联盟均值估算 3.5%【待验证】；值得买历史 2.1%–3.1%【已核实】 |
| 平台技术服务费率 | 淘宝 10%；抖音 10%–40% | 已核实 |
| 退款/无效折损 | 10%–25% | 【推断】 |
| 点击→下单转化 | 2%–5% | 通用电商漏斗【推断】 |
| AI 流量相对转化 | 比非 AI 高 42%（2026-03） | Adobe【已核实】 |
| 结算账期 | 30–60 天 | 已核实 |
| 单次深度比价算力成本 | 0.05–0.5 元/次 | 多轮 LLM+多源抓取【推断，需实测】 |
| 会员定价锚点 | 88 元/年（88VIP）、299 元/年（PLUS） | 已核实 |

**示例（纯示意）**：MAU 10 万 × 月下单 1.2 次 × AOV 200 元 × 佣金 3.5% × 0.9 × 0.85 ≈ **6.4 万元/月**毛利；若 CAC 30 元、月留存 60%（LTV≈3.2 元/用户）→ **LTV/CAC≈0.1，纯 CPS 早期完全不成立**。这解释了值得买为何把重心转向 B 端运营服务（2026H1 占 61%）与品牌广告。

---

## 5. 合规与信任

**价格与优惠展示**：《明码标价和禁止价格欺诈规定》（2022-07-01）第 16 条——比价须真实准确，未标明被比较价格详细信息的，被比较价不得高于同场所前七日内最低成交价；与厂商建议零售价比较须明确标示。第 17 条——不得在折价前临时显著提价作为基准。第 19 条——禁止虚假折价、低价诱骗高价结算、弱化不利价格条件【已核实】。**直接约束**："原价 ¥599，到手价 ¥399"必须能证明 ¥599 真实可查；"到手价"是我们计算的预估（含券/满减/返利），须标注**计算口径、数据时间、可能变动**，不能表述为商家承诺价【推断】。

**广告与佣金披露**：《广告法》第九条禁止"国家级/最高级/最佳"等绝对化用语，**"全网最低价"是高频处罚点**——2026-07 有案例：商家称系平台 AI 自动生成仍被认定违法（罚款 20 万–100 万元）【已核实】。《互联网广告管理办法》（2023-05-01）第九条：互联网广告须具可识别性，竞价排名须显著标"广告"，**通过测评/种草推销并附购物链接须显著标"广告"**【已核实】。**要求：带返佣链接的商品必须标"广告/含推广佣金"，且排序不能以佣金为唯一权重**（否则构成竞价排名）【推断，合规必要】。

**个人信息与授权**：PIPL 第 13 条（合同必需 vs 同意）、第 24 条（自动化决策须提供非个性化选项或便捷拒绝）、第 29 条（敏感信息单独同意）；GB/T 35273 附录 9.2 要求不得基于行为/特征在**交易价格等交易条件**上实行不合理差别待遇（反大数据杀熟），个性化推荐须提供按销量/价格排序的非个性化选项、一键关闭、参数调整、画像重置【已核实】。**"心理价位"是用户主动输入的强授权数据可放心用；"按用户消费能力调整报价/排序"是红线。**

**平台 ToS（原文已核实，最重要）**：
- **《淘宝网法律声明》（2026-10-07 生效）**：未经淘宝及其关联公司**事先、明确的书面许可并完成必要的安全、合规评估**，**任何第三方智能体或自动化程序不得访问、调用或操作淘宝产品和服务**，明确列举"登录与管理、优惠领取与使用、商品信息搜索/浏览/获取、下单、支付、评价、售后与维权"；不得隐匿或伪装身份，触发验证码/人机识别须如实响应，不得绕过；违者技术限制并追偿【已核实，[原文](https://terms.alicdn.com/legal-agreement/terms/suit_bu1_taobao/suit_bu1_taobao201811121436_80276.html)】。
- **《淘宝闪购法律声明》（2026-10-15 生效）**：同样条款【已核实】。
- **《京东用户服务协议》**：禁止用机器人/蜘蛛/爬虫等非认可方式访问登录、领券、抽奖、领京豆、购买商品；违规订单可取消、不发货、无赔付【已核实】。
- **《抖音用户服务协议》**：禁止使用未经授权的插件、外挂、系统或第三方工具干扰服务【已核实】。
- **结论：浏览器自动化/模拟点击/逆向接口在国内主流电商是明确违约，且平台已针对 AI agent 专门加条款。必须走官方开放平台/联盟 API 或签书面合作。**

**AI 生成内容标识**：《人工智能生成合成内容标识办法》（网信办+工信部+公安部+广电总局，**2025-09-01 施行**）要求显式标识（可见提示）+隐式标识（元数据）；考虑到成本，文本隐式标识与多媒体水印不作强制【已核实】。AI 生成的推荐理由、比价总结、优惠解读、商品图都应带标识。

**消费者保护**：中消协 2026-08-25 提示通用生成式 AI 内容"一般不能直接视为平台或商家的正式承诺"，应明确参考属性；但**经营者部署的 AI 客服参与商品介绍、费用说明、活动解释、售后处理的，属于经营服务环节**【已核实】。浙江消保委 2026-11-06 指出 AI 客服三大问题：转人工不畅、**AI 明确承诺后经营者以"AI 不代表公司立场"拒绝履约**、生成内容失准，SAC/TC563 已启动 AI 电商国家标准编制【已核实】。**意味着：我们 AI 输出的错误价格若致损，"AI 说的"不能免责**【推断】。

---

## 6. 对本项目的启示

### 6.1 短期商业模式：先 CPS，后会员，广告补充（0–18 个月）

1. **主线 CPS**：走淘宝联盟（淘宝客 API `taobao.tbk.*`，个人实名可申请、免费、有日调用额度）、京东联盟（`jd.union.open.goods.query`，个人实名即可，返回券后价+佣金）、多多进宝、抖音精选联盟（需百应媒体备案）。**这是唯一无需商家 BD、无需平台书面授权即可合规拿商品+价格+优惠的路径**（淘宝客 API 本身即官方授权通道）【已核实】。
2. **会员做第二曲线**：定价锚点 88–199 元/年，卖"降价提醒+心理价位托管+全网券聚合+无广告/优先算力"。理由：CPS take rate 仅 3%–5% 且账期 30–60 天，纯 CPS 早期 LTV/CAC 极可能 <1；会员是**预付现金流+高毛利**，可对冲账期与退款准备金。
3. **广告克制**：品牌合作/导购广告可做，但必须显著标"广告"，**排序不能按佣金竞价**。
4. **不做**：返利返点模式（红海、毛利被返点吃掉、需垫资）。

### 6.2 代理下单：分三阶段，短期明确不做

| 阶段 | 做什么 | 依据 |
|---|---|---|
| 现在–12 个月 | **只做"决策辅助+跳转"**：输出方案、到手价、历史价、券，用户点击跳平台自有链路下单 | 平台 ToS 明确禁止未授权 agent 操作；信任仅 5%–14%；OpenAI Instant Checkout 2026-03 下线 |
| 12–24 个月 | **做"订单草稿/半自动"**：生成购物车链接、官方联盟转链领券、下单前用户逐一确认；接入支付宝 Agent Pay 做**用户主动授权的小额支付**（仅限自营商品/会员费） | 支付宝 Agent Pay 已规模化（3 亿笔/1 亿用户），有授权边界与权责判定；ACP SPT、AP2 Mandate 可复用 |
| 24 个月+ | **视平台开放进度接"代下单"**：优先接已签约开放协议（淘宝开放平台未来 agent 能力、Shopify Shop MCP 类通道），**永远保留人工确认节点** | 行业共识是 merchant 保持 MoR、用户保留最终确认；Bain 显示自主购买渗透率 <1% |

### 6.3 合规红线清单（10 条，建议写进 PRD）

1. **不用爬虫/无头浏览器/模拟点击**访问淘宝、京东、抖音、拼多多、小红书、微信；一律走官方开放平台/联盟 API 或书面合作。
2. **不生成"全网最低价/史上最低/第一"等绝对化用语**（AI 文案须过敏感词过滤，含平台自动生成内容）。
3. **比价必须能证明基准价真实**；"到手价"标注为**预估值+计算口径+数据时间+仅供参考**。
4. **带返佣链接的商品显著标"广告/含推广佣金"**；排序规则对用户可解释、不以佣金为唯一权重。
5. **AI 生成的推荐理由/图文带 AI 生成标识**（2025-09-01 起强制）。
6. **个性化推荐提供非个性化排序开关+一键关闭+画像重置**（PIPL 24 条、GB/T 35273 9.2）。
7. **禁止基于消费能力/画像做差别定价或差别优惠展示**（反大数据杀熟）。
8. **明示数据用途与保存期限**；只采集必要数据（心理价位、降价订阅可留；通讯录/位置不申请）。
9. **退款/退货导致的佣金扣回要计提准备金**；对用户"已省金额"以实际结算为准，不做确定性承诺。
10. **AI 客服保留转人工通道**；不得以"AI 不代表公司立场"拒绝履约。

### 6.4 需要提前谈的合作方（按优先级）

1. **阿里妈妈/淘宝联盟**：媒体备案+淘宝客 API 权限（国内商品数据与券的命脉）。
2. **京东联盟**：媒体账号+`jd.union.open.goods.query` 权限。
3. **多多进宝 / 抖音精选联盟（百应）**：覆盖低价与内容电商盘。
4. **支付宝 AI 付**：Agent Pay 签约（会员扣费、小额授权支付首选，有沙箱与一键接入 Skill）。
5. **微信开放平台**：小程序+微信 AI 生态（2026-06-08 开放）——"AI 入口+小程序下单"最贴合国内习惯。
6. **值得买（海纳 MCP）**：内容/数据互补，也可作"消费数据 MCP 服务商"参照与渠道。
7. **品牌方直连**（美妆、家电、3C）：绕开联盟拿更高佣金+品牌广告预算，是提升 take rate 的关键。
8. **中国信通院 AIIA / SAC/TC563**：参与智能体支付协议与 AI 电商国标编制（窗口期 2026–2027）。

### 6.5 技术路线

- **对内**：官方 API 优先+缓存与低频轮询（避免风控）；价格监控走"用户订阅+平台官方降价 API/消息"，不做高频全量抓取。
- **对外**：把"商品-券-历史价-心理价位"能力封装为 **MCP Server**（对标值得买海纳），向 Kimi、豆包、元宝、夸克、智能终端输出——比 C 端买量更便宜的获客方式，也是 B 端收入来源。
- **支付**：不自建支付；会员费走支付宝/微信标准订阅；未来 agent 支付走支付宝 Agent Pay 或 Stripe SPT（若出海）。
- **协议**：优先支持 **UCP**（商品发现+结账，海外覆盖最广）与 **AP2 兼容授权凭证**；ACP 保留历史兼容；x402 仅用于 API 微支付。

---

## 7. 参考来源

**协议与标准**
1. [ACP 官方文档](https://www.agenticcommerce.dev/docs) — ACP 定义：agent 渲染 checkout，商家保留后端与支付处理。
2. [ACP Changelog](https://www.agenticcommerce.dev/docs/changelog) — 2025-09-29 至 2026-04-17 版本演进与 breaking changes。
3. [Google Cloud Blog：AP2 发布](https://cloud.google.com/blog/products/ai-machine-learning/announcing-agents-to-payments-ap2-protocol) — 2025-09、60+ 共建方、A2A/MCP 扩展、支付方式无关。
4. [W3C AP2 Intro](https://www.w3.org/2025/Talks/ap2-intro-wpsig-20251113.pdf) — Mandates 与可验证凭证、非否认性。
5. [SEJ：Google 发布 UCP 与 AI Mode 结账](https://www.searchenginejournal.com/google-announces-ai-mode-checkout-protocol-business-agent/564764/) — 2026-01-11 NRF 发布、共创与背书方、Business Agent、Direct Offers。
6. [Google 开发者：UCP Native Checkout API](https://developers.google.com/merchant/ucp/implementation/2026-04-08/native-checkout-api) — UCP 结账接口与 Google Pay tokenization。
7. [Google I/O 2026 UCP 更新](https://blog.google/intl/de-de/produkte/google-fuer-unternehmen/shopping-updates-google-marketing-live/) — Universal Cart + AP2 + UCP 三件套。
8. [Open Source For You：x402 Foundation 启动](https://www.opensourceforu.com/2026/07/linux-foundation-operationalises-x402-foundation-for-automated-machine-payments/) — 2026-07-14、40 家成员名单。
9. [Coinpaprika：x402 7500 万笔仅结算 2400 万美元](https://coinpaprika.com/zh/news/card-giants-back-x402-75-million-ai-payments/) — x402 真实体量与刷量争议。
10. [Linux Foundation：A2A 一周年](https://www.linuxfoundation.org/press/a2a-protocol-surpasses-150-organizations-lands-in-major-cloud-platforms-and-sees-enterprise-production-use-in-first-year) — 150+ 组织、生产部署。
11. [Forkast：OpenAI 下线 Instant Checkout 分析](https://forkast.news/openai-built-in-chat-checkout-for-ai-commerce-five-months-later-it-walked-away/) — 2026-03-04 下线、ACP 转 ChatGPT Apps 管道、信任与法律约束。
12. [PYMNTS：OpenAI 转向商品发现](https://www.pymnts.com/dashboard-post/artificial-intelligence-2/2026/openai-and-google-refine-early-ai-commerce-strategies/) — CNBC 2026-03-20 报道转述。
13. [Stactize：Stripe ACP 与 SPT 指南](https://stactize.com/stripe-acp-guide/) — ACP 版本、SPT 机制、Agentic Commerce Suite、无单独 ACP 费用。
14. [DC360：Stripe 通过 Affirm/Klarna 扩展 SPT](https://www.digitalcommerce360.com/2026/03/04/stripe-affirm-klarna-agentic-commerce/) — SPT 是权限原语而非计费产品。
15. [Mastercard 商户 Agentic Commerce 指南 L1](https://developer.mastercard.com/merchant-cloud/documentation/tutorials-and-guides/agentic-commerce-guide/21/index.md) — Agentic Token、Web Bot Auth/RFC 9421、Verifiable Intent、各网络时间线。
16. [Visa Trusted Agent Protocol 文档](https://developer.visa.com/capabilities/trusted-agent-protocol/docs) — TAP 规则书、密码学标准。
17. [Visa 欧洲：30+ 银行完成真实 agent 交易](https://www.visaeurope.ch/de_CH/uber-visa/newsroom/press-releases.3457336.html) — 2026-07-02。
18. [PayPal：Agentic Commerce Services](https://newsroom.paypal-corp.com/2025-10-28-PayPal-Launches-Agentic-Commerce-Services-to-Power-AI-Driven-Shopping) — 2025-10-28、合作方与 Perplexity 发现端。
19. [PayPal × Microsoft Copilot Checkout](https://s205.q4cdn.com/875401827/files/doc_news/PayPal-Powers-Microsofts-Launch-of-Copilot-Checkout-2026.pdf) — 2026-01-08。
20. [Mastercard × OpenAI 战略合作](https://thepaypers.com/payments/news/mastercard-partners-with-openai-on-agent-pay-and-ai-transformation) — 2026-10-29 Q3 财报，含 Agent Pay，CEO 称 "early days"。
21. [Mastercard：代理代币如何推动 agentic commerce](https://www.mastercard.com/hk/zh/news-and-trends/stories/2025/agentic-commerce-momentum.html) — Agentic Tokens 机制与美卡全量时间点。
22. [信通院 AIIA：征集《智能体支付协议技术规范》](http://mp.weixin.qq.com/s?__biz=Mzg3ODU5NDI0MQ==&mid=2247502216&idx=1&sn=1862e4bfee3070975baf4c51e53af77d) — 2026-05，五维规范框架。
23. [信通院 AIIA：《端侧智能 可信智能体支付技术要求》](http://mp.weixin.qq.com/s?__biz=MzU0MTEwNjg1OA==&mid=2247518421&idx=1&sn=1b166a0efffbe996d0666437d9bc2f73) — 2026-07，八大能力域与国内外方案点名。
24. [移动支付网：信通院《2026 智能体十大关键词》](https://www.mpaypass.com.cn/news/202606/18175220.html) — 2026-06-09。

**平台与商家接入**
25. [阿里巴巴：千问 App 与淘宝全面互通](https://www.alibabagroup.com/document-1991231293551017984) — 2026-05-11，40 亿商品库、全链路闭环。
26. [新华网：阿里打通 AI 购物全链路](https://www.news.cn/tech/20260511/b94c26581d9c41ea8c3fd3b383ab2939/c.html) — 同日官方口径。
27. [Shopify：Migrate from Storefront MCP](https://shopify.dev/docs/apps/build/storefront-mcp.md) — catalog/cart 工具弃用，迁至 Shop MCP 与 UCP MCP。
28. [Digital Today：Shopify 开放 10 亿+商品给外部 agent](https://www.digitaltoday.co.kr/cn/view/114600/shopify-opens-1-billion-product-catalog-to-external-ai-agents) — 2026-10-14，Shop MCP、无需单独签约、用户预设预算。
29. [Forkast：Shopify 向 agent 开放 checkout](https://forkast.news/shopify-opens-the-checkout-it-called-human-only/) — 2026-10-14/28，Fall '26 Edition、WebMCP、MoR 不变。
30. [OpenAI：Instacart 合作](https://openai.com/index/instacart-partnership/) — 2025-12-07，首个在 ChatGPT 内结账的 App。
31. [Forbes：Amazon Buy for Me 与 agentic hypocrisy](https://www.forbes.com/sites/johnkoetsier/2026/01/07/amazon-agentic-hypocrisy-agents-for-me-but-not-for-thee/) — 2026-01-07。
32. [Lexology：第九巡回撤销 Perplexity 禁令](https://www.lexology.com/library/detail.aspx?g=c6116f9e-9956-4dd8-9bc2-d8c6d45b7f57) — 2026-08-04，No. 26-1444。
33. [新京报：京东小程序全面接入腾讯元宝](https://m.bjnews.com.cn/detail/1784105550129861.html) — 2026-07-15，A2A 接入多终端。
34. [搜狐：微信开放 AI 生态接入](https://biznews.sohu.com/a/1034423782_115362) — 2026-06-08，小程序后台授权、京东/美团首批内测。
35. [21 财经：豆包侧边栏放进购物入口](https://m.21jingji.com/article/20261125/herald/b89bc0a5c337ee9419fd37b223d32e60.html) — 2026-11-24，跳转抖音商城、AI 只做"翻译"。
36. [36 氪：小红书入场 Personal Agent](https://www.36kr.com/p/4056220397491079) — 2026-11-05，蜜薯与 Rokid 眼镜。
37. [阿里千问×淘宝：AI 购物助手功能清单](https://finance.people.com.cn/BIG5/n1/2026/0511/c1004-40717594.html) — AI 试穿、AI 算优惠、AI 低价帮抢。
38. [Alipay AI 付官网](https://aipay.alipay.com/) — Agent Pay 等五类产品、3 亿笔/1 亿用户、授权边界与权责判定、沙箱与 Skill 接入。

**商业模式与 UE**
39. [支付宝 AI 付：自动下单不等于自动扣款](https://aipay.alipay.com/article/17) — 2026-08，agent 只提交意图、服务端须重新定价。
40. [支付宝 AI 付：Machine Pay 支付 API](https://aipay.alipay.com/article/4557) — 2026-10，按量付费、不适用场景。
41. [淘宝客订单结算规则全解析](https://jianghu.taobao.com/detail/47301_94727794) — 2026-10，佣金公式（扣 10%）、确认收货结算、退款返佣、15 天追踪。
42. [淘宝联盟新手入门](https://jianghu.taobao.com/detail/47301_54688162) — 2025-11，每月 20 日结算上月确认收货订单。
43. [大淘客帮助中心：佣金结算与提现](https://www.dataoke.com/bzzx/detail/54) — 淘宝联盟结算口径、10% 技术服务费、代扣税。
44. [淘宝联盟新增类目公告](https://www.taokeshow.com/72325.html) — 2026-03，新类目最低佣金率 0.5%/1.5%/2.5%。
45. [京东联盟推广服务协议](https://union.jd.com/searchResultDetail?articleId=57253) — 服务费比例、以平台数据为准、退款可扣回。
46. [京东联盟佣金规则](https://union.jd.com/searchResultDetail?articleId=57254) — 2026-01-25 生效，每月 20 日结算、90 天复购跟踪。
47. [抖音电商：精选联盟推广费/服务费结算规则](https://school.jinritemai.com/doudian/wap/articlev0/112620) — 技术服务费 10%/20%/40%、确认收货+15 天结算。
48. [抖音电商：结算规则修订公示](https://school.jinritemai.com/doudian/wap/articlev0/aJoPPkXtaG25) — 2026-08-05 生效，佣金门槛 1% 类目。
49. [亿邦动力：抖音精选联盟最低佣金提至 5%](https://www.ebrun.com/20260403/651614.shtml) — 2026-04-01/04-15 分批执行。
50. [新浪财经：佣金结构拆解](https://k.sina.cn/article_1735937570_67784e2200101r5i2.html) — 2026-09，护肤/女装佣金区间。
51. [中金：值得买 2026 半年报点评](http://vip.stock.finance.sina.com.cn/q/go.php/vReport_Show/kind/lastest/rptid/841478016213/index.phtml) — 收入 6.19 亿、GMV 61.8 亿、运营服务占 60.9%。
52. [华创：值得买 2026 半年报点评](https://stock.finance.sina.com.cn/stock/view/paper.php?symbol=sh000001&reportid=842715766389) — 分业务收入、月活 3828 万、海纳 MCP 22.4 亿次。
53. [新华财经：值得买海纳 MCP 接入 40+ 大模型](https://finance.sina.com.cn/jjxw/2026-06-12/doc-iniceimi3374118.shtml) — 2026-06-12，合作方名单。
54. [值得买招股书：佣金收入确认方法](https://disc.static.szse.cn/disc/disk03/finalpage/2025-04-29/a48c54d1-a85a-4373-8c76-504efaee64fa.PDF) — 联盟后台对账、订单折损率估计。
55. [研报：值得买历史佣金率](https://www.sgpjbg.com/labelsyh/shimeshidianshangdaogouyongjin/1/7601443.html) — 综合佣金率 3.1%→2.1%、阿里/京东分平台、联盟抽 10%-20%。
56. [返利科技：2025 三季报问询函回复](https://render.alipay.com/p/yuyan/180020010001268694/news.html?newsId=281238788) — 前三季度收入 3.15 亿、亏损 4478 万、海外 100+ 国家。
57. [返利科技详式权益变动报告书](https://www.9fzt.com/detail/sh_600228_9_cb4cd24cac56a45df901a819324c2f0c.html) — 2023/2024/2025 营收 1.91/4.12/8.44 亿元。
58. [淘宝联盟 2025 年度榜单解读](http://mp.weixin.qq.com/s?__biz=MjM5ODI3NzAyOA==&mid=2650302432&idx=1&sn=74875eb042586b2af9ebec7c51ada285) — 返利派占获奖者约 90%、纯导购约 10%。
59. [中国 CPS 行业底层数据盘点](http://mp.weixin.qq.com/s?__biz=MjM5ODI3NzAyOA==&mid=2650302349&idx=1&sn=a757b90dde91c43f14e1be71c9d7949e) — 淘宝联盟佣金约 500 亿、均值 3%-4%（自媒体测算，待验证）。
60. [消费会员体系数据](https://news.softunis.com/73085.html) — 2026-09，88VIP 6400 万、PLUS 约 4000 万、山姆 1070 万。
61. [Bain：Agentic Commerce in Retail 现实核查](https://www.bain.com/insights/reality-check-agentic-commerce-in-retail-interactive/) — 2026-11-20，0.4%/0.2%、55% 不信任、1P 21% vs 3P 12%、ChatGPT 广告 10 亿美元年化。
62. [MediaPost：Wildfire 2026 消费者报告](https://www.mediapost.com/publications/article/418955/consumers-embrace-agentic-commerce-for-smaller-pur.html) — 2026-10，n=1007，5% 信任 AI 支付。
63. [Checkout.com《Agentic Commerce 2026》摘要](https://www.adin.ai/marketing-radar/reports/library/agentic-commerce-2026-the-state-of-consumer-demand-and-merchant-readiness/) — 2026-06，n=12,005，13% 用 agent 完成 ≥10% 网购。
64. [Sopra Steria：欧洲 agentic commerce 研究](https://www.eqs-news.com/de/news/corporate/agentic-ai-could-assist-e310-billion-worth-of-european-e-commerce-transactions-within-ten-years-sopra-steria-study-finds/d2e654b6-2159-459f-b319-82b7e52aaf70) — 2026-06，n=8400，41% 不信任任何主体。
65. [Cloudflight：OpenAI 结账失败与 AI-ready 商品数据](https://www.cloudflight.io/en/blog/openai-checkout/) — Adobe 数据：AI 流量转化 +42%、停留 +48%。
66. [Berkeley CMR：发现层与交易层应分离](https://cmr.berkeley.edu/2026/11/the-discovery-to-transaction-layer-what-retailers-must-protect-in-ai-commerce/) — Walmart 聊天内转化约为跳转自有平台的 1/3。

**合规与法律**
67. [《互联网广告管理办法》](https://www.gov.cn/gongbao/2023/issue%5f10506/202306/content_6885261.html) — 第 9 条广告可识别性、第 25 条罚则。
68. [《明码标价和禁止价格欺诈规定》](https://www.gov.cn/gongbao/content/2022/content_5699926.htm) — 第 16/17/19 条比价与原价规则。
69. [《明码标价规定》解读（Lexology）](https://www.lexology.com/library/document.ashx?g=46927e1e-1206-4a2d-b8a3-79cfafc19130) — 划线价/原价违法案例（罚款 50 万）。
70. [行政处罚：抖音"全网最低价"绝对化用语](https://www.mingguang.gov.cn/public/161054399/1112999570.html) — 2026-07，称 AI 自动生成仍被罚。
71. [2026 广告法绝对化用语风险解析](https://info.imlaw.cn/laws/80367.html) — 禁词清单与 20 万-100 万罚款区间。
72. [《淘宝网法律声明》（2026-10-07 生效）](https://terms.alicdn.com/legal-agreement/terms/suit_bu1_taobao/suit_bu1_taobao201811121436_80276.html) — 未书面许可，第三方智能体不得访问/调用/操作淘宝服务。
73. [《淘宝闪购法律声明》（2026-10-15 生效）](https://terms.alicdn.com/legal-agreement/terms/c_platform_service_agreement/20261008175730962/20261008175730962.html) — 同条款。
74. [《京东用户服务协议》](https://in.m.jd.com/help/app/register_info.html) — 禁止爬虫/机器人访问、领券、购买。
75. [京东《违规订单处理规则》](https://help.jd.com/user/notice/detail-657bf0c2e4b092fb71dedf3e.html) — 违规订单可取消、不发货、无赔付。
76. [《抖音用户服务协议》](https://renzheng.douyin.com/support/mobile/content/123619) — 禁止未授权第三方工具。
77. [《人工智能生成合成内容标识办法》答记者问](https://www.cac.gov.cn/2025-03/14/c_1743654685896173.htm) — 2025-09-01 施行、显式+隐式标识。
78. [中消协：人工智能服务非万能](https://www.cca.org.cn/single/11179/69937.html) — 2026-08-25，通用 AI 内容不能视为经营者承诺。
79. [浙江消保委：AI 电商合规治理](https://www.zj315.org/News/ArticleDetail.aspx?iIY2ISQvqOAGHDySMLO5fQ==) — 2026-11-09，AI 客服三问题、不得以"不代表公司立场"拒履约、国标编制。
80. [《网络交易监督管理办法》（2025-03-18 修正）](https://www.shdf.gov.cn/xxgk/zcfg/bmgz/202604/t20260427_987064.html) — 网络交易经营者定义与平台义务。
81. [光明日报/求是网：智能体自主决策错误的责任边界](https://www.qstheory.cn/20260802/def7aa2911684b3e9a17773e541d348b/c.html) — 2026-08-02，智能体行为"既非民事代理也非民事委托"。
82. [GB/T 35273 网上购物自动化决策要求](https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=9679A3BF5D736D7FC92FD8157AAAAC82) — 9.2 反价格歧视、个性化推荐开关、画像重置。
83. [淘宝开放平台 API 三套体系区分](https://segmentfault.com/a/1190000048364662) — 2026-10，淘宝客 API 个人可申请、免费，适合导购/AI 购物助手。
84. [淘宝 TOP API 收费分层（2026 版）](https://developer.aliyun.com/article/1752243) — 淘宝客 API 免费、日限 10 万-100 万次，成交后阿里妈妈扣佣金。
85. [京东联盟 API vs 宙斯 JOS 选型](https://developer.aliyun.com/article/1765849) — 2026-09，`jd.union.open.goods.query` 个人实名即可、含佣金与券后价。
