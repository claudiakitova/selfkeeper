// Today, the page for this date: the date, this day in other years (thisday.ts), what's coming up (birthdays too),
// someone to get back in touch with, where my data ends, and the one next step in building my digital self. Also the
// questions and the example Ask can use (Today no longer shows them: asking lives on Me). Plain rules, so they can be
// tested.

import { addDays, count, dayNumber, joined, MONTH_NAMES, monthTitle, when } from './dates.ts';
import type { Entry } from './ask.ts';
import type { Life, Note, Person } from './life.ts';
import { comingUp, plans, type Replied } from './moments.ts';
import { firstName } from './person.ts';
import type { Next } from './progress.ts';
import { birthdayIn, birthdaysIn, byTrust, type BirthdayLine, type Found } from './birthdays.ts';
import { casefold } from './text.ts';
import { inCare } from './chapters.ts';
import { saidUnder, type Mine } from './mine.ts';
import { outOfTouch } from './people.ts';
import { mayMention, speaksToday } from './thisday.ts';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "Saturday, December 12" for "2026-12-12". */
export function dateLabel(today: string): string {
  const weekday = WEEKDAYS[(((dayNumber(today) + 4) % 7) + 7) % 7]; // Jan 1, 1970 was a Thursday
  return `${weekday}, ${MONTH_NAMES[Number(today.slice(5, 7)) - 1]} ${Number(today.slice(8, 10))}`;
}

/** "Good morning" from 5 to noon, "Good afternoon" until 5 pm, "Good evening" after that and through the night. */
export function greeting(hour: number, firstName?: string): string {
  const words = hour >= 5 && hour < 12 ? 'Good morning' : hour >= 12 && hour < 17 ? 'Good afternoon' : 'Good evening';
  return firstName ? `${words}, ${firstName}` : words;
}

// ---------- memories ----------

// This day, every year, and the memories built on it (Me shows the first), live in thisday.ts.
export { memories, type MemoryCard } from './thisday.ts';

/**
 * The daily question on Today, under On this day (it was on Me until Dec 21, 2026). Its name says what it is and never
 * echoes "Ask myself", the field where I ask. On Today it is light: Save and Not today. "I'd rather not say" is only on
 * the question's own page, with its bigger field. The question itself and what happens to my answer are
 * core/questions.ts's rules; this is only which choices each place offers.
 */
export const QUESTION_LABEL = 'One question for today';

/**
 * What "Keep Anna out of Today" does, in one line under its checkbox (Dec 21, 2026): the app never brings her up by
 * itself (Today, Me's memory and own sentence, the hard-day page, Something good, the daily question), and everywhere
 * I go or ask she shows like anyone else (My story, People, Me's "My people", What made me well, My life so far, Ask).
 */
export function keepOutLine(first: string): string {
  return `The app won’t bring ${first} up by itself. I can still find ${first} anywhere.`;
}
export function questionChoices(full: boolean): string[] {
  return full ? ['Save', 'Not today', 'I’d rather not say'] : ['Save', 'Not today'];
}

// ---------- questions ----------

/** Kinds of record that only count something: a month with only these isn't a month to ask about. */
const COUNTS = new Set(['messages', 'music', 'sleep', 'steps', 'mood', 'searches', 'watched', 'time', 'location history']);

const monthIndex = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;

/**
 * Whether a question may be offered about a year without my naming it: not a year I handle with care, and not a year
 * with a month in care either, since its answer would reach into that month. Asking by name is still answered (Ask).
 */
function yearOffered(mine: Mine, year: string): boolean {
  if (inCare(mine, year)) return false;
  for (const [time] of saidUnder(mine, 'care:')) if (time.length === 7 && time.startsWith(`${year}-`)) return false;
  return true;
}

/** Whether a trip may be offered by itself: none of its days in a year or month I handle with care. */
function tripOffered(mine: Mine, trip: { start: string; end: string }): boolean {
  for (let day = trip.start; day <= trip.end; day = addDays(day, 1)) if (inCare(mine, day)) return false;
  return true;
}

