// Answers from my numbers: one or two plain sentences that count, add up or compare what the records already say, with
// the records behind them. A port of toolkit/lifekeeper/answers.py; tests/answers.test.ts checks it against the toolkit
// on Mira's made-up life. No model is used and nothing is guessed. A question that isn't one of the shapes below, or
// whose numbers the records don't hold, gets no summary, and Ask shows the matching records as before.
//
//     who I wrote with most or least           when I was happiest, and how many months were good or bad
//     my first, last, longest or shortest trip  whether I sleep or walk less than before
//     how many trips, countries, books, posts   which year had the most photos, trips, posts or messages
//     how many messages with someone            two times side by side ("this year with last year")
//     when I first or last wrote with someone
//
// ask.ts (summary) reads the question, its times, its people and its words, and calls summarize here; this file only
// does the arithmetic, so it doesn't need the search, and ask.ts can import it without a loop. A question asked in
// Russian gets its sentence in Russian, from the same shapes said in Russian words (SHAPES_RU).

import type { Entry, Time } from './ask.ts';
import { count, joined, SHORT, thousands, when } from './dates.ts';
import { casefold } from './text.ts';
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
};

/** One or two sentences, and the records behind them, the most telling first. */
export type Summary = { text: string; records: Entry[] };

const TOP_PEOPLE = 6; // a monthly "messages" line names at most this many people (ask.ts: records)
const MOODS = ['rad', 'good', 'meh', 'bad', 'awful']; // the mood diary's own words, best first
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
const MOOD = /^Mood mostly (.+) \(\d+ days?\)$/u;
const SLEEP = /^Slept (\d+) h (\d+) min a night on average \(\d+ nights?\)$/u;
const STEPS = /^([\d,]+) steps a day on average \(\d+ days?\)$/u;
const WHEN = /^(?:(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (?:\d+, )?)?(\d{4})$/u;
const POSTS = ['Facebook post', 'Instagram post', 'X post'];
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

/** "in 2023", "in March 2021", "from June to August 2026". */
const during = (label: string) => (label.includes(' to ') ? `from ${label}` : `in ${label}`);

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

const wordsOf = (text: string) => new Set((text.match(WORD) ?? []).map(casefold));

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

/** The people written with most (or least) whose place is sure, up to three; none when the first wrote nothing. */
function chosenPeople(low: Map<string, number>, high: Map<string, number>, most: boolean): string[] {
  const names = [...low.keys()].filter((name) => isPerson(name) && (most || (high.get(name) as number) > 0));
  const order = most
    ? [...names].sort((a, b) => (low.get(b) as number) - (low.get(a) as number))
    : [...names].sort((a, b) => (high.get(a) as number) - (high.get(b) as number));
  const chosen = sure(order, low, high, most);
  return chosen.length && low.get(chosen[0]) ? chosen : [];
}

/** Who I wrote with most or least: overall from each person's record, in a time from the monthly lines. */
const who: Shape = (found, reading) => {
  const { text } = reading;
  const asked = rx('\\b(most|least|fewest)\\b').exec(text);
  if (!has('\\bwho(?:m)?\\b', text) || !asked || reading.people.length || !onlyKinds(reading, ['person', 'messages'])) return null;
  if (leftover(reading, ['text', 'texted', 'message', 'messages', 'chat', 'chatted', 'talk', 'talked', 'spoke', 'speak']).length) return null;
  const most = asked[1] === 'most';
  const time = inTime(reading, found);
  if (time === false) return null;
  const counted = countsOfPeople(found, time);
  if (!counted) return null;
  const { low, high, backing } = counted;
  const chosen = chosenPeople(low, high, most);
  if (!chosen.length) return null;
  let said = `I wrote ${most ? 'most' : 'least'} with ${chosen[0]}: ${count(low.get(chosen[0]) as number, 'message')}.`;
  if (time) said = `${capital(during(time[0]))} ${said}`;
  if (chosen.length > 1) said += ` Then ${joined(chosen.slice(1).map((name) => `${name} (${thousands(low.get(name) as number)})`))}.`;
  return { text: said, records: backing(chosen) };
};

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
    return person ? { text: `${name} and I wrote ${count(person.messages, 'message')} to each other.`, records: [person.entry] } : null;
  }
  const counted = messagesBetween(found, time[1], time[2]);
  if (!counted || !counted.low.has(name)) return null;
  const least = counted.low.get(name) === counted.high.get(name) ? '' : 'at least ';
  const theirs = counted.lines.filter((entry) => (items(entry.text) ?? []).some(([said]) => said === name));
  return {
    text: `${capital(during(time[0]))} ${name} and I wrote ${least}${count(counted.low.get(name) as number, 'message')} to each other.`,
    records: theirs,
  };
};

