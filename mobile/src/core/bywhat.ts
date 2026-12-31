// "Did I fly to Krakow?", "When was my last flight?", "How many flights did I take?", «Когда я последний раз летала?»: how I traveled is
// known only from a line that says so, "Flight to Tokyo" in my calendar. A trip to a town is no flight there: to "Did I fly to Krakow?"
// the app said yes, and it was a train.
//
// In English and Russian. Phone-only.

import { placeAsked, tellable, tidy } from './again.ts';
import { careHidden, timesIn, words, type Entry, type Marks } from './ask.ts';
import { joined, when } from './dates.ts';
import { kindsOf } from './kinds.ts';
import type { LeadLife, Reply } from './lead.ts';
import * as ru from './words.ts';

type Way = 'plane' | 'train' | 'car' | 'bus' | 'boat';
const LINE: Record<Way, RegExp> = {
  plane: /(?<!\p{L})(?:flights?|flew|flying|fly|plane|boarding pass|airport|рейс\p{L}*|самол[её]т\p{L}*|перел[её]т\p{L}*|вылет\p{L}*|лет(?:ел|им|ел[аи])\p{L}*|аэропорт\p{L}*|flug|vuelo|vol)(?!\p{L})/iu,
  train: /(?<!\p{L})(?:train|railway|eurostar|amtrak|sleeper|поезд(?!к|ок)\p{L}*|электричк\p{L}*|вокзал\p{L}*|zug|tren)(?!\p{L})/iu,
  car: /(?<!\p{L})(?:drive|drove|driving|road ?trip|rental car|car rental|rent a car|на машине|за рул[её]м)(?!\p{L})/iu,
  bus: /(?<!\p{L})(?:bus|flixbus|coach|автобус\p{L}*)(?!\p{L})/iu,
  boat: /(?<!\p{L})(?:ferry|boat|cruise|паром\p{L}*|теплоход\p{L}*|круиз\p{L}*)(?!\p{L})/iu,
};
/** A lesson, a delay at work, a game about planes: no trip of mine. */
const NOT_A_RIDE = /(?<!\p{L})(?:simulator|lesson|driving (?:test|school|license)|toy|model|station(?:ery)?|fit|yoga|training|dentist|birthday|fly(?:ing)? by|time flies|flew by|cancel\p{L}*|отмен\p{L}+|симулятор\p{L}*|урок\p{L}*|тренировк\p{L}*)(?!\p{L})/iu;
const THING: Record<Way, [en: string, one: string, some: string, ru: string]> = {
  plane: ['flights?|planes?(?: rides?| trips?)?', 'flight', 'flights', '(?:рейс\\p{L}*|пол[её]т\\p{L}*|перел[её]т\\p{L}*)'], train: ['trains?(?: rides?| trips?)?', 'train', 'trains', 'поезд(?!к|ок)\\p{L}*'],
  car: ['(?:car|road) ?(?:trips?|rides?)|drives?', 'drive', 'drives', 'поездк\\p{L}* на машине'], bus: ['bus(?:es)?(?: rides?| trips?)?', 'bus', 'buses', 'автобус\\p{L}*'],
  boat: ['(?:ferr(?:y|ies)|boats?|cruises?)(?: rides?| trips?)?', 'boat', 'boats', '(?:паром\\p{L}*|круиз\\p{L}*)'],
};
const WENT: Record<Way, [en: string, ru: string | null]> = {
  plane: ['(?:fly|flew|flown|flying|go by plane|take (?:a|the) (?:plane|flight))', '(?:летал|летел|улетал|прилетал|слетал)[аи]?'], train: ['(?:(?:go|gone|travel|traveled) by train|(?:take|took|taken|catch|ride) (?:a|the) train|go on (?:a|the) train)', '(?:ездил|ехал|съездил)[аи]? на поезде'],
  car: ['(?:drive|drove|driven|go by car|gone by car)', '(?:ездил|ехал|съездил)[аи]? на машине'], bus: ['(?:go by bus|(?:take|took|taken) (?:a|the) bus)', '(?:ездил|ехал|съездил)[аи]? на автобусе'],
  boat: ['(?:go by (?:boat|ferry)|(?:take|took|taken) (?:a|the) (?:ferry|boat|cruise)|sail)', '(?:плавал|плыл)[аи]?'],
};
const WAYS = Object.keys(LINE) as Way[];
const NONE_RU: Record<Way, string> = { plane: 'Перелёта', train: 'Поезда', car: 'Поездки на машине', bus: 'Автобуса', boat: 'Парома' };
const ON_RU: Record<Way, string | null> = { plane: 'самолете', train: 'поезде', car: 'машине', bus: 'автобусе', boat: 'пароме' };

