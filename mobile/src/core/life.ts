// A life, month by month: the photos on the phone, everything the downloads say, and the notes someone writes.
// The same rules as the page toolkit/selfkeeper/selfkeeper.py makes (render): your own notes first, then trips, work,
// where you were, who you talked to, what you listened to, watched and read, and what you wrote.

import { addDays, count, joined, MONTH_NAMES, thousands } from './dates.ts';
import { fixed1, homes, isTown, saidTowns, trips, type DaysByPlace, type ToldHome, type Towns, type Trip } from './places.ts';
import { FileLife, type CalendarRow, type Counter } from './readers.ts';

/** A photo as the phone's library gives it: when it was taken and, if the phone knew, where. */
export type PhotoRecord = {
  id: string;
  day: string;
  lat?: number | null;
  lon?: number | null;
  /** The place's name, worked out once when the photo is read (towns.placeName). */
  place?: string | null;
};

/** A line of one's own, like a row of my_events.csv. date: "2021", "2021-03" or "2021-03-14".
 * fromFile: it came from a my_events.csv in a download. Changing or deleting it on the phone leaves the file as it is:
 * the phone keeps a note of its own that stands `instead` of the file's (the file note's noteKey), and `removed` when
 * I deleted it, so the file's note stops showing. */
/** `own`: a plan one of the pages wrote down for me, since I put words of mine in it (planned.ts). */
export type Note = { id: string; date: string; title: string; note: string; fromFile?: boolean; instead?: string; removed?: boolean; own?: true };

/** What tells one note of a file from another: its date, title and text. */
export function noteKey(note: Pick<Note, 'date' | 'title' | 'note'>): string {
  return `${note.date}\n${note.title}\n${note.note}`;
}

/** The notes kept on the phone that show: all but the ones that only say a file's note was deleted. */
export function shownNotes(kept: Note[]): Note[] {
  return kept.some((note) => note.removed) ? kept.filter((note) => !note.removed) : kept;
}

/** What the downloads say, without the notes I changed or deleted on the phone. The same object when there are none. */
export function withoutChanged(files: FileLife, kept: Note[]): FileLife {
  const changed = new Set(kept.flatMap((note) => (note.instead ? [note.instead] : [])));
  if (!changed.size) return files;
  const notes: FileLife['notes'] = new Map();
  for (const [month, items] of files.notes) {
    const left = items.filter(([date, title, note]) => !changed.has(noteKey({ date, title, note })));
    if (left.length) notes.set(month, left);
  }
  return Object.assign(Object.create(Object.getPrototypeOf(files)) as FileLife, files, { notes });
}

/** A note of this life by its id, wherever it came from. */
export function findNote(life: Pick<Life, 'months' | 'years'>, id: string): Note | undefined {
  for (const month of life.months.values()) for (const note of month.notes) if (note.id === id) return note;
  for (const year of life.years) for (const note of year.yearNotes) if (note.id === id) return note;
  return undefined;
}
export type Home = ToldHome & { id: string };

type Dated2 = [string, string];
type Dated3 = [string, string, string];

export type MonthView = {
  month: string;
  photos: number;
  photoIds: string[];
  /** place → photos taken there, most first */
  places: [string, number][];
  notes: Note[];
  /** trips that start this month */
  trips: Trip[];
  work: Dated2[];
  /** places from the location history, most visits first */
  visited: [string, number][];
  /** person → messages both ways, most first */
  talk: [string, number][];
  /** artist → minutes, most first */
  music: [string, number][];
  watched: [string, number][];
  books: Dated3[];
  hours: [string, number][];
  moods: Dated2[];
  periods: string[];
  /** night → minutes asleep */
  sleep: Counter;
  /** day → steps */
  steps: Counter;
  diary: Dated2[];
  calendar: CalendarRow[];
  /** workouts and reminders done, from this phone, and calls, from a computer: day, 'workout', 'reminder' or 'call', and what */
  did: Dated3[];
  kept: Dated2[];
  stories: Dated2[];
  comments: Dated3[];
  searches: [string, number][];
  asked: Dated2[];
  posts: Dated3[];
  /** lines of services no reader knows, which I said yes to (core/anyfile.ts): day, from, text */
  other?: Dated3[];
  /** what I typed on the phone about this month, only on My story (core/own.ts) */
  own?: Own[];
};

