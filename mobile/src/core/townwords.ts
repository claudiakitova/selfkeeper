// Which towns a line of mine names: what I searched for ("flights to lisbon") or posted. The towns are the app's own (places.ts,
// assets/towns.tsv.gz) and the ones it knows in Russian (words.ts). A wrong town is worse than a missing one, so a name alone is
// rarely enough:
//
// - a town everybody knows (Lisbon, Tokyo) counts when it is the whole search, stands after "in" or "to", or the line is about travel;
// - one that is also a person's name, a club or a dish (Paris, Florence, Barcelona, Lima) only when the line is about travel and the
//   name stands where a town stands: "flights to paris", "florence weather";
// - one that is also a word (Nice, Reading, Split), and every small town, only right after "in", "to", "from" or "near" in a line
//   about travel, with nothing after it that would make it a word: not "hotel in nice area", not "how to split rent";
// - never a name somebody of mine has, nor a small town called as a season, a country or a thing (Spring, Cuba, Union).
//
// Phone-only.

import type { Town, Towns } from './places.ts';
import { PLACES, stemRu } from './words.ts';

export type Named = { name: string; at: [lat: number, lon: number] };
type Level = 'known' | 'name' | 'word';
type Way = { rest: string[]; town: Named; level: Level };
export type Index = Map<string, Way[]>;

