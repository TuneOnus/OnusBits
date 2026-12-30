import { type ComponentProps, type ReactNode } from 'react';
import { Text, View, Pressable, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useAppearance } from './Appearance';
export const charcoal = '#232622',
  orange = '#ff793f';
export type Glyph = ComponentProps<typeof Feather>['name'];
export function Icon({ name, color, size = 20 }: { name: Glyph; color?: string; size?: number }) {
  const { colors } = useAppearance();
  return <Feather name={name} size={size} color={color ?? colors.ink} />;
}
export function T({
  children,
  size = 16,
  color,
  bold = false,
  style,
  lines,
}: {
  children: ReactNode;
  size?: number;
  color?: string;
  bold?: boolean;
  style?: TextStyle;
  lines?: number;
}) {
  const { colors } = useAppearance();
  const body = colors.reading && !bold && size >= 16;
  const fontSize = body ? size + 2 : size;
  return (
    <Text
      numberOfLines={lines}
      style={[
        {
          fontSize,
          lineHeight: Math.round(fontSize * (bold ? 1.22 : body ? 1.65 : 1.43)),
          color: color ?? colors.ink,
          fontFamily: bold ? 'Bold' : 'Regular',
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function useUI() {
  const { colors } = useAppearance();
  const { paper, line, surface } = colors;
  const ui = StyleSheet.create({
    page: { flex: 1, backgroundColor: paper },
    body: {
      width: '100%',
      maxWidth: 660,
      alignSelf: 'center',
      paddingHorizontal: 20,
      paddingTop: 14,
      paddingBottom: 28,
      gap: 18,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    card: {
      padding: 16,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: line,
      backgroundColor: surface,
      gap: 12,
    },
    fill: { flex: 1 },
  });
  return { ...colors, ui };
}
export function Tap({
  children,
  onPress,
  style,
  label,
  active,
}: {
  children: ReactNode;
  onPress: () => void;
  style?: ViewStyle;
  label?: string;
  active?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [style, pressed && { opacity: 0.65 }]}
    >
      {children}
    </Pressable>
  );
}
export function Button({
  title,
  onPress,
  secondary = false,
  style,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  style?: ViewStyle;
}) {
  const { ui, ink, surface } = useUI();
  return (
    <Tap
      onPress={onPress}
      style={{
        ...ui.row,
        backgroundColor: secondary ? surface : ink,
        borderWidth: 1,
        borderColor: ink,
        minHeight: 50,
        borderRadius: 13,
        justifyContent: 'center',
        paddingHorizontal: 14,
        ...style,
      }}
    >
      <T bold color={secondary ? ink : surface}>
        {title}
      </T>
      {!secondary && <Icon name="arrow-right" color={surface} size={18} />}
    </Tap>
  );
}
export function Tile({ name, bg }: { name: Glyph; bg: string }) {
  return (
    <View
      style={{
        backgroundColor: bg,
        width: 44,
        height: 44,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={name} color={charcoal} size={22} />
    </View>
  );
}
