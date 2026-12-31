// Answers from my numbers: one or two plain sentences that count, add up or compare what the records already say, with
// the records behind them. A port of toolkit/selfkeeper/answers.py; tests/answers.test.ts checks it against the toolkit
// on Irene's made-up life. No model is used and nothing is guessed. A question that isn't one of the shapes below, or
// whose numbers the records don't hold, gets no summary, and Ask shows the matching records as before.
//
//     who I wrote with most or least           when I was happiest, and how many months were good or bad
//     my first, last, longest or shortest trip  whether I sleep or walk less than before
//     how many trips, countries, books, posts   which year had the most photos, trips, posts or messages
//     how many messages with someone            two times side by side ("this year with last year")
//     when I first or last wrote with someone   what a year, a season or a month was like
//
// ask.ts (summary) reads the question, its times, its people and its words, and calls summarize here; this file only
// does the arithmetic, so it doesn't need the search, and ask.ts can import it without a loop. A question asked in
// Russian gets its sentence in Russian, from the same shapes said in Russian words (SHAPES_RU).

import type { Entry, Time } from './ask.ts';
import { addDays, count, joined, MONTH_NAMES, SHORT, thousands, when } from './dates.ts';
import { kindsIn } from './kinds.ts';
import { casefold } from './text.ts';
import { birthdayIn, birthdaysIn, byTrust, family, maybeBirthday, nominative, type BirthdayLine, type Found } from './birthdays.ts';
import { bestAndLowest, daysByMood, moodSaid, moodsOf, moodsWithin, together, type Moods } from './moods.ts';
import * as ru from './words.ts';

/** How ask.ts read the question (ask.py: summary). */
export type Reading = {
  /** the question casefolded, short forms written out, typos corrected, its everyday times taken out */
  text: string;
  /** its words that are its own: not stop words, kind hints, months or selecting words like "most" */
  own: string[];
  /** the kinds of record its everyday words point to */
  kinds: string[];
  /** each time it names */
  times: Time[];
  /** whether it names a month or season of no year in particular */
  vague: boolean;
  /** the people (names from the person records) it names */
  people: string[];
  /** its own words that name those people ("ане" for Anna Berg) */
  named?: string[];
  /** whether it is asked in Russian: then the Russian shapes read it and say the sentence */
  russian?: boolean;
  /** "f" or "m" when a Russian question's past tense shows who asks */
  gender?: 'f' | 'm' | null;
  /** this month, as a month number */
  today: number;
  /** today, as "YYYY-MM-DD" */
  day?: string;
  /** whether it asks only for the newest records (ask.ts: newest) */
  newest?: boolean;
  /** for a question about how I felt around something: the record it is about (ask.ts: anchor) */
  anchor?: Entry | null;
  /** for a question that asks when: the record the search puts first */
  top?: Entry | null;
  /** the whole question casefolded, short forms written out, with its times and kind phrases still in it */
  asked?: string;
  /** what I wrote in my chats, each reply with the message before it (kind "chat") */
  chats?: Entry[];
  /** Phone-only (my marks, ask.ts: Marks): true for someone I said has died and didn't ask about by name. They are
   * left out of what suggests getting in touch: who I lost touch with, the next birthdays. Counted like anyone in
   * most and least: by the owner's decision of Dec 21, 2026, "Don't bring X up" only means the app never brings X up
   * by itself, so someone kept out of Today is never left out of an answer to what I asked. */
  leftOut?: (name: string) => boolean;
  /** Phone-only: true for someone I said has died or keep out, when the question doesn't name them. Asked who I wrote with most, I get everyone;
   * asked what 2024 was like or who my best friend is, it is the app that names someone, and then it is the next one. */
  unasked?: (name: string) => boolean;
  /** The same people by name, also those who have no chat here: a birthday can be anybody's. */
  out?: string[];
  /** Whether a line of mine says that somebody died who is only a name in a birthday: phone only. */
  died?: (who: string, alive: string, on?: string) => boolean;
  /** Whether a line tells of a death or a bad illness (whenlost.ts): "on this day" doesn't bring it up. Phone only. */
  grim?: (entry: Entry) => boolean;
  /** Whether I marked them as gone, or a line of mine says that they died or that we parted: phone only. */
  lost?: (name: string) => boolean;
  /** Phone-only: for someone I said has died, the line that says so ("Grandpa died in March 2026."), else null */
  gone?: (name: string) => string | null;
  /** Phone-only: true for a record from a year or month I handle with care that the question doesn't name */
  hidden?: (entry: Entry) => boolean;
  /** Phone-only: true for someone whose chat ends here only because my copy of it does: we may write every day */
  cut?: (name: string) => boolean;
  /** Phone-only: my chats that go on in a file that isn't here, in a sentence, or "" */
  missing?: (russian: boolean) => string;
};


/** One or two sentences, and the records behind them, the most telling first. */
/** `alone`: the sentence says my records don't know, and no records are shown under it. */
/** `whole` (phone-only): it says what a whole time was like, so no line of mine with a word of the question leads instead;
 * `time` with it: the year ("2026") or month ("2026-05") it was about, which has a page of its own. */
export type Summary = { text: string; records: Entry[]; alone?: boolean; about?: string; whole?: boolean; time?: string; birthdayOf?: string };

const TOP_PEOPLE = 6; // a monthly "messages" line names at most this many people (ask.ts: records)
const WORD = /[\p{L}\p{N}]+/gu;

/** Python's \b in a pattern: a word is letters, numbers and _ in any language. */
const WB = '(?:(?<![\\p{L}\\p{N}_])(?=[\\p{L}\\p{N}_])|(?<=[\\p{L}\\p{N}_])(?![\\p{L}\\p{N}_]))';
const rx = (pattern: string) => new RegExp(pattern.replace(/\\b/g, WB), 'u');
const has = (pattern: string, text: string) => rx(pattern).test(text);

