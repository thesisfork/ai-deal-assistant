import { buildPlans } from '@deal/domain';
import type { AgentEvent, AgentStep, UserProfile } from '@deal/domain';
import { parseInput } from './parse';

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export interface MockAgentOptions {
  /** 每步模拟耗时（毫秒），测试时可设为 0 */
  stepDelayMs?: number;
}

/**
 * 搜价 Agent（MVP mock 实现）
 *
 * 流程：理解输入 → 三平台搜价（模拟工具调用）→ 计算到手价 → 生成方案。
 * 输出为结构化事件流，UI 据此渲染「AI 在做什么」与结果。
 * 真实实现可替换为 LLM + 联盟 API，但事件契约不变。
 */
export async function* runMockAgent(
  input: string,
  profile: UserProfile,
  options: MockAgentOptions = {},
): AsyncGenerator<AgentEvent> {
  const delay = options.stepDelayMs ?? 420;
  const parsed = parseInput(input);
  const product = parsed.product;
  const entity = {
    ...product.entity,
    query: input.trim(),
    confidence: parsed.confidence,
  };

  const step = (id: string, label: string, status: AgentStep['status'], detail?: string): AgentEvent => ({
    type: 'step',
    step: { id, label, status, detail },
  });

  yield { type: 'thought', text: `理解输入：“${input.trim().slice(0, 36)}”` };
  yield step('understand', '识别商品', 'running');
  await sleep(delay * 0.6);
  yield { type: 'entity', entity };
  yield step('understand', '识别商品', 'done', '已确认型号与规格');
  yield {
    type: 'thought',
    text: parsed.matched
      ? `识别为 ${entity.brand} ${entity.model}，已排除配件与旧款候选`
      : '未找到完全匹配的现货，先按最接近的标品示例演示',
  };

  const platforms: Array<{ id: 'taobao' | 'jd' | 'pdd'; label: string }> = [
    { id: 'taobao', label: '搜索淘宝 / 天猫' },
    { id: 'jd', label: '搜索京东' },
    { id: 'pdd', label: '搜索拼多多' },
  ];

  const seen = [] as typeof product.offers;
  for (const platform of platforms) {
    yield step(`search-${platform.id}`, platform.label, 'running');
    await sleep(delay);
    const offers = product.offers.filter((o) => o.platform === platform.id);
    seen.push(...offers);
    yield step(`search-${platform.id}`, platform.label, 'done', `${offers.length} 个报价`);
    yield { type: 'offers', offers: [...seen] };
  }

  yield { type: 'thought', text: '公开价与会员价分开计算：公开券计入到手价，88VIP / PLUS 券单列' };
  yield step('compare', '计算到手价', 'running');
  await sleep(delay * 0.8);
  const { plans, summary } = buildPlans(entity, product.offers, profile, product.history);
  yield step('compare', '计算到手价', 'done', `已算清 ${product.offers.length} 个到手价`);

  yield step('plan', '生成购买方案', 'running');
  await sleep(delay * 0.6);
  const result = {
    entity,
    offers: product.offers,
    plans,
    history: product.history,
    summary,
  };
  yield { type: 'result', result };
  yield step('plan', '生成购买方案', 'done', `${plans.filter((p) => !p.isWaitPlan).length} 个方案`);
  const best = plans.find((p) => p.recommended && !p.isWaitPlan);
  if (best) {
    yield { type: 'thought', text: `推荐 ${best.shopName}：${best.recommendReason}` };
  }
}

/** 供 UI 初始化搜索步骤 */
export function initialSteps(): AgentStep[] {
  return [
    { id: 'understand', label: '识别商品', status: 'pending' },
    { id: 'search-taobao', label: '搜索淘宝 / 天猫', status: 'pending' },
    { id: 'search-jd', label: '搜索京东', status: 'pending' },
    { id: 'search-pdd', label: '搜索拼多多', status: 'pending' },
    { id: 'compare', label: '计算到手价', status: 'pending' },
    { id: 'plan', label: '生成购买方案', status: 'pending' },
  ];
}
