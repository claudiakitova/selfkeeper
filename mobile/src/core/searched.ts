// "What did I search for?", "What did I google in March 2021?", "Did I ever search for flights to Lisbon?", «Что я гуглила?»: my
// searches, the newest first. The copy from Google keeps them by month, so they are told by month, with no day. A search that
// fits the hard words (hushed.ts, gentle.ts, danger.ts) or says nothing everyday isn't listed: it is in My story, in its month.
//
// Phone-only.

import { tidy } from './again.ts';
import { careHidden, timesIn, words, type Entry, type Marks } from './ask.ts';
import { joined, monthTitle, MONTH_NAMES, thousands } from './dates.ts';
import { hurts, isDark } from './gentle.ts';
import type { LeadLife, Reply } from './lead.ts';
import { everyday, hushed, hushedIn, never, ofSomebody } from './hushed.ts';
import { ofPrivate } from './onscreen.ts';
import { HEAVY, mayMention, namesGone } from './thisday.ts';
import { noSearch } from './secret.ts';
import type { Mine } from './mine.ts';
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

/** Whether a line of mine is never listed. It reads it closely, which takes time, so only those an answer may name are looked at. */
export const hard = (text: string): boolean => hurts(text) || HEAVY.test(text) || /symptom|diagnos|antidepress|симптом|диагноз|антидепресс/iu.test(text) || isDark(text);

/** What tells of something hard or of what I would tell nobody, by its words alone. A search is a few words typed for nobody to see, so it is
 * held against more of them than a line I wrote. */
const ofHard = (query: string): boolean => hushed(query) || never(query) || ofPrivate(query) || HEAVY.test(query) || hurts(query);
export const hardSearch = (query: string): boolean => noSearch(query) || ofSomebody(query) || ofHard(query) || hard(query);
/** Whether a list may name it: the words for hard things are never all there, so it has to say something everyday too. */
export const listed = (query: string, isHard = hardSearch): boolean => everyday(query) && !isHard(query);

/** The people of a family by their word: "a husband" says who it is, and not that a search tells of leaving him. */
const FAMILY = '(?:husband|wife|spouse|partner|boyfriend|girlfriend|fiance|mom|mum|mommy|mother|dad|daddy|father|parents?|grand(?:ma|pa|mother|father|parents?|son|daughter)|granny|son|daughter|kids?|child|children|baby|brother|sister|uncle|aunt|cousin|nephew|niece|friends?|family|муж\\p{L}{0,2}|жен[ауые]|жену|женой|парн\\p{L}{1,2}|парень|девушк\\p{L}{1,2}|мам\\p{L}{1,2}|пап\\p{L}{1,2}|мать|матер\\p{L}{1,2}|отец|отц\\p{L}{1,2}|родител\\p{L}{1,3}|бабушк\\p{L}{1,2}|дедушк\\p{L}{1,2}|дед\\p{L}{0,2}|сын\\p{L}{0,2}|доч\\p{L}{1,4}|дет\\p{L}{1,2}|реб[её]н\\p{L}{1,3}|брат\\p{L}{0,2}|сестр\\p{L}{1,2}|тет\\p{L}{1,2}|дяд\\p{L}{1,2}|друг\\p{L}{0,2}|друз\\p{L}{1,3}|подруг\\p{L}{1,2})';
const FAMILY_RE = new RegExp(`(?<!\\p{L})${FAMILY}(?!\\p{L})`, 'gu');

/** Each word with a capital letter: a name is looked for as it is written, and searches are typed in small letters. */
const titled = (text: string): string => text.replace(/(?<!\p{L})\p{Ll}/gu, (letter) => letter.toUpperCase());
/** Whether a name in it is brought up by the question: nobody I keep out, and somebody who has died only when I name them. */
const namesFit = (mine: Mine, question: string, text: string): boolean => mayMention(mine, titled(text)) && (!namesGone(mine, titled(text)) || namesGone(mine, titled(question)));
/** A hard one is told only when I ask for that very thing by its word: "when was I looking into IVF". `what`: the thing asked for. */
function byItsWord(what: string, text: string): boolean {
  if (noSearch(text) || never(text) || isDark(text)) return false;
  const asked = what.replace(FAMILY_RE, ' ');
  const mine = hushedIn(asked);
  return [...hushedIn(text)].every((one) => mine.has(one)) && (mine.size > 0 || ofHard(asked) || !ofHard(text));
}

/** The same for a search, where "my" is me and "he" is somebody close; in the title of a video they are other people. */
const searchByItsWord = (what: string, query: string): boolean => (!ofSomebody(query) || ofSomebody(what) || hushed(what)) && byItsWord(what, query);

