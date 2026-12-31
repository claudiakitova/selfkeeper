// "Who did I lose touch with?", «С кем я перестала общаться?»: the people I wrote with a lot, and not for a year before my chats end.
// Whoever wrote most comes first, for forty messages with a landlord are no friendship that ended. Who has died and who is kept out isn't named.
//
// In English and Russian. Phone-only.

import { outOfTouch, type Marks } from './ask.ts';
import { dayNumber, thousands } from './dates.ts';
import { dateOf, type LeadLife, type Reply } from './lead.ts';
import * as ru from './words.ts';

const ASKED = new RegExp(`^(?:(?:so|and|а|и|ну) )?(?:who(?:m)? (?:did|have|do) i (?:lose|lost|losing) (?:touch|contact) with|who(?:m)? (?:did|have) i (?:stop(?:ped)?|quit) (?:talking|writing|texting|speaking)(?: (?:to|with))?|who (?:did i|have i) (?:drift(?:ed)?|grow[n]?) apart (?:from|with)|who (?:do i no longer|don't i|do i not) (?:talk|write|text|speak)(?: (?:to|with))?(?: any ?more)?|who (?:have i not|haven't i) (?:talked|written|texted|spoken|heard)(?: (?:to|with|from))?(?: (?:in|for) (?:a long time|a while|ages|years|forever|the longest(?: time)?))|who stopped (?:writing|talking|texting)(?: to)? me|с кем я (?:потерял[аи]? (?:связь|контакт)|перестал[аи]? (?:общаться|переписываться|разговаривать|дружить)|больше не (?:общаюсь|переписываюсь|дружу)|(?:уже )?давно не (?:общал\\p{L}+|общаюсь|переписывал\\p{L}+|говорил\\p{L}*|разговаривал\\p{L}*))|кто (?:пропал|исчез) из моей жизни|кто перестал мне писать)$`, 'iu');
/** So few messages were no talk to lose. */
const TALKED = 150;

export function byLostTouch(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/ё/gu, 'е').replace(/\s+/gu, ' ').trim();
  if (!ASKED.test(q)) return null;
  const russian = ru.isCyrillic(q);
  const all = life.people.filter(({ name, group, messages, last }) => !group && messages > 0 && last.length === 10 && !/^(?:an unknown |deleted account|instagram |facebook )/iu.test(name));
  if (!all.length) return null;
  const end = all.reduce((day, { last }) => (last > day ? last : day), '');
  // where my copy of a chat ended while we still wrote, nothing says that we stopped
  const gone = all.filter(({ name, messages, last }) => messages >= TALKED && dayNumber(end) - dayNumber(last) > 365 && !life.cut?.(name) && !outOfTouch(marks, name) && !marks.maybe?.has(name))
    .sort((a, b) => b.messages - a.messages).slice(0, 5);
  // of one or two the rule that knows whose chats only moved elsewhere tells more (answers.ts: lostTouch)
  if (gone.length < 3) return null;
  const month = (day: string) => dateOf(day.slice(0, 7), russian);
  const each = gone.map(({ name, messages, last }) => (russian ? `${name} (${ru.thousandsRu(messages)} ${ru.plural(messages, 'сообщение', 'сообщения', 'сообщений')}, последнее: ${month(last)})` : `${name} (${thousands(messages)} messages, the last in ${month(last)})`));
  const list = each.length > 1 ? `${each.slice(0, -1).join(', ')} ${russian ? 'и' : 'and'} ${each[each.length - 1]}` : each[0];
  const lines = gone.flatMap(({ name }) => life.found.find(({ kind, text }) => kind === 'person' && text.startsWith(`${name}:`)) ?? []);
  return { kind: 'answer', from: 'counted', say: russian ? `Больше года нет переписки с теми, с кем её было много: ${list}.` : `The ones I wrote with a lot, and not for over a year: ${list}.`, lines: lines.slice(0, 3), rest: lines.slice(3), sure: true, ruled: true };
}
