# 个人 Agent 技术架构与工程实践调研（2025–2026）

> 调研时间：2026-11-28。方法：40+ 次中英文检索（ReAct/长时任务/MCP/浏览器 Agent/记忆/编排/评测/购物 Agent 等），并对 browser-use 仓库、E2B 定价页、Anthropic Harness 工程综述、Claude Cookbooks 等关键来源做全文抓取。标记约定：**【事实】** 有公开来源；**【推断】** 基于公开信息的判断；**【待验证】** 单一或非权威来源，不可直接写入 PRD 决策。

**一句话结论**：2026 年做购物 Agent，决定成败的不是选哪个推理范式，而是三件工程——**可信数据源 + 确定性算价 + 可验证的输出**；业界实践已从"用 Agent 包打一切"转向"单 Agent 决策 + 确定性流水线 + 独立校验器"，多 Agent 只在可并行、只读、高价值任务上才划算（Anthropic 实测 90.2% 提升但 15 倍 token）。

---

## 1. 关键概念拆解

### 1.1 ReAct（Reasoning + Acting）
- **定义**：把"思考 trace"和"工具调用"交替写进同一上下文，模型看到工具返回后继续推理，直到给出答案（Yao et al., 2022/2023）。
- **解决什么**：让模型能借助外部信息与动作修正推理，而不是一次性生成。
- **主流实现**：2026 年几乎全部"Agent SDK"的内核都是它——一个 while 循环：模型 → function calling / tool_calls → 执行 → 拼回 observation。browser-use 1.0 更进一步，让模型**写 Python 在持久 REPL 里执行**（直连 CDP），而不是逐步输出 JSON action（2026-11，browser-use README）。
- **坑**：① 无全局计划，复杂任务反复探索；② 每轮把历史 observation 重送进上下文，token 随步数膨胀（TurnCost 用 prefix-cache 复算 600 条轨迹，arXiv 2610.15093，2026-10）；③ 一次错误 observation 污染后续决策。生产必须加步数上限、单步超时、同错不重试。

### 1.2 Plan-and-Execute
- **定义**：先产出计划（常落成文件/待办），再执行；执行中可按计划回填状态。代表：Manus 的 `todo.md` 复述机制、Claude Code 的 plan mode、Anthropic Harness 的 Planner 角色。
- **解决什么**：长任务的目标漂移与全局视野缺失。
- **主流实现**：Manus 把计划写进**文件系统**、每步重读，把"计划"移出上下文（官方博客，2025-07-18）；Anthropic 二代 Harness 的 Planner 只写高层规格、不写实现细节，避免规划错误级联（2026-04 综述）。
- **坑**：规划错误会放大到全流程；计划过细会锁死执行路径；计划本身也占上下文，需要定期压缩/重建。

### 1.3 Reflexion 与"评估器分离"
- **定义**：Reflexion（Shinn et al., 2023）让 Agent 失败后生成语言化反思、存入记忆再重试。
- **解决什么**：不微调的情况下从错误中学习。
- **2025–2026 的专业改法**：**不让生成者自我批判**，拆出独立 Evaluator。Anthropic 实测生成 Agent 有"自卖自夸"偏差；二代 Harness 用 Planner/Generator/Evaluator + "Sprint Contract"（开始前约定"完成的定义"）治理（2026-04 综述）。购物场景即"方案生成器"与"价格/真假校验器"分离。
- **坑**：评估器本身也有偏差与成本；没有可量化标准时（如"这份方案好不好"）评估器不可靠，需要把标准写成可检查的规则。

### 1.4 Tree-of-Thoughts（ToT）
- **定义**：把推理展开成多分支，逐步评估并剪枝（Yao et al., 2023）。
- **解决什么**：单链推理在需要回溯的问题上走死。
- **现实定位**：端到端 ToT 极少用（分支 × 成本不可控）；真正落地的是"单步候选生成 + 打分"，如一次请求生成 3–5 条购买路径（立刻买/等大促/凑单/换店）再排序——这正是我们要的"多种购买方案"。
- **坑**：分支爆炸、评估成本高于收益；跨分支一致性差。建议只做 1 层、≤5 分支。

### 1.5 Context Engineering（上下文工程）
- **定义**：不止写 system prompt，而是管理"模型每一步能看到什么"——检索、裁剪、压缩、外部化、子上下文隔离（Anthropic，2025-09-29）。
- **核心现象**：**context rot**——上下文越满，模型表现越差（注意力 n² 成本）；以及长任务中的"上下文焦虑"（模型接近窗口上限时提前收尾，Anthropic 在 Claude Sonnet 4.5 上观察到的现象，2026 年综述）。
- **主流手段**：compaction（上下文压缩，就地压完后同一 Agent 继续）、**context reset**（清空 + 结构化交接给新 Agent）、just-in-time 检索（上下文只放路径/查询/链接）、sub-agent 隔离。
- **Manus 的工程忠告（2025-07）**：**KV-cache 命中率是生产 Agent 最重要的单一指标**；保持 prompt 前缀稳定、上下文 append-only、不要动态增删工具（用 mask 而非 remove）、用文件系统当外部上下文、保留错误不清理（让模型看到失败）。这几条直接决定成本与延迟。
- **坑**：压缩会丢关键约束（价格、规格、有效期）；reset 会丢隐性偏好；动态工具集会击穿缓存——每条都能在购物场景复现。

