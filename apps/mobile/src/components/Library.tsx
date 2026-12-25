import { View } from 'react-native';
import { router } from 'expo-router';
import { Icon, T, Tap, Tile, useUI } from '@/theme/ui';
import { type Question, tracks } from '@/features/practice/questions';
import { useStudy } from '@/providers/Study';
export function Language() {
  const { ui, line, ink, muted, surface } = useUI();
  const { tamil, language } = useStudy();
  return (
    <Tap
      onPress={language}
      label="Switch question language"
      style={{
        ...ui.row,
        borderColor: line,
        borderWidth: 1,
        padding: 4,
        borderRadius: 28,
        backgroundColor: surface,
        gap: 0,
      }}
    >
      {['EN', 'தமிழ்'].map((v, i) => (
        <View
          key={v}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 24,
            backgroundColor: +tamil === i ? ink : surface,
          }}
        >
          <T bold size={13} color={+tamil === i ? surface : muted}>
            {v}
          </T>
        </View>
      ))}
    </Tap>
  );
}
export function Bookmark({ id }: { id: string }) {
  const { saved: bookmark } = useUI();
  const { saved, toggle } = useStudy();
  const active = saved.includes(id);
  return (
    <Tap
      onPress={() => toggle(id)}
      active={active}
      label={active ? 'Remove bookmark' : 'Save question'}
      style={{
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? bookmark : 'transparent',
        borderRadius: 15,
      }}
    >
      <Icon name={active ? 'check' : 'bookmark'} />
    </Tap>
  );
}
export const open = (id: string) => router.push({ pathname: '/round', params: { id } });
export function Entry({ q }: { q: Question }) {
  const { ui, muted, green } = useUI();
  const [name, icon, bg] = tracks[q.track];
  const { attempts, tamil } = useStudy();
  const result = attempts.find((a) => a.id === q.id);
  return (
    <View style={{ ...ui.card, ...ui.row, padding: 12, paddingRight: 6, gap: 3 }}>
      <Tap onPress={() => open(q.id)} style={{ ...ui.row, flex: 1 }}>
        <Tile name={icon} bg={bg} />
        <View style={{ flex: 1, gap: 3 }}>
          <T size={12} color={muted}>
            {name} · {q.level} · {q.minutes} min
          </T>
          <T bold lines={2}>
            {q.title}
          </T>
          {['tech', 'behavior'].includes(q.track) && (
            <T size={13} lines={2}>
              {tamil ? q.tamil : q.prompt}
            </T>
          )}
          {result && (
            <T size={13} color={green}>
              {result.confident ? (q.track === 'quick' ? 'Correct' : 'Confident') : 'Needs practice'}
            </T>
          )}
        </View>
      </Tap>
      <Bookmark id={q.id} />
    </View>
  );
}
