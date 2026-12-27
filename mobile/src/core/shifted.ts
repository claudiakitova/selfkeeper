// "What changed while I wasn't looking": slow changes in how I live, over years, that nobody notices from one day to the
// next. The language I look things up in, AI chats beside searches, longer searches, music that is new to me. Each is one
// plain sentence, a bar for each year, and one real thing of mine from the year I tap.
//
// All are shares of a year ("of a hundred searches"), so a year that isn't over stands beside a whole one, and all come
// from a source whose copy is whole: searches, AI chats, Spotify. Messages aren't read here: each chat's copy begins and
// ends at its own time, so a share of them would tell what I added, not how I live.
//
// The rule for a change (slow): three to six years with enough in each; the last third of them against the first third is
// LEAST points apart or more; the months say it too (theday.ts: apart), much further than chance would; and it never
// went back by more than a third of the way. Anything else isn't shown. tests/shifted.test.ts tries it on hundreds of made-up lives
// where nothing changed. Two whole years side by side when I ask is changed.ts, and a day of the week is usual.ts.
//
// Phone-only.

import { inCare } from './chapters.ts';
import { joined, monthTitle } from './dates.ts';
import type { Life, Note } from './life.ts';
import type { Mine } from './mine.ts';
import { forAnyone } from './onscreen.ts';
import { whoIn } from './over.ts';
import type { FileLife } from './readers.ts';
import { apart } from './theday.ts';
import { addMonths } from './today.ts';
import { everyday, NAMES, ofScript, tongueOf, wordsOf, type Tongue } from './tongues.ts';

/** month → [how many were so, how many there were]. */
export type Monthly = Map<string, [yes: number, all: number]>;
export type Bar = { year: string; n: number };
export type Shift = {
  id: string;
  /** "I look things up in German now" */
  title: string;
  /** the same in a word or two, for a row: "German", "AI chats" */
  short: string;
  /** what the bars count: "Searches in German, out of a hundred" */
  measure: string;
  bars: Bar[];
  /** what isn't counted, in a line */
  note: string;
  /** what stands over a real one: "One from 2026, in German:" */
  over: (year: string) => string;
  /** the real ones of each year */
  from: Map<string, [month: string, text: string][]>;
};

const YEARS = 6; // the last so many are looked at
const FEWEST = 3; // with fewer it isn't a change over years
const LEAST = 0.15; // of all: a smaller difference isn't worth a page
const ROOM = 0.1; // how much one other language has to have lost
const SURE = 4; // standard errors between the first and the last months: far beyond chance, as months in a row are alike
const BACK = 1 / 3; // of the way: more than this back again and it isn't one change
const MONTHS = 3; // a year with fewer months in it doesn't count
const OLD = 12; // months: when my copies end before that, "now" isn't now
export const MOST = 3; // this many are told
/** What the page and its row are called. */
export const CHANGED = 'What changed while I wasn’t looking';

const sum = (values: number[]) => values.reduce((total, n) => total + n, 0);

/**
 * The share of each year, when it changed over the years and not by chance; null when it didn't, or when there is too
 * little to say. `items`: how many a year needs; `few`: how many a month needs to be one of the months compared.
 */
