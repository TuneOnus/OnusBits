import { useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import type { Approach } from '@/features/practice/library';
import { T, Tap, useUI } from '@/theme/ui';

/** Code keeps its lines: a long one scrolls sideways. */
export function CodeBox({ code, title, numbered }: { code: string; title?: string; numbered?: boolean }) {
  const { ui, code: background, reading } = useUI();
  const size = reading ? 16 : 14;
  const text = {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: size,
    lineHeight: Math.round(size * 1.5),
  };
  const body = code.replace(/\s+$/, '');
  return (
    <View style={{ ...ui.card, backgroundColor: background, gap: 8, padding: 14 }}>
      {!!title && (
        <T color="#b9f2d9" bold size={14}>
          {title}
        </T>
      )}
      <ScrollView horizontal contentContainerStyle={{ gap: 12 }}>
        {numbered && (
          <Text accessible={false} style={{ ...text, color: '#9aa394', textAlign: 'right' }}>
            {body
              .split('\n')
              .map((_, i) => i + 1)
              .join('\n')}
          </Text>
        )}
        <Text selectable style={{ ...text, color: 'white' }}>
          {body}
        </Text>
      </ScrollView>
    </View>
  );
}

export function Approaches({ ways, lang }: { ways: Approach[]; lang: 'en' | 'ta' }) {
  const { ui, green, muted } = useUI();
  const [open, show] = useState(0);
  return (
    <View style={{ gap: 10 }}>
      <T bold size={19}>
        All the ways, from simple to best
      </T>
      {ways.map((w, i) => (
        <View key={i} style={ui.card}>
          <Tap active={open === i} onPress={() => show(open === i ? -1 : i)}>
            <T bold>
              {i + 1}. {w.name[lang]}
            </T>
            <T size={13} color={muted}>
              {w.time} time · {w.space} memory
            </T>
          </Tap>
          {open === i && (
            <>
              <T>{w.idea[lang].replaceAll('`', '')}</T>
              <CodeBox code={w.python} title="Python" />
            </>
          )}
          {open !== i && (
            <T size={13} color={green}>
              Tap to read
            </T>
          )}
        </View>
      ))}
    </View>
  );
}

export function Solution({ code }: { code: Record<string, string> }) {
  const { ui, green } = useUI();
  const names = Object.keys(code);
  const [open, show] = useState(false);
  const [name, pick] = useState(names[0]);
  return (
    <View style={{ gap: 10 }}>
      <View style={ui.between}>
        <Tap onPress={() => show(!open)} active={open} style={{ paddingVertical: 8 }}>
          <T bold color={green}>
            {open ? 'Hide the solution' : 'Show a solution'}
          </T>
        </Tap>
        {open && names.length > 1 && (
          <View style={ui.row}>
            {names.map((n) => (
              <Tap key={n} active={n === name} onPress={() => pick(n)} style={{ paddingVertical: 8 }}>
                <T bold={n === name} size={14} color={n === name ? green : undefined}>
                  {n}
                </T>
              </Tap>
            ))}
          </View>
        )}
      </View>
      {open && <CodeBox code={code[name]} title={name} />}
    </View>
  );
}
