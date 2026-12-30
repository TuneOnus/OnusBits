import { useState } from 'react';
import { View } from 'react-native';
import { Button, Icon, T, Tap, useUI } from '@/theme/ui';
import { Spans } from './Markdown';
import { inline } from './markdown';
import type { Ask } from './quiz';

export function Quiz({ questions, tamil }: { questions: Ask[]; tamil: boolean }) {
  const { ui, green, accent, line, progress, hint, muted } = useUI();
  const [picked, pick] = useState<Record<number, string>>({});
  const right = questions.filter((x, i) => picked[i] === x.answer).length;
  return (
    <View style={{ gap: 22 }}>
      {questions.map((x, i) => (
        <View key={i} style={{ gap: 9 }}>
          <T bold size={18}>
            {i + 1}. <Spans spans={inline(x.q)} />
          </T>
          {x.options.map((o) => {
            const mine = picked[i] === o.key;
            const shown = picked[i] !== undefined;
            const good = shown && o.key === x.answer;
            const style = {
              ...ui.card,
              ...ui.row,
              padding: 12,
              borderColor: good ? green : mine ? accent : line,
              ...(good ? { backgroundColor: progress } : mine ? { backgroundColor: hint } : {}),
            };
            const content = (
              <>
                <T bold color={good ? green : muted}>
                  {o.key}
                </T>
                <T style={ui.fill}>
                  <Spans spans={inline(o.text)} />
                </T>
                {(good || mine) && (
                  <Icon name={good ? 'check-circle' : 'x-circle'} color={good ? green : accent} />
                )}
              </>
            );
            return shown ? (
              <View key={o.key} style={style}>
                {content}
              </View>
            ) : (
              <Tap key={o.key} style={style} onPress={() => pick({ ...picked, [i]: o.key })}>
                {content}
              </Tap>
            );
          })}
          {picked[i] !== undefined && (
            <View accessibilityLiveRegion="polite">
              <T color={picked[i] === x.answer ? green : accent}>
                {picked[i] === x.answer
                  ? tamil
                    ? 'சரி. '
                    : 'Correct. '
                  : tamil
                    ? `தப்பு. சரியான பதில் ${x.answer}. `
                    : `Not quite. The answer is ${x.answer}. `}
                <Spans spans={inline(x.why)} />
              </T>
            </View>
          )}
        </View>
      ))}
      <T bold size={19}>
        {tamil
          ? `${questions.length}-ல ${right} சரி`
          : `${right} of ${questions.length} correct`}
      </T>
      {Object.keys(picked).length === questions.length && (
        <Button secondary title={tamil ? 'மறுபடி' : 'Try again'} onPress={() => pick({})} />
      )}
    </View>
  );
}
