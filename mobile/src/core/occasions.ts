// Questions about dates by what they are: "Any anniversaries in March?", "When is our anniversary?", "What can I celebrate in
// May?", "Whose birthdays are in spring?", "What dates should I remember?", in English and Russian. The answer is the dates
// My 2027 shows (coming.ts), of the kind and the time the question names, and when there are none, the nearest one after it.
//
// Phone-only.

import { countdown, saidDates, untilWords, type Sure } from './coming.ts';
import { addDays, count } from './dates.ts';
import { longDate } from './day.ts';
import { soonAsked, yearAsked } from './future.ts';
import { birthdaysSaid } from './hadbirthday.ts';
import type { LeadLife, Reply } from './lead.ts';
import { firstOf } from './names.ts';
import { casefold } from './text.ts';
import * as ru from './words.ts';

const ANNIVERSARY = /\banniversar(?:y|ies)\b|(?<![а-яё])годовщин/u;
/** "What can I celebrate in March?", «Что отметить весной?»; not "What should I do to celebrate?" nor "How ...?". */
const CELEBRATE = /\b(?:what|anything|something|which)\b.*\bcelebrat(?:e|ing)\b|(?<![а-яё])что(?![а-яё]).*(?:праздн|отме(?:т|ч))/u;
const REMEMBER = /\b(?:dates?|birthdays|anniversaries)\b.*\b(?:remember|forget|miss)\b|(?<![а-яё])(?:дат[аыу]|дни рождения|дней рождения)(?![а-яё]).*(?:помнить|запомнить|забыть|забывать|пропустить)/u;
const BIRTHDAYS = /\bbirthdays?\b|(?<![а-яё])(?:дни|дней|день|дня) рождени/u;
/** What was, what to give or do, and how: other questions. */
const ANOTHER = /\b(?:did|was|were|last|ago|yesterday|give|gift|gifts|present|presents|buy|do|how|why|who|text|write|wrote|where|how long)\b(?! (?:i|we) have\b)|(?<![а-яё])(?:где|куда|как|почему|кто|кому|подар[а-яё]+|делать|сделать|прошл[а-яё]+|вчера|был[аио]?|отмечал[аи]?|праздновал[аи]?|написать)(?![а-яё])/u;
/** Of two people: "our anniversary", "my anniversary with Leo". */
const OURS = /\b(?:our|my)\b(?: \p{L}+)? anniversary\b|\banniversary\b.*\bwith\b|(?<![а-яё])(?:наш[ау]|мо[яю]) (?:\p{L}+ )?годовщин[ау](?![а-яё])|годовщин[ау] с(?:о)? /u;
const TOGETHER = /(?<!\p{L})(?:married|engaged|together|moved in|wedding|anniversary|first (?:date|kiss)|замуж|женил|поженил|расписал|свадьб|съехал|годовщин)/iu;
const MET = /(?<!\p{L})(?:met|познаком|встретил)/iu;
const OF_A_PLACE = /(?<!(?:our|my) )(?<!\p{L})(?:\p{Lu}\p{L}+['’]s |the )?\d{2,}(?:st|nd|rd|th) anniversary|(?<!\p{L})\d{2,}-?(?:я|ю|й|ей)? годовщин\p{L}+ (?:со дня|город|стран|побед)/u;

/** The names in a line of mine: words with a capital letter that don't begin it. */
const names = (text: string) => [...text.matchAll(/(?<=[\p{L}\p{N}]\s)\p{Lu}\p{L}+/gu)].map(([word]) => casefold(word));

/** The dates two people keep: how they met, moved in, married. With someone when a name is given, else with the one I share a
 * home or a wedding with. */
function ofUs(dates: Sure[], person: string | null): Sure[] {
  // the 100th anniversary of a town is no date of ours
  const all = dates.filter(({ text }) => !OF_A_PLACE.test(text)).filter(({ kind, text }) => kind === 'yearly' ? TOGETHER.test(text) : kind === 'since' && (TOGETHER.test(text) || MET.test(text)));
  const first = person ? [casefold(firstOf(person))] : all.filter(({ text }) => TOGETHER.test(text)).flatMap(({ text }) => names(text));
  if (!first.length) return person ? [] : all.filter(({ text }) => TOGETHER.test(text));
  return all.filter(({ text }) => names(text).some((name) => first.includes(name)) || (!person && TOGETHER.test(text)));
}

/** "How many days until our anniversary?", "How long till the anniversary with Leo?" */
const DAYS_UNTIL = /\bhow (?:many days|long|far|soon)\b.*\b(?:until|till|to|before|is)\b.*\banniversary\b|(?<![а-яё])(?:сколько|через сколько)(?![а-яё]).*(?:до|будет).*годовщин/u;
/** "How long have we been together?", «Сколько мы вместе?» */
const HOW_LONG_US = /\bhow (?:long|many years)\b.*\b(?:we|and i|and me)\b.*\btogether\b|(?<![а-яё])сколько(?![а-яё]).*(?<![а-яё])вместе(?![а-яё])/u;
/** Which day of the week a birthday is on, or which day it is in a year: of one person it is told with its weekday. */
const WHICH_DAY = /\bwhat day\b|\bwhich day\b|\bday of the week\b|\bwhen\b|(?<![а-яё])(?:какой день|в какой день|день недели|когда)(?![а-яё])/u;
const DAYS_RU = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();

export function aboutOccasions(question: string, life: LeadLife, named: () => string | null = () => null): Reply | null {
  const q = question.toLowerCase().replace(/[’‘]/g, "'");
  const told = (say: string): Reply => ({ kind: 'answer', say, from: 'data', lines: [], rest: [], sure: true, apart: true, open: 'ahead' });
  const until_ = life.coming && DAYS_UNTIL.test(q);
  if (life.coming && (until_ || HOW_LONG_US.test(q))) {
    const all = life.coming(addDays(life.today, 1), addDays(life.today, 366));
    const us = ofUs(all, named());
    if (!us.length) return null; // the first message between us says it (known.ts)
    const next = until_ ? countdown(us, life.today) : null;
    if (!next) return told(saidDates(us, ru.isCyrillic(q)));
    if (ru.isCyrillic(q)) return told(`${next.days} ${ru.plural(next.days, 'день', 'дня', 'дней')}. ${saidDates([next.date], true)}`);
    return told(`${count(next.days, 'day')} ${untilWords(next.date)}, ${longDate(next.date.day!)}.`);
  }
  const yearly = ANNIVERSARY.test(q);
  const party = !yearly && CELEBRATE.test(q);
  const keep = !yearly && !party && REMEMBER.test(q);
  const birthdays = !yearly && !party && BIRTHDAYS.test(q) && !/(?<!\p{L})(?:делал\p{L}*|отме(?:тил|чал)\p{L}*|праздновал\p{L}*|отпраздновал\p{L}*|был[аи]?|прош[её]л|did i|was i|were we|did we)(?!\p{L}).*|я (?:делал|отме|празд)/u.test(q.replace(/(?:чьи|у кого|кто) .*(?:был|были)/u, ''));
  if (!life.coming || (!yearly && !party && !keep && !birthdays) || ANOTHER.test(q.replace(/\bdo (?:i|we) have\b|\bwho(?: all)? (?:has|have|(?:is )?(?:having|celebrating))(?= (?:a |an |their |his |her )?(?:birthday|b-?day))/u, ''))) return null;
  const now = Number(life.today.slice(0, 4));
  const soon = soonAsked(q, life.today);
  const year = soon ? null : yearAsked(q, life.today);
  if (year !== null && year < now) return null;
  // one month's birthdays, and whose birthday is next, have their own answer, with the lines they come from (lead.ts)
  if (birthdays && !keep && !soon?.part && (soon || year === null)) return null;
  const from = soon?.from ?? (year === null || year === now ? life.today : `${year}-01-01`);
  const until = soon?.until ?? (year === null ? addDays(life.today, 365) : `${year}-12-31`);
  const russian = ru.isCyrillic(q);
  const ours = yearly && OURS.test(q);
  const person = ours ? named() : null;
  const right = (dates: Sure[]): Sure[] => {
    if (birthdays) return dates.filter(({ kind }) => kind === 'birthday');
    if (party || keep) return dates.filter(({ kind }) => kind !== 'plan');
    if (ours) return ofUs(dates, person);
    return dates.filter(({ kind }) => !['birthday', 'calendar', 'plan'].includes(kind));
  };
  const every = right(life.coming(from, until));
  // "What day is Grandpa's birthday next year?": only that one, with its weekday
  const whose = birthdays ? named() : null;
  const theirs = whose ? every.filter((date) => date.person === whose || date.who === whose) : [];
  if (theirs.length === 1 && theirs[0].day && WHICH_DAY.test(q)) {
    const [{ day, text }] = theirs;
    if (ru.isCyrillic(q)) return told(`${saidDates(theirs, true).replace(/\.$/u, '')}, ${DAYS_RU[weekday(day!)]}.`);
    return told(`${text}${/ turns? \d+$/u.test(text) ? '' : ' is'} on ${longDate(day!)}.`);
  }
  if (whose && !theirs.length) return null; // theirs is over, or isn't written down: the birthdays of others are no answer
  const some = theirs.length ? theirs : every;
  const next = !ours && /\b(?:next|coming|upcoming|soon|ahead)\b|скоро|впереди|ближайш|следующ/u.test(q) && year === null;
  // asked in June, the birthdays of this year that are over aren't here: the answer says which ones these are
  const over = birthdays && !theirs.length && year === now && right(life.coming(`${now + 1}-01-01`, `${now + 1}${addDays(life.today, -1).slice(4)}`)).length > 0;
  const lead = !over ? '' : russian ? `В ${now} году ещё впереди: ` : `Still to come in ${now}: `;
  if (some.length) return { kind: 'answer', say: `${lead}${saidDates(some, russian, { next, near: year === now ? 2 : 0 })}`, from: 'data', lines: [], rest: [], sure: true, apart: true, open: 'ahead' };
  if (birthdays && !whose && year === now) {
    const gone = right(life.coming(`${now + 1}-01-01`, `${now + 1}-12-31`)).filter(({ day }) => day && day.slice(5) < life.today.slice(5));
    if (gone.length) {
      return told(russian ? `Все дни рождения ${now} года уже прошли: ${birthdaysSaid(gone, true)}.` : `All birthdays of ${now} are over: ${birthdaysSaid(gone, false)}.`);
    }
  }
  const near = soon || year !== null ? right(life.coming(addDays(until, 1), addDays(until, 366))) : [];
  const then = soon ? (russian ? ` на ${soon.ru}` : ` for ${soon.en}`) : year === null ? '' : russian ? ` на ${year} год` : ` for ${year}`;
  const none = russian
    ? `${yearly ? 'Годовщин' : birthdays ? 'Дней рождения' : 'Дат'}${then} здесь не записано.`
    : `No ${yearly ? (person ? `anniversary with ${firstOf(person)}` : 'anniversary') : birthdays ? 'birthday' : 'date'} is written down here${then}.`;
  return { kind: 'unknown', why: [none, saidDates(near, russian, { most: 1, next: true, more: false })].filter(Boolean).join(' '), rest: [], sure: true, plan: soon?.month ?? (soon ? soon.from : year !== null && year > now ? String(year) : addDays(life.today, 1)) };
}
