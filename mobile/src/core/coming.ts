// The dates of a year still to come that I already know, and nothing guessed: birthdays, with the age when a line of mine
// tells it; how many years it has been since something I wrote down ("Met Leo"), since someone and I first wrote, since a
// trip, a job or a move; the day a thousand days have passed since the big ones; and what I wrote down or put in my
// calendar for later. For the page My 2027 and for Ask ("What's coming in March?").
//
// The same rules as everything that comes up by itself: nobody who has died or whom I keep out of Today, no time I handle
// with care, no line about something hard, and nothing that is over by another line of mine (over.ts): no wedding after a
// divorce, no cat that has died. A date is here only when my data has it: when a chat starts where my copy
// of it starts, its first message says nothing about when we met, so it isn't one.
//
// Phone-only.

import { birthdayIn, maybeBirthday } from './birthdays.ts';
import { careWithin } from './chapters.ts';
import { dateKey, dateOff, datesOff } from './comesup.ts';
import { addDays, dayNumber, MONTH_NAMES, monthTitle, SHORT, span, thousands, when } from './dates.ts';
import { hurts, isDark } from './gentle.ts';
import { secret } from './secret.ts';
import { isEx, kinOf, relationOf } from './kin.ts';
import { firstDay } from './jobday.ts';
import { jobNews, type Wrote } from './newnews.ts';
import type { Life, Note } from './life.ts';
import { openings } from './letters.ts';
import { mineKey, said, type Mine } from './mine.ts';
import { plans } from './moments.ts';
import { wordOf } from './names.ts';
import { chatStarts } from './newer.ts';
import { ofParting, over, whoIn } from './over.ts';
import { shortName } from './person.ts';
import type { ToldHome, Trip } from './places.ts';
import type { FileLife } from './readers.ts';
import { myMessages } from './said.ts';
import { HEAVY, inCare, mayMention, namesGone, speaksToday } from './thisday.ts';
import { addMonths, endWith, personNamed, turning, upcoming, yearly, yearlyDates, type ChatEnds, type Coming } from './today.ts';
import * as ru from './words.ts';

export type Kind = 'birthday' | 'yearly' | 'since' | 'friend' | 'days' | 'trip' | 'work' | 'home' | 'plan' | 'calendar' | 'letter';

/** One date of the year: `day` is null when only its month is known, and `month` too for a plan for the whole `year`. */
export type Sure = Pick<Coming, 'key' | 'day' | 'text' | 'person' | 'who' | 'birthday' | 'plan' | 'from' | 'note' | 'born'> & {
  kind: Kind;
  month: string | null;
  year?: string;
  /** what a Russian sentence says of it after the day: «будет 6 лет: «Met Leo»» */
  ru: string;
  /** what it comes from, in a line: "Mar 14, 2021: Met Leo. At Anna's birthday party." */
  why: string;
  /** the first day of the trip it is about */
  trip: string | null;
  /** how much it matters beside the others, when only a few can be told */
  weight: number;
};

/** An event in the phone's calendar still to come (phone.ts: eventsAhead). */
export type Ahead = [day: string, title: string];

export type Known = {
  life: Life;
  files: FileLife;
  mine: Mine;
  today: string;
  ends?: ChatEnds;
  /** the homes I typed: a move read off my photos can be a month off, so those aren't here */
  homes?: ToldHome[];
  events?: Ahead[];
};

const NUMBERS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const years = (n: number) => `${NUMBERS[n] ?? thousands(n)} ${n === 1 ? 'year' : 'years'}`;
const yearsRu = (n: number) => `${n} ${ru.plural(n, 'год', 'года', 'лет')}`;

/** The numbers of years worth telling about anything: the first three, and every fifth. */
const tells = (n: number) => n <= 3 || n % 5 === 0;

const isLeap = (year: number) => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
/** The same day of each year between two days, with how many years it has been: Feb 29 is Feb 28 in other years. */
function each(date: string, from: string, until: string): { day: string; n: number }[] {
  const out: { day: string; n: number }[] = [];
  for (let year = Number(from.slice(0, 4)); year <= Number(until.slice(0, 4)); year += 1) {
    const rest = date.slice(4);
    const day = `${year}${rest === '-02-29' && !isLeap(year) ? '-02-28' : rest}`;
    if (day >= from.slice(0, day.length) && day <= until.slice(0, day.length)) out.push({ day, n: year - Number(date.slice(0, 4)) });
  }
  return out;
}

// ---------- what I wrote down ----------

