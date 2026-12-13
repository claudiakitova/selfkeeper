// Today, the first screen: the greeting by the phone's clock, memories from this day in other years (the ones with the
// most to remember first), two questions that change every day, what's coming up (birthdays too), someone to get back
// in touch with, where my data ends, and the one next step in building my digital self. Plain rules, so they can be
// tested.

import { addDays, count, dayNumber, MONTH_NAMES, monthTitle, SHORT, when } from './dates.ts';
import type { Entry } from './ask.ts';
import type { Life, Note, Person } from './life.ts';
import { comingUp, onThisDay, plans, type Day, type Moment } from './moments.ts';
import { firstName } from './person.ts';
import type { Next } from './progress.ts';
import { casefold } from './text.ts';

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

/** How many days either side of today a memory may come from. */
export const NEAR = 3;
/** How many pages of memories Today shows. */
export const PAGES = 6;

/** A day in another year, with how many days from today's date it is (0 on this exact day). */
export type Memory = Day & { shift: number };

/** The kinds of moment that make a day worth opening: words of mine, a day of a trip, a first message with someone. */
const BEST = new Set(['note', 'diary', 'post', 'kept', 'trip', 'first']);

/**
 * What there is to remember on a day, from 3 down to 1: words of mine, a day inside a trip or my first message with
 * someone (3); photos away from where I lived that month (2); anything else, like photos in my own town (1). `home` is
 * where I lived that month, when it's known; `placeOf` gives a photo's place.
 */
export function worth(day: Day, home: string | undefined, placeOf: (id: string) => string | null | undefined): number {
  if (day.moments.some((m) => BEST.has(m.kind))) return 3;
  const ids = day.moments.find((m) => m.kind === 'photos')?.photoIds ?? [];
  if (ids.some((id) => { const place = placeOf(id); return !!place && place !== home; })) return 2;
  return 1;
}

const hasPhoto = (day: Day) => day.moments.some((m) => m.kind === 'photos');

/**
 * The memories Today shows: what happened on this day in other years, and on the days up to three days either side.
 * The best come first (worth), a day with a photo before one without, then the latest year, then the nearest day, and
 * the day before on a tie. A day near this one comes in only when this exact day has nothing, or has less to remember
 * than it: a day with only photos in my own town gives way to a note written two days later. Further than three days
 * it isn't "this day" any more. `shift` is how far the first page is from today's date (0 on this exact day).
 */
export function memories(
  life: Life,
  today: string,
  placeOf: (id: string) => string | null | undefined = () => undefined,
  near = NEAR,
): { days: Memory[]; shift: number } {
  const score = (day: Memory) => worth(day, life.homes.get(day.day.slice(0, 7)), placeOf) * 2 + (hasPhoto(day) ? 1 : 0);
  const order = (days: Memory[]) =>
    days
      .map((day, n) => ({ day, n, score: score(day) }))
      .sort((a, b) => b.score - a.score || (a.day.year < b.day.year ? 1 : a.day.year > b.day.year ? -1 : 0) || Math.abs(a.day.shift) - Math.abs(b.day.shift) || a.n - b.n)
      .map(({ day }) => day);
  const exact = shifted(life, today, 0);
  const around: Memory[] = [];
  for (let d = 1; d <= near; d++) for (const shift of [-d, d]) around.push(...shifted(life, today, shift));
  let days: Memory[];
  if (exact.length) {
    const best = Math.max(...exact.map((day) => worth(day, life.homes.get(day.day.slice(0, 7)), placeOf)));
    const better = around.filter((day) => worth(day, life.homes.get(day.day.slice(0, 7)), placeOf) > best);
    days = [...order(better), ...order(exact)];
  } else days = order(around);
  days = days.slice(0, PAGES);
  return { days, shift: days[0]?.shift ?? 0 };
}

