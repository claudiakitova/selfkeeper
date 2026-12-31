// My list of countries and towns, put right by me: a town or a country I take off, one I add, another name for a town ("New York
// City" is New York) or for a country, another country for a town. Only this list changes, and the number of countries on My life so
// far and in Ask. My photos and trips keep the places they have, and whatever I take off can be put back.
//
// A town is known here by its `id`, the name my photos, trips and homes have for it, or the one I typed. The list shows its name, which
// may be another one. Two towns of one name are two when their countries differ.
//
// Phone only, so there is no Python twin.

import { inCare, townsOutOfCare, tripsOutOfCare } from './chapters.ts';
import { joined, MONTH_NAMES, noteDate } from './dates.ts';
import { homeRuns, oneName, type Life } from './life.ts';
import { mineKey, said, saidUnder, thingsOf, type Mine } from './mine.ts';
import { countriesBeen, sooner, type Country, type Run } from './story.ts';
import * as ru from './words.ts';

export type Writes = [key: string, words: string | null][];
/** Where the list comes from: my trips, homes and towns, what is only from a time in care left out. */
export type Places = { trips: Pick<Life['trips'][number], 'start' | 'places'>[]; towns: string[]; runs: Run[]; countryOf: Life['countryOf']; lands: readonly string[] };
export type BeenLife = Pick<Life, 'trips' | 'towns' | 'homes' | 'countryOf'> & Partial<Pick<Life, 'townMonths' | 'lands'>>;

/** A trip in a time I handle with care gives no "first Aug 2021" and no count on the list: its page asks first; a town I was in only during
 * such a time isn't named. */
export const placesOf = (life: BeenLife, mine: Mine): Places => ({
  trips: tripsOutOfCare(life.trips, mine),
  towns: townsOutOfCare(life.towns, life.townMonths ?? new Map(), mine),
  runs: homeRuns(life.homes),
  countryOf: life.countryOf,
  lands: life.lands?.() ?? [],
});

/** Whether I changed anything on the list. */
export const listChanged = (mine: Mine): boolean => saidUnder(mine, 'town:').length > 0 || saidUnder(mine, 'land:').length > 0;

// ---------- one name for one place ----------

