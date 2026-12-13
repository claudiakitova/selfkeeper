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
// does the arithmetic, so it doesn't need the search, and ask.ts can import it without a loop.

import type { Entry, Time } from './ask.ts';
import { count, joined, SHORT, thousands, when } from './dates.ts';
import { casefold } from './text.ts';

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

/** The question's own words that a shape doesn't account for: not filler, not `allowed`, not a word of `names`. */
function leftover(reading: Reading, allowed: Iterable<string> = [], names: string[] = []): string[] {
  const nameWords = new Set(names.flatMap((name) => (name.match(WORD) ?? []).map(casefold)));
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

type Trip = { entry: Entry; places: string[]; countries: string[]; dates: string; days: number };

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

/** Who I wrote with most or least: overall from each person's record, in a time from the monthly lines. */
const who: Shape = (found, reading) => {
  const { text } = reading;
  const asked = rx('\\b(most|least|fewest)\\b').exec(text);
  if (!has('\\bwho(?:m)?\\b', text) || !asked || reading.people.length || !onlyKinds(reading, ['person', 'messages'])) return null;
  if (leftover(reading, ['text', 'texted', 'message', 'messages', 'chat', 'chatted', 'talk', 'talked', 'spoke', 'speak']).length) return null;
  const most = asked[1] === 'most';
  const time = inTime(reading, found);
  if (time === false) return null;
  let low: Map<string, number>;
  let high: Map<string, number>;
  let backing: (names: string[]) => Entry[];
  if (time === null) {
    const everyone = new Map(people(found).map((person) => [person.name, person]));
    low = high = new Map([...everyone].map(([name, person]) => [name, person.messages]));
    backing = (names) => names.map((name) => (everyone.get(name) as Person).entry);
  } else {
    const counted = messagesBetween(found, time[1], time[2]);
    if (!counted) return null;
    ({ low, high } = counted);
    backing = () => counted.lines;
  }
  const names = [...low.keys()].filter((name) => isPerson(name) && (most || (high.get(name) as number) > 0));
  const order = most
    ? [...names].sort((a, b) => (low.get(b) as number) - (low.get(a) as number))
    : [...names].sort((a, b) => (high.get(a) as number) - (high.get(b) as number));
  const chosen = sure(order, low, high, most);
  if (!chosen.length || low.get(chosen[0]) === 0) return null;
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
const PLATFORMS: Record<string, string> = { facebook: 'Facebook post', instagram: 'Instagram post', twitter: 'X post', x: 'X post' };
const COUNTED_WORDS = new RegExp(
  `^(?:posts?|tweets?|notes?|events?|appointments?|ai|chatgpt|gpt|chats?|photos?|pictures?|messages?|texts?|calendar|${Object.keys(PLATFORMS).join('|')})$`,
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
  const platforms = new Set(reading.own.filter((word) => Object.prototype.hasOwnProperty.call(PLATFORMS, word)).map((word) => PLATFORMS[word]));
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
  const doing = {
    photos: 'I took the most photos',
    trips: 'I went on the most trips',
    posts: 'I wrote the most posts',
    messages: 'My chats had the most messages',
  }[what as 'photos' | 'trips' | 'posts' | 'messages'];
  if (tied.length > 1) return { text: `${doing} in ${joined(tied)}: ${thousands(top)} each.`, records: tied.flatMap((year) => records.get(year) ?? []) };
  const chosen = sure(order, low, high);
  let said = `${doing} in ${chosen[0]}: ${thousands(top)}.`;
  if (chosen.length > 1) said += ` Then ${joined(chosen.slice(1).map((year) => `${year} (${thousands(low.get(year) as number)})`))}.`;
  const backing = records.get(chosen[0]) ?? [];
  if (what !== 'photos') return { text: said, records: backing };
  // the months with the most photos first
  const taken = (entry: Entry) => number(((PHOTOS.exec(entry.text) ?? PHOTOS_YEAR.exec(entry.text)) as RegExpExecArray)[1]);
  return { text: said, records: [...backing].sort((a, b) => taken(b) - taken(a)) };
};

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

/** The summary of the first shape that fits, or null (answers.py: summarize). `found` are the records without chat
 * lines; `reading` is how ask.ts read the question. */
export function summarize(found: Entry[], reading: Reading): Summary | null {
  if (/[а-яё]/u.test(reading.text)) return null; // the sentences are English; a question in Russian is answered with the records alone
  for (const shape of SHAPES) {
    const said = shape(found, reading);
    if (said) return said;
  }
  return null;
}