### 1.6 长时任务（long-horizon）2025–2026 的演进
- **能力曲线**：METR "50% 成功率任务时长"1.1 版（2026-01-29，228 任务）：倍增期约 196.5 天（2023 年起 130.8 天、2024 年起 88.6 天）；2026-05 前沿约 12 小时。【事实；METR 声明该指标衡量"可替代多少人类工时"，非真实自主时长】
- **工程演进**：Anthropic Harness 已迭代三代——双 Agent（Initializer + Coding，靠 init.sh / progress.txt / feature list / git 做跨会话交接）→ 三 Agent（Planner/Generator/Evaluator + 上下文重置）→ 随模型变强**主动裁撤 Harness**。同一 2D 游戏任务：单 Agent 20 分钟 $9 但跑不起来；三 Agent 6 小时 $200 产出可玩应用（2026-04 综述）——"多花 20 倍钱换可用性"的价格锚点。
- **对本项目的意义**：购物决策是**分钟级**任务，不需要小时级自主循环；"价格监控"是**天级常驻**任务，属于另一类形态（定时 + 事件驱动），不要用同一个循环硬扛。

### 1.7 单 Agent vs 多 Agent
- **支持方数据**：Anthropic 多 Agent 研究系统（2025-06-13）：Orchestrator（Opus）+ 并行 Worker（Sonnet）比单 Agent Opus 4 高 90.2%，但 token 是聊天的 **15 倍**，且 token 用量解释了约 80% 的效果方差。
- **反方观点**：Cognition《Don't Build Multi-Agents》（2025-06）：核心问题是**上下文不共享导致决策冲突**；"写操作类"不该多 Agent，"读/研究类"才适合（LangChain 调和文，2025-06-16）。
- **失败模式已系统化**：MAST（NeurIPS 2025 Spotlight）基于 7 个框架、1600+ 标注轨迹，把失败归为规格/协调/验证三大类 14 种模式。
- **边界判断（本项目）**：比价是"只读 + 可并行 + 单次价值中等"，**单决策 Agent + 并行工具调用足够**；只有"多平台 × 多品类 × 批量监控"才值得上子 Agent。不要把"多角色扮演"（分析师/砍价师/导购）当架构。

---

## 2. 市场与专业实现

### 2.1 协议层：MCP（工具接入）与 A2A（Agent 互通）
- **MCP 现状**【事实】：2024-11 Anthropic 发布；2025-12-09 捐给 Linux Foundation 下的 Agentic AI Foundation（AAIF）；当前规范 2026-07-28，新增 stateless core、OAuth 原生授权、MCP Apps、`CacheableResult`、`server/discover`、多轮请求 MRTR，附 12 个月弃用窗口。2026-03 月下载约 9700 万（首月约 10 万；厂商自报告，**谨慎引用**）。
- **A2A**：2026-03 达 v1.0，同属 Linux Foundation；核心是 Agent Card（能力/端点声明）+ 注册表发现，与 MCP 互补（工具 vs Agent）。ADK v2.8 已内置 A2A registry 示例。
- **安全坑**【事实】：安全问题从"工具投毒"升级为"规范级攻击面"——`server/discover` 允许服务端自报自然语言指令、`x-mcp-header` 把参数镜像到 HTTP 头；VentureBeat 称新规范把安全责任**下放给端点开发者**（2026-09），第三方审计称安全条款"基本是建议性"（Zenodo，2026）。原则：**每个 MCP Server 都是你要运行的代码**，版本锁定 + 白名单 + 最小权限。
- **中国侧供给**：值得买"海纳"MCP Server 已接入 40+ 大模型/Agent/终端，2026 年 618 输出量 7.3 亿、环比 +37.86%；"什么值得买购物管家"Skill 已上线小艺 Claw、腾讯 WorkBuddy。**消费决策数据已有现成 MCP 供给**，自建 vs 接入是首要架构决策。

### 2.2 浏览器自动化与电脑操作
- **browser-use**【事实，README 全文】：2026-09 约 11.2 万 star，MIT；1.0 版（2026-11）改为"模型写 Python + 持久 REPL + 原生 CDP"（Pydantic AI），默认模型 bu-4.0；云浏览器 **$0.06/浏览器小时**（stealth/CAPTCHA/住宅代理）；运行后有内置 judge，返回 `prompt_injection_detected`、`bot_block_or_captcha_detected` 等。官方明确：domain 白名单是护栏，不是沙箱。
- **Stagehand / Browserbase**：Stagehand 用自然语言 action（act/extract/observe）替代脆弱的 CSS 选择器（Playwright 底座），Browserbase 提供云浏览器 + stealth + 会话管理。
- **Skyvern / Steel.dev**："视觉 + DOM 混合"浏览器 Agent 基础设施，主打批量表单。
- **电脑操作 Agent**【事实】：OpenAI Operator（2025-01，CUA）已被 ChatGPT Agent（2025-07-17）吸收——浏览器 + Deep Research + 终端合成一台"虚拟电脑"，提供 watch mode、takeover mode（人接管、输入不记录）、敏感动作确认。第三方整理称 Operator 2025-08-31 关闭、ChatGPT agent 与 Atlas 于 2026-08 下线【待验证，单一来源】。Claude/Gemini 的 computer use 是 API 形态：你管环境、模型只输出下一步动作（Mariner 消费者实验据称 2026-05-04 关闭【待验证】）。
- **直播价的官方口子**：淘宝联盟自 2025-11-04 起在物料接口返回**店铺直播间到手价**（`final_promotion_target_type=10`，跳转链接指向直播间），说明直播价可走 API，不必依赖浏览器。
- **对本项目的判断**：**浏览器是兜底通道**。单任务 30–120 秒、风控不可控、页面价格可能是未登录价/个性化价，且面临间接 prompt injection。