/** People I wrote to one to one and haven't for over six months before the end of my data, most messages first. */
export function quiet(people: Person[], end: string, least = 50): Person[] {
  const before = addMonths(end, -6);
  return people
    .filter((p) => !p.group && !p.name.startsWith('an unknown ') && p.messages >= least && p.last < before)
    .sort((a, b) => b.messages - a.messages);
}

/**
 * Every question the two chips under the Ask field can ask, each kind in its own list, built from this life only, so
 * Ask always has records for them: the same month one to five years back, who I talked to most in a year, where I was
 * in a summer, what I listened to in a month, when I last talked to someone I haven't for a long time, and what
 * happened in a year. `found` are the records of my life (ask.ts: records). Never about someone I marked gone or quiet,
 * or a year or month I handle with care (`mine`).
 */
export function questionKinds(life: Life, found: Entry[], today: string, mine: Mine = {}): string[][] {
  const thisYear = Number(today.slice(0, 4));
  const mm = today.slice(5, 7);
  const monthName = MONTH_NAMES[Number(mm) - 1];
  const past = (year: number) => year < thisYear;
  const end = dataEnd(life, today);
  const happened = new Set(found.filter((entry) => entry.day.length >= 7 && !COUNTS.has(entry.kind)).map((entry) => entry.day.slice(0, 7)));

  const sameMonth: string[] = [];
  for (let back = 1; back <= 5; back++) {
    if (happened.has(`${thisYear - back}-${mm}`) && !inCare(mine, `${thisYear - back}-${mm}`)) sameMonth.push(`What did I do in ${monthName} ${thisYear - back}?`);
  }

  const years = life.years.filter((y) => past(Number(y.year)) && yearOffered(mine, y.year));
  const talked = years
    .filter((y) => y.months.some((m) => m.talk.filter(([name]) => !name.endsWith(' (group)')).length >= 2))
    .map((y) => `Who did I talk to most in ${y.year}?`);

  const summers = years
    .filter((y) => y.months.some((m) => ['06', '07', '08'].includes(m.month.slice(5, 7)) && (m.places.length || m.visited.length)))
    .map((y) => `Where was I in the summer of ${y.year}?`);

  // one month a year: this month, or the nearest one of that year with music
  const music: string[] = [];
  for (const y of years) {
    const months = y.months.filter((m) => m.music.length && !inCare(mine, m.month)).map((m) => m.month);
    if (!months.length) continue;
    const month = [...months].sort((a, b) => Math.abs(Number(a.slice(5)) - Number(mm)) - Math.abs(Number(b.slice(5)) - Number(mm)))[0];
    music.push(`What was I listening to in ${monthTitle(month)}?`);
  }

  const lost = end
    ? quiet(life.people, end, 20)
        .filter((p) => !outOfTouch(mine, p.name) && !inCare(mine, p.last))
        .slice(0, 3)
        .map((p) => `When did I last talk to ${p.name}?`)
    : [];

  const happenedIn = years.filter((y) => y.months.some((m) => happened.has(m.month))).map((y) => `What happened in ${y.year}?`);

  // the oldest first in each list, so the ones furthest back come first
  return [sameMonth, talked, summers, music, lost, happenedIn].map((list, i) => (i === 0 || i === 4 ? list : [...list].reverse())).filter((list) => list.length);
}

/** Every question in the order the days go through them: one of each kind in turn. */
export function questionPool(life: Life, found: Entry[], today: string, mine: Mine = {}): string[] {
  const kinds = questionKinds(life, found, today, mine);
  const pool: string[] = [];
  for (let i = 0; kinds.some((list) => i < list.length); i++) for (const list of kinds) if (i < list.length) pool.push(list[i]);
  return pool;
}

/** Things that happen once in a month of my life, kept by month: what happened, who I talked to, what I played. */
type Months = { happened: Set<string> };

/** Every item of one list in turn with the others: the first of each, then the second of each... */
function interleave(lists: string[][]): string[] {
  const out: string[] = [];
  for (let i = 0; lists.some((list) => i < list.length); i++) for (const list of lists) if (i < list.length) out.push(list[i]);
  return out;
}

/**
 * The questions about my life near a day of the year, all from this month in other years: the first message with
 * someone I met in this month, a trip that started in it, who I talked to most in this month of each year, what I did
 * in it, and what I listened to. The latest year first, one kind after another. Only what this life has records for,
 * and nothing about someone I marked gone or quiet or a time I handle with care (`mine`).
 */