/** When I first or last wrote with one person, from their record. */
const firstOrLast: Shape = (found, reading) => {
  const { text } = reading;
  const asked = rx('\\b(first|last|latest|most\\s+recently)\\b').exec(text);
  if (!asked || !has('\\b(?:talk\\w*|text\\w*|messag\\w*|chat\\w*|wr[io]te|writ\\w*|spoke|speak\\w*|heard?|contact\\w*)\\b', text)) return null;
  if (reading.people.length !== 1 || reading.times.length || reading.vague || !onlyKinds(reading, ['person', 'messages'])) return null;
  const name = reading.people[0];
  if (leftover(reading, ['text', 'texted', 'message', 'messages', 'contact', 'contacted', 'hear', 'heard', 'spoke', 'speak'], [name]).length) {
    return null;
  }
  const person = people(found).find((one) => one.name === name);
  if (!person) return null;
  const said = PERSON.exec(person.entry.text) as RegExpExecArray;
  const first = asked[1] === 'first';
  return { text: `The ${first ? 'first' : 'last'} message between ${name} and me was on ${said[first ? 2 : 3]}.`, records: [person.entry] };
};

/** My first, last, longest or shortest trip, how many trips, and the countries of my trips. */
const tripShape: Shape = (found, reading) => {
  const { text } = reading;
  const countries = has('\\bcountr(?:y|ies)\\b', text);
  if (!countries && !reading.kinds.includes('trip') && !has('\\b(?:trips?|journeys?)\\b', text)) return null;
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
  // what's left of the question has to be in the trip: "my last trip to Lisbon" (not "my last trip with Leo")
  const rest = leftover(reading, ['trip', 'trips', 'journey', 'journeys', 'visit', 'visited']);
  if (rest.length) every = every.filter((trip) => rest.every((word) => wordsOf(trip.entry.text).has(word)));
  if (has('\\bhow\\s+many\\b|\\bnumber\\s+of\\b', text)) {
    if (rest.length) return null;
    if (!every.length) return { text: `My records have no trips${label}.`, records: [] };
    let said = `I went on ${count(every.length, 'trip')}${label}`;
    said += every.length === 1 ? `: ${tripSaid(every[0])}.` : `. The latest was ${tripSaid(every[every.length - 1])}.`;
    return { text: capital(said), records: [...every].reverse().map((trip) => trip.entry) };
  }
  if (!every.length) return null;
  if (rest.length) {
    // "my last trip to Lisbon": the places and countries the question names, as the records write them
    const named = every.flatMap((trip) => [...trip.places, ...trip.countries].filter((name) => rest.some((word) => wordsOf(name).has(word))));
    label = ` to ${joined([...new Set(named)])}${label}`;
  }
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
  ['\\b(?:ai|chatgpt|gpt)\\b', ['AI chat'], 'I started', 'AI chat', 'AI chats', true],
];
/** A Map, so a word like "constructor" is only a word. */
const PLATFORMS = new Map(Object.entries({ facebook: 'Facebook post', instagram: 'Instagram post', twitter: 'X post', x: 'X post' }));
const COUNTED_WORDS = new RegExp(
  `^(?:posts?|tweets?|notes?|events?|appointments?|ai|chatgpt|gpt|chats?|photos?|pictures?|messages?|texts?|calendar|${[...PLATFORMS.keys()].join('|')})$`,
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
  if (leftover(reading, [...allowed, 'write', 'wrote', 'written', 'start', 'started', 'keep', 'kept', 'have', 'has']).length) return null;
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
  const [, asks, verb, one, many, named] = asked[0];
  let [kinds, noun, nouns] = [asks, one, many];
  const platforms = new Set(reading.own.filter((word) => PLATFORMS.has(word)).map((word) => PLATFORMS.get(word)));
  if (kinds === POSTS && platforms.size) {
    kinds = POSTS.filter((kind) => platforms.has(kind));
    if (kinds.length === 1) [noun, nouns] = [kinds[0], `${kinds[0]}s`]; // "how many Facebook posts"
  }
  const counted = within.filter((entry) => kinds.includes(entry.kind));
  if (!counted.length) return { text: `My records have no ${nouns}${label}.`, records: [] };
  const names = counted.map((entry) => (entry.kind === 'my note' ? entry.text.split(': ')[0] : entry.text));
  let said = `${verb} ${count(counted.length, noun)}${label}`;
  if (named && counted.length <= 3) said += `: ${joined(names)}`;
  else if (named) said += `. The latest was ${names[names.length - 1]}`;
  return { text: `${said}.`, records: [...counted].reverse() };
};

