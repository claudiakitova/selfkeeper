// My story: the years of a life put in chapters by where I lived, one picture and one short line for each year, and the
// places I've been in the order I first went. Plain functions over a Life, so the screens stay simple and the rules are
// tested in Node.

import { count, joined, MONTH_NAMES, monthTitle, noteDate, span, when } from './dates.ts';
import { hurts, isDark } from './gentle.ts';
import { secret } from './secret.ts';
import { moodWords, mostCommon, whereLines, type MonthView, type Own, type Person, type YearView } from './life.ts';
import { wordOf } from './names.ts';
import { type Trip } from './places.ts';
import { whenSaid } from './when.ts';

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
  /** how long, in words: "6 years", "almost 7 years", "8 months" */
  length: string;
  years: string[];
  /** years before I was born that a family note of mine is about: "Before I was born" */
  before?: boolean;
};

const yearOf = (month: string) => month.slice(0, 4);

function monthsBetween(from: string, until: string): number {
  const [ay, am] = from.split('-').map(Number);
  const [by, bm] = until.split('-').map(Number);
  return (by - ay) * 12 + ((bm || 12) - (am || 1)) + 1;
}

/**
 * How long a stay was, in words that never claim more than the months: "8 months", "2 years", "over 6 years",
 * "almost 7 years". Whole years when a year is short by under three months; "over" when three to seven months more;
 * "almost" the next year when eight months or more.
 */
export function stayLength(months: number): string {
  if (months < 12) return months === 1 ? '1 month' : `${months} months`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const n = (k: number) => (k === 1 ? '1 year' : `${k} years`);
  if (rest >= 8) return `almost ${n(years + 1)}`;
  if (rest >= 3) return `over ${n(years)}`;
  return n(years);
}

/**
 * Where my data stops, when that is well before today: the last month it knows ("Aug 2025") once today is two months
 * or more past it, so "to now" is said only while the data is fresh. "" when it is fresh or either is unknown.
 */