export function monthQuestions(life: Life, months: Months, today: string, mine: Mine = {}): string[] {
  const thisYear = Number(today.slice(0, 4));
  const mm = today.slice(5, 7);
  const monthName = MONTH_NAMES[Number(mm) - 1];
  const firsts = life.people
    .filter(
      (p) =>
        !p.group && !p.name.startsWith('an unknown ') && p.messages >= 20 && p.first.slice(5, 7) === mm && Number(p.first.slice(0, 4)) < thisYear &&
        !outOfTouch(mine, p.name) && !inCare(mine, p.first),
    )
    .sort((a, b) => b.messages - a.messages)
    .slice(0, 3)
    .map((p) => `When did I first talk to ${p.name}?`);
  const trips = life.trips
    .filter((t) => t.start.slice(5, 7) === mm && Number(t.start.slice(0, 4)) < thisYear && tripOffered(mine, t))
    .reverse()
    .map((t) => `What did I do in ${t.places[0]} in ${t.start.slice(0, 4)}?`);
  const talked: string[] = [];
  const did: string[] = [];
  const music: string[] = [];
  for (const y of [...life.years].reverse()) {
    if (Number(y.year) >= thisYear) continue;
    const month = life.months.get(`${y.year}-${mm}`);
    if (!month || inCare(mine, month.month)) continue;
    if (month.talk.filter(([name]) => !name.endsWith(' (group)')).length >= 2) talked.push(`Who did I talk to most in ${monthName} ${y.year}?`);
    if (months.happened.has(month.month)) did.push(`What did I do in ${monthName} ${y.year}?`);
    if (month.music.length) music.push(`What was I listening to in ${monthName} ${y.year}?`);
  }
  return interleave([firsts, trips, talked, did, music]);
}

/** How many days back the questions are worked out, so today's two are never yesterday's. */
const QUESTION_DAYS = 7;

/**
 * The two questions under the Ask field today. They are about this month in other years (monthQuestions), each day the
 * next two in turn, so two days in a row never ask the same one and a month goes through them all; a life with too few
 * of those also asks the general ones (questionPool). Never one of yesterday's.
 */
export function dailyQuestions(life: Life, found: Entry[], today: string, n = 2, mine: Mine = {}): string[] {
  const months: Months = { happened: new Set(found.filter((entry) => entry.day.length >= 7 && !COUNTS.has(entry.kind)).map((entry) => entry.day.slice(0, 7))) };
  const pools = new Map<string, string[]>();
  const poolOf = (day: string) => {
    let pool = pools.get(day.slice(0, 7));
    if (!pool) {
      pool = monthQuestions(life, months, day, mine);
      if (pool.length < n * 2) for (const q of questionPool(life, found, day, mine)) if (!pool.includes(q)) pool.push(q);
      pools.set(day.slice(0, 7), pool);
    }
    return pool;
  };
  let before: string[] = [];
  for (let back = QUESTION_DAYS; back >= 0; back--) {
    const day = addDays(today, -back);
    const pool = poolOf(day);
    if (pool.length <= n) {
      before = pool;
      continue;
    }
    const start = (((dayNumber(day) * n) % pool.length) + pool.length) % pool.length;
    const picked: string[] = [];
    for (let i = 0; i < pool.length && picked.length < n; i++) {
      const q = pool[(start + i) % pool.length];
      if (!before.includes(q)) picked.push(q);
    }
    before = picked;
  }
  return before;
}

// ---------- one question with its answer ----------

/**
 * Questions Ask answers with a sentence from my own numbers, for the example under the Ask field: who I talked to most,
 * my trips, my photos, when I first wrote to the people I talk to most, who I talked to most in a year. Only the ones
 * this life has the records for. Never naming someone I marked gone or quiet, or a year, month or trip in a time I
 * handle with care (`mine`).
 */
