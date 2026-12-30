import { View } from 'react-native';
import { router } from 'expo-router';
import { type Question, questions } from '@/features/practice/questions';
import { useStudy } from '@/providers/Study';
import { Button, Icon, T, Tap, useUI } from '@/theme/ui';
import { following } from './next';
import { summary } from './summary';

/** After a round is saved: what comes next, without leaving the review. */
export function RoundDone({ q, confident }: { q: Question; confident: boolean }) {
  const { ui, green, progress, hint, muted } = useUI();
  const { attempts } = useStudy();
  const { latest, streak } = summary(attempts);
  const next = following(questions, latest, q);
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ ...ui.card, backgroundColor: confident ? progress : hint }}
    >
      <View style={ui.row}>
        <Icon name="check-circle" color={green} />
        <T bold size={19}>
          Round saved
        </T>
      </View>
      <T>
        {confident ? 'It comes back in a few days to keep it fresh.' : 'It comes back tomorrow.'}{' '}
        {streak}-day streak.
      </T>
      {next && (
        <>
          <Button
            title="Next question"
            onPress={() => router.replace({ pathname: '/round', params: { id: next.id } })}
          />
          <T size={14} color={muted}>
            {next.title} · {next.level}
          </T>
        </>
      )}
      <Tap onPress={() => router.dismissTo('/progress')} style={{ paddingVertical: 6 }}>
        <T bold>View progress</T>
      </Tap>
    </View>
  );
}