const PERSON = /^(.*): first message (.+?), last message (.+?), ([\d,]+) messages$/u;
const ITEM = /(.+?) \(([\d,]+)\)(?:, |$)/gu;
const TRIP = /^Trip to (.*?), ((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d.*?\d{4}), (\d+) days, ([\d,]+) photos(?:: .*)?$/u;
const COUNTRIES = /^(.*) \(([^()]*)\)$/u;
const PHOTOS = /^([\d,]+) photos?(?:, taken in .*)?$/u;
const PHOTOS_YEAR = /^([\d,]+) photos? dated only by the year in their name$/u;
const SLEEP = /^Slept (\d+) h (\d+) min a night on average \(\d+ nights?\)$/u;
const STEPS = /^([\d,]+) steps a day on average \(\d+ days?\)$/u;
const WHEN = /^(?:(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (?:\d+, )?)?(\d{4})$/u;
const POSTS = kindsIn(['Facebook post', 'Instagram post', 'X post']);
const SAD = '\\b(?:unhappy|sad|sadder|saddest|sadness|depressed|anxious|anxiety|stressed|stress|lonely|angry|upset|hardest|worst)\\b';

/** Words a question may have besides the ones a shape looks for, and still be that shape: "which year did I take the
 * most photos" has "year" and "take". Any other word ("how many books about Japan") means it asks something more
 * particular. */
const FILLER = new Set(
  `take took taken make made get got go went gone year years month months time times overall total number count altogether
people person anyone send sent receive received exchange exchanged`.split(/\s+/),
);

// ---------- small helpers ----------

const number = (text: string) => Number(text.replace(/,/g, ''));
const monthNumber = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;

/** The first and last month a record's day covers: a year covers twelve. */
function monthsOf(day: string): [number, number] {
  if (day.length >= 7) return [monthNumber(day), monthNumber(day)];
  const year = Number(day.slice(0, 4)) * 12;
  return [year, year + 11];
}

/** A month number as the records write that month: "Apr 2025". */
const monthOf = (n: number) => `${SHORT[n % 12]} ${Math.floor(n / 12)}`;

/** "in 2023", "in March 2021", "from June to August 2026", "before 2023". */
const during = (label: string) => (label.startsWith('before ') ? label : label.includes(' to ') ? `from ${label}` : `in ${label}`);

/** "for 2022", "from before 2022": what I have none of. */
const forTime = (label: string) => `${label.startsWith('before ') ? 'from' : 'for'} ${label}`;

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function inside(entry: Entry, first: number, last: number): boolean {
  const [a, b] = monthsOf(entry.day);
  return first <= a && b <= last;
}

function overlaps(entry: Entry, first: number, last: number): boolean {
  const [a, b] = monthsOf(entry.day);
  return a <= last && b >= first;
}

/** The month a date written as the records write it falls in ("Aug 28, 2025" or "Aug 2025"); a year alone is its last
 * month, so a person's last message in "2025" counts as possible all year. */
function monthFrom(text: string): number | null {
  const found = WHEN.exec(text);
  if (!found) return null;
  return Number(found[2]) * 12 + (found[1] ? SHORT.indexOf(found[1]) : 11);
}

/** The question's own words that a shape doesn't account for: not filler, not `allowed`, not a word of `names`, and not
 * a word that names a person ("Аня" for Anna Berg). */
function leftover(reading: Reading, allowed: Iterable<string> = [], names: string[] = []): string[] {
  const nameWords = new Set([...names.flatMap((name) => (name.match(WORD) ?? []).map(casefold)), ...(reading.named ?? [])]);
  const fine = new Set(allowed);
  return reading.own.filter((word) => !FILLER.has(word) && !fine.has(word) && !nameWords.has(word));
}

/** "How did my sleep change from 2024 to 2025?", "what's the difference between 2019 and 2023?", "как изменился мой сон"
 * (answers.py: CHANGED). */
const CHANGED = /(?<![\p{L}\p{N}_])(?:(?:chang(?:e|ed|es|ing)|differ[\p{L}\p{N}_]*)(?![\p{L}\p{N}_])|измени|поменя|отлич|разниц)/u;
const CHANGED_WORDS = ['change', 'changed', 'changes', 'changing', 'differ', 'differs', 'different', 'difference', 'differences'];

/** Whether a question asks only how something changed: "how has my mood changed", not "how did I feel when I changed
 * jobs" (answers.py: only_changed). */
const onlyChanged = (reading: Reading) =>
  CHANGED.test(reading.text) && leftover(reading, [...CHANGED_WORDS, 'how', 'как']).every((word) => CHANGED.exec(word)?.index === 0);

const onlyKinds = (reading: Reading, kinds: string[]) => reading.kinds.every((kind) => kinds.includes(kind));

// ---------- what the records say ----------

type Person = { name: string; messages: number; first: number; last: number | null; entry: Entry };

/** Each person's record: name, messages in all, the months of the first and last message, the record. */
function people(found: Entry[]): Person[] {
  const out: Person[] = [];
  for (const entry of found) {
    if (entry.kind !== 'person') continue;
    const said = PERSON.exec(entry.text);
    if (!said) continue;
    const first = monthFrom(said[2]);
    out.push({ name: said[1], messages: number(said[4]), entry, first: first ?? monthsOf(entry.day)[0], last: monthFrom(said[3]) });
  }
  return out;
}

/** A group chat or an unknown number isn't a person to name in "who". */
const isPerson = (name: string) => !name.endsWith(' (group)') && !name.startsWith('an unknown ');

/** "Messages with Anna Berg (11), Book club (group) (7)" → [["Anna Berg", 11], ["Book club (group)", 7]]. */
function items(text: string): [string, number][] | null {
  const rest = text.slice('Messages with '.length);
  const out = [...rest.matchAll(ITEM)].map((found) => [found[1], number(found[2])] as [string, number]);
  return out.map(([name, n]) => `${name} (${thousands(n)})`).join(', ') === rest ? out : null;
}
/** The same for the phone's other answers, none when the line can't be read. */
export const messagesWith = (text: string): [string, number][] => items(text) ?? [];

type Counted = { low: Map<string, number>; high: Map<string, number>; lines: Entry[] };

/**
 * Messages from month `first` to month `last`, as the monthly lines state them (low) and the most each name could have
 * had (high), and the lines. A line names only the TOP_PEOPLE people written with most that month, so a person it
 * leaves out who was writing then (between their first and last message) had at most as many as the last name in it;
 * a month with no line had no messages. Null when a line can't be read.
 */
function messagesBetween(found: Entry[], first: number, last: number): Counted | null {
  const everyone = people(found);
  const low = new Map<string, number>(everyone.map((person) => [person.name, 0]));
  const more = new Map<string, number>();
  const lines: Entry[] = [];
  for (const entry of found) {
    if (entry.kind !== 'messages' || !inside(entry, first, last)) continue;
    const said = items(entry.text);
    if (!said) return null;
    lines.push(entry);
    for (const [name, n] of said) low.set(name, (low.get(name) ?? 0) + n);
    if (said.length >= TOP_PEOPLE) {
      const month = monthsOf(entry.day)[0];
      const named = new Set(said.map(([name]) => name));
      const least = Math.min(...said.map(([, n]) => n));
      for (const person of everyone) {
        if (!named.has(person.name) && person.first <= month && (person.last === null || month <= person.last)) {
          more.set(person.name, (more.get(person.name) ?? 0) + least);
        }
      }
    }
  }
  const high = new Map([...low].map(([name, n]) => [name, n + (more.get(name) ?? 0)]));
  return { low, high, lines };
}

const same = (a: Map<string, number>, b: Map<string, number>) => [...a].every(([name, n]) => b.get(name) === n);
const total = (counts: Map<string, number>) => [...counts.values()].reduce((sum, n) => sum + n, 0);

/** The first names of `order` (most first, or least first) whose place and number are certain: their number is exact,
 * and no one after them could have had as many (or as few). */
function sure(order: string[], low: Map<string, number>, high: Map<string, number>, most = true, limit = 3): string[] {
  const out: string[] = [];
  for (let place = 0; place < order.length; place++) {
    const name = order[place];
    const others = order.slice(place + 1);
    const [mine, top] = [low.get(name) as number, high.get(name) as number];
    if (mine !== top) break;
    if (most && others.some((other) => (high.get(other) as number) >= mine)) break;
    if (!most && others.some((other) => (low.get(other) as number) <= top)) break;
    out.push(name);
    if (out.length === limit) break;
  }
  return out;
}

type Trip = { entry: Entry; places: string[]; countries: string[]; dates: string; span: string; days: number };

/** Each trip record read back: places, countries, dates, days. */
function trips(found: Entry[]): Trip[] {
  const out: Trip[] = [];
  for (const entry of found) {
    if (entry.kind !== 'trip') continue;
    const said = TRIP.exec(entry.text);
    if (!said) continue;
    let [where, countries] = [said[1], ''];
    const split = COUNTRIES.exec(where);
    if (split) [where, countries] = [split[1], split[2]];
    out.push({
      entry,
      places: where.split(', '),
      countries: countries ? countries.split(', ') : [],
      dates: said[2].split(' – ').join(' to ').split('–').join(' to '),
      span: said[2],
      days: Number(said[3]),
    });
  }
  return out;
}

/** The last day of a trip: one from April 30 to May 6 is where I was in May too. */
const lastDay = ({ entry, days }: Trip): string => (entry.day.length === 10 ? addDays(entry.day, days - 1) : entry.day);

/** "to Tokyo and Kyoto (Japan), Apr 5 to 18, 2025, 14 days". */
function tripSaid(trip: Trip): string {
  const countries = trip.countries.length ? ` (${joined(trip.countries)})` : '';
  return `to ${joined(trip.places)}${countries}, ${trip.dates}, ${count(trip.days, 'day')}`;
}

/** The one time the question names, or null when it names none; false when it names more than one, or a month of no
 * year in particular, or a time no record falls in (the search already says so). */
function inTime(reading: Reading, found: Entry[]): Time | null | false {
  if (reading.vague || reading.times.length > 1) return false;
  if (!reading.times.length) return null;
  const [, first, last] = reading.times[0];
  return found.some((entry) => overlaps(entry, first, last)) ? reading.times[0] : false;
}

/** The words of names of places as people type them: "krakow" for Kraków (answers.py: place_words). */
const placeWords = (names: string[]) => new Set(names.flatMap((name) => (name.match(WORD) ?? []).map((word) => ru.plain(casefold(word)))));
/** The trips to what is left of a question, and the names of it as the records write them: "trip to krakow" is the ones to Kraków, not one
 * whose note has the word. Null when no trip has all of these words in its places and countries (answers.py: trips_to). */
function tripsTo(every: Trip[], rest: string[]): { every: Trip[]; named: string[] } | null {
  const asked = rest.map(ru.plain);
  const there = every.filter((trip) => { const have = placeWords([...trip.places, ...trip.countries]); return asked.every((word) => have.has(word)); });
  const named = [...new Set(there.flatMap((trip) => [...trip.places, ...trip.countries]).filter((name) => [...placeWords([name])].some((word) => asked.includes(word))))];
  const towns = named.filter((name) => there.some(({ places }) => places.includes(name))); // "Reykjavik, Iceland" is one place
  return named.length ? { every: there, named: towns.length ? towns : named } : null;
}

// ---------- the shapes ----------

type Shape = (found: Entry[], reading: Reading) => Summary | null;

/** Messages with each person, overall from each person's record or in a time from the monthly lines, with the records
 * behind some names; null when a line can't be read (answers.py: counts_of_people). */
function countsOfPeople(
  found: Entry[],
  time: Time | null,
): { low: Map<string, number>; high: Map<string, number>; backing: (names: string[]) => Entry[] } | null {
  if (time === null) {
    const everyone = new Map(people(found).map((person) => [person.name, person]));
    const low = new Map([...everyone].map(([name, person]) => [name, person.messages]));
    return { low, high: low, backing: (names) => names.map((name) => (everyone.get(name) as Person).entry) };
  }
  const counted = messagesBetween(found, time[1], time[2]);
  if (!counted) return null;
  return { low: counted.low, high: counted.high, backing: () => counted.lines };
}

/** The same without those the app doesn't bring up by itself (Reading.unasked), and without the lines that name them. */
function withoutUnasked(counted: NonNullable<ReturnType<typeof countsOfPeople>>, reading: Reading): typeof counted {
  const { unasked } = reading;
  if (!unasked) return counted;
  const left = (counts: Map<string, number>) => new Map([...counts].filter(([name]) => !unasked(name)));
  return { low: left(counted.low), high: left(counted.high), backing: (names) => counted.backing(names).filter((entry) => !messagesWith(entry.text).some(([name]) => unasked(name))) };
}

/** Whether a group chat would have been named among `chosen` had groups counted (answers.py: groups_left_out). */
function groupsLeftOut(low: Map<string, number>, chosen: string[], most: boolean): boolean {
  const edge = low.get(chosen[chosen.length - 1]) as number;
  return [...low].some(([name, n]) => !isPerson(name) && n > 0 && (most ? n > edge : n < edge));
}

/** The people of a most or least answer, `chosen` first, then everyone else in the same order, group chats left out
 * (answers.py: in_order). */
function inOrder(low: Map<string, number>, high: Map<string, number>, chosen: string[], most: boolean): string[] {
  const rest = [...low.keys()].filter((name) => isPerson(name) && !chosen.includes(name) && (most || (high.get(name) as number) > 0));
  const byName = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  rest.sort((a, b) =>
    most ? (low.get(b) as number) - (low.get(a) as number) || byName(a, b) : (high.get(a) as number) - (high.get(b) as number) || byName(a, b));
  return [...chosen, ...rest];
}

/** The people written with most (or least) whose place is sure, up to three; none when the first wrote nothing. */
function chosenPeople(low: Map<string, number>, high: Map<string, number>, most: boolean): string[] {
  const names = [...low.keys()].filter((name) => isPerson(name) && (most || (high.get(name) as number) > 0));
  const order = most
    ? [...names].sort((a, b) => (low.get(b) as number) - (low.get(a) as number))
    : [...names].sort((a, b) => (high.get(a) as number) - (high.get(b) as number));
  const chosen = sure(order, low, high, most);
  return chosen.length && low.get(chosen[0]) ? chosen : [];
}

/** Phone only: the one I wrote with most, where a month that doesn't name them leaves only their number open. They're first all the same when
 * nobody else could have had as many. */
function firstByFar(low: Map<string, number>, high: Map<string, number>): string | null {
  const [first, ...others] = [...low.keys()].filter(isPerson).sort((a, b) => (low.get(b) as number) - (low.get(a) as number));
  const its = first ? (low.get(first) as number) : 0;
  return its > 0 && others.every((other) => (high.get(other) as number) < its) ? first : null;
}

/** Who I wrote with most or least: overall from each person's record, in a time from the monthly lines. */
const who: Shape = (found, reading) => {
  const { text } = reading;
  const asked = rx('\\b(most|least|fewest|closest)\\b').exec(text);
  if (!has('\\bwho(?:m)?\\b', text) || !asked || reading.people.length || !onlyKinds(reading, ['person', 'messages'])) return null;
  if (leftover(reading, ['text', 'texted', 'message', 'messages', 'chat', 'chatted', 'talk', 'talked', 'spoke', 'speak', 'closest']).length) return null;
  const most = asked[1] === 'most' || asked[1] === 'closest';
  const time = inTime(reading, found);
  if (time === false) return null;
  const counted = countsOfPeople(found, time);
  if (!counted) return null;
  const { backing, low, high } = counted;
  const chosen = chosenPeople(low, high, most);
  const first = most && time && !chosen.length ? firstByFar(low, high) : null;
  if (first && time) return { text: `${capital(during(time[0]))} I wrote most with ${first}: at least ${count(low.get(first) as number, 'message')}.`, records: backing(inOrder(low, high, [first], true)) };
  if (!chosen.length) return null;
  let said = `I wrote ${most ? 'most' : 'least'} with ${chosen[0]}: ${count(low.get(chosen[0]) as number, 'message')}.`;
  if (time) said = `${capital(during(time[0]))} ${said}`;
  if (chosen.length > 1) said += ` Then ${joined(chosen.slice(1).map((name) => `${name} (${thousands(low.get(name) as number)})`))}.`;
  if (groupsLeftOut(low, chosen, most)) said += ' Group chats are left out.';
  return { text: said, records: backing(inOrder(low, high, chosen, most)) };
};

const ONE_SIDE = '\\bfrom\\b|\\bsen[dt]\\b|\\bgot\\b|\\breceiv\\w*|\\b(?:wrote|write|written)\\s+(?:to|me)\\b|\\bto\\s+me\\b';

/** What to add when a question asks for one side ("from Mom", "I wrote to Mom") (answers.py: sides): my records count
 * the messages of a chat, not who wrote them, so the sentence says the number is both of us together. */
function sides(reading: Reading): string {
  const { text } = reading;
  const oneSideRu = `${RB}(?:от|мне|получил${L}*|отправил${L}*|прислал${L}*)(?!${L})|${RB}я\\s+(?:на)?писал`;
  const both = has('\\beach\\s+other\\b|\\bbetween\\b', text) || hasR(`${RB}(?:друг\\s+друг|между)`, text);
  if (both || !(reading.russian ? hasR(oneSideRu, text) : has(ONE_SIDE, text))) return '';
  return reading.russian ? '; по моим данным не видно, кто сколько написал' : "; my data doesn't say who wrote how many";
}

/** How many messages I had with one person, overall or in a time. */
const withPerson: Shape = (found, reading) => {
  const { text } = reading;
  if (!has('\\bhow\\s+many\\b|\\bnumber\\s+of\\b', text) || !has('\\b(?:messages?|texts?|texted)\\b', text)) return null;
  if (reading.people.length !== 1 || !onlyKinds(reading, ['person', 'messages'])) return null;
  const name = reading.people[0];
  if (leftover(reading, ['text', 'texted', 'message', 'messages', 'write', 'wrote'], [name]).length) return null;
  const time = inTime(reading, found);
  if (time === false) return null;
  if (time === null) {
    const person = people(found).find((one) => one.name === name);
    return person ? { text: `${name} and I wrote ${count(person.messages, 'message')} to each other${sides(reading)}.`, records: [person.entry] } : null;
  }
  const counted = messagesBetween(found, time[1], time[2]);
  if (!counted || !counted.low.has(name)) return null;
  if (!counted.high.get(name)) return noneWith(found, name, [time], [during(time[0])], false);
  if (!counted.low.get(name)) return null; // a month names only the people I wrote with most: "at least 0" says nothing
  const least = counted.low.get(name) === counted.high.get(name) ? '' : 'at least ';
  const theirs = counted.lines.filter((entry) => (items(entry.text) ?? []).some(([said]) => said === name));
  return {
    text: `${capital(during(time[0]))} ${name} and I wrote ${least}${count(counted.low.get(name) as number, 'message')} to each other${sides(reading)}.`,
    records: theirs,
  };
};

/** When I first or last wrote with one person, from their record. */
const firstOrLast: Shape = (found, reading) => {
  const { text } = reading;
  const asked = rx('\\b(first|last|latest|most\\s+recently|start(?:ed)?|began|begin)\\b').exec(text);
  if (!asked || !has('\\b(?:talk\\w*|text\\w*|messag\\w*|chat\\w*|wr[io]te|writ\\w*|spoke|speak\\w*|heard?|contact\\w*)\\b', text)) return null;
  if (reading.people.length !== 1 || reading.times.length || reading.vague || !onlyKinds(reading, ['person', 'messages'])) return null;
  const name = reading.people[0];
  if (leftover(reading, ['text', 'texted', 'message', 'messages', 'contact', 'contacted', 'hear', 'heard', 'spoke', 'speak', 'start', 'started', 'began', 'begin', 'texting', 'talking', 'writing', 'chatting'], [name]).length) {
    return null;
  }
  const person = people(found).find((one) => one.name === name);
  if (!person) return null;
  const said = PERSON.exec(person.entry.text) as RegExpExecArray;
  const first = asked[1] !== 'last' && asked[1] !== 'latest' && !asked[1].startsWith('most'); // "when did we start texting" asks for the first
  // phone only: my copy of the chat ends there, and we may write every day since
  if (!first && reading.cut?.(name)) return { text: `The last message between ${name} and me that is here is from ${said[3]}, where my copy of that chat ends.`, records: [person.entry] };
  return { text: `The ${first ? 'first' : 'last'} message between ${name} and me was on ${said[first ? 2 : 3]}.`, records: [person.entry] };
};

/** My first, last, longest or shortest trip, how many trips, and the countries of my trips. */
const TIME_IN = '\\b(?:first|last|latest)\\s+time\\s+(?:(?:i|we)\\s+(?:was|were|had\\s+been)\\s+)?in\\b|\\bwas\\s+i\\s+first\\s+in\\b';
const tripShape: Shape = (found, reading) => {
  const { text } = reading;
  const countries = has('\\bcountr(?:y|ies)\\b', text);
  const been = has(TIME_IN, text); // "my first time in Lisbon" is told by my trips
  if (!countries && !reading.kinds.includes('trip') && !been && !has('\\b(?:trips?|journeys?|cities\\s+did\\s+i\\s+visit)\\b', text)) return null;
  if (!onlyKinds(reading, ['trip']) || reading.people.length) return null;
  const time = inTime(reading, found);
  if (time === false) return null;
  let label = time ? ` ${during(time[0])}` : '';
  let every = trips(found).filter((trip) => !time || inside(trip.entry, time[1], time[2]));
  if (countries) {
    if (leftover(reading, ['country', 'countries', 'visit', 'visited', 'been']).length) return null;
    const names = [...new Set(every.flatMap((trip) => trip.countries))];
    if (!names.length) return null;
    const more = every.some((trip) => trip.countries.length >= 3) ? 'at least ' : ''; // a trip's record names three at most
    return {
      text: `I went to ${more}${count(names.length, 'country', 'countries')} on my trips${label}: ${joined(names)}.`,
      records: every.filter((trip) => trip.countries.length).map((trip) => trip.entry),
    };
  }
  if (has('\\b(?:cities|towns|places)\\b', text) && has('\\bhow\\s+many\\b|\\b(?:which|what)\\b', text)) {
    if (leftover(reading, ['cities', 'towns', 'places', 'visit', 'visited', 'been']).length) return null;
    const names = [...new Set(every.flatMap((trip) => trip.places))];
    if (!names.length) return null;
    const more = every.some((trip) => trip.places.length >= 6) ? 'at least ' : ''; // a trip's record names six at most
    return { text: `I went to ${more}${count(names.length, 'place')} on my trips${label}: ${joined(names.slice(0, 12))}${names.length > 12 ? ', and more' : ''}.`, records: every.map((trip) => trip.entry) };
  }
  // what's left of the question has to be in the trip: "my last trip to Lisbon" (not "my last trip with Leo")
  const rest = leftover(reading, ['trip', 'trips', 'journey', 'journeys', 'visit', 'visited']);
  const to = rest.length ? tripsTo(every, rest) : null;
  if (been && !to) return null; // "the first time in years"
  if (to) every = to.every;
  if (has('\\bhow\\s+many\\b|\\bnumber\\s+of\\b', text)) {
    if (rest.length) return null;
    if (!every.length) return { text: `My records have no trips${label}.`, records: [] };
    let said = `I went on ${count(every.length, 'trip')}${label}`;
    said += every.length === 1 ? `: ${tripSaid(every[0])}.` : `. The latest was ${tripSaid(every[every.length - 1])}.`;
    return { text: capital(said), records: [...every].reverse().map((trip) => trip.entry) };
  }
  if (!every.length || (rest.length && !to)) return null;
  if (to) label = ` to ${joined(to.named)}${label}`;
  for (const [pattern, longest, word] of [['\\blongest\\b', true, 'longest'], ['\\bshortest\\b', false, 'shortest']] as const) {
    if (!has(pattern, text)) continue;
    const days = (longest ? Math.max : Math.min)(...every.map((trip) => trip.days));
    const tied = every.filter((trip) => trip.days === days);
    if (tied.length === 1) return { text: `My ${word} trip${label} was ${tripSaid(tied[0])}.`, records: [tied[0].entry] };
    const places = tied.map((trip) => `${joined(trip.places)} (${monthOf(monthsOf(trip.entry.day)[0])})`);
    return { text: `My ${word} trips${label}, ${count(days, 'day')} each, were to ${joined(places)}.`, records: tied.map((trip) => trip.entry) };
  }
  if (has('\\b(?:first|earliest)\\b', text)) return { text: `My first trip${label} was ${tripSaid(every[0])}.`, records: [every[0].entry] };
  if (has('\\b(?:last|latest|recent|most\\s+recent)\\b', text)) {
    const trip = every[every.length - 1];
    return { text: `My last trip${label} was ${tripSaid(trip)}.`, records: [trip.entry] };
  }
  return null;
};

/** What "how many" can count: records that are one thing each, named by the words a question uses for them, with how
 * a sentence says the count, and whether to name them. */
const THINGS: [pattern: string, kinds: string[], verb: string, noun: string, nouns: string, named: boolean][] = [
  ['\\bbooks?\\b', ['book read'], 'I read', 'book', 'books read', true],
  ['\\b(?:posts?|posted|tweets?)\\b', POSTS, 'I wrote', 'post', 'posts', false],
  ['\\bnotes?\\b', ['my note', 'Keep note'], 'I wrote', 'note', 'notes', true],
  ['\\b(?:calendar|events?|appointments?)\\b', ['calendar'], 'My calendar has', 'event', 'calendar events', true],
  ['\\b(?:workouts?|trainings?)\\b', ['workout'], 'I did', 'workout', 'workouts', false],
  ['\\b(?:phone\\s+)?calls?\\b', ['call'], 'My call history has', 'call', 'calls', false],
  ['\\breminders?\\b', ['reminder'], 'I ticked off', 'reminder', 'reminders ticked off', true],
  ['\\b(?:ai|chatgpt|gpt)\\b', ['AI chat'], 'I started', 'AI chat', 'AI chats', true],
];
/** Which calls "how many calls did I make" asks about (answers.py: CALL_SIDES): the words, how the sentence starts, what
 * they are called when there are none, and how such a call's line begins (or doesn't). */
const CALL_SIDES: [pattern: string, verb: string, nouns: string, is: (text: string) => boolean][] = [
  ['\\b(?:make|made)\\b', 'I made', 'calls I made', (text) => text.startsWith('Called ')],
  ['\\b(?:get|got|receive|received)\\b', 'I got', 'calls I got', (text) => !text.startsWith('Called ')],
  ['\\bmiss(?:ed)?\\b', 'I missed', 'missed calls', (text) => text.startsWith('Missed ')],
];
const CALL_WORDS = ['make', 'made', 'get', 'got', 'receive', 'received', 'miss', 'missed'];
/** A Map, so a word like "constructor" is only a word. */
const PLATFORMS = new Map(Object.entries({ facebook: 'Facebook post', instagram: 'Instagram post', twitter: 'X post', x: 'X post' }));
const COUNTED_WORDS = new RegExp(
  `^(?:posts?|tweets?|notes?|events?|appointments?|workouts?|trainings?|reminders?|phone|calls?|ai|chatgpt|gpt|chats?|photos?|pictures?|messages?|texts?|calendar|${[...PLATFORMS.keys()].join('|')})$`,
  'u',
);

/** How many books, posts, notes, calendar events or AI chats (counted one by one), or photos or messages (added up from
 * the monthly lines, when they state the number). */
const howMany: Shape = (found, reading) => {
  const { text } = reading;
  if (!has('\\bhow\\s+many\\b|\\bnumber\\s+of\\b', text) || reading.people.length) return null;
  const asked = THINGS.filter(([pattern]) => has(pattern, text));
  const photos = has('\\b(?:photos?|pictures?)\\b', text);
  const messages = has('\\b(?:messages?|texts?)\\b', text);
  if (asked.length + Number(photos) + Number(messages) !== 1) return null;
  const time = inTime(reading, found);
  if (time === false) return null;
  const label = time ? ` ${during(time[0])}` : '';
  const within = found.filter((entry) => !time || inside(entry, time[1], time[2]));
  const allowed = reading.own.filter((word) => COUNTED_WORDS.test(word));
  if (leftover(reading, [...allowed, ...(asked[0]?.[1][0] === 'call' ? CALL_WORDS : []), 'did', 'do', 'done', 'tick', 'ticked', 'off', 'finish', 'finished', 'write', 'wrote', 'written', 'start', 'started', 'keep', 'kept', 'have', 'has']).length) return null;
  if (photos) {
    const partly = (entry: Entry) => time && PHOTOS_YEAR.test(entry.text) && overlaps(entry, time[1], time[2]) && !inside(entry, time[1], time[2]);
    if (found.some((entry) => entry.kind === 'photos' && partly(entry))) return null; // how many of a year's photos fall in the time isn't known
    const counted = within.filter((entry) => entry.kind === 'photos' && (PHOTOS.test(entry.text) || PHOTOS_YEAR.test(entry.text)));
    const sum = counted.reduce((all, entry) => all + number(((PHOTOS.exec(entry.text) ?? PHOTOS_YEAR.exec(entry.text)) as RegExpExecArray)[1]), 0);
    return { text: capital(`I took ${count(sum, 'photo')}${label}.`), records: counted };
  }
  if (messages) {
    if (time === null) {
      const everyone = people(found);
      const sum = everyone.reduce((all, person) => all + person.messages, 0);
      return { text: `There were ${count(sum, 'message')} in my chats.`, records: everyone.map((person) => person.entry) };
    }
    const counted = messagesBetween(found, time[1], time[2]);
    if (!counted || !same(counted.low, counted.high)) return null; // some month's line leaves people out, so the whole month isn't known
    return { text: `${capital(during(time[0]))} there were ${count(total(counted.low), 'message')} in my chats.`, records: counted.lines };
  }
  const [, asks, begins, one, many, named] = asked[0];
  let [kinds, noun, nouns, verb] = [asks, one, many, begins];
  const platforms = new Set(reading.own.filter((word) => PLATFORMS.has(word)).map((word) => PLATFORMS.get(word)));
  if (kinds === POSTS && platforms.size) {
    kinds = POSTS.filter((kind) => platforms.has(kind));
    if (kinds.length === 1) [noun, nouns] = [kinds[0], `${kinds[0]}s`]; // "how many Facebook posts"
  }
  const side = kinds[0] === 'call' ? CALL_SIDES.find(([pattern]) => has(pattern, text)) : undefined;
  if (side) [, verb, nouns] = side;
  const counted = within.filter((entry) => kinds.includes(entry.kind) && (!side || side[3](entry.text)));
  if (!counted.length) return { text: `My records have no ${nouns}${label}.`, records: [] };
  const names = counted.map((entry) => (entry.kind === 'my note' || entry.kind === 'Keep note' ? entry.text.split(': ')[0] : entry.kind === 'reminder' ? entry.text.replace(/^Done: /, '') : entry.text));
  let said = `${verb} ${count(counted.length, noun)}${label}`;
  if (named && counted.length <= 3) said += `: ${joined(names)}`;
  else if (named) said += `. The latest was ${names[names.length - 1]}`;
  return { text: `${said}.`, records: [...counted].reverse() };
};

/** The days I marked my mood in a time, by mood, and my best and lowest months of it by the average of their days
 * (moods.ts). "When was I happiest" with no time looks at every month. */
const mood: Shape = (found, reading) => {
  const { text } = reading;
  if (!reading.kinds.includes('mood') || !onlyKinds(reading, ['mood', 'diary']) || reading.people.length || leftover(reading, [...CHANGED_WORDS, 'how']).length) {
    return null;
  }
  const time = inTime(reading, found);
  if (time === false) return null;
  if (time === null && !has('\\bwhen\\s+was\\s+i\\b|\\bhappiest\\b|\\bsaddest\\b|\\b(?:best|worst|hardest|changed?)\\b', text)) return null;
  const months = time ? moodMonths(found, time[1], time[2]) : moodMonths(found);
  if (!months?.length) return null;
  return moodSentence(months, time, reading, has(SAD, text));
};

/** The sentence of mood and moodRu (answers.py: mood_sentence): the days I marked my mood in a time, how many of each, and
 * my best and lowest months by their average. */
function moodSentence(months: MoodMonth[], time: Time | null, reading: Reading, sad: boolean): Summary {
  const russian = Boolean(reading.russian);
  const all = together(months.map(([, moods]) => moods));
  const { best, lowest } = bestAndLowest(months);
  const others = months.map(([entry]) => entry).filter((entry) => !best.includes(entry) && !lowest.includes(entry));
  const records = sad ? [...lowest, ...best, ...others] : [...best, ...lowest, ...others];
  const [first, last] = [monthNumber(months[0][0].day), monthNumber(months[months.length - 1][0].day)];
  const one = months.length === 1 || all.times.length === 1 || all.good === null;
  const named = ([[best, 0], [lowest, 1]] as [Entry[], number][]).filter(([group]) => group.length);
  if (sad) named.reverse();
  if (russian) {
    const head = capital(time ? saidDuring(time) : `${ru.during(first, last)} года`);
    const verb = past(reading, 'я отметила настроение', 'я отметил настроение') ?? 'настроение отмечено';
    const names = [['лучший месяц', 'лучшие месяцы'], ['месяц с самым низким настроением', 'месяцы с самым низким настроением']];
    const parts = named.map(([group, n]) => `${names[n][group.length === 1 ? 0 : 1]}: ${ru.inWords(group.map((entry) => ru.date(when(entry.day))))}`);
    return { text: `${head} ${verb} ${many(all.days, ...DAYS_RU)}${one ? `, ${moodSaid(all, true)}` : `: ${daysByMood(all, true)}`}.${parts.length ? ` ${capital(parts.join('; '))}.` : ''}`, records };
  }
  const head = time ? capital(during(time[0])) : `From ${monthSaid(first)} to ${monthSaid(last)}`;
  const parts = named.map(([group, which], n) => {
    const noun = n === 0 ? (group.length === 1 ? 'month was' : 'months were') : group.length === 1 ? 'was' : 'were';
    return `my ${which ? 'lowest' : 'best'} ${noun} ${joined(group.map((entry) => when(entry.day)))}`;
  });
  return { text: `${head} I marked my mood on ${count(all.days, 'day')}${one ? `, ${moodSaid(all)}` : `: ${daysByMood(all)}`}.${parts.length ? ` ${capital(parts.join(', and '))}.` : ''}`, records };
}

/** Whether I sleep or walk more or less than before: the latest three months with a record against all the months with
 * a record before them, each as the average of its monthly averages. */
const trend: Shape = (found, reading) => {
  const { text } = reading;
  const kinds = [...new Set(reading.kinds)];
  if (kinds.length !== 1 || (kinds[0] !== 'sleep' && kinds[0] !== 'steps') || reading.times.length || reading.vague || reading.people.length) {
    return null;
  }
  if (!has('\\b(?:worse|better|less|more|fewer|than|used\\s+to|before|anymore|nowadays|compared?|chang(?:e|ed|es|ing))\\b', text)) return null;
  if (leftover(reading, [...CHANGED_WORDS, 'worse', 'better', 'less', 'fewer', 'used', 'before', 'now', 'nowadays', 'anymore', 'these', 'days', 'much', 'getting']).length) {
    return null;
  }
  const sleep = kinds[0] === 'sleep';
  const months = found.filter((entry) => entry.kind === kinds[0] && entry.day.length === 7);
  const values: number[] = [];
  for (const entry of months) {
    const said = (sleep ? SLEEP : STEPS).exec(entry.text);
    if (!said) return null;
    values.push(sleep ? Number(said[1]) * 60 + Number(said[2]) : number(said[1]));
  }
  if (values.length < 4) return null;
  const average = (some: number[]) => some.reduce((sum, n) => sum + n, 0) / some.length;
  const [recent, earlier] = [average(values.slice(-3)), average(values.slice(0, -3))];
  const show = (x: number) => (sleep ? `${Math.floor(Math.floor(x) / 60)} h ${Math.floor(x) % 60} min` : `${thousands(Math.floor(x))} steps`);
  const verdict = Math.abs(recent - earlier) <= (sleep ? 10 : 300) ? 'about the same as' : recent > earlier ? 'more than' : 'less than';
  const [doing, unit, kind] = sleep ? ['slept', 'a night', 'sleep'] : ['walked', 'a day', 'steps'];
  const at = (n: number) => when(months[n < 0 ? months.length + n : n].day);
  return {
    text:
      `In my latest 3 months with a ${kind} record, ${at(-3)} to ${at(-1)}, I ${doing} ${show(recent)} ${unit} on average. ` +
      `In the ${count(values.length - 3, 'month')} with a record before that, ${at(0)} to ${at(-4)}, I ${doing} ${show(earlier)}. ` +
      `That is ${verdict} before.`,
    records: [...months].reverse(),
  };
};

/** The year with the most photos, trips, posts or messages, from what the records state for each year. */
const whichYear: Shape = (found, reading) => {
  const { text } = reading;
  if (has('\\b(?:which|what)\\s+year\\b', text) && has('\\b(?:least|fewest)\\b', text)) return fewestTrips(found, reading);
  const tripsWhen = has('\\bwhen\\b', text) && has('\\btravel(?:l?ed)?\\b|\\btrips\\b', text) && has('\\bmost\\b(?!\\s+recent)', text);
  if (!tripsWhen && (!has('\\b(?:which|what)\\s+year\\b|\\bbusiest\\s+year\\b', text) || !has('\\b(?:most|more|busiest)\\b', text))) return null;
  if (reading.times.length || reading.vague || reading.people.length) return null;
  const asked: [string, boolean][] = [
    ['photos', has('\\b(?:photos?|pictures?)\\b', text)],
    ['trips', has('\\b(?:trips?|travel\\w*)\\b', text)],
    ['posts', has('\\b(?:posts?|posted)\\b', text)],
    ['messages', has('\\b(?:messages?|texts?|texted)\\b', text)],
  ];
  const allowed = ['photo', 'photos', 'picture', 'pictures', 'trip', 'trips', 'post', 'posts', 'posted', 'message', 'messages', 'text', 'texts', 'texted', 'busiest'];
  if (asked.filter(([, yes]) => yes).length !== 1 || leftover(reading, allowed).length) return null;
  const what = (asked.find(([, yes]) => yes) as [string, boolean])[0];
  const counted = perYear(found, what);
  if (!counted) return null;
  const { low, records, order, tied, chosen } = counted;
  const top = low.get(order[0]) as number;
  const doing = {
    photos: 'I took the most photos',
    trips: 'I went on the most trips',
    posts: 'I wrote the most posts',
    messages: 'My chats had the most messages',
  }[what as 'photos' | 'trips' | 'posts' | 'messages'];
  if (tied.length > 1) return { text: `${doing} in ${joined(tied)}: ${thousands(top)} each.`, records: tied.flatMap((year) => records.get(year) ?? []) };
  let said = `${doing} in ${chosen[0]}: ${thousands(top)}.`;
  if (chosen.length > 1) said += ` Then ${joined(chosen.slice(1).map((year) => `${year} (${thousands(low.get(year) as number)})`))}.`;
  return { text: said, records: yearBacking(what, records, chosen) };
};

/** "Which year did I travel the least?": the years my photos cover without a trip, or with the fewest (answers.py:
 * fewest_trips). */
const fewestTrips: Shape = (found, reading) => {
  const russian = Boolean(reading.russian);
  if (!reading.kinds.length || !onlyKinds(reading, ['trip']) || reading.times.length || reading.vague || reading.people.length) return null;
  if ((russian ? leftoverRu(reading, [...TRIP_WORDS_RU, 'меньше', 'реже']) : leftover(reading, ['fewest', 'trip', 'trips', 'travel', 'traveled'])).length) return null;
  const span = kindSpan(found, 'photos');
  if (!span) return null;
  const years: [number, Entry[]][] = [];
  const all = trips(found);
  // whole years only
  for (let year = Math.floor((span[0] + 11) / 12); year <= Math.floor((Math.min(span[1], reading.today) + 1) / 12) - 1; year++) {
    years.push([year, all.filter((trip) => inside(trip.entry, year * 12, year * 12 + 11)).map((trip) => trip.entry)]);
  }
  if (years.length < 2) return null;
  const least = Math.min(...years.map(([, mine]) => mine.length));
  const few = years.filter(([, mine]) => mine.length === least);
  if (few.length === years.length || few.length > 5) return null;
  const records = (least ? few : years).flatMap(([, mine]) => mine);
  const named = few.map(([year]) => String(year));
  if (russian) {
    const n = least ? `${few.length > 1 ? 'по ' : ''}${ru.thousandsRu(least)}` : 'ни одной';
    return { text: `Меньше всего поездок в ${ru.inWords(named)} ${few.length === 1 ? 'году' : 'годах'}: ${n}.`, records };
  }
  return { text: `I went on the fewest trips in ${joined(named)}: ${least ? `${thousands(least)}${few.length > 1 ? ' each' : ''}` : 'none'}.`, records };
};

type PerYear = { low: Map<string, number>; records: Map<string, Entry[]>; order: string[]; tied: string[]; chosen: string[] };

/** The photos, trips, posts or messages of each year (`what`), the years most first, the years tied first, and the first
 * years whose place is sure; null when the first place isn't sure (answers.py: per_year). */
function perYear(found: Entry[], what: string): PerYear | null {
  const low = new Map<string, number>();
  const records = new Map<string, Entry[]>();
  const add = (year: string, n: number, entry: Entry) => {
    low.set(year, (low.get(year) ?? 0) + n);
    records.set(year, [...(records.get(year) ?? []), entry]);
  };
  for (const entry of found) {
    const year = entry.day.slice(0, 4);
    if (what === 'photos' && entry.kind === 'photos') {
      const said = PHOTOS.exec(entry.text) ?? PHOTOS_YEAR.exec(entry.text);
      if (said) add(year, number(said[1]), entry);
    } else if (what === 'trips' && entry.kind === 'trip') add(year, 1, entry);
    else if (what === 'posts' && POSTS.includes(entry.kind)) add(year, 1, entry);
  }
  const high = new Map(low);
  if (what === 'messages') {
    for (const year of [...new Set(found.filter((entry) => entry.kind === 'messages').map((entry) => entry.day.slice(0, 4)))].sort()) {
      const counted = messagesBetween(found, Number(year) * 12, Number(year) * 12 + 11);
      if (!counted) return null;
      low.set(year, total(counted.low));
      high.set(year, total(counted.high));
      records.set(year, counted.lines);
    }
  }
  const order = [...low.keys()].sort((a, b) => (low.get(b) as number) - (low.get(a) as number) || (a < b ? -1 : a > b ? 1 : 0));
  if (!order.length || low.get(order[0]) === 0) return null;
  const top = low.get(order[0]) as number;
  const tied = order.filter((year) => low.get(year) === top);
  if (tied.some((year) => low.get(year) !== high.get(year)) || order.some((year) => !tied.includes(year) && (high.get(year) as number) >= top)) {
    return null;
  }
  return { low, records, order, tied, chosen: sure(order, low, high) };
}

/** The records behind the first year: for photos, the months with the most photos first. */
function yearBacking(what: string, records: Map<string, Entry[]>, chosen: string[]): Entry[] {
  const backing = records.get(chosen[0]) ?? [];
  if (what !== 'photos') return backing;
  const taken = (entry: Entry) => number(((PHOTOS.exec(entry.text) ?? PHOTOS_YEAR.exec(entry.text)) as RegExpExecArray)[1]);
  return [...backing].sort((a, b) => taken(b) - taken(a));
}

/** Two times side by side: the trips, notes and posts of each, and the messages when the monthly lines state them all.
 * A time with no records at all says so. */
const compare: Shape = (found, reading) => {
  const { text } = reading;
  if (reading.times.length !== 2 || reading.vague || reading.people.length) return null;
  if (!has('\\b(?:compar\\w*|versus|vs|differ\\w*|chang(?:e|ed|es))\\b', text)) return null;
  if (!onlyKinds(reading, ['trip', 'my note', 'Keep note', 'person', 'messages'])) return null;
  if (leftover(reading, [...CHANGED_WORDS, 'how', 'does', 'do', 'between']).length) return null;
  const said: string[] = [];
  const backing: Entry[] = [];
  for (const [label, first, last] of [...reading.times].sort((a, b) => a[1] - b[1])) {
    const within = found.filter((entry) => inside(entry, first, last));
    if (!found.some((entry) => overlaps(entry, first, last))) {
      said.push(`${capital(label)} has nothing${last >= reading.today ? ' yet' : ''}.`);
      continue;
    }
    const counted: [string, string, Entry[]][] = [
      ['trip', 'trips', within.filter((entry) => entry.kind === 'trip')],
      ['note', 'notes', within.filter((entry) => entry.kind === 'my note' || entry.kind === 'Keep note')],
      ['post', 'posts', within.filter((entry) => POSTS.includes(entry.kind))],
    ];
    const parts = counted.map(([noun, nouns, entries]) => (entries.length ? count(entries.length, noun) : `no ${nouns}`));
    for (const [, , entries] of counted) backing.push(...entries);
    const messages = messagesBetween(found, first, last);
    if (messages && messages.lines.length && same(messages.low, messages.high)) {
      parts.push(count(total(messages.low), 'message'));
      backing.push(...messages.lines);
    }
    said.push(`${capital(during(label))} my records have ${joined(parts)}.`);
  }
  return { text: said.join(' '), records: backing };
};

// ---------- shapes said in either language ----------
//
// Each reads a question in English or in Russian (reading.russian) and says its sentence in that language (answers.py:
// EITHER).

const HOME = /^Home in (.+), ((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}) to ((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4})$/u;
const TAKEN = /(.+?) \(([\d,]+)\)(?:, |$)/gu;
const LISTENED = /(.+?) \(([\d,]+) (min|h)\)(?:, |$)/gu;
const SOURCE = new Map<string, [string, string]>([
  ['contact', ['my contacts', 'моих контактов']],
  ['calendar', ['my calendar', 'моего календаря']], ['my note', ['my notes', 'моих заметок']], ['Keep note', ['my notes', 'моих заметок']],
  ['diary', ['my diary', 'моего дневника']], ['Facebook post', ['my Facebook post', 'моего поста в Facebook']],
  ['Instagram post', ['my Instagram post', 'моего поста в Instagram']], ['X post', ['my X post', 'моего поста в X']], ['chat', ['my chats', 'моих чатов']],
]);
const L = '[\\p{L}\\p{N}_]';
const RB = `(?<!${L})`;
const hasR = (pattern: string, text: string) => new RegExp(pattern, 'u').test(text);
const plenty = (n: number, one: string, few: string, lots: string) => `${ru.thousandsRu(n)} ${ru.plural(n, one, few, lots)}`;
const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A month counted from year 0 in a sentence's words: "January 2024"; in Russian "январь 2024". */
const monthSaid = (n: number, russian = false) => (russian ? ru.monthLabel(n) : `${FULL_MONTHS[n % 12]} ${Math.floor(n / 12)}`);

/** "March 13"; in Russian "13 марта". */
export const daySaid = (month: number, day: number, russian = false) => (russian ? `${day} ${ru.OF_MONTHS[month - 1]}` : `${FULL_MONTHS[month - 1]} ${day}`);

/** Today as "YYYY-MM-DD", as the question was read. */
const dayOf = (reading: Reading) =>
  reading.day ?? `${String(Math.floor(reading.today / 12)).padStart(4, '0')}-${String((reading.today % 12) + 1).padStart(2, '0')}-01`;

/** True when a record is dated after today: a plan, not where my data ends ("2030" is after "2026-12-13"). */
const afterToday = (day: string, today: string) => day > today.slice(0, day.length);

/** The last month any record up to today covers. */
function dataEnd(found: Entry[], today: string): number | null {
  let end: number | null = null;
  for (const entry of found) if (!afterToday(entry.day, today)) end = Math.max(end ?? -Infinity, monthsOf(entry.day)[1]);
  return end;
}

/** The last day my data has up to today, as "YYYY-MM-DD": the latest dated record or last message. */
function endDay(found: Entry[], today: string): string | null {
  let out: string | null = null;
  for (const entry of found) {
    const days = entry.day.length === 10 && !afterToday(entry.day, today) ? [entry.day] : [];
    if (entry.kind === 'person') {
      const said = PERSON.exec(entry.text);
      const day = said ? /^(\w{3}) (\d+), (\d{4})$/u.exec(said[3]) : null;
      if (day) days.push(`${day[3]}-${String(SHORT.indexOf(day[1]) + 1).padStart(2, '0')}-${day[2].padStart(2, '0')}`);
    }
    for (const day of days) if (out === null || day > out) out = day;
  }
  return out;
}

/** The newest records, when that is all a question asks (ask.ts: newest): where my data ends. */
const newestShape: Shape = (found, reading) => {
  if (!reading.newest) return null;
  const day = endDay(found, dayOf(reading));
  if (!day) return null;
  const { hidden } = reading;
  if (hidden?.({ day, kind: '', text: '' })) {
    // Phone-only: my data ends in a time I handle with care, which this question doesn't name: the newest things
    // offered are from before it, and the sentence doesn't name the day inside it
    const before = dataEnd(found.filter((entry) => !hidden(entry)), dayOf(reading));
    if (before === null) return null;
    if (reading.russian) return { text: `Вот самое новое, что у меня есть; последнее записано ${ru.inMonth(before)}.`, records: [] };
    return { text: `These are the newest things I have, up to ${monthSaid(before)}.`, records: [] };
  }
  if (reading.russian) return { text: `Мои данные заканчиваются ${ru.dayLabel(day)}: вот самое новое, что у меня есть.`, records: [] };
  return { text: `My data ends on ${when(day)}: these are the newest things I have.`, records: [] };
};

// ---------- birthdays ----------

const BIRTHDAY_KINDS = kindsIn(['contact', 'calendar', 'my note', 'Keep note', 'diary', ...POSTS]);
type Birthday = Found & { entry: Entry };

/** My own words in a chat line, a reply or what I wrote first, and to whom; null for what they wrote (answers.py: my_words_in). */
function myWordsIn(entry: Entry): { person: string; words: string } | null {
  const reply = CHAT.exec(entry.text);
  if (reply) return { person: reply[1], words: reply[3] };
  const alone = ALONE.exec(entry.text);
  return alone?.[1] ? { person: alone[1] === 'in' ? `${alone[2]} (group)` : alone[2], words: alone[5] } : null;
}

/** The birthdays my calendar, notes, posts and my own greetings in chats tell (answers.py: birthdays), by the one rule of
 * birthdays.ts: "Anna's birthday" in my calendar, "Happy birthday, Mom." in a post, "Grandpa turned 90" in a note when
 * Grandpa is family or someone I talk to. "who" is "me" for my own. */
const BIRTHDAYS = new WeakMap<Entry[], Birthday[]>(); // read once per list of lines

function birthdays(found: Entry[], chats: Entry[] = []): Birthday[] {
  const had = BIRTHDAYS.get(found);
  if (had) return had;
  const names = new Set<string>();
  for (const person of people(found)) {
    if (!isPerson(person.name)) continue;
    names.add(casefold(person.name));
    names.add(casefold(person.name.split(' ')[0]));
  }
  const lines = found
    .filter((entry) => BIRTHDAY_KINDS.includes(entry.kind) && entry.day.length === 10 && maybeBirthday(entry.text))
    .map((entry): LineOf => ({ day: entry.day, kind: entry.kind, text: entry.text, entry }));
  const out = birthdaysIn([...lines, ...greetings(chats)], (name) => names.has(casefold(name))).map((told) => ({ ...told, entry: (told.line as LineOf).entry }));
  BIRTHDAYS.set(found, out);
  return out;
}

type LineOf = BirthdayLine & { entry: Entry };

/** My own lines in chats that may greet someone, looked for once in the same chats. */
const GREETINGS = new WeakMap<Entry[], LineOf[]>();
function greetings(chats: Entry[]): LineOf[] {
  const had = GREETINGS.get(chats);
  if (had) return had;
  const out = chats.flatMap((entry): LineOf[] => {
    const mine = maybeBirthday(entry.text) ? myWordsIn(entry) : null;
    return mine ? [{ day: entry.day, kind: 'chat', text: mine.words, person: mine.person, entry }] : [];
  });
  GREETINGS.set(chats, out);
  return out;
}

/** The day I wished someone a happy birthday just once, or on another day each time: maybe their birthday. The newest. */
function wishedOnce(chats: Entry[], name: string): LineOf | null {
  const is = (person: string) => person === name || casefold(person.split(' ')[0]) === casefold(name);
  const theirs = greetings(chats).filter((line) => is(line.person ?? '') && birthdayIn(line, () => false)?.who === null);
  return theirs.sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))[0] ?? null;
}

/** The names a birthday's "who" may stand for: itself and, for a short or family word, its full names ("мама" is "Mom"). */
function whoIs(who: string): Set<string> {
  const names = new Set([casefold(who)]);
  for (const [shorts, fulls] of ru.NAMES) {
    if (shorts.some((short) => ru.fold(short.replace(/\*$/, '')) === ru.fold(who))) for (const full of fulls) names.add(casefold(full.replace(/\*$/, '')));
  }
  return names;
}

/** The birthdays told of a person, the calendar's first. ё and е are one letter here: «Лёва» and «Лева» are the same boy. */
function birthdayOf(found: Entry[], name: string, chats: Entry[] = []): Birthday[] {
  const said = new Set([ru.fold(name), ...((ru.withoutWhose(name) ?? name).match(WORD) ?? []).map(ru.fold)]); // «Катя мама Лёвы» isn't my mom
  // «Мама» of my chats is the "Mom" my calendar's «День рождения мамы» is read as
  const full = new Set([...said].flatMap((word) => [...whoIs(word)].map(ru.fold)));
  const mine = birthdays(found, chats).filter((each) =>
    name === 'me' ? each.who === 'me' : each.who !== 'me' && (full.has(ru.fold(each.who)) || [...whoIs(each.who)].some((word) => said.has(ru.fold(word)))));
  return mine.sort(byTrust);
}

/** The birthday my data tells of a person, or mine ("me"), as "06-03"; null when it tells none. Phone-only (theday.ts). */
export function birthdayTold(found: Entry[], who: string, chats: Entry[]): string | null {
  const [first] = birthdayOf(found, who, chats);
  return first ? `${String(first.month).padStart(2, '0')}-${String(first.day).padStart(2, '0')}` : null;
}

/** The words a birthday's "who" may use for the people I keep out of lists (Reading.leftOut): each one's whole name
 * and first name, casefolded ("grandpa", "anna berg", "anna"). Empty with no marks. */
function leftOutWords(found: Entry[], reading: Reading): Set<string> {
  const out = new Set<string>();
  if (!reading.leftOut) return out;
  for (const name of reading.out ?? []) {
    out.add(casefold(name));
    out.add(casefold(name.split(' ')[0]));
  }
  return out;
}

/** First names in my chats that only one person has, with that person's whole name: "anna" → "anna berg" (answers.py: whole_names). */
function wholeNames(found: Entry[]): Map<string, string> {
  const out = new Map<string, string>();
  const twice = new Set<string>();
  for (const { name } of people(found)) {
    if (!isPerson(name)) continue;
    const first = casefold(name.split(' ')[0]);
    if (out.has(first)) twice.add(first);
    out.set(first, casefold(name));
  }
  for (const first of twice) out.delete(first);
  return out;
}

/** A family word's name in an English sentence: "Sister" is "my sister"; any other name as it is. */
const whoSaid = (who: string) => (/^(?:Sister|Brother|Daughter|Son|Wife|Husband|Granddaughter|Grandson|Niece|Nephew|Cousin|Partner|Boyfriend|Girlfriend)$/u.test(who) ? `my ${who.toLowerCase()}` : who);

/** Words before "'s birthday" in a question that name nobody. */
const NOBODY = new Set(['who', 'whose', 'what', 'it', 'that', 'this', 'today', 'everyone', 'everybody', 'someone', 'somebody', 'one']);

/** Whose birthday a question asks about when it names nobody in my chats: a family word ("grandma", «бабушки») or a
 * name before "'s birthday" ("Pixel's birthday"); null when it names none. */