/** The same day of the year `shift` days away, in earlier years: never today itself or a day still to come. */
function shifted(life: Life, today: string, shift: number): Memory[] {
  if (!shift) return onThisDay(life, today).map((found) => ({ ...found, shift }));
  const day = addDays(today, shift);
  return onThisDay(life, day)
    .filter((found) => found.day < today)
    .map((found) => ({ ...found, shift, yearsAgo: Math.round((dayNumber(today) - dayNumber(found.day)) / 365.25) }))
    .filter((found) => found.yearsAgo >= 1);
}

/**
 * What a memory page says: how long ago, one main line and a small line under it. A page is either words (my note, a
 * post, a trip...) on a calm card, or that day's photos filling the card: never both, so a picture is never read as a
 * picture of what I wrote.
 */
export type MemoryCard = {
  /** the photo that fills a photos page; null on a words page */
  photoId: string | null;
  /** the kind of the main line's moment ("note", "trip"...), or "photos" on a photos page */
  kind: string;
  /** "3 years ago", with the date when it isn't this exact day: "3 years ago · Aug 13" */
  ago: string;
  title: string;
  /** the rest of a note in my words: "At Anna's birthday party." */
  body: string;
  /** under the title: where the words come from ("my note"), or for photos alone how many that day, or the date */
  detail: string;
  /** the day it opens: "2021-08-13" */
  day: string;
  /** that day's month: "2021-08" */
  month: string;
  /** everything on the card, for a screen reader */
  label: string;
};

/** Where a moment comes from, in my words: "my note", "my Instagram post". Trips and photos need no word. */
function from(moment: Moment): string {
  if (moment.kind === 'post') return `my ${moment.text.slice(0, moment.text.indexOf(': '))} post`;
  const words: Record<string, string> = { note: 'my note', diary: 'my diary', calendar: 'my calendar', kept: 'my Keep notes', first: 'my chats' };
  return words[moment.kind] ?? '';
}

/** The main line of a moment: a note's title, a post's words, a diary line folded until it's opened. */
function headline(moment: Moment): string {
  if (moment.kind === 'diary') return 'From my diary';
  if (moment.kind === 'note') {
    const cut = moment.text.indexOf(': ');
    return cut > 0 ? moment.text.slice(0, cut) : moment.text;
  }
  if (moment.kind === 'post') return moment.text.slice(moment.text.indexOf(': ') + 2);
  return moment.text;
}

/** "2 photos that day". */
const photosThatDay = (n: number) => `${count(n, 'photo')} that day`;

/**
 * The pages for one day in another year: a words page when the day has words of mine (or a trip, a calendar line...),
 * and a photos page when it has photos, the words first. `placeOf` gives a photo's place, when it's known.
 */
export function memoryCards(day: Day, shift: number, placeOf: (id: string) => string | null | undefined): MemoryCard[] {
  const ids = day.moments.find((m) => m.kind === 'photos')?.photoIds ?? [];
  // my own words, a trip or a first message before a calendar line or a book
  const words = [...day.moments.filter((m) => m.kind !== 'photos')].sort((a, b) => Number(BEST.has(b.kind)) - Number(BEST.has(a.kind)));
  const ago = `${count(day.yearsAgo, 'year')} ago${shift ? ` · ${SHORT[Number(day.day.slice(5, 7)) - 1]} ${Number(day.day.slice(8, 10))}` : ''}`;
  const said = `${count(day.yearsAgo, 'year')} ago, ${when(day.day)}`;
  const out: MemoryCard[] = [];
  const main = words[0];
  if (main) {
    const title = headline(main);
    const detail = from(main) || when(day.day);
    const body = main.kind === 'note' && main.text.includes(': ') ? main.text.slice(main.text.indexOf(': ') + 2) : '';
    out.push({ photoId: null, kind: main.kind, ago, title, body, detail, day: day.day, month: day.day.slice(0, 7), label: `${said}. ${title}. ${detail}.` });
  }
  if (ids.length) {
    const place = placeOf(ids[0]) ?? null;
    const title = place ?? photosThatDay(ids.length);
    const detail = place ? photosThatDay(ids.length) : when(day.day);
    out.push({ photoId: ids[0], kind: 'photos', ago, title, body: '', detail, day: day.day, month: day.day.slice(0, 7), label: `${said}. ${title}. ${detail}.` });
  }
  return out;
}

