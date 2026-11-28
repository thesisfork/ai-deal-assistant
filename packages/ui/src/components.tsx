import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { AgentStep, LandedPrice, PriceLine } from '@deal/domain';
import { formatMoney, formatNumber } from '@deal/domain';
import { colors, fonts, radius, space } from './tokens';
import { Caption, Mono, Title } from './typography';

/* ---------------- 小票卡片 ---------------- */

interface ReceiptCardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  stamp?: ReactNode;
}

export function ReceiptCard({ children, style, stamp }: ReceiptCardProps) {
  return (
    <View style={[styles.receipt, style]}>
      <View style={[styles.notch, styles.notchLeft]} />
      <View style={[styles.notch, styles.notchRight]} />
      {stamp ? <View style={styles.stampSlot}>{stamp}</View> : null}
      {children}
    </View>
  );
}

/** 盖章：推荐 / 已核验 / 达标 / 等待 */
export function Stamp({ label, tone = 'green' }: { label: string; tone?: 'green' | 'red' }) {
  return (
    <Text style={[styles.stamp, tone === 'red' ? styles.stampRed : styles.stampGreen]}>{label}</Text>
  );
}

/* ---------------- 标签 ---------------- */

export type TagTone = 'default' | 'good' | 'warn' | 'quiet';

export function Tag({ label, tone = 'default' }: { label: string; tone?: TagTone }) {
  return <Text style={[styles.tag, tagToneStyles[tone]]}>{label}</Text>;
}

const tagToneStyles = StyleSheet.create({
  default: { color: colors.ink2, borderColor: colors.rule },
  good: { color: colors.green, borderColor: '#B9CDB7', backgroundColor: colors.greenSoft },
  warn: { color: '#8A5B12', borderColor: '#E3C98C', backgroundColor: colors.warnBg },
  quiet: { color: colors.ink3, borderColor: colors.rule2 },
});

/* ---------------- 按钮 ---------------- */

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'ghost';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, variant = 'primary', disabled, style }: ButtonProps) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonGhost,
        pressed && { opacity: 0.82 },
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      <Text style={[styles.buttonLabel, primary ? styles.buttonLabelPrimary : styles.buttonLabelGhost]}>
        {label}
      </Text>
    </Pressable>
  );
}

/** 小按钮 / 示例 chip */
export function ChipButton({ label, onPress }: { label: string; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.chip, pressed && { borderColor: colors.green }]}
    >
      <Text style={styles.chipLabel}>{label}</Text>
    </Pressable>
  );
}

/* ---------------- 标题 / 分割线 ---------------- */

export function SectionTitle({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Title style={styles.sectionTitle}>{title}</Title>
      {right}
    </View>
  );
}

export function Divider({ dashed = false }: { dashed?: boolean }) {
  return (
    <View
      style={{
        height: 1,
        backgroundColor: dashed ? 'transparent' : colors.rule2,
        borderTopWidth: dashed ? 1 : 0,
        borderTopColor: colors.rule2,
        borderStyle: dashed ? 'dashed' : 'solid',
      }}
    />
  );
}

/* ---------------- 价格 ---------------- */

export function PriceText({
  amount,
  size = 26,
  color = colors.ink,
}: {
  amount: number;
  size?: number;
  color?: string;
}) {
  return (
    <Text
      style={{
        fontFamily: fonts.mono,
        fontSize: size,
        lineHeight: size * 1.15,
        fontWeight: '600',
        color,
        letterSpacing: -0.5,
        fontVariant: ['tabular-nums'],
      }}
    >
      <Text style={{ fontSize: size * 0.55 }}>¥</Text>
      {formatNumber(amount)}
    </Text>
  );
}

/* ---------------- 价格走势 ---------------- */

export function Sparkline({ points, height = 56 }: { points: number[]; height?: number }) {
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = Math.max(1, max - min);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap: 2 }}>
      {points.map((price, index) => {
        const barHeight = 8 + ((price - min) / range) * (height - 8);
        const last = index === points.length - 1;
        return (
          <View
            key={`${index}-${price}`}
            style={{
              flex: 1,
              height: barHeight,
              backgroundColor: last ? colors.amber : colors.greenSoft,
              borderRadius: 1,
            }}
          />
        );
      })}
    </View>
  );
}

/* ---------------- 搜索步骤 ---------------- */

export function StepList({ steps }: { steps: AgentStep[] }) {
  return (
    <View>
      {steps.map((step) => {
        const done = step.status === 'done';
        const running = step.status === 'running';
        return (
          <View key={step.id} style={styles.stepRow}>
            <View
              style={[
                styles.stepDot,
                done && styles.stepDotDone,
                running && styles.stepDotRunning,
              ]}
            >
              {done ? <Text style={styles.stepCheck}>✓</Text> : null}
            </View>
            <Text
              style={[
                styles.stepLabel,
                step.status === 'pending' && { color: colors.ink3 },
                running && { color: colors.ink },
              ]}
            >
              {step.label}
            </Text>
            <Text style={styles.stepDetail}>{step.detail ?? (running ? '进行中…' : '')}</Text>
          </View>
        );
      })}
    </View>
  );
}

