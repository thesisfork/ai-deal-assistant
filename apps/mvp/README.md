# @deal/mvp · MVP Demo

Expo + React Native + React + `react-native-paper` + `@deal/ui`，实现四步链路：

**用户输入 → AI 搜价 → AI 比价 → AI 给方案**

## 运行

```bash
# 在仓库根目录
pnpm install
pnpm mvp          # Expo 开发服务器，按 i / a / w
pnpm web          # 直接 Web
pnpm build:web    # 导出静态 Web（dist/）
```

## 流程

1. **输入**：默认填入示例商品；可点示例 chip；可切换 88VIP / PLUS 身份（影响「我的到手价」）。
2. **搜价**：`@deal/agent` 依次模拟识别商品、搜索淘宝/京东/拼多多、计算到手价、生成方案；页面实时展示步骤与「AI 在做什么」。
3. **比价**：结果页可切换「公开到手价 / 我的到手价」；每个方案是小票式卡片，显示标签、推荐理由、风险与到手价。
4. **方案**：点方案打开明细弹层——逐项优惠、公开/我的双口径、近 90 天价格、风险提示、去购买（演示）。

## 目录

```
apps/mvp/
├── index.ts                 # Expo 入口
├── app.json                 # Expo 配置（iOS/Android/Web）
├── babel.config.js
├── metro.config.js          # monorepo 配置（watchFolders / nodeModulesPaths）
├── src/
│   ├── App.tsx              # 状态机：input → searching → results
│   ├── theme.ts             # Paper 主题（账本绿/小票纸）
│   ├── screens/
│   │   ├── InputScreen.tsx
│   │   ├── SearchingScreen.tsx
│   │   └── ResultsScreen.tsx
│   └── components/
│       └── PlanDetailModal.tsx
```

## 依赖的 workspace 包

| 包 | 作用 |
| --- | --- |
| `@deal/domain` | 类型、到手价引擎、方案生成、格式化 |
| `@deal/agent` | mock 商品库、输入解析、搜价事件流 |
| `@deal/ui` | 组件库：账本/小票设计系统 |

## Demo 边界

- 数据为 mock（3 个标品 × 3 平台），价格与优惠自洽（公开价/我的到手价可逐项核对）。
- 不接真实平台 API、不爬页面、不代领券/代下单。
- 下一版：真实联盟 API 接入、LLM 输入解析、心理价位与监控提醒、截图核价。
