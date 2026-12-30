import { ActivityIndicator, View } from 'react-native';
import { Button, T, useUI } from '@/theme/ui';

/** While a course or lesson is on its way, or when it can't come. */
export function Status({ failed, retry, what }: { failed: boolean; retry: () => void; what: string }) {
  const { ui, green, muted } = useUI();
  if (!failed)
    return (
      <View style={{ ...ui.row, paddingVertical: 24 }}>
        <ActivityIndicator color={green} />
        <T color={muted}>Loading…</T>
      </View>
    );
  return (
    <View style={ui.card}>
      <T bold>{what} could not be loaded</T>
      <T>Check your connection and try again. Lessons you opened before can be read offline.</T>
      <Button title="Try again" onPress={retry} />
    </View>
  );
}
