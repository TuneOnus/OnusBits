import { QuickStart } from './QuickRound';
import { useState } from 'react';
import { FlatList, View, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Entry, Language } from '@/components/Library';
import { Chips } from '@/components/Screen';
import { progressOf, states } from '@/features/progress/next';
import { summary } from '@/features/progress/summary';
import { useStudy } from '@/providers/Study';
import { questions, trackIds, tracks } from './questions';
import { T, Icon, Tap, Button, useUI } from '@/theme/ui';
const levels = ['Easy', 'Medium', 'Hard'];
export function Catalog({
  bookmarks = false,
  initial = 'all',
}: {
  bookmarks?: boolean;
  initial?: string;
}) {
  const { ui, ink, muted, dark } = useUI();
  const [selected, select] = useState(initial);
  const [only, narrow] = useState('any');
  const [query, search] = useState('');
  const { saved, attempts } = useStudy();
  const { latest } = summary(attempts);
  const list = questions.filter(
    (q) =>
      (!bookmarks || saved.includes(q.id)) &&
      (selected === 'all' || q.track === selected) &&
      (only === 'any' || q.level === only || progressOf(latest, q.id) === only) &&
      [q.title, q.prompt, q.tamil, q.level, tracks[q.track][0]]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={ui.page}>
      <View style={{ ...ui.body, paddingBottom: 12, gap: 13 }}>
        <View style={ui.between}>
          <T bold size={29}>
            {bookmarks ? 'Saved' : 'Practice'}
          </T>
          <Language />
        </View>
        <View style={{ ...ui.row, ...ui.card, paddingVertical: 4 }}>
          <Icon name="search" color={muted} />
          <TextInput
            keyboardAppearance={dark ? 'dark' : 'light'}
            accessibilityLabel="Search questions"
            value={query}
            onChangeText={search}
            placeholder="Search questions or difficulty"
            placeholderTextColor={muted}
            style={{ flex: 1, height: 40, fontSize: 16, color: ink, fontFamily: 'Regular' }}
          />
          {query !== '' && (
            <Tap label="Clear search" onPress={() => search('')}>
              <Icon name="x" />
            </Tap>
          )}
        </View>
        <Chips
          options={[['all', 'All'], ...trackIds.map((id) => [id, tracks[id][0]] as const)]}
          value={selected}
          onPick={select}
        />
        <Chips
          small
          options={[
            ['any', 'Any status'],
            ...states.map((v) => [v, v] as const),
            ...levels.map((v) => [v, v] as const),
          ]}
          value={only}
          onPick={(v) => narrow(v === only ? 'any' : v)}
        />
        <T size={14} color={muted}>
          {list.length} {list.length === 1 ? 'question' : 'questions'}
        </T>
      </View>
      <FlatList
        key={selected + only + query}
        data={list}
        keyExtractor={(q) => q.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...ui.body, paddingTop: 0, gap: 10 }}
        ListHeaderComponent={
          !bookmarks && !query && only === 'any' && ['all', 'coding', 'quick'].includes(selected) ? (
            <QuickStart />
          ) : undefined
        }
        renderItem={({ item }) => <Entry q={item} />}
        ListEmptyComponent={
          <View style={ui.card}>
            <T size={19} bold>
              {bookmarks && !saved.length ? 'Keep a question for later' : 'No matches'}
            </T>
            {bookmarks && !saved.length ? (
              <>
                <T>Tap the bookmark beside any practice question to save it here.</T>
                <Button title="Browse questions" onPress={() => router.navigate('/practice')} />
              </>
            ) : (
              <Button
                title="Clear filters"
                onPress={() => {
                  select('all');
                  narrow('any');
                  search('');
                }}
              />
            )}
          </View>
        }
      />
    </SafeAreaView>
  );
}
