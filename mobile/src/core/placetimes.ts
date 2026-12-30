// "When did I go to Lisbon?", "Have I ever been to Lisbon?", «Когда я была в Лиссабоне?»: from my trips, as a sentence with its days first.
// The search answers these too, but it looks for words: when a friend is called like the town, or an old post has the name in a list, it
// told that. "Have I been to" got a trip's label instead of a yes. A town I only stopped at gets its own days, and the trip it was on.
//
// Only a question that is nothing but the place. Any other one, a town I lived in, and a place I have no trip to go the usual way.
// In English and Russian. Phone-only.

import { bare, placeAsked, quote, sameName, tellable } from './again.ts';
import { careHidden, words, type Entry, type Marks } from './ask.ts';
import { tripsOutOfCare } from './chapters.ts';
import { MONTH_NAMES, span, when } from './dates.ts';
import { placeTo } from './answers.ts';
import { kindsOf } from './kinds.ts';
import type { LeadLife, Reply } from './lead.ts';
import type { Trip } from './places.ts';
import * as ru from './words.ts';

const START = '^(?:(?:so|and|but|well|ok|okay|hey|please|tell me|remind me) )*';
const GONE = '(?:go(?:ne)?|been|travel(?:l?ed)?|fly|flown|drive|driven|get|gotten|come|went|visit(?:ed)?|vacation(?:ed)?)';
type Asks = 'when' | 'ever' | 'did';
const EN: [RegExp, Asks][] = [
  [new RegExp(`${START}(?:when|what (?:year|month|day)|which (?:year|month)|in (?:what|which) (?:year|month)) (?:did|have|had) (?:i|we) (?:(?:actually|ever) )?${GONE}(?: to| in| on)? (?:the city of )?(.+)$`, 'iu'), 'when'],
  [new RegExp(`${START}(?:when|what (?:year|month)|which (?:year|month)) (?:was|were) (?:i|we) (?:in|at|on) (.+)$`, 'iu'), 'when'],
  [new RegExp(`${START}(?:when was (?:my|our) (?:trip|visit|vacation) to|when (?:did|was) (?:i|we) in) (.+)$`, 'iu'), 'when'],
  [new RegExp(`${START}(?:have|had|did|was|were) (?:i|we) (?:ever )?(?:${GONE}(?: to| in| on)?|in) (?:the city of )?(.+)$`, 'iu'), 'ever'],
  [new RegExp(`${START}(?:i|we)(?:'ve| have)? (?:ever )?been to (.+)$`, 'iu'), 'ever'],
  [new RegExp(`${START}(?:what did (?:i|we) (?:do|see) in|what happened (?:to (?:me|us) )?in|(?:tell me|what do i know) about|(?:my|our) (?:trip|visit|vacation) to|how was (?:my|our) (?:trip|visit|vacation) to|why (?:did|was|were) (?:i|we) (?:(?:${GONE})(?: to| in)?|in)|where did (?:i|we) (?:stay|live|sleep) in) (.+)$`, 'iu'), 'did'],
];
const WENT_RU = '(?:был[аи]?|ездил[аи]?|летал[аи]?|съездил[аи]?|побывал[аи]?|отдыхал[аи]?|посещал[аи]?|посетил[аи]?)';
const RU: [RegExp, Asks][] = [
  [new RegExp(`^(?:(?:а|и|ну|скажи|напомни) )*(?:когда|в каком году|в каком месяце) (?:(?:я|мы) )?${WENT_RU}(?: (?:я|мы))? (?:(?:во?|на) )?(.+)$`, 'iu'), 'when'],
  [new RegExp(`^(?:(?:а|и|ну) )*${WENT_RU} ли (?:я|мы) (?:(?:когда-нибудь|когда нибудь|когда-либо) )?(?:(?:во?|на) )?(.+)$`, 'iu'), 'ever'],
  [new RegExp(`^(?:(?:а|и|ну) )*(?:я|мы) (?:(?:когда-нибудь|когда нибудь|когда-либо) )?${WENT_RU} (?:(?:когда-нибудь|когда нибудь) )?(?:во?|на) (.+)$`, 'iu'), 'ever'],
  [/^(?:(?:а|и|ну) )*(?:что (?:я|мы) делал[аи]? (?:во?|на)|что было (?:во?|на)|расскажи (?:мне )?(?:про|о|об)(?: (?:(?:мою|нашу|моей|нашей) )?поездк[уе] (?:во?|на))?|(?:(?:моя|наша) )?поездка (?:во?|на)|(?:зачем|почему) (?:я |мы )?(?:ездил|летал|съездил|поехал|полетел|был)[аи]? (?:(?:я|мы) )?(?:во?|на)|где (?:я |мы )?(?:жил|останавливал|ночевал|спал)[аи]?(?:сь|ся)? (?:(?:я|мы) )?(?:во?|на)) (.+)$/iu, 'did'],
  [/^(?:про|о|об) (.+?)(?: расскажи)?$/iu, 'did'],
];
/** What the place is asked together with: a day, a year, somebody, "last time". Those are other questions. */
const MORE = /\d|(?<!\p{L})(?:with|without|when|before|after|since|last|first|next|again|time|times|this|that|year|month|summer|winter|spring|fall|autumn|christmas|and|or|for|by|from|с|со|без|когда|до|после|последн\p{L}*|перв\p{L}*|впервые|опять|снова|раз|год\p{L}*|лет\p{L}*|зим\p{L}*|весн\p{L}*|осен\p{L}*|и|или|на|для)(?!\p{L})/iu;
/** "In August", «в августе»: a time, whatever place stands before it. */
const A_MONTH = / (?:in|on|during|last|this|early|late|во?|на) (?:early |late )?(?:jan|feb|mar(?:ch)?(?!\p{L})|apr|may(?!\p{L})|jun|jul|aug|sep|oct|nov|dec|январ|феврал|март|апрел|ма[йяе](?!\p{L})|июн|июл|август|сентябр|октябр|ноябр|декабр)/iu;
/** "Did I see Florence?" may be a friend; "did I go to Florence" is not. */
const MAY_BE_A_PERSON = /(?<!\p{L})(?:visit(?:ed)?|посещал[аи]?|посетил[аи]?)(?!\p{L})/iu;