/** "Kraków" and "KRAKOW" as one: small letters without marks. Russian letters keep theirs: й is not и. */
export function plain(text: string): string {
  const small = text.toLowerCase();
  if (/^[\x00-\x7f]*$/.test(small)) return small;
  return small.normalize('NFD').replace(/([a-z])\p{M}+/gu, '$1').normalize('NFC').replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/đ/g, 'd').replace(/ı/g, 'i').replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/ё/g, 'е').replace(/[’‘]/g, "'");
}
const RU = /[а-я]/u;
const SPLIT = /[^\p{L}\p{N}']+/u;
const parts = (text: string) => plain(text).split(SPLIT).filter(Boolean);

// ---------- the lists, written by hand ----------

const set = (text: string) => new Set(text.trim().split(/\s+/));

/** Also a person, a club, a dish, a film or a brand. */
const NAMES = set(`
  paris florence sofia victoria charlotte sydney austin milan madrid barcelona liverpool manchester santiago orlando madison lincoln valencia
  verona geneva savannah adelaide alexandria kingston jackson houston dallas denver aurora phoenix logan hamilton nelson wellington natal diana
  eugene arlington preston bradford leon salem samara regina carolina brooklyn chelsea windsor chandler irving gilbert stockton buffalo memphis
  richmond kent dover derby durham bristol raleigh columbus washington cali siena vittoria rivera fontana marina stella alma alice donna gloria
  vera clayton holden walker allen roman tyler carson lourdes merida mercedes cambridge oxford casablanca havana bologna cologne lima rhodes
  munich dortmund turin naples genoa cleveland newcastle belfast plymouth surrey queens manhattan jamaica jordan lorena catania marseille
  newport portland boston chicago
`);
/** Also a word. */
const WORDS = set(`nice reading split bath perm male sale van hue mobile orange essen bari tula palma varna brest surprise normal most best cork derby bergen basel mesa corona batman`);
/** A small town of this name is never meant, not even after "trip to": a season, a direction, a kind of place, a country, a word. */
const NEVER = set(`
  spring summer winter autumn fall march may august christmas easter weekend
  central centro center centre union liberty enterprise federal superior delta vista metro bank bar spa sea lake mountain mountains island islands
  beach bay hill hills valley park river forest garden gardens village city town downtown old new upper lower north south east west northern southern
  eastern western heights springs falls point port harbor harbour bridge castle abbey church market square station airport university college campus
  paradise opportunity independence commerce industry victory freedom progress hope faith concord harmony eden normal surprise date time same best
  most much many some any all one two three home house here there work school bed general person particular total short long advance style order
  luxury comfort peace nature history heaven hell space moon mars sun snow rain
  buy save hit deal hook bear cat mine manage converse begun come than along say can gap goes dig salt green rich young pop jam fate pen marks sue
  papa posse peer boom yoga sake mocha turbo tire orange red blue black white
  europe asia africa america england scotland wales holland ireland hawaii florida california texas alaska ontario quebec bavaria tuscany sicily
  sardinia corsica crete provence normandy brittany catalonia andalusia siberia crimea caribbean mediterranean scandinavia balkans patagonia goa
  bali kashmir georgia lebanon mexico cuba peru poland norway sweden denmark brazil jordan mali chad niger guinea palestine
  amazon apple google disney disneyland universal marriott hilton hyatt ibis delta united emirates ryanair booking expedia
`);
/** Russian names that are another word in some case, so they are left out: "в котором", "в порту", "фару", "под пальмой". */
const NEVER_RU = set('котор порту фару пальма мале');

const TRAVEL = set(`
  flight flights fly flying flew train trains bus buses ferry ferries hotel hotels hostel hostels airbnb apartment apartments flat flats rent rental
  rentals trip trips travel traveling travelling weekend vacation holiday holidays weather map maps visit visiting visa itinerary guide airport move
  moving live living stay staying things sights sightseeing restaurant restaurants museum museums cafe cafes beach beaches tour tours route tram metro
  see eat drive driving cruise backpacking relocate relocating roundtrip layover
  билет билеты рейс рейсы отель отели гостиница гостиницы хостел погода карта виза поезд поезда авиабилеты авиабилет тур туры поездка путешествие
  квартира квартиры аренда снять достопримечательности аэропорт жить переезд переехать маршрут автобус паром пляж пляжи музеи музей ресторан рестораны
  кафе посмотреть съездить поехать поездку выходные отпуск долететь доехать
`);
/** After a name that is a person's too, only these say it is the town. */
const AFTER = set('flights weather airport airbnb hotels hostels itinerary metro map maps travel trip trips things sightseeing museums restaurants погода отели авиабилеты достопримечательности карта аэропорт');
const BEFORE = set('in to from near around via в во из на до под около по');
/** In a post, a town stands after one of these too. */
const SAID = set('in to from near around via of about visit visiting visited miss missing love toward towards through back в во из на до около по про о');
/** What may follow a town's name without making it part of something else. */
const GOES_ON = set(`in for from to with and or by via at on near this next without cheap when how what direct tomorrow tonight spring summer autumn winter fall
  january february march april may june july august september october november december jan feb mar apr jun jul aug sep oct nov dec
  в на из с и или до для без весной летом осенью зимой январе феврале марте апреле мае июне июле августе сентябре октябре ноябре декабре`);

const COUNTRIES = (() => {
  const all = new Set<string>();
  for (const [russian, english] of PLACES.slice(0, PLACES.findIndex(([, names]) => names[0] === 'Tokyo'))) for (const name of [...russian, ...english]) for (const word of parts(name)) all.add(word);
  return all;
})();
const TOWNS = PLACES.slice(PLACES.findIndex(([, names]) => names[0] === 'Tokyo'));

// ---------- the index ----------

const BIG = 250_000; // people: a town of this size with a long name is one everybody knows
const built = new WeakMap<Towns, Index>();

/** Every town by the first word of its name. Made once: it goes through the whole list of towns. */
export function townIndex(towns: Towns): Index {
  let index = built.get(towns);
  if (index) return index;
  index = new Map();
  const had = new Set<string>();
  const add = (words: string[], town: Named, level: Level) => {
    const key = words.join(' ');
    if (!key || had.has(key)) return;
    had.add(key);
    const [first, ...rest] = words;
    const ways = index?.get(first);
    const way = { rest, town, level };
    if (ways) ways.push(way);
    else index?.set(first, [way]);
  };
  const wants = new Set(TOWNS.flatMap(([, english]) => english));
  const biggest = new Map<string, Town>();
  for (const town of towns.list) if (wants.has(town.name) && !biggest.has(town.name)) biggest.set(town.name, town);
  const levelOf = (key: string): Level => (WORDS.has(key) ? 'word' : NAMES.has(key) ? 'name' : 'known');
  for (const [russian, english] of TOWNS) {
    // "Bali, Denpasar": where the biggest town of these names is
    const found = english.flatMap((name) => biggest.get(name) ?? []).sort((a, b) => b.people - a.people)[0];
    if (!found) continue;
    const town: Named = { name: english[0], at: [found.lat, found.lon] };
    const level = english.map((name) => levelOf(plain(name))).find((one) => one !== 'known') ?? 'known';
    for (const name of english) add(parts(name), town, level);
    for (const name of russian) {
      const words = parts(name.replace(/\*$/, ''));
      if (words.some((word) => NEVER_RU.has(word))) continue;
      add(words.map(ruForm), town, words.length === 1 && words[0].length < 5 && level === 'known' ? 'name' : level);
    }
  }
  for (const { name, lat, lon, people } of towns.list) {
    const words = parts(name);
    const key = words.join(' ');
    if (key.length < 4 || RU.test(key) || COUNTRIES.has(key)) continue;
    const big = people >= BIG && key.length >= 6;
    if (!big && NEVER.has(key)) continue;
    add(words, { name, at: [lat, lon] }, big ? levelOf(key) : 'word');
  }
  for (const ways of index.values()) if (ways.length > 1) ways.sort((a, b) => b.rest.length - a.rest.length); // "New York City" before "New York"
  built.set(towns, index);
  return index;
}

/** A Russian name as the index has it, for any of its cases ("в Лиссабоне"); one that ends in и, о, у or е never changes ("в Токио"). */
const ruForm = (word: string) => (RU.test(word) && !/[иоуею]$/u.test(word) ? stemRu(word) : word);

type Word = { word: string; form: string; raw: string; joined: boolean };
function wordsIn(text: string): Word[] {
  const out: Word[] = [];
  let end = 0;
  for (const { 0: raw, index: at } of text.matchAll(/[\p{L}\p{N}'’]+/gu)) {
    const word = plain(raw);
    // the words of a town's name stand next to each other: a full stop or a comma between two words parts them
    out.push({ word, form: RU.test(word) ? stemRu(word) : word, raw, joined: /^[\s-]*$/u.test(text.slice(end, at)) });
    end = at + raw.length;
  }
  return out;
}

/** The first names and nicknames of my people, for `townsIn`: a town of the same name is never meant. */
export const namesOfMine = (people: readonly { name: string }[]): Set<string> => new Set(people.flatMap(({ name }) => parts(name).slice(0, 1)));

/** The towns a line names. `post`: a sentence I wrote, where a town has its capital letter; else a search. */
export function townsIn(text: string, index: Index, mine: ReadonlySet<string> = new Set(), post = false): Named[] {
  const words = wordsIn(text);
  const found = new Map<string, Named>();
  let travel: boolean | null = null;
  for (let i = 0; i < words.length; i += 1) {
    const ways = index.get(words[i].form) ?? index.get(words[i].word);
    if (!ways) continue;
    if (post && !/^\p{Lu}/u.test(words[i].raw)) continue;
    const way = ways.find(({ rest }) => rest.every((word, n) => { const next = words[i + 1 + n]; return next?.joined && (next.form === word || next.word === word); }));
    if (!way) continue;
    const size = way.rest.length + 1;
    const next = words[i + size];
    const before = words[i - 1];
    // in a post the travel is told close by, and before the name
    travel = post ? words.slice(Math.max(0, i - 6), i).some(({ word }) => TRAVEL.has(word)) : (travel ?? words.some(({ word }) => TRAVEL.has(word)));
    const after = before && words[i].joined ? before.word : '';
    const goesOn = !next || post || GOES_ON.has(next.word) || /^\d+$/.test(next.word) || COUNTRIES.has(next.word);
    const single = size === 1 && mine.has(words[i].word);
    let is = false;
    if (way.level === 'known') {
      const alone = !post && words.every(({ word }, n) => (n >= i && n < i + size) || COUNTRIES.has(word) || /^\d+$/.test(word) || GOES_ON.has(word));
      is = post ? SAID.has(after) && !(next?.joined && /^\p{Lu}/u.test(next.raw)) : alone || travel || BEFORE.has(after);
    } else if (!single && travel) {
      // "to" makes a verb of a word, unless it goes somewhere: "flights to nice", "from paris to nice", not "how to split"
      const goes = after !== 'to' || (i > 1 && (TRAVEL.has(words[i - 2].word) || index.has(words[i - 2].word) || words[i - 2].word === 'get'));
      const stands = BEFORE.has(after) && goes && goesOn && !(post && next?.joined && /^\p{Lu}/u.test(next.raw));
      is = stands || (!post && way.level === 'name' && !!next && AFTER.has(next.word));
    }
    if (is) found.set(way.town.name, way.town);
    i += size - 1;
  }
  return [...found.values()];
}
