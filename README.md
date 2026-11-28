# AI 好价助手

> 给 AI 一个商品，它替你全网找价、算清优惠、给出能下单的方案；你不满意，它替你盯着，降到心理价位就叫你。

一个专注购物场景的**个人 Agent**。本仓库同时包含产品文档（PRD/Phase 0）与 MVP Demo。

---

## 1. 仓库结构（monorepo）

```
.
├── apps/
│   └── mvp/                 # MVP Demo：Expo + React Native + React（iOS/Android/Web）
├── packages/
│   ├── domain/              # 领域模型 + 确定性到手价引擎 + 方案生成（纯 TS）
│   ├── agent/               # 搜价 Agent：输入解析 → 多平台搜价 → 比价 → 方案（mock 数据）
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

# 2) 启动 MVP（Expo 开发服务器，可选 iOS / Android / Web）
pnpm mvp            # 然后按 i / a / w
pnpm web            # 直接跑 Web 版本

# 3) 类型检查（所有 package）
pnpm typecheck

# 4) 构建 Web 产物（用于静态部署/截图验证）
pnpm build:web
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

## 4. 技术架构

- **App**：Expo 58 + React 19 + React Native 0.88（`apps/mvp`），支持 iOS / Android / Web（`react-native-web`）。
- **组件库**：`react-native-paper` 提供基础控件（TextInput/Switch/Snackbar 等）；`@deal/ui` 是自研的账本/小票设计系统（`ReceiptCard`/`PlanCard`/`Stamp`/`StepList`/`Breakdown`/`Sparkline` 等）。
- **领域层**：`@deal/domain` 纯函数，无 UI 依赖；到手价计算可单测、可审计。
- **Agent 层**：`@deal/agent` 输出结构化事件流（`thought` / `step` / `entity` / `offers` / `result`），未来替换为 LLM + 联盟 API 时 UI 不变。
- **工程**：pnpm workspaces + TypeScript strict；Metro 已配置 monorepo（watchFolders + nodeModulesPaths）。

## 5. 文档

| 文档 | 说明 |
| --- | --- |
| [PRD 总览](docs/prd/README.md) | 产品定位、用户场景、核心链路、心理价位与监控、Agent 设计、技术架构、指标与路线图、决策记录 |
| [5 份深度调研](docs/prd/00-research/README.md) | Agent 技术、购物 Agent 竞品、数据获取生态、价格监控与优惠引擎、Agentic Commerce 协议 |
| [Phase 0 执行包](docs/phase0/README.md) | 访谈材料、三平台数据验证、截图识别评测、法务合规、Gate 0 决策、可点击 HTML 原型 |
| [MVP 说明](apps/mvp/README.md) | 运行方式、流程说明、mock 数据与后续接入计划 |

## 6. 状态与后续

- ✅ 产品文档（PRD + 调研 + Phase 0 材料）
- ✅ MVP Demo（输入 → 搜价 → 比价 → 方案，可 Web 运行）
- ⬜ 接入真实联盟 API（淘宝/京东/拼多多）与 LLM 解析
- ⬜ 心理价位与监控提醒（下一版）
- ⬜ 截图核价（下一版）

## 7. 说明

- 所有价格、优惠、商品与平台数据均为**演示数据**，不代表真实报价。
- 本项目不代用户操作任何平台账户、不代下单、不爬取页面；数据接入遵循 [PRD 08 合规红线](docs/prd/08-开放问题与决策记录.md)。
