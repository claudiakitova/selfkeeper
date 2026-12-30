// A trip's own page, like opening an album: its places and days, where I was day by day (the towns of my photos and my
// location history), my photos of it, what I wrote while away (my notes, diary, posts, comments, Keep notes, story
// captions and my replies in chats on those days), who I wrote to, and the trips before and after. Words first; the
// few counts come last. Plain functions over a Life, tested in Node.

import { touchesCare } from './care.ts';
import { dayNumber, MONTH_NAMES, SHORT, span } from './dates.ts';
import { tripPlaces, type Life, type Note } from './life.ts';
import { isTown, type Trip } from './places.ts';
import type { FileLife } from './readers.ts';
import { coveredNote, coveredTalk } from './secret.ts';
import { tripName, tripPhotoIds, type PhotoOf } from './story.ts';
import { shortBeside } from './theirday.ts';

/** A stretch of days in the same towns: "Apr 5 to 11: Tokyo", "Apr 12: Tokyo and Kyoto". */
export type Stretch = { days: string[]; towns: string[]; line: string };

/** Something I wrote during the trip, with where it's from ("my note", "my Instagram post", "my reply to Anna Berg"). */
export type Written = { key: string; day: string; from: string; title: string; text: string; note: Note | null; person: string | null; /** for a reply: "Aug 16", the day they wrote when it was another */ wrote?: string };

export type TripPage = {
  trip: Trip;
  /** "Tokyo, Kyoto" */
  title: string;
  /** my own name for it when I gave one and it isn't already among what I wrote ("Two weeks in Japan"), else "" */
  name: string;
  /** "Apr 5–18, 2025 · 14 days · Japan" */
  line: string;
  stretches: Stretch[];
  photoIds: string[];
  /** my notes, diary, posts and the rest, in the order of the days */
  wrote: Written[];
  /** my replies in chats on those days, in the order of the days */
  replies: Written[];
  /** the people I wrote to while away, most replies first */
  people: string[];
  /** the months the trip falls in: "2025-04" */
  months: string[];
  before: Trip | null;
  after: Trip | null;
};

