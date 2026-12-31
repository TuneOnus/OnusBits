import { useRef, useState, type ComponentRef } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Bookmark, Language, open } from '@/components/Library';
import { useStudy } from '@/providers/Study';
import { Button, Icon, T, Tap, useUI } from '@/theme/ui';
import { summary } from '../progress/summary';
import { type Drill, drillId, nextDrill, selectChoice, correct } from './drills';
import { formats } from './library';
import { drills } from './questions';

export function QuickStart() {
  const { ui, green, progress } = useUI();
  const { attempts } = useStudy();
  const { latest } = summary(attempts);
  const next = nextDrill(drills, latest);
  const solved = drills.filter((d) => latest.get(drillId(d))).length;
  return (
    <Tap
      style={{ ...ui.card, ...ui.row, backgroundColor: progress, borderColor: green }}
      onPress={() => open(drillId(next ?? drills[0]))}
    >
      <Icon name="zap" color={green} size={23} />
      <View style={ui.fill}>
        <T bold size={18}>
          Quick coding
        </T>
        <T size={14}>
          {solved} of {drills.length} solved · {next ? next.language : 'Play again'}
        </T>
      </View>
      <Icon name="arrow-right" color={green} />
    </Tap>
  );
}

export function QuickRound({ drill: d, close }: { drill: Drill; close: () => void }) {
  const { ui, green, ink, muted, code, accent, line, progress, hint, reading } = useUI();
  const { tamil, attempts, finish } = useStudy();
  const [picks, pick] = useState<number[]>([]);
  const [step, advance] = useState(0);
  const [checked, check] = useState(false);
  const locked = useRef(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const lang = tamil ? 1 : 0;
  const id = drillId(d);
  const { latest } = summary(attempts);
  const solved = drills.filter((q) => latest.get(drillId(q))).length;
  const next = nextDrill(drills, latest, d);
  const ordered = d.kind === 'order';
  const ready = picks.length === d.solution.length;
  const right = correct(d, picks);
  const mono = { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' };
  const format = (arr: number[]) => arr.map((i) => d.choices[i]).join('\n');
  const prompt = ordered
    ? format(picks)
    : d.kind === 'blank' && ready
      ? d.code.replace('___', format(picks))
      : d.code;
  function submit() {
    if (!ready || locked.current) return;
    locked.current = true;
    finish(id, right);
    check(true);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  function retry() {
    locked.current = false;
    pick([]);
    advance(0);
    check(false);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  return (
    <SafeAreaView style={ui.page}>
      <View style={{ ...ui.between, ...ui.body, paddingTop: 4, paddingBottom: 4 }}>
        <Tap label="Back" onPress={close} style={{ padding: 12 }}>
          <Icon name="arrow-left" />
        </Tap>
        <Language />
        <Bookmark id={id} />
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ ...ui.body, gap: 14 }}>
        <View style={ui.between}>
          <T bold size={14} color={green}>
            {d.language} · {formats[d.kind]}
          </T>
          <T color={muted} size={13}>
            {solved}/{drills.length} solved
          </T>
        </View>
        <View style={{ ...ui.row, gap: 4 }}>
          {drills.map((item) => (
            <View
              key={item.id}
              style={{
                height: 5,
                flex: 1,
                borderRadius: 4,
                backgroundColor:
                  item === d && !checked ? accent : latest.get(drillId(item)) ? green : line,
              }}
            />
          ))}
        </View>
        <T bold size={25}>
          {d.title}
        </T>
        <T size={17}>{d.ask[lang]}</T>
        {checked && (
          <View
            accessibilityLiveRegion="polite"
            style={{ ...ui.card, backgroundColor: right ? progress : hint }}
          >
            <View style={ui.row}>
              <Icon name={right ? 'check-circle' : 'alert-circle'} color={right ? green : accent} />
              <T bold size={19}>
                {right ? (tamil ? 'சரியான விடை' : 'Correct') : tamil ? 'மீண்டும் முயலுங்கள்' : 'Not quite'}
              </T>
            </View>
            {!right && (
              <>
                <T bold size={14}>
                  {tamil ? 'சரியான விடை' : 'Correct answer'}
                </T>
                <T style={mono} size={14}>
                  {format(d.solution)}
                </T>
              </>
            )}
            <T>{d.why[lang]}</T>
          </View>
        )}
        {(prompt || ordered) && (
          <View style={{ ...ui.card, backgroundColor: code, gap: 8 }}>
            <View style={ui.between}>
              <T color="#b9f2d9" bold size={13}>
                {d.language}
              </T>
              {ordered && (
                <T color="white" size={13}>
                  {picks.length} / {d.choices.length}
                </T>
              )}
            </View>
            <T style={mono} color="white" size={reading ? 17 : 14}>
              {prompt || (tamil ? 'வரிகளைத் தேர்ந்தெடுங்கள்' : 'Tap a line below to begin')}
            </T>
            {d.steps && (
              <T color="#ffda80" style={mono} size={14}>
                {d.steps[step]}
              </T>
            )}
          </View>
        )}
        {d.steps && !checked && (
          <View style={ui.row}>
            {step > 0 && (
              <Tap label="Previous step" onPress={() => advance(step - 1)} style={{ padding: 12 }}>
                <Icon name="skip-back" />
              </Tap>
            )}
            {step < d.steps.length - 1 ? (
              <Button
                style={ui.fill}
                secondary
                title={tamil ? 'அடுத்த படி' : 'Next step'}
                onPress={() => advance(step + 1)}
              />
            ) : (
              <T size={14}>{tamil ? 'இறுதிப் படி' : 'Final step'}</T>
            )}
          </View>
        )}
        {checked ? (
          <View style={{ gap: 10 }}>
            {!right && <Button title={tamil ? 'மீண்டும் முயலுங்கள்' : 'Try again'} onPress={retry} />}
            {next && (
              <Button
                secondary={!right}
                title={tamil ? 'அடுத்த கேள்வி' : 'Next question'}
                onPress={() => router.replace({ pathname: '/round', params: { id: drillId(next) } })}
              />
            )}
            {solved === drills.length && (
              <T bold color={green}>
                All {solved} solved!
              </T>
            )}
            <Button
              secondary
              title={tamil ? 'முன்னேற்றம்' : 'View progress'}
              onPress={() => router.dismissTo('/progress')}
            />
          </View>
        ) : null}
        {ordered && !checked && (
          <T size={14} color={muted}>
            {tamil ? 'நீக்க வரியை மீண்டும் தொடவும்.' : 'Tap a selected line again to remove it.'}
          </T>
        )}
        {!checked || !ordered
          ? d.choices.map((choice, index) => {
              const chosen = picks.includes(index);
              const answer = checked && d.solution.includes(index);
              const marker = ordered
                ? chosen
                  ? String(picks.indexOf(index) + 1)
                  : '+'
                : d.kind === 'bug'
                  ? String(index + 1)
                  : 'ABCD'[index];
              const content = (
                <>
                  <T
                    size={14}
                    bold
                    color={answer ? green : chosen ? accent : muted}
                    style={{ width: 20 }}
                  >
                    {marker}
                  </T>
                  <T size={reading ? 16 : 14} style={{ ...mono, flex: 1 }}>
                    {choice}
                  </T>
                  {(chosen || answer) && (
                    <Icon
                      size={19}
                      name={checked && !answer ? 'x-circle' : 'check-circle'}
                      color={answer ? green : accent}
                    />
                  )}
                </>
              );
              const style = {
                ...ui.card,
                ...ui.row,
                minHeight: 52,
                padding: 12,
                borderColor: answer ? green : chosen ? accent : line,
                ...(answer ? { backgroundColor: progress } : chosen ? { backgroundColor: hint } : {}),
              };
              return checked ? (
                <View key={index} style={style}>
                  {content}
                </View>
              ) : (
                <Tap
                  key={index}
                  label={choice.trim()}
                  active={chosen}
                  style={style}
                  onPress={() => pick(selectChoice(d, picks, index))}
                >
                  {content}
                </Tap>
              );
            })
          : null}
      </ScrollView>
      {!checked && (
        <View style={{ ...ui.body, paddingVertical: 10, borderTopWidth: 1, borderColor: line }}>
          {ready ? (
            <Button title={tamil ? 'விடையைச் சரிபார்' : 'Check answer'} onPress={submit} />
          ) : (
            <View style={{ backgroundColor: line, borderRadius: 13, padding: 14, alignItems: 'center' }}>
              <T bold color={ink}>
                {ordered
                  ? tamil
                    ? 'எல்லா வரிகளையும் தேர்ந்தெடுக்கவும்'
                    : 'Select all lines'
                  : tamil
                    ? 'விடையைத் தேர்ந்தெடுக்கவும்'
                    : 'Select an answer'}
              </T>
            </View>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}
