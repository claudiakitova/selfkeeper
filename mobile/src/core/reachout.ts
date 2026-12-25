// A message to somebody of mine when it is hard to find words: ready to send, in my language, and it says only that the day is
// hard. Phone only. The app sends nothing: the phone's share sheet opens with it, and I choose who gets it (ui/ask/Reach.tsx).

export type Reach = { title: string; words: string; under: string; failed: string };

export function reachOut(russian: boolean): Reach {
  return russian
    ? { title: 'Написать близкому человеку', words: 'У меня тяжёлый день. Позвонишь мне или напишешь?', under: 'Я выбираю, кому, и отправляю там.', failed: 'Сообщения не открылись. Эти слова можно скопировать.' }
    : { title: 'Write to someone close', words: 'I’m having a hard day. Can you call me or write back?', under: 'I choose who gets it, and I press send there.', failed: 'My messages didn’t open. I can copy these words.' };
}
