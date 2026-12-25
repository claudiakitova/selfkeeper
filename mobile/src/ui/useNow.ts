// The time, looked at again whenever I come back to the app or to the screen: what is next in my calendar and the
// greeting go by it.

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

export function useNow(): number {
  const [time, setTime] = useState(() => Date.now());
  const look = useCallback(() => setTime(Date.now()), []);
  useFocusEffect(look);
  useEffect(() => {
    const back = AppState.addEventListener('change', (state) => (state === 'active' ? look() : undefined));
    return () => back.remove();
  }, [look]);
  return time;
}
