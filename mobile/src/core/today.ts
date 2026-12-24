// Today, the page for this date: the date, one memory of this day (thisday.ts), someone to write to, a birthday or a
// plan when it is near, and where my data ends. Also the questions and the example Ask can use (Today no longer shows
// them: asking lives on Me). Plain rules, so they can be tested.

import { addDays, count, dayNumber, MONTH_NAMES, monthTitle, when } from './dates.ts';
import type { Life, Note, Person } from './life.ts';
import { plans, type Replied } from './moments.ts';
import { chatsEnd, firstName } from './person.ts';
import type { Next } from './progress.ts';
import { ageTold, birthdayIn, birthdaysIn, byTrust, CONTACT, type BirthdayLine, type Found } from './birthdays.ts';
import { casefold } from './text.ts';
import { inCare } from './chapters.ts';
import { whoIsMeant } from './kin.ts';
import { type Mine } from './mine.ts';
import { over } from './over.ts';
import { mayMention, namesGone, speaksToday } from './thisday.ts';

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

/** What Today's row for the question says under it, and the name of the card on its own page. */
export const QUESTION_LABEL = 'One question for me';

/**
 * What "Keep Anna out of Today" does, in one line under its checkbox (Dec 21, 2026): the app never brings her up by
 * itself (Today, Me's memory and own sentence, the hard-day page, Something good, the daily question), and everywhere
 * I go or ask she shows like anyone else (My story, People, Me's "My people", What made me well, My life so far, Ask).
 */
export function keepOutLine(first: string): string {
  return `The app won’t bring ${first} up by itself. I can still find ${first} anywhere.`;
}

// ---------- who I haven't written to for a while ----------

const monthIndex = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;

/** How far my chats go: one day for everyone, or for each person the day my copies of the chats with them end
 * (newer.ts: chatEnds). After it I can't know whether we wrote. Null when it isn't known, and the last message of all stands in. */
export type ChatEnds = ReadonlyMap<string, string> | string | null;

/** How far my chats go with each person, by name; "" when I have no chats. */
export function endWith(people: Person[], ends: ChatEnds): (name: string) => string {
  const all = typeof ends === 'string' ? ends : chatsEnd(people);
  return (name) => (ends && typeof ends !== 'string' ? ends.get(name) : null) || all;
}

/** Whether my copy of the chat with someone ended while we were still writing, and sooner than the rest, or the chat goes
 * on where I have no copy of it (`goOn`, newer.ts: chatEnds): then I can't say that we stopped. */
export function cutOff(people: Person[], ends: ReadonlyMap<string, string> & { goOn?: ReadonlySet<string> }): (name: string) => boolean {
  const rest = addMonths(chatsEnd(people), -2);
  const lasts = new Map(people.map((person) => [person.name, person.last]));
  return (name) => {
    if (ends.goOn?.has(name)) return true;
    const end = ends.get(name);
    return !!end && end < rest && (lasts.get(name) ?? '') >= addMonths(end, -2);
  };
}

/** People I wrote to one to one and haven't for over six months before the end of my chats with them, most messages first. */
export function quiet(people: Person[], ends: ChatEnds, least = 50): Person[] {
  const end = endWith(people, ends);
  return people
    .filter((p) => !p.group && !p.name.startsWith('an unknown ') && p.messages >= least && p.last < addMonths(end(p.name), -6))
    .sort((a, b) => b.messages - a.messages);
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
  const { names, firsts, stems } = namesOf(people);
  const at = names.get(said);
  if (at !== undefined) return people[at].name;
  if (!/\p{Script=Cyrillic}/u.test(name)) return null;
  const near = Math.min(stems.get(stem(said)) ?? Infinity, firsts.get(stem(said)) ?? Infinity);
  return near < Infinity ? people[near].name : null;
}

const stem = (word: string) => (word.length > 3 ? word.slice(0, -1) : word);
type NamesOf = Record<'names' | 'firsts' | 'stems', Map<string, number>>;
const namesKept = new WeakMap<Person[], NamesOf>();
/** Where in the list the first person with a name is: whole or first, by first name, and by a first name without its last
 * letter. Read once per list, which can have more than a thousand people. */
