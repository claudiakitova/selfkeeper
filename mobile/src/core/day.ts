// One day of my life, for the day screen: the date and how long ago, where I was, that day's photos, what I wrote, what
// was in my calendar, a first message with someone or a book I finished, and my replies in chats that day. Only what
// the data keeps by day: who I talked to is kept by month (with the first and last day of each person), so it isn't here.

import { daysOf } from './care.ts';
import { careOf } from './chapters.ts';
import { count, dayNumber, span, thousands } from './dates.ts';
import { eventsOn, type DayEvent } from './events.ts';
import { tripPlaces, type Life, type Note } from './life.ts';
import type { Trip } from './places.ts';
import { saidUnder, type Mine } from './mine.ts';
import { firstName } from './person.ts';
import type { FileLife } from './readers.ts';
import { dateLabel, howSoon } from './today.ts';
import { wroteOn } from './theirday.ts';
import { asPair } from './twin.ts';

/** Something I wrote that day, with where it is from: "my note", "my Facebook post", "my diary". */
export type Wrote = { key: string; from: string; text: string; title: string; note: Note | null; /** a line of a file: its kind and words as Ask has them (fixes.ts) */ kind?: string; words?: string };

/** An exchange, on the day I answered and on the day they wrote when it was another: ` on Aug 16` goes with the side
 * that isn't of this day, and is empty otherwise. */
export type Reply = { key: string; name: string; person: string; said: string; reply: string; wroteOn: string; answeredOn: string; days: string[] };

export type DayView = {
  day: string;
  /** "Wednesday, December 15, 2021 · 5 years ago" */
  title: string;
  /** the places of that day's photos, most first, or the towns of the location history */
  places: [string, number][];
  /** the trip the day was part of */
  trip: Trip | null;
  /** "Part of my trip to Lisbon, Sintra, Aug 13–21, 2021" */
  tripLine: string;
  photoIds: string[];
  wrote: Wrote[];
  /** what my calendar has, a repeating event too: `events` has the same with the hour (events.ts) */
  calendar: string[];
  events: DayEvent[];
  /** workouts, calls, and reminders I ticked off */
  did: { key: string; kind: string; text: string }[];
  /** a first message with someone, a book I finished */
  also: { key: string; text: string; person: string | null }[];
  /** my replies that day, and to what they wrote that day, in their order; the page shows the first few */
  replies: Reply[];
  empty: boolean;
};

/** "Wednesday, December 15, 2021". */
export function longDate(day: string): string {
  return `${dateLabel(day)}, ${day.slice(0, 4)}`;
}

/** The top of a day's screen: "December 15, 2021" as the title and "Wednesday · 5 years ago" under it, short words so
 * large text wraps between them and not inside one; and all of it in one sentence for a screen reader. */
export function dayHeading(day: string, today: string): { title: string; under: string; spoken: string } {
  const [weekday, ...rest] = longDate(day).split(', ');
  const ago = agoWords(day, today);
  return { title: rest.join(', '), under: `${weekday} · ${ago}`, spoken: `${longDate(day)}, ${ago}` };
}

/** How long ago a day was, in plain words: "5 years ago", "3 months ago", "2 weeks ago", "yesterday", "today"; a day to
 * come says how soon ("in 3 days"). */
export function agoWords(day: string, today: string): string {
  const n = dayNumber(today) - dayNumber(day);
  if (n < 0) return howSoon(day, today);
  if (n === 0) return 'today';
  if (n === 1) return 'yesterday';
  if (n < 14) return `${n} days ago`;
  if (n < 45) return `${Math.round(n / 7)} weeks ago`;
  if (n < 350) return `${Math.max(2, Math.round(n / 30.44))} months ago`;
  // whole years, with a few days to spare, so a day near this one in another year says the same as On this day
  return `${count(Math.max(1, Math.floor((n + 7) / 365.25)), 'year')} ago`;
}

/** A real day "YYYY-MM-DD", or null. */
export function realDay(given: string | undefined): string | null {
  if (!given || !/^\d{4}-\d{2}-\d{2}$/.test(given)) return null;
  const [y, m, d] = given.split('-').map(Number);
  const back = new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
  return back === given ? given : null;
}

type Files = Pick<FileLife, 'replies' | 'located'>;

