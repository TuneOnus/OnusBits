import { useLocalSearchParams } from 'expo-router';
import { Catalog } from '@/features/practice/Catalog';
import { trackIds } from '@/features/practice/questions';
export default function Practice() {
  const { track } = useLocalSearchParams<{ track?: string }>();
  const initial = trackIds.find((id) => id === track) ?? 'all';
  return <Catalog key={initial} initial={initial} />;
}
