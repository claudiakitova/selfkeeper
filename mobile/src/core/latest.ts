// "Last book I read", "which film did I watch last", «какую книгу я читала последней», «моя последняя заметка»: the last or the first
// of a kind, by its day. The search takes "last" out of a question, since it would find every "last message", and what was left
// found the oldest book as well as the newest; in some word orders it was the oldest that was said.
//
// Only the bare question is read: "the last book Leo read" and "the last book about Japan" are other questions. Books and shows can
// have no date here, so a first one is only the first that has a date. Places and searches have their own answers (answers.ts,
// searched.ts): the question is put the way those read it.
//
// In English and Russian. Phone-only.

import { quote, tellable, tidy } from './again.ts';
import { careHidden, timesIn, type Entry, type Marks } from './ask.ts';
import { joined, monthTitle, when } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import { hard } from './searched.ts';
import * as ru from './words.ts';

type Kind = 'book' | 'show' | 'photo' | 'note' | 'post' | 'diary' | 'place' | 'search';
const LAST = '(?:last|latest|newest|most recent)';
const FIRST = '(?:first|earliest|oldest)';
const TIME = '(?<time>(?:,? (?:in|from|of|last|this|the|year|spring|summer|autumn|fall|winter|january|february|march|april|may|june|july|august|september|october|november|december|(?:19|20)\\d\\d))*)';
const NUMBERS = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const NUMBERS_RU = ['два|две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять'];
const COUNT = `(?:${NUMBERS.join('|')}|[2-9]|10|few|couple(?: of)?)`;
const COUNT_RU = `(?:${NUMBERS_RU.join('|')}|[2-9]|10|несколько|пару?)`;
/** What each kind is called, and what I do with it. */
const THINGS: [Kind, thing: string, did: string][] = [
  ['book', '(?:book|novel)s?', '(?:read|finish(?:ed)?|finished reading)'],
  ['show', '(?:(?:tv )?(?:show|series)s?|(?:netflix )?(?:film|movie)s?|episodes?|thing on netflix)', '(?:watch(?:ed)?|saw|see|seen|finish(?:ed)?)'],
  ['photo', '(?:photo|picture|pic|photograph)s?', '(?:take|took|taken|made)'],
  ['note', 'notes?', '(?:write|wrote|written|made|make|took|take)'],
  ['post', '(?:(?:facebook|instagram|x|twitter|vk) )?posts?', '(?:write|wrote|written|made|make|post|posted|share|shared|publish(?:ed)?)'],
  ['diary', '(?:diary|journal) (?:entry|entries|page)', '(?:write|wrote|written|made|make)'],
  ['place', '(?:place|city|town|country)', '(?:visit(?:ed)?|went to|go to|travel(?:l?ed)? to|was in|been to|have been to|flew to)'],
  ['search', '(?:(?:google|web) )?search(?:es)?|things?|query', '(?:search(?:ed)?(?: for| on google)?|google[d]?|look(?:ed)? up)'],
];
const BARE = '(?:what|which)';
const patterns = THINGS.map(([kind, thing, did]) => [kind, [
  // "last book I read", "what was my latest book"
  new RegExp(`^(?:(?:${BARE}|when)(?:'s| is| was| are| were)? )?(?:show(?: me)? )?(?:the |my )?(?:very )?(?:(?<last>${LAST})|(?<first>${FIRST})) (?:(?<many>${COUNT}) )?(?:${kind === 'search' ? thing.replace('|things?', '') : thing})(?: (?:that )?(?:i|i've|i have|i had)(?: ever)? ${did})?${TIME}$`, 'u'),
  // "which book did I read last", "what book I read last"
  new RegExp(`^${BARE} (?:${thing}) (?:did |have )?i (?:ever )?${did} (?:(?<last>last|most recently)|(?<first>first))${TIME}$`, 'u'),
  ...(kind === 'search' ? [new RegExp(`^(?:${BARE}(?:'s| is| was) )?(?:the |my )?(?:very )?(?:(?<last>${LAST})|(?<first>${FIRST})) thing (?:that )?i(?:'ve| have)? ${did}${TIME}$`, 'u')] : []),
]] as const);
/** "What did I read last?": the verb says what. */
const SAID: [Kind, RegExp][] = [
  ['book', new RegExp(`^what did i (?:read|finish reading) (?:(?<last>last|most recently)|(?<first>first))${TIME}$`, 'u')],
  ['show', new RegExp(`^what did i watch (?:on netflix )?(?:(?<last>last|most recently)|(?<first>first))${TIME}$`, 'u')],
  ['post', new RegExp(`^what did i post (?:(?<last>last|most recently)|(?<first>first))${TIME}$`, 'u')],
  ['photo', new RegExp(`^when (?:did i (?:last take|take (?:my|the) (?<last>${LAST})) (?:a )?(?:photo|picture)?|was (?:my|the) ${LAST} (?:photo|picture)(?: taken)?)$`, 'u')],
  // "When did I last write in my diary?", "When was the last time I read a book?"
  ...([['diary', 'write (?:anything |something )?in (?:my |the )?(?:diary|journal)', 'wrote (?:anything |something )?in (?:my |the )?(?:diary|journal)'], ['note', '(?:write|make|take) a note', '(?:wrote|made|took) a note'], ['post', '(?:post|(?:write|make|share) a post)(?: anything| something)?', '(?:posted|(?:wrote|made|shared) a post)(?: anything| something)?'],
    ['book', '(?:read|finish) (?:a|any) (?:book|novel)', '(?:read|finished) (?:a|any) (?:book|novel)'], ['show', '(?:watch|see) (?:a|any) (?:film|movie|show|series)', '(?:watched|saw) (?:a|any) (?:film|movie|show|series)'], ['photo', 'take (?:a|any) (?:photo|picture|pic)', 'took (?:a|any) (?:photo|picture|pic)']] as [Kind, string, string][])
    .map(([kind, now, then]): [Kind, RegExp] => [kind, new RegExp(`^when (?:did i (?<last>last) ${now}|was the (?<last2>last) time (?:that )?i ${then})$`, 'u')]),
];