/** The place asked about, and how; null for any other question. */
export function placeQuestion(question: string): { place: string; asks: Asks } | null {
  const q = question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/,/gu, ' ').replace(/\s+/gu, ' ').trim();
  for (const [pattern, asks] of ru.isCyrillic(q) ? [...RU, ...EN] : EN) {
    const place = pattern.exec(q)?.[1].replace(/^(?:(?:my|our|the) (?:trip|visit|vacation|time) (?:to|in)|(?:мою|нашу|моей|нашей) поездк[уе] (?:во?|на)) /iu, '').replace(/^the /iu, '').replace(/ (?:ever|before|actually|yet|already|когда-нибудь|раньше)$/iu, '').trim();
    if (place && place.split(' ').length <= 5 && !MORE.test(place) && !A_MONTH.test(place)) return { place, asks };
  }
  return null;
}

type Stay = { start: string; end: string; /** the main place of a trip I only stopped here on */ on: string | null; entry: Entry | undefined };
const FEW = 3; // so many stays are told each with its days

/** My days in a town on one trip, by the visits there; a country has the days of the whole trip. */
function stayOn(trip: Trip, is: (place: string) => boolean, country: boolean): Omit<Stay, 'entry'> {
  const photos = new Map<string, number>();
  for (const visit of trip.visits) photos.set(visit.place, (photos.get(visit.place) ?? 0) + visit.photos);
  const [main] = [...photos].sort((a, b) => b[1] - a[1])[0] ?? [trip.places[0]];
  const here = trip.visits.filter(({ place }) => is(place));
  if (country || !here.length) return { start: trip.start, end: trip.end, on: null };
  const [start, end] = [here.map((one) => one.start).sort()[0], here.map((one) => one.end).sort().at(-1) as string];
  return { start, end, on: is(main) || (start === trip.start && end === trip.end) ? null : main };
}

