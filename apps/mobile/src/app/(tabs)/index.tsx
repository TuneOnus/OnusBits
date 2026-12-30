import { useDaily } from '@/features/learn/Daily';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { T, Icon, Tap, Tile, useUI, charcoal, orange } from '@/theme/ui';
import { Language, open, Entry } from '@/components/Library';
import { Desk } from '@/components/Desk';
import { useStudy } from '@/providers/Study';
import { byId, questions, tracks, trackIds } from '@/features/practice/questions';
import { due } from '@/features/progress/next';
import { summary } from '@/features/progress/summary';
import { Row } from '@/components/Screen';
import { QuickStart } from '@/features/practice/QuickRound';
import { ThemePicker } from '@/components/ThemePicker';
export default function Home() {
  const { ui, muted, green, accent, hero, dark } = useUI();
  const { attempts, reading } = useStudy();
  const { streak, latest, revisit } = summary(attempts);
  const overdue = due(attempts);
  const again = overdue.length ? overdue.slice(0, 3) : revisit ? [revisit] : [];
  const starters = [
    'coding/refund-pair',
    'tech/llm-basics/0',
    'system/result-day',
    'behavior/first-job/0',
  ];
  const next =
    starters.find((id) => byId.has(id) && !latest.has(id)) ??
    questions.find((q) => q.track !== 'quick' && !latest.has(q.id))?.id ??
    questions.find((q) => q.track === 'coding')!.id;
  const { daily, complete } = useDaily();
  const q = complete ? byId.get(next)! : daily;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={ui.page}>
      <ScrollView contentContainerStyle={ui.body}>
        <View style={ui.between}>
          <View style={{ ...ui.row, gap: 5 }}>
            <View
              style={{
                backgroundColor: orange,
                borderColor: charcoal,
                borderWidth: 2,
                borderRadius: 11,
                padding: 5,
              }}
            >
              <Icon name="code" color={charcoal} size={22} />
            </View>
            <T bold size={23} style={{ letterSpacing: -1 }}>
              OnusBits
            </T>
          </View>
          <View style={{ ...ui.row, gap: 6 }}>
            <ThemePicker />
            <Language />
          </View>
        </View>
        <View
          style={{
            ...ui.card,
            backgroundColor: hero,
            borderColor: dark ? '#977345' : charcoal,
            borderWidth: 1.7,
            padding: 18,
            gap: 14,
            boxShadow: dark ? '0 4px 0 #090a09' : '0 4px 0 #232622',
          }}
        >
          <View style={{ ...ui.row, gap: 6 }}>
            <Icon name="zap" size={16} />
            <T bold size={12} style={{ letterSpacing: 1.4 }}>
              {complete ? 'DAILY ✓  UP NEXT' : 'DAILY CHALLENGE'}
            </T>
          </View>
          <View style={{ position: 'absolute', right: 4, top: 12, width: '43%', height: 152 }}>
            <Desk />
          </View>
          <View style={{ width: '59%', gap: 9, minHeight: 102, justifyContent: 'center' }}>
            <T bold size={26} style={{ letterSpacing: -0.7 }}>
              {q.title}
            </T>
            <T size={14}>
              {tracks[q.track][0]} · {q.level}
            </T>
          </View>
          <Tap
            onPress={() => open(q.id)}
            style={{ ...ui.between, backgroundColor: charcoal, padding: 14, borderRadius: 12 }}
          >
            <T bold color="white">
              {complete ? 'Start practice' : 'Start challenge'}
            </T>
            <View style={ui.row}>
              <T size={14} color="#eeeadd">
                {q.minutes} min
              </T>
              <Icon name="arrow-right" color="white" />
            </View>
          </Tap>
        </View>
        <Tap onPress={() => router.navigate('/progress')} style={{ ...ui.between, paddingVertical: 6 }}>
          {(
            [
              ['sun', streak, 'Day streak'],
              ['check-circle', latest.size, 'Practiced'],
              [
                'award',
                [...latest].filter(([id, ok]) => ok && byId.get(id)?.track === 'quick').length,
                'Solved',
              ],
            ] as const
          ).map(([name, value, label]) => (
            <View key={label} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
              <View style={{ ...ui.row, gap: 6 }}>
                <Icon name={name} color={name === 'sun' ? accent : green} size={19} />
                <T size={22} bold>
                  {value}
                </T>
              </View>
              <T size={13} color={muted}>
                {label}
              </T>
            </View>
          ))}
        </Tap>
        <QuickStart />
        {reading ? (
          <Row
            icon="book-open"
            title="Continue your lesson"
            text="Pick up where you stopped reading"
            onPress={() => router.push({ pathname: '/courses/lesson', params: { id: reading } })}
          />
        ) : (
          <Row
            icon="compass"
            title="New here? Find your level"
            text="A few questions, then a path to follow"
            onPress={() => router.push('/study/level')}
          />
        )}
        {again.length > 0 && (
          <>
            <T bold size={21}>
              {overdue.length ? `Due today (${overdue.length})` : 'Try again'}
            </T>
            {again.map((id) => (
              <Entry key={id} q={byId.get(id)!} />
            ))}
          </>
        )}
        <View style={ui.between}>
          <T bold size={22}>
            Practice by topic
          </T>
          <Tap onPress={() => router.navigate({ pathname: '/practice', params: { track: 'all' } })}>
            <T bold size={14} color={accent}>
              See all →
            </T>
          </Tap>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {trackIds.map((id) => {
            const [name, icon, bg] = tracks[id];
            const list = questions.filter((q) => q.track === id);
            const count = list.filter((q) => latest.has(q.id)).length;
            return (
              <Tap
                key={id}
                onPress={() => router.navigate({ pathname: '/practice', params: { track: id } })}
                style={{ ...ui.card, flexGrow: 1, flexBasis: '45%', gap: 10, padding: 14 }}
              >
                <View style={ui.between}>
                  <Tile name={icon} bg={bg} />
                  <Icon name="arrow-up-right" size={18} color={muted} />
                </View>
                <View>
                  <T bold size={17}>
                    {name}
                  </T>
                  <T color={muted} size={13}>
                    {count ? count + ' of ' : ''}
                    {list.length} questions
                  </T>
                </View>
              </Tap>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