const tidy = (words: string) => words.replace(/\s+/gu, ' ').trim();
/** Names are compared without case, accents and "the": "krakow" is Kraków, "Netherlands" is The Netherlands. */
const fold = (words: string) => tidy(words).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/^the /u, '').replace(/[.’']/gu, '');
const ALSO = new Map<string, string>(Object.entries({
  usa: 'United States', us: 'United States', america: 'United States', 'united states of america': 'United States', uk: 'United Kingdom', 'great britain': 'United Kingdom', britain: 'United Kingdom', holland: 'The Netherlands',
  'czech republic': 'Czechia', turkiye: 'Turkey', uae: 'United Arab Emirates', burma: 'Myanmar', 'cape verde': 'Cabo Verde', swaziland: 'Eswatini', macedonia: 'North Macedonia', 'vatican city': 'Vatican', 'east timor': 'Timor Leste',
  'cote divoire': 'Ivory Coast', korea: 'South Korea', palestine: 'Palestinian Territory', великобритания: 'United Kingdom', америка: 'United States', голландия: 'The Netherlands', оаэ: 'United Arab Emirates', корея: 'South Korea',
}));
/** The one of `known` I mean, in English or in Russian. */
function among(typed: string, known: Iterable<string>): string | undefined {
  const words = fold(typed);
  for (const name of known) if (fold(name) === words || fold(ru.placeRu(name)) === words) return name;
  return undefined;
}
/** The one of `known` that is the town I mean: also "Cologne" for Köln and «Питер» for Saint Petersburg. */
const townOf = (typed: string, known: string[]): string | undefined => among(typed, known) ?? ru.townAmong(typed, known);
/** Countries people count that the town list has inside another one. */
const COUNTED = new Set(['scotland', 'england', 'wales', 'northern ireland', 'tibet', 'шотландия', 'англия', 'уэльс', 'северная ирландия', 'тибет']);
/** The country of a town I typed, or "" when nobody knows such a town. */
const landOfTown = (typed: string, places: Places): string => [capital(typed), ...ru.townSpellings(typed)].map((name) => places.countryOf(name)).find(Boolean) ?? '';
const capital = (words: string) => tidy(words).replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
/** A country as I typed it: the one on my list, else as the town list has it, else my words. */
const landNamed = (typed: string, mine: readonly string[], all: readonly string[]): string =>
  among(typed, mine) ?? (ALSO.has(fold(typed)) ? among(ALSO.get(fold(typed)) as string, [...mine, ...all]) ?? ALSO.get(fold(typed)) : among(typed, all)) ?? oneName(capital(typed));

// ---------- reading ----------

type Parts = Record<string, string>;
/** `raw` is the country before the name I gave it. `known`: my photos, trips or homes have it, not only my words. */
type Town = { id: string; name: string; country: string; raw: string; known: boolean; off: boolean; on: string };

const partsOf = (mine: Mine, kind: 'town' | 'land') => new Map(thingsOf(mine, kind).map(({ id, parts }): [string, Parts] => [id, parts]));

function townsIn(places: Places, mine: Mine): Town[] {
  const marks = partsOf(mine, 'town');
  const lands = partsOf(mine, 'land');
  const known = new Set([...places.runs.map(({ place }) => place), ...places.trips.flatMap((trip) => trip.places), ...places.towns]);
  const named = new Map<string, string>();
  const town = (id: string, has: boolean): Town => {
    const parts = marks.get(id) ?? {};
    const raw = parts.in ?? (places.countryOf(id) || (parts.as ? places.countryOf(parts.as) : '') || '');
    const country = lands.get(raw)?.as ?? raw;
    // a town I typed is the one my photos have, however I spelled it
    const like = `${country}\n${fold(parts.as ?? id)}`;
    const name = has ? (parts.as ?? id) : (named.get(like) ?? parts.as ?? id);
    if (has && !parts.off && !named.has(like)) named.set(like, name);
    return { id, name, country, raw, known: has, off: !!parts.off, on: parts.on && !inCare(mine, parts.on) ? parts.on : '' };
  };
  const all = [...known].map((id) => town(id, true));
  for (const [id, parts] of marks) if (parts.add && !known.has(id)) all.push(town(id, false));
  return all;
}

const BETWEEN = '\n';
/** The list as it is with what I said: what is off is left out, and a place goes by the name I gave it. */
export function myCountries(places: Places, mine: Mine): Country[] {
  if (!listChanged(mine)) return countriesBeen(places, places.runs, places.countryOf);
  const all = townsIn(places, mine);
  // a town stands with its country, so that two of one name stay two
  const at = new Map(all.filter(({ off }) => !off).map(({ id, name, country }) => [id, `${country}${BETWEEN}${name}`]));
  const on = (id: string) => at.get(id) ?? [];
  const trips = places.trips.map((trip) => ({ ...trip, places: [...new Set(trip.places.flatMap(on))] }));
  const homes = places.runs.flatMap((run) => (at.has(run.place) ? [{ ...run, place: at.get(run.place) as string }] : []));
  const towns = [...new Set([...places.towns, ...all.filter(({ known }) => !known).map(({ id }) => id)].flatMap(on))];
  const first = new Map<string, string>();
  for (const { id, on: when } of all) if (when && at.has(id)) first.set(at.get(id) as string, sooner(first.get(at.get(id) as string) ?? '', when));
  const added = new Set<string>();
  const since = new Map<string, string>();
  for (const [raw, parts] of partsOf(mine, 'land')) {
    const country = parts.as ?? raw;
    if (parts.add) added.add(country);
    if (parts.on && !inCare(mine, parts.on)) since.set(country, parts.on);
  }
  const list = countriesBeen({ trips, towns }, homes, (one) => one.split(BETWEEN)[0], { towns: first, lands: added, since });
  const name = (one: string) => one.slice(one.indexOf(BETWEEN) + 1);
  return list.map((country) => ({ ...country, towns: country.towns.map(name), homes: country.homes.map((run) => ({ ...run, place: name(run.place) })) }));
}

/** A town on the page of its country. `ids`: what stands behind the name, more than one when I put them together. `also`: other names my photos
 * have for it. `apart`: I put it together myself, and can take that back. */
export type MyTown = { town: string; country: string; ids: string[]; also: string[]; apart: boolean };
const grouped = (towns: Town[], mine: Mine): MyTown[] => {
  const marks = partsOf(mine, 'town');
  const out = new Map<string, MyTown>();
  for (const { id, name, country, known } of towns) {
    const key = `${country}${BETWEEN}${name}`;
    const one = out.get(key) ?? { town: name, country, ids: [], also: [], apart: false };
    one.ids.push(id);
    if (known && id !== name) one.also.push(id);
    out.set(key, one);
  }
  for (const one of out.values()) one.apart = one.ids.length > 1 && one.ids.some((id) => marks.get(id)?.as && id !== twin(one.town, one.country));
  return [...out.values()];
};
/** The towns of a country, in the list's order. */
export function townsOf(country: Country, places: Places, mine: Mine): MyTown[] {
  const all = new Map(grouped(townsIn(places, mine).filter((one) => !one.off && one.country === country.country), mine).map((one) => [one.town, one]));
  return country.towns.map((town) => all.get(town) ?? { town, country: country.country, ids: [town], also: [], apart: false });
}

/** The years I was in a town, by my trips, my photos there and my homes, so I can tell a wrong one: "2021 and 2022", "2009 to 2025". Never a
 * year only a time I handle with care has. Empty when nothing says. */
export function yearsThere({ ids }: Pick<MyTown, 'ids'>, life: BeenLife, mine: Mine): string {
  const here = new Set(ids);
  const years = new Set<string>();
  const add = (month: string) => { if (!inCare(mine, month)) years.add(month.slice(0, 4)); };
  for (const id of ids) for (const month of life.townMonths?.get(id) ?? []) add(month);
  for (const trip of tripsOutOfCare(life.trips, mine)) if (trip.places.some((place) => here.has(place))) add(trip.start.slice(0, 7));
  for (const [month, town] of life.homes) if (here.has(town)) add(month);
  const marks = partsOf(mine, 'town');
  for (const id of ids) { const on = marks.get(id)?.on; if (on) add(on); }
  const all = [...years].sort();
  return all.length > 3 ? `${all[0]} to ${all[all.length - 1]}` : joined(all);
}

/** What I took off, each row with what puts it back: a whole country with its towns, or a town. */
export type Off = { title: string; detail: string; country: string; writes: Writes };
export function offTheList(places: Places, mine: Mine, list: Country[]): Off[] {
  const towns = grouped(townsIn(places, mine).filter((one) => one.off), mine);
  const back = (some: MyTown[]): Writes => some.flatMap(({ ids }) => ids.map((id): Writes[number] => [mineKey.part('town', id, 'off'), null]));
  const there = new Set(list.map(({ country }) => country));
  const out: Off[] = [];
  for (const country of new Set(towns.map((one) => one.country))) {
    const some = towns.filter((one) => one.country === country);
    if (country && !there.has(country)) out.push({ title: country, detail: some.map(({ town }) => town).join(', '), country, writes: back(some) });
    else for (const one of some) out.push({ title: one.town, detail: country, country, writes: back([one]) });
  }
  return out;
}

// ---------- what I change ----------

const TOWN = ['off', 'as', 'in', 'on', 'add'];
/** Takes towns off. One that only I had written down is gone; the others can be put back. */
export function takeTownsOff(towns: MyTown[], places: Places, mine: Mine): Writes {
  const known = new Set(townsIn(places, mine).filter((one) => one.known).map(({ id }) => id));
  const marks = partsOf(mine, 'town');
  return towns.flatMap(({ ids }) => ids).flatMap((id): Writes => (known.has(id) ? [[mineKey.part('town', id, 'off'), 'yes']] : TOWN.filter((part) => marks.get(id)?.[part]).map((part) => [mineKey.part('town', id, part), null])));
}
/** Takes a country off with its towns. A town I go to there later brings it back by itself. */
export const takeLandOff = (country: Country, places: Places, mine: Mine): Writes => [
  ...takeTownsOff(townsOf(country, places, mine), places, mine),
  ...landsBehind(country.country, places, mine).flatMap((raw): Writes => ['add', 'on'].flatMap((part): Writes => (said(mine, mineKey.part('land', raw, part)) ? [[mineKey.part('land', raw, part), null]] : []))),
];
/** The countries that go by this name on the list: the name itself, and those I gave it to. */
function landsBehind(country: string, places: Places, mine: Mine): string[] {
  const raws = new Set([...townsIn(places, mine).filter((one) => one.country === country).map(({ raw }) => raw), ...[...partsOf(mine, 'land')].filter(([raw, parts]) => (parts.as ?? raw) === country).map(([raw]) => raw)]);
  return raws.size ? [...raws].filter(Boolean) : [country];
}

/** A country or a town as I type it: a town and the time may stay empty. */
export type BeenForm = { country: string; town: string; year: string; month: string };
export type Wrong = { at: keyof BeenForm; problem: string; /** it may be right all the same: I can say so */ sure?: true };
/** What to write down, and what the place is called then. */
export type Done = { writes: Writes; country: string; town: string };
/** The key of a second town of one name: "Cambridge (United States)". */
const twin = (town: string, country: string) => `${town} (${country})`;

/** What to write down for a country or a town I add, or what is wrong with it. A town where the country belongs is put under its country;
 * a word that is neither is asked about, and `sure` says it is a country all the same. */
export function addBeen(given: BeenForm, places: Places, mine: Mine, today: string, sure = false): Done | Wrong {
  const list = myCountries(places, mine);
  const all = townsIn(places, mine);
  const lands = [...list.map((one) => one.country), ...all.map((one) => one.country)].filter(Boolean);
  let form = given;
  if (!tidy(form.country)) {
    const land = tidy(form.town) ? landOfTown(form.town, places) : '';
    if (!land) return { at: 'country', problem: 'Write the country.' };
    form = { ...form, country: land };
  }
  const words = fold(form.country);
  if (!sure && places.lands.length && !among(form.country, [...lands, ...places.lands]) && !ALSO.has(words) && !COUNTED.has(words)) {
    const land = landOfTown(form.country, places);
    if (land && !tidy(form.town)) form = { ...form, country: land, town: form.country };
    else if (land) return { at: 'country', problem: `${capital(form.country)} is a town in ${land}. Write the country here.` };
    else if (!tidy(form.town)) return { at: 'country', problem: `I don’t know a country called ${capital(form.country)}. If it’s a town, write its country here and the town below.`, sure: true };
  }
  const raw = landNamed(form.country, lands, places.lands);
  const country = said(mine, mineKey.part('land', raw, 'as')) ?? raw;
  const time = timeOf(form, today);
  if ('problem' in time) return time;
  const there = list.find((one) => one.country === country);
  if (!tidy(form.town)) {
    if (there && !time.on) return { at: 'country', problem: `${country} is on my list already. I can add a town.` };
    return { country, town: '', writes: there ? firstThere(country, time.on, places, mine) : [[mineKey.part('land', raw, 'add'), 'yes'], ...since('land', raw, time.on)] };
  }
  const here = all.filter((one) => one.country === country);
  const town = townOf(form.town, here.map(({ name }) => name)) ?? townOf(form.town, places.towns.filter((one) => places.countryOf(one) === raw)) ?? capital(form.town);
  const same = here.filter(({ name }) => name === town);
  if (same.some(({ off }) => !off)) {
    if (!time.on) return { at: 'town', problem: `${town} is on my list already.` };
    return { country, town, writes: same.flatMap(({ id }) => since('town', id, time.on)) };
  }
  if (same.length) return { country, town, writes: same.flatMap(({ id }): Writes => [[mineKey.part('town', id, 'off'), null], ...since('town', id, time.on)]) };
  const id = all.some((one) => one.id === town) ? twin(town, country) : town;
  return { country, town, writes: [[mineKey.part('town', id, 'add'), 'yes'], [mineKey.part('town', id, 'in'), raw], ...(id === town ? [] : ([[mineKey.part('town', id, 'as'), town]] as Writes)), ...since('town', id, time.on)] };
}
const since = (kind: 'town' | 'land', id: string, on: string): Writes => (on ? [[mineKey.part(kind, id, 'on'), on]] : []);
/** When I was first in a country, by my own word: it stands before what my photos say. "" goes back to them. */
const firstThere = (country: string, on: string, places: Places, mine: Mine): Writes => landsBehind(country, places, mine).map((raw) => [mineKey.part('land', raw, 'on'), on || null]);

function timeOf({ year, month }: Pick<BeenForm, 'year' | 'month'>, today: string): { on: string } | Wrong {
  if (!year.trim()) return month ? { at: 'year', problem: 'Write the year too, or leave the month out.' } : { on: '' };
  const on = noteDate(year, month, '');
  if (!on) return { at: 'year', problem: 'Write the year with four digits, or leave it empty.' };
  if (on < '1900') return { at: 'year', problem: 'That is before 1900. Check the year.' };
  if (on > today.slice(0, on.length)) return { at: 'year', problem: 'That time hasn’t come yet.' };
  return { on };
}

/** The year and the month I wrote down for a country, "" when it is my photos' word. */
export const saidFirst = (country: string, places: Places, mine: Mine): string => landsBehind(country, places, mine).map((raw) => said(mine, mineKey.part('land', raw, 'on'))).find(Boolean) ?? '';
export function changeFirst(country: string, form: Pick<BeenForm, 'year' | 'month'>, places: Places, mine: Mine, today: string): Done | Wrong {
  const time = timeOf(form, today);
  return 'problem' in time ? time : { country, town: '', writes: time.on === saidFirst(country, places, mine) ? [] : firstThere(country, time.on, places, mine) };
}

/** Another name or another country for a town. With the name of a town that is there already the two become one. */
export function changeTown(was: MyTown, form: Pick<BeenForm, 'town' | 'country'>, places: Places, mine: Mine): Done | Wrong {
  if (!tidy(form.town)) return { at: 'town', problem: 'Write the town.' };
  if (!tidy(form.country) && was.country) return { at: 'country', problem: 'Write the country.' };
  const all = townsIn(places, mine).filter(({ off }) => !off);
  const raw = tidy(form.country) ? landNamed(form.country, all.map((one) => one.country).filter(Boolean), places.lands) : '';
  const country = said(mine, mineKey.part('land', raw, 'as')) ?? raw;
  const typed = tidy(form.town);
  const town = typed === was.town ? was.town : (among(typed, all.filter((one) => one.country === country && one.name !== was.town).map(({ name }) => name)) ?? typed);
  const writes = was.ids.flatMap((id): Writes => [
    ...(town === was.town ? [] : ([[mineKey.part('town', id, 'as'), id === town ? null : town]] as Writes)),
    ...(country === was.country ? [] : ([[mineKey.part('town', id, 'in'), raw]] as Writes)),
  ]);
  return { country, town, writes };
}

/** Another name for a country: its towns go with it, also one I go to later. With the name of one that is there the two become one. */
export function changeLand(country: string, typed: string, places: Places, mine: Mine): Done | Wrong {
  if (!tidy(typed)) return { at: 'country', problem: 'Write the country.' };
  const others = myCountries(places, mine).map((one) => one.country).filter((one) => one && one !== country);
  const now = tidy(typed) === country ? country : landNamed(typed, others, places.lands);
  return { country: now, town: '', writes: now === country ? [] : landsBehind(country, places, mine).map((raw) => [mineKey.part('land', raw, 'as'), raw === now ? null : now]) };
}

/** The names I put together are towns of their own again. */
export const partTowns = ({ town, country, ids }: MyTown, mine: Mine): Writes =>
  ids.flatMap((id): Writes => (id !== twin(town, country) && said(mine, mineKey.part('town', id, 'as')) ? [[mineKey.part('town', id, 'as'), null]] : []));

/** What takes these words back to what they were before I changed them. */
export const before = (writes: Writes, mine: Mine): Writes => writes.map(([key]) => [key, said(mine, key)]);

// ---------- for My life so far and Ask ----------

/** The countries once I changed the list: the ones on it, so every number is the one I see there. */
export const landsOn = (life: BeenLife, mine: Mine): string[] => myCountries(placesOf(life, mine), mine).flatMap(({ country }) => (country ? [country] : []));

const WAS_I = /^\s*(?:have i (?:ever |already )?(?:been (?:to|in)|visited|seen)|was i (?:ever )?in|did i (?:ever )?(?:go to|visit|travel to)|(when) (?:was i|did i|have i been) (?:(first) )?(?:in|to|go to|visit|travel to))\s+(.+?)(?:\s+(?:before|already|yet|for the (first) time))?[\s?.!]*$/iu;
const WAS_I_RU = /^\s*(?:(когда)\s+)?(?:я\s+)?(?:(впервые|в первый раз)\s+)?(?:был|бывал|ездил|летал|посещал|посетил)а?(?:\s+ли)?(?:\s+я)?(?:\s+(впервые|в первый раз|уже|когда-нибудь|когда-либо))?\s+(?:(?:в|во|на)\s+)?(.+?)[\s?.!]*$/iu;
/** A name as it stands after "in" or "visited" in Russian: «Франция», «Франции», «Францию». */
const cases = (name: string): string[] => {
  const word = ru.placeRu(name);
  const inside = ru.placeIn(name)?.replace(/^(?:во?|на)\s/u, '');
  return [word, inside ?? '', word.replace(/ия$/u, 'ии'), word.replace(/ь$/u, 'и'), word.replace(/а$/u, 'е'), word.replace(/([бвгджзклмнпрстфхцчшщ])$/u, '$1е'), word.replace(/а$/u, 'у'), word.replace(/я$/u, 'ю')].filter(Boolean).map(fold);
};
const timeSaid = (on: string, russian: boolean): string => {
  const month = Number(on.slice(5, 7));
  if (russian) return month ? ru.inMonth(Number(on.slice(0, 4)) * 12 + month - 1) : `в ${on.slice(0, 4)} году`;
  return month ? `in ${MONTH_NAMES[month - 1]} ${on.slice(0, 4)}` : `in ${on.slice(0, 4)}`;
};

/** A question with the name my data has, in place of the one I gave a place on my list: "When was I in Polska?" is about Poland. As typed when
 * something else in my data goes by that name too. */
export function asMyData(question: string, life: BeenLife, mine: Mine): string {
  if (!listChanged(mine)) return question;
  const known = new Set([...life.trips.flatMap(({ places, countries }) => [...places, ...countries]), ...life.towns, ...life.homes.values()].map(fold));
  for (const town of [...known]) known.add(fold(life.countryOf(town) || town));
  let out = question;
  for (const { id, parts } of [...thingsOf(mine, 'land'), ...thingsOf(mine, 'town')]) {
    if (!parts.as || !known.has(fold(id)) || known.has(fold(parts.as))) continue;
    out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${parts.as.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')}(?![\\p{L}\\p{N}])`, 'giu'), () => id);
  }
  return out;
}
/** Every town on my list, those I lived in too. */
export const myTowns = (life: BeenLife, mine: Mine): string[] => [...new Set(myCountries(placesOf(life, mine), mine).flatMap(({ towns, homes }) => [...homes.map(({ place }) => place), ...towns]))];
/** The country I went to first, by my list, and when; not the one I lived in then. */
export function firstOnList(life: BeenLife, mine: Mine): { country: string; first: string } | null {
  const been = myCountries(placesOf(life, mine), mine).filter(({ country, first, homes }) => country && first && !homes.some(({ from }) => from.slice(0, first.length) <= first));
  return been.sort((a, b) => (a.first < b.first ? -1 : 1))[0] ?? null;
}

/** Whether the question may be one for saidBeen, before anything is worked out. */
export const asksBeen = (question: string): boolean => (ru.isCyrillic(question) ? WAS_I_RU : WAS_I).test(question);
/** "Have I been to France?", "When was I first in Lyon?" about a place only my own words have, or whose first time I wrote down. Null for
 * everything else: my photos and trips say more. */
export function saidBeen(question: string, life: BeenLife, mine: Mine): string | null {
  if (!listChanged(mine)) return null;
  const russian = ru.isCyrillic(question);
  const asked = russian ? WAS_I_RU.exec(question) : WAS_I.exec(question);
  if (!asked) return null;
  const words = fold(russian ? asked[4] : asked[3]);
  const [when, first] = russian ? [asked[1], asked[2] ?? (/^(?:впервые|в первый раз)$/iu.test(asked[3] ?? '') ? asked[3] : '')] : [asked[1], asked[2] ?? asked[4]];
  const is = (name: string) => fold(name) === words || fold(ALSO.get(words) ?? '') === fold(name) || (russian && cases(name).includes(words));
  const places = placesOf(life, mine);
  const list = myCountries(places, mine);
  const all = townsIn(places, mine).filter(({ off }) => !off);
  const land = list.find(({ country }) => country && is(country));
  const town = land ? undefined : all.find(({ name }) => is(name));
  if (!land && !town) return null;
  const behind = all.filter((one) => (land ? one.country === land.country : one.name === town?.name && one.country === town.country));
  const on = land ? saidFirst(land.country, places, mine) || behind.map((one) => one.on).filter(Boolean).reduce(sooner, '') : behind.map((one) => one.on).filter(Boolean).reduce(sooner, '');
  if (behind.some(({ known }) => known) && !(first && on)) return null;
  const name = land?.country ?? (town as Town).name;
  const time = on && !inCare(mine, on) ? timeSaid(on, russian) : '';
  if (russian) {
    const here = `${ru.placeRu(name)} есть в моём списке${land ? ' стран' : ''}`;
    if (time) return `${when ? '' : 'Да. '}${here}, первый раз ${time}.`;
    return when ? `${here}, но без даты.` : `Да, ${here}.`;
  }
  if (time) return `${when ? '' : 'Yes. '}I was first in ${name} ${time}, by my own list.`;
  return when ? `${name} is on my list, but I didn't write down when I was there.` : `Yes, ${name} is on my list.`;
}