/** The pages Today shows for its memory days, at most six: every words page first (in the days' order), then the
 * photos pages, so a day's words always come before its photos and words before photos alone. */
export function memoryPages(days: Memory[], placeOf: (id: string) => string | null | undefined, limit = PAGES): MemoryCard[] {
  const cards = days.flatMap((day) => memoryCards(day, day.shift, placeOf));
  return [...cards.filter((card) => !card.photoId), ...cards.filter((card) => card.photoId)].slice(0, limit);
}

// ---------- questions ----------

/** Kinds of record that only count something: a month with only these isn't a month to ask about. */
const COUNTS = new Set(['messages', 'music', 'sleep', 'steps', 'mood', 'searches', 'watched', 'time', 'location history']);

const monthIndex = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;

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
 * happened in a year. `found` are the records of my life (ask.ts: records).
 */
export function questionKinds(life: Life, found: Entry[], today: string): string[][] {
  const thisYear = Number(today.slice(0, 4));
  const mm = today.slice(5, 7);
  const monthName = MONTH_NAMES[Number(mm) - 1];
  const past = (year: number) => year < thisYear;
  const end = dataEnd(life, today);
  const happened = new Set(found.filter((entry) => entry.day.length >= 7 && !COUNTS.has(entry.kind)).map((entry) => entry.day.slice(0, 7)));

  const sameMonth: string[] = [];
  for (let back = 1; back <= 5; back++) if (happened.has(`${thisYear - back}-${mm}`)) sameMonth.push(`What did I do in ${monthName} ${thisYear - back}?`);

  const years = life.years.filter((y) => past(Number(y.year)));
  const talked = years
    .filter((y) => y.months.some((m) => m.talk.filter(([name]) => !name.endsWith(' (group)')).length >= 2))
    .map((y) => `Who did I talk to most in ${y.year}?`);

  const summers = years
    .filter((y) => y.months.some((m) => ['06', '07', '08'].includes(m.month.slice(5, 7)) && (m.places.length || m.visited.length)))
    .map((y) => `Where was I in the summer of ${y.year}?`);

  // one month a year: this month, or the nearest one of that year with music
  const music: string[] = [];
  for (const y of years) {
    const months = y.months.filter((m) => m.music.length).map((m) => m.month);
    if (!months.length) continue;
    const month = [...months].sort((a, b) => Math.abs(Number(a.slice(5)) - Number(mm)) - Math.abs(Number(b.slice(5)) - Number(mm)))[0];
    music.push(`What was I listening to in ${monthTitle(month)}?`);
  }

  const lost = end ? quiet(life.people, end, 20).slice(0, 3).map((p) => `When did I last talk to ${p.name}?`) : [];

  const happenedIn = years.filter((y) => y.months.some((m) => happened.has(m.month))).map((y) => `What happened in ${y.year}?`);

  // the oldest first in each list, so the ones furthest back come first
  return [sameMonth, talked, summers, music, lost, happenedIn].map((list, i) => (i === 0 || i === 4 ? list : [...list].reverse())).filter((list) => list.length);
}

/** Every question in the order the days go through them: one of each kind in turn. */
export function questionPool(life: Life, found: Entry[], today: string): string[] {
  const kinds = questionKinds(life, found, today);
  const pool: string[] = [];
  for (let i = 0; kinds.some((list) => i < list.length); i++) for (const list of kinds) if (i < list.length) pool.push(list[i]);
  return pool;
}

/**
 * The two questions under the Ask field today: the next two of the pool, so every day has two others and, with
 * fourteen or more questions, a week never asks the same one twice.
 */
