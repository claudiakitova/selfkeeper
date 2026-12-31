// "Have I read Momo?", "Did I watch Shogun?", "Do I still listen to Radiohead?", "Fleetwood Mac", «Я слушаю радиохед?»: a book, a show or an
// artist asked about by name, however it is spelled: "Shogun" is Shōgun and «пачинко» is Pachinko. The search never led with these
// lines, because a list of everything I watched in a month is a poor answer to most questions. To these it is the answer.
//
// In English and Russian. Phone-only.

import { tidy } from './again.ts';
import { careHidden, timesIn, type Entry, type Marks } from './ask.ts';
import { monthTitle, when } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(`^(?:${text})$`, 'u');
const THE = '(?:(?:the|a|my) )?(?:(?:book|novel|show|series|movie|film|anime|band|group|artist|singer|music (?:of|by)|songs? by|something by|anything by|any) )?(?:called )?';
const X = '(?<x>.+?)';
const READ = [re(`(?:(?:did|have) i (?:ever |already |really |actually )*(?<did>read|finish(?:ed)?|watch(?:ed)?|see|seen|binge[d]?)|(?<when>when|what (?:year|month)) did i (?:first |last )?(?<did2>read|finish|watch|see|binge)) ${THE}${X}(?: (?:yet|before|already|ever))?`)];
const READ_RU = [re(`(?:(?<when>когда|в каком (?:году|месяце)) )?(?:а )?(?:я )?(?:(?:уже|когда нибудь|когда-нибудь|раньше) )*(?<did>(?:про|до)?читал[аи]?|прочл[аи]|прочел|(?:по|до)?смотрел[аи]?|видел[аи]?)(?: ли)?(?: я)?(?: (?:книгу|роман|сериал|фильм|кино|аниме))? ${X}`)];
const HEARD = [
  re(`(?:(?<still>do i still|am i still)|do i|did i|have i|did i ever|have i ever|do i ever) (?:ever )?(?:still )?(?:listen(?:ed|ing)?|like|love|play)(?: to)? ${THE}${X}(?<now>(?: (?:still|now|any ?more|these days|a lot|much|often))*)`),
  re(`(?<when>when) did i (?:(?<first>first|start)|(?<last>last|stop))? ?(?:to )?(?:listen(?:ing)?|hear(?:ing)?|play(?:ing)?)(?: to)? ${THE}${X}(?<last2> last)?`),
  re(`how (?:much|often|long|many (?:hours|minutes|times)) (?:do|did|have) i (?:(?:been|ever) )?listen(?:ed|ing)?(?: to)? ${THE}${X}`),
];
const HEARD_RU = [re(`(?:(?:(?<when>когда)|сколько|как часто) )?(?:я )?(?:(?:(?<still>еще|все еще|до сих пор)|(?<first>впервые|начал[аи]?)|(?<last>(?:в )?последний раз)|часто|много) )*(?:я )?(?:слушаю|слушал[аи]?|слушать)(?: ли)?(?: я)?(?: (?:группу|музыку))? ${X}`)];
const SEEING = /^(?:watch|see|seen|binge|(?:по|до)?смотр|видел)/u;
/** Words that make it another question: "Did I read my diary", "Did I see Leo". */
const NOT_NAMED = /^(?:it|this|that|them|him|her|me|a lot|much|more|most|anything|something|music|(?:the )?news|новости|my .*|books?|shows?|movies?|films?|to .*|что .*|музык\p{L}*|книг\p{L}*|фильм\p{L}*|сериал\p{L}*|это|больше.*|чаще.*|меньше.*)$/u;

const parts = (text: string): string[] => text.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter((word) => word && !/^(?:the|a|an)$/u.test(word));
/** One letter put in, left out or changed between two words, or two in long ones typed in the other alphabet. */
function near(a: string, b: string, most: number): boolean {
  if (Math.abs(a.length - b.length) > most) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length] <= most;
}
/** Whether what I typed is this title or this artist: "shogun" and "Shōgun", «радиохед» and "Radiohead", "housekeeper and the professor". */
export function sameTitle(typed: string, title: string): boolean {
  const mine = parts(typed);
  const names = [title, title.split(/ by (?=\p{Lu})/u)[0], title.split(/[:(]/u)[0]];
  if (!mine.length || mine.join('').length < 3) return false;
  const other = ru.isCyrillic(typed) !== ru.isCyrillic(title);
  return names.some((name) => {
    const its = parts(name);
    if (its.length !== mine.length) return false;
    return mine.every((word, i) => {
      const [a, b] = [ru.nameKeys(word)[0], ru.nameKeys(its[i])[0]];
      return a === b || (other && a[0] === b[0] && near(a, b, b.length > 6 ? 2 : b.length > 4 ? 1 : 0)) || (!other && a.length > 5 && a[0] === b[0] && near(a, b, 1));
    });
  });
}

const month = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7) || 1) - 1;
const long = (minutes: number, russian: boolean) => {
  const hours = Math.round(minutes / 60);
  if (minutes < 60) { const n = Math.max(1, Math.round(minutes)); return russian ? `${n} ${ru.plural(n, 'минута', 'минуты', 'минут')}` : `${n} ${n === 1 ? 'minute' : 'minutes'}`; }
  return russian ? `${ru.thousandsRu(hours)} ${ru.plural(hours, 'час', 'часа', 'часов')}` : `${hours.toLocaleString('en-US')} ${hours === 1 ? 'hour' : 'hours'}`;
};