const named = new Map<string, boolean>(); // each search is looked at once: `hard` is slow, and this is asked again after every line I type
function mayBeNamed(query: string): boolean {
  const known = named.get(query);
  if (known !== undefined) return known;
  const may = listed(query);
  named.set(query, may);
  return may;
}
const calmOf = new WeakMap<Entry[], { said: string; out: Entry[] }>();
/** The lines of my life, where those of a month's searches name only what a list may. The same list for the same lines, so that what is
 * worked out from it is kept. */
export function calmed(all: Entry[], mine: Mine): Entry[] {
  const lead = 'Searched for ';
  const changed = new Map<Entry, string>();
  for (const entry of all) {
    if (entry.kind !== 'searches') continue;
    const queries = entry.text.slice(lead.length).split('; ');
    const kept = queries.filter((query) => mayBeNamed(query) && namesFit(mine, '', query));
    if (kept.length < queries.length) changed.set(entry, kept.join('; '));
  }
  if (!changed.size) return all;
  const said = [...changed.values()].join('\n');
  const had = calmOf.get(all);
  if (had?.said === said) return had.out;
  const out = all.flatMap((entry) => { const text = changed.get(entry); return text === undefined ? [entry] : text ? [{ ...entry, text: lead + text }] : []; });
  calmOf.set(all, { said, out });
  return out;
}

// "When was I looking for a sofa?" doesn't say that it was on the internet. My lines come first, and where they don't tell, my searches do.
const SEEKING = '(?:look(?:ing|ed)? (?:for|into)|looking at|look(?:ed)? at(?= (?:(?:the|a|some|cheap|new|used) )*(?:flights?|tickets?|prices?|hotels?|flats?|apartments?|houses?|rooms?|cars?|jobs?|courses?|schools?|phones?|laptops?))|search(?:ing|ed)? for|research(?:ing|ed)?|read(?:ing)? (?:up on|about)|shop(?:ping|ped)? (?:around )?for|compar(?:e|ed|ing)|(?:be |get |getting |got )?(?:interested in|curious about))';
const SEEKING_RU = '(?:искал[аи]?|узнавал[аи]?(?: про| о| об)?|читал[аи]? (?:про|об?)|интересовал(?:ась|ся|ись)|выбирал[аи]?|подбирал[аи]?|присматривал[аи]?(?:сь)?(?: к)?|изучал[аи]?|сравнивал[аи]?|смотрел[аи]?(?= (?:билет|рейс|цен|отел|гостиниц|квартир|вариант|расстояни)))';
const SOUGHT = [
  re(`(?:when|(?:in |around )?(?:what|which) (?:month|year)|how long ago|did|have|had) (?:was |were |did |have |had )?(?:i|we) (?:ever |first |last |start(?:ed)? |begin |began |really )*${SEEKING} (?<what>.+)`),
  re(`(?:когда|давно ли|в каком (?:году|месяце)) (?:я |мы )?(?:впервые |начал[аи]? |вообще )*${SEEKING_RU} (?<what>.+)`),
];
const SOUGHT_THEN = [
  re(`what (?:things |stuff |else )?(?:was|were) (?:i|we) (?:looking (?:for|at|into)|searching for|shopping for|reading about|interested in|curious about)(?: (?:online|on the internet))?(?<time>(?:,? ${TIME})+)`),
  re(`(?:что я (?:искал[аи]?|смотрел[аи]? в (?:интернете|сети))|чем я интересовал(?:ась|ся))(?<time>(?:,? ${TIME_RU})+)`),
];
/** "My keys", "him", "a way out", "love": looked for elsewhere, whatever a search with that word says. */
const NOT_ONLINE = /^(?:my|our|mine|him|her|them|you|me|it|this|that|someone|somebody|something|anything|everything|people|a way|ways?|love|мо[йяюеи]|моих|наш(?![её]?л)\p{L}*|сво\p{L}+|его|ее|их|тебя|кого|что|то|это|любовь)(?!\p{L})/u;
const ONLY_FAMILY = new RegExp(`^(?:(?:a|an|the|another|new|good|нов\\p{L}+) )?${FAMILY}$`, 'u'); // "a husband": somebody, whatever a search with that word says
const NEAR = 3; // months: one word alone in searches further apart is hardly one thing

/** The same from my searches, for a question that says I was looking for something and got nothing from my lines. It is told as a search, and
 * never answers what I have, what I am or where I was. */
