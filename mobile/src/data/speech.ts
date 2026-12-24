// Speaking a question to Ask: the phone's own speech recognition (expo-speech-recognition), set never to send the voice
// over the network (requiresOnDeviceRecognition). The voice isn't saved: only the words go into the question field.
// It needs a build of the app. In Expo Go, in a browser and on phones that can't turn speech into text on the phone,
// there's no microphone button, and the keyboard's own microphone stays. The package's own JS loads its native part at
// once and fails in Expo Go, so this asks for the native part itself, as modules/on-device-model does.

import { requireOptionalNativeModule } from 'expo';
import type { ExpoSpeechRecognitionNativeEventMap, ExpoSpeechRecognitionOptions } from 'expo-speech-recognition';

type Speech = {
  isRecognitionAvailable(): boolean;
  supportsOnDeviceRecognition(): boolean;
  requestMicrophonePermissionsAsync(): Promise<{ granted: boolean }>;
  start(options: ExpoSpeechRecognitionOptions): void;
  stop(): void;
  abort(): void;
  addListener<E extends keyof ExpoSpeechRecognitionNativeEventMap>(
    event: E,
    listener: (event: ExpoSpeechRecognitionNativeEventMap[E]) => void,
  ): { remove(): void };
};

const native = requireOptionalNativeModule<Speech>('ExpoSpeechRecognition');

/** Why nothing was heard: the microphone isn't allowed, no words came, the phone can't do its language offline, or it failed. */
export type Unheard = 'no-permission' | 'nothing' | 'language' | 'failed';

/** The phone's language to listen in, like "en-US", or null when this phone can't turn speech into text on the phone. */
export function listenLanguage(): string | null {
  if (!native) return null;
  try {
    if (!native.isRecognitionAvailable() || !native.supportsOnDeviceRecognition()) return null;
  } catch {
    return null;
  }
  return Intl.DateTimeFormat().resolvedOptions().locale || 'en-US';
}

/**
 * Listens for one question. `words` gets what's heard so far, then the whole question with `final`. `done` comes when it
 * stops listening. Gives back a function that stops listening early (the words heard so far still come as final), or
 * null when it couldn't start.
 */
export async function listen(
  lang: string,
  on: { words(text: string, final: boolean): void; done(): void; failed(why: Unheard): void },
): Promise<(() => void) | null> {
  if (!native) return null;
  const speech = native;
  const { granted } = await speech.requestMicrophonePermissionsAsync();
  if (!granted) {
    on.failed('no-permission');
    return null;
  }
  const listening = [
    speech.addListener('result', (event) => {
      const text = event.results[0]?.transcript?.trim();
      if (text) on.words(text, event.isFinal);
    }),
    speech.addListener('nomatch', () => on.failed('nothing')),
    speech.addListener('error', (event) => {
      if (event.error === 'aborted') return;
      if (event.error === 'no-speech' || event.error === 'speech-timeout') on.failed('nothing');
      // on an iPhone "not-allowed" also means the phone can't do this language without the network
      else if (event.error === 'language-not-supported' || event.error === 'not-allowed') on.failed('language');
      else on.failed('failed');
    }),
    speech.addListener('end', () => {
      listening.forEach((one) => one.remove());
      on.done();
    }),
  ];
  try {
    speech.start({
      lang,
      interimResults: true,
      continuous: false,
      requiresOnDeviceRecognition: true,
      addsPunctuation: true,
      iosTaskHint: 'search',
    });
  } catch {
    listening.forEach((one) => one.remove());
    on.failed('failed');
    return null;
  }
  return () => speech.stop();
}

/** Stops listening at once, for leaving the screen. */
export function stopListening() {
  try {
    native?.abort();
  } catch {
    // nothing was listening
  }
}
