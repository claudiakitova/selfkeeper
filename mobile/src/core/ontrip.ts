// "How many steps in Tokyo?", "How did I sleep on my last trip?", «Сколько шагов в Токио?»: my steps or my sleep on the days of the
// trip there, counted as the same question with its dates is (theday.ts). The average of all my years is no answer to it. Phone-only.

import { placeAsked, tidy, trips } from './again.ts';
import { careHidden, timesIn, type Marks } from './ask.ts';
import { joined, MONTH_NAMES } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import { aboutDay } from './theday.ts';
import * as ru from './words.ts';

const ASKED = [
  /^(?:about |roughly )?(?:how(?: (?:many steps|much|far|long|well))?|what (?:were|was)|my|our|(?=steps|sleep))(?: ?(?:a|per|each) (?:day|night))?(?: ?(?:did|have|had|was|were|i|we|my))*(?: ?(?:do|take|taken|make|get|walk|walked|walking|sleep|slept|sleeping|asleep|steps|step count))*(?: (?:(?:a|per|each) (?:day|night)|on average))* (?:in|on|during|around|while in|while i was in) (?<where>.+)$/u,
  /^(?:сколько|как|мо[ий]|(?=шаг|сон))(?: ?(?:много|долго|далеко|в среднем|всего|шагов|шаги|сон|в день|за ночь|я|мы|было))*(?: ?(?:прошла|прошел|прошли|проходил[аи]?|ходил[аи]?|гулял[аи]?|спал[аи]?|сделал[аи]?))?(?: (?:шагов|я|в день|за ночь|в среднем))* (?:в|во|на|за|во время) (?<where>.+)$/u,
];
const SLEEP = /\b(?:sleep|slept|sleeping|asleep)\b|(?<!\p{L})(?:спал[аи]?|сон)(?!\p{L})/u;
const STEPS = /\b(?:steps?|walk|walked|walking)\b|(?<!\p{L})(?:шаг|ходил|гулял|прош|проходил)/u;
/** "on my last trip", «в последней поездке»: the newest one, or the one to the place named after it. */
const THE_TRIP = /^(?:my|our|the|that)? ?(?:very )?(?:last|latest|most recent)? ?(?:trip|vacation|journey|travels)(?: (?:to|in) |$)|^(?:мо[яейю]{1,2}|наш[аейу]{1,2})? ?(?:последн[а-я]+)? ?(?:поездк[аеиу]|путешестви[еяи]|отпуск[ае]?)(?: (?:в|во|на) |$)/u;
const SHOWN = 3;

export function onTrip(question: string, life: LeadLife, marks: Marks, named: () => string | null): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const where = ASKED[+russian].exec(q)?.groups?.where;
  const sleep = SLEEP.test(q);
  if (!where || sleep === STEPS.test(q)) return null;
  const place = placeAsked(question);
  const { times, vague } = timesIn(q, life.today);
  if (vague || times.length > 1) return null;
  const month = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
  const hide = careHidden(marks, question, life.today);
  const all = trips(life).filter(({ start, end }) => !times.length || (month(end) >= times[0][1] && month(start) <= times[0][2]));
  const there = all.filter(({ places, country }) => places.some(place.is) || (!!country && place.is(country)));
  const lastOne = !there.length && !place.known.length && !times.length && THE_TRIP.test(where);
  // "in Berlin", where I live, and "in the park": no trip is asked for
  if (!there.length && !lastOne) {
    const lived = [...(life.homes?.values() ?? [])].some(place.is);
    return place.known.length && !lived && !named() ? { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true } : null;
  }
  if (named()) return null;
  const those = (lastOne ? all.slice(0, 1) : there).filter(({ entry }) => !hide?.(entry));
  const day = (date: string) => (russian ? `${Number(date.slice(8, 10))} ${ru.OF_MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}` : `${MONTH_NAMES[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8, 10))}, ${date.slice(0, 4)}`);
  const slept = /(?<!\p{L})спала(?!\p{L})/u.test(q) ? 'я спала' : /(?<!\p{L})спал(?!\p{L})/u.test(q) ? 'я спал' : 'сна';
  const told = those.slice(0, SHOWN).flatMap((trip) => {
    const reply = aboutDay(
      russian ? `Сколько ${sleep ? slept : 'шагов'} с ${day(trip.start)} по ${day(trip.end)}?` : `How ${sleep ? 'much did I sleep' : 'many steps'} from ${day(trip.start)} to ${day(trip.end)}?`,
      life, marks,
    );
    return reply ? [{ trip, reply }] : [];
  });
  const counted = told.flatMap(({ trip, reply }) => (reply.kind === 'answer' ? [{ trip, reply }] : []));
  if (!counted.length) return told[0]?.reply ?? { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true };
  const name = ({ places }: { places: string[] }) => (russian ? ru.inWords(places.slice(0, 3).map((one) => ru.placeRu(one))) : joined(places.slice(0, 3)));
  const say = counted.map(({ trip, reply }) => (russian ? `Поездка: ${name(trip)}. ${reply.say}` : `My trip to ${name(trip)}: ${reply.say.replace(/^From/u, 'from').replace(/^On/u, 'on')}`)).join(' ');
  return { ...counted[0].reply, say, lines: counted.map(({ trip }) => trip.entry), rest: counted[0].reply.kind === 'answer' ? [...counted[0].reply.lines, ...counted[0].reply.rest] : [], day: undefined };
}