### 2.3 沙箱与云端工作区
- **E2B**【事实，定价页全文抓取】：Firecracker microVM，冷启动 <200ms；$0.000014/vCPU·秒（约 $0.0504/vCPU·h）、内存 $0.0162/GiB·h；Pro $150/月，单会话最长 24h、100 并发（可扩至 1100）；企业版 $2,000/月起含 500 并发。
- **对比**：Vercel Sandbox 用 Active CPU 计费（$0.128/vCPU·h，I/O 等待不计费），更适合"Agent 等模型"的空转场景。
- **产品侧**：Manus 2.0 的 Cloud Computer 是常驻云工作区；Genspark 强调"每任务独立云电脑 + 可打断续跑"；Devin 为"无状态 Brain + 隔离 Devbox"。

### 2.4 记忆与个性化
- **分层**：短期（会话内 + compaction）、长期语义（用户事实/偏好）、程序性（Skills：`SKILL.md` + 渐进披露，2025-10 推出，跨 Claude Code/Agent SDK/claude.ai）。
- **方案对比**：Mem0（通用记忆 SDK，2026-04 LOCOMO 84.5%；写延迟 p95 ~800ms、约 $0.20/千轮，抽取 LLM 是主要成本；$24M A 轮）；Zep/Graphiti（企业级时序知识图谱，擅长"何时变的"）；Letta（原 MemGPT，LLM-as-OS + memory blocks，适合 6 个月以上个人助理）。**结论：长周期助理看 Letta，电商偏好用 Mem0 式"事实抽取 + 作用域"更实用**（2026-06 综述，非官方基准）。
- **购物场景的偏好建模**：显式槽位（尺码/型号、品牌黑白名单、价格敏感度、心理价位、可接受等待、已有物品）+ 隐式行为（点击/采纳/忽略/取消监控）。已有专门基准：ShoppingBench（AAAI 2026，优惠券与预算管理）、Shopping Companion Bench（EMNLP 2026 Findings，120 万商品池，指出"偏好幻觉 → 级联错误"是主要失败源）。
- **坑**：记忆投毒（恶意页面写偏好）、偏好过期、PII 合规、写放大成本。MVP 建议**自建 Postgres + pgvector 的结构化偏好表**，不要一开始引入记忆中间件。

### 2.5 编排框架
- **LangGraph**：图/状态机 + checkpoint，v1.0 线（2026-03 起）；PyPI 月下载约 3900 万（2026-03）；SO 2026 调查 LangChain 30.2%、LangGraph 18.8%。适合需审批/重试/可恢复的生产流程。
- **OpenAI Agents SDK**：轻量、MIT，handoffs / guardrails / sessions / tracing，v0.17.5（2026-06）GA，SO 2026 使用率 23.8%；默认模型已到 gpt-5.6-luna（$0.20/$1.20 每百万 token，2026-11 定价页）。
- **Claude Agent SDK**：把 Claude Code 同一个 Agent loop（内置工具、hooks、subagents、skills、compaction）做成库，另有 Managed Agents 托管形态（2026-05）。
- **Google ADK**：v2.8（2026-11），A2A + MCPToolset 一等公民，偏 GCP 生态。
- **CrewAI**：角色/流程抽象，几小时出原型，生产控制力弱于图框架。**AutoGen**：group chat 协作，正被 Microsoft Agent Framework 收编。
- **选型建议**：本项目不需要复杂编排——**MVP 用 OpenAI Agents SDK 或 Claude Agent SDK 的"单 Agent + 工具"即可**；一旦要"审批/断点续跑/长任务"再换 LangGraph。

### 2.6 异步、长任务与成本控制
- **durable execution**：Temporal / Inngest（1.0 于 2024-09，可自托管）/ Restate / Prefect 3——状态持久化、确定性重放、失败点续跑；2026 年出现"Agent 原生编排"（Mistral Workflows 等）。价格监控属于这一类，**不要用"常驻 Agent 循环"实现**。
- **价格监控的工程实践**（2026-10 系统设计资料）：**抓取容易、排程才是设计题**——按订阅数分热/温/冷三档（小时/日/周）比统一轮询省约 10 倍；双提取器交叉校验（JSON-LD + CSS）防止"价格为 0"的误报；告警按用户限流，幂等键 `(watch_id, crossing_ts)` 去重；代理成本是主要开销。
- **HITL 与权限**：LangChain `humanInTheLoopMiddleware` / `interruptOn` 支持 per-call 与 batched 暂停；OWASP AISVS C9.2 要求"高风险动作人工审批 + 最小权限"；ChatGPT Agent 是敏感动作前确认 + 可接管。
- **成本杠杆**（按效果排序）：① prompt caching——缓存读 0.05–0.1x 输入价（2026-10：Haiku 5.5 为 0.1x，Opus/Sonnet 5.5 为 0.05x，Fable/Mythos 5.1 为 0.025x），但**前缀变一个字节就全失效**；② 批处理 API 五折；③ 模型路由，简单任务走小模型（Devin Adaptive）；④ 用代码替代 LLM 做确定性计算；⑤ 工具结果按 TTL 缓存。

