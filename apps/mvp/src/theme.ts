import { MD3LightTheme, type MD3Theme } from 'react-native-paper';
import { colors } from '@deal/ui';

/** 把 Paper 的 Material 主题压到「账本绿 + 小票纸」上 */
export const appTheme: MD3Theme = {
  ...MD3LightTheme,
  roundness: 2,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.green,
    onPrimary: colors.paper,
    primaryContainer: colors.greenSoft,
    onPrimaryContainer: colors.ink,
    secondary: colors.green2,
    onSecondary: colors.paper,
    secondaryContainer: colors.paperDeep,
    onSecondaryContainer: colors.ink,
    background: colors.paper,
    onBackground: colors.ink,
    surface: colors.card,
    onSurface: colors.ink,
    surfaceVariant: colors.paperDeep,
    onSurfaceVariant: colors.ink2,
    outline: colors.rule,
    outlineVariant: colors.rule2,
    error: colors.stamp,
  },
};