const LAST_RU = 'последн(?:яя|юю|ей|ий|им|ее|его|ие|их)';
const FIRST_RU = 'перв(?:ая|ую|ой|ый|ым|ое|ого|ые|ых)';
const TIME_RU = '(?<time>(?: (?:в|во|за|на|из|прошл\\p{L}+|эт\\p{L}+|год\\p{L}*|январ\\p{L}|феврал\\p{L}|март\\p{L}?|апрел\\p{L}|ма[йея]|июн\\p{L}|июл\\p{L}|август\\p{L}?|(?:сент|окт|но|дек)\\p{L}*бр\\p{L}|зимой|весной|летом|осенью|(?:19|20)\\d\\d))*)';
const THINGS_RU: [Kind, thing: string, did: string][] = [
  ['book', '(?:книг[аиуе]?|книж\\p{L}+|роман)', '(?:(?:про|до)?читал[аи]?|прочл[аи]|прочел|(?:про|до)?читанн\\p{L}+)'],
  ['show', '(?:фильм\\p{L}*|сериал\\p{L}*|кино|сери[яюи])', '(?:(?:по|до|про)?смотрел[аи]?|(?:по|про)смотренн\\p{L}+|видел[аи]?)'],
  ['photo', '(?:фото|фотк\\p{L}+|фотографи\\p{L}+|снимок|снимк\\p{L}+)', '(?:с?делал[аи]?|снял[аи]?|снимал[аи]?|сфотографировал[аи]?|сделанн\\p{L}+)'],
  ['note', '(?:заметк\\p{L}+)', '(?:(?:на|за)?писал[аи]?|с?делал[аи]?|написанн\\p{L}+)'],
  ['post', '(?:пост\\p{L}{0,2}|публикаци\\p{L}+)', '(?:(?:на|за)?писал[аи]?|(?:за)?постил[аи]?|опубликовал[аи]?|выложил[аи]?)'],
  ['diary', '(?:запис\\p{L}{1,2} в дневнике)', '(?:с?делал[аи]?|написал[аи]?)'],
  ['place', '(?:место|город|стран[ауеы])', '(?:посетил[аи]?|посещал[аи]?|(?:по|с)?ездил[аи]?|летал[аи]?|(?:по)?был[аи]?|побывал[аи]?)'],
  ['search', '(?:(?:поисков\\p{L}+ )?(?:запрос\\p{L}{0,2}|поиск\\p{L}{0,2}))', '(?:(?:по)?искал[аи]?|гуглил[аи]?|погуглил[аи]?)'],
];
const HOW_RU = '(?:как(?:ая|ой|ое|ие|ую|им)|что за)';
const patternsRu = THINGS_RU.map(([kind, thing, did]) => [kind, [
  // «какая последняя книга», «моя последняя прочитанная книга», «последняя книга, которую я прочитала»
  new RegExp(`^(?:(?:${HOW_RU}|покажи|когда)(?: был[аои]?)? )?(?:мо[йяеию]\\p{L}* |у меня )?(?:(?:был[аои]? )?сам\\p{L}+ )?(?:(?<last>${LAST_RU})|(?<first>${FIRST_RU})) (?:(?<many>${COUNT_RU}) )?(?:${did} (?:мной )?)?${thing}(?: ${did})?(?:,? (?:котор\\p{L}+ |что )?я ${did})?${TIME_RU}$`, 'u'),
  // «какую книгу я читала последней», «какую последнюю книгу я прочитала»
  new RegExp(`^${HOW_RU} (?:(?<last>${LAST_RU}) )?${thing} я (?:(?<last2>${LAST_RU}|в последний раз|последний раз) )?${did}(?: (?<last3>${LAST_RU}|в последний раз|последний раз))?${TIME_RU}$`, 'u'),
  new RegExp(`^${HOW_RU} (?:(?<first>${FIRST_RU}) )?${thing} я (?:(?<first2>${FIRST_RU}) )?${did}(?: (?<first3>${FIRST_RU}))?${TIME_RU}$`, 'u'),
  ...(kind === 'place' ? [new RegExp(`^в как(?:ой|ом) ${thing} я (?:в )?(?:(?<last>последний)|(?<first>первый)) раз ${did}$|^в как(?:ой|ом) ${thing} я ${did} (?:в )?(?:(?<last2>последний)|(?<first2>первый)) раз$`, 'u')] : []),
]] as const);
const SAID_RU: [Kind, RegExp][] = ([['book', '(?:про)?читал[аи]?|прочл[аи]|прочел'], ['show', '(?:по)?смотрел[аи]?'], ['post', '(?:за)?постил[аи]?|выложил[аи]?|опубликовал[аи]?'], ['search', '(?:по)?искал[аи]?|(?:по)?гуглил[аи]?']] as [Kind, string][])
  .map(([kind, did]) => [kind, new RegExp(`^что я (?:(?:(?<last>последн(?:им|ее)|(?:в )?последний раз)|(?<first>перв(?:ым|ое)|(?:в )?первый раз|впервые)) (?:${did})|(?:${did}) (?:(?<last2>последн(?:им|ее)|(?:в )?последний раз)|(?<first2>перв(?:ым|ое)|(?:в )?первый раз|впервые)))${TIME_RU}$`, 'u')]);