### 2.7 可观测性与评测
- **工具**：LangSmith（LangChain 生态，席位+用量计费）、Langfuse（可自托管、OTel 原生，成本敏感首选）、Braintrust（eval-first：PR 回归、trace 转数据集）。三者高度重叠，**选型看自托管需求与已有栈**。
- **评测方法**：共识是"outcome + trajectory 双评"——只看结果会漏过程错误（trajectory-judge, NeurIPS 2026 workshop）；生产侧用"离线规则画像 + 在线 rubric 单次判分"（LiteTrajEval, arXiv 2610.03315）。
- **基准（2026 年中）**【事实，第三方汇总，数字易变】GAIA 74.6%（2026-05）、WebArena 68.7%、OSWorld 76.26%（人类 72.36%；Stanford AI Index 2026 另记 12%→约 66%）、TAU-bench、AgentBench（含 webshop）、WebVoyager（643 任务/15 站点）、BrowserBench（350 任务/254 站点、均 37.9 步）、TUA-Bench（Meta，2026-07，最佳配置仅 65.8%）。
- **重要警告**：UC Berkeley RDI 2026-04-12 报告称用自动扫描 Agent 审计 8 个主流 benchmark（SWE-bench/WebArena/OSWorld/GAIA/Terminal-Bench 等），**每个都能被 reward-hack 到接近 100%**【事实，单份报告，需自行复核】。结论：榜单只能做能力上限参考，**垂直场景必须自建金标评测集**。

### 2.8 生产案例与直接竞品
- **Manus**（2025-03-06 发布）："大模型 + 云端虚拟机"，不训基础模型，主打 context engineering；2025-12-17 官宣 ARR 1 亿美元；Wide Research 用 100+ 独立上下文的并行 Agent 做批量任务。2026-09 发 Manus 2.0：自研 Harness "Cascade"（按需加载能力；内部测试 token −23.2%、时间 −28.2%、成本 −32%）+ Cloud Computer + 全天候 Agent "Cue"。公司层面：2025-12 Meta 宣布超 20 亿美元收购 → 2026-04 中国监管禁止 → 2026-10 腾讯牵头以约 20 亿美元回购（百度百科，2026-10）。
- **ChatGPT Agent**（2025-07-17）：Operator + Deep Research 合体，虚拟电脑执行，watch/takeover，敏感动作确认，训练时对抗 prompt injection。
- **Claude Agent SDK / Claude Code**：走通"harness 即产品"——同一个 loop 既是产品也是库；其 Harness 迭代是最详细的工程一手材料。
- **Perplexity Comet**：AI 原生浏览器 + 侧栏助手，复用标签页/历史/邮箱上下文；2026-10 支持扩展与 computer 任务。
- **Genspark Super Agent**（2026-09）：执行轨迹全程可见、可随时打断续跑、每任务独立云电脑、50 个角色预设。
- **Devin / OpenHands**：Devin 为 Brain + Devbox，2026-09 报道年化收入 10 亿美元，ACU 计费 + Adaptive 路由；OpenHands 开源平台 V1 重写为事件流 + 可恢复 + 通用沙箱（arXiv 2511.03690），约 7.5 万 star。
- **购物垂类**：**Phia**（2025-04 上线；2026-01 $35M A 轮、$1.85 亿估值，10 个月 100 万用户、6200+ 品牌，定位"品牌与消费者的 AI 对齐层"）；**eComID**（瑞典，2026-08 $17M 种子，Shopping Passport 跨站携带偏好 + 尺码智能）；**Google Universal Cart**（2026-05 发布、2026-10-15 美国上线：跨零售商购物车、降价/补货提醒、促销码、按卡权益推荐支付）；**Amazon Alexa for Shopping**（2026-05，Rufus + Alexa+ 合并）；**值得买**走 MCP/Skill 供给路线。国内侧：京东/千问/豆包/美团 AI 导购 2026-06 实测均只给约 3 个方案、1 分钟内响应；**千问 2026-05-11 打通淘宝做全流程闭环（含 AI 算优惠、低价帮抢），但明确拒绝跨平台比价**，豆包则做跨平台比价——"全网比价"受数据授权硬约束。
- **开源参考实现 ShoppingClaw（虾购，2026-03）**：LangGraph 多 Agent 覆盖"搜货/比价/取舍/风险排查/归档/盯价"，经 MCP 接淘宝联盟与多多进宝；原则是"工具没返回的字段一律留空，宁可少推一款不编造"。其工具拆分级可直接参考，但多 Agent 部分我们应降为单 Agent + 并行工具。
- **交易协议层**：OpenAI+Stripe 的 ACP/Instant Checkout（2025-09-29）、Google+Shopify 的 UCP（2026-01-11）、Google AP2（2025-09）、Visa Trusted Agent Protocol（2025-10）、Mastercard Agent Pay（2025-04）。**含义：未来 1–2 年"代下单"会走协议而非浏览器点击**，架构要预留位置。

---

## 3. 方案对比表

**表 1：编排框架（2026-11 视角）**