/** Everything one day holds. `placeOf` gives a photo's place, when it's known. */
export function dayView(life: Life, files: Files, day: string, today: string, placeOf: (id: string) => string | null | undefined): DayView {
  const month = life.months.get(day.slice(0, 7));
  const photoIds = life.photosByDay.get(day) ?? [];
  const where = new Map<string, number>();
  for (const id of photoIds) {
    const place = placeOf(id);
    if (place) where.set(place, (where.get(place) ?? 0) + 1);
  }
  let places = [...where.entries()].sort((a, b) => b[1] - a[1]);
  if (!places.length) {
    // no photos with a place: the towns the location history has for that day
    places = [...files.located.entries()].filter(([, days]) => days.has(day)).map(([town]) => [town, 0] as [string, number]);
  }
  const trip = life.trips.find((t) => t.start <= day && day <= t.end) ?? null;

  const wrote: Wrote[] = [];
  for (const note of month?.notes ?? []) {
    if (note.date === day) wrote.push({ key: `note${note.id}`, from: 'my note', title: note.title, text: note.note, note });
  }
  for (const [d, text] of month?.diary ?? []) if (d === day) wrote.push({ key: `diary${wrote.length}`, from: 'my diary', title: '', text, note: null, kind: 'diary' });
  for (const [d, where2, text] of month?.posts ?? []) {
    if (d === day) wrote.push({ key: `post${wrote.length}`, from: `my ${where2} post`, title: '', text, note: null, kind: `${where2} post` });
  }
  for (const [d, text] of month?.kept ?? []) if (d === day) wrote.push({ key: `kept${wrote.length}`, from: 'my Keep notes', title: '', text, note: null, kind: 'Keep note' });
  for (const [d, text] of month?.stories ?? []) {
    if (d === day && text) wrote.push({ key: `story${wrote.length}`, from: 'my Instagram story', title: '', text, note: null, kind: 'Instagram story' });
  }
  for (const [d, where2, text] of month?.comments ?? []) {
    if (d === day) wrote.push({ key: `comment${wrote.length}`, from: `my ${where2.split(',')[0]} comment`, title: '', text, note: null, kind: 'comment', words: `${where2}: ${text}` });
  }

  for (const [d, from, text] of month?.other ?? []) if (d === day) wrote.push({ key: `other${wrote.length}`, from: `from ${from}`, title: '', text, note: null, kind: `from ${from}` });

  const events = eventsOn(life.months, day);
  const calendar = events.map(({ text }) => text);
  const did = (month?.did ?? []).filter(([d]) => d === day).map(([, kind, text], i) => ({ key: `did${i}`, kind, text }));
  const also: DayView['also'] = [];
  for (const person of life.people) {
    if (person.first === day && !person.group) also.push({ key: `first${person.name}`, text: `My first message with ${person.name}`, person: person.name });
  }
  for (const [d, title, author] of month?.books ?? []) {
    if (d === day) also.push({ key: `book${title}`, text: `Finished ${title}${author ? ` by ${author}` : ''}`, person: null });
  }

  // of twenty thousand replies only this day's: a question may look at hundreds of days
  const replies = files.replies.filter((one) => one[0] === day || one[4] === day).map(asPair)
    .map((pair, i) => ({
      key: `reply${i}`,
      name: firstName({ name: pair.person, group: false }),
      person: pair.person,
      said: pair.said,
      reply: pair.reply,
      wroteOn: pair.wrote === day ? '' : wroteOn(day, pair.wrote),
      answeredOn: pair.day === day ? '' : wroteOn(day, pair.day),
      days: daysOf(pair),
    }));

  return {
    day,
    title: `${longDate(day)} · ${agoWords(day, today)}`,
    places,
    trip,
    tripLine: trip ? `Part of my trip to ${tripPlaces(trip)}, ${span(trip.start, trip.end)}` : '',
    photoIds,
    wrote,
    calendar,
    events,
    did,
    also,
    replies,
    empty: !photoIds.length && !places.length && !trip && !wrote.length && !calendar.length && !did.length && !also.length && !replies.length,
  };
}

/** What my phone and my mood diary counted on a day: my steps, the sleep of the night before, my mood. They alone make no day with
 * something in it, but a page that leaves them out can't say that there is nothing. */