/** How many months of a time were mostly good, bad and so on, and the best and the hardest of them, from the mood
 * diary's own words (MOODS). "When was I happiest" with no time looks at every month. */
const mood: Shape = (found, reading) => {
  const { text } = reading;
  if (!reading.kinds.includes('mood') || !onlyKinds(reading, ['mood', 'diary']) || reading.people.length || leftover(reading, ['how']).length) {
    return null;
  }
  const time = inTime(reading, found);
  if (time === false) return null;
  if (time === null && !has('\\bwhen\\s+was\\s+i\\b|\\bhappiest\\b|\\bsaddest\\b|\\b(?:best|worst|hardest)\\b', text)) return null;
  const months = found.filter((entry) => entry.kind === 'mood' && (!time || inside(entry, time[1], time[2])));
  const word = new Map(months.map((entry) => [entry, MOOD.exec(entry.text)?.[1] ?? '']));
  if (!months.length || ![...word.values()].every((said) => MOODS.includes(said))) return null;
  const counts = new Map(MOODS.map((said) => [said, months.filter((entry) => word.get(entry) === said).length]));
  const head = time ? `${capital(during(time[0]))} my` : 'My';
  const kept = MOODS.filter((said) => counts.get(said));
  if (kept.length === 1) {
    return { text: `${head} mood diary covers ${count(months.length, 'month')}, ${months.length > 1 ? 'all ' : ''}mostly ${kept[0]}.`, records: months };
  }
  const sentence = `${head} mood diary covers ${count(months.length, 'month')}: ${joined(kept.map((said) => `${counts.get(said)} mostly ${said}`))}.`;
  const best = months.filter((entry) => word.get(entry) === kept[0]);
  const hardest = months.filter((entry) => word.get(entry) === kept[kept.length - 1]);
  const which = (group: Entry[], name: string) =>
    group.length > 3
      ? `${name} were ${count(group.length, 'month')}`
      : `${name} ${group.length === 1 ? 'month was' : 'months were'} ${joined(group.map((entry) => when(entry.day)))}`;
  const others = months.filter((entry) => !best.includes(entry) && !hardest.includes(entry));
  const [good, bad] = [kept[0], kept[kept.length - 1]];
  if (has(SAD, text)) {
    // asked about the hard times: those first
    return {
      text: `${sentence} ${which(hardest, 'The hardest')} (mostly ${bad}), and ${which(best, 'the best')} (mostly ${good}).`,
      records: [...hardest, ...best, ...others],
    };
  }
  return {
    text: `${sentence} ${which(best, 'The best')} (mostly ${good}), and ${which(hardest, 'the hardest')} (mostly ${bad}).`,
    records: [...best, ...hardest, ...others],
  };
};

