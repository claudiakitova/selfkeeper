// The chapters of My story as I tell them: the name and the few lines I gave a chapter, kept in my own words (core/mine.ts)
// under the chapter's first month. Pure: the screens read and write them through LifeContext. Phone-only: these rules
// work on what I type on the phone, so the toolkit has no twin of them.

import { homeRuns, type Life, type MonthView, type Note, type Own, type YearView } from './life.ts';
import { mineKey, said, type Mine } from './mine.ts';
import { firstName } from './person.ts';
import { chapters, leadOf, shorten, type Chapter } from './story.ts';

/** A chapter key's month: "1982" → "1982-01", "2019-03" stays. */
const monthOf = (from: string) => (from.length === 4 ? `${from}-01` : from.slice(0, 7));

/**
 * The first months under which I named or described a chapter, oldest first, from every "chapter:<from>:name" and
 * "chapter:<from>:text" in my words. Read once per change of my words, not per chapter.
 */
export function chapterKeys(mine: Mine): string[] {
  const out = new Set<string>();
  for (const key of Object.keys(mine)) {
    const match = /^chapter:(\d{4}(?:-\d{2})?):(name|text)$/.exec(key);
    if (match && mine[key].trim()) out.add(match[1]);
  }
  return [...out].sort((a, b) => (monthOf(a) < monthOf(b) ? -1 : monthOf(a) > monthOf(b) ? 1 : 0));
}

/**
 * The key a chapter's words are kept under. A chapter's first month moves when older data comes in (a photo from the
 * month before I moved), and its last month moves with every new month, so the key is not looked up by equality: it is
 * the first key I already used that falls inside the chapter's months. Only when I haven't named the chapter yet is it
 * the chapter's own first month. So a name stays with its chapter while the chapter grows at either end; if a new home
 * splits it in two, the name stays with the part that holds the month I named it at.
 */
export function chapterKey(chapter: Pick<Chapter, 'from' | 'until'>, keys: string[]): string {
  return keys.find((key) => chapter.from <= monthOf(key) && monthOf(key) <= chapter.until) ?? chapter.from;
}

/** What I call a chapter and what I wrote about it, and the key they're kept under. null where I said nothing. */
export function chapterWords(
  chapter: Pick<Chapter, 'from' | 'until'>,
  mine: Mine,
  keys: string[],
): { key: string; name: string | null; text: string | null } {
  const key = chapterKey(chapter, keys);
  return { key, name: said(mine, mineKey.chapterName(key)), text: said(mine, mineKey.chapterText(key)) };
}

/** The chapter that holds a month or a year key ("2019-03", "1982"), or undefined. */
export function chapterAt<C extends Pick<Chapter, 'from' | 'until'>>(story: C[], from: string): C | undefined {
  const month = monthOf(from);
  return story.find((chapter) => chapter.from <= month && month <= chapter.until);
}

/**
 * A year or month I handle with care, for a time ("2021", "2021-03" or a day "2021-03-14"): the month's own mark first,
 * then its year's. `time` is the one that is marked; `line` is my own line for it ("The year Dad died."), or "" when I
 * marked it without words. null when neither is marked.
 */
export function careOf(mine: Mine, time: string): { time: string; line: string } | null {
  const year = time.slice(0, 4);
  const times = time.length >= 7 ? [time.slice(0, 7), year] : [year];
  for (const t of times) {
    const words = said(mine, mineKey.care(t));
    if (words !== null) return { time: t, line: words.toLowerCase() === 'yes' ? '' : words };
  }
  return null;
}

/**
 * Whether a day, a month or a year is in a time I handle with care. For every feature that brings things up by itself
 * (Today, memories, Something good): such a time never comes up by surprise, only when I open it.
 */
export function inCare(mine: Mine, day: string): boolean {
  return careOf(mine, day) !== null;
}

/** "2021-12" → "2022-01". */
const nextMonth = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
};

/**
 * The first time I handle with care that any day from `from` to `until` falls in (days, months or years, both ends
 * kept), with the month it starts touching care, or null. A trip that starts in July and runs into a month I handle with
 * care is in care too: every day counts, not only the first. `opened` is a time whose own mark is already opened on this
 * page (a year's page I chose to open), so its mark alone doesn't count again; a month marked inside it still does.
 * Care marks are only months and years, so this looks at each month once.
 */
export function careWithin(mine: Mine, from: string, until: string, opened = ''): { time: string; line: string; month: string } | null {
  const last = until.length === 4 ? `${until}-12` : until.slice(0, 7);
  for (let month = from.length === 4 ? `${from}-01` : from.slice(0, 7); month <= last; month = nextMonth(month)) {
    const care = careOf(mine, month);
    if (care && care.time !== opened) return { ...care, month };
  }
  return null;
}

