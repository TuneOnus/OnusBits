import { Design } from '@/features/learn/Design';
import { Desktop } from '@/features/learn/Desktop';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View, Keyboard } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QuickRound } from '@/features/practice/QuickRound';
import { drillById } from '@/features/practice/drills';
import { Bookmark, Language } from '@/components/Library';
import { T, Tap, Button, Icon, useUI } from '@/theme/ui';
import { byId, tracks, type Question } from '@/features/practice/questions';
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
function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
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
function Session({ q }: { q: Question }) {
  const { ui, ink, green, muted, hint: hintColor, code, dark, reading } = useUI();
  const { tamil, finish } = useStudy();
  const [path, change] = useState<string[]>([]);
  const [answer, write] = useState('');
  const [hint, show] = useState(false);
  const [review, setReview] = useState(false);
  const [timed, start] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const submitted = useRef(false);
  function rate(confident: boolean) {
    if (submitted.current) return;
    submitted.current = true;
    finish(q.id, confident);
    router.replace('/progress');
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
          <T bold size={14} color={green}>
            {tracks[q.track][0]} · {q.level} · {q.minutes} min
          </T>
          <T size={26} bold>
            {review ? 'Review your answer' : q.title}
          </T>
          <T size={17}>{tamil ? q.tamil : q.prompt}</T>
          {q.requirements && (
            <Design path={path} change={change} review={review} requirements={q.requirements} />
          )}
          {q.code && (
            <View style={{ ...ui.card, backgroundColor: code }}>
              <T color="#b9f2d9" bold>
                {q.track === 'coding' ? 'Examples' : 'Code to review'}
              </T>
              <T
                size={14}
                color="white"
                style={{ fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }}
              >
                {q.code}
              </T>
            </View>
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
          ) : (
            <>
              {(q.track === 'behavior' || q.track === 'tech') && (
                <Button
                  title="Start voice interview"
                  onPress={() => router.push({ pathname: '/interview', params: { id: q.id } })}
                />
              )}
              {q.hint && (
                <Tap onPress={() => show(!hint)} style={{ ...ui.card, backgroundColor: hintColor }}>
                  <T bold>{hint ? 'Hide hint' : 'Show a hint'}</T>
                  {hint && <T>{tamil ? q.hint.ta : q.hint.en}</T>}
                </Tap>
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
                  scroll.current?.scrollTo({ y: 0, animated: false });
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
