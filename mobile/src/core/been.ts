// My list of countries and towns, put right by me: a town or a country I take off, one I add, another name for a town ("New York
// City" is New York), another country for it. Only this list changes, and the number of countries on My life so far and in Ask. My
// photos and trips keep the places they have, and whatever I take off can be put back.
//
// Phone only, so there is no Python twin.

import { noteDate } from './dates.ts';
import { homeRuns, oneName, type Life } from './life.ts';
import { mineKey, said, saidUnder, thingsOf, type Mine } from './mine.ts';
import { countriesBeen, sooner, type Country, type Run } from './story.ts';
import * as ru from './words.ts';

export type Writes = [key: string, words: string | null][];
type Places = Pick<Life, 'towns' | 'countryOf'> & { trips: Pick<Life['trips'][number], 'start' | 'places'>[] };

/** What I said about the list. */
type Said = { towns: Map<string, Record<string, string>>; lands: Map<string, Record<string, string>> };
const saidOn = (mine: Mine): Said => ({ towns: new Map(thingsOf(mine, 'town').map(({ id, parts }) => [id, parts])), lands: new Map(thingsOf(mine, 'land').map(({ id, parts }) => [id, parts])) });
/** Whether I changed anything on the list. */
export const listChanged = (mine: Mine): boolean => saidUnder(mine, 'town:').length > 0 || saidUnder(mine, 'land:').length > 0;

/** The list as it is with what I said: what is off is left out, and a town goes by the name I gave it. */
export function myCountries(life: Places, runs: Run[], mine: Mine): Country[] {
  if (!listChanged(mine)) return countriesBeen(life, runs, life.countryOf);
  const { towns, lands } = saidOn(mine);
  const named = (town: string) => towns.get(town)?.as ?? town;
  const landOf = (town: string) => towns.get(town)?.in ?? (life.countryOf(town) || life.countryOf(named(town)) || '');
  const on = (town: string) => !towns.get(town)?.off && !lands.get(landOf(town))?.off;
  // a name has one country here: the one I said, before the one the town list knows
  const country = new Map<string, string>();
  const put = (town: string) => {
    const name = named(town);
    if (!country.has(name) || towns.get(town)?.in) country.set(name, landOf(town));
    return name;
  };
  const added = [...towns].filter(([town, parts]) => parts.add && on(town)).map(([town]) => town);
  const trips = life.trips.map((trip) => ({ ...trip, places: [...new Set(trip.places.filter(on).map(put))] })).filter(({ places }) => places.length);
  const homes = runs.filter(({ place }) => on(place)).map((run) => ({ ...run, place: put(run.place) }));
  const seen = [...new Set([...life.towns, ...added].filter(on).map(put))];
  const first = new Map<string, string>();
  for (const [town, parts] of towns) if (parts.add && parts.on && on(town)) first.set(named(town), sooner(first.get(named(town)) ?? '', parts.on));
  const mineToo = new Map([...lands].filter(([, parts]) => parts.add && !parts.off).map(([land, parts]) => [land, parts.on ?? '']));
  return countriesBeen({ trips, towns: seen }, homes, (name) => country.get(name) ?? life.countryOf(name), { towns: first, lands: mineToo });
}

/** A town on the page of its country: `names`, what my photos, trips and homes call it, more than one when I put them together. */
export type MyTown = { town: string; names: string[] };
/** The towns of a country with the names behind each. */
export function townsOf(country: Country, life: Places, runs: Run[], mine: Mine): MyTown[] {
  const { towns } = saidOn(mine);
  const all = new Set([...life.towns, ...life.trips.flatMap(({ places }) => places), ...runs.map(({ place }) => place), ...[...towns].filter(([, parts]) => parts.add).map(([town]) => town)]);
  const behind = new Map<string, string[]>();
  for (const name of all) {
    const parts = towns.get(name);
    if (parts?.off) continue;
    const town = parts?.as ?? name;
    behind.set(town, [...(behind.get(town) ?? []), name]);
  }
  return country.towns.map((town) => ({ town, names: behind.get(town) ?? [town] }));
}

/** What I took off: towns with their country, and countries. */
export function offTheList(life: Pick<Life, 'countryOf'>, mine: Mine): { towns: { town: string; country: string }[]; lands: string[] } {
  const { towns, lands } = saidOn(mine);
  return {
    towns: [...towns].filter(([, parts]) => parts.off).map(([town, parts]) => ({ town, country: parts.in ?? life.countryOf(town) })),
    lands: [...lands].filter(([, parts]) => parts.off).map(([land]) => land),
  };
}

// ---------- what I change ----------

export const takeTownOff = (names: string[], off: boolean): Writes => names.map((name) => [mineKey.part('town', name, 'off'), off ? 'yes' : null]);
export const takeLandOff = (land: string, off: boolean): Writes => [[mineKey.part('land', land, 'off'), off ? 'yes' : null]];

const tidy = (words: string) => words.replace(/\s+/gu, ' ').trim();
const plain = (words: string) => tidy(words).normalize('NFC').toLowerCase();
/** A name as I typed it, with a capital, or as the list has it already: "france", «Франция» and "France" are one. */
function asKnown(typed: string, known: readonly string[]): string {
  const words = oneName(tidy(typed));
  const had = known.find((name) => plain(name) === plain(words) || plain(ru.placeRu(name)) === plain(words));
  return had ?? words.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
}