export function slow(monthly: Monthly, items: number, few: number, least = LEAST): { bars: { year: string; share: number }[]; up: boolean } | null {
  const years = new Map<string, { yes: number; all: number; months: number[] }>();
  for (const [month, [yes, all]] of [...monthly].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (all <= 0) continue;
    const year = month.slice(0, 4);
    const one = years.get(year) ?? { yes: 0, all: 0, months: [] };
    years.set(year, one);
    one.yes += yes;
    one.all += all;
    if (all >= few) one.months.push(yes / all);
  }
  const counted = [...years].filter(([, { all, months }]) => all >= items && months.length >= MONTHS).slice(-YEARS);
  if (counted.length < FEWEST) return null;
  // of three years the first and the last, of more the first two and the last two
  const third = counted.length > 3 ? 2 : 1;
  const [early, late] = [counted.slice(0, third), counted.slice(-third)].map((some) => some.map(([, one]) => one));
  const share = (some: typeof early) => sum(some.map((one) => one.yes)) / sum(some.map((one) => one.all));
  const moved = share(late) - share(early);
  if (Math.abs(moved) < least) return null;
  if (apart(early.flatMap((one) => one.months), late.flatMap((one) => one.months)) < SURE) return null;
  const up = moved > 0;
  const bars = counted.map(([year, one]) => ({ year, share: one.yes / one.all }));
  let far = up ? 0 : 1;
  for (const { share: at } of bars) {
    far = up ? Math.max(far, at) : Math.min(far, at);
    if (Math.abs(far - at) > BACK * Math.abs(moved)) return null;
  }
  return { bars, up };
}

/** The last month of what my copies hold of something, or "" when there is none. */
const endOf = (files: Pick<FileLife, 'held'>, what: string, months: Iterable<string>): string => (files.held.get(what)?.last ?? [...months].reduce((last, month) => (month > last ? month : last), '')).slice(0, 7);

/** The same for my chats with every AI. */
const chatsEnd = (files: Pick<FileLife, 'held' | 'asked'>): string => ['AI chats', 'chats with Claude', 'chats with Gemini'].map((what) => files.held.get(what)?.last ?? '').reduce((a, b) => (b > a ? b : a), '').slice(0, 7) || endOf(files, 'AI chats', files.asked.keys());

type Files = Pick<FileLife, 'searches' | 'asked' | 'music' | 'held'>;
const hundred = (share: number) => Math.round(share * 100);
/** Languages written without spaces: how many words a search has can't be counted. */
const NO_SPACES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
const LONG = 5; // words: a search that says a whole thought

const LETTER = /\p{L}/u;
/** Each search with its month, the same words once a month: a habit typed every day ("weather") is one thing I look up. */
function* searched(files: Files, mine: Mine): Generator<[month: string, queries: string[]]> {
  for (const [month, queries] of [...files.searches].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (month.length === 7 && !inCare(mine, month)) yield [month, [...new Set([...queries.keys()].map((query) => query.trim().toLowerCase()))].filter((query) => LETTER.test(query))];
  }
}

/**
 * The slow changes of a life, the ones that surprise most first. A step at a time (it yields between months), so a phone
 * can show the page while it reads tens of thousands of searches; `shifts` runs it through.
 */
