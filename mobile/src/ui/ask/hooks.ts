// What Ask does around its thread: know how much of the screen the keyboard covers and whether I left the app, and take
// what I say through the microphone.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, Dimensions, Keyboard, LayoutAnimation, Platform, type KeyboardMetrics } from 'react-native';

import { frontNow, type Front } from '../../core/leaving.ts';
import { listen, listenLanguage, stopListening, type Unheard } from '../../data/speech';

/** How much of the window's lower end the keyboard covers, 0 while it's down. The field then sits on the keyboard, without
 * the room kept for the home indicator. It may be up already when Ask opens: a second question from a link. */
export function useKeyboard(): number {
  const [covers, setCovers] = useState(() => (Platform.OS === 'web' ? 0 : covered(Keyboard.metrics()))); // a browser has no metrics
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const shown = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', ({ endCoordinates, duration, easing }) => {
      setCovers(covered(endCoordinates));
      // the field goes up together with the keyboard
      if (ios && duration > 10) LayoutAnimation.configureNext({ duration, update: { duration, type: LayoutAnimation.Types[easing] || 'keyboard' } });
    });
    const hidden = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setCovers(0));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return covers;
}
/** With "Prefer Cross-Fade Transitions" an iPhone tells a keyboard that is going away as one at the top. */
const covered = (keyboard: KeyboardMetrics | null | undefined): number => (keyboard?.screenY ? Math.max(0, Dimensions.get('window').height - keyboard.screenY) : 0);

// outside React, as the lock keeps it (ui/Lock.tsx): each word of the phone's is drawn at once
let front: Front = 'here';
let leavings = 0;
const told = new Set<() => void>();
const hears = (said: string) => {
  const next = frontNow(front, said);
  if (next === 'gone' && front !== 'gone') leavings += 1;
  front = next;
  told.forEach((tell) => tell());
};
let listens = false; // from the first Ask on, for as long as the app is open
const hear = (tell: () => void) => {
  told.add(tell);
  if (!listens) {
    listens = true;
    AppState.addEventListener('change', hears);
    if (Platform.OS === 'android') {
      // it has no "inactive": there the window loses the focus on the way out
      AppState.addEventListener('blur', () => hears('blur'));
      AppState.addEventListener('focus', () => hears('focus'));
    }
  }
  return () => void told.delete(tell);
};

/** Whether the app is in front of me, covered for a moment, or left (core/leaving.ts). */
export function useFront(): Front {
  const now = useSyncExternalStore(hear, () => front, () => front);
  const all = useSyncExternalStore(hear, () => leavings, () => leavings);
  const [seen, setSeen] = useState(all);
  if (all === seen) return now;
  setSeen(all); // left and back before anything was drawn: it was still left
  return 'gone';
}

/** The microphone: what's heard fills the field (`fill`), and it's sent (`send`) as soon as it's all heard. `mic` is
 * null where the phone can't turn speech into text on the phone. Leaving the screen stops it. */
export function useMic(fill: (text: string) => void, send: (text: string) => void) {
  const [lang] = useState(listenLanguage);
  const [listening, setListening] = useState(false);
  const [unheard, setUnheard] = useState<Unheard | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const sendNow = useRef(send);
  useEffect(() => {
    sendNow.current = send;
  });
  useEffect(() => stopListening, []);

  const speak = useCallback(async () => {
    if (!lang) return;
    if (stop.current) {
      stop.current();
      return;
    }
    Keyboard.dismiss();
    setUnheard(null);
    const stopNow = await listen(lang, {
      words: (heard, final) => (final ? sendNow.current(heard) : fill(heard)),
      done: () => {
        setListening(false);
        stop.current = null;
      },
      failed: (why) => {
        setListening(false);
        stop.current = null;
        setUnheard(why);
      },
    });
    if (!stopNow) return;
    stop.current = stopNow;
    setListening(true);
  }, [lang, fill]);

  return { listening, unheard, speak, mic: lang ? { listening, press: speak } : null };
}
