// The words Ask says about the phone's own AI and the microphone, in one place: answers and drafted replies each have
// their own lines for the AI, and share the ones for the microphone.

import { MODEL_NAME } from '../../../modules/on-device-model';
import type { Unheard } from '../../data/speech';
import type { ModelWords } from '../model';

/** What the phone's own AI can do for questions about my life. */
export const LIFE_WORDS: ModelWords = {
  ready: `${MODEL_NAME} looks through my life for the line that answers, on this phone.`,
  off: 'Turn on Apple Intelligence in Settings, and it helps Ask find the right line.',
  downloadable: 'Gemini Nano can help Ask find the right line, on this phone. Android downloads it from Google, once.',
  downloading: `${MODEL_NAME} is still downloading. Until it’s ready, Selfkeeper shows what matches.`,
};

/** What the phone's own AI can do for a reply drafted for me. */
export const TWIN_WORDS: ModelWords = {
  ready: `${MODEL_NAME} writes the reply on this phone, from my own replies.`,
  off: 'Turn on Apple Intelligence in Settings, and Selfkeeper will write new replies too.',
  downloadable: 'Gemini Nano can write new replies on this phone. Android downloads it from Google, once.',
  downloading: `${MODEL_NAME} is still downloading. Until it’s ready, Selfkeeper shows what I answered before.`,
};

/** What to say when the microphone heard nothing. */
export const UNHEARD: Record<Unheard, string> = {
  'no-permission': 'To speak, allow the microphone for Selfkeeper in the phone’s Settings.',
  nothing: 'No words came through. Tap the microphone and try again.',
  language: 'This phone can’t turn speech into text in its language without the internet. Type it instead.',
  failed: 'The microphone didn’t work this time. Type it instead.',
};
/** The same under a Russian question. */
export const UNHEARD_RU: Record<Unheard, string> = {
  'no-permission': 'Чтобы диктовать, нужно разрешить Selfkeeper микрофон в настройках телефона.',
  nothing: 'Слов не слышно. Можно нажать на микрофон ещё раз.',
  language: 'Без интернета этот телефон не распознаёт речь на своём языке. Можно напечатать.',
  failed: 'Микрофон в этот раз не сработал. Можно напечатать.',
};
