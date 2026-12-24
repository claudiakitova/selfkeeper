// What I can write down when my life doesn't have it yet: the note an "I don't know yet" in Ask opens, called like my
// question, so the same question finds it next time, and the note that tells someone's birthday ("Leo's birthday" on its
// day: core/birthdays.ts reads it). Phone-only: the screens are ui/ask/reply.tsx and a person's page.

import { birthdayIn } from './birthdays.ts';
import { danger, tells } from './danger.ts';
import { FUTURE } from './future.ts';
import { whoIsMeant } from './kin.ts';
import type { Reply } from './lead.ts';
import type { Person } from './life.ts';
import type { Mine } from './mine.ts';
import { isGone } from './people.ts';
import { shortName } from './person.ts';
import { personNamed } from './today.ts';
import * as ru from './words.ts';

/** Nobody can write down what hasn't happened; `FUTURE` (future.ts) has the most common words for it. */
const TO_COME = /(?<![а-яё])(?:выйду|женюсь|умру|рожу|встречу|найду|смогу|получу|завтра)(?![а-яё])|\b(?:tomorrow|predict\w*|forecast|guess)\b|предска|угада|погада/iu;
/** Someone's death is said on their own page, in words chosen for it, and never offered as a note to fill in. */
const DEATH = /\b(?:die[sd]?|dying|dead|deaths?|funeral|pass(?:ed)? away|passing)\b|(?<![а-яё])(?:ум[её]р|умира|смерт|похорон|погиб|не стало)/iu;
/** Mine to decide, or asked of the app itself: no answer of my life. */
const NO_FACT = /\bshould (?:i|we)\b|(?<![а-яё])(?:стоит ли|надо ли|нужно ли)(?![а-яё])|^\s*(?:(?:can|could|would|do|are) you|how (?:do|can|could) i (?:add|change|delete|remove|turn|export|import|share|save|send|use))\b/iu;
/** It is here already, in a time I handle with care, or the calendar has no such day. */
const NOT_MISSING = /handle with care|отношусь бережно|no such day|такого дня в календаре нет/iu;

/** What the note is called that would answer this question next time ("When did I learn to swim"), or null when the answer
 * isn't a thing to write down, or has its own way to: a plan, a day to remember, first words, a birthday. */
export function noteFor(question: string, reply: Reply): string | null {
  if (reply.kind !== 'unknown' || reply.plan || reply.begin || reply.noteOn || reply.more || reply.birthdayOf) return null;
  const said = question.toLowerCase().replace(/[’‘]/g, "'");
  if (danger(question) || tells(question) || [FUTURE, TO_COME, DEATH, NO_FACT].some((one) => one.test(said)) || NOT_MISSING.test(reply.why)) return null;
  const title = question.trim().replace(/[\s?!.…]+$/u, '');
  return /\p{L}{2}/u.test(title) ? title.charAt(0).toUpperCase() + title.slice(1) : null;
}

/** Whether the date is the answer: "When did I learn to swim?". Its note starts with no date, so a quick Save never says it
 * was today. */
export const asksWhen = (question: string): boolean => /^\s*(?:(?:and|so|but)\s+)?(?:when\b|(?:in |on )?(?:what|which) (?:year|month|day|date)\b)|^\s*(?:а\s+)?(?:когда|в каком (?:году|месяце)|какого числа)(?![а-яё])/iu.test(question);

/**
 * The note that tells someone's birthday: "Leo's birthday", by the first name, or by the whole one when two people share
 * it. `name` is as my life has it, or "me". Null for a group, for someone who has died, and for a name that would not be
 * read back as theirs, so the button never promises what it can't keep.
 */
export function birthdayNote(name: string, people: Person[], mine: Mine): string | null {
  if (name === 'me') return 'My birthday';
  const person = people.find((one) => one.name === name);
  if (person?.group || isGone(mine, name)) return null;
  const named = (who: string) => personNamed(people, who);
  const meant = whoIsMeant(people, mine, named);
  const capital = name.charAt(0).toUpperCase() + name.slice(1);
  for (const who of person ? [shortName(person, people), person.name] : [capital]) {
    const title = `${who}'s birthday`;
    const told = birthdayIn({ day: '2000-01-01', kind: 'my note', text: title }, (one) => named(one) !== null);
    if (told?.who && told.who !== 'me' && (!person || meant(told.who).person === name)) return title;
  }
  return null;
}

const SAYS_BIRTHDAY = /\b(?:birthday|bday|b-day)\b|(?<![а-яё])(?:день|дня) рождения(?![а-яё])/iu;
/** What a birthday's note is called from what I typed: "leo" is "Leo's birthday", and words that say it already stay. */
export function birthdayTitle(typed: string): string {
  const words = typed.trim().replace(/\s+/gu, ' ').replace(/[\s.,!]+$/u, '');
  const name = words
    .replace(/^(?:the )?(?:birthday|bday|b-day) of /iu, '')
    .replace(/(?:['’]s?)?\s*\b(?:birthday|bday|b-day)$/iu, '')
    .replace(/^my (?=\p{L})/iu, '')
    .replace(/(?<![\p{L}'’-])\p{L}/gu, (letter) => letter.toUpperCase());
  if (/^(?:me|my|mine|myself|i|я|мой|мо[её]|мой день рождения)$/iu.test(name)) return 'My birthday';
  if (ru.isCyrillic(words)) return SAYS_BIRTHDAY.test(words) ? words.charAt(0).toUpperCase() + words.slice(1) : `День рождения ${ru.declines(name) ? ru.personRu(name, 1) : name}`;
  return name ? `${name}'s birthday` : '';
}

/** Whether a note called that is read as somebody's birthday, so what the screen promises is kept. */
export const saysBirthday = (title: string, people: Person[]): boolean => birthdayIn({ day: '2000-01-01', kind: 'my note', text: title }, (one) => personNamed(people, one) !== null)?.who != null;
