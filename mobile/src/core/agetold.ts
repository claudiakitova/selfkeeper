// More ways my words tell how old somebody is, beside "Leo is 8" and «Тиме 8!» (whose.ts): my greeting on their birthday, "happy birthday
// Mom, 68 and not a day more"; how I told of somebody new, «его зовут леван, ему 44»; and a round birthday named by them, «Анин юбилей:
// сорок лет». Phone-only.

import { sameName } from './again.ts';
import type { Entry } from './ask.ts';
import { toldIn } from './kinlines.ts';
import { firstOf } from './names.ts';

const GREETS = /(?<!\p{L})(?:с дн[её]м рождени[яе]|с др|с юбилеем|happy (?:\d{1,3}(?:st|nd|rd|th) )?(?:birthday|b-?day))(?!\p{L})/iu;
const NUMBER = /(?<![\d\p{L}.,:/$€₽£-])(\d{1,3})(?:-?(?:st|nd|rd|th|летие\p{L}*|лет|ти))?(?![\d\p{L}%$€₽£:/]|[.,]\d| ?(?:руб|лари|тыс|раз|час|мин|дн|шт|pm|am|o'clock|hours?|days?|min|dollars?|bucks|times|people|candles?|years? ago))/giu;
const NEW = [/(?:зовут|звать) (\p{L}+),? (?:и )?(?:ему|ей|он[аи]?) (?:\p{L}+ )?(\d{1,3})(?!\d)/iu, /(?:name is|name['’]s|called|named) (\p{L}+)[,. ]+(?:and )?(?:he|she)(?:['’]s| is) (\d{1,3})(?!\d|['’])/iu];
const ROUND = new Map<string, number>(Object.entries({ двадцать: 20, тридцать: 30, сорок: 40, пятьдесят: 50, шестьдесят: 60, семьдесят: 70, восемьдесят: 80, девяносто: 90, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }));
const PARTY = /(?<!\p{L})(?:юбиле\p{L}+|день рождения|дня рождения|др|birthday|b-?day)(?!\p{L})/iu;
const people = (age: number) => age >= 1 && age <= 110;

/** «Анин», «мамин», "Anna's": somebody named as the one whose it is. */
function ofThem(word: string, name: string): boolean {
  const first = firstOf(name).toLowerCase().replace(/ё/gu, 'е');
  const said = word.toLowerCase().replace(/ё/gu, 'е');
  return new RegExp(`^${first.replace(/[ая]$/u, '')}(?:ин|ын)(?:а|о|ы|ого|ой|ом|у)?$`, 'u').test(said) || (/['’]s$/u.test(said) && sameName(first, said.replace(/['’]s$/u, '')));
}

/** "Happy anniversary, 12 years!" counts the years of the two of us, and nobody's age. */
export const OF_THE_TWO = /(?<!\p{L})(?:anniversar\p{L}+|(?:years?|\d) together|since we met|years? (?:ago )?(?:since )?i (?:first )?met|знакомств\p{L}*|годовщин\p{L}+|(?:лет|года?|\d) вместе|вместе (?:уже )?\d+|познакомил\p{L}+|лет (?:назад )?(?:\p{L}+ )?встретил\p{L}*)(?!\p{L})/iu;
/** "I met Leo: a 31-year-old baker from Porto": how old they were that day. */
const MET_THEM = /^(?:i |we )?(?:met|познакомил\p{L}+)(?!\p{L})/iu;
const YEARS_OLD = /(?<!\p{L})an? (\d{2})[- ]years?[- ]old(?!\p{L})/iu;
/** The age a line says somebody turned that day, or was then. */
export function ageTold(entry: Entry, name: string): { age: string; turned: boolean } | null {
  const told = entry.kind === 'chat' ? toldIn(entry.text) : null;
  const text = told ? told.mine : entry.kind === 'chat' ? '' : entry.text;
  if (!text) return null;
  const [head, ...then] = entry.kind === 'chat' ? [''] : text.split(': ');
  const met = then.length && MET_THEM.test(head) && (head.match(/[\p{L}'’]+/gu) ?? []).some((word) => sameName(firstOf(name), word)) ? YEARS_OLD.exec(then.join(': '))?.[1] : undefined;
  if (met) return { age: met, turned: false };
  if (OF_THE_TWO.test(text)) return null;
  if (told && !told.group && (told.by ?? told.to) === name && GREETS.test(text)) {
    const all = [...text.matchAll(NUMBER)].map((found) => Number(found[1])).filter(people);
    if (all.length === 1) return { age: String(all[0]), turned: true };
  }
  for (const one of NEW) {
    const found = one.exec(text);
    if (found && sameName(firstOf(name), found[1]) && Number(found[2]) > 17 && people(Number(found[2]))) return { age: found[2], turned: false };
  }
  if (PARTY.test(text) && (text.match(/[\p{L}'’]+/gu) ?? []).some((word) => ofThem(word, name))) {
    const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
    const round = words.flatMap((word, i) => (ROUND.has(word) && (/^(?:лет|years?)$/u.test(words[i + 1] ?? '') || i === words.length - 1) ? [ROUND.get(word) as number] : []));
    const all = round.length ? round : [...text.matchAll(NUMBER)].map((found) => Number(found[1])).filter(people);
    if (all.length === 1) return { age: String(all[0]), turned: true };
  }
  return null;
}
