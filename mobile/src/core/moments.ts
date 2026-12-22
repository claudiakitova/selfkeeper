// Looking back and around: what happened on this day in other years (my replies in chats too), your life so far in a few numbers, what has
// changed lately, and what's coming up (anniversaries of your own moments, and plans you've dated in the future).

import { addDays, count, dayNumber, monthTitle, thousands, when } from './dates.ts';
import { homeRuns, mostCommon, tripPlaces, type Life, type Note, type PhotoRecord } from './life.ts';
import { inCare } from './chapters.ts';
import type { Mine } from './mine.ts';
import { isGone, outOfTouch } from './people.ts';
import type { Trip } from './places.ts';

/** One thing on a day. A reply of mine has who wrote (`person`) and what they wrote (`said`); `text` is my answer. */
export type Moment = { kind: string; text: string; photoIds?: string[]; person?: string; said?: string };
export type Day = { year: string; yearsAgo: number; day: string; moments: Moment[] };

/** My replies in chats as the readers keep them: [day, person, what they wrote, what I answered]. */
export type Replied = readonly (readonly [string, string, string, string])[];

/** Every dated moment of a life by its month and day ("12-15"), then by its day: built once for a life (and its replies),
 * so a day of the year is found without going through the whole life. */
type Index = Map<string, Map<string, Moment[]>>;
const indexes = new WeakMap<Life, WeakMap<object, Index>>();
const NO_REPLIES: Replied = [];

function momentIndex(life: Life, replies: Replied): Index {
  let byReplies = indexes.get(life);
  if (!byReplies) indexes.set(life, (byReplies = new WeakMap()));
  let index = byReplies.get(replies);
  if (index) return index;
  index = new Map();
  const built = index;
  const add = (day: string, moment: Moment) => {
    if (day.length !== 10) return;
    const key = day.slice(5);
    let days = built.get(key);
    if (!days) built.set(key, (days = new Map()));
    let list = days.get(day);
    if (!list) days.set(day, (list = []));
    list.push(moment);
  };
  // the same order as a day has always been told in: my notes, a trip, photos, a first message, posts, diary, calendar,
  // Keep, books, then my replies
  const months = [...life.months.values()];
  for (const month of months) for (const note of month.notes) add(note.date, { kind: 'note', text: note.note ? `${note.title}: ${note.note}` : note.title });
  for (const trip of life.trips) {
    for (let n = dayNumber(trip.start); n <= dayNumber(trip.end); n++) {
      const day = addDays(trip.start, n - dayNumber(trip.start));
      add(day, { kind: 'trip', text: `${trip.start === day ? 'Set off for' : 'In'} ${tripPlaces(trip)}` });
    }
  }
  for (const [day, ids] of life.photosByDay) if (ids.length) add(day, { kind: 'photos', text: count(ids.length, 'photo'), photoIds: ids });
  for (const person of life.people) if (!person.group) add(person.first, { kind: 'first', text: `First message with ${person.name}` });
  for (const month of months) for (const [d, where, text] of month.posts) add(d, { kind: 'post', text: `${where}: ${text}` });
  for (const month of months) for (const [d, text] of month.diary) add(d, { kind: 'diary', text });
  for (const month of months) for (const [d, text] of month.calendar) add(d, { kind: 'calendar', text });
  for (const month of months) for (const [d, text] of month.kept) add(d, { kind: 'kept', text });
  for (const month of months) for (const [d, title, author] of month.books) add(d, { kind: 'book', text: `Finished ${title}${author ? ` by ${author}` : ''}` });
  for (const [day, person, said, reply] of replies) if (reply.trim()) add(day, { kind: 'reply', text: reply, person, said });
  byReplies.set(replies, index);
  return index;
}

/** Everything dated on one day ("2021-12-15"), from the index built once for the life: nothing is gone through again. */
export function momentsOn(life: Life, day: string, replies: Replied = NO_REPLIES): Moment[] {
  return momentIndex(life, replies).get(day.slice(5, 10))?.get(day) ?? [];
}

/**
 * Everything dated on this day of the year (MM-DD) in earlier years, the latest year first. With `replies`, my replies
 * in chats that day are moments too. With `mine`, no day in a year or month I handle with care, and no reply or first
 * message with someone I marked gone or quiet.
 */