export function dailyQuestions(life: Life, found: Entry[], today: string, n = 2): string[] {
  const pool = questionPool(life, found, today);
  if (pool.length <= n) return pool;
  const start = (((dayNumber(today) * n) % pool.length) + pool.length) % pool.length;
  return Array.from({ length: n }, (_, i) => pool[(start + i) % pool.length]);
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

/** Birthdays and anniversaries from my calendar and my notes, each once, on the next day they come. A person's
 * birthday on the same day counts once, however many years it's in. */
export function yearlyDates(life: Life, today: string): Coming[] {
  const lines: [string, string][] = [];
  for (const month of life.months.values()) {
    for (const [day, text] of month.calendar) lines.push([day, text]);
    for (const note of month.notes) if (note.date.length === 10) lines.push([note.date, note.title]);
  }
  const seen = new Set<string>();
  const out: Coming[] = [];
  for (const [date, said] of lines.sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0))) {
    if (!yearly(said)) continue;
    const { text, name } = yearlyText(said);
    const key = `${name ? `b:${casefold(name)}` : `t:${casefold(text)}`}:${date.slice(5)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const day = nextTime(date.slice(5), today);
    out.push({ key: `yearly${key}`, day, text, when: howSoon(day, today), plan: false, person: name ? personNamed(life.people, name) : null });
  }
  return out;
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
};

/** How far ahead Coming up looks. */
export const AHEAD = 45;

/**
 * What's coming up, at most three, the nearest first: birthdays and anniversaries from my calendar and notes,
 * anniversaries of my own notes and trips, and my plans, all in the next 45 days. When nothing is that near, the next
 * one alone, however far, with how long until it. Today's anniversaries of notes and trips are left to On this day.
 */
export function upcoming(life: Life, today: string, n = 3): Coming[] {
  const items: (Coming & { at: string })[] = [];
  for (const item of yearlyDates(life, today)) items.push({ ...item, at: item.day as string });
  for (const item of comingUp(life, today, 366)) {
    if (item.kind !== 'anniversary' || item.day <= today || yearly(item.text)) continue;
    items.push({
      key: `since${item.day}${item.text}`,
      day: item.day,
      at: item.day,
      text: item.text.replace(' since you set off for ', ' since I set off for '),
      when: howSoon(item.day, today),
      plan: false,
      person: null,
    });
  }
  for (const note of plans(life, today) as Note[]) {
    if (yearly(note.title)) continue;
    const day = note.date.length === 10 ? note.date : null;
    const at = day ?? (note.date.length === 7 ? `${note.date}-01` : `${note.date}-01-01`);
    items.push({ key: `plan${note.id}`, day, at, text: note.title, when: `plan · ${day ? howSoon(day, today) : when(note.date)}`, plan: true, person: null });
  }
  items.sort((a, b) => dayNumber(a.at) - dayNumber(b.at) || a.text.localeCompare(b.text));
  const limit = addDays(today, AHEAD);
  const near = items.filter((item) => item.at <= limit);
  return (near.length ? near.slice(0, n) : items.slice(0, 1)).map(({ at: _, ...item }) => item);
}

// ---------- someone to get back in touch with ----------

export type BackInTouch = { name: string; line: string; detail: string };

/**
 * One person to get back in touch with: one to one, at least 50 messages, and the last one more than six months
 * before the end of my data (not before today: when the data is old, everyone would look lost). The one I wrote most
 * with first; each week the next. Null when nobody fits.
 */
export function backInTouch(life: Life, today: string): BackInTouch | null {
  const end = dataEnd(life, today);
  if (!end) return null;
  const people = quiet(life.people, end);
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
 * 28, 2025. Newer copies of my chats and posts bring it up to now." Null when it's fresh or there's nothing.
 */
export function dataEndLine(end: string | null, today: string): string | null {
  if (!end || end >= addMonths(today, -3)) return null;
  return `My data runs to ${when(end)}. Newer copies of my chats and posts bring it up to now.`;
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
