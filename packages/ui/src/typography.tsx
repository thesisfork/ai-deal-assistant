import type { ReactNode } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';
import { colors, type as typeToken } from './tokens';

interface TextBaseProps {
  children?: ReactNode;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}

export function Display({ children, style, numberOfLines }: TextBaseProps) {
  return (
    <Text style={[typeToken.display, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

export function Title({ children, style, numberOfLines }: TextBaseProps) {
  return (
    <Text style={[typeToken.title, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

export function Body({ children, style, numberOfLines }: TextBaseProps) {
  return (
    <Text style={[typeToken.body, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

export function Caption({ children, style, numberOfLines }: TextBaseProps) {
  return (
    <Text style={[typeToken.caption, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

interface MonoProps extends TextBaseProps {
  color?: string;
  weight?: TextStyle['fontWeight'];
}

export function Mono({ children, style, numberOfLines, color = colors.ink, weight }: MonoProps) {
  return (
    <Text
      style={[typeToken.mono, { color, fontWeight: weight ?? '400' }, style]}
      numberOfLines={numberOfLines}
    >
      {children}
    </Text>
  );
}