/** How a note of mine starts when it tells of something that began: "Met Leo", "Moved in with Leo", "Adopted Pixel". */
const BEGAN = /^(?:i |we )?(?:met(?! (?:up|with|for|again|at|in|on)(?!\p{L}))|moved(?: (?:back|out|away|in|into|to|from|home|here|abroad|together|house|houses|apartments|flats))(?!\p{L})|adopted|started|began|joined|married|graduated|became|opened|launched|founded|planted|bought our|bought my|bought the|got (?:married|engaged|together|a dog|a cat|a puppy|a kitten|our|my first|the keys|the job)|(?:quit|stopped) (?:smoking|vaping)|came to|arrived in|ran my first|won|published|finished (?:my|the|school|college|university))(?!\p{L})/iu;
/** The ones about people and home, told every year and also in thousands of days. */
const BIG = /^(?:i |we )?(?:met(?! (?:up|with|for|again|at|in|on)(?!\p{L}))|moved in|adopted|married|got (?:married|engaged|together|a dog|a cat|a puppy|a kitten|our)|(?:quit|stopped) (?:smoking|vaping))(?!\p{L})/iu;
/** Of these the ones that say who is in my life: told first when only a few dates can be. */
const WHOM = /^(?:i |we )?(?:met(?! (?:up|with|for|again|at|in|on)(?!\p{L}))|married|got (?:married|engaged|together))(?!\p{L})|^(?:я |мы )?(?:познакомил|встретил|вышла замуж|женил|поженил|расписал|родил)/iu;
const FIRST = /^(?:my |our |the )?(?:first|last) \p{L}/iu;
const OURS = /^(?:my|our) \p{L}+$|^the day \p{L}/iu;
/** The same in Russian, where the note stays in its own words. */
const BEGAN_RU = /^(?:я |мы )?(?:познакомил|встретил|переехал|съехал|вышла замуж|женил|поженил|расписал|завел|завёл|взял|купил|устроил|начал|закончил|окончил|защитил|поступил|родил|бросил[аи]? курить|перв)/iu;
const BIG_RU = /^(?:я |мы )?(?:познакомил|встретил|вышла замуж|женил|поженил|расписал|съехал|завел|завёл|родил|бросил[аи]? курить)/iu;
/** Things that began and nobody wants counted. Together with what hurts and what is heavy (gentle.ts, thisday.ts). */
const NOT_THIS = new RegExp(
  `(?<!\\p{L})(?:${[
    // what went wrong
    'lost|broke\\p{L}*|failed|robbed|stolen|mugged|accident\\p{L}*|crash\\p{L}*|lawsuit|lawyer\\p{L}*|court|fight|fought|argu\\p{L}*|cheat\\p{L}*|separat\\p{L}*|bankrupt\\p{L}*|debt\\p{L}*|evict\\p{L}*|layoffs?|unemploy\\p{L}*|quit(?! (?:smoking|vaping))|resign\\p{L}*|redundan\\p{L}*|jail|prison|arrest\\p{L}*|police',
    // illness and what helps against it, and what a body goes through
    'diagnos\\p{L}*|therap\\p{L}*|chemo\\p{L}*|radiation|radio\\p{L}*therap\\p{L}*|dialysis|treatment\\p{L}*|medicat\\p{L}*|medicine|meds|pills?|antidepress\\p{L}*|insulin|dos(?:e|es|age)|inject\\p{L}*|surger\\p{L}*|operat\\p{L}+|hospi\\p{L}*|clinic\\p{L}*|rehab\\p{L}*|detox\\p{L}*|relaps\\p{L}*|overdos\\p{L}*|seizure\\p{L}*|stroke|heart attack|tumou?rs?|biops\\p{L}*|infect\\p{L}*|covid|quarantine|psych\\p{L}*|counsel\\p{L}*|support group|dementia|alzheimer\\p{L}*|pregnan\\p{L}*|ivf|ultrasound|due date|period',
    'sober|sobriety|drink\\p{L}*|drunk|alcohol\\p{L}*|gambl\\p{L}*|diet\\p{L}*|keto|fasting|weight|pounds',
    'потерял\\p{L}*|сломал\\p{L}*|авари\\p{L}*|украл\\p{L}*|суд|адвокат\\p{L}*|ссор\\p{L}*|расста\\p{L}+|разошлись|долг\\p{L}*|тюрьм\\p{L}*|полици\\p{L}*|арест\\p{L}*',
    'диагноз\\p{L}*|терапи\\p{L}*|химио\\p{L}*|облучени\\p{L}*|диализ\\p{L}*|лечени\\p{L}*|лекарств\\p{L}*|таблет\\p{L}*|антидепресс\\p{L}*|инсулин\\p{L}*|укол\\p{L}*|приступ\\p{L}*|инсульт\\p{L}*|инфаркт\\p{L}*|опухол\\p{L}*|ковид\\p{L}*|карантин\\p{L}*|психолог\\p{L}*|психиатр\\p{L}*|психотерап\\p{L}*|деменци\\p{L}*|беремен\\p{L}*|эко|узи|пить|диет\\p{L}*|похуде\\p{L}*',
  ].join('|')})(?!\\p{L})`,
  'iu',
);

/** A note's title as the end of "Six years since ...": "I met Leo", "my first day at Lumen", "our wedding". Null when it can't
 * be said so. */