function namesOf(people: Person[]): NamesOf {
  let kept = namesKept.get(people);
  if (kept) return kept;
  kept = { names: new Map(), firsts: new Map(), stems: new Map() };
  const put = (to: Map<string, number>, word: string, at: number) => void (to.has(word) || to.set(word, at));
  for (const [at, person] of people.entries()) {
    if (person.group) continue;
    const first = casefold(firstName(person));
    put(kept.names, casefold(person.name), at);
    put(kept.names, first, at);
    put(kept.firsts, first, at);
    put(kept.stems, stem(first), at);
  }
  namesKept.set(people, kept);
  return kept;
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
  for (const [person, day] of life.born ?? []) lines.push({ day, kind: 'contact', text: person + CONTACT });
  for (const [day, person, , reply] of replies) lines.push({ day, kind: 'chat', text: reply, person });
  const asked = new Map<string, string | null>(); // a name → the person in my chats, worked out once
  const named = (name: string) => {
    if (!asked.has(name)) asked.set(name, personNamed(life.people, name));
    return asked.get(name) ?? null;
  };
  /** person (folded) → the best birthday found for them */
  const best = new Map<string, { told: Found; person: string | null }>();
  /** person (folded) → the year they were born, by the newest line that tells their age: "Grandpa turned 90" */
  const ages = new Map<string, { day: string; born: number }>();
  for (const told of birthdaysIn(lines, (name) => named(name) !== null)) {
    if (told.who === 'me' || me.has(casefold(told.who))) continue;
    const person = named(told.who);
    if (person && me.has(casefold(person))) continue;
    const key = casefold(person ?? told.who);
    const age = told.line.kind === 'chat' || told.line.kind === 'contact' ? null : ageTold(told.line.text);
    if (age && (ages.get(key)?.day ?? '') <= told.line.day) ages.set(key, { day: told.line.day, born: Number(told.line.day.slice(0, 4)) - age });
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
    out.push({ key: `yearly${key}`, day, text, when: howSoon(day, today), plan: false, person: null, who: null, birthday: false, from: date, note: null });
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
    const born = (person ? life.bornIn?.get(person) : undefined) ?? ages.get(key)?.born ?? null;
    out.push({ key: `birthday${key}`, day, text: turning(said, born, day), when: howSoon(day, today), plan: false, person, who: told.who, birthday: true, from: date, note: null, by: told.line.kind, ...(born ? { born } : {}), ...(ages.has(key) ? { alive: ages.get(key)?.day } : {}) });
  }
  return out;
}

/** "Grandpa turns 94" for "Grandpa's birthday" when the year he was born is known; the same words when it isn't, or for a
 * birthday said another way. */
export function turning(said: string, born: number | null | undefined, day: string): string {
  const age = born ? Number(day.slice(0, 4)) - born : 0;
  return age > 0 && age < 120 && said.endsWith(CONTACT) ? `${said.slice(0, -CONTACT.length)} turns ${age}` : said;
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
  /** whose birthday it is, as the line says it ("Anna", "Grandpa"): the name my marks are kept under when they aren't in
   * my chats; null for anything else */
  who: string | null;
  birthday: boolean;
  /** the day an anniversary or a birthday was found on: a tap opens that day when there's no person */
  from: string | null;
  /** the note of a plan: a tap opens it to change */
  note: string | null;
  /** the year they were born, for a birthday, when a line of mine or my contacts tell it */
  born?: number;
  /** the kind of line a birthday was found in ("calendar", "contact", "my note") */
  by?: string;
  /** the last day a line of mine told how old they were: they were alive then */
  alive?: string;
};

/** What a sentence calls someone a birthday line names: "Dad", "Viktor", "my sister". */
export const calledIn = (who: string): string => (who === 'Sister' || who === 'Brother' ? `my ${who.toLowerCase()}` : who);

/**
 * Whose birthdays a day's page tells (its calendar lines and what I wrote) when that person isn't in my chats and so
 * has no page to be marked on: the names my marks are kept under. Not my own birthday, nor anyone's in my chats.
 */
