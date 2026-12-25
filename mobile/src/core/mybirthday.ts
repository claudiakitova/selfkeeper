// "Did Mom write to me on my birthday?", "Where was I on my birthday in 2023?" when all that is found is a line about somebody else's
// birthday: that is no answer. Without my own birthday in my data, that is what is said; with it, a line has to be of that day or
// say it is about mine. In English and Russian.
//
// Phone-only.

import { addDays } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import { saysDay } from './theday.ts';
import * as ru from './words.ts';

const WHICH = '(?:(?:own|last|latest|past|previous|next|прошл\\p{L}+|последн\\p{L}+|следующ\\p{L}+|\\d{1,3}(?:st|nd|rd|th|-?\\p{L}{1,3})?)\\s+)*';
const DAY_RU = 'д(?:ень|ня|ню|н[её]м|не)\\s+рождени\\p{L}';
const MINE = new RegExp(`(?<!\\p{L})(?:my\\s+${WHICH}(?:birthdays?|b-?days?)(?!['’]?\\p{L})|(?:мо(?:й|ему|[её]м|ем|его)|сво(?:й|ему|[её]м|ем|его))\\s+${WHICH}${DAY_RU})`, 'iu');
const ON_IT = new RegExp(`(?<!\\p{L})(?:on|в)\\s+(?=${MINE.source})`, 'iu');
/** A line that says itself it is about my birthday. */
const SAYS_MINE = new RegExp(`${MINE.source}|(?<!\\p{L})(?:i\\s+(?:just\\s+)?turn(?:ed)?\\s+\\d|мне\\s+(?:сегодня\\s+)?(?:исполнил|\\d{1,3}\\s+(?:лет|год))|(?:happy\\s+birthday|bday)\\s+to\\s+me)`, 'iu');
/** «Что я делала в день рождения?»: with nobody named it is my own. */
const NO_ONES = new RegExp(`^(?=.*(?<!\\p{L})(?:я|мне|меня|мы|нам|мной)(?!\\p{L}))(.*?(?<!\\p{L})(?:в|на)\\s+)(${DAY_RU})((?:\\s+(?:в\\s+)?(?:\\d{4}(?:\\s+году?)?|прошлом\\s+году|этом\\s+году))?[\\s?.!]*)$`, 'iu');

export const onMine = (question: string, named: () => string | null): string => (NO_ONES.test(question) && !named() ? question.replace(NO_ONES, '$1мой $2$3') : question);

/** What is found for a question about my own birthday, unless it is about somebody else's: then what is missing. */
export function notMine(question: string, reply: Reply, life: LeadLife): Reply | null {
  if ((reply.kind !== 'answer' && reply.kind !== 'unknown') || reply.sure || !MINE.test(question)) return null;
  const russian = ru.isCyrillic(question);
  const born = life.birthday?.('me') ?? null;
  // "Did I cry on my birthday?" asks about a day nothing here knows; "Who forgot my birthday?" does not
  if (reply.kind === 'unknown' ? born || reply.birthdayOf || !ON_IT.test(question) : SAYS_MINE.test(reply.say)) return null;
  if (!born) return { kind: 'unknown', why: russian ? 'Моего дня рождения нет в моих данных.' : "My own birthday isn't in my data.", rest: [], sure: true, birthdayOf: 'me' };
  if (reply.kind === 'unknown') return null;
  // a day or two around it is still that birthday
  const years = [...new Set(reply.say.match(/(?<!\d)(?:19|20)\d\d(?!\d)/gu) ?? [])];
  if (years.some((year) => [-3, -2, -1, 0, 1, 2, 3].some((off) => saysDay(reply.say, addDays(`${year}-${born.slice(-5)}`, off))))) return null;
  return { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true };
}
