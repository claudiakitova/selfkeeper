// "What did I search for?", "What did I google in March 2021?", "Did I ever search for flights to Lisbon?", «Что я гуглила?»: my
// searches, the newest first. The copy from Google keeps them by month, so they are told by month, with no day. A search that
// fits the hard words (gentle.ts, danger.ts) isn't listed: it is in My story, in its month.
//
// Phone-only.

import { tidy } from './again.ts';
import { careHidden, timesIn, words, type Entry, type Marks } from './ask.ts';
import { joined, monthTitle, MONTH_NAMES, thousands } from './dates.ts';
import { hurts, isDark } from './gentle.ts';
import type { LeadLife, Reply } from './lead.ts';
import { HEAVY } from './thisday.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(`^${text}$`, 'u');
const VERB = '(?:search(?:ed|ing)?(?: for)?|googl(?:e|ed|ing)|look(?:ed|ing)? (?:up|for online|for on the internet))';
const WEB = '(?: (?:on|in) (?:google|the internet|the web|internet|my phone)| online)?';
const MOST = '(?:,? (?<most>(?:the )?most(?: often)?)|,? (?:lately|recently|last|before|again|so far))?';
const TIME = `(?:in|on|at|from|during|over|for|of|last|this|the|past|early|late|mid|year|month|week|weekend|spring|summer|autumn|fall|winter|yesterday|today|back|and|to|\\d{1,2}(?:st|nd|rd|th)?,?|(?:19|20)\\d\\d|${MONTH_NAMES.map((name) => name.toLowerCase()).join('|')}|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)`;
const TIME_RU = '(?:в|во|на|за|с|по|и|этом|прошлом|прошлый|этот|прошлой|прошлую|году|год|года|месяце|месяц|неделе|неделю|весной|летом|осенью|зимой|вчера|сегодня|\\d{1,2}|(?:19|20)\\d\\d|(?:январ|феврал|март|апрел|ма|июн|июл|август|сентябр|октябр|ноябр|декабр)\\p{L}{0,2})';
const WHAT = [
  re(`(?:what|what all|what things|which things|what stuff)(?: else)? (?:did|have|was|had|do|were) (?:i|we) (?:been )?(?:last |usually |even |just )?${VERB}${WEB}${MOST}(?<time>(?:,? ${TIME})*)`),
  re(`(?:(?:show(?: me)?|list|see|what (?:are|were|is|was)|what's|tell me) )?(?:all )?(?:of )?my (?:(?:last|latest|recent|old|google|web|internet|online) )*(?:searches|search history|search|google history)(?<time>(?:,? ${TIME})*)`),
  re(`what(?:'s| is| was) the (?:last|latest) thing (?:that )?i ${VERB}${WEB}(?<time>)`),
  re(`(?:(?:show(?: me)?|list|what (?:are|were|is|was)|what's|tell me) )?my (?<most>(?:most|top)(?: (?:common|frequent|repeated|often))?) (?:(?:google|web|internet|online) )?search(?:es)?(?<time>(?:,? ${TIME})*)`),
];
const GOOGLED = '(?:искал[аи]?|гугл(?:ил[аи]?|ю)|загугл\\p{L}+|погугл\\p{L}+|забивал[аи]?)';
const WEB_RU = '(?: (?:в|на) (?:гугле|google|интернете|сети|поиске|поисковике))?';
const WHAT_RU = [
  re(`что (?:я |мы )?(?<most>(?:чаще|больше) всего) ${GOOGLED}${WEB_RU}(?<time>(?:,? ${TIME_RU})*)`),
  re(`что (?:я |мы )?(?:в последний раз |обычно |раньше )?${GOOGLED}${WEB_RU}(?<most> (?:чаще|больше) всего)?(?:,? (?:в последнее время|недавно|в последний раз))?(?<time>(?:,? ${TIME_RU})*)`),
  re(`(?:покажи |какие (?:были |у меня )?)?(?:мои )?(?:последние )?(?:поисковые запросы|запросы в (?:гугл\\p{L}?|google|поиске)|мои запросы|история поиска)(?<time>(?:,? ${TIME_RU})*)`),
];
const ONE = [
  re(`(?:when|what day|did|have|(?<many>how (?:many times|often))|when was the (?:first|last) (?:time|day)(?: (?:that|when))?) (?:(?:did|have) )?i (?:ever |first |last |already |even |really )*(?:search(?:ed)?(?: for)?|googled?|look(?:ed)? up) (?!(?:to|from|at|and|into|in)(?!\\p{L}))(?<what>.+?)(?: online| on google)?`),
  re(`(?:когда |искал[аи]? ли |(?<many>сколько раз ))?(?:я )?(?:когда-нибудь |в первый раз |впервые |в последний раз |хоть раз )?${GOOGLED} (?<what>.+?)`),
];
/** What a question about a search ends with, and no search does: "a cello for the first time", «виолончель в последний раз». */
const NOT_SEARCHED = /(?:^|[ ,]+)(?:for (?:the|my) (?:very )?(?:first|last) time|the (?:very )?(?:first|last) time|most recently|ever|at all|before|already|again|(?:в|за) (?:самый )?(?:первый|последний) раз|впервые|когда-нибудь|когда-либо|хоть раз|вообще|раньше)$/u;
/** What it begins with: «искала ли я вообще цитру». */
const NOT_YET_SEARCHED = /^(?:(?:ли|я|вообще|когда-нибудь|когда-либо|хоть раз|уже|раньше|ever|even|already) )+/u;
function searchedFor(what: string): string {
  let said = what.replace(NOT_YET_SEARCHED, '');
  while (NOT_SEARCHED.test(said)) said = said.replace(NOT_SEARCHED, '');
  return said;
}