export function strangersBorn(life: Life, mine: Mine, day: string, calendar: string[], wrote: { from: string; title: string; text: string }[]): string[] {
  const named = (name: string) => personNamed(life.people, name);
  const chats = new Set(life.people.filter((p) => !p.group).map((p) => p.name));
  const lines = [
    ...calendar.map((text) => ['calendar', text]),
    ...wrote.map(({ from, title, text }) => [from === 'my note' ? from : from.replace(/^my /, '').replace(/ notes$/, ' note'), title && text ? `${title}: ${text}` : title || text]),
  ];
  const found = new Set<string>();
  for (const [kind, text] of lines) {
    const who = birthdayIn({ day, kind, text }, (name) => named(name) !== null)?.who;
    if (who && who !== 'me' && !whoIsMeant(life.people, mine, named)(who).names.some((name) => chats.has(name))) found.add(who);
  }
  return [...found];
}

/** How far ahead Today looks: a birthday three months away is not today's business. */
export const AHEAD = 14;

/**
 * What is near, at most two: birthdays and anniversaries from my calendar and my notes, and my plans, the nearest
 * first, all in the next two weeks. Someone I marked gone or quiet (`mine`) is never here, by any name: "Grandpa's
 * birthday" in my calendar is Viktor's when his page says he is my grandfather, and Mom's is a contact's called Mama
 * (kin.ts). A gone person's birthday is a quiet day (thisday.ts), not a reminder. When a family word may mean several
 * people and one of them has died, it is left out too: saying nothing costs less than that reminder. Nothing from a
 * year or month I handle with care: no anniversary found in it, no plan in it, and a birthday found only there doesn't
 * open that day. `replies` and `me` are for birthdays; `dates` is yearlyDates when it was already worked out; `limit` is the
 * last day that counts, two weeks from now when Today asks, the end of a month when I ask what it will be like (asked.ts).
 */
export function upcoming(
  life: Life,
  today: string,
  n = 2,
  replies: Replied = [],
  me: Set<string> = new Set(),
  dates: Coming[] = yearlyDates(life, today, replies, me),
  mine: Mine = {},
  limit = addDays(today, AHEAD),
): Coming[] {
  const items: (Coming & { at: string })[] = [];
  const meant = whoIsMeant(life.people, mine, (name) => personNamed(life.people, name));
  const { died, ended } = over(life); // what other lines of mine say, also when I marked nothing
  const seen = new Set<string>(); // one person's birthday on one day, once, however my lines name them
  for (const item of dates) {
    if (!item.day || item.day > limit) continue;
    const told = item.person ? { names: [item.person], person: item.person } : item.who ? meant(item.who) : null;
    if (told?.names.some((name) => !speaksToday(mine, name))) continue;
    if (!told?.names.length && (!mayMention(mine, item.text) || namesGone(mine, item.text) || (item.who && died([item.who], item.alive)))) continue;
    if (!item.birthday && item.from && ended(item.from, item.text)) continue; // our wedding anniversary, after a divorce
    const cared = !!item.from && inCare(mine, item.from);
    // a birthday is about the person now, not about the year it was found in; an anniversary is that day itself
    if (cared && !item.birthday) continue;
    const person = told?.person ?? null;
    if (person) {
      if (seen.has(`${person}\n${item.day}`)) continue;
      seen.add(`${person}\n${item.day}`);
    }
    items.push({ ...item, person, from: cared ? null : item.from, at: item.day });
  }
  for (const note of plans(life, today) as Note[]) {
    if (yearly(note.title) || inCare(mine, note.date) || !mayMention(mine, note.title)) continue;
    const day = note.date.length === 10 ? note.date : null;
    const at = day ?? (note.date.length === 7 ? `${note.date}-01` : `${note.date}-01-01`);
    if (at > limit) continue;
    items.push({ key: `plan${note.id}`, day, at, text: note.title, when: `plan · ${day ? howSoon(day, today) : when(note.date)}`, plan: true, person: null, who: null, birthday: false, from: day, note: note.id });
  }
  return items
    .sort((a, b) => dayNumber(a.at) - dayNumber(b.at) || a.text.localeCompare(b.text))
    .slice(0, n)
    .map(({ at: _, ...item }) => item);
}

// ---------- someone to get back in touch with ----------

