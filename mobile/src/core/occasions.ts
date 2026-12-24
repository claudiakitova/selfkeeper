// Questions about dates by what they are: "Any anniversaries in March?", "When is our anniversary?", "What can I celebrate in
// May?", "Whose birthdays are in spring?", "What dates should I remember?", in English and Russian. The answer is the dates
// My 2027 shows (coming.ts), of the kind and the time the question names, and when there are none, the nearest one after it.
//
// Phone-only.

import { saidDates, type Sure } from './coming.ts';
import { addDays } from './dates.ts';
import { soonAsked, yearAsked } from './future.ts';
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
const ANOTHER = /\b(?:did|was|were|last|ago|yesterday|give|gift|gifts|present|presents|buy|do|how|why|who|text|write|wrote)\b(?! (?:i|we) have\b)|(?<![а-яё])(?:как|почему|кто|кому|подар[а-яё]+|делать|сделать|прошл[а-яё]+|вчера|был[аио]?|отмечал[аи]?|праздновал[аи]?|написать)(?![а-яё])/u;
/** Of two people: "our anniversary", "my anniversary with Leo". */
const OURS = /\b(?:our|my)\b(?: \p{L}+)? anniversary\b|\banniversary\b.*\bwith\b|(?<![а-яё])(?:наш[ау]|мо[яю]) (?:\p{L}+ )?годовщин[ау](?![а-яё])|годовщин[ау] с(?:о)? /u;
const TOGETHER = /(?<!\p{L})(?:married|engaged|together|moved in|wedding|anniversary|first (?:date|kiss)|замуж|женил|поженил|расписал|свадьб|съехал|годовщин)/iu;
const MET = /(?<!\p{L})(?:met|познаком|встретил)/iu;

/** The names in a line of mine: words with a capital letter that don't begin it. */
const names = (text: string) => [...text.matchAll(/(?<=[\p{L}\p{N}]\s)\p{Lu}\p{L}+/gu)].map(([word]) => casefold(word));

/** The dates two people keep: how they met, moved in, married. With someone when a name is given, else with the one I share a
 * home or a wedding with. */
function ofUs(dates: Sure[], person: string | null): Sure[] {
  const all = dates.filter(({ kind, text }) => kind === 'yearly' ? TOGETHER.test(text) : kind === 'since' && (TOGETHER.test(text) || MET.test(text)));
  const first = person ? [casefold(firstOf(person))] : all.filter(({ text }) => TOGETHER.test(text)).flatMap(({ text }) => names(text));
  if (!first.length) return person ? [] : all.filter(({ text }) => TOGETHER.test(text));
  return all.filter(({ text }) => names(text).some((name) => first.includes(name)) || (!person && TOGETHER.test(text)));
}

export function aboutOccasions(question: string, life: LeadLife, named: () => string | null = () => null): Reply | null {
  const q = question.toLowerCase().replace(/[’‘]/g, "'");
  const yearly = ANNIVERSARY.test(q);
  const party = !yearly && CELEBRATE.test(q);
  const keep = !yearly && !party && REMEMBER.test(q);
  const birthdays = !yearly && !party && BIRTHDAYS.test(q);
  if (!life.coming || (!yearly && !party && !keep && !birthdays) || ANOTHER.test(q.replace(/\bdo (?:i|we) have\b/u, ''))) return null;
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
  const some = right(life.coming(from, until));
  const next = !ours && /\b(?:next|coming|upcoming|soon|ahead)\b|скоро|впереди|ближайш|следующ/u.test(q) && year === null;
  if (some.length) return { kind: 'answer', say: saidDates(some, russian, { next }), from: 'data', lines: [], rest: [], sure: true, apart: true, open: 'ahead' };
  const near = soon || year !== null ? right(life.coming(addDays(until, 1), addDays(until, 366))) : [];
  const when = soon ? (russian ? ` на ${soon.ru}` : ` for ${soon.en}`) : year === null ? '' : russian ? ` на ${year} год` : ` for ${year}`;
  const none = russian
    ? `${yearly ? 'Годовщин' : birthdays ? 'Дней рождения' : 'Дат'}${when} здесь не записано.`
    : `No ${yearly ? (person ? `anniversary with ${firstOf(person)}` : 'anniversary') : birthdays ? 'birthday' : 'date'} is written down here${when}.`;
  return { kind: 'unknown', why: [none, saidDates(near, russian, { most: 1, next: true, more: false })].filter(Boolean).join(' '), rest: [], sure: true, plan: soon?.month ?? (soon ? soon.from : year !== null && year > now ? String(year) : addDays(life.today, 1)) };
}
