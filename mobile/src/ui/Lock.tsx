// The app's own lock, over everything: my face, my fingerprint or the phone's passcode opens it. Off until I turn it on
// in Settings. The phone does the asking (expo-local-authentication) and tells the app only yes or no. While the lock is
// on, the app also covers itself when it leaves the front, so the list of open apps shows no page of mine on an iPhone.

import * as Phone from 'expo-local-authentication';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { AppState, Keyboard, Platform, StyleSheet, View } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';

import { asksAgain } from '../core/lock.ts';
import { Button, Icon, T } from './kit';
import { useLife } from './LifeContext';
import { useColors } from './theme';

// whether I was let in since the app started; outside React, so turning the lock on doesn't lock me out at once
let open = false;
const told = new Set<() => void>();
const letIn = (now: boolean) => {
  open = now;
  told.forEach((tell) => tell());
};
const listen = (tell: () => void) => {
  told.add(tell);
  return () => void told.delete(tell);
};

let asking = false; // the phone's own question is up: on Android it takes the app off the front, which is not leaving

/** The phone asks for my face, fingerprint or passcode. A phone with no passcode has nothing to ask: 'none'. */
async function askPhone(why: string): Promise<'yes' | 'no' | 'none'> {
  if (asking) return 'no';
  asking = true;
  try {
    if ((await Phone.getEnrolledLevelAsync()) === Phone.SecurityLevel.NONE) return 'none';
    return (await Phone.authenticateAsync({ promptMessage: why })).success ? 'yes' : 'no';
  } catch {
    return 'no';
  } finally {
    asking = false;
  }
}

/** Turns the lock on, once the phone has let me in: null when it's on, or why it isn't. */
export async function turnOn(): Promise<string | null> {
  const said = await askPhone('Turn on the lock');
  if (said === 'none') return 'This phone has no passcode, so there is nothing to unlock with. I can set one in the phone’s settings.';
  if (said === 'no') return 'The lock is still off.';
  letIn(true);
  return null;
}

/** Turns it off only for me, so someone holding my open phone can't. True when it may go off. */
export async function mayTurnOff(): Promise<boolean> {
  return (await askPhone('Turn off the lock')) !== 'no';
}

export const canLock = Platform.OS !== 'web';

/** The cover, drawn after everything else in the app's layout. */
export function Lock() {
  const { locked: on } = useLife();
  const letMeIn = useSyncExternalStore(listen, () => open, () => open);
  const [front, setFront] = useState(true);
  const left = useRef<number | null>(null);
  const shut = canLock && on && !letMeIn;

  const unlock = useCallback(async () => {
    // a phone whose passcode was taken away since can't ask, and must not keep me out of my own life
    if ((await askPhone('Open Selfkeeper')) !== 'no') letIn(true);
  }, []);

  useEffect(() => {
    if (!canLock) return undefined;
    const watching = AppState.addEventListener('change', (state) => {
      if (asking) return;
      setFront(state === 'active');
      if (state === 'background') left.current ??= Date.now();
      if (state === 'active') {
        if (asksAgain(left.current, Date.now())) letIn(false);
        left.current = null;
      }
    });
    return () => watching.remove();
  }, []);

  useEffect(() => {
    if (!shut || !front) return;
    Keyboard.dismiss();
    void unlock();
  }, [shut, front, unlock]);

  if (!canLock || !on || (!shut && front)) return null;
  return <Cover>{shut ? <Button title="Open Selfkeeper" icon="lock" onPress={() => void unlock()} /> : null}</Cover>;
}

/** Over every screen, the ones that slide up included. */
function Cover({ children }: { children: ReactNode }) {
  const c = useColors();
  const cover = (
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: c.bg }]}>
      <Icon name="lock" size={34} color={c.soft} />
      <T kind="heading" header>
        Selfkeeper is locked
      </T>
      {children}
    </View>
  );
  return Platform.OS === 'ios' ? <FullWindowOverlay>{cover}</FullWindowOverlay> : cover;
}

const styles = StyleSheet.create({
  cover: { alignItems: 'center', justifyContent: 'center', gap: 18, padding: 24, zIndex: 10 },
});
