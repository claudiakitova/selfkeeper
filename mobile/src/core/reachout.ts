// A message to somebody of mine when it is hard to find words: ready to send, in the language I write to my people in, and it says
// only that the day is hard. Phone only. The app sends nothing: the phone's share sheet opens with it, and I choose who gets it (ui/ask/Reach.tsx).

import { inRussian } from './ask.ts';
import { latestReplies, type FileLife } from './readers.ts';

export type Reach = { title: string; words: string; under: string; failed: string };

/** Whether what I wrote to my people lately is mostly Russian. */
export const writesRussian = (files: Pick<FileLife, 'replies'>): boolean => inRussian(latestReplies(files.replies, 60).map(([, , , mine]) => mine).join(' '));

export function reachOut(russian: boolean): Reach {
  return russian
    ? { title: 'Написать близкому человеку', words: 'У меня тяжёлый день. Позвонишь мне сегодня или напишешь?', under: 'Ничего не уйдёт, пока я не выберу, кому, и не отправлю.', failed: 'Сообщения не открылись. Эти слова можно скопировать.' }
    : { title: 'Write to someone close', words: 'I’m having a hard day. Can you call me today, or write back?', under: 'Nothing goes out until I choose who and press send.', failed: 'My messages didn’t open. I can copy these words.' };
}
