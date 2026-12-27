// Places that keep coming up: towns I searched for or posted about in at least two of the last three months, the five that came up
// most. Not where I live, and not where I was in that time. Searches have no days here, only months, so it says months.
//
// How often I went is counted over my own past in the same way: on the first of every month the same list is made from the three
// months before, and a place counts as gone to when a trip there starts within half a year. The other places I looked up then are the
// comparison. The last half year is left out: it isn't over.
//
// What tells of a death, an illness or someone I keep out, and the months and trips I handle with care, are left out of all of it.
//
// Phone-only.

import { dateIn, hard, timesWords } from './ahead-me.ts';
import { careWithin, inCare } from './chapters.ts';
import { fine } from './coming.ts';
import { joined, MONTH_NAMES, monthTitle } from './dates.ts';
import type { Life, Note } from './life.ts';
import { mineKey, said, type Mine } from './mine.ts';
import { often, type Often } from './often.ts';
import { distanceKm, HOME_KM, type Towns } from './places.ts';
import { namesOfMine, townIndex, townsIn, type Named } from './townwords.ts';

const MONTHS = 3; // the list is made of this many months
const TWICE = 2; // of them, a place comes up in this many or more
const TOP = 5;
const HALF_YEAR = 6;

export type Came = { month: string; day: string | null; text: string; post: boolean; times: number };
type Place = Named & { came: Came[] };
export type WantedPlace = { name: string; came: Came[]; months: string[] };
type Searches = [month: string, query: string, times: number][];
export type Looked = { life: Life; towns: Towns; mine: Mine; today: string; /** searches that aren't in the life: the made-up one's */ more?: Searches };