export function exampleQuestions(life: Life, today: string, mine: Mine = {}): string[] {
  const people = life.people.filter((p) => !p.group && !p.name.startsWith('an unknown ') && !outOfTouch(mine, p.name)).slice(0, 3);
  const most = people.length >= 2 ? ['Who did I talk to most?'] : [];
  const first = life.trips[0];
  const last = life.trips[life.trips.length - 1];
  const trips = life.trips.length
    ? [
        ...(tripOffered(mine, first) ? ['What was my first trip?'] : []),
        ...(tripOffered(mine, last) ? ['What was my last trip?'] : []),
        ...(life.trips.length > 1 ? ['How many trips did I take?'] : []),
      ]
    : [];
  const firsts = people.filter((p) => !inCare(mine, p.first)).map((p) => `When did I first talk to ${p.name}?`);
  const photos = life.photos ? ['How many photos do I have?'] : [];
  const years = life.years
    .filter((y) => Number(y.year) < Number(today.slice(0, 4)) && yearOffered(mine, y.year) && y.months.some((m) => m.talk.filter(([name]) => !name.endsWith(' (group)')).length >= 2))
    .reverse()
    .map((y) => `Who did I talk to most in ${y.year}?`);
  return interleave([most, firsts, trips, years, photos]);
}

/**
 * One question with its answer for today, from my own numbers (answers.ts through ask.ts: summary): "Who did I talk to
 * most?" and "I wrote most with Anna Berg: 1,240 messages." Another question each day, never one of `avoid` (the two
 * questions under the field). `answerOf` gives the sentence, or null when Ask has none; at most four are tried. Null when
 * none has an answer.
 */
export function askExample(
  life: Life,
  today: string,
  answerOf: (question: string) => string | null,
  avoid: string[] = [],
  mine: Mine = {},
): { question: string; answer: string } | null {
  const pool = exampleQuestions(life, today, mine).filter((q) => !avoid.includes(q));
  if (!pool.length) return null;
  const start = ((dayNumber(today) % pool.length) + pool.length) % pool.length;
  for (let i = 0; i < Math.min(4, pool.length); i++) {
    const question = pool[(start + i) % pool.length];
    const said = answerOf(question);
    if (said) return { question, answer: firstSentence(said) };
  }
  return null;
}

/** The first sentence of an answer: "I wrote most with Anna Berg: 1,240 messages." of a longer one. "Apr 5 to 18, 2025,
 * 14 days." stays whole: a sentence ends at a full stop before a capital letter. */
export function firstSentence(text: string): string {
  const cut = /[.!?](?=\s+\p{Lu})/u.exec(text);
  return cut ? text.slice(0, cut.index + 1) : text.trim();
}

// ---------- coming up ----------

/** "today", "tomorrow", "in 5 days", "in 3 weeks", "in 3 months", "in 2 years": how soon, since the date itself is on
 * the tile beside it. */
export function howSoon(day: string, today: string): string {
  const n = dayNumber(day) - dayNumber(today);
  if (n <= 0) return n === 0 ? 'today' : when(day);
  if (n === 1) return 'tomorrow';
  if (n < 14) return `in ${n} days`;
  if (n < 60) return `in ${Math.round(n / 7)} weeks`;
  const months = Math.round(n / 30.44);
  if (months < 12) return `in ${months} months`;
  return `in ${count(Math.max(1, Math.round(n / 365.25)), 'year')}`;
}