function askedAbout(reading: Reading): string | null {
  const asked = reading.asked ?? reading.text;
  for (const word of asked.match(WORD) ?? []) {
    const relation = family(word);
    if (relation) return relation;
  }
  const said = /(?<![\p{L}\p{N}_])(\p{L}[\p{L}-]*)['’]s\s+(?:birthday|bday)(?![\p{L}\p{N}_])/u.exec(asked);
  return said && !NOBODY.has(said[1]) ? capital(said[1]) : null;
}

/** Someone who is in my calendar and not in my chats: «когда день рождения Антона», with «День рождения Антона» there. */
function onlyThere(found: Entry[], reading: Reading): string | null {
  const said = /рождения\s+(?:у\s+)?(\p{L}[\p{L}-]*)|(?<![\p{L}\p{N}_])у\s+(\p{L}[\p{L}-]*)\s+(?:(?:скоро|будет)\s+)?день\s+рождения/iu.exec(reading.asked ?? reading.text);
  const who = said ? ru.fold(nominative(capital(said[1] ?? said[2]))) : null;
  return who ? birthdays(found, reading.chats).find((each) => ru.fold(each.who) === who)?.who ?? null : null;
}

/** The month of the year a question names, whatever year: 2 for March; null when it names none (answers.py: month_named). */
function monthNamed(asked: string, russian: boolean): number | null {
  const said = (russian ? MONTH_ASKED_RU : MONTH_ASKED_EN).exec(asked);
  if (!said) return null;
  return russian ? MONTH_STARTS_RU.findIndex((start) => said[1].startsWith(start)) : FULL_MONTHS.findIndex((name) => name.toLowerCase() === said[1]);
}

const BIRTHDAY_FILLER = `whose who has have born coming come comes next upcoming soon ahead up this week weekend month today tomorrow birthday birthdays
  ${MONTH_NAMES.map((name) => name.toLowerCase()).join(' ')}`.split(/\s+/);
const BIRTHDAY_FILLER_RU = ['чьи', 'чей', 'чья', 'кто', 'кого', 'есть', 'день', 'дня', 'дни', 'дней', 'рожд', 'родил', 'следующ', 'ближайш', 'эт', 'текущ', 'недел', 'месяц', 'скоро', 'впереди', 'будет', 'будут', 'сегодня', 'завтра', 'выходн'];

/** When someone's birthday is, from my calendar, notes or posts, whose birthdays come next, and whose are in a month:
 * "whose birthday is in March?", "any birthdays next month?". */
const birthday: Shape = (found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  if (!has('\\bbirthdays?\\b|\\bwho\\s+(?:was|were|is)\\s+born\\b', text) && !hasR(`${RB}(?:день|дня|дне|дни|дней)\\s+рождени|${RB}кто\\s+родил`, text)) return null;
  if (reading.people.length > 1) return null;
  const mine = has('\\bmy\\s+birthday\\b|\\bwas\\s+i\\s+born\\b', text) || hasR(`${RB}(?:мой\\s+день\\s+рождени|у\\s+меня\\s+день\\s+рождени|я\\s+родил)`, text);
  const coming = has('\\b(?:coming|next|upcoming|soon|ahead)\\b', text) || hasR(`${RB}(?:скоро|ближайш|следующ|впереди|будет)`, text);
  const askedWhen = has('\\bwhen\\b|\\bwhat\\s+(?:day|date)\\b|\\bwhich\\s+day\\b', text) || hasR(`${RB}(?:когда|какого\\s+числа)`, text);
  const inLaw = /(?<![\p{L}])((?:mother|father|sister|brother|son|daughter|mom|dad)[- ]in[- ]law)/u.exec(reading.asked ?? text)?.[1]?.replace(/ /g, '-').replace('mom-', 'mother-').replace('dad-', 'father-');
  if (inLaw) {
    const theirs = found.find((entry) => BIRTHDAY_KINDS.includes(entry.kind) && entry.day.length === 10 && casefold(entry.text).replace(/ /g, '-').includes(inLaw) && maybeBirthday(entry.text));
    return theirs ? null : { text: `My ${inLaw}'s birthday isn't in my data.`, records: [], alone: true };
  }
  const name = reading.people.length ? reading.people[0] : mine ? 'me' : askedAbout(reading) ?? (russian ? onlyThere(found, reading) : null);
  // "annas birthday" asks when it is
  const bare = name !== null && !/(?<![\p{L}\p{N}_])(?:what|how|where|who|which|did|do|was|were|had|что|как|где|кто|чем|какой)(?![\p{L}\p{N}_])/u.test(text) && !reading.times.length && !reading.vague
    && !(russian ? leftoverRu(reading, ['день', 'дня', 'рожден'], [name]) : leftover(reading, ['birthday', 'birthdays', 'bday'], [name])).length;
  if (name && (askedWhen || bare)) {
    const told = birthdayOf(found, name, reading.chats);
    if (!told.length) {
      if (name === 'me') return { text: russian ? 'Моего дня рождения нет в моих данных.' : "My own birthday isn't in my data.", records: [], alone: true, birthdayOf: name };
      const maybe = wishedOnce(reading.chats ?? [], name);
      if (maybe) {
        const [month, day, year] = [Number(maybe.day.slice(5, 7)), Number(maybe.day.slice(8, 10)), maybe.day.slice(0, 4)];
        return {
          text: russian
            ? `Может быть, ${daySaid(month, day, true)}: в этот день в ${year} году в чате «${maybe.person}» есть моё поздравление.`
            : `Maybe on ${daySaid(month, day)}: I wished ${maybe.person} a happy birthday that day in ${year}.`,
          records: [maybe.entry],
        };
      }
      return { text: russian ? ru.noBirthday(name) : `${capital(whoSaid(name))}'s birthday isn't in my data.`, records: [], alone: true, birthdayOf: name };
    }
    const [first] = told;
    const where = SOURCE.get(first.entry.kind) ?? (/ post$/u.test(first.entry.kind) ? [`my ${first.entry.kind}`, `моего поста в ${first.entry.kind.slice(0, -5)}`] : ['my records', 'моих записей']);
    let said: string;
    if (name === 'me') {
      said = russian
        ? `Мой день рождения ${daySaid(first.month, first.day, true)}, это из ${where[1]}.`
        : `My birthday is on ${daySaid(first.month, first.day)}, from ${where[0]}.`;
      return { text: said, records: [first.entry], whole: true };
    } else if (reading.gone?.(name)) {
      // Phone-only: someone I said has died had a birthday; it's said in the past
      said = russian
        ? `${ru.declines(name) ? `День рождения ${ru.personRu(name, 1)}` : `${name}: день рождения`} был ${daySaid(first.month, first.day, true)}, это из ${where[1]}.`
        : `${capital(whoSaid(first.who))}'s birthday was on ${daySaid(first.month, first.day)}, from ${where[0]}.`;
    } else if (russian) said = `${ru.declines(name) ? `У ${ru.personRu(name, 1)}` : `${name}:`} день рождения ${daySaid(first.month, first.day, true)}, это из ${where[1]}.`;
    else said = `${capital(whoSaid(first.who))}'s birthday is on ${daySaid(first.month, first.day)}, from ${where[0]}.`;
    return { text: said, records: told.map((each) => each.entry) };
  }
  const asked = reading.asked ?? text;
  const next = has('\\bnext\\s+month\\b', asked) || hasR(`${RB}следующ${L}*\\s+месяц`, asked);
  const month = name ? null : monthNamed(asked, russian) ?? (next || has('\\bthis\\s+month\\b', asked) || hasR(`${RB}(?:этом|текущем)\\s+месяц`, asked) ? (reading.today + (next ? 1 : 0)) % 12 : null);
  const near = !name && (has('\\b(?:this|next)\\s+week(?:end)?\\b|\\b(?:today|tomorrow)\\b', asked) || hasR(`${RB}(?:сегодня|завтра|(?:эт|следующ)${L}+\\s+(?:недел|выходн))`, asked));
  if (reading.people.length || mine || !(coming || month !== null || near)) return null;
  if (russian ? (month !== null || near) && leftoverRu(reading, BIRTHDAY_FILLER_RU).length : leftover(reading, BIRTHDAY_FILLER).length) return null;
  const day = reading.day ?? `${String(Math.floor(reading.today / 12)).padStart(4, '0')}-${String((reading.today % 12) + 1).padStart(2, '0')}-01`;
  const now: [number, number] = [Number(day.slice(5, 7)), Number(day.slice(8, 10))];
  const eachOne = new Map<string, Birthday>();
  const leftOut = leftOutWords(found, reading);
  const full = wholeNames(found);
  for (const told of birthdays(found, reading.chats)) {
    if (told.who === 'me') continue;
    if (leftOut.size && [...whoIs(told.who)].some((word) => leftOut.has(word))) continue;
    if (reading.died?.(told.who, told.entry.kind === 'chat' ? told.entry.day : '', `${String(told.month).padStart(2, '0')}-${String(told.day).padStart(2, '0')}`)) continue;
    const key = full.get(casefold(told.who)) ?? [...whoIs(told.who)].sort()[0]; // "Anna" of my calendar is Anna Berg of my chats
    const had = eachOne.get(key);
    if (!had || byTrust(told, had) < 0) eachOne.set(key, told);
  }
  if (!eachOne.size) return null;
  const before = (told: Birthday) => (told.month < now[0] || (told.month === now[0] && told.day < now[1]) ? 1 : 0);
  const all = [...eachOne.values()].sort((a, b) => before(a) - before(b) || a.month - b.month || a.day - b.day);
  const list = (some: Birthday[]) => {
    if (!russian) return joined(some.map((told) => `${capital(whoSaid(told.who))}'s on ${daySaid(told.month, told.day)}`));
    // a name whose cases aren't known makes the whole list plain names: «мама 9 мая и Лена 3 июня»
    const at = some.every((told) => ru.declines(told.who)) ? (who: string) => `у ${ru.personRu(who, 1)}` : (who: string) => ru.personRu(who);
    return ru.inWords(some.map((told) => `${at(told.who)} ${daySaid(told.month, told.day, true)}`));
  };
  if (month !== null) {
    const those = all.filter((told) => told.month === month + 1).sort((a, b) => a.day - b.day);
    const at = russian ? `в ${ru.IN_MONTHS[month]}` : `in ${FULL_MONTHS[month]}`;
    if (!those.length) {
      return { text: russian ? `${capital(at)} дней рождения нет. Ближайший: ${list([all[0]])}.` : `No birthday comes up ${at}. The next one is ${list([all[0]])}.`, records: [all[0].entry] };
    }
    const several = those.length > 1;
    return { text: russian ? `${several ? 'Дни' : 'День'} рождения ${at}: ${list(those)}.` : `The ${several ? 'birthdays' : 'birthday'} ${at} ${several ? 'are' : 'is'} ${list(those)}.`, records: those.map((told) => told.entry) };
  }
  const order = all.slice(0, 3);
  const several = order.length > 1;
  return {
    text: russian ? `${several ? 'Ближайшие дни рождения' : 'Ближайший день рождения'}: ${list(order)}.` : `The next ${several ? 'birthdays are' : 'birthday is'} ${list(order)}.`,
    records: order.map((told) => told.entry),
  };
};

/** Where someone is from, or was born: my records never say, and the answer says so instead of showing counts. */
const whereFrom: Shape = (_found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  const asked = has('\\bwhere\\b.*\\b(?:from|born)\\b', text) || hasR(`${RB}(?:откуда|где\\s+(?:${L}+\\s+)?родил)`, text);
  if (!asked || reading.people.length !== 1) return null;
  if (!russian && leftover(reading, ['born', 'come', 'comes', 'grew', 'originally', 'from'], reading.people).length) return null;
  const name = reading.people[0];
  if (russian) return { text: `В моих данных нет, откуда ${ru.personRu(name)}.`, records: [], alone: true };
  // Phone-only: someone I said has died is spoken of in the past
  return { text: `My data doesn't say where ${name} ${reading.gone?.(name) ? 'was' : 'is'} from.`, records: [], alone: true };
};

// ---------- people I lost touch with ----------

const LOST_TOUCH =
  "\\b(?:haven['’]?t|have\\s+not|hasn['’]?t|not)\\b.*\\b(?:while|long|lately|recently)\\b|\\blos[et]\\s+touch\\b|\\bout\\s+of\\s+touch\\b" +
  '|\\bdrift\\w*\\s+apart\\b|\\bstopp?e?d?\\s+(?:talking|texting|writing)\\b';

/** The people whose last message is oldest: who I haven't written with for longest. Group chats are left out, and the
 * sentence says so when one would have been named (answers.py: lost_touch). */
const lostTouch: Shape = (found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  if (russian) {
    if (!hasR(`${RB}(?:давно\\s+не|потерял${L}*\\s+связь|перестал${L}*\\s+(?:общ|перепис|писа))`, text) || !hasR(`${RB}(?:кто|кем|кому|кого)(?!${L})`, text)) {
      return null;
    }
  } else if (!has('\\bwho(?:m)?\\b', text) || !has(LOST_TOUCH, text)) return null;
  if (reading.people.length || reading.times.length) return null;
  // someone I said has died is never offered as someone to get back in touch with
  const everyone = people(found).filter((person) => person.last !== null && !reading.leftOut?.(person.name) && !reading.cut?.(person.name));
  const chats = people(found).filter((person) => person.last !== null && isPerson(person.name) && !reading.leftOut?.(person.name));
  if (!everyone.length && !chats.length) return null;
  // phone only: every chat with one person goes on after my copy of it
  if (chats.length && chats.every((person) => reading.cut?.(person.name))) {
    const missing = reading.missing?.(russian) || (russian ? 'Мои копии чатов заканчиваются раньше, чем сами чаты.' : 'My copies of my chats end before the chats do.');
    return { text: `${missing} ${russian ? 'Поэтому не видно, с кем переписка прервалась.' : "So I can't tell who I stopped writing to."}`, records: [] };
  }
  const end = Math.max(...people(found).map((person) => person.last ?? -Infinity)); // where my chats end: photos and notes go on without them
  const order = [...everyone].sort((a, b) => (a.last as number) - (b.last as number) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const stale = order.filter((person) => isPerson(person.name) && (person.last as number) < end - 2).slice(0, 3);
  const groupsOut = order.some((person) => !isPerson(person.name) && (person.last as number) < end - 2);
  const backing = order.filter((person) => isPerson(person.name)).map((person) => person.entry);
  if (!stale.length) {
    // when my marks kept someone out, "everyone" would be untrue: it is everyone else (phone only: the marks are typed there)
    const someoneOut = people(found).some((person) => person.last !== null && reading.leftOut?.(person.name));
    let said = `I wrote with everyone ${someoneOut ? 'else ' : ''}in my chats in the last three months they cover.`;
    if (russian) {
      const all = someoneOut ? 'Со всеми остальными' : 'Со всеми';
      said = reading.gender === 'f'
        ? `${all} из моих чатов я переписывалась в последние три месяца, которые есть в чатах.`
        : `${all} из моих чатов есть переписка за последние три месяца, которые есть в чатах.`;
    }
    if (groupsOut && someoneOut) said += russian ? ' Групповые чаты не учитываются.' : ' Group chats are left out.';
    return { text: said, records: backing };
  }
  const last = (person: Person) => (PERSON.exec(person.entry.text) as RegExpExecArray)[3];
  let said: string;
  if (russian) {
    const withWhom = stale.every((person) => ru.declines(person.name));
    said = withWhom ? `Дольше всего у меня нет переписки с ${ru.personRu(stale[0].name, 2)}: последнее сообщение ${ru.date(last(stale[0]))}.`
      : `Дольше всего нет переписки: ${ru.personRu(stale[0].name)}, последнее сообщение ${ru.date(last(stale[0]))}.`;
    if (stale.length > 1) said += ` Дальше ${ru.inWords(stale.slice(1).map((person) => `${ru.personRu(person.name, withWhom ? 2 : 0)} (${ru.date(last(person))})`))}.`;
    if (groupsOut) said += ' Групповые чаты не учитываются.';
  } else {
    said = `I haven't written with ${stale[0].name} since ${last(stale[0])}`;
    said += `${stale.slice(1).map((person) => `, or with ${person.name} since ${last(person)}`).join('')}.`;
    if (groupsOut) said += ' Group chats are left out.';
  }
  return { text: said, records: stale.map((person) => person.entry) };
};

// ---------- homes ----------

/** Where I lived, from the homes worked out from my photos (or told in my_homes.csv): overall or in a time. */
// ---------- how someone is ----------

const HOW_IS = '^\\s*how(?:[\'’]?s|\\s+is|\\s+are|\\s+was)\\b';
const HOW_IS_WORDS = ['how', 'is', 's', 'are', 'doing', 'now', 'lately', 'these', 'days', 'today', 'going', 'feeling', 'my'];
const HOW_IS_WORDS_RU = ['как', 'дела', 'поживает', 'чувству', 'себя', 'там', 'сейчас', 'у', 'мо'];

/** A name after «про»: «маму», «дедушку»; any other name as it is written (answers.py: accusative_ru). */
function accusativeRu(name: string): string {
  const said = ru.personRu(name);
  if (said === name) return name;
  return said.endsWith('а') ? `${said.slice(0, -1)}у` : ru.personRu(name, 1);
}

/** "How is Grandpa doing?": the newest things I have about them, newest first: our last messages, then the last note
 * or post of mine that names them, and when the last one is from (answers.py: how_is). My data can't know how anyone
 * is today. */
const howIs: Shape = (found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  if (reading.people.length !== 1 || reading.times.length) return null;
  if (!(russian ? hasR(`${RB}как\\s+(?:дела|поживает|себя\\s+чувствует|там|сейчас|у)(?!${L})`, text) : has(HOW_IS, text))) return null;
  const name = reading.people[0];
  if ((russian ? leftoverRu(reading, HOW_IS_WORDS_RU, [name]) : leftover(reading, HOW_IS_WORDS, [name])).length) return null;
  const person = people(found).find((one) => one.name === name);
  if (!person) return null;
  const lastMessage = (PERSON.exec(person.entry.text) as RegExpExecArray)[3];
  const chats = (reading.chats ?? [])
    .filter((entry) => entry.text.startsWith(`${name}: `))
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))
    .slice(0, 2);
  const words = new Set([...(name.match(WORD) ?? []).map(casefold), ...(ru.FAMILY_RU.get(name.toLowerCase()) ?? [])]);
  if (ru.FAMILY_RU.has(name.toLowerCase())) words.add(accusativeRu(name));
  let note: Entry | null = null;
  const some = [...words];
  for (const entry of found) {
    if (!MY_WORDS.includes(entry.kind) || entry.day.length < 7 || (note && entry.day <= note.day)) continue;
    const low = casefold(entry.text); // most lines don't have the name at all, and needn't be cut into words
    if (some.some((word) => low.includes(word)) && (entry.text.match(WORD) ?? []).some((word) => words.has(casefold(word)))) note = entry;
  }
  const records = [...chats, ...(note ? [note] : []), person.entry];
  const gone = reading.gone?.(name) ?? null;
  if (gone) {
    // Phone-only: I said they have died. Never "how they are today": what we had, in the past.
    if (russian) {
      let said = `${noMoreRu(name)} Наше последнее сообщение было ${ru.date(lastMessage)}`;
      if (note) said += `, а моя последняя запись${ru.declines(name) ? ` про ${accusativeRu(name)}` : ''} от ${ru.date(when(note.day))}`;
      return { text: `${said}.`, records };
    }
    let said = `${gone} Our last message was on ${lastMessage}`;
    if (note) said += `, and my last words about ${name} are from ${when(note.day)}`;
    return { text: `${said}.`, records };
  }
  if (russian) {
    const how = ru.declines(name) ? `Как сейчас дела у ${ru.personRu(name, 1)}, отсюда не видно.` : `${name}: как сейчас дела, отсюда не видно.`;
    let said = `${how} Самое новое: наше последнее сообщение ${ru.date(lastMessage)}`;
    if (note) {
      const what = ['my note', 'Keep note'].includes(note.kind) ? 'моя последняя заметка' : POSTS.includes(note.kind) ? 'мой последний пост' : 'моя последняя запись';
      said += ` и ${what}${ru.declines(name) ? ` про ${accusativeRu(name)}` : ''} от ${ru.date(when(note.day))}`;
    }
    return { text: `${said}.`, records };
  }
  let said = `I can't know how ${name} is today. The newest I have is our last message, on ${lastMessage}`;
  if (note) {
    const what = ['my note', 'Keep note'].includes(note.kind) ? 'note' : POSTS.includes(note.kind) ? 'post' : note.kind === 'diary' ? 'diary line' : 'words';
    said += `, and my last ${what} about ${name}, from ${when(note.day)}`;
  }
  return { text: `${said}.`, records };
};

/** «Дедушки больше нет.» */
const noMoreRu = (name: string) => (ru.declines(name) ? `${capital(ru.personRu(name, 1))} больше нет.` : `${name}: человека больше нет.`);

// ---------- why I moved ----------

const MY_WORDS = kindsIn(['my note', 'Keep note', 'diary', 'Instagram story', 'comment', ...POSTS]); // lines in my own words
const WHY_ASKED = '\\b(?:why|how\\s+come|what\\s+made\\s+me)\\b';
const MOVED = '\\b(?:move|moved|moving|relocat\\w*)\\b';

/** "Why did I move to Berlin?" when nothing in my own words is from around the move: said plainly, with my first lines
 * from there, never a month's photo count (answers.py: why_moved). Null when my own words are near the move: the search
 * shows them. */
const whyMoved: Shape = (found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  const asked = russian
    ? hasR(`${RB}(?:почему|зачем|отчего)`, text) && hasR(`${RB}(?:переех|переезж|переезд)`, text)
    : has(WHY_ASKED, text) && has(MOVED, text);
  if (!asked) return null;
  const own = new Set(reading.own);
  let home: [string, number, number, Entry] | null = null;
  for (const entry of found) {
    const said = entry.kind === 'home' ? HOME.exec(entry.text) : null;
    if (said && (said[1].match(WORD) ?? []).every((word) => own.has(casefold(word)))) {
      home = [said[1], monthFrom(said[2]) as number, monthFrom(said[3]) as number, entry];
      break;
    }
  }
  if (!home) return null;
  const [place, first, last, entry] = home;
  if (found.some((other) => MY_WORDS.includes(other.kind) && Math.abs(monthsOf(other.day)[0] - first) <= 1)) return null;
  let start = Infinity;
  for (const other of found) start = Math.min(start, monthsOf(other.day)[0]);
  const lines = found
    .filter((other) => MY_WORDS.includes(other.kind) && monthsOf(other.day)[0] >= first && monthsOf(other.day)[0] <= last)
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
    .slice(0, 3);
  if (russian) {
    const where = ru.placeIn(place) ?? `в ${place}`;
    const said = first <= start
      ? `Мои данные начинаются ${ru.inMonth(first)}, когда мой дом уже был ${where}, поэтому о причинах переезда в них ничего нет.`
      : `Мои данные не говорят о причинах переезда: рядом с ним, ${ru.inMonth(first)}, моих записей нет.`;
    return { text: `${said} Вот первые записи моей жизни ${where}.`, records: [entry, ...lines] };
  }
  const said = first <= start
    ? `My data starts in ${monthSaid(first)}, when I already lived in ${place}, so it doesn't say why I moved there.`
    : `My data doesn't say why I moved to ${place}: I wrote nothing of my own around ${monthSaid(first)}, when I moved.`;
  return { text: `${said} These are my first lines from ${place}.`, records: [entry, ...lines] };
};

const homesShape: Shape = (found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  // "when did I live in Berlin?", "since what year do I live there": the home that is named, and nothing when it never was one
  const whenThere = russian
    ? hasR(`${RB}(?:когда|с\\s+какого\\s+(?:года|времени|месяца)|с\\s+каких\\s+пор|в\\s+как(?:ом\\s+году|их\\s+годах|ие\\s+годы))\\s+(?:${L}+\\s+)?(?:я|мы)\\s+(?:${L}+\\s+)?(?:жил[аи]?|живу|жив[её]м)\\s+(?:во?|на)(?!${L})`, text)
    : has('\\b(?:when|since\\s+what\\s+year|(?:what|which)\\s+(?:years?|months?))\\s+(?:did|do|have|was|were|am|are)\\s+(?:i|we)\\s+(?:\\w+\\s+)?(?:live|lived|living)\\s+in\\b', text);
  if (whenThere) {
    // read below, for one place
  } else if (russian) {
    if (!hasR(`${RB}где\\s+(?:${L}+\\s+){0,2}(?:жил|живу|живет|дом)`, text)) return null;
  } else if (!has('\\bwhere\\b|\\b(?:what|which)\\s+(?:city|town)\\b', text) || !has('\\b(?:live|lived|living|home|homes)\\b', text)) return null;
  if (reading.people.length || reading.vague || reading.times.length > 1) return null;
  let runs: [string, number, number, Entry][] = [];
  for (const entry of found) {
    const said = entry.kind === 'home' ? HOME.exec(entry.text) : null;
    if (said) runs.push([said[1], monthFrom(said[2]) as number, monthFrom(said[3]) as number, entry]);
  }
  if (whenThere) {
    const asked = ru.plain(text);
    runs = runs.filter(([place]) => asked.includes(ru.plain(casefold(place))) || (russian && ru.townSpellings(place).some((name) => asked.includes(ru.plain(casefold(ru.placeIn(name) ?? name))))));
  }
  if (!runs.length) return null;
  const end = dataEnd(found, dayOf(reading)) as number;
  const time = reading.times.length ? reading.times[0] : null;
  const inRu = (place: string) => ru.placeIn(place) ?? `в ${place}`;
  if (time) {
    runs = runs.filter(([, first, last]) => first <= time[2] && last >= time[1]);
    if (!runs.length) return null;
    if (russian) {
      const where = ru.inWords(runs.map(([place]) => inRu(place)));
      const verb = past(reading, 'я жила', 'я жил');
      return { text: opening(time, verb ? `${verb} ${where}.` : `мой дом был ${where}.`), records: runs.map((run) => run[3]) };
    }
    const places = joined([...new Set(runs.map(([place]) => place))]);
    return { text: `${capital(during(time[0]))} I lived in ${places}.`, records: runs.map((run) => run[3]) };
  }
  // "Where do I live?" asks for one home, the one I have now; "Where have I lived?" for all of them
  if (!whenThere && (russian ? hasR(`${RB}живу`, text) : has('\\bdo\\s+(?:i|we)\\s+live\\b', text))) runs = runs.slice(-1);
  // "since" reads as "to now": only when my data reaches the month before this one; else it says where my data ends
  const stale = end < reading.today - 1;
  const parts = runs.map(([place, first, last]) => {
    if (russian) {
      if (last >= end && !stale) return `с ${ru.OF_MONTHS[first % 12]} ${Math.floor(first / 12)} года я живу ${inRu(place)}`;
      return `${ru.during(first, last)} мой дом был ${inRu(place)}${last >= end ? '; на этом мои данные заканчиваются' : ''}`;
    }
    if (last >= end && stale) return `in ${place} from ${monthSaid(first)} to ${monthSaid(last)}, where my data ends`;
    return last >= end ? `in ${place} since ${monthSaid(first)}` : `in ${place} from ${monthSaid(first)} to ${monthSaid(last)}`;
  });
  if (russian) return { text: `${capital(parts.join('; '))}.`, records: runs.map((run) => run[3]) };
  const current = runs[runs.length - 1][2] >= end;
  if (parts.length === 1 && current && stale) {
    const [place, first, last, entry] = runs[0];
    return { text: `From ${monthSaid(first)} to ${monthSaid(last)}, where my data ends, I lived in ${place}.`, records: [entry] };
  }
  if (parts.length === 1) return { text: current && !stale ? `I've lived ${parts[0]}.` : `I lived ${parts[0]}.`, records: [runs[0][3]] };
  return { text: `I lived ${parts.join(', then ')}.`, records: runs.map((run) => run[3]).reverse() };
};

// ---------- a kind of record and the time asked ----------

const COVERAGE = new Map<string, [string, string]>([
  ['steps', ['My step counts start in {first} and end in {last}, so I have none {time}.', 'Мои шаги записаны с {first} по {last}, {time} записей нет.']],
  ['sleep', ['My sleep records start in {first} and end in {last}, so I have none {time}.', 'Мой сон записан с {first} по {last}, {time} записей нет.']],
  ['mood', ['My mood diary starts in {first} and ends in {last}, so I have none {time}.', 'Мой дневник настроения ведётся с {first} по {last}, {time} записей нет.']],
  ['messages', ['My chats here start in {first} and end in {last}, so I have none {time}.', 'Мои чаты здесь с {first} по {last}, {time} сообщений нет.']],
  ['photos', ['My photos here start in {first} and end in {last}, so I have none {time}.', 'Мои фото здесь с {first} по {last}, {time} фотографий нет.']],
]);
const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, key: string) => values[key]);

/** The one kind of daily record a question is about: sleep, steps or mood (a mood question may hint at the diary too). */
function oneKind(reading: Reading): string | null {
  const kinds = new Set(reading.kinds);
  if (kinds.size === 1 && (kinds.has('sleep') || kinds.has('steps'))) return [...kinds][0];
  if (kinds.has('mood') && [...kinds].every((kind) => kind === 'mood' || kind === 'diary')) return 'mood';
  return null;
}

/** The first and last month of a kind's records, and the records. */
function kindSpan(found: Entry[], kind: string): [number, number, Entry[]] | null {
  const mine = found.filter((entry) => entry.kind === kind && entry.day.length === 7);
  if (!mine.length) return null;
  return [monthNumber(mine[0].day), monthNumber(mine[mine.length - 1].day), mine];
}

/** A question about sleep, steps or mood in a time my records of that kind don't reach: when they start and end. */
const coverage: Shape = (found, reading) => {
  const kind = oneKind(reading);
  if (!kind || reading.people.length || reading.vague || !reading.times.length) return null;
  const span = kindSpan(found, kind);
  if (!span) return null;
  const [first, last, mine] = span;
  const out = reading.times.filter((time) => time[2] < first || time[1] > last);
  if (out.length !== reading.times.length || reading.times.length > 1) return null; // two times, one of them covered: the comparison says it
  const time = out[0];
  const distance = (entry: Entry) => Math.min(Math.abs(monthNumber(entry.day) - time[1]), Math.abs(monthNumber(entry.day) - time[2]));
  let nearest = mine[0];
  for (const entry of mine) if (distance(entry) < distance(nearest)) nearest = entry;
  const [english, russian] = COVERAGE.get(kind) as [string, string];
  const text = reading.russian
    ? fill(russian, {
        first: `${ru.OF_MONTHS[first % 12]} ${Math.floor(first / 12)}`,
        last: `${ru.MONTHS[last % 12]} ${Math.floor(last / 12)} года`,
        time: ru.forTime(time[1], time[2]),
      })
    : fill(english, { first: monthSaid(first), last: monthSaid(last), time: forTime(time[0]) });
  const earlier = latestSeason(found, reading, kind, time, first, last);
  if (earlier) return { text: `${text} ${earlier.text}`, records: [...earlier.records, ...(earlier.records.includes(nearest) ? [] : [nearest])] };
  return { text, records: [nearest] };
};

const SEASON_OF = new Map<number, [string, string]>([[2, ['spring', 'Последняя весна']], [5, ['summer', 'Последнее лето']], [8, ['fall', 'Последняя осень']], [11, ['winter', 'Последняя зима']]]);

/** For a season my records of one kind don't reach ("how did I sleep last summer" after they end): the latest same
 * season they have, said as that kind's own answer, so the fallback is per kind of record, not per whole life
 * (answers.py: latest_season). Null when the time is no season or that kind has none of it. */
function latestSeason(found: Entry[], reading: Reading, kind: string, time: Time, first: number, last: number): Summary | null {
  const [, start, end] = time;
  const named = SEASON_OF.get(start % 12);
  if (end - start !== 2 || !named) return null;
  for (let back = 1; end - 12 * back >= first; back++) {
    const one = start - 12 * back;
    const two = end - 12 * back;
    if (one > last) continue;
    const low = Math.max(one, first);
    const high = Math.min(two, last);
    const label = low === high ? monthSaid(low)
      : Math.floor(low / 12) === Math.floor(high / 12) ? `${FULL_MONTHS[low % 12]} to ${monthSaid(high)}` : `${monthSaid(low)} to ${monthSaid(high)}`;
    const shifted: Reading = { ...reading, times: [[label, low, high]] };
    const shape = kind !== 'mood' ? averages : reading.russian ? moodRu : mood;
    const told = shape(found, shifted);
    if (!told) return null;
    const year = Math.floor(one / 12) === Math.floor(two / 12) ? String(Math.floor(one / 12)) : `${Math.floor(one / 12)}–${Math.floor(two / 12)}`;
    if (reading.russian) return { text: `${named[1]} в этих записях: ${year}. ${told.text}`, records: [...told.records] };
    return { text: `The latest ${named[0]} I have for this is ${year}. ${told.text}`, records: [...told.records] };
  }
  return null;
}

/** "Am I happy now", "how do I sleep these days": the latest month of that kind, said to be the latest, not now. */
const latestOfKind: Shape = (found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  if (!has('\\b(?:now|currently|nowadays|these\\s+days|lately)\\b', text) && !hasR(`${RB}(?:сейчас|теперь|нынче|в\\s+последнее\\s+время)`, text)) return null;
  const kind = oneKind(reading);
  if (!kind || reading.people.length || reading.times.length || reading.vague) return null;
  if (has('\\b(?:worse|better|less|more|than|before|used\\s+to)\\b', text) || hasR(`${RB}(?:хуже|лучше|меньше|больше|раньше|чем)(?!${L})`, text)) return null;
  const span = kindSpan(found, kind);
  if (!span) return null;
  const entry = span[2][span[2].length - 1];
  const month = monthNumber(entry.day);
  if (kind === 'mood') {
    const moods = moodsOf(entry);
    if (!moods) return null;
    const { days } = moods;
    if (russian) {
      return {
        text: `Последний месяц в моём дневнике настроения: ${ru.monthLabel(month)}, ${plenty(days, 'день', 'дня', 'дней')}, ${moodSaid(moods, true)}. Новее у меня ничего нет.`,
        records: [entry],
      };
    }
    return { text: `The latest month in my mood diary is ${monthSaid(month)}: I marked my mood on ${count(days, 'day')}, ${moodSaid(moods)}. I have nothing newer.`, records: [entry] };
  }
  if (kind === 'sleep') {
    const said = SLEEP.exec(entry.text);
    if (!said) return null;
    if (russian) return { text: `Мои последние записи сна за ${ru.monthLabel(month)}: в среднем ${said[1]} ч ${said[2]} мин за ночь. Новее у меня ничего нет.`, records: [entry] };
    return { text: `My latest sleep records are from ${monthSaid(month)}: ${said[1]} h ${said[2]} min a night on average. I have nothing newer.`, records: [entry] };
  }
  const said = STEPS.exec(entry.text);
  if (!said) return null;
  const steps = number(said[1]);
  if (russian) return { text: `Мои последние записи шагов за ${ru.monthLabel(month)}: в среднем ${plenty(steps, 'шаг', 'шага', 'шагов')} в день. Новее у меня ничего нет.`, records: [entry] };
  return { text: `My latest step counts are from ${monthSaid(month)}: ${thousands(steps)} steps a day on average. I have nothing newer.`, records: [entry] };
};