export function dataEnds(lastMonth: string, today: string): string {
  if (!lastMonth || !today) return '';
  return monthsBetween(lastMonth, today.slice(0, 7)) > 2 ? when(lastMonth) : '';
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
 * - With `today` ("YYYY-MM-DD"): when that last month is two months or more back (dataEnds), my data has stopped, not
 *   my stay. The chapter then says up to which month it knows (asOf), so "to now" never counts a stay to a day the
 *   data doesn't reach.
 *
 * - `ownOnly`: years that hold only my own words, nothing that says where I was. Right after my last known home, year
 *   after year, they stay in its chapter: my one line about a day this year isn't a new chapter of a life.
 * - `born` ("1990", or 1900 when I never said): a family note about an earlier year is in "Before I was born".
 *
 * Oldest first; newestFirst turns both the chapters and the years inside them around.
 */
export function chapters(
  years: Pick<YearView, 'year' | 'home'>[],
  runs: Run[],
  newestFirst = false,
  today = '',
  { ownOnly = new Set<string>(), born = '1900' }: { ownOnly?: Set<string>; born?: string } = {},
): Chapter[] {
  const sorted = [...years].sort((a, b) => (a.year < b.year ? -1 : a.year > b.year ? 1 : 0));
  const lastMonth = runs.length ? runs[runs.length - 1].until : '';
  const covering = (year: string) => runs.find((run) => yearOf(run.from) <= year && year <= yearOf(run.until))?.place ?? null;
  const out: Chapter[] = [];
  for (const year of sorted) {
    const last = out[out.length - 1];
    const place = year.home ?? covering(year.year);
    const before = !place && year.year < born;
    const goesOn =
      !place && !!last?.place && ownOnly.has(year.year) && year.year > yearOf(lastMonth) && Number(year.year) - Number(last.years[last.years.length - 1]) === 1;
    if (last && (goesOn || (last.place === place && !!last.before === before))) last.years.push(year.year);
    else out.push({ place, again: false, from: '', until: '', now: false, asOf: '', length: '', years: [year.year], ...(before ? { before } : {}) });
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
      if (chapter.now) chapter.asOf = dataEnds(lastMonth, today);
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

/** "2019 to now", "2019 to 2022", "2022": a chapter's years, never as a dash between two years. When my data ends well
 * before today: "Jan 2019 to Aug 2025, where my data ends". */
export function chapterSpan(chapter: Pick<Chapter, 'from' | 'until' | 'now'> & { asOf?: string }): string {
  const a = yearOf(chapter.from);
  const b = yearOf(chapter.until);
  if (chapter.now && chapter.asOf) return `${when(chapter.from)} to ${chapter.asOf}, where my data ends`;
  if (chapter.now) return `${a} to now`;
  return a === b ? a : `${a} to ${b}`;
}

/** The line under a chapter's town: "2019 to now · 7 years", "Jan 2019 to Aug 2025, where my data ends · almost 7 years". */
export function chapterLine(chapter: Pick<Chapter, 'place' | 'from' | 'until' | 'now' | 'asOf' | 'length' | 'before'>): string {
  if (chapter.before) return chapterSpan(chapter); // not years I lived: no length
  const span = chapterSpan(chapter);
  // no home known: "1996 to 2017", not "1996 to 2017 · 4 years", which counts only the years that hold something
  return chapter.place ? `${span} · ${chapter.length}` : span;
}

/** A home on Places: "Jan 2019 to now", "Jan 2019 to Aug 2025, where my data ends", "Mar 2012 to Feb 2016", one month. */
export function homeStay(run: Run, now: boolean, asOf = ''): string {
  if (now && asOf) return `${when(run.from)} to ${asOf}, where my data ends`;
  if (now) return `${when(run.from)} to now`;
  return run.from === run.until ? when(run.from) : `${when(run.from)} to ${when(run.until)}`;
}

/** A chapter's heading: the town, "Berlin again", or what's honest when home isn't known. */
export function chapterTitle(chapter: Pick<Chapter, 'place' | 'again' | 'before'>, only: boolean): string {
  if (chapter.before) return 'Before I was born';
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
function fit(parts: string[], length = LINE, may: (part: string) => boolean = () => true): string {
  const seen = new Set<string>();
  const unique = parts.map((p) => p.trim()).filter((p) => p && !seen.has(p.toLowerCase()) && seen.add(p.toLowerCase()));
  let line = '';
  for (const part of unique) {
    if (line && line.length + 3 + part.length > length) break;
    if (may(part)) line = line ? `${line} · ${part}` : shorten(part, length);
  }
  return line;
}

/** What a trip is called in a line: its note if I wrote one, or where it went ("Lisbon and Sintra"). */
export function tripName(trip: Pick<Trip, 'note' | 'places'>): string {
  return trip.note || joined(trip.places.slice(0, 2));
}

/** The longest trip first; the one with more photos wins a tie. */
const longest = (a: Pick<Trip, 'days' | 'photos'>, b: Pick<Trip, 'days' | 'photos'>) => b.days - a.days || b.photos - a.photos;

/** A first sentence of a post that is nothing but a big piece of news about me: "Promotion!", "We got married." */
const NEWS =
  /^(?:(?:i|we)(?:['’]m|['’]re|['’]ve| am| are| have)?\s+)?(?:just\s+)?(?:a\s+)?(?:promotion|(?:got\s+|been\s+)?promoted|(?:got\s+)?engaged|(?:got\s+)?married|graduated|new job|got the job)$/i;

/**
 * What a month changed in my work and my life, when I wrote no note about it: a job that started ("Started at Lumen
 * Studio") and a post of mine whose first sentence is only the news ("Promotion"). A month with a note of mine says it
 * in the note.
 */
export function monthNews(month: Pick<MonthView, 'notes' | 'work' | 'posts'>): string[] {
  if (month.notes.length) return [];
  const out: string[] = [];
  for (const [, what] of month.work) {
    if (!what.startsWith('Started')) continue;
    const at = what.lastIndexOf(' at ');
    out.push(at > 0 && what.indexOf(' at ') === at ? `Started${what.slice(at)}` : what);
  }
  for (const [, , text] of month.posts) {
    const first = /^\s*([^.!?\n]+)(?:[.!\n]|$)/.exec(text)?.[1].trim() ?? '';
    if (NEWS.test(first)) out.push(first);
  }
  return out;
}

/** Something I typed, in a few words: my line about a day, "Watched Lost", "Read Momo". */
export function ownSaid(own: Own): string {
  return own.kind === 'line' ? own.title : `${own.kind === 'show' ? 'Watched' : 'Read'} ${own.title}`;
}

/** The soft words after it: the day of a line; when I watched or read, and my own words about it. */
export function ownWhen(own: Own): string {
  return own.kind === 'line' ? when(own.date) : [whenSaid({ from: own.date, until: own.until }), own.text].filter(Boolean).join(' · ');
}

/** The first sentence of a year's line: "At home in St. Petersburg". A dot inside a name doesn't end it. */
const firstSentence = (line: string) => line.split(/\. (?=(?:A trip to|Trips to|Talked most|Listened most|Nothing from|[\d,]+ posts?\.) ?)/)[0].replace(/\.$/, '');

/**
 * One short line that says what a year was. My own words first: the notes I wrote for the year, then for its months,
 * in order. Then the moves ("Moved to Lisbon"), what changed in my work and life (monthNews), then the trips, longest
 * first. If none of those, my lines about its days and what I said I watched and read then; and if nothing at all, the
 * first sentence of the year's line ("At home in Berlin"). Parts that don't fit in about two lines are left out, never cut.
 * A wish not to live is never what a year was: such a note stays on its year's page.
 */
export function yearLine(year: YearView, runs: Run[] = [], hidden: (month: string) => boolean = () => false, often: ReadonlySet<string> = NONE): string {
  return fit(yearParts(year, runs, hidden, often), LINE, (part) => !isDark(part));
}

/** "49 lines from Reddit": what a year holds of apps no reader knows. */
function fromOthers({ months }: Pick<YearView, 'months'>): string[] {
  const times = new Map<string, number>();
  for (const month of months) for (const [, from] of month.other ?? []) times.set(from, (times.get(from) ?? 0) + 1);
  return [...times].map(([from, n]) => `${count(n, 'line')} from ${from}`);
}

const NONE: ReadonlySet<string> = new Set();
const titled = (title: string) => title.trim().toLowerCase();
/** Titles I gave three notes or more ("Rent and bills", «Сон»): they say what I note down, and nothing of one year. */
export function oftenTitled(years: readonly Pick<YearView, 'yearNotes' | 'months'>[]): Set<string> {
  const times = new Map<string, number>();
  for (const year of years) for (const note of [...year.yearNotes, ...year.months.flatMap((month) => month.notes)]) times.set(titled(note.title), (times.get(titled(note.title)) ?? 0) + 1);
  return new Set([...times].filter(([, n]) => n > 2).map(([title]) => title));
}
/** What a year is remembered by, in the title of a note: a wedding, a birth, a home, a new job, a diploma. */
const BIG =
  /(?<!\p{L})(?:married|wedding|engaged|proposed|(?:was|is|were) born|gave birth|moved (?:in|to|into|out)|graduat\p{L}+|new job|got the job|first day at|adopted|diploma|bought (?:a|the|our|my) (?:house|flat|apartment|home)|new (?:home|flat|apartment|house)|поженились|замуж|женил(?:ся|ись)|свадьб\p{L}*|помолвк\p{L}*|родил(?:ся|ась|ись|а)|переехал\p{L}*|переезд|закончил\p{L}*|защитил\p{L}*|диплом\p{L}*|новая работа|первый день|купил\p{L}* (?:дом|квартиру)|новая квартира)(?!\p{L})/iu;
/** With more notes than this in a year, the first one is any day's: then what is big comes first. */
const FEW_NOTES = 12;

function yearParts(year: YearView, runs: Run[], hidden: (month: string) => boolean, often: ReadonlySet<string> = NONE): string[] {
  const parts: string[] = [];
  const last: string[] = []; // a change the app counted and I kept, and titles I use again and again: only when there is nothing else
  const notes = [...year.yearNotes, ...year.months.flatMap((month) => month.notes)];
  const many = notes.length > FEW_NOTES;
  for (const note of many ? [...year.yearNotes, ...notes.filter(({ title }) => BIG.test(title))] : year.yearNotes) if (!note.id.startsWith('shifted:') && !often.has(titled(note.title)) && !parts.includes(note.title)) parts.push(note.title);
  for (const { id, title } of notes) if (!parts.includes(title)) (id.startsWith('shifted:') || often.has(titled(title)) ? last : parts).push(title);
  for (const run of movesIn(year.year, runs, hidden)) parts.push(`Moved to ${run.place}`);
  for (const month of year.months) parts.push(...monthNews(month));
  const trips = year.months.flatMap((month) => month.trips).sort(longest);
  for (const trip of trips) parts.push(tripName(trip));
  if (!parts.length) for (const own of [...year.months.flatMap((month) => month.own ?? []), ...(year.own ?? [])].slice(0, 5)) parts.push(ownSaid(own));
  parts.push(...new Set(last));
  if (!parts.length && year.line) parts.push(firstSentence(year.line));
  // a year I have only lines of another app from, and the way to them starts here
  if (!parts.length) parts.push(...fromOthers(year));
  return parts;
}

/** Whether a line of mine may stand for a year in the list I scroll through: nothing hard comes at me there. */
export const mayStand = (text: string): boolean => !secret(text) && !hurts(text) && !isDark(text);

/** A year in one short line: the first part of yearLine that isn't about something hard, else where I lived. Its page tells
 * all of it. A move is never left out: when it isn't that first part, it is `moved`. */
export function yearSaid(year: YearView, runs: Run[] = [], hidden: (month: string) => boolean = () => false, often: ReadonlySet<string> = NONE): { say: string; moved: string | null } {
  const say = shorten(yearParts(year, runs, hidden, often).find((part) => part.trim() && mayStand(part))?.trim() ?? (year.line ? firstSentence(year.line) : ''), LINE);
  const place = movesIn(year.year, runs, hidden).at(-1)?.place;
  return { say, moved: place && !say.startsWith('Moved to ') ? `Moved to ${place}` : null };
}

/**
 * The moves of a year: each home run that starts in it in a town other than the one before. `hidden` leaves out a move
 * in a month I handle with care (core/chapters.ts: careOf), so "Moved to ..." never brings that month up.
 */
export function movesIn(year: string, runs: Run[], hidden: (month: string) => boolean = () => false): Run[] {
  return runs.filter((run, i) => i > 0 && yearOf(run.from) === year && run.place !== runs[i - 1].place && !hidden(run.from));
}

/**
 * A year's lead worked out again from the months given, the same way the life's own line is ("At home in Berlin. A trip
 * to Lisbon and Sintra, 9 days. Talked most with Leo Hart, Grandpa and Anna Berg. Listened most to ..."), for a year with
 * months left out: a month I handle with care, or someone I keep quiet, then feeds none of it. `homes`: month → town.
 */
export function leadOf(months: Pick<MonthView, 'month' | 'trips' | 'talk' | 'music'>[], homes: Map<string, string> = new Map()): string {
  const sum = (counter: Map<string, number>, items: [string, number][]) => {
    for (const [name, n] of items) counter.set(name, (counter.get(name) ?? 0) + n);
  };
  const talk = new Map<string, number>();
  const music = new Map<string, number>();
  for (const month of months) {
    sum(talk, month.talk);
    sum(music, month.music);
  }
  const top = (counter: Map<string, number>) => joined(mostCommon(counter, 3).map(([name]) => name));
  const line = whereLines(months, homes);
  if (talk.size) line.push(`Talked most with ${top(talk)}.`);
  if (music.size) line.push(`Listened most to ${top(music)}.`);
  return line.join(' ');
}

/** The person I wrote with most in a year (messages both ways, groups left out), or "". */
export function mostTalked(year: Pick<YearView, 'months'>): string {
  const sums = new Map<string, number>();
  for (const month of year.months) for (const [name, n] of month.talk) if (!name.endsWith(' (group)')) sums.set(name, (sums.get(name) ?? 0) + n);
  return mostCommon(sums, 1)[0]?.[0] ?? '';
}

/** month → the people whose first message with me was that month (groups left out), for "First messages with Leo".
 * `keepOut` leaves out someone I keep quiet. */
export function firstsByMonth(people: Pick<Person, 'name' | 'first' | 'group'>[], keepOut: (name: string) => boolean = () => false): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const person of people) {
    if (person.group || !person.first || keepOut(person.name)) continue;
    const month = person.first.slice(0, 7);
    const list = out.get(month);
    if (list) list.push(person.name);
    else out.set(month, [person.name]);
  }
  return out;
}

/**
 * One short line, in words, for a month on its year's screen, and no counts: my notes, or what changed in my work and
 * life when I wrote none (monthNews), then its trips, then my first line about one of its days when there is neither,
 * then where I was if it wasn't home, then someone I wrote with for the first time, then the person I talked with most when that isn't
 * the year's usual one (the year's own lead already names them), then a book I finished. A month with none of these
 * gets "" and shows as a quiet short row, so the months where something happened stand out.
 */
export function monthLine(
  month: MonthView,
  home?: string | null,
  context: { top?: string; met?: string[] } = {},
): string {
  const parts: string[] = [];
  for (const note of month.notes) parts.push(note.title);
  parts.push(...monthNews(month));
  for (const trip of [...month.trips].sort(longest)) parts.push(tripName(trip));
  const line = month.own?.find((own) => own.kind === 'line');
  if (!parts.length && line) parts.push(line.title);
  if (!parts.length) {
    const where = month.places[0]?.[0] ?? month.visited[0]?.[0];
    if (where && where !== home) parts.push(`In ${where}`);
  }
  const said = parts.join(' ').toLowerCase();
  // someone new, unless my own note already says it ("Met Leo")
  const met = (context.met ?? []).filter((name) => !said.includes(wordOf(name).toLowerCase()));
  if (met.length) parts.push(`First messages with ${joined(met.slice(0, 2))}`);
  const top = month.talk.find(([name]) => !name.endsWith(' (group)'))?.[0];
  if (top && context.top !== undefined && top !== context.top && !met.includes(top)) parts.push(`Talked most with ${top}`);
  for (const [, title] of month.books) parts.push(`Read ${title}`);
  for (const own of month.own ?? []) if (own.kind !== 'line') parts.push(ownSaid(own));
  // lines from a file of another app, when the month has nothing else to say
  if (!parts.length && month.other?.length) parts.push(`From ${joined([...new Set(month.other.map(([, from]) => from))].slice(0, 2))}`);
  return fit(parts, 72);
}

/** A year's months as its page shows them: one month as its own row, or a run of quiet months as one row. */
export type MonthGroup<T> = { one: T } | { quiet: T[] };

/**
 * Two or more quiet months in a row (nothing to say about them) become one row, "May to July", that opens to its
 * months; a quiet month alone between months with something stays its own short row.
 */
export function quietRuns<T>(items: T[], quiet: (item: T) => boolean, least = 2): MonthGroup<T>[] {
  const out: MonthGroup<T>[] = [];
  let run: T[] = [];
  const close = () => {
    if (run.length >= least) out.push({ quiet: run });
    else for (const item of run) out.push({ one: item });
    run = [];
  };
  for (const item of items) {
    if (quiet(item)) run.push(item);
    else {
      close();
      out.push({ one: item });
    }
  }
  close();
  return out;
}

/** A run of months by name: "May and June" for two next to each other, else "May to July" (a month with nothing at
 * all inside the run is in it too). Months as "2021-05". */
export function monthsSpan(months: string[]): string {
  const name = (month: string) => MONTH_NAMES[Number(month.slice(5, 7)) - 1];
  if (!months.length) return '';
  const first = months[0];
  const last = months[months.length - 1];
  if (first === last) return name(first);
  const next = Number(last.slice(5, 7)) - Number(first.slice(5, 7)) === 1 && first.slice(0, 4) === last.slice(0, 4);
  return `${name(first)} ${next ? 'and' : 'to'} ${name(last)}`;
}

/** The lead of a year's page: its line in words ("At home in Berlin. Talked most with ..."), without the
 * sentences that are only a count ("4 posts."), since the page shows what they count. */
export function yearLead(year: Pick<YearView, 'line'>): string {
  return year.line
    .split(/(?<=\.)\s+/)
    .filter((sentence) => sentence && !/^[\d,]+ [a-z ]+\.$/i.test(sentence.trim()))
    .join(' ');
}

/** "Home: Berlin" under a year's title, unless the lead already starts by naming where I lived ("At home in Berlin."). */
export function yearHome(year: Pick<YearView, 'home'>, lead: string): string {
  if (!year.home) return '';
  return lead.startsWith('At home in ') ? '' : `Home: ${year.home}`;
}

/** A month's mood as its page says it: "Mood mostly very good (14 days marked)", "Mood as often very good as okay (14 days
 * marked)", "Mood 3.8 on average (23 days marked)" (core/life.ts: moodWords). */
export function moodSaid(days: [string, string][]): string {
  return days.length ? `Mood ${moodWords(days)} (${count(days.length, 'day')} marked)` : '';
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

/**
 * The pictures a year's number is made of: its cover, then one of each month with the most photos, in the order they were
 * taken; a year of one or two months gives more from each, spread over it. Fewer when it has fewer photos, never the same twice.
 */
export function yearPictures(
  year: Pick<YearView, 'months'>, months: Map<string, Pick<MonthView, 'photoIds'>>, photoOf: PhotoOf, most = 4,
): string[] {
  const cover = yearCover(year, months, photoOf);
  const picked = new Set<string>(cover ? [cover] : []);
  const from = (ids: string[]) => [...picked].some((id) => ids.includes(id));
  const full = [...year.months].filter((month) => month.photoIds.length).sort((a, b) => b.photoIds.length - a.photoIds.length);
  for (const month of full) if (picked.size < most && !from(month.photoIds)) picked.add(monthCover(month, photoOf) as string);
  if (picked.size < most) {
    const all = [...new Set(full.flatMap((month) => month.photoIds))];
    for (let part = 1; part <= most; part += 1) if (picked.size < most && all.length) picked.add(all[Math.floor((part * all.length) / (most + 1))]);
    for (const id of all.slice(0, 2 * most)) if (picked.size < most) picked.add(id);
  }
  const day = (id: string) => photoOf(id)?.day ?? '';
  return [...picked].sort((a, b) => (day(a) < day(b) ? -1 : day(a) > day(b) ? 1 : 0));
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

/** Trips newest first (or oldest first), one list: each card already says its year. */
export function tripsInOrder<T extends Pick<Trip, 'start'>>(trips: T[], newestFirst = true): T[] {
  const turn = newestFirst ? 1 : -1;
  return [...trips].sort((a, b) => (a.start < b.start ? turn : a.start > b.start ? -turn : 0));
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

/** The earlier of two times, each a month, a year or "". In one year the month is kept: it says more. */
export const sooner = (a: string, b: string): string => (!a || !b ? a || b : a.startsWith(b) ? a : b.startsWith(a) ? b : a < b ? a : b);

/**
 * The countries and towns I've been to, in the order I first went (a history, so oldest first). A town's first month
 * comes from my homes and my trips; towns seen only in the location history come last in their country.
 */
export function countriesBeen(
  life: { trips: Pick<Trip, 'start' | 'places'>[]; towns: string[] },
  runs: Run[],
  countryOf: (place: string) => string,
  /** what I said on that list (been.ts): when I was first in a town, the countries I added, and since when I know a country */
  told: { towns: Map<string, string>; lands: Set<string>; since: Map<string, string> } = { towns: new Map(), lands: new Set(), since: new Map() },
): Country[] {
  const first = new Map<string, string>();
  const note = (town: string, month: string) => first.set(town, sooner(first.get(town) ?? '', month));
  for (const run of runs) note(run.place, run.from);
  for (const trip of life.trips) for (const place of trip.places) note(place, trip.start.slice(0, 7));
  for (const [town, on] of told.towns) if (on) note(town, on);
  const towns = [...new Set([...first.keys(), ...life.towns])];
  const byCountry = new Map<string, Country>();
  for (const town of towns) {
    const country = countryOf(town) || '';
    let entry = byCountry.get(country);
    if (!entry) byCountry.set(country, (entry = { country, towns: [], first: '', trips: 0, homes: [] }));
    entry.towns.push(town);
    entry.first = sooner(entry.first, first.get(town) ?? '');
  }
  for (const country of told.lands) if (!byCountry.has(country)) byCountry.set(country, { country, towns: [], first: '', trips: 0, homes: [] });
  for (const [country, on] of told.since) {
    const entry = byCountry.get(country);
    if (entry) entry.first = on; // my own word stands before the photos'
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

/** "3 trips", "2 trips · first Aug 2021" for a country's second line. The homes I had there aren't repeated: Where I
 * lived above already says them. */
export function countryLine(country: Country): string {
  const parts: string[] = [];
  if (country.trips) parts.push(country.trips === 1 ? '1 trip' : `${country.trips} trips`);
  if (!country.homes.length && country.first) parts.push(`first ${when(country.first)}`);
  return parts.join(' · ');
}

/**
 * The photos a photo was opened among, so the viewer can go to the one before and after: "month:2021-12" (that
 * month's photos), "trip:2025-04-05" (the trip that starts that day), "day:2021-12-15". Anything else, or a set the
 * photo isn't in, falls back to the photos of the photo's own day.
 */
export function photoSet(
  set: string | undefined,
  id: string,
  life: { months: Map<string, Pick<MonthView, 'photoIds'>>; trips: Pick<Trip, 'start' | 'end' | 'places' | 'note'>[]; photosByDay: Map<string, string[]> },
  photoOf: PhotoOf,
): string[] {
  const [kind, key] = (set ?? '').split(':');
  let ids: string[] = [];
  if (kind === 'month') ids = life.months.get(key)?.photoIds ?? [];
  else if (kind === 'trip') {
    const trip = life.trips.find((t) => t.start === key);
    if (trip) ids = tripPhotoIds(trip, life.months, photoOf);
  } else if (kind === 'day') ids = life.photosByDay.get(key) ?? [];
  if (ids.includes(id)) return ids;
  const day = photoOf(id)?.day;
  const own = day ? life.photosByDay.get(day) ?? [] : [];
  return own.includes(id) ? own : [id];
}

/** Where a photo is in its set: "3 of 26", and the photos before and after it (null at the ends). */
export function photoStep(ids: string[], id: string): { place: string; before: string | null; after: string | null } {
  const i = ids.indexOf(id);
  if (i < 0) return { place: '', before: null, after: null };
  return {
    place: ids.length > 1 ? `${i + 1} of ${ids.length}` : '',
    before: i > 0 ? ids[i - 1] : null,
    after: i < ids.length - 1 ? ids[i + 1] : null,
  };
}

/** The way back from a photo, named for where it was opened: "Back to December 2021", "Back to Tokyo, Kyoto",
 * "Back to Dec 15, 2021", or plain "Back". */
export function photoBack(set: string | undefined, trips: Pick<Trip, 'start' | 'places' | 'note'>[]): string {
  const [kind, key] = (set ?? '').split(':');
  if (kind === 'month' && /^\d{4}-\d{2}$/.test(key)) return `Back to ${monthTitle(key)}`;
  if (kind === 'trip') {
    const trip = trips.find((t) => t.start === key);
    if (trip) return `Back to ${trip.places.slice(0, 2).join(', ')}`;
  }
  if (kind === 'day' && /^\d{4}-\d{2}-\d{2}$/.test(key)) return `Back to ${when(key)}`;
  return 'Back';
}

/**
 * A person's year, for the top of a year's page opened from their page ("When we talked"): "Daniel Ross and I wrote to
 * each other in 9 months of 2021, most in March." null when we didn't write that year.
 */
export function personYear(year: Pick<YearView, 'year' | 'months'>, name: string): { title: string; line: string } | null {
  const months = year.months.map((m) => [m.month, m.talk.find(([who]) => who === name)?.[1] ?? 0] as [string, number]).filter(([, n]) => n > 0);
  if (!months.length) return null;
  const most = months.reduce((a, b) => (b[1] > a[1] ? b : a));
  const monthName = (month: string) => MONTH_NAMES[Number(month.slice(5, 7)) - 1];
  const who = name.endsWith(' (group)') ? `The ${name.replace(' (group)', '')} group and I` : `${name} and I`;
  const line =
    months.length === 1
      ? `${who} wrote to each other in ${monthName(months[0][0])} ${year.year}.`
      : `${who} wrote to each other in ${months.length} months of ${year.year}, most in ${monthName(most[0])}.`;
  return { title: `Me and ${name.replace(' (group)', '')} in ${year.year}`, line };
}

/** A home I'm saying while I type it on Where I lived: the town, and the year and month I moved there and left. */
export type HomeForm = { place: string; fromYear: string; fromMonth: string; untilYear: string; untilMonth: string };

const EMPTY_HOME: HomeForm = { place: '', fromYear: '', fromMonth: '', untilYear: '', untilMonth: '' };

/** The home form as it is kept while I type (one line of text), and back. Nothing typed is kept as "". Anything that
 * isn't a kept form reads as an empty one. */
export function homeFormText(form: HomeForm): string {
  return Object.values(form).some((value) => value.trim()) ? JSON.stringify(form) : '';
}
export function homeForm(text: string): HomeForm {
  if (!text) return EMPTY_HOME;
  try {
    const kept: unknown = JSON.parse(text);
    if (!kept || typeof kept !== 'object') return EMPTY_HOME;
    const out = { ...EMPTY_HOME };
    for (const key of Object.keys(EMPTY_HOME) as (keyof HomeForm)[]) {
      const value = (kept as Record<string, unknown>)[key];
      if (typeof value === 'string') out[key] = value;
    }
    return out;
  } catch {
    return EMPTY_HOME;
  }
}

/** A home I said before, back in the form to change it. */
export function formOfHome({ place, from, until }: { place: string; from: string; until: string }): HomeForm {
  return { place, fromYear: from.slice(0, 4), fromMonth: from.slice(5, 7), untilYear: until.slice(0, 4), untilMonth: until.slice(5, 7) };
}

/** What's wrong with the home I'm saying, in one sentence, and which field it's about; or the home, ready to keep. A home
 * is where I have lived: it can't start or end after today, and not before 1900. */
export function homeSaid(form: HomeForm, today: string): { home: { place: string; from: string; until: string } } | { at: keyof HomeForm; problem: string } {
  const place = form.place.trim();
  if (!place) return { at: 'place', problem: 'Write the town.' };
  const from = noteDate(form.fromYear, form.fromMonth, '');
  if (!from) return { at: 'fromYear', problem: 'Write the year I moved there, like 2015.' };
  if (from < '1900') return { at: 'fromYear', problem: 'That is before 1900. Check the year.' };
  if (from > today.slice(0, from.length)) return { at: 'fromYear', problem: 'That time hasn’t come yet. I can add a home once I live there.' };
  const until = form.untilYear.trim() ? noteDate(form.untilYear, form.untilMonth, '') : '';
  if (until === null) return { at: 'untilYear', problem: 'Write the year I left with four digits, or leave it empty.' };
  if (until && until > today.slice(0, until.length)) return { at: 'untilYear', problem: 'That time hasn’t come yet. If I still live there, leave it empty.' };
  if (until && (until.length === 4 ? `${until}-12` : until) < (from.length === 4 ? `${from}-01` : from)) {
    return { at: 'untilYear', problem: 'I left before I moved there. Check the years.' };
  }
  return { home: { place, from, until } };
}
