import { View } from 'react-native';
import { open } from '@/components/Library';
import { byId } from '@/features/practice/questions';
import { Icon, T, Tap, useUI } from '@/theme/ui';

/** Questions of a path or pattern, ticked once the last round of one went well. */
export function Rounds({ ids, latest }: { ids: string[]; latest: Map<string, boolean> }) {
  const { ui, green, muted, line } = useUI();
  return (
    <View style={{ ...ui.card, gap: 0, paddingVertical: 4 }}>
      {ids.map((id, i) => {
        const q = byId.get(id)!;
        return (
          <Tap
            key={id}
            onPress={() => open(id)}
            style={{
              ...ui.row,
              paddingVertical: 13,
              borderTopWidth: i ? 1 : 0,
              borderColor: line,
            }}
          >
            <Icon
              name={latest.get(id) ? 'check-circle' : 'circle'}
              color={latest.get(id) ? green : muted}
              size={18}
            />
            <T style={ui.fill}>{q.title}</T>
            <T size={13} color={muted}>
              {q.level}
            </T>
          </Tap>
        );
      })}
    </View>
  );
}