/** Whether I sleep or walk more or less than before: the latest three months with a record against all the months with
 * a record before them, each as the average of its monthly averages. */
const trend: Shape = (found, reading) => {
  const { text } = reading;
  const kinds = [...new Set(reading.kinds)];
  if (kinds.length !== 1 || (kinds[0] !== 'sleep' && kinds[0] !== 'steps') || reading.times.length || reading.vague || reading.people.length) {
    return null;
  }
  if (!has('\\b(?:worse|better|less|more|fewer|than|used\\s+to|before|anymore|nowadays|compared?)\\b', text)) return null;
  if (leftover(reading, ['worse', 'better', 'less', 'fewer', 'used', 'before', 'now', 'nowadays', 'anymore', 'these', 'days', 'much']).length) {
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
  if (!has('\\b(?:which|what)\\s+year\\b|\\bbusiest\\s+year\\b', text) || !has('\\b(?:most|more|busiest)\\b', text)) return null;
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
  if (!has('\\b(?:compar\\w*|versus|vs|difference|differ)\\b', text)) return null;
  if (!onlyKinds(reading, ['trip', 'my note', 'Keep note', 'person', 'messages']) || leftover(reading, ['how', 'does', 'do']).length) return null;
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

const SHAPES: Shape[] = [compare, whichYear, who, withPerson, firstOrLast, tripShape, howMany, mood, trend];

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
const MOODS_RU = new Map([['rad', 'супер'], ['good', 'хорошо'], ['meh', 'так себе'], ['bad', 'плохо'], ['awful', 'ужасно']]);
const SAD_RU = `${B}(?:грустн|печал|тревож|тяжел|трудн|худш|плох|одинок|стресс|устал|несчаст|депресс)`;
const TALK_RU = ['общал', 'перепис', 'писал', 'написал', 'говорил', 'разговарив', 'болтал', 'сообщ', 'отправил', 'получил', 'связ', 'слышал',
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
  if (leftoverRu(reading, [...TALK_RU, 'кем', 'кому', 'кого']).length) return null;
  const most = asked[1] === 'больше' || asked[1] === 'чаще';
  const time = inTime(reading, found);
  if (time === false) return null;
  const counted = countsOfPeople(found, time);
  if (!counted) return null;
  const { low, high, backing } = counted;
  const chosen = chosenPeople(low, high, most);
  if (!chosen.length) return null;
  const verb = past(reading, 'переписывалась', 'переписывался');
  const which = most ? 'Больше всего' : 'Меньше всего';
  const number_ = many(low.get(chosen[0]) as number, ...MESSAGES_RU);
  let said = verb ? `${which} я ${verb} с ${chosen[0]}: ${number_}.` : `${which} переписки у меня с ${chosen[0]}: ${number_}.`;
  if (time) said = `${capital(saidDuring(time))} ${said[0].toLowerCase()}${said.slice(1)}`;
  if (chosen.length > 1) said += ` Дальше ${ru.inWords(chosen.slice(1).map((name) => `${name} (${ru.thousandsRu(low.get(name) as number)})`))}.`;
  return { text: said, records: backing(chosen) };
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
    return person ? { text: `Мы с ${name} написали друг другу ${many(person.messages, ...MESSAGES_RU)}.`, records: [person.entry] } : null;
  }
  const counted = messagesBetween(found, time[1], time[2]);
  if (!counted || !counted.low.has(name)) return null;
  const low = counted.low.get(name) as number;
  const number_ = low === counted.high.get(name) ? many(low, ...MESSAGES_RU) : `не меньше ${many(low, 'сообщения', 'сообщений', 'сообщений')}`;
  const theirs = counted.lines.filter((entry) => (items(entry.text) ?? []).some(([said]) => said === name));
  return { text: `${capital(saidDuring(time))} мы с ${name} написали друг другу ${number_}.`, records: theirs };
};

const firstOrLastRu: Shape = (found, reading) => {
  const { text } = reading;
  const asked = ruRx(`${B}(перв|впервые|последн)`).exec(text);
  if (!asked || !hasRu(`${B}(?:${TALK_RU.join('|')})`, text) || reading.people.length !== 1) return null;
  if (reading.times.length || reading.vague || !onlyKindsRu(reading, ['person', 'messages'])) return null;
  const name = reading.people[0];
  if (leftoverRu(reading, TALK_RU, [name]).length) return null;
  const person = people(found).find((one) => one.name === name);
  if (!person) return null;
  const said = PERSON.exec(person.entry.text) as RegExpExecArray;
  const first = asked[1] !== 'последн';
  return { text: `${first ? 'Первое' : 'Последнее'} сообщение между мной и ${name}: ${ru.date(said[first ? 2 : 3])}.`, records: [person.entry] };
};

/** "Tokyo и Kyoto (Japan), 5–18 апреля 2025, 14 дней". */
function tripSaidRu(trip: Trip): string {
  const countries = trip.countries.length ? ` (${ru.inWords(trip.countries)})` : '';
  return `${ru.inWords(trip.places)}${countries}, ${ru.date(trip.span)}, ${many(trip.days, ...DAYS_RU)}`;
}

const TRIP_WORDS_RU = ['стран', 'поездк', 'поездок', 'путешеств', 'отпуск', 'ездил', 'съездил', 'посетил', 'побывал', 'был', 'летал', 'отдыхал'];

const tripRu: Shape = (found, reading) => {
  const { text } = reading;
  const countries = hasRu(`${B}стран`, text);
  if (!countries && !reading.kinds.includes('trip') && !hasRu(`${B}(?:поездк|поездок|путешеств|отпуск)`, text)) return null;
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
      text: opening(time, `в моих поездках ${number_}: ${ru.inWords(names)}.`),
      records: every.filter((trip) => trip.countries.length).map((trip) => trip.entry),
    };
  }
  // what's left has to be in the trip: "моя последняя поездка в Лиссабон" (read as "lisbon")
  const rest = leftoverRu(reading, TRIP_WORDS_RU);
  if (rest.length) every = every.filter((trip) => rest.every((word) => wordsOf(trip.entry.text).has(word)));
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
  if (!every.length) return null;
  let label = '';
  if (rest.length) {
    const named = every.flatMap((trip) => [...trip.places, ...trip.countries].filter((name) => rest.some((word) => wordsOf(name).has(word))));
    label = ` в ${ru.inWords([...new Set(named)])}`;
  }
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
    const places = tied.map((trip) => `${ru.inWords(trip.places)} (${ru.monthLabel(monthsOf(trip.entry.day)[0])})`);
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
  const names = counted.map((entry) => (entry.kind === 'my note' ? entry.text.split(': ')[0] : entry.text));
  let said = opening(time, `у меня ${many(counted.length, ...forms)}`);
  if (named && counted.length <= 3) said += `: ${ru.inWords(names)}`;
  else if (named) said += `. ${latest}: ${names[names.length - 1]}`;
  return { text: `${said}.`, records: [...counted].reverse() };
};