function heard(x: string, groups: Record<string, string | undefined>, question: string, life: LeadLife, hide: ((entry: Entry) => boolean) | null): Reply | null {
  const russian = ru.isCyrillic(question);
  const { times } = timesIn(question, life.today);
  const its: { day: string; minutes: number }[] = [];
  let [name, latest] = ['', ''];
  for (const [day, { music }] of life.months ?? []) {
    if (day > life.today.slice(0, 7) || !music.length) continue;
    if (day > latest) latest = day;
    const one = music.find(([artist]) => sameTitle(x, artist));
    if (!one || (times.length && !times.some(([, from, until]) => month(day) >= from && month(day) <= until))) continue;
    name = one[0];
    its.push({ day, minutes: one[1] });
  }
  const lines = life.found.filter((entry) => entry.kind === 'music' && its.some(({ day }) => day === entry.day.slice(0, 7)) && !hide?.(entry));
  const seen = its.filter(({ day }) => lines.some((entry) => entry.day.slice(0, 7) === day) || !hide);
  if (!seen.length) return null;
  seen.sort((a, b) => (a.day < b.day ? -1 : 1));
  const [first, last] = [seen[0].day, seen[seen.length - 1].day];
  const minutes = seen.reduce((sum, one) => sum + one.minutes, 0);
  const label = (day: string) => (russian ? ru.monthLabel(month(day)) : monthTitle(day));
  const in_ = (day: string) => (russian ? ru.inMonth(month(day)) : `in ${monthTitle(day)}`);
  const all = russian ? `всего ${long(minutes, true)}` : `${long(minutes, false)} altogether`;
  const over = month(latest) - month(last) >= 3; // the music here goes on without them
  const span = first === last ? in_(first) : russian ? `${label(first)} – ${label(last)}` : `from ${label(first)} to ${label(last)}`;
  const say = groups.first
    ? russian ? `Впервые в моей музыке здесь: ${name}, ${label(first)}.` : `${name} is first in my music here ${in_(first)}.`
    : groups.last || groups.last2
      ? russian ? `Последний раз ${name} в моей музыке ${in_(last)}.` : `${name} was last in my music ${in_(last)}.`
      : groups.still || /still|now|more|these days/u.test(groups.now ?? '')
        ? over
          ? russian ? `${name} в моей музыке здесь последний раз ${in_(last)}, а записи идут до ${ru.OF_MONTHS[month(latest) % 12]} ${latest.slice(0, 4)}.` : `Not lately: ${name} was last in my music ${in_(last)}, and the list goes on until ${monthTitle(latest)}.`
          : russian ? `Да, последний раз ${in_(last)}: ${all}.` : `Yes, last ${in_(last)}: ${all}.`
        : russian ? `${name}: ${all}, ${span}.` : `I listened to ${name} for ${all}, ${span}.`;
  const shown = [...lines].reverse();
  return { kind: 'answer', say, from: 'counted', lines: shown.slice(0, 3), rest: shown.slice(3), sure: true };
}