export function sinceWhat(title: string): string | null {
  const said = title.trim().replace(/[.!…]+$/u, '').split(/:\s|\s[–-]\s/u)[0].trim();
  if (said.length > 60) return null;
  const low = `${said[0]?.toLowerCase() ?? ''}${said.slice(1)}`;
  if (/^(?:i|we) /iu.test(said)) return BEGAN.test(said) ? `${said[0].toUpperCase() === 'I' ? 'I' : 'we'}${said.slice(said.indexOf(' '))}` : null;
  if (BEGAN.test(said)) return `I ${low}`;
  if (FIRST.test(said)) return /^(?:my|our|the) /iu.test(said) ? low : `my ${low}`;
  return OURS.test(said) ? low : null;
}

/** A line of mine short enough for one row: itself, or its first sentence or clause. Null when even that is long. */
function inShort(title: string): string | null {
  const said = title.trim().replace(/[.!…]+$/u, '');
  if (said.length <= 70) return said;
  const [first] = said.split(/[.!?;:]\s|\s[–-]\s|,\s/u);
  return first.length >= 10 && first.length <= 70 ? first : null;
}

type Item = Sure;
const blank = { person: null, who: null, birthday: false, plan: false, from: null, note: null, trip: null } as const;

/** Whether a line may come up by itself: about nobody I keep out, nothing hard, no password, and from no time in care. */
export const fine = (mine: Mine, text: string) => !secret(text) && !hurts(text) && !HEAVY.test(text) && !NOT_THIS.test(text) && !ofParting(text) && mayMention(mine, text) && !namesGone(mine, text);

/** A line as one sentence, so that a name at its beginning is seen as a name too: "Rex learned to swim". */
const asOne = (text: string) => `… ${text.replace(/[.!?:\n]+/gu, ',')}`;

/** Whether a line of mine from that day tells of what has ended since, or names someone, or a pet, who has died since. */
export function isOver({ life, files, mine }: Known, day: string, text: string): boolean {
  const { died, ended } = over(life, files, mine);
  if (ended(day, text)) return true;
  return [...new Set([...whoIn(text), ...whoIn(asOne(text))])].some((name) => {
    const person = personNamed(life.people, name);
    const last = life.people.find((one) => one.name === person)?.last ?? '';
    return (person !== null && !speaksToday(mine, person)) || died([name], last > day ? last : day);
  });
}

/** Of the lines that are neither about people nor about home, this many a year and a month: things that began ("Started a
 * pottery class"), and anything else ("Dinner at the harbor, ten years ago"). A life with a thousand notes has one of those
 * for every other day, and nobody looks forward to a list of them. */
const SOME = { began: [12, 2], line: [6, 1] } as const;

function fromNotes(known: Known, from: string, until: string): Item[] {
  const { life, mine } = known;
  const out: Item[] = [];
  const some: { item: Item; sort: keyof typeof SOME; date: string; line: string; more: string }[] = [];
  // the careful rules for a wish not to live are slow: they read only what is about to be chosen
  const dark = (title: string, more: string) => isDark(title) || (!!more.trim() && isDark(more));
  const all: Note[] = [...life.months.values()].flatMap((month) => month.notes);
  for (const note of all) {
    const { date, title } = note;
    if (date.length < 7 || date > until) continue;
    const what = sinceWhat(title);
    const began = what !== null || BEGAN_RU.test(title);
    const big = BIG.test(title) || BIG_RU.test(title);
    const days = each(date, from, until).filter(({ n }) => n > 0 && (big || tells(n)) && (began || n % 5 === 0));
    const line = inShort(title);
    if (!line || (!days.length && !big) || inCare(mine, date) || yearly(title) || !fine(mine, `${title}. ${note.note ?? ''}`)) continue;
    if (date.length === 10 && maybeBirthday(title) && birthdayIn({ day: date, kind: 'my note', text: title }, () => true)) continue;
    if (life.trips.some((trip) => trip.start <= date && date <= trip.end)) continue; // the trip itself is told
    const why = `${when(date)}: ${title.trim().replace(/[.]+$/u, '')}.${note.note?.trim() ? ` ${note.note.trim()}` : ''}`;
    const base = { ...blank, from: date.length === 10 ? date : null, why };
    const told = days.map(({ day, n }): Item => ({
      ...base, key: `since ${date} ${title} ${day}`, kind: 'since', day: day.length === 10 ? day : null, month: day.slice(0, 7),
      text: what ? `${years(n)} since ${what}` : `${line}, ${years(n).toLowerCase()} ago`,
      ru: `будет ${yearsRu(n)}: «${line}»`,
      weight: WHOM.test(title) ? 93 : (big ? 90 : began ? 60 : 50) + (n % 10 === 0 ? 3 : n % 5 === 0 ? 2 : n === 1 ? 1 : 0),
    }));
    if (!big) {
      some.push(...told.map((item) => ({ item, sort: began ? 'began' as const : 'line' as const, date, line: title, more: note.note ?? '' })));
      continue;
    }
    if (isOver(known, date, title) || dark(title, note.note ?? '')) continue;
    out.push(...told);
    if (date.length === 10) out.push(...rounds(date, from, until, (n) => (what ? `${n} since ${what}` : `${line}, ${n} ago`), `«${line}»`, { ...base, key: `days ${date} ${title}`, weight: 65 }));
  }
  const taken = new Map<string, number>();
  for (const { item, sort, date, line, more } of some.sort((a, b) => b.item.weight - a.item.weight || (a.item.key < b.item.key ? -1 : 1))) {
    const year = item.month?.slice(0, 4);
    const [inYear, inMonth] = [taken.get(`${sort} ${year}`) ?? 0, taken.get(`${sort} ${item.month}`) ?? 0];
    if (inYear >= SOME[sort][0] || inMonth >= SOME[sort][1] || isOver(known, date, line) || dark(line, more)) continue;
    taken.set(`${sort} ${year}`, inYear + 1);
    taken.set(`${sort} ${item.month}`, inMonth + 1);
    out.push(item);
  }
  return out;
}

