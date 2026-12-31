import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Spans } from '@/features/course/Markdown';
import { inline } from '@/features/course/markdown';
import { byId } from '@/features/practice/questions';
import { summary } from '@/features/progress/summary';
import { roundsOf } from '@/features/study/guide';
import { Rounds } from '@/features/study/Rounds';
import { learn } from '@/features/study/words';
import { useStudy } from '@/providers/Study';
import { T, useUI } from '@/theme/ui';

const parts = [
  ['spot', 'How to recognise it'],
  ['move', 'The key move'],
  ['stop', 'When to stop'],
  ['mistakes', 'Common mistakes'],
] as const;
export default function PatternPage() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { ui, green } = useUI();
  const { tamil, attempts } = useStudy();
  const pattern = learn.patterns.find((p) => p.slug === slug);
  if (!pattern)
    return (
      <Screen home="/study" title="Study guide">
        <T>This pattern is not available now.</T>
      </Screen>
    );
  const ids = roundsOf(pattern.questions, (id) => byId.has(id));
  return (
    <Screen home="/study" title={pattern.name}>
      <T color={green} bold size={14}>
        {pattern.topic}
      </T>
      {parts.map(([key, title]) => (
        <View key={key} style={ui.card}>
          <T bold>{title}</T>
          <T>
            <Spans spans={inline(pattern[key][tamil ? 'ta' : 'en'])} />
          </T>
        </View>
      ))}
      {ids.length > 0 && (
        <>
          <T bold size={20}>
            Practise this pattern
          </T>
          <Rounds ids={ids} latest={summary(attempts).latest} />
        </>
      )}
    </Screen>
  );
}