const moodRu: Shape = (found, reading) => {
  const { text } = reading;
  if (!reading.kinds.includes('mood') || !onlyKindsRu(reading, ['mood', 'diary']) || reading.people.length) return null;
  if (leftoverRu(reading, ['настроен', 'чувств', 'счастлив', 'грустн', 'лучш', 'худш', 'трудн', 'тяжел', 'плох', 'хорош']).length) return null;
  const time = inTime(reading, found);
  if (time === false) return null;
  if (time === null && !hasRu(`${B}(?:когда|счастлив${LETTER}*\\s+всего|сам[аыо]|лучш|худш|трудн|тяжел|грустн)`, text)) return null;
  const months = found.filter((entry) => entry.kind === 'mood' && (!time || inside(entry, time[1], time[2])));
  const word = new Map(months.map((entry) => [entry, MOOD.exec(entry.text)?.[1] ?? '']));
  if (!months.length || ![...word.values()].every((said) => MOODS.includes(said))) return null;
  const counts = new Map(MOODS.map((said) => [said, months.filter((entry) => word.get(entry) === said).length]));
  const head = opening(time, 'в моём дневнике настроения');
  const kept = MOODS.filter((said) => counts.get(said));
  const covered = many(months.length, ...MONTHS_RU);
  const say = (mood_: string) => MOODS_RU.get(mood_) as string;
  if (kept.length === 1) return { text: `${head} ${covered}, ${months.length > 1 ? 'все ' : ''}в основном «${say(kept[0])}».`, records: months };
  const sentence = `${head} ${covered}: ${ru.inWords(kept.map((m) => `${counts.get(m)} в основном «${say(m)}»`))}.`;
  const best = months.filter((entry) => word.get(entry) === kept[0]);
  const hardest = months.filter((entry) => word.get(entry) === kept[kept.length - 1]);
  const which = (group: Entry[], one: string, several: string, lots: string) =>
    group.length > 3 ? `${lots}: ${group.length}` : `${group.length === 1 ? one : several}: ${ru.inWords(group.map((entry) => ru.date(when(entry.day))))}`;
  const good = `${which(best, 'лучший месяц', 'лучшие месяцы', 'лучших месяцев')} (в основном «${say(kept[0])}»)`;
  const hard = `${which(hardest, 'самый трудный месяц', 'самые трудные месяцы', 'самых трудных месяцев')} (в основном «${say(kept[kept.length - 1])}»)`;
  const others = months.filter((entry) => !best.includes(entry) && !hardest.includes(entry));
  // asked about the hard times: those first
  if (hasRu(SAD_RU, text)) return { text: `${sentence} ${capital(hard)}; ${good}.`, records: [...hardest, ...best, ...others] };
  return { text: `${sentence} ${capital(good)}; ${hard}.`, records: [...best, ...hardest, ...others] };
};

