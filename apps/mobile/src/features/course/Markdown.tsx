import { Fragment } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { CodeBox } from '@/components/CodeBox';
import { webOrigin } from '@/features/account/client';
import { byId } from '@/features/practice/questions';
import { T, useUI } from '@/theme/ui';
import { targetOf } from './links';
import { type Block, type List, parse, type Span } from './markdown';

function follow(href: string) {
  const to = targetOf(href, webOrigin);
  if (!to) return;
  if ('lesson' in to) router.push({ pathname: '/courses/lesson', params: { id: to.lesson } });
  else if ('pattern' in to) router.push({ pathname: '/study/pattern', params: { slug: to.pattern } });
  else if ('url' in to) WebBrowser.openBrowserAsync(to.url).catch(() => {});
  else if (byId.has(to.round)) router.push({ pathname: '/round', params: { id: to.round } });
  else router.navigate('/practice');
}

export function Spans({ spans }: { spans: Span[] }) {
  const { accent, hint } = useUI();
  return spans.map((s, i) => (
    <Text
      key={i}
      {...(s.href ? { accessibilityRole: 'link' as const, onPress: () => follow(s.href!) } : {})}
      style={{
        ...(s.bold && !s.code ? { fontFamily: 'Bold' } : {}),
        ...(s.italic ? { fontStyle: 'italic' } : {}),
        ...(s.code
          ? {
              fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
              fontSize: 14,
              backgroundColor: hint,
            }
          : {}),
        ...(s.href ? { color: accent, textDecorationLine: 'underline' as const } : {}),
      }}
    >
      {s.text}
    </Text>
  ));
}

function Items({ list }: { list: List }) {
  const { ui, muted } = useUI();
  return (
    <View style={{ gap: 7 }}>
      {list.items.map((it, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
          <T color={muted}>{list.ordered ? `${list.start + i}.` : '•'}</T>
          <View style={{ ...ui.fill, gap: 7 }}>
            <T>
              <Spans spans={it.spans} />
            </T>
            {it.under && <Items list={it.under} />}
          </View>
        </View>
      ))}
    </View>
  );
}

function Table({ head, rows }: Extract<Block, { type: 'table' }>) {
  const { line, surface, progress } = useUI();
  // Wide enough to read; the table scrolls sideways when the screen is narrower.
  const width = head.length > 2 ? 150 : 165;
  return (
    <ScrollView
      horizontal
      style={{ borderWidth: 1, borderColor: line, borderRadius: 12, backgroundColor: surface }}
      contentContainerStyle={{ minWidth: '100%' }}
    >
      <View style={{ flexGrow: 1 }}>
        {[head, ...rows].map((row, r) => (
          <View
            key={r}
            style={{
              flexDirection: 'row',
              backgroundColor: r ? surface : progress,
              borderTopWidth: r ? 1 : 0,
              borderColor: line,
            }}
          >
            {row.map((cell, c) => (
              <View key={c} style={{ width, flexGrow: 1, padding: 10 }}>
                <T size={14} bold={!r}>
                  <Spans spans={cell} />
                </T>
              </View>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const languages: Record<string, string> = {
  python: 'Python',
  bash: 'Terminal',
  sql: 'SQL',
  yaml: 'YAML',
  json: 'JSON',
  dockerfile: 'Dockerfile',
};

export function Markdown({ children }: { children: string }) {
  const { green } = useUI();
  return (
    <View style={{ gap: 14 }}>
      {parse(children).map((b, i) => (
        <Fragment key={i}>
          {b.type === 'code' ? (
            <CodeBox code={b.text} title={languages[b.lang]} />
          ) : b.type === 'list' ? (
            <Items list={b} />
          ) : b.type === 'table' ? (
            <Table {...b} />
          ) : b.type === 'heading' ? (
            <T bold size={20} style={{ marginTop: 8 }}>
              {b.step && <Text style={{ color: green }}>{b.step}. </Text>}
              <Spans spans={b.spans} />
            </T>
          ) : (
            <T>
              <Spans spans={b.spans} />
            </T>
          )}
        </Fragment>
      ))}
    </View>
  );
}
