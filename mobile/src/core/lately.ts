// "Where have I been lately?", «Куда я ездила в последнее время?», "Did I travel recently?": the trips of the last three months, the towns
// my photos of them were taken in, and my last trip when there was none. A line I wrote in those months is no answer to where I was.
//
// The photos say where they were taken, so it says how far they go and never that I took no trip. Phone-only.

import { placeAsked, trips, tellable, whenSpan, type TripTold } from './again.ts';
import { careHidden, words, type Entry, type Marks } from './ask.ts';
import { joined, monthTitle } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import { addMonths } from './today.ts';
import * as ru from './words.ts';

const RECENT = "(?:lately|recently|of late|these days|in recent (?:weeks|months)|(?:in |over |during )?(?:the |these )?(?:last|past) (?:few|couple(?: of)?) (?:weeks|months))";
const AWAY = '(?:been|gone|went|go|was|were|be|travel(?:l?ed|l?ing)?|visit(?:ed|ing)?|stay(?:ed|ing)?)';
const [WHERE, TRIP] = [
  [
    `where (?:all )?(?:have|had|did|was|were) (?:i|we) (?:all )?(?:${AWAY} ){0,2}(?:(?:to|at|off to) )?${RECENT}`, `where (?:have|did|was|were) (?:i|we) ${RECENT} ${AWAY}(?: to)?`, `${RECENT} where (?:have|did|was|were) (?:i|we)(?: ${AWAY})?(?: to)?`,
    `where (?:have|did) (?:i|we) (?:take|taken|took) (?:(?:my|the|any|some) )?(?:photos|pictures|pics) ${RECENT}`,
    `(?:what|which) (?:places|towns|cities|countries|city|town|country|place) (?:have|did|was|were) (?:i|we) (?:${AWAY} )?(?:(?:to|in|at) )?${RECENT}`,
  ],
  [
    `(?:have|did|was|were) (?:i|we) (?:${AWAY} )?(?:away|anywhere|somewhere|travel(?:l?ed|l?ing)?|(?:go |been )?on (?:a|any|some) trips?|(?:take|taken|took|make|made|had|have) (?:a|any|some) trips?)(?: (?:new|nice|far|else|interesting))? ${RECENT}`,
    `(?:any|some|what|which|my) (?:recent )?trips?(?: (?:have|did|was|were) (?:i|we) (?:take|taken|took|make|made|go on|been on|gone on|on|had|have))? ${RECENT}`, `(?:what (?:are|were) |any )?(?:my )?(?:recent|latest) trips`,
  ],
].map((some) => new RegExp(`^(?:(?:so|and|hey|ok|okay|tell me|show me) )*(?:${some.join('|')})$`, 'u'));
const RECENT_RU = '(?:за |в )?(?:последнее время|последние (?:недели|месяцы|пару (?:недель|месяцев)|несколько (?:недель|месяцев))|недавно)';
const AWAY_RU = '(?:был[аи]?|бывал[аи]?|(?:по|съ|с)?ездил[аи]?|путешествовал[аи]?|побывал[аи]?|ходил[аи]?)';
const [WHERE_RU, TRIP_RU] = [
  [`(?:где|куда)(?: (?:я|мы|вообще|уже|${AWAY_RU}|${RECENT_RU})){2,4}`, `${RECENT_RU} (?:где|куда)(?: (?:я|мы|${AWAY_RU})){1,2}`, `в каких (?:городах|странах|местах)(?: (?:я|мы|${AWAY_RU}|${RECENT_RU})){2,3}`],
  [`(?:(?:я|мы|ли|куда нибудь|куда то|где нибудь|${AWAY_RU}) ){2,4}${RECENT_RU}`, `(?:(?:были ли|какие|какие были|были|мои) )?(?:у меня )?(?:были )?(?:поездки|путешествия)(?: (?:были|у меня)){0,2} ${RECENT_RU}`, `(?:мои |какие )?(?:недавние|последние) (?:поездки|путешествия)`],
].map((some) => new RegExp(`^(?:(?:а|и|ну|так|скажи|расскажи|покажи) )*(?:${some.join('|')})$`, 'u'));
const TYPOS: [RegExp, string][] = [[/\b(?:latley|latly|lateley|latelly|lateyl|laetly)\b/gu, 'lately'], [/\b(?:recenly|recentley|recenlty|recantly|recentli|resently|recnetly)\b/gu, 'recently'], [/^((?:(?:so|and|hey) )*)were (?=(?:have|did|was) (?:i|we)\b)/u, '$1where ']];

