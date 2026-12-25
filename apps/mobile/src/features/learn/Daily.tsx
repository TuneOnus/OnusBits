import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { day } from '@/features/progress/summary';
import { drills, drillId } from '@/features/practice/drills';
import { byId } from '@/features/practice/questions';
import { useStudy } from '@/providers/Study';
export function useDaily() {
  const [today, update] = useState(() => day(Date.now()));
  const { attempts } = useStudy();
  useEffect(() => {
    const refresh = () => update(day(Date.now()));
    const sub = AppState.addEventListener('change', refresh);
    const interval = setInterval(refresh, 30000);
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, []);
  const id = drillId(drills[today % drills.length]);
  const complete = attempts.some((a) => a.id === id && day(a.time) === today && a.confident);
  return { daily: byId.get(id)!, complete };
}