/** The days a thousand, two, three, five and ten thousand days have passed: nobody counts these, and it's a reason to call. */
function rounds(date: string, from: string, until: string, text: (days: string) => string, what: string, base: Omit<Item, 'kind' | 'day' | 'month' | 'text' | 'ru'>): Item[] {
  return [1000, 2000, 3000, 5000, 7000, 10000, 15000, 20000].flatMap((n): Item[] => {
    const day = addDays(date, n);
    if (day < from || day > until) return [];
    return [{ ...base, key: `${base.key} ${n}`, kind: 'days', day, month: day.slice(0, 7), text: text(`${thousands(n)} days`), ru: `будет ${ru.thousandsRu(n)} дней: ${what}` }];
  });
}

// ---------- people ----------

const CLOSEST = 8; // of the people I write with now, this many
const FRESH = 60; // days: a chat that begins this soon after my copy of it does may have begun before

/** The first message with the people I write with most now. Not with family, whom I didn't meet in a chat, and not with
 * someone a note of mine says I met. */
function fromChats({ life, files, mine, ends = null }: Known, from: string, until: string, notes: Item[]): Item[] {
  const { ended } = over(life, files, mine);
  const starts = chatStarts(files, life.people);
  const end = endWith(life.people, ends);
  const met = notes.filter(({ kind }) => kind === 'since').map(({ why }) => why.toLowerCase());
  const family = (name: string) => !!kinOf(wordOf(name)) || !!relationOf(said(mine, mineKey.personIs(name)) ?? '');
  const close = life.people
    .filter((p) => !p.group && !p.name.startsWith('an unknown ') && p.messages >= 50 && p.first.length === 10 && p.last >= addMonths(end(p.name), -6))
    .sort((a, b) => b.messages - a.messages)
    .slice(0, CLOSEST);
  return close.flatMap((p, place): Item[] => {
    const began = starts(p.name);
    if (!speaksToday(mine, p.name) || inCare(mine, p.first) || family(p.name) || (began && p.first < addDays(began, FRESH))) return [];
    const name = shortName(p, life.people);
    if (isEx(said(mine, mineKey.personIs(p.name)) ?? '') || ended(p.first, `Met with ${wordOf(p.name)}`)) return [];
    if (met.some((why) => new RegExp(`(?<!\\p{L})${name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'u').test(why))) return [];
    const base = { ...blank, person: p.name, who: name, from: p.first, why: `Our first message here is from ${when(p.first)}.` };
    const since = `since ${name} and I first wrote to each other`;
    const first = `первое сообщение, ${ru.personRu(name)}`;
    return [
      ...each(p.first, from, until).filter(({ n }) => n > 0 && (place < 3 || tells(n))).map(({ day, n }): Item => ({
        ...base, key: `friend ${p.name} ${day}`, kind: 'friend', day, month: day.slice(0, 7), text: `${years(n)} ${since}`,
        ru: `будет ${yearsRu(n)} с первого сообщения: ${ru.personRu(name)}`, weight: 75 - place,
      })),
      ...(place < 3 ? rounds(p.first, from, until, (days) => `${days} ${since}`, first, { ...base, key: `days ${p.name}`, weight: 55 }) : []),
    ];
  });
}

// ---------- trips, jobs and moves ----------

const TRIPS = 6; // in one year, the ones with the roundest numbers and then the longest

/** What a trip is called: its country when it went around one that isn't home, else its first town. */
export function tripName(trip: Pick<Trip, 'places' | 'countries' | 'days'>, home: string | undefined): string {
  const [country] = trip.countries;
  return trip.countries.length === 1 && country && country !== home && trip.days >= 7 && trip.places.length > 1 ? country : trip.places.length > 1 && trip.days < 7 && trip.places.length === 2 ? `${trip.places[0]} and ${trip.places[1]}` : (trip.places[0] ?? country ?? '');
}

function fromTrips(known: Known, from: string, until: string): Item[] {
  const { life, mine } = known;
  const all = life.trips.flatMap((trip): { item: Item; n: number; days: number }[] => {
    if (!trip.places.length || trip.days < 2 || careWithin(mine, trip.start, trip.end) || (trip.note && (!fine(mine, trip.note) || isOver(known, trip.start, trip.note)))) return [];
    const home = life.homes.get(trip.start.slice(0, 7));
    const name = tripName(trip, home ? life.countryOf(home) : undefined);
    if (!name) return [];
    return each(trip.start, from, until).filter(({ n }) => n > 0 && tells(n)).map(({ day, n }) => ({
      n, days: trip.days,
      item: {
        ...blank, key: `trip ${trip.start} ${day}`, kind: 'trip', day, month: day.slice(0, 7), text: `${years(n)} since ${name}`,
        ru: `будет ${yearsRu(n)} с поездки: ${name.split(' and ').map(ru.placeRu).join(' и ')}`, from: trip.start, trip: trip.start,
        why: `${span(trip.start, trip.end)}: ${trip.note ? trip.note.replace(/[.]+$/u, '') : trip.places.slice(0, 4).join(', ')}.`,
        weight: n % 5 === 0 ? 68 : 58,
      },
    }));
  });
  return all.sort((a, b) => Number(b.n % 5 === 0) - Number(a.n % 5 === 0) || Number(b.n === 1) - Number(a.n === 1) || b.days - a.days).slice(0, TRIPS).map(({ item }) => item);
}

/** My own lines of the month a job began and the ones beside it: the first day there is in them. */
function linesAround({ life, files }: Known, month: string): { day: string; text: string }[] {
  return [addMonths(`${month}-01`, -1).slice(0, 7), month, addMonths(`${month}-01`, 1).slice(0, 7)].flatMap((at) => {
    const notes = life.months.get(at)?.notes ?? [];
    return [...notes.map(({ date, title }) => ({ day: date, text: title })), ...[...(files.diary.get(at) ?? []), ...(files.stories.get(at) ?? [])].map(([day, text]) => ({ day, text })), ...(files.posts.get(at) ?? []).map(([day, , text]) => ({ day, text }))];
  });
}

/** What I wrote until today, for `jobNews`. */
function wroteSoFar({ life, files, today }: Known): Wrote[] {
  return [...[...life.months.values()].flatMap(({ notes }) => notes.map(({ date, title, note }) => ({ day: date, text: note ? `${title}\n${note}` : title }))), ...[...files.diary.values()].flat().map(([day, text]) => ({ day, text }))]
    .filter(({ day }) => day && day <= today.slice(0, day.length));
}

/** Jobs: "Three years since I started at Lumen Studio", on the day a line of mine tells, as Ask says it (jobday.ts), or by the
 * month LinkedIn has. One I left counts only in round numbers. */
function fromWork(known: Known, from: string, until: string, notes: Item[]): Item[] {
  const { files, mine } = known;
  // what a note of mine says of that very month: its key begins with "since 2024-06"
  const noted = new Set(notes.flatMap(({ kind, key, why }) => (kind === 'since' && /(?<!\p{L})(?:started|began|joined|first day|job|work)(?!\p{L})/iu.test(why) ? [key.slice(6, 13)] : [])));
  const left = new Set([...files.work.values()].flat().flatMap(([, text]) => /^Left (.+)$/.exec(text)?.[1] ?? []));
  // a line of mine says I left the job my data still thinks I have ("Lost my job at Lumen"), after the month it began
  let wrote: Wrote[] | null = null;
  const lost = (company: string, month: string) => !left.has(company) && jobNews((wrote ??= wroteSoFar(known)), company, month)?.at === null;
  return [...files.work.values()].flat().flatMap(([month, text]): Item[] => {
    const at = /^Started as (.+) at (.+)$|^Started at (.+)$/.exec(text);
    const company = at?.[2] ?? at?.[3];
    if (!company || month.length < 7 || inCare(mine, month) || !fine(mine, company)) return [];
    const first = firstDay(month.slice(0, 7), company, linesAround(known, month.slice(0, 7)).filter(({ day }) => day.length === 10 && !inCare(mine, day)))?.day;
    if (lost(company, month.slice(0, 7))) return []; // no day to be reminded of, after I wrote that I lost it
    return each(first ?? month.slice(0, 7), from, until).filter(({ n }) => n > 0 && !noted.has(month.slice(0, 7)) && (left.has(company) ? n % 10 === 0 : tells(n))).map(({ day, n }): Item => ({
      ...blank, key: `work ${company} ${day.slice(0, 7)}`, kind: 'work', day: first ? day : null, month: day.slice(0, 7), from: first ?? null, text: `${years(n)} since I started at ${company}`, ru: `будет ${yearsRu(n)} с начала работы: ${company}`,
      why: `${files.read.has('LinkedIn positions') ? 'LinkedIn says' : 'My list of jobs says'} I started in ${monthTitle(month)}${at?.[1] ? ` as ${at[1]}` : ''}.`, weight: 62,
    }));
  });
}

function fromHomes({ mine, homes = [] }: Known, from: string, until: string): Item[] {
  const first = homes.map((home) => home.from).sort()[0];
  return homes.flatMap((home): Item[] => {
    if (home.from.length < 7 || home.from === first || inCare(mine, home.from) || !fine(mine, home.place)) return []; // the first one I named is where I began
    return each(home.from, from, until).filter(({ n }) => n > 0 && (home.until ? n % 10 === 0 : tells(n))).map(({ day, n }): Item => ({
      ...blank, key: `home ${home.place} ${day}`, kind: 'home', day: day.length === 10 ? day : null, month: day.slice(0, 7), text: `${years(n)} since I moved to ${home.place}`,
      ru: `будет ${yearsRu(n)} с переезда: ${ru.placeRu(home.place)}`, why: `I said I lived in ${home.place} from ${when(home.from)}.`, weight: 64,
    }));
  });
}

// ---------- all of them ----------

const FROM_WORDS: Record<string, string> = { contact: 'my contacts', calendar: 'my calendar', 'my note': 'a note of mine', chat: 'what I wrote to them' };

/** The birthdays and yearly dates, which read every line: once per life. */
const datesOf = new WeakMap<Life, Coming[]>();
function yearlyOf({ life, files, today }: Known): Coming[] {
  let dates = datesOf.get(life);
  if (!dates) datesOf.set(life, (dates = yearlyDates(life, today, myMessages(files), files.me)));
  return dates;
}

/** My own birthday, when my calendar or a note of mine says it: "My birthday". */
function myBirthday(life: Life): string | null {
  for (const month of life.months.values()) {
    for (const [day, text] of month.calendar) if (maybeBirthday(text) && birthdayIn({ day, kind: 'calendar', text }, () => false)?.how === 'mine') return day;
    for (const note of month.notes) if (note.date.length === 10 && maybeBirthday(note.title) && birthdayIn({ day: note.date, kind: 'my note', text: note.title }, () => false)?.how === 'mine') return note.date;
  }
  return null;
}

/**
 * Every date between two days still to come that I already know, in their order; the ones known only by their month come
 * first in it. `born` is the year I was born, for my own birthday. `hidden`: also those I took off.
 */
export function sureDates(known: Known, from: string, until: string, born: string | null = null, hidden = false): Sure[] {
  const { life, files, mine, today } = known;
  const start = from > today ? from : today;
  if (start > until) return [];
  const again = yearlyOf(known).flatMap((item): Coming[] => {
    if (!item.from) return [];
    return each(item.from, start, until).map(({ day }) => ({ ...item, day, key: `${item.key} ${day}` }));
  });
  // whose birthday: my family's, then of the people I write with most, then anyone's in my chats, then the rest of my contacts
  const most = [...life.people].filter(({ group }) => !group).sort((a, b) => b.messages - a.messages).slice(0, CLOSEST).map(({ name }) => name);
  const closeness = ({ person, who }: Coming) => (kinOf(wordOf(who ?? '')) || kinOf(wordOf(person ?? '')) || (person && relationOf(said(mine, mineKey.personIs(person)) ?? '')) ? 95 : person && most.includes(person) ? 94 : person ? 74 : 56);
  const birthdays = upcoming(life, start, Infinity, undefined, undefined, again, mine, until).filter(({ plan }) => !plan).map((item): Item => {
    const text = item.birthday ? turning(item.text.replace(/ turns \d+$/, "'s birthday"), item.born, item.day as string) : item.text;
    const age = item.born ? Number((item.day as string).slice(0, 4)) - item.born : 0;
    const name = item.person ? shortName({ name: item.person, group: false }, life.people) : (item.who ?? '');
    return {
      key: item.key, day: item.day, person: item.person, who: item.who, birthday: item.birthday, plan: false, from: item.from, note: null, trip: null, ...(item.born ? { born: item.born } : {}),
      kind: item.birthday ? 'birthday' : 'yearly', month: (item.day as string).slice(0, 7), text,
      ru: item.birthday && name ? `день рождения: ${ru.personRu(name)}${age ? `, ${yearsRu(age)}` : ''}` : `«${item.text}»`,
      why: item.by === 'contact' ? 'From my contacts.' : item.from ? `From ${FROM_WORDS[item.by ?? ''] ?? 'a post of mine'}, ${when(item.from)}.` : '',
      weight: item.birthday ? closeness(item) + (age && age % 10 === 0 ? 4 : age ? 1 : 0) : 93,
    };
  });
  const own = myBirthday(life);
  const mineToo = own ? each(own, start, until).map(({ day }): Item => {
    const age = born ? Number(day.slice(0, 4)) - Number(born) : 0;
    return { ...blank, key: `mine ${day}`, kind: 'birthday', day, month: day.slice(0, 7), birthday: true, who: 'me', from: own, text: age > 0 ? `I turn ${age}` : 'My birthday', ru: age > 0 ? `мне ${yearsRu(age)}` : 'мой день рождения', why: '', weight: 94 };
  }) : [];
  const notes = fromNotes(known, start, until);
  const later = plans(life, today).filter((note) => !yearly(note.title) && !inCare(mine, note.date) && mayMention(mine, note.title) && !namesGone(mine, note.title))
    .filter(({ date }) => date >= start.slice(0, date.length) && date <= until.slice(0, date.length))
    .map((note): Item => ({
      ...blank, key: `plan ${note.id}`, kind: 'plan', day: note.date.length === 10 ? note.date : null, month: note.date.length >= 7 ? note.date.slice(0, 7) : null, year: note.date.slice(0, 4), plan: true, note: note.id,
      text: note.title, ru: note.title, why: secret(note.note) ? '' : note.note.trim(), weight: 100, // the plan stays: a tap opens all of it
    }));
  const told = new Set([...birthdays, ...later].map(({ day, text }) => `${day} ${text.toLowerCase()}`));
  // the phone's own calendar, and what a calendar file I added has ahead (Google Calendar's copy); the same event in both is there once
  const fromFile = [...files.calendar.values()].flat().filter(([day]) => day.length === 10 && day > today);
  const events = [...new Map([...fromFile.map(([day, title]): [string, string, string] => [day, title, 'From my calendar.']), ...(known.events ?? []).map(([day, title]): [string, string, string] => [day, title, 'From the calendar on this phone.'])]
    .map((one) => [`${one[0]} ${one[1].toLowerCase()}`, one])).values()];
  const calendar = events.filter(([day, title]) => day >= start && day <= until && !told.has(`${day} ${title.toLowerCase()}`) && !yearly(title) && mayMention(mine, title) && !namesGone(mine, title) && !inCare(mine, day))
    .map(([day, title, why]): Item => ({ ...blank, key: `calendar ${day} ${title}`, kind: 'calendar', day, month: day.slice(0, 7), text: title, ru: title, why, weight: 80 }));
  const mail = openings(mine, today).filter(({ day }) => day >= start && day <= until && !inCare(mine, day))
    .map(({ id, day, why }): Item => ({ ...blank, key: `letter ${id}`, kind: 'letter', day, month: day.slice(0, 7), text: 'My letter to myself opens', ru: 'откроется моё письмо себе', why, weight: 72 }));
  const whole = ({ day, month }: Item) => day !== null || month === null || until >= addDays(addMonths(`${month}-01`, 1), -1);
  const all = [...birthdays, ...mineToo, ...notes, ...fromChats(known, start, until, notes), ...fromTrips(known, start, until), ...fromWork(known, start, until, notes), ...fromHomes(known, start, until), ...later, ...calendar, ...mail];
  const at = (one: Item) => one.day ?? one.month ?? '';
  return all.filter((one) => whole(one) && (hidden || !dateOff(mine, one.key))).sort((a, b) => (at(a) < at(b) ? -1 : at(a) > at(b) ? 1 : b.weight - a.weight || (a.text < b.text ? -1 : 1)));
}

/** How the page says the dates I hid that are still in my data, by what puts each back (comesup.ts: datesOff). */
export function hiddenDates(known: Known, born: string | null = null): Map<string, string> {
  const year = Number(known.today.slice(0, 4));
  const out = new Map<string, string>();
  if (!datesOff(known.mine).length) return out;
  for (const date of sureDates(known, `${year}-01-01`, `${year + 1}-12-31`, born, true)) if (dateOff(known.mine, date.key) && !out.has(dateKey(date.key))) out.set(dateKey(date.key), date.text);
  return out;
}

// ---------- the page and its words ----------

/** The year the page opens on: this one, and from November the next. */
export const yearComing = (today: string): string => String(Number(today.slice(0, 4)) + (Number(today.slice(5, 7)) >= 11 ? 1 : 0));

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** "Sunday, March 14", "March", or "Some time in 2027". */
export function onDay({ day, month }: Pick<Sure, 'day' | 'month'>, year: string): string {
  if (day) return `${DAYS[(((dayNumber(day) + 4) % 7) + 7) % 7]}, ${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;
  return month ? `Some time in ${MONTH_NAMES[Number(month.slice(5, 7)) - 1]}` : `Some time in ${year}`;
}

/** The same beside a little calendar page that has the month and the day on it already: "Sunday". */
export const weekdayOf = (date: Pick<Sure, 'day' | 'month'>, year: string): string => onDay(date, year).split(',')[0];

/** The dates by month: a plan for the whole year first, under no month. */
export function byMonth(dates: Sure[]): { month: string | null; dates: Sure[] }[] {
  const out: { month: string | null; dates: Sure[] }[] = [];
  for (const one of dates) {
    const last = out[out.length - 1];
    if (last && last.month === one.month) last.dates.push(one);
    else out.push({ month: one.month, dates: [one] });
  }
  return out;
}

/** Every month of a year with its dates, also the ones that have none; of this year only from this month on. */
export function allMonths(dates: Sure[], year: string, today: string): { month: string | null; dates: Sure[] }[] {
  const some = byMonth(dates);
  const out = some.filter(({ month }) => month === null);
  for (let n = 1; n <= 12; n += 1) {
    const month = `${year}-${String(n).padStart(2, '0')}`;
    if (month >= today.slice(0, 7)) out.push(some.find((one) => one.month === month) ?? { month, dates: [] });
  }
  return out;
}

const AGO = /^(.+), (\S+ (?:years?|days)) ago$/u; // a line of mine that can't be said as "since"
/** What comes after "79 days": "until Anna's birthday", "until Grandpa turns 94", "until it's six years since I met Leo". */
export function untilWords({ text }: Pick<Sure, 'text'>): string {
  const ago = AGO.exec(text);
  if (ago) return `until it's ${ago[2]} since “${ago[1]}”`;
  return / (?:years?|days) since /u.test(text) ? `until it's ${text[0].toLowerCase()}${text.slice(1)}` : `until ${text.replace(/^My letter/u, 'my letter')}`;
}

/** The first date with a day: how many days are left until it. "79 days until Anna's birthday". With `todayToo` a date of
 * today counts, with 0 days left. */
export function countdown(dates: Sure[], today: string, todayToo = false): { date: Sure; days: number } | null {
  const date = dates.find((one) => one.day !== null && (one.day > today || (todayToo && one.day === today)));
  return date ? { date, days: dayNumber(date.day as string) - dayNumber(today) } : null;
}

const onMonth = (month: string) => MONTH_NAMES[Number(month.slice(5, 7)) - 1];
/** One date in a sentence: "Anna's birthday is on March 13", "On March 14 it's six years since I met Leo". */
function sentence({ kind, day, month, year, text, birthday }: Sure): string {
  const on = day ? `on ${onMonth(day)} ${Number(day.slice(8, 10))}` : `in ${month ? onMonth(month) : year}`;
  if (birthday) return / turns? \d+$/.test(text) ? `${text} ${on}` : `${text} is ${on}`;
  if (kind === 'yearly' || kind === 'plan') return `${text} is ${on}`;
  if (kind === 'letter') return `${capital(on)} ${text[0].toLowerCase()}${text.slice(1)}`;
  if (kind === 'calendar') return `${capital(on)} my calendar has “${text}”`;
  const ago = AGO.exec(text);
  return ago ? `${capital(on)}, “${ago[1]}” was ${ago[2]} ago` : `${capital(on)} it's ${text[0].toLowerCase()}${text.slice(1)}`;
}

function sentenceRu({ day, month, year, ru: text }: Sure): string {
  const on = day ? `${Number(day.slice(8, 10))} ${ru.OF_MONTHS[Number(day.slice(5, 7)) - 1]}` : month ? `в ${ru.IN_MONTHS[Number(month.slice(5, 7)) - 1]}` : `в ${year} году`;
  return `${capital(on)} ${text}`;
}

/** The dates to tell when only a few can be: the ones that matter most, and no more than two of a kind while there are others,
 * so that a life with many birthdays has more to it than birthdays. */
function telling(dates: Sure[], most: number): Set<Sure> {
  const all = [...dates].sort((a, b) => b.weight - a.weight);
  const of = new Map<Kind, number>();
  const first = all.filter(({ kind }) => of.set(kind, (of.get(kind) ?? 0) + 1).get(kind)! <= 2);
  return new Set([...first, ...all.filter((one) => !first.includes(one))].slice(0, most));
}

/** Of a month with many dates the ones that matter most, in their order: a page with everybody's birthday on it is read by
 * nobody. All of them when there are only a few more. */
export function mostOf(dates: Sure[], most = 6): Sure[] {
  if (dates.length <= most + 2) return dates;
  const some = telling(dates, most);
  return dates.filter((one) => some.has(one));
}

/** Some of the dates as sentences, in the order they come, and how many more there are: "Anna's birthday is on March 13. On
 * March 14 it's six years since I met Leo. And 9 more dates." They are the ones that matter most, or, asked what is `next`,
 * the nearest ones; the first `near` of them are said too, beside the ones that matter most: a list of this year that begins in the
 * middle of March and leaves out two dates before it looks wrong. With `more` off nothing is said of the others. Empty when there are none. */
export function saidDates(dates: Sure[], russian: boolean, { most = 4, next = false, more = true, near = 0 } = {}): string {
  if (!dates.length) return '';
  const some = next ? new Set(dates.slice(0, most)) : new Set([...dates.slice(0, near), ...telling(dates, most)]);
  const first = dates.filter((one) => some.has(one));
  const words = first.map((one) => `${capital(russian ? sentenceRu(one) : sentence(one))}.`).join(' ');
  const others = dates.length - first.length;
  if (!others || !more) return words;
  return `${words} ${russian ? `И ещё ${others} ${ru.plural(others, 'дата', 'даты', 'дат')}.` : `And ${others} more ${others === 1 ? 'date' : 'dates'}.`}`;
}
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The month and the day for the little calendar page of a row; only the month's name when the day isn't known. */
export const badge = ({ day, month }: Pick<Sure, 'day' | 'month'>): { month: string; day: string } | null =>
  day ? { month: SHORT[Number(day.slice(5, 7)) - 1], day: String(Number(day.slice(8, 10))) } : month ? { month: SHORT[Number(month.slice(5, 7)) - 1], day: '' } : null;
