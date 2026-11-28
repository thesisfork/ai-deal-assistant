import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { AgentStep, ProductEntity } from '@deal/domain';
import { colors, fonts } from '@deal/ui';
import { Body, Caption, ReceiptCard, SectionTitle, StepList, Tag, Title } from '@deal/ui';

interface Props {
  entity: ProductEntity | null;
  steps: AgentStep[];
  thoughts: string[];
  onCancel: () => void;
}

export function SearchingScreen({ entity, steps, thoughts, onCancel }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8}>
          <Caption style={{ color: colors.green }}>取消</Caption>
        </Pressable>
        <Title style={styles.headerTitle}>正在算价</Title>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ReceiptCard>
          <View style={styles.productRow}>
            <View style={styles.thumb}>
              <Text style={styles.thumbText}>{entity?.model.slice(0, 3) ?? '…'}</Text>
            </View>
            <View style={styles.productBody}>
              <Body style={styles.productName}>{entity?.name ?? '正在识别商品…'}</Body>
              <Caption>{entity?.spec ?? '多模态识别中'}</Caption>
            </View>
            {entity ? <Tag label={`${Math.round(entity.confidence * 100)}% 把握`} tone="good" /> : null}
          </View>
        </ReceiptCard>

        <SectionTitle title="AI 工作流" right={<Caption>3 平台 · 实时搜价</Caption>} />
        <ReceiptCard>
          <StepList steps={steps} />
        </ReceiptCard>

        <SectionTitle title="AI 在做什么" />
        <ReceiptCard>
          {thoughts.length === 0 ? (
            <View style={styles.thinking}>
              <ActivityIndicator size="small" color={colors.green} />
              <Caption>正在理解你的输入…</Caption>
            </View>
          ) : (
            thoughts.slice(-4).map((thought, index) => (
              <View key={`${index}-${thought}`} style={styles.thoughtRow}>
                <Text style={styles.thoughtDot}>·</Text>
                <Body style={styles.thought}>{thought}</Body>
              </View>
            ))
          )}
        </ReceiptCard>

        <Caption style={styles.note}>只接入官方联盟与授权数据，不爬页面、不代下单。</Caption>
      </ScrollView>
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
  content: { paddingHorizontal: 18, paddingBottom: 32 },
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
  productName: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  thoughtRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 5 },
  thoughtDot: { color: colors.green, fontSize: 14, marginRight: 6, lineHeight: 20 },
  thought: { flex: 1, fontSize: 12, lineHeight: 20 },
  note: { textAlign: 'center', marginTop: 18 },
});
