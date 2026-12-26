// "And in 2024?" after "How many messages to Leo in 2025?", then "and to Anna?": the question before, with that time or that person in
// it. Only when nothing but a time, a name or a place is typed after "and", and the question before has exactly one of its kind.
// Phone-only.

import { timesIn } from './ask.ts';
import { MONTH_NAMES } from './dates.ts';
import * as ru from './words.ts';

const YEAR = '(?:19|20)\\d\\d';
const MONTHS = `(?:${MONTH_NAMES.map((name) => name.toLowerCase()).join('|')})`;
const MONTHS_RU = '(?:январ|феврал|март|апрел|ма(?=[йея](?!\\p{L}))|июн|июл|август|сентябр|октябр|ноябр|декабр)\\p{L}{0,2}';
const SEASON = '(?:spring|summer|fall|autumn|winter)';
const SEASON_RU = '(?:весной|летом|осенью|зимой)';
/** A time as it is typed, with the word before it. */
const TIME = [
  `(?:(?<by>in|during|for|over|back in|from) )?(?:the )?(?<time>(?:last|this) (?:year|month|${SEASON}|${MONTHS})|(?:${MONTHS}|${SEASON}(?: of)?)(?:,? (?:of )?${YEAR})?|${YEAR})`,
  `(?:(?<by>в|во|за|на) )?(?<time>(?:прошл|эт)\\p{L}{2,3} (?:год|месяц|лет)\\p{L}{0,2}|${SEASON_RU} (?:прошлого|этого) года|(?:${MONTHS_RU}|${SEASON_RU})(?: ${YEAR}(?: год\\p{L}{1,2})?)?|${YEAR}(?: год\\p{L}{0,2})?)`,
];
const [START, END] = ['(?<![\\p{L}\\d])', '(?![\\p{L}\\d])'];
const AND = [
  /^\s*(?:(?:and|but|ok|okay|so|then)[ ,]+)*(?:and|but|what about|how about)[ ,]+(?<rest>.+?)[\s?!.…]*$/iu,
  /^\s*(?:(?:а|и|ну)[ ,]+)*(?:а|и)[ ,]+(?:(?:что )?насч[её]т )?(?<rest>.+?)[\s?!.…]*$/iu,
];
/** What a question is that can be asked again with another time or person. */
const ASKS = [
  /^\s*(?:(?:and|so|ok|okay|but)[ ,]+)*(?:how (?:many|much|often|long|far|old|did|was|were)|what|when|where|which|who|whose|did|was|were|have|(?:(?:my|all|the) )*(?:messages|photos|pictures|steps|books|posts|notes|sleep|music|songs|shows|trips|searches|comments|stories|calls))(?!\p{L})/iu,
  /^\s*(?:(?:а|и|ну)[ ,]+)*(?:сколько|как (?:часто|долго|много|давно|я|мы)|что|когда|где|куда|как(?:ой|ая|ие|ую|ое)|кто|кому|чей|чьи|с кем|(?:мои |все )?(?:сообщени|фото|шаг|книг|пост|заметк|сон|музык|песн|сериал|поездк|запрос))/iu,
];
/** One that has a time beside it without naming one. */
const OF_A_TIME = [/^\s*(?:how (?:many|much|often)|(?:what|who|where) (?:did|was|were)|did)(?!\p{L})/iu, /^\s*(?:сколько|как часто|что я|где я|кому я|с кем я)(?!\p{L})/iu];
/** Never asked again about somebody else. */
const HARD = /(?<!\p{L})(?:di(?:e|es|ed|ing)|dead|death|alive|passed away|funeral|miss(?:ed)?|kill\p{L}*|suicid\p{L}*|sick|ill|cancer|cheat\p{L}*|divorc\p{L}*|умер\p{L}*|умр\p{L}*|смерт\p{L}*|жив[аы]?|похорон\p{L}*|скуча\p{L}*|боле[ею]\p{L}*|рак\p{L}*|развод\p{L}*|изменя\p{L}*)(?!\p{L})/iu;
/** Before a time, a word that goes with it ("since 2024"), and one that makes it one of two. */
const ONE_END = /(?<!\p{L})(?:since|until|till|before|after|с|со|до|после)\s+$/iu;
const OF_TWO = /(?<!\p{L})(?:by|to|and|or|between|than|по|и|или|между|чем)\s+$/iu;
const WITH = ['(?:(?<by>to|with|from|by|about|for|of|at|in) )?', '(?:(?<by>с|со|от|к|ко|у|про|о|об|для|из|в|во) )?'];
const same = (one: string, other: string) => one === other || (/^(?:с|со|к|ко|о|об|в|во)$/u.test(one) && one[0] === other[0]);

