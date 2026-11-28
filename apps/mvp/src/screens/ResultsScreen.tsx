import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Plan, PriceMode, SearchResult } from '@deal/domain';
import { colors, fonts } from '@deal/ui';
import {
  Body,
  Button,
  Caption,
  PlanCard,
  PriceText,
  ReceiptCard,
  SegmentControl,
  Tag,
  Title,
} from '@deal/ui';

interface Props {
  result: SearchResult;
  mode: PriceMode;
  dataSource: 'real' | 'mock' | null;
  warnings?: string[];
  onChangeMode: (mode: PriceMode) => void;
  onOpenPlan: (plan: Plan) => void;
  onBack: () => void;
  onRestart: () => void;
}

export function ResultsScreen({
  result,
  mode,
  dataSource,
  warnings = [],
  onChangeMode,
  onOpenPlan,
  onBack,
  onRestart,
}: Props) {
  const buyable = result.plans.filter((plan) => !plan.isWaitPlan);
  const lowest = mode === 'mine' ? result.summary.lowestMine : result.summary.lowestPublic;
  const difference = result.summary.lowestPublic - result.summary.lowestMine;

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Pressable onPress={onBack} accessibilityRole="button" hitSlop={8}>
          <Caption style={{ color: colors.green }}>← 重新输入</Caption>
        </Pressable>
        <Title style={styles.headerTitle}>全网比价</Title>
        <Pressable onPress={onRestart} accessibilityRole="button" hitSlop={8}>
          <Caption style={{ color: colors.green }}>换一个</Caption>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ReceiptCard>
          <View style={styles.productRow}>
            <View style={styles.thumb}>
              <Text style={styles.thumbText}>{result.entity.model.replace(/[^0-9A-Za-z]/g, '').slice(0, 3)}</Text>
            </View>
            <View style={styles.productBody}>
              <Body style={styles.productName}>{result.entity.name}</Body>
              <Caption>{result.entity.spec}</Caption>
            </View>
            <View style={styles.tagStack}>
              <Tag
                label={dataSource === 'real' ? '真实接口' : '演示数据'}
                tone={dataSource === 'real' ? 'good' : 'warn'}
              />
              <Tag label={`${result.summary.platformCount} 个平台`} tone="good" />
            </View>
          </View>
          <View style={styles.metaRow}>
            <Caption>{buyable.length} 个可买方案</Caption>
            <Caption>{result.summary.historyAvailable ? '历史价已接入' : '历史价待接入'}</Caption>
          </View>
          {warnings.length > 0 ? (
            <Caption style={styles.warning} numberOfLines={2}>
              {warnings[0]}
            </Caption>
          ) : null}
        </ReceiptCard>

        <View style={styles.modeRow}>
          <SegmentControl
            options={[
              { value: 'public', label: '公开到手价' },
              { value: 'mine', label: '我的到手价' },
            ]}
            value={mode}
            onChange={onChangeMode}
          />
          {mode === 'mine' && difference > 0 ? (
            <Caption style={styles.diff}>比公开价低 ¥{difference}</Caption>
          ) : null}
        </View>
        <Caption style={styles.modeNote}>
          「我的到手价」按你填写的 88VIP / PLUS 身份估算；带「公开」为平台通用券后价。
        </Caption>

        {result.plans.map((plan) => (
          <Pressable key={plan.id} onPress={() => onOpenPlan(plan)} accessibilityRole="button">
            <PlanCard plan={plan} mode={mode} />
          </Pressable>
        ))}

        <Caption style={styles.footer}>
          价格为预估值 · 以平台结算页为准{'\n'}
          通过购买链接成交，我们可能获得佣金；排序不以佣金为唯一依据
        </Caption>
      </ScrollView>

      <View style={styles.sticky}>
        <View>
          <Caption>最低{mode === 'mine' ? '我的' : '公开'}到手价</Caption>
          <PriceText amount={lowest} size={24} color={colors.green} />
        </View>
        <Button label="重新比价" onPress={onRestart} style={styles.stickyBtn} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    height: 52,
  },
  headerTitle: { fontSize: 16, letterSpacing: 1 },
  content: { paddingHorizontal: 18, paddingBottom: 120 },
  productRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: {
    width: 42,
    height: 42,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbText: { color: colors.paper, fontFamily: fonts.mono, fontSize: 10 },
  productBody: { flex: 1 },
  productName: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  tagStack: { alignItems: 'flex-end', gap: 4 },
  warning: { marginTop: 8, color: '#8A5B12', lineHeight: 16 },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  diff: { color: colors.green },
  modeNote: { marginTop: 6, marginBottom: 2, lineHeight: 17 },
  footer: { textAlign: 'center', marginTop: 18, lineHeight: 17 },
  sticky: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 16,
    backgroundColor: colors.paper,
    borderTopWidth: 1,
    borderTopColor: colors.rule2,
  },
  stickyBtn: { minWidth: 118 },
});