/** «Когда я последний раз писала в дневник?», «Когда я последний раз читала книгу?» */
SAID_RU.push(...([['diary', 'писал[аи]? (?:что-нибудь |что-то )?в дневник\\p{L}?'], ['note', 'писал[аи]? заметк\\p{L}+|делал[аи]? заметк\\p{L}+'], ['post', '(?:постил[аи]?|выкладывал[аи]?|писал[аи]? пост)(?: что-нибудь| что-то)?'], ['book', '(?:про)?читал[аи]? (?:книг\\p{L}+|роман)'], ['show', '(?:по)?смотрел[аи]? (?:фильм|кино|сериал)'], ['photo', '(?:(?:с?делал|снимал)[аи]? (?:фото\\p{L}*|фотк\\p{L}+|снимок|снимки)|фотографировал[аи]?)']] as [Kind, string][])
  .map(([kind, did]): [Kind, RegExp] => [kind, new RegExp(`^когда (?:я )?(?<last>(?:в )?последний раз) (?:я )?(?:${did})$`, 'u')]));

/** "five" and «пять» as 5; "few" as 3. */
function howMany(word: string): number {
  const at = Math.max(NUMBERS.indexOf(word), NUMBERS_RU.findIndex((one) => one.split('|').includes(word)));
  return at >= 0 ? at + 2 : Number(word) || 3;
}
type Asked = { kind: Kind; last: boolean; time: string; /** "the last books I read", "my last 5 books": how many of them, or 0 for one */ some: number };
const SOME = /(?<!\p{L})(?:(?:book|novel|show|film|movie|episode)s|книги|книг|фильмы|фильмов|сериалы|сериалов|серии)(?!\p{L})/u;
/** What the question asks for: of which kind, and the last or the first of it. */
function askedLast(question: string): Asked | null {
  const q = tidy(question).replace(/,(?= (?:котор|что|which|that))/gu, '');
  const russian = ru.isCyrillic(question);
  if (!(russian ? /последн|перв/u : /last|latest|newest|recent|first|earliest|oldest/u).test(q)) return null;
  const all: (readonly [Kind, readonly RegExp[]])[] = russian ? [...patternsRu, ...SAID_RU.map(([kind, one]) => [kind, [one]] as const)] : [...patterns, ...SAID.map(([kind, one]) => [kind, [one]] as const)];
  for (const [kind, some] of all) for (const one of some) {
    const found = one.exec(q)?.groups;
    if (!found) continue;
    const said = Object.entries(found).filter(([name, value]) => value && name !== 'time' && name !== 'many').map(([name]) => name);
    if (!said.length && kind !== 'photo') continue;
    return { kind, last: !said.some((name) => name.startsWith('first')), time: found.time?.trim() ?? '', some: found.many ? howMany(found.many) : SOME.test(q) ? 3 : 0 };
  }
  return null;
}

