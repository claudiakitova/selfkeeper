// What I can write down when my life doesn't have it yet: the note an "I don't know yet" in Ask opens, called like my
// question, so the same question finds it next time, and the note that tells someone's birthday ("Leo's birthday" on its
// day: core/birthdays.ts reads it). Phone-only: the screens are ui/ask/reply.tsx and a person's page.

import { careHidden, type Entry, type Marks } from './ask.ts';
import { birthdayIn } from './birthdays.ts';
import { danger, tells } from './danger.ts';
import { when } from './dates.ts';
import { pastOf } from './direct.ts';
import { FUTURE } from './future.ts';
import { whoIsMeant } from './kin.ts';
import { itAsks } from './itasks.ts';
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

/** What happened, from a question about when it did, as I'd write it in a note of my own: "Met Marta" from "When did I meet Marta?",
 * so my year 2019 isn't called by a question. Null when I can't say it so. */
function happenedSo(title: string): string | null {
  const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);
  const asked = /^(?:(?:and|so|but) )?(?:when|(?:in |on )?(?:what|which) (?:year|month|day|date)) did (i|we|my \p{L}+|\p{L}+ and i|\p{L}+) (?:(first|last|finally|actually) )?(\p{L}+)((?: .+)?)$/iu.exec(title);
  if (asked) {
    const [, who, how, verb, rest] = asked;
    const did = pastOf(verb);
    if (!did || (!rest && who.toLowerCase() === 'i' && did.length < 6)) return null; // "Met" alone says nothing
    return capital(`${who.toLowerCase() === 'i' ? '' : `${who.replace(/ i$/u, ' I')} `}${how?.toLowerCase() === 'first' ? 'first ' : ''}${did}${rest}`);
  }
  const was = /^(?:when|(?:in )?(?:what|which) (?:year|month)) was i ((?:born|baptized|christened|diagnosed|promoted|hired|fired|laid off|divorced)(?: .+)?)$/iu.exec(title);
  if (was) return `I was ${was[1]}`;
  const russian = /^(?:а )?(?:когда|в каком (?:году|месяце)) (я|мы) (?:(?:в )?последний раз |точно )?(\p{L}+(?:ла|л|ли|лась|лся|лись)(?!\p{L})(?: .+)?)$/iu.exec(title);
  return russian ? capital(`${russian[1].toLowerCase() === 'мы' ? 'мы ' : ''}${russian[2]}`) : null;
}

/** What the note is called that would answer this question next time ("Learned to swim", or "Where is the spare key"), or null when the answer
 * isn't a thing to write down, or has its own way to: a plan, a day to remember, first words, a birthday. */
export function noteFor(question: string, reply: Reply): string | null {
  if (reply.kind !== 'unknown' || reply.plan || reply.begin || reply.noteOn || reply.more || reply.birthdayOf) return null;
  const said = question.toLowerCase().replace(/[’‘]/g, "'");
  if (danger(question) || (tells(question) && !itAsks(question)) || [FUTURE, TO_COME, DEATH, NO_FACT].some((one) => one.test(said)) || NOT_MISSING.test(reply.why)) return null;
  const title = question.trim().replace(/[\s?!.…]+$/u, '');
  const so = asksWhen(question) ? happenedSo(title) : null;
  if (so) return so;
  return /\p{L}{2}/u.test(title) ? title.charAt(0).toUpperCase() + title.slice(1) : null;
}

/** The note "This isn't right" opens under an answer: called by the very question, so what I write comes first when it is asked again
 * (writtenDown). Without a name when the question is no thing to keep. */
export function noteInstead(question: string): { title: string; asked: '1'; when?: '1' } | null {
  const title = question.trim().replace(/[\s?!.…]+$/u, '');
  if (danger(question) || (tells(question) && !itAsks(question)) || plain(title).split(' ').length < 3) return null;
  return { title: title.charAt(0).toUpperCase() + title.slice(1), asked: '1', ...(asksWhen(question) ? { when: '1' } : {}) };
}

/** Whether the date is the answer: "When did I learn to swim?". Its note starts with no date, so a quick Save never says it
 * was today. */
export const asksWhen = (question: string): boolean => /^\s*(?:(?:and|so|but)\s+)?(?:when\b|(?:in |on )?(?:what|which) (?:year|month|day|date)\b)|^\s*(?:а\s+)?(?:когда|в каком (?:году|месяце)|какого числа)(?![а-яё])/iu.test(question);

/** A question as it is known again in a note's title: small letters, no marks, "what's" as "what is". */
const plain = (text: string) =>
  text.toLowerCase().replace(/[’‘`]/gu, "'").replace(/ё/gu, 'е').replace(/\b(what|when|where|who|how)'s\b/gu, '$1 is').replace(/[^\p{L}\p{N}']+/gu, ' ').trim();

/** My notes by the first letters of their titles, worked out once: this is asked before every other rule. */
const BEGINS = new WeakMap<Entry[], Map<string, Entry[]>>();
function notesFrom(found: Entry[], begin: string): Entry[] {
  let by = BEGINS.get(found);
  if (!by) {
    by = new Map();
    for (const entry of found) {
      if (entry.kind !== 'my note') continue;
      const first = plain(entry.text.slice(0, 60)).slice(0, 5);
      const same = by.get(first);
      if (same) same.push(entry); else by.set(first, [entry]);
    }
    BEGINS.set(found, by);
  }
  return by.get(begin) ?? [];
}

/** What I wrote down under this very question, the newest: "A positive.", or for "When did I learn to swim?" its date,
 * "In 1994.", never my own question said back to me. */
export function writtenDown(question: string, found: Entry[], marks: Marks, today: string): Reply | null {
  const asked = plain(question);
  if (asked.split(' ').length < 3) return null;
  const notes = notesFrom(found, asked.slice(0, 5));
  if (!notes.length) return null;
  const hide = careHidden(marks, question, today) as ((entry: Entry) => boolean) | null;
  let note: Entry | null = null;
  let words = '';
  for (const entry of notes) {
    if (hide?.(entry)) continue;
    const ends = [...entry.text.matchAll(/: |$/gu)].map(({ index }) => index).find((at) => plain(entry.text.slice(0, at)) === asked);
    if (ends === undefined) continue;
    note = entry;
    words = entry.text.slice(ends + 2).trim();
  }
  if (!note) return null;
  const date = asksWhen(question) ? (ru.isCyrillic(question) ? ru.date(when(note.day)) : `${note.day.length === 10 ? 'On' : 'In'} ${when(note.day)}`) : null;
  if (!date && !words) return null;
  const say = [date, words].filter(Boolean).join(': ');
  return { kind: 'answer', say: `${say.charAt(0).toUpperCase()}${say.slice(1)}${/[.!?…]["”»)]?$/u.test(say) ? '' : '.'}`, from: 'note', lines: [note], rest: [], sure: true };
}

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
