import { FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { drillById, drills } from '@/features/practice/drills';
import { summary } from '@/features/progress/summary';
import { byId } from '@/features/practice/questions';
import { useStudy } from '@/providers/Study';
import { open } from '@/components/Library';
import { T, Icon, Tap, Button, useUI } from '@/theme/ui';
export default function Progress() {
  const { ui, green, muted, paper, progress, surface } = useUI();
  const { attempts, owner } = useStudy();
  const { week, streak, latest } = summary(attempts);
  const results = [...latest].filter(([id]) => drillById.has(id));
  const solved = results.filter(([, ok]) => ok).length;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={ui.page}>
      <FlatList
        data={attempts}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={ui.body}
        ListHeaderComponent={
          <View style={{ gap: 16 }}>
            <T size={29} bold>
              Progress
            </T>
            <Tap style={{ ...ui.card, ...ui.between }} onPress={() => router.push('/account')}>
              <T bold>{owner || 'Account & sync'}</T>
              <T color={green}>{owner ? 'Sync →' : 'Sign in →'}</T>
            </Tap>
            <View style={{ ...ui.card, backgroundColor: progress, borderColor: green }}>
              <T bold size={23}>
                {streak}-day streak
              </T>
              <View style={ui.between}>
                {week.map(({ label, done }, i) => (
                  <View key={i} style={{ alignItems: 'center', gap: 6 }}>
                    <T size={14}>{label}</T>
                    <View
                      style={{ padding: 6, borderRadius: 18, backgroundColor: done ? green : paper }}
                    >
                      <Icon size={16} name={done ? 'check' : 'minus'} color={done ? surface : muted} />
                    </View>
                  </View>
                ))}
              </View>
              <T size={14}>
                Last 7 days · {attempts.length} total {attempts.length === 1 ? 'round' : 'rounds'}
              </T>
            </View>
            <T>
              {latest.size - results.length} self-reviewed ·{' '}
              {[...latest.values()].filter(Boolean).length - solved} confident
            </T>
            <Tap
              style={ui.card}
              onPress={() => router.navigate({ pathname: '/practice', params: { track: 'quick' } })}
            >
              <T bold>Quick coding</T>
              <T>
                {solved} of {drills.length} solved · {results.length - solved} to retry
              </T>
            </Tap>
            <T size={20} bold>
              Recent rounds
            </T>
          </View>
        }
        ListEmptyComponent={
          <View style={ui.card}>
            <T>Finish a round to start your streak. Your self-ratings stay on this device.</T>
            <Button title="Find a question" onPress={() => router.navigate('/practice')} />
          </View>
        }
        renderItem={({ item }) => (
          <Tap onPress={() => open(item.id)} style={{ ...ui.card, gap: 5 }}>
            <T bold>{byId.get(item.id)?.title}</T>
            <T size={14} color={muted}>
              {new Date(item.time).toLocaleDateString()} ·{' '}
              {drillById.has(item.id)
                ? item.confident
                  ? 'Correct'
                  : 'Incorrect'
                : item.confident
                  ? 'Confident'
                  : 'Needs practice'}
            </T>
          </Tap>
        )}
      />
    </SafeAreaView>
  );
}