const TIME = '(?<time>(?: (?:in|during|last|this|since|before|after|over|so far|в|во|за|на|прошл\\p{L}+|эт\\p{L}+|летом|зимой|весной|осенью) ?.*)?)';
const re = (text: string) => new RegExp(`^(?:${text})$`, 'u');
type Read = { way: Way; to: RegExp[]; last: RegExp[]; count: RegExp[] };
const EN: Read[] = WAYS.map((way) => ({
  way,
  to: [re(`(?<when>when |how many times |how often )?(?:did|have|had) (?:i|we) (?:(?:ever|last|first|once) )?${WENT[way][0]}(?: (?:back )?(?:to|into))? (?<to>\\p{L}.*?)`)],
  last: [re(`(?:(?:when|what) (?:was|is) )?(?:the |my |our )?(?<which>last|latest|most recent|first|earliest) (?:${THING[way][0]})`), re(`when did (?:i|we) (?<which>last|first) ${WENT[way][0]}`), re(`when did (?:i|we) ${WENT[way][0]} (?<which>last|first)`)],
  count: [re(`(?:how many|all|list|show(?: me)?|what)(?: (?:all|the|my|of my))* (?:${THING[way][0]})(?: (?:did|have) (?:i|we) (?:take|taken|took|had?|been on|catch|do|done))?${TIME}`), re(`how (?:many times|often) (?:did|have|do) (?:i|we) ${WENT[way][0]}${TIME}`), re(`my (?:${THING[way][0]})${TIME}`)],
}));
const RU: Read[] = WAYS.map((way) => ({
  way,
  to: [re(`(?<when>когда |как )?(?:я |мы )?(?:когда нибудь )?${WENT[way][1]}(?: ли)?(?: я| мы)? (?:в|на) (?<to>\\p{L}.*?)`), re(`(?<when>когда )?(?:я |мы )?(?:ездил|ехал|съездил|добирал|добрал)[аи]?(?:сь|ся)?(?: ли)?(?: я| мы)? (?:в|на|до) (?<to>\\p{L}.*?) на ${ON_RU[way]}`)],
  last: [re(`когда (?:я |мы )?(?:в )?(?<which>последний|первый) раз (?:я |мы )?${WENT[way][1]}`), re(`(?:когда (?:был )?)?(?:мой )?(?<which>последний|первый) ${THING[way][3]}`)],
  count: [re(`сколько (?:у меня )?(?:было )?${THING[way][3]}(?: (?:у меня|было))*${TIME}`), re(`(?:сколько раз|как часто) (?:я |мы )?${WENT[way][1]}${TIME}`), re(`мои ${THING[way][3]}${TIME}`)],
}));

