import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { resultFor } from '@/features/study/guide';
import { learn } from '@/features/study/words';
import { useStudy } from '@/providers/Study';
import { Button, T, Tap, useUI } from '@/theme/ui';

export default function Level() {
  const { ui, muted, green, progress } = useUI();
  const { tamil, follow } = useStudy();
  const [answers, set] = useState<number[]>([]);
  const lang = tamil ? 'ta' : 'en';
  const { guide, paths } = learn;
  const q = guide.questions[answers.length];
  const result = resultFor(guide, answers);
  const name = paths.find((p) => p.id === result.path)!.name;
  return (
    <Screen home="/study" title="Find your level">
      {q ? (
        <>
          <T color={muted}>
            Question {answers.length + 1} of {guide.questions.length}
          </T>
          <T bold size={21}>
            {q.ask[lang]}
          </T>
          {q.options.map((o, i) => (
            <Tap key={i} style={ui.card} onPress={() => set([...answers, i])}>
              <T>{o[lang]}</T>
            </Tap>
          ))}
        </>
      ) : (
        <View style={{ ...ui.card, backgroundColor: progress, borderColor: green }}>
          <T bold size={22}>
            Your level: {name}
          </T>
          <T>{result.say[lang]}</T>
          <Button
            title={`Open the ${name} path`}
            onPress={() => {
              follow(result.path);
              router.replace('/study/paths');
            }}
          />
        </View>
      )}
      {answers.length > 0 && (
        <View style={ui.between}>
          <Tap onPress={() => set(answers.slice(0, -1))} style={{ padding: 8 }}>
            <T bold>Previous question</T>
          </Tap>
          <Tap onPress={() => set([])} style={{ padding: 8 }}>
            <T bold>Start again</T>
          </Tap>
        </View>
      )}
    </Screen>
  );
}