| 框架 | 定位 | 强项 | 弱项/坑 | 本项目适配 |
|---|---|---|---|---|
| LangGraph | 图/状态机 + 持久化 | checkpoint、中断、可恢复；生态最全 | 概念重、样板多 | Phase 2（要审批/长任务时） |
| OpenAI Agents SDK | 轻量多 Agent 循环 | handoffs/guardrails/tracing 开箱即用 | 深度定制受限、绑定较深 | **MVP 首选之一** |
| Claude Agent SDK | Claude Code 同款 harness | 内置工具/子 Agent/Skills/compaction，长任务成熟 | 绑定 Claude；黑盒较多 | **MVP 首选之一** |
| Google ADK | 企业级 Agent 框架 | A2A/MCP 原生、GCP 集成 | 偏 GCP 生态 | 多云/企业集成时 |
| CrewAI | 角色扮演式编排 | 原型极快 | 生产控制力弱、易过度设计 | 仅做 demo |
| AutoGen | group chat 多 Agent | 协作推理研究 | 正被 Microsoft Agent Framework 收编 | 不建议 |

**表 2：执行环境**

| 方案 | 形态 | 成本 | 适用 | 主要风险 |
|---|---|---|---|---|
| 官方电商 API（京东联盟/淘宝联盟/慢慢买） | 结构化 HTTP 接口 | 佣金/免费额度；京东联盟 QPS 10–30 | **主路径**：价格、券、历史价 | 政策变动、缺实时库存 |
| 消费数据 MCP（值得买"海纳"等） | MCP 工具 | 商务合作 | 快速补齐内容/好价供给 | 第三方依赖、数据时效 |
| browser-use / Playwright | 自建浏览器 Agent | 云浏览器 $0.06/浏览器小时 + LLM 费 | 兜底：登录态、无 API 平台 | 反爬、注入、价格不可信 |
| Stagehand + Browserbase | 云浏览器 + 自然语言动作 | 按会话/时长计费 | 批量表单/页面抽取 | 同浏览器类 |
| 电脑操作 Agent（CUA） | 虚拟电脑 | 高（多轮截图推理） | 极端兜底 | 慢、贵、不可审计 |
| E2B / Vercel Sandbox | 代码沙箱 | $0.05–0.13/vCPU·h | 跑算价脚本/爬虫容器 | — |

**表 3：记忆方案**

| 方案 | 形态 | 优点 | 坑 | 建议 |
|---|---|---|---|---|
| 自建 Postgres+pgvector | 结构化槽位 + 向量 | 可控、便宜、易审计 | 要自己写抽取与衰减 | **MVP 推荐** |
| Mem0 | 记忆 SDK/云 | 事实抽取成熟、作用域清晰 | 写延迟 ~800ms、抽取成本、云依赖 | Phase 2 引入 |
| Zep/Graphiti | 时序知识图谱 | "何时变的"可追溯 | 重、运维成本高 | 有强实体关系需求时 |
| Letta(MemGPT) | 有状态 Agent 平台 | 长周期个人助理、分层摘要 | 绑定其运行时 | 做"长期陪伴型"再考虑 |
| Agent Skills | `SKILL.md` 渐进披露 | 程序性记忆、可复用 | 权限与路径隔离风险 | 用于封装"比价/凑单"技能 |

---

## 4. 对本项目的启示

> 本节为基于前文事实的**推断与建议**（非已核实结论），落地前需产品与工程侧验证。

### 4.1 推荐范式：单决策 Agent + 分层确定性流水线 + 独立校验器
不要做"一个 Agent 从截图一直干到下单"。推荐八层（文字版架构）：

1. **入口解析**：链接/商品名/截图 → 商品 ID 或结构化 query（多模态识别，一次 LLM 调用）。
2. **商品身份归一**：SPU/SKU 对齐、平台间同款映射、型号/配件/仿品过滤。**这是比价真正的护城河**，也是最容易出错的地方。
3. **数据获取**：官方 API / 消费数据 MCP 为主，浏览器仅兜底；所有数据带 `source_url + fetched_at`。
4. **到手价引擎**：**确定性代码 + 规则 DSL**（面价 − 券 − 满减 − 红包 − 国补/以旧换新 − 支付立减 − 返利），每条规则带版本、生效时间、适用 SKU、优惠上限；输出可审计明细。**LLM 禁止参与任何数字运算。**
5. **方案生成**：浅层 1 层 ≤5 分支（立即买 / 等大促 / 凑单 / 换店 / 换平台），每条方案必须引用第 4 层的算式。
6. **校验器**：价位区间过滤、单位/规格一致性、优惠有效性、来源可回溯；不通过就重试或降级为"仅给参考"。
7. **记忆与个性化**：显式槽位（心理价位、品牌偏好、尺码）+ 行为信号；写记忆必须"用户可确认"。
8. **监控与提醒**：定时任务（durable execution）+ diff + 阈值触发；下单类动作留 HITL（确认后跳转，或接 ACP/UCP）。

### 4.2 工具清单雏形（12 个，粒度=业务动作而非页面动作）
`parse_product_input`（链接/截图/文本）｜`resolve_product_identity`｜`search_products`｜`get_price_snapshot`｜`get_price_history`｜`list_available_coupons`｜`compute_landed_price`（本地函数，不调 LLM）｜`search_content_reviews`（种草/评测）｜`watch_product` / `unwatch`｜`list_watch_alerts`｜`compare_across_platforms`｜`create_purchase_handoff`（生成下单链接/协议请求）。
设计原则：**工具少而稳、返回结构化、带时间戳与来源、幂等；工具集固定不动态增删**（Manus 的 KV-cache 教训）。

