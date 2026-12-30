import { View } from 'react-native';
import { Bar, Chips, Screen } from '@/components/Screen';
import { byId } from '@/features/practice/questions';
import { summary } from '@/features/progress/summary';
import { roundsOf } from '@/features/study/guide';
import { Rounds } from '@/features/study/Rounds';
import { learn } from '@/features/study/words';
import { useStudy } from '@/providers/Study';
import { T, useUI } from '@/theme/ui';

export default function Paths() {
  const { muted } = useUI();
  const { tamil, attempts, path: chosen, follow } = useStudy();
  const { latest } = summary(attempts);
  const path = learn.paths.find((p) => p.id === chosen) ?? learn.paths[0];
  const steps = path.steps
    .map((s) => ({ title: s.title, ids: roundsOf(s.questions, (id) => byId.has(id)) }))
    .filter((s) => s.ids.length);
  const all = steps.flatMap((s) => s.ids);
  const good = (ids: string[]) => ids.filter((id) => latest.get(id)).length;
  return (
    <Screen home="/study" title="Level paths">
      <Chips options={learn.paths.map((p) => [p.id, p.name])} value={path.id} onPick={follow} />
      <T>{path.about[tamil ? 'ta' : 'en']}</T>
      <T color={muted} size={14}>
        {good(all)} of {all.length} done. A tick appears when you feel confident after a round.
      </T>
      <Bar done={good(all)} of={all.length} label={path.name + ' path'} />
      {steps.map((s, i) => (
        <View key={s.title} style={{ gap: 10 }}>
          <T bold size={19}>
            {i + 1}. {s.title}
          </T>
          <Rounds ids={s.ids} latest={latest} />
        </View>
      ))}
    </Screen>
  );
}