/** Something I typed that has a time and isn't a note: my line about a day, or a show or book I said when I watched or
 * read. `until` is the second year when I wasn't sure; `text` is my own line about the show or book. */
export type Own = { key: string; kind: 'line' | 'show' | 'book'; date: string; until: string; title: string; text: string };

export type YearView = {
  year: string;
  photos: number;
  places: [string, number][];
  /** "At home in Berlin. A trip to Lisbon and Sintra, 9 days. Talked most with Leo, Anna and Grandpa. Listened most to …" */
  line: string;
  /** notes known only by the year: shown first */
  yearNotes: Note[];
  months: MonthView[];
  trips: number;
  notes: number;
  messages: number;
  posts: number;
  home: string | null;
  /** what I typed on the phone and know only by this year, only on My story (core/own.ts) */
  own?: Own[];
};

export type Person = { name: string; first: string; last: string; messages: number; mine: number; busiest: string; group: boolean };

export type Life = {
  years: YearView[];
  months: Map<string, MonthView>;
  trips: Trip[];
  /** month → home town */
  homes: Map<string, string>;
  /** the last month of the newest home here, when I said that I left it then: where I live now isn't known */
  homeLeft?: string;
  people: Person[];
  photos: number;
  notes: number;
  messages: number;
  posts: number;
  /** "2019–2025 · 242 photos · 4,215 messages with 7 people · 5 trips · 8 notes of my own" */
  summary: string;
  /** towns in the photos and the location history, most days first: what someone can pick as a home */
  towns: string[];
  /** the months I was seen in each town, so a town seen only in a time I handle with care can stay off a list */
  townMonths: Map<string, string[]>;
  /** photo IDs by day, for "On this day" */
  photosByDay: Map<string, string[]>;
  /** the country of a town, for trips and the countries you've been to */
  countryOf: (place: string) => string;
  /** where a town of my life is: of two towns of one name, the one I was in */
  whereIs: (place: string) => [number, number] | null;
  /** every country there is, for the one I type */
  lands: () => readonly string[];
  /** what was read from the downloads, and what wasn't */
  read: Counter;
  skipped: Counter;
  /** what this phone brings by itself (phone.ts: Health and my calendar), and from when to when */
  itself: FileLife['itself'];
  /** how far each kind goes in my downloads */
  held: FileLife['held'];
  /** person → the last day their birthday came around, from my contacts, and the year they were born when it is there */
  born: FileLife['born'];
  bornIn: FileLife['bornIn'];
};

function bump(counter: Counter, key: string, by = 1): void {
  counter.set(key, (counter.get(key) ?? 0) + by);
}

