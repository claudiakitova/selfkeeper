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

import { kindsOf } from './kinds.ts';
import { holdsSecret } from './secret.ts';
import { mostTelling, telling, titled } from './telling.ts';
import { apartFromCare, CARE_IS_IN, careHidden, datesIn, gender, monthNumber, notUnasked, outOfTouch, timesIn, type Entry, type Marks } from './ask.ts';
import { careOf } from './chapters.ts';
import { saidDates } from './coming.ts';
import { addDays, count, dayNumber, joined, monthTitle, thousands, when } from './dates.ts';
import { addMonths } from './today.ts';
import { longDate, realDay, type DayView } from './day.ts';
import { asksPlans, fromMyList, FUTURE, planned, soonAsked } from './future.ts';
import { CHAT, naming, personAsked, phrase, type LeadLife, type Reply } from './lead.ts';
import type { Life } from './life.ts';
import { addUp, daysByMood, moodNumber, moodRu, moodSaid, plainMood } from './moods.ts';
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
  /** the day itself in every year it may mean, the newest first: December 25 for Christmas, and not its eve */
  itself?: string[];
  /** a time the search answers too, "lately" for its last three months, a month with its counts. Here it only says what I did in it, day by day */
  loose?: 'lately' | 'month';
};

// ---------- the days of a year ----------

