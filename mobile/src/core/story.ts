// My story: the years of a life put in chapters by where I lived, one picture and one short line for each year, and the
// places I've been in the order I first went. Plain functions over a Life, so the screens stay simple and the rules are
// tested in Node.

import { count, joined, span, when } from './dates.ts';
import type { MonthView, YearView } from './life.ts';
import type { Trip } from './places.ts';

/** A home run, as homeRuns gives it. */
export type Run = { place: string; from: string; until: string };

/**
 * A chapter of my life: the years I lived in one town, in order. place is null for years when where I lived isn't
 * known. from and until are months ("2019-01"); now is true for the home I still live in.
 */
export type Chapter = {
  place: string | null;
  /** the same town came back after another one: "Berlin again" */
  again: boolean;
  from: string;
  until: string;
  now: boolean;
  /** when what I know stops well before today, the month it stops at ("Aug 2025"), for the home I'm still in; else "" */
  asOf: string;
  /** how long, in words: "7 years", "8 months" */
  length: string;
  years: string[];
};

const yearOf = (month: string) => month.slice(0, 4);

function monthsBetween(from: string, until: string): number {
  const [ay, am] = from.split('-').map(Number);
  const [by, bm] = until.split('-').map(Number);
  return (by - ay) * 12 + ((bm || 12) - (am || 1)) + 1;
}

/** "7 years", "1 year", "8 months": a stay, rounded to whole years once it's a year or more. */
export function stayLength(months: number): string {
  if (months < 12) return months === 1 ? '1 month' : `${months} months`;
  const years = Math.round(months / 12);
  return years === 1 ? '1 year' : `${years} years`;
}

/**
 * The chapters of a life.
 *
 * - A year belongs to the town that was home for most of its months (YearView.home).
 * - A year with no home of its own (only notes, or no places that year) joins the home whose run covers it, so one quiet
 *   year doesn't split a chapter in three. If no run covers it, it goes into a chapter with no place: "Home not known".
 * - Years next to each other with the same home make one chapter. A town that comes back later is a new chapter.
 * - A chapter's span is when that town was home (from the runs), not just its years. The last chapter is "to now" when
 *   its home reaches the last month any home is known for; if years with no known home come after it, it isn't.
 * - With `today` ("YYYY-MM-DD"): when that last month is more than three months back, my data has stopped, not my stay.
 *   The chapter then says since when and up to which month it knows (asOf), so "to now · 7 years" never counts a stay
 *   to a day the data doesn't reach.
 *
 * Oldest first; newestFirst turns both the chapters and the years inside them around.
 */
export function chapters(years: Pick<YearView, 'year' | 'home'>[], runs: Run[], newestFirst = false, today = ''): Chapter[] {
  const sorted = [...years].sort((a, b) => (a.year < b.year ? -1 : a.year > b.year ? 1 : 0));
  const lastMonth = runs.length ? runs[runs.length - 1].until : '';
  const covering = (year: string) => runs.find((run) => yearOf(run.from) <= year && year <= yearOf(run.until))?.place ?? null;
  const out: Chapter[] = [];
  for (const year of sorted) {
    const place = year.home ?? covering(year.year);
    const last = out[out.length - 1];
    if (last && last.place === place) last.years.push(year.year);
    else out.push({ place, again: false, from: '', until: '', now: false, asOf: '', length: '', years: [year.year] });
  }
  const seen = new Set<string>();
  for (const chapter of out) {
    const first = chapter.years[0];
    const end = chapter.years[chapter.years.length - 1];
    if (chapter.place) {
      chapter.again = seen.has(chapter.place);
      seen.add(chapter.place);
      // the runs of this town that touch these years: they say when it was home, to the month
      const mine = runs.filter((run) => run.place === chapter.place && yearOf(run.until) >= first && yearOf(run.from) <= end);
      chapter.from = mine.length ? mine[0].from : `${first}-01`;
      chapter.until = mine.length ? mine[mine.length - 1].until : `${end}-12`;
      chapter.now = chapter.until === lastMonth && chapter === out[out.length - 1];
      if (chapter.now && today && monthsBetween(lastMonth, today.slice(0, 7)) > 4) chapter.asOf = when(lastMonth);
      chapter.length = stayLength(monthsBetween(chapter.from, chapter.until));
    } else {
      chapter.from = `${first}-01`;
      chapter.until = `${end}-12`;
      chapter.length = stayLength(chapter.years.length * 12);
    }
  }
  if (!newestFirst) return out;
  return out.reverse().map((chapter) => ({ ...chapter, years: [...chapter.years].reverse() }));
}