/** Most first; a tie keeps the order they first appeared in (Python's Counter.most_common). */
export function mostCommon(counter: Counter | undefined, limit = Infinity): [string, number][] {
  if (!counter) return [];
  return [...counter.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
}

function compareTuples(a: readonly (string | undefined)[], b: readonly (string | undefined)[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return (a[i] ?? '') < (b[i] ?? '') ? -1 : 1;
  return a.length - b.length;
}
function sorted<T extends readonly (string | undefined)[]>(items: T[] | undefined): T[] {
  return [...(items ?? [])].sort(compareTuples);
}

/** The place a photo is in: worked out when it was read, or now. */
export function placeOf(photo: PhotoRecord, towns: Towns): string | null {
  return photo.place !== undefined ? photo.place : towns.placeName(photo.lat, photo.lon);
}

export const oneName = (country = '') => (/^(?:USA|US|U\.S\.A?\.|America)$/u.test(country) ? 'United States' : /^(?:UK|Great Britain)$/u.test(country) ? 'United Kingdom' : country);

/** Whether I said of this trip that it was none, by its first day. That day is another one when the days are told by another clock than
 * when I said it (dates.ts: daysByPhone): the day after, or the day before for a trip of one day. A trip that has the day itself comes first. */
function isTrip(trip: Trip, day: string, all: readonly Trip[]): boolean {
  if (trip.start <= day && day <= trip.end) return true;
  return (trip.start === addDays(day, 1) || (trip.start === trip.end && trip.end === addDays(day, -1))) && !all.some((one) => one.start <= day && day <= one.end);
}

/** What I said isn't so (mine.ts: notSo): towns that were never my home, and trips that were none, by a day of theirs. */
export type NotSo = { homes?: readonly string[]; trips?: readonly string[] };

export function buildLife(photos: PhotoRecord[], myNotes: Note[], myHomes: Home[], towns: Towns, files = new FileLife(), notSo: NotSo = {}): Life {
  // Days in each town: the location history first, then the photos (selfkeeper.py reads them in that order). A snapshot
  // from a computer counts photos too; in months this phone has photos for, the phone's photos count and the snapshot's don't.
  const phoneMonths = new Set(photos.map((photo) => photo.day.slice(0, 7)));
  // Valencia is the one in Spain when that is where my days there were, though the biggest Valencia is in Venezuela
  const spots = new Map([...files.spots].map(([town, days]) => [town, new Map(days)]));
  const located: DaysByPlace = new Map(
    [...files.located].map(([town, days]) => [town, new Map([...days].map(([day, n]) => [day, phoneMonths.has(day.slice(0, 7)) ? 0 : n]))]),
  );
  const photoMonths = new Map<string, { photos: number; ids: string[]; places: Counter }>();
  const photosByDay = new Map<string, string[]>();
  for (const photo of photos) {
    const month = photo.day.slice(0, 7);
    let entry = photoMonths.get(month);
    if (!entry) photoMonths.set(month, (entry = { photos: 0, ids: [], places: new Map() }));
    entry.photos += 1;
    entry.ids.push(photo.id);
    const ids = photosByDay.get(photo.day);
    if (ids) ids.push(photo.id);
    else photosByDay.set(photo.day, [photo.id]);
    const place = placeOf(photo, towns);
    if (!place) continue;
    bump(entry.places, place);
    if (isTown(place)) {
      let days = located.get(place);
      if (!days) located.set(place, (days = new Map()));
      const spot = days.has(photo.day) ? '' : towns.spotOf(place, photo.lat, photo.lon);
      if (spot) {
        const seen = spots.get(place);
        if (seen) bump(seen, spot);
        else spots.set(place, new Map([[spot, 1]]));
      }
      bump(days, photo.day);
    }
  }
  for (const [month, counted] of files.photoMonths) {
    if (!photoMonths.has(month)) photoMonths.set(month, { photos: counted.photos, ids: [], places: new Map(counted.places) });
  }
  const photoTotal = [...photoMonths.values()].reduce((sum, entry) => sum + entry.photos, 0);
  const mine = new Map([...spots].flatMap(([place, seen]) => towns.atSpot(place, mostCommon(seen, 1)[0]?.[0] ?? '') ?? []).map((town) => [town.name, town]));
  /** The country of a town: from where I was in it, or from a snapshot, or by its name from the town list. */
  const countryOf = (place: string) => mine.get(place)?.country || oneName(files.countries.get(place)) || towns.countryOf(place);
  const whereIs = (place: string): [number, number] | null => {
    const town = mine.get(place);
    return town ? [town.lat, town.lon] : towns.where(place, oneName(files.countries.get(place)));
  };

  const fileNotes: Note[] = [];
  for (const [, items] of files.notes) {
    for (const [date, title, note] of items) fileNotes.push({ id: `file:${fileNotes.length}`, date, title, note, fromFile: true });
  }
  const notes = [...myNotes, ...fileNotes];
  const noteDays = notes.map((n) => [n.date, n.title] as [string, string]).sort(compareTuples);
  const told: ToldHome[] = saidTowns(
    [...files.toldHomes.map(([place, from, until]) => ({ place, from, until })), ...myHomes.map(({ place, from, until }) => ({ place, from, until }))],
    located,
  );
  const journeys = located.size ? trips(located, { countryOf, where: whereIs }, told, noteDays, files.toldTrips, notSo.homes).filter((trip, _, all) => !notSo.trips?.some((day) => isTrip(trip, day, all))) : [];
  // a home with no end runs to the newest month here with anything that has happened, not only to the last photo
  const lastOf = (...maps: Map<string, unknown>[]) => maps.flatMap((map) => [...map.keys()]).filter((month) => /^\d{4}-\d{2}$/.test(month)).reduce((a, b) => (b > a ? b : a), '');
  const homeByMonth = homes(located, told, lastOf(files.sent, files.talk, files.posts, files.steps, files.sleep, files.moods, files.music, files.diary, files.asked, photoMonths), notSo.homes);
  const lastHome = lastOf(homeByMonth);
  const toldLast = told.filter(({ place }) => place === homeByMonth.get(lastHome));
  const homeLeft = toldLast.some(({ until }) => (until.length === 4 ? `${until}-12` : until.slice(0, 7)) === lastHome) && toldLast.every(({ until }) => until) ? lastHome : undefined;

  const monthNotes = new Map<string, Note[]>();
  const yearNotes = new Map<string, Note[]>();
  for (const note of [...notes].sort((a, b) => compareTuples([a.date, a.title, a.note], [b.date, b.title, b.note]))) {
    const byMonth = note.date.length >= 7;
    const into = byMonth ? monthNotes : yearNotes;
    const key = note.date.slice(0, byMonth ? 7 : 4);
    const list = into.get(key);
    if (list) list.push(note);
    else into.set(key, [note]);
  }

  const keys = new Set<string>([...photoMonths.keys(), ...monthNotes.keys()]);
  for (const map of [files.visits, files.sent, files.talk, files.posts, files.work, files.music, files.watched, files.books,
    files.calendar, files.kept, files.searches, files.asked, files.hours, files.moods, files.diary, files.stories, files.comments, files.periods,
    files.sleep, files.steps, files.did, files.other]) {
    for (const key of (map as Map<string, unknown>).keys()) keys.add(key);
  }
  const monthKeys = [...keys].filter((m) => /^\d{4}-\d{2}$/.test(m)).sort();

  const months = new Map<string, MonthView>();
  for (const month of monthKeys) {
    const entry = photoMonths.get(month);
    months.set(month, {
      month,
      photos: entry?.photos ?? 0,
      photoIds: entry?.ids ?? [],
      places: mostCommon(entry?.places),
      notes: monthNotes.get(month) ?? [],
      trips: journeys.filter((trip) => trip.start.slice(0, 7) === month),
      work: sorted(files.work.get(month)),
      visited: mostCommon(files.visits.get(month)),
      talk: mostCommon(files.talk.get(month)),
      music: mostCommon(files.music.get(month)),
      watched: mostCommon(files.watched.get(month)),
      books: sorted(files.books.get(month)),
      hours: mostCommon(files.hours.get(month)),
      moods: sorted(files.moods.get(month)),
      periods: [...(files.periods.get(month) ?? [])].sort(),
      sleep: files.sleep.get(month) ?? new Map(),
      steps: files.steps.get(month) ?? new Map(),
      diary: sorted(files.diary.get(month)),
      calendar: sorted(files.calendar.get(month)),
      did: sorted(files.did.get(month)),
      kept: sorted(files.kept.get(month)),
      stories: sorted(files.stories.get(month)),
      comments: sorted(files.comments.get(month)),
      searches: mostCommon(files.searches.get(month)),
      asked: sorted(files.asked.get(month)),
      posts: sorted(files.posts.get(month)),
      ...(files.other.has(month) ? { other: sorted(files.other.get(month)) } : {}),
    });
  }

  const yearKeys = [...new Set([...monthKeys.map((m) => m.slice(0, 4)), ...yearNotes.keys()])].sort();
  const years: YearView[] = yearKeys.map((year) => {
    const inYear = monthKeys.filter((m) => m.startsWith(year)).map((m) => months.get(m) as MonthView);
    const places = new Map<string, number>();
    const talk = new Map<string, number>();
    const music = new Map<string, number>();
    const homeCount = new Map<string, number>();
    for (const month of inYear) {
      // photos first; the location history fills in
      const where = photoMonths.get(month.month)?.places.size ? photoMonths.get(month.month)?.places : files.visits.get(month.month);
      for (const [place, n] of where ?? []) bump(places, place, n);
      for (const [person, n] of files.talk.get(month.month) ?? []) bump(talk, person, n);
      for (const [artist, n] of files.music.get(month.month) ?? []) bump(music, artist, n);
      const home = homeByMonth.get(month.month);
      if (home) bump(homeCount, home);
    }
    const line = whereLines(inYear, homeByMonth);
    if (talk.size) line.push(`Talked most with ${joined(mostCommon(talk, 3).map(([name]) => name))}.`);
    if (music.size) line.push(`Listened most to ${joined(mostCommon(music, 3).map(([name]) => name))}.`);
    const posts = inYear.reduce((sum, m) => sum + m.posts.length, 0);
    if (posts) line.push(`${count(posts, 'post')}.`);
    const missing = MONTH_NAMES.filter((_, i) => !inYear.some((m) => m.month === `${year}-${String(i + 1).padStart(2, '0')}`));
    if (missing.length > 0 && missing.length <= 3 && year !== yearKeys[0] && year !== yearKeys[yearKeys.length - 1]) {
      line.push(`Nothing from ${joined(missing)}.`);
    }
    return {
      year,
      photos: inYear.reduce((sum, m) => sum + m.photos, 0),
      places: mostCommon(places),
      line: line.join(' '),
      yearNotes: yearNotes.get(year) ?? [],
      months: inYear,
      trips: inYear.reduce((sum, m) => sum + m.trips.length, 0),
      notes: (yearNotes.get(year)?.length ?? 0) + inYear.reduce((sum, m) => sum + m.notes.length, 0),
      messages: [...talk.values()].reduce((a, b) => a + b, 0),
      posts,
      home: homeCount.size ? mostCommon(homeCount, 1)[0][0] : null,
    };
  });

  const people: Person[] = [...files.people.entries()]
    .sort((a, b) => b[1].messages - a[1].messages)
    .map(([name, card]) => {
      const byYear = new Map<string, number>();
      for (const [month, counts] of files.talk) if (counts.get(name)) bump(byYear, month.slice(0, 4), counts.get(name) as number);
      return { name, ...card, busiest: mostCommon(byYear, 1)[0]?.[0] ?? '', group: name.endsWith(' (group)') };
    });
  const messages = people.reduce((sum, p) => sum + p.messages, 0);
  const postsTotal = [...files.posts.values()].reduce((sum, items) => sum + items.length, 0);

  const summary: string[] = [];
  if (yearKeys.length) summary.push(yearKeys.length > 1 ? `${yearKeys[0]}–${yearKeys[yearKeys.length - 1]}` : yearKeys[0]);
  if (photoTotal) summary.push(count(photoTotal, 'photo'));
  if (messages) {
    const groups = people.filter((p) => p.group).length;
    const persons = people.length - groups;
    const withWhom = [persons ? `with ${count(persons, 'person', 'people')}` : '', groups ? `in ${count(groups, 'group chat')}` : '']
      .filter(Boolean)
      .join(' and ');
    summary.push(`${thousands(messages)} ${messages === 1 ? 'message' : 'messages'} ${withWhom}`.trim());
  }
  if (journeys.length) summary.push(count(journeys.length, 'trip'));
  if (postsTotal) summary.push(count(postsTotal, 'post'));
  if (notes.length) summary.push(`${thousands(notes.length)} ${notes.length === 1 ? 'note' : 'notes'} of my own`);

  const townDays = new Map<string, number>();
  for (const [town, days] of located) townDays.set(town, days.size);

  return {
    years,
    months,
    trips: journeys,
    homes: homeByMonth,
    ...(homeLeft ? { homeLeft } : {}),
    people,
    photos: photoTotal,
    countryOf,
    whereIs,
    lands: () => towns.allLands(),
    notes: notes.length,
    messages,
    posts: postsTotal,
    summary: summary.join(' · '),
    towns: mostCommon(townDays).map(([name]) => name),
    townMonths: new Map([...located].map(([town, days]) => [town, [...new Set([...days.keys()].map((day) => day.slice(0, 7)))]])),
    photosByDay,
    read: files.read,
    skipped: files.unsaid.size ? new Map([...files.skipped, ...files.unsaid]) : files.skipped, // what Ask doesn't have the words of was left out as well
    itself: files.itself,
    held: files.held,
    born: files.born,
    bornIn: files.bornIn,
  };
}

/**
 * Where a year was, in one or two sentences: the towns I lived in, in order, and its trips, the longest first ("At home
 * in Berlin. A trip to Tokyo and Kyoto, 14 days."). Never by counting photos: two weeks away with a camera are more
 * photos than a year at home. (selfkeeper.py: where_lines)
 */
export function whereLines(months: Pick<MonthView, 'month' | 'trips'>[], homes: Map<string, string>): string[] {
  const lived = new Set<string>();
  for (const { month } of months) {
    const home = homes.get(month);
    if (home) lived.add(home);
  }
  const line: string[] = [];
  if (lived.size) line.push(`At home in ${[...lived].slice(0, 3).join(', then ')}${lived.size > 3 ? ' and more' : ''}.`);
  const trips = months.flatMap((month) => month.trips).sort((a, b) => b.days - a.days);
  if (trips.length === 1) line.push(`A trip to ${joined(trips[0].places.slice(0, 2))}, ${count(trips[0].days, 'day')}.`);
  else if (trips.length) line.push(`Trips to ${joined([...new Set(trips.map((trip) => trip.places[0]))].slice(0, 3))}.`);
  return line;
}

/** Where home was, as runs of months: [{ place: "Berlin", from: "2019-01", until: "2025-08" }]. */
export function homeRuns(byMonth: Map<string, string>): { place: string; from: string; until: string }[] {
  const runs: { place: string; from: string; until: string }[] = [];
  for (const month of [...byMonth.keys()].sort()) {
    const place = byMonth.get(month) as string;
    const last = runs[runs.length - 1];
    if (last && last.place === place) last.until = month;
    else runs.push({ place, from: month, until: month });
  }
  return runs;
}

/** "Lisbon, Sintra and more" for a trip's places. */
export function tripPlaces(trip: Trip): string {
  return trip.places.slice(0, 5).join(', ') + (trip.places.length > 5 ? ' and more' : '');
}

const ORDER = ['snapshots from a computer', 'photos', 'Telegram chats', 'WhatsApp chats', 'Messenger chats', 'Instagram chats', 'Signal chats', 'Snapchat chats', 'TikTok chats', 'text messages', 'calls', 'emails I sent',
  'location history files', 'Facebook posts', 'Instagram posts', 'X posts', 'TikTok posts', 'retweets left out', 'Instagram stories', 'comments I wrote',
  'calendar events', 'events from the calendar on this phone', 'songs played (Spotify)', 'YouTube videos watched', 'Netflix titles watched', 'films in my Letterboxd diary', 'books read', 'books read (StoryGraph)', 'books read without a date', 'shows watched without a date', 'Keep notes',
  'searches', 'searches on TikTok', 'AI chats', 'chats with Claude', 'chats with Gemini', 'time tracker entries', 'Journal entries', 'Day One entries', 'Journey entries', 'mood diary days', 'moods from Health', 'nights of sleep', 'days of steps', 'workouts', 'periods (Flo)', 'periods from Health', 'reminders done', 'birthdays from my contacts', 'LinkedIn positions', 'notes of my own'];

/** Kinds the page says in other words: one, many (selfkeeper.py: SAID). Each line of Netflix's file is one viewing, not one show. */
const SAID: Record<string, [string, string]> = {
  'Netflix titles watched': ['episode or film watched on Netflix', 'episodes and films watched on Netflix'],
  'searches on TikTok': ['search on TikTok', 'searches on TikTok'],
  'Journal entries': ['Journal entry', 'Journal entries'],
  'Day One entries': ['Day One entry', 'Day One entries'],
  'Journey entries': ['Journey entry', 'Journey entries'],
  'birthdays from my contacts': ['birthday from my contacts', 'birthdays from my contacts'],
  'events from the calendar on this phone': ['event from the calendar on this phone', 'events from the calendar on this phone'],
};

/** ["252 photos", "1 WhatsApp chat"]: what was read, in a fixed order, singular when there's one. */
export function countList(counter: Counter): string[] {
  const items = [...counter.entries()]
    .filter(([, n]) => n)
    .sort((a, b) => (ORDER.includes(a[0]) ? ORDER.indexOf(a[0]) : ORDER.length) - (ORDER.includes(b[0]) ? ORDER.indexOf(b[0]) : ORDER.length));
  return items.map(([what, n]) => `${thousands(n)} ${Object.hasOwn(SAID, what) ? SAID[what][n === 1 ? 0 : 1] : n === 1 ? what.replace(/\b(\w+?)s\b/, '$1') : what}`);
}

/** "252 photos, 1 WhatsApp chat": the same as one line (selfkeeper.py: counted). */
export function counted(counter: Counter): string {
  return countList(counter).join(', ');
}

/** "7 h 12 min a night on average (28 nights)": whole minutes, rounded down (selfkeeper.py: sleep_line). */
export function sleepLine(nights: Counter): string {
  const each = Math.floor([...nights.values()].reduce((a, b) => a + b, 0) / nights.size);
  return `${Math.floor(each / 60)} h ${each % 60} min a night on average (${count(nights.size, 'night')})`;
}

/** "8,450 steps a day on average (30 days)": whole steps, rounded down (selfkeeper.py: steps_line). */
export function stepsLine(days: Counter): string {
  return `${thousands(Math.floor([...days.values()].reduce((a, b) => a + b, 0) / days.size))} steps a day on average (${count(days.size, 'day')})`;
}

/** "3.8 on average (23 days)" for moods kept as numbers, "mostly good (23 days)" for moods kept as words. */
export function moodLine(days: Dated2[]): string {
  const values = days.map(([, mood]) => mood);
  const n = count(values.length, 'day');
  // float(value.replace(",", ".")) in Python: a plain number, or the mood is a word
  const numbers = values.map((v) => {
    const t = v.replace(',', '.').trim();
    return /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(t) ? Number(t) : null;
  });
  if (numbers.every((x) => x !== null)) {
    return `${fixed1((numbers as number[]).reduce((a, b) => a + b, 0) / numbers.length)} on average (${n})`;
  }
  const times = new Map<string, number>();
  for (const v of values) bump(times, v);
  return `mostly ${mostCommon(times, 1)[0][0]} (${n})`;
}

/** The mood diary's own words said plainly: "rad" and "meh" are the mood app's words, not mine (selfkeeper.py: MOOD_PLAIN). */
const MOOD_PLAIN = new Map([['rad', 'very good'], ['meh', 'okay']]);

/**
 * A month's mood, said only as far as the days go, in plain words (selfkeeper.py: mood_words): "mostly good" when more
 * than half the days were; "most often good" when it leads with less; "as often very good as okay" when two are the same;
 * "very good, good and okay, 4 days each" when more are; "3.8 on average" for moods kept as numbers.
 */
export function moodWords(days: Dated2[]): string {
  if (/on average/.test(moodLine(days))) return moodLine(days).replace(/ \([^)]*\)$/, '');
  const times = new Map<string, number>();
  for (const [, mood] of days) bump(times, MOOD_PLAIN.get(mood.toLowerCase()) ?? mood);
  const ranked = mostCommon(times);
  const top = ranked.filter(([, n]) => n === ranked[0][1]).map(([mood]) => mood);
  if (top.length === 1) return `${ranked[0][1] * 2 > days.length ? 'mostly' : 'most often'} ${top[0]}`;
  return top.length === 2 ? `as often ${top[0]} as ${top[1]}` : `${joined(top)}, ${count(ranked[0][1], 'day')} each`;
}