export function soughtFor(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = tidy(question);
  const russian = +ru.isCyrillic(question);
  const time = SOUGHT_THEN[russian].exec(q)?.groups?.time;
  if (time) return told(aboutSearches(russian ? `что я гуглила${time}` : `what did i search for${time}`, life, marks));
  const what = searchedFor(SOUGHT[russian].exec(q)?.groups?.what ?? '');
  const n = words(what).length;
  if (!n || NOT_ONLINE.test(what) || ONLY_FAMILY.test(what) || timesIn(q, life.today).times.length) return null; // what is asked of one time only is for the line of that time
  if (life.people.some(({ name, group }) => !group && words(what).every((one) => words(name).includes(one)))) return null; // "when was I looking for Omar" is about him, and no film star
  const every = [...life.months ?? []].map(([month, { searches }]) => ({ month, searches })).sort((a, b) => (a.month < b.month ? -1 : 1));
  const at = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7));
  const found = having(what, every, careHidden(marks, question, life.today) as ((entry: Pick<Entry, 'day'>) => boolean) | null);
  if (!found.length || (n === 1 && at(found[found.length - 1].month) - at(found[0].month) > NEAR)) return null;
  const all = found.filter(({ query }) => namesFit(life.mine, question, query) && searchByItsWord(what, query));
  if (!all.length) return null;
  return whenEach(q, all, (query) => (russian ? `запрос «${query}»` : `searched for “${query}”`), (query) => (russian ? `«${query}»` : `for “${query}”`));
}

/** It can have been more than once: the first month and the last one, each with a name of its own. `all` begins with the oldest. */
function whenEach(q: string, all: { month: string; query: string }[], did: (query: string) => string, too: (query: string) => string, was = 'был'): Reply {
  const russian = ru.isCyrillic(q);
  const [first, last] = [all[0], all[all.length - 1]];
  const months = new Set(all.map(({ month }) => month)).size;
  const label = (month: string) => (russian ? `${ru.IN_MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)} года` : monthTitle(month));
  const latest = /\blast\b|последн/u.test(q);
  const one = latest || months === 1 || /^(?:did|have|had) |\b(?:first|start(?:ed)?|began|begin)\b|впервые|начал/u.test(q) ? (latest ? last : first) : null;
  const more = months > 2 ? (russian ? `, всего в ${months} ${ru.plural(months, 'месяце', 'месяцах', 'месяцах')}` : `, in ${months} different months in all`) : '';
  const say = one ? `${did(one.query)} ${russian ? was : 'in'} ${russian ? `в ${label(one.month)}` : label(one.month)}`
    : `${did(first.query)} ${russian ? 'в' : 'in'} ${label(first.month)} ${russian ? 'и' : 'and'} ${last.query === first.query ? '' : `${too(last.query)} `}${russian ? 'в' : 'in'} ${label(last.month)}${more}`;
  return { kind: 'answer', say: `${russian ? say[0].toUpperCase() + say.slice(1) : `I ${say}`}.`, from: 'data', lines: [], rest: [], sure: true, see: (one ?? first).month };
}

const VIDEO = '(?:youtube )?(?:video|clip|tutorial)s?';
const VIDEO_RU = '(?:видео|ролик\\p{L}{0,2}|видос\\p{L}{0,2})(?: на ютубе?)?';
const WATCHED = [
  re(`(?:(?:when|what month|what year|did|have) (?:did |have )?i (?:ever |first |last )*(?:watch(?:ed)?|see|saw|seen)|what (?:was|is|were)(?: the name of)?|what's|which (?:was|is)) (?:the |that |this |a |any |some |those |these )?${VIDEO} (?:(?:that )?i (?:watched|saw) )?(?:about|on|of|with|where|called) (?<what>.+?)(?: called| i (?:watched|saw))?`),
  re(`(?:когда я (?:впервые |в последний раз )?смотрел[аи]?|смотрел[аи]? ли я|как называл(?:ось|ся|ись)|что (?:это )?(?:было )?за) (?:это |то |тот )?${VIDEO_RU} (?:про|о|об|с|где) (?<what>.+)`),
];

/** "What was that video about sourdough?", "When did I watch a video about knots?": by what the videos I watched were called, when my lines don't
 * say. What a video is about says nothing of me, so no other question gets there. */
export function aboutVideo(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(q);
  const what = searchedFor(WATCHED[+russian].exec(q)?.groups?.what ?? '');
  if (!what || !life.videos?.size) return null;
  const hide = careHidden(marks, question, life.today) as ((entry: Pick<Entry, 'day'>) => boolean) | null;
  const every = [...life.videos].map(([month, called]) => ({ month, searches: called.map((one): [string, number] => [one, 1]) })).sort((a, b) => (a.month < b.month ? -1 : 1));
  const all = having(what, every, hide).filter(({ query }) => namesFit(life.mine, question, query) && byItsWord(what, query));
  if (!all.length) return null;
  if (/^(?:when|did|have|когда|смотрел)/u.test(q)) return whenEach(q, all, (query) => (russian ? `видео «${query}»` : `watched “${query}” on YouTube`), (query) => (russian ? `«${query}»` : `“${query}”`), 'было');
  const names = [...new Map(all.map((one) => [one.query, one])).values()].reverse();
  const [{ month }] = names;
  const list = names.slice(0, 3).map(({ query }) => (russian ? `«${query}»` : `“${query}”`));
  const more = names.length - list.length;
  const say = russian ? `На ютубе: ${ru.inWords(list)}.${more > 0 ? ` И ещё ${more}.` : ''}` : `On YouTube I watched ${joined(list)}.${more > 0 ? ` And ${more} more.` : ''}`;
  return { kind: 'answer', say, from: 'data', lines: [], rest: [], sure: true, see: month };
}
const told = (reply: Reply | null): Reply | null => (reply?.kind === 'answer' ? reply : null);

