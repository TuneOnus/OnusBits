import { Design } from '@/features/learn/Design';
import { Desktop } from '@/features/learn/Desktop';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View, Keyboard } from 'react-native';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QuickRound } from '@/features/practice/QuickRound';
import { Approaches, CodeBox, Solution } from '@/components/CodeBox';
import { Bookmark, Language } from '@/components/Library';
import { confirmLoss, goBack } from '@/components/Screen';
import { RoundDone } from '@/features/progress/RoundDone';
import { T, Tap, Button, Icon, useUI } from '@/theme/ui';
import { byId, drillById, tracks, type Question } from '@/features/practice/questions';
import { useStudy } from '@/providers/Study';

function Clock() {
  const { ui } = useUI();
  const [start] = useState(Date.now);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [start]);
  return (
    <View style={ui.row}>
      <Icon name="clock" size={16} />
      <T size={15}>
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
      </T>
    </View>
  );
}
const close = () => goBack('/');
export default function Round() {
  const { ui } = useUI();
  const { id } = useLocalSearchParams<{ id: string }>();
  const drill = drillById.get(id);
  if (drill) return <QuickRound key={id} drill={drill} close={close} />;
  const q = byId.get(id);
  return q ? (
    <Session key={id} q={q} />
  ) : (
    <SafeAreaView style={ui.body}>
      <T>Question unavailable.</T>
      <Button title="Go back" onPress={close} />
    </SafeAreaView>
  );
}
function Points({ title, points }: { title: string; points: string[] }) {
  const { ui } = useUI();
  return (
    <View style={ui.card}>
      <T bold>{title}</T>
      {points.map((p) => (
        <T key={p} size={15}>
          • {p}
        </T>
      ))}
    </View>
  );
}
function Session({ q }: { q: Question }) {
  const { ui, ink, green, muted, hint: hintColor, dark, reading } = useUI();
  const { tamil, finish } = useStudy();
  const [path, change] = useState<string[]>([]);
  const [answer, write] = useState('');
  const [shown, show] = useState(0);
  const [review, setReview] = useState(false);
  const [timed, start] = useState(false);
  const [rated, setRated] = useState<boolean | null>(null);
  const [left, leave] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const submitted = useRef(false);
  const lang = tamil ? 'ta' : 'en';
  const hints = q.hints ?? [];
  const work = answer.trim() !== '' || path.length > 0;
  usePreventRemove(work && rated === null && !left, ({ repeat }) =>
    confirmLoss('Leave this round?', 'Your answer is not saved.', 'Leave', () => {
      leave(true);
      repeat();
    }),
  );
  const top = () => scroll.current?.scrollTo({ y: 0, animated: false });
  function rate(confident: boolean) {
    if (submitted.current) return;
    submitted.current = true;
    finish(q.id, confident);
    setRated(confident);
    top();
  }
  return (
    <SafeAreaView style={ui.page}>
      <KeyboardAvoidingView style={ui.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ ...ui.body, ...ui.between, paddingTop: 6, paddingBottom: 6 }}>
          <Tap label="Back" onPress={close} style={{ padding: 10 }}>
            <Icon name="arrow-left" />
          </Tap>
          {timed && !review && <Clock />}
          <Language />
          <Bookmark id={q.id} />
        </View>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={ui.body}>
          {rated !== null && <RoundDone q={q} confident={rated} />}
          <T bold size={14} color={green}>
            {tracks[q.track][0]} · {q.level} · {q.minutes} min
          </T>
          <T size={26} bold>
            {review && rated === null ? 'Review your answer' : q.title}
          </T>
          <T size={17}>{tamil ? q.tamil : q.prompt}</T>
          {!review && q.track !== 'system' && q.requirements && (
            <Points title="What it must do" points={q.requirements} />
          )}
          {!review && !!q.facts?.length && (
            <Points title={q.track === 'system' ? 'The numbers' : 'Limits'} points={q.facts} />
          )}
          {q.track === 'system' && (
            <Design path={path} change={change} review={review} requirements={q.requirements ?? []} />
          )}
          {q.code && (
            <CodeBox
              title={q.track === 'coding' ? 'Examples' : 'Code to review'}
              code={q.code}
              numbered={q.track === 'review'}
            />
          )}
          {review ? (
            <>
              {answer.trim() !== '' && (
                <View style={ui.card}>
                  <T bold>Your notes</T>
                  <T>{answer}</T>
                </View>
              )}
              <T bold size={20}>
                {q.track === 'build' ? 'Pitfalls to watch for' : 'Points to check'}
              </T>
              {(tamil ? q.reviewTa : q.review).map((point, i) => (
                <View key={i} style={{ ...ui.row, alignItems: 'flex-start' }}>
                  <Icon name="check-circle" size={19} color={green} />
                  <T style={ui.fill}>{point}</T>
                </View>
              ))}
              {q.cost && (
                <T>
                  Aim for <T bold>{q.cost.time}</T> time and <T bold>{q.cost.space}</T> space.
                </T>
              )}
              {q.solution && <Solution code={q.solution} />}
              {!!q.approaches?.length && <Approaches ways={q.approaches} lang={lang} />}
              {!!q.after?.points.length && (
                <Points title={q.after.title} points={q.after.points.map((p) => p[lang])} />
              )}
              {rated === null && (
                <>
                  <T color={muted} size={14}>
                    Rate yourself to save this round. Your notes are discarded.
                  </T>
                  <Button title="I feel confident" onPress={() => rate(true)} />
                  <Button secondary title="I need more practice" onPress={() => rate(false)} />
                  <Tap onPress={() => setReview(false)}>
                    <T bold style={{ textAlign: 'center' }}>
                      Edit my answer
                    </T>
                  </Tap>
                </>
              )}
            </>
          ) : (
            <>
              {(q.track === 'behavior' || q.track === 'tech') && (
                <Button
                  title="Start voice interview"
                  onPress={() => router.push({ pathname: '/interview', params: { id: q.id } })}
                />
              )}
              {hints.length > 0 && (
                <View style={{ ...ui.card, backgroundColor: hintColor }}>
                  {hints.slice(0, shown).map((h, i) => (
                    <T key={i}>
                      {i + 1}. {h[lang]}
                    </T>
                  ))}
                  {shown < hints.length && (
                    <Tap onPress={() => show(shown + 1)}>
                      <T bold>
                        {shown ? 'Show another hint' : 'Show a hint'} ({shown}/{hints.length})
                      </T>
                    </Tap>
                  )}
                </View>
              )}
              {!timed && <Button secondary title="Start rehearsal timer" onPress={() => start(true)} />}
              <T bold size={19}>
                Your answer
              </T>
              <T size={14} color={muted}>
                Answer aloud or jot down your approach. Notes stay here until you leave.
              </T>
              <TextInput
                keyboardAppearance={dark ? 'dark' : 'light'}
                accessibilityLabel="Answer notes"
                placeholder="Write your approach…"
                placeholderTextColor={muted}
                value={answer}
                onChangeText={write}
                multiline
                textAlignVertical="top"
                style={{
                  ...ui.card,
                  minHeight: 140,
                  fontSize: reading ? 18 : 16,
                  lineHeight: reading ? 30 : 23,
                  color: ink,
                }}
              />
              <Button
                title="Review answer"
                onPress={() => {
                  Keyboard.dismiss();
                  setReview(true);
                  start(false);
                  top();
                }}
              />
            </>
          )}
          <Desktop id={q.id} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
