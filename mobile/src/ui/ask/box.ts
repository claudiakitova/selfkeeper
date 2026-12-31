// What Ask's screen and its box say, by what the box does now: questions about my life (ask), a message someone sent
// me (reply), or the first message to someone I haven't written to in a while (first). Pure, so the tests can hold the
// words in place (mobile/tests/twin.test.ts): reply mode stays until I close it, and the screen always says which mode
// it's in.

import { caredBy, touchesCare } from '../../core/care.ts';
import { outOfTouch, type Marks } from '../../core/ask.ts';
import { isDark } from '../../core/gentle.ts';
import type { Mine } from '../../core/mine.ts';
import { maybeGone } from '../../core/same.ts';
import { latest, type Pair } from '../../core/twin.ts';
import type { Lang } from './say.ts';

export type Mode = 'ask' | 'reply' | 'first';

export type BoxWords = {
  /** the screen's title */
  title: string;
  /** what the empty box says */
  placeholder: string;
  /** the box's name, for a screen reader */
  label: string;
  /** what the round button does, for a screen reader: nothing is ever sent anywhere, so never "Send" */
  action: string;
  /** what the microphone does, for a screen reader: while it is off, and while it listens */
  speak: [string, string];
  /** the return key on a phone's keyboard: "Go" for a message, "Send" (the phone's word for done) for a question */
  returnKey: 'go' | 'send';
};

const SPEAK: [string, string] = ['Speak', 'Stop listening'];

export function boxWords({
  mode,
  writes = false,
  person,
  drafted,
  asked,
  listening = false,
  large = false,
  lang = 'en',
}: {
  mode: Mode;
  /** the phone's own AI is there to write a draft; without it the screen shows what I wrote before, and never says "draft" */
  writes?: boolean;
  /** who wrote the message, when I said */
  person: string | null;
  /** how many messages were pasted so far */
  drafted: number;
  /** how many questions were asked so far */
  asked: number;
  listening?: boolean;
  /** the phone's text is large: a question's field is one line, and a hint longer than the field is cut off */
  large?: boolean;
  /** the language of the last question: the field under a Russian answer is in Russian, as the answer is */
  lang?: Lang;
}): BoxWords {
  if (mode === 'ask' && lang === 'ru') {
    return {
      title: 'Ask', // the name of the tab
      placeholder: listening ? 'Говорю…' : large ? 'Спросить' : asked + drafted ? 'Спросить ещё' : 'Спросить о моей жизни',
      label: 'Мой вопрос',
      action: 'Спросить',
      speak: ['Продиктовать', 'Закончить диктовку'],
      returnKey: 'send',
    };
  }
  if (mode === 'ask') {
    return {
      title: 'Ask',
      placeholder: listening ? 'Listening…' : asked + drafted ? (large ? 'Ask more' : 'Ask something else') : large ? 'Ask' : 'Ask about my life',
      label: 'My question',
      action: 'Ask',
      speak: SPEAK,
      returnKey: 'send',
    };
  }
  const reply = { label: 'The message to answer', speak: SPEAK, action: 'Show how I’d answer', returnKey: 'go' as const };
  if (mode === 'first' && !drafted) {
    return {
      ...reply,
      title: writes ? 'Write first' : person ? `How I wrote to ${person}` : 'How I wrote before',
      placeholder: person ? `When ${person} answers, paste it here` : 'When they answer, paste it here',
    };
  }
  return {
    ...reply,
    title: writes ? 'Draft my reply' : 'Help me answer',
    placeholder: drafted ? 'Paste another message' : person ? `Paste what ${person} wrote` : 'Paste the message I got',
  };
}

/** Who a message can be from, in Draft my reply: the people I answered, most answered first. Never someone I said has
 * died or keep out of Today (my marks, phone-only): the list is offered, not asked for. */
export function whoCanWrite(replies: Pick<Pair, 'person'>[], marks: Marks, mine: Mine = {}): string[] {
  const n = new Map<string, number>();
  for (const pair of replies) if (!outOfTouch(marks, pair.person) && !maybeGone(mine, pair.person)) n.set(pair.person, (n.get(pair.person) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).map(([name]) => name);
}

/** Messages people really sent me, to try in Draft my reply, each with who sent it: the latest short ones, never from
 * someone I said has died or keep out of Today, nor from a time I handle with care. */
export function messagesToTry(replies: Pair[], marks: Marks, mine: Mine = {}): { text: string; person: string }[] {
  const seen = new Set<string>();
  const out: { text: string; person: string }[] = [];
  for (const pair of latest(replies, 40).filter((one) => !touchesCare(caredBy(marks), one))) {
    const text = pair.said.split('\n')[0];
    if (text.length > 40 || seen.has(text) || outOfTouch(marks, pair.person) || maybeGone(mine, pair.person) || isDark(text)) continue;
    seen.add(text);
    out.push({ text, person: pair.person });
  }
  return out;
}