/* ---------------- 价格明细 ---------------- */

interface BreakdownProps {
  lines: PriceLine[];
  extraLines?: PriceLine[];
  totalLabel: string;
  total: number;
  disclaimer?: string;
}

export function Breakdown({ lines, extraLines = [], totalLabel, total, disclaimer }: BreakdownProps) {
  return (
    <View>
      {[...lines, ...extraLines].map((line, index) => (
        <View key={`${line.label}-${index}`} style={styles.lineRow}>
          <Text style={styles.lineLabel}>
            {line.label}
            {line.note ? <Text style={styles.lineNote}>（{line.note}）</Text> : null}
          </Text>
          <View style={styles.leader} />
          <Mono style={styles.lineAmount} color={line.amount < 0 ? colors.ink : colors.ink}>
            {line.amount === 0 ? '¥0' : formatMoney(line.amount)}
          </Mono>
        </View>
      ))}
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>{totalLabel}</Text>
        <PriceText amount={total} size={30} color={colors.green} />
      </View>
      {disclaimer ? <Caption style={{ textAlign: 'center', marginTop: 6 }}>{disclaimer}</Caption> : null}
    </View>
  );
}

/* ---------------- 分段选择 ---------------- */

export function SegmentControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segment}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={[styles.segmentItem, active && styles.segmentItemActive]}
          >
            <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------------- 样式 ---------------- */

const styles = StyleSheet.create({
  receipt: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardEdge,
    padding: 14,
  },
  notch: {
    position: 'absolute',
    top: 26,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.paper,
  },
  notchLeft: { left: -5 },
  notchRight: { right: -5 },
  stampSlot: { position: 'absolute', right: 12, top: -9, zIndex: 2 },
  stamp: {
    fontFamily: fonts.serif,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    borderWidth: 2,
    borderRadius: 2,
    paddingHorizontal: 7,
    paddingVertical: 4,
    transform: [{ rotate: '-8deg' }],
    backgroundColor: colors.card,
  },
  stampGreen: { color: colors.green, borderColor: colors.green },
  stampRed: { color: colors.stamp, borderColor: colors.stamp },
  tag: {
    fontFamily: fonts.sans,
    fontSize: 9.5,
    lineHeight: 15,
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 1,
    overflow: 'hidden',
    marginRight: 5,
    marginBottom: 5,
  },
  button: {
    minHeight: 44,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.xs,
  },
  buttonPrimary: { backgroundColor: colors.green, borderWidth: 1, borderColor: colors.green },
  buttonGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.rule },
  buttonLabel: { fontSize: 14, fontFamily: fonts.sans },
  buttonLabelPrimary: { color: colors.paper, fontWeight: '600' },
  buttonLabelGhost: { color: colors.ink },
  chip: {
    borderWidth: 1,
    borderColor: colors.rule,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 6,
    marginBottom: 6,
  },
  chipLabel: { fontSize: 11, color: colors.ink2, fontFamily: fonts.sans },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: space.xl,
    marginBottom: space.sm,
  },
  sectionTitle: { fontSize: 14, letterSpacing: 1 },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule2,
    borderStyle: 'dashed',
  },
  stepDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.rule,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  stepDotDone: { backgroundColor: colors.green, borderColor: colors.green },
  stepDotRunning: { borderColor: colors.amber },
  stepCheck: { color: colors.paper, fontSize: 9 },
  stepLabel: { flex: 1, fontSize: 12.5, color: colors.ink2, fontFamily: fonts.sans },
  stepDetail: { fontSize: 10, color: colors.ink3, fontFamily: fonts.sans },
  lineRow: { flexDirection: 'row', alignItems: 'baseline', paddingVertical: 5 },
  lineLabel: { fontSize: 11.5, color: colors.ink2, fontFamily: fonts.sans },
  lineNote: { fontSize: 9, color: colors.ink3 },
  leader: {
    flex: 1,
    height: 1,
    marginHorizontal: 7,
    marginBottom: 3,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule2,
    borderStyle: 'dotted',
  },
  lineAmount: { fontSize: 12 },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    borderTopWidth: 3,
    borderTopColor: colors.ink,
    marginTop: 8,
    paddingTop: 12,
  },
  totalLabel: { fontFamily: fonts.serif, fontSize: 14, letterSpacing: 1.5, color: colors.ink },
  segment: { flexDirection: 'row', backgroundColor: colors.paperDeep, padding: 2 },
  segmentItem: { paddingHorizontal: 10, paddingVertical: 6 },
  segmentItemActive: { backgroundColor: colors.card },
  segmentLabel: { fontSize: 10.5, color: colors.ink2, fontFamily: fonts.sans },
  segmentLabelActive: { color: colors.ink, fontWeight: '600' },
});