/** The lines of mine that say I went that way, the oldest first, one a day. */
function rides(life: LeadLife, way: Way, hide: ((entry: Entry) => boolean) | null): Entry[] {
  const own = kindsOf(['calendar', 'my note', 'my line', 'Keep note', 'diary', 'Facebook post', 'Instagram post', 'X post']);
  const out = new Map<string, Entry>();
  for (const entry of life.found) {
    if (!own.has(entry.kind) || entry.day.length !== 10 || entry.day > life.today || !LINE[way].test(entry.text) || NOT_A_RIDE.test(entry.text) || hide?.(entry) || !tellable(life, entry.text)) continue;
    // in my own words only what says I went, not a dream of flying or a train I missed the noise of
    if (entry.kind !== 'calendar' && !(life.trips ?? []).some(({ start, end }) => start <= entry.day && entry.day <= end)) continue;
    const had = out.get(entry.day);
    if (!had || (had.kind !== 'calendar' && entry.kind === 'calendar')) out.set(entry.day, entry);
  }
  return [...out.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
}

export function byWhat(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const title = (entry: Entry) => (russian ? `«${entry.text.replace(/[.…]+$/u, '')}»` : `“${entry.text.replace(/[.…]+$/u, '')}”`);
  const on = (day: string) => (russian ? ru.date(when(day)) : `on ${when(day)}`);
  const answer = (say: string, lines: Entry[], sure = true): Reply => ({ kind: 'answer', say, from: lines[0]?.kind === 'calendar' ? 'calendar' : lines.length ? 'mine' : 'trips', lines: lines.slice(0, 3), rest: lines.slice(3), ...(sure ? { sure: true as const } : {}) } as Reply);
  for (const { way, to, last, count } of russian ? RU : EN) {
    const run = (list: RegExp[]) => list.map((one) => one.exec(q)?.groups).find(Boolean) as Record<string, string | undefined> | undefined;
    const [, one, some] = THING[way];
    const where = run(to);
    if (where?.to) {
      const asked = placeAsked(where.to);
      if (!asked.known.length || words(where.to).some((stem) => !asked.stems.has(stem))) continue;
      const is = (place: string) => asked.is(place);
      const trips = (life.trips ?? []).filter((trip) => trip.start <= life.today && (trip.places.some(is) || trip.countries.some(is)));
      const inTrip = (day: string) => trips.some(({ start, end }) => start <= day && day <= end);
      const about = (entry: Entry) => words(entry.text).some((stem) => asked.stems.has(stem)) || asked.known.some((name) => entry.text.toLowerCase().includes(name.toLowerCase()));
      const mine = rides(life, way, hide).filter((entry) => about(entry) || (inTrip(entry.day) && trips.some(({ start }) => start === entry.day)));
      if (mine.length) {
        const list = mine.slice(-3).map((entry) => `${title(entry)}, ${on(entry.day)}`);
        return answer(russian ? `${where.when ? '' : 'Да. '}В календаре: ${ru.inWords(list)}.` : `${where.when ? '' : 'Yes. '}My calendar says ${joined(list)}.`, [...mine].reverse());
      }
      if (!trips.length) return null;
      // another way is written down for one of those trips
      const other = WAYS.filter((each) => each !== way).flatMap((each) => rides(life, each, hide).filter((entry) => about(entry) && inTrip(entry.day)))[0];
      const days = trips.map(({ start }) => (russian ? ru.monthLabel(Number(start.slice(0, 4)) * 12 + Number(start.slice(5, 7)) - 1) : when(start.slice(0, 7))));
      const been = russian ? `Поездки туда здесь есть: ${ru.inWords(days.slice(-4))}.` : `I was there in ${joined(days.slice(-4))}.`;
      const how = other
        ? russian ? ` ${on(other.day)[0].toUpperCase()}${on(other.day).slice(1)} в календаре стоит ${title(other)}.` : ` ${on(other.day)[0].toUpperCase()}${on(other.day).slice(1)} my calendar says ${title(other)}.`
        : '';
      return answer(russian ? `${been} ${other ? `${NONE_RU[way]} туда здесь нет.` : 'На чём, здесь не записано.'}${how}` : `${been} ${other ? `A ${one} there isn't written down.` : "How I got there isn't written down."}${how}`, other ? [other] : life.found.filter(({ kind, day }) => kind === 'trip' && trips.some(({ start }) => start === day)).reverse());
    }
    const which = run(last)?.which;
    const counted = which ? null : run(count);
    if (!which && !counted) continue;
    const all = rides(life, way, hide);
    if (!all.length) return null;
    if (which) {
      const it = /first|earliest|перв/u.test(which) ? all[0] : all[all.length - 1];
      return answer(russian ? `${/перв/u.test(which) ? 'Первый' : 'Последний'} раз в календаре: ${title(it)}, ${on(it.day)}.` : `The ${/first|earliest/u.test(which) ? 'first' : 'last'} ${one} written down here is ${title(it)}, ${on(it.day)}.`, [it]);
    }
    const { times } = timesIn(question, life.today);
    const n = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
    const then = times.length ? all.filter(({ day }) => times.some(([, from, until]) => n(day) >= from && n(day) <= until)) : all;
    if (!then.length) return { kind: 'unknown', why: russian ? 'За это время здесь ничего такого не записано.' : `No ${some} are written down here from then.`, rest: [], sure: true, settled: true };
    const list = then.slice(-4).map((entry) => `${title(entry)}, ${on(entry.day).replace(/^on /u, '')}`);
    const more = then.length > 4 ? (russian ? 'Последние: ' : 'The latest: ') : '';
    return answer(russian ? `Записано здесь: ${then.length}. ${more}${list.join('; ')}.` : `${then.length === 1 ? `One ${one} is` : `${then.length} ${some} are`} written down here${more ? `. ${more}` : ': '}${list.join('; ')}.`, [...then].reverse());
  }
  return null;
}