/** What comes back every year: birthdays and anniversaries, as words in any case, in English and Russian. */
const YEARLY = /(?<![\p{L}\p{N}_])(?:birthday|bday|anniversary|(?:день|дня|днём|днем)\s+рождения|др|годовщин\p{L}*|юбиле\p{L}*)(?![\p{L}\p{N}_])/iu;
const NAMED = /^\s*(\p{Lu}[\p{L}-]*(?:\s+\p{Lu}[\p{L}-]*)?)['’]s\s+(?:birthday|bday)(?![\p{L}\p{N}_])/u;
const NAMED_RU = /(?<![\p{L}\p{N}_])(?:(?:день|дня|днём|днем)\s+рождения|др)\s+(\p{Lu}[\p{L}-]*)/iu;

/** True when a line is about a date that comes back every year. */
export function yearly(text: string): boolean {
  return YEARLY.test(text);
}

/** A birthday or anniversary and its name: "Anna's birthday" for "Anna's birthday party", «День рождения Маши» for
 * «др Маши»; anything else as it is, with no name. */
export function yearlyText(text: string): { text: string; name: string | null } {
  const en = NAMED.exec(text);
  if (en) return { text: `${en[1]}'s birthday`, name: en[1] };
  const ru = NAMED_RU.exec(text);
  if (ru) return { text: `День рождения ${ru[1]}`, name: ru[1] };
  return { text: text.trim(), name: null };
}

/** The person in my chats with this first name, as a whole word: "Anna" finds Anna Berg. A Russian name may be in
 * another case («Маши» finds Маша). Never a group chat. */
export function personNamed(people: Person[], name: string): string | null {
  const said = casefold(name);
  const stem = (word: string) => (word.length > 3 ? word.slice(0, -1) : word);
  for (const person of people) {
    if (person.group) continue;
    const first = casefold(firstName(person));
    if (casefold(person.name) === said || first === said) return person.name;
  }
  if (!/\p{Script=Cyrillic}/u.test(name)) return null;
  for (const person of people) {
    if (person.group) continue;
    const first = casefold(firstName(person));
    if (stem(first) === stem(said) || first === stem(said)) return person.name;
  }
  return null;
}

/** The next time a month and day ("03-13") comes, from today on; Feb 29 comes on Feb 28 in other years. */
function nextTime(monthDay: string, today: string): string {
  for (const year of [Number(today.slice(0, 4)), Number(today.slice(0, 4)) + 1]) {
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const day = `${year}-${monthDay === '02-29' && !leap ? '02-28' : monthDay}`;
    if (day >= today) return day;
  }
  return `${Number(today.slice(0, 4)) + 1}-${monthDay}`;
}

export { greeted } from './birthdays.ts';

/**
 * Birthdays and anniversaries from my calendar and my notes, each once, on the next day they come. Birthdays follow the
 * one rule of birthdays.ts, the same as Ask and a person's page: "Anna's birthday" in my calendar, a post "Happy
 * birthday, Mom." on May 9, "Grandpa turned 90" in a note, and my own "Happy birthday!" in a chat with Anna once it is
 * on the same day in two years. A greeting somebody sent me never counts, and my own birthday is never guessed. A
 * person's birthday counts once, from the line I trust most (birthdays.ts: byTrust). `replies` are my replies in chats;
 * `me` my own names, folded.
 */
export function yearlyDates(life: Life, today: string, replies: Replied = [], me: Set<string> = new Set()): Coming[] {
  const lines: BirthdayLine[] = [];
  for (const month of life.months.values()) {
    for (const [day, text] of month.calendar) lines.push({ day, kind: 'calendar', text });
    for (const note of month.notes) if (note.date.length === 10) lines.push({ day: note.date, kind: 'my note', text: note.title });
    for (const [day, where, text] of month.posts) lines.push({ day, kind: `${where} post`, text });
  }
  for (const [day, person, , reply] of replies) lines.push({ day, kind: 'chat', text: reply, person });
  const asked = new Map<string, string | null>(); // a name → the person in my chats, worked out once
  const named = (name: string) => {
    if (!asked.has(name)) asked.set(name, personNamed(life.people, name));
    return asked.get(name) ?? null;
  };
  /** person (folded) → the best birthday found for them */
  const best = new Map<string, { told: Found; person: string | null }>();
  for (const told of birthdaysIn(lines, (name) => named(name) !== null)) {
    if (told.who === 'me' || me.has(casefold(told.who))) continue;
    const person = named(told.who);
    if (person && me.has(casefold(person))) continue;
    const key = casefold(person ?? told.who);
    const had = best.get(key);
    if (!had || byTrust(told, had.told) < 0) best.set(key, { told, person });
  }
  const seen = new Set<string>();
  const out: Coming[] = [];
  const dated = lines.filter((line) => line.kind === 'calendar' || line.kind === 'my note');
  for (const { day: date, text: said } of dated.sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))) {
    if (!yearly(said) || yearlyText(said).name || birthdayIn({ day: date, kind: 'calendar', text: said }, (name) => named(name) !== null)) continue;
    const { text } = yearlyText(said);
    const key = `t:${casefold(text)}:${date.slice(5)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const day = nextTime(date.slice(5), today);
    out.push({ key: `yearly${key}`, day, text, when: howSoon(day, today), plan: false, person: null, birthday: false, from: date, note: null });
  }
  for (const [key, { told, person }] of best) {
    const date = told.line.day;
    const day = nextTime(date.slice(5), today);
    const russian = told.line.kind !== 'chat' && /\p{Script=Cyrillic}/u.test(told.who) ? yearlyText(told.line.text) : null;
    const said = person
      ? `${firstName({ name: person, group: false })}'s birthday`
      : russian?.name
        ? russian.text
        : told.who === 'Sister' || told.who === 'Brother'
          ? `My ${told.who.toLowerCase()}'s birthday`
          : `${told.who}'s birthday`;
    out.push({ key: `birthday${key}`, day, text: said, when: howSoon(day, today), plan: false, person, birthday: true, from: date, note: null });
  }
  return out;
}