/** "The last country I visited", "last thing I googled" as the rest of Ask reads it: "Where did I go last?", "What did I search last?" */
export function asLast(question: string): string {
  const asked = askedLast(question);
  if (!asked || asked.time) return question;
  const russian = ru.isCyrillic(question);
  if (asked.kind === 'place') return russian ? `Куда я ездила в ${asked.last ? 'последний' : 'первый'} раз?` : `Where did I go ${asked.last ? 'last' : 'first'}?`;
  if (asked.kind === 'search' && asked.last) return russian ? 'Что я искала в последнее время?' : 'What did I search last?';
  return question;
}

const NAMES: Record<'book' | 'show' | 'photo' | 'note' | 'post' | 'diary', [one: string, several: string, ruOne: [last: string, first: string], ruSeveral: [last: string, first: string]]> = {
  book: ['book', 'books', ['Последняя книга', 'Первая книга'], ['Последние книги', 'Первые книги']],
  show: ['show or movie', 'shows and movies', ['Последний сериал или фильм', 'Первый сериал или фильм'], ['Последние сериалы и фильмы', 'Первые сериалы и фильмы']],
  photo: ['photo', 'photos', ['Последнее фото', 'Первое фото'], ['Последние фото', 'Первые фото']],
  note: ['note', 'notes', ['Последняя заметка', 'Первая заметка'], ['Последние заметки', 'Первые заметки']],
  post: ['post', 'posts', ['Последний пост', 'Первый пост'], ['Последние посты', 'Первые посты']],
  diary: ['diary entry', 'diary entries', ['Последняя запись в дневнике', 'Первая запись в дневнике'], ['Последние записи в дневнике', 'Первые записи в дневнике']],
};
const FROM = { book: 'data', show: 'data', photo: 'photos', note: 'note', post: 'post', diary: 'diary' } as const;
const OF: Record<'photo' | 'note' | 'post' | 'diary', (kind: string) => boolean> = { photo: (kind) => kind === 'photos', note: (kind) => kind === 'my note' || kind === 'Keep note', post: (kind) => kind.endsWith(' post'), diary: (kind) => kind === 'diary' };
const at = (day: string, russian: boolean) => (russian ? ru.date(when(day)) : day.length === 7 ? monthTitle(day) : when(day));
const byDay = (last: boolean) => (a: { day: string }, b: { day: string }) => (a.day === b.day ? 0 : (a.day < b.day) === last ? 1 : -1);

