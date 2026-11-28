import { MOCK_PRODUCTS, type MockProduct } from './catalog';

export interface ParseResult {
  product: MockProduct;
  matched: boolean;
  confidence: number;
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, '');
}

/**
 * MVP 输入解析：用别名匹配演示商品库。
 * 真实版本会走「多模态识别 + 商品实体对齐」，接口保持不变（见 docs/prd/05）。
 */
export function parseInput(input: string): ParseResult {
  const text = normalize(input);
  for (const product of MOCK_PRODUCTS) {
    if (product.aliases.some((alias) => text.includes(normalize(alias)))) {
      return { product, matched: true, confidence: product.entity.confidence };
    }
  }
  return { product: MOCK_PRODUCTS[0]!, matched: false, confidence: 0.62 };
}
