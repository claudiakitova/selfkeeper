// The days a message names, read from the day it was written: "back on the 12th", "sunday the 12th", "here till feb 9", "in two weeks", «приеду 3го»,
// «в субботу», «через неделю». A day named only by its number or its weekday is the next one after the message, never one of today's year.
// "Feb 15, not March" and "from the 12th to the 15th" name the day that holds, and not the one that was given up.
//
// In English and Russian. Phone-only.

import { addDays, dayNumber, MONTH_NAMES } from './dates.ts';

export type DaySaid = { day: string; /** where it stands in the text */ at: number; end: number };

const EN_MONTHS = MONTH_NAMES.map((name) => name.toLowerCase());
const EN_MONTH = `(?:${EN_MONTHS.map((name) => (name.length > 4 ? `${name}|${name.slice(0, 3)}` : name)).join('|')}|sept)`;
const RU_MONTHS = ['янв', 'фев', 'мар', 'апр', 'ма', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const RU_MONTH = '(?:январ[яь]|янв|феврал[яь]|фев|марта?|мар|апрел[яь]|апр|ма[яй]|июн[яь]|июл[яь]|августа?|авг|сентябр[яь]|сен|октябр[яь]|окт|ноябр[яь]|ноя|декабр[яь]|дек)';
const EN_DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const RU_DAYS = ['воскресен', 'понедельник', 'вторник', 'сред', 'четверг', 'пятниц', 'суббот'];
const ORDINALS = 'перв втор треть четверт пят шест седьм восьм девят десят одиннадцат двенадцат тринадцат четырнадцат пятнадцат шестнадцат семнадцат восемнадцат девятнадцат двадцат'.split(' ');
const NUMBERS: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, 'a couple': 2, 'a couple of': 2, пару: 2, одну: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6 };
const OF_TH = '(?:st|nd|rd|th)';
/** "The 4th time", «5го класса»: a number of something else. */
const NOT_A_DAY = /^ (?:time|try|floor|grade|person|place|one|week|month|year|street|st|ave\p{L}*|row|round|class|period|of (?!jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|класс\p{L}*|этаж\p{L}*|раз\p{L}*|размер\p{L}*|ряд\p{L}*|подъезд\p{L}*|курс\p{L}*|год\p{L}*|сорт\p{L}*)(?!\p{L})/iu;
const word = (source: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${source})(?![\\p{L}\\p{N}])`, 'giu');
const WHOLE: [RegExp, (found: RegExpExecArray, written: string) => string | null][] = [
  [word(`(${EN_MONTH})\\.? (\\d{1,2})${OF_TH}?(?:,? (20\\d\\d))?`), ([, month, n, year], from) => dated(EN_MONTHS.findIndex((name) => name.startsWith(month.toLowerCase().slice(0, 3))), Number(n), year, from)],
  [word(`(\\d{1,2})${OF_TH}? (?:of )?(${EN_MONTH})(?:,? (20\\d\\d))?`), ([, n, month, year], from) => dated(EN_MONTHS.findIndex((name) => name.startsWith(month.toLowerCase().slice(0, 3))), Number(n), year, from)],
  [word(`(\\d{1,2})(?:-?(?:го|е|ое))? (${RU_MONTH})(?: (20\\d\\d))?`), ([, n, month, year], from) => dated(ruMonth(month), Number(n), year, from)],
  [word(String.raw`(\d{1,2})\.(0[1-9]|1[0-2])(?:\.(20\d\d))?`), ([, n, month, year], from) => dated(Number(month) - 1, Number(n), year, from)],
  [word(String.raw`(?<=(?:on|till|until|by|to|back|from|is|its|it's|the) )(\d{1,2})/(\d{1,2})`), ([, month, n], from) => dated(Number(month) - 1, Number(n), undefined, from)],
  [word(`(?:the )?(\\d{1,2})${OF_TH}`), ([, n], from) => numbered(Number(n), from)],
  [word(String.raw`(\d{1,2})(?:-?го| ?числ\p{L}+|-?го числа)`), ([, n], from) => numbered(Number(n), from)],
  [word(`(?:(двадцать|тридцать) )?(${ORDINALS.join('|')})(?:ого|его|ьего)(?: числа)?`), ([, tens, one], from) => numbered((tens ? (/^два/iu.test(tens) ? 20 : 30) : 0) + (/^двадцат/iu.test(one) ? 20 : ORDINALS.indexOf(one.toLowerCase()) + 1), from)],
  [word('today|tonight|сегодня'), (_, from) => from],
  [word('the day after tomorrow|послезавтра'), (_, from) => addDays(from, 2)],
  [word('tomorrow|tomorow|tmrw|tmr|tmw|завтра'), (_, from) => addDays(from, 1)],
  [word(String.raw`(?:in|через) (?:(\d{1,2}|${Object.keys(NUMBERS).sort((a, b) => b.length - a.length).join('|')}) )?(days?|weeks?|день|дня|дней|недел\p{L}+)`), ([, n, unit], from) => (n || /^недел/iu.test(unit) ? addDays(from, (n ? NUMBERS[n.toLowerCase()] ?? Number(n) : 1) * (/^(?:week|недел)/iu.test(unit) ? 7 : 1)) : null)],
  [word(String.raw`(?:(next|this|следующ\p{L}+|эт\p{L}) )?(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(?:day|nesday|urday|sday|rsday)?`), ([, next, name], from) => weekday(EN_DAYS.indexOf(name.toLowerCase().slice(0, 3)), from, /^next$/iu.test(next ?? ''))],
  [word(String.raw`(?:в|во|до|к) (?:(следующ\p{L}+|эт\p{L}+) )?(воскресен|понедельник|вторник|сред|четверг|пятниц|суббот)(?:ье|ья|ью|у|а|ы|е)?`), ([, next, name], from) => weekday(RU_DAYS.indexOf(name.toLowerCase()), from, /^следующ/iu.test(next ?? ''))],
];
const ruMonth = (name: string): number => { const its = name.toLowerCase(); return /^ма[яй]$/u.test(its) ? 4 : RU_MONTHS.findIndex((start, i) => i !== 4 && its.startsWith(start)); };
const real = (day: string): string | null => { const [y, m, d] = day.split('-').map(Number); return m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(y, m, 0)).getUTCDate() ? day : null; };
const two = (n: number) => String(n).padStart(2, '0');
/** A day with its month: this year's when it's still to come, else the next year's. One more than nine months off is an old day, looked back at. */
function dated(month: number, n: number, year: string | undefined, from: string): string | null {
  if (month < 0) return null;
  const rest = `-${two(month + 1)}-${two(n)}`;
  const now = Number(from.slice(0, 4));
  const day = real(`${year ?? (`${now}${rest}` >= from ? now : now + 1)}${rest}`);
  return day && (year || dayNumber(day) - dayNumber(from) < 270) ? day : null;
}
/** "The 4th": the next day with that number. Of today it would say "today". */
function numbered(n: number, from: string): string | null {
  if (n < 1 || n > 31) return null;
  for (let i = 0; i < 3; i++) {
    const month = Number(from.slice(5, 7)) - 1 + i;
    const day = real(`${Number(from.slice(0, 4)) + Math.floor(month / 12)}-${two((month % 12) + 1)}-${two(n)}`);
    if (day && day > from) return day;
  }
  return null;
}
function weekday(which: number, from: string, next: boolean): string {
  const now = new Date(`${from}T12:00:00Z`).getUTCDay();
  const off = (which - now + 7) % 7 || 7;
  // "next friday", said on a Monday, is mostly the one after this week's
  return addDays(from, next && off < 5 && which > now ? off + 7 : off);
}
/** Named to say that it isn't that one: "not March 3", "instead of the 2nd", «а не 5го», "from the 12th to", «с 12го на». */
const GIVEN_UP = /(?<!\p{L})(?:not|instead of|rather than|no longer|last|а не|не|вместо|прошл\p{L}+)(?: (?:on|the|till|until|в|во))*\s*$/iu;
const FROM = /(?<!\p{L})(?:from|с|со)(?: the)?\s*$/iu;
const TO = /^\s*(?:to|on ?to|на)(?!\p{L})/iu;
const OVER = /^\s*(?:is|was|got|has been)?\s*(?:cancell?ed|off|отмен\p{L}+)(?!\p{L})/iu;

const MONTH_ALONE = new RegExp(`(?<!\\p{L})(?:in|в|на) (${EN_MONTH}|январ[ея]|феврал[ея]|март[е]?|апрел[ея]|ма[ей]|июн[ея]|июл[ея]|август[е]?|сентябр[ея]|октябр[ея]|ноябр[ея]|декабр[ея])(?!\\p{L}| \\d)`, 'iu');
/** Where a number alone begins to count: "are you coming in January?" "yes, the 8th". */
function monthOf(asked: string, written: string): string | null {
  const name = MONTH_ALONE.exec(asked)?.[1].toLowerCase();
  if (!name) return null;
  const month = /^[a-z]/u.test(name) ? EN_MONTHS.findIndex((one) => one.startsWith(name.slice(0, 3))) : /^ма[ей]$/u.test(name) ? 4 : RU_MONTHS.findIndex((start, i) => i !== 4 && name.startsWith(start));
  const now = Number(written.slice(0, 4));
  return month < 0 ? null : addDays(`${month + 1 < Number(written.slice(5, 7)) ? now + 1 : now}-${two(month + 1)}-01`, -1);
}

/** The days a text names, in the order they stand in it. `asked`: what was said just before, which may name the month. */
export function daysSaid(text: string, written: string, asked = ''): DaySaid[] {
  const out: DaySaid[] = [];
  if (!/\d|(?:day|tonight|tomor|tmr|tmw|week|mon|tue|wed|thu|fri|sat|sun|завтра|сегодня|через|недел|среду|среды|четверг|пятниц|суббот|воскрес|вторник|ого|его)/iu.test(text)) return out;
  for (const [one, read] of WHOLE) {
    one.lastIndex = 0;
    for (let found = one.exec(text); found; found = one.exec(text)) {
      const [at, end] = [found.index, found.index + found[0].length];
      if (out.some((had) => at < had.end && end > had.at) || NOT_A_DAY.test(text.slice(end)) || /[$€£₽:]$/u.test(text.slice(0, at))) continue;
      // "sat" and "sun" are words of their own, and "wed" too: only after "on", "this" or by a number they are days
      if (/^(?:sat|sun|wed|mon|fri)$/iu.test(found[0]) && !/(?<!\p{L})(?:on|this|next|till|until|by|back|to) $/iu.test(text.slice(0, at))) continue;
      const day = read(found, written);
      if (day) out.push({ day, at, end });
    }
  }
  out.sort((a, b) => a.at - b.at);
  // "land on the 21st and leave the 2nd": a number alone counts on from the day before it
  const month = asked ? monthOf(asked, written) : null;
  out.forEach((one, i) => {
    const n = /^(?:the )?(\d{1,2})(?:st|nd|rd|th|-?го)$/iu.exec(text.slice(one.at, one.end))?.[1];
    const from = i ? out[i - 1].day : month && month > written ? month : null;
    if (!from) return;
    const its = n ? numbered(Number(n), from) : !i && /^\p{L}+(?:ого|его|ьего)$/iu.test(text.slice(one.at, one.end)) ? numbered(Number(one.day.slice(8)), from) : null;
    if (its && (!i || one.day <= from)) one.day = its;
  });
  // "sunday the 12th" is one day, and its number says which
  const joined = out.filter((one, i) => { const next = out[i + 1]; return !(next && /^[\s,]*(?:the )?$/iu.test(text.slice(one.end, next.at)) && !/\d/u.test(text.slice(one.at, one.end)) && /\d/u.test(text.slice(next.at, next.end))); });
  return joined.filter((one) => {
    const before = text.slice(0, one.at);
    const after = text.slice(one.end);
    return !(GIVEN_UP.test(before) || (FROM.test(before) && TO.test(after)) || OVER.test(after));
  });
}