export function dayNumbers(files: Pick<FileLife, 'steps' | 'sleep' | 'moods'>, day: string): { key: 'steps' | 'sleep' | 'mood'; text: string }[] {
  const month = day.slice(0, 7);
  const steps = files.steps.get(month)?.get(day);
  const slept = files.sleep.get(month)?.get(day);
  const moods = [...new Set((files.moods.get(month) ?? []).filter(([at]) => at === day).map(([, mood]) => mood))];
  return [
    ...(steps ? [{ key: 'steps' as const, text: `${thousands(Math.round(steps))} steps` }] : []),
    ...(slept ? [{ key: 'sleep' as const, text: `Slept ${Math.floor(slept / 60)} h ${Math.round(slept % 60)} min the night before` }] : []),
    ...(moods.length ? [{ key: 'mood' as const, text: `Mood: ${moods.join(', ')}` }] : []),
  ];
}

/** Whom I wrote to on a day without answering anything: my first words to them, which stand on no other line of the page. */
export function wroteFirstTo(files: Pick<FileLife, 'said' | 'replies'>, day: string): string[] {
  const answered = new Set(files.replies.filter(([at, , , , wrote]) => at === day || wrote === day).map(([, name]) => name));
  return [...new Set(files.said.filter(([at, chat]) => at === day && !answered.has(chat)).map(([, chat]) => chat))];
}

/** Every day up to today that has something to show on its own screen, my line about it included, oldest first. */
export function daysWithSomething(life: Life, files: Files, today: string, mine: Mine = {}): string[] {
  const days = new Set<string>(life.photosByDay.keys());
  for (const [day] of saidUnder(mine, 'day:')) if (realDay(day)) days.add(day);
  for (const m of life.months.values()) {
    for (const note of m.notes) if (note.date.length === 10) days.add(note.date);
    for (const list of [m.diary, m.posts, m.calendar, m.did, m.kept, m.comments, m.books, m.other ?? []]) for (const [day] of list) days.add(day);
    for (const [day, caption] of m.stories) if (caption) days.add(day);
  }
  for (const person of life.people) if (!person.group && person.first) days.add(person.first);
  for (const [day, , , , wrote] of files.replies) {
    days.add(day);
    if (wrote) days.add(wrote);
  }
  for (const town of files.located.values()) for (const day of town.keys()) days.add(day);
  for (const trip of life.trips) for (let n = dayNumber(trip.start); n <= dayNumber(trip.end); n++) days.add(new Date(n * 86_400_000).toISOString().slice(0, 10));
  return [...days].filter((day) => day.length === 10 && day <= today).sort();
}

/** The days of the talks on a day: my answers of that day, and what I answered on another. */
export function talkDays(files: Pick<FileLife, 'replies'>, day: string): string[] {
  const out = new Set<string>();
  for (const [answered, , , , wrote] of files.replies) if (answered === day || wrote === day) for (const one of daysOf({ day: answered, wrote })) out.add(one);
  return [...out];
}

/** The nearest days before and after `day` that have something. */
export function neighbors(days: string[], day: string): { before: string | null; after: string | null } {
  let lo = 0;
  let hi = days.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (days[mid] < day) lo = mid + 1;
    else hi = mid;
  }
  const after = days[lo] === day ? days[lo + 1] : days[lo];
  return { before: days[lo - 1] ?? null, after: after ?? null };
}

/**
 * The year or month in care a day's page must ask about first, the way the year, month and trip pages do: the time I
 * marked ("2021" or "2021-03"), or null when the day isn't in care or I already chose to open that time (`opened`). So
 * a day reached from anywhere (Coming up, Ask, a memory, the day before or after) never opens a time in care by itself.
 * A day beside such a time asks too when a talk goes from one to the other: `talks` are the days of its talks (dayView).
 */
export function careToAsk(mine: Mine, day: string, opened: readonly string[], talks: readonly string[] = []): string | null {
  for (const one of [day, ...talks]) {
    const care = careOf(mine, one);
    if (care && !opened.includes(care.time)) return care.time;
  }
  return null;
}

/**
 * What a step to the day before or after carries: the time in care I opened, when the next day is in that same time, so
 * walking through a month I chose to open doesn't ask on every day. A step into another time in care carries nothing,
 * so that day asks first. A talk that goes over the edge of that time counts as being in it (`talks`: the days of the talks
 * on the day I leave and on the next one). undefined when there is nothing to carry.
 */
export function carriedOpen(mine: Mine, from: string, to: string, opened: readonly string[], talks: { from: readonly string[]; to: readonly string[] } = { from: [], to: [] }): string | undefined {
  const times = (days: readonly string[]) => new Set(days.flatMap((day) => careOf(mine, day)?.time ?? []));
  const there = times([to, ...talks.to]);
  return [...times([from, ...talks.from])].find((time) => there.has(time) && opened.includes(time));
}