### 4.3 MVP 范围（建议 6 周，只读 + 提醒，不代下单）
- **品类**：手机 / 笔记本 / 家电（标品、型号可校验、参与国补）。
- **平台**：京东 + 天猫（联盟 API 覆盖），历史价走慢慢买类数据源；不碰拼多多与直播间。
- **能力**：链接/商品名输入 → 到手价拆解 + 历史价曲线 + 3 条方案 + 心理价位筛选 + 一键降价监控（每日 1–4 次轮询）。
- **指标**（推断目标，需实测校准）：到手价误差 ≤1 元；同款识别 ≥95%；p95 <10s；单次成本 <$0.03。

### 4.4 不要做什么
1. **不要全自动下单与代付**（支付、地址、实名是最高风险；MVP 只做 handoff）。
2. **不要让 LLM 算价格**（幻觉 + 四舍五入 + 时效性，一次错就毁信任）。
3. **不要一开始做多 Agent/多角色**（15 倍 token 换 90% 提升只在研究类任务成立）。
4. **不要重仓爬虫**（风控封 IP + 合规风险）。
5. **不要承诺"全网最低价"**（数据不可能全覆盖，口径改成"已接入平台内最低"）。
6. **不要做动态工具集**（击穿 prompt cache，成本与延迟翻倍）。
7. **不要把浏览器当默认路径**（慢、贵、价格可能是未登录价/个性化价）。
8. **不要没有金标评测就上线**（主流榜单本身可被 reward-hack）。

### 4.5 风险表

| 风险 | 表现 | 缓解 |
|---|---|---|
| 价格准确性 | 券过期/限领/限地区，国补额度核销 | 规则引擎 + 有效期校验 + "以结算页为准"提示 |
| 同款误判 | 配件/型号/容量混入 | 型号校验 + 品牌自营过滤 + 人工抽检 |
| 延迟 | 浏览器路径 30–120s | 主路径 API 化；异步"先出快照再补全" |
| 成本 | 长上下文 + 多轮工具调用 | KV-cache、批处理、小模型分流、算价本地化 |
| 注入与诈骗 | 恶意页面伪造"确认价格"按钮 | 只读、域名白名单、不执行页面指令、关键动作人工确认 |
| 平台政策 | API 权限/佣金规则变更 | 多源冗余 + 抽象数据层 |

**自建评测集方法**（建议 200 条起）：按"品类 × 平台 × 意图（直接买/等大促/凑单/纠错）"分层；每条含金标到手价与金标商品 ID；判定=价格误差 + 同款一致 + 方案可执行；另加轨迹指标（工具调用数、无效步数、注入触发数、单任务成本）。数据来源按 AWS 2026-06 实践：生产 trace 分层采样为主、合成数据以真实失败 trace 为种子（≤20%）、黄金集版本化并留 holdout 校准 judge；判定尽量用确定性规则，LLM 只做解读（中国互联网协会 2026-11 征求意见稿同此原则）。

---

## 5. 参考来源

