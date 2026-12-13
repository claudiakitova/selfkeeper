// What Ask and My twin both do around their thread: know when the keyboard is up, and take what I say through the
// microphone.

import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

import { listen, listenLanguage, stopListening, type Unheard } from '../../data/speech';

/** True while the keyboard is up: the field sits on it, without the room kept for the home indicator. */
export function useKeyboardUp(): boolean {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const shown = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setUp(true));
    const hidden = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setUp(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return up;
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
