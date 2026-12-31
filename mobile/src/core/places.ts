// Where you've been: photo locations named as towns, grouped into visits, and visits away from home into trips.
// A line-by-line port of toolkit/selfkeeper/places.py. tests/places.test.ts checks it against the Python output.
//
// Towns come from GeoNames (geonames.org, CC BY 4.0): every place with more than 15,000 people (assets/towns.tsv.gz,
// the same file as toolkit/selfkeeper/cities.tsv.gz). A location takes the name of the town that best explains it: a
// big city 15 km away beats a small suburb 3 km away, but a real town of its own isn't swallowed by a city 30 km off.

import { addDays, dayNumber } from './dates.ts';
import { placeRu, townAmong, townSpellings } from './words.ts';

export const GAP_DAYS = 4; // more days than this between two days in one town starts a new visit
export const SEARCH_KM = 60; // towns farther than this don't name a location ("near ..." up to NEAR_KM)
export const NEAR_KM = 150;
export const HOME_KM = 30; // towns this close to home count as home: a day in the next town isn't a trip

export type Town = { name: string; lat: number; lon: number; country: string; people: number };
export type Found = { name: string; country: string; km: number };
/** What tells two towns of one name apart: where they are. */
const spot = (town: Town) => `${town.lat},${town.lon}`;

/** town → day → photos taken there that day */
export type DaysByPlace = Map<string, Map<string, number>>;
export type Visit = { place: string; start: string; end: string; photos: number; days: number };
export type Trip = {
  start: string;
  end: string;
  visits: Visit[];
  places: string[];
  countries: string[];
  photos: number;
  days: number;
  note: string;
};
/** Where someone says they lived: a town, from, until ("" = still there). Dates as 2019, 2019-05 or 2019-05-01. */
export type ToldHome = { place: string; from: string; until: string };

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const p1 = lat1 * rad;
  const p2 = lat2 * rad;
  const a = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, a)));
}

/** Python's f"{x:.1f}": like toFixed(1), but an exact tie (x.25, x.75) rounds to even. */
export function fixed1(x: number): string {
  const quarters = x * 4;
  if (Number.isInteger(quarters) && Math.abs(quarters) % 2 === 1) {
    let tenths = Math.floor(Math.abs(x) * 10);
    if (tenths % 2 === 1) tenths += 1;
    return `${x < 0 ? '-' : ''}${(tenths / 10).toFixed(1)}`;
  }
  return x.toFixed(1);
}

export class Towns {
  readonly list: Town[] = [];
  private grid = new Map<string, number[]>();

  /** The town list as GeoNames lines: name, lat, lon, country, people (tab-separated, biggest first). */
  constructor(tsv: string) {
    for (const line of tsv.split('\n')) {
      if (!line) continue;
      const [name, lat, lon, country, people] = line.replace(/\r$/, '').split('\t');
      const town = { name, lat: Number(lat), lon: Number(lon), country, people: Number(people) };
      const key = `${Math.floor(town.lat)},${Math.floor(town.lon)}`;
      const cell = this.grid.get(key);
      if (cell) cell.push(this.list.length);
      else this.grid.set(key, [this.list.length]);
      this.list.push(town);
    }
  }

  /** The town that best explains a location, or null if no town is within NEAR_KM. */
  townAt(lat: number, lon: number): Found | null {
    if (!this.list.length) return null;
    const reach = Math.abs(lat) < 60 ? 2 : 4; // degrees of longitude shrink toward the poles
    let best: { pull: number; found: Found } | null = null;
    let nearest: Found | null = null;
    const rows = NEAR_KM > 111 ? [-1, 0, 1, 2] : [-1, 0, 1];
    for (const dlat of rows) {
      for (let dlon = -reach; dlon <= reach; dlon++) {
        const cell = this.grid.get(`${Math.floor(lat) + dlat},${Math.floor(lon) + dlon}`);
        if (!cell) continue;
        for (const index of cell) {
          const town = this.list[index];
          const km = distanceKm(lat, lon, town.lat, town.lon);
          if (nearest === null || km < nearest.km) nearest = { name: town.name, country: town.country, km };
          if (km <= SEARCH_KM) {
            const pull = town.people / (km + 2) ** 2; // big and close
            if (best === null || pull > best.pull) best = { pull, found: { name: town.name, country: town.country, km } };
          }
        }
      }
    }
    if (best) return best.found;
    if (nearest && nearest.km <= NEAR_KM) return nearest;
    return null;
  }

