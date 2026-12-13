// What Ask's screen and its box say, by what the box does now: questions about my life (ask), a message someone sent
// me (reply), or the first message to someone I haven't written to in a while (first). Pure, so the tests can hold the
// words in place (mobile/tests/twin.test.ts): reply mode stays until I close it, and the screen always says which mode
// it's in.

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
  /** the return key on a phone's keyboard: "Go" for a message, "Send" (the phone's word for done) for a question */
  returnKey: 'go' | 'send';
};

export function boxWords({
  mode,
  person,
  drafted,
  asked,
  listening = false,
}: {
  mode: Mode;
  /** who wrote the message, when I said */
  person: string | null;
  /** how many messages were pasted so far */
  drafted: number;
  /** how many questions were asked so far */
  asked: number;
  listening?: boolean;
}): BoxWords {
  if (mode === 'ask') {
    return {
      title: 'Ask',
      placeholder: listening ? 'Listening…' : asked + drafted ? 'Ask something else' : 'Ask about my life',
      label: 'My question',
      action: 'Ask',
      returnKey: 'send',
    };
  }
  const reply = { label: 'The message to answer', action: 'Show how I’d answer', returnKey: 'go' as const };
  if (mode === 'first' && !drafted) {
    return {
      ...reply,
      title: 'Write first',
      placeholder: person ? `When ${person} answers, paste it here` : 'When they answer, paste it here',
    };
  }
  return {
    ...reply,
    title: 'Draft my reply',
    placeholder: drafted ? 'Paste another message' : person ? `Paste what ${person} wrote` : 'Paste the message I got',
  };
}
