import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppearance } from '@/theme/Appearance';
import { modes } from '@/theme/palette';
import { Icon, Tap, T, useUI } from '@/theme/ui';

const icons = { System: 'smartphone', Light: 'sun', Dark: 'moon', Reading: 'book-open' } as const;
export function ThemePicker() {
  const [visible, show] = useState(false);
  const { mode, choose } = useAppearance();
  const { ui, surface, line, accent, muted, paper } = useUI();
  const { bottom } = useSafeAreaInsets();
  return (
    <>
      <Tap
        label="Change theme"
        onPress={() => show(true)}
        style={{
          width: 40,
          height: 40,
          borderWidth: 1,
          borderColor: line,
          borderRadius: 21,
          backgroundColor: surface,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icons[mode]} size={19} />
      </Tap>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => show(false)}>
        <View
          style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: '#0008' }}
        >
          <Pressable
            accessibilityLabel="Dismiss"
            onPress={() => show(false)}
            style={{ position: 'absolute', inset: 0 }}
          />
          <View
            style={{
              width: '100%',
              maxWidth: 660,
              padding: 20,
              paddingBottom: bottom + 20,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              backgroundColor: paper,
              gap: 8,
            }}
          >
            <View style={ui.between}>
              <T bold size={22}>
                Appearance
              </T>
              <Tap label="Close" onPress={() => show(false)} style={{ padding: 10 }}>
                <Icon name="x" />
              </Tap>
            </View>
            {modes.map((item) => (
              <Tap
                key={item}
                active={mode === item}
                label={item}
                onPress={() => {
                  choose(item);
                  show(false);
                }}
                style={{ ...ui.card, ...ui.row, borderColor: item === mode ? accent : line }}
              >
                <Icon name={icons[item]} />
                <View style={ui.fill}>
                  <T bold>{item}</T>
                  {item === 'System' && (
                    <T size={13} color={muted}>
                      Follow device settings
                    </T>
                  )}
                  {item === 'Reading' && (
                    <T size={13} color={muted}>
                      Warm paper and larger, more spacious text
                    </T>
                  )}
                </View>
                {mode === item && <Icon name="check" color={accent} />}
              </Tap>
            ))}
          </View>
        </View>
      </Modal>
    </>
  );
}
