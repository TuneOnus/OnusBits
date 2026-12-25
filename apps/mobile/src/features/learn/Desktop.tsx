import { useState } from 'react';
import { Share, Text, View, Platform } from 'react-native';
import { Button, T, useUI } from '@/theme/ui';
import { webOrigin } from '@/features/account/client';
import { desktopLink } from './tools';
export function Desktop({ id }: { id: string }) {
  const { ui, ink, muted } = useUI();
  const [visible, show] = useState(false);
  const url = desktopLink(webOrigin, id);
  if (!url || !webOrigin) return null;
  return (
    <View style={ui.card}>
      <Button
        secondary
        title="Continue on desktop"
        onPress={() => {
          show(true);
          if (Platform.OS !== 'web') Share.share({ message: url }).catch(() => {});
        }}
      />
      {visible && (
        <>
          <T size={14} color={muted}>
            Open this topic on your computer. Your notes and timer stay here.
          </T>
          <Text selectable style={{ color: ink }}>
            {url}
          </Text>
        </>
      )}
    </View>
  );
}