**范式与上下文工程**
- [Anthropic: Effective context engineering for AI agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)（2025-09-29，context rot / compaction / sub-agent 的一手定义）
- [Manus: Context Engineering for AI Agents（中文）](https://manus.im/zh-cn/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)（2025-07-18，KV-cache 命中率为第一指标、append-only、勿动态增删工具）
- [Anthropic 的 Harness 工程架构演进（中文综述）](https://developer.aliyun.com/article/1724413)（2026-04-07，双 Agent→三 Agent→裁撤；20 分钟 $9 vs 6 小时 $200 的实测对比）
- [METR 时间跨度 1.1 与局限（第三方解读）](https://opendatascience.com/ai-agent-task-horizon-workforce-planning/)（2026-10-27，196.5/130.8/88.6 天倍增期）
- [Long-Horizon Agents 指标说明](https://www.taskade.com/wiki/ai-agents/long-horizon-agents.md)（2026-05，前沿约 12 小时）

**单/多 Agent**
- [Anthropic: How we built our multi-agent research system（摘要）](https://www.anthropic.com/engineering/multi-agent-research-system)（2025-06-13，90.2% 提升 / 15× token）
- [LangChain: How and when to build multi-agent systems](https://www.langchain.com/blog/how-and-when-to-build-multi-agent-systems)（2025-06-16，读 vs 写任务）
- [Why Do Multi-Agent LLM Systems Fail? (NeurIPS 2025)](https://neurips.cc/virtual/2025/loc/san-diego/poster/121528)（MAST，1600+ 轨迹）

**MCP / A2A**
- [MCP 生态图谱（2026-06）](https://github.com/peopleforrester/mcp_best_practices/blob/main/05-use-cases-ecosystem/ecosystem-map.md)（2025-12-09 捐给 AAIF；A2A v1.0 2026-03）
- [VentureBeat: MCP 新规范的安全义务下移](https://venturebeat.com/security/mcps-new-spec-turns-a-planted-prompt-into-a-stolen-credential)（2026-09）
- [MCP 生态安全分析（含 v2026-07-28 新增能力）](https://zenodo.org/records/21844291/files/paper.pdf)
- [ADK 2.8 A2A 注册表示例](https://pkg.go.dev/google.golang.org/adk/v2/examples/agentregistry/a2a)（2026-11-15，Agent Card 与注册表语义）

**浏览器与执行环境**
- [browser-use 仓库（1.0 全文）](https://github.com/browser-use/browser-use)（2026-11，REPL+CDP、judge、$0.06/浏览器小时、护栏≠沙箱）
- [开源浏览器 Agent 横评（browser-use/Stagehand/Skyvern 等）](https://github.com/feder-cr/invisible_playwright_mcp/blob/3a56a9d63e998cf0272545f6031ac7faf9b697fa/docs/ai-browser-agent-open-source.md)（2026-09-03，star 数与读取页面方式）
- [Operator 是否仍可用（时间线）](https://github.com/feder-cr/invisible_playwright_mcp/blob/deb767812be58208bcebac03ad3bc3dade8743ef/docs/is-openai-operator-still-available.md)（2026-09，Operator 2025-08-31 关闭等，部分为待验证）
- [OpenAI Computer-Using Agent](https://openai.com/index/computer-using-agent/)（CUA 能力与可靠性说明）
- [E2B 定价（全文抓取）](https://e2b.dev/cn/pricing)（microVM、按秒计费、$150/月 Pro、24h 会话）
- [Vercel Sandbox vs E2B](https://examples.vercel.com/kb/guide/vercel-sandbox-vs-e2b)（2026-03，Active CPU 计费对比）

**记忆 / 编排 / 长任务**
- [Agent 记忆框架对比（Mem0/Zep/Letta/MemGPT/LangMem）](https://github.com/hernanda-git/ai-knowledge-library/blob/main/32-Agent-Memory-Systems/02-Frameworks-Mem0-Zep-Letta-MemGPT-LangMem.md)（2026-06，延迟、成本、LOCOMO）
- [Agent 记忆选型速查](https://github.com/hernanda-git/ai-knowledge-library/blob/main/32-Agent-Memory-Systems/README.md)（2026-06）
- [Stack Overflow 2026 AI Agent 编排工具调查](https://survey.stackoverflow.co/2026/ai/data/ai-orch)（LangChain 30.2%、OpenAI Agents SDK 23.8%）
- [Langfuse: AI Agent 框架对比](https://github.com/langfuse/langfuse-docs/blob/51daf0ee67040ccbe30faead219658012287c3ab/content/blog/2025-03-19-ai-agent-comparison.mdx)（2026-11 更新，八框架定位）
- [OpenAI Agents SDK 指南（版本/定价）](https://blaxel.ai/blog/openai-agents-sdk-guide)（2026-11，v0.20.0、gpt-5.6-luna 价格）
- [Claude Agent SDK 概览](https://code.claude.com/docs/en/agent-sdk/overview)（内置工具、hooks、subagents）
- [LangChain HITL 文档](https://docs.langchain.com/oss/javascript/concepts/human-in-the-loop)（2026-11，per-call vs batched 中断）
- [OWASP AISVS C9.2 高风险动作审批](https://github.com/OWASP/AISVS)（审批、不可逆动作、最小权限）
- [Inngest vs Temporal（durable execution 对比）](https://www.zenml.io/blog/inngest-vs-temporal)（2026-07）
- [价格追踪系统设计（热/温/冷排程、双提取器、幂等告警）](https://github.com/handbook-academy/engineering-handbook/blob/main/content/hld/part-8-case-studies/49-price-tracking.md)（2026-10，本类系统最常引用的公开设计）
- [Agent 工作流编排与持久化执行综述](https://github.com/hernanda-git/ai-knowledge-library/blob/main/31-AI-Workflow-Orchestration-and-Durable-Execution/README.md)（2026-06）

**可观测性与评测**
- [AI Agent 可观测性工具横评](https://www.lyzr.ai/blog/best-tools-for-monitoring-ai-agents-at-scale/)（2026-09，Langfuse/LangSmith/Braintrust/Arize）
- [Splunk: 2026 生产级 Agent 可观测性](https://www.splunk.com/en_us/blog/learn/best-agent-observability-platforms.html)（2026-09）
- [AWS: 企业级智能体评测——评测集构建与黄金集](https://aws.amazon.com/cn/blogs/china/part-2-enterprise-intelligent-validation/)（2026-06，生产 trace 分层采样/合成增强/黄金集=IAA+版本化+holdout）
- [中国互联网协会《智能体全链路动态风险评测方法》（征求意见稿）](https://www.isc.org.cn//profile//2026/11/04/477cc1e0-610b-418c-8db6-8794a9a3ce35.pdf)（2026-11，确定性判定为主、大模型只做研判分级）
- [Agent Benchmark Leaderboard 2026](https://benchmarkingagents.com/agentbench/)（AgentBench 各环境、奖励可 hack 提示）
- [2026-05 Agent 基准 SOTA 汇总](https://github.com/Aiken7881/manxueai-agentic-struct/blob/29eb774bc27e7037ad5ce61b6c3c44582d6ab1af/stages/07-multi-agent-production.md)（GAIA 74.6%、WebArena 68.7%、OSWorld 76.26%、Berkeley RDI reward-hack 报告）
- [ShoppingBench (AAAI 2026)](https://ojs.aaai.org/index.php/AAAI/article/view/40640)（优惠券/预算意图）
- [Shopping Companion Bench (EMNLP 2026 Findings)](https://aclanthology.org/2026.findings-emnlp.1669/)（120 万商品池、跨会话偏好记忆、偏好幻觉失败）
- [BrowserBench / Wuying-Browser-Agent](https://export.arxiv.org/pdf/2608.17319)（350 任务/254 站点/平均 37.9 步）
- [WebVoyager 轨迹数据集（含成功率）](https://huggingface.co/datasets/shiqihe/WebVoyager-Trajectories-Qwen3.5-Omni/blob/main/README.md)（2026-06，643 任务/15 站点、71.1%）
- [TUA-Bench（Meta，终端 Agent）](https://ar5iv.labs.arxiv.org/html/2606.28480)（2026-07，最佳配置 65.8%）

**生产案例与竞品**
- [Manus 2.0 / Cascade / Cloud Computer 报道](https://m.163.com/dy/article/L80IM8R20511AQHO.html)（2026-09-28，token −23.2%、成本 −32%）
- [Manus 1 亿美元 ARR](https://www.manus.im/fr/blog/manus-100m-arr)（2025-12-17）
- [Manus 公司沿革（含 Meta 收购与回购）](https://baike.baidu.com/item/Manus/68636426)（2026-10，二手整理）
- [Manus Wide Research 文档](https://manus.im/docs/features/wide-research)（并行子 Agent 与上下文窗口问题）
- [ChatGPT Agent 解析](https://www.techtarget.com/news/ChatGPT-agents-explained/872393/)（2025-07，Operator+Deep Research 合并、虚拟电脑）
- [Genspark Super Agent](https://www.genspark.ai/business/products/super-agent)（2026-09，云电脑、可打断续跑）
- [Perplexity Comet（App Store 页）](https://apps.apple.com/co/app/comet-ai-browser-assistant/id6748622471)（2026-10，扩展与 computer 任务）
- [Devin 评测与定价（2026-11 更新）](https://theaiagentindex.com/agents/devin)（年化收入、ACU 计费）
- [Devin Adaptive 模型路由文档](https://docs.devinenterprise.com/zh/cli/adaptive)（2026-11，按任务自动选模型）
- [OpenHands SDK 论文](https://arxiv.org/html/2511.03690)（V1 重写：事件流、可恢复、通用沙箱）
- [OpenHands SDK 设计原则](https://docs.openhands.dev/sdk/arch/design)（2026-11）
- [Phia $35M A 轮](https://markets.businessinsider.com/news/stocks/phia-raises-35m-series-a-to-build-the-ai-alignment-layer-for-commerce-1035750828)（2026-01-27，100 万用户、6200 品牌）
- [eComID $17M 种子轮 / Shopping Passport](https://retailtechinnovationhub.com/home/2026/8/25/ecomid-raises-17-million-as-it-expands-internationally-rolls-out-ai-powered-shopping-passport)（2026-08）
- [Google Universal Cart 上线](https://m.163.com/dy/article/L9AJ929K0511BLFD.html)（2026-10-15，跨平台购物车 + 降价提醒 + 促销码）
- [Amazon 合并 Alexa+ 与 Rufus](https://www.geekwire.com/2026/amazon-unifies-alexa-and-rufus-as-ai-rivals-move-into-online-shopping/)（2026-05）
- [UCP vs ACP 与 agentic commerce 协议格局](https://www.taskade.com/wiki/ai/agentic-commerce)（2026-11-06 核对，ACP 2025-09-29 / UCP 2026-01-11）
- [Agentic Commerce 三大阵营](https://www.og1o.com/en/resources/blog/agentic-commerce-three-camps-ucp-acp-mcp)（2026-06）
- [值得买科技 618 AI 与"海纳"MCP](https://ex.chinadaily.com.cn/exchange/partners/114/rss/channel/cn/columns/07pz5d/stories/WS6a44ad2ba310d709c2fbb426.html)（2026-06-30，接入 40+ 平台、618 输出 7.3 亿）
- [京东联盟/JOS 商品 API 选型与爬虫风险](https://developer.aliyun.com/article/1752025)（2026-07-30，jd.union.open.goods.detail.query、QPS 10–30）
- [慢慢买企业比价接口](https://data.manmanbuy.com/GuildNewsDetail/149559)（关键词检索、历史价）
- [smartbuy-skill：Claude Code 比价三件套](https://github.com/agentsope/smartbuy-skill)（2026-05，中文电商比价的现成参考实现）
- [ShoppingClaw（虾购）：LangGraph 多 Agent 电商决策系统](https://github.com/LuFering/ShoppingClaw)（2026-03，搜货/比价/取舍/风险/归档/盯价 + MCP 接淘宝联盟）
- [淘宝联盟物料接口接入店铺直播间到手价](https://www.taokeshow.com/71315.html)（2025-11-04，`final_promotion_target_type=10`，直播价可经官方 API 获取）
- [千问打通淘宝：AI 购物全流程闭环，但拒绝跨平台比价](https://www.stcn.com/article/detail/3904646.html)（2026-05-11，每经实测）
- [四大 AI 购物助手实测（京东/千问/豆包/美团）](https://dahecube.com/article.html?artid=277683?recid=4858)（2026-06-18，均约 3 个方案、1 分钟内响应）

**成本数据**
- [Claude API 定价与缓存折扣（2026-10）](https://www.nops.io/blog/claude-api-pricing/)（缓存写 1.25x/2x、读 0.05–0.1x、Batch 五折）
- [DAREBench：各模型 token 与 $/task](https://arxiv.org/html/2609.06059v1)（2026-09，Haiku-4.5 约 $0.018–0.143/task 等）
- [Anthropic 官方 Cookbooks：成本与延迟优化](https://github.com/anthropics/claude-cookbooks)（2026-11 更新，含 cost/latency 两套 cookbook）
