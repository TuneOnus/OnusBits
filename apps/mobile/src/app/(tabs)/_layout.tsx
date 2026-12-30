import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, useUI } from '@/theme/ui';
const tabs = [
  ['index', 'Home', 'home'],
  ['learn', 'Learn', 'book-open'],
  ['practice', 'Practice', 'grid'],
  ['saved', 'Saved', 'bookmark'],
  ['progress', 'Progress', 'bar-chart-2'],
] as const;
export default function Navigation() {
  const { muted, line, accent, surface } = useUI();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: muted,
        tabBarLabelStyle: { fontFamily: 'Bold', fontSize: 12, lineHeight: 17 },
        tabBarStyle: {
          backgroundColor: surface,
          height: 72 + bottom,
          paddingTop: 6,
          paddingBottom: 8 + bottom,
          borderTopColor: line,
        },
        tabBarLabelPosition: 'below-icon',
        tabBarHideOnKeyboard: true,
      }}
    >
      {tabs.map(([name, title, icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color }) => <Icon name={icon} color={String(color)} size={22} />,
          }}
        />
      ))}
    </Tabs>
  );
}