export function* shiftsOf(files: Files, mine: Mine, today: string): Generator<void, Shift[]> {
  const out: Shift[] = [];
  const recent = addMonths(today, -OLD).slice(0, 7);
  const now = (month: string) => month >= recent && month !== '';

  const searchesEnd = endOf(files, 'searches', files.searches.keys());
  if (now(searchesEnd)) {
    const told: { month: string; tongue: Tongue | null; script: 'cyrillic' | 'han' | null; text: string }[] = [];
    const sure = new Map<string, Map<Tongue, number>>();
    const long: Monthly = new Map();
    const [longer, shorter] = [new Map<string, [string, string][]>(), new Map<string, [string, string][]>()];
    for (const [month, queries] of searched(files, mine)) {
      const year = month.slice(0, 4);
      const inYear = sure.get(year) ?? new Map<Tongue, number>();
      sure.set(year, inYear);
      let [all, many] = [0, 0];
      for (const query of queries) {
        const found = tongueOf(query);
        if (found && 'tongue' in found) inYear.set(found.tongue, (inYear.get(found.tongue) ?? 0) + 1);
        if (found) told.push({ month, tongue: 'tongue' in found ? found.tongue : null, script: 'script' in found ? found.script : null, text: query });
        if (NO_SPACES.test(query)) continue;
        const isLong = wordsOf(query).length >= LONG;
        all += 1;
        if (isLong) many += 1;
        const kept = isLong ? longer : shorter;
        const list = kept.get(year);
        if (list) list.push([month, query]);
        else kept.set(year, [[month, query]]);
      }
      long.set(month, [many, all]);
      yield;
    }

    // the language that rose the most
    const totals = new Map<string, number>();
    const tongues = new Map<Tongue, { monthly: Monthly; from: Shift['from'] }>();
    for (const one of told) {
      const year = one.month.slice(0, 4);
      const tongue = one.tongue ?? ofScript(one.script!, sure.get(year)!);
      if (!tongue) continue;
      totals.set(one.month, (totals.get(one.month) ?? 0) + 1);
      let card = tongues.get(tongue);
      if (!card) tongues.set(tongue, (card = { monthly: new Map(), from: new Map() }));
      card.monthly.set(one.month, [(card.monthly.get(one.month)?.[0] ?? 0) + 1, 0]);
      const list = card.from.get(year);
      if (list) list.push([one.month, one.text]);
      else card.from.set(year, [[one.month, one.text]]);
    }
    yield;
    const shares = [...tongues].map(([tongue, { monthly, from }]) => ({ tongue, from, monthly: new Map([...totals].map(([month, all]): [string, [number, number]] => [month, [monthly.get(month)?.[0] ?? 0, all]])) }));
    // another language has to have made room for it: a few short searches read wrong, in ten languages, are not one I left
    const left = (than: Tongue) => shares.some(({ tongue, monthly }) => tongue !== than && slow(monthly, 50, 5, ROOM)?.up === false);
    const risen = shares.flatMap(({ tongue, monthly, from }) => {
      const change = NAMES[tongue] ? slow(monthly, 50, 5) : null;
      return change?.up && left(tongue) ? [{ tongue, change, from, moved: change.bars[change.bars.length - 1].share - change.bars[0].share }] : [];
    }).sort((a, b) => b.moved - a.moved);
    if (risen.length) {
      const { tongue, change: { bars }, from } = risen[0];
      const name = NAMES[tongue];
      const [first, last] = [bars[0].share, bars[bars.length - 1].share];
      out.push({
        id: `searches:${tongue}`,
        title: last >= 0.5 && first < 0.5 ? `I look things up in ${name} now` : `I look more up in ${name} than I used to`,
        short: name,
        measure: `Searches in ${name}, out of a hundred`,
        bars: bars.map(({ year, share }) => ({ year, n: hundred(share) })),
        note: 'Searches that are only a name don’t count: they could be in any language.',
        over: (year) => `One from ${year}, in ${name}:`,
        from,
      });
    }

    const asked = askedMore(files, mine, searchesEnd, now);
    if (asked) out.push(asked);
    yield;

    // another language says the same with fewer words, or more: then that is the change, and not how long they are
    const length = risen.length ? null : slow(long, 80, 8);
    if (length) {
      const { bars, up } = length;
      out.push({
        id: up ? 'searches:longer' : 'searches:shorter',
        title: up ? 'My searches got longer' : 'My searches got shorter',
        short: up ? 'longer searches' : 'shorter searches',
        measure: 'Searches of five words or more, out of a hundred',
        bars: bars.map(({ year, share }) => ({ year, n: hundred(share) })),
        note: '',
        over: (year) => `One from ${year}:`,
        from: up ? longer : shorter,
      });
    }
    yield;
  }

  const music = newToMe(files, mine);
  if (music && now(endOf(files, 'songs played (Spotify)', files.music.keys()))) out.push(music);
  return out.slice(0, MOST);
}

/** Every slow change at once, for a test or a small life. */
export function shifts(files: Files, mine: Mine, today: string): Shift[] {
  const work = shiftsOf(files, mine, today);
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
  }
}

/** AI chats beside searches, over the months my copies hold both. Only more of them is told: fewer may only mean that a
 * second app's chats aren't here. */