/** True when a trip that set off on `start` touches a year or month I handle with care on any of its days. */
function tripInCare(life: Life, start: string, mine: Mine): boolean {
  for (const trip of life.trips) {
    if (trip.start !== start) continue;
    for (let day = trip.start; day <= trip.end; day = addDays(day, 1)) if (inCare(mine, day)) return true;
  }
  return false;
}

/** True when a note's title tells a birthday (birthdays.ts): its anniversary is the birthday itself, not "4 years
 * since". */
function birthdayNote(life: Life, day: string, title: string): boolean {
  return birthdayIn({ day, kind: 'my note', text: title }, (name) => personNamed(life.people, name) !== null) !== null;
}

export type Coming = {
  key: string;
  /** the day on its tile; null for a plan known only by its month or year */
  day: string | null;
  text: string;
  /** how soon: "in 3 weeks", "plan · tomorrow" */
  when: string;
  plan: boolean;
  /** the person it's about, when one in my chats has that name: a tap opens their page */
  person: string | null;
  birthday: boolean;
  /** the day it happened (an anniversary) or was found (a birthday): a tap opens that day when there's no person */
  from: string | null;
  /** the note of a plan: a tap opens it to change */
  note: string | null;
};

/** How far ahead Coming up looks. */
export const AHEAD = 45;

/**
 * What's coming up, at most three: birthdays, anniversaries from my calendar, of my own notes and trips, and my plans,
 * the nearest first, all in the next 45 days, and the next birthday of someone living however far ("Anna's birthday, in
 * 3 months"). Nothing further than that. Today's anniversaries of notes and trips are left to This day, every year.
 * Someone I marked gone or quiet (`mine`) is never here: a gone person's birthday is a quiet day (thisday.ts), not a
 * reminder to write. Nothing from a year or month I handle with care either: no anniversary of a day in it (a trip that
 * touches it on any day), no plan in it, and a birthday found only there doesn't open that day. A line that names
 * someone I keep out of Today is not here either (thisday.ts: mayMention). `replies` and `me` are
 * for birthdays; `dates` is yearlyDates when it was already worked out.
 */
export function upcoming(
  life: Life,
  today: string,
  n = 3,
  replies: Replied = [],
  me: Set<string> = new Set(),
  dates: Coming[] = yearlyDates(life, today, replies, me),
  mine: Mine = {},
): Coming[] {
  const items: (Coming & { at: string })[] = [];
  for (const item of dates) {
    if (item.person && !speaksToday(mine, item.person)) continue;
    const cared = !!item.from && inCare(mine, item.from);
    // a birthday is about the person now, not about the year it was found in; an anniversary is that day itself
    if ((cared && !item.birthday) || (!item.person && !mayMention(mine, item.text))) continue;
    items.push({ ...item, from: cared ? null : item.from, at: item.day as string });
  }
  for (const item of comingUp(life, today, 366)) {
    if (item.kind !== 'anniversary' || item.day <= today || yearly(item.text)) continue;
    if (inCare(mine, item.from) || tripInCare(life, item.from, mine) || !mayMention(mine, item.text)) continue;
    if (item.from && birthdayNote(life, item.from, item.text.replace(/^\d+ years? since: /u, ''))) continue;
    items.push({
      key: `since${item.day}${item.text}`,
      day: item.day,
      at: item.day,
      text: item.text,
      when: howSoon(item.day, today),
      plan: false,
      person: null,
      birthday: false,
      from: item.from,
      note: null,
    });
  }
  for (const note of plans(life, today) as Note[]) {
    if (yearly(note.title) || inCare(mine, note.date) || !mayMention(mine, note.title)) continue;
    const day = note.date.length === 10 ? note.date : null;
    const at = day ?? (note.date.length === 7 ? `${note.date}-01` : `${note.date}-01-01`);
    items.push({ key: `plan${note.id}`, day, at, text: note.title, when: `plan · ${day ? howSoon(day, today) : when(note.date)}`, plan: true, person: null, birthday: false, from: day, note: note.id });
  }
  items.sort((a, b) => dayNumber(a.at) - dayNumber(b.at) || a.text.localeCompare(b.text));
  const limit = addDays(today, AHEAD);
  const birthday = items.find((item) => item.birthday);
  let out = items.filter((item) => item.at <= limit).slice(0, n);
  if (birthday && !out.includes(birthday)) out = [...out.slice(0, n - 1), birthday];
  return out.sort((a, b) => dayNumber(a.at) - dayNumber(b.at) || a.text.localeCompare(b.text)).map(({ at: _, ...item }) => item);
}

