import { useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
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