function read(x: string, seeing: boolean | null, question: string, life: LeadLife, marks: Marks): Reply | null {
  const russian = ru.isCyrillic(question);
  const titles = life.titles;
  if (!titles) return null;
  const { times } = timesIn(question, life.today);
  const inTime = (day: string) => !times.length || times.some(([, from, until]) => month(day) >= from && month(day) <= until);
  const of = (shows: boolean) => titles.dated.filter((one) => one.shows === shows && one.day <= life.today && sameTitle(x, one.title)).sort((a, b) => (a.day < b.day ? -1 : 1));
  const shows = seeing ?? (of(true).length ? true : false);
  let dated = of(shows);
  const other = seeing === null || dated.length ? [] : of(!shows);
  const none = titles.undated.find((one) => (seeing === null || one.shows === shows) && sameTitle(x, one.title));
  if (!dated.length && !none && !other.length) return null;
  dated = dated.filter(({ day }) => inTime(day));
  const [title, isShow] = [(dated[0] ?? none ?? other[0])?.title, dated.length ? shows : none ? none.shows : !shows];
  if (!title) return null;
  // both a book and a show of that name, and only the name was typed
  const twice = seeing === null && dated.length ? of(!shows)[0] : undefined;
  const said = title.replace(/ by (?=\p{Lu}).*$/u, '');
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const lines = life.found.filter((entry) => (entry.kind === 'watched' || entry.kind === 'book' || entry.kind === 'books') && entry.text.includes(said) && !hide?.(entry)).reverse();
  const reply = (say: string): Reply => ({ kind: 'answer', say, from: 'data', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true });
  const on = (day: string) => (russian ? (day.length === 10 ? ru.date(when(day)) : day.length === 7 ? ru.inMonth(month(day)) : `в ${day} году`) : `${day.length === 10 ? 'on' : 'in'} ${day.length === 7 ? monthTitle(day) : when(day)}`);
  const verb = isShow ? 'watched' : 'read';
  if (twice) {
    const [book, show] = [shows ? twice : dated[0], shows ? dated[0] : twice];
    return reply(russian ? `${said}: книга ${on(book.day)}, сериал или фильм ${on(show.day)}.` : `I read ${said} ${on(book.day)} and watched it ${on(show.day)}.`);
  }
  if (dated.length) {
    const days = [...new Set(dated.map(({ day }) => day))];
    const [first, last] = [days[0], days[days.length - 1]];
    if (days.length === 1) {
      // what I wrote beside it myself: "in the dorm, with my roommate"
      const mine = life.found.find((entry) => entry.day === first && entry.text.includes(`${said}: `) && !hide?.(entry))?.text.split(`${said}: `)[1]?.replace(/\.$/u, '');
      const beside = mine && mine.length <= 160 ? `: ${mine}` : '';
      return reply(russian ? `Да: ${said}, ${on(first)}${beside ? `. Мои слова: «${mine}»` : ''}.` : `Yes, I ${verb} ${said} ${on(first)}${beside}.`);
    }
    return reply(russian ? `Да: ${said}, впервые ${on(first)}, последний раз ${on(last)}.` : `Yes, I ${verb} ${said} ${on(first)} for the first time here, and last ${on(last)}.`);
  }
  if (none) return reply(russian ? `Да, ${said} здесь есть, но без даты.` : `Yes, ${said} is among the ${isShow ? 'shows' : 'books'} I ${verb} here, with no date.`);
  return reply(russian ? `${said} здесь есть как ${isShow ? 'сериал или фильм' : 'книга'}: ${on(other[0].day)}.` : `Here ${said} is one I ${verb}, ${on(other[0].day)}.`);
}

/** A book, a show or an artist by name. `bare`: only the name is typed, and nothing else answered it. */
export function byTitle(question: string, life: LeadLife, marks: Marks, bare = false): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  if (bare) {
    if (q.split(' ').length > 5 || NOT_NAMED.test(q) || /(?<!\p{L})(?:the news|новост\p{L}*)(?!\p{L})/u.test(q)) return null;
    return heard(q, {}, question, life, hide) ?? read(q, null, question, life, marks);
  }
  const at = (list: RegExp[]) => list.map((one) => one.exec(q)?.groups).find(Boolean) as Record<string, string | undefined> | undefined;
  const timeless = (x: string) => x.replace(/ (?:in|during|last|this|в|за|летом|зимой|весной|осенью) (?:.*(?:19|20)\d\d.*|(?:year|month|week|summer|winter|spring|fall)|прошл\p{L}+ .*|эт\p{L}+ .*)$/u, '');
  const seen = at(russian ? READ_RU : READ);
  if (seen?.x) {
    const x = timeless(seen.x);
    // "Did I read poems?" asks about poems, and not about a book called Poems
    if (/^(?:poems?|poetry|stories|novels?|comics|plays|letters|messages|essays|magazines?|cartoons?|movies?|films?|series|стихи|стихотворения|рассказы|романы?|комиксы|пьесы|письма|сообщения|журналы?|мультики|мультфильмы|фильмы?|сериалы?)$/u.test(x) && !/(?<=\s)\p{Lu}\p{L}*\W*$/u.test(question.trim())) return null;
    const reply = NOT_NAMED.test(x) ? null : read(x, SEEING.test(seen.did ?? seen.did2 ?? ''), question, life, marks);
    if (reply) return seen.when && reply.kind === 'answer' ? { ...reply, say: reply.say.replace(/^(?:Yes, |Да: |Да, )(\p{L})/u, (_, letter: string) => letter.toUpperCase()) } : reply;
  }
  const played = at(russian ? HEARD_RU : HEARD);
  if (!played?.x) return null;
  const x = timeless(played.x);
  return NOT_NAMED.test(x) ? null : heard(x, played, question, life, hide);
}
