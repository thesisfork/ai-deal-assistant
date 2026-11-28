import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Switch, TextInput } from 'react-native-paper';
import type { UserProfile } from '@deal/domain';
import { colors, fonts } from '@deal/ui';
import {
  Body,
  Button,
  Caption,
  ChipButton,
  Display,
  Mono,
  ReceiptCard,
  SectionTitle,
  Title,
} from '@deal/ui';

const SAMPLES = ['Sony WH-1000XM6', '戴森 V15', 'iPhone 17 256G'];

interface Props {
  value: string;
  onChangeText: (text: string) => void;
  onStart: () => void;
  profile: UserProfile;
  onToggleMember: (key: 'taobao88Vip' | 'jdPlus') => void;
  onOpenAbout: () => void;
}

export function InputScreen({ value, onChangeText, onStart, profile, onToggleMember, onOpenAbout }: Props) {
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.brandRow}>
        <View style={styles.seal}>
          <Text style={styles.sealText}>好价</Text>
        </View>
        <Title style={styles.brandName}>好价助手</Title>
        <Pressable onPress={onOpenAbout} accessibilityRole="button">
          <Caption style={{ color: colors.green }}>关于</Caption>
        </Pressable>
      </View>

      <Display style={styles.display}>这个，值得买吗？</Display>
      <Body style={styles.lede}>
        发我链接、截图或名字。{'\n'}我把全网到手价算给你看，不合适就替你盯着。
      </Body>

      <ReceiptCard>
        <Caption style={styles.fieldLabel}>粘贴链接、淘口令，或直接说商品名</Caption>
        <TextInput
          mode="outlined"
          dense
          multiline
          value={value}
          onChangeText={onChangeText}
          placeholder="例：Sony WH-1000XM6 黑色，帮我看看哪里便宜"
          style={styles.input}
          outlineColor={colors.rule2}
          activeOutlineColor={colors.green}
          textColor={colors.ink}
        />
        <View style={styles.chips}>
          <Caption style={{ marginRight: 4 }}>试试</Caption>
          {SAMPLES.map((sample) => (
            <ChipButton key={sample} label={sample} onPress={() => onChangeText(sample)} />
          ))}
        </View>
        <Button label="开始比价" onPress={onStart} />
        <Caption style={styles.tinyCenter}>
          数据源：本地 API（淘宝/京东/多多联盟；未配置凭据时自动用演示数据）
        </Caption>
      </ReceiptCard>

      <SectionTitle title="身份档案" right={<Caption>影响「我的到手价」</Caption>} />
      <ReceiptCard>
        <View style={styles.profileRow}>
          <View style={styles.profileText}>
            <Body style={styles.profileLabel}>淘宝 88VIP</Body>
            <Caption>会员券计入我的到手价</Caption>
          </View>
          <Switch
            value={profile.membership.taobao88Vip}
            onValueChange={() => onToggleMember('taobao88Vip')}
            color={colors.green}
          />
        </View>
        <View style={styles.rowDivider} />
        <View style={styles.profileRow}>
          <View style={styles.profileText}>
            <Body style={styles.profileLabel}>京东 PLUS</Body>
            <Caption>PLUS 专享券计入我的到手价</Caption>
          </View>
          <Switch
            value={profile.membership.jdPlus}
            onValueChange={() => onToggleMember('jdPlus')}
            color={colors.green}
          />
        </View>
        <View style={styles.rowDivider} />
        <View style={styles.profileRow}>
          <Body style={styles.profileLabel}>收货城市</Body>
          <Mono style={{ fontSize: 12 }} color={colors.ink2}>
            {profile.city}（国补可用）
          </Mono>
        </View>
      </ReceiptCard>

      <View style={styles.stat}>
        <View style={styles.statSide}>
          <Mono style={styles.statNumber} color={colors.green}>
            ¥1,286
          </Mono>
          <View>
            <Body style={styles.statTitle}>本月为你省下</Body>
            <Caption>12 次比价 · 3 个监控 · 1 次核价</Caption>
          </View>
        </View>
      </View>

      <Caption style={styles.footer}>
        价格来自官方联盟与授权数据（演示为 mock）· 以结算页为准{'\n'}
        AI 生成的推荐理由与价格解读已带标识 · 含推广佣金链接
      </Caption>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 18, paddingBottom: 32 },
  brandRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 9 },
  seal: {
    width: 28,
    height: 28,
    borderWidth: 1.5,
    borderColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealText: { fontFamily: fonts.serif, fontSize: 11, fontWeight: '700', color: colors.green },
  brandName: { flex: 1, fontSize: 17, letterSpacing: 1.5 },
  display: { marginTop: 18, marginBottom: 8 },
  lede: { fontSize: 13, lineHeight: 22, marginBottom: 16 },
  fieldLabel: { marginBottom: 6 },
  input: { backgroundColor: '#F7F6EE', minHeight: 84, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginBottom: 6 },
  tinyCenter: { textAlign: 'center', marginTop: 8 },
  profileRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  profileText: { flex: 1 },
  profileLabel: { fontSize: 12.5, color: colors.ink },
  rowDivider: { height: 1, backgroundColor: colors.rule2 },
  stat: {
    marginTop: 20,
    borderWidth: 1,
    borderColor: colors.rule,
    borderLeftWidth: 3,
    borderLeftColor: colors.green,
    backgroundColor: 'rgba(252,251,244,0.55)',
    padding: 14,
  },
  statSide: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  statNumber: { fontSize: 26 },
  statTitle: { fontSize: 11, letterSpacing: 1, color: colors.ink },
  footer: { textAlign: 'center', marginTop: 22, lineHeight: 17 },
});