/** "2019 to now", "2019 to 2022", "2022": a chapter's years, never as a dash between two years. */
export function chapterSpan(chapter: Pick<Chapter, 'from' | 'until' | 'now'> & { asOf?: string }): string {
  const a = yearOf(chapter.from);
  const b = yearOf(chapter.until);
  if (chapter.now && chapter.asOf) return `since ${a}`;
  if (chapter.now) return `${a} to now`;
  return a === b ? a : `${a} to ${b}`;
}

/** A chapter's heading: the town, "Berlin again", or what's honest when home isn't known. */
export function chapterTitle(chapter: Pick<Chapter, 'place' | 'again'>, only: boolean): string {
  if (chapter.place) return chapter.again ? `${chapter.place} again` : chapter.place;
  return only ? 'My years' : 'Home not known';
}

const LINE = 64; // about two lines on a phone, beside a picture

/** Cuts a text at a word, with "…", so it never stops in the middle of a name. */
export function shorten(text: string, length = LINE): string {
  if (text.length <= length) return text;
  const cut = text.slice(0, length - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > length / 2 ? cut.slice(0, space) : cut).replace(/[\s,.;:·]+$/, '')}…`;
}

/** Joins parts with " · " while they fit; the first always shows, shortened if it must be. */
function fit(parts: string[], length = LINE): string {
  const seen = new Set<string>();
  const unique = parts.map((p) => p.trim()).filter((p) => p && !seen.has(p.toLowerCase()) && seen.add(p.toLowerCase()));
  if (!unique.length) return '';
  let line = shorten(unique[0], length);
  for (const part of unique.slice(1)) {
    if (line.length + 3 + part.length > length) break;
    line += ` · ${part}`;
  }
  return line;
}

/** What a trip is called in a line: its note if I wrote one, or where it went ("Lisbon and Sintra"). */
export function tripName(trip: Pick<Trip, 'note' | 'places'>): string {
  return trip.note || joined(trip.places.slice(0, 2));
}

/** The longest trip first; the one with more photos wins a tie. */
const longest = (a: Pick<Trip, 'days' | 'photos'>, b: Pick<Trip, 'days' | 'photos'>) => b.days - a.days || b.photos - a.photos;

/**
 * One short line that says what a year was. My own words first: the notes I wrote for the year, then for its months,
 * in order. Then the moves ("Moved to Lisbon"), then the trips, longest first. If none of those, the first sentence of
 * the year's line ("Mostly in Berlin and Kraków"). Parts that don't fit in about two lines are left out, never cut.
 */
export function yearLine(year: YearView, runs: Run[] = []): string {
  const parts: string[] = [];
  for (const note of year.yearNotes) parts.push(note.title);
  for (const month of year.months) for (const note of month.notes) parts.push(note.title);
  runs.forEach((run, i) => {
    if (i > 0 && yearOf(run.from) === year.year && run.place !== runs[i - 1].place) parts.push(`Moved to ${run.place}`);
  });
  const trips = year.months.flatMap((month) => month.trips).sort(longest);
  for (const trip of trips) parts.push(tripName(trip));
  if (!parts.length && year.line) parts.push(year.line.split('. ')[0].replace(/\.$/, ''));
  return fit(parts);
}

/**
 * One short line for a month on its year's screen: my notes, then its trips, then where I was if it wasn't home. A quiet
 * month at home gets no line (only its counts), so the months where something happened stand out.
 */
export function monthLine(month: MonthView, home?: string | null): string {
  const parts: string[] = [];
  for (const note of month.notes) parts.push(note.title);
  for (const trip of [...month.trips].sort(longest)) parts.push(tripName(trip));
  if (!parts.length) {
    const where = month.places[0]?.[0] ?? month.visited[0]?.[0];
    if (where && where !== home) parts.push(`In ${where}`);
  }
  return fit(parts, 56);
}

/** A month's counts for its row: "24 photos · 312 messages". */
export function monthCounts(month: Pick<MonthView, 'photos' | 'talk' | 'posts'>): string {
  const messages = month.talk.reduce((sum, [, n]) => sum + n, 0);
  return [
    month.photos ? count(month.photos, 'photo') : '',
    messages ? count(messages, 'message') : '',
    month.posts.length ? count(month.posts.length, 'post') : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

/** What the cover rules need to know about a photo: its day and, if known, its place. */
export type PhotoOf = (id: string) => { day: string; place?: string | null } | undefined;

/** The photos taken on a trip's days, in the order the months hold them. */
export function tripPhotoIds(trip: Pick<Trip, 'start' | 'end'>, months: Map<string, Pick<MonthView, 'photoIds'>>, photoOf: PhotoOf): string[] {
  const ids: string[] = [];
  let month = trip.start.slice(0, 7);
  const last = trip.end.slice(0, 7);
  while (month <= last) {
    for (const id of months.get(month)?.photoIds ?? []) {
      const day = photoOf(id)?.day;
      if (day && trip.start <= day && day <= trip.end) ids.push(id);
    }
    const [y, m] = month.split('-').map(Number);
    month = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  }
  return ids;
}

const middle = (ids: string[]) => (ids.length ? ids[Math.floor(ids.length / 2)] : null);

/** From a trip's photos, the ones taken in its places (not at home on the day I left), or all of them if none say. */
function away(ids: string[], trip: Pick<Trip, 'places'>, photoOf: PhotoOf): string[] {
  const there = ids.filter((id) => {
    const place = photoOf(id)?.place;
    return !!place && trip.places.includes(place);
  });
  return there.length ? there : ids;
}

/** A trip's one picture: the middle photo of the ones taken in its places. */
export function tripCover(trip: Pick<Trip, 'start' | 'end' | 'places'>, months: Map<string, Pick<MonthView, 'photoIds'>>, photoOf: PhotoOf): string | null {
  return middle(away(tripPhotoIds(trip, months, photoOf), trip, photoOf));
}

/**
 * The one picture for a year. The year's longest trip with photos, the middle one of the photos taken in its places
 * (the first day is often home, a station or an airport); if there was no trip, the middle photo of the month with the
 * most photos, where something was going on. null when the year has no photos.
 */
export function yearCover(year: Pick<YearView, 'months'>, months: Map<string, Pick<MonthView, 'photoIds'>>, photoOf: PhotoOf): string | null {
  const trips = year.months.flatMap((month) => month.trips).filter((trip) => trip.photos > 0).sort(longest);
  for (const trip of trips) {
    const id = tripCover(trip, months, photoOf);
    if (id) return id;
  }
  let busiest: Pick<MonthView, 'photoIds'> | null = null;
  for (const month of year.months) if (month.photoIds.length > (busiest?.photoIds.length ?? 0)) busiest = month;
  return busiest ? middle(busiest.photoIds) : null;
}

/** The one picture for a month: from its longest trip if it had one, or its middle photo. */
export function monthCover(month: Pick<MonthView, 'month' | 'photoIds' | 'trips'>, photoOf: PhotoOf): string | null {
  for (const trip of month.trips.filter((t) => t.photos > 0).sort(longest)) {
    const onTrip = month.photoIds.filter((p) => {
      const day = photoOf(p)?.day;
      return !!day && trip.start <= day && day <= trip.end;
    });
    const id = middle(away(onTrip, trip, photoOf));
    if (id) return id;
  }
  return middle(month.photoIds);
}

/** A trip's line under its name: "Aug 13–21, 2021 · 9 days". */
export function tripWhen(trip: Pick<Trip, 'start' | 'end' | 'days'>): string {
  return `${span(trip.start, trip.end)} · ${trip.days === 1 ? '1 day' : `${trip.days} days`}`;
}

/** Trips newest first (or oldest first), with the year they started, so a long list has headings to find a time by. */
export function tripsByYear<T extends Pick<Trip, 'start'>>(trips: T[], newestFirst = true): { year: string; trips: T[] }[] {
  const out: { year: string; trips: T[] }[] = [];
  const turn = newestFirst ? 1 : -1;
  for (const trip of [...trips].sort((a, b) => (a.start < b.start ? turn : a.start > b.start ? -turn : 0))) {
    const year = trip.start.slice(0, 4);
    const last = out[out.length - 1];
    if (last && last.year === year) last.trips.push(trip);
    else out.push({ year, trips: [trip] });
  }
  return out;
}

/** A country I've been to, its towns in the order I first went, and how I was there. */
export type Country = {
  /** "" for towns whose country isn't known */
  country: string;
  towns: string[];
  /** the first month I was there, "" if not known */
  first: string;
  trips: number;
  /** the homes I had there, as runs */
  homes: Run[];
};

/**
 * The countries and towns I've been to, in the order I first went (a history, so oldest first). A town's first month
 * comes from my homes and my trips; towns seen only in the location history come last in their country.
 */
export function countriesBeen(
  life: { trips: Pick<Trip, 'start' | 'places'>[]; towns: string[] },
  runs: Run[],
  countryOf: (place: string) => string,
): Country[] {
  const first = new Map<string, string>();
  const note = (town: string, month: string) => {
    const was = first.get(town);
    if (!was || month < was) first.set(town, month);
  };
  for (const run of runs) note(run.place, run.from);
  for (const trip of life.trips) for (const place of trip.places) note(place, trip.start.slice(0, 7));
  const towns = [...new Set([...first.keys(), ...life.towns])];
  const byCountry = new Map<string, Country>();
  for (const town of towns) {
    const country = countryOf(town) || '';
    let entry = byCountry.get(country);
    if (!entry) byCountry.set(country, (entry = { country, towns: [], first: '', trips: 0, homes: [] }));
    entry.towns.push(town);
    const month = first.get(town) ?? '';
    if (month && (!entry.first || month < entry.first)) entry.first = month;
  }
  const later = (a: string, b: string) => (a || '9999') < (b || '9999') ? -1 : (a || '9999') > (b || '9999') ? 1 : 0;
  for (const entry of byCountry.values()) {
    entry.towns.sort((a, b) => later(first.get(a) ?? '', first.get(b) ?? ''));
    entry.trips = life.trips.filter((trip) => trip.places.some((place) => (countryOf(place) || '') === entry.country)).length;
    entry.homes = runs.filter((run) => (countryOf(run.place) || '') === entry.country);
  }
  // countries I know first; "other places" at the end
  return [...byCountry.values()].sort((a, b) => (a.country ? 0 : 1) - (b.country ? 0 : 1) || later(a.first, b.first));
}

/** "Home 2019 to now · 3 trips · first Jan 2019" for a country's second line. */
export function countryLine(country: Country, lastMonth: string): string {
  const parts: string[] = [];
  for (const run of country.homes) {
    const years = chapterSpan({ from: run.from, until: run.until, now: run.until === lastMonth });
    parts.push(`home in ${run.place}, ${years}`);
  }
  if (country.trips) parts.push(country.trips === 1 ? '1 trip' : `${country.trips} trips`);
  if (!country.homes.length && country.first) parts.push(`first ${when(country.first)}`);
  const line = parts.join(' · ');
  return line ? line[0].toUpperCase() + line.slice(1) : '';
}