/** `title` is what the row asks ("Write to Daniel Ross"), `detail` when we last wrote. */
export type BackInTouch = { name: string; title: string; detail: string };

/**
 * One person to get back in touch with: one to one, at least 50 messages, and the last one more than six months
 * before the end of my chats with them (not before today: when the copies are old, everyone would look lost, and photos
 * come in by themselves, so they say nothing about chats). Another one each day and each time I open the app (`turn`). Never
 * someone I marked gone or quiet (`mine`), nor one whose last message falls in a year or month I handle with care. Null
 * when nobody fits. `ends` is how far my chats go. "We last wrote in" is said only while they reach the last three
 * months; before that it is only the last message I have.
 */
export function backInTouch(life: Life, today: string, mine: Mine = {}, ends: ChatEnds = null, turn = 0): BackInTouch | null {
  // nor someone whose last message is in a time I handle with care: the line would name that month
  const people = quiet(life.people, ends).filter((p) => speaksToday(mine, p.name) && !inCare(mine, p.last));
  if (!people.length) return null;
  const n = dayNumber(today) + turn;
  const person = people[((n % people.length) + people.length) % people.length];
  const fresh = endWith(life.people, ends)(person.name) >= addMonths(today, -STALE);
  return {
    name: person.name,
    title: `Write to ${person.name}`,
    detail: `${fresh ? 'We last wrote in' : 'The last message I have is from'} ${monthTitle(person.last.slice(0, 7))}`,
  };
}

// ---------- where my data ends ----------

/** After how many months what I added is old. */
export const STALE = 3;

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
  return lastDay(life, today, true);
}

/** Kinds that don't say how far my copies go: a calendar has days to come, and my own notes are mine to write any day. */
export const NOT_REACH: ReadonlySet<string> = new Set(['calendar events', 'notes of my own']);

/**
 * The last day of what I add myself: chats, music, posts and so on. Music and searches are kept by month in my life, so
 * their last day comes from `held` (readers.ts: FileLife), where a file on the phone has said it. Not photos and my own notes, which come in by
 * themselves and would hide that the rest is old, and not my calendar, whose copy also has the days that were still to
 * come. What Health on this phone brings doesn't count either: then the last day of those kinds is the one `held` knows. Null
 * when I've added none of it.
 */
export function copiesEnd(life: Life, today: string, held: ReadonlyMap<string, { last: string }> = new Map()): string | null {
  return lastDay(life, today, false, [...held].flatMap(([what, { last }]) => (NOT_REACH.has(what) ? [] : [last])));
}

function lastDay(life: Life, today: string, all: boolean, known: string[] = []): string | null {
  let last = '';
  const see = (day: string) => {
    if (day.length === 10 && day <= today && day > last) last = day;
  };
  const mine = (what: string) => !all && life.itself.has(what); // it came in by itself: it says nothing about my copies
  for (const day of known) see(day);
  if (all) for (const day of life.photosByDay.keys()) see(day);
  for (const person of life.people) see(person.last);
  let lastMonth = '';
  for (const m of life.months.values()) {
    if (all) for (const note of m.notes) see(note.date);
    for (const list of [m.diary, all ? m.calendar : [], m.kept, m.stories, mine('moods from Health') ? [] : m.moods, m.posts, m.comments, m.books]) for (const [day] of list) see(day);
    if (!mine('periods from Health')) for (const day of m.periods) see(day);
    if (!mine('nights of sleep')) for (const day of m.sleep.keys()) see(day);
    if (!mine('days of steps')) for (const day of m.steps.keys()) see(day);
    const counted = (all && m.photos) || m.talk.length || m.music.length || m.visited.length || m.watched.length || m.searches.length || m.hours.length;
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
 * The quiet line at the bottom of Today when what I added stops more than three months before today: "What I added goes
 * to Aug 28, 2025." Null when it's fresh or there's nothing. `end` is copiesEnd. After six months a card takes its place
 * (renew.ts: todayCard).
 */
export function dataEndLine(end: string | null, today: string): string | null {
  if (!end || end >= addMonths(today, -STALE)) return null;
  return `What I added goes to ${when(end)}.`;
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
