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

/** The question with its short years written out: '24 is 2024 and '85 is 1985. The same question when it has none. */
export function fullYears(question: string, today: string): string {
  if (!/(?<!\d)\d\d(?!\d)/u.test(question)) return question;
  const latest = Number(today.slice(2, 4)) + 10;
  const full = (two: string) => `${Number(two) <= latest ? 20 : 19}${two}`;
  return [...EN, ...RU].reduce((text, pattern) => text.replace(pattern, (_, before: string, two: string) => before + full(two)), question);
}