  /** What the page calls a location: "Lisbon", "near Évora", or coordinates far from any town. */
  placeLabel(lat: number, lon: number): string {
    const found = this.townAt(lat, lon);
    if (found === null) return `${fixed1(lat)}°, ${fixed1(lon)}°`;
    return found.km <= SEARCH_KM ? found.name : `near ${found.name}`;
  }

  /** selfkeeper.py's place_name: null when there is no location (0, 0 means none). */
  placeName(lat: number | null | undefined, lon: number | null | undefined): string | null {
    if (lat == null || lon == null || (Math.abs(lat) < 0.01 && Math.abs(lon) < 0.01)) return null;
    return this.placeLabel(lat, lon);
  }

  private lands: string[] | null = null;

  /** Every country the list has, each once. */
  allLands(): readonly string[] {
    this.lands ??= [...new Set(this.list.map(({ country }) => country.trim()))].filter(Boolean).sort();
    return this.lands;
  }

  private names: Map<string, Town[]> | null = null;

  /** The towns that have a name, the biggest first: Valencia is one in Venezuela and one in Spain. */
  named(place: string): readonly Town[] {
    if (!this.names) {
      this.names = new Map();
      for (const town of this.list) {
        const same = this.names.get(town.name);
        if (same) same.push(town);
        else this.names.set(town.name, [town]);
      }
    }
    return this.names.get(place) ?? [];
  }

  /** Which of the towns of one name a location is in, as its `spot`. "" when there is only one of that name. */
  spotOf(place: string | null, lat: number | null | undefined, lon: number | null | undefined): string {
    const all = place ? this.named(place) : [];
    if (all.length < 2 || lat == null || lon == null) return '';
    let [best, km] = [all[0], Infinity];
    for (const town of all) {
      const far = distanceKm(lat, lon, town.lat, town.lon);
      if (far < km) [best, km] = [town, far];
    }
    return spot(best);
  }
  /** The town of that name at a spot. */
  atSpot(place: string, at: string): Town | undefined {
    return this.named(place).find((town) => spot(town) === at);
  }

  /** The country of a town by its name alone: that of the biggest one. */
  countryOf(place: string): string {
    return this.named(place)[0]?.country ?? '';
  }

  private found = new Map<string, [number, number] | null>();

  /** Where a town is: by its name, the biggest town of that name (in the country, when I know it), or else the first town
   * whose name starts with it ("New York" → New York City), or by another name of it ("Cologne" → Köln). Null for a name
   * the list doesn't know. */
  where(place: string, country = ''): [number, number] | null {
    const same = this.named(place);
    const one = (country && same.find((town) => town.country === country)) || same[0];
    if (one) return [one.lat, one.lon];
    if (!this.found.has(place)) {
      const town = this.list.find((t) => t.name.startsWith(`${place} `)) ?? townSpellings(place).flatMap((name) => this.named(name))[0];
      this.found.set(place, town ? [town.lat, town.lon] : null);
    }
    return this.found.get(place) ?? null;
  }
}

/** Home, or a town within HOME_KM of it: Brooklyn when home is New York, the next town over. */
export function nearHome(place: string, home: string | undefined, towns: { where?(place: string): [number, number] | null }): boolean {
  if (home === undefined || place === home) return place === home;
  const a = towns.where?.(home);
  const b = towns.where?.(place);
  return !!a && !!b && distanceKm(a[0], a[1], b[0], b[1]) <= HOME_KM;
}