export function onThisDay(life: Life, today: string, replies: Replied = NO_REPLIES, mine: Mine = {}): Day[] {
  const thisYear = Number(today.slice(0, 4));
  const days = momentIndex(life, replies).get(today.slice(5, 10));
  if (!days) return [];
  const out: Day[] = [];
  for (const [day, moments] of days) {
    const y = Number(day.slice(0, 4));
    if (y >= thisYear || inCare(mine, day)) continue;
    const kept = moments.filter((m) => !(m.kind === 'reply' && m.person && outOfTouch(mine, m.person)) && !(m.kind === 'first' && outOfTouch(mine, m.text.replace('First message with ', ''))));
    if (kept.length) out.push({ year: day.slice(0, 4), yearsAgo: thisYear - y, day, moments: kept });
  }
  return out.sort((a, b) => (a.year < b.year ? 1 : a.year > b.year ? -1 : 0));
}

export type SoFar = {
  span: string;
  facts: string[];
  firstPhoto: { day: string; place: string | null } | null;
  longestTrip: Trip | null;
  closest: { name: string; messages: number; since: string } | null;
  favouriteArtist: { name: string; hours: number } | null;
  countries: string[];
  homes: string[];
};

/**
 * Your life so far, in a few numbers and firsts. With `mine`, the person I wrote most with is never someone I marked gone
 * (the next one is); someone I keep out of Today still is, since My life so far is where I go to look (Dec 21, 2026), and the first photo and the longest trip never fall in a year or month I handle with care
 * (a trip on any of its days): the next longest trip, and no first photo.
 */
export function lifeSoFar(life: Life, photos: Map<string, PhotoRecord>, mine: Mine = {}): SoFar | null {
  if (!life.years.length) return null;
  const first = life.years[0].year;
  const homes = [...new Set(homeRuns(life.homes).map((run) => run.place))];
  const countries = [
    ...new Set([...homes.map((home) => life.countryOf(home)), ...life.trips.flatMap((trip) => trip.countries)].filter(Boolean)),
  ];
  const music = new Map<string, number>();
  for (const month of life.months.values()) for (const [artist, minutes] of month.music) music.set(artist, (music.get(artist) ?? 0) + minutes);
  const firstMonth = [...life.months.values()].find((m) => m.photoIds.length);
  const onPhone = firstMonth ? photos.get(firstMonth.photoIds[0]) : undefined;
  // photos counted on a computer (in a snapshot) have a month and a place, but no picture on the phone
  const counted = [...life.months.values()].find((m) => m.photos > 0);
  const found =
    counted && (!onPhone || counted.month < onPhone.day.slice(0, 7))
      ? { day: counted.month, place: counted.places[0]?.[0] ?? null }
      : onPhone
        ? { day: onPhone.day, place: onPhone.place ?? null }
        : null;
  const firstPhoto = found && !inCare(mine, found.day) ? found : null;
  const person = life.people.find((p) => !p.group && !isGone(mine, p.name));
  const tripCared = (trip: Trip) => {
    for (let day = trip.start; day <= trip.end; day = addDays(day, 1)) if (inCare(mine, day)) return true;
    return false;
  };
  const longest = [...life.trips].sort((a, b) => b.days - a.days).find((trip) => !tripCared(trip)) ?? null;
  const facts = [
    life.photos ? count(life.photos, 'photo') : '',
    life.people.length ? count(life.people.filter((p) => !p.group).length, 'person', 'people') + ' I wrote to' : '',
    life.messages ? count(life.messages, 'message') : '',
    life.trips.length ? count(life.trips.length, 'trip') : '',
    countries.length ? count(countries.length, 'country', 'countries') : '',
    homes.length ? count(homes.length, 'home') : '',
    life.posts ? count(life.posts, 'post') : '',
    life.notes ? `${thousands(life.notes)} ${life.notes === 1 ? 'note' : 'notes'} of your own` : '',
  ].filter(Boolean);
  const top = mostCommon(music, 1)[0];
  return {
    // "Since 2019", never "2019–2025": a span with an end year reads like the dates on a gravestone
    span: `Since ${first}`,
    facts,
    firstPhoto,
    longestTrip: longest,
    closest: person ? { name: person.name, messages: person.messages, since: person.first } : null,
    favouriteArtist: top ? { name: top[0], hours: top[1] / 60 } : null,
    countries,
    homes,
  };
}

export type Lately = {
  /** the three months looked at, and the same three a year before */
  since: string;
  until: string;
  people: [string, number][];
  /** people you wrote to often a year before, and much less now */
  drifted: { name: string; then: number; now: number }[];
  /** people you hardly wrote to a year before */
  newer: string[];
  music: string[];
  places: string[];
};