const theDays = ({ start, end }: Stay) => span(start, end).split(' – ').join(' to ').split('–').join(' to ');
const joined = (some: string[], and: string) => (some.length < 2 ? some.join('') : `${some.slice(0, -1).join(', ')} ${and} ${some.at(-1)}`);
const month = (day: string) => `${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`;
const OWN = kindsOf(['my note', 'my line', 'Keep note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'calendar']);

/** When I was in a place, or whether I ever was, by my trips; null when it isn't asked, or my trips don't know the place. */
export function beenThere(question: string, life: LeadLife, marks: Marks): Reply | null {
  const asked = placeQuestion(question);
  if (!asked || !life.trips?.length) return null;
  const named = placeAsked(asked.place);
  const same = bare(asked.place);
  const is = (place: string) => bare(place) === same || (named.known.length > 0 && named.is(place));
  if ((MAY_BE_A_PERSON.test(question) || /(?<!\p{L})(?:about|про|о|об)(?!\p{L})/iu.test(question)) && life.people.some(({ name, group }) => !group && (bare(name.split(' ')[0]) === same || asked.place.split(' ').some((word) => sameName(name, word))))) return null;
  if ([...new Set(life.homes?.values() ?? [])].some((home) => is(home) || is(life.countryOf?.(home) ?? ''))) return null; // where I lived is told by my homes
  const all = life.trips.filter(({ start }) => start <= life.today);
  const town = all.flatMap(({ places }) => places).find(is);
  const land = town ? null : all.flatMap(({ countries }) => countries).find(is);
  const name = town ?? land;
  if (!name) return null;
  // every word is the place's: New Mexico isn't Mexico, "Florence's birthday" isn't Florence. "Florence, Italy" is
  const theirs = new Set([...words(name), ...words(bare(name)), ...named.stems]);
  if (words(asked.place).some((stem) => !theirs.has(stem))) return null;
  const around = new Set([bare(name), ...all.filter(({ places }) => town && places.includes(town)).flatMap(({ countries }) => countries.map(bare)), bare(life.countryOf?.(name) ?? '')]);
  if (named.known.some((other) => !around.has(bare(other)) && !placeAsked(name).known.includes(other))) return null;
  const there = all.filter((trip) => (town ? trip.places : trip.countries).some(is));
  const may = new Set(tripsOutOfCare(there, life.mine));
  if (may.size < there.length) return null; // a time I handle with care is told by its own rules
  const hide = careHidden(marks, question, life.today);
  const entries = new Map(life.found.filter(({ kind }) => kind === 'trip').map((entry) => [entry.day, entry] as const));
  const stays: Stay[] = there.map((trip) => ({ ...stayOn(trip, is, !town), entry: entries.get(trip.start) })).sort((a, b) => (a.start < b.start ? -1 : 1));
  const russian = ru.isCyrillic(question);
  const latest = stays[stays.length - 1];
  // what I wrote there: a line of mine from those days, for "when" only of the one time I was there
  const during = ({ start, end }: Stay) => life.found.filter((entry) => OWN.has(entry.kind) && entry.day.length === 10 && start <= entry.day && entry.day <= end && !hide?.(entry) && tellable(life, entry.text));
  if (asked.asks === 'did') {
    const written = (stay: Stay) => during(stay).filter(({ kind }) => kind !== 'calendar').sort((a, b) => Number(bare(b.text).includes(bare(name))) - Number(bare(a.text).includes(bare(name))));
    const told = [...stays].reverse().find((stay) => written(stay).length) ?? latest;
    const [one, ...others] = written(told);
    const say = [russian ? sayRu(question, name, stays, 'when') : sayEn(name, stays, 'when'), one ? (russian ? `${ru.date(when(one.day))}, мои слова: ${quote(one.text, true)}` : `On ${when(one.day)} I wrote: ${quote(one.text, false)}`) : ''].filter(Boolean).join(' ');
    const trips = [told, ...[...stays].reverse().filter((stay) => stay !== told)].flatMap(({ entry }) => entry ?? []);
    return { kind: 'answer', say, from: 'trips', lines: [...others.slice(0, 2), ...trips].slice(0, 3), rest: [...others.slice(2), ...trips].filter((entry, i, every) => every.indexOf(entry) === i && !others.slice(0, 2).includes(entry)).slice(Math.max(3 - others.slice(0, 2).length, 0)), sure: true, ...(one ? { day: one.day } : {}) };
  }
  const wrote = stays.length > 1 ? [] : during(latest);
  const entriesOf = [...stays].reverse().flatMap(({ entry }) => entry ?? []);
  const lines = [...entriesOf.slice(0, 3), ...wrote.slice(0, 2)];
  return { kind: 'answer', say: russian ? sayRu(question, name, stays, asked.asks) : sayEn(name, stays, asked.asks), from: 'trips', lines, rest: [...entriesOf.slice(3), ...wrote.slice(2)], sure: true };
}

function sayEn(name: string, stays: Stay[], asks: Asks): string {
  const yes = asks === 'ever' ? 'Yes. ' : '';
  const [first, latest] = [stays[0], stays[stays.length - 1]];
  const on = (stay: Stay) => (stay.start === stay.end ? `on ${theDays(stay)}` : `from ${theDays(stay)}`);
  if (stays.length === 1) return `${yes}I was in ${name} ${on(first)}${first.on ? `, on my trip to ${first.on}` : ''}.`;
  if (stays.length <= FEW) return `${yes}I was in ${name} ${stays.length === 2 ? 'twice' : `${stays.length} times`}: ${joined(stays.map(theDays), 'and')}.`;
  return `${yes}I was in ${name} ${stays.length} times. The last time was ${on(latest)}, the first in ${month(first.start)}.`;
}

function sayRu(question: string, name: string, stays: Stay[], asks: Asks): string {
  const where = ru.placeIn(name) ?? `в ${ru.placeRu(name)}`;
  // «Когда был Стамбул»: the town was, and nothing says who asks
  const mine = /(?<!\p{L})я(?!\p{L})/iu.test(question) ? question : question.replace(/(?<!\p{L})была? (?!(?:в|во|на|там|тут|здесь|последний|первый)(?!\p{L}))/giu, '');
  const she = /(?<!\p{L})(?:была|ездила|летала|съездила|побывала|отдыхала|посещала|посетила|делала)(?!\p{L})/iu.test(mine);
  const he = /(?<!\p{L})(?:был|ездил|летал|съездил|побывал|отдыхал|посещал|посетил|делал)(?!\p{L})/iu.test(mine);
  const was = /(?<!\p{L})мы(?!\p{L})/iu.test(question) ? `Мы были ${where}` : she ? `Я была ${where}` : he ? `Я был ${where}` : '';
  const there = where[0].toUpperCase() + where.slice(1); // «расскажи про Краков»: nobody is said to have been there, so no verb
  const yes = asks === 'ever' ? 'Да. ' : '';
  const said = (stay: Stay) => ru.date(span(stay.start, stay.end));
  const [first, latest] = [stays[0], stays[stays.length - 1]];
  if (stays.length === 1) return `${yes}${was || `${there}:`} ${said(first)}${first.on ? `, во время поездки ${placeTo(first.on)}` : ''}.`;
  if (!was && stays.length <= FEW) return `${yes}${there}: ${joined(stays.map(said), 'и')}.`;
  const times = `${stays.length} ${ru.plural(stays.length, 'раз', 'раза', 'раз')}`;
  if (stays.length <= FEW) return `${yes}${was} ${times}: ${joined(stays.map(said), 'и')}.`;
  return `${yes}${was || `${there}:`} ${times}. Последний: ${said(latest)}, первый: ${ru.date(`${month(first.start).slice(0, 3)} ${first.start.slice(0, 4)}`)}.`;
}