// ---------- someone to get back in touch with ----------

export type BackInTouch = { name: string; line: string; detail: string };

/**
 * One person to get back in touch with: one to one, at least 50 messages, and the last one more than six months
 * before the end of my data (not before today: when the data is old, everyone would look lost). The one I wrote most
 * with first; each week the next. Never someone I marked gone or quiet (`mine`), nor one whose last message falls in a
 * year or month I handle with care. Null when nobody fits. `end` is where my data ends, when it was already worked out.
 */
export function backInTouch(life: Life, today: string, mine: Mine = {}, end: string | null = dataEnd(life, today)): BackInTouch | null {
  if (!end) return null;
  // nor someone whose last message is in a time I handle with care: the line would name that month
  const people = quiet(life.people, end).filter((p) => speaksToday(mine, p.name) && !inCare(mine, p.last));
  if (!people.length) return null;
  const week = Math.floor((dayNumber(today) + 3) / 7); // weeks start on a Monday
  const person = people[((week % people.length) + people.length) % people.length];
  return {
    name: person.name,
    line: `${person.name} and I last wrote in ${monthTitle(person.last.slice(0, 7))}`,
    detail: `We wrote ${count(person.messages, 'message')} since ${person.first.slice(0, 4)}`,
  };
}

// ---------- where my data ends ----------

