// "What happened after Japan?", "Where do I usually go in spring?", "Do I sleep better when I travel?", «Что было после Японии?», «Куда я
// езжу летом?»: what my trips have around them. The search knew the trip and said nothing, because no line of mine says "after Japan".
//
// In English and Russian. Phone-only.

import { onlyAFigure } from './aside.ts';
import { placeAsked, quote, tellable, tidy, trips, type TripTold } from './again.ts';
import { careHidden, type Entry, type Marks } from './ask.ts';
import { careOf } from './chapters.ts';
import { addDays, joined, MONTH_NAMES, span, when } from './dates.ts';
import { kindsOf } from './kinds.ts';
import type { LeadLife, Reply } from './lead.ts';
import { apart, mean, timeSlept } from './theday.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(`^(?:${text})$`, 'u');
const AFTER = re("(?:and |so )?(?:what (?:happened|did i do|came|was (?:there|next|happening)|have i done)|what's next|(?:my )?life)(?: next| right| just| shortly)? (?<side>after|before) (?:(?:my|our|the|that|this) )?(?:(?:last |latest )?(?:trip|vacation|holiday|time|visit|travels?) (?:to|in) )?(?<where>\\p{L}[\\p{L}' -]*?)(?: trip)?");
const AFTER_RU = re('(?:а )?что (?:(?:было|случилось|происходило|я делал[аи]?) )?(?:(?:сразу|дальше) )?(?<side>после|до|перед) (?:(?:моей |нашей |той )?(?:поездк\\p{L}+|отпуск\\p{L}*|путешеств\\p{L}+) (?:в|на|по) )?(?<where>\\p{L}[\\p{L} -]*?)(?: (?:было|случилось|я делал[аи]?))?');
const SEASON = '(?:the )?(?<season>spring|summer|fall|autumn|winter)s?(?:time)?';
const SEASONS = [
  re(`(?:where|when) do (?:i|we) (?:(?:usually|normally|mostly|often|typically|always) )?(?:go|travel|fly|vacation)(?: (?:to|on vacation|on holiday|on trips?))? (?:in|during|over|every|each) ${SEASON}(?: (?:usually|normally|most(?:ly)?))?`),
  re(`(?:(?:what|which) (?:were|are|was) )?(?:(?:all|the) )*(?:my|our) ${SEASON.replace('s?(', 's?(')} (?:trips?|travels?|vacations?|holidays?)`),
];
const SEASONS_RU = [re('(?:куда|где) (?:я|мы) (?:(?:обычно|чаще всего|всегда) )?(?:езжу|ездим|летаю|летаем|бываю|бываем|отдыхаю|отдыхаем|путешествую) (?<season>весной|летом|осенью|зимой)'), re('(?:мои |наши )?(?<season>весенние|летние|осенние|зимние) (?:поездки|путешествия|отпуска)')];
const SLEEP = [
  re("(?:do|did) i (?:(?:usually|really) )?sleep (?<how>better|worse|more|less|longer|well|badly) (?:when (?:i(?:'m| am)? )?(?:travel(?:l?ing)?|(?:on )?(?:a )?(?:trips?|vacation|holidays?)|away(?: from home)?)|on (?:my )?(?:trips?|vacation|holidays?)|while travel(?:l?ing)|away(?: from home)?|in hotels)(?: than at home| or at home)?"),
  re("how (?:well |much |long )?do i sleep (?:when (?:i(?:'m| am)? )?(?:travel(?:l?ing)?|on (?:a )?(?:trips?|vacation|holidays?)|away(?: from home)?)|on (?:my )?(?:trips?|vacation|holidays?)|while travel(?:l?ing)|away from home)"),
];
const SLEEP_RU = [re('(?:(?:лучше|хуже|больше|меньше) ли я сплю|я (?:лучше|хуже|больше|меньше) сплю|как я сплю|сколько я сплю|я сплю (?:лучше|хуже|больше|меньше)) (?:в (?:поездк\\p{L}+|путешестви\\p{L}+|отпуске|отелях)|когда путешествую|вне дома)(?: или дома| чем дома)?'), re('(?:где|когда) я (?:лучше|хуже|больше|меньше) сплю,? дома или в (?:поездк\\p{L}+|путешестви\\p{L}+|отпуске)')];

