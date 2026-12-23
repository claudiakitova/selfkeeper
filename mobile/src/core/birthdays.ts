// Whose birthday a line of my life tells, one rule for Ask, a person's page and Today's Coming up (answers.py:
// birthday_in is the same rule on the computer). A birthday is told by my calendar's "Anna's birthday" or "Anna's
// birthday party" («День рождения Маши», «др Маши»), by a note or post that wishes a named person ("Happy birthday,
// Mom.", «С днём рождения, мама!»), by "Grandpa turned 90" when the one who turned is a person I talk to or a family
// word, and by my own bare "Happy birthday!" in a chat when it comes on the same day in two years. Never by a greeting
// somebody sent me, and my own birthday is never guessed: only a line that says "my birthday" is mine.
//
// No pattern runs on a line that has none of the few words a birthday needs: a life of 45,000 lines is read in one
// cheap pass.

import { casefold } from './text.ts';

/** A line that may tell a birthday. `kind` is the kind of record ("calendar", "my note", "Keep note", "diary", "Facebook
 * post", "chat"). For a chat, `text` is only my own words and `person` the one I wrote to. */
export type BirthdayLine = { day: string; kind: string; text: string; person?: string | null };

/** How a line tells it: my calendar or a note names the day, a greeting wishes someone, someone turned an age, or it is
 * my own birthday said as mine. */
export type How = 'named' | 'wished' | 'turned' | 'mine';

/** One birthday found: who (as the line says it, a family word as "Mom"; "me" for my own), the month and day, the line
 * it comes from, and how the line tells it. */
export type Found = { who: string; month: number; day: number; line: BirthdayLine; how: How };

/** The words for family a birthday line may use instead of a name, in any case they come in, as one word each. A Map:
 * a word from the data is looked up here, never as a key of a plain object. */
export const FAMILY = new Map<string, string>([
  ['mom', 'Mom'], ['mum', 'Mom'], ['mommy', 'Mom'], ['mother', 'Mom'], ['мама', 'Mom'], ['мамочка', 'Mom'], ['мамуля', 'Mom'], ['мам', 'Mom'],
  ['мамы', 'Mom'], ['маме', 'Mom'], ['мамин', 'Mom'],
  ['dad', 'Dad'], ['daddy', 'Dad'], ['father', 'Dad'], ['папа', 'Dad'], ['папочка', 'Dad'], ['пап', 'Dad'], ['папы', 'Dad'], ['папе', 'Dad'],
  ['grandma', 'Grandma'], ['granny', 'Grandma'], ['grandmother', 'Grandma'], ['бабушка', 'Grandma'], ['бабуля', 'Grandma'],
  ['бабушки', 'Grandma'], ['бабушке', 'Grandma'],
  ['grandpa', 'Grandpa'], ['grandfather', 'Grandpa'], ['дедушка', 'Grandpa'], ['деда', 'Grandpa'], ['дедуля', 'Grandpa'],
  ['дедушки', 'Grandpa'], ['дедушке', 'Grandpa'],
  ['sis', 'Sister'], ['sister', 'Sister'], ['сестра', 'Sister'], ['сестрёнка', 'Sister'], ['сестренка', 'Sister'], ['сестры', 'Sister'], ['сестре', 'Sister'],
  ['bro', 'Brother'], ['brother', 'Brother'], ['брат', 'Brother'], ['брата', 'Brother'], ['брату', 'Brother'],
]);

/** The family word a word is, or null: "mom" and «маме» are "Mom". */
export function family(word: string): string | null {
  return FAMILY.get(casefold(word).replace(/ё/g, 'е')) ?? FAMILY.get(casefold(word)) ?? null;
}

/** Words after "Happy birthday," that aren't anyone's name: never a birthday from these. */
const NOT_A_NAME = new Set(['me', 'to', 'you', 'everyone', 'all', 'guys', 'dear', 'my', 'love', 'darling', 'friend', 'friends', 'мне', 'тебя', 'всех', 'дорогой', 'дорогая']);

