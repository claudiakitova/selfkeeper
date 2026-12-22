// The tab bar stays at the bottom of every screen that opens from a tab. A screen with its own field at the bottom
// (Ask) hides it while it's open, so the field can sit on the keyboard and on the bottom edge.

import { useFocusEffect } from 'expo-router';
import { createContext, useCallback, useContext } from 'react';

/** True for the screens inside a tab: their content ends above the tab bar, not at the bottom edge. */
export const InTab = createContext(false);

/** Hides or shows the tab bar: the tabs' layout provides it. */
export const TabBar = createContext<(hidden: boolean) => void>(() => undefined);

/** While this screen is the one in front, the tab bar is hidden. */
export function useHideTabBar() {
  const hide = useContext(TabBar);
  useFocusEffect(
    useCallback(() => {
      hide(true);
      return () => hide(false);
    }, [hide]),
  );
}