/** A record named in a sentence: my note “First design job”, my trip to Lisbon. */
export function whatSaid(entry: Entry, russian = false): string {
  const { kind, text } = entry;
  if (kind === 'my note' || kind === 'calendar' || kind === 'Keep note') {
    const title = text.split(': ')[0];
    if (russian) return kind !== 'calendar' ? `заметка «${title}»` : `«${title}» в календаре`;
    return kind !== 'calendar' ? `my note “${title}”` : `“${title}” in my calendar`;
  }
  if (kind === 'trip') {
    const found = TRIP.exec(text);
    const split = found ? COUNTRIES.exec(found[1]) : null;
    const where = split ? split[1] : found ? found[1] : text;
    return russian ? `поездка ${ru.inWords(where.split(', ').map(placeTo))}` : `my trip to ${joined(where.split(', '))}`;
  }
  if (kind === 'LinkedIn') return russian ? `«${text}»` : `“${text}”`;
  const letters = [...text];
  const short = letters.length > 45 ? `${letters.slice(0, 40).join('').replace(/ [^ ]*$/u, '').replace(/[.,:;!?–\- ]+$/u, '')}…` : text;
  return russian ? `запись «${short}»` : `my ${kind} “${short}”`;
}

const MAKES_ME = /(?<![\p{L}\p{N}_])(?:what\s+(?:makes?|usually\s+makes?)\s+me|что\s+(?:обычно\s+)?(?:делает\s+меня|меня\s+(?:радует|огорчает|расстраивает))|от\s+чего\s+мне)(?![\p{L}\p{N}_])/u;

/** "What makes me happy?": my mood diary knows when and not why, so its best months (or the lowest), and behind them what I
 * wrote in them (answers.py: what_makes_me). */
const whatMakesMe: Shape = (found, reading) => {
  const asked = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  if (reading.people.length || reading.times.length || reading.vague || (!reading.kinds.includes('mood') && !hasR(`${RB}(?:радует|огорчает|расстраивает)`, asked))) return null;
  const left = russian ? leftoverRu(reading, ['дела', 'радует', 'огорчает', 'расстраивает', 'обычно', 'чего', 'счастлив', 'груст', 'меня']) : leftover(reading, ['makes', 'make', 'usually', 'feel']);
  if (left.length) return null;
  const months = moodMonths(found);
  if (!months?.length) return null;
  const low = has(SAD, asked) || hasR(`${RB}(?:огорчает|расстраивает|груст|плох|тревож)`, asked);
  const group = bestAndLowest(months)[low ? 'lowest' : 'best'];
  if (!group.length) return null;
  const named = group.map((entry) => when(entry.day));
  const days = new Set(group.map((entry) => entry.day));
  const mine = found.filter((entry) => (MY_WORDS.includes(entry.kind) || entry.kind === 'trip') && days.has(entry.day.slice(0, 7)) && !reading.hidden?.(entry)).slice(-3);
  const records = [...mine, ...group];
  if (russian) {
    const which = named.length === 1 ? (low ? 'самый тяжёлый месяц' : 'лучший месяц') : low ? 'самые тяжёлые месяцы' : 'лучшие месяцы';
    return { text: `Мой дневник настроения знает когда, а не почему: ${which} ${ru.inWords(named.map(ru.date))}.`, records };
  }
  return { text: `My mood diary knows when, not why: my ${low ? 'lowest' : 'best'} ${named.length === 1 ? 'month was' : 'months were'} ${joined(named)}.`, records };
};

