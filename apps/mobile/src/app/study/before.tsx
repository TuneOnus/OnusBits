import { View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Screen } from '@/components/Screen';
import { learn } from '@/features/study/words';
import { useStudy } from '@/providers/Study';
import { Icon, T, Tap, useUI } from '@/theme/ui';

export default function Before() {
  const { ui, green, muted, accent } = useUI();
  const { tamil, before, tick } = useStudy();
  return (
    <Screen home="/study" title="Before you start">
      <T color={muted}>What to know first, with places to learn it. Tick what you know.</T>
      {learn.before.map((b) => {
        const known = before.includes(b.title);
        return (
          <View key={b.title} style={ui.card}>
            <Tap active={known} onPress={() => tick(b.title)} style={ui.row}>
              <Icon name={known ? 'check-square' : 'square'} color={known ? green : muted} />
              <T bold style={ui.fill}>
                {b.title}
              </T>
            </Tap>
            <T>{b.why[tamil ? 'ta' : 'en']}</T>
            <Tap onPress={() => WebBrowser.openBrowserAsync(b.url).catch(() => {})}>
              <T color={accent} bold size={14}>
                {b.link} ↗
              </T>
            </Tap>
          </View>
        );
      })}
    </Screen>
  );
}
