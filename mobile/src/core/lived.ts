// "How long did I live in Turkey", "when did I first come to the US": told by the towns I lived in and by my trips. A country has the
// months of all its towns together, and a place I left and came back to has each of its times.
//
// Also "the us", "сша" and "uk" typed in small letters, as most people do on a phone: "us" is a word for me and somebody else, and what
// is left of "how long have I lived in the us" is "lived", which any line may have.
//
// In English and Russian. Phone-only.

import { bare, placeAsked } from './again.ts';
import type { Entry } from './ask.ts';
import { tripsOutOfCare } from './chapters.ts';
import { addDays, span } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import { homeRuns } from './life.ts';
import { full, howLong } from './since.ts';
import * as ru from './words.ts';

const SMALL: [RegExp, string][] = [
  [/(?<!\p{L})(the )u\.?s\.?a?\.?(?![\p{L}'’])/giu, '$1USA'],
  [/(?<=(?<!\p{L})(?:my|a|an|his|her|our|their|got|get) )us(?= (?:visa|passport|citizen\p{L}*|green card|embassy|consulate|tax\p{L}*|bank|phone|number|address)(?!\p{L}))/giu, 'US'],
  [/(?<!\p{L})usa(?!\p{L})/gu, 'USA'], [/(?<=(?<!\p{L})(?:the|in|to|from) )uk(?!\p{L})/giu, 'UK'], [/(?<!\p{L})uae(?!\p{L})/gu, 'UAE'], [/(?<!\p{L})nyc(?!\p{L})/gu, 'NYC'],
  [/(?<!\p{L})сша(?!\p{L})/gu, 'США'], [/(?<!\p{L})оаэ(?!\p{L})/gu, 'ОАЭ'],
];
/** "The us" as the USA, «сша» as США. */
export const bigLetters = (question: string): string => (/(?<!\p{L})(?:u\.?s\.?a?|uk|uae|nyc|сша|оаэ)(?!\p{L})/iu.test(question) ? SMALL.reduce((text, [small, big]) => text.replace(small, big), question) : question);

const FIRST_LAST = /^((?:(?:so|and) )?when) (was|were|did|have) (i|we) (?!first )(.+?),? (?:for (?:the |my )?(?:very )?first time|(?:the )?(?:very )?first time)( ever)?(?=[?!.\s]*$)/iu;
const FIRST_LAST_RU = /^((?:(?:а|и|ну) )?когда (?:я|мы)) (?!впервые )(.+?) (?:в )?(?:самый )?первый раз(?=[?!.\s]*$)/iu;
/** "When was I in Oslo for the first time" as "When was I first in Oslo". */
export const firstBefore = (question: string): string => question.replace(FIRST_LAST, '$1 $2 $3 first $4').replace(FIRST_LAST_RU, '$1 впервые $2');

const HOW_LONG = /^(?:(?:so|and) )?(?:how long|how many (?:years|months)|for how long)(?: in (?:all|total))? (?:did|have|had|has) (?:i|we)(?: been)? (?:live|lived|living|stay|stayed) (?:in|at) (.+)$/iu;
const HOW_LONG_RU = /^(?:(?:а|и|ну) )?(?:сколько|как долго|как давно|давно ли|давно)(?: (?:лет|времени|месяцев|всего))* (?:я |мы )?(?:уже )?(?:прожил|жил|живу|живем|живём|прожили|жили)(?:а|и)?(?: (?:я|мы))? (?:в|на|во) (.+)$/iu;
const FIRST = /^(?:(?:so|and) )?(?:when|what year|in what year) (?:(?:did|have) (?:i|we) first (?:ever )?(?:come|came|go|gone|been|get|visit(?:ed)?|travel(?:ed)?|fly|flown|arrived?|land|see|set foot)(?: (?:to|in|on))?|(?:was|were) (?:i|we) first (?:ever )?(?:in|at)|was my (?:very )?first (?:time|trip|visit|day)(?: (?:in|to))) (.+)$/iu;
const FIRST_RU = /^(?:(?:а|и|ну) )?(?:когда|в каком году) (?:(?:я|мы) )?(?:впервые|(?:в )?первый раз)(?: (?:я|мы))? (?:был|побывал|приехал|прилетел|попал|оказал|съездил|ездил|поехал|летал)(?:а|и|ась|ся|ись)?(?: (?:я|мы))? (?:в|на|во) (.+)$|^(?:когда )?(?:была )?(?:моя |наша )?первая поездка (?:в|на|во) (.+)$/iu;
/** A time, somebody, or one more thing: another question. */
const MORE = /\d|(?<!\p{L})(?:with|without|when|before|after|since|and|or|as|because|с|со|без|когда|до|после|и|или)(?!\p{L})/iu;
const next = (month: string): string => addDays(`${month}-28`, 7).slice(0, 7);

/** The place asked about: which towns and countries are it, and what it is called. */
export function placeIn(words: string, life: LeadLife): { is: (town: string) => boolean; country: boolean } | null {
  const name = words.replace(/[?!.,\s]+$/u, '').replace(/^the /iu, '').replace(/ (?:for|in total|in all|altogether|всего)$/iu, '');
  if (!name || name.split(' ').length > 4 || MORE.test(name)) return null;
  const asked = placeAsked(name);
  const same = (place: string) => !!place && (bare(place) === bare(name) || asked.is(place));
  const towns = [...new Set([...(life.homes?.values() ?? []), ...(life.trips ?? []).flatMap(({ places }) => places)])];
  const town = towns.some(same);
  return town || asked.known.length ? { is: (place) => (town ? same(place) : same(life.countryOf?.(place) ?? '')), country: !town } : null;
}

export type Stay = { from: string; until: string };
/** My stays in a place by my homes: towns of one country, one after the other, are one stay. */
export function staysIn(is: (town: string) => boolean, homes: { place: string; from: string; until: string }[]): Stay[] {
  const stays: Stay[] = [];
  for (const run of homes.filter(({ place }) => is(place))) {
    const last = stays[stays.length - 1];
    if (last && next(last.until) === run.from) last.until = run.until;
    else stays.push({ from: run.from, until: run.until });
  }
  return stays;
}
/** "From April to June 2011, in September 2012 and from January 2014 to July 2016". `now`: the last one goes on. */
export function staysSaid(stays: Stay[], now: boolean, russian: boolean): string {
  const each = stays.map(({ from, until }, i) => {
    const same = from.slice(0, 4) === until.slice(0, 4);
    if (now && i === stays.length - 1) return russian ? `с ${full(from, true, true)}` : `since ${full(from, false)}`;
    if (from === until) return russian ? `в ${ru.IN_MONTHS[Number(from.slice(5, 7)) - 1]} ${from.slice(0, 4)}` : `in ${full(from, false)}`;
    if (russian) return `с ${same ? full(from, true, true).replace(/ \d{4}.*$/u, '') : full(from, true, true)} по ${full(until, true)}`;
    return `from ${same ? full(from, false).slice(0, -5) : full(from, false)} to ${full(until, false)}`;
  });
  return each.length > 1 ? `${each.slice(0, -1).join(', ')}${russian ? ' и ' : ' and '}${each[each.length - 1]}` : each[0];
}

const WHEN_LIVED = /^(?:(?:so|and) )?(?:when|what years?|in what years?) (?:did (?:i|we) live|(?:was i|were we) living) (?:in|at) (.+)$/iu;
const WHEN_LIVED_RU = /^(?:(?:а|и|ну) )?(?:когда|в какие годы|в каком году) (?:я |мы )?(?:жил|жили|жила|проживал\p{L}?)(?: (?:я|мы))? (?:в|на|во) (.+)$/iu;

export function aboutLived(question: string, life: LeadLife): Reply | null {
  const q = question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/\s+/gu, ' ').trim();
  const russian = ru.isCyrillic(q);
  const homes = life.homes?.size ? homeRuns(life.homes) : [];
  // "in Oslo from April to June, then in Oslo from September": a place I came back to is said once
  const when_ = placeIn((russian ? WHEN_LIVED_RU : WHEN_LIVED).exec(q)?.[1] ?? '', life);
  const back = when_ ? staysIn(when_.is, homes) : [];
  if (when_ && back.length > 1) {
    const [{ place }] = homes.filter((run) => when_.is(run.place));
    const now = back[back.length - 1].until === homes[homes.length - 1].until;
    const where = when_.country ? (russian ? 'там' : 'there') : russian ? (ru.placeIn(place) ?? `в ${place}`) : `in ${place}`;
    return { kind: 'answer', from: 'counted', say: russian ? `Мой дом был ${where} ${staysSaid(back, now, true)}.` : `I lived ${where} ${staysSaid(back, now, false)}.`, lines: life.found.filter(({ kind, day }) => kind === 'home' && back.some(({ from }) => from === day)), rest: [], sure: true };
  }
  const long = (russian ? HOW_LONG_RU : HOW_LONG).exec(q)?.[1];
  const first = (russian ? FIRST_RU : FIRST).exec(q);
  const asked = placeIn(long ?? first?.[1] ?? first?.[2] ?? '', life);
  // a town is told by since.ts, and the first trip to a place I never lived in by whentold.ts
  if (!asked || (!long && !first) || (long && !asked.country) || (first && !homes.some(({ place }) => asked.is(place)))) return null;
  const answer = (say: string, lines: Entry[] = [], from: 'counted' | 'trips' = 'counted'): Reply => ({ kind: 'answer', from, say, lines, rest: [], sure: true });
  const stays = staysIn(asked.is, homes);
  if (long) {
    if (!stays.length || stays[0].from === homes[0].from) return null; // where I was born: since when isn't asked
    const now = stays[stays.length - 1].until === homes[homes.length - 1].until;
    const today = life.today.slice(0, 7);
    if (now && stays.length === 1) return answer(russian ? `${cap(howLong(stays[0].from, today, null, true))}, с ${full(stays[0].from, true, true)}.` : `${cap(howLong(stays[0].from, today, null, false))}, since ${full(stays[0].from, false)}.`);
    const ends = stays.map(({ from, until }, i) => ({ from, to: now && i === stays.length - 1 ? today : next(until) }));
    const months = ends.reduce((sum, { from, to }) => sum + (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5)) - Number(from.slice(5)), 0);
    const all = howLong('2000-01', `${2000 + Math.floor(months / 12)}-${String((months % 12) + 1).padStart(2, '0')}`, null, russian);
    const each = stays.map(({ from, until }, i) => {
      const still = now && i === stays.length - 1;
      const start = from.slice(0, 4) === until.slice(0, 4) ? full(from, russian).slice(0, -5) : full(from, russian);
      return russian ? (still ? `с ${full(from, true, true)}` : from === until ? full(from, true) : `${start} – ${full(until, true)}`) : still ? `since ${full(from, false)}` : from === until ? full(from, false) : `${start} to ${full(until, false)}`;
    });
    const told = each.length > 1 ? `${each.slice(0, -1).join(', ')}${russian ? ' и ' : ' and '}${each[each.length - 1]}` : each[0];
    return answer(russian ? `Примерно ${all}: ${told}.` : `About ${all}: ${told}.`);
  }
  const trips = (life.trips ?? []).filter(({ start, places }) => start <= life.today && places.some(asked.is)).sort((a, b) => (a.start < b.start ? -1 : 1));
  const [trip] = trips;
  if (!trip || (homes.length && asked.is(homes[0].place)) || tripsOutOfCare([trip], life.mine).length === 0) return null;
  if (stays.length && stays[0].from < trip.start.slice(0, 7)) return null; // I moved there first, which other rules tell
  const entry = life.found.find(({ kind, day }) => kind === 'trip' && day === trip.start);
  const [days, there] = [span(trip.start, trip.end), trip.places.filter(asked.is)];
  // the place that is asked for is one of those that are named
  const where = asked.country ? there.slice(0, 3) : trip.places.filter((town) => asked.is(town) || trip.places.filter((one) => !asked.is(one)).indexOf(town) < 2 && !asked.is(town)).slice(0, 3 + trip.places.filter((one) => asked.is(one)).length);
  return answer(russian ? `Первая поездка туда, которая здесь есть: ${ru.date(days)}, ${where.map(ru.placeRu).join(', ')}.` : `The first trip there I have here: ${days.replace(/ – /u, ' to ')}, to ${joined(where)}.`, entry ? [entry] : [], 'trips');
}
const joined = (some: string[]): string => (some.length < 2 ? some.join('') : `${some.slice(0, -1).join(', ')} and ${some[some.length - 1]}`);
const cap = (text: string): string => `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;

const CHILDHOOD = /^(?:(?:so|and) )?(?:(?:where|in (?:what|which) (?:city|town|country|place)|what (?:city|town|country|place)) (?:did i (?:grow up|spend my childhood|live (?:as a (?:child|kid|girl|boy)|when i was (?:little|small|young|a (?:little )?(?:child|kid|girl|boy))|in (?:my )?childhood))|was i raised)(?: in)?|where (?:was|is) my childhood home|what (?:was|is) my (?:hometown|home town))$/iu;
const CHILDHOOD_RU = /^(?:(?:а|и|ну) )?(?:(?:где|в каком (?:городе|месте)) (?:я )?(?:вырос\p{L}*|рос(?:ла)?|жил[аи]? в детстве|прош[её]л?ло? (?:мо[её] )?детство|в детстве жил[аи]?)|где прошло (?:мо[её] )?детство|где был (?:мой )?дом (?:моего )?детства)$/iu;
const TOLD = /^(?:Where did I grow up\?|(?:I )?[Gg]rew up in |Город детства|(?:Я )?[Вв]ырос(?:ла)? (?:в|во) )/u;
/** "Where did I grow up?": my homes from when I was three until I was sixteen, when no line of mine says it in so many words. */
export function aboutChildhood(question: string, life: LeadLife): Reply | null {
  const q = question.replace(/[?!.\s]+$/u, '').replace(/\s+/gu, ' ').trim();
  const russian = ru.isCyrillic(q);
  const born = Number(/^\d{4}/u.exec(life.me?.born ?? '')?.[0] ?? 0);
  if (!(russian ? CHILDHOOD_RU : CHILDHOOD).test(q) || !born || !life.homes?.size || life.found.some(({ text }) => TOLD.test(text))) return null;
  const homes = homeRuns(life.homes).filter(({ from, until }) => from < `${born + 17}` && until >= `${born + 3}`);
  if (!homes.length || homes[0].from > `${born + 10}`) return null;
  const lines = life.found.filter(({ kind, day }) => kind === 'home' && homes.some(({ from }) => day === from));
  const each = homes.slice(0, 4).map(({ place, from, until }) => (russian ? `${ru.placeRu(place)} (${full(from, true)} – ${full(until, true)})` : `${place} (${full(from, false)} to ${full(until, false)})`));
  const [{ place, from, until }] = homes;
  const say = homes.length > 1 ? (russian ? `Мои дома в детстве: ${each.join(', ')}.` : `As a child I lived in ${joined(each)}.`)
    : russian ? `Город детства: ${ru.placeRu(place)}. Мой дом был там с ${full(from, true, true)} по ${full(until, true)}.` : `I grew up in ${place}: my home was there from ${full(from, false)} to ${full(until, false)}.`;
  return { kind: 'answer', from: 'counted', say, lines, rest: [], sure: true };
}