/** "I feel so down since Grandpa died": told and not asked, so it is held, and no other loss of mine is a day to count from. */
const TELLS_A_LOSS = /^(?:i|i['’]?m|мне|я|у меня)(?!\p{L})(?!.*\?).*(?<!\p{L})(?:died|passed(?: away)?|death|funeral|умер(?:ла|ли)?|смерти|похорон|не стало)(?!\p{L})/iu;
/** How I felt around something I wrote about ("was I happy at my first design job?"): the mood of the months around that
 * record (reading.anchor, found by ask.ts summary), or that my mood diary doesn't reach back to then. */
const moodAt: Shape = (found, reading) => {
  const { anchor } = reading;
  if (MAKES_ME.test(reading.asked ?? reading.text)) return whatMakesMe(found, reading);
  if (!anchor || !reading.kinds.includes('mood') || reading.times.length || reading.people.length || TELLS_A_LOSS.test((reading.asked ?? reading.text).trim())) return null;
  if (onlyChanged(reading) && anchor.kind !== 'LinkedIn') return null;
  const span = kindSpan(found, 'mood');
  if (!span) return null;
  const [first, last, moods] = span;
  const month = monthsOf(anchor.day)[0];
  const russian = Boolean(reading.russian);
  const what = whatSaid(anchor, russian);
  let on = russian ? ru.date(when(anchor.day)) : when(anchor.day);
  const trip = anchor.kind === 'trip' ? TRIP.exec(anchor.text) : null;
  if (trip) on = russian ? ru.date(trip[2]) : trip[2].split(' – ').join(' to ').split('–').join(' to '); // a trip is its days
  const away = (entry: Entry) => Math.abs(monthNumber(entry.day) - month);
  const near = moods.filter((entry) => away(entry) <= 1).sort((a, b) => away(a) - away(b));
  if (!near.length) {
    if (russian) {
      const side = month < first ? `начинается ${ru.inMonth(first)}` : `заканчивается ${ru.inMonth(last)}`;
      return { text: `${capital(what)}: ${on}, а мой дневник настроения ${side}, так что он не говорит, каким было настроение тогда.`, records: [anchor] };
    }
    const side = month < first ? `starts in ${monthSaid(first)}` : `ends in ${monthSaid(last)}`;
    return { text: `${capital(what)} is from ${on}, and my mood diary ${side}, so it doesn't say how I felt then.`, records: [anchor] };
  }
  const moods_ = moodsOf(near[0]);
  if (!moods_) return null;
  const { days } = moods_;
  // a trip is its own days, not its month
  if (trip && near[0].moods) {
    const end = new Date(Date.parse(`${anchor.day}T00:00:00Z`) + (Number(trip[3]) - 1) * 86400000).toISOString().slice(0, 10);
    const then = moodsWithin(moods, anchor.day, end);
    const month_ = monthNumber(near[0].day);
    if (russian) {
      const there = then
        ? `За эти дни в дневнике настроения: ${plenty(then.days, 'день', 'дня', 'дней')}, ${moodSaid(then, true)}.`
        : `За сами эти дни записей о настроении нет. ${capital(ru.monthLabel(month_))} в дневнике настроения: ${plenty(days, 'день', 'дня', 'дней')}, ${moodSaid(moods_, true)}.`;
      return { text: `${capital(what)}: ${on}. ${there}`, records: [anchor, ...near] };
    }
    if (then) return { text: `On ${what} (${on}) I marked my mood on ${count(then.days, 'day')}, ${moodSaid(then)}.`, records: [anchor, ...near] };
    return { text: `My mood diary has no day from ${what} (${on}). In ${monthSaid(month_)} I marked my mood on ${count(days, 'day')}, ${moodSaid(moods_)}.`, records: [anchor, ...near] };
  }
  const moon = monthNumber(near[0].day);
  if (russian) {
    const mood = moodSaid(moods_, true);
    const text = reading.gender === 'f'
      ? `${capital(what)}: ${on}. В ${ru.IN_MONTHS[moon % 12]} ${Math.floor(moon / 12)} я отмечала настроение ${plenty(days, 'день', 'дня', 'дней')}, ${mood}.`
      : `${capital(what)}: ${on}. ${capital(ru.monthLabel(moon))} в дневнике настроения: ${plenty(days, 'день', 'дня', 'дней')}, ${mood}.`;
    return { text, records: [anchor, ...near] };
  }
  return { text: `Around ${what} (${on}), my mood was ${moodSaid(moods_)}: I marked it on ${count(days, 'day')} in ${monthSaid(moon)}.`, records: [anchor, ...near] };
};

// ---------- music ----------

/** "Listened most to Nils Frahm (7 min), Khruangbin (2 h)" → [["Nils Frahm", 7], ["Khruangbin", 120]]. */
function minutesOf(text: string): [string, number][] {
  if (!text.startsWith('Listened most to ')) return [];
  return [...text.slice('Listened most to '.length).matchAll(LISTENED)].map((found) => [found[1], number(found[2]) * (found[3] === 'h' ? 60 : 1)]);
}

/** Who I listened to most, overall or in a time, from the monthly music lines; and that they name artists, not songs. */
const music: Shape = (found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  const whose = has('\\bfavou?rite\\b', reading.asked ?? text) ? ['person', 'messages'] : []; // "who is my favorite band"
  if (!reading.kinds.includes('music') || !onlyKinds(reading, ['music', ...whose]) || reading.people.length || reading.times.length > 1 || reading.vague) return null;
  if (russian) {
    if (leftoverRu(reading, ['любим', 'нрав', 'люби', 'слуша', 'больш', 'част', 'исполнител', 'групп', 'артист', 'трек']).length) return null;
  } else if (leftover(reading, ['favorite', 'like', 'liked', 'love', 'loved', 'artist', 'artists', 'listen', 'listened', 'top', 'into']).length) return null;
  const time = reading.times.length ? reading.times[0] : null;
  const lines = found.filter((entry) => entry.kind === 'music' && (!time || inside(entry, time[1], time[2])));
  const low = new Map<string, number>();
  const months = new Map<string, [number, Entry][]>();
  for (const entry of lines) {
    for (const [name, minutes] of minutesOf(entry.text)) {
      low.set(name, (low.get(name) ?? 0) + minutes);
      if (!months.has(name)) months.set(name, []);
      months.get(name)?.push([minutes, entry]);
    }
  }
  if (!low.size) return null;
  const order = [...low.keys()].sort((a, b) => (low.get(b) as number) - (low.get(a) as number) || (a < b ? -1 : a > b ? 1 : 0));
  const high = new Map(low);
  for (const entry of lines) {
    const said = minutesOf(entry.text);
    if (said.length < 4) continue;
    const named = new Set(said.map(([name]) => name));
    const least = Math.min(...said.map(([, minutes]) => minutes));
    for (const name of high.keys()) if (!named.has(name)) high.set(name, (high.get(name) as number) + least);
  }
  const top = order[0];
  const sure = order.slice(1).every((name) => (high.get(name) as number) < (low.get(top) as number));
  const songs = has('\\b(?:songs?|tracks?|tunes?)\\b', text) || hasR(`${RB}(?:песн|трек)`, text);
  const backing = [...(months.get(top) as [number, Entry][])].sort((a, b) => b[0] - a[0]).slice(0, 5).map(([, entry]) => entry);
  let said: string;
  if (russian) {
    const then = time ? ` ${saidDuring(time)}` : '';
    said = sure ? `Больше всего в моей музыке ${top}${then}.` : `Чаще всех в моих месячных списках ${top}${then}.`;
    if (songs) said = `В моей истории музыки есть исполнители, а не песни. ${said}`;
  } else {
    if (sure) said = time ? `${capital(during(time[0]))} I listened most to ${top}.` : `${top} is who I listened to most.`;
    else said = time ? `${capital(during(time[0]))} ${top} leads my monthly top lists.` : `${top} leads my monthly top lists.`;
    if (songs) said = `My music history names artists, not songs. ${said}`;
  }
  return { text: said, records: backing };
};

// ---------- photos in a place ----------

/** The towns a monthly photo line names, with their counts. */
const takenIn = (entry: Entry) => [...entry.text.split(', taken in ').slice(1).join(', taken in ').matchAll(TAKEN)].map((found) => [found[1], number(found[2])] as [string, number]);

/** How many photos I took in a place, from the towns the monthly photo lines name: a town, or a country through the
 * towns of my trips there (answers.py: photos_in_place). */
const photosInPlace: Shape = (found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  const counting = has('\\bhow\\s+many\\b|\\bnumber\\s+of\\b', text) || hasR(`${RB}сколько`, text);
  const photos = has('\\b(?:photos?|pictures?)\\b', text) || hasR(`${RB}(?:фото|фотк|снимк|снимок)`, text);
  if (!counting || !photos || reading.people.length || reading.times.length || reading.vague) return null;
  const rest = new Set((russian ? leftoverRu(reading, COUNTED_RU) : leftover(reading, ['photo', 'photos', 'picture', 'pictures', 'take', 'took', 'have', 'has'])).map(ru.plain));
  if (!rest.size) return null;
  const wordsIn = (name: string) => [...placeWords([name])];
  const named = new Set<string>();
  let label: string | null = null;
  for (const trip of trips(found)) {
    for (const country of trip.countries) {
      if (wordsIn(country).every((word) => rest.has(word))) {
        for (const place of trip.places) named.add(place);
        label = label ?? country;
      }
    }
  }
  const lines: Entry[] = [];
  const counts = new Map<string, number>();
  for (const entry of found) {
    if (entry.kind !== 'photos' || !PHOTOS.test(entry.text) || !entry.text.includes(', taken in ')) continue;
    for (const [town, n] of takenIn(entry)) {
      if (named.has(town) || wordsIn(town).every((word) => rest.has(word))) {
        label = label ?? town;
        counts.set(town, (counts.get(town) ?? 0) + n);
        if (!lines.includes(entry)) lines.push(entry);
      }
    }
  }
  if (!counts.size || label === null) return null;
  const total = [...counts.values()].reduce((sum, n) => sum + n, 0);
  const towns = [...counts.keys()].sort((a, b) => (counts.get(b) as number) - (counts.get(a) as number));
  const inThem = (entry: Entry) => takenIn(entry).reduce((sum, [town, n]) => sum + (counts.has(town) ? n : 0), 0);
  lines.sort((a, b) => inThem(b) - inThem(a));
  const only = towns.length === 1 && towns[0] === label;
  if (russian) {
    const inRu = (place: string) => ru.placeIn(place) ?? `в ${ru.placeRu(place)}`;
    let said = `${capital(inRu(label))} у меня ${plenty(total, 'фотография', 'фотографии', 'фотографий')}`;
    if (!only) said += towns.length === 1 ? `, все ${inRu(towns[0])}` : `: ${ru.inWords(towns.map((town) => `${counts.get(town)} ${inRu(town)}`))}`;
    return { text: `${said}.`, records: lines };
  }
  let said = `I took ${count(total, 'photo')} in ${label}`;
  if (!only) said += towns.length === 1 ? `, all in ${towns[0]}` : `: ${joined(towns.map((town) => `${thousands(counts.get(town) as number)} in ${town}`))}`;
  return { text: `${said}.`, records: lines };
};

// ---------- sleep, steps and mood over a time, and two times side by side ----------

const SLEEP_NIGHTS = /^Slept (\d+) h (\d+) min a night on average \((\d+) nights?\)$/u;
const STEPS_DAYS = /^([\d,]+) steps a day on average \((\d+) days?\)$/u;
const COMPARING = '\\b(?:worse|better|less|more|fewer|than|used\\s+to|before|anymore|compared?|or|vs|versus|happier|sadder)\\b';
const THAN_RU = `(?<!^)(?<!${RB}[овс]\\s)чем`; // "о чем мы говорили" and "чем я занималась" hold nothing against anything
const COMPARING_RU = `${RB}(?:хуже|лучше|меньше|больше|раньше|${THAN_RU}|или|сравн${L}*|против|счастливее|грустнее)(?!${L})`;
const comparing = (reading: Reading) => (reading.russian ? hasR(COMPARING_RU, reading.text) : has(COMPARING, reading.text));

/** A month's sleep or steps: the record, minutes a night or steps a day, and its nights or days. */
type Daily = [entry: Entry, value: number, weight: number];

/** The monthly sleep or steps records of a time (answers.py: daily); null when a line can't be read. */
function daily(found: Entry[], kind: string, first: number | null = null, last: number | null = null): Daily[] | null {
  const out: Daily[] = [];
  for (const entry of found) {
    if (entry.kind !== kind || entry.day.length !== 7) continue;
    if (first !== null && !(first <= monthNumber(entry.day) && monthNumber(entry.day) <= (last as number))) continue;
    const said = (kind === 'sleep' ? SLEEP_NIGHTS : STEPS_DAYS).exec(entry.text);
    if (!said) return null;
    if (kind === 'sleep') out.push([entry, Number(said[1]) * 60 + Number(said[2]), Number(said[3])]);
    else out.push([entry, number(said[1]), Number(said[2])]);
  }
  return out;
}

/** The average a night or a day over months of records, each month counting by its nights or days. */
function perDay(values: Daily[]): number {
  let weight = 0;
  let sum = 0;
  for (const [, value, each] of values) [weight, sum] = [weight + each, sum + value * each];
  return weight ? Math.trunc(sum / weight) : 0;
}

/** "7 h 10 min" a night, or "6,514" steps a day; in Russian "7 ч 10 мин", "6 514". */
function amount(kind: string, value: number, russian = false): string {
  if (kind === 'sleep') return russian ? `${Math.floor(value / 60)} ч ${value % 60} мин` : `${Math.floor(value / 60)} h ${value % 60} min`;
  return russian ? ru.thousandsRu(value) : thousands(value);
}

/** How I slept or walked over a time, or over all my records: the average a night or a day, and the best and worst month. */
const averages: Shape = (found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  const kind = oneKind(reading);
  if ((kind !== 'sleep' && kind !== 'steps') || reading.people.length || reading.vague || reading.times.length > 1) return null;
  if (comparing(reading) || has('\\b(?:now|currently|nowadays|these\\s+days|lately)\\b', text) || hasR(`${RB}(?:сейчас|теперь|нынче)`, text)) return null;
  if (!reading.times.length && onlyChanged(reading)) return null; // "how has my sleep changed": trend says it
  const time = reading.times.length ? reading.times[0] : null;
  const values = daily(found, kind, time ? time[1] : null, time ? time[2] : null);
  if (!values?.length) return null;
  const average = perDay(values);
  let [best, worst] = [values[0], values[0]];
  for (const each of values) {
    if (each[1] > best[1]) best = each;
    if (each[1] < worst[1]) worst = each;
  }
  const [first, last] = [monthNumber(values[0][0].day), monthNumber(values[values.length - 1][0].day)];
  let said: string;
  let more: string;
  if (russian) {
    const then = time ? saidDuring(time) : ru.during(first, last);
    if (kind === 'sleep') {
      const verb = past(reading, 'я спала', 'я спал');
      said = verb ? `${then} ${verb} в среднем ${amount(kind, average, true)} за ночь.` : `${then} сон в среднем ${amount(kind, average, true)} за ночь.`;
      more = ` Лучший месяц: ${ru.monthLabel(monthNumber(best[0].day))} (${amount(kind, best[1], true)}), худший: ${ru.monthLabel(monthNumber(worst[0].day))} (${amount(kind, worst[1], true)}).`;
    } else {
      const verb = past(reading, 'я проходила', 'я проходил');
      const steps = plenty(average, 'шаг', 'шага', 'шагов');
      said = verb ? `${then} ${verb} в среднем ${steps} в день.` : `${then} в среднем ${steps} в день.`;
      more = ` Самый активный месяц: ${ru.monthLabel(monthNumber(best[0].day))} (${amount(kind, best[1], true)}), самый спокойный: ${ru.monthLabel(monthNumber(worst[0].day))} (${amount(kind, worst[1], true)}).`;
    }
    said = capital(said);
  } else {
    const then = time ? capital(during(time[0])) : `From ${monthSaid(first)} to ${monthSaid(last)}`;
    if (kind === 'sleep') {
      said = `${then} I slept ${amount(kind, average)} a night on average.`;
      more = ` My best month was ${when(best[0].day)} (${amount(kind, best[1])}), and my worst was ${when(worst[0].day)} (${amount(kind, worst[1])}).`;
    } else {
      said = `${then} I walked ${amount(kind, average)} steps a day on average.`;
      more = ` My most active month was ${when(best[0].day)} (${amount(kind, best[1])} steps), and my least active was ${when(worst[0].day)} (${amount(kind, worst[1])}).`;
    }
  }
  if (values.length > 1 && best[1] !== worst[1]) said += more;
  return { text: said, records: [...values].sort((a, b) => b[1] - a[1]).map(([entry]) => entry) };
};

/** A month of the mood diary: its record and its moods. */
type MoodMonth = [entry: Entry, moods: Moods];

/** The mood diary's months of a time (answers.py: mood_months); null when a line can't be read. */
function moodMonths(found: Entry[], first: number | null = null, last: number | null = null): MoodMonth[] | null {
  const out: MoodMonth[] = [];
  for (const entry of found) {
    if (entry.kind !== 'mood' || (first !== null && !inside(entry, first, last as number))) continue;
    const moods = moodsOf(entry);
    if (!moods) return null;
    out.push([entry, moods]);
  }
  return out;
}

const SAME_SHARE = 0.05; // two times are about the same when their shares of good days are this close
const NEAR = { sleep: 10, steps: 300 }; // and their averages this close: minutes a night, steps a day
const AGAINST_NOW = '\\b(?:than|compared\\s+(?:to|with))\\b(?!.*\\b(?:before|usual|now|ever|used)\\b)';
const AGAINST_NOW_RU = `${RB}(?:${THAN_RU}|по\\s+сравнению\\s+с)(?!${L})(?!.*${RB}(?:раньше|обычно|сейчас|теперь)(?!${L}))`;

/** The two times a question holds against each other, the earlier first (answers.py: two_times). "Do I sleep less than
 * last year?" names one: the other is the one going on, this year beside a year and this month beside a month. Null when
 * there aren't two. */
function twoTimes(reading: Reading): [Time, Time] | null {
  const { times, today } = reading;
  if (reading.vague || (times.length !== 1 && times.length !== 2)) return null;
  if (times.length === 2) return [...times].sort((a, b) => a[1] - b[1]) as [Time, Time];
  const [, first, last] = times[0];
  const asked = reading.asked ?? reading.text;
  if (last >= today || !(reading.russian ? hasR(AGAINST_NOW_RU, asked) : has(AGAINST_NOW, asked))) return null;
  const year = Math.floor(today / 12);
  if (first % 12 === 0 && last === first + 11) return [times[0], [String(year), year * 12, year * 12 + 11]];
  return first === last ? [times[0], [monthSaid(today), today, today]] : null;
}

/** When one of two years asked about has no records of a kind: the year my records of that kind have that is nearest
 * to it, beside the other one, so the answer can end with what it can compare instead (answers.py: comparable). Null for
 * times that aren't whole years, or when there's no such year. */
function comparable(found: Entry[], kind: string, times: Time[], gone: number, span: [number, number, ...unknown[]]): [number, number] | null {
  if (times.some((time) => time[1] % 12 || time[2] !== time[1] + 11)) return null;
  const missing = Math.floor(times[gone][1] / 12);
  const other = Math.floor(times[1 - gone][1] / 12);
  const years: number[] = [];
  for (let year = Math.floor(span[0] / 12); year <= Math.floor(span[1] / 12); year++) years.push(year);
  years.sort((a, b) => Math.abs(a - missing) - Math.abs(b - missing) || a - b);
  for (const year of years) {
    if (year === other) continue;
    const got = kind === 'mood' ? moodMonths(found, year * 12, year * 12 + 11) : daily(found, kind, year * 12, year * 12 + 11);
    if (got && got.length) return year < other ? [year, other] : [other, year];
  }
  return null;
}

/** Two times side by side for one kind (answers.py: compare_kind): mood ("was I happier in 2022 or 2024"), sleep,
 * steps, photos, messages or trips. A time my records of that kind don't reach says so (coverage). */
const compareKind: Shape = (found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  const times = twoTimes(reading);
  if (!times || reading.people.length || !(comparing(reading) || CHANGED.test(reading.text))) return null;
  let kind = oneKind(reading);
  if (kind === null) {
    if (has('\\b(?:photos?|pictures?)\\b', text) || hasR(`${RB}(?:фото|фотк|снимк|снимок)`, text)) kind = 'photos';
    else if (has('\\b(?:messages?|texts?|texted)\\b', text) || hasR(`${RB}(?:сообщ|перепис)`, text)) kind = 'messages';
    else if (reading.kinds.includes('trip') && reading.kinds.every((each) => each === 'trip')) kind = 'trips';
    else if (BETTER.test(text) && !reading.kinds.length && !(russian ? leftoverRu(reading, GOOD_RU) : leftover(reading, GOOD)).length) kind = 'mood'; // "was 2025 better than 2024"
    else return null;
  }
  const labels = times.map(([label, first, last]) => (russian ? ru.during(first, last) : during(label)));
  const backing: Entry[] = [];
  if (kind === 'mood' || kind === 'sleep' || kind === 'steps') {
    const span = kindSpan(found, kind);
    if (!span) return null;
    const got = times.map((time) => (kind === 'mood' ? moodMonths(found, time[1], time[2]) : daily(found, kind as string, time[1], time[2])));
    if (got.some((each) => each === null)) return null;
    const gone = [0, 1].filter((n) => !(got[n] as unknown[]).length);
    if (gone.length === 2) return null;
    const said: string[] = [];
    if (gone.length) {
      const missing = times[gone[0]];
      const [first, last] = span;
      const [english, russianSaid] = COVERAGE.get(kind) as [string, string];
      said.push(russian
        ? fill(russianSaid, { first: `${ru.OF_MONTHS[first % 12]} ${Math.floor(first / 12)}`, last: `${ru.MONTHS[last % 12]} ${Math.floor(last / 12)} года`, time: ru.forTime(missing[1], missing[2]) })
        : fill(english, { first: monthSaid(first), last: monthSaid(last), time: forTime(missing[0]) }));
    }
    const shown = [0, 1].filter((n) => (got[n] as unknown[]).length);
    for (const n of shown) for (const each of got[n] as (Daily | MoodMonth)[]) backing.push(each[0]);
    if (kind === 'mood') {
      const parts = shown.map((n) => {
        const all = together((got[n] as MoodMonth[]).map(([, moods]) => moods));
        return { rate: (all.good ?? -1) / all.days, share: all.good, total: all.days, n };
      });
      if (parts.some((part) => part.share === null)) return null; // moods as numbers: what a good day is isn't known
      const daysRu = (n: number) => ru.plural(n, 'дня', 'дней', 'дней');
      if (parts.length === 1) {
        const [part] = parts;
        said.push(russian
          ? `${capital(labels[part.n])} «хорошо» или лучше было ${part.share} из ${part.total} отмеченных ${daysRu(part.total)}.`
          : `${capital(labels[part.n])}, ${part.share} of the ${part.total} days I marked were good or better.`);
      } else if (Math.abs(parts[0].rate - parts[1].rate) < SAME_SHARE) {
        const [a, b] = parts;
        said.push(russian
          ? `Примерно одинаково: ${labels[a.n]} «хорошо» или лучше было ${a.share} из ${a.total} отмеченных ${daysRu(a.total)}, ${labels[b.n]} ${b.share} из ${b.total}.`
          : `About the same: ${a.share} of the ${a.total} days I marked were good or better ${labels[a.n]}, and ${b.share} of ${b.total} ${labels[b.n]}.`);
      } else {
        const [high, low] = [...parts].sort((a, b) => b.rate - a.rate);
        said.push(russian
          ? `Настроение было лучше ${labels[high.n]}: «хорошо» или лучше было ${high.share} из ${high.total} отмеченных ${daysRu(high.total)}, а ${labels[low.n]} ${low.share} из ${low.total}.`
          : `I was happier ${labels[high.n]}: ${high.share} of the ${high.total} days I marked were good or better, against ${low.share} of ${low.total} ${labels[low.n]}.`);
      }
    } else {
      const values = shown.map((n) => [perDay(got[n] as Daily[]), labels[n]] as [number, string]);
      const [a, b] = [values[0], values[values.length - 1]];
      const [verb, unit] = kind === 'sleep' ? ['slept', 'a night'] : ['walked', 'steps a day'];
      const [noun, each] = kind === 'sleep' ? ['сна', 'за ночь'] : ['шагов', 'в день'];
      const said_ = (one: [number, string]) => amount(kind as string, one[0], russian);
      const firstRu = kind === 'sleep' ? `${said_(a)} ${noun}` : plenty(a[0], 'шаг', 'шага', 'шагов');
      if (values.length === 1) {
        said.push(russian ? `${capital(a[1])} в среднем ${firstRu} ${each}.` : `${capital(a[1])} I ${verb} ${said_(a)} ${unit} on average.`);
      } else if (Math.abs(a[0] - b[0]) < NEAR[kind]) {
        said.push(russian ? `Примерно одинаково: ${a[1]} в среднем ${firstRu} ${each}, ${b[1]} ${said_(b)}.` : `About the same: ${said_(a)} ${unit} on average ${a[1]}, and ${said_(b)} ${b[1]}.`);
      } else {
        const [lead, other] = reading.times.length === 1 || b[0] > a[0] ? [b, a] : [a, b]; // "less than last year" is about this year
        const more = lead[0] > other[0];
        said.push(russian
          ? `${more ? 'Больше' : 'Меньше'} ${noun} ${lead[1]}: в среднем ${said_(lead)} ${each}, а ${other[1]} ${said_(other)}.`
          : `I ${verb} ${more ? 'more' : 'less'} ${lead[1]}: ${said_(lead)} ${unit} on average, against ${said_(other)} ${other[1]}.`);
      }
    }
    if (gone.length) {
      const instead = comparable(found, kind, times, gone[0], span);
      if (instead) said.push(russian ? `Могу сравнить ${instead[0]} и ${instead[1]} годы.` : `I can compare ${instead[0]} and ${instead[1]}.`);
    }
    return { text: said.join(' '), records: backing };
  }
  const counted: number[] = [];
  for (const [, first, last] of times) {
    let lines: Entry[];
    if (kind === 'photos') {
      if (found.some((entry) => entry.kind === 'photos' && PHOTOS_YEAR.test(entry.text) && overlaps(entry, first, last) && !inside(entry, first, last))) return null;
      lines = found.filter((entry) => entry.kind === 'photos' && inside(entry, first, last) && PHOTOS.test(entry.text));
      counted.push(lines.reduce((sum, entry) => sum + number((PHOTOS.exec(entry.text) as RegExpExecArray)[1]), 0));
    } else if (kind === 'messages') {
      const between = messagesBetween(found, first, last);
      if (!between || !same(between.low, between.high)) return null;
      lines = between.lines;
      counted.push(total(between.low));
    } else {
      lines = trips(found).filter((trip) => inside(trip.entry, first, last)).map((trip) => trip.entry);
      counted.push(lines.length);
    }
    backing.push(...lines);
  }
  const [noun, doing, forms, noneRu] = (
    {
      photos: ['photo', 'I took', ['фотография', 'фотографии', 'фотографий'], 'ни одной'],
      messages: ['message', 'my chats had', ['сообщение', 'сообщения', 'сообщений'], 'ни одного'],
      trips: ['trip', 'I went on', ['поездка', 'поездки', 'поездок'], 'ни одной'],
    } as Record<string, [string, string, [string, string, string], string]>
  )[kind];
  const base = kind === 'messages' ? 'messages' : 'photos'; // trips are read from my photos
  const outOf = beyond(found, base, times, russian);
  if (outOf) {
    // one of the two times has none because my records don't reach it
    const n = 1 - outOf[0];
    if (!counted[n]) return null;
    return { text: `${outOf[1]} ${capital(labels[n])} ${russian ? plenty(counted[n], ...forms) : `${doing} ${count(counted[n], noun)}`}.`, records: backing };
  }
  const now = times.map((time) => time[2] >= reading.today); // not over yet
  const ends = cutShort(found, base, times[1], reading);
  if (counted[0] === counted[1]) {
    if (!counted[0]) {
      // my records reach both times, and have none
      if (!kindSpan(found, base)) return null;
      return { text: russian ? `${capital(forms[2])} нет ни ${labels[0]}, ни ${labels[1]}.${ends}` : `No ${noun}s ${labels[0]}, and none ${labels[1]}${now[1] ? ' so far' : ''}.${ends}`, records: backing };
    }
    if (russian) return { text: `${capital(labels[0])} и ${labels[1]}${now[1] ? ' пока' : ''} поровну: по ${ru.thousandsRu(counted[0])}.${ends}`, records: backing };
    return { text: `As many ${noun}s ${labels[0]} as ${labels[1]}${now[1] ? ' so far' : ''}: ${thousands(counted[0])} each.${ends}`, records: backing };
  }
  const lead = reading.times.length === 1 ? 1 : counted[0] > counted[1] ? 0 : 1; // "more than last year" is about this year
  const other = 1 - lead;
  const more = counted[lead] > counted[other];
  if (russian) {
    const first = `${now[lead] ? (more ? 'уже ' : 'пока ') : ''}${counted[lead] ? ru.thousandsRu(counted[lead]) : noneRu}`;
    const second = `${now[other] ? 'пока ' : ''}${counted[other] ? ru.thousandsRu(counted[other]) : noneRu}`;
    return { text: `${more ? 'Больше' : 'Меньше'} ${forms[2]} ${labels[lead]}: ${first}, а ${labels[other]} ${second}.${ends}`, records: backing };
  }
  const first = `${counted[lead] ? thousands(counted[lead]) : 'none'}${now[lead] ? ' so far' : ''}`;
  const second = counted[other] ? thousands(counted[other]) : 'none';
  return { text: `${capital(doing)} ${more ? 'more' : 'fewer'} ${noun}s ${labels[lead]}: ${first}, against ${second} ${labels[other]}${now[other] ? ' so far' : ''}.${ends}`, records: backing };
};

/** The one of two times my chats or photos don't reach: its place, and the sentence that says so (answers.py: beyond). Null
 * when they reach both, or neither. */
function beyond(found: Entry[], kind: string, times: Time[], russian: boolean): [number, string] | null {
  const span = kindSpan(found, kind);
  if (!span) return null;
  const [begin, end] = span;
  const gone = [0, 1].filter((n) => times[n][2] < begin || times[n][1] > end);
  if (gone.length !== 1) return null;
  const [label, first, last] = times[gone[0]];
  const [english, russianSaid] = COVERAGE.get(kind) as [string, string];
  return [gone[0], russian
    ? fill(russianSaid, { first: `${ru.OF_MONTHS[begin % 12]} ${Math.floor(begin / 12)}`, last: `${ru.MONTHS[end % 12]} ${Math.floor(end / 12)} года`, time: ru.forTime(first, last) })
    : fill(english, { first: monthSaid(begin), last: monthSaid(end), time: forTime(label || `${monthSaid(first)} to ${monthSaid(last)}`) })];
}

/** " My chats here end in August 2025.", when they stop before the later of two times is over: a smaller number may only be a
 * shorter time (answers.py: cut_short). "" when they go on, give or take a month. */
function cutShort(found: Entry[], kind: string, time: Time, reading: Reading): string {
  const span = kindSpan(found, kind);
  if (!span || span[1] >= Math.min(time[2], reading.today) - 1) return '';
  if (reading.russian) return ` Мои ${kind === 'messages' ? 'чаты' : 'фото'} здесь заканчиваются ${ru.during(span[1], span[1])}.`;
  return ` My ${kind === 'messages' ? 'chats' : 'photos'} here end in ${monthSaid(span[1])}.`;
}

const GOOD = ['better', 'worse', 'harder', 'easier', 'good', 'bad', 'great', 'hard', 'tough', 'happy', 'sad', 'rough', 'easy', 'nice', 'terrible', 'awful'];
const GOOD_RU = ['был', 'чем', 'лучше', 'хуже', 'легче', 'тяжел', 'труд', 'хорош', 'плох', 'удачн', 'счастлив', 'ужасн', 'легк'];
const BETTER = /(?<![\p{L}\p{N}_])(?:better|worse|harder|easier|лучше|хуже|легче|тяжелее|труднее)(?![\p{L}\p{N}_])/u;
const GOOD_TIME = '\\b(?:good|bad|great|hard|tough|happy|sad|rough|easy|nice|terrible|awful)\\s+(?:year|month|week|summer|winter|spring|fall|autumn|time)\\b';
const GOOD_TIME_RU = `${RB}(?:хорош|плох|удачн|счастлив|тяжел|трудн|ужасн|легк)${L}*\\s+(?:год|месяц|лет|зим|весн|осен|врем)`;
const saysGood = (reading: Reading) => (reading.russian ? hasR(GOOD_TIME_RU, reading.asked ?? reading.text) : has(GOOD_TIME, reading.asked ?? reading.text));

/** "Was 2025 a good year?": the moods I marked then (answers.py: good_time). */
const goodTime: Shape = (found, given) => {
  let reading = given;
  if (!saysGood(reading) || reading.people.length || !onlyKinds(reading, ['mood', 'diary'])) return null;
  if ((reading.russian ? leftoverRu(reading, GOOD_RU) : leftover(reading, GOOD)).length) return null;
  if (!reading.times.length && !reading.vague && /(?<![\p{L}\p{N}_])(?:this|эт[оа]т?)(?![\p{L}\p{N}_])/u.test(reading.asked ?? reading.text)) {
    const year = Math.floor(reading.today / 12); // "has this been a good year"
    reading = { ...reading, times: [[String(year), year * 12, year * 12 + 11]] };
  }
  const time = inTime(reading, found);
  if (!time) return null;
  const months = moodMonths(found, time[1], time[2]);
  return months?.length ? moodSentence(months, time, reading, false) : null;
};

// ---------- one person in two times, two people, and the years side by side ----------

const TALKED = ['text', 'texted', 'message', 'messages', 'messaging', 'write', 'wrote', 'written', 'chat', 'chatted', 'contact', 'speak', 'spoke', 'spoken',
  'less', 'often', 'used', 'anymore', 'now', 'nowadays', 'these', 'days', 'lately', 'than', 'before', 'or', 'much', 'still', 'ever', 'lot', 'regularly'];
const TALKED_RU = ['чаще', 'реже', 'больше', 'меньше', 'раньше', 'сейчас', 'теперь', 'стал', 'чем', 'или', 'прежде', 'мы', 'друг', 'общени', 'общаюсь', 'общаемся',
  'пишу', 'пишем', 'говорю', 'говорим', 'часто', 'много', 'когда-нибудь'];
const MORE_OR_LESS = '\\b(?:more|less|fewer|than|used\\s+to|anymore)\\b';
const MORE_OR_LESS_RU = `${RB}(?:больше|меньше|чаще|реже|${THAN_RU})(?!${L})`;

/** Whether a question is only about how much I write with the people it names (answers.py: talked_only). */
const talkedOnly = (reading: Reading) =>
  onlyKinds(reading, ['person', 'messages']) &&
  !(reading.russian ? leftoverRu(reading, [...TALK_RU, ...TALKED_RU], reading.people) : leftover(reading, [...CHANGED_WORDS, ...TALKED], reading.people)).length;

/** A sentence on the two of us: "Мы с мамой написали…", or "Катя Орлова: мы написали…" for a name that doesn't decline. */
const weRu = (name: string, say: (we: string) => string) => (ru.declines(name) ? capital(say(`мы с ${ru.personRu(name, 2)}`)) : `${name}: ${say('мы').replace(': ', ', ')}`);

/** A month with one person: at least and at most how many messages, and its line. */
type With = [low: number, high: number, entry: Entry];

/** The messages one person and I wrote in each month (answers.py: by_month): a line names only the TOP_PEOPLE I wrote with
 * most (messagesBetween). Null when a line can't be read or nobody has the name. */
function byMonth(found: Entry[], name: string): Map<number, With> | null {
  const person = people(found).find((one) => one.name === name);
  if (!person) return null;
  const out = new Map<number, With>();
  for (const entry of found) {
    if (entry.kind !== 'messages') continue;
    const said = items(entry.text);
    if (!said) return null;
    const month = monthsOf(entry.day)[0];
    const theirs = said.find(([one]) => one === name);
    if (theirs) out.set(month, [theirs[1], theirs[1], entry]);
    else if (said.length >= TOP_PEOPLE && person.first <= month && (person.last === null || month <= person.last)) out.set(month, [0, Math.min(...said.map(([, n]) => n)), entry]);
  }
  return out;
}

const KNOWN_FOR = '\\bhow\\s+long\\b.*\\b(?:known|know|friends|together|talking|texting|writing|talked|dating)\\b';
const KNOWN_FOR_RU = `${RB}(?:сколько\\s+(?:лет|времени|мы)|как\\s+(?:давно|долго))(?!${L}).*${RB}(?:зна[юе]|знаком|дружим|друзья|вместе|общаемся|переписываемся|встречаемся)`;

/** "How long have I known Leo?": my records know our first message, and how long ago it was (answers.py: known_for). */
const knownFor: Shape = (found, reading) => {
  const asked = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  if (reading.people.length !== 1 || reading.times.length || reading.vague || !(russian ? hasR(KNOWN_FOR_RU, asked) : has(KNOWN_FOR, asked))) return null;
  if (!onlyKinds(reading, ['person', 'messages'])) return null;
  const [name] = reading.people;
  const left = russian
    ? leftoverRu(reading, [...TALK_RU, ...TALKED_RU, 'зна', 'знаком', 'друж', 'друзья', 'вместе', 'давно', 'долго', 'лет', 'времен', 'переписыва', 'встреча'], [name])
    : leftover(reading, ['long', 'known', 'know', 'friends', 'together', 'talking', 'texting', 'writing', 'dating', ...TALKED], [name]);
  const person = people(found).find((one) => one.name === name);
  if (left.length || !person) return null;
  const firstDay = (PERSON.exec(person.entry.text) as RegExpExecArray)[2];
  const months = reading.today - person.first;
  if (months < 1) return null;
  const [years, rest] = [Math.floor(months / 12), months % 12];
  if (russian) {
    const parts = [...(years ? [plenty(years, 'год', 'года', 'лет')] : []), ...(rest ? [plenty(rest, 'месяц', 'месяца', 'месяцев')] : [])];
    const head = ru.declines(name) ? `Наше первое сообщение с ${ru.personRu(name, 2)} здесь` : `${name}: первое сообщение здесь`;
    return { text: `${head} от ${ru.date(firstDay)}, это ${parts.join(' и ')} назад.`, records: [person.entry] };
  }
  const parts = [...(years ? [count(years, 'year')] : []), ...(rest ? [count(rest, 'month')] : [])];
  return { text: `The first message between ${name} and me here is from ${firstDay}, ${parts.join(' and ')} ago.`, records: [person.entry] };
};

const OFTEN = '\\b(?:often|regularly|still)\\b|\\ba\\s+lot\\b|\\bhow\\s+much\\b';
const OFTEN_RU = `${RB}(?:часто|много)(?!${L})`;
const WHETHER = /^[^\p{L}\p{N}_]*(?:and\s+|so\s+)?(?:did|have|had|has)(?![\p{L}\p{N}_])/u;
const NOT_WHETHER_RU = `${RB}(?:что|чем|чём|кто|кого|когда|где|почему|зачем|сколько|как${L}*)(?!${L})`;
const ONE_DAY = new RegExp(
  `${RB}(?:yesterday|today|tonight|week|weekend|morning|evening|night|(?:mon|tues|wednes|thurs|fri|satur|sun)day|вчера|сегодня|недел${L}*|утром|вечером|ночью` +
    `|понедельник|вторник|сред[уы]|четверг|пятниц${L}|суббот${L}|воскресенье)(?!${L})` +
    `|${RB}(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\s+[0-9]{1,2}(?![0-9])|(?<![0-9])[0-9]{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?` +
    '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|январ|феврал|март|апрел|ма[йя]|июн|июл|август|сентябр|октябр|ноябр|декабр)',
  'u',
);

/** ", about 9 a month", or a day when it is a lot, in whole numbers; "" when it is less than one or two a month, or for one
 * month (answers.py: rate). */
function rate(n: number, months: number, russian: boolean): string {
  if (months < 2) return '';
  const monthly = Math.floor((2 * n + months) / (2 * months));
  const daily_ = Math.floor((24 * n + 365 * months) / (730 * months));
  if (n >= 45 * months) return russian ? `, примерно ${ru.thousandsRu(daily_)} в день` : `, about ${thousands(daily_)} a day`;
  if (2 * n >= 3 * months) return russian ? `, примерно ${monthly} в месяц` : `, about ${monthly} a month`;
  return '';
}

/** "Did I talk to Leo in 2022?": yes and how much, or that there is nothing. "How often do I write to Mom?": how many
 * messages in a time, or in the last 12 months my chats have, and about how many a month (answers.py: talked_in). A question
 * about one day is not for this: the monthly lines don't know days. */
const talkedIn: Shape = (found, reading) => {
  const asked = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  const { today: now } = reading;
  if (reading.people.length !== 1 || reading.vague || reading.times.length > 1 || ONE_DAY.test(asked) || !talkedOnly(reading)) return null;
  const often = has(OFTEN, asked) || hasR(OFTEN_RU, asked);
  if (!often && (russian ? hasR(NOT_WHETHER_RU, asked) : !WHETHER.test(asked))) return null;
  const [name] = reading.people;
  const person = people(found).find((one) => one.name === name);
  const months = byMonth(found, name);
  const span = kindSpan(found, 'messages');
  if (!person || person.last === null || !months?.size || !span) return null;
  const whole = has('\\bdid\\b', asked) || hasR(`${RB}(?:общал|писал|переписывал|говорил|разговаривал)`, asked); // "how often did I talk to": all of it
  // Phone-only: someone I said has died, asked about as if today, or about a time after them; and a copy of this chat that
  // ends before the others
  const gone = reading.gone?.(name);
  if (gone && (reading.times.length ? reading.times[0][1] > person.last : often && !whole)) {
    const day = (PERSON.exec(person.entry.text) as RegExpExecArray)[3];
    return { text: russian ? `${noMoreRu(name)} Наше последнее сообщение было ${ru.date(day)}.` : `${gone} Our last message was on ${day}.`, records: [person.entry] };
  }
  const last = reading.cut?.(name) ? person.last : span[1];
  let time: [number, number];
  let then: string;
  if (reading.times.length) {
    const [label, from, until] = reading.times[0];
    if (last < span[1] && from > last) return { text: russian ? ownCopyRu(name, last) : ownCopy(name, last), records: [person.entry] };
    if (until < span[0] || from > span[1]) {
      // my chats don't reach it
      const [english, russianSaid] = COVERAGE.get('messages') as [string, string];
      const text = russian
        ? fill(russianSaid, { first: `${ru.OF_MONTHS[span[0] % 12]} ${Math.floor(span[0] / 12)}`, last: `${ru.MONTHS[span[1] % 12]} ${Math.floor(span[1] / 12)} года`, time: ru.forTime(from, until) })
        : fill(english, { first: monthSaid(span[0]), last: monthSaid(span[1]), time: forTime(label) });
      return { text, records: [person.entry] };
    }
    time = [from, until];
    then = russian ? ru.during(from, until) : during(label);
  } else if ((often && whole) || (!often && (has('\\bever\\b', asked) || hasR(`${RB}(?:когда-нибудь|когда-либо)(?!${L})`, asked)))) {
    time = [person.first, person.last];
    then = russian ? ru.during(time[0], time[1]) : `from ${monthSaid(time[0])} to ${monthSaid(time[1])}`;
  } else if (often) {
    const end = last < now - 1 ? last : now; // the last ones my chats have
    time = [end - 11, end];
    if (end === now) then = russian ? 'за последние 12 месяцев' : 'in the last 12 months';
    else then = russian ? ru.during(end - 11, end) : `from ${monthSaid(end - 11)} to ${monthSaid(end)}`;
  } else return null;
  const within = [...months].filter(([month]) => time[0] <= month && month <= time[1]).map(([, each]) => each);
  let low = within.reduce((sum, each) => sum + each[0], 0);
  let high = within.reduce((sum, each) => sum + each[1], 0);
  if (time[0] === person.first && time[1] === person.last) low = high = person.messages; // all of it: their own line has the number
  if (!high) return noneWith(found, name, [['', ...time]], [then], russian);
  if (!low) return null; // a month names only the people I wrote with most
  const records = within.filter((each) => each[0]).map((each) => each[2]);
  const begin = Math.max(time[0], person.first);
  const end = Math.min(time[1], last, now);
  const each = often && low === high && (begin === time[0] || !reading.times.length) ? rate(low, end - begin + 1, russian) : '';
  if (often && !reading.times.length && begin > time[0]) then = russian ? `с ${ru.OF_MONTHS[begin % 12]} ${Math.floor(begin / 12)} года` : `since ${monthSaid(begin)}`; // we began to write within those months
  const ends = last < span[1] && last < Math.min(time[1], now) + (reading.times.length ? 0 : 1) ? ` ${russian ? ownCopyRu(name, last) : ownCopy(name, last)}` : '';
  if (russian) {
    const said = weRu(name, (we) => `${we} написали друг другу ${boundedRu(low, high)} ${then}${each}${sides(reading)}.`);
    return { text: `${often ? said : ru.declines(name) ? `Да, м${said.slice(1)}` : `Да. ${said}`}${ends}`, records };
  }
  const said = `${name} and I wrote ${bounded(low, high)} ${then}${each}${sides(reading)}.${ends}`;
  return { text: often ? said : `Yes, ${said}`, records };
};

/** No messages with someone in the times a question names: said, with our last one before them or our first one after
 * (answers.py: none_with). */
function noneWith(found: Entry[], name: string, times: Time[], labels: string[], russian: boolean): Summary {
  const person = people(found).find((one) => one.name === name) as Person;
  const [, , firstDay, lastDay] = PERSON.exec(person.entry.text) as RegExpExecArray;
  const before = person.last !== null && person.last < Math.min(...times.map(([, first]) => first));
  const after = person.first > Math.max(...times.map(([, , last]) => last));
  if (russian) {
    const then = labels.length > 1 ? `нет ни ${labels.join(', ни ')}` : `${labels[0]} нет`;
    const said = ru.declines(name) ? `Сообщений с ${ru.personRu(name, 2)} ${then}.` : `${name}: сообщений ${then}.`;
    return { text: `${said}${before ? ` Последнее здесь от ${ru.date(lastDay)}.` : after ? ` Первое здесь от ${ru.date(firstDay)}.` : ''}`, records: [person.entry] };
  }
  const tail = before ? ` Our last one here is from ${lastDay}.` : after ? ` Our first one here is from ${firstDay}.` : '';
  return { text: `No messages with ${name} ${labels.join(', and none ')}.${tail}`, records: [person.entry] };
}

/** "94 messages", or "at least 94 messages" (for the smaller of two, "at most") when the months don't say it all; without
 * the noun when it was just said (answers.py: bounded). */
function bounded(low: number, high: number, most = true, noun = true): string {
  if (!high) return 'none';
  const n = most || low === high ? low : high;
  const said = noun ? count(n, 'message') : thousands(n);
  return low === high ? said : `at ${most ? 'least' : 'most'} ${said}`;
}
function boundedRu(low: number, high: number, most = true, noun = true): string {
  if (!high) return 'ни одного';
  const n = most || low === high ? low : high;
  if (low === high) return noun ? plenty(n, 'сообщение', 'сообщения', 'сообщений') : ru.thousandsRu(n);
  return `не ${most ? 'меньше' : 'больше'} ${noun ? plenty(n, 'сообщения', 'сообщений', 'сообщений') : ru.thousandsRu(n)}`;
}

/** "Did I talk to Anna more in 2024 or 2025?", "Do I write to Mom less than last year?", "Do I talk to Leo less?": how much
 * one person and I wrote in two times (answers.py: compare_person). With no time in the question, the last 12 months beside
 * the 12 before. */
const comparePerson: Shape = (found, reading) => {
  const { text, today } = reading;
  const russian = Boolean(reading.russian);
  if (reading.people.length !== 1 || reading.vague || !talkedOnly(reading)) return null;
  const [name] = reading.people;
  const span = kindSpan(found, 'messages');
  if (!span) return null;
  // Phone-only: my copy of this one chat ends before the others
  const last = (reading.cut?.(name) && people(found).find((one) => one.name === name)?.last) || span[1];
  // Phone-only: someone I said has died. That we write less now is no news, and nothing to tell me; two times in the past
  // are what we had
  const gone = reading.times.length < 2 ? reading.gone?.(name) : null;
  let times: [Time, Time] | null;
  let labels: string[];
  if (reading.times.length) {
    times = comparing(reading) || CHANGED.test(text) ? twoTimes(reading) : null;
    if (!times) return null;
    labels = times.map(([label, from, until]) => (russian ? ru.during(from, until) : during(label)));
  } else if ((russian ? hasR(MORE_OR_LESS_RU, text) : has(MORE_OR_LESS, text)) || CHANGED.test(text)) {
    const end = last < today - 1 ? last : today; // the last ones my chats have
    times = [['', end - 23, end - 12], ['', end - 11, end]];
    labels = russian ? ['за 12 месяцев до этого', 'за последние 12 месяцев'] : ['in the 12 months before', 'in the last 12 months'];
    if (end !== today) labels = russian ? ['за 12 месяцев до этого', ru.during(end - 11, end)] : ['in the 12 months before that', `from ${monthSaid(end - 11)} to ${monthSaid(end)}`];
  } else return null;
  const person = people(found).find((one) => one.name === name);
  if (gone && person) {
    const day = (PERSON.exec(person.entry.text) as RegExpExecArray)[3];
    return { text: russian ? `${noMoreRu(name)} Наше последнее сообщение было ${ru.date(day)}.` : `${gone} Our last message was on ${day}.`, records: [person.entry] };
  }
  const months = byMonth(found, name);
  if (!months) return null;
  const within = times.map(([, from, until]) => [...months].filter(([month]) => from <= month && month <= until).map(([, each]) => each));
  const low = within.map((one) => one.reduce((sum, each) => sum + each[0], 0));
  const high = within.map((one) => one.reduce((sum, each) => sum + each[1], 0));
  if (!high[0] && !high[1]) return reading.times.length ? noneWith(found, name, times, labels, russian) : null;
  const records = within.flat().filter((each) => each[0]).map((each) => each[2]);
  const outOf = last < span[1] && times[1][1] > last ? [1, russian ? ownCopyRu(name, last) : ownCopy(name, last)] as [number, string] : beyond(found, 'messages', times, russian);
  if (outOf) {
    // my chats don't reach one of the two times
    const n = 1 - outOf[0];
    return { text: russian ? `${outOf[1]} ${weRu(name, (we) => `${labels[n]} ${we} написали друг другу ${boundedRu(low[n], high[n])}.`)}` : `${outOf[1]} ${capital(labels[n])} ${name} and I wrote ${bounded(low[n], high[n])} to each other.`, records };
  }
  const ends = last < span[1] && (!reading.times.length || last < Math.min(times[1][2], today) - 1) ? ` ${russian ? ownCopyRu(name, last) : ownCopy(name, last)}` : cutShort(found, 'messages', times[1], reading);
  const ongoing = times.map((time) => reading.times.length > 0 && time[2] >= today && !reading.gone?.(name)); // never "so far" of someone who has died
  if (low[0] === high[0] && low[1] === high[1] && low[0] === low[1]) {
    if (russian) return { text: `${weRu(name, (we) => `${we} писали друг другу поровну ${labels[0]} и ${labels[1]}: по ${plenty(low[0], 'сообщению', 'сообщения', 'сообщений')}.`)}${ends}`, records };
    return { text: `As many messages with ${name} ${labels[0]} as ${labels[1]}: ${thousands(low[0])} each.${ends}`, records };
  }
  const most = low[0] > high[1] ? 0 : low[1] > high[0] ? 1 : null;
  if (most === null) {
    // a month names only the people I wrote with most, so neither number is sure
    const [a, b] = reading.times.length === 2 ? [0, 1] : [1, 0]; // "do I talk to Leo less" is about now
    if (russian) return { text: `${weRu(name, (we) => `${labels[a]} ${we} написали друг другу ${boundedRu(low[a], high[a])}, ${labels[b]} ${boundedRu(low[b], high[b], true, false)}.`)}${ends}`, records };
    return { text: `${capital(labels[a])} ${name} and I wrote ${bounded(low[a], high[a])} to each other, and ${labels[b]} ${bounded(low[b], high[b], true, false)}.${ends}`, records };
  }
  const lead = reading.times.length === 2 ? most : 1; // "do I talk to Leo less" is about now
  const other = 1 - lead;
  const more = lead === most;
  if (russian) {
    const first = `${ongoing[lead] ? (more ? 'уже ' : 'пока ') : ''}${boundedRu(low[lead], high[lead], more)}`;
    const second = `${ongoing[other] ? 'пока ' : ''}${boundedRu(low[other], high[other], !more, !high[lead])}`;
    return { text: `${weRu(name, (we) => `${we} ${more ? 'больше' : 'меньше'} писали друг другу ${labels[lead]}: ${first}, а ${labels[other]} ${second}.`)}${ends}`, records };
  }
  const first = `${bounded(low[lead], high[lead], more)}${ongoing[lead] ? ' so far' : ''}`;
  const second = bounded(low[other], high[other], !more, !high[lead]);
  return { text: `${name} and I wrote ${more ? 'more' : 'less'} ${labels[lead]}: ${first}, against ${second} ${labels[other]}${ongoing[other] ? ' so far' : ''}.${ends}`, records };
};

/** Phone-only: where my copy of one chat ends, while the others go on. */
const ownCopy = (name: string, last: number) => `My copy of the chat with ${name} ends in ${monthSaid(last)}.`;
const ownCopyRu = (name: string, last: number) => `Моя копия чата${ru.declines(name) ? ` с ${ru.personRu(name, 2)}` : `, где ${name},`} заканчивается ${ru.during(last, last)}.`;

/** "Did I talk to Anna or Leo more?": which of two people I wrote with more, overall or in one time (answers.py: two_people). */
const twoPeople: Shape = (found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  if (reading.people.length !== 2 || !talkedOnly(reading)) return null;
  if (!(russian ? hasR(`${RB}(?:больше|меньше|чаще|реже)(?!${L})`, text) : has('\\b(?:more|less|most|least)\\b', text))) return null;
  const time = inTime(reading, found);
  if (time === false) return null;
  const counted = countsOfPeople(found, time);
  if (!counted || reading.people.some((name) => !counted.low.has(name))) return null;
  const low = (name: string) => counted.low.get(name) as number;
  const high = (name: string) => counted.high.get(name) as number;
  const [more, less] = [...reading.people].sort((a, b) => low(b) - low(a) || (a < b ? -1 : a > b ? 1 : 0));
  const even = low(more) === high(more) && low(more) === low(less) && low(less) === high(less);
  if (!low(more) || (low(more) <= high(less) && !even)) return null;
  const records = counted.backing([more, less]).filter((entry) => !time || (items(entry.text) as [string, number][]).some(([said]) => said === more || said === less));
  if (russian) {
    const both = ru.declines(more) && ru.declines(less);
    const said = even
      ? `${both ? `с ${ru.personRu(more, 2)} и с ${ru.personRu(less, 2)}` : `${more} и ${less}`} поровну: по ${plenty(low(more), 'сообщению', 'сообщения', 'сообщений')}`
      : both
        ? `больше сообщений с ${ru.personRu(more, 2)}: ${ru.thousandsRu(low(more))}, а с ${ru.personRu(less, 2)} ${ru.thousandsRu(high(less))}`
        : `больше сообщений там, где ${more}: ${ru.thousandsRu(low(more))}, а ${less}: ${ru.thousandsRu(high(less))}`;
    return { text: `${opening(time, said)}.`, records };
  }
  const then = time ? `${capital(during(time[0]))} ` : '';
  if (even) return { text: `${time ? `${then}as` : 'As'} many messages with ${more} as with ${less}: ${thousands(low(more))} each.`, records };
  const other = high(less) ? `${low(less) === high(less) ? '' : 'at most '}${thousands(high(less))}` : 'none';
  return { text: `${then}I wrote more with ${more}: ${low(more) === high(more) ? '' : 'at least '}${count(low(more), 'message')}, against ${other} with ${less}.`, records };
};

const ENOUGH: Record<string, number> = { sleep: 60, steps: 60, mood: 30 }; // nights or days of a year that make it one to hold against others
const YEAR_ASKED = '\\b(?:which|what)\\s+year\\b|\\b(?:best|happiest|worst|hardest|saddest|lowest|toughest)\\s+year\\b';
const YEAR_ASKED_RU = `${RB}как${L}*\\s+год|${RB}(?:лучш|худш|счастлив|тяжел|трудн|грустн)${L}*\\s+(?:${L}+\\s+)?год`;
const WHEN_ASKED = /(?<![\p{L}\p{N}_])(?:when|which\s+month|what\s+month|когда|в\s+каком\s+месяце)(?![\p{L}\p{N}_])/u;
const RANKED = '\\b(?:most|more|best|better|longest|happiest|least|less|fewest|worst|shortest|saddest|hardest|lowest|toughest|unhappiest)\\b';
const RANKED_RU = `${RB}(?:больше|чаще|лучш|сам|меньше|реже|худш|хуже|счастлив|тяжел|трудн|грустн)`;
const RANKED_LOW =
  /(?<![\p{L}\p{N}_])(?:(?:least|less|fewest|worst|shortest|saddest|hardest|lowest|toughest|unhappiest)(?![\p{L}\p{N}_])|меньше|реже|худш|хуже|тяжел|трудн|грустн|несчаст)/u;

/** "Which year did I sleep the most?", "What was my happiest year?", "Which year did I talk to Anna most?": the years side by
 * side, for sleep, steps, mood or one person, and for "when did I talk to Anna most" the months (answers.py: best_year).
 * Null with fewer than two years to hold against each other. */
const bestYear: Shape = (found, reading) => {
  const asked = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  const byYear = russian ? hasR(YEAR_ASKED_RU, asked) : has(YEAR_ASKED, asked);
  if (!byYear && !(reading.people.length && WHEN_ASKED.test(asked))) return null;
  if (!(russian ? hasR(RANKED_RU, asked) : has(RANKED, asked)) || reading.times.length || reading.vague || reading.people.length > 1) return null;
  const least = RANKED_LOW.test(asked);
  let said: string;
  let rest: string[];
  let records: Entry[];
  if (reading.people.length) {
    const [name] = reading.people;
    const months = least || !talkedOnly(reading) ? null : byMonth(found, name);
    if (!months) return null;
    const [low, high, lines] = [new Map<number, number>(), new Map<number, number>(), new Map<number, Entry[]>()];
    for (const [month, [atLeast, atMost, entry]] of months) {
      const time = byYear ? Math.floor(month / 12) : month;
      low.set(time, (low.get(time) ?? 0) + atLeast);
      high.set(time, (high.get(time) ?? 0) + atMost);
      lines.set(time, [...(lines.get(time) ?? []), ...(atLeast ? [entry] : [])]);
    }
    const lowOf = (time: number) => low.get(time) as number;
    const highOf = (time: number) => high.get(time) as number;
    const order = [...low.keys()].sort((a, b) => lowOf(b) - lowOf(a) || a - b);
    const top = order.length ? lowOf(order[0]) : 0;
    const tied = top ? order.filter((time) => lowOf(time) === top) : [];
    if (tied.length > 1 && tied.every((time) => highOf(time) === top) && order.every((time) => tied.includes(time) || highOf(time) < top)) {
      const backing = [...tied].sort((a, b) => b - a).flatMap((time) => lines.get(time) as Entry[]);
      if (tied.length > 4) {
        const latest = Math.max(...tied);
        if (russian) {
          const each = byYear ? plenty(tied.length, 'год', 'года', 'лет') : plenty(tied.length, 'месяц', 'месяца', 'месяцев');
          return { text: `${weRu(name, (we) => `больше всего ${we} писали друг другу по ${plenty(top, 'сообщению', 'сообщения', 'сообщений')}, и так было ${each}.`)} Последний раз ${byYear ? `в ${latest} году` : ru.during(latest, latest)}.`, records: backing };
        }
        return { text: `${name} and I wrote most in ${count(tied.length, byYear ? 'year' : 'month')}, ${count(top, 'message')} each. The latest was ${byYear ? latest : monthSaid(latest)}.`, records: backing };
      }
      if (russian) {
        const then = byYear ? `в ${ru.inWords(tied.map(String))} годах` : ru.inWords(tied.map((time) => ru.during(time, time)));
        return { text: weRu(name, (we) => `больше всего ${we} писали друг другу ${then}: по ${plenty(top, 'сообщению', 'сообщения', 'сообщений')}.`), records: backing };
      }
      return { text: `${name} and I wrote most in ${joined(tied.map((time) => (byYear ? String(time) : monthSaid(time))))}: ${count(top, 'message')} each.`, records: backing };
    }
    const text = (time: number) => String(time);
    const chosen = sure(order.map(text), new Map([...low].map(([time, n]) => [text(time), n])), new Map([...high].map(([time, n]) => [text(time), n]))).map(Number).filter((time) => lowOf(time));
    if (!chosen.length) return null;
    if (russian) {
      const then = byYear ? `в ${chosen[0]} году` : ru.during(chosen[0], chosen[0]);
      said = weRu(name, (we) => `больше всего ${we} писали друг другу ${then}: ${plenty(lowOf(chosen[0]), 'сообщение', 'сообщения', 'сообщений')}.`);
      rest = chosen.slice(1).map((time) => `${byYear ? time : ru.monthLabel(time)} (${ru.thousandsRu(lowOf(time))})`);
    } else {
      said = `${name} and I wrote most in ${byYear ? chosen[0] : monthSaid(chosen[0])}: ${count(lowOf(chosen[0]), 'message')}.`;
      rest = chosen.slice(1).map((time) => `${byYear ? time : monthSaid(time)} (${thousands(lowOf(time))})`);
    }
    records = lines.get(chosen[0]) as Entry[];
  } else {
    let kind = oneKind(reading);
    const left = russian
      ? leftoverRu(reading, ['актив', 'сам', ...GOOD_RU, 'лучш', 'худш', 'грустн', 'несчаст'])
      : leftover(reading, [...GOOD, 'happiest', 'saddest', 'hardest', 'toughest', 'lowest', 'unhappiest', 'less']);
    if (left.length) return null;
    if (kind === null && !reading.kinds.length) kind = 'mood'; // "what was my best year"
    if (kind === null) return null;
    const values = new Map<string, number>();
    const by = new Map<string, Entry[]>();
    const marked = new Map<string, [good: number, days: number]>();
    if (kind === 'mood') {
      const years = new Map<string, MoodMonth[]>();
      for (const each of moodMonths(found) ?? []) years.set(each[0].day.slice(0, 4), [...(years.get(each[0].day.slice(0, 4)) ?? []), each]);
      for (const [year, mine] of years) {
        const every = together(mine.map(([, moods]) => moods));
        if (every.good === null || every.days < ENOUGH[kind]) continue;
        marked.set(year, [every.good, every.days]);
        values.set(year, every.good / every.days);
        by.set(year, mine.map(([entry]) => entry));
      }
    } else {
      const years = new Map<string, Daily[]>();
      for (const each of daily(found, kind) ?? []) years.set(each[0].day.slice(0, 4), [...(years.get(each[0].day.slice(0, 4)) ?? []), each]);
      for (const [year, mine] of years) {
        if (mine.reduce((sum, [, , weight]) => sum + weight, 0) < ENOUGH[kind]) continue;
        values.set(year, perDay(mine));
        by.set(year, mine.map(([entry]) => entry));
      }
    }
    if (values.size < 2) return null;
    const value = (year: string) => values.get(year) as number;
    const order = [...values.keys()].sort((a, b) => (least ? value(a) - value(b) : value(b) - value(a)) || (a < b ? -1 : a > b ? 1 : 0)).slice(0, 3);
    const top = order[0];
    const near = order.slice(1).filter((year) => Math.abs(value(year) - value(top)) < (kind === 'sleep' || kind === 'steps' ? NEAR[kind] : SAME_SHARE)); // they barely differ
    records = by.get(top) as Entry[];
    let each: (year: string) => string;
    if (kind === 'mood') {
      const [good, days] = marked.get(top) as [number, number];
      said = russian
        ? `По дневнику настроения ${least ? 'самый тяжёлый' : 'лучший'} год ${top}: «хорошо» или лучше было ${good} из ${days} отмеченных ${ru.plural(days, 'дня', 'дней', 'дней')}`
        : `By my mood diary my ${least ? 'lowest' : 'best'} year was ${top}: ${good} of the ${days} days I marked were good or better`;
      each = (year) => `${year} (${(marked.get(year) as [number, number]).join(russian ? ' из ' : ' of ')})`;
    } else {
      const [verb, unit] = kind === 'sleep' ? ['slept', 'a night'] : ['walked', 'steps a day'];
      const [noun, unitRu] = kind === 'sleep' ? ['сна', 'за ночь'] : ['шагов', 'в день'];
      said = russian
        ? `${least ? 'Меньше' : 'Больше'} всего ${noun} в ${top} году: в среднем ${amount(kind, value(top), true)} ${unitRu}`
        : `I ${verb} the ${least ? 'least' : 'most'} in ${top}: ${amount(kind, value(top))} ${unit} on average`;
      each = (year) => `${year} (${amount(kind as string, value(year), russian)})`;
    }
    if (near.length) said += russian ? `, и почти столько же в ${ru.inWords(near.map(each))}` : `, and nearly the same in ${joined(near.map(each))}`;
    said += '.';
    rest = order.slice(1).filter((year) => !near.includes(year)).map(each);
  }
  if (rest.length) said += russian ? ` Дальше ${ru.inWords(rest)}.` : ` Then ${joined(rest)}.`;
  return { text: said, records };
};

// ---------- a place: how many times, how many days, when ----------

const PLACE_TALK = ['trip', 'trips', 'visit', 'visited', 'days', 'day', 'go', 'went', 'been', 'stay', 'stayed', 'spend', 'spent', 'there', 'travel',
  'traveled', 'fly', 'flew', 'long'];
const PLACE_TALK_RU = ['стран', 'поездк', 'поездок', 'путешеств', 'отпуск', 'ездил', 'съездил', 'посетил', 'побывал', 'был', 'летал', 'отдыхал', 'дн',
  'день', 'раз', 'провел', 'провёл', 'долг'];

const YEAR_TALK = new Set(['what', 'which', 'year', 'years', 'month', 'months', 'date', 'dates', 'каком', 'какие', 'каких', 'году', 'годы', 'годах', 'месяце']);

/** "to" a place in Russian (answers.py: place_to): "Lisbon" → "в Лиссабон", "Japan" → "в Японию", "Tokyo" → "в Токио". */
export function placeTo(name: string): string {
  const said = ru.placeRu(name);
  const at = /^(?:во|на)(?= )/u.exec(ru.placeIn(name) ?? '')?.[0] ?? 'в'; // «на Бали», «во Францию»
  if (!ru.isCyrillic(said) || said === said.toUpperCase()) return `${at} ${said}`;
  const each = (word: string) => /^(?:Папуа|Самоа|Никарагуа|Антигуа|Тонга)$/u.test(word) ? word : word.endsWith('ая') ? `${word.slice(0, -2)}ую` : word.endsWith('а') ? `${word.slice(0, -1)}у` : word.endsWith('я') ? `${word.slice(0, -1)}ю` : word;
  const dash = said.includes(' ') ? 0 : said.lastIndexOf('-') + 1; // of «Коста-Рика» only the end changes
  return `${at} ${said.slice(0, dash)}${said.slice(dash).split(' ').map(each).join(' ')}`;
}

/** "once", "twice", "3 times". */
const timesSaid = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${thousands(n)} times`);

/** My trips to one place: how many times I went, how many days I was there, and when (answers.py: at_place). */
const atPlace: Shape = (found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  if (reading.people.length || reading.vague) return null;
  const days = russian ? hasR(`${RB}(?:сколько\\s+(?:${L}+\\s+)?дн|как\\s+долго)`, text) : has('\\bhow\\s+many\\s+days\\b|\\bhow\\s+long\\b', text);
  const counting = !days && (russian ? hasR(`${RB}сколько`, text) : has('\\bhow\\s+many\\b', text));
  // "what year were we in Lisbon" asks when, in other words; its "year" is no part of the place
  const whichYear = !days && !counting && (russian
    ? hasR(`${RB}(?:каком\\s+(?:году|месяце)|какие\\s+годы|каких\\s+годах)`, text)
    : has('\\b(?:what|which)\\s+(?:years?|months?|dates?)\\b', text));
  const askedWhen = whichYear || (russian ? hasR(`${RB}когда`, text) : has('\\bwhen\\b', text));
  const rest = (russian ? leftoverRu(reading, PLACE_TALK_RU) : leftover(reading, PLACE_TALK)).filter((word) => !whichYear || !YEAR_TALK.has(word));
  if (!(days || counting || askedWhen) || !rest.length || reading.kinds.some((kind) => kind !== 'trip')) return null;
  if (counting && !reading.kinds.includes('trip') && !has('\\b(?:trips?|visit\\w*)\\b', text)) return null;
  if (has('\\b(?:first|last|latest|longest|shortest)\\b', text) || hasR(`${RB}(?:перв|впервые|последн|длинн|коротк)`, text)) return null; // tripShape says those
  if (reading.times.length > 1) return null;
  const time = reading.times.length === 1 ? reading.times[0] : null;
  const to = tripsTo(trips(found).filter((trip) => !time || inside(trip.entry, time[1], time[2])), rest);
  if (!to) return null;
  const { every, named } = to;
  const label = joined(named);
  const records = every.map((trip) => trip.entry);
  const months = every.map((trip) => monthsOf(trip.entry.day)[0]);
  if (russian) {
    const whereIn = ru.inWords(named.map((name) => ru.placeIn(name) ?? `в ${ru.placeRu(name)}`));
    const whereTo = ru.inWords(named.map(placeTo));
    const spans = ru.inWords(every.map((trip) => ru.date(trip.span)));
    if (days) {
      const all = every.reduce((sum, trip) => sum + trip.days, 0);
      const verb = past(reading, 'я провела', 'я провёл');
      let head = verb ? `${capital(whereIn)} ${verb} ${plenty(all, 'день', 'дня', 'дней')}` : `${capital(whereIn)} у меня ${plenty(all, 'день', 'дня', 'дней')}`;
      if (every.length > 1) head += ` за ${plenty(every.length, 'поездку', 'поездки', 'поездок')}`;
      return { text: `${head}: ${spans}.`, records };
    }
    if (counting) {
      const verb = past(reading, 'я ездила', 'я ездил');
      const when_ = ru.inWords(months.map((month) => ru.during(month, month)));
      if (verb) return { text: `${capital(verb)} ${whereTo} ${plenty(every.length, 'раз', 'раза', 'раз')}: ${when_}.`, records };
      return { text: `Поездок ${whereTo} у меня ${every.length}: ${when_}.`, records };
    }
    const verb = past(reading, 'я была', 'я был');
    if (every.length === 1) return { text: verb ? `${capital(verb)} ${whereIn} ${spans}.` : `Поездка ${whereTo}: ${spans}.`, records };
    return { text: verb ? `${capital(verb)} ${whereIn} ${plenty(every.length, 'раз', 'раза', 'раз')}: ${spans}.` : `Поездки ${whereTo}: ${spans}.`, records };
  }
  if (days) {
    const all = every.reduce((sum, trip) => sum + trip.days, 0);
    let said = `I was in ${label} for ${count(all, 'day')}`;
    if (every.length > 1) said += ` on ${count(every.length, 'trip')}`;
    return { text: `${said}: ${joined(every.map((trip) => trip.dates))}.`, records };
  }
  if (counting) return { text: `I went to ${label} ${timesSaid(every.length)}: ${joined(months.map(monthOf))}.`, records };
  if (every.length === 1) return { text: `I was in ${label} from ${every[0].dates}.`, records };
  return { text: `I was in ${label} ${timesSaid(every.length)}: ${joined(every.map((trip) => trip.dates))}.`, records };
};

/** Where I was in a time ("where was I in summer 2021", "где я была летом 2021"; answers.py: where_trips): my trips
 * then, or my home when I took none. */
const whereTrips: Shape = (found, reading) => {
  const text = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  if (russian ? !hasR(`${RB}(?:где|куда)(?!${L})`, text) : !has('\\bwhere\\b', text)) return null;
  if (!reading.kinds.includes('trip') || reading.kinds.some((kind) => kind !== 'trip') || reading.people.length || reading.times.length !== 1) return null;
  if ((russian ? leftoverRu(reading, PLACE_TALK_RU) : leftover(reading, PLACE_TALK)).length) return null;
  const time = inTime(reading, found);
  if (!time) return null;
  const every = trips(found).filter((trip) => overlaps(trip.entry, time[1], time[2]) || overlaps({ ...trip.entry, day: lastDay(trip) }, time[1], time[2]));
  if (every.length) {
    const records = every.map((trip) => trip.entry);
    if (russian) {
      const one = every.length === 1;
      return { text: opening(time, `у меня ${one ? 'была поездка' : 'были поездки'}: ${every.map(tripSaidRu).join('; ')}.`), records };
    }
    return { text: `${capital(during(time[0]))} I went ${joined(every.map(tripSaid))}.`, records };
  }
  const homes: [string, Entry][] = [];
  for (const entry of found) {
    const said = entry.kind === 'home' ? HOME.exec(entry.text) : null;
    if (said && (monthFrom(said[2]) as number) <= time[2] && (monthFrom(said[3]) as number) >= time[1]) homes.push([said[1], entry]);
  }
  if (!homes.length) return null;
  // with no photo and no place from then, nothing says that I didn't travel
  if (!found.some((entry) => ['photos', 'location history'].includes(entry.kind) && monthsOf(entry.day)[0] >= time[1] && monthsOf(entry.day)[0] <= time[2])) {
    const all = [...new Set(homes.map(([place]) => place))];
    return { text: russian ? opening(time, `здесь нет ничего о том, где я была или был. Дом: ${all.map(ru.placeRu).join(', ')}.`) : `Nothing here says where I was ${during(time[0])}. Home was ${joined(all)}.`, records: homes.map(([, entry]) => entry) };
  }
  if (russian) {
    const where = ru.inWords(homes.map(([place]) => ru.placeIn(place) ?? `в ${place}`));
    return { text: opening(time, `поездок не было, мой дом был ${where}.`), records: homes.map(([, entry]) => entry) };
  }
  return { text: `${capital(during(time[0]))} I took no trips; home was ${joined(homes.map(([place]) => place))}.`, records: homes.map(([, entry]) => entry) };
};

// ---------- how many people ----------

/** How many people I wrote with, overall or in a time, and the three I wrote with most (answers.py: how_many_people). "Who
 * did I talk to in 2021?" asks for all of them, and gets the same answer; for the most, the last or the first of them it
 * is another question. Group chats aren't people. */
const howManyPeople: Shape = (found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  const asks = russian
    ? hasR(`${RB}(?:сколько|скольк)`, text) && hasR(`${RB}(?:люд|человек|друз|контакт)`, text)
    : has('\\bhow\\s+many\\b|\\bnumber\\s+of\\b', text) && has('\\b(?:people|persons?|friends|contacts)\\b', text);
  const everyone = russian
    ? hasR(`${RB}(?:кем|кому)(?!${L})`, text) && hasR(`${RB}(?:${TALK_RU.join('|')})`, text) &&
      !hasR(`${RB}(?:больше|чаще|меньше|реже|дольше|последн|перв|впервые|давно|перестал|не(?!${L}))`, text)
    : has('\\bwhom?\\s+(?:did|do|have|had|was|were|am)\\s+i\\s+(?:been\\s+)?(?:text|messag|chat|talk|writ|wrote|spoke|speak)', text) &&
      !has('\\b(?:most|least|fewest|first|last|latest|longest|often|more|less|not|never)\\b', text);
  if (!asks && !everyone) return null;
  if (reading.people.length || !onlyKinds(reading, ['person', 'messages']) || reading.vague || reading.times.length > 1) return null;
  const left = russian
    ? leftoverRu(reading, [...TALK_RU, 'друз', 'контакт', 'жизн', 'кем', 'кому'])
    : leftover(reading, ['text', 'texted', 'texting', 'message', 'messages', 'messaged', 'messaging', 'chat', 'chatted', 'chatting', 'talk', 'talked',
      'talking', 'write', 'wrote', 'writing', 'written', 'speak', 'spoke', 'speaking', 'spoken', 'friends', 'contacts', 'life']);
  if (left.length) return null;
  const time = inTime(reading, found);
  if (time === false) return null;
  const counted = countsOfPeople(found, time);
  if (!counted) return null;
  const { low, high, backing } = counted;
  const wrote = [...low.keys()].filter((name) => isPerson(name) && (low.get(name) as number) > 0);
  const unsure = [...low.keys()].some((name) => isPerson(name) && low.get(name) === 0 && (high.get(name) as number) > 0);
  if (!wrote.length) return null;
  const order = [...wrote].sort((a, b) => (low.get(b) as number) - (low.get(a) as number) || (a < b ? -1 : a > b ? 1 : 0));
  const top = order.slice(0, 3);
  const allNamed = order.length <= 3;
  const messages = (name: string) => low.get(name) as number;
  let said: string;
  if (russian) {
    const number = `${unsure ? 'не меньше чем с ' : 'с '}${plenty(wrote.length, 'человеком', 'людьми', 'людьми')}`;
    const verb = past(reading, 'я переписывалась', 'я переписывался');
    const withWhom = top.every(ru.declines);
    said = opening(time, verb ? `${verb} ${number}` : `у меня переписка ${number}`);
    said += allNamed ? ': ' : withWhom ? '. Больше всего с ' : '. Больше всего сообщений: ';
    said += `${ru.inWords(top.map((name, n) => `${ru.personRu(name, withWhom ? 2 : 0)} (${n ? ru.thousandsRu(messages(name)) : plenty(messages(name), 'сообщение', 'сообщения', 'сообщений')})`))}.`;
  } else {
    said = `I wrote with ${unsure ? 'at least ' : ''}${count(wrote.length, 'person', 'people')}`;
    said = time ? `${capital(during(time[0]))} ${said}` : `${said} in my chats`;
    said += allNamed ? ': ' : '. The most were ';
    said += `${joined(top.map((name, n) => `${name} (${n ? thousands(messages(name)) : count(messages(name), 'message')})`))}.`;
  }
  return { text: said, records: backing(order) };
};

// ---------- when, from my own note ----------

/** "When did I meet Leo?": the date of the note that says it, as a sentence (reading.top, the best match ask.ts found,
 * when it is a note of mine; answers.py: when_note). */
/** "When did I move to Lisbon?": the months my homes there begin. */
const whenMoved: Shape = (found, reading) => {
  const { text } = reading;
  const russian = Boolean(reading.russian);
  if (russian ? !hasR(`${RB}когда(?!${L})(?:.*\\s)?(?:переехал[аи]?|переезжал[аи]?|перебрал(?:ась|ся|ись))\\s+(?:обратно\\s+|снова\\s+)?(?:во?|на)(?!${L})`, text)
    : !has('\\bwhen\\b', text) || !has('\\b(?:i|we)\\s+(?:first\\s+)?(?:move|moved)\\s+(?:back\\s+)?to\\b', text)) return null;
  // «когда Гоша переехал в Осло» is his move, and no month of mine
  if (russian && !/(?<!\p{L})(?:я|мы)(?!\p{L})/iu.test(text) && !/когда\s+(?:(?:же|впервые|снова|опять|(?:в\s+)?первый\s+раз|(?:в\s+)?последний\s+раз)\s+)*(?:переехал|переезжал|перебрал)/iu.test(text)) return null;
  const runs = found.filter((entry) => entry.kind === 'home').flatMap((entry) => { const said = HOME.exec(entry.text); return said ? [{ place: said[1], first: monthFrom(said[2]) as number, entry }] : []; }).sort((a, b) => a.first - b.first);
  const asked = ru.plain(text);
  const there = runs.filter(({ place }) => asked.includes(ru.plain(casefold(place))) || (russian && ru.townSpellings(place).some((name) => asked.includes(ru.plain(casefold(placeTo(name)))))));
  if (!there.length) return null;
  const [one] = there;
  if (russian) {
    const [months, begins] = [there.map(({ first }) => ru.inMonth(first)), `Мои данные начинаются ${ru.inMonth(one.first)}, и мой дом уже был ${ru.placeIn(one.place) ?? `в ${one.place}`}.`];
    const verb = past(reading, 'Я переехала', 'Я переехал');
    const moved = (every: string[]) => (verb ? `${verb} ${placeTo(one.place)} ${every[0]}` : `Мой переезд ${placeTo(one.place)}: ${every[0]}`) + (every.length > 1 ? `, и снова ${ru.inWords(every.slice(1))}` : '') + '.';
    if (one !== runs[0]) return { text: moved(months), records: there.map(({ entry }) => entry) };
    return { text: there.length === 1 ? begins : `${begins} И снова ${ru.inWords(months.slice(1))}.`, records: there.map(({ entry }) => entry) };
  }
  if (one === runs[0]) return there.length === 1 ? { text: `My data begins in ${monthSaid(one.first)}, when ${one.place} was already my home.`, records: [one.entry] } : { text: `I moved back to ${one.place} in ${joined(there.slice(1).map(({ first }) => monthSaid(first)))}. It was my home already when my data begins, in ${monthSaid(one.first)}.`, records: there.map(({ entry }) => entry) };
  return { text: `I moved to ${one.place} in ${monthSaid(one.first)}${there.length > 1 ? `, and again in ${joined(there.slice(1).map(({ first }) => monthSaid(first)))}` : ''}.`, records: there.map(({ entry }) => entry) };
};

const whenNote: Shape = (found, reading) => {
  const { text, top } = reading;
  const russian = Boolean(reading.russian);
  if (!top || top.kind !== 'my note' || reading.times.length || reading.vague) return null;
  if (russian ? !hasR(`${RB}когда(?!${L})`, text) : !has('\\bwhen\\b', text)) return null;
  const note = top.text;
  // "When did I move?" is not "Leo moved": a note that starts with somebody's name tells of them
  if ((russian ? hasR(`${RB}я(?!${L})`, text) : has('\\bi\\b', text)) && people(found).some(({ name }) => isPerson(name) && note.startsWith(`${name.split(' ')[0]} `))) return null;
  if (russian) return { text: `${capital(ru.date(when(top.day)))}, из моей заметки: «${note.replace(/\.+$/, '')}».`, records: [top] };
  return { text: `${top.day.length === 10 ? 'On' : 'In'} ${when(top.day)}, my note says: “${/[.!?]$/.test(note) ? note : `${note}.`}”`, records: [top] };
};

// ---------- what a person would answer (round 8): only I can tell, the last time I saw someone, my best friend, my
// work, my best month, a month I felt bad in, this day in other years ----------

/** The questions only I can answer, the app's own question card asks them too (core/questions.ts: FIXED, phone-only):
 * where I was born, where I grew up, my parents. Each with how it's asked, in English and Russian, and how a line in
 * my own words says it: a note ("Born in Brno", "Место рождения: Брно") or, on the phone, my answer to the card
 * ("Where was I born? Brno"). */
const TOLD: { id: string; en: string; ru: string; line: RegExp }[] = [
  {
    id: 'born',
    en: '\\bwhere\\s+(?:was|were)\\s+i\\s+born\\b|\\bwhere\\s+i\\s+was\\s+born\\b|\\bwhere\\s+am\\s+i\\s+from\\b|\\bmy\\s+(?:birth\\s*place|home\\s*town)\\b',
    ru: `${RB}(?:где\\s+я\\s+родил|место\\s+(?:моего\\s+)?рождения|откуда\\s+я(?!${L}))`,
    line: /^(?:Where was I born\? |Born in |I was born in |Место рождения:? |(?:Я )?[Рр]одил(?:ась|ся) (?:в|во) )([^:]+?)\.?(?::.*)?$/u,
  },
  {
    id: 'grew-up',
    en: '\\bwhere\\s+did\\s+i\\s+grow\\s+up\\b|\\bwhere\\s+i\\s+grew\\s+up\\b',
    ru: `${RB}(?:где\\s+я\\s+(?:вырос|росл|рос(?!${L}))|где\\s+прошло\\s+(?:мо[её]\\s+)?детство)`,
    line: /^(?:Where did I grow up\? |Grew up in |I grew up in |Город детства:? |(?:Я )?[Вв]ырос(?:ла)? (?:в|во) )([^:]+?)\.?(?::.*)?$/u,
  },
  {
    id: 'parents',
    en: "\\bwho\\s+(?:are|were)\\s+my\\s+parents\\b|\\bmy\\s+parents['’]?\\s+names?\\b|\\bmy\\s+(?:mom|mother|mum|dad|father)['’]?s\\s+(?:name|first\\s+name|maiden\\s+name)\\b|\\bwhat\\s+(?:is|was)\\s+my\\s+(?:mom|mother|mum|dad|father)\\s+called\\b",
    ru: `${RB}(?:кто\\s+мои\\s+родители|как\\s+зовут\\s+(?:мою\\s+|моего\\s+)?(?:маму|мать|папу|отца)|имена?\\s+(?:моих\\s+)?родителей)`,
    line: /^(?:What do I want to remember about my parents\? |О моих родителях:? )(.+)$/u,
  },
];
/** How each of those is asked, in both languages, for what I typed on the phone (core/known.ts). */
export const TOLD_ASKS = Object.fromEntries(TOLD.map((each) => [each.id, `(?:${each.en})|(?:${each.ru})`])) as Record<string, string>;
const WHERE_RU = /^(?:Я )?(?:родил(?:ась|ся)|вырос(?:ла)?) (?:в|во) /iu;
const TOLD_KINDS = ['my answer', 'my note', 'Keep note', 'diary', 'my line'];

/** "Where was I born?": what I told the app or wrote in a note, else that my data doesn't know, which the phone
 * answers with a field to tell it (`about`, the question card's id). */
const toldOnly: Shape = (found, reading) => {
  const asked = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  const one = TOLD.find((each) => (russian ? hasR(each.ru, asked) : has(each.en, asked)));
  if (!one || reading.people.length > (one.id === 'parents' ? 1 : 0)) return null;
  let told: [Entry, string] | null = null;
  for (const entry of found) {
    if (!TOLD_KINDS.includes(entry.kind)) continue;
    const said = one.line.exec(entry.text);
    if (said && (!told || entry.kind === 'my answer' || entry.day > told[0].day)) told = [entry, said[1].trim()];
  }
  if (!told) {
    const unknown = {
      born: ["My data doesn't say where I was born.", 'В моих данных нет места моего рождения.'],
      'grew-up': ["My data doesn't say where I grew up.", 'В моих данных не сказано, где прошло моё детство.'],
      parents: ["My data doesn't say who my parents are.", 'В моих данных нет имён моих родителей.'],
    }[one.id] as [string, string];
    return { text: unknown[russian ? 1 : 0], records: [], alone: true, about: one.id };
  }
  const [entry, words] = told;
  const year = /^\d{4}$/.test(entry.day) && !words.includes(entry.day) ? entry.day : '';
  const bare = words.replace(/[.!?…]+$/u, '');
  if (WHERE_RU.test(entry.text)) {
    // «Вырос в Саратове» has the place in its case, so my sentence is said whole
    const mine = entry.text.split(': ')[0].replace(/[.!?…]+$/u, '');
    return { text: `${russian ? `Мои слова: «${mine}»` : `In my words: “${mine}”`}${year ? `, ${year}` : ''}.`, records: [entry] };
  }
  if (one.id === 'born') {
    return { text: russian ? `Место рождения: ${bare}${year ? `, ${year}` : ''}.` : `I was born in ${bare}${year ? ` in ${year}` : ''}.`, records: [entry] };
  }
  if (one.id === 'grew-up') return { text: russian ? `Город детства: ${bare}.` : `I grew up in ${bare}.`, records: [entry] };
  return { text: russian ? `О моих родителях, мои слова: «${bare}».` : `About my parents, in my words: “${bare}.”`, records: [entry] };
};

const LIVE_WITH = /(?<![\p{L}\p{N}_])(?:moved\s+in\s+with|live\s+with|living\s+with|съехал\p{L}*|переехал\p{L}*\s+к|живу\s+с|живём\s+с|живем\s+с)(?![\p{L}\p{N}_])/iu;
/** A later line of mine with their name that tells of an end: then I don't live with them any more. */
const ENDED_WITH = /(?<![\p{L}\p{N}_])(?:died|dead|death|passed\s+away|funeral|buried|cremat\p{L}*|broke\s+up|split\s+up|breakup|left\s+me|moved\s+out|divorc\p{L}*|separat\p{L}*|умер\p{L}*|похорон\p{L}*|не\s+стало|погиб\p{L}*|скончал\p{L}*|расстал\p{L}*|разошл\p{L}*|развел\p{L}*|уш(?:ел|ёл|ла)\s+от\s+меня|съехал[аи]?(?!\p{L}))(?![\p{L}\p{N}_])/iu;
const SAW_EN = "\\bwhen\\b.*\\blast\\b.*\\b(?:see|saw|seen|visit|visited)\\b|\\blast\\s+time\\s+i\\s+(?:saw|visited)\\b|\\bwhen\\s+did\\s+i\\s+(?:last\\s+)?(?:see|visit)\\b";
const SAW_RU = `${RB}(?:когда\\s+я\\s+(?:в\\s+)?последний\\s+раз\\s+(?:видел|виделась|виделся|был[аи]?\\s+у|навещал)|когда\\s+я\\s+видел${L}*\\s+${L}+\\s+последний)`;

/** The words of a name as a line writes them, casefolded: "Leo Hart" → leo, hart. */
const nameWords = (name: string) => (name.match(WORD) ?? []).map(casefold).filter((word) => word.length > 1);
const namesIn = (text: string, name: string) => {
  const said = new Set((text.match(WORD) ?? []).map(casefold));
  return nameWords(name).some((word) => said.has(word));
};

/** "When did I last see Leo?": my data never saw us meet, so it says what it knows: that we live together, when a note
 * of mine says I moved in with them, else that it doesn't know and when we last wrote. */
const lastSaw: Shape = (found, reading) => {
  const asked = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  if (reading.people.length !== 1 || !(russian ? hasR(SAW_RU, asked) : has(SAW_EN, asked))) return null;
  const name = reading.people[0];
  const person = people(found).find((one) => one.name === name);
  if (!person) return null;
  const notes = found.filter((entry) => MY_WORDS.includes(entry.kind) && namesIn(entry.text, name));
  const at = notes.findLastIndex((entry) => LIVE_WITH.test(entry.text) && !ENDED_WITH.test(entry.text));
  const home = at < 0 || reading.lost?.(name) || notes.slice(at + 1).some((entry) => ENDED_WITH.test(entry.text)) ? undefined : notes[at];
  if (home) {
    const day = when(home.day);
    return {
      text: russian ? ru.declines(name) ? `Я живу с ${ru.personRu(name, 2)}: мы съехались ${ru.date(day)}.` : `${name}: мы живём вместе, съехались ${ru.date(day)}.` : `I live with ${name}: we moved in together on ${day}.`,
      records: [home, person.entry],
    };
  }
  const last = (PERSON.exec(person.entry.text) as RegExpExecArray)[3];
  const latest = notes.findLast((entry) => !LIVE_WITH.test(entry.text)); // "Moved in with Leo" is no answer to it
  return {
    text: russian
      ? `${ru.declines(name) ? `В моих данных нет нашей последней встречи с ${ru.personRu(name, 2)}.` : `${name}: нашей последней встречи в моих данных нет.`} Последнее сообщение: ${ru.date(last)}.`
      : `My data doesn't say when I last saw ${name}. We last wrote on ${last}.`,
    records: latest ? [latest, person.entry] : [person.entry],
  };
};