/** Only real towns count toward visits and trips, not "near ..." or coordinates. */
export function isTown(place: string): boolean {
  return !place.startsWith('near ') && !place.includes('°');
}

function days(start: string, end: string): number {
  return dayNumber(end) - dayNumber(start) + 1;
}

/** One place's days, split where more than GAP_DAYS pass, or where every day in between was spent only somewhere else. */
export function visits(daysByPlace: DaysByPlace): Visit[] {
  const placesOn = new Map<string, Set<string>>();
  for (const [place, byDay] of daysByPlace) {
    for (const day of byDay.keys()) {
      const there = placesOn.get(day);
      if (there) there.add(place);
      else placesOn.set(day, new Set([place]));
    }
  }
  const awayBetween = (place: string, first: string, last: string): boolean => {
    for (let day = addDays(first, 1); day < last; day = addDays(day, 1)) {
      const there = placesOn.get(day);
      if (there && there.size && !there.has(place)) return true;
    }
    return false;
  };

  const result: Visit[] = [];
  for (const [place, byDay] of daysByPlace) {
    const ordered = [...byDay.keys()].sort();
    let start = ordered[0];
    let previous = ordered[0];
    let photos = 0;
    for (const day of [...ordered, null]) {
      if (day !== null && day === start) {
        photos += byDay.get(day) as number;
        continue;
      }
      if (day !== null && dayNumber(day) - dayNumber(previous) <= GAP_DAYS && !awayBetween(place, previous, day)) {
        photos += byDay.get(day) as number;
        previous = day;
        continue;
      }
      result.push({ place, start, end: previous, photos, days: days(start, previous) });
      if (day !== null) {
        start = previous = day;
        photos = byDay.get(day) as number;
      }
    }
  }
  return result.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
}

function bump(counter: Map<string, number>, key: string, by: number): void {
  counter.set(key, (counter.get(key) ?? 0) + by);
}

// Home, month by month: each month a town earns HOME_MAIN if most of that month's photo days were there, HOME_SEEN if
// some were, and every move costs MOVE. So another town becomes home after about three months as the main one (two at
// the start or end of your photos), and a trip stays a trip even when it runs over into a second month.
export const HOME_MAIN = 7;
export const HOME_SEEN = 5;
export const MOVE = 9;
// The photos show a home only when they were in one town in three months, or in two with ten days there: a few holidays, and
// nothing else with a place, are no home.
const HOME_MONTHS = 3;
const HOME_DAYS = 10;

/** Homes I said, each by the name my photos have for the town: "Питер" and "St Petersburg" are Saint Petersburg, "Cologne" is Köln.
 * The beginning of its name stays as I wrote it: New York, for New York City. */
export function saidTowns(told: ToldHome[], daysByPlace: DaysByPlace): ToldHome[] {
  return told.map((home) => {
    const place = townAmong(home.place, daysByPlace.keys());
    return !place || place.startsWith(`${home.place} `) ? home : { ...home, place };
  });
}

