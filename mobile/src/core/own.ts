// My story's own view of my life: what the photos and downloads say, together with what I typed on the phone (one line
// about a day, when I watched or read something), and without what isn't part of a story yet or at all (a plan for a
// month to come, a year that holds only when I was born). The life itself (core/life.ts) stays as it is for the other
// screens. Pure. Phone-only: the toolkit never has what I typed on the phone.

import { bornYear } from './about.ts';
import { when } from './dates.ts';
import { homeRuns, type Life, type MonthView, type Note, type Own, type YearView } from './life.ts';
import { mineKey, said, saidUnder, type Mine } from './mine.ts';
import { monthsBetween, type ToldHome } from './places.ts';
import { byPage, toCome } from './planned.ts';
import type { FileLife } from './readers.ts';
import { saidItems } from './undated.ts';

type Files = Pick<FileLife, 'undatedShows' | 'undatedBooks'>;

const DAY = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;

/** Everything I typed that has a time and isn't a note: a line about each day, and the shows and books I said when I
 * watched or read. By date. */
export function ownWords(mine: Mine, files: Files): Own[] {
  const out: Own[] = [];
  for (const [day, words] of saidUnder(mine, 'day:')) {
    if (DAY.test(day)) out.push({ key: `line:${day}`, kind: 'line', date: day, until: '', title: words, text: '' });
  }
  for (const { item, when: told } of saidItems(files, mine)) {
    out.push({ key: `${item.kind}:${item.title}`, kind: item.kind, date: told.from, until: told.until, title: item.title, text: told.line });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** A month with nothing in it, for a month only my own words know. */
export function emptyMonth(month: string): MonthView {
  return {
    month, photos: 0, photoIds: [], places: [], notes: [], trips: [], work: [], visited: [], talk: [], music: [], watched: [], books: [], hours: [],
    moods: [], periods: [], sleep: new Map(), steps: new Map(), diary: [], calendar: [], did: [], kept: [], stories: [], comments: [], searches: [], asked: [],
    posts: [],
  };
}

/** A month that holds nothing but notes and calendar events: before it comes, those are plans. */
export function onlyPlans(month: MonthView): boolean {
  const { month: _, notes: _n, calendar: _c, photos, sleep, steps, own: _o, ...lists } = month;
  return photos === 0 && sleep.size === 0 && steps.size === 0 && Object.values(lists).every((list) => list.length === 0);
}

const isEmpty = (month: MonthView) => onlyPlans(month) && !month.notes.length && !month.calendar.length && !month.own?.length;

/** That I was born, as My story says it at its start: my words, and where they open. `year` is "" when I never said. */
export type Born = { year: string; title: string; line: string; path: string };

/** A note or an answer that says I was born ("Born in Brno", "I was born in Brno, 1990", «Место рождения: Томск»). */
const BIRTH = /^\s*(?:i was born\b|born\b|я родил(?:ась|ся)(?![\p{L}])|место рождения(?![\p{L}]))/iu;

const allNotes = (life: Pick<Life, 'years'>): Note[] => life.years.flatMap((year) => [...year.yearNotes, ...year.months.flatMap((month) => month.notes)]);

/** What I said about being born: my answer to the app's question first, else my own note. null when I never said. */
export function bornOf(life: Pick<Life, 'years'>, mine: Mine): Born | null {
  const answer = said(mine, mineKey.answer('born'));
  const notes = allNotes(life);
  const year = bornYear(mine, notes) ?? '';
  const path = year && life.years.some((view) => view.year === year) ? `/year/${year}` : '/question';
  if (answer) return BIRTH.test(answer) ? { year, title: answer, line: '', path } : { year, title: 'I was born', line: answer, path };
  const note = year ? notes.find((one) => BIRTH.test(one.title) && bornYear({}, [one]) === year) : undefined;
  if (!note) return null;
  const dated = note.date.startsWith(year) ? when(note.date) : year;
  return { year, title: note.title, line: note.title.includes(year) && dated === year ? '' : dated, path };
}

/** A year that holds my birth and nothing else. */
function onlyBirth(year: YearView, born: string): boolean {
  if (year.year !== born || year.photos || year.own?.length) return false;
  const notes = [...year.yearNotes, ...year.months.flatMap((month) => month.notes)];
  return notes.length > 0 && notes.every((note) => BIRTH.test(note.title)) && year.months.every((month) => onlyPlans(month) && !month.calendar.length && !month.own?.length);
}

export type Story = { life: Life; born: Born | null };

/**
 * My life as My story tells it, up to `today`:
 * - a day with only my line makes its month and its year, and so does a show or a book I gave a time to;
 * - a note for a day to come is a plan: it makes no month, no year and no chapter, and shows once its time has come;
 * - a year that holds only when I was born is no year of the story; `born` says it instead. It stays a year when the
 *   home I had then goes on past it (Prague, 1982 to 2011), since that home is a chapter of its own;
 * - where I lived ends today: a home I said I still live in runs to this month, one that starts later isn't there yet.
 * Years and months that don't change are the same objects as before.
 */
const ahead = (note: Note, today: string): boolean => note.date > today || (byPage(note) && toCome(note, today));

export function storyOf(life: Life, mine: Mine, own: Own[], told: ToldHome[], today: string): Story {
  const thisMonth = today.slice(0, 7);
  const born = bornOf(life, mine);
  const mineIn = new Map<string, Own[]>(); // a month, or a year for what I know only by the year
  for (const one of own) {
    if (one.date > today) continue;
    const key = one.date.slice(0, one.date.length >= 7 ? 7 : 4);
    const list = mineIn.get(key);
    if (list) list.push(one);
    else mineIn.set(key, [one]);
  }

  const touched = new Set<string>(); // years to put together again
  const months = new Map<string, MonthView>();
  for (const key of [...new Set([...life.months.keys(), ...[...mineIn.keys()].filter((key) => key.length === 7)])].sort()) {
    const was = life.months.get(key);
    let month = was ?? emptyMonth(key);
    if (key > thisMonth && onlyPlans(month)) {
      touched.add(key.slice(0, 4));
      continue;
    }
    if (key >= thisMonth && month.notes.some((note) => ahead(note, today))) month = { ...month, notes: month.notes.filter((note) => !ahead(note, today)) };
    const mineThen = mineIn.get(key);
    if (mineThen) month = { ...month, own: mineThen };
    if (month !== was) touched.add(key.slice(0, 4));
    if (!isEmpty(month)) months.set(key, month);
  }
  for (const key of mineIn.keys()) if (key.length === 4) touched.add(key);
  for (const year of life.years) if (year.year > today.slice(0, 4)) touched.add(year.year);

  const homes = homesToday(life.homes, told, thisMonth);
  const runs = homeRuns(homes);
  const inYear = new Map<string, MonthView[]>();
  for (const [key, month] of months) {
    const list = inYear.get(key.slice(0, 4));
    if (list) list.push(month);
    else inYear.set(key.slice(0, 4), [month]);
  }
  const before = new Map(life.years.map((year) => [year.year, year]));
  const years: YearView[] = [];
  for (const key of [...new Set([...before.keys(), ...touched])].sort()) {
    const was = before.get(key);
    let year = was;
    if (!was || touched.has(key)) {
      const all = inYear.get(key) ?? [];
      const yearNotes = key > today.slice(0, 4) ? [] : (was?.yearNotes ?? []);
      const mineThen = mineIn.get(key);
      if (!all.length && !yearNotes.length && !mineThen && !was?.photos) continue;
      year = {
        ...(was ?? { photos: 0, places: [], line: '', trips: 0, messages: 0, posts: 0, home: null }),
        year: key,
        yearNotes,
        months: all,
        notes: yearNotes.length + all.reduce((sum, month) => sum + month.notes.length, 0),
        ...(mineThen ? { own: mineThen } : {}),
      };
    }
    if (!year) continue;
    if (born && onlyBirth(year, born.year) && !runs.some((run) => run.from.slice(0, 4) <= key && run.until.slice(0, 4) > key)) continue;
    years.push(year);
  }
  return { life: { ...life, months, years, homes }, born };
}

/** Where I lived, up to this month: a home I said I still live in goes on to now, and a home that starts later is left
 * out until then. */
export function homesToday(homes: Map<string, string>, told: ToldHome[], thisMonth: string): Map<string, string> {
  const kept = new Map([...homes].filter(([month]) => month <= thisMonth));
  const last = [...kept.keys()].pop();
  if (!last || last >= thisMonth) return kept;
  const place = kept.get(last) as string;
  // the last home I said with no end, if it is the home I had when my data stopped
  const still = [...told].reverse().find((home) => !home.until && home.from.slice(0, 7) <= thisMonth);
  if (still?.place === place) for (const month of monthsBetween(last, thisMonth)) kept.set(month, place);
  return kept;
}