function monthsBack(month: string, n: number): string {
  const total = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 - n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

/**
 * The last three months that have messages, photos or music, against the same three months a year before. With `mine`,
 * nobody I marked gone or quiet is named, and a month I handle with care (or a month of a year I do) counts for nothing.
 */
export function lately(life: Life, today: string, mine: Mine = {}): Lately | null {
  const now = today.slice(0, 7);
  const active = [...life.months.values()].filter((m) => m.month <= now && (m.talk.length || m.photos || m.music.length) && !inCare(mine, m.month));
  if (!active.length) return null;
  const until = active[active.length - 1].month;
  const window = [0, 1, 2].map((n) => monthsBack(until, n));
  const before = window.map((m) => monthsBack(m, 12));
  const sum = (keys: string[], pick: (m: NonNullable<ReturnType<typeof life.months.get>>) => [string, number][]) => {
    const total = new Map<string, number>();
    for (const key of keys) {
      const m = inCare(mine, key) ? undefined : life.months.get(key);
      if (m) for (const [name, n] of pick(m)) total.set(name, (total.get(name) ?? 0) + n);
    }
    return total;
  };
  const talk = (m: NonNullable<ReturnType<typeof life.months.get>>) => m.talk.filter(([name]) => !outOfTouch(mine, name));
  const talkNow = sum(window, talk);
  const talkThen = sum(before, talk);
  const drifted = mostCommon(talkThen)
    .filter(([name, then]) => then >= 20 && (talkNow.get(name) ?? 0) <= then / 4 && !name.endsWith(' (group)'))
    .slice(0, 3)
    .map(([name, then]) => ({ name, then, now: talkNow.get(name) ?? 0 }));
  const newer = mostCommon(talkNow)
    .filter(([name, n]) => n >= 20 && (talkThen.get(name) ?? 0) <= n / 4 && !name.endsWith(' (group)'))
    .slice(0, 3)
    .map(([name]) => name);
  return {
    since: window[2],
    until,
    people: mostCommon(talkNow, 3),
    drifted,
    newer,
    music: mostCommon(sum(window, (m) => m.music), 3).map(([name]) => name),
    places: mostCommon(sum(window, (m) => m.places), 3).map(([name]) => name),
  };
}

/** `from` is the day it happened, for an anniversary, or the day of a plan; `note` is the note it comes from. */
export type ComingUp = { day: string; text: string; kind: 'anniversary' | 'plan'; from: string; note?: string };

/** The next few weeks: anniversaries of your own dated notes and of trips, and notes you've dated in the future. */
export function comingUp(life: Life, today: string, days = 31): ComingUp[] {
  const end = addDays(today, days);
  const out: ComingUp[] = [];
  const thisYear = Number(today.slice(0, 4));
  const next = (date: string): string | null => {
    for (const year of [thisYear, thisYear + 1]) {
      const day = `${year}${date.slice(4, 10)}`;
      if (day.slice(5) === '02-29' && !(year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0))) continue;
      if (day >= today && day <= end) return day;
    }
    return null;
  };
  for (const month of life.months.values()) {
    for (const note of month.notes) {
      if (note.date.length !== 10) continue;
      if (note.date > today) {
        if (note.date <= end) out.push({ day: note.date, text: note.title, kind: 'plan', from: note.date, note: note.id });
        continue;
      }
      const day = next(note.date);
      const years = day ? Number(day.slice(0, 4)) - Number(note.date.slice(0, 4)) : 0;
      if (day && years > 0) out.push({ day, text: `${count(years, 'year')} since: ${note.title}`, kind: 'anniversary', from: note.date, note: note.id });
    }
  }
  for (const trip of life.trips) {
    if (trip.note) continue; // the note about the trip has its own anniversary, in your words
    const day = next(trip.start);
    const years = day ? Number(day.slice(0, 4)) - Number(trip.start.slice(0, 4)) : 0;
    if (day && years > 0) out.push({ day, text: `${count(years, 'year')} since I set off for ${tripPlaces(trip)}`, kind: 'anniversary', from: trip.start });
  }
  // plans known only by their month: shown when that month comes
  for (const month of life.months.values()) {
    if (month.month > today.slice(0, 7) && month.month <= end.slice(0, 7)) {
      for (const note of month.notes) if (note.date.length === 7) out.push({ day: `${note.date}-01`, text: `${note.title} (${monthTitle(note.date)})`, kind: 'plan', from: `${note.date}-01`, note: note.id });
    }
  }
  return out.sort((a, b) => dayNumber(a.day) - dayNumber(b.day) || a.text.localeCompare(b.text));
}

/** Notes dated after today: plans, in the order they come. A plan for "2027" counts; one for this year doesn't. */
export function plans(life: Life, today: string): Note[] {
  const all = [...life.months.values()].flatMap((m) => m.notes).concat(life.years.flatMap((y) => y.yearNotes));
  return all.filter((note) => note.date > today).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function inWords(day: string, today: string): string {
  const n = dayNumber(day) - dayNumber(today);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  return when(day);
}
