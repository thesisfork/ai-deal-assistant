import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Plan, PriceHistory, PriceMode } from '@deal/domain';
import { PLATFORM_LABEL } from '@deal/domain';
import { colors, fonts } from '@deal/ui';
import {
  Body,
  Breakdown,
  Button,
  Caption,
  PriceText,
  ReceiptCard,
  SectionTitle,
  Sparkline,
  Stamp,
  Tag,
  Title,
} from '@deal/ui';

interface Props {
  plan: Plan | null;
  history: PriceHistory | null;
  mode: PriceMode;
  visible: boolean;
  onClose: () => void;
  onBuy: () => void;
}

export function PlanDetailModal({ plan, history, mode, visible, onClose, onBuy }: Props) {
  if (!plan) return null;
  const total = mode === 'mine' ? plan.mineTotal : plan.publicTotal;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, Platform.OS === 'web' && styles.overlayWeb]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="关闭" />
        <View style={[styles.sheet, Platform.OS === 'web' && styles.sheetWeb]}>
          <View style={styles.sheetHead}>
            <Title style={styles.sheetTitle}>价格明细</Title>
            <Pressable onPress={onClose} accessibilityRole="button" hitSlop={8}>
              <Caption style={{ color: colors.green }}>关闭</Caption>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <ReceiptCard stamp={plan.recommended ? <Stamp label="推荐" tone="green" /> : undefined}>
              <Text style={styles.shop}>
                {PLATFORM_LABEL[plan.platform]} · {plan.shopName} · {plan.deliveryDays <= 1 ? '次日达' : `${plan.deliveryDays} 天到`}
              </Text>
              <Text style={styles.name}>{plan.title}</Text>
              <View style={styles.tagRow}>
                {plan.tags.map((tag) => (
                  <Tag key={tag} label={tag} tone={tag.includes('低') ? 'good' : 'default'} />
                ))}
              </View>

              <View style={styles.breakdown}>
                {plan.isWaitPlan ? (
                  <View>
                    <Body style={styles.waitText}>{plan.recommendReason}</Body>
                    <View style={styles.waitTarget}>
                      <Caption>建议目标价</Caption>
                      <PriceText amount={plan.suggestedTarget ?? plan.total} size={26} color={colors.stamp} />
                    </View>
                  </View>
                ) : (
                  <Breakdown
                    lines={plan.landed.publicLines}
                    extraLines={mode === 'mine' ? plan.landed.mineExtraLines : []}
                    totalLabel={mode === 'mine' ? '我的到手价' : '公开到手价'}
                    total={total}
                    disclaimer={plan.landed.disclaimer}
                  />
                )}
              </View>

              <View style={styles.reason}>
                <Caption style={{ color: colors.green }}>AI 推荐理由</Caption>
                <Body style={styles.reasonText}>{plan.recommendReason}</Body>
              </View>
            </ReceiptCard>

            {history?.available ? (
              <ReceiptCard style={{ marginTop: 14 }}>
                <SectionTitle
                  title="近 90 天价格"
                  right={<Tag label={`${history.currentPercentile}% 分位`} tone="good" />}
                />
                <Sparkline points={history.points} />
                <View style={styles.historyMeta}>
                  <Caption>最低 ¥{history.min90.toLocaleString('zh-CN')}</Caption>
                  <Caption>常卖 ¥{history.modePrice.toLocaleString('zh-CN')}</Caption>
                  <Caption>当前 ¥{(mode === 'mine' ? plan.mineTotal : plan.publicTotal).toLocaleString('zh-CN')}</Caption>
                </View>
              </ReceiptCard>
            ) : (
              <ReceiptCard style={{ marginTop: 14 }}>
                <SectionTitle title="近 90 天价格" right={<Tag label="待接入" tone="warn" />} />
                <Body style={styles.historyEmpty}>
                  真实数据模式暂未接入历史价数据服务（L2）。接入「海纳 / 慢慢买」后展示历史最低、常卖价与分位。
                </Body>
              </ReceiptCard>
            )}

            {plan.risks.length > 0 ? (
              <ReceiptCard style={{ marginTop: 14 }}>
                <SectionTitle title="风险与说明" />
                {plan.risks.map((risk) => (
                  <View key={risk} style={styles.riskRow}>
                    <Text style={styles.riskDot}>·</Text>
                    <Body style={styles.riskText}>{risk}</Body>
                  </View>
                ))}
                <Caption style={styles.riskNote}>价格与优惠为预估值，下单前请以平台结算页为准。</Caption>
              </ReceiptCard>
            ) : null}

            <View style={styles.actions}>
              <Button label="去购买（演示）" onPress={onBuy} />
              <Button label="继续看看" variant="ghost" onPress={onClose} style={{ marginTop: 8 }} />
            </View>
            <Caption style={styles.demoNote}>MVP 演示：不代下单，不代领券，仅展示方案与跳转入口。</Caption>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(10, 18, 14, 0.5)', justifyContent: 'flex-end' },
  overlayWeb: { alignItems: 'center' },
  sheet: {
    backgroundColor: colors.paper,
    maxHeight: '90%',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    paddingBottom: 18,
  },
  sheetWeb: {
    width: 440,
    maxWidth: '100%',
    borderRadius: 10,
    marginBottom: 20,
  },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule2,
  },
  sheetTitle: { fontSize: 16, letterSpacing: 1 },
  content: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 24 },
  shop: { fontFamily: fonts.sans, fontSize: 10.5, letterSpacing: 1, color: colors.green },
  name: { fontFamily: fonts.serif, fontSize: 17, color: colors.ink, marginTop: 4 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  breakdown: { marginTop: 10 },
  waitText: { fontSize: 12.5, lineHeight: 21, color: colors.ink2 },
  waitTarget: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 12 },
  reason: {
    borderTopWidth: 1,
    borderTopColor: colors.rule2,
    borderStyle: 'dashed',
    marginTop: 12,
    paddingTop: 10,
  },
  reasonText: { fontSize: 12, lineHeight: 20, marginTop: 4 },
  historyMeta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  historyEmpty: { fontSize: 11.5, lineHeight: 19, color: colors.ink2, marginTop: 8 },
  riskRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 3 },
  riskDot: { color: colors.green, marginRight: 6, fontSize: 14, lineHeight: 20 },
  riskText: { flex: 1, fontSize: 12, lineHeight: 20 },
  riskNote: { marginTop: 8, lineHeight: 17 },
  actions: { marginTop: 18 },
  demoNote: { textAlign: 'center', marginTop: 12 },
});