function askedMore(files: Files, mine: Mine, searchesEnd: string, now: (month: string) => boolean): Shift | null {
  const [begins, until] = [[...files.asked.keys()].reduce((first, month) => (month < first ? month : first), '9999'), chatsEnd(files)];
  const last = until < searchesEnd ? until : searchesEnd;
  if (!now(last)) return null;
  const monthly: Monthly = new Map();
  for (const month of new Set([...files.searches.keys(), ...files.asked.keys()])) {
    if (month < begins || month > last || month.length !== 7 || inCare(mine, month)) continue;
    const chats = files.asked.get(month)?.length ?? 0;
    // a month without one search is a month the history was off
    const searches = sum([...(files.searches.get(month)?.values() ?? [])]);
    if (searches) monthly.set(month, [chats, chats + searches]);
  }
  const change = slow(monthly, 50, 5, 0.1);
  if (!change?.up) return null;
  const { bars } = change;
  const from: Shift['from'] = new Map();
  for (const [month, chats] of files.asked) if (!inCare(mine, month)) from.set(month.slice(0, 4), [...(from.get(month.slice(0, 4)) ?? []), ...chats.map(([day, title]): [string, string] => [day, title])]);
  return {
    id: 'asked',
    title: bars[bars.length - 1].share > 0.5 ? 'I start more AI chats than I search' : 'I start more AI chats than I used to',
    short: 'AI chats',
    measure: 'AI chats, out of a hundred searches and AI chats',
    bars: bars.map(({ year, share }) => ({ year, n: hundred(share) })),
    note: 'A chat counts once, however long it is.',
    over: (year) => `One I started in ${year}:`,
    from,
  };
}

/** How much of a month's music is by artists I wasn't playing a year before it. The year from two years to one year back
 * is looked at for every month, so a copy that goes far back doesn't make its later years look less new. */
function newToMe(files: Files, mine: Mine): Shift | null {
  const months = [...files.music.keys()].filter((month) => month.length === 7).sort();
  if (!months.length) return null;
  const begins = addMonths(`${months[0]}-01`, 24).slice(0, 7);
  const monthly: Monthly = new Map();
  const minutes = new Map<string, Map<string, number>>();
  for (const month of months) {
    if (month < begins || inCare(mine, month)) continue;
    const known = new Set<string>();
    let heard = 0;
    for (let back = 13; back <= 24; back++) {
      const then = files.music.get(addMonths(`${month}-01`, -back).slice(0, 7));
      if (then?.size) heard += 1;
      for (const artist of then?.keys() ?? []) known.add(artist);
    }
    if (heard < 9) continue; // a year I hardly listened makes everything new
    const year = minutes.get(month.slice(0, 4)) ?? new Map<string, number>();
    minutes.set(month.slice(0, 4), year);
    let [fresh, all] = [0, 0];
    for (const [artist, n] of files.music.get(month)!) {
      all += n;
      if (known.has(artist)) continue;
      fresh += n;
      year.set(artist, (year.get(artist) ?? 0) + n);
    }
    monthly.set(month, [fresh, all]);
  }
  const change = slow(monthly, 600, 60);
  if (!change) return null;
  const { bars, up } = change;
  return {
    id: up ? 'music:new' : 'music:known',
    title: up ? 'More of the music I play is new to me' : 'I play more of the music I already know',
    short: up ? 'new music' : 'music I know',
    measure: 'Listening to artists new to me, out of a hundred minutes',
    bars: bars.map(({ year, share }) => ({ year, n: hundred(share) })),
    note: 'New to me: I wasn’t playing them a year earlier.',
    over: (year) => `New to me in ${year}:`,
    from: new Map([...minutes].map(([year, artists]) => [year, [...artists].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([artist]): [string, string] => [year, artist])])),
  };
}

// ---------- one real example ----------

const TRIED = 40; // the careful words are slow (onscreen.ts): so many are asked about, and then there is none

