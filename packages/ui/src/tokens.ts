import { Platform } from 'react-native';

/** 账本/小票设计系统 · 颜色 */
export const colors = {
  desk: '#12241D',
  paper: '#EDEFE4',
  paperDeep: '#E3E7D8',
  card: '#FCFBF4',
  cardEdge: '#D8D4C3',
  ink: '#1B231E',
  ink2: '#586257',
  ink3: '#8B9487',
  rule: '#CCD3C3',
  rule2: '#DADFD1',
  green: '#1E5B43',
  green2: '#2C7A5A',
  greenSoft: '#DBE7D7',
  stamp: '#B23A2E',
  amber: '#C8962B',
  warnBg: '#F6ECCF',
  white: '#FFFFFF',
  shadow: 'rgba(20, 32, 26, 0.18)',
} as const;

const serif = Platform.select({
  ios: 'Songti SC',
  android: 'serif',
  web: '"Songti SC", "Noto Serif SC", "Source Han Serif SC", Georgia, serif',
  default: 'serif',
});

const sans = Platform.select({
  ios: 'PingFang SC',
  android: 'sans-serif',
  web: '"PingFang SC", "Noto Sans SC", -apple-system, "Segoe UI", sans-serif',
  default: 'sans-serif',
});

const mono = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  web: '"SF Mono", "JetBrains Mono", Menlo, Consolas, monospace',
  default: 'monospace',
});

/** 字体族：宋体标题 / 苹方正文 / 等宽数字 */
export const fonts = {
  serif: serif ?? 'serif',
  sans: sans ?? 'sans-serif',
  mono: mono ?? 'monospace',
};

/** 间距 */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  xxl: 32,
} as const;

/** 圆角：小票几乎不用圆角 */
export const radius = {
  xs: 2,
  sm: 4,
  pill: 999,
} as const;

export const type = {
  display: { fontFamily: fonts.serif, fontSize: 28, lineHeight: 38, color: colors.ink },
  title: { fontFamily: fonts.serif, fontSize: 18, lineHeight: 26, color: colors.ink },
  body: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 21, color: colors.ink2 },
  caption: { fontFamily: fonts.sans, fontSize: 11, lineHeight: 17, color: colors.ink3 },
  mono: { fontFamily: fonts.mono, fontVariant: ['tabular-nums'] },
} as const;