const trendRu: Shape = (found, reading) => {
  const { text } = reading;
  const kinds = [...new Set(reading.kinds)];
  if (kinds.length !== 1 || (kinds[0] !== 'sleep' && kinds[0] !== 'steps') || reading.times.length || reading.vague || reading.people.length) {
    return null;
  }
  if (!hasRu(`${B}(?:хуже|лучше|меньше|больше|раньше|прежде|теперь|сейчас|стал|чем)(?!${LETTER})`, text)) return null;
  const allowed = ['хуже', 'лучше', 'меньше', 'больше', 'раньше', 'прежде', 'теперь', 'сейчас', 'стал', 'чем', 'сплю', 'спать', 'хожу', 'гуляю', 'шаг',
    'нынче'];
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
  if (!hasRu(`${B}(?:сравн|отлича|разниц|против)`, text)) return null;
  if (!onlyKindsRu(reading, ['trip', 'my note', 'Keep note', 'person', 'messages'])) return null;
  if (leftoverRu(reading, ['сравн', 'отлича', 'разниц', 'против', 'как', 'чем']).length) return null;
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

const SHAPES_RU: Shape[] = [compareRu, whichYearRu, whoRu, withPersonRu, firstOrLastRu, tripRu, howManyRu, moodRu, trendRu];

/** The summary of the first shape that fits, or null (answers.py: summarize). `found` are the records without chat
 * lines; `reading` is how ask.ts read the question. */
export function summarize(found: Entry[], reading: Reading): Summary | null {
  if (!reading.russian && /[а-яё]/u.test(reading.text)) return null; // an English question with Russian words in it: no shape reads it
  for (const shape of reading.russian ? SHAPES_RU : SHAPES) {
    const said = shape(found, reading);
    if (said) return said;
  }
  return null;
}