const BEST_FRIEND = /(?<![\p{L}\p{N}_])(?:best\s*friend|bestie|bff|closest\s+friend|лучш\p{L}*\s+(?:друг|подруг)\p{L}*)/iu;
const WHO_TO_ME = /^Who (.+?) (?:is|was) to me: (.+)$/u;

/** "Who is my best friend?": who I said it is (phone-only: who someone is to me, "my words"), else that I haven't said,
 * and who I wrote with most. */
const bestFriend: Shape = (found, reading) => {
  const asked = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  if (!BEST_FRIEND.test(asked) || reading.people.length || !(russian ? hasR(`${RB}(?:кто|как)`, asked) : has('\\bwho\\b|\\bmy\\b', asked))) return null;
  for (const entry of found) {
    if (entry.kind !== 'my words') continue;
    const said = WHO_TO_ME.exec(entry.text);
    if (said && BEST_FRIEND.test(said[2])) {
      return { text: russian ? `По моим словам, ${said[1]}: «${said[2]}».` : `In my own words, ${said[1]} is “${said[2]}.”`, records: [entry] };
    }
  }
  // on the phone nobody who has died, whom I keep out, or whose last words with me were a quarrel (asked.ts)
  const most = people(found).filter((one) => isPerson(one.name) && !reading.unasked?.(one.name)).sort((a, b) => b.messages - a.messages)[0];
  if (!most) return null;
  return {
    text: russian
      ? `Здесь пока не сказано, кто мой лучший друг. Больше всего сообщений${ru.declines(most.name) ? ` с ${ru.personRu(most.name, 2)}: ` : `: ${most.name}, `}${ru.thousandsRu(most.messages)}.`
      : `I haven't said who my best friend is. I wrote most with ${most.name}: ${thousands(most.messages)} messages.`,
    records: [most.entry],
  };
};