/** What was searched for and when: "the cello in 2024", «виолончель в 2024 году». */
const IN_A_TIME = [re(`(?<what>.+?)(?<time>(?:,? (?:between|since|until|before|after|${TIME}))+)`), re(`(?<what>.+?)(?<time>(?:,? (?:между|до|после|${TIME_RU}))+)`)];
/** "Did I search for it for the first time in 2024?" is about the very first one, whenever it was. */
const VERY_FIRST = /^(?:did|have) .*(?<!\p{L})(?:for the (?:very )?first time|first (?:search|googl|look))|^искал[аи]? ли .*(?<!\p{L})(?:впервые|в (?:самый )?первый раз)/u;

const LISTED = 12; // searches of a month in one line
const MONTHS_BELOW = 9; // lines under the answer

/** Whether a search is never listed. It reads one search closely, which takes time: a life has tens of thousands of them, so only those
 * an answer may name are looked at. */
export const hard = (query: string): boolean => hurts(query) || HEAVY.test(query) || /symptom|diagnos|antidepress|симптом|диагноз|антидепресс/iu.test(query) || isDark(query);

/** `isHard` is given by a test, to count how many searches are looked at. */
export function aboutSearches(question: string, life: LeadLife, marks: Marks, isHard: (query: string) => boolean = hard): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const all = (russian ? WHAT_RU : WHAT).map((one) => one.exec(q)?.groups).find(Boolean);
  const asked = all ? null : ONE[+russian].exec(q)?.groups;
  const said = asked ? IN_A_TIME[+russian].exec(asked.what)?.groups : null;
  const dated = said && timesIn(said.time, life.today).times.length === 1 ? said : null;
  const what = asked ? searchedFor(dated?.what ?? asked.what) : null;
  if ((!all && !what) || !life.months) return null;
  // "lately" is what the newest of them are
  const { times, vague } = timesIn(q.replace(/(?<!\p{L})(?:lately|recently|недавно|в последнее время)(?!\p{L})/gu, ' '), life.today);
  if (times.length > 1 || vague || (all?.time?.trim() && !times.length)) return null;
  const hide = careHidden(marks, question, life.today) as ((entry: Pick<Entry, 'day'>) => boolean) | null;
  const answered = (say: string, more: Partial<Extract<Reply, { kind: 'answer' }>> = {}): Reply => ({ kind: 'answer', say, from: 'data', lines: [], rest: [], sure: true, ...more });
  const none = (why: string, more: Partial<Extract<Reply, { kind: 'unknown' }>> = {}): Reply => ({ kind: 'unknown', why, rest: [], sure: true, ...more });
  const every = [...life.months].filter(([, view]) => view.searches.length).sort(([a], [b]) => (a < b ? 1 : -1)).map(([month, view]) => ({ month, searches: view.searches }));
  if (!every.length) return all ? none(russian ? 'Моих поисковых запросов здесь пока нет.' : 'My searches aren’t here yet.', { more: true }) : null;
  const label = (month: string) => (russian ? `${ru.IN_MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)} года` : monthTitle(month));
  const quote = (query: string) => (russian ? `«${query}»` : `“${query}”`);
  const list = (some: string[]) => (russian ? ru.inWords(some.map(quote)) : joined(some.map(quote)));

  const [name, from, until] = times[0] ?? [null, 0, 9999 * 12];
  const at = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
  const inTime = (month: string) => at(month) >= from && at(month) <= until;
  const during = russian ? ru.during(from, until) : `${/ to /u.test(name ?? '') ? 'from' : 'in'} ${name}`;

  if (what) {
    // "Did I search for flights to Lisbon?": a search with all of these words
    const stems = words(what);
    if (!stems.length) return null;
    const named = every.flatMap(({ month, searches }) => searches.filter(([query]) => { const said = new Set(words(query)); return stems.every((stem) => said.has(stem)); }).map(([query, times_]) => ({ month, query, times_ }))).filter(({ month }) => !hide?.({ day: month }));
    if (!named.length) return none(russian ? 'Таких слов в моих запросах здесь нет.' : 'No search of mine here has these words.');
    const those = dated && !VERY_FIRST.test(q) ? named.filter(({ month }) => inTime(month)) : named;
    if (!those.length) return none(russian ? `${during[0].toUpperCase()}${during.slice(1)} таких слов в моих запросах нет.` : `No search of mine from ${name} has these words.`);
    if (asked?.many && !those.some(({ query }) => isHard(query))) {
      const n = those.reduce((sum, { times_ }) => sum + times_, 0);
      const [newest, oldest] = [those[0].month, those[those.length - 1].month];
      if (russian) return answered(`${ru.thousandsRu(n)} ${ru.plural(n, 'раз', 'раза', 'раз')}: ${newest === oldest ? `в ${label(newest)}` : `первый в ${label(oldest)}, последний в ${label(newest)}`}.`, { see: newest });
      return answered(`${n === 1 ? 'Once' : n === 2 ? 'Twice' : `${thousands(n)} times`}, ${newest === oldest ? `in ${label(newest)}` : `first in ${label(oldest)} and last in ${label(newest)}`}.`, { see: newest });
    }
    const one = (/\blast\b|последн/u.test(q) ? those : those.reverse()).find(({ query }) => !isHard(query));
    if (!one) return none(russian ? 'Мои запросы здесь есть в «Моей истории», по месяцам.' : 'My searches are in My story, month by month.');
    return answered(russian ? `Запрос ${quote(one.query)} был в ${label(one.month)}.` : `I searched for ${quote(one.query)} in ${label(one.month)}.`, { see: one.month });
  }

  const then = every.filter(({ month }) => inTime(month));
  if (!then.length) return none(russian ? `Поисковых запросов ${during} здесь нет.` : `No search of mine from ${name} is here.`);
  const free = then.filter(({ month }) => !hide?.({ day: month }));
  if (!free.length) return none(russian ? 'Это относится ко времени, к которому я отношусь бережно. Оно в «Моей истории».' : 'That is from a time I handle with care. It is in My story.');
  const during_ = name ? ` ${during}` : '';
  const inStory = () => none(russian ? `Мои запросы ${name ? during : 'здесь'} есть в «Моей истории», по месяцам.` : `My searches${during_} are in My story, month by month.`);
  if (all?.most) {
    // Counted over all of that time, and only the first are looked at. Two or three that tie are all named, more than that and none
    // of them stands out; where one of the first is a hard one, or only from a time I handle with care, it isn't said which comes most.
    const n = new Map<string, number>();
    for (const { searches } of then) for (const [query, times_] of searches) n.set(query.toLowerCase(), (n.get(query.toLowerCase()) ?? 0) + times_);
    let most = 0;
    for (const count of n.values()) if (count > most) most = count;
    const first = [...n].filter(([, count]) => count === most).map(([query]) => query);
    const often = russian ? `${most} ${ru.plural(most, 'раз', 'раза', 'раз')}` : most === 2 ? 'twice' : `${most} times`;
    if (first.length > 3) {
      if (most === 1) return answered(russian ? `Ни один запрос${during_} не выделяется: каждый был один раз.` : `No search stands out${during_}: each is here once.`);
      return answered(russian ? `Ни один запрос${during_} не выделяется: ${first.length} ${ru.plural(first.length, 'запрос', 'запроса', 'запросов')} по ${often}.` : `No search stands out${during_}: ${first.length} of them come ${often} each.`);
    }
    // as I typed it, the newest spelling
    const said = new Map<string, string>();
    for (const { searches } of free) for (const [query] of searches) { const low = query.toLowerCase(); if (first.includes(low) && !said.has(low)) said.set(low, query); }
    if (!first.every((query) => said.has(query) && !isHard(said.get(query)!))) return inStory();
    if (most > 1) {
      const names = list(first.map((query) => said.get(query)!));
      if (first.length > 1) return answered(russian ? `Чаще всего${during_}: ${names}, по ${often}.` : `${names} come most${during_}, ${often} each.`);
      return answered(russian ? `Чаще всего${during_}: ${names}, ${often}.` : `${names} comes most${during_}, ${often}.`);
    }
  }
  // from the newest month on, until there is enough to tell: all of the first month, which is counted, then a dozen of each of nine more
  const kind: { month: string; queries: [string, number][] }[] = [];
  for (const { month, searches } of free) {
    const queries: [string, number][] = [];
    for (const search of searches) {
      if (kind.length && queries.length === LISTED) break;
      if (!isHard(search[0])) queries.push(search);
    }
    if (queries.length) kind.push({ month, queries });
    if (kind.length > MONTHS_BELOW) break;
  }
  if (!kind.length) return inStory();
  const [newest, ...before] = kind;
  const shown = newest.queries.slice(0, 5).map(([query]) => query);
  const more = newest.queries.length - shown.length;
  const more_ = more > 0 ? (russian ? ` И ещё ${more}.` : ` And ${more} more.`) : '';
  const one = name !== null && from === until;
  const say = russian
    ? `${one ? `Мои запросы в ${label(newest.month)}:` : `Мои последние запросы${name ? ` ${during}` : ''}, в ${label(newest.month)}:`} ${list(shown)}.${more_}`
    : `${one ? `In ${label(newest.month)} I searched for` : `My latest searches${name ? ` ${during}` : ' here'} are from ${name && /^\d{4}$/u.test(name) ? MONTH_NAMES[Number(newest.month.slice(5, 7)) - 1] : label(newest.month)}:`} ${list(shown)}.${more_}`;
  const lines = before.map(({ month, queries }): Entry => ({ day: month, kind: 'searches', text: `Searched for ${queries.slice(0, LISTED).map(([query]) => query).join('; ')}` }));
  return answered(say, { lines: lines.slice(0, 3), rest: lines.slice(3, MONTHS_BELOW), see: newest.month });
}