/** Whether the question is where I was in the last months ('where'), or whether I went anywhere then ('trips'). */
export function whereLately(question: string): 'where' | 'trips' | null {
  const said = question.toLowerCase().replace(/ё/gu, 'е').replace(/[’‘`]/gu, "'").replace(/\b(where|i|we)'ve\b/gu, '$1 have').replace(/[^\p{L}' ]+/gu, ' ').replace(/ +/gu, ' ').trim();
  if (said.length > 90) return null;
  const q = TYPOS.reduce((all, [wrong, right]) => all.replace(wrong, right), said);
  // «где я в последнее время» names no going or being: "where am I these days"
  if (WHERE.test(q) || (WHERE_RU.test(q) && new RegExp(`(?<!\\p{L})${AWAY_RU}(?!\\p{L})`, 'u').test(q) && new RegExp(RECENT_RU, 'u').test(q))) return 'where';
  return TRIP.test(q) || (TRIP_RU.test(q) && !/^(?:я|мы) (?:я|мы)/u.test(q)) ? 'trips' : null;
}

const ANY_WHERE = /(?<!\p{L})(?:where|где|куда)(?!\p{L})/u;
const LATELY = new RegExp(`(?<!\\p{L})(?:${RECENT}|${RECENT_RU})(?!\\p{L})`, 'u');
const IDLE = new Set(words('where have has had did do does was were am is are been be go went gone going lately recently of late these days in over during the last past few couple weeks months где куда был была были в последнее время за последние недели месяцы пару несколько недавно'));
/** "Where has Anna been lately?", "Where have I been working lately?": the newest line of these months, a message of Anna's or the first
 * frost, says no place and none of what was asked, so it isn't told as the answer. */
export function saysNoPlace(question: string, reply: Reply, names: string[]): Reply | null {
  if (reply.kind !== 'answer' || reply.sure || reply.from === 'trips' || reply.from === 'counted') return null;
  const q = question.toLowerCase().replace(/ё/gu, 'е');
  if (!ANY_WHERE.test(q) || !LATELY.test(q) || placeAsked(reply.say).known.length) return null;
  const who = new Set(names.flatMap((name) => words(name)));
  const said = new Set(words(reply.say));
  if (!reply.otherTime && words(question).some((word) => !IDLE.has(word) && !who.has(word) && said.has(word))) return null;
  return { kind: 'unknown', why: ru.isCyrillic(question) ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true };
}

const MONTHS = 3; // this month and the two before it, as "recently" counts everywhere in Ask
const number = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
const MOST = 3;

export function aboutLately(question: string, life: LeadLife, marks: Marks): Reply | null {
  const asks = whereLately(question);
  if (!asks || !life.months) return null;
  const russian = ru.isCyrillic(question);
  const now = life.today.slice(0, 7);
  const since = addMonths(`${now}-01`, 1 - MONTHS);
  const hide = careHidden(marks, question, life.today);
  const all = trips(life);
  const may = (one: TripTold) => !hide?.(one.entry) && !hide?.({ ...one.entry, day: one.end }) && tellable(life, one.title);
  const late = all.filter(({ end }) => end >= since);
  const told = late.filter(may).slice(0, MOST);
  const [last] = all;

  // where the photos of a month were taken, or without any where my location history has me; a town of a trip is told by the trip
  const placesOf = (month: string): { towns: string[]; photos: boolean } | null => {
    const view = life.months?.get(month);
    if (!view || hide?.({ day: month, kind: 'photos', text: '' } as Entry)) return null;
    const away = new Set(all.filter(({ start, end }) => start.slice(0, 7) <= month && end.slice(0, 7) >= month).flatMap(({ places }) => places));
    const from = view.places.length ? view.places : view.visited;
    const towns = from.map(([place]) => place).filter((place) => !away.has(place) || place === life.homes?.get(month));
    return towns.length ? { towns, photos: view.places.length > 0 } : null;
  };
  const months = Array.from({ length: MONTHS }, (_, i) => addMonths(since, i).slice(0, 7));
  const seen = months.flatMap((month) => { const at = placesOf(month); return at ? [{ month, ...at }] : []; });
  const homes = new Set(months.map((month) => life.homes?.get(month)).filter((one): one is string => !!one));
  const towns = [...new Set(seen.flatMap((one) => one.towns))].sort((a, b) => Number(homes.has(b)) - Number(homes.has(a)));
  const place = (one: string) => (russian ? ru.placeRu(one) : one);

  const trip = (one: TripTold) => {
    const where = russian ? ru.inWords(one.places.map(ru.placeRu)) : joined(one.places);
    const country = one.country ? ` (${russian ? one.country.split(', ').map(ru.placeRu).join(', ') : one.country})` : '';
    return `${where}${country}, ${russian ? ru.date(whenSpan(one)) : whenSpan(one)}, ${russian ? `${one.days} ${ru.plural(one.days, 'день', 'дня', 'дней')}` : `${one.days} ${one.days === 1 ? 'day' : 'days'}`}`;
  };
  // the newest trip, and only when it may be told: an older one isn't my last
  const earlier = !late.length && last && may(last) ? last : null;
  // one in a time I handle with care, or with something hard in its title, is neither told nor denied
  if (late.length && !told.length && (asks === 'trips' || !towns.length)) return { kind: 'answer', say: russian ? 'Поездка этих месяцев есть в «Моей истории».' : 'There is a trip from these months in My story.', from: 'trips', lines: [], rest: [], sure: true, open: 'story' };
  const say: string[] = [];
  if (told.length) say.push(russian ? `${told.length === 1 ? 'Недавняя поездка' : 'Недавние поездки'}: ${told.map(trip).join('; ')}.` : `Lately I went to ${told.map(trip).join(', and to ')}.`);
  else if (asks === 'trips') say.push(russian ? 'За последние три месяца поездок здесь нет.' : 'No trip from the last three months is here.');
  if (towns.length && (asks === 'where' || told.length || !earlier)) {
    const [first, end] = [seen[0].month, seen[seen.length - 1].month];
    const by = seen.every(({ photos }) => photos) ? 'photos' : seen.some(({ photos }) => photos) ? 'both' : 'visited';
    const some = towns.slice(0, 5);
    if (russian) {
      const when = told.length ? 'В остальное время' : ru.during(number(first), number(end)).replace(/^./u, (one) => one.toUpperCase());
      say.push(`${when}, судя по ${{ photos: 'фото', visited: 'истории мест', both: 'фото и истории мест' }[by]}: ${ru.inWords(some.map((one) => `${place(one)}${homes.has(one) ? ' (мой дом)' : ''}`))}.`);
    } else {
      const when = told.length ? 'Otherwise' : first === end ? `In ${monthTitle(first)}` : `From ${first.slice(0, 4) === end.slice(0, 4) ? monthTitle(first).slice(0, -5) : monthTitle(first)} to ${monthTitle(end)}`;
      const [at, others] = [some.filter((one) => homes.has(one)), some.filter((one) => !homes.has(one))];
      const where = [at.length ? `at home in ${joined(at)}` : '', others.length ? `in ${joined(others)}` : ''].filter(Boolean).join(' and ');
      say.push(`${when} I was ${where}, by my ${{ photos: 'photos', visited: 'location history', both: 'photos and location history' }[by]}.`);
    }
  } else if (asks === 'where' && !told.length) {
    say.push(russian ? 'О последних трёх месяцах здесь нет ни поездок, ни фото с местом.' : 'Nothing here says where I was in the last three months.');
    const before = [...life.months.keys()].filter((month) => month < since.slice(0, 7)).sort().reverse().find((month) => life.months?.get(month)?.places.length && placesOf(month));
    if (before) {
      const some = placesOf(before)?.towns.slice(0, 3).map(place) ?? [];
      say.push(russian ? `Последние фото с местом: ${ru.monthLabel(number(before))}, ${ru.inWords(some)}.` : `My latest photos with a place are from ${monthTitle(before)}, from ${joined(some)}.`);
    }
  }
  if (earlier) say.push(russian ? `Моя последняя поездка: ${trip(earlier)}.` : `My last trip was to ${trip(earlier)}.`);
  const lines = (earlier ? [earlier] : told).map(({ entry }) => entry);
  const found = lines.length > 0 || towns.length > 0 || say.length > 1;
  return found ? { kind: 'answer', say: say.join(' '), from: lines.length ? 'trips' : 'photos', lines, rest: [], sure: true, apart: true } : { kind: 'unknown', why: say.join(' '), rest: [], sure: true };
}