const STARTED = /^Started as (.+?) at (.+)$/u;
const LEFT = /^Left (.+)$/u;

/** Whether a question names this place of work, in any form: «в Северной верфи» for «Северная верфь». */
function namesWork(asked: string, at: string): boolean {
  const words = (text: string) => ru.plain(casefold(text)).match(/[\p{L}\p{N}]+/gu) ?? [];
  const typed = words(asked);
  const like = (one: string, word: string) => one === word || (ru.isCyrillic(word) && word.length >= 4 && one.length >= word.length - 1 && one.length <= word.length + 2 && one.startsWith(word.slice(0, -2)));
  const named = words(at).filter((word) => word.length > 2);
  return named.length > 0 && named.every((word) => typed.some((one) => like(one, word)));
}

/** "Where do I work?": my latest job that LinkedIn doesn't say I left, said as LinkedIn's (I may have left and never
 * closed it there), and the ones before it, newest first. */
const work: Shape = (found, reading) => {
  const asked = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  const asks = russian
    ? hasR(`${RB}(?:где\\s+я\\s+работа|кем\\s+я\\s+работа|мо(?:я|и)\\s+работ|как(?:ая|ой)\\s+у\\s+меня\\s+работ|(?:расскажи${L}*(?:\\s+мне)?|что\\s+(?:ты\\s+|вы\\s+)?зна${L}+|что\\s+известно)\\s+(?:об?|про)\\s+мо${L}+\\s+работ${L}*[^\\p{L}\\p{N}_]*$)`, asked)
    : has('\\bwhere\\s+(?:do|did)\\s+i\\s+work\\b|\\bwhere\\s+(?:am|was)\\s+i\\s+working\\b|\\bwhat(?:[\'’]?s|\\s+is|\\s+was)\\s+my\\s+(?:current\\s+)?(?:job|work)\\b|\\bmy\\s+jobs\\b|^[^\\p{L}\\p{N}_]*(?:tell\\s+me|what|how|and|what\\s+do\\s+you\\s+know)\\s+about\\s+my\\s+(?:current\\s+)?(?:job|work)[^\\p{L}\\p{N}_]*$|\\bwhat\\s+do\\s+i\\s+do\\s+for\\s+(?:a\\s+)?(?:living|work)\\b', asked);
  // "when did I change jobs": since when I have this one
  const moved = russian
    ? hasR(`${RB}(?:сменил|поменял|менял)[аи]?\\s+работу`, asked) && !hasR(`${RB}(?:почему|зачем)|${L}{3}.*${RB}когда(?!${L})`, asked)
    : has('\\b(?:did|have|had)\\s+i\\s+(?:(?:ever|last|first|just|really|actually)\\s+)*(?:(?:change|changed|switch|switched)\\s+(?:my\\s+)?jobs?|(?:start|started|get|got|begin|began)\\s+(?:my|this|the|a)\\s+(?:new|current)\\s+job)\\b', asked) && !has('\\bwhy\\b', asked);
  // "when did I leave my job": the newest one LinkedIn says I left
  const gone = (russian
    ? hasR(`${RB}(?:уволил(?:ся|ась)|уш(?:ел|ла)\\s+с\\s+(?:(?:последней|прошлой|старой)\\s+)?работы)(?!${L})`, ru.fold(asked))
    : has('\\b(?:did|have|had)\\s+i\\s+(?:(?:ever|last|just|really|actually)\\s+)*(?:leave|left|quit)\\s+(?:my|the|that)\\s+(?:(?:last|old|previous)\\s+)?job\\b', asked)) &&
    !has('\\bwhy\\b', asked) && !hasR(`${RB}(?:почему|зачем)|${L}{3}.*${RB}когда(?!${L})`, asked);
  // "when did I work at Studio Kran?", «кем я работал в Северной верфи»: the job there, and never another one
  const there = russian
    ? hasR(`${RB}(?:(?:когда|с\\s+какого\\s+года|в\\s+как(?:ом\\s+году|их\\s+годах)|кем)\\s+(?:я\\s+)?работа(?:л|ла|ю)|как(?:ая|ой)\\s+у\\s+меня\\s+(?:была\\s+)?(?:работа|должность))\\s+(?:во?|на)\\s+(?!\\d)`, asked)
    : has('\\b(?:when|(?:what|which)\\s+years?)\\s+(?:did|have)\\s+i\\s+(?:work|worked)\\s+(?:at|for)\\b|\\bwhat(?:[\'’]?s|\\s+is|\\s+was)\\s+my\\s+(?:job|role|position|title)\\s+at\\b', asked);
  // «когда брат уволился»: his work isn't on my list
  if (russian && (moved || gone) && !hasR(`${RB}(?:я|мне|меня)(?!${L})`, asked) && asked.split(/[^\p{L}]+/u).some((word) => word.length > 2 && (family(word) !== null || /^(?:муж|жена|сын|дочь|дочка|тетя|дядя|племянник|племянница|внук|внучка)$/u.test(word)))) return null;
  if (!(there || (asks && !reading.times.length) || moved || gone) || reading.people.length) return null;
  const lines = found.filter((entry) => entry.kind === 'LinkedIn' && (STARTED.test(entry.text) || LEFT.test(entry.text)));
  const jobs: { role: string; at: string; entry: Entry; left: Entry | null }[] = [];
  for (const entry of lines) {
    const started = STARTED.exec(entry.text);
    if (started) jobs.push({ role: started[1], at: started[2], entry, left: null });
    else {
      const at = (LEFT.exec(entry.text) as RegExpExecArray)[1];
      const job = jobs.findLast((one) => one.at === at && !one.left);
      if (job) job.left = entry;
    }
  }
  if (!jobs.length) return null;
  if (there) {
    const some = jobs.filter(({ at }) => namesWork(asked, at));
    if (!some.length) return null;
    const list = some[0].entry.list;
    const said = some.map(({ role, entry, left }) => russian
      ? `${role}, ${left ? ru.during(monthNumber(entry.day), monthNumber(left.day)) : `с ${ru.OF_MONTHS[monthNumber(entry.day) % 12]} ${entry.day.slice(0, 4)} года`}`
      : `as ${role} ${left ? `from ${when(entry.day)} to ${when(left.day)}` : `since ${when(entry.day)}`}`);
    const records = some.flatMap(({ entry, left }) => [entry, ...(left ? [left] : [])]).reverse();
    if (russian) return { text: `По ${list ? 'моему списку работ' : 'LinkedIn'}, ${some[0].at}: ${said.join('; ')}.`, records };
    return { text: `${list ? 'My list of jobs says' : 'LinkedIn says'} ${some.at(-1)?.left ? 'I worked' : "I've worked"} at ${some[0].at} ${said.join(', then ')}.`, records };
  }
  if (gone) {
    const old = jobs.findLast((one) => one.left);
    if (!old) return null;
    const left = old.left as Entry;
    const next = jobs.find((one) => one.entry.day >= left.day);
    const first = [left, ...(next ? [next.entry] : [])];
    const shown = [...first, ...[...lines].reverse().filter((entry) => !first.includes(entry))];
    const month = (entry: Entry) => ru.during(monthNumber(entry.day), monthNumber(entry.day));
    if (russian) return { text: `По ${left.list ? 'моему списку работ' : 'LinkedIn'}, работа в ${old.at} закончилась ${month(left)}${next ? `, а ${month(next.entry)} началась в ${next.at}` : ''}.`, records: shown };
    return { text: `${left.list ? 'My list of jobs says' : 'LinkedIn says'} I left ${old.at} in ${when(left.day)}${next ? `, and started at ${next.at} in ${when(next.entry.day)}` : ''}.`, records: shown };
  }
  const now = jobs.findLast((one) => !one.left);
  const before = jobs.filter((one) => one !== now).reverse().map((one) => one.at);
  const records = [...lines].reverse();
  if (!now) {
    const last = jobs[jobs.length - 1];
    const until = when((last.left as Entry).day);
    return { text: russian ? `Моя последняя работа: ${last.at}, ${last.role}, до ${until.slice(-4)} года.` : `My last job was ${last.role} at ${last.at}, until ${until}.`, records };
  }
  const since = when(now.entry.day);
  if (russian) return { text: `По ${now.entry.list ? 'моему списку работ' : 'LinkedIn'}, сейчас моя работа: ${now.at}, ${now.role}, с ${since.slice(-4)} года.${before.length ? ` До этого: ${ru.inWords(before)}.` : ''}`, records };
  return { text: `${now.entry.list ? 'My list of jobs says' : 'LinkedIn says'} I work at ${now.at} as ${now.role}, since ${since}.${before.length ? ` Before that: ${joined(before)}.` : ''}`, records };
};

const MONTH_OR_WHEN = '\\b(?:(?:which|what)\\s+month|when)\\b';
const MONTH_OR_WHEN_RU = `${RB}(?:как(?:ой|ом)\\s+месяц|когда)`;

/** "Which month did I take the most photos?", "When did I take the most photos in 2025?": the month whose photos line says the
 * most. */
const whichMonth: Shape = (found, reading) => {
  const asked = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  const asks = russian
    ? hasR(MONTH_OR_WHEN_RU, asked) && hasR(`${RB}(?:больше\\s+всего|чаще\\s+всего)`, asked) && hasR(`${RB}(?:фот|снимк)`, asked)
    : has(MONTH_OR_WHEN, asked) && has('\\bmost\\b', asked) && has('\\b(?:photos?|pictures?|pics)\\b', asked);
  if (!asks || reading.people.length || !onlyKinds(reading, ['photos'])) return null;
  const time = inTime(reading, found);
  if (time === false) return null;
  const months = found.filter((entry) => entry.kind === 'photos' && entry.day.length === 7 && PHOTOS.test(entry.text) && (!time || inside(entry, time[1], time[2])));
  if (!months.length) return null;
  const many_ = (entry: Entry) => number((PHOTOS.exec(entry.text) as RegExpExecArray)[1]);
  const order = [...months].sort((a, b) => many_(b) - many_(a) || (a.day < b.day ? 1 : -1));
  const [top] = order;
  const n = monthNumber(top.day);
  return {
    text: russian ? `Больше всего фото ${ru.inMonth(n)}: ${ru.thousandsRu(many_(top))}.` : `I took the most photos in ${monthSaid(n)}: ${thousands(many_(top))}.`,
    records: order.slice(0, 3),
  };
};

const MOST_OR_LEAST = '\\b(?:most|best|longest|least|worst|shortest|fewest)\\b(?!\\s+recent)';
const MOST_OR_LEAST_RU = `${RB}(?:больше|меньше|лучше|хуже|дольше|чаще|реже)\\s+всего(?!${L})`;
const LEAST = /(?<![\p{L}\p{N}_])(?:least|worst|shortest|fewest|меньше|хуже|реже)(?![\p{L}\p{N}_])/u;

/** "Which month did I walk the most?", "When did I sleep worst?": the months of my sleep or steps with the highest average,
 * or the lowest (answers.py: month_of_kind). A month with fewer than 7 nights or days of them is not held against the others. */
const monthOfKind: Shape = (found, reading) => {
  const asked = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  const kind = oneKind(reading);
  if ((kind !== 'sleep' && kind !== 'steps') || reading.people.length || reading.times.length > 1 || reading.vague) return null;
  if (!(russian ? hasR(MONTH_OR_WHEN_RU, asked) && hasR(MOST_OR_LEAST_RU, asked) : has(MONTH_OR_WHEN, asked) && has(MOST_OR_LEAST, asked))) return null;
  if ((russian ? leftoverRu(reading, ['месяц', 'лучш', 'хуже', 'меньше', 'дольше', 'реже']) : leftover(reading, ['month', 'longest', 'shortest', 'fewest'])).length) return null;
  const time = reading.times.length ? reading.times[0] : null;
  const values = (daily(found, kind, time ? time[1] : null, time ? time[2] : null) ?? []).filter((each) => each[2] >= 7);
  if (values.length < 2) return null;
  const least = LEAST.test(asked);
  const order = [...values].sort((a, b) => (least ? a[1] - b[1] : b[1] - a[1]) || (a[0].day < b[0].day ? -1 : 1)).slice(0, 3);
  if (order[0][1] === order[order.length - 1][1]) return null;
  const [top, ...rest] = order;
  const n = monthNumber(top[0].day);
  const records = order.map(([entry]) => entry);
  if (russian) {
    const [noun, each] = kind === 'sleep' ? ['сна', 'за ночь'] : ['шагов', 'в день'];
    const then = ru.inWords(rest.map((one) => `${ru.monthLabel(monthNumber(one[0].day))} (${amount(kind, one[1], true)})`));
    return { text: `${least ? 'Меньше' : 'Больше'} всего ${noun} ${ru.during(n, n)}: в среднем ${amount(kind, top[1], true)} ${each}. Дальше ${then}.`, records };
  }
  const [verb, unit] = kind === 'sleep' ? ['slept', 'a night'] : ['walked', 'steps a day'];
  const then = joined(rest.map((one) => `${monthSaid(monthNumber(one[0].day))} (${amount(kind, one[1])})`));
  return { text: `I ${verb} the ${least ? 'least' : 'most'} in ${monthSaid(n)}: ${amount(kind, top[1])} ${unit} on average. Then ${then}.`, records };
};

const BEST_MONTH_EN = '\\b(?:best|happiest|worst|hardest|saddest|lowest)\\s+months?\\b|\\b(?:which|what)\\s+month\\s+was\\s+(?:my\\s+|the\\s+)?(?:best|happiest|worst|hardest|saddest|lowest)\\b';
const BEST_MONTH_RU =
  `${RB}(?:лучш|счастлив|худш|тяжел|тяжёл|грустн)${L}*\\s+(?:${L}+\\s+)?месяц|` +
  `${RB}как${L}*\\s+месяц\\s+(?:был\\s+)?(?:сам${L}+\\s+)?(?:лучш|счастлив|худш|тяжел|тяжёл|грустн)`;
const LOW_MONTH = /(?<![\p{L}\p{N}_])(?:worst|hardest|saddest|lowest|худш|тяжел|тяжёл|грустн)/iu;

/** "What was my best month?": the months of my mood diary with the best average, or the lowest (moods.ts). */
const bestMonth: Shape = (found, reading) => {
  const asked = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  if (!(russian ? hasR(BEST_MONTH_RU, asked) : has(BEST_MONTH_EN, asked)) || reading.people.length || !onlyKinds(reading, ['mood', 'diary'])) return null;
  const time = reading.times.length ? inTime(reading, found) : null;
  if (time === false) return null;
  const months = time ? moodMonths(found, time[1], time[2]) : moodMonths(found);
  if (!months?.length) return null;
  const low = LOW_MONTH.test(asked);
  const group = bestAndLowest(months)[low ? 'lowest' : 'best'];
  if (!group.length) {
    return { text: russian ? `Мой дневник настроения пока не говорит, какой месяц был ${low ? 'самым тяжёлым' : 'лучшим'}.` : `My mood diary doesn't say yet which month was my ${low ? 'lowest' : 'best'}.`, records: [] };
  }
  const named = group.map((entry) => when(entry.day));
  // "my best month" is one, and the next after it are said as next
  const single = russian ? !/(?<![\p{L}])месяц(?:ы|ев|ами|ах)(?![\p{L}])/u.test(asked) : !has('\\bmonths\\b', asked);
  const next = single && group.length > 1 ? named.slice(1) : [];
  const shown = next.length ? named.slice(0, 1) : named;
  if (russian) {
    const head = low ? (shown.length === 1 ? 'Мой самый тяжёлый месяц' : 'Мои самые тяжёлые месяцы') : shown.length === 1 ? 'Мой лучший месяц' : 'Мои лучшие месяцы';
    return { text: `${head}: ${ru.inWords(shown.map(ru.date))}.${next.length ? ` Дальше ${ru.inWords(next.map(ru.date))}.` : ''}`, records: group };
  }
  const head = `My ${low ? 'lowest' : 'best'} ${shown.length === 1 ? 'month was' : 'months were'}`;
  return { text: `${head} ${joined(shown)}.${next.length ? ` Next ${next.length === 1 ? 'comes' : 'come'} ${joined(next)}.` : ''}`, records: group };
};

