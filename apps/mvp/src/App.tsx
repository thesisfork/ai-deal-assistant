import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Provider as PaperProvider, Snackbar } from 'react-native-paper';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { buildPlans } from '@deal/domain';
import type {
  AgentStep,
  Membership,
  Plan,
  PriceMode,
  ProductEntity,
  SearchApiResponse,
  SearchResult,
  UserProfile,
} from '@deal/domain';
import { initialSteps, runMockAgent } from '@deal/agent';
import { colors } from '@deal/ui';
import { PlanDetailModal } from './components/PlanDetailModal';
import { fetchSearch } from './lib/api';
import { InputScreen } from './screens/InputScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import { SearchingScreen } from './screens/SearchingScreen';
import { appTheme } from './theme';

type Screen = 'input' | 'searching' | 'results';
type DataSource = 'real' | 'mock';

const INITIAL_PROFILE: UserProfile = {
  nickname: '戴维',
  membership: { taobao88Vip: true, jdPlus: true, douyinGold: false },
  newUser: false,
  city: '杭州',
  paymentDiscount: 40,
};

const PLATFORM_STEPS: Array<{ id: 'taobao' | 'jd' | 'pdd'; label: string }> = [
  { id: 'taobao', label: '搜索淘宝 / 天猫' },
  { id: 'jd', label: '搜索京东' },
  { id: 'pdd', label: '搜索拼多多' },
];

