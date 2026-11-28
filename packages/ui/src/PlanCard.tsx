import { StyleSheet, Text, View } from 'react-native';
import type { Plan, PriceMode } from '@deal/domain';
import { PLATFORM_LABEL } from '@deal/domain';
import { colors, fonts, space } from './tokens';
import { PriceText, ReceiptCard, Stamp, Tag } from './components';

interface PlanCardProps {
  plan: Plan;
  mode: PriceMode;
  onPress?: () => void;
}

function tagTone(label: string): 'good' | 'warn' | 'quiet' | 'default' {
  if (label.includes('低') || label.includes('省')) return 'good';
  if (label.includes('第三方') || label.includes('需领券')) return 'warn';
  return 'default';
}

/** 单个购买方案：一张可核对的小票 */
export function PlanCard({ plan, mode, onPress }: PlanCardProps) {
  if (plan.isWaitPlan) {
    return (
      <ReceiptCard style={styles.waitCard} stamp={<Stamp label="等待" tone="red" />}>
        <Text style={styles.waitTitle}>{plan.title}</Text>
        <Text style={styles.waitBody}>{plan.recommendReason}</Text>
        <View style={styles.waitRow}>
          <Text style={styles.waitLabel}>建议等到</Text>
          <PriceText amount={plan.suggestedTarget ?? plan.total} size={22} color={colors.stamp} />
        </View>
      </ReceiptCard>
    );
  }

  const total = mode === 'mine' ? plan.mineTotal : plan.publicTotal;
  const saved = Math.max(0, plan.publicTotal - plan.mineTotal);
  const stamp = plan.recommended ? <Stamp label="推荐" tone="green" /> : undefined;

  return (
    <ReceiptCard
      style={[styles.card, plan.recommended && styles.best]}
      stamp={stamp}
    >
      <View style={[styles.head, plan.recommended && styles.headWithStamp]}>
        <View style={styles.headLeft}>
          <Text style={styles.platform}>
            {PLATFORM_LABEL[plan.platform]} · {plan.shopName}
          </Text>
          <Text style={styles.title} numberOfLines={1}>
            {plan.title}
          </Text>
          <Text style={styles.meta}>
            {plan.deliveryDays <= 1 ? '次日达' : `${plan.deliveryDays} 天到`}
            {plan.officialWarranty ? ' · 官方保修' : ' · 店铺保修'}
          </Text>
        </View>
        <View style={styles.priceBlock}>
          <Text style={styles.priceLabel}>到手价</Text>
          <PriceText amount={total} size={25} />
          {mode === 'mine' && saved > 0 ? (
            <Text style={styles.saved}>比公开价省 ¥{saved}</Text>
          ) : null}
        </View>
      </View>

      <View style={styles.tagRow}>
        {plan.tags.map((tag) => (
          <Tag key={tag} label={tag} tone={tagTone(tag)} />
        ))}
      </View>

      <Text style={styles.reason}>{plan.recommendReason}</Text>

      {plan.risks.length > 0 ? (
        <Text style={styles.risk}>⚠ {plan.risks[0]}</Text>
      ) : null}

      <View style={styles.footer}>
        <Text style={styles.detail}>看明细</Text>
        <Text style={styles.chevron}>›</Text>
      </View>
    </ReceiptCard>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 18, marginBottom: 14 },
  best: { backgroundColor: '#FAFBF2', borderColor: '#B9CDB7' },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  headWithStamp: { paddingTop: 16 },
  headLeft: { flex: 1, paddingRight: 8 },
  platform: {
    fontFamily: fonts.sans,
    fontSize: 10.5,
    letterSpacing: 1,
    color: colors.green,
    textTransform: 'uppercase',
  },
  title: { fontFamily: fonts.serif, fontSize: 15, color: colors.ink, marginTop: 4 },
  meta: { fontFamily: fonts.sans, fontSize: 10.5, color: colors.ink3, marginTop: 4 },
  priceBlock: { alignItems: 'flex-end' },
  priceLabel: { fontFamily: fonts.sans, fontSize: 9.5, color: colors.ink3, letterSpacing: 1 },
  saved: { fontFamily: fonts.sans, fontSize: 9.5, color: colors.green, marginTop: 2 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  reason: {
    fontFamily: fonts.sans,
    fontSize: 11.5,
    lineHeight: 19,
    color: colors.ink2,
    marginTop: 2,
  },
  risk: { fontFamily: fonts.sans, fontSize: 10, color: '#8A5B12', marginTop: 6 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: colors.rule2,
    borderStyle: 'dashed',
    marginTop: space.md,
    paddingTop: 10,
  },
  detail: { fontFamily: fonts.sans, fontSize: 11.5, color: colors.green },
  chevron: { fontSize: 16, color: colors.green, marginLeft: 4, marginTop: -2 },
  waitCard: { marginTop: 18, marginBottom: 14, backgroundColor: '#FBF7EC', borderStyle: 'dashed' },
  waitTitle: { fontFamily: fonts.serif, fontSize: 15, color: colors.ink },
  waitBody: { fontFamily: fonts.sans, fontSize: 11.5, lineHeight: 19, color: colors.ink2, marginTop: 6 },
  waitRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 12 },
  waitLabel: { fontFamily: fonts.sans, fontSize: 11.5, color: colors.ink2 },
});