/** Every month from first to last ("1982-01" to "1982-03"), both included. */
export function monthsBetween(first: string, last: string): string[] {
  let year = Number(first.slice(0, 4));
  let month = Number(first.slice(5, 7));
  const out: string[] = [];
  const name = () => `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
  while (name() <= last) {
    out.push(name());
    if (month === 12) [year, month] = [year + 1, 1];
    else month++;
  }
  return out;
}

/** month → home town. What you said wins, for every month of the time you gave, with photos or without: a childhood
 * home has no photos with a place, and is home all the same. A home with no end runs to the last month there is
 * anything from (`through`, or the last month with photos). Otherwise home is the town your photos keep coming back
 * to, month after month: the run of homes that earns the most (see HOME_MAIN), found by trying every town in every month.
 * `never` are towns I said were never my home: they aren't guessed (phone only), and another town takes their time only when it was
 * home on both sides of it, or my photos keep coming back to it then too. Two holidays in Lisbon don't make it my home for the eight years
 * I said weren't in Berlin: where I lived then isn't known until I say it. */
export function homes(daysByPlace: DaysByPlace, told: ToldHome[] = [], through = '', never: readonly string[] = []): Map<string, string> {
  const found = guessHomes(daysByPlace, told, through, never);
  if (!never.length) return found;
  const plain = [...guessHomes(daysByPlace, told, through)];
  for (let i = 0; i < plain.length; i++) {
    if (!never.includes(plain[i][1])) continue;
    let end = i;
    while (end + 1 < plain.length && never.includes(plain[end + 1][1])) end++;
    const months = plain.slice(i, end + 1).map(([month]) => month);
    const beside = [plain[i - 1]?.[1], plain[end + 1]?.[1]];
    for (const town of new Set(months.map((month) => found.get(month)))) {
      if (!town || (beside[0] === town && beside[1] === town)) continue;
      const seen = new Set([...(daysByPlace.get(town)?.keys() ?? [])].map((day) => day.slice(0, 7)));
      if (months.filter((month) => seen.has(month)).length < Math.max(HOME_MONTHS, months.length / 3)) for (const month of months) if (found.get(month) === town) found.delete(month);
    }
    i = end;
  }
  return found;
}
function guessHomes(daysByPlace: DaysByPlace, told: ToldHome[], through: string, never: readonly string[] = []): Map<string, string> {
  const perMonth = new Map<string, Map<string, number>>();
  for (const [place, byDay] of daysByPlace) {
    for (const day of byDay.keys()) {
      const month = day.slice(0, 7);
      let counter = perMonth.get(month);
      if (!counter) perMonth.set(month, (counter = new Map()));
      bump(counter, place, 1);
    }
  }
  const months = [...perMonth.keys()].sort();
  const monthsIn = new Map<string, number>();
  const daysIn = new Map<string, number>();
  for (const month of months) {
    for (const [place, n] of perMonth.get(month) as Map<string, number>) {
      bump(monthsIn, place, 1);
      bump(daysIn, place, n);
    }
  }
  // the towns in more months first, then more days, so a tie goes to the more familiar town
  const towns = [...monthsIn.keys()].filter((town) => !never.includes(town)).sort(
    (a, b) => (monthsIn.get(b) as number) - (monthsIn.get(a) as number) || (daysIn.get(b) as number) - (daysIn.get(a) as number),
  );
  const lived = towns.some((town) => (monthsIn.get(town) as number) >= HOME_MONTHS || ((monthsIn.get(town) as number) === 2 && (daysIn.get(town) as number) >= HOME_DAYS));
  let score: number[] = towns.map(() => 0); // the most a run of homes can earn, ending with each town
  const stayed: boolean[][] = []; // month → town → whether that best run had the same home the month before
  const before: number[] = []; // month → the best town the month before, where a move comes from
  for (const month of months) {
    const seen = perMonth.get(month) as Map<string, number>;
    const most = Math.max(...seen.values());
    let best = 0;
    for (let t = 1; t < towns.length; t++) if (score[t] > score[best]) best = t;
    const keep = score.map((total) => total >= score[best] - MOVE);
    score = towns.map((town, t) => {
      const n = seen.get(town) ?? 0;
      return (n === 0 ? 0 : n === most ? HOME_MAIN : HOME_SEEN) + (keep[t] ? score[t] : score[best] - MOVE);
    });
    stayed.push(keep);
    before.push(best);
  }
  const home: string[] = [];
  let t = 0;
  for (let u = 1; u < towns.length; u++) if (score[u] > score[t]) t = u;
  for (let i = months.length - 1; i >= 0; i--) {
    home[i] = towns[t];
    if (!stayed[i][t]) t = before[i];
  }
  const result = new Map<string, string>(lived ? months.map((month, i) => [month, home[i]]) : []);
  const newest = [through.slice(0, 7), months[months.length - 1] ?? ''].sort().pop() as string;
  const mine = new Set<string>();
  for (const { place, from, until } of told) {
    const first = from.length >= 7 ? from.slice(0, 7) : `${from}-01`;
    const last = until.length >= 7 ? until.slice(0, 7) : until ? `${until}-12` : newest > first ? newest : first;
    if (!/^\d{4}-\d{2}$/.test(first)) continue;
    for (const month of monthsBetween(first, last)) {
      result.set(month, place);
      mine.add(month);
    }
  }
  // months with no photos between two in one town were spent there; when a home I said takes the town on one side of them, the rest
  // of its time stays
  for (let i = 1; lived && i < months.length; i++) {
    if (home[i] !== home[i - 1] || mine.has(months[i]) === mine.has(months[i - 1])) continue;
    for (const month of monthsBetween(months[i - 1], months[i])) if (!result.has(month)) result.set(month, home[i]);
  }
  return new Map([...result.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

/** The places of one trip, in the order I came to them, and after them those I only passed through, like an airport on the way: one day,
 * a photo or three, in a country where I stopped nowhere else, or far from every place I stayed at. A trip is named after its first places,
 * and Doha isn't where I went. */
const PASSED = 3; // photos
const FAR_KM = 500; // from the places I stayed at: a photo from the plane, or a town on the road
export function placesOf(journey: Visit[], countryOf: (place: string) => string, where: (place: string) => [number, number] | null = () => null): string[] {
  const places = [...new Set(journey.map((visit) => visit.place))];
  const brief = new Set(places.filter((place) => journey.every((visit) => visit.place !== place || (visit.start === visit.end && visit.photos <= PASSED))));
  const passed = (place: string) => {
    const country = countryOf(place);
    if (!brief.has(place) || !country) return false;
    if (places.every((other) => other === place || countryOf(other) !== country)) return true;
    const [at, long] = [where(place), places.filter((other) => !brief.has(other)).map(where)];
    return !!at && long.length > 0 && long.every((one) => !!one && distanceKm(at[0], at[1], one[0], one[1]) > FAR_KM);
  };
  const stayed = places.filter((place) => !passed(place));
  // only when the rest is more than that
  return stayed.some((place) => !brief.has(place)) ? [...stayed, ...places.filter(passed)] : places;
}

/** Words a note about a trip has, when it doesn't name the place (places.py: OF_A_TRIP). */
const OF_A_TRIP = new RegExp(
  '(?<![\\p{L}\\p{N}_])(?:trips?|travel[\\p{L}\\p{N}_]*|vacation|holidays?|journey|abroad|flights?|flew|fly(?:ing)?|airport|trains?|road|hotel|hostel|airbnb' +
    '|beach|sea|ocean|islands?|mountains?|hik(?:e|ed|ing)|camping|cruise|tour|festival|conference|wedding|honeymoon|visit[\\p{L}\\p{N}_]*' +
    '|weekend|weeks?|days|city|town|home again|поездк[\\p{L}\\p{N}_]*|путешеств[\\p{L}\\p{N}_]*|отпуск[\\p{L}\\p{N}_]*|каникул[\\p{L}\\p{N}_]*|поезд[\\p{L}\\p{N}_]*|самол[\\p{L}\\p{N}_]*|отел[\\p{L}\\p{N}_]*|гостиниц[\\p{L}\\p{N}_]*' +
    '|пляж[\\p{L}\\p{N}_]*|мор[еяю]|остров[\\p{L}\\p{N}_]*|гор[аыу]|горах|поход[\\p{L}\\p{N}_]*|выходны[\\p{L}\\p{N}_]*|недел[\\p{L}\\p{N}_]*|город[\\p{L}\\p{N}_]*|свадьб[\\p{L}\\p{N}_]*|съездил[\\p{L}\\p{N}_]*|прилетел[\\p{L}\\p{N}_]*|приехал[\\p{L}\\p{N}_]*)(?![\\p{L}\\p{N}_])',
  'iu',
);
/** A note about something hard describes the trip too: then nothing brings that trip up by itself (places.py: GRAVE). */
const GRAVE = new RegExp(
  '(?<![\\p{L}\\p{N}_])(?:died|dead|death|dying|passed away|funeral|cemetery|grave|lost (?:my|our|the|him|her)|miscarr[\\p{L}\\p{N}_]*|hospital|surgery|operation|diagnos[\\p{L}\\p{N}_]*|cancer|accident|crash' +
    '|broke up|break ?up|divorc[\\p{L}\\p{N}_]*|left me|fired|laid off|attack[\\p{L}\\p{N}_]*|assault[\\p{L}\\p{N}_]*|suicid[\\p{L}\\p{N}_]*|умер[\\p{L}\\p{N}_]*|умира[\\p{L}\\p{N}_]*|смерт[\\p{L}\\p{N}_]*|не стало|похорон[\\p{L}\\p{N}_]*' +
    '|кладбищ[\\p{L}\\p{N}_]*|потерял[\\p{L}\\p{N}_]*|выкидыш[\\p{L}\\p{N}_]*|больниц[\\p{L}\\p{N}_]*|операци[\\p{L}\\p{N}_]*|диагноз[\\p{L}\\p{N}_]*|онколог[\\p{L}\\p{N}_]*|авари[\\p{L}\\p{N}_]*|расстал[\\p{L}\\p{N}_]*' +
    '|разв(?:од[\\p{L}\\p{N}_]*|ел[\\p{L}\\p{N}_]*)|ушел от|ушёл от|уволили|суицид[\\p{L}\\p{N}_]*)(?![\\p{L}\\p{N}_])',
  'iu',
);
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Whether a note of those days is about the trip: it names one of its places or countries, in English or Russian, or has a word like trip
 * or beach (places.py: of_the_trip). "I finished my long to-do list" names no trip. One about something hard always counts. */
export function ofTheTrip(text: string, names: string[]): boolean {
  if (OF_A_TRIP.test(text) || GRAVE.test(text)) return true;
  const said = plain(text);
  return names.some((name) => {
    const russian = plain(placeRu(name));
    return [plain(name), russian.length > 4 && /[аеиоуыьюя]$/u.test(russian) ? russian.slice(0, -1) : russian].some((one) => {
      for (let at = one.length > 2 ? said.indexOf(one) : -1; at !== -1; at = said.indexOf(one, at + 1)) if (at === 0 || !/[\p{L}\p{N}_]/u.test(said[at - 1])) return true;
      return false;
    });
  });
}

type Told = [from: string, until: string, note: string];
const daysOf = (told: Told) => days(told[0], told[1]);

/** The trip I told and named that a visit is part of: at least half of it lies in those days. Of two, the one with more of it, then the longer. */
function namedTrip(visit: Visit, named: Told[]): Told | null {
  const inside = (told: Told) => dayNumber(visit.end < told[1] ? visit.end : told[1]) - dayNumber(visit.start > told[0] ? visit.start : told[0]) + 1;
  const its = named.filter((told) => inside(told) * 2 >= visit.days);
  return its.length ? its.reduce((best, told) => (inside(told) - inside(best) || daysOf(told) - daysOf(best)) > 0 ? told : best) : null;
}

/** Two trips I named that follow each other in one town look like one visit: it is parted where the second begins. */
function parted(visit: Visit, byDay: Map<string, number>, named: Told[]): Visit[] {
  const here = named.filter(([start, end]) => start <= visit.end && end >= visit.start);
  const starts = here.map(([start]) => start).filter((start) => start > visit.start && here.some(([, end]) => end < start) && !here.some((one) => one[0] < start && one[1] >= start));
  if (!starts.length) return [visit];
  const parts = new Map<number, [string, number][]>();
  for (const one of [...byDay].filter(([day]) => visit.start <= day && day <= visit.end).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const at = starts.filter((start) => start <= one[0]).length;
    parts.set(at, [...(parts.get(at) ?? []), one]);
  }
  return [...parts.values()].map((all) => {
    const [start, end] = [all[0][0], all[all.length - 1][0]];
    return { place: visit.place, start, end, photos: all.reduce((sum, [, n]) => sum + n, 0), days: days(start, end) };
  });
}

/** Visits away from home, joined into trips when one starts within GAP_DAYS of the last one's end.
 * notes: [day, text] of your own, sorted; the first one inside a trip that is about it describes it.
 * toldTrips: [from, until, note] from my_trips.csv: visits within those days are one trip, however long the gaps
 * between them, and the note, if there is one, describes it. A trip with a note is never joined to the one before or after it. */
export function trips(
  daysByPlace: DaysByPlace,
  towns: { countryOf(place: string): string; where?(place: string): [number, number] | null },
  told: ToldHome[] = [],
  notes: [string, string][] = [],
  toldTrips: [string, string, string][] = [],
  never: readonly string[] = [],
): Trip[] {
  const home = homes(daysByPlace, told, '', never);
  // the time in a town I said wasn't my home is no trip while it isn't known where I lived then: a trip is time away from somewhere
  if (never.length) for (const [month, town] of guessHomes(daysByPlace, told, '')) if (!home.has(month)) home.set(month, town);
  // where a village I said lies isn't known: the town my photos show then is next to it, or all of life there would be trips
  const guess = told.some(({ place }) => !daysByPlace.has(place) && !towns.where?.(place)) ? homes(daysByPlace, [], '', never) : home;
  const named = toldTrips.filter(([, , text]) => text);
  const all = named.length > 1 ? visits(daysByPlace).flatMap((visit) => parted(visit, daysByPlace.get(visit.place) as Map<string, number>, named)).sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0)) : visits(daysByPlace);
  const away = all.filter((visit) => {
    const [month, at] = [visit.start.slice(0, 7), home.get(visit.start.slice(0, 7))];
    return !nearHome(visit.place, at !== undefined && !daysByPlace.has(at) && !towns.where?.(at) ? guess.get(month) : at, towns);
  });
  const journeys: { start: string; end: string; visits: Visit[]; own: Told | null }[] = [];
  for (const visit of away) {
    const own = namedTrip(visit, named);
    const last = own ? journeys.findLast((one) => one.own === own) : journeys[journeys.length - 1];
    const oneTrip = last && toldTrips.some(([start, end]) => start <= last.start && visit.end <= end);
    if (last && last.own === own && (own || dayNumber(visit.start) - dayNumber(last.end) <= GAP_DAYS || oneTrip)) {
      if (visit.end > last.end) last.end = visit.end;
      last.visits.push(visit);
    } else {
      journeys.push({ start: visit.start, end: visit.end, visits: [visit], own });
    }
  }
  return journeys.map(({ own, ...journey }) => {
    const places = placesOf(journey.visits, (place) => towns.countryOf(place), (place) => towns.where?.(place) ?? null);
    const countries = [...new Set(places.map((place) => towns.countryOf(place)).filter(Boolean))];
    const said = toldTrips.find(([start, end, text]) => text && start <= journey.start && journey.end <= end) ?? own;
    const note = notes.find(([day, text]) => day.length === 10 && journey.start <= day && day <= journey.end && ofTheTrip(text, [...places, ...countries]));
    return {
      ...journey,
      places,
      countries,
      photos: journey.visits.reduce((sum, visit) => sum + visit.photos, 0),
      days: days(journey.start, journey.end),
      note: said ? said[2] : note ? note[1] : '',
    };
  });
}