/** "What were my trips?", "Which trips did I take?": each with its month, the latest first. */
const ALL = re("(?:(?:so|and|please|can you) )*(?:(?:(?:list|show|name|tell me|give me)(?: me)?(?: about)? |what (?:are|were) |which (?:are|were) )?(?:all (?:of )?|the list of )?(?:my|our) (?:past |previous )?(?:trips|travels|vacations|holidays)(?: so far| ever)?|(?:which|what) (?:trips|vacations) (?:did|have) (?:i|we) (?:take|taken|go on|gone on|make|made|have|had|been on)(?: so far| ever)?)");
const ALL_RU = re('(?:(?:а|и|ну) )*(?:(?:покажи|перечисли|назови|какие) )?(?:все )?(?:(?:у меня|у нас) (?:были |было )?|мои |наши )?(?:были )?(?:все )?(?:поездки|путешествия)(?: (?:у меня|у нас))?(?: были)?');

const OWN = kindsOf(['my note', 'my line', 'Keep note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'calendar', 'LinkedIn']);
const NEAR = 120; // days: what I wrote later than this isn't "after the trip"
const NIGHTS = 8; // on trips, or it's chance

export function aboutTripTimes(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const run = (list: RegExp[]) => list.map((one) => one.exec(q)).find(Boolean)?.groups;
  const named = ({ places }: TripTold) => (russian ? ru.inWords(places.slice(0, 2).map((one) => ru.placeRu(one))) : joined(places.slice(0, 2)));
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const all = () => trips(life).filter(({ entry }) => !hide?.(entry) && !careOf(life.mine, entry.day));

  if ((russian ? ALL_RU : ALL).test(q)) {
    const every = all();
    if (every.length < 2) return null;
    const some = every.slice(0, 6);
    const of = (day: string) => (russian ? ru.monthLabel(Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1) : `${MONTH_NAMES[Number(day.slice(5, 7)) - 1].slice(0, 3)} ${day.slice(0, 4)}`);
    const list = some.map((trip) => `${named(trip)} (${of(trip.start)})`);
    const more = every.length - some.length;
    const say = russian ? `${every.length} ${ru.plural(every.length, 'поездка', 'поездки', 'поездок')}: ${list.join(', ')}${more ? ` и ещё ${more}` : ''}.` : `${every.length} trips: ${list.join(', ')}${more ? ` and ${more} more` : ''}.`;
    return { kind: 'answer', say, from: 'trips', lines: every.slice(0, 3).map(({ entry }) => entry), rest: every.slice(3).map(({ entry }) => entry), sure: true };
  }

  const around = run(russian ? [AFTER_RU] : [AFTER]);
  if (around) {
    const place = placeAsked(around.where);
    if (!place.known.length) return null;
    const [trip] = all().filter(({ places, country }) => places.some(place.is) || (!!country && place.is(country)));
    if (!trip) return null;
    const after = /^(?:after|после)$/u.test(around.side);
    const [from, until] = after ? [addDays(trip.end, 1), life.today] : ['', addDays(trip.start, -1)];
    const days = new Set<string>();
    const every = life.found.filter((entry) => OWN.has(entry.kind) && entry.day.length === 10 && entry.day >= from && entry.day <= until && entry.day <= life.today && !hide?.(entry) && !careOf(life.mine, entry.day) && tellable(life, entry.text))
      .sort((a, b) => ((a.day < b.day) === after ? -1 : 1)).filter(({ day }) => !days.has(day) && days.add(day));
    const close = every.filter(({ day }) => (after ? day <= addDays(trip.end, NEAR) : day >= addDays(trip.start, -NEAR)));
    // what I wrote myself says more than "Anna 1:1" on my calendar
    const mine = close.filter(({ kind }) => kind !== 'calendar');
    const near = mine.length ? mine : close;
    const lines = near.length ? near : every.slice(0, 1);
    const span_ = russian ? `${ru.date(when(trip.start))} – ${ru.date(when(trip.end))}` : span(trip.start, trip.end).replace(/ ?– ?/u, ' to ');
    if (!lines.length) {
      const none = russian ? `${after ? 'После поездки' : 'До поездки'} (${named(trip)}, ${span_}) моих записей здесь нет.` : `I have nothing written down from ${after ? 'after' : 'before'} ${named(trip)} (${span_}).`;
      return { kind: 'unknown', why: none, rest: [trip.entry], sure: true };
    }
    if (!near.length) {
      const [one] = lines;
      const say = russian ? `${after ? 'Первая моя запись после поездки' : 'Последняя моя запись до поездки'} (${named(trip)}, ${span_}): ${ru.date(when(one.day))}, ${quote(one.text, true)}` : `The ${after ? 'first' : 'last'} thing I wrote ${after ? 'after' : 'before'} ${named(trip)} (${span_}) is from ${when(one.day)}: ${quote(one.text, false)}`;
      return { kind: 'answer', say, from: 'mine', lines: every.slice(1, 4), rest: [trip.entry], sure: true };
    }
    const some = [...lines].sort((a, b) => Number(onlyAFigure(a.text)) - Number(onlyAFigure(b.text)) || lines.indexOf(a) - lines.indexOf(b)).slice(0, 3).sort((a, b) => (a.day < b.day ? -1 : 1));
    const said = some.map((entry) => `${russian ? ru.date(when(entry.day)) : when(entry.day)}, ${quote(entry.text, russian).replace(russian ? /\.$/u : /\.(?=”$)/u, '')}`).join('; ');
    const say = russian ? `${after ? 'После поездки' : 'До поездки'} (${named(trip)}, ${span_}) мои записи такие: ${said}.` : `${after ? 'After' : 'Before'} ${named(trip)} (${span_}) I wrote: ${said}.`;
    return { kind: 'answer', say, from: 'mine', lines: lines.filter((entry) => !some.includes(entry)).slice(0, 3), rest: [trip.entry], sure: true };
  }

  const season = run(russian ? SEASONS_RU : SEASONS)?.season;
  if (season) {
    const at = /^(?:winter|зим)/u.test(season) ? 0 : /^(?:spring|вес)/u.test(season) ? 1 : /^(?:summer|лет)/u.test(season) ? 2 : 3;
    const its = all().filter(({ start }) => Math.floor((Number(start.slice(5, 7)) % 12) / 3) === at);
    const name = russian ? ['Зимой', 'Весной', 'Летом', 'Осенью'][at] : ['winter', 'spring', 'summer', 'fall'][at];
    if (!all().length) return null;
    if (!its.length) return { kind: 'answer', say: russian ? `${name} у меня поездок ещё не было.` : `I haven't been on a trip in ${name} yet.`, from: 'trips', lines: [], rest: [], sure: true };
    const month = (day: string) => (russian ? ru.inMonth(Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1).replace(/^в(?:о)? /u, (it) => it) : `in ${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`);
    const list = its.slice(0, 5).map((trip) => (russian ? `${named(trip)} ${month(trip.start)}` : `to ${named(trip)} ${month(trip.start)}`));
    const more = its.length - list.length;
    const say = russian ? `${name}: ${list.join('; ')}${more ? ` и ещё ${more}` : ''}.` : `In ${name} I went ${list.length > 1 ? `${list.slice(0, -1).join(', ')}${more ? ',' : ' and'} ${list.at(-1)}` : list[0]}${more ? ` and on ${more} more ${more === 1 ? 'trip' : 'trips'}` : ''}.`;
    return { kind: 'answer', say, from: 'trips', lines: its.slice(0, 3).map(({ entry }) => entry), rest: its.slice(3).map(({ entry }) => entry), sure: true };
  }

  const sleep = run(russian ? SLEEP_RU : SLEEP);
  if (sleep || (russian ? SLEEP_RU : SLEEP).some((one) => one.test(q))) {
    const nights = [...(life.months ?? [])].flatMap(([, { sleep: its }]) => [...its]).filter(([night, minutes]) => minutes > 0 && !careOf(life.mine, night));
    const away = (night: string) => all_.some(({ start, end }) => night > start && night <= end);
    const all_ = all();
    const [on, off] = [nights.filter(([night]) => away(night)), nights.filter(([night]) => !away(night))].map((some) => some.map(([, minutes]) => minutes));
    if (!nights.length) return null;
    if (on.length < NIGHTS || off.length < NIGHTS) return { kind: 'unknown', why: russian ? 'Ночей в поездках с записью сна здесь слишком мало.' : 'Too few nights of my trips have a sleep record here.', rest: [], sure: true };
    const [x, y] = [mean(on), mean(off)];
    const same = Math.abs(x - y) < 10 || apart(on, off) < 2;
    const word = sleep?.how ?? /(лучше|хуже|больше|меньше)/u.exec(q)?.[0];
    const more = x > y;
    const yes = !word || /^(?:well|badly)$/u.test(word) ? null : more === /^(?:better|more|longer|лучше|больше)$/u.test(word);
    const start = same ? (russian ? 'Почти одинаково: ' : 'About the same: ') : yes === null ? '' : yes ? (russian ? 'Да: ' : 'Yes: ') : russian ? 'Нет: ' : 'No: ';
    const say = russian ? `${start}${timeSlept(x, true)} за ночь в поездках (ночей: ${on.length}) и ${timeSlept(y, true)} в остальные.` : `${start}${timeSlept(x, false)} a night on my trips, over ${on.length} nights, and ${timeSlept(y, false)} the rest of the time.`;
    return { kind: 'answer', say, from: 'counted', lines: [], rest: [], sure: true };
  }
  return null;
}