/** Whether my words hold a mark My story keeps: a time I handle with care. */
function anyMark(mine: Mine): boolean {
  for (const key of Object.keys(mine)) if (key.startsWith('care:')) return true;
  return false;
}

/**
 * A month as My story shows it: everyone I talked to, someone I keep out of Today too. My story is where I go to look,
 * and "Don't bring X up" means only that the app won't bring X up by itself (Dec 21, 2026). Someone who has died
 * stays, since they were there. Kept as a function for the month page and openYear; it now leaves nobody out.
 */
export function openMonth<M extends Pick<MonthView, 'talk'>>(month: M, _mine: Mine): M {
  return month;
}

/**
 * A year as its row on My story and its own page show it, with what I asked to keep out left out: a month I handle
 * with care and a trip that touches a time in care on any of its days. Its lead ("At
 * home in ... Talked most with ...") and its home are worked out again from what is left, so a month in care feeds nothing.
 * A year whose own mark I opened on its page keeps its months; a month marked inside it is still left out. `homes`
 * (month → town) gives the home again; without it the year's home stays. The same year when nothing is left out.
 */
export function openYear<Y extends YearView>(year: Y, mine: Mine, homes?: Map<string, string>): Y {
  if (!anyMark(mine)) return year;
  let changed = false;
  const months: MonthView[] = [];
  for (const month of year.months) {
    if (careOf(mine, month.month)?.time === month.month) {
      changed = true;
      continue;
    }
    let open = openMonth(month, mine);
    const trips = open.trips.filter((trip) => careWithin(mine, trip.start, trip.end, year.year) === null);
    if (trips.length !== open.trips.length) open = { ...open, trips };
    if (open !== month) changed = true;
    months.push(open);
  }
  if (!changed) return year;
  let home = year.home;
  if (homes) {
    const count = new Map<string, number>();
    for (const month of months) {
      const town = homes.get(month.month);
      if (town) count.set(town, (count.get(town) ?? 0) + 1);
    }
    home = [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  }
  return {
    ...year,
    months,
    line: leadOf(months, homes),
    home,
    photos: months.reduce((sum, month) => sum + month.photos, 0),
    trips: months.reduce((sum, month) => sum + month.trips.length, 0),
    notes: year.yearNotes.length + months.reduce((sum, month) => sum + month.notes.length, 0),
    messages: months.reduce((sum, month) => sum + month.talk.reduce((n, [, m]) => n + m, 0), 0),
    posts: months.reduce((sum, month) => sum + month.posts.length, 0),
  };
}

/** The trips that touch no time I handle with care on any of their days, for lists that count or date them. */
export function tripsOutOfCare<T extends { start: string; end: string }>(trips: T[], mine: Mine): T[] {
  return trips.filter((trip) => careWithin(mine, trip.start, trip.end) === null);
}

/**
 * How a trip's row shows in a list. `hidden`: it touches a time I handle with care, so the row says only its year;
 * not on the page of that very time, which I chose to open (`opened`: the mark that page asked me about), where its
 * trips show as they are. `asks`: its own page asks before it opens, whatever page the row is on.
 */
export function tripRow(mine: Mine, trip: { start: string; end: string }, opened = ''): { hidden: boolean; asks: boolean } {
  const asks = careWithin(mine, trip.start, trip.end) !== null;
  return { asks, hidden: asks && careWithin(mine, trip.start, trip.end, opened) !== null };
}

/**
 * The towns to list by name: a town I was seen in only during a time I handle with care is left out, so its name
 * doesn't come up by itself. A town with no months known stays.
 */
export function townsOutOfCare(towns: string[], months: Map<string, string[]>, mine: Mine): string[] {
  return towns.filter((town) => {
    const seen = months.get(town);
    return !seen || !seen.length || seen.some((month) => !inCare(mine, month));
  });
}

/** What is kept for a care mark: my line, or "yes" when I wrote none. */
export const careValue = (line: string) => line.trim() || 'yes';

/** A month that holds nothing but my own notes: no photo, no place, no chat, no post, nothing a download gave. */
export function onlyNotes(month: MonthView): boolean {
  return (
    month.photos === 0 &&
    month.sleep.size === 0 &&
    month.steps.size === 0 &&
    [month.photoIds, month.places, month.trips, month.work, month.visited, month.talk, month.music, month.watched, month.books,
      month.hours, month.moods, month.periods, month.diary, month.calendar, month.did, month.kept, month.stories, month.comments,
      month.searches, month.asked, month.posts, month.other ?? []].every((list) => list.length === 0)
  );
}

/**
 * A year I only remember: it has words of mine (a note for the year or for one of its months, a show or a book I said I
 * watched or read then) and nothing else at all. A line I wrote about a day was written on that day, not remembered.
 * Most lives have decades like that before the first phone. Such years are told as sentences on a page, not as rows
 * with no picture.
 */
export function onlyRemembered(year: Pick<YearView, 'yearNotes' | 'months' | 'photos' | 'own'>): boolean {
  const notes = year.yearNotes.length + year.months.reduce((sum, month) => sum + month.notes.length, 0);
  const own = ownOf(year);
  return notes + own.length > 0 && !own.some((one) => one.kind === 'line') && year.photos === 0 && year.months.every(onlyNotes);
}

/** Everything I typed that belongs to a year and isn't a note: known by the year first, then by month and day. */
export function ownOf(year: Pick<YearView, 'months' | 'own'>): Own[] {
  return [...(year.own ?? []), ...year.months.flatMap((month) => month.own ?? [])];
}

/** The story of a life, worked out once: its chapters oldest first, which chapter each year is in, the years I only
 * remember, and every year that has anything. */
export type Book = {
  chapters: Chapter[];
  ofYear: Map<string, Chapter>;
  remembered: Set<string>;
  known: Set<string>;
  years: Map<string, YearView>;
  /** chapter's first month → the people I wrote with most then, most first */
  people: Map<string, [string, number][]>;
};

/** Everything My story's chapters need, from one life. Kept by the screens per life, so it is never redone per render. */
export function storyBook(life: Pick<Life, 'years' | 'homes'>, today = '', born = ''): Book {
  // years with nothing but my own words: they say nothing about where I was
  const ownOnly = new Set(life.years.filter((year) => year.photos === 0 && year.months.every(onlyNotes)).map((year) => year.year));
  const story = chapters(life.years, homeRuns(life.homes), false, today, { ownOnly, born: born || undefined });
  const ofYear = new Map<string, Chapter>();
  for (const chapter of story) for (const year of chapter.years) ofYear.set(year, chapter);
  const remembered = new Set(life.years.filter(onlyRemembered).map((year) => year.year));
  const years = new Map(life.years.map((year) => [year.year, year]));
  return { chapters: story, ofYear, remembered, known: new Set(years.keys()), years, people: chapterPeople(life.years, ofYear) };
}

const RANKED = 12; // people kept per chapter: enough to fill five after the ones I keep quiet are left out

/**
 * For each chapter (by its first month), the people I wrote with most in its years, most first, with how many
 * messages both ways. Group chats are left out: they are not someone who was there. `hidden` leaves out the months of
 * a time I handle with care, so who was there is never counted from it.
 */
export function chapterPeople(
  years: Pick<YearView, 'year' | 'months'>[],
  ofYear: Map<string, Pick<Chapter, 'from'>>,
  hidden: (month: string) => boolean = () => false,
): Map<string, [string, number][]> {
  const sums = new Map<string, Map<string, number>>();
  for (const year of years) {
    const chapter = ofYear.get(year.year);
    if (!chapter) continue;
    let sum = sums.get(chapter.from);
    if (!sum) sums.set(chapter.from, (sum = new Map()));
    for (const month of year.months) {
      if (hidden(month.month)) continue;
      for (const [name, n] of month.talk) if (!name.endsWith(' (group)')) sum.set(name, (sum.get(name) ?? 0) + n);
    }
  }
  const out = new Map<string, [string, number][]>();
  for (const [from, sum] of sums) {
    if (sum.size) out.set(from, [...sum.entries()].sort((a, b) => b[1] - a[1]).slice(0, RANKED));
  }
  return out;
}

/**
 * Who was there in a chapter: three to five people by first name, as People shows them ("Leo", "Anna", "Grandpa"),
 * each with their whole name to open their page. Someone I keep out of Today is shown (I came here to look), and so is
 * someone who has died, since they were there. Past the first three, only people I wrote with at least a tenth as much as the first. Two with the same
 * first name are shown by their whole names.
 */
export function whoWasThere(ranked: [string, number][], _mine: Mine, most = 5): { name: string; shown: string }[] {
  const people = ranked;
  const top = people[0]?.[1] ?? 0;
  const chosen = people.filter(([, n], i) => i < 3 || n * 10 >= top).slice(0, most);
  const first = chosen.map(([name]) => firstName({ name, group: false }));
  return chosen.map(([name], i) => ({ name, shown: first.filter((f) => f === first[i]).length > 1 ? name : first[i] }));
}

/**
 * Who was there in a chapter, as its heading shows them: counted once per book, and again only for a chapter that
 * holds a time I handle with care, without that time.
 */
export function chapterThere(chapter: Pick<Chapter, 'from' | 'until' | 'years'>, book: Pick<Book, 'people' | 'years' | 'ofYear'>, mine: Mine): { name: string; shown: string }[] {
  let ranked = book.people.get(chapter.from) ?? [];
  if (careWithin(mine, chapter.from, chapter.until)) {
    const years = chapter.years.flatMap((year) => book.years.get(year) ?? []);
    ranked = chapterPeople(years, book.ofYear, (month) => inCare(mine, month)).get(chapter.from) ?? [];
  }
  return whoWasThere(ranked, mine);
}

/** A part of a chapter on My story: one year as a row, or a run of years I only remember as one card. */
export type Part = { year: string } | { remembered: string[] };

/**
 * A chapter's years as My story shows them. Two or more years in a row that I only remember become one card, so thirty
 * years of a few notes are one written page and not thirty rows without a picture; one such year alone between years
 * with photos stays a row of its own. `years` in the order shown (oldest or newest first).
 */
export function chapterParts(years: string[], remembered: Set<string>, least = 2): Part[] {
  const out: Part[] = [];
  let run: string[] = [];
  const close = () => {
    if (run.length >= least) out.push({ remembered: run });
    else for (const year of run) out.push({ year });
    run = [];
  };
  for (const year of years) {
    if (remembered.has(year)) run.push(year);
    else {
      close();
      out.push({ year });
    }
  }
  close();
  return out;
}

/** "1982 to 2011" for a run of years in either order; "1982" for one. */
export function yearsSpan(years: string[]): string {
  const sorted = [...years].sort();
  const a = sorted[0] ?? '';
  const b = sorted[sorted.length - 1] ?? '';
  return a === b ? a : `${a} to ${b}`;
}

/**
 * The years of a chapter with nothing at all, oldest first, to ask about one at a time: "What do I remember about
 * 1990?". Only inside the chapter's own years, never after this year, and never a year I keep closed (`closed`).
 */
export function yearsToAsk(chapter: Pick<Chapter, 'from' | 'until'>, known: Set<string>, thisYear: string, closed: (year: string) => boolean = () => false): string[] {
  const out: string[] = [];
  const first = Number(chapter.from.slice(0, 4));
  const last = Math.min(Number(chapter.until.slice(0, 4)), Number(thisYear) || Infinity);
  for (let year = first; year <= last; year++) {
    const key = String(year);
    if (!known.has(key) && !closed(key)) out.push(key);
  }
  return out;
}

const TITLE = 80; // what fits as a note's title; the rest is the note's text

/**
 * What I wrote in answer to "What do I remember about 1990?", as a note: short words are the title; longer words give
 * their first sentence as the title and keep the rest as the text; one long sentence is all kept as the text, under its
 * first words. Nothing I wrote is dropped.
 */
export function rememberedNote(words: string): { title: string; note: string } {
  const text = words.trim().replace(/\s+\n/g, '\n');
  if (text.length <= TITLE && !text.includes('\n')) return { title: text, note: '' };
  const first = /^(.+?[.!?])(\s+)([\s\S]+)$/.exec(text);
  if (first && first[1].length <= TITLE) return { title: first[1], note: first[3].trim() };
  return { title: shorten(text.split('\n')[0], 60), note: text };
}

/** A year on a chapter's page: the notes I wrote for it in order (the year's own, then its months'), and whether I only
 * remember it. */
export type PageYear = { year: string; remembered: boolean; notes: Note[]; own: Own[] };

/** A chapter's years as its page tells them, oldest first. */
export function chapterPage(chapter: Pick<Chapter, 'years'>, years: Map<string, Pick<YearView, 'yearNotes' | 'months' | 'own'>>, remembered: Set<string>): PageYear[] {
  return [...chapter.years].sort().map((key) => {
    const year = years.get(key);
    const notes = year ? [...year.yearNotes, ...year.months.flatMap((month) => month.notes)] : [];
    return { year: key, remembered: remembered.has(key), notes, own: year ? ownOf(year) : [] };
  });
}

/** The chapters newest first, the years inside them too, without changing the book. */
export function turned(story: Chapter[]): Chapter[] {
  return [...story].reverse().map((chapter) => ({ ...chapter, years: [...chapter.years].reverse() }));
}