/** A country or a town as I type it: a town and the time may stay empty. */
export type BeenForm = { country: string; town: string; year: string; month: string };
export type Wrong = { at: keyof BeenForm; problem: string };

/** What to write down for a country or a town I add, or what is wrong with it. `list` is the list as it shows now. */
export function addBeen(form: BeenForm, list: Country[], life: Pick<Life, 'countryOf'>, mine: Mine, today: string): { writes: Writes; country: string } | Wrong {
  const off = offTheList(life, mine);
  if (!tidy(form.country)) return { at: 'country', problem: 'Write the country.' };
  const country = asKnown(form.country, [...list.map((one) => one.country), ...off.lands, ...off.towns.map((one) => one.country)].filter(Boolean));
  const when = timeOf(form, today);
  if ('problem' in when) return when;
  const land: Writes = [[mineKey.part('land', country, 'off'), null]];
  if (!tidy(form.town)) {
    if (list.some((one) => one.country === country) && !when.on) return { at: 'country', problem: `${country} is on my list already. I can add a town.` };
    return { country, writes: [...land, [mineKey.part('land', country, 'add'), 'yes'], ...(when.on ? [[mineKey.part('land', country, 'on'), when.on] as [string, string]] : [])] };
  }
  const town = asKnown(form.town, [...list.filter((one) => one.country === country).flatMap(({ towns }) => towns), ...off.towns.map((one) => one.town)]);
  const there = list.find(({ towns }) => towns.includes(town));
  if (there && there.country !== country) return { at: 'town', problem: `${town} is on my list already, in ${there.country || 'Other places'}.` };
  if (there && !when.on) return { at: 'town', problem: `${town} is on my list already.` };
  return { country, writes: [...land, [mineKey.part('town', town, 'off'), null], [mineKey.part('town', town, 'add'), 'yes'], [mineKey.part('town', town, 'in'), country], ...(when.on ? [[mineKey.part('town', town, 'on'), when.on] as [string, string]] : [])] };
}

function timeOf({ year, month }: BeenForm, today: string): { on: string } | Wrong {
  if (!year.trim()) return month ? { at: 'year', problem: 'Write the year too, or leave the month out.' } : { on: '' };
  const on = noteDate(year, month, '');
  if (!on) return { at: 'year', problem: 'Write the year with four digits, or leave it empty.' };
  if (on < '1900') return { at: 'year', problem: 'That is before 1900. Check the year.' };
  if (on > today.slice(0, on.length)) return { at: 'year', problem: 'That time hasn’t come yet.' };
  return { on };
}

/** Another name or another country for a town. With the name of a town that is there already the two become one. */
export function changeTown({ town: was, names }: MyTown, form: Pick<BeenForm, 'town' | 'country'>, list: Country[]): { writes: Writes; country: string } | Wrong {
  if (!tidy(form.town)) return { at: 'town', problem: 'Write the town.' };
  if (!tidy(form.country)) return { at: 'country', problem: 'Write the country.' };
  const country = asKnown(form.country, list.map((one) => one.country).filter(Boolean));
  const town = asKnown(form.town, [...names, ...(list.find((one) => one.country === country)?.towns ?? [])]);
  const there = town === was ? null : list.find((one) => one.country !== country && one.towns.includes(town));
  if (there) return { at: 'town', problem: `${town} is on my list already, in ${there.country || 'Other places'}.` };
  return {
    country,
    writes: names.flatMap((name): Writes => [
      [mineKey.part('town', name, 'as'), name === town ? null : town],
      [mineKey.part('town', name, 'in'), country],
    ]),
  };
}

/** Another name for a country: its towns go with it. With the name of one that is there already the two become one. */
export function changeLand(country: Country, towns: MyTown[], typed: string, list: Country[], mine: Mine): { writes: Writes; country: string } | Wrong {
  if (!tidy(typed)) return { at: 'country', problem: 'Write the country.' };
  const now = asKnown(typed, list.map((one) => one.country).filter(Boolean));
  if (now === country.country) return { country: now, writes: [] };
  const parts = saidOn(mine).lands.get(country.country);
  const moved = (part: string): Writes => (parts?.[part] ? [[mineKey.part('land', country.country, part), null], [mineKey.part('land', now, part), parts[part]]] : []);
  return {
    country: now,
    writes: [[mineKey.part('land', now, 'off'), null], ...moved('add'), ...moved('on'), ...towns.flatMap(({ names }) => names.map((name): Writes[number] => [mineKey.part('town', name, 'in'), now]))],
  };
}

/** Two names I put together are two towns again. */
export const partTowns = ({ town, names }: MyTown): Writes => names.filter((name) => name !== town).map((name) => [mineKey.part('town', name, 'as'), null]);

/** What takes these words back to what they were before I changed them. */
export const before = (writes: Writes, mine: Mine): Writes => writes.map(([key]) => [key, said(mine, key)]);

/** The countries for My life so far and Ask once I changed the list: the ones on it, so every number is the one I see there. */
export const landsOn = (life: Places & Pick<Life, 'homes'>, mine: Mine): string[] =>
  myCountries(life, homeRuns(life.homes), mine).flatMap(({ country }) => (country ? [country] : []));
