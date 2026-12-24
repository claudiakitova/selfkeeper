// A question about one day: "What happened on May 9, 2021?", "What did I do yesterday?", "Where was I last New Year's Eve?",
// «С кем я была 31 декабря?». The search reads time by the month, so it answered with another day of that month. Here the
// day itself answers, with what its own page shows (day.ts); when there is nothing from it, that is what is said, with the
// nearest day that has something. A holiday, or a day said without its year, is every year's: the newest one is told, the
// others are its lines, and "What do I usually do on Christmas?" is counted over them. "What did Anna write on May 9?" and
// "What did I eat that day?" are answered from that day's lines only, and "What will I do on Christmas?" by what I wrote down for it
// and by what it was like in the years before.
//
// Phone only, like lead.ts: it speaks of the day's page, and it leaves out the times I handle with care, unless the
// question says the day with its year.

import { careHidden, outOfTouch, type Entry, type Marks } from './ask.ts';
import { careOf } from './chapters.ts';
import { addDays, count, dayNumber, joined, monthTitle, when } from './dates.ts';
import { longDate, realDay, type DayView } from './day.ts';
import { aboutFuture, certain, FUTURE, planned, soonAsked } from './future.ts';
import { CHAT, naming, personAsked, phrase, type LeadLife, type Reply } from './lead.ts';
import type { Life } from './life.ts';
import { shortName } from './person.ts';
import { readSaid } from './said.ts';
import { casefold, squash } from './text.ts';
import * as ru from './words.ts';

type Say = { en: string; ru: string };

/** The days a question means. */
export type DayAsked = {
  /** one list for each time, the newest first; the best guess first in it ("Christmas" is the 25th, or its eve) */
  groups: string[][];
  /** it says no year: every year's is meant */
  every: boolean;
  /** what a day that comes every year is called: "Christmas", "May 9", "my birthday" */
  name: Say | null;
  /** the question says the day with its year, which opens a time I handle with care */
  plain: boolean;
  /** what else the question says */
  rest: string;
  /** the same day in every year so far, as the groups are; none for a day that comes once */
  past: string[][];
  /** the next time it comes, or null */
  next: string | null;
  /** a date there is none of: "February 30" */
  none?: true;
  /** its two days are one time: a Saturday and its Sunday */
  weekend?: true;
  /** its days are one week, as it is said at the start of a sentence and after "from" («за») */
  week?: { start: Say; from: Say };
};

// ---------- the days of a year ----------

const two = (n: number) => String(n).padStart(2, '0');
const iso = (year: number, month: number, day: number) => `${year}-${two(month)}-${two(day)}`;
const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
/** The nth such weekday of a month, or the last one (n = -1). Sunday is 0. */
function nth(year: number, month: number, weekday: number, n: number): string {
  if (n < 0) {
    const last = iso(year, month, new Date(Date.UTC(year, month, 0)).getUTCDate());
    return addDays(last, -((weekdayOf(last) - weekday + 7) % 7));
  }
  return addDays(iso(year, month, 1), ((weekday - weekdayOf(iso(year, month, 1)) + 7) % 7) + (n - 1) * 7);
}
/** Easter Sunday by today's calendar: the western one (the rule printed in Nature in 1876), or the Orthodox one (Meeus). */
export function easter(year: number, orthodox = false): string {
  if (orthodox) {
    const d = (19 * (year % 19) + 15) % 30;
    const e = (2 * (year % 4) + 4 * (year % 7) - d + 34) % 7;
    return addDays(iso(year, Math.floor((d + e + 114) / 31), ((d + e + 114) % 31) + 1), 13);
  }
  const [a, b, c] = [year % 19, Math.floor(year / 100), year % 100];
  const g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 19 * l) / 433);
  const month = Math.floor((h + l - 7 * m + 90) / 25);
  return iso(year, month, (h + l - 7 * m + 33 * month + 19) % 32);
}

/** The holidays, with the days each is on in a year. A longer name stands before a shorter one inside it. New Year is a
 * night: the evening before the year, and its first day. «Рождество» is January 7, or December 25 when there is nothing. */
const HOLIDAYS: [pattern: string, name: Say, on: (year: number) => string[]][] = [
  ["new year'?s'? eve|nye", { en: "New Year's Eve", ru: '31 декабря' }, (y) => [iso(y, 12, 31), iso(y + 1, 1, 1)]], // its photos and wishes come after midnight
  ["new year'?s'? day", { en: "New Year's Day", ru: '1 января' }, (y) => [iso(y, 1, 1)]],
  ["new year(?:'?s)?|нов(?:ый|ого|ым|ому) год(?:а|у|ом)?|новогодн[а-я]+ ночь", { en: 'New Year', ru: 'Новый год' }, (y) => [iso(y - 1, 12, 31), iso(y, 1, 1)]],
  ['christmas eve|сочельник', { en: 'Christmas Eve', ru: 'Сочельник' }, (y) => [iso(y, 12, 24)]],
  ['christmas(?: day)?|католическ[а-я]+ рождеств[а-я]+', { en: 'Christmas', ru: 'Рождество' }, (y) => [iso(y, 12, 25), iso(y, 12, 24)]],
  ['рождеств(?:о|а|е|у|ом)', { en: 'Christmas', ru: 'Рождество' }, (y) => [iso(y, 1, 7), iso(y, 1, 6), iso(y - 1, 12, 25), iso(y - 1, 12, 24)]],
  ['easter(?: sunday)?', { en: 'Easter', ru: 'Пасха' }, (y) => [easter(y)]],
  ['пасх(?:а|у|и|е|ой)', { en: 'Easter', ru: 'Пасха' }, (y) => [easter(y, true)]],
  ['halloween|х[эе]лл?оуин[а-я]*', { en: 'Halloween', ru: 'Хэллоуин' }, (y) => [iso(y, 10, 31)]],
  ['thanksgiving(?: day)?|д(?:ень|ня) благодарения', { en: 'Thanksgiving', ru: 'День благодарения' }, (y) => [nth(y, 11, 4, 4)]],
  ["(?:saint |st\\.? )?valentine'?s?(?: day)?|д(?:ень|ня) (?:святого |св\\.? ?|всех )?(?:валентина|влюбл[её]нных)", { en: "Valentine's Day", ru: 'День святого Валентина' }, (y) => [iso(y, 2, 14)]],
  ["(?:saint|st\\.?) patrick'?s?(?: day)?", { en: "St. Patrick's Day", ru: 'День святого Патрика' }, (y) => [iso(y, 3, 17)]],
  ["mother'?s'? day", { en: "Mother's Day", ru: 'День матери' }, (y) => [nth(y, 5, 0, 2)]],
  ["father'?s'? day", { en: "Father's Day", ru: 'День отца' }, (y) => [nth(y, 6, 0, 3)]],
  ["(?:international )?wom[ea]n'?s'? day|женск[а-я]+ д(?:ень|ня)", { en: "Women's Day", ru: '8 марта' }, (y) => [iso(y, 3, 8)]],
  ['independence day|(?:the )?fourth of july', { en: 'the Fourth of July', ru: '4 июля' }, (y) => [iso(y, 7, 4)]],
  ['memorial day', { en: 'Memorial Day', ru: 'День поминовения' }, (y) => [nth(y, 5, 1, -1)]],
  ['labou?r day', { en: 'Labor Day', ru: 'День труда' }, (y) => [nth(y, 9, 1, 1)]],
  ['д(?:ень|ня) победы', { en: 'Victory Day', ru: 'День Победы' }, (y) => [iso(y, 5, 9)]],
];

// ---------- reading a question ----------

