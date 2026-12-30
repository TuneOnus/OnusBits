import { useRef, useState, type ComponentRef } from 'react';
import { View, ScrollView, TextInput, KeyboardAvoidingView, Platform, Keyboard } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useStudy } from '@/providers/Study';
import { Language, Bookmark } from '@/components/Library';
import { confirmLoss, goBack } from '@/components/Screen';
import { RoundDone } from '@/features/progress/RoundDone';
import { Button, Tap, Icon, T, useUI } from '@/theme/ui';
import { byId, questions, type Question } from '@/features/practice/questions';
import { useVoice } from '@/features/interview/useVoice';
import { accountEnabled, webRequest } from '@/features/account/client';
import {
  type Review,
  type Turn,
  followUp,
  interviewPayload,
  maxAnswers,
} from '@/features/interview/session';

const back = () => goBack('/learn');
export default function Interview() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [track, select] = useState('tech');
  const { ui, muted, green } = useUI();
  const { tamil } = useStudy();
  const q = id ? byId.get(id) : null;
  if (q && (q.track === 'tech' || q.track === 'behavior')) return <Conversation key={q.id} q={q} />;
  return (
    <SafeAreaView style={ui.page}>
      <ScrollView contentContainerStyle={ui.body}>
        <View style={ui.between}>
          <Tap label="Back" onPress={back} style={{ padding: 10 }}>
            <Icon name="arrow-left" />
          </Tap>
          <Language />
        </View>
        <T bold size={28}>
          Voice interview
        </T>
        <T color={muted}>Pick one prompt. Answer by voice or text, then try up to two follow-ups.</T>
        <View style={ui.row}>
          {['tech', 'behavior'].map((kind, i) => (
            <Tap
              key={kind}
              active={kind === track}
              onPress={() => select(kind)}
              style={{ ...ui.card, flex: 1, borderColor: kind === track ? green : muted }}
            >
              <T bold color={kind === track ? green : muted}>
                {i ? 'Behavioral' : 'Tech talk'}
              </T>
            </Tap>
          ))}
        </View>
        {questions
          .filter((item) => item.track === track)
          .map((item) => (
            <Tap
              key={item.id}
              style={ui.card}
              onPress={() => router.push({ pathname: '/interview', params: { id: item.id } })}
            >
              <View style={ui.between}>
                <T style={ui.fill} color={green} bold size={14}>
                  {item.title}
                </T>
                <Icon name="mic" color={green} size={17} />
              </View>
              <T lines={3}>{tamil ? item.tamil : item.prompt}</T>
            </Tap>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}

type Access = { access: 'ai' | 'needs-code' | 'demo'; freeTier: boolean };
function Conversation({ q }: { q: Question }) {
  const { ui, green, accent, muted, ink, progress, hint, dark, reading } = useUI();
  const { tamil, finish } = useStudy();
  const [draft, write] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [current, setPrompt] = useState('');
  const [done, complete] = useState(false);
  const [busy, wait] = useState(false);
  const [ai, enable] = useState(false);
  const [consent, ask] = useState(false);
  const [access, accessCode] = useState('');
  const [notice, notify] = useState('');
  const [review, report] = useState<Review | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const saved = useRef(false);
  const [rated, setRated] = useState<boolean | null>(null);
  const [left, leave] = useState(false);
  const started = turns.length > 0 || draft.trim() !== '';
  usePreventRemove(started && rated === null && !left, ({ repeat }) =>
    confirmLoss('Leave this interview?', 'Your answers are not saved.', 'Leave', () => {
      leave(true);
      repeat();
    }),
  );
  const voice = useVoice(tamil ? 'ta-IN' : 'en-IN', write);
  const prompt = current || (tamil ? q.tamil : q.prompt);
  const idle = voice.state === 'idle';
  const canSend = idle && !busy && draft.trim().length > 0;
  const index = turns.length / 2;
  const last = index === maxAnswers - 1;
  const field = { ...ui.card, color: ink, fontSize: reading ? 18 : 16 };
  const top = () => scroll.current?.scrollTo({ y: 0, animated: false });
  async function checkAccess() {
    wait(true);
    notify('');
    Keyboard.dismiss();
    try {
      const status = await webRequest<Access>('status', undefined, access);
      if (status.access === 'ai') ask(true);
      else
        notify(
          status.access === 'needs-code'
            ? 'Sign in with access or enter a valid code. Scripted mode is available.'
            : 'AI is unavailable on this server. Scripted mode is available.',
        );
    } catch {
      notify('Unable to check access. Continue with scripted questions.');
    } finally {
      wait(false);
    }
  }
  async function send(end: boolean, previous = false) {
    if (busy || !idle || (previous ? !turns.length : !canSend)) return;
    Keyboard.dismiss();
    const next: Turn[] = previous
      ? turns
      : [...turns, { who: 'interviewer', text: prompt }, { who: 'candidate', text: draft.trim() }];
    const payload = interviewPayload(q, tamil, next);
    let line = followUp(q.track === 'behavior', tamil, index);
    if (ai) {
      wait(true);
      try {
        if (end) {
          const data = await webRequest<{ review: Review | null }>('report', payload, access);
          report(data.review);
          if (!data.review) notify('AI review unavailable. Use the points below for self-review.');
        } else {
          const data = await webRequest<{ say: string; demo: string }>(
            'interviewer',
            { ...payload, stage: 'answer' },
            access,
          );
          if (data.demo) {
            enable(false);
            notify('Switched to scripted follow-ups. No AI score will be given.');
          } else if (data.say?.trim()) line = data.say.slice(0, 4000);
          else throw Error('No follow-up');
        }
      } catch {
        notify('AI request failed. Your answer is still here. Retry or switch to scripted mode.');
        return;
      } finally {
        wait(false);
      }
    }
    setTurns(next);
    write('');
    top();
    if (end) {
      complete(true);
      accessCode('');
    } else setPrompt(line);
  }
  function rate(value: boolean) {
    if (saved.current) return;
    saved.current = true;
    finish(q.id, value);
    setRated(value);
    top();
  }
  return (
    <SafeAreaView style={ui.page}>
      <KeyboardAvoidingView style={ui.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ ...ui.body, ...ui.between, paddingTop: 4, paddingBottom: 4 }}>
          <Tap
            label="Back"
            onPress={() => {
              voice.stop();
              back();
            }}
            style={{ padding: 10 }}
          >
            <Icon name="arrow-left" />
          </Tap>
          {!turns.length && idle && !busy && !draft && !done ? (
            <Language />
          ) : (
            <T size={14}>{tamil ? 'தமிழ்' : 'English'}</T>
          )}
          <Bookmark id={q.id} />
        </View>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ ...ui.body, gap: 14 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={ui.between}>
            <T bold color={green} size={14}>
              {review ? 'AI REVIEW' : done ? 'SELF-REVIEW' : ai ? 'AI INTERVIEW' : 'SCRIPTED INTERVIEW'}
            </T>
            <T color={muted} size={14}>
              {done ? index + ' answered' : index ? 'Follow-up ' + index + ' of 2' : 'Opening question'}
            </T>
          </View>
          <T size={23} bold>
            {q.title}
          </T>
          {!!notice && (
            <View style={{ ...ui.card, backgroundColor: hint }}>
              <T size={14}>{notice}</T>
            </View>
          )}
          {rated !== null && <RoundDone q={q} confident={rated} />}
          {done ? (
            <>
              {review && (
                <View style={ui.card}>
                  <T bold size={19}>
                    Feedback
                  </T>
                  <T>{review.summary}</T>
                  {Object.entries(review.scores).map(([key, value]) => (
                    <T key={key} color={green}>
                      {key} · {value}/100
                    </T>
                  ))}
                  {review.strengths.map((s, i) => (
                    <T key={i}>✓ {s}</T>
                  ))}
                  {review.improvements.map((s, i) => (
                    <T key={i}>→ {s}</T>
                  ))}
                  {!!review.sampleAnswer && (
                    <>
                      <T bold>Example answer</T>
                      <T>{review.sampleAnswer}</T>
                    </>
                  )}
                </View>
              )}
              <View style={{ ...ui.card, backgroundColor: progress }}>
                <T bold size={18}>
                  Points to check
                </T>
                {(tamil ? q.reviewTa : q.review).map((s, i) => (
                  <T key={i}>• {s}</T>
                ))}
              </View>
              {turns.map((t, i) => (
                <T key={i} bold={t.who === 'interviewer'}>
                  {t.text}
                </T>
              ))}
              {rated === null && (
                <>
                  <T color={muted} size={14}>
                    Only your self-rating goes into practice history. The transcript and feedback
                    disappear when you leave.
                  </T>
                  <Button title="I feel confident" onPress={() => rate(true)} />
                  <Button secondary title="I need more practice" onPress={() => rate(false)} />
                </>
              )}
            </>
          ) : (
            <>
              <View style={{ ...ui.card, backgroundColor: progress, padding: 18 }}>
                <T size={20}>{prompt}</T>
                {(idle || voice.state === 'speaking') && !busy && (
                  <Tap onPress={() => voice.speak(prompt)} style={{ ...ui.row, paddingVertical: 8 }}>
                    <Icon name={idle ? 'volume-2' : 'square'} color={green} />
                    <T color={green} bold>
                      {idle ? 'Listen to question' : 'Stop playback'}
                    </T>
                  </Tap>
                )}
              </View>
              <TextInput
                value={draft}
                onChangeText={write}
                editable={idle && !busy}
                keyboardAppearance={dark ? 'dark' : 'light'}
                accessibilityLabel="Interview answer"
                multiline
                textAlignVertical="top"
                maxLength={4000}
                placeholder="Speak or type your answer…"
                placeholderTextColor={muted}
                style={{ ...field, minHeight: 125, lineHeight: reading ? 30 : 23 }}
              />
              <View style={ui.between}>
                {(idle || voice.state === 'listening') && !busy ? (
                  <Tap
                    onPress={() => voice.dictate(draft)}
                    style={{ ...ui.row, ...ui.card, padding: 12 }}
                  >
                    <Icon name={idle ? 'mic' : 'square'} color={idle ? green : accent} />
                    <T bold>{idle ? 'Speak answer' : 'Stop listening'}</T>
                  </Tap>
                ) : (
                  <T color={green}>
                    {busy
                      ? 'Connecting…'
                      : voice.state === 'asking'
                        ? 'Requesting access…'
                        : voice.state === 'speaking'
                          ? 'Playing…'
                          : 'Finishing…'}
                  </T>
                )}
                <T size={13} color={muted}>
                  {draft.length}/4000
                </T>
              </View>
              {!!voice.notice && <T color={accent}>{voice.notice}</T>}
              {canSend && !consent && (
                <>
                  {!last && (
                    <Button
                      title={ai ? 'Send for AI follow-up' : 'Next follow-up'}
                      onPress={() => send(false)}
                    />
                  )}
                  <Button
                    secondary={!last}
                    title={ai ? 'Send for AI review' : 'Finish & review'}
                    onPress={() => send(true)}
                  />
                </>
              )}
              {!busy && idle && !!turns.length && !draft.trim() && (
                <Button
                  secondary
                  title={ai ? 'Send previous answers for AI review' : 'Finish with previous answers'}
                  onPress={() => send(true, true)}
                />
              )}
              <T size={14} color={muted}>
                Your device’s speech service may process audio online. Edit the transcript before
                continuing.{' '}
                {ai
                  ? 'Only submitted text goes to the AI interviewer.'
                  : 'Scripted questions use no AI and keep your answers here.'}
              </T>
              {accountEnabled &&
                !busy &&
                idle &&
                (ai ? (
                  <Button
                    secondary
                    title="Switch to scripted mode"
                    onPress={() => {
                      enable(false);
                      notify('');
                      accessCode('');
                    }}
                  />
                ) : (
                  !turns.length && (
                    <View style={ui.card}>
                      {consent ? (
                        <>
                          <T bold>Use AI for this round?</T>
                          <T>
                            When you send an answer, the conversation text goes to OnusBits and its AI
                            provider. Free-tier submissions may be reviewed by people and used to improve
                            models. Leave out private details.
                          </T>
                          <Button
                            title="Enable AI"
                            onPress={() => {
                              enable(true);
                              ask(false);
                            }}
                          />
                          <Button
                            secondary
                            title="Keep scripted mode"
                            onPress={() => {
                              ask(false);
                              accessCode('');
                            }}
                          />
                        </>
                      ) : (
                        <>
                          <T bold>Optional AI interview</T>
                          <TextInput
                            accessibilityLabel="Access code"
                            autoCapitalize="none"
                            secureTextEntry
                            placeholder="Access code, if required"
                            placeholderTextColor={muted}
                            value={access}
                            onChangeText={accessCode}
                            style={field}
                          />
                          <Button secondary title="Check AI access" onPress={checkAccess} />
                        </>
                      )}
                    </View>
                  )
                ))}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