const MONTH_ASKED_EN = /(?<![\p{L}\p{N}_])(january|february|march|april|may|june|july|august|september|october|november|december)(?![\p{L}\p{N}_])/u;
const MONTH_ASKED_RU = /(?<![\p{L}\p{N}_])(январ|феврал|март|апрел|ма[йяе](?![\p{L}])|июн|июл|август|сентябр|октябр|ноябр|декабр)/u;
const MONTH_STARTS_RU = ['январ', 'феврал', 'март', 'апрел', 'ма', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'];
const FELT_BAD = /(?<![\p{L}\p{N}_])(?:bad|low|down|sad|sadder|unhappy|awful|terrible|lonely|depressed|anxious|stressed|upset|плох|грустн|тяжел|тяжёл|одинок|тревож|ужасн)/iu;
const FELT_GOOD = /(?<![\p{L}\p{N}_])(?:good|great|happy|happier|glad|wonderful|хорош|счастлив|радост|отличн)/iu;

/** "Why did I feel so bad in November?" with no year: the November my mood diary marks lowest (or best), so the lines
 * of my own from that month can say why. */
const moodInMonth: Shape = (found, reading) => {
  const asked = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  if (reading.times.length || reading.people.length) return null;
  const m = monthNamed(asked, russian);
  if (m === null) return null;
  const bad = FELT_BAD.test(asked);
  if (bad === FELT_GOOD.test(asked)) return null;
  const months = (moodMonths(found) ?? []).filter(([entry, moods]) => entry.day.length === 7 && Number(entry.day.slice(5, 7)) === m + 1 && moods.average !== null);
  if (!months.length) return null;
  const side = bad ? 1 : -1;
  const [[top, moods]] = [...months].sort((a, b) => side * ((a[1].average as number) - (b[1].average as number)) || (a[0].day < b[0].day ? 1 : -1));
  const mine = found.filter((entry) => MY_WORDS.includes(entry.kind) && entry.day.startsWith(top.day)).slice(-3);
  const n = monthNumber(top.day);
  if (russian) {
    return { text: `Самый ${bad ? 'тяжёлый' : 'хороший'} ${ru.MONTHS[m]} в моём дневнике настроения: ${ru.monthLabel(n)}, ${moodSaid(moods, true)}.`, records: [top, ...mine] };
  }
  return { text: `My ${bad ? 'lowest' : 'best'} ${FULL_MONTHS[m]} was ${monthSaid(n)}: ${moodSaid(moods)}.`, records: [top, ...mine] };
};

const THIS_DAY_EN = '\\bon\\s+this\\s+day\\b|\\bthis\\s+(?:day|date)\\s+in\\s+(?:other|past|earlier|previous)\\s+years\\b';
const THIS_DAY_RU = `${RB}в\\s+этот\\s+(?:же\\s+)?день`;
const CHAT = /^(.+?): “(.*)” Me: “(.*)”$/u;
const ALONE = /^(?:Me (to|in) (.+?)|(.+?)(?: in (.+?))?): “(.*)”$/u; // a message in no reply of mine (said.ts: saidLine)

/** "What did I do on this day?": the lines from this same day in other years, my own words first, the newest first.
 * A message is of the day they wrote it, my answer of the day I answered. */
const onThisDay: Shape = (found, reading) => {
  const asked = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  if (!(russian ? hasR(THIS_DAY_RU, asked) : has(THIS_DAY_EN, asked)) || reading.people.length) return null;
  const day = reading.day ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const md = day.slice(4);
  const hidden = reading.grim ? (entry: Entry) => !!reading.hidden?.(entry) || !!reading.grim?.(entry) : reading.hidden;
  // the day of this line that is this one: the day I answered, else the day they wrote
  const is = (each: string | null | undefined): each is string => !!each && each.length === 10 && each.slice(4) === md && each < day;
  const thatDay = (entry: Entry) => (is(entry.day) ? entry.day : is(entry.wrote) ? entry.wrote : '');
  const same = (entry: Entry) => thatDay(entry) !== '';
  // an exchange says more than a message by itself
  const rank_ = (entry: Entry) => (MY_WORDS.includes(entry.kind) ? 0 : entry.kind !== 'chat' ? 3 : CHAT.test(entry.text) ? 1 : 2);
  const lines = [...found.filter(same), ...(reading.chats ?? []).filter(same)].sort(
    (a, b) => rank_(a) - rank_(b) || (thatDay(a) < thatDay(b) ? 1 : thatDay(a) > thatDay(b) ? -1 : 0),
  );
  const named = russian ? `${Number(day.slice(8, 10))} ${ru.OF_MONTHS[Number(day.slice(5, 7)) - 1]}` : `${FULL_MONTHS[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;
  if (!lines.length) {
    return { text: russian ? `В моих данных нет ничего за ${named} прошлых лет.` : `Nothing in my data is from ${named} in other years.`, records: [], alone: true };
  }
  if (hidden && !lines.some((entry) => !hidden(entry))) {
    // Phone-only: all of it is from a time I handle with care, or answers a message from one
    return { text: russian ? `Всё, что у меня есть за ${named} прошлых лет, относится ко времени, к которому я отношусь бережно. Оно в «Моей истории».` : `What I have from ${named} in other years is from a time I handle with care. It is in My story.`, records: [], alone: true };
  }
  if (hidden) lines.splice(0, lines.length, ...lines.filter((entry) => !hidden(entry)));
  const [top] = lines;
  const year = thatDay(top).slice(0, 4);
  const chat = top.kind === 'chat' ? CHAT.exec(top.text) : null;
  if (chat && thatDay(top) !== top.day) {
    // only their words are from this day
    return { text: russian ? `В этот день в ${year} году, ${chat[1]}: «${chat[2]}».` : `On this day in ${year} ${chat[1]} wrote to me: “${chat[2]}”`, records: lines.slice(0, 5) };
  }
  const alone = top.kind === 'chat' && !chat ? ALONE.exec(top.text) : null;
  if (alone) {
    const [, how, whom, by, group, said] = alone;
    if (russian) return { text: `В этот день в ${year} году, ${by ?? 'мои слова'}${whom || group ? ` (${whom || group})` : ''}: «${said}».`, records: lines.slice(0, 5) };
    const where = how ? ` ${how} ${whom}` : group ? ` in ${group}` : ' to me';
    return { text: `On this day in ${year} ${by ?? 'I'} wrote${where}: “${said}”`, records: lines.slice(0, 5) };
  }
  if (russian) {
    return { text: chat ? `В этот день в ${year} году, мой ответ ${chat[1]}: «${chat[3]}».` : `В этот день в ${year} году: ${top.text}`, records: lines.slice(0, 5) };
  }
  return { text: chat ? `On this day in ${year} I wrote to ${chat[1]}: “${chat[3]}”` : `On this day in ${year}: ${top.text}`, records: lines.slice(0, 5) };
};

// ---------- a whole time: what a year, a season or a month was like ----------

/** Words a question about a whole time may have besides the time. */
const WHOLE = 'look looks looked sum summed summary summarize summarise recap review overview wrap wrapped life describe remind know story whole far turn turned treat treated please'.split(' ');
const WHOLE_RU = ['прош', 'проход', 'расскаж', 'покаж', 'опиш', 'напомн', 'итог', 'сводк', 'подвед', 'обзор', 'жизн', 'сложил', 'весь', 'цел'];
const WHOLE_ASKED =
  "\\bwhat(?:['’]?s|\\s+(?:is|was|were|did|does|do|has|had|will))\\b.*\\blike\\b|\\bhow(?:['’]?s|\\s+(?:is|was|were|did|does|has|had))\\b(?!\\s+i\\b)|" +
  '\\b(?:tell|show|give|remind)\\s+me\\b|\\bdescribe\\b|\\b(?:sum(?:med)?\\s+up|summary|summari[sz]e|recap|review|overview|wrap\\s+up|wrapped)\\b';
const WHOLE_ASKED_RU = `${RB}(?:как(?:им|ой|ая|ое|ими)\\s+(?:${L}+\\s+)?(?:был[аои]?|оказал${L}*)|каков${L}*|как\\s+(?:${L}+\\s+)?(?:прош|проход|сложил)|расскаж|покаж|опиш|напомн|итог|сводк|подвед|обзор)`;
/** A question with none of these is only a time: "2026", "my 2026", "summer 2022", "мой 2019 год". */
const SAYS_MORE = '\\b(?:what|how|who|whom|whose|when|where|why|which|did|do|does|was|were|am|is|are|have|has|had|will|would|can|could|should|i|we|you|he|she|they)\\b';
const SAYS_MORE_RU = `${RB}(?:что|кто|кого|кому|кем|где|куда|когда|почему|зачем|сколько|как${L}*|был[аои]?|буд${L}+|я|мы|ты|вы|он|она|они|ли)(?!${L})`;
const MY_YEAR = `\\b(?:my|the|this)\\s+(?:past\\s+|whole\\s+)?year\\b|${RB}год(?:а|у|ом)?(?!${L})`;
const MONTH_OR_SEASON =
  '\\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|winter|spring|summer|fall|autumn|months?)\\b|' +
  `${RB}(?:январ|феврал|март|апрел|ма[йея](?!${L})|июн|июл|август|сентябр|октябр|ноябр|декабр|зим|весн|лет[оаеу]м?(?!${L})|осен|месяц)`;
const A_DAY = `\\b\\d{1,2}(?:st|nd|rd|th)?\\b|\\b(?:days?|weeks?|weekend|morning|evening|night)\\b|${RB}(?:дн|день|недел|выходн|утр|вечер|ноч)`;

const DID = '\\bwhat\\s+(?:did|have)\\s+i\\s+(?:do|done|been\\s+doing)\\b|\\bwhat\\s+was\\s+i\\s+doing\\b|\\bwhat\\s+happened\\b';
const DID_RU = `${RB}(?:что\\s+(?:я\\s+)?делал[аи]?|чем\\s+(?:я\\s+)?занимал(?:ась|ся)|что\\s+(?:было|происходило|случилось))(?!${L})`;
const DOINGS = ['trip', 'calendar', 'LinkedIn', 'book read', 'watched'];

/** What a year, a season or a month was like ("what was my 2026 like", "how was last summer", "my year in review",
 * "2019"; answers.py: whole_time): where I lived, my trips, and who I wrote with most, or how many photos I took when I
 * wrote with no one. My own lines from then come first behind it. "My year" is this one, and in January and February the
 * one before. Phone-only: a time I handle with care gives it nothing unless the question names that time. */
const wholeTime: Shape = (found, reading) => {
  const asked = reading.asked ?? reading.text;
  const russian = Boolean(reading.russian);
  if (reading.people.length || !onlyKinds(reading, ['trip'])) return null;
  // "how did 2026 go" is about the year, "how was my trip in 2025" isn't
  if (reading.kinds.length && (russian || has('\\b(?:trips?|travel\\w*|vacations?|holidays?|visit\\w*|fl[ey]w?|flights?|abroad)\\b', asked))) return null;
  const good = saysGood(reading); // "was 2025 a good year", without a mood diary
  if ((russian ? leftoverRu(reading, good ? [...WHOLE_RU, ...GOOD_RU] : WHOLE_RU) : leftover(reading, good ? [...WHOLE, ...GOOD] : WHOLE)).length) return null;
  // "what did I do last fall" is answered by my own lines, and by this when there are none
  const [only] = reading.times;
  const bare =
    (russian ? hasR(DID_RU, asked) : has(DID, asked)) && reading.times.length === 1 && only[2] > only[1] &&
    !found.some((entry) => (MY_WORDS.includes(entry.kind) || DOINGS.includes(entry.kind)) && inside(entry, only[1], only[2]));
  if (!good && !bare && (russian ? !hasR(WHOLE_ASKED_RU, asked) && hasR(SAYS_MORE_RU, asked) : !has(WHOLE_ASKED, asked) && has(SAYS_MORE, asked))) return null;
  let time = inTime(reading, found);
  if (time === false) return null;
  if (time === null) {
    // "what was my best year" asks which one: this one is no answer to that
    if (!has(MY_YEAR, asked) || (russian ? hasR(YEAR_ASKED_RU, asked) && hasR(RANKED_RU, asked) : has(YEAR_ASKED, asked) && has(RANKED, asked))) return null;
    const year = Math.floor(reading.today / 12) - (reading.today % 12 < 2 ? 1 : 0);
    time = [String(year), year * 12, year * 12 + 11];
  }
  const [label, first, last] = time;
  const wholeYears = first % 12 === 0 && last % 12 === 11;
  if (!wholeYears && (has(A_DAY, asked) || !has(MONTH_OR_SEASON, asked))) return null; // a day, a week or a holiday
  const open = found.filter((entry) => !reading.hidden?.(entry));
  const lived: [string, Entry][] = [];
  for (const entry of found) {
    const said = entry.kind === 'home' ? HOME.exec(entry.text) : null;
    if (said && (monthFrom(said[2]) as number) <= last && (monthFrom(said[3]) as number) >= first) lived.push([said[1], entry]);
  }
  const went = trips(open).filter((trip) => inside(trip.entry, first, last));
  const everyone = countsOfPeople(open, time);
  const counted = everyone && withoutUnasked(everyone, reading);
  const chosen = counted ? chosenPeople(counted.low, counted.high, true) : [];
  const taken = open.filter((entry) => entry.kind === 'photos' && overlaps(entry, first, last));
  const photos = taken.some((entry) => !inside(entry, first, last))
    ? 0
    : taken.reduce((all, entry) => all + number((PHOTOS.exec(entry.text) ?? PHOTOS_YEAR.exec(entry.text))?.[1] ?? '0'), 0);
  if (!went.length && !chosen.length && !photos) return null;
  let mine = open.filter((entry) => inside(entry, first, last) && (MY_WORDS.includes(entry.kind) || entry.kind === 'my line'));
  const written = mine.filter((entry) => ['my note', 'my line', 'diary'].includes(entry.kind));
  if (written.length) mine = written;
  mine = [...mine].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  if (mine.length > 3) mine = [mine[0], mine[Math.floor(mine.length / 2)], mine[mine.length - 1]]; // one from the beginning, the middle and the end
  const records = [...mine, ...went.map((trip) => trip.entry), ...lived.map(([, entry]) => entry), ...(chosen.length && counted ? counted.backing(chosen) : taken)];
  const homes = [...new Set(lived.map(([place]) => place))];
  const page = wholeYears && last - first === 11 ? { time: String(first / 12) } : first === last ? { time: `${Math.floor(first / 12)}-${String((first % 12) + 1).padStart(2, '0')}` } : {};
  const longest = went.length > 3 ? went.reduce((a, b) => (b.days > a.days ? b : a)) : null;
  const month = (trip: Trip) => monthsOf(trip.entry.day)[0] % 12;
  const itsYear = (trip: Trip) => (last - first > 11 ? ` ${trip.entry.day.slice(0, 4)}` : ''); // months of more than one year
  if (russian) {
    const parts: string[] = [];
    if (homes.length) parts.push(`мой дом был ${ru.inWords(homes.map((place) => ru.placeIn(place) ?? `в ${ru.placeRu(place)}`))}`);
    const said = (trip: Trip) => `${ru.inWords(trip.places.map(ru.placeRu))}${first === last ? '' : ` (${ru.MONTHS[month(trip)]}${itsYear(trip)})`}`;
    if (longest) parts.push(`${plenty(went.length, 'поездка', 'поездки', 'поездок')}, самая долгая: ${said(longest)}`);
    else if (went.length) parts.push(`${went.length === 1 ? 'поездка' : 'поездки'}: ${ru.inWords(went.map(said))}`);
    if (chosen.length) {
      const withWhom = chosen.every(ru.declines);
      parts.push(`больше всего ${withWhom ? 'переписки с ' : 'сообщений: '}${ru.inWords(chosen.map((name) => ru.personRu(name, withWhom ? 2 : 0)))}`);
    } else if (photos) parts.push(plenty(photos, 'фотография', 'фотографии', 'фотографий'));
    return { text: [`${opening(time, parts[0])}.`, ...parts.slice(1).map((part) => `${capital(part)}.`)].join(' '), records, whole: true, ...page };
  }
  const did = homes.length ? [`lived in ${joined(homes)}`] : [];
  if (photos && !chosen.length) did.push(`took ${count(photos, 'photo')}`);
  const said = (trip: Trip) => `to ${joined(trip.places)}${first === last ? '' : ` in ${MONTH_NAMES[month(trip)]}${itsYear(trip)}`}`;
  if (longest) did.push(`went on ${count(went.length, 'trip')}, the longest ${said(longest)}`);
  else if (went.length) did.push(`went ${joined(went.map(said))}`);
  const when_ = `${capital(during(label))}${last > reading.today ? ' so far' : ''}`;
  const sentences = did.length ? [`${when_} I ${joined(did)}.`] : [];
  if (chosen.length) sentences.push(`${did.length ? '' : `${when_} `}I wrote most with ${joined(chosen)}.`);
  return { text: sentences.join(' '), records, whole: true, ...page };
};

const EITHER: Shape[] = [toldOnly, lastSaw, bestFriend, work, whichMonth, monthOfKind, bestMonth, bestYear, goodTime, knownFor, comparePerson, talkedIn, twoPeople, moodInMonth, onThisDay, newestShape, birthday, whereFrom, lostTouch, whyMoved, howIs, homesShape, coverage, latestOfKind, moodAt, music, photosInPlace,
  compareKind, averages, whereTrips, atPlace, howManyPeople, wholeTime];

const SHAPES: Shape[] = [...EITHER, compare, whichYear, who, withPerson, firstOrLast, tripShape, howMany, mood, trend, whenMoved, whenNote];

// ---------- the shapes in Russian ----------
//
// The same shapes and the same arithmetic, asked and said in Russian (answers.py: SHAPES_RU): the question's words are
// matched by their start, so every case form counts ("поездок", "поездки"), and the sentence is in plain Russian, in
// the first person, with the past tense of a woman or a man when the question shows which (reading.gender), and without
// a past tense otherwise. Names of people and places stay as the records write them. Numbers have a space between
// thousands ("1 240").

const LETTER = '[\\p{L}\\p{N}_]';
const B = `(?<!${LETTER})`; // a word starts here
const ruRx = (pattern: string) => new RegExp(pattern, 'u');
const hasRu = (pattern: string, text: string) => ruRx(pattern).test(text);
const FILLER_RU = ['всего', 'раз', 'было', 'есть', 'вообще', 'итого', 'целом', 'общем', 'число', 'количеств', 'люд', 'человек', 'мои',
  'моих', 'мой', 'моя', 'мое', 'моем', 'мне'];
const SAD_RU = `${B}(?:грустн|печал|тревож|тяжел|трудн|худш|плох|одинок|стресс|устал|несчаст|депресс)`;
const TALK_RU = ['общал', 'общат', 'перепис', 'писал', 'написал', 'говорил', 'поговорил', 'заговорил', 'разговарив', 'болтал', 'сообщ', 'отправил', 'получил', 'связ', 'слышал',
  'звонил'];

/** leftover for a Russian question (answers.py: leftover_ru): its words that start with none of the filler or `allowed`
 * beginnings, so every case form of an allowed word is allowed. */
function leftoverRu(reading: Reading, allowed: string[] = [], names: string[] = []): string[] {
  const nameWords = new Set([...names.flatMap((name) => (name.match(WORD) ?? []).map(casefold)), ...(reading.named ?? [])]);
  const starts = [...FILLER_RU, ...allowed];
  return reading.own.filter((word) => !nameWords.has(word) && !starts.some((start) => word.startsWith(start)));
}

/** "1 поездка", "3 поездки", "1 240 сообщений". */
const many = (n: number, one: string, few: string, lots: string) => `${ru.thousandsRu(n)} ${ru.plural(n, one, few, lots)}`;
const MESSAGES_RU: [string, string, string] = ['сообщение', 'сообщения', 'сообщений'];
const DAYS_RU: [string, string, string] = ['день', 'дня', 'дней'];
const MONTHS_RU: [string, string, string] = ['месяц', 'месяца', 'месяцев'];

const saidDuring = (time: Time | null) => (time ? ru.during(time[1], time[2]) : '');

/** A sentence that starts with its time, when it has one: "В 2024 году " + rest, else rest with a capital. */
const opening = (time: Time | null, rest: string) => capital(time ? `${saidDuring(time)} ${rest}` : rest);

/** The verb in the past tense of whoever asks, or null when the question doesn't show it. */
const past = (reading: Reading, woman: string, man: string) => (reading.gender === 'f' ? woman : reading.gender === 'm' ? man : null);

const onlyKindsRu = onlyKinds;

const whoRu: Shape = (found, reading) => {
  const { text } = reading;
  const asked = ruRx(`${B}(больше|чаще|меньше|реже)(?!${LETTER})`).exec(text);
  if (!hasRu(`${B}(?:кто|кем|кому|кого)(?!${LETTER})`, text) || !asked || reading.people.length || !onlyKindsRu(reading, ['person', 'messages'])) {
    return null;
  }
  if (leftoverRu(reading, [...TALK_RU, 'обща', 'пиш', 'говор', 'болта', 'кем', 'кому', 'кого']).length) return null;
  const most = asked[1] === 'больше' || asked[1] === 'чаще';
  const time = inTime(reading, found);
  if (time === false) return null;
  const counted = countsOfPeople(found, time);
  if (!counted) return null;
  const { backing, low, high } = counted;
  const sureOnes = chosenPeople(low, high, most);
  const first = most && time && !sureOnes.length ? firstByFar(low, high) : null;
  const chosen = first ? [first] : sureOnes;
  if (!chosen.length) return null;
  const verb = past(reading, 'переписывалась', 'переписывался');
  const which = most ? 'Больше всего' : 'Меньше всего';
  const number_ = first ? `не меньше ${many(low.get(first) as number, 'сообщения', 'сообщений', 'сообщений')}` : many(low.get(chosen[0]) as number, ...MESSAGES_RU);
  const withWhom = ru.personRu(chosen[0], 2);
  let said = !ru.declines(chosen[0]) ? `${which} переписки: ${chosen[0]}, ${number_}.` : verb ? `${which} я ${verb} с ${withWhom}: ${number_}.` : `${which} переписки у меня с ${withWhom}: ${number_}.`;
  if (time) said = `${capital(saidDuring(time))} ${said[0].toLowerCase()}${said.slice(1)}`;
  if (chosen.length > 1) said += ` Дальше ${ru.inWords(chosen.slice(1).map((name) => `${ru.personRu(name)} (${ru.thousandsRu(low.get(name) as number)})`))}.`;
  if (groupsLeftOut(low, chosen, most)) said += ' Групповые чаты не учитываются.';
  return { text: said, records: backing(inOrder(low, high, chosen, most)) };
};

const withPersonRu: Shape = (found, reading) => {
  const { text } = reading;
  if (!hasRu(`${B}сколько`, text) || !hasRu(`${B}(?:сообщ|перепис)`, text) || reading.people.length !== 1) return null;
  if (!onlyKindsRu(reading, ['person', 'messages'])) return null;
  const name = reading.people[0];
  if (leftoverRu(reading, [...TALK_RU, 'мы', 'друг'], [name]).length) return null;
  const time = inTime(reading, found);
  if (time === false) return null;
  if (time === null) {
    const person = people(found).find((one) => one.name === name);
    return person ? { text: weRu(name, (we) => `${we} написали друг другу ${many(person.messages, ...MESSAGES_RU)}${sides(reading)}.`), records: [person.entry] } : null;
  }
  const counted = messagesBetween(found, time[1], time[2]);
  if (!counted || !counted.low.has(name)) return null;
  if (!counted.high.get(name)) return noneWith(found, name, [time], [saidDuring(time)], true);
  if (!counted.low.get(name)) return null; // "не меньше 0" says nothing
  const low = counted.low.get(name) as number;
  const number_ = low === counted.high.get(name) ? many(low, ...MESSAGES_RU) : `не меньше ${many(low, 'сообщения', 'сообщений', 'сообщений')}`;
  const theirs = counted.lines.filter((entry) => (items(entry.text) ?? []).some(([said]) => said === name));
  return { text: weRu(name, (we) => `${saidDuring(time)} ${we} написали друг другу ${number_}${sides(reading)}.`), records: theirs };
};

const firstOrLastRu: Shape = (found, reading) => {
  const { text } = reading;
  const asked = ruRx(`${B}(перв|впервые|последн|начал)`).exec(text);
  if (!asked || !hasRu(`${B}(?:${TALK_RU.join('|')})`, text) || reading.people.length !== 1) return null;
  if (reading.times.length || reading.vague || !onlyKindsRu(reading, ['person', 'messages'])) return null;
  const name = reading.people[0];
  if (leftoverRu(reading, [...TALK_RU, 'начал'], [name]).length) return null;
  const person = people(found).find((one) => one.name === name);
  if (!person) return null;
  const said = PERSON.exec(person.entry.text) as RegExpExecArray;
  const first = asked[1] !== 'последн';
  const which = first ? 'Первое' : 'Последнее';
  const between = ru.declines(name) ? `${which} сообщение между мной и ${ru.personRu(name, 2)}` : `${name}, ${which.toLowerCase()} сообщение`;
  const end = !first && reading.cut?.(name) ? ', на этом моя копия чата заканчивается' : '';
  return { text: `${between}: ${ru.date(said[first ? 2 : 3])}${end}.`, records: [person.entry] };
};

/** "Tokyo и Kyoto (Japan), 5–18 апреля 2025, 14 дней". */
/** "Токио и Киото (Япония), 5–18 апреля 2025, 14 дней": the places in Russian when the place table has them. */
function tripSaidRu(trip: Trip): string {
  const countries = trip.countries.length ? ` (${ru.inWords(trip.countries.map(ru.placeRu))})` : '';
  return `${ru.inWords(trip.places.map(ru.placeRu))}${countries}, ${ru.date(trip.span)}, ${many(trip.days, ...DAYS_RU)}`;
}

const TRIP_WORDS_RU = ['стран', 'поездк', 'поездок', 'путешеств', 'отпуск', 'ездил', 'съездил', 'посетил', 'побывал', 'был', 'летал', 'отдыхал'];

const TIME_IN_RU = `${B}(?:перв${LETTER}*|последн${LETTER}*)\\s+раз\\s+(?:(?:я|мы)\\s+)?(?:был${LETTER}*\\s+)?(?:в|во|на)\\s`;
const tripRu: Shape = (found, reading) => {
  const { text } = reading;
  const countries = hasRu(`${B}стран`, text);
  if (!countries && !reading.kinds.includes('trip') && !hasRu(`${B}(?:поездк|поездок|путешеств|отпуск|скольк${LETTER}*\\s+(?:город|мест))`, text) && !hasRu(TIME_IN_RU, text)) return null;
  if (!onlyKindsRu(reading, ['trip']) || reading.people.length) return null;
  const time = inTime(reading, found);
  if (time === false) return null;
  let every = trips(found).filter((trip) => !time || inside(trip.entry, time[1], time[2]));
  if (countries) {
    if (leftoverRu(reading, TRIP_WORDS_RU).length) return null;
    const names = [...new Set(every.flatMap((trip) => trip.countries))];
    if (!names.length) return null;
    // a trip's record names three at most
    const number_ = every.some((trip) => trip.countries.length >= 3)
      ? `не меньше ${many(names.length, 'страны', 'стран', 'стран')}`
      : many(names.length, 'страна', 'страны', 'стран');
    return {
      text: opening(time, `в моих поездках ${number_}: ${ru.inWords(names.map(ru.placeRu))}.`),
      records: every.filter((trip) => trip.countries.length).map((trip) => trip.entry),
    };
  }
  if (hasRu(`${B}(?:город|мест)`, text) && hasRu(`${B}(?:скольк|как${LETTER}*)`, text)) {
    if (leftoverRu(reading, [...TRIP_WORDS_RU, 'город', 'мест']).length) return null;
    const names = [...new Set(every.flatMap((trip) => trip.places))];
    if (!names.length) return null;
    const number_ = every.some((trip) => trip.places.length >= 6) ? `не меньше ${many(names.length, 'места', 'мест', 'мест')}` : many(names.length, 'место', 'места', 'мест');
    return { text: opening(time, `в моих поездках ${number_}: ${ru.inWords(names.slice(0, 12).map(ru.placeRu))}${names.length > 12 ? ' и другие' : ''}.`), records: every.map((trip) => trip.entry) };
  }
  // what's left has to be in the trip: "моя последняя поездка в Лиссабон" (read as "lisbon")
  const rest = leftoverRu(reading, TRIP_WORDS_RU);
  const to = rest.length ? tripsTo(every, rest) : null;
  if (to) every = to.every;
  if (hasRu(`${B}сколько`, text)) {
    if (rest.length) return null;
    if (!every.length) return { text: opening(time, 'в моих записях нет поездок.'), records: [] };
    if (every.length === 1) return { text: opening(time, `у меня 1 поездка: ${tripSaidRu(every[0])}.`), records: [every[0].entry] };
    const latest = every[every.length - 1];
    return {
      text: opening(time, `у меня ${many(every.length, 'поездка', 'поездки', 'поездок')}. Последняя: ${tripSaidRu(latest)}.`),
      records: [...every].reverse().map((trip) => trip.entry),
    };
  }
  if (!every.length || (rest.length && !to)) return null;
  let label = to ? ` ${ru.inWords(to.named.map(placeTo))}` : '';
  if (time) label += ` ${saidDuring(time)}`;
  const picks: [string, boolean, string, string][] = [
    ['(?:длинн|долг|продолжительн)', true, 'Моя самая долгая поездка', 'Мои самые долгие поездки'],
    ['(?:коротк)', false, 'Моя самая короткая поездка', 'Мои самые короткие поездки'],
  ];
  for (const [pattern, longest, one, several] of picks) {
    if (!hasRu(B + pattern, text)) continue;
    const days = (longest ? Math.max : Math.min)(...every.map((trip) => trip.days));
    const tied = every.filter((trip) => trip.days === days);
    if (tied.length === 1) return { text: `${one}${label}: ${tripSaidRu(tied[0])}.`, records: [tied[0].entry] };
    const places = tied.map((trip) => `${ru.inWords(trip.places.map(ru.placeRu))} (${ru.monthLabel(monthsOf(trip.entry.day)[0])})`);
    return { text: `${several}${label} длились ${many(days, ...DAYS_RU)} каждая: ${ru.inWords(places)}.`, records: tied.map((trip) => trip.entry) };
  }
  if (hasRu(`${B}(?:перв|впервые|ранн)`, text)) return { text: `Моя первая поездка${label}: ${tripSaidRu(every[0])}.`, records: [every[0].entry] };
  if (hasRu(`${B}последн`, text)) {
    const trip = every[every.length - 1];
    return { text: `Моя последняя поездка${label}: ${tripSaidRu(trip)}.`, records: [trip.entry] };
  }
  return null;
};

/** What "сколько" can count, as in THINGS (answers.py: THINGS_RU): the words for them, the kinds, the noun in its three
 * forms, the word for "the latest" that agrees with it, and whether to name them. */
const THINGS_RU: [pattern: string, kinds: string[], forms: [string, string, string], latest: string, named: boolean][] = [
  ['(?:книг|книж)', ['book read'], ['прочитанная книга', 'прочитанные книги', 'прочитанных книг'], 'Последняя', true],
  ['(?:пост|публикац|твит)', POSTS, ['пост', 'поста', 'постов'], 'Последний', false],
  ['(?:заметк|заметок)', ['my note', 'Keep note'], ['заметка', 'заметки', 'заметок'], 'Последняя', true],
  ['(?:календар|событи|встреч)', ['calendar'], ['событие в календаре', 'события в календаре', 'событий в календаре'], 'Последнее', true],
  [`(?:ии|ai|chatgpt|gpt|чатгпт|нейросет)(?!${LETTER})`, ['AI chat'], ['чат с ИИ', 'чата с ИИ', 'чатов с ИИ'], 'Последний', true],
];
const PLATFORMS_RU: [string, string[]][] = [
  ['Facebook post', ['фейсбук', 'facebook']],
  ['Instagram post', ['инстаграм', 'instagram']],
  ['X post', ['твиттер', 'twitter']],
];
const COUNTED_RU = ['книг', 'книж', 'пост', 'публикац', 'твит', 'заметк', 'заметок', 'календар', 'событи', 'встреч', 'ии', 'ai', 'chatgpt', 'gpt',
  'чатгпт', 'нейросет', 'чат', 'фото', 'фотк', 'снимк', 'снимок', 'сообщ', 'фейсбук', 'facebook', 'инстаграм', 'instagram', 'твиттер', 'twitter',
  'прочитал', 'прочел', 'читал', 'написал', 'писал', 'опубликовал', 'выложил', 'сделал', 'снял', 'отправил', 'получил', 'начал', 'завел',
  'календар', 'у'];

const howManyRu: Shape = (found, reading) => {
  const { text } = reading;
  if (!hasRu(`${B}сколько`, text) || reading.people.length) return null;
  const asked = THINGS_RU.filter(([pattern]) => hasRu(B + pattern, text));
  const photos = hasRu(`${B}(?:фото|фотк|снимк|снимок)`, text);
  const messages = hasRu(`${B}сообщ`, text);
  if (asked.length + Number(photos) + Number(messages) !== 1) return null;
  const time = inTime(reading, found);
  if (time === false) return null;
  const within = found.filter((entry) => !time || inside(entry, time[1], time[2]));
  if (leftoverRu(reading, COUNTED_RU).length) return null;
  if (photos) {
    const partly = (entry: Entry) => time && PHOTOS_YEAR.test(entry.text) && overlaps(entry, time[1], time[2]) && !inside(entry, time[1], time[2]);
    if (found.some((entry) => entry.kind === 'photos' && partly(entry))) return null;
    const counted = within.filter((entry) => entry.kind === 'photos' && (PHOTOS.test(entry.text) || PHOTOS_YEAR.test(entry.text)));
    const sum = counted.reduce((all, entry) => all + number(((PHOTOS.exec(entry.text) ?? PHOTOS_YEAR.exec(entry.text)) as RegExpExecArray)[1]), 0);
    return { text: opening(time, `у меня ${many(sum, 'фотография', 'фотографии', 'фотографий')}.`), records: counted };
  }
  if (messages) {
    if (time === null) {
      const everyone = people(found);
      const sum = everyone.reduce((all, person) => all + person.messages, 0);
      return { text: `В моих чатах ${many(sum, ...MESSAGES_RU)}.`, records: everyone.map((person) => person.entry) };
    }
    const counted = messagesBetween(found, time[1], time[2]);
    if (!counted || !same(counted.low, counted.high)) return null;
    return { text: opening(time, `в моих чатах ${many(total(counted.low), ...MESSAGES_RU)}.`), records: counted.lines };
  }
  const [, asks, given, latest, named] = asked[0];
  let [kinds, forms] = [asks, given];
  const platforms = new Set(PLATFORMS_RU.filter(([, said]) => hasRu(`${B}(?:${said.join('|')})`, text)).map(([kind]) => kind));
  if (kinds === POSTS && platforms.size) {
    kinds = POSTS.filter((kind) => platforms.has(kind));
    if (kinds.length === 1) {
      // "сколько постов в Facebook"
      const where = kinds[0].split(' ')[0];
      forms = forms.map((form) => `${form} в ${where}`) as [string, string, string];
    }
  }
  const counted = within.filter((entry) => kinds.includes(entry.kind));
  if (!counted.length) return { text: opening(time, `в моих записях нет ${forms[2]}.`), records: [] };
  const names = counted.map((entry) => (entry.kind === 'my note' || entry.kind === 'Keep note' ? entry.text.split(': ')[0] : entry.text));
  let said = opening(time, `у меня ${many(counted.length, ...forms)}`);
  if (named && counted.length <= 3) said += `: ${ru.inWords(names)}`;
  else if (named) said += `. ${latest}: ${names[names.length - 1]}`;
  return { text: `${said}.`, records: [...counted].reverse() };
};

const moodRu: Shape = (found, reading) => {
  const { text } = reading;
  if (!reading.kinds.includes('mood') || !onlyKindsRu(reading, ['mood', 'diary']) || reading.people.length) return null;
  if (leftoverRu(reading, ['настроен', 'чувств', 'счастлив', 'грустн', 'лучш', 'худш', 'трудн', 'тяжел', 'плох', 'хорош', 'измени', 'поменя']).length) return null;
  const time = inTime(reading, found);
  if (time === false) return null;
  if (time === null && !hasRu(`${B}(?:когда|счастлив${LETTER}*\\s+всего|сам[аыо]|лучш|худш|трудн|тяжел|грустн|измени|поменя)`, text)) return null;
  const months = time ? moodMonths(found, time[1], time[2]) : moodMonths(found);
  if (!months?.length) return null;
  return moodSentence(months, time, reading, hasRu(SAD_RU, text));
};

const trendRu: Shape = (found, reading) => {
  const { text } = reading;
  const kinds = [...new Set(reading.kinds)];
  if (kinds.length !== 1 || (kinds[0] !== 'sleep' && kinds[0] !== 'steps') || reading.times.length || reading.vague || reading.people.length) {
    return null;
  }
  if (!hasRu(`${B}(?:(?:хуже|лучше|меньше|больше|раньше|прежде|теперь|сейчас|стал|чем)(?!${LETTER})|измени|поменя)`, text)) return null;
  const allowed = ['хуже', 'лучше', 'меньше', 'больше', 'раньше', 'прежде', 'теперь', 'сейчас', 'стал', 'чем', 'сплю', 'спать', 'хожу', 'гуляю', 'шаг',
    'нынче', 'измени', 'поменя'];
  if (leftoverRu(reading, allowed).length) return null;
  const sleep = kinds[0] === 'sleep';
  const months = found.filter((entry) => entry.kind === kinds[0] && entry.day.length === 7);
  const values: number[] = [];
  for (const entry of months) {
    const said = (sleep ? SLEEP : STEPS).exec(entry.text);
    if (!said) return null;
    values.push(sleep ? Number(said[1]) * 60 + Number(said[2]) : number(said[1]));
  }
  if (values.length < 4) return null;
  const average = (some: number[]) => some.reduce((sum, n) => sum + n, 0) / some.length;
  const [recent, earlier] = [average(values.slice(-3)), average(values.slice(0, -3))];
  const show = (x: number) => (sleep ? `${Math.floor(Math.floor(x) / 60)} ч ${Math.floor(x) % 60} мин` : many(Math.floor(x), 'шаг', 'шага', 'шагов'));
  const [unit, recordOf, verb] = sleep ? ['за ночь', 'сна', past(reading, 'я спала', 'я спал')] : ['в день', 'шагов', past(reading, 'я проходила', 'я проходил')];
  const verdict =
    Math.abs(recent - earlier) <= (sleep ? 10 : 300) ? 'примерно столько же, сколько раньше' : recent > earlier ? 'больше, чем раньше' : 'меньше, чем раньше';
  const at = (n: number) => ru.date(when(months[n < 0 ? months.length + n : n].day));
  const doing = verb ? `${verb} в среднем` : sleep ? 'сон в среднем' : 'в среднем';
  return {
    text:
      `За последние 3 месяца с записями ${recordOf}, ${at(-3)} – ${at(-1)}, ${doing} ${show(recent)} ${unit}. ` +
      `За ${many(values.length - 3, ...MONTHS_RU)} с записями до этого, ${at(0)} – ${at(-4)}, в среднем ${show(earlier)}. ` +
      `Это ${verdict}.`,
    records: [...months].reverse(),
  };
};

const whichYearRu: Shape = (found, reading) => {
  const { text } = reading;
  if (hasRu(`${B}как${LETTER}*\\s+год`, text) && hasR(`${RB}(?:меньше|реже)(?!${L})`, text)) return fewestTrips(found, reading);
  if (!hasRu(`${B}как${LETTER}*\\s+год`, text) || !hasRu(`${B}(?:больше|чаще|сам)`, text)) return null;
  if (reading.times.length || reading.vague || reading.people.length) return null;
  const asked: [string, boolean][] = [
    ['photos', hasRu(`${B}(?:фото|фотк|снимк|снимок)`, text)],
    ['trips', hasRu(`${B}(?:поездк|поездок|путешеств|ездил|летал)`, text)],
    ['posts', hasRu(`${B}(?:пост|публикац)`, text)],
    ['messages', hasRu(`${B}(?:сообщ|перепис|писал)`, text)],
  ];
  const allowed = ['фото', 'фотк', 'снимк', 'снимок', 'поездк', 'поездок', 'путешеств', 'ездил', 'летал', 'пост', 'публикац', 'сообщ', 'перепис',
    'писал', 'сделал', 'снял', 'выложил', 'опубликовал', 'написал', 'был'];
  if (asked.filter(([, yes]) => yes).length !== 1 || leftoverRu(reading, allowed).length) return null;
  const what = (asked.find(([, yes]) => yes) as [string, boolean])[0];
  const counted = perYear(found, what);
  if (!counted) return null;
  const { low, records, order, tied, chosen } = counted;
  const top = low.get(order[0]) as number;
  const noun = new Map([['photos', 'фотографий'], ['trips', 'поездок'], ['posts', 'постов'], ['messages', 'сообщений в моих чатах']]).get(what);
  if (tied.length > 1) {
    return {
      text: `Больше всего ${noun} в ${ru.inWords(tied)} годах, по ${ru.thousandsRu(top)} в каждом.`,
      records: tied.flatMap((year) => records.get(year) ?? []),
    };
  }
  let said = `Больше всего ${noun} в ${chosen[0]} году: ${ru.thousandsRu(top)}.`;
  if (chosen.length > 1) said += ` Дальше ${ru.inWords(chosen.slice(1).map((year) => `${year} (${ru.thousandsRu(low.get(year) as number)})`))}.`;
  return { text: said, records: yearBacking(what, records, chosen) };
};

const compareRu: Shape = (found, reading) => {
  const { text } = reading;
  if (reading.times.length !== 2 || reading.vague || reading.people.length) return null;
  if (!hasRu(`${B}(?:сравн|отлича|разниц|против|измени|поменя)`, text)) return null;
  if (!onlyKindsRu(reading, ['trip', 'my note', 'Keep note', 'person', 'messages'])) return null;
  if (leftoverRu(reading, ['сравн', 'отлича', 'разниц', 'против', 'как', 'чем', 'измени', 'поменя', 'межд']).length) return null;
  const said: string[] = [];
  const backing: Entry[] = [];
  for (const [, first, last] of [...reading.times].sort((a, b) => a[1] - b[1])) {
    const within = found.filter((entry) => inside(entry, first, last));
    if (!found.some((entry) => overlaps(entry, first, last))) {
      said.push(`${capital(ru.during(first, last))} ${last >= reading.today ? 'пока ' : ''}ничего нет.`);
      continue;
    }
    const counted: [[string, string, string], Entry[]][] = [
      [['поездка', 'поездки', 'поездок'], within.filter((entry) => entry.kind === 'trip')],
      [['заметка', 'заметки', 'заметок'], within.filter((entry) => entry.kind === 'my note' || entry.kind === 'Keep note')],
      [['пост', 'поста', 'постов'], within.filter((entry) => POSTS.includes(entry.kind))],
    ];
    const present = counted.filter(([, entries]) => entries.length).map(([forms, entries]) => many(entries.length, ...forms));
    const absent = counted.filter(([, entries]) => !entries.length).map(([forms]) => forms[2]);
    for (const [, entries] of counted) backing.push(...entries);
    const messages = messagesBetween(found, first, last);
    if (messages && messages.lines.length && same(messages.low, messages.high)) {
      present.push(many(total(messages.low), ...MESSAGES_RU));
      backing.push(...messages.lines);
    }
    const head = `${capital(ru.during(first, last))} в моих записях`;
    if (!present.length) said.push(`${head} нет ${ru.inWords(absent)}.`);
    else said.push(`${head} ${ru.inWords(present)}${absent.length ? `, ${ru.inWords(absent)} нет.` : '.'}`);
  }
  return { text: said.join(' '), records: backing };
};

const SHAPES_RU: Shape[] = [...EITHER, compareRu, whichYearRu, whoRu, withPersonRu, firstOrLastRu, tripRu, howManyRu, moodRu, trendRu, whenMoved, whenNote];

/** The summary of the first shape that fits, or null (answers.py: summarize). `found` are the records without chat
 * lines; `reading` is how ask.ts read the question. "How many trips did I take in 2021 and 2022?" gets a sentence for
 * each time, when every one of them has one. */
export function summarize(found: Entry[], reading: Reading): Summary | null {
  if (!reading.russian && /[а-яё]/u.test(reading.text)) return null; // an English question with Russian words in it: no shape reads it
  const firstShape = (one: Reading): Summary | null => {
    for (const shape of reading.russian ? SHAPES_RU : SHAPES) {
      const said = shape(found, one);
      if (said) return said;
    }
    return null;
  };
  const said = firstShape(reading);
  if (said || reading.vague || reading.times.length < 2 || reading.times.length > 3 || comparing(reading) || CHANGED.test(reading.text)) return said;
  const each = [...reading.times].sort((a, b) => a[1] - b[1]).map((time) => firstShape({ ...reading, times: [time] }));
  if (!each.every((one) => one && !one.alone)) return null;
  const texts = each.map((one) => one?.text ?? '');
  const ending = /; [^;.]+\.$/u.exec(texts[0])?.[0]; // "my data doesn't say who wrote how many" is said once, at the end
  const once = ending !== undefined && texts.every((text) => text.endsWith(ending));
  return {
    text: texts.map((text, n) => (once && n < texts.length - 1 ? `${text.slice(0, -(ending as string).length)}.` : text)).join(' '),
    records: [...new Set(each.flatMap((one) => one?.records ?? []))],
  };
}