/** The month `n` months after this one. */
export function monthAfter(month: string, n: number): string {
  const at = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + n;
  return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, '0')}`;
}

/** Nothing about a lawyer, a shelter or a date is a place I dream of, and none of it is anybody's business who looks over my shoulder. */
const PRIVATE = /(?<!\p{L})(?:lawyer|attorney|shelter|prison|jail|court|bail|escort|dating|hookup|sex|gay|lesbian|strip club|brothel|casino|debt|loan|payday|адвокат|юрист|суд|тюрьм|приют|секс|знакомств|долг|кредит)/iu;

const near = (a: Named['at'], b: Named['at']) => distanceKm(a[0], a[1], b[0], b[1]) <= HOME_KM;

// ---------- reading my searches and posts ----------

const read = new WeakMap<Life, { key: string; months: Map<string, Map<string, Place>> }>();

/** What came up in a month, by town. Each month is read once, until my words change. */
function monthOf(at: Looked, month: string): Map<string, Place> {
  const { life, towns, mine, today, more = [] } = at;
  const key = `${more.length ? today.slice(0, 7) : ''} ${JSON.stringify(Object.entries(mine).filter(([one]) => /^(?:person|care|maybegone)\b/.test(one)))}`;
  let kept = read.get(life);
  if (kept?.key !== key) read.set(life, (kept = { key, months: new Map() }));
  let found = kept.months.get(month);
  if (found) return found;
  kept.months.set(month, (found = new Map()));
  const view = life.months.get(month);
  if (inCare(mine, `${month}-01`)) return found;
  const index = townIndex(towns);
  const people = peopleOf(life);
  const add = (text: string, day: string | null, post: boolean, times: number) => {
    const places = townsIn(text, index, people, post);
    // a search is typed in small letters, and a name is known by its capital one
    const named = post ? text : `${text}. ${text.replace(/(?<!\p{L})\p{Ll}/gu, (letter) => letter.toUpperCase())}`;
    if (!places.length || hard(text) || PRIVATE.test(text) || !fine(mine, named) || (day && inCare(mine, day))) return;
    for (const { name, at: where } of places) {
      if (day && awayNear(life, where, day, day)) continue; // written there
      const place = found?.get(name);
      const came = { month, day, text: text.trim(), post, times };
      if (place) place.came.push(came);
      else found?.set(name, { name, at: where, came: [came] });
    }
  };
  for (const [query, times] of view?.searches ?? []) add(query, null, false, times);
  for (const [one, query, times] of more) if (one === month) add(query, null, false, times);
  for (const [day, , text] of view?.posts ?? []) add(text, day, true, 1);
  return found;
}

const firstNames = new WeakMap<Life, Set<string>>();
function peopleOf(life: Life): Set<string> {
  let names = firstNames.get(life);
  if (!names) firstNames.set(life, (names = namesOfMine(life.people)));
  return names;
}

/** Whether I was near a place in these days, by my trips. */
function awayNear(life: Life, at: Named['at'], from: string, until: string): boolean {
  return life.trips.some((trip) => trip.start <= until && trip.end >= from && trip.places.some((place) => isNear(life, place, at)));
}
function isNear(life: Life, place: string, at: Named['at']): boolean {
  const where = life.whereIs(place);
  return !!where && near(where, at);
}

/** Where I lived in a month: the town known for it, or the last one before. */
function homeIn(life: Life, month: string): string | undefined {
  let [best, home] = ['', undefined as string | undefined];
  for (const [one, place] of life.homes) if (one <= month && one >= best) [best, home] = [one, place];
  return home;
}

const been = new WeakMap<Life, Map<string, string[]>>();
/** The towns I lived in and was in, in a month. Worked out once for each. */
function whereIn({ life }: Looked, month: string): string[] {
  let kept = been.get(life);
  if (!kept) been.set(life, (kept = new Map()));
  let all = kept.get(month);
  if (!all) {
    const there = life.trips.filter((trip) => trip.start <= `${month}-31` && trip.end >= `${month}-01`).flatMap(({ places }) => places);
    kept.set(month, (all = [...new Set([homeIn(life, month) ?? [], there].flat())]));
  }
  return all;
}

/** The three months a list is made of, the last one last. */
const threeMonths = (last: string) => Array.from({ length: MONTHS }, (_, i) => monthAfter(last, i - MONTHS + 1));

/** What came up in the three months that end with `last`: the list, and the other places. Without where I lived or was then. */
function listed(at: Looked, last: string): { top: Place[]; others: Place[] } {
  const { life } = at;
  const months = threeMonths(last);
  const all = new Map<string, Place>();
  for (const month of months)
    for (const [name, place] of monthOf(at, month)) {
      const had = all.get(name);
      if (had) had.came = [...had.came, ...place.came];
      else all.set(name, { ...place });
    }
  if (!all.size) return { top: [], others: [] };
  const there = [...new Set([...months.flatMap((month) => whereIn(at, month)), homeIn(life, monthAfter(last, 1)) ?? []].flat())].flatMap((place) => [life.whereIs(place)].filter((one) => one !== null));
  const places = [...all.values()].filter(({ at: where }) => !there.some((one) => near(one, where)));
  const score = (place: Place) => [monthsOf(place.came).length, place.came.reduce((sum, { times }) => sum + times, 0)];
  const ranked = places.map((place) => ({ place, score: score(place) })).sort((a, b) => b.score[0] - a.score[0] || b.score[1] - a.score[1] || (a.place.name < b.place.name ? -1 : 1));
  const top = ranked.filter(({ score: [months] }) => months >= TWICE).slice(0, TOP).map(({ place }) => place);
  return { top, others: places.filter((place) => !top.includes(place)) };
}
const monthsOf = (came: Came[]) => [...new Set(came.map(({ month }) => month))].sort();

/** The last month that has a search or a post. */
function lastMonth({ life, today, more = [] }: Looked): string | null {
  let last = '';
  for (const [month, view] of life.months) if (month > last && month <= today.slice(0, 7) && (view.searches.length || view.posts.length)) last = month;
  for (const [month] of more) if (month > last) last = month;
  return last || null;
}

/** The same as `wantedPlaces`, with a stop after each month it reads. */
export function* findPlaces(at: Looked): Generator<void, WantedPlace[]> {
  const last = lastMonth(at);
  if (last && last >= monthAfter(at.today.slice(0, 7), -HALF_YEAR))
    for (const month of threeMonths(last)) {
      monthOf(at, month);
      yield;
    }
  return wantedPlaces(at);
}

/** The places that keep coming up now. None when my searches and posts end more than half a year ago: that isn't now. */
export function wantedPlaces(at: Looked): WantedPlace[] {
  const last = lastMonth(at);
  if (!last || last < monthAfter(at.today.slice(0, 7), -HALF_YEAR)) return [];
  return listed(at, last).top.map(({ name, came }) => ({ name, came: [...came].sort((a, b) => ((a.day ?? a.month) > (b.day ?? b.month) ? -1 : 1)), months: monthsOf(came) }));
}

// ---------- how often I went ----------

export type Went = { top: Often; others: Often | null };
/** How often I went within half a year to a place that kept coming up, and to any other I looked up. Null while there are too few
 * cases, or when it tells nothing: when I never went, or no more often than to the others. It reads all my years, so it stops after
 * each month. */
export function* wentThere(at: Looked): Generator<void, Went | null> {
  const { life, mine } = at;
  const months = [...life.months.keys(), ...(at.more ?? []).map(([month]) => month)].sort();
  const located = [...life.months.values()].filter(({ places, visited }) => places.length || visited.length).map(({ month }) => month).sort().pop();
  if (!located || !months.length) return null;
  const count = { top: [0, 0], others: [0, 0] };
  const trips = life.trips.filter((trip) => !careWithin(mine, trip.start, trip.end));
  // the list on the first of `month`; half a year later is still in my data
  for (let month = monthAfter(months[0], MONTHS); monthAfter(month, HALF_YEAR) <= located; month = monthAfter(month, 1)) {
    yield;
    const lists = listed(at, monthAfter(month, -1));
    const [from, until] = [`${month}-01`, `${monthAfter(month, HALF_YEAR)}-01`];
    const soon = trips.filter((trip) => trip.start >= from && trip.start < until);
    for (const kind of ['top', 'others'] as const)
      for (const place of lists[kind]) {
        count[kind][1] += 1;
        if (soon.some((trip) => trip.places.some((one) => isNear(life, one, place.at)))) count[kind][0] += 1;
      }
  }
  const top = often(count.top[0], count.top[1]);
  const others = often(count.others[0], count.others[1]);
  if (!top?.yes || (others && others.yes / others.all >= top.yes / top.all)) return null;
  return { top, others };
}
export const wentWords = ({ top }: { top: Often }): string => `When a place kept coming up like this, I went there within half a year ${timesWords(top)}.`;
export const othersWords = ({ others }: { others: Often | null }): string | undefined => (others ? `Any other place I looked up: ${others.yes ? timesWords(others) : 'not once'}.` : undefined);

// ---------- one place in words ----------

const nameOf = (month: string) => MONTH_NAMES[Number(month.slice(5, 7)) - 1];
/** "It came up in October, November and December." */
export const cameWords = ({ months }: WantedPlace): string => `It came up in ${joined(months.map(nameOf))}.`;

/** What I wrote and looked up, the latest first, each once. */
export function lines({ came }: WantedPlace, today: string, most = 6): { text: string; when: string }[] {
  const seen = new Set<string>();
  return came
    .filter(({ text }) => !seen.has(text.toLowerCase()) && seen.add(text.toLowerCase()))
    .slice(0, most)
    .map(({ text, day, month, post }) => ({ text: text.length > 160 ? `${text.slice(0, 157).trimEnd()}…` : text, when: post && day ? `I wrote it on ${dateIn(day, today)}` : `I looked it up in ${nameOf(month)}` }));
}

const TIMES = ['', 'once', 'twice', 'three times', 'four times', 'five times'];
/** Whether I've been there, by my trips and where I lived. Null when the only trip there was in a time I handle with care: then it
 * says nothing, not that I wasn't. */
export function beenThere({ life, towns, mine }: Looked, name: string): string | null {
  const at = life.whereIs(name);
  if (!at) return null;
  const lived = [...life.homes].filter(([, place]) => isNear(life, place, at)).map(([month]) => month).sort().pop();
  if (lived) return inCare(mine, `${lived}-01`) ? null : `I lived there, until ${monthTitle(lived)}.`;
  const there = life.trips.filter((trip) => trip.places.some((place) => isNear(life, place, at)));
  const told = there.filter((trip) => !careWithin(mine, trip.start, trip.end));
  if (!told.length) return there.length ? null : 'Nothing here says I’ve been there.';
  const months = [...new Set(told.map(({ start }) => monthTitle(start.slice(0, 7))))];
  const times = TIMES[told.length] ?? `${told.length} times`;
  return months.length <= 3 ? `I’ve been there ${times}, in ${joined(months)}.` : `I’ve been there ${times}, last in ${months[months.length - 1]}.`;
}

// ---------- what I said about one ----------

export type Decided = { kind: 'plan'; month: string } | { kind: 'dream' } | { kind: 'out' } | null;
/** The note that is the plan: My 2027 and My story show it like any other of mine. */
export const planId = (name: string): string => `place-${name}`;
export const planNote = (name: string, month: string): Note => ({ id: planId(name), date: month, title: `A trip to ${name}`, note: '' });

/** What I said about a place. A plan lasts as long as its note does, and until its month is over; its month is the note's, also when
 * I changed it there. */
export function decided(mine: Mine, notes: readonly Pick<Note, 'id' | 'date'>[], name: string, today: string): Decided {
  const part = (one: string) => said(mine, mineKey.part('place', name, one));
  if (part('out')) return { kind: 'out' };
  const note = part('plan') ? notes.find(({ id }) => id === planId(name)) : undefined;
  if (note && note.date >= today.slice(0, note.date.length < 7 ? 4 : 7)) return { kind: 'plan', month: note.date.length < 7 ? (part('plan') as string) : note.date.slice(0, 7) };
  return part('dream') ? { kind: 'dream' } : null;
}

/** The months I can choose from: this one and the next eleven. */
export const planMonths = (today: string): { month: string; title: string }[] =>
  Array.from({ length: 12 }, (_, i) => monthAfter(today.slice(0, 7), i)).map((month) => ({ month, title: month.slice(0, 4) === today.slice(0, 4) ? nameOf(month) : monthTitle(month) }));

/** The line on Me: the places I haven't said anything about yet, else my daydreams. Null when there are none. */
export function wantedLine(places: WantedPlace[], of: (name: string) => Decided): string | null {
  const names = (kind: 'dream' | null) => places.filter(({ name }) => (of(name)?.kind ?? null) === kind).slice(0, 3).map(({ name }) => name);
  const [open, dreams] = [names(null), names('dream')];
  // with every place answered, the daydreams keep the way to their page
  return open.join(', ') || (dreams.length ? `My ${dreams.length === 1 ? 'daydream' : 'daydreams'}: ${dreams.join(', ')}` : null);
}

// ---------- Irene's ----------

const PAST: [from: string, months: number, query: string][] = [
  ['2019-07', 3, 'train berlin krakow'], ['2019-08', 1, 'flights to copenhagen'], ['2019-11', 1, 'weekend in hamburg'], ['2020-01', 1, 'ferry to tallinn'], ['2020-02', 1, 'flights to marseille'], ['2020-06', 1, 'copenhagen by train'], ['2020-09', 1, 'hotel in ljubljana'],
  ['2020-12', 1, 'night train to vienna'], ['2021-02', 1, 'cabin near bergen'], ['2021-05', 3, 'lisbon in august weather'], ['2021-06', 1, 'flights to naples'], ['2021-11', 1, 'christmas market dresden hotel'], ['2022-04', 3, 'lisbon where to stay'],
  ['2022-05', 1, 'flights to athens'], ['2022-10', 3, 'reykjavik flights'], ['2022-12', 1, 'istanbul weather in may'], ['2023-02', 3, 'istanbul hotel near the water'], ['2023-03', 1, 'flights to palermo'], ['2023-08', 1, 'hotel in ghent'],
  ['2023-09', 1, 'edinburgh in winter'], ['2023-10', 1, 'flights to seville'], ['2024-01', 1, 'train to budapest'], ['2024-03', 1, 'flights to marrakesh'], ['2024-05', 1, 'things to do in riga'], ['2024-08', 1, 'flights to dubrovnik'], ['2024-11', 1, 'hotel in prague old town'],
  ['2025-01', 3, 'tokyo cherry blossom weather'], ['2025-02', 1, 'flights to osaka'], ['2025-06', 1, 'hotel in antwerp'], ['2025-08', 1, 'flights to bilbao'], ['2025-10', 1, 'train to warsaw'], ['2025-12', 1, 'flights to valencia'],
];
const NOW: [ago: number, query: string, times: number][] = [
  [2, 'flights berlin lisbon', 2], [1, 'lisbon in may weather', 1], [0, 'apartment in lisbon alfama', 1], [2, 'ferry helsinki tallinn', 1], [1, 'tallinn old town hotel', 1], [1, 'kyoto in april weather', 1], [0, 'flights to kyoto', 1], [0, 'pottery studios in kyoto', 1],
];

/** What Irene looked up, by the day it is now. Her made-up downloads have few searches, and none from these months. */
export function sampleSearches(today: string): Searches {
  const month = today.slice(0, 7);
  return [
    ...PAST.flatMap(([from, n, query]) => Array.from({ length: n }, (_, i): Searches[number] => [monthAfter(from, i), query, 1])),
    ...NOW.map(([ago, query, times]): Searches[number] => [monthAfter(month, -ago), query, times]),
  ].filter(([one]) => one <= month);
}