/** "Apr 5", or "Apr 5, 2025" when the year isn't the trip's. */
function short(day: string, year: string): string {
  const text = `${SHORT[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;
  return day.startsWith(year) ? text : `${text}, ${day.slice(0, 4)}`;
}

/** "Saturday, April 5": a day as a screen reader says it. */
export function dayName(day: string): string {
  const weekday = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(`${day}T12:00:00Z`).getUTCDay()];
  return `${weekday}, ${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;
}

function townsLine(towns: string[]): string {
  if (!towns.length) return 'no places kept';
  if (towns.length === 1) return towns[0];
  return `${towns.slice(0, -1).join(', ')} and ${towns[towns.length - 1]}`;
}

/** The trip's days, joined into stretches of the same towns, with the towns that day's photos were taken in first. */
export function stretches(trip: Pick<Trip, 'start' | 'end'>, townsOn: (day: string) => string[]): Stretch[] {
  const out: Stretch[] = [];
  const year = trip.start.slice(0, 4);
  for (let n = dayNumber(trip.start); n <= dayNumber(trip.end); n++) {
    const day = new Date(n * 86_400_000).toISOString().slice(0, 10);
    const towns = townsOn(day);
    const last = out[out.length - 1];
    if (last && last.towns.join('|') === towns.join('|')) last.days.push(day);
    else out.push({ days: [day], towns, line: '' });
  }
  for (const stretch of out) {
    const first = stretch.days[0];
    const end = stretch.days[stretch.days.length - 1];
    const md = (day: string) => `${SHORT[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;
    const other = first.startsWith(year) ? '' : `, ${first.slice(0, 4)}`; // a year other than the trip's start
    const when =
      first === end
        ? short(first, year)
        : first.slice(0, 7) === end.slice(0, 7)
          ? `${md(first)} to ${Number(end.slice(8, 10))}${other}`
          : first.slice(0, 4) === end.slice(0, 4)
            ? `${md(first)} to ${md(end)}${other}`
            : `${short(first, year)} to ${short(end, year)}`;
    stretch.line = `${when}: ${townsLine(stretch.towns)}`;
  }
  return out;
}

type Files = Pick<FileLife, 'replies' | 'located'>;

/** Where I was each day of a trip: the towns of that day's photos, most photos first, then the towns of the location history. */
export function townsOf(life: Pick<Life, 'photosByDay' | 'homes'>, files: Pick<FileLife, 'located'>, trip: Pick<Trip, 'start' | 'end'>, photoOf: PhotoOf): (day: string) => string[] {
  const inTrip = (day: string) => trip.start <= day && day <= trip.end;
  const located = new Map<string, string[]>();
  const tracked = new Set<string>(); // from my location history, which counts no photos (readers.ts: located)
  for (const [town, days] of files.located) {
    for (const [day, taken] of days) {
      if (!inTrip(day)) continue;
      if (!taken) tracked.add(`${day} ${town}`);
      const list = located.get(day);
      if (list) list.push(town);
      else located.set(day, [town]);
    }
  }
  return (day) => {
    const counted = new Map<string, number>();
    for (const id of life.photosByDay.get(day) ?? []) {
      const place = photoOf(id)?.place;
      if (place && isTown(place)) counted.set(place, (counted.get(place) ?? 0) + 1);
    }
    const towns = [...counted.entries()].sort((a, b) => b[1] - a[1]).map(([town]) => town);
    for (const town of located.get(day) ?? []) if (!towns.includes(town)) towns.push(town);
    // a photo with my home town on it in the middle of a trip was sent to me: that day is where the others were taken,
    // unless my location history was at home too
    const home = trip.start < day && day < trip.end ? life.homes.get(day.slice(0, 7)) : undefined;
    const away = towns.filter((town) => town !== home || tracked.has(`${day} ${town}`));
    return away.length ? away : towns;
  };
}

/** Everything a trip's page shows. `photoOf` gives a photo's day and place; `keepOut` names someone I keep quiet; `cared` says
 * which days are in a time I handle with care: my answer to a message from before the trip can be to one of those. */
export function tripPage(life: Life, files: Files, start: string, photoOf: PhotoOf, keepOut: (name: string) => boolean = () => false, cared: (day: string) => boolean = () => false): TripPage | null {
  const index = life.trips.findIndex((trip) => trip.start === start);
  if (index < 0) return null;
  const trip = life.trips[index];
  const inTrip = (day: string) => trip.start <= day && day <= trip.end;

  const townsOn = townsOf(life, files, trip, photoOf);
  const months: string[] = [];
  for (let month = trip.start.slice(0, 7); month <= trip.end.slice(0, 7); ) {
    months.push(month);
    const [y, m] = month.split('-').map(Number);
    month = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  }

  const wrote: Written[] = [];
  const add = (day: string, from: string, title: string, text: string, note: Note | null = null) => {
    if (!inTrip(day) || !(title || text)) return;
    const [shown, more] = coveredNote(title, text);
    wrote.push({ key: `w${wrote.length}`, day, from, title: shown, text: more, note, person: null });
  };
  for (const key of months) {
    const month = life.months.get(key);
    if (!month) continue;
    for (const note of month.notes) if (note.date.length === 10) add(note.date, 'my note', note.title, note.note, note);
    for (const own of month.own ?? []) if (own.kind === 'line') add(own.date, 'my line that day', '', own.title);
    for (const [day, text] of month.diary) add(day, 'my diary', '', text);
    for (const [day, where, text] of month.posts) add(day, `my ${where} post`, '', text);
    for (const [day, where, text] of month.comments) add(day, `my ${where.split(',')[0]} comment`, '', text);
    for (const [day, text] of month.kept) add(day, 'my Keep notes', '', text);
    for (const [day, text] of month.stories) add(day, 'my Instagram story', '', text);
  }
  wrote.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));

  const replies: Written[] = [];
  const byPerson = new Map<string, number>();
  for (const [day, person, said, reply, wrote] of files.replies) {
    if (!inTrip(day) || touchesCare(cared, { day, wrote })) continue;
    const [theirs, answer] = coveredTalk(said, reply);
    replies.push({ key: `r${replies.length}`, day, from: `my reply to ${person}`, title: theirs, text: answer, note: null, person, ...(wrote ? { wrote: shortBeside(wrote, day) } : {}) });
    byPerson.set(person, (byPerson.get(person) ?? 0) + 1);
  }
  replies.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  // someone I keep quiet (`keepOut`) is not ranked among who I wrote to; my replies to them stay with the days, as I wrote them
  const people = [...byPerson.entries()].filter(([name]) => !keepOut(name)).sort((a, b) => b[1] - a[1]).map(([name]) => name);

  const name = trip.note && !wrote.some((w) => w.title === trip.note || w.text === trip.note) ? trip.note : '';
  const facts = [span(trip.start, trip.end), trip.days === 1 ? '1 day' : `${trip.days} days`];
  if (trip.countries.length) facts.push(trip.countries.slice(0, 3).join(', '));

  return {
    trip,
    title: tripPlaces(trip),
    name,
    line: facts.join(' · '),
    stretches: stretches(trip, townsOn),
    photoIds: tripPhotoIds(trip, life.months, photoOf),
    wrote,
    replies,
    people,
    months,
    before: index > 0 ? life.trips[index - 1] : null,
    after: index < life.trips.length - 1 ? life.trips[index + 1] : null,
  };
}

/** What a step to another trip is called: my name for it, or its places, and its year ("Istanbul, 2023"). A trip in a
 * time I handle with care (`inCare`) says only its year ("A trip in 2021"): its page asks first, and its name stays there. */
export function tripStep(trip: Pick<Trip, 'note' | 'places' | 'start'>, inCare = false): string {
  return inCare ? `A trip in ${trip.start.slice(0, 4)}` : `${tripName(trip)}, ${trip.start.slice(0, 4)}`;
}