/** Everyone's first and last names in my chats: a search for someone I know isn't for a screen someone else can see. */
const peopleKept = new WeakMap<Life['people'], Set<string>>();
function peopleOf(people: Life['people']): Set<string> {
  let names = peopleKept.get(people);
  if (!names) peopleKept.set(people, (names = new Set(people.filter((one) => !one.group).flatMap((one) => wordsOf(one.name)).filter((word) => word.length > 2))));
  return names;
}

/**
 * One real thing of mine from a year, or null when none of them is for a screen someone else can see: a search is shown
 * only when it's about an everyday thing (a train, the weather, a recipe), says nothing private and names nobody I know.
 * The longer ones first, up to seven words, as they say more.
 */
export function oneFrom(shift: Shift, year: string, life: Pick<Life, 'people'>, mine: Mine): string | null {
  const music = shift.id.startsWith('music');
  const people = peopleOf(life.people);
  const all = (shift.from.get(year) ?? []).filter(([day]) => !inCare(mine, day));
  if (music) return all.map(([, artist]) => artist).slice(0, TRIED).find((artist) => forAnyone(mine, artist)) ?? null;
  const picked = new Map<string, number>();
  for (const [, text] of all) {
    if (picked.has(text) || text.length > 90) continue;
    const words = wordsOf(text);
    if (words.length < 2 || words.length > 12 || words.some((word) => people.has(word))) continue;
    const { about, unknown } = everyday(text);
    if (about && unknown <= 3) picked.set(text, Math.min(words.length, 7) - unknown * 1.5);
  }
  // what I looked up in this year only says more of it than what I look up every year
  const others = new Set([...shift.from].flatMap(([when, some]) => (when === year ? [] : some.map(([, text]) => text).filter((text) => picked.has(text)))));
  const best = [...picked].sort((a, b) => Number(others.has(a[0])) - Number(others.has(b[0])) || b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, TRIED);
  return best.map(([text]) => text).find((text) => forAnyone(mine, text) && !whoIn(text.toLowerCase()).length) ?? null;
}

// ---------- in my year ----------

/** The changes in a line under the row on My story: "German, AI chats, longer searches". */
export const inShort = (found: readonly Shift[]): string => {
  const said = found.map(({ short }) => short).join(', ');
  return said && said[0].toUpperCase() + said.slice(1);
};

/** The last year of a change: the one its note goes to. */
export const lastYear = (shift: Shift): string => shift.bars[shift.bars.length - 1].year;

/** The note "Keep this in my 2026" writes: its id is the change's own, so the button knows it and can take it out. */
export function noteOf(shift: Shift): Note {
  const year = lastYear(shift);
  return { id: `shifted:${shift.id}:${year}`, date: year, title: shift.title, note: `${shift.measure}: ${joined(shift.bars.map(({ year: at, n }) => `${n} in ${at}`))}.` };
}

/** "My searches here go until Nov 2026, my AI chats until Sep 2026.", or "" when all go up to this month. */
export function goesUntil(found: readonly Shift[], files: Files, today: string): string {
  const used: [string, string, boolean][] = [
    ['my searches', endOf(files, 'searches', files.searches.keys()), found.some(({ id }) => id.startsWith('searches') || id === 'asked')],
    ['my AI chats', chatsEnd(files), found.some(({ id }) => id === 'asked')],
    ['my music', endOf(files, 'songs played (Spotify)', files.music.keys()), found.some(({ id }) => id.startsWith('music'))],
  ];
  const old = used.filter(([, end, on]) => on && end && end < today.slice(0, 7));
  if (!old.length) return '';
  const ends = [...new Set(old.map(([, end]) => end))].map((end) => ({ end, what: old.filter(([, till]) => till === end).map(([what]) => what) }));
  const [{ end, what }, ...others] = ends;
  return `M${joined(what).slice(1)} here ${what.length === 1 && what[0] === 'my music' ? 'goes' : 'go'} ${joined([`until ${monthTitle(end)}`, ...others.map((one) => `${joined(one.what)} until ${monthTitle(one.end)}`)])}.`;
}
