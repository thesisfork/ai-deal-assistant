# Changelog

本项目的版本记录。格式参考 Keep a Changelog，版本号遵循 SemVer。

## [0.1.0] - 2026-11-28

首个可运行版本：产品文档 + Phase 0 执行包 + Monorepo + MVP Demo + 真实数据接入层。

### 新增

**文档（docs/）**
- 5 份深度调研：个人 Agent 技术架构、购物 Agent 竞品、商品数据获取生态、价格监控与优惠引擎、Agentic Commerce 协议与商业模式。
- 8 篇 PRD：产品愿景与定位、用户与场景、购物方案生成、心理价位与监控、AI Agent 能力设计、技术架构与数据源、指标与路线图、开放问题与决策记录。
- Phase 0 执行包：用户访谈材料、三平台数据验证清单、截图识别评测、100 单核价/200 条金标规范、法务合规评审包、Gate 0 决策材料、可点击 HTML 原型。

**Monorepo**
- pnpm workspaces + TypeScript strict + 共享 `tsconfig.base.json`。
- `apps/mvp`（Expo + React Native + React）、`apps/api`（本地数据网关）、`packages/domain|agent|adapters|ui`。
- `.gitignore` 覆盖 node_modules / Expo 产物 / 构建产物 / 环境变量。

**MVP Demo（apps/mvp）**
- 四步链路：用户输入 → AI 搜价（事件流与进度）→ AI 比价（公开/我的到手价双口径）→ AI 给方案（推荐理由、风险、等待方案、小票式明细、近 90 天价格图）。
- 账本/小票设计系统 `@deal/ui`（React Native + React Native Web）。
- 身份档案（88VIP / PLUS）开关，实时重算方案。

**真实数据接入**
- `packages/adapters`：淘宝联盟 / 京东联盟 / 多多进宝的 MD5 签名、HTTP 请求、字段归一（分→元、价格/券/店铺/销量/佣金），含 23 项自检。
- `apps/api`：`/api/search`、`/api/config`、`/health`；有凭据走真实联盟 API，无凭据自动回退演示数据并标注 `meta.mode`。
- LLM 输入解析（OpenAI 兼容，可选）；未配置时规则解析；LLM 不参与价格计算。
- `fake-gateway` 本地模拟网关：无凭据验证「HTTP → 签名 → 字段映射 → 到手价 → 方案」真实链路。
- App 优先请求 API，失败回退内置 mock；结果页明确显示「真实接口 / 演示数据」与平台告警。

### 验证

- `pnpm typecheck`：7 个 workspace 全绿。
- `pnpm check:adapters`：23 项通过。
- API mock / real 两种模式 smoke test 通过。
- App 全链路 Playwright 测试通过（0 console error）。
- 252 个文档本地链接 0 失效。

### 已知限制

- 真实模式暂未接入历史价（L2 数据服务），不做「历史低价/分位」判断。
- 同款聚类为启发式（标题 token 相似度），颜色/版本可能同簇。
- 联盟字段单位/权限需真实凭据联调确认（代码已标注）。
- 本地 API 无鉴权，仅供开发调试。
- App 以 Web 版完成验证；iOS/Android 通过 Expo 运行（未做真机回归）。

[0.1.0]: https://github.com/thesisfork/ai-deal-assistant/releases/tag/v0.1.0
