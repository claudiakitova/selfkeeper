// The app's own lock, over everything: my face, my fingerprint or the phone's passcode opens it. Off until I turn it on
// in Settings. The phone does the asking (expo-local-authentication) and tells the app only yes or no. While the lock is
// on, the app also covers itself when it leaves the front, so the list of open apps shows no page of mine on an iPhone.
// When it asks and when it covers is worked out in core/lock.ts.

import * as Phone from 'expo-local-authentication';
import { useCallback, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { AppState, BackHandler, Keyboard, Platform, StyleSheet, View } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';

import { cover, letIn, moved, SHUT, type Door } from '../core/lock.ts';
import { Button, Icon, T } from './kit';
import { useLife } from './LifeContext';
import { useColors } from './theme';

// outside React, so turning the lock on doesn't lock me out at once, and one change is drawn once: coming back after an
// hour never shows the page for a moment before the lock covers it
let door: Door = { ...SHUT, front: AppState.currentState !== 'background' };
const told = new Set<() => void>();
const set = (next: Door) => {
  door = next;
  told.forEach((tell) => tell());
};
const listen = (tell: () => void) => {
  told.add(tell);
  return () => void told.delete(tell);
};

let asked = 0; // each question has a number: only the latest one can say that no question is up anymore
let asking = false; // the phone's own question is up: it takes the app off the front, which is not leaving

/**
 * The phone asks for my face, fingerprint or passcode. A phone with no passcode has nothing to ask: 'none'. Android can
 * lose a question (the app left the front as it came up) and never answer it; asking again takes the lost one down
 * first, so its button always works and nobody is locked out until the phone restarts.
 */
async function askPhone(why: string): Promise<'yes' | 'no' | 'none'> {
  const mine = ++asked;
  const lost = asking;
  asking = true;
  try {
    if (lost && Platform.OS === 'android') await Phone.cancelAuthenticate().catch(() => undefined);
    if ((await Phone.getEnrolledLevelAsync()) === Phone.SecurityLevel.NONE) return 'none';
    return (await Phone.authenticateAsync({ promptMessage: why })).success ? 'yes' : 'no';
  } catch {
    return 'no';
  } finally {
    if (mine === asked) asking = false;
  }
}

/** Turns the lock on, once the phone has let me in: null when it's on, or why it isn't. */
export async function turnOn(): Promise<string | null> {
  const said = await askPhone('Turn on the lock');
  if (said === 'none') return 'This phone has no passcode, so there is nothing to unlock with. I can set one in the phone’s settings.';
  if (said === 'no') return 'The lock is still off.';
  set(letIn(door));
  return null;
}

/** Turns it off only for me, so someone holding my open phone can't. True when it may go off. */
export async function mayTurnOff(): Promise<boolean> {
  return (await askPhone('Turn off the lock')) !== 'no';
}

export const canLock = Platform.OS !== 'web';

/** Everything the app shows goes inside: the lock covers it, and hides it from a screen reader too. */
export function Lock({ children }: { children: ReactNode }) {
  const { locked } = useLife();
  const now = useSyncExternalStore(listen, () => door, () => door);
  const over = cover(now, canLock && locked);
  const asks = over === 'lock' && now.front;

  const unlock = useCallback(async () => {
    // a phone whose passcode was taken away since can't ask, and must not keep me out of my own life
    if ((await askPhone('Open Selfkeeper')) !== 'no') set(letIn(door));
  }, []);

  useEffect(() => {
    if (!canLock) return undefined;
    const watching = AppState.addEventListener('change', (state) => set(moved(door, state, Date.now(), asking, Platform.OS === 'ios')));
    return () => watching.remove();
  }, []);

  useEffect(() => {
    if (!asks) return;
    Keyboard.dismiss();
    if (!asking) void unlock(); // a question already up is enough; the button asks again if it was lost
  }, [asks, unlock]);

  // Android's back button would go back in the pages under the lock: while it's locked, it leaves the app instead
  useEffect(() => {
    if (over !== 'lock' || Platform.OS !== 'android') return undefined;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => back.remove();
  }, [over]);

  const hidden = over !== 'none';
  return (
    <View style={styles.all}>
      <View style={styles.all} accessibilityElementsHidden={hidden} importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}>
        {children}
      </View>
      {hidden ? (
        <Cover>{over === 'lock' ? <Button title="Open Selfkeeper" icon="lock" onPress={() => void unlock()} /> : null}</Cover>
      ) : null}
    </View>
  );
}

/** Over every screen, the ones that slide up included. */
function Cover({ children }: { children: ReactNode }) {
  const c = useColors();
  const page = (
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: c.bg }]}>
      <Icon name="lock" size={34} color={c.soft} />
      <T kind="heading" header>
        Selfkeeper is locked
      </T>
      {children}
    </View>
  );
  return Platform.OS === 'ios' ? <FullWindowOverlay>{page}</FullWindowOverlay> : page;
}

const styles = StyleSheet.create({
  all: { flex: 1 },
  cover: { alignItems: 'center', justifyContent: 'center', gap: 18, padding: 24, zIndex: 10 },
});