/** The day `n` months from `day` ("2025-08-28", -6 → "2025-02-28"), on the month's last day when it's shorter. */
export function addMonths(day: string, n: number): string {
  const total = monthIndex(day) + n;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(Math.min(Number(day.slice(8, 10)), last)).padStart(2, '0')}`;
}

/**
 * The last day anything in my life is dated, up to today: photos, messages, notes, posts, diary, calendar and the
 * rest. Plans and calendar days still to come don't count. A month known only as a month (music played, places visited)
 * counts to its last day when it's later than every dated day. Null for a life with nothing in it.
 */
export function dataEnd(life: Life, today: string): string | null {
  let last = '';
  const see = (day: string) => {
    if (day.length === 10 && day <= today && day > last) last = day;
  };
  for (const day of life.photosByDay.keys()) see(day);
  for (const person of life.people) see(person.last);
  let lastMonth = '';
  for (const m of life.months.values()) {
    for (const note of m.notes) see(note.date);
    for (const list of [m.diary, m.calendar, m.kept, m.stories, m.moods, m.posts, m.comments, m.books]) for (const [day] of list) see(day);
    for (const day of m.periods) see(day);
    for (const day of [...m.sleep.keys(), ...m.steps.keys()]) see(day);
    const counted = m.photos || m.talk.length || m.music.length || m.visited.length || m.watched.length || m.searches.length || m.hours.length;
    if (counted && m.month <= today.slice(0, 7) && m.month > lastMonth) lastMonth = m.month;
  }
  if (lastMonth && lastMonth > last.slice(0, 7)) {
    const end = addMonths(`${lastMonth}-01`, 1);
    const day = addDays(end, -1);
    return day < today ? day : today;
  }
  return last || null;
}

/**
 * The quiet line at the bottom of Today when my data stops more than three months before today: "My data runs to Aug
 * 28, 2025." Null when it's fresh or there's nothing.
 */
export function dataEndLine(end: string | null, today: string): string | null {
  if (!end || end >= addMonths(today, -3)) return null;
  return `My data runs to ${when(end)}.`;
}

/** The kinds kept day by day, which a person expects to run to the end with the rest, and their names in a sentence. */
const DAILY: [string, string][] = [['messages', 'messages'], ['music', 'music'], ['mood', 'mood diary'], ['sleep', 'sleep'], ['steps', 'steps']];

/**
 * When a kind kept day by day ends more than a month before the rest of my data: "My sleep and steps stop at Jun 30,
 * 2025." Kinds that end on the same day are said together. Null when nothing ends early.
 */
export function earlyEnds(life: Life, end: string | null): string | null {
  if (!end) return null;
  const last = new Map<string, string>();
  const see = (kind: string, day: string) => {
    if (day.length === 10 && day <= end && day > (last.get(kind) ?? '')) last.set(kind, day);
  };
  for (const person of life.people) see('messages', person.last);
  for (const m of life.months.values()) {
    const lastDay = addDays(addMonths(`${m.month}-01`, 1), -1); // music is kept by month
    if (m.music.length) see('music', lastDay < end ? lastDay : end);
    for (const [day] of m.moods) see('mood', day);
    for (const day of m.sleep.keys()) see('sleep', day);
    for (const day of m.steps.keys()) see('steps', day);
  }
  const early = addMonths(end, -1);
  const byDay = new Map<string, string[]>();
  for (const [kind, words] of DAILY) {
    const day = last.get(kind);
    if (day && day < early) byDay.set(day, [...(byDay.get(day) ?? []), words]);
  }
  if (!byDay.size) return null;
  return [...byDay.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([day, kinds]) => `My ${joined(kinds)} ${kinds.length > 1 || kinds[0] === 'steps' || kinds[0] === 'messages' ? 'stop' : 'stops'} at ${when(day)}.`)
    .join(' ');
}

/** What the bottom of Today says about where my data ends, or null: the end when it's old, and kinds that end early. */
export function dataNotice(life: Life, today: string): string | null {
  const end = dataEnd(life, today);
  const words = [dataEndLine(end, today), earlyEnds(life, end)].filter(Boolean);
  return words.length ? words.join(' ') : null;
}

// ---------- a note I just saved ----------

/** The note in `notes` that isn't in `known` (the notes Today had seen), the latest added; null when there's none. */
export function newNote(known: ReadonlySet<string>, notes: Note[]): Note | null {
  for (let i = notes.length - 1; i >= 0; i--) if (!known.has(notes[i].id) && !notes[i].removed) return notes[i];
  return null;
}

/** What Today says right after I save a note, and where a tap takes me: the note's day, or its month or year. */
export function savedNote(note: Note, today: string): { line: string; link: string; day: string | null; month: string | null } {
  const line = `I saved my note: ${note.title}.`;
  if (note.date.length === 10) return { line, link: note.date === today ? "Open today's page" : `Open ${when(note.date)}`, day: note.date, month: null };
  if (note.date.length === 7) return { line, link: `Open ${monthTitle(note.date)}`, day: null, month: note.date };
  return { line, link: '', day: null, month: null };
}

// ---------- the next step ----------

/** The sentence under "My digital self" for the next step, and the button's words. */
export function nextStep(next: Next): { text: string; button: string } {
  switch (next.why) {
    case 'waiting':
      return { text: `Next: ${next.name}. I asked for my copy, so it may have arrived.`, button: 'Add it' };
    case 'photos':
      return { text: 'Next: my photos. They show where I was each month, and take two minutes.', button: 'Use my photos' };
    case 'quick':
      return { text: `Next: ${next.name}. I can make this file myself in two minutes.`, button: 'Add it' };
    case 'ask':
      return { text: `Next: ${next.name}. I ask for a copy, and it takes hours or days to come.`, button: 'Ask for it' };
    case 'computer':
      return { text: `Next: ${next.name}. This one needs a computer.`, button: 'See how' };
  }
}