/** The last or the first book, show, photo, note or post there is. */
export function aboutLatest(question: string, life: LeadLife, marks: Marks): Reply | null {
  const asked = askedLast(question);
  if (!asked || asked.kind === 'place' || asked.kind === 'search') return null;
  const { kind, last, time, some } = asked;
  const russian = ru.isCyrillic(question);
  const { times, vague } = timesIn(time, life.today);
  if (vague || times.length > 1 || (time && !times.length)) return null;
  const [within] = times;
  const [first_, end_] = within ? [within[1], within[2]] : [0, Infinity];
  const month = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7) || 1) - 1;
  const inTime = (day: string) => day <= `${life.today}~` && (!within || (month(day) >= first_ && (day.length === 4 ? month(day) + 11 : month(day)) <= end_));
  const [one, several, ruOne, ruSeveral] = NAMES[kind];
  const answered = (say: string, lines: Entry[], day?: string): Reply => ({ kind: 'answer', say, from: FROM[kind], lines: lines.slice(0, 3), rest: lines.slice(3, 30), sure: true, ...(day?.length === 10 ? { day } : {}) });
  const during = !within ? '' : russian ? ` ${ru.during(first_, end_)}` : ` ${within[0].includes(' to ') ? 'from' : 'in'} ${within[0]}`;
  const head = (n: number, dated: boolean) => (russian
    ? `${(n > 1 ? ruSeveral : ruOne)[last ? 0 : 1]}${dated ? ' с датой' : ''}${during || ' здесь'}`
    : `The ${last ? 'last' : 'first'} ${n > 1 ? several : one}${dated ? ' with a date' : ''}${during || ' here'} ${within ? (n > 1 ? 'were' : 'was') : n > 1 ? 'are' : 'is'}`);
  if (kind === 'book' || kind === 'show') {
    if (!life.titles) return null;
    const shows = kind === 'show';
    const every = life.titles.dated.filter((item) => item.shows === shows && inTime(item.day)).sort(byDay(last));
    if (!every.length) return null;
    const lines = life.found.filter((entry) => entry.kind === (shows ? 'watched' : 'book read') && inTime(entry.day)).sort(byDay(last));
    const undated = within ? 0 : life.titles.undated.filter((item) => item.shows === shows && !every.some(({ title }) => title === item.title)).length;
    const each = every.filter(({ title }, i) => every.findIndex((item) => item.title === title) === i); // seen again two years later is one show
    if (some && each.length > 1 && each[0].day !== each[1].day) {
      const told = each.slice(0, some).map(({ title, day }) => (russian ? `«${title}», ${at(day, true)}` : `${title}, ${at(day, false)}`));
      return answered(russian ? `${head(2, !last && undated > 0)}: ${told.join('; ')}.` : `${head(2, !last && undated > 0)} ${told.slice(0, -1).join('; ')}; and ${told[told.length - 1]}.`, lines);
    }
    const of = every.filter(({ day }) => day === every[0].day).map(({ title }) => title);
    const by = of.length === 1 ? lines.find((entry) => entry.day === every[0].day && entry.text.startsWith(of[0]))?.by : undefined;
    const names = of.slice(0, 5).map((title) => (russian ? `«${title}»` : title));
    const more = of.length > names.length ? (russian ? ` И ещё ${of.length - names.length}.` : ` And ${of.length - names.length} more.`) : '';
    const none = !undated ? '' : russian ? ` Без даты ещё ${undated}.` : ` ${undated} more ${undated === 1 ? 'has' : 'have'} no date.`;
    const dated = !last && undated > 0;
    return answered(russian ? `${head(of.length, dated)}: ${ru.inWords(names)}${by ? `, ${by}` : ''}, ${at(every[0].day, true)}.${more}${none}` : `${head(of.length, dated)} ${joined(names)}${by ? ` by ${by}` : ''}, ${at(every[0].day, false)}.${more}${none}`, lines, of.length === 1 ? every[0].day : undefined);
  }
  const hide = careHidden(marks, question, life.today);
  const every = life.found.filter((entry) => OF[kind](entry.kind) && inTime(entry.day)).sort(byDay(last));
  if (kind === 'photo') {
    const top = every.find((entry) => !hide?.(entry));
    if (!top) return null;
    const towns = (/, taken in (.+)$/u.exec(top.text)?.[1] ?? '').split(', ').map((town) => town.replace(/ \([\d,]+\)$/u, '')).filter(Boolean).slice(0, 3);
    return answered(russian ? `${ruSeveral[last ? 0 : 1]}${during || ' здесь'}: ${ru.date(when(top.day))}${towns.length ? `, ${ru.inWords(towns.map(ru.placeRu))}` : ''}.`
      : `The ${last ? 'last' : 'first'} photos${during || ' here'} are from ${at(top.day, false)}${towns.length ? `, taken in ${joined(towns)}` : ''}.`, [top, ...every.filter((entry) => entry !== top && !hide?.(entry))]);
  }
  // a life has thousands of notes, and only the nearest are shown: no more of them are read
  const open: Entry[] = [];
  for (const entry of every) if (!hide?.(entry) && !hard(entry.text) && tellable(life, entry.text) && open.push(entry) > 30) break;
  if (!open.length) return null;
  const say = russian ? `${ruOne[last ? 0 : 1]}${during || ' здесь'}: ${at(open[0].day, true)}. ${quote(open[0].text, true, 30)}` : `${head(1, false)} from ${at(open[0].day, false)}. ${quote(open[0].text, false, 30)}`;
  return { ...(answered(say, open.slice(1), open[0].day) as Extract<Reply, { kind: 'answer' }>), apart: true };
}
