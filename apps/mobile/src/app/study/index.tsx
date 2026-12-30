import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Row, Screen } from '@/components/Screen';
import { learn } from '@/features/study/words';
import { useStudy } from '@/providers/Study';
import { Icon, T, Tap, useUI } from '@/theme/ui';

export default function Study() {
  const { ui, muted } = useUI();
  const { before } = useStudy();
  const topics = [...new Set(learn.patterns.map((p) => p.topic))];
  const [open, show] = useState<string | null>(null);
  return (
    <Screen home="/learn" title="Study guide">
      <T color={muted}>Learn the pattern first, then practise it. Works offline.</T>
      <Row
        icon="compass"
        title="Find your level"
        text={learn.guide.questions.length + ' questions, then the path to take'}
        onPress={() => router.push('/study/level')}
      />
      <Row
        icon="trending-up"
        title="Level paths"
        text={learn.paths.map((p) => p.name).join(', ')}
        onPress={() => router.push('/study/paths')}
      />
      <Row
        icon="check-square"
        title="Before you start"
        text={`${learn.before.filter((b) => before.includes(b.title)).length} of ${learn.before.length} ticked`}
        onPress={() => router.push('/study/before')}
      />
      <T bold size={21}>
        Coding patterns
      </T>
      {topics.map((topic) => {
        const list = learn.patterns.filter((p) => p.topic === topic);
        return (
          <View key={topic} style={{ gap: 10 }}>
            <Tap
              active={open === topic}
              onPress={() => show(open === topic ? null : topic)}
              style={{ ...ui.between, paddingVertical: 8 }}
            >
              <T bold size={17} style={ui.fill}>
                {topic}
              </T>
              <T color={muted}>{list.length}</T>
              <Icon name={open === topic ? 'chevron-up' : 'chevron-down'} color={muted} />
            </Tap>
            {open === topic &&
              list.map((p) => (
                <Row
                  key={p.slug}
                  title={p.name}
                  onPress={() => router.push({ pathname: '/study/pattern', params: { slug: p.slug } })}
                />
              ))}
          </View>
        );
      })}
    </Screen>
  );
}
