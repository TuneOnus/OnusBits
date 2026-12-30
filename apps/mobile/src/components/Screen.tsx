import type { ReactNode } from 'react';
import { Alert, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, type Href } from 'expo-router';
import { Icon, T, Tap, type Glyph, useUI } from '@/theme/ui';
import { Language } from './Library';

export function goBack(home: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(home);
}

/** Asks before something is lost. A browser has no native alert, so it gets its own. */
export function confirmLoss(title: string, text: string, yes: string, run: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(title + '\n' + text)) run();
    return;
  }
  Alert.alert(title, text, [
    { text: 'Stay', style: 'cancel' },
    { text: yes, style: 'destructive', onPress: run },
  ]);
}

/** A page opened over the tabs: a way back, the language and the content. */
export function Screen({ home, title, children }: { home: Href; title?: string; children: ReactNode }) {
  const { ui } = useUI();
  return (
    <SafeAreaView style={ui.page}>
      <View style={{ ...ui.body, ...ui.between, paddingTop: 6, paddingBottom: 6 }}>
        <Tap label="Back" onPress={() => goBack(home)} style={{ padding: 10, marginLeft: -10 }}>
          <Icon name="arrow-left" />
        </Tap>
        <Language />
      </View>
      <ScrollView contentContainerStyle={ui.body} keyboardShouldPersistTaps="handled">
        {title && (
          <T bold size={27}>
            {title}
          </T>
        )}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Row({
  icon,
  title,
  text,
  onPress,
  done,
}: {
  icon?: Glyph;
  title: string;
  text?: string;
  onPress: () => void;
  done?: boolean;
}) {
  const { ui, green, muted } = useUI();
  return (
    <Tap onPress={onPress} style={{ ...ui.card, ...ui.row }}>
      {done ? <Icon name="check-circle" color={green} /> : icon && <Icon name={icon} color={green} />}
      <View style={ui.fill}>
        <T bold>{title}</T>
        {!!text && (
          <T size={14} color={muted}>
            {text}
          </T>
        )}
      </View>
      <Icon name="chevron-right" color={muted} />
    </Tap>
  );
}

export function Bar({ done, of, label }: { done: number; of: number; label: string }) {
  const { line, green } = useUI();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: of, now: done }}
      style={{ height: 7, borderRadius: 4, backgroundColor: line, overflow: 'hidden' }}
    >
      <View
        style={{
          height: 7,
          borderRadius: 4,
          backgroundColor: green,
          width: `${of ? Math.round((100 * done) / of) : 0}%`,
        }}
      />
    </View>
  );
}

export function Chips<V extends string>({
  options,
  value,
  onPick,
  small = false,
}: {
  options: readonly (readonly [V, string])[];
  value: V;
  onPick: (v: V) => void;
  small?: boolean;
}) {
  const { ink, line, surface } = useUI();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ gap: 8 }}
    >
      {options.map(([id, name]) => (
        <Tap
          key={id}
          onPress={() => onPick(id)}
          active={value === id}
          style={{
            borderRadius: 22,
            paddingHorizontal: small ? 12 : 15,
            paddingVertical: small ? 7 : 10,
            borderWidth: 1,
            borderColor: value === id ? ink : line,
            backgroundColor: value === id ? ink : surface,
          }}
        >
          <T size={small ? 13 : 14} bold color={value === id ? surface : ink}>
            {name}
          </T>
        </Tap>
      ))}
    </ScrollView>
  );
}
