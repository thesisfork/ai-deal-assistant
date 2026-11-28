# @deal/api · 本地数据网关

把「真实电商联盟数据 → 归一化报价 → 确定性到手价 → 购买方案」封装成 HTTP 接口，供 `apps/mvp` 调用。

**没有凭据也能跑**：未配置任何平台凭据时，自动使用 `@deal/agent` 的内置演示数据，并在响应 `meta.mode = "mock"` 中明确标注；配置凭据后自动切换 `real`。

## 1. 启动

```bash
# 仓库根目录
cp apps/api/.env.example apps/api/.env   # 填写凭据（见下）
pnpm api                                  # http://127.0.0.1:8787
```

另开终端跑 App：

```bash
pnpm web     # Expo Web
# 或 pnpm mvp # iOS/Android/Web
```

App 默认请求 `http://127.0.0.1:8787`；真机调试时在 `apps/mvp/.env` 里设置：

```bash
EXPO_PUBLIC_API_BASE_URL=http://<电脑局域网IP>:8787
```

## 2. 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/health` | 健康检查、当前模式、已配置平台 |
| GET | `/api/config` | 平台/LLM 配置详情（App 可用于提示） |
| POST | `/api/search` | 入参 `{ query, profile? }`；返回 `{ meta, result }` |

`meta.mode`：`real` = 已调用真实联盟 API；`mock` = 无凭据/全部失败时回退演示数据。
`meta.warnings` 会把平台失败原因（权限、限流、无结果）带回 App 展示。

## 3. 真实数据接入（按平台申请）

| 平台 | 申请入口 | 需要的环境变量 |
| --- | --- | --- |
| 淘宝联盟（TOP） | https://open.taobao.com/ → 媒体备案 → 推广位 PID → AppKey | `TAOBAO_APP_KEY` / `TAOBAO_APP_SECRET` / `TAOBAO_ADZONE_ID` |
| 京东联盟 | https://union.jd.com/ → 媒体备案 → AppKey / Secret | `JD_APP_KEY` / `JD_APP_SECRET` / `JD_ACCESS_TOKEN`（部分接口需要） |
| 多多进宝 | https://open.pinduoduo.com/ → 创建应用 → 推广位 PID | `PDD_CLIENT_ID` / `PDD_CLIENT_SECRET` / `PDD_PID` |

可选的 LLM 输入解析（OpenAI 兼容接口）：

```
LLM_BASE_URL=https://api.openai.com/v1
LLM_API_KEY=...
LLM_MODEL=gpt-4o-mini
```

LLM 只做「输入解析」（品牌/型号/关键词），**不参与任何价格计算**；未配置时用规则解析。

## 4. 实现结构

```
apps/api/src/
├── index.ts     Node HTTP 服务（CORS / 路由 / 错误处理）
├── env.ts       .env 读取与凭据校验
├── llm.ts       LLM 输入解析（失败回退规则解析）
└── search.ts    real / mock 两条路径；同款聚类；映射到 @deal/domain；buildPlans
packages/adapters/src/
├── sign.ts      TOP / JD / PDD 公共 MD5 签名
├── taobao.ts    淘宝联盟物料搜索 + 字段归一
├── jd.ts        京东联盟商品查询 + queryResult 二次解析
└── pdd.ts       多多进宝商品搜索 + 分→元 + 字段归一
```

## 5. 无凭据时如何验证真实链路

仓库内置了「本地模拟网关」：按淘宝/京东/拼多多的真实响应结构返回 fixture，用于验证 **HTTP → 签名 → 字段映射 → 到手价 → 方案** 全链路。

```bash
# 终端 1：模拟三平台网关
pnpm --filter @deal/api fake-gateway        # http://127.0.0.1:8899

# 终端 2：API 指向模拟网关（只用于联调，不要用于生产）
cd apps/api
PORT=8788 \
TAOBAO_APP_KEY=demo TAOBAO_APP_SECRET=demo TAOBAO_ADZONE_ID=demo \
TAOBAO_ENDPOINT=http://127.0.0.1:8899/taobao \
JD_APP_KEY=demo JD_APP_SECRET=demo JD_ENDPOINT=http://127.0.0.1:8899/jd \
PDD_CLIENT_ID=demo PDD_CLIENT_SECRET=demo PDD_PID=demo \
PDD_ENDPOINT=http://127.0.0.1:8899/pdd \
pnpm start

# 终端 3：验证
curl -s http://127.0.0.1:8788/api/config
curl -s -X POST http://127.0.0.1:8788/api/search \
  -H 'content-type: application/json' \
  -d '{"query":"Sony WH-1000XM6 黑色"}' | jq '.meta, .result.plans[0]'
```

适配层自检（签名 + 三平台字段映射）：

```bash
pnpm check:adapters
```

## 6. 已知限制（如实标注）

- **历史价未接入**：真实模式下没有 L2 数据服务（海纳/慢慢买），因此不做「历史低价/分位」判断，`history.available=false`，App 会显示「历史价待接入」。
- **同款聚类是启发式**：当前用标题 token 相似度选同款簇，颜色/版本差异可能进入同一簇；正式版需要型号/GTIN 强匹配 + 人工抽检。
- **字段映射待真实凭据校验**：签名与字段按官方文档实现，但佣金率单位、会员价、直播价字段等需真实联调确认（代码中已标注释）。
- **服务无鉴权、仅本地**：不要直接部署公网；生产需鉴权、限流、日志脱敏与 HTTPS。
- **凭据安全**：只放 `apps/api/.env`（已 gitignore），不要写进代码/前端。
