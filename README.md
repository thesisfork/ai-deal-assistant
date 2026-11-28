# AI 好价助手

> 给 AI 一个商品，它替你全网找价、算清优惠、给出能下单的方案；你不满意，它替你盯着，降到心理价位就叫你。

一个专注购物场景的**个人 Agent**。本仓库同时包含产品文档（PRD/Phase 0）与 MVP Demo。

---

## 1. 仓库结构（monorepo）

```
.
├── apps/
│   ├── mvp/                 # MVP App：Expo + React Native + React（iOS/Android/Web）
│   └── api/                 # 本地数据网关：真实联盟 API + LLM 解析 + 到手价/方案
├── packages/
│   ├── domain/              # 领域模型 + 确定性到手价引擎 + 方案生成（纯 TS）
│   ├── agent/               # 搜价 Agent：事件流 + mock 商品库（离线回退）
│   ├── adapters/            # 真实联盟适配层：淘宝/京东/拼多多签名、请求、字段归一
│   └── ui/                  # 组件库：账本/小票设计系统（RN + React Native Web）
├── docs/
│   ├── prd/                 # PRD 文档集（愿景/用户/功能/Agent 设计/技术/指标/决策）
│   └── phase0/              # Phase 0 执行包（访谈/数据验证/截图评测/法务/决策/原型）
├── package.json             # pnpm workspaces 根
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── .gitignore
```

## 2. 快速开始

```bash
# 1) 安装依赖（Node >= 20，pnpm 12）
pnpm install

# 2) 启动本地数据网关（可选；不启动时 App 自动用内置演示数据）
pnpm api            # http://127.0.0.1:8787

# 3) 启动 MVP（另开终端；Expo 开发服务器，可选 iOS / Android / Web）
pnpm mvp            # 然后按 i / a / w
pnpm web            # 直接跑 Web 版本

# 4) 类型检查（所有 package）
pnpm typecheck

# 5) 构建 Web 产物（用于静态部署/截图验证）
pnpm build:web

# 6) 真实联盟适配层自检（签名 + 三平台字段映射）
pnpm check:adapters
```

> 本仓库使用 pnpm workspaces；`.npmrc` 已设置 `node-linker=hoisted` 以兼容 Expo/Metro。
> 若公司 npm 源不可用，可在 `.npmrc` 中改 `registry`。

## 3. MVP Demo 功能（当前范围）

对齐「用户输入 → AI 搜价 → AI 比价 → AI 给方案」四步：

| 步骤 | 实现 |
| --- | --- |
| **用户输入** | 商品名称/链接文本输入、示例 chip、88VIP / PLUS 身份档案开关 |
| **AI 搜价** | `@deal/agent` 事件流：识别商品 → 搜索淘宝/京东/拼多多（mock 工具调用）→ 报价回传，UI 实时展示「AI 在做什么」 |
| **AI 比价** | `@deal/domain` 确定性到手价引擎：公开券/会员券/支付立减分层计算，输出「公开到手价」与「我的到手价」双口径明细 |
| **AI 给方案** | 按价格 + 渠道 + 时效 + 保修打分排序，输出推荐方案、推荐理由、风险提示与等待方案；可打开小票式明细与近 90 天价格 |

**Demo 边界（刻意不做）**：不调用真实平台 API、不爬页面、不代领券、不代下单；数据为 `@deal/agent` 内置 mock（3 个标品 × 3 平台）。真实数据接入与合规方案见 `docs/prd/06-技术架构与数据源.md`。

## 4. 接入真实数据（淘宝联盟 / 京东联盟 / 多多进宝）

当前 MVP 已完成真实数据接入的**完整链路**：App → 本地 API → 平台适配层（签名/请求/字段归一）→ 到手价引擎 → 方案。

```bash
# 1) 填写凭据（.env 已 gitignore）
cp apps/api/.env.example apps/api/.env
# 编辑 apps/api/.env：TAOBAO_APP_KEY / JD_APP_KEY / PDD_CLIENT_ID 等

# 2) 启动 API 与 App
pnpm api
pnpm web
```

- **有凭据**：API 调用真实联盟接口，App 结果页显示「真实接口」标签；平台失败原因会通过 `meta.warnings` 展示。
- **无凭据**：API 自动回退内置演示数据，App 显示「演示数据」标签（不会假装是真实数据）。
- **LLM 解析（可选）**：配置 `LLM_BASE_URL/LLM_API_KEY/LLM_MODEL` 后，用户输入由 LLM 解析为品牌/型号/关键词；未配置则规则解析。LLM 不参与价格计算。
- **无凭据验证真实链路**：`pnpm --filter @deal/api fake-gateway` 启动本地模拟网关，按真实响应结构返回 fixture，验证「HTTP → 签名 → 字段映射 → 到手价 → 方案」全链路。

详细步骤、接口与限制见 [apps/api/README.md](apps/api/README.md)。

## 5. 技术架构

- **App**：Expo 58 + React 19 + React Native 0.88（`apps/mvp`），支持 iOS / Android / Web（`react-native-web`）。
- **组件库**：`react-native-paper` 提供基础控件（TextInput/Switch/Snackbar 等）；`@deal/ui` 是自研的账本/小票设计系统（`ReceiptCard`/`PlanCard`/`Stamp`/`StepList`/`Breakdown`/`Sparkline` 等）。
- **领域层**：`@deal/domain` 纯函数，无 UI 依赖；到手价计算可单测、可审计。
- **Agent 层**：`@deal/agent` 输出结构化事件流（`thought` / `step` / `entity` / `offers` / `result`），未来替换为 LLM + 联盟 API 时 UI 不变。
- **工程**：pnpm workspaces + TypeScript strict；Metro 已配置 monorepo（watchFolders + nodeModulesPaths）。

## 6. 文档

| 文档 | 说明 |
| --- | --- |
| [PRD 总览](docs/prd/README.md) | 产品定位、用户场景、核心链路、心理价位与监控、Agent 设计、技术架构、指标与路线图、决策记录 |
| [5 份深度调研](docs/prd/00-research/README.md) | Agent 技术、购物 Agent 竞品、数据获取生态、价格监控与优惠引擎、Agentic Commerce 协议 |
| [Phase 0 执行包](docs/phase0/README.md) | 访谈材料、三平台数据验证、截图识别评测、法务合规、Gate 0 决策、可点击 HTML 原型 |
| [MVP 说明](apps/mvp/README.md) | 运行方式、流程说明、mock 数据与后续接入计划 |

## 7. 状态与后续

- ✅ 产品文档（PRD + 调研 + Phase 0 材料）
- ✅ MVP Demo（输入 → 搜价 → 比价 → 方案，可 Web 运行）
- ✅ 真实数据接入层（淘宝/京东/拼多多适配器 + 本地 API + LLM 解析接口 + 无凭据回退）
- ⬜ 填入真实联盟凭据做线上联调（字段单位/权限需真凭据校验）
- ⬜ L2 历史价数据服务（海纳/慢慢买）接入
- ⬜ 心理价位与监控提醒（下一版）
- ⬜ 截图核价（下一版）

## 8. 说明

- 所有价格、优惠、商品与平台数据均为**演示数据**，不代表真实报价。
- 本项目不代用户操作任何平台账户、不代下单、不爬取页面；数据接入遵循 [PRD 08 合规红线](docs/prd/08-开放问题与决策记录.md)。
