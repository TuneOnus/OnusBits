import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Button, T } from '@/theme/ui';

export default function NotFound() {
  return (
    <Screen home="/" title="Page not found">
      <T>This link leads nowhere in the app.</T>
      <Button title="Go to Home" onPress={() => router.replace('/')} />
    </Screen>
  );
}
