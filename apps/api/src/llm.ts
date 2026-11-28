import type { ProductEntity } from '@deal/domain';
import type { LlmConfig } from './env';

export interface QueryParseResult {
  keywords: string;
  entity: ProductEntity;
  usedLlm: boolean;
  thoughts: string[];
  warnings: string[];
}

const SYSTEM_PROMPT = `你是购物搜索关键词解析器。用户会给你一句中文购物需求。
请输出严格 JSON（不要 markdown 代码块），字段：
{
  "brand": "品牌，未知填空字符串",
  "model": "型号，未知填空字符串",
  "name": "规范化商品名（品牌+型号+品类）",
  "spec": "规格/颜色/版本等，未知填空字符串",
  "category": "三级类目，如 3C 数码/耳机",
  "keywords": "用于电商搜索的关键词（品牌+型号+规格，去掉‘帮我看看哪里便宜’等口语）"
}`;

function fallbackParse(query: string): QueryParseResult {
  const cleaned = query
    .replace(/[，。！？、,.!?]/g, ' ')
    .replace(
      /(帮我|帮忙|请|看看|查一下|哪里|哪家|最便宜|便宜|多少钱|值得买|想买|入手|以内|左右|吧|呢|呀|的)/g,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim();
  const keywords = cleaned || query.trim();
  return {
    keywords,
    entity: {
      id: `query-${Date.now().toString(36)}`,
      brand: '',
      model: '',
      name: query.trim().slice(0, 60),
      spec: '真实搜索 · 待同款校验',
      category: '',
      confidence: 0.5,
      query: query.trim(),
    },
    usedLlm: false,
    thoughts: [`规则解析：搜索关键词「${keywords}」`],
    warnings: [],
  };
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * 输入解析：优先 LLM（OpenAI 兼容接口），失败/未配置时回退规则解析。
 * 这是「AI 搜价」的第一步，不参与任何价格计算。
 */
export async function parseQuery(query: string, llm?: LlmConfig): Promise<QueryParseResult> {
  const fallback = fallbackParse(query);
  if (!llm) return fallback;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), llm.timeoutMs);
  try {
    const response = await fetch(`${llm.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${llm.apiKey}`,
      },
      body: JSON.stringify({
        model: llm.model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: query },
        ],
      }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`LLM HTTP ${response.status}`);
    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content ?? '';
    const parsed = JSON.parse(content.replace(/```json|```/g, '').trim()) as Record<string, unknown>;
    const brand = asString(parsed.brand);
    const model = asString(parsed.model);
    const name = asString(parsed.name) || [brand, model].filter(Boolean).join(' ') || fallback.entity.name;
    return {
      keywords: asString(parsed.keywords) || fallback.keywords,
      entity: {
        ...fallback.entity,
        brand,
        model,
        name,
        spec: asString(parsed.spec) || fallback.entity.spec,
        category: asString(parsed.category),
        confidence: 0.85,
      },
      usedLlm: true,
      thoughts: [`LLM 解析：${[brand, model].filter(Boolean).join(' ') || name}`],
      warnings: [],
    };
  } catch (error) {
    return {
      ...fallback,
      warnings: [`LLM 解析失败，已回退规则解析：${(error as Error).message}`],
    };
  } finally {
    clearTimeout(timer);
  }
}