/** The words without which no line tells a birthday: a plain substring test before any pattern runs. */
const NEEDED = ['birthday', 'bday', 'turned', 'рожден', 'юбиле', 'др', 'исполн'];

/** "Anna's birthday", "Anna Berg's birthday party", "Mom's bday", "My birthday", at the start of a line. */
const NAMED = /^\s*([\p{L}][\p{L}-]*(?:\s+[\p{L}][\p{L}-]*)?)['’]s\s+(?:birthday|bday)(?![\p{L}\p{N}_])|^\s*(my)\s+(?:birthday|bday)(?![\p{L}\p{N}_])/iu;
/** «День рождения Маши», «др мамы», anywhere in a line. */
const NAMED_RU = /(?<![\p{L}\p{N}_])(?:[Дд](?:ень|ня|нём|нем)\s+[Рр]ождения|[Дд][Рр])\s+(\p{L}[\p{L}-]*)/u;
/** "Grandpa turned 90", "Anna Berg turned 30", at the start of a line; «Дедушке исполнилось 90». */
const TURNED = /^\s*([\p{L}][\p{L}-]*(?:\s+[\p{L}][\p{L}-]*)?)\s+turned\s+\d+(?![\p{L}\p{N}_])/iu;
const TURNED_RU = /^\s*(\p{L}[\p{L}-]*)\s+исполнил(?:ось|ся|ась)\s+\d+/iu;
/** "Grandpa's 90th" at the start of a line. */
const NTH = /^\s*([\p{L}][\p{L}-]*(?:\s+[\p{L}][\p{L}-]*)?)['’]s\s+\d+(?:st|nd|rd|th)(?![\p{L}\p{N}_])/iu;
/** A greeting at the start of a line, with the word after it: "Happy birthday, Mom!", «С днём рождения, мама!». */
const GREETING = /^\s*(?:happy\s+(?:birthday|bday)|с\s+(?:дн[её]м\s+рождения|др))(?![\p{L}\p{N}_])(?:,?\s+(?:to\s+)?(?:my\s+)?([\p{L}-]+))?/iu;
/** The same greeting in the middle of a line, after the end of a sentence: "...! Happy birthday, Mom." */
const GREETING_ANYWHERE = /(?:^|[.!?\n]\s*)((?:happy\s+(?:birthday|bday)|с\s+(?:дн[её]м\s+рождения|др))(?![\p{L}\p{N}_])[^.!?\n]*)/giu;

/** A name as a line writes it: a word or two that start with a capital letter. "toString", "__proto__" and "the
 * company" are not names. */
const capitalized = (name: string) => name.split(/\s+/).every((word) => /^\p{Lu}/u.test(word));

/**
 * Who a greeting is for, when the words say it: "Happy birthday, Mom." is Mom, «С днём рождения, Маша!» is Маша. A
 * bare "Happy birthday!!" says nobody (`bare` is true), and "Happy birthday to me" is never anyone.
 */
export function greeted(text: string): { name: string | null; bare: boolean } | null {
  const lines: string[] = [];
  for (const found of text.matchAll(GREETING_ANYWHERE)) lines.push(found[1]);
  if (!lines.length) return null;
  let bare = false;
  for (const line of lines) {
    const found = GREETING.exec(line);
    if (!found) continue;
    const word = found[1];
    if (!word) {
      bare = true;
      continue;
    }
    const relation = family(word);
    if (relation) return { name: relation, bare: false };
    if (NOT_A_NAME.has(casefold(word))) return null;
    if (capitalized(word)) return { name: word, bare: false };
  }
  return bare ? { name: null, bare: true } : null;
}

/** True when the line has one of the words a birthday needs: the cheap test before any pattern. */
export function maybeBirthday(text: string): boolean {
  const low = text.toLowerCase();
  return NEEDED.some((word) => low.includes(word));
}

/** The end of a line made from my contacts (phone.ts): the name before it is the person's whole name, however long. */
export const CONTACT = "'s birthday";

/** The kinds of line that tell a birthday: my contacts (on the phone only), my calendar, my notes and diary, my posts, and my own words in a chat. */
const KINDS = new Set(['contact', 'calendar', 'my note', 'Keep note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'chat']);

/**
 * Whose birthday one line tells, and how; null when it tells none. `known` says whether a name is a person I talk to:
 * "X turned 90" is a birthday only for them or a family word. A bare greeting in a chat is `who: null`: it counts only
 * when it comes back (birthdaysIn).
 */
export function birthdayIn(line: BirthdayLine, known: (name: string) => boolean): { who: string | null; how: How } | null {
  if (!KINDS.has(line.kind) || line.day.length !== 10 || !maybeBirthday(line.text)) return null;
  const { text } = line;
  if (line.kind === 'contact') return text.endsWith(CONTACT) ? { who: text.slice(0, -CONTACT.length), how: 'named' } : null;
  if (line.kind === 'chat') {
    // only my own words: a greeting naming someone, or a bare one to the person I wrote to
    const to = greeted(text);
    if (to?.name) return { who: to.name, how: 'wished' };
    return to?.bare && line.person && !line.person.endsWith(' (group)') ? { who: null, how: 'wished' } : null;
  }
  const named = NAMED.exec(text);
  if (named) {
    if (named[2]) return { who: 'me', how: 'mine' };
    const name = named[1].split(/\s+/).join(' ');
    const relation = family(name);
    if (relation) return { who: relation, how: 'named' };
    if (capitalized(name)) return { who: name, how: 'named' };
  }
  const ru = NAMED_RU.exec(text);
  if (ru) {
    const relation = family(ru[1]);
    if (relation) return { who: relation, how: 'named' };
    if (capitalized(ru[1])) return { who: ru[1], how: 'named' };
  }
  const to = greeted(text);
  if (to?.name) return { who: to.name, how: 'wished' };
  for (const pattern of [TURNED, NTH, TURNED_RU]) {
    const said = pattern.exec(text);
    if (!said) continue;
    const name = said[1].split(/\s+/).join(' ');
    const relation = family(name);
    if (relation) return { who: relation, how: 'turned' };
    if (capitalized(name) && known(name)) return { who: name, how: 'turned' };
  }
  return null;
}

/**
 * Every birthday the lines tell, in their order. My own bare "Happy birthday!" in a chat counts for the person I wrote
 * to once it comes on the same day of the year in two years.
 */
export function birthdaysIn(lines: Iterable<BirthdayLine>, known: (name: string) => boolean): Found[] {
  const out: Found[] = [];
  const bare = new Map<string, Set<string>>(); // person and month-day → the years
  for (const line of lines) {
    const told = birthdayIn(line, known);
    if (!told) continue;
    const month = Number(line.day.slice(5, 7));
    const day = Number(line.day.slice(8, 10));
    if (told.who !== null) {
      out.push({ who: told.who, month, day, line, how: told.how });
      continue;
    }
    const key = `${line.person}\n${line.day.slice(5)}`;
    let years = bare.get(key);
    if (!years) bare.set(key, (years = new Set()));
    years.add(line.day.slice(0, 4));
    if (years.size === 2) out.push({ who: line.person as string, month, day, line, how: 'wished' });
  }
  return out;
}

/** How much a kind of line is trusted for a birthday: my contacts have the day itself, my calendar and notes say it next, then a post of mine, then my
 * own message in a chat. */
export function trust(kind: string): number {
  if (kind === 'contact') return -1;
  if (kind === 'calendar' || kind === 'my note' || kind === 'Keep note' || kind === 'diary') return 0;
  return kind === 'chat' ? 2 : 1;
}

/** The order birthdays of one person are trusted in: the more trusted kind of line first, then the newer line. */
export function byTrust(a: Found, b: Found): number {
  return trust(a.line.kind) - trust(b.line.kind) || (a.line.day < b.line.day ? 1 : a.line.day > b.line.day ? -1 : 0);
}
