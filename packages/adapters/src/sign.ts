import { createHash } from 'node:crypto';

export function md5(text: string): string {
  return createHash('md5').update(text, 'utf8').digest('hex');
}

/**
 * 淘宝 TOP / 京东联盟 / 多多进宝 的公共签名规则：
 * sign = MD5(secret + 按 key 字典序拼接的 key1value1key2value2... + secret)，大写。
 * 空值与 sign 字段不参与签名。
 */
export function signParams(
  params: Record<string, string | number | undefined>,
  secret: string,
): string {
  const keys = Object.keys(params)
    .filter((key) => key !== 'sign' && params[key] !== undefined && params[key] !== '')
    .sort();
  const base = keys.map((key) => `${key}${String(params[key])}`).join('');
  return md5(`${secret}${base}${secret}`).toUpperCase();
}

/** 淘宝/京东要求的北京时间字符串：yyyy-MM-dd HH:mm:ss */
export function formatTimestampBeijing(now = new Date()): string {
  const beijing = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return [
    beijing.getUTCFullYear(),
    pad(beijing.getUTCMonth() + 1),
    pad(beijing.getUTCDate()),
  ].join('-') + ` ${pad(beijing.getUTCHours())}:${pad(beijing.getUTCMinutes())}:${pad(beijing.getUTCSeconds())}`;
}

/** 拼多多使用秒级时间戳 */
export function timestampSeconds(now = new Date()): number {
  return Math.floor(now.getTime() / 1000);
}