const B = "(?<![\\p{L}\\p{N}'])";
const E = '(?![\\p{L}\\p{N}])';
const at = (pattern: string) => new RegExp(`${B}(?:${pattern})${E}`, 'u');
const YEAR = '((?:19|20)\\d\\d)';
const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH_RU = '(январ|феврал|март|апрел|ма|июн|июл|август|сентябр|октябр|ноябр|декабр)(?:я|а)';
const MONTHS_RU = ['январ', 'феврал', 'март', 'апрел', 'ма', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'];
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const WEEKDAYS_RU = ['воскресень', 'понедельник', 'вторник', 'сред', 'четверг', 'пятниц', 'суббот'];
const NUMBERS = new Map(Object.entries({
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  один: 1, одну: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, девять: 9, десять: 10,
}));
const N = '(\\d{1,2}|an?|one|two|three|four|five|six|seven|eight|nine|ten)';
const N_RU = '(\\d{1,2}|один|одну|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять)';
const numberSaid = (word: string | undefined) => (word === undefined ? 1 : (NUMBERS.get(word) ?? Number(word)));

const WHICH = "(?:the )?(last|past|previous|this past|this(?: year's)?|прошл[а-я]+|последн[а-я]+|эт(?:от|о|у|ого|ом))";
const THIS = /^(?:this(?: year's)?|эт[а-я]+)$/u;
const A_YEAR = at(`(?:in |of |в )?${YEAR}(?: года?| году| г\\.?)?|(last year|в прошлом году)|${N} years? ago|(?:${N_RU} )?(?:год|года|лет) назад`);
const NAMED = HOLIDAYS.map(([pattern, name, on]) => ({ name, on, re: at(`(?:${WHICH} )?(?:${pattern})`) }));
const BIRTHDAY = at(`(?:${WHICH} |(\\d{1,2})(?:st|nd|rd|th|-?(?:й|ый|ой|м|ом)) )?(?:birthday|bday|b-day|д(?:ень|ня|не) рождения|днюх[аеу])`);
const MINE = at('(?:my|мо(?:й|ём|ем|его)|сво(?:й|ём|ем|его)) (?:(?:last|past|previous|next|own|прошл[а-я]+|последн[а-я]+|следующ[а-я]+|\\d{1,2}(?:st|nd|rd|th|-?[а-я]{1,2})) )*(?:birthday|bday|b-day|д(?:ень|ня|не) рождения|днюх[аеу])');
const ISO_DAY = at(`${YEAR}-(\\d\\d)-(\\d\\d)`);
const SLASHED = at('(\\d{1,2})([/.])(\\d{1,2})\\2((?:19|20)?\\d\\d)');
const MONTH_DAY = at(`${MONTH} (?:the )?(\\d{1,2})(?:st|nd|rd|th)?`);
const DAY_MONTH = at(`(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${MONTH}`);
const DAY_MONTH_RU = at(`(\\d{1,2})(?:-?го)? ${MONTH_RU}`);
/** Two days and the time between them ("from April 10 to 15, 2025", «с 10 по 15 апреля») are not one day. */
const A_DAY = '(?:the )?\\d{1,2}(?:st|nd|rd|th|-?го)?';
const DAYS_APART = [MONTH, MONTH_RU].map((month) => at(
  `(?:${month} ${A_DAY}|${A_DAY}(?: of)? ${month})(?: ${YEAR})?(?: ?[-–—] ?| (?:to|till|until|through|and|по|до|и) )(?:${month} )?${A_DAY}|${A_DAY}(?: ?[-–—] ?| (?:to|till|until|through|and|по|до|и) )${A_DAY}(?: of)? ${month}`));
const YEARS_AGO = at(`(?:(?:on )?this day |today )?${N} years? ago(?: today| on this day| to the day)?|(?:сегодня |в этот день )?(?:${N_RU} )?(?:год|года|лет) назад(?: сегодня| в этот день)?|(?:on )?this day last year`);
const THAT_DAY = /today|this day|to the day|сегодня|в этот день/u;
const DAYS_AGO = at(`${N} days? ago|(?:${N_RU} )?(?:день|дня|дней) назад`);
const BEFORE = at('(?:the )?day before yesterday|позавчера');
const YESTERDAY = at("yesterday|(?<!(?:the|our|my) )last night(?! (?:of|before)(?![a-z]))|вчера|вчерашн[а-я]+ (?:день|дня|вечер|вечером)|(?:прошлой|этой) ночью");
/** A weekend that is over or going on. Weekends in general ("on weekends", «по выходным») are a habit and not a day. */
const WEEKEND = at('(?:(?:over|on|at|during|for) )?(?:(?:the|my|our) )?(?:(last|past|previous|this past|this) )?weekend(?! (?:of|before|after)(?![a-z]))|(?:(?:в|на|за) )?(?:(прошл[а-я]+|последн[а-я]+|эт[а-я]+) )?выходн(?:ые|ых)');
const OTHER_WEEKEND = /(?:next|coming|every|each|any|long) weekend|(?:следующ|ближайш|кажд)[а-я]+ выходн/u;
/** A week that is over or going on: "this week", "my week", "the last 7 days", «на прошлой неделе». Not "once a week" or "the week before Christmas". */
const WEEK = at('(?:(?:over|at|during|for|in) )?(?:(?:(?:the|my|our) )?(?:(last)|(past|previous)|(this)|this past) week|my week|(?:the )?(?:last|past) (?:7|seven) days)(?! (?:of|before|after|in|to)(?![a-z]))|(?:(?:в|на|за|о|об) )?(?:(?:(прошл[а-я]+)|(эт[а-я]+)|последн[а-я]+|мо[а-я]+) недел[а-я]+|последние (?:7|семь) дней)');
const WEEKS = {
  last: { start: { en: 'Last week', ru: 'На прошлой неделе' }, from: { en: 'last week', ru: 'прошлую неделю' } },
  this: { start: { en: 'This week', ru: 'На этой неделе' }, from: { en: 'this week', ru: 'эту неделю' } },
  days: { start: { en: 'In the last 7 days', ru: 'За последние 7 дней' }, from: { en: 'the last 7 days', ru: 'последние 7 дней' } },
};
const TODAY = at('today|tonight|this (?:morning|afternoon|evening)|сегодня');
const WEEKDAY = at(`(?:(?:last|past|this past|this) )?(${WEEKDAYS.join('|')})|(?:(?:прошл|эт)[а-я]+ )?(?:(${WEEKDAYS_RU.join('|')})(?:е|у|ь|ья|ю|и)?)`);

/** My question as it is read here: small letters, one kind of apostrophe, single spaces, «Новый 2024 год» as «новый год 2024». */
const plainly = (question: string) =>
  squash(casefold(question).replace(/[’‘`]/g, "'").replace(/[?!,"“”«»]/g, ' ').replace(/(?<=\p{L})\.(?=\s|$)/gu, ' ').replace(/(?<![а-я])(нов(?:ый|ого|ым|ому)) ((?:19|20)\d\d)(?:-?(?:й|ый|го|м))? (год(?:а|у|ом)?)/gu, '$1 $3 $2')).trim();

/** The day or days a question is about, or null. `born` is the birthday the question names, as "06-03" or "1994-06-03", and `theirs` is
 * what it's called when it isn't mine. */
export function dayAsked(question: string, today: string, born: string | null = null, theirs: Say | null = null): DayAsked | null {
  const said = plainly(question);
  const now = Number(today.slice(0, 4));
  const cut = (text: string, found: RegExpExecArray) => `${text.slice(0, found.index)} ${text.slice(found.index + found[0].length)}`;
  const one = (day: string | null, found: RegExpExecArray, plain = false): DayAsked =>
    day ? { groups: [[day]], every: false, name: null, plain, rest: cut(said, found), past: [], next: day > today ? day : null } : { groups: [], every: false, name: null, plain, rest: cut(said, found), past: [], next: null, none: true };
  /** a day that comes every year: this year's or the last one when it says so, one year's, or all of them */
  const yearly = (on: (year: number) => string[], name: Say, found: RegExpExecArray, which?: string, given: number | null = null): DayAsked | null => {
    let [year, rest, plain] = [given, cut(said, found), false];
    const then = year ? null : A_YEAR.exec(rest);
    if (then) {
      year = then[1] ? Number(then[1]) : then[2] ? now - 1 : now - numberSaid(then[3] ?? then[4]);
      plain = !!then[1];
      rest = cut(rest, then);
    }
    const real = (days: string[]) => days.filter((day) => realDay(day));
    const all: string[][] = [];
    const next = [now, now + 1, now + 2, now + 3, now + 4].flatMap((y) => real(on(y)).slice(0, 1)).find((day) => day >= today) ?? null;
    for (let y = now + 1; y >= now - 90; y--) {
      const over = real(on(y)).filter((day) => day <= today);
      if (over.length) all.push(over);
    }
    if (year) {
      const days = real(on(year));
      return { groups: days.length ? [days] : [], every: false, name, plain, rest, past: all, next: days.length && days[0] >= today ? days[0] : null, ...(days.length ? {} : { none: true as const }) };
    }
    if (!which) return { groups: all, every: true, name, plain, rest, past: all, next };
    // on Christmas itself the last Christmas is a year ago; "this Christmas" in July is still to come
    const newest = all[0] as string[] | undefined;
    const wanted = THIS.test(which) ? (newest && dayNumber(today) - dayNumber(newest[0]) < 183 ? newest : null) : all.find((days) => days.every((day) => day < today));
    return { groups: wanted ? [wanted] : [], every: false, name, plain, rest, past: all, next };
  };

  const whole = ISO_DAY.exec(said);
  if (whole) return one(realDay(whole[0]), whole, true);
  const slashed = SLASHED.exec(said);
  if (slashed) {
    const [a, b, y] = [Number(slashed[1]), Number(slashed[3]), Number(slashed[4])];
    const year = slashed[4].length === 2 ? (y > (now % 100) + 1 ? 1900 : 2000) + y : y;
    const dayFirst = slashed[2] === '.' ? b <= 12 : a > 12; // 14.03.2021, 3/14/2021
    return one(realDay(dayFirst ? iso(year, b, a) : iso(year, a, b)), slashed, true);
  }
  for (const { re, on, name } of NAMED) {
    const found = re.exec(said);
    if (found) return yearly(on, name, found, found[1]);
  }
  const birthday = BIRTHDAY.exec(said);
  if (birthday) {
    if (!born) return null;
    const [month, day] = born.slice(-5).split('-').map(Number);
    const age = birthday[2] ? Number(birthday[2]) : null;
    if (age && born.length < 10) return null; // the year isn't known
    return yearly((y) => [iso(y, month, day)], theirs ?? { en: 'my birthday', ru: 'Мой день рождения' }, birthday, birthday[1], age ? Number(born.slice(0, 4)) + age : null);
  }
  if (DAYS_APART.some((days) => days.test(said))) return null;
  const russian = DAY_MONTH_RU.exec(said);
  const date = russian ?? DAY_MONTH.exec(said) ?? MONTH_DAY.exec(said);
  if (date) {
    const words = russian || /^\d/u.test(date[1]) ? [date[2], date[1]] : [date[1], date[2]];
    const month = (russian ? MONTHS_RU.indexOf(words[0]) : MONTHS.indexOf(words[0].slice(0, 3))) + 1;
    const day = Number(words[1]);
    if (!realDay(iso(2024, month, day))) return { ...one(null, date), rest: cut(said, date).replace(A_YEAR, ' ') };
    return yearly((y) => [iso(y, month, day)], { en: when(iso(2024, month, day)).replace(/,.*$/u, ''), ru: `${day} ${ru.OF_MONTHS[month - 1]}` }, date);
  }
  const yearsAgo = YEARS_AGO.exec(said);
  if (yearsAgo && THAT_DAY.test(yearsAgo[0])) return one(realDay(`${now - numberSaid(yearsAgo[1] ?? yearsAgo[2])}${today.slice(4)}`), yearsAgo);
  const before = BEFORE.exec(said);
  if (before) return one(addDays(today, -2), before);
  const daysAgo = DAYS_AGO.exec(said);
  if (daysAgo) return one(addDays(today, -numberSaid(daysAgo[1] ?? daysAgo[2])), daysAgo);
  const yesterday = YESTERDAY.exec(said);
  if (yesterday) return one(addDays(today, -1), yesterday);
  const thisOne = TODAY.exec(said);
  if (thisOne) return one(today, thisOne);
  const weekend = WEEKEND.exec(said);
  if (weekend) {
    if (OTHER_WEEKEND.test(said) || FUTURE.test(said) || TO_COME.test(said)) return null; // one to come: future.ts
    // on the weekend itself "last weekend" is the one before
    const on = weekdayOf(today) % 6 === 0;
    const saturday = addDays(today, -((weekdayOf(today) + 1) % 7) - (on && /^(?:last|past|previous|this past|прошл|последн)/u.test(weekend[1] ?? weekend[2] ?? '') ? 7 : 0));
    return { ...one(saturday, weekend), groups: [[saturday, addDays(saturday, 1)]], next: null, weekend: true };
  }
  const weekday = WEEKDAY.exec(said);
  if (weekday) {
    const wanted = weekday[1] ? WEEKDAYS.indexOf(weekday[1]) : WEEKDAYS_RU.indexOf(weekday[2]);
    // the latest one that is over, or the next one to come
    return { ...one(addDays(today, -(((weekdayOf(today) - wanted + 6) % 7) + 1)), weekday), next: addDays(today, ((wanted - weekdayOf(today) + 6) % 7) + 1) };
  }
  const week = WEEK.exec(said);
  if (week) {
    if (FUTURE.test(said) || TO_COME.test(said)) return null; // one to come: future.ts
    // a week starts on Monday; "my week" and "the past week" are the last seven days
    const monday = addDays(today, -((weekdayOf(today) + 6) % 7));
    const [first, last, which] = week[1] || week[4] ? [addDays(monday, -7), addDays(monday, -1), WEEKS.last] : week[3] || week[5] ? [monday, today, WEEKS.this] : [addDays(today, -6), today, WEEKS.days];
    const days: string[] = [];
    for (let day = first; day <= last; day = addDays(day, 1)) days.push(day);
    return { ...one(days[0], week), groups: [days], next: null, week: which };
  }
  return null;
}

/** Words that ask about a day and nothing else in it. With any other word ("What did I read on Sunday?") the question is
 * about something of that day, and the search answers it. */
const LIGHT = new Set(
  `what what's whats did do does i was were am are is been be being doing done up to happen happened happening where who whom with my me mine we us our the a an week
on in at of from it that this there any anything everything something thing things else going go went gone about tell show remember day date night evening morning how have
had has spend spent celebrate celebrated celebrating meet met see saw talk talked talking write wrote writing text texted chat chatted post posted share shared
message messages messaged photo photos picture pictures pics take took taken life and for during around usually normally typically always every each year years most often please
что чем чём кто кем кому где куда как какой каким каком я мы мне меня со мной нас мой моя моё мое мои моего моём моем моей делал делала делали было был была были случилось случалось произошло
происходило с в во на за к о об обо про из и а же ли расскажи расскажите покажи помню помнишь день дня дне вечер вечером ночь ночью утро утром тогда это этот отмечал отмечала отмечали праздновал
праздновала праздновали встречал встречала встречали провел провела провёл провели прошел прошёл прошла прошло прошли общался общалась общались говорил говорила переписывался
переписывалась писал писала писали виделся виделась виделись видел видела ездил ездила ездили делаю делаем бываю бывает провожу проводим отмечаю отмечаем праздную празднуем встречаю встречаем пишу пишем общаюсь переписываюсь обычно всегда каждый каждого год года чаще всего фото`.split(/\s+/),
);
/** The words for what somebody said, beside their name, and for a day still to come. */
const SAYING = new Set('say said tell told ask asked answer answered reply replied send sent call together сказал сказала сказали написал написала ответил ответила спросил спросила вместе'.split(' '));
const COMING = new Set(
  `will i'll we'll won't gonna going plan plans planned calendar schedule agenda next coming happens like probably likely у буду будем будет будут план планы планах планов запланировано записано
календаре есть ли собираюсь собираемся отмечать праздновать встречать делать провести следующий следующее следующую`.split(/\s+/),
);
const TO_COME = /(?<![\p{L}'])(?:am i|are we|do (?:i|we) have|what's (?:on|up|planned)|plans?|planned|is there (?:anything|something))(?![\p{L}])|(?<![\p{L}])(?:план[а-я]*|запланирован[а-я]*|есть ли|что у меня|собира(?:юсь|емся))(?![\p{L}])/u;
const POSTED = /(?<![\p{L}])(?:post(?:ed)?|share(?:d)?|запостил[а]?|выложил[а]?|постил[а]?)(?![\p{L}])/u;
/** Whom I wrote with, not whom I met: "Who did I talk to on Christmas?" */
const WROTE_WITH = /(?<![\p{L}])(?:wr(?:ite|ote|iting)|text(?:ed)?|messag(?:e|es|ed)|chat(?:ted)?|talk(?:ed|ing)?|писал[аи]?|переписывал(?:ся|ась|ись)|общал(?:ся|ась|ись)|пишу|переписываюсь|общаюсь)(?![\p{L}])/u;
const PHOTOS = /(?<![\p{L}])(?:photos?|pictures?|pics|фото|фотографи[а-я]+)(?![\p{L}])/u;
const WHERE = /(?<![\p{L}])(?:where|где|куда)(?![\p{L}])/u;
const WHO = /(?<![\p{L}])(?:who|whom|кто|кем|кому)(?![\p{L}])/u;
const USUALLY = /(?<![\p{L}])(?:usually|normally|typically|always|every year|each year|most often|what do (?:i|we) do|обычно|всегда|каждый год|чаще всего)(?![\p{L}])/u;
/** "What day is it today?", "What day of the week was May 9, 2021?", «Какой это был день недели?» */
const WEEKDAY_ASKED = /(?<![\p{L}])(?:what|which) (?:day|weekday|date)(?: of the week)? (?:is|was|did)(?![\p{L}])|what's (?:the date|today's date)|как(?:ой|ое|им) (?:сегодня |это |был[ао]? )*(?:день|днём|днем|число)(?: недели)?(?![\p{L}])/u;

// ---------- what a day held ----------

const MANY = 3; // so many people are named, the rest counted
const NEAR = 45; // days away that are still near

/** The one person a line of a chat is with, or null for a group. */
const chatOf = ({ text }: Entry): string | null => {
  const chat = CHAT.exec(text);
  if (chat) return chat[1];
  const alone = readSaid(text);
  return alone && !alone.group ? (alone.by ?? alone.to) : null;
};

type Holds = { day: string; view: DayView; people: string[]; entries: Entry[] };

/** Everything here from each of these days, a day with nothing left out. `out` are people not to bring up: with a question that names no one
 * day, those who have died and those I keep out of Today. */
function holding(life: LeadLife, days: string[], hidden: ((entry: Entry) => boolean) | null, out: ((name: string) => boolean) | null = null): Map<string, Holds> {
  const wanted = new Map(days.map((day) => [day, { entries: [] as Entry[], people: new Map<string, number>() }]));
  for (const entry of life.found) {
    if (entry.day.length !== 10 || entry.kind === 'person') continue;
    const at_ = wanted.get(entry.day) ?? (entry.wrote ? wanted.get(entry.wrote) : undefined);
    if (at_ && !hidden?.(entry) && !(out && entry.kind === 'chat' && out(chatOf(entry) ?? ''))) at_.entries.push(entry);
  }
  const alone = new Set(life.people.filter((person) => !person.group).map(({ name }) => name));
  for (const { day, person } of life.toThem?.() ?? life.pairs) if (alone.has(person) && !out?.(person)) wanted.get(day)?.people.set(person, (wanted.get(day)?.people.get(person) ?? 0) + 1);
  const found = new Map<string, Holds>();
  for (const [day, { entries, people }] of wanted) {
    const view = life.dayOf?.(day);
    // a day that has only a talk with one of them is left out too
    const some = view && (out ? view.photoIds.length || view.places.length || view.trip : !view.empty);
    if (view && (some || people.size || entries.length)) found.set(day, { day, view, entries, people: [...people].sort((a, b) => b[1] - a[1]).map(([name]) => name) });
  }
  return found;
}

const callThem = (life: LeadLife, names: string[]) => names.map((name) => shortName({ name, group: false }, life.people as Life['people']));
function peopleSaid(life: LeadLife, all: string[], russian: boolean): string {
  const names = callThem(life, all).map((name) => (russian ? ru.personRu(name) : name));
  if (names.length <= MANY + 1) return russian ? ru.inWords(names) : joined(names);
  const more = names.length - MANY;
  return russian ? `${names.slice(0, MANY).join(', ')} и ещё ${more}` : `${names.slice(0, MANY).join(', ')} and ${count(more, 'more person', 'more people')}`;
}

const placesOf = ({ view }: Holds): string[] => view.places.slice(0, 2).map(([name]) => name);
/** "was in Berlin", "was on my trip to Lisbon", or nothing. */
function whereSaid(one: Holds, russian: boolean): string {
  const places = placesOf(one);
  if (places.length) return russian ? `места: ${places.map(ru.placeRu).join(', ')}` : `was in ${joined(places)}`;
  const towns = [...new Set(one.view.trip?.places ?? [])].slice(0, 2);
  if (!towns.length) return '';
  return russian ? `поездка: ${towns.map(ru.placeRu).join(', ')}` : `was on my trip to ${joined(towns)}`;
}
/** What a day held, as the end of a sentence: "was in Berlin, wrote with Anna and took 3 photos". */
function heldSaid(one: Holds, life: LeadLife, russian: boolean): string {
  const photos = one.view.photoIds.length;
  const people = one.people.length ? peopleSaid(life, one.people, russian) : '';
  const parts = russian
    ? [whereSaid(one, true), people && `в переписке: ${people}`, photos && `фото: ${ru.thousandsRu(photos)}`]
    : [whereSaid(one, false), people && `wrote with ${people}`, photos && `took ${count(photos, 'photo')}`];
  const some = parts.filter(Boolean) as string[];
  return russian ? some.join('; ') : joined(some);
}

/** My own words of a day, the ones that say most first: a note, my diary or a post before what my calendar says. */
const TELLS = ['my line', 'my note', 'diary', 'Keep note', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'calendar'];
const tells = ({ entries }: Holds): Entry | null => TELLS.map((kind) => entries.find((entry) => entry.kind === kind)).find(Boolean) ?? null;
const dateSaid = (day: string, russian: boolean) => (russian ? ru.date(when(day)) : when(day));
/** A second sentence about the same day doesn't say its date again. */
const sayAgain = (say: string, date: string, russian: boolean) => (russian ? say.replace(`${date}, `, 'В тот день ') : say.replace(`On ${date} `, 'That day ').replace(`On ${date}, `, 'That day '));
const stop = (text: string) => (/[.!?…](?:[”»"])?$/u.test(text) ? text : `${text}.`);
const upper = (text: string) => `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;

/** One day in a sentence or two, and the line it was told with. */
function told(one: Holds, life: LeadLife, russian: boolean): { say: string; used: Entry | null } {
  const line = tells(one);
  const held = heldSaid(one, life, russian);
  const date = dateSaid(one.day, russian);
  if (line) return { say: `${stop(phrase(line, russian))}${held ? ` ${russian ? upper(held) : `I ${held}`}.` : ''}`, used: line };
  if (held) return { say: russian ? `${date}, ${held}.` : `On ${date} I ${held}.`, used: null };
  const other = one.entries[0];
  return { say: other ? stop(phrase(other, russian)) : russian ? `За ${date} здесь есть только страница дня.` : `${date} has its own page here.`, used: other ?? null };
}

type Asks = 'where' | 'who' | 'met' | 'photos' | 'posted' | 'do';
const POSTS = new Set(['Facebook post', 'Instagram post', 'X post', 'Instagram story']);
function asksWhat(said: string): Asks {
  if (PHOTOS.test(said)) return 'photos';
  if (WHERE.test(said)) return 'where';
  if (WHO.test(said)) return WROTE_WITH.test(said) ? 'who' : 'met';
  return POSTED.test(said) ? 'posted' : 'do';
}
/** Whether a day has what is asked. */
function has(one: Holds, asks: Asks): boolean {
  if (asks === 'where') return whereSaid(one, false) !== '';
  if (asks === 'who') return one.people.length > 0;
  if (asks === 'met') return one.people.length > 0 || tells(one) !== null;
  if (asks === 'photos') return one.view.photoIds.length > 0;
  return asks === 'posted' ? one.entries.some(({ kind }) => POSTS.has(kind)) : true;
}

/** The answer to where I was, whom I wrote with, which photos there are, or what I did on a day that has something. `none` is how the
 * time is said when it has nothing of what is asked: a whole weekend and not its first day. */
function tell(one: Holds, asks: Asks, life: LeadLife, russian: boolean, none?: string): { say: string; used: Entry | null } {
  const date = (has(one, asks) ? null : none) ?? dateSaid(one.day, russian);
  if (asks === 'photos') {
    const n = one.view.photoIds.length;
    const places = placesOf(one);
    if (n) return { say: russian ? `${date}, фото: ${ru.thousandsRu(n)}${places.length ? `, места: ${places.map(ru.placeRu).join(', ')}` : ''}.` : `On ${date} I took ${count(n, 'photo')}${places.length ? ` in ${joined(places)}` : ''}.`, used: null };
    const { say, used } = told(one, life, russian);
    return { say: `${russian ? `Фото за ${date} здесь нет.` : `No photo here is from ${date}.`} ${sayAgain(say, date, russian)}`, used };
  }
  if (asks === 'where') {
    const where = whereSaid(one, russian);
    if (where) return { say: russian ? `${date}, ${where}.` : `On ${date} I ${where}.`, used: null };
    const home = life.homes?.get(one.day.slice(0, 7));
    if (russian) return { say: `Ни одно фото за ${date} не говорит, где это было.${home ? ` Дом тогда: ${ru.placeRu(home)}.` : ''}`, used: null };
    return { say: `No photo from ${date} says where I was.${home ? ` Home was ${home} then.` : ''}`, used: null };
  }
  if (asks === 'posted') {
    const post = one.entries.find(({ kind }) => POSTS.has(kind));
    if (post) return { say: stop(phrase(post, russian)), used: post };
    const { say, used } = told(one, life, russian);
    return { say: `${russian ? `Моих постов за ${date} здесь нет.` : `No post of mine here is from ${date}.`} ${sayAgain(say, date, russian)}`, used };
  }
  // whom I met: my own words say it before my chats do
  if (asks === 'who' || (asks === 'met' && !tells(one))) {
    const people = one.people.length ? peopleSaid(life, one.people, russian) : '';
    if (people) return { say: russian ? `${date}, в переписке: ${people}.` : `On ${date} I wrote with ${people}.`, used: null };
    const { say, used } = told(one, life, russian);
    return { say: `${russian ? `Моих сообщений за ${date} на этом телефоне нет.` : `This phone keeps no message of mine from ${date}.`} ${sayAgain(say, date, russian)}`, used };
  }
  return told(one, life, russian);
}

const CHATTY = new Set(['chat', 'AI chat', 'comment', 'searches', 'music', 'watched']);
/** The lines under a day's answer: what I noted and planned before what was said in chats. */
function linesOf({ entries }: Holds, used: Entry | null): Entry[] {
  const left = entries.filter((entry) => entry !== used);
  return [...left.filter(({ kind }) => !CHATTY.has(kind)), ...left.filter(({ kind }) => CHATTY.has(kind))].slice(0, 30);
}

// ---------- the answer ----------

const WEEKDAY_RU = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const wordsIn = (text: string) => text.match(/[\p{L}\p{N}']+/gu) ?? [];
const isName = (name: string | null, word: string) => name !== null && ru.nameHas(name, word.replace(/'s$/u, ''));
/** "I wrote to Anna on Christmas", but "at New Year". */
const onDay = (name: string) => `${name === 'New Year' ? 'at' : 'on'} ${name}`;
/** What a day is called after «за» and «на»: «Пасху», «мой день рождения». */
const forDay = (name: string) => name.replace(/^Пасха$/u, 'Пасху').replace(/^Мой /u, 'мой ');

/** A question about a day, read whole. `someone` is whose birthday it means, when it isn't mine. */
function read(question: string, life: LeadLife, named: () => string | null) {
  const said = plainly(question);
  const birthday = BIRTHDAY.test(said);
  const mine = birthday && MINE.test(said);
  const someone = birthday && !mine ? named() : null;
  const born = mine ? (life.birthday?.('me') ?? null) : someone ? (life.birthday?.(someone) ?? null) : null;
  const short = someone && callThem(life, [someone])[0];
  const asked = birthday && !born ? null : dayAsked(question, life.today, born, short ? { en: `${short}'s birthday`, ru: `День рождения (${ru.personRu(short)})` } : null);
  return { said, russian: ru.isCyrillic(said), asked, mine, someone, born };
}

/** Who else a question about a day names, when all its other words are for a day: null when it is about something else, '' for nobody. */
function whoElse(rest: string, someone: string | null, named: () => string | null, more?: Set<string>): string | null {
  const left = wordsIn(rest).filter((word) => !LIGHT.has(word) && !SAYING.has(word) && !more?.has(word) && !isName(someone, word));
  if (!left.length) return '';
  const person = named();
  return person && left.every((word) => isName(person, word)) ? person : null;
}

const inCareToo = (russian: boolean) => (russian ? 'относится ко времени, к которому я отношусь бережно. Оно в «Моей истории».' : 'is from a time I handle with care. It is in My story.');

/** What Ask says to a question about one day, or one that comes every year; null when it is about something else. `named`
 * is the person the question names. */
export function aboutDay(question: string, life: LeadLife, marks: Marks, named: () => string | null = () => null): Reply | null {
  if (!life.dayOf) return null;
  const { said, russian, asked, someone } = read(question, life, named);
  if (!asked) return null;
  const { groups, every, name } = asked;
  const days = groups.flat();
  const asks = asksWhat(said);
  const person = whoElse(asks === 'photos' ? asked.rest.replace(/\bmany\b|сколько/u, ' ') : asked.rest, someone, named);
  if (person === null) return null;
  if (asked.none) return { kind: 'unknown', why: russian ? 'Такого дня в календаре нет.' : 'There is no such day in the calendar.', rest: [], sure: true };
  if (!every && (!days.length || days.every((day) => day > life.today))) return null; // still to come

  // a time I handle with care stays closed, unless the question says the day with its year
  const inCare = (day: string) => !asked.plain && !!careOf(life.mine, day);
  const hidden = careHidden(marks, asked.plain ? `in ${monthTitle(days[0].slice(0, 7))}` : '', life.today);
  const open = days.filter((day) => day <= life.today && !inCare(day));
  const closed = () => days.some((day) => inCare(day) && !life.dayOf?.(day).empty);
  if (person) return withPerson(person, question, { ...asked, groups: groups.map((group) => group.filter((day) => open.includes(day))) }, life, hidden, russian);
  const out = every && (marks.gone.size || marks.quiet.size) ? (one: string) => outOfTouch(marks, one) : null;
  const here = holding(life, open, hidden, out);

  if (every) {
    const { en } = name as Say;
    const all = groups.flatMap((group) => group.map((day) => here.get(day)).find(Boolean) ?? []);
    if (!all.length) {
      return { kind: 'unknown', why: closed() ? (russian ? `Всё, что здесь есть за этот день, ${inCareToo(true)}` : `What I have from ${en} ${inCareToo(false)}`) : russian ? 'Ни за один год здесь нет ничего за этот день.' : `Nothing here is from ${en} in any year.`, rest: [], sure: true };
    }
    const row = (one: Holds): Entry => {
      const line = tells(one);
      if (line && asks !== 'where' && asks !== 'who') return line;
      const held = (asks === 'where' && whereSaid(one, russian)) || heldSaid(one, life, russian);
      return held ? { day: one.day, kind: 'day', text: russian ? upper(held) : `I ${held}` } : (line ?? one.entries[0]);
    };
    const counted = USUALLY.test(said) && all.length >= 3 ? usually(all, asks, life, marks, en, russian) : null;
    if (counted) {
      const rows = (asks !== 'where' ? all : [...all.filter((one) => has(one, asks)), ...all.filter((one) => !has(one, asks))]).map(row).filter(Boolean);
      return { kind: 'answer', say: counted, from: 'counted', lines: rows.slice(0, 3), rest: rows.slice(3), sure: true };
    }
    const first = all.find((one) => has(one, asks)) ?? all[0];
    const others = all.filter((one) => one !== first).map(row).filter(Boolean);
    return { kind: 'answer', say: tell(first, asks, life, russian).say, from: 'data', lines: others.slice(0, 3), rest: others.slice(3), sure: true, day: first.day };
  }

  const held = days.flatMap((day) => here.get(day) ?? []);
  const one = held[0] ?? null;
  if (!one && closed()) return { kind: 'answer', say: russian ? `Этот день ${inCareToo(true)}` : `${when(days[0])} ${inCareToo(false)}`, from: 'data', lines: [], rest: [], sure: true, day: days[0] };
  if (asked.week) return weekTold(held, asked.week, asks, days, life, russian);
  if (!one) return nothingFrom(days[0], life, russian, spanOf(asked));
  // a weekend is told day by day, each that has what is asked
  const having = held.filter((each) => has(each, asks));
  const all = (asked.weekend && having.length ? having : [one]).map((each) => ({ each, ...tell(each, asks, life, russian, asked.weekend && weekendSaid(days[0], russian)) }));
  const lines = (asked.weekend ? held : [one]).flatMap((each) => linesOf(each, all.find((some) => some.each === each)?.used ?? null));
  return { kind: 'answer', say: all.map(({ say }) => say).join(' '), from: 'data', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true, day: all[0].each.day };
}

/** A week as one time: where I was, whom I wrote with on the most days, how many photos, and my own words that say the most. */
function weekTold(held: Holds[], { start, from }: { start: Say; from: Say }, asks: Asks, days: string[], life: LeadLife, russian: boolean): Reply {
  if (!held.length) return nothingFrom(days[days.length - 1], life, russian, from);
  const latest = [...held].reverse();
  const sum = (all: string[][]) => {
    const n = new Map<string, number>();
    for (const some of all) for (const each of some) n.set(each, (n.get(each) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  };
  const places = sum(latest.map(({ view }) => view.places.map(([name]) => name)));
  const whole: Holds = {
    day: latest[0].day,
    view: { ...latest[0].view, photoIds: latest.flatMap(({ view }) => view.photoIds), places, trip: latest.find(({ view }) => view.trip)?.view.trip ?? null } as DayView,
    people: sum(latest.map(({ people }) => people)).map(([name]) => name),
    entries: latest.flatMap(({ entries }) => entries),
  };
  const people = whole.people.length ? peopleSaid(life, whole.people, russian) : '';
  const photos = whole.view.photoIds.length;
  const what = asks === 'where' ? whereSaid(whole, russian) : asks === 'who' || asks === 'met' ? people && (russian ? `в переписке: ${people}` : `wrote with ${people}`) : asks === 'photos' ? photos > 0 && (russian ? `фото: ${ru.thousandsRu(photos)}` : `took ${count(photos, 'photo')}`) : '';
  const all = what || heldSaid(whole, life, russian);
  const line = asks === 'do' || !all ? tells(whole) ?? (all ? null : whole.entries[0]) : null;
  const say = [all && (russian ? `${start.ru}: ${all}.` : `${start.en} I ${all}.`), line && stop(phrase(line, russian))].filter(Boolean).join(' ');
  const lines = linesOf(whole, line ?? null);
  return { kind: 'answer', say: say || (russian ? `За ${from.ru} здесь есть только страницы дней.` : `The days of ${from.en} have their own pages here.`), from: 'data', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true, ...(say ? {} : { day: whole.day }) };
}

/** A Saturday and its Sunday, as one: "the weekend of Dec 19, 2026", «19 и 20 декабря 2026». */
function weekendSaid(day: string, russian: boolean): string {
  if (!russian) return `the weekend of ${when(day)}`;
  const sunday = addDays(day, 1);
  return `${day.slice(0, 7) === sunday.slice(0, 7) ? Number(day.slice(8)) : dateSaid(day, true)} и ${dateSaid(sunday, true)}`;
}

/** How a time of several days is said after "from" and «за», or null for one day. */
const spanOf = ({ weekend, week, groups }: Pick<DayAsked, 'weekend' | 'week' | 'groups'>): Say | null =>
  week ? week.from : weekend ? { en: weekendSaid(groups[0][0], false), ru: weekendSaid(groups[0][0], true) } : null;

/** That there is nothing from a day, or from some days that end with it, and the nearest day that has something: never one in care. */
function nothingFrom(day: string, life: LeadLife, russian: boolean, span: Say | null = null): Reply {
  const away = (one: string) => Math.abs(dayNumber(one) - dayNumber(day));
  const [nearest] = (life.days?.() ?? []).filter((one) => away(one) <= NEAR && !careOf(life.mine, one)).sort((a, b) => away(a) - away(b));
  const near = nearest ? holding(life, [nearest], null).get(nearest) : undefined;
  const time = span ? (russian ? span.ru : span.en) : day === life.today ? (russian ? 'сегодня' : 'today') : dateSaid(day, russian);
  const nothing = russian ? `За ${time} здесь ${day === life.today ? 'пока ' : ''}ничего нет.` : `Nothing here is from ${time}${day === life.today ? ' yet' : ''}.`;
  return { kind: 'unknown', why: `${nothing}${near ? nearestSaid(near.day, russian) : ''}`, rest: near ? linesOf(near, null).slice(0, 6) : [], sure: true, noteOn: day };
}
const nearestSaid = (day: string, russian: boolean) => (russian ? ` Ближайший день, за который что-то есть: ${dateSaid(day, true)}.` : ` The nearest day with something is ${when(day)}.`);

const LATEST = 5; // what I usually do is counted over so many years: places and people change
/** How many of the latest years that have something from a day: "3 of the last 5 years here", "all 4 years here". */
function ofYears(k: number, n: number): string {
  const few = Math.min(n, LATEST);
  const years = `${n > few ? `last ${few}` : few} years here`;
  return k < few ? `${k} of the ${years}` : `all ${n > few ? `of the ${years}` : years}`;
}
/** The same in Russian, before what is counted: «За последние 5 лет, которые здесь есть: ». */
const yearsRu = (n: number) => `За ${n > LATEST ? `последние ${LATEST} лет` : `${n} ${ru.plural(n, 'год', 'года', 'лет')}`}, которые здесь есть: `;
const timesRu = (k: number) => `${k} ${ru.plural(k, 'раз', 'раза', 'раз')}`;

/** What at least half of the latest years have in common: "In 4 of the last 5 years here I was in Berlin on Christmas. I wrote with Anna in 3
 * of them." Null when nothing comes back. Someone who has died, or whom I keep out of Today, isn't named. `name` is null for a day
 * the answer has named already. */
function usually(all: Holds[], asks: Asks, life: LeadLife, marks: Marks, name: string | null, russian: boolean): string | null {
  const on = name === null ? 'that day' : onDay(name);
  const back = (some: Holds[], of: (one: Holds) => string[]) => {
    const n = new Map<string, number>();
    for (const one of some) for (const each of new Set(of(one))) n.set(each, (n.get(each) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  };
  const n = all.length;
  if (asks === 'where') {
    // of the years whose photos say where I was, the latest
    const known = all.filter((one) => placesOf(one).length);
    const few = known.slice(0, LATEST);
    const [place] = back(few, placesOf);
    if (!place) return null;
    const [town, k] = place;
    if (russian) return `Фото говорят, где я, за ${known.length} из ${n} ${ru.plural(n, 'года', 'лет', 'лет')}. ${known.length > LATEST ? `В последние ${LATEST}: ` : ''}${ru.placeRu(town)}, ${k} из ${few.length}.`;
    const often = few.length === 1 ? town : k === few.length ? `${town} ${k === 2 ? 'both times' : 'every time'}` : `${town} ${k === 1 ? 'once' : `${k} times`}`;
    return `My photos say where I was ${on} in ${known.length} of ${n} years${known.length > LATEST ? `. In the last ${LATEST} of those it was ${often}` : `: ${often}`}.`;
  }
  const latest = all.slice(0, LATEST);
  const most = ([, k]: [string, number]) => k > 1 && k * 2 >= latest.length;
  const [there] = asks === 'do' ? back(latest, placesOf).filter(most) : [];
  const people = back(latest, (one) => one.people).filter(most).filter(([who]) => !outOfTouch(marks, who)).slice(0, 2);
  if (!there && !people.length) return null;
  if (russian) return `${yearsRu(n)}${[there && `${ru.placeRu(there[0])}, ${timesRu(there[1])}`, ...people.map(([who, k]) => `переписка (${peopleSaid(life, [who], true)}), ${timesRu(k)}`)].filter(Boolean).join('; ')}.`;
  const wrote = people.map(([who, k]) => ({ who: peopleSaid(life, [who], false), k }));
  if (there) return `In ${ofYears(there[1], n)} I was in ${there[0]} ${on}.${wrote.length ? ` I wrote with ${joined(wrote.map(({ who, k }, i) => `${who} in ${k === latest.length ? 'all' : k}${i ? '' : ' of them'}`))}.` : ''}`;
  return `In ${ofYears(wrote[0].k, n)} I wrote with ${wrote[0].who} ${on}${wrote[1] ? `, and in ${wrote[1].k} with ${wrote[1].who}` : ''}.`;
}

// ---------- someone on that day ----------

/** Whose words a line of a chat has, when it is with this person: theirs and my answer, theirs, or mine to them. */
function sideOf(entry: Entry, who: string): 'both' | 'them' | 'me' | null {
  const chat = CHAT.exec(entry.text);
  if (chat) return chat[1] === who ? 'both' : null;
  const alone = readSaid(entry.text);
  if (!alone) return null;
  return alone.by === who ? 'them' : alone.by === null && alone.to === who ? 'me' : null;
}

/** Of some lines, those that say something about this person: what they wrote me, what I wrote to them, or both and my own lines that name them. */
function withThem(life: LeadLife, who: string, asks: 'wrote' | 'mine' | null, entries: Entry[]): Entry[] {
  const sides = entries.flatMap((entry) => {
    const side = entry.kind === 'chat' ? sideOf(entry, who) : null;
    return side && !(asks === 'wrote' && side === 'me') && !(asks === 'mine' && side === 'them') ? [{ entry, both: side === 'both' }] : [];
  });
  sides.sort((a, b) => Number(b.both) - Number(a.both) || b.entry.text.length - a.entry.text.length); // the longest says most
  const own = asks ? [] : naming(life, who, entries.filter(({ kind }) => kind !== 'chat' && kind !== 'person'));
  return [...own, ...sides.map(({ entry }) => entry)];
}

/** "What did Anna write on May 9, 2021?", "Did I write with Anna on Christmas?": the lines of that day with them, or of the latest such
 * day that has some. */
function withPerson(who: string, question: string, { groups, every, name, weekend, week }: DayAsked, life: LeadLife, hidden: ((entry: Entry) => boolean) | null, russian: boolean): Reply {
  const reads = personAsked(who, question)?.asks;
  const asks = reads === 'wrote' || reads === 'mine' ? reads : null;
  const short = callThem(life, [who])[0];
  const wanted = new Set(groups.flat());
  const near = every ? null : (week ? [...wanted].pop() : [...wanted][0]) ?? null;
  const span = near ? spanOf({ weekend, week, groups }) : null;
  const by = new Map<string, Entry[]>();
  const around: Entry[] = [];
  for (const entry of life.found) {
    if (entry.day.length !== 10 || hidden?.(entry)) continue;
    const day = wanted.has(entry.day) ? entry.day : entry.wrote && wanted.has(entry.wrote) ? entry.wrote : null;
    if (day) by.set(day, [...(by.get(day) ?? []), entry]);
    else if (near && Math.abs(dayNumber(entry.day) - dayNumber(near)) <= NEAR) around.push(entry);
  }
  const all = groups.flatMap((group) => {
    // of a week the latest day with them
    const day = (week ? [...group].reverse() : group).find((one) => withThem(life, who, asks, by.get(one) ?? []).length);
    return day ? [{ day, lines: withThem(life, who, asks, by.get(day) ?? []) }] : [];
  });
  if (all.length) {
    const [{ day, lines: [first, ...same] }, ...others] = all;
    const lines = [...same, ...others.map(({ lines: [top] }) => top)];
    return { kind: 'answer', say: stop(phrase(first, russian)), from: first.kind === 'chat' ? 'chats' : 'data', lines: lines.slice(0, 3), rest: lines.slice(3, 30), sure: true, day };
  }
  const away = (one: string) => Math.abs(dayNumber(one) - dayNumber(near as string));
  const close = near ? withThem(life, who, asks, around).sort((a, b) => away(a.day) - away(b.day)) : [];
  const hint = close.length ? nearestSaid(close[0].day, russian) : '';
  if (russian) return { kind: 'unknown', why: `${ru.personRu(short)}${near && !week ? `, ${span ? span.ru : dateSaid(near, true)}` : ''}: ${every ? 'ни за один год ничего нет за этот день.' : week ? `за ${week.from.ru} здесь ничего нет.` : weekend ? 'за эти выходные здесь ничего нет.' : 'за этот день здесь ничего нет.'}${hint}`, rest: close.slice(0, 6), sure: true };
  const on = near ? (span ? span.en : when(near)) : (name as Say).en;
  const why = asks === 'wrote' ? `This phone keeps no words of ${short}'s from ${on}` : asks === 'mine' ? `This phone keeps nothing I wrote to ${short} ${week ? on.replace(/^the/u, 'in the') : near ? `on ${on}` : onDay(on)}` : `Nothing here from ${on} is about ${short}`;
  return { kind: 'unknown', why: `${why}${every ? ', in any year' : ''}.${hint}`, rest: close.slice(0, 6), sure: true };
}

// ---------- something else on that day ----------

/** A question about something of one day that is over ("What did I eat on May 9, 2021?"): the day, the question without it and that
 * day's lines, so a line of another day never answers it. Null when it names no such day, or one I handle with care. */
export function thatDay(question: string, life: LeadLife, marks: Marks): { day: string; days: string[]; span: Say | null; rest: string; lines: Entry[] } | null {
  if (!life.dayOf) return null;
  const { asked } = read(question, life, () => null);
  if (!asked || asked.every || asked.none) return null;
  const days = asked.groups.flat().filter((day) => day <= life.today);
  if (!days.length || (!asked.plain && days.some((day) => careOf(life.mine, day)))) return null;
  const here = holding(life, days, careHidden(marks, asked.plain ? `in ${monthTitle(days[0].slice(0, 7))}` : '', life.today));
  const held = days.flatMap((day) => here.get(day) ?? []);
  const span = spanOf(asked);
  const all = span ? held : held.slice(0, 1);
  const day = all[0]?.day ?? days[0];
  return { day, days: span ? days : [day], span, rest: squash(asked.rest).trim(), lines: all.flatMap((one) => linesOf(one, null)) };
}

/** That nothing from that day says what the question asks, with the day's own lines and then the nearest others. */
export function notThatDay({ day, days, span, lines }: { day: string; days: string[]; span: Say | null; lines: Entry[] }, others: Entry[], life: LeadLife, russian: boolean): Reply {
  if (!lines.length) return nothingFrom(span ? days[days.length - 1] : day, life, russian, span);
  return { kind: 'unknown', why: russian ? `За ${span ? span.ru : dateSaid(day, true)} здесь об этом ничего нет.` : `Nothing here from ${span ? span.en : when(day)} says so.`, rest: [...new Set([...lines.slice(0, 4), ...others])].slice(0, 12), noteOn: day };
}
/** Whether an answer is told of that day. */
export const saysDay = (say: string, day: string) => say.includes(when(day)) || say.includes(ru.date(when(day)));

// ---------- a day still to come ----------

const REMIND = /^\W*(?:(?:please|hey|ok) )*(?:(?:(?:can|could|will|would) you )?(?:please )?remind me (?:to|tomorrow|today|tonight|on|in|next|this|(about|that))\b|(?:set|make|create|add) (?:me )?a reminder\b)|^[^а-яё]*напомни(?:те)?(?: мне)?(?: (?:пожалуйста|завтра|сегодня|в [а-яё]+|через [а-яё]+))* [а-яё]+(?:ть|ться|ти|чь)(?![а-яё])/u;
/** "Remind me to call Mom tomorrow": nothing here can ring, but a note with that day on it is on Today when the day is near. */
export function reminder(question: string, today: string): Reply | null {
  const said = plainly(question);
  const found = REMIND.exec(said);
  if (!found) return null;
  const russian = ru.isCyrillic(said);
  const soon = soonAsked(said, today);
  const day = dayAsked(said, today)?.next ?? (soon && !soon.month ? soon.from : null);
  if (found[1] && !day) return null; // "Remind me about our trip to Lisbon" asks to remember it
  const close = day !== null && day <= addDays(today, 1);
  const called = !day ? null : day === today ? (russian ? 'сегодня' : 'today') : day === addDays(today, 1) ? (russian ? 'завтра' : 'tomorrow') : russian ? dateSaid(day, true) : when(day);
  const what = squash(question.replace(/^.*?\b(?:remind me|reminder)(?: (?:to|about|that))?|^.*?напомни(?:те)?(?: мне)?/iu, ' ')
    .replace(/\b(?:tomorrow|today|tonight|(?:on|this|next) (?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:this|next) week(?:end)?|on (?:\w+ \d{1,2}(?:st|nd|rd|th)?|\d{1,2} \w+))(?!\w)|(?<![а-яё])(?:завтра|сегодня|послезавтра|пожалуйста|в (?:понедельник|вторник|среду|четверг|пятницу|субботу|воскресенье)|\d{1,2} [а-яё]+я)(?![а-яё])/giu, ' '))
    .replace(/^\s*(?:to|about|that)\s+/u, '').replace(/[\s.!?,]+$/u, '').trim();
  return {
    kind: 'answer', from: 'app', lines: [], rest: [], sure: true, plan: day ?? addDays(today, 1), ...(what ? { planned: upper(what) } : {}),
    say: russian ? `Это можно записать ${called ? `на ${called}` : 'с датой'}. Напоминаний Selfkeeper не присылает, но запись будет на экране «Сегодня»${close ? '' : ', когда этот день близко'}.`
      : `I can write it down ${called ? `for ${called}` : 'with a date'}. Selfkeeper sends no reminders, but it will be on Today${close ? '' : ' when that day is near'}.`,
  };
}

/** "What will I do on Christmas?", "Do I have anything on January 5?": what I wrote down for that day, whose birthday it is, and what
 * it was like in the years before. Null for a day that is over, and for New Year's Eve, which has guesses of its own (future.ts), unless
 * there are none (`eve`). Before that, what a calendar says: the weekday of a date, or when a holiday is. */
export function aboutDayToCome(question: string, life: LeadLife, marks: Marks, named: () => string | null = () => null, eve = false): Reply | null {
  if (!life.dayOf) return null;
  const { said, russian, asked, mine, someone, born } = read(question, life, named);
  if ((mine || someone) && !born) {
    if (whoElse(said.replace(UNTIL, ' ').replace(MINE, ' ').replace(BIRTHDAY, ' '), someone, () => null, COMING) !== '') return null;
    const them = someone && callThem(life, [someone])[0];
    return { kind: 'unknown', why: russian ? (them ? `Дня рождения (${ru.personRu(them)}) нет в моих данных.` : 'Моего дня рождения нет в моих данных.') : `${them ? `${them}'s` : 'My own'} birthday isn't in my data.`, rest: [], sure: true };
  }
  const calendar = asked && (daysUntil(said, asked, someone, life.today, russian) ?? dateOf(said, asked, someone, life.today, russian));
  // a calendar knows it, not my data, unless it is somebody's birthday
  if (calendar) return { kind: 'answer', say: calendar, from: born ? 'counted' : 'app', lines: [], rest: [], sure: true };
  const day = asked?.next;
  if (!asked || !day || (!eve && soonAsked(said, life.today)?.eve)) return null;
  const once = !asked.every && !asked.past.length && asked.groups.flat()[0] === day; // a date with its year: it can only be to come
  if (!once && !FUTURE.test(said) && (!TO_COME.test(said) || USUALLY.test(said))) return null;
  const person = whoElse(asked.rest, someone, named, COMING);
  if (person === null || (person && outOfTouch(marks, person))) return null;
  const { name } = asked;
  const called = name?.en ?? when(day);
  const written = planned(life, null, { from: day, until: day, en: called, ru: called, month: null });
  const lines = person ? naming(life, person, written) : written;
  const sure = person ? '' : certain(life.coming?.(day, day) ?? [], russian);
  if (lines.length) return { kind: 'answer', say: `${sure ? `${sure} ` : ''}${russian ? 'Вот что записано на этот день.' : `This is what I wrote down for ${called}.`}`, from: 'mine', lines, rest: [], sure: true };

  const open = asked.past.map((group) => group.filter((one) => !careOf(life.mine, one)));
  const here = holding(life, open.flat(), careHidden(marks, '', life.today), marks.gone.size || marks.quiet.size ? (one) => outOfTouch(marks, one) : null);
  const all = open.flatMap((group) => group.map((one) => here.get(one)).find(Boolean) ?? []);
  const asks = asksWhat(said);
  const before = name && all.length >= 3 ? (person ? together(all, person, life, name.en, russian) : usually(all, asks, life, marks, null, russian)) : null;
  if (before && person) return { kind: 'answer', say: before, from: 'counted', lines: [], rest: [], sure: true, plan: day };
  const none = russian ? `На ${name ? forDay(name.ru) : dateSaid(day, true)} пока ничего не записано.` : `I haven't written anything down for ${called}.`;
  if (before) return { kind: 'answer', say: `${sure ? `${sure} ` : ''}${none} ${before}`, from: 'counted', lines: [], rest: [], sure: true, plan: day };
  // "on March 14": nothing of that day, but there may be a guess about its month
  const month = FUTURE.test(said) && !sure && !person && soonAsked(said, life.today)?.month === day.slice(0, 7) ? aboutFuture(question, life, marks, named) : null;
  if (month?.kind === 'answer' && month.from === 'guess') return { ...month, say: `${none} ${month.say}`, plan: day };
  return { kind: 'unknown', why: `${none}${sure ? ` ${sure}` : ''}`, rest: [], sure: true, plan: day };
}

const WHEN_IS = /^(?:when(?:'s| is| will)|что за день|когда)(?![\p{L}])/u;
/** "What day is it today?", "What day of the week was March 14, 2021?", "When is Easter?": what a calendar says. Null for anything else. */
function dateOf(said: string, asked: DayAsked, someone: string | null, today: string, russian: boolean): string | null {
  const { every, name, next, none } = asked;
  const rest = asked.rest.replace(WEEKDAY_ASKED, ' ').replace(WHEN_IS, ' ');
  const holiday = WHEN_IS.test(said) && !!name && !BIRTHDAY.test(said);
  const day = every || holiday ? next : asked.groups.flat()[0];
  if (none || !day || (!holiday && !WEEKDAY_ASKED.test(said)) || whoElse(rest, someone, () => null, COMING) !== '') return null;
  const long = russian ? `${ru.dayLabel(day)}, ${WEEKDAY_RU[weekdayOf(day)]}` : longDate(day);
  if (day === today) return russian ? `Сегодня ${long}.` : `Today is ${long}.`;
  if (holiday && !/\d/u.test(name.en)) return russian ? `${upper(name.ru)}: ${long}.` : `${upper(name.en)} is on ${long}.`;
  return russian ? `${upper(long)}.` : `${when(day)} ${day > today ? 'is' : 'was'} a ${long.split(',')[0]}.`;
}

/** "How many days until New Year?", «Сколько дней до моего дня рождения?» */
const UNTIL = /^(?:and |so )?(?:how (?:many (?:more )?days|long|far|soon)(?: (?:is it|are|there|do i have|left|away|is there|to go))*(?: (?:until|till|til|to|before|is))|(?:а )?(?:сколько|через сколько)(?: (?:ещё|еще|осталось|дней|дня|времени))* (?:до|будет))(?![\p{L}])/u;
function daysUntil(said: string, asked: DayAsked, someone: string | null, today: string, russian: boolean): string | null {
  // New Year is two days here, its eve and January 1
  const day = asked.name?.en === 'New Year' && !/\beve\b/u.test(said) ? (today.endsWith('-01-01') ? today : `${Number(today.slice(0, 4)) + 1}-01-01`) : asked.next;
  if (!day || !UNTIL.test(said) || whoElse(asked.rest.replace(UNTIL, ' '), someone, () => null, COMING) !== '') return null;
  const left = dayNumber(day) - dayNumber(today);
  if (russian) return left ? `Осталось ${left} ${ru.plural(left, 'день', 'дня', 'дней')}. ${asked.name ? `${upper(asked.name.ru)}: ` : ''}${ru.dayLabel(day)}, ${WEEKDAY_RU[weekdayOf(day)]}.` : 'Это сегодня.';
  const called = asked.name && !/\d/u.test(asked.name.en) ? asked.name.en : null;
  return left ? `${count(left, 'day')} until ${called ? `${called}, ${longDate(day)}` : longDate(day)}.` : `${called ? upper(called) : longDate(day)} is today.`;
}

/** How often I wrote with someone on a day: "In 1 of the last 5 years here I wrote with Anna on Christmas.", or when I last did. */
function together(all: Holds[], who: string, life: LeadLife, name: string, russian: boolean): string {
  const with_ = (some: Holds[]) => some.filter(({ people }) => people.includes(who));
  const k = with_(all.slice(0, LATEST)).length;
  const last = with_(all)[0]?.day.slice(0, 4);
  const them = peopleSaid(life, [who], russian);
  if (russian) return k ? `${yearsRu(all.length)}переписка (${them}), ${timesRu(k)}.` : last ? `Последняя переписка (${them}) в этот день была в ${last} году.` : `За этот день переписки (${them}) на этом телефоне нет.`;
  if (k) return `In ${ofYears(k, all.length)} I wrote with ${them} ${onDay(name)}.`;
  return last ? `The last time I wrote with ${them} ${onDay(name)} was in ${last}.` : `This phone keeps nothing I wrote to ${them} ${onDay(name)}.`;
}