function AppContent() {
  const [screen, setScreen] = useState<Screen>('input');
  const [input, setInput] = useState('Sony WH-1000XM6 黑色，帮我看看哪里便宜');
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [entity, setEntity] = useState<ProductEntity | null>(null);
  const [steps, setSteps] = useState<AgentStep[]>(initialSteps());
  const [thoughts, setThoughts] = useState<string[]>([]);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [mode, setMode] = useState<PriceMode>('mine');
  const [dataSource, setDataSource] = useState<DataSource | null>(null);
  const [sourceWarnings, setSourceWarnings] = useState<string[]>([]);
  const [detailPlan, setDetailPlan] = useState<Plan | null>(null);
  const [snack, setSnack] = useState('');
  const [busy, setBusy] = useState(false);
  const runIdRef = useRef(0);

  const applyApiResult = useCallback(
    (response: SearchApiResponse, runId: number) => {
      if (runId !== runIdRef.current) return;
      const { result: searchResult, meta } = response;
      setDataSource(meta.mode);
      setSourceWarnings(meta.warnings);
      setEntity(searchResult.entity);
      setResult(searchResult);
      setThoughts(meta.thoughts);

      const nextSteps: AgentStep[] = [
        {
          id: 'understand',
          label: '识别商品',
          status: 'done',
          detail: searchResult.entity.name.slice(0, 18) || '已确认',
        },
      ];
      for (const platform of PLATFORM_STEPS) {
        const count = meta.platforms[platform.id];
        nextSteps.push({
          id: platform.id,
          label: platform.label,
          status: 'done',
          detail: count === undefined ? '未配置凭据' : `${count} 个报价`,
        });
      }
      nextSteps.push({
        id: 'compare',
        label: '计算到手价',
        status: 'done',
        detail: `已算清 ${searchResult.offers.length} 个到手价`,
      });
      nextSteps.push({
        id: 'plan',
        label: '生成购买方案',
        status: 'done',
        detail: `${searchResult.plans.filter((plan) => !plan.isWaitPlan).length} 个方案`,
      });
      setSteps(nextSteps);

      const hasMember = profile.membership.taobao88Vip || profile.membership.jdPlus;
      setMode(hasMember ? 'mine' : 'public');
      setTimeout(() => {
        if (runId === runIdRef.current) setScreen('results');
      }, 420);
    },
    [profile.membership.jdPlus, profile.membership.taobao88Vip],
  );

  const runSearch = useCallback(async () => {
    const query = input.trim();
    if (!query) {
      setSnack('先给我一个商品链接、截图或名字');
      return;
    }
    if (busy) return;

    const runId = runIdRef.current + 1;
    runIdRef.current = runId;
    setBusy(true);
    setScreen('searching');
    setSteps(initialSteps());
    setThoughts(['正在连接数据服务…']);
    setResult(null);
    setEntity(null);
    setDataSource(null);
    setSourceWarnings([]);

    // 1) 优先调用本地 API（真实联盟适配层；未配置凭据时 API 返回演示数据）
    try {
      const response = await fetchSearch(query, profile);
      if (runId !== runIdRef.current) return;
      applyApiResult(response, runId);
      setBusy(false);
      return;
    } catch (apiError) {
      if (runId !== runIdRef.current) return;
      const message = (apiError as Error).message;
      setThoughts([`本地 API 不可用：${message}`, '已切换本地演示数据']);
      setSourceWarnings([`API 未连接（${message}）`]);
    }

    // 2) 回退：内置 mock Agent（离线可用）
    setDataSource('mock');
    let latest: SearchResult | null = null;
    try {
      for await (const event of runMockAgent(query, profile, { stepDelayMs: 380 })) {
        if (runId !== runIdRef.current) return;
        if (event.type === 'thought') {
          setThoughts((prev) => [...prev, event.text]);
        } else if (event.type === 'entity') {
          setEntity(event.entity);
        } else if (event.type === 'step') {
          setSteps((prev) =>
            prev.map((item) => (item.id === event.step.id ? { ...item, ...event.step } : item)),
          );
        } else if (event.type === 'result') {
          latest = event.result;
          setResult(event.result);
        } else if (event.type === 'error') {
          setSnack(event.message);
        }
      }
      if (runId !== runIdRef.current) return;
      if (latest) {
        const hasMember = profile.membership.taobao88Vip || profile.membership.jdPlus;
        setMode(hasMember ? 'mine' : 'public');
        setTimeout(() => {
          if (runId === runIdRef.current) setScreen('results');
        }, 420);
      }
    } catch {
      setSnack('比价失败，请重试');
      setScreen('input');
    } finally {
      if (runId === runIdRef.current) setBusy(false);
    }
  }, [applyApiResult, busy, input, profile]);

  const cancelSearch = useCallback(() => {
    runIdRef.current += 1;
    setBusy(false);
    setScreen('input');
  }, []);

  const toggleMember = useCallback((key: keyof Membership) => {
    setProfile((prev) => ({
      ...prev,
      membership: { ...prev.membership, [key]: !prev.membership[key] },
    }));
  }, []);

  // 身份变化后，用既有报价重算方案（不重新搜索）
  useEffect(() => {
    setResult((prev) => {
      if (!prev) return prev;
      const rebuilt = buildPlans(prev.entity, prev.offers, profile, prev.history);
      return { ...prev, plans: rebuilt.plans, summary: rebuilt.summary };
    });
  }, [profile]);

  const restart = useCallback(() => {
    runIdRef.current += 1;
    setBusy(false);
    setResult(null);
    setEntity(null);
    setDataSource(null);
    setSourceWarnings([]);
    setScreen('input');
  }, []);

  const isWeb = Platform.OS === 'web';

  return (
    <View style={[styles.root, isWeb && styles.rootWeb]}>
      <View style={[styles.shell, isWeb && styles.shellWeb]}>
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          {screen === 'input' ? (
            <InputScreen
              value={input}
              onChangeText={setInput}
              onStart={runSearch}
              profile={profile}
              onToggleMember={toggleMember}
              onOpenAbout={() =>
                setSnack('数据源：本地 API（淘宝联盟/京东联盟/多多进宝）；未配置凭据时自动使用演示数据。')
              }
            />
          ) : null}

          {screen === 'searching' ? (
            <SearchingScreen
              entity={entity}
              steps={steps}
              thoughts={thoughts}
              onCancel={cancelSearch}
            />
          ) : null}

          {screen === 'results' && result ? (
            <ResultsScreen
              result={result}
              mode={mode}
              dataSource={dataSource}
              warnings={sourceWarnings}
              onChangeMode={setMode}
              onOpenPlan={setDetailPlan}
              onBack={restart}
              onRestart={restart}
            />
          ) : null}
        </SafeAreaView>

        <PlanDetailModal
          plan={detailPlan}
          history={result?.history ?? null}
          mode={mode}
          visible={Boolean(detailPlan)}
          onClose={() => setDetailPlan(null)}
          onBuy={() => {
            setDetailPlan(null);
            setSnack('演示：将跳转平台购买页（不代下单、不代领券）');
          }}
        />

        <Snackbar visible={Boolean(snack)} onDismiss={() => setSnack('')} duration={2400} style={styles.snack}>
          {snack}
        </Snackbar>
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={appTheme}>
        <StatusBar style="dark" />
        <AppContent />
      </PaperProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  rootWeb: {
    backgroundColor: colors.desk,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  shell: { flex: 1, width: '100%', backgroundColor: colors.paper },
  shellWeb: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    width: 440,
    height: 860,
    borderWidth: 10,
    borderColor: '#0C1712',
    borderRadius: 30,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOpacity: 0.5,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 20 },
  },
  safe: { flex: 1 },
  snack: { marginHorizontal: 12, marginBottom: 8, borderRadius: 2 },
});
