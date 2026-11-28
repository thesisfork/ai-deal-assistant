/** 金额格式化：¥1,234；带符号时输出 −¥200 / +¥50 */
export function formatMoney(amount: number, withSign = false): string {
  const rounded = Math.round(amount);
  const value = Math.abs(rounded).toLocaleString('zh-CN');
  if (rounded === 0) return '¥0';
  if (withSign) {
    return `${rounded > 0 ? '+' : '−'}¥${value}`;
  }
  return `${rounded < 0 ? '−' : ''}¥${value}`;
}

/** 价格数字（不含符号） */
export function formatNumber(amount: number): string {
  return Math.round(amount).toLocaleString('zh-CN');
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}
