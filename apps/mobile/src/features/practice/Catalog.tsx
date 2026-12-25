import { QuickStart } from './QuickRound';
import { useState } from 'react';
import { FlatList, ScrollView, View, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Entry, Language } from '@/components/Library';
import { useStudy } from '@/providers/Study';
import { questions, trackIds, tracks } from './questions';
import { T, Icon, Tap, Button, useUI } from '@/theme/ui';
export function Catalog({
  bookmarks = false,
  initial = 'all',
}: {
  bookmarks?: boolean;
  initial?: string;
}) {
  const { ui, ink, muted, line, surface, dark } = useUI();
  const [selected, select] = useState(initial);
  const [query, search] = useState('');
  const { saved } = useStudy();
  const list = questions.filter(
    (q) =>
      (!bookmarks || saved.includes(q.id)) &&
      (selected === 'all' || q.track === selected) &&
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
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {(['all', ...trackIds] as const).map((id) => (
            <Tap
              key={id}
              onPress={() => select(id)}
              active={selected === id}
              style={{
                borderRadius: 22,
                paddingHorizontal: 15,
                paddingVertical: 10,
                borderWidth: 1,
                borderColor: selected === id ? ink : line,
                backgroundColor: selected === id ? ink : surface,
              }}
            >
              <T size={14} bold color={selected === id ? surface : ink}>
                {id === 'all' ? 'All' : tracks[id][0]}
              </T>
            </Tap>
          ))}
        </ScrollView>
        <T size={14} color={muted}>
          {list.length} {list.length === 1 ? 'question' : 'questions'}
        </T>
      </View>
      <FlatList
        key={selected + query}
        data={list}
        keyExtractor={(q) => q.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...ui.body, paddingTop: 0, gap: 10 }}
        ListHeaderComponent={
          !bookmarks && !query && ['all', 'coding', 'quick'].includes(selected) ? (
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
