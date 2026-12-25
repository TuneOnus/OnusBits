import { View } from 'react-native';
import { T, Tap, Icon, useUI } from '@/theme/ui';
const parts = [
  'Client',
  'DNS',
  'CDN',
  'Gateway',
  'Load balancer',
  'API',
  'Cache',
  'Queue',
  'Worker',
  'Database',
  'Object store',
  'Search index',
];
export function Design({
  path,
  change,
  review,
  requirements,
}: {
  path: string[];
  change: (parts: string[]) => void;
  review: boolean;
  requirements: string[];
}) {
  const { ui, green, muted, progress } = useUI();
  return (
    <View style={ui.card}>
      <T bold size={19}>
        {review ? 'Your request path' : 'Build a request path'}
      </T>
      {!review && (
        <>
          <T color={muted} size={14}>
            Tap components in order. Explain your choices in the notes.
          </T>
          {requirements.map((r) => (
            <T key={r} size={14}>
              • {r}
            </T>
          ))}
        </>
      )}
      {!!path.length && (
        <View style={{ ...ui.card, backgroundColor: progress }}>
          <T bold color={green}>
            {path.join(' → ')}
          </T>
        </View>
      )}
      {!review && (
        <>
          <View style={{ ...ui.row, flexWrap: 'wrap', gap: 7 }}>
            {parts.map((part) => (
              <Tap
                key={part}
                onPress={() => change([...path, part])}
                style={{ ...ui.card, padding: 11 }}
              >
                <T size={15}>{part}</T>
              </Tap>
            ))}
          </View>
          {!!path.length && (
            <View style={ui.between}>
              <Tap style={ui.row} onPress={() => change(path.slice(0, -1))}>
                <Icon name="corner-up-left" />
                <T>Undo</T>
              </Tap>
              <Tap onPress={() => change([])}>
                <T>Clear path</T>
              </Tap>
            </View>
          )}
        </>
      )}
    </View>
  );
}