type Month = { month: string; searches: [string, number][] };
/** The searches with all of these words, in the order of the months. */
function having(what: string, every: readonly Month[], hide: ((entry: Pick<Entry, 'day'>) => boolean) | null): { month: string; query: string; times_: number }[] {
  const stems = words(what);
  return every.filter(({ month }) => !hide?.({ day: month })).flatMap(({ month, searches }) => searches.filter(([query]) => { const said = new Set(words(query)); return stems.every((stem) => said.has(stem)); }).map(([query, times_]) => ({ month, query, times_ })));
}

/** `isHard` is given by a test, to count how many searches are looked at. */
export function aboutSearches(question: string, life: LeadLife, marks: Marks, isHard: (query: string) => boolean = hardSearch): Reply | null {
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
    if (!words(what).length) return null;
    const named = having(what, every, hide);
    if (!named.length) return none(russian ? 'Таких слов в моих запросах здесь нет.' : 'No search of mine here has these words.');
    const those = dated && !VERY_FIRST.test(q) ? named.filter(({ month }) => inTime(month)) : named;
    if (!those.length) return none(russian ? `${during[0].toUpperCase()}${during.slice(1)} таких слов в моих запросах нет.` : `No search of mine from ${name} has these words.`);
    const may = (query: string) => namesFit(life.mine, question, query) && (!isHard(query) || searchByItsWord(what, query));
    if (asked?.many && those.every(({ query }) => may(query))) {
      const n = those.reduce((sum, { times_ }) => sum + times_, 0);
      const [newest, oldest] = [those[0].month, those[those.length - 1].month];
      if (russian) return answered(`${ru.thousandsRu(n)} ${ru.plural(n, 'раз', 'раза', 'раз')}: ${newest === oldest ? `в ${label(newest)}` : `первый в ${label(oldest)}, последний в ${label(newest)}`}.`, { see: newest });
      return answered(`${n === 1 ? 'Once' : n === 2 ? 'Twice' : `${thousands(n)} times`}, ${newest === oldest ? `in ${label(newest)}` : `first in ${label(oldest)} and last in ${label(newest)}`}.`, { see: newest });
    }
    const one = (/\blast\b|последн/u.test(q) ? those : those.reverse()).find(({ query }) => may(query));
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
    // of them stands out; where one of the first may not be named, or only from a time I handle with care, it isn't said which comes most.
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
    if (!first.every((query) => said.has(query) && listed(said.get(query)!, isHard) && namesFit(life.mine, question, query))) return inStory();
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
      if (namesFit(life.mine, question, search[0]) && listed(search[0], isHard)) queries.push(search);
    }
    if (queries.length) kind.push({ month, queries });
    if (kind.length > MONTHS_BELOW) break;
  }
  if (!kind.length) return inStory();
  const [newest, ...before] = kind;
  const shown = newest.queries.slice(0, 5).map(([query]) => query);
  const more_ = newest.queries.length > shown.length ? (russian ? ' И другие.' : ' And others.') : ''; // how many isn't said: not each of them may be named
  const one = (name !== null && from === until) || newest.month !== free[0].month; // the latest are later ones, when a month in between has none to name
  const say = russian
    ? `${one ? `Мои запросы в ${label(newest.month)}:` : `Мои последние запросы${name ? ` ${during}` : ''}, в ${label(newest.month)}:`} ${list(shown)}.${more_}`
    : `${one ? `In ${label(newest.month)} I searched for` : `My latest searches${name ? ` ${during}` : ' here'} are from ${name && /^\d{4}$/u.test(name) ? MONTH_NAMES[Number(newest.month.slice(5, 7)) - 1] : label(newest.month)}:`} ${list(shown)}.${more_}`;
  const lines = before.map(({ month, queries }): Entry => ({ day: month, kind: 'searches', text: `Searched for ${queries.slice(0, LISTED).map(([query]) => query).join('; ')}` }));
  return answered(say, { lines: lines.slice(0, 3), rest: lines.slice(3, MONTHS_BELOW), see: newest.month });
}
