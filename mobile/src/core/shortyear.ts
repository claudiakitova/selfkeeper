// "Where was I in May '24?", «где я был в мае 24», «летом 21-го», «14 мая 26»: a year said by its last two numbers, written out before
// the question is read. "May 24" and «24 мая» are a day, «в мае 24 числа» too, and "in May 24 people came" counts people.
//
// Phone-only.

import { MONTH_NAMES } from './dates.ts';

const B = '(?<![\\p{L}\\p{N}_])';
/** Nothing after the year that it could be a number of. */
const END = "(?=\\s*(?:$|[?!.,;:)])|\\s+(?:where|what|who|whom|when|how|did|was|were|i|we|and|or|with)(?![\\p{L}\\p{N}_])|\\s+(?:где|что|кто|кого|с кем|куда|как|когда|сколько|я|мы|и|или|был[аио]?|был[аи]? ли|у меня)(?![\\p{L}\\p{N}_]))";
const WHEN = `(?:${MONTH_NAMES.join('|')}|spring|summer|fall|autumn|winter)`;
const EN = [
  new RegExp(`${B}(${WHEN}(?:\\s+\\d{1,2}(?:st|nd|rd|th)?,?)?(?:\\s+of)?\\s+)['’‘](\\d\\d)(?![\\p{L}\\p{N}_])`, 'giu'),
  new RegExp(`${B}((?:in|since|from|until|before|after|of)\\s+(?:the\\s+)?(?:year\\s+)?)['’‘](\\d\\d)(?![\\p{L}\\p{N}_])`, 'giu'),
  new RegExp(`${B}((?:spring|summer|fall|autumn|winter)(?:\\s+of)?\\s+)(\\d\\d)${END}`, 'giu'),
];
const OF_YEAR = '(?:(?:\\s*-?\\s*(?:го|м|й|ый|ой|ом|ого))?\\s+(?:года|году|год|г\\.?)(?![\\p{L}\\p{N}_])|\\s*-?\\s*(?:го|м|ого|ом)(?![\\p{L}\\p{N}_])(?!\\s+числ)|' + END + ')';
const RU = [
  // «в мае 24», «за май 24», «летом 21-го»
  new RegExp(`${B}(?<!\\d\\s)((?:январе|феврале|марте|апреле|мае|июне|июле|августе|сентябре|октябре|ноябре|декабре|январь|февраль|март|апрель|май|июнь|июль|август|сентябрь|октябрь|ноябрь|декабрь|весной|летом|осенью|зимой|лето|лета|весна|весну|весны|осень|осени|зима|зиму|зимы)\\s+)(\\d\\d)${OF_YEAR}`, 'giu'),
  // «14 мая 26»
  new RegExp(`${B}(\\d{1,2}(?:-?го)?\\s+(?:января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\\s+)(\\d\\d)${OF_YEAR}`, 'giu'),
];

/** «Что я делала в 23», «в конце 24», «на новый год в 23», «перед новым 24»: a year, when it was long ago and nothing is counted by it. An hour is
 * said with a day or a word of the clock, an age with «лет», and a day of a month with its month. */
const NOT_A_YEAR = /(?<!\p{L})(?:завтра|сегодня|вчера|послезавтра|утром|вечером|ночью|днем|днём|час\p{L}*|минут\p{L}*|во сколько|встреч\p{L}*|при[её]м\p{L}*|рейс\p{L}*|будильник\p{L}*|возраст\p{L}*|лет|градус\p{L}*)(?!\p{L})/iu;
const COUNTS = "(?!\\s*(?:[:.]\\d|%|[-–]\\d|\\d)|\\s+(?:час|минут|лет|раз|руб|евро|доллар|тыс|дн|недел|месяц|числ|км|килом|метр|размер|градус|процент|человек|квартир|комнат|дом|этаж|кабинет|школ|январ|феврал|март|апрел|ма[яй]|июн|июл|август|сентябр|октябр|ноябр|декабр|по \\d|\\p{L}+(?:ах|ях|ов|ев)(?!\\p{L})))";
const LOOSE = [
  new RegExp(`${B}((?:в|до|после|к|с)\\s+(?:(?:самом\\s+)?(?:конце|начале|середине|конца|начала|середины|концу|началу|течение)\\s+)?)(\\d\\d)(?:\\s*-?\\s*(?:го|м|ом))?(?![\\p{L}\\p{N}_])${COUNTS}`, 'giu'),
  new RegExp(`${B}(нов(?:ый|ым|ого|ому|ом)\\s+(?:год\\p{L}*\\s+)?)(\\d\\d)(?![\\p{L}\\p{N}_])${COUNTS}`, 'giu'),
];
/** The question with its short years written out: '24 is 2024 and '85 is 1985. The same question when it has none. */
export function fullYears(question: string, today: string): string {
  if (!/(?<!\d)\d\d(?!\d)/u.test(question)) return question;
  const latest = Number(today.slice(2, 4)) + 10;
  const full = (two: string) => `${Number(two) <= latest ? 20 : 19}${two}`;
  const now = Number(today.slice(2, 4));
  const loose = NOT_A_YEAR.test(question) ? [] : LOOSE;
  const said = [...EN, ...RU].reduce((text, pattern) => text.replace(pattern, (_, before: string, two: string) => before + full(two)), question);
  // only the years of a life with a phone in it: «в 11» is more often an hour, «в 16» an age
  return loose.reduce((text, pattern) => text.replace(pattern, (all, before: string, two: string) => (Number(two) >= 19 && Number(two) <= now + 1 ? `${before}20${two}` : all)), said);
}