const two = (n: number) => String(n).padStart(2, '0');
const iso = (year: number, month: number, day: number) => `${year}-${two(month)}-${two(day)}`;
export const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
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
  ['old new year|стар(?:ый|ого|ым|ому) нов(?:ый|ого|ым|ому) год(?:а|у|ом)?', { en: 'Old New Year', ru: 'Старый Новый год' }, (y) => [iso(y, 1, 14)]],
  ["new year'?s?'? eve|nye", { en: "New Year's Eve", ru: '31 декабря' }, (y) => [iso(y, 12, 31), iso(y + 1, 1, 1)]], // its photos and wishes come after midnight
  ["new year'?s'? day", { en: "New Year's Day", ru: '1 января' }, (y) => [iso(y, 1, 1)]],
  ["new year(?:'?s)?|нов(?:ый|ого|ым|ому) год(?:а|у|ом)?|новогодн[а-я]+ ночь", { en: 'New Year', ru: 'Новый год' }, (y) => [iso(y - 1, 12, 31), iso(y, 1, 1)]],
  ['christmas eve|сочельник', { en: 'Christmas Eve', ru: 'Сочельник' }, (y) => [iso(y, 12, 24)]],
  ['christmas(?: day)?|католическ[а-я]+ рождеств[а-я]+', { en: 'Christmas', ru: 'Рождество' }, (y) => [iso(y, 12, 25), iso(y, 12, 24)]],
  ['рождеств(?:о|а|е|у|ом)', { en: 'Christmas', ru: 'Рождество' }, (y) => [iso(y, 1, 7), iso(y, 1, 6), iso(y - 1, 12, 25), iso(y - 1, 12, 24)]],
  ["boxing day|(?:saint |st\\.? )stephen'?s day", { en: 'Boxing Day', ru: '26 декабря' }, (y) => [iso(y, 12, 26)]],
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
/** A week or a weekend that another day names ("the week before Christmas 2023", «неделя после моего дня рождения»), or that is counted back from now. */
const WEEK_BY = at('(?:(?:in|on|over|during|for|at) )?(?:the )?(week|weekend)(?: (?:right|just))? (before|after|following|leading up to|of)|(?:(?:в|на|за) )?(недел|выходн)[а-я]+ (до|перед|после)');
const BEFORE_LAST = at('(?:(?:in|on|over|during|for|at) )?(?:the )?(week|weekend) before last(?! \\p{L})|(?:(?:в|на|за) )?позапрошл[а-я]+ (недел|выходн)[а-я]+');
const WEEKS_AGO = at(`(?:${N}|(a couple(?: of)?)) weeks? ago|(?:(?:${N_RU}|(пару)) )?недел[юиь] назад`);
/** Days counted back from today: "the last 3 days", "the past few days", "the last two weeks", "the past month", «за последние 10 дней». */
const MANY_OF = '(\\d{1,3}|two|three|four|five|six|seven|eight|nine|ten)';
const MANY_OF_RU = '(\\d{1,3}|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять)';
const LAST_DAYS = at(`(?:(?:in|over|during|for|within|from) )?(?:the |these )?(?:last|past) (?:(?:${MANY_OF}|(few|couple(?: of)?)) )?(days|nights|weeks)(?! (?:of|before|in|at)(?![a-z]))|(?:(?:in|over|during|for|within) )?the past (month)|(?:(?:за|в|во) )?(?:эти )?последние (?:(?:${MANY_OF_RU}|(пару|несколько)) )?(дней|дня|дни|ночей|ночи|недели|недель)|за последний (месяц)`);
/** From one day to another: "from April 10 to 15, 2025", "May 1 - May 9", «с 10 по 15 апреля». "May 1 and May 9" without "between" are two days. */
const ANY_MONTH = `(?:${MONTH.replace('(', '(?:')}|${MONTH_RU.replace('(', '(?:')})`;
const A_DATE = `(?:${ANY_MONTH} (?:the )?\\d{1,2}(?:st|nd|rd|th)?|(?:the )?\\d{1,2}(?:st|nd|rd|th|-?го)?(?:(?: of)? ${ANY_MONTH})?)(?: (?:19|20)\\d\\d(?: года?)?)?`;
const FROM_TO = at(`(?:(from|between|с|со|от|между) )?(${A_DATE})(?: ?[-–—] ?| (to|till|until|through|and|по|до|и) )(${A_DATE})`);
/** Now and the time before it: "What have I been doing lately?", and what asks that with no word for the time. */
/** "since Monday", "since last week", «с прошлой недели»: from then until today. */
const SINCE_THEN = at(`(?:ever )?since|(?:со?)(?= (?:прошл|понедельник|вторник|сред|четверг|пятниц|суббот|воскресень|вчера|позавчера|\\d{1,2}(?:-?го)? ${MONTH_RU.replace('(', '(?:')}|рождества|нового года|пасхи)(?!.* (?:по|до) ))`);
/** What stands after «с», as it stands after «в»: «с понедельника», «со среды», «со вчерашнего дня». */
const sinceRu = (text: string) => text.replace(/вчерашнего дня/u, 'вчера').replace(/(понедельник|вторник|четверг)а(?![а-яё])/u, '$1').replace(/(сред|пятниц|суббот)ы(?![а-яё])/u, '$1у').replace(/воскресенья(?![а-яё])/u, 'воскресенье');
const LATELY = at('lately|recently|of late|these days|(?:недавно|в последнее время)');
const WHATS_UP = /^(?:so |and |hey )?(?:what(?:'s| is| has)(?: been)? (?:new|up|happening|going on)(?: with me| in my life)?|what have i been (?:up to|doing)|how have i been|что (?:у меня )?нового(?: у меня)?|чем я (?:живу|занимаюсь))$/u;
const THIS_MONTH = /this month|эт(?:ом|от) месяц/u;
/** The evening before last, or the one before the day the question has named already. */
const NIGHT_BEFORE_LAST = at('(?:the )?night before last|позапрошл[а-я]+ ноч[а-я]+');
/** "The first week of May 2026", "the last weekend of 2025", "at the end of April", «в начале мая»: some days of a month or a year. */
const NTH = '(first|1st|second|2nd|third|3rd|fourth|4th|last)';
const NTH_RU = '(перв|втор|трет|четв[её]рт|последн)[а-я]+';
const WEEK_OF_MONTH = at(`(?:(?:in|on|over|during|for|at) )?(?:the )?${NTH} (week|weekend) (?:of|in) (?:${MONTH}|(last|this) month|${YEAR}|(last|this) year)|(?:(?:в|на|за) )?${NTH_RU} (недел|выходн)[а-я]+ ${MONTH_RU}`);
const PART_OF_MONTH = at(`(?:(?:at|in|by) )?(?:the )?(beginning|start|middle|end) of (?:${MONTH}|(last|this) month)|(?:in )?(early|mid|late)[- ]${MONTH}|(?:в )?(начал|середин|кон)[а-я]+ ${MONTH_RU}`);
const TODAY = at("today|tonight|this (?:morning|afternoon|evening)|сегодня|(?:how|what)(?:'s| is| was| has| did| does) my day(?: (?:been|going|go|look(?:ing)?(?: like)?|like))?|как(?:ой)? (?:у меня |прош[её]л |проходит |выглядит )?(?:мой )?день"); // "How was my day?"
const WEEKDAY = at(`(?:(?:last|past|this past|this) )?(${WEEKDAYS.join('|')})|(?:(?:прошл|эт)[а-я]+ )?(?:(${WEEKDAYS_RU.join('|')})(?:е|у|ь|ья|ю|и)?)`);
/** "Next Tuesday", «в следующую субботу», and a weekday with nothing else said ("on Tuesday", "what about Saturday?") are the coming one. */
const NEXT_WEEKDAY = at(`(?:(?:on|for|this) )?(?:(?:the )?(?:next|coming|upcoming) )(${WEEKDAYS.join('|')})|(?:(?:в|во|на) )?(?:следующ|ближайш|предстоящ)[а-я]+ (?:(${WEEKDAYS_RU.join('|')})(?:е|у|ь|ья|ю|и)?)`);
/** «Что у меня на субботу?», but «в ночь на субботу» and «что было на субботу» are over. */
const FOR_WEEKDAY_RU = at(`()на (?:эт[а-я]+ )?(${WEEKDAYS_RU.join('|')})(?:е|у|ь|ья|ю|и)?`);
const NOT_AHEAD_RU = /(?<!\p{L})(?:ноч[а-я]+|со? \p{L}+|был[аои]?|прошл\p{L}+) на (?!\p{L}*нед)|(?<!\p{L})был[аои]?(?!\p{L})/u;
const ONLY_WEEKDAY = new RegExp(`^(?:(?:what|how) about )?(?:(?:on|this) )*(${WEEKDAYS.join('|')})$|^(?:а )?(?:(?:что )?насч[её]т )?(?:во? )?(?:эт[а-я]+ )?(?:(${WEEKDAYS_RU.join('|')})(?:е|у|ь|ья|ю|и|ы|а)?)$`, 'u');
/** "Saturday next week", «на следующей неделе в субботу»: that day of the week that starts next Monday. */
const DAY_NEXT_WEEK = at(`(?:on )?(${WEEKDAYS.join('|')})(?: of)? next week|next week(?:,? on|,? this)? (${WEEKDAYS.join('|')})|(?:во? )?(${WEEKDAYS_RU.join('|')})(?:е|у|ь|ья|ю|и)? (?:на )?следующей недел[еи]|(?:на )?следующей неделе,? (?:во? )?(${WEEKDAYS_RU.join('|')})(?:е|у|ь|ья|ю|и)?`);

/** My question as it is read here: small letters, one kind of apostrophe, single spaces, «Новый 2024 год» as «новый год 2024». */
const plainly = (question: string) =>
  squash(casefold(question).replace(/[’‘`]/g, "'").replace(/[?!,"“”«»]/g, ' ').replace(/(?<=\p{L})\.(?=\s|$)/gu, ' ').replace(/(?<![а-я])(нов(?:ый|ого|ым|ому)) ((?:19|20)\d\d)(?:-?(?:й|ый|го|м))? (год(?:а|у|ом)?)/gu, '$1 $3 $2')).trim();

/** Some days in a row by their dates: "From Dec 18 to 24, 2023" at the start of a sentence, "Dec 18 to 24, 2023" after "from"; «18–24 декабря 2023». */
function datesSaid(days: string[], starts: boolean): Say {
  const [first, last] = [days[0], days[days.length - 1]];
  const [from, until] = [when(first), when(last)];
  const same = first.slice(0, 4) === last.slice(0, 4);
  const en = `${same ? from.replace(/, \d+$/u, '') : from} to ${first.slice(0, 7) === last.slice(0, 7) ? until.replace(/^\p{L}+ /u, '') : until}`;
  const [day, month, year] = [Number(first.slice(8)), ru.OF_MONTHS[Number(first.slice(5, 7)) - 1], first.slice(0, 4)];
  const russian = first.slice(0, 7) === last.slice(0, 7) ? `${day}–${ru.date(until)}` : `${day} ${month}${same ? '' : ` ${year}`} – ${ru.date(until)}`;
  return { en: starts ? `From ${en}` : en, ru: russian };
}
/** The Saturday of the last weekend before a day, of the first one after it, or of its own week. */
function saturdayBy(day: string, side: 'before' | 'after' | 'of'): string {
  const weekday = weekdayOf(day);
  if (side === 'before') return addDays(day, -(weekday || 7) - 1);
  if (side === 'after') return addDays(day, (6 - weekday + 7) % 7 || 7);
  return addDays(day, weekday ? 6 - weekday : -1);
}

/** «Сколько недель до Нового года?» names no week: the day is looked for as in «сколько дней до». */
const inDays = (said: string): string => said.replace(/^((?:а )?(?:через )?сколько (?:(?:ещё|еще|осталось) )*)(?:недел[ьяи]|месяц(?:ев|а)?)(?= )/u, '$1дней');

/** The day or days a question is about, or null. `born` is the birthday the question names, as "06-03" or "1994-06-03", and `theirs` is
 * what it's called when it isn't mine. */
export function dayAsked(question: string, today: string, born: string | null = null, theirs: Say | null = null, /** only a piece of my question: "since Monday" */ piece = false): DayAsked | null {
  const said = inDays(plainly(question));
  const now = Number(today.slice(0, 4));
  const cut = (text: string, found: RegExpExecArray) => `${text.slice(0, found.index)} ${text.slice(found.index + found[0].length)}`;
  const one = (day: string | null, found: RegExpExecArray, plain = false): DayAsked =>
    day ? { groups: [[day]], every: false, name: null, plain, rest: cut(said, found), past: [], next: day > today ? day : null, itself: [day] } : { groups: [], every: false, name: null, plain, rest: cut(said, found), past: [], next: null, none: true };
  /** some days in a row, called by their dates: "From Dec 18 to 24, 2023" */
  const toCome = FUTURE.test(said) || TO_COME.test(said) || UNTIL.test(said);
  const some = (days: string[], rest: string, plain: boolean): DayAsked => ({ groups: [days], every: false, name: null, plain, rest, past: [], next: toCome ? days[0] : null, week: { start: datesSaid(days, true), from: datesSaid(days, false) } });
  const pair = (saturday: string, rest: string, plain: boolean): DayAsked => ({ groups: [[saturday, addDays(saturday, 1)]], every: false, name: null, plain, rest, past: [], next: toCome ? saturday : null, weekend: true });
  /** of the years a time comes in, the newest that has begun, or the first that isn't over */
  const which_ = (all: string[][]) => (toCome ? [...all].reverse().find((days) => days[days.length - 1] >= today) : all.find(([first]) => first <= today)) ?? all[0];
  const run = (first: string, n: number) => Array.from({ length: n }, (_, i) => addDays(first, i));
  const monday = (day: string) => addDays(day, -((weekdayOf(day) + 6) % 7));

  const since = toCome || /поздрав/u.test(said) ? null : SINCE_THEN.exec(said); // «поздравила с 8 марта» is no "since"
  if (since) {
    const anchor = dayAsked(sinceRu(said.slice(since.index + since[0].length)), today, born, theirs, true);
    const first = anchor && !anchor.loose && !anchor.none ? (anchor.itself?.find((day) => day <= today) ?? anchor.groups[0]?.[0]) : undefined;
    if (anchor && first && first <= today && first > addDays(today, -366)) return some(run(first, dayNumber(today) - dayNumber(first) + 1), `${said.slice(0, since.index)} ${anchor.rest}`, anchor.plain);
  }
  const beforeLast = BEFORE_LAST.exec(said);
  if (beforeLast && !toCome) {
    if (/^(?:weekend|выходн)/u.test(beforeLast[1] ?? beforeLast[2])) return pair(addDays(monday(today), weekdayOf(today) % 6 === 0 ? -9 - 7 : -9), cut(said, beforeLast), false);
    return some(run(addDays(monday(today), -14), 7), cut(said, beforeLast), false);
  }
  const weekBy = WEEK_BY.exec(said);
  if (weekBy) {
    const from = weekBy.index + weekBy[0].length;
    const anchor = dayAsked(said.slice(from), today, born, theirs, true);
    // "the week before I moved" names no day
    if (anchor?.itself?.length && !anchor.weekend && !anchor.week) {
      const side = /^(?:before|leading|до|перед)/u.test(weekBy[2] ?? weekBy[4]) ? 'before' : /^(?:after|following|после)/u.test(weekBy[2] ?? weekBy[4]) ? 'after' : 'of';
      const long = !/^(?:weekend|выходн)/u.test(weekBy[1] ?? weekBy[3]);
      const days = anchor.itself.map((day) => (long ? run(side === 'before' ? addDays(day, -7) : side === 'after' ? addDays(day, 1) : monday(day), 7) : run(saturdayBy(day, side), 2)));
      const wanted = which_(days);
      const rest = `${said.slice(0, weekBy.index)} ${anchor.rest}`;
      return long ? some(wanted, rest, anchor.plain) : pair(wanted[0], rest, anchor.plain);
    }
  }
  const weeksAgo = WEEKS_AGO.exec(said);
  if (weeksAgo && !toCome) {
    const n = weeksAgo[2] || weeksAgo[4] ? 2 : numberSaid(weeksAgo[1] ?? weeksAgo[3]);
    const days = run(addDays(monday(today), -7 * n), 7);
    const rest = cut(said, weeksAgo);
    const on = WEEKDAY.exec(rest); // "on Friday two weeks ago"
    if (!on) return some(days, rest, false);
    const day = days[((on[1] ? WEEKDAYS.indexOf(on[1]) : WEEKDAYS_RU.indexOf(on[2])) + 6) % 7];
    return { ...one(day, weeksAgo), rest: cut(rest, on) };
  }
  /** the days that end today, called by how many they are */
  const back = (n: number, rest: string): DayAsked => {
    const ago = `${n} ${ru.plural(n, 'день', 'дня', 'дней')}`;
    return { groups: [run(addDays(today, 1 - n), n)], every: false, name: null, plain: false, rest, past: [], next: null, week: { start: { en: `In the last ${n} days`, ru: `За последние ${ago}` }, from: { en: `the last ${n} days`, ru: `последние ${ago}` } } };
  };
  const lastDays = LAST_DAYS.exec(said);
  if (lastDays && !toCome) {
    const [many, some] = [lastDays[1] ?? lastDays[5], lastDays[2] ?? lastDays[6]];
    const weeks = /^(?:week|недел)/u.test(lastDays[3] ?? lastDays[7] ?? '');
    const n = lastDays[4] || lastDays[8] ? 30 : (many ? numberSaid(many) : some && /^(?:couple|пару)/u.test(some) ? 2 : weeks ? 3 : 7) * (weeks ? 7 : 1);
    if (n > 1 && n <= 366) return back(n, cut(said, lastDays));
  }
  const beforeThat = NIGHT_BEFORE_LAST.exec(said);
  if (beforeThat) return one(addDays(today, -2), beforeThat);
  const weekOf = WEEK_OF_MONTH.exec(said);
  const partOf = weekOf ? null : PART_OF_MONTH.exec(said);
  const some_ = weekOf ?? partOf;
  if (some_) {
    let rest = cut(said, some_);
    const [month, near, year, nearYear] = weekOf ? [weekOf[3] ?? weekOf[9], weekOf[4], weekOf[5], weekOf[6]] : [some_[2] ?? some_[5] ?? some_[7], some_[3], undefined, undefined];
    const then = year || near || nearYear ? null : A_YEAR.exec(rest);
    if (then) rest = cut(rest, then);
    const written = year ?? then?.[1];
    const m = month ? (/^[а-яё]/u.test(month) ? MONTHS_RU.indexOf(month) : MONTHS.indexOf(month.slice(0, 3))) + 1 : 0;
    const start = (y: number) => {
      const first = near ? `${(near === 'last' ? addDays(`${today.slice(0, 7)}-01`, -1) : today).slice(0, 7)}-01` : iso(y, m || 1, 1);
      const last = m || near ? addDays(iso(Number(first.slice(0, 4)) + (first.slice(5, 7) === '12' ? 1 : 0), (Number(first.slice(5, 7)) % 12) + 1, 1), -1) : iso(y, 12, 31);
      if (!weekOf) {
        const part = some_[1] ?? some_[4] ?? some_[6];
        return /^(?:beg|sta|ear|нач)/u.test(part) ? run(first, 10) : /^(?:mid|сер)/u.test(part) ? run(addDays(first, 10), 10) : run(addDays(first, 20), dayNumber(last) - dayNumber(first) - 19);
      }
      const which = weekOf[1] ?? weekOf[7];
      const n = /^(?:last|посл)/u.test(which) ? -1 : /^(?:first|1|перв)/u.test(which) ? 0 : /^(?:second|2|втор)/u.test(which) ? 1 : /^(?:third|3|трет)/u.test(which) ? 2 : 3;
      if (!/^(?:weekend|выходн)/u.test(weekOf[2] ?? weekOf[8])) return run(n < 0 ? addDays(last, -6) : addDays(first, 7 * n), 7);
      const saturday = n < 0 ? addDays(last, -((weekdayOf(last) + 1) % 7)) : addDays(first, ((6 - weekdayOf(first) + 7) % 7) + 7 * n);
      return run(saturday, 2);
    };
    const inYear = written ? Number(written) : nearYear ? now - (nearYear === 'last' ? 1 : 0) : then ? (then[2] ? now - 1 : now - numberSaid(then[3] ?? then[4])) : null;
    const days = inYear === null ? which_([start(now + 1), start(now), start(now - 1)]) : start(inYear);
    return weekOf && days.length === 2 ? pair(days[0], rest, !!written) : some(days, rest, !!written);
  }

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
    // "the week before New Year" ends with December 31
    const itself = (years: number[]) => years.flatMap((y) => { const days = real(on(y)); return days.slice(name.en === 'New Year' ? -1 : 0).slice(0, 1); });
    const all: string[][] = [];
    const next = [now, now + 1, now + 2, now + 3, now + 4].flatMap((y) => real(on(y)).slice(0, 1)).find((day) => day >= today) ?? null;
    for (let y = now + 1; y >= now - 90; y--) {
      const over = real(on(y)).filter((day) => day <= today);
      if (over.length) all.push(over);
    }
    if (year) {
      const days = real(on(year));
      return { groups: days.length ? [days] : [], every: false, name, plain, rest, past: all, next: days.length && days[0] >= today ? days[0] : null, itself: itself([year]), ...(days.length ? {} : { none: true as const }) };
    }
    if (!which) return { groups: all, every: true, name, plain, rest, past: all, next, itself: itself(Array.from({ length: 92 }, (_, i) => now + 1 - i)) };
    // on Christmas itself the last Christmas is a year ago; "this Christmas" in July is still to come
    const newest = all[0] as string[] | undefined;
    const wanted = THIS.test(which) ? (newest && dayNumber(today) - dayNumber(newest[0]) < 183 ? newest : null) : all.find((days) => days.every((day) => day < today));
    return { groups: wanted ? [wanted] : [], every: false, name, plain, rest, past: all, next, itself: wanted ? [wanted[name.en === 'New Year' ? wanted.length - 1 : 0]] : [] };
  };

  /** from one date to another, the month and the year said once or twice; null when that is no time, or a long one, which the search counts by its months */
  const between = (from: string, until: string, others: string): DayAsked | null => {
    const parts = [from, until].map((part) => {
      const russian = DAY_MONTH_RU.exec(part);
      const date = russian ?? DAY_MONTH.exec(part) ?? MONTH_DAY.exec(part);
      const words = !date ? ['', /\d+/u.exec(part)?.[0] ?? ''] : russian || /^\d/u.test(date[1]) ? [date[2], date[1]] : [date[1], date[2]];
      return { month: !words[0] ? 0 : (russian ? MONTHS_RU.indexOf(words[0]) : MONTHS.indexOf(words[0].slice(0, 3))) + 1, day: Number(words[1]), year: Number(/(?:19|20)\d\d/u.exec(part)?.[0] ?? 0) };
    });
    const [a, b] = parts;
    if (!a.month && !b.month) return null; // "from 5 to 7"
    let rest = others;
    const then = a.year || b.year ? null : A_YEAR.exec(rest);
    if (then) rest = cut(rest, then);
    const [m, n] = [a.month || b.month, b.month || a.month];
    const over = n < m ? 1 : 0; // "from December 28 to January 3"
    const span = (year: number): string[] => {
      const [start, end] = [realDay(iso(year, m, a.day)), realDay(iso(b.year && a.year ? b.year : year + over, n, b.day))];
      const long = start && end ? dayNumber(end) - dayNumber(start) + 1 : 0;
      return start && long > 1 && long <= 62 ? run(start, long) : [];
    };
    const written = a.year || (b.year ? b.year - over : then ? (then[1] ? Number(then[1]) : then[2] ? now - 1 : now - numberSaid(then[3] ?? then[4])) : 0);
    const all = (written ? [written] : [now + 1, now, now - 1]).map(span).filter((some_) => some_.length);
    return all.length ? some(which_(all), rest, !!(a.year || b.year || then?.[1])) : null;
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
  const fromTo = FROM_TO.exec(said);
  const days = fromTo && !(/^(?:and|и)$/u.test(fromTo[3] ?? '') && !/^(?:between|между)$/u.test(fromTo[1] ?? '')) ? between(fromTo[2], fromTo[4], cut(said, fromTo)) : null;
  if (days) return days;
  if (DAYS_APART.some((apart) => apart.test(said))) return null;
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
  const weekAfter = DAY_NEXT_WEEK.exec(said);
  if (weekAfter) {
    const [en, ru] = [weekAfter[1] ?? weekAfter[2], weekAfter[3] ?? weekAfter[4]];
    const wanted = en ? WEEKDAYS.indexOf(en) : WEEKDAYS_RU.indexOf(ru);
    return one(addDays(today, 7 - ((weekdayOf(today) + 6) % 7) + ((wanted + 6) % 7)), weekAfter);
  }
  const coming = NEXT_WEEKDAY.exec(said) ?? (NOT_AHEAD_RU.test(said) ? null : FOR_WEEKDAY_RU.exec(said)) ?? (piece ? null : ONLY_WEEKDAY.exec(said.replace(/[\s?!.,…]+$/u, '')));
  if (coming) {
    const wanted = coming[1] ? WEEKDAYS.indexOf(coming[1]) : WEEKDAYS_RU.indexOf(coming[2]);
    return one(addDays(today, ((wanted - weekdayOf(today) + 6) % 7) + 1), coming);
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
    const lately = /^(?:in|over|during|for) the last/u.test(week[0]); // "in the last week" runs up to today
    const [first, last, which] = (week[1] && !lately) || week[4] ? [addDays(monday, -7), addDays(monday, -1), WEEKS.last] : week[3] || week[5] ? [monday, today, WEEKS.this] : [addDays(today, -6), today, WEEKS.days];
    const days: string[] = [];
    for (let day = first; day <= last; day = addDays(day, 1)) days.push(day);
    return { ...one(days[0], week), groups: [days], next: null, week: which };
  }
  const lately = WHATS_UP.test(said) ? said : LATELY.exec(said)?.[0];
  if (lately) return { ...back(30, said.replace(lately, ' ')), loose: 'lately' };
  const about = said.replace(/\babout may$/u, 'in may'); // the search takes "may" for the verb there
  const { times, vague } = timesIn(about, today);
  const months = vague && !times.length ? [...datesIn(about, today).months] : [];
  // "in May" is the latest one, and on May 3 it is still last year's
  const month = times.length === 1 && times[0][1] === times[0][2] ? times[0][1] : months.length === 1 ? 12 * now + months[0] - 1 - (iso(now, months[0], 15) > today ? 12 : 0) : null;
  if (month === null || toCome || USUALLY.test(said) || /\b(?:every|each)\b|(?<![а-яё])кажд/u.test(said)) return null;
  const first = iso(Math.floor(month / 12), (month % 12) + 1, 1);
  if (first > today) return null;
  const end = addDays(iso(Math.floor((month + 1) / 12), ((month + 1) % 12) + 1, 1), -1);
  const [current, last, title] = [THIS_MONTH.test(said), end < today ? end : today, first.slice(0, 7)];
  return {
    ...back(1, said.replace(TIME_SAID, ' ')), groups: [run(first, dayNumber(last) - dayNumber(first) + 1)], plain: /(?:19|20)\d\d/u.test(said), loose: 'month',
    week: current ? { start: { en: 'This month', ru: 'В этом месяце' }, from: { en: 'this month', ru: 'этот месяц' } } : { start: { en: `In ${monthTitle(title)}`, ru: upper(ru.during(month, month)) }, from: { en: monthTitle(title), ru: ru.date(when(title)) } },
  };
}

/** Words that ask about a day and nothing else in it. With any other word ("What did I read on Sunday?") the question is
 * about something of that day, and the search answers it. */
const LIGHT = new Set(
  `what what's whats did do does i was were am are is been be being doing done up to happen happened happening where who whom with my me mine we us our the a an week
on in at of from it that this there any anything everything something thing things else going go went gone about tell show remember day date night evening morning how have
had has spend spent celebrate celebrated celebrating meet met see saw talk talked talking write wrote writing text texted chat chatted post posted share shared
message messages messaged photo photos picture pictures pics take took taken life and for during around usually normally typically always every each year years most often please
что чем чём кто кем кому где куда как какой каким каком у я мы мне меня со мной нас мой моя моё мое мои моего моём моем моей делал делала делали было был была были случилось случалось произошло
происходило с в во на за к о об обо про из и а же ли расскажи расскажите покажи помню помнишь день дня дне вечер вечером ночь ночью утро утром тогда это этот отмечал отмечала отмечали праздновал
праздновала праздновали занимался занималась занимались занимаюсь происходит встречал встречала встречали провел провела провёл провели прошел прошёл прошла прошло прошли общался общалась общались говорил говорила переписывался
переписывалась писал писала писали виделся виделась виделись видел видела ездил ездила ездили делаю делаем бываю бывает провожу проводим отмечаю отмечаем праздную празднуем встречаю встречаем пишу пишем общаюсь переписываюсь обычно всегда каждый каждого год года чаще всего фото`.split(/\s+/),
);
/** The words for what somebody said, beside their name, and for a day still to come. */
const SAYING = new Set('say said tell told ask asked answer answered reply replied send sent call together сказал сказала сказали написал написала ответил ответила спросил спросила вместе'.split(' '));
const COMING = new Set(
  `will i'll we'll won't gonna going plan plans planned calendar schedule agenda next coming happens like probably likely у буду будем будет будут план планы планах планов запланировано записано
календаре есть ли собираюсь собираемся отмечать праздновать встречать делать напишет провести следующий следующее следующую куда иду идем идём еду едем пойду пойдем пойдём лечу летим going where`.split(/\s+/),
);
const TO_COME = /(?<![\p{L}'])(?:am i|are we|do (?:i|we) have|what(?:'s| is) (?:on|up|planned|happening|going on)|(?:what|how)(?:'s| is| does) my (?:day|week|weekend)(?: (?:today|tomorrow))? (?:look(?:s|ing)?(?: like)?|like)|как(?:ая|ой|ие) у меня (?:неделя|день|выходные)|как выглядит мо[а-я]+ (?:неделя|день)|plans?|planned|is there (?:anything|something)|is (?:anything|something) (?:on|planned|happening|going on))(?![\p{L}])|(?<![\p{L}])(?:план[а-я]*|запланирован[а-я]*|есть ли|что у (?:меня|нас)|собира(?:юсь|емся)|куда (?:(?:я|мы) )?(?:иду|ид[её]м|еду|едем|пойду|пойд[её]м|лечу|летим)|что (?:там )?(?:(?:в|на) )?(?:эт(?:у|от) )?во? (?:эт(?:у|от) )?(?:понедельник|вторник|среду|четверг|пятницу|субботу|воскресенье)(?=[\s?!.]*$))(?![\p{L}])/u;
const POSTED = /(?<![\p{L}])(?:post(?:ed)?|share(?:d)?|запостил[а]?|выложил[а]?|постил[а]?)(?![\p{L}])/u;
/** Whom I wrote with, not whom I met: "Who did I talk to on Christmas?" */
const WROTE_WITH = /(?<![\p{L}])(?:wr(?:ite|ote|iting)|text(?:ed)?|messag(?:e|es|ed)|chat(?:ted)?|talk(?:ed|ing)?|писал[аи]?|переписывал(?:ся|ась|ись)|общал(?:ся|ась|ись)|пишу|переписываюсь|общаюсь)(?![\p{L}])/u;
/** "What was May 2026 like?", "Tell me about last month": the search has a sentence for that. */
const LIKE = /^(?:how|tell|show|describe)\b|\blike$|^(?:как(?:им|ой|ая|ое)?|расскажи|покажи|опиши)(?![а-яё])/u;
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
    if (entry.day.length !== 10 || entry.kind === 'person' || entry.timeless || (entry.plan && entry.day === life.today)) continue; // a plan for today has not happened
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
/** What a day held, as the end of a sentence: "was in Berlin, wrote with Anna and took 3 photos". `home` is said when nothing else says where. */
function heldSaid(one: Holds, life: LeadLife, russian: boolean, home?: string): string {
  const photos = one.view.photoIds.length;
  const people = one.people.length ? peopleSaid(life, one.people, russian) : '';
  const parts = russian
    ? [whereSaid(one, true) || (home && `дом: ${ru.placeRu(home)}`), people && `в переписке: ${people}`, photos && `фото: ${ru.thousandsRu(photos)}`]
    : [whereSaid(one, false) || (home && `lived in ${home}`), people && `wrote with ${people}`, photos && `took ${count(photos, 'photo')}`];
  const some = parts.filter(Boolean) as string[];
  return russian ? some.join('; ') : joined(some);
}

/** My own words of a day, the ones that say most first: a note, my diary or a post before what my calendar says. */
const TELLS = ['my line', 'my note', 'diary', 'Keep note', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'calendar'];
const tells = ({ entries }: Holds): Entry | null => TELLS.map((kind) => mostTelling(entries.filter((entry) => entry.kind === kind || (kind === 'X post' && !TELLS.includes(entry.kind) && / post$/u.test(entry.kind))))).find(Boolean) ?? null;
const dateSaid = (day: string, russian: boolean) => (russian ? ru.date(when(day)) : when(day));
/** A second sentence about the same day doesn't say its date again. */
const sayAgain = (say: string, date: string, russian: boolean) => (russian ? say.replace(`${date}, `, 'В тот день ') : say.replace(`On ${date} `, 'That day ').replace(`On ${date}, `, 'That day '));
const stop = (text: string) => (/[.!?…](?:[”»"])?$/u.test(text) ? text : `${text}.`);
export const upper = (text: string) => `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;

/** One day in a sentence or two, and the line it was told with. */
function told(one: Holds, life: LeadLife, russian: boolean): { say: string; used: Entry | null } {
  const line = tells(one);
  const held = heldSaid(one, life, russian);
  const date = dateSaid(one.day, russian);
  if (line) return { say: `${stop(phrase(titled(line), russian))}${held ? ` ${russian ? upper(held) : `I ${held}`}.` : ''}`, used: line };
  if (held) return { say: russian ? `${date}, ${held}.` : `On ${date} I ${held}.`, used: null };
  const other = one.entries[0];
  return { say: other ? stop(phrase(titled(other), russian)) : russian ? `За ${date} здесь есть только страница дня.` : `${date} has its own page here.`, used: other ?? null };
}

type Asks = 'where' | 'who' | 'met' | 'photos' | 'posted' | 'do';
const POSTS = kindsOf(['Facebook post', 'Instagram post', 'X post', 'Instagram story']);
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
    if (post) return { say: stop(phrase(titled(post), russian)), used: post };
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
/** The title of an AI chat and what I searched for say the least of a day. */
const TITLES = new Set(['AI chat', 'searches']);
/** The lines under a day's answer: what I noted and planned before what was said in chats, and titles after all of it. */
function linesOf({ entries }: Holds, used: Entry | null): Entry[] {
  const left = entries.filter((entry) => entry !== used);
  return [...left.filter(({ kind }) => !CHATTY.has(kind)), ...left.filter(({ kind }) => CHATTY.has(kind) && !TITLES.has(kind)), ...left.filter(({ kind }) => TITLES.has(kind))].slice(0, 30);
}

// ---------- the answer ----------

export const WEEKDAY_RU = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const wordsIn = (text: string) => text.match(/[\p{L}\p{N}']+/gu) ?? [];
const isName = (name: string | null, word: string) => name !== null && (ru.nameHas(name, word.replace(/'s$/u, '')) || inACase(name, word));
/** Whether a word is a Russian name in one of its cases: «светы» and «свете» are Света, «соколова» is Соколов. */
const CASE = /^(?:[аяуюыие]|[оеы][ймю]|ого|ому|ую|ая|ых)$/u;
const inACase = (name: string, word: string) => ru.isCyrillic(word) && wordsIn(casefold(name)).some((part) => {
  const [stem, said] = [part.replace(/ё/gu, 'е').replace(/[аяьй]$/u, ''), word.replace(/ё/gu, 'е')];
  return stem.length > 1 && ru.isCyrillic(part) && said.startsWith(stem) && CASE.test(said.slice(stem.length));
});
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
  const { said, russian, asked: asked_, someone } = read(question, life, named);
  const now = howIAm(said, life, marks, russian);
  if (now) return now;
  const daily = dailyAsked(said, life);
  const over = daily ? overDays(daily, question, said, life, marks, russian) : bestDay(question, said, life, marks, russian);
  if (over) return over;
  const two = (daily && asked_ && sideBySide(daily, asked_, life, russian)) || (asked_?.week || asked_?.weekend ? null : eachOf(said, life, marks, named, russian));
  if (two) return two;
  if (!asked_) return null;
  // "when" asks for the day only beside "the most"
  const [when_, most] = [HOUR.test(said), THE_MOST.test(said) || THE_LEAST.test(said)];
  const kind = daily && whoElse(asked_.rest.replace(HOUR, ' '), someone, () => null, COUNTING) === '' ? daily : null;
  // the sleep of last night belongs to today: a night goes by the day I woke up
  const nights = kind === 'sleep' && (YESTERDAY.test(said) || NIGHT_BEFORE_LAST.test(said)) && !BEFORE.test(said) && asked_.groups.flat().length === 1;
  const asked = nights ? { ...asked_, groups: [[addDays(asked_.groups[0][0], 1)]] } : asked_;
  if (asked.loose === 'month' && asked.groups[0][0].slice(0, 7) === life.today.slice(0, 7) && !kind && !someMonth(life)) return nothingFrom(life.today, life, russian, asked.week!.from);
  const { groups, every, name } = asked;
  const days = groups.flat();
  const counts = HOW_MANY_MESSAGES.test(said) && !every;
  const asks = counts ? 'who' : asksWhat(said);
  const person = kind ? '' : whoElse(asks === 'photos' || counts ? asked.rest.replace(COUNTED_WORDS, ' ') : asked.loose === 'month' && LIKE.test(said) ? asked.rest.replace(/\blike\s*$/u, ' ') : asked.rest, someone, named);
  if (person === null) return null;
  if (asked.none) return { kind: 'unknown', why: russian ? 'Такого дня в календаре нет.' : 'There is no such day in the calendar.', rest: [], sure: true };
  if (!every && (!days.length || days.every((day) => day > life.today))) return null; // still to come

  // a time I handle with care stays closed, unless the question says the day with its year
  const inCare = (day: string) => !asked.plain && !!careOf(life.mine, day);
  const hidden = careHidden(marks, asked.plain ? `in ${monthTitle(days[0].slice(0, 7))}` : '', life.today);
  const open = days.filter((day) => day <= life.today && !inCare(day));
  const closed = () => days.some((day) => inCare(day) && !life.dayOf?.(day).empty);
  if (person && !asked.loose) {
    const reply = withPerson(person, question, { ...asked, groups: groups.map((group) => group.filter((day) => open.includes(day))) }, life, hidden, russian);
    return counts && reply.kind === 'answer' && reply.day ? countedByMonth(reply, reply.day.slice(0, 7), person, life, russian) : reply;
  }
  // the search has the rest, counted
  if (asked.loose && (kind || person || !(asks === 'do' || (asks === 'posted' && asked.loose === 'lately')) || (LIKE.test(said) && timesIn(said, life.today).times.length > 0) || days.some(inCare))) return null;
  if (kind) {
    const reply = numbersOf(kind, asked, groups.map((group) => group.filter((day) => open.includes(day))), said, life, russian);
    // "When did I walk yesterday?": there is no hour here
    return reply?.kind === 'answer' && when_ && !most ? { ...reply, say: `${noHours(kind, russian)} ${reply.say}` } : reply;
  }
  // "What happened in April 2024?" asks for no one either: whom I wrote with then is said without those the app doesn't bring up by itself
  const ofMonth = !!asked.loose && asks !== 'who' && asks !== 'met';
  const out = (every || ofMonth) && (marks.gone.size || marks.quiet.size || marks.maybe?.size) ? (one: string) => (ofMonth ? notUnasked : outOfTouch)(marks, one) : null;
  const here = holding(life, open, hidden, out);

  if (every) {
    const { en } = name as Say;
    // New Year's Eve is December 31. The first hours of January 1 are the same night, and are told only when no December 31 has anything
    const eve = en === "New Year's Eve" ? groups.flatMap((group) => here.get(group[0]) ?? []) : [];
    const all = eve.length ? eve : groups.flatMap((group) => group.map((day) => here.get(day)).find(Boolean) ?? []);
    if (!all.length) {
      return { kind: 'unknown', why: closed() ? (russian ? `Всё, что здесь есть за этот день, ${inCareToo(true)}` : `What I have from ${en} ${inCareToo(false)}`) : russian ? 'Ни за один год здесь нет ничего за этот день.' : `Nothing here is from ${en} in any year.`, rest: [], sure: true };
    }
    const row = (one: Holds): Entry => {
      const line = tells(one);
      if (line && asks !== 'where' && asks !== 'who') return line;
      const held = (asks === 'where' && whereSaid(one, russian)) || heldSaid(one, life, russian);
      return held ? { day: one.day, kind: 'day', text: russian ? upper(held) : `I ${held}` } : (line ?? one.entries[0]);
    };
    const night = en === "New Year's Eve" && !eve.length ? (russian ? 'За 31 декабря здесь нет ничего ни за один год. ' : 'Nothing here is from Dec 31 in any year. ') : '';
    const counted = USUALLY.test(said) && all.length >= 3 && !night ? usually(all, asks, life, marks, en, russian) : null;
    if (counted) {
      const rows = (asks !== 'where' ? all : [...all.filter((one) => has(one, asks)), ...all.filter((one) => !has(one, asks))]).map(row).filter(Boolean);
      return { kind: 'answer', say: counted, from: 'counted', lines: rows.slice(0, 3), rest: rows.slice(3), sure: true };
    }
    const first = all.find((one) => has(one, asks)) ?? all[0];
    const others = all.filter((one) => one !== first).map(row).filter(Boolean);
    return { kind: 'answer', say: `${night}${tell(first, asks, life, russian).say}`, from: 'data', lines: others.slice(0, 3), rest: others.slice(3), sure: true, day: first.day };
  }

  const held = days.flatMap((day) => here.get(day) ?? []);
  const one = held[0] ?? null;
  const night = one && name?.en === "New Year's Eve" && one.day.endsWith('-01-01') ? (russian ? `За ${ru.date(when(addDays(one.day, -1)))} здесь ничего нет. ` : `Nothing here is from ${when(addDays(one.day, -1))}. `) : '';
  const byMonth = (reply: Reply): Reply => (counts && reply.kind === 'answer' ? countedByMonth(reply, (held[held.length - 1]?.day ?? days[0]).slice(0, 7), null, life, russian) : reply);
  if (!one && closed()) return { kind: 'answer', say: russian ? `Этот день ${inCareToo(true)}` : `${when(days[0])} ${inCareToo(false)}`, from: 'data', lines: [], rest: [], sure: true, day: days[0] };
  if (asked.loose && !held.length) return null;
  if (asked.week) return byMonth(weekTold(held, asked.week, asks, days, life, russian, asked.loose === 'month' ? days[0].slice(0, 7) : null, hidden));
  if (!one) return nothingFrom(days[0], life, russian, spanOf(asked));
  // a weekend is told day by day, each that has what is asked
  const having = held.filter((each) => has(each, asks));
  const all = (asked.weekend && having.length ? having : [one]).map((each) => ({ each, ...tell(each, asks, life, russian, asked.weekend && weekendSaid(days[0], russian)) }));
  const lines = (asked.weekend ? held : [one]).flatMap((each) => linesOf(each, all.find((some) => some.each === each)?.used ?? null));
  return byMonth({ kind: 'answer', say: `${night}${all.map(({ say }) => say).join(' ')}`, from: 'data', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true, day: all[0].each.day });
}
/** Whether this month has anything at all, a count that says no day too. */
function someMonth(life: LeadLife): boolean {
  const month = life.months?.get(life.today.slice(0, 7));
  return !!month?.talk.length || (life.days?.() ?? []).some((day) => day.slice(0, 7) === life.today.slice(0, 7) && day <= life.today) || life.found.some(({ day, kind }) => kind !== 'person' && day.slice(0, 7) === life.today.slice(0, 7) && day <= life.today);
}
/** Messages have a count for each month, and none for a day: with one person, or with everybody. */
function countedByMonth(reply: Extract<Reply, { kind: 'answer' }>, month: string, who: string | null, life: LeadLife, russian: boolean): Reply {
  const n = (life.months?.get(month)?.talk ?? []).reduce((sum, [person, some]) => sum + (who === null || person === who ? some : 0), 0);
  if (!n) return reply;
  const them = who === null ? '' : callThem(life, [who])[0];
  return { ...reply, say: `${russian ? `Сообщения здесь посчитаны по месяцам: ${ru.date(when(month))}, ${them ? `${ru.personRu(them)}: ` : ''}${ru.thousandsRu(n)}.` : `Messages are counted by the month here: ${thousands(n)}${them ? ` with ${them}` : ''} in ${monthTitle(month)}.`} ${reply.say}` };
}
const HOW_MANY_MESSAGES = /\b(?:how many|number of) (?:messages|texts)\b|(?<![а-яё])сколько (?:у меня )?(?:было )?сообщени/u;
const COUNTED_WORDS = /\b(?:many|number|texts|get|got|gotten|receive|received)\b|(?<![а-яё])(?:сколько|сделал[аи]?|снял[аи]?|сообщени[а-яё]+|отправил[аи]?|получил[аи]?)(?![а-яё])/gu;

/** How many steps I walked, or how I slept: "How many steps did I walk on May 9?", "How did I sleep last week?", «Сколько я прошла вчера?». */
const WALKED = /\b(?:steps?|walk(?:ed|ing)?|(?:most|least) active (?:week)?day)\b|(?<![а-яё])(?:шаг(?:а|ов|и|ам|ами|ах)?(?![а-яё])|сам[а-я]+ (?:активн|ленив)[а-я]+ д(?:ень|ня)|(?:сколько|много|мало|больше|меньше)(?![а-яё]).*(?:прош(?:ла|[её]л|ли)|ходил[аи]?|хожу)(?![а-яё])|(?:прош(?:ла|[её]л|ли)|ходил[аи]?|хожу)(?![а-яё]).*(?<![а-яё])(?:много|мало|больше|меньше)(?![а-яё]))/u;
const SLEPT = /\b(?:sle(?:ep|pt|eping)|asleep|(?:(?:long|short)est|worst) night)\b|(?<![а-яё])(?:сам[а-я]+ (?:длинн|коротк)[а-я]+ ночь|ночь (?:была )?сам[а-я]+ (?:длинн|коротк)[а-я]+|худш[а-я]+ ночь|сон|сна|спал(?:а|ось|и)?|сплю|поспал[аи]?|выспал(?:ся|ась))(?![а-яё])/u;
/** The hour something was, which neither has here. */
const HOUR = /\b(?:when|(?:at )?what (?:time|hour))\b|(?<![а-яё])(?:когда|во сколько|в котором часу)(?![а-яё])/u;
const TO_BED = /\b(?:go|going|went|gone|get|got) to (?:bed|sleep)\b|\b(?:wake|woke|waking|get|got) up\b|(?<![а-яё])(?:л[её]г(?:ла)? спать|легла|просну(?:лся|лась)|встал[аи]?|у?снул[аи]?|заснул[аи]?)(?![а-яё])/u;
const COUNTING = new Set(
  `many much long far well good bad badly hours hour minutes steps step walk walked walking make made get got sleep slept sleeping asleep total all average per number
lot lots more less fewer better worse longer shorter than compared normal usual most least best worst longest shortest which go went gone going bed wake woke up get fall fell
сколько много часов часа как хорошо плохо шаг шага шагов шаги прошла прошел прошёл прошли сделала сделал сделали ходила ходил сон сна спала спал спалось поспала поспал выспалась выспался всего среднем
мало больше меньше лучше хуже дольше чем обычного обычном сплю спать легла лёг лег проснулась проснулся встала встал уснула уснул заснула заснул`.split(/\s+/),
);
const THE_MOST = /\b(?:most|best|longest)\b|(?<![а-яё])(?:(?:больше|лучше|дольше) всего|лучш(?:ая|ую|ий|ей) (?:ночь|сон))(?![а-яё])/u;
const THE_LEAST = /\b(?:least|fewest|worst|shortest)\b|(?<![а-яё])(?:(?:меньше|хуже) всего|худш(?:ая|ую|ий|ей) (?:ночь|сон))(?![а-яё])/u;
type Daily = 'steps' | 'sleep';
/** Which of the two a question about a day asks for, when my life has any of it. */
function dailyAsked(said: string, life: LeadLife): Daily | null {
  const [walked, slept] = [WALKED.test(said), SLEPT.test(said) || (HOUR.test(said) && TO_BED.test(said))];
  const kind = walked === slept ? null : walked ? 'steps' : 'sleep';
  return kind && [...(life.months?.values() ?? [])].some((month) => month[kind].size) ? kind : null;
}
const noHours = (kind: Daily, russian: boolean) =>
  kind === 'steps' ? (russian ? 'Шаги здесь посчитаны по дням, без времени.' : 'My steps are counted by the day here, without the hour.')
    : russian ? 'Сон записан здесь как число часов за ночь, без времени начала и конца.' : 'My sleep is kept here as hours a night, without the time I went to bed or woke up.';
export const timeSlept = (minutes: number, russian: boolean) => (russian ? `${Math.floor(minutes / 60)} ч ${minutes % 60} мин` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`);
const amountOf = (kind: Daily, n: number, russian: boolean) => (kind === 'sleep' ? timeSlept(n, russian) : russian ? ru.thousandsRu(n) : thousands(n));
const dailyOf = (life: LeadLife, kind: Daily, day: string): number | null => life.months?.get(day.slice(0, 7))?.[kind].get(day) ?? null;
export const mean = (values: number[]) => Math.floor(values.reduce((sum, n) => sum + n, 0) / values.length);
/** "Did I walk more today than yesterday?", "Did I sleep better this week than last week?": both numbers, the later time first. Null when the question
 * names only one time, or one of them has none. */
function sideBySide(kind: Daily, asked: DayAsked, life: LeadLife, russian: boolean): Reply | null {
  const yesterday = addDays(life.today, -1);
  const last = asked.groups.flat().join() === yesterday || (kind === 'sleep' && asked.groups.flat().join() === life.today);
  // "than the night before" is said beside last night
  const other = last && BEFORE_THAT.test(asked.rest) ? dayAsked(asked.rest.replace(BEFORE_THAT, ' the day before yesterday '), life.today) : dayAsked(asked.rest, life.today, null, null, true);
  if (!other || other.every || asked.every || other.none || asked.none || whoElse(other.rest, null, () => null, COUNTING) !== '') return null;
  const night = (day: string) => (kind === 'sleep' ? addDays(day, 1) : day); // "yesterday" beside "today": the nights I woke up from
  // "Did I sleep better today than yesterday?": last night and the one before it
  const both = [asked, other].map(({ groups }) => groups.flat().join());
  const woke = kind === 'sleep' && both.includes(life.today) && both.includes(yesterday);
  const nightOf = (day: string) => (woke || (day !== yesterday && day !== addDays(life.today, -2)) ? day : night(day));
  const times = [asked, other].map(({ groups, week, weekend, plain }) => {
    const days = (week || weekend ? groups.flat() : groups.flat().slice(0, 1).map((day) => (kind === 'sleep' && !plain ? nightOf(day) : day))).filter((day) => day <= life.today && (plain || !careOf(life.mine, day)));
    const held = days.flatMap((day) => dailyOf(life, kind, day) ?? []);
    return { day: days[0] ?? '', days, held, week, weekend, first: groups.flat()[0] };
  }).sort((a, b) => (a.day < b.day ? 1 : -1));
  if (times.some(({ held }) => !held.length) || times[0].day === times[1].day) return null;
  const said = times.map(({ day, held, week, weekend, first }) => {
    const n = amountOf(kind, mean(held), russian);
    const many = !!(week || weekend);
    const time = week ? week.start : weekend ? { en: `on ${weekendSaid(first, false)}`, ru: weekendSaid(first, true) } : day === life.today ? (kind === 'steps' ? { en: 'today', ru: 'сегодня' } : { en: 'last night', ru: 'прошлой ночью' }) : { en: `${kind === 'sleep' ? 'the night before' : 'on'} ${dateSaid(day, false)}`, ru: `${kind === 'sleep' ? 'в ночь на ' : ''}${dateSaid(day, true)}` };
    return { ru: `${time.ru}: ${n}${many ? (kind === 'sleep' ? ' за ночь в среднем' : ' в день в среднем') : ''}${day === life.today && !many && kind === 'steps' ? ' пока' : ''}`, en: `${n}${kind === 'steps' ? ' steps' : ''}${many ? ` a ${kind === 'sleep' ? 'night' : 'day'} on average` : ''} ${time.en.replace(/^(?:This|Last|In|From)/u, (word) => word.toLowerCase())}${day === life.today && !many && kind === 'steps' ? ' so far' : ''}` };
  });
  const lines = times.flatMap(({ days }) => days.flatMap((day): Entry[] => { const n = dailyOf(life, kind, day); return n === null ? [] : [{ day, kind, text: kind === 'sleep' ? (russian ? `Сон: ${timeSlept(n, true)}` : `Slept ${timeSlept(n, false)}`) : russian ? stepsRu(n) : count(n, 'step') }]; }));
  return { kind: 'answer', say: russian ? `${kind === 'sleep' ? 'Сон' : 'Шаги'}. ${upper(said[0].ru)}. ${upper(said[1].ru)}.` : `I ${kind === 'sleep' ? 'slept' : 'walked'} ${said[0].en}, and ${said[1].en}.`, from: 'counted', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true };
}
/** "What did I do on May 1 and May 9?", "yesterday and today": two days in one question, each told by itself, as they were said. Null when it names one. */
function eachOf(said: string, life: LeadLife, marks: Marks, named: () => string | null, russian: boolean): Reply | null {
  const alone = (asked: DayAsked | null) => !!asked && !asked.week && !asked.weekend && !asked.loose && !asked.none && asked.groups.length > 0;
  /** the words for the day: what its rest has no more */
  const words = (part: string, { rest }: DayAsked) => { let i = 0; while (i < rest.length && part[i] === rest[i]) i++; return part.slice(i, i + part.length - rest.length + 1).trim(); };
  for (const joint of said.matchAll(/ (?:and|or|и|или|vs\.?|versus) (?:(?:on|in|в|на) )?/gu)) {
    // the year may be said once, of both: "December 24 and December 25, 2024"
    const years = [said.slice(0, joint.index), said.slice(joint.index + joint[0].length)].map((part) => /(?<=[\d\p{L}]) (?:19|20)\d\d(?= |$)/u.exec(part)?.[0] ?? '');
    const [left, right] = [said.slice(0, joint.index), said.slice(joint.index + joint[0].length)].map((part, i) => part.replace(years[i], ''));
    const [a, b] = [left, right].map((part) => dayAsked(part, life.today, null, null, true));
    if (!a || !b || !alone(a) || !alone(b)) continue;
    const [x, y] = [words(left, a), words(right, b)];
    if (!x || !y || !left.endsWith(x) || !right.startsWith(y)) continue;
    const [start, after] = [left.slice(0, left.length - x.length).replace(/^compare /u, 'what did i do on ').replace(/^сравни /u, 'что я делала '), right.slice(y.length)];
    const then = [years[0] || (/\d/u.test(x) ? years[1] : ''), years[1] || (/\d/u.test(y) ? years[0] : '')];
    const [from, until] = [x + then[0], y + then[1]].map((part) => dayAsked(part, life.today, null, null, true)?.groups[0]?.[0] ?? '');
    if (!years[0] && years[1] && from > until) then[0] = ` ${Number(years[1]) - 1}`; // "December 31 and January 1, 2025"
    const [one, other] = [`${start}${x}${then[0]}${after}`, `${start}${y}${then[1]}${after}`].map((question) => aboutDay(question, life, marks, named));
    if (!one || !other || [one, other].some(({ kind }) => kind !== 'answer' && kind !== 'unknown')) return null;
    const say = [one, other].map((reply) => (reply.kind === 'answer' ? reply.say : reply.kind === 'unknown' ? reply.why.replace(/ (?:The nearest day with something is|Ближайший день, за который что-то есть:) [^.]+\.$/u, '') : ''));
    const lines = [one, other].flatMap((reply) => (reply.kind === 'answer' ? [...reply.lines, ...reply.rest] : []));
    if (one.kind !== 'answer' && other.kind !== 'answer') return { kind: 'unknown', why: say.join(' '), rest: [], sure: true };
    return { kind: 'answer', say: say.join(' '), from: 'data', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true };
  }
  return null;
}
const BEFORE_THAT = / (?:(?:the )?(?:day|night) before(?: (?:that|it|last))?|(?:в )?(?:предыдущ|позапрошл)[а-я]+(?: (?:день|ночь|ночью))?)\s*$/u;
const stepsRu = (n: number) => `${ru.thousandsRu(n)} ${ru.plural(n, 'шаг', 'шага', 'шагов')}`;

/** My steps or my sleep of the days a question means, from every day's own number: the month's average is no answer to "yesterday". */
function numbersOf(kind: Daily, { every, name, week, weekend, groups: all, itself }: DayAsked, open: string[][], said: string, life: LeadLife, russian: boolean): Reply | null {
  const of = (day: string) => dailyOf(life, kind, day);
  const amount = (n: number) => amountOf(kind, n, russian);
  const verb = !russian ? null : { f: { sleep: 'я спала', steps: 'я прошла' }, m: { sleep: 'я спал', steps: 'я прошёл' } }[gender(said) ?? 'none' as never]?.[kind] ?? null;
  const lineOf = (day: string, n: number): Entry => ({ day, kind, text: kind === 'sleep' ? (russian ? `Сон: ${timeSlept(n, true)}` : `Slept ${timeSlept(n, false)}`) : russian ? stepsRu(n) : count(n, 'step') });
  const answered = (say: string, days: [string, number][], day?: string): Reply => {
    const lines = days.map(([one, n]) => lineOf(one, n));
    return { kind: 'answer', say, from: 'counted', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true, ...(day ? { day } : {}) };
  };
  const oneDay = (day: string, n: number): string => {
    const month = [...(life.months?.get(day.slice(0, 7))?.[kind].values() ?? [])];
    const now = day.slice(0, 7) === life.today.slice(0, 7);
    const [date, title] = [dateSaid(day, russian), russian ? ru.date(when(day.slice(0, 7))) : monthTitle(day.slice(0, 7))];
    const beside = month.length < 7 ? '' : russian ? ` В среднем за ${title}: ${amount(mean(month))} ${kind === 'sleep' ? 'за ночь' : 'в день'}.` : ` My average in ${title} ${now ? 'is' : 'was'} ${amount(mean(month))} a ${kind === 'sleep' ? 'night' : 'day'}.`;
    if (kind === 'sleep') return `${day === life.today ? (russian ? 'Прошлой ночью' : 'Last night') : russian ? `В ночь на ${date}` : `The night before ${date}`} ${russian ? `${verb ?? 'сон'} ${amount(n)}` : `I slept ${amount(n)}`}.${beside}`;
    if (day === life.today) return russian ? `Сегодня ${verb ? `${verb} ` : ''}пока ${stepsRu(n)}.${beside}` : `Today I've walked ${count(n, 'step')} so far.${beside}`;
    return russian ? `${date}${verb ? ` ${verb}` : ':'} ${stepsRu(n)}.${beside}` : `On ${date} I walked ${count(n, 'step')}.${beside}`;
  };
  // Christmas is the 25th here, and not its eve
  const held = open.flatMap((group) => (week || weekend ? group : every ? group.filter((day) => itself?.includes(day)) : group.slice(0, 1))).flatMap((day): [string, number][] => { const n = of(day); return n === null ? [] : [[day, n]]; });

  if (!held.length) {
    if (!open.flat().length) return null; // a time I handle with care
    const days = [...(life.months?.values() ?? [])].flatMap((month) => [...month[kind].keys()]).sort();
    const [first, last] = [days[0], days[days.length - 1]];
    const asked = all.flat();
    const beyond = asked.every((day) => day > last) || asked.every((day) => day < first);
    if (every || beyond) {
      const time = every ? (name as Say) : spanOf({ week, weekend, groups: all }) ?? (kind === 'sleep' && asked[0] === life.today ? { en: 'last night', ru: 'прошлую ночь' } : asked[0] === life.today ? { en: 'today', ru: 'сегодня' } : { en: dateSaid(asked[0], false), ru: dateSaid(asked[0], true) });
      const why = russian ? `${kind === 'sleep' ? 'Мой сон записан' : 'Мои шаги записаны'} с ${dateSaid(first, true)} по ${dateSaid(last, true)}, за ${every ? forDay(time.ru) : time.ru} записей нет.` : `My ${kind === 'sleep' ? 'sleep records' : 'step counts'} here start on ${when(first)} and end on ${when(last)}, so I have none from ${time.en}.`;
      return { kind: 'unknown', why, rest: [], sure: true };
    }
    const time = spanOf({ week, weekend, groups: all }) ?? { en: dateSaid(asked[0], false), ru: dateSaid(asked[0], true) };
    return { kind: 'unknown', why: russian ? `За ${time.ru} записей ${kind === 'sleep' ? 'сна' : 'шагов'} здесь нет.` : `I have no ${kind === 'sleep' ? 'sleep records' : 'step counts'} from ${time.en}.`, rest: [], sure: true };
  }
  if (every && USUALLY.test(said) && held.length > 1) {
    const [n, average] = [held.length, amount(mean(held.map(([, value]) => value)))];
    const { en, ru: named } = name as Say;
    if (russian) return answered(`${upper(named)}: в среднем ${average}${kind === 'sleep' ? '' : ' шагов'}, записи есть за ${n} ${ru.plural(n, 'год', 'года', 'лет')}.`, held);
    return answered(`${upper(onDay(en))} I ${kind === 'sleep' ? 'slept' : 'walked'} ${average}${kind === 'sleep' ? '' : ' steps'} on average. I have ${count(n, 'year')} of it.`, held);
  }
  if (!week && !weekend) return answered(oneDay(...held[0]), held.slice(1), held[0][0]);

  const [k, days] = [held.length, open.flat().length];
  const start = week?.start ?? { en: `On ${weekendSaid(all[0][0], false)}`, ru: weekendSaid(all[0][0], true) };
  const average = amount(mean(held.map(([, n]) => n)));
  const lines = [...held].reverse();
  const [most, least] = [THE_MOST.test(said), THE_LEAST.test(said)];
  if (k > 1 && most !== least) {
    const [day, n] = held.reduce((a, b) => ((most ? b[1] > a[1] : b[1] < a[1]) ? b : a));
    const date = dateSaid(day, russian);
    const say = kind === 'sleep' ? (russian ? `${start.ru}: самая ${most ? 'длинная' : 'короткая'} ночь на ${date}, ${amount(n)}.` : `${start.en} I slept the ${most ? 'longest' : 'least'} the night before ${date}: ${amount(n)}.`)
      : russian ? `${start.ru}: ${most ? 'больше' : 'меньше'} всего шагов ${date}, ${amount(n)}.` : `${start.en} I walked the ${most ? 'most' : 'least'} on ${date}: ${count(n, 'step')}.`;
    return answered(say, lines);
  }
  if (kind === 'sleep') {
    const some = k < days ? (russian ? ` Записи есть за ${k} из ${days} ${ru.plural(days, 'ночи', 'ночей', 'ночей')}.` : ` ${k} of the ${days} nights ${k === 1 ? 'is' : 'are'} here.`) : '';
    return answered(russian ? `${start.ru}${verb ? ` ${verb}` : ': сон'} в среднем ${average} за ночь.${some}` : `${start.en} I slept ${average} a night on average.${some}`, lines);
  }
  const sum = held.reduce((total, [, n]) => total + n, 0);
  if (k === 1) return answered(russian ? `${start.ru}${verb ? ` ${verb}` : ':'} ${stepsRu(sum)}, записи есть за один день.` : `${start.en} I walked ${count(sum, 'step')}, on the one day that is here.`, lines);
  if (russian) return answered(`${start.ru}${verb ? ` ${verb}` : ':'} ${stepsRu(sum)}, в среднем ${average} в день.${k < days ? ` Записи есть за ${k} из ${days} ${ru.plural(days, 'дня', 'дней', 'дней')}.` : ''}`, lines);
  return answered(`${start.en} I walked ${count(sum, 'step')}, ${average} a day on average.${k < days ? ` ${k} of the ${days} days are here.` : ''}`, lines);
}

const WHICH_DAY = /\b(?:which|what) (?:day|night|date)\b(?! of the week)|\bin (?:a|one|1|a single|any) (?:day|night)\b|\brecord\b|\b(?:most|least) active day\b|\b(?:longest|shortest|best|worst) (?:walk|sleep|night)\b(?! (?:month|week|year))|(?<![а-яё])(?:как(?:ой|ая|ую) (?:день|ночь)(?! недели)|рекорд[а-я]*|сам(?:ый|ая|ую) (?:активн|ленив|спокойн|длинн|коротк|долг)[а-я]+ (?:день|ночь)|(?:лучш|худш)[а-я]+ (?:ночь|сон)|ночь (?:была )?сам[а-я]+ (?:длинн|коротк)[а-я]+|за (?:один )?день)(?![а-яё])/u;
const WHICH_WEEKDAY = /\b(?:which|what) (?:day of the week|weekday)\b|(?<![а-яё])как(?:ой|ие|им) (?:день|дни|дням) недели(?![а-яё])/u;
const ON_WEEKENDS = /\bweekends\b|\b(?:do|am|does) (?:i|we)\b.*\bweekend\b|\busually\b.*\bweekend\b|\bweekend\b.*\busually\b|(?<![а-яё])(?:по выходным|в выходные обычно|обычно в выходные)(?![а-яё])/u;
const TIME_SAID = new RegExp(`${B}(?:(?:in|of|during|over|for|since) )?(?:(?:this|last|past|the past) (?:year|month)|(?:19|20)\\d\\d|${ANY_MONTH})${E}|${B}(?:(?:в|за) )?(?:(?:эт|прошл)[а-я]+ (?:год|месяц)[а-я]*|(?:январ|феврал|март|апрел|ма|июн|июл|август|сентябр|октябр|ноябр|декабр)[еьй]?|года?|году)${E}`, 'gu');
const OVER_DAYS = new Set(`лучшая лучшую лучшей худшая худшую худшей лучший худший была у меня моя record active day days night nights single one any ever high highest lowest which when date weekday weekdays weekend weekends week usually always time on in of than or during compared recorded
рекорд рекорду активный ленивый спокойный длинная короткая долгая самый самая самую день дни дням ночь недели неделю выходным выходные будням будни обычно хожу сплю когда по или чем какой какая какую какие каким какому шагам сну`.split(/\s+/));
const WEEKDAYS_ON = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
const WEEKDAYS_PO = ['воскресеньям', 'понедельникам', 'вторникам', 'средам', 'четвергам', 'пятницам', 'субботам'];
const NIGHT_TO = ['воскресенье', 'понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу'];

const BEST_DAY = /\b(?:best|happiest|greatest|nicest) days?\b(?! of the week)|(?<![а-яё])(?:лучш|счастлив)[а-я]+ (?:день|дни)(?! недели)|(?<![а-яё])какой день был (?:самым )?(?:лучш|счастлив|хорош)[а-я]+/u;
const WORST_DAY = /\b(?:worst|saddest|hardest) days?\b(?! of the week)|(?<![а-яё])(?:худш|грустн|тяж[её]л)[а-я]+ (?:день|дни)(?! недели)|(?<![а-яё])какой день был (?:самым )?(?:худш|грустн|тяж[её]л|плох)[а-я]+/u;
const DAY_WORDS = new Set('самым тяжелым тяжёлым худшим грустным плохим лучшим счастливым хорошим best happiest greatest nicest worst saddest hardest day days ever so far is one which so лучший лучшие счастливый счастливые самый самые худший худшие грустный грустные тяжелый тяжёлый тяжелые тяжёлые день дни какой какие был были'.split(' '));
/** "What was my best day this year?": by the moods I marked. A good day is told with what it was; of the hard ones only how many
 * there were, and the last of them. */
function bestDay(question: string, said: string, life: LeadLife, marks: Marks, russian: boolean): Reply | null {
  const [best, worst] = [BEST_DAY.test(said), WORST_DAY.test(said)];
  const { times, vague } = timesIn(question, life.today);
  if (best === worst || vague || times.length > 1 || whoElse(said.replace(TIME_SAID, ' '), null, () => null, DAY_WORDS) !== '') return null;
  const [time] = times as (typeof times[number] | undefined)[];
  const plain = /(?:19|20)\d\d/u.test(said);
  const marked_ = [...(life.months?.values() ?? [])].flatMap(({ moods }) => moods).flatMap(([day, mood]) => { const n = moodNumber(mood); return n === null ? [] : [{ day, mood: plainMood(mood), n }]; })
    .filter(({ day }) => day <= life.today && (!time || (monthNumber(day) >= time[1] && monthNumber(day) <= time[2])));
  const all = plain ? marked_ : marked_.filter(({ day }) => !careOf(life.mine, day));
  const when_ = time ? (russian ? ` ${ru.during(time[1], time[2])}` : ` ${/ to /u.test(time[0]) ? 'from' : 'in'} ${time[0]}`) : '';
  if (all.length < 2 && marked_.length > 1) return { kind: 'unknown', why: CARE_IS_IN[russian ? 'ru' : 'en'], rest: [], sure: true };
  if (all.length < 2) return { kind: 'unknown', why: russian ? `Настроение${when_} здесь не отмечено, поэтому ${best ? 'лучший' : 'худший'} день не назвать.` : `I have no moods marked here${when_}, so nothing says which day was my ${best ? 'best' : 'worst'}.`, rest: [], sure: true };
  const top = (best ? Math.max : Math.min)(...all.map(({ n }) => n));
  const days = all.filter(({ n }) => n === top).sort((a, b) => (a.day < b.day ? 1 : -1));
  // a worst day in a time I handle with care isn't counted, and the answer says so (ask.ts: summary does the same for months)
  const without = !best && marked_.length > all.length && marked_.some(({ day, n }) => n <= top && !all.some((one) => one.day === day));
  const mood = days[0].mood;
  const marked = russian ? `Дней с настроением «${moodRu(mood)}»${when_}: ${days.length}` : `I marked ${days.length === 1 ? 'one day' : count(days.length, 'day')} as ${mood}${when_}`;
  if (!best) {
    const [{ day }] = days;
    const apart = (said: string) => (without ? apartFromCare(said, russian) : said);
    return { kind: 'answer', say: russian ? apart(`${marked}, ${days.length === 1 ? 'это' : 'последний из них'} ${dateSaid(day, true)}.`) : apart(`${marked}${days.length === 1 ? ':' : ', the last of them'} ${when(day)}.`), from: 'counted', lines: [], rest: [], sure: true, day };
  }
  const out = marks.gone.size || marks.quiet.size ? (one: string) => outOfTouch(marks, one) : null;
  const held = holding(life, days.map(({ day }) => day), careHidden(marks, plain ? question : '', life.today), out);
  // the one with the most to tell: my own words, then somewhere I was, then photos
  const much = (day: string) => { const one = held.get(day); return !one ? 0 : (tells(one) && tells(one)!.kind !== 'calendar' ? 8 : 0) + (whereSaid(one, false) ? 4 : 0) + (one.view.photoIds.length ? 2 : 0) + (one.people.length ? 1 : 0); };
  const { day } = [...days].sort((a, b) => much(b.day) - much(a.day))[0];
  const one = held.get(day);
  const date = dateSaid(day, russian);
  const story = one ? told(one, life, russian) : null;
  const say = russian ? `${marked}${days.length === 1 ? ', это ' : '. Один из них: '}${date}.` : `${marked}${days.length === 1 ? ': ' : '. One of them is '}${date}.`;
  const lines = one ? linesOf(one, story?.used ?? null) : [];
  return { kind: 'answer', say: `${say}${story ? ` ${sayAgain(story.say, date, russian)}` : ''}`, from: 'counted', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true, day };
}

/** How far apart two averages are, in standard errors: under 2 the days could differ by chance alone. */
export function apart(a: number[], b: number[]): number {
  const [x, y] = [a, b].map((values) => {
    const middle = values.reduce((sum, n) => sum + n, 0) / values.length;
    return { middle, spread: values.reduce((sum, n) => sum + (n - middle) ** 2, 0) / Math.max(1, values.length - 1) / values.length };
  });
  return Math.abs(x.middle - y.middle) / Math.sqrt(x.spread + y.spread || 1e-9);
}

/** "Which day did I walk the most?", "What's my step record?", "What day of the week do I walk the least?", "Do I sleep more on weekends?":
 * from the number of every day, of one time or of all there are. */
function overDays(kind: Daily, question: string, said: string, life: LeadLife, marks: Marks, russian: boolean): Reply | null {
  const { times, vague } = timesIn(question, life.today);
  if (vague || times.length > 1) return null;
  const [time] = times as (typeof times[number] | undefined)[];
  const byWeekday = WHICH_WEEKDAY.test(said);
  const weekends = !byWeekday && ON_WEEKENDS.test(said);
  const least = THE_LEAST.test(said) || /\bleast active\b|\bshortest\b|\blowest\b|(?<![а-яё])(?:ленив|спокойн|коротк)/u.test(said);
  const most = !least && (THE_MOST.test(said) || /\brecord\b|\bhighest\b|(?<![а-яё])(?:рекорд|сам(?:ый|ая|ую) (?:активн|длинн|долг))/u.test(said));
  // "When did I walk the most this month?" means a day; over a year it means a month, which the search says
  const oneDay = !byWeekday && !weekends && (most || least) && (WHICH_DAY.test(said) || (HOUR.test(said) && !!time && time[1] === time[2]));
  if (!oneDay && !weekends && !(byWeekday && (most || least))) return null;
  if (whoElse(said.replace(TIME_SAID, ' '), null, () => null, new Set([...COUNTING, ...OVER_DAYS])) !== '') return null;
  const plain = /(?:19|20)\d\d/u.test(said);
  const all = [...(life.months?.values() ?? [])].flatMap((month) => [...month[kind]])
    .filter(([day, n]) => n > 0 && day <= life.today && !(kind === 'steps' && day === life.today) && (!time || (monthNumber(day) >= time[1] && monthNumber(day) <= time[2])) && (plain || !careOf(life.mine, day)))
    .sort(([a], [b]) => (a < b ? -1 : 1));
  if (all.length < (oneDay ? 2 : 28)) return null;
  const amount = (n: number) => amountOf(kind, n, russian);
  const [first, last] = [all[0][0], all[all.length - 1][0]];
  const counted = russian
    ? ` Посчитано за ${ru.thousandsRu(all.length)} ${kind === 'sleep' ? ru.plural(all.length, 'ночь', 'ночи', 'ночей') : ru.plural(all.length, 'день', 'дня', 'дней')}, ${ru.during(monthNumber(first), monthNumber(last))}.`
    : ` That is counted over ${count(all.length, kind === 'sleep' ? 'night' : 'day')}, ${first.slice(0, 7) === last.slice(0, 7) ? `in ${monthTitle(first.slice(0, 7))}` : `from ${monthTitle(first.slice(0, 7))} to ${monthTitle(last.slice(0, 7))}`}.`;
  const answer = (say: string, lines: Entry[] = [], day?: string): Reply => ({ kind: 'answer', say, from: 'counted', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true, ...(day ? { day } : {}) });

  if (oneDay) {
    const sorted = [...all].sort((a, b) => (least ? a[1] - b[1] : b[1] - a[1]) || (a[0] < b[0] ? 1 : -1));
    const [day, n] = sorted[0];
    const date = dateSaid(day, russian);
    const walk = /\bwalk\b/u.test(said) && /\blongest\b/u.test(said) ? 'My steps are counted by the day here. ' : '';
    const start = time ? (russian ? `${upper(ru.during(time[1], time[2]))} ` : `${/ to /u.test(time[0]) ? 'From' : 'In'} ${time[0]} `) : '';
    const say = kind === 'sleep' ? (russian ? `${start}${start ? 'самая' : 'Самая'} ${least ? 'короткая' : 'длинная'} ночь была на ${date}: ${amount(n)}.` : `${start}I slept the ${least ? 'least' : 'longest'} the night before ${date}: ${amount(n)}.`)
      : russian ? `${start}${start ? (least ? 'меньше' : 'больше') : least ? 'Меньше' : 'Больше'} всего шагов было ${date}: ${amount(n)}.` : `${walk}${start}I walked the ${least ? 'least' : 'most'} on ${date}: ${count(n, 'step')}.`;
    // what that day was, as its own page has it
    const one = holding(life, [day], careHidden(marks, plain ? `in ${monthTitle(day.slice(0, 7))}` : '', life.today), marks.gone.size || marks.quiet.size ? (who) => outOfTouch(marks, who) : null).get(day);
    const story = one && kind === 'steps' ? told(one, life, russian).say : '';
    const since = time ? '' : russian ? ` ${kind === 'sleep' ? 'Мой сон здесь записан' : 'Мои шаги здесь записаны'} с ${dateSaid(first, true)}.` : ` My ${kind === 'sleep' ? 'sleep records' : 'step counts'} here start on ${when(first)}.`;
    const lines = sorted.slice(1, 7).map(([each, value]): Entry => ({ day: each, kind, text: kind === 'sleep' ? (russian ? `Сон: ${timeSlept(value, true)}` : `Slept ${timeSlept(value, false)}`) : russian ? stepsRu(value) : count(value, 'step') }));
    return answer(`${say}${story ? ` ${sayAgain(story, date, russian)}` : ''}${since}`, lines, day);
  }

  if (byWeekday) {
    const by = [0, 1, 2, 3, 4, 5, 6].map((n) => all.filter(([day]) => weekdayOf(day) === n).map(([, value]) => value)).map((values, n) => ({ n, values, average: values.length ? mean(values) : 0 }));
    if (by.some(({ values }) => values.length < 4)) return null;
    by.sort((a, b) => b.average - a.average);
    const [top, low] = [by[0], by[6]];
    const on = (n: number) => (russian ? (kind === 'sleep' ? `в ночь на ${NIGHT_TO[n]}` : `по ${WEEKDAYS_PO[n]}`) : kind === 'sleep' ? `the night before ${WEEKDAYS_ON[n].slice(0, -1)}` : `on ${WEEKDAYS_ON[n]}`);
    // the best and the worst of seven are apart by chance too
    if (apart(top.values, low.values) < 3) {
      return answer(russian ? `Почти одинаково во все дни недели: от ${amount(low.average)} ${on(low.n)} до ${amount(top.average)} ${on(top.n)}, это в среднем.${counted}`
        : `About the same on every day of the week: from ${amount(low.average)}${kind === 'steps' ? ' steps' : ''} ${on(low.n)} to ${amount(top.average)} ${on(top.n)}, on average.${counted}`);
    }
    const [a, b] = least ? [low, top] : [top, low];
    if (russian) return answer(`${least ? 'Меньше' : 'Больше'} всего ${kind === 'sleep' ? 'сна' : 'шагов'} ${on(a.n)}, в среднем ${amount(a.average)}, а ${least ? 'больше' : 'меньше'} всего ${on(b.n)}, ${amount(b.average)}.${counted}`);
    return answer(`I ${kind === 'sleep' ? 'sleep' : 'walk'} the ${least ? 'least' : kind === 'sleep' ? 'longest' : 'most'} ${on(a.n)}, ${amount(a.average)}${kind === 'steps' ? ' steps' : ''} on average, and the ${least ? (kind === 'sleep' ? 'longest' : 'most') : 'least'} ${on(b.n)}, ${amount(b.average)}.${counted}`);
  }

  const [free, busy] = [true, false].map((weekend) => all.filter(([day]) => (weekdayOf(day) % 6 === 0) === weekend).map(([, value]) => value));
  if (free.length < 6 || busy.length < 15) return null;
  const [a, b] = [mean(free), mean(busy)];
  const same = apart(free, busy) < 2;
  const [x, y] = a > b ? [{ n: a, en: 'on weekends', ru: 'по выходным' }, { n: b, en: 'on weekdays', ru: 'по будням' }] : [{ n: b, en: 'on weekdays', ru: 'по будням' }, { n: a, en: 'on weekends', ru: 'по выходным' }];
  if (russian) return answer(`${same ? 'Примерно одинаково' : kind === 'sleep' ? `Больше сна ${x.ru}` : `Больше шагов ${x.ru}`}: в среднем ${amount(x.n)} ${kind === 'sleep' ? 'за ночь' : 'в день'}${same ? ` ${x.ru}` : ''}, а ${y.ru} ${amount(y.n)}.${counted}${kind === 'sleep' ? ' Ночь считается по дню, когда я просыпаюсь.' : ''}`);
  return answer(`${same ? 'About the same' : `I ${kind === 'sleep' ? 'sleep longer' : 'walk more'} ${x.en}`}: ${amount(x.n)}${kind === 'steps' ? ' steps a day' : ' a night'} on average${same ? ` ${x.en}` : ''}, and ${amount(y.n)} ${y.en}.${counted}${kind === 'sleep' ? ' A night goes by the day I wake up.' : ''}`);
}

/** Some days as one: its people and places those of the most days first, its lines the latest first. */
function asOne(held: Holds[]): Holds {
  const latest = [...held].reverse();
  const sum = (all: string[][]) => {
    const n = new Map<string, number>();
    for (const some of all) for (const each of some) n.set(each, (n.get(each) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  };
  const places = sum(latest.map(({ view }) => view.places.map(([name]) => name)));
  return {
    day: latest[0].day,
    view: { ...latest[0].view, photoIds: latest.flatMap(({ view }) => view.photoIds), places, trip: latest.find(({ view }) => view.trip)?.view.trip ?? null } as DayView,
    people: sum(latest.map(({ people }) => people)).map(([name]) => name),
    entries: latest.flatMap(({ entries }) => entries),
  };
}

const HOW_I_AM = /^(?:(?:so|and|hey|well|ok|okay) )*(?:how (?:am i|have i been)(?: (?:doing|holding up))?|how(?:'s| is) (?:my )?life(?: going)?|how (?:'s|is|are) (?:things|everything) (?:going )?(?:for|with) me|(?:(?:а|ну) )?как (?:(?:у меня|мои) дела|дела у меня|я (?:поживаю|живу|держусь)|(?:у меня |моя )жизнь))(?: (?:lately|recently|of late|these days|now|right now|at the moment|сейчас|теперь|в последнее время))?$/u;
/** "How am I doing?", "How have I been lately?", «Как у меня дела?»: my moods, my steps and my sleep of the last 30 days, the last two beside
 * the year before, and whom I wrote with. Only numbers, and no word on what they mean. When at least half of the days I marked were bad,
 * the page for a hard day is one tap away. */
function howIAm(said: string, life: LeadLife, marks: Marks, russian: boolean): Reply | null {
  if (!HOW_I_AM.test(said)) return null;
  const first = addDays(life.today, -29);
  const within = (day: string) => day >= first && day <= life.today && !careOf(life.mine, day);
  const earlier = (day: string) => day < first && day >= addDays(first, -365) && !careOf(life.mine, day);
  const all = [...(life.months?.values() ?? [])];
  const moods = addUp(all.flatMap((month) => month.moods).filter(([day]) => within(day)).map(([, mood]) => mood));
  const daily = (kind: Daily, on: (day: string) => boolean) => all.flatMap((month) => [...month[kind]]).filter(([day, n]) => n > 0 && on(day) && !(kind === 'steps' && day === life.today)).map(([, n]) => n);
  const now = (['steps', 'sleep'] as const).flatMap((kind) => { const days = daily(kind, within); return days.length < 7 ? [] : [{ kind, n: mean(days), then: daily(kind, earlier) }]; });
  const amount = (kind: Daily, n: number, plain = false) => (kind === 'sleep' ? `${timeSlept(n, russian)}${plain ? '' : russian ? ' сна за ночь' : ''}` : russian ? stepsRu(n) : count(n, 'step'));
  const then = now.filter(({ then: days }) => days.length >= 60).map(({ kind, then: days }) => amount(kind, mean(days), true));
  const marked = moods.days < 3 ? '' : `${moods.times.length === 1 || moods.good === null ? `, ${moodSaid(moods, russian)}` : `: ${daysByMood(moods, russian)}`}.`;
  const out = marks.gone.size || marks.quiet.size ? (one: string) => outOfTouch(marks, one) : null;
  const days = Array.from({ length: 30 }, (_, i) => addDays(first, i)).filter(within);
  const held = holding(life, days, careHidden(marks, '', life.today), out);
  const whole = held.size ? asOne(days.flatMap((day) => held.get(day) ?? [])) : null;
  // my copies end a few weeks ago: the last 30 days they have, with their dates, and not what I ticked off since
  if (!marked && !now.length) {
    const kept = [...all.flatMap((month) => month.moods.map(([day]) => day)), ...(['steps', 'sleep'] as const).flatMap((kind) => all.flatMap((month) => [...month[kind].keys()]))];
    const last = kept.reduce((latest, day) => (day <= life.today && day > latest ? day : latest), '');
    const then_ = last && last < first && last >= addDays(life.today, -120) ? howIAm(said, { ...life, today: last }, marks, russian) : null;
    if (then_?.kind === 'answer' && then_.from === 'counted') return { ...then_, say: then_.say.replace(/^In the last 30 days/u, `From ${last.endsWith('-30') ? when(addDays(last, -29)).replace(/, \d{4}$/u, '') : when(addDays(last, -29))} to ${last.endsWith('-30') ? `30, ${last.slice(0, 4)}` : when(last)}`).replace(/^За последние 30 дней/u, `С ${dateSaid(addDays(last, -29), true)} по ${dateSaid(last, true)}`) };
  }
  if (!whole && !marked && !now.length) return nothingFrom(life.today, life, russian, { en: 'the last 30 days', ru: 'последние 30 дней' });
  const people = whole?.people.length ? peopleSaid(life, whole.people, russian) : '';
  if (!marked && !now.length) return { ...weekTold(days.flatMap((day) => held.get(day) ?? []), { start: { en: 'In the last 30 days', ru: 'За последние 30 дней' }, from: { en: 'the last 30 days', ru: 'последние 30 дней' } }, 'do', days, life, russian) };
  const bad = moods.times.reduce((sum, [mood, n]) => sum + ((moodNumber(mood) ?? 5) <= 2 ? n : 0), 0);
  const say = russian
    ? [marked && `За последние 30 дней настроение отмечено ${moods.days} ${ru.plural(moods.days, 'день', 'дня', 'дней')}${marked}`,
      now.length && `${marked ? 'В' : 'За последние 30 дней в'} среднем ${now.map(({ kind, n }) => (kind === 'steps' ? `${stepsRu(n)} в день` : amount(kind, n))).join(' и ')}${then.length ? `; за год до этого: ${then.join(' и ')}` : ''}.`,
      people && `В переписке: ${people}.`]
    : [marked && `In the last 30 days I marked my mood on ${count(moods.days, 'day')}${marked}`,
      now.length && `${marked ? '' : 'In the last 30 days '}I ${now.map(({ kind, n }) => (kind === 'steps' ? `walked ${count(n, 'step')} a day` : `slept ${timeSlept(n, false)} a night`)).join(' and ')} on average${then.length ? `; in the year before it was ${then.join(' and ')}` : ''}.`,
      people && `I wrote with ${people}.`];
  const lines = whole ? linesOf(whole, null) : [];
  return { kind: 'answer', say: say.filter(Boolean).join(' '), from: 'counted', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true, ...(marked && moods.good !== null && bad * 2 >= moods.days ? { open: 'hard' as const } : {}) };
}

/** A week, a month or some days as one time: where I was, whom I wrote with on the most days, how many photos, and my own words that say the
 * most. A whole month has its page, and my home when no photo says where I was. */
function weekTold(held: Holds[], { start, from }: { start: Say; from: Say }, asks: Asks, days: string[], life: LeadLife, russian: boolean, month: string | null = null, hidden: ((entry: Entry) => boolean) | null = null): Reply {
  if (!held.length) return nothingFrom(days[days.length - 1], life, russian, from);
  const whole = asOne(held);
  const people = whole.people.length ? peopleSaid(life, whole.people, russian) : '';
  const photos = whole.view.photoIds.length;
  const what = asks === 'where' ? whereSaid(whole, russian) : asks === 'who' || asks === 'met' ? people && (russian ? `в переписке: ${people}` : `wrote with ${people}`) : asks === 'photos' ? photos > 0 && (russian ? `фото: ${ru.thousandsRu(photos)}` : `took ${count(photos, 'photo')}`) : '';
  const post = asks === 'posted' ? whole.entries.find(({ kind }) => POSTS.has(kind)) : undefined;
  const none = what || post ? null : noneOf(asks, from, life.homes?.get(days[days.length - 1].slice(0, 7)), russian);
  // where I was: what else the week had is no answer to that
  const all = post || (none && asks === 'where') ? '' : what || heldSaid(whole, life, russian, month ? life.homes?.get(month) : undefined);
  // a note of mine that is dated only by the month says more of it than a post from one of its days
  const first = tells(whole);
  const best = all && first && telling(first.text) < 0 ? null : first; // "who even knows" says nothing of a month
  const ofMonth = month && !/^my /u.test(best?.kind ?? '') ? life.found.find((entry) => entry.kind === 'my note' && entry.day === month && !hidden?.(entry)) : undefined;
  const line = post ?? (none && asks === 'where' ? null : asks === 'do' || !all ? ofMonth ?? best ?? (all ? null : whole.entries[0]) : null);
  // the dates aren't said twice
  const then = !none ? start : /^\p{Lu}/u.test(from.en) ? { en: 'In those days', ru: 'В те дни' } : null;
  const say = [none, all && (russian ? (then ? `${then.ru}: ${all}.` : `${upper(all)}.`) : `${then ? `${then.en} ` : ''}I ${all}.`), line && !holdsSecret(titled(line).text) && stop(upper(phrase(titled(line), russian)))].filter(Boolean).join(' ');
  const lines = linesOf(whole, line ?? null);
  return { kind: 'answer', say: say || (russian ? `За ${from.ru} здесь есть только страницы дней.` : from.en.startsWith('before ') ? `The days ${from.en} have their own pages here.` : `The days of ${from.en} have their own pages here.`), from: 'data', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true, ...(month ? { see: month } : say ? {} : { day: whole.day }) };
}

/** "What was 2026 like?" when no line of mine is from then: whom I wrote with, where I was and how many photos there are, or that nothing
 * is from then. `first` and `last` are its days, `label` how it is called after "from" and «за». */
export function spanTold([first, last]: [string, string], label: Say, question: string, life: LeadLife, marks: Marks): Reply {
  const russian = ru.isCyrillic(question);
  const days: string[] = [];
  for (let day = first; day <= last && day <= life.today && days.length < 20000; day = addDays(day, 1)) days.push(day);
  const out = marks.gone.size || marks.quiet.size ? (one: string) => outOfTouch(marks, one) : null;
  const held = holding(life, days, careHidden(marks, question, life.today), out);
  const start = { en: label.en.startsWith('before ') ? `B${label.en.slice(1)}` : `${label.en.includes(' to ') ? 'From' : 'In'} ${label.en}`, ru: label.ru.startsWith('до ') ? `Д${label.ru.slice(1)}` : `За ${label.ru}` };
  // a time before the first line of my data has no day here to look at
  return weekTold(days.flatMap((day) => held.get(day) ?? []), { start, from: label }, 'do', days.length ? days : [`${last.slice(0, 7)}-01`], life, russian);
}

/** That some days have no photo, no place, no message or no post of mine; null when I asked about none of these. */
function noneOf(asks: Asks, from: Say, home: string | undefined, russian: boolean): string | null {
  if (asks === 'where') return russian ? `Ни одно фото за ${from.ru} не говорит, где это было.${home ? ` Дом тогда: ${ru.placeRu(home)}.` : ''}` : `No photo from ${from.en} says where I was.${home ? ` Home was ${home} then.` : ''}`;
  if (asks === 'photos') return russian ? `Фото за ${from.ru} здесь нет.` : `No photo here is from ${from.en}.`;
  if (asks === 'who') return russian ? `Моих сообщений за ${from.ru} на этом телефоне нет.` : `This phone keeps no message of mine from ${from.en}.`;
  return asks === 'posted' ? (russian ? `Моих постов за ${from.ru} здесь нет.` : `No post of mine here is from ${from.en}.`) : null;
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
  const [nearest] = (life.days?.() ?? []).filter((one) => away(one) <= NEAR && (one <= life.today || day > life.today) && !careOf(life.mine, one)).sort((a, b) => away(a) - away(b));
  const near = nearest ? holding(life, [nearest], null).get(nearest) : undefined;
  const time = span ? (russian ? span.ru : span.en) : day === life.today ? (russian ? 'сегодня' : 'today') : dateSaid(day, russian);
  const still = day === life.today && !/^the last/u.test(span?.en ?? '');
  const nothing = russian ? `За ${time} здесь ${still ? 'пока ' : ''}ничего нет.` : `Nothing here is from ${time}${still ? ' yet' : ''}.`;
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
    if (entry.day.length !== 10 || entry.timeless || hidden?.(entry)) continue;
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
    return { kind: 'answer', say: stop(phrase(titled(first), russian)), from: first.kind === 'chat' ? 'chats' : 'data', lines: lines.slice(0, 3), rest: lines.slice(3, 30), sure: true, day };
  }
  const away = (one: string) => Math.abs(dayNumber(one) - dayNumber(near as string));
  const close = near ? withThem(life, who, asks, around).sort((a, b) => away(a.day) - away(b.day)) : [];
  const hint = close.length ? nearestSaid(close[0].day, russian) : '';
  if (russian) return { kind: 'unknown', why: `${ru.personRu(short)}${near && !week ? `, ${span ? span.ru : dateSaid(near, true)}` : ''}: ${every ? 'ни за один год ничего нет за этот день.' : week ? `за ${week.from.ru} здесь ничего нет.` : weekend ? 'за эти выходные здесь ничего нет.' : 'за этот день здесь ничего нет.'}${hint}`, rest: close.slice(0, 6), sure: true };
  const on = near ? (span ? span.en : when(near)) : (name as Say).en;
  const dated = !!week && /^\p{Lu}/u.test(on); // "from Dec 18 to 24, 2023"
  const why = asks === 'wrote' ? `This phone keeps no words of ${short}'s from ${on}` : asks === 'mine' ? `This phone keeps nothing I wrote to ${short} ${dated ? `from ${on}` : week ? on.replace(/^the/u, 'in the') : near ? `on ${on}` : onDay(on)}` : `Nothing here from ${on} is about ${short}`;
  return { kind: 'unknown', why: `${why}${every ? ', in any year' : ''}.${hint}`, rest: close.slice(0, 6), sure: true };
}

// ---------- something else on that day ----------

/** A question about something of one day that is over ("What did I eat on May 9, 2021?"): the day, the question without it and that
 * day's lines, so a line of another day never answers it. Null when it names no such day, or one I handle with care. */
export function thatDay(question: string, life: LeadLife, marks: Marks): { day: string; days: string[]; span: Say | null; rest: string; lines: Entry[] } | null {
  if (!life.dayOf) return null;
  const { asked } = read(question, life, () => null);
  if (!asked || asked.every || asked.none || asked.loose) return null;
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
/** "Remind me to call Mom tomorrow": a note with that day on it is on Today when the day is near, and an iPhone can say it (remind.ts). */
export function reminder(question: string, today: string, android = false): Reply | null {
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
  const [near, nearRu] = close ? ['', ''] : [' when that day is near', ', когда этот день близко'];
  const [then, thenRu] = android
    ? [`Selfkeeper sends no reminders on Android yet, but it will be on Today${near}.`, `Напоминаний на Android Selfkeeper пока не присылает, но запись будет на экране «Сегодня»${nearRu}.`]
    // a day that is today has its hour over, or nearly
    : day === today ? ['It will be on Today.', 'Запись будет на экране «Сегодня».']
      : [`Under it I choose when my phone reminds me, and it will be on Today${near}.`, `Под записью я выберу, когда телефон напомнит, и она будет на экране «Сегодня»${nearRu}.`];
  return {
    kind: 'answer', from: 'app', lines: [], rest: [], sure: true, plan: day ?? addDays(today, 1), ...(what ? { planned: upper(what) } : {}),
    say: russian ? `Это можно записать ${called ? `на ${called}` : 'с датой'}. ${thenRu}` : `I can write it down ${called ? `for ${called}` : 'with a date'}. ${then}`,
  };
}

/** "What will I do on Christmas?", "Do I have anything on January 5?": what I wrote down for that day, whose birthday it is, and what
 * it was like in the years before. Null for a day that is over, and for New Year's Eve, which is asked in future.ts first (`eve`). Before that, what a calendar says: the weekday of a date, or when a holiday is. */
export function aboutDayToCome(question: string, life: LeadLife, marks: Marks, named: () => string | null = () => null, eve = false): Reply | null {
  if (!life.dayOf) return null;
  const { said, russian, asked, mine, someone, born } = read(question, life, named);
  if ((mine || someone) && !born) {
    if (whoElse(said.replace(UNTIL, ' ').replace(WEEK_BY, ' ').replace(MINE, ' ').replace(BIRTHDAY, ' '), someone, () => null, COMING) !== '') return null;
    const them = someone && callThem(life, [someone])[0];
    return { kind: 'unknown', why: russian ? (them ? ru.noBirthday(them) : 'Моего дня рождения нет в моих данных.') : `${them ? `${them}'s` : 'My own'} birthday isn't in my data.`, rest: [], sure: true, birthdayOf: someone ?? 'me' };
  }
  const calendar = asked && (daysUntil(inDays(said), asked, someone, life.today, russian, question) ?? dateOf(said, asked, someone, life.today, russian));
  // a calendar knows it, not my data, unless it is somebody's birthday
  if (calendar) return { kind: 'answer', say: calendar, from: born ? 'counted' : 'app', lines: [], rest: [], sure: true };
  if (asked?.next && (asked.week || asked.weekend)) return weekToCome(asked, asksPlans(said), someone, life, marks, named, russian);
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
  const sure = person ? '' : saidDates(life.coming?.(day, day) ?? [], russian);

  const open = asked.past.map((group) => group.filter((one) => !careOf(life.mine, one)));
  const here = holding(life, open.flat(), careHidden(marks, '', life.today), marks.gone.size || marks.quiet.size ? (one) => outOfTouch(marks, one) : null);
  const all = open.flatMap((group) => group.map((one) => here.get(one)).find(Boolean) ?? []);
  const asks = asksWhat(said);
  const before = name && all.length >= 3 ? (person ? together(all, person, life, name.en, russian) : usually(all, asks, life, marks, null, russian)) : null;
  if (lines.length && !(before && WHO.test(said) && lines.every(fromMyList))) return { kind: 'answer', say: `${sure ? `${sure} ` : ''}${russian ? `Вот что записано на ${name ? forDay(name.ru) : dateSaid(day, true)}.` : `This is what I wrote down for ${called}.`}${before && lines.every(fromMyList) ? ` ${before}` : ''}`, from: 'mine', lines, rest: [], sure: true };
  if (before && person) return { kind: 'answer', say: before, from: 'counted', lines: [], rest: [], sure: true, plan: day };
  const none = russian ? `На ${name ? forDay(name.ru) : dateSaid(day, true)} пока ничего не записано.` : `I haven't written anything down for ${called}.`;
  if (before) return { kind: 'answer', say: `${sure || none} ${before}`, from: 'counted', lines: [], rest: [], sure: true, plan: day };
  if (sure && !asksPlans(said)) return { kind: 'answer', say: sure, from: 'data', lines: [], rest: [], sure: true, plan: day };
  return { kind: 'unknown', why: sure ? `${none} ${sure}` : none, rest: [], sure: true, plan: day }; // a birthday is no plan, but good to know
}

/** What I wrote down for some days still to come, as "the week after Christmas", and whose birthday is in them. */
function weekToCome({ groups: [days], rest }: DayAsked, plans: boolean, someone: string | null, life: LeadLife, marks: Marks, named: () => string | null, russian: boolean): Reply | null {
  const person = whoElse(rest, someone, named, COMING);
  if (person === null || (person && outOfTouch(marks, person))) return null;
  const left = days.filter((day) => day >= life.today);
  if (!left.length) return null;
  const time = datesSaid(left, false);
  const written = planned(life, null, { from: left[0], until: left[left.length - 1], ...time, month: null });
  const lines = person ? naming(life, person, written) : written;
  const sure = person ? '' : saidDates(life.coming?.(left[0], left[left.length - 1]) ?? [], russian);
  if (lines.length) return { kind: 'answer', say: `${sure ? `${sure} ` : ''}${russian ? `Вот что записано на ${time.ru}.` : `This is what I wrote down for ${time.en}.`}`, from: 'mine', lines, rest: [], sure: true };
  if (sure && !plans) return { kind: 'answer', say: sure, from: 'data', lines: [], rest: [], sure: true, plan: left[0] };
  return { kind: 'unknown', why: `${russian ? `На ${time.ru} пока ничего не записано.` : `I haven't written anything down for ${time.en}.`}${sure && ` ${sure}`}`, rest: [], sure: true, plan: left[0] };
}

const WHEN_IS = /^(?:(?:and|so|а|и) )?(?:when(?:'s| is| will| does| do)|что за день|когда)(?![\p{L}])/u;
/** "When does the new year start?", «Когда наступит Новый год?» */
const COMES_ON = /(?<![\p{L}])(?:start|begin|come|fall|be|celebrated|наступ(?:ит|ает)|будет|отмечают|празднуют|начинается)(?: on)?(?![\p{L}])/gu;
/** The day a question about a holiday means. New Year is two days here, its eve and January 1, and it is on January 1. */
function dayOfIt({ name, next, every, groups }: DayAsked, today: string): string | null {
  if (name?.en !== 'New Year') return next;
  const first = every ? (today.endsWith('-01-01') ? today : `${Number(today.slice(0, 4)) + 1}-01-01`) : (groups[0]?.at(-1) ?? '');
  return first >= today ? first : null;
}
/** "What day is it today?", "What day of the week was March 14, 2021?", "When is Easter?": what a calendar says. Null for anything else. */
function dateOf(said: string, asked: DayAsked, someone: string | null, today: string, russian: boolean): string | null {
  const { every, name, none } = asked;
  const holiday = WHEN_IS.test(said) && !!name && !BIRTHDAY.test(said);
  const rest = asked.rest.replace(WEEKDAY_ASKED, ' ').replace(WHEN_IS, ' ').replace(holiday ? COMES_ON : /$^/u, ' ');
  const day = every || holiday ? dayOfIt(asked, today) : asked.groups.flat()[0];
  if (none || !day || (!holiday && !WEEKDAY_ASKED.test(said)) || whoElse(rest, someone, () => null, COMING) !== '') return null;
  const long = russian ? `${ru.dayLabel(day)}, ${WEEKDAY_RU[weekdayOf(day)]}` : longDate(day);
  if (day === today) return russian ? `Сегодня ${long}.` : `Today is ${long}.`;
  if (holiday && !/\d/u.test(name.en)) return russian ? `${upper(name.ru)}: ${long}.` : `${upper(name.en)} is on ${long}.`;
  return russian ? `${upper(long)}.` : `${when(day)} ${day > today ? 'is' : 'was'} a ${long.split(',')[0]}.`;
}

/** "How many days until New Year?", «Сколько дней до моего дня рождения?» */
const UNTIL = /^(?:and |so )?(?:how (?:many (?:more )?(?:full |whole )?(?:days|weeks|months)|long|far|soon)(?: (?:is it|are|there|do i have|left|away|is there|to go))*(?: (?:until|till|til|to|before|is))|(?:а )?(?:сколько|через сколько)(?: (?:ещё|еще|осталось|дней|дня|времени|недел[ьяи]|месяц(?:ев|а)?))* (?:до|будет))(?![\p{L}])/u;
/** "15 weeks and 4 days" from one day to a later one, when a question asks in weeks or months; else the days alone. */
export function leftIn(from: string, to: string, question: string): { en: string; ru: string } {
  const days = dayNumber(to) - dayNumber(from);
  const said = (n: number, unit: string, forms: [string, string, string]) => ({ en: count(n, unit), ru: `${ru.thousandsRu(n)} ${ru.plural(n, ...forms)}` });
  const both = (big: { en: string; ru: string }, rest: number) => (rest ? { en: `${big.en} and ${count(rest, 'day')}`, ru: `${big.ru} и ${said(rest, 'day', DAYS_RU).ru}` } : big);
  if (/\bmonths?\b|(?<!\p{L})месяц/iu.test(question)) {
    let n = (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7));
    if (addMonths(from, n) > to) n -= 1;
    if (n > 0) return both(said(n, 'month', ['месяц', 'месяца', 'месяцев']), dayNumber(to) - dayNumber(addMonths(from, n)));
  }
  if (/\bweeks?\b|(?<!\p{L})недел/iu.test(question) && days >= 7) return both(said(Math.floor(days / 7), 'week', ['неделя', 'недели', 'недель']), days % 7);
  return said(days, 'day', DAYS_RU);
}
const DAYS_RU: [string, string, string] = ['день', 'дня', 'дней'];
function daysUntil(said: string, asked: DayAsked, someone: string | null, today: string, russian: boolean, question: string): string | null {
  const day = dayOfIt(asked, today);
  if (!day || !UNTIL.test(said) || whoElse(asked.rest.replace(UNTIL, ' '), someone, () => null, COMING) !== '') return null;
  const left = dayNumber(day) - dayNumber(today);
  const long = leftIn(today, day, question);
  if (russian) return left ? `Осталось${/^(?:.*\D)?1 (?:день|неделя|месяц)(?!\p{L})/u.test(long.ru) ? ':' : ''} ${long.ru}. ${asked.name && !/\d/u.test(asked.name.ru) ? `${upper(asked.name.ru)}: ` : ''}${ru.dayLabel(day)}, ${WEEKDAY_RU[weekdayOf(day)]}.` : 'Это сегодня.';
  const called = asked.name && !/\d/u.test(asked.name.en) ? asked.name.en : null;
  return left ? `${long.en} until ${called ? `${called}, ${longDate(day)}` : longDate(day)}.` : `${called ? upper(called) : longDate(day)} is today.`;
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