const MESSAGES = /(?<!\p{L})((?:messages|texts|words)\s+)(?:to|from|with)\s+$/iu;

type Named = { place: string | null; person: string | null };

/** The words of a question that name this person, as they stand in it, or null when it isn't one stretch of it. */
function wordsFor(person: string, question: string, about: (text: string) => Named): { at: number; end: number } | null {
  const typed = [...question.matchAll(/[\p{L}\p{N}]+/gu)].filter(([word]) => word.length > 1 && about(word).person === person);
  if (!typed.length) return null;
  const [at, last] = [typed[0].index, typed[typed.length - 1]];
  const end = last.index + last[0].length;
  return question.slice(at, end).split(/[^\p{L}\p{N}]+/u).length === typed.length ? { at, end } : null;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_RU = ['воскресень', 'понедельник', 'вторник', 'сред', 'четверг', 'пятниц', 'суббот'];
const ON_RU = ['воскресенье', 'понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу'];
/** Only a weekday is typed: "what about Saturday?", "and on Saturday", «а в субботу?». */
const ONLY_WEEKDAY = [
  new RegExp(`^\\s*(?:(?:and|but|ok|okay|so|then)[ ,]+)*(?:(?:what|how) about[ ,]+)?(?:(?:on|for|this) )*(${WEEKDAYS.join('|')})[\\s?!.…]*$`, 'iu'),
  new RegExp(`^\\s*(?:(?:а|и|ну)[ ,]+)*(?:(?:что )?насч[её]т )?(?:(?:во?|на) )?(?:эт\\p{L}{1,3} )?(${WEEKDAYS_RU.join('|')})\\p{L}{0,2}(?: что)?[\\s?!.…]*$`, 'iu'),
];
/** The one day a question is about. */
const ITS_DAY = [
  new RegExp(`${START}(?:(on|for) )?(?:(?:last|this|this past|next) )?(?:${WEEKDAYS.join('|')}|yesterday|today|tonight|last night|tomorrow)(?![\\p{L}'’-])`, 'giu'),
  new RegExp(`${START}(?:(во?|на) )?(?:(?:прошл|эт|следующ)\\p{L}{1,3} )?(?:(?:${WEEKDAYS_RU.join('|')})\\p{L}{0,2}|вчера|сегодня|завтра)${END}`, 'giu'),
];
/** "What did I do on Friday?", then "what about Saturday?": the same question about that day, so it looks back or ahead as the one before did. */
function onThatDay(question: string, before: string, russian: boolean): string | null {
  const typed = ONLY_WEEKDAY[+russian].exec(question)?.[1].toLowerCase();
  if (!typed) return null;
  const whole = before.replace(/[\s?!.…]+$/u, '');
  const days = [...whole.matchAll(ITS_DAY[+russian])];
  const [first, last] = [days[0], days[days.length - 1]];
  const start = whole.slice(0, first?.index);
  // "on Friday and Saturday" is one stretch of it
  if (!days.length || days.length > 2 || (days.length === 2 && !/^ (?:and|or|и|или) $/iu.test(whole.slice(first.index + first[0].length, last.index))) || ONE_END.test(start) || OF_TWO.test(start)) return null;
  const n = russian ? WEEKDAYS_RU.indexOf(typed) : WEEKDAYS.findIndex((day) => day.toLowerCase() === typed);
  const by = first[1]?.toLowerCase();
  const said = russian ? `${by === 'на' ? 'на' : n === 2 ? 'во' : 'в'} ${ON_RU[n]}` : `${by === 'for' ? 'for' : 'on'} ${WEEKDAYS[n]}`;
  return `${start}${said}${whole.slice(last.index + last[0].length)}?`.replace(/ on on /u, ' on ');
}

/** The question before with what this one names put in, or null when it names more, or nothing of its kind is there. */
export function goesOnFrom(question: string, before: string, today: string, about: (text: string) => Named): string | null {
  const russian = ru.isCyrillic(question);
  if (question.length > 60 || before.length > 160 || ru.isCyrillic(before) !== russian || HARD.test(before) || HARD.test(question)) return null;
  const day = onThatDay(question, before, russian);
  if (day) return day;
  if (!ASKS[+russian].test(before)) return null;
  let rest = AND[+russian].exec(question)?.groups?.rest;
  if (!rest) return null;
  let whole = before.replace(/[\s?!.…]+$/u, '');

  const time = new RegExp(`(?:^|\\s+)${TIME[+russian]}$`, 'iu').exec(rest);
  const then = time?.groups;
  if (time && then) rest = rest.slice(0, time.index).trim();
  if (rest) {
    const typed = new RegExp(`^${WITH[+russian]}(?:my |the )?(?<name>.+)$`, 'iu').exec(rest)?.groups;
    if (!typed || typed.name.split(' ').length > 3) return null;
    const [next, had] = [about(typed.name), about(whole)];
    if (next.person && had.person) {
      // every word of it is their name
      const all = wordsFor(next.person, typed.name, about);
      const there = next.person === had.person ? null : wordsFor(had.person, whole, about);
      if (!all || all.at || all.end !== typed.name.length || !there) return null;
      const start = whole.slice(0, there.at);
      const by = /(?<!\p{L})(\p{L}+)\s+(?:my\s+)?$/iu.exec(start)?.[1].toLowerCase();
      // "messages from Leo", then "and to Anna?"; "did I write to Leo", then "and from Anna?" is another question
      const other = !!typed.by && !(by && same(typed.by.toLowerCase(), by));
      if (other && !MESSAGES.test(start)) return null;
      whole = `${other ? start.replace(MESSAGES, `$1${typed.by} `) : start}${typed.name}${whole.slice(there.end)}`;
    } else if (next.place && had.place && !next.person && next.place.toLowerCase() === typed.name.toLowerCase()) {
      const at = whole.toLowerCase().indexOf(had.place.toLowerCase());
      if (at < 0 || (typed.by && !/^(?:in|to|at|from|for|about|в|во|из|про|о)$/iu.test(typed.by))) return null;
      whole = `${whole.slice(0, at)}${typed.name}${whole.slice(at + had.place.length)}`;
    } else return null;
  }
  if (then) {
    const all = [...whole.matchAll(new RegExp(`${START}${TIME[+russian]}${END}`, 'giu'))];
    const start = all.length ? whole.slice(0, all[0].index) : '';
    if (all.length > 1 || (all.length && !all[0].groups?.by && OF_TWO.test(start))) return null;
    const year = all.length ? new RegExp(YEAR, 'u').exec(all[0][0])?.[0] : undefined;
    const relative = /^(?:last|this|прошл|эт)/iu.test(then.time);
    const only = !relative && !new RegExp(YEAR, 'u').test(then.time) && year ? `${then.time} ${year}` : then.time;
    const by = then.by ?? (relative && !russian ? '' : /^(?:весной|летом|осенью|зимой)/iu.test(then.time) ? '' : russian ? 'в' : 'in');
    const said = `${by} ${only}`.trim();
    if (all.length) whole = `${start.replace(ONE_END, '')}${said}${whole.slice(all[0].index + all[0][0].length)}`;
    else {
      const { times, vague } = timesIn(whole, today);
      if (times.length || vague || !OF_A_TIME[+russian].test(whole)) return null;
      whole = `${whole} ${said}`;
    }
  }
  return `${whole}?`;
}
